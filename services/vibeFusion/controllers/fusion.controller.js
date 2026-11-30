import crypto from "crypto";
import { getAvailableModels, findModelById } from "../services/modelDiscovery.service.js";
import { resolveAndValidateModels, getExecutionLimits } from "../services/modelConfig.service.js";
import { createChatCompletion, streamChatCompletion } from "../services/openRouter.service.js";
import { runModelsInParallel, streamModelsInParallel } from "../services/parallelExecution.service.js";
import { initSseStream } from "../services/streaming.service.js";
import { generateConsensus } from "../services/consensus.service.js";
import { attachSearchContextIfNeeded } from "../services/newsSearch.service.js";
import {
  listConversations,
  getConversationById,
  createConversation,
  renameConversation,
  deleteConversation,
  appendConversationMessages,
} from "../services/conversation.service.js";
import { recordAndSettleUsage } from "../services/usageTracking.service.js";

const MAX_COMPARE_MODELS = Number(process.env.MAX_COMPARE_MODELS || 6);
const MAX_CONSENSUS_MODELS = Number(process.env.MAX_CONSENSUS_MODELS || 6);
const DEFAULT_SYNTHESIS_MODEL = process.env.DEFAULT_SYNTHESIS_MODEL || "openai/gpt-4o-mini";

function getUserId(req) {
  return String(req.user?.userId || req.user?._id || req.user?.id || "");
}

function getRequestApiKey(req) {
  const headerKey = req.headers["x-openrouter-api-key"];
  if (typeof headerKey === "string" && headerKey.trim()) {
    return headerKey.trim();
  }
  const bodyKey = req.body?.openRouterApiKey;
  if (typeof bodyKey === "string" && bodyKey.trim()) {
    return bodyKey.trim();
  }
  return "";
}

export async function handleGetModels(req, res) {
  try {
    const forceRefresh = req.query.refresh === "true";
    const models = await getAvailableModels({ forceRefresh });
    return res.json({
      models,
      limits: getExecutionLimits(),
    });
  } catch (error) {
    console.error("[VibeFusion getModels]:", error.message);
    return res.status(502).json({ error: error.message || "Failed to fetch models" });
  }
}

export async function handleChat(req, res) {
  const userId = getUserId(req);
  const apiKey = getRequestApiKey(req);
  const {
    modelId,
    messages,
    conversationId,
    stream = false,
    requestId = crypto.randomUUID(),
  } = req.body || {};

  if (!modelId || typeof modelId !== "string") {
    return res.status(400).json({ error: "modelId is required" });
  }
  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: "messages array is required" });
  }

  const modelMeta = (await findModelById(modelId)) || {
    id: modelId,
    name: modelId,
    provider: modelId.includes("/") ? modelId.split("/")[0] : "openrouter",
    pricing: { promptPerToken: 0, completionPerToken: 0 },
  };

  if (stream) {
    const sse = initSseStream(req, res);
    let fullReply = "";
    let finalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0, latencyMs: 0 };

    try {
      sse.sendEvent("model_started", {
        requestId,
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
      });

      const chatMessages = await attachSearchContextIfNeeded(messages, { signal: sse.signal });

      for await (const chunk of streamChatCompletion({
        apiKey,
        model: modelMeta.id,
        messages: chatMessages,
        signal: sse.signal,
      })) {
        if (sse.isClosed()) break;
        if (chunk.delta) {
          fullReply += chunk.delta;
          sse.sendEvent("model_chunk", {
            requestId,
            modelId: modelMeta.id,
            delta: chunk.delta,
          });
        }
        if (chunk.done && chunk.usage) {
          finalUsage = chunk.usage;
        }
      }

      if (!sse.isClosed()) {
        const usageLog = await recordAndSettleUsage({
          requestId,
          userId,
          mode: "chat",
          modelEntries: [
            {
              modelId: modelMeta.id,
              modelMeta,
              role: "chat",
              status: "success",
              usage: finalUsage,
            },
          ],
        });

        let updatedConversation = null;
        if (conversationId) {
          const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
          const toAppend = [
            ...(lastUserMsg ? [{ role: "user", content: lastUserMsg.content }] : []),
            {
              role: "assistant",
              content: fullReply,
              modelId: modelMeta.id,
              provider: modelMeta.provider,
              usage: {
                ...finalUsage,
                creditsCharged: usageLog.totalCreditsCharged,
              },
            },
          ];
          updatedConversation = await appendConversationMessages({
            conversationId,
            userId,
            activeModelId: modelMeta.id,
            messagesToAdd: toAppend,
          });
        }

        sse.sendEvent("model_completed", {
          requestId,
          modelId: modelMeta.id,
          content: fullReply,
          usage: {
            ...finalUsage,
            creditsCharged: usageLog.totalCreditsCharged,
          },
          conversationId: updatedConversation?._id || conversationId || null,
        });
      }
    } catch (error) {
      if (!sse.isClosed()) {
        sse.sendEvent("model_error", {
          requestId,
          modelId: modelMeta.id,
          error: error?.message || "Chat streaming failed",
        });
      }
    } finally {
      sse.end();
    }
    return;
  }

  try {
    const chatMessages = await attachSearchContextIfNeeded(messages);

    const completion = await createChatCompletion({
      apiKey,
      model: modelMeta.id,
      messages: chatMessages,
    });

    const usageLog = await recordAndSettleUsage({
      requestId,
      userId,
      mode: "chat",
      modelEntries: [
        {
          modelId: modelMeta.id,
          modelMeta,
          role: "chat",
          status: "success",
          usage: completion.usage,
        },
      ],
    });

    let updatedConversation = null;
    if (conversationId) {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
      const toAppend = [
        ...(lastUserMsg ? [{ role: "user", content: lastUserMsg.content }] : []),
        {
          role: "assistant",
          content: completion.content,
          modelId: modelMeta.id,
          provider: modelMeta.provider,
          usage: {
            ...completion.usage,
            creditsCharged: usageLog.totalCreditsCharged,
          },
        },
      ];
      updatedConversation = await appendConversationMessages({
        conversationId,
        userId,
        activeModelId: modelMeta.id,
        messagesToAdd: toAppend,
      });
    }

    return res.json({
      requestId,
      modelId: modelMeta.id,
      provider: modelMeta.provider,
      content: completion.content,
      usage: {
        ...completion.usage,
        creditsCharged: usageLog.totalCreditsCharged,
      },
      conversation: updatedConversation,
    });
  } catch (error) {
    console.error("[VibeFusion chat]:", error.message);
    return res.status(502).json({ error: error.message || "Chat request failed" });
  }
}

export async function handleCompare(req, res) {
  const userId = getUserId(req);
  const apiKey = getRequestApiKey(req);
  const {
    prompt,
    modelIds,
    stream = false,
    requestId = crypto.randomUUID(),
  } = req.body || {};

  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt is required" });
  }

  let models;
  try {
    models = await resolveAndValidateModels(modelIds, {
      min: 2,
      max: MAX_COMPARE_MODELS,
      label: "comparison models",
    });
  } catch (validationErr) {
    return res.status(400).json({ error: validationErr.message });
  }

  const messages = [{ role: "user", content: prompt.trim() }];
  const modelMap = new Map(models.map((m) => [m.id, m]));

  if (stream) {
    const sse = initSseStream(req, res);
    try {
      const results = await streamModelsInParallel({
        apiKey,
        models,
        messages,
        signal: sse.signal,
        onEvent: (event) => sse.sendEvent(event.type, { ...event, requestId }),
      });

      if (!sse.isClosed()) {
        const usageLog = await recordAndSettleUsage({
          requestId,
          userId,
          mode: "compare",
          modelEntries: results.map((r) => ({
            modelId: r.modelId,
            modelMeta: modelMap.get(r.modelId),
            role: "participant",
            status: r.status,
            usage: r.usage,
            error: r.error,
          })),
        });

        sse.sendEvent("compare_completed", {
          requestId,
          results,
          totalCreditsCharged: usageLog.totalCreditsCharged,
        });
      }
    } catch (error) {
      if (!sse.isClosed()) {
        sse.sendEvent("error", {
          requestId,
          error: error?.message || "Comparison stream failed",
        });
      }
    } finally {
      sse.end();
    }
    return;
  }

  try {
    const results = await runModelsInParallel({ apiKey, models, messages });
    const usageLog = await recordAndSettleUsage({
      requestId,
      userId,
      mode: "compare",
      modelEntries: results.map((r) => ({
        modelId: r.modelId,
        modelMeta: modelMap.get(r.modelId),
        role: "participant",
        status: r.status,
        usage: r.usage,
        error: r.error,
      })),
    });

    return res.json({
      requestId,
      results,
      totalCreditsCharged: usageLog.totalCreditsCharged,
    });
  } catch (error) {
    console.error("[VibeFusion compare]:", error.message);
    return res.status(502).json({ error: error.message || "Comparison failed" });
  }
}

export async function handleConsensus(req, res) {
  const userId = getUserId(req);
  const apiKey = getRequestApiKey(req);
  const {
    prompt,
    modelIds,
    synthesisModelId,
    stream = false,
    requestId = crypto.randomUUID(),
  } = req.body || {};

  if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
    return res.status(400).json({ error: "prompt is required" });
  }

  let participantModels;
  try {
    participantModels = await resolveAndValidateModels(modelIds, {
      min: 2,
      max: MAX_CONSENSUS_MODELS,
      label: "consensus models",
    });
  } catch (validationErr) {
    return res.status(400).json({ error: validationErr.message });
  }

  const chosenSynthId = String(synthesisModelId || DEFAULT_SYNTHESIS_MODEL).trim();
  const synthesisModel = (await findModelById(chosenSynthId)) || {
    id: chosenSynthId,
    name: chosenSynthId,
    provider: chosenSynthId.includes("/") ? chosenSynthId.split("/")[0] : "openrouter",
    pricing: { promptPerToken: 0, completionPerToken: 0 },
  };

  if (stream) {
    const sse = initSseStream(req, res);
    try {
      sse.sendEvent("consensus_started", {
        requestId,
        participantCount: participantModels.length,
        synthesisModelId: synthesisModel.id,
      });

      const outcome = await generateConsensus({
        apiKey,
        prompt: prompt.trim(),
        participantModels,
        synthesisModel,
        signal: sse.signal,
      });

      if (!sse.isClosed()) {
        const modelMap = new Map(participantModels.map((m) => [m.id, m]));
        const usageLog = await recordAndSettleUsage({
          requestId,
          userId,
          mode: "consensus",
          modelEntries: [
            ...outcome.participantResults.map((r) => ({
              modelId: r.modelId,
              modelMeta: modelMap.get(r.modelId),
              role: "participant",
              status: r.status,
              usage: r.usage,
              error: r.error,
            })),
            {
              modelId: synthesisModel.id,
              modelMeta: synthesisModel,
              role: "synthesis",
              status: "success",
              usage: outcome.synthesis.usage,
            },
          ],
        });

        sse.sendEvent("consensus_completed", {
          requestId,
          ...outcome,
          totalCreditsCharged: usageLog.totalCreditsCharged,
        });
      }
    } catch (error) {
      if (!sse.isClosed()) {
        sse.sendEvent("error", {
          requestId,
          error: error?.message || "Consensus generation failed",
        });
      }
    } finally {
      sse.end();
    }
    return;
  }

  try {
    const outcome = await generateConsensus({
      apiKey,
      prompt: prompt.trim(),
      participantModels,
      synthesisModel,
    });

    const modelMap = new Map(participantModels.map((m) => [m.id, m]));
    const usageLog = await recordAndSettleUsage({
      requestId,
      userId,
      mode: "consensus",
      modelEntries: [
        ...outcome.participantResults.map((r) => ({
          modelId: r.modelId,
          modelMeta: modelMap.get(r.modelId),
          role: "participant",
          status: r.status,
          usage: r.usage,
          error: r.error,
        })),
        {
          modelId: synthesisModel.id,
          modelMeta: synthesisModel,
          role: "synthesis",
          status: "success",
          usage: outcome.synthesis.usage,
        },
      ],
    });

    return res.json({
      requestId,
      ...outcome,
      totalCreditsCharged: usageLog.totalCreditsCharged,
    });
  } catch (error) {
    console.error("[VibeFusion consensus]:", error.message);
    return res.status(502).json({ error: error.message || "Consensus failed" });
  }
}

export async function handleListConversations(req, res) {
  try {
    const conversations = await listConversations(getUserId(req));
    return res.json({ conversations });
  } catch {
    return res.status(500).json({ error: "Failed to load conversations" });
  }
}

export async function handleCreateConversation(req, res) {
  try {
    const conversation = await createConversation({
      userId: getUserId(req),
      title: req.body?.title,
      activeModelId: req.body?.activeModelId,
    });
    return res.status(201).json({ conversation });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Failed to create conversation" });
  }
}

export async function handleGetConversation(req, res) {
  try {
    const conversation = await getConversationById(req.params.id, getUserId(req));
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    return res.json({ conversation });
  } catch {
    return res.status(400).json({ error: "Invalid conversation ID" });
  }
}

export async function handleRenameConversation(req, res) {
  try {
    const conversation = await renameConversation({
      conversationId: req.params.id,
      userId: getUserId(req),
      title: req.body?.title,
    });
    if (!conversation) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    return res.json({ conversation });
  } catch (error) {
    return res.status(400).json({ error: error.message || "Failed to rename conversation" });
  }
}

export async function handleDeleteConversation(req, res) {
  try {
    const deleted = await deleteConversation({
      conversationId: req.params.id,
      userId: getUserId(req),
    });
    if (!deleted) {
      return res.status(404).json({ error: "Conversation not found" });
    }
    return res.json({ deleted: true, id: req.params.id });
  } catch {
    return res.status(400).json({ error: "Failed to delete conversation" });
  }
}
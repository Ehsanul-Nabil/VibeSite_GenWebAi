import { createChatCompletion, streamChatCompletion } from "./openRouter.service.js";
import { attachSearchContextIfNeeded } from "./newsSearch.service.js";

function getErrorMessage(error, fallback) {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

export async function runModelsInParallel({
  apiKey,
  models,
  messages,
  temperature = 0.7,
  signal,
}) {
  const effectiveMessages = await attachSearchContextIfNeeded(messages, { signal });

  const tasks = models.map(async (modelMeta) => {
    const startedAt = Date.now();
    try {
      const result = await createChatCompletion({
        apiKey,
        model: modelMeta.id,
        messages: effectiveMessages,
        temperature,
        signal,
      });

      return {
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        status: "success",
        content: result.content,
        usage: result.usage,
        error: null,
      };
    } catch (error) {
      return {
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        status: "error",
        content: "",
        usage: {
          promptTokens: 0,
          completionTokens: 0,
          totalTokens: 0,
          latencyMs: Date.now() - startedAt,
        },
        error: getErrorMessage(error, "Model request failed"),
      };
    }
  });

  const settled = await Promise.allSettled(tasks);
  return settled.map((item, idx) =>
    item.status === "fulfilled"
      ? item.value
      : {
          modelId: models[idx].id,
          modelName: models[idx].name,
          provider: models[idx].provider,
          status: "error",
          content: "",
          usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, latencyMs: 0 },
          error: getErrorMessage(item.reason, "Unexpected execution failure"),
        }
  );
}

export async function streamModelsInParallel({
  apiKey,
  models,
  messages,
  temperature = 0.7,
  signal,
  onEvent,
}) {
  const effectiveMessages = await attachSearchContextIfNeeded(messages, { signal });

  const runSingle = async (modelMeta) => {
    const startedAt = Date.now();
    let fullContent = "";
    let finalUsage = { promptTokens: 0, completionTokens: 0, totalTokens: 0, latencyMs: 0 };

    onEvent?.({
      type: "model_started",
      modelId: modelMeta.id,
      modelName: modelMeta.name,
      provider: modelMeta.provider,
    });

    try {
      for await (const chunk of streamChatCompletion({
        apiKey,
        model: modelMeta.id,
        messages: effectiveMessages,
        temperature,
        signal,
      })) {
        if (chunk.delta) {
          fullContent += chunk.delta;
          onEvent?.({
            type: "model_chunk",
            modelId: modelMeta.id,
            delta: chunk.delta,
          });
        }
        if (chunk.done && chunk.usage) {
          finalUsage = chunk.usage;
        }
      }

      const successRecord = {
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        status: "success",
        content: fullContent,
        usage: {
          ...finalUsage,
          latencyMs: finalUsage.latencyMs || Date.now() - startedAt,
        },
        error: null,
      };

      onEvent?.({
        type: "model_completed",
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        content: fullContent,
        usage: successRecord.usage,
      });

      return successRecord;
    } catch (error) {
      const errorRecord = {
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        status: "error",
        content: fullContent,
        usage: {
          ...finalUsage,
          latencyMs: Date.now() - startedAt,
        },
        error: getErrorMessage(error, "Model streaming failed"),
      };

      onEvent?.({
        type: "model_error",
        modelId: modelMeta.id,
        modelName: modelMeta.name,
        provider: modelMeta.provider,
        error: errorRecord.error,
      });

      return errorRecord;
    }
  };

  const settled = await Promise.allSettled(models.map(runSingle));
  return settled.map((item, idx) =>
    item.status === "fulfilled"
      ? item.value
      : {
          modelId: models[idx].id,
          modelName: models[idx].name,
          provider: models[idx].provider,
          status: "error",
          content: "",
          usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0, latencyMs: 0 },
          error: getErrorMessage(item.reason, "Unexpected stream failure"),
        }
  );
}
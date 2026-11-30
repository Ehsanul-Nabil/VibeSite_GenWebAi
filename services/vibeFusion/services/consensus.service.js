import { createChatCompletion } from "./openRouter.service.js";
import { runModelsInParallel } from "./parallelExecution.service.js";
import { fetchLiveNewsContext, looksLikeCurrentNewsQuery } from "./newsSearch.service.js";

const CONSENSUS_SYSTEM_PROMPT = `You are a neutral AI Consensus Synthesizer.
Analyze responses from multiple AI models to a user's question and produce a clear, accurate synthesis.

Rules:
- Never invent agreement between models that is not supported by the provided answers.
- Remove redundant explanations while preserving useful facts, nuances, and code/examples.
- Explicitly note uncertainty, missing context, or unsupported claims.
- When live search context is provided alongside the user question, treat facts grounded in those results as verified against that search context rather than calling them unsupported solely because they are recent.

Format your response using these exact four headings:
## Final Consensus
## Areas of Agreement
## Differences of Opinion
## Confidence and Limitations`;

function getErrorMessage(error, fallback) {
  if (typeof error === "string" && error.trim()) return error.trim();
  if (error && typeof error.message === "string" && error.message.trim()) {
    return error.message.trim();
  }
  return fallback;
}

export async function generateConsensus({
  apiKey,
  prompt,
  participantModels,
  synthesisModel,
  signal,
}) {
  const cleanPrompt = typeof prompt === "string" ? prompt.trim() : "";
  if (!cleanPrompt) {
    throw new Error("A non-empty prompt is required to generate consensus.");
  }

  const baseMessages = [{ role: "user", content: cleanPrompt }];

  // Fetch live search context once so both parallel participants and the synthesizer share it
  const searchContext = looksLikeCurrentNewsQuery(cleanPrompt)
    ? await fetchLiveNewsContext(cleanPrompt, { signal })
    : null;

  const participantMessages = searchContext
    ? [
        ...baseMessages,
        {
          role: "system",
          content:
            "Live search results retrieved for this request. Use these facts to answer current or time-sensitive questions accurately, mention dates/sources when helpful, and state clearly if something is missing from the results:\n\n" +
            searchContext,
        },
      ]
    : baseMessages;

  const participantResults = await runModelsInParallel({
    apiKey,
    models: participantModels,
    messages: participantMessages,
    temperature: 0.6,
    signal,
  });

  const successful = participantResults.filter((r) => r.status === "success" && r.content?.trim());
  const failed = participantResults.filter((r) => r.status !== "success");

  if (successful.length === 0) {
    throw new Error(
      failed[0]?.error
        ? `All participating models failed: ${getErrorMessage(failed[0].error, "Unknown error")}`
        : "All participating models failed to generate a response."
    );
  }

  const singleModelOnly = successful.length === 1;

  const formattedInputs = successful
    .map(
      (item, index) =>
        `### Model ${index + 1}: ${item.modelName} (${item.provider} | ${item.modelId})\n${item.content}`
    )
    .join("\n\n---\n\n");

  const groundingBlock = searchContext
    ? `\n\nReference Live Search Results:\n${searchContext}`
    : "";

  const synthesisPrompt = singleModelOnly
    ? `User Question:\n${cleanPrompt}${groundingBlock}\n\nOnly ONE model succeeded (${successful[0].modelName}). Do NOT pretend multiple models agreed.\nProvide a helpful response following the four required headings and clearly state under Confidence and Limitations that this output is based on a single model response.\n\nModel Response:\n${formattedInputs}`
    : `User Question:\n${cleanPrompt}${groundingBlock}\n\nCollected Model Responses (${successful.length} succeeded, ${failed.length} failed):\n\n${formattedInputs}`;

  const synthesisResult = await createChatCompletion({
    apiKey,
    model: synthesisModel.id,
    messages: [
      { role: "system", content: CONSENSUS_SYSTEM_PROMPT },
      { role: "user", content: synthesisPrompt },
    ],
    temperature: 0.3,
    signal,
  });

  const finalText = singleModelOnly
    ? `> **Single-Model Notice:** Only **${successful[0].modelName}** succeeded; this result reflects a single response rather than multi-model consensus.\n\n${synthesisResult.content}`
    : synthesisResult.content;

  return {
    singleModelOnly,
    successfulCount: successful.length,
    failedCount: failed.length,
    participantResults,
    synthesis: {
      modelId: synthesisModel.id,
      modelName: synthesisModel.name,
      provider: synthesisModel.provider,
      content: finalText,
      usage: synthesisResult.usage,
    },
  };
}
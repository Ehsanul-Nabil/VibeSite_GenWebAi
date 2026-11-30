import { findModelById } from "./modelDiscovery.service.js";

function parsePositiveNumber(rawValue, fallback) {
  const parsed = Number(rawValue);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export async function resolveAndValidateModels(modelIds, { min = 1, max = 6, label = "models" } = {}) {
  if (!Array.isArray(modelIds)) {
    throw new Error(`${label} must be an array of model IDs`);
  }

  const uniqueIds = [...new Set(modelIds.map((id) => String(id || "").trim()).filter(Boolean))];

  if (uniqueIds.length < min) {
    throw new Error(`Please select at least ${min} ${label}`);
  }

  if (uniqueIds.length > max) {
    throw new Error(`You can select at most ${max} ${label} per request`);
  }

  return Promise.all(
    uniqueIds.map(async (id) => {
      const discovered = await findModelById(id);
      return (
        discovered || {
          id,
          name: id,
          provider: id.includes("/") ? id.split("/")[0] : "openrouter",
          contextLength: 0,
          maxCompletionTokens: 0,
          pricing: {
            promptPerToken: 0,
            completionPerToken: 0,
            promptPer1kUsd: 0,
            completionPer1kUsd: 0,
          },
        }
      );
    })
  );
}

export function getExecutionLimits() {
  return {
    maxCompareModels: parsePositiveNumber(process.env.MAX_COMPARE_MODELS, 6),
    maxConsensusModels: parsePositiveNumber(process.env.MAX_CONSENSUS_MODELS, 6),
    requestTimeoutMs: parsePositiveNumber(process.env.OPENROUTER_REQUEST_TIMEOUT_MS, 45000),
  };
}
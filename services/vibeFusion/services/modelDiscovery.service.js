let cachedModels = null;
let cacheExpiresAt = 0;

function getOpenRouterApiKey() {
  return (process.env.OPENROUTER_API_KEY || "").trim();
}

function getOpenRouterBaseUrl() {
  return (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
}

function getModelCacheTtlMs() {
  const parsed = Number(process.env.OPENROUTER_MODEL_CACHE_TTL_MS);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 300000;
}

function getPrimaryOrigin() {
  const raw = process.env.ORIGINS || "http://localhost:5173";
  return raw.split(",")[0].trim() || "http://localhost:5173";
}

function shouldIncludePaidModels() {
  return process.env.INCLUDE_PAID_MODELS === "true";
}

function isFreeModel(model) {
  if (!model || !model.id) return false;
  if (model.id === "openrouter/free" || model.id.endsWith(":free")) {
    return true;
  }
  return (
    Number(model.pricing?.promptPerToken ?? -1) === 0 &&
    Number(model.pricing?.completionPerToken ?? -1) === 0
  );
}

function extractProvider(modelId, rawModel) {
  if (modelId && modelId.includes("/")) {
    return modelId.split("/")[0];
  }
  return rawModel?.owned_by || rawModel?.provider || "openrouter";
}

function normalizeModel(raw) {
  const id = raw?.id;
  if (!id) return null;

  const promptPricePerToken = Number(raw?.pricing?.prompt ?? 0);
  const completionPricePerToken = Number(raw?.pricing?.completion ?? 0);

  return {
    id,
    name: raw?.name || id,
    provider: extractProvider(id, raw),
    contextLength: Number(raw?.context_length || raw?.top_provider?.context_length || 0),
    maxCompletionTokens: Number(raw?.top_provider?.max_completion_tokens || 0),
    pricing: {
      promptPerToken: Number.isFinite(promptPricePerToken) ? promptPricePerToken : 0,
      completionPerToken: Number.isFinite(completionPricePerToken) ? completionPricePerToken : 0,
      promptPer1kUsd: Number.isFinite(promptPricePerToken)
        ? Number((promptPricePerToken * 1000).toFixed(6))
        : 0,
      completionPer1kUsd: Number.isFinite(completionPricePerToken)
        ? Number((completionPricePerToken * 1000).toFixed(6))
        : 0,
    },
    supportsTools: Array.isArray(raw?.supported_parameters)
      ? raw.supported_parameters.includes("tools")
      : false,
  };
}

export async function getAvailableModels({ forceRefresh = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && cachedModels && now < cacheExpiresAt) {
    return cachedModels;
  }

  const apiKey = getOpenRouterApiKey();
  if (!apiKey) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(`${getOpenRouterBaseUrl()}/models`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "HTTP-Referer": getPrimaryOrigin(),
        "X-Title": "VibeSite Studio - VibeFusion",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenRouter model fetch failed (${response.status}): ${text.slice(0, 200)}`);
    }

    const payload = await response.json();
    const list = Array.isArray(payload?.data) ? payload.data : [];
    const normalized = list.map(normalizeModel).filter(Boolean);
    const models = shouldIncludePaidModels() ? normalized : normalized.filter(isFreeModel);

    cachedModels = models;
    cacheExpiresAt = now + getModelCacheTtlMs();
    return models;
  } finally {
    clearTimeout(timer);
  }
}

export async function findModelById(modelId) {
  if (!modelId) return null;
  const models = await getAvailableModels();
  return models.find((m) => m.id === modelId) || null;
}
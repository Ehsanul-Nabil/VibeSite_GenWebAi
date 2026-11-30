function getOpenRouterApiKey() {
  return (process.env.OPENROUTER_API_KEY || "").trim();
}

function getOpenRouterBaseUrl() {
  return (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, "");
}

function getRequestTimeoutMs() {
  const parsed = Number(process.env.OPENROUTER_REQUEST_TIMEOUT_MS);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 45000;
}

function getPrimaryOrigin() {
  const raw = process.env.ORIGINS || "http://localhost:5173";
  return raw.split(",")[0].trim() || "http://localhost:5173";
}

function buildHeaders(apiKey) {
  const key = ((typeof apiKey === "string" ? apiKey : "") || getOpenRouterApiKey()).trim();
  if (!key) {
    throw new Error("OpenRouter API key is missing on request and not configured in env");
  }
  return {
    Authorization: `Bearer ${key}`,
    "Content-Type": "application/json",
    "HTTP-Referer": getPrimaryOrigin(),
    "X-Title": "VibeSite Studio - VibeFusion",
  };
}

export async function createChatCompletion({
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens,
  signal,
  timeoutMs = getRequestTimeoutMs(),
}) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onParentAbort, { once: true });
  }

  try {
    const body = {
      model,
      messages,
      temperature,
      stream: false,
      ...(typeof maxTokens === "number" ? { max_tokens: maxTokens } : {}),
    };

    const response = await fetch(`${getOpenRouterBaseUrl()}/chat/completions`, {
      method: "POST",
      headers: buildHeaders(apiKey),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const data = await response.json();
    if (!response.ok) {
      const errMsg = data?.error?.message || `OpenRouter error (${response.status})`;
      throw new Error(errMsg);
    }

    const content = data?.choices?.[0]?.message?.content ?? "";
    const promptTokens = Number(data?.usage?.prompt_tokens ?? 0);
    const completionTokens = Number(data?.usage?.completion_tokens ?? 0);
    const totalTokens = Number(data?.usage?.total_tokens ?? promptTokens + completionTokens);

    return {
      content,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens,
        latencyMs: Date.now() - startedAt,
      },
      rawModel: data?.model || model,
    };
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener("abort", onParentAbort);
    }
  }
}

export async function* streamChatCompletion({
  apiKey,
  model,
  messages,
  temperature = 0.7,
  maxTokens,
  signal,
  timeoutMs = getRequestTimeoutMs(),
}) {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", onParentAbort, { once: true });
  }

  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;

  try {
    const body = {
      model,
      messages,
      temperature,
      stream: true,
      stream_options: { include_usage: true },
      ...(typeof maxTokens === "number" ? { max_tokens: maxTokens } : {}),
    };

    const response = await fetch(`${getOpenRouterBaseUrl()}/chat/completions`, {
      method: "POST",
      headers: buildHeaders(apiKey),
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`OpenRouter stream failed (${response.status}): ${text.slice(0, 250)}`);
    }

    if (!response.body) {
      throw new Error("OpenRouter stream response body is empty");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || !line.startsWith("data:")) continue;
        const dataStr = line.slice(5).trim();
        if (dataStr === "[DONE]") {
          yield {
            delta: "",
            done: true,
            usage: {
              promptTokens,
              completionTokens,
              totalTokens: totalTokens || promptTokens + completionTokens,
              latencyMs: Date.now() - startedAt,
            },
          };
          return;
        }

        try {
          const parsed = JSON.parse(dataStr);
          if (parsed?.usage) {
            promptTokens = Number(parsed.usage.prompt_tokens ?? promptTokens);
            completionTokens = Number(parsed.usage.completion_tokens ?? completionTokens);
            totalTokens = Number(parsed.usage.total_tokens ?? promptTokens + completionTokens);
          }
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (typeof delta === "string" && delta.length > 0) {
            yield { delta, done: false };
          }
        } catch {
          // Ignore malformed partial SSE frame
        }
      }
    }

    yield {
      delta: "",
      done: true,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: totalTokens || promptTokens + completionTokens,
        latencyMs: Date.now() - startedAt,
      },
    };
  } finally {
    clearTimeout(timer);
    if (signal) {
      signal.removeEventListener("abort", onParentAbort);
    }
  }
}
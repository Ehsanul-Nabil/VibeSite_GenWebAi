const TAVILY_SEARCH_URL = "https://api.tavily.com/search";

export function looksLikeCurrentNewsQuery(text = "") {
  return /\b(today|tonight|latest|current|breaking|news|headlines|happening now|this week|recent)\b/i.test(
    text
  );
}

function getTavilyConfig() {
  const apiKey = (process.env.TAVILY_API_KEY || "").trim();
  const rawDepth = (process.env.TAVILY_SEARCH_DEPTH || "basic").trim();
  const validDepths = new Set(["ultra-fast", "fast", "basic", "advanced"]);
  const searchDepth = validDepths.has(rawDepth) ? rawDepth : "basic";

  const parsedMax = Number(process.env.TAVILY_MAX_RESULTS);
  const maxResults =
    Number.isFinite(parsedMax) && parsedMax >= 1 && parsedMax <= 20 ? parsedMax : 5;

  return { apiKey, searchDepth, maxResults };
}

export async function fetchLiveNewsContext(query, { timeoutMs = 8000 } = {}) {
  const { apiKey, searchDepth, maxResults } = getTavilyConfig();
  if (!apiKey || !query?.trim()) {
    return null;
  }

  const isNews = /\b(today|tonight|breaking|news|headlines|happening now)\b/i.test(query);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(TAVILY_SEARCH_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: query.trim().slice(0, 1500),
        topic: isNews ? "news" : "general",
        search_depth: searchDepth,
        max_results: maxResults,
        include_answer: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const results = Array.isArray(data?.results) ? data.results.slice(0, maxResults) : [];
    if (results.length === 0) {
      return null;
    }

    return results
      .map((item, index) => {
        const published = item.published_date ? ` [${item.published_date}]` : "";
        const sourceUrl = item.url ? ` — ${item.url}` : "";
        const snippet = (item.content || "").trim();
        return `${index + 1}. ${item.title || "Untitled"}${published}${sourceUrl}\n   ${snippet}`;
      })
      .join("\n\n");
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function attachSearchContextIfNeeded(messages = []) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return messages;
  }

  const lastUserMessage = [...messages].reverse().find((m) => m?.role === "user");
  const promptText =
    typeof lastUserMessage?.content === "string" ? lastUserMessage.content.trim() : "";

  if (!promptText || !looksLikeCurrentNewsQuery(promptText)) {
    return messages;
  }

  const searchContext = await fetchLiveNewsContext(promptText);
  if (!searchContext) {
    return messages;
  }

  return [
    ...messages,
    {
      role: "system",
      content:
        "Live search results retrieved for this request. Use these facts to answer current or time-sensitive questions accurately, mention dates/sources when helpful, and state clearly if something is missing from the results:\n\n" +
        searchContext,
    },
  ];
}
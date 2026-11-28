const BRAVE_SEARCH_API_KEY = process.env.BRAVE_SEARCH_API_KEY || "";

export async function searchWebFallback(query) {
  const cleanQuery = String(query || "").trim();
  if (!cleanQuery) return [];

  try {
    if (BRAVE_SEARCH_API_KEY) {
      const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(
        cleanQuery
      )}&count=5`;

      const res = await fetch(url, {
        headers: {
          Accept: "application/json",
          "X-Subscription-Token": BRAVE_SEARCH_API_KEY,
        },
      });

      if (res.ok) {
        const data = await res.json();
        const results = Array.isArray(data?.web?.results) ? data.web.results : [];
        return results.slice(0, 5).map((item) => ({
          title: item.title || "Web Result",
          url: item.url || "",
          snippet: item.description || "",
          external: true,
        }));
      }
    }

    // Zero-key fallback using DuckDuckGo Instant Answer API
    const ddgUrl = `https://api.duckduckgo.com/?q=${encodeURIComponent(
      cleanQuery
    )}&format=json&no_html=1&skip_disambig=1`;

    const ddgRes = await fetch(ddgUrl);
    if (!ddgRes.ok) return [];

    const ddgData = await ddgRes.json();
    const results = [];

    if (ddgData?.AbstractText) {
      results.push({
        title: ddgData.Heading || cleanQuery,
        url: ddgData.AbstractURL || "",
        snippet: ddgData.AbstractText,
        external: true,
      });
    }

    if (Array.isArray(ddgData?.RelatedTopics)) {
      for (const topic of ddgData.RelatedTopics) {
        if (results.length >= 4) break;
        if (topic?.Text && topic?.FirstURL) {
          results.push({
            title: topic.Text.split(" - ")[0] || "Related Topic",
            url: topic.FirstURL,
            snippet: topic.Text,
            external: true,
          });
        }
      }
    }

    return results;
  } catch (err) {
    console.warn("[RAG Web Search Warning]:", err?.message || err);
    return [];
  }
}
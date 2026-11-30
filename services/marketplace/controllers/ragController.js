import { buildMarketplaceRagGraph, Command } from "../services/marketplaceRagGraph.js";
import { buildRankedListingsContext } from "../services/ragIndexer.js";

const marketplaceRagGraph = buildMarketplaceRagGraph();

function buildThreadConfig(threadId) {
  return { configurable: { thread_id: threadId } };
}

function buildSourcesFromRanked(rankedContext) {
  if (!rankedContext?.matchedExact || !Array.isArray(rankedContext?.items)) {
    return [];
  }

  return rankedContext.items.map((item) => ({
    title: item.title || item.slug || "Marketplace Listing",
    slug: item.slug || "",
    url: item.slug ? `/marketplace/listings/${item.slug}` : "/marketplace",
    category: item.category || "",
    framework: item.detectedFramework || "",
    pricingType: item.pricingType || "free",
    priceAmount: item.priceAmount ?? 0,
    currency: item.currency || "USD",
    ratingAvg: Number(item.ratingAvg ?? 0),
    ratingCount: Number(item.ratingCount ?? 0),
    salesCount: Number(item.salesCount ?? 0),
    trendingScore: Number(item.trendingScore ?? 0),
    external: false,
  }));
}

function mergeSources(primarySources = [], secondarySources = []) {
  const seen = new Set();
  const merged = [];

  for (const src of [...primarySources, ...secondarySources]) {
    const key = String(src?.slug || src?.url || src?.title || "").toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    merged.push(src);
  }

  return merged;
}

export async function chatWithMarketplaceRag(req, res) {
  try {
    const message = String(
      req.body?.message ?? req.body?.query ?? req.body?.prompt ?? ""
    ).trim();

    if (!message) {
      return res.status(400).json({
        ok: false,
        error: "Please provide a message or query.",
      });
    }

    const threadId =
      String(req.body?.threadId || "").trim() ||
      `rag-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const history = Array.isArray(req.body?.history) ? req.body.history : [];
    const filters =
      req.body?.filters && typeof req.body.filters === "object"
        ? req.body.filters
        : {};
    const topK = Math.min(Math.max(Number(req.body?.topK) || 5, 1), 10);

    const rankedContext = await buildRankedListingsContext(message).catch((err) => {
      console.warn("[RAG Ranking Lookup Warning]:", err?.message || err);
      return null;
    });

    const result = await marketplaceRagGraph.invoke(
      { message, history, filters, topK, rankedContext },
      buildThreadConfig(threadId)
    );

    if (Array.isArray(result?.__interrupt__) && result.__interrupt__.length > 0) {
      const interruptPayload = result.__interrupt__[0]?.value || {};
      return res.json({
        ok: true,
        status: "interrupted",
        threadId,
        interrupts: result.__interrupt__,
        answer:
          interruptPayload.reason ||
          "Human confirmation is required before continuing.",
        sources: [],
      });
    }

    const rankedSources = buildSourcesFromRanked(rankedContext);
    const finalSources = mergeSources(rankedSources, result?.sources || []);

    return res.json({
      ok: true,
      status: "completed",
      threadId,
      mode: result.sourceMode,
      answer: result.answer,
      sources: finalSources,
    });
  } catch (err) {
    console.error("[RAG Chat Error]:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to process RAG chat request.",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
}



export async function resumeMarketplaceRag(req, res) {
  try {
    const threadId = String(req.body?.threadId || "").trim();
    if (!threadId) {
      return res.status(400).json({
        ok: false,
        error: "threadId is required to resume workflow.",
      });
    }

    const resumeValue =
      req.body?.resumeValue !== undefined ? req.body.resumeValue : true;

    const result = await marketplaceRagGraph.invoke(
      new Command({ resume: resumeValue }),
      buildThreadConfig(threadId)
    );

    if (Array.isArray(result?.__interrupt__) && result.__interrupt__.length > 0) {
      const interruptPayload = result.__interrupt__[0]?.value || {};
      return res.json({
        ok: true,
        status: "interrupted",
        threadId,
        interrupts: result.__interrupt__,
        answer:
          interruptPayload.reason ||
          "Additional human confirmation is required.",
        sources: [],
      });
    }

    return res.json({
      ok: true,
      status: "completed",
      threadId,
      mode: result.sourceMode,
      answer: result.answer,
      sources: result.sources || [],
    });
  } catch (err) {
    console.error("[RAG Resume Error]:", err);
    return res.status(500).json({
      ok: false,
      error: "Failed to resume RAG workflow.",
      details: process.env.NODE_ENV === "development" ? err.message : undefined,
    });
  }
}
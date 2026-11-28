import crypto from "crypto";
import { MarketplaceKnowledgeChunk } from "../models/MarketplaceKnowledgeChunk.js";
import { MarketplaceListing } from "../models/index.js";

const EMBEDDING_MODEL = process.env.RAG_EMBEDDING_MODEL || "gemini-embedding-001";
const CHUNK_SIZE = 700;
const CHUNK_OVERLAP = 100;
const MAX_EMBEDDING_RETRIES = 3;

function sha256(value) {
  return crypto.createHash("sha256").update(String(value || "")).digest("hex");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildListingDocumentText(listing) {
  const stack = Array.from(
    new Set([
      ...(Array.isArray(listing.techStack) ? listing.techStack : []),
      ...(Array.isArray(listing.builtWith) ? listing.builtWith : []),
    ])
  ).filter(Boolean);

  const setupCommands = Array.isArray(listing.setupCommands)
    ? listing.setupCommands.filter(Boolean).join("\n")
    : "";

  const docsText = [
    listing.description,
    listing.setupInstructionsMd,
    listing.readmeMd,
  ]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join("\n\n");

  const priceLine =
    listing.pricingType === "free"
      ? "Pricing: Free"
      : `Pricing: Paid (${listing.currency || "USD"} ${listing.priceAmount ?? "See listing"})`;

  const ratingAvg = Number(listing.ratingAvg ?? 0);
  const ratingCount = Number(listing.ratingCount ?? 0);
  const salesCount = Number(listing.salesCount ?? 0);
  const trendingScore = Number(listing.trendingScore ?? 0);

  return [
    `Title: ${listing.title || "Untitled Project"}`,
    `Slug: ${listing.slug || ""}`,
    `URL Path: /marketplace/listings/${listing.slug || listing._id}`,
    `Category: ${listing.category || "General"}`,
    `Framework: ${listing.detectedFramework || "Web"}`,
    stack.length ? `Tech Stack: ${stack.join(", ")}` : "",
    priceLine,
    `Rating: ${ratingAvg.toFixed(1)} out of 5 (${ratingCount} reviews)`,
    `Sales / Downloads: ${salesCount}`,
    `Trending Score: ${trendingScore}`,
    listing.isFeatured ? "Featured: Yes" : "Featured: No",
    listing.licenceType ? `Licence Type: ${listing.licenceType}` : "",
    listing.shortSummary ? `Summary: ${listing.shortSummary}` : "",
    setupCommands ? `Setup Commands:\n${setupCommands}` : "",
    docsText ? `Documentation & Details:\n${docsText}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function splitIntoChunks(text, chunkSize = CHUNK_SIZE, overlap = CHUNK_OVERLAP) {
  const normalized = String(text || "")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  if (!normalized) return [];
  if (normalized.length <= chunkSize) return [normalized];

  const chunks = [];
  let start = 0;

  while (start < normalized.length) {
    let end = Math.min(normalized.length, start + chunkSize);

    if (end < normalized.length) {
      const lastBreak = Math.max(
        normalized.lastIndexOf("\n\n", end),
        normalized.lastIndexOf("\n", end),
        normalized.lastIndexOf(". ", end)
      );
      if (lastBreak > start + Math.floor(chunkSize * 0.5)) {
        end = lastBreak + 1;
      }
    }

    const slice = normalized.slice(start, end).trim();
    if (slice) {
      chunks.push(slice);
    }

    if (end >= normalized.length) break;
    start = Math.max(start + 1, end - overlap);
  }

  return chunks;
}

export async function generateEmbedding(text) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    EMBEDDING_MODEL
  )}:embedContent?key=${encodeURIComponent(apiKey)}`;

  for (let attempt = 0; attempt <= MAX_EMBEDDING_RETRIES; attempt += 1) {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: `models/${EMBEDDING_MODEL}`,
        content: {
          parts: [{ text: String(text || "") }],
        },
      }),
    });

    if (res.ok) {
      const data = await res.json();
      const embedding = data?.embedding?.values;
      if (!Array.isArray(embedding) || embedding.length === 0) {
        throw new Error("Embedding API returned an empty vector");
      }
      return embedding;
    }

    const errText = await res.text().catch(() => "");
    const retryable = res.status === 429 || res.status >= 500;

    if (!retryable || attempt === MAX_EMBEDDING_RETRIES) {
      throw new Error(`Embedding request failed (${res.status}): ${errText}`);
    }

    await sleep(500 * 2 ** attempt);
  }
}

export async function removeListingKnowledge(listingId) {
  if (!listingId) return;
  await MarketplaceKnowledgeChunk.deleteMany({ listingId });
}

export async function syncListingKnowledge(listing) {
  if (!listing?._id) return { indexed: false, chunks: 0 };

  if (listing.status !== "approved") {
    await removeListingKnowledge(listing._id);
    return { indexed: false, chunks: 0, reason: "not_approved" };
  }

  const fullText = buildListingDocumentText(listing);
  const contentHash = sha256(fullText);

  const existingFirst = await MarketplaceKnowledgeChunk.findOne({
    listingId: listing._id,
    chunkIndex: 0,
  }).lean();

  if (existingFirst && existingFirst.contentHash === contentHash) {
    return { indexed: false, chunks: 0, reason: "unchanged" };
  }

  const rawChunks = splitIntoChunks(fullText);
  if (!rawChunks.length) {
    await removeListingKnowledge(listing._id);
    return { indexed: false, chunks: 0, reason: "empty_text" };
  }

  const docs = [];
  for (let i = 0; i < rawChunks.length; i += 1) {
    const content = rawChunks[i];
    const embedding = await generateEmbedding(content);
    docs.push({
      listingId: listing._id,
      slug: listing.slug || String(listing._id),
      title: listing.title || "Untitled Project",
      status: listing.status,
      pricingType: listing.pricingType || "free",
      licenceType: listing.licenceType || null,
      framework: listing.detectedFramework || null,
      chunkIndex: i,
      content,
      contentHash,
      embedding,
    });
  }

  await MarketplaceKnowledgeChunk.deleteMany({ listingId: listing._id });
  await MarketplaceKnowledgeChunk.insertMany(docs, { ordered: false });

  return { indexed: true, chunks: docs.length };
}

export async function backfillApprovedListings() {
  const listings = await MarketplaceListing.find({ status: "approved" }).lean();
  const results = [];

  for (const listing of listings) {
    const status = await syncListingKnowledge(listing);
    results.push({
      listingId: String(listing._id),
      slug: listing.slug,
      ...status,
    });
  }

  return {
    totalApproved: listings.length,
    results,
  };
}

function parseRankingQuery(queryText) {
  const q = String(queryText || "").toLowerCase();

  const limitMatch = q.match(/\b(?:top|first|show me|give me)\s+(\d{1,2})\b/);
  const limit = limitMatch
    ? Math.min(Math.max(parseInt(limitMatch[1], 10), 1), 10)
    : 5;

  const priceUnderMatch = q.match(/(?:under|below|less than)\s*\$?\s*(\d+(?:\.\d+)?)/);
  const maxPrice = priceUnderMatch ? parseFloat(priceUnderMatch[1]) : null;

  const ratingAboveMatch = q.match(/(?:rated\s*(?:above|over)|more than)\s*(\d(?:\.\d)?)/);
  const minRatingPhrase = ratingAboveMatch ? parseFloat(ratingAboveMatch[1]) : null;

  const minReviewsMatch = q.match(/(?:more than|over|>)\s*(\d+)\s*reviews?/);
  const minReviews = minReviewsMatch ? parseInt(minReviewsMatch[1], 10) : null;

  const wantsFiveStar =
    /\b5\s*(?:-|\s*)?star\b/.test(q) ||
    /\b5\s*\*\b/.test(q) ||
    /\b5\s*out\s*of\s*5\b/.test(q);

  let sort = null;
  let rankingLabel = "Ranked";

  if (
    wantsFiveStar ||
    /\b(highest[- ]rated|top[- ]rated|best[- ]rated|best reviews|excellent reviews|loving the most)\b/.test(q)
  ) {
    sort = { ratingAvg: -1, ratingCount: -1, trendingScore: -1 };
    rankingLabel = wantsFiveStar ? "5-Star / Highest Rated" : "Highest Rated";
  } else if (/\b(most reviewed|lots of .*reviews|most .*feedback)\b/.test(q)) {
    sort = { ratingCount: -1, ratingAvg: -1 };
    rankingLabel = "Most Reviewed";
  } else if (
    /\b(trending|most popular|popular|most downloaded|everyone is using|attention recently|best .*today)\b/.test(q)
  ) {
    sort = { trendingScore: -1, salesCount: -1, ratingAvg: -1 };
    rankingLabel = "Top Trending / Popular";
  }

  const filter = { status: "approved" };
  const andClauses = [];

  if (wantsFiveStar) {
    filter.ratingAvg = { $gte: 5 };
  } else if (minRatingPhrase !== null && !Number.isNaN(minRatingPhrase)) {
    filter.ratingAvg = { $gte: minRatingPhrase };
  }

  if (minReviews !== null && !Number.isNaN(minReviews)) {
    filter.ratingCount = { $gte: minReviews };
  }

  if (/\bfree\b/.test(q)) {
    filter.pricingType = "free";
  } else if (/\b(paid|premium)\b/.test(q)) {
    filter.pricingType = "paid";
  }

  if (maxPrice !== null && !Number.isNaN(maxPrice)) {
    filter.priceAmount = { ...(filter.priceAmount || {}), $lte: maxPrice };
  }

  if (/\b(e-?commerce|store)\b/.test(q)) {
    filter.category = "ecommerce";
  } else if (/\bsaas\b/.test(q)) {
    filter.category = "saas";
  } else if (/\bdashboard\b/.test(q)) {
    filter.category = "dashboards";
  } else if (/\bnext\.?js\b/.test(q)) {
    filter.category = "nextjs";
  } else if (/\bmern\b/.test(q)) {
    andClauses.push({
      $or: [
        { category: "mern" },
        { detectedFramework: /mern/i },
        { techStack: /mern|mongodb|express|react|node/i },
      ],
    });
  } else if (/\breact\b/.test(q)) {
    andClauses.push({
      $or: [
        { detectedFramework: /react/i },
        { techStack: /react/i },
        { builtWith: /react/i },
      ],
    });
  } else if (/\bportfolio\b/.test(q)) {
    andClauses.push({
      $or: [
        { title: /portfolio/i },
        { shortSummary: /portfolio/i },
        { category: "websites" },
      ],
    });
  } else if (/\bai\b/.test(q)) {
    andClauses.push({
      $or: [
        { title: /\bai\b/i },
        { shortSummary: /\bai\b/i },
        { techStack: /\bai\b|llm|openai|gemini/i },
      ],
    });
  }

  if (andClauses.length > 0) {
    filter.$and = andClauses;
  }

  const hasExplicitFilter =
    Object.keys(filter).some((k) => !["status", "$and"].includes(k)) ||
    andClauses.length > 0;

  return { filter, sort, limit, rankingLabel, hasExplicitFilter };
}

function formatRankedListingRow(item, index) {
  const ratingAvg = Number(item.ratingAvg ?? 0).toFixed(1);
  const ratingCount = Number(item.ratingCount ?? 0);
  const salesCount = Number(item.salesCount ?? 0);
  const trendingScore = Number(item.trendingScore ?? 0);
  const priceText =
    item.pricingType === "paid"
      ? `${item.currency || "USD"} ${item.priceAmount ?? 0}`
      : "Free";

  return [
    `${index + 1}. **${item.title}** (\`/marketplace/listings/${item.slug}\`)`,
    `Category: ${item.category || "other"} | Framework: ${item.detectedFramework || "custom"} | Pricing: ${priceText}`,
    `Rating: ${ratingAvg}/5 (${ratingCount} reviews) | Sales/Downloads: ${salesCount} | Trending Score: ${trendingScore}`,
    item.shortSummary ? `Summary: ${item.shortSummary}` : "",
  ]
    .filter(Boolean)
    .join(" — ");
}

export async function buildRankedListingsContext(queryText) {
  const { filter, sort, limit, rankingLabel, hasExplicitFilter } =
    parseRankingQuery(queryText);

  if (!sort && !hasExplicitFilter) {
    return null;
  }

  const projection =
    "title slug shortSummary category detectedFramework techStack pricingType priceAmount currency ratingAvg ratingCount salesCount trendingScore isFeatured";

  const exactMatches = await MarketplaceListing.find(filter)
    .sort(sort || { trendingScore: -1, ratingAvg: -1, createdAt: -1 })
    .limit(limit)
    .select(projection)
    .lean();

  if (exactMatches.length > 0) {
    return {
      matchedExact: true,
      rankingLabel,
      items: exactMatches,
      promptBlock: [
        `Exact Approved Listings (${rankingLabel}, ${exactMatches.length} matched):`,
        ...exactMatches.map(formatRankedListingRow),
      ].join("\n"),
    };
  }

  // Fallback to all approved listings sorted by requested metric when strict filter has 0 matches
  const fallbackItems = await MarketplaceListing.find({ status: "approved" })
    .sort(sort || { trendingScore: -1, ratingAvg: -1, createdAt: -1 })
    .limit(limit)
    .select(projection)
    .lean();

  return {
    matchedExact: false,
    rankingLabel,
    items: fallbackItems,
    promptBlock: [
      `No approved listings matched the strict filter (${rankingLabel}). Closest approved listings available:`,
      ...fallbackItems.map(formatRankedListingRow),
    ].join("\n"),
  };
}
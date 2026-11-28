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

  return [
    `Title: ${listing.title || "Untitled Project"}`,
    `Slug: ${listing.slug || ""}`,
    `URL Path: /marketplace/listings/${listing.slug || listing._id}`,
    `Category: ${listing.category || "General"}`,
    `Framework: ${listing.detectedFramework || "Web"}`,
    stack.length ? `Tech Stack: ${stack.join(", ")}` : "",
    priceLine,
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
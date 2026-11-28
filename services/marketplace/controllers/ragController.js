// import { MarketplaceKnowledgeChunk } from "../models/MarketplaceKnowledgeChunk.js";
// import { generateEmbedding } from "../services/ragIndexer.js";

// const CHAT_MODEL = process.env.RAG_CHAT_MODEL || "gemini-2.5-flash";
// const VECTOR_INDEX_NAME =
//   process.env.RAG_VECTOR_INDEX || "marketplace_chunks_vector_index";

// function buildVectorFilter(filters = {}) {
//   const filter = {
//     status: { $eq: "approved" },
//   };

//   if (filters.pricingType && filters.pricingType !== "all") {
//     filter.pricingType = { $eq: String(filters.pricingType).trim() };
//   }

//   if (filters.framework && filters.framework !== "all") {
//     filter.framework = { $eq: String(filters.framework).trim() };
//   }

//   if (filters.licenceType && filters.licenceType !== "all") {
//     filter.licenceType = { $eq: String(filters.licenceType).trim() };
//   }

//   return filter;
// }

// async function generateGroundedAnswer(prompt, contextText) {
//   const apiKey = process.env.GEMINI_API_KEY;
//   if (!apiKey) {
//     throw new Error("GEMINI_API_KEY is not configured");
//   }

//   const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
//     CHAT_MODEL
//   )}:generateContent?key=${encodeURIComponent(apiKey)}`;

//   const systemInstruction = [
//     "You are the VibeSite Marketplace assistant.",
//     "Answer questions using ONLY the provided marketplace listing context.",
//     "If the context does not contain enough information to answer accurately, say so clearly instead of guessing.",
//     "Include helpful listing titles and links (/marketplace/listings/<slug>) when recommending projects.",
//   ].join(" ");

//   const res = await fetch(endpoint, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       systemInstruction: {
//         parts: [{ text: systemInstruction }],
//       },
//       contents: [
//         {
//           role: "user",
//           parts: [
//             {
//               text: `Context:\n${contextText}\n\nUser Question:\n${prompt}`,
//             },
//           ],
//         },
//       ],
//       generationConfig: {
//         temperature: 0.2,
//       },
//     }),
//   });

//   if (!res.ok) {
//     const errText = await res.text().catch(() => "");
//     throw new Error(`Gemini chat request failed (${res.status}): ${errText}`);
//   }

//   const data = await res.json();
//   const parts = data?.candidates?.[0]?.content?.parts || [];
//   return parts
//     .map((p) => p?.text || "")
//     .join("")
//     .trim();
// }

// export async function chatWithMarketplaceRag(req, res) {
//   try {
//     const message = String(
//       req.body?.message ?? req.body?.query ?? req.body?.prompt ?? ""
//     ).trim();

//     if (!message) {
//       return res.status(400).json({
//         ok: false,
//         error: "Please provide a message or query.",
//       });
//     }

//     const topK = Math.min(Math.max(Number(req.body?.topK) || 5, 1), 10);
//     const queryVector = await generateEmbedding(message);
//     const filter = buildVectorFilter(req.body?.filters);

//     const matches = await MarketplaceKnowledgeChunk.aggregate([
//       {
//         $vectorSearch: {
//           index: VECTOR_INDEX_NAME,
//           path: "embedding",
//           queryVector,
//           numCandidates: Math.max(topK * 10, 40),
//           limit: topK,
//           filter,
//         },
//       },
//       {
//         $project: {
//           _id: 0,
//           listingId: 1,
//           slug: 1,
//           title: 1,
//           pricingType: 1,
//           licenceType: 1,
//           framework: 1,
//           chunkIndex: 1,
//           content: 1,
//           score: { $meta: "vectorSearchScore" },
//         },
//       },
//     ]);

//     if (!matches.length) {
//       return res.json({
//         ok: true,
//         answer:
//           "I couldn't find matching approved marketplace listings for that request.",
//         sources: [],
//       });
//     }

//     const contextText = matches
//       .map(
//         (m, idx) =>
//           `[Source ${idx + 1}] Title: ${m.title} | Slug: ${m.slug} | Path: /marketplace/listings/${m.slug} | Pricing: ${m.pricingType} | Framework: ${m.framework || "N/A"}\n${m.content}`
//       )
//       .join("\n\n---\n\n");

//     const answer = await generateGroundedAnswer(message, contextText);

//     const uniqueSources = [];
//     const seenSlugs = new Set();
//     for (const m of matches) {
//       if (!seenSlugs.has(m.slug)) {
//         seenSlugs.add(m.slug);
//         uniqueSources.push({
//           listingId: m.listingId,
//           slug: m.slug,
//           title: m.title,
//           url: `/marketplace/listings/${m.slug}`,
//           pricingType: m.pricingType,
//           framework: m.framework,
//           score: m.score,
//         });
//       }
//     }

//     return res.json({
//       ok: true,
//       answer,
//       sources: uniqueSources,
//     });
//   } catch (err) {
//     console.error("[RAG Chat Error]:", err);
//     return res.status(500).json({
//       ok: false,
//       error: "Failed to process RAG chat request.",
//       details: process.env.NODE_ENV === "development" ? err.message : undefined,
//     });
//   }
// }


import { MarketplaceKnowledgeChunk } from "../models/MarketplaceKnowledgeChunk.js";
import { generateEmbedding } from "../services/ragIndexer.js";

const CHAT_MODEL = process.env.RAG_CHAT_MODEL || "gemini-3.8-flash";
const VECTOR_INDEX_NAME =
  process.env.RAG_VECTOR_INDEX || "marketplace_chunks_vector_index";

function buildVectorFilter(filters = {}) {
  const filter = {
    status: { $eq: "approved" },
  };

  if (filters.pricingType && filters.pricingType !== "all") {
    filter.pricingType = { $eq: String(filters.pricingType).trim() };
  }

  if (filters.framework && filters.framework !== "all") {
    filter.framework = { $eq: String(filters.framework).trim() };
  }

  if (filters.licenceType && filters.licenceType !== "all") {
    filter.licenceType = { $eq: String(filters.licenceType).trim() };
  }

  return filter;
}

async function generateGroundedAnswer(prompt, contextText) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    CHAT_MODEL
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const systemInstruction = [
    "You are the VibeSite Marketplace assistant.",
    "Answer questions using ONLY the provided marketplace listing context.",
    "If the context does not contain enough information to answer accurately, say so clearly instead of guessing.",
    "Include helpful listing titles and links (/marketplace/listings/<slug>) when recommending projects.",
  ].join(" ");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Context:\n${contextText}\n\nUser Question:\n${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.2,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Gemini chat request failed (${res.status}): ${errText}`);
  }

  const data = await res.json();
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .map((p) => p?.text || "")
    .join("")
    .trim();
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

    const topK = Math.min(Math.max(Number(req.body?.topK) || 5, 1), 10);
    const queryVector = await generateEmbedding(message);
    const filter = buildVectorFilter(req.body?.filters);

    const matches = await MarketplaceKnowledgeChunk.aggregate([
      {
        $vectorSearch: {
          index: VECTOR_INDEX_NAME,
          path: "embedding",
          queryVector,
          numCandidates: Math.max(topK * 10, 40),
          limit: topK,
          filter,
        },
      },
      {
        $project: {
          _id: 0,
          listingId: 1,
          slug: 1,
          title: 1,
          pricingType: 1,
          licenceType: 1,
          framework: 1,
          chunkIndex: 1,
          content: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    if (!matches.length) {
      return res.json({
        ok: true,
        answer:
          "I couldn't find matching approved marketplace listings for that request.",
        sources: [],
      });
    }

    const contextText = matches
      .map(
        (m, idx) =>
          `[Source ${idx + 1}] Title: ${m.title} | Slug: ${m.slug} | Path: /marketplace/listings/${m.slug} | Pricing: ${m.pricingType} | Framework: ${m.framework || "N/A"}\n${m.content}`
      )
      .join("\n\n---\n\n");

    const answer = await generateGroundedAnswer(message, contextText);

    const uniqueSources = [];
    const seenSlugs = new Set();
    for (const m of matches) {
      if (!seenSlugs.has(m.slug)) {
        seenSlugs.add(m.slug);
        uniqueSources.push({
          listingId: m.listingId,
          slug: m.slug,
          title: m.title,
          url: `/marketplace/listings/${m.slug}`,
          pricingType: m.pricingType,
          framework: m.framework,
          score: m.score,
        });
      }
    }

    return res.json({
      ok: true,
      answer,
      sources: uniqueSources,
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
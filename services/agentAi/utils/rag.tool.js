// import mongoose from "mongoose";
// import KnowledgeChunk from "../models/knowledgeChunk.model.js";
// import { embedTexts } from "../config/embeddings.js";

// export const searchKnowledgeBase = async ({ query, userId, agentId }) => {
//   if (!query || !userId) {
//     return "No query or user context provided.";
//   }

//   const [queryVector] = await embedTexts([query]);

//   // Strict userId isolation + scoped to the active agent (plus "global" docs)
//   const filter = {
//     userId: new mongoose.Types.ObjectId(String(userId)),
//     agentId:
//       agentId && agentId !== "global"
//         ? { $in: [String(agentId), "global"] }
//         : "global",
//   };

//   // Run semantic vector search + cover-page/header chunk fetch in parallel
//   const [vectorResults, headerChunks] = await Promise.all([
//     KnowledgeChunk.aggregate([
//       {
//         $vectorSearch: {
//           index: "vector_index",
//           path: "embedding",
//           queryVector,
//           numCandidates: 60,
//           limit: 6,
//           filter,
//         },
//       },
//       {
//         $project: {
//           _id: 1,
//           fileName: 1,
//           content: 1,
//           score: { $meta: "vectorSearchScore" },
//         },
//       },
//     ]),
//     KnowledgeChunk.find(filter)
//       .sort({ _id: 1 })
//       .limit(2)
//       .select("_id fileName content")
//       .lean(),
//   ]);

//   // Merge & deduplicate so cover-page metadata (names, IDs, teacher, title) is never dropped
//   const seenIds = new Set();
//   const mergedResults = [];

//   for (const item of [...vectorResults, ...headerChunks]) {
//     const idStr = String(item._id);
//     if (!seenIds.has(idStr)) {
//       seenIds.add(idStr);
//       mergedResults.push(item);
//     }
//   }

//   if (!mergedResults.length) {
//     return "No relevant documents found in the user's knowledge base.";
//   }

//   console.error(
//     "\n[MCP RAG] Retrieved Chunks:",
//     JSON.stringify(
//       mergedResults.map((r, i) => ({
//         source: i + 1,
//         fileName: r.fileName,
//         score: r.score ?? "header-chunk",
//         preview: r.content?.slice(0, 150),
//       })),
//       null,
//       2
//     )
//   );

//   return mergedResults
//     .map((r, i) => `[Source ${i + 1}: ${r.fileName}]\n${r.content}`)
//     .join("\n\n---\n\n");
// };


import mongoose from "mongoose";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import { embedTexts } from "../config/embeddings.js";

const isValidContentChunk = (content = "") => {
  const cleaned = content.replace(/--\s*\d+\s*of\s*\d+\s*--/gi, "").trim();
  return cleaned.length >= 40;
};

export const searchKnowledgeBase = async ({ query, userId, agentId }) => {
  if (!query || !userId) {
    return "No query or user context provided.";
  }

  const [queryVector] = await embedTexts([query]);

  // Strict userId isolation + scoped to the active agent (plus "global" docs)
  const filter = {
    userId: new mongoose.Types.ObjectId(String(userId)),
    agentId:
      agentId && agentId !== "global"
        ? { $in: [String(agentId), "global"] }
        : "global",
  };

  // Fetch extra candidates so filtering out page-number chunks still leaves plenty of real matches
  const [vectorResults, headerChunks] = await Promise.all([
    KnowledgeChunk.aggregate([
{
        $vectorSearch: {
          index: "vector_index",
          path: "embedding",
          queryVector,
          numCandidates: 80,
          limit: 12,
          filter,
        },
      },
      {
        $project: {
          _id: 1,
          fileName: 1,
          content: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]),
    KnowledgeChunk.find(filter)
      .sort({ _id: 1 })
      .limit(4)
      .select("_id fileName content")
      .lean(),
  ]);

  const validVectorResults = vectorResults.filter((r) =>
    isValidContentChunk(r.content)
  );
  const validHeaderChunks = headerChunks
    .filter((r) => isValidContentChunk(r.content))
    .slice(0, 1); // Keep 1 cover/header chunk so metadata is preserved without wasting tokens

  // Merge, deduplicate, and cap at 5 clean chunks to stay well within Groq TPM limits
  const seenIds = new Set();
  const mergedResults = [];

  for (const item of [...validVectorResults, ...validHeaderChunks]) {
    const idStr = String(item._id);
    if (!seenIds.has(idStr)) {
      seenIds.add(idStr);
      mergedResults.push(item);
    }
    if (mergedResults.length >= 5) break;
  }

  if (!mergedResults.length) {
    return "No relevant documents found in the user's knowledge base.";
  }

  console.error(
    "\n[MCP RAG] Retrieved Chunks:",
    JSON.stringify(
      mergedResults.map((r, i) => ({
        source: i + 1,
        fileName: r.fileName,
        score: r.score ?? "header-chunk",
        preview: r.content?.slice(0, 150),
      })),
      null,
      2
    )
  );

  return mergedResults
    .map((r, i) => `[Source ${i + 1}: ${r.fileName}]\n${r.content}`)
    .join("\n\n---\n\n");
};
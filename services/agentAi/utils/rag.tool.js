import mongoose from "mongoose";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import { embedTexts } from "../config/embeddings.js";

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

  const results = await KnowledgeChunk.aggregate([
    {
      $vectorSearch: {
        index: "vector_index",
        path: "embedding",
        queryVector,
        numCandidates: 50,
        limit: 5,
        filter,
      },
    },
    {
      $project: {
        _id: 0,
        fileName: 1,
        content: 1,
        score: { $meta: "vectorSearchScore" },
      },
    },
  ]);

  if (!results.length) {
    return "No relevant documents found in the user's knowledge base.";
  }

  return results
    .map((r, i) => `[Source ${i + 1}: ${r.fileName}]\n${r.content}`)
    .join("\n\n---\n\n");
};
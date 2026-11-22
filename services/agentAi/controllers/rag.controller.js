import crypto from "crypto";
import mongoose from "mongoose";
import { PDFParse } from "pdf-parse";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import KnowledgeChunk from "../models/knowledgeChunk.model.js";
import { embedTexts } from "../config/embeddings.js";

// 1. Upload, Chunk, Embed & Save Document
export const uploadKnowledgeDocument = async (req, res) => {
  try {
    const userId = req.user._id;
    const agentId = req.body.agentId ? String(req.body.agentId) : "global";
    const file = req.file;

    if (!file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    let rawText = "";
    if (
      file.mimetype === "application/pdf" ||
      file.originalname.toLowerCase().endsWith(".pdf")
    ) {
      const parser = new PDFParse({ data: file.buffer });
      const parsed = await parser.getText();
      await parser.destroy();
      rawText = parsed.text;
    } else {
      rawText = file.buffer.toString("utf-8");
    }

    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 900,
      chunkOverlap: 150,
    });
    const docs = await splitter.createDocuments([rawText]);
    const texts = docs.map((d) => d.pageContent.trim()).filter(Boolean);

    if (!texts.length) {
      return res
        .status(400)
        .json({ success: false, message: "No readable text found in this file." });
    }

    const vectors = await embedTexts(texts);
    const docId = crypto.randomUUID();

    const records = texts.map((content, idx) => ({
      userId,
      agentId,
      docId,
      fileName: file.originalname,
      chunkIndex: idx,
      content,
      embedding: vectors[idx],
    }));

    await KnowledgeChunk.insertMany(records);

    return res.status(201).json({
      success: true,
      docId,
      fileName: file.originalname,
      chunksCreated: records.length,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: `Upload failed: ${error.message}`,
    });
  }
};

// 2. Get User's Saved Documents (persists across page refreshes)
export const getUserDocuments = async (req, res) => {
  try {
const userId = new mongoose.Types.ObjectId(String(req.user._id));    
const agentId = req.query.agentId ? String(req.query.agentId) : "global";
    const documents = await KnowledgeChunk.aggregate([
      { $match: { userId, agentId } },
      {
        $group: {
          _id: "$docId",
          docId: { $first: "$docId" },
          fileName: { $first: "$fileName" },
          chunksCreated: { $sum: 1 },
          createdAt: { $first: "$createdAt" },
        },
      },
      { $sort: { createdAt: -1 } },
    ]);

    return res.status(200).json({ success: true, documents });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Delete a Document & All Its Chunks
export const deleteKnowledgeDocument = async (req, res) => {
  try {
    // const userId = req.user._id;
    const userId = new mongoose.Types.ObjectId(String(req.user._id));
    const { docId } = req.params;

    await KnowledgeChunk.deleteMany({ userId, docId });

    return res.status(200).json({ success: true, message: "Document deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
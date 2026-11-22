import express from "express";
import multer from "multer";
import protect from "../middleware/protect.js"
import {
  uploadKnowledgeDocument,
  getUserDocuments,
  deleteKnowledgeDocument,
} from "../controllers/rag.controller.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB max
});

router.get("/", protect, getUserDocuments);
router.post("/upload", protect, upload.single("file"), uploadKnowledgeDocument);
router.delete("/:docId", protect, deleteKnowledgeDocument);

export default router;
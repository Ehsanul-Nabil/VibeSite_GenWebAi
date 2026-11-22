import express from "express";
import multer from "multer";
import { isAuth } from "../middlewares/isAuth.js";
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

router.get("/", isAuth, getUserDocuments);
router.post("/upload", isAuth, upload.single("file"), uploadKnowledgeDocument);
router.delete("/:docId", isAuth, deleteKnowledgeDocument);

export default router;
import { Router } from "express";
import multer from "multer";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import {
  publishFromStudio,
  inspectLocalArchive,
  publishFromLocal,
} from "../controllers/publishController.js";

const router = Router();

const zipUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max ZIP file
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const nameOk = file.originalname?.toLowerCase().endsWith(".zip");
    const mimeOk = [
      "application/zip",
      "application/x-zip-compressed",
      "multipart/x-zip",
      "application/octet-stream",
    ].includes(file.mimetype);

    if (!nameOk && !mimeOk) {
      return cb(
        Object.assign(new Error("Only .zip project archives are supported"), {
          statusCode: 400,
          code: "INVALID_ARCHIVE_TYPE",
        })
      );
    }
    return cb(null, true);
  },
});

router.post("/publish/from-studio", authMiddleware, publishFromStudio);
router.post(
  "/publish/inspect-local",
  authMiddleware,
  zipUpload.single("archive"),
  inspectLocalArchive
);
router.post(
  "/publish/from-local",
  authMiddleware,
  zipUpload.single("archive"),
  publishFromLocal
);

export default router;
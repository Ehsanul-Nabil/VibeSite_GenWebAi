import { Router } from "express";
import multer from "multer";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import {
  getSellerDashboard,
  updateSellerListing,
  getListingVersions,
  publishNewVersion,
} from "../controllers/sellerController.js";

const router = Router();

const versionZipUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (req, file, cb) => {
    const okName = file.originalname?.toLowerCase().endsWith(".zip");
    const okMime = [
      "application/zip",
      "application/x-zip-compressed",
      "multipart/x-zip",
      "application/octet-stream",
    ].includes(file.mimetype);

    if (!okName && !okMime) {
      return cb(
        Object.assign(new Error("Only .zip archives are accepted"), {
          statusCode: 400,
          code: "INVALID_ARCHIVE_TYPE",
        })
      );
    }
    return cb(null, true);
  },
});

router.get("/seller/dashboard", authMiddleware, getSellerDashboard);
router.patch("/seller/listings/:listingId", authMiddleware, updateSellerListing);
router.get("/seller/listings/:listingId/versions", authMiddleware, getListingVersions);
router.post(
  "/seller/listings/:listingId/versions",
  authMiddleware,
  versionZipUpload.single("archive"),
  publishNewVersion
);

export default router;
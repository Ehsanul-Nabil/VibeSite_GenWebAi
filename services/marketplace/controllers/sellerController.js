import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import yauzl from "yauzl";
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplaceProjectVersion,
  MarketplacePurchase,
} from "../models/index.js";
import { evaluateListingWithAi } from "../utils/aiReviewer.js";

const MAX_UNCOMPRESSED_BYTES = 200 * 1024 * 1024;
const IGNORED_SEGMENTS = ["node_modules", ".git", ".next", "dist", "build", ".turbo"];
const BUNDLE_STORAGE_ROOT =
  process.env.MARKETPLACE_BUNDLE_DIR ||
  path.resolve(process.cwd(), "storage", "marketplace-bundles");

const ALLOWED_CLOUD_NAME = (
  process.env.CLOUDINARY_CLOUD_NAME ||
  process.env.VITE_CLOUDINARY_CLOUD_NAME ||
  ""
).trim();

function isValidCloudinaryUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  try {
    const parsed = new URL(trimmed);
    const isHttps = parsed.protocol === "https:";
    const isCloudinaryHost = parsed.hostname === "res.cloudinary.com";
    const matchesCloud =
      !ALLOWED_CLOUD_NAME ||
      parsed.pathname.startsWith(`/${ALLOWED_CLOUD_NAME}/`);

    return isHttps && isCloudinaryHost && matchesCloud;
  } catch {
    return false;
  }
}

function normalizeScreenshotsInput(rawScreenshots) {
  let list = rawScreenshots;

  if (typeof list === "string" && list.trim()) {
    try {
      list = JSON.parse(list);
    } catch {
      list = list
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);
    }
  }

  if (!Array.isArray(list)) {
    return [];
  }

  const seenUrls = new Set();
  const normalized = [];

  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    const url =
      typeof entry === "string"
        ? entry.trim()
        : typeof entry?.url === "string"
        ? entry.url.trim()
        : "";

    if (!isValidCloudinaryUrl(url) || seenUrls.has(url)) {
      continue;
    }
    seenUrls.add(url);

    const caption =
      typeof entry === "object" && typeof entry?.caption === "string"
        ? entry.caption.trim().slice(0, 160)
        : "";

    const rawOrder =
      typeof entry === "object" && Number.isFinite(Number(entry?.order))
        ? Math.max(0, Math.floor(Number(entry.order)))
        : normalized.length;

    normalized.push({
      url,
      caption,
      order: rawOrder,
    });

    if (normalized.length >= 15) {
      break;
    }
  }

  return normalized;
}

const updateListingSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  shortSummary: z.string().trim().min(10).max(280).optional(),
  description: z.string().trim().min(10).max(20000).optional(),
  readmeMd: z.string().max(50000).optional(),
  setupInstructionsMd: z.string().max(20000).optional(),
  setupCommands: z.array(z.string().trim().min(1)).max(30).optional(),
  category: z
    .enum(["websites", "saas", "dashboards", "ecommerce", "mern", "nextjs", "other"])
    .optional(),
  techStack: z.array(z.string().trim().min(1)).max(25).optional(),
  builtWith: z.array(z.string().trim().min(1)).max(25).optional(),
  features: z.array(z.string().trim().min(1)).max(50).optional(),
  requirements: z.array(z.string().trim().min(1)).max(30).optional(),
  pricingType: z.enum(["free", "paid"]).optional(),
  priceAmount: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(1).max(10).optional(),
  licenceType: z
    .enum(["standard", "extended", "commercial", "personal"])
    .optional(),
  demoUrl: z.string().trim().url().optional().or(z.literal("")),
  thumbnailUrl: z.string().trim().max(500).optional(),
  screenshots: z
    .array(
      z.object({
        url: z.string().trim().url().max(1000),
        caption: z.string().trim().max(160).optional().default(""),
        order: z.coerce.number().int().min(0).optional().default(0),
      })
    )
    .max(15)
    .optional(),
  status: z.enum(["draft", "pending_approval", "archived"]).optional(),
  submitForApproval: z.boolean().optional(),
});

const createVersionSchema = z.object({
  version: z.string().trim().min(1).max(32),
  changelog: z.string().trim().max(5000).optional().default(""),
  submitForApproval: z.coerce.boolean().optional().default(true),
});

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function isOwnerOrAdmin(listing, req) {
  const userId = resolveUserId(req.user);
  const role = String(req.user?.role || "").toLowerCase();
  return Boolean(
    userId && (String(listing.sellerId) === String(userId) || role === "admin")
  );
}

function resolveUploadedFileBuffer(req) {
  if (req.file?.buffer) return req.file.buffer;
  const files = req.files;
  if (!files) return null;
  if (Array.isArray(files)) {
    const match =
      files.find((f) => f.fieldname === "bundle" || f.fieldname === "archive") ||
      files[0];
    return match?.buffer || null;
  }
  const candidate =
    files.bundle?.[0] || files.archive?.[0] || files.file?.[0] || null;
  return candidate?.buffer || null;
}

function safeRelativePath(rawName) {
  if (!rawName || typeof rawName !== "string") return null;
  if (
    rawName.startsWith("/") ||
    rawName.startsWith("\\") ||
    /^[a-zA-Z]:/.test(rawName)
  ) {
    return null;
  }
  const normalized = path.posix.normalize(rawName.replace(/\\/g, "/"));
  if (
    normalized === "." ||
    normalized.startsWith("..") ||
    normalized.includes("/../")
  ) {
    return null;
  }
  return normalized;
}

function resolveLocalBundlePath(sourceBundleKey) {
  const normalizedKey = String(sourceBundleKey || "").replace(/^\/+/, "");
  const resolved = path.resolve(BUNDLE_STORAGE_ROOT, normalizedKey);
  const rootWithSep = BUNDLE_STORAGE_ROOT.endsWith(path.sep)
    ? BUNDLE_STORAGE_ROOT
    : `${BUNDLE_STORAGE_ROOT}${path.sep}`;

  if (resolved !== BUNDLE_STORAGE_ROOT && !resolved.startsWith(rootWithSep)) {
    throw Object.assign(new Error("Invalid bundle storage path"), {
      statusCode: 400,
      code: "INVALID_BUNDLE_PATH",
    });
  }
  return resolved;
}

function scanZipForVersion(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        return reject(
          Object.assign(new Error("Invalid or corrupted ZIP archive"), {
            statusCode: 400,
          })
        );
      }

      let uncompressedSize = 0;
      const warnings = [];
      const files = [];

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        const unixMode = (entry.externalFileAttributes >>> 16) & 0o170000;
        if (unixMode === 0o120000) {
          zipfile.close();
          return reject(
            Object.assign(
              new Error("Symbolic links are not permitted in archives"),
              { statusCode: 400 }
            )
          );
        }

        const safePath = safeRelativePath(entry.fileName);
        if (!safePath) {
          zipfile.close();
          return reject(
            Object.assign(
              new Error(`Unsafe path in archive: ${entry.fileName}`),
              { statusCode: 400 }
            )
          );
        }

        if (/\/$/.test(entry.fileName)) {
          zipfile.readEntry();
          return;
        }

        if (safePath.split("/").some((part) => IGNORED_SEGMENTS.includes(part))) {
          zipfile.readEntry();
          return;
        }

        uncompressedSize += Number(entry.uncompressedSize) || 0;
        if (uncompressedSize > MAX_UNCOMPRESSED_BYTES) {
          zipfile.close();
          return reject(
            Object.assign(
              new Error("Archive exceeds uncompressed size limit"),
              { statusCode: 413 }
            )
          );
        }

        files.push(safePath);
        zipfile.readEntry();
      });

      zipfile.on("end", () => resolve({ fileCount: files.length, warnings }));
      zipfile.on("error", reject);
    });
  });
}

async function exportFromLinkedStudioProject(
  studioProjectId,
  userId,
  cookieHeader,
  authHeader
) {
  const projectUrl = process.env.PROJECT_SERVICE_URL;
  if (!projectUrl || typeof fetch !== "function") {
    throw Object.assign(new Error("PROJECT_SERVICE_URL is not configured"), {
      statusCode: 503,
    });
  }

  const res = await fetch(
    `${projectUrl.replace(/\/$/, "")}/api/projects/${encodeURIComponent(
      studioProjectId
    )}/export-bundle`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        ...(authHeader ? { Authorization: authHeader } : {}),
        "x-user-id": String(userId),
      },
      body: JSON.stringify({ userId }),
    }
  );

  if (!res.ok) {
    throw Object.assign(
      new Error("Failed to export linked Studio project bundle"),
      {
        statusCode:
          res.status === 403 || res.status === 404 ? res.status : 502,
      }
    );
  }

  return Buffer.from(await res.arrayBuffer());
}

async function persistBundleVersion({
  sellerId,
  listingSlug,
  versionTag,
  buffer,
}) {
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const cleanTag = versionTag.replace(/[^a-zA-Z0-9._-]/g, "_");
  const sourceBundleKey = `private-bundles/${sellerId}/${listingSlug}/v${cleanTag}-${Date.now()}.zip`;

  if (typeof globalThis.marketplaceStorage?.uploadPrivateBundle === "function") {
    await globalThis.marketplaceStorage.uploadPrivateBundle({
      key: sourceBundleKey,
      buffer,
      sha256,
    });
  } else {
    const diskPath = resolveLocalBundlePath(sourceBundleKey);
    await fs.mkdir(path.dirname(diskPath), { recursive: true });
    await fs.writeFile(diskPath, buffer);
  }

  return {
    sourceBundleKey,
    fileSizeBytes: buffer.length,
    sha256,
  };
}

function buildUpdatedModeration(
  listing,
  aiReview,
  { resetStudioPermission = false } = {}
) {
  const existing =
    listing.moderation && typeof listing.moderation.toObject === "function"
      ? listing.moderation.toObject()
      : listing.moderation || {};
  const suggestions = Array.isArray(aiReview?.suggestions)
    ? aiReview.suggestions
    : [];
  const suggestionText = suggestions.length
    ? ` Suggestions: ${suggestions.join("; ")}`
    : "";

  const studioUploadPermission = resetStudioPermission
    ? false
    : typeof listing.studioPermissionGranted === "boolean"
    ? listing.studioPermissionGranted
    : Boolean(existing.studioUploadPermission);

  const baseFeedback = `${aiReview?.feedback || ""}${suggestionText}`.trim();

  return {
    ...existing,
    reviewedBy: null,
    reviewedAt: new Date(),
    studioUploadPermission,
    feedback: baseFeedback,
    fullReport:
      typeof aiReview?.report === "string" && aiReview.report.trim().length > 0
        ? aiReview.report.trim()
        : baseFeedback || existing.fullReport || "",
    aiReview: {
      accuracyScore:
        aiReview?.accuracyScore ?? existing.aiReview?.accuracyScore ?? 0,
      correctionRate:
        aiReview?.correctionRate ?? existing.aiReview?.correctionRate ?? 0,
      studioPermissionRecommendation:
        aiReview?.studioPermissionRecommendation || "changes_recommended",
      moderationDecision:
        aiReview?.moderationDecision ||
        existing.aiReview?.moderationDecision ||
        "Requires Corrections",
      suggestions,
      reasons: Array.isArray(aiReview?.reasons) ? aiReview.reasons : [],
      requiredCorrections: Array.isArray(aiReview?.requiredCorrections)
        ? aiReview.requiredCorrections
        : [],
      prioritizedRecommendations: Array.isArray(
        aiReview?.prioritizedRecommendations
      )
        ? aiReview.prioritizedRecommendations
        : [],
      model: aiReview?.model || existing.aiReview?.model || "",
    },
  };
}

function applyStudioPermissionReset(listing) {
  listing.studioPermissionGranted = false;
  if (
    listing.studioAccessStatus === "granted" ||
    listing.studioAccessStatus === "approved"
  ) {
    listing.studioAccessStatus = "pending";
  }
}

// GET /seller/dashboard — Seller stats, status counts, filtered listings, and recent sales
export async function getSellerDashboard(req, res, next) {
  try {
    const sellerId = resolveUserId(req.user);
    const statusFilter = String(req.query.status || "all").trim();

    const allowedFilters = [
      "all",
      "draft",
      "pending_approval",
      "approved",
      "rejected",
      "archived",
    ];
    if (!allowedFilters.includes(statusFilter)) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_STATUS_FILTER",
          message: "Unsupported status filter",
        },
      });
    }

    const [allListings, completedPurchases] = await Promise.all([
      MarketplaceListing.find({ sellerId }).sort({ updatedAt: -1 }).lean(),
      MarketplacePurchase.find({ sellerId, status: "completed" })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
    ]);

    const counts = {
      all: allListings.length,
      draft: 0,
      pending_approval: 0,
      approved: 0,
      rejected: 0,
      archived: 0,
    };

    for (const item of allListings) {
      if (counts[item.status] !== undefined) {
        counts[item.status] += 1;
      }
    }

    const totalEarnings = completedPurchases.reduce(
      (acc, p) => acc + (Number(p.sellerNetEarning) || 0),
      0
    );
    const grossSalesVolume = completedPurchases.reduce(
      (acc, p) => acc + (Number(p.amountPaid) || 0),
      0
    );

    const listings =
      statusFilter === "all"
        ? allListings
        : allListings.filter((item) => item.status === statusFilter);

    return res.json({
      success: true,
      stats: {
        counts,
        totalSales: completedPurchases.length,
        grossSalesVolume,
        totalEarnings,
      },
      listings,
      recentSales: completedPurchases.slice(0, 15),
    });
  } catch (err) {
    return next(err);
  }
}

// PATCH /seller/listings/:listingId — Edit listing details or resubmit for approval
export async function updateSellerListing(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.listingId)) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_LISTING_ID", message: "Invalid listing ID" },
      });
    }

    const listing = await MarketplaceListing.findById(req.params.listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    if (!isOwnerOrAdmin(listing, req)) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "You do not own this listing" },
      });
    }

    const rawBody = req.body && typeof req.body === "object" ? { ...req.body } : {};
    const hasScreenshotsField =
      rawBody.screenshots !== undefined || rawBody.screenshotUrls !== undefined;

    if (hasScreenshotsField) {
      rawBody.screenshots = normalizeScreenshotsInput(
        rawBody.screenshots !== undefined ? rawBody.screenshots : rawBody.screenshotUrls
      );
    }

    const parsed = updateListingSchema.safeParse(rawBody);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid listing update payload",
          details: parsed.error.flatten(),
        },
      });
    }

    const data = parsed.data;
    const updatableFields = [
      "title",
      "shortSummary",
      "description",
      "readmeMd",
      "setupInstructionsMd",
      "setupCommands",
      "category",
      "techStack",
      "builtWith",
      "features",
      "requirements",
      "pricingType",
      "priceAmount",
      "currency",
      "licenceType",
      "demoUrl",
      "thumbnailUrl",
      "screenshots",
    ];

    for (const field of updatableFields) {
      if (data[field] !== undefined) {
        listing[field] = data[field];
      }
    }

    if (listing.pricingType === "free") {
      listing.priceAmount = 0;
    }

    let resetStudioPermission = false;

    if (data.status) {
      if (data.status === "pending_approval") {
        listing.status = "pending_approval";
        resetStudioPermission = true;
      } else if (data.status === "draft") {
        listing.status = "draft";
        resetStudioPermission = true;
      } else if (data.status === "archived") {
        listing.status = "archived";
      }
    } else if (data.submitForApproval === true) {
      listing.status = "pending_approval";
      resetStudioPermission = true;
    } else if (listing.status === "rejected" || listing.status === "approved") {
      listing.status = "draft";
      resetStudioPermission = true;
    }

    if (resetStudioPermission) {
      applyStudioPermissionReset(listing);
    }

    const aiReview = await evaluateListingWithAi({
      inspection: {
        fileCount: 1,
        detectedFramework: listing.detectedFramework || "Web Project",
        techStack: listing.techStack || [],
        warnings: listing.securityScan?.warnings || [],
      },
      metadata: {
        title: listing.title,
        shortSummary: listing.shortSummary,
        description: listing.description,
        category: listing.category,
        pricingType: listing.pricingType,
        priceAmount: listing.priceAmount,
        techStack: listing.techStack || [],
      },
      submitForApproval: listing.status === "pending_approval",
    });

    listing.moderation = buildUpdatedModeration(listing, aiReview, {
      resetStudioPermission,
    });

    await listing.save();

    return res.json({
      success: true,
      listing,
      aiReview,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /seller/listings/:listingId/versions — View version history (without sourceBundleKey)
export async function getListingVersions(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.listingId)) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_LISTING_ID", message: "Invalid listing ID" },
      });
    }

    const listing = await MarketplaceListing.findById(req.params.listingId).lean();
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    if (!isOwnerOrAdmin(listing, req)) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "You do not own this listing" },
      });
    }

    const versions = await MarketplaceProjectVersion.find({
      listingId: listing._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return res.json({
      success: true,
      activeVersionId: listing.activeVersionId,
      versions,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /seller/listings/:listingId/versions — Publish a new project version
export async function publishNewVersion(req, res, next) {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.listingId)) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_LISTING_ID", message: "Invalid listing ID" },
      });
    }

    const listing = await MarketplaceListing.findById(req.params.listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    if (!isOwnerOrAdmin(listing, req)) {
      return res.status(403).json({
        success: false,
        error: { code: "FORBIDDEN", message: "You do not own this listing" },
      });
    }

    const parsed = createVersionSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Version tag is required",
          details: parsed.error.flatten(),
        },
      });
    }

    const sellerId = String(listing.sellerId);
    let buffer = resolveUploadedFileBuffer(req);
    let warnings = [];
    let fileCount = 0;

    if (buffer) {
      const scan = await scanZipForVersion(buffer);
      warnings = scan.warnings;
      fileCount = scan.fileCount;
    } else if (
      listing.publishMethod === "studio_project" &&
      listing.sourceStudioProjectId
    ) {
      buffer = await exportFromLinkedStudioProject(
        listing.sourceStudioProjectId,
        resolveUserId(req.user),
        req.header("cookie") || "",
        req.header("authorization") || ""
      );
      if (!buffer || buffer.length === 0) {
        return res.status(400).json({
          success: false,
          error: {
            code: "EMPTY_BUNDLE",
            message: "Exported Studio bundle is empty",
          },
        });
      }
      const scan = await scanZipForVersion(buffer);
      warnings = scan.warnings;
      fileCount = scan.fileCount;
    } else {
      return res.status(400).json({
        success: false,
        error: {
          code: "ARCHIVE_REQUIRED",
          message: "Upload a .zip file for this new version",
        },
      });
    }

    const stored = await persistBundleVersion({
      sellerId,
      listingSlug: listing.slug,
      versionTag: parsed.data.version,
      buffer,
    });

    const aiReview = await evaluateListingWithAi({
      inspection: {
        fileCount,
        detectedFramework: listing.detectedFramework || "Web Project",
        techStack: listing.techStack || [],
        warnings,
      },
      metadata: {
        title: listing.title,
        shortSummary: listing.shortSummary,
        description: listing.description,
        category: listing.category,
        pricingType: listing.pricingType,
        priceAmount: listing.priceAmount,
        techStack: listing.techStack || [],
      },
      submitForApproval: parsed.data.submitForApproval,
    });

    const versionStatus = parsed.data.submitForApproval
      ? "pending_approval"
      : "draft";

    const createdVersion = await MarketplaceProjectVersion.create({
      listingId: listing._id,
      sellerId: listing.sellerId,
      version: parsed.data.version,
      changelog: parsed.data.changelog,
      sourceBundleKey: stored.sourceBundleKey,
      fileSizeBytes: stored.fileSizeBytes,
      sha256: stored.sha256,
      detectedFramework: listing.detectedFramework,
      detectedStack: listing.techStack,
      securityScan: {
        passed: !warnings.some((w) => String(w).startsWith("Potential ")),
        warnings,
        scannedAt: new Date(),
      },
      status: versionStatus,
    });

    listing.activeVersionId = createdVersion._id;
    if (parsed.data.submitForApproval) {
      listing.status = "pending_approval";
      applyStudioPermissionReset(listing);
      listing.moderation = buildUpdatedModeration(listing, aiReview, {
        resetStudioPermission: true,
      });
    }
    await listing.save();

    const safeVersion = await MarketplaceProjectVersion.findById(
      createdVersion._id
    ).lean();

    return res.status(201).json({
      success: true,
      version: safeVersion,
      listing,
      warnings,
      aiReview,
    });
  } catch (err) {
    return next(err);
  }
}
import fs from "fs";
import fsp from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import yauzl from "yauzl";
import {
  MarketplaceListing,
  MarketplaceProjectVersion,
  MarketplacePurchase,
} from "../models/index.js";

const BUNDLE_STORAGE_ROOT =
  process.env.MARKETPLACE_BUNDLE_DIR ||
  path.resolve(process.cwd(), "storage", "marketplace-bundles");

const PREVIEW_IGNORED_SEGMENTS = [
  "node_modules",
  ".git",
  ".next",
  "dist",
  "build",
  ".turbo",
  "coverage",
];

const PREVIEW_TEXT_EXTENSIONS = new Set([
  ".js",
  ".jsx",
  ".ts",
  ".tsx",
  ".css",
  ".scss",
  ".html",
  ".json",
  ".md",
  ".svg",
]);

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

function buildIdOrSlugQuery(rawParam) {
  const value = String(rawParam || "").trim();
  if (!value) return null;
  const normalizedSlug = value.toLowerCase();
  if (mongoose.Types.ObjectId.isValid(value)) {
    return { $or: [{ _id: value }, { slug: normalizedSlug }, { slug: value }] };
  }
  return { $or: [{ slug: normalizedSlug }, { slug: value }] };
}

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function hasStudioUploadPermission(listing) {
  if (!listing) return false;
  if (listing.status === "rejected" || listing.status === "archived") {
    return false;
  }
  if (
    listing.studioAccessStatus === "denied" ||
    listing.studioAccessStatus === "revoked"
  ) {
    return false;
  }
  if (typeof listing.studioPermissionGranted === "boolean") {
    return listing.studioPermissionGranted;
  }
  if (typeof listing.moderation?.studioPermissionGranted === "boolean") {
    return listing.moderation.studioPermissionGranted;
  }
  if (typeof listing.moderation?.studioUploadPermission === "boolean") {
    return listing.moderation.studioUploadPermission;
  }
  return listing.status === "approved";
}

function buildFallbackDownloadUrl(req, id) {
  const baseUrl =
    process.env.MARKETPLACE_SERVICE_URL ||
    process.env.PUBLIC_API_URL ||
    `${req.protocol}://${req.get("host")}`;
  if (!baseUrl || !id) return null;
  return `${baseUrl.replace(/\/$/, "")}/api/marketplace/downloads/${encodeURIComponent(
    String(id)
  )}`;
}

function extractPreviewFilesFromZip(
  buffer,
  maxFiles = 80,
  maxBytesPerFile = 250_000
) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err) return reject(err);

      const files = {};
      let count = 0;

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        if (count >= maxFiles) {
          zipfile.close();
          return resolve(files);
        }

        const rawName = String(entry.fileName || "").replace(/\\/g, "/");
        if (
          /\/$/.test(rawName) ||
          rawName.startsWith("/") ||
          rawName.includes("..")
        ) {
          zipfile.readEntry();
          return;
        }

        const segments = rawName.split("/").filter(Boolean);
        if (segments.some((seg) => PREVIEW_IGNORED_SEGMENTS.includes(seg))) {
          zipfile.readEntry();
          return;
        }

        const ext = path.posix.extname(rawName).toLowerCase();
        const size = Number(entry.uncompressedSize) || 0;
        if (!PREVIEW_TEXT_EXTENSIONS.has(ext) || size > maxBytesPerFile) {
          zipfile.readEntry();
          return;
        }

        zipfile.openReadStream(entry, (streamErr, readStream) => {
          if (streamErr) {
            zipfile.readEntry();
            return;
          }

          const chunks = [];
          let totalRead = 0;

          readStream.on("data", (chunk) => {
            totalRead += chunk.length;
            if (totalRead <= maxBytesPerFile) {
              chunks.push(chunk);
            }
          });

          readStream.on("end", () => {
            if (totalRead <= maxBytesPerFile) {
              const normalizedPath = `/${segments.join("/")}`;
              files[normalizedPath] = Buffer.concat(chunks).toString("utf8");
              count += 1;
            }
            zipfile.readEntry();
          });

          readStream.on("error", () => zipfile.readEntry());
        });
      });

      zipfile.on("end", () => resolve(files));
      zipfile.on("error", reject);
    });
  });
}

async function resolveAuthorizedBundle({ id, user }) {
  const userId = resolveUserId(user);
  if (!userId) {
    return {
      authorized: false,
      statusCode: 401,
      code: "UNAUTHORIZED",
      message: "Authentication required",
    };
  }

  if (!mongoose.Types.ObjectId.isValid(String(id || ""))) {
    return {
      authorized: false,
      statusCode: 400,
      code: "INVALID_ID",
      message: "Invalid listing or purchase ID",
    };
  }

  let purchase = null;
  let listing = await MarketplaceListing.findById(id).lean();

  if (!listing) {
    purchase = await MarketplacePurchase.findById(id).lean();
    if (purchase) {
      listing = await MarketplaceListing.findById(purchase.listingId).lean();
    }
  }

  if (!listing) {
    return {
      authorized: false,
      statusCode: 404,
      code: "NOT_FOUND",
      message: "Marketplace listing or purchase record not found",
    };
  }

  if (!purchase) {
    purchase = await MarketplacePurchase.findOne({
      listingId: listing._id,
      buyerId: userId,
      status: { $in: ["completed", "paid", "active", "claimed"] },
    }).lean();
  }

  const isOwner =
    Boolean(listing.sellerId) && String(listing.sellerId) === String(userId);
  const isAdmin = String(user.role || "").toLowerCase() === "admin";
  const isBuyer = Boolean(
    purchase && String(purchase.buyerId) === String(userId)
  );
  const isFreeApproved =
    listing.pricingType === "free" && listing.status === "approved";

  if (!isOwner && !isAdmin && !isBuyer && !isFreeApproved) {
    return {
      authorized: false,
      statusCode: 403,
      code: "ACCESS_DENIED",
      message: "Purchase or free claim required to access source code",
    };
  }

  const studioPermitted =
    isAdmin || isOwner || isBuyer || hasStudioUploadPermission(listing);

  if (!studioPermitted) {
    return {
      authorized: false,
      statusCode: 403,
      code: "STUDIO_PERMISSION_REQUIRED",
      message:
        "Admin approval is required before uploading or opening this project in VibeSite Studio",
    };
  }

  const versionQuery = listing.activeVersionId
    ? MarketplaceProjectVersion.findById(listing.activeVersionId).select(
        "+sourceBundleKey"
      )
    : MarketplaceProjectVersion.findOne({ listingId: listing._id })
        .sort({ createdAt: -1 })
        .select("+sourceBundleKey");

  const version = await versionQuery.lean();

  if (!version?.sourceBundleKey) {
    return {
      authorized: false,
      statusCode: 404,
      code: "BUNDLE_NOT_FOUND",
      message: "No source bundle is attached to this project version",
    };
  }

  return {
    authorized: true,
    userId,
    listing,
    purchase,
    version,
    studioPermitted,
    licenceType: purchase?.licenceType || listing.licenceType,
    licenceKey: purchase?.licenceKey || null,
  };
}

async function createSignedBundleDownloadUrl({
  sourceBundleKey,
  expiresInSeconds = 90,
}) {
  if (
    typeof globalThis.marketplaceStorage?.getPrivateBundleDownloadUrl ===
    "function"
  ) {
    return globalThis.marketplaceStorage.getPrivateBundleDownloadUrl({
      key: sourceBundleKey,
      expiresInSeconds,
    });
  }

  return {
    url: null,
    expiresInSeconds,
    bundleKey: sourceBundleKey,
  };
}

async function importBundleIntoProjectService({
  userId,
  cookieHeader,
  authHeader,
  listing,
  version,
  studioPermitted,
  licenceType,
  licenceKey,
  signedDownload,
}) {
  const projectUrl = process.env.PROJECT_SERVICE_URL;
  if (!projectUrl || typeof fetch !== "function") {
    throw Object.assign(new Error("PROJECT_SERVICE_URL is not configured"), {
      statusCode: 503,
      code: "PROJECT_SERVICE_UNAVAILABLE",
    });
  }

  const res = await fetch(
    `${projectUrl.replace(/\/$/, "")}/api/projects/import-marketplace`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        ...(authHeader ? { Authorization: authHeader } : {}),
        "x-user-id": String(userId),
      },
      body: JSON.stringify({
        ownerId: String(userId),
        projectName: listing.title,
        framework: listing.detectedFramework,
        techStack: listing.techStack,
        builtWith: listing.builtWith || [],
        setupCommands: listing.setupCommands || [],
        sourceBundleUrl: signedDownload?.url || null,
        sourceBundleKey: signedDownload?.url ? undefined : version.sourceBundleKey,
        sha256: version.sha256,
        version: version.version,
        marketplaceMetadata: {
          listingId: String(listing._id),
          listingSlug: listing.slug,
          versionId: String(version._id),
          licenceType,
          licenceKey,
          studioPermissionGranted: studioPermitted,
          studioUploadPermission: studioPermitted,
          importedAt: new Date().toISOString(),
        },
      }),
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw Object.assign(
      new Error(
        data?.error?.message ||
          data?.message ||
          "Failed to import project into Studio"
      ),
      {
        statusCode: res.status >= 400 && res.status < 500 ? res.status : 502,
        code: data?.error?.code || "STUDIO_IMPORT_FAILED",
      }
    );
  }

  const studioProjectId =
    data?.studioProjectId ||
    data?.projectId ||
    data?.project?._id ||
    data?.project?.id ||
    data?.data?.id ||
    data?.data?._id;

  if (!studioProjectId) {
    throw Object.assign(
      new Error("Project service did not return a created Studio project ID"),
      { statusCode: 502, code: "INVALID_PROJECT_RESPONSE" }
    );
  }

  return {
    studioProjectId: String(studioProjectId),
    redirectUrl: `/project/${studioProjectId}`,
  };
}

// GET /listings/:slug/preview-files — Unpack safe source files for Sandpack preview
export async function getListingPreviewFiles(req, res, next) {
  try {
    const rawIdOrSlug = String(req.params.slug || req.params.id || "").trim();
    const lookupQuery = buildIdOrSlugQuery(rawIdOrSlug);
    if (!lookupQuery) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_SLUG", message: "Listing slug or ID is required" },
      });
    }

    const listing = await MarketplaceListing.findOne(lookupQuery).lean();
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    const userId = resolveUserId(req.user);
    const isOwner = Boolean(
      userId && String(listing.sellerId) === String(userId)
    );
    const isAdmin = String(req.user?.role || "").toLowerCase() === "admin";

    if (listing.status !== "approved" && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    const version = listing.activeVersionId
      ? await MarketplaceProjectVersion.findById(listing.activeVersionId)
          .select("+sourceBundleKey")
          .lean()
      : await MarketplaceProjectVersion.findOne({ listingId: listing._id })
          .sort({ createdAt: -1 })
          .select("+sourceBundleKey")
          .lean();

    if (!version?.sourceBundleKey) {
      return res.json({ success: true, files: {} });
    }

    const bundlePath = resolveLocalBundlePath(version.sourceBundleKey);
    const zipBuffer = await fsp.readFile(bundlePath);
    const files = await extractPreviewFilesFromZip(zipBuffer);

    return res.json({
      success: true,
      files,
      version: version.version,
    });
  } catch (err) {
    if (err?.code === "ENOENT") {
      return res.json({ success: true, files: {} });
    }
    return next(err);
  }
}

// GET /downloads/:id — Authorized source bundle download (by purchaseId or listingId)
export async function getAuthorizedSourceDownload(req, res, next) {
  try {
    const access = await resolveAuthorizedBundle({
      id: req.params.id,
      user: req.user,
    });

    if (!access.authorized) {
      return res.status(access.statusCode).json({
        success: false,
        error: { code: access.code, message: access.message },
      });
    }

    const localFilePath = resolveLocalBundlePath(access.version.sourceBundleKey);

    try {
      await fsp.access(localFilePath, fs.constants.R_OK);
    } catch {
      return res.status(404).json({
        success: false,
        error: {
          code: "BUNDLE_FILE_MISSING",
          message:
            "Bundle archive file is not present on storage. Re-publish a listing to generate the bundle file.",
        },
      });
    }

    const safeSlug = String(
      access.listing.slug || access.listing._id || "bundle"
    ).replace(/[^a-zA-Z0-9_-]/g, "-");
    const verTag = String(access.version.version || "1.0.0").replace(
      /[^a-zA-Z0-9._-]/g,
      "-"
    );
    const fileName = `${safeSlug}-v${verTag}.zip`;

    res.setHeader("Content-Type", "application/zip");
    res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
    if (access.licenceKey) {
      res.setHeader("X-Licence-Key", access.licenceKey);
    }

    const stream = fs.createReadStream(localFilePath);
    stream.on("error", (streamErr) => {
      if (!res.headersSent) {
        next(streamErr);
      } else {
        res.destroy(streamErr);
      }
    });
    return stream.pipe(res);
  } catch (err) {
    return next(err);
  }
}

// POST /studio/import/:id — "Open in Studio" handoff into /project/:id
export async function openProjectInStudio(req, res, next) {
  try {
    const access = await resolveAuthorizedBundle({
      id: req.params.id,
      user: req.user,
    });

    if (!access.authorized) {
      return res.status(access.statusCode).json({
        success: false,
        error: { code: access.code, message: access.message },
      });
    }

    const signed = await createSignedBundleDownloadUrl({
      sourceBundleKey: access.version.sourceBundleKey,
      expiresInSeconds: 120,
    });

    const effectiveSignedDownload = signed?.url
      ? signed
      : {
          ...signed,
          url: buildFallbackDownloadUrl(req, req.params.id),
        };

    const imported = await importBundleIntoProjectService({
      userId: access.userId,
      cookieHeader: req.header("cookie") || "",
      authHeader: req.header("authorization") || "",
      listing: access.listing,
      version: access.version,
      studioPermitted: access.studioPermitted,
      licenceType: access.licenceType,
      licenceKey: access.licenceKey,
      signedDownload: effectiveSignedDownload,
    });

    const projectUrl = `/project/${imported.studioProjectId}`;

    return res.status(201).json({
      success: true,
      projectId: imported.studioProjectId,
      studioProjectId: imported.studioProjectId,
      redirectUrl: projectUrl,
      licence: {
        licenceType: access.licenceType,
        licenceKey: access.licenceKey,
      },
    });
  } catch (err) {
    return next(err);
  }
}
import {
  MarketplaceListing,
  MarketplaceProjectVersion,
  MarketplacePurchase,
} from "../models/index.js";

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function hasStudioUploadPermission(listing) {
  if (!listing) return false;
  if (listing.status === "rejected" || listing.status === "archived") {
    return false;
  }
  if (typeof listing.moderation?.studioUploadPermission === "boolean") {
    return listing.moderation.studioUploadPermission;
  }
  return listing.status === "approved";
}

/**
 * Resolves either a listingId or purchaseId and verifies whether userId has
 * legitimate access to the listing's private source bundle.
 * Explicitly selects `+sourceBundleKey` only after authorization passes.
 */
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
      status: "completed",
    }).lean();
  }

  const isOwner = String(listing.sellerId) === String(userId);
  const isAdmin = String(user.role || "").toLowerCase() === "admin";
  const isBuyer = Boolean(purchase && String(purchase.buyerId) === String(userId));
  const isFreeApproved = listing.pricingType === "free" && listing.status === "approved";
  const studioPermitted = hasStudioUploadPermission(listing);

  if (!isOwner && !isAdmin && !isBuyer && !isFreeApproved) {
    return {
      authorized: false,
      statusCode: 403,
      code: "ACCESS_DENIED",
      message: "Purchase or free claim required to access source code",
    };
  }

  if (!isAdmin && !studioPermitted) {
    return {
      authorized: false,
      statusCode: 403,
      code: "STUDIO_PERMISSION_REQUIRED",
      message:
        "Admin approval is required before uploading or opening this project in VibeSite Studio",
    };
  }

  const versionQuery = listing.activeVersionId
    ? MarketplaceProjectVersion.findById(listing.activeVersionId).select("+sourceBundleKey")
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
    licenceType: purchase?.licenceType || listing.licenceType,
    licenceKey: purchase?.licenceKey || null,
  };
}

/**
 * Generates a short-lived signed download URL via your object storage adapter.
 */
async function createSignedBundleDownloadUrl({ sourceBundleKey, expiresInSeconds = 90 }) {
  if (typeof globalThis.marketplaceStorage?.getPrivateBundleDownloadUrl === "function") {
    return globalThis.marketplaceStorage.getPrivateBundleDownloadUrl({
      key: sourceBundleKey,
      expiresInSeconds,
    });
  }

  // Fallback internal endpoint if a custom signed-URL provider isn't attached yet
  return {
    url: null,
    expiresInSeconds,
    bundleKey: sourceBundleKey,
  };
}

/**
 * Calls your existing Project Service to import the authorized bundle into VibeSite Studio.
 */
async function importBundleIntoProjectService({
  userId,
  cookieHeader,
  listing,
  version,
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

  const res = await fetch(`${projectUrl.replace(/\/$/, "")}/api/projects/import-marketplace`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      "x-user-id": String(userId),
    },
    body: JSON.stringify({
      ownerId: String(userId),
      projectName: listing.title,
      framework: listing.detectedFramework,
      techStack: listing.techStack,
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
        studioUploadPermission: hasStudioUploadPermission(listing),
        importedAt: new Date().toISOString(),
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw Object.assign(
      new Error(data?.error?.message || data?.message || "Failed to import project into Studio"),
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
    redirectUrl: data?.redirectUrl || `/studio/projects/${studioProjectId}`,
  };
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

    const signed = await createSignedBundleDownloadUrl({
      sourceBundleKey: access.version.sourceBundleKey,
      expiresInSeconds: 90,
    });

    return res.json({
      success: true,
      downloadUrl: signed.url,
      expiresInSeconds: signed.expiresInSeconds,
      project: {
        listingId: access.listing._id,
        title: access.listing.title,
        slug: access.listing.slug,
        version: access.version.version,
        fileSizeBytes: access.version.fileSizeBytes,
        sha256: access.version.sha256,
      },
      licence: {
        licenceType: access.licenceType,
        licenceKey: access.licenceKey,
      },
    });
  } catch (err) {
    return next(err);
  }
}

// POST /studio/import/:id — "Open in Studio" handoff into existing VibeSite Studio editor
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

    const imported = await importBundleIntoProjectService({
      userId: access.userId,
      cookieHeader: req.header("cookie") || "",
      listing: access.listing,
      version: access.version,
      licenceType: access.licenceType,
      licenceKey: access.licenceKey,
      signedDownload: signed,
    });

    return res.status(201).json({
      success: true,
      studioProjectId: imported.studioProjectId,
      redirectUrl: imported.redirectUrl,
      licence: {
        licenceType: access.licenceType,
        licenceKey: access.licenceKey,
      },
    });
  } catch (err) {
    return next(err);
  }
}
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplaceProjectVersion,
} from "../models/index.js";

const moderateSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  feedback: z.string().trim().max(2000).optional().default(""),
  isFeatured: z.boolean().optional(),
  trendingScore: z.coerce.number().min(0).max(100000).optional(),
});

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

// GET /admin/listings — Moderation queue (defaults to pending_approval)
export async function getModerationListings(req, res, next) {
  try {
    const status = String(req.query.status || "pending_approval").trim();
    const allowed = [
      "all",
      "draft",
      "pending_approval",
      "approved",
      "rejected",
      "archived",
    ];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_STATUS", message: "Invalid status filter" },
      });
    }

    const query = status === "all" ? {} : { status };

    const listings = await MarketplaceListing.find(query)
      .sort({ createdAt: -1 })
      .populate({
        path: "activeVersionId",
        select: "version changelog fileSizeBytes sha256 detectedFramework securityScan status createdAt",
      })
      .lean();

    return res.json({
      success: true,
      count: listings.length,
      listings,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /admin/listings/:listingId/moderate — Approve or reject listing + active version
export async function moderateListing(req, res, next) {
  try {
    const parsed = moderateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid moderation payload",
          details: parsed.error.flatten(),
        },
      });
    }

    const listing = await MarketplaceListing.findById(req.params.listingId);
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    const { decision, feedback, isFeatured, trendingScore } = parsed.data;
    const reviewerId = resolveUserId(req.user);

    if (decision === "reject" && !feedback.trim()) {
      return res.status(400).json({
        success: false,
        error: {
          code: "FEEDBACK_REQUIRED",
          message: "Please provide feedback when rejecting a listing",
        },
      });
    }

    const nextStatus = decision === "approve" ? "approved" : "rejected";
    listing.status = nextStatus;
    listing.moderation = {
      reviewedBy: reviewerId || null,
      reviewedAt: new Date(),
      feedback: decision === "approve" ? feedback || "Approved for marketplace" : feedback,
    };

    if (typeof isFeatured === "boolean") {
      listing.isFeatured = isFeatured;
    }
    if (typeof trendingScore === "number") {
      listing.trendingScore = trendingScore;
    }

    await listing.save();

    if (listing.activeVersionId) {
      await MarketplaceProjectVersion.findByIdAndUpdate(listing.activeVersionId, {
        status: nextStatus,
      });
    }

    return res.json({
      success: true,
      listing,
    });
  } catch (err) {
    return next(err);
  }
}
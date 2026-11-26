import { z } from "zod";
import {
  MarketplaceListing,
  MarketplacePurchase,
  MarketplaceReview,
} from "../models/index.js";

const listQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  category: z
    .enum(["all", "websites", "saas", "dashboards", "ecommerce", "mern", "nextjs", "other"])
    .optional()
    .default("all"),
  framework: z.string().trim().max(80).optional().default(""),
  pricingType: z.enum(["all", "free", "paid"]).optional().default("all"),
  featured: z.enum(["true", "false"]).optional(),
  trending: z.enum(["true", "false"]).optional(),
  sort: z
    .enum(["trending", "newest", "price_asc", "price_desc", "rating"])
    .optional()
    .default("trending"),
  page: z.coerce.number().int().min(1).max(1000).optional().default(1),
  limit: z.coerce.number().int().min(1).max(60).optional().default(18),
});

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

const SORT_OPTIONS = {
  trending: { trendingScore: -1, salesCount: -1, createdAt: -1 },
  newest: { createdAt: -1 },
  price_asc: { priceAmount: 1, createdAt: -1 },
  price_desc: { priceAmount: -1, createdAt: -1 },
  rating: { ratingAvg: -1, ratingCount: -1, createdAt: -1 },
};

const PUBLIC_CARD_PROJECTION = {
  title: 1,
  slug: 1,
  shortSummary: 1,
  category: 1,
  detectedFramework: 1,
  techStack: 1,
  pricingType: 1,
  priceAmount: 1,
  currency: 1,
  licenceType: 1,
  demoUrl: 1,
  thumbnailUrl: 1,
  sellerId: 1,
  sellerName: 1,
  sourceStudioProjectId: 1,
  isFeatured: 1,
  trendingScore: 1,
  salesCount: 1,
  ratingAvg: 1,
  ratingCount: 1,
  createdAt: 1,
};

export async function getMarketplaceListings(req, res, next) {
  try {
    const parsed = listQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_QUERY",
          message: "Invalid catalog filter or pagination parameters",
          details: parsed.error.flatten(),
        },
      });
    }

    const {
      q,
      category,
      framework,
      pricingType,
      featured,
      trending,
      sort,
      page,
      limit,
    } = parsed.data;

    const filter = { status: "approved" };

    if (category !== "all") {
      filter.category = category;
    }

    if (framework) {
      filter.detectedFramework = new RegExp(`^${escapeRegex(framework)}$`, "i");
    }

    if (pricingType === "free" || pricingType === "paid") {
      filter.pricingType = pricingType;
    }

    if (featured === "true") {
      filter.isFeatured = true;
    }

    if (trending === "true") {
      filter.trendingScore = { $gt: 0 };
    }

    let queryBuilder;
    let countFilter = { ...filter };

    if (q) {
      // Try full-text search first; if no text index match, gracefully fall back to regex on title/summary/stack
      countFilter = { ...filter, $text: { $search: q } };
      let total = await MarketplaceListing.countDocuments(countFilter);

      if (total === 0) {
        const regex = new RegExp(escapeRegex(q), "i");
        countFilter = {
          ...filter,
          $or: [
            { title: regex },
            { shortSummary: regex },
            { techStack: regex },
            { detectedFramework: regex },
          ],
        };
        total = await MarketplaceListing.countDocuments(countFilter);
      }

      const skip = (page - 1) * limit;
      const sortSpec =
        sort === "trending" && countFilter.$text
          ? { score: { $meta: "textScore" }, trendingScore: -1, createdAt: -1 }
          : SORT_OPTIONS[sort] || SORT_OPTIONS.trending;

      queryBuilder = MarketplaceListing.find(
        countFilter,
        countFilter.$text ? { ...PUBLIC_CARD_PROJECTION, score: { $meta: "textScore" } } : PUBLIC_CARD_PROJECTION
      )
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean();

      const items = await queryBuilder;
      return res.json({
        success: true,
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      MarketplaceListing.find(filter, PUBLIC_CARD_PROJECTION)
        .sort(SORT_OPTIONS[sort] || SORT_OPTIONS.trending)
        .skip(skip)
        .limit(limit)
        .lean(),
      MarketplaceListing.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMarketplaceListingBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    if (!slug) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_SLUG", message: "Listing slug is required" },
      });
    }

    const listing = await MarketplaceListing.findOne({ slug })
      .select("-moderation.reviewedBy")
      .populate({
        path: "activeVersionId",
        select: "version changelog detectedFramework detectedStack fileSizeBytes status createdAt",
      })
      .lean();

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace project not found" },
      });
    }

    const userId = resolveUserId(req.user);
    const isOwner = Boolean(userId && String(listing.sellerId) === String(userId));
    const isAdmin = String(req.user?.role || "").toLowerCase() === "admin";

    if (listing.status !== "approved" && !isOwner && !isAdmin) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace project not found" },
      });
    }

    let purchase = null;
    if (userId) {
      purchase = await MarketplacePurchase.findOne({
        listingId: listing._id,
        buyerId: userId,
        status: "completed",
      })
        .select("_id versionId licenceType licenceKey createdAt")
        .lean();
    }

    const reviews = await MarketplaceReview.find({ listingId: listing._id })
      .sort({ createdAt: -1 })
      .limit(20)
      .select("reviewerName rating comment createdAt")
      .lean();

    const hasPurchased = Boolean(purchase);
    const hasAccess = Boolean(
      isOwner ||
        isAdmin ||
        hasPurchased ||
        (listing.pricingType === "free" && listing.status === "approved")
    );

    // Strip moderation feedback from public non-owner/non-admin responses
    const sanitizedListing = { ...listing };
    if (!isOwner && !isAdmin) {
      delete sanitizedListing.moderation;
    }

    return res.json({
      success: true,
      listing: sanitizedListing,
      access: {
        isOwner,
        hasPurchased,
        hasAccess,
        purchaseId: purchase?._id || null,
        licenceKey: purchase?.licenceKey || null,
        licenceType: purchase?.licenceType || null,
      },
      reviews,
    });
  } catch (err) {
    return next(err);
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
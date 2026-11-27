import mongoose from "mongoose";
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplacePurchase,
  MarketplaceReview,
} from "../models/index.js";

const CATEGORY_ALIASES = {
  all: "all",
  website: "websites",
  websites: "websites",
  landing: "websites",
  frontend: "websites",
  saas: "saas",
  dashboard: "dashboards",
  dashboards: "dashboards",
  ecommerce: "ecommerce",
  "e-commerce": "ecommerce",
  store: "ecommerce",
  mern: "mern",
  fullstack: "mern",
  nextjs: "nextjs",
  "next.js": "nextjs",
  other: "other",
  backend: "other",
};

const listQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(40).optional().default("all"),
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

function buildIdOrSlugQuery(rawParam) {
  const value = String(rawParam || "").trim();
  if (!value) return null;
  const normalizedSlug = value.toLowerCase();
  if (mongoose.Types.ObjectId.isValid(value)) {
    return { $or: [{ _id: value }, { slug: normalizedSlug }, { slug: value }] };
  }
  return { $or: [{ slug: normalizedSlug }, { slug: value }] };
}

function normalizeCategoryFilter(rawCategory) {
  const key = String(rawCategory || "all").trim().toLowerCase();
  return CATEGORY_ALIASES[key] || null;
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
  builtWith: 1,
  pricingType: 1,
  priceAmount: 1,
  currency: 1,
  licenceType: 1,
  demoUrl: 1,
  thumbnailUrl: 1,
  screenshots: { $slice: 1 },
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
      category: rawCategory,
      framework,
      pricingType,
      featured,
      trending,
      sort,
      page,
      limit,
    } = parsed.data;

    const category = normalizeCategoryFilter(rawCategory);
    if (!category) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_CATEGORY",
          message: `Unsupported category filter: ${rawCategory}`,
        },
      });
    }

    const filter = { status: "approved" };

    if (category !== "all") {
      filter.category = category;
    }

    if (framework) {
      const frameworkRegex = new RegExp(`^${escapeRegex(framework)}$`, "i");
      filter.$and = [
        ...(filter.$and || []),
        {
          $or: [
            { detectedFramework: frameworkRegex },
            { techStack: frameworkRegex },
            { builtWith: frameworkRegex },
          ],
        },
      ];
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

    const skip = (page - 1) * limit;

    if (q) {
      let queryFilter = { ...filter, $text: { $search: q } };
      let total = await MarketplaceListing.countDocuments(queryFilter);
      let usedTextSearch = total > 0;

      if (!usedTextSearch) {
        const regex = new RegExp(escapeRegex(q), "i");
        queryFilter = {
          ...filter,
          $and: [
            ...(filter.$and || []),
            {
              $or: [
                { title: regex },
                { shortSummary: regex },
                { techStack: regex },
                { builtWith: regex },
                { detectedFramework: regex },
              ],
            },
          ],
        };
        total = await MarketplaceListing.countDocuments(queryFilter);
      }

      const sortSpec =
        sort === "trending" && usedTextSearch
          ? { score: { $meta: "textScore" }, trendingScore: -1, createdAt: -1 }
          : SORT_OPTIONS[sort] || SORT_OPTIONS.trending;

      const projection = usedTextSearch
        ? { ...PUBLIC_CARD_PROJECTION, score: { $meta: "textScore" } }
        : PUBLIC_CARD_PROJECTION;

      const items = await MarketplaceListing.find(queryFilter, projection)
        .sort(sortSpec)
        .skip(skip)
        .limit(limit)
        .lean();

      return res.json({
        success: true,
        category,
        items,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      });
    }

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
      category,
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
    const rawIdOrSlug = String(req.params.slug || req.params.id || "").trim();
    const lookupQuery = buildIdOrSlugQuery(rawIdOrSlug);
    if (!lookupQuery) {
      return res.status(400).json({
        success: false,
        error: { code: "INVALID_SLUG", message: "Listing slug or ID is required" },
      });
    }

    const listing = await MarketplaceListing.findOne(lookupQuery)
      .select("-moderation.reviewedBy")
      .populate({
        path: "activeVersionId",
        select:
          "version changelog detectedFramework detectedStack fileSizeBytes status createdAt",
      })
      .lean();

    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace project not found" },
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
    const hasAccess = Boolean(isOwner || isAdmin || hasPurchased);

    const sanitizedListing = { ...listing };
    if (!isOwner && !isAdmin) {
      delete sanitizedListing.moderation;
      delete sanitizedListing.studioPermissionGranted;
      delete sanitizedListing.studioAccessStatus;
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
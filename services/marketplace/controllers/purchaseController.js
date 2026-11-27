import crypto from "crypto";
import mongoose from "mongoose";
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplacePurchase,
  MarketplaceReview,
} from "../models/index.js";

const checkoutSchema = z.object({
  paymentTransactionId: z.string().trim().min(1).max(160).optional(),
  paymentMethod: z.string().trim().max(60).optional().default("card"),
  idempotencyKey: z.string().trim().min(1).max(160).optional(),
  promoCode: z.string().trim().max(60).optional(),
  cardLast4: z.string().trim().max(4).optional(),
  billingName: z.string().trim().max(120).optional(),
});

const confirmPaymentSchema = z.object({
  listingId: z.string().trim().min(1),
  buyerId: z.string().trim().min(1).optional(),
  paymentTransactionId: z.string().trim().min(1).max(160),
  amountPaid: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(1).max(10).optional().default("USD"),
  status: z
    .enum(["completed", "paid", "succeeded", "refunded"])
    .optional()
    .default("completed"),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1500).optional().default(""),
});

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function buildListingLookupQuery(idOrSlug) {
  const value = String(idOrSlug || "").trim();
  if (!value) return null;
  if (mongoose.Types.ObjectId.isValid(value)) {
    return { $or: [{ _id: value }, { slug: value }] };
  }
  return { slug: value };
}

function generateLicenceKey() {
  const partA = crypto.randomBytes(4).toString("hex").toUpperCase();
  const partB = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `VSLIC-${partA}-${partB}`;
}

function generateTransactionId(prefix = "mp_txn") {
  return `${prefix}_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
}

function calculateSellerNet(amountPaid) {
  const numericAmount = Number(amountPaid) || 0;
  if (numericAmount <= 0) return 0;

  const feeBpsRaw = Number(process.env.PLATFORM_FEE_BPS);
  const feeBps =
    Number.isFinite(feeBpsRaw) && feeBpsRaw >= 0 && feeBpsRaw <= 10000
      ? feeBpsRaw
      : 1000;
  const platformFee = (numericAmount * feeBps) / 10000;
  return Math.max(0, Number((numericAmount - platformFee).toFixed(2)));
}

/**
 * Idempotently creates a MarketplacePurchase and updates listing metrics once.
 */
async function recordPurchaseIdempotently({
  listing,
  buyerId,
  paymentTransactionId,
  amountPaid,
  currency,
  paymentMethod,
  licenceKey: providedLicenceKey,
}) {
  const existingByTx = await MarketplacePurchase.findOne({
    paymentTransactionId,
  }).lean();
  if (existingByTx) {
    return { purchase: existingByTx, alreadyExisted: true };
  }

  const existingByBuyer = await MarketplacePurchase.findOne({
    listingId: listing._id,
    buyerId,
    status: "completed",
  }).lean();
  if (existingByBuyer) {
    return { purchase: existingByBuyer, alreadyExisted: true };
  }

  const sellerNetEarning = calculateSellerNet(amountPaid);
  const licenceKey = providedLicenceKey || generateLicenceKey();

  try {
    const created = await MarketplacePurchase.create({
      listingId: listing._id,
      versionId: listing.activeVersionId || null,
      buyerId,
      sellerId: listing.sellerId,
      paymentTransactionId,
      paymentMethod: paymentMethod || (amountPaid <= 0 ? "free_claim" : "card"),
      amountPaid,
      sellerNetEarning,
      currency: currency || listing.currency || "USD",
      licenceType: listing.licenceType || "standard",
      licenceKey,
      status: "completed",
    });

    await MarketplaceListing.findByIdAndUpdate(listing._id, {
      $inc: {
        salesCount: 1,
        totalEarnings: sellerNetEarning,
        trendingScore: 2,
      },
    });

    return { purchase: created.toObject(), alreadyExisted: false };
  } catch (err) {
    if (err?.code === 11000) {
      const raced =
        (await MarketplacePurchase.findOne({ paymentTransactionId }).lean()) ||
        (await MarketplacePurchase.findOne({
          listingId: listing._id,
          buyerId,
          status: "completed",
        }).lean());
      if (raced) {
        return { purchase: raced, alreadyExisted: true };
      }
    }
    throw err;
  }
}

async function recalculateListingRating(listingId) {
  const stats = await MarketplaceReview.aggregate([
    { $match: { listingId } },
    {
      $group: {
        _id: "$listingId",
        ratingCount: { $sum: 1 },
        ratingAvg: { $avg: "$rating" },
      },
    },
  ]);

  const count = stats[0]?.ratingCount || 0;
  const avg = stats[0]?.ratingAvg ? Number(stats[0].ratingAvg.toFixed(1)) : 0;

  await MarketplaceListing.findByIdAndUpdate(listingId, {
    ratingCount: count,
    ratingAvg: avg,
  });
}

// POST /listings/:listingId/checkout — Claim free project or complete paid checkout inside marketplace
export async function checkoutListing(req, res, next) {
  try {
    const buyerId = resolveUserId(req.user);
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Please sign in first to claim or purchase this project",
        },
      });
    }

    const parsed = checkoutSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid checkout request",
          details: parsed.error.flatten(),
        },
      });
    }

    const rawIdOrSlug = req.params.listingId || req.params.id;
    const lookupQuery = buildListingLookupQuery(rawIdOrSlug);
    const listing = lookupQuery
      ? await MarketplaceListing.findOne(lookupQuery).lean()
      : null;

    if (!listing || listing.status !== "approved") {
      return res.status(404).json({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Approved marketplace project not found",
        },
      });
    }

    if (String(listing.sellerId) === String(buyerId)) {
      return res.status(400).json({
        success: false,
        error: {
          code: "SELF_PURCHASE_NOT_ALLOWED",
          message: "You already own this project as seller",
        },
      });
    }

    const alreadyOwned = await MarketplacePurchase.findOne({
      listingId: listing._id,
      buyerId,
      status: "completed",
    }).lean();

    if (alreadyOwned) {
      return res.json({
        success: true,
        alreadyOwned: true,
        licenceKey: alreadyOwned.licenceKey,
        purchase: alreadyOwned,
      });
    }

    const listingPrice = Number(listing.priceAmount ?? listing.price ?? 0);
    const isFree =
      listing.pricingType === "free" || (!Number.isNaN(listingPrice) && listingPrice <= 0);

    const amountPaid = isFree ? 0 : Math.max(0, Number(listingPrice.toFixed(2)));
    const currency = String(listing.currency || "USD").toUpperCase();
    const paymentMethod = isFree
      ? "free_claim"
      : parsed.data.paymentMethod || "card";
    const paymentTransactionId =
      parsed.data.paymentTransactionId ||
      (isFree
        ? `free-${listing._id}-${buyerId}`
        : generateTransactionId("mp_pay"));

    const result = await recordPurchaseIdempotently({
      listing,
      buyerId,
      paymentTransactionId,
      amountPaid,
      currency,
      paymentMethod,
    });

    return res.status(result.alreadyExisted ? 200 : 201).json({
      success: true,
      alreadyOwned: result.alreadyExisted,
      licenceKey: result.purchase.licenceKey,
      purchase: result.purchase,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /payments/confirm — Idempotent webhook / order confirmation endpoint
export async function confirmPaymentOrder(req, res, next) {
  try {
    const parsed = confirmPaymentSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid payment confirmation payload",
          details: parsed.error.flatten(),
        },
      });
    }

    const {
      listingId,
      buyerId: bodyBuyerId,
      paymentTransactionId,
      amountPaid,
      currency,
      status,
    } = parsed.data;
    const buyerId = bodyBuyerId || resolveUserId(req.user);

    if (!buyerId) {
      return res.status(400).json({
        success: false,
        error: { code: "BUYER_ID_REQUIRED", message: "buyerId is required" },
      });
    }

    if (status === "refunded") {
      const existing = await MarketplacePurchase.findOne({
        paymentTransactionId,
      }).lean();

      const refunded = await MarketplacePurchase.findOneAndUpdate(
        { paymentTransactionId },
        { $set: { status: "refunded" } },
        { new: true }
      ).lean();

      if (existing && existing.status === "completed") {
        await MarketplaceListing.findByIdAndUpdate(existing.listingId, {
          $inc: {
            salesCount: -1,
            totalEarnings: -(Number(existing.sellerNetEarning) || 0),
            trendingScore: -2,
          },
        });
      }

      return res.json({
        success: true,
        status: "refunded",
        purchase: refunded || null,
      });
    }

    const lookupQuery = buildListingLookupQuery(listingId);
    const listing = lookupQuery
      ? await MarketplaceListing.findOne(lookupQuery).lean()
      : null;
    if (!listing) {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace listing not found" },
      });
    }

    const finalAmount =
      listing.pricingType === "free"
        ? 0
        : typeof amountPaid === "number"
          ? amountPaid
          : Number(listing.priceAmount);

    const result = await recordPurchaseIdempotently({
      listing,
      buyerId,
      paymentTransactionId,
      amountPaid: finalAmount,
      currency: currency || listing.currency || "USD",
    });

    return res.status(result.alreadyExisted ? 200 : 201).json({
      success: true,
      alreadyExisted: result.alreadyExisted,
      purchase: result.purchase,
    });
  } catch (err) {
    return next(err);
  }
}

// GET /purchases — Buyer's purchased & free-claimed projects with licence and setup info
export async function getMyPurchases(req, res, next) {
  try {
    const buyerId = resolveUserId(req.user);

    const purchases = await MarketplacePurchase.find({
      buyerId,
      status: "completed",
    })
      .sort({ createdAt: -1 })
      .populate({
        path: "listingId",
        select:
          "title slug shortSummary category detectedFramework techStack builtWith setupCommands licenceType studioPermissionGranted studioAccessStatus thumbnailUrl demoUrl setupInstructionsMd readmeMd sellerName activeVersionId",
      })
      .populate({
        path: "versionId",
        select: "version changelog detectedFramework fileSizeBytes createdAt",
      })
      .lean();

    return res.json({
      success: true,
      count: purchases.length,
      purchases,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /listings/:listingId/reviews — Verified buyer creates or updates a rating/review
export async function upsertListingReview(req, res, next) {
  try {
    const buyerId = resolveUserId(req.user);
    if (!buyerId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Please sign in first to submit a review",
        },
      });
    }

    const parsed = reviewSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Rating must be an integer between 1 and 5",
          details: parsed.error.flatten(),
        },
      });
    }

    const rawIdOrSlug = req.params.listingId || req.params.id;
    const lookupQuery = buildListingLookupQuery(rawIdOrSlug);
    const listing = lookupQuery
      ? await MarketplaceListing.findOne(lookupQuery).lean()
      : null;
    if (!listing || listing.status !== "approved") {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Marketplace project not found" },
      });
    }

    const hasPurchased = await MarketplacePurchase.exists({
      listingId: listing._id,
      buyerId,
      status: "completed",
    });

    if (!hasPurchased) {
      return res.status(403).json({
        success: false,
        error: {
          code: "PURCHASE_REQUIRED",
          message:
            "Only users who have acquired this project can leave a review",
        },
      });
    }

    const reviewerName =
      req.user?.name || req.user?.username || req.user?.email || "Verified Buyer";

    const review = await MarketplaceReview.findOneAndUpdate(
      { listingId: listing._id, buyerId },
      {
        $set: {
          reviewerName,
          rating: parsed.data.rating,
          comment: parsed.data.comment,
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    await recalculateListingRating(listing._id);

    return res.status(201).json({
      success: true,
      review,
    });
  } catch (err) {
    return next(err);
  }
}
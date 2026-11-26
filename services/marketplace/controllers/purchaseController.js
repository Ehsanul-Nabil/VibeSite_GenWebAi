import crypto from "crypto";
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplacePurchase,
  MarketplaceReview,
} from "../models/index.js";

const checkoutSchema = z.object({
  paymentTransactionId: z.string().trim().min(1).max(160).optional(),
  paymentMethod: z.string().trim().max(60).optional().default("default"),
  idempotencyKey: z.string().trim().min(1).max(160).optional(),
});

const confirmPaymentSchema = z.object({
  listingId: z.string().trim().min(1),
  buyerId: z.string().trim().min(1).optional(),
  paymentTransactionId: z.string().trim().min(1).max(160),
  amountPaid: z.coerce.number().min(0).optional(),
  currency: z.string().trim().min(1).max(10).optional().default("USD"),
  status: z.enum(["completed", "paid", "succeeded", "refunded"]).optional().default("completed"),
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1500).optional().default(""),
});

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function generateLicenceKey() {
  const partA = crypto.randomBytes(4).toString("hex").toUpperCase();
  const partB = crypto.randomBytes(4).toString("hex").toUpperCase();
  return `VSLIC-${partA}-${partB}`;
}

function calculateSellerNet(amountPaid) {
  const numericAmount = Number(amountPaid) || 0;
  if (numericAmount <= 0) return 0;

  const feeBpsRaw = Number(process.env.PLATFORM_FEE_BPS);
  const feeBps = Number.isFinite(feeBpsRaw) && feeBpsRaw >= 0 && feeBpsRaw <= 10000 ? feeBpsRaw : 1000;
  const platformFee = (numericAmount * feeBps) / 10000;
  return Math.max(0, Number((numericAmount - platformFee).toFixed(2)));
}

/**
 * Calls your existing payment service to charge/authorize a paid marketplace order.
 * Supports pluggable adapter or internal HTTP call to PAYMENT_SERVICE_URL.
 */
async function chargeViaPaymentService({
  listing,
  buyerId,
  buyerEmail,
  paymentMethod,
  idempotencyKey,
  cookieHeader,
}) {
  if (typeof globalThis.marketplacePaymentClient?.charge === "function") {
    return globalThis.marketplacePaymentClient.charge({
      listing,
      buyerId,
      buyerEmail,
      paymentMethod,
      idempotencyKey,
    });
  }

  const paymentUrl = process.env.PAYMENT_SERVICE_URL;
  if (!paymentUrl || typeof fetch !== "function") {
    throw Object.assign(
      new Error("PAYMENT_SERVICE_URL is not configured for paid marketplace checkout"),
      { statusCode: 503, code: "PAYMENT_SERVICE_UNAVAILABLE" }
    );
  }

  const res = await fetch(`${paymentUrl.replace(/\/$/, "")}/api/payments/charge`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      "x-user-id": String(buyerId),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      userId: String(buyerId),
      email: buyerEmail || undefined,
      amount: listing.priceAmount,
      currency: listing.currency || "USD",
      paymentMethod,
      idempotencyKey,
      referenceType: "marketplace_listing",
      referenceId: String(listing._id),
      metadata: {
        listingId: String(listing._id),
        listingSlug: listing.slug,
        sellerId: String(listing.sellerId),
        licenceType: listing.licenceType,
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data?.success === false) {
    throw Object.assign(
      new Error(data?.error?.message || data?.message || "Payment authorization failed"),
      {
        statusCode: res.status >= 400 && res.status < 500 ? res.status : 502,
        code: data?.error?.code || "PAYMENT_FAILED",
      }
    );
  }

  const transactionId =
    data?.transactionId ||
    data?.paymentTransactionId ||
    data?.data?.transactionId ||
    data?.data?.id ||
    data?.id;

  if (!transactionId) {
    throw Object.assign(
      new Error("Payment service did not return a transaction identifier"),
      { statusCode: 502, code: "INVALID_PAYMENT_RESPONSE" }
    );
  }

  return {
    paymentTransactionId: String(transactionId),
    amountPaid: Number(data?.amountPaid ?? data?.amount ?? listing.priceAmount),
    currency: String(data?.currency || listing.currency || "USD").toUpperCase(),
  };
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
}) {
  // 1. Check if this transaction or (listingId, buyerId) purchase already exists
  const existingByTx = await MarketplacePurchase.findOne({ paymentTransactionId }).lean();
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
  const licenceKey = generateLicenceKey();

  try {
    const created = await MarketplacePurchase.create({
      listingId: listing._id,
      versionId: listing.activeVersionId || null,
      buyerId,
      sellerId: listing.sellerId,
      paymentTransactionId,
      amountPaid,
      sellerNetEarning,
      currency: currency || listing.currency || "USD",
      licenceType: listing.licenceType,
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
    // Handle race condition on unique index (listingId + buyerId or paymentTransactionId)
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

// POST /listings/:listingId/checkout — Claim free project or pay via existing payment service
export async function checkoutListing(req, res, next) {
  try {
    const buyerId = resolveUserId(req.user);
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

    const listing = await MarketplaceListing.findById(req.params.listingId).lean();
    if (!listing || listing.status !== "approved") {
      return res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Approved marketplace project not found" },
      });
    }

    if (String(listing.sellerId) === String(buyerId)) {
      return res.status(400).json({
        success: false,
        error: { code: "SELF_PURCHASE_NOT_ALLOWED", message: "You already own this project as seller" },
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
        purchase: alreadyOwned,
      });
    }

    const isFree = listing.pricingType === "free" || Number(listing.priceAmount) === 0;
    const idempotencyKey =
      parsed.data.idempotencyKey ||
      req.header("idempotency-key") ||
      `mp-order-${listing._id}-${buyerId}`;

    let paymentTransactionId;
    let amountPaid;
    let currency;

    if (isFree) {
      paymentTransactionId = `free-${listing._id}-${buyerId}`;
      amountPaid = 0;
      currency = listing.currency || "USD";
    } else {
      const chargeResult = await chargeViaPaymentService({
        listing,
        buyerId,
        buyerEmail: req.user?.email || null,
        paymentMethod: parsed.data.paymentMethod,
        idempotencyKey,
        cookieHeader: req.header("cookie") || "",
      });
      paymentTransactionId = chargeResult.paymentTransactionId;
      amountPaid = chargeResult.amountPaid;
      currency = chargeResult.currency;
    }

    const result = await recordPurchaseIdempotently({
      listing,
      buyerId,
      paymentTransactionId,
      amountPaid,
      currency,
    });

    return res.status(result.alreadyExisted ? 200 : 201).json({
      success: true,
      alreadyOwned: result.alreadyExisted,
      purchase: result.purchase,
    });
  } catch (err) {
    return next(err);
  }
}

// POST /payments/confirm — Idempotent webhook / payment service confirmation endpoint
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

    const { listingId, buyerId: bodyBuyerId, paymentTransactionId, amountPaid, currency, status } =
      parsed.data;
    const buyerId = bodyBuyerId || resolveUserId(req.user);

    if (!buyerId) {
      return res.status(400).json({
        success: false,
        error: { code: "BUYER_ID_REQUIRED", message: "buyerId is required" },
      });
    }

    if (status === "refunded") {
      const refunded = await MarketplacePurchase.findOneAndUpdate(
        { paymentTransactionId },
        { $set: { status: "refunded" } },
        { new: true }
      ).lean();

      return res.json({
        success: true,
        status: "refunded",
        purchase: refunded || null,
      });
    }

    const listing = await MarketplaceListing.findById(listingId).lean();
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
          "title slug shortSummary category detectedFramework techStack licenceType thumbnailUrl demoUrl setupInstructionsMd readmeMd sellerName activeVersionId",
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

    const listing = await MarketplaceListing.findById(req.params.listingId).lean();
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
          message: "Only users who have acquired this project can leave a review",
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
import mongoose from "mongoose";

const { Schema } = mongoose;

const MarketplacePurchaseSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      index: true,
    },
    versionId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceProjectVersion",
      default: null,
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    paymentTransactionId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    amountPaid: {
      type: Number,
      required: true,
      min: 0,
    },
    sellerNetEarning: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
    },
    licenceType: {
      type: String,
      enum: ["standard", "extended", "commercial", "personal"],
      required: true,
    },
    licenceKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ["completed", "refunded"],
      default: "completed",
      index: true,
    },
  },
  { timestamps: true }
);

MarketplacePurchaseSchema.index(
  { listingId: 1, buyerId: 1 },
  { unique: true }
);
MarketplacePurchaseSchema.index({ buyerId: 1, status: 1, createdAt: -1 });
MarketplacePurchaseSchema.index({ sellerId: 1, status: 1, createdAt: -1 });

const MarketplacePurchase =
  mongoose.models.MarketplacePurchase ||
  mongoose.model("MarketplacePurchase", MarketplacePurchaseSchema);

export default MarketplacePurchase;
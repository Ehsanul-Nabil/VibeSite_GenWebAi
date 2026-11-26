import mongoose from "mongoose";

const { Schema } = mongoose;

const MarketplaceReviewSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      index: true,
    },
    buyerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    reviewerName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1500,
    },
  },
  { timestamps: true }
);

MarketplaceReviewSchema.index({ listingId: 1, buyerId: 1 }, { unique: true });
MarketplaceReviewSchema.index({ listingId: 1, createdAt: -1 });

const MarketplaceReview =
  mongoose.models.MarketplaceReview ||
  mongoose.model("MarketplaceReview", MarketplaceReviewSchema);

export default MarketplaceReview;
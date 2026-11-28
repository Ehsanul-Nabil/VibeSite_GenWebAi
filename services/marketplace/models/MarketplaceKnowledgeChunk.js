import mongoose from "mongoose";

const marketplaceKnowledgeChunkSchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      default: "approved",
      index: true,
    },
    pricingType: {
      type: String,
      default: "free",
    },
    licenceType: {
      type: String,
      default: null,
    },
    framework: {
      type: String,
      default: null,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    contentHash: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      required: true,
    },
  },
  { timestamps: true }
);

marketplaceKnowledgeChunkSchema.index({ listingId: 1, chunkIndex: 1 }, { unique: true });

export const MarketplaceKnowledgeChunk =
  mongoose.models.MarketplaceKnowledgeChunk ||
  mongoose.model("MarketplaceKnowledgeChunk", marketplaceKnowledgeChunkSchema);
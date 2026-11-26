import mongoose from "mongoose";

const { Schema } = mongoose;

const ScreenshotSchema = new Schema(
  {
    url: { type: String, required: true, trim: true },
    caption: { type: String, default: "", trim: true, maxlength: 160 },
    order: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const GithubSourceSchema = new Schema(
  {
    repoUrl: { type: String, default: "", trim: true },
    branch: { type: String, default: "main", trim: true },
    commitSha: { type: String, default: "", trim: true },
  },
  { _id: false }
);

const ModerationSchema = new Schema(
  {
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    feedback: { type: String, default: "", trim: true, maxlength: 2000 },
  },
  { _id: false }
);

const MarketplaceListingSchema = new Schema(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sellerName: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    publishMethod: {
      type: String,
      enum: ["studio_project", "local_upload", "github_import"],
      required: true,
      index: true,
    },
    sourceStudioProjectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },
    githubSource: {
      type: GithubSourceSchema,
      default: () => ({}),
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    shortSummary: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 280,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 20000,
    },
    readmeMd: {
      type: String,
      default: "",
      maxlength: 50000,
    },
    setupInstructionsMd: {
      type: String,
      default: "",
      maxlength: 20000,
    },
    category: {
      type: String,
      enum: [
        "websites",
        "saas",
        "dashboards",
        "ecommerce",
        "mern",
        "nextjs",
        "other",
      ],
      required: true,
      index: true,
    },
    detectedFramework: {
      type: String,
      default: "custom",
      trim: true,
      maxlength: 80,
    },
    techStack: [{ type: String, trim: true, maxlength: 50 }],
    features: [{ type: String, trim: true, maxlength: 200 }],
    requirements: [{ type: String, trim: true, maxlength: 200 }],
    pricingType: {
      type: String,
      enum: ["free", "paid"],
      default: "free",
      index: true,
    },
    priceAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    currency: {
      type: String,
      default: "USD",
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    licenceType: {
      type: String,
      enum: ["standard", "extended", "commercial", "personal"],
      default: "standard",
    },
    demoUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    thumbnailUrl: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    screenshots: {
      type: [ScreenshotSchema],
      default: [],
    },
    activeVersionId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceProjectVersion",
      default: null,
    },
    status: {
      type: String,
      enum: ["draft", "pending_approval", "approved", "rejected", "archived"],
      default: "draft",
      index: true,
    },
    moderation: {
      type: ModerationSchema,
      default: () => ({}),
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    trendingScore: {
      type: Number,
      default: 0,
      index: true,
    },
    salesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    ratingAvg: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

MarketplaceListingSchema.index({
  title: "text",
  shortSummary: "text",
  description: "text",
  techStack: "text",
});
MarketplaceListingSchema.index({ status: 1, category: 1, createdAt: -1 });
MarketplaceListingSchema.index({ status: 1, isFeatured: 1, trendingScore: -1 });
MarketplaceListingSchema.index({ sellerId: 1, status: 1, updatedAt: -1 });

MarketplaceListingSchema.pre("validate", function normalizePricing(next) {
  if (this.pricingType === "free") {
    this.priceAmount = 0;
  }
  next();
});

const MarketplaceListing =
  mongoose.models.MarketplaceListing ||
  mongoose.model("MarketplaceListing", MarketplaceListingSchema);

export default MarketplaceListing;
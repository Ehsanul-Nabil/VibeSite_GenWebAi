import mongoose from "mongoose";

const { Schema } = mongoose;

const ArchiveManifestSchema = new Schema(
  {
    fileCount: { type: Number, default: 0, min: 0 },
    files: [{ type: String, trim: true, maxlength: 500 }],
    flaggedFiles: [{ type: String, trim: true, maxlength: 500 }],
  },
  { _id: false }
);

const SecurityScanSchema = new Schema(
  {
    passed: { type: Boolean, default: false },
    warnings: [{ type: String, trim: true, maxlength: 300 }],
    scannedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const MarketplaceProjectVersionSchema = new Schema(
  {
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "MarketplaceListing",
      required: true,
      index: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    version: {
      type: String,
      required: true,
      trim: true,
      maxlength: 32,
    },
    changelog: {
      type: String,
      default: "",
      trim: true,
      maxlength: 5000,
    },
    // Private object storage key — excluded by default so public queries cannot leak it
    sourceBundleKey: {
      type: String,
      required: true,
      trim: true,
      select: false,
    },
    fileSizeBytes: {
      type: Number,
      required: true,
      min: 1,
    },
    sha256: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      minlength: 64,
      maxlength: 64,
    },
    detectedFramework: {
      type: String,
      default: "custom",
      trim: true,
      maxlength: 80,
    },
    detectedStack: [{ type: String, trim: true, maxlength: 50 }],
    archiveManifest: {
      type: ArchiveManifestSchema,
      default: () => ({ fileCount: 0, files: [], flaggedFiles: [] }),
    },
    securityScan: {
      type: SecurityScanSchema,
      default: () => ({ passed: false, warnings: [], scannedAt: new Date() }),
    },
    status: {
      type: String,
      enum: ["draft", "pending_approval", "approved", "rejected"],
      default: "pending_approval",
      index: true,
    },
  },
  { timestamps: true }
);

MarketplaceProjectVersionSchema.index(
  { listingId: 1, version: 1 },
  { unique: true }
);
MarketplaceProjectVersionSchema.index({ listingId: 1, createdAt: -1 });

const MarketplaceProjectVersion =
  mongoose.models.MarketplaceProjectVersion ||
  mongoose.model("MarketplaceProjectVersion", MarketplaceProjectVersionSchema);

export default MarketplaceProjectVersion;
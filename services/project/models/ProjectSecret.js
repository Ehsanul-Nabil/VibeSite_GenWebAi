import mongoose from "mongoose";

const ProjectSecretSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      unique: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    provider: {
      type: String,
      enum: ["ai_managed", "mongodb_atlas", "local_tunnel", "custom_sql"],
      default: "ai_managed",
    },
    // Masked display string for UI only (e.g. "mongodb+srv://admin:****@cluster0.mongodb.net/gym")
    maskedUri: { type: String, default: "" },
    // AES-256-GCM encrypted payload (iv:authTag:ciphertext)
    encryptedUri: { type: String, required: true },
    dbName: { type: String, default: "vibesite_app" },
    verifiedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const ProjectSecret = mongoose.model("ProjectSecret", ProjectSecretSchema);
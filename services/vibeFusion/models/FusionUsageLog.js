import mongoose from "mongoose";

const fusionUsageLogSchema = new mongoose.Schema(
  {
    requestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ["chat", "compare", "consensus"],
      required: true,
    },
    models: [
      {
        modelId: String,
        role: { type: String, enum: ["participant", "synthesis", "chat"], default: "chat" },
        status: { type: String, enum: ["success", "error"], default: "success" },
        promptTokens: { type: Number, default: 0 },
        completionTokens: { type: Number, default: 0 },
        totalTokens: { type: Number, default: 0 },
        latencyMs: { type: Number, default: 0 },
        estimatedUsd: { type: Number, default: 0 },
        creditsCharged: { type: Number, default: 0 },
        errorMessage: { type: String, default: null },
      },
    ],
    totalPromptTokens: { type: Number, default: 0 },
    totalCompletionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    totalCreditsCharged: { type: Number, default: 0 },
    billingStatus: {
      type: String,
      enum: ["pending", "settled", "waived", "failed"],
      default: "pending",
    },
  },
  { timestamps: true }
);

fusionUsageLogSchema.index({ userId: 1, createdAt: -1 });

const FusionUsageLog =
  mongoose.models.FusionUsageLog ||
  mongoose.model("FusionUsageLog", fusionUsageLogSchema);

export default FusionUsageLog;
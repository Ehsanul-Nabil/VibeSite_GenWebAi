import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    modelId: {
      type: String,
      default: null,
    },
    provider: {
      type: String,
      default: null,
    },
    usage: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      totalTokens: { type: Number, default: 0 },
      latencyMs: { type: Number, default: 0 },
      creditsCharged: { type: Number, default: 0 },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const fusionConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
      default: "New Fusion Chat",
    },
    activeModelId: {
      type: String,
      default: null,
    },
    messages: {
      type: [messageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

fusionConversationSchema.index({ userId: 1, updatedAt: -1 });
fusionConversationSchema.index({ _id: 1, userId: 1 });

const FusionConversation =
  mongoose.models.FusionConversation ||
  mongoose.model("FusionConversation", fusionConversationSchema);

export default FusionConversation;
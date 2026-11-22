import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const chatHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    agentId: { type: String, default: "global", index: true }, // "global" or agent _id
    threadId: { type: String, required: true, unique: true, index: true },
    title: { type: String, default: "New Chat" },
    messages: [chatMessageSchema],
  },
  { timestamps: true }
);

export default mongoose.model("ChatHistory", chatHistorySchema);
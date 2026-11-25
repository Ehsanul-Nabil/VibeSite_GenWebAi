import mongoose from "mongoose";

const MessageSchema = new mongoose.Schema({
  role: { type: String, enum: ["user", "assistant"], required: true },
  content: { type: String, required: true },
  quickReplies: { type: [String], default: [] }, // Clickable suggestion pills
  timestamp: { type: Date, default: Date.now },
});

const ProjectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    description: { type: String, default: "" },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Human-in-the-Loop (HITL) Discovery & Approval State
    brief: {
      summary: { type: String, default: "" },
      targetUsers: { type: [String], default: [] },
      selectedFeatures: { type: [String], default: [] },
      optionalAddOns: { type: [String], default: [] },
    },
    estimatedCredits: { type: Number, default: 50 },
    pendingToolApproval: { type: mongoose.Schema.Types.Mixed, default: null },
    sandboxUrls: { type: mongoose.Schema.Types.Mixed, default: null },

    // Full-stack files (/server/* + /client/*)
    files: { type: mongoose.Schema.Types.Mixed, default: {} },
    entities: { type: Array, default: [] },
    apiEndpoints: { type: Array, default: [] },
    seedData: { type: Array, default: [] },

    // Version history snapshots (v1, v2, ...)
    versions: [
      {
        version: Number,
        label: String,
        files: mongoose.Schema.Types.Mixed,
        createdAt: { type: Date, default: Date.now },
      },
    ],

    messages: [MessageSchema],
    version: { type: Number, default: 0 },
    status: {
      type: String,
      enum: [
        "pending",
        "clarifying",         // AI asking discovery questions & quick-reply chips
        "awaiting_approval",  // Plan & feature checklist ready; waiting for "Develop" click
        "generating",         // Building Backend + Frontend code
        "testing",            // Sandbox verification, dependency install & API testing
        "revising",
        "completed",
        "failed",
      ],
      default: "pending",
    },
    filesPlanned: { type: Array, default: [] },
    filesGenerated: { type: [String], default: [] },
    currentFile: { type: String, default: null },
    error: { type: String, default: null },
    published: { type: Boolean, default: false },
  },
  { timestamps: true, minimize: false }
);

export const Project = mongoose.model("Project", ProjectSchema);
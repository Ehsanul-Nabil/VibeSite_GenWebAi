import mongoose from "mongoose";

const RuntimeRecordSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    collectionName: {
      type: String,
      required: true,
      index: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { timestamps: true }
);

RuntimeRecordSchema.index({ projectId: 1, collectionName: 1 });

export const RuntimeRecord = mongoose.model("RuntimeRecord", RuntimeRecordSchema);
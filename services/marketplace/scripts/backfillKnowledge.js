
import "dotenv/config";
import mongoose from "mongoose";
import connectDB from "../config/db.js";
import { backfillApprovedListings } from "../services/ragIndexer.js";

async function main() {
  await connectDB();
  const summary = await backfillApprovedListings();
  console.log("Backfill complete:", JSON.stringify(summary, null, 2));
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});

import mongoose from "mongoose";
import dns from "node:dns";

// Force Node.js to use public DNS servers (Google & Cloudflare)
dns.setServers(["8.8.8.8", "1.1.1.1"]);

export default async function connectDB() {
  mongoose.connection.on("connected", () => {
    console.log("[Marketplace DB] Successfully connected to MongoDB.");
  });
  await mongoose.connect(process.env.MONGO_URI);
}
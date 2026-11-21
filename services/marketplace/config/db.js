import mongoose from "mongoose";

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`[Marketplace DB] MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error("[Marketplace DB] Connection failed:", error.message);
    process.exit(1);
  }
};

export default connectDB;
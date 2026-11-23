import dotenv from "dotenv";
import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";

dotenv.config();

const client = new MongoClient(process.env.MONGO_URI, {
  maxPoolSize: 10,
  minPoolSize: 1,
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  connectTimeoutMS: 10000,
  family: 4, // Forces IPv4 on Windows to prevent Atlas TLS ECONNRESET
});

await client.connect();
console.log("LangGraph MongoDB Checkpointer connected.");

export const checkpointer = new MongoDBSaver({
  client,
  dbName: "langgraph",
});
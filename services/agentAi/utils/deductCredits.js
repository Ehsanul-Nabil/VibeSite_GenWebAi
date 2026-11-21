import crypto from "crypto";
import { publishToQueue } from "../config/rabbitmq.js";

export const deductCredits = async ({ userId, credits, agentId = "agent-chat" }) => {
  if (!userId) {
    throw new Error("User ID is required");
  }

  if (!Number.isInteger(credits) || credits <= 0) {
    throw new Error("Credits must be a positive integer");
  }

  await publishToQueue("credits.deduct", {
    userId: userId.toString(),
    amount: credits,
    projectId: agentId.toString(), // satisfies creditConsumer's required projectId field
    eventId: crypto.randomUUID(),  // satisfies creditConsumer's required eventId field
  });

  return {
    success: true,
    creditsDeducted: credits,
  };
};
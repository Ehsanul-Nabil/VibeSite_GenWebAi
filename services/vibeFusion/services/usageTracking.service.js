import crypto from "crypto";
import { publishToQueue } from "../config/rabbitmq.js";
import FusionUsageLog from "../models/FusionUsageLog.js";

const CREDITS_DEDUCT_QUEUE = "credits.deduct";

function getCreditsPerModel() {
  const parsed = Number(
    process.env.VIBEFUSION_CREDITS_PER_MODEL ?? process.env.VIBEFUSION_CREDIT_COST
  );
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 30;
}

export const VIBEFUSION_CREDITS_PER_MODEL = getCreditsPerModel();
export const VIBEFUSION_FIXED_CREDITS = VIBEFUSION_CREDITS_PER_MODEL;

export async function recordAndSettleUsage({
  requestId = crypto.randomUUID(),
  userId,
  projectId,
  mode,
  modelEntries = [],
}) {
  const existing = await FusionUsageLog.findOne({ requestId }).lean();
  if (existing && existing.billingStatus === "settled") {
    return existing;
  }

  const creditsPerModel = getCreditsPerModel();

  let totalPromptTokens = 0;
  let totalCompletionTokens = 0;
  let totalTokens = 0;
  let successfulModelCount = 0;

  const enrichedModels = modelEntries.map((entry) => {
    const isSuccess = entry.status === "success";
    const pTokens = Number(entry.usage?.promptTokens || 0);
    const cTokens = Number(entry.usage?.completionTokens || 0);
    const tTokens = Number(entry.usage?.totalTokens || pTokens + cTokens);
    const entryCredits = isSuccess ? creditsPerModel : 0;

    if (isSuccess) {
      successfulModelCount += 1;
    }

    totalPromptTokens += pTokens;
    totalCompletionTokens += cTokens;
    totalTokens += tTokens;

    return {
      modelId: entry.modelId,
      role: entry.role || mode,
      status: isSuccess ? "success" : "error",
      promptTokens: pTokens,
      completionTokens: cTokens,
      totalTokens: tTokens,
      latencyMs: Number(entry.usage?.latencyMs || 0),
      estimatedUsd: 0,
      creditsCharged: entryCredits,
      errorMessage: isSuccess ? null : entry.error || "Execution failed",
    };
  });

  // 30 credits per successful model execution (integer)
  const creditsToDeduct = Math.round(successfulModelCount * creditsPerModel);

  let logDoc = existing;
  if (!logDoc) {
    try {
      logDoc = await FusionUsageLog.create({
        requestId,
        userId,
        mode,
        models: enrichedModels,
        totalPromptTokens,
        totalCompletionTokens,
        totalTokens,
        totalCreditsCharged: creditsToDeduct,
        billingStatus: creditsToDeduct > 0 ? "pending" : "settled",
      });
    } catch (err) {
      if (err?.code === 11000) {
        logDoc = await FusionUsageLog.findOne({ requestId }).lean();
        if (logDoc?.billingStatus === "settled") {
          return logDoc;
        }
      } else {
        throw err;
      }
    }
  }

  if (creditsToDeduct <= 0) {
    const zeroSettled = await FusionUsageLog.findOneAndUpdate(
      { requestId },
      {
        $set: {
          totalCreditsCharged: 0,
          billingStatus: "settled",
        },
      },
      { new: true }
    ).lean();
    return zeroSettled || logDoc;
  }

  try {
    const queuePayload = {
      userId,
      amount: creditsToDeduct,
      projectId: projectId || requestId,
      eventId: requestId,
      source: "vibefusion",
      mode,
      modelCount: successfulModelCount,
      creditsPerModel,
      totalTokens,
    };

    await publishToQueue(CREDITS_DEDUCT_QUEUE, JSON.stringify(queuePayload));

    const settled = await FusionUsageLog.findOneAndUpdate(
      { requestId },
      {
        $set: {
          totalCreditsCharged: creditsToDeduct,
          billingStatus: "settled",
        },
      },
      { new: true }
    ).lean();

    return settled || logDoc;
  } catch (mqError) {
    console.error("[VibeFusion RabbitMQ Publish Error]:", mqError.message);
    await FusionUsageLog.updateOne(
      { requestId },
      { $set: { billingStatus: "failed" } }
    );
    return {
      ...logDoc,
      totalCreditsCharged: creditsToDeduct,
      billingStatus: "failed",
    };
  }
}
import FusionConversation from "../models/FusionConversation.js";

export async function listConversations(userId) {
  return FusionConversation.find({ userId })
    .select("_id title activeModelId messages createdAt updatedAt")
    .sort({ updatedAt: -1 })
    .lean();
}

export async function getConversationById(conversationId, userId) {
  return FusionConversation.findOne({ _id: conversationId, userId }).lean();
}

export async function createConversation({ userId, title, activeModelId }) {
  const cleanTitle = (title || "New Fusion Chat").trim().slice(0, 140) || "New Fusion Chat";
  return FusionConversation.create({
    userId,
    title: cleanTitle,
    activeModelId: activeModelId || null,
    messages: [],
  });
}

export async function renameConversation({ conversationId, userId, title }) {
  const cleanTitle = String(title || "").trim().slice(0, 140);
  if (!cleanTitle) {
    throw new Error("Conversation title is required");
  }
  return FusionConversation.findOneAndUpdate(
    { _id: conversationId, userId },
    { $set: { title: cleanTitle } },
    { new: true }
  ).lean();
}

export async function deleteConversation({ conversationId, userId }) {
  return FusionConversation.findOneAndDelete({ _id: conversationId, userId }).lean();
}

export async function appendConversationMessages({ conversationId, userId, activeModelId, messagesToAdd }) {
  const update = {
    $push: { messages: { $each: messagesToAdd } },
  };
  if (activeModelId) {
    update.$set = { activeModelId };
  }
  return FusionConversation.findOneAndUpdate({ _id: conversationId, userId }, update, {
    new: true,
  }).lean();
}
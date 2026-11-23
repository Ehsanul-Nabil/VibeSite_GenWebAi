
import chatGraph from "../utils/chatGraph.js";
import Agent from "../models/agent.model.js";
import ChatHistory from "../models/ChatHistory.js";
import { createAgentGraph, resumeAgentGraph } from "../utils/agentGraph.js";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { deductCredits } from "../utils/deductCredits.js";
import { searchKnowledgeBase } from "../utils/rag.tool.js";
import mongoose from "mongoose";

// Helper to persist messages to MongoDB
const saveChatTurn = async ({ userId, agentId = "global", threadId, userMessage, aiResponse }) => {
  const pushMessages = [];
  if (userMessage) pushMessages.push({ role: "user", content: userMessage });
  if (aiResponse) pushMessages.push({ role: "assistant", content: aiResponse });

  if (!pushMessages.length) return;

  await ChatHistory.findOneAndUpdate(
    { threadId, userId },
    {
      $setOnInsert: {
        userId,
        agentId,
        threadId,
        title: userMessage
          ? userMessage.slice(0, 45) + (userMessage.length > 45 ? "..." : "")
          : "Agent Conversation",
      },
      $push: {
        messages: { $each: pushMessages },
      },
    },
    { upsert: true, new: true }
  );
};

// export const chat = async (req, res) => {
//   try {
//     const { message, threadId: clientThreadId } = req.body;

//     if (!message) {
//       return res.status(400).json({ message: "message required" });
//     }

//     const ragContext = await searchKnowledgeBase({
//       query: message,
//       userId: req.user._id,
//       agentId: "global",
//     });

//     const inputMessages = [];
//     if (!ragContext.startsWith("No relevant documents")) {
//       inputMessages.push(
//         new SystemMessage(
//           `Use the following excerpts from the user's uploaded knowledge base when relevant, and cite the source file name:\n\n${ragContext}`
//         )
//       );
//     }
//     inputMessages.push(new HumanMessage(message));

//     console.log("====== FINAL LLM CONTEXT ======");
//     inputMessages.forEach((msg, idx) => {
//       console.log(`[${idx}] ${msg._getType().toUpperCase()}:\n${msg.content}\n`);
//     });
//     console.log("===============================");

//     const threadId = clientThreadId || req.user._id.toString();
//     const data = await chatGraph.invoke(
//       {
//         messages: inputMessages,
//       },
//       {
//         configurable: { thread_id: threadId },
//       }
//     );

//     await deductCredits({ userId: req.user._id, credits: 2 });

//     const lastMessage = data.messages[data.messages.length - 1].content;

//     await saveChatTurn({
//       userId: req.user._id,
//       agentId: "global",
//       threadId,
//       userMessage: message,
//       aiResponse: lastMessage,
//     });

//     return res.status(200).json({ aiResponse: lastMessage, threadId });
//   } catch (error) {
//     return res.status(500).json({ message: `chat controller error ${error}` });
//   }
// };

export const chat = async (req, res) => {
  try {
    const { message, threadId: clientThreadId } = req.body;

    if (!message) {
      return res.status(400).json({ message: "message required" });
    }

    const ragContext = await searchKnowledgeBase({
      query: message,
      userId: req.user._id,
      agentId: "global",
    });

    const hasRagContext =
      ragContext && !ragContext.startsWith("No relevant documents");

    const threadId = clientThreadId || req.user._id.toString();

    const data = await chatGraph.invoke(
      {
        messages: [new HumanMessage(message)],
        ragContext: hasRagContext ? ragContext : "",
      },
      {
        configurable: { thread_id: threadId },
      }
    );

    await deductCredits({ userId: req.user._id, credits: 2 });

    const lastMessage = data.messages[data.messages.length - 1].content;

    await saveChatTurn({
      userId: req.user._id,
      agentId: "global",
      threadId,
      userMessage: message,
      aiResponse: lastMessage,
    });

    return res.status(200).json({ aiResponse: lastMessage, threadId });
  } catch (error) {
    return res.status(500).json({ message: `chat controller error ${error}` });
  }
};

// export const agentChat = async (req, res) => {
//   try {
//     const { message, agent, threadId: clientThreadId } = req.body;
//     if (!message) {
//       return res.status(400).json({ message: "message required" });
//     }

//     if (!agent || !mongoose.Types.ObjectId.isValid(agent)) {
//       return res.status(400).json({ message: "Invalid agent ID" });
//     }

//     const existingAgent = await Agent.findOne({
//       _id: agent,
//       userId: req.user._id,
//     });
//     if (!existingAgent) {
//       return res.status(404).json({ message: "Agent not found" });
//     }

//     const threadId = clientThreadId || `${req.user._id.toString()}:${existingAgent._id}`;
//     const graph = await createAgentGraph(existingAgent, req.user._id);
//     const result = await graph.invoke(
//       {
//         messages: [new HumanMessage(message)],
//       },
//       {
//         configurable: { thread_id: threadId },
//         recursionLimit: 25,
//       }
//     );

//     await deductCredits({
//       userId: req.user._id,
//       credits: 10,
//       agentId: existingAgent._id,
//     });

//     const lastMessage = result.messages[result.messages.length - 1].content;
//     const interrupted = Boolean(result.__interrupt__?.length);

//     await saveChatTurn({
//       userId: req.user._id,
//       agentId: existingAgent._id.toString(),
//       threadId,
//       userMessage: message,
//       aiResponse: interrupted ? "" : lastMessage,
//     });

//     return res.status(200).json({
//       aiResponse: lastMessage,
//       threadId,
//       interrupted,
//       interrupts: (result.__interrupt__ || []).map((item) => ({
//         id: item.id,
//         value: item.value,
//       })),
//     });
//   } catch (error) {
//     console.error("agent chat controller error", error);
//     return res
//       .status(500)
//       .json({ message: `agent chat controller error ${error}` });
//   }
// };

export const agentChat = async (req, res) => {
  try {
    const {
      message,
      agent,
      threadId: clientThreadId,
      hasKnowledgeDocs = false,
    } = req.body;

    if (!message) {
      return res.status(400).json({ message: "message required" });
    }

    if (!agent || !mongoose.Types.ObjectId.isValid(agent)) {
      return res.status(400).json({ message: "Invalid agent ID" });
    }

    const existingAgent = await Agent.findOne({
      _id: agent,
      userId: req.user._id,
    });
    if (!existingAgent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const threadId = clientThreadId || `${req.user._id.toString()}:${existingAgent._id}`;

    // Pass hasKnowledgeDocs directly from req.body (0 extra DB queries)
    const graph = await createAgentGraph(
      existingAgent,
      req.user._id,
      Boolean(hasKnowledgeDocs)
    );

    const result = await graph.invoke(
      {
        messages: [new HumanMessage(message)],
      },
      {
        configurable: { thread_id: threadId },
        recursionLimit: 25,
      }
    );

    await deductCredits({
      userId: req.user._id,
      credits: 10,
      agentId: existingAgent._id,
    });

    const lastMessage = result.messages[result.messages.length - 1].content;
    const interrupted = Boolean(result.__interrupt__?.length);

    await saveChatTurn({
      userId: req.user._id,
      agentId: existingAgent._id.toString(),
      threadId,
      userMessage: message,
      aiResponse: interrupted ? "" : lastMessage,
    });

    return res.status(200).json({
      aiResponse: lastMessage,
      threadId,
      interrupted,
      interrupts: (result.__interrupt__ || []).map((item) => ({
        id: item.id,
        value: item.value,
      })),
    });
  } catch (error) {
    console.error("agent chat controller error", error);
    return res
      .status(500)
      .json({ message: `agent chat controller error ${error}` });
  }
};


// export const approveTool = async (req, res) => {
//   try {
//     const { agent, approved, threadId: clientThreadId } = req.body;
//     const userId = req.user._id;

//     const existingAgent = mongoose.Types.ObjectId.isValid(agent)
//       ? await Agent.findOne({ _id: agent, userId })
//       : await Agent.findOne({ name: agent, userId });

//     if (!existingAgent) {
//       return res.status(404).json({ message: "Agent not found" });
//     }

//     const threadId = clientThreadId || `${userId.toString()}:${existingAgent._id}`;
//     const result = await resumeAgentGraph({
//       agent: existingAgent,
//       threadId,
//       userId,
//       approved,
//     });

//     await deductCredits({
//       userId,
//       credits: 10,
//       agentId: existingAgent._id,
//     });

//     if (result?.aiResponse) {
//       await saveChatTurn({
//         userId,
//         agentId: existingAgent._id.toString(),
//         threadId,
//         aiResponse: result.aiResponse,
//       });
//     }

//     return res.status(200).json({ ...result, threadId });
//   } catch (error) {
//     return res
//       .status(500)
//       .json({ message: `approve tool controller error ${error}` });
//   }
// };

export const approveTool = async (req, res) => {
  try {
    const {
      agent,
      approved,
      threadId: clientThreadId,
      hasKnowledgeDocs = false,
    } = req.body;
    const userId = req.user._id;

    const existingAgent = mongoose.Types.ObjectId.isValid(agent)
      ? await Agent.findOne({ _id: agent, userId })
      : await Agent.findOne({ name: agent, userId });

    if (!existingAgent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const threadId =
      clientThreadId || `${userId.toString()}:${existingAgent._id}`;

    const result = await resumeAgentGraph({
      agent: existingAgent,
      threadId,
      userId,
      approved,
      hasKnowledgeDocs: Boolean(hasKnowledgeDocs),
    });

    await deductCredits({
      userId,
      credits: 10,
      agentId: existingAgent._id,
    });

    if (result?.aiResponse) {
      await saveChatTurn({
        userId,
        agentId: existingAgent._id.toString(),
        threadId,
        aiResponse: result.aiResponse,
      });
    }

    return res.status(200).json({ ...result, threadId });
  } catch (error) {
    return res
      .status(500)
      .json({ message: `approve tool controller error ${error}` });
  }
};

// GET /api/chat/history?agentId=global
export const getChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const agentId = req.query.agentId || "global";

    const sessions = await ChatHistory.find({ userId, agentId })
      .select("threadId title updatedAt")
      .sort({ updatedAt: -1 })
      .limit(30);

    return res.status(200).json({ success: true, sessions });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/chat/session/:threadId
export const getChatSession = async (req, res) => {
  try {
    const userId = req.user._id;
    const { threadId } = req.params;

    const session = await ChatHistory.findOne({ userId, threadId });
    return res.status(200).json({ success: true, session });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// DELETE /api/chat/session/:threadId
export const deleteChatSession = async (req, res) => {
  try {
    const userId = req.user._id;
    const { threadId } = req.params;

    await ChatHistory.deleteOne({ userId, threadId });
    return res.status(200).json({ success: true, message: "Chat deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
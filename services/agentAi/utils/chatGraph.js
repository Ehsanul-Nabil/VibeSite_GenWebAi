import dotenv from "dotenv";
import { ChatGroq } from "@langchain/groq";
import { SystemMessage } from "@langchain/core/messages";
import { Annotation, MessagesAnnotation, StateGraph } from "@langchain/langgraph";
// import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
// import { MongoClient } from "mongodb";
import { checkpointer } from "./mongoCheckpointer.js";
dotenv.config();

const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
  maxTokens: undefined,
  maxRetries: 2,
});

// const client = new MongoClient(process.env.MONGO_URI);
// const checkpointer = new MongoDBSaver({ client, dbName: "langgraph" });

const ChatState = Annotation.Root({
  ...MessagesAnnotation.spec,
  ragContext: Annotation({
    reducer: (_, next) => next ?? "",
    default: () => "",
  }),
});

const chatNode = async (state) => {
  const basePrompt = `You are AutoMate AI, a helpful assistant.
Follow this strict priority order when answering:
1. KNOWLEDGE BASE FIRST: Check the provided knowledge base excerpts below first. If they contain the answer, use them and cite the source file name.
2. CONVERSATION HISTORY FALLBACK: If the knowledge base excerpts do NOT contain the answer (such as personal details the user shared during this chat like their name or preferences), check the conversation history and answer from what the user previously told you.
3. Only say you do not have the information if it is missing from BOTH the knowledge base excerpts and the conversation history.`;

  const systemContent = state.ragContext
    ? `${basePrompt}\n\nUse the following excerpts from the user's uploaded knowledge base when relevant, and cite the source file name:\n\n${state.ragContext}`
    : basePrompt;

  // Remove any previously stacked SystemMessages and keep the last 20 chat messages
  const recentMessages = state.messages
    .filter((m) => m._getType() !== "system")
    .slice(-20);

  const finalMessages = [new SystemMessage(systemContent), ...recentMessages];

  console.log("====== FINAL LLM CONTEXT ======");
  finalMessages.forEach((msg, idx) => {
    console.log(`[${idx}] ${msg._getType().toUpperCase()}:\n${msg.content}\n`);
  });
  console.log("===============================");

  const response = await llm.invoke(finalMessages);

  return {
    messages: [response],
  };
};

const workflow = new StateGraph(ChatState)
  .addNode("chatNode", chatNode)
  .addEdge("__start__", "chatNode")
  .addEdge("chatNode", "__end__");

const chatGraph = workflow.compile({ checkpointer });

export default chatGraph;
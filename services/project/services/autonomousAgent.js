import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { createAgentTools, findSensitiveToolCall } from "./agentTools.js";

const MODEL = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-lightning:free";
const MAX_AGENT_STEPS = 12;

const AgentGraphState = Annotation.Root({
  messages: Annotation({
    reducer: (prev, next) => [...(prev || []), ...(Array.isArray(next) ? next : [next])],
    default: () => [],
  }),
  stepCount: Annotation({
    reducer: (_, next) => next,
    default: () => 0,
  }),
  pendingApproval: Annotation({
    reducer: (_, next) => next,
    default: () => null,
  }),
});

export async function runAutonomousVerifyAndRepair({
  projectId,
  goal,
  hasServer = true,
  hasClient = true,
  onToolEvent,
}) {
  const tools = createAgentTools(projectId, onToolEvent);
  const toolNode = new ToolNode(tools);

  const agentLlm = new ChatOpenAI({
    model: MODEL,
    apiKey: process.env.OPENROUTER_API_KEY,
    maxTokens: parseInt(process.env.AI_MAX_TOKENS || "8000", 10),
    configuration: { baseURL: "https://openrouter.ai/api/v1" },
    temperature: 0.1,
    maxRetries: 2,
  }).bindTools(tools);

  // Node 1: Autonomous Engineer Reasoning Node
  async function reasonerNode(state) {
    // Pace requests to stay safely under OpenRouter free-tier RPM limits
    if (state.stepCount > 0) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
    }
    const response = await agentLlm.invoke(state.messages);
    return {
      messages: [response],
      stepCount: state.stepCount + 1,
    };
  }

  // Conditional Router: Check Step Limit, HITL Safety Gate, or Tool Execution
  function routeAgentAction(state) {
    const lastMsg = state.messages[state.messages.length - 1];
    const toolCalls = lastMsg?.tool_calls || [];

    if (toolCalls.length === 0 || state.stepCount >= MAX_AGENT_STEPS) {
      return END;
    }

    const sensitive = findSensitiveToolCall(toolCalls);
    if (sensitive) {
      return "approvalGate";
    }

    return "tools";
  }

  // Node 2: Human-in-the-Loop Approval Gate
  async function approvalGateNode(state) {
    const lastMsg = state.messages[state.messages.length - 1];
    const sensitive = findSensitiveToolCall(lastMsg?.tool_calls || []);
    return { pendingApproval: sensitive };
  }

  const workflow = new StateGraph(AgentGraphState)
    .addNode("agent", reasonerNode)
    .addNode("tools", toolNode)
    .addNode("approvalGate", approvalGateNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", routeAgentAction, {
      tools: "tools",
      approvalGate: "approvalGate",
      [END]: END,
    })
    .addEdge("tools", "agent")
    .addEdge("approvalGate", END)
    .compile();

  const systemPrompt = `You are VibeSite 2.0's Autonomous Full-Stack Software Engineer.
Your job is to verify, start, test, and debug the generated application inside its isolated sandbox:
1. Call 'list_files' to inspect the workspace structure.
2. If /server/package.json exists (${hasServer}), run 'install_dependency' on target "server" (or run 'npm install' via execute_command in "server").
3. If /client/package.json exists (${hasClient}), ensure dependencies are installed.
4. Call 'start_server' with { hasServer: ${hasServer}, hasClient: ${hasClient} }.
5. Call 'read_terminal_output' to check for any syntax, missing-module, or MongoDB connection errors.
6. If hasServer is true, call 'test_api' with GET on the primary /api/<resource> endpoint to verify a 200 OK JSON response.
7. If ANY error appears in logs or API tests, read the broken file with 'read_file', fix it with 'create_file', restart the server, and re-verify until clean.
8. Once verified working, provide a clear final summary of the running endpoints and preview status.`;

  const finalState = await workflow.invoke({
    messages: [
      new SystemMessage(systemPrompt),
      new HumanMessage(`Verify, boot, test, and fix any runtime issues for project: ${goal}`),
    ],
  });

  const lastMessage = finalState.messages[finalState.messages.length - 1];
  return {
    summary: typeof lastMessage?.content === "string" ? lastMessage.content : "Autonomous verification finished.",
    pendingApproval: finalState.pendingApproval,
    stepsExecuted: finalState.stepCount,
  };
}
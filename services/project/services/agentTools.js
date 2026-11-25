import { tool } from "@langchain/core/tools";
import { z } from "zod";
import axios from "axios";
import { Project } from "../models/Project.js";
import { hashContent } from "./diff.js";
import { normalizeContent } from "./contentNormalizer.js";

const EXECUTOR_URL = process.env.EXECUTOR_SERVICE_URL || "http://localhost:4004";

// Helper: Sync single file update to both MongoDB Project and Sandbox disk
async function persistProjectFile(projectId, filePath, code) {
  const cleanPath = filePath.startsWith("/") ? filePath : `/${filePath}`;
  const normalized = normalizeContent(code);

  await Project.findByIdAndUpdate(projectId, {
    $set: {
      [`files.${cleanPath}`]: { content: normalized, hash: hashContent(normalized) },
      currentFile: cleanPath,
    },
    $addToSet: { filesGenerated: cleanPath },
  });

  // Push file to Code Execution Service workspace
  await axios.post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, {
    files: { [cleanPath]: normalized },
  });

  return cleanPath;
}

// Build project-scoped LangChain tools for the Autonomous Agent
export function createAgentTools(projectId, onToolEvent) {
  const emit = async (toolName, detail, status = "running") => {
    if (onToolEvent) await onToolEvent({ tool: toolName, detail, status, timestamp: new Date() });
  };

  // 1. Create or Overwrite File
  const createFileTool = tool(
    async ({ path, content }) => {
      await emit("create_file", `Writing ${path}`);
      const savedPath = await persistProjectFile(projectId, path, content);
      await emit("create_file", `Saved ${savedPath}`, "completed");
      return `Successfully wrote ${savedPath} (${content.length} chars).`;
    },
    {
      name: "create_file",
      description: "Create a new file or overwrite an existing file in /server or /client.",
      schema: z.object({
        path: z.string().describe("File path starting with /server/ or /client/, e.g. /server/models/User.js"),
        content: z.string().describe("Complete runnable file source code"),
      }),
    }
  );

  // 2. Read File
  const readFileTool = tool(
    async ({ path }) => {
      await emit("read_file", `Reading ${path}`);
      const project = await Project.findById(projectId).lean();
      const cleanPath = path.startsWith("/") ? path : `/${path}`;
      const entry = project?.files?.[cleanPath];
      if (!entry) return `Error: File ${cleanPath} does not exist.`;
      return typeof entry === "string" ? entry : entry.content;
    },
    {
      name: "read_file",
      description: "Read the current content of a file in the project.",
      schema: z.object({
        path: z.string().describe("File path e.g. /server/server.js or /client/App.js"),
      }),
    }
  );

  // 3. List All Files
  const listFilesTool = tool(
    async () => {
      await emit("list_files", "Listing project files");
      const project = await Project.findById(projectId).lean();
      const paths = Object.keys(project?.files || {});
      return paths.length > 0 ? paths.join("\n") : "No files in project yet.";
    },
    {
      name: "list_files",
      description: "List all file paths currently in the project.",
      schema: z.object({}),
    }
  );

  // 4. Install npm Dependencies in /server or /client
  const installDependencyTool = tool(
    async ({ target, packages }) => {
      const cwd = target === "server" ? "/workspace/server" : "/workspace/client";
      const pkgList = packages.join(" ");
      await emit("install_dependency", `npm install ${pkgList} in /${target}`);

      const { data } = await axios.post(`${EXECUTOR_URL}/sandboxes/${projectId}/exec`, {
        command: `npm install ${pkgList}`,
        cwd,
        timeoutMs: 120_000,
      });

      await emit("install_dependency", `Exit ${data.exitCode} for ${pkgList}`, data.exitCode === 0 ? "completed" : "error");
      return `Exit Code: ${data.exitCode}\nOutput:\n${data.output}`;
    },
    {
      name: "install_dependency",
      description: "Install npm packages inside /server or /client in the isolated sandbox.",
      schema: z.object({
        target: z.enum(["server", "client"]).describe("Whether to install in /server or /client"),
        packages: z.array(z.string()).describe("Package names e.g. ['express', 'mongoose', 'cors']"),
      }),
    }
  );

  // 5. Start or Restart Backend & Frontend Dev Servers
  const startServerTool = tool(
    async ({ hasServer, hasClient }) => {
      await emit("start_server", "Booting sandbox processes");
      const { data } = await axios.post(`${EXECUTOR_URL}/sandboxes/${projectId}/start`, {
        hasServer,
        hasClient,
      });
      // Give servers 2.5s to bind ports before testing
      await new Promise((r) => setTimeout(r, 2500));
      await emit("start_server", `Running (Backend :${data.backendPort}, Frontend :${data.frontendPort})`, "completed");
      return JSON.stringify(data);
    },
    {
      name: "start_server",
      description: "Start or restart the Express backend and Vite frontend servers inside the sandbox.",
      schema: z.object({
        hasServer: z.boolean().default(true),
        hasClient: z.boolean().default(true),
      }),
    }
  );

  // 6. Test Live Backend API Endpoint
  const testApiTool = tool(
    async ({ method, endpoint, body }) => {
      await emit("test_api", `${method} ${endpoint}`);
      const payloadFlag = body ? `-H "Content-Type: application/json" -d '${JSON.stringify(body)}'` : "";
      const cmd = `curl -s -i -X ${method} http://127.0.0.1:5000${endpoint} ${payloadFlag}`;

      const { data } = await axios.post(`${EXECUTOR_URL}/sandboxes/${projectId}/exec`, {
        command: cmd,
        cwd: "/workspace",
        timeoutMs: 15_000,
      });

      await emit("test_api", `${method} ${endpoint} completed`, "completed");
      return data.output || "No response from server (check logs with read_terminal_output).";
    },
    {
      name: "test_api",
      description: "Send a real HTTP request to the running Express backend (port 5000) inside the sandbox to verify routes and MongoDB operations.",
      schema: z.object({
        method: z.enum(["GET", "POST", "PUT", "DELETE"]),
        endpoint: z.string().describe("API path starting with /api/, e.g. /api/tasks"),
        body: z.record(z.any()).optional().describe("Optional JSON request body for POST/PUT"),
      }),
    }
  );

  // 7. Read Runtime & Error Logs
  const readLogsTool = tool(
    async () => {
      await emit("read_terminal_output", "Inspecting /tmp/server.log & /tmp/client.log");
      const { data } = await axios.get(`${EXECUTOR_URL}/sandboxes/${projectId}/logs`);
      return `=== SERVER LOGS ===\n${data.serverLogs || "(empty)"}\n\n=== CLIENT LOGS ===\n${data.clientLogs || "(empty)"}`;
    },
    {
      name: "read_terminal_output",
      description: "Read stdout/stderr runtime logs from the sandbox backend and frontend processes to diagnose crashes or errors.",
      schema: z.object({}),
    }
  );

  // 8. Execute Shell Command (Sensitive — Checked for destructive ops)
  const executeCommandTool = tool(
    async ({ command, target }) => {
      const cwd = target === "server" ? "/workspace/server" : target === "client" ? "/workspace/client" : "/workspace";
      await emit("execute_command", `Running: ${command}`);
      const { data } = await axios.post(`${EXECUTOR_URL}/sandboxes/${projectId}/exec`, {
        command,
        cwd,
        timeoutMs: 60_000,
      });
      await emit("execute_command", `Finished (exit ${data.exitCode})`, data.exitCode === 0 ? "completed" : "error");
      return `Exit Code: ${data.exitCode}\n${data.output}`;
    },
    {
      name: "execute_command",
      description: "Run a non-destructive build, test, or diagnostic shell command inside the sandbox.",
      schema: z.object({
        command: z.string().describe("Shell command to run"),
        target: z.enum(["root", "server", "client"]).default("root"),
      }),
    }
  );

  return [
    createFileTool,
    readFileTool,
    listFilesTool,
    installDependencyTool,
    startServerTool,
    testApiTool,
    readLogsTool,
    executeCommandTool,
  ];
}

// Guardrail: Detect sensitive/destructive tool calls that require Human-in-the-Loop approval
export function findSensitiveToolCall(toolCalls = []) {
  const DANGEROUS_PATTERNS = [
    /rm\s+-rf/i,
    /dropDatabase/i,
    /deleteMany\(\s*\{\s*\}\s*\)/i,
    /\.drop\(/i,
    /sudo\s+/i,
    /mkfs/i,
    /curl.*\|\s*sh/i,
  ];

  for (const tc of toolCalls) {
    if (tc.name === "execute_command") {
      const cmd = String(tc.args?.command || "");
      if (DANGEROUS_PATTERNS.some((rx) => rx.test(cmd))) {
        return {
          toolCallId: tc.id,
          toolName: tc.name,
          reason: `Potentially destructive shell command detected: "${cmd}"`,
          args: tc.args,
        };
      }
    }
  }
  return null;
}
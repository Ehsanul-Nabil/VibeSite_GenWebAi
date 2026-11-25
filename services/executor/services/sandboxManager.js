import fs from "fs";
import path from "path";
import os from "os";
import { spawn } from "child_process";
import { resolveSafeProjectPath } from "./workspaceManager.js";

const activeSandboxes = new Map(); // projectId -> { projectRoot, backendPort, frontendPort, processes }

function resolveWorkspaceDir(projectId, cwd = "/workspace") {
  const { projectRoot } = resolveSafeProjectPath(projectId);
  const subDir = (cwd || "/workspace").replace(/^\/workspace\/?/, "");
  const targetDir = path.resolve(projectRoot, subDir);
  fs.mkdirSync(targetDir, { recursive: true });
  return { projectRoot, targetDir };
}

function getLogPaths(projectId) {
  const logDir = path.join(os.tmpdir(), "vibesite-logs", projectId);
  fs.mkdirSync(logDir, { recursive: true });
  return {
    serverLog: path.join(logDir, "server.log"),
    clientLog: path.join(logDir, "client.log"),
  };
}

// No-op kept for backward compatibility if imported elsewhere
export async function ensureSandboxImage() {
  return true;
}

// Prepare or reuse a local workspace sandbox for a project
export async function getOrCreateSandbox(projectId) {
  const { projectRoot } = resolveSafeProjectPath(projectId);
  fs.mkdirSync(projectRoot, { recursive: true });

  const backendPort = Number(process.env.SANDBOX_BACKEND_PORT || 5000);
  const frontendPort = Number(process.env.SANDBOX_FRONTEND_PORT || 5173);

  const existing = activeSandboxes.get(projectId);
  if (existing) {
    return existing;
  }

  const meta = {
    projectRoot,
    backendPort,
    frontendPort,
    processes: [],
  };
  activeSandboxes.set(projectId, meta);
  return meta;
}

// Execute a command directly inside the project's local workspace directory
export async function execInSandbox(
  projectId,
  command,
  { cwd = "/workspace", timeoutMs = 90_000 } = {}
) {
  const sandbox = await getOrCreateSandbox(projectId);
  const { targetDir } = resolveWorkspaceDir(projectId, cwd);

  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: targetDir,
      shell: true,
      timeout: timeoutMs,
      env: {
        ...process.env,
        PORT: String(sandbox.backendPort),
        SANDBOX_ROOT: sandbox.projectRoot,
      },
    });

    let output = "";
    let settled = false;

    child.stdout?.on("data", (chunk) => {
      output += chunk.toString("utf8");
    });

    child.stderr?.on("data", (chunk) => {
      output += chunk.toString("utf8");
    });

    child.on("error", (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });

    child.on("close", (code) => {
      if (!settled) {
        settled = true;
        resolve({
          exitCode: code ?? 0,
          output: output.slice(-16_000),
        });
      }
    });
  });
}

// Start or restart background server/client processes locally
export async function startAppProcesses(
  projectId,
  { hasServer = true, hasClient = true } = {}
) {
  const sandbox = await getOrCreateSandbox(projectId);
  const { serverLog, clientLog } = getLogPaths(projectId);

  stopSandbox(projectId);
  const spawned = [];

  if (hasServer) {
    const serverDir = path.join(sandbox.projectRoot, "server");
    if (fs.existsSync(serverDir)) {
      const serverOut = fs.openSync(serverLog, "a");
      const serverProc = spawn("npm start", {
        cwd: serverDir,
        shell: true,
        detached: process.platform !== "win32",
        stdio: ["ignore", serverOut, serverOut],
        env: {
          ...process.env,
          PORT: String(sandbox.backendPort),
        },
      });
      serverProc.unref();
      spawned.push(serverProc);
    }
  }

  if (hasClient) {
    const clientDir = path.join(sandbox.projectRoot, "client");
    if (fs.existsSync(clientDir)) {
      const clientOut = fs.openSync(clientLog, "a");
      const clientProc = spawn(
        `npm run dev -- --host 0.0.0.0 --port ${sandbox.frontendPort}`,
        {
          cwd: clientDir,
          shell: true,
          detached: process.platform !== "win32",
          stdio: ["ignore", clientOut, clientOut],
          env: {
            ...process.env,
            PORT: String(sandbox.frontendPort),
          },
        }
      );
      clientProc.unref();
      spawned.push(clientProc);
    }
  }

  const updated = { ...sandbox, processes: spawned };
  activeSandboxes.set(projectId, updated);

  return {
    backendUrl: hasServer ? `http://localhost:${sandbox.backendPort}` : null,
    frontendUrl: hasClient ? `http://localhost:${sandbox.frontendPort}` : null,
    backendPort: sandbox.backendPort,
    frontendPort: sandbox.frontendPort,
  };
}

// Stop running processes for a project sandbox
export async function stopSandbox(projectId) {
  const sandbox = activeSandboxes.get(projectId);
  if (sandbox?.processes?.length) {
    for (const proc of sandbox.processes) {
      try {
        if (proc && !proc.killed) {
          proc.kill("SIGTERM");
        }
      } catch {
        // Ignore already exited processes
      }
    }
  }
  activeSandboxes.delete(projectId);
}
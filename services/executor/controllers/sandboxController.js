import fs from "fs";
import path from "path";
import os from "os";
import { spawn } from "child_process";
import {
  resolveSafeProjectPath,
  syncFilesToWorkspace,
  writeServerEnvFile,
} from "../services/workspaceManager.js";
import {
  getOrCreateSandbox,
  execInSandbox,
  startAppProcesses,
  stopSandbox,
} from "../services/sandboxManager.js";

const FORCE_LOCAL = process.env.SANDBOX_MODE === "local";
const localProcesses = new Map();

function resolveLocalCwd(projectId, cwd = "/workspace") {
  const { projectRoot } = resolveSafeProjectPath(projectId);
  const subDir = (cwd || "/workspace").replace(/^\/workspace\/?/, "");
  const targetDir = path.resolve(projectRoot, subDir);
  fs.mkdirSync(targetDir, { recursive: true });
  return { projectRoot, targetDir };
}

function getLocalLogPaths(projectId) {
  const logDir = path.join(os.tmpdir(), "vibesite-logs", projectId);
  fs.mkdirSync(logDir, { recursive: true });
  return {
    serverLog: path.join(logDir, "server.log"),
    clientLog: path.join(logDir, "client.log"),
  };
}

function runLocalCommand(projectId, command, { cwd = "/workspace", timeoutMs = 90_000 } = {}) {
  const { targetDir } = resolveLocalCwd(projectId, cwd);

  return new Promise((resolve, reject) => {
    const child = spawn(command, {
      cwd: targetDir,
      shell: true,
      timeout: timeoutMs,
      env: { ...process.env, PORT: process.env.SANDBOX_BACKEND_PORT || "5000" },
    });

    let output = "";
    let settled = false;

    child.stdout?.on("data", (d) => {
      output += d.toString();
    });
    child.stderr?.on("data", (d) => {
      output += d.toString();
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
        resolve({ exitCode: code ?? 0, output: output.slice(-16_000) });
      }
    });
  });
}

function stopLocalProcesses(projectId) {
  const procs = localProcesses.get(projectId) || [];
  for (const proc of procs) {
    try {
      if (proc && !proc.killed) {
        proc.kill("SIGTERM");
      }
    } catch {
      // Ignore already exited processes
    }
  }
  localProcesses.delete(projectId);
}

async function startLocalAppProcesses(projectId, { hasServer, hasClient } = {}) {
  const { projectRoot } = resolveSafeProjectPath(projectId);
  const { serverLog, clientLog } = getLocalLogPaths(projectId);

  stopLocalProcesses(projectId);
  const spawned = [];

  if (hasServer && fs.existsSync(path.join(projectRoot, "server"))) {
    const serverDir = path.join(projectRoot, "server");
    const serverOut = fs.openSync(serverLog, "a");
    const serverProc = spawn("npm start", {
      cwd: serverDir,
      shell: true,
      detached: true,
      stdio: ["ignore", serverOut, serverOut],
      env: { ...process.env, PORT: process.env.SANDBOX_BACKEND_PORT || "5000" },
    });
    serverProc.unref();
    spawned.push(serverProc);
  }

  if (hasClient && fs.existsSync(path.join(projectRoot, "client"))) {
    const clientDir = path.join(projectRoot, "client");
    const clientOut = fs.openSync(clientLog, "a");
    const clientProc = spawn("npm run dev -- --host 0.0.0.0", {
      cwd: clientDir,
      shell: true,
      detached: true,
      stdio: ["ignore", clientOut, clientOut],
      env: { ...process.env, PORT: process.env.SANDBOX_FRONTEND_PORT || "5173" },
    });
    clientProc.unref();
    spawned.push(clientProc);
  }

  localProcesses.set(projectId, spawned);

  return {
    mode: "local",
    backendUrl: hasServer
      ? `http://localhost:${process.env.SANDBOX_BACKEND_PORT || 5000}`
      : null,
    frontendUrl: hasClient
      ? `http://localhost:${process.env.SANDBOX_FRONTEND_PORT || 5173}`
      : null,
  };
}

// POST /sandboxes/:projectId/sync
export async function syncSandbox(req, res) {
  try {
    const { projectId } = req.params;
    const { files, serverEnv } = req.body;

    await syncFilesToWorkspace(projectId, files);
    if (serverEnv) {
      await writeServerEnvFile(projectId, serverEnv);
    }

    if (FORCE_LOCAL) {
      return res.json({
        success: true,
        mode: "local",
        backendPort: 5000,
        frontendPort: 5173,
      });
    }

    try {
      const sandbox = await getOrCreateSandbox(projectId);
      return res.json({
        success: true,
        mode: "docker",
        backendPort: sandbox.backendPort,
        frontendPort: sandbox.frontendPort,
      });
    } catch {
      return res.json({
        success: true,
        mode: "local",
        backendPort: 5000,
        frontendPort: 5173,
      });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// POST /sandboxes/:projectId/exec
export async function executeCommand(req, res) {
  try {
    const { projectId } = req.params;
    const { command, cwd = "/workspace", timeoutMs = 90_000 } = req.body;

    if (!command) {
      return res.status(400).json({ error: "command is required" });
    }

    if (FORCE_LOCAL) {
      const result = await runLocalCommand(projectId, command, { cwd, timeoutMs });
      return res.json(result);
    }

    try {
      const result = await execInSandbox(projectId, command, { cwd, timeoutMs });
      return res.json(result);
    } catch {
      const result = await runLocalCommand(projectId, command, { cwd, timeoutMs });
      return res.json(result);
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// POST /sandboxes/:projectId/start
export async function startSandboxServers(req, res) {
  try {
    const { projectId } = req.params;
    const { hasServer, hasClient } = req.body;

    if (FORCE_LOCAL) {
      const urls = await startLocalAppProcesses(projectId, { hasServer, hasClient });
      return res.json({ success: true, ...urls });
    }

    try {
      const urls = await startAppProcesses(projectId, { hasServer, hasClient });
      return res.json({ success: true, ...urls });
    } catch {
      const urls = await startLocalAppProcesses(projectId, { hasServer, hasClient });
      return res.json({ success: true, ...urls });
    }
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /sandboxes/:projectId/logs
export async function getSandboxLogs(req, res) {
  try {
    const { projectId } = req.params;

    if (FORCE_LOCAL) {
      const { serverLog, clientLog } = getLocalLogPaths(projectId);
      const serverLogs = fs.existsSync(serverLog)
        ? fs.readFileSync(serverLog, "utf8").split("\n").slice(-80).join("\n")
        : "";
      const clientLogs = fs.existsSync(clientLog)
        ? fs.readFileSync(clientLog, "utf8").split("\n").slice(-80).join("\n")
        : "";
      return res.json({ serverLogs, clientLogs });
    }

    const serverLogs = await execInSandbox(
      projectId,
      "tail -n 80 /tmp/server.log 2>/dev/null || true"
    );
    const clientLogs = await execInSandbox(
      projectId,
      "tail -n 80 /tmp/client.log 2>/dev/null || true"
    );
    return res.json({
      serverLogs: serverLogs.output,
      clientLogs: clientLogs.output,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// DELETE /sandboxes/:projectId
export async function deleteSandbox(req, res) {
  try {
    const { projectId } = req.params;
    stopLocalProcesses(projectId);

    if (!FORCE_LOCAL) {
      await stopSandbox(projectId).catch(() => {});
    }

    return res.json({ success: true });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
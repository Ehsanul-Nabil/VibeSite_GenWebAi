import { Project } from "../models/Project.js";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import axios from "axios";
import { publishToQueue } from "../config/rabbitmq.js";
import JSZip from "jszip";
import mongoose from "mongoose";
import {
  generateProject,
  generateInlineEdit,
  runDiscoveryTurn,
  planMernArchitecture,
  buildMernFromPlan,
  reviseProject,
  isGenerationCancelled,
} from "../services/ai.js";
import { runAutonomousVerifyAndRepair } from "../services/autonomousAgent.js";
import {
  publishProjectEvent,
  subscribeProjectEvents,
  startProjectRun,
  registerRunAbortController,
  isProjectRunAborted,
  cancelProjectRun,
  clearProjectRun,
} from "../services/streamBus.js";

const EXECUTOR_URL = process.env.EXECUTOR_SERVICE_URL || "http://localhost:4004";
const JWT_SECRET = process.env.JWT_SECRET || process.env.SESSION_SECRET || "dev-secret";

function hashContent(content) {
  return crypto.createHash("md5").update(content).digest("hex").slice(0, 12);
}

function extractStreamToken(req) {
  const authHeader = req.headers?.authorization || "";
  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (typeof req.query?.token === "string" && req.query.token.trim()) {
    return req.query.token.trim();
  }
  if (req.cookies?.token) {
    return req.cookies.token;
  }
  const cookieHeader = req.headers?.cookie || "";
  const match = cookieHeader.match(/(?:^|;\s*)(?:token|accessToken|auth_token)=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function createRunCallbacks(projectId, chunkThrottleMs = 100) {
  const lastChunkAtByFile = new Map();
  let lastMessageEmit = 0;
  let activeMessageId = null;

  const abortController = new AbortController();
  registerRunAbortController(projectId, abortController);

  const syncAbortState = () => {
    if (isProjectRunAborted(projectId) && !abortController.signal.aborted) {
      abortController.abort(new Error("Generation cancelled"));
    }
  };

  return {
    signal: abortController.signal,
    abortController,
    isCancelled: () => {
      syncAbortState();
      return isProjectRunAborted(projectId) || abortController.signal.aborted;
    },
    onAbortController: (externalController) => {
      if (externalController) {
        registerRunAbortController(projectId, externalController);
        if (
          typeof externalController.abort === "function" &&
          abortController.signal.aborted
        ) {
          try {
            externalController.abort();
          } catch {}
        }
      }
    },
    onMessageStart: async (messageId = null) => {
      syncAbortState();
      if (isProjectRunAborted(projectId)) return;
      activeMessageId =
        messageId || `stream-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      lastMessageEmit = 0;
      publishProjectEvent(projectId, "message:start", {
        id: activeMessageId,
        role: "assistant",
      });
    },
    onMessageChunk: async (accumulatedText) => {
      syncAbortState();
      if (isProjectRunAborted(projectId)) return;
      if (!activeMessageId) {
        activeMessageId = `stream-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        publishProjectEvent(projectId, "message:start", {
          id: activeMessageId,
          role: "assistant",
        });
      }
      const now = Date.now();
      if (now - lastMessageEmit < chunkThrottleMs) return;
      lastMessageEmit = now;
      publishProjectEvent(projectId, "message:chunk", {
        id: activeMessageId,
        role: "assistant",
        content: accumulatedText,
      });
    },
    onMessageComplete: async (finalText, extra = {}) => {
      const idToFinish = activeMessageId || `stream-${Date.now()}`;
      activeMessageId = null;
      lastMessageEmit = 0;
      publishProjectEvent(projectId, "message:complete", {
        id: idToFinish,
        role: "assistant",
        content: finalText,
        ...extra,
      });
    },
    onFileChunk: async (filePath, partialCode) => {
      syncAbortState();
      if (isProjectRunAborted(projectId)) return;
      const cleanPath = filePath?.startsWith("/") ? filePath : `/${filePath || ""}`;
      if (!cleanPath || cleanPath === "/") return;

      const now = Date.now();
      const prev = lastChunkAtByFile.get(cleanPath) || 0;
      if (now - prev < chunkThrottleMs) return;
      lastChunkAtByFile.set(cleanPath, now);

      publishProjectEvent(projectId, "file:chunk", {
        path: cleanPath,
        content: partialCode,
      });
    },
    clearChunkTimer: (filePath) => {
      if (!filePath) return;
      const cleanPath = filePath.startsWith("/") ? filePath : `/${filePath}`;
      lastChunkAtByFile.delete(cleanPath);
    },
  };
}

// GET /api/projects/:id/stream
// Server-Sent Events stream for real-time plan, message, file, and status events
export async function streamProjectEvents(req, res) {
  const { id } = req.params;

  let userId = req.user?.userId || req.user?.id || null;
  if (!userId) {
    const token = extractStreamToken(req);
    if (!token) {
      return res.status(401).json({ error: "Access denied. No session token provided." });
    }
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId || decoded.id || decoded.sub;
    } catch {
      return res.status(401).json({ error: "Invalid or expired session token." });
    }
  }

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  if (mongoose.Types.ObjectId.isValid(id)) {
    const project = await Project.findOne({ _id: id, owner: userId }).select("_id").lean();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  res.write("event: connected\n");
  res.write(
    `data: ${JSON.stringify({ projectId: id, connectedAt: Date.now() })}\n\n`
  );

  const unsubscribe = subscribeProjectEvents(id, (msg) => {
    try {
      res.write(`event: ${msg.event}\n`);
      res.write(`data: ${JSON.stringify(msg.payload)}\n\n`);
    } catch {
      // Ignore write errors if client disconnected
    }
  });

  const keepAlive = setInterval(() => {
    try {
      res.write(`: keepalive ${Date.now()}\n\n`);
    } catch {
      clearInterval(keepAlive);
      unsubscribe();
    }
  }, 15000);

  req.on("close", () => {
    clearInterval(keepAlive);
    unsubscribe();
    res.end();
  });
}

// POST /api/projects/:id/stop
// Cancel ongoing AI generation, revision, or verification stream
export async function stopProjectGeneration(req, res) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const projectIdStr = project._id.toString();
    cancelProjectRun(projectIdStr);

    const stopNote = "⏹️ Generation stopped by user.";
    const updatedFiles = { ...(project.files || {}) };
    for (const [fPath, entry] of Object.entries(updatedFiles)) {
      const hash = typeof entry === "object" ? entry?.hash : "";
      if (hash === "pending") {
        updatedFiles[fPath] = {
          content: `// Generation stopped by user\n`,
          hash: "stopped",
        };
      }
    }

    project.files = updatedFiles;
    project.markModified("files");
    project.status = "completed";
    project.currentFile = null;
    project.error = null;
    project.messages.push({
      role: "assistant",
      content: stopNote,
      timestamp: new Date(),
    });
    await project.save();

    publishProjectEvent(projectIdStr, "message:complete", {
      role: "assistant",
      content: stopNote,
      stopped: true,
    });
    publishProjectEvent(projectIdStr, "generation:cancelled", {
      status: "completed",
      currentFile: null,
    });

    return res.json({ status: "completed", stopped: true, projectId: project._id });
  } catch (err) {
    console.error("[Stop Generation Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to stop generation" });
  }
}

async function resumeIncompleteProject({
  prompt,
  planFiles = [],
  existingFiles = {},
  entities = [],
  apiEndpoints = [],
  onFileStart,
  onFileChunk,
  onFileComplete,
  signal,
  isCancelled,
  onAbortController,
}) {
  const remainingFiles = planFiles.filter((fileItem) => {
    const cleanPath = fileItem.path?.startsWith("/")
      ? fileItem.path
      : `/${fileItem.path || ""}`;
    if (!cleanPath || cleanPath === "/" || cleanPath.includes("*")) {
      return false;
    }

    const entry = existingFiles[cleanPath];
    if (!entry) return true;

    const isPlaceholder =
      entry?.hash === "pending" ||
      entry?.hash === "failed" ||
      entry?.hash === "stopped" ||
      (typeof entry?.content === "string" &&
        (entry.content.startsWith("// Planned:") ||
          entry.content.startsWith("// Generation stopped")));

    return isPlaceholder;
  });

  if (remainingFiles.length === 0) {
    return { generatedCount: 0, files: existingFiles };
  }

  const isFullStack = remainingFiles.some((f) => f.path?.startsWith("/server/"));
  const partialPlan = {
    projectName: "Resumed Project",
    projectDescription: prompt,
    isFullStack,
    entities,
    apiEndpoints,
    seedData: [],
    files: remainingFiles,
  };

  const built = await buildMernFromPlan(partialPlan, prompt, {
    onFileStart,
    onFileChunk,
    onFileComplete: async (filePath, code) => {
      if (typeof onFileComplete === "function") {
        await onFileComplete(filePath, code);
      }
    },
    signal,
    isCancelled,
    onAbortController,
  });

  return {
    generatedCount: remainingFiles.length,
    files: built?.files || existingFiles,
  };
}

// POST /api/projects
export async function createProject(req, res) {
  const { prompt, name, description, files } = req.body;
  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "prompt is required" });
    return;
  }

  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  if (files && typeof files === "object" && Object.keys(files).length > 0) {
    const formattedFiles = {};
    for (const [filePath, content] of Object.entries(files)) {
      if (typeof content === "string") {
        formattedFiles[filePath] = { content, hash: hashContent(content) };
      }
    }

    const clonedProject = await Project.create({
      name: name || "Cloned Project",
      description: description || prompt,
      files: formattedFiles,
      messages: [
        { role: "user", content: prompt },
        { role: "assistant", content: "Cloned full source code into your VibeSite Studio!" },
      ],
      version: 1,
      owner: req.user.userId,
      status: "completed",
      filesPlanned: Object.keys(formattedFiles).map((p) => ({ path: p })),
      filesGenerated: Object.keys(formattedFiles),
      currentFile: null,
      error: null,
    });

    const filesObj = {};
    for (const [p, entry] of Object.entries(clonedProject.files)) {
      filesObj[p] = entry.content;
    }

    return res.status(201).json({
      _id: clonedProject._id,
      name: clonedProject.name,
      description: clonedProject.description,
      files: filesObj,
      messages: clonedProject.messages,
      version: clonedProject.version,
      status: clonedProject.status,
      filesPlanned: clonedProject.filesPlanned,
      filesGenerated: clonedProject.filesGenerated,
      currentFile: null,
      error: null,
      createdAt: clonedProject.createdAt,
    });
  }

  const project = await Project.create({
    name: "Planning project...",
    description: prompt,
    files: {},
    messages: [
      { role: "user", content: prompt },
      { role: "assistant", content: "Planning full-stack architecture..." },
    ],
    version: 0,
    owner: req.user.userId,
    status: "pending",
    filesPlanned: [],
    filesGenerated: [],
    currentFile: null,
    error: null,
  });

  runBackgroundGeneration(project._id.toString(), prompt).catch((err) => {
    console.error(`[Background AI] Fatal generation error for project ${project._id}:`, err);
  });

  res.status(201).json({
    _id: project._id,
    name: project.name,
    description: project.description,
    files: {},
    messages: project.messages,
    version: project.version,
    status: project.status,
    filesPlanned: project.filesPlanned,
    filesGenerated: project.filesGenerated,
    currentFile: project.currentFile,
    error: project.error,
    createdAt: project.createdAt,
  });
}

// Background worker to progressively generate Full-Stack MERN files in real time
async function runBackgroundGeneration(projectId, prompt) {
  startProjectRun(projectId);
  const callbacks = createRunCallbacks(projectId);
  const { onFileChunk, clearChunkTimer, onMessageStart, onMessageChunk, onMessageComplete } =
    callbacks;

  try {
    console.log(`[Background AI] Starting LangGraph generation for project ${projectId}`);
    await onMessageStart();

    const result = await generateProject(prompt, {
      ...callbacks,
      onPlanChunk: async (accumulated) => {
        const nameMatch = accumulated.match(/"projectName"\s*:\s*"((?:\\.|[^"\\])*)"/);
        const descMatch = accumulated.match(/"projectDescription"\s*:\s*"((?:\\.|[^"\\])*)"/);
        const preview = [
          nameMatch ? `**${nameMatch[1]}**` : "Designing project architecture...",
          descMatch ? `\n${descMatch[1].replace(/\\n/g, "\n")}` : "",
        ].join("");
        await onMessageChunk(preview);
      },
      onPlan: async (plan) => {
        if (isProjectRunAborted(projectId)) return;
        console.log(
          `[Background AI] Plan created for project ${projectId}. Planned ${plan.files.length} files.`
        );
        const fileList = plan.files
          .map((f) => `- \`${f.path}\`: ${f.description}`)
          .join("\n");
        const planSummary = `Planned ${plan.isFullStack ? "Full-Stack MERN" : "React"} architecture:\n${fileList}`;

        const initialFiles = {};
        for (const f of plan.files) {
          const cleanPath = f.path.startsWith("/") ? f.path : `/${f.path}`;
          initialFiles[cleanPath] = {
            content: `// Planned: ${f.description}\n// Waiting for AI generation...\n`,
            hash: "pending",
          };
        }

        await Project.findByIdAndUpdate(projectId, {
          name: plan.projectName || "Generated Project",
          status: "generating",
          files: initialFiles,
          filesPlanned: plan.files,
          entities: plan.entities || [],
          apiEndpoints: plan.apiEndpoints || [],
          seedData: plan.seedData || [],
          $push: {
            messages: {
              role: "assistant",
              content: planSummary,
              timestamp: new Date(),
            },
          },
        });

        await onMessageComplete(planSummary);
        publishProjectEvent(projectId, "plan", {
          plan,
          name: plan.projectName || "Generated Project",
          files: initialFiles,
        });
      },

      onFileStart: async (path) => {
        if (isProjectRunAborted(projectId)) return;
        console.log(`[Background AI] Starting file ${path} for project ${projectId}`);
        await Project.findByIdAndUpdate(projectId, {
          currentFile: path,
        });
        publishProjectEvent(projectId, "file:start", { path });
      },

      onFileChunk,

      onFileComplete: async (path, code) => {
        clearChunkTimer(path);
        if (isProjectRunAborted(projectId)) return;
        console.log(`[Background AI] Finished file ${path} for project ${projectId}`);
        const proj = await Project.findById(projectId);
        if (proj) {
          proj.files = {
            ...(proj.files || {}),
            [path]: { content: code, hash: hashContent(code) },
          };
          proj.markModified("files");
          proj.currentFile = null;
          if (!proj.filesGenerated.includes(path)) {
            proj.filesGenerated.push(path);
          }
          proj.messages.push({
            role: "assistant",
            content: `Created file \`${path}\``,
            timestamp: new Date(),
          });
          await proj.save();
        }
        publishProjectEvent(projectId, "file:complete", {
          path,
          content: code,
        });
      },
    });

    if (isProjectRunAborted(projectId)) return;

    const project = await Project.findById(projectId);
    if (project) {
      project.status = "completed";
      project.currentFile = null;
      project.version = 1;

      if (result.description) {
        project.description = result.description;
      }

      const hasServer = Object.keys(result.files || {}).some((p) =>
        p.startsWith("/server/")
      );

      const doneMsg = hasServer
        ? "Full-Stack MERN generation complete! Inspect /server (Express + MongoDB) and /client (React) files in your workspace."
        : "Website generation complete! You can view and edit the files.";

      project.messages.push({
        role: "assistant",
        content: doneMsg,
        timestamp: new Date(),
      });

      await project.save();
      await onMessageComplete(doneMsg);
      publishProjectEvent(projectId, "generation:complete", {
        status: "completed",
        version: project.version,
      });

      console.log(`[Background AI] Successfully generated project ${projectId}`);

      await publishToQueue("credits.deduct", {
        eventId: `project-generation-${project._id}`,
        userId: project.owner.toString(),
        projectId: project._id.toString(),
        amount: 50,
        reason: "project-generation-completed",
      });
    }
  } catch (err) {
    if (isGenerationCancelled(err) || isProjectRunAborted(projectId)) {
      console.log(`[Background AI] Generation cancelled for project ${projectId}`);
      return;
    }

    console.error(`[Background AI] Fatal generation error for project ${projectId}:`, err);
    const failedProj = await Project.findById(projectId);
    if (failedProj) {
      failedProj.status = "failed";
      failedProj.currentFile = null;
      failedProj.error = err.message;

      const updatedFiles = { ...(failedProj.files || {}) };
      for (const fPath of Object.keys(updatedFiles)) {
        if (!failedProj.filesGenerated.includes(fPath)) {
          updatedFiles[fPath] = {
            content: `// Generation stopped due to error: ${err.message}\n`,
            hash: "failed",
          };
        }
      }
      failedProj.files = updatedFiles;
      failedProj.markModified("files");
      failedProj.messages.push({
        role: "assistant",
        content: `❌ Generation failed: ${err.message}`,
        timestamp: new Date(),
      });
      await failedProj.save();
    }
    publishProjectEvent(projectId, "generation:error", {
      status: "failed",
      error: err.message,
    });
  } finally {
    clearProjectRun(projectId);
  }
}

export async function listProjects(req, res) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const projects = await Project.find(
    { owner: req.user.userId },
    { name: 1, description: 1, version: 1, status: 1, createdAt: 1, updatedAt: 1 }
  ).sort({ updatedAt: -1 });

  res.json(projects);
}

export async function getProject(req, res) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const filesObj = {};
  for (const [path, entry] of Object.entries(project.files || {})) {
    filesObj[path] = typeof entry === "string" ? entry : entry.content;
  }

  res.json({
    _id: project._id,
    name: project.name,
    description: project.description,
    brief: project.brief,
    estimatedCredits: project.estimatedCredits,
    pendingToolApproval: project.pendingToolApproval,
    sandboxUrls: project.sandboxUrls,
    entities: project.entities,
    apiEndpoints: project.apiEndpoints,
    versions: project.versions,
    files: filesObj,
    messages: project.messages,
    version: project.version,
    status: project.status,
    filesPlanned: project.filesPlanned,
    filesGenerated: project.filesGenerated,
    currentFile: project.currentFile,
    error: project.error,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  });
}

export async function deleteProject(req, res) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const result = await Project.findOneAndDelete({
    _id: req.params.id,
    owner: req.user.userId,
  });

  if (!result) {
    res.status(404).json({ error: "Project not found" });
    return;
  }
  res.json({ success: true });
}

export async function updateProjectFiles(req, res) {
  const { files } = req.body;
  if (!files || typeof files !== "object") {
    res.status(400).json({ error: "files object is required" });
    return;
  }

  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const project = await Project.findOne({ _id: req.params.id, owner: req.user.userId });

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const newFiles = {};
  for (const [path, content] of Object.entries(files)) {
    if (typeof content === "string") {
      newFiles[path] = { content, hash: hashContent(content) };
    }
  }

  project.files = newFiles;
  project.markModified("files");
  await project.save();

  const filesObj = {};
  for (const [path, entry] of Object.entries(project.files)) {
    filesObj[path] = entry.content;
  }

  res.json({
    _id: project._id,
    name: project.name,
    description: project.description,
    files: filesObj,
    messages: project.messages,
    version: project.version,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  });
}

export async function publishProject(req, res) {
  if (!req.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  const project = await Project.findOneAndUpdate(
    { _id: req.params.id, owner: req.user.userId },
    { published: true },
    { returnDocument: "after" }
  );

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  res.json({ success: true, published: project.published });
}

export async function getPublicProject(req, res) {
  const project = await Project.findById(req.params.id);

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (!project.published) {
    res.status(403).json({ error: "Project is not published yet" });
    return;
  }

  const filesObj = {};
  for (const [path, entry] of Object.entries(project.files || {})) {
    filesObj[path] = typeof entry === "string" ? entry : entry.content;
  }

  res.json({
    _id: project._id,
    name: project.name,
    description: project.description,
    files: filesObj,
    messages: project.messages,
    version: project.version,
  });
}

export const inlineEditCode = async (req, res) => {
  try {
    const { filePath, fullCode, selectedCode, instruction } = req.body;

    if (!fullCode || !selectedCode || !instruction) {
      return res.status(400).json({ message: "Missing required fields." });
    }

    console.log(`[AI Inline Edit] Editing ${filePath}...`);

    const result = await generateInlineEdit({
      filePath: filePath || "/client/App.js",
      fullCode,
      selectedCode,
      instruction,
    });

    console.log(`[AI Inline Edit] Completed ${filePath}: ${result.summary}`);

    return res.status(200).json(result);
  } catch (error) {
    console.error("[AI Inline Edit Error]:", error);
    return res.status(500).json({
      message: error.message || "Failed to apply inline AI edit.",
    });
  }
};

export async function startDiscoveryProject(req, res) {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "prompt is required" });
    }
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized" });
    }

    const discovery = await runDiscoveryTurn({
      prompt,
      conversationHistory: [{ role: "user", content: prompt }],
      currentBrief: {},
    });

    const project = await Project.create({
      name: discovery.brief.projectName || "New MERN Project",
      description: discovery.brief.summary || prompt,
      owner: req.user.userId,
      status: "clarifying",
      brief: discovery.brief,
      files: {},
      messages: [
        { role: "user", content: prompt },
        {
          role: "assistant",
          content: discovery.assistantReply,
          quickReplies: discovery.quickReplies,
        },
      ],
      version: 0,
    });

    return res.status(201).json(project);
  } catch (err) {
    console.error("[Discovery Start Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to start discovery" });
  }
}

export async function refineProjectBrief(req, res) {
  try {
    const { answer, forcePlan = false } = req.body;
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const projectIdStr = project._id.toString();
    startProjectRun(projectIdStr);
    const callbacks = createRunCallbacks(projectIdStr);

    if (answer) {
      project.messages.push({ role: "user", content: answer });
    }

    await callbacks.onMessageStart();
    const discovery = await runDiscoveryTurn(
      {
        prompt: answer || "Looks good — generate plan",
        conversationHistory: project.messages,
        currentBrief: project.brief,
      },
      {
        ...callbacks,
        onTextChunk: async (liveReply) => {
          await callbacks.onMessageChunk(liveReply);
        },
      }
    );

    project.brief = discovery.brief;
    project.name = discovery.brief.projectName || project.name;
    project.description = discovery.brief.summary || project.description;

    if (discovery.readyToPlan || forcePlan) {
      const fullPrompt = `${discovery.brief.projectName}: ${discovery.brief.summary}
Target Users: ${(discovery.brief.targetUsers || []).join(", ")}
Required Features: ${(discovery.brief.selectedFeatures || []).join(", ")}
Add-ons: ${(discovery.brief.optionalAddOns || []).join(", ")}`;

      const plan = await planMernArchitecture(fullPrompt, callbacks);
      const creditCost = plan.isFullStack ? 50 : 25;

      project.filesPlanned = plan.files;
      project.entities = plan.entities || [];
      project.apiEndpoints = plan.apiEndpoints || [];
      project.seedData = plan.seedData || [];
      project.estimatedCredits = creditCost;
      project.status = "awaiting_approval";

      const readyMsg = `Your ${plan.isFullStack ? "Full-Stack MERN" : "React"} blueprint is ready (${plan.files.length} files, ${creditCost} credits). Review the checklist on the right and click **Develop** when you're ready!`;
      project.messages.push({
        role: "assistant",
        content: readyMsg,
        quickReplies: ["Develop now"],
      });

      await project.save();
      await callbacks.onMessageComplete(readyMsg, {
        quickReplies: ["Develop now"],
      });
      return res.json(project);
    }

    project.status = "clarifying";
    project.messages.push({
      role: "assistant",
      content: discovery.assistantReply,
      quickReplies: discovery.quickReplies,
    });

    await project.save();
    await callbacks.onMessageComplete(discovery.assistantReply, {
      quickReplies: discovery.quickReplies,
    });
    return res.json(project);
  } catch (err) {
    if (isGenerationCancelled(err)) {
      return res.status(200).json({ status: "completed", stopped: true });
    }
    console.error("[Refine Brief Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to refine project brief" });
  } finally {
    if (req.params?.id) clearProjectRun(req.params.id);
  }
}

export async function approveAndBuildProject(req, res) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    });

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    const projectIdStr = project._id.toString();
    startProjectRun(projectIdStr);
    const callbacks = createRunCallbacks(projectIdStr);
    const { onFileChunk, clearChunkTimer, onMessageStart, onMessageChunk, onMessageComplete } =
      callbacks;

    const startMsg =
      "Approved! Building your Full-Stack Express + MongoDB backend and React frontend...";
    project.status = "generating";
    project.messages.push({
      role: "assistant",
      content: startMsg,
    });
    await project.save();
    publishProjectEvent(projectIdStr, "status", {
      status: "generating",
      currentFile: null,
    });
    await onMessageStart();
    await onMessageComplete(startMsg);

    const approvedPlan = {
      projectName: project.name,
      projectDescription: project.description,
      isFullStack: project.filesPlanned.some((f) => f.path?.startsWith("/server/")),
      entities: project.entities || [],
      apiEndpoints: project.apiEndpoints || [],
      seedData: project.seedData || [],
      files: project.filesPlanned || [],
    };

    const fullPrompt = `${project.name}: ${project.description}\nFeatures: ${(
      project.brief?.selectedFeatures || []
    ).join(", ")}`;

    (async () => {
      try {
        const result = await buildMernFromPlan(approvedPlan, fullPrompt, {
          ...callbacks,
          onFileStart: async (path) => {
            if (isProjectRunAborted(projectIdStr)) return;
            await Project.findByIdAndUpdate(project._id, { currentFile: path });
            publishProjectEvent(projectIdStr, "file:start", { path });
          },
          onFileChunk,
          onFileComplete: async (path, code) => {
            clearChunkTimer(path);
            if (isProjectRunAborted(projectIdStr)) return;
            await Project.findByIdAndUpdate(project._id, {
              $set: {
                [`files.${path}`]: { content: code, hash: hashContent(code) },
                currentFile: null,
              },
              $addToSet: { filesGenerated: path },
              $push: {
                messages: {
                  role: "assistant",
                  content: `Created file \`${path}\``,
                  timestamp: new Date(),
                },
              },
            });
            publishProjectEvent(projectIdStr, "file:complete", {
              path,
              content: code,
            });
          },
        });

        if (isProjectRunAborted(projectIdStr)) return;

        const hasServer = Object.keys(result.files || {}).some((p) =>
          p.startsWith("/server/")
        );
        const hasClient = Object.keys(result.files || {}).some((p) =>
          p.startsWith("/client/")
        );

        let verificationSummary = "";
        let sandboxUrls = null;

        try {
          const verifyStartText =
            "Syncing workspace to sandbox, installing dependencies, and verifying live API & runtime...";
          await Project.findByIdAndUpdate(project._id, {
            status: "testing",
            currentFile: "Syncing sandbox & installing dependencies...",
            $push: {
              messages: {
                role: "assistant",
                content: verifyStartText,
                timestamp: new Date(),
              },
            },
          });
          publishProjectEvent(projectIdStr, "status", {
            status: "testing",
            currentFile: "Syncing sandbox & installing dependencies...",
          });
          await onMessageStart();
          await onMessageChunk(verifyStartText);

          const { data: syncData } = await axios.post(
            `${EXECUTOR_URL}/sandboxes/${project._id}/sync`,
            {
              files: result.files,
              serverEnv: {
                PORT: 5000,
                MONGODB_URI:
                  process.env.SANDBOX_DEFAULT_MONGO_URI ||
                  `mongodb://host.docker.internal:27017/vibesite_${project._id}`,
              },
            },
            { timeout: 15_000 }
          );

          sandboxUrls = {
            backendUrl: hasServer ? `http://localhost:${syncData.backendPort}` : null,
            frontendUrl: hasClient ? `http://localhost:${syncData.frontendPort}` : null,
          };

          const verification = await runAutonomousVerifyAndRepair({
            projectId: projectIdStr,
            goal: `${project.name}: ${project.description}`,
            hasServer,
            hasClient,
            onToolEvent: async (evt) => {
              const detailFile = `[${evt.tool}] ${evt.detail}`;
              await Project.findByIdAndUpdate(project._id, {
                currentFile: detailFile,
              });
              publishProjectEvent(projectIdStr, "status", {
                status: "testing",
                currentFile: detailFile,
              });
            },
          });

          if (verification.pendingApproval) {
            const approvalMsg = `⚠️ Approval required before running sensitive action: ${verification.pendingApproval.reason}`;
            await Project.findByIdAndUpdate(project._id, {
              status: "awaiting_approval",
              currentFile: null,
              pendingToolApproval: verification.pendingApproval,
              $push: {
                messages: {
                  role: "assistant",
                  content: approvalMsg,
                  quickReplies: ["Approve command", "Reject command"],
                  timestamp: new Date(),
                },
              },
            });
            await onMessageComplete(approvalMsg, {
              quickReplies: ["Approve command", "Reject command"],
            });
            publishProjectEvent(projectIdStr, "status", {
              status: "awaiting_approval",
              currentFile: null,
            });
            return;
          }

          verificationSummary = `\n\n**Autonomous Verification:** ${verification.summary}`;
        } catch (sandboxErr) {
          console.warn(
            `[Autonomous Sandbox Skipped] Executor unavailable for ${project._id}:`,
            sandboxErr.message
          );
          verificationSummary =
            "\n\n*(Sandbox container offline — live preview connected via built-in MERN runtime API.)*";
        }

        if (isProjectRunAborted(projectIdStr)) return;

        const updated = await Project.findById(project._id);
        if (updated) {
          const doneText = `Full-Stack MERN build complete! Test your live app in Preview or inspect /server and /client in Code.${verificationSummary}`;
          updated.status = "completed";
          updated.currentFile = null;
          updated.sandboxUrls = sandboxUrls;
          updated.version = (updated.version || 0) + 1;
          updated.versions.push({
            version: updated.version,
            label: `v${updated.version} — Verified Build`,
            files: updated.files,
          });
          updated.messages.push({
            role: "assistant",
            content: doneText,
            timestamp: new Date(),
          });
          await updated.save();

          await onMessageComplete(doneText);
          publishProjectEvent(projectIdStr, "generation:complete", {
            status: "completed",
            version: updated.version,
            sandboxUrls: updated.sandboxUrls,
          });

          await publishToQueue("credits.deduct", {
            eventId: `project-generation-${updated._id}-v${updated.version}`,
            userId: updated.owner.toString(),
            projectId: updated._id.toString(),
            amount: updated.estimatedCredits || 50,
            reason: "project-generation-completed",
          });
        }
      } catch (buildErr) {
        if (isGenerationCancelled(buildErr) || isProjectRunAborted(projectIdStr)) {
          console.log(`[Approved Build] Cancelled for project ${projectIdStr}`);
          return;
        }
        console.error("[Approved Build Error]:", buildErr);
        const failedBuild = await Project.findById(project._id);
        if (failedBuild) {
          failedBuild.status = "failed";
          failedBuild.currentFile = null;
          failedBuild.error = buildErr.message;

          const updatedFiles = { ...(failedBuild.files || {}) };
          for (const fPath of Object.keys(updatedFiles)) {
            if (!failedBuild.filesGenerated.includes(fPath)) {
              updatedFiles[fPath] = {
                content: `// Generation stopped due to error: ${buildErr.message}\n`,
                hash: "failed",
              };
            }
          }
          failedBuild.files = updatedFiles;
          failedBuild.markModified("files");
          failedBuild.messages.push({
            role: "assistant",
            content: `❌ Build failed: ${buildErr.message}`,
            timestamp: new Date(),
          });
          await failedBuild.save();
        }
        publishProjectEvent(projectIdStr, "generation:error", {
          status: "failed",
          error: buildErr.message,
        });
      } finally {
        clearProjectRun(projectIdStr);
      }
    })();

    return res.json({ status: "generating", projectId: project._id });
  } catch (err) {
    console.error("[Approve Build Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to start build" });
  }
}

export async function reviseProjectEndpoint(req, res) {
  try {
    const { prompt } = req.body;
    if (!prompt || typeof prompt !== "string") {
      return res.status(400).json({ error: "prompt is required" });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    });

    if (!project) return res.status(404).json({ error: "Project not found" });

    const projectIdStr = project._id.toString();
    startProjectRun(projectIdStr);
    const callbacks = createRunCallbacks(projectIdStr);
    const { onFileChunk, clearChunkTimer, onMessageStart, onMessageChunk, onMessageComplete } =
      callbacks;

    const hasUnfinishedFiles =
      project.status === "failed" ||
      Object.values(project.files || {}).some(
        (entry) =>
          entry?.hash === "pending" ||
          entry?.hash === "failed" ||
          entry?.hash === "stopped" ||
          (typeof entry?.content === "string" &&
            (entry.content.startsWith("// Planned:") ||
              entry.content.startsWith("// Generation stopped")))
      );

    project.status = hasUnfinishedFiles ? "generating" : "revising";
    project.messages.push({ role: "user", content: prompt, timestamp: new Date() });
    await project.save();

    if (
      hasUnfinishedFiles &&
      Array.isArray(project.filesPlanned) &&
      project.filesPlanned.length > 0
    ) {
      (async () => {
        try {
          await onMessageStart();
          await onMessageChunk("Resuming remaining planned files...");

          const result = await resumeIncompleteProject({
            ...callbacks,
            prompt: `${project.description}\n\nAdditional user note: ${prompt}`,
            planFiles: project.filesPlanned,
            existingFiles: project.files || {},
            entities: project.entities || [],
            apiEndpoints: project.apiEndpoints || [],
            onFileStart: async (filePath) => {
              if (isProjectRunAborted(projectIdStr)) return;
              await Project.findByIdAndUpdate(project._id, { currentFile: filePath });
              publishProjectEvent(projectIdStr, "file:start", { path: filePath });
            },
            onFileChunk,
            onFileComplete: async (filePath, code) => {
              clearChunkTimer(filePath);
              if (isProjectRunAborted(projectIdStr)) return;
              const fresh = await Project.findById(project._id);
              if (fresh) {
                fresh.files = {
                  ...(fresh.files || {}),
                  [filePath]: { content: code, hash: hashContent(code) },
                };
                fresh.markModified("files");
                fresh.currentFile = null;
                if (!fresh.filesGenerated.includes(filePath)) {
                  fresh.filesGenerated.push(filePath);
                }
                fresh.messages.push({
                  role: "assistant",
                  content: `Created file \`${filePath}\``,
                  timestamp: new Date(),
                });
                await fresh.save();
              }
              publishProjectEvent(projectIdStr, "file:complete", {
                path: filePath,
                content: code,
              });
            },
          });

          if (isProjectRunAborted(projectIdStr)) return;

          const finalized = await Project.findById(project._id);
          if (finalized) {
            const cleanedFiles = {};
            const plainFiles = {};
            for (const [p, val] of Object.entries(finalized.files || {})) {
              if (!p.includes("*")) {
                cleanedFiles[p] = val;
                plainFiles[p] = typeof val === "string" ? val : val?.content || "";
              }
            }

            const doneResumeMsg = `Completed all ${result.generatedCount} remaining files! Your project is ready to preview.`;
            finalized.files = cleanedFiles;
            finalized.markModified("files");
            finalized.currentFile = null;
            finalized.status = "completed";
            finalized.error = null;
            finalized.version = Math.max(1, (finalized.version || 0) + 1);
            finalized.versions.push({
              version: finalized.version,
              label: `v${finalized.version} — Completed Full Build`,
              files: finalized.files,
            });
            finalized.messages.push({
              role: "assistant",
              content: doneResumeMsg,
              timestamp: new Date(),
            });
            await finalized.save();

            await onMessageComplete(doneResumeMsg);
            publishProjectEvent(projectIdStr, "generation:complete", {
              status: "completed",
              version: finalized.version,
            });

            await axios
              .post(
                `${EXECUTOR_URL}/sandboxes/${project._id}/sync`,
                { files: plainFiles },
                { timeout: 10_000 }
              )
              .catch(() => {});
          }
        } catch (resumeErr) {
          if (isGenerationCancelled(resumeErr) || isProjectRunAborted(projectIdStr)) {
            return;
          }
          console.error("[Resume Incomplete Error]:", resumeErr);
          await Project.findByIdAndUpdate(project._id, {
            status: "failed",
            currentFile: null,
            error: resumeErr.message,
            $push: {
              messages: {
                role: "assistant",
                content: `❌ Resume failed: ${resumeErr.message}`,
                timestamp: new Date(),
              },
            },
          });
          publishProjectEvent(projectIdStr, "generation:error", {
            status: "failed",
            error: resumeErr.message,
          });
        } finally {
          clearProjectRun(projectIdStr);
        }
      })();

      return res.json({ status: "generating", projectId: project._id });
    }

    const currentFiles = {};
    const manifest = [];
    for (const [p, entry] of Object.entries(project.files || {})) {
      const code = typeof entry === "string" ? entry : entry.content || "";
      currentFiles[p] = code;
      manifest.push({ path: p, hash: hashContent(code), size: code.length });
    }

    (async () => {
      try {
        await onMessageStart();
        const rev = await reviseProject(
          prompt,
          manifest,
          currentFiles,
          project.messages,
          {
            ...callbacks,
            onTextChunk: async (previewText) => {
              await onMessageChunk(previewText);
            },
          }
        );

        if (isProjectRunAborted(projectIdStr)) return;

        const updatedFiles = { ...currentFiles };
        for (const op of rev.operations || []) {
          if (op.op === "create" && op.path && op.content) {
            updatedFiles[op.path] = op.content;
          } else if (op.op === "update" && op.path && updatedFiles[op.path]) {
            if (op.search && updatedFiles[op.path].includes(op.search)) {
              updatedFiles[op.path] = updatedFiles[op.path].replace(
                op.search,
                op.replace ?? ""
              );
            } else if (op.replace) {
              updatedFiles[op.path] = op.replace;
            }
          } else if (op.op === "delete" && op.path) {
            delete updatedFiles[op.path];
          }
        }

        const formatted = {};
        for (const [p, code] of Object.entries(updatedFiles)) {
          formatted[p] = { content: code, hash: hashContent(code) };
        }

        await Project.findByIdAndUpdate(project._id, {
          files: formatted,
          status: "testing",
          currentFile: "Syncing revisions to sandbox...",
        });

        let verifyNote = "";
        try {
          const hasServer = Object.keys(updatedFiles).some((p) =>
            p.startsWith("/server/")
          );
          const hasClient = Object.keys(updatedFiles).some((p) =>
            p.startsWith("/client/")
          );

          await axios.post(
            `${EXECUTOR_URL}/sandboxes/${project._id}/sync`,
            { files: updatedFiles },
            { timeout: 10_000 }
          );

          const check = await runAutonomousVerifyAndRepair({
            projectId: projectIdStr,
            goal: `Verify revision: ${prompt}`,
            hasServer,
            hasClient,
            onToolEvent: async (evt) => {
              await Project.findByIdAndUpdate(project._id, {
                currentFile: `[${evt.tool}] ${evt.detail}`,
              });
            },
          });
          verifyNote = `\n\n**Verified:** ${check.summary}`;
        } catch {
          // Sandbox offline — live runtime picks up updated files automatically
        }

        if (isProjectRunAborted(projectIdStr)) return;

        const refreshed = await Project.findById(project._id);
        if (refreshed) {
          const finalRevMsg = `${rev.description || "Applied your requested updates."}${verifyNote}`;
          refreshed.status = "completed";
          refreshed.currentFile = null;
          refreshed.version = (refreshed.version || 1) + 1;
          refreshed.versions.push({
            version: refreshed.version,
            label: `v${refreshed.version} — ${rev.description || "AI Revision"}`,
            files: refreshed.files,
          });
          refreshed.messages.push({
            role: "assistant",
            content: finalRevMsg,
          });
          await refreshed.save();

          await onMessageComplete(finalRevMsg);
          publishProjectEvent(projectIdStr, "generation:complete", {
            status: "completed",
            version: refreshed.version,
          });
        }
      } catch (err) {
        if (isGenerationCancelled(err) || isProjectRunAborted(projectIdStr)) {
          return;
        }
        console.error("[Revise Error]:", err);
        const errMsg = `Revision error: ${err.message}`;
        await Project.findByIdAndUpdate(project._id, {
          status: "completed",
          currentFile: null,
          $push: {
            messages: {
              role: "assistant",
              content: errMsg,
            },
          },
        });
        await onMessageComplete(errMsg);
      } finally {
        clearProjectRun(projectIdStr);
      }
    })();

    return res.json({ status: "revising", projectId: project._id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getDeployBundle(req, res) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    }).lean();

    if (!project) return res.status(404).json({ error: "Project not found" });

    const bundle = {};
    for (const [filePath, entry] of Object.entries(project.files || {})) {
      if (filePath.endsWith("/.env") || filePath === ".env") continue;
      bundle[filePath] = typeof entry === "string" ? entry : entry.content || "";
    }

    const hasServer = Object.keys(bundle).some((p) => p.startsWith("/server/"));

    if (hasServer && !bundle["/docker-compose.yml"]) {
      bundle["/docker-compose.yml"] = `version: "3.9"
services:
  mongo:
    image: mongo:7
    restart: unless-stopped
    volumes:
      - mongo_data:/data/db

  server:
    build: ./server
    ports:
      - "5000:5000"
    environment:
      - PORT=5000
      - MONGODB_URI=mongodb://mongo:27017/${project.name.toLowerCase().replace(/[^a-z0-9]/g, "_")}
    depends_on:
      - mongo

  client:
    build: ./client
    ports:
      - "5173:5173"
    depends_on:
      - server

volumes:
  mongo_data:
`;
    }

    bundle["/README.md"] = `# ${project.name}

${project.description}

## Quick Start
1. Copy \`/server/.env.example\` to \`/server/.env\` and set your \`MONGODB_URI\`.
2. Start backend: \`cd server && npm install && npm start\`
3. Start frontend: \`cd client && npm install && npm run dev\`
`;

    return res.json({
      projectName: project.name,
      files: bundle,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function exportProjectBundle(req, res) {
  try {
    const projectId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(404).json({ error: "Project not found" });
    }

    const requestedUserId =
      req.user?.userId || req.user?.id || req.body?.userId || req.header("x-user-id");

    const project = await Project.findById(projectId).lean();
    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    if (
      requestedUserId &&
      project.owner &&
      String(project.owner) !== String(requestedUserId)
    ) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const rawEntries =
      project.files instanceof Map
        ? Array.from(project.files.entries())
        : Object.entries(project.files || {});

    const zip = new JSZip();
    let fileCount = 0;

    for (const [rawPath, entry] of rawEntries) {
      if (!rawPath || rawPath.includes("*")) continue;
      if (rawPath === ".env" || rawPath.endsWith("/.env")) continue;

      const cleanPath = String(rawPath).replace(/^\/+/, "");
      if (
        !cleanPath ||
        cleanPath.split("/").some((seg) =>
          ["node_modules", ".git", ".next", "dist", "build", ".turbo"].includes(seg)
        )
      ) {
        continue;
      }

      const content =
        typeof entry === "string"
          ? entry
          : entry instanceof Map
            ? entry.get("content") ?? ""
            : entry?.content ?? "";

      zip.file(cleanPath, content);
      fileCount += 1;
    }

    if (fileCount === 0) {
      return res.status(400).json({ error: "Project has no exportable files" });
    }

    const zipBuffer = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    const safeName =
      String(project.name || "studio-project")
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-|-$/g, "") || "studio-project";

    res.setHeader("Content-Type", "application/zip");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${safeName}.zip"`
    );
    return res.status(200).send(zipBuffer);
  } catch (err) {
    console.error("[Export Bundle Error]:", err);
    return res
      .status(500)
      .json({ error: err.message || "Failed to export project bundle" });
  }
}
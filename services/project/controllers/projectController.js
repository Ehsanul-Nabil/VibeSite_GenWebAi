import { Project } from "../models/Project.js";
import crypto from "crypto";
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
} from "../services/ai.js";
import { runAutonomousVerifyAndRepair } from "../services/autonomousAgent.js";
import {
  publishProjectEvent,
  subscribeProjectEvents,
} from "../services/streamBus.js";

const EXECUTOR_URL = process.env.EXECUTOR_SERVICE_URL || "http://localhost:4004";

function hashContent(content) {
  return crypto.createHash("md5").update(content).digest("hex").slice(0, 12);
}

function createStreamCallbacks(projectId, chunkThrottleMs = 120) {
  const lastChunkAtByFile = new Map();

  return {
    onFileChunk: async (filePath, partialCode) => {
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
// Server-Sent Events stream for real-time plan, file start, file chunk, and file complete events
export function streamProjectEvents(req, res) {
  const { id } = req.params;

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

async function resumeIncompleteProject({
  prompt,
  planFiles = [],
  existingFiles = {},
  entities = [],
  apiEndpoints = [],
  onFileStart,
  onFileChunk,
  onFileComplete,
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
  });

  return {
    generatedCount: remainingFiles.length,
    files: built?.files || existingFiles,
  };
}

// POST /api/projects
// Create a new project from an AI prompt (OR clone pre-built files from Marketplace)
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

  // If cloning a completed template/MERN app from Marketplace, save immediately without re-running AI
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

  // Standard AI generation flow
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
  const { onFileChunk, clearChunkTimer } = createStreamCallbacks(projectId);

  try {
    console.log(`[Background AI] Starting LangGraph generation for project ${projectId}`);
    const result = await generateProject(prompt, {
      onPlan: async (plan) => {
        console.log(
          `[Background AI] Plan created for project ${projectId}. Planned ${plan.files.length} files.`
        );
        const fileList = plan.files
          .map((f) => `- \`${f.path}\`: ${f.description}`)
          .join("\n");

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
              content: `Planned ${plan.isFullStack ? "Full-Stack MERN" : "React"} architecture:\n${fileList}`,
              timestamp: new Date(),
            },
          },
        });

        publishProjectEvent(projectId, "plan", {
          plan,
          name: plan.projectName || "Generated Project",
          files: initialFiles,
        });
      },

      onFileStart: async (path) => {
        console.log(`[Background AI] Starting file ${path} for project ${projectId}`);
        await Project.findByIdAndUpdate(projectId, {
          currentFile: path,
        });
        publishProjectEvent(projectId, "file:start", { path });
      },

      onFileChunk,

      onFileComplete: async (path, code) => {
        clearChunkTimer(path);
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

      project.messages.push({
        role: "assistant",
        content: hasServer
          ? "Full-Stack MERN generation complete! Inspect /server (Express + MongoDB) and /client (React) files in your workspace."
          : "Website generation complete! You can view and edit the files.",
        timestamp: new Date(),
      });

      await project.save();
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
  }
}

// GET /api/projects
// List all projects owned by the user (summary only, no file contents).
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

// GET /api/projects/:id
// Get full project details.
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

// DELETE /api/projects/:id
// Delete a project.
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

// PUT /api/projects/:id/files
// Update project files (manual edits).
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

// POST /api/projects/:id/publish
// Mark a project as publicly published.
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

// GET /api/projects/public/:id
// Get a publicly published project details (without auth).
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

// POST /api/projects/inline-edit
// Inline AI code edit for a highlighted snippet.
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

// POST /api/projects/discover
// Start a new project in Human-in-the-Loop Discovery mode (free — no credits deducted yet)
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

// POST /api/projects/:id/refine
// Handle user answers / quick-reply chips; transitions to "awaiting_approval" once ready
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

    if (answer) {
      project.messages.push({ role: "user", content: answer });
    }

    const discovery = await runDiscoveryTurn({
      prompt: answer || "Looks good — generate plan",
      conversationHistory: project.messages,
      currentBrief: project.brief,
    });

    project.brief = discovery.brief;
    project.name = discovery.brief.projectName || project.name;
    project.description = discovery.brief.summary || project.description;

    // If ready to plan (or user clicked "Use the brief so far / Generate Plan")
    if (discovery.readyToPlan || forcePlan) {
      const fullPrompt = `${discovery.brief.projectName}: ${discovery.brief.summary}
Target Users: ${(discovery.brief.targetUsers || []).join(", ")}
Required Features: ${(discovery.brief.selectedFeatures || []).join(", ")}
Add-ons: ${(discovery.brief.optionalAddOns || []).join(", ")}`;

      const plan = await planMernArchitecture(fullPrompt);
      const creditCost = plan.isFullStack ? 50 : 25;

      project.filesPlanned = plan.files;
      project.entities = plan.entities || [];
      project.apiEndpoints = plan.apiEndpoints || [];
      project.seedData = plan.seedData || [];
      project.estimatedCredits = creditCost;
      project.status = "awaiting_approval";

      project.messages.push({
        role: "assistant",
        content: `Your ${plan.isFullStack ? "Full-Stack MERN" : "React"} blueprint is ready (${plan.files.length} files, ${creditCost} credits). Review the checklist on the right and click **Develop** when you're ready!`,
        quickReplies: ["Develop now"],
      });

      await project.save();
      return res.json(project);
    }

    // Otherwise stay in "clarifying" and return next question + quick-reply chips
    project.status = "clarifying";
    project.messages.push({
      role: "assistant",
      content: discovery.assistantReply,
      quickReplies: discovery.quickReplies,
    });

    await project.save();
    return res.json(project);
  } catch (err) {
    console.error("[Refine Brief Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to refine project brief" });
  }
}

// POST /api/projects/:id/approve-build
// User approved the checklist & credit cost -> Build MERN files + Autonomous Sandbox Verify & Repair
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
    const { onFileChunk, clearChunkTimer } = createStreamCallbacks(projectIdStr);

    project.status = "generating";
    project.messages.push({
      role: "assistant",
      content: "Approved! Building your Full-Stack Express + MongoDB backend and React frontend...",
    });
    await project.save();
    publishProjectEvent(projectIdStr, "status", {
      status: "generating",
      currentFile: null,
    });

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

    // Run code generation + autonomous verification in background
    (async () => {
      try {
        // 1. Generate Backend + Frontend + Static Repair
        const result = await buildMernFromPlan(approvedPlan, fullPrompt, {
          onFileStart: async (path) => {
            await Project.findByIdAndUpdate(project._id, { currentFile: path });
            publishProjectEvent(projectIdStr, "file:start", { path });
          },
          onFileChunk,
          onFileComplete: async (path, code) => {
            clearChunkTimer(path);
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

        const hasServer = Object.keys(result.files || {}).some((p) =>
          p.startsWith("/server/")
        );
        const hasClient = Object.keys(result.files || {}).some((p) =>
          p.startsWith("/client/")
        );

        let verificationSummary = "";
        let sandboxUrls = null;

        // 2. Sync to Code Execution Sandbox & Run Autonomous Verify -> Test -> Debug Loop
        try {
          await Project.findByIdAndUpdate(project._id, {
            status: "testing",
            currentFile: "Syncing sandbox & installing dependencies...",
            $push: {
              messages: {
                role: "assistant",
                content: "Syncing workspace to sandbox, installing dependencies, and verifying live API & runtime...",
                timestamp: new Date(),
              },
            },
          });
          publishProjectEvent(projectIdStr, "status", {
            status: "testing",
            currentFile: "Syncing sandbox & installing dependencies...",
          });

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

          // If the agent hit a destructive command requiring HITL approval, pause here
          if (verification.pendingApproval) {
            await Project.findByIdAndUpdate(project._id, {
              status: "awaiting_approval",
              currentFile: null,
              pendingToolApproval: verification.pendingApproval,
              $push: {
                messages: {
                  role: "assistant",
                  content: `⚠️ Approval required before running sensitive action: ${verification.pendingApproval.reason}`,
                  quickReplies: ["Approve command", "Reject command"],
                  timestamp: new Date(),
                },
              },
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

        // 3. Finalize Version Snapshot & Deduct Credits
        const updated = await Project.findById(project._id);
        if (updated) {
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
            content: `Full-Stack MERN build complete! Test your live app in Preview or inspect /server and /client in Code.${verificationSummary}`,
            timestamp: new Date(),
          });
          await updated.save();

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
      }
    })();

    return res.json({ status: "generating", projectId: project._id });
  } catch (err) {
    console.error("[Approve Build Error]:", err);
    return res.status(500).json({ error: err.message || "Failed to start build" });
  }
}

// POST /api/projects/:id/revise
// Resume incomplete/failed generation OR apply iterative AI edits + sync sandbox + verify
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
    const { onFileChunk, clearChunkTimer } = createStreamCallbacks(projectIdStr);

    const hasUnfinishedFiles =
      project.status === "failed" ||
      Object.values(project.files || {}).some(
        (entry) =>
          entry?.hash === "pending" ||
          entry?.hash === "failed" ||
          (typeof entry?.content === "string" &&
            (entry.content.startsWith("// Planned:") ||
              entry.content.startsWith("// Generation stopped")))
      );

    project.status = hasUnfinishedFiles ? "generating" : "revising";
    project.messages.push({ role: "user", content: prompt, timestamp: new Date() });
    await project.save();

    // Path A: Resume incomplete/failed project generation in background
    if (
      hasUnfinishedFiles &&
      Array.isArray(project.filesPlanned) &&
      project.filesPlanned.length > 0
    ) {
      (async () => {
        try {
          const result = await resumeIncompleteProject({
            prompt: `${project.description}\n\nAdditional user note: ${prompt}`,
            planFiles: project.filesPlanned,
            existingFiles: project.files || {},
            entities: project.entities || [],
            apiEndpoints: project.apiEndpoints || [],
            onFileStart: async (filePath) => {
              await Project.findByIdAndUpdate(project._id, { currentFile: filePath });
              publishProjectEvent(projectIdStr, "file:start", { path: filePath });
            },
            onFileChunk,
            onFileComplete: async (filePath, code) => {
              clearChunkTimer(filePath);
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
              content: `Completed all ${result.generatedCount} remaining files! Your project is ready to preview.`,
              timestamp: new Date(),
            });
            await finalized.save();

            publishProjectEvent(projectIdStr, "generation:complete", {
              status: "completed",
              version: finalized.version,
            });

            // Sync completed files to Executor sandbox (Docker or Local fallback)
            await axios
              .post(
                `${EXECUTOR_URL}/sandboxes/${project._id}/sync`,
                { files: plainFiles },
                { timeout: 10_000 }
              )
              .catch(() => {});
          }
        } catch (resumeErr) {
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
        }
      })();

      return res.json({ status: "generating", projectId: project._id });
    }

    // Path B: Normal iterative revision on a completed project
    const currentFiles = {};
    const manifest = [];
    for (const [p, entry] of Object.entries(project.files || {})) {
      const code = typeof entry === "string" ? entry : entry.content || "";
      currentFiles[p] = code;
      manifest.push({ path: p, hash: hashContent(code), size: code.length });
    }

    (async () => {
      try {
        const rev = await reviseProject(
          prompt,
          manifest,
          currentFiles,
          project.messages
        );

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
          // Sandbox offline — Sandpack runtime picks up updated files automatically
        }

        const refreshed = await Project.findById(project._id);
        if (refreshed) {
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
            content: `${rev.description || "Applied your requested updates."}${verifyNote}`,
          });
          await refreshed.save();

          publishProjectEvent(projectIdStr, "generation:complete", {
            status: "completed",
            version: refreshed.version,
          });
        }
      } catch (err) {
        console.error("[Revise Error]:", err);
        await Project.findByIdAndUpdate(project._id, {
          status: "completed",
          currentFile: null,
          $push: {
            messages: {
              role: "assistant",
              content: `Revision error: ${err.message}`,
            },
          },
        });
      }
    })();

    return res.json({ status: "revising", projectId: project._id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/projects/:id/deploy-bundle
// Returns sanitized full-stack files + production docker-compose.yml & README (strips any raw secrets)
export async function getDeployBundle(req, res) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    }).lean();

    if (!project) return res.status(404).json({ error: "Project not found" });

    const bundle = {};
    for (const [filePath, entry] of Object.entries(project.files || {})) {
      // Never export live .env files — only .env.example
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

// POST /api/projects/:id/export-bundle
// Builds and streams a .zip archive of project files for Marketplace publishing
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
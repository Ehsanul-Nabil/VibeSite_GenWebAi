import { Project } from "../models/Project.js";
import crypto from "crypto";
import { generateProject, generateInlineEdit } from "../services/ai.js";
import { publishToQueue } from "../config/rabbitmq.js";

function hashContent(content) {
  return crypto.createHash("md5").update(content).digest("hex").slice(0, 12);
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

        await Project.findByIdAndUpdate(projectId, {
          name: plan.projectName || "Generated Project",
          status: "generating",
          filesPlanned: plan.files,
          $push: {
            messages: {
              role: "assistant",
              content: `Planned ${plan.isFullStack ? "Full-Stack MERN" : "React"} architecture:\n${fileList}`,
              timestamp: new Date(),
            },
          },
        });
      },

      onFileStart: async (path) => {
        console.log(`[Background AI] Starting file ${path} for project ${projectId}`);
        await Project.findByIdAndUpdate(projectId, {
          currentFile: path,
        });
      },

      onFileComplete: async (path, code) => {
        console.log(`[Background AI] Finished file ${path} for project ${projectId}`);
        // Atomic update prevents Mongoose VersionError during parallel pMap file writes
        await Project.findByIdAndUpdate(projectId, {
          $set: {
            [`files.${path}`]: { content: code, hash: hashContent(code) },
            currentFile: null,
          },
          $addToSet: {
            filesGenerated: path,
          },
          $push: {
            messages: {
              role: "assistant",
              content: `Created file \`${path}\``,
              timestamp: new Date(),
            },
          },
        });
      },
    });

    const project = await Project.findById(projectId);
    if (project) {
      project.status = "completed";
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
    await Project.findByIdAndUpdate(projectId, {
      status: "failed",
      error: err.message,
      $push: {
        messages: {
          role: "assistant",
          content: `❌ Generation failed: ${err.message}`,
          timestamp: new Date(),
        },
      },
    });
  }
}
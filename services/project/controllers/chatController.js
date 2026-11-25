import crypto from "crypto";
import { Project } from "../models/Project.js";
import {
  reviseProject,
  generateSingleFileFix,
  resumeIncompleteProject,
} from "../services/ai.js";
import { applyOperations } from "../services/diff.js";

function hashContent(content) {
  return crypto.createHash("md5").update(content).digest("hex").slice(0, 12);
}

export function buildManifest(files) {
  const manifest = [];
  for (const [path, entry] of Object.entries(files || {})) {
    const content = typeof entry === "string" ? entry : entry?.content || "";
    manifest.push({ path, hash: entry?.hash || hashContent(content), size: content.length });
  }
  return manifest;
}

// POST /api/projects/:id/chat
export async function chat(req, res) {
  const { prompt } = req.body;

  if (!prompt || typeof prompt !== "string") {
    res.status(400).json({ error: "prompt is required" });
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

  try {
    // Path A: Resume incomplete/failed project generation file-by-file
    if (hasUnfinishedFiles && Array.isArray(project.filesPlanned) && project.filesPlanned.length > 0) {
      const result = await resumeIncompleteProject({
        prompt: `${project.description}\n\nAdditional user note: ${prompt}`,
        planFiles: project.filesPlanned,
        existingFiles: project.files || {},
        entities: project.entities || [],
        apiEndpoints: project.apiEndpoints || [],
        onFileStart: async (filePath) => {
          await Project.findByIdAndUpdate(project._id, { currentFile: filePath });
        },
        onFileComplete: async (filePath, code) => {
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
        },
      });

      const finalized = await Project.findById(project._id);
      // Remove any leftover wildcard placeholder paths like /client/components/*.js
      const cleanedFiles = {};
      for (const [p, val] of Object.entries(finalized.files || {})) {
        if (!p.includes("*")) cleanedFiles[p] = val;
      }
      finalized.files = cleanedFiles;
      finalized.markModified("files");
      finalized.currentFile = null;
      finalized.status = "completed";
      finalized.error = null;
      finalized.version = Math.max(1, (finalized.version || 0) + 1);
      finalized.messages.push({
        role: "assistant",
        content: `Completed all ${result.generatedCount} remaining files! Your project is ready to preview.`,
        timestamp: new Date(),
      });
      await finalized.save();

      const filesObj = {};
      for (const [path, entry] of Object.entries(finalized.files)) {
        filesObj[path] = typeof entry === "string" ? entry : entry.content;
      }

      return res.json({
        _id: finalized._id,
        name: finalized.name,
        description: finalized.description,
        files: filesObj,
        messages: finalized.messages,
        version: finalized.version,
        status: finalized.status,
        aiDescription: "Completed remaining project files.",
      });
    }

    // Path B: Normal iterative revision on a completed project
    const manifest = buildManifest(project.files);

    const relevantFiles = {};
    for (const [path, entry] of Object.entries(project.files)) {
      relevantFiles[path] = typeof entry === "string" ? entry : entry.content;
    }

    const recentMessages = project.messages.slice(-10).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    console.log(
      `[AI] Revising project ${project._id}: "${prompt.slice(0, 80)}..." ` +
        `(${manifest.length} files, manifest ~${JSON.stringify(manifest).length} chars)`
    );

    const result = await reviseProject(prompt, manifest, relevantFiles, recentMessages);
    const summary = result.description || "Updated project files.";

    console.log(`[AI] Got ${result.operations.length} operations: ${summary}`);

    const { files: updatedFiles, applied, errors } = applyOperations(
      project.files,
      result.operations
    );

    if (errors.length > 0) {
      console.warn(`[Diff] Errors applying operations:`, errors);
    }

    project.files = updatedFiles;
    project.markModified("files");
    project.version += 1;
    project.status = "completed";
    project.messages.push({
      role: "assistant",
      content: summary + (errors.length > 0 ? `\n\nSome operations failed: ${errors.join(", ")}` : ""),
    });

    await project.save();

    const filesObj = {};
    for (const [path, entry] of Object.entries(project.files)) {
      filesObj[path] = typeof entry === "string" ? entry : entry.content;
    }

    res.json({
      _id: project._id,
      name: project.name,
      description: project.description,
      files: filesObj,
      messages: project.messages,
      version: project.version,
      status: project.status,
      applied,
      errors,
      aiDescription: summary,
    });
  } catch (err) {
    console.error(`[AI Revision Error] ${err.message}`);
    await Project.findByIdAndUpdate(project._id, {
      status: hasUnfinishedFiles ? "failed" : "completed",
      currentFile: null,
    });
    res.status(500).json({ error: err.message || "Failed to process revision request" });
  }
}

// POST /api/projects/:id/autofix
export async function autoFixError(req, res) {
  try {
    const { id } = req.params;
    const { filePath, errorMessage, stackTrace } = req.body;
    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({ error: "Project not found" });
    }

    let targetFile = filePath?.startsWith("/") ? filePath : `/${filePath || "App.js"}`;
    if (!project.files?.[targetFile] && project.files?.[`/client${targetFile}`]) {
      targetFile = `/client${targetFile}`;
    }

    const existingEntry = project.files?.[targetFile];
    const currentCode =
      typeof existingEntry === "string"
        ? existingEntry
        : existingEntry?.content || "";

    const fixedCode = await generateSingleFileFix({
      targetFile,
      currentCode,
      errorMessage,
      stackTrace,
      allFiles: project.files,
    });

    if (existingEntry && typeof existingEntry === "object" && "content" in existingEntry) {
      project.files[targetFile] = {
        ...existingEntry,
        content: fixedCode,
        hash: hashContent(fixedCode),
      };
    } else {
      project.files[targetFile] = { content: fixedCode, hash: hashContent(fixedCode) };
    }

    project.markModified("files");
    project.version += 1;
    project.status = "completed";
    project.messages.push({
      role: "assistant",
      content: `🛠️ AI Debugger automatically repaired \`${targetFile}\`: ${errorMessage}`,
    });

    await project.save();

    const filesObj = {};
    for (const [path, val] of Object.entries(project.files || {})) {
      filesObj[path] = typeof val === "string" ? val : val?.content ?? "";
    }

    return res.status(200).json({
      _id: project._id,
      name: project.name,
      description: project.description,
      files: filesObj,
      messages: project.messages,
      version: project.version,
      status: project.status,
      fixedFile: targetFile,
    });
  } catch (err) {
    console.error("[AI Debugger] Auto-fix failed:", err);
    return res.status(500).json({ error: err.message || "Auto-fix failed" });
  }
}
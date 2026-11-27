import fs from "fs/promises";
import path from "path";
import mongoose from "mongoose";
import yauzl from "yauzl";
import { Project } from "../models/Project.js";

const BUNDLE_STORAGE_ROOT =
  process.env.MARKETPLACE_BUNDLE_DIR ||
  path.resolve(process.cwd(), "storage", "marketplace-bundles");

function resolveRawOwner(req) {
  return (
    req.body?.ownerId ||
    req.body?.owner ||
    req.user?.id ||
    req.user?.userId ||
    req.user?._id ||
    req.header("x-user-id") ||
    null
  );
}

function toObjectIdOrNull(value) {
  if (!value) return null;
  const str = String(value).trim();
  if (mongoose.Types.ObjectId.isValid(str) && String(new mongoose.Types.ObjectId(str)) === str) {
    return new mongoose.Types.ObjectId(str);
  }
  return null;
}

function resolveLocalBundlePath(sourceBundleKey) {
  if (!sourceBundleKey) return null;
  const normalizedKey = String(sourceBundleKey).replace(/^\/+/, "");
  const resolved = path.resolve(BUNDLE_STORAGE_ROOT, normalizedKey);
  const rootWithSep = BUNDLE_STORAGE_ROOT.endsWith(path.sep)
    ? BUNDLE_STORAGE_ROOT
    : `${BUNDLE_STORAGE_ROOT}${path.sep}`;

  if (resolved !== BUNDLE_STORAGE_ROOT && !resolved.startsWith(rootWithSep)) {
    return null;
  }
  return resolved;
}

function extractFilesFromZipBuffer(buffer) {
  return new Promise((resolve) => {
    const files = {};
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err || !zipfile) {
        return resolve(files);
      }

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        const cleanName = String(entry.fileName || "")
          .replace(/\\/g, "/")
          .replace(/^\/+/, "");

        if (
          !cleanName ||
          /\/$/.test(cleanName) ||
          cleanName.includes("..") ||
          /(^|\/)(node_modules|\.git|\.next|dist|build)(\/|$)/.test(cleanName)
        ) {
          zipfile.readEntry();
          return;
        }

        zipfile.openReadStream(entry, (streamErr, stream) => {
          if (streamErr || !stream) {
            zipfile.readEntry();
            return;
          }

          const chunks = [];
          stream.on("data", (chunk) => chunks.push(chunk));
          stream.on("end", () => {
            files[cleanName] = Buffer.concat(chunks).toString("utf8");
            zipfile.readEntry();
          });
          stream.on("error", () => zipfile.readEntry());
        });
      });

      zipfile.on("end", () => resolve(files));
      zipfile.on("error", () => resolve(files));
    });
  });
}

async function loadBundleFiles(sourceBundleKey) {
  const diskPath = resolveLocalBundlePath(sourceBundleKey);
  if (!diskPath) return {};
  try {
    const buffer = await fs.readFile(diskPath);
    if (!buffer || buffer.length === 0) return {};
    return await extractFilesFromZipBuffer(buffer);
  } catch {
    return {};
  }
}

export async function importMarketplaceProject(req, res, next) {
  try {
    const rawOwner = resolveRawOwner(req);
    const ownerObjectId = toObjectIdOrNull(rawOwner);

    if (!ownerObjectId) {
      return res.status(400).json({
        success: false,
        error: {
          code: "INVALID_OWNER_ID",
          message: "A valid ObjectId owner/user ID is required to create a Studio project",
        },
      });
    }

    const {
      projectName,
      framework,
      techStack = [],
      builtWith = [],
      setupCommands = [],
      sourceBundleUrl = null,
      sourceBundleKey = null,
      sha256 = null,
      version = "1.0.0",
      marketplaceMetadata = {},
    } = req.body || {};

    const extractedFiles = await loadBundleFiles(sourceBundleKey);
    const resolvedName = String(
      projectName ||
        marketplaceMetadata?.listingSlug ||
        "Imported Marketplace Project"
    ).trim();

    const stackList = Array.from(
      new Set([
        ...(Array.isArray(techStack) ? techStack : []),
        ...(Array.isArray(builtWith) ? builtWith : []),
      ])
    ).filter(Boolean);

    const project = await Project.create({
      name: resolvedName,
      description: `Imported from Marketplace (${framework || "Template"} • v${version})`,
      owner: ownerObjectId,
      brief: {
        summary: `Imported marketplace project "${resolvedName}" (${framework || "Web Project"}).`,
        targetUsers: [],
        selectedFeatures: stackList,
        optionalAddOns: Array.isArray(setupCommands) ? setupCommands : [],
      },
      files: extractedFiles,
      status: "completed",
      version: 1,
      filesGenerated: Object.keys(extractedFiles),
      messages: [
        {
          role: "assistant",
          content: `Imported "${resolvedName}" from Marketplace${
            Object.keys(extractedFiles).length > 0
              ? ` with ${Object.keys(extractedFiles).length} files.`
              : "."
          }`,
          quickReplies: [],
        },
      ],
    });

    const projectId = String(project._id);

    return res.status(201).json({
      success: true,
      projectId,
      studioProjectId: projectId,
      redirectUrl: `/builder/${projectId}`,
      project,
      importMeta: {
        sourceBundleUrl,
        sourceBundleKey,
        sha256,
        version,
        marketplaceMetadata,
      },
    });
  } catch (err) {
    return next(err);
  }
}
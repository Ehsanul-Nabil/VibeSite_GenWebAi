import mongoose from "mongoose";
import yauzl from "yauzl";
import { Project } from "../models/Project.js";

const IGNORED_SEGMENTS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".vite",
  "coverage",
  "__MACOSX",
  ".DS_Store",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".svgz",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".mp3",
  ".mp4",
  ".wav",
  ".avi",
  ".mov",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".db",
  ".sqlite",
  ".lockb",
]);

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
  if (
    mongoose.Types.ObjectId.isValid(str) &&
    String(new mongoose.Types.ObjectId(str)) === str
  ) {
    return new mongoose.Types.ObjectId(str);
  }
  return null;
}

function isLikelyBinary(filePath, content) {
  const lower = filePath.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  if (dotIdx !== -1 && BINARY_EXTENSIONS.has(lower.slice(dotIdx))) {
    return true;
  }
  return typeof content === "string" && content.includes("\u0000");
}

function normalizeZipEntryPath(rawPath) {
  const cleaned = String(rawPath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  const parts = cleaned.split("/").filter(Boolean);
  if (!parts.length) return null;
  if (parts.some((seg) => IGNORED_SEGMENTS.has(seg) || seg === "..")) {
    return null;
  }
  const normalized = `/${parts.join("/")}`;
  if (
    normalized === "/" ||
    normalized === "/__proto__" ||
    normalized === "/constructor" ||
    normalized === "/prototype"
  ) {
    return null;
  }
  return normalized;
}

function stripSingleTopFolder(fileMap) {
  const keys = Object.keys(fileMap);
  if (keys.length === 0) return fileMap;

  const hasRootManifest = keys.some((k) =>
    ["/package.json", "/index.html"].includes(k)
  );
  if (hasRootManifest) return fileMap;

  const topFolders = new Set(
    keys
      .map((k) => {
        const parts = k.split("/").filter(Boolean);
        return parts.length > 1 ? parts[0] : null;
      })
      .filter(Boolean)
  );

  if (topFolders.size !== 1) return fileMap;
  const [singleRoot] = topFolders;
  const prefix = `/${singleRoot}/`;

  const stripped = {};
  for (const [filePath, content] of Object.entries(fileMap)) {
    const nextPath = filePath.startsWith(prefix)
      ? `/${filePath.slice(prefix.length)}`
      : filePath;
    if (nextPath && nextPath !== "/") stripped[nextPath] = content;
  }

  return Object.keys(stripped).length > 0 ? stripped : fileMap;
}

function extractFilesFromZipBuffer(buffer) {
  return new Promise((resolve, reject) => {
    const rawFiles = {};
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err || !zipfile) {
        return reject(err || new Error("Failed to open zip archive"));
      }

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        if (/\/$/.test(entry.fileName || "")) {
          zipfile.readEntry();
          return;
        }

        const normalizedPath = normalizeZipEntryPath(entry.fileName);
        if (!normalizedPath) {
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
            const text = Buffer.concat(chunks).toString("utf8");
            if (!isLikelyBinary(normalizedPath, text)) {
              rawFiles[normalizedPath] = text;
            }
            zipfile.readEntry();
          });
          stream.on("error", () => zipfile.readEntry());
        });
      });

      zipfile.on("end", () => resolve(stripSingleTopFolder(rawFiles)));
      zipfile.on("error", (zipErr) => reject(zipErr));
    });
  });
}

async function loadBundleFilesFromUrl(sourceBundleUrl, req) {
  if (!sourceBundleUrl || typeof fetch !== "function") return {};

  const headers = {};
  const auth = req?.header("authorization");
  const cookie = req?.header("cookie");
  const userId = req?.header("x-user-id");

  if (auth) headers.Authorization = auth;
  if (cookie) headers.Cookie = cookie;
  if (userId) headers["x-user-id"] = userId;

  const res = await fetch(sourceBundleUrl, { headers });
  if (!res.ok) return {};

  const arrayBuf = await res.arrayBuffer();
  const buffer = Buffer.from(arrayBuf);
  if (!buffer.length) return {};

  return extractFilesFromZipBuffer(buffer);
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
          message:
            "A valid ObjectId owner/user ID is required to create a Studio project",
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

    const extractedFiles = await loadBundleFilesFromUrl(sourceBundleUrl, req);
    const fileKeys = Object.keys(extractedFiles);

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
      filesGenerated: fileKeys,
      messages: [
        {
          role: "assistant",
          content: `Imported "${resolvedName}" from Marketplace${
            fileKeys.length > 0
              ? ` with ${fileKeys.length} files.`
              : " (no files extracted—ensure sourceBundleUrl returns the .zip)."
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
      redirectUrl: `/project/${projectId}`,
      project,
      importMeta: {
        sourceBundleUrl,
        sourceBundleKey,
        sha256,
        version,
        extractedFileCount: fileKeys.length,
        marketplaceMetadata,
      },
    });
  } catch (err) {
    return next(err);
  }
}
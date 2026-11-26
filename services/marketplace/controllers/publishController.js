// import crypto from "crypto";
// import path from "path";
// import yauzl from "yauzl";
// import { z } from "zod";
// import {
//   MarketplaceListing,
//   MarketplaceProjectVersion,
// } from "../models/index.js";
// import {
//   evaluateListingWithAi,
//   resolvePublishError,
// } from "../utils/aiReviewer.js";

// const MAX_UNCOMPRESSED_BYTES = 200 * 1024 * 1024; // 200 MB
// const MAX_READ_BYTES = 256 * 1024; // 256 KB per inspected file
// const IGNORED_PATH_SEGMENTS = ["node_modules", ".git", ".next", "dist", "build", ".turbo"];

// const SECRET_RULES = [
//   { label: "Private Key", regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
//   { label: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
//   { label: "Stripe Secret Key", regex: /\bsk_(live|test)_[0-9a-zA-Z]{16,}\b/ },
//   { label: "MongoDB URI with credentials", regex: /mongodb(\+srv)?:\/\/[^:\s]+:[^@\s]+@/i },
// ];

// const CATEGORY_MAP = {
//   fullstack: "mern",
//   frontend: "websites",
//   backend: "other",
//   landing: "websites",
// };

// const publishMetadataSchema = z.object({
//   title: z.string().trim().min(3).max(140),
//   shortSummary: z.string().trim().min(10).max(280),
//   description: z.string().trim().min(10).max(20000),
//   readmeMd: z.string().max(50000).optional().default(""),
//   setupInstructionsMd: z.string().max(20000).optional().default(""),
//   category: z.enum([
//     "websites",
//     "saas",
//     "dashboards",
//     "ecommerce",
//     "mern",
//     "nextjs",
//     "other",
//   ]),
//   techStack: z.array(z.string().trim().min(1)).max(25).optional().default([]),
//   features: z.array(z.string().trim().min(1)).max(50).optional().default([]),
//   requirements: z.array(z.string().trim().min(1)).max(30).optional().default([]),
//   pricingType: z.enum(["free", "paid"]).optional().default("free"),
//   priceAmount: z.coerce.number().min(0).optional().default(0),
//   currency: z.string().trim().min(1).max(10).optional().default("USD"),
//   licenceType: z
//     .enum(["standard", "extended", "commercial", "personal"])
//     .optional()
//     .default("standard"),
//   demoUrl: z.string().trim().url().optional().or(z.literal("")).default(""),
//   thumbnailUrl: z.string().trim().optional().default(""),
//   screenshots: z
//     .array(
//       z.object({
//         url: z.string().trim().min(1),
//         caption: z.string().trim().max(160).optional().default(""),
//         order: z.coerce.number().int().min(0).optional().default(0),
//       })
//     )
//     .max(15)
//     .optional()
//     .default([]),
//   version: z.string().trim().min(1).max(32).optional().default("1.0.0"),
//   changelog: z.string().trim().max(5000).optional().default(""),
//   submitForApproval: z.boolean().optional().default(true),
// });

// function buildModerationPayload(aiReview) {
//   const suggestions = Array.isArray(aiReview?.suggestions) ? aiReview.suggestions : [];
//   const suggestionText = suggestions.length
//     ? ` Suggestions: ${suggestions.join("; ")}`
//     : "";

//   return {
//     reviewedBy: null,
//     reviewedAt: new Date(),
//     feedback: `${aiReview?.feedback || ""}${suggestionText}`.trim(),
//     aiReview: {
//       accuracyScore: aiReview?.accuracyScore ?? 0,
//       correctionRate: aiReview?.correctionRate ?? 0,
//       studioPermissionRecommendation:
//         aiReview?.studioPermissionRecommendation || "changes_recommended",
//       suggestions,
//       reasons: Array.isArray(aiReview?.reasons) ? aiReview.reasons : [],
//       model: aiReview?.model || "",
//     },
//   };
// }

// async function handleControllerError(err, res, next) {
//   const resolution = await resolvePublishError({
//     stage: "controller",
//     err,
//   });

//   console.error("[Marketplace Publish Error]:", err);
//   console.error("[Marketplace AI Error Resolution]:", resolution.fixes);

//   if (typeof next === "function") {
//     err.aiResolution = resolution;
//     return next(err);
//   }

//   const status = err?.statusCode || err?.status || 500;
//   return res.status(status).json({
//     success: false,
//     error: {
//       code: err?.code || "INTERNAL_ERROR",
//       message: err?.message || "Internal server error",
//       resolution,
//     },
//   });
// }

// function parseStringList(value) {
//   if (Array.isArray(value)) {
//     return value.map((item) => String(item).trim()).filter(Boolean);
//   }
//   if (typeof value === "string" && value.trim()) {
//     try {
//       const parsed = JSON.parse(value);
//       if (Array.isArray(parsed)) {
//         return parsed.map((item) => String(item).trim()).filter(Boolean);
//       }
//     } catch {
//       // Fallback to comma-separated string
//     }
//     return value
//       .split(",")
//       .map((item) => item.trim())
//       .filter(Boolean);
//   }
//   return [];
// }

// function normalizePublishMetadata(rawMeta) {
//   const meta = rawMeta && typeof rawMeta === "object" ? rawMeta : {};
//   const parsedTags = parseStringList(meta.tags);
//   const parsedTechStack = parseStringList(meta.techStack);
//   const rawCategory = typeof meta.category === "string" ? meta.category.trim() : "";

//   return {
//     ...meta,
//     category: CATEGORY_MAP[rawCategory] || rawCategory || "other",
//     priceAmount:
//       meta.priceAmount !== undefined && meta.priceAmount !== ""
//         ? meta.priceAmount
//         : meta.price ?? 0,
//     techStack: parsedTechStack.length > 0 ? parsedTechStack : parsedTags,
//   };
// }

// function resolveUserId(user) {
//   if (!user) return null;
//   return user.id || user.userId || user._id || user.sub || null;
// }

// function buildSlug(title) {
//   const base = title
//     .toLowerCase()
//     .replace(/[^a-z0-9]+/g, "-")
//     .replace(/^-|-$/g, "")
//     .slice(0, 60);
//   return `${base || "project"}-${crypto.randomBytes(3).toString("hex")}`;
// }

// function normalizeArchiveEntryPath(rawName) {
//   if (!rawName || typeof rawName !== "string") return null;
//   if (rawName.startsWith("/") || rawName.startsWith("\\") || /^[a-zA-Z]:/.test(rawName)) {
//     return null;
//   }
//   const posixPath = rawName.replace(/\\/g, "/");
//   const normalized = path.posix.normalize(posixPath);
//   if (
//     normalized === "." ||
//     normalized.startsWith("..") ||
//     normalized.includes("/../")
//   ) {
//     return null;
//   }
//   return normalized;
// }

// function isSymlinkEntry(entry) {
//   // Unix mode in externalFileAttributes upper 16 bits; symlink is 0o120000
//   const unixMode = (entry.externalFileAttributes >>> 16) & 0o170000;
//   return unixMode === 0o120000;
// }

// function inspectZipArchive(buffer) {
//   return new Promise((resolve, reject) => {
//     yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
//       if (err) {
//         return reject(
//           Object.assign(new Error("Invalid or corrupted ZIP archive"), { statusCode: 400 })
//         );
//       }

//       let uncompressedTotal = 0;
//       const fileList = [];
//       const warnings = [];
//       let packageJson = null;
//       let readmeExcerpt = "";

//       zipfile.readEntry();

//       zipfile.on("entry", (entry) => {
//         if (isSymlinkEntry(entry)) {
//           zipfile.close();
//           return reject(
//             Object.assign(new Error("Symbolic links are not allowed in project archives"), {
//               statusCode: 400,
//             })
//           );
//         }

//         const safePath = normalizeArchiveEntryPath(entry.fileName);
//         if (!safePath) {
//           zipfile.close();
//           return reject(
//             Object.assign(
//               new Error(`Unsafe archive path rejected: ${entry.fileName}`),
//               { statusCode: 400 }
//             )
//           );
//         }

//         if (/\/$/.test(entry.fileName)) {
//           zipfile.readEntry();
//           return;
//         }

//         const segments = safePath.split("/");
//         if (segments.some((seg) => IGNORED_PATH_SEGMENTS.includes(seg))) {
//           warnings.push(`Skipped dependency/build directory entry: ${safePath}`);
//           zipfile.readEntry();
//           return;
//         }

//         uncompressedTotal += Number(entry.uncompressedSize) || 0;
//         if (uncompressedTotal > MAX_UNCOMPRESSED_BYTES) {
//           zipfile.close();
//           return reject(
//             Object.assign(new Error("Uncompressed archive size exceeds limit"), {
//               statusCode: 413,
//             })
//           );
//         }

//         fileList.push(safePath);

//         const baseName = path.posix.basename(safePath);
//         if (/^\.env(\..+)?$/i.test(baseName) && !/\.example$/i.test(baseName)) {
//           warnings.push(`Environment file detected in archive: ${safePath}`);
//         }

//         const shouldRead =
//           safePath === "package.json" ||
//           safePath.endsWith("/package.json") ||
//           /^readme\.md$/i.test(baseName) ||
//           (Number(entry.uncompressedSize) || 0) <= MAX_READ_BYTES;

//         if (!shouldRead) {
//           zipfile.readEntry();
//           return;
//         }

//         zipfile.openReadStream(entry, (streamErr, stream) => {
//           if (streamErr) {
//             zipfile.close();
//             return reject(streamErr);
//           }

//           const chunks = [];
//           let readSoFar = 0;

//           stream.on("data", (chunk) => {
//             if (readSoFar + chunk.length <= MAX_READ_BYTES) {
//               chunks.push(chunk);
//               readSoFar += chunk.length;
//             }
//           });

//           stream.on("end", () => {
//             const text = Buffer.concat(chunks).toString("utf8");

//             for (const rule of SECRET_RULES) {
//               if (rule.regex.test(text)) {
//                 warnings.push(`Potential ${rule.label} detected in ${safePath}`);
//               }
//             }

//             if (baseName === "package.json" && !packageJson) {
//               try {
//                 packageJson = JSON.parse(text);
//               } catch {
//                 warnings.push(`Invalid JSON in ${safePath}`);
//               }
//             } else if (/^readme\.md$/i.test(baseName) && !readmeExcerpt) {
//               readmeExcerpt = text.slice(0, 4000);
//             }

//             zipfile.readEntry();
//           });

//           stream.on("error", (readErr) => {
//             zipfile.close();
//             reject(readErr);
//           });
//         });
//       });

//       zipfile.on("end", () => {
//         const detected = detectFramework(fileList, packageJson);
//         resolve({
//           fileCount: fileList.length,
//           sampleFiles: fileList.slice(0, 100),
//           packageJson,
//           readmeExcerpt,
//           warnings,
//           ...detected,
//         });
//       });

//       zipfile.on("error", (zipErr) => reject(zipErr));
//     });
//   });
// }

// function detectFramework(files, pkg) {
//   const deps = {
//     ...(pkg?.dependencies || {}),
//     ...(pkg?.devDependencies || {}),
//   };
//   const stack = new Set();

//   if (deps.react || deps["react-dom"]) stack.add("React");
//   if (deps.next) stack.add("Next.js");
//   if (deps.vite) stack.add("Vite");
//   if (deps.tailwindcss) stack.add("Tailwind CSS");
//   if (deps.typescript) stack.add("TypeScript");
//   if (deps.express) stack.add("Express");
//   if (deps.mongoose || deps.mongodb) stack.add("MongoDB");

//   const hasReact = Boolean(deps.react || deps["react-dom"]);
//   const hasExpress = Boolean(deps.express);
//   const hasMongo = Boolean(deps.mongoose || deps.mongodb);
//   const hasHtml = files.some((f) => f.toLowerCase().endsWith(".html"));

//   let detectedFramework = "Web Project";
//   let suggestedCategory = "websites";

//   if (deps.next) {
//     detectedFramework = "Next.js";
//     suggestedCategory = "saas";
//   } else if (hasReact && hasExpress && hasMongo) {
//     detectedFramework = "MERN Stack";
//     suggestedCategory = "mern";
//   } else if (hasReact) {
//     detectedFramework = deps.vite ? "React + Vite" : "React";
//     suggestedCategory = "dashboards";
//   } else if (hasExpress) {
//     detectedFramework = "Node.js / Express";
//     suggestedCategory = "other";
//   } else if (hasHtml) {
//     detectedFramework = "HTML/CSS/JS";
//     stack.add("HTML5");
//     stack.add("CSS3");
//     stack.add("JavaScript");
//     suggestedCategory = "websites";
//   }

//   return {
//     detectedFramework,
//     suggestedCategory,
//     techStack: Array.from(stack),
//   };
// }

// async function generateAiDraft(inspection) {
//   const aiUrl = process.env.AGENT_AI_SERVICE_URL;
//   if (!aiUrl || typeof fetch !== "function") {
//     return null;
//   }

//   const prompt = [
//     "You are helping a developer publish a software project to a developer marketplace.",
//     "Based on the inspected files and detected stack below, return ONLY a JSON object with keys:",
//     '"title", "shortSummary", "description", "techStack" (string[]), "features" (string[]), "readmeMd".',
//     `Framework: ${inspection.detectedFramework}`,
//     `Detected stack: ${inspection.techStack.join(", ") || "None"}`,
//     `Sample files: ${inspection.sampleFiles.join(", ")}`,
//     inspection.packageJson?.name ? `Package name: ${inspection.packageJson.name}` : "",
//     inspection.packageJson?.description ? `Package description: ${inspection.packageJson.description}` : "",
//     inspection.readmeExcerpt ? `Existing README excerpt:\n${inspection.readmeExcerpt}` : "",
//   ]
//     .filter(Boolean)
//     .join("\n\n");

//   const response = await fetch(`${aiUrl.replace(/\/$/, "")}/generate-metadata`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ prompt }),
//   });

//   if (!response.ok) {
//     return null;
//   }

//   const data = await response.json();
//   const candidate = data?.data || data?.suggestion || data;
//   if (typeof candidate === "string") {
//     const cleaned = candidate.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
//     return JSON.parse(cleaned);
//   }
//   return candidate && typeof candidate === "object" ? candidate : null;
// }

// async function importFromGithubHook({ repoUrl, branch }) {
//   if (!process.env.GITHUB_IMPORTER_URL || typeof fetch !== "function") {
//     throw Object.assign(
//       new Error("GitHub repository import is not configured yet. Please upload a ZIP archive."),
//       { statusCode: 501, code: "GITHUB_IMPORT_NOT_CONFIGURED" }
//     );
//   }

//   const res = await fetch(`${process.env.GITHUB_IMPORTER_URL.replace(/\/$/, "")}/archive`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ repoUrl, branch: branch || "main" }),
//   });

//   if (!res.ok) {
//     throw Object.assign(new Error("Failed to fetch archive from GitHub importer"), {
//       statusCode: 502,
//     });
//   }

//   const arrayBuffer = await res.arrayBuffer();
//   return Buffer.from(arrayBuffer);
// }

// async function exportStudioProjectBundle({ studioProjectId, userId, cookieHeader }) {
//   const projectUrl = process.env.PROJECT_SERVICE_URL;
//   if (!projectUrl || typeof fetch !== "function") {
//     throw Object.assign(new Error("PROJECT_SERVICE_URL is not configured"), {
//       statusCode: 503,
//     });
//   }

//   const res = await fetch(
//     `${projectUrl.replace(/\/$/, "")}/api/projects/${encodeURIComponent(studioProjectId)}/export-bundle`,
//     {
//       method: "POST",
//       headers: {
//         "Content-Type": "application/json",
//         ...(cookieHeader ? { Cookie: cookieHeader } : {}),
//         "x-user-id": String(userId),
//       },
//       body: JSON.stringify({ userId }),
//     }
//   );

//   if (!res.ok) {
//     const status = res.status === 404 || res.status === 403 ? res.status : 502;
//     throw Object.assign(
//       new Error("Unable to export VibeSite Studio project for marketplace publishing"),
//       { statusCode: status }
//     );
//   }

//   const arrayBuffer = await res.arrayBuffer();
//   return Buffer.from(arrayBuffer);
// }

// async function storePrivateBundle({ sellerId, listingSlug, version, buffer }) {
//   const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
//   const safeVersion = version.replace(/[^a-zA-Z0-9._-]/g, "_");
//   const bundleKey = `private-bundles/${sellerId}/${listingSlug}/v${safeVersion}-${Date.now()}.zip`;

//   if (typeof globalThis.marketplaceStorage?.uploadPrivateBundle === "function") {
//     await globalThis.marketplaceStorage.uploadPrivateBundle({
//       key: bundleKey,
//       buffer,
//       sha256,
//     });
//   }

//   return {
//     sourceBundleKey: bundleKey,
//     fileSizeBytes: buffer.length,
//     sha256,
//   };
// }

// // METHOD 1: Publish directly from an existing VibeSite Studio project
// export async function publishFromStudio(req, res, next) {
//   try {
//     const userId = resolveUserId(req.user);
//     const { studioProjectId, ...restBody } = req.body || {};

//     if (!studioProjectId) {
//       return res.status(400).json({
//         success: false,
//         error: { code: "MISSING_PROJECT_ID", message: "studioProjectId is required" },
//       });
//     }

//     const parsed = publishMetadataSchema.safeParse(normalizePublishMetadata(restBody));
//     if (!parsed.success) {
//       const flattened = parsed.error.flatten();
//       const resolution = await resolvePublishError({
//         stage: "validation",
//         err: { code: "VALIDATION_ERROR", message: "Invalid listing details" },
//         context: { fieldErrors: flattened.fieldErrors },
//       });
//       return res.status(400).json({
//         success: false,
//         error: {
//           code: "VALIDATION_ERROR",
//           message: "Invalid listing details",
//           details: flattened,
//           resolution,
//         },
//       });
//     }

//     const bundleBuffer = await exportStudioProjectBundle({
//       studioProjectId,
//       userId,
//       cookieHeader: req.header("cookie") || "",
//     });

//     if (!bundleBuffer || bundleBuffer.length === 0) {
//       return res.status(400).json({
//         success: false,
//         error: { code: "EMPTY_BUNDLE", message: "Exported project archive is empty" },
//       });
//     }

//     const inspection = await inspectZipArchive(bundleBuffer);
//     const effectiveTechStack = parsed.data.techStack.length
//       ? parsed.data.techStack
//       : inspection.techStack;

//     const aiReview = await evaluateListingWithAi({
//       inspection,
//       metadata: { ...parsed.data, techStack: effectiveTechStack },
//       submitForApproval: parsed.data.submitForApproval,
//     });

//     const slug = buildSlug(parsed.data.title);
//     const stored = await storePrivateBundle({
//       sellerId: userId,
//       listingSlug: slug,
//       version: parsed.data.version,
//       buffer: bundleBuffer,
//     });

//     const listing = await MarketplaceListing.create({
//       sellerId: userId,
//       sellerName: req.user?.name || req.user?.username || req.user?.email || "",
//       publishMethod: "studio_project",
//       sourceStudioProjectId: studioProjectId,
//       title: parsed.data.title,
//       slug,
//       shortSummary: parsed.data.shortSummary,
//       description: parsed.data.description,
//       readmeMd: parsed.data.readmeMd,
//       setupInstructionsMd: parsed.data.setupInstructionsMd,
//       category: parsed.data.category,
//       detectedFramework: inspection.detectedFramework,
//       techStack: effectiveTechStack,
//       features: parsed.data.features,
//       requirements: parsed.data.requirements,
//       pricingType: parsed.data.pricingType,
//       priceAmount: parsed.data.pricingType === "free" ? 0 : parsed.data.priceAmount,
//       currency: parsed.data.currency,
//       licenceType: parsed.data.licenceType,
//       demoUrl: parsed.data.demoUrl,
//       thumbnailUrl: parsed.data.thumbnailUrl,
//       screenshots: parsed.data.screenshots,
//       status: aiReview.status,
//       moderation: buildModerationPayload(aiReview),
//     });

//     const versionDoc = await MarketplaceProjectVersion.create({
//       listingId: listing._id,
//       sellerId: userId,
//       version: parsed.data.version,
//       changelog: parsed.data.changelog || "Published from VibeSite Studio",
//       sourceBundleKey: stored.sourceBundleKey,
//       fileSizeBytes: stored.fileSizeBytes,
//       sha256: stored.sha256,
//       detectedFramework: inspection.detectedFramework,
//       detectedStack: listing.techStack,
//       securityScan: {
//         passed: !inspection.warnings.some((w) => w.startsWith("Potential ")),
//         warnings: inspection.warnings,
//         scannedAt: new Date(),
//       },
//       status: aiReview.status,
//     });

//     listing.activeVersionId = versionDoc._id;
//     await listing.save();

//     const safeVersion = await MarketplaceProjectVersion.findById(versionDoc._id).lean();

//     return res.status(201).json({
//       success: true,
//       listing,
//       version: safeVersion,
//       warnings: inspection.warnings,
//       aiReview,
//     });
//   } catch (err) {
//     return handleControllerError(err, res, next);
//   }
// }

// // METHOD 2A: Inspect uploaded ZIP + generate AI metadata preview (no code execution)
// export async function inspectLocalArchive(req, res, next) {
//   try {
//     if (!req.file?.buffer) {
//       return res.status(400).json({
//         success: false,
//         error: { code: "ARCHIVE_REQUIRED", message: "Please upload a project .zip file" },
//       });
//     }

//     const inspection = await inspectZipArchive(req.file.buffer);
//     let aiSuggestion = null;

//     try {
//       aiSuggestion = await generateAiDraft(inspection);
//     } catch {
//       aiSuggestion = null;
//     }

//     return res.json({
//       success: true,
//       inspection: {
//         fileCount: inspection.fileCount,
//         detectedFramework: inspection.detectedFramework,
//         suggestedCategory: inspection.suggestedCategory,
//         techStack: inspection.techStack,
//         warnings: inspection.warnings,
//       },
//       aiSuggestion,
//     });
//   } catch (err) {
//     return handleControllerError(err, res, next);
//   }
// }

// // METHOD 2B: Publish from local ZIP archive (or GitHub importer hook)
// export async function publishFromLocal(req, res, next) {
//   try {
//     const userId = resolveUserId(req.user);
//     let rawMeta = req.body?.metadata ?? req.body;
//     if (typeof rawMeta === "string") {
//       rawMeta = JSON.parse(rawMeta);
//     }

//     const parsed = publishMetadataSchema.safeParse(normalizePublishMetadata(rawMeta));
//     if (!parsed.success) {
//       const flattened = parsed.error.flatten();
//       const resolution = await resolvePublishError({
//         stage: "validation",
//         err: { code: "VALIDATION_ERROR", message: "Invalid listing details" },
//         context: { fieldErrors: flattened.fieldErrors },
//       });
//       return res.status(400).json({
//         success: false,
//         error: {
//           code: "VALIDATION_ERROR",
//           message: "Invalid listing details",
//           details: flattened,
//           resolution,
//         },
//       });
//     }

//     let bundleBuffer = req.file?.buffer || null;
//     let publishMethod = "local_upload";
//     let githubSource = undefined;

//     if (!bundleBuffer && rawMeta?.githubRepoUrl) {
//       publishMethod = "github_import";
//       githubSource = {
//         repoUrl: String(rawMeta.githubRepoUrl).trim(),
//         branch: String(rawMeta.githubBranch || "main").trim(),
//         commitSha: "",
//       };
//       bundleBuffer = await importFromGithubHook(githubSource);
//     }

//     if (!bundleBuffer || bundleBuffer.length === 0) {
//       return res.status(400).json({
//         success: false,
//         error: {
//           code: "ARCHIVE_REQUIRED",
//           message: "A valid .zip archive is required to publish",
//         },
//       });
//     }

//     const inspection = await inspectZipArchive(bundleBuffer);
//     const effectiveTechStack = parsed.data.techStack.length
//       ? parsed.data.techStack
//       : inspection.techStack;

//     const aiReview = await evaluateListingWithAi({
//       inspection,
//       metadata: { ...parsed.data, techStack: effectiveTechStack },
//       submitForApproval: parsed.data.submitForApproval,
//     });

//     const slug = buildSlug(parsed.data.title);
//     const stored = await storePrivateBundle({
//       sellerId: userId,
//       listingSlug: slug,
//       version: parsed.data.version,
//       buffer: bundleBuffer,
//     });

//     const listing = await MarketplaceListing.create({
//       sellerId: userId,
//       sellerName: req.user?.name || req.user?.username || req.user?.email || "",
//       publishMethod,
//       githubSource,
//       title: parsed.data.title,
//       slug,
//       shortSummary: parsed.data.shortSummary,
//       description: parsed.data.description,
//       readmeMd: parsed.data.readmeMd,
//       setupInstructionsMd: parsed.data.setupInstructionsMd,
//       category: parsed.data.category,
//       detectedFramework: inspection.detectedFramework,
//       techStack: effectiveTechStack,
//       features: parsed.data.features,
//       requirements: parsed.data.requirements,
//       pricingType: parsed.data.pricingType,
//       priceAmount: parsed.data.pricingType === "free" ? 0 : parsed.data.priceAmount,
//       currency: parsed.data.currency,
//       licenceType: parsed.data.licenceType,
//       demoUrl: parsed.data.demoUrl,
//       thumbnailUrl: parsed.data.thumbnailUrl,
//       screenshots: parsed.data.screenshots,
//       status: aiReview.status,
//       moderation: buildModerationPayload(aiReview),
//     });

//     const versionDoc = await MarketplaceProjectVersion.create({
//       listingId: listing._id,
//       sellerId: userId,
//       version: parsed.data.version,
//       changelog: parsed.data.changelog || "Initial version upload",
//       sourceBundleKey: stored.sourceBundleKey,
//       fileSizeBytes: stored.fileSizeBytes,
//       sha256: stored.sha256,
//       detectedFramework: inspection.detectedFramework,
//       detectedStack: listing.techStack,
//       securityScan: {
//         passed: !inspection.warnings.some((w) => w.startsWith("Potential ")),
//         warnings: inspection.warnings,
//         scannedAt: new Date(),
//       },
//       status: aiReview.status,
//     });

//     listing.activeVersionId = versionDoc._id;
//     await listing.save();

//     const safeVersion = await MarketplaceProjectVersion.findById(versionDoc._id).lean();

//     return res.status(201).json({
//       success: true,
//       listing,
//       version: safeVersion,
//       warnings: inspection.warnings,
//       aiReview,
//     });
//   } catch (err) {
//     return handleControllerError(err, res, next);
//   }
// }


import crypto from "crypto";
import path from "path";
import yauzl from "yauzl";
import { z } from "zod";
import {
  MarketplaceListing,
  MarketplaceProjectVersion,
} from "../models/index.js";
import {
  evaluateListingWithAi,
  resolvePublishError,
} from "../utils/aiReviewer.js";

const MAX_UNCOMPRESSED_BYTES = 200 * 1024 * 1024; // 200 MB
const MAX_READ_BYTES = 256 * 1024; // 256 KB per inspected file
const MAX_STORED_FILES = 250;
const IGNORED_PATH_SEGMENTS = ["node_modules", ".git", ".next", "dist", "build", ".turbo"];

const SECRET_RULES = [
  { label: "Private Key", regex: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/ },
  { label: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
  { label: "Stripe Secret Key", regex: /\bsk_(live|test)_[0-9a-zA-Z]{16,}\b/ },
  { label: "MongoDB URI with credentials", regex: /mongodb(\+srv)?:\/\/[^:\s]+:[^@\s]+@/i },
];

const CATEGORY_MAP = {
  fullstack: "mern",
  frontend: "websites",
  backend: "other",
  landing: "websites",
};

const publishMetadataSchema = z.object({
  title: z.string().trim().min(3).max(140),
  shortSummary: z.string().trim().min(10).max(280),
  description: z.string().trim().min(10).max(20000),
  readmeMd: z.string().max(50000).optional().default(""),
  setupInstructionsMd: z.string().max(20000).optional().default(""),
  setupCommands: z.array(z.string().trim().min(1)).max(20).optional().default([]),
  builtWith: z.array(z.string().trim().min(1)).max(25).optional().default([]),
  category: z.enum([
    "websites",
    "saas",
    "dashboards",
    "ecommerce",
    "mern",
    "nextjs",
    "other",
  ]),
  techStack: z.array(z.string().trim().min(1)).max(25).optional().default([]),
  features: z.array(z.string().trim().min(1)).max(50).optional().default([]),
  requirements: z.array(z.string().trim().min(1)).max(30).optional().default([]),
  pricingType: z.enum(["free", "paid"]).optional().default("free"),
  priceAmount: z.coerce.number().min(0).optional().default(0),
  currency: z.string().trim().min(1).max(10).optional().default("USD"),
  licenceType: z
    .enum(["standard", "extended", "commercial", "personal"])
    .optional()
    .default("standard"),
  demoUrl: z.string().trim().url().optional().or(z.literal("")).default(""),
  thumbnailUrl: z.string().trim().optional().default(""),
  screenshots: z
    .array(
      z.object({
        url: z.string().trim().min(1),
        caption: z.string().trim().max(160).optional().default(""),
        order: z.coerce.number().int().min(0).optional().default(0),
      })
    )
    .max(15)
    .optional()
    .default([]),
  version: z.string().trim().min(1).max(32).optional().default("1.0.0"),
  changelog: z.string().trim().max(5000).optional().default(""),
  submitForApproval: z.boolean().optional().default(true),
});

function buildDefaultSetupCommands({ detectedFramework, techStack, packageJson }) {
  const scripts = packageJson?.scripts || {};
  const commands = ["npm ci"];

  if (scripts.dev) {
    commands.push("npm run dev");
  }
  if (scripts.build) {
    commands.push("npm run build");
  }
  if (scripts.start) {
    commands.push("npm start");
  } else if (!scripts.dev && (detectedFramework === "Next.js" || techStack.includes("React"))) {
    commands.push("npm run dev");
  }
  if (scripts.test) {
    commands.push("npm test");
  }

  return Array.from(new Set(commands));
}

function buildModerationPayload(aiReview, inspection) {
  const suggestions = Array.isArray(aiReview?.suggestions) ? aiReview.suggestions : [];
  const suggestionText = suggestions.length
    ? ` Suggestions: ${suggestions.join("; ")}`
    : "";

  const accuracyScore = Number(aiReview?.accuracyScore ?? 0);
  const reviewScore = Number.isFinite(accuracyScore)
    ? Math.max(0, Math.min(100, Math.round(accuracyScore)))
    : 0;

  return {
    reviewedBy: null,
    reviewedAt: new Date(),
    feedback: `${aiReview?.feedback || ""}${suggestionText}`.trim(),
    fullReport: `${aiReview?.feedback || ""}${suggestionText}`.trim(),
    reviewScore,
    studioPermissionGranted: false,
    studioAccessStatus: "pending",
    archiveSummary: {
      fileCount: inspection?.fileCount ?? 0,
      files: inspection?.files ?? [],
      flaggedFiles: inspection?.flaggedFiles ?? [],
      detectedFramework: inspection?.detectedFramework || "Web Project",
    },
    aiReview: {
      accuracyScore: reviewScore,
      correctionRate: aiReview?.correctionRate ?? 0,
      studioPermissionRecommendation:
        aiReview?.studioPermissionRecommendation || "changes_recommended",
      suggestions,
      reasons: Array.isArray(aiReview?.reasons) ? aiReview.reasons : [],
      model: aiReview?.model || "",
    },
  };
}

async function handleControllerError(err, res, next) {
  const resolution = await resolvePublishError({
    stage: "controller",
    err,
  });

  console.error("[Marketplace Publish Error]:", err);
  console.error("[Marketplace AI Error Resolution]:", resolution.fixes);

  if (typeof next === "function") {
    err.aiResolution = resolution;
    return next(err);
  }

  const status = err?.statusCode || err?.status || 500;
  return res.status(status).json({
    success: false,
    error: {
      code: err?.code || "INTERNAL_ERROR",
      message: err?.message || "Internal server error",
      resolution,
    },
  });
}

function parseStringList(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fallback to comma-separated string
    }
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function normalizePublishMetadata(rawMeta) {
  const meta = rawMeta && typeof rawMeta === "object" ? rawMeta : {};
  const parsedTags = parseStringList(meta.tags);
  const parsedTechStack = parseStringList(meta.techStack);
  const parsedBuiltWith = parseStringList(meta.builtWith);
  const parsedSetupCommands = parseStringList(meta.setupCommands);
  const rawCategory = typeof meta.category === "string" ? meta.category.trim() : "";

  return {
    ...meta,
    category: CATEGORY_MAP[rawCategory] || rawCategory || "other",
    priceAmount:
      meta.priceAmount !== undefined && meta.priceAmount !== ""
        ? meta.priceAmount
        : meta.price ?? 0,
    techStack: parsedTechStack.length > 0 ? parsedTechStack : parsedTags,
    builtWith: parsedBuiltWith,
    setupCommands: parsedSetupCommands,
  };
}

function resolveUserId(user) {
  if (!user) return null;
  return user.id || user.userId || user._id || user.sub || null;
}

function buildSlug(title) {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60);
  return `${base || "project"}-${crypto.randomBytes(3).toString("hex")}`;
}

function normalizeArchiveEntryPath(rawName) {
  if (!rawName || typeof rawName !== "string") return null;
  if (rawName.startsWith("/") || rawName.startsWith("\\") || /^[a-zA-Z]:/.test(rawName)) {
    return null;
  }
  const posixPath = rawName.replace(/\\/g, "/");
  const normalized = path.posix.normalize(posixPath);
  if (
    normalized === "." ||
    normalized.startsWith("..") ||
    normalized.includes("/../")
  ) {
    return null;
  }
  return normalized;
}

function isSymlinkEntry(entry) {
  const unixMode = (entry.externalFileAttributes >>> 16) & 0o170000;
  return unixMode === 0o120000;
}

function inspectZipArchive(buffer) {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(buffer, { lazyEntries: true }, (err, zipfile) => {
      if (err) {
        return reject(
          Object.assign(new Error("Invalid or corrupted ZIP archive"), { statusCode: 400 })
        );
      }

      let uncompressedTotal = 0;
      const fileList = [];
      const flaggedFiles = new Set();
      const warnings = [];
      let packageJson = null;
      let readmeExcerpt = "";

      zipfile.readEntry();

      zipfile.on("entry", (entry) => {
        if (isSymlinkEntry(entry)) {
          zipfile.close();
          return reject(
            Object.assign(new Error("Symbolic links are not allowed in project archives"), {
              statusCode: 400,
            })
          );
        }

        const safePath = normalizeArchiveEntryPath(entry.fileName);
        if (!safePath) {
          zipfile.close();
          return reject(
            Object.assign(
              new Error(`Unsafe archive path rejected: ${entry.fileName}`),
              { statusCode: 400 }
            )
          );
        }

        if (/\/$/.test(entry.fileName)) {
          zipfile.readEntry();
          return;
        }

        const segments = safePath.split("/");
        if (segments.some((seg) => IGNORED_PATH_SEGMENTS.includes(seg))) {
          warnings.push(`Skipped dependency/build directory entry: ${safePath}`);
          zipfile.readEntry();
          return;
        }

        uncompressedTotal += Number(entry.uncompressedSize) || 0;
        if (uncompressedTotal > MAX_UNCOMPRESSED_BYTES) {
          zipfile.close();
          return reject(
            Object.assign(new Error("Uncompressed archive size exceeds limit"), {
              statusCode: 413,
            })
          );
        }

        fileList.push(safePath);

        const baseName = path.posix.basename(safePath);
        if (/^\.env(\..+)?$/i.test(baseName) && !/\.example$/i.test(baseName)) {
          flaggedFiles.add(safePath);
          warnings.push(`Environment file detected in archive: ${safePath}`);
        }

        const shouldRead =
          safePath === "package.json" ||
          safePath.endsWith("/package.json") ||
          /^readme\.md$/i.test(baseName) ||
          (Number(entry.uncompressedSize) || 0) <= MAX_READ_BYTES;

        if (!shouldRead) {
          zipfile.readEntry();
          return;
        }

        zipfile.openReadStream(entry, (streamErr, stream) => {
          if (streamErr) {
            zipfile.close();
            return reject(streamErr);
          }

          const chunks = [];
          let readSoFar = 0;

          stream.on("data", (chunk) => {
            if (readSoFar + chunk.length <= MAX_READ_BYTES) {
              chunks.push(chunk);
              readSoFar += chunk.length;
            }
          });

          stream.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");

            for (const rule of SECRET_RULES) {
              if (rule.regex.test(text)) {
                flaggedFiles.add(safePath);
                warnings.push(`Potential ${rule.label} detected in ${safePath}`);
              }
            }

            if (baseName === "package.json" && !packageJson) {
              try {
                packageJson = JSON.parse(text);
              } catch {
                flaggedFiles.add(safePath);
                warnings.push(`Invalid JSON in ${safePath}`);
              }
            } else if (/^readme\.md$/i.test(baseName) && !readmeExcerpt) {
              readmeExcerpt = text.slice(0, 4000);
            }

            zipfile.readEntry();
          });

          stream.on("error", (readErr) => {
            zipfile.close();
            reject(readErr);
          });
        });
      });

      zipfile.on("end", () => {
        const detected = detectFramework(fileList, packageJson);
        resolve({
          fileCount: fileList.length,
          files: fileList.slice(0, MAX_STORED_FILES),
          sampleFiles: fileList.slice(0, 100),
          flaggedFiles: Array.from(flaggedFiles),
          packageJson,
          readmeExcerpt,
          warnings,
          ...detected,
        });
      });

      zipfile.on("error", (zipErr) => reject(zipErr));
    });
  });
}

function detectFramework(files, pkg) {
  const deps = {
    ...(pkg?.dependencies || {}),
    ...(pkg?.devDependencies || {}),
  };
  const stack = new Set();

  if (deps.react || deps["react-dom"]) stack.add("React");
  if (deps.next) stack.add("Next.js");
  if (deps.vite) stack.add("Vite");
  if (deps.tailwindcss) stack.add("Tailwind CSS");
  if (deps.typescript) stack.add("TypeScript");
  if (deps.express) stack.add("Express");
  if (deps.mongoose || deps.mongodb) stack.add("MongoDB");

  const hasReact = Boolean(deps.react || deps["react-dom"]);
  const hasExpress = Boolean(deps.express);
  const hasMongo = Boolean(deps.mongoose || deps.mongodb);
  const hasHtml = files.some((f) => f.toLowerCase().endsWith(".html"));

  let detectedFramework = "Web Project";
  let suggestedCategory = "websites";

  if (deps.next) {
    detectedFramework = "Next.js";
    suggestedCategory = "saas";
  } else if (hasReact && hasExpress && hasMongo) {
    detectedFramework = "MERN Stack";
    suggestedCategory = "mern";
  } else if (hasReact) {
    detectedFramework = deps.vite ? "React + Vite" : "React";
    suggestedCategory = "dashboards";
  } else if (hasExpress) {
    detectedFramework = "Node.js / Express";
    suggestedCategory = "other";
  } else if (hasHtml) {
    detectedFramework = "HTML/CSS/JS";
    stack.add("HTML5");
    stack.add("CSS3");
    stack.add("JavaScript");
    suggestedCategory = "websites";
  }

  return {
    detectedFramework,
    suggestedCategory,
    techStack: Array.from(stack),
  };
}

async function generateAiDraft(inspection) {
  const aiUrl = process.env.AGENT_AI_SERVICE_URL;
  if (!aiUrl || typeof fetch !== "function") {
    return null;
  }

  const prompt = [
    "You are helping a developer publish a software project to a developer marketplace.",
    "Based on the inspected files and detected stack below, return ONLY a JSON object with keys:",
    '"title", "shortSummary", "description", "techStack" (string[]), "features" (string[]), "readmeMd".',
    `Framework: ${inspection.detectedFramework}`,
    `Detected stack: ${inspection.techStack.join(", ") || "None"}`,
    `Sample files: ${inspection.sampleFiles.join(", ")}`,
    inspection.packageJson?.name ? `Package name: ${inspection.packageJson.name}` : "",
    inspection.packageJson?.description ? `Package description: ${inspection.packageJson.description}` : "",
    inspection.readmeExcerpt ? `Existing README excerpt:\n${inspection.readmeExcerpt}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const response = await fetch(`${aiUrl.replace(/\/$/, "")}/generate-metadata`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prompt }),
  });

  if (!response.ok) {
    return null;
  }

  const data = await response.json();
  const candidate = data?.data || data?.suggestion || data;
  if (typeof candidate === "string") {
    const cleaned = candidate.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();
    return JSON.parse(cleaned);
  }
  return candidate && typeof candidate === "object" ? candidate : null;
}

async function importFromGithubHook({ repoUrl, branch }) {
  if (!process.env.GITHUB_IMPORTER_URL || typeof fetch !== "function") {
    throw Object.assign(
      new Error("GitHub repository import is not configured yet. Please upload a ZIP archive."),
      { statusCode: 501, code: "GITHUB_IMPORT_NOT_CONFIGURED" }
    );
  }

  const res = await fetch(`${process.env.GITHUB_IMPORTER_URL.replace(/\/$/, "")}/archive`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ repoUrl, branch: branch || "main" }),
  });

  if (!res.ok) {
    throw Object.assign(new Error("Failed to fetch archive from GitHub importer"), {
      statusCode: 502,
    });
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function exportStudioProjectBundle({ studioProjectId, userId, cookieHeader }) {
  const projectUrl = process.env.PROJECT_SERVICE_URL;
  if (!projectUrl || typeof fetch !== "function") {
    throw Object.assign(new Error("PROJECT_SERVICE_URL is not configured"), {
      statusCode: 503,
    });
  }

  const res = await fetch(
    `${projectUrl.replace(/\/$/, "")}/api/projects/${encodeURIComponent(studioProjectId)}/export-bundle`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        "x-user-id": String(userId),
      },
      body: JSON.stringify({ userId }),
    }
  );

  if (!res.ok) {
    const status = res.status === 404 || res.status === 403 ? res.status : 502;
    throw Object.assign(
      new Error("Unable to export VibeSite Studio project for marketplace publishing"),
      { statusCode: status }
    );
  }

  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function storePrivateBundle({ sellerId, listingSlug, version, buffer }) {
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");
  const safeVersion = version.replace(/[^a-zA-Z0-9._-]/g, "_");
  const bundleKey = `private-bundles/${sellerId}/${listingSlug}/v${safeVersion}-${Date.now()}.zip`;

  if (typeof globalThis.marketplaceStorage?.uploadPrivateBundle === "function") {
    await globalThis.marketplaceStorage.uploadPrivateBundle({
      key: bundleKey,
      buffer,
      sha256,
    });
  }

  return {
    sourceBundleKey: bundleKey,
    fileSizeBytes: buffer.length,
    sha256,
  };
}

function buildListingDocument({
  userId,
  user,
  publishMethod,
  sourceStudioProjectId,
  githubSource,
  parsedData,
  inspection,
  effectiveTechStack,
  aiReview,
  slug,
}) {
  const effectiveBuiltWith = parsedData.builtWith.length
    ? parsedData.builtWith
    : Array.from(
        new Set([
          publishMethod === "studio_project" ? "VibeSite Studio" : null,
          inspection.detectedFramework,
        ].filter(Boolean))
      );

  const effectiveSetupCommands = parsedData.setupCommands.length
    ? parsedData.setupCommands
    : buildDefaultSetupCommands({
        detectedFramework: inspection.detectedFramework,
        techStack: effectiveTechStack,
        packageJson: inspection.packageJson,
      });

  return {
    sellerId: userId,
    sellerName: user?.name || user?.username || user?.email || "",
    publishMethod,
    sourceStudioProjectId: sourceStudioProjectId || undefined,
    githubSource,
    title: parsedData.title,
    slug,
    shortSummary: parsedData.shortSummary,
    description: parsedData.description,
    readmeMd: parsedData.readmeMd,
    setupInstructionsMd: parsedData.setupInstructionsMd,
    setupCommands: effectiveSetupCommands,
    category: parsedData.category,
    detectedFramework: inspection.detectedFramework,
    techStack: effectiveTechStack,
    builtWith: effectiveBuiltWith,
    features: parsedData.features,
    requirements: parsedData.requirements,
    pricingType: parsedData.pricingType,
    priceAmount: parsedData.pricingType === "free" ? 0 : parsedData.priceAmount,
    currency: parsedData.currency,
    licenceType: parsedData.licenceType,
    demoUrl: parsedData.demoUrl,
    thumbnailUrl: parsedData.thumbnailUrl,
    screenshots: parsedData.screenshots,
    studioPermissionGranted: false,
    studioAccessStatus: "pending",
    status: aiReview.status,
    moderation: buildModerationPayload(aiReview, inspection),
  };
}

// METHOD 1: Publish directly from an existing VibeSite Studio project
export async function publishFromStudio(req, res, next) {
  try {
    const userId = resolveUserId(req.user);
    const { studioProjectId, ...restBody } = req.body || {};

    if (!studioProjectId) {
      return res.status(400).json({
        success: false,
        error: { code: "MISSING_PROJECT_ID", message: "studioProjectId is required" },
      });
    }

    const parsed = publishMetadataSchema.safeParse(normalizePublishMetadata(restBody));
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const resolution = await resolvePublishError({
        stage: "validation",
        err: { code: "VALIDATION_ERROR", message: "Invalid listing details" },
        context: { fieldErrors: flattened.fieldErrors },
      });
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid listing details",
          details: flattened,
          resolution,
        },
      });
    }

    const bundleBuffer = await exportStudioProjectBundle({
      studioProjectId,
      userId,
      cookieHeader: req.header("cookie") || "",
    });

    if (!bundleBuffer || bundleBuffer.length === 0) {
      return res.status(400).json({
        success: false,
        error: { code: "EMPTY_BUNDLE", message: "Exported project archive is empty" },
      });
    }

    const inspection = await inspectZipArchive(bundleBuffer);
    const effectiveTechStack = parsed.data.techStack.length
      ? parsed.data.techStack
      : inspection.techStack;

    const aiReview = await evaluateListingWithAi({
      inspection,
      metadata: { ...parsed.data, techStack: effectiveTechStack },
      submitForApproval: parsed.data.submitForApproval,
    });

    const slug = buildSlug(parsed.data.title);
    const stored = await storePrivateBundle({
      sellerId: userId,
      listingSlug: slug,
      version: parsed.data.version,
      buffer: bundleBuffer,
    });

    const listing = await MarketplaceListing.create(
      buildListingDocument({
        userId,
        user: req.user,
        publishMethod: "studio_project",
        sourceStudioProjectId: studioProjectId,
        parsedData: parsed.data,
        inspection,
        effectiveTechStack,
        aiReview,
        slug,
      })
    );

    const versionDoc = await MarketplaceProjectVersion.create({
      listingId: listing._id,
      sellerId: userId,
      version: parsed.data.version,
      changelog: parsed.data.changelog || "Published from VibeSite Studio",
      sourceBundleKey: stored.sourceBundleKey,
      fileSizeBytes: stored.fileSizeBytes,
      sha256: stored.sha256,
      detectedFramework: inspection.detectedFramework,
      detectedStack: listing.techStack,
      archiveManifest: {
        fileCount: inspection.fileCount,
        files: inspection.files,
        flaggedFiles: inspection.flaggedFiles,
      },
      securityScan: {
        passed: !inspection.warnings.some((w) => w.startsWith("Potential ")),
        warnings: inspection.warnings,
        scannedAt: new Date(),
      },
      status: aiReview.status,
    });

    listing.activeVersionId = versionDoc._id;
    await listing.save();

    const safeVersion = await MarketplaceProjectVersion.findById(versionDoc._id).lean();

    return res.status(201).json({
      success: true,
      listing,
      version: safeVersion,
      inspection: {
        fileCount: inspection.fileCount,
        files: inspection.files,
        flaggedFiles: inspection.flaggedFiles,
        detectedFramework: inspection.detectedFramework,
        techStack: listing.techStack,
      },
      warnings: inspection.warnings,
      aiReview,
    });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// METHOD 2A: Inspect uploaded ZIP + generate AI metadata preview (no code execution)
export async function inspectLocalArchive(req, res, next) {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        error: { code: "ARCHIVE_REQUIRED", message: "Please upload a project .zip file" },
      });
    }

    const inspection = await inspectZipArchive(req.file.buffer);
    let aiSuggestion = null;

    try {
      aiSuggestion = await generateAiDraft(inspection);
    } catch {
      aiSuggestion = null;
    }

    return res.json({
      success: true,
      inspection: {
        fileCount: inspection.fileCount,
        files: inspection.files,
        flaggedFiles: inspection.flaggedFiles,
        detectedFramework: inspection.detectedFramework,
        suggestedCategory: inspection.suggestedCategory,
        techStack: inspection.techStack,
        warnings: inspection.warnings,
      },
      aiSuggestion,
    });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}

// METHOD 2B: Publish from local ZIP archive (or GitHub importer hook)
export async function publishFromLocal(req, res, next) {
  try {
    const userId = resolveUserId(req.user);
    let rawMeta = req.body?.metadata ?? req.body;
    if (typeof rawMeta === "string") {
      rawMeta = JSON.parse(rawMeta);
    }

    const parsed = publishMetadataSchema.safeParse(normalizePublishMetadata(rawMeta));
    if (!parsed.success) {
      const flattened = parsed.error.flatten();
      const resolution = await resolvePublishError({
        stage: "validation",
        err: { code: "VALIDATION_ERROR", message: "Invalid listing details" },
        context: { fieldErrors: flattened.fieldErrors },
      });
      return res.status(400).json({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid listing details",
          details: flattened,
          resolution,
        },
      });
    }

    let bundleBuffer = req.file?.buffer || null;
    let publishMethod = "local_upload";
    let githubSource = undefined;

    if (!bundleBuffer && rawMeta?.githubRepoUrl) {
      publishMethod = "github_import";
      githubSource = {
        repoUrl: String(rawMeta.githubRepoUrl).trim(),
        branch: String(rawMeta.githubBranch || "main").trim(),
        commitSha: "",
      };
      bundleBuffer = await importFromGithubHook(githubSource);
    }

    if (!bundleBuffer || bundleBuffer.length === 0) {
      return res.status(400).json({
        success: false,
        error: {
          code: "ARCHIVE_REQUIRED",
          message: "A valid .zip archive is required to publish",
        },
      });
    }

    const inspection = await inspectZipArchive(bundleBuffer);
    const effectiveTechStack = parsed.data.techStack.length
      ? parsed.data.techStack
      : inspection.techStack;

    const aiReview = await evaluateListingWithAi({
      inspection,
      metadata: { ...parsed.data, techStack: effectiveTechStack },
      submitForApproval: parsed.data.submitForApproval,
    });

    const slug = buildSlug(parsed.data.title);
    const stored = await storePrivateBundle({
      sellerId: userId,
      listingSlug: slug,
      version: parsed.data.version,
      buffer: bundleBuffer,
    });

    const listing = await MarketplaceListing.create(
      buildListingDocument({
        userId,
        user: req.user,
        publishMethod,
        githubSource,
        parsedData: parsed.data,
        inspection,
        effectiveTechStack,
        aiReview,
        slug,
      })
    );

    const versionDoc = await MarketplaceProjectVersion.create({
      listingId: listing._id,
      sellerId: userId,
      version: parsed.data.version,
      changelog: parsed.data.changelog || "Initial version upload",
      sourceBundleKey: stored.sourceBundleKey,
      fileSizeBytes: stored.fileSizeBytes,
      sha256: stored.sha256,
      detectedFramework: inspection.detectedFramework,
      detectedStack: listing.techStack,
      archiveManifest: {
        fileCount: inspection.fileCount,
        files: inspection.files,
        flaggedFiles: inspection.flaggedFiles,
      },
      securityScan: {
        passed: !inspection.warnings.some((w) => w.startsWith("Potential ")),
        warnings: inspection.warnings,
        scannedAt: new Date(),
      },
      status: aiReview.status,
    });

    listing.activeVersionId = versionDoc._id;
    await listing.save();

    const safeVersion = await MarketplaceProjectVersion.findById(versionDoc._id).lean();

    return res.status(201).json({
      success: true,
      listing,
      version: safeVersion,
      inspection: {
        fileCount: inspection.fileCount,
        files: inspection.files,
        flaggedFiles: inspection.flaggedFiles,
        detectedFramework: inspection.detectedFramework,
        techStack: listing.techStack,
      },
      warnings: inspection.warnings,
      aiReview,
    });
  } catch (err) {
    return handleControllerError(err, res, next);
  }
}
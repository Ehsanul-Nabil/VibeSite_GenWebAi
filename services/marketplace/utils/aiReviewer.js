// import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

// const LLM_TIMEOUT_MS = 8000;
// const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning:free";
// const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

// function fetchWithTimeout(url, options = {}, timeoutMs = LLM_TIMEOUT_MS) {
//   if (typeof fetch !== "function" || typeof AbortController === "undefined") {
//     return Promise.reject(new Error("Fetch or AbortController unavailable"));
//   }
//   const controller = new AbortController();
//   const timer = setTimeout(() => controller.abort(), timeoutMs);
//   return fetch(url, { ...options, signal: controller.signal }).finally(() =>
//     clearTimeout(timer)
//   );
// }

// function extractJsonObject(rawText) {
//   if (!rawText || typeof rawText !== "string") return null;
//   const cleaned = rawText
//     .replace(/<think>[\s\S]*?<\/think>/gi, "")
//     .replace(/^```(?:json)?\s*/i, "")
//     .replace(/```$/i, "")
//     .trim();

//   try {
//     return JSON.parse(cleaned);
//   } catch {
//     const start = cleaned.indexOf("{");
//     const end = cleaned.lastIndexOf("}");
//     if (start !== -1 && end !== -1 && end > start) {
//       try {
//         return JSON.parse(cleaned.slice(start, end + 1));
//       } catch {
//         return null;
//       }
//     }
//     return null;
//   }
// }

// function clampScore(value, fallback) {
//   const num = Number(value);
//   if (Number.isNaN(num)) return fallback;
//   return Math.max(0, Math.min(100, Math.round(num)));
// }

// async function callNemotronReview({
//   inspection,
//   metadata,
//   hardBlockers,
//   suggestions,
//   baseAccuracyScore,
//   baseCorrectionRate,
// }) {
//   const apiKey = process.env.OPENROUTER_API_KEY || process.env.NEMOTRON_API_KEY;
//   if (!apiKey) {
//     return null;
//   }

//   const baseUrl = (
//     process.env.NEMOTRON_BASE_URL ||
//     process.env.OPENAI_BASE_URL ||
//     DEFAULT_BASE_URL
//   ).replace(/\/$/, "");
//   const model = process.env.NEMOTRON_MODEL || DEFAULT_MODEL;

//   const systemPrompt = [
//     "You are an AI Project Reviewer assistant helping both a seller and a marketplace admin.",
//     "Evaluate the project archive inspection and listing metadata.",
//     "Respond ONLY with a valid JSON object (no markdown fences) containing:",
//     '{ "accuracyScore": number (0-100), "correctionRate": number (0-100), "studioPermissionRecommendation": "grant_recommended" | "changes_recommended", "reasons": string[], "suggestions": string[], "summary": string }',
//     "Do NOT grant final studio permission yourself—an admin makes the final decision.",
//     "Give clear, practical modification suggestions for the seller and concise notes for the admin.",
//   ].join(" ");

//   const userPrompt = JSON.stringify({
//     inspection: {
//       fileCount: inspection.fileCount || 0,
//       flaggedFiles: (inspection.flaggedFiles || []).slice(0, 50),
//       detectedFramework: inspection.detectedFramework || "Web Project",
//       suggestedCategory: inspection.suggestedCategory || "websites",
//       techStack: inspection.techStack || [],
//       warnings: inspection.warnings || [],
//       sampleFiles: (inspection.sampleFiles || []).slice(0, 50),
//       readmeExcerpt: (inspection.readmeExcerpt || "").slice(0, 1500),
//     },
//     metadata: {
//       title: metadata.title || "",
//       shortSummary: metadata.shortSummary || "",
//       description: (metadata.description || "").slice(0, 2000),
//       category: metadata.category || "",
//       pricingType: metadata.pricingType || "free",
//       priceAmount: metadata.priceAmount || 0,
//       techStack: metadata.techStack || [],
//     },
//     heuristicMetrics: {
//       accuracyScore: baseAccuracyScore,
//       correctionRate: baseCorrectionRate,
//     },
//     preCheckBlockers: hardBlockers,
//     preCheckSuggestions: suggestions,
//   });

//   const res = await fetchWithTimeout(`${baseUrl}/chat/completions`, {
//     method: "POST",
//     headers: {
//       "Content-Type": "application/json",
//       Authorization: `Bearer ${apiKey}`,
//     },
//     body: JSON.stringify({
//       model,
//       temperature: 0.2,
//       messages: [
//         { role: "system", content: systemPrompt },
//         { role: "user", content: userPrompt },
//       ],
//     }),
//   });

//   if (!res.ok) {
//     return null;
//   }

//   const data = await res.json();
//   const content = data?.choices?.[0]?.message?.content || "";
//   return extractJsonObject(content);
// }

// const ReviewState = Annotation.Root({
//   inspection: Annotation(),
//   metadata: Annotation(),
//   submitForApproval: Annotation(),
//   hardBlockers: Annotation(),
//   suggestions: Annotation(),
//   baseAccuracyScore: Annotation(),
//   baseCorrectionRate: Annotation(),
//   llmResult: Annotation(),
//   accuracyScore: Annotation(),
//   correctionRate: Annotation(),
//   studioPermissionRecommendation: Annotation(),
//   status: Annotation(),
//   reasons: Annotation(),
//   feedback: Annotation(),
// });

// function inspectAndGuardNode(state) {
//   const inspection = state.inspection || {};
//   const metadata = state.metadata || {};
//   const warnings = Array.isArray(inspection.warnings) ? inspection.warnings : [];
//   const flaggedFiles = Array.isArray(inspection.flaggedFiles)
//     ? inspection.flaggedFiles
//     : [];
//   const fileCount = Number(inspection.fileCount) || 0;
//   const techStack = Array.isArray(metadata.techStack) ? metadata.techStack : [];

//   const hardBlockers = [];
//   const suggestions = [];
//   let penalty = 0;

//   const hasSecret =
//     warnings.some((w) => String(w).startsWith("Potential ")) ||
//     flaggedFiles.length > 0;
//   const hasEnv =
//     warnings.some((w) =>
//       String(w).toLowerCase().includes("environment file detected")
//     ) ||
//     flaggedFiles.some((f) => /(^|\/)\.env(\..+)?$/i.test(String(f)));

//   if (hasSecret) {
//     hardBlockers.push(
//       flaggedFiles.length > 0
//         ? `Flagged files detected in archive: ${flaggedFiles.join(", ")}.`
//         : "Potential secret or credential detected in project archive."
//     );
//     suggestions.push(
//       "Remove secret keys/tokens from files and move them to environment variables."
//     );
//     penalty += 35;
//   }
//   if (hasEnv) {
//     hardBlockers.push("Non-example .env file found in project archive.");
//     suggestions.push(
//       "Remove .env from the ZIP bundle and include a .env.example file instead."
//     );
//     penalty += 20;
//   }
//   if (fileCount === 0) {
//     hardBlockers.push(
//       "Archive contains zero project files after filtering build/dependency folders."
//     );
//     suggestions.push("Include your project source files inside the ZIP archive.");
//     penalty += 40;
//   }
//   if ((metadata.shortSummary || "").trim().length < 20) {
//     suggestions.push(
//       "Expand Short Summary to at least 20 characters for clearer catalog cards."
//     );
//     penalty += 10;
//   }
//   if ((metadata.description || "").trim().length < 30) {
//     suggestions.push(
//       "Expand Description to at least 30 characters with setup and feature details."
//     );
//     penalty += 15;
//   }
//   if (techStack.length === 0) {
//     suggestions.push(
//       "Add tags or tech stack items (e.g., React, Express, MongoDB) for searchability."
//     );
//     penalty += 10;
//   }

//   const baseAccuracyScore = clampScore(100 - penalty, 50);
//   const baseCorrectionRate = clampScore(100 - baseAccuracyScore, 50);

//   return {
//     hardBlockers,
//     suggestions,
//     baseAccuracyScore,
//     baseCorrectionRate,
//   };
// }

// async function nemotronAgentReviewNode(state) {
//   try {
//     const llmResult = await callNemotronReview({
//       inspection: state.inspection || {},
//       metadata: state.metadata || {},
//       hardBlockers: state.hardBlockers || [],
//       suggestions: state.suggestions || [],
//       baseAccuracyScore: state.baseAccuracyScore,
//       baseCorrectionRate: state.baseCorrectionRate,
//     });
//     return { llmResult };
//   } catch {
//     return { llmResult: null };
//   }
// }

// function finalizePermissionNode(state) {
//   const submitForApproval = state.submitForApproval !== false;
//   const hardBlockers = state.hardBlockers || [];
//   const baseSuggestions = state.suggestions || [];
//   const llm = state.llmResult;

//   const llmReasons = Array.isArray(llm?.reasons) ? llm.reasons.map(String) : [];
//   const llmSuggestions = Array.isArray(llm?.suggestions)
//     ? llm.suggestions.map(String)
//     : [];

//   const suggestions = Array.from(new Set([...baseSuggestions, ...llmSuggestions]));
//   const reasons = Array.from(new Set([...hardBlockers, ...llmReasons]));

//   const accuracyScore = clampScore(
//     llm?.accuracyScore ?? llm?.accuracy,
//     state.baseAccuracyScore ?? 75
//   );
//   const correctionRate = clampScore(
//     llm?.correctionRate ??
//       (llm?.accuracyScore !== undefined ? 100 - accuracyScore : undefined),
//     100 - accuracyScore
//   );

//   const hasIssues =
//     hardBlockers.length > 0 || suggestions.length > 0 || correctionRate >= 35;
//   const studioPermissionRecommendation =
//     llm?.studioPermissionRecommendation === "grant_recommended" &&
//     hardBlockers.length === 0
//       ? "grant_recommended"
//       : llm?.studioPermissionRecommendation === "changes_recommended"
//       ? "changes_recommended"
//       : hasIssues
//       ? "changes_recommended"
//       : "grant_recommended";

//   // Seller submission enters pending_approval so an admin reviews and grants VibeSite Studio permission
//   const status = submitForApproval ? "pending_approval" : "draft";

//   const feedback =
//     llm?.summary ||
//     `AI Accuracy: ${accuracyScore}% | Correction Rate: ${correctionRate}% — ${
//       studioPermissionRecommendation === "grant_recommended"
//         ? "Ready for admin review to grant VibeSite Studio permission."
//         : "Modifications suggested before/during admin review."
//     }`;

//   return {
//     accuracyScore,
//     correctionRate,
//     studioPermissionRecommendation,
//     status,
//     reasons,
//     suggestions,
//     feedback,
//   };
// }

// const reviewGraph = new StateGraph(ReviewState)
//   .addNode("inspectAndGuard", inspectAndGuardNode)
//   .addNode("nemotronAgentReview", nemotronAgentReviewNode)
//   .addNode("finalizePermission", finalizePermissionNode)
//   .addEdge(START, "inspectAndGuard")
//   .addEdge("inspectAndGuard", "nemotronAgentReview")
//   .addEdge("nemotronAgentReview", "finalizePermission")
//   .addEdge("finalizePermission", END)
//   .compile();

// export async function evaluateListingWithAi({
//   inspection = {},
//   metadata = {},
//   submitForApproval = true,
// }) {
//   const finalState = await reviewGraph.invoke({
//     inspection,
//     metadata,
//     submitForApproval,
//     hardBlockers: [],
//     suggestions: [],
//     baseAccuracyScore: 80,
//     baseCorrectionRate: 20,
//     llmResult: null,
//     accuracyScore: 80,
//     correctionRate: 20,
//     studioPermissionRecommendation: "changes_recommended",
//     status: submitForApproval ? "pending_approval" : "draft",
//     reasons: [],
//     feedback: "",
//   });

//   return {
//     accuracyScore: finalState.accuracyScore,
//     correctionRate: finalState.correctionRate,
//     studioPermissionRecommendation: finalState.studioPermissionRecommendation,
//     status: finalState.status,
//     model: process.env.NEMOTRON_MODEL || DEFAULT_MODEL,
//     reasons: finalState.reasons,
//     fixes: finalState.suggestions,
//     suggestions: finalState.suggestions,
//     feedback: finalState.feedback,
//   };
// }

// export async function resolvePublishError({
//   stage = "publish",
//   err = {},
//   context = {},
// }) {
//   const message = String(err?.message || "Unexpected error");
//   const fixes = [];

//   if (stage === "validation" && context?.fieldErrors) {
//     for (const [field, msgs] of Object.entries(context.fieldErrors)) {
//       const text = Array.isArray(msgs) ? msgs.join(", ") : String(msgs);
//       fixes.push(`${field}: ${text}`);
//     }
//   } else if (/zip|archive|symlink|corrupted|uncompressed/i.test(message)) {
//     fixes.push("Export a clean .zip archive without symlinks or traversal paths.");
//     fixes.push("Exclude node_modules, .git, and build folders before uploading.");
//   } else if (/next is not a function/i.test(message)) {
//     fixes.push("Check Mongoose hooks and Express middleware signatures.");
//   } else {
//     fixes.push(
//       "Verify required listing fields, archive format, and environment configuration."
//     );
//   }

//   return {
//     model: process.env.NEMOTRON_MODEL || DEFAULT_MODEL,
//     summary: message,
//     fixes,
//   };
// }



import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

const LLM_TIMEOUT_MS = Number(process.env.AI_REVIEW_TIMEOUT_MS) || 25000;
const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning:free";
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

const VALID_DECISIONS = new Set([
  "Approved",
  "Approved with Recommendations",
  "Requires Corrections",
  "Rejected",
]);

function fetchWithTimeout(url, options = {}, timeoutMs = LLM_TIMEOUT_MS) {
  if (typeof fetch !== "function" || typeof AbortController === "undefined") {
    return Promise.reject(new Error("Fetch or AbortController unavailable"));
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...options, signal: controller.signal }).finally(() =>
    clearTimeout(timer)
  );
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== "string") return null;
  const cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function clampScore(value, fallback) {
  const num = Number(value);
  if (Number.isNaN(num)) return fallback;
  return Math.max(0, Math.min(100, Math.round(num)));
}

function normalizeComplexity(value, fallback = "Medium") {
  const normalized = String(value || "").trim().toLowerCase();
  if (normalized === "low") return "Low";
  if (normalized === "high") return "High";
  if (normalized === "medium") return "Medium";
  return fallback;
}

function normalizeDecision(rawDecision, hardBlockers, suggestions) {
  if (typeof rawDecision === "string") {
    const match = Array.from(VALID_DECISIONS).find(
      (d) => d.toLowerCase() === rawDecision.trim().toLowerCase()
    );
    if (match) return match;
  }
  if (hardBlockers.length > 0) return "Requires Corrections";
  if (suggestions.length > 0) return "Approved with Recommendations";
  return "Approved";
}

function sanitizeSourceSnippet(entry) {
  if (!entry || typeof entry !== "object") return null;
  const path = String(entry.path || entry.file || entry.name || "").trim();
  if (!path) return null;
  const content = String(entry.content || entry.excerpt || entry.code || "")
    .replace(/(sk-[a-zA-Z0-9_-]{10,}|AIza[0-9A-Za-z_-]{20,}|Bearer\s+[A-Za-z0-9._-]+)/gi, "[REDACTED_SECRET]")
    .slice(0, 2500);
  return { path, content };
}

function buildFallbackReport({
  metadata,
  inspection,
  accuracyScore,
  correctionRate,
  studioPermissionRecommendation,
  moderationDecision,
  reasons,
  suggestions,
  hasSourceCode,
}) {
  const title = metadata?.title || "Untitled Project";
  const category = metadata?.category || inspection?.suggestedCategory || "unspecified";
  const pricing =
    metadata?.pricingType === "paid"
      ? `${metadata?.currency || "USD"} ${Number(metadata?.priceAmount || 0)}`
      : "Free";

  const blockersOrRisks =
    reasons.length > 0
      ? reasons.map((r) => `- ${r}`).join("\n")
      : "- No issues flagged during automated inspection.";

  const recList =
    suggestions.length > 0
      ? suggestions.map((s) => `- **Action:** ${s} *(Complexity: Medium)*`).join("\n")
      : "- No immediate improvements required.";

  return [
    `## 1. Executive Summary`,
    `Review for **${title}** (${category}, ${pricing}) completed with an accuracy score of **${accuracyScore}%** and correction rate of **${correctionRate}%**. Moderation status: **${moderationDecision}** (Studio recommendation: **${studioPermissionRecommendation}**).`,
    ``,
    `## 2. Project Overview`,
    `- **Title:** ${title}`,
    `- **Category:** ${category}`,
    `- **Detected Framework:** ${inspection?.detectedFramework || "Unknown"}`,
    `- **Tech Stack:** ${(Array.isArray(metadata?.techStack) && metadata.techStack.length > 0
      ? metadata.techStack
      : inspection?.techStack || ["Not specified"]
    ).join(", ")}`,
    `- **Files Inspected:** ${Number(inspection?.fileCount) || 0}`,
    ``,
    `## 3. Overall Quality Score`,
    `- **Accuracy Score:** ${accuracyScore}/100`,
    `- **Correction Rate:** ${correctionRate}/100`,
    `- **Source Code Included:** ${hasSourceCode ? "Yes (partial/sample files)" : "No (metadata/archive inspection only)"}`,
    ``,
    `## 4. Metadata Review`,
    `- **Summary:** ${(metadata?.shortSummary || "").trim() || "Missing or too brief."}`,
    `- **Description:** ${(metadata?.description || "").trim() || "Missing or too brief."}`,
    ``,
    `## 5. Coding Errors & Technical Issues`,
    hasSourceCode
      ? "Source snippets were evaluated alongside archive checks; inspect flagged items below for specific code or configuration defects."
      : "Source code files were not provided in full; code-level line-by-line review could not be performed. Findings below reflect archive metadata and inspection signals only.",
    blockersOrRisks,
    ``,
    `## 6. Technology Stack & Architecture Review`,
    `- Verify framework versions, build scripts, environment variable requirements, and VibeSite Studio compatibility before publishing.`,
    ``,
    `## 7. Security & Reliability Findings`,
    blockersOrRisks,
    ``,
    `## 8. Performance Analysis`,
    `- Audit bundle size, database/API query efficiency, and component re-renders once full source files are verified.`,
    ``,
    `## 9. Feature Completeness`,
    `- Confirm all advertised features, setup instructions, and error/loading states work end-to-end.`,
    ``,
    `## 10. Documentation Review`,
    `- Ensure README/setup notes cover overview, features, prerequisites, installation steps, environment variables, commands, and licensing.`,
    ``,
    `## 11. Marketplace & Pricing Evaluation`,
    `- Current pricing (${pricing}) should match documented functionality, code quality, and buyer usability.`,
    ``,
    `## 12. Prioritized Recommendations`,
    recList,
    ``,
    `## 13. Required Corrections`,
    blockersOrRisks,
    ``,
    `## 14. Final Moderation Decision`,
    `- **Decision:** ${moderationDecision}`,
  ].join("\n");
}

async function callNemotronReview({
  inspection,
  metadata,
  hardBlockers,
  suggestions,
  baseAccuracyScore,
  baseCorrectionRate,
}) {
  const apiKey = process.env.OPENROUTER_API_KEY || process.env.NEMOTRON_API_KEY;
  if (!apiKey) {
    return null;
  }

  const baseUrl = (
    process.env.NEMOTRON_BASE_URL ||
    process.env.OPENAI_BASE_URL ||
    DEFAULT_BASE_URL
  ).replace(/\/$/, "");
  const model = process.env.NEMOTRON_MODEL || DEFAULT_MODEL;
  const maxTokens = Number(process.env.AI_REVIEW_MAX_TOKENS) || 3500;

  const rawCodeFiles = Array.isArray(inspection.codeSamples)
    ? inspection.codeSamples
    : Array.isArray(inspection.sourceFiles)
    ? inspection.sourceFiles
    : [];

  const codeSamples = rawCodeFiles
    .map(sanitizeSourceSnippet)
    .filter(Boolean)
    .slice(0, 12);

  const systemPrompt = [
    "You are a Senior Software Engineer, Technical Architect, Code Reviewer, and VibeSite Studio Marketplace Moderator.",
    "Perform a deep, thorough, evidence-based technical and marketplace review of the submitted project.",
    "Evaluate all 8 areas: (1) Project Metadata, (2) Code Quality & Programming Errors (with file/line when available, error type, root cause, impact, fix, and corrected code snippet when appropriate), (3) Technology Stack & Technical Architecture (including trade-offs of recommended alternatives), (4) Security & Reliability (with severity and remediation), (5) Performance & Optimization (with trade-offs and when optimization is needed), (6) Feature Completeness & UX, (7) Documentation & Developer Experience, and (8) Marketplace Readiness & Pricing.",
    "Rules: Never give shallow or generic feedback. Never invent errors, vulnerabilities, missing features, test runs, or market prices. Clearly separate confirmed issues from potential risks. Explicitly note if source code or test results are unavailable. Redact any secrets/credentials. Do not grant final studio permission yourself—an admin makes the final decision.",
    "Respond ONLY with a valid JSON object (no markdown fences) using this exact structure:",
    JSON.stringify({
      accuracyScore: 0,
      correctionRate: 0,
      studioPermissionRecommendation: "grant_recommended | changes_recommended",
      moderationDecision:
        "Approved | Approved with Recommendations | Requires Corrections | Rejected",
      summary: "string",
      reasons: ["string"],
      suggestions: ["string"],
      requiredCorrections: ["string"],
      prioritizedRecommendations: [
        {
          title: "string",
          priority: "Critical | High | Medium | Low",
          severity: "Critical | High | Medium | Low | Info",
          category: "string",
          evidence: "string",
          explanation: "string",
          impact: "string",
          solution: "string",
          steps: ["string"],
          complexity: "Low | Medium | High",
        },
      ],
      reportMarkdown:
        "Detailed Markdown covering numbered sections 1 through 14: 1. Executive Summary, 2. Project Overview, 3. Overall Quality Score, 4. Metadata Review, 5. Coding Errors & Technical Issues, 6. Technology Stack & Architecture Review, 7. Security & Reliability Findings, 8. Performance Analysis, 9. Feature Completeness, 10. Documentation Review, 11. Marketplace & Pricing Evaluation, 12. Prioritized Recommendations, 13. Required Corrections, 14. Final Moderation Decision.",
    }),
  ].join(" ");

  const userPrompt = JSON.stringify({
    inspection: {
      fileCount: inspection.fileCount || 0,
      flaggedFiles: (inspection.flaggedFiles || []).slice(0, 50),
      detectedFramework: inspection.detectedFramework || "Web Project",
      suggestedCategory: inspection.suggestedCategory || "websites",
      techStack: inspection.techStack || [],
      warnings: inspection.warnings || [],
      sampleFiles: (inspection.sampleFiles || []).slice(0, 80),
      readmeExcerpt: (inspection.readmeExcerpt || "").slice(0, 2500),
      packageManifest: inspection.packageJson || inspection.dependencies || null,
      codeSamples,
    },
    metadata: {
      title: metadata.title || "",
      shortSummary: metadata.shortSummary || "",
      description: (metadata.description || "").slice(0, 3000),
      category: metadata.category || "",
      pricingType: metadata.pricingType || "free",
      priceAmount: metadata.priceAmount || 0,
      currency: metadata.currency || "USD",
      licenceType: metadata.licenceType || "",
      setupCommands: metadata.setupCommands || [],
      techStack: metadata.techStack || [],
    },
    heuristicMetrics: {
      accuracyScore: baseAccuracyScore,
      correctionRate: baseCorrectionRate,
    },
    preCheckBlockers: hardBlockers,
    preCheckSuggestions: suggestions,
  });

  const res = await fetchWithTimeout(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    }),
  });

  if (!res.ok) {
    return null;
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content || "";
  return extractJsonObject(content);
}

const ReviewState = Annotation.Root({
  inspection: Annotation(),
  metadata: Annotation(),
  submitForApproval: Annotation(),
  hardBlockers: Annotation(),
  suggestions: Annotation(),
  baseAccuracyScore: Annotation(),
  baseCorrectionRate: Annotation(),
  llmResult: Annotation(),
  accuracyScore: Annotation(),
  correctionRate: Annotation(),
  studioPermissionRecommendation: Annotation(),
  moderationDecision: Annotation(),
  requiredCorrections: Annotation(),
  prioritizedRecommendations: Annotation(),
  report: Annotation(),
  status: Annotation(),
  reasons: Annotation(),
  feedback: Annotation(),
});

function inspectAndGuardNode(state) {
  const inspection = state.inspection || {};
  const metadata = state.metadata || {};
  const warnings = Array.isArray(inspection.warnings) ? inspection.warnings : [];
  const flaggedFiles = Array.isArray(inspection.flaggedFiles)
    ? inspection.flaggedFiles
    : [];
  const fileCount = Number(inspection.fileCount) || 0;
  const techStack = Array.isArray(metadata.techStack) ? metadata.techStack : [];

  const hardBlockers = [];
  const suggestions = [];
  let penalty = 0;

  const hasSecret =
    warnings.some((w) => String(w).startsWith("Potential ")) ||
    flaggedFiles.length > 0;
  const hasEnv =
    warnings.some((w) =>
      String(w).toLowerCase().includes("environment file detected")
    ) ||
    flaggedFiles.some((f) => /(^|\/)\.env(\..+)?$/i.test(String(f)));

  if (hasSecret) {
    hardBlockers.push(
      flaggedFiles.length > 0
        ? `Flagged files detected in archive: ${flaggedFiles.join(", ")}.`
        : "Potential secret or credential detected in project archive."
    );
    suggestions.push(
      "Remove secret keys/tokens from files and move them to environment variables."
    );
    penalty += 35;
  }
  if (hasEnv) {
    hardBlockers.push("Non-example .env file found in project archive.");
    suggestions.push(
      "Remove .env from the ZIP bundle and include a .env.example file instead."
    );
    penalty += 20;
  }
  if (fileCount === 0) {
    hardBlockers.push(
      "Archive contains zero project files after filtering build/dependency folders."
    );
    suggestions.push("Include your project source files inside the ZIP archive.");
    penalty += 40;
  }
  if ((metadata.shortSummary || "").trim().length < 20) {
    suggestions.push(
      "Expand Short Summary to at least 20 characters for clearer catalog cards."
    );
    penalty += 10;
  }
  if ((metadata.description || "").trim().length < 30) {
    suggestions.push(
      "Expand Description to at least 30 characters with setup and feature details."
    );
    penalty += 15;
  }
  if (techStack.length === 0) {
    suggestions.push(
      "Add tags or tech stack items (e.g., React, Express, MongoDB) for searchability."
    );
    penalty += 10;
  }

  const baseAccuracyScore = clampScore(100 - penalty, 50);
  const baseCorrectionRate = clampScore(100 - baseAccuracyScore, 50);

  return {
    hardBlockers,
    suggestions,
    baseAccuracyScore,
    baseCorrectionRate,
  };
}

async function nemotronAgentReviewNode(state) {
  try {
    const llmResult = await callNemotronReview({
      inspection: state.inspection || {},
      metadata: state.metadata || {},
      hardBlockers: state.hardBlockers || [],
      suggestions: state.suggestions || [],
      baseAccuracyScore: state.baseAccuracyScore,
      baseCorrectionRate: state.baseCorrectionRate,
    });
    return { llmResult };
  } catch {
    return { llmResult: null };
  }
}

function finalizePermissionNode(state) {
  const submitForApproval = state.submitForApproval !== false;
  const hardBlockers = state.hardBlockers || [];
  const baseSuggestions = state.suggestions || [];
  const llm = state.llmResult;

  const llmReasons = Array.isArray(llm?.reasons) ? llm.reasons.map(String) : [];
  const llmSuggestions = Array.isArray(llm?.suggestions)
    ? llm.suggestions.map(String)
    : [];

  const suggestions = Array.from(new Set([...baseSuggestions, ...llmSuggestions]));
  const reasons = Array.from(new Set([...hardBlockers, ...llmReasons]));

  const prioritizedRecommendations = Array.isArray(
    llm?.prioritizedRecommendations
  )
    ? llm.prioritizedRecommendations.map((item) => ({
        title: String(item?.title || "Improvement"),
        priority: normalizeComplexity(item?.priority, "Medium"),
        severity: String(item?.severity || item?.priority || "Medium"),
        category: String(item?.category || "General"),
        evidence: String(item?.evidence || ""),
        explanation: String(item?.explanation || ""),
        impact: String(item?.impact || ""),
        solution: String(item?.solution || ""),
        steps: Array.isArray(item?.steps) ? item.steps.map(String) : [],
        complexity: normalizeComplexity(item?.complexity, "Medium"),
      }))
    : [];

  const requiredCorrections = Array.isArray(llm?.requiredCorrections)
    ? Array.from(new Set([...hardBlockers, ...llm.requiredCorrections.map(String)]))
    : [...hardBlockers];

  const accuracyScore = clampScore(
    llm?.accuracyScore ?? llm?.accuracy,
    state.baseAccuracyScore ?? 75
  );
  const correctionRate = clampScore(
    llm?.correctionRate ??
      (llm?.accuracyScore !== undefined ? 100 - accuracyScore : undefined),
    100 - accuracyScore
  );

  const hasIssues =
    hardBlockers.length > 0 || suggestions.length > 0 || correctionRate >= 35;
  const studioPermissionRecommendation =
    llm?.studioPermissionRecommendation === "grant_recommended" &&
    hardBlockers.length === 0
      ? "grant_recommended"
      : llm?.studioPermissionRecommendation === "changes_recommended"
      ? "changes_recommended"
      : hasIssues
      ? "changes_recommended"
      : "grant_recommended";

  const moderationDecision = normalizeDecision(
    llm?.moderationDecision,
    hardBlockers,
    suggestions
  );

  // Seller submission enters pending_approval so an admin reviews and grants VibeSite Studio permission
  const status = submitForApproval ? "pending_approval" : "draft";

  const hasSourceCode = Boolean(
    (Array.isArray(state.inspection?.codeSamples) &&
      state.inspection.codeSamples.length > 0) ||
      (Array.isArray(state.inspection?.sourceFiles) &&
        state.inspection.sourceFiles.length > 0)
  );

  const report =
    typeof llm?.reportMarkdown === "string" && llm.reportMarkdown.trim().length > 80
      ? llm.reportMarkdown.trim()
      : buildFallbackReport({
          metadata: state.metadata || {},
          inspection: state.inspection || {},
          accuracyScore,
          correctionRate,
          studioPermissionRecommendation,
          moderationDecision,
          reasons,
          suggestions,
          hasSourceCode,
        });

  const feedback =
    llm?.summary ||
    `AI Accuracy: ${accuracyScore}% | Correction Rate: ${correctionRate}% | Decision: ${moderationDecision} — ${
      studioPermissionRecommendation === "grant_recommended"
        ? "Ready for admin review to grant VibeSite Studio permission."
        : "Modifications suggested before/during admin review."
    }`;

  return {
    accuracyScore,
    correctionRate,
    studioPermissionRecommendation,
    moderationDecision,
    requiredCorrections,
    prioritizedRecommendations,
    report,
    status,
    reasons,
    suggestions,
    feedback,
  };
}

const reviewGraph = new StateGraph(ReviewState)
  .addNode("inspectAndGuard", inspectAndGuardNode)
  .addNode("nemotronAgentReview", nemotronAgentReviewNode)
  .addNode("finalizePermission", finalizePermissionNode)
  .addEdge(START, "inspectAndGuard")
  .addEdge("inspectAndGuard", "nemotronAgentReview")
  .addEdge("nemotronAgentReview", "finalizePermission")
  .addEdge("finalizePermission", END)
  .compile();

export async function evaluateListingWithAi({
  inspection = {},
  metadata = {},
  submitForApproval = true,
}) {
  const finalState = await reviewGraph.invoke({
    inspection,
    metadata,
    submitForApproval,
    hardBlockers: [],
    suggestions: [],
    baseAccuracyScore: 80,
    baseCorrectionRate: 20,
    llmResult: null,
    accuracyScore: 80,
    correctionRate: 20,
    studioPermissionRecommendation: "changes_recommended",
    moderationDecision: "Requires Corrections",
    requiredCorrections: [],
    prioritizedRecommendations: [],
    report: "",
    status: submitForApproval ? "pending_approval" : "draft",
    reasons: [],
    feedback: "",
  });

  return {
    accuracyScore: finalState.accuracyScore,
    correctionRate: finalState.correctionRate,
    studioPermissionRecommendation: finalState.studioPermissionRecommendation,
    moderationDecision: finalState.moderationDecision,
    requiredCorrections: finalState.requiredCorrections,
    prioritizedRecommendations: finalState.prioritizedRecommendations,
    report: finalState.report,
    status: finalState.status,
    model: process.env.NEMOTRON_MODEL || DEFAULT_MODEL,
    reasons: finalState.reasons,
    fixes: finalState.suggestions,
    suggestions: finalState.suggestions,
    feedback: finalState.feedback,
  };
}

export async function resolvePublishError({
  stage = "publish",
  err = {},
  context = {},
}) {
  const message = String(err?.message || "Unexpected error");
  const fixes = [];

  if (stage === "validation" && context?.fieldErrors) {
    for (const [field, msgs] of Object.entries(context.fieldErrors)) {
      const text = Array.isArray(msgs) ? msgs.join(", ") : String(msgs);
      fixes.push(`${field}: ${text}`);
    }
  } else if (/zip|archive|symlink|corrupted|uncompressed/i.test(message)) {
    fixes.push("Export a clean .zip archive without symlinks or traversal paths.");
    fixes.push("Exclude node_modules, .git, and build folders before uploading.");
  } else if (/next is not a function/i.test(message)) {
    fixes.push("Check Mongoose hooks and Express middleware signatures.");
  } else {
    fixes.push(
      "Verify required listing fields, archive format, and environment configuration."
    );
  }

  return {
    model: process.env.NEMOTRON_MODEL || DEFAULT_MODEL,
    summary: message,
    fixes,
  };
}
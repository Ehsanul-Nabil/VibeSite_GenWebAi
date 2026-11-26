import { Annotation, END, START, StateGraph } from "@langchain/langgraph";

const LLM_TIMEOUT_MS = 8000;
const DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning:free";
const DEFAULT_BASE_URL = "https://openrouter.ai/api/v1";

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

async function callNemotronReview({ inspection, metadata, hardBlockers, suggestions }) {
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

  const systemPrompt = [
    "You are an automated Marketplace Project Reviewer agent.",
    "Review the seller's project archive inspection and listing metadata.",
    "Respond ONLY with a valid JSON object (no markdown fences) containing:",
    '{ "permission": "grant" | "deny", "reasons": string[], "suggestions": string[], "summary": string }',
    "Deny permission if there are security risks, secrets, missing/broken project structure, or misleading metadata.",
    "Provide specific, actionable modification suggestions for the seller.",
  ].join(" ");

  const userPrompt = JSON.stringify({
    inspection: {
      fileCount: inspection.fileCount || 0,
      detectedFramework: inspection.detectedFramework || "Web Project",
      suggestedCategory: inspection.suggestedCategory || "websites",
      techStack: inspection.techStack || [],
      warnings: inspection.warnings || [],
      sampleFiles: (inspection.sampleFiles || []).slice(0, 50),
      readmeExcerpt: (inspection.readmeExcerpt || "").slice(0, 1500),
    },
    metadata: {
      title: metadata.title || "",
      shortSummary: metadata.shortSummary || "",
      description: (metadata.description || "").slice(0, 2000),
      category: metadata.category || "",
      pricingType: metadata.pricingType || "free",
      priceAmount: metadata.priceAmount || 0,
      techStack: metadata.techStack || [],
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
  llmResult: Annotation(),
  approved: Annotation(),
  permissionGranted: Annotation(),
  status: Annotation(),
  reasons: Annotation(),
  feedback: Annotation(),
});

function inspectAndGuardNode(state) {
  const inspection = state.inspection || {};
  const metadata = state.metadata || {};
  const warnings = Array.isArray(inspection.warnings) ? inspection.warnings : [];
  const fileCount = Number(inspection.fileCount) || 0;
  const techStack = Array.isArray(metadata.techStack) ? metadata.techStack : [];

  const hardBlockers = [];
  const suggestions = [];

  const hasSecret = warnings.some((w) => String(w).startsWith("Potential "));
  const hasEnv = warnings.some((w) =>
    String(w).toLowerCase().includes("environment file detected")
  );

  if (hasSecret) {
    hardBlockers.push("Hardcoded secret or credential detected in project archive.");
    suggestions.push("Remove secret keys/tokens from files and move them to environment variables.");
  }
  if (hasEnv) {
    hardBlockers.push("Non-example .env file found in project archive.");
    suggestions.push("Remove .env from the ZIP bundle and include a .env.example file instead.");
  }
  if (fileCount === 0) {
    hardBlockers.push("Archive contains zero project files after filtering build/dependency folders.");
    suggestions.push("Include your project source files inside the ZIP archive.");
  }
  if ((metadata.shortSummary || "").trim().length < 20) {
    suggestions.push("Expand Short Summary to at least 20 characters for clearer catalog cards.");
  }
  if ((metadata.description || "").trim().length < 30) {
    suggestions.push("Expand Description to at least 30 characters with setup and feature details.");
  }
  if (techStack.length === 0) {
    suggestions.push("Add tags or tech stack items (e.g., React, Express, MongoDB) for searchability.");
  }

  return { hardBlockers, suggestions };
}

async function nemotronAgentReviewNode(state) {
  try {
    const llmResult = await callNemotronReview({
      inspection: state.inspection || {},
      metadata: state.metadata || {},
      hardBlockers: state.hardBlockers || [],
      suggestions: state.suggestions || [],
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

  const llmDenied =
    llm?.permission === "deny" || llm?.approved === false;
  const llmGranted =
    llm?.permission === "grant" || llm?.approved === true;

  const permissionGranted =
    hardBlockers.length === 0 && !llmDenied && (llmGranted || true);
  const approved = submitForApproval && permissionGranted;
  const status = !submitForApproval
    ? "draft"
    : approved
    ? "approved"
    : "rejected";

  if (!permissionGranted && reasons.length === 0) {
    reasons.push("Project requires modifications before approval permission can be granted.");
  }

  const feedback =
    llm?.summary ||
    (approved
      ? `Permission granted by Nemotron LangGraph reviewer (${state.inspection?.detectedFramework || "Project"}).`
      : reasons.join(" "));

  return {
    permissionGranted,
    approved,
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
    llmResult: null,
    approved: false,
    permissionGranted: false,
    status: submitForApproval ? "rejected" : "draft",
    reasons: [],
    feedback: "",
  });

  return {
    approved: finalState.approved,
    permissionGranted: finalState.permissionGranted,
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
    fixes.push("Verify required listing fields, archive format, and environment configuration.");
  }

  return {
    model: process.env.NEMOTRON_MODEL || DEFAULT_MODEL,
    summary: message,
    fixes,
  };
}
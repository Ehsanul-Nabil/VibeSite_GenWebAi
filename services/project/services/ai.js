import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import pMap from "p-map";
import { z } from "zod";
import {
  FilePlanSchema,
  RevisionResultSchema,
  DiscoveryResponseSchema,
} from "./aiSchemas.js";
import {
  buildFileCodeSystem,
  FILE_PLAN_SYSTEM,
  REVISE_SYSTEM,
} from "./prompts.js";
import { normalizeContent } from "./contentNormalizer.js";
import { validateAndFixCode, validateRevisionContent } from "./codeValidator.js";

// --- 1. LangChain OpenRouter Client ---
const MODEL = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-lightning:free";
const MAX_CONCURRENCY = parseInt(process.env.AI_MAX_CONCURRENCY || "2", 10);
const MAX_PROMPT_CODE_CHARS = 15_000;

const llm = new ChatOpenAI({
  model: MODEL,
  apiKey: process.env.OPENROUTER_API_KEY,
  maxTokens: parseInt(process.env.AI_MAX_TOKENS || "16000", 10),
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
  maxRetries: 2,
});

export class GenerationCancelledError extends Error {
  constructor(message = "Generation stopped by user") {
    super(message);
    this.name = "GenerationCancelledError";
    this.code = "GENERATION_CANCELLED";
  }
}

export function isGenerationCancelled(err) {
  return (
    err?.name === "GenerationCancelledError" ||
    err?.name === "AbortError" ||
    err?.code === "GENERATION_CANCELLED" ||
    /stopped by user|aborted/i.test(err?.message || "")
  );
}

function throwIfAborted(signal, isCancelled) {
  if (signal?.aborted || (typeof isCancelled === "function" && isCancelled())) {
    throw new GenerationCancelledError();
  }
}

function extractTextContent(response) {
  if (!response) return "";
  let text = "";
  if (typeof response.content === "string") {
    text = response.content;
  } else if (Array.isArray(response.content)) {
    text = response.content.map((c) => c.text || "").join("\n");
  }

  const trimmed = text.trim();
  // Unwrap accidental {"code": "..."} JSON envelopes if the LLM still wraps output
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && typeof parsed.code === "string") {
        return parsed.code;
      }
    } catch {
      const match = trimmed.match(/^\{\s*"code"\s*:\s*"([\s\S]*)"\s*\}$/);
      if (match) {
        return match[1]
          .replace(/\\n/g, "\n")
          .replace(/\\r/g, "\r")
          .replace(/\\t/g, "\t")
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, "\\");
      }
    }
  }

  return text;
}

function escapeControlCharsInStrings(raw = "") {
  let out = "";
  let inString = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      out += ch;
      continue;
    }
    if (inString) {
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
    }
    out += ch;
  }

  return out;
}

function convertSingleQuotedJsonTokens(raw = "") {
  // Only convert single-quoted keys (e.g. 'projectName':) or single-quoted JSON string values
  // after ':', '[', or ',' outside double-quoted strings, avoiding mid-word apostrophes.
  let out = "";
  let inDouble = false;
  let escaped = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      out += ch;
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inDouble = !inDouble;
      out += ch;
      continue;
    }

    if (!inDouble && ch === "'") {
      const prevNonWs = raw.slice(0, i).match(/(\S)\s*$/)?.[1] || "";
      const looksLikeJsonDelimiter = ["{", "[", ",", ":"].includes(prevNonWs);

      if (looksLikeJsonDelimiter) {
        let j = i + 1;
        let inner = "";
        let innerEsc = false;
        let closed = false;

        while (j < raw.length) {
          const c = raw[j];
          if (innerEsc) {
            inner += c;
            innerEsc = false;
            j++;
            continue;
          }
          if (c === "\\") {
            inner += c;
            innerEsc = true;
            j++;
            continue;
          }
          if (c === "'") {
            const afterQuote = raw.slice(j + 1).match(/^\s*(\S)/)?.[1] || "";
            if ([":", ",", "]", "}"].includes(afterQuote) || j === raw.length - 1) {
              closed = true;
              break;
            }
          }
          inner += c;
          j++;
        }

        if (closed) {
          const unescapedSingle = inner.replace(/\\'/g, "'");
          const escapedDouble = unescapedSingle
            .replace(/\\/g, "\\\\")
            .replace(/"/g, '\\"')
            .replace(/\n/g, "\\n")
            .replace(/\r/g, "\\r")
            .replace(/\t/g, "\\t");
          out += `"${escapedDouble}"`;
          i = j;
          continue;
        }
      }
    }

    out += ch;
  }

  return out;
}

function sanitizeJsonLikeText(raw = "") {
  let text = String(raw).trim();
  text = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  text = convertSingleQuotedJsonTokens(text);
  // Quote unquoted JS expressions like Date.now / new Date() inside JSON values
  text = text.replace(/:\s*Date\.now\s*\(\s*\)/g, ': "Date.now"');
  text = text.replace(/:\s*Date\.now\b/g, ': "Date.now"');
  text = text.replace(/:\s*new Date\s*\([^)]*\)/g, ': "Date.now"');
  text = escapeControlCharsInStrings(text);
  text = text.replace(/,\s*([}\]])/g, "$1");

  return text;
}

function repairTruncatedJson(raw = "") {
  let text = sanitizeJsonLikeText(raw);

  const start = text.indexOf("{");
  if (start === -1) return null;
  text = text.slice(start);

  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
    }
  }
  if (inString) {
    text += '"';
  }

  const stack = [];
  inString = false;
  escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (!inString) {
      if (ch === "{" || ch === "[") stack.push(ch);
      else if (ch === "}" && stack[stack.length - 1] === "{") stack.pop();
      else if (ch === "]" && stack[stack.length - 1] === "[") stack.pop();
    }
  }

  text = text.replace(/,\s*$/, "");
  while (stack.length > 0) {
    const open = stack.pop();
    text += open === "{" ? "}" : "]";
  }

  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function parseJsonWithFallback(rawText = "") {
  const cleanedText = sanitizeJsonLikeText(extractTextContent({ content: rawText }));
  try {
    return { parsed: JSON.parse(cleanedText), cleanedText };
  } catch (parseErr) {
    const repaired = repairTruncatedJson(cleanedText);
    if (repaired && typeof repaired === "object") {
      return { parsed: repaired, cleanedText };
    }
    throw new Error(
      `Architect returned invalid JSON (${parseErr.message}): ${cleanedText.slice(0, 200)}...`
    );
  }
}

function extractChunkText(chunk) {
  if (!chunk) return "";
  if (typeof chunk.content === "string") return chunk.content;
  if (Array.isArray(chunk.content)) {
    return chunk.content.map((c) => (typeof c === "string" ? c : c?.text || "")).join("");
  }
  return "";
}

// Reusable native stream helper with abort support and throttled progressive emission
async function streamModelResponse(
  messages,
  {
    onChunk,
    throttleMs = 80,
    signal,
    isCancelled,
    onAbortController,
  } = {}
) {
  throwIfAborted(signal, isCancelled);

  const localController = new AbortController();
  if (onAbortController) {
    onAbortController(localController);
  }

  const onExternalAbort = () => localController.abort();
  if (signal) {
    if (signal.aborted) {
      localController.abort();
    } else {
      signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  let fullText = "";
  let lastEmitAt = 0;

  try {
    const stream = await llm.stream(messages, {
      signal: localController.signal,
    });

    for await (const chunk of stream) {
      throwIfAborted(signal, isCancelled);
      if (localController.signal.aborted) {
        throw new GenerationCancelledError();
      }

      const piece = extractChunkText(chunk);
      if (!piece) continue;
      fullText += piece;

      const now = Date.now();
      if (onChunk && now - lastEmitAt >= throttleMs) {
        lastEmitAt = now;
        await onChunk(fullText, piece);
      }
    }

    throwIfAborted(signal, isCancelled);

    if (onChunk && fullText.length > 0) {
      await onChunk(fullText, "");
    }

    return fullText;
  } catch (err) {
    if (isGenerationCancelled(err) || localController.signal.aborted) {
      throw new GenerationCancelledError();
    }
    throw err;
  } finally {
    if (signal) {
      signal.removeEventListener("abort", onExternalAbort);
    }
  }
}

// Helper: Generate a single file using live streaming + post-generation validation
async function generateSingleFile(
  file,
  plan,
  prompt,
  alreadyGeneratedFiles,
  callbacks = {}
) {
  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  const system = buildFileCodeSystem(plan.files, alreadyGeneratedFiles, {
    generationMode: plan.generationMode,
    stackConfig: plan.stackConfig,
    entities: plan.entities,
    apiEndpoints: plan.apiEndpoints,
  });

  const layer = file.layer || (file.path.startsWith("/server/") ? "backend" : "frontend");
  const cleanTargetPath = file.path.startsWith("/") ? file.path : `/${file.path}`;
  const userMsg = `Project: ${prompt}\n\nWrite the complete, runnable code for: ${cleanTargetPath}\nLayer: ${layer}\nPurpose: ${file.description}`;

  console.log(`[LangChain] Streaming ${layer} file: ${cleanTargetPath}...`);

  const rawStreamed = await streamModelResponse(
    [
      new SystemMessage(
        `${system}\n\nCRITICAL FORMATTING RULE: Output ONLY the complete, properly indented multi-line source code for ${cleanTargetPath}. Use standard newline characters (\\n) and 2-space indentation. Do NOT wrap in JSON, do NOT omit newlines, and do NOT put multiple statements on one line.`
      ),
      new HumanMessage(userMsg),
    ],
    {
      throttleMs: 120,
      signal: callbacks?.signal,
      isCancelled: callbacks?.isCancelled,
      onAbortController: callbacks?.onAbortController,
      onChunk: async (accumulated) => {
        if (callbacks?.onFileChunk) {
          await callbacks.onFileChunk(cleanTargetPath, accumulated);
        }
      },
    }
  );

  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  let code = normalizeContent(extractTextContent({ content: rawStreamed }));
  if (!code || code.trim().length < 10) {
    throw new Error("Generated code is empty or too short after normalization");
  }

  // Unified post-generation validation for both Frontend (/client/*) and Backend (/server/*)
  const isFrontend = layer === "frontend" || cleanTargetPath.startsWith("/client/");
  const normalizedPath = isFrontend
    ? cleanTargetPath.replace(/^\/client/, "")
    : cleanTargetPath;
  const scopedPlannedFiles = isFrontend
    ? plan.files
        .filter((f) => f.layer === "frontend" || f.path.startsWith("/client/"))
        .map((f) => ({ ...f, path: f.path.replace(/^\/client/, "") }))
    : plan.files.filter((f) => f.layer === "backend" || f.path.startsWith("/server/"));

  const validation = await validateAndFixCode(code, normalizedPath, {
    layer: isFrontend ? "frontend" : "backend",
    allPlannedFiles: scopedPlannedFiles,
  });
  code = validation.code;

  if (validation.warnings.length > 0) {
    console.log(
      `[Validator] Code adjustments for ${cleanTargetPath}:\n  - ${validation.warnings.join("\n  - ")}`
    );
  }

  console.log(`[LangChain] Created file: ${cleanTargetPath} (${code.length} chars)`);
  await new Promise((resolve) => setTimeout(resolve, 250));
  return { path: cleanTargetPath, code };
}

// --- 2. LangGraph State Definition ---
const MernGraphState = Annotation.Root({
  prompt: Annotation(),
  callbacks: Annotation(),
  plan: Annotation(),
  files: Annotation({
    reducer: (prev, next) => ({ ...(prev || {}), ...(next || {}) }),
    default: () => ({}),
  }),
  failedFiles: Annotation({
    reducer: (_, next) => next || [],
    default: () => [],
  }),
  retryRound: Annotation({
    reducer: (_, next) => next,
    default: () => 0,
  }),
});

// --- 3. LangGraph Nodes ---

// Node 1: Multi-Mode Software Architect (Mode A: Frontend, Mode B: MERN, Mode C: Custom Stack)
async function architectNode(state) {
  throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);

  const cleanPrompt = String(state.prompt || "").trim();
  if (
    !cleanPrompt ||
    /\[insert the user's website or application idea here\]|\[user description\]|\[your app idea\]/i.test(
      cleanPrompt
    )
  ) {
    throw new Error(
      "Please provide a concrete application description instead of placeholder text before generating the architecture plan."
    );
  }

  console.log("[LangGraph:Architect] Planning project architecture...");

  if (state.callbacks?.onStatusMessage) {
    await state.callbacks.onStatusMessage("Planning architecture & file blueprint...");
  }

  const streamedPlanText = await streamModelResponse(
    [
      new SystemMessage(
        `${FILE_PLAN_SYSTEM}\n\nCRITICAL OUTPUT RULE: Return ONLY a single valid JSON object with these exact top-level keys:
- "projectName" (string)
- "projectDescription" (string)
- "generationMode" ("frontend_only" | "fullstack_mern" | "custom_stack")
- "isFullStack" (boolean)
- "stackConfig" ({ "frontend": "React", "backend": "Express", "database": "MongoDB" })
- "entities" (array of { "name": string, "collection": string, "fields": [{ "name": string, "type": string, "required": boolean }] })
- "apiEndpoints" (array of { "method": string, "path": string, "description": string })
- "seedData" (array of { "collection": string, "records": string[] })
- "files" (array of { "path": string, "layer": "frontend" | "backend", "description": string })

Use valid double quotes for all JSON keys and string values. Do NOT wrap in markdown code fences or include any text outside the JSON.`
      ),
      new HumanMessage(`Create the complete project architecture plan for:\n${cleanPrompt}`),
    ],
    {
      throttleMs: 120,
      signal: state.callbacks?.signal,
      isCancelled: state.callbacks?.isCancelled,
      onAbortController: state.callbacks?.onAbortController,
      onChunk: async (accumulated) => {
        if (state.callbacks?.onPlanChunk) {
          await state.callbacks.onPlanChunk(accumulated);
        }
      },
    }
  );

  throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);

  const { parsed: parsedJson } = parseJsonWithFallback(streamedPlanText);

  const raw = parsedJson.plan && typeof parsedJson.plan === "object" ? parsedJson.plan : parsedJson;

  const isFullStack =
    typeof raw.isFullStack === "boolean"
      ? raw.isFullStack
      : raw.generationMode !== "frontend_only";

  const rawMode = String(raw.generationMode || "").toLowerCase().trim();
  const normalizedMode =
    rawMode === "frontend_only"
      ? "frontend_only"
      : rawMode === "custom_stack"
        ? "custom_stack"
        : isFullStack
          ? "fullstack_mern"
          : "frontend_only";

  const normalized = {
    projectName: raw.projectName || raw.name || raw.title || "VibeSite App",
    projectDescription:
      raw.projectDescription || raw.description || raw.summary || cleanPrompt,
    generationMode: normalizedMode,
    isFullStack,
    stackConfig:
      raw.stackConfig && typeof raw.stackConfig === "object" && !Array.isArray(raw.stackConfig)
        ? raw.stackConfig
        : {
            frontend: "React + Tailwind CSS",
            backend: isFullStack ? "Node.js + Express" : "None",
            database: isFullStack ? "MongoDB + Mongoose" : "None",
          },
    entities: (raw.entities || []).map((ent) => {
      const entName = ent.name || ent.entity || "Item";
      return {
        name: entName,
        collection: ent.collection || `${entName.toLowerCase()}s`,
        fields: (ent.fields || []).map((f) => {
          if (typeof f === "string") {
            const [fName, fType] = f.split(":").map((s) => s.trim());
            return { name: fName || "field", type: fType || "String", required: false };
          }

          let normalizedType = "String";
          if (Array.isArray(f?.type)) {
            const firstType = f.type[0];
            const inner =
              typeof firstType === "string"
                ? firstType
                : firstType?.name || firstType?.type || "String";
            normalizedType = `[${inner}]`;
          } else if (typeof f?.type === "string" && f.type.trim()) {
            normalizedType = f.type.trim();
          } else if (f?.type && typeof f.type === "object") {
            normalizedType = f.type.name || f.type.type || "String";
          }

          return {
            name: f?.name || "field",
            type: normalizedType,
            required: Boolean(f?.required),
          };
        }),
      };
    }),
    apiEndpoints: (raw.apiEndpoints || raw.endpoints || []).map((ep) => ({
      method: ep.method || "GET",
      path: ep.path || "/api/items",
      description:
        ep.description || ep.summary || `${ep.method || "GET"} ${ep.path || "/api/items"}`,
    })),
    seedData: (raw.seedData || []).map((sd) => ({
      collection: sd.collection || sd.entity?.toLowerCase() || "items",
      records: (sd.records || sd.items || []).map((rec) =>
        typeof rec === "string" ? rec : JSON.stringify(rec)
      ),
    })),
    files: (raw.files || raw.plannedFiles || raw.fileStructure || [])
      .map((f) => {
        const fPath = typeof f === "string" ? f : f.path || "/client/App.js";
        const normPath = fPath.startsWith("/") ? fPath : `/${fPath}`;
        return {
          path: normPath,
          layer:
            f.layer || (normPath.startsWith("/server/") ? "backend" : "frontend"),
          description: f.description || f.purpose || `Implementation for ${normPath}`,
        };
      })
      .filter((f) => !f.path.includes("*")),
  };

  const plan = FilePlanSchema.parse(normalized);

  if (state.callbacks?.onPlan) {
    await state.callbacks.onPlan(plan);
  }

  return { plan };
}

// Node 2: Backend Builder
async function backendBuilderNode(state) {
  throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);

  const plan = state.plan;
  if (!plan || plan.generationMode === "frontend_only" || !plan.isFullStack) {
    return { files: {}, failedFiles: [] };
  }

  const backendFiles = (plan.files || []).filter(
    (f) => f.layer === "backend" || f.path.startsWith("/server/")
  );

  if (backendFiles.length === 0) {
    return { files: {}, failedFiles: [] };
  }

  console.log(
    `[LangGraph:Backend] Generating ${backendFiles.length} server files: ${backendFiles
      .map((f) => f.path)
      .join(", ")}`
  );

  const built = {};
  const failed = [];

  await pMap(
    backendFiles,
    async (file) => {
      throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(
          file,
          state.plan,
          state.prompt,
          state.files,
          state.callbacks
        );
        built[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        if (isGenerationCancelled(err)) {
          throw new GenerationCancelledError();
        }
        const msg = err?.message || String(err);
        if (msg.includes("free-models-per-day")) {
          throw new Error(
            "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
          );
        }
        console.warn(`[LangGraph:Backend] Failed ${file.path}: ${msg}`);
        failed.push(file);
      }
    },
    { concurrency: MAX_CONCURRENCY }
  );

  return { files: built, failedFiles: failed };
}

// Node 3: Frontend Builder
async function frontendBuilderNode(state) {
  throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);

  const frontendFiles = (state.plan.files || []).filter(
    (f) => f.layer === "frontend" || f.path.startsWith("/client/")
  );

  console.log(
    `[LangGraph:Frontend] Generating ${frontendFiles.length} client files: ${frontendFiles
      .map((f) => f.path)
      .join(", ")}`
  );

  const built = {};
  const failed = [...(state.failedFiles || [])];

  await pMap(
    frontendFiles,
    async (file) => {
      throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(
          file,
          state.plan,
          state.prompt,
          state.files,
          state.callbacks
        );
        built[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        if (isGenerationCancelled(err)) {
          throw new GenerationCancelledError();
        }
        const msg = err?.message || String(err);
        if (msg.includes("free-models-per-day")) {
          throw new Error(
            "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
          );
        }
        console.warn(`[LangGraph:Frontend] Failed ${file.path}: ${msg}`);
        failed.push(file);
      }
    },
    { concurrency: MAX_CONCURRENCY }
  );

  return { files: built, failedFiles: failed };
}

// Node 4: Self-Healing Repair Node
async function repairNode(state) {
  throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);

  const nextRound = state.retryRound + 1;
  console.log(
    `[LangGraph:Repair] Retry round ${nextRound}/2 for ${state.failedFiles.length} files: ${state.failedFiles
      .map((f) => f.path)
      .join(", ")}`
  );

  const recovered = {};
  const stillFailed = [];

  await pMap(
    state.failedFiles,
    async (file) => {
      throwIfAborted(state.callbacks?.signal, state.callbacks?.isCancelled);
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(
          file,
          state.plan,
          state.prompt,
          state.files,
          state.callbacks
        );
        recovered[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        if (isGenerationCancelled(err)) {
          throw new GenerationCancelledError();
        }
        const msg = err?.message || String(err);
        if (msg.includes("free-models-per-day")) {
          throw new Error(
            "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
          );
        }
        console.warn(`[LangGraph:Repair] File ${file.path} failed round ${nextRound}: ${msg}`);
        stillFailed.push(file);
      }
    },
    { concurrency: MAX_CONCURRENCY }
  );

  return { files: recovered, failedFiles: stillFailed, retryRound: nextRound };
}

function routeAfterGeneration(state) {
  if (state.failedFiles.length > 0 && state.retryRound < 2) {
    return "repair";
  }
  return END;
}

const mernWorkflow = new StateGraph(MernGraphState)
  .addNode("architect", architectNode)
  .addNode("backendBuilder", backendBuilderNode)
  .addNode("frontendBuilder", frontendBuilderNode)
  .addNode("repair", repairNode)
  .addEdge(START, "architect")
  .addEdge("architect", "backendBuilder")
  .addEdge("backendBuilder", "frontendBuilder")
  .addConditionalEdges("frontendBuilder", routeAfterGeneration, {
    repair: "repair",
    [END]: END,
  })
  .addConditionalEdges("repair", routeAfterGeneration, {
    repair: "repair",
    [END]: END,
  })
  .compile();

// --- 4. Exported Service Functions ---

export async function generateProject(prompt, callbacks) {
  try {
    const result = await mernWorkflow.invoke({ prompt, callbacks });
    const files = { ...result.files };

    if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
      throw new Error("LangGraph AI did not generate /client/App.js entry point");
    }

    return {
      files,
      description: result.plan?.projectDescription || prompt,
    };
  } catch (err) {
    if (isGenerationCancelled(err)) {
      throw new GenerationCancelledError();
    }
    throw err;
  }
}

export async function resumeIncompleteProject({
  prompt,
  planFiles,
  existingFiles,
  entities = [],
  apiEndpoints = [],
  onFileStart,
  onFileChunk,
  onFileComplete,
  signal,
  isCancelled,
  onAbortController,
}) {
  throwIfAborted(signal, isCancelled);

  const isFullStack = planFiles.some(
    (f) => f.layer === "backend" || f.path?.startsWith("/server/")
  );

  const plan = {
    projectName: "Resumed Project",
    projectDescription: prompt,
    generationMode: isFullStack ? "fullstack_mern" : "frontend_only",
    isFullStack,
    entities,
    apiEndpoints,
    files: planFiles.filter((f) => !f.path?.includes("*")),
  };

  const missingFiles = plan.files.filter((f) => {
    const cleanPath = f.path.startsWith("/") ? f.path : `/${f.path}`;
    const entry = existingFiles[cleanPath];
    const code = typeof entry === "string" ? entry : entry?.content || "";
    const hash = typeof entry === "object" ? entry?.hash : "";
    return (
      !code ||
      hash === "pending" ||
      hash === "failed" ||
      code.startsWith("// Planned:") ||
      code.startsWith("// Generation stopped")
    );
  });

  const completedFiles = {};
  for (const [p, entry] of Object.entries(existingFiles)) {
    const code = typeof entry === "string" ? entry : entry?.content || "";
    const hash = typeof entry === "object" ? entry?.hash : "";
    if (
      code &&
      hash !== "pending" &&
      hash !== "failed" &&
      !code.startsWith("// Planned:") &&
      !code.startsWith("// Generation stopped")
    ) {
      completedFiles[p] = code;
    }
  }

  for (const file of missingFiles) {
    throwIfAborted(signal, isCancelled);
    if (onFileStart) await onFileStart(file.path);
    const res = await generateSingleFile(file, plan, prompt, completedFiles, {
      onFileChunk,
      signal,
      isCancelled,
      onAbortController,
    });
    completedFiles[res.path] = res.code;
    if (onFileComplete) await onFileComplete(res.path, res.code);
  }

  return {
    files: completedFiles,
    generatedCount: missingFiles.length,
  };
}

function stripExtraOperationFields(op) {
  if (!op || typeof op !== "object") return op;
  const { isBlock, ...cleanOp } = op;
  return cleanOp;
}

function extractOperationsFallback(rawText = "") {
  if (!rawText || typeof rawText !== "string") return null;

  const opsMatch = rawText.match(/"operations"\s*:\s*\[([\s\S]*)/);
  if (!opsMatch) return null;

  const tail = opsMatch[1];
  const recovered = [];
  let depth = 0;
  let start = -1;
  let inString = false;
  let escaped = false;

  for (let i = 0; i < tail.length; i++) {
    const ch = tail[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === "\\") {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;

    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && start !== -1) {
        const rawCandidate = tail.slice(start, i + 1);
        const candidates = [
          rawCandidate,
          sanitizeJsonLikeText(rawCandidate),
          escapeControlCharsInStrings(rawCandidate.replace(/,\s*([}\]])/g, "$1")),
        ];

        for (const candidate of candidates) {
          try {
            const parsedOp = JSON.parse(candidate);
            if (parsedOp && typeof parsedOp === "object" && parsedOp.path) {
              recovered.push(stripExtraOperationFields(parsedOp));
              break;
            }
          } catch {
            // Try next candidate format
          }
        }

        start = -1;
      }
    }
  }

  if (recovered.length === 0) return null;

  const descMatch = rawText.match(/"description"\s*:\s*"((?:\\.|[^"\\])*)"?/);
  const description = descMatch
    ? descMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
    : "Applied recovered revision operations";

  return { description, operations: recovered };
}

export async function reviseProject(
  prompt,
  manifest = [],
  relevantFiles = {},
  recentMessages = [],
  callbacks = {}
) {
  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  const contextParts = [];

  contextParts.push("## Current Project Files (manifest)");
  contextParts.push("```");
  for (const f of manifest) {
    contextParts.push(`${f.path} (${f.hash}, ${f.size}B)`);
  }
  contextParts.push("```");

  const fileEntries = Object.entries(relevantFiles || {});
  if (fileEntries.length > 0) {
    // Prioritize files referenced in the prompt first
    const promptLower = String(prompt || "").toLowerCase();
    const sortedEntries = [...fileEntries].sort(([pathA], [pathB]) => {
      const aMatch =
        promptLower.includes(pathA.toLowerCase()) ||
        promptLower.includes((pathA.split("/").pop() || "").toLowerCase());
      const bMatch =
        promptLower.includes(pathB.toLowerCase()) ||
        promptLower.includes((pathB.split("/").pop() || "").toLowerCase());
      if (aMatch && !bMatch) return -1;
      if (!aMatch && bMatch) return 1;
      return 0;
    });

    let usedChars = 0;
    let includedCount = 0;
    let omittedCount = 0;

    contextParts.push("\n## File Contents (for reference)");
    for (const [path, content] of sortedEntries) {
      const strContent = typeof content === "string" ? content : "";
      if (usedChars + strContent.length > MAX_PROMPT_CODE_CHARS && includedCount > 0) {
        omittedCount++;
        continue;
      }
      contextParts.push(`\n### ${path}\n\`\`\`\n${strContent}\n\`\`\``);
      usedChars += strContent.length;
      includedCount++;
    }

    if (omittedCount > 0) {
      contextParts.push(
        `\n*(${omittedCount} additional file(s) omitted from inline contents to stay within context budget—see manifest above.)*`
      );
    }
  }

  if (Array.isArray(recentMessages) && recentMessages.length > 0) {
    contextParts.push("\n## Recent Conversation");
    for (const msg of recentMessages.slice(-3)) {
      contextParts.push(`${msg.role}: ${msg.content}`);
    }
  }

  contextParts.push(
    `\n## Revision Request\n${prompt}\n\nReturn concise, targeted "operations" (prefer small "search"/"replace" patches over rewriting whole files) and properly JSON-escape all strings.`
  );

  console.log("[LangChain] Streaming project revision...");
  const messages = [
    new SystemMessage(
      `${REVISE_SYSTEM}\n\nReturn ONLY a valid JSON object matching { "description": string, "operations": [{ "op": "create" | "update" | "delete", "path": string, "search"?: string, "replace"?: string, "content"?: string }] }. Properly escape all newlines (\\n) and quotes (\\") inside JSON strings.`
    ),
    new HumanMessage(contextParts.join("\n")),
  ];

  const streamedRaw = await streamModelResponse(messages, {
    throttleMs: 90,
    signal: callbacks?.signal,
    isCancelled: callbacks?.isCancelled,
    onAbortController: callbacks?.onAbortController,
    onChunk: async (accumulated) => {
      const descMatch = accumulated.match(/"description"\s*:\s*"((?:\\.|[^"\\])*)/);
      if (callbacks?.onTextChunk) {
        const preview = descMatch
          ? descMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
          : "Analyzing requested changes and generating file patches...";
        await callbacks.onTextChunk(preview, accumulated);
      }
    },
  });

  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  let rawText = extractTextContent({ content: streamedRaw });

  // Fallback to non-streaming invoke if the stream returned empty text
  if (!rawText || !rawText.trim()) {
    console.warn("[Revise] Stream returned empty text; falling back to llm.invoke...");
    const invokeController = new AbortController();
    const onParentAbort = () => invokeController.abort();
    callbacks?.signal?.addEventListener("abort", onParentAbort, { once: true });
    const timer = setTimeout(() => invokeController.abort(), 90_000);

    try {
      const invoked = await llm.invoke(messages, {
        signal: invokeController.signal,
      });
      throwIfAborted(callbacks?.signal, callbacks?.isCancelled);
      rawText = extractTextContent(invoked);
      console.log("[Revise] llm.invoke returned chars:", rawText.length);
    } catch (invokeErr) {
      throwIfAborted(callbacks?.signal, callbacks?.isCancelled);
      console.error(
        "[Revise] llm.invoke fallback failed/timed out:",
        invokeErr?.message || invokeErr
      );
    } finally {
      clearTimeout(timer);
      callbacks?.signal?.removeEventListener("abort", onParentAbort);
    }
  }

  if (!rawText || !rawText.trim()) {
    throw new Error(
      "Revision model returned an empty response or timed out before generating output."
    );
  }

  const repaired = repairTruncatedJson(rawText);
  const validated = repaired ? RevisionResultSchema.safeParse(repaired) : null;

  if (!validated?.success && !(repaired && Array.isArray(repaired.operations))) {
    console.error(
      "[Revise Parse Debug] rawLen:",
      rawText?.length,
      "repairedNull:",
      !repaired,
      "zodErr:",
      validated?.error?.issues?.[0]
    );
    console.error("[Revise Parse Debug] rawHead:", rawText?.slice(0, 300));
    console.error("[Revise Parse Debug] rawTail:", rawText?.slice(-300));
  }

  let rawParsed;
  if (validated?.success) {
    rawParsed = validated.data;
  } else if (repaired && Array.isArray(repaired.operations)) {
    rawParsed = {
      description: repaired.description || "Applied partial revision",
      operations: repaired.operations,
    };
  } else {
    const rescued = extractOperationsFallback(rawText);
    if (rescued) {
      rawParsed = rescued;
    } else {
      console.error("[Revise Parse Failure] Length:", rawText?.length, "Tail:", rawText?.slice(-400));
      throw new Error("Revision model returned invalid or truncated output");
    }
  }

  if (rawParsed && Array.isArray(rawParsed.operations)) {
    rawParsed.operations = await Promise.all(
      rawParsed.operations.map(async (op) => {
        if (!op || typeof op !== "object") return op;
        op = stripExtraOperationFields(op);

        let opStr = String(op.op || "").trim().toLowerCase();
        if (["create", "add", "new"].includes(opStr)) op.op = "create";
        else if (["update", "edit", "modify", "patch"].includes(opStr)) op.op = "update";
        else if (["delete", "remove", "del", "rm"].includes(opStr)) op.op = "delete";

        if (op.path && typeof op.path === "string" && !op.path.startsWith("/")) {
          op.path = "/" + op.path;
        }

        if (op.content) op.content = normalizeContent(op.content);
        if (op.search) op.search = normalizeContent(op.search);
        if (op.replace) op.replace = normalizeContent(op.replace);

        const isClientFile = op.path?.startsWith("/client/");
        const normalizedOpPath = isClientFile ? op.path.replace(/^\/client/, "") : op.path;

        if (op.op === "create" && op.content) {
          const validation = await validateRevisionContent(op.content, normalizedOpPath, "create");
          op.content = validation.content;
        } else if (op.op === "update" && op.replace) {
          const validation = await validateRevisionContent(op.replace, normalizedOpPath, "update");
          op.replace = validation.content;
        }
        return op;
      })
    );
  }

  return rawParsed;
}

export async function generateSingleFileFix({
  targetFile,
  currentCode,
  errorMessage,
  stackTrace,
  allFiles,
}) {
  const isClient = targetFile.startsWith("/client/");
  const system = isClient
    ? `You are an expert React and Tailwind CSS AI Debugger.
Fix the compilation, syntax, missing-file, or runtime error in "${targetFile}".
Rules:
- Ensure all imports use valid relative paths matching the /client/ project files.
- Ensure the component has a valid default export.
- Use Tailwind CSS classes and Font Awesome icons.
- Output ONLY the complete, multi-line JavaScript/JSX code with standard newlines (\\n) and 2-space indentation. Do NOT wrap in JSON.`
    : `You are an expert Node.js, Express, and Mongoose AI Debugger.
Fix the syntax, import, route, or schema error in "${targetFile}".
Output ONLY the complete, multi-line JavaScript code with standard newlines (\\n) and 2-space indentation. Do NOT wrap in JSON.`;

  const prompt = `Target File: ${targetFile}
Error Message: ${errorMessage}
Stack Trace: ${stackTrace || "N/A"}

Available Project Files:
${Object.keys(allFiles || {}).join("\n")}

Current Content of ${targetFile}:
\`\`\`
${currentCode || "// Empty file"}
\`\`\``;

  console.log(`[LangChain Debugger] Repairing ${targetFile}...`);
  const response = await llm.invoke([
    new SystemMessage(system),
    new HumanMessage(prompt),
  ]);

  let code = normalizeContent(extractTextContent(response));
  if (!code || code.trim().length < 10) {
    throw new Error("AI Debugger returned empty or too short code");
  }

  const normalizedPath = isClient ? targetFile.replace(/^\/client/, "") : targetFile;
  const scopedPlannedFiles = isClient
    ? Object.keys(allFiles || {})
        .filter((p) => p.startsWith("/client/"))
        .map((p) => ({ path: p.replace(/^\/client/, "") }))
    : Object.keys(allFiles || {})
        .filter((p) => p.startsWith("/server/"))
        .map((p) => ({ path: p }));

  code = (
    await validateAndFixCode(code, normalizedPath, {
      layer: isClient ? "frontend" : "backend",
      allPlannedFiles: scopedPlannedFiles,
    })
  ).code;

  return code;
}

const InlineEditSchema = z.object({
  updatedFileCode: z
    .string()
    .min(1)
    .describe(
      "The complete, properly formatted multi-line updated file code with real newlines and standard indentation."
    ),
  summary: z
    .string()
    .optional()
    .default("Inline edit applied.")
    .describe("A brief 1-sentence summary of what was changed."),
});

function extractInlineEditPayload(rawText = "") {
  try {
    const { parsed } = parseJsonWithFallback(rawText);
    const candidate = parsed ? InlineEditSchema.safeParse(parsed) : null;
    if (candidate?.success) {
      return candidate.data;
    }
    if (parsed && typeof parsed.updatedFileCode === "string") {
      return {
        updatedFileCode: parsed.updatedFileCode,
        summary:
          typeof parsed.summary === "string" && parsed.summary.trim()
            ? parsed.summary
            : "Inline edit applied.",
      };
    }
  } catch {
    // Fall through to tolerant extraction below
  }

  const repaired = repairTruncatedJson(rawText);
  if (repaired && typeof repaired.updatedFileCode === "string") {
    return {
      updatedFileCode: repaired.updatedFileCode,
      summary:
        typeof repaired.summary === "string" && repaired.summary.trim()
          ? repaired.summary
          : "Inline edit applied.",
    };
  }

  // Tolerant extraction when JSON escaping inside `updatedFileCode` breaks strict/repaired JSON
  const keyIdx = rawText.search(/"updatedFileCode"\s*:\s*"/);
  if (keyIdx !== -1) {
    const afterColon = rawText.slice(keyIdx).replace(/^"updatedFileCode"\s*:\s*"/, "");
    const summaryKeyMatch = afterColon.match(/"\s*,\s*"summary"\s*:\s*"((?:\\.|[^"\\])*)"/);
    const rawCodeSlice = summaryKeyMatch
      ? afterColon.slice(0, summaryKeyMatch.index)
      : afterColon.replace(/"\s*\}\s*$/, "");

    const unescapedCode = rawCodeSlice
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");

    if (unescapedCode.trim().length >= 10) {
      return {
        updatedFileCode: unescapedCode,
        summary: summaryKeyMatch
          ? summaryKeyMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
          : "Inline edit applied.",
      };
    }
  }

  return null;
}

export async function generateInlineEdit({
  filePath,
  fullCode,
  selectedCode,
  instruction,
}) {
  const cleanPath = filePath || "/client/App.js";
  const isClient = cleanPath.startsWith("/client/");
  const normalizedPath = isClient ? cleanPath.replace(/^\/client/, "") : cleanPath;

  const baseSystem = `You are an expert Full-Stack MERN & React inline code editor.
Modify ONLY the highlighted snippet inside the provided file according to the user's instruction.
Keep all surrounding imports, exports, state, and unrelated code completely intact.
Always output the COMPLETE updated file with real newlines (\\n) and clean 2-space indentation—never minify onto one line or truncate.

Return ONLY a valid JSON object with this exact shape:
{
  "updatedFileCode": "complete updated file source code with \\n for newlines and \\" for quotes",
  "summary": "brief 1-sentence summary of what changed"
}`;

  const baseUser = `File: ${cleanPath}

Highlighted Selection to Modify:
\`\`\`
${selectedCode}
\`\`\`

User Instruction:
${instruction}

Full File Context:
\`\`\`
${fullCode}
\`\`\``;

  let lastError = null;

  for (let attempt = 1; attempt <= 2; attempt++) {
    const inlineController = new AbortController();
    const timer = setTimeout(() => inlineController.abort(), 45_000);
    let rawText = "";

    try {
      const response = await llm.invoke(
        [
          new SystemMessage(
            attempt === 1
              ? baseSystem
              : `${baseSystem}\nIMPORTANT: Your previous response was truncated or had invalid JSON escaping. Ensure all quotes inside strings are escaped as \\" and newlines as \\n, and include the entire file.`
          ),
          new HumanMessage(baseUser),
        ],
        { signal: inlineController.signal }
      );
      rawText = extractTextContent(response);
    } catch (err) {
      lastError = err;
      continue;
    } finally {
      clearTimeout(timer);
    }

    const payload = extractInlineEditPayload(rawText);

    if (
      !payload ||
      typeof payload.updatedFileCode !== "string" ||
      payload.updatedFileCode.trim().length < 10
    ) {
      lastError = new Error("Inline edit returned empty or unparseable output.");
      continue;
    }

    let updatedCode = normalizeContent(payload.updatedFileCode);

    // If the model returned only a modified snippet that fits inside fullCode, splice it cleanly
    const origNorm = typeof fullCode === "string" ? normalizeContent(fullCode) : "";
    const selNorm = typeof selectedCode === "string" ? normalizeContent(selectedCode).trim() : "";
    const looksLikeFullFile =
      /\b(import|export|function|const|class|module\.exports|app\.|router\.)\b/.test(
        updatedCode
      ) && updatedCode.length >= origNorm.length * 0.5;

    if (
      !looksLikeFullFile &&
      origNorm &&
      selNorm &&
      selNorm.length >= 10 &&
      origNorm.includes(selNorm)
    ) {
      updatedCode = origNorm.replace(selNorm, updatedCode.trim());
    }

    if (
      origNorm.length > 250 &&
      updatedCode.length < origNorm.length * 0.45
    ) {
      lastError = new Error(
        `Inline edit output appears truncated compared to the original file (${updatedCode.length} vs ${origNorm.length} chars).`
      );
      continue;
    }

    const validated = await validateAndFixCode(updatedCode, normalizedPath, {
      layer: isClient ? "frontend" : "backend",
      allPlannedFiles: [],
    });

    return {
      updatedFileCode: validated.code || updatedCode,
      summary: payload.summary || "Inline edit applied.",
    };
  }

  throw lastError || new Error("Inline edit failed after retry.");
}

// --- 5. Human-in-the-Loop Discovery & Approved Build Exports ---

export async function runDiscoveryTurn(
  { prompt, conversationHistory, currentBrief },
  callbacks = {}
) {
  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  const system = `You are Nova, VibeSite Studio's Lead Full-Stack Software Architect.
Before generating any code, refine the user's app idea in 1–2 quick, friendly turns:
1. Propose a clear initial scope (Target Users, Core Features, Detected Stack Mode, and 2–3 Optional Add-ons).
2. Ask 2–4 concise, high-impact clarifying questions (e.g., authentication needs, admin bulk upload, database preference, or optional add-ons).
3. Provide 4–6 clickable quick-reply chips in 'quickReplies' so the user can answer with one click, plus always include "You decide" and "Looks good — generate plan".
4. If the user says "you decide", "looks good", "approve", or answers your questions, set 'readyToPlan: true' and finalize the 'brief'.

Return ONLY a valid JSON object matching:
{
  "assistantReply": string,
  "quickReplies": string[],
  "readyToPlan": boolean,
  "brief": {
    "projectName": string,
    "summary": string,
    "targetUsers": string[],
    "selectedFeatures": string[],
    "optionalAddOns": string[]
  }
}`;

  const userContext = `Latest User Message: ${prompt}
Current Brief So Far: ${JSON.stringify(currentBrief || {})}
Conversation History:
${(conversationHistory || []).map((m) => `${m.role}: ${m.content}`).join("\n")}`;

  const streamedText = await streamModelResponse(
    [new SystemMessage(system), new HumanMessage(userContext)],
    {
      throttleMs: 70,
      signal: callbacks?.signal,
      isCancelled: callbacks?.isCancelled,
      onAbortController: callbacks?.onAbortController,
      onChunk: async (accumulated) => {
        if (!callbacks?.onTextChunk) return;
        const replyMatch = accumulated.match(/"assistantReply"\s*:\s*"((?:\\.|[^"\\])*)/);
        const liveReply = replyMatch
          ? replyMatch[1].replace(/\\n/g, "\n").replace(/\\"/g, '"')
          : "";
        if (liveReply) {
          await callbacks.onTextChunk(liveReply, accumulated);
        }
      },
    }
  );

  throwIfAborted(callbacks?.signal, callbacks?.isCancelled);

  const { parsed } = parseJsonWithFallback(streamedText);

  const validated = DiscoveryResponseSchema.safeParse({
    assistantReply:
      parsed.assistantReply ||
      "Let's refine your app scope. Would you like authentication, an admin dashboard, or export features?",
    quickReplies:
      Array.isArray(parsed.quickReplies) && parsed.quickReplies.length > 0
        ? parsed.quickReplies
        : ["You decide", "Looks good — generate plan"],
    readyToPlan: Boolean(parsed.readyToPlan),
    brief: {
      projectName: parsed.brief?.projectName || currentBrief?.projectName || "VibeSite App",
      summary: parsed.brief?.summary || currentBrief?.summary || prompt,
      targetUsers: Array.isArray(parsed.brief?.targetUsers)
        ? parsed.brief.targetUsers
        : currentBrief?.targetUsers || [],
      selectedFeatures: Array.isArray(parsed.brief?.selectedFeatures)
        ? parsed.brief.selectedFeatures
        : currentBrief?.selectedFeatures || [],
      optionalAddOns: Array.isArray(parsed.brief?.optionalAddOns)
        ? parsed.brief.optionalAddOns
        : currentBrief?.optionalAddOns || [],
    },
  });

  if (validated.success) {
    return validated.data;
  }

  return {
    assistantReply:
      parsed.assistantReply ||
      "I've mapped out an initial plan for your app. Ready to generate the architecture?",
    quickReplies: ["You decide", "Looks good — generate plan"],
    readyToPlan: Boolean(parsed.readyToPlan),
    brief: currentBrief || {},
  };
}

export async function planMernArchitecture(briefPrompt, callbacks = null) {
  const state = await architectNode({
    prompt: briefPrompt,
    callbacks,
  });
  return state.plan;
}

export async function buildMernFromPlan(
  plan,
  briefPrompt,
  callbacks,
  existingFiles = {}
) {
  try {
    const seededFiles = {};
    for (const [rawPath, entry] of Object.entries(existingFiles || {})) {
      const cleanPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
      const code = typeof entry === "string" ? entry : entry?.content || "";
      const hash = typeof entry === "object" ? entry?.hash : "";
      if (
        code &&
        hash !== "pending" &&
        hash !== "failed" &&
        !code.startsWith("// Planned:") &&
        !code.startsWith("// Generation stopped")
      ) {
        seededFiles[cleanPath] = code;
      }
    }

    const buildGraph = new StateGraph(MernGraphState)
      .addNode("backendBuilder", backendBuilderNode)
      .addNode("frontendBuilder", frontendBuilderNode)
      .addNode("repair", repairNode)
      .addEdge(START, "backendBuilder")
      .addEdge("backendBuilder", "frontendBuilder")
      .addConditionalEdges("frontendBuilder", routeAfterGeneration, {
        repair: "repair",
        [END]: END,
      })
      .addConditionalEdges("repair", routeAfterGeneration, {
        repair: "repair",
        [END]: END,
      })
      .compile();

    const result = await buildGraph.invoke({
      prompt: briefPrompt,
      plan,
      files: seededFiles,
      callbacks,
    });

    const files = { ...seededFiles, ...(result.files || {}) };

    if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
      const appPlanFile =
        (plan?.files || []).find(
          (f) => f.path === "/client/App.js" || f.path === "/client/App.tsx"
        ) || {
          path: "/client/App.js",
          layer: "frontend",
          description: "Main React application entry point",
        };

      try {
        if (callbacks?.onFileStart) {
          await callbacks.onFileStart(appPlanFile.path);
        }
        const generatedApp = await generateSingleFile(
          appPlanFile,
          plan || { files: [appPlanFile] },
          briefPrompt,
          files,
          callbacks
        );
        files[generatedApp.path] = generatedApp.code;
        if (callbacks?.onFileComplete) {
          await callbacks.onFileComplete(generatedApp.path, generatedApp.code);
        }
      } catch {
        files["/client/App.js"] = `import React from "react";

export default function App() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 p-8">
      <h1 className="text-2xl font-bold">${plan?.projectName || "VibeSite App"}</h1>
      <p className="text-zinc-400 mt-2">${plan?.projectDescription || briefPrompt}</p>
    </div>
  );
}
`;
      }
    }

    return {
      files,
      description: plan?.projectDescription || briefPrompt,
    };
  } catch (err) {
    if (isGenerationCancelled(err)) {
      throw new GenerationCancelledError();
    }
    throw err;
  }
}
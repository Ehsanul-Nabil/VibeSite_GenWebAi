import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage, HumanMessage } from "@langchain/core/messages";
import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
import pMap from "p-map";
import { z } from "zod";
import {
  FileCodeSchema,
  FilePlanSchema,
  RevisionResultSchema,
} from "./aiSchemas.js";
import {
  buildFileCodeSystem,
  FILE_PLAN_SYSTEM,
  REVISE_SYSTEM,
} from "./prompts.js";
import { normalizeContent } from "./contentNormalizer.js";
import { validateAndFixCode, validateRevisionContent } from "./codeValidator.js";

// --- 1. LangChain OpenRouter Client ---
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";
const MAX_CONCURRENCY = parseInt(process.env.AI_MAX_CONCURRENCY || "6", 10);

const llm = new ChatOpenAI({
  model: MODEL,
  apiKey: process.env.OPENROUTER_API_KEY,
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
  maxRetries: 2,
});

// Helper: Generate a single file using LangChain structured output
async function generateSingleFile(file, plan, prompt, alreadyGeneratedFiles) {
  const system = buildFileCodeSystem(plan.files, alreadyGeneratedFiles, {
    entities: plan.entities,
    apiEndpoints: plan.apiEndpoints,
  });

  const userMsg = `Project: ${prompt}\n\nWrite the complete, runnable code for: ${file.path}\nLayer: ${file.layer}\nPurpose: ${file.description}`;

  console.log(`[LangChain] Creating ${file.layer} file: ${file.path}...`);
  const structuredLlm = llm.withStructuredOutput(FileCodeSchema);

  const object = await structuredLlm.invoke([
    new SystemMessage(system),
    new HumanMessage(userMsg),
  ]);

  let code = normalizeContent(object.code);
  if (code.trim().length === 0) {
    throw new Error("Generated code is empty after normalization");
  }

  // Unified post-generation validation for both Frontend (/client/*) and Backend (/server/*)
  const isFrontend = file.layer === "frontend" || file.path.startsWith("/client/");
  const normalizedPath = isFrontend ? file.path.replace(/^\/client/, "") : file.path;
  const scopedPlannedFiles = isFrontend
    ? plan.files
        .filter((f) => f.layer === "frontend" || f.path.startsWith("/client/"))
        .map((f) => ({ ...f, path: f.path.replace(/^\/client/, "") }))
    : plan.files.filter((f) => f.layer === "backend" || f.path.startsWith("/server/"));

  const validation = validateAndFixCode(code, normalizedPath, {
    layer: isFrontend ? "frontend" : "backend",
    allPlannedFiles: scopedPlannedFiles,
  });
  code = validation.code;

  if (validation.warnings.length > 0) {
    console.log(
      `[Validator] Code adjustments for ${file.path}:\n  - ${validation.warnings.join("\n  - ")}`
    );
  }

  console.log(`[LangChain] Created file: ${file.path} (${code.length} chars)`);
  return { path: file.path.startsWith("/") ? file.path : `/${file.path}`, code };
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

// Node 1: Full-Stack Architect
async function architectNode(state) {
  console.log(
    `[LangGraph:Architect] Planning MERN architecture for: "${state.prompt.slice(0, 80)}..."`
  );
  const planner = llm.withStructuredOutput(FilePlanSchema);

  const plan = await planner.invoke([
    new SystemMessage(FILE_PLAN_SYSTEM),
    new HumanMessage(`Plan a web application for: ${state.prompt}`),
  ]);

  // Normalize file paths to ensure /client/ and /server/ prefixes
  plan.files = plan.files.map((f) => {
    let p = f.path.startsWith("/") ? f.path : `/${f.path}`;
    if (!p.startsWith("/client/") && !p.startsWith("/server/")) {
      p = f.layer === "backend" ? `/server${p}` : `/client${p}`;
    }
    return { ...f, path: p };
  });

  if (!plan.files.find((f) => f.path === "/client/App.js")) {
    plan.files.unshift({
      path: "/client/App.js",
      layer: "frontend",
      description: "Main React application entry point",
      exports: "default App",
      imports: ["./styles.css"],
    });
  }

  if (!plan.files.find((f) => f.path === "/client/styles.css")) {
    plan.files.push({
      path: "/client/styles.css",
      layer: "frontend",
      description: "Global CSS: Google Font import, keyframe animations, utility classes",
      exports: "none",
      imports: [],
    });
  }

  if (state.callbacks?.onPlan) {
    await state.callbacks.onPlan(plan);
  }

  return { plan };
}

// Node 2: Backend Builder (Generates MongoDB Models + Express API first)
async function backendBuilderNode(state) {
  const backendFiles = state.plan.files.filter(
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
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
        built[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        console.warn(`[LangGraph:Backend] Failed ${file.path}: ${err?.message || err}`);
        failed.push(file);
      }
    },
    { concurrency: MAX_CONCURRENCY }
  );

  return { files: built, failedFiles: failed };
}

// Node 3: Frontend Builder (Receives generated Backend files + API contract)
async function frontendBuilderNode(state) {
  const frontendFiles = state.plan.files.filter(
    (f) => f.layer === "frontend" || f.path.startsWith("/client/")
  );

  console.log(
    `[LangGraph:Frontend] Generating ${frontendFiles.length} client files: ${frontendFiles
      .map((f) => f.path)
      .join(", ")}`
  );

  const built = {};
  const failed = [...state.failedFiles];

  await pMap(
    frontendFiles,
    async (file) => {
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
        built[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        console.warn(`[LangGraph:Frontend] Failed ${file.path}: ${err?.message || err}`);
        failed.push(file);
      }
    },
    { concurrency: MAX_CONCURRENCY }
  );

  return { files: built, failedFiles: failed };
}

// Node 4: Self-Healing Repair Node (Retries any failed files up to 2 rounds)
async function repairNode(state) {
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
      try {
        if (state.callbacks?.onFileStart) {
          await state.callbacks.onFileStart(file.path);
        }
        const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
        recovered[res.path] = res.code;
        if (state.callbacks?.onFileComplete) {
          await state.callbacks.onFileComplete(res.path, res.code);
        }
      } catch (err) {
        console.warn(
          `[LangGraph:Repair] File ${file.path} failed round ${nextRound}: ${err?.message || err}`
        );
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
  const result = await mernWorkflow.invoke({ prompt, callbacks });
  const files = { ...result.files };

  if (!files["/client/App.js"]) {
    throw new Error("LangGraph AI did not generate /client/App.js entry point");
  }

  return {
    files,
    description: result.plan?.projectDescription || prompt,
  };
}

export async function reviseProject(prompt, manifest, relevantFiles, recentMessages) {
  const contextParts = [];

  contextParts.push("## Current Project Files (manifest)");
  contextParts.push("```");
  for (const f of manifest) {
    contextParts.push(`${f.path} (${f.hash}, ${f.size}B)`);
  }
  contextParts.push("```");

  if (Object.keys(relevantFiles).length > 0) {
    contextParts.push("\n## File Contents (for reference)");
    for (const [path, content] of Object.entries(relevantFiles)) {
      contextParts.push(`\n### ${path}\n\`\`\`\n${content}\n\`\`\``);
    }
  }

  if (recentMessages.length > 0) {
    contextParts.push("\n## Recent Conversation");
    for (const msg of recentMessages.slice(-3)) {
      contextParts.push(`${msg.role}: ${msg.content}`);
    }
  }

  contextParts.push(`\n## Revision Request\n${prompt}`);

  console.log("[LangChain] Revising Full-Stack MERN project...");
  const structuredRevise = llm.withStructuredOutput(RevisionResultSchema);

  const rawParsed = await structuredRevise.invoke([
    new SystemMessage(REVISE_SYSTEM),
    new HumanMessage(contextParts.join("\n")),
  ]);

  if (rawParsed && Array.isArray(rawParsed.operations)) {
    rawParsed.operations = rawParsed.operations.map((op) => {
      if (!op || typeof op !== "object") return op;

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
        const validation = validateRevisionContent(op.content, normalizedOpPath, "create");
        op.content = validation.content;
      } else if (op.op === "update" && op.replace) {
        const validation = validateRevisionContent(op.replace, normalizedOpPath, "update");
        op.replace = validation.content;
      }
      return op;
    });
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
- Do NOT return empty code.`
    : `You are an expert Node.js, Express, and Mongoose AI Debugger.
Fix the syntax, import, route, or schema error in "${targetFile}".
Return complete, runnable JavaScript code.`;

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
  const structuredFix = llm.withStructuredOutput(FileCodeSchema);
  const object = await structuredFix.invoke([
    new SystemMessage(system),
    new HumanMessage(prompt),
  ]);

  let code = normalizeContent(object.code);
  if (code.trim().length === 0) {
    throw new Error("AI Debugger returned empty code");
  }

  const normalizedPath = isClient ? targetFile.replace(/^\/client/, "") : targetFile;
  const scopedPlannedFiles = isClient
    ? Object.keys(allFiles || {})
        .filter((p) => p.startsWith("/client/"))
        .map((p) => ({ path: p.replace(/^\/client/, "") }))
    : Object.keys(allFiles || {})
        .filter((p) => p.startsWith("/server/"))
        .map((p) => ({ path: p }));

  code = validateAndFixCode(code, normalizedPath, {
    layer: isClient ? "frontend" : "backend",
    allPlannedFiles: scopedPlannedFiles,
  }).code;

  return code;
}

const InlineEditSchema = z.object({
  updatedFileCode: z
    .string()
    .describe("The complete, valid updated file code with only the highlighted selection modified."),
  summary: z
    .string()
    .describe("A brief 1-sentence summary of what was changed."),
});

export async function generateInlineEdit({
  filePath,
  fullCode,
  selectedCode,
  instruction,
}) {
  const inlineLlm = new ChatOpenAI({
    model: "google/gemini-2.5-flash",
    apiKey: process.env.OPENROUTER_API_KEY,
    configuration: {
      baseURL: "https://openrouter.ai/api/v1",
    },
  }).withStructuredOutput(InlineEditSchema);

  return inlineLlm.invoke([
    new SystemMessage(`You are an expert Full-Stack MERN & React inline code editor.
Modify ONLY the highlighted snippet inside the provided file according to the user's instruction.
Keep all surrounding imports, exports, state, and unrelated code completely intact.`),
    new HumanMessage(`File: ${filePath}

Highlighted Selection to Modify:
\`\`\`
${selectedCode}
\`\`\`

User Instruction:
${instruction}

Full File Context:
\`\`\`
${fullCode}
\`\`\``),
  ]);
}
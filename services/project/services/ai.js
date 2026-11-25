
// import { ChatOpenAI } from "@langchain/openai";
// import { SystemMessage, HumanMessage } from "@langchain/core/messages";
// import { StateGraph, Annotation, START, END } from "@langchain/langgraph";
// import pMap from "p-map";
// import { z } from "zod";
// import {
//   FilePlanSchema,
//   RevisionResultSchema,
//   DiscoveryResponseSchema,
// } from "./aiSchemas.js";
// import {
//   buildFileCodeSystem,
//   FILE_PLAN_SYSTEM,
//   REVISE_SYSTEM,
// } from "./prompts.js";
// import { normalizeContent } from "./contentNormalizer.js";
// import { validateAndFixCode, validateRevisionContent } from "./codeValidator.js";

// // --- 1. LangChain OpenRouter Client ---
// const MODEL = process.env.OPENROUTER_MODEL || "nvidia/nemotron-3.5-lightning:free";
// const MAX_CONCURRENCY = parseInt(process.env.AI_MAX_CONCURRENCY || "1", 10);

// const llm = new ChatOpenAI({
//   model: MODEL,
//   apiKey: process.env.OPENROUTER_API_KEY,
//   maxTokens: parseInt(process.env.AI_MAX_TOKENS || "8000", 10),
//   configuration: {
//     baseURL: "https://openrouter.ai/api/v1",
//   },
//   maxRetries: 2,
// });

// function extractTextContent(response) {
//   if (!response) return "";
//   let text = "";
//   if (typeof response.content === "string") {
//     text = response.content;
//   } else if (Array.isArray(response.content)) {
//     text = response.content.map((c) => c.text || "").join("\n");
//   }

//   const trimmed = text.trim();
//   // Unwrap accidental {"code": "..."} JSON envelopes if the LLM still wraps output
//   if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
//     try {
//       const parsed = JSON.parse(trimmed);
//       if (parsed && typeof parsed.code === "string") {
//         return parsed.code;
//       }
//     } catch {
//       const match = trimmed.match(/^\{\s*"code"\s*:\s*"([\s\S]*)"\s*\}$/);
//       if (match) {
//         return match[1]
//           .replace(/\\n/g, "\n")
//           .replace(/\\r/g, "\r")
//           .replace(/\\t/g, "\t")
//           .replace(/\\"/g, '"')
//           .replace(/\\\\/g, "\\");
//       }
//     }
//   }

//   return text;
// }

// // Helper: Generate a single file using direct multi-line text generation
// async function generateSingleFile(file, plan, prompt, alreadyGeneratedFiles) {
//   const system = buildFileCodeSystem(plan.files, alreadyGeneratedFiles, {
//     generationMode: plan.generationMode,
//     stackConfig: plan.stackConfig,
//     entities: plan.entities,
//     apiEndpoints: plan.apiEndpoints,
//   });

//   const layer = file.layer || (file.path.startsWith("/server/") ? "backend" : "frontend");
//   const userMsg = `Project: ${prompt}\n\nWrite the complete, runnable code for: ${file.path}\nLayer: ${layer}\nPurpose: ${file.description}`;

//   console.log(`[LangChain] Creating ${layer} file: ${file.path}...`);

//   const response = await llm.invoke([
//     new SystemMessage(
//       `${system}\n\nCRITICAL FORMATTING RULE: Output ONLY the complete, properly indented multi-line source code for ${file.path}. Use standard newline characters (\\n) and 2-space indentation. Do NOT wrap in JSON, do NOT omit newlines, and do NOT put multiple statements on one line.`
//     ),
//     new HumanMessage(userMsg),
//   ]);

//   let code = normalizeContent(extractTextContent(response));
//   if (!code || code.trim().length < 10) {
//     throw new Error("Generated code is empty or too short after normalization");
//   }

//   // Unified post-generation validation for both Frontend (/client/*) and Backend (/server/*)
//   const isFrontend = layer === "frontend" || file.path.startsWith("/client/");
//   const normalizedPath = isFrontend ? file.path.replace(/^\/client/, "") : file.path;
//   const scopedPlannedFiles = isFrontend
//     ? plan.files
//         .filter((f) => f.layer === "frontend" || f.path.startsWith("/client/"))
//         .map((f) => ({ ...f, path: f.path.replace(/^\/client/, "") }))
//     : plan.files.filter((f) => f.layer === "backend" || f.path.startsWith("/server/"));

//   const validation = await validateAndFixCode(code, normalizedPath, {
//     layer: isFrontend ? "frontend" : "backend",
//     allPlannedFiles: scopedPlannedFiles,
//   });
//   code = validation.code;

//   if (validation.warnings.length > 0) {
//     console.log(
//       `[Validator] Code adjustments for ${file.path}:\n  - ${validation.warnings.join("\n  - ")}`
//     );
//   }

//   console.log(`[LangChain] Created file: ${file.path} (${code.length} chars)`);
//   await new Promise((resolve) => setTimeout(resolve, 1500));
//   return { path: file.path.startsWith("/") ? file.path : `/${file.path}`, code };
// }

// // --- 2. LangGraph State Definition ---
// const MernGraphState = Annotation.Root({
//   prompt: Annotation(),
//   callbacks: Annotation(),
//   plan: Annotation(),
//   files: Annotation({
//     reducer: (prev, next) => ({ ...(prev || {}), ...(next || {}) }),
//     default: () => ({}),
//   }),
//   failedFiles: Annotation({
//     reducer: (_, next) => next || [],
//     default: () => [],
//   }),
//   retryRound: Annotation({
//     reducer: (_, next) => next,
//     default: () => 0,
//   }),
// });

// // --- 3. LangGraph Nodes ---

// // Node 1: Multi-Mode Software Architect (Mode A: Frontend, Mode B: MERN, Mode C: Custom Stack)
// async function architectNode(state) {
//   console.log("[LangGraph:Architect] Planning project architecture...");

//   const response = await llm.invoke([
//     new SystemMessage(
//       `${FILE_PLAN_SYSTEM}\n\nCRITICAL OUTPUT RULE: Return ONLY a single valid JSON object with these exact top-level keys:
// - "projectName" (string)
// - "projectDescription" (string)
// - "generationMode" ("frontend_only" | "fullstack_mern" | "custom_stack")
// - "isFullStack" (boolean)
// - "stackConfig" ({ "frontend": "React", "backend": "Express", "database": "MongoDB" })
// - "entities" (array of { "name": string, "collection": string, "fields": [{ "name": string, "type": string, "required": boolean }] })
// - "apiEndpoints" (array of { "method": string, "path": string, "description": string })
// - "seedData" (array of { "collection": string, "records": string[] })
// - "files" (array of { "path": string, "layer": "frontend" | "backend", "description": string })

// Do NOT wrap in markdown code fences or include any text outside the JSON.`
//     ),
//     new HumanMessage(`Create the complete project architecture plan for:\n${state.prompt}`),
//   ]);

//   let rawText = extractTextContent(response).trim();
//   rawText = rawText.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();

//   const firstBrace = rawText.indexOf("{");
//   const lastBrace = rawText.lastIndexOf("}");
//   if (firstBrace !== -1 && lastBrace !== -1) {
//     rawText = rawText.slice(firstBrace, lastBrace + 1);
//   }

//   let parsedJson;
//   try {
//     parsedJson = JSON.parse(rawText);
//   } catch (parseErr) {
//     throw new Error(`Architect returned invalid JSON (${parseErr.message}): ${rawText.slice(0, 200)}...`);
//   }

//   // Unwrap if model nested the plan under a root key (e.g., { plan: { ... } })
//   const raw = parsedJson.plan && typeof parsedJson.plan === "object" ? parsedJson.plan : parsedJson;

//   // Normalize keys & types so minor LLM naming variations pass FilePlanSchema cleanly
//   const isFullStack =
//     typeof raw.isFullStack === "boolean"
//       ? raw.isFullStack
//       : raw.generationMode !== "frontend_only";

//   const rawMode = String(raw.generationMode || "").toLowerCase().trim();
//   const normalizedMode =
//     rawMode === "frontend_only"
//       ? "frontend_only"
//       : rawMode === "custom_stack"
//         ? "custom_stack"
//         : isFullStack
//           ? "fullstack_mern"
//           : "frontend_only";

//   const normalized = {
//     projectName: raw.projectName || raw.name || raw.title || "VibeSite App",
//     projectDescription:
//       raw.projectDescription || raw.description || raw.summary || state.prompt,
//     generationMode: normalizedMode,
//     isFullStack,
//     stackConfig:
//       raw.stackConfig && typeof raw.stackConfig === "object" && !Array.isArray(raw.stackConfig)
//         ? raw.stackConfig
//         : {
//             frontend: "React + Tailwind CSS",
//             backend: isFullStack ? "Node.js + Express" : "None",
//             database: isFullStack ? "MongoDB + Mongoose" : "None",
//           },
//     entities: (raw.entities || []).map((ent) => {
//       const entName = ent.name || ent.entity || "Item";
//       return {
//         name: entName,
//         collection: ent.collection || `${entName.toLowerCase()}s`,
//         fields: (ent.fields || []).map((f) => {
//           if (typeof f === "string") {
//             const [fName, fType] = f.split(":").map((s) => s.trim());
//             return { name: fName || "field", type: fType || "String", required: false };
//           }
//           return {
//             name: f.name || "field",
//             type: f.type || "String",
//             required: Boolean(f.required),
//           };
//         }),
//       };
//     }),
//     apiEndpoints: (raw.apiEndpoints || raw.endpoints || []).map((ep) => ({
//       method: ep.method || "GET",
//       path: ep.path || "/api/items",
//       description:
//         ep.description || ep.summary || `${ep.method || "GET"} ${ep.path || "/api/items"}`,
//     })),
//     seedData: (raw.seedData || []).map((sd) => ({
//       collection: sd.collection || sd.entity?.toLowerCase() || "items",
//       records: (sd.records || sd.items || []).map((rec) =>
//         typeof rec === "string" ? rec : JSON.stringify(rec)
//       ),
//     })),
//     files: (raw.files || raw.plannedFiles || raw.fileStructure || [])
//       .map((f) => {
//         const fPath = typeof f === "string" ? f : f.path || "/client/App.js";
//         const normPath = fPath.startsWith("/") ? fPath : `/${fPath}`;
//         return {
//           path: normPath,
//           layer:
//             f.layer || (normPath.startsWith("/server/") ? "backend" : "frontend"),
//           description: f.description || f.purpose || `Implementation for ${normPath}`,
//         };
//       })
//       .filter((f) => !f.path.includes("*")),
//   };

//   const plan = FilePlanSchema.parse(normalized);

//   if (state.callbacks?.onPlan) {
//     await state.callbacks.onPlan(plan);
//   }

//   return { plan };
// }

// // Node 2: Backend Builder (Generates Server Models, Routes, & Entry Point first)
// async function backendBuilderNode(state) {
//   const plan = state.plan;
//   if (!plan || plan.generationMode === "frontend_only" || !plan.isFullStack) {
//     return { files: {}, failedFiles: [] };
//   }

//   const backendFiles = (plan.files || []).filter(
//     (f) => f.layer === "backend" || f.path.startsWith("/server/")
//   );

//   if (backendFiles.length === 0) {
//     return { files: {}, failedFiles: [] };
//   }

//   console.log(
//     `[LangGraph:Backend] Generating ${backendFiles.length} server files: ${backendFiles
//       .map((f) => f.path)
//       .join(", ")}`
//   );

//   const built = {};
//   const failed = [];

//   await pMap(
//     backendFiles,
//     async (file) => {
//       try {
//         if (state.callbacks?.onFileStart) {
//           await state.callbacks.onFileStart(file.path);
//         }
//         const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
//         built[res.path] = res.code;
//         if (state.callbacks?.onFileComplete) {
//           await state.callbacks.onFileComplete(res.path, res.code);
//         }
//       } catch (err) {
//         const msg = err?.message || String(err);
//         if (msg.includes("free-models-per-day")) {
//           throw new Error(
//             "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
//           );
//         }
//         console.warn(`[LangGraph:Backend] Failed ${file.path}: ${msg}`);
//         failed.push(file);
//       }
//     },
//     { concurrency: MAX_CONCURRENCY }
//   );

//   return { files: built, failedFiles: failed };
// }

// // Node 3: Frontend Builder (Receives generated Backend files + API contract)
// async function frontendBuilderNode(state) {
//   const frontendFiles = (state.plan.files || []).filter(
//     (f) => f.layer === "frontend" || f.path.startsWith("/client/")
//   );

//   console.log(
//     `[LangGraph:Frontend] Generating ${frontendFiles.length} client files: ${frontendFiles
//       .map((f) => f.path)
//       .join(", ")}`
//   );

//   const built = {};
//   const failed = [...(state.failedFiles || [])];

//   await pMap(
//     frontendFiles,
//     async (file) => {
//       try {
//         if (state.callbacks?.onFileStart) {
//           await state.callbacks.onFileStart(file.path);
//         }
//         const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
//         built[res.path] = res.code;
//         if (state.callbacks?.onFileComplete) {
//           await state.callbacks.onFileComplete(res.path, res.code);
//         }
//       } catch (err) {
//         const msg = err?.message || String(err);
//         if (msg.includes("free-models-per-day")) {
//           throw new Error(
//             "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
//           );
//         }
//         console.warn(`[LangGraph:Frontend] Failed ${file.path}: ${msg}`);
//         failed.push(file);
//       }
//     },
//     { concurrency: MAX_CONCURRENCY }
//   );

//   return { files: built, failedFiles: failed };
// }

// // Node 4: Self-Healing Repair Node (Retries any failed files up to 2 rounds)
// async function repairNode(state) {
//   const nextRound = state.retryRound + 1;
//   console.log(
//     `[LangGraph:Repair] Retry round ${nextRound}/2 for ${state.failedFiles.length} files: ${state.failedFiles
//       .map((f) => f.path)
//       .join(", ")}`
//   );

//   const recovered = {};
//   const stillFailed = [];

//   await pMap(
//     state.failedFiles,
//     async (file) => {
//       try {
//         if (state.callbacks?.onFileStart) {
//           await state.callbacks.onFileStart(file.path);
//         }
//         const res = await generateSingleFile(file, state.plan, state.prompt, state.files);
//         recovered[res.path] = res.code;
//         if (state.callbacks?.onFileComplete) {
//           await state.callbacks.onFileComplete(res.path, res.code);
//         }
//       } catch (err) {
//         const msg = err?.message || String(err);
//         if (msg.includes("free-models-per-day")) {
//           throw new Error(
//             "OpenRouter daily free-tier quota exceeded. Update OPENROUTER_API_KEY or switch to a non-free model in .env."
//           );
//         }
//         console.warn(`[LangGraph:Repair] File ${file.path} failed round ${nextRound}: ${msg}`);
//         stillFailed.push(file);
//       }
//     },
//     { concurrency: MAX_CONCURRENCY }
//   );

//   return { files: recovered, failedFiles: stillFailed, retryRound: nextRound };
// }

// function routeAfterGeneration(state) {
//   if (state.failedFiles.length > 0 && state.retryRound < 2) {
//     return "repair";
//   }
//   return END;
// }

// const mernWorkflow = new StateGraph(MernGraphState)
//   .addNode("architect", architectNode)
//   .addNode("backendBuilder", backendBuilderNode)
//   .addNode("frontendBuilder", frontendBuilderNode)
//   .addNode("repair", repairNode)
//   .addEdge(START, "architect")
//   .addEdge("architect", "backendBuilder")
//   .addEdge("backendBuilder", "frontendBuilder")
//   .addConditionalEdges("frontendBuilder", routeAfterGeneration, {
//     repair: "repair",
//     [END]: END,
//   })
//   .addConditionalEdges("repair", routeAfterGeneration, {
//     repair: "repair",
//     [END]: END,
//   })
//   .compile();

// // --- 4. Exported Service Functions ---

// export async function generateProject(prompt, callbacks) {
//   const result = await mernWorkflow.invoke({ prompt, callbacks });
//   const files = { ...result.files };

//   if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
//     throw new Error("LangGraph AI did not generate /client/App.js entry point");
//   }

//   return {
//     files,
//     description: result.plan?.projectDescription || prompt,
//   };
// }

// export async function resumeIncompleteProject({
//   prompt,
//   planFiles,
//   existingFiles,
//   entities = [],
//   apiEndpoints = [],
//   onFileStart,
//   onFileComplete,
// }) {
//   const isFullStack = planFiles.some(
//     (f) => f.layer === "backend" || f.path?.startsWith("/server/")
//   );

//   const plan = {
//     projectName: "Resumed Project",
//     projectDescription: prompt,
//     generationMode: isFullStack ? "fullstack_mern" : "frontend_only",
//     isFullStack,
//     entities,
//     apiEndpoints,
//     files: planFiles.filter((f) => !f.path?.includes("*")),
//   };

//   // Only generate files that are missing or still placeholders
//   const missingFiles = plan.files.filter((f) => {
//     const cleanPath = f.path.startsWith("/") ? f.path : `/${f.path}`;
//     const entry = existingFiles[cleanPath];
//     const code = typeof entry === "string" ? entry : entry?.content || "";
//     const hash = typeof entry === "object" ? entry?.hash : "";
//     return (
//       !code ||
//       hash === "pending" ||
//       hash === "failed" ||
//       code.startsWith("// Planned:") ||
//       code.startsWith("// Generation stopped")
//     );
//   });

//   // Keep already-completed files as context so new files match their imports/routes
//   const completedFiles = {};
//   for (const [p, entry] of Object.entries(existingFiles)) {
//     const code = typeof entry === "string" ? entry : entry?.content || "";
//     const hash = typeof entry === "object" ? entry?.hash : "";
//     if (
//       code &&
//       hash !== "pending" &&
//       hash !== "failed" &&
//       !code.startsWith("// Planned:") &&
//       !code.startsWith("// Generation stopped")
//     ) {
//       completedFiles[p] = code;
//     }
//   }

//   for (const file of missingFiles) {
//     if (onFileStart) await onFileStart(file.path);
//     const res = await generateSingleFile(file, plan, prompt, completedFiles);
//     completedFiles[res.path] = res.code;
//     if (onFileComplete) await onFileComplete(res.path, res.code);
//   }

//   return {
//     files: completedFiles,
//     generatedCount: missingFiles.length,
//   };
// }

// export async function reviseProject(prompt, manifest, relevantFiles, recentMessages) {
//   const contextParts = [];

//   contextParts.push("## Current Project Files (manifest)");
//   contextParts.push("```");
//   for (const f of manifest) {
//     contextParts.push(`${f.path} (${f.hash}, ${f.size}B)`);
//   }
//   contextParts.push("```");

//   if (Object.keys(relevantFiles).length > 0) {
//     contextParts.push("\n## File Contents (for reference)");
//     for (const [path, content] of Object.entries(relevantFiles)) {
//       contextParts.push(`\n### ${path}\n\`\`\`\n${content}\n\`\`\``);
//     }
//   }

//   if (recentMessages.length > 0) {
//     contextParts.push("\n## Recent Conversation");
//     for (const msg of recentMessages.slice(-3)) {
//       contextParts.push(`${msg.role}: ${msg.content}`);
//     }
//   }

//   contextParts.push(`\n## Revision Request\n${prompt}`);

//   console.log("[LangChain] Revising Full-Stack project...");
//   const structuredRevise = llm.withStructuredOutput(RevisionResultSchema, {
//     method: "functionCalling",
//   });

//   const rawParsed = await structuredRevise.invoke([
//     new SystemMessage(REVISE_SYSTEM),
//     new HumanMessage(contextParts.join("\n")),
//   ]);

//   if (rawParsed && Array.isArray(rawParsed.operations)) {
//     rawParsed.operations = await Promise.all(
//       rawParsed.operations.map(async (op) => {
//         if (!op || typeof op !== "object") return op;

//         let opStr = String(op.op || "").trim().toLowerCase();
//         if (["create", "add", "new"].includes(opStr)) op.op = "create";
//         else if (["update", "edit", "modify", "patch"].includes(opStr)) op.op = "update";
//         else if (["delete", "remove", "del", "rm"].includes(opStr)) op.op = "delete";

//         if (op.path && typeof op.path === "string" && !op.path.startsWith("/")) {
//           op.path = "/" + op.path;
//         }

//         if (op.content) op.content = normalizeContent(op.content);
//         if (op.search) op.search = normalizeContent(op.search);
//         if (op.replace) op.replace = normalizeContent(op.replace);

//         const isClientFile = op.path?.startsWith("/client/");
//         const normalizedOpPath = isClientFile ? op.path.replace(/^\/client/, "") : op.path;

//         if (op.op === "create" && op.content) {
//           const validation = await validateRevisionContent(op.content, normalizedOpPath, "create");
//           op.content = validation.content;
//         } else if (op.op === "update" && op.replace) {
//           const validation = await validateRevisionContent(op.replace, normalizedOpPath, "update");
//           op.replace = validation.content;
//         }
//         return op;
//       })
//     );
//   }

//   return rawParsed;
// }

// export async function generateSingleFileFix({
//   targetFile,
//   currentCode,
//   errorMessage,
//   stackTrace,
//   allFiles,
// }) {
//   const isClient = targetFile.startsWith("/client/");
//   const system = isClient
//     ? `You are an expert React and Tailwind CSS AI Debugger.
// Fix the compilation, syntax, missing-file, or runtime error in "${targetFile}".
// Rules:
// - Ensure all imports use valid relative paths matching the /client/ project files.
// - Ensure the component has a valid default export.
// - Use Tailwind CSS classes and Font Awesome icons.
// - Output ONLY the complete, multi-line JavaScript/JSX code with standard newlines (\\n) and 2-space indentation. Do NOT wrap in JSON.`
//     : `You are an expert Node.js, Express, and Mongoose AI Debugger.
// Fix the syntax, import, route, or schema error in "${targetFile}".
// Output ONLY the complete, multi-line JavaScript code with standard newlines (\\n) and 2-space indentation. Do NOT wrap in JSON.`;

//   const prompt = `Target File: ${targetFile}
// Error Message: ${errorMessage}
// Stack Trace: ${stackTrace || "N/A"}

// Available Project Files:
// ${Object.keys(allFiles || {}).join("\n")}

// Current Content of ${targetFile}:
// \`\`\`
// ${currentCode || "// Empty file"}
// \`\`\``;

//   console.log(`[LangChain Debugger] Repairing ${targetFile}...`);
//   const response = await llm.invoke([
//     new SystemMessage(system),
//     new HumanMessage(prompt),
//   ]);

//   let code = normalizeContent(extractTextContent(response));
//   if (!code || code.trim().length < 10) {
//     throw new Error("AI Debugger returned empty or too short code");
//   }

//   const normalizedPath = isClient ? targetFile.replace(/^\/client/, "") : targetFile;
//   const scopedPlannedFiles = isClient
//     ? Object.keys(allFiles || {})
//         .filter((p) => p.startsWith("/client/"))
//         .map((p) => ({ path: p.replace(/^\/client/, "") }))
//     : Object.keys(allFiles || {})
//         .filter((p) => p.startsWith("/server/"))
//         .map((p) => ({ path: p }));

//   code = (
//     await validateAndFixCode(code, normalizedPath, {
//       layer: isClient ? "frontend" : "backend",
//       allPlannedFiles: scopedPlannedFiles,
//     })
//   ).code;

//   return code;
// }

// const InlineEditSchema = z.object({
//   updatedFileCode: z
//     .string()
//     .describe("The complete, valid updated file code with only the highlighted selection modified."),
//   summary: z
//     .string()
//     .describe("A brief 1-sentence summary of what was changed."),
// });

// export async function generateInlineEdit({
//   filePath,
//   fullCode,
//   selectedCode,
//   instruction,
// }) {
//   const inlineLlm = llm.withStructuredOutput(InlineEditSchema, {
//     method: "functionCalling",
//   });

//   return inlineLlm.invoke([
//     new SystemMessage(`You are an expert Full-Stack MERN & React inline code editor.
// Modify ONLY the highlighted snippet inside the provided file according to the user's instruction.
// Keep all surrounding imports, exports, state, and unrelated code completely intact.`),
//     new HumanMessage(`File: ${filePath}

// Highlighted Selection to Modify:
// \`\`\`
// ${selectedCode}
// \`\`\`

// User Instruction:
// ${instruction}

// Full File Context:
// \`\`\`
// ${fullCode}
// \`\`\``),
//   ]);
// }

// // --- 5. Human-in-the-Loop Discovery & Approved Build Exports ---

// export async function runDiscoveryTurn({ prompt, conversationHistory, currentBrief }) {
//   const discoveryLlm = llm.withStructuredOutput(DiscoveryResponseSchema, {
//     method: "functionCalling",
//   });

//   const system = `You are Nova, VibeSite Studio's Lead Full-Stack Software Architect.
// Before generating any code, refine the user's app idea in 1–2 quick, friendly turns:
// 1. Propose a clear initial scope (Target Users, Core Features, Detected Stack Mode, and 2–3 Optional Add-ons).
// 2. Ask 2–4 concise, high-impact clarifying questions (e.g., authentication needs, admin bulk upload, database preference, or optional add-ons).
// 3. Provide 4–6 clickable quick-reply chips in 'quickReplies' so the user can answer with one click, plus always include "You decide" and "Looks good — generate plan".
// 4. If the user says "you decide", "looks good", "approve", or answers your questions, set 'readyToPlan: true' and finalize the 'brief'.`;

//   const userContext = `Latest User Message: ${prompt}
// Current Brief So Far: ${JSON.stringify(currentBrief || {})}
// Conversation History:
// ${(conversationHistory || []).map((m) => `${m.role}: ${m.content}`).join("\n")}`;

//   return discoveryLlm.invoke([
//     new SystemMessage(system),
//     new HumanMessage(userContext),
//   ]);
// }

// export async function planMernArchitecture(briefPrompt) {
//   const state = await architectNode({
//     prompt: briefPrompt,
//     callbacks: null,
//   });
//   return state.plan;
// }

// export async function buildMernFromPlan(plan, briefPrompt, callbacks) {
//   const buildGraph = new StateGraph(MernGraphState)
//     .addNode("backendBuilder", backendBuilderNode)
//     .addNode("frontendBuilder", frontendBuilderNode)
//     .addNode("repair", repairNode)
//     .addEdge(START, "backendBuilder")
//     .addEdge("backendBuilder", "frontendBuilder")
//     .addConditionalEdges("frontendBuilder", routeAfterGeneration, {
//       repair: "repair",
//       [END]: END,
//     })
//     .addConditionalEdges("repair", routeAfterGeneration, {
//       repair: "repair",
//       [END]: END,
//     })
//     .compile();

//   const result = await buildGraph.invoke({
//     prompt: briefPrompt,
//     plan,
//     callbacks,
//   });

//   const files = { ...result.files };
//   if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
//     throw new Error("LangGraph AI did not generate /client/App.js entry point");
//   }

//   return {
//     files,
//     description: plan?.projectDescription || briefPrompt,
//   };
// }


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

const llm = new ChatOpenAI({
  model: MODEL,
  apiKey: process.env.OPENROUTER_API_KEY,
  maxTokens: parseInt(process.env.AI_MAX_TOKENS || "16000", 10),
  configuration: {
    baseURL: "https://openrouter.ai/api/v1",
  },
  maxRetries: 2,
});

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

function sanitizeJsonLikeText(raw = "") {
  let text = String(raw).trim();
  text = text.replace(/^```(?:json)?\s*\n?/i, "").replace(/\n?```\s*$/i, "").trim();

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    text = text.slice(firstBrace, lastBrace + 1);
  }

  // Convert single-quoted string literals into valid double-quoted JSON strings
  text = text.replace(/'((?:\\.|[^'\\])*)'/g, (_, inner) => {
    const unescapedSingle = inner.replace(/\\'/g, "'");
    const escapedDouble = unescapedSingle.replace(/"/g, '\\"');
    return `"${escapedDouble}"`;
  });

  // Remove trailing commas before closing braces or brackets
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

// Helper: Generate a single file using direct multi-line text generation
async function generateSingleFile(file, plan, prompt, alreadyGeneratedFiles) {
  const system = buildFileCodeSystem(plan.files, alreadyGeneratedFiles, {
    generationMode: plan.generationMode,
    stackConfig: plan.stackConfig,
    entities: plan.entities,
    apiEndpoints: plan.apiEndpoints,
  });

  const layer = file.layer || (file.path.startsWith("/server/") ? "backend" : "frontend");
  const userMsg = `Project: ${prompt}\n\nWrite the complete, runnable code for: ${file.path}\nLayer: ${layer}\nPurpose: ${file.description}`;

  console.log(`[LangChain] Creating ${layer} file: ${file.path}...`);

  const response = await llm.invoke([
    new SystemMessage(
      `${system}\n\nCRITICAL FORMATTING RULE: Output ONLY the complete, properly indented multi-line source code for ${file.path}. Use standard newline characters (\\n) and 2-space indentation. Do NOT wrap in JSON, do NOT omit newlines, and do NOT put multiple statements on one line.`
    ),
    new HumanMessage(userMsg),
  ]);

  let code = normalizeContent(extractTextContent(response));
  if (!code || code.trim().length < 10) {
    throw new Error("Generated code is empty or too short after normalization");
  }

  // Unified post-generation validation for both Frontend (/client/*) and Backend (/server/*)
  const isFrontend = layer === "frontend" || file.path.startsWith("/client/");
  const normalizedPath = isFrontend ? file.path.replace(/^\/client/, "") : file.path;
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
      `[Validator] Code adjustments for ${file.path}:\n  - ${validation.warnings.join("\n  - ")}`
    );
  }

  console.log(`[LangChain] Created file: ${file.path} (${code.length} chars)`);
  await new Promise((resolve) => setTimeout(resolve, 1500));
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

// Node 1: Multi-Mode Software Architect (Mode A: Frontend, Mode B: MERN, Mode C: Custom Stack)
async function architectNode(state) {
  console.log("[LangGraph:Architect] Planning project architecture...");

  const response = await llm.invoke([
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

Do NOT wrap in markdown code fences or include any text outside the JSON.`
    ),
    new HumanMessage(`Create the complete project architecture plan for:\n${state.prompt}`),
  ]);

  const cleanedText = sanitizeJsonLikeText(extractTextContent(response));

  let parsedJson;
  try {
    parsedJson = JSON.parse(cleanedText);
  } catch (parseErr) {
    const repaired = repairTruncatedJson(cleanedText);
    if (repaired && typeof repaired === "object") {
      parsedJson = repaired;
    } else {
      throw new Error(
        `Architect returned invalid JSON (${parseErr.message}): ${cleanedText.slice(0, 200)}...`
      );
    }
  }

  // Unwrap if model nested the plan under a root key (e.g., { plan: { ... } })
  const raw = parsedJson.plan && typeof parsedJson.plan === "object" ? parsedJson.plan : parsedJson;

  // Normalize keys & types so minor LLM naming variations pass FilePlanSchema cleanly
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
      raw.projectDescription || raw.description || raw.summary || state.prompt,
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
          return {
            name: f.name || "field",
            type: f.type || "String",
            required: Boolean(f.required),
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

// Node 2: Backend Builder (Generates Server Models, Routes, & Entry Point first)
async function backendBuilderNode(state) {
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

// Node 3: Frontend Builder (Receives generated Backend files + API contract)
async function frontendBuilderNode(state) {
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
  const result = await mernWorkflow.invoke({ prompt, callbacks });
  const files = { ...result.files };

  if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
    throw new Error("LangGraph AI did not generate /client/App.js entry point");
  }

  return {
    files,
    description: result.plan?.projectDescription || prompt,
  };
}

export async function resumeIncompleteProject({
  prompt,
  planFiles,
  existingFiles,
  entities = [],
  apiEndpoints = [],
  onFileStart,
  onFileComplete,
}) {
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

  // Only generate files that are missing or still placeholders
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

  // Keep already-completed files as context so new files match their imports/routes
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
    if (onFileStart) await onFileStart(file.path);
    const res = await generateSingleFile(file, plan, prompt, completedFiles);
    completedFiles[res.path] = res.code;
    if (onFileComplete) await onFileComplete(res.path, res.code);
  }

  return {
    files: completedFiles,
    generatedCount: missingFiles.length,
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

  contextParts.push(
    `\n## Revision Request\n${prompt}\n\nKeep each "replace" or "content" snippet concise and properly JSON-escaped.`
  );

  console.log("[LangChain] Revising Full-Stack project...");
  const messages = [
    new SystemMessage(REVISE_SYSTEM),
    new HumanMessage(contextParts.join("\n")),
  ];

  let rawParsed;
  try {
    const structuredRevise = llm.withStructuredOutput(RevisionResultSchema, {
      method: "functionCalling",
    });
    rawParsed = await structuredRevise.invoke(messages);
  } catch (parseErr) {
    console.warn("[LangChain] Structured revision parse failed, attempting fallback...");
    const fallbackResponse = await llm.invoke([
      new SystemMessage(
        `${REVISE_SYSTEM}\n\nReturn ONLY a valid JSON object matching { "description": string, "operations": [{ "op": "create" | "update" | "delete", "path": string, "search"?: string, "replace"?: string, "content"?: string }] }. Properly escape all newlines (\\n) and quotes (\\") inside JSON strings.`
      ),
      new HumanMessage(contextParts.join("\n")),
    ]);

    const rawText = extractTextContent(fallbackResponse);
    const repaired = repairTruncatedJson(rawText);
    const validated = repaired ? RevisionResultSchema.safeParse(repaired) : null;

    if (validated?.success) {
      rawParsed = validated.data;
    } else if (repaired && Array.isArray(repaired.operations)) {
      rawParsed = {
        description: repaired.description || "Applied partial revision",
        operations: repaired.operations,
      };
    } else {
      throw new Error(
        `Revision model returned invalid/truncated output: ${parseErr.message}`
      );
    }
  }

  if (rawParsed && Array.isArray(rawParsed.operations)) {
    rawParsed.operations = await Promise.all(
      rawParsed.operations.map(async (op) => {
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
  const inlineLlm = llm.withStructuredOutput(InlineEditSchema, {
    method: "functionCalling",
  });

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

// --- 5. Human-in-the-Loop Discovery & Approved Build Exports ---

export async function runDiscoveryTurn({ prompt, conversationHistory, currentBrief }) {
  const discoveryLlm = llm.withStructuredOutput(DiscoveryResponseSchema, {
    method: "functionCalling",
  });

  const system = `You are Nova, VibeSite Studio's Lead Full-Stack Software Architect.
Before generating any code, refine the user's app idea in 1–2 quick, friendly turns:
1. Propose a clear initial scope (Target Users, Core Features, Detected Stack Mode, and 2–3 Optional Add-ons).
2. Ask 2–4 concise, high-impact clarifying questions (e.g., authentication needs, admin bulk upload, database preference, or optional add-ons).
3. Provide 4–6 clickable quick-reply chips in 'quickReplies' so the user can answer with one click, plus always include "You decide" and "Looks good — generate plan".
4. If the user says "you decide", "looks good", "approve", or answers your questions, set 'readyToPlan: true' and finalize the 'brief'.`;

  const userContext = `Latest User Message: ${prompt}
Current Brief So Far: ${JSON.stringify(currentBrief || {})}
Conversation History:
${(conversationHistory || []).map((m) => `${m.role}: ${m.content}`).join("\n")}`;

  return discoveryLlm.invoke([
    new SystemMessage(system),
    new HumanMessage(userContext),
  ]);
}

export async function planMernArchitecture(briefPrompt) {
  const state = await architectNode({
    prompt: briefPrompt,
    callbacks: null,
  });
  return state.plan;
}

export async function buildMernFromPlan(plan, briefPrompt, callbacks) {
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
    callbacks,
  });

  const files = { ...result.files };
  if (!files["/client/App.js"] && !files["/client/App.tsx"]) {
    throw new Error("LangGraph AI did not generate /client/App.js entry point");
  }

  return {
    files,
    description: plan?.projectDescription || briefPrompt,
  };
}
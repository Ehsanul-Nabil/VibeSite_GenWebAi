// // import React, { useEffect, useMemo, useRef, useState } from "react";
// // import Editor from "@monaco-editor/react";
// // import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
// // import { Sparkles } from "lucide-react";
// // import { useAnimatedCodeStream } from "../../hooks/useAnimatedCodeStream";
// // import SandboxTerminal from "./SandboxTerminal";
// // import DatabasePanel from "./DatabasePanel";

// // const getLanguage = (path) => {
// //   if (path.endsWith(".py")) return "python";
// //   if (path.endsWith(".json")) return "json";
// //   if (path.endsWith(".css")) return "css";
// //   if (path.endsWith(".ts") || path.endsWith(".tsx")) return "typescript";
// //   return "javascript";
// // };

// // export default function IdeCenterWorkspace({
// //   project,
// //   projectId,
// //   gatewayUrl,
// //   files,
// //   streamingFiles = {},
// //   isStreamConnected = false,
// //   openTabs,
// //   activeFile,
// //   centerTab,
// //   showTerminal,
// //   onSelectTab,
// //   onCloseTab,
// //   onUpdateFile,
// //   onSandboxFileChange,
// //   onApplyInlineEdit,
// //   onRestartSandboxServers,
// // }) {
// //   const editorRef = useRef(null);
// //   const streamScrollRef = useRef(null);
// //   const draggingRef = useRef(false);
// //   const [selectedSnippet, setSelectedSnippet] = useState("");
// //   const [inlineInstruction, setInlineInstruction] = useState("");
// //   const [applyingInline, setApplyingInline] = useState(false);
// //   const [terminalHeight, setTerminalHeight] = useState(240);

// //   const rawActiveCode = useMemo(() => {
// //     const entry = files?.[activeFile];
// //     if (typeof entry === "string") return entry;
// //     return entry?.content || "";
// //   }, [files, activeFile]);

// //   const isActiveStreaming = Boolean(streamingFiles?.[activeFile]);
// //   const animatedCode = useAnimatedCodeStream(rawActiveCode, isActiveStreaming);

// //   useEffect(() => {
// //     if (!isActiveStreaming || !streamScrollRef.current) return;
// //     streamScrollRef.current.scrollTop = streamScrollRef.current.scrollHeight;
// //   }, [animatedCode, isActiveStreaming]);

// //   useEffect(() => {
// //     const handleMouseMove = (e) => {
// //       if (!draggingRef.current) return;
// //       const nextHeight = window.innerHeight - e.clientY;
// //       const clamped = Math.max(120, Math.min(nextHeight, window.innerHeight * 0.7));
// //       setTerminalHeight(clamped);
// //     };

// //     const handleMouseUp = () => {
// //       draggingRef.current = false;
// //       document.body.style.cursor = "";
// //     };

// //     window.addEventListener("mousemove", handleMouseMove);
// //     window.addEventListener("mouseup", handleMouseUp);
// //     return () => {
// //       window.removeEventListener("mousemove", handleMouseMove);
// //       window.removeEventListener("mouseup", handleMouseUp);
// //       document.body.style.cursor = "";
// //     };
// //   }, []);

// //   const startResizing = (e) => {
// //     e.preventDefault();
// //     draggingRef.current = true;
// //     document.body.style.cursor = "ns-resize";
// //   };

// //   const { sandpackFiles, sandpackDeps } = useMemo(() => {
// //     const mapped = {
// //       "/public/index.html": `<!DOCTYPE html>
// // <html lang="en">
// //   <head>
// //     <meta charset="UTF-8" />
// //     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
// //     <script src="https://cdn.tailwindcss.com"></script>
// //     <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
// //     <script>window.__VIBESITE_API_BASE__ = "${gatewayUrl}/runtime/${projectId}";</script>
// //   </head>
// //   <body><div id="root"></div></body>
// // </html>`,
// //     };

// //     const hasClientPrefix = Object.keys(files || {}).some((p) => p.startsWith("/client/"));
// //     let deps = {};

// //     for (const [path, content] of Object.entries(files || {})) {
// //       if (path.startsWith("/server/")) continue;

// //       const fileContent = typeof content === "string" ? content : content?.content || "";
// //       const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

// //       if (spPath === "/package.json") {
// //         try {
// //           const parsed = JSON.parse(fileContent);
// //           deps = parsed.dependencies || {};
// //         } catch {
// //           // Ignore malformed package.json
// //         }
// //         continue;
// //       }

// //       if (spPath && spPath !== "/public/index.html") {
// //         mapped[spPath] = fileContent;
// //       }
// //     }

// //     return { sandpackFiles: mapped, sandpackDeps: deps };
// //   }, [files, projectId, gatewayUrl]);

// //   const handleInlineSubmit = async (e) => {
// //     e.preventDefault();
// //     if (!selectedSnippet || !inlineInstruction.trim()) return;
// //     setApplyingInline(true);
// //     const success = await onApplyInlineEdit(selectedSnippet, inlineInstruction);
// //     if (success) {
// //       setInlineInstruction("");
// //       setSelectedSnippet("");
// //     }
// //     setApplyingInline(false);
// //   };

// //   return (
// //     <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
// //       <div className="flex-1 overflow-hidden relative">
// //         {centerTab === "code" && (
// //           <div className="h-full flex flex-col">
// //             <div className="flex items-center bg-zinc-900 border-b border-zinc-800 overflow-x-auto">
// //               {openTabs.map((tabPath) => {
// //                 const tabStreaming = Boolean(streamingFiles?.[tabPath]);
// //                 return (
// //                   <div
// //                     key={tabPath}
// //                     onClick={() => onSelectTab(tabPath)}
// //                     className={`flex items-center gap-2 px-3 py-2 text-xs font-mono border-r border-zinc-800 cursor-pointer shrink-0 ${
// //                       activeFile === tabPath
// //                         ? "bg-zinc-950 text-indigo-300 border-t-2 border-t-indigo-500"
// //                         : "text-zinc-500 hover:text-zinc-300"
// //                     }`}
// //                   >
// //                     {tabStreaming && (
// //                       <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
// //                     )}
// //                     <span>{tabPath}</span>
// //                     <button
// //                       onClick={(e) => onCloseTab(e, tabPath)}
// //                       className="hover:text-rose-400"
// //                     >
// //                       ×
// //                     </button>
// //                   </div>
// //                 );
// //               })}
// //             </div>

// //             {selectedSnippet && !isActiveStreaming && (
// //               <form
// //                 onSubmit={handleInlineSubmit}
// //                 className="px-3 py-2 bg-indigo-950/60 border-b border-indigo-500/30 flex items-center gap-2"
// //               >
// //                 <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
// //                 <input
// //                   type="text"
// //                   value={inlineInstruction}
// //                   onChange={(e) => setInlineInstruction(e.target.value)}
// //                   placeholder="Instruct AI how to modify the selected lines..."
// //                   className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none"
// //                 />
// //                 <button
// //                   type="submit"
// //                   disabled={applyingInline}
// //                   className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
// //                 >
// //                   {applyingInline ? "Applying..." : "Apply AI Edit"}
// //                 </button>
// //               </form>
// //             )}

// //             <div className="flex-1 overflow-hidden">
// //               {isActiveStreaming ? (
// //                 <div
// //                   ref={streamScrollRef}
// //                   className="h-full overflow-auto bg-[#090d16] text-zinc-100 font-mono text-[13px] p-4 border-l-2 border-sky-400/70"
// //                 >
// //                   <div className="flex items-center justify-between text-xs text-sky-300/90 pb-2 mb-3 border-b border-zinc-800/80">
// //                     <span className="flex items-center gap-2">
// //                       <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-ping" />
// //                       Streaming {activeFile} ({isStreamConnected ? "SSE live" : "syncing..."})
// //                     </span>
// //                     <span className="text-zinc-400">{animatedCode.length} chars</span>
// //                   </div>
// //                   <pre className="whitespace-pre-wrap break-words leading-relaxed">
// //                     <code>{animatedCode}</code>
// //                     <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-sky-400 animate-pulse" />
// //                   </pre>
// //                 </div>
// //               ) : (
// //                 <Editor
// //                   height="100%"
// //                   theme="vs-dark"
// //                   path={activeFile}
// //                   language={getLanguage(activeFile)}
// //                   value={rawActiveCode}
// //                   onChange={(val) => onUpdateFile(activeFile, val ?? "")}
// //                   onMount={(editor) => {
// //                     editorRef.current = editor;
// //                     editor.onDidChangeCursorSelection(() => {
// //                       const sel = editor
// //                         .getModel()
// //                         ?.getValueInRange(editor.getSelection());
// //                       setSelectedSnippet(sel && sel.trim().length > 3 ? sel : "");
// //                     });
// //                   }}
// //                   options={{
// //                     fontSize: 13,
// //                     minimap: { enabled: false },
// //                     wordWrap: "on",
// //                     automaticLayout: true,
// //                   }}
// //                 />
// //               )}
// //             </div>
// //           </div>
// //         )}

// //         {centerTab === "preview" && (
// //           <div className="h-full w-full bg-white">
// //             {project.sandboxUrls?.frontendUrl ? (
// //               <iframe
// //                 src={project.sandboxUrls.frontendUrl}
// //                 title="VibeSite Sandbox Live Preview"
// //                 className="w-full h-full border-0"
// //               />
// //             ) : Object.keys(sandpackFiles).length > 1 ? (
// //               <SandpackProvider
// //                 template="react"
// //                 files={sandpackFiles}
// //                 customSetup={{ dependencies: sandpackDeps }}
// //                 options={{
// //                   activeFile: "/App.js",
// //                   externalResources: [
// //                     "https://cdn.tailwindcss.com",
// //                     "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
// //                   ],
// //                 }}
// //               >
// //                 <SandpackPreview
// //                   showNavigator
// //                   showRefreshButton
// //                   style={{ height: "100%", width: "100%" }}
// //                 />
// //               </SandpackProvider>
// //             ) : (
// //               <div className="h-full bg-zinc-950 text-zinc-400 flex flex-col items-center justify-center gap-2 p-6 text-center">
// //                 <Sparkles className="w-8 h-8 text-indigo-400" />
// //                 <p className="text-sm font-medium text-zinc-200">
// //                   Your live preview will appear here once generated
// //                 </p>
// //                 <p className="text-xs text-zinc-500 max-w-md">
// //                   Answer Nova&apos;s discovery questions or approve the architecture blueprint in the right panel to start building.
// //                 </p>
// //               </div>
// //             )}
// //           </div>
// //         )}

// //         {centerTab === "database" && <DatabasePanel projectId={projectId} />}
// //       </div>

// //       {/* Drag Handle + Resizable Terminal Drawer */}
// //       {showTerminal && (
// //         <>
// //           <div
// //             onMouseDown={startResizing}
// //             title="Drag up or down to resize terminal"
// //             className="h-1.5 w-full cursor-ns-resize bg-zinc-900 hover:bg-indigo-500/70 border-t border-zinc-800 transition-colors shrink-0"
// //           />
// //           <div
// //             style={{ height: `${terminalHeight}px` }}
// //             className="shrink-0 flex flex-col overflow-hidden"
// //           >
// //             <SandboxTerminal
// //               projectId={projectId}
// //               files={files}
// //               onSandboxFileChange={onSandboxFileChange}
// //               onRestartServers={onRestartSandboxServers}
// //             />
// //           </div>
// //         </>
// //       )}
// //     </main>
// //   );
// // }




// import React, { useEffect, useMemo, useRef, useState } from "react";
// import Editor from "@monaco-editor/react";
// import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
// import { Sparkles } from "lucide-react";
// import { useAnimatedCodeStream } from "../../hooks/useAnimatedCodeStream";
// import SandboxTerminal from "./SandboxTerminal";
// import DatabasePanel from "./DatabasePanel";

// const getLanguage = (path) => {
//   if (path.endsWith(".py")) return "python";
//   if (path.endsWith(".json")) return "json";
//   if (path.endsWith(".css")) return "css";
//   if (path.endsWith(".ts") || path.endsWith(".tsx")) return "typescript";
//   return "javascript";
// };

// function findServerIndex(rawFiles) {
//   const candidates = ["/server/index.js", "/server/src/index.js"];
//   for (const candidate of candidates) {
//     if (rawFiles[candidate]) {
//       return candidate;
//     }
//   }
//   return null;
// }

// function findEntryExport(mappedFiles) {
//   const candidates = [
//     "/src/App.jsx",
//     "/src/App.js",
//     "/src/App.tsx",
//     "/src/App.ts",
//     "/App.jsx",
//     "/App.tsx",
//     "/App.ts",
//   ];

//   for (const candidate of candidates) {
//     if (mappedFiles[candidate]) {
//       const rel = candidate.startsWith("/") ? `.${candidate}` : candidate;
//       return `export { default } from "${rel}";\n`;
//     }
//   }
//   return null;
// }

// export default function IdeCenterWorkspace({
//   project,
//   projectId,
//   gatewayUrl,
//   files,
//   streamingFiles = {},
//   isStreamConnected = false,
//   openTabs,
//   activeFile,
//   centerTab,
//   showTerminal,
//   onSelectTab,
//   onCloseTab,
//   onUpdateFile,
//   onSandboxFileChange,
//   onApplyInlineEdit,
//   onRestartSandboxServers,
// }) {
//   const editorRef = useRef(null);
//   const streamScrollRef = useRef(null);
//   const draggingRef = useRef(false);
//   const [selectedSnippet, setSelectedSnippet] = useState("");
//   const [inlineInstruction, setInlineInstruction] = useState("");
//   const [applyingInline, setApplyingInline] = useState(false);
//   const [terminalHeight, setTerminalHeight] = useState(240);

//   const rawActiveCode = useMemo(() => {
//     const entry = files?.[activeFile];
//     if (typeof entry === "string") return entry;
//     return entry?.content || "";
//   }, [files, activeFile]);

//   const isActiveStreaming = Boolean(streamingFiles?.[activeFile]);
//   const animatedCode = useAnimatedCodeStream(rawActiveCode, isActiveStreaming);

//   useEffect(() => {
//     if (!isActiveStreaming || !streamScrollRef.current) return;
//     streamScrollRef.current.scrollTop = streamScrollRef.current.scrollHeight;
//   }, [animatedCode, isActiveStreaming]);

//   useEffect(() => {
//     const handleMouseMove = (e) => {
//       if (!draggingRef.current) return;
//       const nextHeight = window.innerHeight - e.clientY;
//       const clamped = Math.max(120, Math.min(nextHeight, window.innerHeight * 0.7));
//       setTerminalHeight(clamped);
//     };

//     const handleMouseUp = () => {
//       draggingRef.current = false;
//       document.body.style.cursor = "";
//     };

//     window.addEventListener("mousemove", handleMouseMove);
//     window.addEventListener("mouseup", handleMouseUp);
//     return () => {
//       window.removeEventListener("mousemove", handleMouseMove);
//       window.removeEventListener("mouseup", handleMouseUp);
//       document.body.style.cursor = "";
//     };
//   }, []);

//   const startResizing = (e) => {
//     e.preventDefault();
//     draggingRef.current = true;
//     document.body.style.cursor = "ns-resize";
//   };

//   const { sandpackFiles, sandpackDeps, sandpackActiveFile } = useMemo(() => {
//     const allFiles = files || {};
//     const hasServerFolder = Object.keys(allFiles).some((p) =>
//       p.startsWith("/server/")
//     );
//     const serverIndexPath = hasServerFolder ? findServerIndex(allFiles) : null;

//     const mapped = {
//       "/public/index.html": `<!DOCTYPE html>
// <html lang="en">
//   <head>
//     <meta charset="UTF-8" />
//     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
//     <script src="https://cdn.tailwindcss.com"></script>
//     <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
//     <script>window.__VIBESITE_API_BASE__ = "${gatewayUrl}/runtime/${projectId}";</script>
//   </head>
//   <body><div id="root"></div></body>
// </html>`,
//     };

//     const hasClientPrefix = Object.keys(allFiles).some((p) =>
//       p.startsWith("/client/")
//     );
//     let deps = {};

//     for (const [path, content] of Object.entries(allFiles)) {
//       if (path.startsWith("/server/")) continue;

//       const fileContent =
//         typeof content === "string" ? content : content?.content || "";
//       const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

//       if (spPath === "/package.json") {
//         try {
//           const parsed = JSON.parse(fileContent);
//           deps = parsed.dependencies || {};
//         } catch {
//           // Ignore malformed package.json
//         }
//         continue;
//       }

//       if (spPath && spPath !== "/public/index.html" && spPath !== "/index.html") {
//         mapped[spPath] = fileContent;
//       }
//     }

//     let activeEntry = "/App.js";
//     if (!mapped["/App.js"]) {
//       const reexport = findEntryExport(mapped);
//       if (reexport) {
//         mapped["/App.js"] = reexport;
//       } else if (mapped["/src/App.js"]) {
//         activeEntry = "/src/App.js";
//       } else if (mapped["/App.jsx"]) {
//         activeEntry = "/App.jsx";
//       } else if (serverIndexPath && mapped["/index.js"]) {
//         activeEntry = "/index.js";
//       }
//     }

//     return {
//       sandpackFiles: mapped,
//       sandpackDeps: deps,
//       sandpackActiveFile: activeEntry,
//     };
//   }, [files, projectId, gatewayUrl]);

//   const handleInlineSubmit = async (e) => {
//     e.preventDefault();
//     if (!selectedSnippet || !inlineInstruction.trim()) return;
//     setApplyingInline(true);
//     const success = await onApplyInlineEdit(selectedSnippet, inlineInstruction);
//     if (success) {
//       setInlineInstruction("");
//       setSelectedSnippet("");
//     }
//     setApplyingInline(false);
//   };

//   return (
//     <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
//       <div className="flex-1 overflow-hidden relative">
//         {centerTab === "code" && (
//           <div className="h-full flex flex-col">
//             <div className="flex items-center bg-zinc-900 border-b border-zinc-800 overflow-x-auto">
//               {openTabs.map((tabPath) => {
//                 const tabStreaming = Boolean(streamingFiles?.[tabPath]);
//                 return (
//                   <div
//                     key={tabPath}
//                     onClick={() => onSelectTab(tabPath)}
//                     className={`flex items-center gap-2 px-3 py-2 text-xs font-mono border-r border-zinc-800 cursor-pointer shrink-0 ${
//                       activeFile === tabPath
//                         ? "bg-zinc-950 text-indigo-300 border-t-2 border-t-indigo-500"
//                         : "text-zinc-500 hover:text-zinc-300"
//                     }`}
//                   >
//                     {tabStreaming && (
//                       <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
//                     )}
//                     <span>{tabPath}</span>
//                     <button
//                       onClick={(e) => onCloseTab(e, tabPath)}
//                       className="hover:text-rose-400"
//                     >
//                       ×
//                     </button>
//                   </div>
//                 );
//               })}
//             </div>

//             {selectedSnippet && !isActiveStreaming && (
//               <form
//                 onSubmit={handleInlineSubmit}
//                 className="px-3 py-2 bg-indigo-950/60 border-b border-indigo-500/30 flex items-center gap-2"
//               >
//                 <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
//                 <input
//                   type="text"
//                   value={inlineInstruction}
//                   onChange={(e) => setInlineInstruction(e.target.value)}
//                   placeholder="Instruct AI how to modify the selected lines..."
//                   className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none"
//                 />
//                 <button
//                   type="submit"
//                   disabled={applyingInline}
//                   className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
//                 >
//                   {applyingInline ? "Applying..." : "Apply AI Edit"}
//                 </button>
//               </form>
//             )}

//             <div className="flex-1 overflow-hidden">
//               {isActiveStreaming ? (
//                 <div
//                   ref={streamScrollRef}
//                   className="h-full overflow-auto bg-[#090d16] text-zinc-100 font-mono text-[13px] p-4 border-l-2 border-sky-400/70"
//                 >
//                   <div className="flex items-center justify-between text-xs text-sky-300/90 pb-2 mb-3 border-b border-zinc-800/80">
//                     <span className="flex items-center gap-2">
//                       <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-ping" />
//                       Streaming {activeFile} ({isStreamConnected ? "SSE live" : "syncing..."})
//                     </span>
//                     <span className="text-zinc-400">{animatedCode.length} chars</span>
//                   </div>
//                   <pre className="whitespace-pre-wrap break-words leading-relaxed">
//                     <code>{animatedCode}</code>
//                     <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-sky-400 animate-pulse" />
//                   </pre>
//                 </div>
//               ) : (
//                 <Editor
//                   height="100%"
//                   theme="vs-dark"
//                   path={activeFile}
//                   language={getLanguage(activeFile)}
//                   value={rawActiveCode}
//                   onChange={(val) => onUpdateFile(activeFile, val ?? "")}
//                   onMount={(editor) => {
//                     editorRef.current = editor;
//                     editor.onDidChangeCursorSelection(() => {
//                       const sel = editor
//                         .getModel()
//                         ?.getValueInRange(editor.getSelection());
//                       setSelectedSnippet(sel && sel.trim().length > 3 ? sel : "");
//                     });
//                   }}
//                   options={{
//                     fontSize: 13,
//                     minimap: { enabled: false },
//                     wordWrap: "on",
//                     automaticLayout: true,
//                   }}
//                 />
//               )}
//             </div>
//           </div>
//         )}

//         {centerTab === "preview" && (
//           <div className="h-full w-full bg-white">
//             {project.sandboxUrls?.frontendUrl ? (
//               <iframe
//                 src={project.sandboxUrls.frontendUrl}
//                 title="VibeSite Sandbox Live Preview"
//                 className="w-full h-full border-0"
//               />
//             ) : Object.keys(sandpackFiles).length > 1 ? (
//               <SandpackProvider
//                 template="react"
//                 files={sandpackFiles}
//                 customSetup={{ dependencies: sandpackDeps }}
//                 options={{
//                   activeFile: sandpackActiveFile,
//                   externalResources: [
//                     "https://cdn.tailwindcss.com",
//                     "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
//                   ],
//                 }}
//               >
//                 <SandpackPreview
//                   showNavigator
//                   showRefreshButton
//                   style={{ height: "100%", width: "100%" }}
//                 />
//               </SandpackProvider>
//             ) : (
//               <div className="h-full bg-zinc-950 text-zinc-400 flex flex-col items-center justify-center gap-2 p-6 text-center">
//                 <Sparkles className="w-8 h-8 text-indigo-400" />
//                 <p className="text-sm font-medium text-zinc-200">
//                   Your live preview will appear here once generated
//                 </p>
//                 <p className="text-xs text-zinc-500 max-w-md">
//                   Answer Nova&apos;s discovery questions or approve the architecture blueprint in the right panel to start building.
//                 </p>
//               </div>
//             )}
//           </div>
//         )}

//         {centerTab === "database" && <DatabasePanel projectId={projectId} />}
//       </div>

//       {/* Drag Handle + Resizable Terminal Drawer */}
//       {showTerminal && (
//         <>
//           <div
//             onMouseDown={startResizing}
//             title="Drag up or down to resize terminal"
//             className="h-1.5 w-full cursor-ns-resize bg-zinc-900 hover:bg-indigo-500/70 border-t border-zinc-800 transition-colors shrink-0"
//           />
//           <div
//             style={{ height: `${terminalHeight}px` }}
//             className="shrink-0 flex flex-col overflow-hidden"
//           >
//             <SandboxTerminal
//               projectId={projectId}
//               files={files}
//               onSandboxFileChange={onSandboxFileChange}
//               onRestartServers={onRestartSandboxServers}
//             />
//           </div>
//         </>
//       )}
//     </main>
//   );
// }




import React, { useEffect, useMemo, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { SandpackProvider, SandpackPreview } from "@codesandbox/sandpack-react";
import { Sparkles } from "lucide-react";
import { useAnimatedCodeStream } from "../../hooks/useAnimatedCodeStream";
import SandboxTerminal from "./SandboxTerminal";
import DatabasePanel from "./DatabasePanel";

const getLanguage = (path) => {
  if (path.endsWith(".py")) return "python";
  if (path.endsWith(".json")) return "json";
  if (path.endsWith(".css")) return "css";
  if (path.endsWith(".ts") || path.endsWith(".tsx")) return "typescript";
  return "javascript";
};

function hasServerFolder(rawFiles) {
  return Object.keys(rawFiles || {}).some((p) => p.startsWith("/server/"));
}

function findServerEntry(rawFiles) {
  const candidates = ["/server/index.js", "/server/server.js", "/server/src/index.js"];
  for (const candidate of candidates) {
    if (rawFiles[candidate]) {
      return candidate;
    }
  }
  return null;
}

function findAppCandidate(mappedFiles) {
  const candidates = [
    "/src/App.jsx",
    "/src/App.js",
    "/src/App.tsx",
    "/src/App.ts",
    "/App.jsx",
    "/App.tsx",
    "/App.ts",
  ];

  for (const candidate of candidates) {
    if (mappedFiles[candidate]) {
      return candidate;
    }
  }
  return null;
}

function buildAppBridge(appCandidate) {
  const rel = appCandidate.startsWith("/") ? `.${appCandidate}` : appCandidate;
  return `import * as AppMod from "${rel}";

const ResolvedApp = AppMod.default || AppMod.App;

export default function AppBridge(props) {
  if (!ResolvedApp) {
    return (
      <div style={{ padding: 24, fontFamily: "sans-serif" }}>
        Could not find a default or App export in {rel}
      </div>
    );
  }
  return <ResolvedApp {...props} />;
}
`;
}

export default function IdeCenterWorkspace({
  project,
  projectId,
  gatewayUrl,
  files,
  streamingFiles = {},
  isStreamConnected = false,
  openTabs,
  activeFile,
  centerTab,
  showTerminal,
  onSelectTab,
  onCloseTab,
  onUpdateFile,
  onSandboxFileChange,
  onApplyInlineEdit,
  onRestartSandboxServers,
}) {
  const editorRef = useRef(null);
  const streamScrollRef = useRef(null);
  const draggingRef = useRef(false);
  const [selectedSnippet, setSelectedSnippet] = useState("");
  const [inlineInstruction, setInlineInstruction] = useState("");
  const [applyingInline, setApplyingInline] = useState(false);
  const [terminalHeight, setTerminalHeight] = useState(240);

  const rawActiveCode = useMemo(() => {
    const entry = files?.[activeFile];
    if (typeof entry === "string") return entry;
    return entry?.content || "";
  }, [files, activeFile]);

  const isActiveStreaming = Boolean(streamingFiles?.[activeFile]);
  const animatedCode = useAnimatedCodeStream(rawActiveCode, isActiveStreaming);

  useEffect(() => {
    if (!isActiveStreaming || !streamScrollRef.current) return;
    streamScrollRef.current.scrollTop = streamScrollRef.current.scrollHeight;
  }, [animatedCode, isActiveStreaming]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (!draggingRef.current) return;
      const nextHeight = window.innerHeight - e.clientY;
      const clamped = Math.max(120, Math.min(nextHeight, window.innerHeight * 0.7));
      setTerminalHeight(clamped);
    };

    const handleMouseUp = () => {
      draggingRef.current = false;
      document.body.style.cursor = "";
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
    };
  }, []);

  const startResizing = (e) => {
    e.preventDefault();
    draggingRef.current = true;
    document.body.style.cursor = "ns-resize";
  };

  const { sandpackFiles, sandpackDeps, sandpackActiveFile } = useMemo(() => {
    const allFiles = files || {};
    const serverPresent = hasServerFolder(allFiles);
    const serverEntry = serverPresent ? findServerEntry(allFiles) : null;

    const mapped = {
      "/public/index.html": `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
    <script>window.__VIBESITE_API_BASE__ = "${gatewayUrl}/runtime/${projectId}";</script>
  </head>
  <body><div id="root"></div></body>
</html>`,
    };

    const hasClientPrefix = Object.keys(allFiles).some((p) =>
      p.startsWith("/client/")
    );
    let deps = {};

    for (const [path, content] of Object.entries(allFiles)) {
      if (path.startsWith("/server/")) continue;

      const fileContent =
        typeof content === "string" ? content : content?.content || "";
      const spPath = hasClientPrefix ? path.replace(/^\/client/, "") : path;

      if (spPath === "/package.json") {
        try {
          const parsed = JSON.parse(fileContent);
          deps = parsed.dependencies || {};
        } catch {
          // Ignore malformed package.json
        }
        continue;
      }

      if (spPath && spPath !== "/public/index.html" && spPath !== "/index.html") {
        mapped[spPath] = fileContent;
      }
    }

    let activeEntry = "/App.js";
    const appCandidate = findAppCandidate(mapped);

    if (!mapped["/App.js"] && appCandidate) {
      mapped["/App.js"] = buildAppBridge(appCandidate);
      activeEntry = appCandidate;
    } else if (mapped["/src/App.js"]) {
      activeEntry = "/src/App.js";
    } else if (mapped["/App.jsx"]) {
      activeEntry = "/App.jsx";
    } else if (!appCandidate && mapped["/src/main.jsx"]) {
      activeEntry = "/src/main.jsx";
    } else if (!appCandidate && mapped["/src/main.js"]) {
      activeEntry = "/src/main.js";
    } else if (serverEntry && mapped["/index.js"]) {
      activeEntry = "/index.js";
    }

    return {
      sandpackFiles: mapped,
      sandpackDeps: deps,
      sandpackActiveFile: activeEntry,
    };
  }, [files, projectId, gatewayUrl]);

  const handleInlineSubmit = async (e) => {
    e.preventDefault();
    if (!selectedSnippet || !inlineInstruction.trim()) return;
    setApplyingInline(true);
    const success = await onApplyInlineEdit(selectedSnippet, inlineInstruction);
    if (success) {
      setInlineInstruction("");
      setSelectedSnippet("");
    }
    setApplyingInline(false);
  };

  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
      <div className="flex-1 overflow-hidden relative">
        {centerTab === "code" && (
          <div className="h-full flex flex-col">
            <div className="flex items-center bg-zinc-900 border-b border-zinc-800 overflow-x-auto">
              {openTabs.map((tabPath) => {
                const tabStreaming = Boolean(streamingFiles?.[tabPath]);
                return (
                  <div
                    key={tabPath}
                    onClick={() => onSelectTab(tabPath)}
                    className={`flex items-center gap-2 px-3 py-2 text-xs font-mono border-r border-zinc-800 cursor-pointer shrink-0 ${
                      activeFile === tabPath
                        ? "bg-zinc-950 text-indigo-300 border-t-2 border-t-indigo-500"
                        : "text-zinc-500 hover:text-zinc-300"
                    }`}
                  >
                    {tabStreaming && (
                      <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
                    )}
                    <span>{tabPath}</span>
                    <button
                      onClick={(e) => onCloseTab(e, tabPath)}
                      className="hover:text-rose-400"
                    >
                      ×
                    </button>
                  </div>
                );
              })}
            </div>

            {selectedSnippet && !isActiveStreaming && (
              <form
                onSubmit={handleInlineSubmit}
                className="px-3 py-2 bg-indigo-950/60 border-b border-indigo-500/30 flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                <input
                  type="text"
                  value={inlineInstruction}
                  onChange={(e) => setInlineInstruction(e.target.value)}
                  placeholder="Instruct AI how to modify the selected lines..."
                  className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1 text-xs text-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={applyingInline}
                  className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white"
                >
                  {applyingInline ? "Applying..." : "Apply AI Edit"}
                </button>
              </form>
            )}

            <div className="flex-1 overflow-hidden">
              {isActiveStreaming ? (
                <div
                  ref={streamScrollRef}
                  className="h-full overflow-auto bg-[#090d16] text-zinc-100 font-mono text-[13px] p-4 border-l-2 border-sky-400/70"
                >
                  <div className="flex items-center justify-between text-xs text-sky-300/90 pb-2 mb-3 border-b border-zinc-800/80">
                    <span className="flex items-center gap-2">
                      <span className="inline-block w-2 h-2 rounded-full bg-sky-400 animate-ping" />
                      Streaming {activeFile} ({isStreamConnected ? "SSE live" : "syncing..."})
                    </span>
                    <span className="text-zinc-400">{animatedCode.length} chars</span>
                  </div>
                  <pre className="whitespace-pre-wrap break-words leading-relaxed">
                    <code>{animatedCode}</code>
                    <span className="inline-block w-2 h-4 ml-0.5 align-middle bg-sky-400 animate-pulse" />
                  </pre>
                </div>
              ) : (
                <Editor
                  height="100%"
                  theme="vs-dark"
                  path={activeFile}
                  language={getLanguage(activeFile)}
                  value={rawActiveCode}
                  onChange={(val) => onUpdateFile(activeFile, val ?? "")}
                  onMount={(editor) => {
                    editorRef.current = editor;
                    editor.onDidChangeCursorSelection(() => {
                      const sel = editor
                        .getModel()
                        ?.getValueInRange(editor.getSelection());
                      setSelectedSnippet(sel && sel.trim().length > 3 ? sel : "");
                    });
                  }}
                  options={{
                    fontSize: 13,
                    minimap: { enabled: false },
                    wordWrap: "on",
                    automaticLayout: true,
                  }}
                />
              )}
            </div>
          </div>
        )}

        {centerTab === "preview" && (
          <div className="h-full w-full bg-white">
            {project.sandboxUrls?.frontendUrl ? (
              <iframe
                src={project.sandboxUrls.frontendUrl}
                title="VibeSite Sandbox Live Preview"
                className="w-full h-full border-0"
              />
            ) : Object.keys(sandpackFiles).length > 1 ? (
              <SandpackProvider
                template="react"
                files={sandpackFiles}
                customSetup={{ dependencies: sandpackDeps }}
                options={{
                  activeFile: sandpackActiveFile,
                  externalResources: [
                    "https://cdn.tailwindcss.com",
                    "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css",
                  ],
                }}
              >
                <SandpackPreview
                  showNavigator
                  showRefreshButton
                  style={{ height: "100%", width: "100%" }}
                />
              </SandpackProvider>
            ) : (
              <div className="h-full bg-zinc-950 text-zinc-400 flex flex-col items-center justify-center gap-2 p-6 text-center">
                <Sparkles className="w-8 h-8 text-indigo-400" />
                <p className="text-sm font-medium text-zinc-200">
                  Your live preview will appear here once generated
                </p>
                <p className="text-xs text-zinc-500 max-w-md">
                  Answer Nova&apos;s discovery questions or approve the architecture blueprint in the right panel to start building.
                </p>
              </div>
            )}
          </div>
        )}

        {centerTab === "database" && <DatabasePanel projectId={projectId} />}
      </div>

      {/* Drag Handle + Resizable Terminal Drawer */}
      {showTerminal && (
        <>
          <div
            onMouseDown={startResizing}
            title="Drag up or down to resize terminal"
            className="h-1.5 w-full cursor-ns-resize bg-zinc-900 hover:bg-indigo-500/70 border-t border-zinc-800 transition-colors shrink-0"
          />
          <div
            style={{ height: `${terminalHeight}px` }}
            className="shrink-0 flex flex-col overflow-hidden"
          >
            <SandboxTerminal
              projectId={projectId}
              files={files}
              onSandboxFileChange={onSandboxFileChange}
              onRestartServers={onRestartSandboxServers}
            />
          </div>
        </>
      )}
    </main>
  );
}
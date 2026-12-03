


// import React, { useCallback, useEffect, useRef, useState } from "react";
// import { useParams, useNavigate } from "react-router-dom";
// import toast from "react-hot-toast";
// import { Loader2, Check, Copy, ExternalLink, Globe, X } from "lucide-react";
// import api from "../api/api";
// import { exportProjectAsZip } from "../utils/exportProjectZip.js";
// import { useProjectStream } from "../hooks/useProjectStream";

// import IdeHeader from "../components/ide/IdeHeader";
// import IdeFileExplorer from "../components/ide/IdeFileExplorer";
// import IdeCenterWorkspace from "../components/ide/IdeCenterWorkspace";
// import IdeAgentSidebar from "../components/ide/IdeAgentSidebar";

// const GATEWAY_URL =
//   import.meta.env.VITE_SERVER_URL ||
//   import.meta.env.VITE_GATEWAY_URL ||
//   "http://localhost:3000";
// const STREAM_BASE_URL =
//   import.meta.env.VITE_PROJECT_STREAM_URL || GATEWAY_URL;
// const API_URL = `${GATEWAY_URL}/api/projects`;
// const EXECUTOR_URL = `${GATEWAY_URL}/api/executor`;

// const ACTIVE_STREAM_STATUSES = [
//   "pending",
//   "generating",
//   "testing",
//   "revising",
// ];
// const STALE_GENERATION_MS = 2 * 60 * 1000;
// const AUTO_SAVE_DELAY_MS = 3000;

// function normalizeFilePath(filePath) {
//   if (!filePath || typeof filePath !== "string") return "";
//   const trimmed = filePath.trim();
//   if (!trimmed) return "";
//   return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
// }

// export default function WorkspaceIDE() {
//   const { id: projectId } = useParams();
//   const navigate = useNavigate();
//   const syncTimerRef = useRef(null);
//   const autoSaveTimerRef = useRef(null);
//   const latestFilesRef = useRef({});
//   const hasUnsavedChangesRef = useRef(false);
//   const isSavingRef = useRef(false);
//   const manualTabPickRef = useRef(false);
//   const lastActivityRef = useRef(Date.now());

//   const [project, setProject] = useState(null);
//   const [files, setFiles] = useState({});
//   const [openTabs, setOpenTabs] = useState(["/client/App.js"]);
//   const [activeFile, setActiveFile] = useState("/client/App.js");
//   const [centerTab, setCenterTab] = useState("preview");
//   const [showTerminal, setShowTerminal] = useState(true);
//   const [autoSaveState, setAutoSaveState] = useState("idle"); // "idle" | "dirty" | "saving" | "saved"
//   const [exportingZip, setExportingZip] = useState(false);
//   const [publishing, setPublishing] = useState(false);
//   const [sendingChat, setSendingChat] = useState(false);
//   const [stoppingGeneration, setStoppingGeneration] = useState(false);

//   const [publishedUrl, setPublishedUrl] = useState("");
//   const [showPublishModal, setShowPublishModal] = useState(false);
//   const [copiedLink, setCopiedLink] = useState(false);

//   const isStreamingStatus = Boolean(
//     project && ACTIVE_STREAM_STATUSES.includes(project.status)
//   );
//   const isStreamingRef = useRef(isStreamingStatus);
//   isStreamingRef.current = isStreamingStatus;
//   latestFilesRef.current = files;

//   const markActivity = () => {
//     lastActivityRef.current = Date.now();
//   };

//   const focusGeneratedFile = useCallback((rawPath) => {
//     const cleanPath = normalizeFilePath(rawPath);
//     if (!cleanPath) return;

//     setOpenTabs((prev) => (prev.includes(cleanPath) ? prev : [...prev, cleanPath]));

//     if (!manualTabPickRef.current) {
//       setActiveFile((prevActive) => (prevActive === cleanPath ? prevActive : cleanPath));
//       setCenterTab("code");
//     }
//   }, []);

//   // Debounced sync: Code Editor -> Executor Sandbox Disk
//   const syncFilesToSandbox = useCallback(
//     (nextFiles) => {
//       if (!projectId) return;
//       clearTimeout(syncTimerRef.current);
//       syncTimerRef.current = setTimeout(() => {
//         api
//           .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: nextFiles })
//           .catch(() => {});
//       }, 800);
//     },
//     [projectId]
//   );

//   // Persist files to backend once idle for 3s when not generating
//   const flushAutoSave = useCallback(async () => {
//     if (!projectId || projectId === "undefined") return;
//     if (isStreamingRef.current) return;
//     if (!hasUnsavedChangesRef.current || isSavingRef.current) return;

//     isSavingRef.current = true;
//     setAutoSaveState("saving");
//     const filesToSave = latestFilesRef.current;
//     hasUnsavedChangesRef.current = false;

//     try {
//       await api.put(`${API_URL}/${projectId}/files`, { files: filesToSave });
//       await api
//         .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: filesToSave })
//         .catch(() => {});
//       setAutoSaveState(hasUnsavedChangesRef.current ? "dirty" : "saved");
//     } catch {
//       hasUnsavedChangesRef.current = true;
//       setAutoSaveState("dirty");
//     } finally {
//       isSavingRef.current = false;
//     }
//   }, [projectId]);

//   const scheduleAutoSave = useCallback(() => {
//     clearTimeout(autoSaveTimerRef.current);
//     hasUnsavedChangesRef.current = true;
//     setAutoSaveState("dirty");

//     if (isStreamingRef.current) return;

//     autoSaveTimerRef.current = setTimeout(() => {
//       flushAutoSave();
//     }, AUTO_SAVE_DELAY_MS);
//   }, [flushAutoSave]);

//   // Load/refresh project state from API
//   const fetchProject = async () => {
//     if (!projectId || projectId === "undefined") return;
//     try {
//       const { data } = await api.get(`${API_URL}/${projectId}`);

//       const isActive = ACTIVE_STREAM_STATUSES.includes(data.status);
//       const isStale =
//         isActive && Date.now() - lastActivityRef.current > STALE_GENERATION_MS;

//       const normalizedProject = isStale
//         ? {
//             ...data,
//             status: "failed",
//             currentFile: null,
//             error:
//               data.error ||
//               "Generation timed out or was interrupted before completion.",
//           }
//         : data;

//       setProject(normalizedProject);

//       if (data.files && Object.keys(data.files).length > 0) {
//         setFiles((prev) => {
//           if (!isActive && hasUnsavedChangesRef.current) {
//             return prev;
//           }
//           const merged = { ...data.files };
//           for (const [k, v] of Object.entries(prev)) {
//             if (
//               isActive &&
//               !isStale &&
//               typeof v === "string" &&
//               typeof merged[k] === "string" &&
//               v.length > merged[k].length
//             ) {
//               merged[k] = v;
//             }
//           }
//           return merged;
//         });

//         const currentActivePath = normalizeFilePath(normalizedProject.currentFile);
//         if (isActive && !isStale && currentActivePath && !manualTabPickRef.current) {
//           focusGeneratedFile(currentActivePath);
//           return;
//         }

//         setActiveFile((prevActive) => {
//           if (data.files[prevActive]) return prevActive;
//           const first = data.files["/client/App.js"]
//             ? "/client/App.js"
//             : data.files["/App.js"]
//             ? "/App.js"
//             : Object.keys(data.files)[0];
//           setOpenTabs((prevTabs) =>
//             prevTabs.some((t) => data.files[t])
//               ? prevTabs
//               : first
//               ? [first]
//               : prevTabs
//           );
//           return first || prevActive;
//         });
//       }
//     } catch (err) {
//       console.error("Failed to load project:", err);
//       if (err.response?.status === 401) {
//         toast.error("Session expired. Please log in again.");
//         navigate("/");
//       }
//     }
//   };

//   const { isConnected, streamingFiles } = useProjectStream({
//     projectId,
//     enabled: Boolean(projectId) && isStreamingStatus,
//     baseUrl: STREAM_BASE_URL,
//     onPlan: (data) => {
//       markActivity();
//       manualTabPickRef.current = false;
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               name: data?.name || prev.name,
//               status: "generating",
//               filesPlanned: data?.plan?.files || prev.filesPlanned,
//             }
//           : prev
//       );
//       if (data?.files && typeof data.files === "object") {
//         const plainInit = {};
//         for (const [p, entry] of Object.entries(data.files)) {
//           const cleanPath = normalizeFilePath(p);
//           if (!cleanPath) continue;
//           plainInit[cleanPath] =
//             typeof entry === "string" ? entry : entry?.content || "";
//         }
//         setFiles((prev) => ({ ...plainInit, ...prev }));
//       }
//     },
//     onStatusChange: (data) => {
//       markActivity();
//       if (data?.status === "generating" || data?.status === "revising") {
//         manualTabPickRef.current = false;
//       }
//       const nextCurrentFile =
//         data?.currentFile !== undefined
//           ? normalizeFilePath(data.currentFile) || null
//           : undefined;

//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               status: data?.status ?? prev.status,
//               currentFile:
//                 nextCurrentFile !== undefined ? nextCurrentFile : prev.currentFile,
//             }
//           : prev
//       );

//       if (
//         nextCurrentFile &&
//         ["generating", "testing", "revising"].includes(
//           data?.status || project?.status
//         )
//       ) {
//         focusGeneratedFile(nextCurrentFile);
//       }
//     },
//     onFileStart: (rawFilePath) => {
//       markActivity();
//       const filePath = normalizeFilePath(rawFilePath);
//       if (!filePath) return;
//       setProject((prev) => (prev ? { ...prev, currentFile: filePath } : prev));
//       focusGeneratedFile(filePath);
//     },
//     onFileChunk: (rawFilePath, partialContent) => {
//       markActivity();
//       const filePath = normalizeFilePath(rawFilePath);
//       if (!filePath) return;
//       setFiles((prev) => ({
//         ...prev,
//         [filePath]: partialContent,
//       }));
//       focusGeneratedFile(filePath);
//     },
//     onFileComplete: (rawFilePath, finalContent) => {
//       markActivity();
//       const filePath = normalizeFilePath(rawFilePath);
//       if (!filePath) return;
//       setFiles((prev) => ({
//         ...prev,
//         [filePath]: finalContent,
//       }));
//       setProject((prev) => {
//         if (!prev) return prev;
//         const nextGenerated = prev.filesGenerated?.includes(filePath)
//           ? prev.filesGenerated
//           : [...(prev.filesGenerated || []), filePath];
//         return {
//           ...prev,
//           currentFile: prev.currentFile === filePath ? null : prev.currentFile,
//           filesGenerated: nextGenerated,
//         };
//       });
//     },
//     onGenerationComplete: (data) => {
//       manualTabPickRef.current = false;
//       fetchProject();
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               status: data?.status || "completed",
//               currentFile: null,
//               version: data?.version ?? prev.version,
//               sandboxUrls: data?.sandboxUrls ?? prev.sandboxUrls,
//             }
//           : prev
//       );
//     },
//     onGenerationError: (data) => {
//       manualTabPickRef.current = false;
//       fetchProject();
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               status: "failed",
//               currentFile: null,
//               error: data?.error || prev.error,
//             }
//           : prev
//       );
//     },
//   });

//   const activeStreamingFiles = isStreamingStatus ? streamingFiles : {};

//   // When generation stops/completes, kick off the 3s auto-save if edits are pending
//   useEffect(() => {
//     if (!isStreamingStatus && hasUnsavedChangesRef.current) {
//       clearTimeout(autoSaveTimerRef.current);
//       autoSaveTimerRef.current = setTimeout(() => {
//         flushAutoSave();
//       }, AUTO_SAVE_DELAY_MS);
//     }
//   }, [isStreamingStatus, flushAutoSave]);

//   useEffect(() => {
//     manualTabPickRef.current = false;
//     hasUnsavedChangesRef.current = false;
//     setAutoSaveState("idle");
//     clearTimeout(autoSaveTimerRef.current);
//     clearTimeout(syncTimerRef.current);
//     lastActivityRef.current = Date.now();
//     fetchProject();
//     return () => {
//       clearTimeout(syncTimerRef.current);
//       clearTimeout(autoSaveTimerRef.current);
//     };
//   }, [projectId]);

//   useEffect(() => {
//     if (!project || !isStreamingStatus) return;
//     const pollMs = isConnected ? 6000 : 2000;
//     const interval = setInterval(fetchProject, pollMs);
//     return () => clearInterval(interval);
//   }, [project?.status, isConnected, projectId]);

//   const handleStopGeneration = async () => {
//     if (!projectId || stoppingGeneration) return;
//     setStoppingGeneration(true);
//     try {
//       await api.post(`${API_URL}/${projectId}/stop`, {});
//       manualTabPickRef.current = false;
//       await fetchProject();
//       toast.success("Generation stopped.");
//     } catch (err) {
//       manualTabPickRef.current = false;
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               status: "failed",
//               currentFile: null,
//               error:
//                 err?.response?.data?.error ||
//                 "Generation stopped by user.",
//             }
//           : prev
//       );
//       toast("Marked generation as stopped.");
//     } finally {
//       setStoppingGeneration(false);
//     }
//   };

//   const handleSelectFile = (path) => {
//     const clean = normalizeFilePath(path);
//     if (!clean) return;
//     manualTabPickRef.current = true;
//     setActiveFile(clean);
//     setCenterTab("code");
//     if (!openTabs.includes(clean)) {
//       setOpenTabs((prev) => [...prev, clean]);
//     }
//   };

//   const handleSelectTab = (path) => {
//     const clean = normalizeFilePath(path);
//     if (!clean) return;
//     manualTabPickRef.current = true;
//     setActiveFile(clean);
//   };

//   const handleCloseTab = (e, path) => {
//     e.stopPropagation();
//     const clean = normalizeFilePath(path);
//     const next = openTabs.filter((t) => t !== clean);
//     setOpenTabs(next);
//     if (activeFile === clean && next.length > 0) {
//       setActiveFile(next[next.length - 1]);
//     }
//   };

//   const handleCreateFile = () => {
//     const newPath = window.prompt(
//       "Enter new file path (e.g. /client/components/Stats.js):"
//     );
//     if (!newPath) return;
//     const clean = normalizeFilePath(newPath);
//     if (!clean) return;
//     setFiles((prev) => {
//       const next = { ...prev, [clean]: "// New file\n" };
//       latestFilesRef.current = next;
//       syncFilesToSandbox(next);
//       return next;
//     });
//     scheduleAutoSave();
//     handleSelectFile(clean);
//   };

//   const handleDeleteFile = (path) => {
//     const clean = normalizeFilePath(path);
//     setFiles((prev) => {
//       const copy = { ...prev };
//       delete copy[clean];
//       latestFilesRef.current = copy;
//       syncFilesToSandbox(copy);
//       return copy;
//     });
//     setOpenTabs((prev) => prev.filter((t) => t !== clean));
//     scheduleAutoSave();
//   };

//   const handleEditorUpdateFile = (path, content) => {
//     if (isStreamingRef.current) return;
//     const clean = normalizeFilePath(path);
//     if (!clean) return;
//     setFiles((prev) => {
//       const next = { ...prev, [clean]: content };
//       latestFilesRef.current = next;
//       syncFilesToSandbox(next);
//       return next;
//     });
//     scheduleAutoSave();
//   };

//   const handleSandboxFileChange = ({ event, path, content }) => {
//     if (!path) return;
//     const normalized = normalizeFilePath(path);
//     if (!normalized) return;

//     if (event === "unlink") {
//       setFiles((prev) => {
//         const copy = { ...prev };
//         delete copy[normalized];
//         latestFilesRef.current = copy;
//         return copy;
//       });
//       setOpenTabs((prev) => prev.filter((t) => t !== normalized));
//       scheduleAutoSave();
//     } else if (typeof content === "string") {
//       setFiles((prev) => {
//         const next = { ...prev, [normalized]: content };
//         latestFilesRef.current = next;
//         return next;
//       });
//       scheduleAutoSave();
//     }
//   };

//   const handleExportZip = async () => {
//     setExportingZip(true);
//     try {
//       await exportProjectAsZip(project, files);
//       toast.success("Full MERN project exported as ZIP!");
//     } catch (err) {
//       toast.error(err.message || "Failed to export ZIP");
//     } finally {
//       setExportingZip(false);
//     }
//   };

//   const handlePublish = async () => {
//     if (!projectId || publishing) return;
//     setPublishing(true);
//     try {
//       await flushAutoSave();
//       const { data } = await api.post(`${API_URL}/${projectId}/publish`, {});
//       const resolvedUrl =
//         data?.url ||
//         data?.publishUrl ||
//         data?.liveUrl ||
//         data?.publishedUrl ||
//         `${window.location.origin}/published/${projectId}`;

//       setPublishedUrl(resolvedUrl);
//       setCopiedLink(false);
//       setShowPublishModal(true);
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               isPublished: true,
//               publishedUrl: resolvedUrl,
//             }
//           : prev
//       );
//       toast.success("Project published!");
//     } catch (err) {
//       toast.error(
//         err?.response?.data?.error ||
//           err?.message ||
//           "Failed to publish project"
//       );
//     } finally {
//       setPublishing(false);
//     }
//   };

//   const handleCopyPublishedUrl = async () => {
//     if (!publishedUrl) return;
//     try {
//       await navigator.clipboard.writeText(publishedUrl);
//       setCopiedLink(true);
//       toast.success("Published link copied!");
//     } catch {
//       toast.error("Could not copy link automatically");
//     }
//   };

//   const handleApplyInlineEdit = async (selectedSnippet, inlineInstruction) => {
//     try {
//       const { data } = await api.post(`${API_URL}/inline-edit`, {
//         filePath: activeFile,
//         fullCode: files[activeFile] || "",
//         selectedCode: selectedSnippet,
//         instruction: inlineInstruction,
//       });
//       if (!data?.updatedFileCode) {
//         toast.error("Inline edit returned empty code");
//         return false;
//       }
//       setFiles((prev) => {
//         const next = { ...prev, [activeFile]: data.updatedFileCode };
//         latestFilesRef.current = next;
//         syncFilesToSandbox(next);
//         return next;
//       });
//       scheduleAutoSave();
//       toast.success(data.summary || "Inline AI edit applied!");
//       return true;
//     } catch (err) {
//       toast.error(err.response?.data?.message || "Inline edit failed");
//       return false;
//     }
//   };

//   const handleApproveBuild = async () => {
//     try {
//       manualTabPickRef.current = false;
//       lastActivityRef.current = Date.now();
//       await api.post(`${API_URL}/${projectId}/approve-build`, {});
//       toast.success("Building & verifying full-stack application...");
//       fetchProject();
//     } catch (err) {
//       toast.error(err.response?.data?.error || "Failed to start build");
//     }
//   };

//   const handleSendChat = async (rawText) => {
//     const text = rawText.trim();
//     if (!text) return;
//     setSendingChat(true);

//     try {
//       if (project?.status === "clarifying") {
//         const { data } = await api.post(`${API_URL}/${projectId}/refine`, {
//           answer: text,
//         });
//         setProject(data);
//       } else {
//         manualTabPickRef.current = false;
//         lastActivityRef.current = Date.now();
//         await api.post(`${API_URL}/${projectId}/revise`, {
//           prompt: text,
//         });
//         fetchProject();
//       }
//     } catch (err) {
//       toast.error(err.response?.data?.error || "Message failed");
//     } finally {
//       setSendingChat(false);
//     }
//   };

//   const handleRestartSandboxServers = async () => {
//     try {
//       await api.post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files });
//       await api.post(`${EXECUTOR_URL}/sandboxes/${projectId}/start`, {
//         hasServer: Object.keys(files).some((p) => p.startsWith("/server/")),
//         hasClient: Object.keys(files).some((p) => p.startsWith("/client/")),
//       });
//       toast.success("Workspace synced & local environment ready");
//     } catch (err) {
//       const msg = err.response?.data?.error || err.message || "";
//       if (/container offline|docker/i.test(msg)) {
//         toast.success("Workspace synced for local terminal execution");
//         return;
//       }
//       toast.error(msg || "Failed to sync workspace");
//     }
//   };

//   if (!project) {
//     return (
//       <div className="h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center gap-2">
//         <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
//         <span>Loading VibeSite 2.0 Studio...</span>
//       </div>
//     );
//   }

//   return (
//     <div className="h-screen w-screen overflow-hidden flex flex-col bg-zinc-950 text-zinc-100 select-none">
//       <IdeHeader
//         project={project}
//         centerTab={centerTab}
//         setCenterTab={setCenterTab}
//         showTerminal={showTerminal}
//         setShowTerminal={setShowTerminal}
//         autoSaveState={autoSaveState}
//         exportingZip={exportingZip}
//         hasFiles={Object.keys(files).length > 0}
//         onExportZip={handleExportZip}
//         onPublish={handlePublish}
//       />

//       <div className="flex-1 flex overflow-hidden">
//         <IdeFileExplorer
//           files={files}
//           filesGenerated={project.filesGenerated || []}
//           currentFile={isStreamingStatus ? project.currentFile : null}
//           streamingFiles={activeStreamingFiles}
//           isActiveStream={isStreamingStatus}
//           activeFile={activeFile}
//           centerTab={centerTab}
//           onSelectFile={handleSelectFile}
//           onCreateFile={handleCreateFile}
//           onDeleteFile={handleDeleteFile}
//         />

//         <IdeCenterWorkspace
//           project={project}
//           projectId={projectId}
//           gatewayUrl={GATEWAY_URL}
//           files={files}
//           streamingFiles={activeStreamingFiles}
//           isActiveStream={isStreamingStatus}
//           isStreamConnected={isConnected}
//           openTabs={openTabs}
//           activeFile={activeFile}
//           centerTab={centerTab}
//           showTerminal={showTerminal}
//           onSelectTab={handleSelectTab}
//           onCloseTab={handleCloseTab}
//           onUpdateFile={handleEditorUpdateFile}
//           onSandboxFileChange={handleSandboxFileChange}
//           onApplyInlineEdit={handleApplyInlineEdit}
//           onRestartSandboxServers={handleRestartSandboxServers}
//         />

//         <IdeAgentSidebar
//           project={project}
//           sendingChat={sendingChat}
//           stopping={stoppingGeneration}
//           onSendChat={handleSendChat}
//           onStopGeneration={handleStopGeneration}
//           onApproveBuild={handleApproveBuild}
//         />
//       </div>

//       {/* Published Link Modal */}
//       {showPublishModal && (
//         <div
//           className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
//           onClick={() => setShowPublishModal(false)}
//         >
//           <div
//             className="w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-800 p-5 shadow-2xl space-y-4 select-text"
//             onClick={(e) => e.stopPropagation()}
//           >
//             <div className="flex items-start justify-between gap-3">
//               <div className="flex items-center gap-2.5">
//                 <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
//                   <Globe className="w-4 h-4" />
//                 </div>
//                 <div>
//                   <h2 className="text-sm font-semibold text-white">
//                     Project Published
//                   </h2>
//                   <p className="text-xs text-zinc-400">
//                     {project?.name || "Your project"} is now marked as published.
//                   </p>
//                 </div>
//               </div>

//               <button
//                 type="button"
//                 onClick={() => setShowPublishModal(false)}
//                 className="text-zinc-400 hover:text-white p-1 rounded-lg transition"
//                 aria-label="Close publish modal"
//               >
//                 <X className="w-4 h-4" />
//               </button>
//             </div>

//             <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2">
//               <input
//                 type="text"
//                 readOnly
//                 value={publishedUrl}
//                 onFocus={(e) => e.target.select()}
//                 className="flex-1 bg-transparent px-2 text-xs font-mono text-zinc-200 focus:outline-none"
//               />
//               <button
//                 type="button"
//                 onClick={handleCopyPublishedUrl}
//                 className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white flex items-center gap-1.5 transition shrink-0"
//               >
//                 {copiedLink ? (
//                   <>
//                     <Check className="w-3.5 h-3.5 text-emerald-400" />
//                     <span>Copied</span>
//                   </>
//                 ) : (
//                   <>
//                     <Copy className="w-3.5 h-3.5" />
//                     <span>Copy</span>
//                   </>
//                 )}
//               </button>
//             </div>

//             <div className="flex items-center justify-end gap-2 pt-1">
//               <button
//                 type="button"
//                 onClick={() => setShowPublishModal(false)}
//                 className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300 transition"
//               >
//                 Done
//               </button>
//               <a
//                 href={publishedUrl}
//                 target="_blank"
//                 rel="noopener noreferrer"
//                 className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
//               >
//                 <span>Open Link</span>
//                 <ExternalLink className="w-3.5 h-3.5" />
//               </a>
//             </div>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Loader2,
  Check,
  Copy,
  ExternalLink,
  Globe,
  X,
  Radio,
} from "lucide-react";
import api from "../api/api";
import { exportProjectAsZip } from "../utils/exportProjectZip.js";
import { useProjectStream } from "../hooks/useProjectStream";

import IdeHeader from "../components/ide/IdeHeader";
import IdeFileExplorer from "../components/ide/IdeFileExplorer";
import IdeCenterWorkspace from "../components/ide/IdeCenterWorkspace";
import IdeAgentSidebar from "../components/ide/IdeAgentSidebar";

const GATEWAY_URL =
  import.meta.env.VITE_SERVER_URL ||
  import.meta.env.VITE_GATEWAY_URL ||
  "http://localhost:3000";
const STREAM_BASE_URL =
  import.meta.env.VITE_PROJECT_STREAM_URL || GATEWAY_URL;
const API_URL = `${GATEWAY_URL}/api/projects`;
const EXECUTOR_URL = `${GATEWAY_URL}/api/executor`;

const ACTIVE_STREAM_STATUSES = [
  "pending",
  "generating",
  "testing",
  "revising",
];
const STALE_GENERATION_MS = 2 * 60 * 1000;
const AUTO_SAVE_DELAY_MS = 3000;

function normalizeFilePath(filePath) {
  if (!filePath || typeof filePath !== "string") return "";
  const trimmed = filePath.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

export default function WorkspaceIDE() {
  const { id: projectId } = useParams();
  const navigate = useNavigate();
  const syncTimerRef = useRef(null);
  const autoSaveTimerRef = useRef(null);
  const latestFilesRef = useRef({});
  const hasUnsavedChangesRef = useRef(false);
  const isSavingRef = useRef(false);
  const manualTabPickRef = useRef(false);
  const lastActivityRef = useRef(Date.now());

  const [project, setProject] = useState(null);
  const [files, setFiles] = useState({});
  const [openTabs, setOpenTabs] = useState(["/client/App.js"]);
  const [activeFile, setActiveFile] = useState("/client/App.js");
  const [centerTab, setCenterTab] = useState("preview");
  const [showTerminal, setShowTerminal] = useState(true);
  const [followActiveFile, setFollowActiveFile] = useState(true);
  const [autoSaveState, setAutoSaveState] = useState("idle"); // "idle" | "dirty" | "saving" | "saved"
  const [exportingZip, setExportingZip] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const [stoppingGeneration, setStoppingGeneration] = useState(false);

  const [publishedUrl, setPublishedUrl] = useState("");
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const isStreamingStatus = Boolean(
    project && ACTIVE_STREAM_STATUSES.includes(project.status)
  );
  const isStreamingRef = useRef(isStreamingStatus);
  isStreamingRef.current = isStreamingStatus;
  latestFilesRef.current = files;

  const markActivity = () => {
    lastActivityRef.current = Date.now();
  };

  const setAutoFollowMode = useCallback((enabled) => {
    manualTabPickRef.current = !enabled;
    setFollowActiveFile(enabled);
  }, []);

  const focusGeneratedFile = useCallback(
    (rawPath) => {
      const cleanPath = normalizeFilePath(rawPath);
      if (!cleanPath) return;

      setOpenTabs((prev) =>
        prev.includes(cleanPath) ? prev : [...prev, cleanPath]
      );

      if (followActiveFile && !manualTabPickRef.current) {
        setActiveFile((prevActive) =>
          prevActive === cleanPath ? prevActive : cleanPath
        );
        setCenterTab("code");
      }
    },
    [followActiveFile]
  );

  // Debounced sync: Code Editor -> Executor Sandbox Disk
  const syncFilesToSandbox = useCallback(
    (nextFiles) => {
      if (!projectId) return;
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = setTimeout(() => {
        api
          .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: nextFiles })
          .catch(() => {});
      }, 800);
    },
    [projectId]
  );

  // Persist files to backend once idle for 3s when not generating
  const flushAutoSave = useCallback(async () => {
    if (!projectId || projectId === "undefined") return;
    if (isStreamingRef.current) return;
    if (!hasUnsavedChangesRef.current || isSavingRef.current) return;

    isSavingRef.current = true;
    setAutoSaveState("saving");
    const filesToSave = latestFilesRef.current;
    hasUnsavedChangesRef.current = false;

    try {
      await api.put(`${API_URL}/${projectId}/files`, { files: filesToSave });
      await api
        .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: filesToSave })
        .catch(() => {});
      setAutoSaveState(hasUnsavedChangesRef.current ? "dirty" : "saved");
    } catch {
      hasUnsavedChangesRef.current = true;
      setAutoSaveState("dirty");
    } finally {
      isSavingRef.current = false;
    }
  }, [projectId]);

  const scheduleAutoSave = useCallback(() => {
    clearTimeout(autoSaveTimerRef.current);
    hasUnsavedChangesRef.current = true;
    setAutoSaveState("dirty");

    if (isStreamingRef.current) return;

    autoSaveTimerRef.current = setTimeout(() => {
      flushAutoSave();
    }, AUTO_SAVE_DELAY_MS);
  }, [flushAutoSave]);

  // Load/refresh project state from API
  const fetchProject = async () => {
    if (!projectId || projectId === "undefined") return;
    try {
      const { data } = await api.get(`${API_URL}/${projectId}`);

      const isActive = ACTIVE_STREAM_STATUSES.includes(data.status);
      const isStale =
        isActive && Date.now() - lastActivityRef.current > STALE_GENERATION_MS;

      const normalizedProject = isStale
        ? {
            ...data,
            status: "failed",
            currentFile: null,
            error:
              data.error ||
              "Generation timed out or was interrupted before completion.",
          }
        : data;

      setProject(normalizedProject);

      if (data.files && Object.keys(data.files).length > 0) {
        setFiles((prev) => {
          if (!isActive && hasUnsavedChangesRef.current) {
            return prev;
          }
          const merged = { ...data.files };
          for (const [k, v] of Object.entries(prev)) {
            if (
              isActive &&
              !isStale &&
              typeof v === "string" &&
              typeof merged[k] === "string" &&
              v.length > merged[k].length
            ) {
              merged[k] = v;
            }
          }
          return merged;
        });

        const currentActivePath = normalizeFilePath(
          normalizedProject.currentFile
        );
        if (
          isActive &&
          !isStale &&
          currentActivePath &&
          followActiveFile &&
          !manualTabPickRef.current
        ) {
          focusGeneratedFile(currentActivePath);
          return;
        }

        setActiveFile((prevActive) => {
          if (data.files[prevActive]) return prevActive;
          const first = data.files["/client/App.js"]
            ? "/client/App.js"
            : data.files["/App.js"]
            ? "/App.js"
            : Object.keys(data.files)[0];
          setOpenTabs((prevTabs) =>
            prevTabs.some((t) => data.files[t])
              ? prevTabs
              : first
              ? [first]
              : prevTabs
          );
          return first || prevActive;
        });
      }
    } catch (err) {
      console.error("Failed to load project:", err);
      if (err.response?.status === 401) {
        toast.error("Session expired. Please log in again.");
        navigate("/");
      }
    }
  };

  const { isConnected, streamingFiles } = useProjectStream({
    projectId,
    enabled: Boolean(projectId) && isStreamingStatus,
    baseUrl: STREAM_BASE_URL,
    onPlan: (data) => {
      markActivity();
      setAutoFollowMode(true);
      setProject((prev) =>
        prev
          ? {
              ...prev,
              name: data?.name || prev.name,
              status: "generating",
              filesPlanned: data?.plan?.files || prev.filesPlanned,
            }
          : prev
      );
      if (data?.files && typeof data.files === "object") {
        const plainInit = {};
        for (const [p, entry] of Object.entries(data.files)) {
          const cleanPath = normalizeFilePath(p);
          if (!cleanPath) continue;
          plainInit[cleanPath] =
            typeof entry === "string" ? entry : entry?.content || "";
        }
        setFiles((prev) => ({ ...plainInit, ...prev }));
      }
    },
    onStatusChange: (data) => {
      markActivity();
      if (data?.status === "generating" || data?.status === "revising") {
        setAutoFollowMode(true);
      }
      const nextCurrentFile =
        data?.currentFile !== undefined
          ? normalizeFilePath(data.currentFile) || null
          : undefined;

      setProject((prev) =>
        prev
          ? {
              ...prev,
              status: data?.status ?? prev.status,
              currentFile:
                nextCurrentFile !== undefined ? nextCurrentFile : prev.currentFile,
            }
          : prev
      );

      if (
        nextCurrentFile &&
        ["generating", "testing", "revising"].includes(
          data?.status || project?.status
        )
      ) {
        focusGeneratedFile(nextCurrentFile);
      }
    },
    onFileStart: (rawFilePath) => {
      markActivity();
      const filePath = normalizeFilePath(rawFilePath);
      if (!filePath) return;
      setProject((prev) => (prev ? { ...prev, currentFile: filePath } : prev));
      focusGeneratedFile(filePath);
    },
    onFileChunk: (rawFilePath, partialContent) => {
      markActivity();
      const filePath = normalizeFilePath(rawFilePath);
      if (!filePath) return;
      setFiles((prev) => ({
        ...prev,
        [filePath]: partialContent,
      }));
      focusGeneratedFile(filePath);
    },
    onFileComplete: (rawFilePath, finalContent) => {
      markActivity();
      const filePath = normalizeFilePath(rawFilePath);
      if (!filePath) return;
      setFiles((prev) => ({
        ...prev,
        [filePath]: finalContent,
      }));
      setProject((prev) => {
        if (!prev) return prev;
        const nextGenerated = prev.filesGenerated?.includes(filePath)
          ? prev.filesGenerated
          : [...(prev.filesGenerated || []), filePath];
        return {
          ...prev,
          currentFile: prev.currentFile === filePath ? null : prev.currentFile,
          filesGenerated: nextGenerated,
        };
      });
    },
    onGenerationComplete: (data) => {
      setAutoFollowMode(true);
      fetchProject();
      setProject((prev) =>
        prev
          ? {
              ...prev,
              status: data?.status || "completed",
              currentFile: null,
              version: data?.version ?? prev.version,
              sandboxUrls: data?.sandboxUrls ?? prev.sandboxUrls,
            }
          : prev
      );
    },
    onGenerationError: (data) => {
      setAutoFollowMode(true);
      fetchProject();
      setProject((prev) =>
        prev
          ? {
              ...prev,
              status: "failed",
              currentFile: null,
              error: data?.error || prev.error,
            }
          : prev
      );
    },
  });

  const activeStreamingFiles = isStreamingStatus ? streamingFiles : {};

  const handleResumeAutoFollow = useCallback(() => {
    setAutoFollowMode(true);

    const streamingKeys = Object.keys(activeStreamingFiles || {});
    const targetPath = normalizeFilePath(
      project?.currentFile || streamingKeys[streamingKeys.length - 1] || ""
    );

    if (targetPath) {
      setOpenTabs((prev) =>
        prev.includes(targetPath) ? prev : [...prev, targetPath]
      );
      setActiveFile(targetPath);
      setCenterTab("code");
    }
  }, [activeStreamingFiles, project?.currentFile, setAutoFollowMode]);

  // When generation stops/completes, kick off the 3s auto-save if edits are pending
  useEffect(() => {
    if (!isStreamingStatus && hasUnsavedChangesRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = setTimeout(() => {
        flushAutoSave();
      }, AUTO_SAVE_DELAY_MS);
    }
  }, [isStreamingStatus, flushAutoSave]);

  useEffect(() => {
    setAutoFollowMode(true);
    hasUnsavedChangesRef.current = false;
    setAutoSaveState("idle");
    clearTimeout(autoSaveTimerRef.current);
    clearTimeout(syncTimerRef.current);
    lastActivityRef.current = Date.now();
    fetchProject();
    return () => {
      clearTimeout(syncTimerRef.current);
      clearTimeout(autoSaveTimerRef.current);
    };
  }, [projectId, setAutoFollowMode]);

  useEffect(() => {
    if (!project || !isStreamingStatus) return;
    const pollMs = isConnected ? 6000 : 2000;
    const interval = setInterval(fetchProject, pollMs);
    return () => clearInterval(interval);
  }, [project?.status, isConnected, projectId]);

  const handleStopGeneration = async () => {
    if (!projectId || stoppingGeneration) return;
    setStoppingGeneration(true);
    try {
      await api.post(`${API_URL}/${projectId}/stop`, {});
      setAutoFollowMode(true);
      await fetchProject();
      toast.success("Generation stopped.");
    } catch (err) {
      setAutoFollowMode(true);
      setProject((prev) =>
        prev
          ? {
              ...prev,
              status: "failed",
              currentFile: null,
              error:
                err?.response?.data?.error ||
                "Generation stopped by user.",
            }
          : prev
      );
      toast("Marked generation as stopped.");
    } finally {
      setStoppingGeneration(false);
    }
  };

  const handleSelectFile = (path) => {
    const clean = normalizeFilePath(path);
    if (!clean) return;
    setAutoFollowMode(false);
    setActiveFile(clean);
    setCenterTab("code");
    if (!openTabs.includes(clean)) {
      setOpenTabs((prev) => [...prev, clean]);
    }
  };

  const handleSelectTab = (path) => {
    const clean = normalizeFilePath(path);
    if (!clean) return;
    setAutoFollowMode(false);
    setActiveFile(clean);
  };

  const handleCloseTab = (e, path) => {
    e.stopPropagation();
    const clean = normalizeFilePath(path);
    const next = openTabs.filter((t) => t !== clean);
    setOpenTabs(next);
    if (activeFile === clean && next.length > 0) {
      setActiveFile(next[next.length - 1]);
    }
  };

  const handleCreateFile = () => {
    const newPath = window.prompt(
      "Enter new file path (e.g. /client/components/Stats.js):"
    );
    if (!newPath) return;
    const clean = normalizeFilePath(newPath);
    if (!clean) return;
    setFiles((prev) => {
      const next = { ...prev, [clean]: "// New file\n" };
      latestFilesRef.current = next;
      syncFilesToSandbox(next);
      return next;
    });
    scheduleAutoSave();
    handleSelectFile(clean);
  };

  const handleDeleteFile = (path) => {
    const clean = normalizeFilePath(path);
    setFiles((prev) => {
      const copy = { ...prev };
      delete copy[clean];
      latestFilesRef.current = copy;
      syncFilesToSandbox(copy);
      return copy;
    });
    setOpenTabs((prev) => prev.filter((t) => t !== clean));
    scheduleAutoSave();
  };

  const handleEditorUpdateFile = (path, content) => {
    if (isStreamingRef.current) return;
    const clean = normalizeFilePath(path);
    if (!clean) return;
    setFiles((prev) => {
      const next = { ...prev, [clean]: content };
      latestFilesRef.current = next;
      syncFilesToSandbox(next);
      return next;
    });
    scheduleAutoSave();
  };

  const handleSandboxFileChange = ({ event, path, content }) => {
    if (!path) return;
    const normalized = normalizeFilePath(path);
    if (!normalized) return;

    if (event === "unlink") {
      setFiles((prev) => {
        const copy = { ...prev };
        delete copy[normalized];
        latestFilesRef.current = copy;
        return copy;
      });
      setOpenTabs((prev) => prev.filter((t) => t !== normalized));
      scheduleAutoSave();
    } else if (typeof content === "string") {
      setFiles((prev) => {
        const next = { ...prev, [normalized]: content };
        latestFilesRef.current = next;
        return next;
      });
      scheduleAutoSave();
    }
  };

  const handleExportZip = async () => {
    setExportingZip(true);
    try {
      await exportProjectAsZip(project, files);
      toast.success("Full MERN project exported as ZIP!");
    } catch (err) {
      toast.error(err.message || "Failed to export ZIP");
    } finally {
      setExportingZip(false);
    }
  };

  const handlePublish = async () => {
    if (!projectId || publishing) return;
    setPublishing(true);
    try {
      await flushAutoSave();
      const { data } = await api.post(`${API_URL}/${projectId}/publish`, {});
      const resolvedUrl =
        data?.url ||
        data?.publishUrl ||
        data?.liveUrl ||
        data?.publishedUrl ||
        `${window.location.origin}/published/${projectId}`;

      setPublishedUrl(resolvedUrl);
      setCopiedLink(false);
      setShowPublishModal(true);
      setProject((prev) =>
        prev
          ? {
              ...prev,
              isPublished: true,
              publishedUrl: resolvedUrl,
            }
          : prev
      );
      toast.success("Project published!");
    } catch (err) {
      toast.error(
        err?.response?.data?.error ||
          err?.message ||
          "Failed to publish project"
      );
    } finally {
      setPublishing(false);
    }
  };

  const handleCopyPublishedUrl = async () => {
    if (!publishedUrl) return;
    try {
      await navigator.clipboard.writeText(publishedUrl);
      setCopiedLink(true);
      toast.success("Published link copied!");
    } catch {
      toast.error("Could not copy link automatically");
    }
  };

  const handleApplyInlineEdit = async (selectedSnippet, inlineInstruction) => {
    try {
      const { data } = await api.post(`${API_URL}/inline-edit`, {
        filePath: activeFile,
        fullCode: files[activeFile] || "",
        selectedCode: selectedSnippet,
        instruction: inlineInstruction,
      });
      if (!data?.updatedFileCode) {
        toast.error("Inline edit returned empty code");
        return false;
      }
      setFiles((prev) => {
        const next = { ...prev, [activeFile]: data.updatedFileCode };
        latestFilesRef.current = next;
        syncFilesToSandbox(next);
        return next;
      });
      scheduleAutoSave();
      toast.success(data.summary || "Inline AI edit applied!");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Inline edit failed");
      return false;
    }
  };

  const handleApproveBuild = async () => {
    try {
      setAutoFollowMode(true);
      lastActivityRef.current = Date.now();
      await api.post(`${API_URL}/${projectId}/approve-build`, {});
      toast.success("Building & verifying full-stack application...");
      fetchProject();
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to start build");
    }
  };

  const handleSendChat = async (rawText) => {
    const text = rawText.trim();
    if (!text) return;
    setSendingChat(true);

    try {
      if (project?.status === "clarifying") {
        const { data } = await api.post(`${API_URL}/${projectId}/refine`, {
          answer: text,
        });
        setProject(data);
      } else {
        setAutoFollowMode(true);
        lastActivityRef.current = Date.now();
        await api.post(`${API_URL}/${projectId}/revise`, {
          prompt: text,
        });
        fetchProject();
      }
    } catch (err) {
      toast.error(err.response?.data?.error || "Message failed");
    } finally {
      setSendingChat(false);
    }
  };

  const handleRestartSandboxServers = async () => {
    try {
      await api.post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files });
      await api.post(`${EXECUTOR_URL}/sandboxes/${projectId}/start`, {
        hasServer: Object.keys(files).some((p) => p.startsWith("/server/")),
        hasClient: Object.keys(files).some((p) => p.startsWith("/client/")),
      });
      toast.success("Workspace synced & local environment ready");
    } catch (err) {
      const msg = err.response?.data?.error || err.message || "";
      if (/container offline|docker/i.test(msg)) {
        toast.success("Workspace synced for local terminal execution");
        return;
      }
      toast.error(msg || "Failed to sync workspace");
    }
  };

  if (!project) {
    return (
      <div className="h-screen bg-zinc-950 text-zinc-200 flex items-center justify-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
        <span>Loading VibeSite 2.0 Studio...</span>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-zinc-950 text-zinc-100 select-none">
      <IdeHeader
        project={project}
        centerTab={centerTab}
        setCenterTab={setCenterTab}
        showTerminal={showTerminal}
        setShowTerminal={setShowTerminal}
        autoSaveState={autoSaveState}
        exportingZip={exportingZip}
        hasFiles={Object.keys(files).length > 0}
        onExportZip={handleExportZip}
        onPublish={handlePublish}
      />

      {isStreamingStatus && !followActiveFile && (
        <div className="bg-indigo-950/70 border-b border-indigo-500/30 px-4 py-1.5 flex items-center justify-between text-xs text-indigo-200">
          <span>
            Viewing <strong className="font-mono">{activeFile}</strong> while
            generation continues in the background.
          </span>
          <button
            type="button"
            onClick={handleResumeAutoFollow}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white font-medium transition"
          >
            <Radio className="w-3.5 h-3.5" />
            <span>Follow live file</span>
          </button>
        </div>
      )}

      <div className="flex-1 flex overflow-hidden">
        <IdeFileExplorer
          files={files}
          filesGenerated={project.filesGenerated || []}
          currentFile={isStreamingStatus ? project.currentFile : null}
          streamingFiles={activeStreamingFiles}
          isActiveStream={isStreamingStatus}
          activeFile={activeFile}
          centerTab={centerTab}
          onSelectFile={handleSelectFile}
          onCreateFile={handleCreateFile}
          onDeleteFile={handleDeleteFile}
        />

        <IdeCenterWorkspace
          project={project}
          projectId={projectId}
          gatewayUrl={GATEWAY_URL}
          files={files}
          streamingFiles={activeStreamingFiles}
          isActiveStream={isStreamingStatus}
          isStreamConnected={isConnected}
          openTabs={openTabs}
          activeFile={activeFile}
          centerTab={centerTab}
          showTerminal={showTerminal}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onUpdateFile={handleEditorUpdateFile}
          onSandboxFileChange={handleSandboxFileChange}
          onApplyInlineEdit={handleApplyInlineEdit}
          onRestartSandboxServers={handleRestartSandboxServers}
        />

        <IdeAgentSidebar
          project={project}
          sendingChat={sendingChat}
          stopping={stoppingGeneration}
          onSendChat={handleSendChat}
          onStopGeneration={handleStopGeneration}
          onApproveBuild={handleApproveBuild}
        />
      </div>

      {/* Published Link Modal */}
      {showPublishModal && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowPublishModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-zinc-900 border border-zinc-800 p-5 shadow-2xl space-y-4 select-text"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                  <Globe className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    Project Published
                  </h2>
                  <p className="text-xs text-zinc-400">
                    {project?.name || "Your project"} is now marked as published.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="text-zinc-400 hover:text-white p-1 rounded-lg transition"
                aria-label="Close publish modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl p-2">
              <input
                type="text"
                readOnly
                value={publishedUrl}
                onFocus={(e) => e.target.select()}
                className="flex-1 bg-transparent px-2 text-xs font-mono text-zinc-200 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleCopyPublishedUrl}
                className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-white flex items-center gap-1.5 transition shrink-0"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-3.5 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-300 transition"
              >
                Done
              </button>
              <a
                href={publishedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                <span>Open Link</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
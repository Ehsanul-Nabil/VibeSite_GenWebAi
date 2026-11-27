// import React, { useEffect, useRef, useState } from "react";
// import { useParams, useNavigate } from "react-router-dom";
// import toast from "react-hot-toast";
// import { Loader2 } from "lucide-react";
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

// export default function WorkspaceIDE() {
//   const { id: projectId } = useParams();
//   const navigate = useNavigate();
//   const syncTimerRef = useRef(null);
//   const manualTabPickRef = useRef(false);

//   const [project, setProject] = useState(null);
//   const [files, setFiles] = useState({});
//   const [openTabs, setOpenTabs] = useState(["/client/App.js"]);
//   const [activeFile, setActiveFile] = useState("/client/App.js");
//   const [centerTab, setCenterTab] = useState("preview");
//   const [showTerminal, setShowTerminal] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [exportingZip, setExportingZip] = useState(false);
//   const [sendingChat, setSendingChat] = useState(false);

//   const isStreamingStatus = Boolean(
//     project && ACTIVE_STREAM_STATUSES.includes(project.status)
//   );

//   // Debounced sync: Code Editor -> Executor Sandbox Disk
//   const syncFilesToSandbox = (nextFiles) => {
//     clearTimeout(syncTimerRef.current);
//     syncTimerRef.current = setTimeout(() => {
//       api
//         .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: nextFiles })
//         .catch(() => {});
//     }, 800);
//   };

//   // Load/refresh project state from API
//   const fetchProject = async () => {
//     if (!projectId || projectId === "undefined") return;
//     try {
//       const { data } = await api.get(`${API_URL}/${projectId}`);
//       setProject(data);
//       if (data.files && Object.keys(data.files).length > 0) {
//         setFiles((prev) => {
//           // Preserve any live chunk currently streaming in memory
//           const merged = { ...data.files };
//           for (const [k, v] of Object.entries(prev)) {
//             if (
//               ACTIVE_STREAM_STATUSES.includes(data.status) &&
//               typeof v === "string" &&
//               typeof merged[k] === "string" &&
//               v.length > merged[k].length
//             ) {
//               merged[k] = v;
//             }
//           }
//           return merged;
//         });

//         setActiveFile((prevActive) => {
//           if (data.files[prevActive]) return prevActive;
//           const first = data.files["/client/App.js"]
//             ? "/client/App.js"
//             : data.files["/App.js"]
//             ? "/App.js"
//             : Object.keys(data.files)[0];
//           setOpenTabs((prevTabs) =>
//             prevTabs.some((t) => data.files[t]) ? prevTabs : first ? [first] : prevTabs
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
//           plainInit[p] = typeof entry === "string" ? entry : entry?.content || "";
//         }
//         setFiles((prev) => ({ ...plainInit, ...prev }));
//       }
//     },
//     onStatusChange: (data) => {
//       setProject((prev) =>
//         prev
//           ? {
//               ...prev,
//               status: data?.status ?? prev.status,
//               currentFile:
//                 data?.currentFile !== undefined ? data.currentFile : prev.currentFile,
//             }
//           : prev
//       );
//     },
//     onFileStart: (filePath) => {
//       setProject((prev) => (prev ? { ...prev, currentFile: filePath } : prev));
//       setOpenTabs((prev) => (prev.includes(filePath) ? prev : [...prev, filePath]));
//       if (!manualTabPickRef.current) {
//         setActiveFile(filePath);
//         setCenterTab("code");
//       }
//     },
//     onFileChunk: (filePath, partialContent) => {
//       setFiles((prev) => ({
//         ...prev,
//         [filePath]: partialContent,
//       }));
//     },
//     onFileComplete: (filePath, finalContent) => {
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

//   useEffect(() => {
//     manualTabPickRef.current = false;
//     fetchProject();
//     return () => clearTimeout(syncTimerRef.current);
//   }, [projectId]);

//   // Fallback poll (slower when SSE is live, slightly faster if SSE is disconnected)
//   useEffect(() => {
//     if (!project || !isStreamingStatus) return;
//     const pollMs = isConnected ? 6000 : 2000;
//     const interval = setInterval(fetchProject, pollMs);
//     return () => clearInterval(interval);
//   }, [project?.status, isConnected, projectId]);

//   const handleSelectFile = (path) => {
//     manualTabPickRef.current = true;
//     setActiveFile(path);
//     setCenterTab("code");
//     if (!openTabs.includes(path)) {
//       setOpenTabs((prev) => [...prev, path]);
//     }
//   };

//   const handleSelectTab = (path) => {
//     manualTabPickRef.current = true;
//     setActiveFile(path);
//   };

//   const handleCloseTab = (e, path) => {
//     e.stopPropagation();
//     const next = openTabs.filter((t) => t !== path);
//     setOpenTabs(next);
//     if (activeFile === path && next.length > 0) {
//       setActiveFile(next[next.length - 1]);
//     }
//   };

//   const handleCreateFile = () => {
//     const newPath = window.prompt(
//       "Enter new file path (e.g. /client/components/Stats.js):"
//     );
//     if (!newPath) return;
//     const clean = newPath.startsWith("/") ? newPath : `/${newPath}`;
//     setFiles((prev) => {
//       const next = { ...prev, [clean]: "// New file\n" };
//       syncFilesToSandbox(next);
//       return next;
//     });
//     handleSelectFile(clean);
//   };

//   const handleDeleteFile = (path) => {
//     setFiles((prev) => {
//       const copy = { ...prev };
//       delete copy[path];
//       syncFilesToSandbox(copy);
//       return copy;
//     });
//     setOpenTabs((prev) => prev.filter((t) => t !== path));
//   };

//   const handleEditorUpdateFile = (path, content) => {
//     setFiles((prev) => {
//       const next = { ...prev, [path]: content };
//       syncFilesToSandbox(next);
//       return next;
//     });
//   };

//   const handleSandboxFileChange = ({ event, path, content }) => {
//     if (!path) return;
//     const normalized = path.startsWith("/") ? path : `/${path}`;

//     if (event === "unlink") {
//       setFiles((prev) => {
//         const copy = { ...prev };
//         delete copy[normalized];
//         return copy;
//       });
//       setOpenTabs((prev) => prev.filter((t) => t !== normalized));
//     } else if (typeof content === "string") {
//       setFiles((prev) => ({ ...prev, [normalized]: content }));
//     }
//   };

//   const handleSaveFiles = async () => {
//     setSaving(true);
//     try {
//       await api.put(`${API_URL}/${projectId}/files`, { files });
//       await api
//         .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files })
//         .catch(() => {});
//       toast.success("Workspace saved & synced!");
//     } catch {
//       toast.error("Failed to save files");
//     } finally {
//       setSaving(false);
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
//     try {
//       await api.post(`${API_URL}/${projectId}/publish`, {});
//       toast.success("Project published!");
//     } catch {
//       toast.error("Failed to publish project");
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
//       setFiles((prev) => {
//         const next = { ...prev, [activeFile]: data.updatedFileCode };
//         syncFilesToSandbox(next);
//         return next;
//       });
//       toast.success(data.summary || "Inline AI edit applied!");
//       return true;
//     } catch {
//       toast.error("Inline edit failed");
//       return false;
//     }
//   };

//   const handleApproveBuild = async () => {
//     try {
//       manualTabPickRef.current = false;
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
//         saving={saving}
//         onSave={handleSaveFiles}
//         exportingZip={exportingZip}
//         hasFiles={Object.keys(files).length > 0}
//         onExportZip={handleExportZip}
//         onPublish={handlePublish}
//       />

//       <div className="flex-1 flex overflow-hidden">
//         <IdeFileExplorer
//           files={files}
//           filesGenerated={project.filesGenerated || []}
//           currentFile={project.currentFile}
//           streamingFiles={streamingFiles}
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
//           streamingFiles={streamingFiles}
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
//           onSendChat={handleSendChat}
//           onApproveBuild={handleApproveBuild}
//         />
//       </div>
//     </div>
//   );
// }





import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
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

export default function WorkspaceIDE() {
  const { id: projectId } = useParams();
  const navigate = useNavigate();
  const syncTimerRef = useRef(null);
  const manualTabPickRef = useRef(false);

  const [project, setProject] = useState(null);
  const [files, setFiles] = useState({});
  const [openTabs, setOpenTabs] = useState(["/client/App.js"]);
  const [activeFile, setActiveFile] = useState("/client/App.js");
  const [centerTab, setCenterTab] = useState("preview");
  const [showTerminal, setShowTerminal] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);

  const isStreamingStatus = Boolean(
    project && ACTIVE_STREAM_STATUSES.includes(project.status)
  );

  // Debounced sync: Code Editor -> Executor Sandbox Disk
  const syncFilesToSandbox = (nextFiles) => {
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      api
        .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: nextFiles })
        .catch(() => {});
    }, 800);
  };

  // Load/refresh project state from API
  const fetchProject = async () => {
    if (!projectId || projectId === "undefined") return;
    try {
      const { data } = await api.get(`${API_URL}/${projectId}`);
      setProject(data);
      if (data.files && Object.keys(data.files).length > 0) {
        setFiles((prev) => {
          // Preserve any live chunk currently streaming in memory
          const merged = { ...data.files };
          for (const [k, v] of Object.entries(prev)) {
            if (
              ACTIVE_STREAM_STATUSES.includes(data.status) &&
              typeof v === "string" &&
              typeof merged[k] === "string" &&
              v.length > merged[k].length
            ) {
              merged[k] = v;
            }
          }
          return merged;
        });

        setActiveFile((prevActive) => {
          if (data.files[prevActive]) return prevActive;
          const first = data.files["/client/App.js"]
            ? "/client/App.js"
            : data.files["/App.js"]
            ? "/App.js"
            : Object.keys(data.files)[0];
          setOpenTabs((prevTabs) =>
            prevTabs.some((t) => data.files[t]) ? prevTabs : first ? [first] : prevTabs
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
          plainInit[p] = typeof entry === "string" ? entry : entry?.content || "";
        }
        setFiles((prev) => ({ ...plainInit, ...prev }));
      }
    },
    onStatusChange: (data) => {
      setProject((prev) =>
        prev
          ? {
              ...prev,
              status: data?.status ?? prev.status,
              currentFile:
                data?.currentFile !== undefined ? data.currentFile : prev.currentFile,
            }
          : prev
      );
    },
    onFileStart: (filePath) => {
      setProject((prev) => (prev ? { ...prev, currentFile: filePath } : prev));
      setOpenTabs((prev) => (prev.includes(filePath) ? prev : [...prev, filePath]));
      if (!manualTabPickRef.current) {
        setActiveFile(filePath);
        setCenterTab("code");
      }
    },
    onFileChunk: (filePath, partialContent) => {
      setFiles((prev) => ({
        ...prev,
        [filePath]: partialContent,
      }));
    },
    onFileComplete: (filePath, finalContent) => {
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
      manualTabPickRef.current = false;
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
      manualTabPickRef.current = false;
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

  useEffect(() => {
    manualTabPickRef.current = false;
    fetchProject();
    return () => clearTimeout(syncTimerRef.current);
  }, [projectId]);

  // Fallback poll (slower when SSE is live, slightly faster if SSE is disconnected)
  useEffect(() => {
    if (!project || !isStreamingStatus) return;
    const pollMs = isConnected ? 6000 : 2000;
    const interval = setInterval(fetchProject, pollMs);
    return () => clearInterval(interval);
  }, [project?.status, isConnected, projectId]);

  const handleSelectFile = (path) => {
    manualTabPickRef.current = true;
    setActiveFile(path);
    setCenterTab("code");
    if (!openTabs.includes(path)) {
      setOpenTabs((prev) => [...prev, path]);
    }
  };

  const handleSelectTab = (path) => {
    manualTabPickRef.current = true;
    setActiveFile(path);
  };

  const handleCloseTab = (e, path) => {
    e.stopPropagation();
    const next = openTabs.filter((t) => t !== path);
    setOpenTabs(next);
    if (activeFile === path && next.length > 0) {
      setActiveFile(next[next.length - 1]);
    }
  };

  const handleCreateFile = () => {
    const newPath = window.prompt(
      "Enter new file path (e.g. /client/components/Stats.js):"
    );
    if (!newPath) return;
    const clean = newPath.startsWith("/") ? newPath : `/${newPath}`;
    setFiles((prev) => {
      const next = { ...prev, [clean]: "// New file\n" };
      syncFilesToSandbox(next);
      return next;
    });
    handleSelectFile(clean);
  };

  const handleDeleteFile = (path) => {
    setFiles((prev) => {
      const copy = { ...prev };
      delete copy[path];
      syncFilesToSandbox(copy);
      return copy;
    });
    setOpenTabs((prev) => prev.filter((t) => t !== path));
  };

  const handleEditorUpdateFile = (path, content) => {
    setFiles((prev) => {
      const next = { ...prev, [path]: content };
      syncFilesToSandbox(next);
      return next;
    });
  };

  const handleSandboxFileChange = ({ event, path, content }) => {
    if (!path) return;
    const normalized = path.startsWith("/") ? path : `/${path}`;

    if (event === "unlink") {
      setFiles((prev) => {
        const copy = { ...prev };
        delete copy[normalized];
        return copy;
      });
      setOpenTabs((prev) => prev.filter((t) => t !== normalized));
    } else if (typeof content === "string") {
      setFiles((prev) => ({ ...prev, [normalized]: content }));
    }
  };

  const handleSaveFiles = async () => {
    setSaving(true);
    try {
      await api.put(`${API_URL}/${projectId}/files`, { files });
      await api
        .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files })
        .catch(() => {});
      toast.success("Workspace saved & synced!");
    } catch {
      toast.error("Failed to save files");
    } finally {
      setSaving(false);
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
    try {
      await api.post(`${API_URL}/${projectId}/publish`, {});
      toast.success("Project published!");
    } catch {
      toast.error("Failed to publish project");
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
        syncFilesToSandbox(next);
        return next;
      });
      toast.success(data.summary || "Inline AI edit applied!");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Inline edit failed");
      return false;
    }
  };

  const handleApproveBuild = async () => {
    try {
      manualTabPickRef.current = false;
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
        manualTabPickRef.current = false;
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
        saving={saving}
        onSave={handleSaveFiles}
        exportingZip={exportingZip}
        hasFiles={Object.keys(files).length > 0}
        onExportZip={handleExportZip}
        onPublish={handlePublish}
      />

      <div className="flex-1 flex overflow-hidden">
        <IdeFileExplorer
          files={files}
          filesGenerated={project.filesGenerated || []}
          currentFile={project.currentFile}
          streamingFiles={streamingFiles}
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
          streamingFiles={streamingFiles}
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
          onSendChat={handleSendChat}
          onApproveBuild={handleApproveBuild}
        />
      </div>
    </div>
  );
}
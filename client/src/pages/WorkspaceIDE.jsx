
import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Loader2 } from "lucide-react";
import api from "../api/api";
import { exportProjectAsZip } from "../utils/exportProjectZip.js";

import IdeHeader from "../components/ide/IdeHeader";
import IdeFileExplorer from "../components/ide/IdeFileExplorer";
import IdeCenterWorkspace from "../components/ide/IdeCenterWorkspace";
import IdeAgentSidebar from "../components/ide/IdeAgentSidebar";

const GATEWAY_URL = import.meta.env.VITE_GATEWAY_URL || "http://localhost:3000";
const API_URL = `${GATEWAY_URL}/api/projects`;
const EXECUTOR_URL = `${GATEWAY_URL}/api/executor`;

export default function WorkspaceIDE() {
  const { id: projectId } = useParams();
  const navigate = useNavigate();
  const syncTimerRef = useRef(null);

  const [project, setProject] = useState(null);
  const [files, setFiles] = useState({});
  const [openTabs, setOpenTabs] = useState(["/client/App.js"]);
  const [activeFile, setActiveFile] = useState("/client/App.js");
  const [centerTab, setCenterTab] = useState("preview");
  const [showTerminal, setShowTerminal] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exportingZip, setExportingZip] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);

  // Debounced sync: Code Editor -> Executor Sandbox Disk
  const syncFilesToSandbox = (nextFiles) => {
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      api
        .post(`${EXECUTOR_URL}/sandboxes/${projectId}/sync`, { files: nextFiles })
        .catch(() => {});
    }, 800);
  };

  // Poll project state while clarifying, generating, or testing
  const fetchProject = async () => {
    if (!projectId || projectId === "undefined") return;
    try {
      const { data } = await api.get(`${API_URL}/${projectId}`);
      setProject(data);
      if (data.files && Object.keys(data.files).length > 0) {
        setFiles(data.files);
        setActiveFile((prevActive) => {
          if (data.files[prevActive]) return prevActive;
          const first = data.files["/client/App.js"]
            ? "/client/App.js"
            : data.files["/App.js"]
            ? "/App.js"
            : Object.keys(data.files)[0];
          setOpenTabs((prevTabs) =>
            prevTabs.some((t) => data.files[t]) ? prevTabs : [first]
          );
          return first;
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

  useEffect(() => {
    fetchProject();
    return () => clearTimeout(syncTimerRef.current);
  }, [projectId]);

  useEffect(() => {
    if (!project) return;
    if (["pending", "generating", "testing", "revising"].includes(project.status)) {
      const interval = setInterval(fetchProject, 2500);
      return () => clearInterval(interval);
    }
  }, [project?.status]);

  const handleSelectFile = (path) => {
    setActiveFile(path);
    setCenterTab("code");
    if (!openTabs.includes(path)) {
      setOpenTabs((prev) => [...prev, path]);
    }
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

  // Called when user edits a file inside the editor
  const handleEditorUpdateFile = (path, content) => {
    setFiles((prev) => {
      const next = { ...prev, [path]: content };
      syncFilesToSandbox(next);
      return next;
    });
  };

  // Called when terminal creates, modifies, or deletes a file on disk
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
      setFiles((prev) => {
        const next = { ...prev, [activeFile]: data.updatedFileCode };
        syncFilesToSandbox(next);
        return next;
      });
      toast.success(data.summary || "Inline AI edit applied!");
      return true;
    } catch {
      toast.error("Inline edit failed");
      return false;
    }
  };

  const handleApproveBuild = async () => {
    try {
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
          openTabs={openTabs}
          activeFile={activeFile}
          centerTab={centerTab}
          showTerminal={showTerminal}
          onSelectTab={setActiveFile}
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
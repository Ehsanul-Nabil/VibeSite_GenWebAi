
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import {
  SandpackCodeEditor,
  SandpackLayout,
  SandpackPreview,
  SandpackProvider,
  useSandpack,
} from "@codesandbox/sandpack-react";

import {
  AlertTriangleIcon,
  SparklesIcon,
  SearchIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react";
import { detectDependencies } from "../utils/sandpackUtils";
import { useAppContext } from "../context/AppContext";
import SandpackErrorMonitor from "./SandpackErrorMonitor";
import InlineAiPopover from "./InlineAiPopover";

function SandpackFileWatcher({ onLiveFilesChange }) {
  const { sandpack } = useSandpack();
  const files = sandpack.files;

  const { activeProject, updateProjectFiles } = useAppContext();

  const activeProjectRef = useRef(activeProject);
  const onLiveFilesChangeRef = useRef(onLiveFilesChange);
  const updateProjectFilesRef = useRef(updateProjectFiles);

  useEffect(() => {
    activeProjectRef.current = activeProject;
  }, [activeProject]);

  useEffect(() => {
    onLiveFilesChangeRef.current = onLiveFilesChange;
  }, [onLiveFilesChange]);

  useEffect(() => {
    updateProjectFilesRef.current = updateProjectFiles;
  }, [updateProjectFiles]);

  const lastSavedFilesRef = useRef("");

  useEffect(() => {
    const project = activeProjectRef.current;
    if (!project) return;

    const updatedFiles = {};
    for (const [path, fileObj] of Object.entries(files)) {
      updatedFiles[path] =
        typeof fileObj === "string" ? fileObj : fileObj?.code ?? "";
    }

    onLiveFilesChangeRef.current?.(updatedFiles);

    const filesSignature = JSON.stringify(updatedFiles);
    if (lastSavedFilesRef.current === filesSignature) return;

    let hasChanges = false;
    for (const [path, code] of Object.entries(updatedFiles)) {
      const savedFile = project.files?.[path];
      const savedCode =
        typeof savedFile === "string" ? savedFile : savedFile?.content ?? "";
      if (savedCode !== code) {
        hasChanges = true;
        break;
      }
    }

    if (hasChanges) {
      lastSavedFilesRef.current = filesSignature;
      updateProjectFilesRef.current?.(updatedFiles);
    }
  }, [files]);

  return null;
}

// Two-way sync between AppContext activeFile and Sandpack's active editor tab
function SandpackActiveFileSync({ activeFile, showCode, onSandpackFileSelect }) {
  const { sandpack } = useSandpack();
  const prevActiveFileRef = useRef(activeFile);

  useEffect(() => {
    if (!activeFile) return;
    const normalized = activeFile.startsWith("/") ? activeFile : `/${activeFile}`;

    if (
      (prevActiveFileRef.current !== normalized || showCode) &&
      sandpack.files[normalized] &&
      sandpack.activeFile !== normalized
    ) {
      prevActiveFileRef.current = normalized;
      sandpack.openFile(normalized);
    }
  }, [activeFile, showCode]);

  useEffect(() => {
    if (
      sandpack.activeFile &&
      sandpack.activeFile !== prevActiveFileRef.current
    ) {
      prevActiveFileRef.current = sandpack.activeFile;
      onSandpackFileSelect?.(sandpack.activeFile);
    }
  }, [sandpack.activeFile, onSandpackFileSelect]);

  return null;
}

// Exposes Sandpack read/update methods to InlineAiPopover outside SandpackProvider
function SandpackInlineEditorBridge({ editorBridgeRef }) {
  const { sandpack } = useSandpack();

  useEffect(() => {
    editorBridgeRef.current = {
      getActiveFile: () => sandpack.activeFile,
      getFileCode: (path) => {
        const f = sandpack.files[path];
        return typeof f === "string" ? f : f?.code ?? "";
      },
      updateFile: (path, newCode) => {
        sandpack.updateFile(path, newCode);
      },
    };
  }, [sandpack, editorBridgeRef]);

  return null;
}

const PreviewPanel = ({ project, activeFile, showCode }) => {
  const [showErrorOverlay, setShowErrorOverlay] = useState(false);
  const [dismissedErrorId, setDismissedErrorId] = useState(null);
  const [liveFiles, setLiveFiles] = useState({});
  const [codeSelection, setCodeSelection] = useState(null);
  const previousProjectKeyRef = useRef(null);
  const editorBridgeRef = useRef(null);

  const {
    debuggerErrors,
    isAutoFixing,
    handleAutoFix,
    handleInlineEdit,
    setShowCode,
    setActiveFile,
    setLeftSidebarTab,
  } = useAppContext();

  const currentProjectKey = `${project._id}-${project.version}`;
  const activeError =
    debuggerErrors?.find((e) => e.id !== dismissedErrorId) || null;

  const initialSandpackFiles = useMemo(() => {
    const spFiles = {};
    for (const [path, content] of Object.entries(project.files ?? {})) {
      if (path === "/package.json" || path === "package.json") continue;
      const code =
        typeof content === "string" ? content : content?.content ?? "";
      spFiles[path] = { code };
    }
    return spFiles;
  }, [project._id, project.version]);

  const dependencies = useMemo(() => {
    return detectDependencies(project.files ?? {});
  }, [project._id, project.version]);

  const handleLiveFilesChange = useCallback((newFiles) => {
    setLiveFiles((previousFiles) => {
      const previousPaths = Object.keys(previousFiles);
      const newPaths = Object.keys(newFiles);
      if (
        previousPaths.length === newPaths.length &&
        newPaths.every((path) => previousFiles[path] === newFiles[path])
      ) {
        return previousFiles;
      }
      return newFiles;
    });
  }, []);

  useEffect(() => {
    if (previousProjectKeyRef.current !== currentProjectKey) {
      previousProjectKeyRef.current = currentProjectKey;
      setLiveFiles({});
      setDismissedErrorId(null);
      setCodeSelection(null);
    }
  }, [currentProjectKey]);

  // const handleEditorMouseUp = () => {
  //   const sel = window.getSelection();
  //   const selectedText = sel?.toString() || "";

  //   if (selectedText.trim().length < 3 || !sel.rangeCount) {
  //     return;
  //   }

  //   const rect = sel.getRangeAt(0).getBoundingClientRect();
  //   if (rect.width === 0 && rect.height === 0) return;

  //   const currentFile =
  //     editorBridgeRef.current?.getActiveFile() || activeFile || "/App.js";

  //   setCodeSelection({
  //     text: selectedText,
  //     filePath: currentFile,
  //     top: rect.bottom,
  //     left: rect.left,
  //   });
  // };


  const handleEditorMouseUp = () => {
    const sel = window.getSelection();
    const selectedText = sel?.toString() || "";

    if (selectedText.trim().length < 3 || !sel.rangeCount) {
      setCodeSelection(null);
      return;
    }

    const rect = sel.getRangeAt(0).getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;

    const currentFile =
      editorBridgeRef.current?.getActiveFile() || activeFile || "/App.js";

    setCodeSelection({
      text: selectedText,
      filePath: currentFile,
      top: rect.bottom,
      left: rect.left,
      autoExpand: false,
    });
  };
  
  const handleApplyInlineEdit = async ({
    filePath,
    selectedCode,
    instruction,
  }) => {
    const fullCode = editorBridgeRef.current?.getFileCode(filePath);
    if (!fullCode) return;

    const data = await handleInlineEdit({
      filePath,
      fullCode,
      selectedCode,
      instruction,
    });

    if (data?.updatedFileCode) {
      editorBridgeRef.current?.updateFile(filePath, data.updatedFileCode);
    }
  };

  const handleInspectStack = (err) => {
    const normalizedFile = err?.file
      ? err.file.startsWith("/")
        ? err.file
        : `/${err.file}`
      : "/App.js";

    setActiveFile(normalizedFile);
    setShowCode(true);
    setLeftSidebarTab("debug");
    setDismissedErrorId(err.id);

    setTimeout(() => {
      const lineEls = document.querySelectorAll(".cm-line");
      const targetEl = lineEls[(err?.line || 1) - 1];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl.style.backgroundColor = "rgba(244, 63, 94, 0.22)";
        setTimeout(() => {
          targetEl.style.backgroundColor = "";
        }, 2500);
      }
    }, 180);
  };

  return (
    <div
      className="relative h-full w-full"
      onMouseDown={() => {
        if (codeSelection) setCodeSelection(null);
      }}
    >
      <SandpackProvider
        key={currentProjectKey}
        template="react"
        files={initialSandpackFiles}
        customSetup={dependencies}
        options={{
          activeFile: activeFile || "/App.js",
          recompileMode: "delayed",
          recompileDelay: 800,
          externalResources: [
            "https://cdn.tailwindcss.com",
            "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css",
          ],
          classes: {
            "sp-wrapper": "sp-wrapper",
            "sp-layout": "sp-layout",
            "sp-preview": "sp-preview",
          },
          logLevel: 0,
        }}
        theme={{
          colors: {
            surface1: "#18181b",
            surface2: "#202024",
            surface3: "#2d2d35",
            clickable: "#a1a1aa",
            base: "#e4e4e7",
            disabled: "#71717a",
            hover: "#27272a",
            accent: "#818cf8",
            error: "#fb7185",
            errorSurface: "#3f2028",
          },
          font: {
            body: "'Inter', system-ui, -apple-system, sans-serif",
            mono: "'JetBrains Mono', 'Fira Code', Consolas, monospace",
            size: "13px",
            lineHeight: "1.7",
          },
        }}
      >
        <SandpackFileWatcher onLiveFilesChange={handleLiveFilesChange} />
        <SandpackActiveFileSync
          activeFile={activeFile}
          showCode={showCode}
          onSandpackFileSelect={setActiveFile}
        />
        <SandpackInlineEditorBridge editorBridgeRef={editorBridgeRef} />
        <SandpackErrorMonitor onErrorChange={setShowErrorOverlay} />

        <SandpackLayout
          style={{
            height: "100%",
            border: "none",
            borderRadius: 0,
            background: "transparent",
          }}
        >
          {showCode && (
            <div
              onMouseUp={handleEditorMouseUp}
              className="h-full flex-1 min-w-0"
            >
              <SandpackCodeEditor
                showTabs
                showLineNumbers
                showInlineErrors
                wrapContent
                style={{
                  height: "100%",
                  width: "100%",
                }}
              />
            </div>
          )}

          <SandpackPreview
            showNavigator={false}
            showRefreshButton
            showOpenInCodeSandbox={false}
            showSandpackErrorOverlay={false}
            style={{
              height: "100%",
              flex: showCode ? 1 : 2,
              minWidth: 0,
            }}
          />
        </SandpackLayout>
      </SandpackProvider>

      {/* Inline AI Selection Popover */}
      <InlineAiPopover
        selection={codeSelection}
        onClose={() => setCodeSelection(null)}
        onApplyEdit={handleApplyInlineEdit}
      />

      {/* Floating AI Debugger Error Card */}
      {activeError && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-xl rounded-2xl border border-rose-500/40 bg-[#0d111a]/95 p-5 text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-xl">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 rounded-lg bg-rose-500/15 p-2 text-rose-400 border border-rose-500/30">
                <AlertTriangleIcon size={18} />
              </div>
              <div>
                <h4 className="text-sm font-semibold text-rose-400">
                  Build Error in{" "}
                  <span className="font-mono text-rose-300">
                    {activeError.file}
                  </span>{" "}
                  <span className="text-rose-400/80">
                    (Line {activeError.line || 1})
                  </span>
                </h4>
                <p className="mt-1.5 text-xs text-slate-300 leading-relaxed font-mono">
                  {activeError.message}
                </p>
              </div>
            </div>

            <button
              onClick={() => setDismissedErrorId(activeError.id)}
              className="text-slate-500 hover:text-slate-300 p-1 cursor-pointer"
              aria-label="Dismiss error"
            >
              <XIcon size={15} />
            </button>
          </div>

          <div className="mt-4 flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              onClick={() => handleInspectStack(activeError)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-700/80 bg-slate-900/90 hover:bg-slate-800 text-xs font-medium text-slate-300 cursor-pointer transition-all"
            >
              <SearchIcon size={13} />
              <span>Inspect Stack</span>
            </button>

            <button
              onClick={() => handleAutoFix(activeError)}
              disabled={isAutoFixing}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-[0_0_20px_rgba(79,70,229,0.45)] cursor-pointer transition-all disabled:opacity-60"
            >
              {isAutoFixing ? (
                <>
                  <Loader2Icon size={13} className="animate-spin" />
                  <span>Repairing...</span>
                </>
              ) : (
                <>
                  <SparklesIcon size={13} />
                  <span>Auto-Fix with AI</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PreviewPanel;
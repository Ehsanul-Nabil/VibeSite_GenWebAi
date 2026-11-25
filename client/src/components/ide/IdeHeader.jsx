import React from "react";
import {
  Code2,
  Eye,
  Database,
  Save,
  Globe,
  Terminal,
  Download,
} from "lucide-react";

export default function IdeHeader({
  project,
  centerTab,
  setCenterTab,
  showTerminal,
  setShowTerminal,
  saving,
  onSave,
  exportingZip,
  hasFiles,
  onExportZip,
  onPublish,
}) {
  return (
    <header className="h-12 px-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <span className="font-bold text-sm tracking-tight text-white">
          VibeSite <span className="text-indigo-400">2.0</span>
        </span>
        <span className="text-zinc-600">/</span>
        <span className="text-xs font-medium text-zinc-300 truncate max-w-xs">
          {project.name}
        </span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
          {project.status}
        </span>
      </div>

      {/* Center Mode Switcher */}
      <div className="flex items-center bg-zinc-950 p-1 rounded-lg border border-zinc-800">
        <button
          onClick={() => setCenterTab("preview")}
          className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
            centerTab === "preview"
              ? "bg-indigo-600 text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Eye className="w-3.5 h-3.5" /> Preview
        </button>
        <button
          onClick={() => setCenterTab("code")}
          className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
            centerTab === "code"
              ? "bg-indigo-600 text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" /> Code
        </button>
        <button
          onClick={() => setCenterTab("database")}
          className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
            centerTab === "database"
              ? "bg-indigo-600 text-white"
              : "text-zinc-400 hover:text-zinc-200"
          }`}
        >
          <Database className="w-3.5 h-3.5" /> Database
        </button>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setShowTerminal((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
            showTerminal
              ? "bg-zinc-800 border-zinc-700 text-indigo-300"
              : "bg-zinc-900 border-zinc-800 text-zinc-400"
          }`}
        >
          <Terminal className="w-3.5 h-3.5" /> Terminal
        </button>

        <button
          onClick={onSave}
          disabled={saving}
          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium flex items-center gap-1.5 transition"
        >
          <Save className="w-3.5 h-3.5 text-emerald-400" />
          {saving ? "Saving..." : "Save"}
        </button>

        <button
          onClick={onExportZip}
          disabled={exportingZip || !hasFiles}
          className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition"
          title="Download runnable MERN project as ZIP"
        >
          <Download className="w-3.5 h-3.5 text-sky-400" />
          {exportingZip ? "Zipping..." : "Export ZIP"}
        </button>

        <button
          onClick={onPublish}
          className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
        >
          <Globe className="w-3.5 h-3.5" /> Publish
        </button>
      </div>
    </header>
  );
}





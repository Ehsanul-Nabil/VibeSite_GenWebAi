// // import React from "react";
// // import {
// //   Code2,
// //   Eye,
// //   Database,
// //   Save,
// //   Globe,
// //   Terminal,
// //   Download,
// // } from "lucide-react";

// // export default function IdeHeader({
// //   project,
// //   centerTab,
// //   setCenterTab,
// //   showTerminal,
// //   setShowTerminal,
// //   saving,
// //   onSave,
// //   exportingZip,
// //   hasFiles,
// //   onExportZip,
// //   onPublish,
// // }) {
// //   return (
// //     <header className="h-12 px-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
// //       <div className="flex items-center gap-3">
// //         <span className="font-bold text-sm tracking-tight text-white">
// //           VibeSite <span className="text-indigo-400">2.0</span>
// //         </span>
// //         <span className="text-zinc-600">/</span>
// //         <span className="text-xs font-medium text-zinc-300 truncate max-w-xs">
// //           {project.name}
// //         </span>
// //         <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
// //           {project.status}
// //         </span>
// //       </div>

// //       {/* Center Mode Switcher */}
// //       <div className="flex items-center bg-zinc-950 p-1 rounded-lg border border-zinc-800">
// //         <button
// //           onClick={() => setCenterTab("preview")}
// //           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
// //             centerTab === "preview"
// //               ? "bg-indigo-600 text-white"
// //               : "text-zinc-400 hover:text-zinc-200"
// //           }`}
// //         >
// //           <Eye className="w-3.5 h-3.5" /> Preview
// //         </button>
// //         <button
// //           onClick={() => setCenterTab("code")}
// //           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
// //             centerTab === "code"
// //               ? "bg-indigo-600 text-white"
// //               : "text-zinc-400 hover:text-zinc-200"
// //           }`}
// //         >
// //           <Code2 className="w-3.5 h-3.5" /> Code
// //         </button>
// //         <button
// //           onClick={() => setCenterTab("database")}
// //           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
// //             centerTab === "database"
// //               ? "bg-indigo-600 text-white"
// //               : "text-zinc-400 hover:text-zinc-200"
// //           }`}
// //         >
// //           <Database className="w-3.5 h-3.5" /> Database
// //         </button>
// //       </div>

// //       {/* Right Actions */}
// //       <div className="flex items-center gap-2">
// //         <button
// //           onClick={() => setShowTerminal((v) => !v)}
// //           className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
// //             showTerminal
// //               ? "bg-zinc-800 border-zinc-700 text-indigo-300"
// //               : "bg-zinc-900 border-zinc-800 text-zinc-400"
// //           }`}
// //         >
// //           <Terminal className="w-3.5 h-3.5" /> Terminal
// //         </button>

// //         <button
// //           onClick={onSave}
// //           disabled={saving}
// //           className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium flex items-center gap-1.5 transition"
// //         >
// //           <Save className="w-3.5 h-3.5 text-emerald-400" />
// //           {saving ? "Saving..." : "Save"}
// //         </button>

// //         <button
// //           onClick={onExportZip}
// //           disabled={exportingZip || !hasFiles}
// //           className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition"
// //           title="Download runnable MERN project as ZIP"
// //         >
// //           <Download className="w-3.5 h-3.5 text-sky-400" />
// //           {exportingZip ? "Zipping..." : "Export ZIP"}
// //         </button>

// //         <button
// //           onClick={onPublish}
// //           className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
// //         >
// //           <Globe className="w-3.5 h-3.5" /> Publish
// //         </button>
// //       </div>
// //     </header>
// //   );
// // }





// import React from "react";
// import {
//   Code2,
//   Eye,
//   Database,
//   Globe,
//   Terminal,
//   Download,
// } from "lucide-react";

// export default function IdeHeader({
//   project,
//   centerTab,
//   setCenterTab,
//   showTerminal,
//   setShowTerminal,
//   autoSaveState = "idle",
//   exportingZip,
//   hasFiles,
//   onExportZip,
//   onPublish,
// }) {
//   return (
//     <header className="h-12 px-4 bg-zinc-900 border-b border-zinc-800 flex items-center justify-between">
//       <div className="flex items-center gap-3">
//         <span className="font-bold text-sm tracking-tight text-white">
//           VibeSite <span className="text-indigo-400">2.0</span>
//         </span>
//         <span className="text-zinc-600">/</span>
//         <span className="text-xs font-medium text-zinc-300 truncate max-w-xs">
//           {project.name}
//         </span>
//         <span className="text-[11px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 border border-zinc-700">
//           {project.status}
//         </span>
//         {autoSaveState === "saving" && (
//           <span className="text-[11px] text-zinc-400">Saving...</span>
//         )}
//         {autoSaveState === "dirty" && (
//           <span className="text-[11px] text-amber-400/90">Unsaved</span>
//         )}
//         {autoSaveState === "saved" && (
//           <span className="text-[11px] text-emerald-400/90">Auto-saved</span>
//         )}
//       </div>

//       {/* Center Mode Switcher */}
//       <div className="flex items-center bg-zinc-950 p-1 rounded-lg border border-zinc-800">
//         <button
//           onClick={() => setCenterTab("preview")}
//           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
//             centerTab === "preview"
//               ? "bg-indigo-600 text-white"
//               : "text-zinc-400 hover:text-zinc-200"
//           }`}
//         >
//           <Eye className="w-3.5 h-3.5" /> Preview
//         </button>
//         <button
//           onClick={() => setCenterTab("code")}
//           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
//             centerTab === "code"
//               ? "bg-indigo-600 text-white"
//               : "text-zinc-400 hover:text-zinc-200"
//           }`}
//         >
//           <Code2 className="w-3.5 h-3.5" /> Code
//         </button>
//         <button
//           onClick={() => setCenterTab("database")}
//           className={`px-3 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition ${
//             centerTab === "database"
//               ? "bg-indigo-600 text-white"
//               : "text-zinc-400 hover:text-zinc-200"
//           }`}
//         >
//           <Database className="w-3.5 h-3.5" /> Database
//         </button>
//       </div>

//       {/* Right Actions */}
//       <div className="flex items-center gap-2">
//         <button
//           onClick={() => setShowTerminal((v) => !v)}
//           className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition ${
//             showTerminal
//               ? "bg-zinc-800 border-zinc-700 text-indigo-300"
//               : "bg-zinc-900 border-zinc-800 text-zinc-400"
//           }`}
//         >
//           <Terminal className="w-3.5 h-3.5" /> Terminal
//         </button>

//         <button
//           onClick={onExportZip}
//           disabled={exportingZip || !hasFiles}
//           className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-xs font-medium flex items-center gap-1.5 transition"
//           title="Download runnable MERN project as ZIP"
//         >
//           <Download className="w-3.5 h-3.5 text-sky-400" />
//           {exportingZip ? "Zipping..." : "Export ZIP"}
//         </button>

//         <button
//           onClick={onPublish}
//           className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 transition"
//         >
//           <Globe className="w-3.5 h-3.5" /> Publish
//         </button>
//       </div>
//     </header>
//   );
// }



import React from "react";
import {
  Code2,
  Eye,
  Database,
  Globe,
  Terminal,
  Download,
  Loader2,
  CheckCircle2,
  CircleDot,
} from "lucide-react";

export default function IdeHeader({
  project,
  centerTab,
  setCenterTab,
  showTerminal,
  setShowTerminal,
  autoSaveState = "idle",
  exportingZip,
  hasFiles,
  onExportZip,
  onPublish,
}) {
  const isGenerating = ["pending", "generating", "testing", "revising"].includes(
    String(project?.status || "").toLowerCase()
  );

  return (
    <header className="h-12 px-4 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800/90 flex items-center justify-between gap-3">
      {/* Left: Brand, Project Title, Status & Auto-Save Pill */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex items-center gap-2 shrink-0">
          <span className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]" />
          <span className="font-semibold text-sm tracking-tight text-white">
            VibeSite <span className="text-indigo-400">2.0</span>
          </span>
        </div>

        <span className="text-zinc-700 select-none">/</span>

        <span
          className="text-xs font-medium text-zinc-200 truncate max-w-[220px]"
          title={project.name}
        >
          {project.name}
        </span>

        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border shrink-0 ${
            isGenerating
              ? "bg-indigo-500/15 text-indigo-300 border-indigo-500/30"
              : "bg-zinc-900 text-zinc-300 border-zinc-800"
          }`}
        >
          {isGenerating && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
          )}
          {project.status}
        </span>

        {autoSaveState === "saving" && (
          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400 shrink-0">
            <Loader2 className="w-3 h-3 animate-spin text-indigo-400" />
            <span>Saving...</span>
          </span>
        )}
        {autoSaveState === "dirty" && (
          <span className="inline-flex items-center gap-1 text-[11px] text-amber-300/90 shrink-0">
            <CircleDot className="w-3 h-3 text-amber-400" />
            <span>Unsaved</span>
          </span>
        )}
        {autoSaveState === "saved" && (
          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300/90 shrink-0">
            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
            <span>Auto-saved</span>
          </span>
        )}
      </div>

      {/* Center: Mode Switcher */}
      <div className="flex items-center bg-zinc-900/90 p-1 rounded-xl border border-zinc-800/90 shadow-inner shrink-0">
        <button
          type="button"
          onClick={() => setCenterTab("preview")}
          className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            centerTab === "preview"
              ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/40"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
          }`}
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Preview</span>
        </button>
        <button
          type="button"
          onClick={() => setCenterTab("code")}
          className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            centerTab === "code"
              ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/40"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
          }`}
        >
          <Code2 className="w-3.5 h-3.5" />
          <span>Code</span>
        </button>
        <button
          type="button"
          onClick={() => setCenterTab("database")}
          className={`px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
            centerTab === "database"
              ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/40"
              : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60"
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Database</span>
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setShowTerminal((v) => !v)}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
            showTerminal
              ? "bg-indigo-500/15 border-indigo-500/35 text-indigo-200"
              : "bg-zinc-900/90 border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
          }`}
        >
          <Terminal className="w-3.5 h-3.5" />
          <span>Terminal</span>
        </button>

        <button
          type="button"
          onClick={onExportZip}
          disabled={exportingZip || !hasFiles}
          className="px-3 py-1.5 rounded-lg bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 disabled:opacity-45 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition-all cursor-pointer disabled:cursor-not-allowed"
          title="Download runnable MERN project as ZIP"
        >
          <Download className="w-3.5 h-3.5 text-sky-400" />
          <span>{exportingZip ? "Zipping..." : "Export ZIP"}</span>
        </button>

        <button
          type="button"
          onClick={onPublish}
          className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-xs font-semibold text-white flex items-center gap-1.5 transition-all shadow-xs shadow-indigo-600/30 cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Publish</span>
        </button>
      </div>
    </header>
  );
}
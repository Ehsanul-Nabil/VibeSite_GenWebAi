// import React, { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import toast from "react-hot-toast";
// import {
//   Sparkles,
//   ArrowRight,
//   Layers,
//   Database,
//   ShieldCheck,
//   Code2,
//   Loader2,
//   ArrowLeft,
//   Wand2,
// } from "lucide-react";
// import api from "../api/api";

// const GATEWAY_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

// const STARTER_TEMPLATES = [
//   {
//     title: "SaaS Task & Kanban Board",
//     tag: "Full-Stack + Auth",
//     prompt:
//       "Build a collaborative SaaS task manager with user authentication, drag-and-drop Kanban boards, priority labels, and MongoDB persistence.",
//   },
//   {
//     title: "Modern E-Commerce Store",
//     tag: "Storefront + Cart",
//     prompt:
//       "Create a sleek e-commerce storefront with product categories, search & filter, shopping cart drawer, checkout flow, and order tracking API.",
//   },
//   {
//     title: "AI Analytics Dashboard",
//     tag: "Charts + REST API",
//     prompt:
//       "Build a dark-mode SaaS analytics dashboard with revenue metrics, interactive charts, customer table with search, and CSV export.",
//   },
//   {
//     title: "Booking & Appointment App",
//     tag: "Scheduling + DB",
//     prompt:
//       "Create a service booking platform where users can pick dates, select time slots, submit bookings, and manage appointments in an admin view.",
//   },
// ];

// const STACK_OPTIONS = [
//   { id: "fullstack", label: "Full-Stack (React + Node + MongoDB)", icon: Layers },
//   { id: "frontend", label: "Frontend Only (React + Tailwind)", icon: Code2 },
// ];

// export default function CreateProject() {
//   const navigate = useNavigate();

//   const [projectName, setProjectName] = useState("");
//   const [prompt, setPrompt] = useState("");
//   const [stackType, setStackType] = useState("fullstack");
//   const [includeAuth, setIncludeAuth] = useState(true);
//   const [includeDatabase, setIncludeDatabase] = useState(true);
//   const [creating, setCreating] = useState(false);

//   const handleCreateProject = async (e) => {
//     e.preventDefault();
//     if (!prompt.trim() || creating) return;

//     setCreating(true);
//     try {
//       const { data } = await api.post(`${GATEWAY_URL}/api/projects`, {
//         name: projectName.trim() || undefined,
//         prompt: prompt.trim(),
//         config: {
//           stackType,
//           includeAuth: stackType === "fullstack" ? includeAuth : false,
//           includeDatabase: stackType === "fullstack" ? includeDatabase : false,
//         },
//       });


//       const newProject = data.project || data;
//       if (!newProject?._id) {
//         throw new Error("Project ID missing from server response");
//       }

//       toast.success("Project initialized! Launching Studio...");
//       navigate(`/project/${newProject._id}`);
//     } catch (err) {
//       console.error("Create project error:", err);
//       if (err.response?.status === 401) {
//         toast.error("Please log in to create a project.");
//         navigate("/");
//       } else {
//         toast.error(err.response?.data?.error || "Failed to create project");
//       }
//     } finally {
//       setCreating(false);
//     }
//   };

//   return (
//     <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
//       {/* Top Navigation */}
//       <header className="h-14 px-6 border-b border-zinc-800/80 bg-zinc-900/50 backdrop-blur flex items-center justify-between">
//         <div className="flex items-center gap-4">
//           <button
//             onClick={() => navigate("/dashboard")}
//             className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
//           >
//             <ArrowLeft className="w-4 h-4" /> Dashboard
//           </button>
//           <span className="text-zinc-700">|</span>
//           <span className="font-bold text-sm tracking-tight text-white">
//             VibeSite <span className="text-indigo-400">2.0</span>
//           </span>
//         </div>

//         <span className="text-xs text-zinc-500">New Workspace</span>
//       </header>

//       {/* Main Content */}
//       <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
//         <div className="mb-8">
//           <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-3">
//             <Sparkles className="w-3.5 h-3.5" />
//             <span>Autonomous Full-Stack Builder</span>
//           </div>
//           <h1 className="text-3xl font-bold tracking-tight text-white">
//             Create a New Project
//           </h1>
//           <p className="text-sm text-zinc-400 mt-1.5">
//             Describe what you want to build. Nova will clarify requirements, generate an architecture blueprint, and write the full-stack code.
//           </p>
//         </div>

//         <form onSubmit={handleCreateProject} className="space-y-6">
//           {/* Optional Project Name */}
//           <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
//                 Project Name <span className="text-zinc-600 normal-case">(optional)</span>
//               </label>
//               <input
//                 type="text"
//                 value={projectName}
//                 onChange={(e) => setProjectName(e.target.value)}
//                 placeholder="e.g., PulseCRM, NovaShop, TaskFlow..."
//                 className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition"
//               />
//             </div>

//             {/* Main App Prompt */}
//             <div>
//               <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
//                 What would you like to build? *
//               </label>
//               <textarea
//                 rows={4}
//                 required
//                 value={prompt}
//                 onChange={(e) => setPrompt(e.target.value)}
//                 placeholder="Describe features, pages, user roles, and data models..."
//                 className="w-full px-3.5 py-3 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition resize-none"
//               />
//             </div>



//             {/* Architecture Mode */}
//             <div className="pt-2">
//               <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
//                 Architecture Mode
//               </label>
//               <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
//                 {STACK_OPTIONS.map((opt) => {
//                   const Icon = opt.icon;
//                   const active = stackType === opt.id;
//                   return (
//                     <button
//                       type="button"
//                       key={opt.id}
//                       onClick={() => setStackType(opt.id)}
//                       className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition ${
//                         active
//                           ? "bg-indigo-600/15 border-indigo-500 text-white"
//                           : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700"
//                       }`}
//                     >
//                       <Icon
//                         className={`w-4 h-4 shrink-0 ${
//                           active ? "text-indigo-400" : "text-zinc-500"
//                         }`}
//                       />
//                       <span className="text-xs font-medium">{opt.label}</span>
//                     </button>
//                   );
//                 })}
//               </div>
//             </div>



//             {/* Full-Stack Feature Toggles */}
//             {stackType === "fullstack" && (
//               <div className="flex flex-wrap gap-4 pt-2">
//                 <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
//                   <input
//                     type="checkbox"
//                     checked={includeAuth}
//                     onChange={(e) => setIncludeAuth(e.target.checked)}
//                     className="rounded border-zinc-700 bg-zinc-950 text-indigo-600 focus:ring-indigo-500"
//                   />
//                   <ShieldCheck className="w-4 h-4 text-emerald-400" />
//                   <span>Include User Authentication (JWT)</span>
//                 </label>

//                 <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
//                   <input
//                     type="checkbox"
//                     checked={includeDatabase}
//                     onChange={(e) => setIncludeDatabase(e.target.checked)}
//                     className="rounded border-zinc-700 bg-zinc-950 text-indigo-600 focus:ring-indigo-500"
//                   />
//                   <Database className="w-4 h-4 text-indigo-400" />
//                   <span>Include MongoDB Models &amp; Seed Data</span>
//                 </label>
//               </div>
//             )}
//           </div>

//           {/* Submit Action */}
//           <div className="flex items-center justify-end gap-3">
//             <button
//               type="submit"
//               disabled={creating || !prompt.trim()}
//               className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-white flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition"
//             >
//               {creating ? (
//                 <>
//                   <Loader2 className="w-4 h-4 animate-spin" />
//                   <span>Creating Workspace...</span>
//                 </>
//               ) : (
//                 <>
//                   <span>Start Building in Studio</span>
//                   <ArrowRight className="w-4 h-4" />
//                 </>
//               )}
//             </button>
//           </div>
//         </form>

//         {/* Quick Starter Templates */}
//         <section className="mt-12">
//           <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-4">
//             <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
//             <span>Or Start From a Blueprint</span>
//           </div>

//           <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
//             {STARTER_TEMPLATES.map((tpl) => (
//               <button
//                 key={tpl.title}
//                 type="button"
//                 onClick={() => {
//                   setProjectName(tpl.title);
//                   setPrompt(tpl.prompt);
//                 }}
//                 className="p-4 rounded-xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-indigo-500/40 text-left transition group"
//               >
//                 <div className="flex items-center justify-between mb-1.5">
//                   <span className="text-sm font-semibold text-zinc-200 group-hover:text-indigo-300 transition">
//                     {tpl.title}
//                   </span>
//                   <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
//                     {tpl.tag}
//                   </span>
//                 </div>
//                 <p className="text-xs text-zinc-500 line-clamp-2">{tpl.prompt}</p>
//               </button>
//             ))}
//           </div>
//         </section>
//       </main>
//     </div>
//   );
// }

import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Sparkles,
  ArrowRight,
  Layers,
  Database,
  ShieldCheck,
  Code2,
  Loader2,
  ArrowLeft,
  Wand2,
  FolderUp,
  FileArchive,
  X,
  Plus,
} from "lucide-react";
import api from "../api/api";
import {
  importProjectToBackend,
  pickSingleDirectory,
} from "../utils/importProject";

const GATEWAY_URL = import.meta.env.VITE_SERVER_URL || "http://localhost:3000";

const STARTER_TEMPLATES = [
  {
    title: "SaaS Task & Kanban Board",
    tag: "Full-Stack + Auth",
    prompt:
      "Build a collaborative SaaS task manager with user authentication, drag-and-drop Kanban boards, priority labels, and MongoDB persistence.",
  },
  {
    title: "Modern E-Commerce Store",
    tag: "Storefront + Cart",
    prompt:
      "Create a sleek e-commerce storefront with product categories, search & filter, shopping cart drawer, checkout flow, and order tracking API.",
  },
  {
    title: "AI Analytics Dashboard",
    tag: "Charts + REST API",
    prompt:
      "Build a dark-mode SaaS analytics dashboard with revenue metrics, interactive charts, customer table with search, and CSV export.",
  },
  {
    title: "Booking & Appointment App",
    tag: "Scheduling + DB",
    prompt:
      "Create a service booking platform where users can pick dates, select time slots, submit bookings, and manage appointments in an admin view.",
  },
];

const STACK_OPTIONS = [
  { id: "fullstack", label: "Full-Stack (React + Node + MongoDB)", icon: Layers },
  { id: "frontend", label: "Frontend Only (React + Tailwind)", icon: Code2 },
];

export default function CreateProject() {
  const navigate = useNavigate();
  const folderInputRef = useRef(null);
  const zipInputRef = useRef(null);

  const [projectName, setProjectName] = useState("");
  const [prompt, setPrompt] = useState("");
  const [stackType, setStackType] = useState("fullstack");
  const [includeAuth, setIncludeAuth] = useState(true);
  const [includeDatabase, setIncludeDatabase] = useState(true);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);
  const [queuedFolders, setQueuedFolders] = useState([]);

  const isBusy = creating || importing;

  const handleAuthOrApiError = (err, fallbackMessage) => {
    console.error("Project operation error:", err);
    if (err.response?.status === 401) {
      toast.error("Please log in to continue.");
      navigate("/");
    } else {
      toast.error(err.response?.data?.error || err.message || fallbackMessage);
    }
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!prompt.trim() || isBusy) return;

    setCreating(true);
    try {
      const { data } = await api.post(`${GATEWAY_URL}/api/projects`, {
        name: projectName.trim() || undefined,
        prompt: prompt.trim(),
        config: {
          stackType,
          includeAuth: stackType === "fullstack" ? includeAuth : false,
          includeDatabase: stackType === "fullstack" ? includeDatabase : false,
        },
      });

      const newProject = data.project || data;
      if (!newProject?._id) {
        throw new Error("Project ID missing from server response");
      }

      toast.success("Project initialized! Launching Studio...");
      navigate(`/project/${newProject._id}`);
    } catch (err) {
      handleAuthOrApiError(err, "Failed to create project");
    } finally {
      setCreating(false);
    }
  };

  const runImport = async ({ source, sources }) => {
    if (isBusy) return;
    setImporting(true);
    try {
      const result = await importProjectToBackend({
        api,
        gatewayUrl: GATEWAY_URL,
        source,
        sources,
        name: projectName,
        prompt,
      });

      if (result.collisions?.length) {
        toast(
          `Imported ${result.fileCount} files (${result.collisions.length} duplicate path(s) overwritten).`
        );
      } else {
        toast.success(`Imported ${result.fileCount} files! Opening Studio...`);
      }

      navigate(`/project/${result.project._id}`);
    } catch (err) {
      handleAuthOrApiError(err, "Failed to import project");
    } finally {
      setImporting(false);
    }
  };

  const handleAddFolder = async () => {
    if (isBusy) return;
    try {
      const picked = await pickSingleDirectory(queuedFolders.length);
      if (picked) {
        setQueuedFolders((prev) => [...prev, picked]);
        toast.success(`Added folder "${picked.folderName}"`);
        return;
      }
      if (picked === null) {
        return;
      }
      folderInputRef.current?.click();
    } catch (err) {
      handleAuthOrApiError(err, "Failed to select folder");
    }
  };

  const removeQueuedFolder = (id) => {
    setQueuedFolders((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top Navigation */}
      <header className="h-14 px-6 border-b border-zinc-800/80 bg-zinc-900/50 backdrop-blur flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition"
          >
            <ArrowLeft className="w-4 h-4" /> Dashboard
          </button>
          <span className="text-zinc-700">|</span>
          <span className="font-bold text-sm tracking-tight text-white">
            VibeSite <span className="text-indigo-400">2.0</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={isBusy}
            onClick={handleAddFolder}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-zinc-700/80 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition"
          >
            {importing ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
            ) : (
              <FolderUp className="w-3.5 h-3.5 text-indigo-400" />
            )}
            <span>Add Folder</span>
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => zipInputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 border border-zinc-700/80 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition"
          >
            <FileArchive className="w-3.5 h-3.5 text-indigo-400" />
            <span>Import .ZIP</span>
          </button>

          <input
            ref={folderInputRef}
            type="file"
            webkitdirectory="true"
            directory="true"
            multiple
            hidden
            onChange={(e) => {
              const fileList = Array.from(e.target.files || []);
              e.target.value = "";
              if (!fileList.length) return;
              const rootName =
                fileList[0].webkitRelativePath?.split("/")[0] || "Folder";
              setQueuedFolders((prev) => [
                ...prev,
                {
                  id: `${rootName}-${Date.now()}-${prev.length}`,
                  folderName: rootName,
                  entries: fileList.map((file) => ({
                    file,
                    relPath: file.webkitRelativePath || file.name,
                  })),
                },
              ]);
              toast.success(`Added folder "${rootName}"`);
            }}
          />

          <input
            ref={zipInputRef}
            type="file"
            accept=".zip,application/zip"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) runImport({ source: file });
            }}
          />

          <span className="text-xs text-zinc-500 ml-1">New Workspace</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-6 py-12">
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Autonomous Full-Stack Builder</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white">
            Create a New Project
          </h1>
          <p className="text-sm text-zinc-400 mt-1.5">
            Describe what you want to build, add one or more folders, or import a{" "}
            <code className="text-zinc-300">.zip</code> archive.
          </p>
        </div>

        {/* Queued Multi-Folder Staging Bar */}
        {queuedFolders.length > 0 && (
          <div className="mb-6 bg-indigo-950/30 border border-indigo-500/30 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Queued Folders ({queuedFolders.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {queuedFolders.map((folder) => (
                  <span
                    key={folder.id}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-700 text-xs text-zinc-200"
                  >
                    <span className="font-mono">{folder.folderName}/</span>
                    <span className="text-zinc-400">
                      ({folder.entries.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => removeQueuedFolder(folder.id)}
                      className="text-zinc-400 hover:text-rose-400"
                      title="Remove folder"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isBusy}
                onClick={handleAddFolder}
                className="px-3 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-xs font-medium text-zinc-200 flex items-center gap-1.5 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Another</span>
              </button>

              <button
                type="button"
                disabled={isBusy}
                onClick={() => runImport({ sources: queuedFolders })}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white flex items-center gap-1.5 transition"
              >
                {importing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FolderUp className="w-3.5 h-3.5" />
                )}
                <span>Import {queuedFolders.length} Folder(s)</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleCreateProject} className="space-y-6">
          {/* Optional Project Name */}
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                Project Name{" "}
                <span className="text-zinc-600 normal-case">(optional)</span>
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., PulseCRM, NovaShop, TaskFlow..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            {/* Main App Prompt */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2">
                What would you like to build? *
              </label>
              <textarea
                rows={4}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe features, pages, user roles, and data models..."
                className="w-full px-3.5 py-3 rounded-lg bg-zinc-950 border border-zinc-800 text-sm text-white placeholder-zinc-600 focus:outline-none focus:border-indigo-500 transition resize-none"
              />
            </div>

            {/* Architecture Mode */}
            <div className="pt-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                Architecture Mode
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STACK_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = stackType === opt.id;
                  return (
                    <button
                      type="button"
                      key={opt.id}
                      onClick={() => setStackType(opt.id)}
                      className={`p-3.5 rounded-xl border text-left flex items-center gap-3 transition ${
                        active
                          ? "bg-indigo-600/15 border-indigo-500 text-white"
                          : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700"
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? "text-indigo-400" : "text-zinc-500"
                        }`}
                      />
                      <span className="text-xs font-medium">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Full-Stack Feature Toggles */}
            {stackType === "fullstack" && (
              <div className="flex flex-wrap gap-4 pt-2">
                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAuth}
                    onChange={(e) => setIncludeAuth(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Include User Authentication (JWT)</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeDatabase}
                    onChange={(e) => setIncludeDatabase(e.target.checked)}
                    className="rounded border-zinc-700 bg-zinc-950 text-indigo-600 focus:ring-indigo-500"
                  />
                  <Database className="w-4 h-4 text-indigo-400" />
                  <span>Include MongoDB Models &amp; Seed Data</span>
                </label>
              </div>
            )}
          </div>

          {/* Submit Action */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={isBusy || !prompt.trim()}
              className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold text-white flex items-center gap-2 shadow-lg shadow-indigo-600/20 transition"
            >
              {creating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Creating Workspace...</span>
                </>
              ) : (
                <>
                  <span>Start Building in Studio</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>
        </form>

        {/* Quick Starter Templates */}
        <section className="mt-12">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-4">
            <Wand2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Or Start From a Blueprint</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {STARTER_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => {
                  setProjectName(tpl.title);
                  setPrompt(tpl.prompt);
                }}
                className="p-4 rounded-xl bg-zinc-900/50 hover:bg-zinc-900 border border-zinc-800 hover:border-indigo-500/40 text-left transition group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-zinc-200 group-hover:text-indigo-300 transition">
                    {tpl.title}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-400">
                    {tpl.tag}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 line-clamp-2">{tpl.prompt}</p>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
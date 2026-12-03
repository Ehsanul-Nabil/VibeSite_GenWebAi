// import React, { useEffect, useMemo, useState } from "react";
// import {
//   ChevronDown,
//   ChevronRight,
//   Folder,
//   Code2,
//   FileCode2,
//   FileJson,
//   FileText,
//   Plus,
//   Trash2,
//   Loader2,
// } from "lucide-react";

// function normalizeExplorerPath(rawPath = "") {
//   let clean = String(rawPath).trim().replace(/\\/g, "/");
//   if (!clean.startsWith("/")) {
//     clean = `/${clean}`;
//   }

//   const parts = clean.split("/").filter(Boolean);
//   if (parts.length === 1) {
//     const fileName = parts[0];
//     if (fileName === "index.html") {
//       return { displayPath: `/public/${fileName}`, originalPath: rawPath };
//     }
//     if (fileName === "server.js") {
//       return { displayPath: `/server/${fileName}`, originalPath: rawPath };
//     }
//     return { displayPath: `/client/${fileName}`, originalPath: rawPath };
//   }

//   return { displayPath: `/${parts.join("/")}`, originalPath: rawPath };
// }

// function buildFileTree(filePaths = []) {
//   const root = { name: "", path: "", folders: new Map(), files: [] };

//   for (const rawPath of filePaths) {
//     const { displayPath, originalPath } = normalizeExplorerPath(rawPath);
//     const parts = displayPath.split("/").filter(Boolean);
//     if (parts.length === 0) continue;

//     let current = root;
//     let currentPath = "";

//     for (let i = 0; i < parts.length; i++) {
//       const part = parts[i];
//       currentPath += `/${part}`;
//       const isLast = i === parts.length - 1;

//       if (isLast) {
//         current.files.push({
//           name: part,
//           fullPath: originalPath,
//         });
//       } else {
//         if (!current.folders.has(currentPath)) {
//           current.folders.set(currentPath, {
//             name: part,
//             path: currentPath,
//             folders: new Map(),
//             files: [],
//           });
//         }
//         current = current.folders.get(currentPath);
//       }
//     }
//   }

//   return root;
// }

// function getFileBadgeIcon(fileName, isActiveStream) {
//   if (isActiveStream) {
//     return <Loader2 className="w-3.5 h-3.5 shrink-0 text-sky-400 animate-spin" />;
//   }
//   if (fileName.endsWith(".json")) {
//     return <FileJson className="w-3.5 h-3.5 shrink-0 text-emerald-400" />;
//   }
//   if (
//     fileName.endsWith(".js") ||
//     fileName.endsWith(".jsx") ||
//     fileName.endsWith(".ts") ||
//     fileName.endsWith(".tsx")
//   ) {
//     return <FileCode2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />;
//   }
//   return <FileText className="w-3.5 h-3.5 shrink-0 text-zinc-400" />;
// }

// export default function IdeFileExplorer({
//   files = {},
//   filesGenerated = [],
//   currentFile = null,
//   streamingFiles = {},
//   activeFile,
//   centerTab,
//   onSelectFile,
//   onCreateFile,
//   onDeleteFile,
// }) {
//   const [fileFilter, setFileFilter] = useState("");
//   const [collapsedFolders, setCollapsedFolders] = useState(() => new Set());

//   const filteredPaths = useMemo(() => {
//     const q = fileFilter.trim().toLowerCase();
//     return Object.keys(files)
//       .filter((p) => (!q ? true : p.toLowerCase().includes(q)))
//       .sort((a, b) => a.localeCompare(b));
//   }, [files, fileFilter]);

//   const tree = useMemo(() => buildFileTree(filteredPaths), [filteredPaths]);
//   const generatedSet = useMemo(() => new Set(filesGenerated), [filesGenerated]);

//   useEffect(() => {
//     if (!fileFilter.trim()) return;
//     setCollapsedFolders(new Set());
//   }, [fileFilter]);

//   const toggleFolder = (folderPath) => {
//     setCollapsedFolders((prev) => {
//       const next = new Set(prev);
//       if (next.has(folderPath)) {
//         next.delete(folderPath);
//       } else {
//         next.add(folderPath);
//       }
//       return next;
//     });
//   };

//   const renderFolderNode = (folderNode, depth = 0) => {
//     const isCollapsed = collapsedFolders.has(folderNode.path);
//     const childFolders = Array.from(folderNode.folders.values()).sort((a, b) =>
//       a.name.localeCompare(b.name)
//     );
//     const childFiles = [...folderNode.files].sort((a, b) =>
//       a.name.localeCompare(b.name)
//     );
//     const isComponentsFolder = folderNode.name === "components";
//     const paddingLeft = depth * 14 + 8;

//     return (
//       <div key={folderNode.path}>
//         <div
//           onClick={() => toggleFolder(folderNode.path)}
//           style={{ paddingLeft: `${paddingLeft}px` }}
//           className="group flex items-center justify-between pr-2.5 py-1.5 text-[13px] text-zinc-200 hover:bg-zinc-800/45 cursor-pointer transition-colors"
//         >
//           <div className="flex items-center gap-1.5 min-w-0">
//             {isCollapsed ? (
//               <ChevronRight className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
//             ) : (
//               <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
//             )}

//             {isComponentsFolder ? (
//               <Code2 className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
//             ) : (
//               <Folder className="w-3.5 h-3.5 shrink-0 text-amber-300/90 fill-amber-300/20" />
//             )}

//             <span className="truncate font-normal text-zinc-100">
//               {folderNode.name}
//             </span>
//           </div>

//           <span className="w-1.5 h-1.5 rounded-full bg-zinc-600/80 group-hover:bg-indigo-400 transition-colors shrink-0" />
//         </div>

//         {!isCollapsed && (
//           <div className="relative">
//             <div
//               style={{ left: `${paddingLeft + 13}px` }}
//               className="pointer-events-none absolute top-0 bottom-2 w-px bg-zinc-800"
//             />

//             {childFolders.map((subFolder) => renderFolderNode(subFolder, depth + 1))}

//             {childFiles.map((fileItem) => {
//               const isSelected = activeFile === fileItem.fullPath && centerTab === "code";
//               const isStreaming =
//                 Boolean(streamingFiles?.[fileItem.fullPath]) ||
//                 currentFile === fileItem.fullPath;
//               const isDone = generatedSet.has(fileItem.fullPath) && !isStreaming;

//               return (
//                 <div
//                   key={fileItem.fullPath}
//                   onClick={() => onSelectFile(fileItem.fullPath)}
//                   style={{ paddingLeft: `${(depth + 1) * 14 + 14}px` }}
//                   title={fileItem.fullPath}
//                   className={`group relative flex items-center justify-between pr-2.5 py-1.5 text-[13px] cursor-pointer transition-colors ${
//                     isSelected
//                       ? "bg-[#131c31] text-white border border-[#2b6cb0]/80 rounded-[3px] mx-1"
//                       : isStreaming
//                       ? "bg-sky-950/30 text-sky-200 border border-sky-500/30 rounded-[3px] mx-1"
//                       : "text-zinc-200 hover:bg-zinc-800/45 border border-transparent"
//                   }`}
//                 >
//                   <div className="flex items-center gap-2 min-w-0">
//                     {getFileBadgeIcon(fileItem.name, isStreaming)}
//                     <span className="truncate font-normal">{fileItem.name}</span>
//                   </div>

//                   <div className="flex items-center gap-1.5 shrink-0">
//                     {isStreaming && (
//                       <span
//                         className="w-2 h-2 rounded-full bg-sky-400 animate-ping"
//                         title="Streaming live"
//                       />
//                     )}
//                     {isDone && (
//                       <span
//                         className="w-1.5 h-1.5 rounded-full bg-emerald-400/80"
//                         title="Generated"
//                       />
//                     )}
//                     <button
//                       onClick={(e) => {
//                         e.stopPropagation();
//                         onDeleteFile(fileItem.fullPath);
//                       }}
//                       className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 text-zinc-500 hover:text-rose-400 transition"
//                       title={`Delete ${fileItem.name}`}
//                     >
//                       <Trash2 className="w-3 h-3" />
//                     </button>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         )}
//       </div>
//     );
//   };

//   const rootFolders = Array.from(tree.folders.values()).sort((a, b) =>
//     a.name.localeCompare(b.name)
//   );
//   const rootFiles = [...tree.files].sort((a, b) => a.name.localeCompare(b.name));

//   return (
//     <aside className="w-64 h-full bg-[#060911] border-r border-slate-800/80 flex flex-col select-none">
//       <div className="px-3 py-2 border-b border-slate-800/80 flex items-center justify-between gap-2">
//         <input
//           type="text"
//           value={fileFilter}
//           onChange={(e) => setFileFilter(e.target.value)}
//           placeholder="Filter files..."
//           className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0c1220] border border-slate-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-sky-500/70"
//         />
//         <button
//           onClick={onCreateFile}
//           className="p-1 rounded hover:bg-slate-800 text-zinc-400 hover:text-white transition shrink-0"
//           title="New File"
//         >
//           <Plus className="w-3.5 h-3.5" />
//         </button>
//       </div>

//       <div className="flex-1 overflow-y-auto py-1.5">
//         {rootFolders.map((folderNode) => renderFolderNode(folderNode, 0))}

//         {rootFiles.map((fileItem) => {
//           const isSelected = activeFile === fileItem.fullPath && centerTab === "code";
//           const isStreaming =
//             Boolean(streamingFiles?.[fileItem.fullPath]) ||
//             currentFile === fileItem.fullPath;

//           return (
//             <div
//               key={fileItem.fullPath}
//               onClick={() => onSelectFile(fileItem.fullPath)}
//               title={fileItem.fullPath}
//               className={`group flex items-center justify-between px-3 py-1.5 text-[13px] cursor-pointer transition-colors ${
//                 isSelected
//                   ? "bg-[#131c31] text-white border border-[#2b6cb0]/80 rounded-[3px] mx-1"
//                   : isStreaming
//                   ? "bg-sky-950/30 text-sky-200 border border-sky-500/30 rounded-[3px] mx-1"
//                   : "text-zinc-200 hover:bg-zinc-800/45 border border-transparent"
//               }`}
//             >
//               <div className="flex items-center gap-2 min-w-0">
//                 {getFileBadgeIcon(fileItem.name, isStreaming)}
//                 <span className="truncate font-normal">{fileItem.name}</span>
//               </div>
//               <button
//                 onClick={(e) => {
//                   e.stopPropagation();
//                   onDeleteFile(fileItem.fullPath);
//                 }}
//                 className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 text-zinc-500 hover:text-rose-400 transition"
//                 title={`Delete ${fileItem.name}`}
//               >
//                 <Trash2 className="w-3 h-3" />
//               </button>
//             </div>
//           );
//         })}

//         {rootFolders.length === 0 && rootFiles.length === 0 && (
//           <div className="py-8 px-3 text-center text-xs text-zinc-500">
//             No files found
//           </div>
//         )}
//       </div>
//     </aside>
//   );
// }


import React, { useEffect, useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Folder,
  Code2,
  FileCode2,
  FileJson,
  FileText,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";

function normalizeExplorerPath(rawPath = "") {
  let clean = String(rawPath).trim().replace(/\\/g, "/");
  if (!clean.startsWith("/")) {
    clean = `/${clean}`;
  }

  const parts = clean.split("/").filter(Boolean);
  if (parts.length === 1) {
    const fileName = parts[0];
    if (fileName === "index.html") {
      return { displayPath: `/public/${fileName}`, originalPath: rawPath };
    }
    if (fileName === "server.js") {
      return { displayPath: `/server/${fileName}`, originalPath: rawPath };
    }
    return { displayPath: `/client/${fileName}`, originalPath: rawPath };
  }

  return { displayPath: `/${parts.join("/")}`, originalPath: rawPath };
}

function buildFileTree(filePaths = []) {
  const root = { name: "", path: "", folders: new Map(), files: [] };

  for (const rawPath of filePaths) {
    const { displayPath, originalPath } = normalizeExplorerPath(rawPath);
    const parts = displayPath.split("/").filter(Boolean);
    if (parts.length === 0) continue;

    let current = root;
    let currentPath = "";

    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      currentPath += `/${part}`;
      const isLast = i === parts.length - 1;

      if (isLast) {
        current.files.push({
          name: part,
          fullPath: originalPath,
        });
      } else {
        if (!current.folders.has(currentPath)) {
          current.folders.set(currentPath, {
            name: part,
            path: currentPath,
            folders: new Map(),
            files: [],
          });
        }
        current = current.folders.get(currentPath);
      }
    }
  }

  return root;
}

function getFileBadgeIcon(fileName, isActiveStream) {
  if (isActiveStream) {
    return <Loader2 className="w-3.5 h-3.5 shrink-0 text-sky-400 animate-spin" />;
  }
  if (fileName.endsWith(".json")) {
    return <FileJson className="w-3.5 h-3.5 shrink-0 text-emerald-400" />;
  }
  if (
    fileName.endsWith(".js") ||
    fileName.endsWith(".jsx") ||
    fileName.endsWith(".ts") ||
    fileName.endsWith(".tsx")
  ) {
    return <FileCode2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />;
  }
  return <FileText className="w-3.5 h-3.5 shrink-0 text-zinc-400" />;
}

export default function IdeFileExplorer({
  files = {},
  filesGenerated = [],
  currentFile = null,
  streamingFiles = {},
  isActiveStream = false,
  activeFile,
  centerTab,
  onSelectFile,
  onCreateFile,
  onDeleteFile,
}) {
  const [fileFilter, setFileFilter] = useState("");
  const [collapsedFolders, setCollapsedFolders] = useState(() => new Set());

  const filteredPaths = useMemo(() => {
    const q = fileFilter.trim().toLowerCase();
    return Object.keys(files)
      .filter((p) => (!q ? true : p.toLowerCase().includes(q)))
      .sort((a, b) => a.localeCompare(b));
  }, [files, fileFilter]);

  const tree = useMemo(() => buildFileTree(filteredPaths), [filteredPaths]);
  const generatedSet = useMemo(() => new Set(filesGenerated), [filesGenerated]);

  useEffect(() => {
    if (!fileFilter.trim()) return;
    setCollapsedFolders(new Set());
  }, [fileFilter]);

  const toggleFolder = (folderPath) => {
    setCollapsedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(folderPath)) {
        next.delete(folderPath);
      } else {
        next.add(folderPath);
      }
      return next;
    });
  };

  const renderFolderNode = (folderNode, depth = 0) => {
    const isCollapsed = collapsedFolders.has(folderNode.path);
    const childFolders = Array.from(folderNode.folders.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    const childFiles = [...folderNode.files].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
    const isComponentsFolder = folderNode.name === "components";
    const paddingLeft = depth * 14 + 8;

    return (
      <div key={folderNode.path}>
        <div
          onClick={() => toggleFolder(folderNode.path)}
          style={{ paddingLeft: `${paddingLeft}px` }}
          className="group flex items-center justify-between pr-2.5 py-1.5 text-[13px] text-zinc-200 hover:bg-zinc-800/45 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {isCollapsed ? (
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0 text-zinc-400" />
            )}

            {isComponentsFolder ? (
              <Code2 className="w-3.5 h-3.5 shrink-0 text-cyan-400" />
            ) : (
              <Folder className="w-3.5 h-3.5 shrink-0 text-amber-300/90 fill-amber-300/20" />
            )}

            <span className="truncate font-normal text-zinc-100">
              {folderNode.name}
            </span>
          </div>

          <span className="w-1.5 h-1.5 rounded-full bg-zinc-600/80 group-hover:bg-indigo-400 transition-colors shrink-0" />
        </div>

        {!isCollapsed && (
          <div className="relative">
            <div
              style={{ left: `${paddingLeft + 13}px` }}
              className="pointer-events-none absolute top-0 bottom-2 w-px bg-zinc-800"
            />

            {childFolders.map((subFolder) => renderFolderNode(subFolder, depth + 1))}

            {childFiles.map((fileItem) => {
              const isSelected = activeFile === fileItem.fullPath && centerTab === "code";
              const isStreaming =
                isActiveStream &&
                (Boolean(streamingFiles?.[fileItem.fullPath]) ||
                  currentFile === fileItem.fullPath);
              const isDone = generatedSet.has(fileItem.fullPath) && !isStreaming;

              return (
                <div
                  key={fileItem.fullPath}
                  onClick={() => onSelectFile(fileItem.fullPath)}
                  style={{ paddingLeft: `${(depth + 1) * 14 + 14}px` }}
                  title={fileItem.fullPath}
                  className={`group relative flex items-center justify-between pr-2.5 py-1.5 text-[13px] cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-[#131c31] text-white border border-[#2b6cb0]/80 rounded-[3px] mx-1"
                      : isStreaming
                      ? "bg-sky-950/30 text-sky-200 border border-sky-500/30 rounded-[3px] mx-1"
                      : "text-zinc-200 hover:bg-zinc-800/45 border border-transparent"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {getFileBadgeIcon(fileItem.name, isStreaming)}
                    <span className="truncate font-normal">{fileItem.name}</span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isStreaming && (
                      <span
                        className="w-2 h-2 rounded-full bg-sky-400 animate-ping"
                        title="Streaming live"
                      />
                    )}
                    {isDone && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400/80"
                        title="Generated"
                      />
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFile(fileItem.fullPath);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 text-zinc-500 hover:text-rose-400 transition"
                      title={`Delete ${fileItem.name}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const rootFolders = Array.from(tree.folders.values()).sort((a, b) =>
    a.name.localeCompare(b.name)
  );
  const rootFiles = [...tree.files].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <aside className="w-64 h-full bg-[#060911] border-r border-slate-800/80 flex flex-col select-none">
      <div className="px-3 py-2 border-b border-slate-800/80 flex items-center justify-between gap-2">
        <input
          type="text"
          value={fileFilter}
          onChange={(e) => setFileFilter(e.target.value)}
          placeholder="Filter files..."
          className="flex-1 min-w-0 px-2 py-1 rounded bg-[#0c1220] border border-slate-800 text-xs text-zinc-200 placeholder:text-zinc-500 focus:outline-none focus:border-sky-500/70"
        />
        <button
          onClick={onCreateFile}
          className="p-1 rounded hover:bg-slate-800 text-zinc-400 hover:text-white transition shrink-0"
          title="New File"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto py-1.5">
        {rootFolders.map((folderNode) => renderFolderNode(folderNode, 0))}

        {rootFiles.map((fileItem) => {
          const isSelected = activeFile === fileItem.fullPath && centerTab === "code";
          const isStreaming =
            isActiveStream &&
            (Boolean(streamingFiles?.[fileItem.fullPath]) ||
              currentFile === fileItem.fullPath);

          return (
            <div
              key={fileItem.fullPath}
              onClick={() => onSelectFile(fileItem.fullPath)}
              title={fileItem.fullPath}
              className={`group flex items-center justify-between px-3 py-1.5 text-[13px] cursor-pointer transition-colors ${
                isSelected
                  ? "bg-[#131c31] text-white border border-[#2b6cb0]/80 rounded-[3px] mx-1"
                  : isStreaming
                  ? "bg-sky-950/30 text-sky-200 border border-sky-500/30 rounded-[3px] mx-1"
                  : "text-zinc-200 hover:bg-zinc-800/45 border border-transparent"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                {getFileBadgeIcon(fileItem.name, isStreaming)}
                <span className="truncate font-normal">{fileItem.name}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteFile(fileItem.fullPath);
                }}
                className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-rose-500/20 text-zinc-500 hover:text-rose-400 transition"
                title={`Delete ${fileItem.name}`}
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        {rootFolders.length === 0 && rootFiles.length === 0 && (
          <div className="py-8 px-3 text-center text-xs text-zinc-500">
            No files found
          </div>
        )}
      </div>
    </aside>
  );
}
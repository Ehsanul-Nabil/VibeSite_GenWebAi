// const IGNORED_SEGMENTS = new Set([
//   "node_modules",
//   ".git",
//   "dist",
//   "build",
//   ".next",
//   ".vite",
//   "coverage",
//   "__MACOSX",
// ]);

// const BINARY_EXTENSIONS = new Set([
//   ".png",
//   ".jpg",
//   ".jpeg",
//   ".gif",
//   ".webp",
//   ".ico",
//   ".svgz",
//   ".woff",
//   ".woff2",
//   ".ttf",
//   ".eot",
//   ".otf",
//   ".pdf",
//   ".zip",
//   ".tar",
//   ".gz",
//   ".7z",
//   ".mp3",
//   ".mp4",
//   ".wav",
//   ".avi",
//   ".mov",
//   ".exe",
//   ".dll",
//   ".so",
//   ".dylib",
//   ".db",
//   ".sqlite",
//   ".lockb",
// ]);

// function isUnsafePath(normalizedPath) {
//   return (
//     !normalizedPath ||
//     normalizedPath === "/" ||
//     normalizedPath.includes("..") ||
//     normalizedPath === "/__proto__" ||
//     normalizedPath === "/constructor" ||
//     normalizedPath === "/prototype"
//   );
// }

// function isLikelyBinary(filePath, content) {
//   const lower = filePath.toLowerCase();
//   const dotIdx = lower.lastIndexOf(".");
//   if (dotIdx !== -1 && BINARY_EXTENSIONS.has(lower.slice(dotIdx))) {
//     return true;
//   }
//   return typeof content === "string" && content.includes("\u0000");
// }

// function normalizeEntryPath(rawPath, stripTopFolder = false) {
//   const cleaned = String(rawPath || "")
//     .replace(/\\/g, "/")
//     .replace(/^\/+/, "");
//   const parts = cleaned.split("/").filter(Boolean);
//   if (!parts.length) return { rootName: null, path: null };

//   const rootName = parts.length > 1 ? parts[0] : null;
//   const targetParts = stripTopFolder && parts.length > 1 ? parts.slice(1) : parts;

//   if (targetParts.some((seg) => IGNORED_SEGMENTS.has(seg))) {
//     return { rootName, path: null };
//   }

//   const normalizedPath = `/${targetParts.join("/")}`;
//   if (isUnsafePath(normalizedPath)) {
//     return { rootName, path: null };
//   }

//   return { rootName, path: normalizedPath };
// }

// /**
//  * Extracts text source files from a folder input FileList.
//  */
// export async function extractFilesFromFolder(fileList, fallbackName = "Imported Project") {
//   const files = {};
//   let detectedName = fallbackName;
//   let foundRoot = false;

//   for (const file of Array.from(fileList || [])) {
//     const rawRelPath = file.webkitRelativePath || file.name;
//     const { rootName, path: normalizedPath } = normalizeEntryPath(rawRelPath, false);

//     if (!foundRoot && rootName) {
//       foundRoot = true;
//       detectedName = rootName;
//     }

//     if (!normalizedPath) continue;

//     try {
//       const content = await file.text();
//       if (!isLikelyBinary(normalizedPath, content)) {
//         files[normalizedPath] = content;
//       }
//     } catch {
//       // Skip unreadable files
//     }
//   }

//   return {
//     name: detectedName,
//     files,
//     fileCount: Object.keys(files).length,
//   };
// }

// /**
//  * Unzips a .zip File in the browser and extracts text source files.
//  * Requires `jszip` in the frontend dependencies.
//  */
// export async function unzipProjectFile(zipFile, fallbackName = "Imported Zip Project") {
//   let JSZip;
//   try {
//     const mod = await import("jszip");
//     JSZip = mod.default || mod;
//   } catch {
//     throw new Error("Please install `jszip` in the client app to import .zip files.");
//   }

//   const zip = await JSZip.loadAsync(zipFile);
//   const files = {};
//   const zipBaseName =
//     zipFile?.name?.replace(/\.zip$/i, "").trim() ||
//     fallbackName ||
//     "Imported Zip Project";

//   const entries = Object.values(zip.files).filter((entry) => !entry.dir);

//   for (const entry of entries) {
//     const { path: normalizedPath } = normalizeEntryPath(entry.name, false);
//     if (!normalizedPath) continue;

//     const content = await entry.async("string");
//     if (!isLikelyBinary(normalizedPath, content)) {
//       files[normalizedPath] = content;
//     }
//   }

//   return {
//     name: zipBaseName,
//     files,
//     fileCount: Object.keys(files).length,
//   };
// }

// /**
//  * High-level helper: reads either a folder FileList or a .zip File,
//  * posts to POST /api/projects, and returns the created project.
//  */
// export async function importProjectToBackend({
//   api,
//   gatewayUrl,
//   source, // FileList (folder) or File (.zip)
//   name,
//   prompt,
// }) {
//   const isZip =
//     source instanceof File &&
//     (source.name.toLowerCase().endsWith(".zip") || source.type.includes("zip"));

//   const extracted = isZip
//     ? await unzipProjectFile(source, name)
//     : await extractFilesFromFolder(source, name);

//   if (!extracted.fileCount) {
//     throw new Error("No valid source files found in the selected import.");
//   }

//   const finalName = (name && name.trim()) || extracted.name;
//   const finalPrompt =
//     (prompt && prompt.trim()) || `Imported local project: ${finalName}`;

//   const { data } = await api.post(`${gatewayUrl}/api/projects`, {
//     name: finalName,
//     prompt: finalPrompt,
//     files: extracted.files,
//   });

//   const project = data.project || data;
//   if (!project?._id) {
//     throw new Error("Project ID missing from server response");
//   }

//   return { project, fileCount: extracted.fileCount };
// }



const IGNORED_SEGMENTS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  ".next",
  ".vite",
  "coverage",
  "__MACOSX",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".svgz",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".otf",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".7z",
  ".mp3",
  ".mp4",
  ".wav",
  ".avi",
  ".mov",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".db",
  ".sqlite",
  ".lockb",
]);

function isUnsafePath(normalizedPath) {
  return (
    !normalizedPath ||
    normalizedPath === "/" ||
    normalizedPath.includes("..") ||
    normalizedPath === "/__proto__" ||
    normalizedPath === "/constructor" ||
    normalizedPath === "/prototype"
  );
}

function isLikelyBinary(filePath, content) {
  const lower = filePath.toLowerCase();
  const dotIdx = lower.lastIndexOf(".");
  if (dotIdx !== -1 && BINARY_EXTENSIONS.has(lower.slice(dotIdx))) {
    return true;
  }
  return typeof content === "string" && content.includes("\u0000");
}

function isZipSource(source) {
  if (!source || typeof source !== "object") return false;
  const name = typeof source.name === "string" ? source.name.toLowerCase() : "";
  const type = typeof source.type === "string" ? source.type.toLowerCase() : "";
  return (
    typeof source.arrayBuffer === "function" &&
    (name.endsWith(".zip") || type.includes("zip"))
  );
}

function normalizeEntryPath(rawPath) {
  const cleaned = String(rawPath || "")
    .replace(/\\/g, "/")
    .replace(/^\/+/, "");
  const parts = cleaned.split("/").filter(Boolean);
  if (!parts.length) return { rootName: null, path: null };

  const rootName = parts[0];

  if (parts.some((seg) => IGNORED_SEGMENTS.has(seg))) {
    return { rootName, path: null };
  }

  const normalizedPath = `/${parts.join("/")}`;
  if (isUnsafePath(normalizedPath)) {
    return { rootName, path: null };
  }

  return { rootName, path: normalizedPath };
}

async function readDirectoryHandle(dirHandle, prefix = "", out = []) {
  for await (const [entryName, handle] of dirHandle.entries()) {
    if (IGNORED_SEGMENTS.has(entryName)) continue;

    const relPath = prefix ? `${prefix}/${entryName}` : entryName;
    if (handle.kind === "file") {
      const file = await handle.getFile();
      out.push({ file, relPath });
    } else if (handle.kind === "directory") {
      await readDirectoryHandle(handle, relPath, out);
    }
  }
  return out;
}

export async function pickSingleDirectory(index = 0) {
  if (
    typeof window === "undefined" ||
    typeof window.showDirectoryPicker !== "function"
  ) {
    return undefined;
  }

  try {
    const handle = await window.showDirectoryPicker({ mode: "read" });
    const entries = await readDirectoryHandle(handle, handle.name, []);
    return {
      id: `${handle.name}-${Date.now()}-${index}`,
      folderName: handle.name,
      entries,
    };
  } catch (err) {
    if (err?.name === "AbortError") {
      return null;
    }
    throw err;
  }
}

export async function extractFilesFromFolder(
  folderSource,
  fallbackName = "Imported Project"
) {
  const files = {};
  let detectedName = fallbackName;

  const rawItems = Array.isArray(folderSource?.entries)
    ? folderSource.entries
    : Array.from(folderSource || []).map((file) => ({
        file,
        relPath: file.webkitRelativePath || file.name,
      }));

  for (const { file, relPath } of rawItems) {
    const { rootName, path: normalizedPath } = normalizeEntryPath(relPath);

    if (rootName && detectedName === fallbackName) {
      detectedName = rootName;
    }

    if (!normalizedPath) continue;

    try {
      const content = await file.text();
      if (!isLikelyBinary(normalizedPath, content)) {
        files[normalizedPath] = content;
      }
    } catch {
      // Skip unreadable files
    }
  }

  return {
    name: folderSource?.folderName || detectedName,
    files,
    fileCount: Object.keys(files).length,
  };
}

export async function extractFilesFromMultipleFolders(
  folderSources = [],
  fallbackName = "Multi-Folder Project"
) {
  const mergedFiles = {};
  const folderNames = [];
  const collisions = [];

  for (const source of folderSources) {
    const extracted = await extractFilesFromFolder(source, fallbackName);
    if (extracted.name) {
      folderNames.push(extracted.name);
    }

    for (const [filePath, content] of Object.entries(extracted.files)) {
      if (Object.prototype.hasOwnProperty.call(mergedFiles, filePath)) {
        collisions.push(filePath);
      }
      mergedFiles[filePath] = content;
    }
  }

  const combinedName =
    folderNames.length > 1
      ? folderNames.join("-")
      : folderNames[0] || fallbackName;

  return {
    name: combinedName,
    folderNames,
    collisions,
    files: mergedFiles,
    fileCount: Object.keys(mergedFiles).length,
  };
}

export async function unzipProjectFile(
  zipFile,
  fallbackName = "Imported Zip Project"
) {
  let JSZip;
  try {
    const mod = await import("jszip");
    JSZip = mod.default || mod;
  } catch {
    throw new Error(
      "Please install `jszip` in the client app to import .zip files."
    );
  }

  const buffer = await zipFile.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const files = {};
  const zipBaseName =
    zipFile?.name?.replace(/\.zip$/i, "").trim() ||
    fallbackName ||
    "Imported Zip Project";

  const entries = Object.values(zip.files).filter((entry) => !entry.dir);

  for (const entry of entries) {
    const { path: normalizedPath } = normalizeEntryPath(entry.name);
    if (!normalizedPath) continue;

    const content = await entry.async("string");
    if (!isLikelyBinary(normalizedPath, content)) {
      files[normalizedPath] = content;
    }
  }

  return {
    name: zipBaseName,
    files,
    fileCount: Object.keys(files).length,
  };
}

export async function importProjectToBackend({
  api,
  gatewayUrl,
  source,
  sources,
  name,
  prompt,
}) {
  let extracted;

  if (Array.isArray(sources) && sources.length > 0) {
    extracted = await extractFilesFromMultipleFolders(sources, name);
  } else if (Array.isArray(source) && source.length > 0 && source[0]?.entries) {
    extracted = await extractFilesFromMultipleFolders(source, name);
  } else if (isZipSource(source)) {
    extracted = await unzipProjectFile(source, name);
  } else {
    extracted = await extractFilesFromFolder(source, name);
  }

  if (!extracted.fileCount) {
    throw new Error("No valid source files found in the selected import.");
  }

  const finalName = (name && name.trim()) || extracted.name;
  const finalPrompt =
    (prompt && prompt.trim()) || `Imported local project: ${finalName}`;

  const { data } = await api.post(`${gatewayUrl}/api/projects`, {
    name: finalName,
    prompt: finalPrompt,
    files: extracted.files,
  });

  const project = data.project || data;
  if (!project?._id) {
    throw new Error("Project ID missing from server response");
  }

  return {
    project,
    fileCount: extracted.fileCount,
    collisions: extracted.collisions || [],
  };
}

export default importProjectToBackend;
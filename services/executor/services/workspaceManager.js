// import fs from "fs/promises";
// import path from "path";
// import os from "os";

// const WORKSPACES_ROOT = path.resolve(
//   process.env.WORKSPACES_ROOT || path.join(os.tmpdir(), "vibesite-workspaces")
// );

// // Prevent path traversal outside the project's isolated directory
// export function resolveSafeProjectPath(projectId, relativeFilePath = "") {
//   if (!/^[a-fA-F0-9]{24}$/.test(String(projectId))) {
//     throw new Error("Invalid projectId format");
//   }

//   const projectRoot = path.resolve(WORKSPACES_ROOT, String(projectId));
//   const cleanRel = String(relativeFilePath).replace(/^[/\\]+/, "");
//   const fullPath = path.resolve(projectRoot, cleanRel);

//   const relative = path.relative(projectRoot, fullPath);
//   if (relative.startsWith("..") || path.isAbsolute(relative)) {
//     throw new Error(`Security violation: Path traversal blocked (${relativeFilePath})`);
//   }

//   return { projectRoot, fullPath };
// }

// // Write all files from Project DB into the sandbox filesystem
// export async function syncFilesToWorkspace(projectId, filesMap = {}) {
//   const { projectRoot } = resolveSafeProjectPath(projectId);
//   await fs.mkdir(projectRoot, { recursive: true });

//   for (const [filePath, entry] of Object.entries(filesMap || {})) {
//     const content = typeof entry === "string" ? entry : entry?.content ?? "";
//     const { fullPath } = resolveSafeProjectPath(projectId, filePath);
//     await fs.mkdir(path.dirname(fullPath), { recursive: true });
//     await fs.writeFile(fullPath, content, "utf8");
//   }

//   return projectRoot;
// }

// // Write secret .env inside /server ONLY on the sandbox disk (never stored in public client files)
// export async function writeServerEnvFile(projectId, envVars = {}) {
//   const lines = Object.entries(envVars || {})
//     .filter(([, v]) => v !== undefined && v !== null)
//     .map(([k, v]) => `${k}=${v}`);

//   const { fullPath } = resolveSafeProjectPath(projectId, "/server/.env");
//   await fs.mkdir(path.dirname(fullPath), { recursive: true });
//   await fs.writeFile(fullPath, lines.join("\n") + "\n", "utf8");
// }

// // Read file back from sandbox (used when terminal commands like `npm install` generate package-lock.json)
// export async function readWorkspaceFile(projectId, filePath) {
//   const { fullPath } = resolveSafeProjectPath(projectId, filePath);
//   return fs.readFile(fullPath, "utf8");
// }


import fs from "fs/promises";
import path from "path";
import os from "os";

const WORKSPACES_ROOT = path.resolve(
  process.env.WORKSPACES_ROOT || path.join(os.tmpdir(), "vibesite-workspaces")
);

const INVALID_PATH_CHARS = /[*?"<>|]/;

function isValidRelativeFilePath(relativeFilePath) {
  if (!relativeFilePath || typeof relativeFilePath !== "string") {
    return false;
  }
  const cleaned = relativeFilePath.trim().replace(/^[/\\]+/, "");
  if (!cleaned || INVALID_PATH_CHARS.test(cleaned)) {
    return false;
  }
  return true;
}

// Prevent path traversal outside the project's isolated directory
export function resolveSafeProjectPath(projectId, relativeFilePath = "") {
  if (!/^[a-fA-F0-9]{24}$/.test(String(projectId))) {
    throw new Error("Invalid projectId format");
  }

  const projectRoot = path.resolve(WORKSPACES_ROOT, String(projectId));
  const cleanRel = String(relativeFilePath).replace(/^[/\\]+/, "");
  const fullPath = path.resolve(projectRoot, cleanRel);

  const relative = path.relative(projectRoot, fullPath);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error(`Security violation: Path traversal blocked (${relativeFilePath})`);
  }

  return { projectRoot, fullPath };
}

// Write all valid files from Project DB into the sandbox filesystem
export async function syncFilesToWorkspace(projectId, filesMap = {}) {
  const { projectRoot } = resolveSafeProjectPath(projectId);
  await fs.mkdir(projectRoot, { recursive: true });

  for (const [filePath, entry] of Object.entries(filesMap || {})) {
    if (!isValidRelativeFilePath(filePath)) {
      console.warn(`[workspaceManager] Skipping invalid/wildcard path: ${filePath}`);
      continue;
    }

    const content = typeof entry === "string" ? entry : entry?.content ?? "";
    const { fullPath } = resolveSafeProjectPath(projectId, filePath);
    await fs.mkdir(path.dirname(fullPath), { recursive: true });
    await fs.writeFile(fullPath, content, "utf8");
  }

  return projectRoot;
}

// Write secret .env inside /server ONLY on the sandbox disk (never stored in public client files)
export async function writeServerEnvFile(projectId, envVars = {}) {
  const lines = Object.entries(envVars || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}=${v}`);

  const { fullPath } = resolveSafeProjectPath(projectId, "/server/.env");
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, lines.join("\n") + "\n", "utf8");
}

// Read file back from sandbox (used when terminal commands like `npm install` generate package-lock.json)
export async function readWorkspaceFile(projectId, filePath) {
  if (!isValidRelativeFilePath(filePath)) {
    throw new Error(`Invalid file path: ${filePath}`);
  }
  const { fullPath } = resolveSafeProjectPath(projectId, filePath);
  return fs.readFile(fullPath, "utf8");
}
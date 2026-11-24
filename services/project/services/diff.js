import crypto from "crypto";

export function hashContent(content) {
  return crypto.createHash("md5").update(content).digest("hex").slice(0, 12);
}

// Resolve exact path or fallback to /client/<path> or /server/<path>
function resolveTargetPath(files, rawPath) {
  if (!rawPath) return rawPath;
  const normalized = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  if (files[normalized]) return normalized;
  if (files[`/client${normalized}`]) return `/client${normalized}`;
  if (files[`/server${normalized}`]) return `/server${normalized}`;

  return normalized;
}

// Apply AI file operations (create, update, delete) to project files
export function applyOperations(currentFiles, operations) {
  const files = { ...currentFiles };
  const applied = [];
  const errors = [];

  for (const op of operations) {
    try {
      switch (op.op) {
        case "create": {
          if (!op.content) {
            errors.push(`create ${op.path}: missing content`);
            break;
          }
          const targetPath = op.path.startsWith("/") ? op.path : `/${op.path}`;
          files[targetPath] = {
            content: op.content,
            hash: hashContent(op.content),
          };
          applied.push(`created ${targetPath}`);
          break;
        }

        case "update": {
          const targetPath = resolveTargetPath(files, op.path);
          const existing = files[targetPath];

          if (!existing) {
            errors.push(`update ${op.path}: file not found`);
            break;
          }
          if (!op.search || op.replace == null) {
            errors.push(`update ${targetPath}: missing search/replace`);
            break;
          }

          const currentContent =
            typeof existing === "string" ? existing : existing.content || "";
          const newContent = searchReplace(currentContent, op.search, op.replace);

          if (newContent === null) {
            errors.push(`update ${targetPath}: search string not found`);
            break;
          }

          files[targetPath] = {
            content: newContent,
            hash: hashContent(newContent),
          };
          applied.push(`updated ${targetPath}`);
          break;
        }

        case "delete": {
          const targetPath = resolveTargetPath(files, op.path);
          if (files[targetPath]) {
            delete files[targetPath];
            applied.push(`deleted ${targetPath}`);
          } else {
            errors.push(`delete ${op.path}: file not found`);
          }
          break;
        }

        default:
          errors.push(`unknown op: ${op.op}`);
      }
    } catch (err) {
      errors.push(`${op.op} ${op.path}: ${err.message}`);
    }
  }

  return { files, applied, errors };
}

// Search and replace code with fallback whitespace normalization matching
function searchReplace(content, search, replace) {
  // 1. Try exact match
  if (content.includes(search)) {
    return content.replace(search, () => replace);
  }

  // 2. Try with normalized whitespace (collapse multiple spaces/tabs, trim lines)
  const normalizeWs = (s) =>
    s
      .split("\n")
      .map((line) => line.replace(/\s+/g, " ").trim())
      .join("\n")
      .trim();

  const normalizedContent = normalizeWs(content);
  const normalizedSearch = normalizeWs(search);

  if (normalizedContent.includes(normalizedSearch)) {
    const searchLines = normalizedSearch.split("\n");
    const contentLines = content.split("\n");

    for (let i = 0; i <= contentLines.length - searchLines.length; i++) {
      let match = true;
      for (let j = 0; j < searchLines.length; j++) {
        if (normalizeWs(contentLines[i + j]) !== searchLines[j]) {
          match = false;
          break;
        }
      }
      if (match) {
        const before = contentLines.slice(0, i);
        const after = contentLines.slice(i + searchLines.length);
        return [...before, replace, ...after].join("\n");
      }
    }
  }

  return null;
}
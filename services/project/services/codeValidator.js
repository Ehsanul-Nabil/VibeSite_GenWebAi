// Post-generation code validator and auto-fixer
// Repairs common AI code generation errors for both Frontend (React) and Backend (Node/Express/Mongoose)
import prettier from "prettier";

const VOID_ELEMENTS = [
  "area", "base", "br", "col", "embed", "hr", "img",
  "input", "link", "meta", "param", "source", "track", "wbr",
];

async function formatWithPrettier(code, filePath, warnings) {
  try {
    let parser = null;
    if (filePath.endsWith(".json")) parser = "json";
    else if (filePath.endsWith(".css")) parser = "css";
    else if (filePath.endsWith(".html")) parser = "html";
    else if (filePath.endsWith(".ts") || filePath.endsWith(".tsx")) parser = "typescript";
    else if (filePath.endsWith(".js") || filePath.endsWith(".jsx")) parser = "babel";

    if (!parser) {
      return code.trim() + "\n";
    }

    return await prettier.format(code, {
      parser,
      semi: true,
      singleQuote: false,
      tabWidth: 2,
      trailingComma: "es5",
    });
  } catch (err) {
    warnings.push(`${filePath}: Prettier skipped (${err.message.split("\n")[0]})`);
    return code.trim() + "\n";
  }
}

// Validate and auto-fix common AI-generated code issues
export async function validateAndFixCode(code, filePath, context) {
  const warnings = [];
  const isCSS = filePath.endsWith(".css");
  const isJSON = filePath.endsWith(".json");
  const isJS = filePath.endsWith(".js") || filePath.endsWith(".jsx");
  const isBackend =
    context?.layer === "backend" ||
    filePath.startsWith("/server/") ||
    filePath.startsWith("server/");

  // 1. Strip markdown code fences that some models wrap around code
  const fencePattern = /^```(?:jsx?|javascript|json|css|html|tsx?|react)?\s*\n([\s\S]*?)\n```\s*$/;
  const fenceMatch = code.match(fencePattern);
  if (fenceMatch) {
    code = fenceMatch[1];
    warnings.push(`${filePath}: Stripped markdown code fences`);
  }

  code = code.replace(/^```(?:jsx?|javascript|json|css|html|tsx?|react)?\s*\n/, "");
  code = code.replace(/\n```\s*$/, "");

  if (isCSS || isJSON) {
    const formatted = await formatWithPrettier(code, filePath, warnings);
    return { code: formatted, warnings };
  }

  if (!isJS) {
    return { code, warnings };
  }

  // --- BACKEND (Node.js / Express / Mongoose) Validation ---
  if (isBackend) {
    // Remove accidental TypeScript annotations in Node/Express files
    code = code.replace(
      /(\([^)]*?)\s*:\s*(?:string|number|boolean|any|object|void|Request|Response|NextFunction)\s*([,)])/g,
      (match, before, after) => {
        warnings.push(`${filePath}: Removed TypeScript type annotation in backend file`);
        return `${before}${after}`;
      }
    );

    // Auto-fix relative require() / import paths across /server/* files
    if (context?.allPlannedFiles) {
      const fixResult = fixImportPaths(code, filePath, context.allPlannedFiles);
      code = fixResult.code;
      warnings.push(...fixResult.warnings);
    }

    const formatted = await formatWithPrettier(code, filePath, warnings);
    return { code: formatted, warnings };
  }

  // --- FRONTEND (React / JSX) Validation ---

  // 2. Fix `class=` -> `className=` in JSX
  const classFixRegex = /(<[a-zA-Z][^>]*?)\bclass=/g;
  if (classFixRegex.test(code)) {
    code = code.replace(/(<[a-zA-Z][^>]*?)\bclass=/g, "$1className=");
    warnings.push(`${filePath}: Fixed 'class=' -> 'className='`);
  }

  // 3. Fix `for=` -> `htmlFor=` in JSX labels
  const forFixRegex = /(<label[^>]*?)\bfor=/gi;
  if (forFixRegex.test(code)) {
    code = code.replace(/(<label[^>]*?)\bfor=/gi, "$1htmlFor=");
    warnings.push(`${filePath}: Fixed 'for=' -> 'htmlFor='`);
  }

  // 4. Self-close void elements that aren't self-closed
  for (const tag of VOID_ELEMENTS) {
    const voidRegex = new RegExp(`<${tag}(\\s[^>]*?)?(?<!/)>`, "gi");
    if (voidRegex.test(code)) {
      code = code.replace(
        new RegExp(`<${tag}(\\s[^>]*?)?(?<!/)>`, "gi"),
        (match, attrs) => `<${tag}${attrs || ""} />`
      );
      warnings.push(`${filePath}: Self-closed <${tag}> elements`);
    }
  }

  // 5. Ensure exactly one default export exists on React component files
  const defaultExportCount = (code.match(/export\s+default\s+/g) || []).length;
  if (defaultExportCount === 0) {
    const funcMatch = code.match(/^function\s+([A-Z]\w*)\s*\(/m);
    const constMatch = code.match(/^const\s+([A-Z]\w*)\s*=\s*(?:\(|function)/m);
    const componentName = funcMatch?.[1] || constMatch?.[1];

    if (componentName) {
      const namedExportRegex = new RegExp(`export\\s+(function|const)\\s+${componentName}`);
      if (namedExportRegex.test(code)) {
        code = code.replace(
          new RegExp(`export\\s+(function|const)\\s+${componentName}`),
          `export default $1 ${componentName}`
        );
      } else {
        code = code.trimEnd() + `\n\nexport default ${componentName};\n`;
      }
      warnings.push(`${filePath}: Added missing default export for '${componentName}'`);
    }
  }

  // 6. Remove stray HTML comments inside JSX return blocks
  const htmlCommentRegex = /<!--[\s\S]*?-->/g;
  if (htmlCommentRegex.test(code)) {
    code = code.replace(htmlCommentRegex, "");
    warnings.push(`${filePath}: Removed HTML comments (invalid in JSX)`);
  }

  // 7. Remove accidental TypeScript annotations
  code = code.replace(/:\s*React\.FC(?:<[^>]*>)?\s*=/g, () => {
    warnings.push(`${filePath}: Removed TypeScript React.FC annotation`);
    return " =";
  });

  code = code.replace(
    /(\([^)]*?)\s*:\s*(?:string|number|boolean|any|object|void)\s*([,)])/g,
    (match, before, after) => {
      warnings.push(`${filePath}: Removed TypeScript type annotation`);
      return `${before}${after}`;
    }
  );

  // 8. Ensure React import exists if JSX is used
  const hasJSX = /<[A-Za-z]/.test(code);
  const hasReactImport = /import\s+React/.test(code);
  if (hasJSX && !hasReactImport) {
    code = `import React from 'react';\n${code}`;
    warnings.push(`${filePath}: Added missing React import`);
  }

  // 9. Fix import paths that point to incorrect folders/paths compared to what was planned
  if (context?.allPlannedFiles) {
    const fixResult = fixImportPaths(code, filePath, context.allPlannedFiles);
    code = fixResult.code;
    warnings.push(...fixResult.warnings);
  }

  const formatted = await formatWithPrettier(code, filePath, warnings);
  return { code: formatted, warnings };
}

// Validate and fix code specifically for revision operations
export async function validateRevisionContent(content, filePath, op) {
  if (op === "delete") return { content, warnings: [] };

  const isBackend = filePath.startsWith("/server/") || filePath.startsWith("server/");

  if (op === "create") {
    const result = await validateAndFixCode(content, filePath, {
      layer: isBackend ? "backend" : "frontend",
    });
    return { content: result.code, warnings: result.warnings };
  }

  if (isBackend) {
    return { content, warnings: [] };
  }

  // For frontend update ops (search/replace content), only apply safe JSX fixes
  const warnings = [];

  const classFixRegex = /(<[a-zA-Z][^>]*?)\bclass=/g;
  if (classFixRegex.test(content)) {
    content = content.replace(/(<[a-zA-Z][^>]*?)\bclass=/g, "$1className=");
    warnings.push(`${filePath}: Fixed 'class=' -> 'className=' in replacement`);
  }

  const forFixRegex = /(<label[^>]*?)\bfor=/gi;
  if (forFixRegex.test(content)) {
    content = content.replace(/(<label[^>]*?)\bfor=/gi, "$1htmlFor=");
    warnings.push(`${filePath}: Fixed 'for=' -> 'htmlFor=' in replacement`);
  }

  for (const tag of VOID_ELEMENTS) {
    const voidRegex = new RegExp(`<${tag}(\\s[^>]*?)?(?<!/)>`, "gi");
    if (voidRegex.test(content)) {
      content = content.replace(
        new RegExp(`<${tag}(\\s[^>]*?)?(?<!/)>`, "gi"),
        (match, attrs) => `<${tag}${attrs || ""} />`
      );
      warnings.push(`${filePath}: Self-closed <${tag}> in replacement`);
    }
  }

  return { content, warnings };
}

// --- Import & Require Path Resolution Helpers ---

function getDir(p) {
  const parts = p.split("/");
  parts.pop();
  return parts.join("/") || "/";
}

function resolvePath(baseDir, relativePath) {
  const baseParts = baseDir.split("/").filter(Boolean);
  const relParts = relativePath.split("/").filter(Boolean);

  for (const part of relParts) {
    if (part === ".") {
      continue;
    } else if (part === "..") {
      baseParts.pop();
    } else {
      baseParts.push(part);
    }
  }
  return "/" + baseParts.join("/");
}

function getRelativePath(fromDir, toPath) {
  const fromParts = fromDir.split("/").filter(Boolean);
  const toParts = toPath.split("/").filter(Boolean);

  let commonLength = 0;
  while (
    commonLength < fromParts.length &&
    commonLength < toParts.length &&
    fromParts[commonLength] === toParts[commonLength]
  ) {
    commonLength++;
  }

  const upCount = fromParts.length - commonLength;
  const remainingTo = toParts.slice(commonLength);

  const relParts = [];
  for (let i = 0; i < upCount; i++) {
    relParts.push("..");
  }
  if (relParts.length === 0) {
    relParts.push(".");
  }
  relParts.push(...remainingTo);
  return relParts.join("/");
}

function cleanExtension(p) {
  return p.replace(/\.(js|jsx|css|ts|tsx)$/, "");
}

function fixImportPaths(code, filePath, allPlannedFiles) {
  const warnings = [];
  if (!allPlannedFiles || allPlannedFiles.length === 0) {
    return { code, warnings };
  }

  const currentDir = getDir(filePath);
  const plannedPaths = allPlannedFiles.map((f) =>
    f.path.startsWith("/") ? f.path : "/" + f.path
  );

  // Supports both ESM (`import X from './...'`) and CommonJS (`require('./...')`)
  const importRegex = /(from\s+['"]|import\s+['"]|require\(\s*['"])([^'"]+)(['"]\)?)/g;

  const newCode = code.replace(importRegex, (match, prefix, importTarget, suffix) => {
    if (!importTarget.startsWith(".")) {
      return match;
    }

    const resolvedTarget = resolvePath(currentDir, importTarget);
    const resolvedClean = cleanExtension(resolvedTarget);

    const exactExists = plannedPaths.some((p) => cleanExtension(p) === resolvedClean);
    if (exactExists) {
      return match;
    }

    const importFilename = resolvedClean.split("/").pop();
    if (!importFilename) {
      return match;
    }

    const foundPlannedPath = plannedPaths.find((p) => {
      const plannedClean = cleanExtension(p);
      const plannedFilename = plannedClean.split("/").pop();
      return plannedFilename === importFilename;
    });

    if (foundPlannedPath) {
      const newRelative = getRelativePath(currentDir, foundPlannedPath);
      const finalRelative = newRelative.startsWith(".") ? newRelative : "./" + newRelative;

      const hasExt = /\.(js|jsx|css|ts|tsx)$/.test(importTarget);
      const ext = hasExt ? "." + importTarget.split(".").pop() : "";

      const rewrittenTarget = cleanExtension(finalRelative) + ext;
      if (rewrittenTarget !== importTarget) {
        warnings.push(
          `${filePath}: Corrected path '${importTarget}' to '${rewrittenTarget}' (file planned at '${foundPlannedPath}')`
        );
        return `${prefix}${rewrittenTarget}${suffix}`;
      }
    }

    return match;
  });

  return { code: newCode, warnings };
}
// Fix double-escaped newlines/quotes from AI JSON or raw text output
export function normalizeContent(content) {
  if (!content) return "";

  // Handle cases where structured output returns a parsed JSON object (e.g., package.json)
  if (typeof content !== "string") {
    return JSON.stringify(content, null, 2);
  }

  // Remove BOM if present
  if (content.charCodeAt(0) === 0xfeff) {
    content = content.slice(1);
  }

  // Normalize \r\n to \n
  content = content.replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  // Strip wrapping markdown code fences if the LLM included them in raw output
  const trimmed = content.trim();
  const fenceMatch = trimmed.match(/^```[a-zA-Z0-9_-]*\s*\n([\s\S]*?)\n```\s*$/);
  if (fenceMatch) {
    content = fenceMatch[1];
  }

  const realNewlines = (content.match(/\n/g) || []).length;
  const literalBackslashN = (content.match(/\\n/g) || []).length;

  if (literalBackslashN > realNewlines) {
    // Triple-escaped first: \\\\n -> \\n (leave as literal), then \\n -> \n
    content = content
      .replace(/\\\\n/g, "%%PRESERVED_ESCAPED_N%%")
      .replace(/\\n/g, "\n")
      .replace(/%%PRESERVED_ESCAPED_N%%/g, "\\n")
      .replace(/\\t/g, "\t")
      .replace(/\\r/g, "")
      .replace(/\\\\/g, "\\");
  }

  // Clean up backslash-escaped JSX attributes (e.g., className=\"relative\")
  content = content.replace(/(\w+)=\\"([^"]*?)\\"/g, '$1="$2"');

  // Clean up accidental escaped single quotes in imports/require (e.g., require(\'express\'))
  content = content.replace(/(from\s+|import\s+|require\(\s*)\\'([^']*?)\\'/g, "$1'$2'");

  return content;
}
import React from "react";
import { ExternalLink } from "lucide-react";

function FormattedMessage({ content }) {
  if (!content) return null;

  const lines = String(content).split("\n");
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    if (
      line.trim().startsWith("|") &&
      i + 1 < lines.length &&
      /^\|[\s:-]+\|/.test(lines[i + 1].trim())
    ) {
      const tableLines = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        tableLines.push(lines[i].trim());
        i++;
      }
      blocks.push({ type: "table", lines: tableLines });
    } else {
      blocks.push({ type: "line", text: line });
      i++;
    }
  }

  const renderInline = (text) => {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|https?:\/\/[^\s)]+)/g);
    return tokens.map((part, idx) => {
      if (!part) return null;
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={idx} className="font-semibold text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code
            key={idx}
            className="rounded-md border border-white/10 bg-white/[0.06] px-1.5 py-0.5 font-mono text-xs text-cyan-300"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (/^https?:\/\//.test(part)) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-cyan-400 underline decoration-cyan-400/40 underline-offset-2 hover:text-cyan-300"
          >
            <span className="break-all">{part}</span>
            <ExternalLink className="inline size-3 shrink-0" />
          </a>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1.5">
      {blocks.map((block, bIdx) => {
        if (block.type === "table") {
          const parseRow = (rowStr) =>
            rowStr
              .replace(/^\|/, "")
              .replace(/\|$/, "")
              .split("|")
              .map((cell) => cell.trim());

          const headers = parseRow(block.lines[0]);
          const rows = block.lines.slice(2).map(parseRow);

          return (
            <div
              key={bIdx}
              className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-black/50"
            >
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-white/[0.04] text-white">
                    {headers.map((h, hIdx) => (
                      <th key={hIdx} className="px-3.5 py-2.5 font-semibold">
                        {renderInline(h)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-white/80">
                  {rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="transition hover:bg-white/[0.03]"
                    >
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3.5 py-2">
                          {renderInline(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        if (!block.text.trim()) {
          return <div key={bIdx} className="h-2" />;
        }

        return (
          <p key={bIdx} className="whitespace-pre-wrap leading-7">
            {renderInline(block.text)}
          </p>
        );
      })}
    </div>
  );
}

export default FormattedMessage;
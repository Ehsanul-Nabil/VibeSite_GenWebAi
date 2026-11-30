import React, { useMemo } from "react";
import {
  FileText,
  Gauge,
  Layers,
  ShieldAlert,
  Wrench,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

function parseReportSections(rawText) {
  if (!rawText || typeof rawText !== "string") return [];

  const lines = rawText.split(/\r?\n/);
  const sections = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const headingMatch = line.match(/^#{1,4}\s*(.+)$/);
    if (headingMatch) {
      current = {
        title: headingMatch[1].replace(/\*\*/g, "").trim(),
        paragraphs: [],
        items: [],
      };
      sections.push(current);
      continue;
    }

    if (!current) {
      current = {
        title: "Review Summary",
        paragraphs: [],
        items: [],
      };
      sections.push(current);
    }

    const bulletMatch = line.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      const content = bulletMatch[1].trim();
      const kvMatch = content.match(/^\*\*([^*]+)\*\*[:\s]*(.*)$/);
      if (kvMatch) {
        current.items.push({
          type: "kv",
          label: kvMatch[1].replace(/:$/, "").trim(),
          value: kvMatch[2].replace(/\*\*/g, "").trim(),
        });
      } else {
        current.items.push({
          type: "bullet",
          value: content.replace(/\*\*/g, "").trim(),
        });
      }
    } else {
      current.paragraphs.push(line.replace(/\*\*/g, "").trim());
    }
  }

  return sections;
}

function getSectionIcon(title = "") {
  const lower = title.toLowerCase();
  if (lower.includes("executive") || lower.includes("summary")) return FileText;
  if (lower.includes("quality") || lower.includes("score")) return Gauge;
  if (lower.includes("overview") || lower.includes("metadata")) return Layers;
  if (lower.includes("error") || lower.includes("issue") || lower.includes("flagged"))
    return ShieldAlert;
  return Wrench;
}

export default function FullReviewReport({ report, ai = null, flaggedFiles = [] }) {
  const sections = useMemo(() => parseReportSections(report), [report]);

  if (!report && !ai) return null;

  const score =
    typeof ai?.accuracyScore === "number" ? ai.accuracyScore : null;
  const correctionRate =
    typeof ai?.correctionRate === "number" ? ai.correctionRate : null;

  return (
    <div className="mt-3 rounded-2xl bg-[#090b10] border border-white/10 overflow-hidden shadow-xl">
      {/* Top KPI Strip */}
      <div className="px-4 py-3.5 bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-indigo-500/15 border border-indigo-400/25 text-indigo-300">
            <FileText className="w-4 h-4" />
          </span>
          <div>
            <div className="text-xs font-semibold text-white">
              AI Audit & Moderation Report
            </div>
            <div className="text-[11px] text-white/50">
              Structured breakdown of code, metadata, and bundle checks
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          {score !== null && (
            <div className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 flex items-center gap-2">
              <span className="text-white/55">Accuracy</span>
              <span
                className={`font-semibold ${
                  score >= 75
                    ? "text-emerald-300"
                    : score >= 50
                    ? "text-amber-300"
                    : "text-rose-300"
                }`}
              >
                {score}/100
              </span>
            </div>
          )}

          {correctionRate !== null && (
            <div className="px-2.5 py-1 rounded-lg bg-white/[0.05] border border-white/10 flex items-center gap-2">
              <span className="text-white/55">Corrections</span>
              <span className="font-semibold text-amber-200">
                {correctionRate}%
              </span>
            </div>
          )}

          {ai?.studioPermissionRecommendation && (
            <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 font-medium">
              {ai.studioPermissionRecommendation}
            </span>
          )}
        </div>
      </div>

      {/* Flagged Files Alert Bar */}
      {Array.isArray(flaggedFiles) && flaggedFiles.length > 0 && (
        <div className="px-4 py-2.5 bg-rose-500/10 border-b border-rose-500/20 flex items-center gap-2 text-xs text-rose-200">
          <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          <span>
            <strong>{flaggedFiles.length}</strong> flagged file
            {flaggedFiles.length > 1 ? "s" : ""} detected:{" "}
            <span className="font-mono text-rose-100">
              {flaggedFiles
                .map((f) => (typeof f === "string" ? f : f?.path || f?.file || ""))
                .filter(Boolean)
                .join(", ")}
            </span>
          </span>
        </div>
      )}

      {/* Parsed Sections Grid */}
      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3.5 max-h-[32rem] overflow-y-auto">
        {sections.map((sec, idx) => {
          const Icon = getSectionIcon(sec.title);
          const isExecutive = idx === 0;

          return (
            <section
              key={`${sec.title}-${idx}`}
              className={`rounded-xl bg-white/[0.025] border border-white/10 p-3.5 space-y-2.5 ${
                isExecutive ? "md:col-span-2 bg-white/[0.035]" : ""
              }`}
            >
              <div className="flex items-center gap-2 pb-1.5 border-b border-white/[0.07]">
                <Icon className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                <h4 className="text-xs font-semibold tracking-wide text-white/90 uppercase">
                  {sec.title}
                </h4>
              </div>

              {sec.paragraphs.map((p, pIdx) => (
                <p
                  key={pIdx}
                  className="text-xs leading-relaxed text-white/70"
                >
                  {p}
                </p>
              ))}

              {sec.items.length > 0 && (
                <div className="space-y-1.5">
                  {sec.items.map((item, iIdx) =>
                    item.type === "kv" ? (
                      <div
                        key={iIdx}
                        className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-black/35 border border-white/[0.06] text-xs"
                      >
                        <span className="text-white/55 font-medium shrink-0">
                          {item.label}
                        </span>
                        <span className="text-white/90 sm:text-right break-words">
                          {item.value || "—"}
                        </span>
                      </div>
                    ) : (
                      <div
                        key={iIdx}
                        className="flex items-start gap-2 text-xs text-white/75"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400/80 mt-0.5 shrink-0" />
                        <span>{item.value}</span>
                      </div>
                    )
                  )}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
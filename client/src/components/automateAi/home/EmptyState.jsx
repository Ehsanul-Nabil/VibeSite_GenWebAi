import React from "react";
import { Sparkles } from "lucide-react";
import { QUICK_PROMPTS, TOOL_META } from "./constants";

function EmptyState({ selectedAgentObj, onSelectPrompt }) {
  return (
    <div className="my-auto flex flex-col items-center justify-center py-2 text-center">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
        <Sparkles size={13} />
        <span>
          {selectedAgentObj
            ? `Agent: ${selectedAgentObj.name}`
            : "Autonomous Workspace & Social Assistant"}
        </span>
      </div>

      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        Automate Your{" "}
        <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
          Workspace & Workflows
        </span>
      </h1>

      <p className="mt-2 max-w-lg text-sm text-white/60">
        {selectedAgentObj?.instructions ||
          "Manage Gmail, Calendar, Docs, Sheets, Drive, Tasks, and Instagram with human-in-the-loop approval controls."}
      </p>

      {selectedAgentObj?.tools?.length > 0 && (
        <div className="mt-4 flex max-w-xl flex-wrap items-center justify-center gap-1.5">
          {selectedAgentObj.tools.map((toolId) => {
            const meta = TOOL_META[toolId];
            if (!meta) return null;
            const Icon = meta.icon;
            return (
              <span
                key={toolId}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-white/75"
              >
                <Icon className={`size-3 ${meta.color}`} />
                {meta.label}
              </span>
            );
          })}
        </div>
      )}

      <div className="mt-5 grid w-full max-w-2xl gap-2.5 text-left sm:grid-cols-2">
        {QUICK_PROMPTS.map((item) => (
          <button
            key={item.title}
            type="button"
            onClick={() => onSelectPrompt(item.prompt)}
            className="group cursor-pointer rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 transition hover:border-indigo-500/40 hover:bg-white/[0.06]"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white transition group-hover:text-cyan-300">
                {item.title}
              </span>
              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-white/50">
                {item.badge}
              </span>
            </div>
            <p className="mt-1.5 line-clamp-2 text-xs text-white/50">
              {item.prompt}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

export default EmptyState;
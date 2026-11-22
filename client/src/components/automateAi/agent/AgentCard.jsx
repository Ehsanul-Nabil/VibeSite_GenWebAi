import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Bot, Trash2 } from "lucide-react";
import { TOOL_META } from "../home/constants";

function AgentCard({ agent, onDelete, onSelectAgent }) {
  const tools = Array.isArray(agent?.tools) ? agent.tools : [];
  const visibleTools = tools.slice(0, 4);
  const extraCount = tools.length - visibleTools.length;

  return (
    <div className="group flex min-h-60 flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition hover:border-indigo-500/40 hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-3">
        <div className="grid size-11 place-items-center rounded-xl border border-indigo-500/25 bg-indigo-500/15 text-indigo-400 transition group-hover:border-indigo-400/40 group-hover:bg-indigo-500/20">
          <Bot size={21} />
        </div>

        <button
          type="button"
          onClick={() => onDelete(agent?._id)}
          aria-label="Delete agent"
          title="Delete agent"
          className="cursor-pointer rounded-xl border border-transparent p-2 text-white/40 transition hover:border-red-500/25 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
        >
          <Trash2 size={15} />
        </button>
      </div>

      <h2 className="mt-4 truncate text-base font-semibold text-white transition group-hover:text-cyan-300">
        {agent?.name || "Untitled Agent"}
      </h2>

      <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-6 text-white/55">
        {agent?.instructions || "No instructions provided."}
      </p>

      {visibleTools.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-1.5">
          {visibleTools.map((toolId) => {
            const meta = TOOL_META[toolId];
            if (!meta) return null;
            const Icon = meta.icon;
            return (
              <span
                key={toolId}
                className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-black/40 px-2 py-0.5 text-[11px] text-white/70"
              >
                <Icon className={`size-2.5 ${meta.color}`} />
                {meta.label}
              </span>
            );
          })}
          {extraCount > 0 && (
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[11px] text-white/50">
              +{extraCount} more
            </span>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-3.5">
        <span className="text-[11px] text-white/40">
          {tools.length > 0 ? `${tools.length} tools enabled` : "General agent"}
        </span>

        <Link
          to="/automate"
          onClick={() => onSelectAgent(agent._id)}
          className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white px-3 text-xs font-semibold text-black transition hover:bg-white/90"
        >
          <span>Use agent</span>
          <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}

export default AgentCard;
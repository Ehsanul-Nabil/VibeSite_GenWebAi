import React from "react";
import { Check, ShieldCheck } from "lucide-react";
import { TOOL_CATEGORIES, availableTools } from "./toolsData";

function AgentToolsSelector({ tools, onToggleTool, onSetTools }) {
  const allSelected = tools.length === availableTools.length;

  const handleToggleAll = () => {
    if (allSelected) {
      onSetTools([]);
    } else {
      onSetTools(availableTools.map((t) => t.id));
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Capabilities & Tools
          </h2>
          <p className="mt-0.5 text-xs text-white/50">
            Select which MCP tools this agent can execute ({tools.length} of{" "}
            {availableTools.length} selected).
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleAll}
          className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-white/80 transition hover:border-indigo-500/40 hover:bg-white/[0.08] hover:text-white"
        >
          {allSelected ? "Clear all" : "Select all"}
        </button>
      </div>

      <div className="space-y-5">
        {TOOL_CATEGORIES.map((category) => {
          const categoryTools = availableTools.filter(
            (t) => t.category === category.id
          );

          return (
            <div key={category.id} className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300/80">
                  {category.title}
                </p>
                <span className="text-[11px] text-white/40">
                  {category.description}
                </span>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {categoryTools.map((t) => {
                  const selected = tools?.includes(t.id);
                  const Icon = t.icon;

                  return (
                    <button
                      type="button"
                      key={t.id}
                      onClick={(e) => {
                        e.preventDefault();
                        onToggleTool(t.id);
                      }}
                      className={`group flex cursor-pointer items-start justify-between gap-3 rounded-2xl border p-3.5 text-left transition ${
                        selected
                          ? "border-indigo-500/50 bg-indigo-500/10 shadow-[0_0_25px_rgba(99,102,241,0.12)]"
                          : "border-white/10 bg-black/35 hover:border-white/20 hover:bg-white/[0.04]"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl border ${
                            selected
                              ? "border-indigo-400/30 bg-indigo-500/20"
                              : "border-white/10 bg-white/[0.04]"
                          }`}
                        >
                          <Icon className={`size-4 ${t.iconColor}`} />
                        </div>

                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-xs font-semibold text-white">
                              {t.name}
                            </p>
                            {t.requiresApproval && (
                              <span
                                title="Requires human-in-the-loop approval"
                                className="inline-flex items-center gap-1 rounded-md border border-cyan-500/25 bg-cyan-500/10 px-1.5 py-0.5 text-[10px] font-medium text-cyan-300"
                              >
                                <ShieldCheck className="size-2.5" />
                                Approval
                              </span>
                            )}
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] leading-4 text-white/50">
                            {t.description}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-md border transition ${
                          selected
                            ? "border-indigo-400 bg-indigo-500 text-white"
                            : "border-white/20 text-transparent group-hover:border-white/35"
                        }`}
                      >
                        {selected && <Check size={12} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default AgentToolsSelector;
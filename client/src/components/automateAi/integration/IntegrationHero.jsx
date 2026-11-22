import React from "react";
import { Plug, ShieldCheck } from "lucide-react";

function IntegrationHero({ connectedCount, totalCount }) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div>
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
          <Plug size={13} />
          <span>Settings / Integrations</span>
        </div>

        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Connected{" "}
          <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
            Apps & Services
          </span>
        </h1>

        <p className="mt-2 max-w-xl text-sm text-white/60">
          Authorize your Google Workspace and social accounts so your AI agents
          can take action with human-in-the-loop approval.
        </p>
      </div>

      <div className="flex items-center gap-2 self-start sm:self-end">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs text-white/75">
          <ShieldCheck size={14} className="text-cyan-400" />
          <span>
            <strong className="font-semibold text-white">
              {connectedCount}
            </strong>{" "}
            of {totalCount} active
          </span>
        </span>
      </div>
    </div>
  );
}

export default IntegrationHero;
import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, Workflow } from "lucide-react";

function CreateAgentHeader() {
  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#040404]/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <Link to="/automate" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
            <Workflow size={17} />
          </span>
          <span className="text-sm font-semibold tracking-tight">
            Automate{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
              AI
            </span>
          </span>
        </Link>

        <span className="hidden h-4 w-px bg-white/10 sm:inline-block" />

        <Link
          to="/dashboard"
          className="hidden items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-white/50 transition hover:bg-white/[0.05] hover:text-white sm:inline-flex"
        >
          <span>VibeSite Studio</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>

      <Link
        to="/automate"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-xs font-medium text-white/85 transition hover:border-indigo-500/40 hover:bg-white/[0.08] hover:text-white"
      >
        <ArrowLeft size={14} />
        <span>Back to chat</span>
      </Link>
    </header>
  );
}

export default CreateAgentHeader;
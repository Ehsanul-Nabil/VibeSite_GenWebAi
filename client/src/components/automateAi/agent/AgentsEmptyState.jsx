import React from "react";
import { Link } from "react-router-dom";
import { Bot, Plus, RotateCcw } from "lucide-react";

function AgentsEmptyState({ search, onClearSearch }) {
  return (
    <div className="mt-8 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
      <div className="grid size-12 place-items-center rounded-2xl border border-indigo-500/25 bg-indigo-500/15 text-indigo-400">
        <Bot size={22} />
      </div>

      <h2 className="mt-4 text-base font-semibold text-white">
        {search ? "No matching agents found" : "No agents created yet"}
      </h2>

      <p className="mt-1.5 max-w-sm text-sm leading-6 text-white/55">
        {search
          ? "Try searching with another agent name or instruction keyword."
          : "Create your first AI agent with Gmail, Calendar, Docs, Sheets, Drive, Tasks, or Instagram tools."}
      </p>

      {search ? (
        <button
          type="button"
          onClick={onClearSearch}
          className="mt-5 inline-flex h-9 cursor-pointer items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-xs font-medium text-white transition hover:bg-white/[0.08]"
        >
          <RotateCcw size={13} />
          <span>Reset search</span>
        </button>
      ) : (
        <Link
          to="/automate/agents/new"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-xs font-semibold text-black transition hover:bg-white/90"
        >
          <Plus size={15} />
          <span>Create Your First Agent</span>
        </Link>
      )}
    </div>
  );
}

export default AgentsEmptyState;
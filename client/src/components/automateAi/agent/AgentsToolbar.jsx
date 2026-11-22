import React from "react";
import { Link } from "react-router-dom";
import { Bot, Plus, Search, X } from "lucide-react";

function AgentsToolbar({ search, setSearch, totalCount, filteredCount }) {
  return (
    <>
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
            <Bot size={13} />
            <span>Agent Workspace</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            My{" "}
            <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
              Autonomous Agents
            </span>
          </h1>

          <p className="mt-2 text-sm text-white/60">
            Manage your custom AI agents and launch them directly in chat.
          </p>
        </div>

        <Link
          to="/automate/agents/new"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black transition hover:bg-white/90"
        >
          <Plus size={16} />
          <span>Create Agent</span>
        </Link>
      </div>

      <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-white/40"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search agents by name or instructions..."
            className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] pl-10 pr-9 text-sm text-white backdrop-blur-xl placeholder:text-white/40 transition focus:border-indigo-500/40 focus:bg-white/[0.05] focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-white/40 transition hover:bg-white/10 hover:text-white"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-xs text-white/50">
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
            {search
              ? `Showing ${filteredCount} of ${totalCount} Agents`
              : `${totalCount} ${totalCount === 1 ? "Agent" : "Agents"}`}
          </span>
        </div>
      </div>
    </>
  );
}

export default AgentsToolbar;
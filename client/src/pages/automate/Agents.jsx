import React, { useEffect, useState } from "react";
import { RefreshCcw } from "lucide-react";
import { useAgent } from "../../context/AgentContext";

import AgentsHeader from "../../components/automateAi/agent/AgentsHeader";
import AgentsToolbar from "../../components/automateAi/agent/AgentsToolbar";
import AgentCard from "../../components/automateAi/agent/AgentCard";
import AgentsEmptyState from "../../components/automateAi/agent/AgentsEmptyState";

function Agents() {
  const [search, setSearch] = useState("");
  const {
    agents,
    agentsLoading: loading,
    fetchAgents,
    removeAgent,
    setSelectedAgent,
  } = useAgent();

  const filteredAgents = (agents || []).filter((agent) => {
    const query = search.toLowerCase();

    return (
      agent?.name?.toLowerCase()?.includes(query) ||
      agent?.instructions?.toLowerCase()?.includes(query) ||
      agent?.knowledgeBase?.toLowerCase()?.includes(query)
    );
  });

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  const handleDelete = async (id) => {
    try {
      await removeAgent(id);
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#040404] text-white">
      {/* VibeSite Studio Ambient Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-3xl"
      />

      <div className="relative z-10">
        <AgentsHeader />

        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <AgentsToolbar
            search={search}
            setSearch={setSearch}
            totalCount={agents?.length || 0}
            filteredCount={filteredAgents.length}
          />

          {loading ? (
            <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-white/50">
              <RefreshCcw size={22} className="animate-spin text-indigo-400" />
              <p className="text-sm">Loading your agents...</p>
            </div>
          ) : filteredAgents.length > 0 ? (
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredAgents.map((agent) => (
                <AgentCard
                  key={agent?._id}
                  agent={agent}
                  onDelete={handleDelete}
                  onSelectAgent={setSelectedAgent}
                />
              ))}
            </div>
          ) : (
            <AgentsEmptyState
              search={search}
              onClearSearch={() => setSearch("")}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default Agents;
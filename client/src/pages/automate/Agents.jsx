// import React, { useEffect, useState } from "react";
// import { Link } from "react-router-dom";
// import {
//   ArrowLeft,
//   Bot,
//   Plus,
//   RefreshCcw,
//   Search,
//   Trash,
//   Workflow,
// } from "lucide-react";
// import { useAgent } from "../../context/AgentContext";

// const darkPanel =
//   "border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

// const whiteBtn =
//   "inline-flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-zinc-900 transition hover:bg-zinc-200";

// function Agents() {
//   const [search, setSearch] = useState("");
//   const {
//     agents,
//     agentsLoading: loading,
//     fetchAgents,
//     removeAgent,
//     setSelectedAgent,
//   } = useAgent();

//   const filteredAgents = (agents || []).filter((agent) => {
//     const query = search.toLowerCase();

//     return (
//       agent?.name?.toLowerCase()?.includes(query) ||
//       agent?.instructions?.toLowerCase()?.includes(query) ||
//       agent?.knowledgeBase?.toLowerCase()?.includes(query)
//     );
//   });

//   useEffect(() => {
//     fetchAgents();
//   }, [fetchAgents]);

//   const handleDelete = async (id) => {
//     try {
//       await removeAgent(id);
//     } catch (error) {
//       console.error(error);
//     }
//   };

//   return (
//     <div className="relative min-h-screen bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
//       <div
//         aria-hidden
//         className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
//       />
//       <div className="relative z-10">
//         <header className="z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
//           <Link to="/automate" className="flex items-center gap-2.5">
//             <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
//               <Workflow size={17} />
//             </span>
//             <span className="text-sm font-medium tracking-tight">
//               Automate AI
//             </span>
//           </Link>

//           <Link
//             to="/automate"
//             className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
//           >
//             <ArrowLeft size={14} />
//             <span>Back to chat</span>
//           </Link>
//         </header>

//         <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
//           <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
//             <div>
//               <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-violet-300/80">
//                 <Bot size={15} />
//                 <span>Agent workspace</span>
//               </div>

//               <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
//                 My Agents
//               </h1>

//               <p className="mt-2 text-sm text-zinc-500">
//                 Manage your AI agents and choose one to get started.
//               </p>
//             </div>

//             <Link to="/automate/agents/new" className={whiteBtn}>
//               <Plus size={16} />
//               <span>Create Agent</span>
//             </Link>
//           </div>

//           <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
//             <div className="relative w-full sm:max-w-sm">
//               <Search
//                 size={17}
//                 className="pointer-events-none absolute left-3 top-1/2 z-20 -translate-y-1/2 text-zinc-500"
//               />
//               <input
//                 type="text"
//                 value={search}
//                 onChange={(event) => setSearch(event.target.value)}
//                 placeholder="Search agents..."
//                 className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] pl-9 pr-3 text-sm text-white backdrop-blur-xl placeholder:text-zinc-500 focus:border-white/25 focus:outline-none focus:ring-2 focus:ring-white/10"
//               />
//             </div>

//             <p className="text-xs text-zinc-500">{agents?.length || 0} Agents</p>
//           </div>

//           {loading ? (
//             <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-zinc-500">
//               <RefreshCcw size={22} className="animate-spin text-zinc-300" />
//               <p className="text-sm">Loading your agents...</p>
//             </div>
//           ) : filteredAgents.length > 0 ? (
//             <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//               {filteredAgents.map((agent) => {
//                 const agentId = agent?._id;
//                 return (
//                   <div
//                     key={agentId}
//                     className={`group flex min-h-56 flex-col rounded-2xl p-5 transition hover:border-white/25 hover:bg-white/[0.06] ${darkPanel}`}
//                   >
//                     <div className="flex items-start justify-between gap-3">
//                       <div className="grid size-11 place-items-center rounded-xl bg-white text-zinc-900 shadow-[0_8px_24px_rgba(255,255,255,0.1)]">
//                         <Bot size={22} />
//                       </div>
//                       <button
//                         type="button"
//                         onClick={() => handleDelete(agent?._id)}
//                         className="rounded-lg p-2 text-zinc-500 transition hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
//                       >
//                         <Trash size={16} />
//                       </button>
//                     </div>

//                     <h2 className="mt-5 truncate text-base font-medium text-white">
//                       {agent?.name || "Untitled Agent"}
//                     </h2>

//                     <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-zinc-500">
//                       {agent?.instructions || "No instructions provided."}
//                     </p>

//                     <div className="mt-5 flex items-center justify-between border-t border-white/[0.08] pt-4">
//                       <span className="text-xs text-zinc-600">My Agents</span>
//                       <Link
//                         to="/automate"
//                         onClick={() => setSelectedAgent(agent._id)}
//                         className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-zinc-300 transition hover:bg-white/10 hover:text-white"
//                       >
//                         <span>Use agent</span>
//                         <ArrowLeft size={16} className="shrink-0 rotate-180" />
//                       </Link>
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           ) : (
//             <div className="mt-6 flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-5 text-center">
//               <div className="grid size-12 place-items-center rounded-xl bg-white text-zinc-900">
//                 <Bot size={23} />
//               </div>

//               <h2 className="mt-4 text-base font-medium text-white">
//                 {search ? "No agents found" : "No agents yet"}
//               </h2>

//               <p className="mt-2 max-w-sm text-sm leading-6 text-zinc-500">
//                 {search
//                   ? "Try searching with another name or keyword."
//                   : "Create your first AI agent to get started."}
//               </p>
//             </div>
//           )}
//         </main>
//       </div>
//     </div>
//   );
// }

// export default Agents;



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
// import React, { useState } from "react";
// import KnowledgeBaseManager from "../../components/automateAi/KnowledgeBaseManager";
// import { useNavigate } from "react-router-dom";
// import { Bot, Sparkles } from "lucide-react";
// import { useAgent } from "../../context/AgentContext";

// import CreateAgentHeader from "../../components/automateAi/createAgent/CreateAgentHeader";
// import AgentBasicsFields from "../../components/automateAi/createAgent/AgentBasicsFields";
// import AgentToolsSelector from "../../components/automateAi/createAgent/AgentToolsSelector";

// function CreateAgent() {
//   const [name, setName] = useState("");
//   const [instructions, setInstructions] = useState("");
//   const [knowledgeBase, setKnowledgeBase] = useState("");
//   const [tools, setTools] = useState([]);
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);
//   const [knowledgeDocs, setKnowledgeDocs] = useState([]);

//   const navigate = useNavigate();
//   const { addAgent } = useAgent();

//   const toggleTool = (tool) => {
//     setTools((prevTools) => {
//       if (prevTools?.includes(tool)) {
//         return prevTools.filter((t) => t !== tool);
//       }
//       return [...prevTools, tool];
//     });
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     setError("");
//     setLoading(true);
//     try {
//       await addAgent({
//         name,
//         knowledgeBase,
//         instructions,
//         tools,
//       });

//       navigate("/automate/agents");
//     } catch (err) {
//       console.error(err);
//       setError(err?.response?.data?.message || "Unable to create agent");
//     } finally {
//       setLoading(false);
//     }
//   };

//   return (
//     <div className="relative min-h-screen bg-[#040404] text-white">
//       {/* VibeSite Studio Ambient Glow */}
//       <div
//         aria-hidden
//         className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)]"
//       />
//       <div
//         aria-hidden
//         className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-3xl"
//       />

//       <div className="relative z-10">
//         <CreateAgentHeader />

//         <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
//           <div className="mb-8">
//             <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
//               <Sparkles size={13} />
//               <span>Agent Studio</span>
//             </div>

//             <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
//               Create an{" "}
//               <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
//                 Autonomous Agent
//               </span>
//             </h1>

//             <p className="mt-2 text-sm text-white/60">
//               Configure custom instructions, knowledge base context, and
//               connected MCP tools.
//             </p>
//           </div>

//           <form
//             onSubmit={handleSubmit}
//             className="space-y-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8"
//           >
//             <AgentBasicsFields
//               name={name}
//               setName={setName}
//               instructions={instructions}
//               setInstructions={setInstructions}
//               knowledgeBase={knowledgeBase}
//               setKnowledgeBase={setKnowledgeBase}
//             />

//             <div className="h-px bg-white/[0.08]" />

//             <AgentToolsSelector
//               tools={tools}
//               onToggleTool={toggleTool}
//               onSetTools={setTools}
//             />

//             {error && (
//               <p
//                 role="alert"
//                 className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-300"
//               >
//                 {error}
//               </p>
//             )}

//             <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-6">
//               <button
//                 type="button"
//                 className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-white/70 transition hover:bg-white/[0.08] hover:text-white"
//                 onClick={() => navigate("/automate")}
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 disabled={loading}
//                 className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 text-xs font-semibold text-black transition hover:bg-white/90 disabled:opacity-50"
//               >
//                 <Bot size={15} />
//                 <span>{loading ? "Creating..." : "Create Agent"}</span>
//               </button>
//             </div>
//           </form>
//         </main>
//       </div>
//     </div>
//   );
// }

// export default CreateAgent;

import React, { useState } from "react";
import KnowledgeBaseManager from "../../components/automateAi/KnowledgeBaseManager";
import { useNavigate } from "react-router-dom";
import { Bot, Sparkles } from "lucide-react";
import { useAgent } from "../../context/AgentContext";

import CreateAgentHeader from "../../components/automateAi/createAgent/CreateAgentHeader";
import AgentBasicsFields from "../../components/automateAi/createAgent/AgentBasicsFields";
import AgentToolsSelector from "../../components/automateAi/createAgent/AgentToolsSelector";

function CreateAgent() {
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [knowledgeBase, setKnowledgeBase] = useState("");
  const [tools, setTools] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [knowledgeDocs, setKnowledgeDocs] = useState([]);

  const navigate = useNavigate();
  const { addAgent } = useAgent();

  const toggleTool = (tool) => {
    setTools((prevTools) => {
      if (prevTools?.includes(tool)) {
        return prevTools.filter((t) => t !== tool);
      }
      return [...prevTools, tool];
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await addAgent({
        name,
        knowledgeBase,
        instructions,
        tools,
      });

      navigate("/automate/agents");
    } catch (err) {
      console.error(err);
      setError(err?.response?.data?.message || "Unable to create agent");
    } finally {
      setLoading(false);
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
        <CreateAgentHeader />

        <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
          <div className="mb-8">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3.5 py-1 text-xs font-medium text-indigo-300">
              <Sparkles size={13} />
              <span>Agent Studio</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Create an{" "}
              <span className="bg-gradient-to-r from-cyan-400 via-sky-400 to-indigo-400 bg-clip-text text-transparent">
                Autonomous Agent
              </span>
            </h1>

            <p className="mt-2 text-sm text-white/60">
              Configure custom instructions, knowledge base context, and
              connected MCP tools.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-8 rounded-3xl border border-white/10 bg-white/[0.03] p-5 shadow-[0_24px_60px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:p-8"
          >
            <AgentBasicsFields
              name={name}
              setName={setName}
              instructions={instructions}
              setInstructions={setInstructions}
              knowledgeBase={knowledgeBase}
              setKnowledgeBase={setKnowledgeBase}
            />

            <div className="h-px bg-white/[0.08]" />

            <AgentToolsSelector
              tools={tools}
              onToggleTool={toggleTool}
              onSetTools={setTools}
            />

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/25 bg-red-500/10 px-4 py-3 text-xs text-red-300"
              >
                {error}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-6">
              <button
                type="button"
                className="cursor-pointer rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-xs font-medium text-white/70 transition hover:bg-white/[0.08] hover:text-white"
                onClick={() => navigate("/automate")}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 text-xs font-semibold text-black transition hover:bg-white/90 disabled:opacity-50"
              >
                <Bot size={15} />
                <span>{loading ? "Creating..." : "Create Agent"}</span>
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}

export default CreateAgent;
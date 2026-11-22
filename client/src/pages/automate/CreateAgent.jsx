// import React, { useState } from "react";
// import { Link, useNavigate } from "react-router-dom";
// import { ArrowLeft, Bot, Check, Workflow } from "lucide-react";
// import { useAgent } from "../../context/AgentContext";

// const availableTools = [
//   {
//     id: "web_search",
//     name: "Web Search",
//     description:
//       "Search the web for real-time information, news, tutorials, documentation, and answers to your questions.",
//   },
//   {
//     id: "analyze_image",
//     name: "Image Analyzer",
//     description:
//       "Analyze images to identify objects, understand visual content, and answer questions about images.",
//   },
//   {
//     id: "send_email",
//     name: "Send Email",
//     description:
//       "Compose and send emails directly through your connected Gmail account.",
//   },
//   {
//     id: "create_calender_event",
//     name: "Create Calendar Event",
//     description:
//       "Create and schedule events in your Google Calendar with titles, descriptions, dates, and times.",
//   },
//   {
//     id: "list_emails",
//     name: "Email Manager",
//     description:
//       "Search and retrieve emails from your Gmail inbox, including unread messages and emails from specific senders.",
//   },
//   {
//     id: "list_calender_events",
//     name: "Calendar Manager",
//     description:
//       "View and retrieve your Google Calendar events, meetings, and upcoming schedules.",
//   },
//   {
//     id: "publish_instagram_post",
//     name: "Instagram Publisher",
//     description:
//       "Publish images to your connected Instagram account with AI-generated or custom captions and hashtags.",
//   },
//   {
//     id: "create_google_doc",
//     name: "Create Google Doc",
//     description: "Generate reports, meeting notes, or proposals in Google Docs and get a shareable link.",
//   },
//   {
//     id: "read_google_doc",
//     name: "Read Google Doc",
//     description: "Read and summarize content from existing Google Docs.",
//   },
//   {
//     id: "append_sheet_row",
//     name: "Google Sheets Writer",
//     description: "Log leads, expenses, or extracted data as new rows in Google Sheets.",
//   },
//   {
//     id: "read_sheet",
//     name: "Google Sheets Reader",
//     description: "Read and analyze rows from your Google Spreadsheets.",
//   },
//   {
//     id: "search_drive_files",
//     name: "Google Drive Search",
//     description: "Search, list, and retrieve links to files and folders in Google Drive.",
//   },
//   {
//     id: "create_task",
//     name: "Create Google Task",
//     description: "Turn emails or chat instructions into to-do items with due dates in Google Tasks.",
//   },
//   {
//     id: "list_tasks",
//     name: "Google Tasks Manager",
//     description: "View and track your pending to-do items in Google Tasks.",
//   },
//   {
//     id: "create_spreadsheet",
//     name: "Create Google Spreadsheet",
//     description:
//       "Create a new Google Spreadsheet with a title, custom tab name, and optional initial rows.",
//   },
// ];

// const darkPanel =
//   "border border-white/10 bg-white/[0.04] shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl";

// const fieldCls =
//   "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 text-sm text-white backdrop-blur-xl placeholder:text-zinc-500 focus:border-white/25 focus:outline-none";

// function CreateAgent() {
//   const [name, setName] = useState("");
//   const [instructions, setInstructions] = useState("");
//   const [knowledgeBase, setKnowledgeBase] = useState("");
//   const [tools, setTools] = useState([]);
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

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

//         <main className="mx-auto w-full max-w-2xl px-5 pb-12 pt-10 sm:px-8 sm:pt-14">
//           <div className="mb-9">
//             <div className="mb-5 grid size-12 place-items-center rounded-2xl bg-white text-zinc-900 shadow-[0_10px_40px_rgba(255,255,255,0.12)]">
//               <Bot size={24} />
//             </div>

//             <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
//               Create an agent
//             </h1>

//             <p className="mt-2 text-sm text-zinc-500">
//               Configure your AI agent and define what it can do.
//             </p>
//           </div>

//           <form
//             onSubmit={handleSubmit}
//             className={`space-y-7 rounded-3xl p-5 sm:p-7 ${darkPanel}`}
//           >
//             <section className="space-y-5">
//               <div>
//                 <label
//                   htmlFor="agent-name"
//                   className="mb-2 block text-xs font-medium text-zinc-300"
//                 >
//                   Agent Name
//                 </label>
//                 <input
//                   id="agent-name"
//                   type="text"
//                   onChange={(e) => setName(e.target.value)}
//                   value={name}
//                   placeholder="e.g. Research Assistant"
//                   maxLength={100}
//                   required
//                   className={`h-11 ${fieldCls}`}
//                 />
//               </div>

//               <div>
//                 <label
//                   htmlFor="instructions"
//                   className="mb-2 block text-xs font-medium text-zinc-300"
//                 >
//                   Instructions
//                 </label>
//                 <input
//                   id="instructions"
//                   type="text"
//                   onChange={(e) => setInstructions(e.target.value)}
//                   value={instructions}
//                   placeholder="Instructions"
//                   maxLength={100}
//                   required
//                   className={`h-11 ${fieldCls}`}
//                 />
//               </div>

//               <div>
//                 <label
//                   htmlFor="knowledgeBase"
//                   className="mb-2 block text-xs font-medium text-zinc-300"
//                 >
//                   Knowledge Base
//                 </label>
//                 <textarea
//                   id="knowledgeBase"
//                   onChange={(e) => setKnowledgeBase(e.target.value)}
//                   value={knowledgeBase}
//                   placeholder="You are a helpful AI assistant. Your job is to..."
//                   required
//                   className={`min-h-40 resize-y py-3 leading-6 ${fieldCls}`}
//                 />
//               </div>
//             </section>

//             <section>
//               <div className="mb-3">
//                 <h2 className="text-xs font-medium text-zinc-300">Tools</h2>
//                 <p className="mt-1 text-xs text-zinc-500">
//                   Select the capabilities available to your agent.
//                 </p>
//               </div>

//               <div className="overflow-hidden rounded-2xl border border-white/10">
//                 {availableTools.map((t, index) => {
//                   const selected = tools?.includes(t.id);

//                   return (
//                     <button
//                       type="button"
//                       key={t.id}
//                       onClick={(e) => {
//                         e.preventDefault();
//                         toggleTool(t.id);
//                       }}
//                       className={`flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition ${
//                         index !== 0 ? "border-t border-white/[0.08]" : ""
//                       } ${
//                         selected
//                           ? "bg-white/[0.09]"
//                           : "bg-white/[0.02] hover:bg-white/[0.05]"
//                       }`}
//                     >
//                       <div>
//                         <p className="text-xs font-medium text-zinc-100">
//                           {t.name}
//                         </p>
//                         <p className="mt-1 text-[11px] text-zinc-500">
//                           {t.description}
//                         </p>
//                       </div>

//                       <span
//                         className={`flex size-[18px] shrink-0 items-center justify-center rounded-md border ${
//                           selected
//                             ? "border-white bg-white text-zinc-900"
//                             : "border-white/20 text-transparent"
//                         }`}
//                       >
//                         {selected && <Check size={12} />}
//                       </span>
//                     </button>
//                   );
//                 })}
//               </div>
//             </section>

//             {error && (
//               <p
//                 role="alert"
//                 className="rounded-xl border border-red-500/20 bg-red-500/[0.08] px-4 py-3 text-xs text-red-300"
//               >
//                 {error}
//               </p>
//             )}

//             <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] pt-5">
//               <button
//                 type="button"
//                 className="rounded-xl px-4 py-2 text-xs text-zinc-400 transition hover:bg-white/10 hover:text-white"
//                 onClick={() => navigate("/automate")}
//               >
//                 Cancel
//               </button>
//               <button
//                 type="submit"
//                 disabled={loading}
//                 className="h-10 rounded-xl bg-white px-5 text-xs font-medium text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-50"
//               >
//                 {loading ? "Creating..." : "Create Agent"}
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
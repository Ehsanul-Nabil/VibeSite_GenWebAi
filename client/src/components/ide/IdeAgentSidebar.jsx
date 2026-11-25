import React, { useState } from "react";
import {
  Sparkles,
  Send,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";

export default function IdeAgentSidebar({
  project,
  sendingChat,
  onSendChat,
  onApproveBuild,
}) {
  const [chatInput, setChatInput] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat) return;
    onSendChat(chatInput);
    setChatInput("");
  };

  return (
    <aside className="w-88 bg-zinc-900/70 border-l border-zinc-800 flex flex-col">
      <div className="p-3 border-b border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold text-zinc-200">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>Autonomous Engineer</span>
        </div>
        {project.currentFile && (
          <span className="text-[11px] font-mono text-indigo-400 truncate max-w-[160px]">
            {project.currentFile}
          </span>
        )}
      </div>

      {/* Messages & Agent Activity Feed */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 text-xs">
        {(project.messages || []).map((msg, idx) => (
          <div
            key={idx}
            className={`p-3 rounded-xl leading-relaxed ${
              msg.role === "user"
                ? "bg-indigo-600 text-white ml-6"
                : "bg-zinc-950 border border-zinc-800 text-zinc-300 mr-4"
            }`}
          >
            <p className="whitespace-pre-wrap">{msg.content}</p>
            {msg.quickReplies?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {msg.quickReplies.map((qr) => (
                  <button
                    key={qr}
                    onClick={() =>
                      qr.toLowerCase().includes("develop")
                        ? onApproveBuild()
                        : onSendChat(qr)
                    }
                    className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-indigo-600 text-[11px] text-zinc-200 hover:text-white transition"
                  >
                    {qr}
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {/* HITL Plan & Develop Approval Card */}
        {project.status === "awaiting_approval" && !project.pendingToolApproval && (
          <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-500/40 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-300">
                Architecture Blueprint Ready
              </span>
              <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                {project.estimatedCredits || 50} credits
              </span>
            </div>
            <ul className="space-y-1 text-[11px] text-zinc-300">
              {(project.brief?.selectedFeatures || []).map((feat) => (
                <li key={feat} className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={onApproveBuild}
              className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition"
            >
              Approve &amp; Develop Full-Stack App
            </button>
          </div>
        )}

        {/* HITL Sensitive Command / Destructive Tool Approval Card */}
        {project.pendingToolApproval && (
          <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-500/40 space-y-2">
            <div className="flex items-center gap-1.5 text-amber-300 font-semibold">
              <AlertTriangle className="w-4 h-4" />
              <span>Action Approval Required</span>
            </div>
            <p className="text-[11px] text-zinc-300">
              {project.pendingToolApproval.reason}
            </p>
          </div>
        )}
      </div>

      {/* Chat Input Box */}
      <form
        onSubmit={handleSubmit}
        className="p-3 border-t border-zinc-800 flex items-center gap-2"
      >
        <input
          type="text"
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder={
            project.status === "clarifying"
              ? "Reply to Nova or click a chip..."
              : "Ask AI to modify frontend, API, or DB..."
          }
          className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"
        />
        <button
          type="submit"
          disabled={sendingChat}
          className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </aside>
  );
}
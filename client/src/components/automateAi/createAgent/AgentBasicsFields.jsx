import React from "react";

const fieldCls =
  "w-full rounded-xl border border-white/10 bg-black/40 px-3.5 text-sm text-white placeholder:text-white/35 transition focus:border-indigo-500/50 focus:bg-black/60 focus:outline-none";

function AgentBasicsFields({
  name,
  setName,
  instructions,
  setInstructions,
  knowledgeBase,
  setKnowledgeBase,
}) {
  return (
    <section className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="agent-name"
              className="block text-xs font-medium text-white/85"
            >
              Agent Name
            </label>
            <span className="text-[11px] text-white/35">
              {name.length}/100
            </span>
          </div>
          <input
            id="agent-name"
            type="text"
            onChange={(e) => setName(e.target.value)}
            value={name}
            placeholder="e.g. Workspace Operations Lead"
            maxLength={100}
            required
            className={`h-11 ${fieldCls}`}
          />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="instructions"
              className="block text-xs font-medium text-white/85"
            >
              Short Role / Tagline
            </label>
            <span className="text-[11px] text-white/35">
              {instructions.length}/100
            </span>
          </div>
          <input
            id="instructions"
            type="text"
            onChange={(e) => setInstructions(e.target.value)}
            value={instructions}
            placeholder="e.g. Manages emails, Docs, Sheets & tasks"
            maxLength={100}
            required
            className={`h-11 ${fieldCls}`}
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="knowledgeBase"
          className="mb-2 block text-xs font-medium text-white/85"
        >
          System Prompt & Knowledge Base
        </label>
        <textarea
          id="knowledgeBase"
          onChange={(e) => setKnowledgeBase(e.target.value)}
          value={knowledgeBase}
          placeholder="You are a helpful AI assistant. Define tone, rules, formatting preferences, and domain context..."
          required
          className={`min-h-36 resize-y py-3 leading-6 ${fieldCls}`}
        />
      </div>
    </section>
  );
}

export default AgentBasicsFields;
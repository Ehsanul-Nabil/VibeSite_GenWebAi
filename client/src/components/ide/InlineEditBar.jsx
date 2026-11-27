import React, { useState } from "react";
import { Sparkles, X, Loader2 } from "lucide-react";

export default function InlineEditBar({
  activeFile,
  fullCode = "",
  selectedCode = "",
  onApplyInlineEdit,
  onClose,
}) {
  const [instruction, setInstruction] = useState("");
  const [applying, setApplying] = useState(false);

  const snippet = (selectedCode || fullCode).trim();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!instruction.trim() || !snippet || applying || !onApplyInlineEdit) return;

    setApplying(true);
    try {
      const ok = await onApplyInlineEdit(snippet, instruction.trim());
      if (ok) {
        setInstruction("");
        onClose?.();
      }
    } finally {
      setApplying(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex items-center gap-2 px-3 py-2 bg-zinc-900 border-b border-zinc-800 text-xs"
    >
      <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
      <span className="text-zinc-400 truncate max-w-[180px]" title={activeFile}>
        {selectedCode ? "Selection" : "File"}: {activeFile}
      </span>
      <input
        type="text"
        value={instruction}
        onChange={(e) => setInstruction(e.target.value)}
        placeholder={
          selectedCode
            ? "Describe how to update selected code..."
            : "Describe how to update this file..."
        }
        disabled={applying}
        className="flex-1 bg-zinc-950 border border-zinc-700 rounded px-2.5 py-1.5 text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-indigo-500"
        autoFocus
      />
      <button
        type="submit"
        disabled={applying || !instruction.trim() || !snippet}
        className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium flex items-center gap-1.5"
      >
        {applying && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
        {applying ? "Applying..." : "Apply"}
      </button>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="p-1 text-zinc-400 hover:text-zinc-200"
          title="Close"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </form>
  );
}
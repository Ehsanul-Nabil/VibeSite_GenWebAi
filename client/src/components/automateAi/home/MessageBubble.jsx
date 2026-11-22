import React from "react";
import { Workflow } from "lucide-react";
import FormattedMessage from "./FormattedMessage";

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser && (
        <div className="mr-3 mt-1 grid size-8 shrink-0 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
          <Workflow size={15} />
        </div>
      )}

      <div
        className={`max-w-[90%] break-words px-4 py-3 text-sm sm:max-w-[82%] ${
          isUser
            ? "rounded-2xl rounded-br-md border border-indigo-500/25 bg-indigo-500/15 text-white"
            : "rounded-2xl border border-white/[0.08] bg-white/[0.03] text-white/90"
        }`}
      >
        {msg?.image_url && (
          <img
            src={msg.image_url}
            alt="Attached image"
            className="mb-3 max-h-64 rounded-xl border border-white/10 object-contain"
          />
        )}
        {isUser ? (
          <p className="whitespace-pre-wrap leading-6">{msg.content}</p>
        ) : (
          <FormattedMessage content={msg.content} />
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
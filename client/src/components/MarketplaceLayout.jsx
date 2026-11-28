import { useEffect, useRef, useState } from "react";
import { sendMarketplaceRagMessage } from "../services/marketplaceRagApi";

const PERSONAS = {
  vee: {
    id: "vee",
    name: "Vee",
    role: "Buyer guide · AI assistant",
    tabLabel: "Vee",
    tabSub: "Buyer guide",
    badge: "V",
    greetingTitle: "Hi, I'm Vee.",
    greetingSubtitle: "Let's find the app that fits your business.",
    placeholder: "Ask Vee anything...",
    quickActions: [
      {
        label: "Find a project",
        prompt: "Recommend top marketplace projects and templates for my business.",
      },
      {
        label: "Explain an audit score",
        prompt: "What quality details, setup notes, or reviews are mentioned in listings?",
      },
      {
        label: "Help with a purchase",
        prompt: "Compare free vs paid listings and licensing details.",
      },
    ],
  },
  axel: {
    id: "axel",
    name: "Axel",
    role: "Tech helper · AI assistant",
    tabLabel: "Axel",
    tabSub: "Tech helper",
    badge: "A",
    greetingTitle: "Hi, I'm Axel.",
    greetingSubtitle: "Ask about frameworks, stacks, setup commands, or architecture.",
    placeholder: "Ask Axel about stack or setup...",
    quickActions: [
      {
        label: "React & Next.js apps",
        prompt: "Which listings use React or Next.js?",
      },
      {
        label: "Setup & install steps",
        prompt: "Show setup commands or installation instructions from listings.",
      },
      {
        label: "Free starter kits",
        prompt: "Which free listings are great for quick prototyping?",
      },
    ],
  },
};

function getPageQuickActions(persona, pageContext) {
  const page = pageContext?.page || "home";
  const listingLabel = pageContext?.listingTitle || pageContext?.listingSlug || "this listing";

  if (page === "listing-detail") {
    return [
      {
        label: "Summarize this app",
        prompt: `Summarize features, pricing, and licence for ${listingLabel}.`,
      },
      {
        label: "Setup & stack",
        prompt: `What tech stack and setup steps are needed for ${listingLabel}?`,
      },
      ...persona.quickActions.slice(0, 1),
    ];
  }

  if (page === "checkout" || page === "purchases") {
    return [
      {
        label: "Licence & usage rights",
        prompt: "Explain licence types and commercial usage rules for marketplace items.",
      },
      {
        label: "Setup after purchase",
        prompt: "How do I set up and run a downloaded marketplace template?",
      },
      ...persona.quickActions.slice(0, 1),
    ];
  }

  if (page === "publish" || page === "seller-dashboard" || page === "admin") {
    return [
      {
        label: "Listing quality & docs",
        prompt: "What documentation, stack info, and setup commands make a strong listing?",
      },
      ...persona.quickActions.slice(0, 2),
    ];
  }

  return persona.quickActions;
}

export default function VibeRagWidget({ pageContext = {} }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [activePersona, setActivePersona] = useState("vee");
  const [contextTab, setContextTab] = useState(
    pageContext?.page === "listing-detail" ? "workspace" : "catalogue"
  );
  const [messagesByPersona, setMessagesByPersona] = useState({
    vee: [],
    axel: [],
  });
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const abortRef = useRef(null);

  const persona = PERSONAS[activePersona] || PERSONAS.vee;
  const currentMessages = messagesByPersona[activePersona] || [];
  const quickActions = getPageQuickActions(persona, pageContext);

  useEffect(() => {
    if (pageContext?.page === "listing-detail") {
      setContextTab("workspace");
    }
  }, [pageContext?.page, pageContext?.listingSlug]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentMessages, isLoading, isOpen]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  async function handleAsk(customPrompt) {
    const rawQuery = String(customPrompt ?? input).trim();
    if (!rawQuery || isLoading) return;

    setError("");
    if (customPrompt === undefined) {
      setInput("");
    }

    const contextualMessage =
      pageContext?.page === "listing-detail" &&
      contextTab === "workspace" &&
      (pageContext?.listingTitle || pageContext?.listingSlug)
        ? `${rawQuery} (Context: viewing listing "${pageContext.listingTitle || pageContext.listingSlug}")`
        : rawQuery;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      text: rawQuery,
      sources: [],
    };

    setMessagesByPersona((prev) => ({
      ...prev,
      [activePersona]: [...(prev[activePersona] || []), userMsg],
    }));
    setIsLoading(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const filters = {};
    if (activePersona === "axel" && contextTab === "workspace" && pageContext?.page !== "listing-detail") {
      filters.pricingType = "free";
    }

    try {
      const data = await sendMarketplaceRagMessage({
        message: contextualMessage,
        filters,
        topK: 5,
        signal: controller.signal,
      });

      const assistantMsg = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.answer || "No response returned.",
        sources: Array.isArray(data.sources) ? data.sources : [],
      };

      setMessagesByPersona((prev) => ({
        ...prev,
        [activePersona]: [...(prev[activePersona] || []), assistantMsg],
      }));
    } catch (err) {
      if (err.name === "AbortError") return;
      setError(err.message || "Unable to reach Marketplace RAG service.");
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    handleAsk();
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end font-sans">
      {isOpen && (
        <div
          className={`mb-3 flex flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl transition-all ${
            isExpanded
              ? "h-[82vh] w-[92vw] max-w-[680px]"
              : "h-[600px] w-[92vw] max-w-[430px]"
          }`}
        >
          {/* Top Persona Header */}
          <div className="flex items-start justify-between px-4 pt-4 pb-2">
            <div className="flex items-center gap-3">
              <div className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-100 text-base font-bold text-violet-700">
                {persona.badge}
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {persona.name}
                </div>
                <div className="text-xs text-slate-500">{persona.role}</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Ready to help
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <span className="mr-1 text-sm font-extrabold tracking-tight text-slate-900">
                VibeSite
              </span>
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={isExpanded ? "Compact view" : "Expand view"}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-xs text-slate-600 hover:bg-slate-100"
              >
                {isExpanded ? "↙" : "↗"}
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Minimize"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                −
              </button>
            </div>
          </div>

          {/* Persona Switcher Cards */}
          <div className="grid grid-cols-2 gap-2 px-4 py-2">
            {Object.values(PERSONAS).map((item) => {
              const selected = item.id === activePersona;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActivePersona(item.id);
                    setError("");
                  }}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    selected
                      ? "border-violet-600 bg-violet-50/40 shadow-xs"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700">
                    {item.badge}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-slate-900">
                      {item.tabLabel}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {item.tabSub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Context Sub-bar */}
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-1.5 text-xs">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setContextTab("workspace")}
                className={`pb-1 font-medium transition ${
                  contextTab === "workspace"
                    ? "border-b-2 border-violet-600 text-slate-900"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                {pageContext?.page === "listing-detail" ? "This listing" : "Your workspace"}
              </button>
              <button
                type="button"
                onClick={() => setContextTab("catalogue")}
                className={`pb-1 font-medium transition ${
                  contextTab === "catalogue"
                    ? "border-b-2 border-violet-600 text-slate-900"
                    : "text-slate-400 hover:text-slate-600"
                }`}
              >
                Browsing the catalogue
              </button>
            </div>
          </div>

          {/* Conversation / Welcome */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {currentMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-violet-50 text-3xl font-extrabold text-violet-600 shadow-inner">
                  {persona.badge}
                </div>
                <h3 className="text-xl font-bold text-slate-900">
                  {persona.greetingTitle}
                </h3>
                <p className="mt-1 max-w-[270px] text-xs text-slate-500">
                  {pageContext?.listingTitle
                    ? `Viewing ${pageContext.listingTitle} — ask anything about it or explore other apps.`
                    : persona.greetingSubtitle}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentMessages.map((msg) => {
                  const isUser = msg.role === "user";
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                          isUser
                            ? "bg-violet-600 text-white"
                            : "bg-slate-100 text-slate-800"
                        }`}
                      >
                        {msg.text}
                      </div>

                      {!isUser && msg.sources?.length > 0 && (
                        <div className="mt-1.5 flex max-w-[88%] flex-wrap gap-1.5">
                          {msg.sources.map((src) => (
                            <a
                              key={src.slug || src.title}
                              href={src.url || `/marketplace/listings/${src.slug}`}
                              className="inline-flex items-center gap-1 rounded-full border border-violet-200 bg-violet-50/70 px-2.5 py-0.5 text-[11px] font-medium text-violet-700 hover:bg-violet-100"
                            >
                              <span>{src.title}</span>
                              <span>↗</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {isLoading && (
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-violet-600" />
                    <span>{persona.name} is checking approved listings...</span>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick-Action Chips */}
          <div className="flex flex-wrap gap-1.5 px-4 pb-2.5">
            {quickActions.map((chip) => (
              <button
                key={chip.label}
                type="button"
                disabled={isLoading}
                onClick={() => handleAsk(chip.prompt)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:border-violet-300 hover:bg-violet-50/50 disabled:opacity-50"
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Input Composer */}
          <form onSubmit={handleSubmit} className="px-4 pb-2">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-violet-600 bg-white px-3 py-2 shadow-xs">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={persona.placeholder}
                disabled={isLoading}
                className="flex-1 bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={isLoading || !input.trim()}
                aria-label="Send message"
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-sm font-bold text-white hover:bg-violet-700 disabled:opacity-40"
              >
                ↑
              </button>
            </div>
          </form>

          <div className="px-4 pb-3 text-center text-[10px] text-slate-400">
            AI can make mistakes. Check important details.
          </div>
        </div>
      )}

      {/* Floating Violet Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2.5 rounded-full bg-violet-600 py-2 pr-5 pl-2.5 text-white shadow-lg transition hover:bg-violet-700 active:scale-[0.99]"
      >
        <span className="flex -space-x-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-violet-100 text-xs font-extrabold text-violet-700">
            V
          </span>
          <span className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-indigo-100 text-xs font-extrabold text-indigo-700">
            A
          </span>
        </span>
        <span className="h-2 w-2 rounded-full bg-emerald-400" />
        <span className="text-sm font-semibold tracking-tight">
          {isOpen ? "Hide Assistant" : "Ask Vee & Axel"}
        </span>
      </button>
    </div>
  );
}
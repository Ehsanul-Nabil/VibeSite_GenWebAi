import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Bot,
  Check,
  ChevronDown,
  Coins,
  LayoutDashboard,
  LogOut,
  Plus,
  Settings2,
  Workflow,
} from "lucide-react";
import { menuSeparator } from "./constants";

function AutomateHeader({
  user,
  agents,
  selectedAgent,
  setSelectedAgent,
  selectedAgentObj,
  logoutLoading,
  onLogout,
}) {
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const agentMenuRef = useRef(null);
  const profileMenuRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (agentMenuRef.current && !agentMenuRef.current.contains(e.target)) {
        setAgentMenuOpen(false);
      }
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(e.target)
      ) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="z-30 flex h-16 shrink-0 items-center justify-between border-b border-white/[0.07] bg-[#040404]/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <Link to="/automate" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
            <Workflow size={17} />
          </span>
          <span className="text-sm font-semibold tracking-tight">
            Automate{" "}
            <span className="bg-gradient-to-r from-cyan-400 to-indigo-400 bg-clip-text text-transparent">
              AI
            </span>
          </span>
        </Link>

        <span className="hidden h-4 w-px bg-white/10 sm:inline-block" />

        <Link
          to="/dashboard"
          className="hidden items-center gap-1 rounded-lg px-2.5 py-1 text-xs text-white/50 transition hover:bg-white/[0.05] hover:text-white sm:inline-flex"
        >
          <span>VibeSite Studio</span>
          <ArrowUpRight size={13} />
        </Link>
      </div>

      <div className="flex items-center gap-2.5">
        <Link
          to="/pricing"
          className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-white/80 transition hover:border-white/20 hover:bg-white/[0.06] sm:inline-flex"
        >
          <Coins size={13} className="text-amber-400" />
          <span>Credits</span>
          <span className="font-semibold text-white">{user?.credits ?? 0}</span>
        </Link>

        {/* Agent & Navigation Selector */}
        <div className="relative" ref={agentMenuRef}>
          <button
            type="button"
            onClick={() => setAgentMenuOpen((prev) => !prev)}
            className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs font-medium text-white/90 transition hover:border-indigo-500/40 hover:bg-white/[0.07]"
          >
            <Bot size={14} className="text-indigo-400" />
            <span className="max-w-[130px] truncate sm:max-w-[180px]">
              {selectedAgentObj ? selectedAgentObj.name : "Default Chat"}
            </span>
            <ChevronDown size={14} className="text-white/50" />
          </button>

          {agentMenuOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-white/10 bg-[#0b0b0f]/95 p-1.5 text-xs text-zinc-200 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center justify-between px-3 py-2 text-white/60 sm:hidden">
                <span className="flex items-center gap-2">
                  <Coins size={14} className="text-amber-400" />
                  Credits
                </span>
                <span className="font-semibold text-white">
                  {user?.credits ?? 0}
                </span>
              </div>
              <div className={`${menuSeparator} sm:hidden`} />

              <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white/40">
                Select Agent
              </p>

              <button
                type="button"
                onClick={() => {
                  setSelectedAgent("");
                  setAgentMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/[0.07] ${
                  !selectedAgent
                    ? "bg-indigo-500/15 text-white ring-1 ring-indigo-500/30"
                    : ""
                }`}
              >
                <span>Default Chat</span>
                {!selectedAgent && (
                  <Check size={13} className="text-indigo-400" />
                )}
              </button>

              {agents?.map((agent) => (
                <button
                  type="button"
                  key={agent._id}
                  onClick={() => {
                    setSelectedAgent(agent._id);
                    setAgentMenuOpen(false);
                  }}
                  className={`mt-0.5 flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/[0.07] ${
                    selectedAgent === agent._id
                      ? "bg-indigo-500/15 text-white ring-1 ring-indigo-500/30"
                      : ""
                  }`}
                >
                  <span className="truncate">{agent.name}</span>
                  {selectedAgent === agent._id && (
                    <Check size={13} className="text-indigo-400" />
                  )}
                </button>
              ))}

              <div className={menuSeparator} />
              <Link
                to="/automate/agents"
                onClick={() => setAgentMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-white/[0.07]"
              >
                <Bot size={14} className="text-indigo-400" />
                <span>My Agents</span>
              </Link>

              <Link
                to="/automate/agents/new"
                onClick={() => setAgentMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-white/[0.07]"
              >
                <Plus size={14} className="text-cyan-400" />
                <span>Create New Agent</span>
              </Link>

              <Link
                to="/automate/integrations"
                onClick={() => setAgentMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-white/[0.07]"
              >
                <Settings2 size={14} className="text-white/60" />
                <span>Integration</span>
              </Link>

              <div className={menuSeparator} />
              <Link
                to="/pricing"
                onClick={() => setAgentMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-white/[0.07]"
              >
                <Coins size={14} className="text-amber-400" />
                <span>Pricing</span>
              </Link>

              <Link
                to="/dashboard"
                onClick={() => setAgentMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-xl px-3 py-2 transition hover:bg-white/[0.07]"
              >
                <LayoutDashboard size={14} className="text-white/60" />
                <span>VibeSite Studio</span>
              </Link>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileMenuRef}>
          <button
            type="button"
            onClick={() => setProfileMenuOpen((prev) => !prev)}
            aria-label="Open profile menu"
            className="flex size-9 items-center justify-center overflow-hidden rounded-full border border-white/15 bg-white text-black transition hover:ring-2 hover:ring-indigo-500/40"
          >
            {user?.profilePicture ? (
              <img
                src={user.profilePicture}
                alt={user?.name || "Profile"}
                className="size-full object-cover"
              />
            ) : (
              <span className="text-xs font-bold">
                {user?.name?.slice(0, 2)?.toUpperCase() || "U"}
              </span>
            )}
          </button>

          {profileMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-white/10 bg-[#0b0b0f]/95 p-1.5 text-zinc-200 shadow-2xl backdrop-blur-2xl">
              <div className="px-3 py-2">
                <p className="truncate text-sm font-medium text-white">
                  {user?.name}
                </p>
                <p className="truncate text-xs text-white/50">{user?.email}</p>
              </div>
              <div className={menuSeparator} />
              <button
                type="button"
                disabled={logoutLoading}
                onClick={onLogout}
                className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
              >
                <LogOut size={14} />
                <span>{logoutLoading ? "Logging out..." : "Logout"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default AutomateHeader;
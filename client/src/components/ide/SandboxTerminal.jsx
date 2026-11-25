import React, { useEffect, useRef, useState } from "react";
import { Terminal } from "xterm";
import { FitAddon } from "@xterm/addon-fit";
import { io } from "socket.io-client";
import {
  Columns2,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  TerminalSquare,
  Trash2,
  X,
} from "lucide-react";
import "xterm/css/xterm.css";

const EXECUTOR_API_URL =
  import.meta.env.VITE_EXECUTOR_URL || "http://localhost:3000/api/executor";
const EXECUTOR_SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || "http://localhost:3000";

function normalizeTerminalInput(text = "") {
  return String(text).replace(/\r\n/g, "\r").replace(/\n/g, "\r");
}

async function syncFilesToDisk(projectId, files) {
  if (!projectId || !files || typeof files !== "object") return { ok: false };
  const entries = Object.entries(files);
  if (entries.length === 0) return { ok: false };

  const res = await fetch(`${EXECUTOR_API_URL}/sandboxes/${projectId}/sync`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ files }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Sync failed (${res.status}): ${errText}`);
  }
  return res.json().catch(() => ({ ok: true }));
}

function TerminalPane({
  projectId,
  files,
  session,
  isActive,
  onFocus,
  onStatusChange,
  onSandboxFileChange,
  registerRef,
}) {
  const containerRef = useRef(null);
  const termRef = useRef(null);
  const socketRef = useRef(null);
  const filesRef = useRef(files);
  const fileChangeCbRef = useRef(onSandboxFileChange);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    fileChangeCbRef.current = onSandboxFileChange;
  }, [onSandboxFileChange]);

  useEffect(() => {
    if (!projectId || !containerRef.current) return;

    const term = new Terminal({
      cursorBlink: true,
      fontSize: 13,
      fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
      theme: {
        background: "#09090b",
        foreground: "#e4e4e7",
        cursor: "#6366f1",
        selectionBackground: "#3f3f46",
      },
    });

    const fitAddon = new FitAddon();
    term.loadAddon(fitAddon);
    term.open(containerRef.current);
    fitAddon.fit();
    termRef.current = term;

    const socket = io(EXECUTOR_SOCKET_URL, {
      path: "/socket.io",
      transports: ["websocket"],
    });
    socketRef.current = socket;

    const sendInput = (rawData) => {
      const input = normalizeTerminalInput(rawData);
      if (!input) return;

      if (socket.connected) {
        socket.emit("terminal:input", { terminalId: session.id, input });
      } else if (input.includes("\r")) {
        term.writeln(
          "\r\n\x1b[33m⚠ Executor service is offline. Start services/executor on port 4004.\x1b[0m"
        );
      }
    };

    registerRef(session.id, {
      clear: () => term.clear(),
      run: (cmd) => {
        if (socket.connected) {
          socket.emit("terminal:input", {
            terminalId: session.id,
            input: `${normalizeTerminalInput(cmd)}\r`,
          });
        } else {
          term.writeln(
            `\r\n\x1b[31m[Executor Offline]\x1b[0m Start services/executor on port 4004 to run: ${cmd}`
          );
        }
      },
    });

    // Support Ctrl+V / Cmd+V clipboard paste reliably across browsers
    term.attachCustomKeyEventHandler((ev) => {
      if (
        (ev.ctrlKey || ev.metaKey) &&
        ev.key.toLowerCase() === "v" &&
        ev.type === "keydown"
      ) {
        if (navigator.clipboard?.readText) {
          navigator.clipboard
            .readText()
            .then((text) => {
              if (text) sendInput(text);
            })
            .catch(() => {});
          return false;
        }
      }
      return true;
    });

    // Intercept DOM paste events (right-click Paste, Shift+Insert, or fallback)
    const handleDomPaste = (e) => {
      const text = e.clipboardData?.getData("text/plain");
      if (text) {
        e.preventDefault();
        e.stopPropagation();
        sendInput(text);
      }
    };

    const termEl = containerRef.current;
    termEl.addEventListener("paste", handleDomPaste, true);

    socket.on("connect", async () => {
      onStatusChange(session.id, true);

      try {
        await syncFilesToDisk(projectId, filesRef.current);
      } catch (err) {
        term.writeln(`\r\n\x1b[33m⚠ Initial file sync warning: ${err.message}\x1b[0m`);
      }

      term.writeln(
        `\x1b[38;5;99m● [${session.title}] Connected to VibeSite Sandbox\x1b[0m`
      );
      socket.emit("terminal:attach", {
        projectId,
        terminalId: session.id,
        cwd: session.cwd || "/workspace",
      });
    });

    socket.on("terminal:output", (payload) => {
      if (typeof payload === "string") {
        term.write(payload);
      } else if (!payload.terminalId || payload.terminalId === session.id) {
        term.write(payload.data || "");
      }
    });

    socket.on("sandbox:file-change", (payload) => {
      fileChangeCbRef.current?.(payload);
    });

    socket.on("disconnect", () => {
      onStatusChange(session.id, false);
      term.writeln(`\r\n\x1b[33m● [${session.title}] Disconnected\x1b[0m`);
    });

    term.onData((input) => {
      sendInput(input);
    });

    const resizeObserver = new ResizeObserver(() => {
      try {
        fitAddon.fit();
        if (socket.connected) {
          socket.emit("terminal:resize", {
            terminalId: session.id,
            cols: term.cols,
            rows: term.rows,
          });
        }
      } catch {
        // Ignore fit errors when hidden
      }
    });
    resizeObserver.observe(termEl);

    return () => {
      termEl.removeEventListener("paste", handleDomPaste, true);
      resizeObserver.disconnect();
      socket.disconnect();
      term.dispose();
    };
  }, [projectId, session.id]);

  return (
    <div
      onClick={onFocus}
      className={`relative flex-1 h-full min-w-0 flex flex-col bg-zinc-950 select-text ${
        isActive ? "ring-1 ring-inset ring-indigo-500/40" : ""
      }`}
    >
      <div className="px-2.5 py-0.5 bg-zinc-900/60 border-b border-zinc-800/80 text-[11px] text-zinc-400 flex items-center justify-between">
        <span className="font-mono">
          {session.title} <span className="text-zinc-600">({session.cwd})</span>
        </span>
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            session.connected ? "bg-emerald-400" : "bg-amber-400"
          }`}
        />
      </div>
      <div ref={containerRef} className="flex-1 p-2 overflow-hidden" />
    </div>
  );
}

export default function SandboxTerminal({
  projectId,
  files,
  onRestartServers,
  onSandboxFileChange,
}) {
  const [sessions, setSessions] = useState([
    { id: "term-1", title: "bash 1", cwd: "/workspace", connected: false },
  ]);
  const [activeId, setActiveId] = useState("term-1");
  const [splitMode, setSplitMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const paneRefs = useRef({});
  const counterRef = useRef(1);

  const anyConnected = sessions.some((s) => s.connected);

  // Debounced auto-sync whenever files in IDE state change
  useEffect(() => {
    if (!projectId || !files || Object.keys(files).length === 0) return;

    const timer = setTimeout(() => {
      syncFilesToDisk(projectId, files).catch((err) => {
        console.warn("[SandboxTerminal] Auto-sync failed:", err.message);
      });
    }, 400);

    return () => clearTimeout(timer);
  }, [projectId, files]);

  const handleManualSync = async () => {
    if (!projectId || syncing) return;
    setSyncing(true);
    try {
      const result = await syncFilesToDisk(projectId, files);
      const count = Object.keys(files || {}).length;
      paneRefs.current[activeId]?.run(
        `echo [Synced ${count} files to workspace]`
      );
      return result;
    } catch (err) {
      console.error("[SandboxTerminal] Manual sync error:", err);
    } finally {
      setSyncing(false);
    }
  };

  const handleStatusChange = (id, connected) => {
    setSessions((prev) =>
      prev.map((s) => (s.id === id ? { ...s, connected } : s))
    );
  };

  const addTerminal = (label = null, cwd = "/workspace") => {
    counterRef.current += 1;
    const id = `term-${counterRef.current}-${Date.now()}`;
    const title = label || `bash ${counterRef.current}`;
    setSessions((prev) => [...prev, { id, title, cwd, connected: false }]);
    setActiveId(id);
  };

  const closeTerminal = (e, id) => {
    e.stopPropagation();
    setSessions((prev) => {
      if (prev.length === 1) return prev;
      const filtered = prev.filter((s) => s.id !== id);
      if (activeId === id) {
        setActiveId(filtered[filtered.length - 1].id);
      }
      delete paneRefs.current[id];
      return filtered;
    });
  };

  const runInActive = async (cmd) => {
    await syncFilesToDisk(projectId, files).catch(() => {});
    paneRefs.current[activeId]?.run(cmd);
  };

  const visibleSessions = splitMode
    ? sessions.slice(0, 2).some((s) => s.id === activeId)
      ? sessions.slice(0, 2)
      : [
          sessions.find((s) => s.id === activeId),
          sessions.find((s) => s.id !== activeId),
        ].filter(Boolean)
    : sessions.filter((s) => s.id === activeId);

  return (
    <div className="flex flex-col h-full bg-zinc-950 border-t border-zinc-800 select-text">
      {/* Top Bar: Tabs + Split + Quick Actions */}
      <div className="flex items-center justify-between px-2 py-1 bg-zinc-900/95 border-b border-zinc-800 text-xs gap-2 overflow-x-auto">
        {/* Left: Status + Terminal Tabs */}
        <div className="flex items-center gap-1 min-w-0">
          <div className="flex items-center gap-1.5 px-2 py-1 text-zinc-300 font-medium shrink-0">
            <TerminalSquare className="w-3.5 h-3.5 text-indigo-400" />
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                anyConnected ? "bg-emerald-400" : "bg-amber-400"
              }`}
              title={
                anyConnected
                  ? "Executor Connected"
                  : "Offline — start services/executor on port 4004"
              }
            />
          </div>

          {sessions.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveId(s.id)}
              className={`group flex items-center gap-1.5 px-2.5 py-1 rounded text-xs transition shrink-0 ${
                activeId === s.id
                  ? "bg-zinc-800 text-white border border-zinc-700"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/50"
              }`}
            >
              <span>{s.title}</span>
              {sessions.length > 1 && (
                <X
                  onClick={(e) => closeTerminal(e, s.id)}
                  className="w-3 h-3 text-zinc-500 hover:text-rose-400"
                />
              )}
            </button>
          ))}

          {/* Add New Terminal Tab */}
          <button
            onClick={() => addTerminal()}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-400 hover:text-white transition"
            title="New Terminal"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => addTerminal("server", "/workspace/server")}
            className="px-1.5 py-0.5 rounded bg-zinc-800/70 hover:bg-zinc-800 text-[11px] text-zinc-400 hover:text-zinc-200 transition shrink-0"
            title="Open Terminal in /server"
          >
            + Server
          </button>
          <button
            onClick={() => addTerminal("client", "/workspace/client")}
            className="px-1.5 py-0.5 rounded bg-zinc-800/70 hover:bg-zinc-800 text-[11px] text-zinc-400 hover:text-zinc-200 transition shrink-0"
            title="Open Terminal in /client"
          >
            + Client
          </button>
        </div>

        {/* Right: Sync, Split Pane, Install Deps, Restart, Clear */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={handleManualSync}
            disabled={syncing}
            className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1 transition disabled:opacity-50"
            title="Sync IDE files to workspace disk"
          >
            <RefreshCw
              className={`w-3 h-3 text-sky-400 ${syncing ? "animate-spin" : ""}`}
            />{" "}
            {syncing ? "Syncing..." : "Sync Files"}
          </button>

          <button
            onClick={() => {
              if (!splitMode && sessions.length === 1) {
                addTerminal("bash 2");
              }
              setSplitMode((v) => !v);
            }}
            className={`px-2 py-1 rounded flex items-center gap-1 transition ${
              splitMode
                ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/40"
                : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
            }`}
            title="Split Terminal Side-by-Side"
          >
            <Columns2 className="w-3 h-3" /> Split
          </button>

          <button
            onClick={() =>
              runInActive(
                "npm install --prefix server & npm install --prefix client"
              )
            }
            className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1 transition"
          >
            <Play className="w-3 h-3 text-emerald-400" /> Install Deps
          </button>

          <button
            onClick={onRestartServers}
            className="px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 flex items-center gap-1 transition"
          >
            <RotateCcw className="w-3 h-3 text-indigo-400" /> Restart
          </button>

          <button
            onClick={() => paneRefs.current[activeId]?.clear()}
            className="p-1 rounded hover:bg-zinc-800 text-zinc-400"
            title="Clear active terminal"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Terminal Panes Container (Single or Side-by-Side Split) */}
      <div className="flex-1 flex divide-x divide-zinc-800 overflow-hidden">
        {sessions.map((session) => {
          const isVisible = visibleSessions.some((vs) => vs.id === session.id);
          return (
            <div
              key={session.id}
              className={isVisible ? "flex-1 flex min-w-0 h-full" : "hidden"}
            >
              <TerminalPane
                projectId={projectId}
                files={files}
                session={session}
                isActive={activeId === session.id}
                onFocus={() => setActiveId(session.id)}
                onStatusChange={handleStatusChange}
                onSandboxFileChange={onSandboxFileChange}
                registerRef={(id, api) => {
                  paneRefs.current[id] = api;
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
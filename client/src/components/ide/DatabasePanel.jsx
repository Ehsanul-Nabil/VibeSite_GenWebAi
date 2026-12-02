import React, { useEffect, useState } from "react";
import axios from "axios";
import toast from "react-hot-toast";
import {
  Database,
  ShieldCheck,
  Terminal,
  Copy,
  CheckCircle2,
  Server,
} from "lucide-react";
import api from "../../api/api";
// const API_URL = import.meta.env.VITE_PROJECT_URL || "http://localhost:4002";
const API_URL = import.meta.env.VITE_PROJECT_URL ;

export default function DatabasePanel({ projectId, token }) {
  const [config, setConfig] = useState(null);
  const [atlasUri, setAtlasUri] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [tunnelData, setTunnelData] = useState(null);
  const [localPort, setLocalPort] = useState(27017);

  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchDbConfig = async () => {
    try {
      const { data } = await api.get(
        `${API_URL}/${projectId}/database`,
        authHeaders
      );
      setConfig(data);
    } catch (err) {
      console.error("Failed to load DB config:", err);
    }
  };

  useEffect(() => {
    if (projectId) fetchDbConfig();
  }, [projectId]);

  const handleConnectAtlas = async (e) => {
    e.preventDefault();
    if (!atlasUri.trim()) return;
    setConnecting(true);
    try {
      const { data } = await api.post(
        `${API_URL}/${projectId}/database/connect`,
        { uri: atlasUri.trim(), provider: "mongodb_atlas" },
        authHeaders
      );
      toast.success("MongoDB Atlas connected & injected into sandbox .env!");
      setAtlasUri("");
      setConfig((prev) => ({ ...prev, ...data }));
    } catch (err) {
      toast.error(err.response?.data?.error || "Failed to connect database");
    } finally {
      setConnecting(false);
    }
  };

  const handleGenerateLocalTunnel = async () => {
    try {
      const { data } = await api.post(
        `${API_URL}/${projectId}/database/local-tunnel-token`,
        { localPort: Number(localPort) },
        authHeaders
      );
      setTunnelData(data);
      toast.success("Local MongoDB tunnel session created");
    } catch (err) {
      toast.error("Failed to create tunnel token");
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-zinc-950 text-zinc-100 p-6 space-y-6">
      {/* Active Connection Banner */}
      <div className="p-4 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm">Active Database Connection</h3>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-medium">
                {config?.provider || "ai_managed"}
              </span>
            </div>
            <p className="text-xs text-zinc-400 font-mono mt-0.5">
              {config?.maskedUri || "Loading..."}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-zinc-400">
          <ShieldCheck className="w-4 h-4 text-indigo-400" />
          <span>AES-256-GCM Encrypted • Server-Only .env</span>
        </div>
      </div>

      {/* Option A: Connect MongoDB Atlas */}
      <form
        onSubmit={handleConnectAtlas}
        className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3"
      >
        <div className="flex items-center gap-2">
          <Server className="w-4 h-4 text-indigo-400" />
          <h4 className="font-semibold text-sm">
            Option A: Connect MongoDB Atlas (Production / Cloud)
          </h4>
        </div>
        <p className="text-xs text-zinc-400">
          Paste your MongoDB Atlas SRV string. VibeSite validates connectivity from the backend, encrypts the URI at rest, and injects it into <code className="text-zinc-300">/server/.env</code> without exposing credentials to client code.
        </p>
        <div className="flex gap-2">
          <input
            type="password"
            value={atlasUri}
            onChange={(e) => setAtlasUri(e.target.value)}
            placeholder="mongodb+srv://username:password@cluster.mongodb.net/mydb"
            className="flex-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={connecting}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-xs font-semibold text-white transition"
          >
            {connecting ? "Verifying..." : "Verify & Connect"}
          </button>
        </div>
      </form>

      {/* Option B: Local MongoDB Secure Tunnel */}
      <div className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-amber-400" />
          <h4 className="font-semibold text-sm">
            Option B: Connect Local MongoDB (127.0.0.1)
          </h4>
        </div>
        <p className="text-xs text-zinc-400">
          Bridge MongoDB Community Server or local Docker MongoDB securely to your sandbox without opening firewall ports.
        </p>
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={localPort}
            onChange={(e) => setLocalPort(e.target.value)}
            className="w-28 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs font-mono text-zinc-200"
          />
          <button
            type="button"
            onClick={handleGenerateLocalTunnel}
            className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition"
          >
            Generate Local Agent Command
          </button>
        </div>

        {tunnelData && (
          <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2">
            <code className="text-xs text-emerald-400 font-mono truncate">
              {tunnelData.cliCommand}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(tunnelData.cliCommand);
                toast.success("Copied CLI command");
              }}
              className="p-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Option C: AI-Generated Schema & Collections */}
      <div className="p-5 rounded-xl bg-zinc-900 border border-zinc-800 space-y-3">
        <h4 className="font-semibold text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Generated Database Entities & Collections</span>
        </h4>
        {config?.entities?.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {config.entities.map((ent) => (
              <div
                key={ent.name}
                className="p-3 rounded-lg bg-zinc-950 border border-zinc-800"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-xs text-indigo-400">
                    {ent.name}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500">
                    db.{ent.collection}
                  </span>
                </div>
                <ul className="space-y-1 text-xs font-mono text-zinc-400">
                  {(ent.fields || []).map((f) => (
                    <li key={f.name} className="flex justify-between">
                      <span>{f.name}</span>
                      <span className="text-zinc-500">
                        {f.type}
                        {f.required ? "*" : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-zinc-500">
            No database collections planned (Frontend-Only project).
          </p>
        )}
      </div>
    </div>
  );
}
import React from "react";
import { ArrowUpRight, Check, Unplug } from "lucide-react";

function IntegrationCard({
  item,
  integration,
  connecting,
  disconnecting,
  onConnect,
  onDisconnect,
}) {
  const connected = Boolean(integration?.connected);
  const Icon = item.icon;
  const isConnecting = connecting === item?.id;
  const isDisconnecting = disconnecting === item?.id;

  const accountLabel =
    integration?.email ||
    integration?.username ||
    integration?.displayName ||
    "";

  return (
    <div
      className={`group rounded-2xl border p-5 backdrop-blur-xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition ${
        connected
          ? "border-emerald-500/25 bg-white/[0.035] hover:border-emerald-500/40"
          : "border-white/10 bg-white/[0.03] hover:border-indigo-500/40 hover:bg-white/[0.05]"
      }`}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border ${item.iconBg}`}
          >
            <Icon className={`size-5 ${item.iconColor}`} />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold text-white">
                {item.name}
              </h2>

              <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-white/50">
                {item.providerLabel}
              </span>

              {!connecting && connected && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  <Check className="size-3" />
                  Connected
                </span>
              )}
            </div>

            <p className="max-w-lg text-sm leading-relaxed text-white/60">
              {item.description}
            </p>

            {item.scopes?.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {item.scopes.map((scope) => (
                  <span
                    key={scope}
                    className="rounded-full border border-white/[0.08] bg-black/40 px-2 py-0.5 text-[10px] text-white/55"
                  >
                    {scope}
                  </span>
                ))}
              </div>
            )}

            {connected && accountLabel && (
              <p className="pt-1 text-xs font-medium text-cyan-300/90">
                Account: {accountLabel}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 gap-2">
          {connected ? (
            <button
              type="button"
              disabled={isDisconnecting}
              onClick={() => onDisconnect(item.id)}
              className="inline-flex h-10 cursor-pointer items-center rounded-xl border border-red-500/25 bg-red-500/[0.06] px-4 text-xs font-medium text-red-400 transition hover:bg-red-500/15 hover:text-red-300 disabled:opacity-50"
            >
              <Unplug className="mr-2 size-4" />
              {isDisconnecting ? "Disconnecting..." : "Disconnect"}
            </button>
          ) : (
            <button
              type="button"
              disabled={isConnecting}
              onClick={() => onConnect(item.id)}
              className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-white px-4 text-xs font-semibold text-black transition hover:bg-white/90 disabled:opacity-50"
            >
              <span>{isConnecting ? "Connecting..." : "Connect"}</span>
              {!isConnecting && <ArrowUpRight className="ml-1.5 size-4" />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default IntegrationCard;
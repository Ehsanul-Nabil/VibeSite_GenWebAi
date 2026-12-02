import React from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Bot, Check, Copy, Cpu, RotateCcw, Zap } from 'lucide-react'

const STATUS_STYLES = {
  success: {
    label: 'Completed',
    pill: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/25',
    dot: 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]',
  },
  error: {
    label: 'Failed',
    pill: 'bg-rose-500/10 text-rose-200 border-rose-400/25',
    dot: 'bg-rose-400',
  },
  streaming: {
    label: 'Generating',
    pill: 'bg-violet-500/10 text-violet-200 border-violet-400/25',
    dot: 'bg-violet-400 animate-pulse',
  },
  pending: {
    label: 'Pending',
    pill: 'bg-white/[0.04] text-zinc-400 border-white/[0.08]',
    dot: 'bg-zinc-500',
  },
}

export default function FusionCompareCard({
  card,
  theme,
  isStreaming = false,
  canRetry = false,
  isCopied = false,
  onRetry,
  onCopy,
}) {
  const statusMeta = STATUS_STYLES[card.status] || STATUS_STYLES.pending

  return (
    <article
      className={`group relative flex min-h-[310px] flex-col overflow-hidden rounded-2xl border bg-[#0b0c12]/95 transition-all duration-200 ${theme.border} ${theme.glow}`}
    >
      {/* Top Accent Line */}
      <div className={`h-[2px] w-full bg-gradient-to-r ${theme.topBar}`} />

      {/* Card Header */}
      <header className="flex items-start justify-between gap-2.5 border-b border-white/[0.07] bg-[#0e1019]/85 p-3.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${theme.iconBg}`}
          >
            <Bot className="h-4 w-4" />
          </div>

          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">
              {card.modelName}
            </div>
            <div className="mt-0.5 truncate text-[10px] text-zinc-500">
              {card.modelId}
            </div>
            {card.provider && (
              <span
                className={`mt-1.5 inline-block rounded border px-2 py-0.5 text-[10px] font-medium ${theme.badge}`}
              >
                {card.provider}
              </span>
            )}
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-medium ${statusMeta.pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusMeta.dot}`} />
          {statusMeta.label}
        </span>
      </header>

      {/* Card Body */}
      <div className="flex-1 p-3.5">
        {card.status === 'error' ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 py-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10">
              <RotateCcw className="h-4 w-4 text-rose-300" />
            </div>

            <p className="max-w-xs text-xs leading-relaxed text-rose-200">
              {card.error}
            </p>

            {canRetry && !isStreaming && onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs text-zinc-100 transition hover:border-violet-400/40 hover:bg-violet-500/10"
              >
                <RotateCcw className="h-3 w-3 text-violet-300" />
                Retry Model
              </button>
            )}
          </div>
        ) : !card.content ? (
          <div className="flex flex-col items-center justify-center gap-2.5 py-10 text-zinc-500">
            {card.status === 'pending' ? (
              <>
                <Cpu className="h-6 w-6 opacity-50" />
                <span className="text-[11px]">Waiting to start...</span>
              </>
            ) : (
              <>
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-400/30 border-t-violet-400" />
                <span className="text-[11px]">Generating response...</span>
              </>
            )}
          </div>
        ) : (
          <div className="max-h-72 overflow-y-auto pr-1 text-xs leading-relaxed text-zinc-200 sm:text-[13px] [&_a]:break-all [&_a]:text-cyan-300 [&_a]:underline [&_code]:rounded [&_code]:bg-white/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[11px] [&_code]:text-violet-200 [&_li]:my-1 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-2 [&_p:first-child]:mt-0 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-white/[0.08] [&_pre]:bg-[#07080e] [&_pre]:p-3 [&_table]:my-2.5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[11px] [&_td]:border [&_td]:border-white/[0.08] [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-white/[0.1] [&_th]:bg-white/[0.04] [&_th]:px-2 [&_th]:py-1.5 [&_th]:font-semibold [&_th]:text-white [&_ul]:list-disc [&_ul]:pl-4">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {card.content}
            </ReactMarkdown>
            {card.status === 'streaming' && (
              <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-violet-400 align-middle" />
            )}
          </div>
        )}
      </div>

      {/* Card Footer */}
      <footer className="flex items-center justify-between gap-2 border-t border-white/[0.07] bg-[#08090f]/85 px-3.5 py-2.5">
        <div className="flex items-center gap-3 text-[10px] tabular-nums text-zinc-400">
          {card.usage?.latencyMs > 0 && (
            <span className="inline-flex items-center gap-1">
              <Zap className="h-3 w-3 text-amber-400" />
              {card.usage.latencyMs} ms
            </span>
          )}
          {card.usage?.totalTokens > 0 && (
            <span>{card.usage.totalTokens} tokens</span>
          )}
        </div>

        <button
          type="button"
          onClick={onCopy}
          disabled={!card.content}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-[10px] font-medium text-zinc-300 transition hover:border-violet-400/35 hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          {isCopied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" />
              <span className="text-emerald-300">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </footer>
    </article>
  )
}
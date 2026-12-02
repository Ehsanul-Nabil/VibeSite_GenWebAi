import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Columns2,
  Check,
  Sparkles,
  Square,
  Bot,
  Cpu,
  Zap,
  Layers,
  Send,
} from 'lucide-react'
import { useFusionStream } from '../../hooks/useFusionStream'
import { useAppContext } from '../../context/AppContext'
import FusionCompareCard from './FuisonCompareCard'

const CREDITS_PER_MODEL = 30

const COLUMN_THEMES = [
  {
    topBar: 'from-amber-400 via-orange-500 to-transparent',
    border: 'border-amber-400/35 hover:border-amber-400/60',
    glow: 'shadow-[0_0_28px_-8px_rgba(251,146,60,0.35)]',
    badge: 'bg-amber-500/10 text-amber-200 border-amber-400/25',
    iconBg: 'bg-amber-500/15 border-amber-400/30 text-amber-300',
  },
  {
    topBar: 'from-violet-400 via-fuchsia-500 to-transparent',
    border: 'border-violet-400/40 hover:border-violet-400/70',
    glow: 'shadow-[0_0_28px_-8px_rgba(167,139,250,0.4)]',
    badge: 'bg-violet-500/10 text-violet-200 border-violet-400/25',
    iconBg: 'bg-violet-500/15 border-violet-400/30 text-violet-300',
  },
  {
    topBar: 'from-sky-400 via-indigo-500 to-transparent',
    border: 'border-sky-400/35 hover:border-sky-400/60',
    glow: 'shadow-[0_0_28px_-8px_rgba(56,189,248,0.35)]',
    badge: 'bg-sky-500/10 text-sky-200 border-sky-400/25',
    iconBg: 'bg-sky-500/15 border-sky-400/30 text-sky-300',
  },
  {
    topBar: 'from-emerald-400 via-teal-400 to-transparent',
    border: 'border-emerald-400/40 hover:border-emerald-400/70',
    glow: 'shadow-[0_0_28px_-8px_rgba(52,211,153,0.4)]',
    badge: 'bg-emerald-500/10 text-emerald-200 border-emerald-400/25',
    iconBg: 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300',
  },
  {
    topBar: 'from-fuchsia-400 via-pink-500 to-transparent',
    border: 'border-fuchsia-400/35 hover:border-fuchsia-400/60',
    glow: 'shadow-[0_0_28px_-8px_rgba(232,121,249,0.35)]',
    badge: 'bg-fuchsia-500/10 text-fuchsia-200 border-fuchsia-400/25',
    iconBg: 'bg-fuchsia-500/15 border-fuchsia-400/30 text-fuchsia-300',
  },
  {
    topBar: 'from-cyan-400 via-blue-500 to-transparent',
    border: 'border-cyan-400/35 hover:border-cyan-400/60',
    glow: 'shadow-[0_0_28px_-8px_rgba(34,211,238,0.35)]',
    badge: 'bg-cyan-500/10 text-cyan-200 border-cyan-400/25',
    iconBg: 'bg-cyan-500/15 border-cyan-400/30 text-cyan-300',
  },
]

export default function FusionCompareView({ models = [], loadingModels = false }) {
  const { fetchUserData } = useAppContext()
  const { isStreaming, runStream, stopStream } = useFusionStream()

  const [selectedIds, setSelectedIds] = useState([])
  const [prompt, setPrompt] = useState('')
  const [lastPrompt, setLastPrompt] = useState('')
  const [cards, setCards] = useState({})
  const [copiedModelId, setCopiedModelId] = useState(null)
  const [validationError, setValidationError] = useState('')
  const [creditsUsed, setCreditsUsed] = useState(null)

  const estimatedCredits = selectedIds.length * CREDITS_PER_MODEL

  // Per-model smooth reveal state
  const queuesRef = useRef({})
  const timerRef = useRef(null)

  const flushCardQueueToState = useCallback((modelId, text) => {
    setCards((prev) => {
      const current = prev[modelId]
      if (!current || current.content === text) return prev

      return {
        ...prev,
        [modelId]: {
          ...current,
          content: text,
        },
      }
    })
  }, [])

  const stopRevealLoop = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const resetModelQueues = useCallback(
    (modelIds = null) => {
      if (!modelIds) {
        stopRevealLoop()
        queuesRef.current = {}
        return
      }

      modelIds.forEach((id) => {
        delete queuesRef.current[id]
      })

      if (Object.keys(queuesRef.current).length === 0) {
        stopRevealLoop()
      }
    },
    [stopRevealLoop]
  )

  const ensureRevealLoop = useCallback(() => {
    if (timerRef.current) return

    timerRef.current = setInterval(() => {
      const entries = Object.entries(queuesRef.current)

      if (entries.length === 0) {
        stopRevealLoop()
        return
      }

      let anyActive = false

      for (const [modelId, state] of entries) {
        if (state.queue.length > 0) {
          anyActive = true

          const step =
            state.queue.length > 140
              ? Math.ceil(state.queue.length / 10)
              : 1

          state.shown += state.queue.slice(0, step)
          state.queue = state.queue.slice(step)

          flushCardQueueToState(modelId, state.shown)
        } else if (state.finalTarget !== null) {
          const remaining = state.finalTarget.slice(state.shown.length)

          if (!remaining) {
            const doneCb = state.onDone
            const finalText = state.shown

            delete queuesRef.current[modelId]

            flushCardQueueToState(modelId, finalText)
            doneCb?.(finalText)
          } else if (remaining.length > 260) {
            const doneCb = state.onDone
            const finalText = state.finalTarget

            delete queuesRef.current[modelId]

            flushCardQueueToState(modelId, finalText)
            doneCb?.(finalText)
          } else {
            anyActive = true
            state.queue = remaining
          }
        }
      }

      if (!anyActive && Object.keys(queuesRef.current).length === 0) {
        stopRevealLoop()
      }
    }, 14)
  }, [flushCardQueueToState, stopRevealLoop])

  const pushModelDelta = useCallback(
    (modelId, delta) => {
      if (!modelId || !delta) return

      if (!queuesRef.current[modelId]) {
        queuesRef.current[modelId] = {
          queue: '',
          shown: '',
          finalTarget: null,
          onDone: null,
        }
      }

      queuesRef.current[modelId].queue += delta
      ensureRevealLoop()
    },
    [ensureRevealLoop]
  )

  const finishModelReveal = useCallback(
    (modelId, fallbackText, onComplete) => {
      const state = queuesRef.current[modelId]
      const currentShown = state?.shown || ''
      const currentQueued = state?.queue || ''
      const combinedSoFar = currentShown + currentQueued

      const targetText =
        typeof fallbackText === 'string' &&
        fallbackText.length >= combinedSoFar.length
          ? fallbackText
          : combinedSoFar

      if (!state) {
        flushCardQueueToState(modelId, targetText)
        onComplete?.(targetText)
        return
      }

      state.finalTarget = targetText
      state.onDone = onComplete

      ensureRevealLoop()
    },
    [ensureRevealLoop, flushCardQueueToState]
  )

  useEffect(() => {
    return () => stopRevealLoop()
  }, [stopRevealLoop])

  useEffect(() => {
    if (selectedIds.length === 0 && models.length >= 2) {
      setSelectedIds([models[0].id, models[1].id])
    }
  }, [models, selectedIds.length])

  const modelMetaMap = useMemo(() => {
    const map = new Map()
    models.forEach((m) => map.set(m.id, m))
    return map
  }, [models])

  const toggleModel = (id) => {
    if (isStreaming) return

    setValidationError('')

    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }

      if (prev.length >= 6) {
        setValidationError('You can compare up to 6 models at once.')
        return prev
      }

      return [...prev, id]
    })
  }

  const runComparison = async (promptText, targetIds = selectedIds) => {
    const cleanPrompt = String(promptText || '').trim()

    if (!cleanPrompt) {
      setValidationError('Please enter a prompt to compare models.')
      return
    }

    if (targetIds.length < 2 && Object.keys(cards).length === 0) {
      setValidationError('Select at least 2 models to compare side by side.')
      return
    }

    setValidationError('')
    setCreditsUsed(null)
    setLastPrompt(cleanPrompt)
    resetModelQueues(targetIds)

    setCards((prev) => {
      const next = { ...prev }

      targetIds.forEach((id) => {
        const meta = modelMetaMap.get(id)

        next[id] = {
          modelId: id,
          modelName: meta?.name || id,
          provider:
            meta?.provider ||
            (id.includes('/') ? id.split('/')[0] : 'openrouter'),
          status: 'pending',
          content: '',
          error: null,
          usage: null,
        }
      })

      return next
    })

    await runStream(
      '/compare',
      {
        prompt: cleanPrompt,
        modelIds: targetIds,
        requestId: crypto.randomUUID(),
      },
      (eventType, payload) => {
        if (eventType === 'model_started' && payload?.modelId) {
          setCards((prev) => ({
            ...prev,
            [payload.modelId]: {
              ...(prev[payload.modelId] || {
                modelId: payload.modelId,
                content: '',
              }),
              modelName:
                payload.modelName ||
                prev[payload.modelId]?.modelName ||
                payload.modelId,
              provider:
                payload.provider ||
                prev[payload.modelId]?.provider ||
                'openrouter',
              status: 'streaming',
              error: null,
            },
          }))
        } else if (
          eventType === 'model_chunk' &&
          payload?.modelId &&
          payload?.delta
        ) {
          setCards((prev) => {
            const current = prev[payload.modelId]

            if (!current || current.status === 'streaming') return prev

            return {
              ...prev,
              [payload.modelId]: {
                ...current,
                status: 'streaming',
              },
            }
          })

          pushModelDelta(payload.modelId, payload.delta)
        } else if (eventType === 'model_completed' && payload?.modelId) {
          const modelId = payload.modelId
          const currentContent = cards[modelId]?.content ?? ''

          finishModelReveal(
            modelId,
            payload.content ?? currentContent,
            (revealedText) => {
              setCards((prev) => ({
                ...prev,
                [modelId]: {
                  ...(prev[modelId] || { modelId }),
                  status: 'success',
                  content: revealedText,
                  usage: payload.usage || null,
                  error: null,
                },
              }))
            }
          )
        } else if (eventType === 'model_error' && payload?.modelId) {
          resetModelQueues([payload.modelId])

          setCards((prev) => ({
            ...prev,
            [payload.modelId]: {
              ...(prev[payload.modelId] || {
                modelId: payload.modelId,
                content: '',
              }),
              status: 'error',
              error: payload.error || 'Model request failed',
            },
          }))
        } else if (eventType === 'compare_completed') {
          setCreditsUsed(
            payload?.totalCreditsCharged ?? targetIds.length * CREDITS_PER_MODEL
          )
          fetchUserData?.()
        } else if (eventType === 'error' && payload?.error) {
          setValidationError(payload.error)
        }
      }
    )
  }

  const handleCopy = async (modelId, text) => {
    try {
      await navigator.clipboard.writeText(text || '')
      setCopiedModelId(modelId)
      setTimeout(() => setCopiedModelId(null), 1500)
    } catch {
      // Clipboard fallback ignored
    }
  }

  const cardList = Object.values(cards)

  const successCount = cardList.filter(
    (card) => card.status === 'success'
  ).length

  const errorCount = cardList.filter(
    (card) => card.status === 'error'
  ).length

  const streamingCount = cardList.filter(
    (card) => card.status === 'streaming'
  ).length

  return (
    <div className="space-y-4">
      {/* Compare Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-violet-500/20 border border-cyan-400/30 flex items-center justify-center shadow-[0_0_24px_-6px_rgba(34,211,238,0.45)]">
            <Columns2 className="w-5 h-5 text-cyan-300" />
          </div>

          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              Fusion Compare
            </h2>
            <p className="text-[11px] text-zinc-400 mt-0.5">
              Compare multiple AI models side by side in parallel columns
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
          <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 border border-cyan-400/25 text-cyan-200 font-medium">
            <Zap className="w-3 h-3 text-cyan-300" />
            {estimatedCredits} credits ({selectedIds.length} × 30)
          </span>

          <span className="px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-white/[0.08] text-zinc-400">
            {selectedIds.length}/6 models selected
          </span>
        </div>
      </div>

      {/* Model Selection & Prompt Composer */}
      <section className="relative rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-cyan-400/45 to-transparent" />

        <div className="p-3.5 sm:p-4 border-b border-white/[0.07] bg-[#0e1019]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-500/10">
              <Layers className="w-3.5 h-3.5 text-violet-300" />
            </div>

            <h3 className="text-sm font-semibold text-zinc-100">
              Select Models
            </h3>

            <span className="px-2 py-0.5 rounded-md bg-violet-500/15 border border-violet-400/30 text-violet-200 text-[10px] font-medium tabular-nums">
              {selectedIds.length}/6 selected
            </span>
          </div>

          <span className="text-[10px] text-zinc-400 tabular-nums">
            30 credits per model • Choose at least 2 to compare
          </span>
        </div>

        <div className="p-3.5 sm:p-4">
          {loadingModels ? (
            <div className="flex items-center gap-2 py-4 text-xs text-zinc-400">
              <span className="w-4 h-4 rounded-full border-2 border-violet-400/30 border-t-violet-400 animate-spin" />
              Loading available models...
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto pr-1">
              {models.slice(0, 40).map((m) => {
                const active = selectedIds.includes(m.id)

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleModel(m.id)}
                    disabled={isStreaming}
                    className={`group inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs transition-all duration-200 cursor-pointer disabled:opacity-50 ${
                      active
                        ? 'bg-[#17162b] border-violet-400/55 text-white shadow-[0_0_20px_-5px_rgba(139,92,246,0.55)]'
                        : 'bg-[#10121b] border-white/[0.08] text-zinc-400 hover:text-zinc-100 hover:border-white/[0.18] hover:bg-white/[0.04]'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full transition ${
                        active
                          ? 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.9)]'
                          : 'bg-zinc-600 group-hover:bg-zinc-400'
                      }`}
                    />

                    <span className="font-medium">{m.name}</span>

                    {active && (
                      <Check className="w-3 h-3 text-violet-300" />
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {/* Selected Model Summary */}
          <div className="flex items-center justify-between gap-2 mt-3.5 pt-3 border-t border-white/[0.07]">
            <div className="flex items-center gap-2 text-[11px] text-zinc-400 tabular-nums">
              <Cpu className="w-3.5 h-3.5 text-violet-300" />
              <span>
                <strong className="font-semibold text-zinc-200">
                  {selectedIds.length}
                </strong>{' '}
                models selected •{' '}
                <strong className="font-semibold text-cyan-200">
                  {estimatedCredits} credits
                </strong>{' '}
                estimated
              </span>
            </div>

            <span className="text-[10px] text-zinc-500">
              Max 6 models
            </span>
          </div>
        </div>

        {/* Radial Glow Prompt Composer */}
        <div className="relative p-3.5 sm:p-5 bg-[#07080e] border-t border-white/[0.08] overflow-hidden">
          <div
            className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 w-[540px] h-40 rounded-full opacity-30 blur-[70px]"
            style={{
              background:
                'radial-gradient(circle, rgba(124,58,237,0.55) 0%, rgba(56,189,248,0.2) 55%, transparent 75%)',
            }}
          />

          <form
            onSubmit={(e) => {
              e.preventDefault()
              runComparison(prompt, selectedIds)
            }}
            className="relative z-10 flex flex-col sm:flex-row gap-2.5"
          >
            <div className="flex-1 flex items-center gap-2.5 rounded-2xl border border-white/[0.11] bg-[#0e1019]/95 px-3.5 focus-within:border-violet-400/55 focus-within:shadow-[0_0_26px_-6px_rgba(139,92,246,0.45)] transition-all">
              <Sparkles className="w-4 h-4 text-violet-300 shrink-0" />

              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask anything across your selected models..."
                disabled={isStreaming}
                className="w-full min-w-0 bg-transparent py-3 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={stopStream}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-rose-600 hover:bg-rose-500 shadow-[0_0_22px_-4px_rgba(244,63,94,0.65)] text-xs font-semibold text-white transition cursor-pointer shrink-0"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!prompt.trim() || selectedIds.length < 2}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed shadow-[0_0_26px_-4px_rgba(139,92,246,0.65)] text-xs font-semibold text-white transition cursor-pointer shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
                Compare
              </button>
            )}
          </form>

          {validationError && (
            <p className="relative z-10 mt-3 text-xs text-rose-200 bg-rose-500/10 border border-rose-400/30 rounded-xl px-3.5 py-2">
              {validationError}
            </p>
          )}

          {creditsUsed !== null && (
            <div className="relative z-10 mt-3 flex items-center gap-2 text-xs text-emerald-200 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3.5 py-2 tabular-nums">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              Comparison complete • Credits deducted: {creditsUsed}
            </div>
          )}
        </div>
      </section>

      {/* Comparison Results */}
      {cardList.length > 0 && (
        <section className="space-y-3.5">
          {/* Active Prompt Banner */}
          {lastPrompt && (
            <div className="rounded-2xl border border-white/[0.09] bg-[#0c0d14]/95 px-4 py-3 shadow-[0_12px_35px_-12px_rgba(0,0,0,0.75)]">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-violet-300">
                  Comparison Prompt
                </span>
                <span className="text-[10px] text-zinc-500 tabular-nums">
                  {cardList.length} models
                </span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-100 leading-relaxed">
                {lastPrompt}
              </p>
            </div>
          )}

          {/* Results Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Bot className="w-4 h-4 text-cyan-300" />
                Comparison Columns
              </h3>

              <p className="text-[11px] text-zinc-400 mt-0.5">
                Side-by-side outputs with latency, token usage, and quick copy
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
              {successCount > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-200 border border-emerald-400/25">
                  {successCount} completed
                </span>
              )}

              {streamingCount > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-violet-500/10 text-violet-200 border border-violet-400/25">
                  {streamingCount} generating
                </span>
              )}

              {errorCount > 0 && (
                <span className="px-2.5 py-1 rounded-md bg-rose-500/10 text-rose-200 border border-rose-400/25">
                  {errorCount} failed
                </span>
              )}
            </div>
          </div>

          {/* Result Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {cardList.map((card, index) => (
              <FusionCompareCard
                key={card.modelId}
                card={card}
                theme={COLUMN_THEMES[index % COLUMN_THEMES.length]}
                isStreaming={isStreaming}
                canRetry={Boolean(lastPrompt)}
                isCopied={copiedModelId === card.modelId}
                onRetry={() => runComparison(lastPrompt, [card.modelId])}
                onCopy={() => handleCopy(card.modelId, card.content)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
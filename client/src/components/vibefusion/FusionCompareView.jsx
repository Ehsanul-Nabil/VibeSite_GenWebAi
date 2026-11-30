import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Columns2, Copy, Check, RotateCcw, Sparkles, Square } from 'lucide-react'
import { useFusionStream } from '../../hooks/useFusionStream'
import { useAppContext } from '../../context/AppContext'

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

  // Per-model smooth reveal state: { [modelId]: { queue: string, shown: string, finalTarget: string | null, onDone: fn | null } }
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
          const step = state.queue.length > 140 ? Math.ceil(state.queue.length / 10) : 1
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
        typeof fallbackText === 'string' && fallbackText.length >= combinedSoFar.length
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
          provider: meta?.provider || (id.includes('/') ? id.split('/')[0] : 'openrouter'),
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
              ...(prev[payload.modelId] || { modelId: payload.modelId, content: '' }),
              modelName: payload.modelName || prev[payload.modelId]?.modelName || payload.modelId,
              provider: payload.provider || prev[payload.modelId]?.provider || 'openrouter',
              status: 'streaming',
              error: null,
            },
          }))
        } else if (eventType === 'model_chunk' && payload?.modelId && payload?.delta) {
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
          finishModelReveal(modelId, payload.content ?? currentContent, (revealedText) => {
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
          })
        } else if (eventType === 'model_error' && payload?.modelId) {
          resetModelQueues([payload.modelId])
          setCards((prev) => ({
            ...prev,
            [payload.modelId]: {
              ...(prev[payload.modelId] || { modelId: payload.modelId, content: '' }),
              status: 'error',
              error: payload.error || 'Model request failed',
            },
          }))
        } else if (eventType === 'compare_completed') {
          setCreditsUsed(payload?.totalCreditsCharged ?? 60)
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

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/10 bg-[#0d0f17] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Columns2 className="w-4 h-4 text-indigo-400" />
            <span>Select Models to Compare ({selectedIds.length}/6 selected)</span>
          </div>
          <span className="text-xs text-white/50">60 credits per comparison run</span>
        </div>

        {loadingModels ? (
          <p className="text-xs text-white/50">Loading models...</p>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
            {models.slice(0, 40).map((m) => {
              const active = selectedIds.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleModel(m.id)}
                  disabled={isStreaming}
                  className={`px-3 py-1.5 rounded-lg border text-xs transition cursor-pointer ${
                    active
                      ? 'bg-indigo-600/25 border-indigo-400 text-white font-medium'
                      : 'bg-white/[0.02] border-white/10 text-white/70 hover:bg-white/[0.05]'
                  }`}
                >
                  {m.name}
                </button>
              )
            })}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault()
            runComparison(prompt, selectedIds)
          }}
          className="flex flex-col sm:flex-row gap-2.5 pt-2"
        >
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Enter a prompt to test across multiple models simultaneously..."
            disabled={isStreaming}
            className="flex-1 bg-[#141722] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-400"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stopStream}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs sm:text-sm font-medium text-white cursor-pointer"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!prompt.trim() || selectedIds.length < 2}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-xs sm:text-sm font-medium text-white cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Compare</span>
            </button>
          )}
        </form>

        {validationError && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-lg px-3 py-2">
            {validationError}
          </p>
        )}

        {creditsUsed !== null && (
          <p className="text-xs text-emerald-300">
            Comparison complete • Credits deducted: {creditsUsed}
          </p>
        )}
      </div>

      {cardList.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {cardList.map((card) => (
            <div
              key={card.modelId}
              className="rounded-xl border border-white/10 bg-[#0d0f17] p-4 flex flex-col justify-between gap-3 min-h-[260px]"
            >
              <div>
                <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-white/10">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white truncate">
                      {card.modelName}
                    </div>
                    <div className="text-[11px] text-white/50 truncate">{card.modelId}</div>
                  </div>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full shrink-0 ${
                      card.status === 'success'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : card.status === 'error'
                        ? 'bg-rose-500/15 text-rose-300'
                        : card.status === 'streaming'
                        ? 'bg-indigo-500/20 text-indigo-300'
                        : 'bg-white/10 text-white/60'
                    }`}
                  >
                    {card.status}
                  </span>
                </div>

                {card.status === 'error' ? (
                  <div className="mt-3 space-y-2.5">
                    <p className="text-xs text-rose-300">{card.error}</p>
                    {lastPrompt && !isStreaming && (
                      <button
                        type="button"
                        onClick={() => runComparison(lastPrompt, [card.modelId])}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Retry Model</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="mt-3 text-xs sm:text-sm text-white/85 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto pr-1">
                    {card.content ||
                      (card.status === 'pending' ? 'Waiting to start...' : 'Generating...')}
                    {card.status === 'streaming' && (
                      <span className="inline-block w-1.5 h-3.5 ml-0.5 align-middle bg-indigo-400 animate-pulse" />
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] text-white/50">
                <div className="flex items-center gap-2.5">
                  {card.usage?.latencyMs > 0 && <span>{card.usage.latencyMs} ms</span>}
                  {card.usage?.totalTokens > 0 && <span>{card.usage.totalTokens} tok</span>}
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(card.modelId, card.content)}
                  disabled={!card.content}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white/[0.04] hover:bg-white/[0.09] text-white/75 disabled:opacity-40 cursor-pointer"
                >
                  {copiedModelId === card.modelId ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
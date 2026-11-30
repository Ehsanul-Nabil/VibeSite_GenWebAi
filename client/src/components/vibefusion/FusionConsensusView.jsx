import React, { useCallback, useEffect, useRef, useState } from 'react'
import { GitMerge, Sparkles, Square, AlertTriangle } from 'lucide-react'
import { useFusionStream } from '../../hooks/useFusionStream'
import { useAppContext } from '../../context/AppContext'

export default function FusionConsensusView({ models = [], loadingModels = false }) {
  const { fetchUserData } = useAppContext()
  const { isStreaming, runStream, stopStream } = useFusionStream()

  const [participantIds, setParticipantIds] = useState([])
  const [synthesisModelId, setSynthesisModelId] = useState('openai/gpt-4o-mini')
  const [prompt, setPrompt] = useState('')
  const [statusNote, setStatusNote] = useState('')
  const [result, setResult] = useState(null)
  const [revealedSynthesis, setRevealedSynthesis] = useState('')
  const [isRevealingSynthesis, setIsRevealingSynthesis] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const twRef = useRef({
    queue: '',
    shown: '',
    timer: null,
  })

  const clearSynthesisRevealer = useCallback((resetText = false) => {
    const tw = twRef.current
    if (tw.timer) {
      clearInterval(tw.timer)
      tw.timer = null
    }
    tw.queue = ''
    setIsRevealingSynthesis(false)
    if (resetText) {
      tw.shown = ''
      setRevealedSynthesis('')
    }
  }, [])

  const revealFullTextSmoothly = useCallback(
    (fullText = '') => {
      clearSynthesisRevealer(true)
      const clean = String(fullText || '')
      if (!clean) return

      // For very long outputs, reveal in larger steps so it stays snappy
      const stepSize = clean.length > 1800 ? 6 : clean.length > 700 ? 3 : 1
      const tw = twRef.current
      tw.queue = clean
      tw.shown = ''
      setIsRevealingSynthesis(true)

      tw.timer = setInterval(() => {
        if (tw.queue.length > 0) {
          tw.shown += tw.queue.slice(0, stepSize)
          tw.queue = tw.queue.slice(stepSize)
          setRevealedSynthesis(tw.shown)
        } else {
          clearInterval(tw.timer)
          tw.timer = null
          setIsRevealingSynthesis(false)
        }
      }, 14)
    },
    [clearSynthesisRevealer]
  )

  useEffect(() => {
    return () => clearSynthesisRevealer(true)
  }, [clearSynthesisRevealer])

  useEffect(() => {
    if (models.length > 0) {
      if (participantIds.length === 0 && models.length >= 2) {
        setParticipantIds([models[0].id, models[1].id])
      }
      const hasSynth = models.some((m) => m.id === synthesisModelId)
      if (!hasSynth) {
        const mini = models.find((m) => m.id.includes('gpt-4o-mini'))
        setSynthesisModelId(mini ? mini.id : models[0].id)
      }
    }
  }, [models, participantIds.length, synthesisModelId])

  const toggleParticipant = (id) => {
    if (isStreaming) return
    setErrorMsg('')
    setParticipantIds((prev) => {
      if (prev.includes(id)) {
        return prev.filter((item) => item !== id)
      }
      if (prev.length >= 6) {
        setErrorMsg('You can select up to 6 participating models.')
        return prev
      }
      return [...prev, id]
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!prompt.trim()) {
      setErrorMsg('Please enter a prompt for consensus analysis.')
      return
    }
    if (participantIds.length < 2) {
      setErrorMsg('Select at least 2 participating models.')
      return
    }

    clearSynthesisRevealer(true)
    setErrorMsg('')
    setResult(null)
    setStatusNote('Querying participating models in parallel...')

    await runStream(
      '/consensus',
      {
        prompt: prompt.trim(),
        modelIds: participantIds,
        synthesisModelId,
        requestId: crypto.randomUUID(),
      },
      (eventType, payload) => {
        if (eventType === 'consensus_started') {
          setStatusNote(
            `Running ${payload?.participantCount || participantIds.length} models and synthesizing with ${
              payload?.synthesisModelId || synthesisModelId
            }...`
          )
        } else if (eventType === 'consensus_completed') {
          setStatusNote('')
          setResult(payload)
          revealFullTextSmoothly(payload?.synthesis?.content || '')
          fetchUserData?.()
        } else if (eventType === 'error' || eventType === 'model_error') {
          clearSynthesisRevealer(true)
          setStatusNote('')
          setErrorMsg(payload?.error || 'Consensus synthesis failed')
        }
      }
    )
  }

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-white/10 bg-[#0d0f17] p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <GitMerge className="w-4 h-4 text-indigo-400" />
            <span>Participating Models ({participantIds.length}/6 selected)</span>
          </div>
          <span className="text-xs text-white/50">60 credits per consensus run</span>
        </div>

        {loadingModels ? (
          <p className="text-xs text-white/50">Loading models...</p>
        ) : (
          <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto pr-1">
            {models.slice(0, 40).map((m) => {
              const active = participantIds.includes(m.id)
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggleParticipant(m.id)}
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

        <div>
          <label className="block text-[11px] uppercase tracking-wider text-white/50 mb-1">
            Synthesis Model (generates Final Consensus, Agreement, Differences & Limitations)
          </label>
          <select
            value={synthesisModelId}
            onChange={(e) => setSynthesisModelId(e.target.value)}
            disabled={loadingModels || isStreaming}
            className="w-full sm:w-96 bg-[#141722] border border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-400"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.provider})
              </option>
            ))}
          </select>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask a complex question to synthesize across multiple models..."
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
              disabled={!prompt.trim() || participantIds.length < 2}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-xs sm:text-sm font-medium text-white cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>Synthesize</span>
            </button>
          )}
        </form>

        {statusNote && <p className="text-xs text-indigo-300">{statusNote}</p>}
        {errorMsg && (
          <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-lg px-3 py-2">
            {errorMsg}
          </p>
        )}
      </div>

      {result?.synthesis && (
        <div className="space-y-4">
          {result.singleModelOnly && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/35 px-4 py-3 text-xs text-amber-200 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-300" />
              <span>
                Single-model fallback: only {result.successfulCount} participating model succeeded,
                so multi-model consensus is disclosed as a single-model response.
              </span>
            </div>
          )}

          <div className="rounded-xl border border-indigo-400/30 bg-[#0d0f17] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/10">
              <div className="text-sm font-semibold text-white">
                Synthesized Consensus ({result.synthesis.modelName})
              </div>
              <div className="text-xs text-white/55">
                {result.successfulCount} succeeded • {result.failedCount} failed • Credits charged:{' '}
                {result.totalCreditsCharged ?? 60}
              </div>
            </div>

            <div className="text-xs sm:text-sm text-white/90 whitespace-pre-wrap leading-relaxed">
              {revealedSynthesis}
              {isRevealingSynthesis && (
                <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-indigo-400 animate-pulse" />
              )}
            </div>
          </div>

          {Array.isArray(result.participantResults) && result.participantResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {result.participantResults.map((p) => (
                <div
                  key={p.modelId}
                  className="rounded-xl border border-white/10 bg-[#0d0f17] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white truncate">{p.modelName}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full ${
                        p.status === 'success'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  {p.status === 'error' ? (
                    <p className="text-xs text-rose-300">{p.error}</p>
                  ) : (
                    <p className="text-xs text-white/70 line-clamp-4 whitespace-pre-wrap">
                      {p.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
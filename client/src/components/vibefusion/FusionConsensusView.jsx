import React, { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  GitMerge,
  Sparkles,
  Square,
  AlertTriangle,
  Cpu,
  Zap,
  Check,
  LoaderCircle,
  Copy,
} from 'lucide-react'
import { useFusionStream } from '../../hooks/useFusionStream'
import { useAppContext } from '../../context/AppContext'

const CREDITS_PER_MODEL = 30

const MARKDOWN_PROSE_CLASSES =
  'text-xs sm:text-sm leading-relaxed text-zinc-100 [&_a]:break-all [&_a]:text-cyan-300 [&_a]:underline [&_code]:rounded [&_code]:bg-white/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[11px] [&_code]:text-emerald-200 [&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-white [&_h2]:mt-3.5 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-white [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:sm:text-sm [&_h3]:font-semibold [&_h3]:text-white [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:my-3 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-white/[0.08] [&_pre]:bg-[#07080e] [&_pre]:p-3 [&_table]:my-3 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[11px] [&_td]:border [&_td]:border-white/[0.08] [&_td]:px-2.5 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-white/[0.1] [&_th]:bg-white/[0.04] [&_th]:px-2.5 [&_th]:py-1.5 [&_th]:font-semibold [&_th]:text-white [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5'

const PARTICIPANT_MARKDOWN_CLASSES =
  'max-h-44 overflow-y-auto pr-1 text-xs leading-relaxed text-zinc-300 [&_a]:break-all [&_a]:text-cyan-300 [&_a]:underline [&_code]:rounded [&_code]:bg-white/[0.06] [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[11px] [&_code]:text-violet-200 [&_li]:my-0.5 [&_ol]:my-1.5 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-1.5 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:border [&_pre]:border-white/[0.08] [&_pre]:bg-[#07080e] [&_pre]:p-2.5 [&_table]:my-2 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[11px] [&_td]:border [&_td]:border-white/[0.08] [&_td]:px-2 [&_td]:py-1 [&_td]:align-top [&_th]:border [&_th]:border-white/[0.1] [&_th]:bg-white/[0.04] [&_th]:px-2 [&_th]:py-1 [&_th]:font-semibold [&_th]:text-white [&_ul]:my-1.5 [&_ul]:list-disc [&_ul]:pl-4'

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
  const [copiedSynthesis, setCopiedSynthesis] = useState(false)

  const estimatedCredits = participantIds.length * CREDITS_PER_MODEL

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

  const handleCopySynthesis = async () => {
    const textToCopy = revealedSynthesis || result?.synthesis?.content || ''
    if (!textToCopy) return
    try {
      await navigator.clipboard.writeText(textToCopy)
      setCopiedSynthesis(true)
      setTimeout(() => setCopiedSynthesis(false), 1500)
    } catch {
      // Clipboard fallback ignored
    }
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
    <div className="space-y-5 text-zinc-100">
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 p-5 sm:p-6 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
        <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/50 to-transparent" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[520px] h-40 rounded-full opacity-25 blur-[80px]"
          style={{
            background:
              'radial-gradient(circle, rgba(16,185,129,0.5) 0%, rgba(139,92,246,0.25) 55%, transparent 75%)',
          }}
        />

        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/10 shadow-[0_0_24px_-6px_rgba(52,211,153,0.45)]">
              <GitMerge className="h-5 w-5 text-emerald-300" />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
                  Consensus Engine
                </h2>
                <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                  Multi-Model Merge
                </span>
              </div>

              <p className="mt-1 max-w-xl text-xs sm:text-sm leading-relaxed text-zinc-400">
                Combine multiple AI perspectives into one synthesized answer.
                Discover agreements, differences, and limitations.
              </p>
            </div>
          </div>

          <div className="flex w-fit items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2">
            <Zap className="h-4 w-4 text-amber-300" />
            <div>
              <p className="text-xs font-semibold text-white tabular-nums">
                {estimatedCredits} Credits
              </p>
              <p className="text-[10px] text-zinc-400 tabular-nums">
                30 × {participantIds.length} {participantIds.length === 1 ? 'model' : 'models'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Configuration Panel */}
      <div className="relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />

        {/* Participant Models */}
        <div className="border-b border-white/[0.07] bg-[#0e1019]/75 p-4 sm:p-5">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-500/10">
                <Cpu className="h-4 w-4 text-violet-300" />
              </div>

              <div>
                <h3 className="text-sm font-semibold text-white">
                  Participating Models
                </h3>
                <p className="text-[11px] text-zinc-400">
                  Choose the models that will answer your prompt (30 credits per model)
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-violet-400/30 bg-violet-500/10 px-3 py-1.5 tabular-nums">
              <span className="text-xs font-semibold text-violet-200">
                {participantIds.length}
                <span className="text-violet-300/60"> / 6 selected</span>
              </span>
            </div>
          </div>

          {/* Selection Progress */}
          <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 via-indigo-500 to-emerald-400 transition-all duration-300"
              style={{ width: `${(participantIds.length / 6) * 100}%` }}
            />
          </div>

          {loadingModels ? (
            <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-4 py-5 text-xs text-zinc-400">
              <LoaderCircle className="h-4 w-4 animate-spin text-violet-400" />
              Loading available models...
            </div>
          ) : (
            <div className="flex max-h-40 flex-wrap gap-2 overflow-y-auto pr-1">
              {models.slice(0, 40).map((m) => {
                const active = participantIds.includes(m.id)

                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleParticipant(m.id)}
                    disabled={isStreaming}
                    className={`group inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                      active
                        ? 'border-violet-400/55 bg-[#17162b] text-white shadow-[0_0_20px_-5px_rgba(139,92,246,0.5)]'
                        : 'border-white/[0.08] bg-[#10121b] text-zinc-400 hover:border-white/[0.18] hover:bg-white/[0.04] hover:text-zinc-100'
                    }`}
                  >
                    {active ? (
                      <span className="flex h-3.5 w-3.5 items-center justify-center rounded-full bg-violet-400 text-[#090a10] shadow-[0_0_8px_rgba(167,139,250,0.85)]">
                        <Check className="h-2.5 w-2.5 stroke-[2.75]" />
                      </span>
                    ) : (
                      <span className="h-3.5 w-3.5 rounded-full border border-zinc-600 transition-colors group-hover:border-zinc-400" />
                    )}

                    <span className="font-medium">{m.name}</span>
                  </button>
                )
              })}
            </div>
          )}

          <p className="mt-3 text-[10px] leading-relaxed text-zinc-500">
            Select at least 2 models. You can choose up to 6 participants (30 credits each).
          </p>
        </div>

        {/* Synthesis Model */}
        <div className="border-b border-white/[0.07] bg-[#0b0c12] p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/25 bg-emerald-500/10">
              <Sparkles className="h-4 w-4 text-emerald-300" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">
                Synthesis Model
              </h3>
              <p className="text-[11px] text-zinc-400">
                Generates the final consensus from all participating responses
              </p>
            </div>
          </div>

          <label
            htmlFor="consensus-synthesis-model"
            className="mb-2 block text-[10px] font-semibold uppercase tracking-wider text-zinc-500"
          >
            Select synthesis model
          </label>

          <select
            id="consensus-synthesis-model"
            value={synthesisModelId}
            onChange={(e) => setSynthesisModelId(e.target.value)}
            disabled={loadingModels || isStreaming}
            className="w-full rounded-xl border border-white/[0.1] bg-[#121420] px-3.5 py-3 text-xs sm:max-w-md sm:text-sm text-zinc-100 outline-none transition-colors hover:border-emerald-400/35 focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
          >
            {models.map((m) => (
              <option key={m.id} value={m.id} className="bg-[#0c0d14] text-zinc-100">
                {m.name} ({m.provider})
              </option>
            ))}
          </select>

          <p className="mt-2 text-[10px] text-zinc-500">
            Responsible for the final consensus, agreements, differences, and limitations.
          </p>
        </div>

        {/* Prompt Input */}
        <div className="relative bg-[#07080e] p-4 sm:p-5 overflow-hidden">
          <div
            className="pointer-events-none absolute -bottom-20 left-1/2 -translate-x-1/2 w-[520px] h-36 rounded-full opacity-25 blur-[75px]"
            style={{
              background:
                'radial-gradient(circle, rgba(16,185,129,0.45) 0%, rgba(124,58,237,0.25) 55%, transparent 75%)',
            }}
          />

          <div className="relative z-10 mb-3 flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-cyan-400/25 bg-cyan-500/10">
              <GitMerge className="h-4 w-4 text-cyan-300" />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">
                Consensus Prompt
              </h3>
              <p className="text-[11px] text-zinc-400">
                Ask a question for all selected models
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="relative z-10 space-y-3">
            <div className="relative">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Ask a complex question to synthesize across multiple models..."
                disabled={isStreaming}
                className="w-full rounded-2xl border border-white/[0.11] bg-[#0e1019]/95 px-4 py-3.5 text-xs sm:text-sm text-white placeholder:text-zinc-500 outline-none transition-all focus:border-emerald-400/55 focus:shadow-[0_0_26px_-6px_rgba(16,185,129,0.35)] disabled:opacity-50"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-[11px] leading-relaxed text-zinc-400 tabular-nums">
                {participantIds.length < 2
                  ? 'Select at least 2 participating models to continue.'
                  : `${participantIds.length} models selected (${estimatedCredits} credits).`}
              </p>

              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStream}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-400/35 bg-rose-600/90 hover:bg-rose-500 px-5 py-3 text-xs font-semibold text-white shadow-[0_0_22px_-4px_rgba(244,63,94,0.65)] transition-all cursor-pointer"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Stop Generation
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!prompt.trim() || participantIds.length < 2}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-violet-600 hover:brightness-110 px-6 py-3 text-xs font-semibold text-white shadow-[0_0_26px_-4px_rgba(16,185,129,0.55)] transition-all disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  Synthesize Consensus
                </button>
              )}
            </div>
          </form>

          {/* Streaming Status */}
          {statusNote && (
            <div className="relative z-10 mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-3">
              <LoaderCircle className="mt-0.5 h-4 w-4 shrink-0 animate-spin text-emerald-300" />
              <p className="text-xs leading-relaxed text-emerald-100">
                {statusNote}
              </p>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="relative z-10 mt-4 flex items-start gap-2.5 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-3">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <p className="text-xs leading-relaxed text-rose-200">
                {errorMsg}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Results */}
      {result?.synthesis && (
        <div className="space-y-4">
          {/* Single Model Fallback Warning */}
          {result.singleModelOnly && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />

              <div>
                <p className="text-xs font-semibold text-amber-200">
                  Single-model fallback
                </p>
                <p className="mt-1 text-xs leading-relaxed text-amber-200/80">
                  Only {result.successfulCount} participating model succeeded,
                  so multi-model consensus is disclosed as a single-model response.
                </p>
              </div>
            </div>
          )}

          {/* Synthesized Consensus */}
          <div className="relative overflow-hidden rounded-2xl border border-emerald-400/40 bg-[#0b0d14]/95 shadow-[0_0_36px_-10px_rgba(16,185,129,0.4)]">
            <div className="h-[2px] w-full bg-gradient-to-r from-emerald-400 via-teal-400 to-violet-500" />

            <div className="relative border-b border-white/[0.07] bg-[#0e111b]/85 p-4 sm:p-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/30 bg-emerald-500/15 text-emerald-300">
                    <Sparkles className="h-5 w-5" />
                  </div>

                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                      Final Output
                    </p>
                    <h3 className="mt-0.5 text-sm font-bold text-white">
                      Synthesized Consensus
                    </h3>
                    <p className="mt-0.5 text-[10px] text-zinc-400">
                      Generated by {result.synthesis.modelName}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-[10px] tabular-nums">
                  <span className="rounded-md border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1.5 text-emerald-200">
                    {result.successfulCount} succeeded
                  </span>

                  <span className="rounded-md border border-rose-400/25 bg-rose-500/10 px-2.5 py-1.5 text-rose-200">
                    {result.failedCount} failed
                  </span>

                  <span className="rounded-md border border-white/[0.1] bg-white/[0.04] px-2.5 py-1.5 text-zinc-300">
                    {result.totalCreditsCharged ?? estimatedCredits} credits
                  </span>

                  <button
                    type="button"
                    onClick={handleCopySynthesis}
                    disabled={!revealedSynthesis && !result?.synthesis?.content}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.08] hover:border-emerald-400/40 px-2.5 py-1.5 text-zinc-200 font-medium transition disabled:opacity-30 cursor-pointer"
                  >
                    {copiedSynthesis ? (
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
                </div>
              </div>
            </div>

            <div className="relative p-4 sm:p-6">
              <div className={MARKDOWN_PROSE_CLASSES}>
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {revealedSynthesis}
                </ReactMarkdown>
                {isRevealingSynthesis && (
                  <span className="ml-1 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-emerald-400 align-middle" />
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-white/[0.07] bg-[#08090f]/80 px-4 py-3 sm:px-5">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
              <p className="text-[10px] text-zinc-400">
                Consensus synthesized from participating model responses
              </p>
            </div>
          </div>

          {/* Individual Model Responses */}
          {Array.isArray(result.participantResults) &&
            result.participantResults.length > 0 && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Individual Model Responses
                    </h3>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      Review each participating model&apos;s response
                    </p>
                  </div>

                  <span className="rounded-lg border border-white/[0.09] bg-white/[0.03] px-2.5 py-1 text-[10px] text-zinc-400 tabular-nums">
                    {result.participantResults.length} participants
                  </span>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {result.participantResults.map((p) => (
                    <div
                      key={p.modelId}
                      className="group overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 transition-all duration-200 hover:border-violet-400/35"
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-[#0e1019]/80 px-4 py-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03]">
                            <Cpu className="h-4 w-4 text-zinc-400" />
                          </div>

                          <span className="truncate text-xs font-semibold text-zinc-100">
                            {p.modelName}
                          </span>
                        </div>

                        <span
                          className={`shrink-0 rounded-md border px-2.5 py-1 text-[10px] font-medium ${
                            p.status === 'success'
                              ? 'border-emerald-400/25 bg-emerald-500/10 text-emerald-200'
                              : 'border-rose-400/25 bg-rose-500/10 text-rose-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>

                      <div className="p-4">
                        {p.status === 'error' ? (
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-300" />
                            <p className="text-xs leading-relaxed text-rose-200">
                              {p.error}
                            </p>
                          </div>
                        ) : (
                          <div className={PARTICIPANT_MARKDOWN_CLASSES}>
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {p.content || ''}
                            </ReactMarkdown>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      )}
    </div>
  )
}
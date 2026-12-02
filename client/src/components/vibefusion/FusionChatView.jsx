import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import {
  Send,
  Square,
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  RotateCcw,
  Bot,
  User,
  Sparkles,
  MessageSquare,
  RefreshCw,
  Cpu,
  Copy,
} from 'lucide-react'
import {
  createConversation,
  deleteConversation,
  fetchConversations,
  getConversation,
  renameConversation,
} from '../../pages/vibeFusion/api/fusionApi'
import { useFusionStream } from '../../hooks/useFusionStream'
import { useAppContext } from '../../context/AppContext'

const CHAT_MARKDOWN_CLASSES =
  'text-xs sm:text-sm leading-relaxed text-zinc-100 [&_a]:break-all [&_a]:text-cyan-300 [&_a]:underline [&_code]:rounded [&_code]:bg-white/[0.06] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:text-[11px] [&_code]:text-violet-200 [&_h1]:mt-3.5 [&_h1]:mb-1.5 [&_h1]:text-base [&_h1]:font-bold [&_h1]:text-white [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h2]:text-sm [&_h2]:font-bold [&_h2]:text-white [&_h3]:mt-2.5 [&_h3]:mb-1 [&_h3]:text-xs [&_h3]:sm:text-sm [&_h3]:font-semibold [&_h3]:text-white [&_li]:my-1 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:my-2.5 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:border [&_pre]:border-white/[0.08] [&_pre]:bg-[#07080e] [&_pre]:p-3 [&_table]:my-2.5 [&_table]:w-full [&_table]:border-collapse [&_table]:text-left [&_table]:text-[11px] [&_td]:border [&_td]:border-white/[0.08] [&_td]:px-2 [&_td]:py-1.5 [&_td]:align-top [&_th]:border [&_th]:border-white/[0.1] [&_th]:bg-white/[0.04] [&_th]:px-2 [&_th]:py-1.5 [&_th]:font-semibold [&_th]:text-white [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5'

function formatModelLabel(model) {
  if (!model) return 'Select a model'
  const ctx = model.contextLength ? `${Math.round(model.contextLength / 1000)}k ctx` : ''
  const price =
    model.pricing?.promptPer1kUsd !== undefined
      ? `$${model.pricing.promptPer1kUsd}/1k in`
      : ''
  const meta = [ctx, price].filter(Boolean).join(' • ')
  return meta ? `${model.name} (${meta})` : model.name
}

export default function FusionChatView({ models = [], loadingModels = false, onRefreshModels }) {
  const { fetchUserData } = useAppContext()
  const { isStreaming, runStream, stopStream } = useFusionStream()

  const [selectedModelId, setSelectedModelId] = useState('')
  const [conversations, setConversations] = useState([])
  const [activeConvId, setActiveConvId] = useState(null)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [streamingContent, setStreamingContent] = useState('')
  const [lastUsage, setLastUsage] = useState(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [lastPrompt, setLastPrompt] = useState('')
  const [copiedIdx, setCopiedIdx] = useState(null)

  const bottomRef = useRef(null)
  const typewriterRef = useRef({
    queue: '',
    shown: '',
    timer: null,
    onDone: null,
  })

  const clearTypewriter = useCallback((resetText = false) => {
    const tw = typewriterRef.current
    if (tw.timer) {
      clearInterval(tw.timer)
      tw.timer = null
    }
    tw.queue = ''
    tw.onDone = null
    if (resetText) {
      tw.shown = ''
      setStreamingContent('')
    }
  }, [])

  const startTypewriterLoop = useCallback(() => {
    const tw = typewriterRef.current
    if (tw.timer) return

    tw.timer = setInterval(() => {
      if (tw.queue.length > 0) {
        // Reveal 1–2 chars at a time for a crisp typewriter feel, speeding up only on large backlogs
        const step = tw.queue.length > 120 ? Math.ceil(tw.queue.length / 10) : 1
        tw.shown += tw.queue.slice(0, step)
        tw.queue = tw.queue.slice(step)
        setStreamingContent(tw.shown)
      } else {
        clearInterval(tw.timer)
        tw.timer = null
        if (typeof tw.onDone === 'function') {
          const doneCb = tw.onDone
          tw.onDone = null
          doneCb(tw.shown)
        }
      }
    }, 14)
  }, [])

  const pushStreamDelta = useCallback(
    (delta) => {
      if (!delta) return
      typewriterRef.current.queue += delta
      startTypewriterLoop()
    },
    [startTypewriterLoop]
  )

  const finishStreamReveal = useCallback(
    (fallbackFullText, onComplete) => {
      const tw = typewriterRef.current
      const targetText =
        typeof fallbackFullText === 'string' && fallbackFullText.length >= tw.shown.length + tw.queue.length
          ? fallbackFullText
          : tw.shown + tw.queue

      // If only a small tail remains, finish it smoothly over ~120ms; if huge, snap cleanly
      const remaining = targetText.slice(tw.shown.length)
      if (!remaining) {
        clearTypewriter(true)
        onComplete(targetText)
        return
      }

      if (remaining.length > 250) {
        clearTypewriter(true)
        onComplete(targetText)
        return
      }

      tw.queue = remaining
      tw.onDone = (finalRevealed) => {
        clearTypewriter(true)
        onComplete(finalRevealed || targetText)
      }
      startTypewriterLoop()
    },
    [clearTypewriter, startTypewriterLoop]
  )

  useEffect(() => {
    return () => clearTypewriter(true)
  }, [clearTypewriter])

  useEffect(() => {
    if (!selectedModelId && models.length > 0) {
      const preferred =
        models.find(
          (m) =>
            m.id.includes('gpt-4o-mini') ||
            m.id.includes('claude') ||
            m.id.includes('gemini')
        ) || models[0]
      setSelectedModelId(preferred.id)
    }
  }, [models, selectedModelId])

  const loadConvList = useCallback(async () => {
    try {
      const list = await fetchConversations()
      setConversations(list)
    } catch (err) {
      console.error('Failed to load conversations:', err)
    }
  }, [])

  useEffect(() => {
    loadConvList()
  }, [loadConvList])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent])

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) || null,
    [models, selectedModelId]
  )

  const handleCopyMessage = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text || '')
      setCopiedIdx(idx)
      setTimeout(() => setCopiedIdx(null), 1500)
    } catch {
      // ignore clipboard errors
    }
  }

  const handleSelectConversation = async (convId) => {
    if (isStreaming) stopStream()
    clearTypewriter(true)
    setErrorMsg('')
    try {
      const conv = await getConversation(convId)
      setActiveConvId(conv._id)
      setMessages(conv.messages || [])
      if (conv.activeModelId) {
        setSelectedModelId(conv.activeModelId)
      }
    } catch (err) {
      setErrorMsg(err.message || 'Could not open conversation')
    }
  }

  const handleNewChat = async () => {
    if (isStreaming) stopStream()
    clearTypewriter(true)
    setErrorMsg('')
    setLastUsage(null)
    try {
      const created = await createConversation({
        title: 'New Fusion Chat',
        activeModelId: selectedModelId || null,
      })
      setActiveConvId(created._id)
      setMessages([])
      await loadConvList()
    } catch (err) {
      setActiveConvId(null)
      setMessages([])
      setErrorMsg(err.message || 'Could not create conversation')
    }
  }

  const handleRenameSave = async (convId) => {
    if (!editingTitle.trim()) return
    try {
      await renameConversation(convId, editingTitle.trim())
      setEditingId(null)
      setEditingTitle('')
      await loadConvList()
    } catch (err) {
      setErrorMsg(err.message || 'Rename failed')
    }
  }

  const handleDeleteConv = async (convId, e) => {
    e.stopPropagation()
    try {
      await deleteConversation(convId)
      if (activeConvId === convId) {
        clearTypewriter(true)
        setActiveConvId(null)
        setMessages([])
      }
      await loadConvList()
    } catch (err) {
      setErrorMsg(err.message || 'Delete failed')
    }
  }

  const sendMessageText = async (promptText) => {
    const trimmed = String(promptText || '').trim()
    if (!trimmed || isStreaming) return
    if (!selectedModelId) {
      setErrorMsg('Please select a model first.')
      return
    }

    clearTypewriter(true)
    setErrorMsg('')
    setLastPrompt(trimmed)
    setLastUsage(null)

    let targetConvId = activeConvId
    if (!targetConvId) {
      try {
        const autoTitle = trimmed.slice(0, 60)
        const created = await createConversation({
          title: autoTitle,
          activeModelId: selectedModelId,
        })
        targetConvId = created._id
        setActiveConvId(targetConvId)
      } catch (err) {
        setErrorMsg(err.message || 'Unable to initialize conversation')
        return
      }
    }

    const userMsg = { role: 'user', content: trimmed, createdAt: new Date().toISOString() }
    const nextHistory = [...messages, userMsg]
    setMessages(nextHistory)
    setInput('')

    const apiMessages = nextHistory.map((m) => ({
      role: m.role,
      content: m.content,
    }))

    let accumulated = ''

    await runStream(
      '/chat',
      {
        modelId: selectedModelId,
        messages: apiMessages,
        conversationId: targetConvId,
        requestId: crypto.randomUUID(),
      },
      (eventType, payload) => {
        if (eventType === 'model_chunk' && payload?.delta) {
          accumulated += payload.delta
          pushStreamDelta(payload.delta)
        } else if (eventType === 'model_completed') {
          const finalText = payload?.content ?? accumulated
          setLastUsage(payload?.usage || null)
          finishStreamReveal(finalText, (revealedText) => {
            setMessages((prev) => [
              ...prev,
              {
                role: 'assistant',
                content: revealedText,
                modelId: payload?.modelId || selectedModelId,
                usage: payload?.usage,
                createdAt: new Date().toISOString(),
              },
            ])
            loadConvList()
            fetchUserData?.()
          })
        } else if (eventType === 'model_error' || eventType === 'error') {
          clearTypewriter(true)
          setErrorMsg(payload?.error || 'Model failed to respond')
        }
      }
    )
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    sendMessageText(input)
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[580px]">
      {/* Conversation Sidebar */}
      <aside className="lg:col-span-3 relative rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 flex flex-col overflow-hidden shadow-[0_16px_45px_-15px_rgba(0,0,0,0.75)]">
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-violet-400/40 to-transparent" />

        <div className="p-3.5 border-b border-white/[0.07] bg-[#0e1018]/90 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-400/25 bg-violet-500/10">
              <MessageSquare className="w-3.5 h-3.5 text-violet-300" />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-zinc-100 truncate">
              Conversations
            </span>
          </div>

          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 hover:brightness-110 shadow-[0_0_20px_-4px_rgba(139,92,246,0.55)] text-[11px] font-semibold text-white transition cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New Chat
          </button>
        </div>

        <div className="px-3.5 pt-3 pb-2 flex items-center justify-between">
          <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
            Recent sessions
          </p>
          <span className="text-[10px] text-zinc-500 tabular-nums">
            {conversations.length}
          </span>
        </div>

        <div className="flex-1 space-y-1.5 px-2.5 pb-3 max-h-[460px] overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/[0.08] bg-white/[0.015] px-3 py-8 text-center">
              <p className="text-xs text-zinc-400 leading-relaxed">
                No saved conversations yet.
                <br />
                <span className="text-zinc-500">Start chatting to build history.</span>
              </p>
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv._id === activeConvId
              const isEditing = editingId === conv._id

              return (
                <div
                  key={conv._id}
                  onClick={() => !isEditing && handleSelectConversation(conv._id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#151726] border-violet-400/45 text-white shadow-[0_0_20px_-6px_rgba(139,92,246,0.45)]'
                      : 'bg-transparent border-transparent hover:bg-white/[0.035] hover:border-white/[0.07] text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {isEditing ? (
                    <div
                      className="flex items-center gap-1.5 w-full"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(conv._id)}
                        className="flex-1 min-w-0 bg-[#07080d] border border-violet-400/45 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none"
                        autoFocus
                      />

                      <button
                        type="button"
                        onClick={() => handleRenameSave(conv._id)}
                        className="p-1 rounded-md text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`h-2 w-2 rounded-full shrink-0 ${
                            isSelected
                              ? 'bg-violet-400 shadow-[0_0_8px_rgba(167,139,250,0.85)]'
                              : 'bg-zinc-600 group-hover:bg-zinc-400'
                          }`}
                        />

                        <div className="truncate flex-1">
                          <div className="font-medium truncate">{conv.title}</div>

                          {conv.activeModelId && (
                            <div className="text-[10px] text-zinc-500 truncate mt-0.5">
                              {conv.activeModelId}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingId(conv._id)
                            setEditingTitle(conv.title)
                          }}
                          title="Rename"
                          className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => handleDeleteConv(conv._id, e)}
                          title="Delete"
                          className="p-1 rounded-md text-zinc-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-white/[0.07] bg-[#090a0f]">
          <div className="relative overflow-hidden rounded-xl border border-violet-400/20 bg-gradient-to-br from-violet-500/10 via-indigo-500/5 to-transparent p-3">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-3.5 h-3.5 text-violet-300" />
              <span className="text-[11px] font-semibold text-zinc-100">
                VibeFusion Stream
              </span>
            </div>
            <p className="text-[10px] text-zinc-400 leading-relaxed">
              Switch models mid-thread while keeping full conversation context.
            </p>
          </div>
        </div>
      </aside>

      {/* Main Chat Panel */}
      <div className="lg:col-span-9 relative rounded-2xl border border-white/[0.08] bg-[#0b0c12]/95 flex flex-col min-w-0 overflow-hidden shadow-[0_20px_60px_-15px_rgba(0,0,0,0.8)]">
        <div className="h-[1px] w-full bg-gradient-to-r from-transparent via-violet-400/45 to-transparent" />

        {/* Chat Header */}
        <div className="p-3.5 sm:p-4 border-b border-white/[0.08] bg-[#0e1019]/90">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500/20 to-cyan-500/10 border border-violet-400/30 flex items-center justify-center shadow-[0_0_20px_-6px_rgba(139,92,246,0.5)]">
                <Sparkles className="w-4 h-4 text-violet-300" />
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-semibold text-white tracking-tight">
                    Fusion Chat
                  </h3>
                  {isStreaming && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
                      Streaming
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-zinc-400">
                  Multi-model AI conversation workspace
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative flex-1 sm:w-72">
                <select
                  value={selectedModelId}
                  onChange={(e) => setSelectedModelId(e.target.value)}
                  disabled={loadingModels || isStreaming}
                  className="w-full bg-[#131522] border border-white/[0.1] hover:border-violet-400/40 rounded-xl px-3 py-2 text-xs text-zinc-100 focus:outline-none focus:border-violet-400 transition cursor-pointer disabled:opacity-50"
                >
                  {loadingModels ? (
                    <option value="">Loading OpenRouter models...</option>
                  ) : models.length === 0 ? (
                    <option value="">No models available</option>
                  ) : (
                    models.map((m) => (
                      <option key={m.id} value={m.id} className="bg-[#0d0f18] text-zinc-100">
                        {formatModelLabel(m)}
                      </option>
                    ))
                  )}
                </select>
              </div>

              {onRefreshModels && (
                <button
                  type="button"
                  onClick={() => onRefreshModels(true)}
                  disabled={loadingModels || isStreaming}
                  title="Refresh models"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-white/[0.1] bg-white/[0.03] hover:bg-white/[0.07] hover:border-violet-400/35 text-[11px] font-medium text-zinc-200 transition cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw
                    size={12}
                    className={loadingModels ? 'animate-spin text-violet-300' : 'text-zinc-400'}
                  />
                  <span className="hidden sm:inline">Refresh</span>
                </button>
              )}
            </div>
          </div>

          {/* Model Metadata Bar */}
          {selectedModel && (
            <div className="flex flex-wrap items-center gap-2 mt-3 text-[10px] text-zinc-400">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/10 text-violet-200 border border-violet-400/25 font-medium">
                <Cpu size={11} className="text-violet-300" />
                {selectedModel.provider}
              </span>

              {selectedModel.contextLength > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-zinc-300 tabular-nums">
                  {selectedModel.contextLength.toLocaleString()} tokens
                </span>
              )}

              {selectedModel.pricing && (
                <span className="px-2 py-0.5 rounded-md bg-white/[0.03] border border-white/[0.06] text-zinc-400 tabular-nums">
                  ${selectedModel.pricing.promptPer1kUsd}/1k in • $
                  {selectedModel.pricing.completionPer1kUsd}/1k out
                </span>
              )}

              <span className="px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-400/20 text-cyan-200">
                30 credits / request
              </span>
            </div>
          )}
        </div>

        {/* Messages Area */}
        <div className="flex-1 flex flex-col min-h-[350px] bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.08),transparent_65%)]">
          <div className="flex-1 space-y-5 overflow-y-auto max-h-[460px] p-3.5 sm:p-5">
            {messages.length === 0 && !streamingContent ? (
              <div className="h-64 flex flex-col items-center justify-center text-center gap-3.5">
                <div className="relative">
                  <div className="absolute inset-0 rounded-2xl bg-violet-500/25 blur-xl" />
                  <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-[#181a2c] to-[#0e101b] border border-violet-400/30 flex items-center justify-center shadow-lg">
                    <Sparkles className="w-7 h-7 text-violet-300" />
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-semibold text-white tracking-tight">
                    Start a Fusion Chat
                  </h3>

                  <p className="text-xs text-zinc-400 max-w-sm mt-1.5 leading-relaxed">
                    Ask anything and switch AI models at any point in the conversation without losing context.
                  </p>
                </div>

                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.85)]" />
                  <span className="text-[10px] font-medium text-emerald-200">
                    Ready to stream responses
                  </span>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === 'user'

                return (
                  <div
                    key={msg._id || idx}
                    className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    {!isUser && (
                      <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500/25 to-cyan-500/15 border border-violet-400/30 flex items-center justify-center shrink-0 mt-0.5">
                        <Bot className="w-4 h-4 text-violet-300" />
                      </div>
                    )}

                    <div
                      className={`group relative max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                        isUser
                          ? 'bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 text-white whitespace-pre-wrap shadow-[0_8px_28px_-6px_rgba(124,58,237,0.55)] border border-white/15'
                          : 'bg-[#11131f]/95 border border-white/[0.09] hover:border-violet-400/30 text-zinc-100 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.75)] transition-colors'
                      }`}
                    >
                      {!isUser && (
                        <div className="flex items-center justify-between gap-3 mb-2 pb-1.5 border-b border-white/[0.06]">
                          <div className="text-[10px] font-semibold text-violet-300 flex items-center gap-1.5">
                            <Sparkles className="w-3 h-3" />
                            <span>{msg.modelId || selectedModelId || 'Assistant'}</span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.content, idx)}
                            title="Copy response"
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-zinc-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
                          >
                            {copiedIdx === idx ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-300">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {isUser ? (
                        <div>{msg.content}</div>
                      ) : (
                        <div className={CHAT_MARKDOWN_CLASSES}>
                          <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {msg.content || ''}
                          </ReactMarkdown>
                        </div>
                      )}

                      {!isUser && msg.usage && (msg.usage.totalTokens > 0 || msg.usage.latencyMs > 0) && (
                        <div className="mt-3 pt-2 border-t border-white/[0.07] text-[10px] text-zinc-400 flex flex-wrap gap-3 tabular-nums">
                          {msg.usage.latencyMs > 0 && (
                            <span className="rounded bg-white/[0.03] px-1.5 py-0.5">
                              {msg.usage.latencyMs} ms
                            </span>
                          )}
                          {msg.usage.totalTokens > 0 && (
                            <span className="rounded bg-white/[0.03] px-1.5 py-0.5">
                              {msg.usage.totalTokens} tokens
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {isUser && (
                      <div className="w-8 h-8 rounded-xl bg-white/[0.07] border border-white/[0.12] flex items-center justify-center shrink-0 mt-0.5">
                        <User className="w-4 h-4 text-zinc-200" />
                      </div>
                    )}
                  </div>
                )
              })
            )}

            {/* Streaming Response */}
            {streamingContent && (
              <div className="flex gap-3 justify-start">
                <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center shrink-0 mt-0.5 shadow-[0_0_16px_-3px_rgba(139,92,246,0.65)]">
                  <Bot className="w-4 h-4 text-violet-300 animate-pulse" />
                </div>

                <div className="max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm bg-[#121422] border border-violet-400/40 shadow-[0_0_28px_-8px_rgba(139,92,246,0.45)] text-zinc-100 leading-relaxed">
                  <div className="text-[10px] font-semibold text-violet-300 mb-2 pb-1.5 border-b border-white/[0.06] flex items-center gap-1.5">
                    <Sparkles className="w-3 h-3 animate-pulse" />
                    <span>{selectedModelId} • streaming...</span>
                  </div>

                  <div className={CHAT_MARKDOWN_CLASSES}>
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {streamingContent}
                    </ReactMarkdown>
                    <span className="inline-block w-1.5 h-4 ml-0.5 align-middle rounded-sm bg-violet-400 animate-pulse" />
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Usage Information */}
          {lastUsage && (
            <div className="mx-3.5 sm:mx-5 mb-2.5 text-[11px] text-emerald-200 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 tabular-nums">
              <span>
                Completed • {lastUsage.totalTokens || 0} tokens • {lastUsage.latencyMs || 0} ms
              </span>
              <span className="font-medium text-emerald-300">
                Credits deducted: {lastUsage.creditsCharged ?? 60}
              </span>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="mx-3.5 sm:mx-5 mb-2.5 rounded-xl bg-rose-500/10 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200 flex items-center justify-between gap-3">
              <span>{errorMsg}</span>

              {lastPrompt && !isStreaming && (
                <button
                  type="button"
                  onClick={() => sendMessageText(lastPrompt)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/25 text-rose-100 font-medium cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          )}

          {/* Message Composer */}
          <div className="p-3.5 sm:p-4 border-t border-white/[0.08] bg-[#0e1019]/95">
            <form
              onSubmit={handleSubmit}
              className="flex items-end gap-2.5 p-2.5 rounded-2xl border border-white/[0.1] bg-[#07080e] focus-within:border-violet-400/50 focus-within:shadow-[0_0_26px_-6px_rgba(139,92,246,0.4)] transition-all"
            >
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSubmit(e)
                  }
                }}
                placeholder="Ask anything... (Enter to send, Shift+Enter for new line)"
                disabled={isStreaming}
                className="flex-1 min-w-0 bg-transparent px-2.5 py-2 text-xs sm:text-sm text-white placeholder:text-zinc-500 focus:outline-none resize-none"
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={stopStream}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 shadow-[0_0_20px_-4px_rgba(244,63,94,0.6)] text-xs font-semibold text-white transition cursor-pointer shrink-0"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>Stop</span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() || !selectedModelId}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-fuchsia-600 hover:brightness-110 disabled:opacity-40 shadow-[0_0_24px_-4px_rgba(139,92,246,0.6)] text-xs font-semibold text-white transition cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              )}
            </form>

            <div className="flex items-center justify-between mt-2 px-1">
              <span className="text-[10px] text-zinc-500">
                Powered by VibeFusion
              </span>
              <span className="text-[10px] text-zinc-500">
                AI responses may vary
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
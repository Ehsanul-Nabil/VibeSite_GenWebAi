import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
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
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[580px]">
      <aside className="lg:col-span-4 xl:col-span-3 rounded-xl border border-white/10 bg-[#0d0f17] p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <MessageSquare className="w-4 h-4 text-indigo-400" />
            <span>Conversations</span>
          </div>
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New</span>
          </button>
        </div>

        <div className="space-y-1.5 max-h-[460px] overflow-y-auto pr-1">
          {conversations.length === 0 ? (
            <p className="text-xs text-white/45 py-6 text-center">
              No saved conversations yet. Start chatting to save history.
            </p>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv._id === activeConvId
              const isEditing = editingId === conv._id
              return (
                <div
                  key={conv._id}
                  onClick={() => !isEditing && handleSelectConversation(conv._id)}
                  className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-xs transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600/20 border-indigo-400/40 text-white'
                      : 'bg-white/[0.02] border-transparent hover:border-white/10 text-white/75'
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
                        className="flex-1 bg-black/50 border border-white/20 rounded px-2 py-1 text-xs text-white focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleRenameSave(conv._id)}
                        className="p-1 text-emerald-400 hover:text-emerald-300"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="p-1 text-white/50 hover:text-white"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="truncate flex-1">
                        <div className="font-medium truncate">{conv.title}</div>
                        {conv.activeModelId && (
                          <div className="text-[11px] text-white/45 truncate mt-0.5">
                            {conv.activeModelId}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setEditingId(conv._id)
                            setEditingTitle(conv.title)
                          }}
                          title="Rename"
                          className="p-1 text-white/50 hover:text-white"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleDeleteConv(conv._id, e)}
                          title="Delete"
                          className="p-1 text-white/50 hover:text-rose-400"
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
      </aside>

      <div className="lg:col-span-8 xl:col-span-9 rounded-xl border border-white/10 bg-[#0d0f17] p-4 sm:p-5 flex flex-col justify-between gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex-1">
            <label className="block text-[11px] uppercase tracking-wider text-white/50 mb-1">
              Active Model (switch anytime mid-conversation)
            </label>
            <select
              value={selectedModelId}
              onChange={(e) => setSelectedModelId(e.target.value)}
              disabled={loadingModels || isStreaming}
              className="w-full bg-[#141722] border border-white/15 rounded-lg px-3 py-2 text-xs sm:text-sm text-white focus:outline-none focus:border-indigo-400"
            >
              {loadingModels ? (
                <option value="">Loading OpenRouter models...</option>
              ) : models.length === 0 ? (
                <option value="">No models available</option>
              ) : (
                models.map((m) => (
                  <option key={m.id} value={m.id}>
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
              className="px-3 py-2 rounded-lg border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-xs text-white/80 transition cursor-pointer sm:self-end"
            >
              Refresh Models
            </button>
          )}
        </div>

        {selectedModel && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/60">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-400/25">
              {selectedModel.provider}
            </span>
            {selectedModel.contextLength > 0 && (
              <span>Context: {selectedModel.contextLength.toLocaleString()} tokens</span>
            )}
            {selectedModel.pricing && (
              <span>
                • Pricing: ${selectedModel.pricing.promptPer1kUsd}/1k prompt • $
                {selectedModel.pricing.completionPer1kUsd}/1k completion
              </span>
            )}
            <span>• 60 credits / request</span>
          </div>
        )}

        <div className="flex-1 space-y-4 overflow-y-auto max-h-[380px] pr-1">
          {messages.length === 0 && !streamingContent ? (
            <div className="h-56 flex flex-col items-center justify-center text-center text-white/50 gap-2">
              <Sparkles className="w-7 h-7 text-indigo-400/80" />
              <p className="text-sm font-medium text-white/75">Start a Fusion Chat</p>
              <p className="text-xs max-w-md">
                Ask anything and switch models at any point in the conversation without losing context.
              </p>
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
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-indigo-300" />
                    </div>
                  )}
                  <div
                    className={`max-w-[82%] rounded-xl px-4 py-3 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white/[0.04] border border-white/10 text-white/90'
                    }`}
                  >
                    {!isUser && msg.modelId && (
                      <div className="text-[11px] font-medium text-indigo-300 mb-1">
                        {msg.modelId}
                      </div>
                    )}
                    <div>{msg.content}</div>
                    {!isUser && msg.usage && (msg.usage.totalTokens > 0 || msg.usage.latencyMs > 0) && (
                      <div className="mt-2 pt-1.5 border-t border-white/10 text-[11px] text-white/45 flex flex-wrap gap-3">
                        {msg.usage.latencyMs > 0 && <span>{msg.usage.latencyMs} ms</span>}
                        {msg.usage.totalTokens > 0 && <span>{msg.usage.totalTokens} tokens</span>}
                      </div>
                    )}
                  </div>
                  {isUser && (
                    <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4 text-white/80" />
                    </div>
                  )}
                </div>
              )
            })
          )}

          {streamingContent && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4 text-indigo-300 animate-pulse" />
              </div>
              <div className="max-w-[82%] rounded-xl px-4 py-3 text-xs sm:text-sm bg-white/[0.04] border border-indigo-400/30 text-white/90 whitespace-pre-wrap leading-relaxed">
                <div className="text-[11px] font-medium text-indigo-300 mb-1">
                  {selectedModelId} • streaming...
                </div>
                {streamingContent}
                <span className="inline-block w-1.5 h-4 ml-0.5 align-middle bg-indigo-400 animate-pulse" />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {lastUsage && (
          <div className="text-xs text-emerald-300/90 bg-emerald-500/10 border border-emerald-400/25 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
            <span>
              Completed • {lastUsage.totalTokens || 0} tokens • {lastUsage.latencyMs || 0} ms
            </span>
            <span>Credits deducted: {lastUsage.creditsCharged ?? 60}</span>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg bg-rose-500/15 border border-rose-400/30 px-3.5 py-2.5 text-xs text-rose-200 flex items-center justify-between gap-3">
            <span>{errorMsg}</span>
            {lastPrompt && !isStreaming && (
              <button
                type="button"
                onClick={() => sendMessageText(lastPrompt)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-500/25 hover:bg-rose-500/35 text-rose-100 font-medium cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex items-end gap-2 pt-2 border-t border-white/10">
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
            placeholder="Type your message... (Enter to send, Shift+Enter for new line)"
            disabled={isStreaming}
            className="flex-1 bg-[#141722] border border-white/15 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-indigo-400 resize-none"
          />
          {isStreaming ? (
            <button
              type="button"
              onClick={stopStream}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs sm:text-sm font-medium text-white transition cursor-pointer"
            >
              <Square className="w-4 h-4" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={!input.trim() || !selectedModelId}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-xs sm:text-sm font-medium text-white transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
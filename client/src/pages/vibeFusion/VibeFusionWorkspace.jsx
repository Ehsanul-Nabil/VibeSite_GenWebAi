
import React, { useCallback, useEffect, useState } from 'react'
import { MessageSquare, Columns2, GitMerge, Sparkles } from 'lucide-react'
import FusionNavbar from '../../components/vibefusion/FusionNavbar'
import { fetchFusionModels } from './api/fusionApi'
import FusionChatView from '../../components/vibefusion/FusionChatView'
import FusionCompareView from '../../components/vibefusion/FusionCompareView'
import FusionConsensusView from '../../components/vibefusion/FusionConsensusView'

const MODES = [
  {
    id: 'chat',
    label: 'Fusion Chat',
    description: 'Multi-model conversations',
    icon: MessageSquare,
  },
  {
    id: 'compare',
    label: 'Fusion Compare',
    description: 'Compare AI responses',
    icon: Columns2,
  },
  {
    id: 'consensus',
    label: 'Fusion Consensus',
    description: 'Unified AI responses',
    icon: GitMerge,
  },
]

function VibeFusionWorkspace({ initialMode = 'chat' }) {
  const [activeMode, setActiveMode] = useState(initialMode)
  const [models, setModels] = useState([])
  const [loadingModels, setLoadingModels] = useState(true)
  const [modelsError, setModelsError] = useState('')

  useEffect(() => {
    setActiveMode(initialMode)
  }, [initialMode])

  const loadModels = useCallback(async (forceRefresh = false) => {
    setLoadingModels(true)
    setModelsError('')
    try {
      const data = await fetchFusionModels(forceRefresh)
      setModels(Array.isArray(data.models) ? data.models : [])
    } catch (err) {
      setModelsError(err?.message || 'Unable to load models from VibeFusion')
    } finally {
      setLoadingModels(false)
    }
  }, [])

  useEffect(() => {
    loadModels(false)
  }, [loadModels])

  return (
    <div className="min-h-screen bg-[#050713] text-white flex flex-col overflow-hidden">

      <FusionNavbar />

      <div className="h-[calc(100vh-4.5rem)] overflow-y-auto overflow-x-hidden">

        <main className="max-w-[1600px] mx-auto px-3 sm:px-5 lg:px-7 pt-5 pb-8 space-y-5">

          {/* Workspace Hero */}
          <section className="relative overflow-hidden rounded-2xl border border-indigo-400/25 bg-gradient-to-r from-[#101c49] via-[#17113f] to-[#0b1027] px-5 sm:px-7 py-6">

            {/* Background glow */}
            <div className="absolute -top-24 left-1/3 w-72 h-72 bg-indigo-600/20 blur-[100px] rounded-full pointer-events-none" />
            <div className="absolute -bottom-24 right-10 w-72 h-72 bg-purple-600/20 blur-[100px] rounded-full pointer-events-none" />

            <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">

              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/15 px-3 py-1 text-[11px] font-semibold text-purple-300">
                  <Sparkles size={13} />
                  VibeSite Studio AI Workspace
                </div>

                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mt-3">
                  VibeFusion
                </h1>

                <p className="text-sm text-indigo-100/60 mt-1">
                  One Workspace. Multiple AI Models. Unified Intelligence.
                </p>
              </div>

              <div className="hidden sm:flex items-center gap-3">
                <div className="h-12 w-12 rounded-xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-center">
                  <Sparkles className="w-6 h-6 text-indigo-300" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white/90">
                    AI Model Fusion
                  </p>
                  <p className="text-xs text-white/45">
                    Powered by multiple models
                  </p>
                </div>
              </div>

            </div>
          </section>

          {/* Mode Navigation */}
          <section className="rounded-xl border border-white/10 bg-[#0b1020]/90 p-1.5">

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">

              {MODES.map((mode) => {
                const Icon = mode.icon
                const isActive = activeMode === mode.id

                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setActiveMode(mode.id)}
                    className={`relative flex items-center justify-center sm:justify-start gap-3 px-4 py-3 rounded-lg text-left transition-all duration-200 ${
                      isActive
                        ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-950/40'
                        : 'text-white/55 hover:text-white hover:bg-white/[0.05]'
                    }`}
                  >
                    <Icon
                      size={19}
                      className={isActive ? 'text-white' : 'text-indigo-300'}
                    />

                    <div>
                      <div className="text-sm font-semibold">
                        {mode.label}
                      </div>
                      <div className={`text-[10px] mt-0.5 ${
                        isActive ? 'text-white/70' : 'text-white/35'
                      }`}>
                        {mode.description}
                      </div>
                    </div>

                    {isActive && (
                      <div className="absolute bottom-0 left-4 right-4 h-[2px] bg-white/40 rounded-full sm:hidden" />
                    )}
                  </button>
                )
              })}

            </div>
          </section>

          {/* Error Message */}
          {modelsError && (
            <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-4 py-3 text-xs text-amber-200">
              {modelsError}
            </div>
          )}

          {/* Main Workspace */}
          <section className="relative rounded-2xl border border-indigo-400/15 bg-[#090e1c] shadow-[0_10px_50px_rgba(0,0,0,0.25)] overflow-hidden min-h-[600px]">

            {/* Top accent */}
            <div className="h-[1px] bg-gradient-to-r from-transparent via-indigo-500/50 to-transparent" />

            <div className="p-3 sm:p-5 lg:p-6">

              {activeMode === 'chat' && (
                <FusionChatView
                  models={models}
                  loadingModels={loadingModels}
                  onRefreshModels={loadModels}
                />
              )}

              {activeMode === 'compare' && (
                <FusionCompareView
                  models={models}
                  loadingModels={loadingModels}
                />
              )}

              {activeMode === 'consensus' && (
                <FusionConsensusView
                  models={models}
                  loadingModels={loadingModels}
                />
              )}

            </div>
          </section>

        </main>
      </div>
    </div>
  )
}

export default VibeFusionWorkspace

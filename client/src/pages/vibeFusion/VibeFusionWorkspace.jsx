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
    description: 'Multi-model AI conversations',
    icon: MessageSquare,
  },
  {
    id: 'compare',
    label: 'Fusion Compare',
    description: 'Compare multiple AI responses',
    icon: Columns2,
  },
  {
    id: 'consensus',
    label: 'Fusion Consensus',
    description: 'Synthesize multiple AI responses',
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
    <div className="min-h-screen bg-[#040404] text-white flex flex-col">
      <FusionNavbar />

      <div className="h-[calc(100vh-4.5rem)] overflow-y-auto overflow-x-clip">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-24 space-y-6">
          <section className="rounded-2xl border border-indigo-400/25 bg-gradient-to-r from-indigo-600/20 via-violet-600/15 to-[#0c0d14] p-6 pt-7">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-xs font-semibold text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              <span>VibeSite Studio AI Workspace</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-3">
              VibeFusion
            </h1>
            <p className="text-sm text-white/65 mt-1">
              One Workspace. Multiple AI Models. Unified Intelligence.
            </p>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {MODES.map((mode) => {
              const Icon = mode.icon
              const isActive = activeMode === mode.id
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setActiveMode(mode.id)}
                  className={`flex items-center gap-3 p-4 rounded-xl border text-left transition cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600/20 border-indigo-400/50 text-white'
                      : 'bg-white/[0.02] border-white/10 text-white/70 hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-5 h-5 text-indigo-300 shrink-0" />
                  <div>
                    <div className="font-semibold text-sm">{mode.label}</div>
                    <div className="text-xs text-white/55">{mode.description}</div>
                  </div>
                </button>
              )
            })}
          </div>

          {modelsError && (
            <div className="rounded-xl bg-amber-500/15 border border-amber-400/30 px-4 py-3 text-xs text-amber-200">
              {modelsError}
            </div>
          )}

          <section className="rounded-2xl border border-white/10 bg-[#0a0b10] p-4 sm:p-6 min-h-[600px]">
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
          </section>
        </main>
      </div>
    </div>
  )
}

export default VibeFusionWorkspace
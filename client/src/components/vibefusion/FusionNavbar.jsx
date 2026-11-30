import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, ArrowUpRight } from 'lucide-react'

export default function FusionNavbar() {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-30 h-[4.5rem] w-full border-b border-white/10 bg-[#07080d]/95 backdrop-blur-md">
      <div className="max-w-7xl h-full mx-auto px-4 sm:px-6 flex items-center gap-3">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-400/30 text-indigo-300">
          <Sparkles className="w-4 h-4" />
        </div>

        <span className="text-base sm:text-lg font-bold tracking-tight text-white">
          Vibe <span className="text-sky-400">Fusion</span>
        </span>

        <span className="h-4 w-px bg-white/15" />

        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white/75 hover:text-white transition cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span>VibeSite Studio</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-white/55" />
        </button>
      </div>
    </header>
  )
}
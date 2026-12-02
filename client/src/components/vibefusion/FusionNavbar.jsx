import React from 'react'
import { useNavigate } from 'react-router-dom'
import { Sparkles, ArrowUpRight, GitMerge } from 'lucide-react'

export default function FusionNavbar() {
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-30 h-[4.5rem] w-full border-b border-white/[0.08] bg-[#08090f]/90 backdrop-blur-xl shadow-[0_12px_40px_-15px_rgba(0,0,0,0.85)]">
      {/* Subtle top prism hairline */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-violet-400/45 to-transparent" />

      <div className="mx-auto flex h-full max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-7">
        {/* Brand */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-violet-400/30 bg-gradient-to-br from-violet-500/20 via-indigo-500/10 to-transparent text-violet-300 shadow-[0_0_22px_-6px_rgba(139,92,246,0.55)]">
            <div className="pointer-events-none absolute inset-0 bg-violet-400/10 blur-md" />
            <Sparkles className="relative h-[18px] w-[18px]" />
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap text-base font-bold tracking-tight text-white sm:text-lg">
                Vibe{' '}
                <span className="bg-gradient-to-r from-violet-300 via-indigo-300 to-cyan-300 bg-clip-text text-transparent">
                  Fusion
                </span>
              </span>

              <span className="hidden md:inline-flex items-center rounded-full border border-violet-400/25 bg-violet-500/10 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-200">
                Studio
              </span>
            </div>

            <span className="hidden text-[9px] font-medium uppercase tracking-[0.2em] text-zinc-500 sm:block">
              Multi-model AI workspace
            </span>
          </div>
        </div>

        {/* Studio Navigation */}
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          className="group inline-flex items-center gap-2.5 rounded-xl border border-white/[0.09] bg-[#10121c]/90 px-3 py-2 text-xs font-medium text-zinc-200 transition-all duration-200 hover:border-violet-400/45 hover:bg-[#161828] hover:text-white hover:shadow-[0_0_22px_-6px_rgba(139,92,246,0.45)] cursor-pointer sm:px-4 sm:text-sm"
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-400/20 bg-violet-500/10 text-violet-300 transition-colors group-hover:border-violet-400/40 group-hover:bg-violet-500/20">
            <GitMerge className="h-3.5 w-3.5" />
          </span>

          <span className="whitespace-nowrap">VibeSite Studio</span>

          <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-violet-300" />
        </button>
      </div>
    </header>
  )
}
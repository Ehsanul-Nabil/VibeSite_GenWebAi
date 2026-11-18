import React from 'react';
import { Wand2, CheckCircle2 } from 'lucide-react';

export default function SidebarDebuggerTab({ errors = [], onAutoFix, isFixing }) {
  return (
    <div className="flex h-full flex-col bg-[#070b12] p-4 text-slate-200">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-rose-400">
          ● {errors.length} {errors.length === 1 ? 'Issue' : 'Issues'} Found
        </h2>
      </div>

      {errors.length === 0 ? (
        <div className="flex flex-col items-center justify-center flex-1 text-center p-6 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
          <CheckCircle2 className="h-10 w-10 text-emerald-400 mb-3" />
          <h3 className="text-sm font-medium text-emerald-300">All systems clean</h3>
          <p className="text-xs text-slate-400 mt-1">
            No compilation or runtime errors detected.
          </p>
        </div>
      ) : (
        <div className="space-y-3 overflow-y-auto flex-1 pr-1">
          {errors.map((error, index) => (
            <div
              key={error.id || index}
              className="rounded-xl border border-rose-500/30 bg-[#0d111a] p-3.5 shadow-inner"
            >
              <div className="flex items-center justify-between font-mono text-[11px]">
                <span className="text-rose-400 truncate">{error.file}</span>
                <span className="text-slate-500 tabular-nums">Line {error.line || 1}</span>
              </div>

              <p className="mt-2 text-xs text-slate-100 font-medium leading-relaxed break-words">
                {error.message}
              </p>

              {error.aiDiagnosis && (
                <p className="mt-2.5 rounded-lg bg-slate-900/90 p-2.5 text-[11px] text-slate-400 border border-slate-800">
                  <strong className="text-indigo-400">AI Diagnosis:</strong> {error.aiDiagnosis}
                </p>
              )}

              <button
                onClick={() => onAutoFix(error)}
                disabled={isFixing}
                className="mt-3 w-full flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>{isFixing ? 'Repairing File...' : 'Auto-Fix with AI'}</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {errors.length > 1 && (
        <div className="mt-4 border-t border-slate-800 pt-3">
          <button
            onClick={() => onAutoFix(errors[0])}
            disabled={isFixing}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-xs font-semibold text-white hover:bg-rose-500 transition-colors cursor-pointer disabled:opacity-60"
          >
            <Wand2 className="h-4 w-4" />
            <span>Fix Next Issue (Free)</span>
          </button>
        </div>
      )}
    </div>
  );
}
import React from 'react';
import { Play, Sparkles, Cpu, Layers } from 'lucide-react';

export default function ScreeningTrigger({
  selectedJob,
  resumeCount,
  onRunScreening,
  isScreening,
  provider,
  onOpenSettings
}) {
  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 shadow-xl border border-indigo-500/20 bg-gradient-to-r from-slate-900 via-[#0e162c] to-slate-900 flex flex-col md:flex-row items-center justify-between gap-4">
      
      {/* Left Info */}
      <div className="flex items-center gap-3 w-full md:w-auto">
        <div className="p-3 rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
          <Cpu className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-white">3. Semantic Screening Engine</h3>
            <span className="px-2 py-0.5 rounded bg-indigo-900/60 text-indigo-300 text-[11px] font-mono border border-indigo-700/50">
              Active: {provider?.toUpperCase() || 'BUILTIN'}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Ready to evaluate <span className="text-slate-200 font-semibold">{resumeCount} candidate(s)</span> against{' '}
            <span className="text-indigo-300 font-medium">{selectedJob?.title || 'Selected JD'}</span>.
          </p>
        </div>
      </div>

      {/* Action Button */}
      <div className="flex items-center gap-3 w-full md:w-auto justify-end">
        <button
          onClick={onRunScreening}
          disabled={isScreening || !selectedJob || resumeCount === 0}
          className="w-full md:w-auto flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-sm font-bold shadow-glow transition-all duration-200 hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          <Sparkles className={`w-4 h-4 ${isScreening ? 'animate-spin' : ''}`} />
          <span>{isScreening ? 'Computing LLM Match Scores...' : 'Run AI Semantic Screening'}</span>
        </button>
      </div>

    </div>
  );
}

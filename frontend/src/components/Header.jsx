import React from 'react';
import { Sparkles, FileText, Users, Sliders, Database, Settings as SettingsIcon, CheckCircle2 } from 'lucide-react';

export default function Header({ 
  stats, 
  onSeedData, 
  isSeeding, 
  onOpenSettings,
  activeProvider
}) {
  return (
    <header className="border-b border-slate-800 bg-[#0b1120]/90 backdrop-blur-md sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
        
        {/* Brand & Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 p-0.5 shadow-glow shrink-0">
            <div className="w-full h-full bg-[#0b1120] rounded-[10px] flex items-center justify-center">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h1 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">Smart Resume Screener</h1>
              <span className="px-1.5 py-0.5 text-[10px] sm:text-xs font-semibold rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                v1.0
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 hidden xs:block truncate">Semantic LLM Scoring • Explainable Shortlists</p>
          </div>
        </div>

        {/* Stats & Quick Actions */}
        <div className="flex items-center flex-wrap gap-2 w-full sm:w-auto justify-end">
          {/* Engine Status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 text-[11px] sm:text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0"></span>
            <span className="text-slate-400 hidden sm:inline">Engine:</span>
            <span className="font-semibold text-slate-200 uppercase">{activeProvider || 'GEMINI'}</span>
          </div>

          {/* Quick Metrics (tablet & desktop) */}
          {stats && (
            <div className="hidden md:flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-slate-900/60 border border-slate-800/80 text-xs text-slate-300">
              <div className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-indigo-400" />
                <span className="font-medium text-slate-100">{stats.total_resumes}</span>
              </div>
              <span className="text-slate-700">•</span>
              <div className="flex items-center gap-1">
                <FileText className="w-3.5 h-3.5 text-purple-400" />
                <span className="font-medium text-slate-100">{stats.total_jobs}</span>
              </div>
            </div>
          )}

          {/* Seed Sample Batch Button */}
          <button
            onClick={onSeedData}
            disabled={isSeeding}
            title="Load sample resumes for testing"
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-xs font-medium transition active:scale-95 disabled:opacity-50"
          >
            <Database className={`w-3.5 h-3.5 ${isSeeding ? 'animate-spin' : ''}`} />
            <span className="whitespace-nowrap">{isSeeding ? 'Loading...' : 'Demo Pool'}</span>
          </button>

          {/* Settings Button */}
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-medium transition"
          >
            <SettingsIcon className="w-3.5 h-3.5 text-slate-400" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>

      </div>
    </header>
  );
}

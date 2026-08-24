import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  AlertTriangle, 
  GraduationCap, 
  Briefcase, 
  FileText, 
  Sparkles,
  ShieldCheck,
  TrendingUp,
  User
} from 'lucide-react';

export default function CandidateDetailModal({
  candidate,
  onClose
}) {
  const [activeTab, setActiveTab] = useState('evaluation'); // 'evaluation', 'timeline', 'raw_text'

  if (!candidate) return null;

  const score = candidate.score;
  const isHighScore = score >= 8.0;
  const isMedScore = score >= 6.0 && score < 8.0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-sm animate-fadeIn">
      
      <div className="bg-[#0b1222] border border-slate-700/80 rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-300 font-bold shrink-0">
              {candidate.candidate_name?.charAt(0) || 'C'}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">{candidate.candidate_name}</h3>
                {candidate.is_shortlisted ? (
                  <span className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Shortlisted
                  </span>
                ) : (
                  <span className="px-1.5 sm:px-2 py-0.5 text-[10px] sm:text-xs font-semibold rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    Below Threshold
                  </span>
                )}
              </div>
              <p className="text-[11px] sm:text-xs text-slate-400 mt-0.5 truncate">
                {candidate.email || 'No email provided'} • {candidate.experience_years} Yrs Exp
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition shrink-0 ml-2"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Score & Tabs Bar */}
        <div className="px-4 sm:px-6 py-2.5 sm:py-3 bg-[#080d1a] border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2.5">
          
          {/* Fit Score Indicator */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className={`px-2.5 sm:px-3 py-1 rounded-lg font-mono font-bold text-xs sm:text-sm ${
              isHighScore ? 'score-badge-high' : isMedScore ? 'score-badge-med' : 'score-badge-low'
            }`}>
              {candidate.score.toFixed(1)} / 10.0
            </div>
            <span className="text-[11px] sm:text-xs text-slate-400">
              Fit: <strong className="text-slate-200 uppercase">{candidate.experience_fit || 'Meets'}</strong>
            </span>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-lg border border-slate-800 w-full sm:w-auto justify-center">
            <button
              onClick={() => setActiveTab('evaluation')}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium rounded-md transition ${
                activeTab === 'evaluation'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Fit Evaluation
            </button>
            <button
              onClick={() => setActiveTab('timeline')}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium rounded-md transition ${
                activeTab === 'timeline'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Roles & Edu
            </button>
            <button
              onClick={() => setActiveTab('raw_text')}
              className={`flex-1 sm:flex-initial px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs font-medium rounded-md transition ${
                activeTab === 'raw_text'
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Raw Text
            </button>
          </div>

        </div>

        {/* Body Content */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Tab 1: Evaluation Breakdown */}
          {activeTab === 'evaluation' && (
            <div className="space-y-4">
              
              {/* Executive Justification */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Recruiter Fit Justification</span>
                </div>
                <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-sans">
                  {candidate.justification}
                </p>
              </div>

              {/* Strengths and Growth Areas Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Strengths */}
                <div className="p-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-2.5">
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Key Strengths</span>
                  </div>
                  {candidate.strengths && candidate.strengths.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {candidate.strengths.map((str, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-emerald-400 font-bold">•</span>
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400">Solid baseline alignment in core competencies.</p>
                  )}
                </div>

                {/* Concerns / Gaps */}
                <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/20 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    <TrendingUp className="w-4 h-4" />
                    <span>Identified Gaps / Growth Areas</span>
                  </div>
                  {candidate.concerns && candidate.concerns.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-slate-300">
                      {candidate.concerns.map((con, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-amber-400 font-bold">•</span>
                          <span>{con}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-400">No critical disqualifying concerns identified.</p>
                  )}
                </div>

              </div>

              {/* Skills Deep Dive */}
              <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Competency Analysis
                </h4>

                <div>
                  <span className="text-xs text-slate-400 block mb-1.5 font-medium">Matched Required Skills:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.matched_skills?.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-emerald-950/50 text-emerald-300 border border-emerald-800/40 text-xs font-mono">
                        ✓ {sk}
                      </span>
                    ))}
                    {(!candidate.matched_skills || candidate.matched_skills.length === 0) && (
                      <span className="text-xs text-slate-500">None detected</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1.5 font-medium">Missing / Gap Skills:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.missing_skills?.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-amber-950/40 text-amber-300 border border-amber-800/30 text-xs font-mono">
                        ⚠ {sk}
                      </span>
                    ))}
                    {(!candidate.missing_skills || candidate.missing_skills.length === 0) && (
                      <span className="text-xs text-emerald-400">All target skills covered!</span>
                    )}
                  </div>
                </div>

                <div>
                  <span className="text-xs text-slate-400 block mb-1.5 font-medium">All Candidate Skills Extracted:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {candidate.candidate_skills?.map((sk, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-xs">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* Tab 2: Timeline (Roles & Education) */}
          {activeTab === 'timeline' && (
            <div className="space-y-5">
              {/* Past Roles */}
              <div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <Briefcase className="w-4 h-4 text-indigo-400" />
                  <span>Work History & Roles</span>
                </h4>
                {candidate.past_roles && candidate.past_roles.length > 0 ? (
                  <div className="space-y-3">
                    {candidate.past_roles.map((role, i) => (
                      <div key={i} className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                        <div className="flex justify-between items-center">
                          <h5 className="text-xs font-bold text-white">{role.title || 'Role Title'}</h5>
                          <span className="text-xs text-indigo-300 font-mono">{role.duration || 'Duration'}</span>
                        </div>
                        <p className="text-xs text-slate-400 font-medium">{role.company || 'Company'}</p>
                        {role.description && (
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{role.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Extracted {candidate.experience_years} years total experience from resume.</p>
                )}
              </div>

              {/* Education */}
              <div>
                <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-3">
                  <GraduationCap className="w-4 h-4 text-purple-400" />
                  <span>Education & Credentials</span>
                </h4>
                {candidate.education && candidate.education.length > 0 ? (
                  <div className="space-y-2.5">
                    {candidate.education.map((edu, i) => (
                      <div key={i} className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                        <h5 className="text-xs font-bold text-white">{edu.degree || 'Degree'}</h5>
                        <p className="text-xs text-slate-400">{edu.institution} {edu.year ? `(${edu.year})` : ''}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Education records parsed from resume.</p>
                )}
              </div>
            </div>
          )}

          {/* Tab 3: Raw Text */}
          {activeTab === 'raw_text' && (
            <div>
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span>Extracted Resume Plaintext</span>
              </h4>
              <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs font-mono text-slate-300 whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
                {candidate.raw_text || candidate.justification || 'Resume text available in candidate pool.'}
              </pre>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-900/90 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition"
          >
            Close Breakdown
          </button>
        </div>

      </div>

    </div>
  );
}

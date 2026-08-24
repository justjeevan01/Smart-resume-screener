import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { 
  Trophy, 
  Sliders, 
  Download, 
  CheckCircle2, 
  XCircle, 
  ChevronRight, 
  Award, 
  UserCheck, 
  AlertTriangle,
  FileSpreadsheet,
  FileCode,
  ExternalLink,
  Sparkles
} from 'lucide-react';

export default function ShortlistLeaderboard({
  shortlistData,
  threshold,
  onThresholdChange,
  onViewCandidateModal
}) {
  const [filterMode, setFilterMode] = useState('all'); // 'all', 'shortlisted_only', 'below_threshold'

  if (!shortlistData || !shortlistData.candidates || shortlistData.candidates.length === 0) {
    return (
      <div className="glass-panel rounded-2xl p-8 text-center border border-slate-800">
        <div className="h-14 w-14 mx-auto rounded-full bg-slate-800/80 flex items-center justify-center text-slate-500 mb-3">
          <Trophy className="w-7 h-7" />
        </div>
        <h3 className="text-base font-semibold text-slate-200">No Screening Results Yet</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto mt-1">
          Select a Job Description and click "Run AI Semantic Screening" or click "Load Sample Pool" above to generate ranked candidate shortlists.
        </p>
      </div>
    );
  }

  const { jd, candidates, total_screened } = shortlistData;

  // Reactively calculate shortlisted based on current threshold
  const evaluatedCandidates = candidates.map(cand => ({
    ...cand,
    is_shortlisted: cand.score >= threshold
  }));

  const shortlistedList = evaluatedCandidates.filter(c => c.is_shortlisted);
  const belowThresholdList = evaluatedCandidates.filter(c => !c.is_shortlisted);

  const displayedCandidates = filterMode === 'shortlisted_only' 
    ? shortlistedList 
    : filterMode === 'below_threshold' 
      ? belowThresholdList 
      : evaluatedCandidates;

  // Helper to sanitize filenames for OS compatibility
  const getCleanFileName = (ext) => {
    const jobTitle = jd?.title ? jd.title.replace(/[^a-zA-Z0-9_-]/g, '_') : 'Shortlist';
    const timestamp = new Date().toISOString().slice(0, 10);
    return `Candidate_Shortlist_${jobTitle}_${timestamp}.${ext}`;
  };

  // Export Native Excel Sheet (.xlsx) with explicit Blob
  const exportExcel = () => {
    try {
      const data = evaluatedCandidates.map((c, idx) => ({
        "Rank": idx + 1,
        "Candidate Name": c.candidate_name,
        "Email": c.email || "N/A",
        "Phone": c.phone || "N/A",
        "Fit Score (1-10)": c.score,
        "Status": c.is_shortlisted ? "SHORTLISTED" : "BELOW THRESHOLD",
        "Experience (Years)": c.experience_years,
        "Experience Fit": (c.experience_fit || "meets").toUpperCase(),
        "Matched Skills": (c.matched_skills || []).join(", "),
        "Missing Skills": (c.missing_skills || []).join(", "),
        "Key Strengths": (c.strengths || []).join(" | "),
        "Gaps / Concerns": (c.concerns || []).join(" | "),
        "AI Justification": c.justification
      }));

      const worksheet = XLSX.utils.json_to_sheet(data);
      
      // Auto-fit column widths
      const columnWidths = [
        { wch: 8 },  // Rank
        { wch: 24 }, // Candidate Name
        { wch: 28 }, // Email
        { wch: 18 }, // Phone
        { wch: 16 }, // Fit Score
        { wch: 18 }, // Status
        { wch: 18 }, // Experience
        { wch: 16 }, // Experience Fit
        { wch: 32 }, // Matched Skills
        { wch: 28 }, // Missing Skills
        { wch: 36 }, // Strengths
        { wch: 30 }, // Concerns
        { wch: 55 }, // AI Justification
      ];
      worksheet['!cols'] = columnWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Candidate Shortlist");
      
      // Generate XLSX array buffer and blob with explicit MIME
      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' 
      });

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getCleanFileName('xlsx');
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (err) {
      console.error("Failed to export Excel:", err);
    }
  };

  // Export JSON Functionality with explicit Blob
  const exportJSON = () => {
    try {
      const jsonStr = JSON.stringify(shortlistData, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = getCleanFileName('json');
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
      }, 100);
    } catch (err) {
      console.error("Failed to export JSON:", err);
    }
  };

  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 shadow-xl border border-slate-800 relative space-y-6">
      
      {/* Top Header & Export Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-white">4. Candidate Match Matrix & Shortlist</h2>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold">
                  {shortlistedList.length} of {total_screened} Qualified
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Ranked for: <span className="text-slate-200 font-medium">{jd.title}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={exportExcel}
            title="Download formatted Excel spreadsheet (.xlsx)"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition active:scale-95 shadow-glow-emerald"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Export Excel (.xlsx)</span>
          </button>
          <button
            onClick={exportJSON}
            title="Download JSON structure"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium transition active:scale-95"
          >
            <FileCode className="w-3.5 h-3.5 text-indigo-400" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Interactive Threshold Control Bar (FR6) */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-3.5 sm:gap-4">
        
        {/* Slider */}
        <div className="w-full md:w-1/2 space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="font-semibold text-slate-300 flex items-center gap-1.5">
              <Sliders className="w-3.5 h-3.5 text-indigo-400" />
              Shortlist Cutoff:
            </span>
            <span className="px-2 py-0.5 rounded bg-indigo-600/20 text-indigo-300 font-bold font-mono text-xs border border-indigo-500/30">
              Score ≥ {threshold.toFixed(1)} / 10
            </span>
          </div>
          <input
            type="range"
            min="1.0"
            max="10.0"
            step="0.1"
            value={threshold}
            onChange={(e) => onThresholdChange(parseFloat(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer h-2 bg-slate-800 rounded-lg appearance-none"
          />
          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>1.0 (Lenient)</span>
            <span>7.0 (Standard)</span>
            <span>10.0 (Strict)</span>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 bg-slate-950/70 p-1 rounded-lg border border-slate-800/80 w-full md:w-auto justify-center overflow-x-auto">
          <button
            onClick={() => setFilterMode('all')}
            className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs rounded-md font-medium transition whitespace-nowrap ${
              filterMode === 'all'
                ? 'bg-slate-800 text-white shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            All ({evaluatedCandidates.length})
          </button>
          <button
            onClick={() => setFilterMode('shortlisted_only')}
            className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs rounded-md font-medium transition whitespace-nowrap ${
              filterMode === 'shortlisted_only'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Shortlisted ({shortlistedList.length})
          </button>
          <button
            onClick={() => setFilterMode('below_threshold')}
            className={`px-2.5 sm:px-3 py-1 text-[11px] sm:text-xs rounded-md font-medium transition whitespace-nowrap ${
              filterMode === 'below_threshold'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Below Cutoff ({belowThresholdList.length})
          </button>
        </div>

      </div>

      {/* Candidate Ranking Cards List */}
      <div className="space-y-3.5">
        {displayedCandidates.map((cand, index) => {
          const rank = index + 1;
          const score = cand.score;
          const isHighScore = score >= 8.0;
          const isMedScore = score >= 6.0 && score < 8.0;

          return (
            <div
              key={cand.match_id || cand.resume_id}
              className={`p-4 sm:p-5 rounded-xl border transition-all duration-200 ${
                cand.is_shortlisted
                  ? 'bg-[#0a1122]/90 border-slate-800 hover:border-indigo-500/40 hover:bg-[#0d162c]'
                  : 'bg-slate-900/40 border-slate-800/60 opacity-80 hover:opacity-100'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                
                {/* Left: Rank, Name, Badges */}
                <div className="flex items-start gap-3.5">
                  {/* Rank Indicator */}
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                    rank === 1
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-glow'
                      : rank === 2
                        ? 'bg-slate-300/20 text-slate-200 border border-slate-400/30'
                        : rank === 3
                          ? 'bg-amber-700/20 text-amber-400 border border-amber-700/30'
                          : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}>
                    {rank === 1 ? '🥇 #1' : rank === 2 ? '🥈 #2' : rank === 3 ? '🥉 #3' : `#${rank}`}
                  </div>

                  {/* Name & Basic Info */}
                  <div>
                    <div className="flex items-center flex-wrap gap-2">
                      <h3 className="text-sm font-bold text-white tracking-tight">
                        {cand.candidate_name}
                      </h3>
                      
                      {/* Shortlist Pill */}
                      {cand.is_shortlisted ? (
                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Shortlisted
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-slate-800 text-slate-400 border border-slate-700 flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Below Threshold
                        </span>
                      )}

                      {cand.experience_years > 0 && (
                        <span className="text-xs text-slate-400 font-mono">
                          • {cand.experience_years} yrs exp
                        </span>
                      )}
                    </div>

                    {cand.email && (
                      <p className="text-xs text-slate-400 mt-0.5">{cand.email}</p>
                    )}

                    {/* AI Justification Snippet (FR4) */}
                    <div className="mt-2.5 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300 leading-relaxed font-sans">
                      <span className="text-indigo-400 font-semibold">AI Fit Justification: </span>
                      {cand.justification}
                    </div>

                    {/* Skills Matrix: Matched vs Missing */}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 items-center text-xs">
                      {/* Matched Skills */}
                      {cand.matched_skills && cand.matched_skills.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" /> Matched:
                          </span>
                          {cand.matched_skills.map((sk, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded bg-emerald-950/50 text-emerald-300 border border-emerald-800/40 text-[11px] font-mono"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Missing Skills */}
                      {cand.missing_skills && cand.missing_skills.length > 0 && (
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-slate-400 text-[11px] font-medium flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 text-amber-400" /> Gaps:
                          </span>
                          {cand.missing_skills.map((sk, i) => (
                            <span
                              key={i}
                              className="px-1.5 py-0.5 rounded bg-amber-950/40 text-amber-300 border border-amber-800/30 text-[11px] font-mono"
                            >
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                  </div>
                </div>

                {/* Right: Score Gauge & Detail Button */}
                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-800/80">
                  
                  {/* Score Pill / Ring */}
                  <div className="text-left sm:text-center flex items-center sm:block gap-2">
                    <div className={`px-3 py-1 sm:py-1.5 rounded-xl font-bold font-mono text-sm sm:text-base flex items-center justify-center gap-1 ${
                      isHighScore
                        ? 'score-badge-high'
                        : isMedScore
                          ? 'score-badge-med'
                          : 'score-badge-low'
                    }`}>
                      <span>{cand.score.toFixed(1)}</span>
                      <span className="text-[10px] sm:text-xs opacity-70">/10</span>
                    </div>
                    <span className="text-[9px] sm:text-[10px] text-slate-400 block uppercase font-medium tracking-wider">
                      Match Fit
                    </span>
                  </div>

                  {/* Deep Breakdown Modal Trigger */}
                  <button
                    onClick={() => onViewCandidateModal(cand)}
                    className="flex items-center gap-1 px-3 py-2 rounded-xl bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-300 hover:text-indigo-200 border border-indigo-500/20 text-xs font-semibold transition active:scale-95"
                  >
                    <span>Breakdown</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                </div>

              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}

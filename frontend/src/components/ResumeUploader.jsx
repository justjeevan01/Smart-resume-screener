import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle2, AlertCircle, Trash2, Eye, User, Sparkles } from 'lucide-react';

export default function ResumeUploader({
  resumes,
  onUploadResumes,
  onClearResumes,
  onDeleteResume,
  isUploading,
  onViewCandidate
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      await onUploadResumes(files);
    }
  };

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      await onUploadResumes(files);
    }
    // reset
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 shadow-xl border border-slate-800 relative">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            <UploadCloud className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">2. Resume Ingestion Center</h2>
            <p className="text-xs text-slate-400">Upload your original PDF/TXT resumes for instant AI extraction</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-slate-800 text-xs font-semibold text-slate-300 border border-slate-700">
            {resumes.length} {resumes.length === 1 ? 'Candidate' : 'Candidates'}
          </span>
          {resumes.length > 0 && (
            <button
              onClick={onClearResumes}
              title="Clear candidate pool"
              className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-950/40 hover:bg-red-900/50 text-red-300 border border-red-800/40 text-xs font-medium transition"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear Pool</span>
            </button>
          )}
        </div>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div className="mt-4">
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all duration-200 ${
            isDragOver
              ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
              : 'border-slate-700/80 hover:border-indigo-500/50 bg-[#090f1d]/60 hover:bg-[#0c1427]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.txt,.md,.text"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-col items-center justify-center gap-2">
            <div className="h-12 w-12 rounded-full bg-indigo-500/10 flex items-center justify-center text-indigo-400">
              <UploadCloud className={`w-6 h-6 ${isUploading ? 'animate-bounce' : ''}`} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-200">
                {isUploading ? 'Parsing & Extracting Entities...' : 'Click to browse or drop resumes here'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Supports PDF, Plain Text (.txt), and Markdown (.md)
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Candidate Pool Chips / Summary */}
      {resumes.length > 0 && (
        <div className="mt-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
              Parsed Candidates ({resumes.length})
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-56 overflow-y-auto pr-1">
            {resumes.map((res) => (
              <div
                key={res.id}
                onClick={() => onViewCandidate && onViewCandidate(res)}
                className="p-3 rounded-lg bg-slate-900/80 hover:bg-slate-800/90 border border-slate-800/80 hover:border-indigo-500/40 transition cursor-pointer flex flex-col justify-between gap-2 text-left group relative"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-100 group-hover:text-indigo-300 transition truncate pr-6">
                      {res.candidate_name}
                    </h4>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 shrink-0">
                      {res.experience_years} yrs
                    </span>
                  </div>
                  {res.email && (
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{res.email}</p>
                  )}
                </div>

                {/* Skills Preview */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1 flex-1">
                    {res.skills?.slice(0, 3).map((sk, i) => (
                      <span
                        key={i}
                        className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 text-slate-300 border border-slate-700/50"
                      >
                        {sk}
                      </span>
                    ))}
                    {res.skills?.length > 3 && (
                      <span className="px-1.5 py-0.5 text-[10px] rounded bg-slate-800 text-slate-400">
                        +{res.skills.length - 3}
                      </span>
                    )}
                  </div>
                  
                  {onDeleteResume && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteResume(res.id);
                      }}
                      title="Remove candidate"
                      className="p-1 text-slate-500 hover:text-red-400 hover:bg-red-950/40 rounded transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}

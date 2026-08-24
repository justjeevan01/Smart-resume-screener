import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import JDStudio from './components/JDStudio';
import ResumeUploader from './components/ResumeUploader';
import ScreeningTrigger from './components/ScreeningTrigger';
import ShortlistLeaderboard from './components/ShortlistLeaderboard';
import CandidateDetailModal from './components/CandidateDetailModal';
import SettingsModal from './components/SettingsModal';
import { api } from './services/api';
import { AlertCircle, CheckCircle2, Loader2, Sparkles, Database } from 'lucide-react';

export default function App() {
  // State
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [shortlistData, setShortlistData] = useState(null);
  const [stats, setStats] = useState(null);
  
  // Controls & Settings
  const [threshold, setThreshold] = useState(7.0);
  const [llmProvider, setLlmProvider] = useState('gemini');
  const [apiKey, setApiKey] = useState('');
  
  // Loading & Modals
  const [isInitializing, setIsInitializing] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [isCreatingJob, setIsCreatingJob] = useState(false);
  const [isScreening, setIsScreening] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [selectedCandidateModal, setSelectedCandidateModal] = useState(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  
  // Toast Alert
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Initial Load
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    setIsInitializing(true);
    try {
      const [fetchedJobs, fetchedResumes, fetchedStats] = await Promise.all([
        api.getJobs().catch(() => []),
        api.getResumes().catch(() => []),
        api.getStats().catch(() => null)
      ]);

      setJobs(fetchedJobs);
      setResumes(fetchedResumes);
      setStats(fetchedStats);

      if (fetchedJobs.length > 0) {
        setSelectedJob(fetchedJobs[0]);
        const sData = await api.getShortlist(fetchedJobs[0].id, threshold).catch(() => null);
        if (sData && sData.candidates?.length > 0) {
          setShortlistData(sData);
        }
      }
    } catch (err) {
      showToast(err.message || 'Failed to initialize app', 'error');
    } finally {
      setIsInitializing(false);
    }
  };

  // Switch Job Description
  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    try {
      const sData = await api.getShortlist(job.id, threshold);
      setShortlistData(sData);
    } catch (err) {
      setShortlistData(null);
    }
  };

  // Create Job Description
  const handleCreateJob = async (jobData) => {
    setIsCreatingJob(true);
    try {
      const created = await api.createJob(jobData);
      const updatedJobs = [created, ...jobs];
      setJobs(updatedJobs);
      setSelectedJob(created);
      showToast(`Created role "${created.title}" successfully!`);
      // Update stats
      refreshStats();
    } catch (err) {
      showToast(err.message || 'Failed to create job', 'error');
    } finally {
      setIsCreatingJob(false);
    }
  };

  // Upload Resumes
  const handleUploadResumes = async (files) => {
    setIsUploading(true);
    try {
      const uploaded = await api.uploadResumes(files, llmProvider, apiKey);
      showToast(`Successfully extracted ${uploaded.length} candidate resume(s)!`);
      // Refresh resumes & stats
      const [allResumes, updatedStats] = await Promise.all([
        api.getResumes(),
        api.getStats()
      ]);
      setResumes(allResumes);
      setStats(updatedStats);
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  // Run Screening
  const handleRunScreening = async () => {
    if (!selectedJob) return;
    setIsScreening(true);
    try {
      const result = await api.runScreening(
        selectedJob.id,
        null, // all resumes
        llmProvider,
        apiKey,
        threshold
      );
      setShortlistData(result);
      showToast(`Screening complete! ${result.shortlisted_count} candidate(s) qualified.`);
      refreshStats();
    } catch (err) {
      showToast(err.message || 'Screening failed', 'error');
    } finally {
      setIsScreening(false);
    }
  };

  // Delete single resume
  const handleDeleteResume = async (resumeId) => {
    try {
      await api.deleteResume(resumeId);
      const updated = resumes.filter(r => r.id !== resumeId);
      setResumes(updated);
      showToast('Candidate removed.');
      refreshStats();
      if (selectedJob) {
        const sData = await api.getShortlist(selectedJob.id, threshold).catch(() => null);
        setShortlistData(sData);
      }
    } catch (err) {
      showToast(err.message || 'Failed to remove resume', 'error');
    }
  };

  // Clear all resumes
  const handleClearAllResumes = async () => {
    try {
      await api.clearAllResumes();
      setResumes([]);
      setShortlistData(null);
      showToast('Candidate pool cleared. Ready for your original resumes!');
      refreshStats();
    } catch (err) {
      showToast(err.message || 'Failed to clear resumes', 'error');
    }
  };

  // Seed Sample Data (1-Click Test)
  const handleSeedSampleData = async (showNotification = true) => {
    setIsSeeding(true);
    try {
      const res = await api.seedSampleData();
      const [fetchedJobs, fetchedResumes, fetchedStats] = await Promise.all([
        api.getJobs(),
        api.getResumes(),
        api.getStats()
      ]);
      setJobs(fetchedJobs);
      setResumes(fetchedResumes);
      setStats(fetchedStats);
      
      const defaultJob = fetchedJobs.find(j => j.id === res.default_jd_id) || fetchedJobs[0];
      setSelectedJob(defaultJob);
      
      if (defaultJob) {
        const sData = await api.getShortlist(defaultJob.id, threshold);
        setShortlistData(sData);
      }

      if (showNotification) {
        showToast("Loaded 5 realistic candidates & Senior Full-Stack role with instant evaluations!");
      }
    } catch (err) {
      showToast(err.message || 'Failed to seed sample data', 'error');
    } finally {
      setIsSeeding(false);
    }
  };

  const refreshStats = async () => {
    const fetchedStats = await api.getStats().catch(() => null);
    if (fetchedStats) setStats(fetchedStats);
  };

  return (
    <div className="min-h-screen flex flex-col selection:bg-indigo-500 selection:text-white">
      
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-2xl border flex items-center gap-2.5 text-xs font-semibold animate-bounce ${
          toast.type === 'error'
            ? 'bg-red-950/90 border-red-500/50 text-red-200'
            : 'bg-emerald-950/90 border-emerald-500/50 text-emerald-200'
        }`}>
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 text-red-400" /> : <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Senior Recruiter Header */}
      <Header
        stats={stats}
        onSeedData={() => handleSeedSampleData(true)}
        isSeeding={isSeeding}
        onOpenSettings={() => setIsSettingsOpen(true)}
        activeProvider={llmProvider}
      />

      {/* Main Recruiter Workflow Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Intro Hero Badge */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-900 border border-indigo-500/20 shadow-xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-semibold uppercase tracking-wider">
                Explainable ATS Intelligence
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-2">
              Intelligent Resume Screening & Candidate Shortlisting
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Parse multi-format resumes, extract structured competencies, and evaluate semantic fit scores with detailed recruiter justifications.
            </p>
          </div>

          <div className="shrink-0">
            <button
              onClick={() => handleSeedSampleData(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/40 text-xs font-bold transition shadow-glow active:scale-95"
            >
              <Database className="w-4 h-4 text-indigo-400" />
              <span>Reset & Load Demo Pool</span>
            </button>
          </div>
        </div>

        {/* Workflow Grid: Step 1 (JD Studio) & Step 2 (Resume Ingestion) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Step 1: Job Description Studio */}
          <JDStudio
            jobs={jobs}
            selectedJob={selectedJob}
            onSelectJob={handleSelectJob}
            onCreateJob={handleCreateJob}
            isCreating={isCreatingJob}
          />

          {/* Step 2: Resume Ingestion Center */}
          <ResumeUploader
            resumes={resumes}
            onUploadResumes={handleUploadResumes}
            onClearResumes={handleClearAllResumes}
            onDeleteResume={handleDeleteResume}
            isUploading={isUploading}
            onViewCandidate={(cand) => setSelectedCandidateModal({
              ...cand,
              score: cand.score || 7.0,
              justification: cand.summary || "Candidate in pool.",
              is_shortlisted: (cand.score || 7.0) >= threshold,
              candidate_skills: cand.skills || []
            })}
          />

        </div>

        {/* Step 3: Screening Trigger Engine Action */}
        <ScreeningTrigger
          selectedJob={selectedJob}
          resumeCount={resumes.length}
          onRunScreening={handleRunScreening}
          isScreening={isScreening}
          provider={llmProvider}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />

        {/* Step 4: Shortlist Matrix Leaderboard */}
        <ShortlistLeaderboard
          shortlistData={shortlistData}
          threshold={threshold}
          onThresholdChange={(newThresh) => setThreshold(newThresh)}
          onViewCandidateModal={(cand) => setSelectedCandidateModal(cand)}
        />

      </main>

      {/* Deep-Dive Candidate Detail Modal */}
      {selectedCandidateModal && (
        <CandidateDetailModal
          candidate={selectedCandidateModal}
          onClose={() => setSelectedCandidateModal(null)}
        />
      )}

      {/* Settings / API Key Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        currentProvider={llmProvider}
        onUpdateProvider={(prov) => setLlmProvider(prov)}
        currentApiKey={apiKey}
        onUpdateApiKey={(k) => setApiKey(k)}
      />

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#080d19] py-6 text-center text-xs text-slate-500">
        <p>Smart Resume Screener • Advanced Semantic LLM Pipeline • Production Ready</p>
      </footer>

    </div>
  );
}

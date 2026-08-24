import React, { useState, useEffect } from 'react';
import { Briefcase, Plus, Sparkles, X, ChevronDown, Check, FileText } from 'lucide-react';

const PRESET_TEMPLATES = [
  {
    title: "Senior Full-Stack Engineer (React & Python)",
    department: "Engineering",
    min_experience: 5.0,
    required_skills: ["React.js", "Python", "FastAPI", "PostgreSQL", "Docker", "AWS", "TypeScript", "REST API"],
    raw_text: `Senior Full-Stack Engineer (React & Python)
Department: Engineering | Location: Remote / Hybrid | Experience: 5+ Years

About the Role:
We are looking for a Senior Full-Stack Engineer to architect, build, and scale high-performance web applications. You will collaborate closely with product and design to deliver intuitive user interfaces while maintaining rock-solid backend services.

Key Requirements:
- 5+ years of professional software engineering experience.
- Strong proficiency in modern React.js, TypeScript, and state management.
- Expertise in backend Python (FastAPI, Flask, or Django) and relational databases (PostgreSQL).
- Hands-on experience with containerization (Docker) and Cloud infrastructure (AWS / GCP).
- Experience with CI/CD pipelines, automated testing, and RESTful API architecture.
- Bachelor's degree in Computer Science or equivalent practical experience.`
  },
  {
    title: "Lead Machine Learning Engineer",
    department: "AI Research",
    min_experience: 6.0,
    required_skills: ["Python", "PyTorch", "TensorFlow", "NLP", "Large Language Models", "Docker", "Kubernetes", "Apache Spark"],
    raw_text: `Lead Machine Learning Engineer
Department: AI & Data Science | Experience: 6+ Years

We are seeking a Lead ML Engineer to spearhead our AI modeling initiatives, fine-tuning LLMs, and deploying scalable inference pipelines.

Key Responsibilities & Skills:
- 6+ years experience in applied ML, NLP, and Deep Learning.
- Expertise in PyTorch, TensorFlow, Transformers, and LLM orchestration.
- Distributed data processing with Apache Spark and container orchestration via Kubernetes.
- M.S. or Ph.D. in Computer Science, Data Science, or related field.`
  },
  {
    title: "Cloud & DevOps Infrastructure Architect",
    department: "Platform Engineering",
    min_experience: 7.0,
    required_skills: ["AWS", "Docker", "Kubernetes", "Terraform", "CI/CD", "Linux", "Python", "Prometheus"],
    raw_text: `Cloud & DevOps Infrastructure Architect
Department: Platform & Cloud | Experience: 7+ Years

Lead our infrastructure modernization, scaling multi-region Kubernetes clusters on AWS, enforcing infrastructure-as-code with Terraform, and automating zero-downtime CI/CD deployment pipelines.`
  }
];

export default function JDStudio({
  jobs,
  selectedJob,
  onSelectJob,
  onCreateJob,
  isCreating
}) {
  const [isNewMode, setIsNewMode] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [minExperience, setMinExperience] = useState(5);
  const [rawText, setRawText] = useState('');
  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');

  // Handle template selection
  const applyPreset = (preset) => {
    setIsNewMode(true);
    setTitle(preset.title);
    setDepartment(preset.department);
    setMinExperience(preset.min_experience);
    setRawText(preset.raw_text);
    setSkills(preset.required_skills);
  };

  const handleAddSkill = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && skillInput.trim()) {
      e.preventDefault();
      const val = skillInput.trim().replace(/,$/, '');
      if (val && !skills.includes(val)) {
        setSkills([...skills, val]);
      }
      setSkillInput('');
    }
  };

  const removeSkill = (skillToRemove) => {
    setSkills(skills.filter(s => s !== skillToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !rawText.trim()) return;

    await onCreateJob({
      title: title.trim(),
      department: department.trim(),
      min_experience: parseFloat(minExperience),
      required_skills: skills,
      raw_text: rawText.trim()
    });
    setIsNewMode(false);
  };

  return (
    <div className="glass-panel rounded-2xl p-5 sm:p-6 shadow-xl border border-slate-800 relative overflow-hidden">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-slate-800/80">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-400">
            <Briefcase className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">1. Job Description Studio</h2>
            <p className="text-xs text-slate-400">Select an existing JD, pick a template, or craft a new role</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isNewMode ? (
            <button
              onClick={() => {
                setIsNewMode(true);
                setTitle('');
                setRawText('');
                setSkills([]);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-glow transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create New JD</span>
            </button>
          ) : (
            <button
              onClick={() => setIsNewMode(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Preset Quick Badges */}
      <div className="pt-4 pb-2">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-xs font-medium text-slate-300">Quick Industry Templates:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_TEMPLATES.map((tmpl, idx) => (
            <button
              key={idx}
              onClick={() => applyPreset(tmpl)}
              className="text-xs px-2.5 py-1 rounded-md bg-slate-800/70 hover:bg-indigo-950/40 text-slate-300 hover:text-indigo-200 border border-slate-700/60 hover:border-indigo-500/40 transition"
            >
              {tmpl.title.split('(')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* Main Body: Mode View vs Mode Edit */}
      {!isNewMode ? (
        <div className="mt-4 space-y-4">
          {/* JD Dropdown Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-400 mb-1.5">
              Active Job Description for Screening
            </label>
            <div className="relative">
              <select
                value={selectedJob?.id || ''}
                onChange={(e) => {
                  const job = jobs.find(j => j.id === e.target.value);
                  if (job) onSelectJob(job);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 appearance-none font-medium"
              >
                {jobs.map(job => (
                  <option key={job.id} value={job.id}>
                    {job.title} ({job.department || 'General'}) — Min {job.min_experience} yrs
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-slate-400">
                <ChevronDown className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Active Job Preview Card */}
          {selectedJob && (
            <div className="p-4 rounded-xl bg-[#090f1d] border border-slate-800/80 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-100">{selectedJob.title}</h3>
                  <div className="flex items-center gap-2 mt-1 text-xs text-slate-400">
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                      Dept: {selectedJob.department || 'Engineering'}
                    </span>
                    <span>•</span>
                    <span className="text-indigo-300 font-medium">
                      Min Exp: {selectedJob.min_experience} Years
                    </span>
                  </div>
                </div>
              </div>

              {/* Skills Chips */}
              <div>
                <span className="text-xs text-slate-400 block mb-1.5">Required Competencies:</span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedJob.required_skills?.map((skill, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded-md bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 text-xs font-medium"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Raw JD excerpt */}
              <div className="pt-2 border-t border-slate-800/60">
                <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed whitespace-pre-line font-mono bg-slate-950/40 p-2.5 rounded-lg border border-slate-800/40">
                  {selectedJob.raw_text}
                </p>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Create New JD Form */
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-300 mb-1">Job Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Senior Full-Stack Engineer"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Engineering"
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs font-medium text-slate-300">
                Minimum Target Experience: <span className="text-indigo-400 font-bold">{minExperience} Years</span>
              </label>
            </div>
            <input
              type="range"
              min="0"
              max="15"
              step="0.5"
              value={minExperience}
              onChange={(e) => setMinExperience(e.target.value)}
              className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-800 rounded-lg appearance-none"
            />
          </div>

          {/* Required Skills input */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Required Skills (Type and press Enter or Comma)
            </label>
            <div className="p-2 rounded-lg bg-slate-900 border border-slate-700 flex flex-wrap gap-1.5 items-center">
              {skills.map((skill, idx) => (
                <span
                  key={idx}
                  className="px-2 py-1 rounded bg-indigo-600/20 text-indigo-300 text-xs flex items-center gap-1 border border-indigo-500/30"
                >
                  {skill}
                  <button type="button" onClick={() => removeSkill(skill)}>
                    <X className="w-3 h-3 hover:text-red-400" />
                  </button>
                </span>
              ))}
              <input
                type="text"
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleAddSkill}
                placeholder={skills.length === 0 ? "e.g. React.js, Python, PostgreSQL, AWS..." : "Add more..."}
                className="bg-transparent text-xs text-white focus:outline-none flex-1 min-w-[120px] px-1"
              />
            </div>
          </div>

          {/* Full JD text */}
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Full Job Description / Requirements *
            </label>
            <textarea
              required
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste job description, requirements, responsibilities, and qualifications..."
              className="w-full p-3 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsNewMode(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-glow transition disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Saving...' : 'Save Job Description'}</span>
            </button>
          </div>
        </form>
      )}

    </div>
  );
}

const API_BASE = '/api';

export const api = {
  // Resumes
  async uploadResumes(files, provider = null, apiKey = null) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    if (provider) formData.append('llm_provider', provider);
    if (apiKey) formData.append('api_key', apiKey);

    const res = await fetch(`${API_BASE}/resumes/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to upload resumes' }));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },

  async getResumes() {
    const res = await fetch(`${API_BASE}/resumes`);
    if (!res.ok) throw new Error('Failed to fetch resumes');
    return res.json();
  },

  async deleteResume(id) {
    const res = await fetch(`${API_BASE}/resumes/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to delete resume');
    return res.json();
  },

  async clearAllResumes() {
    const res = await fetch(`${API_BASE}/resumes`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Failed to clear resumes');
    return res.json();
  },

  // Job Descriptions
  async getJobs() {
    const res = await fetch(`${API_BASE}/jobs`);
    if (!res.ok) throw new Error('Failed to fetch jobs');
    return res.json();
  },

  async createJob(jobData) {
    const res = await fetch(`${API_BASE}/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jobData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to create job' }));
      throw new Error(err.detail || 'Creation failed');
    }
    return res.json();
  },

  // Screening & Shortlist
  async runScreening(jdId, resumeIds = null, provider = null, apiKey = null, threshold = 7.0) {
    const res = await fetch(`${API_BASE}/screen?threshold=${threshold}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jd_id: jdId,
        resume_ids: resumeIds,
        llm_provider: provider,
        api_key: apiKey
      }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Failed to run screening' }));
      throw new Error(err.detail || 'Screening failed');
    }
    return res.json();
  },

  async getShortlist(jdId, threshold = 7.0) {
    const res = await fetch(`${API_BASE}/shortlist/${jdId}?threshold=${threshold}`);
    if (!res.ok) throw new Error('Failed to fetch shortlist');
    return res.json();
  },

  // Seed sample data
  async seedSampleData() {
    const res = await fetch(`${API_BASE}/seed-sample-data`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to seed sample data');
    return res.json();
  },

  // Stats
  async getStats() {
    const res = await fetch(`${API_BASE}/stats`);
    if (!res.ok) throw new Error('Failed to fetch stats');
    return res.json();
  },

  // Test LLM Connection
  async testLLMConnection(provider, apiKey) {
    const res = await fetch(`${API_BASE}/config/test-llm`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider, api_key: apiKey }),
    });
    return res.json();
  }
};

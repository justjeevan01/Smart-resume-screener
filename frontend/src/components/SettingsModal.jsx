import React, { useState } from 'react';
import { X, Key, CheckCircle, AlertCircle, Cpu, Zap, Lock } from 'lucide-react';
import { api } from '../services/api';

export default function SettingsModal({
  isOpen,
  onClose,
  currentProvider,
  onUpdateProvider,
  currentApiKey,
  onUpdateApiKey
}) {
  const [provider, setProvider] = useState(currentProvider || 'builtin');
  const [apiKey, setApiKey] = useState(currentApiKey || '');
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  if (!isOpen) return null;

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestResult(null);
    try {
      const res = await api.testLLMConnection(provider, apiKey);
      setTestResult(res);
    } catch (err) {
      setTestResult({
        success: false,
        message: err.message || 'Connection test failed'
      });
    } finally {
      setIsTesting(false);
    }
  };

  const handleSave = () => {
    onUpdateProvider(provider);
    onUpdateApiKey(apiKey);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
      
      <div className="bg-[#0b1222] border border-slate-700/80 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">LLM & Engine Settings</h3>
              <p className="text-xs text-slate-400">Configure AI models for semantic scoring and extraction</p>
            </div>
          </div>

          <button onClick={onClose} className="text-slate-400 hover:text-white transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          
          {/* Provider Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-2">
              Active LLM Provider
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                { id: 'builtin', name: 'Built-in Engine', desc: 'Zero-config high-precision' },
                { id: 'gemini', name: 'Google Gemini', desc: 'gemini-3.6-flash' },
                { id: 'openai', name: 'OpenAI', desc: 'gpt-4o-mini' }
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setProvider(item.id);
                    setTestResult(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition ${
                    provider === item.id
                      ? 'bg-indigo-600/20 border-indigo-500 text-white shadow-glow'
                      : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <p className="text-xs font-bold">{item.name}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{item.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* API Key Input if external */}
          {provider !== 'builtin' && (
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5 flex items-center justify-between">
                <span>{provider.toUpperCase()} API Key</span>
                <span className="text-[10px] text-slate-400 flex items-center gap-1 font-normal">
                  <Lock className="w-3 h-3" /> Stored locally in session
                </span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={`Enter your ${provider} api key...`}
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <Key className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
              </div>
            </div>
          )}

          {/* Test Connection Button */}
          <div className="pt-1">
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting || (provider !== 'builtin' && !apiKey)}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : 'text-amber-400'}`} />
              <span>{isTesting ? 'Testing Connectivity...' : 'Verify Connection'}</span>
            </button>
          </div>

          {/* Test Result Alert */}
          {testResult && (
            <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${
              testResult.success
                ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                : 'bg-red-950/40 border-red-500/40 text-red-300'
            }`}>
              {testResult.success ? (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-semibold">{testResult.message}</p>
                {testResult.model_name && (
                  <p className="text-[11px] opacity-80 mt-0.5 font-mono">Model: {testResult.model_name}</p>
                )}
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-slate-900/90 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-glow transition"
          >
            Apply & Save
          </button>
        </div>

      </div>

    </div>
  );
}

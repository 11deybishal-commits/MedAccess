import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { KeyRound, CheckCircle2, X, Sparkles, ShieldCheck } from 'lucide-react';
import { aiService } from '../services/api';

const GeminiKeyModal = ({ isOpen, onClose, onSaved }) => {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('gemini_api_key') || '');
  const [serverConfigured, setServerConfigured] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      aiService
        .getStatus()
        .then((res) => {
          setServerConfigured(Boolean(res.data?.data?.gemini_configured));
        })
        .catch(() => setServerConfigured(false));
    }
  }, [isOpen]);

  const handleSave = async (e) => {
    e.preventDefault();
    const trimmed = apiKey.trim();
    if (trimmed) {
      localStorage.setItem('gemini_api_key', trimmed);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
    setTesting(true);
    setStatusMsg('');
    try {
      const res = await aiService.getMedicalInfo({
        organ: 'Cardiology',
        nerve: 'Vagus Nerve (CN X)',
        question: 'Confirm clinical readiness in one sentence.',
      });
      setStatusMsg(`Connected: ${res.data?.data?.source || 'Gemini Clinical AI Ready'}`);
      onSaved?.();
      setTimeout(() => {
        onClose();
      }, 900);
    } catch {
      setStatusMsg('Key saved locally. Start ai-service on port 8000 to query live.');
      onSaved?.();
    } finally {
      setTesting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-2xl border border-slate-200/80"
          >
            <div className="flex items-start justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#0066FF]/10 text-[#0066FF] flex items-center justify-center">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold font-headline text-slate-900">
                    Gemini Clinical AI Key
                  </h3>
                  <p className="text-xs text-slate-500">
                    Powers live nerve, organ &amp; report insights
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mb-5 rounded-2xl bg-[#F4F5F7] p-4 flex items-center gap-3">
              {serverConfigured || apiKey ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              ) : (
                <Sparkles className="w-5 h-5 text-[#0066FF] shrink-0" />
              )}
              <div className="text-xs text-slate-700 leading-relaxed">
                {serverConfigured
                  ? 'Server environment GEMINI_API_KEY is active. You may optionally override it below.'
                  : 'Paste your Gemini API key below or add GEMINI_API_KEY in ai-service/.env.'}
              </div>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Google Gemini API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="AIzaSy..."
                  className="w-full rounded-2xl border border-slate-200 bg-[#F7F8FA] px-4 py-3 text-sm text-slate-900 focus:border-[#0066FF] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                />
              </div>

              {statusMsg && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                  {statusMsg}
                </div>
              )}

              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="w-4 h-4 text-[#0066FF] shrink-0" />
                <span>Sent only in request headers to your local AI service.</span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('gemini_api_key');
                    setApiKey('');
                    onSaved?.();
                    onClose();
                  }}
                  className="px-4 py-3 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={testing}
                  className="flex-1 py-3 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold shadow-lg shadow-[#0066FF]/20 transition-all disabled:opacity-60"
                >
                  {testing ? 'Verifying...' : 'Save & Activate'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default GeminiKeyModal;

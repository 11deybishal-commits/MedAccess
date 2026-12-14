import React, { useState, useContext } from 'react';
import { motion } from 'framer-motion';
import { UploadCloud, FileText, AlertCircle, CheckCircle2, Cpu, Volume2, Lock, Activity } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { ClinicalStateContext } from '../context/ClinicalStateContext';
import { useNavigate } from 'react-router-dom';
import { aiService } from '../services/api';

const ReportAnalyzer = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const { updateVitals } = useContext(ClinicalStateContext);
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const handleFileChange = (e) => {
    setFile(e.target.files[0]);
    setError(null);
    setAnalysis(null);
  };

  const handleUpload = async () => {
    if (!file) return;
    if (!isAuthenticated) {
      setError('You must be signed in to analyze medical reports.');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    setLoading(true);
    setError(null);

    try {
      const response = await aiService.analyzeReportFile(formData);
      const data = response.data.data;
      setAnalysis(data);
      // Auto-sync any extracted vitals from prescription/report into BioSync ML State
      const ev = data?.extracted_vitals;
      if (ev && typeof ev === 'object') {
        const patch = {};
        for (const k of ['heart_rate', 'systolic_bp', 'diastolic_bp', 'spo2', 'glucose', 'weight_kg', 'height_cm', 'temperature']) {
          if (typeof ev[k] === 'number' && Number.isFinite(ev[k])) {
            patch[k] = ev[k];
          }
        }
        if (Object.keys(patch).length > 0) {
          updateVitals(patch);
        }
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to process prescription/report. Verify Gemini API key is configured.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handlePlayExplanation = () => {
    if (!analysis?.analysis) return;
    if (!isSpeaking) {
      const utterance = new SpeechSynthesisUtterance(analysis.analysis);
      utterance.rate = 0.95;
      utterance.onend = () => setIsSpeaking(false);
      setIsSpeaking(true);
      window.speechSynthesis.speak(utterance);
    } else {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-extrabold font-headline text-[#111315]">
          Medical Report OCR &amp; AI Analysis
        </h3>
        <p className="text-xs text-[#5A6270] mt-1">
          Upload lab panels, imaging summaries, or prescriptions (PDF/JPG/PNG) for Gemini structured interpretation.
        </p>

        <div className="relative mt-4">
          <input
            type="file"
            onChange={handleFileChange}
            accept=".pdf,image/*"
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
          />
          <div
            className={`p-9 border-2 border-dashed rounded-[24px] transition-all flex flex-col items-center justify-center gap-3 ${
              file ? 'bg-[#DCE8FF]/40 border-[#0066FF]' : 'bg-[#F4F5F7] border-slate-300 hover:border-[#0066FF]'
            }`}
          >
            <div
              className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                file ? 'bg-[#0066FF] text-white' : 'bg-white text-slate-500 border border-slate-200'
              }`}
            >
              <UploadCloud className="w-6 h-6" />
            </div>
            <div className="text-center">
              <div className="text-sm font-bold text-[#111315]">
                {file ? file.name : 'Select or Drop Clinical Report'}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">JPG, PNG, or PDF up to 10MB</div>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-2 text-xs font-semibold text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="p-6 rounded-[24px] bg-[#F4F5F7] border border-slate-200/70 text-center space-y-3">
          <Lock className="w-7 h-7 text-[#0066FF] mx-auto" />
          <div className="text-sm font-bold text-[#111315]">Login Required</div>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-2.5 rounded-full bg-[#111315] text-white text-xs font-semibold"
          >
            Sign In
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleUpload}
          disabled={loading || !file}
          className="w-full py-3.5 rounded-full bg-[#111315] hover:bg-[#0066FF] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
        >
          <Cpu className="w-4 h-4" />
          <span>{loading ? 'Extracting & Analyzing...' : 'Analyze Medical Report'}</span>
        </button>
      )}

      {analysis && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[24px] border border-slate-200 overflow-hidden bg-white">
          <div className="bg-[#0A0B0D] text-white p-5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <FileText className="w-4 h-4 text-[#0066FF]" />
              <span className="text-sm font-bold font-headline">Structured Analysis Report</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePlayExplanation}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-[#0066FF] flex items-center justify-center"
                title="Read aloud"
              >
                <Volume2 className="w-4 h-4" />
              </button>
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Complete
              </span>
            </div>
          </div>
          <div className="p-6 space-y-4">
            <div className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
              {analysis.analysis || analysis.error}
            </div>
            {analysis.raw_text_extracted && (
              <div className="rounded-xl bg-[#F4F5F7] p-3 text-[11px] text-slate-500">
                Extracted OCR Snippet: {analysis.raw_text_extracted}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
};

export default ReportAnalyzer;

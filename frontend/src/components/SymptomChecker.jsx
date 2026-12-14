import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  X,
  Search,
  Stethoscope,
  Lock,
  ArrowUpRight,
  Sparkles,
  AlertTriangle,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import { ClinicalStateContext } from '../context/ClinicalStateContext';
import { useNavigate } from 'react-router-dom';
import { aiService } from '../services/api';

const QUICK_SYMPTOMS = [
  'high_fever',
  'dry_cough',
  'shortness_of_breath',
  'chest_pain',
  'severe_headache',
  'tingling_in_hands_feet',
  'dizziness',
  'nausea',
  'fatigue',
  'joint_pain',
  'flank_pain',
  'heartburn',
];

const SymptomChecker = () => {
  const { isAuthenticated } = useContext(AuthContext);
  const { updateVitals, setLastDiagnosis } = useContext(ClinicalStateContext);
  const navigate = useNavigate();
  const [symptoms, setSymptoms] = useState([]);
  const [allSymptoms, setAllSymptoms] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    aiService
      .getSymptoms()
      .then((res) => setAllSymptoms(res.data?.data?.symptoms || []))
      .catch(() => {});
  }, []);

  const addSymptom = (symptom) => {
    const normalized = symptom.toLowerCase().trim().replace(/ /g, '_');
    if (normalized && !symptoms.includes(normalized)) {
      setSymptoms((prev) => [...prev, normalized]);
      setInputValue('');
    }
  };

  const removeSymptom = (symptom) => {
    setSymptoms((prev) => prev.filter((s) => s !== symptom));
  };

  const filteredAutocomplete = inputValue.trim()
    ? allSymptoms
        .filter(
          (s) =>
            s.includes(inputValue.trim().toLowerCase().replace(/ /g, '_')) &&
            !symptoms.includes(s)
        )
        .slice(0, 8)
    : [];

  const handleDiagnose = async () => {
    if (symptoms.length === 0) return;
    if (!isAuthenticated) {
      setError('Please sign in to save and run ML clinical diagnostics.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const response = await aiService.diagnose(symptoms);
      setResults(response.data.data);
      setLastDiagnosis?.(response.data.data);
      updateVitals?.({ active_symptoms: symptoms.length });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Unable to reach AI prediction service. Ensure backend (5000) and ai-service (8000) are running.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-extrabold font-headline text-[#111315]">
          Multi-Symptom Disease Prediction
        </h3>
        <p className="text-xs text-[#5A6270] mt-1">
          Enter clinical symptoms below to run our calibrated Random Forest + ExtraTrees + Logistic ensemble model.
        </p>

        {/* Search & Add Input */}
        <div className="mt-4 relative">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSymptom(inputValue);
                  }
                }}
                placeholder="Type symptom (e.g., tingling_in_hands_feet, chest_pain, high_fever)"
                className="w-full pl-11 pr-4 py-3 rounded-full bg-[#F4F5F7] border border-slate-200 text-sm focus:outline-none focus:border-[#0066FF] focus:bg-white"
              />
            </div>
            <button
              type="button"
              onClick={() => addSymptom(inputValue)}
              className="px-5 py-3 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          {filteredAutocomplete.length > 0 && (
            <div className="absolute left-0 right-20 mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-20 flex flex-wrap gap-1.5">
              {filteredAutocomplete.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => addSymptom(s)}
                  className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#0066FF] hover:text-white text-xs font-medium transition-colors"
                >
                  + {s.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Symptom Chips */}
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK_SYMPTOMS.filter((s) => !symptoms.includes(s)).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addSymptom(s)}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-[#DCE8FF] text-slate-700 hover:text-[#0F2958] text-xs font-semibold transition-colors"
            >
              + {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Symptoms */}
      {symptoms.length > 0 && (
        <div className="py-4 border-y border-slate-200/70">
          <div className="text-[11px] font-bold uppercase tracking-widest text-slate-400 mb-3">
            Active Symptoms ({symptoms.length})
          </div>
          <div className="flex flex-wrap gap-2">
            <AnimatePresence>
              {symptoms.map((s) => (
                <motion.span
                  key={s}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.9, opacity: 0 }}
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#111315] text-white text-xs font-semibold"
                >
                  <span>{s.replace(/_/g, ' ')}</span>
                  <button type="button" onClick={() => removeSymptom(s)} className="text-slate-400 hover:text-red-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.span>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isAuthenticated ? (
        <div className="p-6 rounded-[24px] bg-[#F4F5F7] border border-slate-200/70 text-center space-y-3">
          <Lock className="w-7 h-7 text-[#0066FF] mx-auto" />
          <div className="text-sm font-bold text-[#111315]">Sign In to Run Clinical Prediction</div>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Your symptom history and prediction results are stored securely under your patient account.
          </p>
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="px-6 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold"
          >
            Sign In Now
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={handleDiagnose}
          disabled={loading || symptoms.length === 0}
          className="w-full py-3.5 rounded-full bg-[#0066FF] hover:bg-[#0052CC] disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-[#0066FF]/20 transition-all"
        >
          <Stethoscope className="w-4 h-4" />
          <span>{loading ? 'Running Ensemble Prediction...' : 'Predict Possible Conditions'}</span>
        </button>
      )}

      {/* Prediction Results */}
      {results && (
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-5 pt-4 border-t border-slate-200/70">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-extrabold font-headline text-[#111315]">
              Differential Prediction Results
            </h3>
            {results.matched_symptoms?.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-500">
                Matched: {results.matched_symptoms.map((s) => s.replace(/_/g, ' ')).join(', ')}
              </span>
            )}
          </div>

          <div className="space-y-3">
            {results.predictions?.map((res, idx) => (
              <div
                key={res.disease}
                className={`rounded-[24px] p-5 border transition-all ${
                  idx === 0
                    ? 'bg-[#0A0B0D] text-white border-white/10 shadow-xl'
                    : 'bg-[#F4F5F7] text-[#111315] border-slate-200/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <div>
                    <h4 className="text-base font-extrabold font-headline">{res.disease}</h4>
                    <div className={`text-[11px] mt-0.5 ${idx === 0 ? 'text-slate-400' : 'text-slate-500'}`}>
                      {res.specialist} • Urgency: {res.urgency}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold tabular-nums ${
                      idx === 0 ? 'bg-[#0066FF] text-white' : 'bg-white text-[#111315]'
                    }`}
                  >
                    {res.probability}%
                  </span>
                </div>

                <div className={`w-full h-2 rounded-full overflow-hidden mb-3 ${idx === 0 ? 'bg-white/10' : 'bg-slate-200'}`}>
                  <div
                    className="h-full rounded-full bg-[#0066FF]"
                    style={{ width: `${Math.min(100, Math.max(4, res.probability))}%` }}
                  />
                </div>

                {res.summary && (
                  <p className={`text-xs leading-relaxed mb-3 ${idx === 0 ? 'text-slate-300' : 'text-slate-600'}`}>
                    {res.summary}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(res.structures || []).slice(0, 3).map((st) => (
                      <span
                        key={st}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                          idx === 0 ? 'bg-white/10 text-blue-200' : 'bg-white text-slate-700'
                        }`}
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                  {res.organ_system && (
                    <button
                      type="button"
                      onClick={() => navigate(`/interactive-anatomy?system=${res.organ_system}`)}
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        idx === 0 ? 'text-[#38BDF8]' : 'text-[#0066FF]'
                      } hover:underline`}
                    >
                      <span>Inspect in 3D</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {results.gemini_synthesis && (
            <div className="rounded-[24px] bg-[#DCE8FF]/45 border border-[#0066FF]/20 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0F2958] mb-2">
                <Sparkles className="w-4 h-4 text-[#0066FF]" />
                Gemini Clinical Triage Synthesis
              </div>
              <p className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                {results.gemini_synthesis}
              </p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
};

export default SymptomChecker;

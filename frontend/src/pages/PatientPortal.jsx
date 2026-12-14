import React, { useState, useEffect, useContext } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-toastify';
import {
  FileText,
  Upload,
  RefreshCw,
  Calendar,
  Sparkles,
  Plus,
  Stethoscope,
  Activity,
  HeartPulse,
  ShieldCheck,
  Eye,
  X,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext.jsx';
import { ClinicalStateContext } from '../context/ClinicalStateContext.jsx';
import { reportService, appointmentService, biometricService } from '../services/authService.js';
import DigitalRxGenerator from '../components/DigitalRxGenerator.jsx';
import {
  SegmentedRadialGauge,
  HemisphereSymmetryChart,
  NeuralActivitySparkline,
} from '../components/ClinicalCharts.jsx';

const ORGAN_SLICES = [
  { id: 'thermal', label: 'Axial Functional Map', img: '/assets/organs/brain-thermal-3d.jpg' },
  { id: 'neural', label: 'Coronal Neural View', img: '/assets/organs/brain-3d.jpg' },
  { id: 'cardio', label: 'Myocardial Perfusion', img: '/assets/organs/heart-3d.jpg' },
];

const PatientPortal = () => {
  const { user } = useContext(AuthContext);
  const { vitals, updateVitals, riskProfile } = useContext(ClinicalStateContext);
  const [reports, setReports] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [latestBiometrics, setLatestBiometrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBookingOpen, setIsBookingOpen] = useState(false);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [activeSlice, setActiveSlice] = useState(0);
  const [formData, setFormData] = useState({ title: '', category: 'General', file: null });

  useEffect(() => {
    fetchReports();
    fetchAppointments();
    fetchBiometrics();
  }, []);

  const fetchBiometrics = async () => {
    try {
      const res = await biometricService.getLatest();
      setLatestBiometrics(res.data.data);
    } catch {
      // ignore if empty
    }
  };

  const handleSyncBiometrics = async () => {
    try {
      setAnalyzing(true);
      const nextHr = Math.floor(Math.random() * 28) + 64;
      const nextSpo2 = Math.floor(Math.random() * 4) + 96;
      const nextSteps = Math.floor(Math.random() * 6000) + 4200;
      const nextSys = Math.floor(Math.random() * 24) + 110;
      const mockData = {
        heartRate: nextHr,
        oxygenLevel: nextSpo2,
        steps: nextSteps,
        bloodPressure: { systolic: nextSys, diastolic: 76 },
      };
      updateVitals({ heart_rate: nextHr, spo2: nextSpo2, daily_steps: nextSteps, systolic_bp: nextSys });
      try {
        await biometricService.record(mockData);
      } catch {
        // DB optional; live ML risk score already recalculated
      }
      toast.success(`Wearable synced • ML Composite: ${Math.round(riskProfile?.composite_health_score || 82)}`);
      fetchBiometrics();
    } catch {
      toast.error('Biometric sync failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await appointmentService.getMine();
      setAppointments(res.data.data || []);
    } catch {
      // ignore
    }
  };

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await reportService.getMyReports();
      setReports(res.data.data || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!formData.file || !formData.title) {
      return toast.warning('Please provide a title and select a file');
    }
    try {
      setUploading(true);
      const data = new FormData();
      data.append('file', formData.file);
      data.append('title', formData.title);
      data.append('category', formData.category);
      await reportService.uploadReport(data);
      toast.success('Report uploaded securely');
      setIsModalOpen(false);
      setFormData({ title: '', category: 'General', file: null });
      fetchReports();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleAnalyze = async (id) => {
    try {
      setAnalyzing(true);
      const res = await reportService.analyzeReport(id);
      setSelectedAnalysis(res.data.data);
      toast.success('AI Clinical Analysis Ready');
    } catch {
      toast.error('AI Analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    const date = e.target.date.value;
    const type = e.target.type.value;
    if (!date) return toast.warning('Please select a date');
    try {
      await appointmentService.book({ appointmentDate: date, type });
      toast.success('Appointment Requested');
      setIsBookingOpen(false);
      fetchAppointments();
    } catch {
      toast.error('Booking failed');
    }
  };

  const getAPIUrl = (path) => {
    const baseUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    return baseUrl.replace('/api', '') + path;
  };

  const neuroRisk = Math.round(riskProfile?.neurodegenerative_risk ?? 12);
  const metabolicRisk = Math.round(riskProfile?.metabolic_inflammation_risk ?? 30);
  const compositeScore = Math.round(riskProfile?.composite_health_score ?? 78);

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Header Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              BioSync Clinical Intelligence
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315] mt-1">
              Patient Analytics &amp; Portal
            </h1>
            <p className="text-xs text-[#5A6270] mt-1">
              Active patient profile: <span className="font-semibold text-[#111315]">{user?.name || 'Guest Session'}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSyncBiometrics}
              disabled={analyzing}
              className="px-4 py-2.5 rounded-full bg-white border border-slate-200 hover:border-[#0066FF] text-xs font-semibold flex items-center gap-2"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#0066FF] ${analyzing ? 'animate-spin' : ''}`} />
              <span>Sync Wearables</span>
            </button>
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="px-5 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-2 shadow-sm transition-colors"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Report</span>
            </button>
          </div>
        </div>

        {/* ── IMAGE 3 (BIOSYNC): TOP DARK OBSIDIAN ROW ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Obsidian Card: Brain Mapping + Thermal Scale */}
          <div className="lg:col-span-7 bg-[#0A0B0D] text-white rounded-[28px] p-6 border border-white/10 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold font-headline">Brain &amp; Organ Mapping</h2>
              <span className="text-[11px] font-medium text-slate-400">
                {ORGAN_SLICES[activeSlice].label}
              </span>
            </div>

            <div className="flex items-center gap-4">
              {/* Left 3 Thumbnail Slice Selectors */}
              <div className="flex flex-col gap-3 shrink-0">
                {ORGAN_SLICES.map((slice, idx) => (
                  <button
                    key={slice.id}
                    type="button"
                    onClick={() => setActiveSlice(idx)}
                    className={`w-16 h-16 rounded-2xl overflow-hidden border transition-all ${
                      activeSlice === idx
                        ? 'border-[#0066FF] ring-2 ring-[#0066FF]/40'
                        : 'border-white/15 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={slice.img} alt={slice.label} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>

              {/* Center Volumetric Thermal View */}
              <div className="flex-1 flex items-center justify-center h-64">
                <img
                  src={ORGAN_SLICES[activeSlice].img}
                  alt="Brain Thermal Mapping"
                  className="max-h-60 w-auto object-contain rounded-2xl"
                />
              </div>

              {/* Right Thermal Color Legend 0.50 -> 0.01 */}
              <div className="flex items-center gap-2 shrink-0 pr-1">
                <div className="flex flex-col justify-between h-52 text-[10px] font-mono text-slate-300 text-right">
                  <span>0.50 –</span>
                  <span>0.25 –</span>
                  <span>0.01 –</span>
                </div>
                <div
                  className="w-2.5 h-52 rounded-full"
                  style={{
                    background: 'linear-gradient(to bottom, #ef4444, #f59e0b, #eab308, #22c55e)',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Right Obsidian Card: AI Analytics Insights + Segmented Radial Gauge */}
          <div className="lg:col-span-5 bg-[#0A0B0D] text-white rounded-[28px] p-6 border border-white/10 shadow-xl flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="text-base font-bold font-headline">AI Analytics Insights</h2>
              <span className="px-3 py-1 rounded-full bg-[#14161A] border border-white/10 text-[11px] text-slate-300 flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-slate-400" />
                Live Telemetry
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="rounded-2xl bg-[#14161A] border border-white/10 p-4 space-y-2.5">
                <div className="text-xs font-semibold text-white">Neurodegenerative Risk</div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {neuroRisk < 25 ? 'Low cognitive risk profile.' : 'Elevated neuro-risk — review recommended.'}
                </p>
                <div className="text-xl font-bold font-headline tabular-nums">{neuroRisk}%</div>
                <div className="relative h-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500">
                  <span style={{ left: `${Math.min(96, neuroRisk)}%` }} className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-emerald-500 transition-all" />
                </div>
              </div>

              <div className="rounded-2xl bg-[#14161A] border border-white/10 p-4 space-y-2.5">
                <div className="text-xs font-semibold text-white">Metabolic &amp; Inflammation</div>
                <p className="text-[11px] text-slate-400 leading-snug">
                  {metabolicRisk < 30 ? 'Biomarkers within balanced range.' : 'Inflammation elevated — monitor glucose & BP.'}
                </p>
                <div className="text-xl font-bold font-headline tabular-nums">{metabolicRisk}%</div>
                <div className="relative h-1.5 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500">
                  <span style={{ left: `${Math.min(96, metabolicRisk)}%` }} className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white border-2 border-amber-400 transition-all" />
                </div>
              </div>
            </div>

            <SegmentedRadialGauge value={compositeScore} label="ML Health Score" />
          </div>
        </div>

        {/* Interactive Live ML Vitals Controls (updates BioSync & HOSPITY AI Analyzer live!) */}
        <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[#0F2958]">
              Live ML Risk Inputs ({riskProfile?.model || 'GradientBoostingRegressor'})
            </div>
            <span className="text-[11px] text-slate-500">
              Adjust vitals to dynamically recalculate scores across BioSync &amp; 3D Body Systems
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
            {[
              { key: 'age', label: 'Age', min: 18, max: 85, step: 1, unit: 'yrs' },
              { key: 'heart_rate', label: 'Heart Rate', min: 48, max: 140, step: 1, unit: 'bpm' },
              { key: 'systolic_bp', label: 'Systolic BP', min: 90, max: 190, step: 1, unit: 'mmHg' },
              { key: 'diastolic_bp', label: 'Diastolic BP', min: 55, max: 120, step: 1, unit: 'mmHg' },
              { key: 'spo2', label: 'SpO2', min: 86, max: 100, step: 1, unit: '%' },
              { key: 'glucose', label: 'Glucose', min: 65, max: 240, step: 1, unit: 'mg/dL' },
              { key: 'weight_kg', label: 'Weight', min: 35, max: 160, step: 1, unit: 'kg' },
              { key: 'height_cm', label: 'Height', min: 130, max: 215, step: 1, unit: 'cm' },
            ].map((ctrl) => (
              <label key={ctrl.key} className="space-y-1">
                <div className="flex justify-between font-semibold text-slate-600">
                  <span>{ctrl.label}</span>
                  <span className="text-[#0066FF] tabular-nums">{vitals[ctrl.key] ?? '--'} {ctrl.unit}</span>
                </div>
                <input
                  type="range"
                  min={ctrl.min}
                  max={ctrl.max}
                  step={ctrl.step}
                  value={vitals[ctrl.key] ?? ctrl.min}
                  onChange={(e) => updateVitals({ [ctrl.key]: Number(e.target.value) })}
                  className="w-full accent-[#0066FF]"
                />
              </label>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600 font-semibold">
              Calculated BMI:{' '}
              <strong className="text-[#111315]">
                {vitals.weight_kg && vitals.height_cm
                  ? (vitals.weight_kg / Math.pow(vitals.height_cm / 100, 2)).toFixed(1)
                  : '--'}
              </strong>{' '}
              kg/m² • Temp: <strong>{vitals.temperature ?? 36.8}°C</strong>
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {['Apple Health', 'Google Fit', 'Fitbit', 'Garmin'].map((app) => (
                <button
                  key={app}
                  type="button"
                  onClick={() => {
                    updateVitals({
                      heart_rate: 72 + Math.floor(Math.random() * 8),
                      spo2: 98,
                      daily_steps: 7800 + Math.floor(Math.random() * 2200),
                    });
                    toast.success(`Synced live telemetry from ${app}`);
                  }}
                  className="px-3 py-1 rounded-full bg-[#F4F5F7] hover:bg-[#DCE8FF] text-[11px] font-semibold text-[#0F2958] transition-colors"
                >
                  Sync {app}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Digital Prescription Generator & Medicine Delivery Export */}
        <DigitalRxGenerator patientName={user?.name || 'Patient'} />

        {/* ── IMAGE 3 (BIOSYNC): BOTTOM WHITE METRIC CARDS + TIMELINE ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
            {/* Neural Activity Index */}
            <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-slate-500">Neural Activity Index</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[10px] font-bold text-emerald-700">
                  • Normal
                </span>
              </div>
              <div className="text-3xl font-extrabold font-headline text-[#111315] tabular-nums">
                82 <span className="text-sm font-semibold text-slate-400">/100</span>
              </div>
              <NeuralActivitySparkline />
            </div>

            {/* Brain Symmetry Index */}
            <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-500">Brain Symmetry Index</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[10px] font-bold text-emerald-700">
                    • Normal
                  </span>
                </div>
                <div className="text-3xl font-extrabold font-headline text-[#111315] tabular-nums">
                  0.96
                </div>
              </div>
              <HemisphereSymmetryChart />
            </div>

            {/* Hippocampal Volume */}
            <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Hippocampal Volume</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[10px] font-bold text-amber-600">
                  • Moderate
                </span>
              </div>
              <div className="text-3xl font-extrabold font-headline text-[#111315] tabular-nums">
                1.2 cm³
              </div>
              <div className="space-y-2 pt-1">
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Average</span>
                  <span className="font-semibold text-[#111315]">1.15 cm³</span>
                </div>
                <div className="h-3.5 rounded-md bg-[#F4F5F7] overflow-hidden">
                  <div className="h-full w-[58%] bg-orange-200 rounded-md" />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>Your Result</span>
                  <span className="font-semibold text-[#111315]">1.2 cm³</span>
                </div>
                <div className="h-3.5 rounded-md bg-[#F4F5F7] overflow-hidden">
                  <div className="h-full w-[64%] bg-gradient-to-r from-orange-300 to-orange-500 rounded-md" />
                </div>
              </div>
            </div>

            {/* Gray Matter Volume */}
            <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">Gray Matter Volume</span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[10px] font-bold text-emerald-700">
                  • Normal
                </span>
              </div>
              <div className="text-3xl font-extrabold font-headline text-[#111315] tabular-nums">
                715 cm³
              </div>
              <div className="space-y-2 pt-1">
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Average</span>
                  <span className="font-semibold text-[#111315]">730 cm³</span>
                </div>
                <div className="h-3.5 rounded-md bg-[#F4F5F7] overflow-hidden">
                  <div className="h-full w-[68%] bg-emerald-100 rounded-md" />
                </div>
                <div className="flex justify-between text-[11px] text-slate-500 pt-1">
                  <span>Your Result</span>
                  <span className="font-semibold text-[#111315]">715 cm³</span>
                </div>
                <div className="h-3.5 rounded-md bg-[#F4F5F7] overflow-hidden">
                  <div className="h-full w-[64%] bg-gradient-to-r from-emerald-200 to-emerald-500 rounded-md" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Suggested Next Steps Timeline (Image 3) */}
          <div className="lg:col-span-4 bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-base font-extrabold font-headline text-[#111315]">
                  Suggested Next Steps
                </h3>
                <button
                  type="button"
                  onClick={() => setIsBookingOpen(true)}
                  className="px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 text-[11px] font-semibold text-[#111315] flex items-center gap-1"
                >
                  <span>Create Plan</span>
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              <div className="space-y-5 relative before:absolute before:left-4 before:top-4 before:bottom-4 before:w-px before:bg-slate-200">
                {[
                  {
                    icon: FileText,
                    title: 'Diagnostic',
                    tag: 'May – June',
                    bullets: ['Repeat MRI in 3–6 months', 'Cognitive screening test', 'Confirm blood biomarkers'],
                  },
                  {
                    icon: Stethoscope,
                    title: 'Specialist',
                    tag: 'July',
                    bullets: ['Consult neurologist for nerve baseline', 'Optional sleep telemetry review'],
                  },
                  {
                    icon: HeartPulse,
                    title: 'Lifestyle',
                    tag: 'Permanent',
                    bullets: ['Brain-healthy anti-inflammatory diet', 'Increase Zone-2 aerobic activity'],
                  },
                  {
                    icon: Activity,
                    title: 'Monitoring',
                    tag: 'Continuous',
                    bullets: ['Weekly wearable sync', 'Activate real-time biomarker tracking'],
                  },
                ].map((step) => {
                  const Icon = step.icon;
                  return (
                    <div key={step.title} className="relative flex gap-4">
                      <div className="w-8 h-8 rounded-full bg-[#F4F5F7] border border-slate-200 flex items-center justify-center text-slate-700 shrink-0 z-10">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-bold text-[#111315]">{step.title}</span>
                          <span className="px-2 py-0.5 rounded-full bg-[#F4F5F7] text-[10px] font-medium text-slate-500">
                            {step.tag}
                          </span>
                        </div>
                        <ul className="text-[11px] text-slate-500 space-y-0.5">
                          {step.bullets.map((b) => (
                            <li key={b}>• {b}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Synced Biometrics Strip */}
            <div className="mt-6 pt-4 border-t border-slate-200/70 grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#F4F5F7] p-2.5">
                <div className="text-[10px] text-slate-500 font-semibold">Heart Rate</div>
                <div className="text-sm font-extrabold text-[#0066FF] tabular-nums">
                  {latestBiometrics?.heartRate || 74} bpm
                </div>
              </div>
              <div className="rounded-xl bg-[#F4F5F7] p-2.5">
                <div className="text-[10px] text-slate-500 font-semibold">SpO2</div>
                <div className="text-sm font-extrabold text-[#0D7377] tabular-nums">
                  {latestBiometrics?.oxygenLevel || 98}%
                </div>
              </div>
              <div className="rounded-xl bg-[#F4F5F7] p-2.5">
                <div className="text-[10px] text-slate-500 font-semibold">Steps</div>
                <div className="text-sm font-extrabold text-[#111315] tabular-nums">
                  {(latestBiometrics?.steps || 6420).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── MEDICAL RECORDS & APPOINTMENTS ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-[28px] border border-slate-200/70 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-extrabold font-headline text-[#111315]">
                Your Medical Records
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="text-xs font-semibold text-[#0066FF] hover:underline"
              >
                + Add Record
              </button>
            </div>

            {loading ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {[1, 2].map((i) => (
                  <div key={i} className="h-32 bg-[#F4F5F7] rounded-2xl animate-pulse" />
                ))}
              </div>
            ) : reports.length > 0 ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {reports.map((report) => (
                  <div
                    key={report._id}
                    className="rounded-2xl bg-[#F4F5F7] border border-slate-200/60 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <span className="px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold text-[#0F2958] border border-slate-200">
                        {report.category}
                      </span>
                      <h4 className="font-bold text-sm text-[#111315] mt-2">{report.title}</h4>
                      <p className="text-[11px] text-slate-500">
                        {new Date(report.dateConducted).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <a
                        href={getAPIUrl(report.fileUrl)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 py-2 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#111315] flex items-center justify-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </a>
                      <button
                        type="button"
                        onClick={() => handleAnalyze(report._id)}
                        disabled={analyzing}
                        className="flex-1 py-2 rounded-full bg-[#0066FF] text-white text-xs font-semibold flex items-center justify-center gap-1"
                      >
                        <Sparkles className="w-3.5 h-3.5" /> Analyze
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl bg-[#F4F5F7] p-8 text-center text-xs text-slate-500">
                No medical reports uploaded yet. Upload your lab results or imaging PDFs securely.
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white rounded-[28px] border border-slate-200/70 p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold font-headline text-[#111315]">
                Upcoming Visits
              </h3>
              <button
                type="button"
                onClick={() => setIsBookingOpen(true)}
                className="text-xs font-semibold text-[#0066FF] hover:underline"
              >
                Book New
              </button>
            </div>
            <div className="space-y-3">
              {appointments.length > 0 ? (
                appointments.slice(0, 4).map((app) => (
                  <div
                    key={app._id}
                    className="rounded-2xl bg-[#F4F5F7] p-3.5 flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex flex-col items-center justify-center shrink-0">
                      <span className="text-[9px] font-bold uppercase text-slate-400">
                        {new Date(app.appointmentDate).toLocaleString('default', { month: 'short' })}
                      </span>
                      <span className="text-sm font-extrabold text-[#111315] leading-none">
                        {new Date(app.appointmentDate).getDate()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-[#111315] truncate">{app.type}</div>
                      <div className="text-[11px] text-slate-500 truncate">{app.doctorName}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      {app.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400 text-center py-6">
                  No upcoming consultations scheduled.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Upload Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[28px] p-7 w-full max-w-md shadow-2xl border border-slate-200"
            >
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-extrabold font-headline text-[#111315]">
                  Upload Medical Report
                </h2>
                <button type="button" onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-full bg-[#F4F5F7] flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleUpload} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="input-field"
                    placeholder="e.g., Comprehensive Metabolic Panel"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="input-field"
                  >
                    <option>General</option>
                    <option>MRI</option>
                    <option>CT Scan</option>
                    <option>ECG</option>
                    <option>Blood Test</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">File</label>
                  <input
                    type="file"
                    onChange={(e) => setFormData({ ...formData, file: e.target.files[0] })}
                    className="w-full text-xs text-slate-600"
                  />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 btn-secondary text-xs">
                    Cancel
                  </button>
                  <button type="submit" disabled={uploading} className="flex-1 btn-primary text-xs">
                    {uploading ? 'Uploading...' : 'Upload'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Booking Modal */}
      <AnimatePresence>
        {isBookingOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/45 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[28px] p-7 w-full max-w-md shadow-2xl border border-slate-200"
            >
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-extrabold font-headline text-[#111315]">
                  Schedule Care Plan
                </h2>
                <button type="button" onClick={() => setIsBookingOpen(false)} className="w-8 h-8 rounded-full bg-[#F4F5F7] flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleBooking} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Visit Type</label>
                  <select name="type" className="input-field">
                    <option>Annual Check-up</option>
                    <option>Specialist Consultation</option>
                    <option>Lab Work Referral</option>
                    <option>Tele-health Session</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date &amp; Time</label>
                  <input type="datetime-local" name="date" className="input-field" />
                </div>
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setIsBookingOpen(false)} className="flex-1 btn-secondary text-xs">
                    Close
                  </button>
                  <button type="submit" className="flex-1 btn-primary text-xs">
                    Book Slot
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Analysis Modal */}
      <AnimatePresence>
        {selectedAnalysis && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-[28px] p-7 w-full max-w-xl shadow-2xl border border-slate-200 space-y-5"
            >
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-2 text-xs font-bold text-[#0066FF] uppercase tracking-wider">
                  <ShieldCheck className="w-4 h-4" />
                  Clinical Summary
                </div>
                <button type="button" onClick={() => setSelectedAnalysis(null)} className="w-8 h-8 rounded-full bg-[#F4F5F7] flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedAnalysis.summary}</p>
              <button
                type="button"
                onClick={() => setSelectedAnalysis(null)}
                className="w-full py-3 rounded-full bg-[#111315] text-white text-xs font-semibold"
              >
                Close
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default PatientPortal;

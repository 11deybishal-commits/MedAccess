import React, { useState, useEffect, useContext } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Brain,
  Heart,
  Wind,
  Activity,
  Droplets,
  Layers,
  Sparkles,
  ChevronRight,
  Stethoscope,
  MapPin,
  ShieldAlert,
  Bookmark,
} from 'lucide-react';
import { ANATOMY_SYSTEMS, SYSTEM_LIST } from '../data/anatomyCatalog';
import Anatomy3DStage from '../components/Anatomy3DStage';
import TissueCutawayPanel from '../components/TissueCutawayPanel';
import { ClinicalStateContext } from '../context/ClinicalStateContext';
import {
  ScatterProgressionChart,
  BiomarkerRadarChart,
  CircularAnalyzerRing,
} from '../components/ClinicalCharts';
import { aiService } from '../services/api';
import { LocationContext } from '../context/LocationContext';
import { hospitalService } from '../services/authService';
import HospitalCard from '../components/HospitalCard';

const RAIL_ICONS = {
  gastroenterology: Activity,
  cardiology: Heart,
  neurology: Brain,
  nephrology: Droplets,
  pulmonology: Wind,
  hepatology: Layers,
  orthopedics: SlidersHorizontal,
};

const InteractiveAnatomy = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialSys = searchParams.get('system');
  const [systemId, setSystemId] = useState(
    initialSys && ANATOMY_SYSTEMS[initialSys] ? initialSys : 'neurology'
  );
  const [isPartitioned, setIsPartitioned] = useState(false);
  const [selectedPart, setSelectedPart] = useState(null);
  const [selectedDiseaseIdx, setSelectedDiseaseIdx] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [geminiInfo, setGeminiInfo] = useState(null);
  const [loadingGemini, setLoadingGemini] = useState(false);
  const { location, getLocation } = useContext(LocationContext);
  const { riskProfile, vitals } = useContext(ClinicalStateContext);
  const [hospitals, setHospitals] = useState([]);

  const system = ANATOMY_SYSTEMS[systemId];
  const activeDisease = system.diseases[selectedDiseaseIdx] || system.diseases[0];
  const dynamicScore = Math.round(riskProfile?.organ_scores?.[systemId] ?? riskProfile?.ai_analyzer_confidence ?? system.scanScore);
  const dynamicPressure = Math.max(
    18,
    Math.min(
      92,
      Math.round(
        system.pressureValue +
          (vitals.systolic_bp - 118) * 0.45 +
          (vitals.heart_rate - 76) * 0.25 +
          (98 - vitals.spo2) * 1.8
      )
    )
  );
  const dynamicRadarAxes = system.radarAxes.map((axis, idx) => ({
    ...axis,
    value: Math.max(
      0.35,
      Math.min(
        0.98,
        axis.value * (0.85 + dynamicScore / 650) + (idx % 2 === 0 ? (vitals.daily_steps - 6000) / 80000 : (98 - vitals.spo2) * -0.02)
      )
    ),
  }));

  useEffect(() => {
    const paramSys = searchParams.get('system');
    if (paramSys && ANATOMY_SYSTEMS[paramSys] && paramSys !== systemId) {
      setSystemId(paramSys);
    }
  }, [searchParams]);

  useEffect(() => {
    setSelectedPart(system.parts[0]);
    setSelectedDiseaseIdx(0);
    setGeminiInfo(null);
  }, [systemId]);

  useEffect(() => {
    if (!location.latitude) getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      hospitalService
        .getNearbyHospitals(location.latitude, location.longitude, 50000)
        .then((r) => setHospitals(r.data.hospitals.slice(0, 3)))
        .catch(() => {});
    }
  }, [location.latitude]);

  const selectSystem = (id) => {
    setSystemId(id);
    setIsPartitioned(false);
    setSearchParams({ system: id });
  };

  const fetchFieldInfo = async (part, diseaseName) => {
    setLoadingGemini(true);
    try {
      const res = await aiService.getMedicalInfo({
        organ: system.specialty,
        structure: part?.name || system.shortName,
        nerve: part?.nerveLabel,
        disease: diseaseName || activeDisease?.name,
      });
      setGeminiInfo(res.data?.data || null);
    } catch {
      setGeminiInfo(null);
    } finally {
      setLoadingGemini(false);
    }
  };

  const handleSelectPart = (part) => {
    setSelectedPart(part);
    fetchFieldInfo(part, activeDisease?.name);
  };

  const filteredParts = searchTerm.trim()
    ? system.parts.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.nerveLabel.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : system.parts;

  return (
    <div className="min-h-screen bg-[#F3F5F8] text-[#111315] pt-28 pb-16 px-4 md:px-8 overflow-x-hidden">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top HOSPITY Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-widest text-slate-400 mb-1">
              <span className="text-[#0F2958] border-b-2 border-[#0F2958] pb-0.5">BODY SYSTEMS</span>
              <span>/</span>
              <button type="button" onClick={() => navigate('/patient-portal')} className="hover:text-[#0066FF]">
                LABS
              </button>
              <span>/</span>
              <button type="button" onClick={() => navigate('/ai-assistant')} className="hover:text-[#0066FF]">
                RECOMMENDATIONS
              </button>
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline tracking-tight text-[#111315]">
              {system.title}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search nerves or parts..."
                className="w-60 sm:w-72 pl-10 pr-4 py-2.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium focus:outline-none focus:border-[#0066FF] shadow-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setIsPartitioned((v) => !v)}
              title="Toggle Nerve Dissection"
              className={`w-10 h-10 rounded-full border flex items-center justify-center shadow-sm transition-colors ${
                isPartitioned
                  ? 'bg-[#0F2958] text-white border-[#0F2958]'
                  : 'bg-white text-slate-700 border-slate-200/80 hover:border-[#0066FF]'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 3-Column HOSPITY Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT: Vertical Body Systems Icon Rail + Center 3D Stage */}
          <div className="lg:col-span-7 flex flex-col sm:flex-row gap-5 items-stretch">
            {/* Vertical Floating Icon Rail matching Image 4 */}
            <div className="flex sm:flex-col items-center justify-center gap-2.5 bg-white/80 backdrop-blur-md rounded-full sm:rounded-[32px] p-2.5 border border-slate-200/70 shadow-sm shrink-0">
              {SYSTEM_LIST.map((sys) => {
                const Icon = RAIL_ICONS[sys.id] || Activity;
                const active = sys.id === systemId;
                return (
                  <button
                    key={sys.id}
                    type="button"
                    title={sys.shortName}
                    onClick={() => selectSystem(sys.id)}
                    className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                      active
                        ? 'bg-[#0F2958] text-white shadow-md scale-105'
                        : 'bg-[#F3F5F8] text-slate-500 hover:text-[#0F2958] hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {active && (
                      <span className="absolute -right-0.5 top-1 w-2 h-2 rounded-full bg-[#0066FF] ring-2 ring-white" />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Center Orbital 3D Organ & Nerve Dissection Stage */}
            <div className="flex-1 bg-white/60 rounded-[32px] border border-white p-4 md:p-6 shadow-[0_8px_30px_rgba(15,23,42,0.03)]">
              <Anatomy3DStage
                systemId={systemId}
                selectedPartId={selectedPart?.id}
                isPartitioned={isPartitioned}
                onTogglePartition={setIsPartitioned}
                onSelectPart={handleSelectPart}
              />

              <div className="mt-4 pt-4 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
                <button
                  type="button"
                  onClick={() => fetchFieldInfo(selectedPart, activeDisease?.name)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#0F2958] hover:text-[#0066FF]"
                >
                  <Bookmark className="w-3.5 h-3.5" />
                  <span>Query Gemini Clinical Field Info</span>
                </button>
                <span className="font-medium">Drag to rotate • Click organ to dissect</span>
              </div>
            </div>
          </div>

          {/* RIGHT: HOSPITY Clinical Telemetry & Nerve Cutaway Cards */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-12 gap-4">
            {/* Scatter Progression + Pressure + Radar Card (7 cols) */}
            <div className="sm:col-span-7 space-y-4">
              <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111315] text-center mb-1">
                  {system.primaryMetricLabel}
                </h3>
                <ScatterProgressionChart points={system.scatterPoints} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Vertical Pressure Gauge */}
                <div className="bg-white rounded-[24px] border border-slate-200/70 p-4 shadow-sm flex flex-col items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-center text-[#111315] leading-tight">
                    {system.pressureLabel}
                  </span>
                  <div className="my-2 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-semibold text-slate-500">{system.pressureMax}</span>
                    <div className="relative h-24 w-10 flex items-center justify-center">
                      <svg viewBox="0 0 40 96" className="w-full h-full">
                        <path d="M 4 48 Q 20 38 36 48" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
                        <line x1="20" y1="6" x2="20" y2="90" stroke="#0F2958" strokeWidth="1.5" />
                        <circle
                          cx="20"
                          cy={88 - (dynamicPressure / 100) * 76}
                          r="6"
                          fill="#93c5fd"
                          stroke="#0F2958"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">{system.pressureMin}</span>
                  </div>
                </div>

                {/* Radar Biomarker Profile */}
                <div className="bg-white rounded-[24px] border border-slate-200/70 p-4 shadow-sm flex flex-col items-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-center text-[#111315] leading-tight">
                    {system.radarLabel}
                  </span>
                  <BiomarkerRadarChart axes={dynamicRadarAxes} />
                </div>
              </div>
            </div>

            {/* Nerve / Tissue Cutaway (unique per organ) + Live ML AI Analyzer */}
            <div className="sm:col-span-5 space-y-4">
              <TissueCutawayPanel
                systemId={systemId}
                tags={system.cutawayTags}
                footerLabel={`${selectedPart?.nerveCode || ''}: ${selectedPart?.nerveLabel || ''}`}
              />

              <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm flex flex-col items-center justify-center">
                <CircularAnalyzerRing score={dynamicScore} label="AI ANALYZER" />
                <span className="mt-1 text-[10px] text-slate-400 text-center">
                  Live ML • HR {vitals.heart_rate} • SpO2 {vitals.spo2}%
                </span>
              </div>
            </div>

            {/* Recommended Doctors Card (Full 12 cols) */}
            <div className="sm:col-span-12 bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#111315] mb-3">
                Recommended Doctors
              </h3>
              <div className="divide-y divide-slate-100">
                {system.doctors.map((doc) => (
                  <button
                    key={doc.name}
                    type="button"
                    onClick={() => navigate('/appointments')}
                    className="w-full py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F8FA] rounded-xl px-2 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-[#0F2958] text-white text-xs font-bold flex items-center justify-center shrink-0">
                        {doc.avatar}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-[#111315] truncate">{doc.name}</div>
                        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                          {doc.specialty}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-semibold ${
                          doc.statusTone === 'green'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-blue-50 text-[#0F2958]'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            doc.statusTone === 'green' ? 'bg-emerald-500' : 'bg-[#0066FF]'
                          }`}
                        />
                        {doc.status}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ── PARTITIONS, NERVE FIELD INFO (GEMINI) & PATHOLOGY EXPLORER ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          {/* Left: Partitioned Nerves & Structures Selector */}
          <div className="lg:col-span-5 bg-white rounded-[28px] border border-slate-200/70 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold font-headline text-[#111315]">
                Dissected Nerves &amp; Structures
              </h3>
              <button
                type="button"
                onClick={() => setIsPartitioned((v) => !v)}
                className="text-xs font-semibold text-[#0066FF] hover:underline"
              >
                {isPartitioned ? 'Reassemble' : 'Explode View'}
              </button>
            </div>
            <div className="space-y-2.5">
              {filteredParts.map((part) => {
                const active = selectedPart?.id === part.id;
                return (
                  <button
                    key={part.id}
                    type="button"
                    onClick={() => {
                      setIsPartitioned(true);
                      handleSelectPart(part);
                    }}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      active
                        ? 'bg-[#0F2958] text-white border-[#0F2958]'
                        : 'bg-[#F4F5F7] text-[#111315] border-slate-200/60 hover:border-[#0066FF]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold">{part.name}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          active ? 'bg-white/15 text-white' : 'bg-white text-[#0F2958]'
                        }`}
                      >
                        {part.nerveCode}
                      </span>
                    </div>
                    <div className={`text-xs mt-1 ${active ? 'text-blue-200' : 'text-[#0066FF]'}`}>
                      {part.nerveLabel}
                    </div>
                    <p className={`text-xs mt-2 leading-relaxed ${active ? 'text-slate-200' : 'text-slate-600'}`}>
                      {part.role}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Live Gemini Field Info + Clinical Pathology */}
          <div className="lg:col-span-7 space-y-6">
            {/* Gemini Medical Field Info Card */}
            <div className="bg-[#0A0B0D] text-white rounded-[28px] p-6 md:p-7 border border-white/10 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#38BDF8]">
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {loadingGemini
                      ? 'Synthesizing Clinical Data...'
                      : geminiInfo?.source || 'Clinical Field Intelligence'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fetchFieldInfo(selectedPart, activeDisease?.name)}
                  className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-[#0066FF] text-xs font-semibold transition-colors"
                >
                  Refresh via Gemini
                </button>
              </div>

              <h3 className="text-xl font-bold font-headline mb-2">
                {geminiInfo?.title || `${selectedPart?.name || system.shortName} — ${selectedPart?.nerveLabel || ''}`}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed mb-4">
                {geminiInfo?.anatomicalRole || selectedPart?.role}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-[#14161A] border border-white/10 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Nerve Innervation
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {geminiInfo?.nerveInnervation ||
                      `Primary pathway: ${selectedPart?.nerveLabel}. Click Refresh via Gemini for detailed synaptic and vascular innervation.`}
                  </p>
                </div>
                <div className="rounded-2xl bg-[#14161A] border border-white/10 p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Diagnostic Workup
                  </div>
                  <ul className="text-xs text-slate-200 space-y-1">
                    {(geminiInfo?.diagnosticWorkup || ['High-Res MRI / Angiography', 'Nerve Conduction Velocity', 'Targeted Lab Panel']).map(
                      (t) => (
                        <li key={t}>• {t}</li>
                      )
                    )}
                  </ul>
                </div>
              </div>
            </div>

            {/* Associated Clinical Conditions */}
            <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-base font-extrabold font-headline text-[#111315]">
                  Associated Pathologies
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {system.diseases.map((d, idx) => (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => setSelectedDiseaseIdx(idx)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        selectedDiseaseIdx === idx
                          ? 'bg-[#111315] text-white'
                          : 'bg-[#F4F5F7] text-slate-600 hover:text-[#111315]'
                      }`}
                    >
                      {d.name}
                    </button>
                  ))}
                </div>
              </div>

              {activeDisease && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-[#DCE8FF] text-[#0F2958] text-[11px] font-bold">
                      {activeDisease.affectedArea}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 text-[11px] font-bold">
                      {activeDisease.severity}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 leading-relaxed">{activeDisease.causes}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="rounded-2xl bg-[#F4F5F7] p-4">
                      <div className="text-xs font-bold text-[#111315] mb-2 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-[#0066FF]" />
                        Prevention &amp; Care
                      </div>
                      <ul className="text-xs text-slate-600 space-y-1">
                        {activeDisease.precautions.map((p) => (
                          <li key={p}>• {p}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-2xl bg-[#F4F5F7] p-4">
                      <div className="text-xs font-bold text-[#111315] mb-2 flex items-center gap-1.5">
                        <Stethoscope className="w-4 h-4 text-[#0D7377]" />
                        Clinical Protocol
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">{activeDisease.cures}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Nearby Specialized Hospitals */}
        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 md:p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0066FF]">
                Care Routing
              </span>
              <h3 className="text-2xl font-extrabold font-headline text-[#111315]">
                Nearby {system.specialty} Facilities
              </h3>
            </div>
            <button
              type="button"
              onClick={getLocation}
              className="px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 text-xs font-semibold text-[#111315] flex items-center gap-1.5"
            >
              <MapPin className="w-3.5 h-3.5 text-[#0066FF]" />
              Update Location
            </button>
          </div>
          {hospitals.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-6">
              {hospitals.map((h) => (
                <HospitalCard key={h.id} hospital={h} userLocation={location} />
              ))}
            </div>
          ) : (
            <div className="bg-[#F4F5F7] rounded-2xl p-8 text-center text-xs text-slate-500">
              Enable browser location to load nearby specialist hospitals.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InteractiveAnatomy;

import React, { useState, useEffect } from 'react';
import { ArrowUpRight, Layers, Sparkles, Stethoscope, AlertCircle, Activity } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ANATOMY_SYSTEMS, SYSTEM_LIST } from '../data/anatomyCatalog';
import Anatomy3DStage from './Anatomy3DStage';
import { aiService } from '../services/api';

const InteractiveOrganViewer = () => {
  const navigate = useNavigate();
  const [systemId, setSystemId] = useState('neurology');
  const [isPartitioned, setIsPartitioned] = useState(false);
  const [selectedPart, setSelectedPart] = useState(ANATOMY_SYSTEMS.neurology.parts[0]);
  const [geminiInfo, setGeminiInfo] = useState(null);
  const [loadingInfo, setLoadingInfo] = useState(false);

  const system = ANATOMY_SYSTEMS[systemId];

  useEffect(() => {
    setSelectedPart(system.parts[0]);
    setGeminiInfo(null);
  }, [systemId]);

  const handleSelectPart = async (part) => {
    setSelectedPart(part);
    setLoadingInfo(true);
    try {
      const res = await aiService.getMedicalInfo({
        organ: system.specialty,
        structure: part.name,
        nerve: part.nerveLabel,
      });
      setGeminiInfo(res.data?.data || null);
    } catch {
      setGeminiInfo(null);
    } finally {
      setLoadingInfo(false);
    }
  };

  return (
    <section className="py-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto bg-white rounded-[32px] border border-slate-200/70 shadow-[0_12px_40px_rgba(15,23,42,0.04)] p-6 md:p-10">
        {/* Top HOSPITY Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-8 border-b border-slate-200/70">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F4F5F7] text-[11px] font-bold uppercase tracking-widest text-[#0F2958] mb-3">
              <span className="w-2 h-2 rounded-full bg-[#0066FF]" />
              Interactive 3D Dissection &amp; Nerve Labeling
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315]">
              {system.title}
            </h2>
            <p className="text-sm text-[#5A6270] mt-1">
              Drag to rotate 360° in 3D. Click the organ or press{' '}
              <span className="font-semibold text-[#111315]">Partition Nerves</span> to dissect real anatomical pathways.
            </p>
          </div>

          {/* System Selector Pills */}
          <div className="flex flex-wrap gap-2">
            {SYSTEM_LIST.map((sys) => (
              <button
                key={sys.id}
                type="button"
                onClick={() => {
                  setSystemId(sys.id);
                  setIsPartitioned(false);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                  systemId === sys.id
                    ? 'bg-[#0F2958] text-white shadow-sm'
                    : 'bg-[#F4F5F7] text-slate-600 hover:bg-slate-200/80 hover:text-[#111315]'
                }`}
              >
                {sys.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Main 3D Stage + Real Nerve Field Info */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-8 items-center">
          {/* 3D Interactive Stage */}
          <div className="lg:col-span-7 bg-[#F4F5F7] rounded-[28px] p-4 md:p-6 border border-slate-200/60">
            <Anatomy3DStage
              systemId={systemId}
              selectedPartId={selectedPart?.id}
              isPartitioned={isPartitioned}
              onTogglePartition={setIsPartitioned}
              onSelectPart={handleSelectPart}
            />
          </div>

          {/* Right Clinical Dissection & Gemini Medical Info */}
          <div className="lg:col-span-5 space-y-5">
            {/* Partition Parts Selector */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
                  Anatomical Partitions &amp; Nerves
                </span>
                <button
                  type="button"
                  onClick={() => setIsPartitioned((v) => !v)}
                  className="text-xs font-semibold text-[#0066FF] hover:underline flex items-center gap-1"
                >
                  <Layers className="w-3.5 h-3.5" />
                  {isPartitioned ? 'Collapse' : 'Dissect All'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {system.parts.map((part) => {
                  const active = selectedPart?.id === part.id;
                  return (
                    <button
                      key={part.id}
                      type="button"
                      onClick={() => {
                        setIsPartitioned(true);
                        handleSelectPart(part);
                      }}
                      className={`text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-[#0F2958] text-white border-[#0F2958] shadow-md'
                          : 'bg-[#F4F5F7] text-[#111315] border-slate-200/60 hover:border-[#0066FF]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: part.color }}
                          />
                          <span className="text-xs font-bold truncate">{part.name}</span>
                        </div>
                        <div
                          className={`text-[11px] mt-0.5 truncate ${
                            active ? 'text-blue-200' : 'text-slate-500'
                          }`}
                        >
                          {part.nerveLabel}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold tabular-nums ${
                          active ? 'bg-white/15 text-white' : 'bg-white text-slate-700'
                        }`}
                      >
                        {part.nerveCode}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Nerve / Part Deep Field Info */}
            {selectedPart && (
              <div className="rounded-[24px] bg-[#F7F8FA] border border-slate-200/80 p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-[#0066FF]">
                      <Sparkles className="w-3 h-3" />
                      {loadingInfo
                        ? 'Querying Gemini Clinical AI...'
                        : geminiInfo?.source || 'Anatomical Field Reference'}
                    </div>
                    <h3 className="text-lg font-bold font-headline text-[#111315] mt-1">
                      {selectedPart.nerveLabel}
                    </h3>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-[#0F2958] shrink-0">
                    {selectedPart.metric}
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {geminiInfo?.anatomicalRole || selectedPart.role}
                </p>

                {geminiInfo?.nerveInnervation && (
                  <div className="rounded-xl bg-white p-3 border border-slate-200/60">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                      <Activity className="w-3 h-3 text-[#0066FF]" />
                      Innervation &amp; Pathway
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {geminiInfo.nerveInnervation}
                    </p>
                  </div>
                )}

                {geminiInfo?.redFlags?.length > 0 && (
                  <div className="flex items-start gap-2 text-[11px] text-red-700 bg-red-50 border border-red-100 rounded-xl p-2.5">
                    <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                    <span>{geminiInfo.redFlags[0]}</span>
                  </div>
                )}

                <div className="pt-1 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => navigate(`/interactive-anatomy?system=${systemId}`)}
                    className="flex-1 py-2.5 px-4 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                  >
                    <span>Open Full HOSPITY Analysis</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/ai-assistant')}
                    className="py-2.5 px-4 rounded-full bg-white border border-slate-200 hover:border-[#0066FF] text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                  >
                    <Stethoscope className="w-3.5 h-3.5 text-[#0066FF]" />
                    <span>Predict</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default InteractiveOrganViewer;

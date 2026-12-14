import React, { useState } from 'react';
import { Stethoscope, FileText } from 'lucide-react';
import SymptomChecker from '../components/SymptomChecker';
import ReportAnalyzer from '../components/ReportAnalyzer';

const AIAssistant = () => {
  const [activeTab, setActiveTab] = useState('symptoms');

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Minimalist Clinical Header */}
        <div className="bg-white rounded-[28px] border border-slate-200/70 p-7 md:p-9 shadow-[0_8px_30px_rgba(15,23,42,0.04)] flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#0066FF]">
              MedAccess M+ Clinical AI
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315] mt-1">
              Diagnostic Expert System<span className="text-[#0066FF]">.</span>
            </h1>
            <p className="text-sm text-[#5A6270] mt-1.5 max-w-xl">
              Symptom-based triage and prescription PDF analysis powered by clinical ML &amp; Gemini.
            </p>
          </div>

          <div className="inline-flex p-1 bg-[#F4F5F7] rounded-full border border-slate-200/70 shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setActiveTab('symptoms')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                activeTab === 'symptoms' ? 'bg-white text-[#111315] shadow-sm' : 'text-slate-600'
              }`}
            >
              <Stethoscope className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>Symptom Triage</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                activeTab === 'reports' ? 'bg-white text-[#111315] shadow-sm' : 'text-slate-600'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-[#0D7377]" />
              <span>Prescription &amp; Report PDF</span>
            </button>
          </div>
        </div>

        {/* Workspace Card */}
        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 md:p-9 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          {activeTab === 'symptoms' ? <SymptomChecker /> : <ReportAnalyzer />}
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;

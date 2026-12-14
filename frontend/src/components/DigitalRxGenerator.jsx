import React, { useState } from 'react';
import { FileText, Plus, Trash2, Printer, ShoppingBag, Copy, ExternalLink } from 'lucide-react';
import { toast } from 'react-toastify';

const DELIVERY_APPS = [
  {
    name: 'Tata 1mg',
    color: 'bg-[#FF6F61] text-white',
    buildUrl: (q) => `https://www.1mg.com/search/all?name=${encodeURIComponent(q)}`,
  },
  {
    name: 'PharmEasy',
    color: 'bg-[#10847E] text-white',
    buildUrl: (q) => `https://pharmeasy.in/search/all?name=${encodeURIComponent(q)}`,
  },
  {
    name: 'Apollo 24|7',
    color: 'bg-[#02475B] text-white',
    buildUrl: (q) => `https://www.apollopharmacy.in/search-medicines/${encodeURIComponent(q)}`,
  },
  {
    name: 'Netmeds',
    color: 'bg-[#32AEB1] text-white',
    buildUrl: (q) => `https://www.netmeds.com/catalogsearch/result/${encodeURIComponent(q)}/all`,
  },
];

const DigitalRxGenerator = ({ patientName = 'Patient' }) => {
  const [doctorName, setDoctorName] = useState('Dr. A. Sharma (MD)');
  const [diagnosis, setDiagnosis] = useState('Routine Preventive Care');
  const [meds, setMeds] = useState([
    { name: 'Paracetamol', dosage: '500mg', frequency: 'Twice daily (SOS)', duration: '5 days' },
  ]);

  const addRow = () => setMeds((prev) => [...prev, { name: '', dosage: '', frequency: '', duration: '' }]);
  const removeRow = (idx) => setMeds((prev) => prev.filter((_, i) => i !== idx));
  const updateRow = (idx, key, val) =>
    setMeds((prev) => prev.map((m, i) => (i === idx ? { ...m, [key]: val } : m)));

  const medQuery = meds
    .map((m) => m.name.trim())
    .filter(Boolean)
    .join(' ');

  const handleCopyJson = () => {
    const payload = {
      patient: patientName,
      clinician: doctorName,
      diagnosis,
      issuedAt: new Date().toISOString(),
      medications: meds.filter((m) => m.name.trim()),
    };
    navigator.clipboard?.writeText(JSON.stringify(payload, null, 2));
    toast.success('Digital Rx JSON copied for pharmacy/delivery import');
  };

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-sm space-y-5 print:shadow-none print:border-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#0066FF]">
            <FileText className="w-3.5 h-3.5" /> Digital Prescription Generator
          </div>
          <h3 className="text-lg font-extrabold font-headline text-[#111315] mt-0.5">
            Generate Rx &amp; Auto-Send to Medicine Delivery Apps
          </h3>
        </div>
        <div className="flex items-center gap-2 print:hidden">
          <button
            type="button"
            onClick={handleCopyJson}
            className="px-3.5 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-xs font-semibold text-[#111315] inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" /> Copy Rx JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="block font-semibold text-slate-500 mb-1">Patient Name</label>
          <input type="text" readOnly value={patientName} className="input-field bg-slate-50" />
        </div>
        <div>
          <label className="block font-semibold text-slate-500 mb-1">Prescribing Clinician</label>
          <input type="text" value={doctorName} onChange={(e) => setDoctorName(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="block font-semibold text-slate-500 mb-1">Clinical Diagnosis</label>
          <input type="text" value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="input-field" />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-[#111315]">Medications</span>
          <button
            type="button"
            onClick={addRow}
            className="print:hidden px-3 py-1 rounded-full bg-[#DCE8FF] text-[#0F2958] text-[11px] font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3 h-3" /> Add Medicine
          </button>
        </div>
        {meds.map((m, idx) => (
          <div key={idx} className="grid grid-cols-2 md:grid-cols-12 gap-2 items-center">
            <input
              type="text"
              placeholder="Medicine name"
              value={m.name}
              onChange={(e) => updateRow(idx, 'name', e.target.value)}
              className="input-field md:col-span-4 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Dosage (e.g. 500mg)"
              value={m.dosage}
              onChange={(e) => updateRow(idx, 'dosage', e.target.value)}
              className="input-field md:col-span-2 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Frequency"
              value={m.frequency}
              onChange={(e) => updateRow(idx, 'frequency', e.target.value)}
              className="input-field md:col-span-3 py-2 text-xs"
            />
            <input
              type="text"
              placeholder="Duration"
              value={m.duration}
              onChange={(e) => updateRow(idx, 'duration', e.target.value)}
              className="input-field md:col-span-2 py-2 text-xs"
            />
            <button
              type="button"
              onClick={() => removeRow(idx)}
              disabled={meds.length === 1}
              className="print:hidden md:col-span-1 w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Medicine Delivery App Auto-Order Links */}
      <div className="pt-3 border-t border-slate-200/70 print:hidden">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 mb-2.5">
          <ShoppingBag className="w-3.5 h-3.5 text-[#0D7377]" />
          <span>Order Prescribed Medicines Directly:</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {DELIVERY_APPS.map((app) => (
            <a
              key={app.name}
              href={app.buildUrl(medQuery || 'Paracetamol')}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4 py-2 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm hover:opacity-90 transition-opacity ${app.color}`}
            >
              <span>{app.name}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DigitalRxGenerator;


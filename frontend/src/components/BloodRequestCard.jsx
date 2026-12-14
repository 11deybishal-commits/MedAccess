import React from 'react';
import { Droplets, Calendar, HeartHandshake } from 'lucide-react';

const BloodRequestCard = ({ request, onContact }) => {
  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-[0_8px_24px_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <span className="px-2.5 py-0.5 rounded-full bg-red-50 text-[#EF233C] text-[10px] font-bold uppercase tracking-wider">
            {request.urgency} Priority
          </span>
          <h3 className="text-lg font-extrabold font-headline text-[#111315] mt-2">{request.hospital}</h3>
          <p className="text-xs text-slate-500">{request.city}</p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-[#0F2958] text-white flex flex-col items-center justify-center shrink-0">
          <span className="text-[9px] uppercase opacity-75">Type</span>
          <span className="text-sm font-extrabold leading-none">{request.bloodGroup}</span>
        </div>
      </div>

      <div className="rounded-2xl bg-[#F4F5F7] p-4 flex items-center justify-between mb-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <Droplets className="w-4 h-4 text-[#EF233C]" />
          <span>{request.unitsNeeded} units needed</span>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-white text-[10px] font-bold uppercase text-slate-700">
          {request.status}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <Calendar className="w-3.5 h-3.5" />
          {new Date(request.createdAt).toLocaleDateString()}
        </span>
        <button
          type="button"
          onClick={() => onContact?.(request)}
          className="px-5 py-2.5 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <HeartHandshake className="w-3.5 h-3.5" />
          <span>Lend Support</span>
        </button>
      </div>
    </div>
  );
};

export default BloodRequestCard;

import React from 'react';
import { MapPin, Phone, Send, Droplets } from 'lucide-react';

const DonorCard = ({ donor, onContact }) => {
  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-[0_8px_24px_rgba(15,23,42,0.03)] hover:border-[#0066FF] transition-all flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <h3 className="text-lg font-extrabold font-headline text-[#111315]">{donor.name}</h3>
          <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
            <MapPin className="w-3.5 h-3.5 text-[#0066FF]" />
            {donor.city}
          </p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-[#EF233C] text-white flex flex-col items-center justify-center shrink-0">
          <span className="text-[9px] uppercase font-bold opacity-80">Type</span>
          <span className="text-sm font-extrabold leading-none">{donor.bloodGroup}</span>
        </div>
      </div>

      <div className="rounded-2xl bg-[#F4F5F7] p-3.5 flex items-center justify-between mb-5">
        <span className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
          <Droplets className="w-4 h-4 text-[#EF233C]" /> Donations
        </span>
        <span className="text-sm font-extrabold text-[#111315] tabular-nums">{donor.donationCount}</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onContact?.(donor)}
          className="flex-1 py-2.5 px-4 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Contact Donor</span>
        </button>
        <a
          href={`tel:${donor.phone}`}
          className="w-10 h-10 rounded-full bg-[#F4F5F7] hover:bg-slate-200 flex items-center justify-center text-[#111315]"
        >
          <Phone className="w-4 h-4" />
        </a>
      </div>
    </div>
  );
};

export default DonorCard;

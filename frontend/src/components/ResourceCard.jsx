import React from 'react';
import { MapPin, Phone, Calendar } from 'lucide-react';

const resourceTypeLabels = {
  oxygen: 'Oxygen Available',
  icuBeds: 'ICU Beds',
  blood: 'Blood Available',
  medicalSupplies: 'Medical Supplies',
  camp: 'Medical Camp',
};

const ResourceCard = ({ resource }) => {
  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-[0_8px_24px_rgba(15,23,42,0.03)] flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className="text-base font-extrabold font-headline text-[#111315]">{resource.address}</h3>
          <span className="shrink-0 px-3 py-1 rounded-full bg-[#DCE8FF] text-[#0F2958] text-[10px] font-bold">
            {resourceTypeLabels[resource.type] || resource.type}
          </span>
        </div>

        <div className="space-y-2 text-xs text-slate-600 mb-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-[#0066FF]" />
            <span>{resource.city}</span>
          </div>
          {resource.quantity && (
            <div>
              Quantity: <strong className="text-[#111315]">{resource.quantity}</strong>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-[#0D7377]" />
            <a href={`tel:${resource.contact}`} className="text-[#0066FF] font-semibold hover:underline">
              {resource.contact}
            </a>
          </div>
          {resource.notes && <p className="text-slate-500 italic">"{resource.notes}"</p>}
        </div>
      </div>

      <div className="pt-3 border-t border-slate-200/70 flex items-center justify-between">
        <span className="text-[11px] text-slate-400 flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {resource.createdAt ? new Date(resource.createdAt).toLocaleDateString() : 'Recent'}
        </span>
        <span
          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
            resource.status === 'verified'
              ? 'bg-emerald-50 text-emerald-700'
              : resource.status === 'pending'
              ? 'bg-amber-50 text-amber-700'
              : 'bg-red-50 text-red-700'
          }`}
        >
          {resource.status}
        </span>
      </div>
    </div>
  );
};

export default ResourceCard;

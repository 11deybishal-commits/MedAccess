import React from 'react';
import { Phone, Building2, Droplets, MapPin, AlertTriangle } from 'lucide-react';

const EmergencyPanel = ({ onEmergency, location }) => {
  const emergencyActions = [
    {
      id: 'ambulance',
      label: 'Call Ambulance (102)',
      icon: Phone,
      action: () => (window.location.href = 'tel:102'),
      tone: 'bg-[#EF233C] text-white',
    },
    {
      id: 'hospital',
      label: 'Find Hospital',
      icon: Building2,
      action: () => onEmergency?.('hospital'),
      tone: 'bg-[#0066FF] text-white',
    },
    {
      id: 'blood',
      label: 'Blood Request',
      icon: Droplets,
      action: () => onEmergency?.('blood'),
      tone: 'bg-[#0F2958] text-white',
    },
    {
      id: 'share',
      label: 'Share SOS Location',
      icon: MapPin,
      action: () => {
        if (navigator.share && location) {
          navigator.share({
            title: 'My Emergency Location',
            text: `I need help! My location: ${location.latitude}, ${location.longitude}`,
            url: window.location.href,
          });
        }
      },
      tone: 'bg-[#0D7377] text-white',
    },
  ];

  return (
    <div className="bg-white rounded-[32px] border border-slate-200/70 p-7 md:p-9 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#EF233C]">
            <AlertTriangle className="w-3.5 h-3.5" />
            Rapid Triage
          </span>
          <h2 className="text-2xl md:text-3xl font-extrabold font-headline text-[#111315] mt-1">
            Emergency Quick Access
          </h2>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-red-50 text-red-700 text-xs font-bold border border-red-100">
          Ambulance 102 • Police 100
        </span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {emergencyActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.action}
              className={`${act.tone} rounded-[24px] p-5 flex flex-col items-start justify-between gap-4 hover:opacity-95 transition-all text-left shadow-sm`}
            >
              <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold leading-snug">{act.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default EmergencyPanel;

import React from 'react';
import { MapPin, Star, ArrowUpRight } from 'lucide-react';
import { openGoogleMapsDirections, calculateDistance } from '../services/mapService.js';

const PharmacyCard = ({ pharmacy, userLocation }) => {
  const distance = userLocation?.latitude
    ? calculateDistance(userLocation.latitude, userLocation.longitude, pharmacy.lat, pharmacy.lng).toFixed(1)
    : null;

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-6 shadow-[0_8px_24px_rgba(15,23,42,0.03)] hover:border-[#0D7377] transition-all flex flex-col justify-between h-full">
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <h3 className="font-extrabold font-headline text-lg text-[#111315] leading-snug line-clamp-2">
            {pharmacy.name}
          </h3>
          {pharmacy.openNow !== undefined && (
            <span
              className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                pharmacy.openNow ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              }`}
            >
              {pharmacy.openNow ? '• Open' : '• Closed'}
            </span>
          )}
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-500 mb-5">
          <MapPin className="w-4 h-4 text-[#0D7377] shrink-0 mt-0.5" />
          <span className="line-clamp-2">{pharmacy.address}</span>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-2 gap-3 py-3 px-4 rounded-2xl bg-[#F4F5F7] mb-4">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-400">Rating</div>
            <div className="flex items-center gap-1 text-sm font-extrabold text-[#111315] tabular-nums">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{pharmacy.rating || 'N/A'}</span>
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] font-bold uppercase text-slate-400">Distance</div>
            <div className="text-sm font-extrabold text-[#0D7377] tabular-nums">
              {distance ? `${distance} km` : '--'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openGoogleMapsDirections(pharmacy.lat, pharmacy.lng)}
          className="w-full py-2.5 pl-4 pr-2 rounded-full bg-[#111315] hover:bg-[#0D7377] text-white text-xs font-semibold flex items-center justify-between transition-colors"
        >
          <span>Get Directions</span>
          <span className="w-7 h-7 rounded-full bg-white/15 flex items-center justify-center">
            <ArrowUpRight className="w-3.5 h-3.5" />
          </span>
        </button>
      </div>
    </div>
  );
};

export default PharmacyCard;

import React from 'react';
import { MapPin, Phone, ArrowUpRight, Navigation, BedDouble, Activity, ShieldCheck } from 'lucide-react';
import { openGoogleMapsDirections, calculateDistance } from '../services/mapService.js';

const HospitalCard = ({ hospital, userLocation, onRoute }) => {
  const distance =
    hospital.distanceKm !== undefined
      ? Number(hospital.distanceKm).toFixed(1)
      : userLocation?.latitude
      ? calculateDistance(userLocation.latitude, userLocation.longitude, hospital.lat, hospital.lng).toFixed(1)
      : null;

  const isLow = hospital.availableBeds !== undefined && hospital.availableBeds < 8;

  return (
    <div className="bg-white rounded-[24px] border border-slate-200/70 p-5 shadow-[0_8px_24px_rgba(15,23,42,0.03)] hover:border-[#0066FF] transition-all flex flex-col justify-between h-full">
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              {hospital.availabilityVerified ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[9px] font-bold uppercase tracking-wider">
                  <ShieldCheck className="w-3 h-3" /> Verified Live
                </span>
              ) : (
                <span
                  title="Hospital location is live from OpenStreetMap; bed/ICU counts are simulated estimates until verified by a hospital admin."
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/80 text-[9px] font-bold uppercase tracking-wider"
                >
                  OSM • Est. Cap.
                </span>
              )}
              {hospital.emergencyReady && (
                <span className="px-2 py-0.5 rounded-full bg-red-50 text-[#EF233C] text-[9px] font-bold uppercase">
                  ER 24/7
                </span>
              )}
            </div>
            <h3 className="font-extrabold font-headline text-base text-[#111315] leading-snug line-clamp-2">
              {hospital.name}
            </h3>
          </div>
          {distance && (
            <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#DCE8FF] text-[#0F2958] text-[11px] font-extrabold tabular-nums">
              {distance} km
            </span>
          )}
        </div>

        <div className="flex items-start gap-2 text-xs text-slate-500 mb-3">
          <MapPin className="w-3.5 h-3.5 text-[#0066FF] shrink-0 mt-0.5" />
          <span className="line-clamp-2">{hospital.address}</span>
        </div>

        {hospital.phone && (
          <a
            href={`tel:${hospital.phone}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0066FF] hover:underline mb-3"
          >
            <Phone className="w-3 h-3" />
            <span>{hospital.phone}</span>
          </a>
        )}
      </div>

      <div className="space-y-3">
        {/* Live Bed / ICU / Oxygen Grid */}
        {hospital.availableBeds !== undefined && (
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-2xl bg-[#F4F5F7] text-center">
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400 flex items-center justify-center gap-0.5">
                <BedDouble className="w-3 h-3" /> {hospital.availabilityVerified ? 'Beds' : 'Est. Beds'}
              </div>
              <div className={`text-sm font-extrabold tabular-nums ${isLow ? 'text-[#EF233C]' : 'text-[#111315]'}`}>
                {hospital.availabilityVerified ? hospital.availableBeds : `~${hospital.availableBeds}`}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400 flex items-center justify-center gap-0.5">
                <Activity className="w-3 h-3" /> {hospital.availabilityVerified ? 'ICU' : 'Est. ICU'}
              </div>
              <div className="text-sm font-extrabold text-[#0F2958] tabular-nums">
                {hospital.icuAvailable !== undefined
                  ? hospital.availabilityVerified
                    ? hospital.icuAvailable
                    : `~${hospital.icuAvailable}`
                  : '--'}
              </div>
            </div>
            <div>
              <div className="text-[9px] font-bold uppercase text-slate-400">O2</div>
              <div className={`text-xs font-extrabold mt-0.5 ${hospital.oxygenAvailable ? 'text-emerald-600' : 'text-amber-600'}`}>
                {hospital.oxygenAvailable ? 'Ready' : 'Low'}
              </div>
            </div>
          </div>
        )}

        <div className="flex gap-2">
          {onRoute && (
            <button
              type="button"
              onClick={() => onRoute(hospital)}
              className="flex-1 py-2.5 px-3 rounded-full bg-[#DCE8FF] hover:bg-[#0066FF] text-[#0F2958] hover:text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Route</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openGoogleMapsDirections(hospital.lat, hospital.lng)}
            className="flex-1 py-2.5 pl-4 pr-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center justify-between transition-colors"
          >
            <span>Navigate</span>
            <span className="w-6 h-6 rounded-full bg-white/15 flex items-center justify-center">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default HospitalCard;

import React, { useContext, useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Phone, MapPin, Droplets, Radio, Ambulance, Navigation, Clock } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { LocationContext } from '../context/LocationContext.jsx';
import EmergencyPanel from '../components/EmergencyPanel.jsx';
import HospitalCard from '../components/HospitalCard.jsx';
import MapComponent from '../components/MapComponent.jsx';
import { liveMapService } from '../services/api.js';

const DEFAULT_LOC = { lat: 28.6139, lng: 77.209 };

const Emergency = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const { location, getLocation } = useContext(LocationContext);
  const [coords, setCoords] = useState(DEFAULT_LOC);
  const [hospitals, setHospitals] = useState([]);
  const [ambulances, setAmbulances] = useState([]);
  const [routeCoords, setRouteCoords] = useState([]);
  const [activeDispatch, setActiveDispatch] = useState(null);
  const [dispatchTimer, setDispatchTimer] = useState(null);
  const animRef = useRef(null);

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      setCoords({ lat: location.latitude, lng: location.longitude });
    }
  }, [location.latitude, location.longitude]);

  useEffect(() => {
    Promise.all([
      liveMapService.getHospitals(coords.lat, coords.lng, 8000),
      liveMapService.getAmbulances(coords.lat, coords.lng, 10000),
    ])
      .then(([hRes, aRes]) => {
        setHospitals((hRes.data.hospitals || []).slice(0, 6));
        setAmbulances(aRes.data.ambulances || []);
      })
      .catch(() => {});
  }, [coords.lat, coords.lng]);

  useEffect(() => () => { if (animRef.current) clearInterval(animRef.current); }, []);

  const handleDispatch = async (unit) => {
    try {
      const originLat = unit.currentLocation?.latitude ?? coords.lat + 0.015;
      const originLng = unit.currentLocation?.longitude ?? coords.lng + 0.012;
      const res = await liveMapService.dispatchAmbulance({
        ambulanceId: unit.id,
        ambulanceName: unit.ambulanceNumber,
        hospital: unit.hospital,
        phone: unit.driverPhone,
        fromLat: originLat,
        fromLng: originLng,
        toLat: coords.lat,
        toLng: coords.lng,
      });

      const dispatch = res.data?.dispatch;
      if (!dispatch) return;
      setActiveDispatch(dispatch);
      setRouteCoords(dispatch.route || []);
      setDispatchTimer(dispatch.etaMin);
      toast.success(`${dispatch.ambulanceNumber} dispatched! Live ETA: ${dispatch.etaMin} min`);

      // Animate unit moving along the real OSRM road route coordinates
      if (animRef.current) clearInterval(animRef.current);
      const pts = dispatch.route || [];
      let idx = 0;
      const step = Math.max(1, Math.floor(pts.length / 24));
      animRef.current = setInterval(() => {
        idx = Math.min(pts.length - 1, idx + step);
        const [lat, lng] = pts[idx] || [coords.lat, coords.lng];
        const remainingRatio = Math.max(0, 1 - idx / Math.max(pts.length - 1, 1));
        const eta = Math.max(0, Math.round(dispatch.etaMin * remainingRatio));
        setDispatchTimer(eta);
        setAmbulances((prev) =>
          prev.map((a) =>
            a.id === unit.id
              ? {
                  ...a,
                  status: idx >= pts.length - 1 ? 'arrived' : 'in-transit',
                  currentLocation: { latitude: lat, longitude: lng },
                  etaMin: eta,
                }
              : a
          )
        );
        if (idx >= pts.length - 1) {
          clearInterval(animRef.current);
          toast.info(`${dispatch.ambulanceNumber} has arrived at patient coordinates.`);
        }
      }, 1100);
    } catch {
      toast.error('Failed to dispatch ambulance unit.');
    }
  };

  const handleEmergencyAction = (action) => {
    if (action === 'hospital') navigate('/hospitals');
    else if (action === 'blood') navigate(isAuthenticated ? '/blood-requests' : '/login');
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="bg-[#0A0B0D] text-white rounded-[32px] p-7 md:p-9 border border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EF233C]/20 text-red-300 text-xs font-bold uppercase tracking-widest mb-3">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              24/7 Live EMS Dispatch &amp; Routing
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline">
              Emergency Triage &amp; Ambulance Tracker
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Powered by free OpenStreetMap stations and real OSRM road route tracking — zero API key fees.
            </p>
          </div>
          <a
            href="tel:102"
            className="px-6 py-3.5 rounded-full bg-[#EF233C] hover:bg-red-700 text-white text-sm font-bold flex items-center gap-2 shrink-0"
          >
            <Phone className="w-4 h-4" /> Call Ambulance (102)
          </a>
        </div>

        {/* Active Dispatch Banner */}
        {activeDispatch && (
          <div className="rounded-[24px] bg-[#0F2958] text-white p-5 flex flex-wrap items-center justify-between gap-4 shadow-xl">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-[#EF233C] flex items-center justify-center animate-pulse">
                <Ambulance className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-extrabold font-headline">
                  {activeDispatch.ambulanceNumber} En Route — {activeDispatch.hospital}
                </div>
                <div className="text-xs text-blue-200 flex items-center gap-2 mt-0.5">
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{activeDispatch.distanceKm} km • {activeDispatch.routeSource}</span>
                </div>
              </div>
            </div>
            <div className="px-4 py-2 rounded-full bg-white/15 text-sm font-extrabold flex items-center gap-2 tabular-nums">
              <Clock className="w-4 h-4 text-[#38BDF8]" />
              {dispatchTimer === 0 ? 'Arrived' : `${dispatchTimer} min ETA`}
            </div>
          </div>
        )}

        {/* Live Map + Nearby Ambulance Units */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white rounded-[28px] border border-slate-200/70 p-3 shadow-sm">
            <MapComponent
              hospitals={hospitals}
              ambulances={ambulances}
              center={coords}
              routeCoords={routeCoords}
              onDispatchAmbulance={handleDispatch}
              height="440px"
            />
          </div>

          <div className="lg:col-span-4 bg-white rounded-[28px] border border-slate-200/70 p-5 shadow-sm flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-extrabold font-headline flex items-center gap-2">
                <Ambulance className="w-4 h-4 text-[#EF233C]" />
                Nearby EMS Units ({ambulances.length})
              </h2>
              <span className="text-[10px] font-bold text-emerald-600 uppercase">Live</span>
            </div>

            <div className="space-y-3 overflow-y-auto max-h-[380px] pr-1">
              {ambulances.length > 0 ? (
                ambulances.map((unit) => (
                  <div key={unit.id} className="rounded-2xl bg-[#F4F5F7] p-4 border border-slate-200/60 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#111315]">{unit.ambulanceNumber}</div>
                        <div className="text-[11px] text-slate-500 truncate">{unit.hospital}</div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                          unit.status === 'available'
                            ? 'bg-emerald-50 text-emerald-700'
                            : unit.status === 'in-transit'
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {unit.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>{unit.vehicleType || 'ALS Unit'}</span>
                      <span className="font-bold tabular-nums">{unit.distanceKm} km • ~{unit.etaMin}m</span>
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleDispatch(unit)}
                        disabled={unit.status === 'in-transit'}
                        className="flex-1 py-2 rounded-full bg-[#EF233C] hover:bg-red-700 disabled:bg-slate-300 text-white text-[11px] font-semibold transition-colors"
                      >
                        {unit.status === 'in-transit' ? 'Dispatched' : 'Dispatch Live'}
                      </button>
                      <a
                        href={`tel:${unit.driverPhone || '102'}`}
                        className="px-3 py-2 rounded-full bg-white border border-slate-200 text-[11px] font-semibold text-[#111315] flex items-center gap-1"
                      >
                        <Phone className="w-3 h-3" /> Call
                      </a>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 text-center py-10">
                  Loading nearby OpenStreetMap emergency ambulance stations...
                </div>
              )}
            </div>
          </div>
        </div>

        <EmergencyPanel onEmergency={handleEmergencyAction} location={{ latitude: coords.lat, longitude: coords.lng }} />

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Ambulance', number: '102', tone: 'text-[#EF233C]' },
            { label: 'Police', number: '100', tone: 'text-[#0066FF]' },
            { label: 'Fire Rescue', number: '101', tone: 'text-amber-600' },
            { label: 'Disaster Desk', number: '1070', tone: 'text-[#0D7377]' },
          ].map((s) => (
            <a key={s.label} href={`tel:${s.number}`} className="bg-white rounded-[24px] border border-slate-200/70 p-6 text-center hover:border-[#0066FF] transition-all">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{s.label}</div>
              <div className={`text-3xl font-extrabold font-headline mt-2 tabular-nums ${s.tone}`}>{s.number}</div>
            </a>
          ))}
        </div>

        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2 mb-5">
            <MapPin className="w-5 h-5 text-[#EF233C]" />
            <h2 className="text-xl font-extrabold font-headline">Nearest Emergency Hospitals ({hospitals.slice(0, 3).length})</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {hospitals.slice(0, 3).map((h) => (
              <HospitalCard key={h.id} hospital={h} userLocation={{ latitude: coords.lat, longitude: coords.lng }} />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-sm font-bold text-[#EF233C]">
            <Droplets className="w-5 h-5" />
            <span>Need urgent blood units? Connect to donors &amp; hospital blood banks.</span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => navigate('/blood-donors')} className="btn-danger text-xs">Find Donors</button>
            <button type="button" onClick={() => navigate('/blood-requests')} className="btn-primary text-xs">Blood Requests</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Emergency;

import React, { useContext, useEffect, useState, useRef } from 'react';
import { RefreshCw, Search, MapPin, Navigation, Radio, Clock, AlertCircle, Building2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { LocationContext } from '../context/LocationContext.jsx';
import MapComponent from '../components/MapComponent.jsx';
import HospitalCard from '../components/HospitalCard.jsx';
import { liveMapService } from '../services/api.js';

const DEFAULT_COORDS = { lat: 28.6139, lng: 77.209, label: 'New Delhi (Default)' };

const Hospitals = () => {
  const { location, getLocation } = useContext(LocationContext);
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [cityQuery, setCityQuery] = useState('');
  const [hospitals, setHospitals] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [showPharmacies, setShowPharmacies] = useState(true);
  const [ambulances, setAmbulances] = useState([]);
  const [sourceLabel, setSourceLabel] = useState('OpenStreetMap Live');
  const [lastUpdated, setLastUpdated] = useState(null);
  const [sseConnected, setSseConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [radius, setRadius] = useState(5000);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeCoords, setRouteCoords] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const esRef = useRef(null);

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      setCoords({
        lat: location.latitude,
        lng: location.longitude,
        label: `GPS (${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)})`,
      });
    }
  }, [location.latitude, location.longitude]);

  useEffect(() => {
    fetchLiveFacilities(coords.lat, coords.lng, radius);
  }, [coords.lat, coords.lng, radius]);

  // Real-time Server-Sent Events subscription for live bed/ICU updates
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const es = new EventSource(`${apiBase}/hospitals/stream`);
    esRef.current = es;

    es.onopen = () => setSseConnected(true);
    es.onerror = () => setSseConnected(false);
    es.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'availability_update' && msg.payload?.id) {
          setHospitals((prev) =>
            prev.map((h) =>
              String(h.id) === String(msg.payload.id)
                ? { ...h, ...msg.payload, availabilityVerified: true }
                : h
            )
          );
          setLastUpdated(new Date().toLocaleTimeString());
          toast.info(`Live bed update received for facility ${msg.payload.id}`);
        }
      } catch {
        // ignore heartbeat parse
      }
    };

    return () => {
      es.close();
      setSseConnected(false);
    };
  }, []);

  const fetchLiveFacilities = async (lat, lng, r) => {
    try {
      setLoading(true);
      setError(null);
      const [hRes, aRes, pRes] = await Promise.all([
        liveMapService.getHospitals(lat, lng, r),
        liveMapService.getAmbulances(lat, lng, Math.max(r, 8000)),
        liveMapService.getPharmacies(lat, lng, r),
      ]);
      setHospitals(hRes.data.hospitals || []);
      setAmbulances(aRes.data.ambulances || []);
      setPharmacies(pRes.data.pharmacies || []);
      setSourceLabel(hRes.data.source || 'OpenStreetMap Live');
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load live hospital directory.');
    } finally {
      setLoading(false);
    }
  };

  const handleCitySearch = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    try {
      setLoading(true);
      const res = await liveMapService.geocode(cityQuery.trim());
      const first = res.data?.places?.[0];
      if (!first) {
        toast.warning('Location not found. Try a city or landmark name.');
        setLoading(false);
        return;
      }
      setCoords({ lat: first.lat, lng: first.lng, label: first.displayName.split(',').slice(0, 2).join(', ') });
      setRouteCoords([]);
      setRouteInfo(null);
    } catch {
      toast.error('Geocoding search failed');
      setLoading(false);
    }
  };

  const handleRouteToHospital = async (hospital) => {
    try {
      setSelectedHospital(hospital);
      const res = await liveMapService.getRoute(coords.lat, coords.lng, hospital.lat, hospital.lng);
      const r = res.data?.route;
      if (r?.coordinates) {
        setRouteCoords(r.coordinates);
        setRouteInfo(r);
        toast.success(`Route ready: ${r.distanceKm} km (~${r.durationMin} min drive)`);
      }
    } catch {
      toast.error('Could not compute road route.');
    }
  };

  const totalBedsReady = hospitals.reduce((acc, h) => acc + (h.availableBeds || 0), 0);
  const totalIcuReady = hospitals.reduce((acc, h) => acc + (h.icuAvailable || 0), 0);

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Header + Live Status Strip */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold uppercase tracking-wider text-[#0066FF]">
                <Radio className={`w-3 h-3 ${sseConnected ? 'text-emerald-500 animate-pulse' : 'text-amber-500'}`} />
                {sseConnected ? 'SSE Live Feed Active' : 'Connecting Live Feed'}
              </span>
              <span className="text-[11px] font-semibold text-slate-500">
                {sourceLabel}
              </span>
              {lastUpdated && (
                <span className="text-[11px] text-slate-400">• Updated {lastUpdated}</span>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315]">
              Real-Time Hospital &amp; Ambulance Map
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#0066FF]" />
              <span>Showing real facilities near <strong>{coords.label}</strong></span>
            </p>
          </div>

          {/* Free Nominatim City Search + Radius + Refresh */}
          <form onSubmit={handleCitySearch} className="flex flex-wrap items-center gap-2 bg-white rounded-full p-1.5 border border-slate-200 shadow-sm">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search any city (e.g. Bengaluru, London)..."
                className="pl-9 pr-3 py-1.5 w-56 sm:w-64 bg-[#F4F5F7] rounded-full text-xs border-0 focus:ring-2 focus:ring-[#0066FF]/20"
              />
            </div>
            <select
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value, 10))}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] border-0 text-xs font-semibold"
            >
              <option value={3000}>3 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
              <option value={25000}>25 km</option>
            </select>
            <button type="submit" className="px-4 py-1.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold transition-colors">
              Search
            </button>
            <button
              type="button"
              onClick={() => fetchLiveFacilities(coords.lat, coords.lng, radius)}
              title="Refresh Live Data"
              className="w-8 h-8 rounded-full bg-[#0066FF] text-white flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </form>
        </div>

        {/* Live Telemetry Summary Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-[22px] border border-slate-200/70 p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">Live Hospitals Found</div>
            <div className="text-2xl font-extrabold font-headline text-[#111315] tabular-nums mt-1">
              {hospitals.length}
            </div>
          </div>
          <div className="bg-white rounded-[22px] border border-slate-200/70 p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">Area Beds (Est. / Verified)</div>
            <div className="text-2xl font-extrabold font-headline text-[#0066FF] tabular-nums mt-1">
              ~{totalBedsReady}
            </div>
          </div>
          <div className="bg-white rounded-[22px] border border-slate-200/70 p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-500">ICU Open (Est. / Verified)</div>
            <div className="text-2xl font-extrabold font-headline text-[#0D7377] tabular-nums mt-1">
              ~{totalIcuReady}
            </div>
          </div>
          <div className="bg-[#0A0B0D] text-white rounded-[22px] p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400">Nearby EMS Units</div>
            <div className="text-2xl font-extrabold font-headline text-white tabular-nums mt-1">
              {ambulances.filter((a) => a.status === 'available').length} / {ambulances.length}
            </div>
          </div>
        </div>

        {/* Active OSRM Route Banner */}
        {routeInfo && selectedHospital && (
          <div className="rounded-2xl bg-[#0F2958] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3">
              <Navigation className="w-5 h-5 text-[#38BDF8]" />
              <div>
                <div className="text-xs font-bold">Route to {selectedHospital.name}</div>
                <div className="text-[11px] text-blue-200">
                  {routeInfo.distanceKm} km via {routeInfo.source}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-bold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> ~{routeInfo.durationMin} min ETA
              </span>
              <button
                type="button"
                onClick={() => {
                  setRouteCoords([]);
                  setRouteInfo(null);
                  setSelectedHospital(null);
                }}
                className="text-xs underline text-blue-200 hover:text-white"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Data Transparency Strip */}
        <div className="rounded-2xl bg-amber-50/90 border border-amber-200/80 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>Live vs Estimated Data:</strong> Hospital names, addresses, map pins, emergency tags, and road routes are <strong>real live data from OpenStreetMap + OSRM</strong> (no API key required). Because OpenStreetMap does not publish live bed occupancy, bed/ICU numbers marked <strong>Est. (~)</strong> are simulated estimates — only facilities badged <strong>Verified Live</strong> reflect real hospital admin updates via SSE/DB.
          </span>
        </div>

        {/* Free Interactive Leaflet OpenStreetMap */}
        <div className="bg-white rounded-[28px] border border-slate-200/70 p-3 shadow-sm space-y-2">
          <div className="flex items-center justify-between px-2 pt-1">
            <span className="text-xs font-bold text-[#111315]">
              Showing {hospitals.length} Hospitals • {showPharmacies ? pharmacies.length : 0} Pharmacies • {ambulances.length} EMS Units
            </span>
            <button
              type="button"
              onClick={() => setShowPharmacies((v) => !v)}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-colors ${
                showPharmacies ? 'bg-[#0D7377] text-white' : 'bg-[#F4F5F7] text-slate-600'
              }`}
            >
              {showPharmacies ? 'Rx Pharmacies: ON' : 'Rx Pharmacies: OFF'}
            </button>
          </div>
          <MapComponent
            hospitals={hospitals}
            pharmacies={showPharmacies ? pharmacies : []}
            ambulances={ambulances}
            center={{ lat: coords.lat, lng: coords.lng }}
            routeCoords={routeCoords}
            onSelectHospital={handleRouteToHospital}
            height="460px"
          />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-2 text-xs font-semibold text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Real Hospitals Grid */}
        <div>
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="w-5 h-5 text-[#0066FF]" />
            <h2 className="text-xl font-extrabold font-headline">
              Nearby Hospitals ({hospitals.length})
            </h2>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-64 bg-white rounded-[24px] animate-pulse" />
              ))}
            </div>
          ) : hospitals.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {hospitals.map((hospital) => (
                <HospitalCard
                  key={hospital.id}
                  hospital={hospital}
                  userLocation={{ latitude: coords.lat, longitude: coords.lng }}
                  onRoute={handleRouteToHospital}
                />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-[24px] border border-slate-200/70 p-10 text-center text-xs text-slate-500">
              No facilities returned for this radius. Try expanding the radius to 10 km or searching another city.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Hospitals;

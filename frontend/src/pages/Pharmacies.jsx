import React, { useContext, useEffect, useState } from 'react';
import { RefreshCw, Pill, Search, MapPin } from 'lucide-react';
import { toast } from 'react-toastify';
import { LocationContext } from '../context/LocationContext.jsx';
import PharmacyCard from '../components/PharmacyCard.jsx';
import MapComponent from '../components/MapComponent.jsx';
import { liveMapService } from '../services/api.js';

const DEFAULT_COORDS = { lat: 28.6139, lng: 77.209, label: 'New Delhi (Default)' };

const Pharmacies = () => {
  const { location, getLocation } = useContext(LocationContext);
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [cityQuery, setCityQuery] = useState('');
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [radius, setRadius] = useState(5000);
  const [source, setSource] = useState('OpenStreetMap Live');

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      setCoords({ lat: location.latitude, lng: location.longitude, label: 'Current GPS' });
    }
  }, [location.latitude, location.longitude]);

  useEffect(() => {
    fetchPharmacies(coords.lat, coords.lng, radius);
  }, [coords.lat, coords.lng, radius]);

  const fetchPharmacies = async (lat, lng, r) => {
    try {
      setLoading(true);
      const response = await liveMapService.getPharmacies(lat, lng, r);
      setPharmacies(response.data.pharmacies || []);
      setSource(response.data.source || 'OpenStreetMap Live');
    } catch {
      toast.error('Failed to load live pharmacies');
    } finally {
      setLoading(false);
    }
  };

  const handleCitySearch = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    try {
      const res = await liveMapService.geocode(cityQuery.trim());
      const first = res.data?.places?.[0];
      if (!first) return toast.warning('City not found');
      setCoords({ lat: first.lat, lng: first.lng, label: first.displayName.split(',').slice(0, 2).join(', ') });
    } catch {
      toast.error('Geocoding failed');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D7377]">
              {source}
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline mt-1">
              Nearby Pharmacies
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1 mt-1">
              <MapPin className="w-3.5 h-3.5 text-[#0D7377]" /> {coords.label}
            </p>
          </div>

          <form onSubmit={handleCitySearch} className="flex flex-wrap items-center gap-2 bg-white rounded-full p-1.5 border border-slate-200 shadow-sm">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search any city..."
                className="pl-9 pr-3 py-1.5 w-48 bg-[#F4F5F7] rounded-full text-xs border-0"
              />
            </div>
            <select
              value={radius}
              onChange={(e) => setRadius(parseInt(e.target.value, 10))}
              className="px-3 py-1.5 rounded-full bg-[#F4F5F7] border-0 text-xs font-semibold"
            >
              <option value={2000}>2 km</option>
              <option value={5000}>5 km</option>
              <option value={10000}>10 km</option>
              <option value={25000}>25 km</option>
            </select>
            <button type="submit" className="px-4 py-1.5 rounded-full bg-[#111315] text-white text-xs font-semibold">
              Search
            </button>
            <button
              type="button"
              onClick={() => fetchPharmacies(coords.lat, coords.lng, radius)}
              className="w-8 h-8 rounded-full bg-[#0D7377] text-white flex items-center justify-center"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </form>
        </div>

        <div className="bg-white rounded-[28px] border border-slate-200/70 p-3 shadow-sm">
          <MapComponent pharmacies={pharmacies} center={{ lat: coords.lat, lng: coords.lng }} height="380px" />
        </div>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => <div key={i} className="h-56 bg-white rounded-[24px] animate-pulse" />)}
          </div>
        ) : pharmacies.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {pharmacies.map((pharmacy) => (
              <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} userLocation={{ latitude: coords.lat, longitude: coords.lng }} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] border border-slate-200/70 p-12 text-center space-y-3">
            <Pill className="w-8 h-8 text-[#0D7377] mx-auto" />
            <p className="text-xs text-slate-500">No pharmacies returned for this radius.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Pharmacies;

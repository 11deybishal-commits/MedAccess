import React, { useContext, useEffect, useState } from 'react';
import { Loader2, Building2, Pill, MapPin } from 'lucide-react';
import { LocationContext } from '../context/LocationContext.jsx';
import MapComponent from '../components/MapComponent.jsx';
import HospitalCard from '../components/HospitalCard.jsx';
import PharmacyCard from '../components/PharmacyCard.jsx';
import { hospitalService, pharmacyService } from '../services/authService.js';

const Dashboard = () => {
  const { location, getLocation } = useContext(LocationContext);
  const [hospitals, setHospitals] = useState([]);
  const [pharmacies, setPharmacies] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!location.latitude || !location.longitude) getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) fetchNearbyFacilities();
  }, [location.latitude, location.longitude]);

  const fetchNearbyFacilities = async () => {
    try {
      setLoading(true);
      const [hospitalsRes, pharmaciesRes] = await Promise.all([
        hospitalService.getNearbyHospitals(location.latitude, location.longitude),
        pharmacyService.getNearbyPharmacies(location.latitude, location.longitude),
      ]);
      setHospitals(hospitalsRes.data.hospitals || []);
      setPharmacies(pharmaciesRes.data.pharmacies || []);
    } catch (error) {
      console.error('Error fetching facilities:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              Geolocation Network
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315] mt-1">
              Healthcare Facility Dashboard
            </h1>
          </div>
          {loading && <Loader2 className="w-5 h-5 animate-spin text-[#0066FF]" />}
        </div>

        {location.latitude && location.longitude && (
          <div className="bg-white rounded-[28px] border border-slate-200/70 p-5 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold font-headline mb-4">
              <MapPin className="w-4 h-4 text-[#0066FF]" />
              <span>Live Facility Map</span>
            </div>
            <MapComponent
              hospitals={hospitals}
              pharmacies={pharmacies}
              center={{ lat: location.latitude, lng: location.longitude }}
            />
          </div>
        )}

        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <Building2 className="w-5 h-5 text-[#0066FF]" />
            <h2 className="text-xl font-extrabold font-headline">
              Nearby Hospitals ({hospitals.length})
            </h2>
          </div>
          {hospitals.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {hospitals.map((hospital) => (
                <HospitalCard key={hospital.id} hospital={hospital} userLocation={location} />
              ))}
            </div>
          ) : (
            <div className="bg-[#F4F5F7] p-8 rounded-2xl text-center text-xs text-slate-500">
              Enable location access to list nearby hospitals.
            </div>
          )}
        </div>

        <div className="bg-white rounded-[28px] border border-slate-200/70 p-6 md:p-8 shadow-sm">
          <div className="flex items-center gap-2.5 mb-6">
            <Pill className="w-5 h-5 text-[#0D7377]" />
            <h2 className="text-xl font-extrabold font-headline">
              Nearby Pharmacies ({pharmacies.length})
            </h2>
          </div>
          {pharmacies.length > 0 ? (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {pharmacies.map((pharmacy) => (
                <PharmacyCard key={pharmacy.id} pharmacy={pharmacy} userLocation={location} />
              ))}
            </div>
          ) : (
            <div className="bg-[#F4F5F7] p-8 rounded-2xl text-center text-xs text-slate-500">
              No pharmacies found in your area yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

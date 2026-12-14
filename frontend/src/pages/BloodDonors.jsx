import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Droplets, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import DonorCard from '../components/DonorCard.jsx';
import { donorService } from '../services/authService.js';

const BloodDonors = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [donors, setDonors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bloodGroup, setBloodGroup] = useState('');
  const [filterCity, setFilterCity] = useState('');
  const [hasRegistered, setHasRegistered] = useState(false);

  useEffect(() => {
    fetchDonors();
    checkDonorStatus();
  }, []);

  useEffect(() => {
    if (bloodGroup || filterCity) {
      searchDonors();
    } else {
      fetchDonors();
    }
  }, [bloodGroup, filterCity]);

  const fetchDonors = async () => {
    try {
      setLoading(true);
      const response = await donorService.getAllDonors();
      setDonors(response.data.donors || []);
    } catch {
      toast.error('Failed to fetch donors');
    } finally {
      setLoading(false);
    }
  };

  const searchDonors = async () => {
    try {
      setLoading(true);
      const response = await donorService.searchDonors({ bloodGroup, city: filterCity });
      setDonors(response.data.donors || []);
    } catch {
      toast.error('Failed to search donors');
    } finally {
      setLoading(false);
    }
  };

  const checkDonorStatus = async () => {
    if (!isAuthenticated) return;
    try {
      await donorService.getMyProfile();
      setHasRegistered(true);
    } catch {
      setHasRegistered(false);
    }
  };

  const handleContactDonor = (donor) => {
    const message = `Hi ${donor.name}, I would like to request blood type ${donor.bloodGroup}. Please contact me.`;
    window.open(`https://wa.me/${donor.phone}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#EF233C] flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5" /> Donor Network
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline mt-1">Blood Donors</h1>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => navigate('/blood-donor-form')}
              className="px-5 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>{hasRegistered ? 'Update Donor Profile' : 'Register as Donor'}</span>
            </button>
          )}
        </div>

        <div className="bg-white rounded-[24px] border border-slate-200/70 p-4 grid grid-cols-1 md:grid-cols-3 gap-3 shadow-sm">
          <select value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value)} className="input-field">
            <option value="">All Blood Groups</option>
            {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
          <input
            type="text"
            value={filterCity}
            onChange={(e) => setFilterCity(e.target.value)}
            placeholder="Filter by city..."
            className="input-field"
          />
          <button
            type="button"
            onClick={() => {
              setBloodGroup('');
              setFilterCity('');
              fetchDonors();
            }}
            className="rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-xs font-semibold text-[#111315] py-2.5"
          >
            Clear Filters
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#0066FF] animate-spin" />
          </div>
        ) : donors.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {donors.map((donor) => (
              <DonorCard key={donor.id || donor._id} donor={donor} onContact={handleContactDonor} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] border border-slate-200/70 p-12 text-center text-xs text-slate-500">
            No blood donors match the selected filters.
          </div>
        )}
      </div>
    </div>
  );
};

export default BloodDonors;

import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import ResourceCard from '../components/ResourceCard.jsx';
import { resourceService } from '../services/authService.js';

const ReportResource = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    fetchResources();
  }, [isAuthenticated]);

  useEffect(() => {
    if (typeFilter) {
      searchResources();
    } else if (isAuthenticated) {
      fetchResources();
    }
  }, [typeFilter]);

  const fetchResources = async () => {
    try {
      setLoading(true);
      const response = await resourceService.getVerifiedResources();
      setResources(response.data.resources || []);
    } catch {
      toast.error('Failed to fetch resources');
    } finally {
      setLoading(false);
    }
  };

  const searchResources = async () => {
    try {
      setLoading(true);
      const response = await resourceService.getVerifiedResources({ type: typeFilter });
      setResources(response.data.resources || []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              Community Inventory
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline mt-1">
              Medical Resource Center
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resource-form')}
            className="px-5 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Report Resource</span>
          </button>
        </div>

        <div className="bg-white rounded-[24px] border border-slate-200/70 p-4 flex flex-wrap items-center gap-3 shadow-sm">
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input-field max-w-xs">
            <option value="">All Resources</option>
            <option value="oxygen">Oxygen Available</option>
            <option value="icuBeds">ICU Beds</option>
            <option value="blood">Blood Available</option>
            <option value="medicalSupplies">Medical Supplies</option>
            <option value="camp">Medical Camp</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setTypeFilter('');
              fetchResources();
            }}
            className="px-5 py-2.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-xs font-semibold ml-auto"
          >
            Clear Filters
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#0066FF] animate-spin" />
          </div>
        ) : resources.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {resources.map((resource) => (
              <ResourceCard key={resource.id || resource._id} resource={resource} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] border border-slate-200/70 p-12 text-center text-xs text-slate-500">
            No resources reported yet.
          </div>
        )}
      </div>
    </div>
  );
};

export default ReportResource;

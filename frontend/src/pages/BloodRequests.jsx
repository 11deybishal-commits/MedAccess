import React, { useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import BloodRequestCard from '../components/BloodRequestCard.jsx';
import { bloodRequestService } from '../services/authService.js';

const BloodRequests = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useContext(AuthContext);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [bloodGroup, setBloodGroup] = useState('');
  const [urgency, setUrgency] = useState('');

  useEffect(() => {
    fetchRequests();
  }, []);

  useEffect(() => {
    if (bloodGroup || urgency) {
      searchRequests();
    } else {
      fetchRequests();
    }
  }, [bloodGroup, urgency]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const response = await bloodRequestService.getRequests();
      setRequests(response.data.requests || []);
    } catch {
      toast.error('Failed to fetch blood requests');
    } finally {
      setLoading(false);
    }
  };

  const searchRequests = async () => {
    try {
      setLoading(true);
      const response = await bloodRequestService.getRequests({ bloodGroup, urgency });
      setRequests(response.data.requests || []);
    } catch {
      toast.error('Failed to search requests');
    } finally {
      setLoading(false);
    }
  };

  const handleContact = (request) => {
    const message = `I can help with blood type ${request.bloodGroup}`;
    window.open(`https://wa.me/${request.contact}?text=${encodeURIComponent(message)}`, '_blank');
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#EF233C] flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5" /> Urgent Requirements
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline mt-1">Blood Requests</h1>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => navigate('/blood-request-form')}
              className="px-5 py-2.5 rounded-full bg-[#EF233C] hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Create Request</span>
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
          <select value={urgency} onChange={(e) => setUrgency(e.target.value)} className="input-field">
            <option value="">All Urgency Levels</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button
            type="button"
            onClick={() => {
              setBloodGroup('');
              setUrgency('');
              fetchRequests();
            }}
            className="rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-xs font-semibold text-[#111315] py-2.5"
          >
            Clear Filters
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#EF233C] animate-spin" />
          </div>
        ) : requests.length > 0 ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {requests.map((req) => (
              <BloodRequestCard key={req.id || req._id} request={req} onContact={() => handleContact(req)} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-[24px] border border-slate-200/70 p-12 text-center text-xs text-slate-500">
            No active blood requests found.
          </div>
        )}
      </div>
    </div>
  );
};

export default BloodRequests;

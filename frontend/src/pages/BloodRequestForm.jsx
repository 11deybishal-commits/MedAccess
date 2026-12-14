import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, MapPin, Phone, Building2, AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { LocationContext } from '../context/LocationContext.jsx';
import { bloodRequestService } from '../services/authService.js';

const BloodRequestForm = () => {
  const navigate = useNavigate();
  const { location, getLocation } = useContext(LocationContext);
  const [formData, setFormData] = useState({
    bloodGroup: '',
    hospital: '',
    city: '',
    urgency: 'medium',
    contact: '',
    unitsNeeded: 1,
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.bloodGroup) newErrors.bloodGroup = 'Blood group is required';
    if (!formData.hospital) newErrors.hospital = 'Hospital name is required';
    if (!formData.city) newErrors.city = 'City is required';
    if (!formData.contact) newErrors.contact = 'Contact number is required';
    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    try {
      setLoading(true);
      await bloodRequestService.createRequest({
        ...formData,
        unitsNeeded: parseInt(formData.unitsNeeded, 10),
        latitude: location.latitude,
        longitude: location.longitude,
      });
      toast.success('Blood request created successfully!');
      navigate('/blood-requests');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to create blood request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-[32px] border border-slate-200/70 p-8 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-widest text-[#EF233C]">Urgent Dispatch</span>
        <h1 className="text-3xl font-extrabold font-headline text-[#111315] mt-1 mb-6">
          Create Blood Request
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Droplets className="w-3.5 h-3.5 text-[#EF233C]" /> Blood Group *
              </label>
              <select name="bloodGroup" value={formData.bloodGroup} onChange={handleChange} className="input-field">
                <option value="">Select Blood Group</option>
                {['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
              {errors.bloodGroup && <p className="text-red-600 text-xs mt-1">{errors.bloodGroup}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" /> Urgency
              </label>
              <select name="urgency" value={formData.urgency} onChange={handleChange} className="input-field">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-[#0066FF]" /> Hospital Name *
              </label>
              <input type="text" name="hospital" value={formData.hospital} onChange={handleChange} className="input-field" />
              {errors.hospital && <p className="text-red-600 text-xs mt-1">{errors.hospital}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0066FF]" /> City *
              </label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} className="input-field" />
              {errors.city && <p className="text-red-600 text-xs mt-1">{errors.city}</p>}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">Units Needed</label>
              <input type="number" name="unitsNeeded" min="1" value={formData.unitsNeeded} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0066FF]" /> Contact Number *
              </label>
              <input type="tel" name="contact" value={formData.contact} onChange={handleChange} className="input-field" />
              {errors.contact && <p className="text-red-600 text-xs mt-1">{errors.contact}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Notes</label>
            <textarea name="notes" rows="2" value={formData.notes} onChange={handleChange} className="input-field resize-none" />
          </div>

          <div className="rounded-2xl bg-[#F4F5F7] p-4 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              {location.latitude ? `GPS attached: ${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}` : 'Attach location (optional)'}
            </span>
            {!location.latitude && (
              <button type="button" onClick={getLocation} className="text-[#0066FF] font-semibold hover:underline">
                Enable Location
              </button>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-[#EF233C] hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Submitting...' : 'Create Blood Request'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default BloodRequestForm;

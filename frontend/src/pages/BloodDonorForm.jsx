import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Droplets, MapPin, Phone, Calendar, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { LocationContext } from '../context/LocationContext.jsx';
import { donorService } from '../services/authService.js';

const BloodDonorForm = () => {
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const { location, getLocation } = useContext(LocationContext);
  const [formData, setFormData] = useState({
    bloodGroup: '',
    city: user?.city || '',
    phone: user?.phone || '',
    lastDonationDate: '',
    availability: true,
    address: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.bloodGroup) newErrors.bloodGroup = 'Blood group is required';
    if (!formData.city) newErrors.city = 'City is required';
    if (!formData.phone) newErrors.phone = 'Phone is required';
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
      await donorService.registerDonor({
        ...formData,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      toast.success('Successfully registered as blood donor!');
      navigate('/blood-donors');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to register as donor');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-[32px] border border-slate-200/70 p-8 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-widest text-[#EF233C]">Donor Registry</span>
        <h1 className="text-3xl font-extrabold font-headline text-[#111315] mt-1 mb-6">
          Register as Blood Donor
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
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

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0066FF]" /> City *
              </label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="New Delhi" className="input-field" />
              {errors.city && <p className="text-red-600 text-xs mt-1">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-[#0066FF]" /> Phone *
              </label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-field" />
              {errors.phone && <p className="text-red-600 text-xs mt-1">{errors.phone}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Address</label>
            <textarea name="address" value={formData.address} onChange={handleChange} rows="2" className="input-field resize-none" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#0066FF]" /> Last Donation Date
            </label>
            <input type="date" name="lastDonationDate" value={formData.lastDonationDate} onChange={handleChange} className="input-field" />
          </div>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-slate-700 cursor-pointer">
            <input type="checkbox" name="availability" checked={formData.availability} onChange={handleChange} className="rounded text-[#0066FF]" />
            <span>I am currently available to donate blood</span>
          </label>

          <div className="rounded-2xl bg-[#F4F5F7] p-4 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              {location.latitude ? `Location: ${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}` : 'Share GPS location (optional)'}
            </span>
            {!location.latitude && (
              <button type="button" onClick={getLocation} className="text-[#0066FF] font-semibold hover:underline">
                Enable Location
              </button>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-[#EF233C] hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Registering...' : 'Register as Donor'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default BloodDonorForm;

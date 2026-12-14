import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, MapPin, Phone, Building2, Info, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { LocationContext } from '../context/LocationContext.jsx';
import { resourceService } from '../services/authService.js';

const ResourceForm = () => {
  const navigate = useNavigate();
  const { location, getLocation } = useContext(LocationContext);
  const [formData, setFormData] = useState({
    type: '',
    address: '',
    city: '',
    quantity: '',
    contact: '',
    notes: '',
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const resourceTypes = [
    { value: 'oxygen', label: 'Oxygen Available' },
    { value: 'icuBeds', label: 'ICU Beds' },
    { value: 'blood', label: 'Blood Available' },
    { value: 'medicalSupplies', label: 'Medical Supplies' },
    { value: 'camp', label: 'Medical Camp' },
  ];

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.type) newErrors.type = 'Resource type is required';
    if (!formData.address) newErrors.address = 'Address is required';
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
      await resourceService.reportResource({
        ...formData,
        latitude: location.latitude,
        longitude: location.longitude,
      });
      toast.success('Resource reported successfully!');
      navigate('/report-resource');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to report resource');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] pt-24 pb-16 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-[32px] border border-slate-200/70 p-8 shadow-sm">
        <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">Community Resource</span>
        <h1 className="text-3xl font-extrabold font-headline text-[#111315] mt-1 mb-6">
          Report Medical Resource
        </h1>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <UploadCloud className="w-3.5 h-3.5 text-[#0066FF]" /> Resource Type *
            </label>
            <select name="type" value={formData.type} onChange={handleChange} className="input-field">
              <option value="">Select Resource Type</option>
              {resourceTypes.map((rt) => (
                <option key={rt.value} value={rt.value}>{rt.label}</option>
              ))}
            </select>
            {errors.type && <p className="text-red-600 text-xs mt-1">{errors.type}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5 text-[#0066FF]" /> Address *
            </label>
            <textarea name="address" rows="2" value={formData.address} onChange={handleChange} className="input-field resize-none" />
            {errors.address && <p className="text-red-600 text-xs mt-1">{errors.address}</p>}
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#0066FF]" /> City *
              </label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} className="input-field" />
              {errors.city && <p className="text-red-600 text-xs mt-1">{errors.city}</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#0066FF]" /> Quantity
              </label>
              <input type="text" name="quantity" value={formData.quantity} onChange={handleChange} placeholder="e.g. 20 units" className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#0066FF]" /> Contact Number *
            </label>
            <input type="tel" name="contact" value={formData.contact} onChange={handleChange} className="input-field" />
            {errors.contact && <p className="text-red-600 text-xs mt-1">{errors.contact}</p>}
          </div>

          <div className="rounded-2xl bg-[#F4F5F7] p-4 flex items-center justify-between text-xs">
            <span className="text-slate-600">
              {location.latitude ? `Location: ${location.latitude.toFixed(3)}, ${location.longitude.toFixed(3)}` : 'Attach location (optional)'}
            </span>
            {!location.latitude && (
              <button type="button" onClick={getLocation} className="text-[#0066FF] font-semibold hover:underline">
                Enable Location
              </button>
            )}
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors">
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{loading ? 'Reporting...' : 'Report Resource'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResourceForm;

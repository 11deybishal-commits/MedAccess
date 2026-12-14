import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';
import { Pill } from 'lucide-react';

const PharmacyRegister = () => {
  const [formData, setFormData] = useState({
    pharmacyName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    address: '',
    city: '',
    walletAddress: '',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!formData.pharmacyName || !formData.email || !formData.password || !formData.phone) {
      toast.error('Please fill all required fields');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    try {
      setLoading(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await axios.post(`${apiUrl}/pharmacies/register`, {
        pharmacyName: formData.pharmacyName,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        address: formData.address,
        city: formData.city,
        walletAddress: formData.walletAddress,
      });
      if (response.data.success) {
        toast.success('Registration successful! Please login.');
        navigate('/pharmacy-login');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-4 py-10">
      <div className="w-full max-w-lg bg-white rounded-[32px] border border-slate-200/80 shadow-xl overflow-hidden">
        <div className="bg-[#0D7377] text-white p-7 flex items-center gap-4">
          <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
            <Pill className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold font-headline">Register Pharmacy</h1>
            <p className="text-teal-100 text-xs">Join the MedAccess M+ dispensary network</p>
          </div>
        </div>

        <form onSubmit={handleRegister} className="p-7 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Pharmacy Name *</label>
              <input type="text" name="pharmacyName" value={formData.pharmacyName} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
              <input type="email" name="email" value={formData.email} onChange={handleChange} className="input-field" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
              <input type="tel" name="phone" value={formData.phone} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">City</label>
              <input type="text" name="city" value={formData.city} onChange={handleChange} className="input-field" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
            <input type="text" name="address" value={formData.address} onChange={handleChange} className="input-field" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Password *</label>
              <input type="password" name="password" value={formData.password} onChange={handleChange} className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm Password *</label>
              <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className="input-field" />
            </div>
          </div>

          <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-[#111315] hover:bg-[#0D7377] text-white text-sm font-semibold transition-colors">
            {loading ? 'Registering...' : 'Register Pharmacy'}
          </button>

          <div className="text-center text-xs text-slate-500 pt-2">
            Already registered?{' '}
            <button type="button" onClick={() => navigate('/pharmacy-login')} className="text-[#0D7377] font-semibold hover:underline">
              Sign in
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PharmacyRegister;

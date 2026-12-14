import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import axios from 'axios';
import { Pill, ArrowUpRight } from 'lucide-react';

const PharmacyLogin = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      toast.error('Please fill all fields');
      return;
    }

    try {
      setLoading(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const response = await axios.post(`${apiUrl}/pharmacies/login`, formData);
      if (response.data.success) {
        localStorage.setItem('pharmacy_token', response.data.token);
        localStorage.setItem('pharmacy_id', response.data.pharmacyId);
        localStorage.setItem('pharmacy_name', response.data.pharmacyName);
        toast.success('Login successful!');
        navigate('/pharmacy-admin');
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[32px] border border-slate-200/80 shadow-xl overflow-hidden">
        <div className="bg-[#0D7377] text-white p-8">
          <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center mb-4">
            <Pill className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-extrabold font-headline">Pharmacy Portal</h1>
          <p className="text-teal-100 text-xs mt-1">Sign in to manage dispensary inventory &amp; orders</p>
        </div>

        <form onSubmit={handleLogin} className="p-8 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Address</label>
            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="pharmacy@example.com" className="input-field" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
            <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="input-field" />
          </div>

          <button type="submit" disabled={loading} className="w-full py-2.5 pl-5 pr-2 rounded-full bg-[#111315] hover:bg-[#0D7377] text-white text-sm font-semibold flex items-center justify-between transition-colors">
            <span>{loading ? 'Signing in...' : 'Login'}</span>
            <span className="w-8 h-8 rounded-full bg-[#0D7377] flex items-center justify-center">
              <ArrowUpRight className="w-4 h-4" />
            </span>
          </button>

          <div className="pt-4 border-t border-slate-200/70 flex items-center justify-between text-xs">
            <button type="button" onClick={() => navigate('/')} className="text-slate-500 hover:text-[#111315]">
              ← Back to Home
            </button>
            <button type="button" onClick={() => navigate('/pharmacy-register')} className="text-[#0D7377] font-semibold hover:underline">
              Register Pharmacy
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PharmacyLogin;

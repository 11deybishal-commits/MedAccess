import React, { useContext, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Mail, Lock, Phone, MapPin, AlertCircle, ArrowUpRight, ArrowLeft, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/';
  const { login } = useContext(AuthContext);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    city: '',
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
    if (!formData.name) newErrors.name = 'Name is required';
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    if (formData.password.length < 6) newErrors.password = 'Minimum 6 characters';
    if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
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
      const response = await authService.register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone || undefined,
        city: formData.city || undefined,
      });
      const { token, user } = response.data;
      login(user, token);
      toast.success('Account created successfully');
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-4 md:p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-5xl bg-white rounded-[32px] border border-slate-200/80 shadow-[0_24px_60px_rgba(15,23,42,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left Cobalt Blue Panel matching Image 1 */}
        <div className="lg:col-span-5 bg-[#0066FF] text-white p-8 md:p-10 relative overflow-hidden flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-white font-extrabold font-headline text-xl"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
              <span>MedAccess M+</span>
            </button>
          </div>

          <div className="my-6">
            <h2 className="text-4xl font-extrabold font-headline leading-tight">
              Create Your <br /> Clinical Profile
            </h2>
            <p className="text-blue-100 text-xs mt-3 leading-relaxed">
              Join patients and clinicians leveraging interactive 3D anatomy, BioSync diagnostics, and AI disease triage.
            </p>
          </div>

          <div className="flex justify-center">
            <img
              src="/assets/organs/dna-helix-3d.jpg"
              alt="DNA Render"
              className="w-52 h-52 object-cover rounded-3xl shadow-xl"
            />
          </div>

          <div className="pt-6 border-t border-white/20">
            <button
              type="button"
              onClick={() => navigate('/register-hospital')}
              className="w-full py-2.5 px-4 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors"
            >
              Register as Partner Hospital →
            </button>
          </div>
        </div>

        {/* Right Sign Up Form */}
        <div className="lg:col-span-7 p-8 md:p-10">
          <div className="mb-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
          </div>
          <div className="mb-6">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              Onboarding
            </span>
            <h1 className="text-3xl font-extrabold font-headline text-[#111315] mt-1">Sign Up</h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="John Doe" className="input-field !pl-10" />
                </div>
                {errors.name && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.name}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" className="input-field !pl-10" />
                </div>
                {errors.email && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.email}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Phone (Optional)</label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-field !pl-10" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">City (Optional)</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="text" name="city" value={formData.city} onChange={handleChange} placeholder="New Delhi" className="input-field !pl-10" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="password" name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="input-field !pl-10" />
                </div>
                {errors.password && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.password}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5">Confirm Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                  <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" className="input-field !pl-10" />
                </div>
                {errors.confirmPassword && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.confirmPassword}</p>}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 pl-6 pr-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-sm font-semibold flex items-center justify-between transition-colors shadow-lg mt-2 disabled:opacity-50"
            >
              <span>{loading ? 'Creating Account...' : 'Create Account'}</span>
              <span className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </span>
            </button>
          </form>

          <GoogleSignInButton redirectTo={redirectTarget} label="Sign up with Google" />

          <div className="mt-5 pt-4 border-t border-slate-200/70 flex items-center justify-between text-xs">
            <span className="text-slate-500">Already registered?</span>
            <button
              type="button"
              onClick={() => navigate('/login')}
              className="px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200 font-semibold text-[#111315]"
            >
              Sign In
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Register;

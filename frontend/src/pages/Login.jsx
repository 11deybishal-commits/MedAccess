import React, { useContext, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mail, Lock, AlertCircle, ArrowUpRight, ArrowLeft, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';
import GoogleSignInButton from '../components/GoogleSignInButton.jsx';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname || '/';
  const { login } = useContext(AuthContext);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const validateForm = () => {
    const newErrors = {};
    if (!formData.email) newErrors.email = 'Email is required';
    if (!formData.password) newErrors.password = 'Password is required';
    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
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
      const response = await authService.login({
        email: formData.email,
        password: formData.password,
      });
      const { token, user } = response.data;
      login(user, token);
      toast.success('Login successful');
      if (user.role === 'hospital_admin' && redirectTarget === '/') {
        navigate('/hospital-admin', { replace: true });
      } else {
        navigate(redirectTarget, { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || 'Login failed');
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
        {/* Left Cobalt Blue M+ DNA Hero matching Image 1 */}
        <div className="lg:col-span-6 bg-[#0066FF] text-white p-8 md:p-10 relative overflow-hidden flex flex-col justify-between min-h-[380px]">
          <div className="flex items-center justify-between relative z-10">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="flex items-center gap-2 text-white font-extrabold font-headline text-xl"
            >
              <Plus className="w-5 h-5 stroke-[3]" />
              <span>MedAccess M+</span>
            </button>
            <span className="px-3 py-1 rounded-full bg-white/15 text-[11px] font-semibold">
              Clinical Portal
            </span>
          </div>

          <div className="relative z-10 my-6">
            <h2 className="text-4xl font-extrabold font-headline leading-tight">
              Transforming <br /> Healthcare
            </h2>
            <p className="text-blue-100 text-xs mt-2 max-w-xs leading-relaxed">
              Access 3D anatomical nerve dissection, ensemble ML symptom triage, and BioSync lab telemetry.
            </p>
          </div>

          <div className="relative z-10 flex items-center justify-center">
            <div className="relative w-64 h-64 rounded-3xl overflow-hidden">
              <img
                src="/assets/organs/dna-helix-3d.jpg"
                alt="3D DNA Helix"
                className="w-full h-full object-cover rounded-3xl"
              />
              {[
                { top: '28%', left: '62%' },
                { top: '48%', left: '34%' },
                { top: '68%', left: '58%' },
              ].map((dot, idx) => (
                <span
                  key={idx}
                  style={{ top: dot.top, left: dot.left }}
                  className="absolute w-4 h-4 rounded-full bg-white shadow-lg ring-4 ring-white/30"
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Clean Sign In Card */}
        <div className="lg:col-span-6 p-8 md:p-12 flex flex-col justify-center">
          <div className="mb-4">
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
              Patient &amp; Clinician Access
            </span>
            <h1 className="text-3xl font-extrabold font-headline text-[#111315] mt-1">
              Sign In
            </h1>
            {location.state?.from?.pathname && location.state.from.pathname !== '/' && (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-3">
                Please sign in to access <strong>{location.state.from.pathname}</strong>.
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="doctor@mediaccess.com"
                  className="input-field !pl-11"
                />
              </div>
              {errors.email && (
                <div className="flex items-center gap-1.5 text-red-600 text-xs mt-1.5 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.email}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  className="input-field !pl-11"
                />
              </div>
              {errors.password && (
                <div className="flex items-center gap-1.5 text-red-600 text-xs mt-1.5 font-medium">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.password}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 pl-6 pr-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-sm font-semibold flex items-center justify-between transition-colors shadow-lg disabled:opacity-50"
            >
              <span>{loading ? 'Authenticating...' : 'Sign In Securely'}</span>
              <span className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center">
                <ArrowUpRight className="w-4 h-4 text-white" />
              </span>
            </button>
          </form>

          <GoogleSignInButton redirectTo={redirectTarget} label="Sign in with Google" />

          <div className="mt-6 pt-5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500">New to MedAccess?</span>
            <button
              type="button"
              onClick={() => navigate('/register')}
              className="px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200 font-semibold text-[#111315] inline-flex items-center gap-1.5"
            >
              <span>Create Account</span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#0066FF]" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default Login;

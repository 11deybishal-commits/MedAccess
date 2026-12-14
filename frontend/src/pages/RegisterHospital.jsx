import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  User,
  Mail,
  Lock,
  Phone,
  MapPin,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  FileText,
  Building2,
  Grid,
  Activity,
  Plus,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { AuthContext } from '../context/AuthContext.jsx';
import { authService } from '../services/authService.js';
import axios from 'axios';

const SPECIALTIES_LIST = [
  'Cardiology', 'Neurology', 'Orthopedics', 'Radiology', 'Oncology',
  'Pediatrics', 'Gynecology', 'Dermatology', 'Psychiatry', 'General Surgery',
  'Emergency Medicine', 'Ophthalmology', 'ENT', 'Urology', 'Nephrology',
  'Pulmonology', 'Gastroenterology', 'Endocrinology', 'Rheumatology', 'Geriatrics',
];

const STEPS = [
  { id: 1, label: 'Admin Info', icon: User },
  { id: 2, label: 'Hospital Details', icon: Building2 },
  { id: 3, label: 'Capacity', icon: Grid },
];

const RegisterHospital = () => {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    hospitalName: '',
    hospitalAddress: '',
    hospitalPhone: '',
    registrationNumber: '',
    hospitalLat: '',
    hospitalLng: '',
    hospitalDescription: '',
    hospitalSpecialties: [],
    totalBeds: '',
    availableBeds: '',
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const toggleSpecialty = (spec) => {
    setFormData((prev) => ({
      ...prev,
      hospitalSpecialties: prev.hospitalSpecialties.includes(spec)
        ? prev.hospitalSpecialties.filter((s) => s !== spec)
        : [...prev.hospitalSpecialties, spec],
    }));
  };

  const validateStep = () => {
    const newErrors = {};
    if (currentStep === 1) {
      if (!formData.name.trim()) newErrors.name = 'Name is required';
      if (!formData.email.trim()) newErrors.email = 'Email is required';
      if (!formData.password || formData.password.length < 6) newErrors.password = 'Min. 6 characters';
      if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
      if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    }
    if (currentStep === 2) {
      if (!formData.hospitalName.trim()) newErrors.hospitalName = 'Hospital name is required';
      if (!formData.hospitalAddress.trim()) newErrors.hospitalAddress = 'Address is required';
      if (!formData.registrationNumber.trim()) newErrors.registrationNumber = 'Registration number is required';
    }
    if (currentStep === 3) {
      if (formData.hospitalSpecialties.length === 0) newErrors.hospitalSpecialties = 'Select at least one specialty';
      if (!formData.totalBeds) newErrors.totalBeds = 'Total beds required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
    if (validateStep()) setCurrentStep((prev) => Math.min(prev + 1, 3));
  };

  const handleBack = () => setCurrentStep((prev) => Math.max(prev - 1, 1));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateStep()) return;
    try {
      setLoading(true);
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const orderRes = await axios.post(`${apiUrl}/payment/create-order`, { amount: 99 });

      const options = {
        key: orderRes.data.key,
        amount: orderRes.data.order.amount,
        currency: 'INR',
        name: 'MedAccess M+ Network',
        description: 'Hospital Registration Fee',
        order_id: orderRes.data.order.id,
        handler: async function (response) {
          try {
            await axios.post(`${apiUrl}/payment/verify`, {
              razorpay_order_id: response.razorpay_order_id || orderRes.data.order.id,
              razorpay_payment_id: response.razorpay_payment_id || 'mock_pay_123',
              razorpay_signature: response.razorpay_signature || 'mock_sign_123',
            });
            const payload = {
              name: formData.name,
              email: formData.email,
              password: formData.password,
              phone: formData.phone,
              hospitalName: formData.hospitalName,
              hospitalAddress: formData.hospitalAddress,
              hospitalPhone: formData.hospitalPhone || formData.phone,
              registrationNumber: formData.registrationNumber,
              hospitalDescription: formData.hospitalDescription,
              hospitalSpecialties: formData.hospitalSpecialties,
              totalBeds: Number(formData.totalBeds) || 0,
              availableBeds: Number(formData.availableBeds) || 0,
              hospitalLat: formData.hospitalLat ? Number(formData.hospitalLat) : null,
              hospitalLng: formData.hospitalLng ? Number(formData.hospitalLng) : null,
            };
            const regResponse = await authService.registerHospital(payload);
            login(regResponse.data.user, regResponse.data.token);
            toast.success('Hospital registered successfully!');
            navigate('/hospital-admin');
          } catch {
            toast.error('Registration failed after payment.');
            setLoading(false);
          }
        },
        prefill: { name: formData.name, email: formData.email, contact: formData.phone },
        theme: { color: '#0066FF' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => {
        toast.error('Payment failed!');
        setLoading(false);
      });
      rzp.open();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to initialize payment.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-4 md:p-8">
      <div className="w-full max-w-2xl space-y-6">
        <div className="text-center">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="inline-flex items-center gap-2 text-sm font-extrabold font-headline text-[#111315] mb-3"
          >
            <span className="w-7 h-7 rounded-lg bg-[#0066FF] text-white flex items-center justify-center">
              <Plus className="w-4 h-4 stroke-[3]" />
            </span>
            <span>MedAccess M+</span>
          </button>
          <h1 className="text-3xl font-extrabold font-headline text-[#111315]">Register Your Hospital</h1>
          <p className="text-xs text-slate-500 mt-1">Join the clinical diagnostic &amp; emergency network</p>
        </div>

        <div className="flex items-center justify-center gap-2">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const active = currentStep === s.id;
            const done = currentStep > s.id;
            return (
              <div
                key={s.id}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold ${
                  active ? 'bg-[#0066FF] text-white' : done ? 'bg-[#DCE8FF] text-[#0F2958]' : 'bg-white text-slate-400'
                }`}
              >
                {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                <span>{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-[32px] border border-slate-200/80 p-7 md:p-9 shadow-sm">
          <AnimatePresence mode="wait">
            {currentStep === 1 && (
              <motion.div key="s1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <h2 className="text-lg font-extrabold font-headline">Administrator Details</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name</label>
                    <input name="name" value={formData.name} onChange={handleChange} placeholder="Dr. John Smith" className="input-field" />
                    {errors.name && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.name}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Email</label>
                    <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="admin@hospital.com" className="input-field" />
                    {errors.email && <p className="text-red-600 text-xs mt-1 flex items-center gap-1"><AlertCircle className="w-3 h-3" /> {errors.email}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                  <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-field" />
                  {errors.phone && <p className="text-red-600 text-xs mt-1">{errors.phone}</p>}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Password</label>
                    <input type="password" name="password" value={formData.password} onChange={handleChange} className="input-field" />
                    {errors.password && <p className="text-red-600 text-xs mt-1">{errors.password}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm Password</label>
                    <input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} className="input-field" />
                    {errors.confirmPassword && <p className="text-red-600 text-xs mt-1">{errors.confirmPassword}</p>}
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 2 && (
              <motion.div key="s2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <h2 className="text-lg font-extrabold font-headline">Hospital Information</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Hospital Name</label>
                    <input name="hospitalName" value={formData.hospitalName} onChange={handleChange} className="input-field" />
                    {errors.hospitalName && <p className="text-red-600 text-xs mt-1">{errors.hospitalName}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Registration Number</label>
                    <input name="registrationNumber" value={formData.registrationNumber} onChange={handleChange} className="input-field" />
                    {errors.registrationNumber && <p className="text-red-600 text-xs mt-1">{errors.registrationNumber}</p>}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
                  <input name="hospitalAddress" value={formData.hospitalAddress} onChange={handleChange} className="input-field" />
                  {errors.hospitalAddress && <p className="text-red-600 text-xs mt-1">{errors.hospitalAddress}</p>}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Latitude (Optional)</label>
                    <input name="hospitalLat" value={formData.hospitalLat} onChange={handleChange} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Longitude (Optional)</label>
                    <input name="hospitalLng" value={formData.hospitalLng} onChange={handleChange} className="input-field" />
                  </div>
                </div>
              </motion.div>
            )}

            {currentStep === 3 && (
              <motion.div key="s3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
                <h2 className="text-lg font-extrabold font-headline">Specialties &amp; Capacity</h2>
                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                  {SPECIALTIES_LIST.map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => toggleSpecialty(spec)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                        formData.hospitalSpecialties.includes(spec)
                          ? 'bg-[#0066FF] text-white'
                          : 'bg-[#F4F5F7] text-slate-700'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
                {errors.hospitalSpecialties && <p className="text-red-600 text-xs">{errors.hospitalSpecialties}</p>}
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Total Beds</label>
                    <input type="number" name="totalBeds" value={formData.totalBeds} onChange={handleChange} className="input-field" />
                    {errors.totalBeds && <p className="text-red-600 text-xs mt-1">{errors.totalBeds}</p>}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Available Beds</label>
                    <input type="number" name="availableBeds" value={formData.availableBeds} onChange={handleChange} className="input-field" />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex justify-between mt-7 pt-5 border-t border-slate-200/70">
            <button
              type="button"
              onClick={handleBack}
              className={`btn-secondary text-xs flex items-center gap-1 ${currentStep === 1 ? 'invisible' : ''}`}
            >
              <ChevronLeft className="w-4 h-4" /> Back
            </button>
            {currentStep < 3 ? (
              <button type="button" onClick={handleNext} className="btn-primary text-xs flex items-center gap-1">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button type="button" onClick={handleSubmit} disabled={loading} className="btn-primary text-xs flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{loading ? 'Registering...' : 'Complete Registration'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="text-center text-xs text-slate-500">
          Already registered?{' '}
          <button type="button" onClick={() => navigate('/login')} className="text-[#0066FF] font-semibold hover:underline">
            Sign in
          </button>
        </div>
      </div>
    </div>
  );
};

export default RegisterHospital;

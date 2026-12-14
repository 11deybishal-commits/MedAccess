import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Activity, ShieldCheck, HeartPulse, Calendar, Clock, FileText, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'react-toastify';

const packages = [
  {
    id: 'basic',
    title: 'Essential Wellness',
    price: '$199',
    icon: Activity,
    tests: ['Complete Blood Count (CBC)', 'Basic Metabolic Panel', 'Lipid Profile', 'Blood Pressure Check'],
  },
  {
    id: 'advanced',
    title: 'Comprehensive Matrix',
    price: '$399',
    icon: ShieldCheck,
    popular: true,
    tests: ['All Essential Tests', 'Thyroid Panel (TSH)', 'HbA1c (Diabetes)', 'Advanced Lipoproteins', 'Vitamin D & B12'],
  },
  {
    id: 'premium',
    title: 'Executive Genomic',
    price: '$899',
    icon: HeartPulse,
    tests: ['All Comprehensive Tests', 'Genetic Risk Markers', 'Cardiac Stress Test', 'Full Body MRI Scan', 'Hormonal Panel'],
  },
];

const AnnualCheckup = () => {
  const [step, setStep] = useState(1);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [patientHistory, setPatientHistory] = useState('');
  const navigate = useNavigate();

  const handleConfirm = async () => {
    try {
      if (!selectedPackage) return;
      const amount = Number(selectedPackage.price.replace('$', '').replace(/,/g, ''));
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const orderRes = await axios.post(`${apiUrl}/payment/create-order`, { amount });

      const options = {
        key: orderRes.data.key,
        amount: orderRes.data.order.amount,
        currency: 'USD',
        name: 'MedAccess M+ Network',
        description: `Check-up package: ${selectedPackage.title}`,
        order_id: orderRes.data.order.id,
        handler: async function (response) {
          try {
            await axios.post(`${apiUrl}/payment/verify`, {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            toast.success('Payment verified successfully!');
            setStep(4);
          } catch {
            toast.error('Payment verification failed.');
          }
        },
        theme: { color: '#0066FF' },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', () => toast.error('Payment failed!'));
      rzp.open();
    } catch {
      toast.error('Could not initiate payment. Please ensure backend payment keys are configured.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        <div className="text-center">
          <span className="px-3 py-1 rounded-full bg-[#DCE8FF] text-[#0F2958] text-[11px] font-bold uppercase tracking-widest">
            Preventive Diagnostics
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold font-headline mt-3">
            Annual Health Check-up<span className="text-[#0066FF]">.</span>
          </h1>
          <p className="text-sm text-[#5A6270] mt-2 max-w-xl mx-auto">
            Select a clinical screening tier, book your diagnostic slot, and sync results directly into BioSync.
          </p>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-between max-w-xl mx-auto relative">
          <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-1 bg-slate-200 rounded-full" />
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-[#0066FF] rounded-full transition-all duration-300"
            style={{ width: `${((step - 1) / 3) * 100}%` }}
          />
          {[1, 2, 3, 4].map((num) => (
            <div
              key={num}
              className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${
                step >= num ? 'bg-[#0066FF] text-white' : 'bg-white text-slate-400 border border-slate-200'
              }`}
            >
              {step > num ? <CheckCircle2 className="w-4 h-4" /> : num}
            </div>
          ))}
        </div>

        <div className="bg-white rounded-[32px] border border-slate-200/70 p-6 md:p-10 shadow-sm">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <div className="grid md:grid-cols-3 gap-5">
                  {packages.map((pkg) => {
                    const Icon = pkg.icon;
                    const active = selectedPackage?.id === pkg.id;
                    return (
                      <button
                        type="button"
                        key={pkg.id}
                        onClick={() => setSelectedPackage(pkg)}
                        className={`text-left rounded-[24px] p-6 border-2 transition-all flex flex-col justify-between ${
                          active
                            ? 'border-[#0066FF] bg-[#DCE8FF]/30'
                            : 'border-slate-200/70 bg-[#F4F5F7] hover:border-slate-300'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between mb-4">
                            <div className="w-10 h-10 rounded-2xl bg-white flex items-center justify-center text-[#0066FF]">
                              <Icon className="w-5 h-5" />
                            </div>
                            {pkg.popular && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#0066FF] text-white text-[10px] font-bold">
                                Recommended
                              </span>
                            )}
                          </div>
                          <h3 className="text-lg font-extrabold font-headline">{pkg.title}</h3>
                          <div className="text-3xl font-extrabold font-headline text-[#111315] my-3 tabular-nums">
                            {pkg.price}
                          </div>
                          <ul className="space-y-2 text-xs text-slate-600">
                            {pkg.tests.map((t) => (
                              <li key={t} className="flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#0D7377] shrink-0" />
                                <span>{t}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-8 flex justify-end">
                  <button
                    type="button"
                    disabled={!selectedPackage}
                    onClick={() => setStep(2)}
                    className="px-7 py-3 rounded-full bg-[#111315] hover:bg-[#0066FF] disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold flex items-center gap-2 transition-colors"
                  >
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-xl mx-auto space-y-5">
                <h2 className="text-2xl font-extrabold font-headline text-center">Schedule Facility Visit</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#0066FF]" /> Date
                    </label>
                    <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#0066FF]" /> Time Slot
                    </label>
                    <select value={selectedTime} onChange={(e) => setSelectedTime(e.target.value)} className="input-field">
                      <option value="">Select slot</option>
                      <option value="07:00 AM">07:00 AM</option>
                      <option value="08:00 AM">08:00 AM</option>
                      <option value="09:00 AM">09:00 AM</option>
                      <option value="10:00 AM">10:00 AM</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Medical History (Optional)</label>
                  <textarea rows="3" value={patientHistory} onChange={(e) => setPatientHistory(e.target.value)} className="input-field resize-none" />
                </div>
                <div className="flex justify-between pt-2">
                  <button type="button" onClick={() => setStep(1)} className="btn-secondary text-xs">Back</button>
                  <button type="button" disabled={!selectedDate || !selectedTime} onClick={() => setStep(3)} className="btn-primary text-xs">Review Details</button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-lg mx-auto space-y-6">
                <div className="text-center">
                  <FileText className="w-10 h-10 text-[#0066FF] mx-auto mb-2" />
                  <h2 className="text-2xl font-extrabold font-headline">Confirm Diagnostic Package</h2>
                </div>
                <div className="rounded-2xl bg-[#F4F5F7] p-5 space-y-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Package</span>
                    <span className="font-bold text-[#111315]">{selectedPackage?.title}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Schedule</span>
                    <span className="font-bold text-[#111315]">{selectedDate} • {selectedTime}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200">
                    <span className="text-slate-500">Total</span>
                    <span className="text-lg font-extrabold text-[#0066FF]">{selectedPackage?.price}</span>
                  </div>
                </div>
                <div className="flex justify-between">
                  <button type="button" onClick={() => setStep(2)} className="btn-secondary text-xs">Back</button>
                  <button type="button" onClick={handleConfirm} className="btn-primary text-xs">Confirm &amp; Pay</button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div key="s4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-8 space-y-4">
                <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
                <h2 className="text-2xl font-extrabold font-headline">Check-up Confirmed</h2>
                <p className="text-xs text-slate-500">
                  {selectedPackage?.title} scheduled for {selectedDate} at {selectedTime}.
                </p>
                <button type="button" onClick={() => navigate('/patient-portal')} className="btn-primary text-xs">
                  Open BioSync Portal
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default AnnualCheckup;

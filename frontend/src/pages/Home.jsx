import React, { useContext, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Phone,
  HeartPulse,
  MessageSquare,
  Stethoscope,
  Droplets,
  Activity,
  BarChart3,
  Plus,
  MapPin,
  Star,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext.jsx';
import { LocationContext } from '../context/LocationContext.jsx';
import InteractiveOrganViewer from '../components/InteractiveOrganViewer.jsx';
import EmergencyPanel from '../components/EmergencyPanel.jsx';
import HospitalCard from '../components/HospitalCard.jsx';
import { hospitalService } from '../services/authService.js';

const EXPERTISE_CARDS = [
  {
    title: 'Genomics',
    subtitle: 'DNA & Variant Screening',
    image: '/assets/organs/dna-helix-3d.jpg',
    path: '/ai-assistant',
  },
  {
    title: 'Cardiology',
    subtitle: 'Coronary & Vagal Mapping',
    image: '/assets/organs/heart-3d.jpg',
    path: '/interactive-anatomy?system=cardiology',
  },
  {
    title: 'Neurology',
    subtitle: '3D Cortical & Nerve Atlas',
    image: '/assets/organs/brain-3d.jpg',
    path: '/interactive-anatomy?system=neurology',
  },
  {
    title: 'Hematology',
    subtitle: 'Erythrocyte & Lab Panels',
    image: '/assets/organs/blood-cells-3d.jpg',
    path: '/patient-portal',
  },
];

const SPECIALTIES = {
  Cardiology: {
    doctor: 'Dr. Elena Vance',
    title: 'Senior Interventional Cardiologist',
    rating: '4.9 (410 Reviews)',
    bio: 'Specializes in coronary perfusion imaging, autonomic cardiac nerve pacing, and structural heart diagnostics.',
    image: '/assets/organs/heart-3d.jpg',
    patients: '1,800+ Cases',
  },
  Neurology: {
    doctor: 'Dr. Julian Sterling',
    title: 'Chief of Neuropathology',
    rating: '5.0 (320 Reviews)',
    bio: 'Leads functional brain mapping, cranial nerve decompression, and AI-assisted neurodegenerative risk triage.',
    image: '/assets/organs/brain-3d.jpg',
    patients: '2,100+ Scans',
  },
  Pulmonology: {
    doctor: 'Dr. Clara Hayes',
    title: 'Thoracic & Airway Specialist',
    rating: '4.9 (280 Reviews)',
    bio: 'Focuses on bronchial hyper-responsiveness, alveolar diffusion diagnostics, and sleep apnea telemetry.',
    image: '/assets/organs/lungs-3d.jpg',
    patients: '1,450+ Cases',
  },
  Nephrology: {
    doctor: 'Dr. Priya Patel',
    title: 'Renal & Metabolic Director',
    rating: '4.9 (195 Reviews)',
    bio: 'Expert in glomerular filtration preservation, renal artery Doppler analysis, and nephrolithiasis care.',
    image: '/assets/organs/kidneys-3d.jpg',
    patients: '1,200+ Cases',
  },
};

const Home = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useContext(AuthContext);
  const { location, getLocation } = useContext(LocationContext);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(false);
  const [activeSpecialty, setActiveSpecialty] = useState('Cardiology');
  const [activeHotspot, setActiveHotspot] = useState('SA Node & Cardiac Plexus (T1–T4 / CN X)');

  useEffect(() => {
    getLocation();
  }, []);

  useEffect(() => {
    if (location.latitude && location.longitude) {
      setLoading(true);
      hospitalService
        .getNearbyHospitals(location.latitude, location.longitude, 5000)
        .then((res) => setHospitals(res.data.hospitals.slice(0, 3)))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [location.latitude, location.longitude]);

  const handleEmergency = (type) => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    navigate(`/${type === 'hospital' ? 'hospitals' : 'blood-requests'}`);
  };

  const specData = SPECIALTIES[activeSpecialty];

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-28 pb-12">
      {/* ── 1. IMAGE 5 HERO: DIAGNOSTIC EXPERT SYSTEM ── */}
      <section className="px-4 md:px-8 max-w-[1440px] mx-auto">
        <div className="relative bg-[#ECEEF2] rounded-[32px] border border-slate-200/80 p-7 md:p-12 lg:p-14 overflow-visible">
          {/* Top Slash Mini Nav matching Image 5 */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-10">
            <div className="flex items-center gap-2">
              <span className="text-lg font-extrabold font-headline text-[#111315]">M</span>
              <span className="text-xs font-extrabold text-[#0066FF] -mt-2">+</span>
            </div>
            <div className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-500">
              <button type="button" onClick={() => navigate('/interactive-anatomy')} className="hover:text-[#0066FF]">
                3D Anatomy
              </button>
              <span>/</span>
              <button type="button" onClick={() => navigate('/ai-assistant')} className="hover:text-[#0066FF]">
                Predictor
              </button>
              <span>/</span>
              <button type="button" onClick={() => navigate('/patient-portal')} className="hover:text-[#0066FF]">
                BioSync
              </button>
              <span>/</span>
              <button type="button" onClick={() => navigate('/hospitals')} className="hover:text-[#0066FF]">
                Hospitals
              </button>
              <span>/</span>
              <button type="button" onClick={() => navigate('/emergency')} className="hover:text-[#EF233C]">
                Emergency
              </button>
            </div>
            <button
              type="button"
              onClick={() => navigate('/ai-assistant')}
              className="px-5 py-2.5 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-xs font-semibold shadow-lg shadow-[#0066FF]/25 transition-all"
            >
              Start Program
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-7">
              <h1 className="text-5xl sm:text-6xl xl:text-[5.25rem] font-extrabold font-headline leading-[0.98] tracking-[-0.04em] text-[#111315]">
                Diagnostic <br />
                Expert System<span className="text-[#0066FF]">.</span>
              </h1>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <p className="text-sm text-[#5A6270] max-w-sm leading-relaxed">
                  Clinical-grade 3D anatomical dissection with real nerve labeling, ensemble ML disease prediction, and live Gemini medical intelligence.
                </p>
                <div className="text-xs font-semibold text-slate-400 tracking-widest uppercase">
                  / EST 2026
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/interactive-anatomy')}
                  className="inline-flex items-center gap-2.5 pl-6 pr-2 py-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-sm font-semibold transition-all shadow-lg"
                >
                  <span>Explore 3D Organs</span>
                  <span className="w-8 h-8 rounded-full bg-[#0066FF] flex items-center justify-center">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/ai-assistant')}
                  className="px-6 py-3 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-sm font-semibold text-[#111315] transition-all"
                >
                  Run Disease Predictor
                </button>
              </div>

              <div className="flex items-center gap-3 pt-4 text-xs font-semibold text-slate-400">
                <span className="text-[#0066FF]">3D</span>
                <span>/</span>
                <span>ML</span>
                <span>/</span>
                <span>GEMINI</span>
              </div>
            </div>

            {/* Right Overlapping Hyper-Realistic Anatomical Heart with Hotspots (Image 1 & 5) */}
            <div className="lg:col-span-5 relative flex flex-col items-center justify-center">
              <div className="relative w-72 h-72 sm:w-88 sm:h-88 flex items-center justify-center">
                <div className="absolute inset-4 rounded-full border border-white/80 bg-white/40 backdrop-blur-sm" />
                <motion.img
                  src="/assets/organs/heart-3d.jpg"
                  alt="3D Anatomical Heart"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                  className="relative z-10 w-64 h-64 sm:w-76 sm:h-76 object-contain rounded-full mix-blend-multiply cursor-pointer"
                  onClick={() => navigate('/interactive-anatomy?system=cardiology')}
                />

                {/* Clickable Hotspot Nodes matching Image 1 & 5 */}
                {[
                  { top: '22%', left: '54%', label: 'Aortic Arch & Baroreceptors (CN X)' },
                  { top: '42%', left: '34%', label: 'SA Node & Cardiac Plexus (T1–T4 / CN X)' },
                  { top: '58%', left: '58%', label: 'LAD Coronary Artery & Autonomic Fibers' },
                  { top: '76%', left: '44%', label: 'Left Ventricular Purkinje Network' },
                ].map((spot) => (
                  <button
                    key={spot.label}
                    type="button"
                    onClick={() => setActiveHotspot(spot.label)}
                    style={{ top: spot.top, left: spot.left }}
                    className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center shadow-md transition-transform hover:scale-125 ${
                      activeHotspot === spot.label
                        ? 'bg-[#0066FF] border-white scale-110'
                        : 'bg-white/95 border-[#0066FF]/40'
                    }`}
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        activeHotspot === spot.label ? 'bg-white' : 'bg-[#0066FF]'
                      }`}
                    />
                  </button>
                ))}
              </div>

              <div className="mt-2 px-4 py-2 rounded-full bg-white border border-slate-200/80 shadow-sm text-xs font-semibold text-[#111315] flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#EF233C] animate-pulse" />
                <span>{activeHotspot}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Cobalt Blue Ticker Strip matching Image 5 */}
        <div className="mt-4 bg-[#0066FF] text-white rounded-full py-3.5 px-6 overflow-hidden shadow-lg shadow-[#0066FF]/20">
          <div className="animate-marquee flex items-center gap-10 text-sm font-semibold tracking-wide">
            {[
              'Our Technology',
              'Precision Diagnostics',
              '3D Nerve Partitioning',
              'Ensemble ML Triage',
              'Gemini Clinical Insights',
              'Our Technology',
              'Precision Diagnostics',
              '3D Nerve Partitioning',
              'Ensemble ML Triage',
              'Gemini Clinical Insights',
            ].map((txt, idx) => (
              <span key={idx} className="flex items-center gap-8 whitespace-nowrap">
                <span>{txt}</span>
                <Plus className="w-4 h-4 opacity-70" />
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── 2. IMAGE 1 (M+ CONDITION GRID + LIVE VITALS) ── */}
      <section className="py-12 px-4 md:px-8 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: How Are You Feeling Today + 2x2 Organ Grid (Image 1 Middle Screen) */}
          <div className="lg:col-span-7 bg-white rounded-[28px] border border-slate-200/70 p-7 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
            <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
              <div>
                <p className="text-xs font-semibold text-slate-400">
                  Good Morning, {user?.name || 'Patient'}
                </p>
                <h2 className="text-3xl font-extrabold font-headline text-[#111315] mt-1">
                  How Are You Feeling Today?
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/annual-checkup')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 text-xs font-semibold text-[#111315]"
                >
                  <Stethoscope className="w-3.5 h-3.5 text-[#0066FF]" />
                  <span>Checkup</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/appointments')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 text-xs font-semibold text-[#111315]"
                >
                  <MessageSquare className="w-3.5 h-3.5 text-[#0066FF]" />
                  <span>Consult</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/emergency')}
                  className="w-9 h-9 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white flex items-center justify-center shadow-md"
                >
                  <Phone className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-bold text-[#111315]">Your condition</span>
              <span className="px-3 py-1 rounded-full bg-[#DCE8FF] text-[#0066FF] text-[11px] font-bold">
                • Health
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Liver & Portal', img: '/assets/organs/liver-3d.jpg', sys: 'hepatology', highlight: false },
                { label: 'My Heart', img: '/assets/organs/heart-3d.jpg', sys: 'cardiology', highlight: true },
                { label: 'Blood Cells', img: '/assets/organs/blood-cells-3d.jpg', sys: 'cardiology', highlight: false },
                { label: 'Neural Brain', img: '/assets/organs/brain-3d.jpg', sys: 'neurology', highlight: false },
              ].map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => navigate(`/interactive-anatomy?system=${card.sys}`)}
                  className="group relative bg-[#F4F5F7] hover:bg-[#ECEEF2] rounded-[24px] p-4 h-48 flex flex-col items-center justify-center overflow-hidden border border-slate-200/60 transition-all"
                >
                  <img
                    src={card.img}
                    alt={card.label}
                    className="h-32 w-auto object-contain mix-blend-multiply group-hover:scale-105 transition-transform duration-300"
                  />
                  {card.highlight ? (
                    <div className="mt-2 w-full bg-white rounded-full px-3.5 py-1.5 flex items-center justify-between shadow-sm">
                      <span className="text-xs font-bold text-[#111315]">{card.label}</span>
                      <span className="w-7 h-7 rounded-full bg-[#0066FF] text-white flex items-center justify-center">
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  ) : (
                    <span className="mt-2 text-xs font-semibold text-slate-600">{card.label}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Right: M+ Live Vitals Sparkline Stack (Image 1 Right Screen) */}
          <div className="lg:col-span-5 bg-white rounded-[28px] border border-slate-200/70 p-7 shadow-[0_8px_30px_rgba(15,23,42,0.04)] flex flex-col justify-between">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-extrabold font-headline text-[#111315]">
                Biometric Telemetry
              </h3>
              <button
                type="button"
                onClick={() => navigate('/patient-portal')}
                className="text-xs font-semibold text-[#0066FF] hover:underline flex items-center gap-1"
              >
                BioSync <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-3.5">
              {[
                {
                  label: 'Heart Rate',
                  val: '120 bpm',
                  active: true,
                  icon: HeartPulse,
                  path: 'M 0 14 L 18 14 L 24 4 L 30 22 L 36 10 L 42 14 L 68 14',
                  stroke: '#0066FF',
                },
                {
                  label: 'Blood Status',
                  val: '116/70',
                  active: false,
                  icon: Droplets,
                  path: 'M 0 14 Q 18 6 34 14 T 68 12',
                  stroke: '#64748B',
                },
                {
                  label: 'Blood Count',
                  val: '80-90',
                  active: false,
                  icon: BarChart3,
                  path: 'M 0 16 L 14 10 L 28 18 L 42 8 L 56 15 L 68 11',
                  stroke: '#64748B',
                },
                {
                  label: 'Glucose Level',
                  val: '94 mg/dL',
                  active: false,
                  icon: Activity,
                  path: 'M 0 12 Q 20 18 36 10 T 68 14',
                  stroke: '#0D7377',
                },
              ].map((row) => {
                const Icon = row.icon;
                return (
                  <div
                    key={row.label}
                    className="rounded-2xl bg-[#F4F5F7] p-3 flex items-center justify-between gap-3 border border-slate-200/50"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          row.active
                            ? 'bg-[#0066FF] text-white shadow-md shadow-[#0066FF]/25'
                            : 'bg-white text-slate-700 border border-slate-200/70'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-500">{row.label}</div>
                        <div
                          className={`text-sm font-extrabold tabular-nums ${
                            row.active ? 'text-[#0066FF]' : 'text-[#111315]'
                          }`}
                        >
                          {row.val}
                        </div>
                      </div>
                    </div>

                    <svg viewBox="0 0 70 24" className="w-16 h-6 shrink-0">
                      <path
                        d={row.path}
                        fill="none"
                        stroke={row.stroke}
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>

                    <span className="px-2.5 py-1 rounded-full bg-white text-[10px] font-bold text-[#0066FF] border border-slate-200/70 shrink-0">
                      • Now
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. IMAGE 4: INTERACTIVE 3D ORGAN & NERVE DISSECTION STAGE ── */}
      <InteractiveOrganViewer />

      {/* ── 4. IMAGE 5: OUR EXPERTISE 2x2 CLINICAL CARDS ── */}
      <section className="py-10 px-4 md:px-8 max-w-[1440px] mx-auto">
        <div className="flex items-end justify-between mb-8">
          <div>
            <h2 className="text-4xl font-extrabold font-headline text-[#111315]">
              Our Expertise<span className="text-[#0066FF]"> .</span>
            </h2>
            <p className="text-sm text-[#5A6270] mt-1">
              Precision diagnostics spanning molecular genomics, neuropathology, and vascular imaging.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/ai-assistant')}
            className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white border border-slate-200 text-xs font-bold hover:border-[#0066FF]"
          >
            <span>Open AI Expert</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EXPERTISE_CARDS.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => navigate(item.path)}
              className="group bg-white hover:bg-[#ECEEF2] rounded-[28px] border border-slate-200/70 p-6 flex items-center justify-between gap-6 transition-all shadow-[0_8px_24px_rgba(15,23,42,0.03)] text-left"
            >
              <div className="w-36 h-28 rounded-2xl bg-[#F4F5F7] overflow-hidden flex items-center justify-center shrink-0">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="flex-1">
                <h3 className="text-2xl font-bold font-headline text-[#111315]">{item.title}</h3>
                <p className="text-xs text-slate-500 mt-1">{item.subtitle}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-[#F4F5F7] group-hover:bg-[#0066FF] group-hover:text-white flex items-center justify-center transition-colors shrink-0">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* ── 5. IMAGE 2 (NUREXA): TEAL RIBBON, SPECIALISTS & TRUST STATS ── */}
      <section className="py-8 overflow-hidden">
        <div className="-rotate-1 bg-[#0D7377] text-white py-3.5 shadow-md">
          <div className="animate-marquee flex items-center gap-8 text-sm font-semibold">
            {[
              'Passionate • Trusted • Experienced • Caring • Reliable • Skilled • Friendly',
              'Passionate • Trusted • Experienced • Caring • Reliable • Skilled • Friendly',
              'Passionate • Trusted • Experienced • Caring • Reliable • Skilled • Friendly',
            ].map((line, idx) => (
              <span key={idx} className="whitespace-nowrap tracking-wide">
                {line}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="py-12 px-4 md:px-8 max-w-[1440px] mx-auto">
        <div className="bg-white rounded-[32px] border border-slate-200/70 p-7 md:p-12 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="text-center max-w-xl mx-auto mb-8">
            <span className="text-xs font-bold uppercase tracking-widest text-[#0D7377]">
              Areas of Expertise
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold font-headline text-[#111315] mt-2">
              Our Clinical Specialists
            </h2>
          </div>

          {/* Specialty Tabs matching Image 2 */}
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            {Object.keys(SPECIALTIES).map((spec) => (
              <button
                key={spec}
                type="button"
                onClick={() => setActiveSpecialty(spec)}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                  activeSpecialty === spec
                    ? 'bg-[#0D7377] text-white shadow-sm'
                    : 'bg-[#F4F5F7] text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {spec}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center bg-[#F4F5F7] rounded-[28px] p-6 md:p-8 mb-8">
            <div className="lg:col-span-4 flex justify-center">
              <div className="w-56 h-56 rounded-[24px] bg-white p-4 flex items-center justify-center border border-slate-200/70 shadow-sm">
                <img
                  src={specData.image}
                  alt={activeSpecialty}
                  className="w-full h-full object-contain mix-blend-multiply"
                />
              </div>
            </div>
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-2xl font-extrabold font-headline text-[#111315]">
                  {specData.doctor}
                </h3>
                <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                  • Available Today
                </span>
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#0D7377]">
                {specData.title} • {specData.patients}
              </p>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-600">
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                <span>{specData.rating}</span>
              </div>
              <p className="text-sm text-[#5A6270] leading-relaxed max-w-2xl">{specData.bio}</p>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate('/appointments')}
                  className="px-6 py-2.5 rounded-full bg-[#111315] hover:bg-[#0D7377] text-white text-xs font-semibold transition-colors"
                >
                  Book Appointment
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/interactive-anatomy')}
                  className="px-6 py-2.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#111315] hover:border-[#0066FF]"
                >
                  Inspect {activeSpecialty} 3D
                </button>
              </div>
            </div>
          </div>

          {/* Nurexa 3-Column Metrics Grid (120K+ / 94% / 25K+) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-[24px] bg-[#F4F5F7] p-6 border border-slate-200/60">
              <div className="text-xs text-slate-500 font-medium mb-3">
                Clinical evaluations completed across partner networks
              </div>
              <div className="text-4xl font-extrabold font-headline text-[#111315] tabular-nums">
                120k+
              </div>
            </div>
            <div className="rounded-[24px] bg-[#0D7377] text-white p-6 shadow-lg shadow-[#0D7377]/20">
              <div className="text-xs text-teal-100 font-medium mb-3">
                Patient diagnostic satisfaction &amp; triage accuracy
              </div>
              <div className="text-4xl font-extrabold font-headline tabular-nums">94%</div>
            </div>
            <div className="rounded-[24px] bg-[#F4F5F7] p-6 border border-slate-200/60">
              <div className="text-xs text-slate-500 font-medium mb-3">
                Verified specialist &amp; diagnostic imaging facilities
              </div>
              <div className="text-4xl font-extrabold font-headline text-[#111315] tabular-nums">
                25k+
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── 6. EMERGENCY QUICK ACCESS & NEARBY HOSPITALS ── */}
      <section className="py-6 px-4 md:px-8 max-w-[1440px] mx-auto space-y-10">
        <EmergencyPanel onEmergency={handleEmergency} location={location} />

        <div className="bg-white rounded-[32px] border border-slate-200/70 p-7 md:p-10 shadow-[0_8px_30px_rgba(15,23,42,0.04)]">
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
                Location Network
              </span>
              <h2 className="text-3xl font-extrabold font-headline text-[#111315] mt-1">
                Nearby Hospitals
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/hospitals')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 text-xs font-bold text-[#111315]"
            >
              <span>View All Facilities</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="bg-[#F4F5F7] h-72 rounded-[24px] animate-pulse" />
              ))}
            </div>
          ) : hospitals.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-6">
              {hospitals.map((hospital) => (
                <HospitalCard key={hospital.id} hospital={hospital} userLocation={location} />
              ))}
            </div>
          ) : (
            <div className="bg-[#F4F5F7] p-10 rounded-[24px] text-center border border-slate-200/60">
              <MapPin className="w-8 h-8 text-[#0066FF] mx-auto mb-3" />
              <h3 className="text-lg font-bold font-headline text-[#111315]">
                Enable Location Access
              </h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 mb-5">
                Allow geolocation to surface nearby emergency centers, hospitals, and verified pharmacies.
              </p>
              <button
                type="button"
                onClick={getLocation}
                className="px-6 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold transition-colors"
              >
                Enable Location
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default Home;

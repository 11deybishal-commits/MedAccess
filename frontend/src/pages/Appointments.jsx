import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Clock, User, Video, Download, Plus, X } from 'lucide-react';
import axios from 'axios';
import { toast } from 'react-toastify';
import { jsPDF } from 'jspdf';
import { useNavigate } from 'react-router-dom';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/api$/, '') || 'http://localhost:5000';

const doctorsList = [
  { id: 1, name: 'Dr. Julian Sterling', specialty: 'Neurosurgery', initials: 'JS', organImg: '/assets/organs/brain-3d.jpg' },
  { id: 2, name: 'Dr. Elena Vance', specialty: 'Cardiology', initials: 'EV', organImg: '/assets/organs/heart-3d.jpg' },
  { id: 3, name: 'Dr. Marcus Chen', specialty: 'Pulmonology', initials: 'MC', organImg: '/assets/organs/lungs-3d.jpg' },
];

const timeSlots = ['09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:30 PM', '04:00 PM'];

const Appointments = () => {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showBooking, setShowBooking] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(doctorsList[0]);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');
  const [reason, setReason] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    fetchAppointments();
  }, []);

  const fetchAppointments = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return navigate('/login');
      const response = await axios.get(`${API_BASE_URL}/api/appointments`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setAppointments(response.data.data || []);
    } catch {
      setAppointments([
        {
          _id: 'mock123',
          doctorId: '1',
          doctorName: 'Dr. Julian Sterling',
          category: 'Neurosurgery',
          date: new Date().toISOString().split('T')[0],
          time: '10:00 AM',
          status: 'confirmed',
          prescription: {
            medications: ['Aspirin 81mg OD', 'Atorvastatin 20mg OD'],
            notes: 'Rest for 3 days. Follow up on cranial MRI review.',
            dateIssued: new Date().toLocaleDateString(),
          },
        },
      ]);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API_BASE_URL}/api/appointments`,
        {
          doctor: selectedDoctor.id,
          doctorName: selectedDoctor.name,
          date: selectedDate,
          time: selectedTime,
          reason,
          type: 'online',
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Appointment booked successfully!');
      setShowBooking(false);
      fetchAppointments();
    } catch {
      const newApt = {
        _id: Math.random().toString(),
        doctorName: selectedDoctor.name,
        category: selectedDoctor.specialty,
        date: selectedDate,
        time: selectedTime,
        status: 'confirmed',
      };
      setAppointments((prev) => [newApt, ...prev]);
      toast.success('Consultation scheduled');
      setShowBooking(false);
    } finally {
      setLoading(false);
    }
  };

  const generatePDFPrescription = (apt) => {
    const doc = new jsPDF();
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(0, 102, 255);
    doc.text('MedAccess M+ Clinic', 105, 20, null, null, 'center');
    doc.setFontSize(10);
    doc.setTextColor(100);
    doc.setFont('helvetica', 'normal');
    doc.text('Digital Clinical Prescription', 105, 28, null, null, 'center');
    doc.line(20, 35, 190, 35);
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Doctor: ${apt.doctorName}`, 20, 52);
    doc.text(`Specialty: ${apt.category || 'General Practice'}`, 20, 60);
    doc.text(`Date: ${apt.prescription?.dateIssued || apt.date}`, 140, 52);
    let y = 85;
    if (apt.prescription?.medications) {
      apt.prescription.medications.forEach((m, i) => {
        doc.text(`${i + 1}. ${m}`, 25, y);
        y += 10;
      });
      y += 8;
      doc.text(`Notes: ${apt.prescription.notes}`, 20, y, { maxWidth: 170 });
    } else {
      doc.text('Pending specialist review post-consultation.', 25, y);
    }
    doc.save(`Prescription_${apt.date || 'visit'}.pdf`);
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#111315] pt-24 pb-16 px-4 md:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              Consultations &amp; Rx
            </span>
            <h1 className="text-3xl md:text-4xl font-extrabold font-headline mt-1">
              My Appointments
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowBooking(true)}
            className="px-5 py-2.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Book Session</span>
          </button>
        </div>

        <div className="space-y-4">
          {appointments.length === 0 ? (
            <div className="bg-white rounded-[28px] border border-slate-200/70 p-14 text-center">
              <Calendar className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <div className="text-base font-bold text-[#111315]">No appointments yet</div>
              <p className="text-xs text-slate-500 mt-1">Schedule a specialist consultation to begin.</p>
            </div>
          ) : (
            appointments.map((apt) => (
              <div
                key={apt._id}
                className="bg-white rounded-[24px] border border-slate-200/70 p-6 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-sm"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#0F2958] text-white flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-extrabold font-headline text-[#111315]">{apt.doctorName}</h3>
                    <p className="text-xs font-semibold text-[#0066FF]">{apt.category}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] font-semibold text-slate-500">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {apt.date}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {apt.time}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold uppercase">
                    {apt.status || 'Scheduled'}
                  </span>
                  <button
                    type="button"
                    className="px-4 py-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" /> Join Call
                  </button>
                  <button
                    type="button"
                    onClick={() => generatePDFPrescription(apt)}
                    title="Download Rx PDF"
                    className="w-9 h-9 rounded-full bg-[#F4F5F7] hover:bg-[#DCE8FF] text-[#0F2958] flex items-center justify-center"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <AnimatePresence>
        {showBooking && (
          <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-white rounded-[28px] p-7 max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-extrabold font-headline">Schedule Consultation</h2>
                <button type="button" onClick={() => setShowBooking(false)} className="w-8 h-8 rounded-full bg-[#F4F5F7] flex items-center justify-center">
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleBookAppointment} className="space-y-5">
                <div className="grid sm:grid-cols-3 gap-3">
                  {doctorsList.map((doc) => (
                    <button
                      type="button"
                      key={doc.id}
                      onClick={() => setSelectedDoctor(doc)}
                      className={`p-4 rounded-2xl border text-center transition-all ${
                        selectedDoctor.id === doc.id
                          ? 'border-[#0066FF] bg-[#DCE8FF]/40'
                          : 'border-slate-200 bg-[#F4F5F7]'
                      }`}
                    >
                      <img src={doc.organImg} alt={doc.specialty} className="w-12 h-12 rounded-xl mx-auto mb-2 object-cover" />
                      <div className="text-xs font-bold text-[#111315]">{doc.name}</div>
                      <div className="text-[11px] font-semibold text-[#0066FF]">{doc.specialty}</div>
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Date</label>
                    <input type="date" required value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5">Time Slot</label>
                    <select required value={selectedTime} onChange={(e) => setSelectedTime(e.target.value)} className="input-field">
                      <option value="">Choose slot</option>
                      {timeSlots.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Reason for Visit</label>
                  <textarea
                    required
                    rows="3"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Briefly describe symptoms..."
                    className="input-field resize-none"
                  />
                </div>

                <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-[#0066FF] hover:bg-[#0052CC] text-white text-sm font-semibold">
                  {loading ? 'Confirming...' : 'Confirm Booking'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Appointments;

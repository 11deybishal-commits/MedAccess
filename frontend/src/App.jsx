import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { AuthProvider } from './context/AuthContext.jsx';
import { LocationProvider } from './context/LocationContext.jsx';
import { ClinicalStateProvider } from './context/ClinicalStateContext.jsx';
import Navbar from './components/Navbar.jsx';
import Sidebar from './components/Sidebar.jsx';
import Footer from './components/Footer.jsx';
import Chatbot from './components/Chatbot.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import './index.css';

// Pages
import Home from './pages/Home.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Hospitals from './pages/Hospitals.jsx';
import Pharmacies from './pages/Pharmacies.jsx';
import BloodDonors from './pages/BloodDonors.jsx';
import BloodRequests from './pages/BloodRequests.jsx';
import ReportResource from './pages/ReportResource.jsx';
import Emergency from './pages/Emergency.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import RegisterHospital from './pages/RegisterHospital.jsx';
import HospitalAdminDashboard from './pages/HospitalAdminDashboard.jsx';
import AdminAppointments from './pages/AdminAppointments.jsx';
import AdminPatients from './pages/AdminPatients.jsx';
import AdminSettings from './pages/AdminSettings.jsx';
import Profile from './pages/Profile.jsx';
import BloodDonorForm from './pages/BloodDonorForm.jsx';
import BloodRequestForm from './pages/BloodRequestForm.jsx';
import ResourceForm from './pages/ResourceForm.jsx';
import PatientPortal from './pages/PatientPortal.jsx';
import AnnualCheckup from './pages/AnnualCheckup.jsx';
import Appointments from './pages/Appointments.jsx';
import AIAssistant from './pages/AIAssistant.jsx';
import InteractiveAnatomy from './pages/InteractiveAnatomy.jsx';
import PharmacyLogin from './pages/PharmacyLogin.jsx';
import PharmacyRegister from './pages/PharmacyRegister.jsx';
import PharmacyAdminDashboard from './pages/PharmacyAdminDashboard.jsx';

const AppContent = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location]);

  // Paths that use their own full-screen layout (no shared navbar/footer)
  const noLayoutPaths = ['/login', '/register', '/register-hospital', '/hospital-admin', '/admin', '/pharmacy-login', '/pharmacy-register', '/pharmacy-admin'];
  const showLayout = !noLayoutPaths.some(p => location.pathname.startsWith(p));

  // Show a floating Back to Home button on standalone dashboard/registration pages (Login/Register/PharmacyLogin already have inline ones)
  const needsFloatingBack = ['/register-hospital', '/hospital-admin', '/admin', '/pharmacy-register', '/pharmacy-admin'].some((p) =>
    location.pathname.startsWith(p)
  );

  return (
    <div className="flex flex-col min-h-screen">
      {showLayout && <Navbar onMenuToggle={() => setSidebarOpen(!sidebarOpen)} />}
      {needsFloatingBack && (
        <Link
          to="/"
          className="fixed bottom-5 left-5 z-[60] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold shadow-lg transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Home</span>
        </Link>
      )}

      <div className="flex-1">
        {showLayout && <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />}

        <main className="flex-1 w-full">
          <Routes>
            {/* Public routes: Landing page + Sign In / Sign Up */}
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/pharmacy-login" element={<PharmacyLogin />} />
            <Route path="/pharmacy-register" element={<PharmacyRegister />} />

            {/* All feature & portal routes require login */}
            <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/hospitals" element={<ProtectedRoute><Hospitals /></ProtectedRoute>} />
            <Route path="/pharmacies" element={<ProtectedRoute><Pharmacies /></ProtectedRoute>} />
            <Route path="/blood-donors" element={<ProtectedRoute><BloodDonors /></ProtectedRoute>} />
            <Route path="/blood-donor-form" element={<ProtectedRoute><BloodDonorForm /></ProtectedRoute>} />
            <Route path="/blood-requests" element={<ProtectedRoute><BloodRequests /></ProtectedRoute>} />
            <Route path="/blood-request-form" element={<ProtectedRoute><BloodRequestForm /></ProtectedRoute>} />
            <Route path="/report-resource" element={<ProtectedRoute><ReportResource /></ProtectedRoute>} />
            <Route path="/resource-form" element={<ProtectedRoute><ResourceForm /></ProtectedRoute>} />
            <Route path="/emergency" element={<ProtectedRoute><Emergency /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/patient-portal" element={<ProtectedRoute><PatientPortal /></ProtectedRoute>} />
            <Route path="/interactive-anatomy" element={<ProtectedRoute><InteractiveAnatomy /></ProtectedRoute>} />
            <Route path="/annual-checkup" element={<ProtectedRoute><AnnualCheckup /></ProtectedRoute>} />
            <Route path="/appointments" element={<ProtectedRoute><Appointments /></ProtectedRoute>} />
            <Route path="/ai-assistant" element={<ProtectedRoute><AIAssistant /></ProtectedRoute>} />
            {/* ── Hospital Admin Routes ── */}
            <Route path="/register-hospital" element={<ProtectedRoute><RegisterHospital /></ProtectedRoute>} />
            <Route path="/hospital-admin" element={<ProtectedRoute><HospitalAdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/dashboard" element={<ProtectedRoute><HospitalAdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/appointments" element={<ProtectedRoute><AdminAppointments /></ProtectedRoute>} />
            <Route path="/admin/patients" element={<ProtectedRoute><AdminPatients /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute><AdminSettings /></ProtectedRoute>} />
            {/* ── Pharmacy Admin Routes ── */}
            <Route path="/pharmacy-admin" element={<ProtectedRoute><PharmacyAdminDashboard /></ProtectedRoute>} />
          </Routes>
        </main>
      </div>

      {showLayout && <Footer />}

      <Chatbot />

      <ToastContainer
        position="bottom-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
      />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <LocationProvider>
          <ClinicalStateProvider>
            <AppContent />
          </ClinicalStateProvider>
        </LocationProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;

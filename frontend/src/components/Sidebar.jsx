import React, { useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Activity,
  BarChart3,
  Cpu,
  Calendar,
  Building2,
  Pill,
  Droplets,
  AlertTriangle,
  Share2,
  User,
  LogOut,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext.jsx';

const Sidebar = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isAuthenticated } = useContext(AuthContext);

  const menuItems = [
    { icon: Home, label: 'Diagnostic Home', path: '/' },
    { icon: Activity, label: '3D Body Systems', path: '/interactive-anatomy' },
    { icon: BarChart3, label: 'BioSync Portal', path: '/patient-portal' },
    { icon: Cpu, label: 'AI Disease Predictor', path: '/ai-assistant' },
    { icon: LayoutDashboard, label: 'Facility Dashboard', path: '/dashboard' },
    { icon: Calendar, label: 'Appointments & Rx', path: '/appointments' },
    { icon: Building2, label: 'Nearby Hospitals', path: '/hospitals' },
    { icon: Pill, label: 'Pharmacies', path: '/pharmacies' },
    { icon: Droplets, label: 'Blood Donors', path: '/blood-donors' },
    { icon: AlertTriangle, label: 'Blood Requests', path: '/blood-requests' },
    { icon: Share2, label: 'Resource Center', path: '/report-resource' },
    { icon: AlertTriangle, label: 'Emergency SOS', path: '/emergency' },
  ];

  const handleNavigation = (path) => {
    navigate(path);
    onClose();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/35 backdrop-blur-sm z-[60] transition-opacity"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed left-0 top-0 h-screen w-76 max-w-[85vw] bg-white border-r border-slate-200/80 shadow-2xl transform transition-transform duration-300 z-[70] flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 flex items-center justify-between border-b border-slate-200/70">
          <div>
            <div className="text-xs font-bold uppercase tracking-widest text-[#0066FF]">
              MedAccess M+
            </div>
            <h2 className="text-lg font-extrabold font-headline text-[#111315]">
              Clinical Directory
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#F4F5F7] hover:bg-slate-200 flex items-center justify-center text-slate-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNavigation(item.path)}
                className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-[#111315] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-[#F4F5F7] hover:text-[#111315]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200/70 bg-[#F7F8FA] space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleNavigation('/register-hospital')}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:border-[#0066FF]"
            >
              Hospital Portal
            </button>
            <button
              type="button"
              onClick={() => handleNavigation('/pharmacy-login')}
              className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:border-[#0D7377]"
            >
              Pharmacy Login
            </button>
          </div>

          {isAuthenticated && (
            <div className="pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleNavigation('/profile')}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#0066FF]/10 text-[#0066FF] text-xs font-semibold"
              >
                <User className="w-3.5 h-3.5" />
                <span>{user?.name || 'Profile'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                  onClose();
                }}
                className="px-3 py-2.5 rounded-xl bg-red-50 text-red-600 text-xs font-semibold flex items-center gap-1"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;

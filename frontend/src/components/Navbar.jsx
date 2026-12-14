import React, { useContext, useState, useEffect } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Home,
  Activity,
  BarChart3,
  Cpu,
  Building2,
  FileText,
  Bell,
  Menu,
  ArrowUpRight,
  ArrowLeft,
  LogOut,
  Plus,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext.jsx';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout, isAuthenticated } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const isHospitalAdmin = user?.role === 'hospital_admin';

  const navLinks = isHospitalAdmin
    ? [
        { label: 'Admin Desk', path: '/hospital-admin', icon: BarChart3 },
        { label: 'Body Systems', path: '/interactive-anatomy', icon: Activity },
        { label: 'Hospitals', path: '/hospitals', icon: Building2 },
      ]
    : [
        { label: 'Home', path: '/', icon: Home },
        { label: 'Body Systems', path: '/interactive-anatomy', icon: Activity },
        { label: 'Analytics', path: '/patient-portal', icon: BarChart3 },
        { label: 'AI Expert', path: '/ai-assistant', icon: Cpu },
        { label: 'Hospitals', path: '/hospitals', icon: Building2 },
        { label: 'Checkup', path: '/annual-checkup', icon: FileText },
      ];

  return (
    <>
      <header className="fixed top-0 inset-x-0 z-50 px-4 md:px-8 pt-3 pb-2 bg-[#F4F5F7]/85 backdrop-blur-md pointer-events-none">
        <div className="max-w-[1440px] mx-auto pointer-events-auto bg-white/90 backdrop-blur-xl border border-slate-200/80 rounded-full px-4 md:px-6 py-2.5 shadow-[0_8px_30px_rgba(15,23,42,0.06)] flex items-center justify-between gap-4">
          {/* Left Brand Mark matching BioSync & M+ */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onMenuToggle}
              aria-label="Open menu"
              className="w-9 h-9 rounded-full bg-[#F4F5F7] hover:bg-slate-200/80 flex items-center justify-center text-slate-700 transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-xl bg-[#111315] text-white flex items-center justify-center shadow-sm group-hover:bg-[#0066FF] transition-colors">
                <Plus className="w-4 h-4 stroke-[3]" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-lg font-extrabold font-headline tracking-tight text-[#111315]">
                  MedAccess
                </span>
                <span className="text-xs font-extrabold text-[#0066FF]">M+</span>
              </div>
            </Link>
            {location.pathname !== '/' && (
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#DCE8FF]/80 hover:bg-[#0066FF] text-[#0F2958] hover:text-white text-[11px] font-bold transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Home</span>
              </Link>
            )}
          </div>

          {/* Center BioSync Floating Pill Switcher */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#F4F5F7] p-1 rounded-full border border-slate-200/60">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#111315] text-white shadow-sm'
                      : 'text-slate-600 hover:text-[#111315] hover:bg-white/70'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right Clinical Actions */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/emergency')}
              title="Emergency Services"
              className="relative w-9 h-9 rounded-full bg-[#F4F5F7] hover:bg-red-50 border border-slate-200/70 flex items-center justify-center text-slate-700 hover:text-red-600 transition-colors"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#EF233C]" />
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/profile')}
                  className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#F4F5F7] hover:bg-slate-200/70 border border-slate-200/70 transition-colors"
                >
                  <span className="w-7 h-7 rounded-full bg-[#0F2958] text-white text-xs font-bold flex items-center justify-center">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="hidden md:inline text-xs font-semibold text-[#111315] max-w-[90px] truncate">
                    {user?.name}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={logout}
                  title="Logout"
                  className="w-9 h-9 rounded-full bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="hidden sm:inline-flex px-4 py-2 rounded-full text-xs font-semibold text-[#111315] hover:bg-[#F4F5F7] transition-colors"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/register')}
                  className="flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full bg-[#111315] hover:bg-[#0066FF] text-white text-xs font-semibold transition-colors"
                >
                  <span>Start</span>
                  <span className="w-6 h-6 rounded-full bg-[#0066FF] flex items-center justify-center">
                    <ArrowUpRight className="w-3.5 h-3.5 text-white" />
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
};

export default Navbar;

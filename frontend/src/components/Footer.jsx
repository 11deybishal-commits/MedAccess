import React from 'react';
import { Link } from 'react-router-dom';
import { Plus, ArrowUpRight } from 'lucide-react';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-slate-200/70 py-10 px-6 md:px-12">
      <div className="max-w-[1440px] mx-auto flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#111315] text-white flex items-center justify-center">
            <Plus className="w-4 h-4 stroke-[3]" />
          </div>
          <div>
            <div className="text-base font-extrabold font-headline text-[#111315]">
              MedAccess <span className="text-[#0066FF]">M+</span>
            </div>
            <div className="text-xs text-slate-500">
              Diagnostic Expert System &amp; Clinical Intelligence • 2026
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-500">
          <Link to="/interactive-anatomy" className="hover:text-[#0066FF] transition-colors flex items-center gap-1">
            Body Systems <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link to="/ai-assistant" className="hover:text-[#0066FF] transition-colors flex items-center gap-1">
            AI Diagnostics <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link to="/patient-portal" className="hover:text-[#0066FF] transition-colors flex items-center gap-1">
            BioSync Analytics <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link to="/hospitals" className="hover:text-[#0066FF] transition-colors flex items-center gap-1">
            Hospital Network <ArrowUpRight className="w-3 h-3" />
          </Link>
          <Link to="/emergency" className="text-[#EF233C] hover:underline flex items-center gap-1">
            Emergency SOS <ArrowUpRight className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </footer>
  );
};

export default Footer;

import React from 'react';
import { useApp } from '../context/AppContext';
import {
  EnrolledBatchesIcon,
  HomeIcon,
  InstituteBuildingIcon,
  SettingsGearIcon
} from './CustomIcons';

const navItems = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'batch', label: 'Batches', Icon: EnrolledBatchesIcon },
  { id: 'app', label: 'Institutes', Icon: InstituteBuildingIcon },
  { id: 'setting', label: 'Settings', Icon: SettingsGearIcon }
];

export default function Header() {
  const { route, navigate, isAdmin, isDemo } = useApp();
  const activeTab = ['course', 'subject', 'chapter', 'lesson'].includes(route) ? 'batch' : route;

  return (
    <header className="hidden md:block sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-[#EDE8E8]">
      <div className="max-w-5xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <button onClick={() => navigate('home')} className="flex items-center gap-2.5 shrink-0">
          <img src="/logo.png" alt="Itachi Universe" className="w-9 h-9 rounded-xl shadow-sm bg-white p-0.5 border border-[#EDE8E8] object-contain" />
          <span className="font-extrabold text-[17px] tracking-tight text-slate-900">
            Itachi <span className="text-brand-600">Universe</span>
          </span>
        </button>

        <nav className="flex items-center gap-1 bg-[#F5F0F0] p-1 rounded-full border border-[#EAE2E2]">
          {navItems.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition ${
                  active ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {isAdmin && (
            <button onClick={() => navigate('admin')} className="px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold">
              Admin
            </button>
          )}
          {isDemo && !isAdmin && (
            <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[11px] font-extrabold">
              DEMO
            </span>
          )}
          <button
            onClick={() => navigate('live')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-600 text-xs font-extrabold"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-brand-600 animate-pulse" /> LIVE
          </button>
        </div>
      </div>
    </header>
  );
}

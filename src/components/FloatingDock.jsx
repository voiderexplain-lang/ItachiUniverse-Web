import React from 'react';
import { useApp } from '../context/AppContext';
import {
  EnrolledBatchesIcon,
  HomeIcon,
  InstituteBuildingIcon,
  SettingsGearIcon
} from './CustomIcons';

const tabs = [
  { id: 'home', label: 'Home', Icon: HomeIcon },
  { id: 'batch', label: 'Batches', Icon: EnrolledBatchesIcon },
  { id: 'app', label: 'Institutes', Icon: InstituteBuildingIcon },
  { id: 'setting', label: 'Settings', Icon: SettingsGearIcon }
];

export default function FloatingDock() {
  const { route, navigate } = useApp();
  const activeTab = ['course', 'subject', 'chapter', 'lesson'].includes(route) ? 'batch' : route;

  return (
    <div className="md:hidden fixed bottom-4 inset-x-4 z-40 pointer-events-none flex justify-center">
      <nav className="ed-dock pointer-events-auto w-full max-w-[360px] rounded-full p-1.5">
        <div className="grid grid-cols-4 gap-1">
          {tabs.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-full text-[10px] font-bold transition-all active:scale-[0.96] ${
                  active ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

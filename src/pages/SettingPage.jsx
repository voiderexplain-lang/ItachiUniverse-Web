import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import {
  ChevronRightIcon,
  DownloadIcon,
  KeyIcon,
  LogoutIcon,
  RefreshIcon,
  SmartphoneIcon,
  TrashIcon
} from '../components/CustomIcons';

function Toggle({ checked, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 ${checked ? 'bg-brand-600' : 'bg-slate-200'}`}
      aria-pressed={checked}
    >
      <div className={`w-5 h-5 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );
}

function SectionHeading({ title }) {
  return (
    <div className="flex items-center gap-2 px-1 mb-2.5">
      <span className="w-1 h-4 rounded-full bg-brand-600" />
      <h2 className="font-bold text-sm text-slate-900">{title}</h2>
    </div>
  );
}

export default function SettingPage() {
  const { prefs, setPrefs, deviceId, downloadsHistory, logout, notify, fetchCourses, isAdmin, navigate } = useApp();
  const [clearing, setClearing] = useState(false);

  const handleClearCache = async () => {
    setClearing(true);
    try {
      if (isAdmin) { try { await apiRequest('/admin/institutes/cache/clear', { method: 'POST', useAdmin: true }); } catch {} }
      localStorage.removeItem('itachi_playback_positions');
      await fetchCourses(true);
      notify('App cache cleared');
    } catch (err) {
      notify(err.message || 'Cache clear failed');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>

      {/* 1. Appearance & Display */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="Appearance & Display" />
        <div className="divide-y divide-slate-100">
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800">Dark mode</span>
            <Toggle checked={prefs.darkMode} onChange={(v) => setPrefs((p) => ({ ...p, darkMode: v }))} />
          </div>
          <button
            onClick={() => notify('Theme: Crimson Red')}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800">Color theme</span>
            <span className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              {prefs.colorTheme} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <button
            onClick={() => notify('App screen size: Default (100%)')}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800">App screen size</span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {prefs.screenScale} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800">Liquid &amp; blur effects</span>
            <Toggle checked={prefs.blurEffects} onChange={(v) => setPrefs((p) => ({ ...p, blurEffects: v }))} />
          </div>
        </div>
      </div>

      {/* 2. Playback & Storage */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="Playback & Storage" />
        <div className="divide-y divide-slate-100">
          <button
            onClick={() => notify('Using Built-in HLS Player')}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800">Default video player</span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {prefs.defaultPlayer} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800">Auto-play next lecture</span>
            <Toggle checked={prefs.autoPlayNext} onChange={(v) => setPrefs((p) => ({ ...p, autoPlayNext: v }))} />
          </div>
          <button
            onClick={handleClearCache}
            disabled={clearing}
            className="w-full py-3 flex items-center justify-between gap-3 text-left disabled:opacity-60"
          >
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <TrashIcon className="w-4 h-4 text-slate-400" /> Clear app cache
            </span>
            <span className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              {clearing ? 'Clearing...' : 'Clear'} <RefreshIcon className={`w-3.5 h-3.5 ${clearing ? 'animate-spin' : ''}`} />
            </span>
          </button>
        </div>
      </div>

      {/* 3. Account & Security (App Portal Login Only) */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="Account & Security" />
        <div className="divide-y divide-slate-100">
          <button
            onClick={() => notify(`${downloadsHistory.length} PDFs downloaded`)}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <DownloadIcon className="w-4 h-4 text-slate-400" /> Downloads
            </span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {downloadsHistory.length} saved <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <button
            onClick={() => notify('Update WEB_PIN inside your .env file')}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <KeyIcon className="w-4 h-4 text-slate-400" /> Account &amp; password
            </span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              PIN Lock <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <SmartphoneIcon className="w-4 h-4 text-slate-400" /> Device ID
            </span>
            <span className="text-xs font-mono font-semibold text-slate-500">{deviceId}</span>
          </div>
        </div>
      </div>

      {/* 4. App */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="App" />
        <div className="divide-y divide-slate-100">
          <button
            onClick={() => notify('You are on the latest version (1.0.21)')}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-medium text-slate-800">Check for updates</span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              Current version 1.0.21 <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          {isAdmin && (
            <button
              onClick={() => navigate('admin')}
              className="w-full py-3 flex items-center justify-between gap-3 text-left text-brand-600"
            >
              <span className="text-sm font-bold">Open Admin Panel</span>
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          )}
          <button
            onClick={logout}
            className="w-full py-3 flex items-center justify-between gap-3 text-left text-brand-600"
          >
            <span className="text-sm font-bold inline-flex items-center gap-2">
              <LogoutIcon className="w-4 h-4" /> Log out from this device
            </span>
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

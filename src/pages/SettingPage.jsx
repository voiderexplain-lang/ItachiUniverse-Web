import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { COLOR_THEMES, SCREEN_SCALES, useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import {
  CheckmarkIcon,
  ChevronRightIcon,
  CloseIcon,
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

function ModalShell({ title, onClose, children }) {
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="fixed inset-0 z-[90] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="w-full max-w-sm bg-white border border-[#EDE8E8] rounded-3xl p-5 shadow-2xl space-y-4 animate-fade-in my-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-extrabold text-base text-slate-900">{title}</h3>
          <button onClick={onClose} className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600">
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}

const PLAYER_OPTIONS = ['Built-in HLS Player', 'External Player'];

export default function SettingPage() {
  const {
    prefs, setPrefs, deviceId, downloadsHistory, clearDownloadsHistory,
    logout, notify, fetchCourses, isAdmin, isPremium, isDemo, expiresAt,
    loginAsAdmin, openAuthGate, navigate
  } = useApp();

  const [clearing, setClearing] = useState(false);
  const [modal, setModal] = useState(null); // theme | scale | player | downloads | account | adminLogin
  const [adminPwd, setAdminPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleCopyDeviceId = async () => {
    try {
      await navigator.clipboard.writeText(deviceId);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = deviceId;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    notify('Device ID copied');
  };

  const handleClearCache = async () => {
    setClearing(true);
    try {
      if (isAdmin) { try { await apiRequest('/admin/institutes/cache/clear', { method: 'POST', useAdmin: true }); } catch {} }
      localStorage.removeItem('itachi_playback_positions');
      await fetchCourses(true);
      notify('App cache cleared & refreshed');
    } catch (err) {
      notify(err.message || 'Cache clear failed');
    } finally {
      setClearing(false);
    }
  };

  const handleCheckUpdates = async () => {
    setCheckingUpdate(true);
    try {
      const cfg = await apiRequest('/app-config', { skipAuthTrigger: true });
      notify(cfg?.latest_version ? `Latest version: ${cfg.latest_version}` : 'You are on the latest version (2.1)');
    } catch {
      notify('You are on the latest version (2.1)');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleAdminLoginSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await loginAsAdmin(adminPwd);
      setAdminPwd('');
      setModal(null);
      navigate('admin');
    } catch (err) {
      notify(err.message || 'Invalid admin password');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (newPwd.trim().length < 4) {
      notify('Password must be at least 4 characters');
      return;
    }
    setBusy(true);
    try {
      await apiRequest('/password', { method: 'POST', body: JSON.stringify({ password: newPwd.trim() }) });
      setNewPwd('');
      notify('Account password updated!');
    } catch (err) {
      notify(err.message || 'Failed to update password');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveContact = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiRequest('/account/contact', {
        method: 'POST',
        body: JSON.stringify({ phone: contactPhone.trim(), email: contactEmail.trim() })
      });
      notify('Recovery phone/email saved for OTP!');
    } catch (err) {
      notify(err.message || 'Failed to save contact');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Settings</h1>
        <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${
          isAdmin ? 'bg-slate-900 text-white' : isPremium ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
        }`}>
          {isAdmin ? 'ADMIN' : isPremium ? 'PREMIUM' : 'DEMO MODE'}
        </span>
      </div>

      {/* 1. Appearance & Display (Dark Mode Removed) */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="Appearance & Display" />
        <div className="divide-y divide-slate-100">
          <button onClick={() => setModal('theme')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
            <span className="text-sm font-medium text-slate-800">Color theme</span>
            <span className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              {prefs.colorTheme} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <button onClick={() => setModal('scale')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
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
          <button onClick={() => setModal('player')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
            <span className="text-sm font-medium text-slate-800">Default video player</span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {prefs.defaultPlayer} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <div className="py-3 flex items-center justify-between gap-3">
            <span className="text-sm font-medium text-slate-800">Auto-play next lecture</span>
            <Toggle checked={prefs.autoPlayNext} onChange={(v) => setPrefs((p) => ({ ...p, autoPlayNext: v }))} />
          </div>
          <button onClick={handleClearCache} disabled={clearing} className="w-full py-3 flex items-center justify-between gap-3 text-left disabled:opacity-60">
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <TrashIcon className="w-4 h-4 text-slate-400" /> Clear app cache
            </span>
            <span className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">
              {clearing ? 'Clearing...' : 'Clear'} <RefreshIcon className={`w-3.5 h-3.5 ${clearing ? 'animate-spin' : ''}`} />
            </span>
          </button>
        </div>
      </div>

      {/* 3. Account & Security */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="Account & Security" />
        <div className="divide-y divide-slate-100">
          <button onClick={() => setModal('downloads')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <DownloadIcon className="w-4 h-4 text-slate-400" /> Downloads
            </span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {downloadsHistory.length} saved <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>

          {isDemo && !isPremium ? (
            <button onClick={() => openAuthGate('key')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
              <span className="text-sm font-bold text-brand-600 inline-flex items-center gap-2">
                <KeyIcon className="w-4 h-4" /> Activate Premium Key / Log in
              </span>
              <ChevronRightIcon className="w-4 h-4 text-brand-600" />
            </button>
          ) : (
            <button onClick={() => setModal('account')} className="w-full py-3 flex items-center justify-between gap-3 text-left">
              <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
                <KeyIcon className="w-4 h-4 text-slate-400" /> Account &amp; password
              </span>
              <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                {expiresAt ? `Valid till ${expiresAt.slice(0, 10)}` : 'Manage'} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
              </span>
            </button>
          )}

          <button onClick={handleCopyDeviceId} className="w-full py-3 flex items-center justify-between gap-3 text-left">
            <span className="text-sm font-medium text-slate-800 inline-flex items-center gap-2">
              <SmartphoneIcon className="w-4 h-4 text-slate-400" /> Device ID
            </span>
            <span className="text-xs font-mono font-bold text-brand-600">{deviceId}</span>
          </button>
        </div>
      </div>

      {/* 4. App & Admin Panel */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-1">
        <SectionHeading title="App & Admin" />
        <div className="divide-y divide-slate-100">
          <button
            onClick={() => (isAdmin ? navigate('admin') : setModal('adminLogin'))}
            className="w-full py-3 flex items-center justify-between gap-3 text-left"
          >
            <span className="text-sm font-bold text-slate-900">
              {isAdmin ? 'Open Admin Panel' : 'Admin Panel Login'}
            </span>
            <span className="text-xs font-bold text-brand-600 inline-flex items-center gap-1">
              {isAdmin ? 'Open' : 'Sign in'} <ChevronRightIcon className="w-4 h-4" />
            </span>
          </button>
          <button onClick={handleCheckUpdates} disabled={checkingUpdate} className="w-full py-3 flex items-center justify-between gap-3 text-left">
            <span className="text-sm font-medium text-slate-800">Check for updates</span>
            <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
              {checkingUpdate ? 'Checking...' : 'Version 2.1'} <ChevronRightIcon className="w-4 h-4 text-slate-400" />
            </span>
          </button>
          <button onClick={logout} className="w-full py-3 flex items-center justify-between gap-3 text-left text-brand-600">
            <span className="text-sm font-bold inline-flex items-center gap-2">
              <LogoutIcon className="w-4 h-4" /> Log out from this device
            </span>
            <ChevronRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Modals */}
      {modal === 'theme' && (
        <ModalShell title="Select Color Theme" onClose={() => setModal(null)}>
          <div className="space-y-2">
            {Object.entries(COLOR_THEMES).map(([name, pal]) => (
              <button
                key={name}
                onClick={() => { setPrefs((p) => ({ ...p, colorTheme: name })); setModal(null); notify(`Theme: ${name}`); }}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between ${prefs.colorTheme === name ? 'border-brand-600 bg-brand-50' : 'border-[#EDE8E8]'}`}
              >
                <span className="flex items-center gap-2.5 text-sm font-bold text-slate-900">
                  <span className="w-5 h-5 rounded-full" style={{ backgroundColor: `rgb(${pal[600]})` }} />
                  {name}
                </span>
                {prefs.colorTheme === name && <CheckmarkIcon className="w-4 h-4 text-brand-600" />}
              </button>
            ))}
          </div>
        </ModalShell>
      )}

      {modal === 'scale' && (
        <ModalShell title="App Screen Size" onClose={() => setModal(null)}>
          <div className="space-y-2">
            {Object.keys(SCREEN_SCALES).map((label) => (
              <button
                key={label}
                onClick={() => { setPrefs((p) => ({ ...p, screenScale: label })); setModal(null); notify(`Screen size: ${label}`); }}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between text-sm font-bold ${prefs.screenScale === label ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-[#EDE8E8] text-slate-800'}`}
              >
                <span>{label}</span>
                {prefs.screenScale === label && <CheckmarkIcon className="w-4 h-4 text-brand-600" />}
              </button>
            ))}
          </div>
        </ModalShell>
      )}

      {modal === 'player' && (
        <ModalShell title="Default Video Player" onClose={() => setModal(null)}>
          <div className="space-y-2">
            {PLAYER_OPTIONS.map((label) => (
              <button
                key={label}
                onClick={() => { setPrefs((p) => ({ ...p, defaultPlayer: label })); setModal(null); notify(`Player: ${label}`); }}
                className={`w-full p-3 rounded-2xl border flex items-center justify-between text-sm font-bold ${prefs.defaultPlayer === label ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-[#EDE8E8] text-slate-800'}`}
              >
                <span>{label}</span>
                {prefs.defaultPlayer === label && <CheckmarkIcon className="w-4 h-4 text-brand-600" />}
              </button>
            ))}
          </div>
        </ModalShell>
      )}

      {modal === 'downloads' && (
        <ModalShell title={`Downloads (${downloadsHistory.length})`} onClose={() => setModal(null)}>
          {downloadsHistory.length ? (
            <div className="space-y-3">
              <div className="max-h-60 overflow-y-auto space-y-2">
                {downloadsHistory.map((d, i) => (
                  <div key={i} className="p-2.5 rounded-xl bg-[#FAF7F7] border border-[#EDE8E8]">
                    <p className="text-xs font-bold text-slate-900 truncate">{d.title}</p>
                    <p className="text-[10px] text-slate-500">{d.date}</p>
                  </div>
                ))}
              </div>
              <button onClick={clearDownloadsHistory} className="w-full py-2.5 rounded-2xl bg-brand-50 text-brand-600 text-xs font-bold">
                Clear History
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-500 text-center py-4">No downloaded PDFs yet.</p>
          )}
        </ModalShell>
      )}

      {modal === 'account' && (
        <ModalShell title="Account & Password" onClose={() => setModal(null)}>
          <div className="space-y-4">
            <form onSubmit={handleSavePassword} className="space-y-2">
              <p className="text-xs font-bold text-slate-700">Set / Update Login Password</p>
              <input
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
                placeholder="New password (min 4 chars)"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F7] border border-[#EDE8E8] text-xs outline-none focus:border-brand-600"
              />
              <button disabled={busy} className="w-full py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold">
                Save Password
              </button>
            </form>
            <form onSubmit={handleSaveContact} className="space-y-2 border-t border-slate-100 pt-3">
              <p className="text-xs font-bold text-slate-700">Save Phone / Email for OTP Login</p>
              <input
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="10-digit Mobile (for Telegram OTP)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F7] border border-[#EDE8E8] text-xs outline-none focus:border-brand-600"
              />
              <input
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="Email address (for Email OTP)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F7] border border-[#EDE8E8] text-xs outline-none focus:border-brand-600"
              />
              <button disabled={busy} className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold">
                Save Contact
              </button>
            </form>
          </div>
        </ModalShell>
      )}

      {modal === 'adminLogin' && (
        <ModalShell title="Admin Panel Login" onClose={() => setModal(null)}>
          <form onSubmit={handleAdminLoginSubmit} className="space-y-3">
            <input
              type="password"
              value={adminPwd}
              onChange={(e) => setAdminPwd(e.target.value)}
              placeholder="Enter Admin Password"
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none text-sm"
            />
            <button disabled={busy} className="w-full py-3 rounded-2xl bg-brand-600 text-white font-extrabold text-sm">
              {busy ? 'Signing in...' : 'Open Admin Panel'}
            </button>
          </form>
        </ModalShell>
      )}
    </div>
  );
}

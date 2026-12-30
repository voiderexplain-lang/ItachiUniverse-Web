import React, { useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { CheckmarkIcon, KeyIcon, PaidCoursesIcon, UserAccountIcon } from './CustomIcons';

export default function PinGate() {
  const { deviceId, activateWithKey, loginWithPassword, loginAsAdmin, notify } = useApp();
  const [tab, setTab] = useState('key'); // key | password | admin
  const [keyInput, setKeyInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);

  const handleLogoTap = () => {
    tapCountRef.current += 1;
    clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 7) {
      tapCountRef.current = 0;
      setTab('admin');
      setErr('');
      notify('Admin login unlocked');
      return;
    }
    tapTimerRef.current = setTimeout(() => {
      tapCountRef.current = 0;
    }, 2200);
  };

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
    setCopied(true);
    notify('Device ID copied');
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (tab === 'key') {
        await activateWithKey(keyInput);
      } else if (tab === 'password') {
        await loginWithPassword(passwordInput);
      } else {
        await loginAsAdmin(adminPass);
      }
    } catch (ex) {
      setErr(ex.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F7] flex items-center justify-center p-4">
      <div className={`w-full max-w-sm bg-white border border-[#EDE8E8] rounded-3xl p-6 shadow-xl space-y-5 ${err ? 'animate-shake' : ''}`}>
        {/* 7-Tap Logo Header */}
        <div className="text-center space-y-2">
          <button
            type="button"
            onClick={handleLogoTap}
            className="w-14 h-14 mx-auto rounded-2xl bg-brand-600 text-white flex items-center justify-center shadow-md active:scale-95 transition"
            aria-label="Itachi Universe"
          >
            <PaidCoursesIcon className="w-7 h-7" />
          </button>
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
              Itachi <span className="text-brand-600">Universe</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">Activate your device or sign in to study</p>
          </div>
        </div>

        {/* Hardware Device ID Card + 1-Tap Copy */}
        <div className="rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Device ID</p>
            <p className="font-mono text-xs font-extrabold text-slate-800 truncate">{deviceId}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyDeviceId}
            className="px-3 py-1.5 rounded-full bg-white border border-[#EDE8E8] hover:border-brand-300 text-xs font-bold text-brand-600 inline-flex items-center gap-1 shrink-0 transition"
          >
            {copied ? <><CheckmarkIcon className="w-3.5 h-3.5" /> Copied</> : 'Copy'}
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-[#F5F0F0] p-1 rounded-full text-xs font-bold">
          <button
            type="button"
            onClick={() => { setTab('key'); setErr(''); }}
            className={`py-2 rounded-full inline-flex items-center justify-center gap-1.5 transition ${
              tab === 'key' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            <KeyIcon className="w-3.5 h-3.5" /> Activate Key
          </button>
          <button
            type="button"
            onClick={() => { setTab('password'); setErr(''); }}
            className={`py-2 rounded-full inline-flex items-center justify-center gap-1.5 transition ${
              tab === 'password' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'
            }`}
          >
            <UserAccountIcon className="w-3.5 h-3.5" /> Password
          </button>
        </div>

        {tab === 'admin' && (
          <div className="px-3 py-2 rounded-2xl bg-brand-50 border border-brand-200 text-xs font-bold text-brand-700 text-center">
            Admin Portal Sign-In
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === 'key' && (
            <input
              required
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Enter Activation Key (e.g. XXXX-XXXX-XXXX)"
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] text-sm font-mono text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-brand-600 outline-none"
            />
          )}

          {tab === 'password' && (
            <input
              required
              type="password"
              value={passwordInput}
              onChange={(e) => setPasswordInput(e.target.value)}
              placeholder="Enter your account password"
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 outline-none"
            />
          )}

          {tab === 'admin' && (
            <input
              required
              type="password"
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              placeholder="Enter Admin Password"
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 outline-none"
            />
          )}

          {err && <p className="text-xs font-semibold text-brand-600 text-center">{err}</p>}

          <button
            disabled={busy}
            type="submit"
            className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition active:scale-[0.98]"
          >
            {busy ? 'Please wait...' : tab === 'key' ? 'Activate & Continue' : tab === 'password' ? 'Sign In' : 'Sign In as Admin'}
          </button>
        </form>
      </div>
    </div>
  );
}

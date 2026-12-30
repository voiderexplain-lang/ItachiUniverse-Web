import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { nativeOpenExternal } from '../utils/nativeBridge';
import {
  BackArrowIcon,
  CheckmarkIcon,
  KeyIcon,
  UserAccountIcon,
  VideoPlayIcon
} from './CustomIcons';

export default function PinGate() {
  const {
    deviceId,
    shopBotUrl,
    authGateInitialView,
    enterDemoMode,
    activateWithKey,
    loginWithPassword,
    sendLoginOtp,
    verifyLoginOtp,
    loginAsAdmin,
    notify
  } = useApp();

  const [view, setView] = useState(authGateInitialView || 'welcome'); // welcome | key | login | admin
  const [loginMode, setLoginMode] = useState('password'); // password | otp
  const [otpChannel, setOtpChannel] = useState('telegram'); // telegram | email

  const [keyInput, setKeyInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [otpIdent, setOtpIdent] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSentMsg, setOtpSentMsg] = useState('');
  const [otpBotLink, setOtpBotLink] = useState('');
  const [adminPass, setAdminPass] = useState('');

  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (authGateInitialView) setView(authGateInitialView);
  }, [authGateInitialView]);

  const tapCountRef = useRef(0);
  const tapTimerRef = useRef(null);

  const handleLogoTap = () => {
    tapCountRef.current += 1;
    clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 7) {
      tapCountRef.current = 0;
      setView('admin');
      setErr('');
      notify('Admin login unlocked');
      return;
    }
    tapTimerRef.current = setTimeout(() => { tapCountRef.current = 0; }, 2200);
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

  const handleKeySubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await activateWithKey(keyInput);
    } catch (ex) {
      setErr(ex.message || 'Activation failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await loginWithPassword(passwordInput);
    } catch (ex) {
      setErr(ex.message || 'Wrong password');
    } finally {
      setBusy(false);
    }
  };

  const handleSendOtp = async () => {
    if (!otpIdent.trim()) {
      setErr('Enter your registered phone number or email');
      return;
    }
    setErr('');
    setBusy(true);
    try {
      const res = await sendLoginOtp(otpIdent, otpChannel);
      if (res?.link) {
        setOtpBotLink(res.link);
        setOtpSentMsg('Tap "Open Telegram Bot" below to get your 6-digit OTP code.');
        nativeOpenExternal(res.link);
      } else {
        setOtpSentMsg(`OTP sent to ${res?.sent_to || otpIdent}`);
      }
    } catch (ex) {
      setErr(ex.message || 'Could not send OTP');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await verifyLoginOtp(otpIdent, otpCode);
    } catch (ex) {
      setErr(ex.message || 'Invalid or expired OTP');
    } finally {
      setBusy(false);
    }
  };

  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      await loginAsAdmin(adminPass);
    } catch (ex) {
      setErr(ex.message || 'Invalid admin password');
    } finally {
      setBusy(false);
    }
  };

  if (view === 'welcome') {
    return (
      <div className="min-h-screen bg-[#FAF7F7] flex flex-col justify-between px-5 py-8 max-w-md mx-auto animate-fade-in">
        <div className="space-y-6">
          {/* Top Logo (7-tap for Admin) */}
          <div className="pt-2 space-y-4">
            <button
              type="button"
              onClick={handleLogoTap}
              className="w-16 h-16 rounded-2xl bg-white shadow-md border border-[#EDE8E8] p-1.5 flex items-center justify-center active:scale-95 transition overflow-hidden"
              aria-label="Itachi Universe"
            >
              <img src="/logo.png" alt="Itachi Universe" className="w-full h-full object-contain" />
            </button>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Itachi Universe</h1>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Learn at your own pace. Subject-wise videos and PDFs, all in one place.
              </p>
            </div>
          </div>

          {/* 4 Exact Options matching Old App */}
          <div className="space-y-3.5">
            {/* 1. Demo Mode */}
            <button
              type="button"
              onClick={enterDemoMode}
              className="w-full bg-white border border-[#E7E0E0] hover:border-brand-300 rounded-3xl p-4 flex items-center gap-3.5 text-left shadow-sm active:scale-[0.99] transition"
            >
              <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <VideoPlayIcon className="w-5 h-5 ml-0.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-[15px] text-slate-900">Demo Mode</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Browse everything. Only free lectures play.</p>
              </div>
              <span className="text-[11px] font-extrabold tracking-wider text-brand-600 shrink-0">DEMO</span>
            </button>

            {/* 2. Enter Premium Key */}
            <button
              type="button"
              onClick={() => { setErr(''); setView('key'); }}
              className="w-full bg-brand-100/75 border border-brand-200 hover:border-brand-500 rounded-3xl p-4 flex items-center gap-3.5 text-left shadow-sm active:scale-[0.99] transition"
            >
              <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <KeyIcon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-[15px] text-slate-900">Enter Premium Key</p>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">Enter your key to unlock the full course</p>
              </div>
            </button>

            {/* 3. Log in (Password + OTP) */}
            <button
              type="button"
              onClick={() => { setErr(''); setLoginMode('password'); setView('login'); }}
              className="w-full bg-white border border-[#E7E0E0] hover:border-brand-300 rounded-3xl p-4 flex items-center gap-3.5 text-left shadow-sm active:scale-[0.99] transition"
            >
              <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <UserAccountIcon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-[15px] text-slate-900">Log in</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Already created a password? Log in with Password or OTP</p>
              </div>
            </button>

            {/* 4. Get Premium */}
            <button
              type="button"
              onClick={() => nativeOpenExternal(shopBotUrl)}
              className="w-full bg-white border border-[#E7E0E0] hover:border-brand-300 rounded-3xl p-4 flex items-center gap-3.5 text-left shadow-sm active:scale-[0.99] transition"
            >
              <div className="w-12 h-12 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-extrabold text-[15px] text-slate-900">Get Premium</p>
                <p className="text-xs text-slate-500 mt-0.5 leading-snug">Pay in Telegram and get your key instantly</p>
              </div>
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500 pt-8">
          One key, one device. Your key works only on your phone.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7F7] flex items-center justify-center p-4 animate-fade-in">
      <div className={`w-full max-w-sm bg-white border border-[#EDE8E8] rounded-3xl p-6 shadow-xl space-y-5 ${err ? 'animate-shake' : ''}`}>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { setErr(''); setView('welcome'); }}
            className="w-9 h-9 rounded-full bg-brand-50 text-brand-600 flex items-center justify-center shrink-0"
            aria-label="Back"
          >
            <BackArrowIcon className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg font-extrabold text-slate-900 truncate">
              {view === 'key' ? 'Enter Premium Key' : view === 'admin' ? 'Admin Login' : 'Student Log in'}
            </h2>
            <p className="text-xs text-slate-500 truncate">Itachi Universe</p>
          </div>
        </div>

        {/* Device ID + 1-Tap Copy */}
        <div className="rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Device ID</p>
            <p className="font-mono text-xs font-extrabold text-slate-800 truncate">{deviceId}</p>
          </div>
          <button
            type="button"
            onClick={handleCopyDeviceId}
            className="px-3 py-1.5 rounded-full bg-white border border-[#EDE8E8] hover:border-brand-300 text-xs font-bold text-brand-600 inline-flex items-center gap-1 shrink-0"
          >
            {copied ? <><CheckmarkIcon className="w-3.5 h-3.5" /> Copied</> : 'Copy'}
          </button>
        </div>

        {view === 'key' && (
          <form onSubmit={handleKeySubmit} className="space-y-3.5">
            <input
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
              placeholder="XXXX-XXXX-XXXX-XXXX"
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none font-mono text-sm font-bold text-slate-900"
            />
            {err && <p className="text-xs font-semibold text-brand-600">{err}</p>}
            <button disabled={busy} className="w-full py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-sm disabled:opacity-60">
              {busy ? 'Activating...' : 'Activate Premium'}
            </button>
          </form>
        )}

        {view === 'login' && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-1 bg-[#F5F0F0] p-1 rounded-full text-xs font-bold">
              <button type="button" onClick={() => { setLoginMode('password'); setErr(''); }} className={`py-2 rounded-full transition ${loginMode === 'password' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}>
                Password
              </button>
              <button type="button" onClick={() => { setLoginMode('otp'); setErr(''); }} className={`py-2 rounded-full transition ${loginMode === 'otp' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}>
                OTP Login
              </button>
            </div>

            {loginMode === 'password' ? (
              <form onSubmit={handlePasswordSubmit} className="space-y-3.5">
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="Enter your account password"
                  required
                  className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none text-sm text-slate-900"
                />
                {err && <p className="text-xs font-semibold text-brand-600">{err}</p>}
                <button disabled={busy} className="w-full py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-sm disabled:opacity-60">
                  {busy ? 'Signing in...' : 'Log in'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-3">
                <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                  <button type="button" onClick={() => setOtpChannel('telegram')} className={`py-2 rounded-xl border ${otpChannel === 'telegram' ? 'bg-brand-50 border-brand-500 text-brand-600' : 'border-[#EDE8E8] text-slate-600'}`}>
                    Telegram OTP
                  </button>
                  <button type="button" onClick={() => setOtpChannel('email')} className={`py-2 rounded-xl border ${otpChannel === 'email' ? 'bg-brand-50 border-brand-500 text-brand-600' : 'border-[#EDE8E8] text-slate-600'}`}>
                    Email OTP
                  </button>
                </div>
                <input
                  value={otpIdent}
                  onChange={(e) => setOtpIdent(e.target.value)}
                  placeholder={otpChannel === 'telegram' ? 'Registered phone number' : 'Registered email address'}
                  required
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none text-sm"
                />
                <button type="button" disabled={busy} onClick={handleSendOtp} className="w-full py-2.5 rounded-2xl bg-brand-50 hover:bg-brand-100 text-brand-600 font-bold text-xs">
                  {busy ? 'Sending...' : 'Send OTP Code'}
                </button>
                {otpSentMsg && <p className="text-xs font-semibold text-emerald-700">{otpSentMsg}</p>}
                {otpBotLink && (
                  <button type="button" onClick={() => nativeOpenExternal(otpBotLink)} className="w-full py-2 rounded-xl bg-sky-50 text-sky-700 font-bold text-xs">
                    Open Telegram Bot
                  </button>
                )}
                <input
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  required
                  className="w-full px-4 py-2.5 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none text-sm font-mono tracking-widest"
                />
                {err && <p className="text-xs font-semibold text-brand-600">{err}</p>}
                <button disabled={busy} className="w-full py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white font-extrabold text-sm shadow-sm disabled:opacity-60">
                  {busy ? 'Verifying...' : 'Verify & Log in'}
                </button>
              </form>
            )}
          </div>
        )}

        {view === 'admin' && (
          <form onSubmit={handleAdminSubmit} className="space-y-3.5">
            <input
              type="password"
              value={adminPass}
              onChange={(e) => setAdminPass(e.target.value)}
              placeholder="Admin password"
              required
              className="w-full px-4 py-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] focus:border-brand-600 outline-none text-sm"
            />
            {err && <p className="text-xs font-semibold text-brand-600">{err}</p>}
            <button disabled={busy} className="w-full py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm shadow-sm disabled:opacity-60">
              {busy ? 'Signing in...' : 'Open Admin Panel'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

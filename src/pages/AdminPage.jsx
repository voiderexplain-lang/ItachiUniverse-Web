import React, { useCallback, useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest } from '../api/client';
import {
  CheckmarkIcon,
  CloseIcon,
  InstituteBuildingIcon,
  KeyIcon,
  PlusIcon,
  RefreshIcon,
  SearchIcon,
  TrashIcon,
  UserAccountIcon
} from '../components/CustomIcons';

export default function AdminPage() {
  const { isAdmin, navigate, notify, fetchCourses } = useApp();
  const [tab, setTab] = useState('devices'); // devices | global | accounts
  const [loading, setLoading] = useState(false);

  // Tab 1: Devices & Keys
  const [devices, setDevices] = useState([]);
  const [keys, setKeys] = useState([]);

  // Tab 2 & 3: Sessions + Directory
  const [sessions, setSessions] = useState([]);
  const [dirQuery, setDirQuery] = useState('');
  const [dirItems, setDirItems] = useState([]);
  const [addApp, setAddApp] = useState(null);
  const [addMode, setAddMode] = useState('password');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [userid, setUserid] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [cacheStats, setCacheStats] = useState(null);

  const loadDevicesAndKeys = useCallback(async () => {
    setLoading(true);
    try {
      const [dRes, kRes] = await Promise.allSettled([
        apiRequest('/admin/devices', { useAdmin: true }),
        apiRequest('/admin/keys', { useAdmin: true })
      ]);
      if (dRes.status === 'fulfilled') setDevices(Array.isArray(dRes.value) ? dRes.value : (dRes.value?.devices || []));
      if (kRes.status === 'fulfilled') setKeys(Array.isArray(kRes.value) ? kRes.value : (kRes.value?.keys || []));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const [res, stats] = await Promise.allSettled([
        apiRequest('/admin/institutes/sessions?scope=all', { useAdmin: true }),
        apiRequest('/admin/institutes/cache/stats', { useAdmin: true })
      ]);
      if (res.status === 'fulfilled') setSessions(Array.isArray(res.value?.sessions) ? res.value.sessions : []);
      if (stats.status === 'fulfilled') setCacheStats(stats.value || null);
    } catch (err) {
      notify(err.message || 'Failed to load sessions');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  const searchDir = useCallback(async (q) => {
    try {
      const qs = new URLSearchParams({ q: q || '', offset: '0', limit: '30' });
      const res = await apiRequest(`/api/appx/directory?${qs.toString()}`, { useAdmin: true });
      setDirItems(Array.isArray(res?.apps) ? res.apps : []);
    } catch {}
  }, []);

  useEffect(() => {
    if (!isAdmin) return;
    if (tab === 'devices') loadDevicesAndKeys();
    else {
      loadSessions();
      if (tab === 'global') searchDir(dirQuery);
    }
  }, [isAdmin, tab, loadDevicesAndKeys, loadSessions, searchDir, dirQuery]);

  if (!isAdmin) {
    return (
      <div className="ed-card rounded-3xl p-8 text-center space-y-3 max-w-md mx-auto">
        <p className="font-bold text-sm text-slate-900">Admin access required</p>
        <button onClick={() => navigate('home')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">Go Home</button>
      </div>
    );
  }

  const handleApproveDevice = async (deviceId) => {
    try {
      await apiRequest(`/admin/devices/${encodeURIComponent(deviceId)}/approve`, {
        method: 'POST',
        useAdmin: true,
        body: JSON.stringify({ days: 30 })
      });
      notify(`Approved ${deviceId}`);
      loadDevicesAndKeys();
    } catch (err) {
      notify(err.message || 'Approval failed');
    }
  };

  const handleSyncCache = async () => {
    try {
      await Promise.allSettled([
        apiRequest('/admin/institutes/cache/clear', { method: 'POST', useAdmin: true }),
        apiRequest('/admin/institutes/sync-now', { method: 'POST', useAdmin: true })
      ]);
      await Promise.all([fetchCourses(true), loadSessions()]);
      notify('Live classes, today feed & batches synced!');
    } catch (err) {
      notify(err.message || 'Sync failed');
    }
  };

  const handleToggleSession = async (id) => {
    try {
      await apiRequest(`/admin/institutes/sessions/${id}/toggle`, { method: 'POST', useAdmin: true });
      await Promise.all([loadSessions(), fetchCourses(true)]);
    } catch (err) {
      notify(err.message || 'Toggle failed');
    }
  };

  const handleDeleteSession = async (id) => {
    try {
      await apiRequest(`/admin/institutes/sessions/${id}`, { method: 'DELETE', useAdmin: true });
      notify('Connection deleted');
      await Promise.all([loadSessions(), fetchCourses(true)]);
    } catch (err) {
      notify(err.message || 'Delete failed');
    }
  };

  const handleAddGlobalSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (addMode === 'password') {
        await apiRequest('/admin/institutes/appx/login/password', {
          method: 'POST',
          useAdmin: true,
          body: JSON.stringify({ institute_name: addApp.name, api_url: addApp.api, email: email.trim(), password: pass.trim() })
        });
      } else if (addMode === 'otp') {
        if (!otpSent) {
          await apiRequest('/admin/institutes/appx/login/otp/send', {
            method: 'POST',
            useAdmin: true,
            body: JSON.stringify({ institute_name: addApp.name, api_url: addApp.api, mobile: mobile.trim() })
          });
          setOtpSent(true);
          notify('OTP sent');
          setBusy(false);
          return;
        }
        await apiRequest('/admin/institutes/appx/login/otp/verify', {
          method: 'POST',
          useAdmin: true,
          body: JSON.stringify({ institute_name: addApp.name, api_url: addApp.api, mobile: mobile.trim(), otp: otp.trim() })
        });
      } else {
        await apiRequest('/admin/institutes/appx/login/token', {
          method: 'POST',
          useAdmin: true,
          body: JSON.stringify({ institute_name: addApp.name, api_url: addApp.api, userid: userid.trim(), token: token.trim() })
        });
      }
      setAddApp(null);
      notify('Global institute added!');
      await Promise.all([loadSessions(), fetchCourses(true)]);
    } catch (err) {
      notify(err.message || 'Failed to add institute');
    } finally {
      setBusy(false);
    }
  };

  const adminSessions = sessions.filter((s) => s.scope === 'admin');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Admin Panel</h1>
          <p className="text-xs text-slate-500">Manage devices, global institutes, and connected accounts</p>
        </div>
        <button
          onClick={handleSyncCache}
          className="px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
        >
          <RefreshIcon className="w-3.5 h-3.5" /> Sync All Batches
        </button>
      </div>


      {cacheStats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="ed-card rounded-2xl p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase">DB Cached URLs</p>
            <p className="text-lg font-extrabold text-slate-900">{cacheStats.cached_videos ?? 0}</p>
          </div>
          <div className="ed-card rounded-2xl p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase">AppX Hits Saved</p>
            <p className="text-lg font-extrabold text-emerald-700">{cacheStats.cache_hits_saved ?? 0}</p>
          </div>
          <div className="ed-card rounded-2xl p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Live Now</p>
            <p className="text-lg font-extrabold text-brand-600">{cacheStats.live_now ?? 0}</p>
          </div>
          <div className="ed-card rounded-2xl p-3">
            <p className="text-[10px] font-bold text-slate-500 uppercase">Today&apos;s New</p>
            <p className="text-lg font-extrabold text-slate-900">{cacheStats.today_new ?? 0}</p>
          </div>
        </div>
      )}

      {/* 3 Admin Tabs */}
      <div className="flex flex-wrap gap-1.5 bg-[#F2ECEC] p-1 rounded-full border border-[#E6DDDD] text-xs font-bold w-fit">
        {[
          ['devices', 'Devices & Keys', KeyIcon],
          ['global', 'Global Institutes', InstituteBuildingIcon],
          ['accounts', 'Connected Accounts', UserAccountIcon]
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2 rounded-full inline-flex items-center gap-1.5 transition ${tab === id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* TAB 1: DEVICES & KEYS */}
      {tab === 'devices' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="ed-card rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold text-sm text-slate-900">Seen Devices ({devices.length})</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {loading ? <div className="h-16 rounded-2xl skeleton" /> : devices.map((d) => (
                <div key={d.device_id} className="p-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-extrabold text-slate-900 truncate">{d.device_id}</p>
                    <p className="text-[11px] text-slate-500">{d.approved ? `Approved • ${d.key}` : 'Pending approval'}</p>
                  </div>
                  {!d.approved && (
                    <button onClick={() => handleApproveDevice(d.device_id)} className="px-3 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold shrink-0">
                      Approve
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="ed-card rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold text-sm text-slate-900">Issued Keys ({keys.length})</h2>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {keys.map((k) => (
                <div key={k.key} className="p-3 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono text-xs font-extrabold text-slate-900 truncate">{k.key}</p>
                    <p className="text-[11px] text-slate-500 truncate">{k.device_id || 'Unbound'} • {k.days_left}d left</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${k.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {k.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GLOBAL INSTITUTES */}
      {tab === 'global' && (
        <div className="space-y-5">
          <div className="ed-card rounded-3xl p-5 space-y-3">
            <h2 className="font-extrabold text-sm text-slate-900">Active Global Institutes ({adminSessions.length})</h2>
            {adminSessions.length === 0 ? (
              <p className="text-xs text-slate-500">No global institutes configured yet. Search below to add one.</p>
            ) : (
              <div className="space-y-2">
                {adminSessions.map((s) => (
                  <div key={s.id} className="p-3.5 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{s.institute_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{s.account_label || s.platform_type}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button onClick={() => handleToggleSession(s.id)} className={`px-3 py-1 rounded-full text-xs font-bold ${s.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                        {s.is_active ? 'ON' : 'OFF'}
                      </button>
                      <button onClick={() => handleDeleteSession(s.id)} className="p-2 rounded-full bg-rose-50 text-brand-600">
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="ed-card rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-extrabold text-sm text-slate-900">Add Global Institute</h2>
              <button
                onClick={() => { setAddApp({ name: 'Custom Institute', api: '' }); setAddMode('password'); setOtpSent(false); }}
                className="px-3 py-1.5 rounded-full bg-brand-50 text-brand-600 text-xs font-bold inline-flex items-center gap-1"
              >
                <PlusIcon className="w-3.5 h-3.5" /> Custom URL
              </button>
            </div>
            <div className="bg-[#FAF7F7] border border-[#EDE8E8] rounded-full px-4 py-2 flex items-center gap-2">
              <SearchIcon className="w-4 h-4 text-slate-400" />
              <input value={dirQuery} onChange={(e) => setDirQuery(e.target.value)} placeholder="Search directory..." className="w-full bg-transparent text-xs outline-none" />
            </div>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {dirItems.map((it, idx) => (
                <button
                  key={`${it.api}-${idx}`}
                  onClick={() => { setAddApp(it); setAddMode('password'); setOtpSent(false); }}
                  className="w-full p-3 rounded-2xl border border-[#EDE8E8] hover:border-brand-300 flex items-center justify-between text-left"
                >
                  <span className="text-xs font-bold text-slate-900 truncate">{it.name}</span>
                  <span className="text-xs font-bold text-brand-600 shrink-0">Add Global</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONNECTED ACCOUNTS (SAFE METADATA ONLY) */}
      {tab === 'accounts' && (
        <div className="ed-card rounded-3xl p-5 space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">All Connected Accounts ({sessions.length})</h2>
          <div className="space-y-2.5">
            {sessions.map((s) => (
              <div key={s.id} className="p-3.5 rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${s.scope === 'admin' ? 'bg-brand-50 text-brand-700' : 'bg-sky-50 text-sky-700'}`}>
                      {s.scope}
                    </span>
                    <p className="font-bold text-sm text-slate-900 truncate">{s.institute_name}</p>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Device: <span className="font-mono">{s.owner_device_id}</span> • Platform: {s.platform_type} • Account: {s.account_label || '—'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => handleToggleSession(s.id)} className={`px-3 py-1 rounded-full text-xs font-bold ${s.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}>
                    {s.is_active ? 'Active' : 'Paused'}
                  </button>
                  <button onClick={() => handleDeleteSession(s.id)} className="p-2 rounded-full bg-rose-50 text-brand-600">
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Global Institute Modal */}
      {addApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setAddApp(null)}>
          <form onSubmit={handleAddGlobalSubmit} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between">
              <div><p className="text-[11px] font-bold text-brand-600">Add Global Institute</p><h3 className="font-bold text-sm">{addApp.name}</h3></div>
              <button type="button" onClick={() => setAddApp(null)}><CloseIcon className="w-4 h-4 text-slate-400" /></button>
            </div>
            {!addApp.api && (
              <input required value={addApp.api} onChange={(e) => setAddApp((a) => ({ ...a, api: e.target.value }))} placeholder="https://lms.example.com" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
            )}
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-full text-[11px] font-bold">
              {[['password', 'ID & Pass'], ['otp', 'OTP'], ['token', 'UID & Token']].map(([id, lbl]) => (
                <button key={id} type="button" onClick={() => { setAddMode(id); setOtpSent(false); }} className={`py-1.5 rounded-full ${addMode === id ? 'bg-brand-600 text-white' : 'text-slate-600'}`}>{lbl}</button>
              ))}
            </div>
            {addMode === 'password' && (
              <>
                <input required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email / Mobile" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <input required type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder="Password" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
              </>
            )}
            {addMode === 'otp' && (
              <>
                <input required value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="Mobile Number" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                {otpSent && <input required value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="Enter OTP" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />}
              </>
            )}
            {addMode === 'token' && (
              <>
                <input required value={userid} onChange={(e) => setUserid(e.target.value)} placeholder="User ID" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <textarea required rows={3} value={token} onChange={(e) => setToken(e.target.value)} placeholder="Paste Token" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
              </>
            )}
            <button disabled={busy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5">
              <CheckmarkIcon className="w-3.5 h-3.5" /> {busy ? 'Saving...' : (addMode === 'otp' && !otpSent ? 'Send OTP' : 'Save Global Institute')}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

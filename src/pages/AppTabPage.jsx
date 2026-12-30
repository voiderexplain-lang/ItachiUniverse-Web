import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { apiRequest, buildUserTxtDownloadUrl } from '../api/client';
import { nativeDownload } from '../utils/nativeBridge';
import { formatProfileName, getHostLabel } from '../utils/formatters';
import {
  CheckmarkIcon,
  CloseIcon,
  DownloadIcon,
  EnrolledBatchesIcon,
  GlobeIcon,
  InstituteBuildingIcon,
  MenuLinesIcon,
  PlusIcon,
  SearchIcon,
  SmartphoneIcon,
  TrashIcon,
  UserAccountIcon
} from '../components/CustomIcons';

const CHUNK_SIZE = 40;

export default function AppTabPage() {
  const {
    navigate, fetchCourses, notify, personalLiveBatches, openLiveBatch,
    pushModalBackHandler, popModalBackHandler
  } = useApp();
  const [extractStates, setExtractStates] = useState({});

  const [section, setSection] = useState('appx'); // appx | platforms
  const [drawerOpen, setDrawerOpen] = useState(false);

  // User's own saved personal connections (ONLY caller's scope="user" rows)
  const [mySessions, setMySessions] = useState([]);

  // Direct vertical scrollable institute directory
  const [dirItems, setDirItems] = useState([]);
  const [dirTotal, setDirTotal] = useState(0);
  const [dirAllCount, setDirAllCount] = useState(0);
  const [dirOffset, setDirOffset] = useState(0);
  const [dirHasMore, setDirHasMore] = useState(true);
  const [dirQuery, setDirQuery] = useState('');
  const [dirLoading, setDirLoading] = useState(false);
  const [dirLoadingMore, setDirLoadingMore] = useState(false);

  const sentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);

  // Modals
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');

  const [loginApp, setLoginApp] = useState(null);
  const [loginTab, setLoginTab] = useState('password'); // password | otp | token
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginMobile, setLoginMobile] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loginToken, setLoginToken] = useState('');
  const [loginUserId, setLoginUserId] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Other Platforms
  const [platforms, setPlatforms] = useState([]);
  const [platLoading, setPlatLoading] = useState(false);
  const [platModal, setPlatModal] = useState(null);
  const [platCred, setPlatCred] = useState('');
  const [platOtp, setPlatOtp] = useState('');
  const [platOtpCtx, setPlatOtpCtx] = useState(null);
  const [platBusy, setPlatBusy] = useState(false);

  // Modal/Drawer Back handlers
  const openDrawer = () => {
    setDrawerOpen(true);
    pushModalBackHandler('inst-drawer', () => setDrawerOpen(false));
  };
  const closeDrawer = () => {
    setDrawerOpen(false);
    popModalBackHandler('inst-drawer', false);
  };

  const openCustomModal = () => {
    setShowCustomModal(true);
    pushModalBackHandler('inst-custom-modal', () => setShowCustomModal(false));
  };
  const closeCustomModal = () => {
    setShowCustomModal(false);
    popModalBackHandler('inst-custom-modal', false);
  };

  const openAppLogin = (appItem) => {
    setLoginApp(appItem);
    setLoginTab('password');
    setOtpSent(false);
    setLoginOtp('');
    setLoginEmail('');
    setLoginPass('');
    setLoginMobile('');
    setLoginToken('');
    setLoginUserId('');
    pushModalBackHandler('inst-login-modal', () => setLoginApp(null));
  };
  const closeLoginModal = () => {
    setLoginApp(null);
    popModalBackHandler('inst-login-modal', false);
  };

  const openPlatModal = (plat) => {
    setPlatModal(plat);
    setPlatCred('');
    setPlatOtp('');
    setPlatOtpCtx(null);
    pushModalBackHandler('inst-plat-modal', () => setPlatModal(null));
  };
  const closePlatModal = () => {
    setPlatModal(null);
    popModalBackHandler('inst-plat-modal', false);
  };

  const loadMine = useCallback(async () => {
    try {
      const res = await apiRequest('/api/user/institutes/mine');
      setMySessions(Array.isArray(res?.sessions) ? res.sessions : []);
    } catch {}
  }, []);

  const loadPlatforms = useCallback(async () => {
    setPlatLoading(true);
    try {
      const res = await apiRequest('/api/platforms');
      setPlatforms(Array.isArray(res?.platforms) ? res.platforms : []);
    } catch (err) {
      notify(err.message || 'Failed to load platforms');
    } finally {
      setPlatLoading(false);
    }
  }, [notify]);

  const loadDirectoryChunk = useCallback(async (qVal, offsetVal, append = false) => {
    if (append) {
      if (loadingMoreRef.current) return;
      loadingMoreRef.current = true;
      setDirLoadingMore(true);
    } else {
      setDirLoading(true);
    }
    try {
      const qs = new URLSearchParams({ q: qVal || '', offset: String(offsetVal), limit: String(CHUNK_SIZE) });
      const res = await apiRequest(`/api/appx/directory?${qs.toString()}`);
      const list = Array.isArray(res?.apps) ? res.apps : [];
      const total = Number(res?.total ?? list.length);
      const nextOff = Number(res?.next_offset ?? (offsetVal + list.length));
      const hasMore = typeof res?.has_more === 'boolean' ? res.has_more : nextOff < total;
      setDirItems((prev) => (append ? [...prev, ...list] : list));
      setDirTotal(total);
      if (res?.directory_total) setDirAllCount(Number(res.directory_total));
      setDirOffset(nextOff);
      setDirHasMore(hasMore);
    } catch (err) {
      notify(err.message || 'Failed to load institute directory');
    } finally {
      setDirLoading(false);
      setDirLoadingMore(false);
      loadingMoreRef.current = false;
    }
  }, [notify]);

  useEffect(() => {
    loadMine();
    loadPlatforms();
  }, [loadMine, loadPlatforms]);

  useEffect(() => {
    if (section !== 'appx') return;
    const t = setTimeout(() => loadDirectoryChunk(dirQuery, 0, false), 180);
    return () => clearTimeout(t);
  }, [section, dirQuery, loadDirectoryChunk]);

  useEffect(() => {
    if (section !== 'appx' || !dirHasMore || dirLoading) return;
    const el = sentinelRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && dirHasMore && !loadingMoreRef.current) {
          loadDirectoryChunk(dirQuery, dirOffset, true);
        }
      },
      { rootMargin: '280px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [section, dirHasMore, dirLoading, dirQuery, dirOffset, loadDirectoryChunk]);

  const finishUserConnect = async (msg = 'Institute connected! Batches updated.') => {
    closeLoginModal();
    notify(msg);
    await Promise.all([loadMine(), loadPlatforms(), fetchCourses(true)]);
    navigate('batch', { viewMode: 'personal' });
  };

  const handleAddCustomApi = (e) => {
    e.preventDefault();
    const item = { name: customName.trim(), api: customUrl.trim() };
    closeCustomModal();
    setCustomName('');
    setCustomUrl('');
    openAppLogin(item);
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/user/institutes/appx/login/password', {
        method: 'POST',
        body: JSON.stringify({
          institute_name: loginApp.name,
          api_url: loginApp.api,
          email: loginEmail.trim(),
          password: loginPass.trim()
        })
      });
      await finishUserConnect();
    } catch (err) {
      notify(err.message || 'Login failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/user/institutes/appx/login/otp/send', {
        method: 'POST',
        body: JSON.stringify({ institute_name: loginApp.name, api_url: loginApp.api, mobile: loginMobile.trim() })
      });
      setOtpSent(true);
      notify('OTP sent!');
    } catch (err) {
      notify(err.message || 'OTP send failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/user/institutes/appx/login/otp/verify', {
        method: 'POST',
        body: JSON.stringify({
          institute_name: loginApp.name,
          api_url: loginApp.api,
          mobile: loginMobile.trim(),
          otp: loginOtp.trim()
        })
      });
      await finishUserConnect();
    } catch (err) {
      notify(err.message || 'OTP verification failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleTokenLogin = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      await apiRequest('/api/user/institutes/appx/login/token', {
        method: 'POST',
        body: JSON.stringify({
          institute_name: loginApp.name,
          api_url: loginApp.api,
          userid: loginUserId.trim(),
          token: loginToken.trim()
        })
      });
      await finishUserConnect();
    } catch (err) {
      notify(err.message || 'Token connection failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePlatformAuth = async (e) => {
    e.preventDefault();
    setPlatBusy(true);
    try {
      const res = await apiRequest(`/api/user/institutes/platform/${encodeURIComponent(platModal.id)}/auth`, {
        method: 'POST',
        body: JSON.stringify({ credential: platCred.trim() })
      });
      if (res?.status === 'otp_sent') {
        setPlatOtpCtx(res.otp_ctx || {});
        notify(res.message || 'OTP sent');
      } else {
        closePlatModal();
        notify(`${platModal.name} connected!`);
        await Promise.all([loadMine(), loadPlatforms(), fetchCourses(true)]);
        navigate('batch', { viewMode: 'personal' });
      }
    } catch (err) {
      notify(err.message || 'Platform connection failed');
    } finally {
      setPlatBusy(false);
    }
  };

  const handlePlatformVerifyOtp = async (e) => {
    e.preventDefault();
    setPlatBusy(true);
    try {
      await apiRequest(`/api/user/institutes/platform/${encodeURIComponent(platModal.id)}/verify-otp`, {
        method: 'POST',
        body: JSON.stringify({ otp: platOtp.trim(), otp_ctx: platOtpCtx || {} })
      });
      closePlatModal();
      notify(`${platModal.name} connected!`);
      await Promise.all([loadMine(), loadPlatforms(), fetchCourses(true)]);
      navigate('batch', { viewMode: 'personal' });
    } catch (err) {
      notify(err.message || 'OTP verification failed');
    } finally {
      setPlatBusy(false);
    }
  };

  const handleExtractBatch = async (batch) => {
    const key = `${batch.session_id}:${batch.course_id}`;
    setExtractStates((prev) => ({ ...prev, [key]: { status: 'running' } }));
    try {
      const res = await apiRequest('/api/user/institutes/extract/start', {
        method: 'POST',
        body: JSON.stringify({
          session_id: batch.session_id,
          course_id: String(batch.course_id),
          course_name: batch.name || '',
          fw_hint: String(batch.folder_wise_course ?? '1')
        })
      });
      const jobId = res?.job_id;
      if (!jobId) throw new Error('Could not start extraction');
      notify('Extracting video & PDF links...');

      const poll = async () => {
        try {
          const st = await apiRequest(`/api/user/institutes/extract/status/${encodeURIComponent(jobId)}`);
          if (st?.status === 'done') {
            setExtractStates((prev) => ({
              ...prev,
              [key]: {
                status: 'done',
                jobId,
                percent: 100,
                filename: st.filename || 'batch.txt',
                totalLinks: st.total_links || 0,
                videoCount: st.video_count || 0,
                pdfCount: st.pdf_count || 0,
                foldersScanned: st.folders_scanned || 0
              }
            }));
            notify(`TXT ready (${st.total_links || 0} links)`);
          } else if (st?.status === 'error') {
            setExtractStates((prev) => ({ ...prev, [key]: { status: 'error', error: st.error || 'Extraction failed' } }));
            notify(st.error || 'Extraction failed');
          } else {
            setExtractStates((prev) => ({
              ...prev,
              [key]: {
                status: 'running',
                jobId,
                phase: st?.phase || 'scanning_folders',
                percent: Number(st?.percent || 2),
                currentFolder: st?.current_folder || '',
                currentItem: st?.current_item || '',
                foldersScanned: Number(st?.folders_scanned || 0),
                itemsDone: Number(st?.items_done || 0),
                itemsTotal: Number(st?.items_total || 0),
                videoCount: Number(st?.video_count || 0),
                pdfCount: Number(st?.pdf_count || 0)
              }
            }));
            setTimeout(poll, 1200);
          }
        } catch {
          setTimeout(poll, 2200);
        }
      };
      setTimeout(poll, 1000);
    } catch (err) {
      setExtractStates((prev) => ({ ...prev, [key]: { status: 'error', error: err.message } }));
      notify(err.message || 'Extraction failed');
    }
  };

  const handleDownloadTxt = (jobId, filename) => {
    const url = buildUserTxtDownloadUrl(jobId);
    nativeDownload(url, filename || 'batch.txt');
    notify(`Downloading ${filename || 'batch.txt'}`);
  };

  const handleDeleteMySession = async (sessionId) => {
    try {
      await apiRequest(`/api/user/institutes/${sessionId}`, { method: 'DELETE' });
      notify('Disconnected institute');
      await Promise.all([loadMine(), loadPlatforms(), fetchCourses(true)]);
    } catch (err) {
      notify(err.message || 'Failed to disconnect');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header with Top-Right 3-Line Menu Button */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Institutes</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {mySessions.length > 0 ? `${mySessions.length} personal connection(s) active` : 'Connect your personal LMS institute'}
          </p>
        </div>

        <button
          type="button"
          onClick={openDrawer}
          className="w-11 h-11 rounded-2xl bg-white border border-[#EDE8E8] hover:border-brand-300 text-slate-800 hover:text-brand-600 flex items-center justify-center shadow-sm active:scale-95 transition shrink-0"
          aria-label="Open My Connections Menu"
        >
          <MenuLinesIcon className="w-5 h-5" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex bg-[#F2ECEC] p-1 rounded-full border border-[#E6DDDD] text-xs font-bold">
        <button
          onClick={() => setSection('appx')}
          className={`px-4 py-2 rounded-full inline-flex items-center gap-1.5 transition ${section === 'appx' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}
        >
          <InstituteBuildingIcon className="w-3.5 h-3.5" /> Directory {dirAllCount > 0 ? `(${dirAllCount.toLocaleString()})` : ''}
        </button>
        <button
          onClick={() => setSection('platforms')}
          className={`px-4 py-2 rounded-full inline-flex items-center gap-1.5 transition ${section === 'platforms' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}
        >
          <GlobeIcon className="w-3.5 h-3.5" /> Other Platforms
        </button>
      </div>

      {/* TAB 1: DIRECT VERTICAL SCROLLABLE DIRECTORY */}
      {section === 'appx' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white border border-[#EDE8E8] rounded-full px-4 py-2.5 flex items-center gap-2 flex-1 min-w-[210px] shadow-sm focus-within:border-brand-600 transition">
              <SearchIcon className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                value={dirQuery}
                onChange={(e) => setDirQuery(e.target.value)}
                placeholder="Search institute directory..."
                className="w-full bg-transparent text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
              {dirQuery && (
                <button onClick={() => setDirQuery('')} aria-label="Clear search">
                  <CloseIcon className="w-4 h-4 text-slate-400" />
                </button>
              )}
            </div>
            <button
              onClick={openCustomModal}
              className="px-4 py-2.5 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 shadow-sm"
            >
              <PlusIcon className="w-3.5 h-3.5" /> Add Custom API URL
            </button>
          </div>

          <p className="text-xs text-slate-500 px-1">
            Showing {dirItems.length.toLocaleString()} of {dirTotal.toLocaleString()} institutes
          </p>

          {dirLoading ? (
            <div className="space-y-2.5">{[1, 2, 3, 4, 5].map((n) => <div key={n} className="h-[68px] rounded-3xl skeleton" />)}</div>
          ) : dirItems.length ? (
            <div className="space-y-2.5">
              {dirItems.map((item, idx) => (
                <button
                  key={`${item.api}-${idx}`}
                  onClick={() => openAppLogin(item)}
                  className="ed-card ed-card-hover w-full rounded-3xl p-3.5 sm:p-4 text-left flex items-center justify-between gap-3 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 font-extrabold text-xs flex items-center justify-center shrink-0">
                      {formatProfileName(item.name).slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{formatProfileName(item.name)}</p>
                      <p className="text-[11px] text-slate-500 truncate">{getHostLabel(item.api)}</p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 rounded-full bg-brand-50 text-brand-600 text-xs font-bold shrink-0">Connect</span>
                </button>
              ))}

              <div ref={sentinelRef} className="py-4 flex flex-col items-center gap-2">
                {dirLoadingMore && <p className="text-xs text-slate-500">Loading more...</p>}
                {dirHasMore && !dirLoadingMore && (
                  <button onClick={() => loadDirectoryChunk(dirQuery, dirOffset, true)} className="px-4 py-2 rounded-full bg-white border border-[#EDE8E8] text-xs font-bold text-slate-700">
                    Load More
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="ed-card rounded-3xl p-8 text-center text-xs text-slate-500">No matching institutes found.</div>
          )}
        </div>
      )}

      {/* TAB 2: OTHER PLATFORMS */}
      {section === 'platforms' && (
        platLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {[1, 2, 3, 4].map((n) => <div key={n} className="h-32 rounded-3xl skeleton" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {platforms.map((plat) => (
              <div key={plat.id} className="ed-card ed-card-hover rounded-3xl p-5 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                      <SmartphoneIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-sm text-slate-900 truncate">{plat.name}</h3>
                      <p className="text-xs text-slate-500 line-clamp-1">{plat.hint}</p>
                    </div>
                  </div>
                  {plat.connected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Connected
                    </span>
                  )}
                </div>
                <button
                  onClick={() => openPlatModal(plat)}
                  className="w-full py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition"
                >
                  {plat.connected ? 'Add Another Account' : 'Connect Account'}
                </button>
              </div>
            ))}
          </div>
        )
      )}

      {/* TOP-RIGHT 3-LINE SLIDE-OVER DRAWER (ONLY USER'S OWN SAVED CONNECTIONS) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex justify-end" onClick={closeDrawer}>
          <aside onClick={(e) => e.stopPropagation()} className="w-full max-w-sm h-full bg-white shadow-2xl border-l border-[#EDE8E8] flex flex-col animate-fade-in">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
                  <UserAccountIcon className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-extrabold text-sm text-slate-900">My Connections</h2>
                  <p className="text-[11px] text-slate-500">Private to your device</p>
                </div>
              </div>
              <button type="button" onClick={closeDrawer} className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <button
                type="button"
                onClick={async () => { closeDrawer(); await fetchCourses(true); navigate('batch', { viewMode: 'personal' }); }}
                className="w-full py-3 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm transition"
              >
                <EnrolledBatchesIcon className="w-4 h-4" /> Your Batches
              </button>

              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Your Added Batches ({personalLiveBatches.length})
                </p>
                {personalLiveBatches.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-[#FAF7F7] rounded-2xl p-3.5 text-center">
                    No personal batches yet. Connect an institute below to see your batches here.
                  </p>
                ) : (
                  personalLiveBatches.map((b) => {
                    const ek = `${b.session_id}:${b.course_id}`;
                    const ex = extractStates[ek];
                    return (
                      <div key={ek} className="rounded-2xl border border-slate-200/80 bg-[#FAF7F7] p-3 space-y-2">
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-slate-900 line-clamp-2">{b.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">{b.institute_name}</p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => { closeDrawer(); openLiveBatch(b); }}
                            className="flex-1 py-1.5 rounded-full bg-brand-600 text-white text-[11px] font-bold"
                          >
                            Open
                          </button>
                          {ex?.status === 'done' ? (
                            <button
                              type="button"
                              onClick={() => handleDownloadTxt(ex.jobId, ex.filename)}
                              className="flex-1 py-1.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1"
                            >
                              <DownloadIcon className="w-3 h-3" /> Download .txt
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={ex?.status === 'running'}
                              onClick={() => handleExtractBatch(b)}
                              className="flex-1 py-1.5 rounded-full bg-white border border-[#E6DDDD] text-slate-700 text-[11px] font-bold disabled:opacity-60"
                            >
                              {ex?.status === 'running' ? `Extracting ${ex.percent || 0}%` : 'Extract .txt'}
                            </button>
                          )}
                        </div>
                        {ex?.status === 'running' && (
                          <div className="pt-1 space-y-1">
                            <div className="w-full h-1.5 rounded-full bg-brand-100 overflow-hidden">
                              <div className="h-full rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(2, ex.percent || 2))}%` }} />
                            </div>
                            <p className="text-[10px] font-semibold text-slate-600 truncate">
                              {ex.phase === 'extracting_links'
                                ? `${ex.itemsDone || 0}/${ex.itemsTotal || 0} • ${ex.currentItem || ex.currentFolder || 'Extracting...'}`
                                : `Scanning folders (${ex.foldersScanned || 0}) • ${ex.currentFolder || 'Root'}`}
                            </p>
                            <p className="text-[10px] font-bold text-brand-600">
                              Videos: {ex.videoCount || 0} • PDFs: {ex.pdfCount || 0}
                            </p>
                          </div>
                        )}
                        {ex?.status === 'done' && (
                          <p className="text-[10px] font-bold text-emerald-700">
                            Ready • {ex.videoCount || 0} videos, {ex.pdfCount || 0} PDFs ({ex.totalLinks || 0} links)
                          </p>
                        )}
                      </div>
                    );
                  })
                )}
              </div>

              <div className="space-y-2.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Saved Personal Logins ({mySessions.length})
                </p>
                {mySessions.length === 0 ? (
                  <p className="text-xs text-slate-500 bg-[#FAF7F7] rounded-2xl p-4 text-center">
                    No personal connections yet. Select any institute to connect.
                  </p>
                ) : (
                  mySessions.map((s) => (
                    <div key={s.id} className="rounded-2xl border border-slate-200/80 bg-white p-3.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-slate-900 truncate">{s.institute_name}</p>
                        <p className="text-[11px] text-slate-500 truncate">{s.account_label || s.platform_type}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMySession(s.id)}
                        className="p-2 rounded-full bg-rose-50 hover:bg-rose-100 text-brand-600 shrink-0"
                        title="Disconnect"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Custom API Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeCustomModal}>
          <form onSubmit={handleAddCustomApi} onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3 shadow-2xl">
            <div className="flex items-center justify-between"><h3 className="font-bold text-sm">Add Custom API URL</h3><button type="button" onClick={closeCustomModal}><CloseIcon className="w-4 h-4 text-slate-400" /></button></div>
            <input required value={customName} onChange={(e) => setCustomName(e.target.value)} placeholder="Institute Name" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
            <input required value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://lms.example.com" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
            <button type="submit" className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">Continue</button>
          </form>
        </div>
      )}

      {/* 3-Method Institute Login Modal */}
      {loginApp && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={closeLoginModal}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-brand-600">Personal Institute Connection</p>
                <h3 className="font-extrabold text-base text-slate-900 truncate">{formatProfileName(loginApp.name)}</h3>
              </div>
              <button onClick={closeLoginModal}><CloseIcon className="w-4 h-4 text-slate-400" /></button>
            </div>

            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-full text-[11px] font-bold">
              {[['password', 'ID & Pass'], ['otp', 'OTP Login'], ['token', 'UID & Token']].map(([id, lbl]) => (
                <button key={id} type="button" onClick={() => { setLoginTab(id); setOtpSent(false); }} className={`py-1.5 rounded-full transition ${loginTab === id ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}>{lbl}</button>
              ))}
            </div>

            {loginTab === 'password' && (
              <form onSubmit={handlePasswordLogin} className="space-y-2.5">
                <input required value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="Email or Mobile Number" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <input required type="password" value={loginPass} onChange={(e) => setLoginPass(e.target.value)} placeholder="Password" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={authBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{authBusy ? 'Connecting...' : 'Connect'}</button>
              </form>
            )}

            {loginTab === 'otp' && (!otpSent ? (
              <form onSubmit={handleSendOtp} className="space-y-2.5">
                <input required type="tel" value={loginMobile} onChange={(e) => setLoginMobile(e.target.value)} placeholder="10-digit Mobile Number" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={authBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{authBusy ? 'Sending...' : 'Send OTP'}</button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="space-y-2.5">
                <p className="text-xs text-emerald-600 font-semibold inline-flex items-center gap-1"><CheckmarkIcon className="w-3.5 h-3.5" /> OTP sent</p>
                <input required value={loginOtp} onChange={(e) => setLoginOtp(e.target.value)} placeholder="Enter OTP" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={authBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{authBusy ? 'Verifying...' : 'Verify OTP'}</button>
              </form>
            ))}

            {loginTab === 'token' && (
              <form onSubmit={handleTokenLogin} className="space-y-2.5">
                <input required value={loginUserId} onChange={(e) => setLoginUserId(e.target.value)} placeholder="User ID" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <textarea required rows={3} value={loginToken} onChange={(e) => setLoginToken(e.target.value)} placeholder="Paste API / JWT Token" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={authBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{authBusy ? 'Connecting...' : 'Connect with Token'}</button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Platform Modal */}
      {platModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={closePlatModal}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-sm bg-white rounded-3xl p-5 space-y-3.5 shadow-2xl">
            <div className="flex items-start justify-between">
              <div><p className="text-[11px] font-bold text-brand-600">Connect Platform</p><h3 className="font-bold text-base">{platModal.name}</h3></div>
              <button onClick={closePlatModal}><CloseIcon className="w-4 h-4 text-slate-400" /></button>
            </div>
            <div className="p-3 rounded-2xl bg-brand-50 text-xs text-slate-700"><p>{platModal.hint}</p>{platModal.example && <p className="font-mono text-brand-700 mt-1">{platModal.example}</p>}</div>
            {!platOtpCtx ? (
              <form onSubmit={handlePlatformAuth} className="space-y-2.5">
                <input required value={platCred} onChange={(e) => setPlatCred(e.target.value)} placeholder={platModal.example || 'Enter credential'} className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={platBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{platBusy ? 'Connecting...' : 'Continue'}</button>
              </form>
            ) : (
              <form onSubmit={handlePlatformVerifyOtp} className="space-y-2.5">
                <p className="text-xs text-emerald-600 font-semibold inline-flex items-center gap-1"><CheckmarkIcon className="w-3.5 h-3.5" /> OTP sent</p>
                <input required value={platOtp} onChange={(e) => setPlatOtp(e.target.value)} placeholder="Enter OTP" className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs" />
                <button disabled={platBusy} className="w-full py-2.5 rounded-full bg-brand-600 text-white text-xs font-bold">{platBusy ? 'Verifying...' : 'Verify OTP'}</button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

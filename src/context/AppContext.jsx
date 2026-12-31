import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  apiRequest,
  getAdminToken,
  getStudentToken,
  setAdminToken,
  setStudentToken,
  setUnauthorizedHandler,
  buildUserTxtDownloadUrl
} from '../api/client';
import { getDeviceId, getDeviceModel, isNativeApp, nativeDownload, nativeToast } from '../utils/nativeBridge';

const AppContext = createContext(null);

export const COLOR_THEMES = {
  'Crimson Red': {
    50: '255 241 242', 100: '255 228 230', 200: '254 205 211',
    500: '225 29 72', 600: '200 30 58', 700: '163 22 46'
  },
  'Royal Blue': {
    50: '239 246 255', 100: '219 234 254', 200: '191 219 254',
    500: '59 130 246', 600: '37 99 235', 700: '29 78 216'
  },
  'Emerald Green': {
    50: '236 253 245', 100: '209 250 229', 200: '167 243 208',
    500: '16 185 129', 600: '5 150 105', 700: '4 120 87'
  },
  'Deep Purple': {
    50: '245 243 255', 100: '237 233 254', 200: '221 214 254',
    500: '139 92 246', 600: '124 58 237', 700: '109 40 217'
  },
  'Sunset Orange': {
    50: '255 247 237', 100: '255 237 213', 200: '254 215 170',
    500: '249 115 22', 600: '234 88 12', 700: '194 65 12'
  }
};

export const SCREEN_SCALES = {
  'Compact (90%)': '14.4px',
  'Default (100%)': '16px',
  'Large (110%)': '17.6px',
  'Extra Large (120%)': '19.2px'
};

const DEMO_STORAGE = 'itachi_demo_mode';

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function AppProvider({ children }) {
  const [deviceId] = useState(getDeviceId);
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [isPremium, setIsPremium] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getAdminToken()));
  const [expiresAt, setExpiresAt] = useState('');
  const [appConfig, setAppConfig] = useState({});
  const [premiumModalOpen, setPremiumModalOpen] = useState(false);
  const [nativeGateModalOpen, setNativeGateModalOpen] = useState(false);
  const isNativeAppFlag = isNativeApp();
  const apkDownloadUrl = 'https://github.com/voiderexplain-lang/ItachiUniverse-Portal-App/releases/latest/download/ItachiUniverse-Portal-App.apk';
  const [authGateInitialView, setAuthGateInitialView] = useState('welcome'); // welcome | key | login | admin

  const [catalogBatches, setCatalogBatches] = useState([]);
  const [allowedBatchIds, setAllowedBatchIds] = useState([]);
  const [allBatchesAllowed, setAllBatchesAllowed] = useState(false);
  const [adminLiveBatches, setAdminLiveBatches] = useState([]);
  const [personalLiveBatches, setPersonalLiveBatches] = useState([]);
  const [announce, setAnnounce] = useState({ text: '', link: '' });
  const [liveNow, setLiveNow] = useState([]);
  const [upcomingLive, setUpcomingLive] = useState([]);
  const [todayNew, setTodayNew] = useState([]);
  const [feedSync, setFeedSync] = useState(null);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState('');

  const [route, setRoute] = useState('home');
  const [params, setParams] = useState({});
  const [showSplash, setShowSplash] = useState(true);
  const [pdfPreview, setPdfPreviewState] = useState(null);
  const [toast, setToast] = useState('');

  const [watchedIds, setWatchedIds] = useState(() => readStorage('itachi_watched_ids', []));
  const [playbackPositions, setPlaybackPositions] = useState(() => readStorage('itachi_playback_positions', {}));
  const [lastWatched, setLastWatched] = useState(() => readStorage('itachi_last_watched', null));
  const [downloadsHistory, setDownloadsHistory] = useState(() => readStorage('itachi_downloads', []));
  const [userExtractStates, setUserExtractStates] = useState(() => readStorage('itachi_user_txt_jobs', {}));
  const extractPollTimersRef = useRef({});
  const [prefs, setPrefs] = useState(() => {
    const saved = readStorage('itachi_prefs', {});
    return {
      colorTheme: saved.colorTheme || 'Crimson Red',
      screenScale: saved.screenScale || 'Default (100%)',
      blurEffects: saved.blurEffects !== undefined ? Boolean(saved.blurEffects) : true,
      defaultPlayer: saved.defaultPlayer || 'Built-in HLS Player',
      autoPlayNext: saved.autoPlayNext !== undefined ? Boolean(saved.autoPlayNext) : true
    };
  });

  // Apply Color Theme, Screen Scale, and Blur Effects live (Always Light Mode)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
    document.documentElement.classList.toggle('no-blur', !prefs.blurEffects);
    const palette = COLOR_THEMES[prefs.colorTheme] || COLOR_THEMES['Crimson Red'];
    Object.entries(palette).forEach(([shade, rgb]) => {
      document.documentElement.style.setProperty(`--brand-${shade}`, rgb);
    });
    document.documentElement.style.fontSize = SCREEN_SCALES[prefs.screenScale] || '16px';
    try { localStorage.setItem('itachi_prefs', JSON.stringify(prefs)); } catch {}
  }, [prefs]);

  const routeRef = useRef(route);
  const paramsRef = useRef(params);
  const routeHistoryRef = useRef([{ route: 'home', params: {} }]);
  const modalStackRef = useRef([]);
  const folderPopHandlerRef = useRef(null);
  const lastBackPressRef = useRef(0);
  const pdfBackIdRef = useRef(null);

  useEffect(() => { routeRef.current = route; }, [route]);
  useEffect(() => { paramsRef.current = params; }, [params]);

  const notify = useCallback((msg) => {
    setToast(msg);
    nativeToast(msg);
    clearTimeout(window.__itachiToast);
    window.__itachiToast = setTimeout(() => setToast(''), 2400);
  }, []);

  const pushModalBackHandler = useCallback((id, closeFn) => {
    modalStackRef.current = [...modalStackRef.current.filter((m) => m.id !== id), { id, close: closeFn }];
    try {
      window.history.pushState({ __itachi: true, kind: 'modal', modalId: id, route: routeRef.current, params: paramsRef.current }, '');
    } catch {}
  }, []);

  const popModalBackHandler = useCallback((id, triggeredByPopstate = false) => {
    const exists = modalStackRef.current.some((m) => m.id === id);
    modalStackRef.current = modalStackRef.current.filter((m) => m.id !== id);
    if (exists && !triggeredByPopstate) {
      try {
        if (window.history.state?.kind === 'modal' && window.history.state?.modalId === id) {
          window.history.back();
        }
      } catch {}
    }
  }, []);

  const registerFolderBackHandler = useCallback((handlerFn) => {
    folderPopHandlerRef.current = handlerFn;
  }, []);

  const pushFolderHistory = useCallback((folderId, folderTitle) => {
    try {
      window.history.pushState({ __itachi: true, kind: 'folder', folderId, folderTitle, route: routeRef.current, params: paramsRef.current }, '');
    } catch {}
  }, []);

  const setPdfPreview = useCallback((nextVal) => {
    if (nextVal) {
      const mid = `pdf-${Date.now()}`;
      pdfBackIdRef.current = mid;
      setPdfPreviewState(nextVal);
      pushModalBackHandler(mid, () => {
        pdfBackIdRef.current = null;
        setPdfPreviewState(null);
      });
    } else {
      const mid = pdfBackIdRef.current;
      pdfBackIdRef.current = null;
      setPdfPreviewState(null);
      if (mid) popModalBackHandler(mid, false);
    }
  }, [pushModalBackHandler, popModalBackHandler]);

  useEffect(() => {
    window.__itachiNativeBack = () => {
      if (modalStackRef.current.length > 0) {
        const top = modalStackRef.current[modalStackRef.current.length - 1];
        modalStackRef.current = modalStackRef.current.slice(0, -1);
        try { top.close(); } catch {}
        return true;
      }
      if (routeRef.current === 'course' && typeof folderPopHandlerRef.current === 'function') {
        if (folderPopHandlerRef.current()) return true;
      }
      if (routeHistoryRef.current.length > 1) {
        routeHistoryRef.current = routeHistoryRef.current.slice(0, -1);
        const prev = routeHistoryRef.current[routeHistoryRef.current.length - 1];
        setRoute(prev.route);
        setParams(prev.params || {});
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return true;
      }
      if (routeRef.current !== 'home') {
        setRoute('home');
        setParams({});
        return true;
      }
      return false;
    };
    return () => { delete window.__itachiNativeBack; };
  }, []);

  useEffect(() => {
    try {
      if (!window.history.state || !window.history.state.__itachi) {
        window.history.replaceState({ __itachi: true, kind: 'sentinel', route: 'home', params: {} }, '');
        window.history.pushState({ __itachi: true, kind: 'route', route: 'home', params: {} }, '');
      }
    } catch {}

    const onPopState = (event) => {
      if (modalStackRef.current.length > 0) {
        const top = modalStackRef.current[modalStackRef.current.length - 1];
        modalStackRef.current = modalStackRef.current.slice(0, -1);
        try { top.close(); } catch {}
        return;
      }
      if (routeRef.current === 'course' && typeof folderPopHandlerRef.current === 'function') {
        if (folderPopHandlerRef.current()) return;
      }
      const st = event.state;
      if (!st || !st.__itachi || st.kind === 'sentinel') {
        if (routeRef.current !== 'home') {
          setRoute('home');
          try { window.history.pushState({ __itachi: true, kind: 'route', route: 'home', params: {} }, ''); } catch {}
          return;
        }
        const now = Date.now();
        if (now - lastBackPressRef.current < 2000) {
          lastBackPressRef.current = 0;
          try { window.history.back(); } catch {}
          return;
        }
        lastBackPressRef.current = now;
        try { window.history.pushState({ __itachi: true, kind: 'route', route: 'home', params: {} }, ''); } catch {}
        notify('Press back again to exit');
        return;
      }
      if (st.route) {
        setRoute(st.route);
        if (st.params && typeof st.params === 'object') setParams(st.params);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [notify]);

  useEffect(() => { try { localStorage.setItem('itachi_watched_ids', JSON.stringify(watchedIds)); } catch {} }, [watchedIds]);
  useEffect(() => { try { localStorage.setItem('itachi_playback_positions', JSON.stringify(playbackPositions)); } catch {} }, [playbackPositions]);
  useEffect(() => { try { if (lastWatched) localStorage.setItem('itachi_last_watched', JSON.stringify(lastWatched)); } catch {} }, [lastWatched]);
  useEffect(() => { try { localStorage.setItem('itachi_downloads', JSON.stringify(downloadsHistory)); } catch {} }, [downloadsHistory]);
  useEffect(() => { try { localStorage.setItem('itachi_user_txt_jobs', JSON.stringify(userExtractStates)); } catch {} }, [userExtractStates]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!getAdminToken() && !localStorage.getItem(DEMO_STORAGE)) {
        setStudentToken('');
        setIsPremium(false);
        setAuthenticated(false);
      }
    });
  }, []);

  const fetchAllData = useCallback(async (refresh = false, demoFlag = null) => {
    setCoursesLoading(true);
    setCoursesError('');
    const inDemo = demoFlag !== null ? demoFlag : (Boolean(localStorage.getItem(DEMO_STORAGE)) && !getStudentToken() && !getAdminToken());
    try {
      const calls = [
        apiRequest('/catalog', { skipAuthTrigger: true }),
        apiRequest('/announce', { skipAuthTrigger: true }),
        apiRequest('/api/user/access', { skipAuthTrigger: true }),
        apiRequest(`/api/batches/live?refresh=${refresh ? 'true' : 'false'}`, { skipAuthTrigger: true })
      ];
      if (!inDemo) {
        calls.push(apiRequest('/api/live/feed', { skipAuthTrigger: true }));
      }
      const results = await Promise.allSettled(calls);
      const [catRes, annRes, accessRes, liveRes, feedRes] = results;

      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.batches)) {
        setCatalogBatches(catRes.value.batches);
        if (catRes.value.premium) setIsPremium(true);
      }
      if (annRes.status === 'fulfilled' && annRes.value) {
        setAnnounce({ text: annRes.value.text || '', link: annRes.value.link || '' });
      }
      if (accessRes && accessRes.status === 'fulfilled' && accessRes.value) {
        setAllowedBatchIds(Array.isArray(accessRes.value.allowed_batch_ids) ? accessRes.value.allowed_batch_ids.map(Number) : []);
        setAllBatchesAllowed(Boolean(accessRes.value.all_batches));
      } else if (inDemo) {
        setAllowedBatchIds([]);
        setAllBatchesAllowed(false);
      }
      if (liveRes && liveRes.status === 'fulfilled' && liveRes.value) {
        setAdminLiveBatches(Array.isArray(liveRes.value.admin_batches) ? liveRes.value.admin_batches : []);
        setPersonalLiveBatches(Array.isArray(liveRes.value.personal_batches) ? liveRes.value.personal_batches : []);
      } else if (inDemo) {
        setAdminLiveBatches([]);
        setPersonalLiveBatches([]);
      }
      if (feedRes && feedRes.status === 'fulfilled' && feedRes.value) {
        setLiveNow(Array.isArray(feedRes.value.live_now) ? feedRes.value.live_now : []);
        setUpcomingLive(Array.isArray(feedRes.value.upcoming_live) ? feedRes.value.upcoming_live : []);
        setTodayNew(Array.isArray(feedRes.value.today_new) ? feedRes.value.today_new : []);
        setFeedSync(feedRes.value.sync || null);
      }
    } catch (err) {
      setCoursesError(err.message || 'Unable to load courses');
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const cfg = await apiRequest('/app-config', { skipAuthTrigger: true });
        if (active && cfg && typeof cfg === 'object') setAppConfig(cfg);
      } catch {}

      if (isNativeApp()) {
        const realModel = getDeviceModel();
        if (realModel) {
          try {
            await apiRequest('/device/register', {
              method: 'POST',
              body: JSON.stringify({
                device_id: deviceId,
                model: realModel,
                app_ver: '2.2-portal-apk'
              }),
              skipAuthTrigger: true
            });
          } catch {}
        }
      }

      const hasAdmin = Boolean(getAdminToken());
      const hasStudent = Boolean(getStudentToken());
      const savedDemo = localStorage.getItem(DEMO_STORAGE) === '1';

      if (hasAdmin) {
        if (!active) return;
        setIsAdmin(true);
        setIsPremium(true);
        setIsDemo(false);
        setAuthenticated(true);
        await fetchAllData(false, false);
        if (active) setAuthChecked(true);
        return;
      }

      if (hasStudent) {
        try {
          const me = await apiRequest('/me', { skipAuthTrigger: true });
          if (!active) return;
          if (me?.premium) {
            setIsPremium(true);
            setIsDemo(false);
            setAuthenticated(true);
            setExpiresAt(me.expires_at || '');
            await fetchAllData(false, false);
            if (active) setAuthChecked(true);
            return;
          }
          setStudentToken('');
        } catch (err) {
          if (!active) return;
          // Only log out if the backend explicitly rejected the key (401/403).
          // Never wipe Premium during a temporary Space restart / 5xx / network blip!
          if (err?.status === 401 || err?.status === 403) {
            setStudentToken('');
          } else {
            setIsPremium(true);
            setIsDemo(false);
            setAuthenticated(true);
            await fetchAllData(false, false);
            if (active) setAuthChecked(true);
            return;
          }
        }
      }

      if (savedDemo) {
        if (!active) return;
        setIsDemo(true);
        setIsPremium(false);
        setAuthenticated(true);
        await fetchAllData(false, true);
      }

      if (active) setAuthChecked(true);
    })();
    return () => { active = false; };
  }, [deviceId, fetchAllData]);

  const enterDemoMode = async () => {
    try { localStorage.setItem(DEMO_STORAGE, '1'); } catch {}
    setStudentToken('');
    setIsDemo(true);
    setIsPremium(false);
    setAuthenticated(true);
    setPremiumModalOpen(false);
    notify('Demo Mode — Free lectures unlocked');
    await fetchAllData(false, true);
  };

  const openAuthGate = (view = 'welcome') => {
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setAuthGateInitialView(view);
    setPremiumModalOpen(false);
    setIsDemo(false);
    setAuthenticated(false);
  };

  const activateWithKey = async (key) => {
    const res = await apiRequest('/activate', {
      method: 'POST',
      body: JSON.stringify({ key: key.trim(), device_id: deviceId }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Activation failed');
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setStudentToken(res.token);
    setExpiresAt(res.expires_at || '');
    setIsPremium(true);
    setIsDemo(false);
    setAuthenticated(true);
    setPremiumModalOpen(false);
    notify('Premium activated!');
    await fetchAllData(false, false);
  };

  const loginWithPassword = async (password) => {
    const res = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, password }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Login failed');
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setStudentToken(res.token);
    setExpiresAt(res.expires_at || '');
    setIsPremium(true);
    setIsDemo(false);
    setAuthenticated(true);
    setPremiumModalOpen(false);
    notify('Welcome back!');
    await fetchAllData(false, false);
  };

  const sendLoginOtp = async (identifier, channel = 'telegram') => {
    return apiRequest('/otp/send', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, identifier: identifier.trim(), channel }),
      skipAuthTrigger: true
    });
  };

  const verifyLoginOtp = async (identifier, code) => {
    const res = await apiRequest('/otp/verify', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, identifier: identifier.trim(), code: code.trim() }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('OTP verification failed');
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setStudentToken(res.token);
    setExpiresAt(res.expires_at || '');
    setIsPremium(true);
    setIsDemo(false);
    setAuthenticated(true);
    setPremiumModalOpen(false);
    notify('Logged in with OTP!');
    await fetchAllData(false, false);
  };

  const loginAsAdmin = async (password) => {
    const res = await apiRequest('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password, device_id: deviceId }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Admin login failed');
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setAdminToken(res.token);
    setIsAdmin(true);
    setIsPremium(true);
    setIsDemo(false);
    setAuthenticated(true);
    setPremiumModalOpen(false);
    notify('Admin mode enabled');
    await fetchAllData(false, false);
  };

  const logout = async () => {
    try { localStorage.removeItem(DEMO_STORAGE); } catch {}
    setStudentToken('');
    setAdminToken('');
    setIsAdmin(false);
    setIsPremium(false);
    setIsDemo(false);
    setAuthenticated(false);
    setAuthGateInitialView('welcome');
    setCatalogBatches([]);
    setAllowedBatchIds([]);
    setAllBatchesAllowed(false);
    setAdminLiveBatches([]);
    setPersonalLiveBatches([]);
    setLiveNow([]);
    setUpcomingLive([]);
    setTodayNew([]);
    setFeedSync(null);
    setRoute('home');
    notify('Logged out from this device');
  };

  const navigate = useCallback((nextRoute, nextParams = {}) => {
    const merged = { ...paramsRef.current, ...nextParams };
    routeHistoryRef.current = [...routeHistoryRef.current.slice(-24), { route: nextRoute, params: merged }];
    setRoute(nextRoute);
    setParams(merged);
    try { window.history.pushState({ __itachi: true, kind: 'route', route: nextRoute, params: merged }, ''); } catch {}
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openCatalogBatch = useCallback((batch) => {
    navigate('course', {
      source: 'catalog',
      courseId: String(batch.id),
      courseTitle: batch.name,
      catalogBatch: batch
    });
  }, [navigate]);

  const openLiveBatch = useCallback((batch) => {
    const scope = batch?.scope || 'admin';
    if (!isNativeAppFlag && !isAdmin && scope !== 'user') {
      setNativeGateModalOpen(true);
      return;
    }
    if (!isPremium && !isAdmin && scope === 'admin') {
      setPremiumModalOpen(true);
      return;
    }
    navigate('course', {
      source: 'live',
      batchScope: scope,
      sessionId: batch.session_id,
      courseId: String(batch.course_id),
      courseTitle: batch.name,
      instituteName: batch.institute_name,
      fwHint: String(batch.folder_wise_course ?? '1')
    });
  }, [navigate, isPremium, isAdmin, isNativeAppFlag]);

  const markWatched = useCallback((itemId, meta = null) => {
    const key = String(itemId);
    setWatchedIds((prev) => (prev.includes(key) ? prev : [...prev, key]));
    if (meta) setLastWatched(meta);
  }, []);

  const savePlaybackPosition = useCallback((itemId, seconds, meta = null) => {
    const key = String(itemId);
    if (!Number.isFinite(seconds) || seconds < 0) return;
    setPlaybackPositions((prev) => ({ ...prev, [key]: Math.floor(seconds) }));
    if (meta) setLastWatched(meta);
  }, []);

  const recordDownload = useCallback((title) => {
    setDownloadsHistory((prev) => {
      const next = [{ title, date: new Date().toLocaleDateString() }, ...prev.filter((d) => d.title !== title)];
      return next.slice(0, 30);
    });
  }, []);

  const clearDownloadsHistory = useCallback(() => {
    setDownloadsHistory([]);
    notify('Download history cleared');
  }, [notify]);

  const refreshFeed = useCallback(async () => {
    if (!isPremium && !isAdmin) return;
    try {
      const feed = await apiRequest('/api/live/feed', { skipAuthTrigger: true });
      if (feed) {
        setLiveNow(Array.isArray(feed.live_now) ? feed.live_now : []);
        setUpcomingLive(Array.isArray(feed.upcoming_live) ? feed.upcoming_live : []);
        setTodayNew(Array.isArray(feed.today_new) ? feed.today_new : []);
        setFeedSync(feed.sync || null);
      }
    } catch {}
  }, [isPremium, isAdmin]);

  useEffect(() => {
    if (!authenticated || (!isPremium && !isAdmin)) return undefined;
    const id = setInterval(() => { refreshFeed(); }, 180000);
    return () => clearInterval(id);
  }, [authenticated, isPremium, isAdmin, refreshFeed]);

  const defaultThumbUrl = useMemo(() => {
    const raw = String(appConfig?.default_video_thumb_url || appConfig?.texts?.default_video_thumb_url || '').trim();
    if (!raw) return '';
    const v = String(appConfig?.default_thumb_v || '').trim();
    return v ? `/thumb/default?v=${encodeURIComponent(v)}` : '/thumb/default';
  }, [appConfig]);

  const shopBotUrl = (() => {
    const raw = String(appConfig.shop_bot || appConfig.otp_bot_username || '').trim().replace(/^@/, '');
    if (raw.startsWith('http://') || raw.startsWith('https://')) return raw;
    return raw ? `https://t.me/${raw}` : 'https://t.me/ItachiUniverseBot';
  })();


  const pollUserExtractJob = useCallback((key, jobId) => {
    if (!jobId) return;
    if (extractPollTimersRef.current[key]) {
      clearTimeout(extractPollTimersRef.current[key]);
      delete extractPollTimersRef.current[key];
    }
    const tick = async () => {
      try {
        const st = await apiRequest(`/api/user/institutes/extract/status/${encodeURIComponent(jobId)}`, { skipAuthTrigger: true });
        if (st?.status === 'done') {
          setUserExtractStates((prev) => ({
            ...prev,
            [key]: {
              status: 'done',
              jobId,
              percent: 100,
              filename: st.filename || 'batch.txt',
              totalLinks: st.total_links || 0,
              videoCount: st.video_count || 0,
              pdfCount: st.pdf_count || 0,
              foldersScanned: st.folders_scanned || 0,
              encrypted: Boolean(st.encrypted)
            }
          }));
          notify(`Encrypted TXT ready (${st.total_links || 0} links)`);
          delete extractPollTimersRef.current[key];
        } else if (st?.status === 'error') {
          setUserExtractStates((prev) => ({
            ...prev,
            [key]: { status: 'error', jobId, error: st.error || 'Extraction failed' }
          }));
          notify(st.error || 'Extraction failed');
          delete extractPollTimersRef.current[key];
        } else {
          setUserExtractStates((prev) => ({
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
          extractPollTimersRef.current[key] = setTimeout(tick, 1200);
        }
      } catch (err) {
        if (err?.status === 404) {
          setUserExtractStates((prev) => {
            const next = { ...prev };
            delete next[key];
            return next;
          });
          delete extractPollTimersRef.current[key];
          return;
        }
        extractPollTimersRef.current[key] = setTimeout(tick, 2500);
      }
    };
    extractPollTimersRef.current[key] = setTimeout(tick, 900);
  }, [notify]);

  const startPersonalTxtExtract = useCallback(async (batch) => {
    const key = `${batch.session_id}:${batch.course_id}`;
    setUserExtractStates((prev) => ({
      ...prev,
      [key]: { status: 'running', percent: 2, phase: 'scanning_folders', currentFolder: 'Root' }
    }));
    try {
      const res = await apiRequest('/api/user/institutes/extract/start', {
        method: 'POST',
        skipAuthTrigger: true,
        body: JSON.stringify({
          session_id: batch.session_id,
          course_id: String(batch.course_id),
          course_name: batch.name || '',
          fw_hint: String(batch.folder_wise_course ?? '1')
        })
      });
      const jobId = res?.job_id;
      if (!jobId) throw new Error('Could not start extraction');
      setUserExtractStates((prev) => ({
        ...prev,
        [key]: { ...(prev[key] || {}), status: 'running', jobId, percent: Number(res.percent || 2), filename: res.filename || 'batch.txt' }
      }));
      notify('Extracting encrypted TXT...');
      pollUserExtractJob(key, jobId);
    } catch (err) {
      setUserExtractStates((prev) => ({ ...prev, [key]: { status: 'error', error: err.message || 'Extraction failed' } }));
      notify(err.message || 'Extraction failed');
    }
  }, [notify, pollUserExtractJob]);

  const downloadPersonalTxt = useCallback((jobId, filename) => {
    const url = buildUserTxtDownloadUrl(jobId);
    nativeDownload(url, filename || 'batch.txt');
    notify(`Downloading ${filename || 'batch.txt'}`);
  }, [notify]);

  // Resume any running jobs & sync server-side jobs on mount so Back -> Home NEVER loses extracted TXT!
  useEffect(() => {
    const saved = readStorage('itachi_user_txt_jobs', {});
    Object.entries(saved).forEach(([k, val]) => {
      if (val?.status === 'running' && val?.jobId) {
        pollUserExtractJob(k, val.jobId);
      }
    });
    (async () => {
      try {
        const res = await apiRequest('/api/user/institutes/extract/list', { skipAuthTrigger: true });
        if (Array.isArray(res?.jobs)) {
          setUserExtractStates((prev) => {
            const next = { ...prev };
            res.jobs.forEach((j) => {
              const k = `${j.session_id}:${j.course_id}`;
              next[k] = {
                status: j.status,
                jobId: j.job_id,
                phase: j.phase || '',
                percent: Number(j.percent || (j.status === 'done' ? 100 : 2)),
                currentFolder: j.current_folder || '',
                currentItem: j.current_item || '',
                foldersScanned: Number(j.folders_scanned || 0),
                itemsDone: Number(j.items_done || 0),
                itemsTotal: Number(j.items_total || 0),
                filename: j.filename || 'batch.txt',
                totalLinks: Number(j.total_links || 0),
                videoCount: Number(j.video_count || 0),
                pdfCount: Number(j.pdf_count || 0),
                encrypted: Boolean(j.encrypted)
              };
              if (j.status === 'running') pollUserExtractJob(k, j.job_id);
            });
            return next;
          });
        }
      } catch {}
    })();
    return () => {
      Object.values(extractPollTimersRef.current).forEach((t) => clearTimeout(t));
      extractPollTimersRef.current = {};
    };
  }, [pollUserExtractJob]);

  const hasBatchAccess = useCallback((batchId) => {
    if (isAdmin) return true;
    if (!isPremium) return false;
    if (allBatchesAllowed) return true;
    return allowedBatchIds.includes(Number(batchId));
  }, [isAdmin, isPremium, allBatchesAllowed, allowedBatchIds]);

  const topLevelAdminLive = adminLiveBatches.filter((b) => !(Array.isArray(b.parent_batch_ids) && b.parent_batch_ids.length > 0) && (!b.parent_batch_id || Number(b.parent_batch_id) <= 0));
  const courseCatalogAll = catalogBatches.filter((b) => (!b.category || b.category === 'courses') && !String(b.name || '').startsWith('__direct__'));
  const totalBatchesCount = courseCatalogAll.length + topLevelAdminLive.length + personalLiveBatches.length;
  const enrolledBatchesCount =
    courseCatalogAll.filter((b) => hasBatchAccess(b.id)).length +
    ((isAdmin || (isPremium && allBatchesAllowed)) ? topLevelAdminLive.length : 0) +
    personalLiveBatches.length;

  return (
    <AppContext.Provider
      value={{
        deviceId, authChecked, authenticated, isPremium, isDemo, isAdmin, expiresAt, appConfig, defaultThumbUrl, shopBotUrl,
        isNativeAppFlag, apkDownloadUrl, nativeGateModalOpen, setNativeGateModalOpen, premiumModalOpen, setPremiumModalOpen, authGateInitialView, setAuthGateInitialView,
        enterDemoMode, openAuthGate, activateWithKey, loginWithPassword, sendLoginOtp, verifyLoginOtp, loginAsAdmin, logout,
        catalogBatches, adminLiveBatches, personalLiveBatches, announce, liveNow, upcomingLive, todayNew, feedSync, refreshFeed,
        allowedBatchIds, allBatchesAllowed, hasBatchAccess, enrolledBatchesCount, totalBatchesCount, coursesLoading, coursesError, fetchCourses: fetchAllData,
        route, params, navigate, openCatalogBatch, openLiveBatch,
        showSplash, setShowSplash,
        pdfPreview, setPdfPreview, toast, notify,
        watchedIds, markWatched, playbackPositions, savePlaybackPosition, lastWatched,
        prefs, setPrefs, downloadsHistory, recordDownload, clearDownloadsHistory, userExtractStates, startPersonalTxtExtract, downloadPersonalTxt,
        pushModalBackHandler, popModalBackHandler, registerFolderBackHandler, pushFolderHistory
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  apiRequest,
  getAdminToken,
  getStudentToken,
  setAdminToken,
  setStudentToken,
  setUnauthorizedHandler
} from '../api/client';
import { getDeviceId, nativeToast } from '../utils/nativeBridge';

const AppContext = createContext(null);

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
  const [isAdmin, setIsAdmin] = useState(() => Boolean(getAdminToken()));
  const [expiresAt, setExpiresAt] = useState('');

  // Unified data from /catalog, /api/batches/live, /announce
  const [catalogBatches, setCatalogBatches] = useState([]);
  const [adminLiveBatches, setAdminLiveBatches] = useState([]);
  const [personalLiveBatches, setPersonalLiveBatches] = useState([]);
  const [announce, setAnnounce] = useState({ text: '', link: '' });
  const [liveNow, setLiveNow] = useState([]);
  const [todayNew, setTodayNew] = useState([]);
  const [feedSync, setFeedSync] = useState(null);
  const [coursesLoading, setCoursesLoading] = useState(false);
  const [coursesError, setCoursesError] = useState('');

  const [route, setRoute] = useState('home'); // home | batch | app | setting | course | lesson | live | tests | notes | syllabus | notices | admin
  const [params, setParams] = useState({});
  const [showSplash, setShowSplash] = useState(true);
  const [pdfPreview, setPdfPreviewState] = useState(null);
  const [toast, setToast] = useState('');

  // Persisted study & app preferences
  const [watchedIds, setWatchedIds] = useState(() => readStorage('itachi_watched_ids', []));
  const [playbackPositions, setPlaybackPositions] = useState(() => readStorage('itachi_playback_positions', {}));
  const [lastWatched, setLastWatched] = useState(() => readStorage('itachi_last_watched', null));
  const [downloadsHistory, setDownloadsHistory] = useState(() => readStorage('itachi_downloads', []));
  const [prefs, setPrefs] = useState(() => readStorage('itachi_prefs', {
    darkMode: false,
    colorTheme: 'Crimson Red',
    screenScale: 'Default (100%)',
    blurEffects: true,
    defaultPlayer: 'Built-in HLS Player',
    autoPlayNext: true
  }));

  // ==================== HISTORY API & ANDROID APK BACK BRIDGE ====================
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
      window.history.pushState(
        { __itachi: true, kind: 'modal', modalId: id, route: routeRef.current, params: paramsRef.current },
        ''
      );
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
      window.history.pushState(
        { __itachi: true, kind: 'folder', folderId, folderTitle, route: routeRef.current, params: paramsRef.current },
        ''
      );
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

  // Register window.__itachiNativeBack for Android APK MainActivity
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
      return false; // Let Android APK handle Double-Back to Exit on Home
    };
    return () => { delete window.__itachiNativeBack; };
  }, []);

  // Browser popstate handling for mobile browsers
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

  useEffect(() => {
    document.documentElement.classList.toggle('dark', Boolean(prefs.darkMode));
    document.documentElement.classList.toggle('no-blur', !prefs.blurEffects);
    try { localStorage.setItem('itachi_prefs', JSON.stringify(prefs)); } catch {}
  }, [prefs]);

  useEffect(() => {
    try { localStorage.setItem('itachi_watched_ids', JSON.stringify(watchedIds)); } catch {}
  }, [watchedIds]);

  useEffect(() => {
    try { localStorage.setItem('itachi_playback_positions', JSON.stringify(playbackPositions)); } catch {}
  }, [playbackPositions]);

  useEffect(() => {
    try { if (lastWatched) localStorage.setItem('itachi_last_watched', JSON.stringify(lastWatched)); } catch {}
  }, [lastWatched]);

  useEffect(() => {
    try { localStorage.setItem('itachi_downloads', JSON.stringify(downloadsHistory)); } catch {}
  }, [downloadsHistory]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!getAdminToken()) {
        setStudentToken('');
        setAuthenticated(false);
      }
    });
  }, []);

  // ==================== DATA LOADING ====================
  const fetchAllData = useCallback(async (refresh = false) => {
    setCoursesLoading(true);
    setCoursesError('');
    try {
      const [catRes, liveRes, annRes, feedRes] = await Promise.allSettled([
        apiRequest('/catalog', { skipAuthTrigger: true }),
        apiRequest(`/api/batches/live?refresh=${refresh ? 'true' : 'false'}`, { skipAuthTrigger: true }),
        apiRequest('/announce', { skipAuthTrigger: true }),
        apiRequest('/api/live/feed', { skipAuthTrigger: true })
      ]);

      if (catRes.status === 'fulfilled' && Array.isArray(catRes.value?.batches)) {
        setCatalogBatches(catRes.value.batches);
      }
      if (liveRes.status === 'fulfilled' && liveRes.value) {
        setAdminLiveBatches(Array.isArray(liveRes.value.admin_batches) ? liveRes.value.admin_batches : []);
        setPersonalLiveBatches(Array.isArray(liveRes.value.personal_batches) ? liveRes.value.personal_batches : []);
      }
      if (annRes.status === 'fulfilled' && annRes.value) {
        setAnnounce({ text: annRes.value.text || '', link: annRes.value.link || '' });
      }
      if (feedRes.status === 'fulfilled' && feedRes.value) {
        setLiveNow(Array.isArray(feedRes.value.live_now) ? feedRes.value.live_now : []);
        setTodayNew(Array.isArray(feedRes.value.today_new) ? feedRes.value.today_new : []);
        setFeedSync(feedRes.value.sync || null);
      }
    } catch (err) {
      setCoursesError(err.message || 'Unable to load courses');
    } finally {
      setCoursesLoading(false);
    }
  }, []);

  // Startup: POST /device/register + verify token via GET /me (or admin token)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await apiRequest('/device/register', {
          method: 'POST',
          body: JSON.stringify({ device_id: deviceId, app_ver: '2.0-portal' }),
          skipAuthTrigger: true
        });
      } catch {}

      const hasAdmin = Boolean(getAdminToken());
      const hasStudent = Boolean(getStudentToken());
      if (hasAdmin) {
        if (!active) return;
        setIsAdmin(true);
        setAuthenticated(true);
        await fetchAllData(false);
        if (active) setAuthChecked(true);
        return;
      }

      if (hasStudent) {
        try {
          const me = await apiRequest('/me', { skipAuthTrigger: true });
          if (!active) return;
          if (me?.premium) {
            setAuthenticated(true);
            setExpiresAt(me.expires_at || '');
            await fetchAllData(false);
          } else {
            setStudentToken('');
            setAuthenticated(false);
          }
        } catch {
          if (active) {
            setStudentToken('');
            setAuthenticated(false);
          }
        }
      }
      if (active) setAuthChecked(true);
    })();
    return () => { active = false; };
  }, [deviceId, fetchAllData]);

  // Auth actions
  const activateWithKey = async (key) => {
    const res = await apiRequest('/activate', {
      method: 'POST',
      body: JSON.stringify({ key: key.trim(), device_id: deviceId }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Activation failed');
    setStudentToken(res.token);
    setExpiresAt(res.expires_at || '');
    setAuthenticated(true);
    notify('Account activated!');
    await fetchAllData(false);
  };

  const loginWithPassword = async (password) => {
    const res = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ device_id: deviceId, password }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Login failed');
    setStudentToken(res.token);
    setExpiresAt(res.expires_at || '');
    setAuthenticated(true);
    notify('Welcome back!');
    await fetchAllData(false);
  };

  const loginAsAdmin = async (password) => {
    const res = await apiRequest('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ password, device_id: deviceId }),
      skipAuthTrigger: true
    });
    if (!res?.token) throw new Error('Admin login failed');
    setAdminToken(res.token);
    setIsAdmin(true);
    setAuthenticated(true);
    notify('Admin mode enabled');
    await fetchAllData(false);
  };

  const logout = async () => {
    setStudentToken('');
    setAdminToken('');
    setIsAdmin(false);
    setAuthenticated(false);
    setCatalogBatches([]);
    setAdminLiveBatches([]);
    setPersonalLiveBatches([]);
    setLiveNow([]);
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
    try {
      window.history.pushState({ __itachi: true, kind: 'route', route: nextRoute, params: merged }, '');
    } catch {}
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
    navigate('course', {
      source: 'live',
      sessionId: batch.session_id,
      courseId: String(batch.course_id),
      courseTitle: batch.name,
      instituteName: batch.institute_name,
      fwHint: String(batch.folder_wise_course ?? '1')
    });
  }, [navigate]);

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
      return next.slice(0, 20);
    });
  }, []);


  const refreshFeed = useCallback(async () => {
    try {
      const feed = await apiRequest('/api/live/feed', { skipAuthTrigger: true });
      if (feed) {
        setLiveNow(Array.isArray(feed.live_now) ? feed.live_now : []);
        setTodayNew(Array.isArray(feed.today_new) ? feed.today_new : []);
        setFeedSync(feed.sync || null);
      }
    } catch {}
  }, []);

  // Auto-refresh Live & Today's New feed every 3 minutes while logged in
  useEffect(() => {
    if (!authenticated) return undefined;
    const id = setInterval(() => { refreshFeed(); }, 180000);
    return () => clearInterval(id);
  }, [authenticated, refreshFeed]);

  // Combined count for Home Explore cards
  const totalBatchesCount = catalogBatches.filter((b) => !b.category || b.category === 'courses').length + adminLiveBatches.length + personalLiveBatches.length;

  return (
    <AppContext.Provider
      value={{
        deviceId, authChecked, authenticated, isAdmin, expiresAt,
        activateWithKey, loginWithPassword, loginAsAdmin, logout,
        catalogBatches, adminLiveBatches, personalLiveBatches, announce, liveNow, todayNew, feedSync, refreshFeed,
        totalBatchesCount, coursesLoading, coursesError, fetchCourses: fetchAllData,
        route, params, navigate, openCatalogBatch, openLiveBatch,
        showSplash, setShowSplash,
        pdfPreview, setPdfPreview, toast, notify,
        watchedIds, markWatched, playbackPositions, savePlaybackPosition, lastWatched,
        prefs, setPrefs, downloadsHistory, recordDownload,
        pushModalBackHandler, popModalBackHandler, registerFolderBackHandler, pushFolderHistory
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);

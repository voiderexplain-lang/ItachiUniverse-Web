import React, { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { API_BASE, apiFetch } from "./api.js";
import AppShell from "./components/AppShell.jsx";
import DownloadApkModal from "./components/DownloadApkModal.jsx";
import PdfModal from "./components/PdfModal.jsx";
import VideoPreviewModal from "./components/VideoPreviewModal.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import FolderPage from "./pages/FolderPage.jsx";
import DownloaderPage from "./pages/DownloaderPage.jsx";
import SettingsPage from "./pages/SettingsPage.jsx";
import AboutPage from "./pages/AboutPage.jsx";

function loadStoredUser() {
  try {
    const raw = localStorage.getItem("itachi_web_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const nav = useNavigate();

  const [user, setUser] = useState(loadStoredUser);
  const [theme, setTheme] = useState(() => localStorage.getItem("itachi_theme") || "dark");
  const [accent, setAccent] = useState(() => localStorage.getItem("itachi_accent") || "crimson");

  const [config, setConfig] = useState({ app_name: "Itachi Universe", downloader_enabled: true });
  const [batches, setBatches] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState("");
  const [announce, setAnnounce] = useState(null);
  const [about, setAbout] = useState(null);

  const [toast, setToast] = useState("");
  const [apkPopup, setApkPopup] = useState(null);
  const [pdfModal, setPdfModal] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 2800);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply Material 3 theme & accent classes to document.body
  useEffect(() => {
    document.body.className = `theme-${theme} accent-${accent}`;
    localStorage.setItem("itachi_theme", theme);
    localStorage.setItem("itachi_accent", accent);
  }, [theme, accent]);

  const loadConfig = useCallback(async () => {
    try {
      const cfg = await apiFetch("GET", "/app-config");
      if (cfg && typeof cfg === "object") {
        setConfig((prev) => ({ ...prev, ...cfg }));
      }
    } catch {
      // Keep default config
    }
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError("");
    try {
      const [catRes, annRes, abtRes] = await Promise.allSettled([
        apiFetch("GET", "/catalog"),
        apiFetch("GET", "/announce"),
        apiFetch("GET", "/about"),
      ]);

      if (catRes.status === "fulfilled") {
        const list = Array.isArray(catRes.value?.batches)
          ? catRes.value.batches
          : Array.isArray(catRes.value)
          ? catRes.value
          : [];
        setBatches(list);
      } else {
        setCatalogError(catRes.reason?.message || "Could not load batches.");
      }

      if (annRes.status === "fulfilled" && annRes.value) {
        setAnnounce(annRes.value);
      }
      if (abtRes.status === "fulfilled" && abtRes.value) {
        setAbout(abtRes.value);
      }
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  useEffect(() => {
    if (user) {
      loadCatalog();
    }
  }, [user, loadCatalog]);

  const handleAuthSuccess = useCallback((u) => {
    setUser(u);
    localStorage.setItem("itachi_web_user", JSON.stringify(u));
  }, []);

  const handleLogout = useCallback(() => {
    setUser(null);
    localStorage.removeItem("itachi_web_user");
    setApkPopup(null);
    setPdfModal(null);
    setVideoPreview(null);
    showToast("Signed out.");
    nav("/login", { replace: true });
  }, [nav, showToast]);

  const handlePlayLecture = useCallback(
    async (lec) => {
      if (!lec) return;
      // Play FREE lectures via backend /play/{id}/streams (AES-256 encrypted Cloudflare Worker / direct streams — NO YouTube iframe!)
      if (lec.free) {
        showToast("Loading encrypted stream...");
        try {
          const res = await apiFetch("GET", `/play/${lec.id}/streams`);
          if (res?.kind === "stream") {
            setVideoPreview({
              title: lec.title || "Free Lecture",
              url: `${API_BASE}/media/${lec.id}/video`,
              kind: "video",
              encrypted: true,
              streams: [],
            });
            return;
          }
          const streams = Array.isArray(res?.streams) ? res.streams : [];
          const primaryUrl = res?.url || (streams[0]?.url || "");
          if (primaryUrl || streams.length > 0) {
            setVideoPreview({
              title: lec.title || "Free Lecture",
              url: primaryUrl,
              audioUrl: res?.audio_url || "",
              kind:
                res?.kind === "hls" || primaryUrl.toLowerCase().includes(".m3u8")
                  ? "hls"
                  : "video",
              encrypted: Boolean(res?.encrypted),
              streams,
            });
            return;
          }
          showToast("Stream unavailable right now.");
          return;
        } catch (err) {
          if (err?.status !== 403) {
            showToast(err?.message || "Could not extract encrypted stream.");
            return;
          }
        }
      }
      // Paid / App-only lecture -> Show Download App Popup
      setApkPopup({
        title: lec?.title || "Lecture Video",
        lecture: lec || null,
      });
    },
    [showToast]
  );

  const handleOpenPdf = useCallback(
    async (lec) => {
      if (!lec?.id) return;
      showToast("Opening PDF notes...");
      try {
        const res = await apiFetch("GET", `/play/${lec.id}/pdf`);
        const url =
          res?.kind === "link" && res?.url
            ? res.url
            : `${API_BASE}/media/${lec.id}/pdf`;
        setPdfModal({ title: lec.title || "PDF Notes", url });
      } catch (err) {
        if (err?.status === 403) {
          showToast("This PDF is available inside the Android App.");
          setApkPopup({
            title: lec.title || "Premium PDF Notes",
            lecture: lec,
          });
        } else {
          showToast(err?.message || "Could not open PDF notes.");
        }
      }
    },
    [showToast]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const appName = config?.app_name || "Itachi Universe";
  const showDownloader = config?.downloader_enabled !== false;

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage
                appName={appName}
                onAuthSuccess={handleAuthSuccess}
                showToast={showToast}
              />
            )
          }
        />

        <Route
          path="/"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <AppShell user={user} appName={appName} showDownloader={showDownloader} onOpenApkPopup={setApkPopup}>
                <HomePage
                  mode="home"
                  user={user}
                  appName={appName}
                  batches={batches}
                  loadingCatalog={loadingCatalog}
                  catalogError={catalogError}
                  announce={announce}
                  onReloadCatalog={loadCatalog}
                  onPlayLecture={handlePlayLecture}
                  onOpenPdf={handleOpenPdf}
                  onOpenApkPopup={setApkPopup}
                />
              </AppShell>
            )
          }
        />

        <Route
          path="/library"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <AppShell user={user} appName={appName} showDownloader={showDownloader} onOpenApkPopup={setApkPopup}>
                <HomePage
                  mode="library"
                  user={user}
                  appName={appName}
                  batches={batches}
                  loadingCatalog={loadingCatalog}
                  catalogError={catalogError}
                  announce={announce}
                  onReloadCatalog={loadCatalog}
                  onPlayLecture={handlePlayLecture}
                  onOpenPdf={handleOpenPdf}
                  onOpenApkPopup={setApkPopup}
                />
              </AppShell>
            )
          }
        />

        <Route
          path="/downloader"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <AppShell user={user} appName={appName} showDownloader={showDownloader} onOpenApkPopup={setApkPopup}>
                <DownloaderPage showToast={showToast} onPlayPreview={setVideoPreview} />
              </AppShell>
            )
          }
        />

        <Route
          path="/settings"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <AppShell user={user} appName={appName} showDownloader={showDownloader} onOpenApkPopup={setApkPopup}>
                <SettingsPage
                  user={user}
                  theme={theme}
                  accent={accent}
                  onToggleTheme={toggleTheme}
                  onChangeAccent={setAccent}
                  onOpenApkPopup={setApkPopup}
                  onLogout={handleLogout}
                />
              </AppShell>
            )
          }
        />

        <Route
          path="/about"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <AppShell user={user} appName={appName} showDownloader={showDownloader} onOpenApkPopup={setApkPopup}>
                <AboutPage about={about} onOpenApkPopup={setApkPopup} />
              </AppShell>
            )
          }
        />

        {/* Dedicated full-screen folder pages (separate routes, no bottom nav) */}
        <Route
          path="/batch/:batchId"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <FolderPage
                batches={batches}
                loadingCatalog={loadingCatalog}
                onPlayLecture={handlePlayLecture}
                onOpenPdf={handleOpenPdf}
              />
            )
          }
        />
        <Route
          path="/batch/:batchId/subject/:subjectId"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <FolderPage
                batches={batches}
                loadingCatalog={loadingCatalog}
                onPlayLecture={handlePlayLecture}
                onOpenPdf={handleOpenPdf}
              />
            )
          }
        />
        <Route
          path="/batch/:batchId/subject/:subjectId/unit/:unitId"
          element={
            !user ? (
              <Navigate to="/login" replace />
            ) : (
              <FolderPage
                batches={batches}
                loadingCatalog={loadingCatalog}
                onPlayLecture={handlePlayLecture}
                onOpenPdf={handleOpenPdf}
              />
            )
          }
        />

        <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
      </Routes>

      <DownloadApkModal
        popup={apkPopup}
        onClose={() => setApkPopup(null)}
        onOpenPdf={(lec) => {
          setApkPopup(null);
          handleOpenPdf(lec);
        }}
      />

      <PdfModal pdf={pdfModal} onClose={() => setPdfModal(null)} />

      <VideoPreviewModal video={videoPreview} onClose={() => setVideoPreview(null)} />

      {toast && <div className="toast">{toast}</div>}
    </>
  );
}

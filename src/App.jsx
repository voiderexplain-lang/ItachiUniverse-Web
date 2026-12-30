import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import SplashScreen from './components/SplashScreen';
import PinGate from './components/PinGate';
import Header from './components/Header';
import FloatingDock from './components/FloatingDock';
import PdfModal from './components/PdfModal';
import Toast from './components/Toast';
import HomePage from './pages/HomePage';
import BatchPage from './pages/BatchPage';
import CourseDetailPage from './pages/CourseDetailPage';
import LessonPlayerPage from './pages/LessonPlayerPage';
import AppTabPage from './pages/AppTabPage';
import LivePage from './pages/LivePage';
import TestsPage from './pages/TestsPage';
import PdfListPage from './pages/PdfListPage';
import NoticesPage from './pages/NoticesPage';
import SettingPage from './pages/SettingPage';
import AdminPage from './pages/AdminPage';
import { nativeOpenExternal } from './utils/nativeBridge';

function PremiumRequiredModal() {
  const { premiumModalOpen, setPremiumModalOpen, openAuthGate, shopBotUrl } = useApp();
  if (!premiumModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setPremiumModalOpen(false)}
    >
      <div
        className="w-full max-w-sm bg-white border border-[#EDE8E8] rounded-3xl p-6 shadow-2xl space-y-4 text-center animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-50 p-2 flex items-center justify-center">
          <img src="/logo.png" alt="Itachi Universe" className="w-full h-full object-contain" />
        </div>
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">Premium Required</h3>
          <p className="text-xs text-slate-500 mt-1">
            You are in Demo Mode. Only free lectures play. Activate your Premium Key or log in to unlock all paid batches and notes.
          </p>
        </div>
        <div className="space-y-2">
          <button
            onClick={() => openAuthGate('key')}
            className="w-full py-2.5 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold"
          >
            Enter Premium Key
          </button>
          <button
            onClick={() => openAuthGate('login')}
            className="w-full py-2.5 rounded-2xl bg-brand-50 hover:bg-brand-100 text-brand-700 text-xs font-extrabold"
          >
            Log in (Password / OTP)
          </button>
          <button
            onClick={() => nativeOpenExternal(shopBotUrl)}
            className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            Get Premium on Telegram
          </button>
        </div>
      </div>
    </div>
  );
}

function NativeAppRequiredModal() {
  const { nativeGateModalOpen, setNativeGateModalOpen, apkDownloadUrl } = useApp();
  if (!nativeGateModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[98] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => setNativeGateModalOpen(false)}
    >
      <div
        className="w-full max-w-sm bg-white border border-[#EDE8E8] rounded-3xl p-6 shadow-2xl space-y-4 text-center animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-14 h-14 mx-auto rounded-2xl bg-brand-50 p-2 flex items-center justify-center">
          <img src="/logo.png" alt="Itachi Universe" className="w-full h-full object-contain" />
        </div>
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">Android App Required</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Paid and institute lectures cannot be played directly in Chrome. Download the official Itachi Universe APK to watch.
          </p>
        </div>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => nativeOpenExternal(apkDownloadUrl)}
            className="w-full py-3 rounded-2xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-extrabold shadow-sm"
          >
            Download Latest APK
          </button>
          <button
            type="button"
            onClick={() => nativeOpenExternal('https://github.com/voiderexplain-lang/ItachiUniverse-Portal-App/releases')}
            className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
          >
            View All GitHub Releases
          </button>
        </div>
      </div>
    </div>
  );
}

function RouterView() {
  const { route } = useApp();
  switch (route) {
    case 'batch': return <BatchPage />;
    case 'course':
    case 'subject':
    case 'chapter': return <CourseDetailPage />;
    case 'lesson': return <LessonPlayerPage />;
    case 'app': return <AppTabPage />;
    case 'live': return <LivePage />;
    case 'tests': return <TestsPage />;
    case 'notes': return <PdfListPage mode="notes" />;
    case 'syllabus': return <PdfListPage mode="syllabus" />;
    case 'notices': return <NoticesPage />;
    case 'setting': return <SettingPage />;
    case 'admin': return <AdminPage />;
    default: return <HomePage />;
  }
}

function AppShell() {
  const { authChecked, authenticated } = useApp();

  return (
    <div className="min-h-screen bg-[#FAF7F7] text-[#0F172A] pb-24 md:pb-12">
      <SplashScreen />
      {authChecked && !authenticated ? (
        <PinGate />
      ) : (
        <>
          <Header />
          <main className="max-w-5xl mx-auto px-4 sm:px-5 py-5 sm:py-6">
            {!authChecked ? (
              <div className="space-y-4">
                <div className="h-12 w-52 rounded-2xl skeleton" />
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[1, 2, 3, 4, 5, 6].map((n) => <div key={n} className="h-28 rounded-3xl skeleton" />)}
                </div>
              </div>
            ) : (
              <RouterView />
            )}
          </main>
          <FloatingDock />
          <PdfModal />
          <PremiumRequiredModal />
          <NativeAppRequiredModal />
        </>
      )}
      <Toast />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

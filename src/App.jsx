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

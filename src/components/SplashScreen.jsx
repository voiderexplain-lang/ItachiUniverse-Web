import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export default function SplashScreen() {
  const { showSplash, setShowSplash } = useApp();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!showSplash) return;
    const tFade = setTimeout(() => setExiting(true), 4650);
    const tDone = setTimeout(() => setShowSplash(false), 5000);
    return () => {
      clearTimeout(tFade);
      clearTimeout(tDone);
    };
  }, [showSplash, setShowSplash]);

  if (!showSplash) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF7F7] select-none transition-opacity duration-350 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading Itachi Universe"
    >
      <div className="iu-loader-pop flex flex-col items-center px-6 text-center">
        <div className="relative w-28 h-28 flex items-center justify-center">
          <svg className="iu-loader-orbit absolute inset-0 w-full h-full" viewBox="0 0 112 112" fill="none" aria-hidden="true">
            <circle cx="56" cy="56" r="50" stroke="rgb(var(--brand-100))" strokeWidth="4" />
            <path d="M56 6 A50 50 0 0 1 106 56" stroke="rgb(var(--brand-600))" strokeWidth="4.5" strokeLinecap="round" />
          </svg>
          <div className="w-20 h-20 rounded-3xl bg-white shadow-lg border border-[#EDE8E8] p-2 flex items-center justify-center overflow-hidden">
            <img src="/logo.png" alt="Itachi Universe" className="w-full h-full object-contain" />
          </div>
        </div>

        <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-slate-900">
          Itachi <span className="text-brand-600">Universe</span>
        </h1>
        <p className="mt-1 text-xs font-medium text-slate-500">
          Learn at your own pace. Videos &amp; PDFs in one place.
        </p>

        <div className="mt-5 w-48 h-1.5 rounded-full bg-brand-100 overflow-hidden relative">
          <div className="iu-loader-progress-5s absolute inset-y-0 left-0 rounded-full bg-brand-600" />
        </div>
      </div>
    </div>
  );
}

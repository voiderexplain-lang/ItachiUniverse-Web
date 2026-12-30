import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';

export default function SplashScreen() {
  const { showSplash, setShowSplash } = useApp();
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    if (!showSplash) return;
    const tFade = setTimeout(() => setExiting(true), 1050);
    const tDone = setTimeout(() => setShowSplash(false), 1350);
    return () => {
      clearTimeout(tFade);
      clearTimeout(tDone);
    };
  }, [showSplash, setShowSplash]);

  if (!showSplash) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FAF7F7] select-none transition-opacity duration-300 ease-out ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-label="Loading Itachi Universe"
    >
      <div className="iu-loader-pop flex flex-col items-center">
        {/* Clean Crimson Orbiting Loading Ring + Brand Mark */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          <svg className="iu-loader-orbit absolute inset-0 w-full h-full" viewBox="0 0 80 80" fill="none" aria-hidden="true">
            <circle cx="40" cy="40" r="35" stroke="#F3E4E7" strokeWidth="4" />
            <path
              d="M40 5 A35 35 0 0 1 75 40"
              stroke="#C81E3A"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
          <div className="w-12 h-12 rounded-2xl bg-[#C81E3A] text-white flex items-center justify-center shadow-md">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3 2.5 8l9.5 5 9.5-5L12 3Z" />
              <path d="M6 10.2V16c0 1.4 2.7 3 6 3s6-1.6 6-3v-5.8" />
            </svg>
          </div>
        </div>

        {/* Brand Title */}
        <h1 className="mt-5 text-xl font-extrabold tracking-tight text-slate-900">
          Itachi <span className="text-brand-600">Universe</span>
        </h1>

        {/* Sleek Sliding Loading Bar */}
        <div className="mt-3.5 w-40 h-1.5 rounded-full bg-[#EFE5E7] overflow-hidden relative">
          <div className="iu-loader-bar absolute inset-y-0 left-0 w-20 rounded-full bg-[#C81E3A]" />
        </div>

        <p className="mt-2.5 text-[11px] font-semibold text-slate-400 tracking-wide">
          Loading study portal...
        </p>
      </div>
    </div>
  );
}

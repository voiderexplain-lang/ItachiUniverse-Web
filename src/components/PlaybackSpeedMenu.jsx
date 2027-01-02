import React, { useEffect, useState } from "react";

export const PLAYBACK_SPEEDS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0, 2.5, 3.0, 4.0];
const STORAGE_KEY = "itachi_playback_speed_v1";

export function formatSpeedLabel(rate) {
  const n = Number(rate);
  return Number.isInteger(n) ? `${n}.0x` : `${n}x`;
}

export default function PlaybackSpeedMenu({ videoRef, initialSpeed = 1.0, onSpeedChange }) {
  const [open, setOpen] = useState(false);
  const [speed, setSpeed] = useState(() => {
    try {
      const saved = parseFloat(localStorage.getItem(STORAGE_KEY) || "0");
      if (PLAYBACK_SPEEDS.includes(saved)) return saved;
    } catch (_) {}
    return initialSpeed;
  });

  useEffect(() => {
    const el = videoRef?.current || document.querySelector("video");
    if (!el) return;
    el.defaultPlaybackRate = speed;
    el.playbackRate = speed;
    if ("preservesPitch" in el) el.preservesPitch = true;
  }, [speed, videoRef]);

  const selectSpeed = (rate) => {
    setSpeed(rate);
    try {
      localStorage.setItem(STORAGE_KEY, String(rate));
    } catch (_) {}
    const el = videoRef?.current || document.querySelector("video");
    if (el) {
      el.defaultPlaybackRate = rate;
      el.playbackRate = rate;
    }
    if (onSpeedChange) onSpeedChange(rate);
    setOpen(false);
  };

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
      >
        <span>{formatSpeedLabel(speed)}</span>
        <span>{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="absolute left-0 mt-2 w-48 max-h-72 overflow-y-auto rounded-3xl bg-white border border-[#EDE8E8] shadow-2xl py-2 z-50">
          <div className="px-4 py-1.5 text-[10px] font-extrabold tracking-wider uppercase text-slate-400">
            PLAYBACK SPEED
          </div>
          {PLAYBACK_SPEEDS.map((rate) => {
            const active = Math.abs(speed - rate) < 0.01;
            return (
              <button
                key={rate}
                type="button"
                onClick={() => selectSpeed(rate)}
                className={`w-full px-4 py-2.5 text-left text-xs font-bold flex items-center justify-between transition ${
                  active
                    ? "bg-rose-50 text-brand-600"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                <span>{formatSpeedLabel(rate)}</span>
                {active && <span className="text-brand-600 font-extrabold">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

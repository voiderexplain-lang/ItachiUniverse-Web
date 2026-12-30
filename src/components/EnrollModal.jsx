import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function EnrollModal() {
  const { data, enrollCourse, setEnrollCourse, unlockCourse, navigate, notify } = useApp();
  const [keyCode, setKeyCode] = useState('');
  if (!enrollCourse) return null;

  const applyKey = () => {
    const ok = data.accessKeys.find((k) => k.active && k.courseId === enrollCourse.id && k.code.toUpperCase() === keyCode.trim().toUpperCase());
    if (ok) {
      unlockCourse(enrollCourse.id);
      setEnrollCourse(null);
      notify(`Unlocked "${enrollCourse.title}"`);
      navigate('course', { courseId: enrollCourse.id });
    } else notify('Invalid Access Key.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setEnrollCourse(null)}>
      <div className="w-full max-w-sm glass rounded-2xl p-5 space-y-3.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-base t-main">{enrollCourse.title}</h3>
            <p className="text-[11px] t-muted">{enrollCourse.audience}</p>
          </div>
          <button onClick={() => setEnrollCourse(null)} className="w-7 h-7 rounded-full soft-box flex items-center justify-center"><X className="w-3.5 h-3.5" /></button>
        </div>
        <div className="p-3 rounded-xl bg-crimson-600/10 border border-crimson-500/25 text-[11px] t-sub">
          Paid Batch — Enroll karein ya Access Key se unlock karein.
        </div>
        <div className="flex gap-2">
          <input value={keyCode} onChange={(e) => setKeyCode(e.target.value)} placeholder="Access Key" className="flex-1 px-3 py-2 rounded-xl soft-box text-xs t-main focus:outline-none" />
          <button onClick={applyKey} className="px-3.5 py-2 rounded-xl bg-crimson-600/15 text-crimson-500 text-xs font-bold">Unlock</button>
        </div>
        <div className="flex items-center justify-between pt-2 border-t border-slate-400/15">
          <span className="text-lg font-extrabold t-main">₹{enrollCourse.price}</span>
          <button onClick={() => { unlockCourse(enrollCourse.id); setEnrollCourse(null); notify('Batch unlocked!'); navigate('course', { courseId: enrollCourse.id }); }} className="red-btn text-white px-4 py-2 rounded-xl text-xs font-bold">
            Enroll Now
          </button>
        </div>
      </div>
    </div>
  );
}

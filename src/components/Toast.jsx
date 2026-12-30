import React from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function Toast() {
  const { toast } = useApp();
  if (!toast) return null;
  return (
    <div className="fixed top-20 right-4 z-50 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 shadow-lg text-slate-800 text-xs font-semibold flex items-center gap-2 animate-fade-in">
      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
      <span>{toast}</span>
    </div>
  );
}

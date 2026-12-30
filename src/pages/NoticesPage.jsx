import React from 'react';
import { useApp } from '../context/AppContext';
import { nativeOpenExternal } from '../utils/nativeBridge';
import { BackArrowIcon, NoticeBellIcon } from '../components/CustomIcons';

export default function NoticesPage() {
  const { announce, catalogBatches, navigate, openCatalogBatch } = useApp();
  const noticeBatches = catalogBatches.filter((b) => String(b.category || '').toLowerCase() === 'notice');

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('home')} className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm">
          <BackArrowIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">Notices &amp; Updates</h1>
          <p className="text-xs text-slate-500">Latest announcements from Itachi Universe</p>
        </div>
      </div>

      {announce?.text && (
        <div className="ed-card rounded-3xl p-5 border-l-4 border-l-brand-600 space-y-2.5">
          <div className="flex items-center gap-2 text-brand-600">
            <NoticeBellIcon className="w-5 h-5" />
            <span className="text-xs font-extrabold uppercase tracking-wider">Pinned Announcement</span>
          </div>
          <p className="text-sm font-semibold text-slate-800">{announce.text}</p>
          {announce.link && (
            <button onClick={() => nativeOpenExternal(announce.link)} className="px-4 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold">
              Open Link
            </button>
          )}
        </div>
      )}

      {noticeBatches.length > 0 ? (
        <div className="space-y-3">
          {noticeBatches.map((b) => (
            <button key={b.id} onClick={() => openCatalogBatch(b)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between text-left">
              <span className="font-bold text-sm text-slate-900 truncate">{b.name}</span>
              <span className="text-xs font-bold text-brand-600 shrink-0">Open</span>
            </button>
          ))}
        </div>
      ) : !announce?.text ? (
        <div className="ed-card rounded-3xl p-8 text-center text-sm text-slate-500">No notices right now.</div>
      ) : null}
    </div>
  );
}

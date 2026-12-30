import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { nativeOpenExternal } from '../utils/nativeBridge';
import {
  BackArrowIcon,
  NoticeBellIcon,
  PdfDocIcon,
  RefreshIcon,
  VideoPlayIcon
} from '../components/CustomIcons';

export default function NoticesPage() {
  const {
    announce,
    catalogBatches,
    todayNew,
    refreshFeed,
    navigate,
    openCatalogBatch,
    setPdfPreview,
    isAdmin,
    isNativeAppFlag,
    setNativeGateModalOpen,
    notify
  } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const directNotices = [];
  const noticeBatches = [];
  catalogBatches.forEach((b) => {
    if (String(b.category || '').toLowerCase() !== 'notice') return;
    if (String(b.name || '').startsWith('__direct__')) {
      (b.lectures || []).forEach((l) => directNotices.push(l));
    } else {
      noticeBatches.push(b);
    }
  });

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshFeed();
      notify('Notices & new upload updates refreshed');
    } finally {
      setRefreshing(false);
    }
  };

  const openNewUploadItem = (item) => {
    if (!isNativeAppFlag && !isAdmin && item.scope !== 'user') {
      setNativeGateModalOpen(true);
      return;
    }
    if (String(item.type || '').toUpperCase() === 'PDF') {
      setPdfPreview({
        source: 'live',
        sessionId: item.session_id,
        courseId: item.course_id,
        itemId: item.item_id,
        title: item.title,
        folderWise: item.folder_wise
      });
      return;
    }
    navigate('lesson', {
      source: 'live',
      batchScope: item.scope || 'admin',
      sessionId: item.session_id,
      courseId: item.course_id,
      courseTitle: item.course_name || item.institute_name || 'New Upload',
      itemId: item.item_id,
      itemTitle: item.title,
      folderWise: item.folder_wise,
      ytFlag: item.yt_flag || 0,
      playlist: [],
      attachedPdfs: [],
      returnRoute: 'notices'
    });
  };

  const hasAny =
    Boolean(announce?.text) ||
    todayNew.length > 0 ||
    directNotices.length > 0 ||
    noticeBatches.length > 0;

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate('home')} className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <BackArrowIcon className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-slate-900">Notices &amp; Updates</h1>
            <p className="text-xs text-slate-500 truncate">Announcements &amp; newly added lectures</p>
          </div>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-full bg-white border border-[#EDE8E8] text-xs font-bold text-slate-700 hover:border-brand-300 inline-flex items-center gap-1.5 shrink-0"
        >
          <RefreshIcon className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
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

      {todayNew.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">
            Newly Added Lectures &amp; Notes ({todayNew.length})
          </h2>
          <div className="space-y-2.5">
            {todayNew.map((item) => {
              const isPdf = String(item.type || '').toUpperCase() === 'PDF';
              return (
                <button
                  key={item.item_key}
                  onClick={() => openNewUploadItem(item)}
                  className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isPdf ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-brand-600'}`}>
                      {isPdf ? <PdfDocIcon className="w-5 h-5" /> : <VideoPlayIcon className="w-4 h-4 ml-0.5" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.institute_name}{item.course_name ? ` • ${item.course_name}` : ''}{item.folder_path ? ` • ${item.folder_path}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold shrink-0">
                    {isPdf ? 'NEW PDF' : 'NEW'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {directNotices.length > 0 && (
        <div className="space-y-2.5">
          {directNotices.map((l) => (
            <button key={l.id} onClick={() => l.has_pdf ? setPdfPreview({ source: 'catalog', lectureId: String(l.id), title: l.title }) : null} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <PdfDocIcon className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm text-slate-900 truncate">{l.title}</span>
              </div>
              <span className="text-xs font-bold text-brand-600 shrink-0">Open</span>
            </button>
          ))}
        </div>
      )}

      {noticeBatches.length > 0 && (
        <div className="space-y-3">
          {noticeBatches.map((b) => (
            <button key={b.id} onClick={() => openCatalogBatch(b)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between text-left">
              <span className="font-bold text-sm text-slate-900 truncate">{b.name}</span>
              <span className="text-xs font-bold text-brand-600 shrink-0">Open</span>
            </button>
          ))}
        </div>
      )}

      {!hasAny && (
        <div className="ed-card rounded-3xl p-8 text-center text-sm text-slate-500">No notices right now.</div>
      )}
    </div>
  );
}

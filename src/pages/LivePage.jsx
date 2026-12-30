import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  BackArrowIcon,
  LiveStreamIcon,
  PdfDocIcon,
  RefreshIcon,
  VideoPlayIcon
} from '../components/CustomIcons';

export default function LivePage() {
  const {
    catalogBatches,
    adminLiveBatches,
    liveNow,
    upcomingLive,
    todayNew,
    feedSync,
    refreshFeed,
    navigate,
    openCatalogBatch,
    openLiveBatch,
    setPdfPreview,
    isPremium,
    isAdmin,
    isNativeAppFlag,
    setNativeGateModalOpen,
    setPremiumModalOpen,
    notify
  } = useApp();
  const [refreshing, setRefreshing] = useState(false);

  const directLiveLectures = [];
  const liveBatches = [];
  catalogBatches.forEach((b) => {
    if (String(b.category || '').toLowerCase() !== 'live') return;
    if (String(b.name || '').startsWith('__direct__')) {
      (b.lectures || []).forEach((l) => directLiveLectures.push(l));
    } else {
      liveBatches.push(b);
    }
  });

  const liveInstituteBatches = adminLiveBatches.filter(
    (b) => String(b.category || '').toLowerCase() === 'live'
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshFeed();
      notify('Live & scheduled classes updated');
    } finally {
      setRefreshing(false);
    }
  };

  const openFeedItem = (item) => {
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
      sessionId: item.session_id,
      courseId: item.course_id,
      courseTitle: item.course_name || item.institute_name || 'Live Class',
      itemId: item.item_id,
      itemTitle: item.title,
      folderWise: item.folder_wise,
      ytFlag: item.yt_flag || 0,
      playlist: [],
      attachedPdfs: [],
      returnRoute: 'live'
    });
  };

  const openDirectCatalogLecture = (lec) => {
    if (!isNativeAppFlag && !isAdmin) {
      setNativeGateModalOpen(true);
      return;
    }
    if (!lec.free && !isPremium && !isAdmin) {
      setPremiumModalOpen(true);
      return;
    }
    if (lec.has_video) {
      navigate('lesson', {
        source: 'catalog',
        courseId: 'live',
        courseTitle: 'Live Classes',
        itemId: String(lec.id),
        itemTitle: lec.title,
        playlist: [],
        attachedPdfs: [],
        returnRoute: 'live'
      });
    } else if (lec.has_pdf) {
      setPdfPreview({ source: 'catalog', lectureId: String(lec.id), title: lec.title });
    }
  };

  const hasAny =
    liveNow.length > 0 ||
    upcomingLive.length > 0 ||
    directLiveLectures.length > 0 ||
    todayNew.length > 0 ||
    liveBatches.length > 0 ||
    liveInstituteBatches.length > 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={() => navigate('home')} className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
            <BackArrowIcon className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl font-extrabold text-slate-900">Live &amp; Scheduled</h1>
            <p className="text-xs text-slate-500 truncate">
              {feedSync?.last_live_sync_at ? `Auto-synced • ${feedSync.last_live_sync_at}` : 'Live streams, scheduled classes & today updates'}
            </p>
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

      {liveNow.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-600 animate-pulse" />
            <h2 className="font-extrabold text-sm text-slate-900">Live Right Now ({liveNow.length})</h2>
          </div>
          <div className="space-y-2.5">
            {liveNow.map((item) => (
              <button
                key={item.item_key}
                onClick={() => openFeedItem(item)}
                className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left border-brand-200"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <LiveStreamIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.institute_name}{item.course_name ? ` • ${item.course_name}` : ''}
                    </p>
                    {item.scheduled_at && (
                      <p className="text-[10px] font-bold text-brand-600 mt-0.5">{item.scheduled_at}</p>
                    )}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shrink-0">Join Live</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {upcomingLive.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">Scheduled Live Classes ({upcomingLive.length})</h2>
          <div className="space-y-2.5">
            {upcomingLive.map((item) => (
              <button
                key={item.item_key}
                onClick={() => openFeedItem(item)}
                className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <LiveStreamIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {item.institute_name}{item.course_name ? ` • ${item.course_name}` : ''}
                    </p>
                    {item.scheduled_at && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-extrabold">
                        {item.scheduled_at}
                      </span>
                    )}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold shrink-0">Scheduled</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {directLiveLectures.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">Live Sessions ({directLiveLectures.length})</h2>
          <div className="space-y-2.5">
            {directLiveLectures.map((lec) => (
              <button
                key={lec.id}
                onClick={() => openDirectCatalogLecture(lec)}
                className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <VideoPlayIcon className="w-4 h-4 ml-0.5" />
                  </div>
                  <p className="font-bold text-sm text-slate-900 truncate">{lec.title}</p>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shrink-0">Watch</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {todayNew.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">Today&apos;s New Lectures &amp; Notes ({todayNew.length})</h2>
          <div className="space-y-2.5">
            {todayNew.map((item) => {
              const isPdf = String(item.type || '').toUpperCase() === 'PDF';
              return (
                <button
                  key={item.item_key}
                  onClick={() => openFeedItem(item)}
                  className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${isPdf ? 'bg-amber-50 text-amber-600' : 'bg-rose-50 text-brand-600'}`}>
                      {isPdf ? <PdfDocIcon className="w-5 h-5" /> : <VideoPlayIcon className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {item.institute_name}{item.course_name ? ` • ${item.course_name}` : ''}{item.folder_path ? ` • ${item.folder_path}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold shrink-0">
                    {isPdf ? 'Open PDF' : 'Watch'}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {(liveBatches.length > 0 || liveInstituteBatches.length > 0) && (
        <section className="space-y-3">
          <h2 className="font-extrabold text-sm text-slate-900">Live Batches ({liveBatches.length + liveInstituteBatches.length})</h2>
          <div className="space-y-2.5">
            {liveBatches.map((b) => (
              <button key={`cat-${b.id}`} onClick={() => openCatalogBatch(b)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <LiveStreamIcon className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-sm text-slate-900 truncate">{b.name}</span>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shrink-0">Open</span>
              </button>
            ))}
            {liveInstituteBatches.map((b) => (
              <button key={`inst-${b.session_id}-${b.course_id}`} onClick={() => openLiveBatch(b)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                    <LiveStreamIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-slate-900 truncate">{b.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{b.institute_name}</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-600 text-white text-xs font-bold shrink-0">Open</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {!hasAny && (
        <div className="ed-card rounded-3xl p-8 text-center space-y-2.5">
          <p className="font-bold text-sm text-slate-900">No live or scheduled classes right now</p>
          <p className="text-xs text-slate-500">Auto-sync checks for scheduled &amp; live classes automatically. Explore recorded lectures in your Courses.</p>
          <button onClick={() => navigate('batch')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">Open Courses</button>
        </div>
      )}
    </div>
  );
}

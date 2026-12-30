import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  CloseIcon,
  EnrolledBatchesIcon,
  LiveStreamIcon,
  NoticeBellIcon,
  PaidCoursesIcon,
  SearchIcon,
  StudyMaterialIcon,
  SyllabusIcon,
  TestsQuizIcon
} from '../components/CustomIcons';

export default function HomePage() {
  const {
    catalogBatches,
    adminLiveBatches,
    personalLiveBatches,
    totalBatchesCount,
    enrolledBatchesCount,
    coursesLoading,
    announce,
    liveNow,
    upcomingLive,
    todayNew,
    navigate,
    openCatalogBatch,
    openLiveBatch,
    setPdfPreview,
    isNativeAppFlag,
    isAdmin,
    setNativeGateModalOpen
  } = useApp();
  const [query, setQuery] = useState('');

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const out = [];
    catalogBatches.forEach((b) => {
      if ((b.name || '').toLowerCase().includes(q)) {
        out.push({ key: `cat-${b.id}`, title: b.name, sub: 'Catalog', onClick: () => openCatalogBatch(b) });
      }
    });
    [...adminLiveBatches, ...personalLiveBatches].forEach((b) => {
      if ((b.name || '').toLowerCase().includes(q) || (b.institute_name || '').toLowerCase().includes(q)) {
        out.push({
          key: `live-${b.session_id}-${b.course_id}`,
          title: b.name,
          sub: b.institute_name,
          onClick: () => openLiveBatch(b)
        });
      }
    });
    return out.slice(0, 8);
  }, [query, catalogBatches, adminLiveBatches, personalLiveBatches, openCatalogBatch, openLiveBatch]);

  const enrolledCountText = coursesLoading ? 'Loading...' : `${enrolledBatchesCount} ${enrolledBatchesCount === 1 ? 'Batch' : 'Batches'}`;

  const exploreCards = [
    {
      title: 'Paid Courses',
      sub: coursesLoading ? 'Loading...' : `Explore • ${totalBatchesCount}`,
      route: 'batch',
      routeParams: { viewMode: 'all' },
      Icon: PaidCoursesIcon,
      boxClass: 'bg-rose-50 text-brand-600',
      pillClass: 'bg-rose-50 text-brand-700'
    },
    {
      title: 'Enrolled Batches',
      sub: enrolledCountText,
      route: 'batch',
      routeParams: { viewMode: 'enrolled' },
      Icon: EnrolledBatchesIcon,
      boxClass: 'bg-red-50 text-brand-600',
      pillClass: 'bg-emerald-50 text-emerald-700'
    },
    {
      title: 'Live',
      sub: liveNow.length > 0 ? `${liveNow.length} Live Now` : (upcomingLive.length > 0 ? `${upcomingLive.length} Scheduled` : 'Live Classes'),
      route: 'live',
      Icon: LiveStreamIcon,
      boxClass: 'bg-orange-50 text-orange-600',
      pillClass: 'bg-orange-50 text-orange-700'
    },
    {
      title: 'Tests',
      sub: 'MCQ & Quiz',
      route: 'tests',
      Icon: TestsQuizIcon,
      boxClass: 'bg-amber-50 text-amber-600',
      pillClass: 'bg-amber-50 text-amber-700'
    },
    {
      title: 'Syllabus',
      sub: 'Branch & Sem',
      route: 'syllabus',
      Icon: SyllabusIcon,
      boxClass: 'bg-emerald-50 text-emerald-600',
      pillClass: 'bg-emerald-50 text-emerald-700'
    },
    {
      title: 'Notice',
      sub: todayNew.length > 0 ? `${todayNew.length} New Updates` : (announce?.text ? 'New Update' : 'Updates'),
      route: 'notices',
      Icon: NoticeBellIcon,
      boxClass: 'bg-sky-50 text-sky-600',
      pillClass: 'bg-sky-50 text-sky-700'
    },
    {
      title: 'Study Material',
      sub: 'Notes & PDFs',
      route: 'notes',
      Icon: StudyMaterialIcon,
      boxClass: 'bg-violet-50 text-violet-600',
      pillClass: 'bg-violet-50 text-violet-700'
    }
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Greeting + LIVE Pill */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500">Hello, Student</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Itachi <span className="text-brand-600">Universe</span>
          </h1>
        </div>
        <button
          onClick={() => navigate('live')}
          className="md:hidden inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-600 text-xs font-extrabold"
        >
          <span className="w-2 h-2 rounded-full bg-brand-600 animate-pulse" /> LIVE
        </button>
      </div>

      {/* Optional Announcement Banner from /announce */}
      {announce?.text && (
        <button
          onClick={() => navigate('notices')}
          className="w-full rounded-2xl bg-brand-50 border border-brand-200 px-4 py-2.5 text-left flex items-center justify-between gap-3"
        >
          <span className="text-xs font-bold text-brand-700 truncate">{announce.text}</span>
          <span className="text-[11px] font-extrabold text-brand-600 shrink-0">View</span>
        </button>
      )}

      {/* Rounded White Pill Search Bar */}
      <div className="relative">
        <div className="bg-white border border-[#EDE8E8] rounded-full px-4 py-3 flex items-center gap-3 shadow-sm focus-within:border-brand-600 focus-within:ring-2 focus-within:ring-brand-100 transition">
          <SearchIcon className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search courses or lectures..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-700" aria-label="Clear search">
              <CloseIcon className="w-4 h-4" />
            </button>
          )}
        </div>

        {query.trim() && (
          <div className="mt-2 bg-white border border-slate-200/80 rounded-3xl p-2 shadow-lg space-y-1 animate-fade-in">
            {searchResults.length ? (
              searchResults.map((item) => (
                <button
                  key={item.key}
                  onClick={item.onClick}
                  className="w-full px-3.5 py-2.5 rounded-2xl hover:bg-brand-50 text-left flex items-center justify-between gap-2 transition"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[10px] text-slate-500 truncate">{item.sub}</p>
                  </div>
                  <span className="text-[11px] font-bold text-brand-600 shrink-0">Open</span>
                </button>
              ))
            ) : (
              <p className="px-3.5 py-3 text-xs text-slate-500 text-center">No matching batches found.</p>
            )}
          </div>
        )}
      </div>

      {/* Explore Square Cards Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold text-base text-slate-900">Explore</h2>
          <button onClick={() => navigate('batch', { viewMode: 'all' })} className="text-xs font-bold text-brand-600 hover:underline">
            See All
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {exploreCards.map(({ title, sub, route, routeParams, Icon, boxClass, pillClass }) => (
            <button
              key={title}
              onClick={() => navigate(route, routeParams || {})}
              className="aspect-square rounded-3xl bg-white border border-slate-200/80 p-4 flex flex-col justify-between text-left shadow-sm hover:shadow-md hover:border-brand-200 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${boxClass}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <p className="font-extrabold text-sm sm:text-[15px] text-slate-900 leading-tight">{title}</p>
                <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${pillClass}`}>
                  {sub}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Live Now & Scheduled Auto-Synced Strip (New uploads moved to Notices) */}
      {(liveNow.length > 0 || upcomingLive.length > 0) && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base text-slate-900">
              {liveNow.length > 0 ? `Live Right Now (${liveNow.length})` : `Scheduled Live Classes (${upcomingLive.length})`}
            </h2>
            <button onClick={() => navigate('live')} className="text-xs font-bold text-brand-600 hover:underline">
              View All
            </button>
          </div>
          <div className="space-y-2">
            {[...liveNow, ...upcomingLive].slice(0, 4).map((item) => {
              const isPdf = String(item.type || '').toUpperCase() === 'PDF';
              return (
                <button
                  key={item.item_key}
                  onClick={() => {
                    if (!isNativeAppFlag && !isAdmin && item.scope !== 'user') {
                      setNativeGateModalOpen(true);
                      return;
                    }
                    if (isPdf) {
                      setPdfPreview({
                        source: 'live',
                        sessionId: item.session_id,
                        courseId: item.course_id,
                        itemId: item.item_id,
                        title: item.title,
                        folderWise: item.folder_wise
                      });
                    } else {
                      navigate('lesson', {
                        source: 'live',
                        sessionId: item.session_id,
                        courseId: item.course_id,
                        courseTitle: item.course_name || item.institute_name || 'Class',
                        itemId: item.item_id,
                        itemTitle: item.title,
                        folderWise: item.folder_wise,
                        ytFlag: item.yt_flag || 0,
                        playlist: [],
                        attachedPdfs: [],
                        returnRoute: 'home'
                      });
                    }
                  }}
                  className="ed-card ed-card-hover w-full rounded-2xl px-4 py-3 flex items-center justify-between gap-3 text-left"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{item.institute_name}{item.course_name ? ` • ${item.course_name}` : ''}</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${item.is_live_now ? 'bg-brand-600 text-white' : 'bg-emerald-50 text-emerald-700'}`}>
                    {item.is_live_now ? 'LIVE' : (isPdf ? 'NEW PDF' : 'NEW')}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

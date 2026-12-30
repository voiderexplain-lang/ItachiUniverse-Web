import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ChevronRightIcon,
  CloseIcon,
  EnrolledBatchesIcon,
  InstituteBuildingIcon,
  RefreshIcon,
  SearchIcon
} from '../components/CustomIcons';

function countCatalogBatchStats(b) {
  const subjects = Array.isArray(b.subjects) ? b.subjects : [];
  let files = Array.isArray(b.lectures) ? b.lectures.length : 0;
  subjects.forEach((s) => {
    files += Array.isArray(s.lectures) ? s.lectures.length : 0;
    (s.units || []).forEach((u) => {
      files += Array.isArray(u.lectures) ? u.lectures.length : 0;
    });
  });
  return { folders: subjects.length, files };
}

function CatalogBatchCard({ batch, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { folders, files } = useMemo(() => countCatalogBatchStats(batch), [batch]);
  const thumbSrc = batch.thumb_v ? `/thumb/batch/${batch.id}?v=${encodeURIComponent(batch.thumb_v)}` : '';

  return (
    <button
      onClick={() => onOpen(batch)}
      className="ed-card ed-card-hover w-full rounded-[26px] p-2.5 text-left flex flex-col gap-3 active:scale-[0.99] transition"
    >
      {/* 16:9 Course Thumbnail Banner */}
      <div className="w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-[#2B0E17] via-[#7A1629] to-brand-600 relative">
        {thumbSrc && !imgFailed ? (
          <img
            src={thumbSrc}
            alt={batch.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full p-4 flex flex-col items-center justify-center text-center text-white gap-2">
            <img src="/logo.png" alt="" className="w-11 h-11 rounded-xl bg-white/95 p-1 object-contain shadow" />
            <p className="font-bold text-xs line-clamp-2 opacity-90">{batch.name}</p>
          </div>
        )}
      </div>

      {/* Title + Pills + Crimson Arrow Circle (Exact Old App Style) */}
      <div className="px-1.5 pb-1 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2.5">
          <h3 className="font-extrabold text-[15px] sm:text-base text-slate-900 leading-snug line-clamp-2">
            {batch.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {batch.is_new && (
              <span className="px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-extrabold">
                NEW
              </span>
            )}
            {Number(batch.price) > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-extrabold">
                ₹{batch.price}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-brand-50 text-slate-700 text-[11px] font-semibold">
              {folders} {folders === 1 ? 'folder' : 'folders'}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-brand-50 text-slate-700 text-[11px] font-semibold">
              {files} {files === 1 ? 'file' : 'files'}
            </span>
          </div>
        </div>
        <span className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
          <ChevronRightIcon className="w-5 h-5" />
        </span>
      </div>
    </button>
  );
}


function LiveBatchCard({ batch, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const thumbSrc = batch.thumb_v
    ? `/api/live/batch-thumb?session_id=${encodeURIComponent(String(batch.session_id))}&course_id=${encodeURIComponent(String(batch.course_id))}&v=${encodeURIComponent(batch.thumb_v)}`
    : (batch.thumb_url || '');

  return (
    <button
      onClick={() => onOpen(batch)}
      className="ed-card ed-card-hover w-full rounded-[26px] p-2.5 text-left flex flex-col gap-3 active:scale-[0.99] transition"
    >
      <div className="w-full aspect-video rounded-2xl overflow-hidden bg-gradient-to-br from-slate-900 via-[#5B1324] to-brand-600 relative">
        {thumbSrc && !imgFailed ? (
          <img
            src={thumbSrc}
            alt={batch.name}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full p-4 flex flex-col justify-between text-white">
            <span className="self-start px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold truncate max-w-full">
              {batch.institute_name}
            </span>
            <div className="flex items-center gap-2">
              <InstituteBuildingIcon className="w-6 h-6 text-rose-200" />
              <span className="text-xs font-semibold text-white/80">Live Synced Batch</span>
            </div>
          </div>
        )}
      </div>

      <div className="px-1.5 pb-1 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-2">
          <h3 className="font-extrabold text-[15px] sm:text-base text-slate-900 leading-snug line-clamp-2">
            {batch.name}
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {batch.is_new && (
              <span className="px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-extrabold">
                NEW
              </span>
            )}
            {Number(batch.price) > 0 && (
              <span className="px-2.5 py-1 rounded-full bg-brand-100 text-brand-700 text-[11px] font-extrabold">
                ₹{batch.price}
              </span>
            )}
            <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-700 text-[11px] font-bold truncate max-w-[180px]">
              {batch.institute_name}
            </span>
          </div>
        </div>
        <span className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0 shadow-sm">
          <ChevronRightIcon className="w-5 h-5" />
        </span>
      </div>
    </button>
  );
}

export default function BatchPage() {
  const {
    catalogBatches,
    adminLiveBatches,
    personalLiveBatches,
    coursesLoading,
    coursesError,
    fetchCourses,
    openCatalogBatch,
    openLiveBatch,
    navigate
  } = useApp();

  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  const courseCatalog = useMemo(
    () => catalogBatches
      .filter((b) => (!b.category || b.category === 'courses') && !String(b.name || '').startsWith('__direct__'))
      .filter((b) => !q || String(b.name || '').toLowerCase().includes(q)),
    [catalogBatches, q]
  );

  const filteredAdminLive = useMemo(
    () => adminLiveBatches.filter((b) => (!b.parent_batch_id || Number(b.parent_batch_id) <= 0) && (!q || `${b.name} ${b.institute_name}`.toLowerCase().includes(q))),
    [adminLiveBatches, q]
  );

  const filteredPersonal = useMemo(
    () => personalLiveBatches.filter((b) => !q || `${b.name} ${b.institute_name}`.toLowerCase().includes(q)),
    [personalLiveBatches, q]
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Courses</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {courseCatalog.length + filteredAdminLive.length} batches
            {filteredPersonal.length > 0 ? ` • ${filteredPersonal.length} private` : ''}
          </p>
        </div>
        <button
          onClick={() => fetchCourses(true)}
          disabled={coursesLoading}
          className="px-3.5 py-2 rounded-full bg-white border border-[#EDE8E8] hover:border-brand-300 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-sm transition shrink-0"
        >
          <RefreshIcon className={`w-3.5 h-3.5 ${coursesLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Search in Courses */}
      <div className="bg-white border border-[#DCD4D4] rounded-full px-4 py-2.5 flex items-center gap-3 focus-within:border-brand-600 transition">
        <SearchIcon className="w-4 h-4 text-slate-500 shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search in Courses"
          className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
        />
        {query && (
          <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-700">
            <CloseIcon className="w-4 h-4" />
          </button>
        )}
      </div>

      {coursesError && (
        <div className="ed-card rounded-3xl p-4 text-xs font-semibold text-brand-600">
          {coursesError}
        </div>
      )}

      {/* Portal Catalog Courses + Admin Live Batches */}
      <section className="space-y-4">
        {coursesLoading && !courseCatalog.length && !filteredAdminLive.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-64 rounded-3xl skeleton" />)}
          </div>
        ) : (courseCatalog.length > 0 || filteredAdminLive.length > 0) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courseCatalog.map((b) => (
              <CatalogBatchCard key={`cat-${b.id}`} batch={b} onOpen={openCatalogBatch} />
            ))}

            {filteredAdminLive.map((b) => (
              <LiveBatchCard key={`adm-${b.session_id}-${b.course_id}`} batch={b} onOpen={openLiveBatch} />
            ))}
          </div>
        ) : (
          <div className="ed-card rounded-3xl p-8 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center">
              <EnrolledBatchesIcon className="w-6 h-6" />
            </div>
            <p className="font-bold text-sm text-slate-900">No batches found</p>
            <p className="text-xs text-slate-500">Connect your institute from the Institutes tab or try another search.</p>
            <button onClick={() => navigate('app')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">
              Open Institutes
            </button>
          </div>
        )}
      </section>

      {/* Personal Institute Batches (Private) */}
      {filteredPersonal.length > 0 && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-500">
              My Institute Batches (Private)
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-600 text-[10px] font-bold">
              Only visible to you
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPersonal.map((b) => (
              <button
                key={`usr-${b.session_id}-${b.course_id}`}
                onClick={() => openLiveBatch(b)}
                className="ed-card ed-card-hover w-full rounded-[26px] p-4 flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0 space-y-1.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-700 text-[10px] font-bold">
                    {b.institute_name}
                  </span>
                  <h3 className="font-extrabold text-sm text-slate-900 line-clamp-2">{b.name}</h3>
                </div>
                <span className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center shrink-0">
                  <ChevronRightIcon className="w-4 h-4" />
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

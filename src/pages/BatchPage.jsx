import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ChevronRightIcon,
  CloseIcon,
  DownloadIcon,
  EnrolledBatchesIcon,
  InstituteBuildingIcon,
  RefreshIcon,
  SearchIcon
} from '../components/CustomIcons';

function countCatalogBatchStats(b, adminLiveBatches = []) {
  const subjects = Array.isArray(b.subjects) ? b.subjects : [];
  let files = Array.isArray(b.lectures) ? b.lectures.length : 0;
  subjects.forEach((s) => {
    files += Array.isArray(s.lectures) ? s.lectures.length : 0;
    (s.units || []).forEach((u) => {
      files += Array.isArray(u.lectures) ? u.lectures.length : 0;
    });
  });
  const bid = Number(b.id);
  const linked = (adminLiveBatches || []).filter(
    (lb) =>
      (Array.isArray(lb.parent_batch_ids) && lb.parent_batch_ids.map(Number).includes(bid)) ||
      Number(lb.parent_batch_id) === bid
  );
  const linkedFiles = linked.reduce((acc, lb) => acc + Math.max(0, Number(lb.extracted_count || 0)), 0);
  return { folders: subjects.length + linked.length, files: files + linkedFiles };
}

function CatalogBatchCard({ batch, adminLiveBatches, unlocked, defaultThumbUrl, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { folders, files } = useMemo(
    () => countCatalogBatchStats(batch, adminLiveBatches),
    [batch, adminLiveBatches]
  );
  const thumbSrc = batch.thumb_v ? `/thumb/batch/${batch.id}?v=${encodeURIComponent(batch.thumb_v)}` : (defaultThumbUrl || '');

  return (
    <div
      onClick={() => onOpen(batch)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(batch); } }}
      className="ed-card ed-card-hover w-full rounded-[26px] p-3.5 text-left flex flex-col gap-3 cursor-pointer"
    >
      {/* Top Title + New / Status Pill */}
      <div className="flex items-start justify-between gap-2.5 px-0.5">
        <h3 className="font-extrabold text-[15.5px] sm:text-base text-slate-900 leading-snug line-clamp-2 flex-1">
          {batch.name}
        </h3>
        {batch.is_new ? (
          <span className="bevel-inset px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-brand-600 shrink-0">
            New
          </span>
        ) : (
          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
            unlocked ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70' : 'bevel-inset text-slate-600'
          }`}>
            {unlocked ? 'Enrolled' : 'Locked'}
          </span>
        )}
      </div>

      {/* 16:9 Thumbnail with Bottom-Left Pill */}
      <div className="w-full aspect-video rounded-[20px] overflow-hidden bg-gradient-to-br from-[#2B0E17] via-[#7A1629] to-brand-600 relative shadow-inner">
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
        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-brand-600/95 text-white text-[10px] font-extrabold shadow-sm">
          {unlocked ? 'Unlocked' : (Number(batch.price) > 0 ? `₹${batch.price}` : 'Course')}
        </span>
      </div>

      {/* Metadata Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="bevel-inset px-2.5 py-1 rounded-full text-slate-700 text-[11px] font-bold">
            {folders} {folders === 1 ? 'Subject' : 'Subjects'}
          </span>
          <span className="bevel-inset px-2.5 py-1 rounded-full text-slate-700 text-[11px] font-bold">
            {files} {files === 1 ? 'File' : 'Files'}
          </span>
        </div>
        {Number(batch.price) > 0 ? (
          <span className="text-sm font-extrabold text-brand-600">₹{batch.price}</span>
        ) : (
          <span className="text-xs font-extrabold text-emerald-600">FREE</span>
        )}
      </div>

      {/* Dual Bevel Action Row */}
      <div className="grid grid-cols-2 gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(batch); }}
          className="bevel-btn py-2.5 px-3 rounded-2xl text-xs font-extrabold text-slate-800 inline-flex items-center justify-center gap-1.5"
        >
          <span>Study</span>
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(batch); }}
          className="bevel-red-btn py-2.5 px-3 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
        >
          <span>{unlocked ? 'Open Batch' : 'Explore Now'}</span>
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

function LiveBatchCard({ batch, defaultThumbUrl, onOpen }) {
  const [imgFailed, setImgFailed] = useState(false);
  const thumbSrc = batch.thumb_v
    ? `/api/live/batch-thumb?session_id=${encodeURIComponent(String(batch.session_id))}&course_id=${encodeURIComponent(String(batch.course_id))}&v=${encodeURIComponent(batch.thumb_v)}`
    : (batch.thumb_url || defaultThumbUrl || '');

  return (
    <div
      onClick={() => onOpen(batch)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(batch); } }}
      className="ed-card ed-card-hover w-full rounded-[26px] p-3.5 text-left flex flex-col gap-3 cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2.5 px-0.5">
        <h3 className="font-extrabold text-[15.5px] sm:text-base text-slate-900 leading-snug line-clamp-2 flex-1">
          {batch.name}
        </h3>
        {batch.is_new && (
          <span className="bevel-inset px-2.5 py-0.5 rounded-full text-[11px] font-extrabold text-brand-600 shrink-0">
            New
          </span>
        )}
      </div>

      <div className="w-full aspect-video rounded-[20px] overflow-hidden bg-gradient-to-br from-slate-900 via-[#5B1324] to-brand-600 relative shadow-inner">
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
              <span className="text-xs font-semibold text-white/85">Live Synced Batch</span>
            </div>
          </div>
        )}
        <span className="absolute bottom-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-brand-600/95 text-white text-[10px] font-extrabold shadow-sm truncate max-w-[160px]">
          {batch.institute_name}
        </span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {Number(batch.extracted_count) > 0 && (
            <span className="bevel-inset px-2.5 py-1 rounded-full text-slate-700 text-[11px] font-bold">
              {batch.extracted_count} Videos
            </span>
          )}
          <span className="bevel-inset px-2.5 py-1 rounded-full text-brand-700 text-[11px] font-bold truncate max-w-[170px]">
            {batch.institute_name}
          </span>
        </div>
        {Number(batch.price) > 0 && (
          <span className="text-sm font-extrabold text-brand-600">₹{batch.price}</span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2.5 pt-0.5">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(batch); }}
          className="bevel-btn py-2.5 px-3 rounded-2xl text-xs font-extrabold text-slate-800 inline-flex items-center justify-center gap-1.5"
        >
          <span>Study</span>
        </button>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(batch); }}
          className="bevel-red-btn py-2.5 px-3 rounded-2xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
        >
          <span>Open Batch</span>
          <ChevronRightIcon className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function BatchPage() {
  const {
    params,
    catalogBatches,
    adminLiveBatches,
    personalLiveBatches,
    isAdmin,
    isPremium,
    allBatchesAllowed,
    hasBatchAccess,
    coursesLoading,
    coursesError,
    fetchCourses,
    openCatalogBatch,
    openLiveBatch,
    defaultThumbUrl,
    openAuthGate,
    userExtractStates: extractStates,
    startPersonalTxtExtract: handleExtractPersonalBatch,
    downloadPersonalTxt: handleDownloadPersonalTxt,
    navigate
  } = useApp();

  const [viewMode, setViewMode] = useState(['all', 'enrolled', 'personal'].includes(params?.viewMode) ? params.viewMode : 'enrolled');
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();

  useEffect(() => {
    if (['all', 'enrolled', 'personal'].includes(params?.viewMode)) {
      setViewMode(params.viewMode);
    }
  }, [params?.viewMode]);

  const allCourseCatalog = useMemo(
    () => catalogBatches
      .filter((b) => (!b.category || b.category === 'courses') && !String(b.name || '').startsWith('__direct__'))
      .filter((b) => !q || String(b.name || '').toLowerCase().includes(q)),
    [catalogBatches, q]
  );

  const visibleCatalog = useMemo(
    () => (viewMode === 'enrolled' ? allCourseCatalog.filter((b) => hasBatchAccess(b.id)) : allCourseCatalog),
    [allCourseCatalog, viewMode, hasBatchAccess]
  );

  const filteredAdminLive = useMemo(() => {
    const topLevel = adminLiveBatches.filter(
      (b) => (!(Array.isArray(b.parent_batch_ids) && b.parent_batch_ids.length > 0) && (!b.parent_batch_id || Number(b.parent_batch_id) <= 0)) && (!q || `${b.name} ${b.institute_name}`.toLowerCase().includes(q))
    );
    if (viewMode === 'enrolled' && !isAdmin && !(isPremium && allBatchesAllowed)) {
      return [];
    }
    return topLevel;
  }, [adminLiveBatches, q, viewMode, isAdmin, isPremium, allBatchesAllowed]);

  const filteredPersonal = useMemo(
    () => personalLiveBatches.filter((b) => !q || `${b.name} ${b.institute_name}`.toLowerCase().includes(q)),
    [personalLiveBatches, q]
  );

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {viewMode === 'personal' ? 'My Institute Batches' : (viewMode === 'enrolled' ? 'Enrolled Batches' : 'Paid Courses')}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {viewMode === 'personal'
              ? `${filteredPersonal.length} personal institute ${filteredPersonal.length === 1 ? 'batch' : 'batches'}`
              : `${visibleCatalog.length + filteredAdminLive.length} ${viewMode === 'enrolled' ? 'assigned' : 'total'} batches${filteredPersonal.length > 0 ? ` • ${filteredPersonal.length} private` : ''}`}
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

      {/* Enrolled vs All Courses Switcher */}
      {viewMode !== 'personal' && (
      <div className="grid grid-cols-2 gap-1.5 bevel-inset p-1.5 rounded-full text-xs font-bold">
        <button
          type="button"
          onClick={() => setViewMode('enrolled')}
          className={`py-2 rounded-full transition ${viewMode === 'enrolled' ? 'bevel-red-btn text-white' : 'text-slate-600'}`}
        >
          Enrolled Batches
        </button>
        <button
          type="button"
          onClick={() => setViewMode('all')}
          className={`py-2 rounded-full transition ${viewMode === 'all' ? 'bevel-red-btn text-white' : 'text-slate-600'}`}
        >
          All Courses
        </button>
      </div>
      )}

      {/* Search */}
      <div className="bevel-inset rounded-full px-4 py-2.5 flex items-center gap-3 focus-within:ring-2 focus-within:ring-brand-200 transition">
        <SearchIcon className="w-4 h-4 text-slate-500 shrink-0" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={viewMode === 'enrolled' ? 'Search your enrolled batches' : 'Search in Courses'}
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

      {/* Main Grid (Hidden in Personal Institute Batches View) */}
      {viewMode !== 'personal' && (
      <section className="space-y-4">
        {coursesLoading && !visibleCatalog.length && !filteredAdminLive.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-64 rounded-3xl skeleton" />)}
          </div>
        ) : (visibleCatalog.length > 0 || filteredAdminLive.length > 0) ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleCatalog.map((b) => (
              <CatalogBatchCard
                key={`cat-${b.id}`}
                batch={b}
                adminLiveBatches={adminLiveBatches}
                unlocked={hasBatchAccess(b.id)}
                defaultThumbUrl={defaultThumbUrl}
                onOpen={openCatalogBatch}
              />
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
            <p className="font-bold text-sm text-slate-900">
              {viewMode === 'enrolled' ? 'No enrolled batches yet' : 'No batches found'}
            </p>
            <p className="text-xs text-slate-500">
              {viewMode === 'enrolled'
                ? 'Only batches assigned to your premium key appear here. Browse All Courses or activate your key.'
                : 'Connect your institute from the Institutes tab or try another search.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {viewMode === 'enrolled' && (
                <button onClick={() => setViewMode('all')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">
                  Browse All Courses
                </button>
              )}
              {!isPremium && !isAdmin && (
                <button onClick={() => openAuthGate('key')} className="px-4 py-2 rounded-full bg-brand-50 text-brand-700 text-xs font-bold">
                  Enter Premium Key
                </button>
              )}
              {viewMode !== 'enrolled' && (
                <button onClick={() => navigate('app')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">
                  Open Institutes
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      )}

      {/* Personal Institute Batches (Private + Extract .txt) */}
      {(viewMode === 'personal' || filteredPersonal.length > 0) && (
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-500">
              My Institute Batches (Private)
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-brand-50 text-brand-600 text-[10px] font-bold">
              Only visible to you
            </span>
          </div>
          {filteredPersonal.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredPersonal.map((b) => {
              const ek = `${b.session_id}:${b.course_id}`;
              const ex = extractStates[ek];
              return (
                <div
                  key={`usr-${ek}`}
                  className="ed-card ed-card-hover w-full rounded-[26px] p-4 space-y-3"
                >
                  <button
                    type="button"
                    onClick={() => openLiveBatch(b)}
                    className="w-full flex items-center justify-between gap-3 text-left"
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

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => openLiveBatch(b)}
                      className="flex-1 py-2 rounded-full bg-brand-50 text-brand-700 text-xs font-bold"
                    >
                      Open Batch
                    </button>
                    {ex?.status === 'done' ? (
                      <button
                        type="button"
                        onClick={() => handleDownloadPersonalTxt(ex.jobId, ex.filename)}
                        className="flex-1 py-2 rounded-full bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <DownloadIcon className="w-3.5 h-3.5" /> Download .txt
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={ex?.status === 'running'}
                        onClick={() => handleExtractPersonalBatch(b)}
                        className="flex-1 py-2 rounded-full bg-white border border-[#E6DDDD] text-slate-700 text-xs font-bold disabled:opacity-60"
                      >
                        {ex?.status === 'running' ? `Extracting ${ex.percent || 0}%` : 'Extract .txt'}
                      </button>
                    )}
                  </div>

                  {ex?.status === 'running' && (
                    <div className="rounded-2xl bg-[#FAF7F7] border border-[#EDE8E8] p-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span className="text-brand-600">
                          {ex.phase === 'extracting_links' ? 'Extracting Video & PDF URLs' : 'Scanning Folders'}
                        </span>
                        <span className="text-slate-900">{ex.percent || 0}%</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-brand-100 overflow-hidden">
                        <div className="h-full rounded-full bg-brand-600 transition-all duration-300" style={{ width: `${Math.min(100, Math.max(2, ex.percent || 2))}%` }} />
                      </div>
                      <p className="text-[11px] text-slate-600 truncate">
                        {ex.phase === 'extracting_links'
                          ? `${ex.itemsDone || 0}/${ex.itemsTotal || 0} • ${ex.currentItem || ex.currentFolder || ''}`
                          : `Folder: ${ex.currentFolder || 'Root'} (${ex.foldersScanned || 0} scanned)`}
                      </p>
                      <p className="text-[10px] font-extrabold text-emerald-700">
                        Videos: {ex.videoCount || 0} • PDFs: {ex.pdfCount || 0}
                      </p>
                    </div>
                  )}

                  {ex?.status === 'done' && (
                    <p className="text-[11px] font-bold text-emerald-700 px-1">
                      Extraction Complete • {ex.videoCount || 0} videos + {ex.pdfCount || 0} PDFs ({ex.totalLinks || 0} links)
                    </p>
                  )}
                </div>
              );
            })}
          </div>
          ) : (
            <div className="ed-card rounded-3xl p-8 text-center space-y-3">
              <p className="font-bold text-sm text-slate-900">No personal institute batches yet</p>
              <p className="text-xs text-slate-500">Connect your personal institute in the Institutes tab to see your batches here.</p>
              <button onClick={() => navigate('app')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">
                Open Institutes
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

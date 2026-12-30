import React from 'react';
import { useApp } from '../context/AppContext';
import { EnrolledBatchesIcon, InstituteBuildingIcon, RefreshIcon } from '../components/CustomIcons';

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

  const courseCatalog = catalogBatches.filter((b) => !b.category || b.category === 'courses');

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Enrolled Batches</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {courseCatalog.length + adminLiveBatches.length} portal batches
            {personalLiveBatches.length > 0 ? ` • ${personalLiveBatches.length} private` : ''}
          </p>
        </div>
        <button
          onClick={() => fetchCourses(true)}
          disabled={coursesLoading}
          className="px-3.5 py-2 rounded-full bg-white border border-[#EDE8E8] hover:border-brand-300 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-sm transition"
        >
          <RefreshIcon className={`w-3.5 h-3.5 ${coursesLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {coursesError && (
        <div className="ed-card rounded-3xl p-4 text-xs font-semibold text-brand-600">
          {coursesError}
        </div>
      )}

      {/* Global Batches (Catalog + Admin Live Batches) */}
      <section className="space-y-3">
        <h2 className="font-extrabold text-sm uppercase tracking-wider text-slate-500">All Batches</h2>
        {coursesLoading && !courseCatalog.length && !adminLiveBatches.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((n) => <div key={n} className="h-44 rounded-3xl skeleton" />)}
          </div>
        ) : (courseCatalog.length > 0 || adminLiveBatches.length > 0) ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {courseCatalog.map((b) => (
              <button
                key={`cat-${b.id}`}
                onClick={() => openCatalogBatch(b)}
                className="ed-card ed-card-hover rounded-3xl overflow-hidden text-left flex flex-col"
              >
                <div className="h-28 bg-gradient-to-br from-brand-600 to-[#7F1D2D] p-4 flex flex-col justify-between text-white">
                  <span className="self-start px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">
                    Portal Batch
                  </span>
                  <EnrolledBatchesIcon className="w-6 h-6 text-white/80" />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <p className="font-extrabold text-sm text-slate-900 line-clamp-2">{b.name}</p>
                  <span className="text-xs font-bold text-brand-600">Open Batch</span>
                </div>
              </button>
            ))}

            {adminLiveBatches.map((b) => (
              <button
                key={`adm-${b.session_id}-${b.course_id}`}
                onClick={() => openLiveBatch(b)}
                className="ed-card ed-card-hover rounded-3xl overflow-hidden text-left flex flex-col"
              >
                <div className="h-28 bg-gradient-to-br from-slate-900 to-brand-700 p-4 flex flex-col justify-between text-white">
                  <span className="self-start px-2.5 py-0.5 rounded-full bg-white/15 text-[10px] font-bold truncate max-w-full">
                    {b.institute_name}
                  </span>
                  <InstituteBuildingIcon className="w-6 h-6 text-rose-200" />
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <p className="font-extrabold text-sm text-slate-900 line-clamp-2">{b.name}</p>
                  <span className="text-xs font-bold text-brand-600">Open Live Batch</span>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="ed-card rounded-3xl p-8 text-center space-y-2.5">
            <p className="font-bold text-sm text-slate-900">No batches available yet</p>
            <p className="text-xs text-slate-500">Connect your coaching institute from the Institutes tab.</p>
            <button onClick={() => navigate('app')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">
              Open Institutes
            </button>
          </div>
        )}
      </section>

      {/* Personal Private Institute Batches (Visible ONLY to this user) */}
      {personalLiveBatches.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-sm uppercase tracking-wider text-brand-600">
              My Institute Batches (Private)
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
              Only visible to you
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {personalLiveBatches.map((b) => (
              <button
                key={`usr-${b.session_id}-${b.course_id}`}
                onClick={() => openLiveBatch(b)}
                className="ed-card ed-card-hover rounded-3xl overflow-hidden text-left flex flex-col border-brand-200"
              >
                <div className="h-24 bg-gradient-to-br from-brand-500 to-brand-700 p-4 flex flex-col justify-between text-white">
                  <span className="self-start px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold truncate max-w-full">
                    {b.institute_name}
                  </span>
                  <span className="text-[10px] font-semibold text-rose-100">Personal Connection</span>
                </div>
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <p className="font-extrabold text-sm text-slate-900 line-clamp-2">{b.name}</p>
                  <span className="text-xs font-bold text-brand-600">Open Batch</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import React from 'react';
import { useApp } from '../context/AppContext';
import { BackArrowIcon, StudyMaterialIcon, SyllabusIcon } from '../components/CustomIcons';

export default function PdfListPage({ mode = 'notes' }) {
  const { catalogBatches, navigate, openCatalogBatch } = useApp();
  const isSyllabus = mode === 'syllabus';
  const targetCat = isSyllabus ? 'syllabus' : 'notes';
  const items = catalogBatches.filter((b) => String(b.category || '').toLowerCase() === targetCat);
  const Icon = isSyllabus ? SyllabusIcon : StudyMaterialIcon;

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate('home')} className="w-10 h-10 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm">
          <BackArrowIcon className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">{isSyllabus ? 'Syllabus' : 'Study Material'}</h1>
          <p className="text-xs text-slate-500">{isSyllabus ? 'Branch & semester syllabus PDFs' : 'Notes, handouts & revision PDFs'}</p>
        </div>
      </div>

      {items.length > 0 ? (
        <div className="space-y-3">
          {items.map((b) => (
            <button key={b.id} onClick={() => openCatalogBatch(b)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm text-slate-900 truncate">{b.name}</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-bold shrink-0">Open</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="ed-card rounded-3xl p-8 text-center space-y-2.5">
          <p className="font-bold text-sm text-slate-900">No {isSyllabus ? 'syllabus' : 'study material'} folders yet</p>
          <p className="text-xs text-slate-500">Check inside your Enrolled Batches for attached lecture PDFs.</p>
          <button onClick={() => navigate('batch')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">Open Batches</button>
        </div>
      )}
    </div>
  );
}

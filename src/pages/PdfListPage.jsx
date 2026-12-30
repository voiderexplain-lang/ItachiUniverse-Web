import React from 'react';
import { useApp } from '../context/AppContext';
import { BackArrowIcon, PdfDocIcon, StudyMaterialIcon, SyllabusIcon } from '../components/CustomIcons';

export default function PdfListPage({ mode = 'notes' }) {
  const { catalogBatches, navigate, openCatalogBatch, setPdfPreview, isPremium, isAdmin, isNativeAppFlag, setNativeGateModalOpen, setPremiumModalOpen } = useApp();
  const isSyllabus = mode === 'syllabus';
  const targetCat = isSyllabus ? 'syllabus' : 'notes';

  const directPdfs = [];
  const folders = [];
  catalogBatches.forEach((b) => {
    const cat = String(b.category || '').toLowerCase();
    const matches = isSyllabus ? cat === 'syllabus' : (cat === 'notes' || cat === 'study_material');
    if (!matches) return;
    if (String(b.name || '').startsWith('__direct__')) {
      (b.lectures || []).forEach((l) => directPdfs.push(l));
    } else {
      folders.push(b);
    }
  });

  const Icon = isSyllabus ? SyllabusIcon : StudyMaterialIcon;

  const openDirect = (lec) => {
    if (!isNativeAppFlag && !isAdmin) {
      setNativeGateModalOpen(true);
      return;
    }
    if (!lec.free && !isPremium && !isAdmin) {
      setPremiumModalOpen(true);
      return;
    }
    if (lec.has_pdf) {
      setPdfPreview({ source: 'catalog', lectureId: String(lec.id), title: lec.title });
    } else if (lec.has_video) {
      navigate('lesson', { source: 'catalog', courseId: targetCat, courseTitle: isSyllabus ? 'Syllabus' : 'Study Material', itemId: String(lec.id), itemTitle: lec.title, playlist: [], attachedPdfs: [], returnRoute: mode });
    }
  };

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

      {directPdfs.length > 0 && (
        <div className="space-y-2.5">
          {directPdfs.map((l) => (
            <button key={l.id} onClick={() => openDirect(l)} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
                  <PdfDocIcon className="w-5 h-5" />
                </div>
                <span className="font-bold text-sm text-slate-900 truncate">{l.title}</span>
              </div>
              <span className="px-3 py-1 rounded-full bg-brand-50 text-brand-600 text-xs font-bold shrink-0">Open</span>
            </button>
          ))}
        </div>
      )}

      {folders.length > 0 && (
        <div className="space-y-3">
          {folders.map((b) => (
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
      )}

      {!directPdfs.length && !folders.length && (
        <div className="ed-card rounded-3xl p-8 text-center space-y-2.5">
          <p className="font-bold text-sm text-slate-900">No {isSyllabus ? 'syllabus' : 'study material'} files yet</p>
          <p className="text-xs text-slate-500">Check inside your Courses for attached lecture PDFs.</p>
          <button onClick={() => navigate('batch')} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">Open Courses</button>
        </div>
      )}
    </div>
  );
}

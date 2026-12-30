import React from 'react';
import { useApp } from '../context/AppContext';
import { buildPdfUrl } from '../api/client';
import { cleanPdfFilename } from '../utils/formatters';
import { nativeDownload, nativeOpenExternal } from '../utils/nativeBridge';
import { CloseIcon, DownloadIcon, ExternalLinkIcon } from './CustomIcons';

export default function PdfModal() {
  const { pdfPreview, setPdfPreview, recordDownload, notify } = useApp();
  if (!pdfPreview) return null;

  const pdfUrl = pdfPreview.url || buildPdfUrl(pdfPreview);
  const filename = cleanPdfFilename(pdfPreview.title);

  const handleDownload = () => {
    recordDownload(filename);
    nativeDownload(pdfUrl, filename);
    notify(`Downloading ${filename}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
      onClick={() => setPdfPreview(null)}
    >
      <div
        className="w-full max-w-5xl h-[92vh] bg-white border border-slate-200 rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 sm:px-5 py-3 bg-white border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-brand-600">PDF Reader</p>
            <h3 className="font-bold text-sm text-slate-900 truncate">{filename}</h3>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => nativeOpenExternal(pdfUrl)}
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <ExternalLinkIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Open</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              <span>Download PDF</span>
            </button>
            <button
              onClick={() => setPdfPreview(null)}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              aria-label="Close PDF"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 bg-slate-100">
          <iframe src={pdfUrl} title={filename} className="w-full h-full border-0" />
        </div>
      </div>
    </div>
  );
}

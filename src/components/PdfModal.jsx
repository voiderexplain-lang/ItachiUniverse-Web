import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { buildPdfUrl, getAdminToken, getStudentToken } from '../api/client';
import { cleanPdfFilename } from '../utils/formatters';
import { getDeviceId, isNativeApp, nativeDownload, nativeOpenExternal } from '../utils/nativeBridge';
import {
  ChevronDownIcon,
  CloseIcon,
  DownloadIcon,
  RefreshIcon
} from './CustomIcons';

const PDFJS_VERSION = '3.11.174';
const PDFJS_SOURCES = [
  {
    lib: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.min.js`,
    worker: `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${PDFJS_VERSION}/pdf.worker.min.js`
  },
  {
    lib: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.min.js`,
    worker: `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build/pdf.worker.min.js`
  }
];

let pdfJsPromise = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[data-pdfjs-src="${src}"]`);
    if (existing) {
      if (window.pdfjsLib) return resolve(window.pdfjsLib);
      existing.addEventListener('load', () => resolve(window.pdfjsLib));
      existing.addEventListener('error', reject);
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.dataset.pdfjsSrc = src;
    s.onload = () => (window.pdfjsLib ? resolve(window.pdfjsLib) : reject(new Error('pdfjsLib missing')));
    s.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(s);
  });
}

function getPdfJs() {
  if (typeof window !== 'undefined' && window.pdfjsLib) {
    return Promise.resolve(window.pdfjsLib);
  }
  if (!pdfJsPromise) {
    pdfJsPromise = (async () => {
      for (const pair of PDFJS_SOURCES) {
        try {
          const lib = await loadScriptOnce(pair.lib);
          if (lib && lib.GlobalWorkerOptions) {
            lib.GlobalWorkerOptions.workerSrc = pair.worker;
            return lib;
          }
        } catch {}
      }
      pdfJsPromise = null;
      throw new Error('Could not initialize PDF engine');
    })();
  }
  return pdfJsPromise;
}

function PdfPageCanvas({ pdfDoc, pageNumber, baseWidth, zoom, scrollRootRef, onVisible }) {
  const holderRef = useRef(null);
  const canvasRef = useRef(null);
  const renderTaskRef = useRef(null);
  const [inView, setInView] = useState(pageNumber <= 3);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    const el = holderRef.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            if (entry.intersectionRatio >= 0.45 && typeof onVisible === 'function') {
              onVisible(pageNumber);
            }
          }
        });
      },
      {
        root: scrollRootRef?.current || null,
        rootMargin: '450px 0px',
        threshold: [0.05, 0.45]
      }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [pageNumber, scrollRootRef, onVisible]);

  useEffect(() => {
    if (!inView || !pdfDoc || !canvasRef.current) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const unscaled = page.getViewport({ scale: 1 });
        const targetCssWidth = Math.max(240, (baseWidth || 340) * zoom);
        const cssScale = targetCssWidth / unscaled.width;
        const cssViewport = page.getViewport({ scale: cssScale });

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { alpha: false });

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(cssViewport.width)}px`;
        canvas.style.height = `${Math.floor(cssViewport.height)}px`;

        if (renderTaskRef.current) {
          try { renderTaskRef.current.cancel(); } catch {}
        }
        const task = page.render({ canvasContext: ctx, viewport: renderViewport });
        renderTaskRef.current = task;
        await task.promise;
        if (!cancelled) setRendered(true);
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          setRendered(true);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (renderTaskRef.current) {
        try { renderTaskRef.current.cancel(); } catch {}
      }
    };
  }, [inView, pdfDoc, pageNumber, baseWidth, zoom]);

  const estHeight = Math.round(Math.max(240, (baseWidth || 340) * zoom) * 1.414);

  return (
    <div
      ref={holderRef}
      data-page={pageNumber}
      className="relative bg-white rounded-xl shadow-md border border-slate-200/80 overflow-hidden mx-auto"
      style={{ minHeight: rendered ? undefined : `${estHeight}px`, width: 'fit-content' }}
    >
      <canvas ref={canvasRef} className="block bg-white" />
      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-slate-900/65 text-white text-[10px] font-bold pointer-events-none">
        {pageNumber}
      </span>
    </div>
  );
}

export default function PdfModal() {
  const { pdfPreview, setPdfPreview, recordDownload, notify } = useApp();

  const scrollRef = useRef(null);
  const pdfDocRef = useRef(null);
  const pdfBytesRef = useRef(null);

  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [pinchScale, setPinchScale] = useState(1);
  const pinchStartDistRef = useRef(0);
  const pinchBaseZoomRef = useRef(1);
  const lastTapRef = useRef(0);
  const [containerWidth, setContainerWidth] = useState(360);
  const [loading, setLoading] = useState(true);
  const [loadedBytes, setLoadedBytes] = useState(0);
  const [error, setError] = useState('');
  const [fallbackUrl, setFallbackUrl] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const pdfUrl = pdfPreview ? (pdfPreview.url || buildPdfUrl(pdfPreview)) : '';
  const filename = pdfPreview ? cleanPdfFilename(pdfPreview.title) : 'document.pdf';

  // Measure scroll container width for crisp Fit-Width scaling
  useEffect(() => {
    if (!pdfPreview) return undefined;
    const updateWidth = () => {
      const el = scrollRef.current;
      if (el) {
        const w = el.clientWidth - (window.innerWidth < 640 ? 20 : 48);
        setContainerWidth(Math.min(860, Math.max(260, w)));
      }
    };
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, [pdfPreview]);

  // Fetch PDF bytes & initialize PDF.js document
  useEffect(() => {
    if (!pdfPreview || !pdfUrl) return undefined;
    const controller = new AbortController();
    let active = true;

    setLoading(true);
    setError('');
    setFallbackUrl('');
    setLoadedBytes(0);
    setNumPages(0);
    setCurrentPage(1);
    setZoom(1);
    pdfBytesRef.current = null;

    if (pdfDocRef.current) {
      try { pdfDocRef.current.destroy(); } catch {}
      pdfDocRef.current = null;
    }
    setPdfDoc(null);

    (async () => {
      try {
        const tok = getStudentToken() || getAdminToken();
        const dev = getDeviceId();
        const headers = {
          ...(tok ? { Authorization: `Bearer ${tok}` } : {}),
          ...(dev ? { 'X-Device-Id': dev } : {})
        };

        const res = await fetch(pdfUrl, {
          credentials: 'same-origin',
          headers,
          signal: controller.signal
        });

        if (!res.ok) {
          let errMsg = `Could not load PDF (${res.status})`;
          try {
            const txt = await res.text();
            const parsed = JSON.parse(txt);
            if (parsed?.detail || parsed?.message) errMsg = parsed.detail || parsed.message;
          } catch {}
          throw new Error(errMsg);
        }

        let bytes;
        if (res.body && typeof res.body.getReader === 'function') {
          const reader = res.body.getReader();
          const chunks = [];
          let total = 0;
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
              chunks.push(value);
              total += value.byteLength;
              if (active) setLoadedBytes(total);
            }
          }
          bytes = new Uint8Array(total);
          let offset = 0;
          for (const c of chunks) {
            bytes.set(c, offset);
            offset += c.byteLength;
          }
        } else {
          const ab = await res.arrayBuffer();
          bytes = new Uint8Array(ab);
          if (active) setLoadedBytes(bytes.byteLength);
        }

        if (!active) return;
        if (!bytes || bytes.byteLength < 8) {
          throw new Error('PDF file is empty.');
        }

        // Verify %PDF header within first 1024 bytes
        const headStr = new TextDecoder('latin1').decode(bytes.subarray(0, Math.min(1024, bytes.byteLength)));
        const pdfSigIdx = headStr.indexOf('%PDF');
        if (pdfSigIdx === -1) {
          throw new Error('Server did not return a valid PDF document.');
        }
        const cleanBytes = pdfSigIdx > 0 ? bytes.subarray(pdfSigIdx) : bytes;
        pdfBytesRef.current = cleanBytes;

        try {
          const pdfjsLib = await getPdfJs();
          const loadingTask = pdfjsLib.getDocument({ data: cleanBytes.slice(0) });
          const doc = await loadingTask.promise;
          if (!active) {
            try { doc.destroy(); } catch {}
            return;
          }
          pdfDocRef.current = doc;
          setPdfDoc(doc);
          setNumPages(doc.numPages || 1);
          setLoading(false);
        } catch {
          // Fallback to Blob URL in iframe if PDF.js worker is blocked
          const blob = new Blob([cleanBytes], { type: 'application/pdf' });
          const bUrl = URL.createObjectURL(blob);
          if (active) {
            setFallbackUrl(bUrl);
            setLoading(false);
          }
        }
      } catch (err) {
        if (!active || err?.name === 'AbortError') return;
        setError(err.message || 'Failed to load PDF online.');
        setLoading(false);
      }
    })();

    return () => {
      active = false;
      controller.abort();
      if (pdfDocRef.current) {
        try { pdfDocRef.current.destroy(); } catch {}
        pdfDocRef.current = null;
      }
    };
  }, [pdfPreview, pdfUrl, reloadTick]);

  useEffect(() => {
    return () => {
      if (fallbackUrl && fallbackUrl.startsWith('blob:')) {
        try { URL.revokeObjectURL(fallbackUrl); } catch {}
      }
    };
  }, [fallbackUrl]);

  const handlePageVisible = useCallback((p) => {
    setCurrentPage(p);
  }, []);

  const jumpToPage = (targetPage) => {
    const clamped = Math.max(1, Math.min(numPages || 1, targetPage));
    setCurrentPage(clamped);
    const el = scrollRef.current?.querySelector(`[data-page="${clamped}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const getTouchDistance = (touches) => {
    if (!touches || touches.length < 2) return 0;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.hypot(dx, dy);
  };

  const handleViewportTouchStart = (e) => {
    if (e.touches && e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches);
      pinchBaseZoomRef.current = zoom;
      setPinchScale(1);
    } else if (e.touches && e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        setZoom((z) => (z > 1.15 ? 1 : 1.75));
        lastTapRef.current = 0;
      } else {
        lastTapRef.current = now;
      }
    }
  };

  const handleViewportTouchMove = (e) => {
    if (e.touches && e.touches.length === 2 && pinchStartDistRef.current > 10) {
      const dist = getTouchDistance(e.touches);
      if (dist > 0) {
        const ratio = Math.max(0.5, Math.min(2.4, dist / pinchStartDistRef.current));
        setPinchScale(ratio);
      }
    }
  };

  const handleViewportTouchEnd = () => {
    if (pinchStartDistRef.current > 0) {
      const nextZoom = Math.max(0.75, Math.min(3.0, Number((pinchBaseZoomRef.current * pinchScale).toFixed(2))));
      pinchStartDistRef.current = 0;
      setPinchScale(1);
      if (Math.abs(nextZoom - zoom) >= 0.05) {
        setZoom(nextZoom);
      }
    }
  };

  const handleDownload = () => {
    recordDownload(filename);
    if (!isNativeApp() && pdfBytesRef.current) {
      try {
        const blob = new Blob([pdfBytesRef.current], { type: 'application/pdf' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        notify(`Downloaded ${filename}`);
        return;
      } catch {}
    }
    nativeDownload(pdfUrl, filename);
    notify(`Downloading ${filename}`);
  };

  if (!pdfPreview || typeof document === 'undefined') return null;

  const pagesArray = numPages > 0 ? Array.from({ length: numPages }, (_, i) => i + 1) : [];
  const mbText = loadedBytes > 0 ? ` (${(loadedBytes / (1024 * 1024)).toFixed(1)} MB)` : '';

  return createPortal(
    <div
      className="fixed inset-0 z-[95] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-0 sm:p-4"
      onClick={() => setPdfPreview(null)}
    >
      <div
        className="w-full max-w-5xl h-full sm:h-[94vh] bg-[#F5F2F2] sm:border sm:border-slate-200 sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header Bar */}
        <div className="px-3.5 sm:px-5 py-2.5 bg-white border-b border-[#EDE8E8] flex items-center justify-between gap-2.5 shrink-0">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
              PDF Notes {numPages > 0 ? `• Page ${currentPage} / ${numPages}` : ''}
            </p>
            <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">{filename}</h3>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="px-3 sm:px-3.5 py-1.5 rounded-full bg-brand-600 hover:bg-brand-700 active:scale-[0.98] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
            >
              <DownloadIcon className="w-3.5 h-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={() => setPdfPreview(null)}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition"
              aria-label="Close PDF"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Interactive Zoom & Page Jump Toolbar */}
        {pdfDoc && numPages > 0 && (
          <div className="px-3.5 py-1.5 bg-white/95 border-b border-[#EDE8E8] flex items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => jumpToPage(currentPage - 1)}
                className="w-7 h-7 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] flex items-center justify-center text-slate-700 disabled:opacity-40"
                title="Previous Page"
              >
                <ChevronDownIcon className="w-3.5 h-3.5 rotate-180" />
              </button>
              <span className="px-2 font-bold text-slate-700 text-[11px]">
                {currentPage} / {numPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => jumpToPage(currentPage + 1)}
                className="w-7 h-7 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] flex items-center justify-center text-slate-700 disabled:opacity-40"
                title="Next Page"
              >
                <ChevronDownIcon className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
                className="w-7 h-7 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] font-extrabold text-slate-700"
                title="Zoom Out"
              >
                −
              </button>
              <button
                type="button"
                onClick={() => setZoom(1)}
                className="px-2.5 h-7 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] text-[11px] font-bold text-slate-700"
                title="Fit Width"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3.0, Number((z + 0.25).toFixed(2))))}
                className="w-7 h-7 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] font-extrabold text-slate-700"
                title="Zoom In"
              >
                +
              </button>
            </div>
          </div>
        )}

        {/* Main PDF Scroll Viewport */}
        <div ref={scrollRef} onTouchStart={handleViewportTouchStart} onTouchMove={handleViewportTouchMove} onTouchEnd={handleViewportTouchEnd} onTouchCancel={handleViewportTouchEnd} className="flex-1 overflow-auto p-2.5 sm:p-5 touch-pan-x touch-pan-y">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-6">
              <div className="w-10 h-10 rounded-full border-[3px] border-brand-600 border-t-transparent animate-spin" />
              <div>
                <p className="font-extrabold text-sm text-slate-900">Loading PDF{mbText}...</p>
                <p className="text-xs text-slate-500 mt-0.5">Opening PDF...</p>
              </div>
            </div>
          ) : error ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-center p-6 max-w-sm mx-auto">
              <p className="font-extrabold text-sm text-slate-900">Could not open PDF</p>
              <p className="text-xs text-slate-500">{error}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReloadTick((t) => t + 1)}
                  className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RefreshIcon className="w-3.5 h-3.5" /> Retry
                </button>
              </div>
            </div>
          ) : pdfDoc ? (
            <div className="space-y-3 sm:space-y-4 pb-6 origin-top-left transition-transform duration-75" style={pinchScale !== 1 ? { transform: `scale(${pinchScale})` } : undefined}>
              {pagesArray.map((pageNum) => (
                <PdfPageCanvas
                  key={`${pageNum}-${zoom}`}
                  pdfDoc={pdfDoc}
                  pageNumber={pageNum}
                  baseWidth={containerWidth}
                  zoom={zoom}
                  scrollRootRef={scrollRef}
                  onVisible={handlePageVisible}
                />
              ))}
            </div>
          ) : fallbackUrl ? (
            <iframe src={fallbackUrl} title={filename} className="w-full h-full rounded-2xl bg-white border-0" />
          ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}

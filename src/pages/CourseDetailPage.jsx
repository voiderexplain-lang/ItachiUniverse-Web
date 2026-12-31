import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { apiRequest, buildCatalogPdfUrl, buildLiveImageUrl, buildLivePdfUrl, normalizeFolderItem } from '../api/client';
import { cleanPdfFilename } from '../utils/formatters';
import { nativeDownload, nativeOpenExternal } from '../utils/nativeBridge';
import {
  BackArrowIcon,
  CloseIcon,
  CheckmarkIcon,
  ChevronRightIcon,
  DownloadIcon,
  FolderIcon,
  GlobeIcon,
  PdfDocIcon,
  RefreshIcon,
  VideoPlayIcon
} from '../components/CustomIcons';

function buildCatalogTreeItems(batch, pathSegments = []) {
  if (!batch) return [];
  const items = [];
  if (pathSegments.length === 0) {
    (batch.subjects || []).forEach((s) => {
      items.push({ id: `subj:${s.id}`, title: s.name, type: 'FOLDER', _subject: s });
    });
    (batch.lectures || []).forEach((l) => {
      items.push({
        id: String(l.id),
        title: l.title,
        type: l.has_video ? 'VIDEO' : 'PDF',
        has_pdf: Boolean(l.has_pdf),
        has_video: Boolean(l.has_video),
        free: Boolean(l.free),
        duration: l.duration ? `${Math.floor(l.duration / 60)}:${String(l.duration % 60).padStart(2, '0')}` : '',
        source: 'catalog'
      });
    });
    return items;
  }

  // Inside a subject: split Unit.name by " › " into nested clickable subfolders
  const subj = pathSegments[0]._subject;
  if (!subj) return [];
  const subPath = pathSegments.slice(1).map((n) => n.title);
  const folderMap = new Map();
  const directLectures = [];

  if (subPath.length === 0) {
    (subj.lectures || []).forEach((l) => directLectures.push(l));
  }

  (subj.units || []).forEach((u) => {
    const parts = String(u.name || '').split(' › ').map((s) => s.trim()).filter(Boolean);
    const matchesPrefix = subPath.every((seg, i) => parts[i] === seg);
    if (!matchesPrefix) return;

    if (parts.length === subPath.length) {
      (u.lectures || []).forEach((l) => directLectures.push(l));
    } else {
      const nextSeg = parts[subPath.length];
      if (!folderMap.has(nextSeg)) {
        folderMap.set(nextSeg, { id: `seg:${subPath.join('/')}/${nextSeg}`, title: nextSeg, type: 'FOLDER' });
      }
    }
  });

  folderMap.forEach((f) => items.push(f));
  directLectures.forEach((l) => {
    items.push({
      id: String(l.id),
      title: l.title,
      type: l.has_video ? 'VIDEO' : 'PDF',
      has_pdf: Boolean(l.has_pdf),
      has_video: Boolean(l.has_video),
        free: Boolean(l.free),
      duration: l.duration ? `${Math.floor(l.duration / 60)}:${String(l.duration % 60).padStart(2, '0')}` : '',
      source: 'catalog'
    });
  });
  return items;
}

export default function CourseDetailPage() {
  const {
    params, navigate, setPdfPreview, watchedIds, recordDownload, notify,
    registerFolderBackHandler, pushFolderHistory, isPremium, isAdmin, hasBatchAccess, setPremiumModalOpen, isNativeAppFlag, setNativeGateModalOpen, adminLiveBatches, openLiveBatch, fetchCourses, defaultThumbUrl
  } = useApp();

  const source = params.source || 'live'; // live | catalog
  const batchScope = params.batchScope || (source === 'live' ? 'admin' : 'catalog');
  const isPersonalInstitute = source === 'live' && batchScope === 'user';
  const sessionId = params.sessionId;
  const courseId = params.courseId;
  const courseTitle = params.courseTitle || 'Course';
  const fwHint = params.fwHint ?? '1';
  const catalogBatch = params.catalogBatch || null;
  const canAccessCurrentBatch = isPersonalInstitute
    ? true
    : (source === 'catalog' ? hasBatchAccess(catalogBatch?.id ?? courseId) : (isPremium || isAdmin));

  const [navStack, setNavStack] = useState([{ id: '-1', title: courseTitle }]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(source === 'live');
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [imagePreview, setImagePreview] = useState(null);

  const navStackRef = useRef(navStack);
  const folderCacheRef = useRef(new Map());
  const treeLoadedForRef = useRef('');
  useEffect(() => { navStackRef.current = navStack; }, [navStack]);

  const currentNode = navStack[navStack.length - 1];
  const parentPath = navStack.length > 1
    ? navStack.slice(0, -1).map((n) => n.title).join(' / ')
    : 'Enrolled Batches';

  const cleanLiveItems = useCallback((rawList) => {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .map(normalizeFolderItem)
      .filter((it) => !(it.type === 'FOLDER' && String(it.title || '').trim().toLowerCase() === 'home'));
  }, []);

  useEffect(() => {
    folderCacheRef.current.clear();
    treeLoadedForRef.current = '';
    if (source === 'live' && sessionId && courseId) {
      try {
        const rawSaved = localStorage.getItem(`itachi_live_tree_v1_${sessionId}_${courseId}`);
        if (rawSaved) {
          const parsed = JSON.parse(rawSaved);
          if (parsed && typeof parsed === 'object') {
            Object.entries(parsed).forEach(([pid, arr]) => {
              const cleaned = cleanLiveItems(arr);
              if (cleaned.length > 0) {
                folderCacheRef.current.set(`${sessionId}:${courseId}:${pid}`, cleaned);
              }
            });
          }
        }
      } catch {}
    }
    setNavStack([{ id: '-1', title: courseTitle }]);
  }, [courseId, sessionId, source, cleanLiveItems]);

  useEffect(() => {
    registerFolderBackHandler(() => {
      if (navStackRef.current.length > 1) {
        setFilter('ALL');
        setNavStack((prev) => prev.slice(0, -1));
        return true;
      }
      return false;
    });
    return () => registerFolderBackHandler(null);
  }, [registerFolderBackHandler]);

  const loadFolder = useCallback(async (parentId, refresh = false) => {
    if (source === 'catalog') {
      if (refresh && typeof fetchCourses === 'function') {
        setLoading(true);
        try { await fetchCourses(true); } catch {}
      }
      setLoading(false);
      setError('');
      const baseItems = buildCatalogTreeItems(catalogBatch, navStackRef.current.slice(1));
      const targetBid = Number(catalogBatch?.id ?? courseId);
      if (navStackRef.current.length === 1 && targetBid > 0) {
        const linked = (adminLiveBatches || [])
          .filter((lb) => (Array.isArray(lb.parent_batch_ids) && lb.parent_batch_ids.map(Number).includes(targetBid)) || Number(lb.parent_batch_id) === targetBid)
          .map((lb) => ({
            id: `livebatch:${lb.session_id}:${lb.course_id}`,
            title: lb.name,
            subtitle: `${lb.institute_name || 'Live Course'}${Number(lb.extracted_count) > 0 ? ` • ${lb.extracted_count} videos` : ''}`,
            type: 'LIVE_BATCH',
            _liveBatch: lb
          }));
        setItems([...linked, ...baseItems]);
      } else {
        setItems(baseItems);
      }
      return;
    }
    if (!courseId || !sessionId) return;
    const batchKey = `${sessionId}:${courseId}`;
    const ck = `${batchKey}:${parentId}`;
    const cachedList = folderCacheRef.current.get(ck);

    // 0ms instant hit from preloaded full tree (just like TXT /catalog batches!)
    if (!refresh && Array.isArray(cachedList) && cachedList.length > 0) {
      setItems(cachedList);
      setLoading(false);
      setError('');
      if (treeLoadedForRef.current === batchKey) return;
    } else if (!cachedList || !cachedList.length) {
      setLoading(true);
    }
    setError('');

    try {
      // 1-shot full tree load on first open or explicit refresh so every subfolder opens in 0ms
      if (refresh || treeLoadedForRef.current !== batchKey) {
        const tqs = new URLSearchParams({
          session_id: String(sessionId),
          course_id: String(courseId),
          fw_hint: String(fwHint || ''),
          refresh: refresh ? 'true' : 'false'
        });
        const treeRes = await apiRequest(`/api/live/tree?${tqs.toString()}`);
        const foldersObj = treeRes?.folders;
        if (foldersObj && typeof foldersObj === 'object') {
          const toPersist = {};
          let hasAnyItems = false;
          Object.entries(foldersObj).forEach(([pid, rawArr]) => {
            const cleaned = cleanLiveItems(rawArr);
            if (cleaned.length > 0) {
              folderCacheRef.current.set(`${batchKey}:${pid}`, cleaned);
              toPersist[pid] = cleaned;
              hasAnyItems = true;
            }
          });
          if (hasAnyItems) {
            treeLoadedForRef.current = batchKey;
            try {
              localStorage.setItem(`itachi_live_tree_v1_${sessionId}_${courseId}`, JSON.stringify(toPersist));
            } catch {}
          }
          const hitAfterTree = folderCacheRef.current.get(ck);
          if (Array.isArray(hitAfterTree) && hitAfterTree.length > 0) {
            setItems(hitAfterTree);
            setLoading(false);
            return;
          }
        }
      }

      // Fallback for unextracted subfolder not yet in DB tree
      const qs = new URLSearchParams({
        session_id: String(sessionId),
        course_id: String(courseId),
        parent_id: String(parentId),
        fw_hint: String(fwHint || ''),
        refresh: refresh ? 'true' : 'false'
      });
      const res = await apiRequest(`/api/live/folder?${qs.toString()}`);
      let list = cleanLiveItems(res?.items);
      if (list.length === 0 && String(parentId) === '-1' && String(fwHint) !== '0') {
        const qs0 = new URLSearchParams({
          session_id: String(sessionId),
          course_id: String(courseId),
          parent_id: '-1',
          fw_hint: '0',
          refresh: refresh ? 'true' : 'false'
        });
        const res0 = await apiRequest(`/api/live/folder?${qs0.toString()}`);
        list = cleanLiveItems(res0?.items);
      }
      if (list.length > 0) {
        folderCacheRef.current.set(ck, list);
        setItems(list);
      } else if (Array.isArray(cachedList) && cachedList.length > 0) {
        setItems(cachedList);
      } else {
        setItems([]);
      }
    } catch (err) {
      if (!cachedList || !cachedList.length) {
        setError(err.message || 'Failed to load folder contents');
      }
    } finally {
      setLoading(false);
    }
  }, [source, catalogBatch, courseId, sessionId, fwHint, adminLiveBatches, fetchCourses, cleanLiveItems]);

  useEffect(() => {
    loadFolder(currentNode.id, false);
  }, [currentNode.id, navStack.length, loadFolder]);

  const videoCount = useMemo(() => items.filter((i) => i.type === 'VIDEO').length, [items]);
  const pdfCount = useMemo(() => items.filter((i) => i.type === 'PDF' || i.has_pdf).length, [items]);
  const videoPlaylist = useMemo(() => items.filter((i) => i.type === 'VIDEO'), [items]);
  const pdfList = useMemo(() => items.filter((i) => i.type === 'PDF' || i.has_pdf), [items]);

  const visibleItems = useMemo(() => {
    if (filter === 'VIDEO') return items.filter((i) => i.type === 'VIDEO');
    if (filter === 'PDF') return items.filter((i) => i.type === 'PDF' || i.has_pdf);
    return items;
  }, [items, filter]);

  const handleOpenFolder = (item) => {
    setFilter('ALL');
    setNavStack((prev) => [...prev, { id: item.id, title: item.title, _subject: item._subject }]);
    pushFolderHistory(item.id, item.title);
  };

  const handleBackClick = () => {
    if (navStack.length > 1) {
      setFilter('ALL');
      setNavStack((p) => p.slice(0, -1));
    } else {
      navigate('batch');
    }
  };

  const handlePlay = (item) => {
    if (!isNativeAppFlag && !isAdmin && !isPersonalInstitute) {
      setNativeGateModalOpen(true);
      return;
    }
    if (source === 'catalog' && !item.free && !canAccessCurrentBatch) {
      setPremiumModalOpen(true);
      return;
    }
    navigate('lesson', {
      source,
      batchScope,
      sessionId,
      courseId,
      courseTitle,
      itemId: item.id,
      itemTitle: item.title,
      folderWise: item.folder_wise,
      ytFlag: item.yt_flag,
      directUrl: item.url || '',
      playlist: videoPlaylist,
      attachedPdfs: pdfList,
      returnRoute: 'course'
    });
  };

  const getPdfHref = (item) => (
    source === 'catalog'
      ? buildCatalogPdfUrl(item.id)
      : buildLivePdfUrl({ sessionId, courseId, itemId: item.id, title: item.title, folderWise: item.folder_wise })
  );

  const handleOpenPdf = (item) => {
    if (!isNativeAppFlag && !isAdmin && !isPersonalInstitute) {
      setNativeGateModalOpen(true);
      return;
    }
    if (source === 'catalog' && !item.free && !canAccessCurrentBatch) {
      setPremiumModalOpen(true);
      return;
    }
    setPdfPreview({
      source,
      sessionId,
      courseId,
      lectureId: item.id,
      itemId: item.id,
      title: item.title,
      folderWise: item.folder_wise,
      url: getPdfHref(item)
    });
  };

  const handleDownloadPdf = (item) => {
    if (!isNativeAppFlag && !isAdmin && !isPersonalInstitute) {
      setNativeGateModalOpen(true);
      return;
    }
    if (source === 'catalog' && !item.free && !canAccessCurrentBatch) {
      setPremiumModalOpen(true);
      return;
    }
    const fname = cleanPdfFilename(item.title);
    recordDownload(fname);
    nativeDownload(getPdfHref(item), fname);
    notify(`Downloading ${fname}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-4 animate-fade-in">
      {/* Dark Maroon-Red Soft-Bevel Hero Banner */}
      <div className="bevel-hero rounded-[28px] p-4 sm:p-5 text-white space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={handleBackClick}
              className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 active:scale-95 transition"
              aria-label="Back"
            >
              <BackArrowIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-rose-200/90 truncate">{parentPath}</p>
              <h1 className="font-extrabold text-lg sm:text-xl text-white leading-tight truncate">{currentNode.title}</h1>
            </div>
          </div>
          {source === 'live' && (
            <button
              onClick={() => loadFolder(currentNode.id, true)}
              className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white shrink-0 active:scale-95 transition"
              title="Refresh"
            >
              <RefreshIcon className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <span className="px-3 py-1.5 rounded-full bg-white/12 border border-white/15 text-[11px] font-bold text-rose-100">
            {items.length} {items.length === 1 ? 'Item' : 'Items'}
          </span>
          <button
            type="button"
            onClick={() => navigate('notices')}
            className="bevel-red-btn px-3.5 py-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5"
          >
            <span>Notices</span>
          </button>
        </div>
      </div>

      {/* Soft-Bevel Pill Filter Bar */}
      <div className="bevel-inset p-1.5 rounded-full flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
        {[
          ['ALL', `All (${items.length})`],
          ['VIDEO', `Video (${videoCount})`],
          ['PDF', `PDF (${pdfCount})`]
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-4 py-2 rounded-full text-xs font-extrabold shrink-0 transition ${
              filter === id
                ? 'bevel-red-btn text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {loading ? (
          [1, 2, 3, 4].map((n) => <div key={n} className="h-24 rounded-3xl skeleton" />)
        ) : error ? (
          <div className="ed-card rounded-3xl p-8 text-center space-y-2.5">
            <p className="text-sm font-bold text-brand-600">{error}</p>
            <button onClick={() => loadFolder(currentNode.id, true)} className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-bold">Retry</button>
          </div>
        ) : visibleItems.length ? (
          visibleItems.map((item) => {
            const watched = watchedIds.includes(String(item.id));
            const hasPdf = item.type === 'PDF' || Boolean(item.has_pdf) || Boolean(item.pdf_url) || (Array.isArray(item.pdf_candidates) && item.pdf_candidates.length > 0);

            if (item.type === 'LIVE_BATCH' && item._liveBatch) {
              return (
                <button
                  key={`lb-${item.id}`}
                  onClick={() => { if (source === 'catalog' && !canAccessCurrentBatch) { setPremiumModalOpen(true); return; } openLiveBatch(item._liveBatch); }}
                  className="ed-card ed-card-hover w-full rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-1.5 h-11 rounded-full bg-gradient-to-b from-[#EF2348] to-[#B91634] shrink-0" />
                    <div className="bevel-inset w-11 h-11 rounded-2xl text-brand-600 flex items-center justify-center shrink-0">
                      <FolderIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-sm sm:text-[15px] text-slate-900 line-clamp-2">{item.title}</p>
                      <p className="text-[11.5px] font-semibold text-brand-600 truncate mt-0.5">{item.subtitle}</p>
                    </div>
                  </div>
                  <span className="bevel-btn w-9 h-9 rounded-full flex items-center justify-center text-brand-600 shrink-0">
                    <ChevronRightIcon className="w-4 h-4" />
                  </span>
                </button>
              );
            }

            if (item.type === 'IMAGE' && (item.image_url || item.url)) {
              const rawImg = item.image_url || item.url;
              const proxiedImg = source === 'live' ? buildLiveImageUrl({ sessionId, url: rawImg }) : rawImg;
              return (
                <div key={`img-${item.id}`} className="ed-card rounded-3xl p-3 space-y-2.5 border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setImagePreview({ title: item.title, src: proxiedImg })}
                    className="w-full rounded-2xl overflow-hidden bg-slate-100 max-h-60 flex items-center justify-center"
                  >
                    <img src={proxiedImg} alt={item.title} loading="lazy" className="w-full h-full object-contain max-h-60" />
                  </button>
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <p className="font-bold text-sm text-slate-900 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500">Routine / Image • Tap to zoom</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const fn = `${(item.title || 'routine').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.png`;
                        recordDownload(fn);
                        nativeDownload(proxiedImg, fn);
                        notify(`Downloading ${fn}`);
                      }}
                      className="px-3 py-1.5 rounded-full bg-brand-50 text-brand-600 text-xs font-bold inline-flex items-center gap-1 shrink-0"
                    >
                      <DownloadIcon className="w-3.5 h-3.5" /> Save
                    </button>
                  </div>
                </div>
              );
            }

            if (item.type === 'LINK' && item.url) {
              const kind = String(item.link_kind || '').toLowerCase();
              const meta = kind === 'whatsapp'
                ? { label: 'WhatsApp Group', btn: 'Join / Open', bg: 'bg-emerald-50 text-emerald-700', btnCls: 'bg-emerald-600 hover:bg-emerald-700 text-white' }
                : kind === 'telegram'
                  ? { label: 'Telegram Link', btn: 'Open Telegram', bg: 'bg-sky-50 text-sky-700', btnCls: 'bg-sky-600 hover:bg-sky-700 text-white' }
                  : kind === 'meet'
                    ? { label: 'Live Meeting', btn: 'Join Now', bg: 'bg-violet-50 text-violet-700', btnCls: 'bg-violet-600 hover:bg-violet-700 text-white' }
                    : kind === 'form'
                      ? { label: 'Form / Quiz Link', btn: 'Open Form', bg: 'bg-amber-50 text-amber-700', btnCls: 'bg-amber-600 hover:bg-amber-700 text-white' }
                      : { label: 'External Link', btn: 'Open Link', bg: 'bg-brand-50 text-brand-700', btnCls: 'bg-brand-600 hover:bg-brand-700 text-white' };

              return (
                <div key={`lnk-${item.id}`} className="ed-card ed-card-hover w-full rounded-3xl p-4 flex items-center justify-between gap-3 border border-slate-200/80">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${meta.bg}`}>
                      <GlobeIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-sm sm:text-[15px] text-slate-900 line-clamp-2">{item.title}</p>
                      <p className="text-[11px] font-semibold text-slate-500 truncate">{meta.label}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => nativeOpenExternal(item.url)}
                    className={`px-3.5 py-2 rounded-full text-xs font-extrabold shrink-0 shadow-sm active:scale-95 transition ${meta.btnCls}`}
                  >
                    {meta.btn}
                  </button>
                </div>
              );
            }

            if (item.type === 'FOLDER') {
              return (
                <button
                  key={`f-${item.id}`}
                  onClick={() => handleOpenFolder(item)}
                  className="ed-card ed-card-hover w-full rounded-[22px] p-3.5 flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-1.5 h-10 rounded-full bg-gradient-to-b from-[#EF2348] to-[#B91634] shrink-0" />
                    <div className="bevel-inset w-11 h-11 rounded-2xl text-brand-600 flex items-center justify-center shrink-0">
                      <FolderIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-sm sm:text-[15px] text-slate-900 line-clamp-2">{item.title}</p>
                      <p className="text-[11px] font-semibold text-slate-500 mt-0.5">Folder</p>
                    </div>
                  </div>
                  <span className="bevel-btn w-9 h-9 rounded-full flex items-center justify-center text-slate-500 shrink-0">
                    <ChevronRightIcon className="w-4 h-4" />
                  </span>
                </button>
              );
            }

            if (item.type === 'PDF') {
              return (
                <div key={`PDF-${item.id}`} className="ed-card ed-card-hover rounded-[22px] p-3.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenPdf(item)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <span className="w-1.5 h-10 rounded-full bg-gradient-to-b from-amber-500 to-brand-600 shrink-0" />
                    <div className="bevel-inset w-11 h-11 rounded-2xl text-amber-600 flex items-center justify-center shrink-0">
                      <PdfDocIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-extrabold text-sm text-slate-900 line-clamp-2">{item.title}</h3>
                      <p className="text-[11px] font-semibold text-slate-500 mt-0.5">PDF Notes • {currentNode.title}</p>
                    </div>
                  </button>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenPdf(item)}
                      className="bevel-red-btn px-3.5 py-1.5 rounded-full text-xs font-extrabold"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadPdf(item)}
                      className="bevel-btn w-9 h-9 rounded-full text-slate-700 flex items-center justify-center"
                      title="Download PDF"
                    >
                      <DownloadIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            }

            const vidThumbSrc = source === 'catalog'
              ? `/media/${encodeURIComponent(String(item.id))}/thumb`
              : (item.thumb_url || defaultThumbUrl || '');

            return (
              <div key={`${item.type}-${item.id}`} className="ed-card ed-card-hover rounded-[26px] p-3 space-y-3">
                {/* 16:9 Lecture Banner with Global Default Thumbnail, Bottom-Left Duration Pill & Floating Red Play Button */}
                <div
                  onClick={() => handlePlay(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handlePlay(item); } }}
                  className="relative w-full aspect-video rounded-[20px] bg-gradient-to-br from-[#1C070E] via-[#3A0C1B] to-[#6E1226] overflow-hidden cursor-pointer flex flex-col justify-between p-4"
                >
                  {vidThumbSrc && (
                    <>
                      <img
                        src={vidThumbSrc}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          if (defaultThumbUrl && e.currentTarget.dataset.fb !== '1') {
                            e.currentTarget.dataset.fb = '1';
                            e.currentTarget.src = defaultThumbUrl;
                          } else {
                            e.currentTarget.style.display = 'none';
                          }
                        }}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/40" />
                    </>
                  )}
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-white/12 border border-white/15 text-[10px] font-extrabold text-rose-100 truncate max-w-[75%]">
                      {currentNode.title}
                    </span>
                    {watched && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/90 text-white text-[10px] font-extrabold inline-flex items-center gap-1">
                        <CheckmarkIcon className="w-3 h-3" /> Watched
                      </span>
                    )}
                  </div>
                  <p className="relative z-10 text-white/95 font-extrabold text-sm sm:text-base line-clamp-2 pr-14 drop-shadow">
                    {item.title}
                  </p>
                  <div className="relative z-10 flex items-center justify-between">
                    <span className="px-2.5 py-1 rounded-full bg-black/65 border border-white/15 text-white text-[11px] font-bold">
                      {item.duration || 'HD Lecture'}
                    </span>
                  </div>
                  <span className="bevel-red-btn absolute z-10 right-3.5 bottom-3.5 w-12 h-12 rounded-full flex items-center justify-center">
                    <VideoPlayIcon className="w-5 h-5 text-white ml-0.5" />
                  </span>
                </div>

                {/* Lecture Info & Action Footer */}
                <div className="px-1.5 space-y-2">
                  <h3 className="font-extrabold text-[14.5px] sm:text-[15px] text-slate-900 leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                    <span className="text-[11px] font-semibold text-slate-500 truncate">{currentNode.title}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {hasPdf && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleOpenPdf(item)}
                            className="bevel-btn px-2.5 py-1 rounded-full text-[11px] font-extrabold text-slate-700"
                            title="Open PDF"
                          >
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadPdf(item)}
                            className="bevel-btn w-8 h-8 rounded-full text-slate-700 flex items-center justify-center"
                            title="Download PDF"
                          >
                            <DownloadIcon className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => handlePlay(item)}
                        className="text-xs font-extrabold text-brand-600 hover:underline"
                      >
                        Watch Lecture
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="ed-card rounded-3xl p-8 text-center text-sm text-slate-500">
            No items in this folder.
          </div>
        )}
      </div>

      {imagePreview && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[95] bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4"
          onClick={() => setImagePreview(null)}
        >
          <div className="w-full max-w-3xl flex items-center justify-between gap-3 mb-3" onClick={(e) => e.stopPropagation()}>
            <p className="text-white font-bold text-sm truncate">{imagePreview.title}</p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const fn = `${(imagePreview.title || 'routine').replace(/[\\/:*?"<>|]+/g, ' ').trim()}.png`;
                  recordDownload(fn);
                  nativeDownload(imagePreview.src, fn);
                  notify(`Downloading ${fn}`);
                }}
                className="px-3 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold inline-flex items-center gap-1"
              >
                <DownloadIcon className="w-3.5 h-3.5" /> Download
              </button>
              <button
                type="button"
                onClick={() => setImagePreview(null)}
                className="w-9 h-9 rounded-full bg-white/15 text-white flex items-center justify-center"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
          <img
            src={imagePreview.src}
            alt={imagePreview.title}
            className="max-w-full max-h-[82vh] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>,
        document.body
      )}
    </div>
  );
}

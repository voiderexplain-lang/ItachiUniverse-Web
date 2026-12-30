import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { useApp } from '../context/AppContext';
import { apiRequest, buildCatalogPdfUrl, buildLivePdfUrl } from '../api/client';
import { nativeOpenExternal } from '../utils/nativeBridge';
import {
  BackArrowIcon,
  CheckmarkIcon,
  ChevronDownIcon,
  FolderIcon,
  PdfDocIcon,
  QualityIcon,
  SkipBackIcon,
  SkipForwardIcon,
  SpeedIcon,
  VideoPlayIcon
} from '../components/CustomIcons';

const EMPTY_POSTER = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='9'%3E%3Crect width='16' height='9' fill='%23000000'/%3E%3C/svg%3E";
const SPEED_OPTIONS = [0.75, 1, 1.25, 1.5, 1.75, 2];

function getYouTubeEmbed(url = '') {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
  return m ? `https://www.youtube.com/embed/${m[1]}?autoplay=1&rel=0` : null;
}

export default function LessonPlayerPage() {
  const {
    params, navigate, notify, watchedIds, markWatched,
    playbackPositions, savePlaybackPosition, setPdfPreview, prefs, isNativeAppFlag, isAdmin, apkDownloadUrl
  } = useApp();
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const pendingSeekRef = useRef(null);
  const controlsBarRef = useRef(null);

  const {
    source = 'live',
    batchScope = '',
    sessionId,
    courseId,
    courseTitle = 'Course',
    itemId,
    itemTitle = 'Lecture',
    folderWise = true,
    ytFlag = 0,
    directUrl = '',
    playlist = [],
    attachedPdfs = [],
    returnRoute = 'course'
  } = params;

  const [streams, setStreams] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [hlsLevels, setHlsLevels] = useState([]);
  const [selectedHlsLevel, setSelectedHlsLevel] = useState(-1);
  const [loading, setLoading] = useState(!directUrl);
  const [error, setError] = useState('');
  const [speed, setSpeed] = useState(1);
  const [openMenu, setOpenMenu] = useState(null);
  const [folderOpen, setFolderOpen] = useState(false);
  const [folderTab, setFolderTab] = useState('videos');

  const curIdx = playlist.findIndex((i) => String(i.id) === String(itemId));
  const nextItem = curIdx >= 0 && curIdx < playlist.length - 1 ? playlist[curIdx + 1] : null;
  const isWatched = watchedIds.includes(String(itemId));
  const totalFolderItems = playlist.length + attachedPdfs.length;

  useEffect(() => {
    const onDocClick = (e) => {
      if (controlsBarRef.current && !controlsBarRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const webBlockedGlobal = !isNativeAppFlag && !isAdmin && !(source === 'live' && batchScope === 'user');

  useEffect(() => {
    if (webBlockedGlobal) {
      setLoading(false);
      setStreams([]);
      return undefined;
    }
    let active = true;
    setError('');
    setSelectedIdx(0);
    setHlsLevels([]);
    setSelectedHlsLevel(-1);
    pendingSeekRef.current = playbackPositions[String(itemId)] || null;

    if (directUrl) {
      setStreams([{ label: 'Auto', quality: 'auto', url: directUrl }]);
      setLoading(false);
      return () => { active = false; };
    }

    setLoading(true);
    setStreams([]);
    (async () => {
      try {
        let list = [];
        if (source === 'catalog') {
          const res = await apiRequest(`/play/${encodeURIComponent(String(itemId))}/streams`);
          if (Array.isArray(res?.streams)) list = res.streams;
          else if (res?.url) list = [{ label: 'Auto', quality: 'auto', url: res.url }];
        } else {
          const qs = new URLSearchParams({
            session_id: String(sessionId || ''),
            course_id: String(courseId || ''),
            item_id: String(itemId || ''),
            title: String(itemTitle || ''),
            folder_wise: String(Boolean(folderWise)),
            yt_flag: String(Number(ytFlag || 0))
          });
          const res = await apiRequest(`/api/live/video?${qs.toString()}`);
          list = Array.isArray(res?.streams) ? res.streams : [];
          if (!list.length && res?.message) setError(res.message);
        }
        if (!active) return;
        if (!list.length) setError((prev) => prev || 'No playable stream available for this lecture.');
        setStreams(list);
      } catch (err) {
        if (active) setError(err.message || 'Failed to load video stream');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => { active = false; };
  }, [source, sessionId, courseId, itemId, itemTitle, folderWise, ytFlag, directUrl]);

  const activeStream = streams[selectedIdx] || null;
  const streamUrl = activeStream?.url || activeStream?.src || '';
  const isYouTube = Boolean(getYouTubeEmbed(streamUrl)) || String(activeStream?.type || '').toLowerCase().includes('youtube');
  const ytEmbedUrl = isYouTube ? (getYouTubeEmbed(streamUrl) || streamUrl) : null;
  const isHls = !isYouTube && (/\.m3u8(\?|$)/i.test(streamUrl) || String(activeStream?.type || '').toLowerCase().includes('hls'));

  useEffect(() => {
    if (!streamUrl || isYouTube) return;
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    setHlsLevels([]);
    setSelectedHlsLevel(-1);

    const restoreSeek = () => {
      const target = pendingSeekRef.current;
      if (target && target > 2 && Number.isFinite(target)) {
        try { video.currentTime = target; } catch {}
      }
      pendingSeekRef.current = null;
      video.playbackRate = speed;
    };

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        if (Array.isArray(data?.levels) && data.levels.length > 1) {
          const parsed = data.levels
            .map((lv, index) => ({
              index,
              height: lv.height || 0,
              label: lv.height ? `${lv.height}p` : `Level ${index + 1}`
            }))
            .sort((a, b) => b.height - a.height);
          setHlsLevels(parsed);
        }
        restoreSeek();
      });
      return () => { hls.destroy(); hlsRef.current = null; };
    }

    video.src = streamUrl;
    video.addEventListener('loadedmetadata', restoreSeek, { once: true });
    return () => video.removeEventListener('loadedmetadata', restoreSeek);
  }, [streamUrl, isHls, isYouTube]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.playbackRate = speed;
  }, [speed]);

  const handleStreamSelect = (newIdx) => {
    if (videoRef.current && !isYouTube) pendingSeekRef.current = videoRef.current.currentTime || 0;
    setSelectedIdx(newIdx);
    setSelectedHlsLevel(-1);
    setOpenMenu(null);
    const label = streams[newIdx]?.label || streams[newIdx]?.quality || `Stream ${newIdx + 1}`;
    notify(`Quality switched to ${label}`);
  };

  const handleHlsLevelSelect = (levelIdx, label) => {
    if (hlsRef.current) hlsRef.current.currentLevel = levelIdx;
    setSelectedHlsLevel(levelIdx);
    setOpenMenu(null);
    notify(`Quality switched to ${label}`);
  };

  const handleSpeedSelect = (val) => {
    setSpeed(val);
    setOpenMenu(null);
    notify(`Speed set to ${val.toFixed(2).replace(/\.00$/, '.0')}x`);
  };

  const skip = (delta) => {
    const v = videoRef.current;
    if (!v || isYouTube) return;
    v.currentTime = Math.max(0, (v.currentTime || 0) + delta);
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !itemId) return;
    if (Math.floor(v.currentTime) % 5 === 0) {
      savePlaybackPosition(itemId, v.currentTime, {
        source, sessionId, courseId, courseTitle, itemId, itemTitle, folderWise, ytFlag, directUrl, playlist, attachedPdfs, returnRoute
      });
    }
    if (v.duration > 0 && v.currentTime / v.duration >= 0.85 && !isWatched) {
      markWatched(itemId, { source, sessionId, courseId, courseTitle, itemId, itemTitle, folderWise, ytFlag, directUrl, playlist, attachedPdfs, returnRoute });
    }
  };

  const openLecture = (lec) => {
    navigate('lesson', {
      source, sessionId, courseId, courseTitle,
      itemId: lec.id, itemTitle: lec.title,
      folderWise: lec.folder_wise, ytFlag: lec.yt_flag,
      directUrl: lec.url || '', playlist, attachedPdfs, returnRoute
    });
  };

  const openPdfItem = (pdf) => {
    const url = source === 'catalog'
      ? buildCatalogPdfUrl(pdf.id)
      : buildLivePdfUrl({ sessionId, courseId, itemId: pdf.id, title: pdf.title, folderWise: pdf.folder_wise });
    setPdfPreview({ source, sessionId, courseId, lectureId: pdf.id, itemId: pdf.id, title: pdf.title, folderWise: pdf.folder_wise, url });
  };

  const useHlsSubLevels = streams.length <= 1 && hlsLevels.length > 0;
  const activeQualityLabel = useHlsSubLevels
    ? (selectedHlsLevel === -1 ? 'Auto' : (hlsLevels.find((l) => l.index === selectedHlsLevel)?.label || 'Auto'))
    : (activeStream?.label || activeStream?.quality || (activeStream?.height ? `${activeStream.height}p` : 'Auto'));
  const speedLabel = `${Number.isInteger(speed) ? `${speed}.0` : speed}x`;

  const handleVideoEnded = () => {
    markWatched(itemId, { source, sessionId, courseId, courseTitle, itemId, itemTitle, folderWise, ytFlag, directUrl, playlist, attachedPdfs, returnRoute });
    if (prefs?.autoPlayNext && nextItem) {
      notify(`Auto-playing: ${nextItem.title}`);
      openLecture(nextItem);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4 animate-fade-in">
      {/* Top Back Bar (Never overflows right edge) */}
      <button
        onClick={() => navigate(returnRoute, returnRoute === 'course' ? { source, sessionId, courseId, courseTitle } : {})}
        className="w-full max-w-full flex items-center gap-2.5 text-sm font-bold text-slate-700 hover:text-brand-600 transition min-w-0"
      >
        <span className="w-9 h-9 rounded-full bg-brand-600 text-white flex items-center justify-center shadow-sm shrink-0">
          <BackArrowIcon className="w-4 h-4" />
        </span>
        <span className="truncate min-w-0 flex-1 text-left">Back to {courseTitle}</span>
      </button>

      {/* Edge-to-Edge Full Device Width Video Player in Portrait Mode */}
      <div className="-mx-4 sm:mx-0 bg-white sm:ed-card sm:rounded-3xl sm:p-3 overflow-visible">
        <div className="w-full aspect-video bg-black sm:rounded-2xl overflow-hidden relative">
          {loading ? (
            <div className="w-full h-full bg-slate-950 flex flex-col items-center justify-center gap-2 text-xs font-semibold text-slate-300">
              <div className="w-8 h-8 rounded-full border-2 border-brand-500 border-t-transparent animate-spin" />
              <span>Loading video stream...</span>
            </div>
          ) : webBlockedGlobal ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-slate-950 text-white space-y-3">
              <p className="font-extrabold text-sm">Android App Required</p>
              <p className="text-xs text-slate-300 max-w-xs">Global courses play only inside the Itachi Universe Android App. Download the APK to watch.</p>
              <button
                type="button"
                onClick={() => nativeOpenExternal(apkDownloadUrl)}
                className="px-4 py-2 rounded-full bg-brand-600 text-white text-xs font-extrabold"
              >
                Download Latest APK
              </button>
            </div>
          ) : error ? (
            <div className="w-full h-full flex items-center justify-center p-6 text-center bg-slate-950 text-slate-200 text-sm font-medium">
              {error}
            </div>
          ) : isYouTube ? (
            <iframe
              src={ytEmbedUrl}
              title={itemTitle}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              poster={EMPTY_POSTER}
              onTimeUpdate={handleTimeUpdate}
              onEnded={handleVideoEnded}
              className="w-full h-full bg-black block object-contain"
            />
          )}
        </div>

        {/* Clean Quality, Speed & Skip Controls Bar */}
        <div ref={controlsBarRef} className="px-4 sm:px-1 py-3 flex flex-wrap items-center justify-between gap-2 bg-white border-b border-[#EDE8E8] sm:border-b-0">
          <div className="flex items-center gap-2 flex-wrap">
            {/* Quality Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'quality' ? null : 'quality'))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition ${
                  openMenu === 'quality' ? 'bg-brand-600 text-white border-brand-600' : 'bg-[#FAF7F7] hover:bg-brand-50 text-slate-800 border-[#EDE8E8]'
                }`}
              >
                <QualityIcon className="w-3.5 h-3.5" />
                <span>{activeQualityLabel}</span>
                <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${openMenu === 'quality' ? 'rotate-180' : ''}`} />
              </button>

              {openMenu === 'quality' && (
                <div className="absolute left-0 mt-2 w-44 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-30 animate-fade-in">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Video Quality</p>
                  {useHlsSubLevels ? (
                    <>
                      <button onClick={() => handleHlsLevelSelect(-1, 'Auto')} className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between ${selectedHlsLevel === -1 ? 'bg-brand-50 text-brand-600' : 'text-slate-700 hover:bg-slate-50'}`}>
                        <span>Auto</span>{selectedHlsLevel === -1 && <CheckmarkIcon className="w-3.5 h-3.5" />}
                      </button>
                      {hlsLevels.map((lv) => (
                        <button key={lv.index} onClick={() => handleHlsLevelSelect(lv.index, lv.label)} className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between ${selectedHlsLevel === lv.index ? 'bg-brand-50 text-brand-600' : 'text-slate-700 hover:bg-slate-50'}`}>
                          <span>{lv.label}</span>{selectedHlsLevel === lv.index && <CheckmarkIcon className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </>
                  ) : streams.length > 0 ? (
                    streams.map((st, idx) => {
                      const lbl = st.label || st.quality || (st.height ? `${st.height}p` : `Stream ${idx + 1}`);
                      return (
                        <button key={idx} onClick={() => handleStreamSelect(idx)} className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between ${selectedIdx === idx ? 'bg-brand-50 text-brand-600' : 'text-slate-700 hover:bg-slate-50'}`}>
                          <span className="truncate">{lbl}</span>{selectedIdx === idx && <CheckmarkIcon className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })
                  ) : (
                    <p className="px-2.5 py-2 text-xs text-slate-400">Auto</p>
                  )}
                </div>
              )}
            </div>

            {/* Speed Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'speed' ? null : 'speed'))}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border transition ${
                  openMenu === 'speed' ? 'bg-brand-600 text-white border-brand-600' : 'bg-[#FAF7F7] hover:bg-brand-50 text-slate-800 border-[#EDE8E8]'
                }`}
              >
                <SpeedIcon className="w-3.5 h-3.5" />
                <span>{speedLabel}</span>
                <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform ${openMenu === 'speed' ? 'rotate-180' : ''}`} />
              </button>

              {openMenu === 'speed' && (
                <div className="absolute left-0 mt-2 w-36 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-30 animate-fade-in">
                  <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Playback Speed</p>
                  {SPEED_OPTIONS.map((val) => {
                    const lbl = `${Number.isInteger(val) ? `${val}.0` : val}x`;
                    return (
                      <button key={val} onClick={() => handleSpeedSelect(val)} className={`w-full px-2.5 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between ${speed === val ? 'bg-brand-50 text-brand-600' : 'text-slate-700 hover:bg-slate-50'}`}>
                        <span>{lbl}</span>{speed === val && <CheckmarkIcon className="w-3.5 h-3.5" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {!isYouTube && (
              <>
                <button onClick={() => skip(-10)} className="px-3 py-1.5 rounded-full bg-[#FAF7F7] hover:bg-slate-100 border border-[#EDE8E8] text-slate-700 text-xs font-bold inline-flex items-center gap-1">
                  <SkipBackIcon className="w-3.5 h-3.5" /> 10s
                </button>
                <button onClick={() => skip(10)} className="px-3 py-1.5 rounded-full bg-[#FAF7F7] hover:bg-slate-100 border border-[#EDE8E8] text-slate-700 text-xs font-bold inline-flex items-center gap-1">
                  10s <SkipForwardIcon className="w-3.5 h-3.5" />
                </button>
              </>
            )}
            {prefs?.defaultPlayer === 'External Player' && activeStream?.url && (
              <button
                onClick={() => nativeOpenExternal(activeStream.url)}
                className="px-3 py-1.5 rounded-full bg-brand-600 text-white text-xs font-bold"
              >
                Open External
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Lecture Info & Action Buttons (Properly Wrapped — Never Clipped) */}
      <div className="ed-card rounded-3xl p-4 sm:p-5 space-y-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-brand-600 truncate">{courseTitle}</p>
          <h1 className="font-extrabold text-base sm:text-lg text-slate-900 leading-snug mt-0.5 break-words">{itemTitle}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!directUrl && (
            <button
              onClick={() => openPdfItem({ id: itemId, title: itemTitle, folder_wise: folderWise })}
              className="px-3.5 py-2 rounded-full bg-brand-50 hover:bg-brand-100 text-brand-600 text-xs font-bold inline-flex items-center gap-1.5 transition"
            >
              <PdfDocIcon className="w-3.5 h-3.5" /> Open PDF
            </button>
          )}
          <button
            onClick={() => markWatched(itemId, { source, sessionId, courseId, courseTitle, itemId, itemTitle, folderWise, ytFlag, directUrl, playlist, attachedPdfs, returnRoute })}
            className={`px-3.5 py-2 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition ${
              isWatched ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            <CheckmarkIcon className="w-3.5 h-3.5" /> {isWatched ? 'Completed' : 'Mark Watched'}
          </button>
          {nextItem && (
            <button onClick={() => openLecture(nextItem)} className="px-4 py-2 rounded-full bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold transition">
              Next Lecture
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Folder Lectures & PDFs Panel */}
      <div className="ed-card rounded-3xl overflow-hidden">
        <button
          type="button"
          onClick={() => setFolderOpen((v) => !v)}
          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#FAF7F7] transition"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-brand-50 text-brand-600 flex items-center justify-center shrink-0">
              <FolderIcon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="font-extrabold text-sm text-slate-900 truncate">Folder Lectures ({totalFolderItems})</p>
              <p className="text-[11px] text-slate-500">{playlist.length} videos • {attachedPdfs.length} PDFs</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF7F7] border border-[#EDE8E8] text-xs font-bold text-slate-700 shrink-0">
            <span>{folderOpen ? 'Collapse' : 'Expand'}</span>
            <ChevronDownIcon className={`w-3.5 h-3.5 transition-transform duration-200 ${folderOpen ? 'rotate-180' : ''}`} />
          </span>
        </button>

        <div className={`grid transition-all duration-300 ease-out ${folderOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
          <div className="overflow-hidden">
            <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-3">
              <div className="inline-flex bg-[#F5F0F0] p-1 rounded-full text-xs font-bold">
                <button onClick={() => setFolderTab('videos')} className={`px-4 py-1.5 rounded-full transition ${folderTab === 'videos' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}>Videos ({playlist.length})</button>
                <button onClick={() => setFolderTab('pdfs')} className={`px-4 py-1.5 rounded-full transition ${folderTab === 'pdfs' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'}`}>PDFs ({attachedPdfs.length})</button>
              </div>
              <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                {folderTab === 'videos' ? (
                  playlist.length ? playlist.map((lec) => {
                    const active = String(lec.id) === String(itemId);
                    const done = watchedIds.includes(String(lec.id));
                    return (
                      <button key={lec.id} onClick={() => openLecture(lec)} className={`w-full p-3 rounded-2xl text-left flex items-center justify-between gap-2.5 transition ${active ? 'bg-brand-50 border border-brand-200' : 'hover:bg-slate-50 border border-transparent'}`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
                            <VideoPlayIcon className="w-3.5 h-3.5 ml-0.5" />
                          </span>
                          <span className={`text-xs sm:text-sm font-bold truncate ${active ? 'text-brand-700' : 'text-slate-800'}`}>{lec.title}</span>
                        </div>
                        {done && <CheckmarkIcon className="w-4 h-4 text-emerald-500 shrink-0" />}
                      </button>
                    );
                  }) : <p className="text-xs text-slate-400 p-4 text-center">No additional lectures in this folder.</p>
                ) : (
                  attachedPdfs.length ? attachedPdfs.map((pdf) => (
                    <button key={pdf.id} onClick={() => openPdfItem(pdf)} className="w-full p-3 rounded-2xl hover:bg-slate-50 text-left flex items-center justify-between gap-2.5 transition">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-rose-50 text-brand-600 flex items-center justify-center shrink-0"><PdfDocIcon className="w-4 h-4" /></span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800 truncate">{pdf.title}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-brand-50 text-brand-600 text-[10px] font-bold shrink-0">Open</span>
                    </button>
                  )) : <p className="text-xs text-slate-400 p-4 text-center">No attached PDFs in this folder.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

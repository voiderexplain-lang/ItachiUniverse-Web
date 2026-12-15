import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import {
  ArrowLeft,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  ShieldCheck,
  Settings,
  Gauge,
  PictureInPicture2,
  Loader2,
  Check,
} from "lucide-react";
import { fmtDur } from "../api.js";

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

export default function VideoPreviewModal({ video, onClose }) {
  const containerRef = useRef(null);
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const hideTimerRef = useRef(null);
  const resumeTimeRef = useRef(0);

  const playableStreams = useMemo(() => {
    if (!video) return [];
    const list = Array.isArray(video.streams) ? video.streams.filter((s) => s && s.url) : [];
    if (list.length > 0) return list;
    if (video.url) {
      return [
        {
          label: video.kind === "hls" ? "Auto (HLS)" : "Default",
          url: video.url,
          kind: video.kind || "video",
          has_audio: true,
        },
      ];
    }
    return [];
  }, [video]);

  const defaultIdx = useMemo(() => {
    if (playableStreams.length === 0) return 0;
    const hlsIdx = playableStreams.findIndex(
      (s) => s.kind === "hls" || String(s.url).toLowerCase().includes(".m3u8")
    );
    if (hlsIdx >= 0) return hlsIdx;
    const combinedIdx = playableStreams.findIndex((s) => s.has_audio !== false);
    return combinedIdx >= 0 ? combinedIdx : 0;
  }, [playableStreams]);

  const [streamIdx, setStreamIdx] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [playing, setPlaying] = useState(false);
  const [buffering, setBuffering] = useState(true);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(null); // null | "quality" | "speed"
  const [seekToast, setSeekToast] = useState("");
  const [playerErr, setPlayerErr] = useState("");

  useEffect(() => {
    setStreamIdx(defaultIdx);
    setSpeed(1);
    setPlayerErr("");
    setMenuOpen(null);
    resumeTimeRef.current = 0;
  }, [video, defaultIdx]);

  const activeStream = playableStreams[streamIdx] || playableStreams[0] || null;
  const activeLabel =
    activeStream?.label ||
    activeStream?.quality ||
    (activeStream?.height ? `${activeStream.height}p` : "Auto");

  const needsSeparateAudio = Boolean(
    activeStream && activeStream.has_audio === false && video?.audioUrl
  );

  const scheduleHideControls = useCallback(() => {
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        setShowControls(false);
        setMenuOpen(null);
      }
    }, 3200);
  }, []);

  const revealControls = useCallback(() => {
    setShowControls(true);
    scheduleHideControls();
  }, [scheduleHideControls]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    if (!activeStream?.url || !videoRef.current) return;
    const el = videoRef.current;
    const aud = audioRef.current;
    let hls = null;
    setPlayerErr("");
    setBuffering(true);

    const u = activeStream.url;
    const isHls =
      activeStream.kind === "hls" ||
      u.toLowerCase().includes(".m3u8") ||
      u.includes("/dl/hls/") ||
      u.includes("kind=hls");

    const restorePos = () => {
      if (resumeTimeRef.current > 0) {
        try {
          el.currentTime = resumeTimeRef.current;
          if (needsSeparateAudio && aud) aud.currentTime = resumeTimeRef.current;
        } catch {
          // ignore
        }
      }
      el.playbackRate = speed;
      if (needsSeparateAudio && aud) aud.playbackRate = speed;
      el.play().catch(() => {});
    };

    if (needsSeparateAudio && aud) {
      aud.src = video.audioUrl;
      aud.load();
    }

    if (isHls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 25, maxMaxBufferLength: 50, enableWorker: true });
      hls.loadSource(u);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, restorePos);
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data?.fatal) {
          setBuffering(false);
          setPlayerErr("Stream could not load. Try switching quality.");
        }
      });
    } else {
      el.src = u;
      el.addEventListener("loadedmetadata", restorePos, { once: true });
    }

    const onPlay = () => {
      setPlaying(true);
      setBuffering(false);
      scheduleHideControls();
      if (needsSeparateAudio && aud) {
        aud.currentTime = el.currentTime;
        aud.playbackRate = el.playbackRate;
        aud.play().catch(() => {});
      }
    };
    const onPause = () => {
      setPlaying(false);
      setShowControls(true);
      if (needsSeparateAudio && aud) aud.pause();
    };
    const onWaiting = () => setBuffering(true);
    const onPlaying = () => setBuffering(false);
    const onCanPlay = () => setBuffering(false);
    const onTimeUpdate = () => {
      setCurrentTime(el.currentTime || 0);
      if (el.duration && isFinite(el.duration)) setDuration(el.duration);
      if (el.buffered && el.buffered.length > 0) {
        setBufferedEnd(el.buffered.end(el.buffered.length - 1));
      }
    };
    const onSeeked = () => {
      if (needsSeparateAudio && aud) aud.currentTime = el.currentTime;
    };
    const onVol = () => {
      setMuted(el.muted || el.volume === 0);
      if (needsSeparateAudio && aud) {
        aud.volume = el.volume;
        aud.muted = el.muted;
      }
    };

    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("waiting", onWaiting);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("canplay", onCanPlay);
    el.addEventListener("timeupdate", onTimeUpdate);
    el.addEventListener("loadedmetadata", onTimeUpdate);
    el.addEventListener("seeked", onSeeked);
    el.addEventListener("volumechange", onVol);

    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("waiting", onWaiting);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("canplay", onCanPlay);
      el.removeEventListener("timeupdate", onTimeUpdate);
      el.removeEventListener("loadedmetadata", onTimeUpdate);
      el.removeEventListener("seeked", onSeeked);
      el.removeEventListener("volumechange", onVol);
      if (hls) hls.destroy();
      el.pause();
      el.removeAttribute("src");
      el.load();
      if (aud) {
        aud.pause();
        aud.removeAttribute("src");
        aud.load();
      }
    };
  }, [activeStream, needsSeparateAudio, video?.audioUrl, scheduleHideControls]);

  function togglePlay() {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
    revealControls();
  }

  function seekBy(delta) {
    const el = videoRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(duration || el.duration || 0, (el.currentTime || 0) + delta));
    el.currentTime = next;
    setCurrentTime(next);
    setSeekToast(delta > 0 ? `+${delta}s` : `${delta}s`);
    setTimeout(() => setSeekToast(""), 650);
    revealControls();
  }

  function handleScrub(e) {
    const val = Number(e.target.value);
    if (!videoRef.current || !isFinite(val)) return;
    videoRef.current.currentTime = val;
    setCurrentTime(val);
    revealControls();
  }

  function toggleMute() {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    revealControls();
  }

  function applySpeed(next) {
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
    setMenuOpen(null);
    revealControls();
  }

  function handleSwitchQuality(nextIdx) {
    if (videoRef.current) {
      resumeTimeRef.current = videoRef.current.currentTime || 0;
    }
    setStreamIdx(nextIdx);
    setMenuOpen(null);
    revealControls();
  }

  async function toggleFullscreen() {
    const box = containerRef.current;
    if (!box) return;
    try {
      if (!document.fullscreenElement) {
        await box.requestFullscreen();
        if (window.screen?.orientation?.lock) {
          window.screen.orientation.lock("landscape").catch(() => {});
        }
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback for iOS Safari
      if (videoRef.current?.webkitEnterFullscreen) {
        videoRef.current.webkitEnterFullscreen();
      }
    }
  }

  async function togglePiP() {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (videoRef.current?.requestPictureInPicture) {
        await videoRef.current.requestPictureInPicture();
      }
    } catch {
      // ignore
    }
  }

  if (!video) return null;

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPct = duration > 0 ? Math.min(100, (bufferedEnd / duration) * 100) : 0;

  return (
    <div className="watch-screen" onContextMenu={(e) => e.preventDefault()}>
      {/* Clean Top Bar */}
      <header className="top-app-bar" style={{ gap: 10 }}>
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{video.title || "Lecture Player"}</h2>
          <div className="sub" style={{ fontSize: 11.5 }}>
            {video.encrypted ? "AES-256 Encrypted Stream" : "Protected Web Player"}
          </div>
        </div>
        <span className="badge teal" style={{ flexShrink: 0 }}>
          <ShieldCheck size={12} /> {activeLabel}
        </span>
      </header>

      <div className="watch-body">
        {/* 16:9 Cinema Video Frame */}
        <div
          ref={containerRef}
          className={`cinema-box ${isFullscreen ? "is-fs" : ""}`}
          onMouseMove={revealControls}
          onClick={() => {
            if (menuOpen) setMenuOpen(null);
            else if (showControls && playing) setShowControls(false);
            else revealControls();
          }}
        >
          <video
            ref={videoRef}
            className="cinema-video"
            playsInline
            autoPlay
            onContextMenu={(e) => e.preventDefault()}
          />
          {needsSeparateAudio && <audio ref={audioRef} style={{ display: "none" }} />}

          {/* Seek Ripple Toast */}
          {seekToast && <div className="seek-toast">{seekToast}</div>}

          {/* Buffering Spinner */}
          {buffering && (
            <div className="cinema-spinner">
              <Loader2 size={36} className="spin" />
            </div>
          )}

          {/* Custom Glass Controls Overlay */}
          <div
            className={`cinema-overlay ${showControls || !playing ? "visible" : ""}`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Center Transport Buttons */}
            <div className="cinema-center">
              <button
                type="button"
                className="cinema-circle sm"
                onClick={() => seekBy(-10)}
                aria-label="Back 10 seconds"
              >
                <RotateCcw size={20} />
                <span className="seek-num">10</span>
              </button>

              <button
                type="button"
                className="cinema-circle lg"
                onClick={togglePlay}
                aria-label={playing ? "Pause" : "Play"}
              >
                {playing ? <Pause size={26} /> : <Play size={26} style={{ marginLeft: 3 }} />}
              </button>

              <button
                type="button"
                className="cinema-circle sm"
                onClick={() => seekBy(10)}
                aria-label="Forward 10 seconds"
              >
                <RotateCw size={20} />
                <span className="seek-num">10</span>
              </button>
            </div>

            {/* Bottom Seekbar & Toolbar */}
            <div className="cinema-bottom">
              <div className="scrub-wrap">
                <div className="scrub-track">
                  <div className="scrub-buf" style={{ width: `${bufferedPct}%` }} />
                  <div className="scrub-fill" style={{ width: `${progressPct}%` }} />
                </div>
                <input
                  type="range"
                  className="scrub-input"
                  min={0}
                  max={duration || 100}
                  step={0.1}
                  value={currentTime}
                  onChange={handleScrub}
                  aria-label="Seek video"
                />
              </div>

              <div className="cinema-bar">
                <div className="cinema-bar-group">
                  <button type="button" className="cbar-btn" onClick={togglePlay} aria-label="Play/Pause">
                    {playing ? <Pause size={18} /> : <Play size={18} />}
                  </button>
                  <button type="button" className="cbar-btn" onClick={toggleMute} aria-label="Mute">
                    {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                  </button>
                  <span className="cinema-time">
                    {fmtDur(currentTime) || "0:00"} / {fmtDur(duration) || "0:00"}
                  </span>
                </div>

                <div className="cinema-bar-group">
                  <button
                    type="button"
                    className="cbar-pill"
                    onClick={() => setMenuOpen(menuOpen === "speed" ? null : "speed")}
                  >
                    {speed}x
                  </button>

                  {playableStreams.length > 1 && (
                    <button
                      type="button"
                      className="cbar-pill"
                      onClick={() => setMenuOpen(menuOpen === "quality" ? null : "quality")}
                    >
                      <Settings size={13} /> {activeLabel}
                    </button>
                  )}

                  {document.pictureInPictureEnabled && (
                    <button type="button" className="cbar-btn" onClick={togglePiP} aria-label="Picture in Picture">
                      <PictureInPicture2 size={17} />
                    </button>
                  )}

                  <button type="button" className="cbar-btn" onClick={toggleFullscreen} aria-label="Fullscreen">
                    {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
                  </button>
                </div>
              </div>
            </div>

            {/* Glass Popover Menu (Quality / Speed) */}
            {menuOpen && (
              <div className="cinema-popover">
                <div className="popover-title">
                  {menuOpen === "quality" ? "Video Quality" : "Playback Speed"}
                </div>
                {menuOpen === "quality"
                  ? playableStreams.map((st, idx) => {
                      const lbl = st.label || st.quality || (st.height ? `${st.height}p` : `Stream ${idx + 1}`);
                      return (
                        <button
                          key={idx}
                          type="button"
                          className={`popover-item ${streamIdx === idx ? "active" : ""}`}
                          onClick={() => handleSwitchQuality(idx)}
                        >
                          <span>{lbl}</span>
                          {streamIdx === idx && <Check size={14} />}
                        </button>
                      );
                    })
                  : SPEEDS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        className={`popover-item ${speed === sp ? "active" : ""}`}
                        onClick={() => applySpeed(sp)}
                      >
                        <span>{sp === 1 ? "Normal (1x)" : `${sp}x`}</span>
                        {speed === sp && <Check size={14} />}
                      </button>
                    ))}
              </div>
            )}
          </div>
        </div>

        {/* Clean Below-Player Watch Info & Quick Controls */}
        <div className="watch-details">
          {playerErr && <div className="error-box">{playerErr}</div>}

          <div className="card col" style={{ gap: 14 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: "clamp(17px, 3.6vw, 22px)", lineHeight: 1.25 }}>
                {video.title || "Lecture Video"}
              </div>
              <div className="card-meta" style={{ marginTop: 8 }}>
                {video.encrypted && (
                  <span className="badge teal">
                    <ShieldCheck size={12} /> AES-256 Encrypted
                  </span>
                )}
                {duration > 0 && <span className="meta-pill">{fmtDur(duration)}</span>}
                <span className="meta-pill">Speed {speed}x</span>
              </div>
            </div>

            {playableStreams.length > 1 && (
              <>
                <div className="sep" />
                <div className="field">
                  <label>Quick Quality Switch</label>
                  <div className="channel-row">
                    {playableStreams.map((st, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`chip ${streamIdx === idx ? "active" : ""}`}
                        onClick={() => handleSwitchQuality(idx)}
                      >
                        {st.label || st.quality || (st.height ? `${st.height}p` : `Stream ${idx + 1}`)}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <div className="sep" />
            <div className="field">
              <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                <Gauge size={13} /> Playback Speed
              </label>
              <div className="channel-row">
                {SPEEDS.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`chip ${speed === sp ? "active" : ""}`}
                    onClick={() => applySpeed(sp)}
                  >
                    {sp}x
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

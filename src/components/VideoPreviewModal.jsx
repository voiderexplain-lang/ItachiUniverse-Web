import React, { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { ArrowLeft, ShieldCheck, Gauge, Layers } from "lucide-react";

const SPEEDS = [0.75, 1, 1.25, 1.5, 1.75, 2];

export default function VideoPreviewModal({ video, onClose }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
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
  const [playerErr, setPlayerErr] = useState("");

  useEffect(() => {
    setStreamIdx(defaultIdx);
    setSpeed(1);
    setPlayerErr("");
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

  useEffect(() => {
    if (!activeStream?.url || !videoRef.current) return;
    const el = videoRef.current;
    const aud = audioRef.current;
    let hls = null;
    setPlayerErr("");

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
          setPlayerErr("Stream failed to load. Try switching quality below.");
        }
      });
    } else {
      el.src = u;
      el.addEventListener("loadedmetadata", restorePos, { once: true });
    }

    const onPlay = () => {
      if (needsSeparateAudio && aud) {
        aud.currentTime = el.currentTime;
        aud.playbackRate = el.playbackRate;
        aud.play().catch(() => {});
      }
    };
    const onPause = () => {
      if (needsSeparateAudio && aud) aud.pause();
    };
    const onSeeked = () => {
      if (needsSeparateAudio && aud) aud.currentTime = el.currentTime;
    };
    const onRate = () => {
      if (needsSeparateAudio && aud) aud.playbackRate = el.playbackRate;
    };
    const onVol = () => {
      if (needsSeparateAudio && aud) {
        aud.volume = el.volume;
        aud.muted = el.muted;
      }
    };

    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("seeked", onSeeked);
    el.addEventListener("ratechange", onRate);
    el.addEventListener("volumechange", onVol);

    return () => {
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("seeked", onSeeked);
      el.removeEventListener("ratechange", onRate);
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
  }, [activeStream, needsSeparateAudio, video?.audioUrl]);

  function handleSwitchQuality(nextIdx) {
    if (videoRef.current) {
      resumeTimeRef.current = videoRef.current.currentTime || 0;
    }
    setStreamIdx(nextIdx);
  }

  function applySpeed(next) {
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  if (!video) return null;

  return (
    <div className="watch-screen" onContextMenu={(e) => e.preventDefault()}>
      {/* Top Bar */}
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
        {/* Top 16:9 Player Frame — Native Controls cleanly positioned, ZERO empty black void */}
        <div className="cinema-box">
          <video
            ref={videoRef}
            className="cinema-video"
            controls
            playsInline
            autoPlay
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
          />
          {needsSeparateAudio && <audio ref={audioRef} style={{ display: "none" }} />}
        </div>

        {/* Clean Below-Player Details, Quality & Speed Panel */}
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
                <span className="meta-pill">{activeLabel}</span>
                <span className="meta-pill">Speed {speed}x</span>
              </div>
            </div>

            {playableStreams.length > 1 && (
              <>
                <div className="sep" />
                <div className="field">
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                    <Layers size={13} /> Video Quality
                  </label>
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

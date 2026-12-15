import React, { useEffect, useMemo, useRef, useState } from "react";
import Hls from "hls.js";
import { ArrowLeft, ShieldCheck, Gauge, Layers } from "lucide-react";

const SPEEDS = [1, 1.25, 1.5, 1.75, 2];

export default function VideoPreviewModal({ video, onClose }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);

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

  // Prefer HLS or combined audio+video stream by default for smoothest web playback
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
  const resumeTimeRef = useRef(0);

  useEffect(() => {
    setStreamIdx(defaultIdx);
    setSpeed(1);
    setPlayerErr("");
    resumeTimeRef.current = 0;
  }, [video, defaultIdx]);

  const activeStream = playableStreams[streamIdx] || playableStreams[0] || null;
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
      hls = new Hls({
        maxBufferLength: 25,
        maxMaxBufferLength: 50,
        enableWorker: true,
      });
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

    // Sync separate audio element when playing video-only DASH quality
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

  function handleCycleSpeed() {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
    if (audioRef.current) audioRef.current.playbackRate = next;
  }

  if (!video) return null;

  return (
    <div className="video-screen" onContextMenu={(e) => e.preventDefault()}>
      <header className="top-app-bar" style={{ gap: 10 }}>
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{video.title || "Video Player"}</h2>
          <div className="sub" style={{ fontSize: 11.5, display: "flex", alignItems: "center", gap: 6 }}>
            {video.encrypted ? (
              <span style={{ color: "var(--teal)", fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 4 }}>
                <ShieldCheck size={12} /> Encrypted Stream Player
              </span>
            ) : (
              <span>Protected Web Player</span>
            )}
          </div>
        </div>
        <button className="btn xs soft" onClick={handleCycleSpeed} title="Playback Speed">
          <Gauge size={13} /> {speed}x
        </button>
      </header>

      <div className="video-stage" style={{ flexDirection: "column", gap: 12 }}>
        <video
          ref={videoRef}
          controls
          playsInline
          autoPlay
          controlsList="nodownload noplaybackrate"
          disablePictureInPicture={false}
          onContextMenu={(e) => e.preventDefault()}
        />
        {needsSeparateAudio && <audio ref={audioRef} style={{ display: "none" }} />}

        {playerErr && (
          <div className="error-box" style={{ maxWidth: 520, width: "100%" }}>
            {playerErr}
          </div>
        )}
      </div>

      {/* Quality Selector Bar */}
      {playableStreams.length > 1 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            flexWrap: "wrap",
            padding: "10px 16px",
            background: "var(--bg-elev)",
            borderTop: "1px solid var(--border)",
          }}
        >
          <span
            className="sub"
            style={{ fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <Layers size={13} /> Quality:
          </span>
          {playableStreams.map((st, idx) => (
            <button
              key={idx}
              type="button"
              className={`chip ${streamIdx === idx ? "active" : ""}`}
              style={{ padding: "5px 11px", fontSize: 11.5 }}
              onClick={() => handleSwitchQuality(idx)}
            >
              {st.label || st.quality || (st.height ? `${st.height}p` : `Stream ${idx + 1}`)}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

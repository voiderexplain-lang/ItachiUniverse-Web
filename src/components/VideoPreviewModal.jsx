import React, { useEffect, useRef } from "react";
import Hls from "hls.js";
import { ArrowLeft, ExternalLink } from "lucide-react";

function extractYoutubeId(url) {
  if (!url) return "";
  const m = String(url).match(
    /(?:youtube\.com\/(?:watch\?.*v=|embed\/|live\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/i
  );
  return m ? m[1] : "";
}

export default function VideoPreviewModal({ video, onClose }) {
  const videoRef = useRef(null);
  const ytId = video?.url ? extractYoutubeId(video.url) : "";

  useEffect(() => {
    if (!video || !video.url || ytId || !videoRef.current) return;
    const el = videoRef.current;
    let hls = null;
    const isHls =
      video.kind === "hls" ||
      video.url.toLowerCase().includes(".m3u8") ||
      video.url.includes("/dl/hls/");

    if (isHls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 25, maxMaxBufferLength: 50 });
      hls.loadSource(video.url);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, () => el.play().catch(() => {}));
    } else {
      el.src = video.url;
      el.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [video, ytId]);

  if (!video) return null;

  return (
    <div className="video-screen">
      <header className="top-app-bar">
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{video.title || "Video Player"}</h2>
          <div className="sub" style={{ fontSize: 11.5 }}>
            {ytId ? "YouTube Free Player" : "In-Browser Video Player"}
          </div>
        </div>
        <a
          className="btn xs soft"
          href={video.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={13} /> Open
        </a>
      </header>

      <div className="video-stage">
        {ytId ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`}
            title={video.title || "Video"}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            style={{
              width: "100%",
              maxWidth: 960,
              aspectRatio: "16 / 9",
              border: 0,
              borderRadius: 14,
              background: "#000",
            }}
          />
        ) : (
          <video ref={videoRef} controls playsInline autoPlay />
        )}
      </div>
    </div>
  );
}

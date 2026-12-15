import React, { useEffect, useRef } from "react";
import Hls from "hls.js";
import { ArrowLeft } from "lucide-react";

export default function VideoPreviewModal({ video, onClose }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (!video || !video.url || !videoRef.current) return;
    const el = videoRef.current;
    let hls = null;
    const isHls =
      video.kind === "hls" ||
      video.url.toLowerCase().includes(".m3u8") ||
      video.url.includes("/dl/hls/");

    if (isHls && Hls.isSupported()) {
      hls = new Hls({ maxBufferLength: 20, maxMaxBufferLength: 40 });
      hls.loadSource(video.url);
      hls.attachMedia(el);
      hls.on(Hls.Events.MANIFEST_PARSED, () => el.play().catch(() => {}));
    } else {
      el.src = video.url;
      el.play().catch(() => {});
    }

    return () => {
      if (hls) hls.destroy();
    };
  }, [video]);

  if (!video) return null;

  return (
    <div className="pdf-screen">
      <header className="top-app-bar">
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{video.title || "Video Preview"}</h2>
          <div className="sub">Online Stream Preview</div>
        </div>
      </header>
      <div
        style={{
          flex: 1,
          background: "#000",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <video
          ref={videoRef}
          controls
          playsInline
          autoPlay
          style={{ width: "100%", maxHeight: "82dvh", background: "#000" }}
        />
      </div>
    </div>
  );
}

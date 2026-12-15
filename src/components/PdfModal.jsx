import React, { useMemo, useState } from "react";
import { ArrowLeft, Download, ExternalLink, RefreshCw } from "lucide-react";

function getDrivePreviewUrl(rawUrl) {
  const m1 = rawUrl.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/i);
  if (m1) return `https://drive.google.com/file/d/${m1[1]}/preview`;
  const m2 = rawUrl.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/i);
  if (m2) return `https://drive.google.com/file/d/${m2[1]}/preview`;
  const m3 = rawUrl.match(/drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/i);
  if (m3) return `https://drive.google.com/file/d/${m3[1]}/preview`;
  return "";
}

export default function PdfModal({ pdf, onClose }) {
  const [viewerMode, setViewerMode] = useState("auto"); // "auto" | "native" | "gview"

  const embedInfo = useMemo(() => {
    if (!pdf?.url) return { src: "", label: "" };
    const url = pdf.url;
    const drivePreview = getDrivePreviewUrl(url);

    if (viewerMode === "native") {
      return { src: url, label: "Direct Viewer" };
    }
    if (viewerMode === "gview") {
      return {
        src: `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(url)}`,
        label: "Google Viewer",
      };
    }
    // Auto mode: Drive preview if Google Drive, else direct PDF embed (works best for backend streams)
    if (drivePreview) {
      return { src: drivePreview, label: "Drive Preview" };
    }
    return {
      src: `https://mozilla.github.io/pdf.js/web/viewer.html?file=${encodeURIComponent(url)}`,
      label: "PDF.js Reader",
    };
  }, [pdf, viewerMode]);

  if (!pdf) return null;

  return (
    <div className="pdf-screen">
      <header className="top-app-bar" style={{ gap: 8 }}>
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{pdf.title || "PDF Notes"}</h2>
          <div className="sub" style={{ fontSize: 11.5 }}>{embedInfo.label}</div>
        </div>
        <button
          className="btn xs soft"
          onClick={() =>
            setViewerMode((m) => (m === "auto" ? "native" : m === "native" ? "gview" : "auto"))
          }
          title="Switch PDF Viewer Engine"
        >
          <RefreshCw size={13} /> Switch
        </button>
        <a
          className="btn xs"
          href={pdf.url}
          target="_blank"
          rel="noopener noreferrer"
          title="Open or Save PDF"
        >
          <Download size={13} /> Open
        </a>
      </header>

      <iframe
        key={embedInfo.src}
        className="pdf-frame"
        src={embedInfo.src}
        title={pdf.title || "PDF Notes"}
        allow="fullscreen"
      />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "8px 14px",
          background: "var(--bg-elev)",
          borderTop: "1px solid var(--border)",
          fontSize: 12,
        }}
      >
        <span className="sub">Preview blank? Tap Switch or Open directly.</span>
        <a
          className="btn xs soft"
          href={pdf.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={12} /> Open in Browser
        </a>
      </div>
    </div>
  );
}

import React from "react";
import { ArrowLeft, Download } from "lucide-react";

export default function PdfModal({ pdf, onClose }) {
  if (!pdf) return null;
  const viewerUrl = `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(pdf.url)}`;
  return (
    <div className="pdf-screen">
      <header className="top-app-bar">
        <button className="icon-btn" onClick={onClose} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{pdf.title || "PDF Notes"}</h2>
          <div className="sub">Online PDF Reader</div>
        </div>
        <a className="btn sm soft" href={pdf.url} target="_blank" rel="noopener noreferrer">
          <Download size={14} /> Save
        </a>
      </header>
      <iframe className="pdf-frame" src={viewerUrl} title={pdf.title || "PDF"} allow="fullscreen" />
    </div>
  );
}

import React from "react";
import { ExternalLink, Download } from "lucide-react";

export default function AboutPage({ about, onOpenApkPopup }) {
  const links = (about && Array.isArray(about.links) ? about.links : []).filter((l) => l && l.url);

  return (
    <div>
      <div className="page-head">
        <h1>About</h1>
      </div>

      <div className="card col">
        <div style={{ fontWeight: 800, fontSize: 18 }}>
          {about?.name || "Itachi Universe"}
        </div>
        <div className="sub" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
          {about?.bio || "Official study platform for batches, notes, lectures, and media tools."}
        </div>
        <div className="sep" />
        <button
          className="btn sm"
          style={{ alignSelf: "flex-start" }}
          onClick={() =>
            onOpenApkPopup({
              title: "Itachi Universe Official Android App",
              lectureId: null,
              hasPdf: false,
            })
          }
        >
          <Download size={14} /> Download Official Android App (APK)
        </button>
      </div>

      {links.length > 0 && (
        <>
          <div className="section-title">Connect With Us</div>
          <div className="card col">
            {links.map((l, i) => (
              <a
                key={i}
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className="row"
                style={{
                  justifyContent: "space-between",
                  padding: "10px 4px",
                  borderBottom: i < links.length - 1 ? "1px solid var(--border)" : "none",
                  color: "var(--text)",
                  fontWeight: 600,
                }}
              >
                <span>{l.label || l.title || l.url}</span>
                <ExternalLink size={16} style={{ color: "var(--primary)" }} />
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

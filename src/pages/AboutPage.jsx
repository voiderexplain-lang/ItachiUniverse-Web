import React from "react";
import { ExternalLink, Download, Sparkles } from "lucide-react";

export default function AboutPage({ about, onOpenApkPopup }) {
  const rawName = (about?.name || "").trim();
  const displayName =
    rawName && rawName.toLowerCase() !== "user" ? rawName : "Itachi Universe";
  const tagline = (about?.tagline || about?.bio || "").trim();
  const photo = (about?.photo || "").trim();
  const sections = Array.isArray(about?.sections) ? about.sections : [];
  const legacyLinks = (Array.isArray(about?.links) ? about.links : []).filter(
    (l) => l && l.url
  );

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div className="page-head-left">
          <h1>About</h1>
        </div>
      </div>

      <div className="card col" style={{ gap: 16 }}>
        <div className="card-row" style={{ alignItems: "center" }}>
          {photo ? (
            <img
              src={photo}
              alt={displayName}
              style={{
                width: 64,
                height: 64,
                borderRadius: 18,
                objectFit: "cover",
                border: "1px solid var(--border-strong)",
                flexShrink: 0,
              }}
            />
          ) : (
            <div className="thumb-box thumb-lg">
              <span className="thumb-fallback" style={{ fontSize: 24 }}>
                {displayName.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div className="card-body">
            <div style={{ fontWeight: 800, fontSize: "clamp(18px, 3.6vw, 22px)" }}>
              {displayName}
            </div>
            <div className="sub" style={{ fontSize: 13.5, marginTop: 3 }}>
              {tagline || "Official study platform for batches, notes, lectures, and media tools."}
            </div>
          </div>
        </div>

        <div className="sep" />

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button
            className="btn sm"
            onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
          >
            <Download size={15} /> Download Official Android App (APK)
          </button>
        </div>
      </div>

      {sections.length > 0 && (
        <div className="grid-2">
          {sections.map((sec, idx) => (
            <div key={idx} className="card col">
              {sec.title && (
                <div style={{ fontWeight: 800, fontSize: 15.5, display: "flex", alignItems: "center", gap: 7 }}>
                  <Sparkles size={15} style={{ color: "var(--accent)" }} />
                  {sec.title}
                </div>
              )}
              {sec.body && (
                <div className="sub" style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-line" }}>
                  {sec.body}
                </div>
              )}
              {Array.isArray(sec.links) && sec.links.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
                  {sec.links
                    .filter((l) => l && l.url)
                    .map((l, j) => (
                      <a
                        key={j}
                        className="btn xs soft"
                        href={l.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {l.label || l.title || "Open Link"} <ExternalLink size={12} />
                      </a>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {legacyLinks.length > 0 && (
        <div className="card col">
          <div style={{ fontWeight: 700, fontSize: 15 }}>Official Links</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {legacyLinks.map((l, idx) => (
              <a
                key={idx}
                className="btn sm soft"
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {l.label || l.title || l.url} <ExternalLink size={14} />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

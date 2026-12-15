import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ChevronRight, Play, FileText, Download, RefreshCw } from "lucide-react";
import { fmtDur } from "../api.js";

export default function HomePage({
  mode = "home",
  user,
  appName,
  batches,
  loadingCatalog,
  catalogError,
  announce,
  onReloadCatalog,
  onPlayLecture,
  onOpenPdf,
  onOpenApkPopup,
}) {
  const nav = useNavigate();
  const [query, setQuery] = useState("");

  const searchHits = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits = [];
    for (const b of batches) {
      for (const l of b.lectures || []) if (l.title.toLowerCase().includes(q)) hits.push(l);
      for (const s of b.subjects || []) {
        for (const l of s.lectures || []) if (l.title.toLowerCase().includes(q)) hits.push(l);
        for (const u of s.units || []) {
          for (const l of u.lectures || []) if (l.title.toLowerCase().includes(q)) hits.push(l);
        }
      }
    }
    return hits;
  }, [batches, query]);

  return (
    <div>
      <div className="page-head">
        <div>
          {mode === "home" && (
            <div className="sub">Welcome back, {user?.name || "Student"}</div>
          )}
          <h1>{mode === "library" ? "Batches & Library" : appName || "Itachi Universe"}</h1>
        </div>
        <div className="row">
          <button
            className="btn sm soft"
            onClick={() => onOpenApkPopup({ title: "Itachi Universe Official Android App", lectureId: null, hasPdf: false })}
          >
            <Download size={14} /> Get App
          </button>
          <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
            {user?.is_premium ? "PREMIUM" : "MEMBER"}
          </span>
        </div>
      </div>

      {mode === "home" && (
        <div className="search-wrap">
          <Search size={18} className="search-ic" />
          <input
            className="input"
            placeholder="Search lectures across all batches..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      )}

      {mode === "home" && announce?.text && (
        <div
          className="card"
          style={{
            background: "var(--primary-soft)",
            borderColor: "var(--primary)",
            marginBottom: 14,
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 14 }}>{announce.text}</div>
          {announce.link && (
            <a
              href={announce.link}
              target="_blank"
              rel="noopener noreferrer"
              style={{ fontSize: 12.5, fontWeight: 700, display: "inline-block", marginTop: 6 }}
            >
              Open Link →
            </a>
          )}
        </div>
      )}

      {loadingCatalog && !batches.length ? (
        <div className="card">Loading batches...</div>
      ) : catalogError && !batches.length ? (
        <div className="card col">
          <div className="sub">{catalogError}</div>
          <button className="btn sm" onClick={onReloadCatalog} style={{ alignSelf: "flex-start" }}>
            <RefreshCw size={14} /> Try Again
          </button>
        </div>
      ) : query.trim() ? (
        <div>
          <div className="section-title">Search Results ({searchHits.length})</div>
          {searchHits.length === 0 ? (
            <div className="card sub">No matching lectures found.</div>
          ) : (
            searchHits.map((l) => (
              <div key={l.id} className="lec-card">
                <div className="lec-thumb" onClick={() => onPlayLecture(l)}>
                  {l.thumbnail ? <img src={l.thumbnail} alt="" /> : <Play size={22} />}
                  {l.duration ? <span className="dur-pill">{fmtDur(l.duration)}</span> : null}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>{l.title}</div>
                  <div className="row">
                    {l.has_video && (
                      <button className="btn sm" onClick={() => onPlayLecture(l)}>
                        <Play size={13} /> Play
                      </button>
                    )}
                    {l.has_pdf && (
                      <button className="btn sm outline" onClick={() => onOpenPdf(l.id, l.title)}>
                        <FileText size={13} /> Open PDF
                      </button>
                    )}
                    {l.free && <span className="badge teal">FREE</span>}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      ) : (
        <div>
          <div className="section-title">Batches ({batches.length})</div>
          <div className="grid">
            {batches.map((b) => (
              <button
                key={b.id}
                className="folder-card"
                onClick={() => nav(`/batch/${b.id}`)}
              >
                <div className="folder-thumb">
                  {b.thumbnail ? (
                    <img src={b.thumbnail} alt="" />
                  ) : (
                    (b.title || "B").slice(0, 2).toUpperCase()
                  )}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{b.title}</div>
                  <div className="sub">
                    {(b.subjects || []).length} subjects • {(b.lectures || []).length} lectures
                  </div>
                </div>
                <ChevronRight size={20} style={{ color: "var(--muted)", flexShrink: 0 }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

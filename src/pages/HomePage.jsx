import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  ChevronRight,
  Play,
  FileText,
  Download,
  RefreshCw,
  Megaphone,
  ExternalLink,
  BookOpen,
  X,
} from "lucide-react";
import {
  countBatchLectures,
  fmtDur,
  itemName,
  plural,
} from "../api.js";
import ThumbBadge from "../components/ThumbBadge.jsx";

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
      const bName = itemName(b, "Batch");
      for (const l of b.lectures || []) {
        if (itemName(l).toLowerCase().includes(q)) {
          hits.push({ lecture: l, path: bName });
        }
      }
      for (const s of b.subjects || []) {
        const sName = itemName(s, "Subject");
        for (const l of s.lectures || []) {
          if (itemName(l).toLowerCase().includes(q)) {
            hits.push({ lecture: l, path: `${bName} › ${sName}` });
          }
        }
        for (const u of s.units || []) {
          const uName = itemName(u, "Unit");
          for (const l of u.lectures || []) {
            if (itemName(l).toLowerCase().includes(q)) {
              hits.push({ lecture: l, path: `${bName} › ${sName} › ${uName}` });
            }
          }
        }
      }
    }
    return hits.slice(0, 40);
  }, [query, batches]);

  const greetingName =
    user?.name && user.name.toLowerCase() !== "my device" ? user.name : "Student";

  const totalSubjects = useMemo(
    () => batches.reduce((acc, b) => acc + (b.subjects || []).length, 0),
    [batches]
  );
  const totalLectures = useMemo(
    () => batches.reduce((acc, b) => acc + countBatchLectures(b), 0),
    [batches]
  );

  return (
    <div>
      {/* Clean Responsive Header */}
      <div className="page-head">
        <div className="page-head-left">
          {mode === "home" && <div className="greeting">Welcome back, {greetingName}</div>}
          <h1>{mode === "library" ? "Batches & Library" : appName || "Itachi Universe"}</h1>
        </div>
        <div className="page-head-actions">
          <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
            {user?.is_premium ? "PREMIUM" : "FREE"}
          </span>
          <button
            className="btn xs soft"
            onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
          >
            <Download size={13} /> Get App
          </button>
        </div>
      </div>

      {/* Announcement Banner */}
      {mode === "home" && announce?.text && (
        <div className="announce-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <Megaphone size={17} style={{ color: "var(--accent)", flexShrink: 0 }} />
            <span style={{ fontWeight: 600, wordBreak: "break-word" }}>{announce.text}</span>
          </div>
          {announce.link && (
            <a
              className="btn xs"
              href={announce.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open <ExternalLink size={12} />
            </a>
          )}
        </div>
      )}

      {/* Search Bar (Home) */}
      {mode === "home" && (
        <div className="search-bar">
          <Search size={18} style={{ color: "var(--text-3)", flexShrink: 0 }} />
          <input
            type="text"
            placeholder="Search lectures across all batches..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query && (
            <button
              className="icon-btn"
              style={{ width: 28, height: 28, borderRadius: 999 }}
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* Search Results */}
      {query.trim() ? (
        <div>
          <div className="section-bar">
            <span className="section-label">Search Results ({searchHits.length})</span>
          </div>
          {searchHits.length === 0 ? (
            <div className="card empty-state">
              <Search size={28} style={{ opacity: 0.45 }} />
              <div>No lectures matched “{query}”.</div>
            </div>
          ) : (
            <div className="grid-cards">
              {searchHits.map(({ lecture, path }) => (
                <div key={lecture.id} className="card lecture-card">
                  <div className="lecture-top">
                    <ThumbBadge
                      kind="lecture"
                      item={lecture}
                      label={itemName(lecture, "L")}
                      size="sm"
                      icon={<Play size={16} />}
                    />
                    <div className="card-body">
                      <div className="card-title">{itemName(lecture, "Lecture")}</div>
                      <div className="card-meta">
                        <span>{path}</span>
                        {lecture.duration > 0 && (
                          <span className="meta-pill">{fmtDur(lecture.duration)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="lecture-actions">
                    {lecture.has_video !== false && (
                      <button className="btn sm" onClick={() => onPlayLecture(lecture)}>
                        <Play size={14} /> Play Video
                      </button>
                    )}
                    {lecture.has_pdf && (
                      <button className="btn sm soft" onClick={() => onOpenPdf(lecture)}>
                        <FileText size={14} /> PDF Notes
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* Section Header + Quick Stats */}
          <div className="section-bar">
            <span className="section-label">
              Batches ({batches.length})
              {batches.length > 0 && (
                <span style={{ color: "var(--text-3)", fontWeight: 600, marginLeft: 8 }}>
                  • {plural(totalSubjects, "subject")} • {plural(totalLectures, "lecture")}
                </span>
              )}
            </span>
            <button
              className="btn xs ghost"
              onClick={onReloadCatalog}
              disabled={loadingCatalog}
              title="Refresh batches"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>

          {catalogError && (
            <div className="error-box" style={{ marginBottom: 14 }}>
              {catalogError}
            </div>
          )}

          {loadingCatalog && batches.length === 0 ? (
            <div className="grid-cards">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" />
              ))}
            </div>
          ) : batches.length === 0 ? (
            <div className="card empty-state">
              <BookOpen size={30} style={{ opacity: 0.45 }} />
              <div>No batches available yet.</div>
              <button className="btn sm soft" onClick={onReloadCatalog}>
                <RefreshCw size={14} /> Try Again
              </button>
            </div>
          ) : (
            <div className="grid-cards">
              {batches.map((b) => {
                const title = itemName(b, `Batch #${b.id}`);
                const subjCount = (b.subjects || []).length;
                const lecCount = countBatchLectures(b);
                return (
                  <div
                    key={b.id}
                    className="card interactive"
                    onClick={() => nav(`/batch/${b.id}`)}
                  >
                    <div className="card-row">
                      <ThumbBadge kind="batch" item={b} label={title} size="md" />
                      <div className="card-body">
                        <div className="card-title">{title}</div>
                        <div className="card-meta">
                          <span className="meta-pill">{plural(subjCount, "subject")}</span>
                          <span className="meta-pill">{plural(lecCount, "lecture")}</span>
                        </div>
                      </div>
                      <ChevronRight size={19} style={{ color: "var(--text-3)", flexShrink: 0 }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

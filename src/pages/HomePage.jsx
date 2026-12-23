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
  LogIn,
  Radio,
  ClipboardCheck,
  Bell,
  FolderOpen,
  ScrollText,
  GraduationCap,
} from "lucide-react";
import {
  countBatchLectures,
  fmtDur,
  isDirectRoot,
  itemName,
  plural,
} from "../api.js";
import ThumbBadge from "../components/ThumbBadge.jsx";

const HUB_CARDS = [
  {
    key: "courses",
    title: "Courses",
    badge: "Batches",
    grad: "linear-gradient(135deg, #e53955, #a81d3a)",
    Icon: GraduationCap,
  },
  {
    key: "live",
    title: "Live",
    badge: "Live Classes",
    grad: "linear-gradient(135deg, #ff1744, #d50000)",
    Icon: Radio,
  },
  {
    key: "tests",
    title: "Tests",
    badge: "MCQ & Quiz",
    grad: "linear-gradient(135deg, #0ea5e9, #2563eb)",
    Icon: ClipboardCheck,
  },
  {
    key: "syllabus",
    title: "Syllabus",
    badge: "Branch & Sem",
    grad: "linear-gradient(135deg, #10b981, #047857)",
    Icon: BookOpen,
  },
  {
    key: "notice",
    title: "Notice",
    badge: "Updates",
    grad: "linear-gradient(135deg, #f59e0b, #d97706)",
    Icon: Bell,
  },
  {
    key: "study_material",
    title: "Study Material",
    badge: "Notes & PDFs",
    grad: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
    Icon: FolderOpen,
  },
  {
    key: "pyq",
    title: "PYQ Bank",
    badge: "Past Papers",
    grad: "linear-gradient(135deg, #ec4899, #be185d)",
    Icon: ScrollText,
  },
];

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
      const bName = isDirectRoot(b) ? (b.category || "Direct").toUpperCase() : itemName(b, "Course");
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

  // Library strictly shows Courses (no __direct__ holders, no other categories)
  const libraryBatches = useMemo(
    () =>
      (batches || []).filter(
        (b) => !isDirectRoot(b) && (b.category || "courses").toLowerCase() === "courses"
      ),
    [batches]
  );

  const countForCat = (key) => {
    let fCnt = 0;
    let dCnt = 0;
    for (const b of batches || []) {
      if ((b.category || "courses").toLowerCase() !== key) continue;
      if (isDirectRoot(b)) dCnt += (b.lectures || []).length;
      else fCnt += 1;
    }
    return fCnt + dCnt;
  };

  return (
    <div>
      {/* Clean Responsive Header — Direct Home with Top-Right Live + Login */}
      <div className="page-head">
        <div className="page-head-left">
          {mode === "home" && <div className="greeting">Hello, {greetingName}</div>}
          <h1>{mode === "library" ? "Library" : appName || "Itachi Universe"}</h1>
        </div>
        <div className="page-head-actions">
          <button
            className="live-pill-btn"
            onClick={() => nav("/category/live")}
            title="Live Classes"
          >
            <span className="live-dot" /> LIVE
          </button>
          {!user ? (
            <button className="btn xs" onClick={() => nav("/login")}>
              <LogIn size={13} /> Login
            </button>
          ) : (
            <button
              className="btn xs soft"
              onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
            >
              <Download size={13} /> Get App
            </button>
          )}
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
            placeholder="Search"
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
              <div>No results matched “{query}”.</div>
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
                      icon={lecture.has_video ? <Play size={16} /> : <FileText size={16} />}
                    />
                    <div className="card-body">
                      <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <span>{itemName(lecture, "Lecture")}</span>
                        {lecture.is_new && <span className="new-pill">NEW</span>}
                      </div>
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
      ) : mode === "home" ? (
        <div>
          {/* 7 Study Hub Cards (exact Android App order with Live at #2) */}
          <div className="section-bar">
            <span className="section-label">Explore</span>
            <button
              className="btn xs ghost"
              onClick={() => nav("/category/all")}
            >
              See All
            </button>
          </div>

          {catalogError && (
            <div className="error-box" style={{ marginBottom: 14 }}>
              {catalogError}
            </div>
          )}

          <div className="hub-grid">
            {HUB_CARDS.map(({ key, title, badge, grad, Icon }) => {
              const cnt = countForCat(key);
              return (
                <button
                  key={key}
                  className="hub-card"
                  onClick={() => nav(`/category/${key}`)}
                >
                  <span className="hub-icon" style={{ background: grad }}>
                    <Icon size={22} color="#fff" />
                  </span>
                  <div className="hub-title">{title}</div>
                  <div className="hub-sub">
                    {cnt > 0 ? `${badge} • ${cnt}` : badge}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Download App CTA Banner for Web Visitors */}
          <div className="card" style={{ marginTop: 18, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15 }}>Get the Itachi Universe Android App</div>
              <div className="sub" style={{ fontSize: 12.5 }}>
                Watch HD lectures offline, attempt MCQ tests &amp; read PDFs smoothly.
              </div>
            </div>
            <button
              className="btn sm"
              onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
            >
              <Download size={14} /> Download APK
            </button>
          </div>
        </div>
      ) : (
        <div>
          {/* Library Tab — Strictly Courses Only */}
          <div className="section-bar">
            <span className="section-label">
              Courses ({libraryBatches.length})
            </span>
            <button
              className="btn xs ghost"
              onClick={onReloadCatalog}
              disabled={loadingCatalog}
              title="Refresh courses"
            >
              <RefreshCw size={12} /> Refresh
            </button>
          </div>

          {catalogError && (
            <div className="error-box" style={{ marginBottom: 14 }}>
              {catalogError}
            </div>
          )}

          {loadingCatalog && libraryBatches.length === 0 ? (
            <div className="grid-cards">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="skeleton" />
              ))}
            </div>
          ) : libraryBatches.length === 0 ? (
            <div className="card empty-state">
              <BookOpen size={30} style={{ opacity: 0.45 }} />
              <div>Nothing published yet. Check back soon!</div>
              <button className="btn sm soft" onClick={onReloadCatalog}>
                <RefreshCw size={14} /> Try Again
              </button>
            </div>
          ) : (
            <div className="grid-cards">
              {libraryBatches.map((b) => {
                const title = itemName(b, `Course #${b.id}`);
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
                        <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span>{title}</span>
                          {b.is_new && <span className="new-pill">NEW</span>}
                        </div>
                        <div className="card-meta">
                          <span className="meta-pill">{plural(subjCount, "folder")}</span>
                          <span className="meta-pill">{plural(lecCount, "video")}</span>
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

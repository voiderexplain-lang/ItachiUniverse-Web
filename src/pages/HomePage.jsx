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
  Radio,
  ClipboardCheck,
  Bell,
  FolderOpen,
  ScrollText,
  GraduationCap,
  ArrowUpRight,
  Sparkles,
  Layers,
} from "lucide-react";
import {
  countBatchLectures,
  fmtDur,
  isDirectRoot,
  itemName,
  plural,
  thumbUrl,
} from "../api.js";
import ThumbBadge from "../components/ThumbBadge.jsx";

const HUB_CARDS = [
  {
    key: "courses",
    title: "Courses",
    badge: "Full Sem Batches",
    grad: "linear-gradient(135deg, #ff2e55, #a31032)",
    glow: "rgba(255, 46, 85, 0.22)",
    Icon: GraduationCap,
    featured: true,
  },
  {
    key: "live",
    title: "Live",
    badge: "Live Classes",
    grad: "linear-gradient(135deg, #ff1744, #d50000)",
    glow: "rgba(255, 23, 68, 0.24)",
    Icon: Radio,
    featured: true,
    isLive: true,
  },
  {
    key: "tests",
    title: "Tests",
    badge: "MCQ & Quiz",
    grad: "linear-gradient(135deg, #0ea5e9, #2563eb)",
    glow: "rgba(14, 165, 233, 0.18)",
    Icon: ClipboardCheck,
  },
  {
    key: "syllabus",
    title: "Syllabus",
    badge: "Branch & Sem",
    grad: "linear-gradient(135deg, #10b981, #047857)",
    glow: "rgba(16, 185, 129, 0.18)",
    Icon: BookOpen,
  },
  {
    key: "notice",
    title: "Notice",
    badge: "Updates",
    grad: "linear-gradient(135deg, #f59e0b, #d97706)",
    glow: "rgba(245, 158, 11, 0.18)",
    Icon: Bell,
  },
  {
    key: "study_material",
    title: "Study Material",
    badge: "Notes & PDFs",
    grad: "linear-gradient(135deg, #8b5cf6, #6d28d9)",
    glow: "rgba(139, 92, 246, 0.18)",
    Icon: FolderOpen,
  },
  {
    key: "pyq",
    title: "PYQ Bank",
    badge: "Past Papers",
    grad: "linear-gradient(135deg, #ec4899, #be185d)",
    glow: "rgba(236, 72, 153, 0.18)",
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
      const bName = isDirectRoot(b)
        ? (b.category || "Direct").toUpperCase()
        : itemName(b, "Course");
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
    user?.name && user.name.toLowerCase() !== "my device" ? user.name : null;

  // Library strictly shows Courses (no __direct__ holders, no other categories)
  const libraryBatches = useMemo(
    () =>
      (batches || []).filter(
        (b) =>
          !isDirectRoot(b) &&
          (b.category || "courses").toLowerCase() === "courses"
      ),
    [batches]
  );

  const totalFiles = useMemo(
    () => (batches || []).reduce((acc, b) => acc + countBatchLectures(b), 0),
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
    <div className="neo-home">
      {/* Announcement Banner */}
      {mode === "home" && announce?.text && (
        <div className="neo-announce">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
            <Megaphone size={16} style={{ color: "var(--accent)", flexShrink: 0 }} />
            <span style={{ fontWeight: 600, fontSize: 13.5, wordBreak: "break-word" }}>
              {announce.text}
            </span>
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

      {/* Modern Hero Banner (Home Only) */}
      {mode === "home" && (
        <section className="neo-hero">
          <div className="neo-hero-badge">
            <Sparkles size={13} />
            <span>
              {greetingName
                ? `Welcome back, ${greetingName}`
                : "Polytechnic Study Hub • All Branches"}
            </span>
          </div>
          <h1 className="neo-hero-title">
            Learn Smarter with{" "}
            <span className="neo-grad-text">{appName || "Itachi Universe"}</span>
          </h1>
          <p className="neo-hero-sub">
            Live &amp; recorded lectures, chapter-wise panel PDFs, PYQ papers,
            VVI questions &amp; objective tests — organized in one fast platform.
          </p>

          {/* Integrated Glass Search Bar */}
          <div className="neo-search">
            <Search size={18} style={{ color: "var(--text-3)", flexShrink: 0 }} />
            <input
              type="text"
              placeholder="Search courses, lectures, PDFs..."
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

          <div className="neo-hero-actions">
            <button
              className="neo-btn-primary"
              onClick={() => nav("/category/courses")}
            >
              <Play size={15} /> Explore Courses
            </button>
            <button
              className="neo-btn-glass"
              onClick={() =>
                onOpenApkPopup({ title: "Itachi Universe Android App" })
              }
            >
              <Download size={15} /> Download Android App
            </button>
          </div>

          <div className="neo-hero-stats">
            <div className="neo-stat-pill">
              <Layers size={13} />
              <span>{libraryBatches.length} Courses</span>
            </div>
            <div className="neo-stat-pill">
              <Play size={13} />
              <span>{totalFiles}+ Lectures &amp; PDFs</span>
            </div>
            <div className="neo-stat-pill">
              <ClipboardCheck size={13} />
              <span>PYQ • VVI • Tests</span>
            </div>
          </div>
        </section>
      )}

      {/* Library Header */}
      {mode === "library" && (
        <div className="neo-sec-head" style={{ marginTop: 4 }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 900, margin: 0, letterSpacing: "-0.6px" }}>
              Course Library
            </h1>
            <div className="sub" style={{ fontSize: 13.5, marginTop: 4 }}>
              All structured semester batches &amp; courses
            </div>
          </div>
          <button
            className="btn xs ghost"
            onClick={onReloadCatalog}
            disabled={loadingCatalog}
          >
            <RefreshCw size={13} /> Refresh
          </button>
        </div>
      )}

      {/* Search Results */}
      {query.trim() ? (
        <section style={{ marginTop: 18 }}>
          <div className="neo-sec-head">
            <h2 className="neo-sec-title">Search Results ({searchHits.length})</h2>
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
                        <Play size={14} /> Watch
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
        </section>
      ) : mode === "home" ? (
        <>
          {/* Bento Grid: 7 Study Hub Categories */}
          <section style={{ marginTop: 26 }}>
            <div className="neo-sec-head">
              <h2 className="neo-sec-title">Study Hub</h2>
              <button className="neo-link-btn" onClick={() => nav("/category/all")}>
                View All <ArrowUpRight size={14} />
              </button>
            </div>

            {catalogError && (
              <div className="error-box" style={{ marginBottom: 14 }}>
                {catalogError}
              </div>
            )}

            <div className="neo-bento">
              {HUB_CARDS.map(({ key, title, badge, grad, glow, Icon, featured, isLive }) => {
                const cnt = countForCat(key);
                return (
                  <button
                    key={key}
                    className={`neo-bento-card ${featured ? "featured" : ""}`}
                    style={{ "--card-glow": glow }}
                    onClick={() => nav(`/category/${key}`)}
                  >
                    <div className="neo-bento-top">
                      <span className="neo-bento-icon" style={{ background: grad }}>
                        <Icon size={21} color="#fff" />
                      </span>
                      {isLive ? (
                        <span className="neo-live-tag">
                          <span className="live-dot pulse" /> LIVE
                        </span>
                      ) : cnt > 0 ? (
                        <span className="neo-count-tag">{cnt}</span>
                      ) : (
                        <ArrowUpRight size={16} className="neo-bento-arrow" />
                      )}
                    </div>
                    <div className="neo-bento-title">{title}</div>
                    <div className="neo-bento-sub">{badge}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Featured Courses 16:9 Showcase Right on Home */}
          {libraryBatches.length > 0 && (
            <section style={{ marginTop: 32 }}>
              <div className="neo-sec-head">
                <h2 className="neo-sec-title">Featured Courses</h2>
                <button className="neo-link-btn" onClick={() => nav("/library")}>
                  All Courses <ArrowUpRight size={14} />
                </button>
              </div>

              <div className="neo-course-grid">
                {libraryBatches.slice(0, 6).map((b) => {
                  const title = itemName(b, `Course #${b.id}`);
                  const subjCount = (b.subjects || []).length;
                  const lecCount = countBatchLectures(b);
                  const img = thumbUrl("batch", b);
                  return (
                    <div
                      key={b.id}
                      className="neo-course-card"
                      onClick={() => nav(`/batch/${b.id}`)}
                    >
                      <div className="neo-course-thumb">
                        {img ? (
                          <img src={img} alt={title} loading="lazy" />
                        ) : (
                          <div className="neo-course-fallback">
                            <GraduationCap size={34} />
                          </div>
                        )}
                        {b.is_new && <span className="neo-thumb-badge">NEW</span>}
                      </div>
                      <div className="neo-course-body">
                        <div className="neo-course-title">{title}</div>
                        <div className="neo-course-meta">
                          <span>{plural(subjCount, "subject")}</span>
                          <span>•</span>
                          <span>{plural(lecCount, "video")}</span>
                        </div>
                        <div className="neo-course-cta">
                          <span>Open Course</span>
                          <ChevronRight size={15} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Sleek Android App Promo Card */}
          <section className="neo-app-banner" style={{ marginTop: 32 }}>
            <div className="neo-app-banner-text">
              <div className="neo-app-pill">ANDROID APP</div>
              <h3>Study Offline. Zero Distractions.</h3>
              <p>
                Download lectures offline, attempt interactive MCQ tests, and
                read panel PDFs smoothly in the official Itachi Universe App.
              </p>
            </div>
            <button
              className="neo-btn-primary"
              onClick={() =>
                onOpenApkPopup({ title: "Itachi Universe Android App" })
              }
            >
              <Download size={16} /> Download Latest APK
            </button>
          </section>
        </>
      ) : (
        /* Library Page — 16:9 Course Cards Grid */
        <section style={{ marginTop: 18 }}>
          {catalogError && (
            <div className="error-box" style={{ marginBottom: 14 }}>
              {catalogError}
            </div>
          )}

          {loadingCatalog && libraryBatches.length === 0 ? (
            <div className="neo-course-grid">
              {[1, 2, 3].map((n) => (
                <div key={n} className="skeleton" style={{ height: 220 }} />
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
            <div className="neo-course-grid">
              {libraryBatches.map((b) => {
                const title = itemName(b, `Course #${b.id}`);
                const subjCount = (b.subjects || []).length;
                const lecCount = countBatchLectures(b);
                const img = thumbUrl("batch", b);
                return (
                  <div
                    key={b.id}
                    className="neo-course-card"
                    onClick={() => nav(`/batch/${b.id}`)}
                  >
                    <div className="neo-course-thumb">
                      {img ? (
                        <img src={img} alt={title} loading="lazy" />
                      ) : (
                        <div className="neo-course-fallback">
                          <GraduationCap size={34} />
                        </div>
                      )}
                      {b.is_new && <span className="neo-thumb-badge">NEW</span>}
                    </div>
                    <div className="neo-course-body">
                      <div className="neo-course-title">{title}</div>
                      <div className="neo-course-meta">
                        <span>{plural(subjCount, "subject")}</span>
                        <span>•</span>
                        <span>{plural(lecCount, "video")}</span>
                      </div>
                      <div className="neo-course-cta">
                        <span>Open Course</span>
                        <ChevronRight size={15} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  ChevronRight,
  FileText,
  Play,
  Search,
  CheckCircle2,
  X,
  GraduationCap,
} from "lucide-react";
import {
  apiFetch,
  countBatchLectures,
  fmtDur,
  isDirectRoot,
  itemName,
  plural,
  thumbUrl,
} from "../api.js";
import ThumbBadge from "../components/ThumbBadge.jsx";

const CAT_META = {
  courses: { title: "Courses", sub: "Structured Batches & Courses" },
  live: { title: "Live", sub: "Live & Recorded Sessions" },
  tests: { title: "Tests", sub: "Objective MCQ Quizzes" },
  syllabus: { title: "Syllabus", sub: "Branch & Semester Syllabus" },
  notice: { title: "Notice", sub: "Important Updates & Announcements" },
  study_material: { title: "Study Material", sub: "Chapter Notes & PDFs" },
  pyq: { title: "PYQ Bank", sub: "Previous Year Question Papers" },
  all: { title: "All Courses", sub: "Browse Everything" },
};

export default function CategoryPage({
  batches,
  loadingCatalog,
  onPlayLecture,
  onOpenPdf,
  onOpenApkPopup,
}) {
  const { catKey = "courses" } = useParams();
  const nav = useNavigate();
  const key = String(catKey || "courses").toLowerCase();
  const meta = CAT_META[key] || { title: "Courses", sub: "" };

  const [query, setQuery] = useState("");
  const [directTests, setDirectTests] = useState([]);
  const [loadingTests, setLoadingTests] = useState(false);

  useEffect(() => {
    if (key !== "tests") {
      setDirectTests([]);
      return;
    }
    let alive = true;
    setLoadingTests(true);
    apiFetch("GET", "/study/items")
      .then((res) => {
        if (!alive) return;
        const list = Array.isArray(res?.tests) ? res.tests : [];
        setDirectTests(list);
      })
      .catch(() => {
        if (alive) setDirectTests([]);
      })
      .finally(() => {
        if (alive) setLoadingTests(false);
      });
    return () => {
      alive = false;
    };
  }, [key]);

  const folders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (batches || []).filter((b) => {
      if (isDirectRoot(b)) return false;
      const bCat = (b.category || "courses").toLowerCase();
      if (key !== "all" && bCat !== key) return false;
      if (!q) return true;
      return itemName(b).toLowerCase().includes(q);
    });
  }, [batches, key, query]);

  const directFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out = [];
    for (const b of batches || []) {
      if (!isDirectRoot(b)) continue;
      const bCat = (b.category || "courses").toLowerCase();
      if (key !== "all" && bCat !== key) continue;
      for (const l of b.lectures || []) {
        if (!q || itemName(l).toLowerCase().includes(q)) {
          out.push(l);
        }
      }
    }
    return out;
  }, [batches, key, query]);

  const filteredTests = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return directTests;
    return directTests.filter((t) =>
      String(t.title || "").toLowerCase().includes(q)
    );
  }, [directTests, query]);

  const isEmpty =
    !loadingCatalog &&
    !loadingTests &&
    folders.length === 0 &&
    directFiles.length === 0 &&
    filteredTests.length === 0;

  return (
    <div className="folder-page page-enter">
      <div className="folder-topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div style={{ minWidth: 0, flex: 1 }}>
          <h1 style={{ fontSize: 22, margin: 0 }}>{meta.title}</h1>
          {meta.sub && (
            <div className="sub" style={{ fontSize: 12.5 }}>
              {meta.sub}
            </div>
          )}
        </div>
      </div>

      <div className="search-bar" style={{ marginBottom: 16 }}>
        <Search size={18} style={{ color: "var(--text-3)", flexShrink: 0 }} />
        <input
          type="text"
          placeholder={`Search in ${meta.title}...`}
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

      {isEmpty ? (
        <div className="card empty-state">
          <BookOpen size={30} style={{ opacity: 0.45 }} />
          <div style={{ fontWeight: 700 }}>
            {query.trim() ? "No results found" : `No ${meta.title} yet`}
          </div>
          <div className="sub">
            {query.trim()
              ? "Try another search keyword."
              : "Nothing published yet. Check back soon!"}
          </div>
        </div>
      ) : (
        <div className="stack" style={{ gap: 18 }}>
          {/* Direct Objective Tests */}
          {filteredTests.length > 0 && (
            <div>
              <div className="section-bar">
                <span className="section-label">
                  Objective Tests ({filteredTests.length})
                </span>
              </div>
              <div className="grid-cards">
                {filteredTests.map((t) => (
                  <div
                    key={`t_${t.id}`}
                    className="card interactive"
                    onClick={() =>
                      onOpenApkPopup?.({
                        title: `${t.title} (${t.question_count} Questions) — Attempt in Android App`,
                      })
                    }
                  >
                    <div className="card-row">
                      <span
                        className="avatar-circle"
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 14,
                          background: "rgba(14,165,233,0.16)",
                          color: "#0ea5e9",
                        }}
                      >
                        <CheckCircle2 size={21} />
                      </span>
                      <div className="card-body">
                        <div className="card-title">{t.title}</div>
                        <div className="card-meta">
                          <span className="meta-pill">
                            {plural(t.question_count || 0, "question")}
                          </span>
                          <span className="meta-pill">MCQ Quiz</span>
                        </div>
                      </div>
                      <ChevronRight size={18} style={{ color: "var(--text-3)" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Direct Files (PDF / Video) */}
          {directFiles.length > 0 && (
            <div>
              <div className="section-bar">
                <span className="section-label">
                  Files ({directFiles.length})
                </span>
              </div>
              <div className="grid-cards">
                {directFiles.map((lec) => (
                  <div key={`dl_${lec.id}`} className="card lecture-card">
                    <div className="lecture-top">
                      <ThumbBadge
                        kind="lecture"
                        item={lec}
                        label={itemName(lec, "F")}
                        size="sm"
                        icon={
                          lec.has_video ? <Play size={16} /> : <FileText size={16} />
                        }
                      />
                      <div className="card-body">
                        <div className="card-title" style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span>{itemName(lec, "File")}</span>
                          {lec.is_new && <span className="new-pill">NEW</span>}
                        </div>
                        <div className="card-meta">
                          {lec.has_video && <span className="meta-pill">Video</span>}
                          {lec.has_pdf && <span className="meta-pill">PDF</span>}
                          {lec.free && <span className="meta-pill">FREE</span>}
                          {lec.duration > 0 && (
                            <span className="meta-pill">{fmtDur(lec.duration)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="lecture-actions">
                      {lec.has_video && (
                        <button className="btn sm" onClick={() => onPlayLecture(lec)}>
                          <Play size={14} /> Watch
                        </button>
                      )}
                      {lec.has_pdf && (
                        <button className="btn sm soft" onClick={() => onOpenPdf(lec)}>
                          <FileText size={14} /> Open PDF
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Folders */}
          {folders.length > 0 && (
            <div>
              <div className="section-bar">
                <span className="section-label">
                  Folders ({folders.length})
                </span>
              </div>
              <div className="neo-course-grid">
                {folders.map((b) => {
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
                            <GraduationCap size={32} />
                          </div>
                        )}
                        {b.is_new && <span className="neo-thumb-badge">NEW</span>}
                      </div>
                      <div className="neo-course-body">
                        <div className="neo-course-title">{title}</div>
                        <div className="neo-course-meta">
                          <span>{plural(subjCount, "folder")}</span>
                          <span>•</span>
                          <span>{plural(lecCount, "file")}</span>
                        </div>
                        <div className="neo-course-cta">
                          <span>Open</span>
                          <ChevronRight size={15} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

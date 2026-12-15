import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Home,
  ChevronRight,
  Play,
  FileText,
  FolderOpen,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  countSubjectLectures,
  fmtDur,
  itemName,
  plural,
} from "../api.js";
import ThumbBadge from "../components/ThumbBadge.jsx";

export default function FolderPage({ batches, loadingCatalog, onPlayLecture, onOpenPdf }) {
  const nav = useNavigate();
  const { batchId, subjectId, unitId } = useParams();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [batchId, subjectId, unitId]);

  const batch = batches.find((b) => String(b.id) === String(batchId));
  const subject = subjectId
    ? (batch?.subjects || []).find((s) => String(s.id) === String(subjectId))
    : null;
  const unit = unitId
    ? (subject?.units || []).find((u) => String(u.id) === String(unitId))
    : null;

  const current = unit || subject || batch;
  const title = current ? itemName(current, "Folder") : loadingCatalog ? "Loading..." : "Not Found";
  const subtitle = unit
    ? `${itemName(batch, "Batch")} • ${itemName(subject, "Subject")}`
    : subject
    ? itemName(batch, "Batch")
    : "Batch Overview";

  const subjects = !subject && batch ? batch.subjects || [] : [];
  const units = subject && !unit ? subject.units || [] : [];
  const lectures = current ? current.lectures || [] : [];

  function handleBack() {
    if (unitId) nav(`/batch/${batchId}/subject/${subjectId}`);
    else if (subjectId) nav(`/batch/${batchId}`);
    else nav("/");
  }

  return (
    <div className="folder-page page-enter">
      <header className="top-app-bar">
        <button className="icon-btn" onClick={handleBack} aria-label="Go Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{title}</h2>
          <div className="sub" style={{ fontSize: 12 }}>{subtitle}</div>
        </div>
        <button className="icon-btn" onClick={() => nav("/")} aria-label="Home">
          <Home size={18} />
        </button>
      </header>

      <div className="folder-content">
        {/* Interactive Breadcrumbs */}
        <div className="breadcrumbs">
          <button className="crumb-btn" onClick={() => nav("/")}>Home</button>
          {batch && (
            <>
              <ChevronRight size={14} />
              <button
                className="crumb-btn"
                onClick={() => nav(`/batch/${batch.id}`)}
                style={!subject ? { color: "var(--accent)", borderColor: "var(--accent-glow)" } : undefined}
              >
                {itemName(batch, "Batch")}
              </button>
            </>
          )}
          {subject && (
            <>
              <ChevronRight size={14} />
              <button
                className="crumb-btn"
                onClick={() => nav(`/batch/${batch.id}/subject/${subject.id}`)}
                style={!unit ? { color: "var(--accent)", borderColor: "var(--accent-glow)" } : undefined}
              >
                {itemName(subject, "Subject")}
              </button>
            </>
          )}
          {unit && (
            <>
              <ChevronRight size={14} />
              <span
                className="crumb-btn"
                style={{ color: "var(--accent)", borderColor: "var(--accent-glow)", cursor: "default" }}
              >
                {itemName(unit, "Unit")}
              </span>
            </>
          )}
        </div>

        {loadingCatalog && !current ? (
          <div className="grid-cards">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="skeleton" />
            ))}
          </div>
        ) : !current ? (
          <div className="card empty-state">
            <FolderOpen size={30} style={{ opacity: 0.45 }} />
            <div>This folder could not be found.</div>
            <button className="btn sm soft" onClick={() => nav("/")}>
              Back to Home
            </button>
          </div>
        ) : (
          <>
            {/* Subjects Grid */}
            {subjects.length > 0 && (
              <div>
                <div className="section-bar" style={{ marginTop: 4 }}>
                  <span className="section-label">Subjects ({subjects.length})</span>
                </div>
                <div className="grid-cards">
                  {subjects.map((s) => {
                    const sName = itemName(s, `Subject #${s.id}`);
                    const uCount = (s.units || []).length;
                    const lCount = countSubjectLectures(s);
                    return (
                      <div
                        key={s.id}
                        className="card interactive"
                        onClick={() => nav(`/batch/${batch.id}/subject/${s.id}`)}
                      >
                        <div className="card-row">
                          <ThumbBadge kind="subject" item={s} label={sName} size="md" />
                          <div className="card-body">
                            <div className="card-title">{sName}</div>
                            <div className="card-meta">
                              {uCount > 0 && <span className="meta-pill">{plural(uCount, "unit")}</span>}
                              <span className="meta-pill">{plural(lCount, "lecture")}</span>
                            </div>
                          </div>
                          <ChevronRight size={19} style={{ color: "var(--text-3)", flexShrink: 0 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Units Grid */}
            {units.length > 0 && (
              <div>
                <div className="section-bar" style={{ marginTop: subjects.length ? 22 : 4 }}>
                  <span className="section-label">Units / Chapters ({units.length})</span>
                </div>
                <div className="grid-cards">
                  {units.map((u) => {
                    const uName = itemName(u, `Unit #${u.id}`);
                    const lCount = (u.lectures || []).length;
                    return (
                      <div
                        key={u.id}
                        className="card interactive"
                        onClick={() => nav(`/batch/${batch.id}/subject/${subject.id}/unit/${u.id}`)}
                      >
                        <div className="card-row">
                          <ThumbBadge kind="unit" item={u} label={uName} size="md" />
                          <div className="card-body">
                            <div className="card-title">{uName}</div>
                            <div className="card-meta">
                              <span className="meta-pill">{plural(lCount, "lecture")}</span>
                            </div>
                          </div>
                          <ChevronRight size={19} style={{ color: "var(--text-3)", flexShrink: 0 }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Lectures Grid */}
            {lectures.length > 0 && (
              <div>
                <div
                  className="section-bar"
                  style={{ marginTop: subjects.length || units.length ? 22 : 4 }}
                >
                  <span className="section-label">Lectures & Notes ({lectures.length})</span>
                </div>
                <div className="grid-cards">
                  {lectures.map((lec, idx) => {
                    const lName = itemName(lec, `Lecture ${idx + 1}`);
                    return (
                      <div key={lec.id} className="card lecture-card">
                        <div className="lecture-top">
                          <ThumbBadge
                            kind="lecture"
                            item={lec}
                            label={String(idx + 1)}
                            size="sm"
                            icon={<Play size={16} />}
                          />
                          <div className="card-body">
                            <div className="card-title">{lName}</div>
                            <div className="card-meta">
                              {lec.duration > 0 && (
                                <span className="meta-pill">{fmtDur(lec.duration)}</span>
                              )}
                              {lec.free ? (
                                <span className="badge teal" style={{ padding: "2px 7px", fontSize: 10 }}>
                                  <Sparkles size={10} /> Free
                                </span>
                              ) : (
                                <span className="badge amber" style={{ padding: "2px 7px", fontSize: 10 }}>
                                  <Lock size={10} /> App Video
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="lecture-actions">
                          {lec.has_video !== false && (
                            <button className="btn sm" onClick={() => onPlayLecture(lec)}>
                              <Play size={14} /> Play Video
                            </button>
                          )}
                          {lec.has_pdf && (
                            <button className="btn sm soft" onClick={() => onOpenPdf(lec)}>
                              <FileText size={14} /> PDF Notes
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {subjects.length === 0 && units.length === 0 && lectures.length === 0 && (
              <div className="card empty-state">
                <FolderOpen size={30} style={{ opacity: 0.45 }} />
                <div>No items added in this folder yet.</div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

import React, { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Home, ChevronRight, Play, FileText } from "lucide-react";
import { fmtDur } from "../api.js";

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
  const title = current?.title || (loadingCatalog ? "Loading..." : "Folder");
  const subtitle = unit
    ? `${batch?.title || ""} • ${subject?.title || ""}`
    : subject
      ? batch?.title || "Subject Units"
      : "Batch Subjects";

  const subFolders = unit
    ? []
    : subject
      ? (subject.units || []).map((u) => ({
          id: u.id,
          title: u.title,
          thumbnail: u.thumbnail,
          meta: `${(u.lectures || []).length} lectures`,
          to: `/batch/${batch.id}/subject/${subject.id}/unit/${u.id}`,
        }))
      : (batch?.subjects || []).map((s) => ({
          id: s.id,
          title: s.title,
          thumbnail: s.thumbnail,
          meta: `${(s.units || []).length} units • ${(s.lectures || []).length} lectures`,
          to: `/batch/${batch.id}/subject/${s.id}`,
        }));

  const lectures = current?.lectures || [];

  return (
    <div className="screen-page">
      <header className="top-app-bar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label="Back">
          <ArrowLeft size={19} />
        </button>
        <div className="top-bar-title">
          <h2>{title}</h2>
          <div className="sub">{subtitle}</div>
        </div>
        <button className="icon-btn" onClick={() => nav("/")} aria-label="Home">
          <Home size={18} />
        </button>
      </header>

      <div className="screen-body">
        {!current ? (
          <div className="card sub">
            {loadingCatalog ? "Loading content..." : "This folder was not found."}
          </div>
        ) : (
          <>
            {subFolders.length > 0 && (
              <div>
                <div className="section-title">
                  {subject ? `Units (${subFolders.length})` : `Subjects (${subFolders.length})`}
                </div>
                <div className="grid">
                  {subFolders.map((f) => (
                    <button
                      key={f.id}
                      className="folder-card"
                      onClick={() => nav(f.to)}
                    >
                      <div className="folder-thumb">
                        {f.thumbnail ? (
                          <img src={f.thumbnail} alt="" />
                        ) : (
                          (f.title || "F").slice(0, 2).toUpperCase()
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 15 }}>{f.title}</div>
                        <div className="sub">{f.meta}</div>
                      </div>
                      <ChevronRight size={20} style={{ color: "var(--muted)", flexShrink: 0 }} />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {lectures.length > 0 && (
              <div>
                <div className="section-title">Lectures ({lectures.length})</div>
                {lectures.map((l) => (
                  <div key={l.id} className="lec-card">
                    <div className="lec-thumb" onClick={() => onPlayLecture(l)}>
                      {l.thumbnail ? <img src={l.thumbnail} alt="" /> : <Play size={22} />}
                      {l.duration ? <span className="dur-pill">{fmtDur(l.duration)}</span> : null}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 6 }}>
                        {l.title}
                      </div>
                      <div className="row">
                        {l.has_video && (
                          <button className="btn sm" onClick={() => onPlayLecture(l)}>
                            <Play size={13} /> Play
                          </button>
                        )}
                        {l.has_pdf && (
                          <button
                            className="btn sm outline"
                            onClick={() => onOpenPdf(l.id, l.title)}
                          >
                            <FileText size={13} /> Open PDF
                          </button>
                        )}
                        {l.free && <span className="badge teal">FREE</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {subFolders.length === 0 && lectures.length === 0 && (
              <div className="card sub">No items in this folder yet.</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

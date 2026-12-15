import React, { useEffect, useState } from "react";
import { X, Download, FileText, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { getLatestApk, GH_RELEASES_FALLBACK } from "../api.js";

export default function DownloadApkModal({ popup, onClose, onOpenPdf }) {
  const [apk, setApk] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!popup) return;
    let alive = true;
    setLoading(true);
    getLatestApk().then((res) => {
      if (alive) {
        setApk(res);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [popup]);

  if (!popup) return null;

  const dlUrl = apk?.url || GH_RELEASES_FALLBACK;
  const meta = loading
    ? "Fetching latest GitHub Release APK..."
    : apk
      ? `Latest Release ${apk.tag}${apk.sizeMb ? ` • ${apk.sizeMb} MB` : ""} • Direct Download`
      : "Download from official GitHub Releases";

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card col" style={{ gap: 14 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ flex: 1 }}>
            <span className="badge" style={{ marginBottom: 8 }}>
              <Smartphone size={12} /> ANDROID APP REQUIRED
            </span>
            <h2 style={{ margin: "4px 0 0", fontSize: 20, fontWeight: 800, lineHeight: 1.25 }}>
              Download App to Play Video
            </h2>
            <div className="sub">{popup.title}</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div
          className="card col"
          style={{ background: "var(--surface-2)", padding: "14px", gap: 10, fontSize: 13, lineHeight: 1.45 }}
        >
          <div style={{ fontWeight: 700 }}>Why watch lectures in the Itachi Universe App?</div>
          <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <ShieldCheck size={16} style={{ color: "var(--primary)", flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>HD Encrypted Lectures:</strong> Course videos are protected and play smoothly in Full HD exclusively inside our Android app.
            </span>
          </div>
          <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <Zap size={16} style={{ color: "var(--primary)", flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Offline Downloads & Study Controls:</strong> Save lectures offline, adjust speed (0.75x–2x), and study distraction-free.
            </span>
          </div>
          <div className="row" style={{ alignItems: "flex-start", flexWrap: "nowrap" }}>
            <Smartphone size={16} style={{ color: "var(--primary)", flexShrink: 0, marginTop: 2 }} />
            <span>
              <strong>Same Account:</strong> Install the APK below and sign in with your Phone/Gmail or activate your Premium Key in the app.
            </span>
          </div>
        </div>

        <a
          className="btn"
          href={dlUrl}
          download={apk ? apk.name : undefined}
          target={apk ? undefined : "_blank"}
          rel={apk ? undefined : "noopener noreferrer"}
          style={{ width: "100%", padding: "13px 18px", fontSize: 14 }}
        >
          <Download size={17} /> Download Latest App (APK)
        </a>
        <div className="sub" style={{ textAlign: "center", fontSize: 11.5, marginTop: -6 }}>
          {meta}
        </div>

        <div className="row" style={{ justifyContent: "center" }}>
          {popup.hasPdf && popup.lectureId && (
            <button
              className="btn sm outline"
              onClick={() => {
                onClose();
                onOpenPdf(popup.lectureId, popup.title);
              }}
            >
              <FileText size={14} /> Open PDF Notes Here
            </button>
          )}
          <button className="btn sm soft" onClick={onClose}>
            Maybe Later
          </button>
        </div>
      </div>
    </div>
  );
}

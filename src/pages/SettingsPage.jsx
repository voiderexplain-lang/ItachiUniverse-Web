import React from "react";
import { Download, LogOut } from "lucide-react";

const ACCENTS = [
  { key: "crimson", label: "Crimson" },
  { key: "ocean", label: "Ocean" },
  { key: "emerald", label: "Emerald" },
  { key: "violet", label: "Violet" },
  { key: "amber", label: "Amber" },
  { key: "rose", label: "Rose" },
];

export default function SettingsPage({
  user,
  theme,
  accent,
  onToggleTheme,
  onChangeAccent,
  onOpenApkPopup,
  onLogout,
}) {
  return (
    <div>
      <div className="page-head">
        <h1>Settings</h1>
      </div>

      <div className="section-title">Your Account</div>
      <div className="card col">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16 }}>{user?.name || "Student"}</div>
            <div className="sub">{user?.email || user?.phone || ""}</div>
          </div>
          <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
            {user?.is_premium ? "PREMIUM" : "FREE"}
          </span>
        </div>
        <div className="sep" />
        <div className="row">
          <button
            className="btn sm"
            onClick={() =>
              onOpenApkPopup({
                title: "Itachi Universe Official Android App",
                lectureId: null,
                hasPdf: false,
              })
            }
          >
            <Download size={14} /> Download Android App (APK)
          </button>
          <button className="btn sm danger" onClick={onLogout}>
            <LogOut size={14} /> Log Out
          </button>
        </div>
      </div>

      <div className="section-title">Appearance</div>
      <div className="card col">
        <div className="toggle-row">
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>Dark Mode</div>
            <div className="sub">Switch between dark and light glass theme</div>
          </div>
          <label className="switch">
            <input
              type="checkbox"
              checked={theme === "dark"}
              onChange={(e) => onToggleTheme(e.target.checked ? "dark" : "light")}
            />
            <span className="slider" />
          </label>
        </div>
        <div className="sep" />
        <div style={{ fontWeight: 700, fontSize: 13.5 }}>Accent Color</div>
        <div className="row">
          {ACCENTS.map((a) => (
            <button
              key={a.key}
              className={`btn sm ${accent === a.key ? "" : "soft"}`}
              onClick={() => onChangeAccent(a.key)}
            >
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

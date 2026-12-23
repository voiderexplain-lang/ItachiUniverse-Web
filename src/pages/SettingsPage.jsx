import React from "react";
import { useNavigate } from "react-router-dom";
import { Download, LogIn, LogOut, Moon, Sun, ShieldCheck } from "lucide-react";

const ACCENTS = [
  { key: "crimson", label: "Crimson", hex: "#ff4d6d" },
  { key: "ocean", label: "Ocean", hex: "#38bdf8" },
  { key: "emerald", label: "Emerald", hex: "#10b981" },
  { key: "violet", label: "Violet", hex: "#a855f7" },
  { key: "amber", label: "Amber", hex: "#f59e0b" },
  { key: "rose", label: "Rose", hex: "#f43f5e" },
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
  const nav = useNavigate();
  const displayName =
    user?.name && user.name.toLowerCase() !== "my device" ? user.name : "Student";

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 4 }}>
        <div className="page-head-left">
          <h1>Settings</h1>
        </div>
      </div>

      <div className="grid-2">
        {/* Account Card — Zero Overlap Layout */}
        <div className="card col">
          <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
            <span className="avatar-circle" style={{ width: 46, height: 46, fontSize: 18 }}>
              {displayName.charAt(0).toUpperCase()}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  flexWrap: "wrap",
                  marginBottom: 4,
                }}
              >
                <span
                  style={{
                    fontWeight: 800,
                    fontSize: 16,
                    wordBreak: "break-word",
                  }}
                >
                  {displayName}
                </span>
                <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
                  <ShieldCheck size={12} /> {user?.is_premium ? "PRO" : "FREE"}
                </span>
              </div>
              <div
                className="sub"
                style={{
                  fontSize: 13,
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                {user ? (user.email || user.phone || "Web Account") : "Guest Visitor"}
              </div>
            </div>
          </div>

          <div className="sep" />

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button
              className="btn sm"
              onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
            >
              <Download size={15} /> Download Android App
            </button>
            {user ? (
              <button className="btn sm soft" onClick={onLogout}>
                <LogOut size={15} /> Sign Out
              </button>
            ) : (
              <button className="btn sm soft" onClick={() => nav("/login")}>
                <LogIn size={15} /> Login / Sign Up
              </button>
            )}
          </div>
        </div>

        {/* Theme Mode Card */}
        <div className="card col">
          <div style={{ fontWeight: 800, fontSize: 15.5 }}>Appearance</div>
          <div className="sub">Choose Dark or Light mode.</div>
          <div style={{ marginTop: 4 }}>
            <button className="btn sm soft" onClick={onToggleTheme}>
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
              {theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            </button>
          </div>
        </div>
      </div>

      {/* Accent Palette */}
      <div className="card col">
        <div style={{ fontWeight: 800, fontSize: 15.5 }}>Accent Theme</div>
        <div className="swatch-grid">
          {ACCENTS.map((a) => (
            <button
              key={a.key}
              className={`swatch-btn ${accent === a.key ? "active" : ""}`}
              onClick={() => onChangeAccent(a.key)}
            >
              <span className="swatch-dot" style={{ background: a.hex }} />
              <span>{a.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

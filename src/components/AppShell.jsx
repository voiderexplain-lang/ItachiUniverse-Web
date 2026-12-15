import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, BookOpen, Download, Settings, Info, Smartphone } from "lucide-react";

export default function AppShell({ user, appName, showDownloader, onOpenApkPopup, children }) {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const items = [
    { path: "/", label: "Home", Icon: Home },
    { path: "/library", label: "Library", Icon: BookOpen },
    ...(showDownloader ? [{ path: "/downloader", label: "Download", Icon: Download }] : []),
    { path: "/settings", label: "Settings", Icon: Settings },
    { path: "/about", label: "About", Icon: Info },
  ];

  const userInitial = (user?.name || user?.email || user?.phone || "U")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-box">
          <div className="brand-logo-row">
            <span className="brand-dot">{(appName || "I").charAt(0).toUpperCase()}</span>
            <span className="brand-title">{appName || "Itachi Universe"}</span>
          </div>
          <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
            {user?.is_premium ? "PRO" : "FREE"}
          </span>
        </div>

        <nav className="nav-list">
          {items.map(({ path, label, Icon }) => {
            const active = pathname === path;
            return (
              <button
                key={path}
                className={`nav-item ${active ? "active" : ""}`}
                onClick={() => nav(path)}
              >
                <Icon size={18} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          {onOpenApkPopup && (
            <button
              className="btn sm full"
              onClick={() => onOpenApkPopup({ title: "Itachi Universe Android App" })}
            >
              <Smartphone size={15} /> Get Android App
            </button>
          )}
          <div className="sidebar-user">
            <span className="avatar-circle">{userInitial}</span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 700,
                  fontSize: 13,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.name || "Student"}
              </div>
              <div
                className="sub"
                style={{
                  fontSize: 11.5,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {user?.email || user?.phone || "Signed in"}
              </div>
            </div>
          </div>
        </div>
      </aside>

      <main className="main-wrap page-enter">{children}</main>

      <nav className="bottom-nav" aria-label="Main Navigation">
        {items.map(({ path, label, Icon }) => {
          const active = pathname === path;
          return (
            <button
              key={path}
              className={`bnav-item ${active ? "active" : ""}`}
              onClick={() => nav(path)}
            >
              <span className="bnav-pill">
                <Icon size={19} />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

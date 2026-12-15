import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Home, BookOpen, Download, Settings, Info } from "lucide-react";

export default function AppShell({ user, appName, showDownloader, children }) {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const items = [
    { path: "/", label: "Home", Icon: Home },
    { path: "/library", label: "Library", Icon: BookOpen },
    ...(showDownloader ? [{ path: "/downloader", label: "Download", Icon: Download }] : []),
    { path: "/settings", label: "Settings", Icon: Settings },
    { path: "/about", label: "About", Icon: Info },
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand-box">
          <span className="brand-title">{appName || "Itachi Universe"}</span>
          <span className={`badge ${user?.is_premium ? "teal" : ""}`}>
            {user?.is_premium ? "PRO" : "FREE"}
          </span>
        </div>
        {items.map(({ path, label, Icon }) => {
          const active = pathname === path;
          return (
            <button
              key={path}
              className={`nav-btn ${active ? "active" : ""}`}
              onClick={() => nav(path)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          );
        })}
      </aside>

      <main className="main-area">{children}</main>

      <nav className="mobile-nav">
        {items.map(({ path, label, Icon }) => {
          const active = pathname === path;
          return (
            <button
              key={path}
              className={`mnav-btn ${active ? "active" : ""}`}
              onClick={() => nav(path)}
            >
              <span className="mnav-pill">
                <Icon size={20} />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

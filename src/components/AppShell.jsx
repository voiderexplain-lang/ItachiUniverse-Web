import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Home,
  BookOpen,
  Settings,
  Info,
  Smartphone,
  LogIn,
  Sparkles,
} from "lucide-react";

export default function AppShell({ user, appName, onOpenApkPopup, children }) {
  const nav = useNavigate();
  const { pathname } = useLocation();

  const items = [
    { path: "/", label: "Home", Icon: Home },
    { path: "/library", label: "Library", Icon: BookOpen },
    { path: "/settings", label: "Settings", Icon: Settings },
    { path: "/about", label: "About", Icon: Info },
  ];

  const userInitial = (user?.name || user?.email || user?.phone || "S")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <div className="neo-shell">
      {/* Ambient top spotlight glow */}
      <div className="neo-ambient" aria-hidden="true" />

      {/* Sleek Sticky Glass Top Navbar */}
      <header className="neo-topbar">
        <div className="neo-topbar-inner">
          <button className="neo-brand" onClick={() => nav("/")}>
            <span className="neo-brand-mark">
              <Sparkles size={16} />
            </span>
            <span className="neo-brand-text">{appName || "Itachi Universe"}</span>
          </button>

          <nav className="neo-desk-nav" aria-label="Primary">
            {items.map(({ path, label, Icon }) => {
              const active = pathname === path;
              return (
                <button
                  key={path}
                  className={`neo-nav-pill ${active ? "active" : ""}`}
                  onClick={() => nav(path)}
                >
                  <Icon size={15} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          <div className="neo-top-actions">
            <button
              className="live-pill-btn"
              onClick={() => nav("/category/live")}
              title="Live Classes"
            >
              <span className="live-dot pulse" /> LIVE
            </button>

            {onOpenApkPopup && (
              <button
                className="neo-app-btn"
                onClick={() =>
                  onOpenApkPopup({ title: "Itachi Universe Android App" })
                }
              >
                <Smartphone size={14} />
                <span className="hide-xs">Get App</span>
              </button>
            )}

            {user ? (
              <button
                className="neo-user-chip"
                onClick={() => nav("/settings")}
                title={user?.name || "Account"}
              >
                <span className="neo-avatar">{userInitial}</span>
                <span className="hide-sm">{user?.name || "Student"}</span>
              </button>
            ) : (
              <button className="neo-login-btn" onClick={() => nav("/login")}>
                <LogIn size={14} />
                <span>Login</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Centered Modern Content Container */}
      <main className="neo-main page-enter">{children}</main>

      {/* Mobile Floating Glass Bottom Dock */}
      <nav className="neo-mobile-dock" aria-label="Mobile Navigation">
        {items.map(({ path, label, Icon }) => {
          const active = pathname === path;
          return (
            <button
              key={path}
              className={`neo-dock-item ${active ? "active" : ""}`}
              onClick={() => nav(path)}
            >
              <Icon size={19} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

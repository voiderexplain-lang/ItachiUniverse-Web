import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  Mail,
  MessageCircle,
  Send,
  KeyRound,
  UserPlus,
  Sparkles,
  ExternalLink,
  RefreshCw,
  ArrowLeft,
} from "lucide-react";
import { apiFetch } from "../api.js";

export default function LoginPage({ appName, onAuthSuccess, showToast }) {
  const nav = useNavigate();

  // "otp" | "login" | "register"
  const [mode, setMode] = useState("otp");
  const [channels, setChannels] = useState({ email: true, whatsapp: false, telegram: false });
  const [selectedChannel, setSelectedChannel] = useState("auto");

  // Shared fields
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  // OTP state
  const [otpStep, setOtpStep] = useState("input"); // "input" | "verify"
  const [otpDigits, setOtpDigits] = useState(["", "", "", "", "", ""]);
  const [otpInfo, setOtpInfo] = useState(null); // { sent_to, channel, link, is_new_user }
  const [resendSec, setResendSec] = useState(0);
  const otpRefs = useRef([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("GET", "/web/auth/otp/channels")
      .then((res) => {
        if (res && typeof res === "object") setChannels(res);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (resendSec <= 0) return;
    const t = setTimeout(() => setResendSec((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendSec]);

  function switchMode(next) {
    setMode(next);
    setError("");
    if (next !== "otp") {
      setOtpStep("input");
      setOtpDigits(["", "", "", "", "", ""]);
    }
  }

  async function handleSendOtp(e) {
    if (e) e.preventDefault();
    const id = identifier.trim();
    if (!id) {
      setError("Enter your Gmail address or 10-digit phone number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("POST", "/web/auth/otp/send", {
        identifier: id,
        channel: selectedChannel,
      });
      setOtpInfo(res);
      setOtpStep("verify");
      setOtpDigits(["", "", "", "", "", ""]);
      setResendSec(45);
      showToast(`OTP sent to ${res.sent_to || id}`);
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    } catch (err) {
      setError(err.message || "Could not send OTP.");
    } finally {
      setBusy(false);
    }
  }

  function handleOtpChange(idx, val) {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      const next = [...otpDigits];
      next[idx] = "";
      setOtpDigits(next);
      return;
    }
    if (clean.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 6; i++) {
        next[i] = clean[i] || "";
      }
      setOtpDigits(next);
      const focusIdx = Math.min(clean.length, 5);
      otpRefs.current[focusIdx]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[idx] = clean;
    setOtpDigits(next);
    if (idx < 5) otpRefs.current[idx + 1]?.focus();
  }

  function handleOtpKeyDown(idx, e) {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  async function handleVerifyOtp(e) {
    e.preventDefault();
    const code = otpDigits.join("");
    if (code.length < 6) {
      setError("Please enter the complete 6-digit OTP.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await apiFetch("POST", "/web/auth/otp/verify", {
        identifier: identifier.trim(),
        code,
        name: name.trim(),
      });
      if (res?.user) {
        onAuthSuccess(res.user);
        showToast(`Welcome, ${res.user.name || "Student"}!`);
        nav("/", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Invalid OTP code.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordAuth(e) {
    e.preventDefault();
    const id = identifier.trim();
    const pw = password.trim();
    if (!id || !pw) {
      setError("Please enter your Phone / Gmail and Password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const endpoint = mode === "register" ? "/web/auth/register" : "/web/auth/login";
      const payload =
        mode === "register"
          ? { name: name.trim(), identifier: id, password: pw }
          : { identifier: id, password: pw };
      const res = await apiFetch("POST", endpoint, payload);
      if (res?.user) {
        onAuthSuccess(res.user);
        showToast(
          mode === "register"
            ? `Account created! Welcome, ${res.user.name || "Student"}`
            : `Welcome back, ${res.user.name || "Student"}!`
        );
        nav("/", { replace: true });
      }
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-shell page-enter">
        {/* Desktop Left Showcase Panel */}
        <div className="auth-hero">
          <div>
            <div className="brand-logo-row" style={{ marginBottom: 24 }}>
              <span className="brand-dot" style={{ width: 42, height: 42, fontSize: 20 }}>
                {(appName || "I").charAt(0).toUpperCase()}
              </span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 19 }}>{appName || "Itachi Universe"}</div>
                <div className="sub" style={{ fontSize: 12 }}>Official Study Web Portal</div>
              </div>
            </div>

            <h1 style={{ fontSize: 32, lineHeight: 1.18, margin: "0 0 14px" }}>
              Study smarter across every device.
            </h1>
            <p className="sub" style={{ fontSize: 14.5, lineHeight: 1.65, margin: 0 }}>
              Browse all batches, subjects, chapters, and PDF notes directly on the web with instant
              OTP login — no Device ID lock, no Premium Key required on web.
            </p>
          </div>

          <div className="stack" style={{ gap: 10 }}>
            <div className="card-row" style={{ gap: 10 }}>
              <span className="badge teal"><Sparkles size={12} /> Instant OTP</span>
              <span className="sub" style={{ fontSize: 13 }}>Sign in with Gmail, WhatsApp, or Telegram</span>
            </div>
            <div className="card-row" style={{ gap: 10 }}>
              <span className="badge"><ShieldCheck size={12} /> Auto-Sync</span>
              <span className="sub" style={{ fontSize: 13 }}>Existing app accounts sync Premium status automatically</span>
            </div>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="auth-card">
          <div>
            <div className="brand-logo-row" style={{ marginBottom: 10 }}>
              <span className="brand-dot">{(appName || "I").charAt(0).toUpperCase()}</span>
              <div>
                <div style={{ fontWeight: 800, fontSize: 18 }}>{appName || "Itachi Universe"}</div>
                <div className="sub" style={{ fontSize: 12 }}>
                  {mode === "otp"
                    ? "Fast passwordless OTP sign-in"
                    : mode === "register"
                    ? "Create your free web account"
                    : "Existing user password sign-in"}
                </div>
              </div>
            </div>
          </div>

          <div className="seg-tabs">
            <button
              type="button"
              className={`seg-tab ${mode === "otp" ? "active" : ""}`}
              onClick={() => switchMode("otp")}
            >
              OTP Login
            </button>
            <button
              type="button"
              className={`seg-tab ${mode === "login" ? "active" : ""}`}
              onClick={() => switchMode("login")}
            >
              Password
            </button>
            <button
              type="button"
              className={`seg-tab ${mode === "register" ? "active" : ""}`}
              onClick={() => switchMode("register")}
            >
              Create Account
            </button>
          </div>

          {error && <div className="error-box">{error}</div>}

          {/* ===== MODE 1: OTP LOGIN / SIGNUP ===== */}
          {mode === "otp" && otpStep === "input" && (
            <form className="stack" onSubmit={handleSendOtp}>
              <div className="field">
                <label>Gmail or 10-digit Phone Number</label>
                <input
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder="you@gmail.com or 9876543210"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div className="field">
                <label>OTP Delivery Channel</label>
                <div className="channel-row">
                  <button
                    type="button"
                    className={`chip ${selectedChannel === "auto" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("auto")}
                  >
                    <Sparkles size={13} /> Auto
                  </button>
                  <button
                    type="button"
                    className={`chip ${selectedChannel === "email" ? "active" : ""}`}
                    onClick={() => setSelectedChannel("email")}
                  >
                    <Mail size={13} /> Email {channels.email ? "" : "(Off)"}
                  </button>
                  {channels.whatsapp && (
                    <button
                      type="button"
                      className={`chip ${selectedChannel === "whatsapp" ? "active" : ""}`}
                      onClick={() => setSelectedChannel("whatsapp")}
                    >
                      <MessageCircle size={13} /> WhatsApp
                    </button>
                  )}
                  {channels.telegram && (
                    <button
                      type="button"
                      className={`chip ${selectedChannel === "telegram" ? "active" : ""}`}
                      onClick={() => setSelectedChannel("telegram")}
                    >
                      <Send size={13} /> Telegram
                    </button>
                  )}
                </div>
              </div>

              <button className="btn full" type="submit" disabled={busy}>
                <Send size={16} /> {busy ? "Sending OTP..." : "Send 6-Digit OTP"}
              </button>

              <div className="sub" style={{ fontSize: 12, textAlign: "center" }}>
                New user? OTP automatically creates your account too — no separate signup needed.
              </div>
            </form>
          )}

          {mode === "otp" && otpStep === "verify" && (
            <form className="stack" onSubmit={handleVerifyOtp}>
              <div className="info-box">
                OTP sent via <b>{otpInfo?.channel || "OTP"}</b> to <b>{otpInfo?.sent_to || identifier}</b>
              </div>

              {otpInfo?.link && (
                <a
                  className="btn sm soft full"
                  href={otpInfo.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink size={15} /> Open Telegram Bot to Get Code
                </a>
              )}

              {otpInfo?.is_new_user && (
                <div className="field">
                  <label>Your Name (optional)</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              <div className="field">
                <label>Enter 6-Digit OTP</label>
                <div className="otp-grid">
                  {otpDigits.map((d, i) => (
                    <input
                      key={i}
                      ref={(el) => (otpRefs.current[i] = el)}
                      className="otp-box"
                      type="text"
                      inputMode="numeric"
                      autoComplete={i === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      value={d}
                      onChange={(e) => handleOtpChange(i, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(i, e)}
                    />
                  ))}
                </div>
              </div>

              <button className="btn full" type="submit" disabled={busy}>
                <ShieldCheck size={16} /> {busy ? "Verifying..." : "Verify & Continue"}
              </button>

              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <button
                  type="button"
                  className="btn xs ghost"
                  onClick={() => {
                    setOtpStep("input");
                    setError("");
                  }}
                >
                  <ArrowLeft size={13} /> Change Gmail/Phone
                </button>
                <button
                  type="button"
                  className="btn xs soft"
                  disabled={busy || resendSec > 0}
                  onClick={() => handleSendOtp()}
                >
                  <RefreshCw size={12} /> {resendSec > 0 ? `Resend (${resendSec}s)` : "Resend OTP"}
                </button>
              </div>
            </form>
          )}

          {/* ===== MODE 2 & 3: PASSWORD LOGIN / CREATE ACCOUNT ===== */}
          {(mode === "login" || mode === "register") && (
            <form className="stack" onSubmit={handlePasswordAuth}>
              {mode === "register" && (
                <div className="field">
                  <label>Full Name</label>
                  <input
                    className="input"
                    type="text"
                    placeholder="e.g. Rahul Kumar"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              )}

              <div className="field">
                <label>Phone Number or Gmail</label>
                <input
                  className="input"
                  type="text"
                  autoComplete="username"
                  placeholder="9876543210 or you@gmail.com"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
              </div>

              <div className="field">
                <label>Password</label>
                <input
                  className="input"
                  type="password"
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  placeholder={mode === "register" ? "At least 6 characters" : "Enter your password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <button className="btn full" type="submit" disabled={busy}>
                {mode === "register" ? <UserPlus size={16} /> : <KeyRound size={16} />}
                {busy
                  ? "Please wait..."
                  : mode === "register"
                  ? "Create Account"
                  : "Existing User Login"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

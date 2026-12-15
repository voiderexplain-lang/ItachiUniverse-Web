import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch } from "../api.js";

export default function LoginPage({ appName, onAuthSuccess, showToast }) {
  const nav = useNavigate();
  const [mode, setMode] = useState("login"); // login | register
  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isReg = mode === "register";

  async function handleSubmit(e) {
    e.preventDefault();
    const id = identifier.trim();
    const pw = password.trim();
    if (!id || !pw) {
      setError("Please enter your Phone number / Gmail and Password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const endpoint = isReg ? "/web/auth/register" : "/web/auth/login";
      const payload = isReg
        ? { name: name.trim(), identifier: id, password: pw }
        : { identifier: id, password: pw };
      const res = await apiFetch("POST", endpoint, payload);
      onAuthSuccess(res.user);
      showToast(
        isReg
          ? "Account created! Welcome!"
          : res.user?.is_premium
            ? "Welcome back! Premium active."
            : "Logged in successfully!"
      );
      nav("/", { replace: true });
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <form className="card col" style={{ padding: "26px 20px" }} onSubmit={handleSubmit}>
          <div style={{ textAlign: "center" }}>
            <div className="auth-logo">IU</div>
            <h1 style={{ margin: 0, fontSize: 24, fontWeight: 800 }}>
              {appName || "Itachi Universe"}
            </h1>
            <div className="sub" style={{ marginBottom: 14 }}>
              {isReg
                ? "Create your free account with Phone or Gmail"
                : "Sign in with your Phone number or Gmail"}
            </div>
          </div>

          <div className="seg-bar" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`seg-btn ${!isReg ? "active" : ""}`}
              onClick={() => {
                setMode("login");
                setError("");
              }}
            >
              Existing User Login
            </button>
            <button
              type="button"
              className={`seg-btn ${isReg ? "active" : ""}`}
              onClick={() => {
                setMode("register");
                setError("");
              }}
            >
              Create Account
            </button>
          </div>

          {isReg && (
            <input
              className="input"
              placeholder="Your Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          )}

          <input
            className="input"
            placeholder="Phone Number or Gmail (e.g. 9876543210 / name@gmail.com)"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            autoComplete="username"
          />

          <input
            className="input"
            type="password"
            placeholder={isReg ? "Create Password (min 6 chars)" : "Password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={isReg ? "new-password" : "current-password"}
          />

          {error && (
            <div style={{ color: "var(--danger)", fontSize: 12.5, fontWeight: 600, textAlign: "center" }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Please wait..." : isReg ? "Create Account" : "Login"}
          </button>

          <div className="sub" style={{ textAlign: "center", fontSize: 11.5, marginTop: 4 }}>
            {isReg
              ? "Already have an account? Switch to Existing User Login above."
              : "No Device ID lock on website. Existing app users can sign in directly with their Phone/Gmail & Password."}
          </div>
        </form>
      </div>
    </div>
  );
}

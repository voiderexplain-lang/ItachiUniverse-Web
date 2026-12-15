import React, { useState } from "react";
import { Play, Download, Copy, Plus, Trash2, RefreshCw } from "lucide-react";
import { API_BASE, apiFetch, extractUrl, fmtDur } from "../api.js";

export default function DownloaderPage({ showToast, onPlayPreview }) {
  const [subTab, setSubTab] = useState("download");
  const [urlInput, setUrlInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [qualIdx, setQualIdx] = useState(0);
  const [txtUrls, setTxtUrls] = useState([]);

  const [saved, setSaved] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("itachi_saved_streams") || "[]");
    } catch {
      return [];
    }
  });
  const [customTitle, setCustomTitle] = useState("");
  const [customUrl, setCustomUrl] = useState("");

  function persistSaved(next) {
    setSaved(next);
    localStorage.setItem("itachi_saved_streams", JSON.stringify(next));
  }

  async function checkUrl(raw) {
    const clean = extractUrl(raw);
    if (!clean) {
      setError("Paste a valid http/https video link.");
      return;
    }
    setUrlInput(clean);
    setBusy(true);
    setError("");
    setResult(null);
    setQualIdx(0);
    try {
      const data = await apiFetch("POST", "/dl/inspect", { url: clean });
      setResult(data);
    } catch (e) {
      setError(e.message || "Could not extract video link.");
    } finally {
      setBusy(false);
    }
  }

  const formats = result?.formats || [];
  const chosen = formats[qualIdx] || formats[0];

  function resolveDownloadUrl(f) {
    if (!f) return "";
    if (f.download_url) return f.download_url.startsWith("/") ? `${API_BASE}${f.download_url}` : f.download_url;
    return f.direct_url || "";
  }

  function resolvePlayUrl(f) {
    if (!f) return "";
    const u = f.direct_url || f.stream_url || f.download_url || "";
    return u.startsWith("/") ? `${API_BASE}${u}` : u;
  }

  async function handleCopy(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast("Stream URL copied!");
    } catch {
      showToast("Copy failed");
    }
  }

  function handleSaveCurrent() {
    if (!result || !chosen) return;
    const u = resolvePlayUrl(chosen);
    const dl = resolveDownloadUrl(chosen);
    const item = {
      title: result.title || "Saved Video",
      site: result.site || "Media",
      quality: chosen.label || chosen.ext || "HD",
      pageUrl: urlInput,
      directUrl: u,
      downloadUrl: dl,
      kind: u.includes(".m3u8") ? "hls" : "mp4",
      savedAt: Date.now(),
    };
    persistSaved([item, ...saved]);
    showToast("Saved to playlist!");
  }

  function handleSaveCustom() {
    const u = customUrl.trim();
    if (!u.startsWith("http")) {
      showToast("Paste a valid http/https URL");
      return;
    }
    const item = {
      title: customTitle.trim() || "Saved Stream",
      site: "Custom",
      quality: "Direct",
      pageUrl: u,
      directUrl: u,
      downloadUrl: u,
      kind: u.includes(".m3u8") ? "hls" : "mp4",
      savedAt: Date.now(),
    };
    persistSaved([item, ...saved]);
    setCustomTitle("");
    setCustomUrl("");
    showToast("Stream URL saved!");
  }

  async function handleRefreshSaved(idx) {
    const it = saved[idx];
    if (!it?.pageUrl) return;
    showToast("Refreshing link...");
    try {
      const data = await apiFetch("POST", "/dl/inspect", { url: it.pageUrl });
      const f = (data.formats || [])[0];
      if (!f) throw new Error("No stream found");
      const next = [...saved];
      next[idx] = {
        ...it,
        directUrl: resolvePlayUrl(f),
        downloadUrl: resolveDownloadUrl(f),
      };
      persistSaved(next);
      showToast("Stream URL refreshed!");
    } catch (e) {
      showToast(e.message || "Refresh failed");
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Downloader</h1>
          <div className="sub">YouTube, TikTok, RedNote, Douyin, TeraBox, Telegram & 1000+ sites</div>
        </div>
      </div>

      <div className="seg-bar">
        <button
          className={`seg-btn ${subTab === "download" ? "active" : ""}`}
          onClick={() => setSubTab("download")}
        >
          Download
        </button>
        <button
          className={`seg-btn ${subTab === "saved" ? "active" : ""}`}
          onClick={() => setSubTab("saved")}
        >
          Saved ({saved.length})
        </button>
      </div>

      {subTab === "download" ? (
        <div className="col">
          <div className="card col">
            <input
              className="input"
              placeholder="Paste any video link or share text..."
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
            />
            <div className="row">
              <button className="btn" disabled={busy} onClick={() => checkUrl(urlInput)}>
                {busy ? "Checking Link..." : "Check Link"}
              </button>
              <label className="btn outline" style={{ cursor: "pointer" }}>
                Load .txt
                <input
                  type="file"
                  accept=".txt,text/plain"
                  style={{ display: "none" }}
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const text = await f.text();
                    const urls = [...new Set(text.match(/https?:\/\/[^\s<>"')\]}]+/gi) || [])];
                    setTxtUrls(urls);
                    showToast(`Loaded ${urls.length} URLs from .txt`);
                  }}
                />
              </label>
              {urlInput && (
                <button
                  className="btn soft"
                  onClick={() => {
                    setUrlInput("");
                    setResult(null);
                    setError("");
                  }}
                >
                  Clear
                </button>
              )}
            </div>
            {error && <div style={{ color: "var(--danger)", fontSize: 13, fontWeight: 600 }}>{error}</div>}
          </div>

          {txtUrls.length > 0 && (
            <div className="card col">
              <div className="row" style={{ justifyContent: "space-between" }}>
                <strong>Batch .txt Links ({txtUrls.length})</strong>
                <button className="btn sm soft" onClick={() => setTxtUrls([])}>
                  Close
                </button>
              </div>
              {txtUrls.map((u, idx) => (
                <div
                  key={idx}
                  className="row"
                  style={{ justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--border)" }}
                >
                  <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }}>
                    {u}
                  </span>
                  <button className="btn sm outline" onClick={() => checkUrl(u)}>
                    Check
                  </button>
                </div>
              ))}
            </div>
          )}

          {result && chosen && (
            <div className="card col">
              <div className="row" style={{ alignItems: "flex-start" }}>
                {result.thumbnail && (
                  <img
                    src={result.thumbnail}
                    alt=""
                    style={{ width: 120, height: 74, objectFit: "cover", borderRadius: 12 }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div style={{ fontWeight: 800, fontSize: 15 }}>{result.title || "Video"}</div>
                  <div className="sub">
                    {result.site || "Media"} {result.duration ? `• ${fmtDur(result.duration)}` : ""}
                  </div>
                </div>
              </div>

              <div className="row">
                {formats.map((f, i) => (
                  <button
                    key={i}
                    className={`btn sm ${i === qualIdx ? "" : "soft"}`}
                    onClick={() => setQualIdx(i)}
                  >
                    {f.label || f.ext || "Auto"}
                    {f.size ? ` (${f.size})` : ""}
                  </button>
                ))}
              </div>

              <div className="row">
                <button
                  className="btn"
                  onClick={() =>
                    onPlayPreview({
                      title: result.title || "Video Preview",
                      url: resolvePlayUrl(chosen),
                      kind: resolvePlayUrl(chosen).includes(".m3u8") ? "hls" : "mp4",
                    })
                  }
                >
                  <Play size={14} /> Play
                </button>
                <a
                  className="btn outline"
                  href={resolveDownloadUrl(chosen)}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                >
                  <Download size={14} /> Download
                </a>
                <button className="btn soft" onClick={() => handleCopy(resolvePlayUrl(chosen))}>
                  <Copy size={14} /> Copy URL
                </button>
                <button className="btn soft" onClick={handleSaveCurrent}>
                  <Plus size={14} /> Save Stream
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="col">
          <div className="card col">
            <div style={{ fontWeight: 700, fontSize: 14 }}>+ Save Custom Stream URL</div>
            <input
              className="input"
              placeholder="Title (optional)"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
            />
            <input
              className="input"
              placeholder="Paste direct stream or video page URL..."
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
            />
            <button className="btn sm" onClick={handleSaveCustom} style={{ alignSelf: "flex-start" }}>
              Save to Playlist
            </button>
          </div>

          {saved.length === 0 ? (
            <div className="card sub">No saved stream URLs yet.</div>
          ) : (
            saved.map((it, idx) => (
              <div key={idx} className="card col">
                <div style={{ fontWeight: 700, fontSize: 14 }}>{it.title}</div>
                <div className="sub">
                  {it.site || "Stream"} • {it.quality || "HD"}
                </div>
                <div className="row">
                  <button
                    className="btn sm"
                    onClick={() =>
                      onPlayPreview({
                        title: it.title,
                        url: it.directUrl || it.pageUrl,
                        kind: it.kind || "mp4",
                      })
                    }
                  >
                    <Play size={13} /> Play
                  </button>
                  <a
                    className="btn sm outline"
                    href={it.downloadUrl || it.directUrl || it.pageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download
                  >
                    <Download size={13} /> Download
                  </a>
                  <button className="btn sm soft" onClick={() => handleCopy(it.directUrl || it.pageUrl)}>
                    <Copy size={13} /> Copy
                  </button>
                  <button className="btn sm outline" onClick={() => handleRefreshSaved(idx)}>
                    <RefreshCw size={13} /> Refresh
                  </button>
                  <button
                    className="btn sm danger"
                    onClick={() => persistSaved(saved.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={13} /> Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

import React, { useState } from "react";
import {
  Play,
  Download,
  Copy,
  Plus,
  Trash2,
  Search,
  Upload,
  X,
  Bookmark,
  Link2,
} from "lucide-react";
import { API_BASE, apiFetch, extractUrl, fmtDur } from "../api.js";

function absUrl(u) {
  if (!u) return "";
  if (u.startsWith("http://") || u.startsWith("https://")) return u;
  return `${API_BASE}${u.startsWith("/") ? "" : "/"}${u}`;
}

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

  async function inspectLink(rawUrl) {
    const clean = extractUrl(rawUrl ?? urlInput);
    if (!clean) {
      setError("Please paste a valid video or media URL.");
      return;
    }
    setUrlInput(clean);
    setBusy(true);
    setError("");
    setResult(null);
    setQualIdx(0);
    try {
      const res = await apiFetch("POST", "/dl/extract", { url: clean });
      const list = Array.isArray(res?.qualities)
        ? res.qualities
        : Array.isArray(res?.formats)
        ? res.formats
        : [];
      setResult({ ...res, qualities: list });
      if (list.length === 0) {
        setError("No downloadable streams found for this link.");
      }
    } catch (err) {
      setError(err.message || "Could not extract video from this link.");
    } finally {
      setBusy(false);
    }
  }

  function handleTxtFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const lines = String(reader.result || "")
        .split(/\r?\n/)
        .map((l) => extractUrl(l))
        .filter(Boolean);
      const unique = Array.from(new Set(lines));
      setTxtUrls(unique);
      showToast(`Loaded ${unique.length} link${unique.length === 1 ? "" : "s"} from .txt`);
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  function saveCurrentResult() {
    if (!result) return;
    const q = (result.qualities || [])[qualIdx] || {};
    const entry = {
      id: Date.now(),
      title: result.title || "Saved Media",
      url: absUrl(q.stream_url || q.direct_url || urlInput),
      downloadUrl: absUrl(q.download_url || q.direct_url || q.stream_url || ""),
      site: result.site || "",
    };
    persistSaved([entry, ...saved.slice(0, 49)]);
    showToast("Saved to your list!");
  }

  function addCustomSaved(e) {
    e.preventDefault();
    const u = extractUrl(customUrl);
    if (!u) {
      showToast("Enter a valid URL.");
      return;
    }
    persistSaved([
      {
        id: Date.now(),
        title: customTitle.trim() || "Custom Stream",
        url: u,
        downloadUrl: u,
        site: "Custom",
      },
      ...saved,
    ]);
    setCustomTitle("");
    setCustomUrl("");
    showToast("Stream saved!");
  }

  const qualities = result?.qualities || [];
  const activeQ = qualities[qualIdx] || qualities[0] || null;
  const playUrl = activeQ ? absUrl(activeQ.stream_url || activeQ.direct_url) : "";
  const dlUrl = activeQ ? absUrl(activeQ.download_url || activeQ.direct_url || activeQ.stream_url) : "";

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="page-head" style={{ marginBottom: 0 }}>
        <div className="page-head-left">
          <h1>Downloader</h1>
          <div className="sub" style={{ marginTop: 3 }}>
            YouTube, TikTok, RedNote, Douyin, TeraBox, Telegram, Drive &amp; 1000+ sites
          </div>
        </div>
      </div>

      {/* Modern 2-Tab Segmented Switcher */}
      <div className="seg-tabs" style={{ gridTemplateColumns: "1fr 1fr", maxWidth: 360 }}>
        <button
          type="button"
          className={`seg-tab ${subTab === "download" ? "active" : ""}`}
          onClick={() => setSubTab("download")}
        >
          Download
        </button>
        <button
          type="button"
          className={`seg-tab ${subTab === "saved" ? "active" : ""}`}
          onClick={() => setSubTab("saved")}
        >
          Saved ({saved.length})
        </button>
      </div>

      {subTab === "download" ? (
        <div className="stack" style={{ gap: 16 }}>
          <div className="card col">
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                inspectLink();
              }}
            >
              <input
                className="input"
                type="text"
                placeholder="Paste any video link or share text..."
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />

              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button className="btn sm" type="submit" disabled={busy}>
                  <Search size={15} /> {busy ? "Extracting..." : "Check Link"}
                </button>

                <label className="btn sm soft" style={{ cursor: "pointer" }}>
                  <Upload size={15} /> Load .txt
                  <input
                    type="file"
                    accept=".txt,text/plain"
                    style={{ display: "none" }}
                    onChange={handleTxtFile}
                  />
                </label>

                {(urlInput || result || error) && (
                  <button
                    type="button"
                    className="btn sm ghost"
                    onClick={() => {
                      setUrlInput("");
                      setResult(null);
                      setError("");
                    }}
                  >
                    <X size={15} /> Clear
                  </button>
                )}
              </div>
            </form>

            {error && <div className="error-box">{error}</div>}
          </div>

          {/* Result Card */}
          {result && (
            <div className="card col page-enter">
              <div style={{ display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
                {result.thumbnail && (
                  <img
                    src={result.thumbnail}
                    alt={result.title || ""}
                    style={{
                      width: 112,
                      height: 68,
                      objectFit: "cover",
                      borderRadius: 12,
                      border: "1px solid var(--border)",
                      flexShrink: 0,
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: 180 }}>
                  <div className="card-title">{result.title || "Media Ready"}</div>
                  <div className="card-meta">
                    {result.site && <span className="meta-pill">{result.site}</span>}
                    {result.duration > 0 && (
                      <span className="meta-pill">{fmtDur(result.duration)}</span>
                    )}
                    {result.media_type && (
                      <span className="badge teal" style={{ padding: "2px 8px", fontSize: 10 }}>
                        {result.media_type}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {qualities.length > 0 && (
                <>
                  <div className="sep" />
                  <div className="field">
                    <label>Select Quality ({qualities.length})</label>
                    <div className="channel-row">
                      {qualities.map((q, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className={`chip ${qualIdx === idx ? "active" : ""}`}
                          onClick={() => setQualIdx(idx)}
                        >
                          {q.label || q.ext?.toUpperCase() || `Option ${idx + 1}`}
                          {q.size ? ` • ${q.size}` : ""}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                    {playUrl && (
                      <button
                        type="button"
                        className="btn sm"
                        onClick={() =>
                          onPlayPreview({
                            title: result.title || "Video Preview",
                            url: playUrl,
                            kind: playUrl.includes(".m3u8") || playUrl.includes("/dl/hls/") ? "hls" : "video",
                          })
                        }
                      >
                        <Play size={15} /> Play Preview
                      </button>
                    )}

                    {dlUrl && (
                      <a
                        className="btn sm soft"
                        href={dlUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <Download size={15} /> Download
                      </a>
                    )}

                    {dlUrl && (
                      <button
                        type="button"
                        className="btn sm ghost"
                        onClick={() => {
                          navigator.clipboard?.writeText(dlUrl);
                          showToast("Direct link copied!");
                        }}
                      >
                        <Copy size={14} /> Copy Link
                      </button>
                    )}

                    <button type="button" className="btn sm ghost" onClick={saveCurrentResult}>
                      <Bookmark size={14} /> Save
                    </button>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Batch .txt URLs */}
          {txtUrls.length > 0 && (
            <div className="card col">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span className="section-label">Loaded from .txt ({txtUrls.length})</span>
                <button className="btn xs ghost" onClick={() => setTxtUrls([])}>
                  Clear List
                </button>
              </div>
              <div className="stack" style={{ gap: 8 }}>
                {txtUrls.map((u, idx) => (
                  <div
                    key={idx}
                    className="card-row"
                    style={{
                      padding: "8px 10px",
                      borderRadius: 12,
                      background: "var(--bg-elev)",
                      border: "1px solid var(--border)",
                    }}
                  >
                    <Link2 size={15} style={{ color: "var(--accent)", flexShrink: 0 }} />
                    <div
                      className="sub"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {u}
                    </div>
                    <button
                      type="button"
                      className="btn xs soft"
                      onClick={() => inspectLink(u)}
                    >
                      Extract
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="stack" style={{ gap: 16 }}>
          <form className="card col" onSubmit={addCustomSaved}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>Add Custom Stream URL</div>
            <input
              className="input"
              type="text"
              placeholder="Title (optional)"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
            />
            <input
              className="input"
              type="text"
              placeholder="https://... (.mp4, .m3u8, or direct link)"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
            />
            <button className="btn sm" type="submit" style={{ alignSelf: "flex-start" }}>
              <Plus size={15} /> Save Stream
            </button>
          </form>

          {saved.length === 0 ? (
            <div className="card empty-state">
              <Bookmark size={28} style={{ opacity: 0.45 }} />
              <div>No saved streams yet.</div>
            </div>
          ) : (
            <div className="grid-cards">
              {saved.map((item) => (
                <div key={item.id} className="card col">
                  <div className="card-title">{item.title}</div>
                  <div
                    className="sub"
                    style={{
                      fontSize: 12,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {item.url}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button
                      className="btn xs"
                      onClick={() =>
                        onPlayPreview({
                          title: item.title,
                          url: item.url,
                          kind: item.url.includes(".m3u8") ? "hls" : "video",
                        })
                      }
                    >
                      <Play size={13} /> Play
                    </button>
                    <a
                      className="btn xs soft"
                      href={item.downloadUrl || item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Download size={13} /> Download
                    </a>
                    <button
                      className="btn xs ghost"
                      onClick={() => persistSaved(saved.filter((x) => x.id !== item.id))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

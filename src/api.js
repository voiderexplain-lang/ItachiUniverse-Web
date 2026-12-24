const _savedBase = localStorage.getItem("itachi_api_base") || "";
export const API_BASE = (
  (!_savedBase || _savedBase.includes("itachi-backend.onrender.com"))
    ? "https://pankaj780-itachi-tg-stream.hf.space"
    : _savedBase
).replace(/\/+$/, "");

export const GH_RELEASES_API =
  "https://api.github.com/repos/voiderexplain-lang/ItachiUniverse-Android/releases?per_page=10";
export const GH_RELEASES_FALLBACK =
  "https://github.com/voiderexplain-lang/ItachiUniverse-Android/releases";

export async function apiFetch(method, path, body = null, token = "") {
  const headers = { Accept: "application/json" };
  if (body !== null) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== null ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const msg = data.detail || data.message || data.error || `Request failed (${res.status})`;
    const err = new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
    err.status = res.status;
    throw err;
  }
  return data;
}

let _apkCache = null;

export async function getLatestApk() {
  if (_apkCache) return _apkCache;
  try {
    const res = await fetch(GH_RELEASES_API, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!res.ok) throw new Error("GitHub API failed");
    const releases = await res.json();
    if (Array.isArray(releases)) {
      for (const rel of releases) {
        if (rel.draft) continue;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const apk = assets.find(
          (a) => a && typeof a.name === "string" && a.name.toLowerCase().endsWith(".apk")
        );
        if (apk && apk.browser_download_url) {
          _apkCache = {
            url: apk.browser_download_url,
            name: apk.name,
            version: rel.tag_name || rel.name || "Latest",
            sizeMb: apk.size ? (apk.size / (1024 * 1024)).toFixed(1) : "",
            notes: rel.body || "",
          };
          return _apkCache;
        }
      }
    }
  } catch {
    // Fallback to releases page
  }
  return {
    url: GH_RELEASES_FALLBACK,
    name: "ItachiUniverse-Latest.apk",
    version: "Latest Release",
    sizeMb: "",
    notes: "",
  };
}

export function itemName(item, fallback = "Untitled") {
  if (!item) return fallback;
  return (item.name || item.title || "").trim() || fallback;
}

export function thumbUrl(kind, item) {
  if (!item || !item.id || !item.thumb_v) return "";
  return `${API_BASE}/thumb/${kind}/${item.id}?v=${encodeURIComponent(item.thumb_v)}`;
}

export function countSubjectLectures(subject) {
  if (!subject) return 0;
  let total = (subject.lectures || []).length;
  for (const u of subject.units || []) {
    total += (u.lectures || []).length;
  }
  return total;
}

export function countBatchLectures(batch) {
  if (!batch) return 0;
  let total = (batch.lectures || []).length;
  for (const s of batch.subjects || []) {
    total += countSubjectLectures(s);
  }
  return total;
}

export function plural(n, singular, pluralWord) {
  return `${n} ${n === 1 ? singular : pluralWord || singular + "s"}`;
}

export function fmtDur(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  if (!s) return "";
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function extractUrl(text) {
  const m = String(text || "").match(/https?:\/\/[^\s"'<>]+/i);
  return m ? m[0] : "";
}

export function isDirectRoot(batch) {
  return Boolean(batch && typeof batch.name === "string" && batch.name.startsWith("__direct__"));
}

export const API_BASE = (
  localStorage.getItem("itachi_api_base") || "https://itachi-backend.onrender.com"
).replace(/\/+$/, "");

export const GH_RELEASES_API =
  "https://api.github.com/repos/teznarayansharma744-design/ItachiUniverse-Android/releases?per_page=10";
export const GH_RELEASES_FALLBACK =
  "https://github.com/teznarayansharma744-design/ItachiUniverse-Android/releases";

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
    data = { detail: text };
  }
  if (!res.ok) {
    throw new Error(data.detail || data.message || `Request failed (${res.status})`);
  }
  return data;
}

let cachedApk = null;
export async function getLatestApk() {
  if (cachedApk) return cachedApk;
  try {
    const r = await fetch(GH_RELEASES_API, {
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) return null;
    const list = await r.json();
    if (!Array.isArray(list)) return null;
    const pick = (arr) => {
      for (const rel of arr) {
        const asset = (rel.assets || []).find((a) =>
          String(a.name || "").toLowerCase().endsWith(".apk")
        );
        if (asset && asset.browser_download_url) {
          return {
            url: asset.browser_download_url,
            tag: rel.tag_name || "Latest",
            name: asset.name || "itachi-universe.apk",
            sizeMb: asset.size ? (asset.size / (1024 * 1024)).toFixed(1) : "",
          };
        }
      }
      return null;
    };
    cachedApk = pick(list.filter((x) => !x.prerelease)) || pick(list);
    return cachedApk;
  } catch {
    return null;
  }
}

export function fmtDur(sec) {
  const n = Math.max(0, Math.floor(Number(sec) || 0));
  if (!n) return "";
  const h = Math.floor(n / 3600);
  const m = Math.floor((n % 3600) / 60);
  const s = n % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export function extractUrl(text) {
  const m = String(text || "").match(/https?:\/\/[^\s<>"')\]}]+/i);
  return m ? m[0].replace(/[.,;:!?]+$/, "") : "";
}

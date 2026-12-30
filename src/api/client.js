import { getDeviceId } from '../utils/nativeBridge';

const TOKEN_STORAGE = 'itachi_student_token';
const ADMIN_TOKEN_STORAGE = 'itachi_admin_token';

let onUnauthorized = null;

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

export function getStudentToken() {
  try { return localStorage.getItem(TOKEN_STORAGE) || ''; } catch { return ''; }
}

export function setStudentToken(tok) {
  try {
    if (tok) localStorage.setItem(TOKEN_STORAGE, tok);
    else localStorage.removeItem(TOKEN_STORAGE);
  } catch {}
}

export function getAdminToken() {
  try { return localStorage.getItem(ADMIN_TOKEN_STORAGE) || ''; } catch { return ''; }
}

export function setAdminToken(tok) {
  try {
    if (tok) localStorage.setItem(ADMIN_TOKEN_STORAGE, tok);
    else localStorage.removeItem(ADMIN_TOKEN_STORAGE);
  } catch {}
}

export async function apiRequest(path, options = {}) {
  const isAdminPath = path.startsWith('/admin');
  const authToken = options.useAdmin || isAdminPath ? getAdminToken() : (getStudentToken() || getAdminToken());
  const deviceId = getDeviceId();

  const headers = {
    'X-Device-Id': deviceId,
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers || {})
  };

  const res = await fetch(path, {
    credentials: 'same-origin',
    ...options,
    headers
  });

  if (res.status === 401 && !options.skipAuthTrigger && !isAdminPath) {
    if (typeof onUnauthorized === 'function') onUnauthorized();
  }

  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    try { data = await res.json(); } catch {}
  } else {
    try { data = await res.text(); } catch {}
  }

  if (!res.ok) {
    const msg = (data && typeof data === 'object' && (data.detail || data.message)) || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export function buildLivePdfUrl({ sessionId, courseId, itemId, title, folderWise = true }) {
  const tok = getStudentToken() || getAdminToken();
  const dev = getDeviceId();
  const qs = new URLSearchParams({
    session_id: String(sessionId),
    course_id: String(courseId || ''),
    item_id: String(itemId || ''),
    title: String(title || 'document'),
    folder_wise: String(Boolean(folderWise)),
    ...(tok ? { token: tok } : {}),
    ...(dev ? { device_id: dev } : {})
  });
  return `/api/live/pdf?${qs.toString()}`;
}


export function buildLiveImageUrl({ sessionId, url }) {
  const tok = getStudentToken() || getAdminToken();
  const dev = getDeviceId();
  const qs = new URLSearchParams({
    session_id: String(sessionId || ''),
    url: String(url || ''),
    ...(tok ? { token: tok } : {}),
    ...(dev ? { device_id: dev } : {})
  });
  return `/api/live/image?${qs.toString()}`;
}


export function buildUserTxtDownloadUrl(jobId) {
  const tok = getStudentToken() || getAdminToken();
  const dev = getDeviceId();
  const qs = new URLSearchParams({
    ...(tok ? { token: tok } : {}),
    ...(dev ? { device_id: dev } : {})
  });
  const qStr = qs.toString();
  return `/api/user/institutes/extract/download/${encodeURIComponent(String(jobId))}${qStr ? `?${qStr}` : ''}`;
}

export function buildCatalogPdfUrl(lectureId) {
  const tok = getStudentToken() || getAdminToken();
  const qs = tok ? `?token=${encodeURIComponent(tok)}` : '';
  return `/play/${encodeURIComponent(String(lectureId))}/pdf${qs}`;
}

export function buildPdfUrl(opts = {}) {
  if (opts.source === 'catalog' && opts.lectureId) {
    return buildCatalogPdfUrl(opts.lectureId);
  }
  if (opts.sessionId) {
    return buildLivePdfUrl(opts);
  }
  return opts.url || '';
}

export function normalizeFolderItem(raw = {}) {
  const type = String(raw.type || raw.material_type || '').toUpperCase() || 'VIDEO';
  return {
    id: String(raw.id ?? raw.item_id ?? ''),
    title: String(raw.title || raw.Title || raw.name || 'Untitled').trim(),
    type,
    duration: raw.duration || '',
    folder_wise: raw.folder_wise !== undefined ? Boolean(raw.folder_wise) : true,
    yt_flag: Number(raw.yt_flag ?? raw.ytFlag ?? 0),
    pdf_url: raw.pdf_url || '',
    pdf_candidates: Array.isArray(raw.pdf_candidates) ? raw.pdf_candidates : [],
    image_url: raw.image_url || '',
    url: raw.url || '',
    link_kind: raw.link_kind || ''
  };
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const DEVICE_KEY = 'itachi_hw_device_id';

export function isNativeApp() {
  try {
    return Boolean(typeof window !== 'undefined' && window.ItachiNative && window.ItachiNative.isNative && window.ItachiNative.isNative());
  } catch {
    return false;
  }
}

function generateFallbackId() {
  let raw = '';
  for (let i = 0; i < 12; i += 1) {
    raw += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

export function getDeviceId() {
  try {
    if (typeof window !== 'undefined' && window.ItachiNative && typeof window.ItachiNative.deviceId === 'function') {
      const hw = String(window.ItachiNative.deviceId() || '').trim();
      if (hw) return hw;
    }
  } catch {}

  try {
    let saved = localStorage.getItem(DEVICE_KEY);
    if (!saved) {
      saved = generateFallbackId();
      localStorage.setItem(DEVICE_KEY, saved);
    }
    return saved;
  } catch {
    return 'WEB0-DEV0-0001';
  }
}

export function nativeToast(message) {
  try {
    if (isNativeApp() && typeof window.ItachiNative.toast === 'function') {
      window.ItachiNative.toast(String(message || ''));
      return true;
    }
  } catch {}
  return false;
}

export function nativeDownload(url, filename) {
  try {
    const absUrl = new URL(url, window.location.origin).toString();
    if (isNativeApp() && typeof window.ItachiNative.downloadFile === 'function') {
      window.ItachiNative.downloadFile(absUrl, filename || 'document.pdf');
      return true;
    }
  } catch {}
  try {
    const a = document.createElement('a');
    a.href = url;
    if (filename) a.download = filename;
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    a.remove();
    return true;
  } catch {
    return false;
  }
}

export function nativeOpenExternal(url) {
  try {
    if (isNativeApp() && typeof window.ItachiNative.openExternalUrl === 'function') {
      window.ItachiNative.openExternalUrl(url);
      return true;
    }
  } catch {}
  window.open(url, '_blank', 'noopener,noreferrer');
  return true;
}

export function setNativeScreenSecure(enabled) {
  try {
    if (isNativeApp() && typeof window.ItachiNative.setScreenSecure === 'function') {
      window.ItachiNative.setScreenSecure(Boolean(enabled));
    }
  } catch {}
}

export function getDeviceModel() {
  try {
    if (window.ItachiNative && typeof window.ItachiNative.deviceModel === 'function') {
      const m = String(window.ItachiNative.deviceModel() || '').trim();
      if (m) return m;
    }
  } catch {}
  return '';
}

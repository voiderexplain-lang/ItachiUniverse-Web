export function formatProfileName(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return 'Institute';
  return s
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function cleanPdfFilename(title = 'document') {
  const base = String(title || 'document')
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return `${base || 'document'}.pdf`;
}

export function getHostLabel(apiUrl = '') {
  if (!apiUrl) return 'Verified AppX Institute';
  if (apiUrl.includes('classx.co.in')) return 'ClassX Verified';
  if (apiUrl.includes('appx.co.in')) return 'AppX Verified';
  if (apiUrl.includes('teachx.in')) return 'TeachX Verified';
  if (apiUrl.includes('akamai.net.in')) return 'Akamai CDN';
  return 'Partner Institute';
}

const BANNER_GRADIENTS = [
  'from-blue-600 via-indigo-600 to-violet-600',
  'from-sky-500 via-blue-600 to-indigo-600',
  'from-emerald-500 via-teal-600 to-cyan-600',
  'from-indigo-500 via-purple-600 to-blue-600',
  'from-cyan-600 via-blue-600 to-indigo-700',
  'from-slate-700 via-blue-800 to-indigo-900'
];

export function getCourseGradient(seed = '') {
  let h = 0;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return BANNER_GRADIENTS[h % BANNER_GRADIENTS.length];
}

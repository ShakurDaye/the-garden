export const $ = (s) => document.querySelector(s),
  byId = (i) => document.getElementById(i);
export const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export const uid = () => Math.random().toString(36).slice(2, 10);
export const H = 36e5,
  NOW = Date.now();
export function ago(ts) {
  const s = (Date.now() - ts) / 1e3;
  if (s < 60) return 'now';
  if (s < 3600) return Math.floor(s / 60) + 'm';
  if (s < 86400) return Math.floor(s / 3600) + 'h';
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

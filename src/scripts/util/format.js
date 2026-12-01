/* 时间与数字格式化：纯函数，无 DOM 依赖 */

export const pad = (n, l = 2) => String(n).padStart(l, '0');

export const fmtNum = v => String(Math.round(Number(v) * 100) / 100);

export function formatTime(t) {
  if (!isFinite(t) || t < 0) t = 0;
  let ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000); ms -= h * 3600000;
  const m = Math.floor(ms / 60000);   ms -= m * 60000;
  const s = Math.floor(ms / 1000);    ms -= s * 1000;
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
}

export const formatTimeDot = t => formatTime(t).replace(',', '.');

export function formatAssTime(t) {
  if (!isFinite(t) || t < 0) t = 0;
  let ms = Math.round(t * 1000);
  const h = Math.floor(ms / 3600000); ms -= h * 3600000;
  const m = Math.floor(ms / 60000);   ms -= m * 60000;
  const s = Math.floor(ms / 1000);    ms -= s * 1000;
  return `${h}:${pad(m)}:${pad(s)}.${pad(Math.floor(ms / 10), 2)}`;
}

export function shortTime(t) {
  t = Math.max(0, t);
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${m}:${pad(s)}`;
}

export function parseTime(str) {
  if (str == null) return null;
  let s = String(str).trim().replace(',', '.');
  if (!s) return null;
  let neg = false;
  if (s.startsWith('-')) { neg = true; s = s.slice(1); }
  const parts = s.split(':');
  if (parts.length > 3) return null;
  const nums = parts.map(p => p === '' ? NaN : Number(p));
  if (nums.some(n => !isFinite(n))) return null;
  let h = 0, m = 0, sec = 0;
  if (nums.length === 3) [h, m, sec] = nums;
  else if (nums.length === 2) [m, sec] = nums;
  else sec = nums[0];
  const t = h * 3600 + m * 60 + sec;
  return neg ? -t : t;
}

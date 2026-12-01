/* 字幕解析：SRT / WebVTT / ASS(SSA) → 纯数据 [{start, end, text}] */
import { parseTime } from '../util/format.js';

const TIME_RE = '((?:\\d{1,3}:)?\\d{1,2}:\\d{2}[.,]\\d{1,3})';
const CUE_TIME_RE = new RegExp(TIME_RE + '\\s*-->\\s*' + TIME_RE);

export function parseSrtVtt(raw, opts = {}) {
  const sep = opts.preserveLineBreaks === false ? ' ' : '\n';
  const text = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const out = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const lines = chunk.split('\n').map(l => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (/^WEBVTT/i.test(lines[0])) continue;
    if (/^(NOTE|STYLE|REGION)\b/i.test(lines[0])) continue;
    let i = 0;
    if (/^\d+$/.test(lines[0])) i = 1;
    const m = (lines[i] || '').match(CUE_TIME_RE);
    if (!m) continue;
    const start = parseTime(m[1]);
    const end = parseTime(m[2]);
    if (start == null || end == null) continue;
    const body = lines.slice(i + 1).join(sep).replace(/<[^>]+>/g, '').trim();
    if (!body) continue;
    out.push({ start, end: Math.max(end, start + 0.1), text: body });
  }
  return out;
}

export function parseAssTime(s) {
  const parts = String(s).trim().split(':');
  if (parts.length < 3) return null;
  const h = Number(parts[parts.length - 3]);
  const m = Number(parts[parts.length - 2]);
  const sec = Number(parts[parts.length - 1]);
  if (![h, m, sec].every(isFinite)) return null;
  return h * 3600 + m * 60 + sec;
}

export function parseAss(raw, opts = {}) {
  const sep = opts.preserveLineBreaks === false ? ' ' : '\n';
  const text = raw.replace(/\r\n?/g, '\n').replace(/^\uFEFF/, '');
  const lines = text.split('\n');
  const out = [];
  let inEvents = false, format = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    if (line.startsWith('[')) { inEvents = /^\[events\]/i.test(line); continue; }
    if (!inEvents) continue;
    if (/^format:/i.test(line)) { format = line.slice(7).split(',').map(s => s.trim()); continue; }
    if (!/^dialogue:/i.test(line)) continue;
    const payload = line.slice(9).trim();
    const parts = payload.split(',');
    let fields;
    if (parts.length > 10) { fields = parts.slice(0, 9); fields.push(parts.slice(9).join(',')); }
    else fields = parts;
    const idx = (name, fb) => {
      if (!format) return fb;
      const i = format.findIndex(f => f.toLowerCase() === name);
      return i < 0 ? fb : i;
    };
    const si = idx('start', 1), ei = idx('end', 2), ti = idx('text', 9);
    if (fields.length <= Math.max(si, ei, ti)) continue;
    const st = parseAssTime(fields[si]);
    const en = parseAssTime(fields[ei]);
    if (st == null || en == null) continue;
    const body = fields[ti].replace(/\{[^}]*\}/g, '')
      .replace(/\\N/gi, sep).replace(/\\h/gi, ' ').trim();
    if (!body) continue;
    out.push({ start: st, end: Math.max(en, st + 0.1), text: body });
  }
  return out;
}

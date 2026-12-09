'use strict';
/* ===== Общие помощники ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const p2 = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => iso(new Date());
const addD = (n, base) => { const d = base ? new Date(base + 'T00:00:00') : new Date(); d.setDate(d.getDate() + n); return iso(d); };
const fd = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) + '.' + d.slice(0, 4) : '';
const fds = d => d ? d.slice(8, 10) + '.' + d.slice(5, 7) : '';
const toMin = s => { const [a, b] = String(s || '0:0').split(':'); return (+a || 0) * 60 + (+b || 0); };
const toHM = m => p2(Math.floor(m / 60)) + ':' + p2(m % 60);
/* день недели 1..7 (Пн..Вс) */
const wdOf = d => { const x = new Date(d + 'T00:00:00').getDay(); return x === 0 ? 7 : x; };
const WD = ['', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const WDS = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const longDate = d => new Date(d + 'T00:00:00').toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
const monthName = (y, m) => new Date(y, m, 1).toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' });
const weekStart = d => addD(1 - wdOf(d), d);
const daysBetween = (a, b) => Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5);
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const uid = () => Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 8);
const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b > 1 && b < 5 ? few : b === 1 ? one : many; };
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const num = n => Number(n || 0).toLocaleString('ru-RU');
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const shortName = n => { const p = String(n || '').trim().split(/\s+/); return p.length > 1 ? p[0] + ' ' + p.slice(1, 3).map(x => x[0] + '.').join('') : p[0] || ''; };
const norm = s => String(s ?? '').toLowerCase().replace(/ё/g, 'е').trim();

/* детерминированный генератор случайных чисел для демо-данных */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function download(name, data, mime) {
  const blob = data instanceof Blob ? data : new Blob([data], { type: mime || 'application/octet-stream' });
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
/* CSV с разделителем «;» и BOM — корректно открывается в русском Excel */
function toCSV(rows) {
  return '﻿' + rows.map(r => r.map(v => { const s = String(v ?? ''); return /[";\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(';')).join('\r\n');
}
function parseCSV(text) {
  text = text.replace(/^﻿/, '');
  const first = text.split(/\r?\n/)[0] || '', sep = (first.match(/;/g) || []).length >= (first.match(/,/g) || []).length ? ';' : ',';
  const out = []; let row = [], v = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { v += '"'; i++; } else q = false; } else v += c; }
    else if (c === '"') q = true;
    else if (c === sep) { row.push(v); v = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(v); out.push(row); row = []; v = ''; }
    else v += c;
  }
  if (v !== '' || row.length) { row.push(v); out.push(row); }
  return out.filter(r => r.some(x => String(x).trim() !== ''));
}
/* разбор даты из Excel/CSV: 2026-12-01, 01.12.2026, 1/12/26 */
function normDate(v) {
  if (v instanceof Date && !isNaN(v)) return iso(new Date(+v + 432e5));
  const s = String(v ?? '').trim(); let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${p2(m[2])}-${p2(m[3])}`;
  m = s.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/);
  if (m) return `${m[3].length === 2 ? '20' + m[3] : m[3]}-${p2(m[2])}-${p2(m[1])}`;
  if (/^\d{5}$/.test(s)) { const d = new Date(Math.round((+s - 25569) * 864e5)); return iso(new Date(+d + 432e5)); }
  return '';
}
function normTime(v, def) {
  if (v instanceof Date && !isNaN(v)) return p2(v.getHours()) + ':' + p2(v.getMinutes());
  const s = String(v ?? '').trim(); let m = s.match(/(\d{1,2})[:.](\d{2})/);
  if (m) return p2(m[1]) + ':' + m[2];
  if (/^0?\.\d+$/.test(s)) { const mm = Math.round(+s * 1440); return toHM(mm); }
  return def || '';
}

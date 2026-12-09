'use strict';
/* ===== Хранилище данных (localStorage) ===== */
const KEY = 'arm_prof_v2';
let S;                 // всё состояние
let IX = {};           // индексы id → запись
let UNDO = null;       // снимок для «Отменить»
let SCACHE = new WeakMap(); // кэш строк для поиска

function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (x) { S = null; }
  if (!S || S.v !== 2 || !Array.isArray(S.events)) S = seed();
  ['teachers', 'schools', 'applicants', 'events', 'consultations', 'visits', 'schedule', 'log'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; });
  S.settings = Object.assign({ theme: 'dark', pageSize: 25, plan: {}, dayFrom: '09:00', dayTo: '18:00' }, S.settings || {});
  reindex();
}
/* сохранение откладывается, чтобы не тормозить интерфейс при частых изменениях */
const save = (() => {
  let t = null; const run = () => { t = null; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (x) { toast('Не удалось сохранить: память браузера заполнена. Сделайте резервную копию в «Настройках».'); } };
  return now => { if (now) { clearTimeout(t); run(); return; } if (t) return; t = setTimeout(run, 250); };
})();
window.addEventListener('beforeunload', () => save(true));

function reindex() {
  IX = {}; SCACHE = new WeakMap();
  ['teachers', 'schools', 'applicants', 'events', 'consultations', 'visits', 'schedule'].forEach(k => { const m = new Map(); S[k].forEach(r => m.set(r.id, r)); IX[k] = m; });
  // производные индексы
  IX.visitsByEvent = new Map(); IX.visitsByApp = new Map();
  S.visits.forEach(v => { push(IX.visitsByEvent, v.eventId, v); push(IX.visitsByApp, v.applicantId, v); });
  IX.consByApp = new Map(); S.consultations.forEach(c => push(IX.consByApp, c.applicantId, c));
  IX.appsBySchool = new Map(); S.applicants.forEach(a => push(IX.appsBySchool, a.schoolId, a));
  IX.eventsBySchool = new Map(); S.events.forEach(e => push(IX.eventsBySchool, e.schoolId, e));
}
function push(m, k, v) { const a = m.get(k); a ? a.push(v) : m.set(k, [v]); }
const get = (col, id) => IX[col] && IX[col].get(id);
const nameOf = (col, id) => (get(col, id) || {}).name || '';
const tName = id => shortName(nameOf('teachers', id)) || '—';
const sName = id => nameOf('schools', id) || '—';

function commit(msg) { reindex(); save(); if (msg) logAct(msg); refreshChrome(); }
function logAct(t) { S.log.unshift({ d: new Date().toISOString(), t }); if (S.log.length > 300) S.log.length = 300; }
function snapshot() { UNDO = JSON.stringify(S); }
function undo() { if (!UNDO) return; S = JSON.parse(UNDO); UNDO = null; commit('Отмена последнего действия'); render(); toast('Действие отменено'); }

/* ===== Занятость преподавателей ===== */
function workHours(tid, date) {
  const t = get('teachers', tid), w = wdOf(date);
  if (t && t.hours && w in t.hours) return t.hours[w];
  return w <= 5 ? [S.settings.dayFrom, S.settings.dayTo] : null;
}
/* все занятые интервалы преподавателя в день: мероприятия, консультации, занятия по расписанию */
function busyItems(tid, date, skipId) {
  const out = [], w = wdOf(date);
  S.events.forEach(e => { if (e.teacherId === tid && e.date === date && e.status !== 'Отменено' && e.id !== skipId) out.push({ kind: 'event', id: e.id, from: e.from, to: e.to, label: e.type + (e.schoolId ? ' · ' + sName(e.schoolId) : ''), rec: e }); });
  S.consultations.forEach(c => { if (c.teacherId === tid && c.date === date && c.status !== 'Отменена' && c.id !== skipId) out.push({ kind: 'cons', id: c.id, from: c.from, to: c.to, label: 'Консультация · ' + (nameOf('applicants', c.applicantId) || '—'), rec: c }); });
  S.schedule.forEach(b => { if (b.teacherId === tid && b.wd === w && b.id !== skipId) out.push({ kind: 'block', id: b.id, from: b.from, to: b.to, label: b.title || b.type, rec: b }); });
  return out.sort((a, b) => toMin(a.from) - toMin(b.from));
}
function conflict(tid, date, from, to, skipId) {
  if (!tid || !date || !from || !to) return null;
  const F = toMin(from), T = toMin(to);
  return busyItems(tid, date, skipId).find(x => F < toMin(x.to) && toMin(x.from) < T) || null;
}
function freeWindows(tid, date, minLen = 30) {
  const h = workHours(tid, date); if (!h) return [];
  let cur = toMin(h[0]); const end = toMin(h[1]), out = [];
  busyItems(tid, date).forEach(x => { const s = toMin(x.from), e = toMin(x.to); if (s > cur) out.push([cur, Math.min(s, end)]); cur = Math.max(cur, e); });
  if (cur < end) out.push([cur, end]);
  return out.filter(w => w[1] - w[0] >= minLen);
}
const fmtWins = w => w.length ? w.map(x => toHM(x[0]) + '–' + toHM(x[1])).join(', ') : 'нет свободного времени';
function outOfHours(tid, date, from, to) { const h = workHours(tid, date); return !h || toMin(from) < toMin(h[0]) || toMin(to) > toMin(h[1]); }

/* ===== Абитуриенты: смена статуса с историей ===== */
function setStatus(a, st) {
  if (!a || a.status === st) return;
  a.status = st; a.history = a.history || []; a.history.push({ s: st, d: today() });
}

/* ===== «Требует внимания» ===== */
function alerts() {
  const T = today(), out = [];
  S.events.filter(e => e.status === 'Запланировано' && e.date < T).forEach(e => out.push({ lvl: 'bad', t: `Не отмечен итог: ${e.type}, ${fd(e.date)}`, a: 'edit', col: 'events', id: e.id }));
  S.consultations.filter(c => c.status === 'Запланирована' && c.date < T).forEach(c => out.push({ lvl: 'bad', t: `Консультация ${fd(c.date)} без итога: ${nameOf('applicants', c.applicantId)}`, a: 'edit', col: 'consultations', id: c.id }));
  S.events.filter(e => e.status === 'Запланировано' && !e.teacherId && e.date >= T).forEach(e => out.push({ lvl: 'wr', t: `Нет ответственного: ${e.type}, ${fd(e.date)}`, a: 'edit', col: 'events', id: e.id }));
  const old = addD(-14);
  const stale = S.applicants.filter(a => a.status === 'Новый' && a.added < old && !(IX.consByApp.get(a.id) || []).length);
  if (stale.length) out.push({ lvl: 'wr', t: `${stale.length} ${plural(stale.length, 'абитуриент', 'абитуриента', 'абитуриентов')} «Новый» больше 2 недель без консультации`, a: 'stale' });
  return out;
}

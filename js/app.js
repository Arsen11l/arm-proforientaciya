'use strict';
/* ===== Навигация и обработка действий ===== */
const IC = {
  dash: 'M3 13h8V3H3zm10 8h8V11h-8zM3 21h8v-6H3zm10-18v6h8V3z', my: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0',
  cal: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4', sched: 'M12 7v5l3 3M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', events: 'M4 6h16M4 12h16M4 18h10',
  consultations: 'M4 5h16v11H8l-4 4z', applicants: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  visits: 'M9 12l2 2 4-4M5 4h14v16H5z', geo: 'M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  schools: 'M3 10l9-6 9 6M5 10v10h14V10M10 20v-5h4v5', teachers: 'M3 7l9-4 9 4-9 4zM7 9v5c0 1.7 2.2 3 5 3s5-1.3 5-3V9', reports: 'M6 3h9l4 4v14H6zM9 13h6M9 17h6M9 9h3',
  help: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01', settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 2.7-1.1V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 2.7 1.1l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0 1.1 2.7H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1.3z'
};
const NAV = [['Работа'], ['dash', 'Обзор'], ['my', 'Моё расписание'], ['cal', 'Календарь занятости'], ['sched', 'Расписание'], ['events', 'Мероприятия', 1], ['consultations', 'Консультации', 1],
  ['Люди и места'], ['applicants', 'Абитуриенты', 1], ['visits', 'Посещения', 1], ['geo', 'Откуда абитуриенты'], ['schools', 'Школы и колледжи', 1], ['teachers', 'Преподаватели', 1],
  ['Итоги'], ['reports', 'Отчёты'], ['help', 'Справка'], ['settings', 'Настройки']];
const TITLES = Object.fromEntries(NAV.filter(n => n[1]).map(n => [n[0], n[1]]));
let VIEW = 'dash';

function render() {
  const m = $('#main'); let h;
  try {
    h = VIEW === 'dash' ? dash() : VIEW === 'cal' ? cal() : VIEW === 'my' ? my() : VIEW === 'sched' ? sched() : VIEW === 'geo' ? geo() : VIEW === 'reports' ? reports() : VIEW === 'help' ? help() : VIEW === 'settings' ? settingsView() : ENT[VIEW] ? listView(VIEW) : dash();
  } catch (e) { console.error(e); h = `<div class="card"><h2>Что-то пошло не так</h2><p class="mut">${esc(e.message)}</p><p>Попробуйте обновить страницу. Если ошибка повторяется — восстановите резервную копию в Настройках.</p></div>`; }
  m.innerHTML = h;
  if (ENT[VIEW] && ENT[VIEW].cols.length) fillTable(VIEW);
  navHTML(); document.title = (TITLES[VIEW] || 'АРМ') + ' · АРМ профориентации';
}
function navHTML() {
  const nal = alerts().length;
  $('#nav').innerHTML = NAV.map(n => n.length === 1 ? `<div class="ng">${n[0]}</div>` : `<a href="#/${n[0]}" class="${VIEW === n[0] ? 'on' : ''}" ${VIEW === n[0] ? 'aria-current="page"' : ''}><svg class="ni" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n[0]]}"/></svg><span>${n[1]}</span>${n[2] ? `<span class="cn">${S[n[0]].length}</span>` : ''}${n[0] === 'dash' && nal ? `<span class="cn al-c">${nal}</span>` : ''}</a>`).join('');
}
function refreshChrome() {
  const me = get('teachers', S.settings.me), n = alerts().length;
  $('#bell').hidden = !n; $('#brandDep').textContent = S.settings.dept || 'Кафедра';
  $('#meAv').textContent = me ? initials(me.name) : '?'; $('#meAv').style.background = me ? me.color : '';
  $('#meName').textContent = me ? shortName(me.name) : 'Выберите себя';
  document.documentElement.dataset.theme = S.settings.theme === 'light' ? 'light' : 'dark';
}
function navigate(v) { if (location.hash === '#/' + v) { route(); } else location.hash = '#/' + v; }
function route() {
  const h = location.hash.replace(/^#\/?/, ''), [v] = h.split('?');
  VIEW = TITLES[v] ? v : 'dash';
  document.body.classList.remove('menu-open'); render(); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
const pre = el => { try { return el.dataset.pre ? JSON.parse(el.dataset.pre) : undefined; } catch (x) { return undefined; } };
const reCard = () => { if (CARD && $('#dlg').open && get(CARD.ent, CARD.id)) card(CARD.ent, CARD.id); };
function pageRecs(ent) { const st = tstate(ent), ps = +S.settings.pageSize || 25; return filtered(ent).slice(st.page * ps, st.page * ps + ps); }

/* ===== Клики ===== */
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  if (b.tagName === 'A' || b.getAttribute('href') === '#') ev.preventDefault();
  const a = b.dataset.a, t = b.dataset.t, id = b.dataset.id, v = b.dataset.v, d = b.dataset.d;
  switch (a) {
    case 'nav': if (v === 'help') { HELP.t = b.dataset.q || ''; HELP.q = ''; } closeDlg(); navigate(v); break;
    case 'menu': document.body.classList.toggle('menu-open'); break;
    case 'add': form(t, null, pre(b)); break;
    case 'edit': form(t, id); break;
    case 'card': card(t, id); break;
    case 'del': del(t, id); break;
    case 'close': closeDlg(); break;
    case 'yes': { const cb = DLG_CB; DLG_CB = null; closeDlg(); cb && cb(); break; }
    case 'undo': closeDlg(); undo(); break;
    case 'sort': { const st = tstate(VIEW), k = b.dataset.k; st.sd = st.sk === k ? -st.sd : 1; st.sk = k; render(); break; }
    case 'pg': tstate(VIEW).page += +b.dataset.k; fillTable(VIEW); $('#main').scrollIntoView({ block: 'start' }); break;
    case 'freset': Object.assign(tstate(VIEW), { q: '', f: {}, page: 0 }); render(); break;
    case 'flt': { const st = tstate(t); st.f = { [b.dataset.k]: v }; st.q = ''; st.page = 0; navigate(t); break; }
    case 'tpl': templateFor([t]); break;
    case 'tplAll': templateFor(EXP_ENTS); break;
    case 'imp': case 'restore': $('#file').click(); break;
    case 'impTo': closeDlg(); if (PENDING) runImport([[v, PENDING]]); PENDING = null; break;
    case 'exp': exportBook([entSheet(t, filtered(t))], e2lat(t)); break;
    case 'expAll': exportAll(); break;
    case 'bulkExp': { const st = tstate(t); exportBook([entSheet(t, S[t].filter(r => st.sel.has(r.id)))], e2lat(t) + '_vybrannye'); break; }
    case 'bulkDel': del(t, [...tstate(t).sel]); break;
    case 'bulkClr': tstate(VIEW).sel.clear(); fillTable(VIEW); break;
    case 'theme': S.settings.theme = S.settings.theme === 'light' ? 'dark' : 'light'; save(); refreshChrome(); if (VIEW === 'settings') render(); break;
    case 'alerts': { const al = alerts(); dlg(`<div class="bar"><h2>Требует внимания</h2><div class="sp"></div><button class="iconbtn" data-a="close" aria-label="Закрыть">✕</button></div>${al.map(x => `<div class="al ${x.lvl}"><a href="#" data-a="${x.a}" data-t="${x.col || ''}" data-id="${x.id || ''}">${esc(x.t)}</a></div>`).join('') || '<p class="mut">Всё в порядке — просроченных дел нет 👍</p>'}`, true); break; }
    case 'stale': { closeDlg(); const st = tstate('applicants'); st.f = { status: 'Новый' }; st.sk = 'added'; st.sd = 1; st.q = ''; st.page = 0; navigate('applicants'); break; }
    case 'setSt': { const ap = get('applicants', id); setStatus(ap, v); commit('Статус: ' + ap.name + ' → ' + v); render(); reCard(); toast('Статус изменён: ' + v); break; }
    case 'signup': {
      const e = get('events', id), me = S.settings.me; if (!me) { toast('Сначала выберите себя в «Моём расписании»'); navigate('my'); break; }
      const c = conflict(me, e.date, e.from, e.to, e.id); if (c) { toast('У вас в это время: ' + c.label); break; }
      e.teacherId = me; commit('Записался ответственным: ' + e.type + ' ' + fd(e.date)); render(); reCard(); toast('Вы записаны ответственным на ' + fd(e.date) + ' ' + e.from); break;
    }
    case 'addVisit': { const s = $('#addVis'), e = get('events', id); if (!s.value) { toast('Выберите абитуриента'); break; } S.visits.push({ id: uid(), eventId: id, applicantId: s.value, status: e.status === 'Проведено' ? 'Пришёл' : 'Записан', interest: '', comment: '' }); commit(); reCard(); toast('Добавлен участник'); break; }
    case 'addAllSchool': { const e = get('events', id), have = new Set((IX.visitsByEvent.get(id) || []).map(x => x.applicantId)); const add = (IX.appsBySchool.get(e.schoolId) || []).filter(x => !have.has(x.id)); add.forEach(x => S.visits.push({ id: uid(), eventId: id, applicantId: x.id, status: e.status === 'Проведено' ? 'Пришёл' : 'Записан', interest: '', comment: '' })); commit(); reCard(); toast(add.length ? 'Добавлено участников: ' + add.length : 'Все из этой школы уже в списке'); break; }
    case 'unvisit': S.visits = S.visits.filter(x => x.id !== id); commit(); reCard(); break;
    case 'dupEv': { const e = get('events', id), c = Object.assign({}, e); ['id', 'result', 'reached', 'leads'].forEach(k => delete c[k]); c.status = 'Запланировано'; c.date = addD(7, e.date > today() ? e.date : today()); form('events', null, c); break; }
    case 'doneEv': form('events', id); $('#fm').status.value = 'Проведено'; $('#fm').reached.focus(); formHint(); break;
    case 'go': CAL.tc = b.dataset.tc || ''; CAL.sel = d; CAL.y = +d.slice(0, 4); CAL.m = +d.slice(5, 7) - 1; if (b.dataset.w) CAL.mode = 'week'; closeDlg(); navigate('cal'); break;
    case 'day': CAL.sel = d; render(); setTimeout(() => { const p = $('.card.mt h2'); if (p && window.innerWidth < 900) p.scrollIntoView({ behavior: 'smooth' }); }, 0); break;
    case 'cm': calShift(+b.dataset.k); break;
    case 'ctoday': CAL.sel = today(); CAL.y = +CAL.sel.slice(0, 4); CAL.m = +CAL.sel.slice(5, 7) - 1; render(); break;
    case 'cmode': CAL.mode = v; if (v === 'week' && CAL.sel.slice(0, 7) !== `${CAL.y}-${p2(CAL.m + 1)}`) CAL.sel = `${CAL.y}-${p2(CAL.m + 1)}-01`; render(); break;
    case 'quick': form('consultations', null, { teacherId: b.dataset.tc, date: d, from: b.dataset.f, to: toHM(toMin(b.dataset.f) + 30) }); break;
    case 'pickWin': { const fm = $('#fm'), dur = Math.max(30, toMin(fm.to.value) - toMin(fm.from.value) || 60); fm.from.value = b.dataset.f; fm.to.value = toHM(Math.min(toMin(b.dataset.t), toMin(b.dataset.f) + dur)); formHint(); break; }
    case 'schedOf': SCH.tid = id; closeDlg(); navigate('sched'); break;
    case 'hrsAll': ask('Поставить эти рабочие часы всем преподавателям?', () => { const h = readHours(); if (!h) return; S.teachers.forEach(t => t.hours = JSON.parse(JSON.stringify(h))); commit('Рабочие часы применены ко всем'); render(); toast('Готово: часы у всех одинаковые'); }, 'Применить'); break;
    case 'geoBy': GEO.by = v; GEO.open.clear(); render(); break;
    case 'geoAll': GEO.open = v === '1' ? new Set(GEO.keys || []) : new Set(); render(); break;
    case 'geoCity': GEO.by = 'city'; GEO.open = new Set([v]); navigate('geo'); break;
    case 'geoExp': exportBook([{ name: 'Откуда абитуриенты', rows: [['ФИО', 'Город', 'Область', 'Школа / колледж', 'Тип', 'Направление', 'Статус', 'ЕНТ', 'Откуда узнал'], ...geoList().map(a => { const s = get('schools', a.schoolId) || {}; return [a.name, a.city, s.region || '', s.name || '', s.type || '', a.program, a.status, a.ent, a.source]; })] }], 'Otkuda_abiturienty'); break;
    case 'rkind': REP.kind = v; render(); break;
    case 'rper': setPeriod(v); render(); break;
    case 'rxls': case 'rcsv': { const R = REPORTS[REP.kind], r = R.f(REP.from, REP.to), rows = [[R.t + ' (' + fd(REP.from) + ' – ' + fd(REP.to) + ')'], [], r.head, ...r.rows]; a === 'rxls' ? exportBook([{ name: 'Отчёт', rows }], 'Otchet_' + REP.kind) : download('Otchet_' + REP.kind + '_' + today() + '.csv', toCSV(rows), 'text/csv;charset=utf-8'); break; }
    case 'rprint': window.print(); break;
    case 'htopic': HELP.t = HELP.t === v ? '' : v; HELP.q = ''; render(); break;
    case 'backup': backup(); break;
    case 'reset': ask('Вернуть демо-данные?', () => { snapshot(); S = seed(); commit(); render(); toast('Демо-данные восстановлены', { a: 'undo', l: 'Отменить' }); }, 'Вернуть', 'Все ваши записи будут заменены примерами. Сразу после этого можно нажать «Отменить».'); break;
    case 'wipe': ask('Очистить все данные?', () => { snapshot(); const st = S.settings; st.me = ''; S = { v: 2, created: today(), settings: st, teachers: [], schools: [], applicants: [], events: [], consultations: [], visits: [], schedule: [], log: [] }; commit('Все данные очищены'); render(); toast('Всё очищено. Начните с преподавателей и школ.', { a: 'undo', l: 'Отменить' }); }, 'Очистить', 'Удалятся все преподаватели, школы, абитуриенты, мероприятия и консультации. Настройки останутся.'); break;
  }
});
function calShift(k) {
  if (CAL.mode === 'week') { CAL.sel = addD(7 * k, CAL.sel); CAL.y = +CAL.sel.slice(0, 4); CAL.m = +CAL.sel.slice(5, 7) - 1; }
  else { const x = new Date(CAL.y, CAL.m + k, 1); CAL.y = x.getFullYear(); CAL.m = x.getMonth(); }
  render();
}
function readHours() {
  const f = $('#hrsF'), h = {};
  for (let d = 1; d <= 7; d++) { if (f['on' + d].checked) { const a = f['f' + d].value, b = f['t' + d].value; if (!a || !b || toMin(b) <= toMin(a)) { toast(WD[d] + ': конец рабочего дня должен быть позже начала'); return null; } h[d] = [a, b]; } else h[d] = null; }
  return h;
}
function geoList() { return S.applicants.filter(a => (!GEO.st || (GEO.st === 'docs+' ? ['Подал документы', 'Зачислен'].includes(a.status) : a.status === GEO.st)) && (!GEO.prog || a.program === GEO.prog)); }

/* ===== Изменения полей ===== */
document.addEventListener('change', ev => {
  const el = ev.target, id = el.id;
  if (el.dataset.f) { const st = tstate(VIEW); st.f[el.dataset.f] = el.value; st.page = 0; fillTable(VIEW); return; }
  if (el.dataset.ck) { const st = tstate(VIEW); el.checked ? st.sel.add(el.dataset.ck) : st.sel.delete(el.dataset.ck); fillTable(VIEW); return; }
  if (el.dataset.vs) { const v = get('visits', el.dataset.vs); if (v) { v[el.dataset.fld] = el.value; commit(); toast('Отметка сохранена'); } return; }
  switch (id) {
    case 'ckAll': { const st = tstate(VIEW); pageRecs(VIEW).forEach(r => el.checked ? st.sel.add(r.id) : st.sel.delete(r.id)); fillTable(VIEW); break; }
    case 'bulkSt': { const st = tstate(VIEW), v = el.value; if (!v) break; snapshot(); let n = 0; S[VIEW].forEach(r => { if (st.sel.has(r.id)) { VIEW === 'applicants' ? setStatus(r, v) : r.status = v; n++; } }); st.sel.clear(); commit('Массовая смена статуса: ' + n); render(); toast('Статус изменён у ' + n + ' записей', { a: 'undo', l: 'Отменить' }); break; }
    case 'psz': S.settings.pageSize = +el.value; save(); tstate(VIEW).page = 0; fillTable(VIEW); break;
    case 'tc': CAL.tc = el.value; render(); break;
    case 'cty': CAL.ty = el.value; render(); break;
    case 'meSel': S.settings.me = el.value; commit(); render(); break;
    case 'schT': SCH.tid = el.value; render(); break;
    case 'geoSt': GEO.st = el.value; render(); break;
    case 'geoPr': GEO.prog = el.value; render(); break;
    case 'rF': case 'rT': REP[id === 'rF' ? 'from' : 'to'] = el.value; if (REP.from && REP.to) render(); break;
  }
});
const onSearch = debounce(() => { tstate(VIEW).page = 0; fillTable(VIEW); }, 120);
const onHelp = debounce(() => { const r = $('#hres'); if (r) r.innerHTML = helpList(); }, 120);
document.addEventListener('input', ev => {
  const id = ev.target.id;
  if (id === 'q') { tstate(VIEW).q = ev.target.value; onSearch(); }
  else if (id === 'hq') { HELP.q = ev.target.value; onHelp(); }
  else if (id === 'gq') gSearch();
});
document.addEventListener('submit', ev => {
  const f = ev.target;
  if (f.id === 'setF') {
    ev.preventDefault(); const st = S.settings;
    ['univ', 'dept', 'year', 'me', 'dayFrom', 'dayTo', 'theme'].forEach(k => st[k] = f[k].value.trim());
    st.pageSize = +f.pageSize.value; st.plan = {}; PROGRAMS.forEach((p, i) => { const v = f['plan_' + i].value; if (v !== '') st.plan[p] = +v; });
    commit('Изменены настройки'); render(); toast('Настройки сохранены');
  }
  if (f.id === 'hrsF') { ev.preventDefault(); const h = readHours(); if (!h) return; get('teachers', SCH.tid).hours = h; commit('Рабочие часы: ' + nameOf('teachers', SCH.tid)); render(); toast('Рабочие часы сохранены'); }
});
/* раскрытие городов на странице «Откуда» — содержимое строится только при открытии */
document.addEventListener('toggle', ev => {
  const d = ev.target; if (!d.classList || !d.classList.contains('gc')) return;
  const k = d.dataset.k;
  if (d.open && !GEO.open.has(k)) { GEO.open.add(k); const y = window.scrollY; render(); window.scrollTo(0, y); }
  else if (!d.open && GEO.open.has(k)) GEO.open.delete(k);
}, true);
$('#file').addEventListener('change', ev => { const fl = ev.target.files[0]; ev.target.value = ''; if (fl) importFile(fl); });
$('#dlg').addEventListener('click', ev => { if (ev.target.id === 'dlg') closeDlg(); });
$('#dlg').addEventListener('close', () => { CARD = null; });

/* ===== Глобальный поиск ===== */
let GS = [], GSi = -1;
function gSearch() {
  const q = norm($('#gq').value), box = $('#gres'), ws = q.split(/\s+/).filter(Boolean);
  if (!ws.length) { box.hidden = true; return; }
  const m = s => { s = norm(s); return ws.every(w => s.includes(w)); };
  GS = [];
  S.applicants.forEach(a => { if (GS.length < 40 && m(a.name + ' ' + a.phone + ' ' + a.city + ' ' + sName(a.schoolId) + ' ' + a.program)) GS.push(['applicants', a.id, a.name, sName(a.schoolId) + ', ' + a.city + ' · ' + a.status, '👤']); });
  S.schools.forEach(s => { if (m(s.name + ' ' + s.city + ' ' + s.contact + ' ' + s.region)) GS.push(['schools', s.id, s.name, s.city + ' · ' + (IX.appsBySchool.get(s.id) || []).length + ' абит.', '🏫']); });
  S.teachers.forEach(t => { if (m(t.name + ' ' + t.position + ' ' + t.phone)) GS.push(['teachers', t.id, t.name, t.position, '🎓']); });
  S.events.forEach(e => { if (m(e.type + ' ' + sName(e.schoolId) + ' ' + fd(e.date) + ' ' + nameOf('teachers', e.teacherId) + ' ' + e.place)) GS.push(['events', e.id, e.type + ' · ' + fd(e.date), (e.schoolId ? sName(e.schoolId) + ' · ' : '') + tName(e.teacherId), '📅']); });
  const hs = helpSearch(q); if (hs) hs.slice(0, 2).forEach(i => GS.push(['help', i, FAQ[i][1], 'Справка', '?']));
  GS = GS.slice(0, 14); GSi = GS.length ? 0 : -1;
  box.innerHTML = GS.length ? GS.map((r, i) => `<button class="gr ${i === GSi ? 'on' : ''}" data-gi="${i}"><span class="gi">${r[4]}</span><span><b>${esc(r[2])}</b><span class="mut sm">${esc(r[3])}</span></span></button>`).join('') : '<p class="mut" style="padding:10px 14px">Ничего не найдено</p>';
  box.hidden = false;
}
function gOpen(i) {
  const r = GS[i]; if (!r) return; $('#gres').hidden = true; $('#gq').value = ''; $('#gq').blur();
  if (r[0] === 'help') { HELP.q = FAQ[r[1]][1]; HELP.t = ''; navigate('help'); } else card(r[0], r[1]);
}
$('#gres').addEventListener('mousedown', ev => { const b = ev.target.closest('[data-gi]'); if (b) { ev.preventDefault(); gOpen(+b.dataset.gi); } });
$('#gq').addEventListener('blur', () => setTimeout(() => { $('#gres').hidden = true; }, 150));
$('#gq').addEventListener('focus', () => { if ($('#gq').value) gSearch(); });
$('#gq').addEventListener('keydown', ev => {
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!GS.length) return; GSi = (GSi + (ev.key === 'ArrowDown' ? 1 : -1) + GS.length) % GS.length; $$('#gres .gr').forEach((b, i) => b.classList.toggle('on', i === GSi)); }
  else if (ev.key === 'Enter') { ev.preventDefault(); gOpen(GSi); }
  else if (ev.key === 'Escape') { $('#gq').value = ''; $('#gres').hidden = true; $('#gq').blur(); }
});

/* ===== Горячие клавиши ===== */
document.addEventListener('keydown', ev => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) || document.activeElement.isContentEditable, dOpen = $('#dlg').open;
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k' || (!typing && !dOpen && ev.key === '/')) { ev.preventDefault(); $('#gq').focus(); return; }
  if (ev.key === 'F1') { ev.preventDefault(); HELP.t = ''; navigate('help'); return; }
  if (typing || dOpen) return;
  if (ev.altKey && /^[1-9]$/.test(ev.key)) { const items = NAV.filter(n => n[1]); const it = items[+ev.key - 1]; if (it) { ev.preventDefault(); navigate(it[0]); } return; }
  if (ev.key.toLowerCase() === 'n' || ev.key.toLowerCase() === 'т') { if (ENT[VIEW] && ENT[VIEW].cols.length) { ev.preventDefault(); form(VIEW); } else if (VIEW === 'cal') { ev.preventDefault(); form('events', null, { date: CAL.sel, teacherId: CAL.tc }); } return; }
  if (VIEW === 'cal' && (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight')) { calShift(ev.key === 'ArrowLeft' ? -1 : 1); return; }
  if (ev.key === 'Enter' && document.activeElement.matches('[role=button][data-a]')) { ev.preventDefault(); document.activeElement.click(); }
});

/* ===== Запуск ===== */
load(); refreshChrome();
if (!location.hash) history.replaceState(null, '', '#/dash');
route();
// обновление «сегодня» и красной линии времени раз в 5 минут, если вкладка открыта
setInterval(() => { if (!document.hidden && !$('#dlg').open && (VIEW === 'dash' || VIEW === 'cal' || VIEW === 'my') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) render(); }, 300000);

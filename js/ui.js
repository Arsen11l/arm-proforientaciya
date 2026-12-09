'use strict';
/* ===== Уведомления и окна ===== */
let toastT;
function toast(msg, action) {
  const t = $('#toast');
  t.innerHTML = esc(msg) + (action ? ` <button class="lnk" data-a="${action.a}">${esc(action.l)}</button>` : '');
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), action ? 7000 : 3200);
}
let DLG_CB = null;
function dlg(html, wide) {
  const d = $('#dlg'); d.className = wide ? 'wide' : ''; d.innerHTML = html;
  if (!d.open) d.showModal();
  const f = d.querySelector('[autofocus],input:not([type=hidden]),select,textarea'); if (f && !wide) setTimeout(() => f.focus(), 30);
}
function closeDlg() { const d = $('#dlg'); if (d.open) d.close(); }
function ask(title, cb, label = 'Удалить', sub = '') {
  DLG_CB = cb;
  dlg(`<h2>${esc(title)}</h2>${sub ? `<p class="mut">${sub}</p>` : ''}<div class="bar end" style="margin-top:18px"><button class="b g" data-a="close">Отмена</button><button class="b ${label === 'Удалить' || label === 'Очистить' ? 'r' : ''}" data-a="yes">${esc(label)}</button></div>`);
}
const helpBtn = topic => `<button type="button" class="iconbtn sm" data-a="nav" data-v="help" data-q="${topic}" title="Как этим пользоваться?" aria-label="Справка по разделу">?</button>`;

/* ===== Мини-графики (без библиотек) ===== */
function bars(list, opt = {}) {
  if (!list.length) return '<p class="mut">Нет данных</p>';
  const mx = Math.max(1, ...list.map(x => x[1]));
  return `<div class="bars">${list.map(([l, v, sub, act]) => `<div class="br" ${act || ''}><span class="bl" title="${esc(l)}">${esc(l)}</span><span class="bt"><i style="width:${(v / mx * 100).toFixed(1)}%${opt.color ? ';background:' + opt.color : ''}"></i></span><b>${v}</b>${sub !== undefined && sub !== '' ? `<span class="mut sm bs">${sub}</span>` : ''}</div>`).join('')}</div>`;
}
function donut(parts, center, sub) {
  const tot = parts.reduce((a, p) => a + p[1], 0) || 1; let acc = 0;
  const grad = parts.map(p => { const s = acc / tot * 360; acc += p[1]; return `${p[2]} ${s.toFixed(1)}deg ${(acc / tot * 360).toFixed(1)}deg`; }).join(',');
  return `<div class="donut-w"><div class="donut" style="background:conic-gradient(${grad})"><div><b>${center}</b><span>${sub || ''}</span></div></div><div class="legend">${parts.map(p => `<div><i style="background:${p[2]}"></i>${esc(p[0])} <b>${p[1]}</b> <span class="mut">${pct(p[1], tot)}%</span></div>`).join('')}</div></div>`;
}
function cols(list, h = 120) {
  const mx = Math.max(1, ...list.map(x => x[1]));
  return `<div class="cols" style="height:${h}px">${list.map(([l, v]) => `<div class="col" title="${esc(l)}: ${v}"><span class="cv">${v || ''}</span><i style="height:${(v / mx * 100).toFixed(1)}%"></i><span class="cl">${esc(l)}</span></div>`).join('')}</div>`;
}

/* ===== Таблицы разделов ===== */
const TS = {};
function tstate(ent) { return TS[ent] || (TS[ent] = { q: '', f: {}, sk: ENT[ent].sortDef[0], sd: ENT[ent].sortDef[1], page: 0, sel: new Set() }); }
function searchStr(ent, r) {
  let s = SCACHE.get(r); if (s) return s;
  const D = ENT[ent]; s = norm(D.fields.map(f => fieldText(f, r)).join(' ') + ' ' + D.cols.map(c => cellText(ent, c, r)).join(' '));
  SCACHE.set(r, s); return s;
}
function filtered(ent) {
  const D = ENT[ent], st = tstate(ent), words = norm(st.q).split(/\s+/).filter(Boolean);
  let L = S[ent].filter(r => D.filters.every(fl => { const v = st.f[fl.k]; if (!v) return true; return fl.f ? fl.f(r, v) : String(r[fl.k]) === v; }));
  if (words.length) L = L.filter(r => { const s = searchStr(ent, r); return words.every(w => s.includes(w)); });
  const c = D.cols.find(x => x.k === st.sk), key = c && c.s ? c.s : r => r[st.sk];
  const vals = new Map(L.map(r => [r, key(r)]));
  L.sort((a, b) => { let x = vals.get(a), y = vals.get(b); if (x === '' || x == null) return 1; if (y === '' || y == null) return -1; const n = typeof x === 'number' && typeof y === 'number'; return (n ? x - y : String(x).localeCompare(String(y), 'ru', { numeric: true })) * st.sd || (st.sk === 'date' ? String(a.from).localeCompare(String(b.from)) * st.sd : 0); });
  return L;
}
function listView(ent) {
  const D = ENT[ent], st = tstate(ent), statusF = D.fields.find(f => f.k === 'status');
  return `<div class="ph"><div><h1>${D.title} <span class="cnt" id="cnt"></span></h1><p class="mut">${SUB[ent] || ''}</p></div><div class="sp"></div>${helpBtn(D.help)}
  <button class="b g" data-a="tpl" data-t="${ent}" title="Пустой файл Excel с нужными столбцами">Шаблон</button><button class="b g" data-a="imp">Из Excel</button><button class="b g" data-a="exp" data-t="${ent}">В Excel</button><button class="b" data-a="add" data-t="${ent}">+ Добавить</button></div>
  <div class="card tb-card"><div class="bar tools"><input id="q" type="search" placeholder="Поиск по любому полю…" value="${esc(st.q)}" aria-label="Поиск">
  ${D.filters.map(fl => `<select data-f="${fl.k}" aria-label="${esc(fl.l)}"><option value="">${esc(fl.l)}</option>${fl.o().map(([v, l]) => `<option value="${esc(v)}" ${String(st.f[fl.k] || '') === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`).join('')}
  <button class="b g sm" data-a="freset">Сбросить</button></div>
  <div id="bulk" class="bulk" hidden><b id="bulkN"></b>${statusF ? `<select id="bulkSt"><option value="">Сменить статус на…</option>${statusF.o().map(([v]) => `<option>${esc(v)}</option>`).join('')}</select>` : ''}<button class="b g sm" data-a="bulkExp" data-t="${ent}">Экспорт выбранных</button><button class="b r sm" data-a="bulkDel" data-t="${ent}">Удалить выбранные</button><button class="b g sm" data-a="bulkClr">Снять выделение</button></div>
  <div class="tw"><table class="tbl"><thead><tr><th class="ck"><input type="checkbox" id="ckAll" aria-label="Выбрать все на странице"></th>${D.cols.map(c => `<th data-a="sort" data-k="${c.k}" class="${st.sk === c.k ? 'on' : ''}">${c.l}${st.sk === c.k ? (st.sd > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}<th></th></tr></thead><tbody id="tb"></tbody></table></div>
  <div class="pager" id="pg"></div></div>`;
}
const SUB = {
  events: 'Визиты в школы, дни открытых дверей, тестирования. Нажмите на заголовок столбца для сортировки.',
  applicants: 'Все, кто обратился на кафедру. Нажмите на ФИО, чтобы открыть карточку с историей.',
  consultations: 'Индивидуальные консультации абитуриентов с преподавателями.',
  visits: 'Кто из абитуриентов был на каком мероприятии.',
  schools: 'Справочник учебных заведений: откуда приходят абитуриенты.',
  teachers: 'Кто ведёт профориентационную работу. Нагрузка считается за текущий месяц.'
};
function fillTable(ent) {
  const D = ENT[ent], st = tstate(ent), L = filtered(ent), ps = +S.settings.pageSize || 25, pages = Math.max(1, Math.ceil(L.length / ps));
  st.page = Math.min(st.page, pages - 1); const part = L.slice(st.page * ps, st.page * ps + ps);
  const tb = $('#tb'); if (!tb) return;
  tb.innerHTML = part.length ? part.map(r => `<tr class="${st.sel.has(r.id) ? 'selr' : ''}"><td class="ck"><input type="checkbox" data-ck="${r.id}" ${st.sel.has(r.id) ? 'checked' : ''} aria-label="Выбрать"></td>${D.cols.map(c => `<td>${c.v ? c.v(r) : esc(r[c.k])}</td>`).join('')}<td class="nw act"><button class="b g sm ic-del" data-a="edit" data-t="${ent}" data-id="${r.id}" title="Изменить" aria-label="Изменить">✎</button><button class="b g sm ic-del" data-a="del" data-t="${ent}" data-id="${r.id}" title="Удалить" aria-label="Удалить">✕</button></td></tr>`).join('')
    : `<tr><td colspan="${D.cols.length + 2}" class="empty">Ничего не найдено. Измените поиск или фильтры, нажмите «+ Добавить» или загрузите данные из Excel.</td></tr>`;
  $('#cnt').textContent = L.length === S[ent].length ? L.length : L.length + ' из ' + S[ent].length;
  $('#pg').innerHTML = `<span class="mut">Показано ${L.length ? st.page * ps + 1 : 0}–${Math.min(L.length, (st.page + 1) * ps)} из ${L.length}</span><div class="sp"></div>
   <button class="b g sm" data-a="pg" data-k="-1" ${st.page ? '' : 'disabled'}>‹ Назад</button><span class="pgn">${st.page + 1} / ${pages}</span><button class="b g sm" data-a="pg" data-k="1" ${st.page < pages - 1 ? '' : 'disabled'}>Вперёд ›</button>
   <select id="psz" aria-label="Строк на странице">${[10, 25, 50, 100].map(n => `<option ${n === ps ? 'selected' : ''} value="${n}">${n} строк</option>`).join('')}</select>`;
  const ca = $('#ckAll'); if (ca) ca.checked = part.length > 0 && part.every(r => st.sel.has(r.id));
  const bk = $('#bulk'); if (bk) { bk.hidden = !st.sel.size; $('#bulkN').textContent = 'Выбрано: ' + st.sel.size; }
}

/* ===== Формы добавления и изменения ===== */
let FM = {};
function fieldHTML(f, v) {
  const rq = f.r ? 'required' : '', id = 'f_' + f.k;
  if (f.t === 'sel' || f.t === 'ref') {
    const op = f.o(); if (v !== '' && v != null && !op.some(o => String(o[0]) === String(v))) op.push([v, f.t === 'ref' ? '(удалено)' : v]);
    return `<select id="${id}" name="${f.k}" ${rq}><option value="">—</option>${op.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  }
  if (f.t === 'area') return `<textarea id="${id}" name="${f.k}" rows="2">${esc(v)}</textarea>`;
  return `<input id="${id}" name="${f.k}" type="${f.t || 'text'}" value="${esc(v)}" ${rq} ${f.t === 'number' ? `min="0" ${f.max ? 'max="' + f.max + '"' : ''}` : ''} ${f.list ? 'list="dl_' + f.list + '"' : ''} ${f.t === 'time' ? 'step="300"' : ''}>`;
}
function form(ent, id, pre) {
  const D = ENT[ent], r = id ? get(ent, id) : Object.assign(D.def ? D.def() : {}, pre || {});
  if (id && !r) return toast('Запись не найдена');
  FM = { ent, id };
  const timed = ['events', 'consultations'].includes(ent);
  dlg(`<form id="fm" novalidate><div class="bar"><h2>${id ? 'Изменить' : 'Добавить'} ${D.one}</h2><div class="sp"></div>${D.help ? helpBtn(D.help) : ''}</div>
  ${timed ? '<div id="fhint" class="hint"></div>' : ''}
  <div class="fg">${D.fields.map(f => `<label class="${f.w ? 'w' : ''}" for="f_${f.k}"><span>${esc(f.l)}${f.r ? ' <i class="req">*</i>' : ''}</span>${fieldHTML(f, r[f.k] ?? '')}</label>`).join('')}</div>
  <datalist id="dl_cities">${citiesOpts().map(c => `<option value="${esc(c[0])}">`).join('')}</datalist>
  <p class="er" id="err" role="alert"></p>
  <div class="bar end">${id ? `<button type="button" class="b g r-t" data-a="del" data-t="${ent}" data-id="${id}">Удалить</button><div class="sp"></div>` : ''}<button type="button" class="b g" data-a="close">Отмена</button><button class="b">Сохранить</button></div></form>`);
  const fm = $('#fm'); fm.onsubmit = submit;
  if (timed) { fm.addEventListener('input', formHint); formHint(); }
  if (ent === 'applicants') fm.schoolId.addEventListener('change', () => { const s = get('schools', fm.schoolId.value); if (s) fm.city.value = s.city; });
  if (ent === 'events') fm.schoolId.addEventListener('change', () => { const s = get('schools', fm.schoolId.value); if (s && (!fm.place.value || fm.place.value === 'Кафедра')) fm.place.value = s.name + ', актовый зал'; });
}
/* подсказка в форме: свободное время выбранного преподавателя и проверка пересечений */
function formHint() {
  const fm = $('#fm'), h = $('#fhint'); if (!fm || !h) return;
  const tid = fm.teacherId.value, d = fm.date.value, f = fm.from.value, t = fm.to.value;
  if (!tid || !d) { h.innerHTML = 'Выберите преподавателя и дату — здесь появится его свободное время.'; h.className = 'hint'; return; }
  const wins = freeWindows(tid, d), c = f && t && fm.status.value.indexOf('Отмен') < 0 ? conflict(tid, d, f, t, FM.id) : null;
  let s = `<b>${esc(tName(tid))}</b>, ${longDate(d)}. Свободен: ${wins.length ? wins.map(w => `<button type="button" class="chip" data-a="pickWin" data-f="${toHM(w[0])}" data-t="${toHM(w[1])}">${toHM(w[0])}–${toHM(w[1])}</button>`).join(' ') : '<b>нет свободного времени</b>'}`;
  if (c) s += `<div class="bad-t">⚠ Пересечение: ${c.from}–${c.to} ${esc(c.label)}</div>`;
  else if (f && t && outOfHours(tid, d, f, t)) s += `<div class="wr-t">Время вне рабочих часов преподавателя — сохранить можно, но проверьте.</div>`;
  h.innerHTML = s; h.className = 'hint ' + (c ? 'bad' : '');
}
function submit(ev) {
  ev.preventDefault();
  const fm = ev.target, { ent, id } = FM, D = ENT[ent], o = {}, er = m => { $('#err').textContent = m; return false; };
  for (const f of D.fields) {
    let v = (fm[f.k].value || '').trim();
    if (f.r && !v) { fm[f.k].focus(); return er('Заполните поле «' + f.l + '».'); }
    if ((f.t === 'number' || f.num) && v !== '') { v = +v; if (isNaN(v) || v < 0) return er('Поле «' + f.l + '» должно быть положительным числом.'); }
    o[f.k] = v;
  }
  if ('from' in o && toMin(o.to) <= toMin(o.from)) return er('Время окончания должно быть позже начала.');
  if (ent === 'applicants') {
    if (o.ent !== '' && o.ent > 140) return er('Балл ЕНТ не может быть больше 140.');
    const dup = S.applicants.find(a => a.id !== id && norm(a.name) === norm(o.name) && (a.schoolId === o.schoolId || (o.phone && a.phone === o.phone)));
    if (dup) return er('Такой абитуриент уже есть: ' + dup.name + ', ' + sName(dup.schoolId) + '.');
    if (!o.city && o.schoolId) o.city = (get('schools', o.schoolId) || {}).city || '';
  }
  if ((ent === 'events' || ent === 'consultations') && o.teacherId && !/Отмен/.test(o.status)) {
    const c = conflict(o.teacherId, o.date, o.from, o.to, id);
    if (c) return er(`${tName(o.teacherId)} уже занят(а) ${fd(o.date)} ${c.from}–${c.to}: ${c.label}. Выберите другое время — свободные окна показаны вверху.`);
  }
  if (ent === 'schedule') {
    const c = S.schedule.find(b => b.id !== id && b.teacherId === o.teacherId && b.wd === o.wd && toMin(o.from) < toMin(b.to) && toMin(b.from) < toMin(o.to));
    if (c) return er(`В это время уже стоит: ${c.title || c.type} ${c.from}–${c.to}.`);
  }
  if (ent === 'visits' && S.visits.some(v => v.id !== id && v.eventId === o.eventId && v.applicantId === o.applicantId)) return er('Этот абитуриент уже отмечен на этом мероприятии.');
  let rec;
  if (id) {
    rec = get(ent, id);
    if (ent === 'applicants' && rec.status !== o.status) { setStatus(rec, o.status); delete o.status; }
    Object.assign(rec, o);
  } else {
    rec = Object.assign({ id: uid() }, o);
    if (ent === 'applicants') { rec.history = [{ s: 'Новый', d: rec.added || today() }]; if (rec.status !== 'Новый') rec.history.push({ s: rec.status, d: today() }); }
    if (ent === 'teachers') { rec.hours = {}; for (let d = 1; d <= 7; d++) rec.hours[d] = d <= 5 ? [S.settings.dayFrom, S.settings.dayTo] : null; }
    S[ent].push(rec);
  }
  const warn = (ent === 'events' || ent === 'consultations') && o.teacherId && outOfHours(o.teacherId, o.date, o.from, o.to);
  commit((id ? 'Изменено: ' : 'Добавлено: ') + D.one + ' ' + (o.name || o.type || nameOf('applicants', o.applicantId) || ''));
  closeDlg(); render(); toast(warn ? 'Сохранено. Внимание: время вне рабочих часов преподавателя' : 'Сохранено');
}

/* ===== Удаление с возможностью отмены ===== */
function removeRec(ent, ids) {
  const set = new Set(ids);
  S[ent] = S[ent].filter(x => !set.has(x.id));
  if (ent === 'events') S.visits = S.visits.filter(v => !set.has(v.eventId));
  if (ent === 'applicants') { S.visits = S.visits.filter(v => !set.has(v.applicantId)); S.consultations = S.consultations.filter(c => !set.has(c.applicantId)); }
  if (ent === 'teachers') { S.schedule = S.schedule.filter(b => !set.has(b.teacherId)); S.events.forEach(e => { if (set.has(e.teacherId)) e.teacherId = ''; }); S.consultations.forEach(c => { if (set.has(c.teacherId)) c.teacherId = ''; }); S.applicants.forEach(a => { if (set.has(a.teacherId)) a.teacherId = ''; }); }
  if (ent === 'schools') { S.events.forEach(e => { if (set.has(e.schoolId)) e.schoolId = ''; }); S.applicants.forEach(a => { if (set.has(a.schoolId)) a.schoolId = ''; }); }
}
function del(ent, ids) {
  ids = [].concat(ids); const D = ENT[ent];
  let sub = 'Удалённое можно вернуть кнопкой «Отменить» сразу после удаления.';
  if (ent === 'applicants') sub = 'Вместе с абитуриентом удалятся его консультации и отметки о посещениях. ' + sub;
  if (ent === 'events') sub = 'Список участников мероприятия тоже удалится. ' + sub;
  if (ent === 'schools') { const n = ids.reduce((a, id) => a + (IX.appsBySchool.get(id) || []).length, 0); if (n) sub = `У ${n} абитуриентов поле «Школа» станет пустым. ` + sub; }
  if (ent === 'teachers') sub = 'Его мероприятия останутся, но без ответственного; занятия по расписанию удалятся. ' + sub;
  ask(ids.length > 1 ? `Удалить ${ids.length} записей?` : `Удалить ${D.one}?`, () => {
    snapshot(); removeRec(ent, ids); tstate(ent).sel.clear?.();
    commit('Удалено: ' + ids.length + ' — ' + D.title); render(); toast(ids.length > 1 ? 'Удалено записей: ' + ids.length : 'Запись удалена', { a: 'undo', l: 'Отменить' });
  }, 'Удалить', sub);
}

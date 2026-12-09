'use strict';
/* ===== Календарь занятости: месяц и неделя, перенос перетаскиванием ===== */
const CAL = { y: new Date().getFullYear(), m: new Date().getMonth(), tc: '', sel: today(), mode: 'month', ty: '' };
const H0 = 8, H1 = 20, PX = 0.8; // часы сетки недели и пикселей на минуту

function calItems(date) {
  const out = [];
  S.events.forEach(e => { if (e.date === date && e.status !== 'Отменено' && (!CAL.tc || e.teacherId === CAL.tc) && (!CAL.ty || CAL.ty === 'events')) out.push({ col: 'events', r: e, from: e.from, to: e.to, t: e.type, who: e.teacherId }); });
  S.consultations.forEach(c => { if (c.date === date && c.status !== 'Отменена' && (!CAL.tc || c.teacherId === CAL.tc) && (!CAL.ty || CAL.ty === 'consultations')) out.push({ col: 'consultations', r: c, from: c.from, to: c.to, t: 'Конс.: ' + shortName(nameOf('applicants', c.applicantId)), who: c.teacherId }); });
  return out.sort((a, b) => toMin(a.from) - toMin(b.from));
}
const tColor = id => (get('teachers', id) || {}).color || '#8792b0';

function cal() {
  const T = today(), weekMode = CAL.mode === 'week';
  const head = `<div class="ph"><div><h1>Календарь занятости</h1><p class="mut">Перетащите встречу мышкой на другой день${weekMode ? ' или время' : ''}, чтобы перенести. Двойной щелчок по пустому месту ${weekMode ? 'недели' : 'дня'} — новая встреча.</p></div><div class="sp"></div>${helpBtn('calendar')}</div>
  <div class="card"><div class="bar tools"><select id="tc" aria-label="Преподаватель"><option value="">Все преподаватели</option>${S.teachers.map(t => `<option value="${t.id}" ${t.id === CAL.tc ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
  <select id="cty" aria-label="Что показывать"><option value="">Мероприятия и консультации</option><option value="events" ${CAL.ty === 'events' ? 'selected' : ''}>Только мероприятия</option><option value="consultations" ${CAL.ty === 'consultations' ? 'selected' : ''}>Только консультации</option></select>
  <div class="seg" role="group"><button class="${!weekMode ? 'on' : ''}" data-a="cmode" data-v="month">Месяц</button><button class="${weekMode ? 'on' : ''}" data-a="cmode" data-v="week">Неделя</button></div><div class="sp"></div>
  <button class="b g sm" data-a="cm" data-k="-1" aria-label="Назад">‹</button><b class="cal-t">${weekMode ? weekTitle() : monthName(CAL.y, CAL.m)}</b><button class="b g sm" data-a="cm" data-k="1" aria-label="Вперёд">›</button><button class="b g sm" data-a="ctoday">Сегодня</button></div>
  ${CAL.tc ? '<div class="lg mut sm"><i class="hm-l free"></i>свободен больше 3 ч <i class="hm-l mid"></i>частично занят <i class="hm-l busy"></i>почти нет времени <i class="hm-l off"></i>выходной · штриховка — постоянные занятия</div>' : '<div class="lg mut sm">Цвет полоски — преподаватель. Выберите преподавателя, чтобы увидеть, когда он свободен.</div>'}</div>`;
  return head + (weekMode ? weekGrid() : monthGrid()) + dayPanel();
}
function weekTitle() { const ws = weekStart(CAL.sel); return fds(ws) + ' – ' + fd(addD(6, ws)); }
function monthGrid() {
  const { y, m, sel } = CAL, lead = (new Date(y, m, 1).getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate(), T = today();
  let cells = ''; for (let i = 0; i < lead; i++) cells += '<div class="d emp"></div>';
  for (let d = 1; d <= nd; d++) {
    const ds = `${y}-${p2(m + 1)}-${p2(d)}`, it = calItems(ds), w = wdOf(ds);
    let cl = w >= 6 ? 'we' : '';
    if (CAL.tc) { const wh = workHours(CAL.tc, ds); if (!wh) cl = 'off'; else { const free = freeWindows(CAL.tc, ds).reduce((a, x) => a + x[1] - x[0], 0); cl = free >= 180 ? 'free' : free >= 60 ? 'mid' : 'busy'; } }
    cells += `<div class="d ${cl} ${ds === sel ? 'sel' : ''} ${ds < T ? 'past' : ''}" data-drop="${ds}" data-a="day" data-d="${ds}" tabindex="0" role="button" aria-label="${longDate(ds)}, встреч: ${it.length}"><span class="dn">${d}${ds === T ? '<i class="tdot"></i>' : ''}</span>
    ${it.slice(0, 3).map(x => `<span class="chipc ${x.col === 'consultations' ? 'cs' : ''}" draggable="true" data-drag="${x.col}:${x.r.id}" data-a="${x.col === 'events' ? 'card' : 'edit'}" data-t="${x.col}" data-id="${x.r.id}" style="--c:${tColor(x.who)}" title="${esc(x.from + '–' + x.to + ' ' + x.t + ' · ' + tName(x.who))}">${x.from} ${esc(x.t)}</span>`).join('')}${it.length > 3 ? `<span class="more">ещё ${it.length - 3}</span>` : ''}</div>`;
  }
  return `<div class="cg">${WDS.slice(1).map(x => `<div class="h">${x}</div>`).join('')}${cells}</div>`;
}
function lanes(items) {
  // раскладка пересекающихся встреч по дорожкам: ширина делится только внутри группы пересечений
  let cl = [], ends = [], cEnd = -1;
  const flush = () => { const n = Math.max(1, ends.length); cl.forEach(x => x.n = n); cl = []; ends = []; cEnd = -1; };
  items.forEach(x => {
    const s = toMin(x.from), e = toMin(x.to);
    if (cl.length && s >= cEnd) flush();
    let l = ends.findIndex(v => v <= s); if (l < 0) { l = ends.length; ends.push(0); }
    ends[l] = e; x.lane = l; cl.push(x); cEnd = Math.max(cEnd, e);
  });
  flush(); return items;
}
function weekGrid() {
  const ws = weekStart(CAL.sel), T = today(), days = [...Array(7)].map((_, i) => addD(i, ws)), H = (H1 - H0) * 60 * PX;
  const showSun = calItems(days[6]).length || (CAL.tc && workHours(CAL.tc, days[6])); const dd = showSun ? days : days.slice(0, 6);
  const now = new Date(), nowM = now.getHours() * 60 + now.getMinutes();
  const hours = [...Array(H1 - H0)].map((_, i) => `<div class="wh" style="top:${i * 60 * PX}px">${p2(H0 + i)}:00</div>`).join('');
  return `<div class="card wk"><div class="wk-h" style="grid-template-columns:52px repeat(${dd.length},1fr)"><div></div>${dd.map(d => `<div class="${d === T ? 'tdh' : ''}" data-a="day" data-d="${d}" role="button">${WDS[wdOf(d)]} <b>${fds(d)}</b></div>`).join('')}</div>
  <div class="wk-b" style="grid-template-columns:52px repeat(${dd.length},1fr);height:${H}px"><div class="wk-hrs">${hours}</div>
  ${dd.map(d => {
    let bg = '';
    if (CAL.tc) {
      const wh = workHours(CAL.tc, d);
      if (!wh) bg = `<div class="nw-z" style="top:0;height:${H}px"></div>`;
      else { const a = (toMin(wh[0]) - H0 * 60) * PX, b = (toMin(wh[1]) - H0 * 60) * PX; bg = `<div class="nw-z" style="top:0;height:${Math.max(0, a)}px"></div><div class="nw-z" style="top:${b}px;height:${Math.max(0, H - b)}px"></div>`; }
      bg += S.schedule.filter(b => b.teacherId === CAL.tc && b.wd === wdOf(d)).map(b => `<div class="wb blk-r" style="top:${(toMin(b.from) - H0 * 60) * PX}px;height:${(toMin(b.to) - toMin(b.from)) * PX}px" data-a="edit" data-t="schedule" data-id="${b.id}" title="Постоянное занятие"><b>${b.from}</b> ${esc(b.title || b.type)}</div>`).join('');
    }
    const it = lanes(calItems(d));
    return `<div class="wcol ${d === T ? 'tdc' : ''}" data-drop="${d}" data-wk="1">${bg}${it.map(x => `<div class="wb ${x.col === 'consultations' ? 'cs' : ''}" draggable="true" data-drag="${x.col}:${x.r.id}" data-a="${x.col === 'events' ? 'card' : 'edit'}" data-t="${x.col}" data-id="${x.r.id}" style="--c:${tColor(x.who)};top:${(toMin(x.from) - H0 * 60) * PX}px;height:${Math.max(18, (toMin(x.to) - toMin(x.from)) * PX)}px;left:calc(${x.lane / x.n * 100}% + 2px);width:calc(${100 / x.n}% - 4px)" title="${esc(x.from + '–' + x.to + ' ' + x.t + ' · ' + tName(x.who))}"><b>${x.from}</b> ${esc(x.t)}<span class="sm"> ${esc(CAL.tc ? '' : tName(x.who))}</span></div>`).join('')}
    ${d === T && nowM > H0 * 60 && nowM < H1 * 60 ? `<div class="nowl" style="top:${(nowM - H0 * 60) * PX}px"></div>` : ''}</div>`;
  }).join('')}</div></div>`;
}
function dayPanel() {
  const d = CAL.sel, L = calItems(d), names = CAL.tc ? [get('teachers', CAL.tc)].filter(Boolean) : S.teachers;
  return `<div class="card mt"><div class="bar"><h2>${longDate(d)}</h2><div class="sp"></div><button class="b g" data-a="add" data-t="consultations" data-pre='${esc(JSON.stringify({ date: d, teacherId: CAL.tc }))}'>+ Консультация</button><button class="b" data-a="add" data-t="events" data-pre='${esc(JSON.stringify({ date: d, teacherId: CAL.tc }))}'>+ Мероприятие на этот день</button></div>
  ${L.length ? L.map(x => `<div class="ln" style="border-left:3px solid ${tColor(x.who)};padding-left:10px"><b>${x.from}–${x.to}</b> ${esc(x.col === 'events' ? x.r.type : 'Консультация')} · ${x.col === 'events' ? esc(x.r.schoolId ? sName(x.r.schoolId) : x.r.place || '') : appLink(x.r.applicantId)} · ${esc(tName(x.who))} ${badge(x.r.status)}
   <span class="fr"><button class="b g sm" data-a="${x.col === 'events' ? 'card' : 'edit'}" data-t="${x.col}" data-id="${x.r.id}">Открыть</button><button class="b g sm" data-a="edit" data-t="${x.col}" data-id="${x.r.id}">Перенести / изменить</button></span></div>`).join('') : '<p class="mut">В этот день встреч нет.</p>'}
  <h3>Кто когда свободен (рабочие часы минус занятия и встречи)</h3>
  <div class="fw">${names.map(t => { const w = freeWindows(t.id, d); return `<div class="fwr"><a href="#" data-a="card" data-t="teachers" data-id="${t.id}" class="tl"><i class="cdot" style="background:${t.color}"></i>${esc(shortName(t.name))}</a><span>${w.length ? w.map(x => `<button class="chip" data-a="quick" data-tc="${t.id}" data-d="${d}" data-f="${toHM(x[0])}" title="Записать на ${toHM(x[0])}">${toHM(x[0])}–${toHM(x[1])}</button>`).join(' ') : `<span class="mut">${workHours(t.id, d) ? 'нет свободного времени' : 'выходной'}</span>`}</span></div>`; }).join('') || '<p class="mut">Добавьте преподавателей.</p>'}</div>
  <p class="mut sm">Нажмите на свободное окно, чтобы сразу записать встречу на это время.</p></div>`;
}

/* перенос встречи */
function moveItem(col, id, date, from) {
  const r = get(col, id); if (!r) return;
  const dur = toMin(r.to) - toMin(r.from), to = toHM(Math.min(23 * 60 + 59, toMin(from) + dur));
  if (r.date === date && r.from === from) return;
  if (r.teacherId) { const c = conflict(r.teacherId, date, from, to, id); if (c) return toast(`Нельзя перенести: ${tName(r.teacherId)} занят(а) ${c.from}–${c.to} (${c.label})`); }
  snapshot(); const was = fd(r.date) + ' ' + r.from;
  r.date = date; r.from = from; r.to = to;
  if (col === 'events' && r.status === 'Проведено' && date >= today()) r.status = 'Запланировано';
  commit(`Перенесено: ${col === 'events' ? r.type : 'консультация'} с ${was} на ${fd(date)} ${from}`); CAL.sel = date; render();
  toast(`Перенесено на ${fd(date)}, ${from}–${to}` + (r.teacherId && outOfHours(r.teacherId, date, from, to) ? ' (вне рабочих часов!)' : ''), { a: 'undo', l: 'Отменить' });
}
let DRAG = null;
document.addEventListener('dragstart', ev => {
  const el = ev.target.closest && ev.target.closest('[data-drag]'); if (!el) return;
  const [col, id] = el.dataset.drag.split(':'); DRAG = { col, id, off: ev.clientY - el.getBoundingClientRect().top };
  ev.dataTransfer.effectAllowed = 'move'; try { ev.dataTransfer.setData('text/plain', el.dataset.drag); } catch (x) { }
  el.classList.add('dragging');
});
document.addEventListener('dragend', ev => { const el = ev.target.closest && ev.target.closest('[data-drag]'); if (el) el.classList.remove('dragging'); $$('.dropov').forEach(x => x.classList.remove('dropov')); DRAG = null; });
document.addEventListener('dragover', ev => { const z = ev.target.closest && ev.target.closest('[data-drop]'); if (!z || !DRAG) return; ev.preventDefault(); if (!z.classList.contains('dropov')) { $$('.dropov').forEach(x => x.classList.remove('dropov')); z.classList.add('dropov'); } });
document.addEventListener('drop', ev => {
  const z = ev.target.closest && ev.target.closest('[data-drop]'); if (!z || !DRAG) return; ev.preventDefault();
  const r = get(DRAG.col, DRAG.id); if (!r) return;
  let from = r.from;
  if (z.dataset.wk) { const y = ev.clientY - z.getBoundingClientRect().top - DRAG.off; from = toHM(Math.max(H0 * 60, Math.min(H1 * 60 - 15, H0 * 60 + Math.round(y / PX / 15) * 15))); }
  moveItem(DRAG.col, DRAG.id, z.dataset.drop, from);
});
/* двойной щелчок — новая встреча */
document.addEventListener('dblclick', ev => {
  if (ev.target.closest('[data-drag],.wb')) return;
  const z = ev.target.closest('[data-drop]'); if (!z) return;
  let from = '10:00';
  if (z.dataset.wk) { const y = ev.clientY - z.getBoundingClientRect().top; from = toHM(H0 * 60 + Math.floor(y / PX / 30) * 30); }
  form('events', null, { date: z.dataset.drop, from, to: toHM(toMin(from) + 60), teacherId: CAL.tc });
});

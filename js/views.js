'use strict';
/* ===== Обзор ===== */
function agendaItems(date, tid) {
  const out = [];
  S.events.forEach(e => { if (e.date === date && e.status !== 'Отменено' && (!tid || e.teacherId === tid)) out.push({ k: 'event', from: e.from, to: e.to, t: e.type + (e.schoolId ? ' · ' + sName(e.schoolId) : ''), who: e.teacherId, r: e }); });
  S.consultations.forEach(c => { if (c.date === date && c.status !== 'Отменена' && (!tid || c.teacherId === tid)) out.push({ k: 'cons', from: c.from, to: c.to, t: 'Консультация: ' + (nameOf('applicants', c.applicantId) || '—'), who: c.teacherId, r: c }); });
  if (tid) S.schedule.forEach(b => { if (b.teacherId === tid && b.wd === wdOf(date)) out.push({ k: 'block', from: b.from, to: b.to, t: (b.title || b.type) + (b.room ? ', ауд. ' + b.room : ''), who: tid, r: b }); });
  return out.sort((a, b) => toMin(a.from) - toMin(b.from));
}
function agendaHTML(list, showWho = true) {
  if (!list.length) return '<p class="mut">Ничего не запланировано.</p>';
  return list.map(x => {
    const col = x.k === 'event' ? 'events' : x.k === 'cons' ? 'consultations' : 'schedule', t = get('teachers', x.who);
    const st = x.r.status ? ' ' + badge(x.r.status) : '';
    return `<div class="ag ${x.k}" style="--c:${t ? t.color : 'var(--mut)'}"><span class="ag-t">${x.from}–${x.to}</span><span class="ag-b"><a href="#" data-a="${x.k === 'event' ? 'card' : 'edit'}" data-t="${col}" data-id="${x.r.id}">${esc(x.t)}</a>${st}${showWho ? `<span class="mut sm"> · ${esc(tName(x.who))}</span>` : ''}</span></div>`;
  }).join('');
}
function dash() {
  const T = today(), A = S.applicants, me = get('teachers', S.settings.me);
  const newW = A.filter(a => a.added >= addD(-6)).length, docs = A.filter(a => a.status === 'Подал документы').length, enr = A.filter(a => a.status === 'Зачислен').length;
  const planTot = Object.values(S.settings.plan || {}).reduce((a, b) => a + (+b || 0), 0);
  const m = T.slice(0, 7), evM = S.events.filter(e => e.date.slice(0, 7) === m && e.status !== 'Отменено'), evDone = evM.filter(e => e.status === 'Проведено').length;
  const reach = S.events.filter(e => e.status === 'Проведено' && e.date >= addD(-30)).reduce((a, e) => a + (+e.reached || 0), 0);
  const ws = weekStart(T), csW = S.consultations.filter(c => c.date >= ws && c.date <= addD(6, ws) && c.status !== 'Отменена').length;
  const up = S.events.filter(e => e.status === 'Запланировано' && e.date >= T).sort((a, b) => (a.date + a.from).localeCompare(b.date + b.from));
  const al = alerts(), days = [...Array(7)].map((_, i) => addD(i));
  const stColors = { 'Новый': 'var(--ac)', 'Консультация': 'var(--wr)', 'Подал документы': 'var(--vi)', 'Зачислен': 'var(--ok)', 'Отказ': 'var(--bad)' };
  // обращения по неделям
  const wk = [...Array(12)].map((_, i) => { const s = addD(-7 * (11 - i), ws); return [fds(s), A.filter(a => a.added >= s && a.added <= addD(6, s)).length]; });
  const byCity = groupCount(A, a => a.city || '—').slice(0, 8), bySchool = groupCount(A, a => a.schoolId).slice(0, 8), bySrc = groupCount(A, a => a.source || '—');
  const hr = new Date().getHours(), hi = hr < 12 ? 'Доброе утро' : hr < 18 ? 'Добрый день' : 'Добрый вечер';
  const kpi = (l, v, s, a) => `<div class="card kpi" ${a || ''}><div class="mut">${l}</div><div class="big">${v}</div><div class="sm mut">${s}</div></div>`;
  return `<div class="ph"><div><h1>${hi}${me ? ', ' + esc(me.name.split(' ')[1] || me.name) : ''}!</h1><p class="mut">${longDate(T)} · ${esc(S.settings.dept)} · приёмная кампания ${esc(S.settings.year)}</p></div><div class="sp"></div>${helpBtn('dash')}
  <button class="b g" data-a="add" data-t="applicants">+ Абитуриент</button><button class="b g" data-a="add" data-t="consultations">+ Консультация</button><button class="b" data-a="add" data-t="events">+ Мероприятие</button></div>
  <div class="grid k6">
   ${kpi('Абитуриентов', A.length, `<span class="up">+${newW}</span> за 7 дней`, 'data-a="nav" data-v="applicants" role="button" tabindex="0"')}
   ${kpi('Подали документы', docs, pct(docs + enr, A.length) + '% дошли до подачи', 'data-a="flt" data-t="applicants" data-k="status" data-v="Подал документы" role="button" tabindex="0"')}
   ${kpi('Зачислено', enr + (planTot ? '<small> / ' + planTot + '</small>' : ''), planTot ? `<span class="pb"><i style="width:${Math.min(100, pct(enr, planTot))}%"></i></span>${pct(enr, planTot)}% плана` : 'план не задан', 'data-a="flt" data-t="applicants" data-k="status" data-v="Зачислен" role="button" tabindex="0"')}
   ${kpi('Мероприятий в месяце', evM.length, `проведено ${evDone}, впереди ${evM.length - evDone}`, 'data-a="nav" data-v="events" role="button" tabindex="0"')}
   ${kpi('Охват за 30 дней', num(reach), 'школьников на мероприятиях', 'data-a="nav" data-v="reports" role="button" tabindex="0"')}
   ${kpi('Консультаций на неделе', csW, 'включая проведённые', 'data-a="nav" data-v="consultations" role="button" tabindex="0"')}
  </div>
  <div class="grid two">
   <div class="card"><div class="bar"><h2>Сегодня</h2><div class="sp"></div><button class="b g sm" data-a="go" data-d="${T}">Открыть в календаре</button></div><div class="scrolly">${agendaHTML(agendaItems(T))}</div></div>
   <div class="card"><div class="bar"><h2>Требует внимания</h2><span class="bd ${al.length ? 'bad' : 'ok'}">${al.length || 'всё в порядке'}</span></div>
    <div class="scrolly">${al.length ? al.slice(0, 12).map(x => `<div class="al ${x.lvl}"><a href="#" data-a="${x.a}" data-t="${x.col || ''}" data-id="${x.id || ''}">${esc(x.t)}</a></div>`).join('') + (al.length > 12 ? `<p class="mut sm">…и ещё ${al.length - 12}</p>` : '') : '<p class="mut">Все мероприятия отмечены, просроченных задач нет.</p>'}</div></div>
  </div>
  <div class="grid two">
   <div class="card"><h2>Путь абитуриента</h2><p class="mut sm">Сколько людей сейчас на каждом этапе. Нажмите на этап, чтобы открыть список.</p>
    ${bars(A_ST.map(s => { const n = A.filter(a => a.status === s).length; return [s, n, pct(n, A.length) + '%', `data-a="flt" data-t="applicants" data-k="status" data-v="${s}" role="button" tabindex="0"`]; }))}</div>
   <div class="card"><div class="bar"><h2>Ближайшие мероприятия</h2><div class="sp"></div><button class="b g sm" data-a="nav" data-v="events">Все</button></div>
    ${up.slice(0, 6).map(e => `<div class="ln"><span class="dt"><b>${fds(e.date)}</b><span>${WDS[wdOf(e.date)]}</span></span><span><a href="#" data-a="card" data-t="events" data-id="${e.id}"><b>${esc(e.type)}</b></a> · ${e.from}–${e.to}<br><span class="mut sm">${esc(e.schoolId ? sName(e.schoolId) + ', ' + ((get('schools', e.schoolId) || {}).city || '') : e.place || '')} · ${e.teacherId ? esc(tName(e.teacherId)) : '<span class="bad-t">нет ответственного</span>'}</span></span></div>`).join('') || '<p class="mut">Нет запланированных мероприятий.</p>'}</div>
  </div>
  <div class="card mt"><div class="bar"><h2>Занятость преподавателей на 7 дней</h2><div class="sp"></div><span class="lg mut sm"><i class="hm-l free"></i>свободен <i class="hm-l mid"></i>1–2 встречи <i class="hm-l busy"></i>3 и больше <i class="hm-l off"></i>выходной</span></div>
   <p class="mut sm">Считаются мероприятия и консультации (без учебных пар). Нажмите на клетку, чтобы открыть день в календаре.</p>
   <div class="tw"><table class="hmt"><tr><th></th>${days.map(d => `<th>${WDS[wdOf(d)]} ${fds(d)}</th>`).join('')}</tr>
   ${S.teachers.map(t => `<tr><td class="nw"><a href="#" data-a="card" data-t="teachers" data-id="${t.id}" class="tl"><i class="cdot" style="background:${t.color}"></i>${esc(shortName(t.name))}</a></td>${days.map(d => { const n = agendaItems(d, null).filter(x => x.who === t.id).length, off = !workHours(t.id, d); return `<td><button class="hm ${off && !n ? 'off' : n >= 3 ? 'busy' : n ? 'mid' : 'free'}" data-a="go" data-tc="${t.id}" data-d="${d}" aria-label="${esc(t.name)} ${fd(d)}: ${n}">${n || ''}</button></td>`; }).join('')}</tr>`).join('')}</table></div></div>
  <div class="grid two">
   <div class="card"><h2>Новые обращения по неделям</h2><p class="mut sm">За последние 12 недель</p>${cols(wk, 140)}</div>
   <div class="card"><h2>Статусы абитуриентов</h2>${donut(A_ST.map(s => [s, A.filter(a => a.status === s).length, stColors[s]]), A.length, 'всего')}</div>
  </div>
  <div class="grid three">
   <div class="card"><div class="bar"><h2>Откуда: города</h2><div class="sp"></div><button class="b g sm" data-a="nav" data-v="geo">Подробно</button></div>${bars(byCity.map(([c, n]) => [c, n, '', `data-a="geoCity" data-v="${esc(c)}" role="button" tabindex="0"`]))}</div>
   <div class="card"><h2>Топ школ</h2>${bars(bySchool.map(([id, n]) => [sName(id), n, '', `data-a="card" data-t="schools" data-id="${id}" role="button" tabindex="0"`]))}</div>
   <div class="card"><h2>Откуда узнали о кафедре</h2>${bars(bySrc)}</div>
  </div>
  <div class="card mt"><div class="bar"><h2>План приёма по направлениям</h2><div class="sp"></div><button class="b g sm" data-a="nav" data-v="settings">Изменить план</button></div>
   <div class="plan">${PROGRAMS.map(p => { const pl = +(S.settings.plan || {})[p] || 0, e = A.filter(a => a.program === p && a.status === 'Зачислен').length, d = A.filter(a => a.program === p && a.status === 'Подал документы').length; return `<div class="pl"><div class="bar sm-g"><b>${esc(p)}</b><div class="sp"></div><span class="mut sm">зачислено ${e} · подали ${d} · план ${pl || '—'}</span></div><div class="pb2"><i class="e" style="width:${pl ? Math.min(100, e / pl * 100) : 0}%"></i><i class="d" style="width:${pl ? Math.min(100 - Math.min(100, e / pl * 100), d / pl * 100) : 0}%"></i></div></div>`; }).join('')}</div>
   <p class="mut sm"><i class="hm-l" style="background:var(--ok)"></i> зачислено <i class="hm-l" style="background:var(--vi)"></i> подали документы</p></div>`;
}
function groupCount(arr, fn) { const m = new Map(); arr.forEach(x => { const k = fn(x); if (k === '' || k == null) return; m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]); }

/* ===== Карточки ===== */
let CARD = null;
function card(ent, id) {
  const r = get(ent, id); if (!r) return toast('Запись не найдена');
  CARD = { ent, id };
  const h = ent === 'applicants' ? appCard(r) : ent === 'schools' ? schoolCard(r) : ent === 'teachers' ? teacherCard(r) : ent === 'events' ? eventCard(r) : null;
  if (!h) return form(ent, id);
  dlg(h, true);
}
const kv = (l, v) => `<div class="kv"><span>${l}</span><b>${v === '' || v == null ? '<span class="mut">—</span>' : v}</b></div>`;
function appCard(a) {
  const cs = (IX.consByApp.get(a.id) || []).slice().sort((x, y) => y.date.localeCompare(x.date)), vs = (IX.visitsByApp.get(a.id) || []).slice();
  const s = get('schools', a.schoolId), age = a.birth ? Math.floor(daysBetween(a.birth, today()) / 365.25) : '';
  return `<div class="bar"><div class="avatar lg">${initials(a.name)}</div><div><h2>${esc(a.name)}</h2><div class="mut">${esc(a.grade || '')}${s ? ' · ' + esc(s.name) + ', ' + esc(s.city) : ''}</div></div><div class="sp"></div>${badge(a.status)}<button class="iconbtn" data-a="close" aria-label="Закрыть">✕</button></div>
  <div class="stsw" role="group" aria-label="Сменить статус">${A_ST.map(st => `<button class="chip ${a.status === st ? 'on' : ''}" data-a="setSt" data-id="${a.id}" data-v="${st}">${st}</button>`).join('')}</div>
  <div class="kvg">${kv('Школа / колледж', s ? `<a href="#" data-a="card" data-t="schools" data-id="${s.id}">${esc(s.name)}</a>` : '')}${kv('Город', esc(a.city))}${kv('Направление', esc(a.program) + (a.program2 ? `<div class="mut sm">2-й выбор: ${esc(a.program2)}</div>` : ''))}${kv('Балл ЕНТ', a.ent)}
  ${kv('Телефон', a.phone ? `<a href="tel:${esc(String(a.phone).replace(/\s/g, ''))}">${esc(a.phone)}</a>` : '')}${kv('Email', a.email ? `<a href="mailto:${esc(a.email)}">${esc(a.email)}</a>` : '')}${kv('Родитель', esc(a.parent))}${kv('Дата рождения', a.birth ? fd(a.birth) + (age ? ` <span class="mut">(${age} ${plural(age, 'год', 'года', 'лет')})</span>` : '') : '')}
  ${kv('Узнал о кафедре', esc(a.source))}${kv('Куратор', a.teacherId ? tLink(a.teacherId) : '')}${kv('Дата обращения', fd(a.added))}${kv('Форма обучения', esc(a.grant))}</div>
  ${a.note ? `<div class="note">📝 ${esc(a.note)}</div>` : ''}
  <div class="grid two tight"><div><h3>История статусов</h3><ol class="tl-list">${(a.history || []).map(h => `<li><span class="mut sm">${fd(h.d)}</span> ${badge(h.s)}</li>`).join('') || '<li class="mut">нет</li>'}</ol></div>
  <div><div class="bar"><h3>Консультации (${cs.length})</h3><div class="sp"></div><button class="b sm" data-a="add" data-t="consultations" data-pre='${esc(JSON.stringify({ applicantId: a.id, teacherId: a.teacherId || '' }))}'>+ Записать</button></div>
   ${cs.map(c => `<div class="ln sm"><a href="#" data-a="edit" data-t="consultations" data-id="${c.id}"><b>${fd(c.date)} ${c.from}</b></a> ${badge(c.status)} · ${esc(tName(c.teacherId))} · ${esc(c.format || '')}<div class="mut">${esc(c.topic || '')}${c.result ? ' — ' + esc(c.result) : ''}</div></div>`).join('') || '<p class="mut sm">Консультаций не было.</p>'}</div></div>
  <div class="bar"><h3>Посещённые мероприятия (${vs.length})</h3><div class="sp"></div><button class="b g sm" data-a="add" data-t="visits" data-pre='${esc(JSON.stringify({ applicantId: a.id }))}'>+ Записать на мероприятие</button></div>
  ${vs.map(v => { const e = get('events', v.eventId); return e ? `<div class="ln sm"><a href="#" data-a="card" data-t="events" data-id="${e.id}"><b>${fd(e.date)}</b> ${esc(e.type)}</a>${e.schoolId ? ' · ' + esc(sName(e.schoolId)) : ''} ${badge(v.status)} ${v.interest ? badge(v.interest) : ''}</div>` : ''; }).join('') || '<p class="mut sm">Пока не был(а) на мероприятиях.</p>'}
  <div class="bar end mt"><button class="b g r-t" data-a="del" data-t="applicants" data-id="${a.id}">Удалить</button><div class="sp"></div><button class="b g" data-a="close">Закрыть</button><button class="b" data-a="edit" data-t="applicants" data-id="${a.id}">Изменить</button></div>`;
}
function schoolCard(s) {
  const apps = (IX.appsBySchool.get(s.id) || []).slice().sort((a, b) => a.name.localeCompare(b.name, 'ru')), evs = (IX.eventsBySchool.get(s.id) || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  const enr = apps.filter(a => a.status === 'Зачислен').length, docs = apps.filter(a => a.status === 'Подал документы').length, avg = avgEnt(apps);
  return `<div class="bar"><div class="avatar lg sq">🏫</div><div><h2>${esc(s.name)}</h2><div class="mut">${esc(s.type)} · ${esc(s.city)}${s.region ? ', ' + esc(s.region) : ''}</div></div><div class="sp"></div>${badge(s.agreement)}<button class="iconbtn" data-a="close" aria-label="Закрыть">✕</button></div>
  <div class="grid k4 tight">${[['Абитуриентов', apps.length], ['Подали документы', docs], ['Зачислено', enr], ['Средний ЕНТ', avg || '—']].map(x => `<div class="mini"><span class="mut sm">${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>
  <div class="kvg">${kv('Адрес', esc(s.address))}${kv('Контактное лицо', esc(s.contact))}${kv('Телефон', s.phone ? `<a href="tel:${esc(String(s.phone).replace(/\s/g, ''))}">${esc(s.phone)}</a>` : '')}${kv('Email', esc(s.email))}${kv('Выпускников в год', s.grads)}${kv('Последний визит', fd(lastVisit(s.id)) || 'не было')}${kv('Конверсия', pct(enr, apps.length) + '%')}${kv('Мероприятий', evs.length)}</div>
  ${s.note ? `<div class="note">📝 ${esc(s.note)}</div>` : ''}
  <div class="grid two tight"><div><div class="bar"><h3>Абитуриенты из этой школы</h3></div><div class="scrolly">${apps.map(a => `<div class="ln sm"><a href="#" data-a="card" data-t="applicants" data-id="${a.id}">${esc(a.name)}</a> ${badge(a.status)}<span class="mut"> · ${esc(a.program)}${a.ent ? ' · ЕНТ ' + a.ent : ''}</span></div>`).join('') || '<p class="mut sm">Пока никого.</p>'}</div></div>
  <div><h3>Мероприятия в школе</h3><div class="scrolly">${evs.map(e => `<div class="ln sm"><a href="#" data-a="card" data-t="events" data-id="${e.id}"><b>${fd(e.date)}</b> ${esc(e.type)}</a> ${badge(e.status)}<span class="mut"> · ${esc(tName(e.teacherId))}${e.reached ? ' · охват ' + e.reached : ''}</span></div>`).join('') || '<p class="mut sm">Мероприятий не было.</p>'}</div></div></div>
  <div class="bar end mt"><button class="b g r-t" data-a="del" data-t="schools" data-id="${s.id}">Удалить</button><div class="sp"></div><button class="b g" data-a="add" data-t="applicants" data-pre='${esc(JSON.stringify({ schoolId: s.id, city: s.city }))}'>+ Абитуриент</button><button class="b g" data-a="add" data-t="events" data-pre='${esc(JSON.stringify({ schoolId: s.id, type: 'Визит в школу', place: s.name + ', актовый зал', date: addD(7) }))}'>Запланировать визит</button><button class="b" data-a="edit" data-t="schools" data-id="${s.id}">Изменить</button></div>`;
}
function avgEnt(apps) { const x = apps.filter(a => +a.ent > 0); return x.length ? Math.round(x.reduce((s, a) => s + +a.ent, 0) / x.length) : 0; }
function teacherCard(t) {
  const T = today(), days = [...Array(14)].map((_, i) => addD(i)), ld = tLoad(t.id), cur = S.applicants.filter(a => a.teacherId === t.id);
  const ag = days.map(d => { const l = agendaItems(d, t.id).filter(x => x.k !== 'block'); return l.length ? `<div class="agd"><b>${WDS[wdOf(d)]}, ${fds(d)}</b>${agendaHTML(l, false)}</div>` : ''; }).join('');
  return `<div class="bar"><div class="avatar lg" style="background:${t.color}">${initials(t.name)}</div><div><h2>${esc(t.name)}</h2><div class="mut">${esc(t.position)}${t.degree && t.degree !== '—' ? ', ' + esc(t.degree) : ''}</div></div><div class="sp"></div><button class="iconbtn" data-a="close" aria-label="Закрыть">✕</button></div>
  <div class="grid k4 tight">${[['Мероприятий в месяце', ld.ev], ['Консультаций в месяце', ld.cs], ['Курирует абитуриентов', cur.length], ['Занятий в неделю', S.schedule.filter(b => b.teacherId === t.id).length]].map(x => `<div class="mini"><span class="mut sm">${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>
  <div class="kvg">${kv('Телефон', t.phone ? `<a href="tel:${esc(String(t.phone).replace(/\s/g, ''))}">${esc(t.phone)}</a>` : '')}${kv('Email', t.email ? `<a href="mailto:${esc(t.email)}">${esc(t.email)}</a>` : '')}${kv('Кабинет', esc(t.room))}${kv('Свободен сегодня', fmtWins(freeWindows(t.id, T)))}</div>
  <h3>Рабочие часы</h3><div class="hrs">${[1, 2, 3, 4, 5, 6, 7].map(d => { const h = (t.hours || {})[d]; return `<span class="${h ? '' : 'mut'}"><b>${WDS[d]}</b> ${h ? h[0] + '–' + h[1] : 'выходной'}</span>`; }).join('')}</div>
  <h3>Ближайшие 2 недели</h3><div class="scrolly">${ag || '<p class="mut">Встреч и консультаций нет.</p>'}</div>
  <div class="bar end mt"><button class="b g r-t" data-a="del" data-t="teachers" data-id="${t.id}">Удалить</button><div class="sp"></div><button class="b g" data-a="go" data-tc="${t.id}" data-d="${T}">Календарь</button><button class="b g" data-a="schedOf" data-id="${t.id}">Изменить расписание</button><button class="b" data-a="edit" data-t="teachers" data-id="${t.id}">Изменить данные</button></div>`;
}
function eventCard(e) {
  const vs = (IX.visitsByEvent.get(e.id) || []).slice(), s = get('schools', e.schoolId), inEv = new Set(vs.map(v => v.applicantId));
  const cand = S.applicants.filter(a => !inEv.has(a.id)).sort((a, b) => (b.schoolId === e.schoolId) - (a.schoolId === e.schoolId) || a.name.localeCompare(b.name, 'ru'));
  const came = vs.filter(v => v.status === 'Пришёл').length;
  return `<div class="bar"><div class="avatar lg sq">📅</div><div><h2>${esc(e.type)}</h2><div class="mut">${longDate(e.date)}, ${e.from}–${e.to}</div></div><div class="sp"></div>${badge(e.status)}<button class="iconbtn" data-a="close" aria-label="Закрыть">✕</button></div>
  <div class="kvg">${kv('Школа', s ? `<a href="#" data-a="card" data-t="schools" data-id="${s.id}">${esc(s.name)}</a>, ${esc(s.city)}` : '')}${kv('Ответственный', tLink(e.teacherId))}${kv('Место', esc(e.place))}${kv('Участников', (e.reached ? e.reached + ' из ' : '') + (e.people || '—'))}${kv('Анкет / контактов', e.leads)}${kv('Записано абитуриентов', vs.length + (came ? ', пришли ' + came : ''))}</div>
  ${e.result ? `<div class="note">✅ ${esc(e.result)}</div>` : ''}${e.note ? `<div class="note">📝 ${esc(e.note)}</div>` : ''}
  ${!e.teacherId && S.settings.me ? `<div class="note wr">Нет ответственного. <button class="b sm" data-a="signup" data-id="${e.id}">Записаться самому(-ой)</button></div>` : ''}
  <div class="bar"><h3>Участники-абитуриенты (${vs.length})</h3><div class="sp"></div>${s ? `<button class="b g sm" data-a="addAllSchool" data-id="${e.id}">+ Все из «${esc(s.name)}»</button>` : ''}</div>
  <div class="tw"><table class="tbl sm"><tr><th>ФИО</th><th>Школа</th><th>Отметка</th><th>Интерес</th><th></th></tr>
  ${vs.map(v => `<tr><td>${appLink(v.applicantId)}</td><td class="mut">${esc(sName((get('applicants', v.applicantId) || {}).schoolId))}</td><td><select data-vs="${v.id}" data-fld="status" aria-label="Отметка">${V_ST.map(x => `<option ${x === v.status ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><select data-vs="${v.id}" data-fld="interest" aria-label="Интерес"><option value="">—</option>${INTEREST.map(x => `<option ${x === v.interest ? 'selected' : ''}>${x}</option>`).join('')}</select></td><td><button class="b g sm" data-a="unvisit" data-id="${v.id}" aria-label="Убрать">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="mut">Никто не записан. Добавьте абитуриентов ниже.</td></tr>'}</table></div>
  <div class="bar"><select id="addVis" aria-label="Абитуриент"><option value="">Выберите абитуриента…</option>${cand.map(a => `<option value="${a.id}">${esc(a.name)} — ${esc(sName(a.schoolId))}</option>`).join('')}</select><button class="b g" data-a="addVisit" data-id="${e.id}">Добавить</button></div>
  <div class="bar end mt"><button class="b g r-t" data-a="del" data-t="events" data-id="${e.id}">Удалить</button><div class="sp"></div><button class="b g" data-a="dupEv" data-id="${e.id}">Дублировать</button><button class="b g" data-a="go" data-tc="${e.teacherId}" data-d="${e.date}">В календаре</button>${e.status === 'Запланировано' ? `<button class="b g" data-a="doneEv" data-id="${e.id}">Отметить проведённым</button>` : ''}<button class="b" data-a="edit" data-t="events" data-id="${e.id}">Изменить</button></div>`;
}

/* ===== Откуда абитуриенты (география) ===== */
const GEO = { st: '', prog: '', by: 'city', open: new Set(), q: '' };
const GEO_ST = [['', 'Все абитуриенты'], ['docs+', 'Подали документы и зачисленные'], ...A_ST.map(s => [s, s])];
function geo() {
  const A = geoList();
  const keyOf = a => GEO.by === 'region' ? ((get('schools', a.schoolId) || {}).region || 'Не указан') : (a.city || 'Не указан');
  const groups = new Map(); A.forEach(a => { const k = keyOf(a); (groups.get(k) || groups.set(k, []).get(k)).push(a); });
  const G = [...groups].sort((a, b) => b[1].length - a[1].length); GEO.keys = G.map(g => g[0]); const mx = Math.max(1, ...G.map(g => g[1].length));
  const noApps = S.schools.filter(s => !(IX.appsBySchool.get(s.id) || []).length);
  const schoolsN = new Set(A.map(a => a.schoolId).filter(Boolean)).size;
  return `<div class="ph"><div><h1>Откуда абитуриенты</h1><p class="mut">Кто из какого города и какой школы пришёл. Раскройте город, затем школу, чтобы увидеть людей.</p></div><div class="sp"></div>${helpBtn('geo')}<button class="b g" data-a="geoExp">В Excel</button></div>
  <div class="card"><div class="bar tools"><select id="geoSt" aria-label="Статус">${GEO_ST.map(([v, l]) => `<option value="${esc(v)}" ${GEO.st === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>
  <select id="geoPr" aria-label="Направление"><option value="">Все направления</option>${PROGRAMS.map(p => `<option ${GEO.prog === p ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>
  <div class="seg" role="group"><button class="${GEO.by === 'city' ? 'on' : ''}" data-a="geoBy" data-v="city">По городам</button><button class="${GEO.by === 'region' ? 'on' : ''}" data-a="geoBy" data-v="region">По областям</button></div>
  <div class="sp"></div><button class="b g sm" data-a="geoAll" data-v="1">Раскрыть всё</button><button class="b g sm" data-a="geoAll" data-v="0">Свернуть</button></div>
  <div class="grid k4 tight">${[['Человек в выборке', A.length], [GEO.by === 'city' ? 'Городов' : 'Областей', G.length], ['Школ и колледжей', schoolsN], ['Средний балл ЕНТ', avgEnt(A) || '—']].map(x => `<div class="mini"><span class="mut sm">${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div></div>
  <div class="geo">${G.map(([k, list]) => {
    const enr = list.filter(a => a.status === 'Зачислен').length, docs = list.filter(a => a.status === 'Подал документы').length;
    const bySch = new Map(); list.forEach(a => { (bySch.get(a.schoolId) || bySch.set(a.schoolId, []).get(a.schoolId)).push(a); });
    const op = GEO.open.has(k);
    return `<details class="card gc" data-k="${esc(k)}" ${op ? 'open' : ''}><summary><span class="gn">📍 <b>${esc(k)}</b></span><span class="bt"><i style="width:${list.length / mx * 100}%"></i></span><span class="gs3"><b>${list.length}</b> чел.</span><span class="mut sm gs4">подали ${docs} · зачислено ${enr} · ЕНТ ${avgEnt(list) || '—'}</span></summary>
    ${op ? `<div class="tw"><table class="tbl sm"><tr><th>Школа / колледж</th><th>Город</th><th>Всего</th>${A_ST.map(s => `<th>${s}</th>`).join('')}<th>Конверсия</th></tr>
    ${[...bySch].sort((a, b) => b[1].length - a[1].length).map(([sid, l]) => `<tr><td><details><summary><b>${esc(sName(sid))}</b></summary><div class="ppl">${l.map(a => `<div><a href="#" data-a="card" data-t="applicants" data-id="${a.id}">${esc(a.name)}</a> ${badge(a.status)} <span class="mut">${esc(a.program)}${a.ent ? ', ЕНТ ' + a.ent : ''}</span></div>`).join('')}</div></details></td><td class="mut">${esc((get('schools', sid) || {}).city || '')}</td><td><b>${l.length}</b></td>${A_ST.map(s => `<td>${l.filter(a => a.status === s).length || '<span class="mut">·</span>'}</td>`).join('')}<td>${pct(l.filter(a => a.status === 'Зачислен').length, l.length)}%</td></tr>`).join('')}</table></div>` : ''}
    </details>`;
  }).join('') || '<div class="card"><p class="mut">По выбранным условиям никого нет.</p></div>'}</div>
  <div class="grid two"><div class="card"><h2>По направлениям и городам</h2>${matrix(A, keyOf, G.slice(0, 8).map(g => g[0]))}</div>
  <div class="card"><h2>Школы без абитуриентов (${noApps.length})</h2><p class="mut sm">Здесь стоит провести визит.</p>${noApps.map(s => `<div class="ln sm"><a href="#" data-a="card" data-t="schools" data-id="${s.id}">${esc(s.name)}</a> <span class="mut">· ${esc(s.city)} · последний визит: ${fd(lastVisit(s.id)) || 'не было'}</span></div>`).join('') || '<p class="mut">Из всех школ уже есть абитуриенты 👍</p>'}</div></div>`;
}
function matrix(A, keyOf, keys) {
  return `<div class="tw"><table class="tbl sm mx"><tr><th></th>${keys.map(k => `<th>${esc(k)}</th>`).join('')}</tr>${PROGRAMS.map(p => `<tr><td class="nw">${esc(p)}</td>${keys.map(k => { const n = A.filter(a => a.program === p && keyOf(a) === k).length; return `<td><span class="heat" style="--h:${Math.min(1, n / 8)}">${n || ''}</span></td>`; }).join('')}</tr>`).join('')}</table></div>`;
}

/* ===== Моё расписание ===== */
function my() {
  const me = get('teachers', S.settings.me), T = today();
  const pickMe = `<select id="meSel" aria-label="Кто вы"><option value="">— выберите себя —</option>${S.teachers.map(t => `<option value="${t.id}" ${t.id === S.settings.me ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>`;
  if (!me) return `<div class="ph"><div><h1>Моё расписание</h1><p class="mut">Выберите себя в списке — и здесь будут ваши встречи, консультации и абитуриенты.</p></div></div><div class="card"><label class="lbl">Я —${pickMe}</label></div>`;
  const days = [...Array(14)].map((_, i) => addD(i));
  const open = S.events.filter(e => !e.teacherId && e.status === 'Запланировано' && e.date >= T).sort((a, b) => a.date.localeCompare(b.date));
  const mine = S.applicants.filter(a => a.teacherId === me.id).sort((a, b) => A_ST.indexOf(a.status) - A_ST.indexOf(b.status));
  return `<div class="ph"><div><h1>Моё расписание</h1><p class="mut">${esc(me.name)} · ${esc(me.position)}</p></div><div class="sp"></div>${helpBtn('my')}<label class="lbl inl">Я —${pickMe}</label></div>
  <div class="bar"><button class="b" data-a="add" data-t="consultations" data-pre='${esc(JSON.stringify({ teacherId: me.id }))}'>+ Записать абитуриента ко мне</button><button class="b g" data-a="add" data-t="events" data-pre='${esc(JSON.stringify({ teacherId: me.id }))}'>+ Моё мероприятие</button><button class="b g" data-a="schedOf" data-id="${me.id}">Изменить моё расписание</button><button class="b g" data-a="go" data-tc="${me.id}" data-d="${T}">Мой календарь</button></div>
  <div class="grid two"><div class="card"><h2>Сегодня, ${longDate(T)}</h2>${agendaHTML(agendaItems(T, me.id), false)}<h3>Свободные окна сегодня</h3><p>${fmtWins(freeWindows(me.id, T))}</p></div>
  <div class="card"><h2>Нужен ответственный (${open.length})</h2><p class="mut sm">Мероприятия без преподавателя. Нажмите «Записаться», если вам удобно.</p>
  ${open.map(e => { const c = conflict(me.id, e.date, e.from, e.to); return `<div class="ln sm"><b>${fd(e.date)} ${e.from}–${e.to}</b> · <a href="#" data-a="card" data-t="events" data-id="${e.id}">${esc(e.type)}</a>${e.schoolId ? ' · ' + esc(sName(e.schoolId)) : ''}<br>${c ? `<span class="bad-t sm">у вас занято: ${esc(c.label)}</span>` : `<button class="b sm" data-a="signup" data-id="${e.id}">Записаться</button>`}</div>`; }).join('') || '<p class="mut">Все мероприятия распределены.</p>'}</div></div>
  <div class="card mt"><h2>Ближайшие 14 дней</h2><div class="agcols">${days.map(d => { const l = agendaItems(d, me.id); return `<div class="agd ${d === T ? 'today' : ''}"><b>${WDS[wdOf(d)]}, ${fds(d)}</b>${l.length ? agendaHTML(l, false) : `<p class="mut sm">${workHours(me.id, d) ? 'свободно' : 'выходной'}</p>`}</div>`; }).join('')}</div></div>
  <div class="card mt"><div class="bar"><h2>Мои абитуриенты (${mine.length})</h2><div class="sp"></div><span class="mut sm">вы указаны куратором</span></div><div class="tw"><table class="tbl sm"><tr><th>ФИО</th><th>Школа</th><th>Город</th><th>Направление</th><th>Статус</th><th></th></tr>${mine.map(a => `<tr><td>${appLink(a.id)}</td><td>${esc(sName(a.schoolId))}</td><td>${esc(a.city)}</td><td>${esc(a.program)}</td><td>${badge(a.status)}</td><td class="nw"><button class="b g sm" data-a="add" data-t="consultations" data-pre='${esc(JSON.stringify({ applicantId: a.id, teacherId: me.id }))}'>Консультация</button></td></tr>`).join('') || '<tr><td colspan="6" class="mut">Нет закреплённых абитуриентов.</td></tr>'}</table></div></div>`;
}

/* ===== Расписание преподавателей (рабочие часы + занятия) ===== */
const SCH = { tid: '' };
function sched() {
  if (!SCH.tid || !get('teachers', SCH.tid)) SCH.tid = get('teachers', S.settings.me) ? S.settings.me : (S.teachers[0] || {}).id;
  const t = get('teachers', SCH.tid);
  if (!t) return `<div class="ph"><h1>Расписание</h1></div><div class="card"><p class="mut">Сначала добавьте преподавателей.</p><button class="b" data-a="add" data-t="teachers">+ Преподаватель</button></div>`;
  const bl = S.schedule.filter(b => b.teacherId === t.id);
  return `<div class="ph"><div><h1>Расписание преподавателей</h1><p class="mut">Рабочие часы и постоянные занятия. Они учитываются при проверке пересечений и в «свободных окнах».</p></div><div class="sp"></div>${helpBtn('sched')}</div>
  <div class="card"><div class="bar"><label class="lbl inl">Преподаватель<select id="schT">${S.teachers.map(x => `<option value="${x.id}" ${x.id === t.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label><div class="sp"></div><button class="b g" data-a="go" data-tc="${t.id}" data-d="${today()}" data-w="1">Открыть неделю в календаре</button></div></div>
  <div class="grid two">
  <div class="card"><h2>Рабочие часы</h2><p class="mut sm">Снимите галочку, если день нерабочий.</p><form id="hrsF"><table class="tbl sm">${[1, 2, 3, 4, 5, 6, 7].map(d => { const h = (t.hours || {})[d]; return `<tr><td><label class="ckl"><input type="checkbox" name="on${d}" ${h ? 'checked' : ''}> ${WD[d]}</label></td><td><input type="time" name="f${d}" value="${h ? h[0] : S.settings.dayFrom}" step="300" aria-label="С"></td><td><input type="time" name="t${d}" value="${h ? h[1] : S.settings.dayTo}" step="300" aria-label="До"></td></tr>`; }).join('')}</table>
  <div class="bar end"><button type="button" class="b g" data-a="hrsAll">Применить ко всем</button><button class="b">Сохранить часы</button></div></form></div>
  <div class="card"><h2>Как это работает</h2><ul class="tips"><li>Занятия (пары, заседания, приёмные часы) повторяются каждую неделю.</li><li>В это время преподавателя нельзя поставить на мероприятие или консультацию — сайт покажет пересечение.</li><li>Разовые встречи переносятся в <a href="#/cal">Календаре</a>: перетащите встречу мышкой на другой день или время.</li><li>Если пара отменилась на одну неделю — удалять её не нужно: создайте мероприятие, сайт подскажет пересечение, и вы решите сами.</li></ul></div></div>
  <div class="card mt"><div class="bar"><h2>Занятия по дням недели</h2><div class="sp"></div><button class="b" data-a="add" data-t="schedule" data-pre='${esc(JSON.stringify({ teacherId: t.id }))}'>+ Добавить занятие</button></div>
  <div class="wkg">${[1, 2, 3, 4, 5, 6].map(d => `<div class="wkd"><div class="bar"><b>${WD[d]}</b><div class="sp"></div><button class="b g sm" data-a="add" data-t="schedule" data-pre='${esc(JSON.stringify({ teacherId: t.id, wd: d }))}' aria-label="Добавить на ${WD[d]}">+</button></div>
   ${bl.filter(b => b.wd === d).sort((a, b) => toMin(a.from) - toMin(b.from)).map(b => `<div class="blk" style="--c:${t.color}"><b>${b.from}–${b.to}</b> ${esc(b.title || b.type)}${b.room ? `<span class="mut sm"> · ауд. ${esc(b.room)}</span>` : ''}<span class="blk-a"><button class="lnk" data-a="edit" data-t="schedule" data-id="${b.id}">изменить</button><button class="lnk r-t" data-a="del" data-t="schedule" data-id="${b.id}">удалить</button></span></div>`).join('') || `<p class="mut sm">${(t.hours || {})[d] ? 'занятий нет' : 'выходной'}</p>`}</div>`).join('')}</div></div>`;
}

/* ===== Настройки ===== */
function settingsView() {
  const st = S.settings, pl = st.plan || {};
  const used = (() => { try { return (localStorage.getItem(KEY) || '').length * 2; } catch (x) { return 0; } })();
  return `<div class="ph"><div><h1>Настройки</h1><p class="mut">Данные кафедры, план приёма, тема, резервные копии.</p></div><div class="sp"></div>${helpBtn('settings')}</div>
  <div class="grid two"><form class="card" id="setF"><h2>Общие</h2><div class="fg">
   <label>Университет<input name="univ" value="${esc(st.univ)}"></label><label>Кафедра<input name="dept" value="${esc(st.dept)}"></label>
   <label>Приёмная кампания<input name="year" value="${esc(st.year)}"></label><label>Я — (для «Моего расписания»)<select name="me"><option value="">—</option>${S.teachers.map(t => `<option value="${t.id}" ${t.id === st.me ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></label>
   <label>Рабочий день по умолчанию, с<input type="time" name="dayFrom" value="${esc(st.dayFrom)}"></label><label>до<input type="time" name="dayTo" value="${esc(st.dayTo)}"></label>
   <label>Тема<select name="theme"><option value="dark" ${st.theme !== 'light' ? 'selected' : ''}>Тёмно-синяя</option><option value="light" ${st.theme === 'light' ? 'selected' : ''}>Светлая</option></select></label><label>Строк в таблицах<select name="pageSize">${[10, 25, 50, 100].map(n => `<option ${+st.pageSize === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
   </div><h3>План приёма (мест)</h3><div class="fg">${PROGRAMS.map(p => `<label>${esc(p)}<input type="number" min="0" name="plan_${PROGRAMS.indexOf(p)}" value="${esc(pl[p] ?? '')}"></label>`).join('')}</div>
   <div class="bar end"><button class="b">Сохранить настройки</button></div></form>
  <div><div class="card"><h2>Резервная копия</h2><p class="mut sm">Все данные хранятся в этом браузере на этом компьютере (занято ≈ ${Math.round(used / 1024)} КБ). Чтобы перенести на другой компьютер или не потерять, скачайте копию и потом восстановите её.</p>
   <div class="bar"><button class="b" data-a="backup">⇩ Скачать копию (.json)</button><button class="b g" data-a="restore">⇧ Восстановить из копии</button></div>
   <div class="bar"><button class="b g" data-a="expAll">Экспорт всего в Excel</button><button class="b g" data-a="tplAll">Шаблон для импорта</button></div></div>
   <div class="card mt"><h2>Сброс</h2><p class="mut sm">Осторожно: эти действия заменяют все ваши записи. Перед этим сделайте резервную копию.</p><div class="bar"><button class="b g" data-a="reset">Вернуть демо-данные</button><button class="b r" data-a="wipe">Очистить всё и начать с нуля</button></div></div>
   <div class="card mt"><h2>Журнал действий</h2><div class="scrolly">${S.log.slice(0, 60).map(l => `<div class="ln sm"><span class="mut">${new Date(l.d).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span> ${esc(l.t)}</div>`).join('') || '<p class="mut">Пусто</p>'}</div></div></div></div>`;
}

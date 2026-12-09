'use strict';
/* ===== Отчёты ===== */
const REP = { kind: 'svod', from: '', to: '' };
function acadStart() { const T = today(), y = +T.slice(0, 4), m = +T.slice(5, 7); return (m >= 9 ? y : y - 1) + '-09-01'; }
function reachedIn(a, st, f, t) { return (a.history || []).some(h => h.s === st && h.d >= f && h.d <= t); }
const REPORTS = {
  svod: { t: 'Сводный отчёт за период', d: 'Главные цифры: мероприятия, охват, консультации, движение абитуриентов', f: (F, T) => {
    const ev = S.events.filter(e => e.date >= F && e.date <= T), done = ev.filter(e => e.status === 'Проведено');
    const cs = S.consultations.filter(c => c.date >= F && c.date <= T);
    const rows = [['Мероприятий проведено', done.length], ...E_TY.map(t => ['   в т.ч. ' + t.toLowerCase(), done.filter(e => e.type === t).length]).filter(r => r[1]),
      ['Мероприятий отменено', ev.filter(e => e.status === 'Отменено').length], ['Мероприятий запланировано', ev.filter(e => e.status === 'Запланировано').length],
      ['Охвачено участников', done.reduce((a, e) => a + (+e.reached || 0), 0)], ['Собрано анкет / контактов', done.reduce((a, e) => a + (+e.leads || 0), 0)],
      ['Школ и колледжей посещено', new Set(done.filter(e => e.schoolId).map(e => e.schoolId)).size],
      ['Консультаций проведено', cs.filter(c => c.status === 'Проведена').length], ['Не пришли на консультацию', cs.filter(c => c.status === 'Не пришёл').length],
      ['Новых абитуриентов', S.applicants.filter(a => a.added >= F && a.added <= T).length], ['Подали документы за период', S.applicants.filter(a => reachedIn(a, 'Подал документы', F, T)).length],
      ['Зачислено за период', S.applicants.filter(a => reachedIn(a, 'Зачислен', F, T)).length], ['Отказов за период', S.applicants.filter(a => reachedIn(a, 'Отказ', F, T)).length]];
    return { head: ['Показатель', 'Значение'], rows };
  } },
  events: { t: 'Проведённые мероприятия', d: 'Список с охватом и результатами', f: (F, T) => ({
    head: ['Дата', 'Время', 'Тип', 'Школа', 'Город', 'Ответственный', 'Охват', 'Анкет', 'Результат'],
    rows: S.events.filter(e => e.date >= F && e.date <= T && e.status === 'Проведено').sort((a, b) => a.date.localeCompare(b.date)).map(e => [fd(e.date), e.from + '–' + e.to, e.type, nameOf('schools', e.schoolId), (get('schools', e.schoolId) || {}).city || '', nameOf('teachers', e.teacherId), e.reached, e.leads, e.result]) }) },
  schools: { t: 'Эффективность по школам', d: 'Сколько встреч и сколько людей пришло из каждой школы', f: (F, T) => ({
    head: ['Школа / колледж', 'Город', 'Тип', 'Мероприятий за период', 'Охват', 'Абитуриентов всего', 'Подали + зачислены', 'Зачислено', 'Конверсия, %', 'Последний визит'],
    rows: S.schools.map(s => { const ev = (IX.eventsBySchool.get(s.id) || []).filter(e => e.date >= F && e.date <= T && e.status === 'Проведено'), ap = IX.appsBySchool.get(s.id) || [], en = ap.filter(a => a.status === 'Зачислен').length;
      return [s.name, s.city, s.type, ev.length, ev.reduce((a, e) => a + (+e.reached || 0), 0), ap.length, ap.filter(a => ['Подал документы', 'Зачислен'].includes(a.status)).length, en, pct(en, ap.length), fd(lastVisit(s.id))]; }).sort((a, b) => b[5] - a[5]) }) },
  cities: { t: 'По городам и областям', d: 'Кто откуда: города, школы, баллы', f: () => {
    const m = new Map(); S.applicants.forEach(a => { const k = a.city || 'Не указан'; (m.get(k) || m.set(k, []).get(k)).push(a); });
    return { head: ['Город', 'Область', 'Школ', 'Абитуриентов', 'Подали документы', 'Зачислено', 'Средний ЕНТ', 'Конверсия, %'],
      rows: [...m].map(([c, l]) => { const s = S.schools.find(x => x.city === c); const en = l.filter(a => a.status === 'Зачислен').length; return [c, s ? s.region : '', new Set(l.map(a => a.schoolId)).size, l.length, l.filter(a => a.status === 'Подал документы').length, en, avgEnt(l) || '', pct(en, l.length)]; }).sort((a, b) => b[3] - a[3]) };
  } },
  teachers: { t: 'Нагрузка преподавателей', d: 'Мероприятия, консультации и часы за период', f: (F, T) => ({
    head: ['Преподаватель', 'Должность', 'Мероприятий', 'Часов на мероприятиях', 'Консультаций', 'Часов консультаций', 'Курирует', 'Из них зачислено'],
    rows: S.teachers.map(t => { const ev = S.events.filter(e => e.teacherId === t.id && e.date >= F && e.date <= T && e.status === 'Проведено'), cs = S.consultations.filter(c => c.teacherId === t.id && c.date >= F && c.date <= T && c.status === 'Проведена'), cu = S.applicants.filter(a => a.teacherId === t.id);
      const h = l => +(l.reduce((a, x) => a + toMin(x.to) - toMin(x.from), 0) / 60).toFixed(1);
      return [t.name, t.position, ev.length, h(ev), cs.length, h(cs), cu.length, cu.filter(a => a.status === 'Зачислен').length]; }).sort((a, b) => b[2] + b[4] - a[2] - a[4]) }) },
  programs: { t: 'Направления и план приёма', d: 'Выполнение плана по каждому направлению', f: () => ({
    head: ['Направление', 'План, мест', 'Абитуриентов (1-й выбор)', 'Подали документы', 'Зачислено', 'Выполнение плана, %', 'Средний ЕНТ'],
    rows: PROGRAMS.map(p => { const l = S.applicants.filter(a => a.program === p), en = l.filter(a => a.status === 'Зачислен').length, pl = +(S.settings.plan || {})[p] || 0; return [p, pl || '', l.length, l.filter(a => a.status === 'Подал документы').length, en, pl ? pct(en, pl) : '', avgEnt(l) || '']; }) }) },
  enrolled: { t: 'Зачисленные: кто откуда', d: 'Список зачисленных со школой и городом', f: () => ({
    head: ['ФИО', 'Школа / колледж', 'Город', 'Направление', 'ЕНТ', 'Форма', 'Откуда узнал', 'Куратор', 'Дата зачисления'],
    rows: S.applicants.filter(a => a.status === 'Зачислен').sort((a, b) => a.name.localeCompare(b.name, 'ru')).map(a => [a.name, nameOf('schools', a.schoolId), a.city, a.program, a.ent, a.grant, a.source, nameOf('teachers', a.teacherId), fd(((a.history || []).filter(h => h.s === 'Зачислен').pop() || {}).d)]) }) },
  sources: { t: 'Каналы привлечения', d: 'Какие источники приводят абитуриентов, которые доходят до зачисления', f: () => ({
    head: ['Источник', 'Абитуриентов', 'Были на консультации', 'Подали документы', 'Зачислено', 'Конверсия, %'],
    rows: SOURCES.map(s => { const l = S.applicants.filter(a => a.source === s), en = l.filter(a => a.status === 'Зачислен').length; return [s, l.length, l.filter(a => a.status !== 'Новый').length, l.filter(a => ['Подал документы', 'Зачислен'].includes(a.status)).length, en, pct(en, l.length)]; }).sort((a, b) => b[1] - a[1]) }) },
  idle: { t: 'Абитуриенты без консультации', d: 'Кому стоит позвонить в первую очередь', f: () => ({
    head: ['ФИО', 'Телефон', 'Школа', 'Город', 'Направление', 'Статус', 'Дата обращения', 'Дней без ответа', 'Куратор'],
    rows: S.applicants.filter(a => ['Новый', 'Консультация'].includes(a.status) && !(IX.consByApp.get(a.id) || []).length).sort((a, b) => a.added.localeCompare(b.added)).map(a => [a.name, a.phone, nameOf('schools', a.schoolId), a.city, a.program, a.status, fd(a.added), daysBetween(a.added, today()), nameOf('teachers', a.teacherId)]) }) }
};
function reports() {
  if (!REP.from) { REP.from = acadStart(); REP.to = today(); }
  const R = REPORTS[REP.kind], res = R.f(REP.from, REP.to);
  return `<div class="ph noprint"><div><h1>Отчёты</h1><p class="mut">Выберите отчёт и период. Готовый отчёт можно скачать в Excel или распечатать / сохранить в PDF.</p></div><div class="sp"></div>${helpBtn('reports')}</div>
  <div class="card noprint"><div class="bar tools"><label class="lbl inl">С<input type="date" id="rF" value="${REP.from}"></label><label class="lbl inl">по<input type="date" id="rT" value="${REP.to}"></label>
  <button class="b g sm" data-a="rper" data-v="month">Этот месяц</button><button class="b g sm" data-a="rper" data-v="prev">Прошлый месяц</button><button class="b g sm" data-a="rper" data-v="q">3 месяца</button><button class="b g sm" data-a="rper" data-v="year">Учебный год</button></div>
  <div class="rep-g">${Object.entries(REPORTS).map(([k, r]) => `<button class="rep ${k === REP.kind ? 'on' : ''}" data-a="rkind" data-v="${k}"><b>${r.t}</b><span>${r.d}</span></button>`).join('')}</div></div>
  <div class="card mt printable"><div class="bar"><div><h2>${R.t}</h2><p class="mut sm">${esc(S.settings.univ)}, ${esc(S.settings.dept)} · период ${fd(REP.from)} – ${fd(REP.to)} · строк: ${res.rows.length}</p></div><div class="sp"></div>
  <span class="noprint"><button class="b g" data-a="rcsv">CSV</button> <button class="b g" data-a="rprint">🖨 Печать / PDF</button> <button class="b" data-a="rxls">⇩ Скачать в Excel</button></span></div>
  <div class="tw"><table class="tbl rep-t"><tr>${res.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr>${res.rows.map(r => `<tr>${r.map((v, i) => `<td class="${typeof v === 'number' ? 'n' : ''}">${i === 0 && REP.kind === 'svod' ? esc(v) : esc(v)}</td>`).join('')}</tr>`).join('') || `<tr><td colspan="${res.head.length}" class="mut">За этот период данных нет.</td></tr>`}</table></div>
  <p class="print-only sm">Сформировано ${new Date().toLocaleString('ru-RU')} в АРМ профориентации</p></div>`;
}
function setPeriod(v) {
  const T = today(), y = +T.slice(0, 4), m = +T.slice(5, 7);
  if (v === 'month') { REP.from = T.slice(0, 8) + '01'; REP.to = T; }
  if (v === 'prev') { const d = new Date(y, m - 2, 1); REP.from = iso(d); REP.to = iso(new Date(y, m - 1, 0)); }
  if (v === 'q') { REP.from = addD(-90); REP.to = T; }
  if (v === 'year') { REP.from = acadStart(); REP.to = T; }
}

/* ===== Excel: ленивое подключение библиотеки, запасной вариант CSV ===== */
let XLP = null;
function loadXLSX() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  if (XLP) return XLP;
  XLP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'; s.async = true;
    const t = setTimeout(() => { no(new Error('timeout')); }, 12000);
    s.onload = () => { clearTimeout(t); window.XLSX ? ok(window.XLSX) : no(new Error('no lib')); }; s.onerror = () => { clearTimeout(t); no(new Error('load')); };
    document.head.appendChild(s);
  }).catch(e => { XLP = null; throw e; });
  return XLP;
}
async function exportBook(sheets, base) {
  toast('Готовлю файл…');
  try {
    const X = await loadXLSX(), wb = X.utils.book_new();
    sheets.forEach(sh => {
      const ws = X.utils.aoa_to_sheet(sh.rows);
      ws['!cols'] = sh.rows[0].map((_, i) => ({ wch: Math.min(60, Math.max(8, ...sh.rows.slice(0, 200).map(r => String(r[i] ?? '').length + 2))) }));
      ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(0, sh.rows.length - 1), c: sh.rows[0].length - 1 } }) };
      X.utils.book_append_sheet(wb, ws, sh.name.slice(0, 31));
    });
    X.writeFile(wb, base + '_' + today() + '.xlsx'); toast('Файл Excel скачан');
  } catch (e) {
    sheets.forEach(sh => download(base + (sheets.length > 1 ? '_' + sh.name.replace(/\s+/g, '_') : '') + '_' + today() + '.csv', toCSV(sh.rows), 'text/csv;charset=utf-8'));
    toast('Нет интернета для Excel-библиотеки — сохранено в CSV (открывается в Excel)');
  }
}
function entSheet(ent, list) {
  const F = ENT[ent].fields;
  return { name: ENT[ent].title, rows: [F.map(f => f.l), ...(list || S[ent]).map(r => F.map(f => { const v = fieldText(f, r); return f.t === 'number' && v !== '' ? +v : v; }))] };
}
const EXP_ENTS = ['applicants', 'schools', 'events', 'consultations', 'visits', 'teachers'];
function exportAll() {
  const sh = EXP_ENTS.map(e => entSheet(e));
  const sc = S.schedule.slice().sort((a, b) => a.teacherId.localeCompare(b.teacherId) || a.wd - b.wd);
  sh.push({ name: 'Расписание', rows: [['Преподаватель', 'День недели', 'Начало', 'Конец', 'Вид', 'Название', 'Аудитория'], ...sc.map(b => [nameOf('teachers', b.teacherId), WD[b.wd], b.from, b.to, b.type, b.title, b.room])] });
  exportBook(sh, 'ARM_proforientaciya');
}
function templateFor(ents) {
  const ex = {
    applicants: ['Иванова Анна', 'Ж', '01.05.2008', 'Школа-лицей №15', 'Астана', '11 класс', 'Программная инженерия', '', 112, '+7 701 000 00 00', 'anna@mail.kz', 'Мама: +7 702 000 00 00', 'Соцсети', 'Ахметов Арман Болатович', 'Новый', '', fd(today()), ''],
    schools: ['Школа №1', 'Школа', 'Астана', 'г. Астана', 'ул. Абая, 1', 'Иванова И.И.', '+7 717 000 00 00', 'school@edu.kz', 60, 'Есть', ''],
    events: [fd(addD(7)), '10:00', '11:30', 'Визит в школу', 'Школа-лицей №15', 'Ахметов Арман Болатович', 'Актовый зал', 40, 'Запланировано', '', '', '', ''],
    teachers: ['Иванов Иван Иванович', 'Доцент', 'к.т.н.', '301', '+7 701 000 00 00', 'ivanov@kafedra.edu.kz', '#5b8cff', ''],
    consultations: ['Иванова Анна', 'Ахметов Арман Болатович', fd(addD(3)), '15:00', '15:30', 'Очно', 'Выбор направления', 'Запланирована', ''],
    visits: ['', 'Иванова Анна', 'Пришёл', 'Высокий', '']
  };
  exportBook(ents.map(e => { const sh = entSheet(e, []); if (ex[e]) sh.rows.push(ex[e]); return sh; }), ents.length > 1 ? 'Shablon_importa' : 'Shablon_' + e2lat(ents[0]));
}
const e2lat = e => ({ applicants: 'abiturienty', schools: 'shkoly', events: 'meropriyatiya', teachers: 'prepodavateli', consultations: 'konsultacii', visits: 'poseshcheniya' }[e] || e);

/* ===== Импорт ===== */
let PENDING = null;
async function importFile(fl) {
  const name = fl.name.toLowerCase();
  if (name.endsWith('.json')) return restoreFile(fl);
  let sheets = [];
  try {
    if (name.endsWith('.csv')) sheets = [{ name: '', aoa: parseCSV(await fl.text()) }];
    else { toast('Читаю файл…'); const X = await loadXLSX(), wb = X.read(await fl.arrayBuffer(), { type: 'array', cellDates: true }); sheets = wb.SheetNames.map(n => ({ name: n, aoa: X.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: true }) })); }
  } catch (e) { return toast(name.endsWith('.csv') ? 'Не удалось прочитать CSV' : 'Для .xlsx нужен интернет. Сохраните файл как CSV (в Excel: Файл → Сохранить как → CSV) и загрузите снова.'); }
  sheets = sheets.filter(s => s.aoa.length > 1);
  if (!sheets.length) return toast('В файле нет строк с данными');
  const plan = []; const unknown = [];
  sheets.forEach(s => { const ent = guessEnt(s); ent ? plan.push([ent, s]) : unknown.push(s); });
  if (unknown.length) {
    if (ENT[VIEW] && ENT[VIEW].cols.length && !plan.length && unknown.length === 1) plan.push([VIEW, unknown[0]]);
    else if (!plan.length) { PENDING = unknown[0]; return dlg(`<h2>В какой раздел загрузить?</h2><p class="mut">Не удалось определить по заголовкам столбцов. Первая строка файла должна содержать названия столбцов, как в шаблоне.</p><div class="rep-g">${EXP_ENTS.map(e => `<button class="rep" data-a="impTo" data-v="${e}"><b>${ENT[e].title}</b></button>`).join('')}</div><div class="bar end"><button class="b g" data-a="close">Отмена</button></div>`); }
  }
  runImport(plan);
}
function guessEnt(s) {
  const byName = EXP_ENTS.find(e => norm(ENT[e].title) === norm(s.name));
  if (byName) return byName;
  const hdr = (s.aoa[0] || []).map(norm); let best = null, bs = 1;
  EXP_ENTS.forEach(e => { const sc = ENT[e].fields.filter(f => hdr.includes(norm(f.l))).length; if (sc > bs) { bs = sc; best = e; } });
  return best;
}
function runImport(plan) {
  snapshot(); const msg = [];
  // порядок важен: сначала справочники
  const ord = ['teachers', 'schools', 'applicants', 'events', 'consultations', 'visits'];
  plan.sort((a, b) => ord.indexOf(a[0]) - ord.indexOf(b[0])).forEach(([ent, s]) => { const r = importRows(ent, s.aoa); reindex(); msg.push(`${ENT[ent].title}: +${r.add}${r.skip ? ', пропущено ' + r.skip : ''}${r.made ? ', создано связанных ' + r.made : ''}`); });
  commit('Импорт: ' + msg.join('; ')); render();
  dlg(`<h2>Импорт завершён</h2>${msg.map(m => `<p>${esc(m)}</p>`).join('')}<p class="mut sm">Пропускаются пустые строки и записи, которые уже есть (то же ФИО и школа, то же название и т.п.).</p><div class="bar end"><button class="b g" data-a="undo">Отменить импорт</button><button class="b" data-a="close">Готово</button></div>`);
}
function resolveRef(col, val, row, F, made) {
  const v = norm(val); if (!v) return '';
  const list = S[col];
  let r = col === 'events' ? list.find(x => norm(fd(x.date) + ' ' + x.from + ' ' + x.type) === v || norm(fd(x.date) + ' ' + x.type) === v) : list.find(x => norm(x.name) === v) || (col === 'schools' && list.find(x => norm(x.name + ' (' + x.city + ')') === v)) || (col === 'teachers' && list.find(x => norm(shortName(x.name)) === v || norm(x.name).startsWith(v)));
  if (r) return r.id;
  if (col === 'schools') { const c = F.findIndex(f => f.k === 'city'); r = { id: uid(), name: String(val).trim(), city: c >= 0 ? row.city || '' : '', type: /колледж/i.test(val) ? 'Колледж' : /лицей|гимназ/i.test(val) ? 'Лицей / гимназия' : 'Школа', agreement: 'Нет' }; S.schools.push(r); made.n++; return r.id; }
  if (col === 'teachers') { r = { id: uid(), name: String(val).trim(), color: COLORS[S.teachers.length % COLORS.length], hours: { 1: ['09:00', '18:00'], 2: ['09:00', '18:00'], 3: ['09:00', '18:00'], 4: ['09:00', '18:00'], 5: ['09:00', '18:00'], 6: null, 7: null } }; S.teachers.push(r); made.n++; return r.id; }
  return null;
}
function importRows(ent, aoa) {
  const D = ENT[ent], hdr = aoa[0].map(norm), F = D.fields, made = { n: 0 };
  const idx = F.map(f => { let i = hdr.indexOf(norm(f.l)); if (i < 0) i = hdr.indexOf(norm(f.k)); if (i < 0) i = hdr.findIndex(h => h && (norm(f.l).startsWith(h) || h.startsWith(norm(f.l).split(' (')[0]))); return i; });
  let add = 0, skip = 0;
  aoa.slice(1).forEach(row => {
    const raw = {}; F.forEach((f, j) => { raw[f.k] = idx[j] >= 0 ? row[idx[j]] : ''; });
    const o = Object.assign(D.def ? D.def() : {}, {});
    let bad = false;
    F.forEach(f => {
      let v = raw[f.k]; if (v === undefined || v === null) v = '';
      if (f.t === 'date') v = normDate(v); else if (f.t === 'time') v = normTime(v, f.k === 'from' ? '10:00' : '11:00');
      else if (f.t === 'number' || f.num) { v = String(v).trim(); if (f.k === 'wd') { const i = WD.findIndex(w => norm(w) === norm(v)); v = i > 0 ? i : +v || ''; } else v = v === '' ? '' : (+String(v).replace(',', '.').replace(/\s/g, '') || 0); }
      else if (f.t === 'ref') { const id = resolveRef(f.ref, v, { city: String(raw.city || '').trim() }, F, made); if (id === null) { if (f.r) bad = true; v = ''; } else v = id; }
      else if (v instanceof Date) v = iso(v); else v = String(v).trim();
      if (v !== '' || !(f.k in o)) o[f.k] = v;
    });
    const firstReq = F.find(f => f.r);
    if (bad || (firstReq && (o[firstReq.k] === '' || o[firstReq.k] == null))) { skip++; return; }
    // дубликаты
    const dup = ent === 'applicants' ? S.applicants.some(a => norm(a.name) === norm(o.name) && a.schoolId === o.schoolId)
      : ent === 'schools' || ent === 'teachers' ? S[ent].some(x => norm(x.name) === norm(o.name))
        : ent === 'events' ? S.events.some(e => e.date === o.date && e.from === o.from && e.type === o.type && e.teacherId === o.teacherId)
          : ent === 'consultations' ? S.consultations.some(c => c.applicantId === o.applicantId && c.date === o.date && c.from === o.from)
            : ent === 'visits' ? S.visits.some(v => v.eventId === o.eventId && v.applicantId === o.applicantId) : false;
    if (dup) { skip++; return; }
    o.id = uid();
    if (ent === 'applicants') { if (!o.city && o.schoolId) o.city = (get('schools', o.schoolId) || {}).city || ''; o.added = o.added || today(); o.status = A_ST.includes(o.status) ? o.status : 'Новый'; o.history = [{ s: 'Новый', d: o.added }]; if (o.status !== 'Новый') o.history.push({ s: o.status, d: today() }); }
    if (ent === 'teachers') { o.hours = { 1: ['09:00', '18:00'], 2: ['09:00', '18:00'], 3: ['09:00', '18:00'], 4: ['09:00', '18:00'], 5: ['09:00', '18:00'], 6: null, 7: null }; if (!/^#[0-9a-f]{6}$/i.test(o.color)) o.color = COLORS[S.teachers.length % COLORS.length]; }
    if (ent === 'events' && !E_ST.includes(o.status)) o.status = o.date < today() ? 'Проведено' : 'Запланировано';
    S[ent].push(o); if (ent === 'schools' || ent === 'teachers' || ent === 'applicants') reindex(); add++;
  });
  return { add, skip, made: made.n };
}

/* ===== Резервная копия ===== */
function backup() { download('ARM_rezervnaya_kopiya_' + today() + '.json', JSON.stringify(S), 'application/json'); toast('Копия скачана. Храните её в надёжном месте.'); }
async function restoreFile(fl) {
  let obj; try { obj = JSON.parse(await fl.text()); } catch (e) { return toast('Файл повреждён или это не копия АРМ'); }
  if (!obj || !Array.isArray(obj.applicants) || !Array.isArray(obj.events)) return toast('Это не резервная копия АРМ профориентации');
  ask('Заменить все текущие данные копией?', () => { snapshot(); S = obj; S.v = 2; load2(); commit('Восстановлено из резервной копии'); render(); toast('Данные восстановлены', { a: 'undo', l: 'Отменить' }); }, 'Восстановить', `В копии: ${obj.applicants.length} абитуриентов, ${obj.events.length} мероприятий, ${(obj.schools || []).length} школ.`);
}
function load2() { ['teachers', 'schools', 'applicants', 'events', 'consultations', 'visits', 'schedule', 'log'].forEach(k => { if (!Array.isArray(S[k])) S[k] = []; }); S.settings = Object.assign({ theme: 'dark', pageSize: 25, plan: {}, dayFrom: '09:00', dayTo: '18:00' }, S.settings || {}); }

'use strict';
/* ===== Описание разделов: поля формы, столбцы таблицы, фильтры ===== */
const badge = s => s ? `<span class="bd ${BADGE[s] || ''}">${esc(s)}</span>` : '<span class="mut">—</span>';
const refOpts = col => () => S[col].slice().sort((a, b) => a.name.localeCompare(b.name, 'ru')).map(r => [r.id, col === 'schools' ? r.name + ' (' + r.city + ')' : r.name]);
const listOpts = a => () => a.map(x => [x, x]);
const citiesOpts = () => [...new Set(S.schools.map(s => s.city).concat(S.applicants.map(a => a.city)).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ru')).map(x => [x, x]);
const PERIODS = [['today', 'Сегодня'], ['week', 'Эта неделя'], ['next7', 'Ближайшие 7 дней'], ['month', 'Этот месяц'], ['future', 'Предстоящие'], ['past', 'Прошедшие']];
function inPeriod(d, p) {
  if (!p) return true; const T = today();
  switch (p) {
    case 'today': return d === T;
    case 'week': { const w = weekStart(T); return d >= w && d <= addD(6, w); }
    case 'next7': return d >= T && d <= addD(6, T);
    case 'month': return d.slice(0, 7) === T.slice(0, 7);
    case 'future': return d >= T;
    case 'past': return d < T;
  } return true;
}
const appLink = id => { const a = get('applicants', id); return a ? `<a href="#" data-a="card" data-t="applicants" data-id="${a.id}">${esc(a.name)}</a>` : '<span class="mut">—</span>'; };
const schLink = id => { const s = get('schools', id); return s ? `<a href="#" data-a="card" data-t="schools" data-id="${s.id}">${esc(s.name)}</a>` : '<span class="mut">—</span>'; };
const tLink = id => { const t = get('teachers', id); return t ? `<a href="#" data-a="card" data-t="teachers" data-id="${t.id}" class="tl"><i class="cdot" style="background:${t.color}"></i>${esc(shortName(t.name))}</a>` : '<span class="bd wr">нужен ответственный</span>'; };

const ENT = {
  events: {
    title: 'Мероприятия', one: 'мероприятие', help: 'events', sortDef: ['date', -1],
    def: () => ({ date: today(), from: '10:00', to: '11:00', type: E_TY[0], status: 'Запланировано' }),
    fields: [
      { k: 'date', l: 'Дата', t: 'date', r: 1 }, { k: 'from', l: 'Начало', t: 'time', r: 1 }, { k: 'to', l: 'Конец', t: 'time', r: 1 },
      { k: 'type', l: 'Тип', t: 'sel', o: listOpts(E_TY), r: 1 }, { k: 'schoolId', l: 'Школа / колледж', t: 'ref', ref: 'schools', o: refOpts('schools') },
      { k: 'teacherId', l: 'Ответственный преподаватель', t: 'ref', ref: 'teachers', o: refOpts('teachers') },
      { k: 'place', l: 'Место проведения' }, { k: 'people', l: 'Ожидается участников', t: 'number' },
      { k: 'status', l: 'Статус', t: 'sel', o: listOpts(E_ST), r: 1 }, { k: 'reached', l: 'Охвачено фактически', t: 'number' },
      { k: 'leads', l: 'Собрано анкет / контактов', t: 'number' }, { k: 'result', l: 'Результат', t: 'area', w: 1 }, { k: 'note', l: 'Заметка', t: 'area', w: 1 }
    ],
    cols: [
      { k: 'date', l: 'Дата', v: r => `<b>${fd(r.date)}</b><div class="mut sm">${WDS[wdOf(r.date)]}</div>` },
      { k: 'from', l: 'Время', v: r => `${r.from}–${r.to}` },
      { k: 'type', l: 'Тип', v: r => `<a href="#" data-a="card" data-t="events" data-id="${r.id}"><b>${esc(r.type)}</b></a>` }, { k: 'schoolId', l: 'Школа', v: r => schLink(r.schoolId), s: r => sName(r.schoolId), x: r => nameOf('schools', r.schoolId) },
      { k: 'city', l: 'Город', v: r => esc((get('schools', r.schoolId) || {}).city || '—'), s: r => (get('schools', r.schoolId) || {}).city || '' },
      { k: 'teacherId', l: 'Ответственный', v: r => tLink(r.teacherId), s: r => tName(r.teacherId), x: r => nameOf('teachers', r.teacherId) },
      { k: 'people', l: 'Участн.', v: r => r.reached ? `${r.reached}<span class="mut">/${r.people || '—'}</span>` : esc(r.people) },
      { k: 'status', l: 'Статус', v: r => badge(r.status) }
    ],
    filters: [{ k: 'status', l: 'Все статусы', o: listOpts(E_ST) }, { k: 'type', l: 'Все типы', o: listOpts(E_TY) }, { k: 'teacherId', l: 'Все преподаватели', o: refOpts('teachers') }, { k: 'schoolId', l: 'Все школы', o: refOpts('schools') }, { k: '_period', l: 'Любая дата', o: () => PERIODS, f: (r, v) => inPeriod(r.date, v) }]
  },
  applicants: {
    title: 'Абитуриенты', one: 'абитуриента', help: 'applicants', sortDef: ['added', -1],
    def: () => ({ status: 'Новый', added: today(), grade: '11 класс' }),
    fields: [
      { k: 'name', l: 'ФИО', r: 1 }, { k: 'gender', l: 'Пол', t: 'sel', o: listOpts(['М', 'Ж']) }, { k: 'birth', l: 'Дата рождения', t: 'date' },
      { k: 'schoolId', l: 'Школа / колледж', t: 'ref', ref: 'schools', o: refOpts('schools') }, { k: 'city', l: 'Город (заполнится по школе)', t: 'text', list: 'cities' },
      { k: 'grade', l: 'Класс / курс', t: 'sel', o: listOpts(GRADES) },
      { k: 'program', l: 'Направление (1-й выбор)', t: 'sel', o: listOpts(PROGRAMS), r: 1 }, { k: 'program2', l: 'Направление (2-й выбор)', t: 'sel', o: listOpts(PROGRAMS) },
      { k: 'ent', l: 'Балл ЕНТ', t: 'number', max: 140 }, { k: 'phone', l: 'Телефон', t: 'tel' }, { k: 'email', l: 'Email', t: 'email' }, { k: 'parent', l: 'Контакт родителя' },
      { k: 'source', l: 'Откуда узнал о кафедре', t: 'sel', o: listOpts(SOURCES) }, { k: 'teacherId', l: 'Куратор', t: 'ref', ref: 'teachers', o: refOpts('teachers') },
      { k: 'status', l: 'Статус', t: 'sel', o: listOpts(A_ST), r: 1 }, { k: 'grant', l: 'Форма обучения', t: 'sel', o: listOpts(['Грант', 'Платное']) },
      { k: 'added', l: 'Дата обращения', t: 'date' }, { k: 'note', l: 'Заметка', t: 'area', w: 1 }
    ],
    cols: [
      { k: 'name', l: 'ФИО', v: r => `<a href="#" data-a="card" data-t="applicants" data-id="${r.id}"><b>${esc(r.name)}</b></a>` },
      { k: 'schoolId', l: 'Школа', v: r => schLink(r.schoolId), s: r => sName(r.schoolId), x: r => nameOf('schools', r.schoolId) },
      { k: 'city', l: 'Город' }, { k: 'program', l: 'Направление' }, { k: 'ent', l: 'ЕНТ', v: r => r.ent ? `<b>${r.ent}</b>` : '<span class="mut">—</span>' },
      { k: 'phone', l: 'Телефон', v: r => r.phone ? `<a href="tel:${esc(String(r.phone).replace(/\s/g, ''))}" class="nw">${esc(r.phone)}</a>` : '' },
      { k: 'status', l: 'Статус', v: r => badge(r.status) }, { k: 'added', l: 'Обращение', v: r => fd(r.added) }
    ],
    filters: [{ k: 'status', l: 'Все статусы', o: listOpts(A_ST) }, { k: 'program', l: 'Все направления', o: listOpts(PROGRAMS) }, { k: 'city', l: 'Все города', o: citiesOpts }, { k: 'schoolId', l: 'Все школы', o: refOpts('schools') }, { k: 'source', l: 'Все источники', o: listOpts(SOURCES) }]
  },
  consultations: {
    title: 'Консультации', one: 'консультацию', help: 'consultations', sortDef: ['date', -1],
    def: () => ({ date: today(), from: '15:00', to: '15:30', format: 'Очно', status: 'Запланирована' }),
    fields: [
      { k: 'applicantId', l: 'Абитуриент', t: 'ref', ref: 'applicants', o: refOpts('applicants'), r: 1 }, { k: 'teacherId', l: 'Преподаватель', t: 'ref', ref: 'teachers', o: refOpts('teachers'), r: 1 },
      { k: 'date', l: 'Дата', t: 'date', r: 1 }, { k: 'from', l: 'Начало', t: 'time', r: 1 }, { k: 'to', l: 'Конец', t: 'time', r: 1 },
      { k: 'format', l: 'Формат', t: 'sel', o: listOpts(C_FMT) }, { k: 'topic', l: 'Тема' }, { k: 'status', l: 'Статус', t: 'sel', o: listOpts(C_ST), r: 1 }, { k: 'result', l: 'Итог консультации', t: 'area', w: 1 }
    ],
    cols: [
      { k: 'date', l: 'Дата', v: r => `<b>${fd(r.date)}</b> <span class="mut">${WDS[wdOf(r.date)]}</span>` }, { k: 'from', l: 'Время', v: r => `${r.from}–${r.to}` },
      { k: 'applicantId', l: 'Абитуриент', v: r => appLink(r.applicantId), s: r => nameOf('applicants', r.applicantId), x: r => nameOf('applicants', r.applicantId) },
      { k: '_school', l: 'Школа', v: r => esc(sName((get('applicants', r.applicantId) || {}).schoolId)), s: r => sName((get('applicants', r.applicantId) || {}).schoolId) },
      { k: 'teacherId', l: 'Преподаватель', v: r => tLink(r.teacherId), s: r => tName(r.teacherId), x: r => nameOf('teachers', r.teacherId) },
      { k: 'format', l: 'Формат' }, { k: 'topic', l: 'Тема' }, { k: 'status', l: 'Статус', v: r => badge(r.status) }
    ],
    filters: [{ k: 'status', l: 'Все статусы', o: listOpts(C_ST) }, { k: 'teacherId', l: 'Все преподаватели', o: refOpts('teachers') }, { k: 'format', l: 'Любой формат', o: listOpts(C_FMT) }, { k: '_period', l: 'Любая дата', o: () => PERIODS, f: (r, v) => inPeriod(r.date, v) }]
  },
  visits: {
    title: 'Посещения', one: 'посещение', help: 'visits', sortDef: ['_date', -1],
    def: () => ({ status: 'Записан' }),
    fields: [
      { k: 'eventId', l: 'Мероприятие', t: 'ref', ref: 'events', o: () => S.events.slice().sort((a, b) => b.date.localeCompare(a.date)).map(e => [e.id, fd(e.date) + ' ' + e.from + ' · ' + e.type + (e.schoolId ? ' · ' + sName(e.schoolId) : '')]), r: 1 },
      { k: 'applicantId', l: 'Абитуриент', t: 'ref', ref: 'applicants', o: refOpts('applicants'), r: 1 },
      { k: 'status', l: 'Отметка', t: 'sel', o: listOpts(V_ST), r: 1 }, { k: 'interest', l: 'Интерес', t: 'sel', o: listOpts(INTEREST) }, { k: 'comment', l: 'Комментарий', t: 'area', w: 1 }
    ],
    cols: [
      { k: '_date', l: 'Дата', v: r => fd((get('events', r.eventId) || {}).date), s: r => (get('events', r.eventId) || {}).date || '', x: r => fd((get('events', r.eventId) || {}).date) },
      { k: 'eventId', l: 'Мероприятие', v: r => { const e = get('events', r.eventId); return e ? `<a href="#" data-a="card" data-t="events" data-id="${e.id}">${esc(e.type)}</a>` : '—'; }, s: r => (get('events', r.eventId) || {}).type || '', x: r => { const e = get('events', r.eventId); return e ? e.type + ' ' + fd(e.date) : ''; } },
      { k: 'applicantId', l: 'Абитуриент', v: r => appLink(r.applicantId), s: r => nameOf('applicants', r.applicantId), x: r => nameOf('applicants', r.applicantId) },
      { k: '_school', l: 'Школа', v: r => esc(sName((get('applicants', r.applicantId) || {}).schoolId)), s: r => sName((get('applicants', r.applicantId) || {}).schoolId) },
      { k: 'status', l: 'Отметка', v: r => badge(r.status) }, { k: 'interest', l: 'Интерес', v: r => badge(r.interest) }, { k: 'comment', l: 'Комментарий' }
    ],
    filters: [{ k: 'status', l: 'Все отметки', o: listOpts(V_ST) }, { k: 'interest', l: 'Любой интерес', o: listOpts(INTEREST) }]
  },
  schools: {
    title: 'Школы и колледжи', one: 'учебное заведение', help: 'schools', sortDef: ['name', 1],
    def: () => ({ type: 'Школа', agreement: 'Нет' }),
    fields: [
      { k: 'name', l: 'Название', r: 1 }, { k: 'type', l: 'Тип', t: 'sel', o: listOpts(SCH_TY) }, { k: 'city', l: 'Город', r: 1, list: 'cities' }, { k: 'region', l: 'Регион / область' },
      { k: 'address', l: 'Адрес' }, { k: 'contact', l: 'Контактное лицо' }, { k: 'phone', l: 'Телефон', t: 'tel' }, { k: 'email', l: 'Email', t: 'email' },
      { k: 'grads', l: 'Выпускников в год', t: 'number' }, { k: 'agreement', l: 'Договор о сотрудничестве', t: 'sel', o: listOpts(['Есть', 'В процессе', 'Нет']) }, { k: 'note', l: 'Заметка', t: 'area', w: 1 }
    ],
    cols: [
      { k: 'name', l: 'Название', v: r => `<a href="#" data-a="card" data-t="schools" data-id="${r.id}"><b>${esc(r.name)}</b></a><div class="mut sm">${esc(r.type)}</div>` },
      { k: 'city', l: 'Город' }, { k: 'contact', l: 'Контакт', v: r => `${esc(r.contact)}<div class="mut sm nw">${esc(r.phone)}</div>` },
      { k: '_apps', l: 'Абитуриентов', v: r => { const a = IX.appsBySchool.get(r.id) || []; return `<b>${a.length}</b>`; }, s: r => (IX.appsBySchool.get(r.id) || []).length, x: r => (IX.appsBySchool.get(r.id) || []).length },
      { k: '_enr', l: 'Зачислено', v: r => (IX.appsBySchool.get(r.id) || []).filter(a => a.status === 'Зачислен').length, s: r => (IX.appsBySchool.get(r.id) || []).filter(a => a.status === 'Зачислен').length, x: r => (IX.appsBySchool.get(r.id) || []).filter(a => a.status === 'Зачислен').length },
      { k: '_last', l: 'Последний визит', v: r => { const d = lastVisit(r.id); return d ? fd(d) : '<span class="mut">не было</span>'; }, s: r => lastVisit(r.id) || '', x: r => fd(lastVisit(r.id)) },
      { k: 'agreement', l: 'Договор', v: r => badge(r.agreement) }
    ],
    filters: [{ k: 'type', l: 'Все типы', o: listOpts(SCH_TY) }, { k: 'city', l: 'Все города', o: citiesOpts }, { k: 'agreement', l: 'Договор: любой', o: listOpts(['Есть', 'В процессе', 'Нет']) }]
  },
  teachers: {
    title: 'Преподаватели', one: 'преподавателя', help: 'teachers', sortDef: ['name', 1],
    def: () => ({ color: COLORS[S.teachers.length % COLORS.length] }),
    fields: [
      { k: 'name', l: 'ФИО полностью', r: 1 }, { k: 'position', l: 'Должность' }, { k: 'degree', l: 'Учёная степень' }, { k: 'room', l: 'Кабинет' },
      { k: 'phone', l: 'Телефон', t: 'tel' }, { k: 'email', l: 'Email', t: 'email' }, { k: 'color', l: 'Цвет в календаре', t: 'color' }, { k: 'note', l: 'Заметка', t: 'area', w: 1 }
    ],
    cols: [
      { k: 'name', l: 'ФИО', v: r => `<a href="#" data-a="card" data-t="teachers" data-id="${r.id}" class="tl"><i class="cdot" style="background:${r.color}"></i><b>${esc(r.name)}</b></a>` },
      { k: 'position', l: 'Должность', v: r => `${esc(r.position)}<div class="mut sm">${esc(r.degree)}</div>` }, { k: 'room', l: 'Каб.' },
      { k: 'phone', l: 'Телефон', v: r => `<span class="nw">${esc(r.phone)}</span>` },
      { k: '_ev', l: 'Мероприятий (месяц)', v: r => tLoad(r.id).ev, s: r => tLoad(r.id).ev, x: r => tLoad(r.id).ev },
      { k: '_cs', l: 'Консультаций (месяц)', v: r => tLoad(r.id).cs, s: r => tLoad(r.id).cs, x: r => tLoad(r.id).cs },
      { k: '_today', l: 'Свободен сегодня', v: r => `<span class="sm">${fmtWins(freeWindows(r.id, today()))}</span>`, s: r => freeWindows(r.id, today()).length, x: r => fmtWins(freeWindows(r.id, today())) }
    ],
    filters: []
  },
  schedule: {
    title: 'Занятия по расписанию', one: 'занятие', sortDef: ['wd', 1], def: () => ({ wd: 1, from: '09:00', to: '10:20', type: 'Лекция' }),
    fields: [
      { k: 'teacherId', l: 'Преподаватель', t: 'ref', ref: 'teachers', o: refOpts('teachers'), r: 1 }, { k: 'wd', l: 'День недели', t: 'sel', o: () => [1, 2, 3, 4, 5, 6, 7].map(i => [i, WD[i]]), r: 1, num: 1 },
      { k: 'from', l: 'Начало', t: 'time', r: 1 }, { k: 'to', l: 'Конец', t: 'time', r: 1 }, { k: 'type', l: 'Вид', t: 'sel', o: listOpts(BLOCK_TY) },
      { k: 'title', l: 'Название (группа, предмет)' }, { k: 'room', l: 'Аудитория' }
    ], cols: [], filters: []
  }
};
function lastVisit(sid) { let m = ''; (IX.eventsBySchool.get(sid) || []).forEach(e => { if (e.status === 'Проведено' && e.date > m) m = e.date; }); return m; }
function tLoad(tid) {
  const m = today().slice(0, 7);
  return { ev: S.events.filter(e => e.teacherId === tid && e.date.slice(0, 7) === m && e.status !== 'Отменено').length, cs: S.consultations.filter(c => c.teacherId === tid && c.date.slice(0, 7) === m && c.status !== 'Отменена').length };
}
/* текст значения для поиска и экспорта */
function cellText(ent, c, r) {
  if (c.x) return c.x(r);
  const f = ENT[ent].fields.find(x => x.k === c.k);
  if (f && f.t === 'date') return fd(r[c.k]);
  return r[c.k] ?? '';
}
function fieldText(f, r) {
  const v = r[f.k];
  if (f.t === 'ref') { if (f.ref === 'events') { const e = get('events', v); return e ? fd(e.date) + ' ' + e.from + ' ' + e.type : ''; } return nameOf(f.ref, v); }
  if (f.t === 'date') return fd(v);
  if (f.k === 'wd') return WD[v] || '';
  return v ?? '';
}

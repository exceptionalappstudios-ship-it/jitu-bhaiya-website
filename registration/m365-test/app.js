// MAGIC 365 app shell and home screen (Phase 1: Foundation and Home).
// Plain modules, no framework, same as the rest of this service.
// Screens are template functions over one state object; clicks are handled by data-act.
import { LANGS, makeT } from './i18n.js?v=5d288e68';
import { event, sample, DATA_V } from './data.js?v=5d288e68';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IST = 'Asia/Kolkata';
// The test build (a hidden web address for testers) marks itself with a meta tag. There the review
// panel is tucked away and what a tester adds is kept on their own phone, nowhere else.
const TEST = document.querySelector('meta[name="m365-mode"]')?.content === 'test';
const TEST_KEY = 'm365-test';
if (TEST) document.documentElement.classList.add('is-test');

const state = {
  lang: 'en',
  view: 'today', // gate | before | today
  part: 'am', // preview only: morning or evening
  tab: 'home',
  gate: { step: 'login', phone: '', name: '', city: '', why: '', err: '' },
  setup: { install: false, notify: false },
  photo: null,
  focus: null, // null shows the sample line; a string is what the person typed
  focusEditing: false,
  winEditing: false,
  goalId: null, // the goal open in the Goals tab
  goalFilter: 'all',
  goalForm: null, // { id?, title, area, why, date, err } while the goal sheet is open
  adding: null, // 'ms' | 'up': which inline add box is open on a goal
  habId: null, // the habit open in the Habits tab
  habDay: null, // the day being logged (ISO); null means today
  habForm: null, // { id?, name, area, type, days, times, remind, err } while the habit sheet is open
  dayPart: null, // plan | todo | notes | wins; null follows the clock (plan by day, wins in the evening)
  planDay: 'today', // today | tomorrow
  edit: null, // the one inline text box open in My Day, e.g. 'pri:p2', 'tpri:0', 'tfocus', 'win', 'tag'
  taskForm: null, // { id?, title, due, pri, area, repeat, err } while the task sheet is open
  noteId: null, // the note open in the scratchpad
  noteQ: '', // scratchpad search text
  noteTag: 'all',
  focusTask: false, // put the cursor in the quick task box after the next render
  connPart: null, // messages | updates
  convId: null, // the conversation open in Connect
  msgForm: null, // { cat, text, files, goalId, err } while the new-message sheet is open
  draft: { text: '', files: [], err: '' }, // what is being written in the open conversation
  toBottom: false, // scroll the conversation to its newest message after the next render
  focusReply: false,
  sheet: null, // quick | profile | pass | goal-form | habit-form | task-form | msg-form
  loading: false, // true while a screen waits for its content: shows the skeleton
  just: null, // id of the row ticked a moment ago, for the tick animation
  data: sample(),
};
let t = makeT(state.lang);

// ---------- icons ----------
const PATHS = {
  home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  goals: 'M3 20 10 8l4 6 2-3 5 9z M10 8V3l4 2-4 2',
  habits: 'M4 4h16v16H4z M8 12l3 3 5-6',
  day: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 1v3 M12 20v3 M1 12h3 M20 12h3 M4.2 4.2l2.1 2.1 M17.7 17.7l2.1 2.1 M4.2 19.8l2.1-2.1 M17.7 6.3l2.1-2.1',
  connect: 'M4 4h16v12H10l-5 4v-4H4z',
  bell: 'M6 17v-6a6 6 0 0 1 12 0v6l2 2H4z M10 21h4',
  plus: 'M12 5v14 M5 12h14',
  lock: 'M6 11h12v9H6z M8 11V8a4 4 0 0 1 8 0v3',
  go: 'M5 12h14 M13 6l6 6-6 6',
  pencil: 'M4 20l1-4L16 5l3 3L8 19z',
  check: 'M5 12.5l4.5 4.5L19 7',
  x: 'M6 6l12 12 M18 6 6 18',
  note: 'M5 3h10l4 4v14H5z M9 12h6 M9 16h6',
  back: 'M19 12H5 M11 6l-6 6 6 6',
  minus: 'M5 12h14',
  chev: 'M9 5l7 7-7 7',
  eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.5 15.5 21 21',
  clip: 'M21.4 11 12.2 20.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5',
  send: 'M3 11.5 21 3l-6.5 18-3.2-7.3z M11.3 13.7 21 3',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9h.01',
  checks: 'M2 12.5l4.5 4.5L16 7 M11.5 15.5 13 17l9.5-10',
};
const icon = (name, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[name]}"/></svg>`;
const SPARK = 'M0 -92 C10 -26 26 -10 92 0 C26 10 10 26 0 92 C-10 26 -26 10 -92 0 C-26 -10 -10 -26 0 -92 Z';
const spark = () => `<svg class="spark" viewBox="-100 -100 200 200" aria-hidden="true"><path d="${SPARK}"/></svg>`;
const LOGO = `<svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#06331a"/><g transform="translate(256 256)"><g stroke="#ffc41a" stroke-linecap="round" stroke-width="12">${Array.from({ length: 12 }, (_, i) => `<line y1="-176" y2="-150" transform="rotate(${i * 30})"/>`).join('')}</g><path d="${SPARK}" fill="#ffc41a" transform="scale(1.25)"/></g></svg>`;

// ---------- dates (always India time) ----------
function istParts(d) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: IST, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', hourCycle: 'h23', weekday: 'short',
  }).formatToParts(d).map((p) => [p.type, p.value]));
  const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.weekday);
  return { y: +parts.year, m: +parts.month, d: +parts.day, h: +parts.hour, wd };
}
const dayStamp = (p) => Date.UTC(p.y, p.m - 1, p.d) / 864e5;
const locale = () => LANGS.find((l) => l.code === state.lang).locale;
const fmt = (d, opts) => new Intl.DateTimeFormat(locale(), { timeZone: IST, ...opts }).format(d);

// The preview shows a day in January 2027 until the year really starts.
function now() {
  const real = new Date();
  if (state.view !== 'today') return real;
  const p = istParts(real);
  const pad = (n) => String(n).padStart(2, '0');
  const base = real < new Date(event.yearStart)
    ? new Date('2027-01-16T00:00:00+05:30')
    : new Date(`${p.y}-${pad(p.m)}-${pad(p.d)}T00:00:00+05:30`);
  return new Date(base.getTime() + (state.part === 'am' ? 7.5 : 20.5) * 3600e3);
}

// ---------- shared pieces ----------
const userName = () => t(state.data.user.nameKey);
function avatar(cls = '') {
  const inner = state.photo
    ? `<img src="${state.photo}" alt="" />`
    : `${esc(userName().slice(0, 1))}`;
  return `<span class="avatar ${cls}">${inner}${state.photo || cls ? '' : `<span class="avatar__add">${icon('plus')}</span>`}</span>`;
}
function top(greet, name) {
  return `
    <div class="top">
      <button type="button" data-act="sheet" data-sheet="profile" aria-label="${esc(t('aria.profile'))}">${avatar()}</button>
      <div class="top__who">${greet ? `<p class="top__greet">${esc(greet)}</p>` : ''}<p class="top__name">${esc(name)}</p></div>
      ${state.view === 'today' ? `<button type="button" class="top__btn" data-act="tab" data-tab="connect" data-part="${state.data.announcements.some((a) => !a.read) || !unreadCount() ? 'updates' : 'messages'}" aria-label="${esc(t('aria.updates'))}">${icon('bell')}${unreadCount() ? '<span class="top__dot"></span>' : ''}</button>` : ''}
    </div>`;
}
const secHead = (title, meta = '') => `<div class="sec__head"><h2 class="sec__title">${esc(title)}</h2>${meta ? `<span class="sec__meta">${esc(meta)}</span>` : ''}</div>`;
function noteCard() { // the newest announcement; before the session, the welcome
  const all = [...state.data.announcements].sort((a, b) => new Date(b.at) - new Date(a.at));
  const a = state.view === 'today' ? all[0] : all[all.length - 1];
  return `
    <section>
      ${secHead(t('note.title'))}
      <div class="card note">
        <span class="note__tag">${esc(t('note.sample'))}</span>
        ${a ? `<h3 class="note__title">${esc(tx(a.title))}</h3><p class="note__text">${esc(tx(a.body))}</p>` : `<p class="note__text">${esc(t('up.none'))}</p>`}
        ${state.view === 'today' ? `<button type="button" class="btn btn--quiet btn--sm" data-act="msg-new">${icon('connect')}${esc(t('note.msg'))}</button>` : ''}
      </div>
    </section>`;
}

// Today's focus: one line, edited in place. Home and My Day's plan share it.
function focusBox() {
  const focus = state.focus ?? t(state.data.focusKey);
  return state.focusEditing
    ? `<form class="focus__row" data-form="focus"><input id="focus-input" maxlength="80" value="${esc(focus)}" placeholder="${esc(t('focus.ph'))}" aria-label="${esc(t('focus.label'))}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<div class="focus__row"><p class="focus__text ${focus ? '' : 'is-empty'}">${esc(focus || t('focus.ph'))}</p><button type="button" class="focus__edit" data-act="focus-edit" aria-label="${esc(t('focus.edit'))}">${icon('pencil')}</button></div>`;
}

// ---------- home: during the year ----------
function homeToday() {
  const d = now();
  const p = istParts(d);
  const dayN = Math.min(event.yearDays, Math.max(1, dayStamp(p) - dayStamp(istParts(new Date(event.yearStart))) + 1));
  const greet = p.h < 12 ? 'greet.am' : p.h < 17 ? 'greet.noon' : 'greet.pm';
  const evening = p.h >= 17;
  const monthFill = Math.round((p.d / new Date(p.y, p.m, 0).getDate()) * 100);
  const { data } = state;
  const priDone = data.priorities.filter((x) => x.done).length;

  const months = Array.from({ length: 12 }, (_, i) => (
    i < p.m - 1 ? '<span class="is-past"></span>' : i === p.m - 1 ? `<span class="is-now" style="--f:${monthFill}%"></span>` : '<span></span>'
  )).join('');

  const priorities = data.priorities.map((x) => `
    <li><button type="button" class="row" data-act="pri" data-id="${x.id}" aria-pressed="${x.done}">
      <span class="tick ${state.just === x.id ? 'just' : ''}">${icon('check')}</span><span class="row__text">${esc(x.text ?? t(x.key))}</span>
    </button></li>`).join('');

  const today = todayISO();
  const planned = liveHabits().filter((h) => plannedOn(h, today));
  const habDone = planned.filter((h) => h.logs[today] === 'done').length;
  const habits = planned.map((h) => `
      <li><button type="button" class="row row--habit" data-act="habit" data-id="${h.id}" aria-pressed="${h.logs[today] === 'done'}">
        ${tickBox(h, today)}
        <span class="row__text">${esc(gt(h, 'name'))}<span class="row__sub">${h.id === data.commit ? `<b class="cmt">${esc(t('plan.commit.tag'))}</b> · ` : ''}${esc(weekLine(h, today))}</span></span>
        ${weekMarks(h, today)}
      </button></li>`).join('');

  const active = activeGoals();
  const goals = active.slice(0, 4).map((g) => goalCard(g)).join('');

  // Wins are added right on the card. Evening asks for today's; morning shows the latest.
  // They live in the day's reflection, so Home and My Day show the same list.
  const mine = refl(today).wins;
  const wins = mine.length ? mine.slice(-3).map(tx) : evening ? [] : lastWin(today);
  const winForm = state.winEditing
    ? `<form class="win__form" data-form="win"><input id="win-input" maxlength="140" placeholder="${esc(t('win.ph'))}" aria-label="${esc(t('win.add'))}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<button type="button" class="btn btn--green btn--sm" data-act="win-add">${icon('plus')}${esc(t(evening && !mine.length ? 'win.pm.btn' : 'win.add'))}</button>`;
  const win = `<section>${secHead(t(evening ? 'win.pm.title' : 'win.title'))}<div class="card win">${spark()}<div class="win__col">${wins.length ? wins.map((w) => `<p>${esc(w)}</p>`).join('') : `<p>${esc(t('win.pm.text'))}</p>`}${winForm}</div></div></section>`;

  return `
    <header class="hero">
      ${top(t(greet), userName())}
      <div class="day">
        <div class="day__row">
          <div>
            <p class="day__label">${esc(t('day.label'))}</p>
            <p class="day__num"><b>${dayN}</b><i>/${event.yearDays}</i></p>
          </div>
          <div class="day__side">
            <span class="sticker">${esc(fmt(d, { month: 'long' }))}</span>
            <span class="day__date">${esc(fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }))}</span>
          </div>
        </div>
        <div class="months" aria-hidden="true">${months}</div>
      </div>
      <div class="focus"><p class="eyebrow">${esc(t('focus.label'))}</p>${focusBox()}</div>
    </header>
    <div class="body">
      <section>
        ${secHead(t('pri.title'), t('count', { d: priDone, n: data.priorities.length }))}
        <div class="card"><ul class="rows">${priorities}</ul>
          ${priDone === data.priorities.length ? `<p class="cheer">${spark()}${esc(t('pri.all'))}</p>` : ''}
        </div>
      </section>
      <section>
        ${secHead(t('hab.title'), t('count', { d: habDone, n: planned.length }))}
        <div class="card"><ul class="rows">${habits}</ul></div>
      </section>
      <section>
        ${secHead(t('map.title'), t('map.sub', { n: active.length, m: active.filter((g) => g.moved).length }))}
        <div class="goals">${goals}
          <button type="button" class="card goal goal--all" data-act="tab" data-tab="goals">${icon('go')}<span>${esc(t('map.all'))}</span></button>
        </div>
      </section>
      ${win}
      ${noteCard()}
      <section>
        <div class="card review">
          <div class="review__col"><p class="eyebrow">${esc(t('rev.eyebrow'))}</p><h3>${esc(t('rev.title'))}</h3><p>${esc(t('rev.text'))}</p></div>
        </div>
      </section>
    </div>`;
}

// ---------- goals: the Life Map ----------
const AREAS = ['personal', 'family', 'health', 'career', 'finance', 'spirit', 'learning', 'seva'];
const MAX_GOALS = 10;
// Sample text is stored as a key; anything the person typed is stored as plain text.
const gt = (o, f) => o[f] ?? (o[`${f}Key`] ? t(o[`${f}Key`]) : '');
const activeGoals = () => state.data.goals.filter((g) => !g.archived);
const openGoal = () => state.data.goals.find((g) => g.id === state.goalId && !g.archived);
const pct = (g) => (g.milestones.length ? Math.round((g.milestones.filter((m) => m.done).length / g.milestones.length) * 100) : 0);
const nextMs = (g) => g.milestones.find((m) => !m.done);
const dayOf = (iso) => new Date(`${iso}T12:00:00+05:30`);
const bar = (g, cls = '') => `<span class="bar ${cls}" role="img" aria-label="${pct(g)}%"><i style="width:${pct(g)}%"></i></span>`;
const nextLine = (g) => { const n = nextMs(g); return n ? `${t('map.next')}: ${gt(n, 'text')}` : g.milestones.length ? '' : t('goal.ms.none'); };

function goalCard(g) { // the small card on Home
  return `
    <button type="button" class="card goal" data-act="goal-open" data-id="${g.id}">
      <span class="goal__area ${g.moved ? 'moved' : ''}">${esc(t(`area.${g.area}`))}</span>
      <span class="goal__title">${esc(gt(g, 'title'))}</span>
      ${bar(g)}
      <span class="goal__foot"><span>${esc(nextLine(g))}</span>${g.milestones.length ? `<b>${pct(g)}%</b>` : ''}</span>
    </button>`;
}

function goalsList() {
  const active = activeGoals();
  const archived = state.data.goals.filter((g) => g.archived);
  const used = AREAS.filter((a) => active.some((g) => g.area === a));
  if (state.goalFilter !== 'all' && !used.includes(state.goalFilter)) state.goalFilter = 'all';
  const shown = state.goalFilter === 'all' ? active : active.filter((g) => g.area === state.goalFilter);
  const slots = Array.from({ length: MAX_GOALS }, (_, i) => `<span class="${i < active.length ? 'on' : ''}"></span>`).join('');
  const chip = (id, label) => `<button type="button" data-act="goal-filter" data-area="${id}" aria-pressed="${state.goalFilter === id}">${esc(label)}</button>`;
  const cards = shown.map((g) => `
    <li><button type="button" class="card gcard" data-act="goal-open" data-id="${g.id}">
      <span class="gcard__n">${String(active.indexOf(g) + 1).padStart(2, '0')}</span>
      <span class="gcard__col">
        <span class="gcard__top">
          <span class="goal__area ${g.moved ? 'moved' : ''}">${esc(t(`area.${g.area}`))}</span>
          <span class="gcard__vis ${g.shared ? 'is-shared' : ''}">${icon(g.shared ? 'eye' : 'lock')}${esc(t(g.shared ? 'goal.sharedShort' : 'goal.private'))}</span>
        </span>
        <span class="goal__title">${esc(gt(g, 'title'))}</span>
        ${g.milestones.length ? bar(g) : ''}
        <span class="goal__foot"><span>${esc(nextLine(g))}</span>${g.milestones.length ? `<b>${pct(g)}%</b>` : ''}</span>
      </span>
    </button></li>`).join('');
  const add = active.length < MAX_GOALS
    ? `<button type="button" class="card gadd" data-act="form-open">${icon('plus')}<span><b>${esc(t('goals.add'))}</b><small>${esc(t('goals.addSlot', { n: active.length + 1 }))}</small></span></button>`
    : `<p class="empty">${esc(t('goals.full'))}</p>`;
  const arch = archived.length ? `
    <section>
      ${secHead(t('goals.archived'))}
      <ul class="card arch">${archived.map((g) => `<li><span>${esc(gt(g, 'title'))}</span><button type="button" class="link" data-act="goal-restore" data-id="${g.id}">${esc(t('goal.restore'))}</button></li>`).join('')}</ul>
    </section>` : '';
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <h1 class="display soon__title">${esc(t('goals.title'))}</h1>
      <div class="slots" aria-hidden="true">${slots}</div>
      <p class="slots__text">${esc(t('goals.set', { n: active.length }))}</p>
    </header>
    <div class="body">
      ${used.length > 1 ? `<div class="chips">${chip('all', t('goals.all'))}${used.map((a) => chip(a, t(`area.${a}`))).join('')}</div>` : ''}
      <section><ul class="glist">${cards}</ul></section>
      ${add}
      ${arch}
    </div>`;
}

function goalDetail(g) {
  const left = dayStamp(istParts(dayOf(g.target))) - dayStamp(istParts(now()));
  const done = g.milestones.filter((m) => m.done).length;
  const ms = g.milestones.map((m) => `
    <li><button type="button" class="row" data-act="ms" data-id="${m.id}" aria-pressed="${m.done}">
      <span class="tick ${state.just === m.id ? 'just' : ''}">${icon('check')}</span><span class="row__text">${esc(gt(m, 'text'))}</span>
    </button></li>`).join('');
  const addBox = (kind, label, ph) => (state.adding === kind
    ? `<form class="addform" data-form="${kind}"><input id="${kind}-input" maxlength="120" placeholder="${esc(ph)}" aria-label="${esc(label)}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<button type="button" class="addline" data-act="add-open" data-kind="${kind}">${icon('plus')}${esc(label)}</button>`);
  const ups = g.updates.map((u) => `<li><time>${esc(fmt(new Date(u.at), { day: 'numeric', month: 'short' }))}</time><p>${esc(gt(u, 'text'))}</p></li>`).join('');
  const why = gt(g, 'why');
  return `
    <header class="hero">
      <button type="button" class="back" data-act="goal-back">${icon('back')}${esc(t('goals.title'))}</button>
      <div><span class="sticker">${esc(t(`area.${g.area}`))}</span></div>
      <h1 class="gd__title">${esc(gt(g, 'title'))}</h1>
      <div class="gd__prog">
        <p class="day__num day__num--md"><b>${pct(g)}</b><i>%</i></p>
        <p class="gd__side"><span>${esc(t('goal.target'))}: ${esc(fmt(dayOf(g.target), { day: 'numeric', month: 'short', year: 'numeric' }))}</span><b>${esc(left > 0 ? t('goal.daysLeft', { n: left }) : t('goal.due'))}</b></p>
      </div>
      ${bar(g, 'bar--hero')}
    </header>
    <div class="body">
      ${why ? `<section>${secHead(t('goal.why'))}<p class="card why">${esc(why)}</p></section>` : ''}
      <section>
        ${secHead(t('goal.ms'), g.milestones.length ? t('count', { d: done, n: g.milestones.length }) : '')}
        <div class="card">
          ${g.milestones.length ? `<ul class="rows">${ms}</ul>` : `<p class="empty">${esc(t('goal.ms.empty'))}</p>`}
          ${addBox('ms', t('goal.ms.add'), t('goal.ms.ph'))}
        </div>
      </section>
      <section>
        ${secHead(t('goal.updates'))}
        <div class="card">
          ${g.updates.length ? `<ul class="timeline">${ups}</ul>` : `<p class="empty">${esc(t('goal.up.empty'))}</p>`}
          ${addBox('up', t('goal.up.add'), t('goal.up.ph'))}
        </div>
      </section>
      <section>
        <div class="card share">
          <div class="share__col"><h3>${esc(t('goal.share.t'))}</h3><p>${esc(t(g.shared ? 'goal.share.on' : 'goal.share.off'))}</p></div>
          <button type="button" class="switch" role="switch" aria-checked="${g.shared}" aria-label="${esc(t('goal.share.t'))}" data-act="goal-share"></button>
        </div>
      </section>
      <div class="actions">
        <button type="button" class="btn btn--quiet" data-act="form-open" data-id="${g.id}">${icon('pencil')}${esc(t('goal.edit'))}</button>
        <button type="button" class="link" data-act="goal-archive">${esc(t('goal.archive'))}</button>
      </div>
    </div>`;
}

function goalFormHtml() {
  const f = state.goalForm;
  return `
    <form class="gform" data-form="goal" novalidate>
      <div class="field"><label for="gf-title">${esc(t('form.title'))}</label><input id="gf-title" data-gfield="title" maxlength="90" value="${esc(f.title)}" placeholder="${esc(t('form.title.ph'))}" /></div>
      <div class="field"><span class="field__label" id="gf-area">${esc(t('form.area'))}</span>
        <div class="areas" role="group" aria-labelledby="gf-area">${AREAS.map((a) => `<button type="button" data-act="form-area" data-area="${a}" aria-pressed="${f.area === a}">${esc(t(`area.${a}`))}</button>`).join('')}</div></div>
      <div class="field"><label for="gf-why">${esc(t('form.why'))}</label><textarea id="gf-why" data-gfield="why" maxlength="240" placeholder="${esc(t('form.why.ph'))}">${esc(f.why)}</textarea></div>
      <div class="field"><label for="gf-date">${esc(t('form.date'))}</label><input id="gf-date" data-gfield="date" type="date" min="2027-01-01" max="2027-12-31" value="${esc(f.date)}" /></div>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${esc(t('form.save'))}</button>
    </form>`;
}

// ---------- habits ----------
const stampOf = (iso) => { const [y, m, d] = iso.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const isoOf = (stamp) => new Date(stamp * 864e5).toISOString().slice(0, 10);
const wdOf = (iso) => (stampOf(iso) + 3) % 7; // Monday is 0
const todayISO = () => isoOf(dayStamp(istParts(now())));
const habDay = () => (state.habDay && state.habDay <= todayISO() ? state.habDay : todayISO());
const liveHabits = () => state.data.habits.filter((h) => !h.archived);
const openHabit = () => state.data.habits.find((h) => h.id === state.habId && !h.archived);
const plannedOn = (h, iso) => !h.paused && iso >= h.start && (h.schedule.type !== 'days' || h.schedule.days.includes(wdOf(iso)));
const score = (v) => (v === 'done' ? 1 : v === 'partial' ? 0.5 : 0);
const weekOf = (iso) => { const mon = stampOf(iso) - wdOf(iso); return Array.from({ length: 7 }, (_, i) => isoOf(mon + i)); };
const dayLabel = (iso, opts) => fmt(dayOf(iso), opts);

function scheduleText(h) {
  const sc = h.schedule;
  if (sc.type === 'weekly') return t('sch.weekly', { n: sc.times });
  if (sc.type === 'days' && sc.days.length < 7) return sc.days.map((d) => dayLabel(isoOf(stampOf('2027-01-04') + d), { weekday: 'short' })).join(' ');
  return t('sch.daily');
}
// "5 of 7 days this week". A partly done day counts as a day you showed up.
function weekLine(h, today) {
  const d = weekOf(today).filter((x) => x <= today && (h.logs[x] === 'done' || h.logs[x] === 'partial')).length;
  const sc = h.schedule;
  return sc.type === 'weekly' ? t('hab.weekTimes', { d, n: sc.times }) : t('hab.week', { d, n: sc.type === 'days' ? sc.days.length : 7 });
}
// Skipped days are a choice, so they leave the sum instead of counting against it.
function monthPct(h, today) {
  const first = `${today.slice(0, 8)}01`;
  const from = Math.max(stampOf(first), stampOf(h.start));
  const days = Array.from({ length: Math.max(0, stampOf(today) - from + 1) }, (_, i) => isoOf(from + i));
  const got = days.reduce((n, x) => n + score(h.logs[x]), 0);
  const want = h.schedule.type === 'weekly'
    ? (h.schedule.times / 7) * days.length
    : days.filter((x) => plannedOn({ ...h, paused: false }, x) && h.logs[x] !== 'skip').length;
  return want > 0 ? Math.min(100, Math.round((got / want) * 100)) : 0;
}
function dayShare(iso) { // share of that day's planned habits done, or null when nothing was planned
  const hs = liveHabits().filter((h) => plannedOn(h, iso) && (h.schedule.type !== 'weekly' || h.logs[iso]) && h.logs[iso] !== 'skip');
  return hs.length ? hs.reduce((n, h) => n + score(h.logs[iso]), 0) / hs.length : null;
}
function tickBox(h, iso) {
  const v = h.logs[iso];
  return `<span class="tick ${v ? `is-${v}` : ''} ${state.just === h.id ? 'just' : ''}">${icon(v === 'skip' ? 'minus' : 'check')}</span>`;
}
function weekMarks(h, today) {
  return `<span class="week" aria-hidden="true">${weekOf(today).map((x) => {
    const v = h.logs[x];
    const cls = x > today ? 'ahead' : !plannedOn(h, x) && !v ? 'off' : v === 'done' ? 'on' : v === 'partial' ? 'half' : v === 'skip' ? 'skipd' : '';
    return `<i class="${cls} ${x === today ? 'today' : ''}"></i>`;
  }).join('')}</span>`;
}

function habitsList() {
  const today = todayISO();
  const day = habDay();
  const live = liveHabits();
  const planned = live.filter((h) => plannedOn(h, day));
  const other = live.filter((h) => !h.paused && !plannedOn(h, day));
  const paused = live.filter((h) => h.paused);
  const archived = state.data.habits.filter((h) => h.archived);
  const week = weekOf(today);
  const shares = week.filter((x) => x <= today).map(dayShare).filter((v) => v !== null);
  const weekPct = shares.length ? Math.round((shares.reduce((a, b) => a + b, 0) / shares.length) * 100) : 0;
  const strip = week.map((x) => {
    const sh = x <= today ? dayShare(x) : null;
    return `<button type="button" data-act="hab-day" data-day="${x}" aria-pressed="${x === day}" ${x > today ? 'disabled' : ''} aria-label="${esc(dayLabel(x, { weekday: 'long', day: 'numeric', month: 'long' }))}">
      <small>${esc(dayLabel(x, { weekday: 'narrow' }))}</small><i style="--f:${Math.round((sh || 0) * 100)}%"></i><b>${Number(x.slice(8))}</b></button>`;
  }).join('');
  const row = (h, canTick) => `
    <li class="hrow">
      ${canTick ? `<button type="button" class="hrow__tick" data-act="hab-toggle" data-id="${h.id}" aria-pressed="${h.logs[day] === 'done'}" aria-label="${esc(t('aria.done'))}: ${esc(gt(h, 'name'))}">${tickBox(h, day)}</button>` : ''}
      <button type="button" class="hrow__main ${canTick ? '' : 'hrow__main--solo'}" data-act="hab-open" data-id="${h.id}">
        <span class="row__text">${esc(gt(h, 'name'))}<span class="row__sub">${esc(h.paused ? scheduleText(h) : `${scheduleText(h)} · ${weekLine(h, today)}`)}</span></span>
        ${h.paused ? '' : weekMarks(h, today)}${icon('chev')}
      </button>
    </li>`;
  const dayTitle = day === today ? t('hab.today') : dayLabel(day, { weekday: 'long', day: 'numeric', month: 'short' });
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <h1 class="display soon__title">${esc(t('tab.habits'))}</h1>
      <div class="wk">${strip}</div>
      <p class="slots__text">${esc(t('hab.weekPct', { p: weekPct }))}</p>
    </header>
    <div class="body">
      <section>
        ${secHead(dayTitle, planned.length ? t('count', { d: planned.filter((h) => h.logs[day] === 'done').length, n: planned.length }) : '')}
        <div class="card">${planned.length ? `<ul class="rows">${planned.map((h) => row(h, true)).join('')}</ul>` : `<p class="empty">${esc(t('hab.none'))}</p>`}</div>
      </section>
      <button type="button" class="card gadd" data-act="hform-open">${icon('plus')}<span><b>${esc(t('hab.add'))}</b><small>${esc(t('hab.add.sub'))}</small></span></button>
      ${other.length ? `<section>${secHead(t('hab.other'))}<div class="card"><ul class="rows">${other.map((h) => row(h, false)).join('')}</ul></div></section>` : ''}
      ${paused.length ? `<section>${secHead(t('hab.paused'))}<div class="card"><ul class="rows">${paused.map((h) => row(h, false)).join('')}</ul></div></section>` : ''}
      ${archived.length ? `<section>${secHead(t('goals.archived'))}<ul class="card arch">${archived.map((h) => `<li><span>${esc(gt(h, 'name'))}</span><button type="button" class="link" data-act="hab-restore" data-id="${h.id}">${esc(t('goal.restore'))}</button></li>`).join('')}</ul></section>` : ''}
    </div>`;
}

function habitDetail(h) {
  const today = todayISO();
  const day = habDay();
  const v = h.logs[day];
  const first = `${today.slice(0, 8)}01`;
  const count = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7), 0)).getUTCDate();
  const blanks = '<span></span>'.repeat(wdOf(first));
  const cells = Array.from({ length: count }, (_, i) => {
    const x = isoOf(stampOf(first) + i);
    const log = h.logs[x];
    const kind = x > today ? 'future' : log || (x < h.start || !plannedOn({ ...h, paused: false }, x) || h.schedule.type === 'weekly' ? 'off' : 'miss');
    return `<button type="button" class="cal__d ${kind} ${x === day ? 'sel' : ''} ${x === today ? 'today' : ''}" data-act="hab-day" data-day="${x}" ${x > today || x < h.start ? 'disabled' : ''} aria-pressed="${x === day}">${i + 1}</button>`;
  }).join('');
  const heads = weekOf('2027-01-04').map((x) => `<span class="cal__wd">${esc(dayLabel(x, { weekday: 'narrow' }))}</span>`).join('');
  const seg = [['done', 'log.done'], ['partial', 'log.partial'], ['skip', 'log.skip']].map(([k, label]) => `<button type="button" data-act="hab-log" data-v="${k}" aria-pressed="${v === k}">${esc(t(label))}</button>`).join('');
  const time = h.remind ? fmt(new Date(`2027-01-01T${h.remind}:00+05:30`), { hour: 'numeric', minute: '2-digit' }) : '';
  return `
    <header class="hero">
      <button type="button" class="back" data-act="hab-back">${icon('back')}${esc(t('tab.habits'))}</button>
      <div><span class="sticker">${esc(t(`area.${h.area}`))}</span></div>
      <h1 class="gd__title">${esc(gt(h, 'name'))}</h1>
      <div class="gd__prog">
        <p class="day__num day__num--md"><b>${monthPct(h, today)}</b><i>%</i></p>
        <p class="gd__side"><span>${esc(t('hab.month'))}</span><span>${esc(scheduleText(h))}</span><b>${esc(h.paused ? t('hab.paused') : weekLine(h, today))}</b></p>
      </div>
    </header>
    <div class="body">
      ${h.paused ? `<p class="card empty">${esc(t('hab.pausedNote'))}</p>` : ''}
      <section>
        ${secHead(day === today ? t('hab.today') : dayLabel(day, { weekday: 'long', day: 'numeric', month: 'short' }))}
        <div class="card">
          <div class="seg">${seg}</div>
          <div class="lognote"><input id="hab-note" data-hnote="1" maxlength="140" value="${esc(h.notes[day] || '')}" placeholder="${esc(t('log.note'))}" aria-label="${esc(t('log.note'))}" /></div>
        </div>
      </section>
      <section>
        ${secHead(dayLabel(today, { month: 'long', year: 'numeric' }))}
        <div class="card cal"><div class="cal__grid">${heads}${blanks}${cells}</div>
          <p class="legend"><span><i class="done"></i>${esc(t('log.done'))}</span><span><i class="partial"></i>${esc(t('log.partial'))}</span><span><i class="skip"></i>${esc(t('log.skip'))}</span><span><i class="miss"></i>${esc(t('log.miss'))}</span></p>
        </div>
      </section>
      <section>
        <div class="card share">
          <div class="share__col"><h3>${esc(t('hab.remind'))}</h3><p>${esc(h.remind ? t('hab.remind.at', { time }) : t('hab.remind.none'))}</p></div>
          ${h.remind ? `<button type="button" class="switch" role="switch" aria-checked="${h.remindOn}" aria-label="${esc(t('hab.remind'))}" data-act="hab-remind"></button>` : ''}
        </div>
      </section>
      <div class="actions">
        <button type="button" class="btn btn--quiet" data-act="hform-open" data-id="${h.id}">${icon('pencil')}${esc(t('hab.edit'))}</button>
        <button type="button" class="link" data-act="hab-pause">${esc(t(h.paused ? 'hab.resume' : 'hab.pause'))}</button>
        <button type="button" class="link" data-act="hab-archive">${esc(t('hab.archive'))}</button>
      </div>
    </div>`;
}

const IDEAS = ['meditate', 'kriya', 'walk', 'read', 'gratitude', 'water', 'journal'];
function habitFormHtml() {
  const f = state.habForm;
  const types = [['daily', t('sch.daily')], ['days', t('sch.days')], ['weekly', t('sch.weekly.short')]];
  const extra = f.type === 'days'
    ? `<div class="wdays">${weekOf('2027-01-04').map((x, i) => `<button type="button" data-act="hform-day" data-day="${i}" aria-pressed="${f.days.includes(i)}" aria-label="${esc(dayLabel(x, { weekday: 'long' }))}">${esc(dayLabel(x, { weekday: 'narrow' }))}</button>`).join('')}</div>`
    : f.type === 'weekly'
      ? `<div class="stepper"><button type="button" data-act="hform-times" data-d="-1" aria-label="-1">${icon('minus')}</button><b>${f.times}</b><button type="button" data-act="hform-times" data-d="1" aria-label="+1">${icon('plus')}</button><span>${esc(t('sch.weekly', { n: f.times }))}</span></div>`
      : '';
  return `
    <form class="gform" data-form="habit" novalidate>
      <div class="field"><label for="hf-name">${esc(t('hform.name'))}</label><input id="hf-name" data-hfield="name" maxlength="60" value="${esc(f.name)}" placeholder="${esc(t('hform.name.ph'))}" /></div>
      ${f.id ? '' : `<div class="field"><span class="field__label">${esc(t('hform.ideas'))}</span><div class="areas">${IDEAS.map((k) => `<button type="button" data-act="hform-idea" data-idea="${k}" aria-pressed="${f.name === t(`idea.${k}`)}">${esc(t(`idea.${k}`))}</button>`).join('')}</div></div>`}
      <div class="field"><span class="field__label">${esc(t('hform.schedule'))}</span>
        <div class="areas">${types.map(([k, label]) => `<button type="button" data-act="hform-type" data-type="${k}" aria-pressed="${f.type === k}">${esc(label)}</button>`).join('')}</div>${extra}</div>
      <div class="field"><span class="field__label">${esc(t('form.area'))}</span>
        <div class="areas">${AREAS.map((a) => `<button type="button" data-act="hform-area" data-area="${a}" aria-pressed="${f.area === a}">${esc(t(`area.${a}`))}</button>`).join('')}</div></div>
      <div class="field"><label for="hf-time">${esc(t('hform.time'))}</label><input id="hf-time" data-hfield="remind" type="time" value="${esc(f.remind)}" /></div>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${esc(t('hform.save'))}</button>
    </form>`;
}

// ---------- my day: plan, to-do, scratchpad, wins ----------
// Private by default: nothing in this module is ever shown to the facilitator or the team.
const PARTS = ['plan', 'todo', 'notes', 'wins'];
const PRI = ['high', 'normal', 'low'];
const START_TAGS = ['tag.idea', 'tag.session', 'tag.family', 'tag.work'];
const tx = (v) => (typeof v === 'string' && /^(s|tag)\.[\w.]+$/.test(v) ? t(v) : v ?? ''); // sample text is a key
const dayPart = () => state.dayPart || (istParts(now()).h >= 17 ? 'wins' : 'plan');
const tomorrowISO = () => isoOf(stampOf(todayISO()) + 1);
const refl = (iso) => (state.data.reflections[iso] ||= { wins: [], learn: '', grateful: '', improve: '' });
const pastDays = (today) => Object.keys(state.data.reflections).filter((k) => k < today).sort().reverse();
function lastWin(today) { // the newest win from an earlier day, for Home's morning card
  const k = pastDays(today).find((x) => state.data.reflections[x].wins.length);
  return k ? [tx(state.data.reflections[k].wins[0])] : [];
}
const openNote = () => state.data.notes.find((n) => n.id === state.noteId);
const allTags = () => [...new Set([...START_TAGS, ...state.data.notes.flatMap((n) => n.tags)])];
function newNote() {
  const n = { id: `n${Date.now()}`, title: '', body: '', tags: [], at: now().toISOString() };
  state.data.notes.push(n);
  state.noteId = n.id;
}
function closeNote() { // a note left blank is not kept
  const n = openNote();
  if (n && !tx(n.title).trim() && !tx(n.body).trim()) state.data.notes = state.data.notes.filter((k) => k !== n);
  state.noteId = null;
}
const privateLine = () => `<p class="private">${icon('lock')}<span>${esc(t('md.private'))}</span></p>`;
const editForm = (value, ph, max = 80) => `<form class="addform" data-form="edit"><input id="edit-input" maxlength="${max}" value="${esc(value)}" placeholder="${esc(ph)}" aria-label="${esc(ph)}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`;
const shortDay = (iso) => dayLabel(iso, { weekday: 'short', day: 'numeric', month: 'short' });

function myDay() {
  const part = dayPart();
  const today = todayISO();
  const nav = PARTS.map((k) => `<button type="button" data-act="day-part" data-part="${k}" ${part === k ? 'aria-current="true"' : ''}>${esc(t(`md.${k}`))}</button>`).join('');
  const body = part === 'plan' ? planPart(today) : part === 'todo' ? todoPart(today) : part === 'notes' ? notesPart() : winsPart(today);
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <div class="md__head">
        <h1 class="display soon__title">${esc(t('tab.day'))}</h1>
        <span class="sticker">${esc(dayLabel(today, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
      </div>
      ${privateLine()}
      <nav class="parts" aria-label="${esc(t('tab.day'))}">${nav}</nav>
    </header>
    <div class="body">${body}</div>`;
}

// ----- plan: focus, three priorities, one habit commitment -----
function planPart(today) {
  const { data } = state;
  const tmr = state.planDay === 'tomorrow';
  const iso = tmr ? tomorrowISO() : today;
  const plan = tmr ? data.tomorrow : data;
  const days = [['today', t('hab.today'), today], ['tomorrow', t('plan.tomorrow'), tomorrowISO()]].map(([k, label, d]) => `
    <button type="button" data-act="plan-day" data-day="${k}" aria-pressed="${state.planDay === k}"><b>${esc(label)}</b><small>${esc(shortDay(d))}</small></button>`).join('');

  const tFocus = state.edit === 'tfocus'
    ? `<form class="focus__row" data-form="edit"><input id="edit-input" maxlength="80" value="${esc(data.tomorrow.focus)}" placeholder="${esc(t('plan.focus.ph'))}" aria-label="${esc(t('plan.focus.t'))}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<div class="focus__row"><p class="focus__text ${data.tomorrow.focus ? '' : 'is-empty'}">${esc(data.tomorrow.focus || t('plan.focus.ph'))}</p><button type="button" class="focus__edit" data-act="edit" data-k="tfocus" aria-label="${esc(t('focus.edit'))}">${icon('pencil')}</button></div>`;
  const focus = `<div class="focus focus--flat"><p class="eyebrow">${esc(t(tmr ? 'plan.focus.t' : 'focus.label'))}</p>${tmr ? tFocus : focusBox()}</div>`;

  let three;
  let meta = '';
  if (tmr) {
    three = `<ul class="rows">${data.tomorrow.pri.map((text, i) => (state.edit === `tpri:${i}`
      ? `<li>${editForm(text, t('pri.ph'))}</li>`
      : `<li class="hrow"><button type="button" class="hrow__main hrow__main--solo" data-act="edit" data-k="tpri:${i}"><span class="pnum">${i + 1}</span><span class="row__text ${text ? '' : 'is-empty'}">${esc(text || t('pri.add'))}</span>${icon(text ? 'pencil' : 'plus', 'pen')}</button></li>`)).join('')}</ul>`;
    const canBring = data.tomorrow.pri.some((x) => !x) && data.priorities.some((x) => !x.done && !data.tomorrow.pri.includes(x.text ?? t(x.key)));
    if (canBring) three += `<button type="button" class="addline" data-act="plan-bring">${icon('go')}${esc(t('plan.bring'))}</button>`;
  } else {
    const list = data.priorities;
    meta = t('count', { d: list.filter((x) => x.done).length, n: list.length });
    three = list.length ? `<ul class="rows">${list.map((x) => (state.edit === `pri:${x.id}`
      ? `<li>${editForm(x.text ?? t(x.key), t('pri.ph'))}</li>`
      : `<li class="hrow">
          <button type="button" class="hrow__tick" data-act="pri" data-id="${x.id}" aria-pressed="${x.done}" aria-label="${esc(t('aria.done'))}: ${esc(x.text ?? t(x.key))}"><span class="tick ${x.done ? 'is-done' : ''} ${state.just === x.id ? 'just' : ''}">${icon('check')}</span></button>
          <button type="button" class="hrow__main" data-act="edit" data-k="pri:${x.id}"><span class="row__text ${x.done ? 'is-struck' : ''}">${esc(x.text ?? t(x.key))}</span>${icon('pencil', 'pen')}</button>
        </li>`)).join('')}</ul>` : '';
    if (list.length < 3) three += state.edit === 'pri:new' ? editForm('', t('pri.ph')) : `<button type="button" class="addline" data-act="edit" data-k="pri:new">${icon('plus')}${esc(t('pri.add'))}</button>`;
  }

  const planned = liveHabits().filter((h) => plannedOn(h, iso));
  const commit = planned.length
    ? `<div class="areas">${planned.map((h) => `<button type="button" data-act="plan-commit" data-id="${h.id}" aria-pressed="${plan.commit === h.id}">${esc(gt(h, 'name'))}</button>`).join('')}</div>`
    : `<p class="hint">${esc(t('plan.commit.none'))}</p>`;

  return `
    <section class="mdstack">
      <div class="duo">${days}</div>
      ${focus}
    </section>
    <section>
      ${secHead(t(tmr ? 'plan.three.t' : 'pri.title'), meta)}
      <div class="card">${three}</div>
    </section>
    <section>
      ${secHead(t('plan.commit'))}
      <div class="card pad"><p class="hint">${esc(t('plan.commit.sub'))}</p>${commit}</div>
    </section>`;
}

// ----- to-do: tasks with a day, a priority, a life area and an optional repeat -----
function taskRow(x, today) {
  const bits = [];
  if (!x.done && x.due < today) bits.push(t('todo.carried', { date: shortDay(x.due) }));
  else if (x.due > today) bits.push(shortDay(x.due));
  if (x.pri !== 'normal') bits.push(t(`todo.${x.pri}`));
  bits.push(t(`area.${x.area}`));
  if (x.repeat) bits.push(t(`todo.rep.${x.repeat}`));
  return `
    <li class="hrow ${x.pri === 'high' && !x.done ? 'hrow--high' : ''}">
      <button type="button" class="hrow__tick" data-act="task-toggle" data-id="${x.id}" aria-pressed="${x.done}" aria-label="${esc(t('aria.done'))}: ${esc(tx(x.title))}"><span class="tick ${x.done ? 'is-done' : ''} ${state.just === x.id ? 'just' : ''}">${icon('check')}</span></button>
      <button type="button" class="hrow__main" data-act="task-open" data-id="${x.id}"><span class="row__text ${x.done ? 'is-struck' : ''}">${esc(tx(x.title))}<span class="row__sub">${esc(bits.join(' · '))}</span></span>${icon('chev')}</button>
    </li>`;
}
function todoPart(today) {
  const rank = (x) => PRI.indexOf(x.pri);
  const all = state.data.tasks;
  const due = all.filter((x) => !x.done && x.due <= today).sort((a, b) => rank(a) - rank(b) || a.due.localeCompare(b.due));
  const later = all.filter((x) => !x.done && x.due > today).sort((a, b) => a.due.localeCompare(b.due) || rank(a) - rank(b));
  const done = all.filter((x) => x.done).slice(-6).reverse();
  const list = (items) => `<div class="card"><ul class="rows rows--clip">${items.map((x) => taskRow(x, today)).join('')}</ul></div>`;
  return `
    <form class="card quickadd" data-form="task-quick">
      <input id="task-input" maxlength="100" placeholder="${esc(t('todo.ph'))}" aria-label="${esc(t('todo.ph'))}" autocomplete="off" />
      <button type="submit" aria-label="${esc(t('todo.add'))}">${icon('plus')}</button>
    </form>
    <section>
      ${secHead(t('hab.today'), due.length ? t('todo.left', { n: due.length }) : '')}
      ${due.length ? list(due) : `<div class="card"><p class="empty">${esc(t('todo.empty'))}</p></div>`}
    </section>
    ${later.length ? `<section>${secHead(t('todo.upcoming'))}${list(later)}</section>` : ''}
    ${done.length ? `<section>${secHead(t('todo.done'))}${list(done)}</section>` : ''}`;
}
function taskFormHtml() {
  const f = state.taskForm;
  const today = todayISO();
  const pick = (act, attr, value, label, on) => `<button type="button" data-act="${act}" data-${attr}="${value}" aria-pressed="${on}">${esc(label)}</button>`;
  return `
    <form class="gform" data-form="task" novalidate>
      <div class="field"><label for="tf-title">${esc(t('tform.title'))}</label><input id="tf-title" data-tfield="title" maxlength="100" value="${esc(f.title)}" placeholder="${esc(t('tform.title.ph'))}" /></div>
      <div class="field"><span class="field__label">${esc(t('tform.due'))}</span>
        <div class="areas">${pick('tform-due', 'due', today, t('hab.today'), f.due === today)}${pick('tform-due', 'due', tomorrowISO(), t('plan.tomorrow'), f.due === tomorrowISO())}</div>
        <input type="date" data-tfield="due" value="${esc(f.due)}" aria-label="${esc(t('tform.due'))}" /></div>
      <div class="field"><span class="field__label">${esc(t('tform.pri'))}</span>
        <div class="areas">${PRI.map((k) => pick('tform-pri', 'pri', k, t(`todo.${k}`), f.pri === k)).join('')}</div></div>
      <div class="field"><span class="field__label">${esc(t('tform.rep'))}</span>
        <div class="areas">${[['', 'none'], ['daily', 'daily'], ['weekly', 'weekly']].map(([v, k]) => pick('tform-rep', 'rep', v, t(`todo.rep.${k}`), f.repeat === v)).join('')}</div></div>
      <div class="field"><span class="field__label">${esc(t('form.area'))}</span>
        <div class="areas">${AREAS.map((a) => pick('tform-area', 'area', a, t(`area.${a}`), f.area === a)).join('')}</div></div>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${esc(t('tform.save'))}</button>
      ${f.id ? `<div class="actions"><button type="button" class="link" data-act="task-del">${esc(t('tform.del'))}</button></div>` : ''}
    </form>`;
}

// ----- scratchpad: quick private notes with search and tags -----
function noteCards() {
  const q = state.noteQ.trim().toLowerCase();
  const items = state.data.notes
    .filter((n) => state.noteTag === 'all' || n.tags.includes(state.noteTag))
    .filter((n) => !q || [n.title, n.body, ...n.tags].some((v) => tx(v).toLowerCase().includes(q)))
    .sort((a, b) => new Date(b.at) - new Date(a.at));
  if (!items.length) return `<p class="card empty">${esc(t('np.none'))}</p>`;
  return items.map((n) => `
    <button type="button" class="card ncard" data-act="note-open" data-id="${n.id}">
      <b>${esc(tx(n.title) || t('np.untitled'))}</b>
      ${tx(n.body) ? `<p class="ncard__snip">${esc(tx(n.body))}</p>` : ''}
      <span class="ncard__foot"><span>${esc(n.tags.map(tx).join(' · '))}</span><time>${esc(fmt(new Date(n.at), { day: 'numeric', month: 'short' }))}</time></span>
    </button>`).join('');
}
function notesPart() {
  const used = allTags().filter((k) => state.data.notes.some((n) => n.tags.includes(k)));
  if (state.noteTag !== 'all' && !used.includes(state.noteTag)) state.noteTag = 'all';
  const chip = (k, label) => `<button type="button" data-act="note-filter" data-tag="${esc(k)}" aria-pressed="${state.noteTag === k}">${esc(label)}</button>`;
  return `
    <section class="mdstack">
      <label class="search">${icon('search')}<input type="search" data-nsearch="1" value="${esc(state.noteQ)}" placeholder="${esc(t('np.search'))}" aria-label="${esc(t('np.search'))}" /></label>
      <div class="chips">${chip('all', t('np.all'))}${used.map((k) => chip(k, tx(k))).join('')}</div>
    </section>
    <button type="button" class="card gadd gadd--flush" data-act="note-new">${icon('plus')}<span><b>${esc(t('np.new'))}</b><small>${esc(t('np.new.sub'))}</small></span></button>
    <div class="nlist" id="note-list">${noteCards()}</div>`;
}
function noteEditor(n) {
  const tags = allTags().map((k) => `<button type="button" data-act="note-tag" data-tag="${esc(k)}" aria-pressed="${n.tags.includes(k)}">${esc(tx(k))}</button>`).join('');
  return `
    <header class="hero hero--slim">
      <div class="nbar">
        <button type="button" class="back" data-act="note-back">${icon('back')}${esc(t('md.notes'))}</button>
        <span class="nstatus" id="note-status" role="status">${tx(n.title) || tx(n.body) ? esc(t('np.saved')) : ''}</span>
      </div>
    </header>
    <div class="body">
      <section class="mdstack">
        <input class="ntitle" data-nfield="title" maxlength="80" value="${esc(tx(n.title))}" placeholder="${esc(t('np.title.ph'))}" aria-label="${esc(t('np.title.ph'))}" />
        <textarea class="nbody" data-nfield="body" maxlength="4000" placeholder="${esc(t('np.body.ph'))}" aria-label="${esc(t('np.body.ph'))}">${esc(tx(n.body))}</textarea>
      </section>
      <section>
        ${secHead(t('np.tags'))}
        <div class="areas">${tags}${state.edit === 'tag' ? '' : `<button type="button" class="is-add" data-act="edit" data-k="tag">+ ${esc(t('np.tag.add'))}</button>`}</div>
        ${state.edit === 'tag' ? `<div class="card tagform">${editForm('', t('np.tag.ph'), 24)}</div>` : ''}
      </section>
      ${privateLine()}
      <div class="actions"><button type="button" class="link" data-act="note-del">${esc(t('np.del'))}</button></div>
    </div>`;
}

// ----- daily wins: what went well, a lesson, gratitude, one improvement -----
const REFL = ['learn', 'grateful', 'improve'];
function winsPart(today) {
  const r = refl(today);
  const wins = r.wins.map((w, i) => `<li><p>${esc(tx(w))}</p><button type="button" data-act="win-del" data-i="${i}" aria-label="${esc(t('wins.remove'))}">${icon('x')}</button></li>`).join('');
  const fields = REFL.map((k) => `
    <div class="field"><label for="rf-${k}">${esc(t(`wins.${k}`))}</label><textarea id="rf-${k}" data-rfield="${k}" maxlength="280" rows="2" placeholder="${esc(t(`wins.${k}.ph`))}">${esc(tx(r[k]))}</textarea></div>`).join('');
  const past = pastDays(today).map((k) => {
    const p = state.data.reflections[k];
    const line = (label, v) => (tx(v) ? `<div><p class="eyebrow">${esc(t(label))}</p><p>${esc(tx(v))}</p></div>` : '');
    return `
      <details class="card past">
        <summary><b>${esc(shortDay(k))}</b><span>${esc(tx(p.wins[0]) || tx(p.learn))}</span>${icon('chev')}</summary>
        <div class="past__body">
          ${p.wins.length ? `<div><p class="eyebrow">${esc(t('wins.well'))}</p>${p.wins.map((w) => `<p>${esc(tx(w))}</p>`).join('')}</div>` : ''}
          ${line('wins.learn', p.learn)}${line('wins.grateful', p.grateful)}${line('wins.improve', p.improve)}
        </div>
      </details>`;
  }).join('');
  return `
    <section class="lead">
      ${secHead(t('wins.well'))}
      <div class="card win--list">
        ${r.wins.length ? `<ul class="winlist">${wins}</ul>` : `<p class="empty">${esc(t('wins.none'))}</p>`}
        ${state.edit === 'win' ? editForm('', t('win.ph'), 140) : `<button type="button" class="addline" data-act="edit" data-k="win">${icon('plus')}${esc(t('win.add'))}</button>`}
      </div>
    </section>
    <section><div class="card refl">${fields}</div></section>
    ${past ? `<section>${secHead(t('wins.earlier'))}<div class="pasts">${past}</div></section>` : ''}`;
}

// ---------- home: before the session ----------
function homeBefore() {
  const starts = new Date(event.startsAt);
  const left = Math.max(0, dayStamp(istParts(starts)) - dayStamp(istParts(now())));
  const steps = [
    { id: 'photo', done: Boolean(state.photo) },
    { id: 'install', done: state.setup.install },
    { id: 'notify', done: state.setup.notify },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const stepHtml = steps.map((s, i) => `
    <div class="step ${s.done ? 'is-done' : ''}">
      <span class="step__n">${s.done ? icon('check') : i + 1}</span>
      <div class="step__col">
        <h3>${esc(t(`ready.${s.id}.t`))}</h3>
        ${s.done ? '' : `<p>${esc(t(`ready.${s.id}.p`))}</p><button type="button" class="btn btn--sm" data-act="${s.id === 'photo' ? 'photo' : 'setup'}" data-id="${s.id}">${esc(t(`ready.${s.id}.b`))}</button>`}
      </div>
      ${s.done ? `<span class="step__ok">${esc(t('ready.done'))}</span>` : ''}
    </div>`).join('');
  const mods = [['goals', 'goals'], ['habits', 'habits'], ['day', 'day'], ['connect', 'connect']].map(([k, ic]) => `
    <div class="card mod">${icon(ic)}<h3>${esc(t(`mod.${k}.t`))}</h3><p>${esc(t(`mod.${k}.d`))}</p></div>`).join('');

  return `
    <header class="hero">
      ${top('MAGIC 365', t('hello', { name: userName() }))}
      <div class="day">
        <div class="day__row">
          <p class="day__num"><b>${left}</b></p>
          <div class="day__side">
            <span class="sticker">${esc(fmt(starts, { day: 'numeric', month: 'short' }))}</span>
            <span class="day__words">${esc(left === 0 ? t('count.today') : t(left === 1 ? 'count.day' : 'count.days'))}</span>
          </div>
        </div>
      </div>
      <p class="event"><b>${esc(event.name)}</b><span>${esc(fmt(starts, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }))}</span><span>${esc(event.venue)}</span></p>
    </header>
    <div class="body">
      <section>
        <button type="button" class="card pass" data-act="sheet" data-sheet="pass">
          <span class="pass__qr">${sampleQr()}</span>
          <span class="pass__col"><span class="eyebrow">${esc(t('pass.eyebrow'))} ✓</span><h3>${esc(t('pass.title'))}</h3><p>${esc(t('pass.open'))}</p></span>
          ${icon('go')}
        </button>
      </section>
      <section>
        ${secHead(t('ready.title'), t('count', { d: doneCount, n: steps.length }))}
        <div class="card">${stepHtml}</div>
      </section>
      <section>
        ${secHead(t('opens.title'))}
        <div class="mods">${mods}</div>
      </section>
      ${noteCard()}
    </div>`;
}

// A QR-looking pattern for the sample pass. The real pass comes from the server.
function sampleQr() {
  const n = 21;
  let seed = 365;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const finder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([fx, fy]) => x >= fx && x < fx + 7 && y >= fy && y < fy + 7);
  const finderOn = (x, y) => {
    const [fx, fy] = [[0, 0], [n - 7, 0], [0, n - 7]].find(([ax, ay]) => x >= ax && x < ax + 7 && y >= ay && y < ay + 7);
    const dx = x - fx; const dy = y - fy;
    return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
  };
  let d = '';
  for (let y = 0; y < n; y += 1) for (let x = 0; x < n; x += 1) {
    const on = finder(x, y) ? finderOn(x, y) : rnd() > 0.52;
    if (on) d += `M${x} ${y}h1v1h-1z`;
  }
  return `<svg viewBox="0 0 ${n} ${n}" aria-hidden="true" shape-rendering="crispEdges"><path d="${d}" fill="#06331a"/></svg>`;
}

// ---------- locked screen: only confirmed participants get in ----------
function gate() {
  const g = state.gate;
  const title = esc(t('gate.title')).replace('2027', '<em>2027</em>');
  let panel = '';
  if (g.step === 'login') {
    panel = `
      <form class="panel" data-form="login" novalidate>
        <div class="field">
          <label for="gate-phone">${esc(t('gate.phoneLabel'))}</label>
          <div class="phone"><span>+91</span><input id="gate-phone" data-field="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" value="${esc(g.phone)}" /></div>
        </div>
        ${g.err ? `<p class="err" role="alert">${esc(t(g.err))}</p>` : ''}
        <button class="btn" type="submit">${esc(t('gate.continue'))}</button>
      </form>`;
  } else if (g.step === 'notfound') {
    panel = `
      <div class="panel">
        <h2>${esc(t('nf.title'))}</h2>
        <p>${esc(t('nf.text'))}</p>
        <div class="stack">
          <a class="btn" href="${esc(event.registerUrl)}" target="_blank" rel="noopener">${esc(t('nf.register'))}</a>
          <button type="button" class="btn btn--quiet" data-act="gate" data-step="request">${esc(t('nf.request'))}</button>
        </div>
        <button type="button" class="link" data-act="gate" data-step="login">${esc(t('nf.back'))}</button>
      </div>`;
  } else if (g.step === 'request') {
    panel = `
      <form class="panel" data-form="request" novalidate>
        <h2>${esc(t('nf.request'))}</h2>
        <p>${esc(t('req.lead'))}</p>
        <div class="field"><label for="req-name">${esc(t('req.name'))}</label><input id="req-name" data-field="name" autocomplete="name" maxlength="80" value="${esc(g.name)}" /></div>
        <div class="field"><label for="req-city">${esc(t('req.city'))}</label><input id="req-city" data-field="city" autocomplete="address-level2" maxlength="60" value="${esc(g.city)}" /></div>
        <div class="field"><label for="req-why">${esc(t('req.why'))}</label><textarea id="req-why" data-field="why" maxlength="300">${esc(g.why)}</textarea></div>
        ${g.err ? `<p class="err" role="alert">${esc(t(g.err))}</p>` : ''}
        <button class="btn" type="submit">${esc(t('req.send'))}</button>
        <button type="button" class="link" data-act="gate" data-step="notfound">${esc(t('close'))}</button>
      </form>`;
  } else {
    panel = `
      <div class="panel sent">
        ${spark()}
        <h2>${esc(t('sent.title'))}</h2>
        <p>${esc(t('sent.text', { phone: g.phone }))}</p>
        <button type="button" class="btn btn--quiet" data-act="gate" data-step="login">${esc(t('sent.done'))}</button>
      </div>`;
  }
  return `
    <div class="gate">
      <div class="brand">${LOGO}<div><b>MAGIC 365</b><small>${esc(t('brand.tag'))}</small></div></div>
      <h1 class="display gate__title">${title}</h1>
      <p class="gate__lead">${esc(t('gate.lead'))}</p>
      ${panel}
      <p class="gate__private">${icon('lock')}<span>${esc(t('gate.private'))}</span></p>
      <p class="gate__langs">${LANGS.map((l) => `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${esc(l.label)}</button>`).join('')}</p>
    </div>`;
}

// ---------- connect: messages to the facilitator and the team, and their announcements ----------
// A message is the one thing here that someone else reads, so every place it is written says who.
const CATS = ['guidance', 'goal', 'breakthrough', 'challenge', 'general', 'support'];
const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const FILE_MAX = 5 * 1024 * 1024;
const FILE_COUNT = 3;
const whoFor = (cat) => t(cat === 'support' ? 'cn.team' : 'cn.jitu');
const openConv = () => state.data.conversations.find((c) => c.id === state.convId);
const lastMsg = (c) => c.messages[c.messages.length - 1];
const unreadCount = () => state.data.conversations.filter((c) => c.unread).length + state.data.announcements.filter((a) => !a.read).length;
function convState(c) { // one word for where a conversation stands
  if (c.status === 'resolved') return 'resolved';
  const m = lastMsg(c);
  return m.from === 'me' ? m.state : c.unread ? 'new' : 'replied';
}
const stateMark = (st) => `${icon(st === 'sent' ? 'check' : st === 'new' || st === 'replied' ? 'connect' : 'checks')}${esc(t(`st.${st}`))}`;
const isoDay = (at) => isoOf(dayStamp(istParts(new Date(at))));
const clock = (at) => fmt(new Date(at), { hour: 'numeric', minute: '2-digit' });
const when = (at) => (isoDay(at) === todayISO() ? clock(at) : fmt(new Date(at), { day: 'numeric', month: 'short' }));
const fileSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const fileChip = (f, i = -1) => `<span class="filechip">${icon(f.kind === 'image' ? 'image' : 'note')}<span>${esc(f.name)}</span><small>${fileSize(f.size)}</small>${i >= 0 ? `<button type="button" data-act="msg-file-del" data-i="${i}" aria-label="${esc(t('msg.file.remove'))}">${icon('x')}</button>` : ''}</span>`;
const pendingFiles = (files) => (files.length ? `<div class="files">${files.map((f, i) => fileChip(f, i)).join('')}</div>` : '');

function connect() {
  const part = state.connPart || 'messages';
  const { conversations, announcements } = state.data;
  const dot = (n) => (n ? '<i class="pdot"></i>' : '');
  const nav = [['messages', conversations.filter((c) => c.unread).length], ['updates', announcements.filter((a) => !a.read).length]]
    .map(([k, n]) => `<button type="button" data-act="conn-part" data-part="${k}" ${part === k ? 'aria-current="true"' : ''}>${esc(t(`cn.${k}`))}${dot(n)}</button>`).join('');
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <h1 class="display soon__title">${esc(t('tab.connect'))}</h1>
      <p class="slots__text">${esc(t('cn.lead'))}</p>
      <nav class="parts parts--2" aria-label="${esc(t('tab.connect'))}">${nav}</nav>
    </header>
    <div class="body">${part === 'updates' ? updatesPart() : messagesPart()}</div>`;
}

function convCard(c) {
  const st = convState(c);
  const last = lastMsg(c);
  const reply = last.from !== 'me' ? `${t(last.from === 'team' ? 'cn.team' : 'cn.jitu')}: ${tx(last.body)}` : c.messages.length > 1 ? `${t('cn.you')}: ${tx(last.body)}` : '';
  return `
    <button type="button" class="card ccard ${c.unread ? 'is-unread' : ''}" data-act="conv-open" data-id="${c.id}">
      <span class="ccard__top"><span class="goal__area">${esc(t(`cat.${c.cat}`))}</span><time>${esc(when(last.at))}</time></span>
      <b>${esc(tx(c.messages[0].body))}</b>
      <span class="ccard__foot"><span class="ccard__last">${esc(reply)}</span><span class="state state--${st}">${stateMark(st)}</span></span>
    </button>`;
}
function messagesPart() {
  const byNewest = (a, b) => new Date(lastMsg(b).at) - new Date(lastMsg(a).at);
  const open = state.data.conversations.filter((c) => c.status !== 'resolved').sort(byNewest);
  const done = state.data.conversations.filter((c) => c.status === 'resolved').sort(byNewest);
  return `
    <button type="button" class="card gadd gadd--flush" data-act="msg-new">${icon('plus')}<span><b>${esc(t('cn.new'))}</b><small>${esc(t('cn.new.sub'))}</small></span></button>
    ${open.length ? `<section>${secHead(t('cn.open'))}<div class="nlist nlist--flat">${open.map(convCard).join('')}</div></section>` : done.length ? '' : `<p class="card empty">${esc(t('cn.none'))}</p>`}
    ${done.length ? `<section>${secHead(t('cn.resolved'))}<div class="nlist nlist--flat">${done.map(convCard).join('')}</div></section>` : ''}`;
}
function updatesPart() {
  const items = [...state.data.announcements].sort((a, b) => new Date(b.at) - new Date(a.at));
  if (!items.length) return `<p class="card empty">${esc(t('up.none'))}</p>`;
  return `<div class="nlist nlist--flat">${items.map((a) => `
    <article class="card ucard ${a.read ? '' : 'is-new'}">
      <div class="ucard__top"><span class="note__tag">${esc(t('note.sample'))}</span><time>${a.read ? '' : `<b class="newtag">${esc(t('up.new'))}</b>`}${esc(when(a.at))}</time></div>
      <h3>${esc(tx(a.title))}</h3>
      <p>${esc(tx(a.body))}</p>
    </article>`).join('')}</div>`;
}

// One conversation, oldest message first, with the writing box docked under it.
function bubble(m) {
  const mine = m.from === 'me';
  const goal = m.goalId && state.data.goals.find((g) => g.id === m.goalId);
  const files = m.files?.length ? `<div class="bub__files">${m.files.map((f) => (f.thumb ? `<img class="bub__img" src="${f.thumb}" width="${f.w}" height="${f.h}" alt="${esc(f.name)}" />` : fileChip(f))).join('')}</div>` : '';
  return `
    <li class="bub ${mine ? 'bub--me' : 'bub--them'}" data-mid="${m.id}">
      ${mine ? '' : `<span class="bub__who">${esc(t(m.from === 'team' ? 'cn.team' : 'cn.jitu'))}${m.sample ? `<span class="note__tag">${esc(t('msg.sample'))}</span>` : ''}</span>`}
      ${goal ? `<span class="bub__ref">${icon('goals')}${esc(gt(goal, 'title'))}</span>` : ''}
      <p>${esc(tx(m.body))}</p>
      ${files}
      <span class="bub__meta"><time>${esc(clock(m.at))}</time>${mine ? `<span class="bub__state ${m.state === 'read' ? 'is-read' : ''}">${stateMark(m.state)}</span>` : ''}</span>
    </li>`;
}
function convView(c) {
  let day = '';
  const items = c.messages.map((m) => {
    const d = isoDay(m.at);
    const head = d !== day ? `<li class="thread__day">${esc(d === todayISO() ? t('hab.today') : shortDay(d))}</li>` : '';
    day = d;
    return head + bubble(m);
  }).join('');
  return `
    <header class="hero hero--slim">
      <div class="nbar">
        <button type="button" class="back" data-act="conv-back">${icon('back')}${esc(t('cn.messages'))}</button>
        <span class="nstatus" id="conv-status">${esc(t(`st.${convState(c) === 'new' ? 'replied' : convState(c)}`))}</span>
      </div>
      <div class="conv__head"><span class="sticker">${esc(t(`cat.${c.cat}`))}</span><span class="conv__to">${esc(t('msg.to', { who: whoFor(c.cat) }))}</span></div>
    </header>
    <div class="body body--thread">
      <ol class="thread">${items}</ol>
      ${c.status === 'resolved' ? `<p class="card empty">${esc(t('msg.resolved'))}</p>` : ''}
      <p class="private">${icon('eye')}<span>${esc(t('msg.privacy'))}</span></p>
    </div>`;
}
function composer() {
  const d = state.draft;
  return `
    ${d.err ? `<p class="err" role="alert">${esc(t(d.err))}</p>` : ''}
    ${pendingFiles(d.files)}
    <div class="composer__row">
      <button type="button" class="composer__clip" data-act="msg-attach" aria-label="${esc(t('msg.attach'))}">${icon('clip')}</button>
      <textarea id="reply-input" data-dfield="text" rows="1" maxlength="2000" placeholder="${esc(t('msg.reply.ph'))}" aria-label="${esc(t('msg.reply.ph'))}">${esc(d.text)}</textarea>
      <button type="submit" class="composer__send" aria-label="${esc(t('msg.send.short'))}">${icon('send')}</button>
    </div>`;
}

// New message: first what it is about, then the words.
function openMsgForm(cat = '') {
  state.msgForm = { cat, text: '', files: [], goalId: null, err: '' };
  state.sheet = 'msg-form';
}
function msgFormHtml() {
  const f = state.msgForm;
  if (!f.cat) {
    return `<ul class="quick cats">${CATS.map((k) => `
      <li><button type="button" data-act="mform-cat" data-cat="${k}"><span><b>${esc(t(`cat.${k}`))}</b><small>${esc(t(`cat.${k}.d`))}</small></span>${icon('go', 'go')}</button></li>`).join('')}</ul>`;
  }
  const goals = f.cat === 'goal' && activeGoals().length
    ? `<div class="field"><span class="field__label">${esc(t('msg.goal'))}</span><div class="areas">${activeGoals().map((g) => `<button type="button" data-act="mform-goal" data-id="${g.id}" aria-pressed="${f.goalId === g.id}">${esc(gt(g, 'title'))}</button>`).join('')}</div></div>`
    : '';
  return `
    <form class="gform" data-form="msg" novalidate>
      <div class="mcat"><span class="goal__area">${esc(t(`cat.${f.cat}`))}</span><span class="hint">${esc(t('msg.to', { who: whoFor(f.cat) }))}</span><button type="button" class="link" data-act="mform-cat" data-cat="">${esc(t('msg.change'))}</button></div>
      ${goals}
      <div class="field"><textarea id="mf-text" data-mfield="text" maxlength="2000" rows="5" placeholder="${esc(t('msg.ph'))}" aria-label="${esc(t('msg.ph'))}">${esc(f.text)}</textarea></div>
      ${pendingFiles(f.files)}
      <div><button type="button" class="btn btn--quiet btn--sm" data-act="msg-attach">${icon('clip')}${esc(t('msg.attach'))}</button><p class="hint hint--sm">${esc(t('msg.attach.hint'))}</p></div>
      <p class="private">${icon('eye')}<span>${esc(t('msg.privacy'))}</span></p>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${icon('send')}${esc(t('msg.send'))}</button>
    </form>`;
}

// Sending. In this preview nothing leaves the phone, so the states are acted out:
// sent, then delivered, then read. The real ones come from the server and are never guessed.
function sendMessage(c, text, files, goalId) {
  const m = { id: `m${Date.now()}`, from: 'me', body: text, at: now().toISOString(), state: 'sent', files, goalId: goalId || null };
  c.messages.push(m);
  c.status = 'open';
  setTimeout(() => { m.state = 'delivered'; paintState(c, m); }, 1100);
  setTimeout(() => { m.state = 'read'; paintState(c, m); }, 3600);
  return m;
}
function paintState(c, m) { // update one message's mark without redrawing, so typing is never interrupted
  const el = document.querySelector(`[data-mid="${m.id}"] .bub__state`);
  if (el) { el.innerHTML = stateMark(m.state); el.classList.toggle('is-read', m.state === 'read'); }
  const head = $('#conv-status');
  if (head && state.convId === c.id && lastMsg(c) === m) head.textContent = t(`st.${m.state}`);
  if (!el && state.tab === 'connect' && !state.convId && !state.sheet) render(); // the list shows it too
}
// Photos are shrunk in the browser before they are attached; documents keep their name and size only.
async function shrink(file, max) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return { url: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height };
  } finally { URL.revokeObjectURL(url); }
}
async function addFiles(list) {
  const target = state.sheet === 'msg-form' && state.msgForm ? state.msgForm : state.draft;
  target.err = '';
  for (const file of list) {
    if (target.files.length >= FILE_COUNT) { target.err = 'msg.file.max'; break; }
    if (!FILE_TYPES.includes(file.type)) { target.err = 'msg.file.type'; continue; }
    if (file.size > FILE_MAX) { target.err = 'msg.file.size'; continue; }
    const kind = file.type === 'application/pdf' ? 'doc' : 'image';
    let pic = null;
    if (kind === 'image') { try { pic = await shrink(file, 480); } catch { target.err = 'msg.file.type'; continue; } }
    target.files.push({ name: file.name, size: file.size, kind, thumb: pic?.url || null, w: pic?.w, h: pic?.h });
  }
  render();
}

// ---------- waiting for content ----------
// The shape of the screen in soft blocks, with the twelve months running as the loader.
function skeleton() {
  const card = (n) => `<div class="card skc">${Array.from({ length: n }, (_, i) => `<span class="skrow"><i class="sk sk--box"></i><i class="sk sk--line" style="width:${[62, 48, 70][i % 3]}%"></i></span>`).join('')}</div>`;
  return `
    <div class="skel" aria-busy="true" aria-label="${esc(t('loading'))}">
      <header class="hero">
        <div class="top"><i class="sk sk--av"></i><div class="top__who"><i class="sk sk--line" style="width:34%"></i><i class="sk sk--line sk--lg" style="width:52%"></i></div></div>
        <div class="day"><i class="sk sk--num"></i><div class="loader">${Array.from({ length: 12 }, (_, i) => `<span style="--i:${i}"></span>`).join('')}</div></div>
        <i class="sk sk--card"></i>
      </header>
      <div class="body">
        <section><i class="sk sk--title"></i>${card(3)}</section>
        <section><i class="sk sk--title"></i>${card(3)}</section>
      </div>
    </div>`;
}

function tabbar() {
  return ['home', 'goals', 'habits', 'day', 'connect'].map((id) => `
    <button type="button" data-act="tab" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${icon(id)}${id === 'connect' && unreadCount() ? '<i class="tabdot"></i>' : ''}<span>${esc(t(`tab.${id}`))}</span></button>`).join('');
}

// ---------- sheets ----------
function sheetHtml() {
  const head = (title) => `<span class="sheet__grip"></span><div class="sheet__head"><h2 class="display sheet__title">${esc(title)}</h2><button type="button" class="sheet__x" data-act="close" aria-label="${esc(t('close'))}">${icon('x')}</button></div>`;
  if (state.sheet === 'quick') {
    const items = [['task', 'habits', 'day'], ['habit', 'plus', 'habits'], ['note', 'note', 'day'], ['goal', 'goals', 'goals'], ['msg', 'connect', 'connect']];
    return `${head(t('quick.title'))}<ul class="quick">${items.map(([k, ic, tab]) => `
      <li><button type="button" data-act="quick" data-k="${k}" data-tab="${tab}">${icon(ic)}<span>${esc(t(`quick.${k}`))}</span>${icon('go', 'go')}</button></li>`).join('')}</ul>`;
  }
  if (state.sheet === 'profile') {
    const u = state.data.user;
    return `${head(t('prof.title'))}
      <div class="prof">${avatar('avatar--lg')}<div><p class="prof__name">${esc(userName())}</p><p class="prof__city">${esc(t(u.cityKey))}</p></div></div>
      <button type="button" class="btn" data-act="photo">${esc(t(state.photo ? 'prof.photo' : 'ready.photo.t'))}</button>
      <div><p class="eyebrow" style="margin-bottom:8px">${esc(t('prof.lang'))}</p>
        <div class="langs">${LANGS.map((l) => `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${esc(l.label)}</button>`).join('')}</div></div>
      <dl class="kv">
        <div><dt>${esc(t('prof.whatsapp'))}</dt><dd>+91 ${esc(u.phone)}</dd></div>
        <div><dt>${esc(t('prof.access'))}</dt><dd>${esc(t('prof.accessVal'))}</dd></div>
      </dl>
      ${TEST ? `<div class="testbox"><p><b>Test build.</b> Riya is a sample person. What you add stays on this phone only and is never sent to anyone.</p>
        <div class="testbox__row"><button type="button" class="link" data-act="test-controls">${document.documentElement.classList.contains('show-controls') ? 'Hide' : 'Show'} screen switcher</button><button type="button" class="link" data-act="test-reset">Reset test data</button></div></div>` : ''}`;
  }
  if (state.sheet === 'goal-form' && state.goalForm) return `${head(t(state.goalForm.id ? 'goal.edit' : 'form.new'))}${goalFormHtml()}`;
  if (state.sheet === 'habit-form' && state.habForm) return `${head(t(state.habForm.id ? 'hab.edit' : 'hform.new'))}${habitFormHtml()}`;
  if (state.sheet === 'msg-form' && state.msgForm) return `${head(t(state.msgForm.cat ? 'cn.new' : 'msg.pick'))}${msgFormHtml()}`;
  if (state.sheet === 'task-form' && state.taskForm) return `${head(t(state.taskForm.id ? 'tform.edit' : 'tform.new'))}${taskFormHtml()}`;
  if (state.sheet === 'pass') {
    const starts = new Date(event.startsAt);
    return `${head(t('pass.title'))}
      <div class="bigpass">
        <div class="bigpass__qr">${sampleQr()}</div>
        <span class="note__tag" style="align-self:center">${esc(t('pass.sample'))}</span>
        <b>${esc(userName())}</b>
        <span>${esc(event.name)} · ${esc(fmt(starts, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }))}</span>
        <span>${esc(t('pass.text'))}</span>
      </div>`;
  }
  return '';
}

// ---------- render ----------
let lastKey = '';
let lastSheet = null;
function render() {
  const words = makeT(state.lang);
  t = TEST ? (k, v) => words(k === 'toast.preview' ? 'toast.test' : k, v) : words; // the test build keeps entries on the phone
  document.documentElement.lang = state.lang;
  const scr = $('#screen');
  const key = `${state.loading ? 'wait/' : ''}${state.view}/${state.tab}/${state.tab === 'goals' ? state.goalId : state.tab === 'habits' ? state.habId : state.tab === 'day' ? `${dayPart()}/${state.noteId}/${state.planDay}` : state.tab === 'connect' ? `${state.connPart}/${state.convId}` : ''}`;
  const keep = key === lastKey ? scr.scrollTop : 0;
  const inApp = state.view === 'today';
  const entering = key !== lastKey; // a new screen arrives piece by piece; a redraw of the same one does not move
  scr.classList.toggle('enter', entering);
  scr.innerHTML = state.loading && inApp ? skeleton()
    : state.view === 'gate' ? gate()
    : state.view === 'before' ? homeBefore()
      : state.tab === 'home' ? homeToday()
        : state.tab === 'goals' ? (openGoal() ? goalDetail(openGoal()) : goalsList())
          : state.tab === 'habits' ? (openHabit() ? habitDetail(openHabit()) : habitsList())
            : state.tab === 'day' ? (openNote() ? noteEditor(openNote()) : myDay())
              : openConv() ? convView(openConv()) : connect();
  const inThread = inApp && state.tab === 'connect' && Boolean(openConv()) && !state.loading;
  const comp = $('#composer');
  comp.hidden = !inThread;
  comp.innerHTML = inThread ? composer() : '';
  scr.scrollTop = inThread && (entering || state.toBottom) ? scr.scrollHeight : keep;
  state.toBottom = false;
  // Seeing the updates is reading them: the "new" marks show once, then clear.
  if (inApp && state.tab === 'connect' && !inThread && state.connPart === 'updates' && !state.loading) state.data.announcements.forEach((a) => { a.read = true; });
  lastKey = key;
  if (entering && !calm) scr.querySelectorAll('.day__num b').forEach((b) => { const n = Number(b.textContent); if (n > 3) countTo(b, n, 650); });
  state.just = null;

  $('#tabbar').hidden = !inApp || inThread;
  $('#tabbar').innerHTML = inApp ? tabbar() : '';
  const fab = $('#fab');
  fab.hidden = !(inApp && state.tab === 'home' && !state.loading);
  fab.innerHTML = icon('plus');
  fab.setAttribute('aria-label', t('aria.quick'));
  fab.dataset.act = 'sheet';
  fab.dataset.sheet = 'quick';

  const wrap = $('#sheet');
  wrap.hidden = !state.sheet;
  if (state.sheet) {
    const fresh = lastSheet !== state.sheet;
    wrap.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" ${fresh ? '' : 'style="animation:none"'}>${sheetHtml()}</div>`;
    if (!fresh) wrap.style.animation = 'none'; else wrap.style.animation = '';
  } else wrap.innerHTML = '';
  lastSheet = state.sheet;

  renderDemo();
  if (state.focusEditing) { const i = $('#focus-input'); if (i && document.activeElement !== i) { i.focus(); i.select(); } }
  if (state.winEditing) { const i = $('#win-input'); if (i && document.activeElement !== i) i.focus({ preventScroll: true }); }
  if (state.adding) { const i = $(`#${state.adding}-input`); if (i && document.activeElement !== i) i.focus({ preventScroll: true }); }
  if (state.edit) { const i = $('#edit-input'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length); } }
  if (state.focusTask) { state.focusTask = false; $('#task-input')?.focus({ preventScroll: true }); }
  if (state.focusReply) { state.focusReply = false; $('#reply-input')?.focus({ preventScroll: true }); }
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('is-on'), 2200);
}

// ---------- preview controls ----------
const DEMO_VIEWS = [
  { id: 'am', label: 'Morning', set: { view: 'today', part: 'am' } },
  { id: 'pm', label: 'Evening', set: { view: 'today', part: 'pm' } },
  { id: 'before', label: 'Before 3 Jan', set: { view: 'before' } },
  { id: 'gate', label: 'Locked', set: { view: 'gate' } },
  { id: 'load', label: 'Loading', set: { view: 'today', part: 'am' } },
  { id: 'splash', label: 'Splash' },
];
let loadTimer;
function renderDemo() {
  const current = state.loading ? 'load' : state.view === 'today' ? state.part : state.view;
  $('#demo-view').innerHTML = DEMO_VIEWS.map((v) => `<button type="button" data-demo="${v.id}" aria-pressed="${current === v.id}">${v.label}</button>`).join('');
}

// ---------- actions ----------
function act(el) {
  const a = el.dataset.act;
  state.loading = false;
  if (a === 'tab' || a === 'quick') {
    closeNote();
    Object.assign(state, { tab: el.dataset.tab, sheet: null, focusEditing: false, winEditing: false, goalId: null, adding: null, habId: null, habDay: null, edit: null, convId: null, msgForm: null });
    if (el.dataset.part) state.connPart = el.dataset.part;
    if (el.dataset.k === 'msg') openMsgForm();
    if (el.dataset.k === 'task') { state.dayPart = 'todo'; state.focusTask = true; }
    if (el.dataset.k === 'note') { state.dayPart = 'notes'; newNote(); }
  }
  else if (a === 'sheet') state.sheet = el.dataset.sheet;
  else if (a === 'close') { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; }
  else if (a === 'test-controls') { document.documentElement.classList.toggle('show-controls'); state.sheet = null; }
  else if (a === 'test-reset') { try { localStorage.removeItem(TEST_KEY); } catch { /* storage is off */ } location.reload(); return; }
  else if (a === 'conn-part') state.connPart = el.dataset.part;
  else if (a === 'conv-open') {
    state.convId = el.dataset.id;
    state.draft = { text: '', files: [], err: '' };
    openConv().unread = false; // opening a conversation reads its replies
  } else if (a === 'conv-back') state.convId = null;
  else if (a === 'msg-new') openMsgForm();
  else if (a === 'mform-cat') { state.msgForm.cat = el.dataset.cat; state.msgForm.err = ''; }
  else if (a === 'mform-goal') state.msgForm.goalId = state.msgForm.goalId === el.dataset.id ? null : el.dataset.id;
  else if (a === 'msg-attach') { $('#file-input').click(); return; }
  else if (a === 'msg-file-del') {
    const target = state.sheet === 'msg-form' && state.msgForm ? state.msgForm : state.draft;
    target.files.splice(Number(el.dataset.i), 1); target.err = '';
  }
  else if (a === 'day-part') { state.dayPart = el.dataset.part; state.edit = null; state.focusEditing = false; }
  else if (a === 'plan-day') { state.planDay = el.dataset.day; state.edit = null; state.focusEditing = false; }
  else if (a === 'edit') { state.edit = el.dataset.k; state.focusEditing = false; }
  else if (a === 'plan-commit') {
    const plan = state.planDay === 'tomorrow' ? state.data.tomorrow : state.data;
    plan.commit = plan.commit === el.dataset.id ? null : el.dataset.id;
  } else if (a === 'plan-bring') { // unfinished priorities move into tomorrow's empty slots
    const left = state.data.priorities.filter((x) => !x.done).map((x) => x.text ?? t(x.key));
    const slots = state.data.tomorrow.pri;
    for (const text of left) { const i = slots.findIndex((x) => !x); if (i < 0) break; if (!slots.includes(text)) slots[i] = text; }
  } else if (a === 'task-toggle') {
    const today = todayISO();
    const x = state.data.tasks.find((k) => k.id === el.dataset.id);
    x.done = !x.done;
    if (x.done) {
      state.just = x.id; x.doneAt = today;
      if (x.repeat) { // a repeating task sets up its next turn
        const next = isoOf(Math.max(stampOf(x.due), stampOf(today)) + (x.repeat === 'daily' ? 1 : 7));
        const copy = { ...x, id: `t${Date.now()}`, due: next, done: false, doneAt: null, nextId: null };
        state.data.tasks.push(copy); x.nextId = copy.id;
        toast(t('todo.next', { date: dayLabel(next, { weekday: 'short', day: 'numeric', month: 'short' }) }));
      }
    } else if (x.nextId) { // unticking takes that next turn back
      state.data.tasks = state.data.tasks.filter((k) => k.id !== x.nextId || k.done);
      x.nextId = null;
    }
  } else if (a === 'task-open') {
    const x = el.dataset.id ? state.data.tasks.find((k) => k.id === el.dataset.id) : null;
    state.taskForm = x
      ? { id: x.id, title: tx(x.title), due: x.due, pri: x.pri, area: x.area, repeat: x.repeat || '', err: '' }
      : { title: '', due: todayISO(), pri: 'normal', area: 'personal', repeat: '', err: '' };
    state.sheet = 'task-form';
  } else if (a === 'tform-due') state.taskForm.due = el.dataset.due;
  else if (a === 'tform-pri') state.taskForm.pri = el.dataset.pri;
  else if (a === 'tform-rep') state.taskForm.repeat = el.dataset.rep;
  else if (a === 'tform-area') state.taskForm.area = el.dataset.area;
  else if (a === 'task-del') {
    state.data.tasks = state.data.tasks.filter((k) => k.id !== state.taskForm.id);
    state.sheet = null; state.taskForm = null; toast(t('todo.deleted'));
  } else if (a === 'note-new') newNote();
  else if (a === 'note-open') { state.noteId = el.dataset.id; state.edit = null; }
  else if (a === 'note-back') { closeNote(); state.edit = null; }
  else if (a === 'note-del') { state.data.notes = state.data.notes.filter((n) => n.id !== state.noteId); state.noteId = null; state.edit = null; toast(t('np.deleted')); }
  else if (a === 'note-tag') {
    const n = openNote(); const tag = el.dataset.tag;
    n.tags = n.tags.includes(tag) ? n.tags.filter((k) => k !== tag) : [...n.tags, tag];
  } else if (a === 'note-filter') state.noteTag = el.dataset.tag;
  else if (a === 'win-del') refl(todayISO()).wins.splice(Number(el.dataset.i), 1);
  else if (a === 'lang') state.lang = el.dataset.lang;
  else if (a === 'pri') {
    const item = state.data.priorities.find((x) => x.id === el.dataset.id);
    item.done = !item.done;
    if (item.done) state.just = item.id;
  } else if (a === 'habit' || a === 'hab-toggle') { // one tap: done, or back to not logged
    const h = state.data.habits.find((x) => x.id === el.dataset.id);
    const day = a === 'habit' ? todayISO() : habDay();
    if (h.logs[day] === 'done') delete h.logs[day]; else { h.logs[day] = 'done'; state.just = h.id; }
  } else if (a === 'hab-open') { state.tab = 'habits'; state.habId = el.dataset.id; }
  else if (a === 'hab-back') state.habId = null;
  else if (a === 'hab-day') state.habDay = el.dataset.day;
  else if (a === 'hab-log') {
    const h = openHabit();
    if (h.logs[habDay()] === el.dataset.v) delete h.logs[habDay()]; else h.logs[habDay()] = el.dataset.v;
  } else if (a === 'hab-remind') { const h = openHabit(); h.remindOn = !h.remindOn; }
  else if (a === 'hab-pause') { const h = openHabit(); h.paused = !h.paused; }
  else if (a === 'hab-archive') { openHabit().archived = true; state.habId = null; toast(t('hab.archivedToast')); }
  else if (a === 'hab-restore') state.data.habits.find((h) => h.id === el.dataset.id).archived = false;
  else if (a === 'hform-open') {
    const h = el.dataset.id ? state.data.habits.find((x) => x.id === el.dataset.id) : null;
    state.habForm = h
      ? { id: h.id, name: gt(h, 'name'), area: h.area, type: h.schedule.type, days: h.schedule.days ? [...h.schedule.days] : [0, 1, 2, 3, 4], times: h.schedule.times || 3, remind: h.remind || '', err: '' }
      : { name: '', area: 'health', type: 'daily', days: [0, 1, 2, 3, 4], times: 3, remind: '', err: '' };
    state.sheet = 'habit-form';
  } else if (a === 'hform-area') state.habForm.area = el.dataset.area;
  else if (a === 'hform-type') state.habForm.type = el.dataset.type;
  else if (a === 'hform-idea') state.habForm.name = t(`idea.${el.dataset.idea}`);
  else if (a === 'hform-day') {
    const f = state.habForm; const d = Number(el.dataset.day);
    f.days = f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort();
  } else if (a === 'hform-times') state.habForm.times = Math.min(6, Math.max(1, state.habForm.times + Number(el.dataset.d))); else if (a === 'focus-edit') state.focusEditing = true;
  else if (a === 'win-add') state.winEditing = true;
  else if (a === 'goal-open') { state.tab = 'goals'; state.goalId = el.dataset.id; state.adding = null; }
  else if (a === 'goal-back') { state.goalId = null; state.adding = null; }
  else if (a === 'goal-filter') state.goalFilter = el.dataset.area;
  else if (a === 'add-open') state.adding = el.dataset.kind;
  else if (a === 'ms') {
    const g = openGoal();
    const m = g.milestones.find((x) => x.id === el.dataset.id);
    m.done = !m.done;
    if (m.done) { state.just = m.id; g.moved = true; }
  } else if (a === 'goal-share') { const g = openGoal(); g.shared = !g.shared; }
  else if (a === 'goal-archive') { openGoal().archived = true; state.goalId = null; toast(t('goal.archivedToast')); }
  else if (a === 'goal-restore') {
    if (activeGoals().length >= MAX_GOALS) toast(t('goals.full'));
    else state.data.goals.find((g) => g.id === el.dataset.id).archived = false;
  } else if (a === 'form-open') {
    const g = el.dataset.id ? state.data.goals.find((x) => x.id === el.dataset.id) : null;
    state.goalForm = g
      ? { id: g.id, title: gt(g, 'title'), area: g.area, why: gt(g, 'why'), date: g.target, err: '' }
      : { title: '', area: 'personal', why: '', date: '2027-12-31', err: '' };
    state.sheet = 'goal-form';
  } else if (a === 'form-area') state.goalForm.area = el.dataset.area;
  else if (a === 'photo') { $('#photo-input').click(); return; }
  else if (a === 'setup') { state.setup[el.dataset.id] = true; toast(t('toast.preview')); }
  else if (a === 'gate') { state.gate.step = el.dataset.step; state.gate.err = ''; if (el.dataset.step === 'login') Object.assign(state.gate, { phone: '', name: '', city: '', why: '' }); }
  render();
}

document.addEventListener('click', (e) => {
  const demo = e.target.closest('[data-demo]');
  if (demo) {
    clearTimeout(loadTimer);
    if (demo.dataset.demo === 'splash') { playSplash(); return; }
    state.loading = demo.dataset.demo === 'load';
    if (state.loading) loadTimer = setTimeout(() => { state.loading = false; render(); }, 2600); // then the content arrives
    Object.assign(state, DEMO_VIEWS.find((v) => v.id === demo.dataset.demo).set, { tab: 'home', sheet: null, focusEditing: false, winEditing: false, goalId: null, adding: null, goalForm: null, habId: null, habDay: null, habForm: null, dayPart: null, planDay: 'today', edit: null, taskForm: null, noteId: null, noteQ: '', noteTag: 'all', connPart: null, convId: null, msgForm: null });
    render();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (el) { act(el); return; }
  if (e.target.id === 'sheet') { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (state.sheet || state.focusEditing || state.winEditing || state.adding || state.edit)) { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; state.focusEditing = false; state.winEditing = false; state.adding = null; state.edit = null; render(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.gfield && state.goalForm) { state.goalForm[e.target.dataset.gfield] = e.target.value; return; }
  if (e.target.dataset.hfield && state.habForm) { state.habForm[e.target.dataset.hfield] = e.target.value; return; }
  if (e.target.dataset.hnote && openHabit()) { openHabit().notes[habDay()] = e.target.value; return; }
  // My Day saves as you type; nothing here redraws the screen, so the cursor stays put.
  if (e.target.dataset.tfield && state.taskForm) { state.taskForm[e.target.dataset.tfield] = e.target.value; return; }
  if (e.target.dataset.mfield && state.msgForm) { state.msgForm[e.target.dataset.mfield] = e.target.value; return; }
  if (e.target.dataset.dfield) { state.draft[e.target.dataset.dfield] = e.target.value; return; }
  if (e.target.dataset.rfield) { refl(todayISO())[e.target.dataset.rfield] = e.target.value; return; }
  if (e.target.dataset.nfield && openNote()) {
    const n = openNote();
    n[e.target.dataset.nfield] = e.target.value; n.at = now().toISOString();
    const st = $('#note-status'); if (st) st.textContent = t('np.saved');
    return;
  }
  if (e.target.dataset.nsearch) { state.noteQ = e.target.value; $('#note-list').innerHTML = noteCards(); return; }
  const f = e.target.dataset.field;
  if (!f) return;
  if (f === 'phone') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  state.gate[f] = e.target.value;
});
document.addEventListener('change', (e) => { // the date box changes which "when" chip is lit
  if (e.target.dataset.tfield === 'due' && state.taskForm) render();
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target.dataset.form;
  const g = state.gate;
  if (form === 'login') {
    if (!/^[6-9]\d{9}$/.test(g.phone)) g.err = 'gate.phoneErr';
    else { g.err = ''; g.step = 'notfound'; } // preview: the sample number has no seat, to show this path
  } else if (form === 'request') {
    if (g.name.trim().length < 2 || g.city.trim().length < 2) g.err = 'req.err';
    else { g.err = ''; g.step = 'sent'; }
  } else if (form === 'focus') {
    state.focus = $('#focus-input').value.trim();
    state.focusEditing = false;
    toast(t('toast.preview'));
  } else if (form === 'win') {
    const text = $('#win-input').value.trim();
    if (text) { refl(todayISO()).wins.push(text); toast(t('toast.preview')); }
    state.winEditing = false;
  } else if (form === 'edit') { // My Day's inline text box
    const text = $('#edit-input').value.trim();
    const [kind, id] = state.edit.split(':');
    let stay = false;
    if (kind === 'pri') {
      const list = state.data.priorities;
      const item = list.find((x) => x.id === id);
      if (item && text) { item.text = text; delete item.key; }
      else if (item) list.splice(list.indexOf(item), 1); // cleared text removes the priority
      else if (text) list.push({ id: `p${Date.now()}`, text, done: false });
    } else if (kind === 'tpri') state.data.tomorrow.pri[Number(id)] = text;
    else if (kind === 'tfocus') state.data.tomorrow.focus = text;
    else if (kind === 'win' && text) { refl(todayISO()).wins.push(text); stay = true; } // stays open for the next win
    else if (kind === 'tag' && text && openNote()) {
      const n = openNote();
      const known = allTags().find((k) => tx(k).toLowerCase() === text.toLowerCase());
      if (!n.tags.includes(known || text)) n.tags.push(known || text);
    }
    if (!stay) state.edit = null;
    if (text) toast(t('toast.preview'));
  } else if (form === 'msg') { // a new conversation
    const f = state.msgForm;
    const text = f.text.trim();
    if (text.length < 2) f.err = 'msg.err';
    else {
      const c = { id: `c${Date.now()}`, cat: f.cat, status: 'open', unread: false, messages: [] };
      state.data.conversations.push(c);
      sendMessage(c, text, f.files, f.cat === 'goal' ? f.goalId : null);
      closeNote();
      Object.assign(state, { tab: 'connect', connPart: 'messages', convId: c.id, sheet: null, msgForm: null, draft: { text: '', files: [], err: '' }, goalId: null, habId: null });
      toast(t('msg.sentToast'));
    }
  } else if (form === 'reply') { // one more message in the open conversation
    const c = openConv();
    const text = state.draft.text.trim();
    if (c && (text || state.draft.files.length)) {
      sendMessage(c, text, state.draft.files);
      state.draft = { text: '', files: [], err: '' };
      state.toBottom = true; state.focusReply = true;
    }
  } else if (form === 'task-quick') {
    const title = $('#task-input').value.trim();
    if (title) {
      state.data.tasks.push({ id: `t${Date.now()}`, title, due: todayISO(), pri: 'normal', area: 'personal', repeat: null, done: false });
      toast(t('toast.preview'));
    }
    state.focusTask = true; // ready for the next one
  } else if (form === 'task') {
    const f = state.taskForm;
    const title = f.title.trim();
    if (title.length < 2) f.err = 'tform.err';
    else {
      const due = /^\d{4}-\d\d-\d\d$/.test(f.due) ? f.due : todayISO();
      const fields = { title, due, pri: f.pri, area: f.area, repeat: f.repeat || null };
      const x = f.id && state.data.tasks.find((k) => k.id === f.id);
      if (x) Object.assign(x, fields);
      else state.data.tasks.push({ id: `t${Date.now()}`, ...fields, done: false });
      state.sheet = null; state.taskForm = null;
      toast(t('toast.preview'));
    }
  } else if (form === 'ms' || form === 'up') {
    const g = openGoal();
    const text = $(`#${form}-input`).value.trim();
    if (!text) state.adding = null; // an empty box closes
    else if (form === 'ms') g.milestones.push({ id: `m${Date.now()}`, text, done: false }); // stays open for the next step
    else { g.updates.unshift({ id: `u${Date.now()}`, text, at: now().toISOString() }); g.moved = true; state.adding = null; }
    if (text) toast(t('toast.preview'));
  } else if (form === 'habit') {
    const f = state.habForm;
    const name = f.name.trim();
    if (name.length < 2) f.err = 'hform.err';
    else {
      const schedule = f.type === 'weekly' ? { type: 'weekly', times: f.times }
        : f.type === 'days' && f.days.length && f.days.length < 7 ? { type: 'days', days: f.days } : { type: 'daily' };
      const remind = /^\d\d:\d\d$/.test(f.remind) ? f.remind : null;
      let h = f.id && state.data.habits.find((x) => x.id === f.id);
      if (h) Object.assign(h, { name, area: f.area, schedule, remind, remindOn: remind ? (h.remind === remind ? h.remindOn : true) : false });
      else {
        h = { id: `h${Date.now()}`, name, area: f.area, schedule, start: todayISO(), remind, remindOn: Boolean(remind), paused: false, archived: false, logs: {}, notes: {} };
        state.data.habits.push(h);
      }
      state.sheet = null; state.habForm = null;
      toast(t('toast.preview'));
    }
  } else if (form === 'goal') {
    const f = state.goalForm;
    const title = f.title.trim();
    if (title.length < 2) f.err = 'form.err';
    else {
      const date = /^2027-\d\d-\d\d$/.test(f.date) ? f.date : '2027-12-31';
      let g = f.id && state.data.goals.find((x) => x.id === f.id);
      if (g) Object.assign(g, { title, area: f.area, why: f.why.trim(), target: date });
      else {
        g = { id: `g${Date.now()}`, title, area: f.area, why: f.why.trim(), target: date, shared: false, archived: false, moved: false, milestones: [], updates: [] };
        state.data.goals.push(g);
        state.adding = 'ms'; // a new goal opens ready for its first milestone
      }
      state.goalId = g.id; state.tab = 'goals'; state.sheet = null; state.goalForm = null;
      toast(t('toast.preview'));
    }
  }
  render();
});

$('#file-input').addEventListener('change', (e) => {
  const list = [...e.target.files];
  e.target.value = '';
  if (list.length) addFiles(list);
});

// Photo: square crop in the browser, so only a small picture is ever kept or sent.
$('#photo-input').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const url = URL.createObjectURL(file);
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url; });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const c = document.createElement('canvas');
    c.width = 320; c.height = 320;
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 320, 320);
    URL.revokeObjectURL(url);
    state.photo = c.toDataURL('image/jpeg', 0.86);
    toast(t('toast.photo'));
    render();
  } catch { toast(t('toast.photoErr')); }
});

// ---------- opening screen ----------
// The mark draws itself, the name rises, 365 counts up, twelve months fill, then the
// screen lifts along the same diagonal the app uses everywhere. Shown once per opening.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
function countTo(el, n, ms, pad = 0) {
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / ms);
    el.textContent = String(Math.round(n * (1 - (1 - k) ** 3))).padStart(pad, '0');
    if (k < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
let splashRun = 0;
async function playSplash(again = true) {
  const el = $('#splash');
  const run = ++splashRun;
  if (again) { el.hidden = true; el.className = 'splash'; void el.offsetWidth; el.hidden = false; } // a replay starts from the top
  const fonts = Promise.race([document.fonts.load('800 72px "Barlow Condensed"'), wait(1500)]).catch(() => {});
  await Promise.all([fonts, wait(calm ? 0 : 480)]);
  if (run !== splashRun) return;
  el.classList.add('is-word');
  if (!calm) { await wait(120); countTo($('#splash-n'), 365, 900, 3); }
  await wait(calm ? 700 : 1450);
  if (run !== splashRun) return;
  lastKey = ''; render(); // the first screen arrives as the splash lifts
  el.classList.add('is-out');
  await wait(calm ? 0 : 700);
  if (run === splashRun) el.hidden = true;
}

// Keep the preview's place if the page is republished while someone has it open.
const snap = () => ({ photo: state.photo, lang: state.lang, view: state.view, part: state.part, tab: state.tab, gate: state.gate, setup: state.setup, focus: state.focus, goalId: state.goalId, dayPart: state.dayPart, planDay: state.planDay, noteId: state.noteId, connPart: state.connPart, convId: state.convId, data: state.data });
const boot = (saved) => {
  // A copy saved by an older build has a different shape, so only its place in the app is kept.
  if (saved && typeof saved === 'object') {
    const fresh = saved.data?.v === DATA_V;
    for (const k of Object.keys(snap())) if (saved[k] !== undefined && (fresh || !['data', 'goalId', 'noteId', 'convId'].includes(k))) state[k] = saved[k];
  }
  render();
};
const hot = window.claude?.hot;
hot?.snapshot?.(snap);
// Test build: the tester's own entries are kept in this browser, and the app reopens on Home.
let saveTimer;
const stash = () => {
  if (!TEST) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(TEST_KEY, JSON.stringify({ photo: state.photo, lang: state.lang, setup: state.setup, focus: state.focus, data: state.data })); } catch { /* full or off: testing still works */ }
  }, 300);
};
const kept = () => { try { return JSON.parse(localStorage.getItem(TEST_KEY)); } catch { return null; } };
if (TEST) { for (const ev of ['input', 'click', 'submit', 'change']) document.addEventListener(ev, stash); }
if (hot?.ready) { render(); hot.ready(boot); } else boot(TEST ? kept() : hot?.data);
playSplash(false);

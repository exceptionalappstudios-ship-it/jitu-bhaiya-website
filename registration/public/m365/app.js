// MAGIC 365 app shell and home screen (Phase 1: Foundation and Home).
// Plain modules, no framework, same as the rest of this service.
// Screens are template functions over one state object; clicks are handled by data-act.
import { LANGS, makeT } from './i18n.js';
import { event, sample } from './data.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IST = 'Asia/Kolkata';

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
  wins: [], // wins the person typed, newest first
  winEditing: false,
  sheet: null, // quick | profile | pass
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
  const short = LANGS.find((l) => l.code === state.lang).short;
  return `
    <div class="top">
      <button type="button" data-act="sheet" data-sheet="profile" aria-label="${esc(t('aria.profile'))}">${avatar()}</button>
      <div class="top__who">${greet ? `<p class="top__greet">${esc(greet)}</p>` : ''}<p class="top__name">${esc(name)}</p></div>
      <button type="button" class="top__btn top__btn--lang" data-act="cycle-lang" aria-label="${esc(t('prof.lang'))}">${esc(short)}</button>
      ${state.view === 'today' ? `<button type="button" class="top__btn" data-act="tab" data-tab="connect" aria-label="${esc(t('aria.updates'))}">${icon('bell')}<span class="top__dot"></span></button>` : ''}
    </div>`;
}
const secHead = (title, meta = '') => `<div class="sec__head"><h2 class="sec__title">${esc(title)}</h2>${meta ? `<span class="sec__meta">${esc(meta)}</span>` : ''}</div>`;
function noteCard() {
  return `
    <section>
      ${secHead(t('note.title'))}
      <div class="card note">
        <span class="note__tag">${esc(t('note.sample'))}</span>
        <p class="note__text">${esc(t(state.data.noteKey))}</p>
        ${state.view === 'today' ? `<button type="button" class="btn btn--quiet btn--sm" data-act="tab" data-tab="connect">${icon('connect')}${esc(t('note.msg'))}</button>` : ''}
      </div>
    </section>`;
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
  const focus = state.focus ?? t(data.focusKey);
  const priDone = data.priorities.filter((x) => x.done).length;
  const habDone = data.habits.filter((x) => x.done).length;

  const months = Array.from({ length: 12 }, (_, i) => (
    i < p.m - 1 ? '<span class="is-past"></span>' : i === p.m - 1 ? `<span class="is-now" style="--f:${monthFill}%"></span>` : '<span></span>'
  )).join('');

  const focusBox = state.focusEditing
    ? `<form class="focus__row" data-form="focus"><input id="focus-input" maxlength="80" value="${esc(focus)}" placeholder="${esc(t('focus.ph'))}" aria-label="${esc(t('focus.label'))}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<div class="focus__row"><p class="focus__text ${focus ? '' : 'is-empty'}">${esc(focus || t('focus.ph'))}</p><button type="button" class="focus__edit" data-act="focus-edit" aria-label="${esc(t('focus.edit'))}">${icon('pencil')}</button></div>`;

  const priorities = data.priorities.map((x) => `
    <li><button type="button" class="row" data-act="pri" data-id="${x.id}" aria-pressed="${x.done}">
      <span class="tick ${state.just === x.id ? 'just' : ''}">${icon('check')}</span><span class="row__text">${esc(x.text ?? t(x.key))}</span>
    </button></li>`).join('');

  const habits = data.habits.map((x) => {
    const marks = x.week.map((v, i) => (
      i < p.wd ? `<i class="${v ? 'on' : ''}"></i>` : i === p.wd ? `<i class="today ${x.done ? 'on' : ''}"></i>` : '<i class="ahead"></i>'
    )).join('');
    const days = x.week.slice(0, p.wd).filter(Boolean).length + (x.done ? 1 : 0);
    return `
      <li><button type="button" class="row row--habit" data-act="habit" data-id="${x.id}" aria-pressed="${x.done}">
        <span class="tick ${state.just === x.id ? 'just' : ''}">${icon('check')}</span>
        <span class="row__text">${esc(t(x.key))}<span class="row__sub">${esc(t('hab.week', { d: days }))}</span></span>
        <span class="week" aria-hidden="true">${marks}</span>
      </button></li>`;
  }).join('');

  const goals = data.goals.map((g) => `
    <article class="card goal">
      <span class="goal__area ${g.moved ? 'moved' : ''}">${esc(t(`s.a.${g.area}`))}</span>
      <h3 class="goal__title">${esc(t(g.key))}</h3>
      <div class="bar" role="img" aria-label="${g.progress}%"><i style="width:${g.progress}%"></i></div>
      <p class="goal__foot"><span>${esc(t('map.next'))}: ${esc(t(g.nextKey))}</span><b>${g.progress}%</b></p>
    </article>`).join('');

  // Wins are added right on the card. Evening asks for today's; morning shows the latest.
  const wins = state.wins.length ? state.wins.slice(0, 3) : evening ? [] : [t(data.winKey)];
  const winForm = state.winEditing
    ? `<form class="win__form" data-form="win"><input id="win-input" maxlength="140" placeholder="${esc(t('win.ph'))}" aria-label="${esc(t('win.add'))}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button></form>`
    : `<button type="button" class="btn btn--green btn--sm" data-act="win-add">${icon('plus')}${esc(t(evening && !state.wins.length ? 'win.pm.btn' : 'win.add'))}</button>`;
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
      <div class="focus"><p class="eyebrow">${esc(t('focus.label'))}</p>${focusBox}</div>
    </header>
    <div class="body">
      <section>
        ${secHead(t('pri.title'), t('count', { d: priDone, n: data.priorities.length }))}
        <div class="card"><ul class="rows">${priorities}</ul>
          ${priDone === data.priorities.length ? `<p class="cheer">${spark()}${esc(t('pri.all'))}</p>` : ''}
        </div>
      </section>
      <section>
        ${secHead(t('hab.title'), t('count', { d: habDone, n: data.habits.length }))}
        <div class="card"><ul class="rows">${habits}</ul></div>
      </section>
      <section>
        ${secHead(t('map.title'), t('map.sub', { n: data.goalCount, m: data.goalsMoved }))}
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
    </div>`;
}

// ---------- tabs that arrive in later phases ----------
function soon(tab) {
  return `
    <div class="soon">
      <header class="hero">
        ${top('MAGIC 365', userName())}
        <h1 class="display soon__title">${esc(t(`mod.${tab}.t`))}</h1>
      </header>
      <div class="soon__body">
        <p class="lede">${esc(t(`mod.${tab}.d`))}</p>
        <p>${esc(t('soon.text'))}</p>
        <button type="button" class="btn btn--quiet btn--sm" data-act="tab" data-tab="home">${esc(t('soon.back'))}</button>
      </div>
    </div>`;
}

function tabbar() {
  return ['home', 'goals', 'habits', 'day', 'connect'].map((id) => `
    <button type="button" data-act="tab" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${icon(id)}<span>${esc(t(`tab.${id}`))}</span></button>`).join('');
}

// ---------- sheets ----------
function sheetHtml() {
  const head = (title) => `<span class="sheet__grip"></span><div class="sheet__head"><h2 class="display sheet__title">${esc(title)}</h2><button type="button" class="sheet__x" data-act="close" aria-label="${esc(t('close'))}">${icon('x')}</button></div>`;
  if (state.sheet === 'quick') {
    const items = [['task', 'habits', 'day'], ['habit', 'plus', 'habits'], ['note', 'note', 'day'], ['goal', 'goals', 'goals'], ['msg', 'connect', 'connect']];
    return `${head(t('quick.title'))}<ul class="quick">${items.map(([k, ic, tab]) => `
      <li><button type="button" data-act="tab" data-tab="${tab}">${icon(ic)}<span>${esc(t(`quick.${k}`))}</span>${icon('go', 'go')}</button></li>`).join('')}</ul>`;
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
      </dl>`;
  }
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
  t = makeT(state.lang);
  document.documentElement.lang = state.lang;
  const scr = $('#screen');
  const key = `${state.view}/${state.tab}`;
  const keep = key === lastKey ? scr.scrollTop : 0;
  const inApp = state.view === 'today';
  scr.innerHTML = state.view === 'gate' ? gate()
    : state.view === 'before' ? homeBefore()
      : state.tab === 'home' ? homeToday() : soon(state.tab);
  scr.scrollTop = keep;
  lastKey = key;
  state.just = null;

  $('#tabbar').hidden = !inApp;
  $('#tabbar').innerHTML = inApp ? tabbar() : '';
  const fab = $('#fab');
  fab.hidden = !(inApp && state.tab === 'home');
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
];
function renderDemo() {
  const current = state.view === 'today' ? state.part : state.view;
  $('#demo-view').innerHTML = DEMO_VIEWS.map((v) => `<button type="button" data-demo="${v.id}" aria-pressed="${current === v.id}">${v.label}</button>`).join('');
  $('#demo-lang').innerHTML = LANGS.map((l) => `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${esc(l.label)}</button>`).join('');
}

// ---------- actions ----------
function act(el) {
  const a = el.dataset.act;
  if (a === 'tab') { state.tab = el.dataset.tab; state.sheet = null; state.focusEditing = false; state.winEditing = false; }
  else if (a === 'sheet') state.sheet = el.dataset.sheet;
  else if (a === 'close') state.sheet = null;
  else if (a === 'lang') state.lang = el.dataset.lang;
  else if (a === 'cycle-lang') state.lang = LANGS[(LANGS.findIndex((l) => l.code === state.lang) + 1) % LANGS.length].code;
  else if (a === 'pri' || a === 'habit') {
    const list = a === 'pri' ? state.data.priorities : state.data.habits;
    const item = list.find((x) => x.id === el.dataset.id);
    item.done = !item.done;
    if (item.done) state.just = item.id;
  } else if (a === 'focus-edit') state.focusEditing = true;
  else if (a === 'win-add') state.winEditing = true;
  else if (a === 'photo') { $('#photo-input').click(); return; }
  else if (a === 'setup') { state.setup[el.dataset.id] = true; toast(t('toast.preview')); }
  else if (a === 'gate') { state.gate.step = el.dataset.step; state.gate.err = ''; if (el.dataset.step === 'login') Object.assign(state.gate, { phone: '', name: '', city: '', why: '' }); }
  render();
}

document.addEventListener('click', (e) => {
  const demo = e.target.closest('[data-demo]');
  if (demo) {
    Object.assign(state, DEMO_VIEWS.find((v) => v.id === demo.dataset.demo).set, { tab: 'home', sheet: null, focusEditing: false, winEditing: false });
    render();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (el) { act(el); return; }
  if (e.target.id === 'sheet') { state.sheet = null; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (state.sheet || state.focusEditing || state.winEditing)) { state.sheet = null; state.focusEditing = false; state.winEditing = false; render(); }
});
document.addEventListener('input', (e) => {
  const f = e.target.dataset.field;
  if (!f) return;
  if (f === 'phone') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  state.gate[f] = e.target.value;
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
    if (text) { state.wins.unshift(text); toast(t('toast.preview')); }
    state.winEditing = false;
  }
  render();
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

// Keep the preview's place if the page is republished while someone has it open.
const snap = () => ({ lang: state.lang, view: state.view, part: state.part, tab: state.tab, gate: state.gate, setup: state.setup, focus: state.focus, wins: state.wins });
const boot = (saved) => {
  if (saved && typeof saved === 'object') for (const k of Object.keys(snap())) if (saved[k] !== undefined) state[k] = saved[k];
  render();
};
const hot = window.claude?.hot;
hot?.snapshot?.(snap);
if (hot?.ready) { render(); hot.ready(boot); } else boot(hot?.data);

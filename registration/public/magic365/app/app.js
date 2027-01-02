// MAGIC 365 app shell and home screen (Phase 1: Foundation and Home).
// Plain modules, no framework, same as the rest of this service.
// Screens are template functions over one state object; clicks are handled by data-act.
import { LANGS, makeT } from './i18n.js?v=e64e3b7a';
import { event, sample, DATA_V } from './data.js?v=e64e3b7a';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const IST = 'Asia/Kolkata';
// The test build (a hidden web address for testers) marks itself with a meta tag. There the review
// panel is tucked away and what a tester adds is kept on their own phone, nowhere else.
const MODE = document.querySelector('meta[name="m365-mode"]')?.content || '';
const TEST = MODE === 'test';
// Live: the real app for people checked in at the session. No sample data and no preview controls. Until the server side
// is built, everything a person adds is kept on their own phone, and the parts that need the server (Feed, messages to
// Jitu bhaiya, sharing) are left out.
const LIVE = MODE === 'live';
const KEEP = TEST || LIVE;
// Who is using the app: the check-in page leaves the person's name (and phone) for us under this key.
const liveUser = () => { try { const q = new URLSearchParams(location.search).get('name'); const u = JSON.parse(localStorage.getItem('m365-user') || 'null') || {}; if (q) { u.name = q; localStorage.setItem('m365-user', JSON.stringify(u)); } return u; } catch { return {}; } };
function liveBlank() { // a clean start: the same shape as the sample, with nothing in it
  const d = sample(); const u = liveUser();
  Object.assign(d, { pointers: [], habits: [], goals: [], tasks: [], gratitude: {}, cards: [], cardsOpen: [], streak: 0, vision: [], reviews: {}, reflections: {}, feed: [], feedSeen: [], feedLikes: [], feedDigest: [], feedPending: [], feedLikesPending: [], privacySeen: true, nudge: { on: false, sound: true, time: '07:00' } });
  d.conversations = (d.conversations || []).map((c) => ({ ...c, messages: [], msgs: [], unread: 0 }));
  d.user = { ...d.user, name: String(u.name || '').trim().slice(0, 40), phone: String(u.phone || '') };
  return d;
}
const TEST_KEY = LIVE ? 'm365-live' : 'm365-test';
if (KEEP) document.documentElement.classList.add('is-test');
if (LIVE) document.documentElement.classList.add('is-live');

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
  addDue: '', // the day chosen for the next quick task: '' is anytime, or an ISO date
  addTime: '', // its time, 'HH:MM', when a day is chosen
  vision: false, vbMode: '', vbQ: '', vbTone: 'gold', vbId: null, vbImage: '', vbFmt: 'board', // vision board screen and its sheets
  videoId: null, // the announcement whose video is open
  web: false, // preview: the full-width layout for a computer browser
  year: false, // the year screen: twelve month cards
  month: null, // 'YYYY-MM' open as a monthly review
  yearDemo: false, // preview only: fill later months with sample numbers
  reviewMonth: null, // the month open under "Earlier weeks", 'YYYY-MM'
  reviewWeek: null, // Monday of an earlier week open in the reflection, or null for this week
  addGoal: '', // the goal the next quick task belongs to, if any
  addText: '', // what is typed in the quick task box, kept while the day is changed
  review: false, // the weekly reflection is open on Home
  goalId: null, // the goal open in the Goals tab
  goalFilter: 'all',
  goalForm: null, // { id?, title, area, why, date, err } while the goal sheet is open
  adding: null, // 'ms' | 'up': which inline add box is open on a goal
  habId: null, // the habit open in the Habits tab
  habDay: null, // the day being logged (ISO); null means today
  habForm: null, // { id?, name, area, type, days, times, remind, err } while the habit sheet is open
  taskForm: null, // { id?, title, due, pri, repeat, err } while the task sheet is open
  focusTask: false, // put the cursor in the quick task box after the next render
  convId: null, // the chat open in Connect: jitu | community
  msgForm: null, // { to, text, files, err } while the share-a-win sheet is open
  draft: { text: '', files: [], err: '' }, // what is being written in the open conversation
  toBottom: false, // scroll the conversation to its newest message after the next render
  focusReply: false,
  sheet: null, // quick | profile | pass | goal-form | habit-form | task-form | msg-form
  loading: false, // true while a screen waits for its content: shows the skeleton
  just: null, // id of the row ticked a moment ago, for the tick animation
  data: LIVE ? liveBlank() : sample(),
};
let t = makeT(state.lang);

// ---------- icons ----------
const PATHS = {
  home: 'M3 11 12 3l9 8v10h-6v-6H9v6H3z',
  goals: 'M3 20 10 8l4 6 2-3 5 9z M10 8V3l4 2-4 2',
  habits: 'M4 12a8 8 0 0 1 13.7-5.7L20 8.5 M20 4v4.5h-4.5 M20 12a8 8 0 0 1-13.7 5.7L4 15.5 M4 20v-4.5h4.5',
  day: 'M4 4h16v16H4z M8 12l3 3 5-6',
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
  music: 'M9 18V6l10-2v12 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M19 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  refresh: 'M20 11a8 8 0 1 0-2.3 5.7 M20 4v7h-7',
  eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.5 15.5 21 21',
  clip: 'M21.4 11 12.2 20.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5',
  send: 'M3 11.5 21 3l-6.5 18-3.2-7.3z M11.3 13.7 21 3',
  image: 'M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M15 9h.01',
  people: 'M3 20v-3l4-3h4l4 3v3z M9 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M16 5a3 3 0 0 1 0 6 M17 14l4 3v3h-3',
  heart: 'M12 20 4 12a4.6 4.6 0 0 1 8-4.4A4.6 4.6 0 0 1 20 12z',
  share: 'M12 15V3 M7 8l5-5 5 5 M5 12v8h14v-8',
  cal: 'M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4',
  flag: 'M6 21V4 M6 4h11l-2.5 4.5L17 13H6',
  spark: 'M12 3l2.2 6.3L20 12l-5.8 2.7L12 21l-2.2-6.3L4 12l5.8-2.7z',
  play: 'M8 5.5v13l11-6.5z',
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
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
  if (LIVE) return real;
  if (state.view !== 'today') return real;
  const p = istParts(real);
  const pad = (n) => String(n).padStart(2, '0');
  const base = real < new Date(event.yearStart)
    ? new Date('2027-01-16T00:00:00+05:30')
    : new Date(`${p.y}-${pad(p.m)}-${pad(p.d)}T00:00:00+05:30`);
  return new Date(base.getTime() + (state.part === 'am' ? 7.5 : 20.5) * 3600e3);
}

// ---------- shared pieces ----------
const userName = () => (LIVE ? state.data.user.name || liveUser().name || 'Friend' : t(state.data.user.nameKey));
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
      ${state.view === 'today' ? `<button type="button" class="top__btn" data-act="notifs-open" aria-label="${esc(t('nt.title'))}">${icon('bell')}${notifs().some((n) => !notifSeen().includes(n.id)) ? '<span class="top__dot"></span>' : ''}</button>` : ''}
    </div>`;
}
const secHead = (title, meta = '') => `<div class="sec__head"><h2 class="sec__title">${esc(title)}</h2>${meta ? `<span class="sec__meta">${esc(meta)}</span>` : ''}</div>`;
// A video the team attached to an announcement (a YouTube link). Opens in a small player over the screen.
const ytId = (url) => (String(url || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1] || '';
const videoCard = (m) => (m.video ? `<button type="button" class="vid" data-act="video-open" data-mid="${m.id}" aria-label="${esc(t('vid.play'))}: ${esc(tx(m.title))}"><span class="vid__play">${icon('play')}</span><span class="vid__label">${esc(t('vid.label'))}</span><span class="vid__len">${esc(m.video.length || '')}</span></button>` : '');
function noteCard() { // the newest announcement; before the session, the welcome
  if (LIVE) return ''; // messages from Jitu bhaiya need the server; nothing is shown until then
  const all = [...announcements()].sort((a, b) => new Date(b.at) - new Date(a.at));
  const a = state.view === 'today' ? all[0] : all[all.length - 1];
  return `
    <section>
      ${secHead(t('note.title'))}
      <div class="card note">
        <span class="note__tag">${esc(t('note.sample'))}</span>
        ${a ? `<h3 class="note__title">${esc(tx(a.title))}</h3><p class="note__text">${esc(tx(a.body))}</p>` : `<p class="note__text">${esc(t('up.none'))}</p>`}
        ${state.view === 'today' && a?.video && !state.bare ? `<div class="jrows">
${''}
          ${a?.video && !state.bare ? `<button type="button" class="jrow" data-act="video-open" data-mid="${a.id}"><span class="jrow__ic jrow__ic--vid">${icon('play')}</span><span class="jrow__text"><b>${esc(t('vid.label'))}</b><small>${esc(a.video.length || t('vid.play'))}</small></span>${icon('go')}</button>` : ''}
        </div>` : ''}
        ${state.view === 'today' ? `<button type="button" class="btn btn--quiet btn--sm" data-act="chat" data-id="jitu">${icon('connect')}${esc(t('note.msg'))}</button>` : ''}
      </div>
    </section>`;
}

// Today's focus: one line, edited in place. Home and My Day's plan share it.

// Gratitude journal: a line or two a day, private, written on Home.
function gratitudeCard(today) {
  const list = (state.data.gratitude[today] ||= []);
  return `
    <section>
      ${secHead(t('gr.title'), list.length ? String(list.length) : '')}
      <div class="card gr">
        ${list.length ? `<ul class="gr__list">${list.map((g, i) => `<li><p>${esc(tx(g))}</p><button type="button" data-act="gr-del" data-i="${i}" aria-label="${esc(t('gr.remove'))}">${icon('x')}</button></li>`).join('')}</ul>` : ''}
        <form class="gr__form" data-form="gratitude"><input id="gr-input" maxlength="140" placeholder="${esc(t('gr.ph'))}" aria-label="${esc(t('gr.ph'))}" autocomplete="off" /><button type="submit" aria-label="${esc(t('gr.add'))}">${icon('plus')}</button></form>
        <p class="private gr__private">${icon('lock')}<span>${esc(t('gr.private'))}</span></p>
      </div>
    </section>`;
}

const SYM = { // small line drawings for the card of the day
  lotus: 'M24 11c-5 6-5 15 0 21 5-6 5-15 0-21z M24 32c-8 0-13-5-14-13 5 0 8 2 10 5 M24 32c8 0 13-5 14-13-5 0-8 2-10 5 M24 32c-8 3-15 1-19-5 3-1 5-1 7 0 M24 32c8 3 15 1 19-5-3-1-5-1-7 0 M15 39h18',
  sun: 'M24 16a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M24 5v5 M24 38v5 M5 24h5 M38 24h5 M10.6 10.6l3.5 3.5 M33.9 33.9l3.5 3.5 M10.6 37.4l3.5-3.5 M33.9 14.1l3.5-3.5',
  moon: 'M30 7a17 17 0 1 0 11 25A14 14 0 0 1 30 7z M11 9v5 M8.5 11.5h5 M40 12v3 M38.5 13.5h3',
  diya: 'M24 6c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z M8 27h32c0 8-7 13-16 13S8 35 8 27z M24 23v4',
  mountain: 'M4 39l13-21 6 9 5-8 16 20z M17 18l-3 9 4-2 3 4 M37 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  star: 'M24 4l3.6 16.4L44 24l-16.4 3.6L24 44l-3.6-16.4L4 24l16.4-3.6z M38 8v4 M36 10h4 M10 36v4 M8 38h4',
  feather: 'M38 7C24 9 13 19 10 38 M38 7c1 11-5 22-19 26 M10 38l-3 4 M17 24h13 M13.5 30.5h11',
  heart: 'M24 40S7 30 7 18a8.5 8.5 0 0 1 17-3 8.5 8.5 0 0 1 17 3c0 12-17 22-17 22z M24 15v0',
};
const DC_STYLES = 6;
const symSvg = (k) => `<svg class="dc__sym" viewBox="0 0 48 48" aria-hidden="true"><path d="${SYM[k] || SYM.star}"/></svg>`;
const DC_STAR = '<svg class="dcback__star" viewBox="-100 -100 200 200" aria-hidden="true"><path d="M0 -92 C10 -26 26 -10 92 0 C26 10 10 26 0 92 C-10 26 -26 10 -92 0 C-26 -10 -10 -26 0 -92 Z"/></svg>';
const dcSize = (text) => (text.length < 36 ? 'xl' : text.length < 70 ? 'l' : text.length < 120 ? 'm' : 's');
const dayCard = () => (state.bare ? [] : state.data.cards || []).filter((c) => isoDay(c.at) === todayISO()).at(-1); // only a card sent today; on a day with none, nothing about it is shown
const cardOpen = (c) => (state.data.cardsOpen ||= []).includes(c.id);
// The face: a small symbol, the message set in that card's own style, and who it is from.
const cardFace = (c) => { const text = tx(c.text); return `<span class="dc dc--s${c.style % DC_STYLES} dc--${dcSize(text)}">${symSvg(c.symbol)}<span class="dc__text">${esc(text)}</span><span class="dc__by"><i></i>${esc(t('cn.jitu'))}<i></i></span></span>`; };
function cardSection() { // face down until the person taps it, like drawing a card
  const c = dayCard(); if (!c) return '';
  const open = cardOpen(c);
  return `<div class="dcsec">
    <button type="button" class="dcflip ${open ? 'is-open' : ''}" data-act="card-flip" aria-label="${esc(t('dc.aria'))}">
      <span class="dcflip__in"><span class="dcface dcback"><span class="dcback__in">${DC_STAR}<b>MAGIC 365</b><small>${esc(t('dc.back'))}</small></span></span><span class="dcface dcfront">${cardFace(c)}</span></span>
    </button>
    <p class="hint hint--sm dc__hint">${esc(t(open ? 'dc.opened' : 'dc.tap'))}${c.sample ? ` · ${esc(t('dc.sample'))}` : ''}</p></div>`;
}
// A soft chime made in the browser, so there is no sound file to load.
let audio;
function chime(kind = 'nudge') {
  if (nudgeSet().sound === false || navigator.userActivation?.hasBeenActive === false) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
    const notes = kind === 'card' ? [659.25, 987.77, 1318.5, 1975.5] : [783.99, 1046.5, 1568];
    notes.forEach((f, i) => { const o = audio.createOscillator(); const g = audio.createGain(); const t0 = audio.currentTime + 0.03 + i * (kind === 'card' ? 0.09 : 0.17);
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
      o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + 1.2); });
  } catch { /* no sound on this device */ }
}
// Music for Visualise: a different mood for each kind of goal, made in the browser (no sound file, nothing to license).
// A real recorded track can replace a mood later by giving it a `src`.
const MOODS = {
  dream: { root: 261.63, pad: [0, 7, 16, 23], scale: [12, 16, 19, 23, 26, 28], step: 1.7, wave: 'sine', len: 3.2, vol: 0.11 }, // soft and dreamy
  rise: { root: 293.66, pad: [-12, 0, 7, 16], scale: [0, 4, 7, 12, 16, 19, 24], step: 0.5, wave: 'triangle', len: 1.1, vol: 0.085, climb: true }, // rising, confident
  energy: { root: 220, pad: [-12, 0, 7], scale: [12, 14, 16, 19, 21, 24, 26, 28], step: 0.3, wave: 'triangle', len: 0.55, vol: 0.075, pulse: true }, // fresh, energetic
  peace: { root: 207.65, pad: [0, 12], scale: [7, 12, 12, 0], step: 1.15, wave: 'sawtooth', len: 3.6, vol: 0.11, drone: true, bells: [24, 26, 28, 31, 33] }, // deep, tanpura-like
  calm: { root: 261.63, pad: [0, 7, 14, 18], scale: [12, 14, 18, 19, 23], step: 2.4, wave: 'sine', len: 4, vol: 0.1 }, // calm and steady
};
const MOOD_KEYS = Object.keys(MOODS);
const AREA_MOOD = { personal: 'dream', career: 'rise', health: 'energy', social: 'peace' };
const goalMood = (g) => (g && MOODS[g.music] ? g.music : AREA_MOOD[g?.area] || 'calm');
const musicOn = () => state.data.vizMusic !== false;
const hz = (root, semi) => root * 2 ** (semi / 12);
let music = null; // { mood, out, nodes, timer }
// Tablets and phones treat sound made in the browser as a "ringer" sound, which mute and some browsers silence, while
// media (like a video) plays. So the music goes out through a real audio element, the same road a video's sound takes.
let bus; let speaker;
function soundAwake(on) { try { if (navigator.audioSession) navigator.audioSession.type = on ? 'playback' : 'auto'; } catch { /* not supported */ } }
function musicBus() {
  if (bus) return bus; bus = audio.createGain();
  try {
    const dest = audio.createMediaStreamDestination(); speaker = new Audio(); speaker.srcObject = dest.stream; speaker.setAttribute('playsinline', ''); bus.connect(dest); bus.viaElement = true;
  } catch { speaker = null; bus.connect(audio.destination); }
  return bus;
}
function busPlay() { // must run inside the tap
  if (!speaker || !bus.viaElement) return;
  const direct = () => { if (!bus.viaElement) return; bus.viaElement = false; try { bus.disconnect(); } catch { /* */ } bus.connect(audio.destination); };
  try { const p = speaker.play(); if (p?.catch) p.catch(direct); } catch { direct(); }
}
function musicStop() {
  if (!music) return; const m = music; music = null; soundAwake(false);
  if (m.el) { m.el.pause(); return; }
  clearInterval(m.timer);
  try { m.out.gain.cancelScheduledValues(audio.currentTime); m.out.gain.setTargetAtTime(0.0001, audio.currentTime, 0.25); } catch { /* already gone */ }
  setTimeout(() => { m.nodes.forEach((n) => { try { n.stop(); } catch { /* not started */ } }); try { m.out.disconnect(); } catch { /* */ } if (music) soundAwake(true); }, 1400);
}
// Each mood is a recorded file played by a plain audio element, the most dependable way to make sound on a phone or tablet.
// If the file cannot play, the same mood is made live in the browser instead.
const tracks = {};
// Tracks made with AI music (ElevenLabs Music through Higgsfield), instrumental, 90 seconds each, looped.
const MOOD_FILE = { dream: 'ai-dream', rise: 'ai-rise', energy: 'ai-energy', peace: 'ai-peace', calm: 'ai-calm-inspire' };
function musicPlay(mood) {
  if (music?.mood === mood) { if (music.el) music.el.play().catch(() => {}); else { if (audio?.state === 'suspended') audio.resume(); busPlay(); } return; }
  musicStop();
  try {
    const file = MOOD_FILE[mood] || mood; const el = tracks[file] ||= Object.assign(new Audio(`./music/${file}.mp3`), { loop: true, preload: 'auto' });
    soundAwake(true); el.currentTime = 0; music = { mood, el }; el.play().catch(() => { if (music?.el === el) { music = null; synthPlay(mood); } });
  } catch { music = null; synthPlay(mood); }
}
function synthPlay(mood) {
  if (navigator.userActivation?.hasBeenActive === false) return;
  try {
    soundAwake(true); audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
    const d = MOODS[mood]; const t0 = audio.currentTime; const nodes = [];
    const out = audio.createGain(); out.gain.setValueAtTime(0.0001, t0); out.gain.setTargetAtTime(3, t0, 0.5); const lim = audio.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 8; out.connect(lim).connect(musicBus()); busPlay(); // loud enough for a phone speaker, without harshness
    const echo = audio.createDelay(1.5); echo.delayTime.value = d.step < 0.6 ? d.step * 1.5 : 0.42; const back = audio.createGain(); back.gain.value = 0.32; echo.connect(back).connect(echo); echo.connect(out);
    const warm = audio.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = d.drone ? 900 : 1500; warm.connect(out);
    d.pad.forEach((semi, i) => [-4, 4].forEach((cents) => { // the held chord under everything
      const o = audio.createOscillator(); const g = audio.createGain(); o.type = d.drone ? 'sawtooth' : 'sine'; o.frequency.value = hz(d.root, semi); o.detune.value = cents;
      g.gain.value = (d.drone ? 0.03 : 0.03) / (1 + i * 0.25);
      const lfo = audio.createOscillator(); const lg = audio.createGain(); lfo.frequency.value = 0.07 + i * 0.03; lg.gain.value = g.gain.value * 0.5; lfo.connect(lg).connect(g.gain);
      o.connect(g).connect(warm); o.start(t0); lfo.start(t0); nodes.push(o, lfo);
    }));
    let n = 0;
    const note = (semi, when, vol = d.vol, len = d.len, wave = d.wave) => {
      const o = audio.createOscillator(); const g = audio.createGain(); o.type = wave; o.frequency.value = hz(d.root, semi);
      g.gain.setValueAtTime(0.0001, when); g.gain.exponentialRampToValueAtTime(vol, when + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, when + len);
      o.connect(g); g.connect(warm); g.connect(echo); o.start(when); o.stop(when + len + 0.05);
    };
    const tick = () => {
      if (audio.state !== 'running') return; const when = audio.currentTime + 0.05; const sc = d.scale;
      if (d.drone) { note(sc[n % sc.length], when); if (n % 7 === 5) note(d.bells[Math.floor(Math.random() * d.bells.length)], when + 0.4, 0.05, 4, 'sine'); }
      else if (d.climb) { const bar = Math.floor(n / 8) % 4; const up = [0, 1, 2, 3, 4, 3, 2, 1][n % 8]; note(sc[Math.min(sc.length - 1, up + (bar === 3 ? 2 : bar % 2))], when); if (n % 8 === 0) note(-12 + [0, 5, 7, 0][bar], when, 0.1, 2.4, 'sine'); }
      else if (d.pulse) { const pat = [0, 2, 4, 2, 5, 4, 2, 7]; if (n % 16 !== 15) note(sc[pat[n % 8] % sc.length], when, n % 4 === 0 ? d.vol * 1.25 : d.vol); if (n % 4 === 0) note(n % 16 === 8 ? -7 : -12, when, 0.12, 0.5, 'sine'); }
      else if (Math.random() < 0.8) note(sc[Math.floor(Math.random() * sc.length)], when);
      n += 1;
    };
    music = { mood, out, nodes, timer: setInterval(tick, d.step * 1000) }; tick();
  } catch { music = null; /* no sound on this device */ }
}
// Phones only let sound start from a touch. The first touch anywhere wakes the sound, so music and chimes can follow.
function soundUnlock() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume();
    const s = audio.createBufferSource(); s.buffer = audio.createBuffer(1, 1, 22050); s.connect(audio.destination); s.start(0);
  } catch { /* no sound on this device */ }
}
['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, soundUnlock, { capture: true, passive: true }));
// Says honestly whether sound is coming out, so a silent phone is not a mystery.
const soundState = () => (music?.el ? (music.el.paused ? 'blocked' : 'playing') : !audio ? 'none' : audio.state === 'running' ? (music ? 'playing' : 'ready') : 'blocked');
function soundNote() { const el = $('#snd-note'); if (!el) return; const k = soundState(); el.textContent = t(`viz.snd.${k}`); el.dataset.k = k; }
setInterval(soundNote, 700);
// Keeps the music in step with the screen: plays the open goal's mood while Visualise is open, silent everywhere else.
function musicSync(vizOn) { if (vizOn && musicOn() && vizGoal()) musicPlay(goalMood(vizGoal())); else musicStop(); }
// Daily nudge: one in the morning to start the day (a different part of the app each weekday), one in the evening to close it.
const NUDGE_WEEK = ['goals', 'todo', 'habits', 'vision', 'todo', 'gratitude', 'review']; // Monday first
const NUDGE_GO = { goals: 'tab:goals', todo: 'tab:day', habits: 'tab:habits', vision: 'vision', gratitude: 'home', review: 'review', pm: 'tab:habits' };
const NUDGE_TIMES = ['06:00', '07:00', '08:00'];
const nudgeSet = () => (state.data.nudge ||= { on: true, sound: true, time: '07:00' });
function dayNudge() {
  const today = todayISO(); const evening = istParts(now()).h >= 17; const k = evening ? 'pm' : NUDGE_WEEK[wdOf(today)];
  return { id: `nudge-${today}-${evening ? 'pm' : 'am'}`, k, title: t(`ng.${k}.t`), text: t(`ng.${k}.b`), go: NUDGE_GO[k], when: clock(`${today}T${evening ? '20:30' : nudgeSet().time}:00+05:30`) };
}
function pushBanner(title, text, go) { // how an alert will look when it arrives on the phone
  const el = $('#nudge');
  el.innerHTML = `<button type="button" class="nudge__in" data-act="notif-go" data-go="${go}"><span class="nudge__app">${DC_STAR}</span><span class="nudge__main"><span class="nudge__top"><b>MAGIC 365</b><time>${esc(t('ng.now'))}</time></span><b class="nudge__title">${esc(title)}</b><span class="nudge__text">${esc(text)}</span></span></button>`;
  void el.offsetWidth; el.classList.add('is-on'); chime();
  clearTimeout(showNudge.timer); showNudge.timer = setTimeout(hideNudge, 7000);
}
const hideNudge = () => $('#nudge').classList.remove('is-on');
function showNudge() { // drops in from the top like a phone notification, with the chime
  const n = dayNudge(); const el = $('#nudge');
  el.innerHTML = `<button type="button" class="nudge__in" data-act="notif-go" data-go="${n.go}"><span class="nudge__app">${DC_STAR}</span><span class="nudge__main"><span class="nudge__top"><b>MAGIC 365</b><time>${esc(t('ng.now'))}</time></span><b class="nudge__title">${esc(n.title)}</b><span class="nudge__text">${esc(n.text)}</span><span class="nudge__streak">${icon('spark')}${esc(t('ng.streak', { n: state.data.streak || 1 }))}</span></span></button>`;
  void el.offsetWidth; el.classList.add('is-on'); chime();
  clearTimeout(showNudge.timer); showNudge.timer = setTimeout(hideNudge, 7000);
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

  const months = Array.from({ length: 12 }, (_, i) => (
    i < p.m - 1 ? '<span class="is-past"></span>' : i === p.m - 1 ? `<span class="is-now" style="--f:${monthFill}%"></span>` : '<span></span>'
  )).join('');

  // Home's priorities are the to-do items marked high priority that are due by today.
  const pris = data.tasks.filter((x) => x.pri === 'high' && (x.due ? (x.done ? x.due === todayISO() : x.due <= todayISO()) : (!x.done || x.doneAt === todayISO())));
  const priDone = pris.filter((x) => x.done).length;
  const priorities = pris.map((x) => `
    <li><button type="button" class="row" data-act="task-toggle" data-id="${x.id}" aria-pressed="${x.done}">
      <span class="tick ${state.just === x.id ? 'just' : ''}">${icon('check')}</span><span class="row__text">${esc(tx(x.title))}</span>
    </button></li>`).join('');

  const today = todayISO();
  const planned = liveHabits().filter((h) => plannedOn(h, today));
  const habDone = planned.filter((h) => h.logs[today] === 'done').length;
  const habits = planned.map((h) => `
      <li><button type="button" class="row row--habit" data-act="habit" data-id="${h.id}" aria-pressed="${h.logs[today] === 'done'}">
        ${tickBox(h, today)}
        <span class="row__text">${esc(gt(h, 'name'))}<span class="row__sub">${esc(weekLine(h, today))}</span></span>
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
  const win = `<section>${secHead(t(evening ? 'win.pm.title' : 'win.title'))}<div class="card win">${spark()}<div class="win__col">${wins.length ? wins.map((w) => `<p>${esc(w)}</p>`).join('') : `<p>${esc(t('win.pm.text'))}</p>`}<div class="win__btns">${winForm}${wins.length && !state.winEditing && !LIVE ? `<button type="button" class="btn btn--quiet btn--sm" data-act="share-win" data-text="${esc(wins[wins.length - 1])}">${icon('share')}${esc(t('share.short'))}</button>` : ''}</div></div></div></section>`;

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
      ${dayCard() ? `<button type="button" class="focus focus--card" data-act="card-open"><span class="focus__sym">${icon('spark')}</span><span class="focus__col"><span class="eyebrow">${esc(t('dc.today'))}</span><span class="focus__text">${esc(cardOpen(dayCard()) ? tx(dayCard().text) : t('dc.row'))}</span></span>${cardOpen(dayCard()) ? '' : '<i class="jrow__dot"></i>'}${icon('go')}</button>` : ''}
    </header>
    <div class="body">
      <section>
        ${secHead(t('pri.title'), pris.length ? t('count', { d: priDone, n: pris.length }) : '')}
        <div class="card">${pris.length ? `<ul class="rows">${priorities}</ul>` : `<p class="empty">${esc(t('pri.none'))}</p>`}
          ${pris.length && priDone === pris.length ? `<p class="cheer">${spark()}${esc(t('pri.all'))}</p>` : ''}
          <button type="button" class="addline" data-act="quick" data-k="task" data-tab="day">${icon('plus')}${esc(t('todo.add'))}</button>
        </div>
      </section>
      <section>
        ${secHead(t('hab.title'), t('count', { d: habDone, n: planned.length }))}
        <div class="card"><ul class="rows">${habits}</ul></div>
      </section>
      ${visionCard()}
      <section>
        ${secHead(t('map.title'), t('map.sub', { n: active.length, m: active.filter((g) => g.moved).length }))}
        <div class="goals">${goals}
          <button type="button" class="card goal goal--all" data-act="tab" data-tab="goals">${icon('go')}<span>${esc(t('map.all'))}</span></button>
        </div>
      </section>
      ${win}
      ${gratitudeCard(today)}
      ${noteCard()}
      <section>
        <button type="button" class="card review" data-act="review-open">
          <span class="review__col"><span class="eyebrow">${esc(t('rev.eyebrow'))}</span><b>${esc(t('rev.title'))}</b><span>${esc(t('rev.text'))}</span></span>${icon('go')}
        </button>
        <button type="button" class="card review review--year" data-act="year-open">
          <span class="review__col"><span class="eyebrow">${esc(t('yr.eyebrow'))}</span><b>${esc(t('yr.card'))}</b><span>${esc(t('yr.card.text'))}</span></span>${icon('go')}
        </button>
      </section>
    </div>`;
}

// ---------- goals: the Life Map ----------
const AREAS = ['personal', 'career', 'health', 'social'];
// The person's own categories sit after the four fixed ones: { id, name }.
const ownAreas = () => (state.data.customAreas ||= []);
const allAreas = () => [...AREAS, ...ownAreas().map((c) => c.id)];
const areaName = (a) => (AREAS.includes(a) ? (state.data.areaNames || {})[a] || t(`area.${a}`) : // a built-in category keeps the person's own name for it, if they gave one
  ownAreas().find((c) => c.id === a)?.name || t('area.personal'));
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
      <span class="goal__area ${g.moved ? 'moved' : ''}">${esc(areaName(g.area))}</span>
      <span class="goal__title">${esc(gt(g, 'title'))}</span>
      ${bar(g)}
      <span class="goal__foot"><span>${esc(nextLine(g))}</span>${g.milestones.length ? `<b>${pct(g)}%</b>` : ''}</span>
    </button>`;
}

function goalsList() {
  const active = activeGoals();
  const archived = state.data.goals.filter((g) => g.archived);
  const used = allAreas().filter((a) => !AREAS.includes(a) || active.some((g) => g.area === a));
  if (state.goalFilter !== 'all' && !used.includes(state.goalFilter)) state.goalFilter = 'all';
  const shown = state.goalFilter === 'all' ? active : active.filter((g) => g.area === state.goalFilter);
  const slots = Array.from({ length: MAX_GOALS }, (_, i) => `<span class="${i < active.length ? 'on' : ''}"></span>`).join('');
  const chip = (id, label) => `<button type="button" data-act="goal-filter" data-area="${id}" aria-pressed="${state.goalFilter === id}">${esc(label)}</button>`;
  const cards = shown.map((g) => `
    <li><button type="button" class="card gcard" data-act="goal-open" data-id="${g.id}">
      <span class="gcard__n">${String(active.indexOf(g) + 1).padStart(2, '0')}</span>
      <span class="gcard__col">
        <span class="gcard__top">
          <span class="goal__area ${g.moved ? 'moved' : ''}">${esc(areaName(g.area))}</span>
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
      <div class="chips">${chip('all', t('goals.all'))}${used.map((a) => chip(a, areaName(a))).join('')}<button type="button" class="chips__add" data-act="area-add" aria-label="${esc(t('area.add'))}">${icon('plus')}</button><button type="button" class="chips__add chips__edit" data-act="area-names" aria-label="${esc(t('area.rename'))}">${icon('pencil')}</button></div>
      ${active.length ? `<button type="button" class="vizbtn" data-act="viz-open">${icon('eye')}<span><b>${esc(t('viz.open'))}</b><small>${esc(t('viz.open.sub'))}</small></span>${icon('go')}</button>` : ''}
      <section><ul class="glist">${cards}</ul></section>
      ${add}
      ${arch}
    </div>`;
}

// ---------- visualise: one goal fills the screen at a time ----------
const goalPic = (g) => g.src || (g.pic ? `./vb/${g.pic}.jpg` : '');
const vizGoal = () => { const a = activeGoals(); return a[Math.max(0, Math.min(a.length - 1, state.viz || 0))]; };
function vizView() {
  const all = activeGoals(); const g = vizGoal(); const i = all.indexOf(g); const pic = goalPic(g); const why = gt(g, 'why'); const n = nextMs(g);
  return `<div class="viz ${pic ? 'has-pic' : ''}" data-area="${g.area}">
    ${pic ? `<img class="viz__img" src="${esc(pic)}" alt="" />` : ''}<span class="viz__shade"></span>
    <div class="viz__top"><button type="button" class="viz__x" data-act="viz-close" aria-label="${esc(t('close'))}">${icon('x')}</button><span class="viz__dots">${all.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span><button type="button" class="viz__x viz__music ${musicOn() ? 'is-on' : ''}" data-act="sheet" data-sheet="viz-music" aria-label="${esc(t('viz.music'))}">${icon('music')}</button><button type="button" class="viz__picbtn" data-act="viz-pic">${icon('image')}${esc(t(pic ? 'viz.pic.change' : 'viz.pic'))}</button></div>
    ${pic ? '' : `<button type="button" class="viz__empty" data-act="viz-pic">${icon('image')}<span>${esc(t('viz.nopic'))}</span></button>`}
    <div class="viz__main">
      <span class="sticker">${esc(areaName(g.area))}</span>
      <h1 class="viz__title display">${esc(gt(g, 'title'))}</h1>
      ${musicOn() ? `<button type="button" class="viz__now" data-act="sheet" data-sheet="viz-music"><span class="viz__eq"><i></i><i></i><i></i></span>${esc(t(`viz.mood.${goalMood(g)}`))}</button>` : ''}
      ${why ? `<p class="viz__why">${esc(why)}</p>` : ''}
      ${g.milestones.length ? `<div class="viz__prog">${bar(g, 'bar--hero')}<b>${pct(g)}%</b></div>` : ''}
      ${n ? `<p class="viz__next">${esc(t('map.next'))}: <b>${esc(gt(n, 'text'))}</b>${n.due ? ` · ${esc(msWhen(n))}` : ''}</p>` : ''}
      <div class="viz__btns"><button type="button" class="viz__arrow" data-act="viz-step" data-d="-1" ${i ? '' : 'disabled'} aria-label="${esc(t('viz.prev'))}">${icon('back')}</button><button type="button" class="btn" data-act="viz-minute">${icon('eye')}${esc(t('viz.minute'))}</button><button type="button" class="viz__arrow" data-act="viz-step" data-d="1" ${i < all.length - 1 ? '' : 'disabled'} aria-label="${esc(t('viz.nextgoal'))}">${icon('chev')}</button></div>
      <p class="viz__count">${esc(t('viz.of', { i: i + 1, n: all.length }))}</p>
    </div>
    <div class="viz__calm" id="viz-calm" hidden><span class="viz__ring"></span><p class="viz__see">${esc(t('viz.see'))}</p><p class="viz__left" id="viz-left">60</p><button type="button" class="btn btn--quiet btn--sm" data-act="viz-stop">${esc(t('viz.stop'))}</button></div>
  </div>`;
}
let vizTimer;
function vizStop(done = false) { // the quiet minute ends: by itself with the chime, or when the person stops it
  clearInterval(vizTimer); vizTimer = null; const c = $('#viz-calm'); if (c) c.hidden = true;
  if (done) { chime('card'); toast(t('viz.done')); }
}
function vizMinute() {
  const c = $('#viz-calm'); if (!c) return; let left = 60; c.hidden = false; $('#viz-left').textContent = left;
  clearInterval(vizTimer); vizTimer = setInterval(() => { left -= 1; const el = $('#viz-left'); if (!el) return vizStop(); el.textContent = left; if (left <= 0) vizStop(true); }, 1000);
}
async function vizPhoto(e) {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const g = vizGoal(); g.src = (await shrink(f, 900)).url; delete g.pic; state.sheet = null; render(); } catch { toast(t('toast.photoErr')); }
}
// A step can have a day, and a time on that day, so the goal has dates to work towards.
const msWhen = (m) => `${dayLabel(m.due, { day: 'numeric', month: 'short' })}${m.time ? `, ${clock(`${m.due}T${m.time}:00+05:30`)}` : ''}`;
const openMs = () => openGoal()?.milestones.find((m) => m.id === state.msId);
function goalDetail(g) {
  const left = dayStamp(istParts(dayOf(g.target))) - dayStamp(istParts(now()));
  const done = g.milestones.filter((m) => m.done).length;
  const ms = g.milestones.map((m) => `
    <li class="msli"><button type="button" class="row" data-act="ms" data-id="${m.id}" aria-pressed="${m.done}">
      <span class="tick ${state.just === m.id ? 'just' : ''}">${icon('check')}</span><span class="row__text">${esc(gt(m, 'text'))}</span>
    </button><button type="button" class="mswhen ${m.due ? 'is-set' : ''} ${m.due && !m.done && m.due < todayISO() ? 'is-late' : ''}" data-act="ms-when" data-id="${m.id}" aria-label="${esc(t('ms.when'))}">${icon('cal')}${m.due ? `<span>${esc(msWhen(m))}</span>` : ''}</button></li>`).join('');
  const addBox = (kind, label, ph) => (state.adding === kind
    ? `<form class="addform" data-form="${kind}"><input id="${kind}-input" maxlength="120" placeholder="${esc(ph)}" aria-label="${esc(label)}" /><button class="btn btn--green btn--sm" type="submit">${esc(t('focus.save'))}</button>${kind === 'ms' ? `<div class="addform__when"><span>${esc(t('ms.bywhen'))}</span><input id="ms-date" type="date" min="${todayISO()}" aria-label="${esc(t('ms.date'))}" /><input id="ms-time" type="time" aria-label="${esc(t('ms.time'))}" /></div>` : ''}</form>`
    : `<button type="button" class="addline" data-act="add-open" data-kind="${kind}">${icon('plus')}${esc(label)}</button>`);
  const ups = g.updates.map((u) => `<li><time>${esc(fmt(new Date(u.at), { day: 'numeric', month: 'short' }))}</time><p>${esc(gt(u, 'text'))}</p></li>`).join('');
  const why = gt(g, 'why');
  const gtasks = state.data.tasks.filter((x) => x.goalId === g.id).sort((a, b) => Number(a.done) - Number(b.done));
  return `
    <header class="hero">
      <button type="button" class="back" data-act="goal-back">${icon('back')}${esc(t('goals.title'))}</button>
      <div><span class="sticker">${esc(areaName(g.area))}</span></div>
      <h1 class="gd__title">${esc(gt(g, 'title'))}</h1>
      <div class="gd__prog">
        <p class="day__num day__num--md"><b>${pct(g)}</b><i>%</i></p>
        <p class="gd__side"><span>${esc(t('goal.target'))}: ${esc(fmt(dayOf(g.target), { day: 'numeric', month: 'short', year: 'numeric' }))}</span><b>${esc(left > 0 ? t('goal.daysLeft', { n: left }) : t('goal.due'))}</b></p>
      </div>
      ${bar(g, 'bar--hero')}
    </header>
    <div class="body">
      <button type="button" class="vizbtn" data-act="viz-open" data-id="${g.id}">${icon('eye')}<span><b>${esc(t('viz.open.one'))}</b><small>${esc(t('viz.open.sub'))}</small></span>${icon('go')}</button>
      ${why ? `<section>${secHead(t('goal.why'))}<p class="card why">${esc(why)}</p></section>` : ''}
      <section>
        ${secHead(t('goal.ms'), g.milestones.length ? t('count', { d: done, n: g.milestones.length }) : '')}
        <div class="card">
          ${g.milestones.length ? `<ul class="rows">${ms}</ul>` : `<p class="empty">${esc(t('goal.ms.empty'))}</p>`}
          ${addBox('ms', t('goal.ms.add'), t('goal.ms.ph'))}
        </div>
      </section>
      <section>
        ${secHead(t('goal.todos'), gtasks.length ? t('count', { d: gtasks.filter((x) => x.done).length, n: gtasks.length }) : '')}
        <div class="card">
          ${gtasks.length ? `<ul class="rows rows--clip">${gtasks.map((x) => taskRow(x, todayISO(), true)).join('')}</ul>` : `<p class="empty">${esc(t('goal.todos.empty'))}</p>`}
          <button type="button" class="addline" data-act="task-open" data-goal="${g.id}">${icon('plus')}${esc(t('goal.todos.add'))}</button>
        </div>
      </section>
      <section>
        ${secHead(t('goal.updates'))}
        <div class="card">
          ${g.updates.length ? `<ul class="timeline">${ups}</ul>` : `<p class="empty">${esc(t('goal.up.empty'))}</p>`}
          ${addBox('up', t('goal.up.add'), t('goal.up.ph'))}
        </div>
      </section>
      <p class="lockline">${icon('lock')}${esc(t('goal.onlyyou'))}</p>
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
        <div class="areas" role="group" aria-labelledby="gf-area">${allAreas().map((a) => `<button type="button" data-act="form-area" data-area="${a}" aria-pressed="${f.area === a}">${esc(areaName(a))}</button>`).join('')}</div></div>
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
      <div><span class="sticker">${esc(areaName(h.area))}</span></div>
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
const REMIND = ['07:00', '13:00', '21:00'];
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
      ${f.id ? '' : `<div class="field"><span class="field__label">${esc(t('hform.ideas'))}</span><div class="areas areas--ideas">${IDEAS.map((k) => `<button type="button" data-act="hform-idea" data-idea="${k}" aria-pressed="${f.name === t(`idea.${k}`)}">${esc(t(`idea.${k}`))}</button>`).join('')}</div></div>`}
      <div class="field"><span class="field__label">${esc(t('hform.schedule'))}</span>
        <div class="areas areas--often">${types.map(([k, label]) => `<button type="button" data-act="hform-type" data-type="${k}" aria-pressed="${f.type === k}">${esc(label)}</button>`).join('')}</div>${extra}</div>
      <div class="field"><span class="field__label">${esc(t('form.area'))}</span>
        <div class="areas">${allAreas().map((a) => `<button type="button" data-act="hform-area" data-area="${a}" aria-pressed="${f.area === a}">${esc(areaName(a))}</button>`).join('')}</div></div>
      <div class="field"><span class="field__label">${esc(t('hform.time'))}</span>
        <div class="remind">
          <button type="button" class="chipbtn" data-act="hform-remind" data-time="" aria-pressed="${!f.remind}">${esc(t('hform.noremind'))}</button>
          ${REMIND.map((x) => `<button type="button" class="chipbtn" data-act="hform-remind" data-time="${x}" aria-pressed="${f.remind === x}">${esc(clock(`2027-01-04T${x}:00+05:30`))}</button>`).join('')}
          <label class="chipbtn chipbtn--field ${f.remind && !REMIND.includes(f.remind) ? 'is-on' : ''}">${icon('bell')}<span>${esc(t('hform.picktime'))}</span><input id="hf-time" data-hfield="remind" type="time" value="${esc(f.remind)}" aria-label="${esc(t('hform.picktime'))}" /></label>
        </div></div>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${esc(t('hform.save'))}</button>
    </form>`;
}

// ---------- my day: the to-do list ----------
// Private by default: nothing in this module is ever shown to the facilitator or the team.
const tx = (v) => (typeof v === 'string' && /^(s|tag)\.[\w.]+$/.test(v) ? t(v) : v ?? ''); // sample text is a key
const tomorrowISO = () => isoOf(stampOf(todayISO()) + 1);
// Achievements are kept by day. They are added on Home and in Connect.
const refl = (iso) => (state.data.reflections[iso] ||= { wins: [] });
function lastWin(today) { // the newest achievement from an earlier day, for Home's morning card
  const k = Object.keys(state.data.reflections).filter((x) => x < today).sort().reverse().find((x) => state.data.reflections[x].wins.length);
  return k ? [tx(state.data.reflections[k].wins[0])] : [];
}
const privateLine = () => `<p class="private">${icon('lock')}<span>${esc(t('md.private'))}</span></p>`;
const shortDay = (iso) => dayLabel(iso, { weekday: 'short', day: 'numeric', month: 'short' });

function myDay() {
  const today = todayISO();
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <div class="md__head">
        <h1 class="display soon__title">${esc(t('tab.day'))}</h1>
        <span class="sticker">${esc(dayLabel(today, { weekday: 'short', day: 'numeric', month: 'short' }))}</span>
      </div>
      ${privateLine()}
    </header>
    <div class="body">${todoPart(today)}</div>`;
}

// ----- to-do: tasks with a day, a high priority mark and an optional repeat -----
const timeOf = (x) => (x.due && x.time ? clock(`${x.due}T${x.time}:00+05:30`) : '');
function taskRow(x, today, hideGoal) {
  const bits = [];
  if (x.due && !x.done && x.due < today) bits.push(t('todo.carried', { date: shortDay(x.due) }));
  else if (x.due > today) bits.push(shortDay(x.due));
  if (timeOf(x)) bits.push(timeOf(x));
  if (x.pri === 'high') bits.push(t('todo.high'));
  if (x.repeat) bits.push(t(`todo.rep.${x.repeat}`));
  const goal = !hideGoal && x.goalId ? state.data.goals.find((g) => g.id === x.goalId && !g.archived) : null;
  if (goal) bits.push(gt(goal, 'title'));
  return `
    <li class="hrow ${x.pri === 'high' && !x.done ? 'hrow--high' : ''}">
      <button type="button" class="hrow__tick" data-act="task-toggle" data-id="${x.id}" aria-pressed="${x.done}" aria-label="${esc(t('aria.done'))}: ${esc(tx(x.title))}"><span class="tick ${x.done ? 'is-done' : ''} ${state.just === x.id ? 'just' : ''}">${icon('check')}</span></button>
      <button type="button" class="hrow__main" data-act="task-open" data-id="${x.id}"><span class="row__text ${x.done ? 'is-struck' : ''}">${esc(tx(x.title))}${bits.length ? `<span class="row__sub">${x.time && x.due ? icon('bell', 'subic') : ''}${esc(bits.join(' · '))}</span>` : ''}</span></button>
      <button type="button" class="hrow__flag" data-act="task-high" data-id="${x.id}" aria-pressed="${x.pri === 'high'}" aria-label="${esc(t('todo.high'))}: ${esc(tx(x.title))}">${icon('flag')}</button>
    </li>`;
}
// Two kinds of to-do: "anytime" (no day, stays until done) and set for a day, with a time if wanted.
function todoPart(today) {
  const rank = (x) => (x.pri === 'high' ? 0 : 1);
  const byTime = (a, b) => (a.time || '99').localeCompare(b.time || '99');
  const addDue = state.addDue >= today ? state.addDue : '';
  const all = state.data.tasks;
  const due = all.filter((x) => !x.done && x.due && x.due <= today).sort((a, b) => a.due.localeCompare(b.due) || byTime(a, b) || rank(a) - rank(b));
  const any = all.filter((x) => !x.done && !x.due).sort((a, b) => rank(a) - rank(b));
  const later = all.filter((x) => !x.done && x.due > today).sort((a, b) => a.due.localeCompare(b.due) || byTime(a, b));
  const done = all.filter((x) => x.done).slice(-6).reverse();
  const list = (items) => `<div class="card"><ul class="rows rows--clip">${items.map((x) => taskRow(x, today)).join('')}</ul></div>`;
  const custom = addDue && addDue !== today && addDue !== tomorrowISO();
  return `
    <form class="card quickadd" data-form="task-quick">
      <div class="quickadd__row">
        <input id="task-input" maxlength="100" value="${esc(state.addText)}" placeholder="${esc(t('todo.ph'))}" aria-label="${esc(t('todo.ph'))}" autocomplete="off" />
        <button type="submit" aria-label="${esc(t('todo.add'))}">${icon('plus')}</button>
      </div>
      <div class="quickadd__when" role="group" aria-label="${esc(t('tform.due'))}">
        <button type="button" class="chipbtn" data-act="add-due" data-due="" aria-pressed="${!addDue}">${esc(t('todo.any'))}</button>
        <button type="button" class="chipbtn" data-act="add-due" data-due="${today}" aria-pressed="${addDue === today}">${esc(t('hab.today'))}</button>
        <button type="button" class="chipbtn" data-act="add-due" data-due="${tomorrowISO()}" aria-pressed="${addDue === tomorrowISO()}">${esc(t('plan.tomorrow'))}</button>
        <label class="chipbtn chipbtn--field ${custom ? 'is-on' : ''}">${icon('cal')}<span class="sr">${esc(t('todo.pick'))}</span><input type="date" data-adddue="1" min="${today}" value="${esc(addDue)}" aria-label="${esc(t('todo.pick'))}" /></label>
        ${activeGoals().length ? `<label class="chipbtn chipbtn--field chipbtn--goal ${state.addGoal ? 'is-on' : ''}">${icon('goals')}<select data-addgoal="1" aria-label="${esc(t('tform.goal'))}"><option value="">${esc(t('todo.goal'))}</option>${activeGoals().map((g) => `<option value="${g.id}" ${state.addGoal === g.id ? 'selected' : ''}>${esc(gt(g, 'title'))}</option>`).join('')}</select></label>` : ''}
        <label class="chipbtn chipbtn--field ${state.addTime ? 'is-on' : ''}">${icon('bell')}<span>${esc(t('todo.time'))}</span><input type="time" data-addtime="1" value="${esc(state.addTime)}" aria-label="${esc(t('todo.time'))}" /></label>
      </div>
    </form>
    <section>
      ${secHead(t('hab.today'), due.length ? t('todo.left', { n: due.length }) : '')}
      ${due.length ? list(due) : `<div class="card"><p class="empty">${esc(t('todo.empty'))}</p></div>`}
    </section>
    ${any.length ? `<section>${secHead(t('todo.any'), String(any.length))}${list(any)}</section>` : ''}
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
        <div class="areas">${pick('tform-due', 'due', '', t('todo.any'), !f.due)}${pick('tform-due', 'due', today, t('hab.today'), f.due === today)}${pick('tform-due', 'due', tomorrowISO(), t('plan.tomorrow'), f.due === tomorrowISO())}</div>
        <input type="date" data-tfield="due" value="${esc(f.due)}" aria-label="${esc(t('tform.due'))}" /></div>
      ${f.due ? `<div class="field"><label for="tf-time">${esc(t('tform.time'))}</label><input id="tf-time" type="time" data-tfield="time" value="${esc(f.time)}" /><p class="hint hint--sm">${esc(t('tform.time.hint'))}</p></div>` : ''}
      <button type="button" class="switchrow" data-act="tform-pri" aria-pressed="${f.pri === 'high'}">${icon('flag')}<span>${esc(t('todo.high'))}</span><i class="switch"></i></button>
      ${f.due ? `<div class="field"><span class="field__label">${esc(t('tform.rep'))}</span>
        <div class="areas">${[['', 'none'], ['daily', 'daily'], ['weekly', 'weekly']].map(([v, k]) => pick('tform-rep', 'rep', v, t(`todo.rep.${k}`), f.repeat === v)).join('')}</div></div>` : ''}
      ${activeGoals().length ? `<div class="field"><span class="field__label">${esc(t('tform.goal'))}</span>
        <div class="areas areas--goal">${pick('tform-goal', 'goal', '', t('tform.nogoal'), !f.goalId)}${activeGoals().map((g) => pick('tform-goal', 'goal', g.id, gt(g, 'title'), f.goalId === g.id)).join('')}</div></div>` : ''}
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${esc(t('tform.save'))}</button>
      ${f.id ? `<div class="actions"><button type="button" class="link" data-act="task-del">${esc(t('tform.del'))}</button></div>` : ''}
    </form>`;
}


// ---------- vision board: up to fifteen pictures and words for the year, private to the person ----------
const VB_MAX = 15;
// Sample picture library for "Search pictures". The real app searches a free photo service through the server.
const VB_LIB = [
  ['car', 'car drive vehicle'], ['house', 'home house villa'], ['mountain', 'mountain travel adventure peak'], ['beach', 'beach travel holiday sea'],
  ['fitness', 'health fitness gym body'], ['books', 'books read learn study career'], ['meditation', 'peace meditation yoga calm spiritual'], ['family', 'family friends love together'],
  ['travel', 'travel trip map world'], ['lake', 'travel nature lake peace'], ['career', 'career work team business success'],
];
const VB_TOPICS = ['car', 'home', 'travel', 'health', 'family', 'career', 'peace'];
const VB_TONES = ['gold', 'emerald', 'coral', 'violet', 'ivory'];
const vision = () => (state.data.vision ||= []);
const vbSrc = (x) => x.src || `./vb/${x.pic}.jpg`;
const vbTile = (x, i) => (x.kind === 'word'
  ? `<button type="button" class="vb__tile vb__word vb--${x.tone || 'gold'} vb--r${i % 4} vb--look-${vbLook(x)}" data-act="vb-open" data-id="${x.id}">${vbLook(x) === 'pass' ? '<i class="vb__bp">Boarding pass</i>' : vbLook(x) === 'stat' ? '<i class="vb__bp">My 2027 goal</i>' : ''}<span>${esc(tx(x.text))}</span></button>`
  : `<button type="button" class="vb__tile vb__pic vb--r${i % 4} vb--s${i % 3} vb--look-${vbLook(x)}" data-act="vb-open" data-id="${x.id}"><img src="${esc(vbSrc(x))}" alt="${esc(tx(x.cap) || t('vb.pic'))}" loading="lazy" />${x.cap ? `<span class="vb__cap">${esc(tx(x.cap))}</span>` : ''}</button>`);
// Second style, "My sky": the board as a night sky. Pictures are glowing circles joined like a constellation.
const SKY_X = [26, 70, 40, 74, 24, 62, 34, 72, 28, 66, 42, 74, 26, 60, 38, 70];
const SKY_D = [150, 124, 136, 112, 142, 118, 130, 116, 146, 120, 132, 114, 140, 122, 128, 118];
const SKY_STEP = 128; const SKY_TOP = 96;
const skySpot = (i) => ({ x: SKY_X[i % 16], y: SKY_TOP + i * SKY_STEP, d: SKY_D[i % 16] });
const vbStyle = () => 'wall'; // the person kept only the photo wall (2026-12-21); the sky style is switched off
function skyBoard(v) {
  const n = v.length + (v.length < VB_MAX ? 1 : 0);
  const H = SKY_TOP + Math.max(0, n - 1) * SKY_STEP + 120;
  const pts = Array.from({ length: n }, (_, i) => skySpot(i));
  const stars = Array.from({ length: 34 }, (_, i) => `<i style="left:${(i * 37 + 11) % 97}%;top:${(i * 53 + 7) % 100}%;animation-delay:${(i % 7) * 0.5}s;${i % 5 === 0 ? 'width:4px;height:4px' : ''}"></i>`).join('');
  const item = (x, i) => { const p = skySpot(i); const pos = `left:${p.x}%;top:${p.y}px;animation-delay:${(i % 5) * -1.3}s`;
    return x.kind === 'word'
      ? `<button type="button" class="sky__word" style="${pos}" data-act="vb-open" data-id="${x.id}"><span>${esc(tx(x.text))}</span></button>`
      : `<button type="button" class="sky__orb" style="${pos};width:${p.d}px;height:${p.d}px" data-act="vb-open" data-id="${x.id}"><img src="${esc(vbSrc(x))}" alt="${esc(tx(x.cap) || t('vb.pic'))}" loading="lazy" />${x.cap ? `<span class="sky__cap">${esc(tx(x.cap))}</span>` : ''}</button>`; };
  const add = v.length < VB_MAX ? (() => { const p = skySpot(v.length); return `<button type="button" class="sky__add" style="left:${p.x}%;top:${p.y}px" data-act="vb-add">${icon('plus')}<span>${esc(t('vb.add'))}</span></button>`; })() : '';
  return `<div class="sky" style="height:${H}px"><div class="sky__stars">${stars}</div>
    <svg class="sky__line" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.map((p) => `${p.x},${p.y}`).join(' ')}" /></svg>
    <span class="sky__year display">2027</span>${v.map(item).join('')}${add}</div>`;
}
function visionCard() {
  const v = vision();
  const pics = v.filter((x) => x.kind !== 'word').slice(0, 3);
  return `
    <section>
      <button type="button" class="card vbcard" data-act="vision-open">
        <span class="vbcard__stack">${pics.map((x, i) => `<img class="vbcard__p vbcard__p${i}" src="${esc(vbSrc(x))}" alt="" />`).join('') || `<span class="vbcard__empty">${icon('spark')}</span>`}</span>
        <span class="vbcard__text"><span class="review__eyebrow">${esc(t('vb.eyebrow'))}</span><b>${esc(t('vb.title'))}</b><small>${esc(v.length ? t('vb.count', { n: v.length, m: VB_MAX }) : t('vb.start'))}</small></span>${icon('go')}
      </button>
    </section>`;
}
function visionView() {
  const v = vision();
  return `
    <header class="hero hero--slim">
      <div class="nbar"><button type="button" class="back" data-act="vision-back">${icon('back')}${esc(t('tab.home'))}</button></div>
      <div class="md__head"><h1 class="display soon__title">${esc(t('vb.title'))}</h1><span class="sticker">${esc(t('vb.count', { n: v.length, m: VB_MAX }))}</span></div>
      ${privateLine()}
    </header>
    <div class="body">
      ${v.length ? '' : `<p class="card pad vb__hello">${esc(t('vb.hello'))}</p>`}
      ${vbStyle() === 'sky' ? skyBoard(v) : `<div class="vb vb--steel"><span class="vb__year" aria-hidden="true">2027</span>${v.map(vbTile).join('')}${v.length < VB_MAX ? `<button type="button" class="vb__tile vb__add" data-act="vb-add">${icon('plus')}<span>${esc(t('vb.add'))}</span></button>` : ''}</div>`}
      ${v.length ? `<p class="hint hint--sm">${esc(t('vb.edit.hint'))}</p>
      <button type="button" class="btn" data-act="vb-wall">${icon('image')}${esc(t('vb.wall'))}</button>
      <div class="vbmove"><button type="button" class="btn btn--quiet btn--sm" data-act="vb-shuffle">${icon('refresh')}${esc(t('vb.shuffle'))}</button><button type="button" class="btn btn--quiet btn--sm" data-act="vb-save">${icon('share')}${esc(t('vb.save'))}</button></div>` : ''}
    </div>`;
}
function vbAddHtml() {
  const m = state.vbMode;
  const opt = (id, ic, title, sub) => `<button type="button" class="card vbopt" data-act="vb-mode" data-m="${id}"><span class="vbopt__ic">${icon(ic)}</span><span><b>${esc(title)}</b><small>${esc(sub)}</small></span></button>`;
  if (m === 'search') {
    const q = state.vbQ.trim().toLowerCase();
    const have = vision().map((x) => x.pic);
    const hits = VB_LIB.filter(([, tags]) => !q || tags.split(' ').some((w) => w === q || (q.length >= 4 && w.startsWith(q))));
    return `<div class="field"><label for="vb-q">${esc(t('vb.search'))}</label><input id="vb-q" type="search" value="${esc(state.vbQ)}" placeholder="${esc(t('vb.search.ph'))}" autocomplete="off" /></div>
      <div class="areas">${VB_TOPICS.map((k) => `<button type="button" data-act="vb-topic" data-q="${k}" aria-pressed="${q === k}">${esc(t(`vb.t.${k}`))}</button>`).join('')}</div>
      ${hits.length ? `<div class="vbgrid">${hits.map(([p]) => `<button type="button" data-act="vb-pick" data-pic="${p}" ${have.includes(p) ? 'disabled' : ''} aria-label="${esc(p)}"><img src="./vb/${p}.jpg" alt="" loading="lazy" />${have.includes(p) ? `<i>${icon('check')}</i>` : ''}</button>`).join('')}</div>` : `<p class="empty">${esc(t('vb.none'))}</p>`}
      <p class="hint hint--sm">${esc(t('vb.search.note'))}</p>`;
  }
  if (m === 'word') {
    return `<form class="gform" data-form="vb-word"><div class="field"><label for="vb-text">${esc(t('vb.word.label'))}</label><textarea id="vb-text" rows="2" maxlength="60" placeholder="${esc(t('vb.word.ph'))}"></textarea></div>
      <div class="field"><span class="field__label">${esc(t('vb.tone'))}</span><div class="vbtones">${VB_TONES.map((k) => `<button type="button" class="vb--${k}" data-act="vb-tone" data-tone="${k}" aria-pressed="${state.vbTone === k}" aria-label="${k}"></button>`).join('')}</div></div>
      <button class="btn" type="submit">${esc(t('vb.word.add'))}</button></form>`;
  }
  return `<div class="vbopts">${opt('photos', 'camera', t('vb.o.photos'), t('vb.o.photos.sub'))}${opt('search', 'search', t('vb.o.search'), t('vb.o.search.sub'))}${opt('word', 'pencil', t('vb.o.word'), t('vb.o.word.sub'))}</div>
    <p class="hint hint--sm">${esc(t('vb.left', { n: VB_MAX - vision().length }))}</p>`;
}
function vbItemHtml() {
  const x = vision().find((k) => k.id === state.vbId);
  if (!x) return '';
  return `${x.kind === 'word' ? `<div class="vb__big vb__word vb--${x.tone || 'gold'}"><span>${esc(tx(x.text))}</span></div>` : `<img class="vb__big" src="${esc(vbSrc(x))}" alt="" />
    <div class="field"><label for="vb-cap">${esc(t('vb.cap'))}</label><input id="vb-cap" maxlength="40" value="${esc(tx(x.cap))}" placeholder="${esc(t('vb.cap.ph'))}" /></div>`}
    <div class="field"><span class="field__label">${esc(t('vb.look'))}</span><div class="areas">${VB_LOOKS[x.kind].map((k) => `<button type="button" data-act="vb-look" data-look="${k}" aria-pressed="${vbLook(x) === k}">${esc(t(`vb.look.${k}`))}</button>`).join('')}</div></div>
    <div class="vbmove"><button type="button" class="btn btn--quiet btn--sm" data-act="vb-move" data-d="-1" ${vision().indexOf(x) > 0 ? '' : 'disabled'}>${icon('back')}${esc(t('vb.move.up'))}</button><button type="button" class="btn btn--quiet btn--sm" data-act="vb-move" data-d="1" ${vision().indexOf(x) < vision().length - 1 ? '' : 'disabled'}>${esc(t('vb.move.down'))}${icon('chev')}</button></div>
    <p class="hint hint--sm">${esc(t('vb.move.hint'))}</p>
    <div class="actions"><button type="button" class="link" data-act="vb-del">${esc(t('vb.remove'))}</button></div>`;
}
// Cards on the board can be moved: press and hold one, then drag it onto the place you want.
const vbDrag = { id: null, el: null, timer: null, x: 0, y: 0, over: null, at: 0 };
function vbDragEnd(drop) {
  clearTimeout(vbDrag.timer); vbDrag.timer = null;
  if (!vbDrag.id) return;
  const v = vision(); const from = v.findIndex((k) => k.id === vbDrag.id); const to = drop && vbDrag.over ? v.findIndex((k) => k.id === vbDrag.over) : -1;
  if (from >= 0 && to >= 0 && from !== to) { const [it] = v.splice(from, 1); v.splice(to, 0, it); }
  vbDrag.id = null; vbDrag.el = null; vbDrag.over = null; vbDrag.at = Date.now(); render();
}
$('#screen').addEventListener('pointerdown', (e) => {
  const tile = state.vision && !state.sheet ? e.target.closest('.vb [data-act="vb-open"][data-id]') : null;
  if (!tile || vision().length < 2) return;
  vbDrag.x = e.clientX; vbDrag.y = e.clientY; clearTimeout(vbDrag.timer);
  vbDrag.timer = setTimeout(() => { vbDrag.id = tile.dataset.id; vbDrag.el = tile; tile.classList.add('is-drag'); $('#screen').classList.add('is-vbdrag'); try { navigator.vibrate?.(12); } catch { /* no buzz here */ } }, 320);
});
document.addEventListener('pointermove', (e) => {
  if (!vbDrag.id) { if (vbDrag.timer && Math.hypot(e.clientX - vbDrag.x, e.clientY - vbDrag.y) > 9) { clearTimeout(vbDrag.timer); vbDrag.timer = null; } return; }
  vbDrag.el.style.transform = `translate(${e.clientX - vbDrag.x}px, ${e.clientY - vbDrag.y}px) scale(1.05) rotate(-2deg)`;
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.vb [data-act="vb-open"][data-id]');
  const over = under && under.dataset.id !== vbDrag.id ? under.dataset.id : null;
  if (over !== vbDrag.over) { $('#screen').querySelectorAll('.vb .is-over').forEach((n) => n.classList.remove('is-over')); if (under && over) under.classList.add('is-over'); vbDrag.over = over; }
});
document.addEventListener('pointerup', () => vbDragEnd(true));
document.addEventListener('pointercancel', () => vbDragEnd(false));
document.addEventListener('touchmove', (e) => { if (vbDrag.id) e.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (e) => { if (vbDrag.id || vbDrag.timer) e.preventDefault(); });
// Sizes of the saved picture: the board as it is, an A4 sheet at print quality (300 dpi), a tall phone screen.
const VB_FMT = { board: [0, 0, 'my-vision-board-2027.jpg'], a4: [2480, 3508, 'my-vision-board-2027-a4-print.jpg'], phone: [1290, 2796, 'my-vision-board-2027-wallpaper.jpg'] };
let vbBlob = null;
function vbShow(cv) {
  cv.toBlob((b) => {
    if (state.vbImage.startsWith('blob:')) URL.revokeObjectURL(state.vbImage);
    vbBlob = b; state.vbImage = URL.createObjectURL(b); state.sheet = 'vb-image'; render();
    if (state.vbAuto) { state.vbAuto = false; const a = document.createElement('a'); a.href = state.vbImage; a.download = VB_FMT[state.vbFmt][2]; document.body.appendChild(a); a.click(); a.remove(); }
  }, 'image/jpeg', 0.92);
}
async function vbShare() {
  if (!vbBlob) return;
  const file = new File([vbBlob], VB_FMT[state.vbFmt][2], { type: 'image/jpeg' });
  try { await navigator.share({ files: [file] }); } catch { /* closed without sharing */ }
}
const vbCanShare = () => { try { return !!navigator.canShare && navigator.canShare({ files: [new File([''], 'a.jpg', { type: 'image/jpeg' })] }); } catch { return false; } };
// The board laid out to fill one fixed sheet, in the style the person chose.
async function vbPoster(fmt) {
  const v = vision(); const [W, H] = VB_FMT[fmt]; const sky = vbStyle() === 'sky'; const phone = fmt === 'phone';
  const u = W / 1080; const pad = (phone ? 70 : 56) * u;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  await document.fonts?.ready;
  const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
  const body = getComputedStyle(document.documentElement).getPropertyValue('--font-body');
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const wrap = (text, max) => { const lines = []; let line = ''; text.split(/\s+/).forEach((w) => { const tryLine = line ? `${line} ${w}` : w; if (g.measureText(tryLine).width > max && line) { lines.push(line); line = w; } else line = tryLine; }); lines.push(line); return lines; };
  const cover = (im, x, y, w, h) => { const r = Math.max(w / im.width, h / im.height); g.drawImage(im, x + (w - im.width * r) / 2, y + (h - im.height * r) / 2, im.width * r, im.height * r); };
  if (sky) {
    const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#06331a'); bg.addColorStop(0.55, '#0b4a24'); bg.addColorStop(1, '#042413'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i += 1) { g.fillStyle = `rgba(255,${i % 3 ? 255 : 220},${i % 3 ? 255 : 150},${0.25 + ((i * 7) % 10) / 16})`; g.beginPath(); g.arc((i * 397 + 31) % W, (i * 613 + 57) % H, (i % 9 === 0 ? 3.2 : 1.6) * u, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,196,26,.12)'; g.font = `800 ${420 * u}px ${disp}`; g.textAlign = 'center'; g.fillText('2027', W / 2, H / 2 + 140 * u);
  } else { g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, W, H); }
  let top; let bottom;
  if (phone) { // the top is kept clear: the lock screen's clock sits there
    top = H * 0.25; bottom = H * 0.885;
    if (!sky) { g.fillStyle = '#0b4a24'; g.fillRect(0, 0, W, H * 0.215); g.fillStyle = '#ffc41a'; g.beginPath(); g.moveTo(0, H * 0.215); g.lineTo(W, H * 0.2); g.lineTo(W, H * 0.206); g.lineTo(0, H * 0.221); g.fill(); }
    g.textAlign = 'center'; g.fillStyle = sky ? '#ffc41a' : '#0b4a24'; g.font = `800 ${38 * u}px ${disp}`; g.fillText(`${t('vb.title').toUpperCase()} · 2027`, W / 2, H * 0.925);
  } else {
    top = 250 * u; bottom = H - 110 * u;
    if (!sky) { g.fillStyle = '#0b4a24'; g.fillRect(0, 0, W, 190 * u); g.fillStyle = '#ffc41a'; g.beginPath(); g.moveTo(0, 190 * u); g.lineTo(W, 160 * u); g.lineTo(W, 172 * u); g.lineTo(0, 202 * u); g.fill(); }
    g.textAlign = 'left'; g.fillStyle = '#fff'; g.font = `800 ${84 * u}px ${disp}`; g.fillText(t('vb.title').toUpperCase(), pad, 118 * u);
    g.fillStyle = '#ffc41a'; g.font = `800 ${34 * u}px ${disp}`; g.fillText(`${userName()} · 2027`, pad, 160 * u);
    g.fillStyle = sky ? 'rgba(255,255,255,.7)' : '#44523f'; g.font = `700 ${26 * u}px ${body}`; g.fillText("MAGIC 365 · Let's create magic", pad, H - 44 * u);
  }
  const x0 = pad; const aw = W - pad * 2; const ah = bottom - top;
  if (sky) {
    const n = v.length; const c = n <= 2 ? 1 : phone ? 2 : 3; const rows = Math.ceil(n / c); const cw = aw / c; const ch = ah / rows; const m = Math.min(cw, ch);
    const at = (i) => { const r = Math.floor(i / c); const k = i % c; const col = r % 2 ? c - 1 - k : k;
      return { x: x0 + (col + 0.5) * cw + (((i * 37) % 21) - 10) / 100 * cw, y: top + (r + 0.5) * ch + (((i * 53) % 17) - 8) / 100 * ch, r: m * (0.3 + ((SKY_D[i % 16] - 112) / 38) * 0.07) }; };
    g.strokeStyle = 'rgba(255,196,26,.7)'; g.lineWidth = 4 * u; g.setLineDash([6 * u, 16 * u]); g.lineCap = 'round'; g.beginPath(); v.forEach((_, i) => { const p = at(i); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < n; i += 1) {
      const x = v[i]; const p = at(i);
      if (x.kind === 'word') {
        const fs = p.r * 0.3; g.font = `800 ${fs}px ${disp}`; g.textAlign = 'center';
        const lines = wrap(tx(x.text).toUpperCase(), p.r * 2.1); const bw = Math.max(...lines.map((l) => g.measureText(l).width)) + fs * 1.5; const bh = lines.length * fs * 1.13 + fs;
        g.save(); g.shadowColor = 'rgba(255,196,26,.55)'; g.shadowBlur = 40 * u; g.fillStyle = '#ffc41a'; g.beginPath(); g.roundRect(p.x - bw / 2, p.y - bh / 2, bw, bh, fs * 0.55); g.fill(); g.restore();
        g.fillStyle = '#0b4a24'; lines.forEach((l, j) => g.fillText(l, p.x, p.y - ((lines.length - 1) * fs * 1.13) / 2 + j * fs * 1.13 + fs * 0.35));
      } else {
        const ring = p.r * 0.06;
        g.save(); g.shadowColor = 'rgba(255,196,26,.6)'; g.shadowBlur = 46 * u; g.fillStyle = '#ffc41a'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.restore();
        const im = await load(vbSrc(x));
        if (im) { g.save(); g.beginPath(); g.arc(p.x, p.y, p.r - ring, 0, 7); g.clip(); cover(im, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2); g.restore(); }
        if (x.cap) { const fs = p.r * 0.15; g.font = `700 ${fs}px ${body}`; g.textAlign = 'center'; const w2 = g.measureText(tx(x.cap)).width + fs * 1.4; g.fillStyle = 'rgba(4,36,19,.86)'; g.beginPath(); g.roundRect(p.x - w2 / 2, p.y + p.r - fs * 1.1, w2, fs * 1.8, fs * 0.9); g.fill(); g.fillStyle = '#fff'; g.fillText(tx(x.cap), p.x, p.y + p.r + fs * 0.15); }
      }
    }
  } else {
    const gap = 22 * u; let best = null;
    [2, 3, 4].forEach((c) => {
      const cw = (aw - gap * (c - 1)) / c;
      const lay = (f) => { const colY = Array(c).fill(0); const sp = v.map((x, i) => { const h = (x.kind === 'word' ? cw * 0.7 : cw * [1, 1.25, 0.85][i % 3]) * f; const k = colY.indexOf(Math.min(...colY)); const o = { c: k, y: colY[k], h }; colY[k] += h + gap; return o; }); return { sp, hn: Math.max(...colY) - gap }; };
      const f = Math.max(1, Math.min(1.3, ah / lay(1).hn)); // tiles may grow a little taller to fill the sheet
      const { sp, hn } = lay(f); const fill = hn <= ah ? hn / ah : ah / hn;
      if (!best || fill > best.fill) best = { cw, sp, hn, fill };
    });
    const z = Math.min(1, ah / best.hn); const ox = x0 + (aw - aw * z) / 2; const oy = top + (ah - best.hn * z) / 2; const w = best.cw * z;
    const TONE = { gold: ['#ffc41a', '#0b4a24'], emerald: ['#0b4a24', '#fff'], coral: ['#e2553f', '#fff'], violet: ['#7a4fd0', '#fff'], ivory: ['#f1ebd6', '#0b4a24'] };
    const round = (x, y, ww, hh, r) => { g.beginPath(); g.roundRect(x, y, ww, hh, r); };
    for (let i = 0; i < v.length; i += 1) {
      const x = v[i]; const s = best.sp[i]; const tx0 = ox + s.c * (best.cw + gap) * z; const ty = oy + s.y * z; const h = s.h * z; const rad = w * 0.05; const inset = w * 0.022;
      g.save(); g.shadowColor = 'rgba(6,51,26,.22)'; g.shadowBlur = 18 * u; g.shadowOffsetY = 8 * u; g.fillStyle = '#fff'; round(tx0, ty, w, h, rad); g.fill(); g.restore();
      if (x.kind === 'word') {
        const [bg, fg] = TONE[x.tone] || TONE.gold; g.fillStyle = bg; round(tx0, ty, w, h, rad); g.fill();
        const fs = w * 0.11; g.fillStyle = fg; g.font = `800 ${fs}px ${disp}`; g.textAlign = 'center';
        const lines = wrap(tx(x.text).toUpperCase(), w * 0.88); lines.forEach((l, k) => g.fillText(l, tx0 + w / 2, ty + h / 2 - ((lines.length - 1) * fs * 1.08) / 2 + k * fs * 1.08 + fs * 0.33));
      } else {
        const im = await load(vbSrc(x));
        if (im) { g.save(); round(tx0 + inset, ty + inset, w - inset * 2, h - inset * 2, rad * 0.65); g.clip(); cover(im, tx0 + inset, ty + inset, w - inset * 2, h - inset * 2); g.restore(); }
        if (x.cap) { const fs = w * 0.065; g.fillStyle = 'rgba(6,51,26,.78)'; round(tx0 + inset * 2, ty + h - inset * 2 - fs * 1.9, w - inset * 4, fs * 1.9, fs * 0.45); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${fs}px ${body}`; g.textAlign = 'center'; g.fillText(tx(x.cap), tx0 + w / 2, ty + h - inset * 2 - fs * 0.6, w - inset * 6); }
      }
    }
  }
  vbShow(cv);
}
// The board as one picture, drawn on a canvas so it can be kept in the phone's gallery.
async function vbExportSky() {
  const v = vision(); const W = 1080; const k = W / 360; // the phone layout, scaled up
  const H = Math.round((SKY_TOP + Math.max(0, v.length - 1) * SKY_STEP + 150) * k) + 190;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#06331a'); bg.addColorStop(0.55, '#0b4a24'); bg.addColorStop(1, '#042413'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 160; i += 1) { g.fillStyle = `rgba(255,${i % 3 ? 255 : 220},${i % 3 ? 255 : 150},${0.25 + ((i * 7) % 10) / 16})`; g.beginPath(); g.arc((i * 397 + 31) % W, (i * 613 + 57) % H, i % 9 === 0 ? 3.2 : 1.6, 0, 7); g.fill(); }
  await document.fonts?.ready;
  const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
  const body = getComputedStyle(document.documentElement).getPropertyValue('--font-body');
  g.fillStyle = 'rgba(255,196,26,.14)'; g.font = `800 420px ${disp}`; g.textAlign = 'center'; g.fillText('2027', W / 2, H / 2 + 120);
  g.fillStyle = '#fff'; g.font = `800 84px ${disp}`; g.textAlign = 'left'; g.fillText(t('vb.title').toUpperCase(), 56, 118);
  g.fillStyle = '#ffc41a'; g.font = `800 34px ${disp}`; g.fillText(`${userName()} · 2027`, 56, 162);
  const at = (i) => { const p = skySpot(i); return { x: (p.x / 100) * W, y: 190 + p.y * k, r: (p.d * k) / 2 }; };
  g.strokeStyle = 'rgba(255,196,26,.7)'; g.lineWidth = 4; g.setLineDash([6, 16]); g.lineCap = 'round'; g.beginPath(); v.forEach((_, i) => { const p = at(i); if (i) g.lineTo(p.x, p.y); else g.moveTo(p.x, p.y); }); g.stroke(); g.setLineDash([]);
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  for (let i = 0; i < v.length; i += 1) {
    const x = v[i]; const p = at(i);
    if (x.kind === 'word') {
      g.font = `800 46px ${disp}`; g.textAlign = 'center';
      const words = tx(x.text).toUpperCase().split(/\s+/); const lines = []; let line = '';
      words.forEach((w) => { const tryLine = line ? `${line} ${w}` : w; if (g.measureText(tryLine).width > 420 && line) { lines.push(line); line = w; } else line = tryLine; }); lines.push(line);
      const bw = Math.max(...lines.map((l) => g.measureText(l).width)) + 70; const bh = lines.length * 52 + 44;
      g.save(); g.shadowColor = 'rgba(255,196,26,.55)'; g.shadowBlur = 40; g.fillStyle = '#ffc41a'; g.beginPath(); g.roundRect(p.x - bw / 2, p.y - bh / 2, bw, bh, 26); g.fill(); g.restore();
      g.fillStyle = '#0b4a24'; lines.forEach((l, j) => g.fillText(l, p.x, p.y - ((lines.length - 1) * 52) / 2 + j * 52 + 16));
    } else {
      g.save(); g.shadowColor = 'rgba(255,196,26,.6)'; g.shadowBlur = 46; g.fillStyle = '#ffc41a'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); g.restore();
      const im = await load(vbSrc(x));
      if (im) { g.save(); g.beginPath(); g.arc(p.x, p.y, p.r - 9, 0, 7); g.clip(); const r = Math.max(((p.r - 9) * 2) / im.width, ((p.r - 9) * 2) / im.height); g.drawImage(im, p.x - (im.width * r) / 2, p.y - (im.height * r) / 2, im.width * r, im.height * r); g.restore(); }
      if (x.cap) { g.font = `700 26px ${body}`; g.textAlign = 'center'; const cw2 = g.measureText(tx(x.cap)).width + 36; g.fillStyle = 'rgba(4,36,19,.86)'; g.beginPath(); g.roundRect(p.x - cw2 / 2, p.y + p.r - 26, cw2, 46, 23); g.fill(); g.fillStyle = '#fff'; g.fillText(tx(x.cap), p.x, p.y + p.r + 6); }
    }
  }
  g.textAlign = 'left'; g.fillStyle = 'rgba(255,255,255,.7)'; g.font = `700 26px ${body}`; g.fillText("MAGIC 365 · Let's create magic", 56, H - 44);
  vbShow(cv);
}
// The board as a pinned collage on brushed steel (the person's look, 2027-01-02): Polaroids, sticky notes and tickets held
// by metal pins, "2027" on a paper cutout in the middle, and on the wallpaper the top left clear for the phone's clock.
const VB_LOOKS = { pic: ['polaroid', 'sticker', 'ticket'], word: ['note', 'pass', 'stat', 'torn'] };
const vbLook = (x) => (VB_LOOKS[x.kind].includes(x.look) ? x.look : VB_LOOKS[x.kind][0]);
const VB_NOTE = { gold: '#f6e3a1', emerald: '#cfe6d2', coral: '#f4cfc6', violet: '#ddd3f0', ivory: '#f4efe2' };
async function vbSteel(fmt) {
  const v = vision(); const phone = fmt === 'phone'; const [W, H] = fmt === 'board' ? [1290, 1720] : VB_FMT[fmt]; const u = W / 1080;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  try { await document.fonts.load(`700 40px Caveat`); } catch { /* falls back to the body font */ }
  await document.fonts?.ready;
  const hand = `Caveat, 'Segoe Print', cursive`; const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
  const wrap = (text, max) => { const lines = []; let line = ''; String(text).split(/\s+/).forEach((w) => { const tryLine = line ? `${line} ${w}` : w; if (g.measureText(tryLine).width > max && line) { lines.push(line); line = w; } else line = tryLine; }); lines.push(line); return lines; };
  const cover = (im, x, y, w, h) => { const r = Math.max(w / im.width, h / im.height); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - im.width * r) / 2, y + (h - im.height * r) / 2, im.width * r, im.height * r); g.restore(); };
  // brushed steel: a soft grey sheet, thousands of fine horizontal strokes, daylight from the top left
  const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#dfe3e6'); bg.addColorStop(0.45, '#c3c9cd'); bg.addColorStop(1, '#a9b0b5'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  for (let i = 0; i < H / 1.5; i += 1) { const y = rnd(i, 2) * H; const x = rnd(i, 3) * W * 0.6 - W * 0.1; const len = W * (0.3 + rnd(i, 4) * 0.9); g.strokeStyle = rnd(i, 5) > 0.5 ? `rgba(255,255,255,${0.05 + rnd(i, 6) * 0.16})` : `rgba(60,70,78,${0.04 + rnd(i, 7) * 0.1})`; g.lineWidth = (0.6 + rnd(i, 8) * 1.2) * u; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke(); }
  const lightG = g.createRadialGradient(W * 0.2, H * 0.08, 0, W * 0.2, H * 0.08, H * 0.75); lightG.addColorStop(0, 'rgba(255,255,255,.55)'); lightG.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = lightG; g.fillRect(0, 0, W, H);
  const shade = g.createLinearGradient(0, H * 0.6, 0, H); shade.addColorStop(0, 'rgba(30,40,48,0)'); shade.addColorStop(1, 'rgba(30,40,48,.22)'); g.fillStyle = shade; g.fillRect(0, 0, W, H);
  const pin = (x, y, hue) => { const r = 15 * u; g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 8 * u; g.shadowOffsetX = 5 * u; g.shadowOffsetY = 7 * u; const m = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); m.addColorStop(0, '#fff'); m.addColorStop(0.35, hue); m.addColorStop(1, '#5d666d'); g.fillStyle = m; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x - r * 0.35, y - r * 0.38, r * 0.22, 0, 7); g.fill(); };
  const paper = (w, h, fill, draw) => { g.save(); g.shadowColor = 'rgba(20,28,34,.38)'; g.shadowBlur = 26 * u; g.shadowOffsetX = 8 * u; g.shadowOffsetY = 16 * u; g.fillStyle = fill; g.fillRect(-w / 2, -h / 2, w, h); g.restore(); draw(); const curl = g.createLinearGradient(w / 2 - w * 0.22, h / 2 - h * 0.22, w / 2, h / 2); curl.addColorStop(0, 'rgba(0,0,0,0)'); curl.addColorStop(1, 'rgba(0,0,0,.13)'); g.fillStyle = curl; g.fillRect(-w / 2, -h / 2, w, h); };
  const seed = state.data.visionSeed || 0; const sr = (i, k) => rnd(i + seed * 17, k);
  const torn = (w, h, fill, draw) => { // paper with rough, torn edges
    const pts = []; const st = 14 * u; const j = (q) => (rnd(q + seed, 31) - 0.5) * 7 * u;
    for (let x = -w / 2; x < w / 2; x += st) pts.push([x, -h / 2 + j(x)]); for (let y = -h / 2; y < h / 2; y += st) pts.push([w / 2 + j(y + 3), y]);
    for (let x = w / 2; x > -w / 2; x -= st) pts.push([x, h / 2 + j(x + 7)]); for (let y = h / 2; y > -h / 2; y -= st) pts.push([-w / 2 + j(y + 11), y]);
    g.save(); g.shadowColor = 'rgba(20,28,34,.38)'; g.shadowBlur = 22 * u; g.shadowOffsetX = 7 * u; g.shadowOffsetY = 13 * u; g.fillStyle = fill; g.beginPath(); pts.forEach(([x, y], q) => (q ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); g.restore(); draw();
  };
  const fit = (text, font, maxW, maxH, start, maxLines = 3) => { let fs = start; let lines; do { g.font = font(fs); lines = wrap(text, maxW); fs *= 0.93; } while ((lines.length > maxLines || lines.length * fs * 1.12 > maxH || Math.max(...lines.map((l) => g.measureText(l).width)) > maxW) && fs > 12 * u); return { fs: fs / 0.93, lines }; };
  const top = phone ? H * 0.235 : 60 * u; const bottom = H - (phone ? H * 0.035 : 50 * u); const side = 34 * u;
  const n = v.length; const cols = phone ? 2 : n <= 4 ? 2 : 3; const band = n ? 170 * u : 0;
  const rowsL = []; let cur = [];
  v.forEach((x, i) => { if (vbLook(x) === 'pass') { if (cur.length) rowsL.push({ it: cur, w: 1 }); rowsL.push({ it: [i], w: 0.72 }); cur = []; } else { cur.push(i); if (cur.length === cols) { rowsL.push({ it: cur, w: 1 }); cur = []; } } });
  if (cur.length) rowsL.push({ it: cur, w: 1 });
  const above = Math.ceil(rowsL.length / 2); const sumW = rowsL.reduce((a, r) => a + r.w, 0) || 1;
  const cw = (W - side * 2) / cols; const uh = Math.min((bottom - top - band) / sumW, cw * 1.3);
  const used = uh * sumW + band; const y0 = phone ? top : top + Math.max(0, (bottom - top - used) / 2);
  const ims = await Promise.all(v.map((x) => (x.kind === 'pic' ? load(x.src || `./vb/${x.pic}.jpg`) : null)));
  const PINS = ['#c9ced2', '#d8c9a8', '#b9c7d3', '#d9bfc0']; const INK = '#1f2f4a';
  let y = y0; let bandY = y0;
  rowsL.forEach((row, r) => {
    if (r === above) { bandY = y + band / 2; y += band; }
    const rh = uh * row.w;
    row.it.forEach((i, k) => {
      const x = v[i]; const look = vbLook(x); const wide = look === 'pass';
      const cx = wide ? W / 2 + (sr(i, 11) - 0.5) * 20 * u : side + (W - side * 2) * ((k + 0.5) / row.it.length) + (sr(i, 11) - 0.5) * cw * 0.08;
      const cy = y + rh / 2 + (sr(i, 12) - 0.5) * rh * 0.07; const rot = (sr(i, 13) - 0.5) * (wide ? 0.05 : 0.15); const bw = cw * (row.it.length === 1 && !wide ? 1.25 : 0.96); const bh = rh * 1.02;
      g.save(); g.translate(cx, cy); g.rotate(rot);
      const text = tx(x.kind === 'word' ? x.text : x.cap);
      if (look === 'pass') { // a boarding pass across the board
        const w = Math.min(W - side * 2.4, cw * 1.9); const h = rh * 0.9;
        paper(w, h, '#f6f3ec', () => { g.fillStyle = '#cfe0f1'; g.fillRect(-w / 2, -h / 2, w, h * 0.24); g.fillStyle = INK; g.textAlign = 'left'; g.font = `800 ${h * 0.13}px ${disp}`; g.fillText('BOARDING PASS', -w / 2 + h * 0.16, -h / 2 + h * 0.17);
          const f = fit(text.toUpperCase(), (fs) => `800 ${fs}px ${disp}`, w * 0.68, h * 0.5, h * 0.36, 2); g.font = `800 ${f.fs}px ${disp}`; f.lines.forEach((l, q) => g.fillText(l, -w / 2 + h * 0.16, h * 0.08 + (q - (f.lines.length - 1) / 2) * f.fs * 1.05 + f.fs * 0.3));
          g.strokeStyle = 'rgba(31,47,74,.5)'; g.setLineDash([8 * u, 8 * u]); g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(w * 0.33, -h / 2); g.lineTo(w * 0.33, h / 2); g.stroke(); g.setLineDash([]);
          g.fillStyle = INK; for (let q = 0; q < 16; q += 1) g.fillRect(w * 0.37 + q * w * 0.0065 * 1.1, -h * 0.28, w * 0.0065 * (q % 3 ? 0.5 : 0.9), h * 0.56);
          g.save(); g.translate(-w / 2 + h * 0.5, h * 0.36); g.rotate(-0.12); g.font = `${h * 0.22}px sans-serif`; g.fillText('✈', 0, 0); g.restore(); });
        pin(0, -h / 2 + 4 * u, PINS[i % 4]);
      } else if (look === 'stat') { // a big-number card with a red underline
        const w = Math.min(bw, bh * 1.9); const h = Math.min(bh * 0.82, w * 0.62);
        paper(w, h, '#f4f1ea', () => { g.fillStyle = '#6b7178'; g.textAlign = 'left'; g.font = `800 ${h * 0.12}px ${disp}`; g.fillText('MY 2027 GOAL', -w / 2 + w * 0.07, -h / 2 + h * 0.22);
          const f = fit(text, (fs) => `800 ${fs}px ${disp}`, w * 0.86, h * 0.52, h * 0.4, 2); g.fillStyle = '#16181b'; g.font = `800 ${f.fs}px ${disp}`; f.lines.forEach((l, q) => g.fillText(l, -w / 2 + w * 0.07, h * 0.1 + (q - (f.lines.length - 1) / 2) * f.fs * 1.05 + f.fs * 0.3));
          g.strokeStyle = '#d8453a'; g.lineWidth = 6 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(-w / 2 + w * 0.07, h * 0.38); g.quadraticCurveTo(-w * 0.1, h * 0.33, w * 0.12, h * 0.38); g.stroke(); });
        pin(0, -h / 2 + 6 * u, PINS[i % 4]);
      } else if (look === 'torn') { // a torn strip of paper with handwriting
        const w = Math.min(bw, bh * 2.2); const h = Math.min(bh * 0.62, w * 0.5);
        torn(w, h, '#f1ead9', () => { const f = fit(text, (fs) => `700 ${fs}px ${hand}`, w * 0.84, h * 0.74, h * 0.4, 2); g.fillStyle = '#2b3033'; g.textAlign = 'center'; g.font = `700 ${f.fs}px ${hand}`; f.lines.forEach((l, q) => g.fillText(l, 0, (q - (f.lines.length - 1) / 2) * f.fs * 1.1 + f.fs * 0.33)); });
        pin(0, -h / 2 + 8 * u, PINS[i % 4]);
      } else if (x.kind === 'word') { // a handwritten sticky note with a curled corner
        const w = Math.min(bw * 0.94, bh * 1.3); const h = Math.min(bh * 0.9, w * 0.84);
        paper(w, h, VB_NOTE[x.tone] || VB_NOTE.gold, () => { const f = fit(text, (fs) => `700 ${fs}px ${hand}`, w * 0.82, h * 0.72, h * 0.27, 4); g.fillStyle = '#2b3033'; g.textAlign = 'center'; g.font = `700 ${f.fs}px ${hand}`; f.lines.forEach((l, q) => g.fillText(l, 0, (q - (f.lines.length - 1) / 2) * f.fs * 1.16 + f.fs * 0.36));
          g.fillStyle = 'rgba(0,0,0,.1)'; g.beginPath(); g.moveTo(w / 2, h / 2 - h * 0.2); g.lineTo(w / 2, h / 2); g.lineTo(w / 2 - h * 0.2, h / 2); g.closePath(); g.fill(); });
        pin(0, -h / 2 + 14 * u, PINS[i % 4]);
      } else if (look === 'ticket') {
        const w = Math.min(bw, bh * 1.8); const h = Math.min(bh * 0.86, w * 0.6);
        paper(w, h, '#f3ecdf', () => { if (ims[i]) cover(ims[i], -w / 2 + h * 0.08, -h / 2 + h * 0.08, w * 0.56, h * 0.84); g.strokeStyle = 'rgba(60,60,60,.45)'; g.setLineDash([7 * u, 7 * u]); g.lineWidth = 2 * u; g.beginPath(); g.moveTo(w * 0.12, -h / 2); g.lineTo(w * 0.12, h / 2); g.stroke(); g.setLineDash([]);
          g.fillStyle = '#7d6a55'; g.textAlign = 'center'; g.font = `800 ${h * 0.1}px ${disp}`; g.fillText('ADMIT ONE', w * 0.31, -h * 0.26); const f = fit(text || '2027', (fs) => `700 ${fs}px ${hand}`, w * 0.3, h * 0.5, h * 0.2, 3); g.fillStyle = '#2b3033'; g.font = `700 ${f.fs}px ${hand}`; f.lines.forEach((l, q) => g.fillText(l, w * 0.31, -h * 0.02 + q * f.fs * 1.1)); });
        pin(-w / 2 + 24 * u, -h / 2 + 20 * u, PINS[i % 4]);
      } else if (look === 'sticker') { // a cut-out sticker: rounded picture with a thick white edge
        const w = Math.min(bw * 0.94, bh * 1.3); const h = Math.min(bh * 0.96, w * 0.98); const b = w * 0.045; const ph = h - b * 2 - (text ? h * 0.13 : 0);
        g.save(); g.shadowColor = 'rgba(20,28,34,.38)'; g.shadowBlur = 22 * u; g.shadowOffsetX = 7 * u; g.shadowOffsetY = 13 * u; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * 0.1); g.fill(); g.restore();
        g.save(); g.beginPath(); g.roundRect(-w / 2 + b, -h / 2 + b, w - b * 2, ph, w * 0.07); g.clip(); if (ims[i]) cover(ims[i], -w / 2 + b, -h / 2 + b, w - b * 2, ph); g.restore();
        if (text) { const f = fit(text, (fs) => `700 ${fs}px ${hand}`, w * 0.86, h * 0.12, h * 0.1, 1); g.fillStyle = '#2b3033'; g.textAlign = 'center'; g.font = `700 ${f.fs}px ${hand}`; g.fillText(f.lines[0], 0, h / 2 - h * 0.035); }
        pin(w * 0.22, -h / 2 + 6 * u, '#d8453a');
      } else { // a Polaroid with a handwritten line under the photo
        const w = Math.min(bw, bh * 1.2); const h = Math.min(bh, w * 1.18); const b = w * 0.055; const pH = h - b - h * 0.17;
        paper(w, h, '#fbfaf6', () => { if (ims[i]) cover(ims[i], -w / 2 + b, -h / 2 + b, w - b * 2, pH); else { g.fillStyle = '#d9dde0'; g.fillRect(-w / 2 + b, -h / 2 + b, w - b * 2, pH); }
          if (text) { const f = fit(text, (fs) => `700 ${fs}px ${hand}`, w * 0.88, h * 0.12, h * 0.1, 1); g.fillStyle = '#2b3033'; g.textAlign = 'center'; g.font = `700 ${f.fs}px ${hand}`; g.fillText(f.lines[0], 0, h / 2 - h * 0.05); } });
        pin(0, -h / 2 + 14 * u, PINS[i % 4]);
      }
      g.restore();
    });
    y += rh;
  });
  if (rowsL.length <= above) bandY = y + band / 2;
  // "2027" on a torn paper cutout in the middle, drawn last so it sits on top
  g.save(); g.translate(W / 2, n ? bandY : (top + bottom) / 2); g.rotate(-0.035); const pw = 400 * u; const ph2 = 150 * u;
  torn(pw, ph2, '#f4ecd8', () => { g.fillStyle = INK; g.textAlign = 'center'; g.font = `700 ${128 * u}px Georgia, 'Times New Roman', serif`; g.fillText('2027', 0, 44 * u); });
  pin(0, -ph2 / 2 + 10 * u, '#d8453a'); g.restore();
  vbShow(cv);
}
async function vbExport() {
  return vbSteel(state.vbFmt);
  // eslint-disable-next-line no-unreachable
  if (state.vbFmt !== 'board') return vbPoster(state.vbFmt);
  if (vbStyle() === 'sky') return vbExportSky();
  const v = vision();
  const W = 1080; const pad = 56; const gap = 22; const cols = v.length <= 4 ? 2 : 3;
  const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
  const hOf = (x, i) => (x.kind === 'word' ? cw * 0.7 : cw * [1, 1.25, 0.85][i % 3]);
  const colY = Array(cols).fill(250); const spots = [];
  v.forEach((x, i) => { const c = colY.indexOf(Math.min(...colY)); spots.push({ x: pad + c * (cw + gap), y: colY[c], h: hOf(x, i) }); colY[c] += hOf(x, i) + gap; });
  const H = Math.max(...colY) + 110;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  g.fillStyle = '#fbf8ee'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#0b4a24'; g.fillRect(0, 0, W, 190);
  g.fillStyle = '#ffc41a'; g.beginPath(); g.moveTo(0, 190); g.lineTo(W, 160); g.lineTo(W, 172); g.lineTo(0, 202); g.fill();
  await document.fonts?.ready;
  const disp = getComputedStyle(document.documentElement).getPropertyValue('--font-display');
  const body = getComputedStyle(document.documentElement).getPropertyValue('--font-body');
  g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = `800 84px ${disp}`; g.fillText(t('vb.title').toUpperCase(), pad, 118);
  g.fillStyle = '#ffc41a'; g.font = `800 34px ${disp}`; g.fillText(`${userName()} · 2027`, pad, 160);
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const TONE = { gold: ['#ffc41a', '#0b4a24'], emerald: ['#0b4a24', '#fff'], coral: ['#e2553f', '#fff'], violet: ['#7a4fd0', '#fff'], ivory: ['#f1ebd6', '#0b4a24'] };
  const round = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  for (let i = 0; i < v.length; i += 1) {
    const x = v[i]; const s = spots[i];
    g.save(); g.shadowColor = 'rgba(6,51,26,.22)'; g.shadowBlur = 18; g.shadowOffsetY = 8; g.fillStyle = '#fff'; round(s.x, s.y, cw, s.h, 22); g.fill(); g.restore();
    if (x.kind === 'word') {
      const [bg, fg] = TONE[x.tone] || TONE.gold;
      g.fillStyle = bg; round(s.x, s.y, cw, s.h, 22); g.fill();
      g.fillStyle = fg; g.font = `800 ${cols === 2 ? 52 : 38}px ${disp}`; g.textAlign = 'center';
      const words = tx(x.text).toUpperCase().split(/\s+/); const lines = []; let line = '';
      words.forEach((w) => { const tryLine = line ? `${line} ${w}` : w; if (g.measureText(tryLine).width > cw - 44 && line) { lines.push(line); line = w; } else line = tryLine; }); lines.push(line);
      const lh = cols === 2 ? 56 : 42; lines.forEach((l, k) => g.fillText(l, s.x + cw / 2, s.y + s.h / 2 - ((lines.length - 1) * lh) / 2 + k * lh + 14));
      g.textAlign = 'left';
    } else {
      const im = await load(vbSrc(x));
      if (im) { g.save(); round(s.x + 10, s.y + 10, cw - 20, s.h - 20, 14); g.clip(); const r = Math.max((cw - 20) / im.width, (s.h - 20) / im.height); g.drawImage(im, s.x + 10 + (cw - 20 - im.width * r) / 2, s.y + 10 + (s.h - 20 - im.height * r) / 2, im.width * r, im.height * r); g.restore(); }
      if (x.cap) { g.fillStyle = 'rgba(6,51,26,.78)'; round(s.x + 20, s.y + s.h - 66, cw - 40, 44, 10); g.fill(); g.fillStyle = '#fff'; g.font = `700 24px ${body}`; g.textAlign = 'center'; g.fillText(tx(x.cap), s.x + cw / 2, s.y + s.h - 36, cw - 60); g.textAlign = 'left'; }
    }
  }
  g.fillStyle = '#44523f'; g.font = `700 26px ${body}`; g.fillText("MAGIC 365 · Let's create magic", pad, H - 44);
  vbShow(cv);
}
function vbPhoto(e) { // pictures from the phone, made smaller so the board stays light
  const files = [...e.target.files].filter((f) => /^image\//.test(f.type)).slice(0, VB_MAX - vision().length);
  e.target.value = '';
  files.forEach((f) => { const rd = new FileReader(); rd.onload = () => { const im = new Image(); im.onload = () => { const r = Math.min(1, 900 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * r); c.height = Math.round(im.height * r); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); vision().push({ id: `v${Date.now()}${Math.random().toString(36).slice(2, 5)}`, kind: 'pic', src: c.toDataURL('image/jpeg', 0.82), cap: '' }); state.sheet = null; render(); }; im.src = rd.result; }; rd.readAsDataURL(f); });
}

// ---------- weekly reflection: the week at a glance and two short answers ----------
function weekFacts(today) {
  const days = weekOf(today).filter((x) => x <= today);
  let want = 0; let got = 0;
  liveHabits().forEach((h) => days.forEach((x) => { if (plannedOn(h, x)) { want += 1; if (h.logs[x] === 'done') got += 1; } }));
  const week = weekOf(today);
  return {
    week,
    habits: want ? Math.min(100, Math.round((got / want) * 100)) : 0,
    tasks: state.data.tasks.filter((x) => x.done && x.due >= week[0] && x.due <= week[6]).length,
    goals: activeGoals().filter((g) => g.moved).length,
    wins: week.flatMap((x) => (state.data.reflections[x]?.wins || []).map(tx)),
  };
}
const reviewOf = (week) => (state.data.reviews[week[0]] ||= { worked: '', next: '' });
// The week on screen: this week, or an earlier one opened from "Earlier weeks" (looked at from its Sunday).
const reviewDay = () => (state.reviewWeek && state.reviewWeek < weekOf(todayISO())[0] ? isoOf(stampOf(state.reviewWeek) + 6) : todayISO());
const pastWeeks = () => { // Mondays of the finished weeks since the session, newest first
  const first = stampOf(weekOf(event.startsAt.slice(0, 10))[0]);
  const out = [];
  for (let m = stampOf(weekOf(todayISO())[0]) - 7; m >= first; m -= 7) out.push(isoOf(m));
  return out;
};
const weekName = (week) => `${dayLabel(week[0], { day: 'numeric', month: 'short' })} – ${dayLabel(week[6], { day: 'numeric', month: 'short' })}`;
function reviewView() {
  const today = reviewDay();
  const past = today !== todayISO();
  const f = weekFacts(today);
  const r = reviewOf(f.week);
  const tile = (n, label) => `<div class="card rtile"><b class="display">${n}</b><span>${esc(label)}</span></div>`;
  const habits = liveHabits().filter((h) => !h.paused).map((h) => `<li class="rhab"><span>${esc(gt(h, 'name'))}</span>${weekMarks(h, today)}</li>`).join('');
  const q = (k) => `<div class="field"><label for="rv-${k}">${esc(t(`rv.${k}`))}</label><textarea id="rv-${k}" data-vfield="${k}" maxlength="280" rows="2" placeholder="${esc(t('rv.ph'))}">${esc(r[k])}</textarea></div>`;
  return `
    <header class="hero hero--slim">
      <div class="nbar"><button type="button" class="back" data-act="review-back">${icon('back')}${esc(t(past ? 'rv.thisweek' : 'tab.home'))}</button></div>
      <div class="md__head">
        <h1 class="display soon__title">${esc(t('rev.title'))}</h1>
        <span class="sticker">${esc(weekName(f.week))}</span>
      </div>
    </header>
    <div class="body">
      <section>
        ${secHead(t('rv.week'))}
        <div class="rtiles ${past ? 'rtiles--two' : ''}">${tile(`${f.habits}%`, t('rv.habits'))}${tile(f.tasks, t('rv.tasks'))}${past ? '' : tile(f.goals, t('rv.goals'))}</div>
      </section>
      ${habits ? `<section>${secHead(t('tab.habits'))}<div class="card"><ul class="rows">${habits}</ul></div></section>` : ''}
      <section>
        ${secHead(t('rv.ach'))}
        <div class="card win"><div class="win__col">${f.wins.length ? f.wins.map((w) => `<p class="rwin">${spark()}<span>${esc(w)}</span></p>`).join('') : `<p>${esc(t(past ? 'rv.ach.nonepast' : 'rv.ach.none'))}</p>`}</div></div>
      </section>
      <section>
        <form class="card pad gform" data-form="review">
          ${q('worked')}${q('next')}
          <button class="btn" type="submit">${esc(t('rv.save'))}</button>
          ${past || LIVE ? '' : `<button type="button" class="btn btn--quiet" data-act="review-send">${icon('send')}${esc(t('rv.send'))}</button>`}
        </form>
      </section>
      ${past ? '' : `<section><button type="button" class="card review review--year" data-act="year-open"><span class="review__col"><span class="eyebrow">${esc(t('yr.eyebrow'))}</span><b>${esc(t('yr.card'))}</b><span>${esc(t('yr.card.text'))}</span></span>${icon('go')}</button></section>`}
      ${past || !pastWeeks().length ? '' : (() => {
        // Earlier weeks are kept by month: a grid of the year's months, then that month's weeks.
        const monthOf = (mon) => isoOf(stampOf(mon) + 6).slice(0, 7); // a week belongs to the month it ends in
        const weeks = pastWeeks();
        const year = todayISO().slice(0, 4);
        const open = state.reviewMonth && weeks.some((w) => monthOf(w) === state.reviewMonth) ? state.reviewMonth : null;
        const tiles = Array.from({ length: 12 }, (_, i) => {
          const m = `${year}-${String(i + 1).padStart(2, '0')}`;
          const n = weeks.filter((w) => monthOf(w) === m).length;
          return `<button type="button" class="rmonth" data-act="review-month" data-month="${m}" aria-pressed="${open === m}" ${n ? '' : 'disabled'}><b>${esc(dayLabel(`${m}-01`, { month: 'short' }))}</b><span>${n ? esc(t('rv.weeks', { n })) : '–'}</span></button>`;
        }).join('');
        const rows = open ? weeks.filter((w) => monthOf(w) === open).map((mon) => {
          const w = weekFacts(isoOf(stampOf(mon) + 6)); const saved = state.data.reviews[mon];
          const line = saved && (saved.worked.trim() || saved.next.trim());
          return `<li><button type="button" class="row rpast" data-act="review-week" data-week="${mon}"><span class="row__text">${esc(weekName(w.week))}<span class="row__sub">${esc(line || t('rv.past.sub', { h: w.habits, t: w.tasks }))}</span></span>${icon('chev')}</button></li>`;
        }).join('') : '';
        return `<section>
        ${secHead(t('rv.past'))}
        <div class="rmonths">${tiles}</div>
        ${open ? `<div class="card rmonth__list"><ul class="rows rows--clip">${rows}</ul></div>` : `<p class="hint hint--sm">${esc(t('rv.month.hint'))}</p>`}
      </section>`;
      })()}
    </div>`;
}

// ---------- monthly review: the year as twelve cards, and each month at a glance ----------
const MONTH_SKY = [['#1d3b6a', '#f2a65a'], ['#5b2a86', '#ff9aa2'], ['#0b6b4f', '#ffd75a'], ['#c2410c', '#ffe08a'], ['#0e7490', '#fde68a'], ['#1f6fd6', '#fff3c9'], ['#166534', '#bef264'], ['#9a3412', '#fdba74'], ['#7a4fd0', '#fbcfe8'], ['#b45309', '#fde047'], ['#334155', '#fca5a5'], ['#0b4a24', '#ffc41a']];
function monthArt(i) { // a small scene per month, drawn here (no pictures to load); each month has its own sky
  const [a, b] = MONTH_SKY[i]; const sx = 150 + ((i * 37) % 110); const sy = 26 + ((i * 13) % 22);
  const stars = Array.from({ length: 9 }, (_, k) => `<circle cx="${(k * 53 + i * 29) % 320}" cy="${(k * 17 + i * 7) % 50 + 4}" r="${k % 3 ? 0.9 : 1.4}" fill="#fff" opacity=".7"/>`).join('');
  return `<svg class="mart" viewBox="0 0 320 110" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="ms${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="mg${i}"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
    <rect width="320" height="110" fill="url(#ms${i})"/>${stars}<circle cx="${sx}" cy="${sy + 22}" r="42" fill="url(#mg${i})"/><circle cx="${sx}" cy="${sy + 22}" r="15" fill="#fffbe6"/>
    <path d="M0 78 Q60 ${56 + (i % 4) * 4} 120 74 T240 70 T320 76 V110 H0z" fill="${a}" opacity=".55"/><path d="M0 90 Q80 ${74 + (i % 3) * 5} 170 88 T320 84 V110 H0z" fill="${a}" opacity=".9"/></svg>`;
}
function monthFacts(m) { // counts only, from what the person entered; nothing here leaves the phone
  const today = todayISO(); const i = Number(m.slice(5)) - 1;
  const firstDay = event.startsAt.slice(0, 10);
  if (m > today.slice(0, 7) || m < firstDay.slice(0, 7)) {
    if (!state.yearDemo || m < firstDay.slice(0, 7)) return { m, i, state: 'ahead' };
    const k = (i * 7 + 3) % 11; // sample numbers for the preview, clearly marked
    return { m, i, state: 'sample', habits: 58 + k * 3, tasks: 18 + k * 2, goalsMoved: 2 + (k % 4), goalsDone: k % 3 === 0 ? 1 : 0, steps: 3 + (k % 5), wins: [], winCount: 1 + (k % 4), days: 18 + k, weeks: [] };
  }
  const days = []; for (let d = stampOf(`${m}-01`); isoOf(d).slice(0, 7) === m && isoOf(d) <= today; d += 1) days.push(isoOf(d));
  let want = 0; let got = 0; let active = 0;
  const tasksDone = state.data.tasks.filter((x) => x.done && (x.doneAt || x.due || '').slice(0, 7) === m);
  days.forEach((x) => { let any = tasksDone.some((k) => (k.doneAt || k.due) === x); liveHabits().forEach((h) => { if (plannedOn(h, x)) { want += 1; if (h.logs[x] === 'done') { got += 1; any = true; } } }); if (any) active += 1; });
  const cur = m === today.slice(0, 7); const goals = activeGoals();
  const wins = days.flatMap((x) => (state.data.reflections[x]?.wins || []).map(tx));
  const weeks = [...new Set(days.map((x) => weekOf(x)[0]))].map((mon) => { const end = isoOf(Math.min(stampOf(mon) + 6, stampOf(today))); return { mon, f: weekFacts(end) }; });
  return { m, i, state: cur ? 'now' : 'past', habits: want ? Math.round((got / want) * 100) : 0, tasks: tasksDone.length,
    goalsMoved: cur ? goals.filter((g) => g.moved).length : 0, goalsDone: cur ? goals.filter((g) => g.milestones.length && g.milestones.every((x) => x.done)).length : 0,
    steps: cur ? goals.reduce((a, g) => a + g.milestones.filter((x) => x.done).length, 0) : 0, wins, winCount: wins.length, days: active, weeks };
}
const monthsOfYear = () => { const y = event.startsAt.slice(0, 4); return Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`); };
function yearView() {
  const y = event.startsAt.slice(0, 4);
  const cards = monthsOfYear().map((m) => { const f = monthFacts(m); const name = dayLabel(`${m}-01`, { month: 'short' });
    const line = (k, v) => `<li><span>${esc(t(k))}</span><b>${v}</b></li>`;
    const open = f.state !== 'ahead';
    return `<button type="button" class="mcard mcard--${f.state}" ${open ? `data-act="month-open" data-month="${m}"` : 'disabled'}>${monthArt(f.i)}
      <span class="mcard__body"><span class="mcard__top"><b class="display">${esc(name)}</b>${f.state === 'now' ? `<i class="mtag mtag--now">${esc(t('yr.now'))}</i>` : f.state === 'sample' ? `<i class="mtag">${esc(t('yr.sample'))}</i>` : f.state === 'past' ? `<i class="mtag mtag--done">${icon('check')}</i>` : ''}</span>
      ${open ? `<ul class="mcard__list">${line('rv.tasks', f.tasks)}${line('rv.habits', `${f.habits}%`)}${line('yr.goals', f.goalsMoved)}${line('yr.wins', f.winCount)}</ul>` : `<span class="mcard__soon">${esc(t('yr.ahead'))}</span>`}</span></button>`; }).join('');
  return `
    <header class="hero hero--slim">
      <div class="nbar"><button type="button" class="back" data-act="year-back">${icon('back')}${esc(t('tab.home'))}</button></div>
      <div class="md__head"><h1 class="display soon__title">${esc(t('yr.title', { y }))}</h1></div>
    </header>
    <div class="body">
      <p class="hint">${esc(t('yr.lead'))}</p>
      <div class="mgrid">${cards}</div>
      <button type="button" class="chipbtn mdemo" data-act="year-demo" aria-pressed="${state.yearDemo}">${esc(t(state.yearDemo ? 'yr.demo.off' : 'yr.demo.on'))}</button>
      <p class="hint hint--sm">${icon('lock')} ${esc(t('yr.private'))}</p>
    </div>`;
}
function monthView() {
  const f = monthFacts(state.month); const name = dayLabel(`${state.month}-01`, { month: 'long', year: 'numeric' });
  const tile = (ic, tone, v, k) => `<div class="card mstat mstat--${tone}"><span class="mstat__ic">${icon(ic)}</span><b class="display">${v}</b><span>${esc(t(k))}</span></div>`;
  const top = Math.max(1, ...f.weeks.map((w) => w.f.tasks));
  const weeks = f.weeks.map((w, n) => `<li><button type="button" class="mweek" data-act="month-week" data-week="${w.mon}"><span class="mweek__name"><b>${esc(t('mo.week', { n: n + 1 }))}</b><small>${esc(weekName(w.f.week))}</small></span><span class="mweek__bars"><span><i style="width:${w.f.habits}%"></i></span><span class="is-task"><i style="width:${Math.round((w.f.tasks / top) * 100)}%"></i></span></span><span class="mweek__num"><b>${w.f.habits}%</b><small>${esc(t('mo.done', { n: w.f.tasks }))}</small></span></button></li>`).join('');
  return `
    <header class="hero hero--slim mhero">${monthArt(f.i)}
      <div class="nbar"><button type="button" class="back" data-act="month-back">${icon('back')}${esc(t('yr.back'))}</button></div>
      <div class="md__head"><h1 class="display soon__title">${esc(name)}</h1>${f.state === 'sample' ? `<span class="sticker">${esc(t('yr.sample'))}</span>` : f.state === 'now' ? `<span class="sticker">${esc(t('yr.now'))}</span>` : ''}</div>
    </header>
    <div class="body">
      <section>${secHead(t('mo.glance'))}
        <div class="mstats">${tile('check', 'blue', f.tasks, 'rv.tasks')}${tile('habits', 'green', `${f.habits}%`, 'rv.habits')}${tile('goals', 'violet', f.goalsMoved, 'yr.goals')}${tile('spark', 'gold', f.goalsDone, 'mo.goalsdone')}${tile('flag', 'coral', f.steps, 'mo.steps')}${tile('cal', 'saffron', f.days, 'mo.days')}</div>
      </section>
      ${f.weeks.length ? `<section>${secHead(t('mo.weeks'), t('mo.weeks.key'))}<div class="card"><ul class="rows mweeks">${weeks}</ul></div></section>` : ''}
      <section>${secHead(t('mo.ach'), String(f.winCount))}
        <div class="card win"><div class="win__col">${f.wins.length ? f.wins.map((w) => `<p class="rwin">${spark()}<span>${esc(w)}</span></p>`).join('') : `<p>${esc(t(f.state === 'sample' ? 'mo.sample' : 'mo.ach.none'))}</p>`}</div></div>
      </section>
      <p class="hint hint--sm">${icon('lock')} ${esc(t('yr.private'))}</p>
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
      <p class="gate__langs">${LANGS.map((l) => `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${esc(l.label)}</button>`).join('')}</p>
    </div>`;
}

// ---------- connect: two chats, like a messages app ----------
// Jitu bhaiya (private) and Community (everyone in MAGIC 365).
// Every place something is written says who will see it. No categories and no statuses.
const CHATS = ['jitu', 'community'];
const CHAT_ICON = { jitu: 'connect', community: 'people' };
const FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const FILE_MAX = 5 * 1024 * 1024;
const FILE_COUNT = 3;
// Jitu bhaiya's chat shows his real photo (jitu.jpg, cropped from the session portrait).
const chatPic = (id) => `<span class="chat__pic chat__pic--${id}">${id === 'jitu' ? '<img src="./jitu.jpg" alt="" width="48" height="48" />' : icon(CHAT_ICON[id])}</span>`;
const chat = (id) => state.data.conversations.find((c) => c.id === id);
const openConv = () => chat(state.convId);
const lastMsg = (c) => c.messages[c.messages.length - 1];
const unreadCount = () => feedBadge();
const chatName = (id) => t(id === 'community' ? 'cn.community' : `cn.${id}`);
const whoName = (from) => (from === 'me' ? t('cn.you') : from === 'jitu' ? t('cn.jitu') : tx(state.data.people[from]?.name || ''));
const announcements = () => chat('community').messages.filter((m) => m.announce);
const isoDay = (at) => isoOf(dayStamp(istParts(new Date(at))));
const clock = (at) => fmt(new Date(at), { hour: 'numeric', minute: '2-digit' });
const when = (at) => (isoDay(at) === todayISO() ? clock(at) : fmt(new Date(at), { day: 'numeric', month: 'short' }));
const fileSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const fileChip = (f, i = -1) => `<span class="filechip">${icon(f.kind === 'image' ? 'image' : 'note')}<span>${esc(f.name)}</span><small>${fileSize(f.size)}</small>${i >= 0 ? `<button type="button" data-act="msg-file-del" data-i="${i}" aria-label="${esc(t('msg.file.remove'))}">${icon('x')}</button>` : ''}</span>`;
const pendingFiles = (files) => (files.length ? `<div class="files">${files.map((f, i) => fileChip(f, i)).join('')}</div>` : '');

function chatRow(c) {
  const last = lastMsg(c);
  const text = last ? `${last.from === 'me' || c.id === 'community' ? `${whoName(last.from)}: ` : ''}${tx(last.announce ? last.title : last.body) || (last.files?.[0]?.name ?? '')}` : t(`cn.${c.id}.sub`);
  return `
    <button type="button" class="card chat ${c.unread ? 'is-unread' : ''}" data-act="conv-open" data-id="${c.id}">
      ${chatPic(c.id)}
      <span class="chat__main">
        <span class="chat__top"><b>${esc(chatName(c.id))}</b>${last ? `<time>${esc(when(last.at))}</time>` : ''}</span>
        <span class="chat__last">${esc(text)}</span>
      </span>
      ${c.unread ? `<i class="ucount">${Number(c.unread) > 9 ? '9+' : Number(c.unread)}</i>` : ''}
    </button>`;
}
// ---------- feed: everyone's progress and achievements; the only chat is with Jitu bhaiya ----------
// A post never names a goal or a habit: only numbers (4 of 5 habits, 35%), a streak, or an achievement the person wrote.
// People answer with one reaction and one ready-made cheer. There is no free comment box.
const REACTS = [['heart', '❤️'], ['clap', '👏'], ['fire', '🔥'], ['pray', '🙏'], ['strong', '💪']];
const CHEERS = ['great', 'keep', 'congrats', 'go'];
const feed = () => (state.data.feed ||= []);
const feedSeen = () => (state.data.feedSeen ||= []);
const feedLikes = () => (state.data.feedLikes ||= []); // reactions and cheers other people gave to my posts
const feedNew = () => feed().filter((x) => x.from !== 'me' && !feedSeen().includes(x.id)).length + feedLikes().filter((l) => !feedSeen().includes(l.id)).length;
const feedBadge = () => feedNew() + (chat('jitu').unread ? Number(chat('jitu').unread) || 1 : 0);
function feedVisit() { // opening the Feed reads it; what was new stays marked "New" until the person leaves
  if (state.view === 'today' && state.tab === 'connect' && !state.loading) {
    const fresh = [...feed().filter((x) => x.from !== 'me'), ...feedLikes()].map((x) => x.id).filter((id) => !feedSeen().includes(id));
    if (fresh.length) { state.feedFresh = [...(state.feedFresh || []), ...fresh]; feedSeen().push(...fresh); }
  } else if (state.feedFresh?.length) state.feedFresh = [];
}
function myStats() { // today's numbers only, never what the goals, habits or to-dos are
  const d = todayISO(); const hs = liveHabits().filter((h) => plannedOn(h, d) && h.logs[d] !== 'skip'); const ts = state.data.tasks.filter((x) => x.due === d || (!x.due && x.done && x.doneAt === d)); const gs = activeGoals();
  return { habits: [hs.filter((h) => h.logs[d] === 'done').length, hs.length], todo: [ts.filter((x) => x.done).length, ts.length], goals: gs.length ? Math.round(gs.reduce((n, g) => n + pct(g), 0) / gs.length) : 0, streak: state.data.streak || 1 };
}
const whoPic = (from) => (from === 'me' ? avatar('fav') : from === 'jitu' ? '<span class="fav fav--jitu"><img src="./jitu.jpg" alt="" /></span>' : `<span class="fav fav--${from}">${esc(whoName(from).slice(0, 1))}</span>`);
function statsCard(st) {
  const cell = (ic, label, val) => `<span class="fstat"><span class="fstat__ic">${icon(ic)}</span><b>${val}</b><small>${esc(label)}</small></span>`;
  return `<div class="fstats">${cell('habits', t('fd.habits'), `${st.habits[0]}/${st.habits[1]}`)}${cell('day', t('fd.todo'), `${st.todo[0]}/${st.todo[1]}`)}${cell('goals', t('fd.goals'), `${st.goals}%`)}${cell('spark', t('fd.streak'), st.streak)}</div>`;
}
// A reaction sends a little burst of the emoji floating up the screen, like hearts on a live video.
function floatEmojis(from, emoji) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = from.getBoundingClientRect(); const x0 = r.left + r.width / 2; const y0 = r.top;
  for (let i = 0; i < 14; i += 1) {
    const e = document.createElement('span'); e.className = 'femoji'; e.textContent = emoji; e.setAttribute('aria-hidden', 'true');
    const size = 20 + Math.random() * 20; const rise = 220 + Math.random() * 260; const dur = 1100 + Math.random() * 900;
    e.style.cssText = `left:${x0 - size / 2 + (Math.random() - 0.5) * 30}px;top:${y0 - size / 2}px;font-size:${size}px;--dx:${(Math.random() - 0.5) * 150}px;--dy:${-rise}px;--rot:${(Math.random() - 0.5) * 50}deg;animation-duration:${dur}ms;animation-delay:${i * 55}ms`;
    document.body.appendChild(e); setTimeout(() => e.remove(), dur + i * 55 + 80);
  }
}
function feedPost(x) {
  const mine = x.from === 'me'; const fresh = (state.feedFresh || []).includes(x.id); const open = state.feedCheer === x.id; const cheers = x.cheers || [];
  const body = x.kind === 'progress' ? `<p class="fpost__say">${esc(t('fd.progress'))}</p>${statsCard(x.stats)}`
    : x.kind === 'streak' ? `<div class="fbadge"><b>${x.n}</b><span>${esc(t('fd.streak.days'))}</span>${spark()}</div>`
    : x.kind === 'goal' ? `<p class="fpost__say">${esc(t('fd.goal', { n: x.pct }))}</p><div class="fbar"><i style="width:${x.pct}%"></i></div>`
    : `${x.body ? `<p class="fpost__text">${esc(tx(x.body))}</p>` : ''}${x.pic ? `<img class="fpost__img" src="./vb/${x.pic}.jpg" alt="" loading="lazy" />` : ''}${(x.files || []).filter((f) => f.thumb).map((f) => `<img class="fpost__img" src="${f.thumb}" alt="${esc(f.name)}" />`).join('')}`;
  const total = REACTS.reduce((n, [k]) => n + (x.reacts?.[k] || 0), 0);
  return `
    <li class="card fpost ${fresh ? 'is-new' : ''}" data-fid="${x.id}">
      <div class="fpost__head">${whoPic(x.from)}<span class="fpost__who"><b>${esc(whoName(x.from))}</b><time>${esc(when(x.at))}${x.kind === 'win' ? ` · ${esc(t('share.tag'))}` : ''}</time></span>${fresh ? `<span class="sticker fpost__new">${esc(t('fd.new'))}</span>` : x.sample ? `<span class="note__tag">${esc(t('msg.sample.post'))}</span>` : ''}</div>
      ${body}
      <div class="freacts" role="group" aria-label="${esc(t('fd.react'))}">${REACTS.map(([k, e]) => `<button type="button" data-act="feed-react" data-id="${x.id}" data-r="${k}" aria-pressed="${x.my === k}" ${mine ? 'disabled' : ''}><span>${e}</span>${x.reacts?.[k] ? `<b>${x.reacts[k]}</b>` : ''}</button>`).join('')}</div>
      <div class="fpost__foot"><span class="fpost__count">${total ? esc(t('fd.likes', { n: total })) : esc(t(mine ? 'fd.nolikes.me' : 'fd.nolikes'))}</span><button type="button" class="fcheerbtn" data-act="feed-cheer-open" data-id="${x.id}" aria-expanded="${open}">${icon('connect')}${cheers.length ? `<b>${cheers.length}</b>` : ''}<span>${esc(t(mine ? 'fd.cheers' : 'fd.cheer'))}</span></button></div>
      ${open ? `<div class="fcheers">${cheers.map((c) => `<p><b>${esc(whoName(c.from))}</b> ${esc(t(`fd.c.${c.k}`))}</p>`).join('')}${mine ? (cheers.length ? '' : `<p class="hint hint--sm">${esc(t('fd.cheers.none'))}</p>`) : `<div class="fchips">${CHEERS.map((k) => `<button type="button" data-act="feed-cheer" data-id="${x.id}" data-k="${k}" aria-pressed="${x.myCheer === k}">${esc(t(`fd.c.${k}`))}</button>`).join('')}</div>`}</div>` : ''}
    </li>`;
}
// An announcement in the Feed stays compact: the video opens on a tap.
function feedAnnounce(m) {
  return `
    <li class="card announce fann" data-mid="${m.id}">
      <span class="announce__top"><span class="sticker">${esc(t('msg.announce'))}</span>${m.sample ? `<span class="note__tag">${esc(t('note.sample'))}</span>` : ''}</span>
      <h3>${esc(tx(m.title))}</h3>
      <p>${esc(tx(m.body))}</p>
      ${m.video ? `<button type="button" class="jrow" data-act="video-open" data-mid="${m.id}"><span class="jrow__ic jrow__ic--vid">${icon('play')}</span><span class="jrow__text"><b>${esc(t('vid.label'))}</b><small>${esc(m.video.length || t('vid.play'))}</small></span>${icon('go')}</button>` : ''}
      <span class="bub__meta">${esc(t('cn.jitu'))} · <time>${esc(when(m.at))}</time></span>
    </li>`;
}
function connect() {
  const j = chat('jitu'); const stamp = (at) => new Date(at).getTime(); // newest first; of two at the same minute, the one posted later
  const items = [...announcements().map((m) => ({ at: stamp(m.at), i: -1, html: () => feedAnnounce(m) })), ...feed().map((x, i) => ({ at: stamp(x.at), i, html: () => feedPost(x) }))].sort((a, b) => b.at - a.at || b.i - a.i);
  return `
    <header class="hero">
      ${top('MAGIC 365', userName())}
      <div class="fhead"><h1 class="display soon__title">${esc(t('tab.connect'))}</h1><button type="button" class="frefresh ${state.feedBusy ? 'is-busy' : ''}" data-act="feed-refresh" aria-label="${esc(t('fd.refresh'))}">${icon('refresh')}<span>${esc(t('fd.refresh'))}</span></button></div>
      <p class="slots__text">${esc(t('cn.lead'))}</p>
    </header>
    <div class="body">
      <div class="nlist nlist--flat">${chatRow(j)}</div>
      <ol class="feed">${items.map((x) => x.html()).join('')}</ol>
      <p class="private">${icon('eye')}<span>${esc(t('fd.privacy'))}</span></p>
    </div>`;
}
// What the person can post: today's numbers, or an achievement in their own words with a photo.
function feedNewHtml() {
  return `<p class="hint">${esc(t('fd.new.hint'))}</p>
    <div class="card fprev"><div class="fpost__head">${whoPic('me')}<span class="fpost__who"><b>${esc(userName())}</b><time>${esc(t('hab.today'))}</time></span></div><p class="fpost__say">${esc(t('fd.progress'))}</p>${statsCard(myStats())}</div>
    <button type="button" class="btn" data-act="feed-post-progress">${icon('share')}${esc(t('fd.post.progress'))}</button>
    <button type="button" class="btn btn--quiet" data-act="feed-post-win">${icon('camera')}${esc(t('fd.post.win'))}</button>
    <button type="button" class="switchrow pp__row" data-act="feed-auto" aria-pressed="${Boolean(state.data.feedAuto)}">${icon('refresh')}<span>${esc(t('fd.auto'))}<small>${esc(t('fd.auto.sub'))}</small></span><i class="switch"></i></button>`;
}
function feedRefresh() { // in this preview "refresh" brings in the waiting sample posts and reactions; later it asks the server
  const d = state.data; const post = (d.feedPending || []).shift(); const like = (d.feedLikesPending || []).shift(); let n = 0;
  if (post) { feed().push({ ...post, at: now().toISOString() }); n += 1; if (post.kind === 'win') setTimeout(() => pushBanner(t('nt.win', { name: whoName(post.from) }), tx(post.body), 'tab:connect'), 1200); }
  if (like) { const x = feed().find((f) => f.id === like.post); if (x) { if (like.r) (x.reacts ||= {})[like.r] = (x.reacts[like.r] || 0) + 1; if (like.k) (x.cheers ||= []).push({ from: like.from, k: like.k }); feedLikes().push({ ...like, at: now().toISOString() }); n += 1; } }
  state.feedBusy = false; render(); toast(t(n ? 'fd.fresh.new' : 'fd.fresh.none', { n })); if (n) chime();
}

// One chat, oldest message first, with the writing box docked under it.
function bubble(m, c) {
  const files = m.files?.length ? `<div class="bub__files">${m.files.map((f) => (f.thumb ? `<img class="bub__img" src="${f.thumb}" width="${f.w}" height="${f.h}" alt="${esc(f.name)}" />` : fileChip(f))).join('')}</div>` : '';
  if (m.announce) {
    return `
    <li class="card announce" data-mid="${m.id}">
      <span class="announce__top"><span class="sticker">${esc(t('msg.announce'))}</span>${m.sample ? `<span class="note__tag">${esc(t('note.sample'))}</span>` : ''}</span>
      <h3>${esc(tx(m.title))}</h3>
      <p>${esc(tx(m.body))}</p>
      ${videoCard(m)}
      <span class="bub__meta">${esc(t('cn.jitu'))} · <time>${esc(clock(m.at))}</time></span>
    </li>`;
  }
  const mine = m.from === 'me';
  const cheer = c.id === 'community' && !mine
    ? `<button type="button" class="cheerbtn" data-act="cheer" data-id="${m.id}" aria-pressed="${Boolean(m.cheered)}" aria-label="${esc(t('cheer'))}">${icon('heart')}${m.cheers ? `<b>${m.cheers}</b>` : ''}</button>`
    : '';
  return `
    <li class="bub ${mine ? 'bub--me' : 'bub--them'}" data-mid="${m.id}">
      ${mine ? '' : `<span class="bub__who">${esc(whoName(m.from))}${m.sample ? `<span class="note__tag">${esc(t(c.id === 'community' ? 'msg.sample.post' : 'msg.sample'))}</span>` : ''}</span>`}
      ${m.win ? `<span class="bub__ref">${spark()}${esc(t('share.tag'))}</span>` : ''}
      ${m.goalId && state.data.goals.find((g) => g.id === m.goalId) ? `<span class="bub__ref">${icon('goals')}${esc(gt(state.data.goals.find((g) => g.id === m.goalId), 'title'))}</span>` : ''}
      ${m.body ? `<p>${esc(tx(m.body))}</p>` : ''}
      ${files}
      <span class="bub__meta">${cheer}<time>${esc(clock(m.at))}</time></span>
    </li>`;
}
function convView(c) {
  let day = '';
  const items = c.messages.map((m) => {
    const d = isoDay(m.at);
    const head = d !== day ? `<li class="thread__day">${esc(d === todayISO() ? t('hab.today') : shortDay(d))}</li>` : '';
    day = d;
    return head + bubble(m, c);
  }).join('');
  return `
    <header class="hero hero--slim">
      <div class="nbar"><button type="button" class="back" data-act="conv-back">${icon('back')}${esc(t('tab.connect'))}</button></div>
      <div class="conv__head">${chatPic(c.id)}<div><h1 class="conv__name">${esc(chatName(c.id))}</h1><p class="conv__to">${esc(t(`cn.${c.id}.sub`))}</p></div></div>
    </header>
    <div class="body body--thread">
      ${c.messages.length ? `<ol class="thread">${items}</ol>` : `<p class="card empty">${esc(t('cn.empty'))}</p>`}
      <p class="private">${icon('eye')}<span>${esc(t(`msg.privacy.${c.id}`))}</span></p>
    </div>`;
}
function composer() {
  const d = state.draft;
  const ph = t(state.convId === 'community' ? 'msg.ph.community' : 'msg.reply.ph');
  return `
    ${d.err ? `<p class="err" role="alert">${esc(t(d.err))}</p>` : ''}
    ${pendingFiles(d.files)}
    <div class="composer__row">
      <button type="button" class="composer__clip" data-act="msg-attach" aria-label="${esc(t('msg.attach'))}">${icon('clip')}</button>
      <textarea id="reply-input" data-dfield="text" rows="1" maxlength="2000" placeholder="${esc(ph)}" aria-label="${esc(ph)}">${esc(d.text)}</textarea>
      <button type="submit" class="composer__send" aria-label="${esc(t('msg.send.short'))}">${icon('send')}</button>
    </div>`;
}

// Share a win: Jitu bhaiya unless the person chooses the whole community.
function openMsgForm(text = '') {
  state.msgForm = { to: 'jitu', text, files: [], err: '', kept: Boolean(text) }; // kept: already in Home's list
  state.sheet = 'msg-form';
}
function msgFormHtml() {
  const f = state.msgForm;
  const to = (id, label) => `<button type="button" data-act="share-to" data-to="${id}" aria-pressed="${f.to === id}">${icon(CHAT_ICON[id])}<span>${esc(label)}</span></button>`;
  return `
    <form class="gform" data-form="msg" novalidate>
      <div class="field"><textarea id="mf-text" data-mfield="text" maxlength="2000" rows="4" placeholder="${esc(t('share.ph'))}" aria-label="${esc(t('share.ph'))}">${esc(f.text)}</textarea></div>
      ${pendingFiles(f.files)}
      <div><button type="button" class="btn btn--quiet btn--sm" data-act="msg-attach">${icon('clip')}${esc(t('msg.attach'))}</button></div>
      <div class="field"><span class="field__label">${esc(t('share.with'))}</span>
        <div class="shareto">${to('jitu', t('cn.jitu'))}${to('community', t('share.all'))}</div>
        <p class="hint hint--sm" id="share-hint">${esc(t(`share.${f.to}.d`))}</p></div>
      ${f.err ? `<p class="err" role="alert">${esc(t(f.err))}</p>` : ''}
      <button class="btn" type="submit">${icon('send')}${esc(t('share.send'))}</button>
    </form>`;
}

// In this preview nothing leaves the phone. Real delivery comes with the server.
function sendMessage(c, text, files, win = false) {
  const m = { id: `m${Date.now()}`, from: 'me', body: text, at: now().toISOString(), files, win };
  c.messages.push(m);
  return m;
}
function openChat(id) {
  state.convId = id;
  state.draft = { text: '', files: [], err: '' };
  state.toBottom = true;
  chat(id).unread = false; // opening a chat reads it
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
    // iPhone photos are often HEIC. Some pickers give them no type, so the name is checked too.
    const heic = /^image\/hei[cf]/.test(file.type) || /\.hei[cf]$/i.test(file.name);
    if (!FILE_TYPES.includes(file.type) && !heic) { target.err = 'msg.file.type'; continue; }
    if (file.size > FILE_MAX) { target.err = 'msg.file.size'; continue; }
    const kind = file.type === 'application/pdf' ? 'doc' : 'image';
    let pic = null;
    // A browser that cannot draw HEIC (Chrome on Android) still attaches it, shown by name; the server converts it.
    if (kind === 'image') { try { pic = await shrink(file, 480); } catch { if (!heic) { target.err = 'msg.file.type'; continue; } } }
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
  return ['home', 'goals', 'day', 'habits', 'connect'].filter((id) => !(LIVE && id === 'connect')).map((id) => `
    <button type="button" data-act="tab" data-tab="${id}" ${state.tab === id ? 'aria-current="page"' : ''}>${icon(id)}${id === 'connect' && unreadCount() ? `<i class="tabnum">${unreadCount() > 9 ? '9+' : unreadCount()}</i>` : ''}<span>${esc(t(`tab.${id}`))}</span></button>`).join('');
}

// ---------- sheets ----------
// ---------- notifications: what needs the person today, gathered from the rest of the app ----------
const notifSeen = () => (state.data.notifSeen ||= []);
function notifs() {
  const today = todayISO();
  const out = [];
  if (nudgeSet().on) { const n = dayNudge(); out.push({ id: n.id, ic: 'bell', title: n.title, text: n.text, when: n.when, go: n.go }); }
  const card = dayCard(); if (card) out.push({ id: `card-${card.id}`, ic: 'spark', title: t('dc.title'), text: t('nt.card'), when: clock(card.at), go: 'card' });
  state.data.conversations.forEach((c) => { // new messages from Jitu bhaiya
    if (!c.unread || c.id !== 'jitu') return;
    const last = c.messages.filter((m) => m.from !== 'me').at(-1);
    out.push({ id: `msg-${c.id}-${last?.id}`, ic: c.id === 'jitu' ? 'connect' : 'people', title: t(`cn.${c.id}`), text: t('nt.msgs', { n: Number(c.unread) }), when: last ? clock(last.at) : '', go: `chat:${c.id}` });
  });
  announcements().slice(-2).reverse().forEach((m) => out.push({ id: `ann-${m.id}`, grp: 'feed', ic: 'bell', title: t('msg.announce'), text: tx(m.title), when: shortDay(m.at.slice(0, 10)), go: 'tab:connect' }));
  // From the Feed: an achievement is told at once with its words; habits and goal progress come as one combined line every three hours.
  feed().filter((x) => x.from !== 'me' && x.kind === 'win').slice(-4).reverse().forEach((x) => out.push({ id: `fw-${x.id}`, grp: 'feed', ic: 'spark', title: t('nt.win', { name: whoName(x.from) }), text: tx(x.body) || t('nt.win.photo'), when: when(x.at), go: 'tab:connect' }));
  feedLikes().slice(-5).reverse().forEach((l) => out.push({ id: `fl-${l.id}`, grp: 'feed', ic: 'heart', title: l.r ? t('nt.like', { name: whoName(l.from), e: REACTS.find(([k]) => k === l.r)[1] }) : t('nt.cheer', { name: whoName(l.from) }), text: l.r ? t('nt.like.sub') : t(`fd.c.${l.k}`), when: when(l.at), go: 'tab:connect' }));
  (state.data.feedDigest || []).slice(-3).reverse().forEach((d) => out.push({ id: `fd-${d.id}`, grp: 'feed', ic: 'people', title: t('nt.digest'), text: `${t('nt.digest.h', { names: d.who.map(whoName).join(', '), n: d.more })}${d.goals ? ` ${t('nt.digest.g', { n: d.goals })}` : ''}`, when: when(d.at), go: 'tab:connect' }));
  state.data.tasks.filter((x) => !x.done && x.due === today && x.time).forEach((x) => out.push({ id: `task-${x.id}-${today}`, ic: 'day', title: t('nt.todo'), text: tx(x.title), when: timeOf(x), go: 'tab:day' }));
  liveHabits().filter((h) => h.remind && h.remindOn && plannedOn(h, today) && h.logs[today] !== 'done').forEach((h) => out.push({ id: `hab-${h.id}-${today}`, ic: 'habits', title: t('nt.habit'), text: gt(h, 'name'), when: clock(`${today}T${h.remind}:00+05:30`), go: 'tab:habits' }));
  activeGoals().forEach((g) => g.milestones.filter((m) => !m.done && m.due === today).forEach((m) => out.push({ id: `ms-${m.id}-${today}`, ic: 'goals', title: t('nt.step'), text: gt(m, 'text'), when: m.time ? clock(`${today}T${m.time}:00+05:30`) : '', go: 'tab:goals' })));
  if (wdOf(today) === 6 && !state.data.reviews[weekOf(today)[0]]) out.push({ id: `rev-${weekOf(today)[0]}`, ic: 'goals', title: t('rev.title'), text: t('nt.review'), when: '', go: 'review' });
  return out;
}
function notifsHtml() {
  const all = notifs();
  const fresh = state.notifNew || [];
  const part = (label, list) => (list.length ? `<section>${secHead(label)}<div class="card"><ul class="rows rows--clip ntlist">${list.map((n) => `
    <li><button type="button" class="row nt ${fresh.includes(n.id) ? 'is-new' : ''}" data-act="notif-go" data-go="${n.go}">
      <span class="nt__ic">${icon(n.ic)}</span>
      <span class="row__text"><span class="nt__top"><b>${esc(n.title)}</b>${n.when ? `<time>${esc(n.when)}</time>` : ''}</span><span class="row__sub nt__sub">${esc(n.text)}</span></span>
    </button></li>`).join('')}</ul></div></section>` : '');
  return all.length ? `${part(t('nt.grp.feed'), all.filter((n) => n.grp === 'feed'))}${part(t('nt.grp.day'), all.filter((n) => n.grp !== 'feed'))}<p class="hint hint--sm">${esc(t('nt.hint'))}</p>` : `<p class="card empty">${esc(t('nt.empty'))}</p>`;
}
// Notifications are a page of their own, opened from the bell.
function notifPage() {
  return `
    <header class="hero hero--slim">
      <div class="nbar"><button type="button" class="back" data-act="notifs-close">${icon('back')}${esc(t('nt.back'))}</button></div>
      <h1 class="display soon__title">${esc(t('nt.title'))}</h1>
    </header>
    <div class="body">${notifsHtml()}</div>`;
}
function sheetHtml() {
  const head = (title) => `<span class="sheet__grip"></span><div class="sheet__head"><h2 class="display sheet__title">${esc(title)}</h2><button type="button" class="sheet__x" data-act="close" aria-label="${esc(t('close'))}">${icon('x')}</button></div>`;
  if (state.sheet === 'quick') {
    const items = [['task', 'day', 'day'], ['habit', 'habits', 'habits'], ['goal', 'goals', 'goals'], ['msg', 'connect', 'connect']].filter(([k]) => !(LIVE && k === 'msg'));
    return `${head(t('quick.title'))}<ul class="quick">${items.map(([k, ic, tab]) => `
      <li><button type="button" data-act="quick" data-k="${k}" data-tab="${tab}">${icon(ic)}<span>${esc(t(`quick.${k}`))}</span>${icon('go', 'go')}</button></li>`).join('')}</ul>`;
  }
  if (state.sheet === 'ms-when') { const m = openMs(); if (!m) return ''; return `${head(t('ms.when'))}
    <p class="mw__text">${esc(gt(m, 'text'))}</p>
    <form class="gform" data-form="ms-when" novalidate>
      <div class="mw__row"><div class="field"><label for="mw-date">${esc(t('ms.date'))}</label><input id="mw-date" type="date" value="${esc(m.due || '')}" /></div><div class="field"><label for="mw-time">${esc(t('ms.time'))}</label><input id="mw-time" type="time" value="${esc(m.time || '')}" /></div></div>
      <p class="hint hint--sm">${esc(t('ms.hint'))}</p>
      <button class="btn" type="submit">${esc(t('focus.save'))}</button>
      ${m.due ? `<button type="button" class="link" data-act="ms-when-clear">${esc(t('ms.clear'))}</button>` : ''}
    </form>`; }
  if (state.sheet === 'privacy-hello') { // the promise in one screen: shown at the first opening, and always under the profile
    const list = (k, n, ic) => `<ul class="pp__list">${Array.from({ length: n }, (_, i) => `<li>${icon(ic)}<span>${esc(t(`pp.${k}.${i + 1}`))}</span></li>`).join('')}</ul>`;
    return `${head(t('pp.title'))}
      <p class="pp__lead">${esc(t('pp.lead'))}</p>
      <div class="pp__box pp__box--you"><h3>${icon('lock')}${esc(t('pp.you'))}</h3>${list('you', 6, 'check')}</div>
      <div class="pp__box pp__box--team"><h3>${icon('eye')}${esc(t('pp.team'))}</h3>${list('team', 5, 'eye')}</div>
      <div class="pp__box pp__box--never"><h3>${icon('heart')}${esc(t('pp.never'))}</h3>${list('never', 3, 'check')}</div>
      <button type="button" class="btn" data-act="close">${esc(t('pp.ok'))}</button>
      <button type="button" class="link pp__more" data-act="sheet" data-sheet="privacy">${esc(t('pp.full'))}</button>`;
  }
  if (state.sheet === 'privacy') return `${head(t('pp.full.title'))}
      <span class="note__tag pp__draft">Draft for the team's approval</span>
      ${Array.from({ length: 10 }, (_, i) => `<section class="pp__sec"><h3>${i + 1}. ${esc(t(`pp.f${i + 1}.t`))}</h3>${t(`pp.f${i + 1}.b`).split('\n').map((l) => (l.startsWith('- ') ? `<p class="pp__li">${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`)).join('')}</section>`).join('')}
      <button type="button" class="btn btn--quiet" data-act="sheet" data-sheet="privacy-hello">${icon('back')}${esc(t('pp.back'))}</button>`;
  if (state.sheet === 'feed-new') return `${head(t('fd.new.title'))}${feedNewHtml()}`;
  if (state.sheet === 'viz-music') { const g = vizGoal(); const cur = goalMood(g); const auto = AREA_MOOD[g.area] || 'calm';
    return `${head(t('viz.music.h'))}
      <p class="hint">${esc(t('viz.music.hint'))}</p>
      <button type="button" class="switchrow" data-act="viz-music-on" aria-pressed="${musicOn()}">${icon('music')}<span>${esc(t('viz.music.on'))}</span><i class="switch"></i></button>
      ${musicOn() ? `<div class="moods">${MOOD_KEYS.map((k) => `<button type="button" class="mood mood--${k} ${k === cur ? 'is-on' : ''}" data-act="viz-mood" data-mood="${k}" aria-pressed="${k === cur}"><span class="mood__dot">${k === cur ? '<span class="viz__eq"><i></i><i></i><i></i></span>' : icon('play')}</span><span class="mood__txt"><b>${esc(t(`viz.mood.${k}`))}</b><small>${esc(t(`viz.mood.${k}.d`))}${k === auto ? ` · ${esc(t('viz.music.auto', { area: areaName(g.area) }))}` : ''}</small></span>${k === cur ? icon('check') : ''}</button>`).join('')}</div>` : ''}
      <p class="hint hint--sm sndnote" id="snd-note" data-k="${soundState()}">${esc(t(`viz.snd.${soundState()}`))}</p>
      <button type="button" class="btn" data-act="close">${esc(t('viz.music.done'))}</button>`; }
  if (state.sheet === 'viz-pic') return `${head(t('viz.pic'))}
    <button type="button" class="btn" data-act="viz-photos">${icon('camera')}${esc(t('viz.photos'))}</button>
    <div class="vbgrid">${VB_LIB.map(([k]) => `<button type="button" data-act="viz-pick" data-pic="${k}" aria-label="${esc(k)}"><img src="./vb/${k}.jpg" alt="" loading="lazy" /></button>`).join('')}</div>
    <p class="hint hint--sm">${esc(t('vb.search.note'))}</p>
    ${goalPic(vizGoal()) ? `<button type="button" class="link" data-act="viz-nopic">${esc(t('viz.pic.none'))}</button>` : ''}`;
  if (state.sheet === 'card') return `${head(t('dc.title'))}${cardSection()}`;
  if (state.sheet === 'profile') {
    const u = state.data.user;
    return `${head(t('prof.title'))}
      <div class="prof">${avatar('avatar--lg')}<div><p class="prof__name">${esc(userName())}</p>${LIVE ? '' : `<p class="prof__city">${esc(t(u.cityKey))}</p>`}</div></div>
      <div class="photobtns"><button type="button" class="btn" data-act="camera">${icon('camera')}${esc(t('prof.camera'))}</button><button type="button" class="btn btn--quiet" data-act="photo">${icon('image')}${esc(t('prof.gallery'))}</button></div>
      <div><p class="eyebrow" style="margin-bottom:8px">${esc(t('prof.lang'))}</p>
        <div class="langs">${LANGS.map((l) => `<button type="button" data-act="lang" data-lang="${l.code}" aria-pressed="${state.lang === l.code}">${esc(l.label)}</button>`).join('')}</div></div>
      <div class="ngset" ${LIVE ? 'hidden' : ''}><p class="eyebrow" style="margin-bottom:8px">${esc(t('ng.set'))}</p>
        <button type="button" class="switchrow" data-act="ng-on" aria-pressed="${nudgeSet().on}">${icon('bell')}<span>${esc(t('ng.set.on'))}</span><i class="switch"></i></button>
        ${nudgeSet().on ? `<button type="button" class="switchrow" data-act="ng-sound" aria-pressed="${nudgeSet().sound}">${icon('play')}<span>${esc(t('ng.set.sound'))}</span><i class="switch"></i></button>
        <div class="ngset__time"><span>${esc(t('ng.set.time'))}</span><div class="areas">${NUDGE_TIMES.map((x) => `<button type="button" data-act="ng-time" data-time="${x}" aria-pressed="${nudgeSet().time === x}">${esc(clock(`2027-01-01T${x}:00+05:30`))}</button>`).join('')}</div></div>
        <button type="button" class="link" data-act="ng-test">${esc(t('ng.set.test'))}</button>` : ''}
        <p class="hint hint--sm">${esc(t('ng.set.note'))}</p></div>
      ${LIVE ? '' : `<button type="button" class="switchrow pp__row" data-act="sheet" data-sheet="privacy-hello">${icon('lock')}<span>${esc(t('pp.row'))}<small>${esc(t('pp.row.sub'))}</small></span>${icon('go')}</button>`}
      <dl class="kv">
        ${LIVE && !u.phone ? '' : `<div><dt>${esc(t('prof.whatsapp'))}</dt><dd>+91 ${esc(u.phone)}</dd></div>`}
        <div><dt>${esc(t('prof.access'))}</dt><dd>${esc(t('prof.accessVal'))}</dd></div>
      </dl>
      ${LIVE ? `<div class="testbox"><p>${icon('lock')} ${esc(t('live.note'))}</p><div class="testbox__row"><a class="link" href="../">${esc(t('live.back'))}</a></div></div>` : ''}
      ${TEST ? `<div class="testbox"><p><b>Test build.</b> Riya is a sample person. What you add stays on this phone only and is never sent to anyone.</p>
        <div class="testbox__row"><button type="button" class="link" data-act="test-controls">${document.documentElement.classList.contains('show-controls') ? 'Hide' : 'Show'} screen switcher</button><button type="button" class="link" data-act="test-reset">Reset test data</button></div></div>` : ''}`;
  }
  if (state.sheet === 'goal-form' && state.goalForm) return `${head(t(state.goalForm.id ? 'goal.edit' : 'form.new'))}${goalFormHtml()}`;
  if (state.sheet === 'habit-form' && state.habForm) return `${head(t(state.habForm.id ? 'hab.edit' : 'hform.new'))}${habitFormHtml()}`;
  if (state.sheet === 'msg-form' && state.msgForm) return `${head(t('share.title'))}${msgFormHtml()}`;
  if (state.sheet === 'area-names') return `${head(t('area.rename'))}
    <form class="gform" data-form="area-names" novalidate>
      ${allAreas().map((a) => `<div class="field"><label for="an-${a}">${esc(AREAS.includes(a) ? t(`area.${a}`) : t('area.yours.one'))}</label><input id="an-${a}" data-area="${a}" maxlength="24" value="${esc(areaName(a))}" autocomplete="off" />${AREAS.includes(a) ? '' : `<button type="button" class="link link--danger" data-act="area-del" data-id="${a}" data-ask="1">${esc(t('area.remove'))}</button>`}</div>`).join('')}
      <p class="hint hint--sm">${esc(t('area.rename.hint'))}</p>
      <button class="btn" type="submit">${esc(t('focus.save'))}</button>
    </form>`;
  if (state.sheet === 'area-form') return `${head(t('area.add'))}
    <form class="gform" data-form="area" novalidate>
      <div class="field"><label for="af-name">${esc(t('area.name'))}</label><input id="af-name" maxlength="24" placeholder="${esc(t('area.name.ph'))}" autocomplete="off" /></div>
      ${ownAreas().length ? `<div class="field"><span class="field__label">${esc(t('area.yours'))}</span><div class="areas">${ownAreas().map((c) => `<button type="button" class="is-own" data-act="area-del" data-id="${c.id}" aria-label="${esc(t('tform.del'))}: ${esc(c.name)}">${esc(c.name)}${icon('x')}</button>`).join('')}</div></div>` : ''}
      <p class="hint hint--sm">${esc(t('area.hint'))}</p>
      <button class="btn" type="submit">${esc(t('area.save'))}</button>
    </form>`;
  if (state.sheet === 'task-form' && state.taskForm) return `${head(t(state.taskForm.id ? 'tform.edit' : 'tform.new'))}${taskFormHtml()}`;
  if (state.sheet === 'vb-add') return `${head(t(state.vbMode === 'search' ? 'vb.o.search' : state.vbMode === 'word' ? 'vb.o.word' : 'vb.add'))}${vbAddHtml()}`;
  if (state.sheet === 'vb-item') return `${head(t('vb.title'))}${vbItemHtml()}`;
  if (state.sheet === 'vb-image') {
    const f = state.vbFmt; const tips = (k, n) => `<div class="card pad vbtips"><b>${esc(t(`vb.tip.${k}.t`))}</b><ol>${Array.from({ length: n }, (_, q) => `<li>${esc(t(`vb.tip.${k}.${q + 1}`))}</li>`).join('')}</ol></div>`;
    return `${head(t('vb.saved.title'))}
      <div class="vbstyle vbstyle--3" role="group" aria-label="${esc(t('vb.fmt'))}">${['board', 'a4', 'phone'].map((k) => `<button type="button" data-act="vb-fmt" data-f="${k}" aria-pressed="${f === k}">${esc(t(`vb.fmt.${k}`))}</button>`).join('')}</div>
      <img class="vb__out vb__out--${f}" src="${state.vbImage}" alt="${esc(t('vb.title'))}" />
      <a class="btn" href="${state.vbImage}" download="${VB_FMT[f][2]}">${icon('share')}${esc(t(f === 'a4' ? 'vb.download.a4' : 'vb.download'))}</a>
      ${vbCanShare() ? `<button type="button" class="link vbshare" data-act="vb-share">${esc(t('vb.share'))}</button>` : ''}
      ${f === 'a4' ? tips('a4', 4) : f === 'phone' ? tips('phone', 4) : `<p class="hint hint--sm">${esc(t('vb.saved.hint'))}</p>`}`;
  }
  if (state.sheet === 'video') {
    const m = announcements().find((x) => x.id === state.videoId);
    const id = ytId(m?.video?.url);
    return `${head(tx(m?.title) || t('vid.label'))}
      <div class="vid__frame">${id ? `<iframe src="https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1" title="${esc(tx(m.title))}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>` : `<div class="vid__ph"><span class="vid__play">${icon('play')}</span><b>${esc(t('vid.sample'))}</b><small>${esc(t('vid.sample.sub'))}</small></div>`}</div>
      <p class="hint hint--sm">${esc(tx(m?.body))}</p>`;
  }
  if (state.sheet === 'notifs') return `${head(t('nt.title'))}${notifsHtml()}`;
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
  feedVisit();
  const words = makeT(state.lang);
  t = KEEP ? (k, v) => words(k === 'toast.preview' ? 'toast.test' : k, v) : words; // the test build keeps entries on the phone
  document.documentElement.lang = state.lang;
  const scr = $('#screen');
  const vizOn = state.view === 'today' && state.tab === 'goals' && state.viz != null && !state.loading;
  const key = `${state.notifPage ? 'nt/' : ''}${state.month ? `mo${state.month}/` : state.year ? 'yr/' : ''}${vizOn ? `viz${state.viz}/` : ''}${state.loading ? 'wait/' : ''}${state.view}/${state.tab}/${state.tab === 'goals' ? state.goalId : state.tab === 'habits' ? state.habId : state.tab === 'connect' ? state.convId : state.tab === 'home' ? `${state.review}${state.review ? state.reviewWeek : ''}${state.vision ? 'vb' : ''}` : ''}`;
  const keep = key === lastKey ? scr.scrollTop : 0;
  const inApp = state.view === 'today';
  const entering = key !== lastKey; // a new screen arrives piece by piece; a redraw of the same one does not move
  scr.classList.toggle('enter', entering);
  scr.innerHTML = state.loading && inApp ? skeleton()
    : state.view === 'gate' ? gate()
    : state.view === 'before' ? homeBefore()
    : state.notifPage ? notifPage()
      : state.tab === 'home' ? (state.month ? monthView() : state.year ? yearView() : state.review ? reviewView() : state.vision ? visionView() : homeToday())
        : state.tab === 'goals' ? (state.viz != null && activeGoals().length ? vizView() : openGoal() ? goalDetail(openGoal()) : goalsList())
          : state.tab === 'habits' ? (openHabit() ? habitDetail(openHabit()) : habitsList())
            : state.tab === 'day' ? myDay()
              : openConv() ? convView(openConv()) : connect();
  const inThread = inApp && state.tab === 'connect' && Boolean(openConv()) && !state.loading;
  const comp = $('#composer');
  comp.hidden = !inThread;
  comp.innerHTML = inThread ? composer() : '';
  scr.scrollTop = inThread && (entering || state.toBottom) ? scr.scrollHeight : keep;
  state.toBottom = false;
  lastKey = key;
  if (entering && !calm) scr.querySelectorAll('.day__num b').forEach((b) => { const n = Number(b.textContent); if (n > 3) countTo(b, n, 650); });
  state.just = null;

  $('#tabbar').hidden = !inApp || inThread || vizOn;
  scr.classList.toggle('is-viz', vizOn); musicSync(vizOn);
  $('#tabbar').innerHTML = inApp ? tabbar() : '';
  const fab = $('#fab');
  const fabFeed = inApp && !state.notifPage && state.tab === 'connect' && !openConv() && !state.loading;
  fab.hidden = !(fabFeed || (inApp && !state.notifPage && state.tab === 'home' && !state.review && !state.year && !state.month && !state.vision && !state.loading));
  fab.innerHTML = icon('plus');
  fab.setAttribute('aria-label', t('aria.quick'));
  fab.dataset.act = 'sheet';
  fab.dataset.sheet = fabFeed ? 'feed-new' : 'quick';
  if (fabFeed) fab.setAttribute('aria-label', t('fd.new.title'));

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
  { id: 'nudge', label: 'Daily nudge' },
  { id: 'bare', label: 'Day with no card or video' },
  { id: 'privacy', label: 'Privacy welcome' },
];
let loadTimer;
function renderDemo() {
  const current = state.loading ? 'load' : state.view === 'today' ? state.part : state.view;
  if (!$('#demo-size')) $('#demo').insertAdjacentHTML('beforeend', '<div class="demo__group demo__group--size" role="group" aria-label="Screen size"><span class="demo__label">Screen</span><div class="demo__chips" id="demo-size"></div></div>');
  $('#demo-size').innerHTML = [['0', 'Phone app'], ['1', 'Web (computer)']].map(([v, l]) => `<button type="button" data-web="${v}" aria-pressed="${String(Number(state.web)) === v}">${l}</button>`).join('');
  document.body.classList.toggle('web', state.web);
  $('#demo-view').innerHTML = DEMO_VIEWS.map((v) => `<button type="button" data-demo="${v.id}" aria-pressed="${v.id === 'bare' ? Boolean(state.bare) : current === v.id}">${v.label}</button>`).join('');
}

// ---------- actions ----------
function act(el) {
  const a = el.dataset.act;
  state.loading = false;
  if (a === 'vision-open') { state.vision = true; state.review = false; }
  else if (a === 'vision-back') state.vision = false;
  else if (a === 'vb-add') { state.vbMode = ''; state.vbQ = ''; state.vbTone = 'gold'; state.sheet = 'vb-add'; }
  else if (a === 'vb-mode') { if (el.dataset.m === 'photos') { $('#vision-input').click(); return; } state.vbMode = el.dataset.m; }
  else if (a === 'vb-topic') state.vbQ = state.vbQ === el.dataset.q ? '' : el.dataset.q;
  else if (a === 'vb-tone') { state.vbTone = el.dataset.tone; const keep = $('#vb-text')?.value || ''; render(); if ($('#vb-text')) $('#vb-text').value = keep; return; }
  else if (a === 'vb-pick') { if (vision().length < VB_MAX) { vision().push({ id: `v${Date.now()}`, kind: 'pic', pic: el.dataset.pic, cap: '' }); toast(t('vb.added')); } if (vision().length >= VB_MAX) state.sheet = null; }
  else if (a === 'vb-style') state.data.visionStyle = el.dataset.s;
  else if (a === 'vb-open') { if (Date.now() - vbDrag.at < 450) return; state.vbId = el.dataset.id; state.sheet = 'vb-item'; }
  else if (a === 'vb-move') { const v = vision(); const i = v.findIndex((k) => k.id === state.vbId); const j = i + Number(el.dataset.d); if (i >= 0 && j >= 0 && j < v.length) { const [it] = v.splice(i, 1); v.splice(j, 0, it); } }
  else if (a === 'vb-look') { const x = vision().find((k) => k.id === state.vbId); if (x) { const cap = $('#vb-cap'); if (cap) x.cap = cap.value.trim(); x.look = el.dataset.look; } }
  else if (a === 'vb-shuffle') { state.data.visionSeed = (state.data.visionSeed || 0) + 1; }
  else if (a === 'vb-wall') { state.vbFmt = 'phone'; state.vbAuto = true; vbExport(); return; }
  else if (a === 'vb-del') { state.data.vision = vision().filter((x) => x.id !== state.vbId); state.sheet = null; }
  else if (a === 'vb-save') { state.vbFmt = 'board'; vbExport(); return; }
  else if (a === 'vb-fmt') { state.vbFmt = el.dataset.f; vbExport(); return; }
  else if (a === 'vb-share') { vbShare(); return; }
  else if (a === 'card-flip') { // the card turns in place; the screen is not redrawn, so the turn is seen
    const c = dayCard(); const o = (state.data.cardsOpen ||= []); const was = o.includes(c.id);
    if (was) o.splice(o.indexOf(c.id), 1); else { o.push(c.id); chime('card'); }
    el.classList.toggle('is-open', !was);
    const h = el.parentNode.querySelector('.dc__hint'); if (h) h.textContent = `${t(was ? 'dc.tap' : 'dc.opened')}${c.sample ? ` · ${t('dc.sample')}` : ''}`;
    return;
  }
  else if (a === 'card-open') state.sheet = 'card';
  else if (a === 'ng-on') nudgeSet().on = !nudgeSet().on;
  else if (a === 'ng-sound') { nudgeSet().sound = !nudgeSet().sound; if (nudgeSet().sound) chime(); }
  else if (a === 'ng-time') nudgeSet().time = el.dataset.time;
  else if (a === 'ng-test') { state.sheet = null; render(); showNudge(); return; }
  else if (a === 'video-open') { state.videoId = el.dataset.mid; state.sheet = 'video'; }
  else if (a === 'notifs-open') { // opening the list marks everything in it as seen
    state.notifNew = notifs().map((n) => n.id).filter((id) => !notifSeen().includes(id));
    state.data.notifSeen = [...notifSeen(), ...state.notifNew].slice(-200);
    state.sheet = null; state.notifPage = true;
  } else if (a === 'notifs-close') state.notifPage = false;
  else if (a === 'notif-go') {
    const [kind, id] = el.dataset.go.split(':');
    Object.assign(state, { notifPage: false, sheet: null, review: false, vision: false, goalId: null, habId: null, convId: null });
    hideNudge();
    if (kind === 'chat') { state.tab = 'connect'; openChat(id); } else if (kind === 'tab') state.tab = id; else if (kind === 'vision') { state.tab = 'home'; state.vision = true; } else if (kind === 'home') state.tab = 'home'; else if (kind === 'card') state.sheet = 'card'; else { state.tab = 'home'; state.review = true; state.reviewWeek = null; }
  } else if (a === 'tab' || a === 'quick') {
    vizStop(); Object.assign(state, { tab: el.dataset.tab, notifPage: false, viz: null, sheet: null, review: false, vision: false, focusEditing: false, winEditing: false, goalId: null, adding: null, habId: null, habDay: null, convId: null, msgForm: null });
    if (el.dataset.k === 'msg') openChat('jitu');
    if (el.dataset.k === 'task') state.focusTask = true;
  }
  else if (a === 'sheet') state.sheet = el.dataset.sheet;
  else if (a === 'close') { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; }
  else if (a === 'test-controls') { document.documentElement.classList.toggle('show-controls'); state.sheet = null; }
  else if (a === 'test-reset') { try { localStorage.removeItem(TEST_KEY); } catch { /* storage is off */ } location.reload(); return; }
  else if (a === 'year-open') { state.year = true; state.month = null; }
  else if (a === 'year-back') { state.year = false; state.yearDemo = false; }
  else if (a === 'year-demo') state.yearDemo = !state.yearDemo;
  else if (a === 'month-open') { state.month = el.dataset.month; state.year = true; }
  else if (a === 'month-back') state.month = null;
  else if (a === 'month-week') { state.month = null; state.year = false; state.review = true; state.reviewWeek = el.dataset.week === weekOf(todayISO())[0] ? null : el.dataset.week; }
  else if (a === 'review-open') { state.review = true; state.reviewWeek = null; }
  else if (a === 'review-back') { if (state.reviewWeek) state.reviewWeek = null; else state.review = false; }
  else if (a === 'review-month') state.reviewMonth = state.reviewMonth === el.dataset.month ? null : el.dataset.month;
  else if (a === 'review-week') { state.reviewWeek = el.dataset.week; }
  else if (a === 'review-send') { // the week goes to Jitu bhaiya as a message
    const f = weekFacts(todayISO()); const r = reviewOf(f.week);
    sendMessage(chat('jitu'), [t('rv.msg', { h: f.habits, t: f.tasks, g: f.goals }), r.worked.trim(), r.next.trim()].filter(Boolean).join('\n'), []);
    Object.assign(state, { tab: 'connect', review: false });
    openChat('jitu');
    toast(t('msg.sentToast'));
  }
  else if (a === 'gr-del') state.data.gratitude[todayISO()].splice(Number(el.dataset.i), 1);
  else if (a === 'conv-open') openChat(el.dataset.id);
  else if (a === 'chat') { Object.assign(state, { tab: 'connect', sheet: null, goalId: null, habId: null }); openChat(el.dataset.id); }
  else if (a === 'conv-back') state.convId = null;
  else if (a === 'share-new') openMsgForm();
  else if (a === 'share-win') openMsgForm(el.dataset.text || '');
  else if (a === 'share-to') { state.msgForm.to = el.dataset.to; state.msgForm.err = ''; }
  else if (a === 'feed-react') { // one reaction a post; tapping it again takes it back
    const x = feed().find((f) => f.id === el.dataset.id); const r = el.dataset.r;
    if (x && x.from !== 'me') { x.reacts ||= {}; if (x.my) x.reacts[x.my] = Math.max(0, (x.reacts[x.my] || 0) - 1); if (x.my === r) x.my = null; else { x.my = r; x.reacts[r] = (x.reacts[r] || 0) + 1; floatEmojis(el, REACTS.find(([k]) => k === r)[1]); } }
  }
  else if (a === 'feed-cheer-open') state.feedCheer = state.feedCheer === el.dataset.id ? null : el.dataset.id;
  else if (a === 'feed-cheer') { // one ready-made cheer a post
    const x = feed().find((f) => f.id === el.dataset.id); const k = el.dataset.k;
    if (x && x.from !== 'me') { x.cheers = (x.cheers || []).filter((c) => c.from !== 'me'); if (x.myCheer === k) x.myCheer = null; else { x.myCheer = k; x.cheers.push({ from: 'me', k }); } }
  }
  else if (a === 'feed-refresh') { if (state.feedBusy) return; state.feedBusy = true; setTimeout(feedRefresh, 700); }
  else if (a === 'feed-post-progress') { feed().push({ id: `f${Date.now()}`, from: 'me', kind: 'progress', stats: myStats(), at: now().toISOString(), reacts: {}, cheers: [] }); state.sheet = null; toast(t('fd.posted')); }
  else if (a === 'feed-post-win') { openMsgForm(); state.msgForm.to = 'community'; }
  else if (a === 'feed-auto') state.data.feedAuto = !state.data.feedAuto;
  else if (a === 'msg-attach') { $('#file-input').click(); return; }
  else if (a === 'msg-file-del') {
    const target = state.sheet === 'msg-form' && state.msgForm ? state.msgForm : state.draft;
    target.files.splice(Number(el.dataset.i), 1); target.err = '';
  }
  else if (a === 'task-high') {
    const x = state.data.tasks.find((k) => k.id === el.dataset.id);
    if (x) x.pri = x.pri === 'high' ? 'normal' : 'high';
  } else if (a === 'task-toggle') {
    const today = todayISO();
    const x = state.data.tasks.find((k) => k.id === el.dataset.id);
    x.done = !x.done;
    if (x.done) {
      state.just = x.id; x.doneAt = today;
      if (x.repeat && x.due) { // a repeating task sets up its next turn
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
      ? { id: x.id, title: tx(x.title), due: x.due || '', time: x.time || '', pri: x.pri, repeat: x.repeat || '', goalId: x.goalId || '', err: '' }
      : { title: '', due: '', time: '', pri: 'normal', repeat: '', goalId: el.dataset.goal || '', err: '' };
    state.sheet = 'task-form';
  } else if (a === 'tform-due') state.taskForm.due = el.dataset.due;
  else if (a === 'tform-goal') state.taskForm.goalId = el.dataset.goal;
  else if (a === 'add-due') { state.addText = $('#task-input')?.value || ''; state.addDue = el.dataset.due; if (!state.addDue) state.addTime = ''; state.focusTask = true; }
  else if (a === 'tform-pri') state.taskForm.pri = state.taskForm.pri === 'high' ? 'normal' : 'high';
  else if (a === 'tform-rep') state.taskForm.repeat = el.dataset.rep;
  else if (a === 'task-del') {
    state.data.tasks = state.data.tasks.filter((k) => k.id !== state.taskForm.id);
    state.sheet = null; state.taskForm = null; toast(t('todo.deleted'));
  }
  else if (a === 'lang') state.lang = el.dataset.lang;
  else if (a === 'habit' || a === 'hab-toggle') { // one tap: done, or back to not logged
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
  else if (a === 'hform-remind') state.habForm.remind = el.dataset.time;
  else if (a === 'hform-idea') state.habForm.name = t(`idea.${el.dataset.idea}`);
  else if (a === 'hform-day') {
    const f = state.habForm; const d = Number(el.dataset.day);
    f.days = f.days.includes(d) ? f.days.filter((x) => x !== d) : [...f.days, d].sort();
  } else if (a === 'hform-times') state.habForm.times = Math.min(6, Math.max(1, state.habForm.times + Number(el.dataset.d))); else if (a === 'focus-edit') state.focusEditing = true;
  else if (a === 'win-add') state.winEditing = true;
  else if (a === 'viz-open') { state.viz = el.dataset.id ? Math.max(0, activeGoals().findIndex((g) => g.id === el.dataset.id)) : 0; state.tab = 'goals'; state.goalId = null; }
  else if (a === 'viz-close') { vizStop(); state.viz = null; }
  else if (a === 'viz-step') { vizStop(); state.viz = Math.max(0, Math.min(activeGoals().length - 1, (state.viz || 0) + Number(el.dataset.d))); }
  else if (a === 'viz-minute') { vizMinute(); return; }
  else if (a === 'viz-stop') { vizStop(); return; }
  else if (a === 'viz-music-on') state.data.vizMusic = !musicOn();
  else if (a === 'viz-mood') { const g = vizGoal(); musicStop(); if (el.dataset.mood === (AREA_MOOD[g.area] || 'calm')) delete g.music; else g.music = el.dataset.mood; }
  else if (a === 'viz-pic') state.sheet = 'viz-pic';
  else if (a === 'viz-pick') { const g = vizGoal(); g.pic = el.dataset.pic; delete g.src; state.sheet = null; }
  else if (a === 'viz-photos') { $('#goal-pic-input').click(); return; }
  else if (a === 'viz-nopic') { const g = vizGoal(); delete g.pic; delete g.src; state.sheet = null; }
  else if (a === 'goal-open') { state.tab = 'goals'; state.goalId = el.dataset.id; state.adding = null; }
  else if (a === 'goal-back') { state.goalId = null; state.adding = null; }
  else if (a === 'goal-filter') state.goalFilter = el.dataset.area;
  else if (a === 'area-add') state.sheet = 'area-form';
  else if (a === 'area-names') state.sheet = 'area-names';
  else if (a === 'area-del') { // goals and habits in it move back to Personal
    const id = el.dataset.id;
    if (el.dataset.ask && !el.dataset.sure) { el.dataset.sure = '1'; el.textContent = t('area.remove.sure'); return; } // a second tap confirms
    if (state.goalFilter === id) state.goalFilter = 'all';
    state.data.customAreas = ownAreas().filter((c) => c.id !== id);
    toast(t('area.removed'));
    [...state.data.goals, ...state.data.habits].forEach((x) => { if (x.area === id) x.area = 'personal'; });
  }
  else if (a === 'add-open') state.adding = el.dataset.kind;
  else if (a === 'ms-when') { state.msId = el.dataset.id; state.sheet = 'ms-when'; }
  else if (a === 'ms-when-clear') { const m = openMs(); delete m.due; delete m.time; state.sheet = null; }
  else if (a === 'ms') {
    const g = openGoal();
    const m = g.milestones.find((x) => x.id === el.dataset.id);
    m.done = !m.done;
    if (m.done) { state.just = m.id; g.moved = true; }
  } else if (a === 'goal-share') { // the goal goes to Jitu bhaiya as a message in his chat
    const g = openGoal();
    const m = sendMessage(chat('jitu'), [g.milestones.length ? t('goal.share.msg', { p: pct(g) }) : '', gt(g, 'why')].filter(Boolean).join(' · '), []);
    m.goalId = g.id; g.shared = true;
    Object.assign(state, { tab: 'connect', goalId: null, adding: null });
    openChat('jitu');
    toast(t('msg.sentToast'));
  }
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
  else if (a === 'camera') { $('#camera-input').click(); return; }
  else if (a === 'setup') { state.setup[el.dataset.id] = true; toast(t('toast.preview')); }
  else if (a === 'gate') { state.gate.step = el.dataset.step; state.gate.err = ''; if (el.dataset.step === 'login') Object.assign(state.gate, { phone: '', name: '', city: '', why: '' }); }
  render();
}

document.addEventListener('click', (e) => {
  const size = e.target.closest('[data-web]');
  if (size) { state.web = size.dataset.web === '1'; renderDemo(); render(); return; }
  const demo = e.target.closest('[data-demo]');
  if (demo) {
    clearTimeout(loadTimer);
    if (demo.dataset.demo === 'splash') { playSplash(); return; }
    if (demo.dataset.demo === 'nudge') { showNudge(); return; }
    if (demo.dataset.demo === 'privacy') { Object.assign(state, { view: 'today', sheet: 'privacy-hello' }); render(); return; }
    if (demo.dataset.demo === 'bare') { state.bare = !state.bare; Object.assign(state, { view: 'today', tab: 'home', sheet: null, review: false, vision: false }); render(); document.querySelector('.note')?.scrollIntoView({ block: 'center' }); return; } // preview only: a day when the team sent nothing
    state.loading = demo.dataset.demo === 'load';
    if (state.loading) loadTimer = setTimeout(() => { state.loading = false; render(); }, 2600); // then the content arrives
    Object.assign(state, DEMO_VIEWS.find((v) => v.id === demo.dataset.demo).set, { tab: 'home', sheet: null, review: false, focusEditing: false, winEditing: false, goalId: null, adding: null, goalForm: null, habId: null, habDay: null, habForm: null, taskForm: null, convId: null, msgForm: null });
    render();
    return;
  }
  const el = e.target.closest('[data-act]');
  if (el) { act(el); return; }
  if (e.target.id === 'sheet') { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; render(); }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (state.sheet || state.focusEditing || state.winEditing || state.adding)) { state.sheet = null; state.goalForm = null; state.habForm = null; state.taskForm = null; state.msgForm = null; state.focusEditing = false; state.winEditing = false; state.adding = null; render(); }
});
document.addEventListener('input', (e) => {
  if (e.target.dataset.gfield && state.goalForm) { state.goalForm[e.target.dataset.gfield] = e.target.value; return; }
  if (e.target.dataset.hfield && state.habForm) { state.habForm[e.target.dataset.hfield] = e.target.value; return; }
  if (e.target.dataset.hnote && openHabit()) { openHabit().notes[habDay()] = e.target.value; return; }
  // My Day saves as you type; nothing here redraws the screen, so the cursor stays put.
  if (e.target.dataset.tfield && state.taskForm) { state.taskForm[e.target.dataset.tfield] = e.target.value; return; }
  if (e.target.dataset.mfield && state.msgForm) { state.msgForm[e.target.dataset.mfield] = e.target.value; return; }
  if (e.target.id === 'task-input') { state.addText = e.target.value; return; }
  if (e.target.dataset.vfield) { reviewOf(weekOf(reviewDay()))[e.target.dataset.vfield] = e.target.value; return; }
  if (e.target.dataset.dfield) { state.draft[e.target.dataset.dfield] = e.target.value; return; }
  const f = e.target.dataset.field;
  if (!f) return;
  if (f === 'phone') e.target.value = e.target.value.replace(/\D/g, '').slice(0, 10);
  state.gate[f] = e.target.value;
});
document.addEventListener('click', (e) => {
  const box = e.target.closest('.chipbtn--field')?.querySelector('input');
  if (box && e.target !== box) { e.preventDefault(); box.focus(); try { box.showPicker(); } catch { /* typed in instead */ } }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'vb-q') { state.vbQ = e.target.value; render(); const q = $('#vb-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
  if (e.target.id === 'vb-cap') { const x = vision().find((k) => k.id === state.vbId); if (x) x.cap = e.target.value; }
});
document.addEventListener('change', (e) => { // the date box changes which "when" chip is lit
  if (e.target.id === 'hf-time' && state.habForm) {
    state.habForm.remind = e.target.value;
    document.querySelectorAll('.remind [data-act="hform-remind"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.time === e.target.value)));
    e.target.closest('label').classList.toggle('is-on', Boolean(e.target.value) && !REMIND.includes(e.target.value));
    return;
  }
  // The day and time boxes update in place where they can: a redraw here would swallow the tap on "+" that follows.
  if (e.target.dataset.addgoal) { state.addGoal = e.target.value; e.target.closest('label').classList.toggle('is-on', Boolean(e.target.value)); return; }
  if (e.target.dataset.addtime) { // a time needs a day: with none chosen it means today
    state.addTime = e.target.value; e.target.closest('label').classList.toggle('is-on', Boolean(e.target.value));
    if (state.addTime && !state.addDue) {
      state.addDue = todayISO();
      document.querySelectorAll('.quickadd [data-act="add-due"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.due === state.addDue)));
      const d = document.querySelector('.quickadd [data-adddue]'); if (d) d.value = state.addDue;
    }
    return;
  }
  if (e.target.dataset.adddue) {
    const had = Boolean(state.addDue);
    state.addText = $('#task-input')?.value || ''; state.addDue = e.target.value;
    if (had !== Boolean(state.addDue)) { state.focusTask = true; render(); return; }
    document.querySelectorAll('.quickadd [data-act="add-due"]').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.due === state.addDue)));
    e.target.closest('label').classList.toggle('is-on', ![todayISO(), tomorrowISO()].includes(state.addDue));
    return;
  }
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
  } else if (form === 'review') {
    if (state.reviewWeek) state.reviewWeek = null; else state.review = false;
    toast(t('toast.preview'));
  } else if (form === 'area-names') { // an empty box puts the original name back
    const names = (state.data.areaNames ||= {});
    document.querySelectorAll('[data-form="area-names"] input').forEach((i) => {
      const a = i.dataset.area; const name = i.value.trim().replace(/\s+/g, ' ');
      if (AREAS.includes(a)) { if (name && name !== t(`area.${a}`)) names[a] = name; else delete names[a]; }
      else if (name.length >= 2) ownAreas().find((c) => c.id === a).name = name;
    });
    state.sheet = null; toast(t('area.renamed'));
  } else if (form === 'area') {
    const name = $('#af-name').value.trim().replace(/\s+/g, ' ');
    const taken = allAreas().some((a) => areaName(a).toLowerCase() === name.toLowerCase());
    if (name.length >= 2 && !taken && ownAreas().length < 6) {
      const id = `c${Date.now()}`;
      ownAreas().push({ id, name });
      state.goalFilter = id; state.sheet = null;
      toast(t('area.added'));
    } else if (taken) toast(t('area.taken'));
  } else if (form === 'vb-word') {
    const text = $('#vb-text').value.trim().replace(/\s+/g, ' ');
    if (text && vision().length < VB_MAX) { vision().push({ id: `v${Date.now()}`, kind: 'word', text, tone: state.vbTone }); state.sheet = null; }
  } else if (form === 'gratitude') {
    const text = $('#gr-input').value.trim();
    if (text) { (state.data.gratitude[todayISO()] ||= []).push(text); toast(t('toast.preview')); }
  } else if (form === 'win') {
    const text = $('#win-input').value.trim();
    if (text) { refl(todayISO()).wins.push(text); toast(t('toast.preview')); }
    state.winEditing = false;
  } else if (form === 'msg') { // share a win with Jitu bhaiya or the whole community
    const f = state.msgForm;
    const text = f.text.trim();
    if (text.length < 2 && !f.files.length) f.err = 'msg.err';
    else {
      if (f.to === 'community') feed().push({ id: `f${Date.now()}`, from: 'me', kind: 'win', body: text, files: f.files, at: now().toISOString(), reacts: {}, cheers: [] });
      else sendMessage(chat(f.to), text, f.files, true);
      if (text && !f.kept) refl(todayISO()).wins.push(text); // an achievement added in the Feed also shows on Home
        Object.assign(state, { tab: 'connect', sheet: null, msgForm: null, goalId: null, habId: null });
      if (f.to === 'community') state.convId = null; else openChat(f.to);
      toast(t(f.to === 'community' ? 'fd.posted' : 'msg.sentToast'));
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
      state.data.tasks.push({ id: `t${Date.now()}`, title, due: state.addDue >= todayISO() ? state.addDue : null, time: state.addDue >= todayISO() && state.addTime ? state.addTime : null, pri: 'normal', repeat: null, goalId: state.addGoal || null, done: false });
      state.addTime = ''; state.addGoal = '';
      state.addText = '';
      toast(t('toast.preview'));
    }
    state.focusTask = true; // ready for the next one
  } else if (form === 'task') {
    const f = state.taskForm;
    const title = f.title.trim();
    if (title.length < 2) f.err = 'tform.err';
    else {
      const due = /^\d{4}-\d\d-\d\d$/.test(f.due) ? f.due : null;
      const fields = { title, due, time: due && /^\d\d:\d\d$/.test(f.time) ? f.time : null, pri: f.pri, repeat: due ? f.repeat || null : null, goalId: f.goalId || null };
      const x = f.id && state.data.tasks.find((k) => k.id === f.id);
      if (x) Object.assign(x, fields);
      else state.data.tasks.push({ id: `t${Date.now()}`, ...fields, done: false });
      state.sheet = null; state.taskForm = null;
      toast(t('toast.preview'));
    }
  } else if (form === 'ms-when') {
    const m = openMs(); const due = $('#mw-date').value; const time = $('#mw-time').value;
    if (due || time) { m.due = due || todayISO(); m.time = time || ''; } else { delete m.due; delete m.time; }
    state.sheet = null; toast(t('toast.preview'));
  } else if (form === 'ms' || form === 'up') {
    const g = openGoal();
    const text = $(`#${form}-input`).value.trim();
    if (!text) state.adding = null; // an empty box closes
    else if (form === 'ms') { const due = $('#ms-date').value || ''; const time = $('#ms-time').value || ''; g.milestones.push({ id: `m${Date.now()}`, text, done: false, ...(due || time ? { due: due || todayISO(), time } : {}) }); } // stays open for the next step; a time with no day means today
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
const onPhoto = async (e) => {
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
};
$('#photo-input').addEventListener('change', onPhoto);
$('#camera-input').addEventListener('change', onPhoto);
$('#vision-input').addEventListener('change', vbPhoto);
$('#goal-pic-input').addEventListener('change', vizPhoto);
// Like stories: a tap on the picture goes to the next goal (the left third goes back); after the last one it starts again.
$('#screen').addEventListener('click', (e) => {
  if (state.viz == null || state.sheet || vizTimer || e.target.closest('button, a, input') || !e.target.closest('.viz')) return;
  const n = activeGoals().length; if (n < 2) return; const r = $('#screen').getBoundingClientRect(); const back = e.clientX < r.left + r.width / 3;
  state.viz = ((state.viz || 0) + (back ? -1 : 1) + n) % n; render();
});
// Swipe left or right to move between goals while visualising.
let swipeX = null;
$('#screen').addEventListener('touchstart', (e) => { swipeX = state.viz != null && !vizTimer ? e.touches[0].clientX : null; }, { passive: true });
$('#screen').addEventListener('touchend', (e) => {
  if (swipeX == null || state.viz == null || state.sheet) return;
  const dx = e.changedTouches[0].clientX - swipeX; swipeX = null;
  if (Math.abs(dx) > 60) { state.viz = Math.max(0, Math.min(activeGoals().length - 1, state.viz + (dx < 0 ? 1 : -1))); render(); }
}, { passive: true });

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
  if (run === splashRun && !again && state.view === 'today') { // the first opening explains privacy; later ones bring the day's nudge
    // The privacy welcome is shown once on this phone, ever. It stays under the profile for later.
    let seen = state.data.privacySeen; try { seen ||= localStorage.getItem('m365-privacy-seen') === '1'; localStorage.setItem('m365-privacy-seen', '1'); } catch { /* storage is off: falls back to the data flag */ }
    if (!seen) { state.data.privacySeen = true; if (!state.sheet) { state.sheet = 'privacy-hello'; render(); } }
    else if (nudgeSet().on) setTimeout(showNudge, 900);
  }
}

// Keep the preview's place if the page is republished while someone has it open.
const snap = () => ({ photo: state.photo, lang: state.lang, view: state.view, part: state.part, tab: state.tab, gate: state.gate, setup: state.setup, focus: state.focus, goalId: state.goalId, convId: state.convId, data: state.data });
const boot = (saved) => {
  // A copy saved by an older build has a different shape, so only its place in the app is kept.
  if (saved && typeof saved === 'object') {
    const fresh = saved.data?.v === DATA_V;
    for (const k of Object.keys(snap())) if (saved[k] !== undefined && (fresh || !['data', 'goalId', 'convId'].includes(k))) state[k] = saved[k];
  }
  render();
};
const hot = window.claude?.hot;
hot?.snapshot?.(snap);
// Test build: the tester's own entries are kept in this browser, and the app reopens on Home.
let saveTimer;
const stash = () => {
  if (!KEEP) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(TEST_KEY, JSON.stringify({ photo: state.photo, lang: state.lang, setup: state.setup, focus: state.focus, data: state.data })); } catch { /* full or off: testing still works */ }
  }, 300);
};
const kept = () => { try { return JSON.parse(localStorage.getItem(TEST_KEY)); } catch { return null; } };
if (KEEP) { for (const ev of ['input', 'click', 'submit', 'change']) document.addEventListener(ev, stash); window.addEventListener('pagehide', () => { try { localStorage.setItem(TEST_KEY, JSON.stringify({ photo: state.photo, lang: state.lang, setup: state.setup, focus: state.focus, data: state.data })); } catch { /* full or off */ } }); }
if (LIVE) { // a person's own entries are never dropped when the app is updated: missing parts are filled from a clean start
  const k = kept(); const u = liveUser();
  if (k?.data) { for (const key of ['photo', 'lang', 'setup', 'focus']) if (k[key] !== undefined) state[key] = k[key]; state.data = { ...liveBlank(), ...k.data, v: DATA_V }; if (u.name) state.data.user.name = u.name; }
  state.view = 'today'; state.part = istParts(new Date()).h < 17 ? 'am' : 'pm';
  render();
} else if (hot?.ready) { render(); hot.ready(boot); } else boot(TEST ? kept() : hot?.data);
playSplash(false);

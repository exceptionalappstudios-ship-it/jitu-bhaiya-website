// MAGIC 365 team console, preview only. Sample data; nothing is saved or sent.
// The console shows what participants chose to share (messages to Jitu bhaiya, community posts)
// and what the team publishes. Goals, to-dos, habits, gratitude and reflections never reach it.
const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PATHS = {
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
  chat: 'M4 4h16v12H10l-5 4v-4H4z',
  people: 'M3 20v-3l4-3h4l4 3v3 M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7 M16 4.5a3.5 3.5 0 0 1 0 6.5 M18 14l3 3v3',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4z M10 21h4',
  spark: 'M12 3l2.2 6.3L20 12l-5.8 2.7L12 21l-2.2-6.3L4 12l5.8-2.7z',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M4 21c0-4 4-6 8-6s8 2 8 6',
  lock: 'M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12 M18 6 6 18',
  heart: 'M12 20s-7-4.6-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.4-7 10-7 10z',
  send: 'M4 12l16-8-6 16-3-6z',
  back: 'M15 5l-7 7 7 7',
  chev: 'M9 5l7 7-7 7',
  dots: 'M5 12h.01 M12 12h.01 M19 12h.01',
  clip: 'M8 12.5l6-6a3 3 0 0 1 4.2 4.2l-7.5 7.5a4.5 4.5 0 0 1-6.4-6.4L11 5',
  plus: 'M12 5v14 M5 12h14',
  play: 'M8 5.5v13l11-6.5z',
  pulse: 'M3 12h4l3-7 4 14 3-7h4',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.4l6.1-.8z',
  flag: 'M6 21V4 M6 4h11l-2.5 4.5L17 13H6',
  moon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  chart: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
  fire: 'M12 21c4 0 6.5-2.8 6.5-6.2 0-3-2-4.8-3.2-7.3-.6 1.6-1.6 2.3-2.6 2.6.3-2.6-.6-5-2.7-7.1.2 3.2-4.5 5.6-4.5 10.9C5.5 18.300 8 21 12 21z',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 12h.01',
  eye: 'M2 12c3-5 6-7 10-7s7 2 10 7c-3 5-6 7-10 7s-7-2-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  todo: 'M5 5h14v14H5z M8.5 12l2.5 2.5 4.5-5',
  loop: 'M4 12a8 8 0 0 1 13.5-5.800L20 8 M20 4v4h-4 M20 12a8 8 0 0 1-13.5 5.800L4 16 M4 20v-4h4',
};
const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;

// used: which features the person opened and used this week. Only yes or no per feature, never what is inside.
const FEATURES = [['goals', 'Goals'], ['todo', 'To-do'], ['habits', 'Habits'], ['connect', 'Connect'], ['review', 'Reflection']];
const P = (id, name, av, city, joined, seen, days, used) => ({ id, name, av, city, joined, seen, days, used: used.split(' ').filter(Boolean), nudged: false, phone: `98XXX XXX${id.slice(1).padStart(2, '0')}` });
const state = {
  phone: true, tab: 'overview', convId: null, winFilter: 'jitu', msgFilter: 'all', draft: '', annVideo: '', peopleTab: 'in', q: '',
  seats: 150,
  people: [
    P('p1', 'Riya', '', 'Vadodara', '21 Dec', 'Today', 0, 'goals todo habits connect review'), P('p2', 'Amit', 'b', 'Vadodara', '20 Dec', 'Today', 0, 'todo habits connect'),
    P('p3', 'Neha', 'c', 'Anand', '20 Dec', 'Yesterday', 1, 'goals habits connect'), P('p4', 'Kiran', 'd', 'Vadodara', '19 Dec', 'Today', 0, 'habits connect'),
    P('p5', 'Meera', 'e', 'Bharuch', '19 Dec', '9 days ago', 9, ''), P('p6', 'Dev', 'b', 'Vadodara', '18 Dec', 'Not opened yet', 99, ''),
  ],
  requests: [
    { id: 'r1', name: 'Pooja', av: 'c', phone: '98XXX XXX41', note: 'I attended last year and would like to join again.', at: 'Today, 9:10 am' },
    { id: 'r2', name: 'Harsh', av: 'e', phone: '98XXX XXX42', note: 'My registration payment is done, please check.', at: 'Yesterday' },
  ],
  convs: [
    { id: 'c1', who: 'p1', unread: 1, msgs: [
      { from: 'p', text: 'Ran 2 km without stopping today. The first time in ten years.', at: '14 Jan, 7:15 am', ach: true, file: 'morning-run.jpg' },
      { from: 'p', text: 'I miss my morning Kriya whenever I travel for work. How do I stay regular on travel days?', at: '14 Jan, 9:10 pm' },
    ] },
    { id: 'c2', who: 'p3', unread: 1, msgs: [
      { from: 'p', text: 'Finished the first chapter of my book tonight.', at: '14 Jan, 8:40 pm', ach: true },
    ] },
    { id: 'c3', who: 'p4', unread: 0, msgs: [
      { from: 'p', text: 'Thank you for the session. Where can I find the pointers again?', at: '12 Jan, 6:02 pm' },
      { from: 't', text: 'This is a sample reply. Replies from Jitu bhaiya and the team will appear like this.', at: '13 Jan, 8:20 am' },
    ] },
  ],
  posts: [
    { id: 'u3', who: 'p4', text: 'Ten days of evening walks with my father.', at: 'Today, 7:05 am', cheers: 3, hidden: false },
    { id: 'u2', who: 'p3', text: 'Finished the first chapter of my book tonight.', at: '14 Jan', cheers: 9, hidden: false },
    { id: 'u1', who: 'p2', text: 'Up at 5:30 every day this week. Seven out of seven.', at: '12 Jan', cheers: 14, hidden: false },
  ],
  anns: [
    { id: 'a3', title: 'A video message', body: 'A sample video message. Videos from Jitu bhaiya play right here in the app.', at: '16 Jan', video: true },
    { id: 'a2', title: 'Sunday is review day', body: 'A sample reminder. Take ten minutes this Sunday to look back at your week.', at: '15 Jan' },
    { id: 'a1', title: 'Welcome to MAGIC 365', body: 'Announcements from Jitu bhaiya and the team appear here.', at: '3 Jan' },
  ],
  pointers: ['Every little step gets you closer to your goal.'],
  // Card of the day: Jitu bhaiya's line, shown to participants as a card they turn over.
  cards: [{ id: 'k1', text: 'Today is the time to meditate. Sit with yourself for 20 minutes.', symbol: 'lotus', style: 0, at: 'Today, 6:00 am', sample: true }],
  cardDraft: { text: '', symbol: 'auto', style: 1 },
  queue: [], // cards waiting their turn: one goes out each morning, in this order
  cardTime: '6:00 am',
  // Daily nudges: automatic reminders that bring people back to the app. plan: Monday first.
  nudge: { on: true, sound: true, am: '7:00 am', pm: '8:30 pm', skip: true, day: 0, plan: [
    ['Goals', 'One step on one goal', 'Open your goals and choose the one small step you will take today.'],
    ['To-do', 'Plan your day', 'Write the three most important things for today. It takes one minute.'],
    ['Habits', 'Your habits are waiting', 'Start with the easiest one and tick it off.'],
    ['Vision board', 'See your 2027', 'Take one minute with your vision board before the day begins.'],
    ['To-do', 'Plan your day', 'Write the three most important things for today. It takes one minute.'],
    ['Gratitude', 'One thing you are grateful for', 'Write it down before the day gets busy.'],
    ['Reflection', 'Sunday reflection', 'Take ten minutes to look back at your week.'],
  ], evening: ['Close your day well', 'Tick your habits and add one achievement from today.'] },
};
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
const SYM_NAMES = { lotus: 'Lotus', sun: 'Sun', moon: 'Moon', diya: 'Diya', mountain: 'Mountain', star: 'Star', feather: 'Feather', heart: 'Heart' };
const SYM_WORDS = { lotus: 'meditat|calm|peace|breath|silence|sit ', sun: 'morning|new day|rise|energy|smile|start', moon: 'sleep|rest|night|dream', diya: 'light|hope|pray|faith|diwali', mountain: 'goal|climb|step|dream big|impossible|achieve', heart: 'love|grateful|gratitude|thank|family|kind', feather: 'let go|write|light|free|forgive' };
// "Auto" picks a drawing from the words of the message; with no match it follows the card's design number.
const autoSym = (text, style) => { const low = ` ${text.toLowerCase()} `; return Object.keys(SYM_WORDS).find((k) => new RegExp(SYM_WORDS[k]).test(low)) || Object.keys(SYM)[style % 8]; };
const cardFace = (c) => { const text = c.text || 'Your message appears here'; return `<span class="dc dc--s${c.style % DC_STYLES} dc--${dcSize(text)}">${symSvg(c.symbol === 'auto' ? autoSym(c.text, c.style) : c.symbol)}<span class="dc__text">${esc(text)}</span><span class="dc__by"><i></i>Jitu bhaiya<i></i></span></span>`; };
let audio;
function chime() { // the same soft chime the participant hears
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume();
    [783.99, 1046.5, 1568].forEach((f, i) => { const o = audio.createOscillator(); const g = audio.createGain(); const t0 = audio.currentTime + 0.03 + i * 0.17; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1); o.connect(g).connect(audio.destination); o.start(t0); o.stop(t0 + 1.2); });
  } catch { /* no sound on this device */ }
}
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TEAM = { id: 'team', name: 'Team MAGIC 365', av: 'd' };
// Goal progress per person: how many goals they set and the overall percent done. Never the goals themselves.
const PROGRESS = { p1: [5, 92], p2: [4, 74], p3: [6, 61], p4: [3, 38], p5: [2, 5], p6: [0, 0] };
const BANDS = [
  { id: 'high', label: 'Celebrate', sub: '90% and above', min: 90, act: 'Congratulate', todo: 'Congratulate them personally and invite them to share their story with the community.', text: 'Congratulations! You have almost completed your goals for the year. So proud of you. Would you share your story with the community?' },
  { id: 'near', label: 'Almost there', sub: '70% to 89%', min: 70, act: 'Boost', todo: 'Give a boost for the last stretch. A short, warm message is enough.', text: 'You are so close. One more push and you are there. Keep going!' },
  { id: 'mid', label: 'Keep going', sub: '40% to 69%', min: 40, act: 'Encourage', todo: 'Encourage them and ask what is working, so they keep the pace.', text: 'You are well on your way. What is working for you? Keep taking one step every day.' },
  { id: 'low', label: 'Needs help', sub: '10% to 39%', min: 10, act: 'Offer help', todo: 'Offer help personally. Ask where they are stuck and suggest one small next step.', text: 'How are your goals going? Tell me where you are stuck and we will work on it together.' },
  { id: 'start', label: 'Not started', sub: 'Below 10%', min: 0, act: 'Check in', todo: 'Check in gently, with no pressure. Help them pick one small goal to begin.', text: 'I was thinking of you. Shall we pick one small step to begin this week?' },
];
const prog = (p) => PROGRESS[p.id] || [0, 0];
const bandOf = (p) => BANDS.find((b) => prog(p)[1] >= b.min);
const ytId = (url) => (String(url || '').match(/(?:youtu\.be\/|[?&]v=|\/shorts\/|\/embed\/|\/live\/)([\w-]{11})/) || [])[1] || '';
const person = (id) => (id === 'team' ? TEAM : state.people.find((p) => p.id === id));
const av = (p) => `<span class="av ${p.av ? `av--${p.av}` : ''}">${esc(p.name[0])}</span>`;
const waiting = () => state.convs.reduce((n, c) => n + c.unread, 0);
let toastTimer;
const toast = (text) => { const el = $('#toast'); el.textContent = text; el.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('is-on'), 2200); };
const SAVED = 'Done in this preview only';

const TABS = [['overview', 'Overview', 'home'], ['analytics', 'Analytics', 'chart'], ['activity', 'Activity', 'pulse'], ['wins', 'Achievements', 'star'], ['progress', 'Goal progress', 'flag'], ['messages', 'Messages', 'chat'], ['community', 'Feed', 'people'], ['card', "Today's card", 'star'], ['announce', 'Announcements', 'bell'], ['nudges', 'Daily nudges', 'pulse'], ['pointers', 'Session pointers', 'spark'], ['people', 'Participants', 'user']];
const HEAD_IC = { Overview: ['home', 'green'], Analytics: ['chart', 'gold'], Activity: ['pulse', 'blue'], Achievements: ['star', 'gold'], 'Goal progress': ['target', 'violet'], Messages: ['chat', 'blue'], Feed: ['people', 'saffron'], "Today's card": ['spark', 'violet'], Announcements: ['bell', 'coral'], 'Daily nudges': ['bell', 'saffron'], 'Session pointers': ['spark', 'green'], Participants: ['user', 'green'], More: ['dots', 'gold'] };
const TAB_TONE = { analytics: 'gold', wins: 'gold', community: 'saffron', card: 'violet', announce: 'coral', nudges: 'saffron', pointers: 'green', people: 'blue' };
const BAND_IC = { high: 'star', near: 'fire', mid: 'pulse', low: 'heart', start: 'flag' };
const head = (title, sub, right = '') => `<header class="head"><div><h1 class="display">${HEAD_IC[title] ? `<span class="hic astat--${HEAD_IC[title][1]}">${icon(HEAD_IC[title][0])}</span>` : ''}${esc(title)}</h1><p>${esc(sub)}</p></div>${right}</header>`;

function overview() {
  const tile = (n, label, tab, of = '', ic = 'user', tone = 'green') => `<button type="button" class="card astat astat--${tone}" data-act="tab" data-tab="${tab}"><span class="astat__ic">${icon(ic)}</span><b>${n}${of ? `<i>/${of}</i>` : ''}</b><span>${esc(label)}</span></button>`;
  const needs = [
    ...state.convs.filter((c) => c.unread).map((c) => ({ p: person(c.who), text: c.msgs.at(-1).text, at: c.msgs.at(-1).at, act: `data-act="conv" data-id="${c.id}"`, label: 'New message' })),
    ...state.requests.map((r) => ({ p: r, text: r.note, at: r.at, act: 'data-act="people-tab" data-t="req"', label: 'Access request' })),
  ];
  return `${head('Overview', 'What needs the team today.')}
    <div class="astats">
      ${tile(state.people.length, 'Participants in the app', 'people', state.seats, 'user', 'green')}
      ${tile(waiting(), 'Messages waiting for a reply', 'messages', '', 'chat', 'blue')}
      ${tile(state.posts.filter((x) => !x.hidden).length, 'Feed posts', 'community', '', 'people', 'saffron')}
      ${tile(state.people.filter((p) => p.days < 7).length, 'Active this week', 'activity', state.people.length, 'pulse', 'violet')}
    </div>
    <button type="button" class="card alink" data-act="tab" data-tab="analytics"><span class="astat__ic">${icon('chart')}</span><span><b>Analytics</b><small>App opens, features, goal progress and reactions in charts</small></span>${icon('chev')}</button>
    <section class="sec"><h2>${icon('bell')}Needs you</h2>
      <div class="card">${needs.length ? `<ul class="rows">${needs.map((n) => `<li><button type="button" class="row" ${n.act}>${av(n.p)}<span class="row__main"><b>${esc(n.p.name)} <span class="tag tag--gold" style="display:inline-block">${n.label}</span></b><span>${esc(n.text)}</span></span><time>${esc(n.at)}</time></button></li>`).join('')}</ul>` : '<p class="empty">All caught up.</p>'}</div>
    </section>
    <div class="card privacy">
      <div class="yes"><h3>${icon('check')}What the team can see</h3><ul>
        ${['Messages a participant sends to Jitu bhaiya', 'Achievements, photos and progress numbers posted on the Feed', 'Name, photo and phone number, to manage access', 'When the app was opened and which features were used', 'Overall goal progress as a percent'].map((x) => `<li>${icon('check')}<span>${x}</span></li>`).join('')}</ul></div>
      <div class="no"><h3>${icon('lock')}Always private to the participant</h3><ul>
        ${['What their goals and milestones are', 'What is on their to-do list', 'Which habits they keep, and their streaks', 'Gratitude journal entries', 'Weekly reflection answers'].map((x) => `<li>${icon('x')}<span>${x}</span></li>`).join('')}</ul>
        <p class="muted" style="margin-top:8px">The team sees that a feature was used, never what is inside it.</p></div>
    </div>`;
}

function messages() {
  const open = state.convs.find((c) => c.id === state.convId);
  const FIL = [['all', 'All', 'chat', state.convs.length], ['new', 'New', 'bell', state.convs.filter((c) => c.unread).length], ['ach', 'Achievements', 'star', state.convs.filter((c) => c.msgs.some((m) => m.ach)).length]];
  const shown = state.convs.filter((c) => state.msgFilter === 'new' ? c.unread || c.id === state.convId : state.msgFilter === 'ach' ? c.msgs.some((m) => m.ach) : true);
  const chips = `<div class="mchips">${FIL.map(([id, label, ic, n]) => `<button type="button" class="mchip" data-act="msg-filter" data-f="${id}" aria-pressed="${state.msgFilter === id}">${icon(ic)}${label}<i>${n}</i></button>`).join('')}</div>`;
  const list = shown.map((c) => { const p = person(c.who); const last = c.msgs.at(-1); return `<li><button type="button" class="row ${c.unread ? 'is-new' : ''}" data-act="conv" data-id="${c.id}" aria-current="${open?.id === c.id}">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>${last.from === 't' ? 'You: ' : ''}${esc(last.text)}</span></span>${c.unread ? `<i class="badge">${c.unread}</i>` : `<time>${esc(last.at.split(',')[0])}</time>`}</button></li>`; }).join('') || '<li class="empty">Nothing here right now.</li>';
  const reacts = (m, i) => m.from === 't' ? '' : `<span class="breact">${['❤️', '👏', '🙏', '💪'].map((e) => `<button type="button" data-act="msg-react" data-i="${i}" data-e="${e}" aria-pressed="${m.react === e}" aria-label="React ${e}">${e}</button>`).join('')}</span>`;
  const thread = open ? `
    <div class="thread__head"><button type="button" class="btn btn--quiet btn--sm thread__back" data-act="conv-back">${icon('back')}All</button>${av(person(open.who))}<div><b>${esc(person(open.who).name)}</b><div class="muted">${esc(person(open.who).city)} · ${esc(person(open.who).phone)}</div></div></div>
    <div class="thread__body ${state.convIn ? 'thread--in' : ''}" id="thread">${open.msgs.map((m, i) => `<div class="bub ${m.from === 't' ? 'bub--team' : ''} ${m.fresh && state.sentNow && i === open.msgs.length - 1 ? 'bub--fresh' : ''}" style="--i:${i}">${m.ach ? '<span class="tag tag--gold">Achievement</span><br>' : ''}${esc(m.text)}${m.file ? `<br><button type="button" class="bub__file" data-act="peek" data-file="${esc(m.file)}" data-who="${esc(person(open.who).name)}" data-text="${esc(m.text)}">${icon('clip')}${esc(m.file)}</button>` : ''}<small>${m.from === 't' ? 'Jitu bhaiya · ' : ''}${esc(m.at)}</small>${m.react ? `<em class="bub__react">${m.react}</em>` : ''}${reacts(m, i)}</div>`).join('')}</div>
    <form class="reply" data-form="reply"><textarea id="reply-input" rows="1" placeholder="Reply as Jitu bhaiya" aria-label="Reply">${esc(state.draft)}</textarea><button class="btn" type="submit">${icon('send')}Send</button></form>`
    : '<p class="empty" style="margin:auto">Choose a conversation to read and reply.</p>';
  return `${head('Messages', 'Private messages participants sent to Jitu bhaiya. Only the people he authorises can read and reply.')}
    ${chips}
    <div class="card inbox ${open ? 'has-open' : ''}"><ul class="rows inbox__list">${list}</ul><div class="thread">${thread}</div></div>`;
}

function community() {
  return `${head('Feed', 'What participants posted on the Feed: achievements, photos and progress numbers. Participants can react and send ready-made cheers, but cannot write comments. Hide a post if it does not belong; the person still sees their own post.')}
    <div class="cols">
      <div class="card"><ul class="rows">${state.posts.map((x) => { const p = person(x.who); return `<li class="post ${x.hidden ? 'is-hidden' : ''}">${av(p)}<div class="post__main"><div class="post__top"><b>${esc(p.name)}</b>${x.team ? '' : '<span class="tag tag--gold">Achievement</span>'}${x.team ? '<span class="tag tag--green">Team</span>' : ''}${x.hidden ? '<span class="tag">Hidden</span>' : ''}<span class="when">${esc(x.at)}</span></div><p>${esc(x.text)}</p><div class="post__foot"><span>${icon('heart')}${x.cheers} cheers</span><button type="button" class="link" data-act="post-hide" data-id="${x.id}">${x.hidden ? 'Show again' : 'Hide from community'}</button></div></div></li>`; }).join('')}</ul></div>
      <form class="card pad" data-form="post"><div class="field"><label for="post-input">Post on the Feed as the team</label><textarea id="post-input" rows="3" maxlength="400" placeholder="Write a message for everyone"></textarea></div><button class="btn" type="submit">${icon('send')}Post</button><p class="muted" style="margin-top:12px">For important news use an announcement. It shows as a gold card in Community and on every participant's home screen.</p></form>
    </div>`;
}

function announce() {
  return `${head('Announcements', 'One message to every participant, with a video if you like. It appears on their home screen, on the Feed and in their notifications.')}
    <div class="cols">
      <form class="card pad" data-form="ann"><div class="field"><label for="ann-title">Title</label><input id="ann-title" maxlength="60" placeholder="For example: Sunday is review day" /></div><div class="field"><label for="ann-body">Message</label><textarea id="ann-body" rows="4" maxlength="240" placeholder="A short message, up to 240 characters"></textarea></div><div class="field"><label for="ann-video">YouTube video link (optional)</label><input id="ann-video" inputmode="url" placeholder="Paste a YouTube link" value="${esc(state.annVideo)}" /><p class="muted">Paste the link of a video you uploaded to YouTube. Participants watch it inside the app.</p>${state.annVideo ? (ytId(state.annVideo) ? `<div class="vid" style="margin-top:8px"><span class="vid__play">${icon('play')}</span><span class="vid__label">Video attached</span></div>` : '<p class="muted" style="color:var(--danger);font-weight:700">That does not look like a YouTube link.</p>') : ''}</div><button class="btn" type="submit">${icon('bell')}Send to all ${state.people.length} participants</button></form>
      <div><div class="card"><ul class="rows">${state.anns.map((a) => `<li class="ann"><b>${esc(a.title)}</b><span>${esc(a.body)}</span>${a.video ? `<div class="vid vid--sm"><span class="vid__play">${icon('play')}</span><span class="vid__label">Video</span></div>` : ''}<div class="muted" style="margin-top:4px">Sent ${esc(a.at)} · everyone</div></li>`).join('')}</ul></div></div>
    </div>`;
}

// The sample "today" is 16 Jan 2027, so the first waiting card goes out on 17 Jan.
const queueDay = (i) => new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(2027, 0, 17 + i)));
// Pasted text becomes one card per line. Numbers, bullets and quote marks at the start of a line are dropped.
function linesToCards(raw) {
  const lines = raw.split(/\n+/).map((l) => l.replace(/^\s*(?:\d+[.)\-:]\s*|[-*•·]\s*)/, '').replace(/^["'“”‘’]+|["'“”‘’]+$/g, '').trim()).filter(Boolean);
  const ok = lines.filter((l) => l.length <= 140); const last = state.queue.at(-1)?.style ?? state.cards[0]?.style ?? 0;
  ok.forEach((text, i) => { const style = (last + 1 + i) % DC_STYLES; state.queue.push({ id: `q${Date.now()}${i}`, text, style, symbol: autoSym(text, state.queue.length) }); });
  return { added: ok.length, long: lines.length - ok.length };
}
function card() {
  const d = state.cardDraft;
  return `${head("Today's card", 'Write one line. It reaches every participant as a card they tap to turn over, with a small drawing and its own lettering. Each card looks different.')}
    <div class="cols">
      <form class="card pad" data-form="card">
        <div class="field"><label for="card-text">Your message</label><textarea id="card-text" rows="3" maxlength="140" placeholder="For example: Today is the time to meditate. Sit with yourself for 20 minutes.">${esc(d.text)}</textarea><span class="muted" id="card-count">${d.text.length}/140 · short lines look best</span></div>
        <div class="field"><label>Drawing</label><div class="syms"><button type="button" data-act="card-sym" data-s="auto" aria-pressed="${d.symbol === 'auto'}">Auto</button>${Object.keys(SYM).map((k) => `<button type="button" data-act="card-sym" data-s="${k}" aria-pressed="${d.symbol === k}" aria-label="${SYM_NAMES[k]}" title="${SYM_NAMES[k]}">${symSvg(k)}</button>`).join('')}</div></div>
        <div class="field"><label>Design</label><div class="dsw">${Array.from({ length: DC_STYLES }, (_, i) => `<button type="button" class="dsw__b dsw__b--${i}" data-act="card-style" data-i="${i}" aria-pressed="${d.style === i}" aria-label="Design ${i + 1}"></button>`).join('')}<button type="button" class="link" data-act="card-shuffle">Surprise me</button></div></div>
        <button class="btn" type="submit">${icon('send')}Send to everyone</button>
        <p class="muted" style="margin-top:12px">Participants get a notification, then find the card face down on their home screen. One card a day works best. Nothing is sent from this preview.</p>
      </form>
      <div><p class="muted" style="margin-bottom:8px;font-weight:800">How participants will see it</p><div class="dcprev dcprev--live" id="card-prev">${cardFace(d)}</div></div>
    </div>
    <section class="sec"><h2>${icon('plus')}Schedule many cards</h2>
      <div class="cols">
        <form class="card pad" data-form="card-bulk">
          <div class="field"><label for="bulk-text">Paste your messages, one on each line</label><textarea id="bulk-text" rows="7" placeholder="Paste 30 messages here, one on each line.\nEach line becomes one card.\nOne card goes out every morning."></textarea><span class="muted">Up to 140 characters a line. Numbers or bullets at the start of a line are removed.</span></div>
          <div class="field"><label>Send every morning at</label><div class="tabs">${['5:00 am', '6:00 am', '7:00 am'].map((x) => `<button type="button" data-act="card-time" data-t="${x}" aria-pressed="${state.cardTime === x}">${x}</button>`).join('')}</div></div>
          <button class="btn" type="submit">${icon('plus')}Schedule one a day</button>
        </form>
        <div class="card pad qinfo"><b>${state.queue.length ? `${state.queue.length} ${state.queue.length === 1 ? 'card is' : 'cards are'} waiting` : 'No cards waiting'}</b>
          <p class="muted">${state.queue.length ? `One goes out each morning at ${state.cardTime}, from ${queueDay(0)} to ${queueDay(state.queue.length - 1)}. Each one gets its own design and drawing.` : 'Paste your messages and each one is given a day, a design and a drawing. You do not have to open the app every day.'}</p>
          <p class="muted">A card you send by hand with the box above goes out that day in place of the waiting one, and the rest move one day later.</p>
          ${state.queue.length && state.queue.length <= 5 ? `<p class="todo todo--low">${icon('bell')}<span>Only ${state.queue.length} left. The team gets a reminder to add more.</span></p>` : ''}</div>
      </div>
      ${state.queue.length ? `<div class="sent sent--q">${state.queue.map((c, i) => `<div class="sent__it"><button type="button" class="dcprev" data-act="q-style" data-id="${c.id}" aria-label="Change the design">${cardFace(c)}</button><b>${queueDay(i)}</b><span class="qacts"><button type="button" class="link" data-act="q-up" data-id="${c.id}" ${i ? '' : 'disabled'}>Earlier</button><button type="button" class="link" data-act="q-del" data-id="${c.id}">Remove</button></span></div>`).join('')}</div><p class="muted" style="margin-top:10px">Tap a card to change its design.</p>` : ''}
    </section>
    <section class="sec"><h2>${icon('send')}Sent cards</h2><div class="sent">${state.cards.map((c) => `<div class="sent__it"><div class="dcprev">${cardFace(c)}</div><span class="muted">${esc(c.at)}${c.sample ? ' · sample' : ''}</span></div>`).join('')}</div></section>`;
}
function nudges() {
  const n = state.nudge; const [feat, title, text] = n.plan[n.day];
  const sw = (key, label, sub) => `<button type="button" class="swrow" data-act="ng-sw" data-k="${key}" aria-pressed="${n[key]}"><span><b>${label}</b><small>${sub}</small></span><i class="sw"></i></button>`;
  const times = (key, list) => `<div class="tabs">${list.map((x) => `<button type="button" data-act="ng-time" data-k="${key}" data-t="${x}" aria-pressed="${n[key] === x}">${x}</button>`).join('')}</div>`;
  return `${head('Daily nudges', 'Automatic reminders that bring people back to the app every day, until using it becomes a habit. Each morning points to a different part of the app.')}
    <div class="cols">
      <div>
        <div class="card pad" style="display:grid;gap:10px">
          ${sw('on', 'Send daily nudges', 'A morning nudge to start the day and an evening one to close it')}
          ${sw('sound', 'Play a sound', 'A soft chime with the nudge')}
          ${sw('skip', 'Skip people who are already done', 'If someone has used that part of the app today, they are not reminded')}
          <div class="field" style="margin:6px 0 0"><label>Morning nudge</label>${times('am', ['6:00 am', '7:00 am', '8:00 am'])}<span class="muted">Each participant can pick their own morning time in the app.</span></div>
          <div class="field" style="margin:0"><label>Evening nudge</label>${times('pm', ['8:00 pm', '8:30 pm', '9:00 pm'])}</div>
        </div>
        <section class="sec"><h2>${icon('bell')}The week's mornings</h2>
          <div class="card"><ul class="rows">${n.plan.map(([f, tt, bb], i) => `<li><button type="button" class="row ngday" data-act="ng-day" data-i="${i}" aria-current="${n.day === i}"><span class="ngday__d">${DAYS[i]}</span><span class="row__main"><b>${esc(tt)} <span class="tag tag--green" style="display:inline-block">${f}</span></b><span>${esc(bb)}</span></span></button></li>`).join('')}
            <li><div class="row ngday"><span class="ngday__d ngday__d--pm">Eve</span><span class="row__main"><b>${esc(n.evening[0])} <span class="tag tag--gold" style="display:inline-block">Every evening</span></b><span>${esc(n.evening[1])}</span></span></div></li></ul></div>
          <form class="card pad" data-form="ng-edit" style="margin-top:12px"><div class="field"><label for="ng-title">${DAYS[n.day]} morning: title</label><input id="ng-title" maxlength="40" value="${esc(title)}" /></div><div class="field"><label for="ng-text">Message</label><textarea id="ng-text" rows="2" maxlength="110">${esc(text)}</textarea></div><button class="btn btn--quiet btn--sm" type="submit">Save wording</button><p class="muted" style="margin-top:10px">These lines are my draft wording. Change any of them to Jitu bhaiya's own words.</p></form>
        </section>
      </div>
      <div><p class="muted" style="margin-bottom:8px;font-weight:800">On the participant's phone</p>
        <div class="ngphone"><div class="ngbanner"><span class="ngbanner__app">${DC_STAR}</span><span class="ngbanner__main"><span class="ngbanner__top"><b>MAGIC 365</b><time>${esc(n.am)}</time></span><b>${esc(title)}</b><span>${esc(text)}</span><span class="ngbanner__streak">${icon('spark')}5 days in a row</span></span></div></div>
        <button type="button" class="btn btn--quiet btn--sm" data-act="ng-hear" style="margin-top:12px">${icon('play')}Hear the sound</button>
        <p class="muted" style="margin-top:12px">The nudge shows how many days in a row the person has opened the app, so they want to keep the chain going. Tapping it opens ${esc(feat)} directly.</p>
        <p class="card pad note">${icon('lock')}<span>The team sees who was reminded and who opened the app, never what anyone wrote.</span></p>
      </div>
    </div>`;
}
function pointers() {
  return `${head('Session pointers', 'Lines from the session, in Jitu bhaiya\'s words. Participants see one a day on their home screen, in this order, then the list starts again.')}
    <div class="cols">
      <div class="card">${state.pointers.length ? `<ul class="rows">${state.pointers.map((x, i) => `<li class="ptr"><span class="ptr__n">${i + 1}</span><p>${esc(x)}</p><button type="button" class="link" data-act="ptr-del" data-i="${i}">Remove</button></li>`).join('')}</ul>` : '<p class="empty">No pointers yet.</p>'}</div>
      <form class="card pad" data-form="ptr"><div class="field"><label for="ptr-input">Add a pointer</label><textarea id="ptr-input" rows="3" maxlength="140" placeholder="Type the line exactly as it was said in the session"></textarea></div><button class="btn" type="submit">${icon('plus')}Add pointer</button><p class="muted" style="margin-top:12px">Only the one example line is here for now. The real list comes from Jitu bhaiya.</p></form>
    </div>`;
}

function people() {
  const q = state.q.trim().toLowerCase();
  const rows = state.people.filter((p) => !q || `${p.name} ${p.city}`.toLowerCase().includes(q));
  const tabs = `<div class="tabs"><button type="button" data-act="people-tab" data-t="in" aria-pressed="${state.peopleTab === 'in'}">In the app <i class="badge">${state.people.length}</i></button><button type="button" data-act="people-tab" data-t="req" aria-pressed="${state.peopleTab === 'req'}">Access requests <i class="badge">${state.requests.length}</i></button></div>`;
  const body = state.peopleTab === 'in'
    ? `<div class="card">${rows.length ? `<table><thead><tr><th>Name</th><th>Phone</th><th>City</th><th>Joined</th><th>Opened the app</th><th></th></tr></thead><tbody>${rows.map((p) => `<tr><td><span class="who">${av(p)}${esc(p.name)}</span></td><td data-l="Phone">${esc(p.phone)}</td><td data-l="City">${esc(p.city)}</td><td data-l="Joined">${esc(p.joined)}</td><td data-l="Opened the app">${esc(p.seen)}</td><td><div class="acts"><button type="button" class="btn btn--quiet btn--sm" data-act="msg-person" data-id="${p.id}">${icon('chat')}Message</button><button type="button" class="btn btn--danger btn--sm" data-act="remove" data-id="${p.id}">Remove access</button></div></td></tr>`).join('')}</tbody></table>` : '<p class="empty">No one matches that search.</p>'}</div>`
    : `<div class="card">${state.requests.length ? `<ul class="rows">${state.requests.map((r) => `<li class="row">${av(r)}<span class="row__main"><b>${esc(r.name)} <span class="muted" style="display:inline;font-weight:600">${esc(r.phone)} · ${esc(r.at)}</span></b><span style="white-space:normal">${esc(r.note)}</span></span><div class="acts"><button type="button" class="btn btn--sm" data-act="req" data-id="${r.id}" data-ok="1">${icon('check')}Approve</button><button type="button" class="btn btn--quiet btn--sm" data-act="req" data-id="${r.id}">Decline</button></div></li>`).join('')}</ul>` : '<p class="empty">No requests waiting.</p>'}</div>`;
  return `${head('Participants', 'Who can open the app. Confirmed registrations get in on their own; anyone else asks here.', state.peopleTab === 'in' ? `<input class="search" id="search" type="search" placeholder="Search name or city" value="${esc(state.q)}" aria-label="Search" />` : '')}
    <div style="margin-bottom:14px">${tabs}</div>${body}`;
}

const quiet = () => state.people.filter((p) => p.days >= 7);
function activity() {
  const n = state.people.length;
  const today = state.people.filter((p) => p.days === 0).length;
  const week = state.people.filter((p) => p.days < 7).length;
  const tile = (v, label, of, ic, tone) => `<div class="card astat astat--${tone}"><span class="astat__ic">${icon(ic)}</span><b>${v}<i>/${of}</i></b><span>${esc(label)}</span></div>`;
  const bars = FEATURES.map(([k, label]) => { const c = state.people.filter((p) => p.used.includes(k)).length; return `<li class="fbar fbar--ic"><span><em class="fic fic--${k}">${icon(FEAT_IC[k])}</em>${k === 'connect' ? 'Feed' : label}</span><div class="fbar__track"><i style="width:${Math.round((c / n) * 100)}%"></i></div><b>${c} of ${n}</b></li>`; }).join('');
  const rows = [...state.people].sort((a, b) => b.days - a.days).map((p) => `<tr><td><span class="who">${av(p)}${esc(p.name)}</span></td><td data-l="Opened the app">${p.days >= 7 ? `<span class="tag tag--red">${esc(p.seen)}</span>` : esc(p.seen)}</td><td data-l="Used this week"><span class="fdots">${FEATURES.map(([k, label]) => `<span class="fdot fdot--ic ${p.used.includes(k) ? 'is-on' : ''}" title="${label}">${icon(FEAT_IC[k])}${k === 'connect' ? 'Feed' : label}</span>`).join('')}</span></td><td><div class="acts">${p.nudged ? '<span class="tag tag--green">Nudge sent</span>' : `<button type="button" class="btn btn--quiet btn--sm" data-act="nudge" data-id="${p.id}">${icon('bell')}Nudge</button>`}<button type="button" class="btn btn--quiet btn--sm" data-act="msg-person" data-id="${p.id}">${icon('chat')}Message</button></div></td></tr>`).join('');
  const q = quiet().filter((p) => !p.nudged);
  return `${head('Activity', 'Who is using the app and which features, so the team can encourage the quiet ones. It shows use only, never what anyone wrote.')}
    <div class="astats astats--3">${tile(today, 'Active today', n, 'user', 'green')}${tile(week, 'Active this week', n, 'pulse', 'blue')}${tile(quiet().length, 'Quiet for 7 days or more', n, 'moon', 'coral')}</div>
    <section class="sec"><h2>${icon('chart')}Features used this week</h2><div class="card pad"><ul class="fbars">${bars}</ul><p class="muted" style="margin-top:10px">Counts people who used the feature at least once this week.</p></div></section>
    <section class="sec"><div class="sec__row"><h2>${icon('people')}By participant</h2>${q.length ? `<button type="button" class="btn btn--sm" data-act="nudge-all">${icon('bell')}Nudge all ${q.length} quiet</button>` : ''}</div>
      <div class="card"><table><thead><tr><th>Name</th><th>Opened the app</th><th>Used this week</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:10px">A nudge is a friendly notification from the team, for example "We miss you. Take two minutes for today's habits." A message opens a private chat.</p></section>`;
}
function wins() {
  const mine = state.convs.flatMap((c) => c.msgs.filter((m) => m.ach).map((m) => ({ p: person(c.who), text: m.text, at: m.at, file: m.file, to: 'jitu', conv: c.id })));
  const all = state.posts.filter((x) => !x.team && !x.hidden).map((x) => ({ p: person(x.who), text: x.text, at: x.at, to: 'all', cheers: x.cheers }));
  const list = [...mine, ...all].filter((w) => w.to === (state.winFilter === 'all' ? 'all' : 'jitu'));
  const tab = (id, label, n) => `<button type="button" data-act="win-filter" data-f="${id}" aria-pressed="${state.winFilter === id}">${label} <i class="badge">${n}</i></button>`;
  return `${head('Achievements', state.winFilter === 'all' ? 'Achievements people posted for the whole community.' : 'Achievements people sent privately to Jitu bhaiya.')}
    <div style="margin-bottom:14px"><div class="tabs">${tab('jitu', 'Sent to me', mine.length)}${tab('all', 'Community', all.length)}</div></div>
    <div class="card">${list.length ? `<ul class="rows">${list.map((w) => `<li class="post">${av(w.p)}<div class="post__main"><div class="post__top"><b>${esc(w.p.name)}</b><span class="tag ${w.to === 'jitu' ? 'tag--green' : 'tag--gold'}">${w.to === 'jitu' ? 'To Jitu bhaiya' : 'Community'}</span><span class="when">${esc(w.at)}</span></div><p>${esc(w.text)}</p>${w.file ? `<button type="button" class="bub__file" style="margin:0 0 8px" data-act="peek" data-file="${esc(w.file)}" data-who="${esc(w.p.name)}" data-text="${esc(w.text)}">${icon('clip')}${esc(w.file)}</button>` : ''}<div class="post__foot">${w.to === 'all' ? `<span>${icon('heart')}${w.cheers} cheers</span>` : ''}<button type="button" class="btn btn--quiet btn--sm" data-act="msg-person" data-id="${w.p.id}" data-text="Congratulations! So happy to see this.">${icon('star')}Congratulate</button></div></div></li>`).join('')}</ul>` : '<p class="empty">Nothing shared here yet.</p>'}</div>`;
}
function progress() {
  const withGoals = state.people.filter((p) => prog(p)[0] > 0);
  const none = state.people.filter((p) => prog(p)[0] === 0);
  const groups = BANDS.map((b) => { const ppl = withGoals.filter((p) => bandOf(p) === b).sort((x, y) => prog(y)[1] - prog(x)[1]); return `
    <section class="sec"><div class="sec__row"><h2>${icon(BAND_IC[b.id] || 'flag')}${b.label} <span class="muted" style="font-family:var(--font-body);text-transform:none">${b.sub}</span></h2><span class="tag tag--${b.id}">${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}</span></div>
      <p class="todo todo--${b.id}">${icon('spark')}<span><b>What to do:</b> ${b.todo}</span></p>
      <div class="card">${ppl.length ? `<ul class="rows">${ppl.map((p) => `<li class="row pg">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>${prog(p)[0]} goals set</span></span><div class="pg__bar pg__bar--${b.id}"><i style="width:${prog(p)[1]}%"></i></div><b class="pg__pct">${prog(p)[1]}%</b><button type="button" class="btn ${b.id === 'high' ? '' : 'btn--quiet'} btn--sm" data-act="msg-person" data-id="${p.id}" data-text="${esc(b.text)}">${icon(b.id === 'high' ? 'star' : 'chat')}${b.act}</button></li>`).join('')}</ul>` : '<p class="empty">No one here right now.</p>'}</div></section>`; }).join('');
  const tile = (b) => `<div class="card tile tile--${b.id}"><span class="astat__ic bic--${b.id}">${icon(BAND_IC[b.id])}</span><b>${withGoals.filter((p) => bandOf(p) === b).length}<i>/${state.people.length}</i></b><span>${b.label}<br>${b.sub}</span></div>`;
  return `${head('Goal progress', 'How far each person is with their goals for the year, as one percent. You see the number, never the goals.')}
    <div class="tiles tiles--5">${BANDS.map(tile).join('')}</div>
    <p class="card pad note">${icon('lock')}<span>For this to be fair, the app will tell participants clearly: "Jitu bhaiya can see your overall progress percent, so he can cheer you on. Your goals stay private." It is not switched on anywhere yet.</span></p>
    ${groups}
    ${none.length ? `<section class="sec"><h2>${icon('flag')}No goals set yet</h2><div class="card"><ul class="rows">${none.map((p) => `<li class="row">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>Has not added a goal</span></span><button type="button" class="btn btn--quiet btn--sm" data-act="nudge" data-id="${p.id}">${icon('bell')}${p.nudged ? 'Nudge sent' : 'Nudge'}</button></li>`).join('')}</ul></div></section>` : ''}`;
}
// Phone view: four main tabs and "More" for the rest.
const MAIN = ['overview', 'activity', 'messages', 'progress'];
const SHORT = { overview: 'Home', activity: 'Activity', messages: 'Messages', progress: 'Goals' };
// Analytics: the whole group in numbers. Totals only, with sample figures in this preview; never anything a person wrote.
const WEEK = [['Sun', 3], ['Mon', 5], ['Tue', 4], ['Wed', 6], ['Thu', 5], ['Fri', 4], ['Sat', 6]]; // people who opened the app each day (sample)
const REACTS = [['❤️', 'Love', 46], ['👏', 'Clap', 31], ['🔥', 'Fire', 24], ['🙏', 'Thanks', 17], ['💪', 'Strong', 12]]; // sample
const FEAT_IC = { goals: 'target', todo: 'todo', habits: 'loop', connect: 'people', review: 'spark' };
function analytics() {
  const n = state.people.length; const week = state.people.filter((p) => p.days < 7).length; const today = state.people.filter((p) => p.days === 0).length;
  const withGoals = state.people.filter((p) => prog(p)[0] > 0); const avg = withGoals.length ? Math.round(withGoals.reduce((a, p) => a + prog(p)[1], 0) / withGoals.length) : 0;
  const posts = state.posts.filter((x) => !x.hidden && !x.team).length; const wins = state.convs.reduce((a, c) => a + c.msgs.filter((m) => m.ach).length, 0) + posts;
  const reacts = REACTS.reduce((a, r) => a + r[2], 0); const top = Math.max(...WEEK.map((d) => d[1]));
  const stat = (ic, tone, value, label, tab) => `<button type="button" class="card astat astat--${tone}" data-act="tab" data-tab="${tab}"><span class="astat__ic">${icon(ic)}</span><b>${value}</b><span>${esc(label)}</span></button>`;
  const bands = BANDS.map((b) => ({ b, c: withGoals.filter((p) => bandOf(p) === b).length })).filter((x) => x.c);
  return `${head('Analytics', 'The whole group at a glance. Totals only, never what anyone wrote. Numbers in this preview are samples.')}
    <div class="astats">
      ${stat('user', 'green', `${today}<i>/${n}</i>`, 'Active today', 'activity')}
      ${stat('pulse', 'blue', `${week}<i>/${n}</i>`, 'Active this week', 'activity')}
      ${stat('fire', 'coral', '6', 'Average days in a row', 'activity')}
      ${stat('target', 'violet', `${avg}%`, 'Average goal progress', 'progress')}
      ${stat('people', 'saffron', posts, 'Feed posts this week', 'community')}
      ${stat('heart', 'coral', reacts, 'Reactions given', 'community')}
      ${stat('star', 'gold', wins, 'Achievements shared', 'wins')}
      ${stat('eye', 'green', '4<i>/' + n + '</i>', "Opened today's card", 'card')}
    </div>
    <section class="sec"><h2>${icon('pulse')}App opens, last 7 days</h2>
      <div class="card pad"><div class="abars" role="img" aria-label="People who opened the app each day this week">${WEEK.map(([d, v], i) => `<div class="abar ${i === WEEK.length - 1 ? 'is-today' : ''}"><b>${v}</b><i style="height:${Math.round((v / top) * 100)}%"></i><span>${d}</span></div>`).join('')}</div>
      <p class="muted" style="margin-top:10px">People who opened the app on each day.</p></div></section>
    <section class="sec"><h2>${icon('chart')}Features used this week</h2>
      <div class="card pad"><ul class="fbars">${FEATURES.map(([k, label]) => { const c = state.people.filter((p) => p.used.includes(k)).length; return `<li class="fbar fbar--ic"><span><em class="fic fic--${k}">${icon(FEAT_IC[k])}</em>${k === 'connect' ? 'Feed' : label}</span><div class="fbar__track"><i style="width:${Math.round((c / n) * 100)}%"></i></div><b>${c} of ${n}</b></li>`; }).join('')}</ul></div></section>
    <section class="sec"><h2>${icon('target')}Goal progress of the group</h2>
      <div class="card pad"><div class="astack">${bands.map(({ b, c }) => `<i class="astack--${b.id}" style="flex:${c}" title="${b.label}">${c}</i>`).join('')}</div>
      <ul class="alegend">${bands.map(({ b, c }) => `<li><i class="astack--${b.id}"></i><b>${b.label}</b><span>${b.sub}</span><em>${c}</em></li>`).join('')}</ul>
      <p class="muted" style="margin-top:10px">Only each person's overall percent is counted, never the goals themselves.</p></div></section>
    <section class="sec"><h2>${icon('heart')}Reactions on the Feed</h2>
      <div class="card pad"><div class="areacts">${REACTS.map(([e, label, c]) => `<div><span>${e}</span><b>${c}</b><small>${label}</small></div>`).join('')}</div></div></section>`;
}
function floatEmojis(from, emoji) { // a small burst that floats up from the tapped reaction
  const r = from.getBoundingClientRect();
  for (let i = 0; i < 10; i++) { const s = document.createElement('span'); s.className = 'femoji'; s.textContent = emoji; s.style.left = `${r.left + r.width / 2 + (Math.random() * 60 - 30)}px`; s.style.top = `${r.top}px`; s.style.setProperty('--dx', `${Math.random() * 80 - 40}px`); s.style.animationDelay = `${i * 45}ms`; document.body.appendChild(s); setTimeout(() => s.remove(), 1700); }
}
function more() {
  const counts = { people: state.requests.length };
  return `${head('More', 'Everything else in the console.')}
    <div class="card more"><ul class="rows">${TABS.filter(([id]) => !MAIN.includes(id)).map(([id, label, ic]) => `<li><button type="button" class="row" data-act="tab" data-tab="${id}"><span class="nt astat--${TAB_TONE[id] || 'green'}">${icon(ic)}</span><span>${label}</span>${counts[id] ? `<i class="badge">${counts[id]}</i>` : ''}<span class="chev">${icon('chev')}</span></button></li>`).join('')}</ul></div>`;
}
const wide = window.matchMedia('(min-width: 861px)');
const roomy = window.matchMedia('(min-width: 480px)'); // wider than a phone: the phone view sits in a phone frame, on tablets too
const narrow = () => state.phone || !wide.matches;
const VIEWS = { analytics, card, nudges, more, wins, progress, overview, activity, messages, community, announce, pointers, people };
function render() {
  const counts = { messages: waiting(), people: state.requests.length };
  const isNarrow = narrow();
  if (!isNarrow && state.tab === 'more') state.tab = 'overview';
  document.body.classList.toggle('narrow', isNarrow);
  document.body.classList.toggle('framed', roomy.matches && (state.phone || !wide.matches));
  $('#pbar').innerHTML = wide.matches ? `<span>Preview · sample data · not live</span><div class="pbar__seg"><button type="button" data-act="view" data-v="phone" aria-pressed="${state.phone}">Phone app</button><button type="button" data-act="view" data-v="wide" aria-pressed="${!state.phone}">Computer</button></div>` : '<span>Preview · sample data · not live</span>';
  const btn = (id, label, ic, on, n) => `<button type="button" data-act="tab" data-tab="${id}" ${on ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${n ? `<i class="badge">${n}</i>` : ''}</button>`;
  $('#nav').innerHTML = isNarrow
    ? TABS.filter(([id]) => MAIN.includes(id)).map(([id, , ic]) => btn(id, SHORT[id], ic, state.tab === id, counts[id])).join('') + btn('more', 'More', 'dots', !MAIN.includes(state.tab), counts.people)
    : TABS.map(([id, label, ic]) => btn(id, label, ic, state.tab === id, counts[id])).join('');
  $('#main').innerHTML = VIEWS[state.tab]();
  state.convIn = false; state.sentNow = false;
  const th = $('#thread'); if (th) th.scrollTop = th.scrollHeight;
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act;
  if (a === 'peek') { // a small window over the page; the photo is never downloaded
    $('#peek').innerHTML = `<div class="peek__box" role="dialog" aria-modal="true" aria-label="${esc(el.dataset.file)}"><div class="peek__head"><div><b>${esc(el.dataset.who)}</b><span>${esc(el.dataset.file)}</span></div><button type="button" class="peek__x" data-act="peek-close" aria-label="Close">${icon('x')}</button></div><div class="peek__img"><span>Sample photo</span><small>The participant's real photo shows here</small></div><p>${esc(el.dataset.text)}</p></div>`;
    $('#peek').hidden = false; return;
  }
  if (a === 'view') { state.phone = el.dataset.v === 'phone'; render(); return; }
  if (a === 'peek-close') { $('#peek').hidden = true; return; }
  if (a === 'tab') { state.tab = el.dataset.tab; state.convId = null; state.draft = ''; window.scrollTo(0, 0); $('#main').scrollTop = 0; }
  else if (a === 'conv') { state.tab = 'messages'; state.convId = el.dataset.id; state.convIn = true; state.convs.find((c) => c.id === state.convId).unread = 0; }
  else if (a === 'conv-back') state.convId = null;
  else if (a === 'msg-filter') state.msgFilter = el.dataset.f;
  else if (a === 'msg-react') { const m = state.convs.find((c) => c.id === state.convId).msgs[+el.dataset.i]; const on = m.react !== el.dataset.e; m.react = on ? el.dataset.e : null; if (on) floatEmojis(el, el.dataset.e); }
  else if (a === 'win-filter') state.winFilter = el.dataset.f;
  else if (a === 'card-time') { state.cardTime = el.dataset.t; toast(SAVED); }
  else if (a === 'q-del') { state.queue = state.queue.filter((c) => c.id !== el.dataset.id); toast('Removed. The later cards move one day earlier.'); }
  else if (a === 'q-up') { const i = state.queue.findIndex((c) => c.id === el.dataset.id); if (i > 0) [state.queue[i - 1], state.queue[i]] = [state.queue[i], state.queue[i - 1]]; }
  else if (a === 'q-style') { const c = state.queue.find((k) => k.id === el.dataset.id); c.style = (c.style + 1) % DC_STYLES; }
  else if (a === 'card-sym') state.cardDraft.symbol = el.dataset.s;
  else if (a === 'card-style') state.cardDraft.style = Number(el.dataset.i);
  else if (a === 'card-shuffle') { state.cardDraft.style = (state.cardDraft.style + 1 + Math.floor(Math.random() * (DC_STYLES - 1))) % DC_STYLES; state.cardDraft.symbol = Object.keys(SYM)[Math.floor(Math.random() * 8)]; }
  else if (a === 'ng-sw') { state.nudge[el.dataset.k] = !state.nudge[el.dataset.k]; if (el.dataset.k === 'sound' && state.nudge.sound) chime(); toast(SAVED); }
  else if (a === 'ng-time') { state.nudge[el.dataset.k] = el.dataset.t; toast(SAVED); }
  else if (a === 'ng-day') state.nudge.day = Number(el.dataset.i);
  else if (a === 'ng-hear') { chime(); return; }
  else if (a === 'nudge') { const p = person(el.dataset.id); p.nudged = true; toast(`Nudge sent to ${p.name} (preview only)`); }
  else if (a === 'nudge-all') { const q = quiet().filter((p) => !p.nudged); q.forEach((p) => { p.nudged = true; }); toast(`Nudge sent to ${q.length} people (preview only)`); }
  else if (a === 'post-hide') { const x = state.posts.find((k) => k.id === el.dataset.id); x.hidden = !x.hidden; toast(x.hidden ? 'Hidden from the Feed' : 'Showing again'); }
  else if (a === 'ptr-del') { state.pointers.splice(Number(el.dataset.i), 1); toast(SAVED); }
  else if (a === 'people-tab') { state.tab = 'people'; state.peopleTab = el.dataset.t; }
  else if (a === 'req') {
    const r = state.requests.find((k) => k.id === el.dataset.id);
    state.requests = state.requests.filter((k) => k !== r);
    if (el.dataset.ok) { state.people.unshift({ id: `p${Date.now()}`, name: r.name, av: r.av, city: 'Not given', joined: 'Today', seen: 'Not opened yet', days: 99, used: [], nudged: false, phone: r.phone }); toast(`${r.name} can now open the app`); } else toast('Request declined');
  } else if (a === 'remove') { const p = person(el.dataset.id); if (el.dataset.sure) { state.people = state.people.filter((k) => k !== p); state.convs = state.convs.filter((c) => c.who !== p.id); state.posts = state.posts.filter((x) => x.who !== p.id); toast(`${p.name} can no longer open the app`); } else { el.dataset.sure = '1'; el.textContent = 'Tap again to remove'; return; } }
  else if (a === 'msg-person') {
    let c = state.convs.find((k) => k.who === el.dataset.id);
    if (!c) { c = { id: `c${Date.now()}`, who: el.dataset.id, unread: 0, msgs: [] }; state.convs.unshift(c); }
    state.tab = 'messages'; state.convId = c.id; state.draft = el.dataset.text || '';
  }
  render();
});
document.addEventListener('click', (e) => { if (e.target.id === 'peek') e.target.hidden = true; });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') $('#peek').hidden = true; });
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target.dataset.form;
  const val = (id) => $(id).value.trim();
  if (f === 'reply') { const text = val('#reply-input'); if (!text) return; state.draft = ''; state.convs.find((c) => c.id === state.convId).msgs.push({ from: 't', text, at: 'Just now', fresh: true }); state.sentNow = true; toast(SAVED); }
  else if (f === 'post') { const text = val('#post-input'); if (!text) return; state.posts.unshift({ id: `u${Date.now()}`, who: 'team', text, at: 'Just now', cheers: 0, hidden: false, team: true }); toast(SAVED); }
  else if (f === 'ann') { const title = val('#ann-title'); const body = val('#ann-body'); if (!title || !body) { toast('Add a title and a message'); return; } if (state.annVideo && !ytId(state.annVideo)) { toast('Check the YouTube link'); return; } state.anns.unshift({ id: `a${Date.now()}`, title, body, at: 'Just now', video: Boolean(state.annVideo) }); state.annVideo = ''; toast(SAVED); }
  else if (f === 'card') { const d = state.cardDraft; if (!d.text.trim()) { toast('Write your message first'); return; } state.cards.unshift({ id: `k${Date.now()}`, text: d.text.trim(), symbol: d.symbol === 'auto' ? autoSym(d.text, d.style) : d.symbol, style: d.style, at: 'Just now' }); state.cardDraft = { text: '', symbol: 'auto', style: (d.style + 1) % DC_STYLES }; toast('Card sent to everyone (preview only)'); }
  else if (f === 'card-bulk') { const r = linesToCards($('#bulk-text').value); if (!r.added && !r.long) { toast('Paste your messages first'); return; } toast(`${r.added} cards scheduled${r.long ? `, ${r.long} too long and left out` : ''} (preview only)`); }
  else if (f === 'ng-edit') { const p = state.nudge.plan[state.nudge.day]; p[1] = val('#ng-title') || p[1]; p[2] = val('#ng-text') || p[2]; toast(SAVED); }
  else if (f === 'ptr') { const text = val('#ptr-input'); if (!text) return; state.pointers.push(text); toast(SAVED); }
  render();
});
document.addEventListener('change', (e) => { // show the attached video once a link is pasted, keeping what was typed
  if (e.target.id !== 'ann-video') return;
  const keep = { t: $('#ann-title').value, b: $('#ann-body').value };
  state.annVideo = e.target.value.trim(); render();
  $('#ann-title').value = keep.t; $('#ann-body').value = keep.b;
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'card-text') { state.cardDraft.text = e.target.value; $('#card-prev').innerHTML = cardFace(state.cardDraft); $('#card-count').textContent = `${e.target.value.length}/140 · short lines look best`; return; } // the card redraws as you type
  if (e.target.id !== 'search') return;
  state.q = e.target.value; render();
  const s = $('#search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length);
});
render();
wide.addEventListener('change', render);
roomy.addEventListener('change', render);

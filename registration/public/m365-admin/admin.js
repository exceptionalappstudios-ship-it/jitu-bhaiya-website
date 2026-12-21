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
};
const icon = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[n]}"/></svg>`;

// used: which features the person opened and used this week. Only yes or no per feature, never what is inside.
const FEATURES = [['goals', 'Goals'], ['todo', 'To-do'], ['habits', 'Habits'], ['connect', 'Connect'], ['review', 'Reflection']];
const P = (id, name, av, city, joined, seen, days, used) => ({ id, name, av, city, joined, seen, days, used: used.split(' ').filter(Boolean), nudged: false, phone: `98XXX XXX${id.slice(1).padStart(2, '0')}` });
const state = {
  phone: true, tab: 'overview', convId: null, winFilter: 'both', draft: '', annVideo: '', peopleTab: 'in', q: '',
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
};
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

const TABS = [['overview', 'Overview', 'home'], ['activity', 'Activity', 'pulse'], ['wins', 'Achievements', 'star'], ['progress', 'Goal progress', 'flag'], ['messages', 'Messages', 'chat'], ['community', 'Community', 'people'], ['announce', 'Announcements', 'bell'], ['pointers', 'Session pointers', 'spark'], ['people', 'Participants', 'user']];
const head = (title, sub, right = '') => `<header class="head"><div><h1 class="display">${esc(title)}</h1><p>${esc(sub)}</p></div>${right}</header>`;

function overview() {
  const tile = (n, label, tab, of = '') => `<button type="button" class="card tile" data-act="tab" data-tab="${tab}"><b>${n}${of ? `<i>/${of}</i>` : ''}</b><span>${esc(label)}</span></button>`;
  const needs = [
    ...state.convs.filter((c) => c.unread).map((c) => ({ p: person(c.who), text: c.msgs.at(-1).text, at: c.msgs.at(-1).at, act: `data-act="conv" data-id="${c.id}"`, label: 'New message' })),
    ...state.requests.map((r) => ({ p: r, text: r.note, at: r.at, act: 'data-act="people-tab" data-t="req"', label: 'Access request' })),
  ];
  return `${head('Overview', 'What needs the team today.')}
    <div class="tiles">
      ${tile(state.people.length, 'Participants in the app', 'people', state.seats)}
      ${tile(waiting(), 'Messages waiting for a reply', 'messages')}
      ${tile(state.posts.filter((x) => !x.hidden).length, 'Community posts', 'community')}
      ${tile(state.people.filter((p) => p.days < 7).length, 'Active this week', 'activity', state.people.length)}
    </div>
    <section class="sec"><h2>Needs you</h2>
      <div class="card">${needs.length ? `<ul class="rows">${needs.map((n) => `<li><button type="button" class="row" ${n.act}>${av(n.p)}<span class="row__main"><b>${esc(n.p.name)} <span class="tag tag--gold" style="display:inline-block">${n.label}</span></b><span>${esc(n.text)}</span></span><time>${esc(n.at)}</time></button></li>`).join('')}</ul>` : '<p class="empty">All caught up.</p>'}</div>
    </section>
    <div class="card privacy">
      <div class="yes"><h3>${icon('check')}What the team can see</h3><ul>
        ${['Messages a participant sends to Jitu bhaiya', 'Achievements and posts shared with the community', 'Name, photo and phone number, to manage access', 'When the app was opened and which features were used', 'Overall goal progress as a percent'].map((x) => `<li>${icon('check')}<span>${x}</span></li>`).join('')}</ul></div>
      <div class="no"><h3>${icon('lock')}Always private to the participant</h3><ul>
        ${['What their goals and milestones are', 'What is on their to-do list', 'Which habits they keep, and their streaks', 'Gratitude journal entries', 'Weekly reflection answers'].map((x) => `<li>${icon('x')}<span>${x}</span></li>`).join('')}</ul>
        <p class="muted" style="margin-top:8px">The team sees that a feature was used, never what is inside it.</p></div>
    </div>`;
}

function messages() {
  const open = state.convs.find((c) => c.id === state.convId);
  const list = state.convs.map((c) => { const p = person(c.who); const last = c.msgs.at(-1); return `<li><button type="button" class="row" data-act="conv" data-id="${c.id}" aria-current="${open?.id === c.id}">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>${last.from === 't' ? 'You: ' : ''}${esc(last.text)}</span></span>${c.unread ? `<i class="badge">${c.unread}</i>` : `<time>${esc(last.at.split(',')[0])}</time>`}</button></li>`; }).join('');
  const thread = open ? `
    <div class="thread__head"><button type="button" class="btn btn--quiet btn--sm thread__back" data-act="conv-back">${icon('back')}All</button>${av(person(open.who))}<div><b>${esc(person(open.who).name)}</b><div class="muted">${esc(person(open.who).city)} · ${esc(person(open.who).phone)}</div></div></div>
    <div class="thread__body" id="thread">${open.msgs.map((m) => `<div class="bub ${m.from === 't' ? 'bub--team' : ''}">${m.ach ? '<span class="tag tag--gold">Achievement</span><br>' : ''}${esc(m.text)}${m.file ? `<br><button type="button" class="bub__file" data-act="peek" data-file="${esc(m.file)}" data-who="${esc(person(open.who).name)}" data-text="${esc(m.text)}">${icon('clip')}${esc(m.file)}</button>` : ''}<small>${m.from === 't' ? 'Jitu bhaiya · ' : ''}${esc(m.at)}</small></div>`).join('')}</div>
    <form class="reply" data-form="reply"><textarea id="reply-input" rows="1" placeholder="Reply as Jitu bhaiya" aria-label="Reply">${esc(state.draft)}</textarea><button class="btn" type="submit">${icon('send')}Send</button></form>`
    : '<p class="empty" style="margin:auto">Choose a conversation to read and reply.</p>';
  return `${head('Messages', 'Private messages participants sent to Jitu bhaiya. Only the people he authorises can read and reply.')}
    <div class="card inbox ${open ? 'has-open' : ''}"><ul class="rows inbox__list">${list}</ul><div class="thread">${thread}</div></div>`;
}

function community() {
  return `${head('Community', 'What participants shared with everyone. Hide a post if it does not belong; the person still sees their own post.')}
    <div class="cols">
      <div class="card"><ul class="rows">${state.posts.map((x) => { const p = person(x.who); return `<li class="post ${x.hidden ? 'is-hidden' : ''}">${av(p)}<div class="post__main"><div class="post__top"><b>${esc(p.name)}</b>${x.team ? '' : '<span class="tag tag--gold">Achievement</span>'}${x.team ? '<span class="tag tag--green">Team</span>' : ''}${x.hidden ? '<span class="tag">Hidden</span>' : ''}<span class="when">${esc(x.at)}</span></div><p>${esc(x.text)}</p><div class="post__foot"><span>${icon('heart')}${x.cheers} cheers</span><button type="button" class="link" data-act="post-hide" data-id="${x.id}">${x.hidden ? 'Show again' : 'Hide from community'}</button></div></div></li>`; }).join('')}</ul></div>
      <form class="card pad" data-form="post"><div class="field"><label for="post-input">Post to the community as the team</label><textarea id="post-input" rows="3" maxlength="400" placeholder="Write a message for everyone"></textarea></div><button class="btn" type="submit">${icon('send')}Post</button><p class="muted" style="margin-top:12px">For important news use an announcement. It shows as a gold card in Community and on every participant's home screen.</p></form>
    </div>`;
}

function announce() {
  return `${head('Announcements', 'One message to every participant, with a video if you like. It appears on their home screen, in Community and in their notifications.')}
    <div class="cols">
      <form class="card pad" data-form="ann"><div class="field"><label for="ann-title">Title</label><input id="ann-title" maxlength="60" placeholder="For example: Sunday is review day" /></div><div class="field"><label for="ann-body">Message</label><textarea id="ann-body" rows="4" maxlength="240" placeholder="A short message, up to 240 characters"></textarea></div><div class="field"><label for="ann-video">YouTube video link (optional)</label><input id="ann-video" inputmode="url" placeholder="Paste a YouTube link" value="${esc(state.annVideo)}" /><p class="muted">Paste the link of a video you uploaded to YouTube. Participants watch it inside the app.</p>${state.annVideo ? (ytId(state.annVideo) ? `<div class="vid" style="margin-top:8px"><span class="vid__play">${icon('play')}</span><span class="vid__label">Video attached</span></div>` : '<p class="muted" style="color:var(--danger);font-weight:700">That does not look like a YouTube link.</p>') : ''}</div><button class="btn" type="submit">${icon('bell')}Send to all ${state.people.length} participants</button></form>
      <div><div class="card"><ul class="rows">${state.anns.map((a) => `<li class="ann"><b>${esc(a.title)}</b><span>${esc(a.body)}</span>${a.video ? `<div class="vid vid--sm"><span class="vid__play">${icon('play')}</span><span class="vid__label">Video</span></div>` : ''}<div class="muted" style="margin-top:4px">Sent ${esc(a.at)} · everyone</div></li>`).join('')}</ul></div></div>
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
  const tile = (v, label, of) => `<div class="card tile"><b>${v}<i>/${of}</i></b><span>${esc(label)}</span></div>`;
  const bars = FEATURES.map(([k, label]) => { const c = state.people.filter((p) => p.used.includes(k)).length; return `<li class="fbar"><span>${label}</span><div class="fbar__track"><i style="width:${Math.round((c / n) * 100)}%"></i></div><b>${c} of ${n}</b></li>`; }).join('');
  const rows = [...state.people].sort((a, b) => b.days - a.days).map((p) => `<tr><td><span class="who">${av(p)}${esc(p.name)}</span></td><td data-l="Opened the app">${p.days >= 7 ? `<span class="tag tag--red">${esc(p.seen)}</span>` : esc(p.seen)}</td><td data-l="Used this week"><span class="fdots">${FEATURES.map(([k, label]) => `<span class="fdot ${p.used.includes(k) ? 'is-on' : ''}" title="${label}">${label}</span>`).join('')}</span></td><td><div class="acts">${p.nudged ? '<span class="tag tag--green">Nudge sent</span>' : `<button type="button" class="btn btn--quiet btn--sm" data-act="nudge" data-id="${p.id}">${icon('bell')}Nudge</button>`}<button type="button" class="btn btn--quiet btn--sm" data-act="msg-person" data-id="${p.id}">${icon('chat')}Message</button></div></td></tr>`).join('');
  const q = quiet().filter((p) => !p.nudged);
  return `${head('Activity', 'Who is using the app and which features, so the team can encourage the quiet ones. It shows use only, never what anyone wrote.')}
    <div class="tiles tiles--3">${tile(today, 'Active today', n)}${tile(week, 'Active this week', n)}${tile(quiet().length, 'Quiet for 7 days or more', n)}</div>
    <section class="sec"><h2>Features used this week</h2><div class="card pad"><ul class="fbars">${bars}</ul><p class="muted" style="margin-top:10px">Counts people who used the feature at least once this week.</p></div></section>
    <section class="sec"><div class="sec__row"><h2>By participant</h2>${q.length ? `<button type="button" class="btn btn--sm" data-act="nudge-all">${icon('bell')}Nudge all ${q.length} quiet</button>` : ''}</div>
      <div class="card"><table><thead><tr><th>Name</th><th>Opened the app</th><th>Used this week</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      <p class="muted" style="margin-top:10px">A nudge is a friendly notification from the team, for example "We miss you. Take two minutes for today's habits." A message opens a private chat.</p></section>`;
}
function wins() {
  const mine = state.convs.flatMap((c) => c.msgs.filter((m) => m.ach).map((m) => ({ p: person(c.who), text: m.text, at: m.at, file: m.file, to: 'jitu', conv: c.id })));
  const all = state.posts.filter((x) => !x.team && !x.hidden).map((x) => ({ p: person(x.who), text: x.text, at: x.at, to: 'all', cheers: x.cheers }));
  const list = [...mine, ...all].filter((w) => state.winFilter === 'both' || w.to === state.winFilter);
  const tab = (id, label, n) => `<button type="button" data-act="win-filter" data-f="${id}" aria-pressed="${state.winFilter === id}">${label} <i class="badge">${n}</i></button>`;
  return `${head('Achievements', 'Every achievement participants chose to share, with Jitu bhaiya privately or with the whole community.')}
    <div style="margin-bottom:14px"><div class="tabs">${tab('both', 'All', mine.length + all.length)}${tab('jitu', 'Shared with Jitu bhaiya', mine.length)}${tab('all', 'Shared with community', all.length)}</div></div>
    <div class="card">${list.length ? `<ul class="rows">${list.map((w) => `<li class="post">${av(w.p)}<div class="post__main"><div class="post__top"><b>${esc(w.p.name)}</b><span class="tag ${w.to === 'jitu' ? 'tag--green' : 'tag--gold'}">${w.to === 'jitu' ? 'To Jitu bhaiya' : 'Community'}</span><span class="when">${esc(w.at)}</span></div><p>${esc(w.text)}</p>${w.file ? `<button type="button" class="bub__file" style="margin:0 0 8px" data-act="peek" data-file="${esc(w.file)}" data-who="${esc(w.p.name)}" data-text="${esc(w.text)}">${icon('clip')}${esc(w.file)}</button>` : ''}<div class="post__foot">${w.to === 'all' ? `<span>${icon('heart')}${w.cheers} cheers</span>` : ''}<button type="button" class="btn btn--quiet btn--sm" data-act="msg-person" data-id="${w.p.id}" data-text="Congratulations! So happy to see this.">${icon('star')}Congratulate</button></div></div></li>`).join('')}</ul>` : '<p class="empty">Nothing shared here yet.</p>'}</div>`;
}
function progress() {
  const withGoals = state.people.filter((p) => prog(p)[0] > 0);
  const none = state.people.filter((p) => prog(p)[0] === 0);
  const groups = BANDS.map((b) => { const ppl = withGoals.filter((p) => bandOf(p) === b).sort((x, y) => prog(y)[1] - prog(x)[1]); return `
    <section class="sec"><div class="sec__row"><h2>${b.label} <span class="muted" style="font-family:var(--font-body);text-transform:none">${b.sub}</span></h2><span class="tag tag--${b.id}">${ppl.length} ${ppl.length === 1 ? 'person' : 'people'}</span></div>
      <p class="todo todo--${b.id}">${icon('spark')}<span><b>What to do:</b> ${b.todo}</span></p>
      <div class="card">${ppl.length ? `<ul class="rows">${ppl.map((p) => `<li class="row pg">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>${prog(p)[0]} goals set</span></span><div class="pg__bar pg__bar--${b.id}"><i style="width:${prog(p)[1]}%"></i></div><b class="pg__pct">${prog(p)[1]}%</b><button type="button" class="btn ${b.id === 'high' ? '' : 'btn--quiet'} btn--sm" data-act="msg-person" data-id="${p.id}" data-text="${esc(b.text)}">${icon(b.id === 'high' ? 'star' : 'chat')}${b.act}</button></li>`).join('')}</ul>` : '<p class="empty">No one here right now.</p>'}</div></section>`; }).join('');
  const tile = (b) => `<div class="card tile tile--${b.id}"><b>${withGoals.filter((p) => bandOf(p) === b).length}<i>/${state.people.length}</i></b><span>${b.label}<br>${b.sub}</span></div>`;
  return `${head('Goal progress', 'How far each person is with their goals for the year, as one percent. You see the number, never the goals.')}
    <div class="tiles tiles--5">${BANDS.map(tile).join('')}</div>
    <p class="card pad note">${icon('lock')}<span>For this to be fair, the app will tell participants clearly: "Jitu bhaiya can see your overall progress percent, so he can cheer you on. Your goals stay private." It is not switched on anywhere yet.</span></p>
    ${groups}
    ${none.length ? `<section class="sec"><h2>No goals set yet</h2><div class="card"><ul class="rows">${none.map((p) => `<li class="row">${av(p)}<span class="row__main"><b>${esc(p.name)}</b><span>Has not added a goal</span></span><button type="button" class="btn btn--quiet btn--sm" data-act="nudge" data-id="${p.id}">${icon('bell')}${p.nudged ? 'Nudge sent' : 'Nudge'}</button></li>`).join('')}</ul></div></section>` : ''}`;
}
// Phone view: four main tabs and "More" for the rest.
const MAIN = ['overview', 'activity', 'messages', 'progress'];
const SHORT = { overview: 'Home', activity: 'Activity', messages: 'Messages', progress: 'Goals' };
function more() {
  const counts = { people: state.requests.length };
  return `${head('More', 'Everything else in the console.')}
    <div class="card more"><ul class="rows">${TABS.filter(([id]) => !MAIN.includes(id)).map(([id, label, ic]) => `<li><button type="button" class="row" data-act="tab" data-tab="${id}"><span class="nt">${icon(ic)}</span><span>${label}</span>${counts[id] ? `<i class="badge">${counts[id]}</i>` : ''}<span class="chev">${icon('chev')}</span></button></li>`).join('')}</ul></div>`;
}
const wide = window.matchMedia('(min-width: 861px)');
const narrow = () => state.phone || !wide.matches;
const VIEWS = { more, wins, progress, overview, activity, messages, community, announce, pointers, people };
function render() {
  const counts = { messages: waiting(), people: state.requests.length };
  const isNarrow = narrow();
  if (!isNarrow && state.tab === 'more') state.tab = 'overview';
  document.body.classList.toggle('narrow', isNarrow);
  document.body.classList.toggle('framed', state.phone && wide.matches);
  $('#pbar').innerHTML = wide.matches ? `<span>Preview · sample data · not live</span><div class="pbar__seg"><button type="button" data-act="view" data-v="phone" aria-pressed="${state.phone}">Phone app</button><button type="button" data-act="view" data-v="wide" aria-pressed="${!state.phone}">Computer</button></div>` : '<span>Preview · sample data · not live</span>';
  const btn = (id, label, ic, on, n) => `<button type="button" data-act="tab" data-tab="${id}" ${on ? 'aria-current="page"' : ''}>${icon(ic)}<span>${label}</span>${n ? `<i class="badge">${n}</i>` : ''}</button>`;
  $('#nav').innerHTML = isNarrow
    ? TABS.filter(([id]) => MAIN.includes(id)).map(([id, , ic]) => btn(id, SHORT[id], ic, state.tab === id, counts[id])).join('') + btn('more', 'More', 'dots', !MAIN.includes(state.tab), counts.people)
    : TABS.map(([id, label, ic]) => btn(id, label, ic, state.tab === id, counts[id])).join('');
  $('#main').innerHTML = VIEWS[state.tab]();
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
  else if (a === 'conv') { state.tab = 'messages'; state.convId = el.dataset.id; state.convs.find((c) => c.id === state.convId).unread = 0; }
  else if (a === 'conv-back') state.convId = null;
  else if (a === 'win-filter') state.winFilter = el.dataset.f;
  else if (a === 'nudge') { const p = person(el.dataset.id); p.nudged = true; toast(`Nudge sent to ${p.name} (preview only)`); }
  else if (a === 'nudge-all') { const q = quiet().filter((p) => !p.nudged); q.forEach((p) => { p.nudged = true; }); toast(`Nudge sent to ${q.length} people (preview only)`); }
  else if (a === 'post-hide') { const x = state.posts.find((k) => k.id === el.dataset.id); x.hidden = !x.hidden; toast(x.hidden ? 'Hidden from the community' : 'Showing again'); }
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
  if (f === 'reply') { const text = val('#reply-input'); if (!text) return; state.draft = ''; state.convs.find((c) => c.id === state.convId).msgs.push({ from: 't', text, at: 'Just now' }); toast(SAVED); }
  else if (f === 'post') { const text = val('#post-input'); if (!text) return; state.posts.unshift({ id: `u${Date.now()}`, who: 'team', text, at: 'Just now', cheers: 0, hidden: false, team: true }); toast(SAVED); }
  else if (f === 'ann') { const title = val('#ann-title'); const body = val('#ann-body'); if (!title || !body) { toast('Add a title and a message'); return; } if (state.annVideo && !ytId(state.annVideo)) { toast('Check the YouTube link'); return; } state.anns.unshift({ id: `a${Date.now()}`, title, body, at: 'Just now', video: Boolean(state.annVideo) }); state.annVideo = ''; toast(SAVED); }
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
  if (e.target.id !== 'search') return;
  state.q = e.target.value; render();
  const s = $('#search'); s.focus(); s.setSelectionRange(s.value.length, s.value.length);
});
render();
wide.addEventListener('change', render);

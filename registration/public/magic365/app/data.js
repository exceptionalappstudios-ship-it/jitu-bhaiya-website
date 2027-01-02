// Where the home screen gets its content.
// Phase 1 runs on the sample set below. From the Access phase on, the same shapes
// come from the server (/api/m365/...), and this file keeps only the sample for previews.

// Event facts live in one place, never inside screens. The server's /api/config replaces these.
export const event = {
  name: 'Resolution Session 2027',
  startsAt: '2027-01-03T17:00:00+05:30',
  venue: 'Art of Living Main Centre, Sunpharma Rd., Vadodara',
  yearStart: '2027-01-01T00:00:00+05:30',
  yearDays: 365,
  registerUrl: 'https://jitendrakhimlani.com/magic365/',
};

// One letter per day of January 2027: d done, p partly, s skipped, anything else not logged.
function fill(pattern, extra = {}) {
  const day = (n) => `2027-01-${String(n).padStart(2, '0')}`;
  const logs = {};
  [...pattern].forEach((c, i) => { const v = { d: 'done', p: 'partial', s: 'skip' }[c]; if (v) logs[day(i + 1)] = v; });
  for (const [n, v] of Object.entries(extra)) logs[day(n)] = v;
  return logs;
}

// Text fields hold translation keys (s.*) so the sample reads naturally in each language.
// Bump when the sample's shape changes, so an open preview drops its older saved copy.
export const DATA_V = 20;

export function sample() {
  return {
    v: DATA_V,
    user: { nameKey: 's.name', cityKey: 's.city', phone: '98XXX XX210' },
    // Pointers from the session, shown one a day on Home. Only lines the team has given go here.
    pointers: ['s.ptr1'],
    // Habits. logs: one entry per day, 'done' | 'partial' | 'skip'. No entry means not logged.
    // schedule: { type: 'daily' } | { type: 'days', days: [0..6] } (Monday is 0) | { type: 'weekly', times }.
    habits: [
      { id: 'h1', nameKey: 's.h1', area: 'social', schedule: { type: 'daily' }, start: '2027-01-01', remind: '06:30', remindOn: true, paused: false, archived: false,
        logs: fill('ddd-ddddpdd-ddd', { 16: 'done' }), notes: {} },
      { id: 'h2', nameKey: 's.h2', area: 'personal', schedule: { type: 'daily' }, start: '2027-01-01', remind: '21:30', remindOn: false, paused: false, archived: false,
        logs: fill('d-dd-dpd-ddd-d-'), notes: {} },
      { id: 'h4', nameKey: 's.h4', area: 'health', schedule: { type: 'weekly', times: 5 }, start: '2027-01-01', remind: '18:00', remindOn: true, paused: false, archived: false,
        logs: fill('dd-dd-dds-dd-dd', { 16: 'done' }), notes: {} },
      { id: 'h5', nameKey: 's.h5', area: 'health', schedule: { type: 'daily' }, start: '2027-01-01', remind: null, remindOn: false, paused: true, archived: false,
        logs: fill('dd-d'), notes: {} },
    ],
    // Goals: text fields hold keys in the sample; anything the person types is stored as plain text.
    // Progress is the share of milestones done, so one tick moves the bar.
    goals: [
      { id: 'g1', pic: 'fitness', area: 'health', titleKey: 's.g1', whyKey: 's.g1w', target: '2027-10-29', shared: true, archived: false, moved: true,
        milestones: [{ id: 'g1a', textKey: 's.g1a', done: true }, { id: 'g1b', textKey: 's.g1n', done: false, due: '2027-01-20', time: '06:30' }, { id: 'g1c', textKey: 's.g1c', done: false, due: '2027-04-30' }, { id: 'g1d', textKey: 's.g1d', done: false }],
        updates: [{ id: 'u1', textKey: 's.g1u', at: '2027-01-14T07:10:00+05:30' }] },
      { id: 'g2', pic: 'career', area: 'career', titleKey: 's.g2', whyKey: 's.g2w', target: '2027-06-30', shared: false, archived: false, moved: true,
        milestones: [{ id: 'g2a', textKey: 's.g2a', done: true }, { id: 'g2b', textKey: 's.g2n', done: false }, { id: 'g2c', textKey: 's.g2c', done: false }],
        updates: [] },
      { id: 'g3', pic: 'travel', area: 'personal', titleKey: 's.g3', whyKey: 's.g3w', target: '2027-12-31', shared: false, archived: false, moved: false,
        milestones: [{ id: 'g3a', textKey: 's.g3a', done: true }, { id: 'g3b', textKey: 's.g3n', done: false }, { id: 'g3c', textKey: 's.g3c', done: false }],
        updates: [] },
      { id: 'g4', area: 'personal', titleKey: 's.g4', whyKey: 's.g4w', target: '2027-12-31', shared: false, archived: false, moved: true,
        milestones: [{ id: 'g4a', textKey: 's.g4a', done: true }, { id: 'g4b', textKey: 's.g4n', done: false }, { id: 'g4c', textKey: 's.g4c', done: false }],
        updates: [] },
      { id: 'g5', area: 'social', titleKey: 's.g5', whyKey: 's.g5w', target: '2027-12-31', shared: false, archived: false, moved: false,
        milestones: [], updates: [] },
    ],
    // My Day. Everything here is private to the participant: it never reaches the team's screens.
    // Sample text is a key (s.* or tag.*); what the person types is stored as plain text.
    // Tasks. pri: 'high' | 'normal'. High priority tasks due today show on Home. due: a day, or null for "anytime". time: 'HH:MM' or none; a reminder goes out at that time. repeat: null | 'daily' | 'weekly'. An unfinished task
    // with a past due date is carried over to today automatically.
    tasks: [
      { id: 't1', title: 's.t1', due: '2027-01-14', pri: 'normal', repeat: null, done: false },
      { id: 't2', title: 's.t2', due: '2027-01-16', pri: 'high', repeat: null, done: false },
      { id: 't3', title: 's.t3', due: '2027-01-16', pri: 'normal', repeat: 'weekly', done: false },
      { id: 't4', title: 's.t4', due: null, pri: 'normal', repeat: null, done: false },
      { id: 't5', title: 's.t5', due: '2027-01-20', pri: 'high', repeat: null, done: false },
      { id: 't7', title: 's.t7', due: '2027-01-16', time: '17:00', pri: 'normal', repeat: null, done: false },
      { id: 't8', title: 's.t8', due: null, pri: 'normal', repeat: null, done: false },
      { id: 't6', title: 's.t6', due: '2027-01-16', pri: 'normal', repeat: null, done: true },
    ],
    gratitude: {},
    // Card of the day: a line Jitu bhaiya writes in the team's app. symbol and style choose the drawing and the look.
    cards: [{ id: 'k1', text: 's.card1', symbol: 'lotus', style: 0, at: '2027-01-16T06:00:00+05:30', sample: true }],
    cardsOpen: [], // cards the person has turned over
    nudge: { on: true, sound: true, time: '07:00' }, // the daily nudge, set under the profile
    streak: 5, // days in a row the app was opened
    privacySeen: false, // the privacy welcome is shown once, at the first opening
    // Vision board: pictures (pic = a sample from ./vb, or src = the person's own photo) and word cards.
    vision: [
      { id: 'v1', kind: 'pic', pic: 'mountain', cap: 'Trek in the Himalayas' }, { id: 'v2', kind: 'word', text: 's.v1', tone: 'gold' },
      { id: 'v3', kind: 'pic', pic: 'house', cap: 's.v3' }, { id: 'v4', kind: 'pic', pic: 'fitness', cap: 'Fit and strong', look: 'sticker' },
      { id: 'v9', kind: 'word', text: 'Read 24 books', tone: 'ivory', look: 'stat' },
      { id: 'v8', kind: 'word', text: '1 international trip', tone: 'ivory', look: 'pass' },
      { id: 'v5', kind: 'pic', pic: 'family', cap: 'Time with family' }, { id: 'v6', kind: 'word', text: 's.v2', tone: 'emerald' },
      { id: 'v7', kind: 'pic', pic: 'meditation', cap: 'Meditate daily' },
    ], // gratitude journal by day: a list of lines, private
    reviews: {}, // weekly reflections by the week's Monday: { worked, next }
    // Achievements by day. Added on Home and in Connect.
    reflections: {
      '2027-01-15': { wins: ['s.r1w', 's.win'] },
      '2027-01-14': { wins: ['s.g1u'] },
    },
    // Connect: two chats. "jitu" is private, "community" is read by everyone in MAGIC 365.
    // Announcements are messages in the community chat with announce: true.
    people: { p1: { name: 's.m1' }, p2: { name: 's.m2' }, p3: { name: 's.m3' } },
    // Feed: progress in numbers, streaks and achievements. Never the goals, habits or to-dos themselves.
    feed: [
      { id: 'f1', from: 'p1', kind: 'win', body: 's.u1', at: '2027-01-12T06:10:00+05:30', sample: true, reacts: { heart: 9, clap: 3, fire: 2 }, cheers: [{ from: 'p2', k: 'great' }, { from: 'p3', k: 'keep' }] },
      { id: 'f2', from: 'p2', kind: 'progress', stats: { habits: [4, 5], todo: [3, 4], goals: 35, streak: 12 }, at: '2027-01-14T21:05:00+05:30', sample: true, reacts: { heart: 6, strong: 4 }, cheers: [{ from: 'p1', k: 'keep' }] },
      { id: 'f3', from: 'me', kind: 'win', body: 's.c3', pic: 'fitness', at: '2027-01-15T07:20:00+05:30', reacts: { heart: 3, clap: 2 }, cheers: [{ from: 'p1', k: 'congrats' }] },
      { id: 'f4', from: 'p1', kind: 'streak', n: 14, at: '2027-01-15T22:00:00+05:30', sample: true, reacts: { fire: 7, heart: 2 }, cheers: [] },
      { id: 'f5', from: 'p3', kind: 'win', body: 's.u3', pic: 'family', at: '2027-01-16T06:20:00+05:30', sample: true, reacts: { heart: 4, pray: 3 }, cheers: [{ from: 'p2', k: 'great' }] },
      { id: 'f6', from: 'p2', kind: 'goal', pct: 50, at: '2027-01-16T06:45:00+05:30', sample: true, reacts: { clap: 2 }, cheers: [] },
    ],
    feedSeen: ['f1', 'f2', 'f4', 'l1'],
    feedLikes: [{ id: 'l1', post: 'f3', from: 'p1', k: 'congrats', at: '2027-01-15T09:00:00+05:30' }, { id: 'l2', post: 'f3', from: 'p3', r: 'heart', at: '2027-01-16T06:30:00+05:30' }],
    // What the Refresh button brings in (preview only; the server will do this for real).
    feedDigest: [{ id: 'dg1', at: '2027-01-15T21:00:00+05:30', who: ['p3', 'p1'], more: 6, goals: 3 }, { id: 'dg2', at: '2027-01-16T06:00:00+05:30', who: ['p1', 'p2'], more: 4, goals: 2 }],
    feedPending: [{ id: 'f7', from: 'p2', kind: 'win', body: 's.u2', sample: true, reacts: {}, cheers: [] }, { id: 'f9', from: 'p1', kind: 'progress', stats: { habits: [5, 5], todo: [2, 3], goals: 48, streak: 15 }, sample: true, reacts: { heart: 1 }, cheers: [] }, { id: 'f8', from: 'p3', kind: 'streak', n: 10, sample: true, reacts: {}, cheers: [] }],
    feedLikesPending: [{ id: 'l3', post: 'f3', from: 'p2', r: 'fire' }, { id: 'l4', post: 'f3', from: 'p2', k: 'keep' }],
    feedAuto: false,
    conversations: [
      { id: 'jitu', unread: 1, messages: [
        { id: 'm5', from: 'me', body: 's.c3', at: '2027-01-14T07:15:00+05:30', win: true, files: [{ name: 'morning-run.jpg', kind: 'image', size: 412000 }] },
        { id: 'm1', from: 'me', body: 's.c1', at: '2027-01-14T21:10:00+05:30', files: [] },
        { id: 'm2', from: 'jitu', body: 's.c1r', at: '2027-01-15T08:20:00+05:30', sample: true, files: [] },
      ] },
      { id: 'community', unread: false, messages: [ // only announcements now; people's posts are in `feed`
        { id: 'a1', from: 'jitu', announce: true, title: 's.a1t', body: 's.note', at: '2027-01-03T21:30:00+05:30', sample: true },
        { id: 'a2', from: 'jitu', announce: true, title: 's.a2t', body: 's.a2b', at: '2027-01-15T18:00:00+05:30', sample: true },
        { id: 'a3', from: 'jitu', announce: true, title: 's.a3t', body: 's.a3b', at: '2027-01-16T07:30:00+05:30', sample: true, video: { url: '', length: '4:20' } },
      ] },
    ],
  };
}

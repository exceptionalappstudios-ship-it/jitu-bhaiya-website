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

// Text fields hold translation keys (s.*) so the sample reads naturally in each language.
export function sample() {
  return {
    user: { nameKey: 's.name', cityKey: 's.city', phone: '98XXX XX210' },
    focusKey: 's.focus',
    priorities: [
      { id: 'p1', key: 's.p1', done: true },
      { id: 'p2', key: 's.p2', done: false },
      { id: 'p3', key: 's.p3', done: false },
    ],
    // week: Monday to Sunday. 1 done, 0 not done, null still ahead. Today is filled from `done`.
    habits: [
      { id: 'h1', key: 's.h1', done: true, week: [1, 1, 1, 1, 0, 1, null] },
      { id: 'h2', key: 's.h2', done: false, week: [1, 0, 1, 1, 1, 0, null] },
      { id: 'h3', key: 's.h3', done: false, week: [1, 1, 0, 1, 1, 1, null] },
      { id: 'h4', key: 's.h4', done: true, week: [0, 1, 1, 0, 1, 1, null] },
    ],
    // Goals: text fields hold keys in the sample; anything the person types is stored as plain text.
    // Progress is the share of milestones done, so one tick moves the bar.
    goals: [
      { id: 'g1', area: 'health', titleKey: 's.g1', whyKey: 's.g1w', target: '2027-10-29', shared: true, archived: false, moved: true,
        milestones: [{ id: 'g1a', textKey: 's.g1a', done: true }, { id: 'g1b', textKey: 's.g1n', done: false }, { id: 'g1c', textKey: 's.g1c', done: false }, { id: 'g1d', textKey: 's.g1d', done: false }],
        updates: [{ id: 'u1', textKey: 's.g1u', at: '2027-01-14T07:10:00+05:30' }] },
      { id: 'g2', area: 'career', titleKey: 's.g2', whyKey: 's.g2w', target: '2027-06-30', shared: false, archived: false, moved: true,
        milestones: [{ id: 'g2a', textKey: 's.g2a', done: true }, { id: 'g2b', textKey: 's.g2n', done: false }, { id: 'g2c', textKey: 's.g2c', done: false }],
        updates: [] },
      { id: 'g3', area: 'family', titleKey: 's.g3', whyKey: 's.g3w', target: '2027-12-31', shared: false, archived: false, moved: false,
        milestones: [{ id: 'g3a', textKey: 's.g3a', done: true }, { id: 'g3b', textKey: 's.g3n', done: false }, { id: 'g3c', textKey: 's.g3c', done: false }],
        updates: [] },
      { id: 'g4', area: 'finance', titleKey: 's.g4', whyKey: 's.g4w', target: '2027-12-31', shared: false, archived: false, moved: true,
        milestones: [{ id: 'g4a', textKey: 's.g4a', done: true }, { id: 'g4b', textKey: 's.g4n', done: false }, { id: 'g4c', textKey: 's.g4c', done: false }],
        updates: [] },
      { id: 'g5', area: 'spirit', titleKey: 's.g5', whyKey: 's.g5w', target: '2027-12-31', shared: false, archived: false, moved: false,
        milestones: [], updates: [] },
    ],
    winKey: 's.win',
    noteKey: 's.note',
  };
}

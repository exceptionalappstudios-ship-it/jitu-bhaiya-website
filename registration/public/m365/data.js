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
  registerUrl: 'https://exceptionalappstudios-ship-it.github.io/jitu-bhaiya-website/newyearsession/',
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
    goalCount: 10,
    goalsMoved: 3,
    goals: [
      { id: 'g1', area: 'health', key: 's.g1', nextKey: 's.g1n', progress: 35, moved: true },
      { id: 'g2', area: 'career', key: 's.g2', nextKey: 's.g2n', progress: 20, moved: true },
      { id: 'g3', area: 'family', key: 's.g3', nextKey: 's.g3n', progress: 25, moved: false },
      { id: 'g4', area: 'finance', key: 's.g4', nextKey: 's.g4n', progress: 40, moved: true },
    ],
    winKey: 's.win',
    noteKey: 's.note',
  };
}

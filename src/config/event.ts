/**
 * Single source of truth for event facts, prices and dates.
 * Nothing in the UI hard-codes these values (per the MAGIC 365 handoff rules).
 * Later this file can be swapped for values fetched from the admin settings.
 */
export const EVENT = {
  brand: 'Beyond the Impossible',
  tagline: "Let's Create Magic",
  appName: 'MAGIC 365',
  edition: 12,
  year: 2027,
  /** Session start, IST. */
  startsAt: '2027-01-03T17:00:00+05:30',
  dateLabel: '3rd January 2027',
  dateShort: '3 Jan 2027',
  timeLabel: '5:00 PM to 9:30 PM',
  venue: 'Art of Living Main Centre, Sunpharma Rd., Vadodara',
  city: 'Vadodara',
  facilitator: 'Jitendra Khimlani',
  capacity: 200,
  minAge: 18,
  currency: '₹',
  earlyBirdPrice: 999,
  regularPrice: 1499,
  /** ISO date-time when Early Bird ends. null = not decided yet, so no deadline or countdown is shown. */
  earlyBirdEndsAt: null as string | null,
  /** Live seats remaining. null = unknown, so no seat counter is shown (we never invent scarcity). */
  seatsLeft: null as number | null,
  /** Where the Register buttons go. Replace with the real registration/payment route. */
  registerUrl: '#register',
  appUrl: '#app',
} as const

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
  /** Session start and end, IST. */
  startsAt: '2027-01-03T17:00:00+05:30',
  endsAt: '2027-01-03T21:30:00+05:30',
  dateLabel: '3rd January 2027',
  dateShort: '3 Jan 2027',
  timeLabel: '5:00 PM to 9:30 PM',
  venue: 'Art of Living Main Centre',
  venueAddress: 'Sunpharma Rd., Vadodara',
  /** Map link: owner to confirm the exact pin. */
  mapUrl: 'https://www.google.com/maps/search/?api=1&query=Art+of+Living+Main+Centre+Sunpharma+Road+Vadodara',
  city: 'Vadodara',
  facilitator: 'Jitendra Khimlani',
  facilitatorNick: 'Jitu bhaiya',
  /** Owner wrote "after 51 seats / 150": capacity 150 or 200 is still to be confirmed. Poster says 200. */
  capacity: 200,
  minAge: 18,
  currency: '₹',
  earlyBirdPrice: 999,
  regularPrice: 1499,
  /** Early Bird applies to the first N confirmed seats. null = not seat-based. */
  earlyBirdSeats: 50 as number | null,
  /** ISO date-time when Early Bird ends. null = no date deadline, so no countdown is shown. */
  earlyBirdEndsAt: null as string | null,
  /** Live seats remaining. null = unknown, so no seat counter is shown (we never invent scarcity). */
  seatsLeft: null as number | null,
  /** Where the Register buttons go. Google Form link from the owner replaces the anchor. */
  registerUrl: '#register',
  appUrl: '#app',
  /** The 2027 square series card (front of the reveal) and its sizes in /public/editions. */
  card: {
    src: 'editions/2027.webp',
    srcLarge: 'editions/2027-1080.webp',
    alt: 'Beyond the Impossible 2027, Let\'s Create Magic: the 2027 session card in emerald green and gold, with a climber reaching a sunlit summit flag.',
  },
} as const

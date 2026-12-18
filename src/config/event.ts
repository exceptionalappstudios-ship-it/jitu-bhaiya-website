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
  /** Owner rule (18 Dec 2026): no entry more than 15 minutes after the start. */
  entryClosesLabel: '5:15 PM',
  venue: 'Art of Living Main Centre',
  venueAddress: 'Sunpharma Rd., Vadodara',
  /** Map link: owner to confirm the exact pin. */
  mapUrl: 'https://maps.app.goo.gl/rxPzckr1wyUfrrJ19',
  city: 'Vadodara',
  facilitator: 'Jitendra Khimlani',
  facilitatorNick: 'Jitu bhaiya',
  /** Owner's decision of 16 Dec 2026: 150 seats (the poster's 200 is superseded). */
  capacity: 150,
  minAge: 18,
  currency: '₹',
  earlyBirdPrice: 801,
  /** Owner, 17 Dec 2026: the price after Early Bird is 1,111. */
  regularPrice: 1111,
  /** Early Bird applies to the first N confirmed seats. null = not seat-based. */
  earlyBirdSeats: null as number | null,
  /**
   * ISO date-time when Early Bird ends (the first moment of the regular price), IST.
   * The site switches every price and button by itself at this moment. null = Early Bird never ends.
   * The registration backend must use the same cutoff and amounts.
   */
  earlyBirdEndsAt: '2026-12-28T00:00:00+05:30' as string | null,
  /** The last Early Bird day, as shown to visitors (owner, 17 Dec 2026: valid till 27th December). */
  earlyBirdLastDay: '27th December',
  /** Live seats remaining. null = unknown, so no seat counter is shown (we never invent scarcity). */
  seatsLeft: null as number | null,
  /** Where the Register buttons in the nav and hero go: the pricing section on this page. */
  /** Buttons on the hero's first screen. Off for now (owner, 15 Dec 2026) so visitors scroll through the hero. */
  heroButtons: false as boolean,
  registerUrl: '#register',
  /**
   * The registration flow on Railway (owner, 16 Dec 2026: "Link this to our buttons").
   * null = the Register button in the pricing section opens WhatsApp with a ready message instead.
   */
  registerFormUrl: 'https://registration-production-ca5fc2d8.up.railway.app/' as string | null,
  registerMessage: 'Hi, I would like to register for Beyond the Impossible 2027 on 3rd January.',
  /** Contact details, the same as on jitendrakhimlani.com. */
  contact: {
    whatsapp: '919724623424',
    whatsappLabel: '+91 97246 23424',
    phone: '+919998569377',
    phoneLabel: '+91 99985 69377',
    website: 'https://jitendrakhimlani.com/',
    websiteLabel: 'jitendrakhimlani.com',
    about: 'https://jitendrakhimlani.com/about.html',
    socials: [
      { label: 'Instagram', href: 'https://www.instagram.com/jitubhaiyajgd/' },
      { label: 'Facebook', href: 'https://www.facebook.com/jitubhaiyajgd' },
      { label: 'X', href: 'https://x.com/jitubhaiyajgd' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/jitendra-khimlani-8682a3185/' },
    ],
  },
  appUrl: '#app',
  /** The 2027 square series card (front of the reveal) and its sizes in /public/editions. */
  card: {
    src: 'editions/2027.webp',
    srcLarge: 'editions/2027-1080.webp',
    alt: "Beyond the Impossible. Let's Create Magic. 2027. The 2027 session card: a climber heading for a flag on a sunlit summit, in green and gold.",
  },
} as const

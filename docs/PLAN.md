# Beyond the Impossible 2027: site plan and copy

Status: all sections built and in review (15 Dec 2026). Decisions logged from the owner on 15 Dec 2026.

## Decisions

| Topic | Decision |
|---|---|
| Photos | 20 session photos cleared for public use (2024, 2025, 2026). Five have no year yet. |
| 2027 card | Final card supplied by the owner on 16 Dec 2026 (`source/cards/2027-card.jpg`, climber and summit). Earlier versions stay in `source/cards/` for reference. |
| Poster | Reference only. Not shown anywhere on the site. |
| Hero | 21st "Perspective Tunnel Hero" mechanic, re-themed: past-session photos fly toward the viewer, the 2027 card arrives last. |
| Early Bird | ₹801 till 27th December 2026 (time-based, owner 17 Dec 2026; ₹801 from 18 Dec), then ₹1,111 from 28 December 00:00 IST. The site switches by itself (`earlyBirdEndsAt` in src/config/event.ts). 150 seats. |
| Registration | Google Form for now (link pending). On-page form later. |
| Testimonials | Placeholder entries for now; owner will supply story-size (9:16) videos. |
| Contact | Same as Jitu bhaiya's existing website (URL pending). |
| Brand assets | Site logo and MAGIC 365 logo to be created with Higgsfield from the poster + brand guideline. |
| Language | English only. |

## Page order and copy

Voice: confident, warm, plain English. "You" throughout. No hype, no invented numbers.

| # | Section | Headline / copy |
|---|---|---|
| S0 | Announcement bar | Early Bird ₹801 · till 27th December · then ₹1,111 · Starts in N days |
| S1 | Nav | BEYOND THE / IMPOSSIBLE lockup · The Session · Journey · MAGIC 365 · Pricing · FAQ · **Register · ₹801** |
| S2 | Hero | Eyebrow: Resolution Session 2027 · 3 Jan 2027 · Vadodara. H1: **Ready to make 2027 your year?** Sub: Design your plan for the year, build daily momentum, and get exclusive access to MAGIC 365, your companion app for 2027. CTA label everywhere: Book Early Bird seat · ₹801. Secondary: See what's new. Hint: Scroll to travel through the years. Reveal: the 2027 card, then "The 12th edition · 3 January 2027". |
| S3 | Facts strip | Date · Time · Venue (map link) · Open for all, 18+ · Limited seats |
| S4 | What you'll walk away with | **Three things you take home.** Design Your Action Plan: turn intentions into a clear plan for 2027. Build Daily Momentum: the habits and daily rhythm that make goals stick. Inner Stability & Clarity: the calm and focus to stay on course. Closing line: …and MAGIC 365, your companion app for the whole year. |
| S5 | The Session | **One evening. A whole year.** Who it is for, the shape of the evening (owner to supply), what to bring (owner to supply). Photo: participants writing their plan. |
| S6 | Meet Jitu bhaiya | **12 years of going beyond.** Bio from owner (80 to 120 words). Portrait: the 2025 stage portrait. |
| S7 | The Journey | **Every year, we go beyond.** 2024 Dream the Impossible · 2025 Let's Manifest the Magic · 2026 Manifest the Impossible (The Turning Point) · 2027 Beyond the Impossible. Photos per year. |
| S8 | The Big Reveal | **This year, you leave with more than a plan.** Every participant gets exclusive access to MAGIC 365. Under the phone: "Conceptualised by Jitendra Khimlani himself". Labelled "Preview: app in development". |
| S9 | MAGIC 365 features | Life Map · Habit Tracker · My Daily Space · Connect · Progress & Reviews. Trust chips: Exclusive access for 2027 · Private by default · English, Gujarati, Hindi · Works on your phone. |
| S10 | Your 2027 roadmap | 3 Jan: the session → every day: MAGIC 365 → every quarter: review → December: look back. |
| S11 | Pricing + register | **Your seat for 2027.** Early Bird ₹801 (₹1,111 struck through), what's included, Register button (Google Form). |
| S12 | Voices | **In their words.** Placeholder cards until the owner's story videos arrive. |
| S13 | FAQ | Who can join? Do I need a prior Art of Living course? Refunds? Language? When do I get MAGIC 365? Is my data private? Waitlist? How do I reach you? |
| S14 | Final CTA | **Your 2027 starts on 3rd January.** Countdown + Register. |
| S15 | Footer | Contact, venue + map, Privacy, Terms, Refunds, socials, "Let's Create Magic". |

## Hero mechanic (S2)

Pinned section (≈4 screens of scroll). Progress `p`:

| p | What happens |
|---|---|
| 0 to 0.12 | Copy block centred on ivory. Dot grid + faint glow. "Scroll to travel through the years" hint. |
| 0.12 to 0.32 | Copy scales up and fades, as if the camera flies past it. |
| 0.10 to 0.80 | Session cards (2024 → 2025 → 2026 photos and creatives) fly from deep in the scene toward and past the viewer, staggered. A faint year watermark behind them changes 2024 → 2025 → 2026. |
| 0.62 to 0.92 | The 2027 card arrives from the far end, straightens and settles at centre. Gold glow and a sparkle burst build behind it. |
| 0.92 to 1 | Final composition: card, "The 12th edition" caption, Register button. Pointer parallax on desktop. |

Reduced motion: the final composition, static, with the copy above it.
Mobile: fewer cards, smaller sizes, touch-driven by normal page scroll (no wheel hijack).

## 21st references used (structure only)

- Perspective Tunnel Hero (id 39043): golden-angle card placement, Z-flight, pointer parallax.
- Growth Story Timeline (28273) and Scroll animated timeline (35029): Journey layout.
- Phone Scroll Hero (27355): MAGIC 365 reveal.
- Lifetime Deal Pricing Card (27101) and Admit One Ticket (22433): pricing card.
- Testimonial Section 4 (19874): Voices grid.

## Open items for the owner

1. "After 51 seats/150": Early Bird for the first 50 seats? Is capacity 150 or 200 (poster says 200)?
2. Google Form link for registration.
3. URL of the existing website (for contact details and socials).
4. Years for photos #4, #9, #12, #13, #15.
5. Bio for Jitu bhaiya; session agenda; what to bring.
6. Refund policy; FAQ answers.
7. Approval to generate the site logo and MAGIC 365 logo with Higgsfield (small credit cost; will quote first).

## Build notes (15 Dec 2026)

- Section order on the page: hero, facts, take-homes, session, Jitu bhaiya, journey, MAGIC 365, roadmap, photo strip, voices, pricing, FAQ, final call, footer.
- The owner sent 8 more photos (now 28 in `photo-manifest.json`). The file names of the upload batches gave the years for photos #4 (2025), #9 (2024) and #12, #13, #15 (2026).
- Bio, figures, quote and contact details are taken from jitendrakhimlani.com.
- Register opens WhatsApp (+91 97246 23424) until the Google Form link arrives.
- Left out until the owner confirms them: session schedule, what to bring, refund policy, session language, waitlist, Privacy and Terms pages.
- MAGIC 365 feature lines are draft copy written from the feature names. Owner to check.

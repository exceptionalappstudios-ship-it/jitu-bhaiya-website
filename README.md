# Beyond the Impossible 2027

Landing page for the 12th Annual Resolution Session, **Beyond the Impossible 2027** (Let's Create Magic ✨), facilitated by Jitendra Khimlani.

Vite + React + TypeScript + `motion`.

```bash
npm ci
npm run dev     # local dev server
npm run build   # type-check + production build to dist/
```

## Where things live

- `src/config/event.ts`: the single source of truth for every event value (dates, venue, prices, capacity, Early Bird deadline, register URL). Components never hard-code these.
- `src/data/editions.ts`: past editions (2016 to 2026) shown in the hero ring.
- `public/editions/`: web-optimised session creatives.
- `source/reference/`: original creatives (poster and the 2024 to 2026 cards). Not deployed.

## Content rules

- No AI-generated imagery, except the 2027 series card (typography and brand graphics only).
- No invented testimonials, numbers, seat counters or deadlines.
- Participant photos are committed only after they are cleared for public use.

## Status

Phase 0 (inputs). The hero is a working prototype; the other sections are still to be built.

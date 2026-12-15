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
- `src/data/editions.ts`: past editions shown in the hero and the Journey section.
- `src/sections/`: one file per page section below the hero.
- `photo-manifest.json` + `scripts/photos.py`: session photos and the script that makes their web sizes.
- `public/editions/`: web-optimised session creatives.
- `source/reference/`: original creatives (poster and the 2024 to 2026 cards). Not deployed.

## Publishing

The live copy is served by GitHub Pages from the `claude/mentor-website-redesign-9v64tk` branch, in its
`newyearsession/` folder: https://exceptionalappstudios-ship-it.github.io/jitu-bhaiya-website/newyearsession/

To update it, run `npm run build` here and replace that folder's contents with `dist/`.

## Content rules

- No AI-generated imagery, except the 2027 series card (typography and brand graphics only).
- No invented testimonials, numbers, seat counters or deadlines.
- Participant photos are committed only after they are cleared for public use.

## Status

All sections of docs/PLAN.md are built (S0 to S15). Waiting on the owner for: the Google Form link
(the Register button opens WhatsApp until `registerFormUrl` is set in `src/config/event.ts`), the session
schedule, participant story videos and the refund policy. The 2027 card is the owner's final version.

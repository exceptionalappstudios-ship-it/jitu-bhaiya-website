# Resolution Session 2027: registration + MAGIC 365 app

Node (Express) + Postgres. Deployed on Railway from this folder.

- `/` registration: WhatsApp number, details (name, age, notes), UPI QR, payment screenshot, congratulations.
- `/magic365/` MAGIC 365 PWA: add to home screen, turn on notifications, "You're all set".
- `/m365/` the new MAGIC 365 app, built module by module from the product brief (not linked from anywhere yet). Phase 1: design system, English/Gujarati/Hindi strings (`i18n.js`), app shell and home screen on sample data (`data.js`). Goals (Life Map) screens are built on the same sample data: list, detail with milestones and updates, add/edit, share switch, archive; the server side comes with the Access phase. Habit Tracker screens are built the same way: week strip and day checklist, habit detail with a month calendar and Done/Partly/Skipped log, add/edit with schedule and reminder time (reminders are not sent yet). My Day is the private to-do list only (owner's decision, 18 Dec): due day, optional repeat, unfinished tasks carried over, and a high priority mark; high priority tasks due today are Home's priorities. Plan, notes and the daily reflection were removed. Achievements are added on Home and in Connect. Life areas are Personal, Career, Health, Social & Spiritual. Connect is two chats, like a messages app: the facilitator (private, the default) and Community (everyone in MAGIC 365, where achievements are shared and announcements appear). "Share with Jitu bhaiya" on a goal sends the goal to him as a message. The bottom bar order is Home, Goals, To-do, Habits, Connect. Wins can be shared from Home, My Day or Connect, to the facilitator unless the person picks the whole community. Photo/PDF attachments are checked for type and size (5 MB, three files). No categories or status labels. The team inbox, moderation and real delivery come with the server. `python3 m365-test-build.py m365-test` rebuilds the test copy kept in `registration/m365-test/` (outside `public/`, so this service never serves it). It builds the test copy of `/m365/` for a hidden testing address (no review panel, no search indexing, installs to the home screen without browser bars, entries kept in the tester's browser only). The panel marked "preview" in `index.html` is for design review only.
- `/admin/` admin console (Basic auth, `ADMIN_USER` + `ADMIN_PASSWORD`): approve or reject from screenshots, name/number/city, WhatsApp and call buttons, incomplete registrations, CSV export.

## Environment variables

| Name | What |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Railway Postgres reference) |
| `UPI_ID`, `UPI_NAME` | Payee for the QR. Without `UPI_ID` the pay step says the QR is being set up |
| `PRICE_EARLY`, `PRICE_REGULAR`, `EARLY_BIRD_ENDS` | ₹800 until `2026-12-28T00:00:00+05:30`, then ₹1,111. Unpaid registrations take the price in force when they reach the pay step |
| `SEATS` | Default 150. Submitted and verified registrations take a seat |
| `ADMIN_PASSWORD` | Password for `/admin/` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web push keys (`npx web-push generate-vapid-keys`) |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp Cloud API keys. When both are set, login switches to a 4-digit WhatsApp code; otherwise number only |
| `WHATSAPP_OTP_TEMPLATE`, `WHATSAPP_OTP_LANGUAGE` | Approved Authentication template (default `login_code`, `en`) with a copy-code button |
| `AUTH_MODE` | Set to `number` to force number-only login |

Tables are created on start. Push subscriptions are saved in `push_subscriptions`; sending comes later.

Run locally: `npm ci && DATABASE_URL=postgres://... npm start`.

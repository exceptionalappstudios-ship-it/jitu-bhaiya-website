# Resolution Session 2027: registration + MAGIC 365 app

Node (Express) + Postgres. Deployed on Railway from this folder.

- `/` registration: WhatsApp number, details (name, age, notes), UPI QR, payment screenshot, congratulations.
- `/app/` MAGIC 365 PWA: add to home screen, turn on notifications, "You're all set".
- `/admin/` registrations list (Basic auth, any username + `ADMIN_PASSWORD`): view screenshots, verify or reject, CSV export.

## Environment variables

| Name | What |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Railway Postgres reference) |
| `UPI_ID`, `UPI_NAME` | Payee for the QR. Without `UPI_ID` the pay step says the QR is being set up |
| `PRICE` | Rupees, default 800 |
| `SEATS` | Default 150. Submitted and verified registrations take a seat |
| `ADMIN_PASSWORD` | Password for `/admin/` |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Web push keys (`npx web-push generate-vapid-keys`) |
| `AUTH_MODE` | `number` (default). WhatsApp OTP comes later |

Tables are created on start. Push subscriptions are saved in `push_subscriptions`; sending comes later.

Run locally: `npm ci && DATABASE_URL=postgres://... npm start`.

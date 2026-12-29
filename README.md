# ZEN FRESH CLEANERS KE — Website + Product

Nairobi deep-cleaning company site (Zen Fresh Cleaners KE) converted from static HTML into a
full-stack Next.js App Router application: quote pipeline, instant estimates, booking calendar,
recurring jobs, M-Pesa payment recording, admin dashboard (6 screens) and customer portal (3 screens).

**Branch note:** this branch is the Next.js build. The repo's GitHub Action (`.github/workflows/deploy.yml`)
deploys to Vercel production on every push to `main` — merge/push to `main` only when you intend to deploy.

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS v4 (design tokens in `src/app/globals.css`; light + dark themes)
- libsql (`@libsql/client`) — local SQLite file or remote Turso via `DATABASE_URL`
- Auth: scrypt password hashing, HMAC-signed httpOnly session cookies (`zfc_admin`, `zfc_portal`)
- No paid/external APIs: notifications are WhatsApp deep links logged to the `notifications` table.
  Payment model is Daraja-ready (manual M-Pesa reference recording today).

## Local development

```bash
npm install
cp .env.example .env      # DATABASE_URL=file:local.db is the default
npm run seed              # demo data + admin user (prints seeded credentials)
npm run dev               # http://localhost:3000
```

- Admin dashboard: `/admin` (sign in at `/admin/login`)
- Customer portal: `/portal` (register or sign in at `/portal/login`)
- Marketing site: `/` (with live instant estimate), `/service-detail`, `/nairobi-areas`

## Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `DATABASE_URL` | yes | `file:local.db` locally; `libsql://…turso.io` in prod (same code path) |
| `DATABASE_AUTH_TOKEN` | Turso only | Auth token for remote Turso DB |
| `SESSION_SECRET` | yes in prod | Long random string; signs session cookies |
| `ADMIN_USERNAME` | recommended | Single admin account (default `admin`) |
| `ADMIN_PASSWORD` | yes in prod | Seeded into `admin_users` at first DB use / by seed script |
| `ADMIN_NAME` | optional | Display name on the admin nav |
| `NEXT_PUBLIC_BUSINESS_WHATSAPP` | optional | Defaults to `254119222333` |

## Deploy notes (Vercel + Turso)

1. Create a Turso database, set `DATABASE_URL` + `DATABASE_AUTH_TOKEN` in Vercel project env.
2. Set `SESSION_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD` (and `ADMIN_NAME`) in Vercel env.
3. Schema is created automatically on first DB use (`CREATE TABLE IF NOT EXISTS`). The admin user is
   seeded from env on first boot; demo data comes only from `npm run seed` (run locally against the
   Turso URL if you want it in prod).
4. Merge this branch to `main` → existing GitHub Action builds and deploys to Vercel.

## Map: features → screens

| Spec | Where |
| --- | --- |
| M1 Quote pipeline | `/` form → `POST /api/quote` (ref `ZFC-####`, client auto-created by phone) → `/admin/leads` |
| M2 Rate card + estimate | `/admin/settings` rate card editor → `GET /api/estimate` → homepage estimator |
| M3 Calendar + crews | `/admin/calendar` (week view, crew assignment, server-side double-booking block) |
| M4 Notifications | `notifications` table + WhatsApp deep links (quote ack, quote sent, booking confirm, receipts) |
| M5 Payments & receipts | `/admin/money` (record M-Pesa ref/cash) → receipt in `/portal/history` |
| M6 Clients & recurring | `/admin/clients` (recurring rules auto-generate visits) |
| Admin (6 screens) | Today · Leads · Calendar · Clients · Money · Settings |
| Portal (3 screens) | `/portal/bookings` · `/portal/quote` (approve & book) · `/portal/history` |

## Data model

`zones, areas, services, rate_items, addons, clients, quotes, bookings, crews, recurring_jobs,
payments, notifications, admin_users, portal_users, status_events, settings` — see `src/lib/schema.ts`.

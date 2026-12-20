# root: Farmer & Krishi Bhavan Network

A mobile-first, installable web app (PWA) and Flutter mobile client for farmers in Kerala, agri-vendors, experts, Krishibhavan officers, buyers, and platform administrators:

- **Single Unified Login (`/login`)**: One authentication page for all users and administrators, powered by Supabase Auth with show/hide password toggle, forgot/reset password flow, inline validation, persistent sessions, automatic token refresh, and role-based redirects.
- **Independent Admin Dashboard (`/admin/dashboard`)**: Separate RBAC-protected admin portal with **live Supabase PostgreSQL data fetching** (zero hardcoded data, no embedded login form), supporting 7 admin roles (`super_admin`, `user_admin`, `marketplace_admin`, `finance_admin`, `content_moderator`, `krishi_bhavan_admin`, `content_admin`) and 22 granular permissions.
- **Feeds**: pinned Krishi Bhavan notices/posters, farmer photo & video updates, crop updates, seed posters, likes, comments, share links, bookmarks, and district/sub-district filtering.
- **Marketplace with Razorpay payments**: farmers and vendors list produce, seeds (Seed Sellers Corner), and agri-rentals; buyers pay by UPI, card, net banking or wallet through Razorpay Checkout. Money is held in escrow and released when the buyer confirms delivery. If the seller rejects the order, the buyer is refunded automatically through Razorpay.
- **Blockchain ledger**: every listing, price/harvest-date update, payment, shipment, delivery and rejection is a signed transaction in a proof-of-work block, so history can't be quietly edited. Historical blocks and transactions are migrated verbatim to `ledger_blocks` and `ledger_transactions` in Supabase PostgreSQL.
- **Community & Forum**: open Q&A and group discussions ("Ask an Officer / Expert"), district/sub-district filters, 1-on-1 mentorship, seed exchange, and a nearby farmers directory.
- **Krishibhavan Inbox & Officer Portal**: officers view stats and the member directory, and publish scheme notifications, alerts and updates (with optional poster images and direct cross-posting to Feeds). Farmers see unread badges.
- **Learn Hub**: high-yield, hybrid, and native seed varieties and modern techniques (SRI, drip and fertigation, rain shelters, IPM, soil testing) with step-by-step guides and video tutorials. Available offline once opened.
- **Seller & Work Hub**: store and order management for farmers/vendors, plus an agricultural work and labor supply directory.
- **PWA & Flutter App**: installable on Android and iOS home screens, plus a companion Flutter project in `root_flutter/`.

**Current status:** Supabase Auth, PostgreSQL RBAC schema, Storage buckets, Realtime publication, Edge Functions, migration scripts, and the independent Super Admin Dashboard are implemented. Without Supabase keys the backend falls back to local JSON + demo-wallet mode for offline/test runs. See [Before real-money launch](#before-real-money-launch).

## Run locally

```bash
cp .env.example .env   # add SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
npm install            # installs @supabase/supabase-js
npm run seed           # optional local demo data (wipes ./data)
npm start              # loads .env automatically -> http://localhost:3000
npm test
```

- **Main App / Unified Login**: `http://localhost:3000/login`
- **Admin Dashboard**: `http://localhost:3000/admin/dashboard` (admins are redirected here automatically after signing in at `/login`; unauthenticated visitors are redirected back to `/login`)
- **Health Check**: `http://localhost:3000/api/health` (`"supabase": true` when configured)

Demo accounts (password `demo1234`, local seed mode): `farmer@demo.in`, `farmer2@demo.in`, `buyer@demo.in`, `officer@demo.in`, plus `mentor@demo.in`, `farmer3@demo.in` and `beginner@demo.in`. The demo officer code is `KRISHI-DEMO`; set your own `OFFICER_CODE` in any real deployment.

Without Razorpay keys the app runs in **demo-wallet mode** (buyers get ₳1,000 of play money). Set the keys to switch to Razorpay.

## Supabase Setup

1. Create a project at [supabase.com/dashboard](https://supabase.com/dashboard).
2. Add your keys to `.env` (never commit `.env`):
   - `SUPABASE_URL` (Project Settings → Data API → Project URL)
   - `SUPABASE_ANON_KEY` (Publishable / `anon` key)
   - `SUPABASE_SERVICE_ROLE_KEY` (Secret / `service_role` key — **server and scripts only**, never exposed to browsers or Flutter)
3. Run the SQL migrations in `supabase/migrations/` **in exact order** in the Supabase SQL Editor (or via `supabase db push`):
   1. `20261220000001_initial_schema.sql` — normalized schema across Auth, Locations, Feeds, Marketplace, Community, Learn Hub, Krishi Bhavan, Work Hub, and Blockchain
   2. `20261220000002_rls_policies.sql` — Row Level Security policies on all tables
   3. `20261220000003_storage_and_rpc.sql` — 6 storage buckets, storage policies, `handle_new_user` trigger, and Realtime publication
   4. `20261220000004_admin_policies.sql` — admin read-all RLS policies
   5. `20261220000005_admin_panel.sql` — 7 admin roles, reports, notification campaigns, settings, and fraud alerts
   6. `20261220000006_admin_rbac_and_rpc.sql` — 22 granular permissions, 58 role-permission mappings, performance indexes, `has_admin_permission()`, and append-only `audit_logs` policies
4. Optional data migration & admin creation:
   ```bash
   node --env-file-if-exists=.env scripts/migrate-json-to-supabase.js
   node --env-file-if-exists=.env scripts/validate-migration.js
   node --env-file-if-exists=.env scripts/create-admin.js
   ```
5. In **Authentication → URL Configuration → Redirect URLs**, add your app's `/#/reset-password` and `/reset-password` URLs so password recovery links work.
6. Deploy Edge Functions (`create-order`, `verify-payment`, `razorpay-webhook`, `verify-farmer`) — see [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md).

## Admin Dashboard Routes

All admin routes share the single `/login` page and are filtered by the authenticated admin's real Supabase permissions:

- `/admin/dashboard` — Platform Overview, Marketplace, Payments, Community, Krishi Bhavan, Blockchain, and recent activity
- `/admin/users` — Search, filter, verify/unverify, suspend/reactivate, CSV export
- `/admin/marketplace` — Listings moderation and orders overview
- `/admin/payments` — Server-verified Razorpay transactions and captured value
- `/admin/community` — Content reports moderation and post removal
- `/admin/krishi-bhavan` — Farmer verifications, schemes, and announcements
- `/admin/learn-hub` — Manage educational resources
- `/admin/work-hub` — Stores, rental inventory, and agricultural jobs
- `/admin/notifications` — Create and send notification campaigns
- `/admin/analytics` — Live district-wise Chart.js analytics
- `/admin/blockchain` — Read-only ledger inspection and hash chain verification
- `/admin/audit-logs` — Immutable administrative audit log
- `/admin/settings` — Admin role assignments, RBAC matrix, and platform settings

## Razorpay setup (test mode)

1. In the Razorpay Dashboard, switch to **Test mode**, then go to Account & Settings → API Keys → Generate key.
2. Set `RAZORPAY_KEY_ID` (`rzp_test_…`) and `RAZORPAY_KEY_SECRET` as environment variables on your host. Never commit them.
3. Optional, recommended: under Webhooks, add `https://<your-domain>/api/razorpay/webhook` with events `payment.captured` and `order.paid`, and set `RAZORPAY_WEBHOOK_SECRET`.
4. Pay with test UPI `success@razorpay` or test card `4111 1111 1111 1111` (any future expiry, any CVV).

## Deploy

- **Render**: push to GitHub, then New → Blueprint → select the repo. `render.yaml` sets up the Docker service and prompts for env vars.
- **Railway / Fly.io / any VPS**: use the `Dockerfile`, mount a volume at `/data` if using local JSON storage, and set the env vars from `.env.example`.
- Serve over HTTPS behind a reverse proxy, keep port 3000 closed to the internet, and back up your database and `/data` folder.

## Environment variables

| Var | Purpose |
|---|---|
| `PORT` | HTTP port (default 3000) |
| `DATA_DIR` | Where local `chain.json`, `db.json` and `secret.key` live |
| `APP_SECRET` | HMAC key for local fallback login tokens |
| `OFFICER_CODE` | Code required to register as a Krishibhavan officer. **Change it.** |
| `SUPABASE_URL` | Supabase project URL (`https://<ref>.supabase.co`) |
| `SUPABASE_ANON_KEY` | Supabase publishable / `anon` key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase secret / `service_role` key (**server-side only**) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Enable Razorpay payments |
| `RAZORPAY_WEBHOOK_SECRET` | Verify Razorpay webhooks |
| `POW_DIFFICULTY` | Block proof-of-work difficulty (default 3) |

## Layout

```
src/server.js            entry point: reads env, starts HTTP server
src/supabase.js          Supabase Auth, user-scoped client, server-only admin client & RBAC lookup
src/app.js               REST API, session refresh/logout, clean /login & /admin/* routing, static server
src/admin.js             Permission-gated Admin API backed by live Supabase PostgreSQL queries
src/blockchain.js        chain, PoW, signatures, escrow rules
src/razorpay.js          Razorpay Orders/Refunds client + signature checks
src/store.js             local JSON-file store (fallback & legacy data)
src/community.js         profiles, uploads, feeds, forum, mentorship, seed exchange, work, messages
src/knowledge.js         Learn Hub content
public/                  PWA (index.html, app.js, community.js, styles.css, sw.js)
public/admin.html        Independent Admin Dashboard shell (no login form)
public/admin-service.js  Dedicated Admin API, session refresh & Realtime service
public/admin.js          Admin Dashboard UI & History API router
public/admin.css         Admin Dashboard styles
supabase/migrations/     Ordered PostgreSQL schema, RLS, Storage, Realtime, and RBAC migrations
supabase/functions/      Edge Functions (create-order, verify-payment, razorpay-webhook, verify-farmer)
scripts/                 Seeders, JSON-to-Supabase migration, validation & admin creation scripts
docs/                    Architecture and deployment documentation
root_flutter/            Companion Flutter mobile application
test/                    node:test suites (ledger, API, community, Razorpay)
```

## Before real-money launch

- **Farmer payouts**: payments land in the platform's Razorpay account. To pay farmers automatically on delivery, use **Razorpay Route** (linked accounts with farmer KYC).
- **Razorpay live activation**: KYC for the business, policy pages (terms, refund, privacy, shipping, contact), then switch to `rzp_live_` keys.
- **Keys and wallets**: blockchain wallets are custodial (server-held). The ledger runs on a single node.
- **Accounts**: email/password + forgot/reset password are active; consider phone-number OTP login for farmers.
- **Policies and security**: apply all RLS migrations, keep `SUPABASE_SERVICE_ROLE_KEY` strictly server-side, add rate limiting on auth endpoints, and review agricultural knowledge content with a Krishibhavan officer.

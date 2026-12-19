# root: Farmer & Krishi Bhavan Network

A mobile-first, installable web app (PWA) for farmers in Kerala, agri-vendors, experts, Krishibhavan officers, and buyers:

- **Feeds**: pinned Krishi Bhavan notices/posters, farmer photo & video updates, crop updates, seed posters, likes, comments, share links, bookmarks, and district/sub-district filtering.
- **Marketplace with Razorpay payments**: farmers and vendors list produce, seeds (Seed Sellers Corner), and agri-rentals; buyers pay by UPI, card, net banking or wallet through Razorpay Checkout. Money is held in escrow and released when the buyer confirms delivery. If the seller rejects the order, the buyer is refunded automatically through Razorpay.
- **Blockchain ledger**: every listing, price/harvest-date update, payment, shipment, delivery and rejection is a signed transaction in a proof-of-work block, so history can't be quietly edited. Each product shows its on-chain provenance, and the ledger explorer verifies the whole chain.
- **Community & Forum**: open Q&A and group discussions ("Ask an Officer / Expert"), district/sub-district filters, 1-on-1 mentorship, seed exchange, and a nearby farmers directory.
- **Krishibhavan Inbox & Officer Portal**: officers view stats and the member directory, and publish scheme notifications, alerts and updates (with optional poster images and direct cross-posting to Feeds). Farmers see unread badges.
- **Learn Hub**: high-yield, hybrid, and native seed varieties and modern techniques (SRI, drip and fertigation, rain shelters, IPM, soil testing) with step-by-step guides and video tutorials. Available offline once opened.
- **Seller & Work Hub**: store and order management for farmers/vendors, plus an agricultural work and labor supply directory.
- **PWA**: installable on Android and iOS home screens, with a bottom tab bar, desktop sidebar, bottom-sheet dialogs, large touch targets, and an offline app shell.

No npm dependencies: Node.js 20+ and vanilla JS.

**Current status:** the app works end to end in demo-wallet mode, and Razorpay test mode is implemented and covered by tests. It is not ready for real money yet; see [Before real-money launch](#before-real-money-launch).

## Run locally

```bash
npm run seed    # optional demo data (wipes ./data)
npm start       # http://localhost:3000
npm test
```

Demo accounts (password `demo1234`): `farmer@demo.in`, `farmer2@demo.in`, `buyer@demo.in`, `officer@demo.in`, plus `mentor@demo.in`, `farmer3@demo.in` and `beginner@demo.in` for the community. The demo officer code is `KRISHI-DEMO`; set your own `OFFICER_CODE` in any real deployment.

Without Razorpay keys the app runs in **demo-wallet mode** (buyers get ₳1,000 of play money). Set the keys to switch to Razorpay.

## Razorpay setup (test mode)

1. In the Razorpay Dashboard, switch to **Test mode**, then go to Account & Settings → API Keys → Generate key.
2. Set `RAZORPAY_KEY_ID` (`rzp_test_…`) and `RAZORPAY_KEY_SECRET` as environment variables on your host. Never commit them.
3. Optional, recommended: under Webhooks, add `https://<your-domain>/api/razorpay/webhook` with events `payment.captured` and `order.paid`, and set `RAZORPAY_WEBHOOK_SECRET`. This confirms payments even if the buyer closes the app mid-payment.
4. Pay with test UPI `success@razorpay` or test card `4111 1111 1111 1111` (any future expiry, any CVV).

How it works: the server creates a Razorpay Order. The browser opens Checkout. The server verifies the payment signature (HMAC-SHA256 with your key secret) and then records `ORDER_PAID` on the ledger. Unpaid orders reserve stock for 30 minutes.

## Deploy (shareable link)

The app keeps its data in files under `DATA_DIR`, so the host needs a **persistent disk**.

- **Render**: push to GitHub, then New → Blueprint → select the repo. `render.yaml` sets up the Docker service, a 1 GB disk at `/data`, and prompts for the Razorpay keys and officer code.
- **Railway / Fly.io / any VPS**: use the `Dockerfile`, mount a volume at `/data`, and set the env vars from `.env.example`.
- Serve it over HTTPS behind a reverse proxy, keep port 3000 closed to the internet, and back up the data folder (it holds every account, wallet key and the ledger). Run one instance per data folder.

Serverless hosts without a disk (e.g. Vercel functions) would lose data. They need the storage layer moved to a database first.

## Environment variables

| Var | Purpose |
|---|---|
| `PORT` | HTTP port (default 3000) |
| `DATA_DIR` | Where `chain.json`, `db.json` and `secret.key` live |
| `APP_SECRET` | HMAC key for login tokens (generated if unset) |
| `OFFICER_CODE` | Code required to register as a Krishibhavan officer. **Change it.** |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Enable Razorpay payments |
| `RAZORPAY_WEBHOOK_SECRET` | Verify Razorpay webhooks |
| `POW_DIFFICULTY` | Block proof-of-work difficulty (default 3) |

## Layout

```
src/server.js      entry point: reads env, starts HTTP server
src/blockchain.js  chain, PoW, signatures, escrow rules
src/razorpay.js    Razorpay Orders/Refunds client + signature checks
src/app.js         REST API + static server
src/store.js       JSON-file store
src/community.js   profiles, uploads, feeds, forum, mentorship, seed exchange, work, messages
src/knowledge.js   Learn Hub content
scripts/           demo data seeders and demo media
public/            PWA (index.html, app.js, community.js, styles.css, sw.js, manifest.webmanifest, icons, logo, loader)
test/              node:test suites (ledger, API, community, Razorpay with a mock gateway)
```

## Before real-money launch

Test mode is ready. Going live needs these, and some need business paperwork:

- **Farmer payouts**: payments land in the platform's Razorpay account. To pay farmers automatically on delivery, use **Razorpay Route** (linked accounts with farmer KYC). Today "released" earnings are tracked on the ledger and must be paid out manually.
- **Razorpay live activation**: KYC for the business, a website with policies (terms, refund, privacy, shipping, contact), then switch to `rzp_live_` keys.
- **Keys and wallets**: blockchain wallets are custodial (server-held). The ledger runs on a single node.
- **Accounts**: there is no password reset or phone OTP yet. Consider phone-number login for farmers.
- **Scale and backups**: data lives in JSON files on one disk. Back up `/data`, and move to Postgres if traffic grows.
- **Policies and security**: add the policy pages, a firewall, rate limiting on login, and an iOS "Add to Home Screen" hint (the install button only works in Chrome-based browsers).
- **Knowledge content** is general guidance. Have it reviewed by your Krishibhavan or agricultural officer.

<p align="center">
  <img src="./public/root-logo.png" alt="root logo" width="160">
</p>

<h1 align="center">root</h1>
<p align="center"><strong>FARMER &amp; KRISHI BHAVAN NETWORK</strong></p>

A mobile-first, installable web app (PWA) — with a matching Flutter client (`root_flutter/`) — connecting Kerala farmers, agri-vendors, experts, Krishibhavan officers, and buyers. Built with zero npm dependencies on the backend (Node.js 20+ and vanilla JS).

## Features

- **Seamless Video Splash Screen (`public/root-loader.mp4`):** Matches the exact video background (`#f2f4ed`) with a soft radial mask, zero controls, responsive desktop/mobile proportions, and a smooth scale-and-fade transition into the feed.
- **Instagram-Style Home / Feed:** 3-column desktop layout (left sidebar with **root** logo, search bar, and navigation; center feed; right rail with user / `Join root` card and nearby farmers) collapsing cleanly to a sticky top header with expandable search and bottom tab bar on mobile. Includes a horizontal **Krishi Bhavan & Farmer Merits Stories Bar** (pinned official Krishi Bhavan story first, followed by *PM-KISAN*, *State Subsidies*, *Crop Insurance*, *Best Farmer Awards*, *NABARD / KVK Grants*, *Organic Merits*, and *Seed Subsidies*), district/sub-district filtering, category chips, likes, comments, bookmarks, share links, and **inline playable YouTube agriculture videos** with a "Watch on YouTube" redirect.
- **Direct-to-Farmer Marketplace:** Fresh fruits, vegetables, grains, spices, dairy, certified/native seeds (**Seed Sellers Corner**), and agri-rentals with optional YouTube demo videos. Supports **Razorpay test-mode escrow** (UPI, card, net banking, wallet) and **demo-wallet mode**; funds are held in escrow until the buyer confirms delivery and refunded automatically if the seller rejects.
- **Community & Forum:** Open Q&A and group discussions ("Ask an Officer / Expert"), district/sub-district filtering, 1-on-1 mentorship, seed exchange (give or swap), and a nearby farmers directory.
- **Learn Hub:** High-yield, hybrid, and native seed varieties plus modern techniques (SRI paddy, drip & fertigation, rain shelters, IPM, soil testing) with step-by-step guides (cached offline once opened) and curated inline **YouTube video tutorials** (covering SRI, drip & fertigation, organic farming in Kerala, soil testing, seed selection, and polyhouse/rain-shelter farming).
- **Seller & Work Hub:** Store listing and order management for farmers/vendors, plus an agricultural work and labor supply directory.
- **Krishi Bhavan Officer Dashboard & Developer Panel:** Officers publish official Stories/notices (with district/statewide targeting and apply-by dates), review analytics (registered farmers, active listings, notices/alerts, unread outreach), filter the Member Directory, and curate featured YouTube videos. Developers inspect payment mode, API health, blockchain integrity, entity/seed stats, and manage live UI settings (app tagline, announcement banner, Learn Hub YouTube overrides, and featured videos) stored in `src/store.js`.
- **Blockchain Ledger:** Every listing, price/harvest-date update, payment, shipment, delivery, and rejection is a signed Ed25519 transaction mined into a proof-of-work block, providing tamper-evident provenance and full-chain verification via the Ledger Explorer.
- **Flutter App (`root_flutter/`):** Cross-platform Flutter Web and Android client sharing the exact same Node.js backend, palette, Stories Bar, 3-column desktop / bottom-tab mobile layout, splash video, and inline YouTube player (`youtube_player_iframe`).

**Current status:** the app works end to end in demo-wallet mode, and Razorpay test mode is implemented and covered by tests. It is not ready for real money yet; see [Before real-money launch](#before-real-money-launch).

## Run locally (Backend & PWA)

```bash
npm run seed    # optional demo data (wipes ./data)
npm start       # http://localhost:3000
npm test        # runs node --test test/*.test.js
```

### Demo accounts (password `demo1234`)

| Email | Role | Location / Notes |
|---|---|---|
| `farmer@demo.in` | Farmer | Ravi Menon · Thrissur / Chalakudy |
| `farmer2@demo.in` | Farmer | Lakshmi Nair · Alappuzha / Kuttanad |
| `buyer@demo.in` | Consumer / Buyer | Anu Thomas · Ernakulam |
| `vendor@demo.in` | Seed & Agri Vendor | GreenRoots Agro · Thrissur |
| `officer@demo.in` | Krishibhavan Officer | Thrissur (code: `KRISHI-DEMO`) |
| `dev@demo.in` | Developer / Admin | Control panel & UI settings (code: `ROOT-DEV`) |
| `mentor@demo.in` | Veteran Farmer / Mentor | Wayanad |
| `expert@demo.in` | Agronomy Expert | Thrissur |
| `farmer3@demo.in` | Veteran Farmer | Palakkad |
| `beginner@demo.in` | New Farmer | Kozhikode |

Set your own `OFFICER_CODE` and `DEV_CODE` in any real deployment. Without Razorpay keys the app runs in **demo-wallet mode** (buyers get ₳1,000 of play money). Set the keys to switch to Razorpay.

## Run the Flutter app (`root_flutter/`)

Start the Node.js backend (`npm start`) first — both Web and Android share the same API.

```bash
# Chrome / Web (uses http://localhost:3000 by default)
cd root_flutter
flutter run -d chrome

# Android device on the same Wi-Fi (replace with your PC's IPv4 from `ipconfig`)
cd root_flutter
flutter run --dart-define=API_URL=http://<MY_PC_IP>:3000

# Release builds
flutter build web
flutter build apk --dart-define=API_URL=http://<MY_PC_IP>:3000
```

## Razorpay setup (test mode)

1. In the Razorpay Dashboard, switch to **Test mode**, then go to Account & Settings → API Keys → Generate key.
2. Set `RAZORPAY_KEY_ID` (`rzp_test_…`) and `RAZORPAY_KEY_SECRET` as environment variables on your host. Never commit them.
3. Optional, recommended: under Webhooks, add `https://<your-domain>/api/razorpay/webhook` with events `payment.captured` and `order.paid`, and set `RAZORPAY_WEBHOOK_SECRET`. This confirms payments even if the buyer closes the app mid-payment.
4. Pay with test UPI `success@razorpay` or test card `4111 1111 1111 1111` (any future expiry, any CVV).

How it works: the server creates a Razorpay Order, the browser opens Checkout, the server verifies the HMAC-SHA256 payment signature with your key secret, and then records `ORDER_PAID` on the ledger. Unpaid orders reserve stock for 30 minutes.

## Deploy (shareable link)

The app keeps its data in files under `DATA_DIR`, so the host needs a **persistent disk**.

- **Render**: push to GitHub, then New → Blueprint → select the repo. `render.yaml` sets up the Docker service, a 1 GB disk at `/data`, and prompts for the Razorpay keys and officer code.
- **Railway / Fly.io / any VPS**: use the `Dockerfile`, mount a volume at `/data`, and set the env vars from `.env.example`.
- Serve it over HTTPS behind a reverse proxy, keep port 3000 closed to the internet, and back up the data folder (it holds every account, wallet key, and the ledger). Run one instance per data folder.

Serverless hosts without a disk (e.g. Vercel functions) would lose data until the storage layer is moved to a database.

## Environment variables

| Var | Purpose |
|---|---|
| `PORT` | HTTP port (default `3000`) |
| `DATA_DIR` | Where `chain.json`, `db.json`, `secret.key`, and `uploads/` live |
| `APP_SECRET` | HMAC key for login tokens (auto-generated into `secret.key` if unset) |
| `OFFICER_CODE` | Code required to register as a Krishibhavan officer (default `KRISHI-DEMO` — **change it**) |
| `DEV_CODE` | Code required to register as a Developer / Admin (default `ROOT-DEV` — **change it**) |
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Enable Razorpay payments |
| `RAZORPAY_WEBHOOK_SECRET` | Verify Razorpay webhooks |
| `POW_DIFFICULTY` | Block proof-of-work difficulty (default `3`) |

## Layout

```text
src/server.js       entry point: reads env, starts HTTP server
src/blockchain.js   chain, PoW, signatures, escrow rules
src/razorpay.js     Razorpay Orders/Refunds client + signature checks
src/app.js          REST API, CORS + static server
src/store.js        JSON-file store (including UI settings & featured YouTube videos)
src/community.js    profiles, uploads, feeds, forum, mentorship, seed exchange, work, messages
src/knowledge.js    Learn Hub content & curated tutorials
scripts/            demo data seeders and demo media
public/             PWA (index.html, app.js, community.js, styles.css, sw.js, manifest.webmanifest, icons, root-logo.png, root-loader.mp4)
root_flutter/       Flutter Web & Android app sharing the Node.js API
test/               node:test suites (ledger, API, community, Razorpay with a mock gateway)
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

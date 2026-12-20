# Root – Supabase Deployment & Migration Guide

## 1. Environment Variables
Set these in `.env` (never commit `.env`):
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server/migration scripts only)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`

## 2. Apply Database Migrations
Using the Supabase CLI (or SQL Editor in Dashboard):
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

## 3. Deploy Edge Functions
```bash
supabase functions deploy create-order
supabase functions deploy verify-payment
supabase functions deploy razorpay-webhook --no-verify-jwt
supabase functions deploy verify-farmer
```
Set Edge Function secrets:
```bash
supabase secrets set RAZORPAY_KEY_SECRET=... RAZORPAY_WEBHOOK_SECRET=...
```

## 4. Migrate Existing JSON Data
```bash
node --env-file-if-exists=.env scripts/migrate-json-to-supabase.js
node --env-file-if-exists=.env scripts/validate-migration.js
```
Original `data/db.json` and `data/chain.json` are backed up to `data/backups/<timestamp>/` and left untouched.

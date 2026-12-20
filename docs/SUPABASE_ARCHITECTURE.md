# Root – Supabase Cloud Architecture

## Overview
- **Auth**: Supabase Auth (`auth.users`) linked 1:1 to `public.profiles` via `handle_new_user` trigger.
- **Database**: Normalized PostgreSQL schema across 9 functional groups (`supabase/migrations/20261220000001_initial_schema.sql`) with RLS enabled on all public tables (`20261220000002_rls_policies.sql`).
- **Storage**: 6 buckets (`profile-images`, `post-media`, `story-media`, `product-images`, `learning-media`, `verification-documents`) with folder-scoped owner policies (`20261220000003_storage_and_rpc.sql`).
- **Edge Functions**: Server-side Razorpay order creation, payment signature verification, webhook handling, and officer-only farmer verification (`supabase/functions/`).
- **Blockchain**: Historical blocks and signed transactions preserved verbatim in `ledger_blocks` and `ledger_transactions`.
- **Node.js Backend**: `src/app.js` + `src/supabase.js` verify Supabase JWTs when `SUPABASE_URL` and `SUPABASE_ANON_KEY` are set, with automatic fallback to local HMAC tokens for offline/demo tests.

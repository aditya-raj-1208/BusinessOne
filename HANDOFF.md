# BusinessOne — Handoff & Continuation Guide

This file is maintained so any AI model or developer can immediately pick up from the exact current state.

## Current Status
- **Project Root:** `businessone/`
- **Gemini NLU:** Updated `src/lib/gemini.ts` from retired `gemini-2.0-flash` to `gemini-3.8-flash` (with fallback to `gemini-3.5-flash-lite`, `gemini-2.5-flash`, and local `extractIntentDemo`).
- **Sarvam TTS:** Updated `src/lib/sarvam.ts` to `bulbul:v3` format (`text`, `language_code: "hi-IN"`, `model: "bulbul:v3"`, `speaker: "shubh"`, `pace: 1.0`, `output_audio_codec: "wav"`). Saaras v4 STT (`saaras:v4`) is intact.
- **Supabase Schema & No-Auth Mode:** Updated `supabase/migrations/001_initial.sql` with explicit `GRANT USAGE` / `GRANT ALL` for `anon, authenticated`, no-auth RLS policies (keeping `ledger_entries` append-only), and idempotent seed data for default shop `00000000-0000-0000-0000-000000000001`.
- **Auth Skipped:** `src/hooks/useAuth.ts` and `src/pages/Onboarding.tsx` skip SMS OTP and enter directly.
- **Dark Mode & New Features:** Added `src/hooks/useTheme.ts`, Dark Mode toggle (Home & Settings), Sale Reversal (`SaleCard.tsx` + `data.ts`), Share Daily Hisaab on WhatsApp (`Home.tsx`), Low Stock filter (`Inventory.tsx`), and Missed Demand list (`Orders.tsx`).

## Required Manual Step for Live Supabase
Run the contents of `supabase/migrations/001_initial.sql` in your Supabase project's **SQL Editor** once to create tables, grants, RLS policies, and seed data.

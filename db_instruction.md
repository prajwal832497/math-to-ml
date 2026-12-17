# Math → AI — Supabase Database & Auth Setup (`db_instruction.md`)

Guide for connecting **Supabase** (Postgres + Email/Password Auth + Row Level Security) to `student-portal/`.

---

## 1. How Storage Works (Local vs. Supabase Mode)

The Next.js app in [`student-portal/`](student-portal/) runs cleanly in two modes without code changes:

- **Default (No Supabase env vars):**
  - `/login` uses **Quick Student Setup** (Name, optional USN, Semester 1–8, Study Style) and 1-click Demo Student.
  - Profiles, notebook confidence tags, saved AI diagnoses, and Block D breakdowns are stored per student ID in browser `localStorage`.
- **Supabase Enabled (`NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` set):**
  - [`/api/status`](student-portal/src/app/api/status/route.ts) reports `"supabaseConfigured": true`.
  - [`/login`](student-portal/src/app/login/page.tsx) enables **Email Account** Sign-In and Create Account using `@supabase/ssr` cookies, refreshed on each request by [`src/proxy.ts`](student-portal/src/proxy.ts).
  - [`/api/profile`](student-portal/src/app/api/profile/route.ts) reads and updates the user's `public.profiles` row (`display_name`, `year`, `semester`, `preferences.studyStyle`, `completed_onboarding`) authenticated server-side via `supabase.auth.getUser()`.
  - *Note on Notebook & Cached AI Lessons:* Confidence tags, saved Quick Check explanations, Block D breakdowns, and custom AI lessons stay cached locally per Supabase `user.id` in [`clientStorage.ts`](student-portal/src/lib/clientStorage.ts).

---

## 2. Step 1 — Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Name the project (e.g. `math-to-ai-rvce`) and generate a strong database password.
3. Choose a close region (e.g. **South Asia (Mumbai) `ap-south-1`**) and wait for provisioning to finish.

---

## 3. Step 2 — Run the SQL Schema Migration

1. In your Supabase Dashboard, open **SQL Editor → New Query**.
2. Copy the entire file [`student-portal/supabase/migrations/001_initial_schema.sql`](student-portal/supabase/migrations/001_initial_schema.sql) into the editor and click **Run**.

### What `001_initial_schema.sql` creates

- **`public.profiles`** (1-to-1 with `auth.users`, currently used by `/api/profile` & `/login` / `/settings`):
  - Columns: `id`, `display_name`, `year`, `semester`, `subject_id`, `preferences` (`jsonb`), `timing_mode`, `completed_onboarding`, `ai_consent_accepted`, `timezone`, `created_at`, `updated_at`.
  - RLS policies: `profiles_select_own`, `profiles_insert_own`, `profiles_update_own` — users can only read/write their own row where `(select auth.uid()) = id`.
- **Automatic Signup Trigger:**
  - `public.handle_new_user()` + trigger `on_auth_user_created` on `auth.users` inserts a default `public.profiles` row whenever a new account signs up.
- **Additional Pilot Tables (also RLS-locked):**
  - `public.assessment_attempts`, `public.attempt_answers`, `public.learning_progress`, `public.daily_quests` plus `SECURITY DEFINER` RPCs (`start_assessment_attempt`, `finalize_assessment_attempt`, `upsert_daily_quest_state`) remain ready with strict owner RLS if needed later.

### Quick Check in Supabase Dashboard
- **Database → Tables:** Confirm `profiles` (and all other tables) show **RLS enabled**.
- **Database → Functions:** Confirm `handle_new_user` exists.

---

## 4. Step 3 — Configure Authentication & URLs

1. Go to **Authentication → Providers → Email**:
   - Ensure **Enable Email provider** is **ON**.
   - **For fast testing / classroom demos:** Turn **Confirm email** **OFF** so newly registered accounts sign in right away without waiting for verification email delivery. *(Turn it back **ON** before opening publicly.)*
2. Go to **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` (for local testing) or `https://<your-domain>.vercel.app` (for production).
   - **Redirect URLs:** Add:
     - `http://localhost:3000/**`
     - `https://*.vercel.app/**` *(if deploying to Vercel)*

---

## 5. Step 4 — Environment Variables

Copy [`student-portal/.env.example`](student-portal/.env.example) to `student-portal/.env.local` (never commit `.env.local` to git):

```dotenv
# Server-only Groq AI key (never prefix with NEXT_PUBLIC_)
GROQ_API_KEY=gsk_your_groq_api_key

# Supabase public keys (safe in client bundle; protected by Postgres RLS)
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

- Find both Supabase values in **Project Settings → API** (`Project URL` and `Publishable key` or legacy `anon` public key — `config.ts` supports `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` or `NEXT_PUBLIC_SUPABASE_ANON_KEY`).
- Do **not** set `SUPABASE_SECRET_KEY` / `service_role` in the web runtime.

---

## 6. Step 5 — Verify Connection Locally or on Vercel

1. Start the app from `student-portal/`:
   ```powershell
   npm install --legacy-peer-deps
   npm run dev
   ```
2. Visit `http://localhost:3000/api/status` — confirm it returns:
   ```json
   { "hasServerKey": true, "supabaseConfigured": true }
   ```
3. Visit `http://localhost:3000/login/`, open the **Email Account (Supabase Ready)** tab, pick your **Semester**, and create an account.
4. Confirm in Supabase **Table Editor → `profiles`** that your row appears with your chosen `display_name`, `year`, `semester`, and `preferences.studyStyle`, and persists when signing in from another browser.

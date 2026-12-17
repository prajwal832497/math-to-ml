# Supabase Database & Auth Setup (`db_1_set.md`)

Use this guide to configure or migrate the Supabase project for **Math → AI** (`student-portal/`).

## 1. Schema Requirements
The live application (`student-portal/src/components/PortalProvider.tsx`) reads and writes four Postgres tables with Row Level Security (RLS), defined in `student-portal/supabase/schema.sql`:

1. `public.profiles` (`id`, `display_name`, `semester`, `explanation_mode`, `updated_at`)
2. `public.concept_progress` (`user_id`, `concept_id`, `status`, `updated_at`)
3. `public.weak_prerequisites` (`id`, `user_id`, `concept_id`, `root_id`, `source_quiz`, `created_at`)
4. `public.concept_notes` (`id`, `user_id`, `concept_id`, `body`, `updated_at`)

---

## 2. Applying or Migrating the Schema

Open **Supabase Dashboard → SQL Editor → New Query**.

### Case A: Fresh Supabase Project
Paste the entire contents of `student-portal/supabase/schema.sql` and click **Run**.

### Case B: Project Previously Ran `001_initial_schema.sql`
If `public.profiles` already exists from the older migration, `create table if not exists public.profiles` will not add the `explanation_mode` column. Run this migration snippet first, then run `student-portal/supabase/schema.sql`:

```sql
alter table public.profiles
  add column if not exists explanation_mode text not null default 'balanced'
  check (explanation_mode in ('intuition', 'balanced', 'exam'));
```

### Verify Tables & RLS
In **Database → Tables**, confirm all four tables exist and have **RLS enabled**:
- `public.profiles`
- `public.concept_progress`
- `public.weak_prerequisites`
- `public.concept_notes`

---

## 3. Authentication & Redirect URLs

1. **Email Provider (`Authentication → Providers → Email`):**
   - Ensure **Enable Email provider** is **ON**.
   - Optional for testing: toggle **Confirm email** **OFF** to skip email inbox verification; turn it **ON** for production.
2. **Google OAuth (`Authentication → Providers → Google` — Optional):**
   - Enable Google and enter your Google Cloud OAuth Client ID and Client Secret.
   - Register `https://<your-project-ref>.supabase.co/auth/v1/callback` in Google Cloud Console as an authorized redirect URI.
   - Only set `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` in Vercel/local env after this provider is active.
3. **URL Configuration (`Authentication → URL Configuration`):**
   - **Site URL:** `https://<your-app>.vercel.app` (or `http://localhost:3000` for local-only dev)
   - **Redirect URLs:**
     - `https://<your-app>.vercel.app/**`
     - `https://<your-app>.vercel.app/auth/callback`
     - `http://localhost:3000/**`

---

## 4. API Keys to Copy
From **Project Settings → API** (or **API Keys**), copy:
- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (`sb_publishable_...`) or **anon public key** (`eyJ...`) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

Never expose `service_role` / `SUPABASE_SECRET_KEY` in client or Vercel web env vars.

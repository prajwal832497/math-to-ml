# Math → AI — Supabase Database & Auth Setup (`db_instruction.md`)

Step-by-step guide to connect **Supabase** (Postgres + Email/Password Auth + Row Level Security) to [`student-portal/`](student-portal/) for multi-device sign-in and profile sync, both **locally** and on **Vercel**.

> **Do you *need* Supabase to deploy?**  
> **No.** Without Supabase env vars, `student-portal/` automatically runs in **Local Mode** (Quick Student Setup with Name, optional USN, Semester 1–8, and Study Style stored in browser `localStorage`). Add Supabase whenever you want cloud email accounts that sync across devices.

---

## 1. How Storage Works (Local vs. Supabase Mode)

| Feature | Local Mode (Default) | Supabase Mode (Env Vars Set) |
| --- | --- | --- |
| **Sign-In (`/login`)** | Quick Student Setup (Name, optional USN, Sem 1–8, Study Style) + 1-Click Demo Student | Email & Password **Sign In** / **Create Account** via `@supabase/ssr` cookies (auto-refreshed in [`src/proxy.ts`](student-portal/src/proxy.ts)) |
| **Profile Sync (`/api/profile`)** | Stored in browser `localStorage` | Synced to Postgres `public.profiles` (`display_name`, `year`, `semester`, `preferences.studyStyle`, `completed_onboarding`) with owner-only RLS |
| **Notebook, Drafts & Offline Cache** | Stored per profile in `localStorage` | Stored per Supabase `user.id` in `localStorage` (plus automatic local draft recovery if a cloud session expires) |
| **Status Endpoint (`/api/status`)** | `"supabaseConfigured": false` | `"supabaseConfigured": true` |

---

## 2. Step 1 — Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and click **New Project**.
2. Enter a project name (e.g. `math-to-ai-rvce`) and save a strong database password.
3. Pick a region close to your students (e.g. **South Asia (Mumbai) `ap-south-1`**).
4. Wait ~1–2 minutes for the database to finish provisioning.

---

## 3. Step 2 — Run the Database Schema Migration

1. In your Supabase Dashboard, open **SQL Editor → New Query** (left sidebar).
2. Open [`student-portal/supabase/migrations/001_initial_schema.sql`](student-portal/supabase/migrations/001_initial_schema.sql), copy the **entire** file, paste it into the SQL Editor, and click **Run** (`Ctrl+Enter`).
3. Verify the setup:
   - Go to **Database → Tables**: confirm `public.profiles` (along with `assessment_attempts`, `attempt_answers`, `learning_progress`, and `daily_quests`) exists and shows **RLS enabled**.
   - Go to **Database → Functions**: confirm `handle_new_user` exists (this automatically creates a `public.profiles` row whenever a user signs up).

---

## 4. Step 3 — Configure Email Auth & Redirect URLs

1. **Enable Email Sign-In:**
   - Go to **Authentication → Providers → Email**.
   - Ensure **Enable Email provider** is **ON**.
   - **Classroom / Pilot Tip:** If you want students to sign up and enter immediately without checking their inbox, toggle **Confirm email** **OFF** while testing. *(Turn it back **ON** for public launches.)*
2. **Set Site & Redirect URLs:**
   - Go to **Authentication → URL Configuration**.
   - **Site URL:**
     - Local testing: `http://localhost:3000`
     - Production (Vercel): `https://<your-app>.vercel.app`
   - **Redirect URLs** (add all that apply):
     - `http://localhost:3000/**`
     - `https://<your-app>.vercel.app/**`
     - `https://*.vercel.app/**` *(optional, for Vercel Preview deployments)*

---

## 5. Step 4 — Copy Your API Keys

In Supabase, go to **Project Settings → API** (or **API Keys**) and copy:
1. **Project URL** (`https://<your-project-ref>.supabase.co`)
2. **Publishable key** (`sb_publishable_...`) — or the legacy **anon public** key (`eyJ...`). [`config.ts`](student-portal/src/lib/supabase/config.ts) accepts either.

> **Security rule:** Never put `SUPABASE_SECRET_KEY` / `service_role` in `.env.local` or Vercel for the web app. The browser and Next.js server routes use the publishable/anon key protected by Postgres Row Level Security (`(select auth.uid()) = id`).

---

## 6. Step 5 — Paste Keys (Local & Vercel)

### Option A — Local Development (`student-portal/.env.local`)
Copy [`student-portal/.env.example`](student-portal/.env.example) to `student-portal/.env.local` (already gitignored — never commit it):

```dotenv
# Server-only Groq AI key (never prefix with NEXT_PUBLIC_)
GROQ_API_KEY=gsk_your_real_groq_key_here

# Optional Supabase cloud auth + profile sync
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
```

Start locally from `student-portal/`:
```powershell
npm install
npm run dev
```

### Option B — Vercel Production Deployment
1. In Vercel → **Project Settings → General**, set **Root Directory** to `student-portal`.
2. In **Project Settings → Environment Variables**, add:
   - `GROQ_API_KEY` = `gsk_your_real_groq_key_here`
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://your-project-ref.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_your_key_here`
3. Trigger a **Redeploy** so the new environment variables are baked into the build.

---

## 7. Step 6 — Verify Everything Works

1. Open `/api/status` (e.g. `http://localhost:3000/api/status` or `https://<your-app>.vercel.app/api/status`) and confirm:
   ```json
   {
     "hasServerKey": true,
     "defaultModel": "openai/gpt-oss-120b",
     "supabaseConfigured": true,
     "lessonSchemaVersion": 2
   }
   ```
2. Open `/login/`, switch to **Email Account (Supabase Ready)**, select a **Semester** + **Study Style**, and create an account.
3. In Supabase **Table Editor → `profiles`**, confirm your new row appears with your `display_name`, `year`, `semester`, `preferences.studyStyle`, and `completed_onboarding = true`.
4. Open `/settings/`, change your semester, click **Save Settings**, and refresh **Table Editor → `profiles`** to confirm it updates cleanly.

---

## 8. Troubleshooting Common Issues

- **`/api/status` still shows `"supabaseConfigured": false`:**
  - Verify `.env.local` is inside `student-portal/` (not the repo root) and restart `npm run dev` (or **Redeploy** in Vercel after adding env vars).
- **Login says `"Email not confirmed"`:**
  - Either click the confirmation link in your email inbox, or turn **Confirm email** OFF in Supabase **Authentication → Providers → Email** for fast testing.
- **Saving in `/settings` shows a `401` / Session Expired notice:**
  - Your auth cookie expired. Your unsaved edits and workspace drafts are automatically preserved locally—click **Sign back in** on the notice to resume without losing work.
- **Database error on signup or profile save:**
  - Re-run [`001_initial_schema.sql`](student-portal/supabase/migrations/001_initial_schema.sql) in the SQL Editor (the script is idempotent) and check that `profiles_select_own`, `profiles_insert_own`, and `profiles_update_own` policies exist on `public.profiles`.

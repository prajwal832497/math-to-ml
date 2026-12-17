# Complete Deployment Plan (`deployment-guide.md`)

End-to-end deployment plan for **Math → AI** from the pushed GitHub repository through Supabase database setup and Vercel production launch.

## Source Repository
- **GitHub URL:** `https://github.com/prajwal832497/math-to-ml.git`
- **Branch:** `main`
- **App Directory:** `student-portal/`

---

## Phase 1: Database & Auth (`db_1_set.md`)
1. Open the target Supabase project → **SQL Editor → New Query**.
2. If the project previously ran `001_initial_schema.sql`, first add `explanation_mode` to `public.profiles` (see `db_1_set.md` Case B).
3. Run the full `student-portal/supabase/schema.sql` to create/verify:
   - `public.profiles`
   - `public.concept_progress`
   - `public.weak_prerequisites`
   - `public.concept_notes`
   - Strict RLS policies (`auth.uid() = user_id` / `auth.uid() = id`) on all four tables.
4. In **Authentication → Providers**, keep **Email** enabled (and configure **Google** if using Google Sign-In).
5. Copy **Project URL** and **Publishable/Anon Key** from **Project Settings → API**.

---

## Phase 2: Vercel Project & Build (`frontend_setup.md`)
1. Create or open the Vercel project connected to `https://github.com/prajwal832497/math-to-ml.git` (`main` branch).
2. Set **Root Directory** to `student-portal`.
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `GROQ_API_KEY`
   - `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` (`true` or `false`)
   - `NEXT_PUBLIC_CONTACT_URL` (optional)
4. Trigger a production deployment and note the assigned `https://<your-app>.vercel.app` domain.

---

## Phase 3: Bind Production URLs Back to Supabase
1. Return to **Supabase → Authentication → URL Configuration**.
2. Set **Site URL** to `https://<your-app>.vercel.app`.
3. Add **Redirect URLs**:
   - `https://<your-app>.vercel.app/**`
   - `https://<your-app>.vercel.app/auth/callback`
   - `http://localhost:3000/**`
4. If Google OAuth is enabled, confirm the Google Cloud OAuth authorized redirect URI includes `https://<your-project-ref>.supabase.co/auth/v1/callback`.

---

## Phase 4: Smoke Test Checklist
- [ ] `GET /api/status` returns `"supabaseConfigured": true` and `"aiConfigured": true`.
- [ ] `/login` and `/signup` authenticate and redirect to `/map` without errors.
- [ ] Onboarding saves `display_name`, `semester`, and `explanation_mode` into `public.profiles`.
- [ ] `/concept/[id]` renders KaTeX math in Tab 1 & Tab 2, 2D/3D visualizers show axis labels & example descriptions, and notes/progress persist across page reloads.
- [ ] `/my-semester` displays mastery progress, weak prerequisite queue, and saved notes.

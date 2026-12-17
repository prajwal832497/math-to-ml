# Math → AI

Interactive 8-semester mathematics-to-AI learning companion built with Next.js App Router, TypeScript (`strict: true`), Tailwind CSS, KaTeX, HTML5 Canvas visualizers, Zod validation, and Supabase Auth + Postgres (Row Level Security).

> **Note:** Independent student project aligned with an 8-semester B.E. AI & ML curriculum structure. Works in local Guest Mode out of the box or with cloud sync via Supabase.

## Features

- **Auth & Onboarding (`/login`, `/signup`, `/reset-password`):** 50/50 split layout with real Supabase email/password auth, password strength meter, magic-link / password reset, optional configured OAuth (Google / GitHub), and explicit **Continue as Guest** (`localStorage`).
- **Concept Map (`/map`):** 20-node SVG cubic-Bezier dependency graph across Sem 1–7 with course/semester filtering, lineage isolation, zoom/fit controls, and an Inspector Drawer.
- **3-Step Bridge Workspace (`/concept/[id]`):**
  1. **Gap Check:** 3-question diagnostic that auto-populates the Weak Prerequisite Queue.
  2. **Math → ML Bridge:** Adaptive explanations (`Plain Intuition`, `Balanced Math + Code`, `Exam Derivations`), KaTeX equations, Python/NumPy code with 1-click Copy, DPI-scaled interactive HTML5 `<canvas>` visualizers, and personal notes.
  3. **Targeted Resources:** 1-to-1 mapped textbook chapters, video walkthroughs, and prerequisite review links.
- **My Semester (`/my-semester`):** Mastery progress bar, Weak Prerequisite Queue, filterable syllabus checklist, inline note editing, and Markdown export.
- **Global `⌘K` / `Ctrl+K` Command Palette:** Instant search across concepts, course codes, and prerequisites.

---

## 1. Local Setup

```bash
cd student-portal
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. Guest Mode works immediately with zero environment variables.

## 2. Apply `supabase/schema.sql`

1. Create a project in [Supabase](https://supabase.com/).
2. Open **SQL Editor** and execute [`supabase/schema.sql`](supabase/schema.sql).
   This creates `profiles`, `concept_progress`, `weak_prerequisites`, and `concept_notes` with strict `auth.uid()` Row Level Security policies.

## 3. Configure Supabase Auth URLs

In **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `https://your-app.vercel.app` (or `http://localhost:3000` during local-only dev)
- **Redirect URLs:** add both:
  - `http://localhost:3000/auth/callback`
  - `https://your-app.vercel.app/auth/callback`

## 4. Deploy to Vercel

1. Import the repository in Vercel and set **Root Directory** to `student-portal`.
2. Add environment variables in **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://your-app.vercel.app`, used by `sitemap.ts`)
   - `GROQ_API_KEY` *(optional, server-only — enables `/api/explain`)*
   - `NEXT_PUBLIC_CONTACT_URL` *(optional — e.g. your GitHub issues URL)*
3. Deploy.

## 5. Optional: OAuth & AI Keys

- **OAuth (Google / GitHub):** Configure the provider in **Supabase → Authentication → Providers**, then set `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH=true` or `NEXT_PUBLIC_ENABLE_GITHUB_OAUTH=true`. Unconfigured providers are never rendered.
- **Server AI (`/api/explain`):** Set `GROQ_API_KEY` on the server. When unset, the navbar and workspace honestly display `Guide Mode (No API Key)` and use the structured static guides.

## Verification

```bash
npx tsc --noEmit
npm run lint
npm run build
```

# Vercel Frontend & API Setup (`frontend_setup.md`)

Use this guide to deploy the Next.js application in `student-portal/` to **Vercel**.

## 1. Repository & Project Settings
- **GitHub Repository:** `https://github.com/prajwal832497/math-to-ml.git`
- **Branch:** `main`
- **Root Directory:** `student-portal` (Set in Vercel → **Project Settings → General → Root Directory**)
- **Framework Preset:** `Next.js`
- **Install Command:** `npm install` (default)
- **Build Command:** `npm run build` (default)

---

## 2. Environment Variables
Add these in Vercel → **Project Settings → Environment Variables** (for Production, and Preview if needed):

| Variable | Required | Scope | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For auth/DB sync | Public (build-time) | From Supabase Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | For auth/DB sync | Public (build-time) | Publishable (`sb_publishable_...`) or anon key |
| `GROQ_API_KEY` | For AI Doubt Q&A | Server-only | Never prefix with `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_ENABLE_GOOGLE_OAUTH` | Optional | Public (build-time) | Set `true` only if Google OAuth is enabled in Supabase; otherwise `false` |
| `NEXT_PUBLIC_CONTACT_URL` | Optional | Public (build-time) | GitHub issues or contact URL |

> **Important:** Whenever you add or change any `NEXT_PUBLIC_*` environment variable in Vercel, you must trigger a **Redeploy** so Next.js bakes the updated values into the client bundle.

---

## 3. Local Verification Before/After Changes
From `student-portal/`:
```powershell
npx tsc --noEmit
npm run lint
npm run build
```
All three must exit with code `0`.

---

## 4. Post-Deploy Verification
1. Open `https://<your-app>.vercel.app/api/status` and confirm:
   - `"supabaseConfigured": true`
   - `"aiConfigured": true` (if `GROQ_API_KEY` is set)
   - `"googleOAuthEnabled": true/false` matches your Supabase provider setup
2. Test `/login` (Sign Up / Sign In / Google OAuth if enabled).
3. Complete the onboarding step (name + semester/year + intention), open `/map`, and open any `/concept/[id]` workspace to verify KaTeX formulas, 2D/3D visualizers, and AI Doubt Q&A.

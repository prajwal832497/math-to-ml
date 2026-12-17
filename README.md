# Math → AI

Interactive 8-semester mathematics-to-AI learning companion built for RVCE B.E. AI & ML students using Next.js 16, TypeScript, Tailwind CSS v4, KaTeX, React Flow, Groq AI, and optional Supabase Auth/Postgres sync.

## Features (`student-portal/`)

- **Immediate Ask & Search (`/`):** Search across 112 concepts from 21 RVCE courses (Sem 1–7) by topic, alias, or course code (`MA231TE`, `AI253IA`, `AI363IA`), or enter any outside-syllabus math concept to generate a custom guided lesson.
- **Year-View Bird's-Eye Family Tree (`/map`):** Interactive React Flow graph showing upstream prerequisites (**Roots**) and downstream **AI Uses**, with Year View, Semester View, course filter, and **Isolate Subtree** mode.
- **5-Minute Before Class (`/before-class`):** Pick an upcoming lecture to see which older math topics to revise first and run a quick 3-question check.
- **Interactive Concept Pages (`/concept/[id]`):** Quick Context Check + tailored AI explanation, symbol-to-plain-English translator, 9 interactive What-If SVG sliders, 3-minute stepped demo, color-matched equation-to-Python code blocks, practice problem + AI review of your own breakdown, and printable 1-page cheat sheet.
- **Personal Notebook, 2-Min Spark & Library:** Quick local or Supabase sign-in (`/login`), semester-scoped study notebook (`/my-learning`), untimed daily bridge question (`/daily`), textbook & video hub (`/resources`), and preferences (`/settings`).

## Run Locally

```powershell
cd student-portal
npm install
Copy-Item .env.example .env.local
# Set GROQ_API_KEY=<your-groq-key> inside .env.local
npm run dev
```

Open `http://localhost:3000`.

## Deploy on Vercel (Recommended)

This app uses Next.js App Router server routes (`/api/lesson`, `/api/tutor`, `/api/profile`, `/api/status`) and SSR proxy middleware, so deploy on **Vercel** (not static GitHub Pages):

1. Import this repository in Vercel and set **Root Directory** to `student-portal`.
2. Add environment variables in Vercel Project Settings:
   - `GROQ_API_KEY` (server-only, never `NEXT_PUBLIC_`)
   - Optional Supabase vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) — see [db_instruction.md](db_instruction.md) for full Supabase database and Auth setup.
3. Deploy.

## Verification

```powershell
cd student-portal
npx eslint src
npm test
npm run build
```

# MATH to ML 🔺️

> Bridging 1st-year engineering mathematics and 3rd-year AI/ML algorithms & NumPy code — built at RV College of Engineering (Dept. of CSE - AI & ML).

**Team:** Jairaj S, Mahanth P, Prajwal (`1RV25CI128`), Ram Nithish D | **Mentor:** Dr. K. Viswavardhan Reddy

---

## Repository Structure

```text
math-to-ml-repo/
├── student-portal/              # Student Learning Portal (Blue Theme, Port 3000)
├── faculty-portal/              # Faculty Alignment Studio (Green Theme, Port 3001)
├── stitch-handoff/              # Google Stitch design tokens & UI prompts
├── docs/                        # Concepts brief & technical design document
└── .github/workflows/
    └── deploy-pages.yml         # Auto-builds & hosts both portals on GitHub Pages
```

- **Student Portal (`student-portal/`):** 3-Tier Bento Dashboard, 10-node interactive React Flow Math Family Tree, 5-Minute Quick Check diagnostics, Color-Matched KaTeX-to-NumPy X-Ray, live "What If" sliders + matrix block-size checker, Web Speech commute audio recaps, 60s Explain-It-Back recall timer, and anonymous `"I'm Lost Here"` pulse signals.
- **Faculty Portal (`faculty-portal/`):** Searchable 1st-Year Math ↔ 3rd-Year AI/ML terminology alignment starter kit (`01–07`), classroom board examples, and Live Class Confusion Heatmap synced with student signals.

---

## Host Live on GitHub Pages (Free, Zero-Config)

Both apps are configured with `output: 'export'` so GitHub Actions builds and publishes **both portals under one GitHub Pages URL**:
- **Student Portal:** `https://<your-username>.github.io/<repo-name>/`
- **Faculty Portal:** `https://<your-username>.github.io/<repo-name>/faculty/`

### Steps to Publish
1. Create a new empty repository on GitHub (e.g., `math-to-ml`).
2. Push this folder to GitHub:
   ```powershell
   cd c:\Users\prajw\.gemini\antigravity\math-to-ml-repo
   git add .
   git commit -m "Initial commit: MATH to ML Student & Faculty Portals"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo-name>.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
4. Wait ~1 minute for the **Deploy MATH to ML to GitHub Pages** workflow to finish — your live URLs will appear right in the workflow summary.

---

## Run Locally

```powershell
# Terminal 1 — Student Portal (http://localhost:3000)
cd student-portal
npm install --legacy-peer-deps
npm run dev

# Terminal 2 — Faculty Portal (http://localhost:3001)
cd faculty-portal
npm install --legacy-peer-deps
npm run dev
```

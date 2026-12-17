# WealthPilot · Portfolio Doctor — demo

A clickable, mobile-friendly prototype for showing the WealthPilot idea to investors.
All fund names and numbers are **sample data**. The app does not read real statements yet.

## What's inside
- **Guided demo**: tap "Play guided demo" for a 12-step walkthrough of the whole app.
- **Free mode**: Home → Upload → Checking → Health report (hidden fees, overlap, tax savings, family safety, decision journal).
- Works on phones (bottom-sheet tour, card layouts) and desktops.

## Run locally
```bash
cd wealthpilot-demo
npm install
npm run dev      # http://localhost:5173
npm test         # calculation unit tests
npm run build    # production build in dist/
```

## Deploy on Vercel (free)
1. Go to https://vercel.com/new and sign in with GitHub.
2. Import the repository `react-expense-tracker`.
3. **Root Directory** → click *Edit* → choose `wealthpilot-demo`.
4. Framework preset: **Vite** (auto-detected). Build command `npm run build`, output `dist`.
5. In *Git* settings choose the branch `claude/charming-thompson-8w1br2` (or merge it into `master` first).
6. Click **Deploy**. You get a link like `https://wealthpilot-demo.vercel.app` to open on any phone.

## Changing the logo
The logo is in `src/Logo.tsx` (inline SVG) and `public/favicon.svg`.
To use your own logo file, put it in `public/` (e.g. `public/logo.svg`) and replace the `<svg>` in `Logo.tsx` with
`<img src="/logo.svg" alt="WealthPilot" height={size} />`.

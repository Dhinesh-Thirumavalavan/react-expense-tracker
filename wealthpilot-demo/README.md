# WealthPilot · Portfolio Doctor — demo

A clickable, mobile-friendly prototype for showing the WealthPilot idea to investors.
All fund names and numbers are **sample data**. The app does not read real statements yet.

## What's inside
- **Guided demo**: tap "Play guided demo" for a 12-step walkthrough of the whole app.
- **Free mode**: Home → Upload → Checking → Health report (hidden fees, overlap, tax savings, family safety, decision journal).
- **Reality calculators**: SIP reality check (brochure number → after fees → after tax → today's money, 1,000 simulated market futures, cost of panic-stopping a SIP), goal success chance (with the SIP needed for a 50% / 90% chance) and retirement "will my money last?". Engine in `src/sim.ts`, tested in `src/sim.test.ts`.
- **CAS download guide** on the upload screen: step-by-step help with official links (CAMS by email, MF Central by mobile OTP) and fixes for common problems. Added from first user feedback.
- **Stocks** (for direct stock investors): your real return vs the same money in a Nifty 50 index fund (XIRR on the same dates), true exposure to each company (held directly + hidden inside your mutual funds), a behaviour mirror (winners vs losers hold time, buying after price jumps, cost of selling early) and company health in plain words (Screener-style numbers, each with the rule of thumb used, never a buy/sell rating). Engine in `src/stocks.ts`, tested in `src/stocks.test.ts`. Sample companies are fictional. A real launch needs a licensed fundamentals data provider (Screener has no official API) and a news feed licence.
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

## Branding
Prepared by Dhinesh · ThiruDhayalTechSupport ("We code, you deliver"). The company mark is redrawn as vector in `src/CompanyLogo.tsx`.

## Changing the logo
The logo is in `src/Logo.tsx` (inline SVG) and `public/favicon.svg`.
To use your own logo file, put it in `public/` (e.g. `public/logo.svg`) and replace the `<svg>` in `Logo.tsx` with
`<img src="/logo.svg" alt="WealthPilot" height={size} />`.

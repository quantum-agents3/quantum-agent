# Jumper Airdrop Checker (unofficial)

Vite + React single-page app. No backend, no wallet connection.

## Local
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # outputs dist/
```

## Structure
- `src/lib/model.js` — numbers, estimate formula, approximate level/percentile helpers, live XP lookup
- `src/components/Checker.jsx` — sticky checker card, manual XP fallback, scenario pills, results
- `src/components/PositionBar.jsx` — "your position vs all wallets" bar
- `src/components/Sections.jsx` — ticker, header, tokenomics, estimate, distribution, how-it-works, FAQ, footer

## Deploy on Vercel
1. Vercel → Add New → Project → import this repo.
2. Set **Root Directory** to `jump-airdrop-checker`.
3. Framework Preset: **Vite** (auto-detected; `vercel.json` also sets it). Build `npm run build`, output `dist`.
4. Deploy.

Live XP lookup calls `jumper-xp-calculator.vercel.app/api/xp` from the browser; if it fails, users can enter XP manually.

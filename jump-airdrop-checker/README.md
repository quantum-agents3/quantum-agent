# $JUMP Airdrop Checker (unofficial)

Static single page — `index.html` only, no build step, no backend.

## Deploy on Vercel
1. Vercel → Add New → Project → import this repo.
2. Set **Root Directory** to `jump-airdrop-checker`.
3. Framework Preset: **Other**. Leave Build Command and Output Directory empty.
4. Deploy.

Live XP lookup calls `jumper-xp-calculator.vercel.app/api/xp` from the browser; if it fails, users can enter XP manually.

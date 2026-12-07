# Quantum Agent

Landing page for Quantum Agent, built with Vite + React.

## Run

```bash
npm install
npm run dev      # dev server at http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build locally
```

## Structure

- `src/data.js`: all copy and lists (nav, demo presets, features, pricing, FAQ, code sample). Edit text here.
- `src/components/`: one component per section (`Hero`, `Demo`, `Pricing`, …).
- `src/components/useCircuit.js`: the animated canvas circuit in the hero.
- `src/components/Background.jsx`: fixed particle field, glow orbs and grid behind the page.
- `src/useFx.js`: scroll reveal (`data-r` attribute), scroll progress bar, hero tilt, glass card spotlight.
- `src/components/Scramble.jsx`, `Counter.jsx`: text decode and number count-up effects.
- `src/components/BlochLab.jsx`: interactive Bloch sphere (gates as rotations, measurement, 1000-shot sampling).
- `src/components/StageCanvas.jsx`: superposition, interference and measurement animations for "How it works".
- `src/components/AgentChat.jsx`: chat that streams answers from Claude through the artifact `sample` capability, with tools (`estimate_swarm`, `open_section`). Falls back to scripted offline answers when that capability is not available, for example on your own hosting.
- `src/components/Calculator.jsx` + `src/swarmMath.js`: illustrative accuracy and cost model, shared with the chat tool.
- `src/components/ApiExplorer.jsx`: endpoint list, editable JSON request, mock streaming responses, SDK snippets in cURL/Python/TypeScript/Go.
- `src/components/Palette.jsx`: command palette (Ctrl/⌘ + K). `Boot.jsx`: first-visit boot sequence. `Cursor.jsx`: pointer glow on mouse devices.
- `src/index.css`: all styles, colour tokens at the top. Fonts: Unbounded, Manrope, JetBrains Mono.

All animation is switched off when the visitor's system asks for reduced motion.

`base: './'` in `vite.config.js` keeps asset paths relative, so `dist/` works from any folder or static host.

Prices, demo answers and the contact address are sample content.

## Deploy

Pushing to `main` deploys to production on Vercel: https://quantum-agent-seven.vercel.app

## Signups

Both forms (early access and the Quantum Card waitlist) post to `api/signup.js`, a Vercel function that stores each email as a private JSON file in the `quantum-agent-signups` Vercel Blob store, under `signups/early-access/` or `signups/card/`. A repeat signup overwrites the same file instead of adding a duplicate. View or download them in the Vercel dashboard: Storage → quantum-agent-signups → Browser.

Early access asks for four tasks: email, a wallet address (EVM or Solana, checked in `api/_chains.js`), opening the X follow link and the X username. Each signup gets a stable 8-character invite code (link `/i/code`, which shows a personal preview on X and forwards to `/?ref=code`), a shareable pass drawn in the browser (`src/referral.js`) and a ready-made post for X. Set the X account to follow in `X_HANDLE` in `src/site.js`. The follow is self-reported: the site cannot check it. Members can optionally prove wallet ownership by signing a free message (`api/wallet.js`: EIP-191 for EVM wallets, ed25519 for Solana wallets such as Phantom and Solflare); verified wallets get a ✓ on the leaderboard and in the admin page.

Welcome emails: set `RESEND_API_KEY` and `EMAIL_FROM` (an address on a domain verified in Resend, such as `Quantum Agent <hello@yourdomain.com>`) in Vercel, optionally `EMAIL_REPLY_TO` and `SITE_URL`, then redeploy. Each early access signup then gets a welcome email with a confirm link (`/api/verify`), sent at most once every 10 minutes per person, and an invite only counts once the invited person confirms. Without those variables nothing is sent and invites count straight away.

Quantum Credit (USD usage credit, not cash): $1 per task, $5 per invite and $10 for every 7-day check-in streak (`STREAK_DAYS`), computed from the same counts (`CREDIT` in `api/_xp.js` and `src/xp.js`). XP: 10 per task, 100 per invite (once per new person; reused X usernames or wallets earn nothing) and 20 per daily check-in (UTC days). Scores live in one private blob, `xp/state.json`, written with ETag checks (`api/_xp.js`); it is rebuilt from the signups if it is missing. `/api/leaderboard` serves the public board (X username, XP, invites) and `/api/checkin` needs the per-person key from `XP_SECRET` (set in Vercel).

To download every signup as a CSV file, set an `EXPORT_PASSWORD` environment variable (12+ characters) in Vercel, redeploy, then open `/api/signups-export` and enter that password (any username). Add `?list=early-access` or `?list=card` for one list only. Early access rows include wallet, X username, invite code, who referred them and how many people they referred.

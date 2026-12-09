// All numbers come from the brief. Level / percentile helpers are approximations
// built only from known anchor points — not an official Jumper table.

export const ELIGIBLE_XP = 88_039_883;
export const SALE_PRICE = 0.075;
export const PREMARKET_PRICE = 0.1327;
export const TOTAL_WALLETS = 2_810_000;
export const LEVEL10_XP = 500;
export const TOP_XP = 7900;

export const SCENARIOS = [
  { id: "conservative", name: "Conservative", pct: "5%", pool: 50_000_000 },
  { id: "base", name: "Base", pct: "10%", pool: 100_000_000 },
  { id: "optimistic", name: "Optimistic", pct: "20%", pool: 200_000_000 },
];

export const fmt = (n, d = 0) =>
  Number(n).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
export const usd = (n) => "$" + fmt(n, 2);

export const estimateJump = (xp, pool) => (xp / ELIGIBLE_XP) * pool;

// Level anchors: 50 XP = L4, 100 XP = L6, 500 XP = L10, ~7,900 XP = L47.
const LEVEL_ANCHORS = [[0, 1], [50, 4], [100, 6], [500, 10], [TOP_XP, 47]];
export function approxLevel(xp) {
  if (xp <= 0) return 1;
  for (let i = 1; i < LEVEL_ANCHORS.length; i++) {
    const [ax, al] = LEVEL_ANCHORS[i - 1];
    const [bx, bl] = LEVEL_ANCHORS[i];
    if (xp <= bx) {
      const t = ax === 0 ? xp / bx : Math.log(xp / ax) / Math.log(bx / ax);
      return Math.max(1, Math.floor(al + t * (bl - al)));
    }
  }
  return 47;
}

// Wallets at or above an XP value (log-log interpolation between snapshot anchors).
const COUNT_ANCHORS = [[1, TOTAL_WALLETS], [30, TOTAL_WALLETS / 2], [50, 904_630], [100, 494_950], [500, 86_270], [TOP_XP, 1]];
export function walletsAbove(xp) {
  if (xp <= 1) return TOTAL_WALLETS;
  if (xp >= TOP_XP) return 1;
  for (let i = 1; i < COUNT_ANCHORS.length; i++) {
    const [ax, ac] = COUNT_ANCHORS[i - 1];
    const [bx, bc] = COUNT_ANCHORS[i];
    if (xp <= bx) {
      const t = Math.log(xp / ax) / Math.log(bx / ax);
      return Math.max(1, Math.round(Math.exp(Math.log(ac) + t * (Math.log(bc) - Math.log(ac)))));
    }
  }
  return 1;
}

export function xPerpsBoost(level) {
  if (level >= 25) return "1.20×";
  if (level >= 15) return "1.15×";
  if (level >= 10) return "1.10×";
  return "—";
}

export function bandOf(xp) {
  if (xp >= TOP_XP) return "top";
  if (xp >= 500) return "l10";
  if (xp >= 100) return "l6";
  if (xp >= 50) return "l4";
  return "low";
}

export function rankBandLabel(xp) {
  if (xp >= 500) return "Top ~86K wallets";
  if (xp >= 100) return "Top ~495K wallets";
  if (xp >= 50) return "Top ~905K wallets";
  return "Below 50 XP band";
}

export const isAddress = (a) =>
  /^0x[a-fA-F0-9]{40}$/.test(a) || /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a);

// ---- live lookup (browser-side, cached for this tab) ----
const cache = new Map();

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error("http " + r.status);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function lookupXP(address) {
  const key = address.toLowerCase();
  if (cache.has(key)) return cache.get(key);
  const json = await fetchWithTimeout(
    "https://jumper-xp-calculator.vercel.app/api/xp?address=" + encodeURIComponent(address),
    12000
  );
  const r = json?.results?.[0];
  if (!r || typeof r.points !== "number") throw new Error("unexpected response");
  const res = {
    xp: r.points,
    found: !!r.found && r.points > 0,
    rank: typeof r.position === "number" && r.position > 0 ? r.position : null,
    live: true,
  };
  cache.set(key, res);
  return res;
}

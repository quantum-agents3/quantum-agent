import { TOTAL_WALLETS, walletsAbove } from "../lib/model.js";

// Segment widths roughly follow the share of wallets in each XP range.
const SEGMENTS = [
  { lo: 0, hi: 30, w: 50, c: "rgba(255,255,255,.08)", label: "≤30 · 50%" },
  { lo: 30, hi: 50, w: 17.8, c: "rgba(255,255,255,.13)", label: "30–50" },
  { lo: 50, hi: 100, w: 14.6, c: "rgba(255,181,71,.35)", label: "50–100" },
  { lo: 100, hi: 500, w: 14.5, c: "rgba(143,163,255,.45)", label: "100–500" },
  { lo: 500, hi: 7900, w: 3.1, c: "rgba(167,139,250,.85)", label: "" },
];

function markerLeft(xp) {
  let left = 0;
  for (const s of SEGMENTS) {
    if (xp >= s.hi) { left += s.w; continue; }
    const t = s.lo === 0 ? xp / s.hi : Math.log(Math.max(xp, s.lo) / s.lo) / Math.log(s.hi / s.lo);
    left += s.w * Math.min(1, Math.max(0, t));
    break;
  }
  return Math.min(99.4, left);
}

export default function PositionBar({ xp }) {
  const pct = (walletsAbove(xp) / TOTAL_WALLETS) * 100;
  return (
    <div className="pos">
      <h4>Your position vs all Jumper wallets</h4>
      <p>
        {xp > 0
          ? `≈ top ${pct < 1 ? pct.toFixed(2) : pct.toFixed(1)}% of ~2.81M wallets (approximate, community snapshots).`
          : "No XP yet — bottom band of ~2.81M wallets."}
      </p>
      <div className="pbar">
        {SEGMENTS.map((s) => (
          <div key={s.hi} style={{ width: s.w + "%", background: s.c }}>{s.label}</div>
        ))}
        <span className="pmark" style={{ left: markerLeft(xp) + "%" }} />
      </div>
      <div className="pscale">
        <span>0 XP</span><span>30</span><span>50</span><span>100</span><span>500</span><span>~7,900</span>
      </div>
    </div>
  );
}

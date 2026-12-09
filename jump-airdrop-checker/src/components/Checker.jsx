import { useRef, useState } from "react";
import {
  SCENARIOS, SALE_PRICE, PREMARKET_PRICE, LEVEL10_XP,
  fmt, usd, estimateJump, approxLevel, xPerpsBoost, rankBandLabel, isAddress, lookupXP,
} from "../lib/model.js";
import PositionBar from "./PositionBar.jsx";
import { DISCLAIMER, SAFETY } from "./Disclaimer.jsx";

function Allocation({ xp, scenario }) {
  if (xp >= LEVEL10_XP) {
    const jump = estimateJump(xp, scenario.pool);
    return (
      <div className="alloc">
        <div className="lbl2">
          <span>Estimated allocation · {scenario.name} · {scenario.pct}</span>
          <span className="tag">unofficial · Level 10+ model</span>
        </div>
        <div className="big">{fmt(Math.round(jump))} $JUMP</div>
        <div className="usd">
          <div><span>@ $0.075 sale price</span><b>{usd(jump * SALE_PRICE)}</b></div>
          <div><span>@ $0.1327 pre-market</span><b>{usd(jump * PREMARKET_PRICE)}</b></div>
        </div>
        <p className="fine">{DISCLAIMER}</p>
      </div>
    );
  }
  return (
    <div className="alloc gate">
      <h4>No allocation estimate below 500 XP</h4>
      <p>
        This model only covers Level 10+ wallets (500+ XP). ~82% of wallets sit below 100 XP — the zone
        airdrops typically filter as sybil/inactive — so the model assumes a Level 10 cutoff. That is an
        expectation, not an official Jumper rule.
        {xp > 0 && <> You need <strong className="num">{fmt(LEVEL10_XP - xp)}</strong> more XP to reach the modelled cohort.</>}
      </p>
    </div>
  );
}

function Results({ result, scenario }) {
  const { xp, live, found, rank } = result;
  const level = approxLevel(xp);
  const boost = xPerpsBoost(level);
  const hasRank = live && rank;
  return (
    <div className="results show">
      {live ? (
        <div className="src">
          <b>● Live data</b> ·{" "}
          {found ? "XP & position from Jumper's public Loyalty Pass leaderboard." : "The leaderboard shows no Loyalty Pass XP for this address."}
        </div>
      ) : (
        <div className="src manual-src"><b>● Manual entry</b> · Computed locally from the XP you entered.</div>
      )}
      <div className="stats">
        <div className="stat"><span>Loyalty XP</span><b>{fmt(xp)}</b></div>
        <div className="stat">
          <span>Pass tier / level</span>
          <b>{xp > 0 ? `~Level ${level}` : "—"}</b>
          <small>{xp > 0 ? "approximate, from known anchors" : "no Pass activity"}</small>
        </div>
        <div className="stat">
          <span>Estimated rank</span>
          <b style={!hasRank && xp > 0 ? { fontSize: 16 } : undefined}>
            {hasRank ? `#${fmt(rank)}` : xp > 0 ? rankBandLabel(xp) : "—"}
          </b>
          <small>{hasRank ? "live leaderboard position" : xp > 0 ? "rank band, community snapshot" : ""}</small>
        </div>
        <div className="stat">
          <span>xPerps boost</span>
          <b>{xp > 0 ? boost : "—"}</b>
          <small>{boost === "—" ? "boost starts at Level 10" : "on weekly xPerps share"}</small>
        </div>
      </div>
      <Allocation xp={xp} scenario={scenario} />
      <PositionBar xp={xp} />
    </div>
  );
}

export default function Checker({ result, setResult, scenarioId, setScenarioId }) {
  const [address, setAddress] = useState("");
  const [xpInput, setXpInput] = useState("");
  const [status, setStatus] = useState(null); // {kind, msg}
  const [loading, setLoading] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const xpRef = useRef(null);
  const scenario = SCENARIOS.find((s) => s.id === scenarioId);

  const openManual = () => {
    setManualOpen(true);
    setTimeout(() => xpRef.current?.focus(), 0);
  };

  async function onCheck(e) {
    e.preventDefault();
    const a = address.trim();
    if (!isAddress(a)) {
      setStatus({ kind: "err", msg: "That doesn't look like a wallet address. Paste a full EVM address (0x…, 42 characters) or a Solana address." });
      return;
    }
    setLoading(true);
    setStatus({ kind: "info", msg: "Reading Jumper's public Loyalty Pass leaderboard…" });
    try {
      setResult(await lookupXP(a));
      setStatus(null);
    } catch {
      setStatus({ kind: "err", msg: "Live lookup is unreachable right now (network, ad-blocker or rate-limit). Enter your XP manually below — everything is computed locally." });
      openManual();
    } finally {
      setLoading(false);
    }
  }

  function onManual() {
    const v = parseFloat(xpInput);
    if (!Number.isFinite(v) || v < 0) {
      setStatus({ kind: "err", msg: "Enter your XP as a number (0 or more)." });
      return;
    }
    setStatus(null);
    setResult({ xp: Math.floor(v), live: false, found: v > 0, rank: null });
  }

  return (
    <div className="card checker" id="checker">
      <div className="eyebrow">Wallet checker</div>
      <h2>Check a wallet</h2>

      <label className="lbl" htmlFor="addr">EVM (0x…) or Solana address</label>
      <form className="field" onSubmit={onCheck} autoComplete="off">
        <input
          className="in" id="addr" placeholder="0x… or Solana address" spellCheck={false}
          value={address} onChange={(e) => setAddress(e.target.value)}
        />
        <button className="btn btn-lime" type="submit" disabled={loading} aria-label="Check wallet">
          {loading ? <span className="spin" /> : "Check"}
        </button>
      </form>
      {status && <div className={`status ${status.kind}`} role="status" aria-live="polite">{status.msg}</div>}
      <button className="linkbtn" type="button" onClick={() => (manualOpen ? setManualOpen(false) : openManual())}>
        Live lookup failed? Enter your XP manually →
      </button>

      <div className={`manual ${manualOpen ? "show" : ""}`}>
        <label className="lbl" htmlFor="xpIn">Enter your XP manually</label>
        <div className="field">
          <input
            ref={xpRef} className="in num" id="xpIn" type="number" min="0" step="1" placeholder="e.g. 1250"
            value={xpInput} onChange={(e) => setXpInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onManual(); } }}
          />
          <button className="btn btn-ghost" type="button" onClick={onManual}>Calculate</button>
        </div>
        <div className="hint">
          Open your profile on <a href="https://jumper.exchange/profile" target="_blank" rel="noopener noreferrer">jumper.exchange/profile</a> and
          copy the XP shown there. XP updates in the first week of every month on Jumper.
        </div>
      </div>

      <label className="lbl">Pool scenario</label>
      <div className="seg" role="radiogroup" aria-label="Pool scenario">
        {SCENARIOS.map((s) => (
          <button
            key={s.id} type="button" role="radio" aria-checked={s.id === scenarioId}
            className={s.id === scenarioId ? "on" : ""} onClick={() => setScenarioId(s.id)}
          >
            {s.name}<small>{s.pct} · {s.pool / 1e6}M</small>
          </button>
        ))}
      </div>

      {result && <Results result={result} scenario={scenario} />}

      <p className="fine">{DISCLAIMER}</p>
      <div className="safety">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FFB547" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z" /><path d="M12 8v5M12 16.5v.5" />
        </svg>
        <div>{SAFETY} This page only reads a public address.</div>
      </div>
    </div>
  );
}

export const DISCLAIMER =
  "Unofficial estimate, not a promise. Jumper has not confirmed a Level 10 cutoff, a conversion rate, a snapshot date, or a claim portal.";
export const SAFETY =
  "Never enter a seed phrase or private key into any airdrop checker — that is always a scam.";

export function Fine({ style }) {
  return <p className="fine" style={style}>{DISCLAIMER}</p>;
}

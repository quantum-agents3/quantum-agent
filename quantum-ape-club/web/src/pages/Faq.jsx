import { CHAIN_ID, chain } from '../chain.js'

const QA = [
  ['What is Quantum Ape Club?', '1997 animated pixel apes on Robinhood Chain, an Ethereum Layer 2. Each ape is 32×32 pixels, moves (blinks, bobs, lasers, smoke) and is generated from open code.'],
  ['How much is a mint?', 'Each ape costs $0.10, paid in ETH. Eligible wallets get their first ape free.'],
  ['Who gets the free ape?', 'To keep bots out, the free mint needs a wallet that is at least 30 days old and has sent at least 50 transactions on Ethereum mainnet. The mint page checks this for you when you connect. Paid mints are open to every wallet.'],
  ['How many can I mint?', 'Up to 6 per wallet, free ape included.'],
  ['Which wallet do I need?', `Any EVM wallet that supports custom networks, like MetaMask or Rabby. The site adds ${chain.name} (chain ID ${CHAIN_ID}) for you. You need a little ETH on ${chain.name} for gas.`],
  ['When do I see my ape?', 'All apes show a hidden image until reveal. At reveal the contract fixes a random shuffle on-chain, so nobody can pick a rare ape by timing their mint.'],
  ['What makes them quantum?', 'Every ape carries a Quantum State: Superposition (a ghost copy flickers beside it), Entangled (eyes and a particle pair change colour in sync), Tunneling (slices blink out for an instant) or Collapsed (perfectly still, the rarest). Some also have quantum backgrounds (atom orbits, a ψ wave, a Bloch sphere) or a particle: a qubit orb, an orbiting electron or a passing photon.'],
  ['Can I sell or transfer my ape?', 'Not yet. Trading is paused at launch so the collection can settle first: apes can be minted and staked, but not moved between wallets. The team turns trading on later, and can make that permanent on-chain.'],
  ['How does staking work?', 'Stake moves your ape into the staking vault contract. Only you can unstake it, at any time, and unstaking also claims your $QAPE. While staked, it can\'t be listed or sold.'],
  ['How much $QAPE do I earn?', '23.76M $QAPE (36% of supply) streams to stakers over the reward period, split equally between every staked ape. Your live rate is on the Stake page.'],
  ['Is there a team allocation?', 'No team bucket in $QAPE: 36% staking, 4% liquidity, 60% community rewards. Mint revenue goes to the project wallet.'],
  ['Is this an investment?', 'No. Apes and $QAPE are collectibles and community tokens with no promise of value. Only spend what you are fine losing.'],
]

export default function Faq() {
  return (
    <>
      <header className="page-head">
        <p className="eyebrow">06 · FAQ</p>
        <h2>Questions</h2>
      </header>
      <div className="faq">
        {QA.map(([q, a], i) => (
          <details key={q} open={i === 0}>
            <summary><span className="mono nav-n">{String(i + 1).padStart(2, '0')}</span>{q}</summary>
            <p>{a}</p>
          </details>
        ))}
      </div>
    </>
  )
}

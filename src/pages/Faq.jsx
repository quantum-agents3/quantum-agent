import { useState } from 'react'
import DocPage from '../components/DocPage.jsx'
import { CONTACT_EMAIL } from '../site.js'

const GROUPS = [
  ['Product', [
    ['What is Quantum Agent?', 'A service that runs a swarm of AI agents on one task at the same time. Each agent tries a different approach, they check each other\'s work, and the swarm returns the single answer the evidence supports best, with a trace of how it got there.'],
    ['Does this use a real quantum computer?', 'No. Quantum Agent runs on ordinary cloud hardware. The name comes from the method: many candidate answers held at once, weighted by evidence, and collapsed to one at the end.'],
    ['How is this different from asking one AI model?', 'One model follows one line of reasoning, and if that line is wrong you rarely find out. A swarm explores several lines at once and keeps only the claims that survive cross-checking, so mistakes are more likely to be caught before you see them.'],
    ['Which models can I use?', 'Any major model provider through your own keys, or our hosted defaults. You can mix models within one swarm.'],
    ['Can it act, or only answer?', 'Both. Give agents write tools and they can open pull requests, file tickets or update records, with approval steps you define. We recommend starting read-only.'],
    ['How do I know the answer is right?', 'You can\'t be certain, and neither can we. Every answer comes with its trace: the branches that won, the checks they passed and the confidence when the swarm committed. Review the evidence before acting on anything important. See the Risks page.'],
  ]],
  ['Pricing and billing', [
    ['Is running many agents expensive?', 'Each extra branch costs one more agent run, but weak branches are pruned early, so most tasks finish well before every agent completes. The calculator on the home page estimates cost before you run anything.'],
    ['Can I cap what I spend?', 'Yes. Set a monthly limit per API key or per team. A run that would pass the limit is refused before it starts.'],
    ['Is there a free plan?', 'Yes. The Explorer plan includes 4 agents per task and 100 runs a month at no cost.'],
    ['When will I be charged?', 'Nothing is charged during early access. Paid plans will be billed monthly, and we will email you before any charge starts.'],
  ]],
  ['Security and data', [
    ['Is my data used to train models?', 'No. Prompts, tool results and answers are never used to train models, ours or anyone else\'s.'],
    ['Where does my data go?', 'On Enterprise plans everything runs in your own cloud account and region. On other plans, data is processed by us and the model providers you choose, and kept only as long as your trace retention setting.'],
    ['What do you do with my waitlist email?', 'We use it only to contact you about Quantum Agent, never sell it, and delete it when you ask. The Privacy page has the details.'],
  ]],
  ['Quantum Card', [
    ['What is the Quantum Card?', 'A planned card that lets each agent in a swarm spend within limits you set, with larger purchases needing a quorum of agents to agree. It is not available yet.'],
    ['Can I use the Quantum Card today?', 'No. It has not been issued, holds no money and cannot make payments. The card on this site is a design preview. Joining the waitlist only means we will email you when there is news.'],
    ['Will the Quantum Card be a bank account or crypto wallet?', 'Details are not final. Any card we launch will be issued with a licensed partner and come with its own terms, which you will see before signing up.'],
  ]],
  ['Account and access', [
    ['How do I get access?', 'Join the early access list on the home page. We are onboarding teams in small groups and will email you when your spot opens.'],
    ['Why do you ask for a wallet address?', 'So we can recognise early supporters later if we announce anything for them. We accept an EVM address (Ethereum, Base, Arbitrum and other EVM chains) or a Solana address, and only need the public address. We will never ask for your seed phrase or private key, or ask you to send anything or approve a transaction. Joining does not promise any token, airdrop or reward.'],
    ['What is "Verify your wallet"?', 'An optional check that the wallet you entered is really yours. Your wallet shows a short text message that names your wallet and invite code, and you sign it. Signing a message is free: it is not a transaction, costs no gas and gives no one access to your funds. Verifying earns 10 XP and $1 in Quantum Credit, once, and a ✓ on the leaderboard. If you later change to a different wallet, the check and its reward reset until you verify the new one. Only sign it on this site, and never sign anything that asks to approve, transfer or spend tokens.'],
    ['How do invites work?', 'After you finish the early access tasks you get your own invite link and a pass to share. Everyone who joins through your link counts as your invite, and people with more real invites may get access sooner. Fake or automated signups are removed.'],
    ['How does XP work?', 'You earn 10 XP for each of the four early access tasks, 100 XP for each friend who joins with your invite link and finishes the tasks, 20 XP for checking in once a day (it resets at midnight UTC), and 10 XP for verifying your wallet. The leaderboard on the home page ranks everyone by XP. XP has no cash value and is not a token.'],
    ['What is Quantum Credit?', 'Promotional credit you can spend on Quantum Agent usage once paid plans launch. You earn $1 for each of the four early access tasks, $5 for each friend who joins with your link and finishes the tasks, $1 for verifying your wallet, and $10 every time you check in 7 days in a row. It has no cash value, cannot be withdrawn or transferred, and expires 12 months after paid plans launch. See the Terms for the full rules.'],
    ['Why can I not check in on another device?', 'Check-ins use a key saved in the browser where you joined. On a new device, fill in the early access tasks again with the same email: your XP and invites stay the same, and check-ins work there too.'],
    ['Why did my invite not count yet?', 'When confirmation emails are on, an invite counts once the person you invited finishes the tasks and clicks the confirm link in their welcome email. Until then it shows as waiting on your pass. Ask your friend to check their inbox and spam folder.'],
    ['How do I delete my data?', `Email ${CONTACT_EMAIL} from the address you signed up with and we will delete it within 30 days.`],
  ]],
]

export default function Faq() {
  const [q, setQ] = useState('')
  const term = q.trim().toLowerCase()
  const groups = GROUPS.map(([g, items]) => [g, items.filter(([a, b]) => !term || `${a} ${b}`.toLowerCase().includes(term))]).filter(([, items]) => items.length)
  const count = groups.reduce((n, [, items]) => n + items.length, 0)
  return (
    <DocPage
      page="faq"
      tag="// faq"
      title={<>Questions, <span className="grad">answered.</span></>}
      lead="The short version of how Quantum Agent works, what it costs, and what happens to your data."
    >
      <div className="fsearch">
        <label htmlFor="fq" className="flabel">Search questions</label>
        <input id="fq" type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search questions…" autoComplete="off" />
        <span className="fcount" aria-live="polite">{term ? `${count} result${count === 1 ? '' : 's'}` : ''}</span>
      </div>
      {groups.map(([g, items]) => (
        <section key={g} className="fgroup">
          <h2>{g}</h2>
          {items.map(([a, b]) => (
            <details key={a} open={!!term}>
              <summary>{a}<span className="pm" aria-hidden="true">+</span></summary>
              <p>{b}</p>
            </details>
          ))}
        </section>
      ))}
      {!count && <p className="fnone">No questions match “{q}”. Try another word, or email <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.</p>}
    </DocPage>
  )
}

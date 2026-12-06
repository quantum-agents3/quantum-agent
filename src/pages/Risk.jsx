import DocPage from '../components/DocPage.jsx'
import { POLICY_DATE } from '../site.js'

const SECTIONS = [
  ['wrong', 'Answers can be wrong', <>
    <p>Quantum Agent uses AI models, and AI models make mistakes. Cross-checking between agents catches many errors, but not all of them. Several agents can agree on the same wrong answer, especially when they share the same bad source or the same blind spot.</p>
    <p>A confidence score is the swarm's own estimate, not a guarantee. Treat every answer as a well-researched draft: read the trace and check the evidence before you rely on it for anything that matters.</p>
  </>],
  ['advice', 'Not professional advice', <>
    <p>Nothing Quantum Agent produces is legal, medical, financial, tax or investment advice. Do not use it as the only basis for decisions in those areas. Ask a qualified professional.</p>
  </>],
  ['actions', 'Agents that take actions', <>
    <p>If you give agents tools that change things, such as writing to a database, opening pull requests, sending messages or spending money, a wrong answer can become a wrong action. Some actions cannot be undone.</p>
    <ul>
      <li>Start with read-only tools.</li>
      <li>Require human approval for any action you could not easily reverse.</li>
      <li>Give each tool the narrowest access it needs, and use separate credentials you can revoke.</li>
    </ul>
    <p>You are responsible for the tools you connect and the actions you allow.</p>
  </>],
  ['cost', 'Cost', <>
    <p>A swarm runs many agents, so a single task can cost more than one model call. Hard tasks can run several rounds before the swarm commits. Set spend limits and <code>max_rounds</code> before running large or automated workloads; the <a href="./docs#limits">docs</a> explain how.</p>
  </>],
  ['data', 'Your data and other providers', <>
    <p>To answer a task, agents send parts of your prompt and tool results to the model providers you choose. Those providers have their own terms and data practices. Do not send secrets, passwords or personal data you are not allowed to share. On Enterprise plans you can keep processing inside your own cloud account.</p>
  </>],
  ['preview', 'Early access software', <>
    <p>Quantum Agent is in early access. Features, limits, prices and the API may change, and the service may be unavailable at times. Do not build anything critical on it without a fallback until it is generally available.</p>
  </>],
  ['card', 'Quantum Card', <>
    <p>The Quantum Card is a concept and is <b>not available</b>. It has not been issued, it is not a bank account, it holds no money, and it cannot make or receive payments. The card shown on this site is a design preview.</p>
    <p>Joining the card waitlist does not open an account, reserve a card or create any financial relationship. If a card launches, it will be issued with a licensed partner, under its own terms and eligibility rules, and may not be available in your country. Never send money or card details to anyone claiming to offer a Quantum Card.</p>
    <p>Letting software spend money carries extra risk: a mistaken or manipulated agent could make purchases you did not intend. Any future card would need spend limits and approvals you control.</p>
  </>],
  ['quantum', 'No quantum computer', <>
    <p>The name describes the method, not the hardware. Quantum Agent runs on ordinary cloud computers and does not use quantum computing.</p>
  </>],
  ['security', 'Security', <>
    <p>No online service is perfectly secure. Keep API keys on your server, rotate them if you suspect a leak, and report security issues to us so we can fix them quickly.</p>
  </>],
]

export default function Risk() {
  return (
    <DocPage
      page="risk"
      tag="// risk disclosure"
      title={<>Know the <span className="grad">limits.</span></>}
      lead={`Last updated ${POLICY_DATE}. What can go wrong when you use Quantum Agent, and how to reduce the risk.`}
      summary={<><b>In short:</b> answers can be wrong even when agents agree, agents with write access can make mistakes you cannot undo, costs can grow with hard tasks, and the Quantum Card does not exist yet. Check the evidence, start read-only, and set limits.</>}
      sections={SECTIONS}
    />
  )
}

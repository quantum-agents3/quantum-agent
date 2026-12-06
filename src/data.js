export const NAV = [
  ['how', 'How it works'],
  ['lab', 'Lab'],
  ['demo', 'Demo'],
  ['chat', 'Chat'],
  ['api', 'API'],
  ['pricing', 'Pricing'],
  ['card', 'Card'],
  ['leaderboard', 'Ranks'],
]

export const PRESETS = [
  {
    t: 'Find why checkout latency doubled last night',
    a: ['Diff deploys in the window', 'Trace slow DB queries', 'Check cache hit rate', 'Compare region traffic', 'Inspect payment API', 'Scan error logs'],
    w: 1,
    ans: 'Cache hit rate fell from 94% to 61% after the 22:40 deploy changed the session key format. Rolling back the key change restores latency.',
  },
  {
    t: 'Summarise 40 customer interviews',
    a: ['Cluster by pain point', 'Tag by customer segment', 'Extract direct quotes', 'Rank by frequency', 'Map to roadmap items', 'Sentiment pass'],
    w: 0,
    ans: 'Three themes cover most interviews: onboarding is slow, exports are missing, and pricing is unclear for small teams. Quotes are grouped under each.',
  },
  {
    t: 'Pick a database for a new analytics service',
    a: ['Benchmark columnar stores', 'Model 3-year cost', 'Check team skills', 'Review ops burden', 'Prototype key queries', 'Survey managed options'],
    w: 4,
    ans: 'A managed columnar warehouse wins: the prototype ran your five key queries fastest, and ops burden is lowest for a two-person team.',
  },
  {
    t: 'Plan a 5-day trip to Kyoto in April',
    a: ['Route by neighbourhood', 'Optimise for blossoms', 'Budget-first plan', 'Food-led itinerary', 'Temple circuit', 'Day trips to Nara'],
    w: 1,
    ans: "Stay near Gion, see the Philosopher's Path early on day one, keep day three for Nara, and book the busiest temples on weekdays.",
  },
]

export const CUSTOM = {
  a: ['Decompose into subgoals', 'Search prior work', 'Build a quick prototype', 'Ask clarifying questions', 'Estimate cost and risk', 'Argue the opposite'],
  w: 2,
  ans: 'Best plan: build a quick prototype of the riskiest part first, then expand. (Simulated answer for a custom task.)',
}

export const PHASES = ['Superposition', 'Interference', 'Interference', 'Interference', 'Interference', 'Measurement']

export const FEATURES = [
  ['Parallel agents', 'M12 14h20M12 22h20M12 30h20', 'Run from 4 to 64 branches per task, each with its own strategy, model and temperature.'],
  ['Cross-verification', 'M13 23l6 6 12-14', "Agents check each other's claims, rerun tool calls and flag contradictions before anything is shown."],
  ['Tool access', 'M16 28l12-12M14 18a5 5 0 017-6l-3 3 2 2 3-3a5 5 0 01-6 7', 'Connect SQL, logs, search, code execution and your own APIs once; every agent can use them.'],
  ['Confidence control', 'M12 30a10 10 0 0120 0M22 30l6-8', 'Set the threshold that triggers measurement. Higher means more rounds and more certainty.'],
  ['Full trace', 'M14 12v20M14 16h10M14 24h14M14 32h8', 'See every branch, its score over time and the evidence that decided the winner.'],
  ['Private by default', 'M16 20h12a2 2 0 012 2v8a2 2 0 01-2 2H16a2 2 0 01-2-2v-8a2 2 0 012-2zM17 20v-4a5 5 0 0110 0v4', 'Run in your cloud account. Prompts and data stay in your region and are never used for training.'],
]

export const USES = [
  ['Incident response', 'Agents chase several root-cause theories at once and agree on the one the evidence supports.'],
  ['Research synthesis', 'Read hundreds of sources from different angles and keep only the claims that hold up.'],
  ['Engineering decisions', 'Prototype competing designs side by side and compare them on the same benchmarks.'],
  ['Data analysis', "Try several models of the same data and report where they agree and where they don't."],
]

export const TIERS = [
  { name: 'Explorer', amt: '$0', per: '/month', items: ['4 agents per task', '100 runs a month', 'Community support'], cta: 'Start free' },
  { name: 'Team', amt: '$49', per: '/seat/month', items: ['16 agents per task', 'Unlimited runs', 'Full traces and replay', 'Shared tool library'], cta: 'Start a trial', hot: true },
  { name: 'Enterprise', amt: 'Custom', per: '', items: ['Up to 64 agents per task', 'Deploy in your cloud', 'SSO and audit logs', 'Dedicated support'], cta: 'Talk to us' },
]

export const FAQS = [
  ['Does this use a real quantum computer?', 'No. Quantum Agent runs on ordinary cloud hardware. The name comes from the method: many candidate solutions held at once, weighted by evidence, and collapsed to one at the end.'],
  ['Is running many agents expensive?', 'Each extra branch costs one more agent run, but weak branches are pruned early, so most tasks finish well before every agent completes.'],
  ['Which models can I use?', 'Any major model provider through your own keys, or our hosted defaults. You can mix models within one swarm.'],
  ['How do I know the answer is right?', 'Every answer comes with its trace: the branches that won, the checks they passed and the confidence when the system measured.'],
  ['Can it act, or only answer?', 'Both. Give agents write tools and they can open pull requests, file tickets or update records, with approval steps you define.'],
]

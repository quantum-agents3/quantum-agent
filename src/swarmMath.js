// Illustrative model shared by the calculator and the chat tool.
// pFound: chance at least one of n independent agents finds the right answer.
// overall: that it is found and the verification round picks it.
export function swarmEstimate({ agents = 8, p = 0.25, verify = 0.9, rounds = 4, tokens = 6000, price = 3 }) {
  const n = Math.max(1, Math.round(agents))
  const pFound = 1 - (1 - p) ** n
  const overall = pFound * verify
  // weak branches get pruned after round 1, so later rounds run on about 40% of agents
  const agentRounds = n + Math.max(0, rounds - 1) * Math.ceil(n * 0.4)
  const totalTokens = agentRounds * tokens
  const cost = (totalTokens / 1e6) * price
  return { n, pFound, overall, single: p * verify, agentRounds, totalTokens, cost }
}

import { useEffect, useRef, useState } from 'react'
import Split from './Split.jsx'
import { swarmEstimate } from '../swarmMath.js'

const SECTIONS = ['how', 'lab', 'demo', 'chat', 'calculator', 'api', 'features', 'pricing', 'faq', 'join']
const STRATS = ['Decompose', 'Search prior art', 'Prototype', 'Devil\'s advocate']
const SUGGEST = [
  'How is this different from a single LLM call?',
  'Estimate cost for 16 agents over 5 rounds',
  'Plan a zero-downtime Postgres migration',
  'Take me to the API docs',
]

const INSTRUCTIONS = `You are the assistant on the Quantum Agent website. Quantum Agent is a concept product: a platform that runs a swarm of reasoning agents in parallel on ordinary cloud hardware (not a quantum computer), lets them cross-verify each other, and commits to one answer once confidence passes a threshold, with a full trace. Plans on the site: Explorer free (4 agents, 100 runs/month), Team $49/seat/month (16 agents, unlimited runs), Enterprise custom (up to 64 agents, deploy in your cloud). These are sample prices for a concept site; say so if asked about buying. The API and SDK shown on the site are illustrative.

How to answer:
- If the user gives a real task or question, solve it well. Briefly frame your answer the swarm way: 2 to 4 short bullet "branches" (different approaches you considered, one line each), then a line starting with "Answer:" and the committed answer. Keep it under about 220 words unless they ask for more.
- For questions about the product, answer directly and honestly in under 120 words. Never invent customers, benchmarks or testimonials.
- Use the estimate_swarm tool for any cost or accuracy question, and the open_section tool when the user wants to see a part of the page (sections: ${SECTIONS.join(', ')}).
- Plain text with simple markdown only: **bold**, \`code\`, and "- " bullets. No headings, no tables.`

const OFFLINE = [
  [/differ|single|one llm|why/i, '- **Branch 1:** one model, one chain of thought, one shot at the answer.\n- **Branch 2:** many agents with different strategies, checked against each other.\n\nAnswer: a single call commits to its first line of reasoning. Quantum Agent spreads a task across parallel agents, lets them verify each other, and only commits when confidence passes your threshold, so one bad assumption does not sink the result.'],
  [/cost|price|estimate|agents/i, null],
  [/api|sdk|docs|endpoint/i, 'Opening the API explorer for you. You can edit the JSON body, send a sandbox request and copy the same call as cURL, Python, TypeScript or Go.'],
]

function md(text) {
  const esc = text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
  return esc
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .split(/\n{2,}/)
    .map(block => {
      const lines = block.split('\n')
      if (lines.every(l => /^\s*[-•]\s/.test(l))) return `<ul>${lines.map(l => `<li>${l.replace(/^\s*[-•]\s/, '')}</li>`).join('')}</ul>`
      return `<p>${lines.join('<br>')}</p>`
    })
    .join('')
}

function go(id) {
  const el = document.getElementById(id)
  if (!el) return false
  el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return true
}

export default function AgentChat() {
  const [msgs, setMsgs] = useState([{ role: 'assistant', text: 'I\'m the Quantum Agent assistant. Give me a task and I\'ll show the branches I weighed before committing, or ask anything about the platform.' }])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [mode, setMode] = useState(() => (window.claude?.use ? 'connecting' : 'offline'))
  const sample = useRef(null)
  const abort = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    let live = true
    const connect = () => window.claude.use('sample')
      .then(s => { if (!live) return; sample.current = s; setMode(s ? 'live' : 'offline') })
      .catch(() => live && setMode('offline'))
    // window.claude can arrive a moment after load inside Claude; check again once before staying offline
    const id = window.claude?.use ? (connect(), 0) : setTimeout(() => { if (window.claude?.use) { setMode('connecting'); connect() } }, 1500)
    return () => { live = false; clearTimeout(id); abort.current?.abort() }
  }, [])

  useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight }, [msgs])

  const patchLast = patch => setMsgs(m => { const c = [...m]; c[c.length - 1] = { ...c[c.length - 1], ...patch }; return c })

  async function streamOffline(q) {
    let text
    const hit = OFFLINE.find(([re]) => re.test(q))
    if (hit && hit[1] === null) {
      const n = +(q.match(/(\d+)\s*agents?/i)?.[1] || 16), r = +(q.match(/(\d+)\s*rounds?/i)?.[1] || 4)
      const e = swarmEstimate({ agents: n, rounds: r })
      text = `- **Branch 1:** ${n} agents, ${r} rounds, about ${e.agentRounds} agent-runs after pruning.\n- **Branch 2:** at about 6k tokens per run and $3 per million tokens.\n\nAnswer: roughly **$${e.cost.toFixed(2)}** per task and about ${(e.overall * 100).toFixed(0)}% chance of a verified correct answer in the illustrative model, versus ${(e.single * 100).toFixed(0)}% for one agent. Tune the numbers in the calculator.`
      go('calculator')
    } else if (hit) {
      text = hit[1]
      if (/api|sdk|docs|endpoint/i.test(q)) go('api')
    } else {
      text = `- **Branch 1:** break the task into steps and check each one.\n- **Branch 2:** look for a known pattern that already solves it.\n- **Branch 3:** argue against the first plan to find weak spots.\n\nAnswer: live answers need this page to be opened inside Claude, where it can reach the model. In offline mode I can explain the platform, estimate costs, or take you to a section.`
    }
    for (let i = 0; i <= text.length; i += 6) {
      patchLast({ text: text.slice(0, i), phase: 'answer' })
      await new Promise(r => setTimeout(r, 14))
    }
    patchLast({ text, phase: 'done' })
  }

  async function send(q = input) {
    q = q.trim()
    if (!q || busy) return
    setInput('')
    setBusy(true)
    const history = [...msgs.slice(1), { role: 'user', text: q }].slice(-10)
    setMsgs(m => [...m, { role: 'user', text: q }, { role: 'assistant', text: '', phase: 'branching', tools: [] }])
    try {
      if (mode !== 'live' || !sample.current) { await new Promise(r => setTimeout(r, 900)); await streamOffline(q); return }
      abort.current = new AbortController()
      const input = history.map((m, i) => ({ role: m.role, content: i === 0 ? `${INSTRUCTIONS}\n\n---\n\n${m.text}` : m.text }))
      if (input[0].role !== 'user') input.shift()
      const tools = [
        {
          name: 'estimate_swarm',
          description: 'Estimate cost and accuracy of a Quantum Agent swarm run with the site\'s illustrative model.',
          inputSchema: { type: 'object', properties: { agents: { type: 'number' }, rounds: { type: 'number' }, p: { type: 'number', description: 'chance one agent is right, 0-1' }, tokens: { type: 'number', description: 'tokens per agent run' }, price: { type: 'number', description: 'USD per million tokens' } } },
          execute: args => {
            const e = swarmEstimate(args || {})
            setMsgs(m => { const c = [...m]; const l = c[c.length - 1]; c[c.length - 1] = { ...l, tools: [...(l.tools || []), `estimate_swarm(${e.n} agents)`] }; return c })
            return { agents: e.n, agent_runs: e.agentRounds, total_tokens: e.totalTokens, cost_usd: +e.cost.toFixed(2), p_verified_correct: +e.overall.toFixed(3), p_single_agent: +e.single.toFixed(3) }
          },
        },
        {
          name: 'open_section',
          description: `Scroll the website to a section. One of: ${SECTIONS.join(', ')}.`,
          inputSchema: { type: 'object', properties: { section: { type: 'string', enum: SECTIONS } }, required: ['section'] },
          execute: ({ section }) => {
            setMsgs(m => { const c = [...m]; const l = c[c.length - 1]; c[c.length - 1] = { ...l, tools: [...(l.tools || []), `open_section(${section})`] }; return c })
            return { ok: go(section) }
          },
        },
      ]
      const res = await sample.current(input, {
        cache: false,
        signal: abort.current.signal,
        tools,
        onText: ({ text }) => patchLast({ text, phase: 'answer' }),
      })
      patchLast({ text: res.text, phase: 'done' })
    } catch (err) {
      if (err?.code === 'not_granted') { setMode('offline'); await streamOffline(q) }
      else if (err?.name === 'AbortError') patchLast({ phase: 'done' })
      else patchLast({ text: err?.code === 'rate_limited' ? 'The model is busy right now. Try again in a moment.' : 'Something went wrong reaching the model. Try again.', phase: 'done', error: true })
    } finally {
      setBusy(false)
    }
  }

  function stop() { abort.current?.abort() }

  return (
    <section className="band pt0" id="chat">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// agent chat</span><h2><Split text="Ask the swarm anything" /></h2></div>
          <p>Give it a real task. It weighs a few branches out loud, then commits. It can also estimate swarm costs and walk you around this page.</p>
        </div>
        <div className="chat glass" data-r>
          <div className="chathead">
            <div className="orbdot" aria-hidden="true"><i /><i /><i /></div>
            <div><b>Quantum Agent</b><span>{mode === 'live' ? 'Live · answers by Claude' : mode === 'connecting' ? 'Connecting…' : 'Offline demo · scripted answers'}</span></div>
            <span className={`status ${mode}`}>{mode === 'live' ? '● online' : mode === 'connecting' ? '● …' : '● offline'}</span>
          </div>
          <div className="msgs" ref={listRef} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={i} className={`msg ${m.role}${m.error ? ' err' : ''}`}>
                {m.role === 'assistant' && m.phase === 'branching' && !m.text && (
                  <div className="branches" aria-label="Exploring branches">
                    {STRATS.map((s, k) => <div key={s} className="br" style={{ '--k': k }}><span>{s}</span><i /></div>)}
                  </div>
                )}
                {m.tools?.length > 0 && <div className="toolcalls">{m.tools.map((t, k) => <code key={k}>⚙ {t}</code>)}</div>}
                {m.text && <div className="bubble" dangerouslySetInnerHTML={{ __html: md(m.text) }} />}
                {m.role === 'assistant' && m.phase === 'answer' && <span className="caret" />}
              </div>
            ))}
          </div>
          {msgs.length < 3 && (
            <div className="sugg">
              {SUGGEST.map(s => <button key={s} type="button" className="chip" onClick={() => send(s)} disabled={busy}>{s}</button>)}
            </div>
          )}
          <form className="composer" onSubmit={e => { e.preventDefault(); send() }}>
            <label htmlFor="ask" className="flabel">Message</label>
            <textarea id="ask" rows={1} value={input} placeholder="Describe a task for the swarm…" onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} />
            {busy && mode === 'live'
              ? <button type="button" className="btn sm" onClick={stop}>Stop</button>
              : <button type="submit" className="btn glow sm" disabled={busy || !input.trim()}>Send <span className="arr">→</span></button>}
          </form>
          <p className="note chatnote">The branch view is an illustration of the swarm method. {mode === 'live' ? 'Answers come from Claude and can be wrong.' : 'Open this page in Claude for live answers.'}</p>
        </div>
      </div>
    </section>
  )
}

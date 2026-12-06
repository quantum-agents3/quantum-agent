import { useEffect, useRef, useState } from 'react'
import Split from './Split.jsx'

const ENDPOINTS = [
  {
    id: 'create', method: 'POST', path: '/v1/swarms', title: 'Create and run a swarm',
    body: { task: 'Why did checkout latency double last night?', agents: 8, measure_at: 0.9, tools: ['sql', 'logs', 'web'], stream: true },
  },
  { id: 'get', method: 'GET', path: '/v1/swarms/sw_7Qx2k9', title: 'Get a swarm\'s status', body: null },
  { id: 'trace', method: 'GET', path: '/v1/swarms/sw_7Qx2k9/trace', title: 'Read the full trace', body: null },
  {
    id: 'tool', method: 'POST', path: '/v1/tools', title: 'Register a tool',
    body: { name: 'sql', description: 'Read-only queries on the analytics warehouse', input_schema: { type: 'object', properties: { query: { type: 'string' } }, required: ['query'] } },
  },
]
const LANGS = ['cURL', 'Python', 'TypeScript', 'Go']
const INSTALL = { cURL: 'export QA_API_KEY=qa_live_…', Python: 'pip install quantum-agent', TypeScript: 'npm install @quantum-agent/sdk', Go: 'go get github.com/quantum-agent/go' }
const BASE = 'https://api.quantumagent.example'

function hl(json) {
  const esc = json.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))
  return esc.replace(/("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?/g, (m, str, colon, kw) =>
    str ? (colon ? `<span class="jk">${str}</span>${colon}` : `<span class="js">${str}</span>`) : kw ? `<span class="jb">${m}</span>` : `<span class="jn">${m}</span>`)
}

function code(lang, ep, body) {
  const json = body ? JSON.stringify(body, null, 2) : ''
  if (lang === 'cURL') return `curl -X ${ep.method} ${BASE}${ep.path} \\\n  -H "Authorization: Bearer $QA_API_KEY"${body ? ` \\\n  -H "Content-Type: application/json" \\\n  -d '${json.replace(/'/g, "'\\''")}'` : ''}`
  const args = body ? Object.entries(body).map(([k, v]) => `    ${k}=${JSON.stringify(v).replace(/true/g, 'True').replace(/false/g, 'False').replace(/null/g, 'None')},`).join('\n') : ''
  if (lang === 'Python') {
    const call = { create: `client.swarms.run(\n${args}\n)`, get: 'client.swarms.get("sw_7Qx2k9")', trace: 'client.swarms.trace("sw_7Qx2k9")', tool: `client.tools.create(\n${args}\n)` }[ep.id]
    return `from quantum_agent import Client\n\nclient = Client()  # reads QA_API_KEY\nresult = ${call}\nprint(result)`
  }
  if (lang === 'TypeScript') {
    const call = { create: `qa.swarms.run(${json})`, get: 'qa.swarms.get("sw_7Qx2k9")', trace: 'qa.swarms.trace("sw_7Qx2k9")', tool: `qa.tools.create(${json})` }[ep.id]
    return `import { QuantumAgent } from "@quantum-agent/sdk";\n\nconst qa = new QuantumAgent(); // reads QA_API_KEY\nconst result = await ${call.replace(/\n/g, '\n')};\nconsole.log(result);`
  }
  const call = { create: 'client.Swarms.Run(ctx, req)', get: 'client.Swarms.Get(ctx, "sw_7Qx2k9")', trace: 'client.Swarms.Trace(ctx, "sw_7Qx2k9")', tool: 'client.Tools.Create(ctx, req)' }[ep.id]
  return `client := qa.NewClient() // reads QA_API_KEY\n${body ? `req := qa.Request(\`${json}\`)\n` : ''}res, err := ${call}\nif err != nil {\n    log.Fatal(err)\n}\nfmt.Println(res)`
}

function mock(ep, body) {
  const n = Math.max(1, Math.min(64, +body?.agents || 8)), conf = +body?.measure_at || 0.9
  if (ep.id === 'create') {
    const events = [['swarm.created', { id: 'sw_7Qx2k9', agents: n }]]
    for (let i = 1; i <= Math.min(n, 4); i++) events.push(['branch.spawned', { branch: `b${i}`, strategy: ['decompose', 'trace queries', 'diff deploys', 'check cache'][i - 1] }])
    events.push(['round.scored', { round: 1, leader: 'b4', weight: 0.41 }], ['round.scored', { round: 2, leader: 'b4', weight: 0.73 }], ['swarm.measured', { branch: 'b4', confidence: Math.max(conf, 0.92) }])
    return { status: 201, events, json: { id: 'sw_7Qx2k9', status: 'measured', task: body?.task ?? '', agents: n, confidence: Math.max(conf, 0.92), answer: 'Cache hit rate fell from 94% to 61% after the 22:40 deploy changed the session key format.', usage: { agent_runs: n + Math.ceil(n * 0.4) * 2, tokens: (n + Math.ceil(n * 0.4) * 2) * 6000 } } }
  }
  if (ep.id === 'get') return { status: 200, json: { id: 'sw_7Qx2k9', status: 'measured', agents: 8, rounds: 3, confidence: 0.92, created_at: '2026-12-06T10:02:11Z' } }
  if (ep.id === 'trace') return { status: 200, json: { id: 'sw_7Qx2k9', branches: [{ id: 'b1', strategy: 'decompose', final_weight: 0.03 }, { id: 'b2', strategy: 'trace queries', final_weight: 0.05 }, { id: 'b4', strategy: 'check cache', final_weight: 0.92, evidence: ['cache_hit_rate 0.94→0.61', 'deploy 22:40 changed key format'] }] } }
  return { status: 201, json: { id: 'tool_sql', name: body?.name ?? 'tool', created: true } }
}

export default function ApiExplorer() {
  const [ep, setEp] = useState(ENDPOINTS[0])
  const [text, setText] = useState(JSON.stringify(ENDPOINTS[0].body, null, 2))
  const [lang, setLang] = useState('Python')
  const [res, setRes] = useState(null)
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState('')
  const timers = useRef([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  let body = null, err = ''
  if (ep.body) { try { body = JSON.parse(text) } catch (x) { err = x.message } }

  function pick(e) {
    timers.current.forEach(clearTimeout)
    setEp(e); setText(e.body ? JSON.stringify(e.body, null, 2) : ''); setRes(null); setEvents([]); setLoading(false)
  }
  function send() {
    if (err) return
    timers.current.forEach(clearTimeout); timers.current = []
    const m = mock(ep, body), t0 = performance.now()
    setRes(null); setEvents([]); setLoading(true)
    const evs = m.events || []
    evs.forEach((ev, i) => timers.current.push(setTimeout(() => setEvents(x => [...x, ev]), 250 + i * 260)))
    timers.current.push(setTimeout(() => { setLoading(false); setRes({ ...m, ms: Math.round(performance.now() - t0) }) }, 300 + evs.length * 260))
  }
  async function copy(what, s) {
    try { await navigator.clipboard.writeText(s); setCopied(what) } catch { setCopied('fail') }
    setTimeout(() => setCopied(''), 1500)
  }
  const snippet = code(lang, ep, body || ep.body)

  return (
    <section className="band pt0" id="api">
      <div className="wrap">
        <div className="head" data-r>
          <div><span className="tag">// api &amp; sdk</span><h2><Split text="An API that streams every branch" /></h2></div>
          <p>REST endpoints, server-sent events for live traces, and typed SDKs. Edit a request, send it to the sandbox, then copy the same call in your language. <a className="more" href="./docs">Read the docs →</a></p>
        </div>
        <div className="api glass" data-r>
          <aside className="eps" role="tablist" aria-label="Endpoints">
            {ENDPOINTS.map(e => (
              <button key={e.id} role="tab" aria-selected={ep.id === e.id} type="button" className={`ep${ep.id === e.id ? ' on' : ''}`} onClick={() => pick(e)}>
                <span className={`mth ${e.method.toLowerCase()}`}>{e.method}</span>
                <span className="epx"><b>{e.title}</b><code>{e.path}</code></span>
              </button>
            ))}
            <div className="authbox"><span>Base URL</span><code>{BASE}</code><span>Auth</span><code>Bearer $QA_API_KEY</code></div>
          </aside>
          <div className="reqres">
            <div className="pane">
              <div className="panehead"><span className={`mth ${ep.method.toLowerCase()}`}>{ep.method}</span><code className="url">{ep.path}</code>
                <button type="button" className="btn glow sm" onClick={send} disabled={!!err || loading}>{loading ? 'Sending…' : 'Send'} <span className="arr">→</span></button></div>
              {ep.body
                ? <><label htmlFor="reqbody" className="flabel">Request body</label><textarea id="reqbody" className="editor" spellCheck="false" value={text} onChange={e => setText(e.target.value)} rows={9} />
                  {err && <p className="jerr">Invalid JSON: {err}</p>}</>
                : <p className="nobody">No request body. Press Send.</p>}
            </div>
            <div className="pane">
              <div className="panehead"><span className="k">Response</span>
                {res && <><span className={`code2 s${String(res.status)[0]}`}>{res.status} {res.status === 201 ? 'Created' : 'OK'}</span><span className="ms">{res.ms} ms</span></>}
                {res && <button type="button" className="copy" onClick={() => copy('res', JSON.stringify(res.json, null, 2))}>{copied === 'res' ? 'copied' : 'copy'}</button>}</div>
              {events.length > 0 && <div className="sse">{events.map(([n, d], i) => <div key={i}><span className="en">event: {n}</span> <span className="ed">{JSON.stringify(d)}</span></div>)}</div>}
              {res ? <pre className="json" dangerouslySetInnerHTML={{ __html: hl(JSON.stringify(res.json, null, 2)) }} />
                : !events.length && <p className="nobody">{loading ? 'Waiting for the sandbox…' : 'Responses appear here.'}</p>}
            </div>
          </div>
        </div>
        <div className="sdk glass" data-r>
          <div className="tabs" role="tablist" aria-label="Language">
            {LANGS.map(l => <button key={l} role="tab" aria-selected={lang === l} type="button" className={`tab${lang === l ? ' on' : ''}`} onClick={() => setLang(l)}>{l}</button>)}
            <button type="button" className="copy" onClick={() => copy('code', snippet)}>{copied === 'code' ? 'copied' : 'copy code'}</button>
          </div>
          <div className="install"><code>$ {INSTALL[lang]}</code><button type="button" className="copy" onClick={() => copy('inst', INSTALL[lang])}>{copied === 'inst' ? 'copied' : 'copy'}</button></div>
          <pre className="snip">{snippet}</pre>
        </div>
        <p className="note">Concept API: endpoints, packages and sandbox responses are illustrative and run in your browser. No request leaves the page.</p>
      </div>
    </section>
  )
}

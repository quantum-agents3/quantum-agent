import DocPage from '../components/DocPage.jsx'

const Code = ({ children, lang }) => (
  <div className="pcode">
    {lang && <span className="plang">{lang}</span>}
    <button type="button" className="copy" onClick={e => {
      navigator.clipboard?.writeText(children).then(() => { e.target.textContent = 'copied'; setTimeout(() => { e.target.textContent = 'copy' }, 1200) }).catch(() => {})
    }}>copy</button>
    <pre><code>{children}</code></pre>
  </div>
)

const SECTIONS = [
  ['quickstart', 'Quickstart', <>
    <p>Install the SDK, set your API key, and run your first swarm. A swarm takes one task, runs several agents on it in parallel, and returns the answer the evidence supports best.</p>
    <Code lang="shell">{'pip install quantum-agent\nexport QA_API_KEY=qa_live_...'}</Code>
    <Code lang="python">{`from quantum_agent import Client

client = Client()  # reads QA_API_KEY

result = client.swarms.run(
    task="Why did checkout latency double last night?",
    agents=8,
    measure_at=0.9,
    tools=["sql", "logs"],
)

print(result.answer)
print(result.confidence)`}</Code>
    <p>Prefer TypeScript? <code>npm install @quantum-agent/sdk</code>, then <code>{'await new QuantumAgent().swarms.run({ task, agents: 8 })'}</code>. A Go client is available with <code>go get github.com/quantum-agent/go</code>.</p>
  </>],
  ['auth', 'Authentication', <>
    <p>Every request needs an API key in the <code>Authorization</code> header. Keys start with <code>qa_live_</code> for production and <code>qa_test_</code> for test mode, which returns realistic answers without running real agents or using tools.</p>
    <Code lang="shell">{'curl https://api.quantumagent.example/v1/swarms/sw_7Qx2k9 \\\n  -H "Authorization: Bearer $QA_API_KEY"'}</Code>
    <p>Keep keys on your server. Never put them in browser code, mobile apps or a public repository. If a key leaks, revoke it in the dashboard; revocation takes effect within a minute.</p>
  </>],
  ['concepts', 'How a swarm works', <>
    <p>Each run moves through three phases. The names come from quantum mechanics, but everything runs on ordinary cloud hardware.</p>
    <ol>
      <li><b>Superposition.</b> The swarm starts <code>agents</code> branches. Each branch gets a different strategy, and can use a different model or temperature.</li>
      <li><b>Interference.</b> In each round, branches check each other's claims and rerun tool calls. Claims that hold up raise a branch's weight; contradictions lower it. Weak branches are pruned early to save cost.</li>
      <li><b>Measurement.</b> When one branch's weight passes <code>measure_at</code>, the swarm commits to its answer and returns it with the evidence that decided it.</li>
    </ol>
    <p>Every run keeps a full <a href="#trace">trace</a>, so you can see why the winning branch won.</p>
  </>],
  ['params', 'Run parameters', <>
    <div className="ptable" role="table" aria-label="Run parameters">
      <div role="row" className="th"><span role="columnheader">Parameter</span><span role="columnheader">Type</span><span role="columnheader">Description</span></div>
      <div role="row"><code>task</code><span>string, required</span><span>What you want answered or done, in plain language.</span></div>
      <div role="row"><code>agents</code><span>integer, 4–64</span><span>How many branches to start. Default 8. Your plan sets the maximum.</span></div>
      <div role="row"><code>measure_at</code><span>number, 0.5–0.99</span><span>Confidence a branch must reach before the swarm commits. Higher means more rounds, more cost and more certainty. Default 0.9.</span></div>
      <div role="row"><code>tools</code><span>string[]</span><span>Names of registered <a href="#tools">tools</a> the agents may call.</span></div>
      <div role="row"><code>max_rounds</code><span>integer, 1–20</span><span>Stop after this many rounds even if no branch reaches <code>measure_at</code>. Default 8. The best branch so far is returned with <code>status: "inconclusive"</code>.</span></div>
      <div role="row"><code>stream</code><span>boolean</span><span>Send progress as <a href="#streaming">server-sent events</a> instead of one final response.</span></div>
    </div>
  </>],
  ['streaming', 'Streaming events', <>
    <p>With <code>stream: true</code> the response is a stream of events. Each has a type and a JSON payload:</p>
    <Code lang="text">{`event: swarm.created    {"id":"sw_7Qx2k9","agents":8}
event: branch.spawned   {"branch":"b1","strategy":"decompose"}
event: round.scored     {"round":1,"leader":"b4","weight":0.41}
event: round.scored     {"round":2,"leader":"b4","weight":0.73}
event: swarm.measured   {"branch":"b4","confidence":0.92}`}</Code>
    <p>The stream always ends with <code>swarm.measured</code>, <code>swarm.inconclusive</code> or <code>swarm.failed</code>.</p>
  </>],
  ['tools', 'Tools', <>
    <p>Tools let agents read your systems: SQL, logs, search, code execution or your own HTTP APIs. Register a tool once and any swarm can use it by name.</p>
    <Code lang="python">{`client.tools.create(
    name="sql",
    description="Read-only queries on the analytics warehouse",
    input_schema={
        "type": "object",
        "properties": {"query": {"type": "string"}},
        "required": ["query"],
    },
)`}</Code>
    <p>Start with read-only tools. Tools that change things (open pull requests, update records, send email) can require an approval step before each call; see <a href="./risk">Risks</a>.</p>
  </>],
  ['trace', 'Reading a trace', <>
    <p><code>GET /v1/swarms/:id/trace</code> returns every branch with its strategy, its weight after each round, the tool calls it made, and the evidence behind the final answer. The interactive trace viewer on the home page shows the same data as a timeline.</p>
  </>],
  ['endpoints', 'API reference', <>
    <div className="ptable ep" role="table" aria-label="Endpoints">
      <div role="row" className="th"><span role="columnheader">Method</span><span role="columnheader">Path</span><span role="columnheader">What it does</span></div>
      <div role="row"><span className="mth post">POST</span><code>/v1/swarms</code><span>Create and run a swarm.</span></div>
      <div role="row"><span className="mth get">GET</span><code>/v1/swarms/:id</code><span>Get a swarm's status and answer.</span></div>
      <div role="row"><span className="mth get">GET</span><code>/v1/swarms/:id/trace</code><span>Read the full trace.</span></div>
      <div role="row"><span className="mth post">POST</span><code>/v1/swarms/:id/cancel</code><span>Stop a running swarm. You pay only for rounds already run.</span></div>
      <div role="row"><span className="mth post">POST</span><code>/v1/tools</code><span>Register a tool.</span></div>
      <div role="row"><span className="mth get">GET</span><code>/v1/tools</code><span>List registered tools.</span></div>
    </div>
    <p>Try the first four live, with fake data, in the <a href="./#api">API explorer</a> on the home page.</p>
  </>],
  ['errors', 'Errors', <>
    <div className="ptable" role="table" aria-label="Error codes">
      <div role="row" className="th"><span role="columnheader">Status</span><span role="columnheader">Code</span><span role="columnheader">Meaning</span></div>
      <div role="row"><code>400</code><span>invalid_request</span><span>A parameter is missing or out of range. The message names it.</span></div>
      <div role="row"><code>401</code><span>unauthorized</span><span>The API key is missing, wrong or revoked.</span></div>
      <div role="row"><code>402</code><span>budget_exceeded</span><span>The run would pass the spend limit set on your key or team.</span></div>
      <div role="row"><code>429</code><span>rate_limited</span><span>Too many runs at once. Retry after the number of seconds in <code>Retry-After</code>.</span></div>
      <div role="row"><code>5xx</code><span>server_error</span><span>Something failed on our side. Retrying with the same <code>Idempotency-Key</code> header is safe.</span></div>
    </div>
  </>],
  ['limits', 'Limits and cost control', <>
    <p>Each extra agent costs one more agent run, but weak branches are pruned early, so most tasks finish well before every branch completes. To stay in control:</p>
    <ul>
      <li>set a monthly spend limit per API key or team in the dashboard;</li>
      <li>use <code>max_rounds</code> to cap how long a hard task can run;</li>
      <li>use the cost calculator on the home page to estimate a task before you run it.</li>
    </ul>
  </>],
]

export default function Docs() {
  return (
    <DocPage
      page="docs"
      tag="// documentation"
      title={<>Build with the <span className="grad">swarm.</span></>}
      lead="Everything you need to run your first swarm, connect your tools and read the results."
      notice={<><b>Preview.</b> Quantum Agent is in early access. These docs describe the planned API, so names and limits may change before launch. <a href="./#join">Join early access</a> to get a key.</>}
      sections={SECTIONS}
    />
  )
}

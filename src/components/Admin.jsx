import { useCallback, useEffect, useMemo, useState } from 'react'
import Logo from './Logo.jsx'
import ThemeButton from './ThemeButton.jsx'
import { usd } from '../xp.js'

// Private admin page (/admin). Not linked from the site. Uses the EXPORT_PASSWORD.
const KEY = 'qa-admin'
const auth = pw => ({ authorization: `Basic ${btoa(`admin:${pw}`)}` })
const short = w => (w ? `${w.slice(0, 6)}…${w.slice(-4)}` : '')
const fetchAdmin = password => fetch('/api/admin', { headers: auth(password), cache: 'no-store' })
  .then(async res => [res, await res.json().catch(() => ({}))])
  .catch(() => [null, {}])
const day = iso => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }) : '')

export default function Admin() {
  const [pw, setPw] = useState(() => sessionStorage.getItem(KEY) || '')
  const [data, setData] = useState(null)
  const [state, setState] = useState({ busy: false, err: '' })

  // Applies a /api/admin response.
  const apply = useCallback((password, res, d) => {
    if (res && res.ok && d.ok) {
      sessionStorage.setItem(KEY, password)
      setPw(password)
      setData(d)
      setState({ busy: false, err: '' })
      return
    }
    if (res?.status === 401) { sessionStorage.removeItem(KEY); setData(null) }
    setState({ busy: false, err: res ? d.error || 'Could not load.' : 'Network error.' })
  }, [])

  const load = useCallback((password = pw) => {
    if (!password) return Promise.resolve()
    setState(v => ({ ...v, busy: true, err: '' }))
    return fetchAdmin(password).then(([res, d]) => apply(password, res, d))
  }, [pw, apply])

  useEffect(() => {
    const saved = sessionStorage.getItem(KEY)
    if (saved) fetchAdmin(saved).then(([res, d]) => apply(saved, res, d))
  }, [apply])

  const signOut = () => { sessionStorage.removeItem(KEY); setPw(''); setData(null) }

  return (
    <>
      <nav className="scrolled pnav anav">
        <a className="logo" href="./" aria-label="Quantum Agent home"><Logo size={26} /><span>Quantum Agent</span></a>
        <span className="atag">Admin</span>
        <div className="aright">
          <ThemeButton />
          {data && <button type="button" className="btn sm" onClick={signOut}>Sign out</button>}
        </div>
      </nav>
      <main className="band admin">
        <div className="wrap">
          {data ? <Dashboard data={data} pw={pw} reload={() => load()} busy={state.busy} err={state.err} />
            : <Login onSubmit={p => load(p)} busy={state.busy} err={state.err} />}
        </div>
      </main>
    </>
  )
}

function Login({ onSubmit, busy, err }) {
  const [v, setV] = useState('')
  return (
    <form className="alogin glass" onSubmit={e => { e.preventDefault(); onSubmit(v) }}>
      <span className="tag">// admin</span>
      <h1>Early access admin</h1>
      <p className="soft">Enter the export password (EXPORT_PASSWORD in Vercel).</p>
      <label htmlFor="apw" className="flabel">Password</label>
      <input id="apw" type="password" autoComplete="current-password" value={v} onChange={e => setV(e.target.value)} placeholder="Password" required />
      <button className="btn glow" type="submit" disabled={busy || !v}>{busy ? 'Checking…' : 'Open dashboard'}</button>
      <p className="ok bad" aria-live="polite">{err}</p>
    </form>
  )
}

const FILTERS = [
  ['all', 'All'],
  ['live', 'Active'],
  ['unconfirmed', 'Not confirmed'],
  ['inviters', 'Inviters'],
  ['wallet', 'Wallet verified'],
  ['fake', 'Marked fake'],
]

function Dashboard({ data, pw, reload, busy, err }) {
  const { summary: s, members } = data
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [acting, setActing] = useState('')
  const [msg, setMsg] = useState('')

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase()
    return members.filter(m => {
      if (filter === 'live' && m.fake) return false
      if (filter === 'fake' && !m.fake) return false
      if (filter === 'unconfirmed' && (m.confirmed || m.fake)) return false
      if (filter === 'inviters' && !(m.invites || m.pending)) return false
      if (filter === 'wallet' && !m.walletVerified) return false
      if (!t) return true
      return [m.x, m.email, m.wallet, m.ref, m.referredBy?.x].some(v => v && String(v).toLowerCase().includes(t))
    })
  }, [members, q, filter])

  const act = async (m, action) => {
    if (action === 'fake' && !confirm(`Mark @${m.x} as fake? They leave the leaderboard and their inviter loses this invite.`)) return
    setActing(m.ref)
    setMsg('')
    try {
      const res = await fetch('/api/admin', { method: 'POST', headers: { ...auth(pw), 'content-type': 'application/json' }, body: JSON.stringify({ ref: m.ref, action }) })
      const d = await res.json().catch(() => ({}))
      setMsg(res.ok && d.ok ? `@${m.x} ${action === 'fake' ? 'marked as fake' : 'restored'}.` : d.error || 'Could not save.')
      await reload()
    } finally {
      setActing('')
    }
  }

  const csv = async () => {
    const res = await fetch('/api/signups-export', { headers: auth(pw) })
    if (!res.ok) { setMsg('CSV download failed.'); return }
    const blob = await res.blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = (res.headers.get('content-disposition') || '').match(/filename="([^"]+)"/)?.[1] || 'signups.csv'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }

  const cards = [
    ['Members', s.members.toLocaleString(), s.fake ? `${s.fake} marked fake` : 'on the leaderboard'],
    ['Email confirmed', s.verifyOn ? `${s.confirmed}` : 'off', s.verifyOn ? `of ${s.members}` : 'set RESEND_API_KEY'],
    ['Invites counted', s.invites.toLocaleString(), s.pendingInvites ? `${s.pendingInvites} waiting` : 'none waiting'],
    ['Credit issued', usd(s.credit), 'provisional, not cash'],
    ['Check-ins today', s.checkinsToday.toLocaleString(), 'UTC day'],
    ['Wallets verified', (s.walletsVerified || 0).toLocaleString(), `of ${s.members} · ${s.xp.toLocaleString()} XP total`],
  ]

  return (
    <>
      <header className="ahead">
        <div>
          <span className="tag">// admin</span>
          <h1>Early access</h1>
        </div>
        <div className="aacts">
          <button type="button" className="btn sm" onClick={reload} disabled={busy}>{busy ? 'Refreshing…' : '↻ Refresh'}</button>
          <button type="button" className="btn sm glow" onClick={csv}>Download CSV</button>
        </div>
      </header>

      <div className="acards">
        {cards.map(([k, v, n]) => (
          <div key={k} className="acard glass"><span className="k">{k}</span><b>{v}</b><small>{n}</small></div>
        ))}
      </div>

      <div className="atools">
        <input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Search X username, email, wallet or code…" aria-label="Search members" />
        <div className="achips" role="group" aria-label="Filter">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" className={`chip${filter === id ? ' on' : ''}`} onClick={() => setFilter(id)}>{label}</button>
          ))}
        </div>
      </div>
      <p className={`ok${err ? ' bad' : ''}`} aria-live="polite">{err || msg}</p>

      <div className="atable glass">
        <table>
          <thead>
            <tr>
              <th>Member</th><th>Email</th><th>Wallet</th><th>Invited by</th>
              <th className="n">Invites</th><th className="n">XP</th><th className="n">Credit</th><th className="n">Streak</th>
              <th>Joined</th><th>Status</th><th />
            </tr>
          </thead>
          <tbody>
            {rows.map(m => (
              <tr key={m.ref} className={m.fake ? 'fake' : ''}>
                <td><a href={`https://x.com/${m.x}`} target="_blank" rel="noopener noreferrer nofollow">@{m.x}</a><small>{m.ref.toUpperCase()}</small></td>
                <td className="mono">{m.email || '—'}</td>
                <td className="mono" title={m.wallet || ''}>{short(m.wallet)}{m.walletVerified && <span className="wv" title="Signed with this wallet">✓</span>}{m.wallet && !m.wallet.startsWith('0x') && <small>Solana</small>}</td>
                <td>{m.referredBy ? <>@{m.referredBy.x || m.referredBy.ref}<small>{m.referredBy.counted ? 'counted' : 'waiting'}</small></> : '—'}</td>
                <td className="n">{m.invites}{m.pending > 0 && <small>+{m.pending}</small>}</td>
                <td className="n">{m.xp.toLocaleString()}</td>
                <td className="n cr">{usd(m.credit)}</td>
                <td className="n">{m.streak}<small>{m.checkins} total</small></td>
                <td>{day(m.at)}</td>
                <td>
                  {m.fake ? <span className="pill bad">{m.flag === 'auto' ? 'Duplicate' : 'Fake'}</span>
                    : m.confirmed ? <span className="pill good">Confirmed</span>
                      : <span className="pill">{s.verifyOn ? 'Unconfirmed' : 'Active'}</span>}
                </td>
                <td>
                  <button type="button" className="btn sm" disabled={acting === m.ref} onClick={() => act(m, m.fake ? 'restore' : 'fake')}>
                    {acting === m.ref ? '…' : m.fake ? 'Restore' : 'Mark fake'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="aempty">{members.length ? 'No members match.' : 'No early access members yet.'}</p>}
      </div>
      <p className="afine">Marking a member as fake hides them from the leaderboard and takes back the invite they gave their inviter. Duplicates (same X username or wallet as someone else) are flagged automatically. The email column fills in for older members the first time this page loads.</p>
    </>
  )
}


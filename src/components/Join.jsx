import { useEffect, useRef, useState } from 'react'
import { signup } from '../signup.js'
import { X_HANDLE } from '../site.js'
import {
  EMAIL_OK, WALLET_OK, X_OK, chainOf, normWallet, cleanX, readReferrer, loadPass, savePass, clearPass,
  refLink, shareTexts, postUrl, drawPass,
} from '../referral.js'
import { CREDIT, POINTS, STREAK_DAYS, checkIn, fetchBoard, untilReset, usd, xpChanged } from '../xp.js'
import { hasWallet, readWalletParam, short, verifyWallet, walletAppLinks } from '../wallet.js'
import './join.css'

// Result of the "Confirm my email" link (?verified=...), read once and removed from the URL.
function readVerified() {
  try {
    const u = new URL(location.href)
    const v = u.searchParams.get('verified')
    if (!v) return null
    u.searchParams.delete('verified')
    history.replaceState(null, '', u.pathname + u.search + u.hash)
    return {
      ok: ['Email confirmed. Your spot is locked in, and if a friend invited you, their invite now counts.', false],
      already: ['Your email was already confirmed.', false],
      invalid: ['That confirmation link is not valid. Open the latest email we sent you, or fill in the tasks again.', true],
      error: ['We could not confirm your email just now. Please open the link again in a minute.', true],
    }[v] || null
  } catch { return null }
}

const FOLLOW_URL = X_HANDLE ? `https://x.com/intent/follow?screen_name=${encodeURIComponent(X_HANDLE)}` : 'https://x.com'

export default function Join() {
  const [pass, setPass] = useState(loadPass)
  const [verified] = useState(readVerified)
  const [walletRef] = useState(readWalletParam)
  return (
    <section className="band pt0" id="join">
      <div className="wrap">
        <div className="final glass" data-r>
          <div className="glowball" aria-hidden="true" />
          <span className="tag">// early access</span>
          {verified && <p className={`jnotice${verified[1] ? ' bad' : ''}`} role="status">{verified[0]}</p>}
          {walletRef && (!pass || pass.ref !== walletRef) ? (
            <>
              <h2>Verify your <span className="grad">wallet</span>.</h2>
              <p className="soft mt16">Sign a free message to prove the wallet you joined with is yours, and earn {POINTS.wallet} XP and {usd(CREDIT.wallet)} in Quantum Credit.</p>
              <WalletCheck refCode={walletRef} standalone />
            </>
          ) : pass ? (
            <PassPanel pass={pass} onEdit={() => { clearPass(); setPass(null) }} />
          ) : (
            <>
              <h2>Stop betting on a <span className="grad">single</span> chain of thought.</h2>
              <p className="soft mt16">Finish four quick tasks to join early access. Each task earns {POINTS.task} XP and {usd(CREDIT.task)} in Quantum Credit, and you'll get your own invite link and a pass to share.</p>
              <Tasks onDone={p => { savePass(p); setPass(p) }} />
            </>
          )}
        </div>
      </div>
    </section>
  )
}

function Tasks({ onDone }) {
  const [f, setF] = useState({ email: '', wallet: '', x: '' })
  const [followed, setFollowed] = useState(false)
  const [state, setState] = useState({ busy: false, msg: '', err: false })
  const [referrer] = useState(readReferrer)
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }))

  const done = [EMAIL_OK(f.email), WALLET_OK(f.wallet), followed, X_OK(f.x)]
  const count = done.filter(Boolean).length

  const submit = async e => {
    e.preventDefault()
    const missing = [
      [done[0], 'Enter a valid email address (task 1).'],
      [done[1], 'Enter a valid wallet address: EVM (0x followed by 40 characters) or Solana (task 2).'],
      [done[2], 'Follow us on X first (task 3).'],
      [done[3], 'Enter your X username (task 4).'],
    ].find(([ok]) => !ok)
    if (missing) { setState({ busy: false, msg: missing[1], err: true }); return }
    setState({ busy: true, msg: '', err: false })
    const r = await signup(e.currentTarget, 'early-access', { wallet: normWallet(f.wallet), x: cleanX(f.x), followed: true, ref: referrer })
    if (r.ok && r.ref) { onDone({ ref: r.ref, key: r.key, x: r.x || cleanX(f.x), wallet: normWallet(f.wallet), emailed: r.emailed }); xpChanged() }
    else if (r.ok) setState({ busy: false, msg: "You're on the list.", err: false })
    else setState({ busy: false, msg: r.error, err: true })
  }

  return (
    <form className="jform" onSubmit={submit} noValidate>
      {referrer && <p className="jref">Invited with code <b>{referrer.toUpperCase()}</b></p>}
      <div className="jprog" aria-hidden="true"><i style={{ width: `${count * 25}%` }} /></div>
      <p className="jcount">{count} of 4 tasks done</p>

      <Task n={1} done={done[0]} label="Your email" htmlFor="email">
        <input id="email" name="email" type="email" required maxLength={254} autoComplete="email" placeholder="name@company.com" value={f.email} onChange={set('email')} />
      </Task>

      <Task n={2} done={done[1]} label="Wallet address (EVM or Solana)" htmlFor="wallet">
        <input id="wallet" name="wallet" type="text" className="mono" required maxLength={44} autoComplete="off" spellCheck={false} autoCapitalize="off" placeholder="0x… or Solana address" value={f.wallet} onChange={set('wallet')} />
        <p className="jhint">
          {chainOf(f.wallet) === 'evm' ? <><span className="jchain">EVM</span> Ethereum, Base, Arbitrum and other EVM chains. </>
            : chainOf(f.wallet) === 'solana' ? <><span className="jchain sol">Solana</span> Phantom, Solflare and other Solana wallets. </>
              : 'An EVM address (Ethereum, Base, Arbitrum…) or a Solana address. '}
          Public address only. We will never ask for your seed phrase or to approve a transaction.
        </p>
      </Task>

      <Task n={3} done={done[2]} label={X_HANDLE ? `Follow @${X_HANDLE} on X` : 'Follow Quantum Agent on X'}>
        <a className={`btn sm jfollow${followed ? ' on' : ''}`} href={FOLLOW_URL} target="_blank" rel="noopener noreferrer" onClick={() => setFollowed(true)}>
          <XIcon /> {followed ? 'Opened · follow there' : 'Follow on X'}
        </a>
      </Task>

      <Task n={4} done={done[3]} label="Your X username" htmlFor="xuser">
        <div className="jat">
          <span aria-hidden="true">@</span>
          <input id="xuser" name="x" type="text" required maxLength={40} autoComplete="off" spellCheck={false} autoCapitalize="off" placeholder="username" value={f.x} onChange={set('x')} />
        </div>
      </Task>

      <input className="hp" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
      <button className="btn glow jsubmit" type="submit" disabled={state.busy}>
        {state.busy ? 'Sending…' : <>Get my invite link <span className="arr">→</span></>}
      </button>
      <p className={`ok${state.err ? ' bad' : ''}`} aria-live="polite">{state.msg}</p>
      <p className="fnote">We use these details only for Quantum Agent early access. <a href="./privacy">Privacy policy</a> · <a href="./terms#waitlist">Terms</a></p>
    </form>
  )
}

function Task({ n, done, label, htmlFor, children }) {
  const Label = htmlFor ? 'label' : 'span'
  return (
    <div className={`jtask${done ? ' done' : ''}`}>
      <span className="jnum" aria-hidden="true">{done ? '✓' : n}</span>
      <div className="jbody">
        <Label className="jlabel" {...(htmlFor ? { htmlFor } : {})}>{label}{done && <span className="sr"> (done)</span>}<span className="jxp">+{POINTS.task} XP · {usd(CREDIT.task)}</span></Label>
        {children}
      </div>
    </div>
  )
}

function PassPanel({ pass, onEdit }) {
  const canvas = useRef(null)
  const texts = shareTexts(pass.ref)
  const [pick, setPick] = useState(0)
  const [text, setText] = useState(texts[0])
  const [copied, setCopied] = useState('')
  const [file, setFile] = useState(null)
  const link = refLink(pass.ref)

  useEffect(() => {
    let live = true
    drawPass(canvas.current, pass).then(() => {
      canvas.current?.toBlob(b => {
        if (live && b) setFile(new File([b], `quantum-agent-pass-${pass.ref}.png`, { type: 'image/png' }))
      }, 'image/png')
    })
    return () => { live = false }
  }, [pass])

  const copy = async (value, what) => {
    try { await navigator.clipboard.writeText(value); setCopied(what) } catch { setCopied('') }
    setTimeout(() => setCopied(''), 1800)
  }
  const next = () => { const i = (pick + 1) % texts.length; setPick(i); setText(texts[i]) }
  const download = () => {
    if (!file) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = file.name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const tilt = e => {
    if (e.pointerType !== 'mouse') return
    const el = e.currentTarget, b = el.getBoundingClientRect()
    const nx = (e.clientX - b.left) / b.width - .5, ny = (e.clientY - b.top) / b.height - .5
    el.classList.add('live')
    el.style.setProperty('--ry', `${nx * 10}deg`)
    el.style.setProperty('--rx', `${-ny * 8}deg`)
  }
  const untilt = e => {
    const el = e.currentTarget
    el.classList.remove('live')
    el.style.setProperty('--rx', '0deg')
    el.style.setProperty('--ry', '0deg')
  }
  const canShareFile = file && navigator.canShare?.({ files: [file] })
  const shareFile = () => navigator.share({ files: [file], text }).catch(() => {})

  return (
    <div className="jpass">
      <h2>You're in, <span className="grad">@{pass.x}</span>.</h2>
      <p className="soft mt16">Check in every day and share your pass. Each friend who joins with your link and finishes the tasks earns you {POINTS.invite} XP and {usd(CREDIT.invite)} in Quantum Credit.</p>

      <XpPanel pass={pass} onEdit={onEdit} />

      <div className="jcard" onPointerMove={tilt} onPointerLeave={untilt}>
        <div className="jtilt">
          <canvas ref={canvas} width="1200" height="675" role="img" aria-label={`Quantum Agent early access pass for @${pass.x}, invite code ${pass.ref.toUpperCase()}`} />
        </div>
      </div>
      <div className="jrow">
        <button type="button" className="btn sm" onClick={download} disabled={!file}>Download card</button>
        {canShareFile && <button type="button" className="btn sm" onClick={shareFile}>Share card</button>}
      </div>

      <div className="jblock">
        <label className="jlabel" htmlFor="reflink">Your invite link</label>
        <div className="jcopy">
          <input id="reflink" type="text" readOnly value={link} onFocus={e => e.target.select()} />
          <button type="button" className="btn sm" onClick={() => copy(link, 'link')}>{copied === 'link' ? 'Copied ✓' : 'Copy'}</button>
        </div>
      </div>

      <div className="jblock">
        <div className="jlabelrow">
          <label className="jlabel" htmlFor="posttext">Post for X</label>
          <button type="button" className="jlink" onClick={next}>↻ Another version</button>
        </div>
        <textarea id="posttext" rows={6} value={text} onChange={e => setText(e.target.value)} maxLength={500} />
        <div className="jrow">
          <a className="btn glow" href={postUrl(text)} target="_blank" rel="noopener noreferrer"><XIcon /> Post on X</a>
          <button type="button" className="btn sm" onClick={() => copy(text, 'text')}>{copied === 'text' ? 'Copied ✓' : 'Copy text'}</button>
        </div>
        <p className="jhint">X opens with this text ready. To add the card, download it and attach it to your post.</p>
      </div>

      <p className="fnote"><button type="button" className="jlink" onClick={onEdit}>Not you, or need to change your details? Fill in the tasks again</button></p>
    </div>
  )
}

function XpPanel({ pass, onEdit }) {
  const [me, setMe] = useState(null)
  const [total, setTotal] = useState(0)
  const [verifyOn, setVerifyOn] = useState(false)
  const [state, setState] = useState({ busy: false, msg: '', err: false })
  const [, tick] = useState(0)

  useEffect(() => {
    let live = true
    const load = () => fetchBoard(pass.ref, 1).then(d => { if (live && d.ok) { setMe(d.me || null); setTotal(d.total); setVerifyOn(Boolean(d.verifyOn)) } })
    load()
    window.addEventListener('qa-xp', load)
    const t = setInterval(() => tick(n => n + 1), 60000)
    return () => { live = false; window.removeEventListener('qa-xp', load); clearInterval(t) }
  }, [pass.ref])

  const doCheckIn = async () => {
    setState({ busy: true, msg: '', err: false })
    const r = await checkIn(pass)
    if (r.ok) {
      setMe(r.me)
      const msg = r.already ? 'Already checked in today.'
        : r.bonus ? `+${r.gained} XP and +${usd(r.bonus)} Quantum Credit for a ${STREAK_DAYS}-day streak!`
          : `+${r.gained} XP. See you tomorrow!`
      setState({ busy: false, msg, err: false })
      xpChanged()
    } else setState({ busy: false, msg: r.error, err: true })
  }

  const checked = me?.checkedInToday
  return (
    <div className="jxpbox">
      {verifyOn && me && !me.verified && (
        <p className="jverify">
          <b>Confirm your email.</b> {pass.emailed === false ? 'We could not send the email just now. Fill in the tasks again to resend it.' : 'We sent you a link. Open it to lock in your spot.'}
        </p>
      )}
      {verifyOn && me?.pendingInvites > 0 && (
        <p className="jhint jpend">{me.pendingInvites} invite{me.pendingInvites === 1 ? ' is' : 's are'} waiting for your friend{me.pendingInvites === 1 ? '' : 's'} to confirm their email. Each one adds {POINTS.invite} XP and {usd(CREDIT.invite)} once confirmed.</p>
      )}
      <div className="jstats">
        <div className="jstat big"><span className="k">Your XP</span><b className="grad">{me ? me.xp.toLocaleString() : '…'}</b></div>
        <div className="jstat big credit"><span className="k">Quantum Credit</span><b>{me ? usd(me.credit) : '…'}</b><small><a href="./terms#credit">usage credit, not cash</a></small></div>
        <div className="jstat"><span className="k">Rank</span><b>{me?.rank ? `#${me.rank}` : '…'}</b>{total > 0 && <small>of {total}</small>}</div>
        <div className="jstat"><span className="k">Invites</span><b>{me ? me.invites : '…'}</b>{me?.pendingInvites > 0 && <small>+{me.pendingInvites} waiting</small>}</div>
        <div className="jstat"><span className="k">Streak</span><b>{me ? me.streak : '…'}</b>{me && <small>day{me.streak === 1 ? '' : 's'} in a row</small>}</div>
      </div>
      {me && <StreakMeter streak={me.streak} checked={checked} />}
      {pass.key ? (
        <button type="button" className={`btn ${checked ? 'jdone' : 'glow'} jcheck`} onClick={doCheckIn} disabled={state.busy || checked || !me}>
          {state.busy ? 'Checking in…' : checked ? <>Checked in ✓ <span className="soft">· next in {untilReset()}</span></> : <>Daily check-in <span className="jplus">+{POINTS.checkin} XP</span></>}
        </button>
      ) : (
        <p className="jhint">To turn on daily check-ins on this device, <button type="button" className="jlink" onClick={onEdit}>fill in the tasks again</button>. Your XP and invites stay the same.</p>
      )}
      <p className={`ok${state.err ? ' bad' : ''}`} aria-live="polite">{state.msg}</p>
      {me && <WalletCheck refCode={pass.ref} wallet={pass.wallet} verified={me.walletVerified} onVerified={() => setMe(m => ({ ...m, walletVerified: true }))} />}
      <a className="jboard" href="#leaderboard">See the leaderboard →</a>
    </div>
  )
}

// Optional wallet ownership check: sign a free message, no transaction.
function WalletCheck({ refCode, wallet, verified, onVerified, standalone }) {
  const [state, setState] = useState({ busy: false, msg: '', err: false, done: false })
  const [inWallet] = useState(() => hasWallet(wallet))
  const done = verified || state.done

  const run = async () => {
    setState({ busy: true, msg: '', err: false, done: false })
    const r = await verifyWallet(refCode)
    if (r.ok) {
      setState({ busy: false, msg: r.already ? 'This wallet is already verified.' : `Wallet verified: +${POINTS.wallet} XP and +${usd(CREDIT.wallet)} credit.`, err: false, done: true })
      onVerified?.()
      xpChanged()
    } else setState({ busy: false, msg: r.error, err: true, done: false })
  }

  if (done) {
    return standalone
      ? <p className="jwallet ok-line solo"><span className="jwv">✓</span> {state.msg || 'Wallet verified.'} You can close this page.</p>
      : <p className="jwallet ok-line"><span className="jwv">✓</span> {state.msg && !state.msg.startsWith('This') ? state.msg : `Wallet ${short(wallet)} verified`}</p>
  }
  return (
    <div className={`jwallet${standalone ? ' solo' : ''}`}>
      {!standalone && (
        <div>
          <b>Verify your wallet <span className="jplus">+{POINTS.wallet} XP · {usd(CREDIT.wallet)}</span></b>
          <p>Sign a free message to prove {wallet ? short(wallet) : 'your wallet'} is yours. You get {POINTS.wallet} XP, {usd(CREDIT.wallet)} in Quantum Credit and a ✓ on the leaderboard. No transaction, no gas.</p>
        </div>
      )}
      {inWallet ? (
        <button type="button" className="btn sm jwbtn" onClick={run} disabled={state.busy}>{state.busy ? 'Check your wallet…' : 'Verify with wallet'}</button>
      ) : (
        <div className="jwopts">
          <div className="jwlinks">
            {walletAppLinks(refCode, wallet).map(([name, href]) => <a key={name} className="btn sm jwbtn" href={href}>Open in {name}</a>)}
          </div>
          <span>or open this page in your wallet app's browser, or install a browser wallet.</span>
        </div>
      )}
      {!done && <p className={`ok${state.err ? ' bad' : ''}`} aria-live="polite">{state.msg}</p>}
    </div>
  )
}

// Seven dots for the current week of the streak, and how far the next $10 bonus is.
function StreakMeter({ streak, checked }) {
  const inWeek = streak % STREAK_DAYS
  const filled = streak > 0 && inWeek === 0 ? STREAK_DAYS : inWeek
  const left = STREAK_DAYS - filled
  const note = filled === STREAK_DAYS && checked
    ? `${STREAK_DAYS}-day bonus earned. A new week starts tomorrow.`
    : `${left} more day${left === 1 ? '' : 's'} in a row for +${usd(CREDIT.streak)} credit`
  return (
    <div className="jstreak">
      <div className="jdots" role="img" aria-label={`${filled} of ${STREAK_DAYS} days in this streak`}>
        {Array.from({ length: STREAK_DAYS }, (_, i) => (
          <i key={i} className={i < filled ? 'on' : ''}>{i === STREAK_DAYS - 1 ? usd(CREDIT.streak) : i + 1}</i>
        ))}
      </div>
      <p>{note}</p>
    </div>
  )
}

function XIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
    </svg>
  )
}

import { createHmac, timingSafeEqual } from 'node:crypto'

// Welcome emails through Resend (https://resend.com). Turned on by two environment
// variables in Vercel: RESEND_API_KEY and EMAIL_FROM (for example
// "Quantum Agent <hello@yourdomain.com>", on a domain verified in Resend).
// EMAIL_REPLY_TO is optional. Without them, nothing is sent and the site works as before.

export const emailOn = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM)

// Signed token for the confirm link, so nobody can confirm someone else's email.
export function verifyToken(ref) {
  const secret = process.env.XP_SECRET
  if (!secret) return null
  return createHmac('sha256', secret).update(`verify:${ref}`).digest('hex').slice(0, 32)
}
export function verifyTokenOk(ref, token) {
  const want = verifyToken(ref)
  if (!want || typeof token !== 'string' || token.length !== want.length) return false
  return timingSafeEqual(Buffer.from(token), Buffer.from(want))
}

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))

export function welcomeEmail({ x, ref, site, confirmUrl, credit }) {
  const invite = `${site}/?ref=${ref}`
  const code = `${ref.slice(0, 4)}-${ref.slice(4)}`.toUpperCase()
  const subject = confirmUrl ? `Confirm your email, @${x}: your Quantum Agent pass is ready` : `You're in, @${x}: your Quantum Agent pass is ready`
  const text = [
    `You're in, @${x}.`,
    '',
    ...(confirmUrl ? ['Confirm your email to lock in your spot and make your invites count:', confirmUrl, ''] : []),
    `You earned 40 XP and $${credit.task * 4} in Quantum Credit for finishing the early access tasks.`,
    '',
    'Keep earning:',
    `- Invite friends: 100 XP and $${credit.invite} credit each, when they finish the tasks${confirmUrl ? ' and confirm their email' : ''}.`,
    `- Check in every day: 20 XP, plus $${credit.streak} credit for every 7 days in a row.`,
    '',
    `Your invite link: ${invite}`,
    `Your invite code: ${code}`,
    `Your pass and daily check-in: ${site}/#join`,
    '',
    'Quantum Credit is usage credit for Quantum Agent, not cash. Rules: ' + `${site}/terms#credit`,
    '',
    `You got this email because this address joined the Quantum Agent early access list. To be removed, reply to this email. Privacy: ${site}/privacy`,
  ].join('\n')

  const btn = (href, label, primary) => `<a href="${esc(href)}" style="display:inline-block;padding:14px 26px;border-radius:999px;font:600 15px Arial,sans-serif;text-decoration:none;${primary ? 'background:#4df3ff;color:#04050b' : 'border:1px solid #2a3350;color:#e8f1ff'}">${label}</a>`
  const row = (pts, what, note) => `<tr><td style="padding:10px 0;font:700 18px Arial,sans-serif;color:#8a6bff;width:90px;vertical-align:top">${pts}</td><td style="padding:10px 0;font:15px Arial,sans-serif;color:#e8f1ff">${what}<div style="font-size:13px;color:#8d9abb;margin-top:2px">${note}</div></td></tr>`
  const html = `<!doctype html><html><body style="margin:0;background:#04050b;padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0b1022;border:1px solid #1d2540;border-radius:24px">
<tr><td style="height:4px;border-radius:24px 24px 0 0;background:linear-gradient(90deg,#4df3ff,#8a6bff,#ff2e7e);background-color:#8a6bff"></td></tr>
<tr><td style="padding:34px 34px 8px">
  <div style="font:600 13px Arial,sans-serif;letter-spacing:4px;color:#e8f1ff">QUANTUM AGENT</div>
  <div style="font:13px 'Courier New',monospace;color:#4df3ff;margin-top:26px">// early access pass</div>
  <h1 style="margin:10px 0 0;font:700 30px Arial,sans-serif;color:#e8f1ff">You're in, <span style="color:#b9a8ff">@${esc(x)}</span>.</h1>
  <p style="font:16px/1.6 Arial,sans-serif;color:#8d9abb;margin:14px 0 0">You earned <b style="color:#e8f1ff">40 XP</b> and <b style="color:#7dffb0">$${credit.task * 4} in Quantum Credit</b> for finishing the early access tasks.</p>
</td></tr>
${confirmUrl ? `<tr><td style="padding:24px 34px 0">
  <div style="padding:20px;border-radius:16px;background:#0f1730;border:1px solid #23305a">
    <p style="margin:0 0 14px;font:15px/1.5 Arial,sans-serif;color:#e8f1ff">Confirm your email to lock in your spot. Invites only count once the person you invited confirms theirs too.</p>
    ${btn(confirmUrl, 'Confirm my email', true)}
  </div>
</td></tr>` : ''}
<tr><td style="padding:26px 34px 0">
  <div style="font:600 12px 'Courier New',monospace;letter-spacing:2px;color:#5b6785">KEEP EARNING</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:6px">
    ${row('+100 XP', `Invite a friend: <b style="color:#7dffb0">+$${credit.invite}</b> credit each`, 'when they finish the tasks' + (confirmUrl ? ' and confirm their email' : ''))}
    ${row('+20 XP', 'Check in every day', `plus <b style="color:#7dffb0">$${credit.streak}</b> credit for every 7 days in a row`)}
  </table>
</td></tr>
<tr><td style="padding:22px 34px 0">
  <div style="font:600 12px 'Courier New',monospace;letter-spacing:2px;color:#5b6785">YOUR INVITE LINK</div>
  <div style="margin-top:8px;padding:14px 16px;border-radius:12px;background:#060914;border:1px solid #1d2540;font:14px 'Courier New',monospace;color:#4df3ff;word-break:break-all">${esc(invite)}</div>
  <div style="margin-top:8px;font:13px Arial,sans-serif;color:#8d9abb">Invite code <b style="color:#e8f1ff;font-family:'Courier New',monospace">${code}</b></div>
</td></tr>
<tr><td style="padding:24px 34px 32px">${btn(`${site}/#join`, 'Open my pass and check in', !confirmUrl)}</td></tr>
<tr><td style="padding:20px 34px 30px;border-top:1px solid #1d2540;font:12px/1.6 Arial,sans-serif;color:#5b6785">
  Quantum Credit is usage credit for Quantum Agent, not cash. <a href="${esc(site)}/terms#credit" style="color:#8d9abb">Rules</a><br>
  You got this email because this address joined the Quantum Agent early access list. To be removed, reply to this email. <a href="${esc(site)}/privacy" style="color:#8d9abb">Privacy</a>
</td></tr>
</table></td></tr></table></body></html>`
  return { subject, text, html }
}

// Sends the welcome email. Never throws: a failed email must not fail the signup.
export async function sendWelcome(to, data) {
  if (!emailOn()) return { sent: false, reason: 'off' }
  const { subject, text, html } = welcomeEmail(data)
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        subject,
        text,
        html,
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
      }),
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      console.error('welcome email failed', res.status, (await res.text()).slice(0, 300))
      return { sent: false, reason: `http_${res.status}` }
    }
    return { sent: true }
  } catch (e) {
    console.error('welcome email failed', e?.message)
    return { sent: false, reason: 'network' }
  }
}

import { createHash, timingSafeEqual } from 'node:crypto'
import { get, list } from '@vercel/blob'
import { creditOf, readState, xpOf } from './_xp.js'

// Password-protected CSV export of all waitlist signups.
// Open /api/signups-export in a browser; it asks for a password (any username),
// which must match the EXPORT_PASSWORD environment variable set in Vercel.
// Add ?list=early-access or ?list=card to export one list only.

const LISTS = new Set(['early-access', 'card'])
const COLUMNS = ['email', 'list', 'signed_up_at', 'country', 'page', 'wallet', 'x_username', 'followed_x', 'ref_code', 'referred_by', 'referrals', 'xp', 'credit_usd', 'checkins', 'streak', 'streak_bonuses', 'last_checkin', 'duplicate', 'email_confirmed', 'invite_counted']

const text = (status, body, headers = {}) =>
  new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers } })

const digest = s => createHash('sha256').update(String(s)).digest()

function authorized(request, password) {
  const header = request.headers.get('authorization') || ''
  if (!header.startsWith('Basic ')) return false
  let given = ''
  try { given = Buffer.from(header.slice(6), 'base64').toString('utf8') } catch { return false }
  const supplied = given.slice(given.indexOf(':') + 1)
  return timingSafeEqual(digest(supplied), digest(password))
}

// Quote every cell, and stop spreadsheet apps from running a cell as a formula.
function cell(value) {
  let v = value == null ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(v)) v = `'${v}`
  return `"${v.replace(/"/g, '""')}"`
}

async function readRecord(pathname) {
  const res = await get(pathname, { access: 'private', useCache: false })
  if (!res || res.statusCode !== 200) return null
  try { return JSON.parse(await new Response(res.stream).text()) } catch { return null }
}

export async function GET(request) {
  const password = process.env.EXPORT_PASSWORD
  if (!password || password.length < 12) {
    return text(503, 'Export is turned off. Set an EXPORT_PASSWORD environment variable (at least 12 characters) in Vercel, then redeploy.')
  }
  if (!authorized(request, password)) {
    await new Promise(r => setTimeout(r, 800)) // slow down guessing
    return text(401, 'Password required.', { 'www-authenticate': 'Basic realm="Quantum Agent signups", charset="UTF-8"' })
  }

  const only = new URL(request.url).searchParams.get('list')
  if (only && !LISTS.has(only)) return text(400, 'Unknown list. Use early-access or card.')
  const prefix = only ? `signups/${only}/` : 'signups/'

  const paths = []
  let cursor
  do {
    const page = await list({ prefix, cursor, limit: 1000 })
    for (const b of page.blobs) if (b.pathname.endsWith('.json')) paths.push(b.pathname)
    cursor = page.hasMore ? page.cursor : undefined
  } while (cursor)

  const records = []
  for (let i = 0; i < paths.length; i += 10) {
    const batch = await Promise.all(paths.slice(i, i + 10).map(readRecord))
    for (const r of batch) if (r?.email) records.push(r)
  }
  records.sort((a, b) => String(a.at).localeCompare(String(b.at)))

  // How many signups each referral code brought in.
  const counts = {}
  for (const r of records) if (r.referred_by) counts[r.referred_by] = (counts[r.referred_by] || 0) + 1

  let users = {}
  try { users = (await readState()).users } catch (e) { console.error('xp read failed', e?.message) }

  const rows = [COLUMNS.join(',')]
  for (const r of records) {
    rows.push([
      r.email, r.list, r.at, r.country, r.page,
      r.wallet, r.x, r.followed_x ? 'clicked' : '', r.ref, r.referred_by,
      r.ref ? counts[r.ref] || 0 : '',
      ...(users[r.ref] ? [xpOf(users[r.ref]), creditOf(users[r.ref]), users[r.ref].ci, users[r.ref].streak, users[r.ref].sb || 0, users[r.ref].last, users[r.ref].dup ? 'yes' : '', users[r.ref].v ? 'yes' : '', users[r.ref].by ? (users[r.ref].cr ? 'yes' : 'pending') : ''] : ['', '', '', '', '', '', '', '', '']),
    ].map(cell).join(','))
  }

  const day = new Date().toISOString().slice(0, 10)
  const name = `quantum-agent-signups${only ? `-${only}` : ''}-${day}.csv`
  // The BOM makes Excel read the file as UTF-8.
  return new Response('﻿' + rows.join('\r\n') + '\r\n', {
    status: 200,
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': `attachment; filename="${name}"`,
      'cache-control': 'no-store',
      'x-robots-tag': 'noindex',
    },
  })
}

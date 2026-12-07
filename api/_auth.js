import { createHash, timingSafeEqual } from 'node:crypto'

// Admin password check (HTTP Basic, any username) against EXPORT_PASSWORD.
const digest = s => createHash('sha256').update(String(s)).digest()

export const adminPassword = () => {
  const p = process.env.EXPORT_PASSWORD
  return p && p.length >= 12 ? p : null
}

export function authorized(request) {
  const password = adminPassword()
  if (!password) return false
  const header = request.headers.get('authorization') || ''
  if (!header.startsWith('Basic ')) return false
  let given = ''
  try { given = Buffer.from(header.slice(6), 'base64').toString('utf8') } catch { return false }
  const supplied = given.slice(given.indexOf(':') + 1)
  return timingSafeEqual(digest(supplied), digest(password))
}

// Slows down password guessing.
export const slow = () => new Promise(r => setTimeout(r, 800))

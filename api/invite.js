import { readState } from './_xp.js'

// Invite links: /i/<ref> (rewritten here in vercel.json). Social apps read the
// preview tags; people are sent straight on to the join section with the code.
const REF = /^[a-hjkmnp-z2-9]{8}$/
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)

export async function GET(request) {
  const url = new URL(request.url)
  const ref = String(url.searchParams.get('ref') || '').toLowerCase()
  const site = (process.env.SITE_URL || url.origin).replace(/\/$/, '')
  if (!REF.test(ref)) return Response.redirect(`${site}/#join`, 302)

  let x = null
  try {
    const u = (await readState()).users[ref]
    if (u && !u.dup) x = u.x
  } catch (e) {
    console.error('invite lookup failed', e?.message)
  }

  const target = `${site}/?ref=${ref}#join`
  const title = x ? `@${x} invited you to Quantum Agent` : 'You are invited to Quantum Agent'
  const desc = 'Join early access: finish 4 quick tasks for 40 XP and $4 in Quantum Credit, then climb the leaderboard.'
  const image = `${site}/og-invite.jpg`
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="noindex">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Quantum Agent">
<meta property="og:url" content="${esc(`${site}/i/${ref}`)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Quantum Agent early access invite">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="twitter:image" content="${esc(image)}">
<meta http-equiv="refresh" content="0;url=${esc(target)}">
<link rel="canonical" href="${esc(site)}/">
<style>body{background:#04050b;color:#cfd8ee;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0}a{color:#5ef0ff}</style>
</head><body>
<p>Opening Quantum Agent… <a href="${esc(target)}">Continue</a></p>
<script>location.replace(${JSON.stringify(target).replace(/</g, '\\u003c')})</script>
</body></html>`
  return new Response(html, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, s-maxage=600, stale-while-revalidate=86400',
    },
  })
}

// Common throwaway email services. Signups from these are refused, because each
// invite is worth Quantum Credit and throwaway addresses make fake invites easy.
const DOMAINS = new Set(`
10minutemail.com 10minutemail.net 20minutemail.com 33mail.com anonbox.net burnermail.io
discard.email dispostable.com dropmail.me emailondeck.com fakeinbox.com fakemail.net
getairmail.com getnada.com guerrillamail.biz guerrillamail.com guerrillamail.de
guerrillamail.info guerrillamail.net guerrillamail.org guerrillamailblock.com grr.la
harakirimail.com inboxbear.com inboxkitten.com mail.tm mail-temp.com mailcatch.com
maildrop.cc mailinator.com mailinator.net mailinator2.com mailnesia.com mailpoof.com
mintemail.com moakt.com mohmal.com mytemp.email nada.email sharklasers.com spam4.me
spambog.com spamgourmet.com temp-mail.io temp-mail.org tempail.com tempinbox.com
tempmail.dev tempmail.net tempmail.plus tempmailo.com tempr.email throwawaymail.com
trashmail.com trashmail.de trashmail.net yopmail.com yopmail.fr yopmail.net
emailfake.com fakemailgenerator.com tmail.ws tmpmail.org tmpmail.net 1secmail.com
1secmail.net 1secmail.org byom.de mailsac.com mvrht.net vomoto.com zetmail.com
`.split(/\s+/).filter(Boolean))

export function isDisposable(email) {
  const domain = String(email).split('@')[1]?.toLowerCase() || ''
  if (DOMAINS.has(domain)) return true
  // also catch subdomains such as abc.mailinator.com
  const parts = domain.split('.')
  for (let i = 1; i < parts.length - 1; i++) if (DOMAINS.has(parts.slice(i).join('.'))) return true
  return false
}

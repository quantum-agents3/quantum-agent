import Logo from './Logo.jsx'
import ThemeButton from './ThemeButton.jsx'
import { CONTACT_EMAIL, POLICY_DATE } from '../site.js'

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

const SECTIONS = [
  ['what', 'What we collect', <>
    <p>We only collect information when you choose to give it to us. If you join the early access list or the Quantum Card waitlist, we store:</p>
    <ul>
      <li>your email address;</li>
      <li>which list you joined (early access or Quantum Card);</li>
      <li>the date and time you signed up;</li>
      <li>the country your request came from, as reported by our hosting provider (country only, not your city or IP address);</li>
      <li>the page you signed up from.</li>
    </ul>
    <p>We do not ask for your name, phone number or payment details, and we do not store your IP address with your signup.</p>
  </>],
  ['why', 'How we use it', <>
    <p>We use your email address only to contact you about Quantum Agent: to tell you when your early access spot opens, when the Quantum Card launches, and about closely related product news. Every email will tell you how to stop receiving them.</p>
    <p>We do not sell, rent or trade your information, and we do not use it for advertising.</p>
  </>],
  ['where', 'Where it is stored', <>
    <p>Signups are stored as private files in Vercel Blob storage in the United States (Washington, D.C. region). Only people who run Quantum Agent can read them. Vercel hosts this website and processes requests to it under <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel's privacy policy</a>.</p>
  </>],
  ['device', 'What stays on your device', <>
    <p>This site does not use cookies, analytics or tracking pixels. It saves three small settings in your browser's local storage so it can remember them on your next visit:</p>
    <ul>
      <li><code>qa-theme</code>: whether you picked day or night mode;</li>
      <li><code>qa-motion</code>: your animation setting (auto, lite or full);</li>
      <li><code>qa-card-wl</code>: that you already joined the card waitlist on this device.</li>
    </ul>
    <p>These never leave your device. You can remove them at any time by clearing this site's data in your browser.</p>
  </>],
  ['others', 'Other services', <>
    <p>The site's fonts are loaded from Google Fonts, so your browser connects to Google when the page loads. Google receives your IP address as part of that request, under <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's privacy policy</a>.</p>
    <p>The social links in the footer go to other websites. Their own privacy policies apply once you leave this site.</p>
  </>],
  ['keep', 'How long we keep it', <>
    <p>We keep your signup until you ask us to delete it, or until the waitlist it belongs to is no longer needed, whichever comes first.</p>
  </>],
  ['rights', 'Your choices', <>
    <p>You can ask us at any time to see the information we hold about you, correct it, or delete it. Email {mail} from the address you signed up with and we will reply within 30 days.</p>
  </>],
  ['kids', 'Children', <>
    <p>Quantum Agent is a product for businesses and is not meant for children. Please do not sign up if you are under 16.</p>
  </>],
  ['changes', 'Changes to this policy', <>
    <p>If we change how we handle your information, we will update this page and the date at the top. If a change affects how we use an email address you already gave us, we will tell you by email first.</p>
  </>],
  ['contact', 'Contact', <>
    <p>Questions about this policy: {mail}</p>
  </>],
]

export default function Privacy() {
  return (
    <>
      <nav className="scrolled pnav">
        <a className="logo" href="./" aria-label="Quantum Agent home">
          <Logo size={26} />
          <span>Quantum Agent</span>
        </a>
        <ThemeButton />
        <a className="btn sm" href="./">← Back to site</a>
      </nav>
      <main className="band policy">
        <div className="wrap">
          <header className="phead">
            <span className="tag">// privacy policy</span>
            <h1>Your data, <span className="grad">kept small.</span></h1>
            <p className="soft">Last updated {POLICY_DATE}. This page explains what information the Quantum Agent website collects, why, and what you can do about it.</p>
          </header>
          <div className="pbody">
            <aside className="ptoc" aria-label="On this page">
              <span className="k">On this page</span>
              {SECTIONS.map(([id, h]) => <a key={id} href={`#${id}`}>{h}</a>)}
            </aside>
            <article className="pdoc glass">
              <p className="psum"><b>In short:</b> we only store the email you type into a signup form, we use it only to contact you about Quantum Agent, we never sell it, and you can ask us to delete it at any time.</p>
              {SECTIONS.map(([id, h, body]) => (
                <section key={id} id={id}>
                  <h2>{h}</h2>
                  {body}
                </section>
              ))}
            </article>
          </div>
        </div>
      </main>
    </>
  )
}

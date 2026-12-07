import DocPage from '../components/DocPage.jsx'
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
    <p>For early access we also store:</p>
    <ul>
      <li>the public wallet address you give us (an EVM address such as Ethereum or Base, or a Solana address);</li>
      <li>your X username, and that you opened our X follow link (we cannot see whether you actually followed);</li>
      <li>your invite code, and the invite code of whoever referred you, if anyone;</li>
      <li>your XP, your Quantum Credit balance, how many people you invited, and the days you checked in.</li>
    </ul>
    <p>A wallet address is public on the blockchain, and anyone can look up its history. We never ask for a private key or seed phrase, and never ask you to send or approve a transaction. Anyone asking for those is not us.</p>
    <p><b>Wallet check (optional).</b> You can prove a wallet is yours by signing a free text message that names the wallet and your invite code. We check the signature and store only that your wallet is verified, not the signature. Signing a message does not move funds or give access to your wallet.</p>
    <p>We do not ask for your name, phone number or payment details, and we do not store your IP address with your signup. To stop automated mass signups, we count signups per network using a one-way scrambled (hashed) form of the IP address, kept apart from your signup and deleted after about two days.</p>
  </>],
  ['why', 'How we use it', <>
    <p>We use your email address only to contact you about Quantum Agent: to tell you when your early access spot opens, when the Quantum Card launches, and about closely related product news. Every email will tell you how to stop receiving them.</p>
    <p>We use your wallet address, X username and invite codes to run early access: to count how many people each person invited, to decide the order of invites, and to recognise early supporters if we announce anything for them later. Your X username and invite code appear on the pass you choose to share; your wallet appears on it shortened.</p>
    <p><b>Public leaderboard.</b> If you join early access, your X username, XP, Quantum Credit balance, rank, number of invites and whether your wallet is verified appear on the public leaderboard on this site. Your email and wallet never do. To be removed from the leaderboard, email us.</p>
    <p>We do not sell, rent or trade your information, and we do not use it for advertising.</p>
  </>],
  ['where', 'Where it is stored', <>
    <p>Signups are stored as private files in Vercel Blob storage in the United States (Washington, D.C. region). Only people who run Quantum Agent can read them. Vercel hosts this website and processes requests to it under <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel's privacy policy</a>.</p>
  </>],
  ['device', 'What stays on your device', <>
    <p>This site does not use cookies, analytics or tracking pixels. It saves a few small settings in your browser's local storage so it can remember them on your next visit:</p>
    <ul>
      <li><code>qa-theme</code>: whether you picked day or night mode;</li>
      <li><code>qa-motion</code>: your animation setting (auto, lite or full);</li>
      <li><code>qa-card-wl</code>: that you already joined the card waitlist on this device;</li>
      <li><code>qa-ea</code>: your invite code, X username, wallet address and a check-in key after you join early access, so your pass and daily check-in still work when you come back;</li>
      <li><code>qa-ref</code>: the invite code from the link you arrived with, so the right person is credited when you join.</li>
    </ul>
    <p>These never leave your device. You can remove them at any time by clearing this site's data in your browser.</p>
  </>],
  ['others', 'Other services', <>
    <p>The site's fonts are loaded from Google Fonts, so your browser connects to Google when the page loads. Google receives your IP address as part of that request, under <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google's privacy policy</a>.</p>
    <p>When you join early access, we may send you a welcome email with a link to confirm your address. These emails are sent through Resend, which processes your email address on our behalf under <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Resend's privacy policy</a>. We record whether you confirmed your address.</p>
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
    <DocPage
      page="privacy"
      tag="// privacy policy"
      title={<>Your data, <span className="grad">kept small.</span></>}
      lead={`Last updated ${POLICY_DATE}. This page explains what information the Quantum Agent website collects, why, and what you can do about it.`}
      summary={<><b>In short:</b> we only store the email you type into a signup form, we use it only to contact you about Quantum Agent, we never sell it, and you can ask us to delete it at any time.</>}
      sections={SECTIONS}
    />
  )
}

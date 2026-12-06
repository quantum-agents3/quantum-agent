import DocPage from '../components/DocPage.jsx'
import { CONTACT_EMAIL, POLICY_DATE } from '../site.js'

const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>

const SECTIONS = [
  ['scope', 'What these terms cover', <>
    <p>These terms apply to this website and to the early access and Quantum Card waitlists. By using the site or joining a waitlist, you agree to them. When the Quantum Agent service launches, it will come with its own service agreement, which you will see before you start using it.</p>
  </>],
  ['preview', 'A preview, not a service', <>
    <p>This site describes a product in early access. The demos, chat, API explorer, calculator and trace viewer run in your browser with sample data; they do not run real agents. Prices, features and API details shown here are plans and may change.</p>
  </>],
  ['waitlist', 'Waitlists', <>
    <p>Joining a waitlist does not create an account, a contract to provide the service, or a reservation. We may invite people in any order, and we may close a waitlist. The Quantum Card waitlist does not create any financial account or relationship; see the <a href="./risk#card">Risks</a> page.</p>
    <p>Give us an email address, wallet address and X username that are your own. We handle them as described in the <a href="./privacy">Privacy Policy</a>.</p>
    <p><b>Invites and referrals.</b> Each early access signup gets an invite link. We may use the number of people who join through your link to decide when you get access. Invites only count for real, separate people: we may remove referrals or signups that look automated, duplicated or fake, and may change or end the referral programme at any time. Referrals and the early access pass have no cash value. Unless we announce otherwise in writing, they do not entitle you to tokens, airdrops, payments or any other reward.</p>
  </>],
  ['xp', 'XP and leaderboard', <>
    <p>Early access members earn XP: 10 XP for each early access task, 100 XP for each person who joins with their invite link and finishes the tasks, and 20 XP for each daily check-in (once per day, resetting at midnight UTC). The public leaderboard ranks members by XP.</p>
    <ul>
      <li>XP has no cash value. It is not a token, currency or security, cannot be bought, sold or transferred, and does not promise an airdrop, reward or payment.</li>
      <li>We may use XP to decide the order of early access invites, and may announce perks for top members. Any perk will come with its own rules.</li>
      <li>Invites only count once per real person. Signups that reuse an X username or wallet, or that look automated or fake, earn no invite XP and may be removed with the XP they earned.</li>
      <li>We may change the points, reset the leaderboard or end the programme at any time.</li>
    </ul>
  </>],
  ['use', 'Acceptable use', <>
    <p>Do not use this site to:</p>
    <ul>
      <li>break the law or help anyone else break it;</li>
      <li>send spam or sign other people up without their permission;</li>
      <li>attack, overload or try to get around the security of the site or its forms;</li>
      <li>scrape it at a rate that affects other visitors.</li>
    </ul>
  </>],
  ['ip', 'Our content', <>
    <p>The Quantum Agent name, logo, design, text and code on this site belong to us. You may link to the site and share screenshots with credit. Do not copy the site or present it as your own.</p>
  </>],
  ['links', 'Links to other sites', <>
    <p>The site links to other services such as X, Discord, GitHub and Twitch. We do not control them and are not responsible for their content or how they handle your data.</p>
  </>],
  ['warranty', 'No warranty', <>
    <p>The site is provided as it is, without any promise that it will be accurate, complete or always available. Nothing on it is professional advice.</p>
  </>],
  ['liability', 'Limits on liability', <>
    <p>To the extent the law allows, we are not liable for any loss that comes from using this site or relying on its content. Nothing in these terms limits liability that cannot be limited by law.</p>
  </>],
  ['changes', 'Changes', <>
    <p>We may update these terms. The date at the top shows the latest version, and continuing to use the site after a change means you accept it.</p>
  </>],
  ['contact', 'Contact', <>
    <p>Questions about these terms: {mail}</p>
  </>],
]

export default function Terms() {
  return (
    <DocPage
      page="terms"
      tag="// terms of use"
      title={<>The ground <span className="grad">rules.</span></>}
      lead={`Last updated ${POLICY_DATE}. The terms for using this website and joining our waitlists.`}
      sections={SECTIONS}
    />
  )
}

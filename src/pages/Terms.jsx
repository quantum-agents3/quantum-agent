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
    <p>Early access members earn XP: 10 XP for each early access task, 100 XP for each person who joins with their invite link and finishes the tasks, 20 XP for each daily check-in (once per day, resetting at midnight UTC), and 10 XP once for verifying your wallet by signing a free message. The public leaderboard ranks members by XP.</p>
    <ul>
      <li>XP has no cash value. It is not a token, currency or security, cannot be bought, sold or transferred, and does not promise an airdrop, reward or payment. The only reward attached to the programme is Quantum Credit, described below.</li>
      <li>We may use XP to decide the order of early access invites, and may announce perks for top members. Any perk will come with its own rules.</li>
      <li>Invites only count once per real person. When we send confirmation emails, an invite counts only after the invited person confirms their email address. Signups that reuse an X username or wallet, or that look automated or fake, earn no invite XP and may be removed with the XP they earned.</li>
      <li>We may change the points, reset the leaderboard or end the programme at any time.</li>
    </ul>
  </>],
  ['credit', 'Quantum Credit', <>
    <p>Early access members also earn Quantum Credit: US$1 for each of the four early access tasks and US$5 for each person who joins with their invite link and finishes the tasks, US$1 once for verifying their wallet, and US$10 each time they check in 7 days in a row (on days 7, 14, 21 and so on of an unbroken streak). Days are counted in UTC, and missing a day restarts the streak.</p>
    <ul>
      <li><b>Usage credit only.</b> Quantum Credit can only be used to pay for Quantum Agent usage on your own account once paid plans launch. It is applied to the account that uses the email address you signed up with.</li>
      <li><b>Not money.</b> It has no cash value and cannot be withdrawn, exchanged for money or crypto, sold, transferred or combined with another person's credit. It is not a token, currency, deposit or security, and no interest is paid on it.</li>
      <li><b>Provisional until launch.</b> The balance shown before launch is an estimate. We confirm it when paid plans start, after removing credit from signups or invites that break these terms.</li>
      <li><b>Expiry.</b> Unused credit expires 12 months after the date paid plans launch, unless we tell you a later date.</li>
      <li><b>Fraud.</b> Invites only earn credit for real, separate people. We may cancel credit earned through fake, automated or duplicate signups, self-referrals or spam, and may close the account involved.</li>
      <li><b>Changes.</b> There is currently no limit on how much credit one person can earn. We may change how much credit is earned, add a limit, or end the programme. Credit already confirmed will not be reduced except for breaking these terms.</li>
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

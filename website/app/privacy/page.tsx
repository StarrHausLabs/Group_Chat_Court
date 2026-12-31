import type { Metadata } from "next";
import Link from "next/link";
import { EMAIL } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Privacy policy · Mountain v. Molehill",
  description: "What Mountain v. Molehill collects, why, who sees it, and how to have it deleted.",
  alternates: { canonical: "/privacy/" },
};

export default function Privacy() {
  return (
    <Shell>
      <article className="prose-court py-12">
        <h1 className="headline text-6xl sm:text-7xl">Privacy policy</h1>
        <p className="mt-4 text-sm">Last updated December 31, 2026</p>

        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your email address, username and password (stored only as a secure hash), so you can sign in. A drawn avatar is optional. We don’t ask for your real name.</li>
          <li><strong>A phone code:</strong> the app makes a random code for your phone and sends it with your votes, so one phone can’t vote twice on a case. It isn’t your advertising ID and says nothing about you.</li>
          <li><strong>What you put in the court:</strong> the cases you file (title, category, your story, evidence text and the nicknames for both sides), your replies to a summons, your votes, juror statements, sentence reviews, appeals, reports and blocks.</li>
          <li><strong>Purchases:</strong> a receipt showing what you bought and, for a subscription, whether it is active. Apple or Google takes the payment, and we never receive your card or bank details.</li>
          <li><strong>Usage information:</strong> which screens are opened and basic device details (such as device model and operating system version), used to understand how the app is used and to fix problems.</li>
          <li><strong>Ad reports:</strong> if you report an ad, the reason you chose and what the ad showed.</li>
        </ul>
        <p>We don’t collect your precise location or contacts. The app can save case cards and videos to your photos when you ask it to, but it never reads or uploads your other photos. We don’t sell your personal information.</p>

        <h2>Ads</h2>
        <p>
          The app can show ads from Google AdMob. When ads are on, Google AdMob may receive your device’s advertising ID, IP address and ad interactions to show and measure ads. If you decline tracking or ad consent, only non-personalized ads are shown. Your cases, stories and evidence are never sent to advertisers.
        </p>
        <p>
          You can change tracking permission at any time in your phone’s settings. Google explains how it uses this information in its{" "}
          <a href="https://policies.google.com/technologies/partner-sites">guide to partner sites and apps</a>.
        </p>

        <h2>How it is used and who receives it</h2>
        <p>We use your data to run your account and cases, show results and rankings, keep the court safe, restore purchases and fix problems.</p>
        <ul>
          <li><strong>Newly</strong> hosts the app’s accounts and data, and receives usage information through its analytics service.</li>
          <li><strong>OpenAI</strong>, through Newly’s AI service, receives the case title, category, both sides’ stories, evidence text and the jury’s result to write the judge’s sentence. The names on the case go with it: the filer’s username, unless the case is anonymous, and the name used for the other side. Usernames, cases, replies, comments and anything that gets reported are also sent to check them against the rules. Emails and who voted which way are never sent. You agree to this before you send anything you write, including your username or a summons reply. In the app you can turn it off any time in Profile, under AI and privacy. If you answered in a browser, email us to have your side removed. The AI never decides who is guilty.</li>
          <li><strong>Apple and Google</strong> process purchases. <strong>RevenueCat</strong> keeps track of judge and style purchases, and of All Access and the Ad-Free subscription once they are offered in the app, using your account’s ID, so they come back on a new phone.</li>
          <li><strong>OneSignal</strong> delivers notifications if you turn them on. It receives your account’s ID, your device’s notification token and basic device details. Notifications can show a case title. You choose which ones you get in the app (Profile, Notifications).</li>
          <li><strong>Google AdMob</strong> receives the ad information described above, only when ads are on.</li>
        </ul>

        <h2>Who sees what in the app</h2>
        <ul>
          <li>Private cases are seen only by people with the invite. Public cases can be seen by anyone in the app.</li>
          <li>Jurors are anonymous to other users. A juror statement appears without a name, but it does show how that juror voted.</li>
          <li>If you file anonymously, other people see “Anonymous” instead of your username. The app’s owner can still see which account filed a case, to act on reports.</li>
          <li>Your username appears in the rankings with your avatar. You can turn that off in Profile.</li>
          <li>Reports go to the app’s owner for review. The person reported is never told who reported them.</li>
        </ul>

        <h2>Keeping and deleting your data</h2>
        <p>
          Your data is kept while you have an account. You can delete your account at any time in the app (Profile tab, Delete account), which removes your account, the cases you filed, your votes, statements and record, and your seat on other cases. Moderation logs about rule-breaking and reports about ads may be kept to keep the court safe. Apple, Google and RevenueCat may keep their own purchase records. Deleting your account does not cancel a subscription; cancel that with Apple or Google. You can also email{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> to ask for a copy of your data or for its deletion. More is on the <Link href="/delete-account">delete your account</Link> page.
        </p>

        <h2>Age</h2>
        <p>Mountain v. Molehill is for adults 18 and older. It is not directed at children, and we don’t knowingly collect data from them.</p>

        <h2 id="terms">Terms of use</h2>
        <p>The rules for using the app, buying things in it and canceling Ad-Free are in the <Link href="/terms">terms of use</Link>.</p>

        <h2>Contact</h2>
        <p>Questions about this policy: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </article>
    </Shell>
  );
}

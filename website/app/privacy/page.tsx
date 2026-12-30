import type { Metadata } from "next";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = { title: "Privacy & terms · Mountain v. Molehill" };

const EMAIL = "misslilamist@gmail.com";

export default function Privacy() {
  return (
    <Shell>
      <article className="prose-court py-12">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">Public record</p>
        <h1 className="mt-3 font-display text-5xl font-bold">Privacy policy &amp; terms</h1>
        <p className="mt-6 font-mono text-xs uppercase tracking-widest text-muted-foreground">Last updated December 30, 2026</p>

        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your name, email address and password (stored only as a secure hash), so you can sign in. A leaderboard nickname and a drawn avatar are optional.</li>
          <li><strong>What you put in the court:</strong> the cases you file (title, category, your story, evidence text and the nicknames for both sides), your replies to a summons, your votes, juror statements, sentence reviews, appeals, reports and blocks.</li>
          <li><strong>Purchases:</strong> a receipt showing what you bought. Apple or Google takes the payment, and we never receive your card or bank details.</li>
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
          <li><strong>OpenAI</strong>, through Newly’s AI service, receives the case title, category, both sides’ stories, evidence text and the jury’s result to write the judge’s sentence. Cases, replies, statements, nicknames and reports are also sent to check them against the rules. Juror names and emails are not sent. You agree to this before your first case or summons reply. The AI never decides who is guilty.</li>
          <li><strong>Apple and Google</strong> process purchases. <strong>RevenueCat</strong> keeps track of Style Shop purchases using your account’s ID, so they come back on a new phone.</li>
          <li><strong>Google AdMob</strong> receives the ad information described above, only when ads are on.</li>
        </ul>

        <h2>Who sees what in the app</h2>
        <ul>
          <li>Private cases are seen only by people with the invite. Public cases can be seen by anyone in the app.</li>
          <li>Jurors are anonymous to other users. A juror statement appears without a name, but it does show how that juror voted.</li>
          <li>If you file anonymously, jurors see “Anonymous plaintiff” instead of your name.</li>
          <li>If you choose a leaderboard nickname, it appears in the rankings with your avatar. Clear the nickname to come off the leaderboard.</li>
          <li>Reports go to the app’s owner for review. The person reported is never told who reported them.</li>
        </ul>

        <h2>Keeping and deleting your data</h2>
        <p>
          Your data is kept while you have an account. You can delete your account at any time in the app (Profile tab, Delete account), which removes your account, the cases you filed, your votes, statements and record, and your seat on other cases. Moderation logs about rule-breaking and reports about ads may be kept to keep the court safe. Apple, Google and RevenueCat may keep their own purchase records. You can also email{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> to ask for a copy of your data or for its deletion.
        </p>

        <h2>Age</h2>
        <p>Mountain v. Molehill is for adults 18 and older. It is not directed at children, and we don’t knowingly collect data from them.</p>

        <h2 id="terms">Terms of use</h2>
        <ul>
          <li><strong>Who can use it:</strong> you must be 18 or older. By creating an account you confirm your age and agree to these terms and the rules of the court.</li>
          <li><strong>Petty stuff only:</strong> the court is for low-stakes, everyday disagreements. Serious, private or intimate matters, anything about a child, and accusations naming someone in full are not allowed and are removed. Never use it to shame, expose or target anyone.</li>
          <li><strong>No abuse:</strong> there is zero tolerance for harassment, threats, hate, sexual content or other people’s private details.</li>
          <li><strong>Your content:</strong> you own what you write. You let us show it to the people who can see the case and check it against the rules.</li>
          <li><strong>Moderation:</strong> automatic and AI checks can block, hide or hold content and pause an account for up to 24 hours. Only the owner of the app can permanently ban an account or decide an appeal. You can appeal hidden content and pauses in the app.</li>
          <li><strong>Sentences:</strong> the verdict comes only from jurors’ votes. The judge’s sentence is written by AI for entertainment. It can be wrong, and it is not legal, relationship or professional advice.</li>
          <li><strong>Purchases:</strong> judges, styles and Remove Ads are one-time purchases through the App Store or Google Play and are tied to your account. Restore Purchases brings them back on a new phone. Refunds are handled by the store.</li>
          <li><strong>Ads:</strong> the app can show clearly labeled ads in the case feed, a banner above the tab bar, and optional reward videos. Remove Ads turns the banner and feed ads off for good; reward videos stay optional.</li>
          <li><strong>Reports:</strong> report anything that crosses a line from the case screen, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Reports are reviewed within 24 hours.</li>
          <li><strong>Ending your account:</strong> you can delete your account at any time. We can suspend accounts that break the rules.</li>
          <li><strong>No warranty:</strong> the app is provided as is. To the extent the law allows, we are not liable for what users post or for losses from using the app.</li>
        </ul>

        <h2>Contact</h2>
        <p>Questions about this policy: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </article>
    </Shell>
  );
}

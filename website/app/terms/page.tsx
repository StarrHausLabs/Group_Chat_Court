import type { Metadata } from "next";
import Link from "next/link";
import { EMAIL } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Terms of use · Mountain v. Molehill",
  description: "The rules for using Mountain v. Molehill, buying things in it, and how verdicts and AI sentences work.",
  alternates: { canonical: "/terms/" },
};

export default function Terms() {
  return (
    <Shell>
      <article className="prose-court py-10">
        <h1 className="headline text-6xl sm:text-7xl">Terms of use</h1>
        <p className="mt-4 text-sm">Last updated December 31, 2026</p>

        <h2>Using the court</h2>
        <ul>
          <li><strong>Who can use it:</strong> you must be 18 or older. By creating an account or answering a summons you confirm your age and agree to these terms and the rules of the court.</li>
          <li><strong>Petty stuff only:</strong> the court is for low-stakes, everyday disagreements. Serious, private or intimate matters, anything about a child, and anyone’s real name are not allowed and are removed. Never use it to shame, expose or target anyone.</li>
          <li><strong>No abuse:</strong> there is zero tolerance for harassment, threats, hate, sexual content or other people’s private details.</li>
          <li><strong>Your content:</strong> you own what you write. You let us show it to the people who can see the case and check it against the rules.</li>
          <li><strong>Moderation:</strong> automatic and AI checks can block, hide or hold content and pause an account for up to 24 hours. Only the owner of the app can permanently ban an account or decide an appeal. You can appeal hidden content and pauses in the app.</li>
          <li><strong>Reports:</strong> report anything that crosses a line from the case screen, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Every report made in the app is checked automatically right away, and anything that breaks the rules is hidden. A person reviews it within 24 hours. Emailed reports are reviewed within 24 hours too.</li>
        </ul>

        <h2>Verdicts and sentences</h2>
        <p>The verdict comes only from jurors’ votes. The judge’s sentence is written by AI for entertainment. It can be wrong, and it is not legal, relationship or professional advice.</p>

        <h2>One-time purchases</h2>
        <p>Judges and styles are one-time purchases through the App Store or Google Play and are tied to your account. Restore Purchases brings them back on a new phone. Refunds are handled by the store.</p>
        <p>All Access isn’t on sale yet. When it is offered in the app, it is a one-time purchase, $7.99 in the US, that unlocks every judge, theme and card style. It does not remove ads.</p>

        <h2 id="ad-free">Ad-Free subscription</h2>
        <p>Ad-Free isn’t on sale yet. When it is offered in the app, these terms apply:</p>
        <ul>
          <li><strong>What it does:</strong> it removes the banner and the ads in the case feed. Reward videos stay available if you choose to watch one.</li>
          <li><strong>Price:</strong> $2.99 per month in the US. The store shows the price in your country before you buy.</li>
          <li><strong>Renewal:</strong> payment is charged to your Apple or Google account, and Ad-Free renews every month until canceled. Cancel at least 24 hours before the renewal date to avoid the next charge.</li>
          <li><strong>Canceling on iPhone:</strong> Settings, your name, Subscriptions.</li>
          <li><strong>Canceling on Android:</strong> Google Play, your profile, Payments &amp; subscriptions, Subscriptions.</li>
          <li><strong>After you cancel:</strong> Ad-Free stays on until the end of the month you paid for.</li>
          <li><strong>Deleting the app or your account does not cancel Ad-Free.</strong> Cancel it with Apple or Google.</li>
          <li><strong>Refunds:</strong> refunds are handled by the store.</li>
        </ul>

        <h2>Ads</h2>
        <p>The app can show clearly labeled ads in the case feed, a banner above the tab bar, and optional reward videos.</p>

        <h2>Ending your account</h2>
        <p>You can delete your account at any time. We can suspend accounts that break the rules.</p>

        <h2>No warranty</h2>
        <p>The app is provided as is. To the extent the law allows, we are not liable for what users post or for losses from using the app.</p>

        <h2>Contact</h2>
        <p>Questions about these terms: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. How we handle your data is in the <Link href="/privacy">privacy policy</Link>.</p>
      </article>
    </Shell>
  );
}

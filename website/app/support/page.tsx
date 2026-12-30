import type { Metadata } from "next";
import Link from "next/link";
import { EMAIL } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Support · Mountain v. Molehill",
  description: "Get help with Mountain v. Molehill: joining a case, reporting and blocking, restoring purchases and notifications.",
  alternates: { canonical: "/support/" },
};

export default function Support() {
  return (
    <Shell>
      <article className="prose-court py-10">
        <h1 className="headline text-6xl sm:text-7xl">Support</h1>
        <p className="mt-6">
          Need help, found a bug, or want to report a case or a person? Email{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Reports of abuse are reviewed within 24 hours.
        </p>

        <h2>Joining a case</h2>
        <p>
          Ask whoever filed it for the six-character case code. In the app, open <strong>My cases</strong>, enter the code and tap <strong>Join jury</strong>. You can also tap their invite link with the app installed.
        </p>

        <h2>Reporting and blocking</h2>
        <p>
          Open the case and tap <strong>Report this case</strong> to send it for review. Every report is checked automatically right away, and anything that breaks the rules is hidden. A person reviews it within 24 hours.</p>
        <p>
          Tap <strong>Block whoever filed this</strong> (or <strong>Block the other side</strong> on your own case) to stop seeing the other person’s cases; they can’t see or join yours either.
        </p>

        <h2>Restoring purchases</h2>
        <p>
          Judges and styles are one-time purchases. On a new phone, sign in to the same account, open <strong>Profile</strong> and tap <strong>Restore purchases</strong>.
        </p>

        <h2>Notifications and the app’s look</h2>
        <p>
          In <strong>Profile</strong>, open <strong>Notifications</strong> to choose what you hear about: verdicts, the other side’s answer, and a summons about to expire. <strong>Court hours</strong>, also in Profile, switches the free look between Day Session and Night Session, or follows your phone.
        </p>

        <h2 id="ad-free">Canceling Ad-Free</h2>
        <p>
          Ad-Free is a monthly subscription that removes the banner and the ads in the case feed. It isn’t on sale yet. When it is offered in the app, it costs $2.99 per month in the US and renews until canceled. Apple or Google handles the subscription, so you cancel it with them:
        </p>
        <ul>
          <li><strong>iPhone:</strong> open Settings, tap your name, tap Subscriptions, choose Mountain v. Molehill, then cancel.</li>
          <li><strong>Android:</strong> open Google Play, tap your profile, tap Payments &amp; subscriptions, then Subscriptions, choose Mountain v. Molehill, then cancel.</li>
        </ul>
        <p>
          Ad-Free stays on until the end of the month you paid for. Deleting the app or your account does not cancel it. More is in the <Link href="/terms#ad-free">terms of use</Link>.
        </p>

        <h2>Deleting your account</h2>
        <p>
          In the app, open <strong>Profile</strong>, tap <strong>Delete account</strong> and confirm with your password. Your account, the cases you filed, your votes and your seat on other cases are deleted. If you subscribe to Ad-Free, cancel it first. No longer have the app? See <Link href="/delete-account">delete your account</Link>.
        </p>
      </article>
    </Shell>
  );
}

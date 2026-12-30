import type { Metadata } from "next";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = { title: "Support · Mountain v. Molehill" };

const EMAIL = "misslilamist@gmail.com";

export default function Support() {
  return (
    <Shell>
      <article className="prose-court py-12">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-accent">Clerk of the court</p>
        <h1 className="mt-3 font-display text-5xl font-bold">Support</h1>
        <p className="mt-6">
          Need help, found a bug, or want to report a case or a person? Email the clerk at{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Reports of abuse are reviewed within 24 hours.
        </p>

        <h2>Reporting and blocking</h2>
        <p>
          Open the case and tap <strong>Report this case</strong> to send it for review and remove it from your docket. Tap{" "}
          <strong>Block</strong> to stop seeing the other person’s cases; they can’t see or join yours either.
        </p>

        <h2>Joining a case</h2>
        <p>
          Ask whoever filed for the six-letter case code, then enter it on the Docket tab, or tap their invite link with the app installed.
        </p>

        <h2>Deleting your account</h2>
        <p>
          In the app, open the <strong>Profile</strong> tab, tap <strong>Delete account</strong> and confirm with your password. Your account, the cases you filed, your votes and your seat on other cases are deleted.
        </p>
      </article>
    </Shell>
  );
}

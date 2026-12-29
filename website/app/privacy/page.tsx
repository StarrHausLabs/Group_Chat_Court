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
        <p className="mt-6 font-mono text-xs uppercase tracking-widest text-muted-foreground">Last updated December 26, 2026</p>

        <h2>What we collect</h2>
        <ul>
          <li><strong>Account details:</strong> your name, email address and password (stored only as a secure hash), so you can sign in.</li>
          <li><strong>What you put in the court:</strong> the cases you file (title, category, your statement, the other party’s nickname), defenses, appeal evidence, your votes, and any reports or blocks you make.</li>
          <li><strong>Usage information:</strong> which screens are opened and basic device details (such as device model and operating system version), used to understand how the app is used and to fix problems.</li>
        </ul>
        <p>We don’t collect your location, contacts, photos or payment details, and we don’t sell your data or use it for advertising.</p>

        <h2>How it is used and who receives it</h2>
        <ul>
          <li>Your account and court data are stored on Newly’s app hosting service, which runs the app’s accounts and data.</li>
          <li>When the jury’s verdict is in, the case title, category, both statements, any evidence and the jury’s verdict are sent to an AI model through Newly’s AI service to write the judge’s sentence. The AI never decides who is guilty. Juror names are never sent.</li>
          <li>Usage information goes to Newly’s analytics service.</li>
          <li>Jurors are anonymous: other people see vote counts, never who voted which way. If you file anonymously, jurors see “Anonymous plaintiff” instead of your name.</li>
        </ul>

        <h2>Keeping and deleting your data</h2>
        <p>
          Your data is kept while you have an account. You can delete your account at any time in the app (Record tab, Delete account), which removes your account, the cases you filed, your votes and your seat on other cases. You can also email{" "}
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a> to ask for a copy of your data or for its deletion.
        </p>

        <h2>Children</h2>
        <p>Mountain v. Molehill isn’t meant for children under 13, and we don’t knowingly collect data from them.</p>

        <h2>Terms of use</h2>
        <ul>
          <li>Use the court only for everyday disagreements within your own circle. Never use it to name, shame, expose or target anyone publicly.</li>
          <li>There is zero tolerance for abusive content: no harassment, threats, hate, sexual content, or other people’s private details. We remove content that breaks these rules and may close the accounts that post it.</li>
          <li>Verdicts come only from jurors’ votes. Sentences are written by AI for entertainment. They are not legal, relationship or professional advice.</li>
          <li>Report anything that crosses a line from the case screen, or email <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. Reports are reviewed within 24 hours.</li>
        </ul>

        <h2>Contact</h2>
        <p>Questions about this policy: <a href={`mailto:${EMAIL}`}>{EMAIL}</a>.</p>
      </article>
    </Shell>
  );
}

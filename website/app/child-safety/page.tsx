import type { Metadata } from "next";
import { EMAIL } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Child safety standards · Mountain v. Molehill",
  description: "Mountain v. Molehill’s standards against child sexual abuse and exploitation, and how to report it.",
  alternates: { canonical: "/child-safety/" },
};

export default function ChildSafety() {
  return (
    <Shell>
      <article className="prose-court py-10">
        <h1 className="headline text-6xl sm:text-7xl">Child safety standards</h1>
        <p className="mt-6">
          Mountain v. Molehill is for adults 18 and older. We have zero tolerance for child sexual abuse and exploitation (CSAE), including child sexual abuse material (CSAM).
        </p>

        <h2>What is never allowed</h2>
        <ul>
          <li>Any content that sexualizes, exploits or endangers a child, in words or any other form.</li>
          <li>Grooming, sextortion, trafficking, or any attempt to contact or harm a child.</li>
          <li>Cases about a child, and accounts made by anyone under 18.</li>
        </ul>

        <h2>How we enforce it</h2>
        <ul>
          <li>Posts are checked before they appear, and anything about a child is refused.</li>
          <li>We remove anything that breaks these standards as soon as we know about it, and ban the account.</li>
          <li>We report child sexual abuse material to the National Center for Missing &amp; Exploited Children (NCMEC) or the right local authority, and follow the child safety laws that apply to us.</li>
        </ul>

        <h2>How to report it</h2>
        <p>In the app, open the case and tap <strong>Report this case</strong>, or tap <strong>Report</strong> on a comment. You can also email our child safety contact at <a href={`mailto:${EMAIL}`}>{EMAIL}</a>. If a child is in danger right now, call your local emergency number first.</p>
      </article>
    </Shell>
  );
}

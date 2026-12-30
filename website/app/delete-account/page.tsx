import type { Metadata } from "next";
import { EMAIL } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";

export const metadata: Metadata = {
  title: "Delete your account · Mountain v. Molehill",
  description: "How to delete your Mountain v. Molehill account and data, with or without the app.",
  alternates: { canonical: "/delete-account/" },
};

const MAIL = `mailto:${EMAIL}?subject=${encodeURIComponent("Delete my Mountain v. Molehill account")}`;

export default function DeleteAccount() {
  return (
    <Shell>
      <article className="prose-court py-10">
        <h1 className="headline text-6xl sm:text-7xl">Delete your account</h1>
        <p className="mt-6">You can delete your Mountain v. Molehill account and its data at any time, with or without the app.</p>

        <h2>In the app</h2>
        <p>Open <strong>Profile</strong>, tap <strong>Delete account</strong> and confirm with your password. It happens right away.</p>

        <h2>Without the app</h2>
        <p>
          Email <a href={MAIL}>{EMAIL}</a> from the address you signed up with and ask us to delete your account. We may write back to make sure it’s you. Your account is deleted within 30 days.
        </p>

        <h2>What is deleted</h2>
        <p>Your account, email address, username, avatar, the cases you filed, your votes, comments and record, and the code we use to stop one phone from voting twice.</p>

        <h2>What is kept</h2>
        <p>
          Moderation logs about rule-breaking and reports about ads may be kept to keep the court safe. Apple, Google and RevenueCat may keep their own purchase records. Deleting your account doesn’t cancel an Ad-Free subscription, so cancel that with Apple or Google first.
        </p>

        <h2>Delete some of your data</h2>
        <p>You don’t have to delete everything. In the app you can delete any case you filed and any comment you made. You can also email us to ask for something to be removed.</p>
      </article>
    </Shell>
  );
}

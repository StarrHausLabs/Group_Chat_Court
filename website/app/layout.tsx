import type { Metadata } from "next";
import "./globals.css";
import { SITE } from "@/components/site/contact";
import { pairFor } from "@/lib/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Mountain v. Molehill | Settle Petty Arguments by Jury Vote",
  description:
    "Settle petty arguments with a jury. File your case, hear both sides, vote on who’s guilty, and let an AI judge write the sentence. Coming soon to iPhone.",
  applicationName: "Mountain v. Molehill",
  openGraph: {
    title: "Mountain v. Molehill",
    description: "Petty drama. You’re the jury. Hear both sides and vote on who’s guilty.",
    siteName: "Mountain v. Molehill",
    type: "website",
    images: [{ url: "/share.png", width: 1200, height: 630, alt: "Mountain v. Molehill. Petty drama. You’re the jury." }],
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pairFor("court")}>
      <body className="min-h-screen font-body text-foreground">{children}</body>
    </html>
  );
}

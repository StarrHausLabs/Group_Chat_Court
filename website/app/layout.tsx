import type { Metadata } from "next";
import "./globals.css";
import { pairFor } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Mountain v. Molehill",
  description: "Petty drama. You’re the jury. Your friends decide who’s guilty. The judge decides what they owe.",
  openGraph: {
    title: "Mountain v. Molehill",
    description: "Petty drama. You’re the jury.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pairFor("expressive")}>
      <body className="legal-pad min-h-screen font-body text-foreground">{children}</body>
    </html>
  );
}

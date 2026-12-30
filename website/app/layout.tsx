import type { Metadata } from "next";
import "./globals.css";
import { pairFor } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "Mountain v. Molehill",
  description: "Petty drama. You’re the jury. Hear both sides of everyday arguments and vote on who’s guilty.",
  openGraph: {
    title: "Mountain v. Molehill",
    description: "Petty drama. You’re the jury.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={pairFor("court")}>
      <body className="min-h-screen font-body text-foreground">{children}</body>
    </html>
  );
}

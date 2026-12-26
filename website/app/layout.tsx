import type { Metadata } from "next";
import "./globals.css";
import { pairFor } from "@/lib/fonts";

export const metadata: Metadata = {
  title: "The Group Chat Court",
  description: "Your argument. Your evidence. Our verdict. Friends vote as an anonymous jury, then an AI judge rules.",
  openGraph: {
    title: "The Group Chat Court",
    description: "Your argument. Your evidence. Our verdict.",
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

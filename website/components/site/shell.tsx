import Link from "next/link";
import { TIKTOK } from "@/components/site/contact";
import { NewlyAttribution } from "@/components/ui/newly-attribution";

const PAGES = [
  { href: "/support", label: "Support" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];

const FOOTER = [...PAGES, { href: "/delete-account", label: "Delete account" }, { href: "/child-safety", label: "Child safety" }];

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-5xl flex-col px-5 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6">
        <Link href="/" className="flex items-center gap-3">
          <img src="/app-icon.png" alt="" className="h-10 w-10 rounded-xl" />
          <span className="headline text-2xl">Mountain v. Molehill</span>
        </Link>
        <nav className="flex gap-6 text-sm font-semibold text-muted-foreground">
          {PAGES.map((p) => (
            <Link key={p.href} href={p.href} className="py-2 transition-colors hover:text-gold">{p.label}</Link>
          ))}
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 flex flex-wrap items-center justify-between gap-4 border-t py-8 text-sm text-muted-foreground">
        <span>© {new Date().getFullYear()} Mountain v. Molehill</span>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <a href={TIKTOK} className="py-1 transition-colors hover:text-gold">TikTok</a>
          {FOOTER.map((p) => (
            <Link key={p.href} href={p.href} className="py-1 transition-colors hover:text-gold">{p.label}</Link>
          ))}
          <NewlyAttribution />
        </div>
      </footer>
    </div>
  );
}

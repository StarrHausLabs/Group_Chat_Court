import Link from "next/link";
import { NewlyAttribution } from "@/components/ui/newly-attribution";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col pl-14 pr-6">
      <header className="flex h-24 items-center justify-between">
        <Link href="/" className="flex items-center gap-3">
          <img src="/app-icon.png" alt="" className="h-10 w-10 rounded-xl" />
          <span className="font-display text-lg font-semibold">The Group Chat Court</span>
        </Link>
        <nav className="flex gap-5 font-mono text-xs uppercase tracking-widest">
          <Link href="/support" className="hover:text-accent">Support</Link>
          <Link href="/privacy" className="hover:text-accent">Privacy</Link>
        </nav>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="flex flex-wrap items-center justify-between gap-4 py-10 font-mono text-xs uppercase tracking-widest text-muted-foreground">
        <span>Court adjourned · {new Date().getFullYear()}</span>
        <div className="flex items-center gap-5">
          <Link href="/support">Support</Link>
          <Link href="/privacy">Privacy &amp; terms</Link>
          <NewlyAttribution />
        </div>
      </footer>
    </div>
  );
}

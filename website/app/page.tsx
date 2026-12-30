import type { Metadata } from "next";
import { TIKTOK } from "@/components/site/contact";
import { Shell } from "@/components/site/shell";
import { cn } from "@/lib/utils";

const VOTES = [
  { title: "Side A is guilty", body: "The person who filed the case is in the wrong.", tone: "text-gold" },
  { title: "Side B is guilty", body: "The person they’re arguing with is in the wrong.", tone: "text-violet" },
  { title: "Both are guilty", body: "They’re as bad as each other.", tone: "text-foreground" },
  { title: "No one is guilty", body: "It was a misunderstanding.", tone: "text-foreground" },
];

const FLIP = [
  { title: "Hear one side", body: "You read one story and lock in a first vote." },
  { title: "Then the other", body: "The second story appears once your first vote is in." },
  { title: "Keep it or flip it", body: "Stand by your vote or change it. Only the final vote counts." },
];

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** The judges on sale at launch, each announcing the same verdict. Same words as the app's Judges screen. */
const JUDGES = [
  { name: "Judge Moe Hill", style: "Standard. Free for everyone.", line: "The jury finds FridgeRaider guilty. Replace the leftovers." },
  { name: "Judge Sassafras", style: "Sassy", line: "FridgeRaider, please take a seat. The audacity has been documented." },
  { name: "Judge Chuck Elles", style: "Comedian", line: "FridgeRaider has officially entered their villain era. The weapon was a fork." },
  { name: "Judge Harsh Mellow", style: "Harsh", line: "You read the label, FridgeRaider. You ate it anyway. Go buy LabelMaker lunch." },
];

function Side({ name, quote, tone }: { name: string; quote: string; tone: "gold" | "violet" }) {
  return (
    <div className={cn("flex min-h-52 flex-col gap-3 rounded-2xl p-5 sm:min-h-60", tone === "gold" ? "side-gold" : "side-violet")}>
      <p className={cn("headline text-2xl sm:text-3xl", tone === "gold" ? "text-gold" : "text-violet")}>{name}</p>
      <p className="leading-7">“{quote}”</p>
    </div>
  );
}

export default function Home() {
  return (
    <Shell>
      <section className="grid items-center gap-12 pb-20 pt-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
        <div>
          <h1 className="animate-rise headline text-7xl sm:text-8xl">
            Petty drama. <span className="text-gold">You’re the jury.</span>
          </h1>
          <p className="animate-rise mt-7 max-w-md text-lg leading-8 text-foreground/80" style={{ animationDelay: "0.08s" }}>
            Bring the small arguments that won’t die. Both people can tell their side, then a jury votes on who’s guilty.
          </p>
          <div className="animate-rise mt-8 flex flex-wrap items-center gap-x-6 gap-y-4" style={{ animationDelay: "0.16s" }}>
            <span className="headline text-3xl">Coming soon.</span>
            <a href={TIKTOK} className="rounded-full bg-gold px-6 py-3 font-bold text-primary-foreground transition-opacity hover:opacity-85">
              Follow on TikTok
            </a>
          </div>
        </div>
        <figure className="animate-rise rounded-3xl border bg-card p-4 sm:p-5" style={{ animationDelay: "0.24s" }}>
          <h2 className="headline px-1 pb-4 text-3xl">Who gets the last slice of pizza?</h2>
          <div className="relative grid grid-cols-2 gap-3">
            <Side tone="gold" name="SliceSaver" quote="I ordered it. I paid for it. I was saving it." />
            <Side tone="violet" name="TwoHourRule" quote="It sat there for two hours. That’s abandoned pizza." />
            <span aria-hidden className="headline absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-background text-xl">VS</span>
          </div>
          <figcaption className="px-1 pt-4 text-sm text-muted-foreground">An example case.</figcaption>
        </figure>
      </section>

      <section className="border-t py-16">
        <h2 className="headline text-5xl sm:text-6xl">Four ways to vote</h2>
        <dl className="mt-8 grid gap-x-12 sm:grid-cols-2">
          {VOTES.map((v) => (
            <div key={v.title} className="border-t py-5">
              <dt className={cn("headline text-3xl", v.tone)}>{v.title}</dt>
              <dd className="mt-1 leading-7 text-foreground/80">{v.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 max-w-2xl leading-7 text-foreground/80">
          The jury alone decides the verdict. An AI judge then writes a playful sentence for the outcome. It never picks who’s guilty.
        </p>
      </section>

      <section className="grid gap-10 border-t py-16 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="headline text-5xl sm:text-6xl">Then: mountain or molehill?</h2>
          <p className="mt-5 max-w-lg text-lg leading-8 text-foreground/80">
            After a guilty vote, you make one more call. Was it a big deal, or a whole lot of fuss about nothing? If you voted that no one is guilty, you skip this one.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div className="side-gold rounded-2xl px-3 pb-5 pt-8">
            <svg viewBox="0 0 120 72" className="mx-auto h-24 text-gold" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
              <path d="M6 68 46 8l22 34 12-16 34 42Z" />
              <path d="m33 28 13 9 11-11" />
            </svg>
            <p className="headline mt-5 text-3xl">Mountain</p>
          </div>
          <div className="side-violet rounded-2xl px-3 pb-5 pt-8">
            <svg viewBox="0 0 120 72" className="mx-auto h-24 text-violet" fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
              <path d="M30 68c6-22 18-30 30-30s24 8 30 30" />
              <path d="M14 68h92" />
            </svg>
            <p className="headline mt-5 text-3xl">Molehill</p>
          </div>
        </div>
      </section>

      <section className="border-t py-16">
        <h2 className="headline text-5xl sm:text-6xl">Meet the judges</h2>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-foreground/80">
          Same case, very different attitude. Here’s how each one announces the same verdict: FridgeRaider ate the labeled leftovers.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2">
          {JUDGES.map((j) => (
            <li key={j.name} className="rounded-2xl border bg-card p-5">
              <h3 className="headline text-3xl text-gold">{j.name}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{j.style}</p>
              <p className="mt-3 leading-7">“{j.line}”</p>
            </li>
          ))}
        </ul>
        <p className="mt-6 max-w-2xl leading-7 text-foreground/80">
          Judge Moe Hill is free. The others are optional one-time purchases in the app. AI writes each sentence, and no judge can change what the jury decided.
        </p>
      </section>

      <section className="border-t py-16">
        <h2 className="headline text-5xl sm:text-6xl">Two sides to every story</h2>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-foreground/80">
          Invite the other person to tell their side. When both are in, jurors hear them one at a time. If the other side doesn’t answer, the case can go ahead marked “One Side Only.”
        </p>
        <ol className="mt-8 grid gap-8 sm:grid-cols-3">
          {FLIP.map((f, i) => (
            <li key={f.title} className="border-t pt-5">
              <h3 className="headline text-3xl"><span className="text-gold">{i + 1}.</span> {f.title}</h3>
              <p className="mt-2 leading-7 text-foreground/80">{f.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t py-16">
        <h2 className="headline text-5xl sm:text-6xl">Your case, your audience</h2>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 sm:gap-12">
          <div>
            <h3 className="headline text-3xl text-gold">Friends only</h3>
            <p className="mt-2 leading-7 text-foreground/80">Only the two sides and people with the case code or link can see it and vote. It never shows up in the public lists.</p>
          </div>
          <div>
            <h3 className="headline text-3xl text-violet">Friends and the public</h3>
            <p className="mt-2 leading-7 text-foreground/80">Your friends can vote, and so can anyone in the app. Anyone can find the case and share it. Jurors stay anonymous to other users.</p>
          </div>
        </div>
        <p className="mt-10 max-w-2xl leading-7 text-muted-foreground">
          The court is for petty, everyday arguments between adults 18 and older. No harassment, no real names, no serious matters. Anyone can report a case or block a person.
        </p>
      </section>
    </Shell>
  );
}

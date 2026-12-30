import { Shell } from "@/components/site/shell";

const STEPS = [
  { n: "01", title: "File your case", body: "Tell the court what happened: who ate the leftovers, who forgot the anniversary, whose turn it is to do the dishes." },
  { n: "02", title: "Seat a jury", body: "Send friends a six-letter case code. They vote anonymously: guilty, not guilty, both wrong, or need proof." },
  { n: "03", title: "The jury decides", body: "The jury’s verdict comes only from your friends’ votes. Then the AI judge writes what the guilty owe. It never picks who’s guilty." },
];

export default function Home() {
  return (
    <Shell>
      <section className="relative py-16">
        <p className="animate-rise font-mono text-xs uppercase tracking-[0.3em] text-accent">Order in the chat</p>
        <h1 className="animate-rise mt-4 font-display text-5xl font-bold leading-[1.05] sm:text-7xl" style={{ animationDelay: "0.08s" }}>
          Your friends decide who’s guilty.<br />The judge decides what they owe.
        </h1>
        <p className="animate-rise mt-8 max-w-xl text-lg leading-8 text-foreground/80" style={{ animationDelay: "0.16s" }}>
          Mountain v. Molehill settles everyday arguments between friends, couples, roommates and family. Your people vote as an anonymous jury and decide who’s guilty. Then the judge hands down the sentence.
        </p>
        <div className="animate-rise absolute right-0 top-20 hidden sm:block" style={{ animationDelay: "0.4s" }}>
          <div className="stamp px-5 py-2 font-mono text-2xl font-bold text-accent">GUILTY</div>
        </div>
      </section>

      <section className="grid gap-10 pb-16">
        {STEPS.map((s) => (
          <div key={s.n} className="grid grid-cols-[3.5rem_1fr] gap-4">
            <span className="font-mono text-sm text-accent">{s.n}</span>
            <div>
              <h2 className="font-display text-2xl font-semibold">{s.title}</h2>
              <p className="mt-1 leading-8 text-foreground/80">{s.body}</p>
            </div>
          </div>
        ))}
      </section>

      <section className="mb-16 rounded-2xl border-2 border-foreground/80 bg-card p-6">
        <p className="font-mono text-xs uppercase tracking-widest text-accent">Courtroom rules</p>
        <p className="mt-2 leading-8">
          The court is for petty, everyday arguments. Keep a case private to the people you invite, or make it public for anyone in the app to judge. No abuse, no harassment, and never targeting real people publicly. Anyone can report a case or block another person, and serious matters are dismissed with a pointer to real help.
        </p>
      </section>
    </Shell>
  );
}

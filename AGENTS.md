<!-- NEWLY:BEGIN -->
> [!IMPORTANT]
> This app is built with [Newly](https://newly.app). Newly's agent keeps its own
> build instructions outside this repo, so this file is yours: anything you write
> below this note is read by the agent on every turn.
<!-- NEWLY:END -->

## Decisions from the owner, 2026-12-30

- Usernames only, never real first names. One person per username (unique index on `lower(nickname)`); a taken one gets suggestions. `court/usernames.ts`.
- Judges have fixed names (`JUDGES` in `verdicts.ts`). People pick which judge, never what it's called.
- The Flip is explained when filing and can be turned off (`cases.flip_on`).
- Jury Score (`court/rewards.ts`): voting, explaining a vote and showing up. Never points for agreeing with the majority. It decides ranks and the weekly race: public cases only, top 3 win a 7-day Court Pass. Keep the official rules in `rules.tsx`, including that Apple and Google aren't sponsors. Never cash prizes.
- Court Pass (`court_passes`) opens every judge, theme and card style. It never removes ads. Sources: one rewarded ad (30 minutes, 2 a day), a 7-day streak (24 hours), a top-3 week.
- All vibration goes through `src/lib/haptics.ts` so the one Vibration switch covers it.
- Every theme has a day and a night version, picked by Court hours.
- Cases with no `author_id` are written by the court and labeled that way. Never add fake votes.
- One person, one vote (`court/integrity.ts`): confirmed email, one vote per account and per phone, speed limits, suspicious accounts flagged to the owner. The how-votes-count section in `rules.tsx` has to match it.
- "Verified account" means a confirmed email. Never say or imply that a story is verified.
- "I think this is made up" (`story_flags`) moves a case out of public view and nothing more: the filer keeps it and friends can join. Once the owner restores it, flags can't hide it again.
- Anonymous cases show "Anonymous" to everyone. Only the owner can look up the account.
- Swearing is allowed in juror comments, never aimed at a person. Hate, abuse and harassment never.
- Launch judges: Standard (free), Sassy, Comedian, Brutally Honest at $1.99 each, or `judge_trio` for $3.99. The rest stay switched off in Admin until the owner turns them on.
- Every closed case names the jury's mood (`jury-mood.ts`): The Jury Has Spoken, Case Closed, Divided Court, Hung Jury. "Hung Jury" is only a tie or under 3 votes.
- Later, not now: a permanent favorite judge, and a pop-up ad after 10 votes.

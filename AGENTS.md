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
- Weekly race: points only from public cases, top 3 win a 7-day Court Pass. Keep the official rules in `rules.tsx`, including that Apple and Google aren't sponsors. Never cash prizes.
- Court Pass (`court_passes`) opens every judge, theme and card style. It never removes ads. Sources: one rewarded ad (30 minutes, 2 a day), a 7-day streak (24 hours), a top-3 week.
- All vibration goes through `src/lib/haptics.ts` so the one Vibration switch covers it.
- Every theme has a day and a night version, picked by Court hours.
- Cases with no `author_id` are written by the court and labeled that way. Never add fake votes.

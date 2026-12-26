---
name: court-app-decisions
description: Key product decisions for The Group Chat Court (accounts, AI judge, invites)
metadata:
  type: project
---

The Group Chat Court uses email accounts on Newly Backend, with the AI judge on Newly AI (the "chat" model, dev). Invites are a 6-character case code or a share link; jurors need the app, since there's no web voting. Social sign-in was removed (email only). Monetization and the web-first MVP were deferred by the user.
**Why:** the user's brief listed an MVP and explicitly deferred monetization and web.
**How to apply:** don't add paywalls or web voting unless the user asks; keep the judge neutral toward whoever filed first.

Store-safety pieces (added Dec 2026): link scheme is `groupchatcourt`; blocking hides cases between the two people in both directions (the plaintiff keeps their own case); sign-up requires agreeing to the rules screen (src/app/rules.tsx); file-case shows an AI notice. No unblock UI yet.

- Support/privacy contact email (given by the owner for the website and store listing; a dedicated app inbox, not her personal one): misslilamist@gmail.com. Website lives in website/ with home, /support, /privacy (privacy + terms) pages; not yet published as of 2026-12-26.

## Public cases, Hot cases, deadlines, Case of the Day (2026-12-26)
- Filing has a "Let strangers vote" switch (off by default) and a deadline: 1 day / 3 days / 1 week. At the deadline voting closes and the judge rules automatically the next time anyone opens the case.
- Hot cases (Court tab): open public cases ranked by votes in the last 48h, then total votes; top 10.
- Case of the Day: one public case per UTC day, picked server-side and stored in featured_days so everyone sees the same one. Picks the most-voted open public case from the last 3 days with zero reports, favouring close splits, and never repeats a pick. Shown as a card at the top of the Court tab, above the curated daily case.
- Only someone who joined by code/link (and hasn't voted) can answer as defendant; strangers are jurors only.
- Strangers stop seeing a public case once it has 3+ reports or once they report it.
- Known small issue: the Docket subtitle for jurors ("You're on the jury · N jurors · Closes in…") truncates the time on narrow screens.

---
name: court-app-decisions
description: Key product decisions for The Group Chat Court (accounts, AI judge, invites)
metadata:
  type: project
---

The Group Chat Court uses email accounts on Newly Backend, with the AI judge on Newly AI (the "chat" model, dev). Social sign-in was removed (email only).
The jury alone decides guilt; the AI judge only writes the sentence. Votes are final, counts stay hidden until a person votes or voting closes, and unanswered stories stay sealed: all enforced by triggers and functions in migration `0007_court_rules`, so read counts through `api.case_tallies`, never from `votes`.
The other side can answer a summons on the web without the app (`routes/web.ts`). Voting still needs the app. Appeals were replaced by one jury-requested resentencing.
Sassy, Rude and Lighthearted judges are one-time purchases (`court/judges.ts`), on sale only once the store keys listed in `env.ts` are set. Store links for "Get the app" go in `court/links.ts`.
**Why:** the user asked for each of these in their feature briefs.
**How to apply:** keep new judges on the same safety rules in `court/sentence.ts`; never let the AI choose who is guilty.

Contact email for the website and store listing (from the owner; a dedicated app inbox, not her personal one): misslilamist@gmail.com. Website lives in website/ (home, /support, /privacy with terms); not published as of 2026-12-27.

GitHub sync: linked to StarrHausLabs/Group_Chat_Court. On 2026-12-27 main (built on GitHub) was merged over dev. Main's public cases, deadlines, blocking and Case of the Day replaced dev's earlier versions. Migration 0008_undo_dev_court_tables removes dev's old columns and tables so that main's migrations (journal idx 9-11) apply on top.

- Bundle ID: iOS bundleIdentifier and Android package are both `com.starrhauslabs.groupchatcourt` (chosen by the user 2026-12-27). Permanent once the app exists in App Store Connect; never change it.

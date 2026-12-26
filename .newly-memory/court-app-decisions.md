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

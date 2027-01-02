---
name: court-app-decisions
description: "Key product decisions for Mountain v. Molehill, formerly The Group Chat Court (accounts, AI judge, invites, name)"
metadata:
  node_type: memory
  type: project
  originSessionId: 31879a74-0592-47e8-90eb-cf6e137e60a3
  modified: 2027-01-02T01:39:49.067Z
---

The app uses email accounts on Newly Backend, with the AI judge on Newly AI (the "chat" model, dev). Social sign-in was removed (email only).
The jury alone decides guilt; the AI judge only writes the sentence. Votes are final, counts stay hidden until a person votes or voting closes, and unanswered stories stay sealed: all enforced by triggers and functions in migration `0007_court_rules`, so read counts through `api.case_tallies`, never from `votes`.
The other side can answer a summons on the web without the app (`routes/web.ts`). Voting still needs the app. Appeals were replaced by one jury-requested resentencing.
Judge lineup (user's list, 2026-12-28; Lighthearted removed, old cases read as The Judge): The Judge (free), Sassy, Rude, Disappointed Mom, Southern Grandma live; HR Manager, Reality Reunion Host, Medieval King, Sports Announcer, Overly Calm Therapist built but hidden behind an admin switch (moderation screen, `judge_settings` table). All $0.99 one-time purchases via expo-iap with product ids `judge_<id>` (`court/judges.ts`), on sale only once the store keys listed in `env.ts` are set and the store returns a price. Serious cases get no sentence and are hidden for review. Store links for "Get the app" go in `court/links.ts`.
**Why:** the user asked for each of these in their feature briefs.
**How to apply:** keep new judges on the same safety rules in `court/sentence.ts`; never let the AI choose who is guilty.

Jury-decides rule (user, 2026-12-29, overrides everything earlier): the verdict comes only from counting jurors' final votes in SQL; a tie or fewer than 3 votes is a hung jury with no AI call. The AI gets the finished verdict and writes only the sentence (or a peace order for "no one"). `followsVerdict` in sentence.ts rejects any reply that names a different guilty party or disputes the jury, retries up to 3 times, then uses a fallback. Wording everywhere: "The jury's verdict" / "The judge's sentence"; main line "Your friends decide who's guilty. The judge decides what they owe."; results order: "The jury has spoken", GUILTY, vote split, "The judge's sentence", plus a small "Sentences are written by AI" note.
**Why:** the user's explicit top-priority instruction. **How to apply:** never reintroduce "AI verdict" or "the judge rules" wording, in the app, website, emails or store text.

Style Shop (user request, paused 2026-12-29 until the jury fix was done): themes theme_drama/theme_midnight/theme_soft at $0.99 (lowered from $1.99 by the user, 2026-12-31) and card packs cards_tabloid/cards_news/cards_movie at $0.99, sold through RevenueCat (project proj42938488, iOS app appb298338975 "The Group Chat Court" since 2027-01-02, Android app54b9adaba4; products and entitlements already made). The iOS app app125abb52ff is no longer used: its bundle ID isn't available on her Apple account.

Contact email for the website and store listing (from the owner; a dedicated app inbox, not her personal one): mtnvmolehillcontact@yahoo.com. Website lives in website/ (home, /support, /privacy with terms); first published 2026-12-30. The Night court redesign with a separate /terms page (2026-12-30) waits for the owner's OK before publishing. The home page never mentions Ad-Free and says the mountain/molehill vote comes after a guilty vote.

GitHub sync: linked to StarrHausLabs/Group_Chat_Court. On 2026-12-27 main (built on GitHub) was merged over dev. Main's public cases, deadlines, blocking and Case of the Day replaced dev's earlier versions. Migration 0008_undo_dev_court_tables removes dev's old columns and tables so that main's migrations (journal idx 9-11) apply on top.

- Bundle ID (user, 2027-01-02, replaces the 2026-12-27 choice): iOS is `com.leahbailey.thegroupchatcourt`, Android package stays `com.starrhauslabs.groupchatcourt`. They differ on purpose; never make them match. See existing-app-store-listing.md.

- Style "Night Session" (the dark free look; earlier called Night Court) (user's 5 reference screens, 2026-12-28, replaces all earlier style notes): bg #0E0D10, cards #17151A, gold #FFC53D = side A, violet #AC92FF = side B, white text; headlines/percentages/verdicts in Barlow Condensed ExtraBold Italic, everything else Plus Jakarta Sans; no cartoons or emojis. Verdict = gavel strike, then GUILTY, then sentence (static under Reduce Motion).

- Name (user, 2026-12-28): full name "Mountain v. Molehill" (lowercase v with a period), home-screen name "Mtn v. Molehill" (expo.name), tagline "Petty drama. You're the jury." Icon is a gold #FFC53D "v." in Barlow Condensed ExtraBold Italic on #0E0D10; no mountains, hills, moles, gavels, blue or green. The old name stays only in the bundle ID, the GitHub repo name. Link scheme changed to `mountainvmolehill` at the user's request (2026-12-28). Never change either store ID without asking.

- Mountain or molehill (user, 2026-12-29): replaces Too Soft/Fair/Too Harsh and resentencing. After the final guilt vote (after The Flip) each juror makes one final mountain/molehill call; skipped for "No one is guilty"; results stay sealed in SQL until both votes are in; a tie counts as molehill; not counted in rankings. Mountain = firmer sentence, molehill = lighter and sillier. Stamps use the user's two images as-is (molehill smaller), never on open cases. Assumption stated to user: cases the jury found no one guilty get no stamp; guilty and hung cases do.
- Also built 2026-12-29: judge nicknames (20 chars, safety filter refuses real judges/celebrities, same personality), free juror avatar maker from original drawn parts (no photos), 6–8s Verdict Clip (autoplays once per case, Skip closes it, Reduce Motion shows last frame; exported video and GIF are silent).
**Why:** the user's feature brief. **How to apply:** keep these rules when touching voting, sentences or sharing.

Ads: feed ads, optional reward videos, and (2026-12-29, user asked) one 320x50 banner above the tab bar on the tab screens only, never on case, filing or sign-in screens. Ad-Free (user, 2026-12-30, replaces the one-time Remove Ads) is a $2.99/month RevenueCat subscription, `ad_free_monthly`, that hides the banner and feed ads; it and every "Remove ads" link stay hidden until the store returns the product. Google test ads until the user approves launch; the ads switch on the moderation screen starts off. AdMob needs Banner, Native advanced and Rewarded units for each platform.

AdMob iPhone IDs (user, 2026-12-30): saved in app.json (app ID, Release builds only, through plugins/with-ios-admob-app-id.js) and src/features/ads/utils/admob.ts (units). Real units are used only in a copy from the public App Store; preview and TestFlight stay on Google's test ads. Android IDs are still to come from the user: keep Google's test IDs there until then. The ads switch stays OFF.

Day Session and Court hours (user, 2026-12-30): the free look has Day Session (light: #F8F4EB, white cards, text #17131F, side B #5B2BE0, gold text #7A4F00, bright gold #FFC53D only as a fill) and Night Session (dark). Court hours = Auto (follows the phone's light/dark setting), Day, Night. Paid themes ignore it; share cards stay black and gold.
All purchases on RevenueCat (user, 2026-12-30): judges, styles, `ad_free_monthly` ($2.99/month, replaces Remove Ads) and `all_access` ($7.99 once, lowered from $9.99 by the user 2026-12-31: all judges, themes, card styles, NOT ad removal). expo-iap stays only to tell a public App Store copy from TestFlight.
Push (user, 2026-12-30): OneSignal, three kinds (verdict in, other side answered, summons expiring). Ask permission only after a vote or filing, never at launch.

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
- Jury Score (`court/rewards.ts`): voting, explaining a vote and showing up. Never points for agreeing with the majority. It decides ranks and the weekly race: public cases only, top 3 win a 7-day Court Pass. Keep the official rules in `rules.tsx`, including that the store's owner isn't a sponsor (Apple on iPhone, Google on Android). Never cash prizes.
- Court Pass (`court_passes`) opens every judge, theme and card style. It never removes ads. Sources: one rewarded ad (30 minutes, 2 a day), a top-3 week. A streak earns a badge, never a pass.
- All vibration goes through `src/lib/haptics.ts` so the one Vibration switch covers it.
- Every theme has a day and a night version, picked by Court hours.
- Cases with no `author_id` are written by the court and labeled that way. Never add fake votes.
- One person, one vote (`court/integrity.ts`): confirmed email, one vote per account and per phone, speed limits, suspicious accounts flagged to the owner. The how-votes-count section in `rules.tsx` has to match it.
- "Verified account" means a confirmed email. Never say or imply that a story is verified.
- "I think this is made up" (`story_flags`) moves a case out of public view and nothing more: the filer keeps it and friends can join. Once the owner restores it, flags can't hide it again.
- Anonymous cases show "Anonymous" to everyone. Only the owner can look up the account.
- Swearing (`STRONG`, `SPICY`, `ABUSE` in `court/safety.ts`): "damn", "shit", "pissed" and "lazy-ass" are fine in stories and comments, never aimed at a person. The F-word, "asshole", "bitch" and stronger are blocked everywhere. Titles, usernames and the judge's sentences stop at "damn", "hell" and "crap". Swearing alone never earns a strike. Hate, abuse and harassment never pass.
- Judges on sale: Standard (free); Sassy, Comedian, Harsh, Grandma, Hill Billy, Disappointed Mom and King at $1.99 each. `judge_trio` ($3.99) is only Sassy, Comedian and Harsh. The rest stay switched off in Admin until the owner turns them on. The harsh judge is "Harsh" everywhere people can see; only its code name and product ID stay `rude`. Judge Hill Billy is the smartest one on the porch: never mock country people.
- Style prices: every theme and share card style is $0.99 and `all_access` is $7.99. Keep All Access below the cost of buying the judge trio, other judges, themes and cards separately ($24.82). A theme or card style the store doesn't sell yet stays hidden (`inStore`).
- Every closed case names the jury's mood (`jury-mood.ts`): The Jury Has Spoken, Case Closed, Divided Court, Hung Jury. "Hung Jury" is only a tie or under 3 votes.
- A case is for "Friends only" or "Friends and the public". Both are described once, in `court/utils/juries.ts`, for the welcome screen and the filing form. Keep the website's wording the same.
- The welcome walkthrough (`features/welcome/utils/pages.ts`) is three pages: vote, file, fair and private. It shows to every new account and the first time anyone signs in on a phone, before the username, and again from Profile > Help > How it works. Update it when a step in the app changes.
- Later, not now: a permanent favorite judge, and a pop-up ad after 10 votes.
- Android matters as much as iPhone. Android's own dialogs hold 3 buttons at most, so pick lists go through `chooseOne()` (`src/lib/confirm.ts`), which opens `OptionSheet` there.
- The Android app never asks to read photos (`blockedPermissions` in `app.json`): Google Play rejects apps that ask without needing it. It only saves.
- Android ads stay empty until the owner's Android ad units go in `ANDROID_UNITS` (`admob.ts`) and her Android app ID replaces the test one in `app.json`.
- Google Play links to `/delete-account` and `/child-safety` on the website. Keep both pages up.
- Store listing words and form answers are in `metadata/google-play/`. Update them when what the app collects or does changes.
- The website and terms promise that a report which breaks the rules is hidden at once and a person looks within 24 hours. `court/reports.ts` does the hiding, so don't loosen it: Apple wants action within 24 hours.
- The app never asks for location. `plugins/with-onesignal-no-location.js` keeps OneSignal's location code out of both builds; keep it.
- The iPhone app never asks to track anyone: no `expo-tracking-transparency` and no `userTrackingUsageDescription` in `app.json`. Apple refuses a build that has the text while App Privacy says no tracking. Ads on iPhone are always non-personalized.
- Ad-Free is only offered while the Ads switch is on. The first App Store version goes out with ads off and without `ad_free_monthly`; both come in a later update.
- Admin only goes to an account with a confirmed email. An admin invite works once, for the address it was sent to; promoting someone needs their confirmed email too, and nobody can make themselves an admin. `backend/api-service/src/access/index.ts` enforces it; the app only shows the answer.
- When App AI does not answer, new posts are held, the owner gets one email every six hours with the error code (`alertCheckDown` in `court/safety.ts`), and a held username is checked again when its owner opens the app. Never let unchecked cases or comments through to get around an outage: fix App AI.
- A move to a screen behind a closed `Stack.Protected` guard does nothing, with no error. On any screen that opens while signed out (`reset-password`, `forgot-password`, legal pages), leave with `useSeat().start`, not `/`.
- Shared videos hold each card long enough to read (`court/utils/reading-time.ts`); don’t go back to a fixed length. The app buttons under Post it open `PostSheet`: preview, save to Photos, copy the caption, open that app. Posting straight into Instagram or Facebook stories needs a Meta app ID, and TikTok and Snapchat need their own developer approval.
- "Something’s missing: need more info" (`court/info.ts`, `case/[id].tsx`): a juror picks one preset, once per case, before voting. It is not a vote and never blocks one. Never free text, never on court-written cases, and the two sides see what was asked, not who asked. Each side can add up to 3 details while voting is open; they sit apart from the story and evidence, which never change. During The Flip the button, the added details and the share card stay hidden until they can’t give the other side away.
- Free theme previews last 2 minutes, once a day per theme (`style/utils/preview.ts`). A relaunch ends one early. When time is up the theme goes back and the bar offers to buy it. Card styles are only ever shown as pictures, never shared, until bought.
- Court calendar (`court/calendar.ts`): one theme a day for the Case of the Day, on the UTC clock, so theme names never contain a weekday. Names are our own, never a real show or court. The theme shows only when the case really fits it.
- Judge of the Week: one live paid judge, free for everyone to file with until Monday, midnight UTC. `/judges` returns it as `week`, never in `owned`, so it can still be bought. Judges change the voice, never the outcome.
- The aftermath (`court/aftermath.ts`, `case_details.kind`): after the verdict (or a hung jury) each side can add up to 3 updates: what happened next (`aftermath`) or new evidence (`late`). They never change the verdict; only an appeal does. While voting is open, each side can add 3 details, asked for or not. Everyone who voted hears about all of it. It goes through the same check as added details, and a held one pauses the case. Never for sentences marked serious. These pushes have their own switch.
- Juror recap (`/month`): a juror's own numbers for a calendar month. No username on the picture, no comparison with the crowd. Home offers last month's for the first 7 days, only with 5 or more votes, and "Not now" puts it away for good.
- "Too close to call" and "The aftermath" on Home stay hidden until real cases fill them. Never seed them.
- The court has 110 cases of its own (100 two-sided). Only two-sided ones are used.
- AI consent (`court/consent.ts`): nobody's writing reaches OpenAI before they agree, usernames and comments included. Every route that calls `screen()` on someone's text checks `ensureConsent` first and answers 428; the app sends through `withConsent()`. Profile > AI and privacy turns it off. When more is sent than the notice says, change `CONSENT_SCOPE` so everyone is asked again. The browser summons has its own two boxes, one for the rules and terms and one for OpenAI. `legal.tsx`, `rules.tsx` and the website's privacy page describe the same thing: keep them matching.
- The iPhone app never mentions Google Play or Android (Apple 2.3.10): shared wording takes the store from `src/lib/store-name.ts`.
- The rating request is the store's own prompt, once, after the fifth finished vote (`src/lib/rating.ts`). Never ask anything before it.
- iPhone and Android have different store IDs on purpose (owner, 2027-01-02): iOS `com.leahbailey.thegroupchatcourt` (existing listing, Apple ID 6852306105), Android `com.starrhauslabs.groupchatcourt`. Apple refuses the Android one on her account, so never switch iOS back. The iOS RevenueCat app is `appb298338975`; its public key in `app.json` and `court/purchases.ts` must match.

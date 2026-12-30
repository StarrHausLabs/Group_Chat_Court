# Mountain v. Molehill — design plan

## Ground
- **Subject:** petty everyday disputes (fries, leftovers, the thermostat, who texts first) put on trial.
- **Who:** friend groups, couples and roommates, 18–35, already arguing in a group chat.
- **Core action:** cast a jury vote on a case, then watch the court rule.
- **Moment of use:** evenings on the couch, thumb-scrolling, mid-argument, phone passed around a table. Short bursts, high drama, screenshots.

## Three directions
1. **Mahogany & brass:** dark wood brown, brass gold, engraved serif. Lost: reads as a law firm, too solemn for fries.
2. **Night Session neon:** black, hot coral, condensed caps. Lost: generic "Gen-Z app" look, no courtroom in it.
3. **Legal pad & rubber stamp (chosen):** canary legal-pad paper with blue ruled lines, navy ink, and the verdict as an inked rubber stamp. It is the actual stationery of a courtroom, it is funny, and a verdict card screenshot is unmistakable.

## Palette (tokens in src/global.css)
| Name | Light | Dark | Token |
|---|---|---|---|
| Legal pad | #F8EFA8 | — | `--background` (light) |
| Night docket | — | #141A2E | `--background` (dark) |
| Ink navy | #1C2550 | #F3E9A0 (pad ink in dark) | `--foreground`, `--accent` |
| Stamp red (guilty) | #C8302A | #F0574F | `--guilty` |
| Acquittal green | #1E7D52 | #4FC88E | `--innocent` |
| Ruled-line blue | #8FA9D6 | #3A4A78 | `--rule` |
| Both-wrong amber | #C27A12 | #F0A53A | `--split` |

Surfaces in light are a paler sheet (#FFF9D6) so cards read as torn-off pad pages.

## Type voice
- Case questions and the verdict headline: **New York serif** (fontFamily serif), bold, large — tabloid court reporter.
- Stamps (GUILTY / NOT GUILTY): SF Pro black weight, all caps, wide tracking, rotated −6°, in a double-ruled border.
- Case numbers and tallies: **SF Mono** ("CASE NO. 0412", "72%").
- Body: SF Pro.

## Imagery
No photographs: the content is the story. The visual material is the legal pad itself (a red margin rule, blue ruled lines) and the rubber stamp. Symbols from SF Symbols (`hammer.fill`, `scale.3d`, `person.3.fill`, `doc.text`).

## Shell
```
┌──────────────────────────────┐
│ (content scrolls under bar)  │
│                              │
│ ░░ Liquid glass tab bar ░░░░ │
│  ⚖ Court   📁 Docket   👤 Record │
└──────────────────────────────┘
```
Pushed screens (case courtroom, file a case, join) on a Stack with their own back chevron.

## Screens
**Court (first screen), version A — rejected:** greeting + stats + list of cases. Default look.

**Court, version B — kept:** today's case IS the screen.
```
 MOUNTAIN V. MOLEHILL        (mono, small)
 Today's case · Dec 26
 ┃ Am I wrong for refusing to     (serif 3xl, red margin rule at left)
 ┃ share my fries after he said
 ┃ he wasn't hungry?
 ┃ story excerpt…
 ┌ Guilty ┐ ┌ Not guilty ┐         2x2 verdict buttons, color-keyed
 ┌ Both wrong ┐ ┌ More evidence ┐
 [after vote → tally bars + stamped verdict card]
 ─────────
 File your own case  →   (ink button)
```

**Courtroom (case/[id]):** case no. in mono, serif question, plaintiff's statement on a pad sheet, defendant's statement (or "Awaiting the defense" + invite), jury box (vote buttons → tally bars with percentages, anonymous), the verdict card (stamp, % line, judge's reasoning, sentence), Appeal, Share verdict, Invite jurors (code + share).

**Docket:** "Join with a code" field at top, then my cases as pad-page cards with status stamp (OPEN / RULED), juror count.

**Record:** jury personality title in serif ("The Hanging Judge"), agreement-with-majority as a stamped number beside the label, guilty/not guilty split, recent votes list, sign out, delete account.

**File a case:** category chips (Dating, Marriage, Family, Roommates, Friends, Work, Money), question, your side, other party's name, anonymous toggle.

## Signature moment — "The gavel drops"
When the verdict arrives, the card shows THE COURT HAS RULED, then the rubber stamp slams down: it starts at 1.6× scale and transparent, rotated −14°, and lands at 1× / −6° in 200ms (ease-out), a heavy impact haptic on landing, then the success haptic and the percentage counts up. Trigger: vote on a case and call the verdict (or reveal today's verdict after voting).
Celebration: the first time you agree with the majority in a case, a one-time "Seated on the jury" note.

## Motion dial
`standard` — timing tokens only; the stamp is a tween, not a spring.

## Check
Would a generic voting app look like this? No: the pad paper, red margin rule, serif tabloid question and the inked stamp are courtroom-specific. Changed from plan v1: replaced a stat-tile header on Record with the personality title + stamped number.

**Unmistakable:** every verdict is a legal-pad page with a crooked red rubber stamp on it.

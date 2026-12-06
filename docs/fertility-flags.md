# Fertility flags, days open and the calving interval

Built 23 November 2026 (build spec step 6, feature F4). No database change. Code: `lib/fertility.ts` (the rules and both thresholds), `lib/fertility-copy.ts` (English and Kiswahili wording), the two kinds of item in "Needs your attention" on Home (`DashboardView`), and two lines in the Breeding tab of a cow's page (`CowDetailModal`). Tests: `tests/fertility.test.ts`.

Farmer plan and up (a trial included). Built from the breeding records the farmer already enters, so there is nothing new to type. Workers see the flags and the cow-page lines (they contain no money). On Starter, a cow that has calved shows one calm line in her Breeding tab naming the Farmer plan.

## What the farmer sees

In "Needs your attention", at most one item of each kind per cow (tap to open her page; snooze 3 days or dismiss, kept on the phone):

- **Not served:** "Malkia calved 104 days ago and has not been served. Watch for heat or ask your inseminator."
- **Repeat service:** "Malkia has been served 3 times without holding. Ask a vet to examine her."

In the Breeding tab of the cow's page, each shown only when the records allow it:

- "Days open: 104"
- "Last calving interval: 412 days"

The wording describes what the records show and suggests watching for heat, asking the inseminator, or asking a vet to examine her. It never names a diagnosis or a medicine.

## Rules (named constants in `lib/fertility.ts`, to be confirmed with a vet before the pilot)

- **Not served:** she calved `NOT_SERVED_DAYS` (90) or more days ago, is not recorded as pregnant, and has no insemination since that calving. A new insemination closes it.
- **Repeat service:** she has had `REPEAT_SERVICE_COUNT` (3) or more inseminations since her last calving and no positive pregnancy check. A positive pregnancy check closes it. A negative check does not.
- **Pregnant** means her profile says so, or a positive result (on a pregnancy check, or on the insemination itself) after her last calving that no later abortion cancels.
- **Left out:** a heifer that has never calved (and a cow whose calvings were never entered: there is nothing to count from), calves, bulls, and animals that are sold, dead or archived.
- **Days open** = days from her last calving to the insemination that led to a positive pregnancy check (the latest insemination before the check), or to today if she is not pregnant. Not shown when she is marked pregnant but no record says which insemination.
- **Calving interval** = days between her two most recent calvings. A stillbirth counts as a calving and an abortion does not, matching `planCalving`. Not shown with fewer than two calvings.
- Records dated after today are ignored.
- Flags are worked out from the records, so they close by themselves when the records change. There is no separate reminder to deduplicate against: the app has no heat or insemination follow-up reminders (its reminder kinds are vaccination, deworming, calving, dry-off, withdrawal, payments and statements).

## The demo farm

Cheyech calved 104 days ago and has not been served (not served). Amani calved 150 days ago and has been served three times without holding (repeat service). Neema, confirmed in calf, shows days open (78) and a calving interval (380 days) on her page.

## Breeding helper (added 6 December 2026, Phase 11)

Same plan (Farmer and up), same place ("Needs your attention" on Home, with snooze and dismiss), built from the same records. Both work from her latest insemination, heifers included, and are skipped when that service is already marked with a result or her profile says she is pregnant:

- **Watch for heat**: from day 16 to day 24 after the service, with no pregnancy check, calving or later service since. "Watch Zawadi for heat between 5 Dec and 11 Dec. If she comes on heat, the service did not hold: call your inseminator." Constants `HEAT_RETURN_FROM` (18), `HEAT_RETURN_TO` (24), `HEAT_WATCH_LEAD` (2).
- **Pregnancy check due**: from day 60 after the service until a check is recorded (up to day 150). Constants `CHECK_DUE_DAYS` (60), `CHECK_DUE_UNTIL` (150).
- **Which services hold** (a card at the top of Herd, Breeding): each inseminator or bull, as written in "sire or provider" (case and spaces ignored), with services, how many held and did not, and a rate once there are 3 known results (`MIN_RESULTS_FOR_RATE`); plus services per pregnancy for the farm. A service held when it was marked positive, a later pregnancy check was positive, or she calved 260 to 300 days later; it did not hold when it was marked negative, a later check was negative, or she was served again within 120 days; otherwise its result is unknown and not counted.

The thresholds are to be confirmed with a vet before the pilot, like the others. Calving and dry-off reminders already existed (`planProjection` in `lib/herd-care.ts`), so the helper does not repeat them. In the demo, Zawadi (served 19 days ago) shows the heat watch and Baraka (served 66 days ago) a check due.

## Not built

Sending a flag by SMS or phone notification (a later step), and any diagnosis.

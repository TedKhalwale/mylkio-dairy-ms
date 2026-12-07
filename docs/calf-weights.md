# Calf weights and weaning

Built 7 December 2026 (from the section 30 backlog). On **every plan**: these are records, and records are never locked. No database change, no outside account.

Code: `lib/calves.ts` (rules), `lib/calf-copy.ts` (English and Kiswahili), `components/herd/CalvesCard.tsx` (the card and the form). Tests: `tests/calves.test.ts`.

## Why

A heifer calf is the farm's next cow. Slow growth in the first months delays her first service and first milk. Weighing (a scale or a weigh band) and writing it down is the only way to see it in time.

## Recording

Herd, under the cow list, **Record weight or weaning**: the calf, the date (not in the future), a weight in kg, and/or "Weaned (taken off milk) on this date". At least one of weight or weaning is needed.

A weighing is saved as a health record of type `weighing` with `weightKg`; weaning as a health record of type `weaning`. Health records are already stored as JSON and **workers can record them**, so whoever weighs the calves can enter it. The health list and the cow's page show "Weight 61 kg" (and no "Medicine: N/A" line for weighings, weaning or mastitis tests).

## The card

For each animal with status "calf", youngest first:
- its age (days, then weeks from 10 weeks);
- the last weight and its date, and the average daily gain from the first weighing to the last, in grams a day;
- weaned on a date, or not weaned;
- "Lost 2 kg since the weighing before. Check on this calf, and ask your vet if it seems unwell.";
- "Not weighed in the last 30 days."

Weighings dated after today are ignored. A calf with no date of birth shows no age and is listed last.

## Not built

Target weights or growth curves by breed, feeding advice, changing the calf's status when it is weaned (the owner edits the cow as before), weighing adult cows on this card, and a chart of weights.

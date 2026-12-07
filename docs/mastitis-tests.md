# Mastitis test log (CMT)

Built 7 December 2026 (Phase 11). This is the last part of the milk-safety item; "milk safe to sell" and the medicine batch log came first (`medicines.md`). On **every plan**, because it is about milk safety. No database change, no outside account.

Code: `lib/mastitis.ts` (rules), `lib/mastitis-copy.ts` (English and Kiswahili), `components/herd/MastitisLogCard.tsx` (the card and the test form). Tests: `tests/mastitis.test.ts`.

## Why

Hidden (subclinical) mastitis cuts milk and raises the cell count before the milk looks wrong, and co-ops reject or penalise high-count milk. The California Mastitis Test is cheap and done at the cow side; writing results down shows which quarters keep coming back positive.

## Recording a test

Herd, Health, **Record a test**: the cow (milking cows first), the date (not in the future), and a score for each quarter (front left, front right, rear left, rear right): negative, trace, 1, 2 or 3. Optional notes. Workers can record tests, like any health record.

It is saved as a health record of type `mastitis_test` with a `cmt` field (a score per quarter). The farm's records are stored as JSON, so there is no new kind of record and no migration. The result shows in the health list and on the cow's page ("Rear left 2, front right trace").

## The log

- Each tested cow's latest result, positive cows first, then the most recent.
- Scores 1, 2 and 3 are positive: "Positive: talk to your vet about this cow." Trace is shown but not called positive.
- A quarter positive in the cow's last two tests is flagged ("Rear left positive in two tests in a row").
- Milking cows with no test in the last 30 days are listed by tag.
- Footer: a positive test is a sign to call the vet, not a diagnosis; Mylkio does not suggest treatment.

## Not built

Somatic cell counts from the co-op, reminders to test, keeping a positive quarter's milk out of the delivery figures, and any treatment advice.

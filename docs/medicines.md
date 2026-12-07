# Milk safe to sell, and the medicine batch log

Added 6 December 2026, Phase 11. On every plan, because it is about milk safety. No database change: the new fields are optional parts of a health record.

Why: antibiotic residues turn up in 10–29% of milk samples in Kenyan studies, and in one survey about 44% of veterinary drugs tested in central Kenya were of poor quality. Rejected milk and co-op penalties cost farmers directly.

## What changed

- **"Milk safe to sell from 27 Oct"**: every place that shows a withdrawal now gives the first day the milk can be sold. That is the day after the withdrawal end date (`milkSafeFrom` in `lib/medicines.ts`). This covers the Health tab banner, the treatment list, and the cow's page, where it reads "Do not sell her milk. It is safe to sell from …".
- **No suggested withdrawal period.** The form used to fill in 3 days. Now the box starts empty and is required once "milk withdrawal" is ticked. It says to copy the days from the medicine label or the vet: "Mylkio does not suggest a number."
- **Batch log on a treatment** (optional, shown once a medicine is named): batch number, expiry date, and where it was bought. If the medicine was given after its expiry date, the form warns the farmer to ask the vet whether the cow needs treating again.
- **"Medicines used"** (Herd, Health): each medicine and batch, with its expiry, where it was bought, how often it was used and on which cows. A batch is marked "Used after expiry" when any use came after its expiry date. A closing line says how to report a suspected fake or poor medicine to the Veterinary Medicines Directorate (keep the pack; give the batch and where it was bought).

## Not built

- A mastitis (CMT) test log: built 7 December 2026, see `mastitis-tests.md`.
- Any suggested withdrawal period, dose or medicine.
- Reporting to the Directorate from inside the app.

Code: `lib/medicines.ts`, `lib/medicine-copy.ts`, `components/herd/MedicineLogCard.tsx`, the treatment form in `components/herd/HealthModal.tsx`. Tests: `tests/medicines.test.ts`.

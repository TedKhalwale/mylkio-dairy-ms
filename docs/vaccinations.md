# Official animal ID and vaccinations by disease

Added 6 December 2026, Phase 11. On every plan. No database change: the new fields are optional parts of the cow and health records.

Why: Kenya's national FMD and PPR vaccination campaign (since January 2025) is tied to animal registration (KIAMIS, ANITRAC), and the 2026 FMD outbreaks ran into low vaccine coverage (6–20%). A farmer needs to see quickly which animals are covered and which boosters are late.

## What changed

- **Official animal ID** on the cow form: the government ID from her ear tag or registration, copied as written. It shows on her page, in the Health tab, and in the herd CSV. Mylkio does not link to or check KIAMIS or ANITRAC.
- **"Vaccine against"** on the health form when the type is Vaccination: FMD, LSD, anthrax, blackquarter, brucellosis, East Coast Fever (ITM), Rift Valley fever, or other. It defaults to what the vaccine name suggests. Older records are read from the vaccine name (`vaccineDisease` in `lib/vaccinations.ts`).
- **On the cow's page, Health tab:** her vaccinations by disease, with when each was last given and the booster date. The booster shows as "Booster due …", "Booster was due …" (overdue) or "No booster date recorded".
- **Herd, Health: "Vaccination status":** for each disease, how many of the current animals are up to date, which are overdue (by tag), how many have no booster date, and how many have no vaccination recorded. Sold, dead and archived animals are left out.

## Rules

- Only the latest vaccination per disease counts. Records dated in the future are ignored.
- **Mylkio sets no vaccine intervals.** "Up to date" means the next-due date entered (from the vet or the label) has not passed. That date already creates a reminder, as before.

## Not built

- Any link to KIAMIS or ANITRAC.
- Campaign dates.
- Suggested intervals or vaccines.

Code: `lib/vaccinations.ts`, `lib/vaccination-copy.ts`, `components/herd/VaccinationCards.tsx`, the cow and health forms. Tests: `tests/vaccinations.test.ts`.

# Mylkio — Dairy Farming Ecosystem

| | |
| --- | --- |
| Product | Mylkio |
| Company | VersalyLabs |
| Document | Product Strategy, Project Overview, Product Specification and As-Built Record |
| Version | 3.0 — 6 December 2026 |
| Primary market | Kenya |
| Tagline (working) | Smarter Dairy Farming. Made Simple. |
| Live site | https://mylkio-dairy-ms-mu.vercel.app |
| Code | https://github.com/TedKhalwale/mylkio-dairy-ms (branch `main` deploys to production on Vercel) |

**Revision note (v3.0).** The existing sections 1–31 preserve the November 2026 product specification and as-built engineering record. This revision adds the proposed ecosystem strategy in sections 32 onward: cooperative/SACCO services, marketplace, community, farm visits and professional connections, AI and cross-product integration with Dukaset. These are strategic proposals and must not be interpreted as features already implemented. Existing implementation status, technical details and known gaps remain as recorded in the as-built sections; verify them against the current repository and `docs/` before making engineering decisions. The company name is updated to VersalyLabs. v1.2 (24 October 2026) was a specification written before the build. All nine roadmap phases have since been built and released, plus three follow-ups (team logins, password reset by email, Kiswahili for the newest screens). This version keeps the product specification (sections 1–19, with an **As built** note under each module and a status mark where reality differs from the plan) and adds the as-built record of the system (sections 20–31): architecture, data and sync, accounts and roles, plans and billing, administration, website, vet guide, security, testing, operations, known gaps and a map of the detailed documents in `docs/`. When this document and a file in `docs/` disagree, the `docs/` file and the code are right; please correct this document.

---

## At a glance (6 December 2026)

| Area | State |
| --- | --- |
| Product | Live, in pilot-readiness. Invitation-only sign-up. No paying farmers are recorded in this document. |
| Roadmap | Phases 1–9 complete, with follow-ups: team logins, password reset by email, Kiswahili for the newest screens, SACCO and area groups (all three steps), and morning phone reminders. Released 6 December 2026: homepage redesign and app theme (#40), Money owed (#41), Feed cost (#42), free Starter with a 45-day trial and the VersalyLabs name (#43). Released 6–13 December 2026: the rest of Phase 11 that needs no outside account (#44–#56), the Murang'a pilot kit (#57) and the Admin trial-end control (#58). Remaining phases 10–17: section 41.2. |
| Stack | Next.js 16, React 19, TypeScript, Tailwind CSS 3, Neon Postgres 18 and Neon Auth (managed Better Auth), Vercel hosting, installable offline-first PWA. |
| Database | 20 migrations (0001–0020), all applied on the Neon `production` and `preview` branches; the latest, 0020 (Admin trial end), on 13 December 2026, after snapshot `before-0020-trial-end`. The app still connects as the database owner until the switch in `docs/function-only-role.md` is made. Region Frankfurt (`aws-eu-central-1`). |
| Tests | 747 automated tests in 66 files (Vitest, with in-memory Postgres via PGlite running the real migrations). `npm run build` and `npm run typecheck` pass. CI ("Validate") runs build, typecheck and tests on every pull request. |
| Languages | English and Kiswahili for the farmer's app screens. The website, Privacy/Terms, administration screens and the vet guide's clinical content are English only. |
| Needs a person, not code | Real-phone tests; lawyer review of Privacy and Terms; Data Protection registration; a veterinarian's review of the vet guide (still DRAFT and hidden from farmers); native-speaker review of Kiswahili; the switch to the function-only database login (`docs/function-only-role.md`); Neon Auth production email settings (own sender, application name, sign-out-on-reset); a real password-reset email and a real team invite tried end to end. |

---

## 1. Executive Summary

Mylkio is a mobile-first dairy farm management system for Kenyan dairy farmers who keep cows and sell milk to cooperatives, collection centres, traders, or individual customers. It replaces scattered notebooks, memory, and spreadsheets with simple daily records and useful reminders.

The product helps farmers answer five practical questions:
1. How much milk did my cows produce today, and which cows are producing more or less?
2. Which cows need attention—vaccination, treatment, pregnancy check, expected calving, or breeding?
3. How much milk have I sold, to whom, and what payments are still outstanding?
4. What does it cost to run the farm, and is the dairy operation profitable?
5. What should I do next?

**Core promise:** Know your cows, your milk, and your money—without complicated software.

**As built:** all five questions are answered in the app (Home, Milk, Herd, Sales, Finance). It works without internet, in English or Kiswahili, and a farm can give a manager or worker their own login with limited access.

## 2. Target Users and Jobs to Be Done

**Primary: small and medium dairy farmers**
- Own or manage approximately 1–50 dairy cattle, with the system able to support larger herds.
- Sell milk daily to one or more cooperatives/collection centres or to individual buyers, sometimes on credit or monthly settlement.
- Need simple, fast record entry on a phone, in English or Kiswahili.

**Secondary users**
- **Farm workers:** enter milk, health, breeding and reminders under controlled permissions. *Built* (Farm Pro, section 22).
- **Farm managers/owners:** review herd performance, sales, costs, and overdue actions. *Built.*
- **Veterinary professionals:** a farm can save its own vets (call, WhatsApp, send a symptom summary) and Farm Pro farms can see confirmed vets for their county. Vets have no login and no access to farm data. *Built as contacts, not as a vet portal.*
- **Mylkio staff (platform administrators):** manage accounts, payments, enquiries, the vet directory and website content. They see counts and account details, not farm records. *Built.*
- **Cooperatives and milk buyers:** potential future partner portal. *Not built, not required.*

**Problems to solve**
- Incomplete or inaccurate milk production records.
- Missed animal health, vaccination, breeding, or calving follow-ups.
- Confusion over deliveries, cooperative deductions, buyer balances, and delayed payments.
- Poor visibility into feed costs, other expenses, and actual earnings.
- Software that is too complex, data-hungry, or desktop-centric for daily farm use.

## 3. Product Principles

1. **Mobile-first and farmer-friendly:** large tap targets (44 px), clear labels, minimal typing, and a simple home screen.
2. **Daily tasks before complex analytics:** log milk in seconds; show what needs attention today.
3. **Kenyan context:** KSh, litres, Africa/Nairobi dates, cooperative settlements, cash/M-Pesa/bank/manual payment records, and English/Kiswahili.
4. **Works with weak connectivity:** offline capture and later sync, with visible sync status and conflict handling.
5. **Trustworthy numbers:** distinguish recorded amounts from estimates; balances are calculated from ledger records, never from an editable total; mistakes are voided with a reason, not deleted.
6. **Privacy by default:** separate farms and users, least-privilege permissions, and consent for sharing.
7. **Progressive complexity:** simple setup for one farmer, optional advanced tools as the farm grows.

## 4. Product Scope and Priorities

### MVP (six non-negotiable jobs): all built

1. Add cows quickly, without requiring the entire herd before first use.
2. Log total farm milk by default, with optional cow-level logging on the same screen.
3. See important cow-care dates: vaccinations, deworming, treatment/withdrawal, pregnancy checks, calving, and dry-off.
4. Record cooperative deliveries, adjustments, expected settlements, receipts, and balances.
5. Record household deliveries, monthly bills, receipts, and outstanding balances.
6. Run all daily workflows offline and synchronize reliably later.

MVP essentials: bilingual English/Kiswahili daily UI; dashboard; farm/cow registry; two lightweight sales ledgers; consolidated date-based reminders; manual payment recording; mobile-first PWA; core reports; secure farm separation. A milk record never requires a cow profile.

### Original "Phase 2 (after farmer validation)" list: status

| Item | Status |
| --- | --- |
| Expenses and profitability view | **Built** (Finance screen, expense categories, period switch, billed vs received kept separate) |
| Worker/team management | **Built** (Farm Pro: owner plus five managers/workers, invitations, roles) |
| Richer reporting and exports | **Built in part**: CSV for milk, deliveries, expenses and herd; JSON full backup and restore; printable statements and bills. PDF is "print, then save as PDF". |
| Advanced invoices, recurring billing automation | Household monthly bills with numbering are built; recurring automation is not |
| Feed stock/planning; calf growth and detailed lactation analytics | Not built |
| Cooperative bulk admin dashboard, branded group onboarding | Not built (waits for partner demand) |
| SMS/WhatsApp delivery | Not automated. Share buttons open WhatsApp with a pre-written message; nothing is sent on the farmer's behalf |

### Future/optional (still not built)

Cooperative data integrations, automated M-Pesa collection/reconciliation (the manual ledger is ready to receive it), route optimization, advanced genetics, sensors/IoT, loans, insurance, AI insights (including AI photo reading for the vet guide), and full accounting. No promise of financial services, automatic payments, or custom cooperative software in v1.

## 5. Functional Modules

### 5.1 Farm Setup and Onboarding
- Create farm: name, county, optional sub-county, contact details, preferred language, and currency (KSh).
- Add first cows, buyers, and opening balances. Quick-start with herd totals is supported; milk can be logged before any cow exists.
- Demo/sample data and contextual help.

**As built:**
- **Sign-up is invitation-only during the pilot.** A farm can be created only with a code from the `SIGNUP_INVITE_CODES` setting (remove a code to revoke it). Codes should be long and random; wrong tries are limited (8 per account and 30 per network address in 15 minutes, see section 22).
- Sign-up form: name, phone (M-Pesa), farm name, county, sub-county, email, password (12 or more characters), plan choice, agreement to Terms and Privacy. Every new farm gets a **45-day free trial** with the full Farmer feature set (14 days until 6 December 2026), and starts clean with no demo data. A Starter farm stays free after its trial.
- **"Explore the demo farm"** on the sign-in box opens a local-only sample farm (Green Hills Dairy Farm, Nakuru) with a full previous month of deliveries, a statement and bills. Demo data never leaves the phone.
- **Language switch (EN / SW)** is on the sign-in box and in the app header.
- Email verification at sign-up is **off** for the pilot (Neon's shared sender supports codes, not links, and the app has no code-entry screen). Password reset by email is on (section 21).
- Setup is resumable: sign-up details are kept on the device until the account has a session, then the farm is created. A person who joins a team skips farm creation (section 22).

### 5.2 Herd / Cow Registry
Each cow profile includes ear tag/name, photo(s), breed, sex, date of birth or approximate age, acquisition, status (lactating, dry, heifer, calf, pregnant, sick, sold, deceased, archived; attributes may overlap), parentage, calving count, notes, and a timeline of milk, health and breeding events. A cow can be archived or sold without losing history.

**As built:**
- Herd screen with search, status filters (all, lactating, dry, pregnant, sick, calves) and four tabs (Registry, Health, Breeding, Vet guide); cow detail with a production chart, health and breeding history.
- **Photos are shrunk on the phone** before saving (longest edge 960 px, JPEG, about 90 KB, camera rotation respected, up to 6 per cow). A "Shrink photos" button handles photos saved before this existed.
- Worker logins can look at cows but not add, edit or remove them (section 22).
- Herd size against the plan (5 / 25 / unlimited cows) is a guide, not a lock; administrators see farms over their plan.

### 5.3 Milk Production
- Single entry screen: log total farm milk (default) or by cow. Date defaults to today (Africa/Nairobi); AM/PM optional. After 10 cows are added the app gently suggests per-cow logging.
- Never double counts: farm-total and cow-level entries for the same milk are reconciled.

**As built (`lib/milk.ts`):**
- Each date has **one counted total**. A day-total entry covers the whole day; otherwise AM + PM with one counted entry per session. Saving into an overlap forces a choice: replace the earlier record (it is voided, linked to its replacement, and kept in history) or change the date/session. Storage refuses an unresolved overlap.
- Overlaps already in data (legacy or merges) are not added together: the newest counts, the date is flagged and the uncounted litres listed.
- 7-day average, change vs the previous 7 days, top producer and per-cow average use counted records only, averaged per recorded day. Only lactating cows appear in cow-level entry; cows under a milk withdrawal are flagged there.
- Milk records are append-only: the only change after saving is a void.
- **Milk drop alerts and the weekly cow ranking** (Farmer plan and up; only for farms that log milk per cow; workers see them). A "Needs your attention" item when a lactating cow's last 3 recorded days are 25% or more below her 7 recorded days before (never from farm-total records; skipped within 14 days of calving or with a dry-off reminder due within 30 days; it closes by itself when she is back within 10%; snooze and dismiss are kept on the phone). The Milk screen lists "Your cows this week" with an up, down or level mark. Thresholds are named constants to confirm with a vet before the pilot. See `docs/milk-drop.md`.
- **Produced vs sold** (all plans; owner and manager): Home shows "Produced 120 L · Sold 96 L · 24 L not sold" under Milk sold today, and the Milk screen shows the same for today, this month and last month. Sold is litres delivered (accepted plus rejected) from deliveries that are not voided; not sold is shown only where milk is recorded; more sold than recorded asks the farmer to check the milk record. Tapping the not-sold figure opens an optional split (home use, calves, spoiled, other), stored as a `milkUse` record per day that never changes produced or sold. See `docs/produced-vs-sold.md`.

### 5.4 Buyers, Sales, and Deliveries
Two lightweight ledgers: **cooperative deliveries** and **household customers**.

**As built:**
- **Buyers:** cooperatives and households (and other direct customers). Co-op buyers carry a member/supplier number and collection centre. A buyer with ledger history cannot be deleted.
- **Deliveries:** litres delivered, litres rejected (with reason), rate (historical rates preserved on each record), slip number. Charge = accepted litres × rate ± explicit adjustments. Rejected litres are never billed. Money taken at delivery becomes exactly one linked receipt.
- **Cooperative monthly statements:** entered as printed: statement number and period, accepted litres, rate, bonus, and each deduction as its own line (transport, feed advance, AI service, share contribution, loan, vet). The form **reconciles against the farm's own records** ("You recorded 985 L; the statement shows 970 L"). A statement is the authority for its period (one adjustment line brings recorded charges to the net payout); one active statement per co-op per period, enforced on the phone and on the server.
- **Household monthly bills:** pick customer and month; unbilled deliveries become a numbered bill (for example `B202610-001`) due 7 days after month end. A delivery can sit on only one active bill (enforced on the phone and by the server, so two phones billing offline cannot double bill). Voiding a bill releases its deliveries.
- **Payment allocations:** a payment can be applied to open statements/bills when recorded or later ("Allocate"), split across several items, never beyond what the payment has left or the item still owes. Unlinked money still reduces the buyer's balance.
- **Buyer account statements** for any month: balance brought forward, each delivery/adjustment/receipt with a running balance, totals. Bills and statements are printable (print stylesheet prints only the document).
- Household delivery calendar with skipped days (Sales, Bills; `docs/delivery-calendar.md`) and an undo button for an allocation (`docs/undo-allocation.md`), built 7 December 2026.
- Not built: sharing statements by SMS.

### 5.5 Payments and Financial Records
- Manual receipt recording; cash, M-Pesa (manual reference only), bank, other. Partial and advance payments. Billed/expected amounts are kept apart from cash received.

**As built (`lib/ledger.ts`):**
- **Buyer balance = opening balance + charges − receipts**, always calculated, never a stored editable total. Positive means the buyer owes the farm; negative means an advance is held.
- Deliveries, payments, bills, statements and milk records are **voided with a reason**, never deleted; voiding a delivery also voids the receipt taken with it.
- Duplicate-reference warnings (same M-Pesa/bank reference, ignoring case and spaces) and likely-duplicate flags (same buyer, date and amount).
- Explicit reporting periods (today, this month, last month, all time) on Home, Sales and Finance. A one-time **legacy ledger migration** reproduced old balances through an opening balance.
- No M-Pesa API, no STK push, no storage of PINs.

### 5.6 Health, Vaccination, and Treatment
- Record symptoms, illness, vet visits, diagnoses (as entered), treatments, medicines, cost, outcome; vaccinations with next due dates; withdrawal periods as entered by a vet or product label. Mylkio is a record-keeping tool, not veterinary advice.

**As built (`lib/herd-care.ts`):**
- **Milk withdrawal is worked out from dates**: active from the treatment date through its end date inclusive, then ended. Home, Herd, the cow page and the milk-entry warning all use the same rule; a passed withdrawal reminder leaves the list by itself.
- **Save a symptom check to the cow's record** adds a "Health check" entry (signs, guide result, what the signs fit, worded as a check, never a diagnosis; no medicine, no withdrawal) and a follow-up reminder.
- Not built: suggesting a withdrawal period from a medicine (the farmer or vet enters the days).
- **Fertility flags** (Farmer plan and up): "Not served" (calved 90 or more days ago, not recorded as pregnant, no insemination since) and "Repeat service" (3 or more inseminations since the last calving, no positive pregnancy check) appear in "Needs your attention"; a new insemination or a positive pregnancy check closes them. The Breeding tab of a cow's page shows "Days open" and "Last calving interval" where the records allow. Built from existing breeding records, never a diagnosis; thresholds are named constants to confirm with a vet before the pilot. See `docs/fertility-flags.md`.

### 5.7 Breeding, Pregnancy, and Calving
**As built:**
- Heat/insemination, pregnancy checks, calving outcomes. **`planCalving` shows "When you save" before anything is stored.** Live birth: dam becomes lactating, calving count +1, expected date cleared, a calf record is created per live birth (tag automatic or typed, sex, dam, sire taken from her latest insemination); twins supported. Stillbirth counts as a calving but adds no calf; abortion ends the pregnancy without counting a calving.
- A calf tag already in use is refused before anything is saved (the whole calving is one all-or-nothing sync group).
- A positive/pending pregnancy with an expected date sets a **calving reminder and a "plan to dry her off" reminder about 60 days earlier**; earlier ones for that cow are closed so a corrected date never leaves two. After a calving, a retained-afterbirth check is set for the next day.
- Dates are estimates with the assumption shown, not guarantees.

### 5.8 Tasks and Notifications
- Consequential, date-based reminders only: vaccination, deworming, calving, dry-off, heat/insemination follow-up, withdrawal ending, household payment due, expected cooperative statement/payment. FMD, LSD and deworming intervals are editable examples, never automatic medical schedules.
- One consolidated in-app Today feed with dismiss/snooze; no generic nudges.

**As built:** reminders live on Home and in the cow timeline, deduplicated per event. **Phone reminders** (every plan): one morning notification of the reminders due today or overdue, turned on per phone in Settings (`docs/phone-reminders.md`). No SMS or WhatsApp messages are sent. Administrators send billing follow-ups themselves from a prepared list (section 23).

### 5.9 Reporting and Analytics
**As built:** Home dashboard (today's milk, sold, cash received, outstanding balances, reminders, recent activity), Milk history and totals, Sales and buyer statements, Finance (revenue, expenses, surplus by period), Herd lists. CSV exports (milk, deliveries, expenses, herd; formula-injection safe), a full JSON backup and restore, and printable statements and bills. Estimates are never labelled as actuals. **Weekly owner summary and farm report** (Farm Pro and Custom; owner and manager): a Home card "Last week on your farm" (Monday to Sunday, Nairobi) with milk produced and its change, sold and not sold, billed and received, buyers owing, overdue reminders and who recorded what, shared by the owner on WhatsApp (never sent for them); and in Settings a one-page A4 farm report with a 12-month table (a dash for months with no records), the herd today, buyers by type and months of continuous milk records, footed "Not audited or verified by Mylkio" (`docs/weekly-summary-and-farm-report.md`). "Who recorded what" uses a name stamped on each milk, health and breeding record when it is saved (the phone's copy does not carry the server's `updated_by`), so it counts only records saved from now on. **Cost per litre** (Farmer plan and up; owner and manager) sits at the top of Finance for this month or last month: expenses divided by counted litres produced, set against the price billed for accepted litres and the feed share of costs, shown only with at least 14 days of milk and an expense, and worded "about" (`docs/cost-per-litre.md`).

## 6. Main Application Pages / Navigation

**As built:** bottom navigation on phones, sidebar on larger screens: **Home, Milk, Herd, Sales, Finance, Community, Settings** (Community is Farm Pro and Custom; other plans see one calm line there). Platform administrators additionally see an **Admin** screen. Navigation is role-aware: a worker sees only what the server lets them read (no Sales or Finance).

| Page | Purpose / key UI |
| --- | --- |
| Home | Today's milk, sales, cash received, plan/payment notice, reminders, quick actions |
| Milk | Fast entry (farm total or by cow), history, corrections, reconciliation flags, CSV |
| Herd | Searchable animals, cow profile, health and breeding events, Vet guide, finding a vet |
| Sales | Co-op deliveries, statements, household bills, payments and allocations, buyer account statements |
| Finance | Expenses by category, period summary, billed vs received |
| Settings | Farm profile, language, plan and payment status, Your team (owner), backup and storage, export/restore, legacy import |
| Admin (staff only) | Overview, Accounts and billing, Enquiries, Vet directory, Website (section 23) |
| `/reset-password` | Page opened by the emailed reset link |
| `/privacy`, `/terms` | Legal pages, linked from the footer, sign-up and contact form |
| `/` (signed out) | Marketing website |

Home has quick-action tiles (Record milk, Receive payment, Add cow); the other entry forms (delivery, health event, breeding event, expense) open from their own screens.

## 7. Dashboard Specification

Top cards: today's milk (and change vs recent average where data exists), milk sold today (litres and KSh), payments received, outstanding buyer balances. Secondary widgets: milk trend, top producers and notable drops (cow-level logging only), upcoming health/vaccination/calving reminders, recent deliveries and receipts, empty-state guidance.

**As built:** the cards use explicit periods and counted records only (the old hard-coded figures were removed in Phase 3). The paid plan notice shows only when something needs attention (trial ending, ended, payment due or late, cancelled) and always says the records are safe.

## 8. Key User Workflows

- **A. First-time farmer:** sign up with an invitation code, choose a plan (45-day trial; Starter is free), land on Home, record the first farm-total milk without adding cows.
- **B. Daily milk recording:** Milk, enter litres by farm total or cow, saved on the device at once, uploaded when a connection exists.
- **C. Cooperative payment cycle:** daily deliveries, then at statement time enter the co-op's figures; the form compares them with the farm's records and shows discrepancies; record the payment and allocate it.
- **D. Vaccination follow-up:** log it, enter the vet's next due date, get the reminder, complete it and keep history.
- **E. Direct customer monthly billing:** record daily deliveries, create the monthly bill, print or share it, record partial/full payment.
- **F. Adding a team member (new):** owner creates an invitation, shares the link on WhatsApp; the person signs up with the code and joins the farm in the chosen role.
- **G. Forgotten password (new):** Forgot your password, enter email, open the emailed link (one use, 15 minutes), set a new password.

## 9. Roles and Permissions

| Role | Capabilities (as built) |
| --- | --- |
| **Owner** | Everything: money, cows, plan and payments to Mylkio, the team, backup and export. One owner per farm (cannot be removed or demoted). |
| **Manager** | Everything operational including money; farm profile; backup and export. Cannot manage the plan, payments to Mylkio or the team. |
| **Worker** | Reads and writes milk, cow health, breeding and reminders. Looks at cows and the farm profile only. **Never sees money** (buyers, deliveries, bills, statements, payments, expenses). No backup/export. |
| **Advisor** | Reserved in the database, no access, not offered in the app. |
| **Platform administrator** | Mylkio staff. Separate from farm roles. See section 23. |

Each farm's data is isolated; access to one farm never implies access to another. The **server and database decide** permissions; screens only mirror them (section 22).

## 10. Data Model (as built)

The final design differs from the original suggestion: farm records are stored one row per record in a generic store rather than one table per entity, and the detailed fields live in a JSON payload that the server validates.

- **Identity and farms:** `profiles` (with role `super_admin` for staff), `farms`, `farm_memberships` (owner/manager/worker/advisor), `farm_invites` (hashed codes), `subscriptions`, `audit_logs`.
- **Farm records:** `farm_records` — farm, bucket (cows, milk, milkUse, buyers, deliveries, payments, statements, bills, allocations, health, breeding, expenses, reminders, farm), record id, `version`, `change_seq`, `deleted` (tombstone), `updated_by`, data. `sync_operations` stores every applied operation id.
- **Commercial:** `subscription_payments` (manual ledger with voids), `account_notes`, `leads` (website enquiries), `account_activity`.
- **Vets:** `farm_vet_contacts`, `vet_providers` (shared directory with a confirm-by-phone queue).
- **Website:** `site_content` and `site_content_history`.
- **Migrations:** `schema_migrations`. Neon Auth keeps users and sessions in its own `neon_auth` schema; farm tables hold the auth user id as plain text with no foreign key into it.

Design rules kept: stable client-generated ids; farm id on every record; creator/editor and timestamps; decimal-safe money; soft deletion by void or tombstone; historical price snapshots on transactions; cash receipts are never counted as new sales.

## 11. Nonfunctional Requirements (and how they are met)

**UX and accessibility**
- Responsive from small Android phones (checked at 320 px) to desktop. Pop-ups open as bottom sheets on phones. 16 px inputs so phones do not zoom. Buttons never wrap. One warm ivory/charcoal/sage colour family across website and app, with one shared easing for hover motion; effects apply only to real pointers and respect reduced-motion settings.
- English and Kiswahili for the farmer's screens (section 24).

**Offline and synchronization** — see section 20. Visible states: "saved on this device", syncing, synced, needs attention, with a waiting count; a red notice if the phone cannot save.

**Security and privacy** — see section 25.

**Reliability and testing** — see section 27.

## 12. Example Demo Farm

Green Hills Dairy Farm, Nakuru County (fictional). Eight cows with overlapping statuses; Baraka Dairy Cooperative, two household buyers and a café; a full previous month of daily deliveries with two rejections, a co-op statement with itemised deductions, a household customer's unbilled deliveries and an unlinked part-payment; a missed vaccination, upcoming calving and an expired withdrawal. The demo runs entirely on the phone (storage namespace `mylkio_demo_v3_`).

## 13. Development Roadmap: what was planned vs what was built

The v1.2 roadmap (Phases 0–5) was replaced during the build by a nine-phase delivery plan. Both are shown so the history is clear.

| # | Built phase | What it delivered | Detail |
| --- | --- | --- | --- |
| 0 | Validation | Not done in the product. Farmer interviews and the pilot remain a business task. | — |
| 1 | Release foundation | Baseline, CI, branch-per-change releases, Vercel preview checks | `docs/release-and-migration.md` |
| 2 | Backend and security | Server-only API, same-origin checks, Zod validation, membership checks, audit log; moved from Supabase to **Neon** (8 Nov 2026); per-record cloud sync with an outbox, idempotent retries and conflict review; legacy-data import | `docs/phase-2-backend.md`, `docs/neon-backend.md`, `docs/per-record-sync.md` |
| 3 | Correct records and calculations | Nairobi dates, one-counted-total milk rule, ledger-based balances, voids, duplicate warnings, legacy balance migration | `docs/phase-3-records-and-calculations.md` |
| 4 | Sales workflows | Co-op statements with reconciliation, household bills, allocations, buyer statements, printing | `docs/phase-4-sales-workflows.md` |
| 5 | Herd-care workflows | Date-based withdrawal, planned calving, calf records, dry-off reminders, saving symptom checks | `docs/phase-5-herd-care.md`; vet guide: `docs/vet-and-illness-feature.md` |
| 6 | Offline reliability | IndexedDB storage, photo shrinking, backup/restore fixes, "Backup and storage" card, offline-open guarantee | `docs/phase-6-offline.md` |
| 7 | Interface refinement | One colour family, shared styles, bottom-sheet forms, no wrapping, tablet layout | `docs/phase-7-interface.md` |
| 8 | Website and commercial administration | Manual payment ledger, billing states, administrator follow-up board, Privacy and Terms, SEO and share picture | `docs/phase-8-commercial.md` |
| 9 | Validate and release | Security and privacy review, Content-Security-Policy, load test, backups finding, phone test script, release checklist and rollback | `docs/phase-9-release.md` |
| + | Website manager | Administrators edit contact details, prices, testimonials and FAQs (migration 0007) | `docs/site-content.md` |
| + | Team logins | Several logins per farm with roles and invitations (migration 0008) | `docs/team-logins.md` |
| + | Password reset | Forgot-password flow by email | `docs/password-reset.md` |
| + | Kiswahili for newest screens | Plan and payment, storage, cloud saving, vet contacts, sign-in, team, reset | `docs/kiswahili.md` |
| + | Visual polish | Holstein homepage photo, larger hero heading, premium hover motion, consistent section spacing | in this document, section 26 |

## 14. Commercialization Strategy

Positioning: “Know your cows, your milk, and who owes you—in one simple place, even offline.” Initial customer: independent Kenyan dairy farmers who sell to cooperatives, households, or both. Distribution: referrals, cooperatives, vets, agrovets, farmer groups, on-farm demos and WhatsApp.

**Pricing as built (monthly, KSh; changed 16 November 2026; administrators can change the amounts, section 23):**

| Plan | Price | Herd guide | Includes |
| --- | --- | --- | --- |
| Starter | Free (KSh 700 until 6 December 2026) | up to 5 cows | Everything in the core app, emergency-signs guide, seasonal calendar |
| Farmer | 1,300 | up to 25 cows | Starter plus the symptom checker (hidden until a vet approves the guide) |
| Farm Pro | 2,800 | no limit | Farmer plus the vet finder and **team logins** (owner plus five managers/workers) |
| Custom | quoted per farm | no limit | Every Farm Pro feature; price, note and team size agreed per farm and set by an administrator. Never chosen at sign-up: the website and sign-up box show "Talk to us" |

**Plan features (as built, `lib/plans.ts`; one flag per feature).** Starter records, Farmer explains, Farm Pro oversees.

| Feature | Starter | Farmer | Farm Pro and Custom | Built? |
| --- | --- | --- | --- | --- |
| Core app: herd, milk, sales, payments, finance, reminders, offline, export | Yes | Yes | Yes | Yes |
| Emergency-signs guide, seasonal calendar, My vets | Yes | Yes | Yes | Yes |
| Produced vs sold | Yes | Yes | Yes | Yes (migration 0010) |
| Reminders as phone notifications | Yes | Yes | Yes | Yes (migration 0015) |
| Symptom checker | No | Yes | Yes | Built; hidden until a vet approves it |
| Cost per litre | No | Yes | Yes | Yes |
| Milk drop alert and cow ranking | No | Yes | Yes | Yes |
| Fertility flags | No | Yes | Yes | Yes |
| Reminders by SMS | No | Yes | Yes | Not yet |
| Vets near you, team logins | No | No | Yes | Yes |
| Weekly owner summary | No | No | Yes | Yes |
| Farm report for a bank or SACCO | No | No | Yes | Yes |
| Community: SACCO and area groups with a discussion (step 1) and outbreak reports (step 2, closed on live farms until a vet approves the guide) | No | No | Yes | Steps 1 and 2 live; step 3 (moderation, official alerts) built, needs migration 0014 |

The trial keeps the Farmer set. When a trial has ended, a payment is over 7 days late or the plan is cancelled, every paid extra pauses and the farm falls back to the Starter set; records stay readable and exportable. A feature the plan lacks shows one calm line where it would appear ("Cost per litre is part of the Farmer plan." with a link to Settings), never a pop-up. Plan descriptions on the website, sign-up box and Settings are generated from the same table and mark a feature "coming soon" until its screen is built (`FEATURES_COMING_SOON`, removed one by one as each ships), and the symptom checker "coming after vet review" until a vet approves it.

A **45-day free trial** (14 days until 6 December 2026) gives every new farm the Farmer features; a Starter farm then stays on the free Starter plan. Annual (10 months' price for 12) and quarterly options from the original hypothesis are **not built**: billing is monthly and recorded by hand. Pricing remains a validation hypothesis, not a validated willingness to pay. A saved price applies only to new subscriptions and plan changes; nobody is re-billed.

Cooperative partnership ideas (group onboarding days, co-branding, referral reward, aggregate dashboard, volume pricing after about 50 paying farmers) are **not built** and stay conditional on partner demand and farmer consent. Do not promise guaranteed yield or profits.

## 15. Launch Metrics

Onboarding completion, time to first milk record, weekly active farms and milk-recording days, farmers logging milk on at least 5 days a week, sales/payment records per farm, reminder completion, support requests and resolution time, trial-to-paid conversion, churn, referrals, revenue per farm, sync failure and duplicate rates.

**As built:** the administrator **usage screen** reports who is using the app now and active in 24 hours, 7 days and 30 days (as at any chosen moment), accounts by plan and status, sign-ups per day, monthly value, and money received per month. Activity records only that an account made a request (at most one row per five minutes), never what it did, and is deleted after about six months. Product analytics beyond this (time to first milk, reminder completion) are not collected.

## 16. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Farmers find entry tedious | Bulk entry, defaults, simple onboarding, field usability tests |
| Inconsistent connectivity | Offline-first logging, explicit sync status, retries |
| Incorrect balances undermine trust | Ledger-calculated balances, voids not deletes, audit trail, reconciliation, tests |
| Health information read as medical advice | Sourced, plain-language "fits" wording, disclaimers, DRAFT gate until a vet approves, no medicines or doses |
| Limited willingness to pay | Pilot interviews, tier testing, clear ROI |
| Too many features at launch | Strict MVP scope, defer cooperative portal and AI |
| Shared devices and privacy | Session controls, per-role access, minimal personal data |
| **Data loss (new)** | Phones keep their own copy and a downloadable backup; Neon history is only 6 hours and there are no snapshots (section 28) |
| **Database owner connection (new)** | Isolation rests on server checks plus SQL membership checks, not row-level security; keep `DATABASE_URL` only in Vercel (section 25) |

## 17. MVP Acceptance Checklist: build status

"Built" means the behaviour exists and is covered by automated tests and/or a browser check. **No item is signed off by a real pilot farmer yet**; that is the next step.

| # | Criterion | Build status |
| --- | --- | --- |
| 1 | New farmer can choose English/Kiswahili at login/onboarding and log first farm-total milk without cows | Built |
| 2 | Milk screen defaults to farm-total, optional per-cow toggle, gentle per-cow prompt after 10 cows | Built |
| 3 | Farm totals and cow breakdown never double count; corrections auditable | Built (tests) |
| 4 | Co-op deliveries, rejections/adjustments, monthly settlement, receipts, balance | Built (tests) |
| 5 | Household deliveries, monthly bills, advances/partial receipts, balance | Built (tests) |
| 6 | Both ledger flows under 30 seconds on a small Android screen | Needs pilot timing |
| 7 | Vaccination, deworming, calving, dry-off, pregnancy follow-up, withdrawal and payment reminders date-based, consolidated, deduplicated | Built |
| 8 | No vet schedule presented as a universal prescription; withdrawal never "automatically safe" | Built (wording and rules; vet content DRAFT) |
| 9 | Dashboard, cow list, due dates, milk/health events, deliveries and payments work offline | Built; verified in a real browser with the server off |
| 10 | Offline operations sync with no silent loss, duplicate charges or overwritten balances; waiting count visible | Built (tests, load check of 5,000 records, retries recognised) |
| 11 | Core reports and daily UI in English and Kiswahili | Daily UI built in both; Kiswahili awaits a native speaker; website, admin and vet clinical content English only |
| 12 | Farm data isolated; shared-phone sessions and buyer personal data protected | Built; see accepted risks in section 25 |
| 13 | Pilot farmers can finish all six jobs with minimal assistance | **Not yet tested** |
| 14 | Deferred features are not blockers | Met (expenses were in fact built) |

## 18. Resolved Product Decisions

**From 24 October 2026**

| Topic | Final MVP decision |
| --- | --- |
| Milk entry | Farm-total default; cow-level optional; nudge after 10 cows |
| Sales channels | Both cooperative settlement and household billing in v1, lightweight |
| Reminders | High-consequence dates only; one consolidated feed; no generic nudges |
| Offline | Entire daily workflow offline; automatic later sync |
| Language | English + Kiswahili for core workflows |
| Billing cadence | Monthly default (annual 10-for-12 and quarterly **not built**) |
| Cooperative go-to-market | Group onboarding and training; no automatic discount; later aggregate dashboard (**not built**) |

**Decisions made during the build**

| Topic | Decision |
| --- | --- |
| Backend | Neon Postgres and Neon Auth (replaced Supabase on 8 November 2026) |
| Sync | One record at a time with an outbox, not whole categories; append-only money and milk records |
| Billing | Manual: administrator records each payment received; no M-Pesa API; trial 45 days (from migration 0017); Starter free; 7-day grace |
| Records during non-payment | **Never locked or hidden.** Only paid extras (symptom checker, vet finder) pause |
| Sign-up | Invitation-only farm creation during the pilot |
| Vet guide | Rules-based, sourced, offline symptom checker (not AI); photo is for the vet, never analysed; hidden on production until a vet approves |
| Team logins | Farm Pro only; owner plus five; server enforces roles |
| Site content | Contact, prices, testimonials, FAQs editable by administrators; trial length, plan limits, legal text and other wording are not |
| Testimonials | Invented examples are labelled "Example, not a real review" until real ones replace them |

**Remaining implementation choices (not scope questions)**
- Field-test Kiswahili terminology and the 30-second entry target with Kenyan farmers.
- Validate veterinary content with qualified local professionals; obtain consent for any cooperative-level aggregate data sharing.
- Verify brand/trademark/domain availability, and test the pricing in pilot interviews.

**Background references** (planning only; clinical schedules, pricing and adoption assumptions still need local validation)
1. FAO, Dairy marketing in Kenya: https://www.fao.org/4/x5661e/x5661e0t.htm
2. Casaburi & Macchiavello, dairy payment frequency: https://www.econ.uzh.ch/dam/jcr:d8a1b5bb-ff58-4a32-8409-9110cbe11d8d/casaburi_macchiavello_dairy_AER%202019.pdf
3. IPA, Dairy Market Responses to Saving Constraints in Kenya: https://poverty-action.org/study/dairy-market-responses-saving-constraints-kenya
4. Dairy cattle herd health management manual: https://cgspace.cgiar.org/server/api/core/bitstreams/66052ba2-ff96-46b7-8a4a-145595e0f83b/content
5. IFPRI Africa, digital adoption barriers: https://africa.ifpri.info/2026/07/16/a-phone-in-every-pocket-a-farming-app-in-almost-none-kenyas-hidden-digital-divide/
6. Mercy Corps AgriFin, Kenyan Farmers Go Digital: https://mercycorpsagrifin.org/kenyan-farmers-go-digital/
7. IFPRI, dairy farmer finances: https://www.ifpri.org/blog/world-milk-day-how-kenyan-dairy-farmers-manage-their-money/

Product owner: VersalyLabs. Brand note: verify “Mylkio” trademark, domain, and app-store availability before commercial launch.

## 19. Implementation Guardrails (still in force)

- Onboarding must not require registering a cow before recording the first farm-total milk entry.
- Farm-total and cow-level milk must not double-count production.
- Record milk production separately from delivered/sold quantities; spoilage, home use and unsold milk are optional adjustments.
- Keep payment records append-only or auditable; calculate balances from ledger transactions.
- Offline operations have stable client-generated ids, retry-safe sync and clear conflict resolution.
- Reminder schedules are configurable by a qualified vet or the farmer; vaccination and withdrawal guidance is not veterinary advice.
- Cooperative-branded onboarding must never expose an individual farmer's records to a cooperative without explicit permission.
- Pricing is a validation hypothesis, not a guaranteed market rate.
- **New:** farm separation is enforced on the server and in SQL, never only in a screen. A hidden button is never the only protection.
- **New:** database changes must be additive so the previous app version keeps working; apply to the Neon `preview` branch first, then `production` with the owner's go-ahead.
- **New:** health content stays DRAFT and hidden from farmers on production until a named vet has reviewed it.

---

# As-Built Record

## 20. Architecture and technology

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 3, `lucide-react` icons, Zod 4 for request validation, `@neondatabase/serverless` for Postgres, `@neon/auth` (managed Better Auth). Tests: Vitest 5 with `@electric-sql/pglite`. Hosting: Vercel (production deploys from `main`; every pull request gets a preview deployment).

**How a request flows**
1. The browser holds the farm on the phone (IndexedDB) and works from that copy.
2. Changes are queued in an **outbox** and sent to `POST /api/farms/:id/operations`.
3. The route checks same-origin and JSON, asks Neon Auth to verify the session cookie (the cookie belongs to this site; `/api/auth/*` proxies to Neon Auth), validates with Zod, then calls a SQL function with the verified user id.
4. The SQL function **re-checks membership and role**, applies the batch all-or-nothing and writes an audit row per changed record.
5. The phone downloads what changed since its cursor (`GET /api/farms/:id/changes?since=N`, pages of 1,000). Browsers never connect to the database; there is no browser-facing database API (Neon Data API is not enabled).

**Without the Neon settings** the site stays in demo mode (sample data on the phone) and sign-in is unavailable. `/api/backend-status` reports whether the backend is configured.

**API routes (all under `/api`)**

| Route | Who | Purpose |
| --- | --- | --- |
| `auth/*` | public | Neon Auth sign-up, sign-in, sign-out, session refresh, password reset |
| `account/session` | signed in | Account, role, subscription, or `needsOnboarding` |
| `account/onboard` | signed in | Create farm, trial subscription (needs an invitation code while codes are set) |
| `account/join` | signed in | Join a farm with a team invitation code |
| `farms/:id/operations`, `farms/:id/changes` | farm members (role-filtered) | Record sync |
| `farms/:id/team` | owner | List team, create/withdraw invitation, change role, remove |
| `farms/:id/vets` | farm members | The farm's own saved vets |
| `vets` | signed in | Vet directory (Farm Pro, checked on the server), suggest a vet |
| `community/groups`, `community/groups/:id` (+ `/posts`), `community/posts/:id` (+ `/replies`), `community/replies/:id`, `community/join` | farm members on Farm Pro or Custom (plan checked in SQL); owner and manager write, worker reads | Community groups: my groups, a group's posts, threads, join with a code, leave, delete own posts |
| `community/groups/:id/reports` (POST a report, GET for the group admin), `community/groups/:id/alerts` (counts, answers), `community/alerts` (Home) | as above; reporting needs the guide approved by a vet; the admin list only for a group admin | Outbreak reports: counts by area, "we see this too", the group admin's follow-up list |
| `admin/community/groups`, `admin/community/groups/:id` | platform administrators | Create and edit groups, invitation links, farms in a group (counts and names only) |
| `leads` | public | Website enquiry form (honeypot, strict fields, database rate limit) |
| `site-content` | public | Contact, prices, testimonials, FAQs (cached 60 seconds, falls back to built-in wording) |
| `health`, `backend-status` | public | Deployment checks |
| `admin/accounts`, `admin/usage`, `admin/payments`, `admin/notes`, `admin/collections`, `admin/leads`, `admin/vets`, `admin/site-content` | platform administrators | Section 23 |

**Environment variables (Vercel; never in git):** `DATABASE_URL` (pooled), `NEON_AUTH_BASE_URL`, `NEON_AUTH_COOKIE_SECRET` (32+ characters), `SIGNUP_INVITE_CODES` (optional), `NEXT_PUBLIC_SITE_URL` (optional, custom domain), `NEXT_PUBLIC_SHOW_DRAFT_VET_CONTENT` (Preview and local only, **never Production**); `DATABASE_URL_UNPOOLED` only on a developer machine for `npm run db:migrate`. Production has exactly four secrets set today.

**Project layout:** `app/` (pages, API routes, `/privacy`, `/terms`, `/reset-password`, sitemap, robots, share picture), `components/` (admin, auth, billing, buyers, dashboard, export, finance, herd, layout, marketing, milk, sales, settings, site, sync, ui), `lib/` (rules and storage; `lib/server/` for server-only code; `lib/vet/` for the health guide), `db/migrations/` (SQL), `docs/`, `tests/`, `public/` (manifest, service worker `sw.js`, images).

## 21. Accounts, sign-in and password reset

- **Neon Auth** holds users and sessions. Anyone can create a sign-in identity, but an identity with no farm can read and write nothing. A farm is created only with an invitation code while `SIGNUP_INVITE_CODES` is set.
- Passwords: 12 or more characters. Sign-in and sign-up rate limits belong to Neon Auth. Old plaintext-password accounts from the earliest local prototype are stripped and removed on first sign-in.
- **Password reset by email:** Forgot your password, enter email, "if an account exists, a link is on its way" (same answer whether or not the address exists). The link is one-use and valid 15 minutes, opens `/reset-password` (the token is read once and removed from the address bar; the page is `noindex`), and a used or expired link offers a new request. The redirect target is restricted to this site. English or Kiswahili follows the farmer's choice.
- **Still to do in the Neon console (not code):** connect Mylkio's own email sender (the shared sender is rate-limited and for development), set the application name to "Mylkio", turn on "revoke sessions on password reset". An administrator cannot set a farmer's password from the app.
- Trusted domain in production: only `https://mylkio-dairy-ms-mu.vercel.app`; "Allow Localhost" is off.
- The first administrator is created by promoting a profile directly in the Neon SQL editor (`role = 'super_admin'`); no public route can create one. Two administrators exist today.

## 22. Team logins and roles

- Built 16 November 2026 (migration 0008, `lib/team.ts`, `lib/team-copy.ts`, `components/settings/TeamCard.tsx`). Permissions per role are in section 9.
- **Server decides.** `role_can_read` / `role_can_write` in SQL are mirrored by `lib/team.ts` for the screens; a test checks they agree for every role and kind of record. `farm_changes` filters what a worker's phone is ever sent (money records never leave the server for a worker); `apply_farm_operations` refuses a batch containing a forbidden kind and writes nothing.
- **Joining:** the owner (Settings, Your team) picks a role, optionally a name, and creates an invitation. A one-time code like `K7M2P-9XQ4T` (10 characters, no look-alike letters) and a link are shown **once** with Share on WhatsApp and Copy message; the database stores only a hash. The person opens the link or taps "Have a team invitation?" on the sign-in box, enters name, phone, email and password, and joins in that role without a farm of their own and without a Mylkio invitation code. A code works once, for 7 days, can be withdrawn, and wrong/used/expired/withdrawn all give the same message.
- The owner can change a role (effective immediately on the server) or remove a person (access ends immediately; what they recorded stays). A person already on a farm cannot join another until removed.
- **Plan limit:** Farm Pro and Custom, owner plus five (six logins) by default; a Custom farm can have its own number, set by an administrator. Open invitations count. Starter and Farmer see an upgrade note. The limit lives in `team_limit()` / `team_limit_for_farm()` (SQL) and `TEAM_LOGINS` / `teamLoginsFor()` (`lib/team.ts`); change both together. Error code `MY402` means "plan full" (HTTP 409).
- Administration lists and counts **owners only**, so a farm with four logins is one account in usage and billing.
- **Limits:** a removed person's phone keeps what it already downloaded until they sign out; a role change shows on a person's screen the next time they open the app; wrong invitation codes are limited per account and per network address (8 and 30 wrong tries in 15 minutes, counted in `code_attempts`, the address kept only as a hash; about 49 bits, 7 days, needs a signed-in identity); leaving a farm and handing it to a manager are built (`docs/leave-and-transfer.md`, migration 0018); per-person activity is in Settings (`docs/activity-report.md`).

## 23. Plans, billing and administration

**Billing is manual.** An administrator records each payment received (amount, M-Pesa or bank reference, date, months covered, plan, recorded-by). It marks the farm Paid and moves **paid-until** forward by the months paid (an unexpired period carries on from where it ends; a lapsed farm starts from the payment day). The same M-Pesa/bank reference cannot be entered twice (case ignored). A mistake is **voided with a reason** (it stays listed, paid-until moves back); every payment and void is audited.

**States** (`lib/billing.ts`, worked out from dates, the same for Settings, Home and Admin): trial, trial ending (7 days or less), trial ended, paid, due soon (7 days or less), overdue, cancelled, platform account. `GRACE_DAYS = 7`.

**Policy:** records are **never locked or hidden** and stay readable and exportable. When a trial has ended, a payment is more than 7 days late or the plan is cancelled, the paid extras (symptom checker and vet finder) fall back to the Starter set; the server applies the same rule to the vet finder. Herd limits are a guide, not a lock.

**Administration screen** (platform administrators only), tabs: **Overview**, **Accounts and billing**, **Enquiries**, **Vet directory**, **Community**, **Website**.
- Overview: usage figures (section 15), accounts by plan and status, money received this month, last month and the last six months.
- Accounts and billing: a "needs a call or message" follow-up list (overdue, past trial, due within a week, trial ending within a week; most urgent first) with Call, WhatsApp (pre-written with first name, date and price; always says the records are safe) and Record payment buttons; farms over their plan's herd size (only a count of live cows is read); account notes; a CSV download of the listed accounts (contact and plan details only). Plan and status changes made by hand are not yet kept as a history of their own.
- Enquiries: website contact-form submissions.
- Vet directory: the "waiting to be confirmed" queue (Confirm needs the day the number was rung and rejects a future day; Reject; Hide; Add; Edit).
- Website: edit contact details, subscription prices, testimonials and FAQs, each with Save and "go back to the built-in wording"; previous values are kept in `site_content_history`. A price change never re-bills anyone.
- Administrators see account details, plan and usage counts, not farm records; the database functions are built that way to match the Privacy notice. Administrators are not counted in usage.

**Farmer-side billing:** Settings shows plan, state, "Paid until …" or "Free trial: N days left", herd against plan and a **Message Mylkio** WhatsApp button; Home shows a calm notice only when something needs attention.

## 24. Language support (English and Kiswahili)

- `useLanguage()` (saved on the phone as `mylkio_language`) drives the whole app; `EN / SW` button in the header and on the sign-in box. Wording lives in `lib/app-copy.ts` (billing, storage, cloud saving, vets, sign-in), `lib/team-copy.ts`, `lib/password-reset.ts` and `lib/translations.ts`, English and Kiswahili side by side; `translateMessage` translates known system sentences and leaves unknown ones in English; Kiswahili dates use Kiswahili month names.
- `tests/app-copy.test.ts` fails if either language misses an entry or a known sentence disappears from the code.
- **English only on purpose:** the public website, Privacy and Terms (a lawyer's decision), administration screens, the vet symptom checker and illness guide content (clinical, awaits vet review), and some older server messages.
- **Needs a native speaker:** several terms are judgement calls (*nakala rudufu* for backup, *wingu* for cloud, *kikagua dalili* for symptom checker, *mpango* for plan, *mwaliko* for invitation). See `docs/kiswahili.md`.

## 25. Security and privacy

**Held up under review (Phase 9):** all signed-out data routes return 401; every write route checks Origin and JSON; every signed-in route verifies the session server-side; every admin route re-checks the administrator role in SQL; farm separation is tested (another farm's owner gets 403); plan limits for the vet finder are enforced on the server; database tables grant nothing to anyone but the owner role; request bodies are size-capped while read (records over 1 MB and batches over 500 operations refused); database errors and connection strings never reach the client; no `eval`, `innerHTML` or `dangerouslySetInnerHTML` in browser code; CSV cells starting `= + - @` are defused; the website enquiry form has a honeypot, strict fields and a database rate limit.

**Content-Security-Policy** (`next.config.ts`, guarded by `tests/security-headers.test.ts`): framing refused, plugins refused, scripts/connections/fonts limited to this site, images limited to this site, data/blob addresses and Unsplash stock photos, insecure requests upgraded, no `eval` in production. Limit: Next.js inline scripts require `'unsafe-inline'`, so it is a safety net, not complete protection against injected scripts. Checked with zero violations on the website, the demo (every tab), the service worker and photo shrinking. `npm audit` shows 0 vulnerabilities (test runner updated to Vitest 5).

**Accepted risks**
1. The app connects to Postgres as the database owner; there is no row-level security. Separation depends on server checks plus SQL membership checks. A bug that passed the wrong id would leak data, and anyone with `DATABASE_URL` could read everything: keep it only in Vercel. Migration 0019 adds a function-only role (`docs/function-only-role.md`): once `DATABASE_URL` uses it, the app's login cannot read any table directly; full row-level security is not built.
2. Pilot invitation codes and team invitation codes are attempt-limited (migration 0011) but should still be long and random.
3. No email check at sign-up yet; sign-in/sign-up rate limits are Neon Auth's, not visible to this code.
4. Admin screens and the team screen have been tested with generated data and server tests, not yet seen on a real signed-in live account.

**Privacy:** the Privacy notice (`lib/legal.ts`, one source for the page and tests) names the providers (Neon in Frankfurt, Vercel), states plainly that data is stored **outside Kenya**, lists what is collected (including administrators' payment records and notes) and what stays on the phone, retention and rights under the Data Protection Act, 2019. Account activity is purged after 180 days by the database; farm records are deleted only on request. Tests fail if the notice stops naming the providers or the terms drift from the real trial length and grace period. **Not yet done:** a lawyer's review (especially the three-months-of-fees liability limit and the "not veterinary advice" wording), registration with the Office of the Data Protection Commissioner, confirming the support number and email on the site are the ones that will be answered. The support email is written into the Privacy and Terms text and does not follow the Website tab; change it in `lib/contact.ts` and `lib/legal.ts`.

## 26. Offline, sync and the website

**On the phone**
- **IndexedDB** holds the farm and the outbox (with `localStorage` as a fallback); saves are coalesced and a failed write never crashes the app. The old `localStorage` copy is moved across and removed only after the new copy reads back identically. The app asks the browser to keep the data.
- A red notice appears if the phone cannot save, with how many changes are not yet in the cloud.
- The **service worker** (`public/sw.js`, cache `mylkio-cache-v4`) saves the app's files so it opens with no internet after the first visit; Settings, "Backup and storage" shows "Ready for offline". Stale-while-revalidate for the home page, so a returning visitor may see the previous version once. Online data requests skip the cache.
- **Backup and storage card:** Download backup (reminder after 30 days, or if a farm with 20+ records has never backed up), space used and whether the browser protects it, offline readiness, Shrink photos. **Restore** accepts the app's own backups (refuses a newer version with a reason), never overwrites existing records, shrinks big photos as it restores. iOS Safari can clear a site's data after weeks unopened unless the app is on the home screen; the backup is the protection.

**Sync rules (`db/migrations/0002_record_sync.sql`, `lib/cloud-store.ts`, `lib/sync-core.ts`)**
- Every save goes to the phone first; the record-level difference is queued with a new operation id. Actions touching several kinds of record (a delivery with its receipt, a calving with its calf and reminders) upload as one all-or-nothing group.
- An operation leaves the outbox only when the server reports it applied; retries return the original result and are never applied twice. Sync runs after each save, on reconnect and when the app returns to the foreground.
- A record changed elsewhere since the phone's base version is reported as a **conflict** with the server's copy and shown in a review card: keep this phone's version or use the cloud version. Refused (immutable) changes can only be discarded. A record over 1 MB, or a group the server refuses, is set aside with an explanation so it cannot block the queue.
- Milk, delivery, payment, statement, bill and allocation records are append-only (void only). Deletes are kept as tombstones. Each changed record writes one audit row.
- The cache key includes account and farm, so one account's queue is never sent under another.
- Measured on the preview database: 500-operation batches about 156 ms each (5,000 milk records in 10 batches); replaying 500 applied operations recognised all 500 as repeats; reading a 5,000-record farm back took 5 ms in the database. Concurrent load from many phones and a real mobile network have not been tested.

**Website (signed-out `/`)**
- **Community and herd health on the website (23 November 2026):** three feature cards (cows in trouble, reaching a vet, Community), a Community section with a clearly labelled example group, a footer link and two FAQs (`components/marketing/content.tsx`). The wording promises only what is built: the symptom checker and emergency guide are described as still being reviewed by a veterinarian, and a test (`tests/landing-content.test.ts`) fails if the page starts to advertise outbreak reports, official alerts or photos before they exist. The plan cards list Community on Farm Pro and Custom from the plan table.
- Hero with the Holstein photo (`public/images/hero-dairy.jpg`), large heading, no badge; features, how it works, pricing, testimonials, FAQs, contact form and footer. **Pricing, contact details, testimonials and FAQs come from the administrator's Website tab** and fall back to built-in wording if the database cannot be reached.
- Sitemap, `robots.txt` (API and `/reset-password` excluded), canonical addresses, Open Graph/Twitter tags and a generated share picture. The address comes from `NEXT_PUBLIC_SITE_URL` (default the Vercel address; set it when a custom domain is added).
- **Visual system:** one warm ivory/charcoal/sage/gold family. Premium hover motion uses a single easing (`--ease-premium`) and only on real pointers: lifted and shining buttons, lifted cards and tiles, sliding underline links, nudging arrows, soft row highlights; reduced-motion is respected. Consistent spacing (`.section` classes) across website and app.
- Sample testimonials are labelled "Example, not a real review" (headed "Sample stories") until real ones are added.

## 27. Vet guide, finding a vet and the health content gate

- **Always shown (every plan, never paywalled):** emergency-signs guide (18 signs, 15 red flags: 10 emergencies and 5 same-day; each with why, what to do, what not to do, whether reportable) and the seasonal risk calendar for Kenya's four seasons.
- **Symptom checker (Farmer, Farm Pro, trials):** runs on the device with no AI and no connection. The farmer ticks signs (30 grouped signs); it matches against 11 sourced condition descriptions (mastitis, East Coast fever, foot-and-mouth, lumpy skin disease, milk fever, bloat, foot rot, calf scours, pneumonia, retained afterbirth or womb infection, abortion including brucellosis) and shows up to three as **"Fits closely" or "Fits partly"**, never a probability and never "your cow has X". Red flags come first and set urgency; matching nothing never says "all clear". Every entry cites its sources (Merck Veterinary Manual, WOAH, Animal Diseases Act summary) behind "Where this comes from". An optional photo stays in memory (never uploaded or analysed); "Send summary" shares the text and photo via the phone's share sheet or WhatsApp.
- **Finding a vet:** *My vets* (every plan): up to 10 saved vets with Call, WhatsApp and Send my check, saved on the account and cached on the phone. *Vets near you* (Farm Pro, enforced on the server): confirmed directory entries for the farm's county, emergency call-outs first, each marked "Number confirmed by phone on [date]"; unconfirmed entries never appear. *Suggest a vet* (any account): stored pending and hidden, 5 per account per day, duplicates detected by the last nine digits. Administrators confirm by ringing the number. Official contacts (Directorate of Veterinary Services, Kenya Veterinary Board) are shown labelled "not yet confirmed by phone"; the Board is a regulator, and its registers are linked, not copied.
- **Review gate (`lib/vet/review.ts`):** every entry is `DRAFT`. On production the farmer sees only the "call a vet now" banner and a note that the guide is being checked; drafts appear (with a visible banner) only where `NEXT_PUBLIC_SHOW_DRAFT_VET_CONTENT=true` (Preview/local). To approve an entry a named reviewer and a date are recorded in a pull request; a test refuses an approval without them.
- **Not built:** AI photo reading (the plan flag `healthChecksPerMonth` is reserved), paid vet review of a case (step D), anonymised county outbreak alerts (step E), vets signing themselves up, location sharing and distance sorting, vet ratings. Nairobi is the pilot county; direct numbers still need confirming by phone.

## 28. Quality, testing and releases

- **Tests (653):** dates, milk rules, ledger, settlements, herd care, billing, plans and features, legal text, backup, photos, local store, sync core, password reset, app copy (language parity), vet checker/phone/review, security headers; **server tests** against the real migrations in PGlite (farm API, commercial, leads, usage, invites, site content, team: 26, community groups: 25, outbreak reports: 22, moderation: 12) ; **database tests** for sync, two-device scenarios, settlements. Each "known" system sentence and the screen-vs-database role rules have a test that fails if they drift.
- **CI:** the GitHub "Validate" workflow runs `npm ci`, `npm run build`, `npm run typecheck`, `npm test` on every pull request and on `main`.
- **Release routine:** work on a branch; open a pull request; wait for **all three checks** (Vercel, Vercel Preview Comments, validate) to read SUCCESS; merge; confirm `/api/health` reads `ok` on all four lines and sign-in works. Never run `vercel --prod` as routine.
- **Database changes:** additive migrations in `db/migrations/`, applied to the Neon `preview` branch, tested, then to `production` with the owner's go-ahead, recorded in `public.schema_migrations`. Apply a migration **before** deploying code that reads it (merging code first is safe for 0007 only because the endpoint falls back). `npm run db:migrate` (direct connection string) or the Neon SQL editor. Fourteen migrations: 0001 accounts and farms; 0002 record sync; 0003 leads; 0004 usage; 0005 vet directory; 0006 commercial admin; 0007 site content; 0008 team logins; 0009 new prices and the Custom plan; 0010 the split of unsold milk (`milkUse`); 0011 the plan-change history and attempt limits on codes; 0012 Community groups, step 1; 0013 outbreak reports, step 2; 0014 moderation, official alerts and unread counts, step 3 (not yet applied: see `docs/community-groups.md`).
- **Checking a deployment:** `/api/health` verifies settings, the database connection, the schema and Neon Auth, never returns environment values, and hides technical detail in production.
- **Rolling back:** an app problem is fixed by promoting the previous Vercel deployment (about a minute, no database change). A data problem needs care: a Neon restore discards newer valid records; with a 6-hour history window act within hours. A bad invitation code is removed from `SIGNUP_INVITE_CODES` and redeployed. Never delete the production Neon branch or switch Neon Auth off (that deletes every user).

## 29. Operations: admin tasks

- **Weekly:** work the follow-up list (calls and WhatsApp messages), record payments as they arrive, confirm vets by phone, answer enquiries.
- **Per farmer:** give one long random invitation code (add to `SIGNUP_INVITE_CODES`, redeploy); after sign-up the farm shows in Accounts.
- **Change prices, contact details, testimonials, FAQs:** Admin, Website tab (about a minute to show for visitors).
- **Backups:** remind farmers to use Settings, Download backup; see the gap in section 30.
- **Admin access:** promote or demote administrators in the Neon SQL editor; keep at least two.

## 30. Known gaps and open items

**Needs a person (not code)**
1. **Backups.** Neon's history window on this project is 6 hours (free plan). The free plan holds one snapshot; it is replaced before every database change (latest `before-0020-trial-end`, 13 December 2026, `docs/backups.md`). Still to do: the weekly snapshot habit and one real restore test into a new branch.
2. **Real-phone test** on a low-cost Android (and an iPhone if used) over mobile data: install to home screen, airplane-mode open, offline entry then reconnect, camera photo, backup download, keyboard and rotation (script in `docs/phase-9-release.md`).
3. **Neon Auth production settings:** own email sender, application name "Mylkio", revoke sessions on password reset; then try a real reset email and a real team invitation end to end on live accounts.
4. **Lawyer review** of Privacy and Terms; Data Protection registration; ring the support phone number once to be sure it is answered (`+254 184 129145`, given by the owner on 16 November 2026; its "018" start is not a usual Kenyan prefix; change it in `lib/contact.ts` or Admin > Website; with no number, phone and WhatsApp buttons are hidden and "message Mylkio" falls back to email) and confirm the email.
5. **Veterinarian review** of the guide; direct vet numbers confirmed by phone; fill the vet directory.
6. **Native-speaker review** of Kiswahili.
7. Replace sample testimonials with real ones (with the farmer's agreement).
8. Seen-on-live check of the admin screens, the Website tab and the Team card by a real administrator/owner login.
9. Test Farm Pro team behaviour with a worker account: no money visible, cannot add cows.

**Product and engineering backlog**
- Automatic M-Pesa payment, reminders sent by SMS/WhatsApp, annual and quarterly billing.
- Household delivery calendars and skipped-delivery tracking; undo-allocation button; calf weights and weaning; moving cows between lots; automatic cow status changes when a dry-off reminder is done; suggesting a withdrawal period from a medicine.
- Leaving a farm yourself and transferring ownership (built 7 December 2026, migration 0018), per-person activity reports (built 7 December 2026).
- Less-privileged database role: function-only role built 7 December 2026 (migration 0019, needs the Vercel switch in `docs/function-only-role.md`); full row-level security not built.
- Old cow photos are shrunk once, in the background, the next time the app is opened (the "Shrink photos" button stays).
- Kiswahili for the website, administration screens and (after vet review) the vet guide content.
- Concurrent multi-phone load test; test over a real mobile network.
- Cooperative portal and group onboarding (only if partner demand is validated).
- **SACCO and area groups:** all three steps are live: groups, invitation links and discussion; structured outbreak reports (migration 0013; reporting stays closed on live farms until a vet approves the health guide); moderation and official alerts (0014), with alerts also sent as phone notifications (0016). See `docs/community-groups-design.md` and `docs/community-groups.md`.

## 31. Where the detail lives

| Document | Topic |
| --- | --- |
| `docs/neon-backend.md` | Backend design, setup, environment variables, `/api/health`, first administrator, usage data |
| `docs/per-record-sync.md` | The sync protocol, tests and limits |
| `docs/phase-2-backend.md` | Phase 2 history and legacy data import |
| `docs/phase-3-records-and-calculations.md` | Milk and money rules, legacy balance migration |
| `docs/phase-4-sales-workflows.md` | Statements, bills, allocations, buyer statements |
| `docs/phase-5-herd-care.md` | Withdrawal, calving, dry-off, saving checks |
| `docs/phase-6-offline.md` | IndexedDB, photos, backup, offline opening |
| `docs/phase-7-interface.md` | Interface standards |
| `docs/phase-8-commercial.md` | Billing, administration, Privacy and Terms |
| `docs/phase-9-release.md` | Security and privacy review, load check, backups, phone test script, release checklist, rollback |
| `docs/site-content.md` | Website manager |
| `docs/produced-vs-sold.md` | Produced vs sold and the optional split of unsold milk |
| `docs/cost-per-litre.md` | Cost per litre on the Finance screen |
| `docs/milk-drop.md` | Milk drop alerts and the weekly cow ranking |
| `docs/fertility-flags.md` | Fertility flags, days open and the calving interval |
| `docs/weekly-summary-and-farm-report.md` | Weekly owner summary and the farm report for a bank or SACCO |
| `docs/community-groups-design.md` | The design of SACCO and area groups with outbreak reports, for Farm Pro and Custom |
| `docs/community-groups.md` | Step 1 as built: groups, invitations, discussion, limits, staff screens |
| `docs/phase-8-fixes.md` | Plan-change history, attempt limits on codes, background photo shrinking, the new-farm start |
| `docs/phone-reminders.md` | The morning phone notification of due reminders, its Vercel settings and daily job |
| `docs/team-logins.md` | Roles and invitations |
| `docs/password-reset.md` | Reset flow and Neon settings |
| `docs/kiswahili.md` | What is translated and what is not |
| `docs/vet-and-illness-feature.md` | Vet guide, checker, directory, review gate |
| `docs/release-and-migration.md`, `docs/go-live.md` | Release policy; `go-live.md` is historical (Supabase era) |

Status: live and ready for a supervised pilot once the "needs a person" items in section 30 are cleared. Update this document with every release: the status table, the roadmap table, the migration list and the known-gaps list.

---

# 32. Strategic Direction: From Farm Management System to Dairy Farming Ecosystem

## 32.1 Vision

Mylkio's long-term direction is to become a connected digital ecosystem for the dairy farming industry, starting in Kenya.

The original farm management system remains the foundation. The broader opportunity is to connect the people, organizations, products, services and knowledge that surround a dairy farm: individual farmers, farm workers, dairy cooperatives, SACCOs, milk buyers, processors, veterinary professionals, suppliers, equipment vendors, agricultural organizations and other farmers.

**Proposed positioning:** Mylkio is a digital platform that helps dairy farmers manage their farms, connect with the dairy industry, access products and services, learn from one another and grow their businesses.

**Working product promise:** Manage better. Connect further. Grow your dairy business.

This is an expansion of the product strategy, not a claim that all ecosystem modules exist today. The current farm management application remains the implemented core described in sections 1–31.

## 32.2 Product ecosystem at a glance

The proposed ecosystem is organized into six connected components:

| Component | Purpose | Strategic role |
| --- | --- | --- |
| Mylkio Farm | Farm, herd, milk, sales, health, breeding, reminders and finances | Existing product foundation |
| Mylkio Cooperative | Dairy cooperative and SACCO operations, member services, milk collection, statements, governance and transparency | Institutional adoption channel |
| Mylkio Marketplace | Discovery of livestock, milk, equipment, feeds, veterinary products and services | Commerce and supplier discovery |
| Mylkio Community | Farmer discussions, local groups, professional knowledge and industry information | Engagement, retention and network growth |
| Mylkio Connect | Farm visits, mentorship, professional bookings, demonstrations and events | Real-world connections and services |
| Mylkio Intelligence | AI-assisted farm insights, cooperative analysis, knowledge assistance and marketplace discovery | Intelligence layer across the ecosystem |

These should be treated as connected product modules, not necessarily six separate applications. They should share a coherent account experience, design system and integration architecture while enforcing role-based access and data boundaries.

## 32.3 Product principles for the expanded ecosystem

1. **Farm management remains the foundation.** The original daily farm workflows must remain reliable, simple and useful.
2. **Build from validated demand.** Do not build a full institutional portal, marketplace or social network solely because the concept is attractive. Validate real partners, users and transaction needs.
3. **Connect before replacing.** Integrate with existing cooperative, payment and business systems where practical rather than promising to replace regulated or specialized systems.
4. **Privacy and consent by design.** Farmers control which records are shared. Cooperative membership does not automatically grant access to every private farm record.
5. **Trust and verification matter.** Business sellers, professionals, animal listings, educational contributors and institutional accounts need appropriate verification.
6. **Design for Kenyan operating conditions.** Mobile-first interfaces, low bandwidth, intermittent connectivity, accessible language, KSh and locally relevant workflows remain important.
7. **Make the network useful before monetizing every interaction.** Free or low-friction participation may be needed to establish supply, demand and community activity.
8. **Keep modules independently manageable.** A user should not need to adopt every Mylkio component to benefit from the component they need.

---

# 33. Mylkio Cooperative: Dairy Cooperative and SACCO Platform

## 33.1 Purpose

Mylkio Cooperative is a proposed institutional module for dairy cooperatives and, where appropriate, dairy-focused SACCOs. It extends the existing farmer-side records and community-group concept into operational software for organizations.

The opportunity is to improve record keeping, member communication, milk collection visibility, payment reconciliation, governance workflows and member access to their own information.

The terms *dairy cooperative* and *SACCO* should not be treated as interchangeable in product design. Their legal structures, financial activities, governance requirements and regulatory obligations can differ. The first implementation should focus on validated dairy cooperative workflows. SACCO-specific financial functionality should be separately scoped with qualified legal and domain input.

## 33.2 Cooperative user roles

Potential roles include:

- Cooperative administrator or manager.
- Board member or elected official.
- Accountant or finance officer.
- Milk collection centre supervisor.
- Milk collection clerk.
- Member services officer.
- Auditor or read-only reviewer.
- Registered farmer/member.

Permissions should be granular and based on job responsibilities. One official should not automatically receive unrestricted access to all operational, financial and member information.

## 33.3 Proposed functional modules

| Module | Proposed capabilities |
| --- | --- |
| Organization setup | Cooperative profile, branches, collection centres, operating details and authorized administrators |
| Member management | Member applications, registration, verification, membership numbers, farm details, status and membership history |
| Milk collection | Daily deliveries, quantities, quality measurements, accepted/rejected volumes, collection centre and delivery references |
| Member statements | Delivery history, rates, bonuses, deductions, adjustments, expected amounts and payment history |
| Payments and reconciliation | Payment schedules, allocations, references, outstanding amounts, reconciliation and exception reporting |
| Finance and operations | Budgets, expenses, income categories, operational reports and exports, subject to the organization's accounting requirements |
| Communication | Announcements, notices, member messages, meeting notices and notifications |
| Meetings and governance | AGM schedules, attendance, agendas, minutes, resolutions, election administration and approved voting workflows |
| Reporting | Collection trends, centre comparisons, member activity, payment summaries and operational performance |
| Support and complaints | Member queries, discrepancy reports, complaints, status tracking and resolution history |

## 33.4 Farmer-to-cooperative connection

A farmer using Mylkio Farm could request or accept a connection to their cooperative. The cooperative should verify membership before enabling member-specific information sharing.

With appropriate authorization, the connection could support:

- Viewing cooperative announcements and meeting notices.
- Viewing the farmer's own recorded deliveries and member statements.
- Receiving payment and deduction notifications.
- Comparing the farmer's own farm records with cooperative statements.
- Submitting a discrepancy or member query.
- Accessing approved documents and meeting outcomes.
- Participating in eligible polls or voting processes.
- Sharing selected milk records from Mylkio Farm with the cooperative.

The system must distinguish between farmer-entered records and cooperative-confirmed records. It should show the source and status of each record rather than silently treating the two as identical.

## 33.5 Transparency, accountability and anti-fraud-by-design

Mylkio should support better accountability through controls and traceability. It must never claim to make fraud impossible or guarantee that an organization is fraud-proof.

Proposed controls:

### Audit trail

Record important actions with the acting user, timestamp, affected record, action type, original value where appropriate, new value and reason. Audit records should be protected from ordinary editing or deletion.

### Append-only financial history

For financial and milk-collection records, corrections should be represented by reversals, adjustments or replacement records with clear links to the original. Avoid silent overwrites and hard deletion.

### Separation of duties

Support configurable responsibilities. For example:

- A collection clerk records deliveries.
- A supervisor reviews exceptions.
- An accountant prepares a payment schedule.
- An authorized approver approves the schedule.
- An auditor reviews records without changing them.

### Approval workflows

Configurable approval thresholds for sensitive actions, payment schedules, adjustments and changes to member records. High-risk actions may require more than one authorized person.

### Member visibility

Members should be able to inspect their own delivery records, statements, deductions and payment history, and raise discrepancies through a traceable process.

### Reconciliation and anomaly reporting

Compare collection records, member statements, payment schedules and recorded disbursements. Flag unusual differences, duplicate references, unexpected changes and unresolved discrepancies for human review.

### Governance records

Store approved meeting notices, agendas, minutes, resolutions and election outcomes with appropriate access controls and version history.

## 33.6 Important scope and compliance boundaries

- Mylkio Cooperative is initially an operational record-keeping, communication and accountability tool.
- It should not be represented as a regulated banking platform or a replacement for a SACCO's core banking system.
- Lending, deposits, member share management, financial products and payment custody require separate legal, regulatory, security and integration assessment.
- Payment initiation and automated disbursement are not implied by payment records or reconciliation features.
- Cooperative access to farm data requires clear authorization, purpose limitation and appropriate data-sharing agreements.
- Audit logs improve traceability but do not independently prove that the underlying information is true.

## 33.7 Adoption and distribution opportunity

The cooperative module creates two potential acquisition paths:

1. **Farmer-led adoption:** individual farmers start using Mylkio Farm and encourage their cooperative to adopt Mylkio Cooperative.
2. **Institution-led adoption:** a cooperative adopts Mylkio and invites or onboards its registered members, introducing Mylkio Farm to a larger group.

Group onboarding, training and member invitations could become important distribution capabilities. Cooperative adoption should be validated through interviews and pilot agreements before building the full institutional feature set.

---

# 34. Mylkio Marketplace: Dairy Products, Livestock and Services

## 34.1 Purpose

Mylkio Marketplace is a proposed industry-specific discovery and commerce layer connecting dairy farmers with suppliers, buyers and service providers.

It applies the VersalyLabs principle of bringing customers closer to businesses to the dairy industry. The marketplace should help a farmer discover relevant products and services without having to rely entirely on personal contacts or scattered social-media posts.

## 34.2 Proposed marketplace categories

| Category | Example listings |
| --- | --- |
| Dairy animals | Cows, heifers, calves, breeding bulls and other livestock |
| Milk and dairy products | Available milk, bulk milk offers and other dairy products |
| Equipment | Milking machines, milk coolers, milk cans, weighing scales and farm equipment |
| Feeds and fodder | Napier grass, hay, silage, concentrates, minerals and feed suppliers |
| Veterinary products | Animal health products, medicines, supplements and veterinary supplies |
| Professional services | Veterinary services, artificial insemination, nutrition consultations and farm services |
| Farm infrastructure | Water systems, housing equipment, fencing and related supplies |
| Farm inputs | Seeds, fertilizers and other relevant agricultural inputs |

Category availability should be phased. Each category may require different verification, listing information, moderation and regulatory controls.

## 34.3 Seller types

- Individual dairy farmers.
- Agricultural and veterinary shops.
- Feed and fodder suppliers.
- Livestock breeders and sellers.
- Equipment dealers and manufacturers.
- Veterinary and agricultural professionals.
- Cooperatives and other approved organizations.

## 34.4 Listing and discovery features

Proposed capabilities:

- Seller profiles and business information.
- Product/service categories and search.
- Location and service-area filters.
- Product or listing photos.
- Descriptions, prices or price ranges where available.
- Availability and listing status.
- Seller contact and enquiry options.
- Saved listings and seller follows.
- Featured listings and sponsored placements.
- Reporting, moderation and listing verification.
- Enquiry and order status tracking where supported.

A listing should clearly identify whether the seller is verified, whether a price is indicative, and whether availability has been recently confirmed. Mylkio should not imply that it has inspected an animal, product or seller unless a defined verification process has actually taken place.

## 34.5 Initial marketplace transaction model

The first marketplace release should favor discovery and direct enquiries rather than attempting to build a full logistics, escrow and payments platform immediately.

Suggested initial flow:

1. Seller publishes a listing.
2. Farmer discovers it through category, search or location.
3. Farmer views listing and seller details.
4. Farmer contacts the seller or submits an enquiry.
5. Buyer and seller agree on price, inspection, collection or delivery directly.
6. Listing and enquiry status can be updated where useful.

Later phases may introduce platform-assisted orders, payment integrations, delivery coordination, transaction history, dispute handling and commissions. These require clear responsibility, consumer protection, refund, fraud and operational policies.

## 34.6 Dukaset integration

A major strategic opportunity is to connect Mylkio Marketplace with Dukaset, VersalyLabs' commerce and business-management product.

Example: a veterinary shop uses Dukaset to manage its business and uses Mylkio as an industry-specific discovery channel.

Potential integration:

- Dukaset remains the source of truth for the seller's business inventory and operational records.
- The seller explicitly connects an eligible Dukaset catalogue or selected products to Mylkio.
- Product descriptions, prices and availability can synchronize through authenticated APIs or webhooks.
- Mylkio displays the seller's relevant products to dairy-focused buyers.
- Enquiries or orders can be passed back to the seller's Dukaset workflow.
- The seller manages business operations in Dukaset rather than maintaining two unrelated inventories.

The integration should be opt-in, permissioned, observable and resilient to synchronization failures. It should define which system owns each field, how stock changes are handled, how deleted or unavailable products are reflected, and how duplicate or stale listings are prevented.

The same integration layer could eventually support other relevant VersalyLabs products.

## 34.7 Marketplace monetization hypotheses

Potential revenue models:

- Free basic listings to establish marketplace supply.
- Paid featured or promoted listings.
- Premium seller storefronts.
- Business subscriptions for advanced marketplace tools.
- Sponsored category placements.
- Commission on completed transactions, if Mylkio supports and can verify the transaction.
- Lead-generation fees for qualified enquiries, if transparent and accepted by users.

Initial recommendation: begin with free basic listings and optional paid visibility after marketplace activity is established. Do not assume that sellers will pay before demonstrating meaningful buyer demand.

## 34.8 Trust, safety and regulated categories

Livestock, veterinary products, medicines, food products and professional services need category-specific rules.

Before enabling a category, define:

- Seller and professional verification requirements.
- Listing eligibility and required disclosures.
- Prohibited products and activities.
- Applicable Kenyan legal and regulatory requirements.
- Animal welfare and livestock-sale considerations.
- Medicine and veterinary-product restrictions.
- Food safety and traceability expectations where applicable.
- Reporting, moderation and takedown processes.
- Buyer and seller responsibilities and dispute handling.

Mylkio should not become an unmoderated classifieds board for high-risk products or services.

---

# 35. Mylkio Community: Farmer Knowledge and Industry Network

## 35.1 Purpose

Mylkio Community is intended to make practical dairy-farming knowledge easier to share. Farmers can learn from other farmers, ask questions, exchange experiences and discover relevant information.

The existing project already includes community groups as documented in the as-built sections. The broader community vision below is an expansion of that foundation, not a statement that every capability is already implemented.

## 35.2 Proposed capabilities

### Discussion and posts

- Create text posts and questions.
- Attach photos and videos where supported.
- Comment and reply.
- React to and bookmark useful posts.
- Follow contributors and topics.
- Search discussions.
- Report inappropriate or misleading content.

### Topic communities

Possible categories:

- Animal health and welfare.
- Feeding, fodder and nutrition.
- Milk production and quality.
- Breeding, genetics and calving.
- Calf rearing.
- Farm management and profitability.
- Equipment and technology.
- Cooperative operations.
- Dairy business and markets.
- General dairy farming.

### Regional communities

Location-based groups could help farmers share locally relevant information, such as:

- Kiambu Dairy Farmers.
- Nakuru Dairy Farmers.
- Uasin Gishu Dairy Farmers.
- Nyandarua Dairy Farmers.
- Meru Dairy Farmers.

Location should be optional and coarse-grained by default. Public posts must not reveal a farm's exact address or sensitive location details without explicit consent.

### Professional participation

Verified veterinarians, animal nutritionists, agricultural professionals, researchers and approved organizations could participate through professional profiles.

Professional verification should be based on a defined process and must not be represented by a purchasable badge alone.

### News and educational publishing

Potential editorial content:

- Kenyan dairy-industry news.
- Milk-market and pricing information, with source and date.
- Agricultural research summaries.
- Government and regulatory updates.
- New dairy technologies.
- Training opportunities and events.
- Cooperative and partner announcements.
- Practical educational guides.

Content should distinguish news, opinion, user-generated experience and qualified professional guidance.

## 35.3 Farmer profiles and reputation

Potential public profile fields, controlled by the user:

- Display name or farm name.
- General location.
- Farming interests and experience.
- Public posts and contributions.
- Followed topics.
- Verified professional or organization status where applicable.

Possible contribution indicators include helpful answers, accepted solutions, useful educational contributions and community participation. Reputation should not imply that a person is medically or technically qualified unless independently verified.

## 35.4 Moderation and community safety

Community features require:

- Community rules and acceptable-use policy.
- Reporting and moderation queues.
- Spam and abuse controls.
- Admin and moderator permissions.
- Handling of misinformation and unsafe animal-treatment advice.
- Clear separation between personal experience and professional guidance.
- Privacy controls for profiles, photos and locations.
- Procedures for urgent animal-health or disease reports.

Disease and outbreak reporting must follow a qualified review and escalation process. Public reports should not expose personal or farm information unnecessarily, and Mylkio must not present unverified reports as confirmed outbreaks.

---

# 36. Mylkio Connect: Farm Visits, Mentorship and Professional Services

## 36.1 Purpose

Mylkio Connect is a proposed layer for turning digital discovery into useful real-world learning and service relationships.

Farmers should be able to discover other farms willing to host visits, learn from experienced farmers, book qualified professionals and find relevant agricultural events.

## 36.2 Farm visits and demonstrations

Participating farms could publish visit profiles containing:

- Farm name and general location.
- Farming focus or specialization.
- Herd or production information voluntarily shared.
- Demonstrations offered.
- Visitor capacity and eligibility.
- Available dates and times.
- Visit duration and fees, if any.
- Visitor requirements and safety instructions.

A visitor flow could be:

1. Discover participating farms.
2. Review the farm's profile and available learning experiences.
3. Request a visit and propose a date.
4. Host accepts, declines or suggests another date.
5. Both parties receive confirmation and visit instructions.
6. The visit is completed and feedback may be submitted.

Exact farm addresses should be disclosed only after the host accepts a booking and agrees to share them. Farms should be able to screen requests, set visitor limits and cancel visits.

Potential demonstrations include milking practices, calf management, feed preparation, silage making, breeding management, farm record keeping and dairy business operations.

## 36.3 Mentorship

Experienced farmers could offer structured mentorship in areas such as:

- Herd management.
- Milk production improvement.
- Feeding and fodder planning.
- Breeding and genetics.
- Calf rearing.
- Farm profitability.
- Cooperative participation.
- Farm expansion and investment planning.

Mentors should define their experience, availability, session format and any fees. Mylkio should avoid presenting informal mentorship as a substitute for veterinary, legal or financial professional advice.

## 36.4 Professional service discovery and bookings

Potential providers:

- Veterinarians.
- Artificial insemination providers.
- Animal nutritionists.
- Hoof-trimming providers.
- Farm consultants.
- Milking-equipment technicians.
- Dairy infrastructure installers and maintenance providers.

Potential capabilities:

- Professional profiles and verification.
- Service descriptions and service areas.
- Availability and booking requests.
- Enquiry and appointment status.
- Reviews after completed engagements, with moderation.
- Optional payments in a later phase.

Professional credentials, scope of practice and any applicable licensing requirements must be checked before a provider is promoted as verified.

## 36.5 Events and training

An events calendar could include:

- Agricultural exhibitions.
- Dairy workshops.
- Cooperative AGMs.
- Veterinary camps.
- Farm open days.
- Farmer field days.
- Training courses.
- Product demonstrations.
- Research and industry conferences.

Event organizers could be farmers, cooperatives, training institutions, agricultural organizations, suppliers or Mylkio administrators.

---

# 37. Mylkio Intelligence: AI and Data-Assisted Features

## 37.1 Purpose

Mylkio Intelligence is a proposed intelligence layer across the ecosystem. It should use permissioned Mylkio data and curated knowledge to help users understand their records, discover relevant information and make better-informed decisions.

It should not be treated as a standalone chatbot disconnected from the product's data.

## 37.2 Farm assistant

A farmer could ask questions such as:

- How much milk did I produce last month?
- How much did I sell, and how much remains unpaid?
- Which cows have declining recorded production?
- Which cows have upcoming reminders?
- What were my largest expense categories?
- How has my milk production changed over the last three months?
- Which records should I review?

The assistant should calculate answers from actual records, explain the date range and assumptions, and link back to the underlying records or report. It must distinguish missing data from zero values and avoid presenting estimates as confirmed facts.

## 37.3 Farm insights

Potential features:

- Milk production trends.
- Cow-level production comparisons.
- Unusual changes in recorded production.
- Expense and cost-per-litre trends.
- Outstanding buyer balances.
- Upcoming herd-care tasks.
- Data-quality warnings.
- Summaries of farm performance.

Predictive features should be introduced only after there is enough reliable data and appropriate domain validation. Any prediction should show its basis and limitations.

## 37.4 Cooperative assistant

For authorized cooperative users, potential questions include:

- How much milk was collected this month?
- Which collection centres have changed most compared with the previous period?
- How many member statements remain unreconciled?
- Which payment schedules have outstanding approvals?
- Which members have unresolved delivery discrepancies?
- Generate a monthly collection summary.

The assistant must enforce the same organization, role and record-level permissions as the underlying application. It must not reveal one farmer's private records to another farmer or to an unauthorized cooperative user.

## 37.5 Marketplace discovery assistant

A farmer could ask:

- Where can I find a milking machine near me?
- Show available dairy heifers in Nakuru within my budget.
- Find feed suppliers serving my area.
- Which nearby providers offer artificial insemination?

The assistant should search current, eligible listings and clearly show seller, location, price and listing freshness where available. It must not invent inventory, availability, seller credentials or reviews.

## 37.6 Agricultural knowledge assistant

A curated knowledge assistant could help explain general dairy farming concepts using credible agricultural and veterinary sources.

Requirements:

- Prefer reputable and locally relevant sources.
- Show source attribution and, where possible, publication or review dates.
- Separate general educational information from professional diagnosis.
- Escalate urgent animal-health concerns to qualified veterinary professionals.
- Avoid unsupported medicine, dosage and treatment instructions.
- Keep clinical content behind an expert review process.

## 37.7 AI governance and implementation

- Use explicit permissions and data minimization.
- Do not use one user's private farm data to answer another user's questions.
- Provide a way to inspect the records behind numerical answers.
- Log relevant AI actions without unnecessarily retaining sensitive prompts or records.
- Evaluate accuracy using representative Kenyan dairy-farming scenarios.
- Provide fallback behavior when the AI service is unavailable.
- Do not make the existing rules-based vet symptom checker sound like an AI system; its current implementation is described in section 27.
- AI photo analysis, diagnosis and autonomous treatment recommendations are not part of the initial scope.

---

# 38. VersalyLabs Product Integration: Mylkio and Dukaset

## 38.1 Strategic opportunity

Mylkio and Dukaset address different but complementary needs.

- Mylkio provides dairy-industry-specific workflows and discovery.
- Dukaset provides business-management and commerce workflows for retailers, wholesalers and other businesses.

A veterinary shop, animal-feed supplier or equipment dealer could use Dukaset to manage its business while using Mylkio as a specialized channel to reach dairy farmers.

This creates value for the seller and makes Mylkio Marketplace more useful to farmers.

## 38.2 Example integration

1. A veterinary shop operates its inventory, sales and customer records in Dukaset.
2. The business opts in to a Mylkio seller profile.
3. The seller chooses which eligible products to publish on Mylkio.
4. Dukaset shares approved catalogue, price and availability updates through a secure integration.
5. A farmer discovers a product on Mylkio and submits an enquiry or order.
6. The enquiry or order is made available to the seller in the appropriate Dukaset workflow.
7. The seller handles the sale through their agreed business process.

## 38.3 Shared integration principles

VersalyLabs should consider a shared integration layer with:

- Authenticated APIs.
- Webhooks and retry handling.
- Explicit business connection and revocation.
- Field-level data ownership.
- Product and seller identifiers.
- Inventory and availability synchronization.
- Audit logs for integration actions.
- Rate limits and abuse controls.
- Error visibility and reconciliation.
- Consent and data-sharing documentation.

Do not tightly couple Mylkio's database to Dukaset's internal schema. Each product should remain independently deployable and maintainable.

## 38.4 Future cross-product opportunities

The integration pattern could eventually support other relevant VersalyLabs products and external business systems. Cross-product promotion should remain relevant and permissioned; users should not be forced to create accounts for unrelated products to use Mylkio.

---

# 39. Business Model and Monetization Hypotheses

The expanded ecosystem creates multiple possible customer groups and revenue streams. These are hypotheses for validation, not approved prices or proven willingness to pay.

| Customer group | Potential revenue model |
| --- | --- |
| Individual farmers | Free entry tier and paid farm-management subscriptions |
| Larger farms | Higher-tier subscriptions, team access and advanced reporting |
| Cooperatives | Institutional subscription, onboarding and support |
| SACCOs | Separately scoped institutional software, subject to legal and regulatory review |
| Marketplace sellers | Premium storefronts, featured listings and business subscriptions |
| Advertisers and suppliers | Clearly labelled sponsored placements |
| Service providers | Premium profiles or transparent booking commissions |
| Training and event organizers | Event promotion, ticketing or booking fees |
| Institutional partners | Sponsored farmer access, program subscriptions and integrations |
| Advanced users | Premium AI and analytics features |

## 39.1 Farmer pricing

The existing Mylkio Farm plans and pricing implementation remain as recorded in the as-built sections. The following are additional strategic hypotheses, not replacements for the implemented pricing:

- Free/basic access may help grow the farmer network.
- Paid plans can unlock more advanced farm-management functionality.
- Cooperatives or institutional partners may sponsor subscriptions for members.
- Advanced AI or analytics may become a paid extra only after usefulness and operating costs are validated.

## 39.2 Indicative marketplace pricing hypotheses

Potential experiments:

- Basic listings: free.
- Premium storefront: approximately KSh 500–1,500 per month.
- Featured listing: fixed fee for a defined promotion period.
- Completed transaction commission: only if the platform supports and can reliably identify the transaction.

These figures are discussion starting points only. Validate supplier economics, listing conversion, willingness to pay and marketplace demand before implementation.

## 39.3 Cooperative pricing

Institutional pricing should be based on factors such as:

- Number of members.
- Number of collection centres.
- Monthly milk volume or operational scale.
- Required modules.
- User and role count.
- Data migration and onboarding requirements.
- Support and training needs.
- Integrations and reporting requirements.

A cooperative quote should include implementation and ongoing support costs rather than assuming that a single low monthly subscription will cover all institutional needs.

## 39.4 Marketplace liquidity before monetization

The marketplace needs relevant supply and active buyers. Early monetization should not discourage participation before the platform demonstrates value.

Recommended initial approach:

1. Free basic listings.
2. Build and measure relevant buyer traffic.
3. Track enquiries and seller response rates.
4. Introduce optional paid visibility.
5. Test subscriptions or commissions only where value is measurable.

---

# 40. Go-to-Market and Network Growth

## 40.1 Start with a focused geography and customer segment

The initial market remains Kenyan dairy farmers. Do not attempt nationwide institutional deployment before the product has been validated with real farmers and at least one suitable partner.

The first geographic and customer segments should be chosen using actual access to pilot farms, cooperative relationships, connectivity conditions and willingness to participate.

## 40.2 Farmer-led growth

- Offer a useful basic farm-management experience.
- Make it easy to invite another farmer.
- Let farmers share useful public content and marketplace listings.
- Provide practical onboarding and local-language support.
- Encourage community participation without forcing it.

## 40.3 Cooperative-led growth

- Identify a small number of potential pilot cooperatives.
- Map their current member, collection and payment workflows.
- Demonstrate how Mylkio addresses a specific operational problem.
- Agree on data ownership, permissions, onboarding and support.
- Start with a limited workflow before expanding.
- Let the cooperative invite members who consent to join.

## 40.4 Supplier-led growth

- Recruit relevant veterinary shops, feed suppliers and equipment dealers.
- Offer low-friction basic listings.
- Where appropriate, onboard businesses already using Dukaset.
- Measure listing quality, freshness, enquiries and seller response.
- Expand categories only after moderation and compliance processes are ready.

## 40.5 Community and content-led growth

- Publish useful, well-sourced dairy-farming resources.
- Encourage expert contributions.
- Create regional groups when there is enough activity to keep them useful.
- Organize farm visits, demonstrations and field days.
- Use search-friendly educational content to attract farmers who are researching specific problems.

## 40.6 Network effects

The ecosystem can reinforce itself:

- More farmers make the platform more valuable to cooperatives and suppliers.
- More cooperatives create a clearer reason for their members to join.
- More suppliers improve marketplace choice.
- More useful community contributions increase repeat visits.
- More farm visits and professional services make Mylkio useful beyond record keeping.
- Better permissioned data can improve insights and discovery.

These network effects are not automatic. They depend on trust, active participation, quality supply, reliable records and useful matching.

---

# 41. Proposed Product Roadmap

The roadmap below is strategic and indicative. It does not replace the completed engineering roadmap in the as-built record. Existing features may be reused, but every expansion requires discovery, technical design and acceptance criteria.

| Stage | Focus | Candidate deliverables | Exit criteria |
| --- | --- | --- | --- |
| Foundation | Validate and strengthen Mylkio Farm | Supervised farmer pilots, real-device testing, usability fixes, reliable data and onboarding | Farmers complete core workflows and demonstrate recurring use |
| Community expansion | Grow the farmer network | Profiles, discussion improvements, regional groups, moderation, educational publishing | Active participation and moderation capacity are demonstrated |
| Marketplace MVP | Enable supplier and farmer discovery | Seller profiles, listings, search, location filters, enquiries and reporting | Real sellers maintain listings and buyers submit useful enquiries |
| Cooperative pilot | Validate institutional workflows | Member records, collection workflows, statements, reconciliation, announcements and audit trail | A partner validates workflows and agrees to a supervised pilot |
| Connect | Facilitate real-world learning and services | Farm visit profiles, visit requests, professional directory and events | Hosts/providers and farmers complete successful engagements |
| Intelligence | Add grounded AI and analytics | Farm Q&A, report summaries, marketplace discovery and curated knowledge assistant | Accuracy, permissions, usefulness and operating costs pass evaluation |
| Ecosystem integrations | Connect VersalyLabs products | Dukaset catalogue integration and shared integration infrastructure | Reliable synchronization, clear data ownership and real seller adoption |

## 41.1 Prioritization rules

When choosing the next development cycle, assess each feature against:

1. Evidence of customer demand.
2. Number of users who benefit.
3. Frequency and importance of the problem.
4. Revenue or distribution potential.
5. Implementation effort and maintenance burden.
6. Legal, privacy and operational risk.
7. Dependencies on data, integrations or third parties.
8. Whether it strengthens the existing farm-management foundation.

Do not start all modules simultaneously. A small, working feature with real users is preferable to a broad collection of unfinished modules.

---

## 41.2 Remaining phases (engineering plan, 6 December 2026)

Phases 1–9 and their follow-ups are built (sections 13 and 20–31). The phases below continue the numbering. They fold together three sources:
- the ecosystem stages in the table above;
- the Kenyan dairy market research of November 2026, summarised under each phase;
- the open items in section 30.

They follow the prioritisation rules in 41.1. One phase at a time; each starts with discovery and a written design in `docs/`, and ships with migrations and tests. A phase may move earlier only when its precondition is met. For example, Phase 13 moves up if a cooperative signs a pilot.

Market findings these phases answer (sources in the research notes):
- Farmers keep only about KSh 10–14 a litre, and feed is 55–70% of costs.
- Co-ops pay monthly in arrears, and arrears build up: New KCC owed Rift farmers about KSh 300m in 2025.
- About half of milk income is cash or credit to local buyers.
- Calving intervals run 16–21 months, against a 12-month target.
- Antibiotic residues appear in 10–29% of milk samples, and fake vet drugs are common.
- Lack of collateral is the top barrier to credit.
- Willingness to pay is low at the smallest farms.

### Released 6–13 December 2026

Hosting moved the same day: Vercel account `khalwaleted-7088's projects` (server in Frankfurt, `fra1`), code at `TedKhalwale/mylkio-dairy-ms`, live at https://mylkio-dairy-ms-mu.vercel.app.

| Pull request | What | Plan |
| --- | --- | --- |
| #40 | Homepage redesign and the app on the website theme (Quicksand, forest, milk-white and slip yellow) | All |
| #41 | Money owed: who owes what and how late; lateness bars and co-op deductions breakdown | All; breakdown on Farmer and up |
| #42 | Feed cost per litre, margin over feed, feed type and quantity on feed expenses | Farmer and up |
| #43 | Free Starter, 45-day trial (migration 0017), VersalyLabs name, this overview, the backup routine | All |
| #44 | Breeding helper: watch for a cow coming back on heat, pregnancy check due, which services hold (6 December) | Farmer and up |
| #45 | "Milk safe to sell" date, and a log of medicine batches (6 December) | All |
| #46 | Official animal ID, and vaccinations by disease (7 December) | All |
| #47 | Mobile layout fixed on every screen, and the Add Cow crash fix (7 December) | All |
| #48 | Milk income statement for a lender (7 December) | Farm Pro |
| #49 | Feed in store and days of feed left for the dry season (7 December) | Farmer and up |
| #50 | Mastitis (CMT) test log, quarter by quarter (7 December) | All |
| #51 | Calf weights and weaning (7 December) | All |
| #52 | Undo a payment allocation (7 December) | All |
| #53 | Household delivery calendar with skipped days (7 December) | All |
| #54 | Activity by person (7 December) | Farm Pro |
| #55 | Leave a farm, and hand a farm to a manager (migration 0018, 7 December) | All |
| #56 | Function-only database role for the app (migration 0019, 7 December); the Vercel switch is still to do | — |
| #57 | Murang'a pilot kit and the pilot county research (12 December) | — |
| #58 | Admin: set the end of a farm's free trial (migration 0020, 13 December) | Admin |

### Phase 10: Foundation and pilot (ecosystem stage "Foundation")

Goal: real farmers use Mylkio Farm every week, on real phones, with their data safe.

- **People, not code (section 30):**
  - backups, with a restore test;
  - a real-phone test on a low-cost Android;
  - Neon Auth production email settings;
  - a lawyer's review of Privacy and Terms, and Data Protection (ODPC) registration. **Waiting:** VersalyLabs is not yet a registered company; both need the registered name.
  - a veterinarian's review of the vet guide, which also opens outbreak reporting on live farms. **Waiting:** no vet yet; the owner is finding one.
  - a review of the Kiswahili. **The owner checks it while testing the app before the pilots.**
  - the support phone number: **confirmed** as +254 184 129145 (6 December 2026);
  - housekeeping: the old snapshots are replaced (latest `before-0020-trial-end`, 13 December 2026) and the database passwords were rotated (6 December 2026). **Still to do:** switch `DATABASE_URL` to the function-only login (`docs/function-only-role.md`), change the test-account passwords, and delete the old Vercel project;
  - confirming that the morning phone reminder arrives on a real phone.
- **Pricing decisions** (made and applied 6 December 2026, migration 0017):
  - **Starter is free**: records, reminders, offline use and export, up to 5 cows. It never comes due. (It was KSh 700, about 10–14% of a 3-cow farm's margin.)
  - **The trial is 45 days**, so one co-op pay cycle is reconciled before paying. Farms on a trial when 0017 runs get 45 days from their start.
  - **Farm Pro stays KSh 2,800**; revisit a large-herd price after the pilot.
  - Still open: showing the price in litres ("about a litre a day"); co-op-sponsored seats come with Phase 13.
- **Backups:** stay on Neon's free plan and take snapshots: one before every database change, and one weekly (`docs/backups.md`).
- **Supervised pilots** with 10–30 farms in one county, measured with the farmer metrics in 42.1. **Pilot county: Murang'a** (decided by the owner, 12 December 2026, from the research in `reports/Kenya dairy pilot county choice.md`). Start with a co-op in Maragua (Kamahuha area) that sells to New KCC, introduced by the County Cooperatives Officer; Kangari United Dairy (Kigumo) is the second approach. Reasons: New KCC arrears there in September 2026, small co-ops with new coolers, and middling internet use. Fallback county: Kiambu. Next: a field visit to confirm the payment problem before signing farms. The pilot kit (co-op pitch, farmer sign-up, weekly check-in, draft consent note) is in `docs/pilot-muranga/`; each pilot farm's trial is set to the pilot's end in Admin (#58).
- **Brand:** done. The company name is VersalyLabs on the website, in the app and in Privacy and Terms (changed 6 December 2026).
- **Exit:** farmers complete the core workflows and come back after 30 and 90 days.

### Phase 11: Farm depth, giving the paid plans a money reason (strengthens "Foundation")

Goal: each paid plan saves a farm more than it costs. Mostly Farmer and Farm Pro.

| Feature | Plan | Size | Builds on |
| --- | --- | --- | --- |
| Breeding helper: watch for a cow coming back on heat, pregnancy-check and dry-off reminders, conception rate by inseminator or bull. **Built**: #44 | Farmer | S–M | Fertility flags |
| "Milk safe to sell" date per treatment, a log of drug batches and where they were bought, a mastitis test log. **Built**: #45, and the mastitis test log 7 December 2026 (`docs/mastitis-tests.md`) | All | S | Withdrawal warnings |
| Official animal ID and vaccination record (recorded by hand; no claim of a link to KIAMIS or ANITRAC). **Built**: #46 | All | S | Cow profiles |
| Fodder stock and "days of feed left" for the dry season. **Built 7 December 2026** (`docs/fodder-stock.md`) | Farmer | M | Feed types and quantities (#42), seasonal calendar |
| Milk income statement for a lender, 6–12 months, shareable. **Built 7 December 2026** (`docs/income-statement.md`); the one-off purchase on lower plans waits for M-Pesa billing | Farm Pro; one-off purchase on lower plans | S | Farm report |
| SMS reminders (finish them), and workers recording milk by SMS. **Waiting** for an SMS provider account (needs the registered company) | Farmer | M | Reminders; SMS is marked "coming soon" |
| M-Pesa billing: STK push or paybill, weekly, monthly, annual or seasonal plans, a dry-season pause. **Waiting** for a Daraja account and a business shortcode (needs the registered company) | All | M | Billing (section 23) |
| Backlog from section 30 | Mixed | S each | Existing screens |

The section 30 backlog items are: an undo button for allocations (**built 7 December 2026**, `docs/undo-allocation.md`); household delivery calendars and skipped deliveries (**built 7 December 2026**, `docs/delivery-calendar.md`); calf weights and weaning (**built 7 December 2026**, `docs/calf-weights.md`); leaving a farm and transferring ownership (**built 7 December 2026**, `docs/leave-and-transfer.md`, migration 0018); per-person activity reports (**built 7 December 2026**, `docs/activity-report.md`); a database role with row-level security (**function-only role built 7 December 2026**, `docs/function-only-role.md`, migration 0019; full row-level security not built).

- **Do not build:** a ration calculator; AI or photo diagnosis; in-house loans or insurance.
- **Exit:** paying farms use the Farmer features weekly, and fewer farms cancel after the trial.

### Phase 12: Community expansion (ecosystem stage "Community expansion")

Already live: SACCO and area groups, invitation links, discussion, outbreak reports (closed on live farms until a vet approves the guide), moderation, official alerts, and alerts as phone notifications.

- Topic communities: health, feeding, breeding, calf rearing, milk quality, markets.
- Opt-in regional groups by county. Location stays coarse and is never an exact farm address.
- Farmer profiles the user controls, bookmarks and following, and search.
- Photos in posts. This needs moderation, storage and a privacy review. Then update `tests/landing-content.test.ts`, which today forbids the website from claiming photos.
- Verified professional participation, using a defined verification process, never a paid badge.
- Editorial publishing: news, and milk prices with source and date, kept apart from opinion and experience.
- **Precondition:** moderation capacity (staff time, rules, the report queue) is in place before groups open beyond staff-created ones.
- **Exit:** active contributors weekly, and questions answered within a day (42.4).

### Phase 13: Cooperative pilot (ecosystem stage "Cooperative pilot")

**Precondition:** one dairy cooperative signs a supervised pilot and a data-sharing agreement. Not a SACCO's financial services.

- Organisation model: cooperative, branches and collection centres, memberships, granular roles (manager, clerk, accountant, board member, auditor). Design permissions before screens (43.3).
- Farmer-to-cooperative connection with membership verification and explicit consent.
- Member statements the co-op publishes, set beside the farmer's own records. Each record shows its source: farmer-entered or co-op-confirmed. This builds on the farmer-side statements, reconciliation and Money owed (#41).
- Discrepancy queries with status and history; announcements and meeting notices, reusing official alerts and phone notifications.
- Accountability: an append-only audit trail; corrections by reversal, never overwrite; separation of duties; approval of payment schedules.
- Connect before replacing: import statements from the co-op's existing system (EasyMa, DairyWorks and the like) instead of rebuilding weighing scales and payroll.
- Pricing per 39.3: members, collection centres, modules, onboarding and support.
- **Deferred:** SACCO lending, deposits and shares; payment initiation; voting.
- **Exit:** the partner validates the workflows, and discrepancies are raised and resolved in the app.

### Phase 14: Marketplace MVP (ecosystem stage "Marketplace MVP")

- Seller profiles, listings, search, county filters, photos, enquiries by call, WhatsApp or form, reporting and takedown.
- Start with low-risk categories: feeds and fodder, then equipment, then services.
- Livestock and veterinary medicines wait until their rules exist (34.8).
- Labels on every listing: verified seller or not, price indicative or fixed, availability last confirmed on a date.
- Free basic listings. Paid visibility only after enquiries are measured (39.4).
- Links from the farm app where they help, for example from the feed cost card to feed suppliers in the farmer's county.
- **Exit:** real sellers keep listings fresh and buyers send useful enquiries (42.3).

### Phase 15: Connect (ecosystem stage "Connect")

- A professional directory and booking requests, extending "Vets near you": AI providers, nutritionists, hoof trimmers, milking-equipment technicians. Credentials are checked before "verified" is shown.
- An events calendar: field days, AGMs, vet camps, training.
- Farm-visit profiles and visit requests. The exact address is shared only after the host accepts.
- Mentorship listings, clearly labelled as not professional advice.
- **Exit:** completed visits, bookings and event sign-ups (42.4).

### Phase 16: Intelligence (ecosystem stage "Intelligence")

- A farm assistant that answers from the farm's own records using the existing calculations: production, money owed, feed cost, cost per litre, milk drop and reminders. Every answer shows its date range and links to the records behind it.
- Monthly plain-language summaries and data-quality warnings.
- Later, after Phases 13 and 14: a cooperative assistant under the same role permissions, and a marketplace discovery assistant that never invents listings.
- A curated knowledge assistant only behind expert review. No photo diagnosis or treatment advice (37.7).
- **Exit:** numerical answers match the records, the permission tests pass, and the cost per useful answer is known (42.5).

### Phase 17: Ecosystem integrations (ecosystem stage "Ecosystem integrations")

- A shared integration layer: authenticated APIs, webhooks with retries, explicit connection and revocation, field ownership, an audit log.
- Dukaset catalogue sync for marketplace sellers who opt in, with Dukaset as the source of truth for stock and price.
- Payment-provider integrations shared across products where it is safe.
- **Precondition:** real Dukaset sellers want to list on Mylkio.

### Order at a glance

```
Phase 10   Foundation and pilot: people tasks, then the Murang'a pilot        ← now
Phase 11   Farm depth: built, except SMS and M-Pesa (waiting on the registered company)
Phase 12   Community expansion
Phase 13   Cooperative pilot        ← moves up as soon as a co-op signs
Phase 14   Marketplace MVP
Phase 15   Connect
Phase 16   Intelligence
Phase 17   Ecosystem integrations (Dukaset)
```

---

# 42. Validation and Success Metrics

## 42.1 Farmer product metrics

- Farmers invited, registered and activated.
- Percentage completing farm setup.
- Time required to record daily milk.
- Weekly active farms.
- Frequency of milk and herd-care record entry.
- Reminder completion and overdue rates.
- Percentage of farmers returning after 30 and 90 days.
- Support requests and onboarding assistance required.
- Data synchronization failures and unresolved conflicts.

## 42.2 Cooperative metrics

- Cooperatives in discovery, pilot and active use.
- Members onboarded and verified.
- Percentage of deliveries recorded digitally.
- Statement reconciliation completion.
- Number and age of unresolved discrepancies.
- Payment schedule approval time.
- Member usage of statements and announcements.
- Administrative time saved, measured with partner input.

## 42.3 Marketplace metrics

- Active sellers and verified sellers.
- Active listings by category and location.
- Listing freshness and availability accuracy.
- Search-to-listing views.
- Enquiries per listing.
- Seller response rate and response time.
- Enquiry-to-transaction conversion where measurable.
- Repeat buyers and sellers.
- Reports, takedowns and disputed listings.

## 42.4 Community and Connect metrics

- Weekly active contributors.
- Questions receiving useful responses.
- Time to first helpful response.
- Returning community members.
- Active regional groups.
- Farm visit requests and completed visits.
- Professional booking requests and completed engagements.
- Event registrations and attendance.

## 42.5 Intelligence metrics

- Successful answer rate on evaluated questions.
- Numerical answer correctness against source records.
- Percentage of answers with traceable supporting records.
- User-rated usefulness.
- Escalation rate for veterinary or other professional questions.
- Unauthorized-data-access test results.
- Cost per useful interaction.

Metrics should be instrumented only where collection is necessary and transparent. Avoid collecting sensitive data merely because it may be useful for future analytics.

---

# 43. Data, Identity, Permissions and Platform Architecture Considerations

The existing architecture and sync implementation are documented in the as-built sections. The ecosystem expansion introduces additional entities and permission boundaries that must be designed before implementation.

## 43.1 Likely domain entities

Potential new entities include:

- Organizations.
- Organization branches and collection centres.
- Organization memberships.
- Cooperative roles and permissions.
- Member verification records.
- Milk collection entries.
- Statements and reconciliation records.
- Approval workflows.
- Audit events.
- Marketplace sellers and storefronts.
- Listings and listing categories.
- Enquiries and orders.
- Professional profiles and credentials.
- Community profiles and posts.
- Groups and moderation records.
- Farm visit hosts and bookings.
- Events and registrations.
- Integration connections and synchronization logs.
- AI interaction metadata and source references.

These are conceptual entities, not a prescribed database schema. They should be refined through domain modeling and migration planning.

## 43.2 Identity and account model

A person may participate in more than one context: as a farm owner, cooperative member, employee, seller, professional or community participant.

Avoid creating unnecessary duplicate accounts for each role. Consider a shared identity with separately authorized memberships, organization roles and farm access.

A person's access to one farm or organization must not imply access to another.

## 43.3 Permission boundaries

At minimum, distinguish:

- Personal account data.
- Private farm records.
- Farm-team records.
- Cooperative operational records.
- Member-specific cooperative records.
- Organization-wide reports.
- Public marketplace listings.
- Private seller business records.
- Public community content.
- Private messages and enquiries.
- Professional credentials and verification records.
- Platform administration data.

Use least privilege, server-side authorization and explicit consent for data sharing. Do not rely only on hiding interface elements.

## 43.4 Shared infrastructure

Potential shared services:

- Authentication and identity.
- Organization and membership management.
- Notifications.
- File and media handling.
- Search and discovery.
- Location and service-area handling.
- Payment-provider integrations.
- Audit and activity records.
- API and webhook infrastructure.
- Analytics and reporting.
- AI gateway and retrieval services.

Reuse should be deliberate. A shared service must not create unnecessary coupling or weaken the security boundaries between products.

---

# 44. Legal, Privacy, Safety and Operational Considerations

The ecosystem expansion increases the amount and variety of information handled by Mylkio. Each new module requires its own review.

Key areas:

- Kenya Data Protection Act, 2019 and applicable regulations.
- Data controller and processor responsibilities.
- Consent, purpose limitation and data minimization.
- Data-sharing agreements with cooperatives and partners.
- Retention, correction, export and deletion processes.
- Security incident response.
- Marketplace seller and listing terms.
- Consumer protection and dispute handling.
- Veterinary professional and product verification.
- Animal welfare and livestock listing safeguards.
- Applicable controls for veterinary medicines and other regulated products.
- Payment-provider and financial-services compliance.
- Event and farm-visit safety and liability.
- Community moderation and harmful-content policies.
- AI transparency, evaluation and human escalation.

Legal and regulatory requirements must be confirmed with qualified Kenyan professionals before the relevant functionality is launched. A feature being technically possible does not mean it is legally or operationally ready.

---

# 45. Open Strategic Questions

These questions should be resolved through product discovery and partner conversations. They are not assumed decisions.

1. Should the first cooperative pilot target a dairy cooperative, a dairy-focused SACCO, or an organization that operates both structures?
2. Which cooperative workflows create the greatest immediate value: member records, milk collection, statements, payment reconciliation, governance or communication?
3. Which records should synchronize between Mylkio Farm and a cooperative, and what consent should be required?
4. Which marketplace category has the strongest initial supply and buyer demand?
5. Should the first marketplace experience be listings and enquiries only, or is there a pilot partner who needs order management?
6. Which sellers are likely to use Dukaset, and which external systems will need integration?
7. What verification is appropriate for livestock sellers, veterinary professionals, veterinary products and other high-risk categories?
8. Should community access be open to all registered users, or should some groups require verified farmer or professional status?
9. What safeguards and screening should apply to farm visits and mentorship?
10. Which Mylkio Intelligence questions can be answered reliably from existing data?
11. Which partner could sponsor access for a group of farmers?
12. What is the smallest paid institutional pilot that can be delivered and supported well?

---

# 46. Current Status Versus Proposed Ecosystem Scope

This distinction is important for product planning, investor discussions and coding-agent instructions.

| Area | Status as represented in this document |
| --- | --- |
| Mylkio Farm | Existing implemented product; see sections 1–31 for the recorded as-built details and known gaps |
| Existing community groups | Partially implemented; see sections 26, 28, 30 and the detailed community-group documents |
| Full cooperative management portal | Proposed; not represented as complete |
| Cooperative member statements and collection workflows | Existing farmer-side cooperative delivery and statement workflows are built; organization-side cooperative administration is proposed |
| Cooperative governance and multi-level approvals | Proposed |
| Full Mylkio Marketplace | Proposed; not represented as built |
| Dukaset-to-Mylkio catalogue integration | Proposed |
| Expanded farmer community and editorial platform | Proposed expansion beyond existing group functionality |
| Farm visit booking and mentorship | Proposed |
| Professional booking marketplace | Proposed |
| Mylkio Intelligence AI assistant | Proposed; the existing vet symptom checker is rules-based, not AI |
| Cross-product VersalyLabs integration layer | Strategic architecture direction; implementation scope to be designed |

## 46.1 Instructions for future development work

When using this overview to plan or implement changes:

- Inspect the current repository, migrations, tests and relevant `docs/` files before assuming the status of an existing feature.
- Treat sections 1–31 as the recorded November 2026 as-built baseline, not a guarantee that no later code changes have occurred.
- Treat sections 32–46 as proposed strategic direction unless a later implementation record explicitly changes the status. Section 41.2 is the agreed engineering order for the remaining phases.
- Do not silently mark proposed features as built.
- Do not implement the entire ecosystem in one development cycle.
- Preserve existing offline-first farm workflows, record integrity, permissions and data isolation.
- Design new organization and marketplace permissions before building their user interfaces.
- Use migrations and tests for every persistent data change.
- Update this overview and the relevant detailed `docs/` files after each meaningful release.
- Record what is implemented, what is partially implemented, what is deferred and what still needs real-world validation.

---

# 47. Document Maintenance

This document now combines the existing product specification and as-built record with a proposed long-term ecosystem strategy.

For future revisions:

1. Update the as-built status only after checking the code, database migrations and deployed environment.
2. Keep strategic proposals visibly separate from implemented functionality.
3. Record product decisions and their evidence.
4. Update the roadmap based on pilot feedback and validated demand.
5. Keep detailed technical implementation documents in `docs/` and link them from section 31.
6. Review pricing hypotheses, legal assumptions and integration dependencies before presenting them as commitments.

**Current strategic direction:** Mylkio's foundation is dairy farm management. Its long-term opportunity is to connect the wider dairy farming industry through cooperative tools, marketplace discovery, farmer community, real-world services and permissioned intelligence.


# Milk income statement for a lender

Built 7 December 2026 (Phase 11). No database change, no outside account. For the **Farm Pro and Custom** plans (a new plan flag, `incomeStatement`), for **owners and managers** only. Worked out on the phone from the local copy, so it works offline.

Code: `lib/income-statement.ts` (rules), `lib/income-copy.ts` (English and Kiswahili wording and the share text), `components/settings/IncomeStatementCard.tsx` (the Settings card and the statement). Tests: `tests/income-statement.test.ts`.

## Why a second document

The farm report (see `weekly-summary-and-farm-report.md`) shows the whole farm: herd, milk, buyers. A bank, SACCO or microfinance officer deciding on a loan asks one narrower question: **how much money comes in, how steadily, and from whom**. The income statement answers that, and only that.

## What it shows

In Settings, under the farm report: **Milk income statement**. The owner picks **6, 9 or 12 months** and the last month (any of the last 24).

- Header: farm name, county, owner, phone, statement date, period covered.
- Summary: average received in a month with payments, months with payments received ("4 of 6 months"), the lowest and highest month, and what buyers owe the farm today (with how many buyers).
- Month by month: milk sold (L), billed, received, expenses, net cash, with totals. Net cash is received less expenses recorded in the same month.
- Where the milk income came from: the share of billed income from cooperatives, households and traders, in whole percents that always add up to 100 (largest remainder).
- Footer: "Prepared from the farmer's own records in Mylkio. Not audited or verified by Mylkio."

## Rules

- The same functions as Sales and Finance (`salesInRange`, `cashReceived`, `expensesInRange`, `summariseBalances`), voided records left out; a test checks each month matches.
- A month with no records of a kind shows a **dash, never a zero**. Net is a dash only when neither money received nor expenses were recorded.
- The average is over months that had payments, so a farm that started recording three months ago is not made to look poorer by empty months. The months-with-payments line shows the lender how many there were.
- "Owed to the farm" counts buyers who owe, not advances the farm holds.
- No buyer names, no cow, health or treatment detail.

## Sharing

- **Print or save as PDF**: the existing print stylesheet prints only the statement on A4.
- **Share**: the phone's own share sheet (WhatsApp, SMS, email), or WhatsApp (`https://wa.me/?text=...`) where there is none, with a short text summary. The farmer chooses who receives it; nothing is sent for them.

## Not built

A stored link a lender can open (it would need the database and an access rule), a verified or audited statement, M-Pesa statement import, and any loan or credit scoring (out of scope: no in-house loans).

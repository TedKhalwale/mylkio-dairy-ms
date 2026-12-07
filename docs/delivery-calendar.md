# Household delivery calendar and skipped days

Built 7 December 2026 (from the section 30 backlog). No database change.

Households and other direct customers (not co-operatives, whose monthly statements already cover each month) usually take the same milk every day. Before this, a missed day only showed up as a smaller bill at the end of the month.

## What it does

Sales, Bills: a **Delivery calendar** card. Pick a customer and a month; each day shows:

- **Delivered**, with the litres (from deliveries that are not voided; two deliveries in a day are added up);
- **Skipped**: the customer asked for no milk. Tap a day to mark it, tap again to clear it. Days ahead can be skipped (away next week). A day with a delivery cannot be skipped;
- **Missed**: a daily customer got nothing and did not skip, from the day the customer was added up to today;
- **Not due**: before the customer was added, days not reached yet, and every empty day for an on-demand customer.

Under the grid: days delivered, skipped and missed, and litres delivered against the usual order (usual litres × days due, that is delivered plus missed).

The usual daily order is a new optional field on the buyer form ("Usual daily order (litres)"), shown for every buyer but co-operatives.

## Rules

`lib/delivery-calendar.ts`. The usual order and skipped days are two optional fields on the buyer (`usualLitres`, `skippedDates`), so they sync with the buyer record and need no migration. The calendar never changes bills, balances or deliveries. Only owners and managers see Sales.

Not built: a "short" flag for a day delivered below the usual order, reminders to deliver, and sending the calendar to the customer.

Tests: `tests/delivery-calendar.test.ts`.

# Undo a payment allocation

Built 7 December 2026 (from the section 30 backlog). No database change.

Before this, a payment applied to the wrong co-op statement or customer bill could only be fixed by voiding the whole payment and recording it again.

## What it does

Sales, Payments: each "Applied to Bill B-12: KSh 1,500" line has an **Undo** button. It asks why (the same reason prompt as voiding a delivery or payment, "Entered by mistake" filled in), then voids that allocation:

- the allocation stays in history with the date and reason (allocations are append-only, like payments);
- the money goes back to "not linked to a statement or bill", and **Allocate** appears again;
- the statement or bill goes back to unpaid or partly paid.

The buyer's balance does not change: it is worked out from the payment itself, linked or not.

## Rules

`undoAllocation` in `lib/settlements.ts` (used by `AppStorage.voidAllocation`): needs a reason, touches only that allocation, and undoing an allocation twice changes nothing. The server already accepts exactly this change to an allocation (setting `voidedAt` and `voidReason`), and refuses any other edit or un-voiding, so there is no migration. Only owners and managers see Sales.

Tests: `tests/settlements.test.ts` ("undoes an allocation").

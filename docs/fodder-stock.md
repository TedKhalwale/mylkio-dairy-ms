# Feed in store and days of feed left

Built 7 December 2026 (Phase 11). No database change, no outside account. On the **Farmer plan and above** (a new plan flag, `fodderStock`), in Finance under Feed cost, so owners and managers see it. Worked out on the phone, so it works offline.

Code: `lib/fodder-stock.ts` (rules), `lib/fodder-copy.ts` (English and Kiswahili), `components/finance/FodderStockCard.tsx` (the card and the count form). Tests: `tests/fodder-stock.test.ts`.

## Why

The dry season is when milk falls and farms buy feed at the highest prices. A farm that knows in October that its hay runs out in mid-January can buy or conserve while feed is cheap.

## What the farmer does

**Count a feed**: what feed (the feed types from Feed cost), the unit (bag, bale, kg, tonne, load), how much is in store, how much the herd uses a day, and the date counted (today by default, never in the future). One count per feed type; counting again replaces it.

## What the card shows, for each feed

- About how much is left and for how many days, with the date it runs out.
- Whether it lasts through the dry season under way, or the next one (the seasonal calendar's usual pattern: short dry January–February, cool dry June–September), or how many days short it is and about how much more to buy or conserve.
- What was bought since the count, when there was any.
- "Counted N days ago. Count again" once a count is over 30 days old.

## Rules

- In store today = the count + the same feed bought since − the daily use × days since the count, never below zero.
- "Bought since" = feed expenses after the count date up to today, of the same feed type (as Feed cost reads it, including older records typed from their description) and the **same unit**, with a quantity, voided ones left out. Buying on the count day is taken to be in the count already.
- Days left are whole days (rounded down). The amount still needed is rounded up.

## Where it is kept

On the farm record (`Farm.fodderStock`), which is already stored and synced as JSON, so there is no new kind of record and no database change. Only owners and managers can change the farm record, which matches who sees Finance. Workers' phones receive the counts with the farm record (quantities only, no money).

shortcut: one count per feed on the farm record and no history of counts. If farms want a stock history or workers recording feed used, it becomes its own kind of record (a migration like 0010).

## Not built

A history of counts, recording feed used each day, units converted between each other (a bag bought does not add to a count in kg), per-area dry seasons, and any ration advice.

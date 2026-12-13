# Backups: snapshots on Neon's free plan

Decision (6 December 2026): stay on Neon's free plan and take snapshots, instead of paying for a longer history window.

## What this does and does not cover

- Neon keeps only **6 hours** of history on the free plan. A mistake noticed within 6 hours can be undone to any minute (point-in-time restore). After that, only a snapshot can help.
- A **snapshot** is a copy of the whole database at one moment. Restoring one brings back everything as it was then, and loses everything since. So it is for a disaster, not for undoing one wrong record.
- **The free plan holds only one snapshot at a time.** Taking a new one means deleting the old one first, so there is only one restore point.
- Phones are a second safety net. Each phone keeps its own copy of its farm, and farmers can save a file with Settings, "Download backup".

## The routine

**Before every database change** (every new migration, for example 0017):
1. Open the Neon console, project **mylkio**, branch **production**.
2. Under **Backup & restore** (or **Snapshots**), delete the old snapshot. Today (13 December 2026) that is `before-0020-trial-end`.
3. Create a new snapshot named `before-00NN-<short name>`, for example `before-0017-free-starter`.
4. Apply the migration (`npm run db:migrate` against production), then check `/api/health`.

**Every week** (pick a day, for example Monday morning):
1. Delete the old snapshot.
2. Create one named `weekly-YYYY-MM-DD`.

**Once, now, and then every three months: test a restore.**
1. Restore the latest snapshot into a **new branch**, never over production.
2. Point a local copy of the app at that branch (`DATABASE_URL` in `.env.local`) and check a farm's milk, cows and sales are there.
3. Delete the test branch.

## When to move to a paid plan

Pay for a plan with 7 or more days of history when any of these is true:
- more than about 50 farms are using Mylkio every week;
- a co-op pilot starts (Phase 13);
- a missed weekly snapshot would lose more than a day of work that nobody could re-enter.

## Who does it

The owner, in the Neon console. Claude can also take and delete snapshots through the Neon tools when asked. Each delete is confirmed first, because a deleted snapshot cannot be brought back.

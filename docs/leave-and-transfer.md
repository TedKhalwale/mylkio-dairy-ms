# Leaving a farm and handing over a farm

Built 7 December 2026 (from the section 30 backlog). **Needs migration `0018_leave_and_transfer.sql`**: two new database functions, no table or column changes. The migration is not applied by deploying: run `npm run db:migrate` against production when the owner says so. Until then the two buttons show an error and change nothing; everything else works as before.

## What it does

**Hand over the farm** (Settings, Your team; owner only, shown once the farm has a second person). The owner picks one of the farm's **managers** and confirms. That manager becomes the owner (team, plan and payments) and the old owner becomes a manager. The plan, its payments and every record stay with the farm. A worker must be made a manager first. The app reloads so the old owner sees a manager's screens.

**Leave this farm** (Settings, the card with your name and role; managers and workers, not the demo). After a confirm, the person is taken off the farm at once and signed out, which clears the phone's copy of the farm. What they recorded stays. A person belongs to one farm, so they can then start their own farm or join another with an invitation.

The owner cannot leave: they hand the farm over first, then leave as a manager.

## Rules (in the database)

- `leave_farm(actor, farm)`: refused for the owner and for anyone not on the farm; the delete itself can never remove an owner.
- `transfer_farm_ownership(actor, farm, member)`: only the owner, only to a manager of that farm, never to themselves. The old owner is made a manager before the new one is made owner, under the farm's lock, so the farm never has two owners.
- Each writes an audit row (`team.leave`, `team.transfer`), like the other team changes.
- Server: `POST` (hand over) and `DELETE` (leave) on `/api/farms/[farmId]/membership`.

Decisions (7 December 2026): the old owner stays on as a manager; only a manager can receive a farm; no acceptance step by the new owner.

Not built: the new owner accepting before the hand-over takes effect, and changing the farm profile's "owner name" (the new owner edits it).

Tests: `tests/server/leave-transfer.test.ts` (on a real Postgres with every migration).

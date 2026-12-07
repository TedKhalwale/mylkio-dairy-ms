# A function-only database login for the app

Built 7 December 2026 (from the section 30 backlog). **Migration `0019_function_only_role.sql`**, plus a one-time switch of `DATABASE_URL` in Vercel. Decision (7 December 2026): a function-only role now; full row-level security not built (see the end).

## Why

The app connected to Postgres as the database owner. Every farm, team, community and admin action already goes through a function in schema `public` that takes the signed-in user's id and checks membership or role. But with the owner's login, a leaked `DATABASE_URL` or an injected query could read or change every table directly.

## What 0019 does

- Every function in `public` runs with its owner's rights (`SECURITY DEFINER`) and a fixed `search_path = public, pg_temp`, so it still reads and writes what it needs.
- Nobody but the owner may run them by default: `EXECUTE` is revoked from `PUBLIC`.
- A group role, `mylkio_functions` (no login), may run them, and has **no rights on any table, sequence or view**.
- `public.harden_functions()` does the above and can be run again. Only the owner can run it.

Applying 0019 changes nothing for the running app: it still connects as the owner until the switch below.

**Every later migration that creates or replaces a function must end with `select public.harden_functions();`.** `CREATE OR REPLACE FUNCTION` resets a function to `SECURITY INVOKER`. `tests/db/function-only-role.test.ts` fails if a migration forgets.

## Checked

- On real Postgres (PGlite, every migration), logged in as a `mylkio_functions` login: the app's functions work (sign-up, account); every table read, update and delete is refused; it cannot run `harden_functions` or create a table; and the functions still refuse a stranger.
- On the Neon `preview` branch (0018 and 0019 applied there, 7 December 2026), through the pooled connection and the same driver the app uses: all 102 functions hardened, none open to `PUBLIC`. A throwaway login could call `get_account` and the health check, and was refused on `farm_records`, `profiles`, `subscriptions`, `harden_functions`, creating a table, and `farm_changes` for a farm it is not on. The throwaway login was dropped afterwards.

## Switching production (owner's steps)

1. Apply 0019 to production (`npm run db:migrate` with the owner's direct connection string, or ask Claude). Nothing changes for users yet.
2. In the Neon console, SQL editor, **production** branch, create the app's login with a strong password (Neon needs plain text and at least 60 bits of randomness), so the password never passes through anyone else:
   `create role mylkio_app login password '<long random password>' in role mylkio_functions;`
   Do **not** create it under Roles in the Neon console: roles made there join `neon_superuser`, which can read everything.
3. Build the pooled connection string for `mylkio_app` (the production pooled host, database `neondb`, `sslmode=require`), and set it as `DATABASE_URL` for Production in Vercel. Keep the owner's string out of Vercel; it is only needed on the machine that runs migrations.
4. Redeploy. Check `/api/health`, sign in, open a farm, record milk, and open Admin.
5. Rollback: put the owner's string back in `DATABASE_URL` and redeploy. Nothing else changes.

If the Neon–Vercel integration manages `DATABASE_URL`, it may write the owner's string back on new deployments or preview branches. Check after the switch, and turn off its management of that variable if it does.

## Not built: full row-level security

Row-level rules on the farm tables would trust the same user id the functions are given. To add real protection they need every function (102) reworked to set the user once per request in a transaction, with policies keyed on that setting. That is a much larger and riskier change, and was left out on purpose.

Limit that remains: a leaked app login can still call the functions with any user id it knows, because the database trusts the id the server passes (the server checks the Neon Auth session first). It can no longer dump tables directly.

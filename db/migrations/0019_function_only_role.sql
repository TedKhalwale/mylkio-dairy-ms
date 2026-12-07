-- A restricted database user for the app: it may run the app's functions and nothing else (section 30 backlog,
-- 7 December 2026).
--
-- Until now the app connected as the database owner, so a leaked DATABASE_URL, or an injected query, could read or
-- change every table directly. Every farm, team, community and admin action already goes through a function in
-- schema public that takes the signed-in user's id and checks their membership or role. This migration makes that the
-- only way in:
--
--   * Every function in public runs with its owner's rights (SECURITY DEFINER) and a fixed search_path, so it can still
--     read and write the tables it needs.
--   * Nobody but the owner may run them by default (EXECUTE revoked from PUBLIC). The group role mylkio_functions may.
--   * mylkio_functions has no rights on any table, sequence or view.
--
-- The login the app uses is created once per database, outside migrations, so its password is never in the repo:
--     create role mylkio_app login password '...' in role mylkio_functions;
-- then DATABASE_URL in Vercel is switched to that role (docs/function-only-role.md). Until then the app keeps
-- connecting as the owner and nothing changes for it.
--
-- Every later migration that creates or replaces a function must end with:  select public.harden_functions();
-- (CREATE OR REPLACE resets a function to SECURITY INVOKER; tests/db/function-only-role.test.ts fails if one is missed.)
--
-- Additive: one group role, function attributes and grants. No table or data changes.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'mylkio_functions') then
    create role mylkio_functions nologin;
  end if;
end $$;

grant usage on schema public to mylkio_functions;

create or replace function public.harden_functions() returns integer
language plpgsql as $$
declare f record; n integer := 0;
begin
  for f in
    select p.oid::regprocedure as sig
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.prokind = 'f' and p.proname <> 'harden_functions'
      and not exists (select 1 from pg_depend d where d.classid = 'pg_proc'::regclass and d.objid = p.oid and d.deptype = 'e')
  loop
    execute format('alter function %s security definer set search_path = public, pg_temp', f.sig);
    execute format('revoke all on function %s from public', f.sig);
    execute format('grant execute on function %s to mylkio_functions', f.sig);
    n := n + 1;
  end loop;
  return n;
end $$;

revoke all on function public.harden_functions() from public;

select public.harden_functions();

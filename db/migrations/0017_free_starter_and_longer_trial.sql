-- Starter becomes free, and the free trial becomes 45 days (Phase 10 decisions, 6 December 2026).
--
--   * Starter (records, reminders, working offline and export, up to 5 cows) costs nothing and never comes due.
--     The app shows it as "Free plan" (lib/billing.ts); here its price becomes 0 everywhere it is stored.
--   * A new farm's trial runs 45 days, long enough for one co-op pay cycle to be reconciled before paying.
--     Farms still on a trial today get the longer trial too, counted from the day they signed up.
--
-- Additive: nothing is dropped. Paying Farmer and Farm Pro farms are not touched.

-- Starter always costs 0, whatever price an administrator once saved for it.
create or replace function public.plan_price(p_plan text) returns integer
language sql stable as $$
  select case
    when p_plan = 'starter' then 0
    else coalesce(
      (select (value ->> p_plan)::integer from public.site_content
         where key = 'prices' and (value ->> p_plan) ~ '^[0-9]{1,7}$'),
      case p_plan when 'farm_pro' then 2800 when 'custom' then 0 else 1300 end)
  end;
$$;

-- The same as 0007's version, with a 45-day trial.
create or replace function public.provision_farm(
  p_actor text, p_email text, p_name text, p_phone text,
  p_farm_name text, p_county text, p_sub_county text, p_plan text, p_language text
) returns uuid language plpgsql as $$
declare farm uuid; selected_plan text; price integer;
begin
  if p_actor is null or length(p_actor) not between 1 and 200 then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_actor, 0));
  select farm_id into farm from public.farm_memberships where user_id = p_actor;
  if found then return farm; end if;

  if coalesce(length(btrim(p_name)), 0) not between 1 and 120
    or coalesce(length(btrim(p_farm_name)), 0) not between 1 and 160
    or coalesce(length(btrim(p_county)), 0) not between 1 and 80
    or coalesce(length(p_phone), 0) > 32 or coalesce(length(p_sub_county), 0) > 80
    or coalesce(length(p_email), 0) not between 3 and 254 then
    raise exception 'Valid farm onboarding information required' using errcode = '22023';
  end if;

  selected_plan := coalesce(p_plan, 'farmer');
  if selected_plan not in ('starter','farmer','farm_pro') then selected_plan := 'farmer'; end if;
  price := public.plan_price(selected_plan);

  insert into public.profiles(id, email, name, phone)
  values (p_actor, lower(btrim(p_email)), btrim(p_name), coalesce(p_phone, ''))
  on conflict (id) do nothing;

  insert into public.farms(data) values (jsonb_build_object(
    'name', btrim(p_farm_name), 'county', btrim(p_county), 'subCounty', nullif(btrim(coalesce(p_sub_county, '')), ''),
    'ownerName', btrim(p_name), 'phone', coalesce(p_phone, ''), 'operatingStyle', 'individual',
    'preferredLanguage', case when p_language = 'sw' then 'sw' else 'en' end,
    'currency', 'KSh', 'createdAt', now())) returning id into farm;
  update public.farms f set data = f.data || jsonb_build_object('id', farm) where f.id = farm;

  insert into public.farm_memberships(farm_id, user_id, role) values (farm, p_actor, 'owner');
  insert into public.subscriptions values (farm, jsonb_build_object(
    'plan', selected_plan, 'status', 'trial', 'monthlyPriceKsh', price,
    'startDate', now(), 'renewsAt', now() + interval '45 days'));
  insert into public.farm_records(farm_id, bucket, id, version, change_seq, data, updated_by)
  select farm, 'farm', farm::text, 1, nextval('public.farm_record_change_seq'), f.data, p_actor
  from public.farms f where f.id = farm;
  return farm;
end $$;

-- Starter farms already signed up: their price is now 0.
update public.subscriptions
   set details = details || jsonb_build_object('monthlyPriceKsh', 0)
 where details ->> 'plan' = 'starter';

-- Trials still running get 45 days from their start (never shorter than they already had).
update public.subscriptions
   set details = details || jsonb_build_object('renewsAt',
         greatest((details ->> 'renewsAt')::timestamptz, (details ->> 'startDate')::timestamptz + interval '45 days'))
 where details ->> 'status' = 'trial'
   and (details ->> 'renewsAt') is not null and (details ->> 'startDate') is not null
   and (details ->> 'renewsAt')::timestamptz > now();

-- A saved Starter price on the website becomes 0, so every screen agrees.
update public.site_content
   set value = value || jsonb_build_object('starter', 0), updated_at = now()
 where key = 'prices' and value ? 'starter';

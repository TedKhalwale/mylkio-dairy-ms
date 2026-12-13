-- An administrator can set the day a farm's free trial ends, for example to the end of a supervised pilot.
-- Only a farm whose status is still "trial" (running or ended); paid farms move by recording payments.
-- The trial runs to the end of the chosen day in Nairobi. Logged in the plan history and the audit log.

create function public.admin_set_trial_end(p_actor text, p_farm uuid, p_ends date) returns timestamptz
language plpgsql as $$
declare
  current jsonb; after jsonb; ends timestamptz;
  today date := (now() at time zone 'Africa/Nairobi')::date;
begin
  if not public.is_platform_admin(p_actor) then raise exception 'Admin required' using errcode = '42501'; end if;
  if p_ends is null or p_ends < today or p_ends > today + 366 then
    raise exception 'Choose a trial end from today to a year ahead' using errcode = '22023';
  end if;
  select details into current from public.subscriptions where farm_id = p_farm for update;
  if not found then raise exception 'Subscription missing' using errcode = '22023'; end if;
  if current ->> 'status' is distinct from 'trial' then
    raise exception 'Only a farm on a free trial can have its trial end changed' using errcode = '22023';
  end if;

  ends := ((p_ends + 1)::timestamp at time zone 'Africa/Nairobi') - interval '1 second';
  update public.subscriptions set details = details || jsonb_build_object('renewsAt', ends)
    where farm_id = p_farm returning details into after;
  perform public.log_subscription_change(p_actor, p_farm, 'admin', current, after);
  insert into public.audit_logs(farm_id, actor_id, action, bucket, revision)
  values (p_farm, p_actor, 'subscription.trial_end', 'subscription', 0);
  return ends;
end $$;

select public.harden_functions();

-- Leaving a farm, and handing a farm to another person (section 30 backlog, 7 December 2026).
--
--   * leave_farm: a manager or worker takes themselves off the farm. They lose access at once; what they recorded
--     stays. The owner cannot leave: they hand the farm to a manager first. A person belongs to one farm, so after
--     leaving they can start their own farm or join another with an invitation.
--   * transfer_farm_ownership: the owner makes one of the farm's managers the owner, and becomes a manager. The plan,
--     its payments and every record stay with the farm. Only a manager can receive a farm (make a worker a manager
--     first). The new owner can manage the team and the plan straight away.
--
-- Additive: two new functions; no table or column changes. Each writes an audit row, like the other team changes.

create function public.leave_farm(p_actor text, p_farm uuid) returns void
language plpgsql as $$
declare my_role text;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text, 2));
  my_role := public.farm_role(p_actor, p_farm);
  if my_role is null then raise exception 'Not a member of this farm' using errcode = '42501'; end if;
  if my_role = 'owner' then raise exception 'The owner cannot leave' using errcode = '42501'; end if;
  delete from public.farm_memberships where farm_id = p_farm and user_id = p_actor and role <> 'owner';
  insert into public.audit_logs(farm_id, actor_id, action, bucket, revision, record_id) values (p_farm, p_actor, 'team.leave', 'team', 0, p_actor);
end $$;

create function public.transfer_farm_ownership(p_actor text, p_farm uuid, p_member text) returns void
language plpgsql as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text, 2));
  if public.farm_role(p_actor, p_farm) is distinct from 'owner' then raise exception 'Owner access required' using errcode = '42501'; end if;
  if p_member is null or p_member = p_actor or public.farm_role(p_member, p_farm) is distinct from 'manager' then
    raise exception 'Only a manager of this farm can become its owner' using errcode = '42501';
  end if;
  -- Old owner first, so the farm never has two owners.
  update public.farm_memberships set role = 'manager' where farm_id = p_farm and user_id = p_actor;
  update public.farm_memberships set role = 'owner' where farm_id = p_farm and user_id = p_member;
  insert into public.audit_logs(farm_id, actor_id, action, bucket, revision, record_id) values (p_farm, p_actor, 'team.transfer', 'team', 0, p_member);
end $$;

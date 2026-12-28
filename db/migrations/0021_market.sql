-- Marketplace identities need no membership or farm. One active offer per category per identity.
create table public.market_listings (
  id uuid primary key default gen_random_uuid(),
  author text not null,
  category text not null check (category in ('buyer','product','vet','service')),
  details jsonb not null,
  approved_by text,
  expires_at timestamptz not null,
  unique (author, category)
);
revoke all on public.market_listings from public, mylkio_functions;

create function public.market_board(actor text) returns jsonb language sql stable as $$
  select jsonb_build_object('admin', public.is_platform_admin(actor), 'listings', coalesce(
    (select jsonb_agg(details || jsonb_build_object(
      'id', id, 'category', category, 'mine', author = actor,
      'approved', approved_by is not null, 'expires', expires_at
    ) order by (approved_by is null) desc, expires_at desc)
    from public.market_listings where expires_at > now()
      and (approved_by is not null or author = actor or public.is_platform_admin(actor))), '[]'::jsonb));
$$;

create function public.market_change(actor text, action text, item uuid, kind text, info jsonb)
returns boolean language plpgsql as $$
begin
  if coalesce(length(actor),0) = 0 then return false; end if;
  if action = 'post' then
    delete from public.market_listings where expires_at <= now();
    insert into public.market_listings(author,category,details,expires_at)
      values(actor,kind,info,now() + case when kind = 'buyer' then interval '7 days' else interval '30 days' end)
      on conflict (author,category) do nothing;
  elsif action = 'approve' then
    update public.market_listings set approved_by = actor
      where id = item and author <> actor and public.is_platform_admin(actor) and expires_at > now();
  elsif action = 'remove' then
    delete from public.market_listings where id = item and (author = actor or public.is_platform_admin(actor));
  else return false;
  end if;
  return found;
end $$;
select public.harden_functions();

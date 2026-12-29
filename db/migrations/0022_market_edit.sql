-- A fresh ID on each edit prevents approval of unseen changes from a stale
-- review screen and prevents old photo URLs from showing a different image.
create function public.market_edit(actor text, item uuid, kind text, info jsonb)
returns boolean language plpgsql as $$
declare
  previous jsonb;
  pictures jsonb := '[]'::jsonb;
  photo jsonb;
begin
  select details into previous from public.market_listings
    where id = item and author = actor and category = kind and expires_at > now()
    for update;
  if not found or info is null or info->>'consent' is distinct from 'true' then return false; end if;
  -- Integers refer only to the owner's existing images. Strings are new JPEGs
  -- already validated and re-encoded by the API.
  for photo in select value from jsonb_array_elements(info->'photos') loop
    if jsonb_typeof(photo) = 'number' then
      photo := previous->'photos'->(photo::text::integer);
    end if;
    if jsonb_typeof(photo) is distinct from 'string' then return false; end if;
    pictures := pictures || jsonb_build_array(photo);
  end loop;
  update public.market_listings
    set id = gen_random_uuid(), approved_by = null,
        details = (info - 'id' - 'sold') || jsonb_build_object('photos', pictures, 'action', 'post')
    where id = item and author = actor;
  return found;
end $$;

create function public.market_sell(actor text, item uuid)
returns boolean language plpgsql as $$
begin
  update public.market_listings set details = details || '{"sold":true}'::jsonb
    where id = item and author = actor and category = 'product' and expires_at > now();
  return found;
end $$;

select public.harden_functions();

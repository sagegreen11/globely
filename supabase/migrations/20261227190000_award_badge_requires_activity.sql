-- Tighten badge awards so a signed-in client cannot collect a badge by naming the slug.
-- Apply this after:
--   1. supabase/migrations/20261226120000_globe_schema.sql
--   2. supabase/migrations/20261227040000_mobile_client_rpcs.sql
-- Sage already applied those two files. Run this third file in the Supabase SQL editor.
-- No project keys belong here.

-- Internal check used by award_badge. Not granted to clients.
create or replace function public.badge_activity_group(badge_slug text, uid uuid, target_group uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  matched uuid;
begin
  if uid is null or badge_slug is null then
    return null;
  end if;

  if badge_slug = 'trip-created' then
    select g.id into matched
    from public.groups g
    where g.creator_id = uid
      and (target_group is null or g.id = target_group)
    order by g.created_at
    limit 1;
    return matched;
  end if;

  if badge_slug = 'trip-joined' then
    select m.group_id into matched
    from public.group_members m
    where m.user_id = uid
      and m.role = 'member'
      and (target_group is null or m.group_id = target_group)
    order by m.joined_at
    limit 1;
    return matched;
  end if;

  if badge_slug = 'poll-vote' then
    select p.group_id into matched
    from public.poll_votes v
    join public.polls p on p.id = v.poll_id
    where v.voter_id = uid
      and (target_group is null or p.group_id = target_group)
    order by v.created_at
    limit 1;
    return matched;
  end if;

  if badge_slug = 'itinerary-stop' then
    select i.group_id into matched
    from public.itinerary_items i
    where i.created_by = uid
      and (target_group is null or i.group_id = target_group)
    order by i.created_at
    limit 1;
    return matched;
  end if;

  if badge_slug = 'expense-logged' then
    select e.group_id into matched
    from public.expenses e
    where e.created_by = uid
      and (target_group is null or e.group_id = target_group)
    order by e.created_at
    limit 1;
    return matched;
  end if;

  if badge_slug = 'gallery-photo' then
    select g.group_id into matched
    from public.gallery_photos g
    where g.created_by = uid
      and (target_group is null or g.group_id = target_group)
    order by g.created_at
    limit 1;
    return matched;
  end if;

  -- Stamps record that the group marked a place complete. There is no stamped_by column,
  -- so the matching row is a completed stamp in a group this traveler belongs to.
  if badge_slug = 'trip-stamp' then
    select s.group_id into matched
    from public.trip_stamps s
    join public.group_members m on m.group_id = s.group_id
    where m.user_id = uid
      and s.stamped = true
      and (target_group is null or s.group_id = target_group)
    order by s.created_at
    limit 1;
    return matched;
  end if;

  return null;
end;
$$;

revoke all on function public.badge_activity_group(text, uuid, uuid) from public;
revoke all on function public.badge_activity_group(text, uuid, uuid) from authenticated;

drop function if exists public.award_badge(text, uuid);

create function public.award_badge(badge_slug text, target_group uuid default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  bid uuid;
  matched_group uuid;
  wrote integer;
begin
  if uid is null then
    raise exception 'Sign in to collect a badge.';
  end if;

  select id into bid from public.badges where slug = badge_slug;
  if bid is null then
    raise exception 'Unknown badge.';
  end if;

  if target_group is not null and not public.is_group_member(target_group) then
    raise exception 'You are not in this group.';
  end if;

  matched_group := public.badge_activity_group(badge_slug, uid, target_group);
  if matched_group is null then
    raise exception 'That badge needs the matching activity first.';
  end if;

  insert into public.user_badges (user_id, badge_id, group_id)
  values (uid, bid, coalesce(target_group, matched_group))
  on conflict do nothing;

  get diagnostics wrote = row_count;
  return wrote > 0;
end;
$$;

revoke all on function public.award_badge(text, uuid) from public;
grant execute on function public.award_badge(text, uuid) to authenticated;

-- Same publication pattern as the first schema. RLS still limits reads to the
-- traveler and people who share a group. Inserts are enough for unlock sync.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'user_badges'
  ) then
    alter publication supabase_realtime add table public.user_badges;
  end if;
end $$;

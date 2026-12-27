-- Extra functions the Expo app needs. The first schema migration lets a member
-- read a trip, but a joining traveler cannot look up an invite code, add their
-- own membership, notify other members, or insert a badge row.
-- Apply this after 20261226120000_globe_schema.sql. No project keys belong here.

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

create or replace function public.join_trip(invite text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  gid uuid;
  gname text;
  code text;
begin
  if auth.uid() is null then
    raise exception 'Sign in to join a trip.';
  end if;
  code := upper(trim(invite));
  select id, name into gid, gname
  from public.groups
  where invite_code = code;
  if gid is null then
    raise exception 'No group matches that code.';
  end if;
  insert into public.group_members (group_id, user_id, role)
  values (gid, auth.uid(), 'member')
  on conflict do nothing;
  insert into public.notifications (user_id, group_id, kind, body)
  select user_id, gid, 'member', 'A traveler joined ' || gname || '.'
  from public.group_members
  where group_id = gid
    and user_id <> auth.uid();
  return gid;
end;
$$;

create or replace function public.notify_trip_members(target_group uuid, note_kind text, note_body text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.is_group_member(target_group) then
    raise exception 'You are not in this group.';
  end if;
  insert into public.notifications (user_id, group_id, kind, body)
  select user_id, target_group, note_kind, note_body
  from public.group_members
  where group_id = target_group
    and user_id <> auth.uid();
end;
$$;

create or replace function public.award_badge(badge_slug text, target_group uuid default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  bid uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in to collect a badge.';
  end if;
  select id into bid from public.badges where slug = badge_slug;
  if bid is null then
    return;
  end if;
  insert into public.user_badges (user_id, badge_id, group_id)
  values (auth.uid(), bid, target_group)
  on conflict do nothing;
end;
$$;

revoke all on function public.join_trip(text) from public;
revoke all on function public.notify_trip_members(uuid, text, text) from public;
revoke all on function public.award_badge(text, uuid) from public;
grant execute on function public.join_trip(text) to authenticated;
grant execute on function public.notify_trip_members(uuid, text, text) to authenticated;
grant execute on function public.award_badge(text, uuid) to authenticated;

-- Globe mobile schema, ported from migrations/001_init.sql and migrations/002_trip_journal.sql.
-- profiles.id is auth.users.id. The web app's sub/stage keys are not used here.
-- Apply this in the Supabase SQL editor or with the Supabase CLI. Do not put project keys in this file.

create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  display_name text not null,
  bio text not null default '',
  photo_id uuid,
  preferences jsonb not null default '{}'::jsonb,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text not null default '',
  creator_id uuid not null references public.profiles (id),
  invite_code text not null unique,
  picture_id uuid,
  cover_id uuid,
  cover_tone text not null default 'sand',
  destination_id text,
  trip_start date,
  trip_end date,
  savings_goal numeric not null default 0,
  trip_budget numeric not null default 0,
  map_style text not null default 'paper',
  map_privacy text not null default 'group',
  map_share_token text unique,
  created_at timestamptz not null default now(),
  constraint groups_name_length check (char_length(trim(name)) >= 2),
  constraint groups_invite_format check (invite_code ~ '^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$'),
  constraint groups_map_privacy check (map_privacy in ('group', 'link'))
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id),
  constraint group_members_role check (role in ('creator', 'member'))
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  storage_path text not null unique,
  mime text not null,
  created_at timestamptz not null default now(),
  constraint photos_mime check (mime in ('image/jpeg', 'image/png', 'image/webp', 'image/gif'))
);

alter table public.profiles
  add constraint profiles_photo_fk foreign key (photo_id) references public.photos (id) on delete set null;
alter table public.groups
  add constraint groups_picture_fk foreign key (picture_id) references public.photos (id) on delete set null;
alter table public.groups
  add constraint groups_cover_fk foreign key (cover_id) references public.photos (id) on delete set null;

create table public.saved_destinations (
  user_id uuid not null references public.profiles (id) on delete cascade,
  destination_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, destination_id)
);

create table public.group_destinations (
  group_id uuid not null references public.groups (id) on delete cascade,
  destination_id text not null,
  shared_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  primary key (group_id, destination_id)
);

create table public.polls (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null,
  deadline timestamptz,
  anonymous boolean not null default false,
  allow_change boolean not null default true,
  status text not null default 'open',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  constraint polls_status check (status in ('open', 'closed'))
);

create table public.poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.polls (id) on delete cascade,
  destination_id text,
  name text not null,
  photo text not null default '',
  description text not null default '',
  sort_order int not null default 0
);

create table public.poll_votes (
  poll_id uuid not null references public.polls (id) on delete cascade,
  option_id uuid not null references public.poll_options (id) on delete cascade,
  voter_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (poll_id, voter_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  body text not null default '',
  reply_to uuid references public.messages (id) on delete set null,
  kind text not null default 'text',
  payload jsonb not null default '{}'::jsonb,
  pinned boolean not null default false,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.message_reactions (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  emoji text not null,
  primary key (message_id, user_id, emoji)
);

create table public.message_reads (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.typing (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.contributions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  amount numeric not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint contributions_amount check (amount > 0)
);

create table public.member_budgets (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  allowance numeric not null default 0,
  primary key (group_id, user_id)
);

create table public.personal_expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount numeric not null,
  category text not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  constraint personal_expenses_amount check (amount > 0)
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  amount numeric not null,
  category text not null,
  paid_by uuid not null references public.profiles (id),
  split_type text not null,
  note text not null default '',
  created_by uuid not null references public.profiles (id),
  destination_id text,
  created_at timestamptz not null default now(),
  constraint expenses_amount check (amount > 0),
  constraint expenses_split_type check (split_type in ('equal', 'custom'))
);

create table public.expense_splits (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  amount numeric not null,
  primary key (expense_id, user_id)
);

create table public.payment_reports (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  recipient_id uuid not null references public.profiles (id),
  amount numeric not null,
  expense_id uuid references public.expenses (id) on delete set null,
  reporter_id uuid not null references public.profiles (id),
  status text not null default 'awaiting',
  created_at timestamptz not null default now(),
  verified_at timestamptz,
  constraint payment_reports_amount check (amount > 0),
  constraint payment_reports_status check (status in ('awaiting', 'verified'))
);

create table public.payment_confirmations (
  report_id uuid not null references public.payment_reports (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete cascade,
  kind text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.scrapbook_pages (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null,
  trip_day int,
  page_date date,
  background text not null default 'cream',
  objects jsonb not null default '[]'::jsonb,
  version int not null default 1,
  updated_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint scrapbook_objects_size check (pg_column_size(objects) <= 200000)
);

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  body text not null,
  entry_date date not null,
  location text not null default '',
  photo_id uuid references public.photos (id) on delete set null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null,
  day date,
  start_time text not null default '',
  location text not null default '',
  notes text not null default '',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.map_pins (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  lat double precision not null,
  lng double precision not null,
  label text not null,
  kind text not null default 'place',
  note text not null default '',
  photo_id uuid references public.photos (id) on delete set null,
  color text not null default '#1e3a4c',
  icon text not null default 'pin',
  route_order int,
  created_at timestamptz not null default now()
);

create table public.location_shares (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  lat double precision not null,
  lng double precision not null,
  sharing boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create table public.budget_limits (
  group_id uuid not null references public.groups (id) on delete cascade,
  category text not null,
  amount numeric not null default 0,
  primary key (group_id, category)
);

create table public.packing_items (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  label text not null,
  packed boolean not null default false,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.trip_stamps (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  label text not null,
  destination_id text,
  stamped boolean not null default false,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  photo_id uuid not null references public.photos (id) on delete cascade,
  caption text not null default '',
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.trip_notes (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null,
  body text not null default '',
  expanded boolean not null default true,
  created_by uuid not null references public.profiles (id),
  updated_at timestamptz not null default now()
);

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null,
  icon text not null default ''
);

create table public.user_badges (
  user_id uuid not null references public.profiles (id) on delete cascade,
  badge_id uuid not null references public.badges (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

create table public.challenges (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null,
  description text not null default '',
  created_by uuid not null references public.profiles (id),
  status text not null default 'open',
  created_at timestamptz not null default now(),
  constraint challenges_status check (status in ('open', 'closed'))
);

create table public.challenge_progress (
  challenge_id uuid not null references public.challenges (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  progress numeric not null default 0,
  completed_at timestamptz,
  primary key (challenge_id, user_id)
);

create index messages_group_created on public.messages (group_id, created_at);
create index notifications_owner on public.notifications (user_id, created_at);
create index scrapbook_group on public.scrapbook_pages (group_id, created_at);
create index group_members_user on public.group_members (user_id);

create or replace function public.is_group_member(target_group uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_creator(target_group uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = target_group
      and user_id = auth.uid()
      and role = 'creator'
  );
$$;

create or replace function public.shares_group_with(other_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid()
      and theirs.user_id = other_user
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  candidate text;
  n int := 0;
begin
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), 'traveler'), '[^a-z0-9]+', '', 'g'));
  if base = '' then
    base := 'traveler';
  end if;
  candidate := substr(base, 1, 16) || substr(replace(new.id::text, '-', ''), 1, 4);
  candidate := substr(candidate, 1, 24);
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := substr(base, 1, 12) || substr(replace(new.id::text, '-', ''), 1, 4) || n::text;
    candidate := substr(candidate, 1, 24);
  end loop;
  insert into public.profiles (id, username, display_name)
  values (
    new.id,
    candidate,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Traveler')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.photos enable row level security;
alter table public.saved_destinations enable row level security;
alter table public.group_destinations enable row level security;
alter table public.polls enable row level security;
alter table public.poll_options enable row level security;
alter table public.poll_votes enable row level security;
alter table public.messages enable row level security;
alter table public.message_reactions enable row level security;
alter table public.message_reads enable row level security;
alter table public.typing enable row level security;
alter table public.contributions enable row level security;
alter table public.member_budgets enable row level security;
alter table public.personal_expenses enable row level security;
alter table public.expenses enable row level security;
alter table public.expense_splits enable row level security;
alter table public.payment_reports enable row level security;
alter table public.payment_confirmations enable row level security;
alter table public.notifications enable row level security;
alter table public.scrapbook_pages enable row level security;
alter table public.journal_entries enable row level security;
alter table public.itinerary_items enable row level security;
alter table public.map_pins enable row level security;
alter table public.location_shares enable row level security;
alter table public.budget_limits enable row level security;
alter table public.packing_items enable row level security;
alter table public.trip_stamps enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.trip_notes enable row level security;
alter table public.badges enable row level security;
alter table public.user_badges enable row level security;
alter table public.challenges enable row level security;
alter table public.challenge_progress enable row level security;

create policy profiles_select on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_group_with(id));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy groups_select_member on public.groups
  for select to authenticated
  using (public.is_group_member(id));
create policy groups_insert_creator on public.groups
  for insert to authenticated
  with check (creator_id = auth.uid());
create policy groups_update_creator on public.groups
  for update to authenticated
  using (public.is_group_creator(id))
  with check (public.is_group_creator(id));

create policy group_members_select on public.group_members
  for select to authenticated
  using (public.is_group_member(group_id) or user_id = auth.uid());
create policy group_members_insert_self_or_creator on public.group_members
  for insert to authenticated
  with check (
    (user_id = auth.uid() and role = 'creator' and exists (
      select 1 from public.groups g where g.id = group_id and g.creator_id = auth.uid()
    ))
    or public.is_group_creator(group_id)
  );
create policy group_members_delete_creator on public.group_members
  for delete to authenticated
  using (public.is_group_creator(group_id) and user_id <> auth.uid());

create policy photos_select on public.photos
  for select to authenticated
  using (
    owner_id = auth.uid()
    or (group_id is not null and public.is_group_member(group_id))
    or exists (
      select 1
      from public.map_pins pin
      join public.groups g on g.id = pin.group_id
      where pin.photo_id = photos.id
        and g.map_privacy = 'link'
    )
  );
create policy photos_insert_own on public.photos
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and (group_id is null or public.is_group_member(group_id))
  );

create policy saved_destinations_own on public.saved_destinations
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy group_destinations_member on public.group_destinations
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id) and shared_by = auth.uid());

create policy polls_member_read on public.polls
  for select to authenticated
  using (public.is_group_member(group_id));
create policy polls_member_insert on public.polls
  for insert to authenticated
  with check (public.is_group_member(group_id) and created_by = auth.uid());
create policy polls_creator_update on public.polls
  for update to authenticated
  using (public.is_group_creator(group_id))
  with check (public.is_group_creator(group_id));

create policy poll_options_member on public.poll_options
  for all to authenticated
  using (exists (
    select 1 from public.polls p where p.id = poll_id and public.is_group_member(p.group_id)
  ))
  with check (exists (
    select 1 from public.polls p where p.id = poll_id and public.is_group_member(p.group_id)
  ));

create policy poll_votes_member_read on public.poll_votes
  for select to authenticated
  using (exists (
    select 1 from public.polls p where p.id = poll_id and public.is_group_member(p.group_id)
  ));
create policy poll_votes_own_write on public.poll_votes
  for insert to authenticated
  with check (
    voter_id = auth.uid()
    and exists (select 1 from public.polls p where p.id = poll_id and public.is_group_member(p.group_id) and p.status = 'open')
  );
create policy poll_votes_own_update on public.poll_votes
  for update to authenticated
  using (voter_id = auth.uid())
  with check (voter_id = auth.uid());

create policy messages_member on public.messages
  for select to authenticated
  using (public.is_group_member(group_id));
create policy messages_insert_own on public.messages
  for insert to authenticated
  with check (public.is_group_member(group_id) and sender_id = auth.uid());
create policy messages_update_own_or_creator on public.messages
  for update to authenticated
  using (sender_id = auth.uid() or public.is_group_creator(group_id))
  with check (public.is_group_member(group_id));

create policy message_reactions_member on public.message_reactions
  for all to authenticated
  using (exists (
    select 1 from public.messages m where m.id = message_id and public.is_group_member(m.group_id)
  ))
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.messages m where m.id = message_id and public.is_group_member(m.group_id))
  );

create policy message_reads_own on public.message_reads
  for all to authenticated
  using (user_id = auth.uid() and public.is_group_member(group_id))
  with check (user_id = auth.uid() and public.is_group_member(group_id));

create policy typing_member on public.typing
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (user_id = auth.uid() and public.is_group_member(group_id));

create policy contributions_member on public.contributions
  for select to authenticated
  using (public.is_group_member(group_id));
create policy contributions_insert_own on public.contributions
  for insert to authenticated
  with check (public.is_group_member(group_id) and user_id = auth.uid());

create policy member_budgets_own on public.member_budgets
  for all to authenticated
  using (user_id = auth.uid() and public.is_group_member(group_id))
  with check (user_id = auth.uid() and public.is_group_member(group_id));

create policy personal_expenses_own on public.personal_expenses
  for all to authenticated
  using (user_id = auth.uid() and public.is_group_member(group_id))
  with check (user_id = auth.uid() and public.is_group_member(group_id));

create policy expenses_member on public.expenses
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy expense_splits_member on public.expense_splits
  for all to authenticated
  using (exists (
    select 1 from public.expenses e where e.id = expense_id and public.is_group_member(e.group_id)
  ))
  with check (exists (
    select 1 from public.expenses e where e.id = expense_id and public.is_group_member(e.group_id)
  ));

create policy payment_reports_member on public.payment_reports
  for select to authenticated
  using (public.is_group_member(group_id));
create policy payment_reports_insert on public.payment_reports
  for insert to authenticated
  with check (public.is_group_member(group_id) and reporter_id = auth.uid());
create policy payment_reports_update_member on public.payment_reports
  for update to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy payment_confirmations_member_read on public.payment_confirmations
  for select to authenticated
  using (exists (
    select 1 from public.payment_reports r where r.id = report_id and public.is_group_member(r.group_id)
  ));
create policy payment_confirmations_insert_other on public.payment_confirmations
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.payment_reports r
      where r.id = report_id
        and public.is_group_member(r.group_id)
        and r.reporter_id <> auth.uid()
        and r.status = 'awaiting'
    )
  );

create policy notifications_own on public.notifications
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy scrapbook_member on public.scrapbook_pages
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy journal_member_read on public.journal_entries
  for select to authenticated
  using (public.is_group_member(group_id));
create policy journal_insert_own on public.journal_entries
  for insert to authenticated
  with check (public.is_group_member(group_id) and user_id = auth.uid());
create policy journal_update_own on public.journal_entries
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
create policy journal_delete_own on public.journal_entries
  for delete to authenticated
  using (user_id = auth.uid());

create policy itinerary_member on public.itinerary_items
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy map_pins_member on public.map_pins
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));
create policy map_pins_link_read on public.map_pins
  for select to authenticated
  using (exists (
    select 1 from public.groups g where g.id = group_id and g.map_privacy = 'link'
  ));

create policy location_shares_member_read on public.location_shares
  for select to authenticated
  using (public.is_group_member(group_id) and sharing = true);
create policy location_shares_own_write on public.location_shares
  for all to authenticated
  using (user_id = auth.uid() and public.is_group_member(group_id))
  with check (user_id = auth.uid() and public.is_group_member(group_id));

create policy budget_limits_member on public.budget_limits
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy packing_member on public.packing_items
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy stamps_member on public.trip_stamps
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy gallery_member on public.gallery_photos
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy trip_notes_member on public.trip_notes
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));

create policy badges_read on public.badges
  for select to authenticated
  using (true);
create policy user_badges_read on public.user_badges
  for select to authenticated
  using (user_id = auth.uid() or public.shares_group_with(user_id));

create policy challenges_member on public.challenges
  for all to authenticated
  using (public.is_group_member(group_id))
  with check (public.is_group_member(group_id));
create policy challenge_progress_member on public.challenge_progress
  for all to authenticated
  using (exists (
    select 1 from public.challenges c where c.id = challenge_id and public.is_group_member(c.group_id)
  ))
  with check (
    user_id = auth.uid()
    and exists (select 1 from public.challenges c where c.id = challenge_id and public.is_group_member(c.group_id))
  );

insert into public.badges (slug, title, description, icon) values
  ('trip-created', 'Trip started', 'Created a group trip.', 'map'),
  ('trip-joined', 'Joined the group', 'Joined a trip with an invite code.', 'ticket'),
  ('poll-vote', 'Cast a vote', 'Voted in a destination poll.', 'stamp'),
  ('itinerary-stop', 'Day planned', 'Added an itinerary stop.', 'compass'),
  ('expense-logged', 'Shared the cost', 'Logged a shared expense.', 'case'),
  ('gallery-photo', 'Kept a photo', 'Added a photo to the trip gallery.', 'camera'),
  ('trip-stamp', 'Stamp collected', 'Marked a trip stamp complete.', 'postmark');

-- Storage notes
-- Create a private bucket named trip-photos. Files are not stored in photos; the table keeps storage_path and mime only.
-- Object path: {user_id}/{photo_id}
-- The anon key is enough for member reads through these policies. Do not put the service role key in the mobile app.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'trip-photos',
  'trip-photos',
  false,
  1800000,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do nothing;

create policy trip_photos_insert_own
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'trip-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy trip_photos_select_allowed
  on storage.objects for select to authenticated
  using (
    bucket_id = 'trip-photos'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or exists (
        select 1
        from public.photos p
        where p.storage_path = name
          and (
            p.owner_id = auth.uid()
            or (p.group_id is not null and public.is_group_member(p.group_id))
            or exists (
              select 1
              from public.map_pins pin
              join public.groups g on g.id = pin.group_id
              where pin.photo_id = p.id
                and g.map_privacy = 'link'
            )
          )
      )
    )
  );

create policy trip_photos_delete_own
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'trip-photos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

alter publication supabase_realtime add table
  public.messages,
  public.message_reactions,
  public.typing,
  public.notifications,
  public.itinerary_items,
  public.expenses,
  public.map_pins,
  public.location_shares,
  public.scrapbook_pages,
  public.poll_votes;

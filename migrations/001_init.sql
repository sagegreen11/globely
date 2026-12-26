create table profiles (
  sub text not null,
  stage text not null,
  username text not null,
  display_name text not null,
  bio text not null default '',
  photo_id text,
  preferences jsonb not null default '{}'::jsonb,
  onboarded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (sub, stage),
  unique (stage, username)
);

create table photos (
  id text primary key,
  owner_sub text not null,
  stage text not null,
  group_id text,
  mime text not null,
  bytes bytea not null,
  created_at timestamptz not null default now()
);

create table groups (
  id text primary key,
  stage text not null,
  name text not null,
  description text not null default '',
  creator_sub text not null,
  invite_code text not null,
  picture_id text,
  cover_id text,
  cover_tone text not null default 'sand',
  destination_id text,
  trip_start date,
  trip_end date,
  savings_goal numeric not null default 0,
  created_at timestamptz not null default now(),
  unique (stage, invite_code)
);

create table group_members (
  group_id text not null references groups(id),
  sub text not null,
  role text not null,
  joined_at timestamptz not null default now(),
  primary key (group_id, sub)
);

create table saved_destinations (
  sub text not null,
  stage text not null,
  destination_id text not null,
  created_at timestamptz not null default now(),
  primary key (sub, stage, destination_id)
);

create table group_destinations (
  group_id text not null references groups(id),
  destination_id text not null,
  shared_by text not null,
  created_at timestamptz not null default now(),
  primary key (group_id, destination_id)
);

create table polls (
  id text primary key,
  group_id text not null references groups(id),
  title text not null,
  deadline timestamptz,
  anonymous boolean not null default false,
  allow_change boolean not null default true,
  status text not null default 'open',
  created_by text not null,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table poll_options (
  id text primary key,
  poll_id text not null references polls(id),
  destination_id text,
  name text not null,
  photo text not null default '',
  description text not null default '',
  sort_order int not null default 0
);

create table poll_votes (
  poll_id text not null references polls(id),
  option_id text not null references poll_options(id),
  voter_sub text not null,
  created_at timestamptz not null default now(),
  primary key (poll_id, voter_sub)
);

create table messages (
  id text primary key,
  group_id text not null references groups(id),
  sender_sub text not null,
  body text not null default '',
  reply_to text,
  kind text not null default 'text',
  payload jsonb not null default '{}'::jsonb,
  pinned boolean not null default false,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create table message_reactions (
  message_id text not null references messages(id),
  sub text not null,
  emoji text not null,
  primary key (message_id, sub, emoji)
);

create table message_reads (
  group_id text not null references groups(id),
  sub text not null,
  last_read_at timestamptz not null default now(),
  primary key (group_id, sub)
);

create table typing (
  group_id text not null references groups(id),
  sub text not null,
  updated_at timestamptz not null default now(),
  primary key (group_id, sub)
);

create table contributions (
  id text primary key,
  group_id text not null references groups(id),
  sub text not null,
  amount numeric not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table member_budgets (
  group_id text not null references groups(id),
  sub text not null,
  allowance numeric not null default 0,
  primary key (group_id, sub)
);

create table personal_expenses (
  id text primary key,
  group_id text not null references groups(id),
  sub text not null,
  amount numeric not null,
  category text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table expenses (
  id text primary key,
  group_id text not null references groups(id),
  amount numeric not null,
  category text not null,
  paid_by text not null,
  split_type text not null,
  note text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

create table expense_splits (
  expense_id text not null references expenses(id),
  sub text not null,
  amount numeric not null,
  primary key (expense_id, sub)
);

create table payment_reports (
  id text primary key,
  group_id text not null references groups(id),
  sender_sub text not null,
  recipient_sub text not null,
  amount numeric not null,
  expense_id text,
  reporter_sub text not null,
  status text not null default 'awaiting',
  created_at timestamptz not null default now(),
  verified_at timestamptz
);

create table payment_confirmations (
  report_id text not null references payment_reports(id),
  sub text not null,
  created_at timestamptz not null default now(),
  primary key (report_id, sub)
);

create table notifications (
  id text primary key,
  stage text not null,
  sub text not null,
  group_id text,
  kind text not null,
  body text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table scrapbook_pages (
  id text primary key,
  group_id text not null references groups(id),
  title text not null,
  trip_day int,
  page_date date,
  background text not null default 'cream',
  objects jsonb not null default '[]'::jsonb,
  version int not null default 1,
  updated_by text not null,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table journal_entries (
  id text primary key,
  group_id text not null references groups(id),
  sub text not null,
  body text not null,
  entry_date date not null,
  location text not null default '',
  photo_id text,
  caption text not null default '',
  created_at timestamptz not null default now()
);

create table itinerary_items (
  id text primary key,
  group_id text not null references groups(id),
  title text not null,
  day date,
  start_time text not null default '',
  location text not null default '',
  notes text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

create table map_pins (
  id text primary key,
  group_id text not null references groups(id),
  sub text not null,
  lat double precision not null,
  lng double precision not null,
  label text not null,
  kind text not null default 'place',
  created_at timestamptz not null default now()
);

create table location_shares (
  group_id text not null references groups(id),
  sub text not null,
  lat double precision not null,
  lng double precision not null,
  sharing boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key (group_id, sub)
);

create index messages_group_created on messages (group_id, created_at);
create index notifications_owner on notifications (stage, sub, created_at);
create index scrapbook_group on scrapbook_pages (group_id, created_at);

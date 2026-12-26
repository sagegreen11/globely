alter table groups add column trip_budget numeric not null default 0;
alter table groups add column map_style text not null default 'paper';
alter table groups add column map_privacy text not null default 'group';
alter table groups add column map_share_token text;

alter table expenses add column destination_id text;

alter table map_pins add column note text not null default '';
alter table map_pins add column photo_id text;
alter table map_pins add column color text not null default '#1e3a4c';
alter table map_pins add column icon text not null default 'pin';
alter table map_pins add column route_order int;

create table budget_limits (
  group_id text not null references groups(id),
  category text not null,
  amount numeric not null default 0,
  primary key (group_id, category)
);

create table packing_items (
  id text primary key,
  group_id text not null references groups(id),
  label text not null,
  packed boolean not null default false,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table trip_stamps (
  id text primary key,
  group_id text not null references groups(id),
  label text not null,
  destination_id text,
  stamped boolean not null default false,
  created_by text not null,
  created_at timestamptz not null default now()
);

create table gallery_photos (
  id text primary key,
  group_id text not null references groups(id),
  photo_id text not null,
  caption text not null default '',
  created_by text not null,
  created_at timestamptz not null default now()
);

create table trip_notes (
  id text primary key,
  group_id text not null references groups(id),
  title text not null,
  body text not null default '',
  expanded boolean not null default true,
  created_by text not null,
  updated_at timestamptz not null default now()
);

create unique index groups_share_token on groups (map_share_token);

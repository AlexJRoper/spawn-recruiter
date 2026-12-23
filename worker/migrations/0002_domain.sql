-- Spawn marketplace tables for D1 (SQLite).
-- Mirrors the TypeScript types in src/lib/types.ts.
-- Every row belongs to a signed-in "user" (Better Auth). Rules are enforced in
-- the Worker and by the queries below; use joins/WHERE user_id checks on reads.

-- Studios (one per studio account) ------------------------------------------------
create table if not exists studios (
  id text primary key,
  owner_id text not null unique references "user"(id) on delete cascade,
  name text not null,
  handle text not null unique,
  initials text not null default '',
  accent text not null default '#c8f169',
  plan text not null default 'free' check (plan in ('free', 'studio-pro', 'shortlist')),
  verified integer not null default 0,
  location text not null default '',
  created_at integer not null
);

-- Developer profiles (one per developer account) -----------------------------------
create table if not exists developers (
  id text primary key,
  owner_id text not null unique references "user"(id) on delete cascade,
  username text not null unique,
  name text not null,
  role text not null check (role in ('Scripter / Luau', 'Builder', 'UI/UX', '3D Modeler', 'Animator', 'VFX')),
  bio text not null default '',
  long_bio text not null default '',
  skills text not null default '[]',          -- JSON string array
  hourly_rate integer not null default 0,
  project_rate integer not null default 0,
  rating real not null default 0,
  completed_projects integer not null default 0,
  location text not null default '',
  timezone text not null default '',
  available integer not null default 1,
  verified integer not null default 0,
  roblox_id text,
  roblox_verified_at integer,
  accent text not null default '#c8f169',
  created_at integer not null
);

-- Portfolio and reviews --------------------------------------------------------------
create table if not exists portfolio_items (
  id text primary key,
  developer_id text not null references developers(id) on delete cascade,
  title text not null,
  description text not null default '',
  game text not null default '',
  game_url text,
  role text not null default '',
  visits integer not null default 0,
  stack text not null default '[]',            -- JSON string array
  cover_file_key text,                          -- R2 object key
  cover_tag text not null default '',
  position integer not null default 0
);

-- Jobs -------------------------------------------------------------------------------
create table if not exists jobs (
  id text primary key,
  studio_id text not null references studios(id) on delete cascade,
  title text not null,
  role text not null,
  description text not null,
  pay_unit text not null check (pay_unit in ('fixed', 'hourly', 'robux')),
  pay_amount integer not null,
  contract_type text not null check (contract_type in ('Commission', 'Full-Time', 'Part-Time')),
  skills text not null default '[]',           -- JSON string array
  requirements text not null default '[]',      -- JSON string array
  timeline text not null default '',
  status text not null default 'open' check (status in ('open', 'closed')),
  posted_at integer not null,
  closed_at integer
);
create index if not exists jobs_studio_idx on jobs(studio_id);
create index if not exists jobs_status_posted_idx on jobs(status, posted_at desc);

create table if not exists applications (
  id text primary key,
  job_id text not null references jobs(id) on delete cascade,
  developer_id text not null references developers(id) on delete cascade,
  note text not null default '',
  status text not null default 'submitted' check (status in ('submitted', 'reviewing', 'shortlisted', 'declined')),
  created_at integer not null,
  updated_at integer not null,
  unique (job_id, developer_id)
);
create index if not exists applications_dev_idx on applications(developer_id);

-- Shortlists --------------------------------------------------------------------------
create table if not exists shortlists (
  id text primary key,
  job_id text not null unique references jobs(id) on delete cascade,
  studio_id text not null references studios(id) on delete cascade,
  title text not null,
  status text not null default 'requested' check (status in ('requested', 'curating', 'delivered')),
  due_at integer,
  created_at integer not null,
  delivered_at integer
);

create table if not exists shortlist_entries (
  shortlist_id text not null references shortlists(id) on delete cascade,
  developer_id text not null references developers(id) on delete cascade,
  fit_score integer not null,
  fit_breakdown text not null default '{}',     -- JSON: inputs that made the score
  note text not null default '',
  position integer not null default 0,
  primary key (shortlist_id, developer_id)
);

create table if not exists invites (
  id text primary key,
  shortlist_id text references shortlists(id) on delete set null,
  job_id text not null references jobs(id) on delete cascade,
  developer_id text not null references developers(id) on delete cascade,
  studio_id text not null references studios(id) on delete cascade,
  note text not null default '',
  created_at integer not null
);

-- Direct messages, conversations and offers -----------------------------------------
-- Live chat rooms use the ChatRoom Durable Object; these tables hold DMs/offers.
create table if not exists conversations (
  id text primary key,
  kind text not null check (kind in ('room', 'dm')),
  title text not null default '',
  topic text not null default '',
  created_by text references "user"(id) on delete set null,
  created_at integer not null
);

create table if not exists conversation_members (
  conversation_id text not null references conversations(id) on delete cascade,
  user_id text not null references "user"(id) on delete cascade,
  last_read_at integer,
  joined_at integer not null,
  primary key (conversation_id, user_id)
);

create table if not exists messages (
  id text primary key,
  conversation_id text not null references conversations(id) on delete cascade,
  author_id text not null references "user"(id) on delete cascade,
  body text not null default '',
  kind text not null default 'text' check (kind in ('text', 'code', 'offer', 'system', 'attachment')),
  attachment_key text,
  attachment_name text,
  attachment_type text,
  created_at integer not null
);
create index if not exists messages_conversation_idx on messages(conversation_id, created_at);

create table if not exists offers (
  id text primary key,
  conversation_id text not null references conversations(id) on delete cascade,
  job_id text references jobs(id) on delete set null,
  sender_id text not null references "user"(id) on delete cascade,
  recipient_id text not null references "user"(id) on delete cascade,
  title text not null,
  amount text not null default '',
  contract_type text not null default 'Commission',
  timeline text not null default '',
  note text not null default '',
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at integer not null,
  responded_at integer,
  check (sender_id <> recipient_id)
);

-- Hires and reviews -------------------------------------------------------------------
create table if not exists hires (
  id text primary key,
  job_id text not null references jobs(id) on delete cascade,
  studio_id text not null references studios(id) on delete cascade,
  developer_id text not null references developers(id) on delete cascade,
  offer_id text references offers(id) on delete set null,
  started_at integer not null,
  completed_at integer
);

create table if not exists reviews (
  id text primary key,
  hire_id text not null unique references hires(id) on delete cascade,
  author_id text not null references "user"(id) on delete cascade,
  subject_user_id text not null references "user"(id) on delete cascade,
  rating integer not null check (rating between 1 and 5),
  quote text not null,
  created_at integer not null
);

-- Saved items, notifications, reports -------------------------------------------------
create table if not exists saved_items (
  user_id text not null references "user"(id) on delete cascade,
  kind text not null check (kind in ('developer', 'job')),
  target_id text not null,
  created_at integer not null,
  primary key (user_id, kind, target_id)
);

create table if not exists notifications (
  id text primary key,
  user_id text not null references "user"(id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  link text not null default '',
  read_at integer,
  created_at integer not null
);
create index if not exists notifications_user_idx on notifications(user_id, created_at desc);

create table if not exists reports (
  id text primary key,
  reporter_id text not null references "user"(id) on delete cascade,
  target_kind text not null check (target_kind in ('job', 'developer', 'message', 'studio')),
  target_id text not null,
  reason text not null,
  note text not null default '',
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at integer not null
);

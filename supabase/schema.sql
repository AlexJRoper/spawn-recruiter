-- Spawn accounts schema.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again.

-- 1. Public profile for each account. Email is NOT stored here, so it is never public.
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  account_type text not null check (account_type in ('studio', 'developer')),
  role text not null default 'member' check (role in ('member', 'curator', 'owner')),
  created_at timestamptz not null default now()
);

-- 2. Make a profile when a new account is created.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_name text;
  new_type text;
begin
  new_name := nullif(trim(new.raw_user_meta_data ->> 'display_name'), '');
  new_name := left(coalesce(new_name, split_part(coalesce(new.email, 'member'), '@', 1), 'Member'), 60);
  if new_name is null or char_length(trim(new_name)) = 0 then
    new_name := 'Member';
  end if;

  new_type := coalesce(nullif(new.raw_user_meta_data ->> 'account_type', ''), 'developer');
  if new_type not in ('studio', 'developer') then
    new_type := 'developer';
  end if;

  -- Require the 13+ confirmation from the sign-up form, even if the browser
  -- check is skipped and the sign-up request is sent directly.
  if lower(coalesce(new.raw_user_meta_data ->> 'age_confirmed', '')) <> 'true' then
    raise exception 'age_confirmation_required';
  end if;

  insert into public.profiles (id, display_name, account_type)
  values (new.id, new_name, new_type)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Backfill profiles for accounts that already exist.
insert into public.profiles (id, display_name, account_type)
select
  u.id,
  left(
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(u.email, 'member'), '@', 1),
      'Member'
    ),
    60
  ),
  case when u.raw_user_meta_data ->> 'account_type' = 'studio' then 'studio' else 'developer' end
from auth.users u
on conflict (id) do nothing;

-- 3. Owner check used by row-level rules. Security definer avoids recursive rules.
create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'owner'
  );
$$;

revoke all on function public.is_owner() from public;
grant execute on function public.is_owner() to authenticated;

-- 4. Curator requests. Any signed-in user can ask once; only an owner can review.
create table if not exists public.curator_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  note text not null default '' check (char_length(note) <= 500),
  status text not null default 'pending' check (status in ('pending', 'approved', 'denied')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null
);

create unique index if not exists curator_requests_one_pending
  on public.curator_requests (user_id)
  where (status = 'pending');

-- 5. Row-level security.
alter table public.profiles enable row level security;
alter table public.curator_requests enable row level security;

drop policy if exists "Signed-in users can view profiles" on public.profiles;
create policy "Signed-in users can view profiles"
  on public.profiles for select to authenticated
  using (true);

drop policy if exists "Owners can update profiles" on public.profiles;
create policy "Owners can update profiles"
  on public.profiles for update to authenticated
  using (public.is_owner())
  with check (public.is_owner());

drop policy if exists "Users can request curator" on public.curator_requests;
create policy "Users can request curator"
  on public.curator_requests for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending' and reviewed_at is null and reviewed_by is null);

drop policy if exists "Users can view own curator requests" on public.curator_requests;
create policy "Users can view own curator requests"
  on public.curator_requests for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "Owners can view all curator requests" on public.curator_requests;
create policy "Owners can view all curator requests"
  on public.curator_requests for select to authenticated
  using (public.is_owner());

drop policy if exists "Owners can review curator requests" on public.curator_requests;
create policy "Owners can review curator requests"
  on public.curator_requests for update to authenticated
  using (public.is_owner())
  with check (public.is_owner());

-- 6. Table privileges for signed-in users only (anon has no access).
revoke all on table public.profiles from anon;
revoke all on table public.curator_requests from anon;
grant select, update on table public.profiles to authenticated;
grant select, insert, update on table public.curator_requests to authenticated;

-- 7. Recovery codes for two-step verification. No browser access: only the
-- recovery-codes Edge Function (service role) reads or writes this table.
create table if not exists public.mfa_recovery_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  code_hash text not null,
  created_at timestamptz not null default now(),
  unique (user_id, code_hash)
);

alter table public.mfa_recovery_codes enable row level security;
revoke all on table public.mfa_recovery_codes from anon, authenticated;
grant all on table public.mfa_recovery_codes to service_role;

-- Failed recovery-code tries per user. After too many wrong codes, redeeming
-- is paused for a short time. No browser access.
create table if not exists public.recovery_code_attempts (
  user_id uuid primary key references auth.users (id) on delete cascade,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.recovery_code_attempts enable row level security;
revoke all on table public.recovery_code_attempts from anon, authenticated;
grant all on table public.recovery_code_attempts to service_role;

-- Count of unused recovery codes for the signed-in user. Codes are never returned.
create or replace function public.recovery_codes_remaining()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.mfa_recovery_codes where user_id = auth.uid();
$$;

revoke all on function public.recovery_codes_remaining() from public, anon;
grant execute on function public.recovery_codes_remaining() to authenticated;

-- 8. After you sign up, make one account the owner. Run this with your own email:
-- update public.profiles
-- set role = 'owner'
-- where id = (select id from auth.users where email = 'you@example.com');

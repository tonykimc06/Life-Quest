create table if not exists public.competitions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  invite_code text not null unique,
  status text not null default 'active' check (status in ('draft', 'active', 'finished', 'cancelled')),
  start_date date not null,
  end_date date not null,
  day_start_hour int not null check (day_start_hour between 0 and 23),
  max_members int not null default 12 check (max_members between 2 and 50),
  fair_mode_enabled boolean not null default true,
  show_quest_progress boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date <= end_date)
);

create table if not exists public.competition_members (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'member')),
  joined_at timestamptz not null default now(),
  left_at timestamptz,
  taunts_muted boolean not null default false,
  unique (competition_id, user_id)
);

create table if not exists public.competition_categories (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  category_key text not null,
  name text not null,
  icon text not null,
  description text,
  sort_order int not null default 0,
  green_label text not null,
  orange_label text not null,
  red_label text not null,
  unique (competition_id, category_key)
);

drop trigger if exists competitions_touch_updated_at on public.competitions;
create trigger competitions_touch_updated_at
before update on public.competitions
for each row execute function public.touch_updated_at();

create index if not exists competition_members_user_idx on public.competition_members(user_id);
create index if not exists competition_categories_competition_idx on public.competition_categories(competition_id);

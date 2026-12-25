create table if not exists public.user_app_data (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  app_data jsonb not null default '{"settings":{},"records":{},"quests":{}}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists user_app_data_touch_updated_at on public.user_app_data;
create trigger user_app_data_touch_updated_at
before update on public.user_app_data
for each row execute function public.touch_updated_at();

alter table public.user_app_data enable row level security;

drop policy if exists "user_app_data select own" on public.user_app_data;
create policy "user_app_data select own" on public.user_app_data
for select using (user_id = auth.uid());

drop policy if exists "user_app_data insert own" on public.user_app_data;
create policy "user_app_data insert own" on public.user_app_data
for insert with check (user_id = auth.uid());

drop policy if exists "user_app_data update own" on public.user_app_data;
create policy "user_app_data update own" on public.user_app_data
for update using (user_id = auth.uid())
with check (user_id = auth.uid());

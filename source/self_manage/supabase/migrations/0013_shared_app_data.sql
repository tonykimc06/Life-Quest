create table if not exists public.shared_app_data (
  key text primary key,
  app_data jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_shared_app_data_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shared_app_data_touch_updated_at on public.shared_app_data;
create trigger shared_app_data_touch_updated_at
before update on public.shared_app_data
for each row execute function public.touch_shared_app_data_updated_at();

alter table public.shared_app_data enable row level security;

drop policy if exists "shared app data select main" on public.shared_app_data;
create policy "shared app data select main" on public.shared_app_data
for select using (key = 'main');

drop policy if exists "shared app data insert main" on public.shared_app_data;
create policy "shared app data insert main" on public.shared_app_data
for insert with check (key = 'main');

drop policy if exists "shared app data update main" on public.shared_app_data;
create policy "shared app data update main" on public.shared_app_data
for update using (key = 'main') with check (key = 'main');

alter table public.profiles enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_members enable row level security;
alter table public.competition_categories enable row level security;
alter table public.competition_daily_records enable row level security;
alter table public.taunt_templates enable row level security;
alter table public.competition_taunts enable row level security;
alter table public.competition_events enable row level security;

drop policy if exists "profiles select related" on public.profiles;
create policy "profiles select related" on public.profiles
for select using (
  id = auth.uid()
  or exists (
    select 1
    from public.competition_members mine
    join public.competition_members theirs on theirs.competition_id = mine.competition_id
    where mine.user_id = auth.uid()
      and mine.left_at is null
      and theirs.user_id = profiles.id
      and theirs.left_at is null
  )
);

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
for update using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles
for insert with check (id = auth.uid());

drop policy if exists "competitions select members" on public.competitions;
create policy "competitions select members" on public.competitions
for select using (public.is_competition_member(id, auth.uid()));

drop policy if exists "competition_members select members" on public.competition_members;
create policy "competition_members select members" on public.competition_members
for select using (public.is_competition_member(competition_id, auth.uid()));

drop policy if exists "competition_categories select members" on public.competition_categories;
create policy "competition_categories select members" on public.competition_categories
for select using (public.is_competition_member(competition_id, auth.uid()));

drop policy if exists "competition_records select members" on public.competition_daily_records;
create policy "competition_records select members" on public.competition_daily_records
for select using (public.is_competition_member(competition_id, auth.uid()));

drop policy if exists "competition_records insert own" on public.competition_daily_records;
create policy "competition_records insert own" on public.competition_daily_records
for insert with check (user_id = auth.uid() and public.is_competition_member(competition_id, auth.uid()));

drop policy if exists "competition_records update own" on public.competition_daily_records;
create policy "competition_records update own" on public.competition_daily_records
for update using (user_id = auth.uid() and public.is_competition_member(competition_id, auth.uid()))
with check (user_id = auth.uid());

drop policy if exists "taunt_templates read enabled" on public.taunt_templates;
create policy "taunt_templates read enabled" on public.taunt_templates
for select using (enabled = true);

drop policy if exists "competition_taunts read participants" on public.competition_taunts;
create policy "competition_taunts read participants" on public.competition_taunts
for select using (
  public.is_competition_member(competition_id, auth.uid())
  and (sender_id = auth.uid() or receiver_id = auth.uid())
);

drop policy if exists "competition_taunts update receiver" on public.competition_taunts;
create policy "competition_taunts update receiver" on public.competition_taunts
for update using (receiver_id = auth.uid())
with check (receiver_id = auth.uid());

drop policy if exists "competition_events select members" on public.competition_events;
create policy "competition_events select members" on public.competition_events
for select using (public.is_competition_member(competition_id, auth.uid()));

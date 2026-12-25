create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  description text,
  type text not null check (type in ('friends', 'study', 'exercise', 'project', 'lifestyle', 'custom')),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  image_url text,
  invite_code text not null unique,
  max_members int not null check (max_members > 0),
  is_private boolean not null default true,
  requires_approval boolean not null default false,
  calendar_enabled boolean not null default true,
  workout_proof_enabled boolean not null default true,
  activity_feed_enabled boolean not null default true,
  poke_enabled boolean not null default true,
  join_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  joined_at timestamptz not null default now(),
  notifications_enabled boolean not null default true,
  poke_enabled boolean not null default true,
  last_viewed_at timestamptz,
  removed_at timestamptz,
  unique (room_id, user_id)
);

create unique index if not exists room_members_one_owner_idx
on public.room_members(room_id)
where role = 'owner' and removed_at is null;

create table if not exists public.room_privacy_settings (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  share_status boolean not null default true,
  share_today_message boolean not null default true,
  share_total_score boolean not null default true,
  share_evaluation_status boolean not null default true,
  share_evaluation_details boolean not null default false,
  share_quests boolean not null default true,
  quest_visibility text not null default 'title_only' check (quest_visibility in ('full', 'title_only', 'completion_only', 'private')),
  share_workout_status boolean not null default true,
  share_workout_photo boolean not null default false,
  share_calendar boolean not null default false,
  share_recent_records boolean not null default false,
  share_last_active_at boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (room_id, user_id)
);

create table if not exists public.room_activities (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  actor_user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('evaluation_updated', 'workout_completed', 'quest_completed', 'all_quests_completed', 'status_changed', 'calendar_shared', 'joined_quest', 'room_joined', 'room_created')),
  target_type text,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists public.room_reactions (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null,
  target_id text not null,
  reaction_type text not null,
  created_at timestamptz not null default now(),
  unique (room_id, user_id, target_type, target_id, reaction_type)
);

create table if not exists public.room_pokes (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  receiver_user_id uuid not null references public.profiles(id) on delete cascade,
  message_type text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.calendar_share_settings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  calendar_event_id text not null,
  visibility text not null default 'busy_only' check (visibility in ('full', 'title_time', 'busy_only', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, room_id, calendar_event_id)
);

create table if not exists public.shared_item_joins (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  source_user_id uuid not null references public.profiles(id) on delete cascade,
  joining_user_id uuid not null references public.profiles(id) on delete cascade,
  source_type text not null check (source_type in ('quest', 'calendar_event')),
  source_id text not null,
  created_item_id text,
  created_at timestamptz not null default now(),
  unique (room_id, source_type, source_id, joining_user_id)
);

create index if not exists room_members_room_user_idx on public.room_members(room_id, user_id);
create index if not exists room_activities_room_created_idx on public.room_activities(room_id, created_at desc);
create index if not exists room_reactions_target_idx on public.room_reactions(target_type, target_id);
create index if not exists room_pokes_receiver_created_idx on public.room_pokes(receiver_user_id, created_at desc);
create index if not exists calendar_share_settings_room_event_idx on public.calendar_share_settings(room_id, calendar_event_id);
create index if not exists shared_item_joins_source_joiner_idx on public.shared_item_joins(source_type, source_id, joining_user_id);

create or replace function public.is_room_member(p_room_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_id = p_room_id
      and user_id = p_user_id
      and removed_at is null
  );
$$;

create or replace function public.is_room_admin(p_room_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_id = p_room_id
      and user_id = p_user_id
      and role in ('owner', 'admin')
      and removed_at is null
  );
$$;

alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.room_privacy_settings enable row level security;
alter table public.room_activities enable row level security;
alter table public.room_reactions enable row level security;
alter table public.room_pokes enable row level security;
alter table public.calendar_share_settings enable row level security;
alter table public.shared_item_joins enable row level security;

drop policy if exists "rooms member select" on public.rooms;
create policy "rooms member select" on public.rooms
for select using (public.is_room_member(id, auth.uid()) and deleted_at is null);

drop policy if exists "rooms owner insert" on public.rooms;
create policy "rooms owner insert" on public.rooms
for insert with check (owner_id = auth.uid());

drop policy if exists "rooms admin update" on public.rooms;
create policy "rooms admin update" on public.rooms
for update using (public.is_room_admin(id, auth.uid())) with check (public.is_room_admin(id, auth.uid()));

drop policy if exists "room members member select" on public.room_members;
create policy "room members member select" on public.room_members
for select using (public.is_room_member(room_id, auth.uid()));

drop policy if exists "room members self insert" on public.room_members;
create policy "room members self insert" on public.room_members
for insert with check (user_id = auth.uid());

drop policy if exists "room members admin update" on public.room_members;
create policy "room members admin update" on public.room_members
for update using (public.is_room_admin(room_id, auth.uid()) or user_id = auth.uid())
with check (public.is_room_admin(room_id, auth.uid()) or user_id = auth.uid());

drop policy if exists "room privacy owner select" on public.room_privacy_settings;
create policy "room privacy owner select" on public.room_privacy_settings
for select using (user_id = auth.uid() or public.is_room_member(room_id, auth.uid()));

drop policy if exists "room privacy owner write" on public.room_privacy_settings;
create policy "room privacy owner write" on public.room_privacy_settings
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "room activities member select" on public.room_activities;
create policy "room activities member select" on public.room_activities
for select using (public.is_room_member(room_id, auth.uid()) and deleted_at is null);

drop policy if exists "room activities member insert" on public.room_activities;
create policy "room activities member insert" on public.room_activities
for insert with check (actor_user_id = auth.uid() and public.is_room_member(room_id, auth.uid()));

drop policy if exists "room reactions member select" on public.room_reactions;
create policy "room reactions member select" on public.room_reactions
for select using (public.is_room_member(room_id, auth.uid()));

drop policy if exists "room reactions self write" on public.room_reactions;
create policy "room reactions self write" on public.room_reactions
for all using (user_id = auth.uid() and public.is_room_member(room_id, auth.uid()))
with check (user_id = auth.uid() and public.is_room_member(room_id, auth.uid()));

drop policy if exists "room pokes participant select" on public.room_pokes;
create policy "room pokes participant select" on public.room_pokes
for select using ((sender_user_id = auth.uid() or receiver_user_id = auth.uid()) and public.is_room_member(room_id, auth.uid()));

drop policy if exists "room pokes sender insert" on public.room_pokes;
create policy "room pokes sender insert" on public.room_pokes
for insert with check (sender_user_id = auth.uid() and public.is_room_member(room_id, auth.uid()));

drop policy if exists "calendar share member select" on public.calendar_share_settings;
create policy "calendar share member select" on public.calendar_share_settings
for select using (public.is_room_member(room_id, auth.uid()) and visibility <> 'private');

drop policy if exists "calendar share owner write" on public.calendar_share_settings;
create policy "calendar share owner write" on public.calendar_share_settings
for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "shared joins member select" on public.shared_item_joins;
create policy "shared joins member select" on public.shared_item_joins
for select using (public.is_room_member(room_id, auth.uid()));

drop policy if exists "shared joins self insert" on public.shared_item_joins;
create policy "shared joins self insert" on public.shared_item_joins
for insert with check (joining_user_id = auth.uid() and public.is_room_member(room_id, auth.uid()));

create or replace function public.create_room(
  p_name text,
  p_description text,
  p_type text,
  p_max_members int,
  p_is_private boolean,
  p_calendar_enabled boolean,
  p_workout_proof_enabled boolean,
  p_activity_feed_enabled boolean
)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_room public.rooms;
  v_code text;
begin
  if v_user_id is null then raise exception '로그인이 필요합니다.'; end if;
  v_code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 4) || '-' || substr(md5(clock_timestamp()::text || random()::text), 1, 4));
  insert into public.rooms (
    name, description, type, owner_id, invite_code, max_members, is_private,
    calendar_enabled, workout_proof_enabled, activity_feed_enabled
  ) values (
    trim(p_name), p_description, p_type, v_user_id, v_code, greatest(2, p_max_members), p_is_private,
    p_calendar_enabled, p_workout_proof_enabled, p_activity_feed_enabled
  ) returning * into v_room;
  insert into public.room_members(room_id, user_id, role) values (v_room.id, v_user_id, 'owner');
  insert into public.room_privacy_settings(room_id, user_id) values (v_room.id, v_user_id);
  insert into public.room_activities(room_id, actor_user_id, type, target_type, target_id, metadata)
  values (v_room.id, v_user_id, 'room_created', 'room', v_room.id::text, jsonb_build_object('message', '방을 만들었습니다.'));
  return v_room;
end;
$$;

create or replace function public.join_room_by_invite_code(p_invite_code text)
returns public.rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_room public.rooms;
  v_count int;
begin
  if v_user_id is null then raise exception '로그인이 필요합니다.'; end if;
  select * into v_room from public.rooms where invite_code = upper(trim(p_invite_code)) and deleted_at is null;
  if not found then raise exception '존재하지 않는 방입니다.'; end if;
  if not v_room.join_enabled then raise exception '현재 참여할 수 없는 방입니다.'; end if;
  if exists (select 1 from public.room_members where room_id = v_room.id and user_id = v_user_id and removed_at is null) then
    raise exception '이미 참여한 방입니다.';
  end if;
  select count(*) into v_count from public.room_members where room_id = v_room.id and removed_at is null;
  if v_count >= v_room.max_members then raise exception '방 최대 인원을 초과했습니다.'; end if;
  insert into public.room_members(room_id, user_id, role) values (v_room.id, v_user_id, 'member')
  on conflict (room_id, user_id) do update set removed_at = null, joined_at = now(), role = 'member';
  insert into public.room_privacy_settings(room_id, user_id) values (v_room.id, v_user_id)
  on conflict (room_id, user_id) do nothing;
  insert into public.room_activities(room_id, actor_user_id, type, target_type, target_id, metadata)
  values (v_room.id, v_user_id, 'room_joined', 'member', v_user_id::text, jsonb_build_object('message', '방에 들어왔습니다.'));
  return v_room;
end;
$$;

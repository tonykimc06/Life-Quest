create or replace function public.make_invite_code()
returns text
language plpgsql
as $$
declare
  v_code text;
begin
  loop
    v_code := upper(substr(encode(gen_random_bytes(5), 'hex'), 1, 8));
    exit when not exists (select 1 from public.competitions where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

create or replace function public.create_competition_with_categories(
  p_name text,
  p_start_date date,
  p_end_date date,
  p_day_start_hour int,
  p_max_members int,
  p_fair_mode_enabled boolean,
  p_show_quest_progress boolean,
  p_categories jsonb
)
returns public.competitions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_competition public.competitions;
  v_category jsonb;
begin
  if v_user_id is null then
    raise exception '로그인이 필요합니다.';
  end if;

  insert into public.competitions (
    owner_id, name, invite_code, start_date, end_date, day_start_hour, max_members, fair_mode_enabled, show_quest_progress
  )
  values (
    v_user_id, p_name, public.make_invite_code(), p_start_date, p_end_date, p_day_start_hour, p_max_members, p_fair_mode_enabled, p_show_quest_progress
  )
  returning * into v_competition;

  insert into public.competition_members (competition_id, user_id, role)
  values (v_competition.id, v_user_id, 'owner');

  for v_category in select * from jsonb_array_elements(p_categories)
  loop
    insert into public.competition_categories (
      competition_id, category_key, name, icon, description, sort_order, green_label, orange_label, red_label
    )
    values (
      v_competition.id,
      v_category->>'categoryKey',
      v_category->>'name',
      v_category->>'icon',
      v_category->>'description',
      coalesce((v_category->>'sortOrder')::int, 0),
      v_category->>'greenLabel',
      v_category->>'orangeLabel',
      v_category->>'redLabel'
    );
  end loop;

  return v_competition;
end;
$$;

create or replace function public.preview_competition_by_invite_code(p_invite_code text)
returns table (
  id uuid,
  owner_id uuid,
  name text,
  invite_code text,
  status text,
  start_date date,
  end_date date,
  day_start_hour int,
  max_members int,
  fair_mode_enabled boolean,
  show_quest_progress boolean,
  created_at timestamptz,
  updated_at timestamptz,
  member_count bigint
)
language sql
stable
security definer
set search_path = public
as $$
  select c.*, count(m.id) as member_count
  from public.competitions c
  left join public.competition_members m on m.competition_id = c.id and m.left_at is null
  where c.invite_code = upper(regexp_replace(p_invite_code, '[^A-Za-z0-9]', '', 'g'))
    and c.status = 'active'
  group by c.id;
$$;

create or replace function public.join_competition_by_invite_code(p_invite_code text)
returns public.competitions
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_competition public.competitions;
  v_count int;
begin
  if v_user_id is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select * into v_competition
  from public.competitions
  where invite_code = upper(regexp_replace(p_invite_code, '[^A-Za-z0-9]', '', 'g'))
    and status = 'active';
  if not found then
    raise exception '초대코드에 해당하는 방이 없습니다.';
  end if;

  select count(*) into v_count
  from public.competition_members
  where competition_id = v_competition.id and left_at is null;
  if v_count >= v_competition.max_members then
    raise exception '정원이 가득 찼습니다.';
  end if;

  insert into public.competition_members (competition_id, user_id, role, left_at)
  values (v_competition.id, v_user_id, 'member', null)
  on conflict (competition_id, user_id)
  do update set left_at = null;

  return v_competition;
end;
$$;

create or replace view public.competition_member_summary
with (security_invoker = true)
as
select
  c.*,
  m.role,
  (
    select count(*)
    from public.competition_members cm
    where cm.competition_id = c.id and cm.left_at is null
  ) as member_count
from public.competitions c
join public.competition_members m on m.competition_id = c.id
where m.user_id = auth.uid()
  and m.left_at is null;

create or replace function public.get_competition_daily_status(p_competition_id uuid, p_life_date date)
returns table (
  user_id uuid,
  life_date date,
  total_score int,
  max_score int,
  green_count int,
  recorded_count int,
  completed boolean,
  can_view_detail boolean
)
language sql
stable
security definer
set search_path = public
as $$
  with category_count as (
    select count(*)::int as total from public.competition_categories where competition_id = p_competition_id
  ),
  daily as (
    select
      m.user_id,
      coalesce(sum(r.score), 0)::int as total_score,
      count(r.id)::int as recorded_count,
      count(*) filter (where r.score_key = 'green')::int as green_count
    from public.competition_members m
    left join public.competition_daily_records r
      on r.competition_id = m.competition_id
     and r.user_id = m.user_id
     and r.life_date = p_life_date
    where m.competition_id = p_competition_id
      and m.left_at is null
      and public.is_competition_member(p_competition_id, auth.uid())
    group by m.user_id
  )
  select
    daily.user_id,
    p_life_date,
    daily.total_score,
    category_count.total * 2,
    daily.green_count,
    daily.recorded_count,
    daily.recorded_count = category_count.total,
    daily.recorded_count = category_count.total
  from daily cross join category_count;
$$;

create or replace function public.get_competition_leaderboard(p_competition_id uuid)
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
  rank bigint,
  total_xp bigint,
  total_score bigint,
  max_score bigint,
  green_count bigint,
  completed_days bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with category_count as (
    select count(*)::numeric as total from public.competition_categories where competition_id = p_competition_id
  ),
  daily as (
    select
      r.user_id,
      r.life_date,
      sum(r.score)::numeric as score_sum,
      count(*) filter (where r.score_key = 'green') as green_count,
      count(r.id)::numeric as recorded_count
    from public.competition_daily_records r
    where r.competition_id = p_competition_id
      and public.is_competition_member(p_competition_id, auth.uid())
    group by r.user_id, r.life_date
  ),
  totals as (
    select
      m.user_id,
      coalesce(sum(round((daily.score_sum / nullif(category_count.total * 2, 0)) * 100)), 0)::bigint as total_xp,
      coalesce(sum(daily.score_sum), 0)::bigint as total_score,
      coalesce(count(daily.life_date) filter (where daily.recorded_count = category_count.total), 0)::bigint as completed_days,
      coalesce(sum(daily.green_count), 0)::bigint as green_count,
      coalesce(category_count.total * 2 * greatest((c.end_date - c.start_date + 1), 1), 0)::bigint as max_score
    from public.competition_members m
    join public.competitions c on c.id = m.competition_id
    cross join category_count
    left join daily on daily.user_id = m.user_id
    where m.competition_id = p_competition_id
      and m.left_at is null
      and public.is_competition_member(p_competition_id, auth.uid())
    group by m.user_id, category_count.total, c.start_date, c.end_date
  )
  select
    totals.user_id,
    profiles.display_name,
    profiles.avatar_url,
    rank() over (order by totals.total_xp desc, totals.completed_days desc, totals.user_id asc),
    totals.total_xp,
    totals.total_score,
    totals.max_score,
    totals.green_count,
    totals.completed_days
  from totals
  join public.profiles profiles on profiles.id = totals.user_id
  order by rank asc;
$$;

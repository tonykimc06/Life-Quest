create table if not exists public.competition_daily_records (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  life_date date not null,
  category_id uuid not null references public.competition_categories(id) on delete cascade,
  score_key text not null check (score_key in ('green', 'orange', 'red')),
  score int not null check (score in (0, 1, 2)),
  recorded_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  locked_at timestamptz,
  unique (competition_id, user_id, life_date, category_id)
);

create index if not exists competition_records_competition_date_idx
on public.competition_daily_records(competition_id, life_date);

drop trigger if exists competition_records_touch_updated_at on public.competition_daily_records;
create trigger competition_records_touch_updated_at
before update on public.competition_daily_records
for each row execute function public.touch_updated_at();

create or replace function public.score_from_key(p_score_key text)
returns int
language sql
immutable
as $$
  select case p_score_key when 'green' then 2 when 'orange' then 1 else 0 end;
$$;

create or replace function public.is_competition_member(p_competition_id uuid, p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.competition_members
    where competition_id = p_competition_id
      and user_id = p_user_id
      and left_at is null
  );
$$;

create or replace function public.upsert_competition_record(
  p_competition_id uuid,
  p_life_date date,
  p_category_key text,
  p_score_key text
)
returns public.competition_daily_records
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_competition public.competitions;
  v_category public.competition_categories;
  v_lock_at timestamptz;
  v_record public.competition_daily_records;
begin
  if v_user_id is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select * into v_competition
  from public.competitions
  where id = p_competition_id
    and status = 'active';

  if not found or not public.is_competition_member(p_competition_id, v_user_id) then
    raise exception '참여 중인 경쟁방이 아닙니다.';
  end if;

  if p_life_date < v_competition.start_date or p_life_date > v_competition.end_date then
    raise exception '경쟁 기간 밖의 기록입니다.';
  end if;

  v_lock_at := (p_life_date + 1)::timestamp + make_interval(hours => v_competition.day_start_hour);
  if v_competition.fair_mode_enabled and now() >= v_lock_at then
    raise exception '마감된 날짜는 수정할 수 없습니다.';
  end if;

  select * into v_category
  from public.competition_categories
  where competition_id = p_competition_id
    and category_key = p_category_key;

  if not found then
    raise exception '경쟁방에 없는 평가항목입니다.';
  end if;

  insert into public.competition_daily_records (
    competition_id, user_id, life_date, category_id, score_key, score, locked_at
  )
  values (
    p_competition_id, v_user_id, p_life_date, v_category.id, p_score_key, public.score_from_key(p_score_key), v_lock_at
  )
  on conflict (competition_id, user_id, life_date, category_id)
  do update set
    score_key = excluded.score_key,
    score = excluded.score,
    locked_at = excluded.locked_at,
    updated_at = now()
  returning * into v_record;

  return v_record;
end;
$$;

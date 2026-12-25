create or replace function public.ensure_current_profile()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_meta jsonb;
begin
  if v_user_id is null then
    raise exception '로그인이 필요합니다.';
  end if;

  select email, raw_user_meta_data
  into v_email, v_meta
  from auth.users
  where id = v_user_id;

  insert into public.profiles (id, email, display_name, avatar_url)
  values (
    v_user_id,
    v_email,
    coalesce(v_meta->>'full_name', v_meta->>'name', split_part(v_email, '@', 1), '플레이어'),
    v_meta->>'avatar_url'
  )
  on conflict (id) do nothing;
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
  perform public.ensure_current_profile();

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
  perform public.ensure_current_profile();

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

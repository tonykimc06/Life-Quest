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

  if exists (
    select 1
    from public.competition_members
    where competition_id = v_competition.id
      and user_id = v_user_id
      and left_at is null
  ) then
    return v_competition;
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

create table if not exists public.taunt_templates (
  id uuid primary key default gen_random_uuid(),
  category text not null default 'default',
  emoji text not null default '',
  message text not null check (char_length(message) <= 120),
  enabled boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.competition_taunts (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  template_id uuid not null references public.taunt_templates(id),
  message_snapshot text not null,
  life_date date not null,
  reply_to_taunt_id uuid references public.competition_taunts(id) on delete set null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.competition_events (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists competition_taunts_receiver_idx on public.competition_taunts(receiver_id, created_at desc);
create index if not exists competition_events_competition_idx on public.competition_events(competition_id, created_at desc);

create or replace function public.send_competition_taunt(
  p_competition_id uuid,
  p_receiver_id uuid,
  p_template_id uuid,
  p_life_date date,
  p_reply_to_taunt_id uuid default null
)
returns public.competition_taunts
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_id uuid := auth.uid();
  v_template public.taunt_templates;
  v_sender public.profiles;
  v_receiver public.profiles;
  v_count int;
  v_taunt public.competition_taunts;
begin
  if v_sender_id is null then
    raise exception '로그인이 필요합니다.';
  end if;

  if v_sender_id = p_receiver_id then
    raise exception '나에게는 도발을 보낼 수 없습니다.';
  end if;

  if not public.is_competition_member(p_competition_id, v_sender_id) or not public.is_competition_member(p_competition_id, p_receiver_id) then
    raise exception '같은 경쟁방 참가자에게만 보낼 수 있습니다.';
  end if;

  select * into v_sender from public.profiles where id = v_sender_id;
  select * into v_receiver from public.profiles where id = p_receiver_id;
  if coalesce(v_sender.taunts_enabled, true) = false or coalesce(v_receiver.taunts_enabled, true) = false then
    raise exception '도발 수신이 꺼져 있습니다.';
  end if;

  select * into v_template
  from public.taunt_templates
  where id = p_template_id
    and enabled = true;
  if not found then
    raise exception '사용할 수 없는 도발입니다.';
  end if;

  select count(*) into v_count
  from public.competition_taunts
  where competition_id = p_competition_id
    and sender_id = v_sender_id
    and life_date = p_life_date;
  if v_count >= 3 then
    raise exception '하루 도발은 3회까지만 보낼 수 있습니다.';
  end if;

  insert into public.competition_taunts (
    competition_id, sender_id, receiver_id, template_id, message_snapshot, life_date, reply_to_taunt_id
  )
  values (
    p_competition_id,
    v_sender_id,
    p_receiver_id,
    p_template_id,
    replace(replace(v_template.message, '{sender}', v_sender.display_name), '{target}', v_receiver.display_name),
    p_life_date,
    p_reply_to_taunt_id
  )
  returning * into v_taunt;

  return v_taunt;
end;
$$;

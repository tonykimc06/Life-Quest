create extension if not exists pgcrypto with schema extensions;

create or replace function public.make_invite_code()
returns text
language plpgsql
set search_path = public, extensions
as $$
declare
  v_code text;
begin
  loop
    v_code := upper(substr(encode(extensions.gen_random_bytes(5), 'hex'), 1, 8));
    exit when not exists (select 1 from public.competitions where invite_code = v_code);
  end loop;
  return v_code;
end;
$$;

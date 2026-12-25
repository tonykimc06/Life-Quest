drop table if exists public.shared_item_joins cascade;
drop table if exists public.calendar_share_settings cascade;
drop table if exists public.room_pokes cascade;
drop table if exists public.room_reactions cascade;
drop table if exists public.room_activities cascade;
drop table if exists public.room_privacy_settings cascade;
drop table if exists public.room_members cascade;
drop table if exists public.rooms cascade;

drop function if exists public.join_room_by_invite_code(text);
drop function if exists public.create_room(text, text, text, int, boolean, boolean, boolean, boolean);
drop function if exists public.is_room_admin(uuid, uuid);
drop function if exists public.is_room_member(uuid, uuid);

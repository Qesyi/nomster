-- Room lifetime, replacing the flat "3 days after creation" rule from 0002:
--   1. Leaving marks you as left (leave_room). Opening the room again (join_room) clears it.
--   2. A room whose members have ALL left is deleted 24 hours after the last person left.
--   3. Safety net for people who just close the tab: a room with no activity for 3 days is deleted.
-- Rooms cascade-delete their restaurants, members and votes.

alter table public.room_members
  add column if not exists left_at   timestamptz,
  add column if not exists active_at timestamptz not null default now();

-- Re-defined so that (re)joining clears left_at and counts as activity.
create or replace function public.join_room(p_code text, p_nickname text)
returns public.rooms
language plpgsql security definer set search_path = public
as $$
declare
  r public.rooms;
  nick text := left(btrim(p_nickname), 20);
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  if nick is null or nick = '' then raise exception 'nickname required' using errcode = '22023'; end if;

  select * into r from public.rooms where code = upper(p_code);
  if not found then raise exception 'room not found' using errcode = 'P0002'; end if;

  insert into public.room_members (room_code, user_id, nickname)
  values (r.code, auth.uid(), nick)
  on conflict (room_code, user_id)
    do update set nickname = excluded.nickname, left_at = null, active_at = now();

  return r;
end;
$$;

create or replace function public.leave_room(p_code text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if auth.uid() is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  update public.room_members
     set left_at = now()
   where room_code = upper(p_code) and user_id = auth.uid() and left_at is null;
end;
$$;

revoke all on function public.leave_room(text) from public, anon;
grant execute on function public.leave_room(text) to authenticated;

create or replace function public.cleanup_old_data()
returns void
language sql security definer set search_path = public
as $$
  -- everyone has left, and the last one left more than 24 hours ago
  delete from public.rooms r
  where exists (select 1 from public.room_members m where m.room_code = r.code)
    and not exists (select 1 from public.room_members m where m.room_code = r.code and m.left_at is null)
    and (select max(m.left_at) from public.room_members m where m.room_code = r.code) < now() - interval '24 hours';

  -- nobody pressed Leave, but nobody has done anything for 3 days
  delete from public.rooms r
  where greatest(
          r.created_at,
          coalesce((select max(m.active_at) from public.room_members m where m.room_code = r.code), r.created_at),
          coalesce((select max(v.created_at) from public.votes v where v.room_code = r.code), r.created_at)
        ) < now() - interval '3 days';

  delete from public.api_events where created_at < now() - interval '2 days';
$$;
revoke all on function public.cleanup_old_data() from public, anon, authenticated;

-- Hourly, so the 24-hour grace period is actually ~24 hours rather than "next nightly run".
-- (Re-scheduling under the same name replaces the nightly job from 0002.)
select cron.schedule('nomster-cleanup', '17 * * * *', $$ select public.cleanup_old_data(); $$);

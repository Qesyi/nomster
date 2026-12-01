-- Nomster v2 schema.
-- Run in order: 0001 (this), 0002 (cleanup job), 0003 (leave room + room lifetime), 0004 (OpenStreetMap cuisine column). Or `supabase db push`.
-- Requires: Authentication > Providers > Anonymous Sign-Ins = ON.

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table public.rooms (
  code        text primary key check (code ~ '^[A-Z0-9]{6}$'),
  lat         double precision not null check (lat between -90 and 90),
  lng         double precision not null check (lng between -180 and 180),
  radius_m    integer not null default 3000 check (radius_m between 500 and 50000),
  filters     jsonb not null default '{}'::jsonb,
  created_by  uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table public.room_members (
  room_code  text not null references public.rooms(code) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  nickname   text not null check (char_length(nickname) between 1 and 20),
  joined_at  timestamptz not null default now(),
  primary key (room_code, user_id)
);

create table public.restaurants (
  id          uuid primary key default gen_random_uuid(),
  room_code   text not null references public.rooms(code) on delete cascade,
  place_id    text not null,
  name        text not null,
  rating      numeric,
  price_level text,
  address     text,
  maps_uri    text,
  photo_name  text,
  created_at  timestamptz not null default now(),
  unique (room_code, place_id),
  unique (id, room_code)
);

create table public.votes (
  room_code     text not null,
  restaurant_id uuid not null,
  user_id       uuid not null references auth.users(id) on delete cascade,
  vote          boolean not null,
  created_at    timestamptz not null default now(),
  primary key (restaurant_id, user_id),
  -- a vote can only reference a restaurant that belongs to the same room
  foreign key (restaurant_id, room_code)
    references public.restaurants (id, room_code) on delete cascade
);

-- Per-user event log used for server-side rate limiting (service role only).
create table public.api_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null,
  kind       text not null,
  created_at timestamptz not null default now()
);
create index api_events_lookup on public.api_events (user_id, kind, created_at desc);

create index restaurants_room on public.restaurants (room_code);
create index votes_room on public.votes (room_code);
create index rooms_created_at on public.rooms (created_at);

-- ---------- helpers ----------
create or replace function public.is_room_member(p_code text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.room_members
    where room_code = p_code and user_id = auth.uid()
  );
$$;

-- Joining is an RPC (not a table insert) so people can only join rooms whose code they know,
-- and cannot enumerate rooms.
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
  on conflict (room_code, user_id) do update set nickname = excluded.nickname;

  return r;
end;
$$;

-- A restaurant is a match when 2+ distinct members voted yes. Runs as the caller, so RLS applies.
create or replace function public.room_matches(p_code text)
returns setof public.restaurants
language sql stable security invoker set search_path = public
as $$
  select r.*
  from public.restaurants r
  join public.votes v on v.restaurant_id = r.id and v.vote
  where r.room_code = p_code
  group by r.id
  having count(distinct v.user_id) >= 2
  order by min(v.created_at);
$$;

revoke all on function public.join_room(text, text) from public, anon;
grant execute on function public.join_room(text, text) to authenticated;
grant execute on function public.room_matches(text) to authenticated;
grant execute on function public.is_room_member(text) to authenticated;

-- ---------- row level security ----------
alter table public.rooms         enable row level security;
alter table public.room_members  enable row level security;
alter table public.restaurants   enable row level security;
alter table public.votes         enable row level security;
alter table public.api_events    enable row level security; -- no policies: service role only

create policy rooms_select on public.rooms
  for select to authenticated using (public.is_room_member(code));

create policy members_select on public.room_members
  for select to authenticated using (public.is_room_member(room_code));

create policy restaurants_select on public.restaurants
  for select to authenticated using (public.is_room_member(room_code));

create policy votes_select on public.votes
  for select to authenticated using (public.is_room_member(room_code));

create policy votes_insert on public.votes
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_room_member(room_code));

create policy votes_update on public.votes
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.is_room_member(room_code));

create policy votes_delete on public.votes
  for delete to authenticated using (user_id = auth.uid());

-- ---------- realtime ----------
-- FULL so DELETE events (undo) carry room_code and pass the realtime room filter
alter table public.votes replica identity full;
alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.restaurants;

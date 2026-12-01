-- Scheduled cleanup so the free-tier database does not fill up with dead rooms.
-- Rooms cascade-delete their restaurants, members and votes.

create or replace function public.cleanup_old_data()
returns void
language sql security definer set search_path = public
as $$
  delete from public.rooms      where created_at < now() - interval '3 days';
  delete from public.api_events where created_at < now() - interval '2 days';
$$;
revoke all on function public.cleanup_old_data() from public, anon, authenticated;

-- pg_cron ships with Supabase. If this errors, enable it under Database > Extensions and re-run.
create extension if not exists pg_cron;
select cron.schedule('nomster-cleanup', '17 3 * * *', $$ select public.cleanup_old_data(); $$);

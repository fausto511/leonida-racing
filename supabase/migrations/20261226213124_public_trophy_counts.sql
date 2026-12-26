-- Public trophy page /trophies/ (Fausto 26.12.2026): how many drivers hold each trophy.
-- Aggregates only (no driver ids), read by the site build with the anon key.
create or replace function public.public_trophy_counts()
returns table (trophy_key text, holders bigint)
language sql
stable
security definer
set search_path = public
as $$
  select dt.trophy_key, count(*)::bigint
  from public.driver_trophies dt
  group by dt.trophy_key;
$$;

revoke all on function public.public_trophy_counts() from public;
grant execute on function public.public_trophy_counts() to anon, authenticated;

-- Site search log (Fausto 01.12.2026): anonymous. Only the search term (lower case, max 60 characters)
-- and counts are kept: no account, no IP, no time per search. Written by the website through
-- log_search() (once per term and browser tab, on the /search/ page). Weekly: the terms that found
-- nothing go to #mod-alerts as one line, terms not searched for 180 days are deleted.
create table public.search_terms (
  term text primary key check (char_length(term) between 2 and 60),
  searches int not null default 0,
  no_result int not null default 0,
  last_hits int not null default 0,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
alter table public.search_terms enable row level security;
revoke all on public.search_terms from public, anon, authenticated;

create or replace function public.log_search(p_q text, p_hits int) returns void
language plpgsql security definer set search_path = public as $$
declare t text; h int := greatest(coalesce(p_hits, 0), 0);
begin
  t := lower(regexp_replace(trim(coalesce(p_q, '')), '\s+', ' ', 'g'));
  t := left(trim(regexp_replace(t, '[^[:alnum:] ''’&.\-]', '', 'g')), 60);
  if char_length(t) < 2 then return; end if;
  -- cap against junk: no new terms once 20,000 are stored
  if not exists (select 1 from public.search_terms where term = t)
     and (select count(*) from public.search_terms) >= 20000 then return; end if;
  insert into public.search_terms as s (term, searches, no_result, last_hits)
  values (t, 1, case when h = 0 then 1 else 0 end, h)
  on conflict (term) do update set searches = s.searches + 1,
    no_result = s.no_result + case when h = 0 then 1 else 0 end, last_hits = h, last_at = now();
end $$;
revoke all on function public.log_search(text, int) from public;
grant execute on function public.log_search(text, int) to anon, authenticated;

create or replace function public.search_terms_weekly() returns void
language plpgsql security definer set search_path = public as $$
declare d text;
begin
  delete from public.search_terms where last_at < now() - interval '180 days';
  select string_agg(term || ' ' || no_result, ' · ' order by no_result desc, term) into d
  from (select term, no_result from public.search_terms
        where last_at > now() - interval '7 days' and no_result > 0 and last_hits = 0
        order by no_result desc, term limit 8) x;
  if d is not null then
    insert into public.discord_mod_alerts (kind, actor, detail, link)
    values ('Search: no results', null, d, 'moderator/');
  end if;
end $$;
revoke all on function public.search_terms_weekly() from public, anon, authenticated;

select cron.schedule('search-terms-weekly', '13 7 * * 1', 'select public.search_terms_weekly();');

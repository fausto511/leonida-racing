-- Fausto 04.12.2026: drivers remove bumpers/doors to make cars faster. Moderators mark it per lap
-- (like track_limits): 'intact' = all parts on, 'removed' = parts removed, null = not checked. Not asked at submission.
-- Also exposed as the last column of public_leaderboard_laps (view recreated with body_parts appended).
alter table public.runs add column if not exists body_parts text;
alter table public.runs drop constraint if exists runs_body_parts_check;
alter table public.runs add constraint runs_body_parts_check check (body_parts is null or body_parts in ('intact','removed'));
comment on column public.runs.body_parts is 'Moderator check from the video: intact | removed (bumpers, doors etc. taken off) | null = not checked';
-- view public_leaderboard_laps: see Supabase (create or replace, same columns as before + r.body_parts at the end)

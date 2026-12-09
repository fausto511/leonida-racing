-- Fausto 09.12.2026: track every patch, but the leaderboard "current patch" filter only moves on patches that change vehicles.
alter table public.game_patches add column if not exists vehicle_changes boolean not null default false;
comment on column public.game_patches.vehicle_changes is 'Patch notes change vehicles (handling, weight, damage). Only these patches reset the leaderboard patch filter (Fausto 09.12.2026).';
update public.game_patches set vehicle_changes = true where version = '01.003.000';
do $$
declare d text;
begin
  d := pg_get_functiondef('public.page_leaderboard_live'::regproc);
  if (length(d) - length(replace(d, 'FROM game_patches g)', ''))) / length('FROM game_patches g)') <> 1 then
    raise exception 'page_leaderboard_live: expected exactly one game_patches source';
  end if;
  execute replace(d, 'FROM game_patches g)', 'FROM game_patches g WHERE g.vehicle_changes)');
end $$;

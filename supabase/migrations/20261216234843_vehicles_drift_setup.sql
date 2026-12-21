alter table public.vehicles
  add column if not exists drift_setup boolean,
  add column if not exists drift_setup_basis text check (drift_setup_basis in ('in_game','two_sources'));
comment on column public.vehicles.drift_setup is 'Drift Setup wheel kit (Vice Auto Customs): true = available, false = checked in game and not available, null = unknown';
comment on column public.vehicles.drift_setup_basis is 'in_game = Leonida Racing in-game check; two_sources = at least 2 independent sources (see vehicle_knowledge drift-setup-*)';
update public.vehicles set drift_setup = true, drift_setup_basis = 'two_sources'
 where vehicle_id in ('bravado-gauntlet-hellfire','declasse-walton-l35-stock','emperor-vectre','fathom-fr36','invetero-coquette','karin-feroci','karin-futo','pfister-growler','ubermacht-cypher','ubermacht-sentinel-classic','vapid-dominator-gt');
update public.vehicles set drift_setup = true, drift_setup_basis = 'in_game'
 where vehicle_id in ('emperor-sultan','annis-elegy-retro-custom');
update public.vehicles set drift_setup = false, drift_setup_basis = 'in_game'
 where vehicle_id = 'maibatsu-penumbra-ff';
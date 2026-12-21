create table public.map_markers (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('standout','modshop','race','garage','meet','spray','gas','wash','ev','dealer','rental','request','stunt')),
  name text not null,
  vehicle_id text references public.vehicles(vehicle_id) on delete set null,
  garage_id text references public.garages(garage_id) on delete set null,
  x double precision not null,
  y double precision not null,
  is_primary boolean not null default true,
  status text not null default 'unconfirmed' check (status in ('unconfirmed','verified','rejected')),
  verified_at timestamptz,
  hidden boolean not null default false,
  source text not null check (source in ('open-gta6-map','gtadb','leonida-racing')),
  source_ref text,
  source_date date,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint map_markers_source_ref_unique unique (source, source_ref)
);
comment on table public.map_markers is 'Map markers for the Leonida map. x/y = game coordinates in metres (GTADB system). Open GTA 6 Map positions converted: x = 31.9727*mx + 0.00524*my - 16378.5, y = -0.001226*mx - 31.9909*my + 16379.3. Data from open-gta6-map and gtadb is CC BY 4.0: keep source/source_ref for attribution.';
create index map_markers_category_idx on public.map_markers (category);
create index map_markers_vehicle_idx on public.map_markers (vehicle_id) where vehicle_id is not null;
create function public.map_markers_touch() returns trigger language plpgsql set search_path = '' as $$ begin new.updated_at := now(); return new; end $$;
create trigger map_markers_updated_at before update on public.map_markers for each row execute function public.map_markers_touch();
alter table public.map_markers enable row level security;
create policy map_markers_public_read on public.map_markers for select to anon, authenticated using (hidden = false and status <> 'rejected');
create policy map_markers_moderator_read on public.map_markers for select to authenticated using (public.is_moderator());
create policy map_markers_moderator_insert on public.map_markers for insert to authenticated with check (public.is_moderator());
create policy map_markers_moderator_update on public.map_markers for update to authenticated using (public.is_moderator()) with check (public.is_moderator());
create policy map_markers_moderator_delete on public.map_markers for delete to authenticated using (public.is_moderator());
-- Standout "Where to find" (Fausto 03.12.2026): what you need to get the car, and a map image.
alter table public.vehicles add column if not exists location_needs text[];
alter table public.vehicles add column if not exists has_location_map boolean not null default false;
comment on column public.vehicles.location_needs is 'Standouts: items you need to get the car (e.g. Cut-Off Tool). Key Cloner comes from key_cloner_required.';
comment on column public.vehicles.has_location_map is 'Standouts: map image exists at site/public/images/locations/<vehicle_id>.webp';

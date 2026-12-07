alter table public.vehicles add column if not exists style text;
alter table public.vehicles add column if not exists location_area text;
comment on column public.vehicles.style is 'Style as shown in the in-game vehicle menu (e.g. Pickup, Convertible, Luxury, None). Not the same as game_type (Type in the vehicle panel). Fausto 02.12.2026, not shown on the site yet.';
comment on column public.vehicles.location_area is 'Standouts: where the game''s vehicle menu says the car is found, in our own words (area, not the exact spot). location_text = spot checked by us. DEC-0271.';
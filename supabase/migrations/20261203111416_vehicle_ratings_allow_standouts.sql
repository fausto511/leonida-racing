-- Standouts get a driver rating like regular cars (Fausto 03.12.2026). Standouts have no release_id but a base_vehicle_id.
drop policy if exists vehicle_ratings_insert_own on public.vehicle_ratings;
create policy vehicle_ratings_insert_own on public.vehicle_ratings for insert
with check (
  driver_id = current_driver_id() and ratings_open() and exists (
    select 1 from public.vehicles v
    where v.vehicle_id = vehicle_ratings.vehicle_id
      and (v.release_id is not null or v.base_vehicle_id is not null)
  )
);

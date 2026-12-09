-- Applied live on 09.12.2026 (02:28 UTC) without a file; restored from the live migration history
-- (supabase_migrations.schema_migrations) on 09.12.2026 so the migration check matches again.
alter table public.vehicle_values drop constraint vehicle_values_metric_check;
alter table public.vehicle_values add constraint vehicle_values_metric_check check (metric = any (array['price_gtad','sell_price_gtad','register_cost_gtad','top_speed_mph','gellhorn_reference_lap_ms','stat_speed','stat_acceleration','stat_handling_asphalt','stat_handling_offroad','stat_strength','rating_road','rating_offroad','boost_speed','boost_acceleration','quarter_mile_s']));
comment on constraint vehicle_values_metric_check on public.vehicle_values is 'quarter_mile_s (Fausto 09.12.2026): one clean stock run on the Gellhorn Dragway, 0.25 mi, no nitrous, seconds.';

alter table public.map_markers drop constraint map_markers_category_check,
  add constraint map_markers_category_check check (category = any (array['standout','modshop','race','garage','meet','spray','gas','wash','ev','dealer','rental','request','stunt','wyman','parking','home']));
insert into public.map_markers (category, name, x, y, is_primary, status, source, source_ref, source_date, note) values
 ('home', 'Jason''s House', -2358.1, -5531.8, true, 'unconfirmed', 'open-gta6-map', 'safehouse-001', '2026-12-18', 'Story home, Chapter 1 (burns down in Home Sweet Home). Key Lento.'),
 ('home', 'Starlet Motel', -5355.4, 3461.0, true, 'unconfirmed', 'open-gta6-map', 'safehouse-003', '2026-12-18', 'Story home, Chapter 2. Port Gellhorn.'),
 ('home', 'Bayside Apartments, 201', -479.2, 1218.2, true, 'unconfirmed', 'open-gta6-map', 'safehouse-002', '2026-12-18', 'Story home, Chapters 3-4 (Boobie''s apartment). Vice City.'),
 ('home', 'Y Hotel, Room 701', 1992.2, 1582.8, true, 'unconfirmed', 'open-gta6-map', 'safehouse-005', '2026-12-18', 'Story home, Chapter 4. Vice Beach.'),
 ('home', 'Pegassi Residences', -24.6, -932.4, true, 'unconfirmed', 'open-gta6-map', 'safehouse-006', '2026-12-18', 'Story home, Chapter 5.');
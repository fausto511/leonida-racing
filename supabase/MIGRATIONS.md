# Datenbank-Migrationen — Regeln und Sonderfälle

Stand: 2026-11-07 (Abgleich Claude), vorher 2026-10-17 (RS-0075, DEC-0133). Live-Projekt: `leonida-racing` (Supabase).

## Regel (gilt für Claude, Codex und jede Änderung)

1. Strukturänderungen an der Datenbank nur als Migration anwenden (Supabase
   `apply_migration`), nie im SQL-Editor. Notfall-Ausnahme: sofort danach
   eine Datei nachziehen und Fausto Bescheid geben.
2. Direkt danach die Version lesen, die die Datenbank vergeben hat
   (`select version, name from supabase_migrations.schema_migrations order by version desc limit 1`).
3. Im selben Arbeitsschritt die Datei `supabase/migrations/<version>_<name>.sql`
   auf `public-mirror` anlegen, mit genau dem angewendeten SQL, und committen.
   Keine selbst gewählten Zeitstempel, keine Ablage in `Claude outputs/`.
4. Wöchentliche Kontrolle (geplante Aufgabe „Migrations-Abgleich“) vergleicht
   Live-Liste und Repo und meldet nur Abweichungen.

## Automatische Kontrolle (seit 07.12.2026)

GitHub-Workflow `.github/workflows/check-migrations.yml` (Skript `scripts/check-migrations.mjs`) vergleicht die Live-Historie mit diesem Ordner: bei jedem Push auf `main`, der `supabase/` berührt, täglich um 05:23 UTC und von Hand. Er liest nur (Supabase-API, eigener Schlüssel `SUPABASE_MIGRATIONS_TOKEN` mit nur `database_migrations_read`) und ändert nichts. Bei einer Abweichung wird der Lauf rot und GitHub schickt eine E-Mail; die Liste der Abweichungen steht in der Zusammenfassung des Laufs. Dateien, die hier unter „Sonderfälle“ stehen, gelten als in Ordnung.

## Sonderfälle: Dateien ohne Eintrag in der Live-Historie

Diese Dateien sind live angewendet (Objekte am 17.10.2026 geprüft), stehen
aber nicht in `supabase_migrations.schema_migrations`, weil sie vor Beginn der
Historie oder über den SQL-Editor eingespielt wurden. Sie bleiben als Teil des
Bauplans im Ordner. Die wöchentliche Kontrolle kennt sie und meldet sie nicht.

Vor Beginn der Historie (Einrichtung September 2026):
- 20260912000000_init_schema.sql
- 20260912000001_auth_bridge.sql
- 20260912000002_storage_evidence_bucket.sql
- 20260913000000_security_lint_hardening.sql
- 20260921000000_moderator_direct_edit_audit.sql
- 20260923000000_leaderboard_dedup.sql

Über den SQL-Editor eingespielt (Oktober 2026):
- 20261002180000_crews_up_to_five_moderation_notes.sql
- 20261002200000_crew_invites.sql
- 20261004180000_hub_events_locations.sql
- 20261006150000_discord_vehicle_feed.sql (am 17.10. aus `Claude outputs/` nachgetragen)
- 20261006120000_discord_privacy_cleanup.sql
- 20261008120000_discord_role_sync.sql
- 20261008100000_crew_leader_leave_and_delete_crew.sql (am 17.10. aus der SQL-Editor-Datei nachgetragen)
- 20261020101600_community_tracks_saved_and_ratings.sql (Fausto am 20.10. über den SQL-Editor, nachdem Claudes `apply_migration` abgebrochen wurde; Objekte direkt danach geprüft, DEC-0146)
- 20261027143900_wishlist_vehicles.sql (Fausto am 27.10. über den SQL-Editor, nachdem Claudes `apply_migration` zweimal abgebrochen wurde – abgelaufene Freigabe, dann unbeantwortete Rückfrage; Objekte direkt danach geprüft, RS-0087; Zeitstempel = Einspielzeit, nur zur Einordnung)
- 20261008150000_driver_psn_name.sql
- 20261008160000_vehicle_values_sell_price_tuning_index.sql (am 17.10. aus der SQL-Editor-Datei nachgetragen; Zeitstempel nur zur Einordnung nach 20261008152155)
- 20261014120000_redesign_phase0.sql
- 20261014170000_crew_sort_order_default.sql
- 20261019150500_crew_kick_ban_events_REST.sql (DEC-0144 Teil 2, im SQL-Editor eingespielt; 16 Funktionen und Tabellen `hub_event_kicks`/`hub_event_bans` am 07.11. live geprüft)
- 20261019220000_cleanup_cron_log_weekly.sql (Fausto 19.10. im SQL-Editor; Cron-Job `cleanup-cron-log-weekly` am 07.11. live geprüft)
- 20261021090000_account_delete_restrictions_kick_cleanup.sql (Fausto 21.10. im SQL-Editor; Cron-Job `cleanup-event-kicks-daily` und neue Zeilen in `anonymize_driver_account` am 07.11. live geprüft)

Über den SQL-Editor eingespielt (November 2026):
- 20261119074700_vehicle_game_info_nitrous.sql (Fausto 19.11. ~07:47 UTC im SQL-Editor, weil die Supabase-Bestätigung bei ihm nicht erscheint; Spalten `vehicles.storage/era/game_type/nitrous_available` und Kennzahlen `boost_speed/boost_acceleration` am 19.11. live geprüft)
- 20261127041000_runs_nitro_mode_game_patches.sql (Claude 27.11. ~05:20 per `execute_sql` statt `apply_migration`, DEC-0259; deshalb kein Eintrag in der Live-Historie, Grund für den Weg über `execute_sql` nicht festgehalten; Spalten `runs.nitro_used`/`runs.game_mode`, Tabelle `game_patches` und Funktion `game_patch_at(timestamptz)` am 30.11. live geprüft)

Über `execute_sql` eingespielt (Dezember 2026):
- 20261201200500_leaderboard_standouts_under_base.sql (Claude 01.12. ~20:05 UTC per `execute_sql`, weil die `apply_migration`-Bestätigung bei Fausto nicht erscheint; DEC-0256; Spalten `variant_id`/`variant_name` in `public_leaderboard`, `public_leaderboard_verified` und `public_leaderboard_laps` am 07.12. live geprüft; Zeitstempel = Einspielzeit, nur zur Einordnung)

Achtung: `supabase db push` mit der Supabase-CLI würde diese Dateien für
„ausstehend“ halten und erneut ausführen wollen. Die CLI wird für dieses
Projekt nicht zum Einspielen benutzt. Falls doch einmal nötig: vorher
`supabase migration repair --status applied <version>` für jede dieser Dateien.

## Abgleich 17.10.2026 (RS-0075)

- 9 Dateien auf die Live-Version umbenannt (Inhalt bis auf Kommentare gleich).
- 4 Dateien durch den exakten Live-Inhalt ersetzt: Sie hatten mehrere
  Live-Migrationen zu einer zusammengefasst (z. B. `discord_feeds` enthielt
  auch `discord_bot_state`). Die Einzelteile liegen jetzt als eigene Dateien vor.
- 14 fehlende Dateien aus dem gespeicherten Live-SQL wiederhergestellt
  (byte-genau, per MD5 geprüft).
- 3 Änderungen, die nur als Kopie in `Claude outputs/` lagen, aber live angewendet
  sind, als Dateien ergänzt (siehe Sonderfälle).
- Alte SQL-Kopien aus `Claude outputs/` liegen in `Claude outputs/_archiv-sql/` (nur `main`).

## Abgleich 07.11.2026 (Claude, unbeaufsichtigte Aufräum-Sitzung)

Seit dem 17.10. war wieder Drift entstanden (Dateien mit selbst gewählten
Zeitstempeln). Abgleich gegen `supabase_migrations.schema_migrations`:

- 7 Dateien auf die Live-Version umbenannt. Inhalt ohne Kommentare/Leerraum per
  MD5 gegen das gespeicherte Live-SQL geprüft und gleich:
  buckingham_rebrand (20261019100000 → 20261019101848),
  invite_search_contains (20261021100000 → 20261020225606),
  crew_consent_identity_lock_evidence_mime (20261030180000 → 20261030174459),
  discord_mod_alert_duplicate_crew_name (20261030190000 → 20261030191526),
  crews_launch_crew_badge (20261031120000 → 20261031021326),
  reject_emoji_user_text (20261031140000 → 20261031034654),
  runs_video_use_consent (20261103180000 → 20261103164447).
- `20261020230424_driver_open_invite_limit.sql` (vorher 20261021110000):
  umbenannt, enthält aber nur eine Beschreibung als Kommentar, nicht das
  angewendete SQL. Objekt live geprüft (`crew_memberships_limit` enthält
  `driver_invite_limit`). Volltext steht in der Live-Historie.
- Zusammengefasste Datei `20261019150000_crew_join_mode_commissioner_kick_ban.sql`
  ersetzt durch die fünf Live-Einträge vom 19.10. (20261019144843 crew_join_mode_commissioner_part1,
  20261019145529 crew_commissioner_guard, 20261019145536 crew_leader_cleanup_commissioner,
  20261019145556 crew_bans_join_rules_policies, 20261019145949 crew_assert_can_remove), je Datei
  exakt das gespeicherte Live-SQL (MD5 byte-genau geprüft). Die alte Datei enthielt zusätzlich
  Teil 2 (Kick/Ban-Funktionen, Event-Kicks/-Bans); der steht weiter in
  `20261019150500_crew_kick_ban_events_REST.sql` (Sonderfall, s. oben).
- Zwei SQL-Editor-Änderungen als Sonderfall nachgetragen (s. oben).

- `20261121145628_vehicle_specialist_tracker_register_cost.sql`: per Supabase-MCP `apply_migration` am 21.11.2026 angewendet (Name `vehicle_specialist_tracker_register_cost`; Live-Version trägt den Zeitstempel der Anwendung).
- `20261121234127_garages_planner.sql`: per Supabase-MCP `apply_migration` am 22.11.2026 angewendet (Name `garages_planner`). RS-0088 Garagen-Planer: Tabellen `garages` (15 Garagen, Stellplätze, Preise normal/BuckMe Gold) und `driver_garages`, Spalte `owned_vehicles.garage_id` (FK auf driver_garages, beim Entfernen der Garage auf NULL), Trigger `owned_vehicle_garage_capacity` (streng, Fehler `garage_full`), Update-Policy nur für `garage_id`.
- `20261126123451_vehicles_seats_cab.sql`: per Supabase-MCP `apply_migration` am 26.11.2026 angewendet (Name `vehicles_seats_cab`). DEC-0258: Spalte `seats_cab` (Kabinensitze bei Pickups), 8 Pickups gefüllt.

## Abgleich 30.11.2026 (RS-0075, Claude)

- Drei Dateien trugen einen selbst gewählten Zeitstempel und heißen jetzt wie die Live-Version: `20261121150000` → `20261121145628` (vehicle_specialist_tracker_register_cost), `20261122010000` → `20261121234127` (garages_planner), `20261126130000` → `20261126123451` (vehicles_seats_cab).
- Inhalt gegen `schema_migrations.statements` geprüft (MD5 ohne Kommentare und Leerraum): tracker_register_cost und seats_cab stimmen überein. garages_planner wich ab (die Datei hatte sieben zusätzliche `drop … if exists`-Zeilen, live nicht ausgeführt) und enthält jetzt exakt das Live-SQL (MD5 byte-genau, 6178 Bytes).
- `20261127041000_runs_nitro_mode_game_patches.sql` als Sonderfall eingetragen (s. oben).
- Keine Änderung an der Datenbank.

## 06.12.2026 – page_live_bundles (RS-0135, DEC-0274, Claude)

- `20261206200655_page_live_bundles.sql`: per Supabase-MCP `apply_migration` angewendet; Datei byte-genau = Live-SQL (MD5 d0cd397c4296e3217ef65af9f008614b, 12454 Bytes).
- Neue Funktionen (lesen nur, `security invoker`, `search_path` fest, EXECUTE anon/authenticated): `page_vehicle_live`, `page_standout_live`, `page_compare_live`, `page_leaderboard_live`, `page_home_band`; dazu `mod_videos_last_checked()` (security definer, nur Moderatoren).
- **Pflegehinweis:** Die Funktionen sind `BEGIN ATOMIC` – Postgres kennt ihre Abhängigkeiten. Wer eine dieser Views ändert oder löscht (public_leaderboard_ranks, public_standout_driver_laps, public_vehicle_owner_counts, public_vehicle_ratings, public_icons, public_driver_badges, site_flags, public_leaderboard, public_leaderboard_verified, public_leaderboard_laps, public_crew_roster, crews, game_patches), bekommt eine Fehlermeldung und muss die Funktion in derselben Migration neu anlegen. Neue Spalten, die eine Seite braucht, müssen in der Funktion ergänzt werden (wie vorher im Browser-`select`).

## Abgleich 07.12.2026 (RS-0075, Claude)

- Vier Dateien trugen einen selbst gewählten Zeitstempel und heißen jetzt wie die Live-Version: `20261203111500` → `20261203111416` (vehicle_ratings_allow_standouts), `20261203113500` → `20261203113221` (public_standout_driver_laps), `20261203150500` → `20261203150119` (standout_location_needs_and_map), `20261204034000` → `20261204033812` (runs_body_parts).
- Inhalt gegen `schema_migrations.statements` geprüft (MD5 ohne Kommentare und Leerraum): vehicle_ratings_allow_standouts (55d11c8b86ff32dc8cfa667b729f5109), public_standout_driver_laps (6db1531c618f4322ba1c51e025554e25) und standout_location_needs_and_map (aaa2563cb255b00166a8b740036234e2) stimmen überein, nur der Zeilenumbruch am Dateiende fehlt live; Inhalt unverändert gelassen. runs_body_parts wich ab: Die Datei (856 Bytes) enthielt nur die Spalte `runs.body_parts` mit Check und Kommentar, live wurde zusätzlich die View `public_leaderboard_laps` mit `body_parts` neu angelegt. Datei enthält jetzt exakt das Live-SQL (MD5 byte-genau f07dff532e0632cfffeecf916fc6d766, 2170 Bytes).
- Zwei Live-Migrationen hatten keine Datei und sind aus `schema_migrations.statements` wiederhergestellt (MD5 byte-genau): `20261202022102_vehicles_style_location_area.sql` (5d38b81d4b70fb6a6514c2dca64db8ae, 579 Bytes), `20261204113034_vehicle_knowledge_internal.sql` (de643b1e302ff642b30f34b57b12e414, 2359 Bytes).
- `20261201200500_leaderboard_standouts_under_base.sql` als Sonderfall eingetragen (s. oben), nicht umbenannt.
- Ergebnis: 126 Live-Zeilen, jede hat genau eine Datei `<version>_<name>.sql`; jede übrige Datei steht unter Sonderfälle.
- Keine Änderung an der Datenbank.

## Abgleich 21.12.2026 (RS-0075, Claude)

- Die tägliche Prüfung (check-migrations) meldete 12 Live-Migrationen ohne Datei. Sie lagen weder auf GitHub noch lokal auf public-mirror und sind aus `schema_migrations.statements` wiederhergestellt; jede Datei byte-genau gegen die Datenbank geprüft (MD5 über `array_to_string(statements, E'\n')`, je 1 Statement-Block):
  - `20261215110551_vehicle_values_tuning_offroad.sql` (12fbdd37295543ef79b0235bf747efc0, 487 Bytes)
  - `20261216234843_vehicles_drift_setup.sql` (eed043fd143dd11cbc1125dfdd98748a, 1127 Bytes)
  - `20261217104807_vehicles_drive_gta6.sql` (c47b706201d736b4436d6d6ad3991011, 700 Bytes)
  - `20261218010328_create_map_markers.sql` (c4f013d9716bbb306ffbb88b9210843c, 2517 Bytes)
  - `20261218014227_map_markers_wyman_parking_subtype.sql` (aedec767f15750adac342b0b82b29c1a, 4768 Bytes)
  - `20261218022650_map_markers_grants.sql` (6f121fb71775eb6ca89171cf80fd5e6a, 127 Bytes)
  - `20261218031815_map_marker_reports.sql` (b67c1f620b536ce182963899d9bb643b, 2029 Bytes)
  - `20261218033627_map_marker_reports_handled_by_set_null.sql` (06b33c89d0b4ae29c26bf9a7f598a6dd, 223 Bytes)
  - `20261218080043_mod_overview_map_reports.sql` (10a530015734cd66f155a9174d0fc57e, 403 Bytes)
  - `20261218103224_vehicles_found_unlocked.sql` (a80086b4510a25c332cca7c3bf2fdc55, 318 Bytes)
  - `20261218134534_map_markers_home_category.sql` (0a6dc3ef571cedc5f927266671d05fde, 1225 Bytes)
  - `20261218135653_map_markers_collectibles.sql` (fd7e8f3f8f735d5189b7c1f3a126c0e9, 16266 Bytes)
- Keine Datei musste umbenannt werden; keine andere Datei trägt einen dieser Namen.
- Ergebnis: 154 Live-Zeilen, jede hat genau eine Datei `<version>_<name>.sql`; jede übrige Datei steht unter Sonderfälle.
- Keine Änderung an der Datenbank.

## Abgleich 22.12.2026 (RS-0075, Claude)

- check-migrations rot seit 21.12. 18:27 UTC: `20261221105828_map_markers_category_hidden` war live ohne Datei. Aus `schema_migrations.statements` wiederhergestellt, MD5 byte-genau (a44d43b389a85311c0a47bb09690b407, 455 Bytes).
- Die übrigen Dateien vom 21./22.12. geprüft: `20261222023910_record_poll.sql` byte-genau; `20261221160146_racing_license.sql`, `20261221160716_racing_license_cron.sql`, `20261221180644_driver_of_month_license_stamps.sql` inhaltsgleich (MD5 ohne Kommentare und Leerraum), nur Zeilenende abweichend – unverändert gelassen.
- Keine Änderung an der Datenbank.

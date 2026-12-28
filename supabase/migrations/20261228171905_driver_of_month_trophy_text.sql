-- Clearer text for the Driver of the Month trophy (Codex review 26.12.2026, Claude wording, Fausto 28.12.2026)
update public.trophy_catalog
   set description = 'Submit laps in the highest number of different cars in a calendar month. Video-verified Gellhorn laps only, 3 cars minimum.'
 where key = 'driver_of_the_month';

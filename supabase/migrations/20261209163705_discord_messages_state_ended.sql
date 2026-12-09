-- Ended event cards (09.12.2026): discord-dispatch sync() now stores state 'ended' once an event is over.
-- The old check only allowed live/cancelled, so the update failed and the cards were re-rendered every minute.
alter table public.discord_messages drop constraint discord_messages_state_check;
alter table public.discord_messages add constraint discord_messages_state_check check (state = any (array['live','cancelled','ended']));
comment on constraint discord_messages_state_check on public.discord_messages is 'ended (09.12.2026): card re-rendered grey after the event is over; set by discord-dispatch sync().';

-- Feed error notices (Fausto 09.12.2026, bot review): one notice per long-running feed error.
alter table public.discord_feeds add column if not exists error_notified_at timestamptz;
comment on column public.discord_feeds.error_notified_at is 'When the one-time notice about the current last_error was sent (hint in the channel or mod alert). Reset whenever the error changes or clears.';

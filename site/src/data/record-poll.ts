// Community poll on the Gellhorn leaderboard. Round 1 (DEC-0294, 22.12.2026 to 01.01.2027): nitrous, cutting, missing parts.
// Round 2 (Fausto 01.01.2027): only track limits at Sunset Bend (DEC-0307). One vote per driver (login), changeable while
// the poll is open. Runs until at least 100 votes are in, then closed by hand (polls.closed_at). Votes: public.track_limit_poll_votes; state: rpc track_limit_poll_status().
// COPY: Claude, approved by Fausto 01.01.2027, Codex check pending.
export const POLL_PATH = 'time-attack/poll/';
export const POLL_GOAL = 100;
/** The vote count is shown from here on; a very low number would only put people off. */
export const POLL_SHOW_FROM = 25;
export interface PollStatus { votes: number; is_open: boolean }

/** Final result of round 1: 110 votes (missing parts 78 not allowed, nitrous 69 allowed, cutting 56 not allowed / 54 allowed). */
export const ROUND1_VOTES = 110;
export const round1: { t: string; r: string; pct: number; tie?: boolean; c: string }[] = [
  { t: 'Missing parts', r: '71% say not allowed', pct: 71, c: 'These laps will be hidden by default. You can still show them with the filter.' },
  { t: 'Nitrous', r: '63% say allowed', pct: 63, c: 'These laps stay on the leaderboard.' },
  { t: 'Cutting', r: '51% to 49%', pct: 51, tie: true, c: 'Too close to call, so we’re asking again.' },
];

export const POLL_Q = 'Should laps with a track-limit violation show on the leaderboard by default?';
export const pollAnswers = [
  { v: 'show', t: 'Yes, show them by default' },
  { v: 'hide', t: 'No, only show them with the filter' },
] as const;

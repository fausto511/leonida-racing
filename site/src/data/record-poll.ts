// Community poll (Fausto 22.12.2026, DEC-0294): what should be allowed for an official Gellhorn record?
// One vote per driver (login), changeable while the poll is open. Stays open until about 100 votes are in, then it is
// closed by hand (polls.closed_at). Votes: public.record_poll_votes; state + count: rpc record_poll_status().
// COPY: Claude placeholder -> Codex.
export const POLL_PATH = 'time-attack/poll/';
export const POLL_GOAL = 100;
/** The vote count is shown from here on; a very low number would only put people off. */
export const POLL_SHOW_FROM = 25;
export interface PollStatus { votes: number; is_open: boolean }

/** Question 1: one yes/no per rule instead of fixed combinations (Fausto 22.12.2026) */
export const pollRules = [
  { key: 'rec_nitrous', t: 'Nitrous', c: 'Using nitrous during the lap' },
  { key: 'rec_cutting', t: 'Cutting', c: 'All four tires off the track to gain time, mostly at Sunset Bend' },
  { key: 'rec_missing_parts', t: 'Missing parts', c: 'Bumpers, doors, fenders or hood gone at the finish line' },
] as const;
export const RULE_OPTIONS = [{ v: 'allowed', t: 'Allowed' }, { v: 'banned', t: 'Not allowed' }] as const;

export interface PollQuestion { key: 'own_plan'; q: string; options: { v: string; t: string }[] }
export const pollQuestions: PollQuestion[] = [
  {
    key: 'own_plan',
    q: 'If laps with cutting or missing parts no longer counted, what would you do?',
    options: [
      { v: 'already_clean', t: 'I already drive that way' },
      { v: 'new_laps', t: 'I’d go out and set new laps' },
      { v: 'fewer', t: 'I’d submit fewer laps' },
      { v: 'no_change', t: 'Nothing would change for me' },
      { v: 'no_laps', t: 'I don’t submit laps' },
    ],
  },
];
export const pollKeys: string[] = [...pollRules.map((r) => r.key), ...pollQuestions.map((q) => q.key)];

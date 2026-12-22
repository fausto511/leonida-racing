// Fastest measured times on the four measured straights, per car (seconds, game time; straights: lap-speed-core.ts).
// Measured by Claude from leaderboard videos, 22.12.2026. Internal use in the moderator lap check only.
// Only straights measured with at least 2 different drivers (Emerus: 8), so a changed car can't become its own
// reference. Protocol: Gellhorn Labs/sektoren-test/Tempo-Pruefung-Top10-2026-12-22.md
type Ref = Record<number, number>;
export const SPEED_REFS: Record<string, Ref> = {
  Emerus: { 4: 4.957, 10: 3.046, 14: 4.053, 24: 3.43 },
  'Comet S2': { 4: 5.243, 10: 3.232, 24: 3.595 },
  "Elegy '90": { 4: 5.719, 10: 3.282, 14: 4.453, 24: 3.789 },
  Growler: { 4: 6.07, 10: 3.236, 14: 4.741 },
  Thrax: { 4: 5.185, 10: 3.222, 14: 4.247, 24: 3.565 },
  'Itali RSX': { 4: 5.238, 24: 3.715 },
  Furia: { 4: 5.09, 10: 3.102, 14: 4.215, 24: 3.736 },
  Sultan: { 4: 5.64, 10: 3.462, 14: 4.528, 24: 3.902 },
};
/** standouts count as their base model ("Honeycomb Emerus" -> Emerus) */
export function speedRef(name: string): { car: string; best: Ref } | null {
  const car = Object.keys(SPEED_REFS).find((c) => name === c || name.endsWith(` ${c}`)); return car ? { car, best: SPEED_REFS[car] } : null;
}

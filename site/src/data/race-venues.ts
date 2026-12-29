// GTA VI race venues and races for the race-locations guide page (Fausto 22.12.2026: "sofort starten").
// DATA: outputs/RACE-VENUES-Daten-2026-12-15.md. Gellhorn + Ambrosia checked by Fausto in game (16.12.2026).
// Other venues: thegameswiki (IGN values) + discoverleonida, cross-checked 22.12.2026 with gta.guide and cutscenewire
// (laps, racers, ratings, groups all match). Hit N Run La Perle group: gta.guide + cutscenewire + gtaplaybook.
// RULES (Fausto 15./16.12.): no buy-ins or payouts from sources (they double from Chapter 3); Boone rating disputed
// (700–999 vs 500–999 off-road) -> not shown; only car and motorcycle disciplines (no BMX, cycling, on foot).
// Map links use map_markers.source_ref (category race).
export type Race = { name: string; rating?: string; laps?: number; drivers?: number; ref?: string };
export type RaceGroup = { name?: string; races: Race[] };
export type Venue = {
  id: string; name: string; kind: string; area: string; checked: boolean; intro: string;
  groups: RaceGroup[]; note?: string; link?: [string, string];
};

const r = (name: string, rating: string | undefined, laps: number, drivers: number, ref: string): Race => ({ name, rating, laps, drivers, ref });

export const VENUES: Venue[] = [
  {
    id: 'gellhorn', name: 'Gellhorn International Raceway', kind: 'Road course', area: 'South of Port Gellhorn, Kelly County', checked: true,
    intro: 'The only real road course in Leonida and the home of our Time Attack. Three series on several layouts, own car or rental. Start with the Introduction, a short guided lap.',
    groups: [
      { name: 'Keep It PG', races: [r('Basic Loop', '500–780', 5, 16, 'race-030'), r('Short Loop', '500–780', 3, 16, 'race-029'), r('Intermediate Loop CCW', '500–780', 3, 16, 'race-028'), r('Long Loop', '500–780', 2, 16, 'race-027'), r('Rallycross Loop', '500–780 off-road', 3, 10, 'race-055')] },
      { name: 'Supercars', races: [r('Basic Loop CCW', '700–999', 5, 16, 'race-038'), r('Intermediate Loop', '700–999', 3, 16, 'race-037'), r('Full Loop', '700–999', 2, 16, 'race-035')] },
      { name: 'Superbikes', races: [r('Short Loop CCW', '700–999', 3, 16, 'race-034'), r('Long Loop CCW', '700–999', 2, 16, 'race-033'), r('Full Loop CCW', '700–999', 2, 16, 'race-032')] },
    ],
    link: ['guide/gellhorn-motorsports-park/', 'Buy-ins, rentals and prizes for every Gellhorn race'],
  },
  {
    id: 'ambrosia', name: 'Ambrosia Raceway Park', kind: 'Demolition', area: 'North Ambrosia, Kelly County', checked: true,
    intro: 'Demolition races on a paved oval with ramps, wrecks and obstacles. Win by finishing first or by being the last car still running. Rentals only, so your own car stays home.',
    groups: [{ races: [r('Oval', 'Rentals only', 6, 12, 'race-016'), r('Figure 8', 'Rentals only', 8, 12, 'race-017')] }],
  },
  {
    id: 'mud-club', name: 'Thrillbilly Mud Club', kind: 'Dirt track and oval', area: 'North Kelly County', checked: false,
    intro: 'Off-road racing on dirt: six dirt-track races and two on the oval. Some of them are run on motorcycles.',
    groups: [
      { name: 'Dirt Track', races: [r('Trash Dash', '500–999', 2, 12, 'race-023'), r('Sludge Rush', '500–999', 2, 12, 'race-022'), r('Dirt Slam', '500–999', 3, 12, 'race-021'), r('Muck Scramble', '500–999', 1, 12, 'race-020'), r('Hog Hustle', '500–999', 2, 12, 'race-019'), r('Big Mud', '500–999', 1, 12, 'race-018')] },
      { name: 'Oval', races: [r('Skid Loop', '500–999', 3, 8, 'race-011'), r('Figure 8 Blitz', '500–999', 4, 8, 'race-012')] },
    ],
  },
  {
    id: 'hit-n-run', name: "Hit 'N Run VC", kind: 'Street races', area: 'Vice City: Salton, La Perle, Ocean Beach, Gloriana Key', checked: false,
    intro: 'Street races around Vice City, in small fields of four to eight drivers.',
    groups: [
      { name: 'La Perle', races: [r('Little Cuba Run', '500–850', 1, 4, 'race-039'), r('Mural Tour', '500–850', 1, 4, 'race-040')] },
      { name: 'Ocean Beach', races: [r('Rialto Run', '500–999', 1, 6, 'race-042'), r('Beach Blast', '500–999', 2, 4, 'race-041')] },
      { name: 'Salton', races: [r('Shoreline', '500–780', 1, 6, 'race-045'), r('Freeway Run', '500–780', 1, 6, 'race-044'), r('Airport Run', '500–780', 1, 6, 'race-043')] },
      { name: 'Gloriana Key', races: [r('Port Cruise', '500–850', 1, 6, 'race-047'), r('The Tunnel', '500–850', 1, 8, 'race-046')] },
    ],
  },
  {
    id: 'animal-crackers', name: 'Animal Crackers', kind: 'Off-road', area: 'Lummox and Mariana County: Grayson, Redshaw’s, Ranchers, Big Pine', checked: false,
    intro: 'Off-road races from checkpoint to checkpoint across the countryside.',
    groups: [
      { name: 'Big Pine', races: [r('Wetlands Circuit', '500–780', 2, 8, 'race-048'), r('Landfill', '500–780', 1, 6, 'race-049')] },
      { name: 'Grayson', races: [r('Red Canyon Run', '500–780', 1, 8, 'race-004'), r('Farm Tour', '500–780', 1, 6, 'race-005')] },
      { name: 'Ranchers', races: [r('Golf Tour', '500–999', 1, 8, 'race-007'), r('Log Jam', '500–999', 1, 6, 'race-006')] },
      { name: 'Redshaw’s', races: [r('Strip Mine', '500–999', 1, 8, 'race-003'), r('Mountainside', '500–999', 1, 6, 'race-002')] },
    ],
  },
  {
    id: 'boone', name: 'Boone Speedway', kind: 'Dirt oval', area: 'Southwest Hamlet, Vice-Dale County', checked: false,
    intro: 'Elimination races on a dirt oval: the slowest drivers drop out each lap until one is left. The figure 8 crosses in the middle, so expect contact.',
    groups: [{ races: [r('Oval', undefined, 5, 12, 'race-052'), r('Figure 8', undefined, 6, 12, 'race-053')] }],
  },
];

// Solo trials you drive alone against the clock (cars and motorcycles only).
export const TRIALS: { name: string; venue: string; kind: string; ref: string; link?: [string, string] }[] = [
  { name: 'Gellhorn Raceway Trial', venue: 'Gellhorn International Raceway', kind: 'Road course', ref: 'race-036', link: ['time-attack/gellhorn-international-raceway/', 'Leaderboard'] },
  { name: 'Gellhorn Dragway Trial', venue: 'Gellhorn International Raceway', kind: 'Drag', ref: 'race-026' },
  { name: 'Raceway Trial', venue: 'Ambrosia Raceway Park', kind: 'Oval', ref: 'race-024' },
  { name: 'Speedway Trial', venue: 'Boone Speedway', kind: 'Oval', ref: 'race-051' },
  { name: 'Dirt Track Trial', venue: 'Thrillbilly Mud Club', kind: 'Dirt track', ref: 'race-025' },
  { name: 'Oval Trial', venue: 'Thrillbilly Mud Club', kind: 'Dirt oval', ref: 'race-009' },
  { name: 'Drag Trial', venue: 'Thrillbilly Mud Club', kind: 'Off-road drag', ref: 'race-010' },
  { name: 'Hill Climb Trial', venue: 'Thrillbilly Mud Club', kind: 'Off-road', ref: 'race-015' },
  { name: 'Air Time Stunt Run', venue: 'Thrillbilly Mud Club', kind: 'Stunts', ref: 'race-014' },
  { name: 'Motocross Stunt Run', venue: 'Waning Sands', kind: 'Motocross stunts', ref: 'race-008' },
];

export const RACE_COUNT = VENUES.reduce((n, v) => n + v.groups.reduce((m, g) => m + g.races.length, 0), 0);

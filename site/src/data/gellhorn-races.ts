// Gellhorn race series (moved from the guide page 18.12.2026 so the Leonida Map can show the same checked values).
// Source: Fausto in game (PS5), see the comments on guide/gellhorn-motorsports-park/index.astro.
const car = (id: string, name: string) => ({ id, name });
export type GellhornSeries = { name: string; tag: string; img: string; alt: string; stats: [string, string][]; note: string; races: [string, number, number, string, string][]; rent: [string, { id: string; name: string }[]][] };
export const GELLHORN_SERIES: GellhornSeries[] = [
  { name: 'Keep It PG', tag: 'Open to amateurs', img: 'gellhorn-keep-it-pg-rentals', alt: 'Three race-prepared rental cars in racing liveries under tents in the Gellhorn paddock, in GTA VI.',
    stats: [['Buy-in from', '$500'], ['Rental from', '$300'], ['Rating', '500–780'], ['Win up to', '$7,500']] as [string, string][],
    note: 'With a rental, a race starts at $800, buy-in included. The Rallycross Loop uses the off-road rating.',
    races: [
      ['Basic Loop', 5, 16, '$5,000', 'A quick race with sharp corners and fast straights.'],
      ['Short Loop', 3, 16, '$5,000', 'A short race with a long sweeping turn and fast straights.'],
      ['Intermediate Loop CCW', 3, 16, '$6,300', 'A high-speed mid-length counterclockwise race with challenging corners.'],
      ['Long Loop', 2, 16, '$7,500', 'A lengthy race with sweeping turns and fast straights.'],
      ['Rallycross Loop', 3, 10, '$7,500', 'An intense rally race on a custom track combining tarmac and dirt.'],
    ] as [string, number, number, string, string][],
    rent: [['Circuit races', [car('ubermacht-cypher', 'Übermacht Cypher'), car('bravado-buffalo-stx', 'Bravado Buffalo ’19'), car('dinka-chavos-xs', 'Dinka Chavos XS')]],
           ['Rallycross Loop', [car('dinka-sugoi', 'Dinka Sugoi'), car('obey-tailgater-s', 'Obey Tailgater S'), car('emperor-sultan', 'Emperor Sultan')]]] as [string, { id: string; name: string }[]][] },
  { name: 'Supercars', tag: 'Supercar series', img: 'gellhorn-supercars-paddock', alt: 'Race-prepared supercars in racing liveries lined up in the Gellhorn paddock in front of the pit garages, in GTA VI.',
    stats: [['Buy-in from', '$800'], ['Rental from', '$600'], ['Rating', '700–999'], ['Win up to', '$12,000']] as [string, string][],
    note: 'With a rental, a race starts at $1,400, buy-in included.',
    races: [
      ['Basic Loop CCW', 5, 16, '$8,000', 'A quick counterclockwise race with sharp corners and fast straights.'],
      ['Intermediate Loop', 3, 16, '$10,000', 'A high-speed mid-length race with challenging corners.'],
      ['Full Loop', 2, 16, '$12,000', 'The raceway’s longest, most demanding route.'],
    ] as [string, number, number, string, string][],
    rent: [['Rentals', [car('progen-emerus', 'Progen Emerus'), car('pfister-comet-s2-cabrio', 'Pfister Comet S2'), car('piccia-furia', 'Piccia Furia')]]] as [string, { id: string; name: string }[]][] },
  { name: 'Superbikes', tag: 'Superbike series', img: 'gellhorn-superbikes-paddock', alt: 'Three race-prepared motorcycles in racing liveries in front of the sign-up tent in the Gellhorn paddock, in GTA VI.',
    stats: [['Buy-in from', '$800'], ['Rental from', '$600'], ['Rating', '700–999'], ['Win up to', '$12,000']] as [string, string][],
    note: 'Motorcycles only. The cheapest rental bike is the Nagasaki Carbon RS at $600, so a race starts at $1,400, buy-in included.',
    races: [
      ['Short Loop CCW', 3, 16, '$8,000', 'A short counterclockwise race with a long sweeping turn and fast straights.'],
      ['Long Loop CCW', 2, 16, '$10,000', 'A lengthy counterclockwise race with sweeping turns and fast straights.'],
      ['Full Loop CCW', 2, 16, '$12,000', 'The raceway’s longest, most demanding counterclockwise route.'],
    ] as [string, number, number, string, string][],
    // Rental bikes: Fausto 29.11.2026; not in our database (cars only), so no links.
    rent: [['Rental bikes', [car('', 'Nagasaki Carbon RS'), car('', 'Principe Alvino V1'), car('', 'Principe Lectro')]]] as [string, { id: string; name: string }[]][] },
];

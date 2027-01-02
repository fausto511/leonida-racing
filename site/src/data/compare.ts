// Compare page logic (/cars/compare/, handoff "Vergleichsseite" 15.10.2026, DEC-0128).
// Pure functions, used by the browser script. All thresholds are Claude starting
// values -> set them on real data after launch (Fausto). Keep them here, nowhere else.
// Rebuilt 02.01.2027 (Fausto, DEC-0318): one stock / fully tuned switch, Gellhorn laps, strengths and weaknesses.
// No "Our take": it only repeated the table.

export const COMPARE_MAX = 4;
/** up to this many drivers a car's lap says little about the car yet */
export const FEW_DRIVERS = 2;
/** quarter mile: no "Best" when the next car is this close (s); calculated times are not more exact (Fausto 02.01.2027) */
export const QM_TIE = 0.2;
export const ALT_MAX = 3;
/** Rating-based alternatives (Fausto 24.11.2026, until there are Gellhorn laps):
 *  same class, rating at most this much below your best pick ... */
export const ALT_MAX_WEAKER = 0.05;
/** ... and at most this share of its cost to register (0.8 = at least 20 % cheaper) */
export const ALT_MAX_PRICE_SHARE = 0.8;
export type RatingMode = 'road' | 'off';
/** classes where the off-road rating is the natural default (user can switch) */
export const OFFROAD_CLASSES = ['Off-Road', 'Pickups'];
export const defaultRatingMode = (cls: string): RatingMode => (OFFROAD_CLASSES.includes(cls) ? 'off' : 'road');
export const ratingOf = (c: CmpCar, m: RatingMode) => (m === 'road' ? c.road : c.off);

export interface TunedStats { road: number; off: number; spd: number; acc: number; hAsp: number; hOff: number; str: number }

export interface CmpCar {
  id: string; make: string; model: string; logo: string; cls: string; classes: string[];
  drive: string; seats: number; acq: string | null; photo: boolean; based: string | null; release: boolean; sellable: string | null;
  /** standouts: area where it is found (location_area / location_text), null = not recorded (Fausto 05.12.2026) */
  where?: string | null;
  price: number | null; sell: number | null; speed: number | null;
  /** in-game ratings (stock): road and off-road, null = not recorded */
  road: number | null; off: number | null;
  /** in-game stats (stock, 0-10): speed, acceleration, asphalt / off-road handling (Fausto 27.11.2026) */
  spd?: number | null; acc?: number | null; hAsp?: number | null; hOff?: number | null;
  /** strength, quarter mile (s) stock + fully tuned, top speed fully tuned (speed = stock), Fausto 02.01.2027 */
  speedCalc?: boolean; qmCalc?: boolean; str?: number | null; qm?: number | null; qmTuned?: number | null; speedTuned?: number | null;
  /** fully tuned stats and ratings; null unless both ratings and all stats are recorded */
  tuned?: TunedStats | null;
  /** trunk space in slots, null = not recorded */
  storage?: number | null;
  /** strengths and weaknesses within its class (data/car-profile.ts); null = none recorded, standouts never have any */
  profile?: { plus: string[]; minus: string[] } | null;
  /** sell value text */
  sellText?: { main: string; sub: string; max: number } | null;
  /** standout (DEC-0268): pre-tuned values, own page under the base car, compared only with standouts */
  standout?: boolean; href?: string;
}

/** Edition / bonus / GTA+ cars: judged like every other car (Fausto 15.10.), only marked
 *  with how you get them. Not "can't be bought later": nobody knows that (Fausto 03.11.). */
export const limited = (c: CmpCar) => Boolean(c.acq);
const LIMITED_NOTE: Record<string, string> = { 'ultimate-edition': 'Ultimate Edition exclusive', 'pre-order': 'Pre-order bonus', 'gta-plus': 'GTA+ only' };
export const limitedNote = (c: CmpCar) => (c.acq ? `${LIMITED_NOTE[c.acq] ?? 'Limited'}.` : '');

export const money = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
export const moneyShort = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(n % 1e6 ? 1 : 0)}M` : `$${Math.round(n / 1000)}k`);
export const secs = (ms: number) => `${(ms / 1000).toFixed(2)} s`;

/** public.page_compare_cars: laps of the chosen cars (the function also returns data we do not show) */
export interface LapInfo { vehicle_id: string; drivers: number; best_ms: number }

/** Your best pick by rating (among picks with a rating and a cost to register) */
export function bestByRating(cars: CmpCar[], m: RatingMode): CmpCar | null {
  return cars.filter((c) => ratingOf(c, m) != null && c.price != null).sort((a, b) => ratingOf(b, m)! - ratingOf(a, m)!)[0] ?? null;
}
/** Cheaper alternatives by rating: same class as the best pick, rating >= 95 %, cost <= 80 % */
export function alternativesByRating(cars: CmpCar[], all: CmpCar[], m: RatingMode): { car: CmpCar; diff: number; cheaper: number }[] {
  const f = bestByRating(cars, m);
  if (!f) return [];
  const fr = ratingOf(f, m)!;
  const chosen = new Set(cars.map((c) => c.id));
  return all
    .filter((c) => !chosen.has(c.id) && c.release && c.classes.includes(f.cls) && ratingOf(c, m) != null && c.price != null)
    .filter((c) => ratingOf(c, m)! >= fr * (1 - ALT_MAX_WEAKER) && c.price! <= f.price! * ALT_MAX_PRICE_SHARE)
    .map((c) => ({ car: c, diff: ratingOf(c, m)! - fr, cheaper: f.price! - c.price! }))
    .sort((a, b) => b.diff - a.diff || b.cheaper - a.cheaper)
    .slice(0, ALT_MAX);
}

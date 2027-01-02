// Vehicle types + helpers. The data itself comes from Supabase (see below).
export interface VehicleOption {
  id: string;
  classes: string[];
  make: string;
  model: string;
  logoSlug: string;
  seats: number;
  drive: string;
  // Release metadata (RS-0047, DEC-0084; mirrors public.vehicles in Supabase).
  // releaseId -> data/releases.ts (game_releases): the content release that adds
  // the vehicle (Base Game, later updates/DLCs); release date comes from there.
  // Unset = not officially announced (leak-only) -> shown as "TBA".
  releaseId?: string;
  firstSeenIn?: string; // earliest official appearance; unset for leak-only vehicles
  // Official Rockstar source for firstSeenIn (YouTube with &t= or rockstargames.com) and the m:ss
  // inside the video; only set where verified (Codex 2026-10-06, 17 of 100).
  firstSeenUrl?: string;
  firstSeenTimestamp?: string;
  realLifeInspiration?: string; // one editorially chosen real-world model
  // Access requirement, independent of releaseId (a launch car can still need the Ultimate Edition):
  acquisition?: 'pre-order' | 'ultimate-edition' | 'gta-plus';
  // true = a garage photo exists at public/images/vehicles/<id>-{640,1280,1920}.webp
  // (made from "Visual/Cars/<Make Model> Garage.jpg", 2026-09-30).
  photo?: boolean;
  // Model family slug (Fausto 2026-10-08), e.g. 'dominator'; set by hand in Moderator > Vehicles.
  family?: string;
  // Earlier GTA titles with the same model name (see data/gta-titles.ts).
  // undefined = not researched yet; [] = new in GTA VI.
  previousGames?: string[];
  // Can it be sold in-game? undefined = unknown.
  sellable?: 'yes' | 'no';
  // Other names (earlier games, unconfirmed names, spellings; RS-0074, DEC-0132).
  // Search only -- never shown as the official name, which is always `model`.
  otherNames?: string[];
  // In-game info from the vehicle menu (Tuning garage, Fausto 19.11.2026). Unset = not recorded yet.
  // gameType is internal for now (check against classes); era/storage/nitrous are meant for the car page.
  gameType?: string;
  era?: string;
  storage?: number;
  // Pickups: seats in the cab only; seats = with an empty bed (+2 in the bed). DEC-0258.
  seatsCab?: number;
  nitrous?: boolean;
  // scanner info (Fausto 21./23.11.2026): mod shop specialist, tracker, whether the Key Cloner is needed
  specialist?: string;
  tracker?: string;
  keyCloner?: boolean;
  // Drift Setup wheel kit at Vice Auto Customs (Fausto 17.12.2026). true = available, false = checked in game and
  // not available, unset = unknown. Basis: 'in_game' (our check) or 'two_sources' (2 independent sources).
  driftSetup?: boolean;
  driftSetupBasis?: 'in_game' | 'two_sources';
  // true = drive comes from GTA VI data (2 sources), not from GTA V (Fausto 17.12.2026)
  driveGta6?: boolean;
}

// RULE (Fausto, 2026-09-30): vehicleOptions lists ONLY vehicles whose GTA VI
// in-game name is verified (exception: Übermacht Sentinel Classic Cabrio).
// Everything here is public: garage, vehicle pages, sitemap, submit form,
// compare. Cars seen in GTA VI material whose in-game name is still unknown
// go into unverifiedVehicles below instead -- never shown on the site.

// RS-0052 (DEC-0089): vehicle data comes from the database (single source).
// vehicles.generated.json is written by site/scripts/fetch-vehicles.mjs before
// every CI build; edit vehicles in Moderator > Vehicles, never in this file.
import generated from './vehicles.generated.json';
import { speedHtml } from './units';

interface GeneratedVehicle {
  vehicle_id: string; make: string; model: string; manufacturer_logo_slug: string; classes: string[];
  seats: number | null; drive: string | null; acquisition: string | null; has_photo: boolean;
  release_id: string | null; first_seen_in: string | null; real_life_inspiration: string | null;
  first_seen_url?: string | null; first_seen_timestamp?: string | null;
  family?: string | null; previous_games?: string[] | null; sellable?: string | null;
  other_names?: string[] | null;
  game_type?: string | null; era?: string | null; storage?: number | null; seats_cab?: number | null; nitrous_available?: boolean | null;
  specialist?: string | null; tracker?: string | null; key_cloner_required?: boolean | null;
  drift_setup?: boolean | null; drift_setup_basis?: string | null;
  drive_gta6?: boolean | null;
  updated_at?: string | null;
}
// In-game stats (0-10) and ratings shown in the GTA VI vehicle menu (RS-0074, DEC-0132).
// Prepared before launch; no values yet, so nothing displays them so far.
export type InGameMetric = 'stat_speed' | 'stat_acceleration' | 'stat_handling_asphalt' | 'stat_handling_offroad' | 'stat_strength' | 'rating_road' | 'rating_offroad'
  // Nitrous boost per car: the blue plus in the tuning preview, not part of the ratings (19.11.2026).
  | 'boost_speed' | 'boost_acceleration';
export interface VehicleValue {
  vehicle_id: string; metric: 'price_gtad' | 'sell_price_gtad' | 'register_cost_gtad' | 'top_speed_mph' | 'gellhorn_reference_lap_ms' | 'quarter_mile_s' | InGameMetric; value: number;
  /** 'stock' (default) or 'tuned' (Fausto 2026-10-08: measure stock first, tuned later). */
  tuning?: 'stock' | 'tuned' | 'tuned-offroad';
  source_type: 'in_game' | 'rockstar' | 'controlled_test' | 'community' | 'derived'; method: string | null;
  game_release_id: string | null; platform: string | null; measured_at: string | null; evidence_url: string | null;
  /** body condition in the scanner when read (sell values, DEC-0248); null = not condition-dependent */
  condition?: string | null;
}

export const vehicleOptions: VehicleOption[] = (generated.vehicles as GeneratedVehicle[]).map((v) => ({
  id: v.vehicle_id,
  classes: v.classes,
  make: v.make,
  model: v.model,
  logoSlug: v.manufacturer_logo_slug,
  seats: v.seats ?? 0,
  drive: v.drive ?? 'n/a',
  ...(v.acquisition ? { acquisition: v.acquisition as VehicleOption['acquisition'] } : {}),
  ...(v.has_photo ? { photo: true } : {}),
  ...(v.release_id ? { releaseId: v.release_id } : {}),
  ...(v.first_seen_in ? { firstSeenIn: v.first_seen_in } : {}),
  ...(v.first_seen_url ? { firstSeenUrl: v.first_seen_url } : {}),
  ...(v.first_seen_timestamp ? { firstSeenTimestamp: v.first_seen_timestamp } : {}),
  ...(v.real_life_inspiration ? { realLifeInspiration: v.real_life_inspiration } : {}),
  ...(v.family ? { family: v.family } : {}),
  ...(Array.isArray(v.previous_games) ? { previousGames: v.previous_games } : {}),
  ...(v.sellable === 'yes' || v.sellable === 'no' ? { sellable: v.sellable } : {}),
  ...(v.other_names?.length ? { otherNames: v.other_names } : {}),
  ...(v.game_type ? { gameType: v.game_type } : {}),
  ...(v.era ? { era: v.era } : {}),
  ...(v.storage != null ? { storage: v.storage } : {}),
  ...(v.seats_cab != null && v.seats != null && v.seats_cab < v.seats ? { seatsCab: v.seats_cab } : {}),
  ...(v.nitrous_available != null ? { nitrous: v.nitrous_available } : {}),
  ...(v.specialist ? { specialist: v.specialist } : {}),
  ...(v.tracker ? { tracker: v.tracker } : {}),
  ...(v.key_cloner_required != null ? { keyCloner: v.key_cloner_required } : {}),
  ...(v.drift_setup != null ? { driftSetup: v.drift_setup } : {}),
  ...(v.drift_setup_basis === 'in_game' || v.drift_setup_basis === 'two_sources' ? { driftSetupBasis: v.drift_setup_basis } : {}),
  ...(v.drive_gta6 ? { driveGta6: true } : {}),
}));

// Standouts (DEC-0256, Fausto 01.12.2026): NOT in vehicleOptions (no page, list, ranking or count yet).
// Only used to pick the variant when submitting a lap; the leaderboard lists them under the base model.
export interface StandoutOption {
  id: string; make: string; model: string; baseId: string; set: string | null;
  // fields for the standout's own page (DEC-0256, 02.12.2026); null = not recorded
  logoSlug?: string; classes?: string[]; seats?: number | null; storage?: number | null; gameType?: string | null;
  era?: string | null; specialist?: string | null; tracker?: string | null; keyCloner?: boolean | null; photo?: boolean;
  /** stands unlocked at its spot, no Key Cloner needed there (2 sources, Fausto 18.12.2026) */
  foundUnlocked?: boolean | null;
  locationText?: string | null; locationVideoUrl?: string | null; updatedAt?: string | null;
  /** area from the game's vehicle menu, in our words (DEC-0271); locationText = spot we checked */
  locationArea?: string | null;
  /** what you need to get it (location_needs) and whether a map image exists (has_location_map), Fausto 03.12.2026 */
  locationNeeds?: string[]; locationMap?: boolean;
}
type GeneratedStandout = {
  vehicle_id: string; make: string; model: string; base_vehicle_id: string | null; standout_set: string | null;
  manufacturer_logo_slug?: string; classes?: string[]; seats?: number | null; storage?: number | null; game_type?: string | null;
  era?: string | null; specialist?: string | null; tracker?: string | null; key_cloner_required?: boolean | null; found_unlocked?: boolean | null; has_photo?: boolean;
  location_text?: string | null; location_video_url?: string | null; updated_at?: string | null; location_area?: string | null;
  location_needs?: string[] | null; has_location_map?: boolean;
};
export const standoutOptions: StandoutOption[] = ((generated as { standouts?: GeneratedStandout[] }).standouts ?? [])
  .filter((s) => s.base_vehicle_id)
  .map((s) => {
    // Era, seats, storage and mod shop specialist are the base model's unless the standout has its own value (Fausto 08.12.2026, specialist 29.12.2026).
    const b = vehicleOptions.find((v) => v.id === s.base_vehicle_id);
    return {
    id: s.vehicle_id, make: s.make, model: s.model, baseId: s.base_vehicle_id as string, set: s.standout_set ?? null,
    logoSlug: s.manufacturer_logo_slug, classes: s.classes, seats: s.seats ?? (b?.seats || null), storage: s.storage ?? b?.storage ?? null, gameType: s.game_type ?? null,
    era: s.era ?? b?.era ?? null, specialist: s.specialist ?? b?.specialist ?? null, tracker: s.tracker ?? null, keyCloner: s.key_cloner_required ?? null, foundUnlocked: s.found_unlocked ?? null,
    photo: Boolean(s.has_photo), locationText: s.location_text ?? null, locationVideoUrl: s.location_video_url ?? null, updatedAt: s.updated_at ?? null, locationArea: s.location_area ?? null,
    locationNeeds: s.location_needs ?? [], locationMap: Boolean(s.has_location_map),
  };
  })
  .sort((a, b) => a.model.localeCompare(b.model));
/** base vehicle id -> its standouts, for the variant picker */
export const standoutsByBase: Record<string, StandoutOption[]> = {};
for (const s of standoutOptions) (standoutsByBase[s.baseId] ??= []).push(s);

/** Standout values (DEC-0256): kept apart from vehicleValues so they never land on the base model.
 *  Read from the game as the car comes from the factory (bars past the stock marker are normal). */
export const standoutValues: Record<string, Partial<Record<VehicleValue['metric'], VehicleValue>>> = {};
/** Standouts tuned further (Fausto 15.12.2026): own values per set, some reach more than the tuned base model. */
export const standoutValuesByTuning: Record<string, Record<string, Partial<Record<VehicleValue['metric'], VehicleValue>>>> = {};
for (const val of ((generated as { standoutValues?: VehicleValue[] }).standoutValues ?? [])) {
  if (val.tuning && val.tuning !== 'stock') {
    ((standoutValuesByTuning[val.tuning] ??= {})[val.vehicle_id] ??= {})[val.metric] = { ...val, value: Number(val.value) };
    continue;
  }
  const cur = (standoutValues[val.vehicle_id] ??= {});
  // several sell scans: keep the highest regular one (damage only lowers the value, DEC-0266)
  if (val.metric === 'sell_price_gtad' && cur.sell_price_gtad && Number(cur.sell_price_gtad.value) >= Number(val.value)) continue;
  cur[val.metric] = { ...val, value: Number(val.value) };
}
const STANDOUT_PAGE_METRICS = ['stat_speed', 'stat_acceleration', 'stat_handling_asphalt', 'stat_handling_offroad', 'stat_strength', 'rating_road', 'rating_offroad'] as const;
/** A standout gets its own page once all five stats and both ratings are recorded (no thin pages, DEC-0256). */
export const hasStandoutPage = (s: StandoutOption) => STANDOUT_PAGE_METRICS.every((m) => standoutValues[s.id]?.[m] != null);
export const standoutPages: StandoutOption[] = standoutOptions.filter(hasStandoutPage);
export const standoutHref = (s: StandoutOption) => `cars/vehicles/${s.baseId}/${s.id}/`;
/** Standout set sizes as the game's vehicle menu shows them ("x / N", Fausto 02.12.2026). */
export const STANDOUT_SET_SIZE: Record<string, number> = {
  'All-Terrain': 17, 'Clout Chaser': 8, 'Donks': 5, 'Girlypop': 16, 'Hot Rods': 10, 'Mudder': 6, 'Patriot': 12,
  'Retro': 20, 'Ripped & Shredded': 13, 'Stock Car': 7, 'Street Racer': 17, 'Ultra-Luxe': 19,
  'DriveShaft Famous': 8, 'Fine Art': 17, 'Leonida Man': 30, 'Lowriders': 5, 'Topper': 6, 'Blinged Up': 15, 'Law & Order': 5,
};
/** Sell value of a standout (DEC-0268): highest scan, same 20 % rule as regular cars (DEC-0267). */
export function standoutSell(id: string): number | null {
  const v = standoutValues[id];
  const sell = v?.sell_price_gtad?.value ?? null, reg = v?.register_cost_gtad?.value ?? null;
  return sell != null && (reg == null || sell >= reg * SELL_MIN_SHARE) ? Number(sell) : null;
}
/** Standouts that have a page, as car records for cards, garage and compare (DEC-0268, Fausto 02.12.2026).
 *  They borrow class, make, logo and release from the base car; the model is the standout's own name. */
export type StandoutCar = VehicleOption & { baseId: string; set: string | null; standout: true };
export const standoutCars: StandoutCar[] = standoutPages.flatMap((s) => {
  const b = vehicleOptions.find((v) => v.id === s.baseId);
  if (!b) return [];
  return [{
    id: s.id, classes: s.classes?.length ? s.classes : b.classes, make: b.make, model: s.model, logoSlug: s.logoSlug ?? b.logoSlug,
    seats: s.seats ?? b.seats, drive: b.drive, releaseId: b.releaseId, photo: Boolean(s.photo),
    ...(s.specialist ? { specialist: s.specialist } : {}), ...(s.tracker ? { tracker: s.tracker } : {}),
    ...(s.keyCloner != null ? { keyCloner: s.keyCloner } : {}),
    baseId: b.id, set: s.set, standout: true as const,
  }];
});
export const standoutCarById: Record<string, StandoutCar> = Object.fromEntries(standoutCars.map((c) => [c.id, c]));
/** Page path below the base for any car id: standouts live under their base car. */
export const carPath = (id: string) => { const s = standoutCarById[id]; return s ? `cars/vehicles/${s.baseId}/${s.id}/` : `cars/vehicles/${id}/`; };
/** Values of any car id: regular cars from vehicleValues, standouts from standoutValues. */
export const carValues = (id: string) => vehicleValues[id] ?? standoutValues[id] ?? {};
/** Sell text for any car id (standouts: recorded value, never RK$). */
export function carSellText(id: string): { main: string; sub: string; max: number; rk: boolean } | null {
  if (!standoutCarById[id]) return sellValueText(id);
  const v = standoutSell(id);
  return v == null ? null : { main: usd0(v), sub: 'Recorded value', max: v, rk: false };
}
/** Vehicle pages kept out of search (noindex + not in the sitemap) although released.
 *  Patriot Mil-Spec: not listed as a regular car in the in-game Progress menu (Fausto 06.12.2026). */
export const VEHICLE_NOINDEX = new Set<string>(['mammoth-patriot-mil-spec']);
/** Standout pages without any location (checked spot or the game's area hint) stay noindex and out of the sitemap (DEC-0271). */
export const standoutNoindexPaths = (): string[] => standoutPages.filter((s) => !s.locationText && !s.locationArea).map((s) => `/${standoutHref(s)}`);

/** Model name for tight spots (tiles, chips): adds the make when another car shares the model name,
 *  e.g. Pegassi Zorrusso / GranForma Zorrusso (Fausto 20.10., DEC-0145). */
const modelCount = new Map<string, number>();
vehicleOptions.forEach((v) => modelCount.set(v.model, (modelCount.get(v.model) ?? 0) + 1));
export const shortModelName = (v: { make: string; model: string }) => ((modelCount.get(v.model) ?? 0) > 1 ? `${v.make} ${v.model}` : v.model);

// Current measured values per vehicle (price, top speed, reference lap), each
// with its provenance. Missing = not measured yet ("Data pending").
// vehicleValues = stock values (what pages and rankings show first);
// vehicleValuesTuned = fully tuned values, added later (Fausto 2026-10-08).
export const vehicleValues: Record<string, Partial<Record<VehicleValue['metric'], VehicleValue>>> = {};
/** Tuned value sets (Fausto 15.12.2026). The vehicle and standout pages show a Stock | Tuned | Off-road switch
 *  with one button per set that has values for the car. Tuned = track or street racing wheel kit plus all
 *  performance parts, spoiler, exhaust and tires; the off-road tune comes later. COPY: labels/sub lines = Claude placeholders -> Codex. */
export const TUNE_SETS = [
  { key: 'tuned', label: 'Tuned', sub: 'In-game values, fully tuned.' },
  { key: 'tuned-offroad', label: 'Off-road', sub: 'In-game values, fully tuned for off-road.' },
] as const;
export const vehicleValuesByTuning: Record<string, Record<string, Partial<Record<VehicleValue['metric'], VehicleValue>>>> = {};
export const vehicleValuesTuned: Record<string, Partial<Record<VehicleValue['metric'], VehicleValue>>> = (vehicleValuesByTuning.tuned = {});
for (const val of generated.values as VehicleValue[]) {
  const target = val.tuning && val.tuning !== 'stock' ? (vehicleValuesByTuning[val.tuning] ??= {}) : vehicleValues;
  (target[val.vehicle_id] ??= {})[val.metric] = { ...val, value: Number(val.value) };
}

/** Sell values (Fausto 27.11.2026, SELL-VALUE-Analyse-2026-11-27): body condition showed no effect in our
 *  scans; most scans sell for about 27% of the cost to register, some come out unusually low or high
 *  (hidden factor, 01.12.2026: damage, DEC-0266). The site shows one typical value (typicalSell below).
 *  All scans stay in the DB (condition still recorded). */
export const CONDITIONS = ['Top', 'Good', 'Average', 'Poor', 'Scrap'] as const;
export const vehicleSellValues: Record<string, VehicleValue[]> = {};
for (const val of generated.values as VehicleValue[]) {
  if (val.metric !== 'sell_price_gtad' || val.tuning === 'tuned') continue;
  (vehicleSellValues[val.vehicle_id] ??= []).push({ ...val, value: Number(val.value) });
}
/** Scans below this share of the cost to register are left out: most likely damaged cars
 *  (DEC-0266, Fausto 01.12.2026: damage lowers the sell value, body condition does not). No upper
 *  limit: exotic cars can sell for a much higher share (Fausto 01.12.2026). */
export const SELL_MIN_SHARE = 0.20;
/** RK$ values: Randy's one-time offer for a model (marked method 'rk_randy'). Shown only while no
 *  regular scan exists, with an RK$ tag (Fausto 01.12.2026). */
export const isRkSell = (v: VehicleValue) => v.method === 'rk_randy';
const usd0 = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** Typical sell value of a model: the highest regular scan that is not too low (damage only
 *  lowers the value); otherwise Randy's RK$ offer; otherwise null. */
export function typicalSell(id: string): { value: number; rk: boolean } | null {
  const list = vehicleSellValues[id];
  if (!list?.length) return null;
  const reg = vehicleValues[id]?.register_cost_gtad?.value;
  const regular = list.filter((v) => !isRkSell(v) && (!reg || v.value >= reg * SELL_MIN_SHARE)).map((v) => v.value);
  if (regular.length) return { value: Math.max(...regular), rk: false };
  const rk = list.filter(isRkSell).map((v) => v.value);
  return rk.length ? { value: Math.max(...rk), rk: true } : null;
}
export function typicalSellValue(id: string): number | null {
  return typicalSell(id)?.value ?? null;
}
/** Tooltip for the RK$ tag. COPY: Claude placeholder 01.12.2026 (Codex review open). */
export const RK_TITLE = "RK$: Randy’s offer for this model. No qualifying regular sell value is available. A regular sale can pay less."; // Codex 05.12., Fausto 06.12.2026
/** Tile/card text: "$1,000" + "Stolen, not registered". Every base car shows the normal value of an unregistered car (Fausto 02.01.2027, DEC-0315). */
export function sellValueText(id: string): { main: string; sub: string; max: number; rk: boolean } | null {
  const t = typicalSell(id);
  return t == null ? null : { main: usd0(t.value), sub: t.rk ? "Randy's offer" : 'Stolen, not registered', max: t.value, rk: t.rk };
}

/** Sitemap lastmod per vehicle page (04.11.2026): latest of the vehicle row's
 *  updated_at and the measured_at of its current values. Missing (e.g. an older
 *  committed JSON without updated_at) = no lastmod for that page. */
export const vehicleLastmod: Record<string, string> = {};
for (const v of generated.vehicles as GeneratedVehicle[]) {
  if (v.updated_at) vehicleLastmod[v.vehicle_id] = v.updated_at;
}
for (const val of generated.values as VehicleValue[]) {
  if (!val.measured_at) continue;
  const cur = vehicleLastmod[val.vehicle_id];
  if (!cur || new Date(val.measured_at) > new Date(cur)) vehicleLastmod[val.vehicle_id] = val.measured_at;
}

// Fastest accepted Gellhorn lap per car (from public_leaderboard_ranks, fetched
// before the build; empty until real laps exist). Port phase 0, 2026-10-14.
const GELLHORN = 'gellhorn-international-raceway';
const fastestLap = new Map<string, number>();
for (const l of ((generated as { laps?: { track_id: string; vehicle_id: string; lap_time_ms: number }[] }).laps ?? [])) {
  if (l.track_id === GELLHORN) fastestLap.set(l.vehicle_id, Number(l.lap_time_ms));
}
export const fastestGellhornLapMs = (id: string): number | null => fastestLap.get(id) ?? null;

/** Image band motif for class / manufacturer / ranking pages (Fausto 2026-10-14):
 *  the car with the fastest Gellhorn lap among `list` that has a photo; else the
 *  first car with a photo; null = use the garage placeholder image.
 *  Prepared for the redesign, not rendered anywhere yet. */
export function bandVehicle(list: VehicleOption[]): VehicleOption | null {
  const withPhoto = list.filter((v) => v.photo);
  const timed = withPhoto.filter((v) => fastestLap.has(v.id)).sort((a, b) => fastestLap.get(a.id)! - fastestLap.get(b.id)!);
  return timed[0] ?? withPhoto[0] ?? null;
}

// Model families (Fausto 2026-10-08): other members of the same family, any class.
// A family gets its own page from FAMILY_PAGE_MIN models on.
export const FAMILY_PAGE_MIN = 5;
export const familyMembers = (family: string) => vehicleOptions.filter((v) => v.family === family);
export function familyName(family: string): string {
  // Display name = the shared model name of the family's members, e.g. "Dominator".
  const members = familyMembers(family);
  const words = members.map((m) => m.model.split(' ')[0]);
  return words.length ? words.sort((a, b) => a.length - b.length)[0] : family.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}
export const familySlugs = () => [...new Set(vehicleOptions.map((v) => v.family).filter((f): f is string => Boolean(f)))];

// Garage tile order (RS-0049, DEC-0086; changed Fausto 2026-11-24 and 2026-11-29):
//  1. best road rating first (cars without a road rating after all rated cars),
//  2. then vehicles with in-game stats: all five stats, then some, then none,
//  3. then vehicles with a photo,
//  4. then alphabetical by model name.
// Default sort on /cars/ and class/manufacturer pages is the road rating (Off-Road and
// Pickups pages: off-road rating, see GarageTaxonomy). Switch to driver ratings once
// enough cars have enough votes (Fausto 29.11.2026).
// The garage never relies on the order of vehicleOptions in this file.
const STAT_KEYS = ['stat_speed', 'stat_acceleration', 'stat_handling_asphalt', 'stat_handling_offroad', 'stat_strength'] as const;
function statTier(v: VehicleOption): number {
  const r = vehicleValues[v.id];
  const n = r ? STAT_KEYS.filter((k) => r[k]).length : 0;
  return n === STAT_KEYS.length ? 2 : n > 0 ? 1 : 0;
}
const roadRating = (v: VehicleOption): number => Number(vehicleValues[v.id]?.rating_road?.value ?? -1);
export function compareGarageOrder(a: VehicleOption, b: VehicleOption): number {
  return (roadRating(b) - roadRating(a))
    || (statTier(b) - statTier(a))
    || (Number(!!b.photo) - Number(!!a.photo))
    || a.model.localeCompare(b.model, 'en', { numeric: true, sensitivity: 'base' })
    || a.make.localeCompare(b.make, 'en', { sensitivity: 'base' });
}
export const garageOrderedVehicles: VehicleOption[] = [...vehicleOptions].sort(compareGarageOrder);

// Seen in GTA VI material, in-game name NOT verified -> not on the site and
// not in the database (class/seats/drive unknown, nothing to reference it).
// Once Rockstar names it: add it to vehicleOptions with the real name, add
// the DB row, and build the photo from the source file.
// ---------------------------------------------------------------------------
// New stats (RS-0130, Fausto 18.11.2026): home page "Fresh in the database",
// "Stats updated" on the vehicle page, and data-stats-at for the Discord feed
// (the dispatcher posts only once the car page carries the new stats).
// ---------------------------------------------------------------------------
type Stamped = VehicleValue & { created_at?: string | null };
type Previous = { vehicle_id: string; metric: VehicleValue['metric']; tuning?: string | null; value: number; created_at: string };
const stamped = (generated.values as Stamped[]).filter((v) => v.created_at);
const previous = ((generated as { previous?: Previous[] }).previous ?? []);

/** newest created_at of the current values per vehicle (ISO, as the database sent it) */
export const vehicleStatsAt: Record<string, string> = {};
for (const v of stamped) {
  const cur = vehicleStatsAt[v.vehicle_id];
  if (!cur || Date.parse(v.created_at!) > Date.parse(cur)) vehicleStatsAt[v.vehicle_id] = v.created_at!;
}

export interface StatChange { metric: VehicleValue['metric']; tuning: 'stock' | 'tuned'; value: VehicleValue; prev: VehicleValue | null }
export interface StatsUpdate { vehicle: VehicleOption; at: string; changes: StatChange[]; isNew: boolean }
const optById = new Map(vehicleOptions.map((v) => [v.id, v]));
const METRIC_ORDER: VehicleValue['metric'][] = ['top_speed_mph', 'quarter_mile_s', 'register_cost_gtad', 'price_gtad', 'gellhorn_reference_lap_ms', 'sell_price_gtad',
  'stat_speed', 'stat_acceleration', 'stat_handling_asphalt', 'stat_handling_offroad', 'stat_strength', 'rating_road', 'rating_offroad',
  'boost_speed', 'boost_acceleration'];

/** Latest updates, one entry per car (its values from the last 24 h before its newest value), newest first. */
export const statsFeed: StatsUpdate[] = Object.entries(vehicleStatsAt)
  .map(([id, at]) => {
    const vehicle = optById.get(id);
    if (!vehicle?.releaseId) return null; // only officially shown cars have a page worth pointing to
    const from = Date.parse(at) - 24 * 3600e3;
    const changes: StatChange[] = stamped
      .filter((v) => v.vehicle_id === id && Date.parse(v.created_at!) >= from)
      .map((v) => {
        const tuning = v.tuning && v.tuning !== 'stock' ? 'tuned' : 'stock';
        const p = previous.find((x) => x.vehicle_id === id && x.metric === v.metric && (x.tuning ?? 'stock') === tuning
          && Date.parse(x.created_at) < Date.parse(v.created_at!));
        return { metric: v.metric, tuning, value: { ...v, value: Number(v.value) }, prev: p ? { ...v, value: Number(p.value) } : null } as StatChange;
      })
      .sort((a, b) => METRIC_ORDER.indexOf(a.metric) - METRIC_ORDER.indexOf(b.metric) || a.tuning.localeCompare(b.tuning));
    return { vehicle, at, changes, isNew: changes.every((c) => !c.prev) };
  })
  .filter((x): x is StatsUpdate => !!x && x.changes.length > 0)
  .sort((a, b) => Date.parse(b.at) - Date.parse(a.at));

/** automatic counters for the home page (never typed into a text, Fausto 16.11.) */
export const statsTotals = {
  cars: new Set(stamped.filter((v) => optById.get(v.vehicle_id)?.releaseId).map((v) => v.vehicle_id)).size,
  values: stamped.filter((v) => optById.get(v.vehicle_id)?.releaseId).length,
  lastAt: statsFeed[0]?.at ?? null,
};

/** short label of a metric for chips (Codex review 18.11. decided by Fausto; same names in discord-dispatch METRIC_LABEL) */
export const statLabels: Record<VehicleValue['metric'], string> = {
  price_gtad: 'Price', sell_price_gtad: 'Sell value', top_speed_mph: 'Top speed', gellhorn_reference_lap_ms: 'Gellhorn lap', quarter_mile_s: 'Quarter mile',
  stat_speed: 'Speed', stat_acceleration: 'Acceleration', stat_handling_asphalt: 'Asphalt handling', stat_handling_offroad: 'Off-road handling',
  stat_strength: 'Strength', rating_road: 'Road rating', rating_offroad: 'Off-road rating',
  // COPY: Claude placeholder 23.11.2026 (Codex review open). "Cost to register" is the in-game scanner wording.
  register_cost_gtad: 'Cost to register', boost_speed: 'Boost speed', boost_acceleration: 'Boost acceleration',
};

/** GTA VI has no car dealers: cars are stolen and registered (Fausto 23.11.2026, DEC-0247). The money value
 *  shown wherever the site used to show a price is the in-game "Cost to register". price_gtad stays in the
 *  database for a possible purchase price in GTA Online, but nothing displays it. */
export const COST_METRIC = 'register_cost_gtad' as const;
export const COST_LABEL = 'Cost to register'; // COPY: Claude placeholder 23.11.2026 (in-game wording)
export const isMoneyMetric = (m: string) => m.endsWith('_gtad');

export interface UnverifiedVehicle { workingId: string; basedOn: string; photoSource: string; note: string }
export const unverifiedVehicles: UnverifiedVehicle[] = [
  { workingId: "unnamed-kellison-j4-inspired", basedOn: "Kellison J4 (1960s US kit sports car)", photoSource: "Visual/Cars/Kellison J4 Garage.jpg", note: "GTA Wiki lists it as a Kellison J4-inspired car without in-game name or manufacturer (checked 2026-09-30)." },
];

// Display helpers for measured values (RS-0052)
export const valueSourceLabels: Record<VehicleValue['source_type'], string> = {
  in_game: 'In-game', rockstar: 'Rockstar', controlled_test: 'Measured', community: 'Community', derived: 'Calculated',
};
export function formatVehicleValue(v: VehicleValue): string {
  if (v.metric.startsWith('stat_')) return v.value.toFixed(1);
  if (v.metric.startsWith('boost_')) return `+${v.value.toFixed(1)}`;
  if (v.metric.startsWith('rating_')) return String(Math.round(v.value));
  // always "$", never "GTA$" (Fausto 27.11.2026), as on the vehicle pages
  if (isMoneyMetric(v.metric)) return `$${Math.round(v.value).toLocaleString('en-US')}`;
  if (v.metric === 'top_speed_mph') return `${v.value.toFixed(1)} mph`;
  if (v.metric === 'quarter_mile_s') return `${v.value.toFixed(v.source_type === 'derived' ? 1 : 2)} s`;
  const ms = Math.round(v.value); const m = Math.floor(ms / 60000); const s = (ms % 60000) / 1000;
  return `${m}:${s.toFixed(3).padStart(6, '0')}`;
}
/** same as formatVehicleValue, but speeds in both units (DEC-0197; render with set:html) */
export function formatVehicleValueHtml(v: VehicleValue): string {
  if (v.metric === 'top_speed_mph') return speedHtml(v.value, 1, 1);
  return formatVehicleValue(v).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
}

// Makes without a usable logo yet. Their logo file is a transparent placeholder so
// tiles never show a broken image; the vehicle page header hides it.
// GranForma has a placeholder badge by Fausto since 25.11.2026 (not the original logo). A new logo was tried and taken back on 02.01.2027 (Fausto), same for Pegassi.
// Reynolds and BF have improved logos since 02.01.2027 (Fausto), traced to SVG.
// Reynolds added 02.12.2026 (Kit Car from the in-game vehicle menu).
// Classique has its traced logo since 02.12.2026 (Visual/Logos/.../classique.png).
// Mer-Can added 06.12.2026 (Blast, Outlaw); placeholder logo, Fausto has none. HVY got its logo the same day (Visual/Logos/.../HVY-GTAO-Logo.webp).
export const MAKES_WITHOUT_LOGO = new Set(['mer-can']); // piccia + reynolds got real logos (Fausto 04.12.2026), sirius + ascot 02.01.2027

// Ranking pages, "New cars" and model family pages (Fausto 2026-10-08).
// All filled automatically from the database (vehicle_values, vehicles).
// They stay noindex (and out of the sitemap) until the data is good enough:
// a ranking needs RANKING_MIN_ENTRIES measured cars AND RANKING_MIN_COVERAGE of
// the officially revealed cars in its scope; "New cars" needs the research
// (vehicles.previous_games) for NEW_CARS_MIN_COVERAGE of revealed cars; a family
// page needs its own copy (familyCopy). Values: stock only (measure stock first).
// COPY STATUS: Codex texts (2026-10-08), approved by Fausto 2026-10-09.
import { LAP_ANALYZER_INDEXABLE, LAP_ANALYZER_PATH } from './lap-analyzer';
import { STATS_CHART_INDEXABLE, STATS_CHART_PATH } from './stats-chart';
import { vehicleOptions, vehicleValues, vehicleSellValues, typicalSell, fastestGellhornLapMs, COST_METRIC, familySlugs, familyMembers, FAMILY_PAGE_MIN, type VehicleOption, type VehicleValue } from './vehicles';
import { classPages, vehiclesInClass } from './garage-taxonomy';

export const RANKING_MIN_ENTRIES = 5;
export const RANKING_MIN_COVERAGE = 0.6;
export const NEW_CARS_MIN_COVERAGE = 0.8;

const classLabels: Record<string, string> = {
  super: 'Super Cars', sports: 'Sports Cars', muscle: 'Muscle Cars',   coupes: 'Coupes', sedans: 'Sedans', suvs: 'SUVs', 'off-road': 'Off-Road Vehicles', pickups: 'Pickups', vans: 'Vans',
};

export interface RankingDef {
  path: string;              // relative to BASE_URL, e.g. cars/rankings/fastest/
  slug: string;              // URL segment(s) under cars/rankings/
  title: string;             // H1 + browser title
  description: string;       // meta description
  metric: VehicleValue['metric'];
  order: 'asc' | 'desc';
  valueLabel: string;        // table column
  intro: string;
  scope: VehicleOption[];
  classSlug?: string;
  /** ranking group with per-class pages ('fastest', 'best', 'best-off-road', 'quickest'); the root slug */
  group?: string;
}
export interface RankingEntry { vehicle: VehicleOption; value: VehicleValue }

const revealed = (list: VehicleOption[]) => list.filter((v) => v.releaseId);

function def(slug: string, title: string, description: string, metric: RankingDef['metric'], order: RankingDef['order'], valueLabel: string, intro: string, scope: VehicleOption[], classSlug?: string): RankingDef {
  return { path: `cars/rankings/${slug}/`, slug, title, description, metric, order, valueLabel, intro, scope: revealed(scope), classSlug, group: slug.split('/')[0] };
}
/** One ranking for all cars + one per class (same group). */
function grouped(slug: string, metric: RankingDef['metric'], valueLabel: string, all: [string, string, string], perClass: (label: string, lower: string, classSlug: string) => [string, string, string], skip: string[] = []): RankingDef[] {
  return [
    def(slug, all[0], all[1], metric, 'desc', valueLabel, all[2], vehicleOptions),
    ...classPages.filter((c) => !skip.includes(c.slug)).map((c) => {
      const [t, d, i] = perClass(classLabels[c.slug] ?? c.name, codexClass[c.slug] ?? c.name, c.slug);
      return def(`${slug}/${c.slug}`, t, d, metric, 'desc', valueLabel, i, vehiclesInClass(c.slug), c.slug);
    }),
  ];
}

// COPY: Codex 2026-10-08 (Garage-Texte-2026-10-08.md), approved by Fausto 2026-10-09.
const codexClass: Record<string, string> = {
  super: 'Super cars', sports: 'Sports cars', muscle: 'Muscle cars',   coupes: 'Coupes', sedans: 'Sedans', suvs: 'SUVs', 'off-road': 'Off-Road vehicles', pickups: 'Pickups', vans: 'Vans',
};
/** class label inside a sentence: "super cars", "off-road vehicles", but "SUVs" (Codex 30.11.2026) */
const mid = (l: string) => (/SUV/.test(l) ? l : l.toLowerCase());
// COPY (best, best-off-road, quickest, most-valuable): Codex 30.11.2026, decided by Fausto 02.12.2026 (Nr. 13–17).
export const rankings: RankingDef[] = [
  // Fastest = in-game Speed stat (0-10) from the vehicle menu, stock (Fausto 25.11.2026; no measured
  // top speeds yet). URLs/titles stay. COPY: descriptions + intros = Claude placeholders 25.11.2026 -> Codex.
  def('fastest', 'Fastest Cars in GTA 6', 'GTA 6 cars ranked by their Speed stat in the in-game vehicle menu, stock. Every value read in the game.',
    'stat_speed', 'desc', 'Speed', 'GTA VI cars ranked by the Speed stat (0 to 10) shown in the in-game vehicle menu, stock, from highest to lowest. Every value is read in the game.', vehicleOptions),
  ...classPages.map((c) => def(`fastest/${c.slug}`, `Fastest ${classLabels[c.slug] ?? c.name} in GTA 6`, `GTA 6 ${codexClass[c.slug] ?? c.name} ranked by their Speed stat in the in-game vehicle menu, stock.`,
    'stat_speed', 'desc', 'Speed', `${codexClass[c.slug] ?? c.name} ranked by the Speed stat (0 to 10) in the in-game vehicle menu, stock, from highest to lowest.`, vehiclesInClass(c.slug), c.slug)),
  // Road rating, off-road rating, acceleration, sell value (Fausto 27.11.2026).
  // COPY: titles, descriptions + intros = Claude placeholders 27.11.2026 -> Codex (DEC-0088).
  ...grouped('best', 'rating_road', 'Road rating',
    ['Best Cars in GTA 6', 'GTA 6 cars ranked by their stock road rating from the in-game vehicle menu, highest first.',
      'GTA VI cars ranked by their in-game road rating, stock, from highest to lowest. The road rating comes mainly from a car’s Speed, Acceleration and Asphalt Handling.'],
    (label, lower) => [`Best ${label} in GTA 6`, `GTA 6 ${mid(lower)} ranked by their stock road rating from the in-game vehicle menu.`,
      `Compare stock ${mid(lower)} by the road rating shown in GTA VI’s vehicle menu, from highest to lowest.`],
    ['off-road']), // Off-Road class: "best" means off-road rating -> best-off-road/off-road
  ...grouped('best-off-road', 'rating_offroad', 'Off-road rating',
    ['Best Off-Road Cars in GTA 6', 'GTA 6 cars ranked by their stock off-road rating from the in-game vehicle menu, highest first.',
      'Compare stock cars by the off-road rating shown in GTA VI’s vehicle menu, from highest to lowest.'],
    (label, lower, cs) => [cs === 'off-road' ? 'Best Off-Road Vehicles in GTA 6' : `Best Off-Road ${label} in GTA 6`, `GTA 6 ${mid(lower)} ranked by their stock off-road rating from the in-game vehicle menu.`,
      `Compare stock ${mid(lower)} by the off-road rating shown in GTA VI’s vehicle menu, from highest to lowest.`]),
  ...grouped('quickest', 'stat_acceleration', 'Acceleration',
    ['Quickest Cars in GTA 6', 'GTA 6 cars ranked by their stock Acceleration stat (0–10), as shown in the vehicle menu.',
      'Compare the Acceleration stat shown for stock cars in GTA VI’s vehicle menu, from highest to lowest. The scale runs from 0 to 10.'],
    (label, lower) => [`Quickest ${label} in GTA 6`, `GTA 6 ${mid(lower)} ranked by their stock Acceleration stat (0–10) from the vehicle menu.`,
      `Compare stock ${mid(lower)} by the Acceleration stat shown in GTA VI’s vehicle menu, from highest to lowest.`]),
  // Asphalt handling + off-road handling (Fausto 07.12.2026): neither is the same as the two ratings
  // (the ratings mix several stats). Strength left out on purpose: almost every stock car has 3.0.
  // COPY: titles, descriptions + intros = Claude placeholders 07.12.2026 -> Codex (DEC-0088).
  ...grouped('best-handling', 'stat_handling_asphalt', 'Handling',
    ['Best Handling Cars in GTA 6', 'GTA 6 cars ranked by their stock Asphalt Handling stat (0–10) from the in-game vehicle menu, highest first.',
      'Compare the Asphalt Handling stat shown for stock cars in GTA VI’s vehicle menu, from highest to lowest. The scale runs from 0 to 10.'],
    (label, lower) => [`Best Handling ${label} in GTA 6`, `GTA 6 ${mid(lower)} ranked by their stock Asphalt Handling stat (0–10) from the vehicle menu.`,
      `Compare stock ${mid(lower)} by the Asphalt Handling stat shown in GTA VI’s vehicle menu, from highest to lowest.`]),
  ...grouped('best-off-road-handling', 'stat_handling_offroad', 'Off-road handling',
    ['Best Off-Road Handling Cars in GTA 6', 'GTA 6 cars ranked by their stock Off-road Handling stat (0–10) from the in-game vehicle menu, highest first.',
      'Compare the Off-road Handling stat shown for stock cars in GTA VI’s vehicle menu, from highest to lowest. Unlike the off-road rating, this is the handling stat alone.'],
    (label, lower, cs) => [cs === 'off-road' ? 'Off-Road Vehicles: Best Off-Road Handling in GTA 6' : `Best Off-Road Handling ${label} in GTA 6`, `GTA 6 ${mid(lower)} ranked by their stock Off-road Handling stat (0–10) from the vehicle menu.`,
      `Compare stock ${mid(lower)} by the Off-road Handling stat shown in GTA VI’s vehicle menu, from highest to lowest.`]),
  def('most-valuable', 'Most Valuable Cars to Sell in GTA 6', 'GTA 6 cars ranked by what they typically sell for after you steal them, from our in-game scans.',
    'sell_price_gtad', 'desc', 'Sell value', 'GTA VI cars ranked by their highest qualifying regular sell value, from highest to lowest: what a stolen car usually brings in when you sell it. Every value is read in the game.', vehicleOptions),
  // URLs and titles stay (search terms), the value is the in-game cost to register (Fausto 23.11.2026, DEC-0247).
  // COPY: descriptions + intros = Claude placeholders 23.11.2026, Codex review open.
  def('most-expensive', 'Most Expensive Cars in GTA 6', 'GTA 6 has no car dealers: you steal a car and pay to register it. These cars cost the most to register, each value with its source.',
    COST_METRIC, 'desc', 'Cost to register', 'GTA VI has no car dealers. You steal a car and pay to register it, so the cost to register is what a car costs you. Ordered from highest to lowest, each value with its source.', vehicleOptions),
  def('cheapest', 'Cheapest Cars in GTA 6', 'GTA 6 has no car dealers: you steal a car and pay to register it. These cars cost the least to register, each value with its source.',
    COST_METRIC, 'asc', 'Cost to register', 'GTA VI has no car dealers. You steal a car and pay to register it, so the cost to register is what a car costs you. Ordered from lowest to highest, each value with its source.', vehicleOptions),
  // Gellhorn lap = fastest public Time Attack lap per car (Fausto 30.11.2026): there are no controlled
  // reference laps yet, so the ranking showed nothing. Same laps as the public leaderboard (official +
  // provisional, best per car). Title/URL stay (search terms).
  // COPY: description decided by Fausto 02.12.2026 (Nr. 6); intro kept (Nr. 7).
  def('gellhorn-lap', 'Fastest Cars at Gellhorn International Raceway', 'GTA 6 cars ranked by their best Gellhorn lap in the Time Trial. See which car is fastest around Gellhorn International Raceway.',
    'gellhorn_reference_lap_ms', 'asc', 'Gellhorn lap', 'GTA VI cars ranked by the fastest Gellhorn lap set in each car on the Time Attack leaderboard, from quickest to slowest. Laps come from drivers, so a car moves up as faster laps come in.', vehicleOptions),
];

export function rankingEntries(r: RankingDef): RankingEntry[] {
  const out: RankingEntry[] = [];
  for (const v of r.scope) {
    if (r.metric === 'sell_price_gtad') {
      // typical sell value (vehicles.ts typicalSell), not the last scan; Randy's RK$ offers are left
      // out of the ranking (one-time offer, can be higher than a regular sale; Fausto 01.12.2026)
      const t = typicalSell(v.id); const any = vehicleSellValues[v.id]?.[0];
      if (t != null && !t.rk && any) out.push({ vehicle: v, value: { ...any, value: t.value } });
      continue;
    }
    if (r.metric === 'gellhorn_reference_lap_ms') {
      // fastest Time Attack lap of the car (Fausto 30.11.2026), not the empty stock reference lap
      const ms = fastestGellhornLapMs(v.id);
      if (ms != null) out.push({ vehicle: v, value: { vehicle_id: v.id, metric: 'gellhorn_reference_lap_ms', value: ms, source_type: 'community', method: 'time_attack', game_release_id: null, platform: null, measured_at: null, evidence_url: null } });
      continue;
    }
    const val = vehicleValues[v.id]?.[r.metric]; if (val) out.push({ vehicle: v, value: val });
  }
  return out.sort((a, b) => (r.order === 'asc' ? a.value.value - b.value.value : b.value.value - a.value.value));
}
// Manual gate (Fausto 25.11.2026): indexed now, even below RANKING_MIN_COVERAGE (still needs RANKING_MIN_ENTRIES).
// Includes all Fastest class pages (Fausto 25.11.2026, 10:41).
const RANKING_INDEX_FORCED = new Set(['most-expensive', 'cheapest', 'fastest', 'most-valuable']);
/** groups whose per-class pages are indexed from RANKING_MIN_ENTRIES cars (like Fastest, Fausto 25.11./27.11.2026) */
const RANKING_GROUPS_FORCED = new Set(['fastest', 'best', 'best-off-road', 'quickest']);
export function rankingIndexable(r: RankingDef): boolean {
  const n = rankingEntries(r).length;
  if (RANKING_INDEX_FORCED.has(r.slug) || (r.group && RANKING_GROUPS_FORCED.has(r.group))) return n >= RANKING_MIN_ENTRIES;
  return n >= RANKING_MIN_ENTRIES && r.scope.length > 0 && n / r.scope.length >= RANKING_MIN_COVERAGE;
}

// New cars: revealed vehicles whose earlier-titles research says "none".
export const newCars = () => revealed(vehicleOptions).filter((v) => Array.isArray(v.previousGames) && v.previousGames.length === 0);
export function newCarsResearchCoverage(): number {
  const r = revealed(vehicleOptions); return r.length ? r.filter((v) => Array.isArray(v.previousGames)).length / r.length : 0;
}
// Manual gate (Fausto 2026-10-09): keep noindex until Fausto has reviewed the page. Reviewed + enabled 2026-10-20 (Fausto).
export const NEW_CARS_INDEX_ENABLED = true;
// Coverage gate dropped 06.12.2026 (Fausto: all base-game cars are in, the page must be indexed now);
// NEW_CARS_MIN_COVERAGE stays for reference only.
export const newCarsIndexable = () => NEW_CARS_INDEX_ENABLED && newCars().length > 0;

// Family pages: from FAMILY_PAGE_MIN models; indexed once the family has its own copy.
export const familyCopy: Record<string, string[]> = {
  // Codex 2026-10-08, approved 2026-10-09
  dominator: [
    'The Vapid Dominator family brings several generations of Mustang-inspired design to GTA VI. The Dominator, ASP and GTX offer different coupe silhouettes, while the GT adds a convertible body. The Dominator ’67 Buggy takes the name into an off-road variant with raised suspension and oversized tires.',
    'These are separate models within the same family. Their shared name connects the designs; it does not establish equal performance or the same racing class. Top-speed and reference-lap results will allow more detailed comparisons as GTA VI testing progresses.',
  ],
};
// Manual gate (Fausto 2026-10-09): family pages stay noindex until listed here. dominator: 2026-10-20 (Fausto).
export const FAMILY_INDEX_ENABLED = new Set<string>(['dominator']);
// only officially revealed members count and are shown (leak-only vehicles stay off public pages; Codex 08.10.)
export const familyPageSlugs = () => familySlugs().filter((f) => familyMembers(f).filter((v) => v.releaseId).length >= FAMILY_PAGE_MIN);
export const familyIndexable = (f: string) => FAMILY_INDEX_ENABLED.has(f) && Boolean(familyCopy[f]?.length) && familyMembers(f).some((v) => v.releaseId);

/** Paths (relative, with trailing slash) that are noindex because data/copy is missing -> kept out of the sitemap. */
export function dataNoindexPaths(): string[] {
  return [
    ...rankings.filter((r) => !rankingIndexable(r)).map((r) => `/${r.path}`),
    ...(newCarsIndexable() ? [] : ['/cars/new-cars/']),
    ...(STATS_CHART_INDEXABLE ? [] : [`/${STATS_CHART_PATH}`]), // stats chart: out of the sitemap until approved (RS-0137)
    ...(LAP_ANALYZER_INDEXABLE ? [] : [`/${LAP_ANALYZER_PATH}`]), // lap analyzer test page (Fausto 08.12.2026)
    ...familyPageSlugs().filter((f) => !familyIndexable(f)).map((f) => `/cars/families/${f}/`),
  ];
}

// ---- "About this ranking" on class ranking pages (Fausto 03.12.2026, QA: thin class pages) ----
// 2–3 sentences built from the data at every build, below the list: who leads and by how much, where the
// leader lands in a second ranking of the same class, and the class's fastest published Gellhorn lap.
// COPY STATUS: Codex review 05.12.2026 (Klassen-Ranking-Absatz-2026-12-05.md), decided by Fausto 06.12.2026.
const COMPARE_WITH: Partial<Record<VehicleValue['metric'], VehicleValue['metric']>> = {
  stat_speed: 'rating_road', rating_road: 'stat_speed', stat_acceleration: 'stat_speed', rating_offroad: 'rating_road',
};
const METRIC_WORD: Partial<Record<VehicleValue['metric'], string>> = {
  stat_speed: 'Speed', rating_road: 'road rating', stat_acceleration: 'Acceleration', rating_offroad: 'off-road rating', // plain names (Fausto 06.12.2026)
};
const fmtMetric = (m: VehicleValue['metric'], v: number) => (m.startsWith('stat_') ? v.toFixed(1) : String(Math.round(v)));
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const article = (w: string) => (/^[AEIOU]/i.test(w) ? 'an' : 'a');
export interface RankingInsight { lead: string; compare: string | null; lap: { vehicle: VehicleOption; ms: number } | null; classLower: string }
export function rankingInsight(r: RankingDef): RankingInsight | null {
  const om = COMPARE_WITH[r.metric];
  const w = METRIC_WORD[r.metric];
  if (!r.classSlug || !om || !w) return null;
  const e = rankingEntries(r);
  if (e.length < 3) return null;
  const cl = mid(codexClass[r.classSlug] ?? r.classSlug);
  const full = (v: VehicleOption) => `${v.make} ${v.model}`;
  const [a, b, c] = e;
  const val = (x: RankingEntry) => fmtMetric(r.metric, x.value.value);
  const topN = e.filter((x) => x.value.value === a.value.value).length;
  const lead = topN >= 3
    ? `${topN} ${cl} share the top ${w} of ${val(a)}, including the ${full(a.vehicle)} and the ${full(b.vehicle)}.`
    : topN === 2
      ? `The ${full(a.vehicle)} and ${full(b.vehicle)} share the top spot among ${cl} with ${article(w)} ${w} of ${val(a)}.`
      : `The ${full(a.vehicle)} leads the ${cl} with ${article(w)} ${w} of ${val(a)}, ahead of the ${full(b.vehicle)} (${val(b)}) and the ${full(c.vehicle)} (${val(c)}).`;
  // where the leader lands in the second metric (same class, stock values)
  const ow = METRIC_WORD[om]!;
  const verb = om.startsWith('rating_') ? 'rate' : 'score';
  const other = r.scope
    .map((v) => ({ v, x: vehicleValues[v.id]?.[om]?.value }))
    .filter((o): o is { v: VehicleOption; x: number } => o.x != null)
    .sort((p, q) => q.x - p.x);
  const lv = other.find((o) => o.v.id === a.vehicle.id);
  let compare: string | null = null;
  if (lv) {
    const above = other.filter((o) => o.x > lv.x); // strictly higher
    const tied = other.some((o) => o.v.id !== a.vehicle.id && o.x === lv.x);
    const place = `${tied ? 'joint ' : ''}${ordinal(above.length + 1)}`;
    const item = (o: { v: VehicleOption; x: number }) => `the ${o.v.model} (${fmtMetric(om, o.x)})`;
    if (!above.length) compare = `The ${a.vehicle.model} also ${tied ? 'shares the class lead' : 'leads the class'} by ${ow} (${fmtMetric(om, lv.x)}).`;
    else if (above.length <= 2) compare = `By ${ow}, the ${a.vehicle.model} ranks ${place}: ${above.map(item).join(' and ')} ${above.length === 1 ? `${verb}s` : verb} higher.`;
    else compare = `By ${ow}, the ${a.vehicle.model} ranks ${place}: ${above.length} cars ${verb} higher, led by ${item(above[0])}.`;
  }
  // fastest published Gellhorn lap in the class
  let lap: RankingInsight['lap'] = null;
  for (const v of r.scope) { const ms = fastestGellhornLapMs(v.id); if (ms != null && (!lap || ms < lap.ms)) lap = { vehicle: v, ms }; }
  return { lead, compare, lap, classLower: cl };
}

// Gellhorn leaderboard: data model, sample data and renderers (2026-09-26).
//
// One renderer for both worlds: the build renders the SAMPLE data (so the page
// looks right without JS), the browser re-renders the same way with either
// the sample data or -- as soon as at least one real run is published -- the
// live rows from public_leaderboard. Filters (Overall / Vehicle Records,
// driver + vehicle search, All times / Verified only) work on both.
//
// SAMPLE DATA IS FICTIONAL. Drivers, times and crew memberships are invented;
// only garage vehicles are used so every vehicle link resolves. Crews are the house
// crews BCRW/LOWN/VCSR (data/hub.ts HOUSE_CREW_TAGS). Always shown with the
// visible "Sample data" flag.
import { vehicleOptions, standoutOptions, shortModelName } from './vehicles';
import { makeHref, classHref, classSlug } from './garage-taxonomy';
import { taxonomyCopy } from './taxonomy-copy';
import { buildCrews, esc } from './hub';
import { iconTagHtml } from './icons';
import { badgeHtml, type Badge } from './badge';
import generated from './vehicles.generated.json';

export interface LbEntry {
  /** best run of one driver on one vehicle (= one row of public_leaderboard) */
  driver: string;
  driver_id: string;
  /** active (primary) crew; slug/name/id for the crew filter (?crew=<slug>, Fausto 06.11.) */
  crew: LbCrew | null;
  /** ICON role (DEC-0215), set by the live loader */
  icon?: boolean;
  vehicle_id: string;
  make: string;
  model: string;
  /** standout driven on this lap, without the base model name (e.g. "Purple Drank"); vehicle_id/make/model
   *  are always the base model's (DEC-0256, Fausto 01.12.2026) */
  variant?: string | null;
  logo: string | null; // manufacturer logo slug
  lap_time_ms: number;
  entries: number; // published laps of this driver on the track
  verified: boolean;
  video_url: string | null;
  /** nitrous on this lap (null = not given); track limits after the video check (null = not checked).
   *  Only set from public_leaderboard_laps (Fausto 28.11.2026). */
  nitro?: boolean | null;
  tl?: 'respected' | 'violated' | null;
  /** Body parts (bumpers, doors) torn off on this lap, set by a moderator at approval (null = not checked).
   *  Allowed but marked, like track limits (Fausto 04.12.2026). */
  bp?: 'intact' | 'removed' | null;
  /** Fausto 17.12.2026 (DEC-0284): a moderator is checking this lap; it still counts until a decision. */
  ur?: boolean;
  /** Submitted on the current game patch (not on its release day). Fausto 30.11.2026: by submission date, not drive date. */
  curPatch?: boolean;
  /** runs.platform of this lap ('ps5' | 'xbox_series'); one board for both (DEC-0288, Fausto 18.12.2026) */
  platform?: string | null;
}

export interface LbCrew { tag: string; color: string; slug?: string; name?: string; id?: string }

export type LbMode = 'overall' | 'class' | 'make' | 'car';
export interface LbState {
  /** Segment (DEC-0119 + Fausto 17.10.: Overall / By class / By manufacturer / By car) */
  mode: LbMode;
  /** logged-in driver (driver_id) -> own row highlighted, rows around it shown */
  me: string | null;
  vehicle: string | null; // null = Overall (all vehicles), else one vehicle's board
  /** Class filter (class name as in the data, e.g. "Sports"); null = all classes (Fausto 17.10.) */
  cls: string | null;
  /** Manufacturer filter (logo slug, e.g. "grotti"); null = all manufacturers */
  make: string | null;
  qDriver: string;
  /** Crew filter (crew slug), independent of the segment: only members whose active crew it is (Fausto 06.11.) */
  crew: string | null;
  verifiedOnly: boolean;
  /** Filter menu (Fausto 28.11.2026): hide laps with nitrous / with track-limit violations.
   *  Only laps that are known to have them are hidden; "not given" / "not checked" stay. */
  hideNitro: boolean;
  hideTL: boolean;
  /** Fausto 04.12.2026: hide laps with body parts removed (only laps marked 'removed'; not checked stays). */
  hideBP: boolean;
  /** Filter menu (Fausto 30.11.2026): only laps submitted on the current game patch. */
  curPatch: boolean;
  showAll: boolean;
}
export const initialState: LbState = { mode: 'overall', me: null, vehicle: null, cls: null, make: null, qDriver: '', crew: null, verifiedOnly: false, hideNitro: false, hideTL: false, hideBP: false, curPatch: false, showAll: false };

/** Every published lap -> best lap per driver + car after the filters (the best lap can change with them). */
export function bestPerCar(laps: LbEntry[], s: Pick<LbState, 'verifiedOnly' | 'hideNitro' | 'hideTL' | 'hideBP' | 'curPatch'>): LbEntry[] {
  const best = new Map<string, LbEntry>();
  for (const e of laps) {
    if (s.verifiedOnly && !e.verified) continue;
    if (s.hideNitro && e.nitro === true) continue;
    if (s.hideTL && e.tl === 'violated') continue;
    if (s.hideBP && e.bp === 'removed') continue;
    if (s.curPatch && !e.curPatch) continue;
    const k = `${e.driver_id}|${e.vehicle_id}`;
    const cur = best.get(k);
    if (!cur || e.lap_time_ms < cur.lap_time_ms) best.set(k, e);
  }
  return [...best.values()];
}
export const activeFilters = (s: LbState) => Number(s.verifiedOnly) + Number(s.hideNitro) + Number(s.hideTL) + Number(s.hideBP) + Number(s.curPatch);
export const PAGE = 12;

// ---------------------------------------------------------------------------
// Sample data (fictional, deterministic)
// ---------------------------------------------------------------------------
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Garage vehicle + fictional base pace on Gellhorn (ms)
const SAMPLE_VEHICLES: [string, number][] = [
  ['piccia-furia', 84200], ['granforma-zorrusso', 84500], ['truffade-thrax', 84900], ['pegassi-tempesta', 85300],
  ['grotti-itali-rsx', 85900], ['pfister-neon', 86500], ['bravado-banshee', 86800], ['invetero-coquette-d10', 87100],
  ['ubermacht-cypher', 87500], ['annis-elegy-retro-custom', 87900], ['obey-8f-drafter', 88200], ['emperor-sultan', 88900],
  ['benefactor-schafter-s', 89300], ['grotti-cheetah-95', 89600], ['vapid-dominator-asp', 90400], ['karin-futo', 91200],
  ['dinka-blista-compact', 93800],
];
// Sample times carry the house crews (Fausto 19.10.: BCRW, LOWN, VCSR) -- never the
// official site crews (LERA, GRAC) or third-party crews. Old sample slugs map to a tag.
const SAMPLE_CREW_TAG: Record<string, string> = {
  'sample-apex-syndicate': 'VCSR', 'sample-leonida-lap-club': 'VCSR',
  'sample-nordring-crew': 'BCRW', 'sample-gulf-coast-racing': 'BCRW',
  'sample-midnight-meet': 'LOWN', 'sample-vice-drift-union': 'LOWN',
};
/** Crew name/tag for a crew slug from the build data (URL ?crew= before live data is loaded). */
export function crewInfo(slug: string): LbCrew | null {
  const c = buildCrews.find((x) => x.slug === slug);
  return c ? { tag: c.tag, color: c.color, slug: c.slug, name: c.name, id: c.crew_id } : null;
}
const crewBySlug = (slug: string) => {
  const c = buildCrews.find((x) => x.tag === SAMPLE_CREW_TAG[slug]);
  return c ? { tag: c.tag, color: c.color, slug: c.slug, name: c.name, id: c.crew_id } : null;
};
// name, crew slug (or null), skill offset ms
const SAMPLE_DRIVERS: [string, string | null, number][] = [
  ['Racer_01', 'sample-apex-syndicate', 0], ['SpeedyNomad', 'sample-leonida-lap-club', 350], ['CoastalRun', null, 600],
  ['Nightshift', 'sample-midnight-meet', 800], ['LatteBrake', 'sample-nordring-crew', 950], ['ViceRacer', 'sample-apex-syndicate', 1100],
  ['ApexLimit', 'sample-leonida-lap-club', 1250], ['ShadowLine', null, 1400], ['TurnInEarly', 'sample-gulf-coast-racing', 1550],
  ['Hillclimb', 'sample-nordring-crew', 1700], ['SolarFlare', 'sample-vice-drift-union', 1850], ['MintyTires', null, 2000],
  ['KerbHopper', 'sample-apex-syndicate', 2150], ['LateApex', 'sample-leonida-lap-club', 2300], ['RedlineRosa', 'sample-gulf-coast-racing', 2450],
  ['Slipstream_K', null, 2600], ['GhostPedal', 'sample-midnight-meet', 2750], ['TarmacTom', 'sample-nordring-crew', 2900],
  ['NeonDrift', 'sample-vice-drift-union', 3050], ['PitWallPete', null, 3200], ['OceanDriveOG', 'sample-gulf-coast-racing', 3350],
  ['FlatOutFinn', 'sample-nordring-crew', 3500], ['BrakeLate99', null, 3650], ['VelvetClutch', 'sample-vice-drift-union', 3800],
];

function buildSample(): LbEntry[] {
  const r = rng(1601);
  const out: LbEntry[] = [];
  SAMPLE_DRIVERS.forEach(([name, crewSlug, skill], i) => {
    const count = 1 + Math.floor(r() * 4);
    const picked = new Set<number>();
    while (picked.size < count) {
      // bias towards the faster cars, but every car gets drivers
      const idx = Math.floor(Math.pow(r(), 1.4) * SAMPLE_VEHICLES.length);
      picked.add(idx);
    }
    const entries = count + Math.floor(r() * 30);
    for (const idx of picked) {
      const [id, basePace] = SAMPLE_VEHICLES[idx];
      // A sample car can disappear from the database (e.g. DEC-0245): skip it instead of breaking the build.
      const v = vehicleOptions.find((x) => x.id === id);
      if (!v) continue;
      out.push({
        driver: name,
        driver_id: `sample-${i}`,
        crew: crewSlug ? crewBySlug(crewSlug) : null,
        vehicle_id: v.id,
        make: v.make,
        model: v.model,
        logo: v.logoSlug,
        lap_time_ms: basePace + skill + Math.floor(r() * 900),
        entries,
        verified: r() < 0.55,
        video_url: null,
      });
    }
  });
  return out;
}
export const sampleEntries: LbEntry[] = buildSample();

// Real leaderboard rows fetched at build time (scripts/fetch-vehicles.mjs, SEO Fausto 27.11.2026).
// Rendered into the HTML; the browser reloads them live (crew tags, ICON badges come from the live load).
type BoardRow = { platform?: string | null; driver: string; driver_id: string; vehicle_id: string; make: string; model: string; manufacturer_logo_slug: string | null; lap_time_ms: number; track_entries: number; video_verified: boolean; video_url: string | null; variant_name?: string | null };
/** "Purple Drank Emerus" on the Emerus -> "Purple Drank" (standout label next to the base model) */
// "Black Widow Emerus" -> "Black Widow". Names like "Deep Pockets Coquette" on a Coquette D10 stay whole, like "Enforcer Coquette".
// The "Model (Name)" branch only catches old-style names (Fausto 19.12.2026: hidden variants are named like Standouts).
export const variantLabel = (variantName: string | null | undefined, model: string): string | null =>
  !variantName ? null
    : variantName.endsWith(` ${model}`) ? variantName.slice(0, -(model.length + 1))
    : variantName.startsWith(`${model} (`) && variantName.endsWith(')') ? variantName.slice(model.length + 2, -1)
    : variantName;
const boardEntry = (r: BoardRow): LbEntry => ({
  driver: r.driver, driver_id: r.driver_id, crew: null, icon: false,
  vehicle_id: r.vehicle_id, make: r.make, model: r.model, variant: variantLabel(r.variant_name, r.model), logo: r.manufacturer_logo_slug,
  lap_time_ms: Number(r.lap_time_ms), entries: Number(r.track_entries) || 0,
  verified: Boolean(r.video_verified), video_url: r.video_url, platform: r.platform ?? null,
});
const gBoard = (generated as { board?: { all?: BoardRow[]; verified?: BoardRow[] } }).board;
export const buildBoard = { all: (gBoard?.all ?? []).map(boardEntry), verified: (gBoard?.verified ?? []).map(boardEntry) };

// ---------------------------------------------------------------------------
// Ranking + filtering
// ---------------------------------------------------------------------------
const norm = (t: string) => t.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const vehName = (e: { make: string; model: string }) => `${e.make} ${e.model}`;
const byTime = (a: LbEntry, b: LbEntry) => a.lap_time_ms - b.lap_time_ms || a.driver.localeCompare(b.driver);

function matchDriver(e: LbEntry, q: string) {
  return !q || norm(e.driver).includes(q);
}

/** Overall: every driver once, with his fastest vehicle. */
export function overallRows(all: LbEntry[], verifiedOnly: boolean) {
  const best = new Map<string, LbEntry>();
  for (const e of all) {
    if (verifiedOnly && !e.verified) continue;
    const cur = best.get(e.driver_id);
    if (!cur || byTime(e, cur) < 0) best.set(e.driver_id, e);
  }
  return [...best.values()].sort(byTime).map((e, i) => ({ e, rank: i + 1 }));
}
/** One vehicle: every driver's best on that vehicle. */
export function vehicleRows(all: LbEntry[], vehicleId: string, verifiedOnly: boolean) {
  return all.filter((e) => e.vehicle_id === vehicleId && (!verifiedOnly || e.verified)).sort(byTime).map((e, i) => ({ e, rank: i + 1 }));
}
// ---------------------------------------------------------------------------
// Markup (Redesign DEC-0119: grid rows, Car column with class, Gap, P1 pink / own row orange)
// ---------------------------------------------------------------------------
const base = import.meta.env.BASE_URL;
export function lapTime(ms: number) {
  const m = Math.floor(ms / 60000), s = Math.floor((ms % 60000) / 1000), t = ms % 1000;
  return `${m}:${String(s).padStart(2, '0')}.${String(t).padStart(3, '0')}`;
}
const logoUrl = (slug: string | null) => (slug ? `${base}images/logos/${slug}-gta-6-logo.svg` : null);
const inGarage = (id: string) => vehicleOptions.some((v) => v.id === id);
const garageUrl = (id: string) => `${base}cars/vehicles/${encodeURIComponent(id)}/`;
const vById = new Map(vehicleOptions.map((v) => [v.id, v]));

export function logoChip(e: { logo: string | null }, lg = false) {
  const u = logoUrl(e.logo);
  const px = lg ? 48 : 30;
  return u ? `<span class="logo-chip${lg ? ' logo-chip-lg' : ''}"><img src="${u}" alt="" width="${px}" height="${px}" loading="lazy" /></span>` : '<span class="logo-chip"></span>';
}
/** Car cell: logo + "Make Model" (link to the car page) + class underneath. */
/** Platform of the lap as a small grey text chip (no logos, DEC-0288). */
export function pfChip(e: LbEntry, inline = false): string {
  const t = e.platform === 'xbox_series' ? ['XBOX', 'XB', 'Xbox Series X|S'] : e.platform === 'ps5' ? ['PS5', 'PS', 'PlayStation 5'] : null;
  // inline = copy inside the car/driver cell for phones; desktop shows its own column (Fausto 18.12.: own column, centred)
  return t ? `<span class="pf${inline ? ' pf-m' : ''}" title="Driven on ${t[2]}"${inline ? ' aria-hidden="true"' : ''}>${t[1]}</span>` : '';   // PS / XB everywhere, full name as tooltip (Fausto 18.12.: same width, clear enough)
}
function carCell(e: LbEntry, cls: string | null) {
  const v = vById.get(e.vehicle_id);
  const klass = cls && v?.classes.includes(cls) ? cls : v?.classes[0] ?? '';
  const name = `${esc(e.make)} ${esc(e.model)}`;
  const nm = (inGarage(e.vehicle_id) ? `<a href="${garageUrl(e.vehicle_id)}">${name}</a>` : `<span>${name}</span>`)
    + (e.variant ? ` <span class="var">(${esc(e.variant)})</span>` : '');
  return `<span class="car" role="cell">${logoChip(e)}<span class="nm"><b>${nm}</b>${klass ? `<small>${esc(klass)}</small>` : ''}</span>${pfChip(e, true)}</span>`;
}
// Car view (Fausto 19.12.2026): the car column becomes "Variant" as soon as one lap in this car was driven in a
// standout or hidden variant; regular laps read "Stock". Without variants the view stays as it was.
function variantCell(e: LbEntry) {
  const nm = e.variant ? esc(e.variant) : '<span class="var">Standard</span>';
  return `<span class="car vc" role="cell"><span class="nm"><b>${nm}</b></span>${pfChip(e, true)}</span>`;
}
function crewTag(c: LbEntry['crew']) {
  if (!c || !/^#[0-9a-fA-F]{6}$/.test(c.color)) return '';
  return `<a class="crew-tag crew-tag-sm lb-crew-tag" rel="nofollow" style="--crew-color:${c.color}" href="${base}community/crews/?q=${encodeURIComponent(c.tag)}" title="Crew ${esc(c.tag)}">${esc(c.tag)}</a>`;
}
const CHECK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
// Under review in the status column: the mark of circle-alert without the circle, on a round tint like the check (Fausto 18.12.)
const MARK = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v9"/><path d="M12 19.5h.01"/></svg>';
const PLAY = '<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>';
function statusCell(e: LbEntry) {
  // Under review is a status of the lap (Fausto 18.12.2026, replaces the amber icon in front of the time from DEC-0284)
  if (e.ur === true) return `<span class="st ur" role="cell" title="Under review: a moderator is checking this lap"><i>${MARK}</i><span class="st-t">Under review</span></span>`;
  return e.verified
    ? `<span class="st ok" role="cell" title="Video verified"><i>${CHECK}</i><span class="st-t">Video verified</span></span>`
    : '<span class="st no" role="cell" title="Not video verified"><i></i><span class="st-t">Not video verified</span></span>';
}
function videoCell(e: LbEntry, sample: boolean) {
  if (e.verified && e.video_url && /^https:\/\//.test(e.video_url)) return `<a class="vd lr-noext" href="${esc(e.video_url)}" target="_blank" rel="noopener" aria-label="Watch ${esc(e.driver)}'s lap">${PLAY}<span class="vd-t">Watch</span></a>`;
  if (e.verified && sample) return `<span class="vd is-off" title="Sample data — no real video">${PLAY}<span class="vd-t">Watch</span></span>`;
  return '<span class="vd x" aria-label="No video">—</span>';
}
// Lap flags (Fausto 28.11.2026): neutral grey marks, no judgement -- Lucide zap + traffic-cone.
const ZAP = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/></svg>';
const CONE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16.05 10.966a5 2.5 0 0 1-8.1 0"/><path d="m16.923 14.049 4.48 2.04a1 1 0 0 1 .001 1.831l-8.574 3.9a2 2 0 0 1-1.66 0l-8.574-3.91a1 1 0 0 1 0-1.83l4.484-2.04"/><path d="M16.949 14.14a5 2.5 0 1 1-9.9 0L10.063 3.5a2 2 0 0 1 3.874 0z"/><path d="M9.194 6.57a5 2.5 0 0 0 5.61 0"/></svg>';
// Body parts removed (Fausto 04.12.2026): Lucide wrench.
const WRENCH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.106-3.105c.32-.322.863-.22.983.218a6 6 0 0 1-8.259 7.057l-7.91 7.91a1 1 0 0 1-2.999-3l7.91-7.91a6 6 0 0 1 7.057-8.259c.438.12.54.662.219.984z"/></svg>';
// Under review (Fausto 17.12.2026, DEC-0284): Lucide circle-alert, amber so it stands out from the neutral marks.
const ALERT = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>';
// COPY: Claude placeholder 28.11.2026 / 17.12.2026 (tooltips), Codex review pending.
export const NITRO_ICON = ZAP, TL_ICON = CONE, BP_ICON = WRENCH, UR_ICON = ALERT;
function lapFlags(e: LbEntry) {
  const f = (e.nitro === true ? `<i class="lf" title="Nitrous used">${ZAP}<span class="sr-only">Nitrous used</span></i>` : '')
    + (e.tl === 'violated' ? `<i class="lf" title="Track limits exceeded">${CONE}<span class="sr-only">Track limits exceeded</span></i>` : '')
    + (e.bp === 'removed' ? `<i class="lf" title="Parts removed">${WRENCH}<span class="sr-only">Parts removed</span></i>` : '');
  return f ? `<span class="lfs">${f}</span>` : '';
}
const empty = (text: string) => `<div class="tr lb-empty" role="row"><span role="cell">${text}</span></div>`;

/** Crews with at least one lap in the data (crew picker): crew + number of drivers, most drivers first. */
export function crewsWithLaps(all: LbEntry[]): { crew: LbCrew; drivers: number }[] {
  const m = new Map<string, { crew: LbCrew; ids: Set<string> }>();
  for (const e of all) {
    if (!e.crew?.slug) continue;
    const cur = m.get(e.crew.slug) ?? { crew: e.crew, ids: new Set<string>() };
    cur.ids.add(e.driver_id); m.set(e.crew.slug, cur);
  }
  return [...m.values()].map((x) => ({ crew: x.crew, drivers: x.ids.size }))
    .sort((a, b) => b.drivers - a.drivers || (a.crew.name ?? a.crew.tag).localeCompare(b.crew.name ?? b.crew.tag));
}
export function crewTagHtml(c: LbCrew) {
  return /^#[0-9a-fA-F]{6}$/.test(c.color) ? `<span class="crew-tag crew-tag-sm" style="--crew-color:${c.color}">${esc(c.tag)}</span>` : `<span class="crew-tag crew-tag-sm">${esc(c.tag)}</span>`;
}

/** Does a vehicle id pass the class / manufacturer filters? */
export function inFilter(id: string, logo: string | null, s: Pick<LbState, 'cls' | 'make'>): boolean {
  const v = vById.get(id);
  if (s.cls && !(v?.classes ?? []).includes(s.cls)) return false;
  if (s.make && (v?.logoSlug ?? logo) !== s.make) return false;
  return true;
}
/** Classes (mockup order first) and manufacturers of the garage vehicles. */
const CLASS_ORDER = ['Super', 'Sports', 'Muscle', 'Coupes', 'Sedans', 'SUVs', 'Off-Road', 'Pickups', 'Vans']; // in-game vehicle types (DEC-0253)
const allClasses = [...new Set(vehicleOptions.flatMap((v) => v.classes))];
export const lbClasses = [...CLASS_ORDER.filter((c) => allClasses.includes(c)), ...allClasses.filter((c) => !CLASS_ORDER.includes(c)).sort()];
export const lbMakes = [...new Map(vehicleOptions.map((v) => [v.logoSlug, v.make])).entries()].sort((a, b) => a[1].localeCompare(b[1]));
const classLabel = (c: string) => taxonomyCopy[classSlug(c)]?.h1 ?? c;
const makeName = (slug: string) => lbMakes.find(([k]) => k === slug)?.[1] ?? slug;

/** Class chips (no counts, active = white). */
export function classChipsHtml(s: LbState): string {
  const chip = (val: string, label: string) => `<button type="button" class="chip-c${(s.cls ?? '') === val ? ' on' : ''}" data-cls="${esc(val)}" aria-pressed="${(s.cls ?? '') === val}">${esc(label)}</button>`;
  return chip('', 'All classes') + lbClasses.map((c) => chip(c, c)).join('');
}
export function makeSelectHtml(s: LbState): string {
  return `<option value=""${s.make ? '' : ' selected'}>Choose a manufacturer</option>` + lbMakes.map(([slug, name]) => `<option value="${esc(slug)}"${s.make === slug ? ' selected' : ''}>${esc(name)}</option>`).join('');
}

/** Search field (Fausto 07.12.2026): besides driver names it finds cars (make, model, other names, standout
 *  names) and manufacturers and offers their boards as suggestions; cars without a lap say so instead of
 *  leaving an empty result. Runs on the data already loaded (no extra request). */
export interface LbSearchHits { makes: { slug: string; name: string; drivers: number }[]; cars: { id: string; name: string; drivers: number; via?: string }[] }
const SG_MAKES = 3, SG_CARS = 6;
export function searchHits(all: LbEntry[], s: LbState): LbSearchHits {
  const q = norm(s.qDriver);
  if (q.length < 2) return { makes: [], cars: [] };
  const words = q.split(/\s+/).filter(Boolean);
  const hit = (t: string) => { const n = norm(t); return words.every((w) => n.includes(w)); };
  const driversBy = (key: (e: LbEntry) => string | null) => {
    const m = new Map<string, Set<string>>();
    for (const e of all) { const k = key(e); if (k) (m.get(k) ?? m.set(k, new Set()).get(k)!).add(e.driver_id); }
    return m;
  };
  const byMake = driversBy((e) => e.logo), byCar = driversBy((e) => e.vehicle_id);
  const makes = lbMakes.filter(([, name]) => hit(name))
    .map(([slug, name]) => ({ slug, name, drivers: byMake.get(slug)?.size ?? 0 }))
    .sort((a, b) => b.drivers - a.drivers || a.name.localeCompare(b.name)).slice(0, SG_MAKES);
  const cars = new Map<string, { id: string; name: string; drivers: number; via?: string }>();
  for (const v of vehicleOptions) {
    if (hit(`${v.make} ${v.model} ${(v.otherNames ?? []).join(' ')}`)) cars.set(v.id, { id: v.id, name: `${v.make} ${v.model}`, drivers: byCar.get(v.id)?.size ?? 0 });
  }
  // standouts: their laps sit under the base car (DEC-0256), so the suggestion opens the base car's board
  for (const so of standoutOptions) {
    const b = vById.get(so.baseId);
    if (!b || cars.has(b.id) || !hit(so.model)) continue;
    cars.set(b.id, { id: b.id, name: `${b.make} ${b.model}`, drivers: byCar.get(b.id)?.size ?? 0, via: so.model });
  }
  // Cars without a lap only when no matching car has one ("furia" -> say so; "albany" -> just the cars with laps)
  let list = [...cars.values()];
  if (list.some((c) => c.drivers)) list = list.filter((c) => c.drivers);
  return { makes, cars: list.sort((a, b) => b.drivers - a.drivers || a.name.localeCompare(b.name)).slice(0, SG_CARS) };
}
/** Suggestion chips under the search field (empty string = nothing to suggest). */
export function searchSuggestHtml(h: LbSearchHits, s: LbState): string {
  if (!h.makes.length && !h.cars.length) return '';
  const n = (d: number) => `${d} driver${d === 1 ? '' : 's'}`;
  const make = (m: LbSearchHits['makes'][number]) => m.drivers
    ? `<button type="button" class="lb-sg-i" data-sg-make="${esc(m.slug)}">${logoChip({ logo: m.slug })}<span><b>All ${esc(m.name)} cars</b><small>${n(m.drivers)}</small></span></button>` : '';
  const car = (c: LbSearchHits['cars'][number]) => c.drivers
    ? (s.mode === 'car' && s.vehicle === c.id ? '' : `<button type="button" class="lb-sg-i" data-sg-car="${esc(c.id)}">${logoChip({ logo: vById.get(c.id)?.logoSlug ?? null })}<span><b>${esc(c.name)}</b><small>${c.via ? `${esc(c.via)} · ` : ''}${n(c.drivers)}</small></span></button>`)
    : `<a class="lb-sg-i is-none" href="${base}time-attack/submit/">${logoChip({ logo: vById.get(c.id)?.logoSlug ?? null })}<span><b>${esc(c.name)}</b><small>No laps yet · Be the first →</small></span></a>`;
  const items = [...h.makes.map(make), ...h.cars.map(car)].filter(Boolean).join('');
  return items ? `<p class="lb-sg-h">Cars and manufacturers</p><div class="lb-sg-l">${items}</div>` : '';
}

export interface Rendered { body: string; context: string; more: string; meta: string; hasMe: boolean; varCol?: boolean }

type Ranked = { e: LbEntry; rank: number; ov?: number }[];
/** Rows to show: Top 12; logged in and further down -> the driver ahead, own row, the driver behind
 *  (break only when they don't follow on from the Top 12, DEC-0119). */
function pick(rows: Ranked, s: LbState, searching: boolean): { list: Ranked; breakBefore: number | null } {
  if (s.showAll || searching) return { list: rows, breakBefore: null };
  const top = rows.slice(0, PAGE);
  const mi = s.me ? rows.findIndex(({ e }) => e.driver_id === s.me) : -1;
  if (mi < PAGE) return { list: top, breakBefore: null };
  const from = mi - 1, to = Math.min(rows.length, mi + 2);
  if (from <= PAGE) return { list: rows.slice(0, to), breakBefore: null };
  return { list: [...top, ...rows.slice(from, to)], breakBefore: rows[from].rank };
}

export function render(all: LbEntry[], s: LbState, sample: boolean, badges?: Map<string, Badge>): Rendered {
  const qd = norm(s.qDriver);
  const vf = activeFilters(s) ? 'matching ' : '';
  const driverCount = new Set(all.map((e) => e.driver_id)).size;
  const laps = [...new Map(all.map((e) => [e.driver_id, e.entries])).values()].reduce((a, b) => a + b, 0);
  const meta = `Best lap per driver · Gellhorn Raceway Time Trial · PS5 + Xbox · ${driverCount} driver${driverCount === 1 ? '' : 's'} · ${laps} accepted lap${laps === 1 ? '' : 's'}`;

  let ranked: Ranked;
  let context = '';
  // context pieces (so the crew filter can join any view)
  let cxLogo = '', cxKicker = '', cxTitle = '', cxLink = '';
  const carCol = !s.vehicle;
  if (s.vehicle) {
    const g = vById.get(s.vehicle);
    const v = all.find((e) => e.vehicle_id === s.vehicle) ?? (g ? ({ make: g.make, model: g.model, logo: g.logoSlug, vehicle_id: g.id } as LbEntry) : null);
    ranked = vehicleRows(all, s.vehicle, s.verifiedOnly);
    const name = v ? `${esc(v.make)} ${esc(v.model)}` : 'Unknown car';
    cxLogo = v ? logoChip(v, true) : ''; cxKicker = 'Car leaderboard'; cxTitle = name;
    cxLink = v && inGarage(v.vehicle_id) ? `<a class="lb-context-link" href="${garageUrl(v.vehicle_id)}">Open the car page →</a>` : '';
  } else {
    const filtered = s.cls || s.make;
    ranked = overallRows(filtered ? all.filter((e) => inFilter(e.vehicle_id, e.logo, s)) : all, s.verifiedOnly);
    if (filtered) {
      const title = s.make && s.cls ? `${esc(makeName(s.make))} · ${esc(classLabel(s.cls))}` : s.make ? `${esc(makeName(s.make))} Cars` : esc(classLabel(s.cls!));
      const kicker = s.make && s.cls ? 'Manufacturer + class leaderboard' : s.make ? 'Manufacturer leaderboard' : 'Class leaderboard';
      const page = s.make && !s.cls ? makeHref({ logoSlug: s.make }) : s.cls && !s.make ? classHref(s.cls) : null;
      cxLogo = s.make ? logoChip({ logo: s.make }, true) : ''; cxKicker = kicker; cxTitle = title;
      cxLink = page ? `<a class="lb-context-link" href="${base}${page}">Open in Cars →</a>` : '';
    }
  }
  if (s.crew) {
    // Crew filter: same board, only members of this crew; crew rank first, overall rank small (ov)
    ranked = ranked.filter(({ e }) => e.crew?.slug === s.crew).map(({ e, rank }, i) => ({ e, rank: i + 1, ov: rank }));
    const c = all.find((e) => e.crew?.slug === s.crew)?.crew ?? crewInfo(s.crew);
    const cname = c ? `${esc(c.name ?? c.tag)} ${crewTagHtml(c)}` : esc(s.crew);
    cxKicker = cxKicker ? `${cxKicker} · Crew` : 'Crew leaderboard';
    cxTitle = cxTitle ? `${cxTitle} · ${cname}` : cname;
    cxLink = `<span class="lb-context-links">${cxLink}<a class="lb-context-link" href="${base}community/crews/${c?.id ? `#crew-${esc(c.id)}` : ''}">Crew →</a><button type="button" class="lb-context-x" data-crew-clear aria-label="Show all crews">×</button></span>`;
  }
  if (cxKicker) {
    const n = `${ranked.length} driver${ranked.length === 1 ? '' : 's'}`;
    const hint = s.crew ? ' · small number = rank among all drivers' : '';
    context = `<div class="lb-context"><div class="lb-context-title">${cxLogo}<div><p class="lb-context-kicker">${cxKicker} · ${n}${hint}</p><h3>${cxTitle}</h3></div></div>${cxLink}</div>`;
  }
  const rows = ranked.filter(({ e }) => matchDriver(e, qd));
  const varCol = !carCol && ranked.some(({ e }) => Boolean(e.variant));
  const { list, breakBefore } = pick(rows, s, Boolean(qd));
  const best = ranked[0]?.e.lap_time_ms ?? 0;
  let hasMe = false;
  const body = list.length
    ? list.map(({ e, rank, ov }) => {
      const me = Boolean(s.me && e.driver_id === s.me);
      if (me) hasMe = true;
      const cls = ['tr', rank === 1 ? 'first' : '', me ? 'me' : '', rank === breakBefore ? 'brk' : ''].filter(Boolean).join(' ');
      const gp = e.lap_time_ms === best ? '' : `+${((e.lap_time_ms - best) / 1000).toFixed(3)}`;
      return `<div class="${cls}" role="row"${me ? ' id="lb-me"' : ''}><span class="rk" role="cell">${rank}${ov ? `<small title="#${ov} overall">#${ov}</small>` : ''}</span><span class="dr" role="cell">${badgeHtml(badges?.get(e.driver_id))}<span class="n">${esc(e.driver)}</span>${iconTagHtml(e.icon)}${crewTag(e.crew)}${me ? '<span class="you">YOU</span>' : ''}${carCol || varCol ? '' : pfChip(e, true)}</span>${carCol ? carCell(e, s.cls) : varCol ? variantCell(e) : ''}<span class="pfc" role="cell">${pfChip(e)}</span><span class="mt"><span class="gp" role="cell">${gp}</span>${statusCell(e)}${videoCell(e, sample)}</span><span class="tm" role="cell">${lapFlags(e)}${lapTime(e.lap_time_ms)}</span></div>`;
    }).join('')
    : empty(ranked.length ? (searchHits(all, s).cars.length || searchHits(all, s).makes.length ? 'No driver with that name. Pick a car or manufacturer above.' : 'No driver, car or manufacturer matches your search.') : s.crew ? `No ${vf}times from this crew in this selection yet.` : s.vehicle || s.cls || s.make ? `No ${vf}times in this selection yet. <a href="${base}time-attack/submit/">Be the first — submit a lap</a>.` : `No ${vf}times yet.`);
  const shownCount = list.length;
  const more = !qd && !s.showAll && shownCount < rows.length ? `<button type="button" class="btn btn-s lb-more-btn" data-lb-more>Show all ${rows.length} ${vf}drivers</button>` : '';
  return { body, context, more, meta, hasMe, varCol };
}

/** Header row (Car column only when the table spans several cars; Variant in the car view when a variant was driven). */
export function headHtml(carCol: boolean, varCol = false): string {
  return `<div class="tr h" role="row"><span role="columnheader">#</span><span role="columnheader">Driver</span>${carCol ? '<span role="columnheader">Car</span>' : varCol ? '<span role="columnheader">Variant</span>' : ''}<span class="pfc" role="columnheader"><span class="sr-only">Platform</span></span><span class="mt"><span class="gp" role="columnheader">Gap</span><span role="columnheader">Status</span><span class="vd-h" role="columnheader">Video</span></span><span class="tm" role="columnheader">Lap time</span></div>`;
}

/** Car dropdown ("By car"): every garage car grouped by class, with the number of drivers. */
export function vehicleSelectHtml(all: LbEntry[], s: LbState): string {
  const count = new Map<string, number>();
  for (const e of all) if (!s.verifiedOnly || e.verified) count.set(e.vehicle_id, (count.get(e.vehicle_id) ?? 0) + 1);
  const groups = new Map<string, typeof vehicleOptions>();
  for (const v of vehicleOptions) {
    const c = v.classes[0] ?? 'Other';
    if (!groups.has(c)) groups.set(c, []);
    groups.get(c)!.push(v);
  }
  const opt = (v: (typeof vehicleOptions)[number]) => {
    const n = count.get(v.id) ?? 0;
    return `<option value="${esc(v.id)}"${s.vehicle === v.id ? ' selected' : ''}>${esc(v.make)} ${esc(v.model)}${n ? ` (${n})` : ''}</option>`;
  };
  const order = (c: string) => (lbClasses.indexOf(c) < 0 ? 99 : lbClasses.indexOf(c));
  const sorted = [...groups.entries()].sort((a, b) => order(a[0]) - order(b[0]));
  return `<option value=""${s.vehicle ? '' : ' selected'}>Choose a car</option>`
    + sorted.map(([c, vs]) => `<optgroup label="${esc(c)}">${vs.sort((a, b) => `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`)).map(opt).join('')}</optgroup>`).join('');
}

/** "No lap yet in these cars": garage cars without any lap. Six picks spread over the classes
 *  (officially shown cars first), plus the full list for "All N cars without a lap". */
export function noLapCars(all: LbEntry[]) {
  const withLap = new Set(all.map((e) => e.vehicle_id));
  const none = vehicleOptions.filter((v) => !withLap.has(v.id));
  const pool = [...none].sort((a, b) => Number(Boolean(b.releaseId)) - Number(Boolean(a.releaseId)) || Number(Boolean(b.photo)) - Number(Boolean(a.photo)));
  const picks: typeof vehicleOptions = [];
  for (let round = 0; picks.length < 6 && round < 20; round++) {
    for (const c of lbClasses) {
      const hit = pool.filter((v) => v.classes[0] === c && !picks.includes(v))[0];
      if (hit && picks.length < 6) picks.push(hit);
    }
    if (!pool.some((v) => !picks.includes(v))) break;
  }
  const item = (v: (typeof vehicleOptions)[number]) => `<a href="${garageUrl(v.id)}" title="${esc(v.make)} ${esc(v.model)}">${logoChip({ logo: v.logoSlug })}<span class="t"><b>${esc(shortModelName(v))}</b><small>Set a time →</small></span></a>`;
  const rest = none.filter((v) => !picks.includes(v)).sort((a, b) => `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`));
  return { count: none.length, picks: picks.map(item).join(''), rest: rest.map(item).join('') };
}

/** Hero tile + track facts: verified record, drivers, laps, cars with a lap. */
export function trackStats(all: LbEntry[], verified: LbEntry[]) {
  const rec = [...verified].filter((e) => e.verified).sort(byTime)[0] ?? null;
  const drivers = new Set(all.map((e) => e.driver_id)).size;
  const laps = [...new Map(all.map((e) => [e.driver_id, e.entries])).values()].reduce((a, b) => a + b, 0);
  const cars = new Set(all.map((e) => e.vehicle_id)).size;
  return { rec, drivers, laps, cars };
}
export function recordWhoHtml(rec: LbEntry | null, badges?: Map<string, Badge>): string {
  if (!rec) return '<span>No video-verified lap yet</span>';
  // Watch link for the record lap (Fausto 27.11.2026): plain link, no embedded player.
  const vd = rec.video_url && /^https:\/\//.test(rec.video_url) ? `<a class="rec-vd lr-noext" href="${esc(rec.video_url)}" target="_blank" rel="noopener"><svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>Watch the record lap</a>` : '';
  return `${badgeHtml(badges?.get(rec.driver_id), 24)}<b>${esc(rec.driver)}</b>${iconTagHtml(rec.icon)}${crewTag(rec.crew)}<span>in ${esc(rec.make)} ${esc(rec.model)}</span>${vd}`;
}

/** Game patches (public.game_patches). A lap counts for a patch from the day after its release:
 *  on the release day itself it is unclear which version was played (same rule as game_patch_at()). */
export interface GamePatch { version: string; released_on: string }
export function currentPatch(patches: GamePatch[]): GamePatch | null {
  return [...patches].sort((a, b) => b.released_on.localeCompare(a.released_on))[0] ?? null;
}
export const onPatch = (submittedAt: string | null | undefined, p: GamePatch | null): boolean =>
  Boolean(p && submittedAt && submittedAt.slice(0, 10) > p.released_on);

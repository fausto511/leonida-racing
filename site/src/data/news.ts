// Home "What's new" (RS-0141, DEC-0278, Fausto 13.12.2026). Replaces "Fresh in the database".
// One big main story on the left, three smaller items on the right.
// - Main story: always the running Time Attack season (Fausto 14.12.2026; video is no main story any more).
// - Right column: our newest YouTube video first (from the playlist, with its YouTube thumbnail), then two slots
//   rotating per page load among: newest record, database update, season champion,
//   new car, newest Labs test. Always the newest item of each kind, no age limit. No champion -> no champion item.
// - Guide updates are left out (mostly small changes); events and crews only with GTA Online.
// Everything is computed at build time (data from fetch-vehicles.mjs); the browser only picks and shows relative dates.
// COPY STATUS: Claude placeholders 13.12.2026 -> Codex review (DEC-0088).
import generated from './vehicles.generated.json';
import { vehicleOptions, standoutsByBase, statsFeed, statsTotals } from './vehicles';
import { buildSeasons, liveSeason, etDate } from './seasons';
import { lapTime } from './leaderboard';
import { LAB_PUBLISHED } from './labs';

const base = import.meta.env.BASE_URL;
export type NewsKind = 'season' | 'video' | 'record' | 'database' | 'champion' | 'newcar' | 'labs';
export interface NewsItem {
  kind: NewsKind;
  label: string;          // kicker, e.g. "Track record"
  title: string;          // headline
  imgPos?: string;        // CSS object-position of the picture (default 50% 40%)
  text: string;           // one line under the headline
  href: string;
  external?: boolean;
  at: string | null;      // ISO date for "2 days ago"; null = no date shown
  img: string | null;     // path below public/ (photo)
  logos?: string[];       // logo slugs when there is no photo (database / new car)
  play?: boolean;         // video
}

const vById = new Map(vehicleOptions.map((v) => [v.id, v]));
const photo = (id: string) => (vById.get(id)?.photo ? `images/vehicles/${id}-1280.webp` : null);
/** Photo of the car actually driven: the standout's own photo when the lap was set in one (Fausto 14.12.), else the base car's. */
const carPhoto = (id: string, variant?: string | null) => {
  const so = variant ? (standoutsByBase[id] ?? []).find((x) => x.model === variant) : undefined;
  return so?.photo ? `images/vehicles/${so.id}-1280.webp` : photo(id);
};
const carName = (id: string, make: string, model: string) => `${make} ${model}`;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;
const names = (list: string[]) => list.length <= 3 ? list.join(', ').replace(/, ([^,]*)$/, ' and $1') : `${list.slice(0, 3).join(', ')} and ${list.length - 3} more`;

// ---- main topics ----
const season = liveSeason(buildSeasons.list);
// Own picture per season (Fausto), with the crop for the flat home lead; other seasons use the Gellhorn paddock photo.
const SEASON_IMG: Record<number, { img: string; pos: string }> = {
  1: { img: 'images/seasons/season-1-1280.webp', pos: '50% 63%' }, // cars sit at 38-75 % of the height (Fausto 14.12.)
};
const seasonImg = season ? (SEASON_IMG[season.season_no] ?? { img: 'images/gellhorn-supercars-paddock-1280.webp', pos: '50% 40%' }) : null;
const seasonItem: NewsItem | null = season ? {
  kind: 'season', label: 'Time Attack Season',
  title: `Season ${season.season_no} is on: ${season.vehicle_class} class at Gellhorn`, // no "only": all other laps still count (Fausto 14.12.)
  text: `Fastest video-verified ${season.vehicle_class} lap at Gellhorn takes the title. Ends ${etDate(season.ends_at)}.`,
  href: `${base}time-attack/seasons/`, at: season.starts_at, img: seasonImg!.img, imgPos: seasonImg!.pos,
} : null;

const yt = (generated as { news?: { video?: { id: string; title: string; url: string; published: string; image: string } | null } }).news?.video ?? null;
const videoItem: NewsItem | null = yt ? {
  kind: 'video', label: 'New video', title: yt.title, text: 'On our YouTube channel.',
  href: yt.url, external: true, at: yt.published, img: yt.image, play: true,
} : null;

// ---- rotating items ----
// Newest record: the car whose best video-verified lap was submitted last; "track record" if it is also the fastest overall.
const genVerified = ((generated as { board?: { verified?: { vehicle_id: string; driver: string; lap_time_ms: number; submitted_at?: string; make: string; model: string; variant_name?: string | null }[] } }).board?.verified ?? []);
const bestPerCar = new Map<string, (typeof genVerified)[number]>();
for (const r of genVerified) { const c = bestPerCar.get(r.vehicle_id); if (!c || r.lap_time_ms < c.lap_time_ms) bestPerCar.set(r.vehicle_id, r); }
const newestRecord = [...bestPerCar.values()].filter((r) => r.submitted_at).sort((a, b) => Date.parse(b.submitted_at!) - Date.parse(a.submitted_at!))[0] ?? null;
const overallMs = genVerified.reduce((m, r) => Math.min(m, r.lap_time_ms), Infinity);
const recordItem: NewsItem | null = newestRecord ? (() => {
  const overall = newestRecord.lap_time_ms === overallMs;
  const car = newestRecord.variant_name ?? newestRecord.model;
  return {
    kind: 'record' as const, label: overall ? 'Track record' : 'Car record',
    title: overall ? `${newestRecord.driver} sets the Gellhorn track record` : `New ${newestRecord.make} ${newestRecord.model} record at Gellhorn`,
    text: `${lapTime(newestRecord.lap_time_ms)} by ${newestRecord.driver} in the ${newestRecord.make} ${car}.`,
    href: `${base}time-attack/gellhorn-international-raceway/`, at: newestRecord.submitted_at ?? null, img: carPhoto(newestRecord.vehicle_id, newestRecord.variant_name),
    logos: [vById.get(newestRecord.vehicle_id)?.logoSlug ?? ''].filter(Boolean),
  };
})() : null;

// Database: the latest stats updates (same 5 cars as "Fresh in the database" before), with the totals.
const fresh = statsFeed.slice(0, 5);
const dbItem: NewsItem | null = fresh.length ? {
  kind: 'database', label: 'Database',
  title: `${plural(fresh.length, 'car')} got new stats`,
  text: `${names(fresh.map((u) => carName(u.vehicle.id, u.vehicle.make, u.vehicle.model)))}. ${statsTotals.values.toLocaleString('en-US')} stats for ${statsTotals.cars} cars so far.`,
  href: `${base}cars/vehicles/${fresh[0].vehicle.id}/`, at: fresh[0].at,
  img: fresh.map((u) => photo(u.vehicle.id)).find(Boolean) ?? null,
  logos: fresh.map((u) => u.vehicle.logoSlug).filter(Boolean) as string[],
} : null;

// Champion of the newest finished season (only if there was one).
const lastFinal = [...buildSeasons.list].filter((s) => s.state === 'final').sort((a, b) => b.season_no - a.season_no)[0];
const champItem: NewsItem | null = lastFinal?.champion && lastFinal.champion_lap_ms != null ? {
  kind: 'champion', label: 'Season champion',
  title: `${lastFinal.champion} wins Season ${lastFinal.season_no} · ${lastFinal.vehicle_class}`,
  text: `${lapTime(lastFinal.champion_lap_ms)} in the ${lastFinal.champion_make ?? ''} ${lastFinal.champion_variant_name ?? lastFinal.champion_model ?? ''}, ${lastFinal.participants} drivers.`.replace(/\s+/g, ' '),
  href: `${base}time-attack/seasons/#champions`, at: lastFinal.results_at,
  img: lastFinal.champion_vehicle_id ? carPhoto(lastFinal.champion_vehicle_id, lastFinal.champion_variant_name) : null,
  logos: [lastFinal.champion_logo ?? ''].filter(Boolean),
} : null;

// New car(s): the newest day on which cars were added to the database.
const added = ((generated as { vehicles: { vehicle_id: string; make: string; model: string; created_at?: string | null }[] }).vehicles)
  .filter((v) => v.created_at && vById.has(v.vehicle_id));
const newestDay = added.map((v) => v.created_at!.slice(0, 10)).sort().pop();
const newCars = newestDay ? added.filter((v) => v.created_at!.startsWith(newestDay)).sort((a, b) => Date.parse(b.created_at!) - Date.parse(a.created_at!)) : [];
const newCarItem: NewsItem | null = newCars.length ? {
  kind: 'newcar', label: 'New in Cars',
  title: newCars.length === 1 ? `New in the database: ${newCars[0].make} ${newCars[0].model}` : `${plural(newCars.length, 'new car')} in the database`,
  text: newCars.length === 1 ? 'Specs, photos and where to find it on its car page.' : `${names(newCars.map((v) => `${v.make} ${v.model}`))}.`,
  href: `${base}cars/vehicles/${newCars[0].vehicle_id}/`, at: newCars[0].created_at!,
  img: newCars.map((v) => photo(v.vehicle_id)).find(Boolean) ?? null,
  logos: newCars.map((v) => vById.get(v.vehicle_id)?.logoSlug ?? '').filter(Boolean),
} : null;

// Labs: the newest published test.
const lab = [...LAB_PUBLISHED].sort((a, b) => Date.parse(b.updated ?? b.published) - Date.parse(a.updated ?? a.published))[0];
const labItem: NewsItem | null = lab ? {
  kind: 'labs', label: 'Labs test', title: lab.title, text: lab.question,
  href: `${base}labs/${lab.slug}/`, at: lab.updated ?? lab.published, img: lab.image,
} : null;

export const newsMain = [seasonItem].filter(Boolean) as NewsItem[];
export const newsFixed = [videoItem].filter(Boolean) as NewsItem[]; // always first in the right column
export const newsPool = [recordItem, dbItem, champItem, newCarItem, labItem].filter(Boolean) as NewsItem[];
export const newsDate = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');

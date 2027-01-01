// Time Attack seasons (RS-0118, DEC-0227 + Nachtrag 13.12.2026, Fausto).
// One class per season, 14 days, Thursday 00:00 US Eastern, Gellhorn, PS5. The database decides everything
// (ta_seasons, ta_season_laps, ta_seasons_sync every 10 min); the website only shows the views
// public_ta_seasons + public_ta_season_board. The build gets them via fetch-vehicles.mjs (SEO), the browser reloads live.
// Season 1 is started by hand (Fausto 13.12.2026); until then the page shows "Seasons start soon".
// COPY STATUS: Claude placeholders 13.12.2026, Codex review pending (DEC-0088).
import generated from './vehicles.generated.json';
import { variantLabel, logoChip, lapTime, type LbEntry } from './leaderboard';
import { esc } from './hub';
import { badgeHtml, type Badge } from './badge';

export const SEASON_CLASSES = ['Sports', 'Muscle', 'Coupes', 'Sedans', 'SUVs', 'Pickups', 'Vans', 'Super'] as const;
export const SEASON_DAYS = 14;
export const REVIEW_DAYS = 3;
export const MIN_FOR_CHAMPION = 3;
export const seasonClass = (n: number) => SEASON_CLASSES[(n - 1) % SEASON_CLASSES.length];

/** DEC-0303 (Fausto 23.12.2026): from Season 2 on only clean laps count (DB: ta_season_laps). Season 1 keeps its rule. */
export const partsRule = (n: number) => (n >= 2
  ? { t: 'Clean laps only', c: 'No nitrous, no track-limit violations, no removed parts. Other laps still count on the main leaderboard.' }
  : { t: 'All parts on', c: 'Nitrous is fine, but laps with removed body parts, like bumpers or doors, don’t count for the season. From Season 2 on, only clean laps count: no nitrous, no track-limit violations, no removed parts.' });

export type SeasonState = 'upcoming' | 'live' | 'review' | 'final';
export interface Season {
  season_no: number;
  vehicle_class: string;
  starts_at: string;
  ends_at: string;
  results_at: string;
  state: SeasonState;
  participants: number;
  champion: string | null;
  champion_driver_id: string | null;
  champion_lap_ms: number | null;
  champion_vehicle_id: string | null;
  champion_make: string | null;
  champion_model: string | null;
  champion_logo: string | null;
  champion_variant_name: string | null;
  champion_video_url: string | null;
}
export interface SeasonBoardRow {
  season_no: number; rank: number; driver: string; driver_id: string | null;
  vehicle_id: string; make: string; model: string; manufacturer_logo_slug: string | null;
  variant_name: string | null; lap_time_ms: number; submitted_at: string; video_url: string | null;
  nitro_used?: boolean | null; track_limits?: 'respected' | 'violated' | null; body_parts?: 'intact' | 'removed' | null; under_review?: boolean | null;
}

const g = (generated as { seasons?: { list?: Season[]; board?: SeasonBoardRow[] } }).seasons;
/** Season data from the build (fetch-vehicles.mjs); empty when the build had no database access. */
export const buildSeasons: { list: Season[]; board: SeasonBoardRow[] } = { list: g?.list ?? [], board: g?.board ?? [] };

/** Own picture per season (Fausto) incl. crop; other seasons use the Gellhorn paddock photo. `img` without size + extension. */
const SEASON_IMG: Record<number, { img: string; pos: string }> = {
  1: { img: 'images/seasons/season-1', pos: '50% 63%' }, // cars sit at 38-75 % of the height (Fausto 14.12.)
};
export const seasonPicture = (n: number) => SEASON_IMG[n] ?? { img: 'images/gellhorn-supercars-paddock', pos: '50% 40%' };

export const liveSeason = (list: Season[]) => list.find((s) => s.state === 'live') ?? null;
export const nextSeason = (list: Season[]) => list.filter((s) => s.state === 'upcoming').sort((a, b) => a.season_no - b.season_no)[0] ?? null;
/** Hall of Champions: every season that has ended (review = waiting for the 3-day check), newest first. */
export const pastSeasons = (list: Season[]) => list.filter((s) => s.state === 'review' || s.state === 'final').sort((a, b) => b.season_no - a.season_no);

/** Season leaderboard rows -> the Gellhorn leaderboard renderer's entries (all video-verified). */
export const boardEntry = (r: SeasonBoardRow): LbEntry => ({
  driver: r.driver, driver_id: r.driver_id ?? `deleted-${r.rank}`, crew: null, icon: false,
  vehicle_id: r.vehicle_id, make: r.make, model: r.model, variant: variantLabel(r.variant_name, r.model), logo: r.manufacturer_logo_slug,
  lap_time_ms: Number(r.lap_time_ms), entries: 0, verified: true, video_url: r.video_url,
  nitro: r.nitro_used ?? null, tl: r.track_limits ?? null, bp: r.body_parts ?? null, ur: r.under_review === true,
});

const DATE = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', month: 'short', day: 'numeric', year: 'numeric' });
/** "Dec 31, 2026" in US Eastern (the season clock); the browser adds local time where it matters. */
export const etDate = (iso: string) => DATE.format(new Date(iso));

/** "12d 4h" / "5h 12m" / "8m" */
export function timeLeft(iso: string, now = Date.now()): string {
  const ms = Math.max(0, new Date(iso).getTime() - now);
  const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
}

const PLAY = '<svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/></svg>';
const base = import.meta.env.BASE_URL;
const carUrl = (id: string) => `${base}cars/vehicles/${encodeURIComponent(id)}/`;

/** One Hall of Champions row. */
export function hallRowHtml(s: Season, badges?: Map<string, Badge>): string {
  const no = `<span class="hc-no">Season ${s.season_no}</span><span class="hc-cls">${esc(s.vehicle_class)}</span>`;
  if (s.state === 'review') {
    return `<div class="hc-row is-wait" role="row"><span class="hc-s" role="cell">${no}</span><span class="hc-w" role="cell">Results on ${etDate(s.results_at)} · ${s.participants} driver${s.participants === 1 ? '' : 's'} so far</span></div>`;
  }
  if (!s.champion || s.champion_lap_ms == null) {
    return `<div class="hc-row is-none" role="row"><span class="hc-s" role="cell">${no}</span><span class="hc-w" role="cell">No champion · ${s.participants} driver${s.participants === 1 ? '' : 's'} (needs ${MIN_FOR_CHAMPION})</span></div>`;
  }
  const car = `${esc(s.champion_make ?? '')} ${esc(s.champion_model ?? '')}`;
  const carLink = s.champion_vehicle_id ? `<a href="${carUrl(s.champion_vehicle_id)}">${car}</a>` : car;
  const variant = s.champion_variant_name && s.champion_model ? variantLabel(s.champion_variant_name, s.champion_model) : null;
  const video = s.champion_video_url && /^https:\/\//.test(s.champion_video_url)
    ? `<a class="vd lr-noext" href="${esc(s.champion_video_url)}" target="_blank" rel="noopener" aria-label="Watch the champion's lap">${PLAY}<span class="vd-t">Watch</span></a>`
    : '<span class="vd x" aria-label="No video">—</span>';
  return `<div class="hc-row" role="row"><span class="hc-s" role="cell">${no}</span>`
    + `<span class="hc-d" role="cell">${badgeHtml(s.champion_driver_id ? badges?.get(s.champion_driver_id) : undefined)}<b>${esc(s.champion)}</b></span>`
    + `<span class="hc-c" role="cell">${logoChip({ logo: s.champion_logo })}<span class="hc-cn">${carLink}${variant ? ` <span class="var">(${esc(variant)})</span>` : ''}</span></span>`
    + `<span class="hc-t" role="cell">${lapTime(s.champion_lap_ms)}</span><span class="hc-v" role="cell">${video}</span></div>`;
}
export function hallHtml(list: Season[], badges?: Map<string, Badge>): string {
  const past = pastSeasons(list);
  return past.length ? past.map((x) => hallRowHtml(x, badges)).join('') : '<div class="hc-row is-empty" role="row"><span role="cell">The first champion is crowned three days after Season 1 ends.</span></div>';
}

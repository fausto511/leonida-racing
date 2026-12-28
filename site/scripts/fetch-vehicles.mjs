#!/usr/bin/env node
// RS-0052 (DEC-0089): the Supabase database is the single source of vehicle
// data. This script pulls vehicles, their current measured values (with
// provenance) and the game releases, and writes them to
// src/data/vehicles.generated.json, which the Astro build reads.
//
// - CI (deploy-pages.yml) runs it before every build with the public anon key,
//   so each deploy ships the current database state.
// - Without PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_ANON_KEY it keeps the
//   committed JSON (offline/local builds). That file is a generated cache:
//   never edit it by hand -- change the database (Moderator > Vehicles).
// - With credentials, any fetch error fails the build, so a broken fetch
//   never deploys an empty or stale garage.
import { writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const URL_ = process.env.PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const KEY = process.env.PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/vehicles.generated.json');

async function get(pathAndQuery) {
  const res = await fetch(`${URL_}/rest/v1/${pathAndQuery}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } });
  if (!res.ok) throw new Error(`${pathAndQuery}: ${res.status} ${await res.text()}`);
  return res.json();
}

// PostgREST returns at most 1000 rows per request (max-rows). Page through bigger tables,
// otherwise the last rows silently go missing (30.11.2026: 1027 current values, the Willards had none).
async function getAll(pathAndQuery, max = Infinity) {
  const PAGE = 1000;
  const out = [];
  for (let offset = 0; out.length < max; offset += PAGE) {
    const page = await get(`${pathAndQuery}&limit=${PAGE}&offset=${offset}`);
    out.push(...page);
    if (page.length < PAGE) break;
  }
  return out.slice(0, max);
}

if (!URL_ || !KEY) {
  console.log('fetch-vehicles: no Supabase credentials -- keeping the committed vehicles.generated.json');
  process.exit(0);
}

const [vehicles, values, previous, releases] = await Promise.all([
  getAll('vehicles?select=vehicle_id,make,model,manufacturer_logo_slug,classes,seats,seats_cab,drive,acquisition,has_photo,release_id,first_seen_in,first_seen_url,first_seen_timestamp,real_life_inspiration,family,previous_games,sellable,other_names,game_type,era,storage,nitrous_available,specialist,tracker,key_cloner_required,found_unlocked,drift_setup,drift_setup_basis,drive_gta6,base_vehicle_id,standout_set,location_text,location_video_url,location_area,location_needs,has_location_map,style,updated_at,created_at&order=make.asc,model.asc,vehicle_id.asc'),
  getAll('vehicle_values?status=eq.current&select=vehicle_id,metric,tuning,value,source_type,method,game_release_id,platform,measured_at,evidence_url,created_at,condition&order=vehicle_id.asc,metric.asc,value_id.asc'),
  // RS-0130: replaced values, so the home page can show "Updated" with the old value
  getAll('vehicle_values?status=eq.superseded&select=vehicle_id,metric,tuning,value,created_at&order=created_at.desc,value_id.asc', 3000),
  get('game_releases?select=release_id,name,kind,release_date,sort_order&order=sort_order.asc'),
]);
if (!Array.isArray(vehicles) || vehicles.length === 0) throw new Error('fetch-vehicles: database returned no vehicles -- refusing to build an empty garage');

// Standouts (DEC-0256, Fausto 01.12.2026): kept OUT of `vehicles`, so they get no car page, no place in
// lists, rankings, counts, sitemap or Car Scouts until their own subpages are built. They only go into
// `standouts` (name + base model) for the variant picker on Time Attack. Their values stay out too:
// a standout's numbers must never show up on its base model (DEC-0260).
const isStandout = (v) => Boolean(v.base_vehicle_id || v.standout_set);
// Hidden for now (Fausto 08.12.2026): not among the regular vehicles in the game menu. Row and data stay in the
// database; the old URLs forward (src/pages/cars/vehicles/<id>/). Remove the id here to show the car again.
const HIDDEN = new Set(['mammoth-patriot-mil-spec']);
// Standout pages (DEC-0256, Fausto 02.12.2026): the standout entries now carry the fields their own
// subpage needs (/cars/vehicles/<base>/<standout>/); their values go into `standoutValues`, never `values`.
const standouts = vehicles.filter(isStandout).map((v) => ({
  vehicle_id: v.vehicle_id, make: v.make, model: v.model, manufacturer_logo_slug: v.manufacturer_logo_slug,
  base_vehicle_id: v.base_vehicle_id, standout_set: v.standout_set,
  classes: v.classes, seats: v.seats, storage: v.storage, game_type: v.game_type, era: v.era, specialist: v.specialist,
  tracker: v.tracker, key_cloner_required: v.key_cloner_required, found_unlocked: v.found_unlocked ?? null, has_photo: v.has_photo,
  location_text: v.location_text, location_video_url: v.location_video_url, location_area: v.location_area, location_needs: v.location_needs ?? null, has_location_map: Boolean(v.has_location_map), updated_at: v.updated_at,
}));
const standoutIds = new Set(standouts.map((v) => v.vehicle_id));
const regular = vehicles.filter((v) => !isStandout(v) && !HIDDEN.has(v.vehicle_id)).map(({ base_vehicle_id, standout_set, ...v }) => v);
const regularValues = values.filter((r) => !standoutIds.has(r.vehicle_id));
const regularPrevious = previous.filter((r) => !standoutIds.has(r.vehicle_id));
const standoutValues = values.filter((r) => standoutIds.has(r.vehicle_id));

// Port phase 0 (2026-10-14): fastest accepted Gellhorn lap per car, for the
// redesign's image bands (photo of the fastest car of a class/brand/ranking).
// Optional on purpose: until the view public_leaderboard_ranks exists (migration
// 20261014120000_redesign_phase0) the build simply has no lap data.
let laps = [];
try {
  laps = await get('public_leaderboard_ranks?scope=eq.vehicle&rank=eq.1&select=track_id,vehicle_id,lap_time_ms&order=lap_time_ms.asc');
} catch (e) {
  console.log(`fetch-vehicles: no lap data (${String(e.message).slice(0, 120)}) -- building without`);
}

// SEO (Fausto 27.11.2026): Gellhorn leaderboard rows in the static HTML, so search engines see the
// track record, drivers and times (the browser still reloads them live). Optional like the laps above.
let board = { all: [], verified: [] };
try {
  const cols = 'driver,driver_id,vehicle_id,make,model,manufacturer_logo_slug,lap_time_ms,track_entries,video_verified,video_url,variant_name,submitted_at,platform';
  const q = (view) => get(`${view}?track_id=eq.gellhorn-international-raceway&select=${cols}&order=lap_time_ms.asc`);
  const [all, verified] = await Promise.all([q('public_leaderboard'), q('public_leaderboard_verified')]);
  board = { all, verified };
} catch (e) {
  console.log(`fetch-vehicles: no leaderboard data (${String(e.message).slice(0, 120)}) -- building without`);
}

// Time Attack seasons (RS-0118, 13.12.2026): calendar + champions and the running season's leaderboard in the
// static HTML of /time-attack/seasons/ (the browser reloads them live). Optional like the board above.
let seasons = { list: [], board: [] };
try {
  const list = await get('public_ta_seasons?select=season_no,platform,vehicle_class,starts_at,ends_at,results_at,state,participants,champion,champion_driver_id,champion_lap_ms,champion_vehicle_id,champion_make,champion_model,champion_logo,champion_variant_name,champion_video_url&order=season_no.asc');
  const live = list.find((x) => x.state === 'live');
  const sboard = live ? await get(`public_ta_season_board?season_no=eq.${live.season_no}&select=season_no,rank,driver,driver_id,vehicle_id,make,model,manufacturer_logo_slug,variant_name,lap_time_ms,submitted_at,video_url,nitro_used,track_limits,body_parts,under_review&order=rank.asc&limit=500`) : [];
  seasons = { list, board: sboard };
} catch (e) {
  console.log(`fetch-vehicles: no season data (${String(e.message).slice(0, 120)}) -- building without`);
}

// Home "What's new" (RS-0141, DEC-0278): the newest video of our YouTube playlist for the home page
// (Fausto 14.12.2026: only real videos go into that playlist -- no Shorts, no menu clips), read from the playlist's
// public RSS feed. The thumbnail is downloaded here, at build time, and served from our own domain: the visitor's
// browser never contacts YouTube (no cookies). Optional: without network the section simply shows no video.
const YT_PLAYLIST = 'PLWhRW7hRvuuI'; // playlist "leonidaracing.com" (Fausto 14.12.2026): only real videos for the home page; swap the ID here for another playlist
const NEWS_IMG_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../public/images/news');
let video = null;
try {
  if (!YT_PLAYLIST) throw new Error('no playlist set');
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?playlist_id=${YT_PLAYLIST}`);
  if (!res.ok) throw new Error(`rss ${res.status}`);
  const xml = await res.text();
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
  const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => ({
    id: (m[1].match(/<yt:videoId>([^<]+)</) ?? [])[1],
    title: decode((m[1].match(/<title>([^<]*)</) ?? [])[1] ?? ''),
    published: (m[1].match(/<published>([^<]+)</) ?? [])[1],
  })).filter((e) => e.id && e.title && e.published)
    .sort((x, y) => Date.parse(y.published) - Date.parse(x.published)); // newest upload first, whatever the playlist order
  for (const e of entries.slice(0, 3)) {
  let img = null;
    for (const q of ['maxresdefault', 'hqdefault']) {
      const r = await fetch(`https://i.ytimg.com/vi/${e.id}/${q}.jpg`).catch(() => null);
      if (r && r.ok) { img = Buffer.from(await r.arrayBuffer()); break; }
    }
    if (!img) continue;
    await mkdir(NEWS_IMG_DIR, { recursive: true });
    await writeFile(path.join(NEWS_IMG_DIR, `yt-${e.id}.jpg`), img);
    video = { id: e.id, title: e.title, url: `https://www.youtube.com/watch?v=${e.id}`, published: e.published, image: `images/news/yt-${e.id}.jpg` };
    break;
  }
} catch (e) {
  console.log(`fetch-vehicles: no YouTube video (${String(e.message).slice(0, 120)}) -- building without`);
}

const data = { note: 'GENERATED by site/scripts/fetch-vehicles.mjs from Supabase -- do not edit by hand', vehicles: regular, standouts, standoutValues, values: regularValues, previous: regularPrevious, releases, laps, board, seasons, news: { video } };
await writeFile(OUT, JSON.stringify(data, null, 1) + '\n');

// Community (Fausto 19.10.2026): real published crews + upcoming published events
// in the HTML at build time (search engines see them; no sample data). The
// browser still refreshes them live. Test events are hidden by RLS for anon.
const since = new Date(Date.now() - 6 * 3600e3).toISOString();
const [crews, events] = await Promise.all([
  get('crews?is_published=eq.true&select=crew_id,slug,name,tag,color,platforms,focus,region,languages,description,member_count,discord_url,social_club_url,is_partner,is_verified,is_featured,is_official,is_launch_crew,sc_member_range,sort_order,join_mode&order=is_featured.desc,sort_order.asc,name.asc'),
  get(`hub_events?is_published=eq.true&starts_at=gte.${encodeURIComponent(since)}&select=event_id,title,event_type,starts_at,ends_at,platforms,host_name,location,description,join_url,discord_url,status,max_participants,registration,host:crews(crew_id,name,tag,color,discord_url),streams:hub_event_streams(platform,url,channel_name,sort_order)&order=starts_at.asc&limit=200`),
]);
const COMMUNITY_OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/community.generated.json');
await writeFile(COMMUNITY_OUT, JSON.stringify({ note: 'GENERATED by site/scripts/fetch-vehicles.mjs from Supabase (published crews + upcoming published non-test events) -- do not edit by hand', crews, events }, null, 1) + '\n');
console.log(`fetch-vehicles: ${crews.length} crews, ${events.length} events`);
console.log(`fetch-vehicles: ${regular.length} vehicles (+${standouts.length} standouts, variant picker only), ${regularValues.length} values, ${releases.length} releases, ${laps.length} lap records, ${board.all.length} leaderboard rows, ${seasons.list.length} seasons`);

// Leonida Map (/map/, Fausto 18.12.2026): markers from table map_markers. RLS keeps hidden and rejected
// markers away from the anon key. x/y are game coordinates (metres, GTADB system). Imported markers come
// from Open GTA 6 Map (CC BY 4.0) -- the map page credits them; source/source_ref stay in the database.
const mapRows = await getAll('map_markers?select=category,subtype,name,x,y,status,is_primary,vehicle_id,garage_id,source_ref&order=category.asc,name.asc');
if (!Array.isArray(mapRows) || mapRows.length === 0) throw new Error('fetch-vehicles: map_markers returned nothing -- refusing to build an empty map');
// Garage facts for the map popups (Fausto 28.12.2026): space, price and how to get it, straight from the garages table.
const garageRows = await get('garages?select=garage_id,kind,capacity,price_gtad,price_gold_gtad,unlock&order=sort.asc');
const MAP_OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/map-markers.generated.json');
const r1 = (n) => Math.round(Number(n) * 10) / 10;
await writeFile(MAP_OUT, JSON.stringify({
  note: 'GENERATED by site/scripts/fetch-vehicles.mjs from Supabase table map_markers -- do not edit by hand. x/y = game coordinates in metres (GTADB system). Data: Open GTA 6 Map (fbritoferreira), CC BY 4.0, filtered, coordinates converted.',
  markers: mapRows.map((m) => ({ category: m.category, subtype: m.subtype ?? '', name: m.name, x: r1(m.x), y: r1(m.y), verified: m.status === 'verified' ? 1 : 0, primary: m.is_primary ? 1 : 0, vehicle_id: m.vehicle_id ?? '', garage_id: m.garage_id ?? '', ref: m.source_ref ?? '' })),
  garages: garageRows,
}) + '\n');
console.log(`fetch-vehicles: ${mapRows.length} map markers`);

// Trophies (/trophies/, Fausto 26.12.2026): catalogue + how many drivers hold each trophy.
// Counts come from the RPC public_trophy_counts() (aggregates only, no driver ids). Until that function
// exists the counts stay 0 and the page hides them; the catalogue itself must load.
const trophyCat = await get('trophy_catalog?select=key,name,tier,category,sort,description&order=sort.asc,key.asc');
if (!Array.isArray(trophyCat) || trophyCat.length === 0) throw new Error('fetch-vehicles: trophy_catalog returned nothing');
let trophyCounts = {};
try {
  const res = await fetch(`${URL_}/rest/v1/rpc/public_trophy_counts`, { method: 'POST', headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' }, body: '{}' });
  if (res.ok) for (const r of await res.json()) trophyCounts[r.trophy_key] = Number(r.holders) || 0;
  else console.warn(`fetch-vehicles: public_trophy_counts ${res.status} -- trophy counts left out`);
} catch (e) { console.warn('fetch-vehicles: public_trophy_counts failed -- trophy counts left out', e); }
const TROPHY_OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../src/data/trophies.generated.json');
await writeFile(TROPHY_OUT, JSON.stringify({
  note: 'GENERATED by site/scripts/fetch-vehicles.mjs from Supabase (trophy_catalog + public_trophy_counts) -- do not edit by hand',
  counts: Object.keys(trophyCounts).length > 0,
  trophies: trophyCat.map((t) => ({ ...t, holders: trophyCounts[t.key] ?? 0 })),
}, null, 1) + '\n');
console.log(`fetch-vehicles: ${trophyCat.length} trophies, counts for ${Object.keys(trophyCounts).length}`);

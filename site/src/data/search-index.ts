// Site search index (Fausto 30.11.2026, mockups "Header-Suche – Ergebnis-Varianten").
// Built at build time and served as /search-index.json; the header suggestions and /search/ load it on
// first use. Guide text comes separately from /search-guide.json (written after the build from the
// rendered guide pages, see astro.config.mjs). Crews, events, tracks and drivers are queried live.
// What is searchable: a car's make, model, other names (old/alternative names) and real-life
// inspiration ("911" finds the Comet), class; page names; for "fastest car" & co. a fixed list of
// question words -> page (SEARCH_INTENTS).
// COPY STATUS: kind labels and page descriptions are Claude placeholders -> Codex (DEC-0088).
import { vehicleOptions, standoutOptions, vehicleValues, fastestGellhornLapMs, familyName, hasStandoutPage, carPath } from './vehicles';
import { classPages, manufacturerPages } from './garage-taxonomy';
import { rankings, familyPageSlugs } from './rankings';
import { buildBoard } from './leaderboard';

export type SearchKind = 'car' | 'lap' | 'page';
export interface SearchItem {
  k: SearchKind;
  /** title as shown */
  t: string;
  /** small line under the title */
  s: string;
  /** link, relative to the site root, no leading slash */
  h: string;
  /** words that should match, lower case, accents removed */
  w: string;
  /** cars: vehicle id (photo / card) · pages: icon key */
  id?: string;
  /** cars: manufacturer logo slug */
  logo?: string;
  /** cars: has a photo */
  ph?: 1;
  /** cars: real-life inspiration (shown when the match came from it) */
  ins?: string;
  /** cars: other names (shown when the match came from one) */
  alt?: string[];
  /** cars: road / off-road rating */
  rr?: number; or?: number;
  /** laps: fastest lap in ms */
  ms?: number;
}

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Question words -> page (Fausto 30.11.2026: "fastest car" leads to the ranking, not to cars with "fast" in
 *  the text). Matched against the whole query; the page becomes the best match. Keep the list short. */
export const SEARCH_INTENTS: { q: string[]; h: string }[] = [
  { q: ['fastest car', 'fastest cars', 'fastest', 'top speed', 'speed ranking'], h: 'cars/rankings/fastest/' },
  { q: ['best car', 'best cars', 'best road car', 'best race car', 'best racing car', 'road rating'], h: 'cars/rankings/best/' },
  { q: ['best off road', 'best offroad', 'off road rating', 'offroad rating', 'best off road car'], h: 'cars/rankings/best-off-road/' },
  { q: ['quickest', 'quickest car', 'best acceleration', 'acceleration'], h: 'cars/rankings/quickest/' },
  { q: ['best handling', 'best handling car', 'best handling cars', 'handling', 'asphalt handling'], h: 'cars/rankings/best-handling/' },
  { q: ['off road handling', 'offroad handling', 'best off road handling'], h: 'cars/rankings/best-off-road-handling/' },
  { q: ['most expensive', 'most expensive car', 'expensive cars'], h: 'cars/rankings/most-expensive/' },
  { q: ['cheapest', 'cheapest car', 'cheap cars', 'price', 'prices', 'cost to register'], h: 'cars/rankings/cheapest/' },
  { q: ['sell value', 'sell', 'selling cars', 'make money', 'money', 'most valuable', 'best car to sell'], h: 'cars/rankings/most-valuable/' },
  { q: ['fastest at gellhorn', 'gellhorn lap', 'gellhorn laps', 'lap time', 'lap times', 'fastest lap', 'leaderboard', 'time attack', 'time trial', 'record'], h: 'time-attack/gellhorn-international-raceway/' },
  { q: ['submit', 'submit lap', 'submit a lap', 'upload lap'], h: 'time-attack/submit/' },
  { q: ['compare', 'compare cars', 'vs'], h: 'cars/compare/' },
  { q: ['new cars', 'new in gta 6', 'new in gta vi'], h: 'cars/new-cars/' },
  { q: ['real cars', 'real life cars', 'real car names', 'inspiration'], h: 'cars/real-life-cars/' },
  { q: ['crews', 'crew', 'join a crew', 'find a crew'], h: 'community/crews/' },
  { q: ['events', 'event', 'car meet', 'car meets', 'races'], h: 'community/events/' },
  { q: ['tracks', 'custom tracks', 'community tracks'], h: 'community/tracks/' },
  { q: ['guide', 'help', 'faq'], h: 'guide/' },
  { q: ['discord'], h: 'discord/' },
];

// Fixed pages. COPY: Claude placeholders -> Codex.
const STATIC_PAGES: { t: string; s: string; h: string; id: string; w?: string }[] = [
  { t: 'All cars', s: 'Cars · filter, sort and compare', h: 'cars/', id: 'cars', w: 'cars vehicles database garage' },
  { t: 'Compare cars', s: 'Cars · up to four side by side', h: 'cars/compare/', id: 'compare' },
  { t: 'New cars in GTA VI', s: 'Cars · new to the series', h: 'cars/new-cars/', id: 'cars' },
  { t: 'Real-life cars in GTA VI', s: 'Cars · the real cars behind them', h: 'cars/real-life-cars/', id: 'cars' },
  { t: 'How we measure', s: 'Cars · where our values come from', h: 'cars/how-we-measure/', id: 'page' },
  { t: 'Gellhorn Time Trial leaderboard', s: 'Time Attack · fastest laps', h: 'time-attack/gellhorn-international-raceway/', id: 'lap', w: 'gellhorn international raceway time attack leaderboard laps' },
  { t: 'Submit a lap', s: 'Time Attack · put your time on the board', h: 'time-attack/submit/', id: 'lap' },
  { t: 'How Time Attack works', s: 'Time Attack · rules and verification', h: 'time-attack/how-it-works/', id: 'page' },
  { t: 'Community', s: 'Crews, events and tracks', h: 'community/', id: 'community' },
  { t: 'Crews', s: 'Community · find a crew', h: 'community/crews/', id: 'crew' },
  { t: 'Events', s: 'Community · races, meets and cruises', h: 'community/events/', id: 'event' },
  { t: 'Tracks', s: 'Community · custom tracks', h: 'community/tracks/', id: 'track' },
  { t: 'The Guide', s: 'Guide · GTA VI cars, tuning and racing', h: 'guide/', id: 'guide' },
  { t: 'Gellhorn Motorsports Park', s: 'Guide · races, layouts and rentals', h: 'guide/gellhorn-motorsports-park/', id: 'guide', w: 'gellhorn motorsports park raceway track' },
  { t: 'Discord', s: 'Join the Leonida Racing server', h: 'discord/', id: 'page' },
  { t: 'What you get with an account', s: 'Garage, wishlist and lap times', h: 'features/', id: 'page', w: 'account features garage wishlist login' },
  { t: 'About Leonida Racing', s: 'Who we are', h: 'about/', id: 'page' },
];

export function buildSearchIndex(): { items: SearchItem[]; intents: typeof SEARCH_INTENTS } {
  const items: SearchItem[] = [];

  // drivers with a public lap per car (public_leaderboard: best per driver + car)
  const drivers = new Map<string, number>();
  for (const e of buildBoard.all) drivers.set(e.vehicle_id, (drivers.get(e.vehicle_id) ?? 0) + 1);

  for (const v of vehicleOptions) {
    const val = vehicleValues[v.id] ?? {};
    const alt = v.otherNames ?? [];
    items.push({
      k: 'car', t: v.model, s: `${v.make} · ${v.classes.join(' / ')}`, h: `cars/vehicles/${v.id}/`, id: v.id, logo: v.logoSlug,
      w: norm([v.make, v.model, ...alt, v.realLifeInspiration ?? '', ...v.classes].join(' ')),
      ...(v.photo ? { ph: 1 as const } : {}),
      ...(v.realLifeInspiration ? { ins: v.realLifeInspiration } : {}),
      ...(alt.length ? { alt } : {}),
      ...(val.rating_road ? { rr: Math.round(val.rating_road.value) } : {}),
      ...(val.rating_offroad ? { or: Math.round(val.rating_offroad.value) } : {}),
    });
    const ms = fastestGellhornLapMs(v.id);
    if (ms != null) {
      const n = drivers.get(v.id) ?? 1;
      items.push({ k: 'lap', t: `${v.model} at Gellhorn`, s: `${v.make} · ${n} ${n === 1 ? 'driver' : 'drivers'}`, h: `time-attack/gellhorn-international-raceway/?vehicle=${v.id}#leaderboard`, id: v.id, ms, w: norm(`${v.make} ${v.model} ${alt.join(' ')} gellhorn lap`) });
    }
  }

  // Standouts (DEC-0256/0268): findable by name. With their own page (DEC-0268, 02.12.2026) they link there
  // and show their photo; without one they still lead to the base car's standouts block (no photo:
  // the base car's photo would be the wrong car).
  for (const s of standoutOptions) {
    const b = vehicleOptions.find((v) => v.id === s.baseId);
    if (!b) continue;
    const page = hasStandoutPage(s);
    items.push({
      k: 'car', t: s.model, s: `Standout · ${b.make} ${b.model}`, h: page ? carPath(s.id) : `cars/vehicles/${b.id}/#v-standouts`,
      id: s.id, logo: b.logoSlug, w: norm(`${s.make} ${s.model} standout ${b.model}`),
      ...(page && s.photo ? { ph: 1 as const } : {}),
    });
  }

  for (const m of manufacturerPages) {
    const n = vehicleOptions.filter((v) => v.logoSlug === m.slug).length;
    if (!n) continue;
    items.push({ k: 'page', t: m.name, s: `Manufacturer · ${n} ${n === 1 ? 'car' : 'cars'}${m.inspiration?.length ? ` · inspired by ${m.inspiration.join(', ')}` : ''}`, h: `cars/manufacturers/${m.slug}/`, id: `make:${m.slug}`, logo: m.slug, w: norm(`${m.name} ${m.slug} ${(m.inspiration ?? []).join(' ')}`) });
  }
  for (const c of classPages) {
    const n = vehicleOptions.filter((v) => v.classes.includes(c.name)).length;
    items.push({ k: 'page', t: c.name, s: `Class · ${n} ${n === 1 ? 'car' : 'cars'}`, h: `cars/classes/${c.slug}/`, id: 'class', w: norm(`${c.name} ${c.slug} class`) });
  }
  for (const f of familyPageSlugs()) {
    items.push({ k: 'page', t: `${familyName(f)} family`, s: 'Model family', h: `cars/families/${f}/`, id: 'cars', w: norm(`${familyName(f)} family`) });
  }
  for (const r of rankings) {
    items.push({ k: 'page', t: r.title.replace(/ in GTA 6$/, ''), s: `Ranking · ranked by ${/^Gellhorn/.test(r.valueLabel) ? r.valueLabel : r.valueLabel.toLowerCase()}`, h: r.path, id: 'ranking', w: norm(`${r.title} ranking`) });
  }
  for (const p of STATIC_PAGES) items.push({ k: 'page', t: p.t, s: p.s, h: p.h, id: p.id, w: norm(`${p.t} ${p.w ?? ''}`) });

  return { items, intents: SEARCH_INTENTS };
}

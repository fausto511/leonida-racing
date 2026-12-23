// Site search engine (Fausto 30.11./01.12.2026): one matcher for the header suggestions and /search/.
// Sources: /search-index.json (cars, lap times, pages — built with the site), /search-guide.json
// (guide sections + FAQ, read from the rendered guide pages) and live public data (crews, events,
// tracks, drivers), so a new crew or event is found right away.
// Group order is fixed: Cars · Lap times · Drivers · Community · Rankings & brands · Guide.
// The best match is an exact name hit (car, manufacturer, crew, driver …) or a question word
// ("fastest car" -> ranking); it is not repeated in its group.
// COPY STATUS: labels are Claude placeholders -> Codex (DEC-0088).
import { backendConfigured, getSupabase } from './supabase-client';
import { didYouMean } from './did-you-mean';
import type { SearchItem } from '../data/search-index';

export type GroupKey = 'cars' | 'laps' | 'drivers' | 'community' | 'pages' | 'guide';
export const GROUPS: { key: GroupKey; label: string }[] = [
  { key: 'cars', label: 'Cars' },
  { key: 'laps', label: 'Lap times' },
  { key: 'drivers', label: 'Drivers' },
  { key: 'community', label: 'Community' },
  { key: 'pages', label: 'Rankings & brands' },
  { key: 'guide', label: 'Guide' },
];

export interface Hit {
  g: GroupKey;
  /** title (plain text) */
  t: string;
  /** small line (plain text) */
  s: string;
  /** link below the site root */
  h: string;
  score: number;
  /** guide: text excerpt (plain) · cars: why it matched ("Inspired by …") */
  x?: string;
  /** icon key or vehicle id */
  id?: string;
  logo?: string;
  ph?: 1;
  ms?: number;
  /** crews: tag · events: date text */
  tag?: string;
  rr?: number; or?: number;
  kind?: 'car' | 'make' | 'crew' | 'event' | 'track' | 'driver' | 'page' | 'guide' | 'faq' | 'lap';
}
export interface Results { q: string; best: Hit | null; groups: Record<GroupKey, Hit[]>; total: number; dym: string | null }

interface GuideItem { t: string; p: string; h: string; x: string; faq?: 1 }
interface Live { crews: Hit[]; events: Hit[]; tracks: Hit[]; drivers: Hit[] }

export const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const base = import.meta.env.BASE_URL;

let indexP: Promise<{ items: SearchItem[]; intents: { q: string[]; h: string }[]; guide: GuideItem[] }> | null = null;
export function loadIndex() {
  indexP ??= Promise.all([
    fetch(`${base}search-index.json`).then((r) => r.json()).catch(() => ({ items: [], intents: [] })),
    fetch(`${base}search-guide.json`).then((r) => (r.ok ? r.json() : { items: [] })).catch(() => ({ items: [] })),
  ]).then(([a, g]) => ({ items: a.items ?? [], intents: a.intents ?? [], guide: g.items ?? [] }));
  return indexP;
}

let liveP: Promise<Live> | null = null;
/** Public data only: published crews, events and tracks; drivers as shown on the public leaderboard
 *  (display name, never the PSN name; deleted accounts left out). */
export function loadLive(): Promise<Live> {
  liveP ??= (async () => {
    const empty: Live = { crews: [], events: [], tracks: [], drivers: [] };
    if (!backendConfigured) return empty;
    const sb = getSupabase();
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const [c, e, t, d] = await Promise.all([
      sb.from('crews').select('crew_id,name,tag,member_count').eq('is_published', true).limit(500),
      sb.from('hub_events').select('event_id,title,starts_at,location,members_only').eq('is_published', true).gte('starts_at', since).order('starts_at', { ascending: true }).limit(300),
      sb.from('community_tracks').select('track_id,title').eq('is_published', true).limit(500),
      sb.from('public_leaderboard').select('driver,driver_id,lap_time_ms').eq('track_id', 'gellhorn-international-raceway').limit(2000),
    ].map((p) => Promise.resolve(p).then((r: any) => (r.error ? [] : r.data ?? [])).catch(() => [])));
    const now = Date.now();
    const fmtDay = (iso: string) => new Date(iso).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
    const best = new Map<string, { name: string; ms: number; n: number }>();
    for (const r of d as { driver: string; driver_id: string; lap_time_ms: number }[]) {
      if (!r.driver || r.driver === 'Deleted driver') continue;
      const cur = best.get(r.driver_id);
      if (!cur) best.set(r.driver_id, { name: r.driver, ms: r.lap_time_ms, n: 1 });
      else { cur.n++; if (r.lap_time_ms < cur.ms) cur.ms = r.lap_time_ms; }
    }
    return {
      crews: (c as any[]).map((x) => ({ g: 'community', kind: 'crew', t: x.name, s: `Crew${x.member_count ? ` · ${x.member_count} ${x.member_count === 1 ? 'member' : 'members'}` : ''}`, h: `community/crews/#crew-${x.crew_id}`, tag: x.tag, score: 0 }) as Hit),
      events: (e as any[]).filter((x) => !x.members_only).map((x) => ({ g: 'community', kind: 'event', t: x.title, s: `Event · ${Date.parse(x.starts_at) < now ? 'Past · ' : ''}${fmtDay(x.starts_at)}${x.location ? ` · ${x.location}` : ''}`, h: `community/events/#event-${x.event_id}`, score: Date.parse(x.starts_at) < now ? -5 : 0 }) as Hit),
      tracks: (t as any[]).map((x) => ({ g: 'community', kind: 'track', t: x.title, s: 'Track · community track', h: 'community/tracks/', score: 0 }) as Hit),
      drivers: [...best.values()].map((x) => ({ g: 'drivers', kind: 'driver', t: x.name, s: `Driver · ${x.n} ${x.n === 1 ? 'car' : 'cars'} at Gellhorn`, h: `time-attack/gellhorn-international-raceway/?driver=${encodeURIComponent(x.name)}#leaderboard`, ms: x.ms, score: 0 }) as Hit),
    };
  })();
  return liveP;
}

// ---- matching ----------------------------------------------------------------
const words = (s: string) => norm(s).split(' ').filter(Boolean);
/** how well the query words match a text: 0 = no match. Every query word must hit (prefix of a word,
 *  inside a word from 5 letters, or one typo from 5 letters). */
function matchScore(qw: string[], text: string): number {
  const tw = words(text);
  if (!tw.length) return 0;
  let s = 0;
  for (const w of qw) {
    if (tw.includes(w)) s += 3;
    else if (tw.some((x) => x.startsWith(w))) s += 2;
    // inside a word only from 5 letters ("core" must not find "score", 01.12.2026)
    else if (w.length >= 5 && tw.some((x) => x.includes(w))) s += 1;
    else if (w.length >= 5 && tw.some((x) => Math.abs(x.length - w.length) <= 1 && near1(w, x))) s += 0.5;
    else return 0;
  }
  return s;
}
/** at most one letter wrong, missing or extra */
function near1(a: string, b: string): boolean {
  if (a === b) return true;
  let i = 0, j = 0, d = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++d > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return d + (a.length - i) + (b.length - j) <= 1;
}

function excerpt(text: string, qw: string[], len = 170): string {
  const lower = text.toLowerCase();
  let at = -1;
  for (const w of qw) { const i = lower.indexOf(w); if (i >= 0 && (at < 0 || i < at)) at = i; }
  if (at < 0) return text.slice(0, len) + (text.length > len ? '…' : '');
  const start = Math.max(0, at - 60);
  const cut = text.slice(start, start + len);
  return `${start > 0 ? '…' : ''}${start > 0 ? cut.replace(/^\S*\s/, '') : cut}${start + len < text.length ? '…' : ''}`;
}

const GROUP_OF: Record<SearchItem['k'], GroupKey> = { car: 'cars', lap: 'laps', page: 'pages' };

export async function search(qRaw: string, withLive = true): Promise<Results> {
  const q = qRaw.trim().slice(0, 80);
  const qn = norm(q);
  const qw = qn.split(' ').filter(Boolean);
  const groups: Record<GroupKey, Hit[]> = { cars: [], laps: [], drivers: [], community: [], pages: [], guide: [] };
  if (qn.length < 2) return { q, best: null, groups, total: 0, dym: null };
  const idx = await loadIndex();
  const live = withLive ? await loadLive() : { crews: [], events: [], tracks: [], drivers: [] };
  let best: Hit | null = null;
  const consider = (h: Hit, exact: boolean) => { if (exact && (!best || h.score > best.score)) best = h; };

  for (const it of idx.items) {
    const nameN = norm(it.k === 'car' ? `${it.s.split(' · ')[0]} ${it.t}` : it.t);
    const titleScore = matchScore(qw, it.k === 'car' ? `${it.s.split(' · ')[0]} ${it.t}` : it.t);
    const allScore = titleScore || matchScore(qw, it.w);
    if (!allScore) continue;
    const exact = qn === norm(it.t) || qn === nameN || (it.k === 'car' && (it.alt ?? []).some((a) => norm(a) === qn));
    const h: Hit = { g: GROUP_OF[it.k], kind: it.k === 'page' && it.id?.startsWith('make:') ? 'make' : it.k === 'page' ? 'page' : it.k, t: it.t, s: it.s, h: it.h, score: allScore * 10 + (titleScore ? 20 : 0) + (exact ? 100 : 0) + (norm(it.t).startsWith(qn) ? 5 : 0), id: it.id, logo: it.logo, ph: it.ph, ms: it.ms, rr: it.rr, or: it.or };
    // +5 when the name starts with the query: "Windsor" lists Windsor Drop before the three Windsor standouts,
    // which otherwise tie and sort A-Z, pushing the base car past the 3 suggestions per group (Fausto 23.12.2026)
    // say why a car is here when the match came from its real-life inspiration or an old name
    if (it.k === 'car' && !titleScore) {
      if (it.ins && matchScore(qw, it.ins)) h.x = `Inspired by ${it.ins}`;
      else { const a = (it.alt ?? []).find((n) => matchScore(qw, n)); if (a) h.x = `Also known as ${a}`; }
    }
    groups[h.g].push(h);
    consider(h, exact && it.k !== 'lap');
  }
  // question words -> page as best match ("fastest car")
  const intent = idx.intents.find((i) => i.q.some((x) => norm(x) === qn));
  if (intent) {
    const page = groups.pages.find((p) => p.h === intent.h) ?? (() => { const it = idx.items.find((x) => x.h === intent.h); return it ? { g: 'pages' as const, kind: 'page' as const, t: it.t, s: it.s, h: it.h, id: it.id, score: 0 } : null; })();
    if (page) { page.score = 1000; if (!groups.pages.includes(page)) groups.pages.push(page); best = page; }
  }

  for (const it of [...live.crews, ...live.events, ...live.tracks, ...live.drivers]) {
    const sc = matchScore(qw, it.kind === 'crew' ? `${it.t} ${it.tag ?? ''}` : it.t);
    if (!sc) continue;
    const exact = qn === norm(it.t) || (it.tag && qn === norm(it.tag));
    const h: Hit = { ...it, score: it.score + sc * 10 + 20 + (exact ? 100 : 0) };
    groups[h.g].push(h);
    consider(h, Boolean(exact));
  }

  for (const gi of idx.guide) {
    const ts = matchScore(qw, gi.t);
    const xs = matchScore(qw, gi.x);
    if (!ts && !xs) continue;
    groups.guide.push({ g: 'guide', kind: gi.faq ? 'faq' : 'guide', t: gi.t, s: gi.faq ? `${gi.p} › FAQ` : `${gi.p}`, h: gi.h, x: excerpt(gi.x, qw), score: ts * 10 + xs * 3 + (gi.faq && ts ? 15 : 0) });
  }

  for (const k of Object.keys(groups) as GroupKey[]) {
    groups[k].sort((a, b) => b.score - a.score || a.t.localeCompare(b.t));
    if (best) groups[k] = groups[k].filter((h) => h !== best);
  }
  // a best match only when it clearly wins (exact name or question word)
  const total = (Object.values(groups) as Hit[][]).reduce((n, g) => n + g.length, 0) + (best ? 1 : 0);
  let dym: string | null = null;
  if (!total) {
    const names = [...new Set([...idx.items.filter((i) => i.k !== 'lap').map((i) => i.k === 'car' ? `${i.s.split(' · ')[0]} ${i.t}` : i.t), ...live.crews.map((c) => c.t)])];
    dym = didYouMean(q, names, (n) => n, true);
  }
  return { q, best, groups, total, dym };
}

// ---- small render helpers (shared by header + results page) -------------------
export const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]!));
/** escaped text with the query words marked */
export function mark(text: string, q: string): string {
  const qw = norm(q).split(' ').filter((w) => w.length >= 2);
  let out = esc(text);
  if (!qw.length) return out;
  const re = new RegExp(`(${qw.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return out.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, txt) => tag ?? txt.replace(re, '<mark>$1</mark>'));
}
export const lapText = (ms: number) => { const m = Math.floor(ms / 60000); const s = (ms % 60000) / 1000; return `${m}:${s.toFixed(3).padStart(6, '0')}`; };
export const href = (h: string) => `${base}${h}`;

const I = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
// Lucide (ISC, DEC-0162)
export const ICONS: Record<string, string> = {
  lap: I('<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>'),
  ranking: I('<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'),
  class: I('<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>'),
  cars: I('<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'),
  compare: I('<path d="M16 3h5v5"/><path d="M8 3H3v5"/><path d="M12 22v-8.3a4 4 0 0 0-1.172-2.872L3 3"/><path d="m15 9 6-6"/>'),
  community: I('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  crew: I('<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'),
  event: I('<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>'),
  track: I('<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" x2="4" y1="22" y2="15"/>'),
  driver: I('<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'),
  guide: I('<path d="M12 7v14"/><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z"/>'),
  faq: I('<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>'),
  page: I('<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/>'),
};
/** the small square in front of a row: photo, logo or icon */
export function thumb(h: Hit): string {
  if (h.kind === 'car' || h.kind === 'lap') {
    return h.ph || (h.kind === 'lap' && h.id)
      ? `<span class="ss-th ss-ph"><img src="${base}images/vehicles/${h.id}-640.webp" alt="" loading="lazy" onerror="this.remove()"></span>`
      : `<span class="ss-th"><img class="ss-logo" src="${base}images/logos/${h.logo}-gta-6-logo.svg" alt="" loading="lazy"></span>`;
  }
  if (h.kind === 'make') return `<span class="ss-th"><img class="ss-logo" src="${base}images/logos/${h.logo}-gta-6-logo.svg" alt="" loading="lazy"></span>`;
  if (h.kind === 'crew' && h.tag) return `<span class="ss-th ss-tag">${esc(h.tag)}</span>`;
  const key = h.kind === 'page' ? (h.id && ICONS[h.id] ? h.id : 'page') : h.kind && ICONS[h.kind] ? h.kind : 'page';
  return `<span class="ss-th ss-ico">${ICONS[key]}</span>`;
}

/** anonymous search log (Fausto 01.12.2026): only the term and how many results; once per term and tab */
export function logSearch(q: string, hits: number) {
  if (!backendConfigured) return;
  const key = `lr-sl:${norm(q)}`;
  try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch { /* private mode */ }
  getSupabase().rpc('log_search', { p_q: q, p_hits: hits }).then(() => {}, () => {});
}

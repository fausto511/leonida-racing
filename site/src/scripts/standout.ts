// Standout page in the browser (DEC-0268, Fausto 02.12.2026): compare, My garage, wishlist.
// Standouts are registered and collected like any car; in compare they only meet other standouts
// (pre-tuned values vs stock). Never blocks: without the backend the buttons just ask to log in.
// COPY STATUS: hint texts are Claude placeholders -> Codex (DEC-0088).
import { backendConfigured, getSupabase } from './supabase-client';
import { currentDriverId, fetchOwned, setOwned, fetchWishList, setWished } from './owned';
import { getSelected, toggleSelected, onCompareChange, kindClash } from './compare';
import { bubble, hideBubble } from './bubble';
import { STAR_SVG } from '../data/site';
import { LEADERBOARD_PLATFORM } from '../data/platforms';
import { classRowsHtml, driverRowHtml, openRowHtml, GELLHORN_ROWS } from '../data/vehicle-page';
import { loadIconIds } from './icons';
import { loadBadges } from '../data/badge';

const base = import.meta.env.BASE_URL;
const MAX_COMPARE = 4;
// mirrors public.ratings_open() (DB decides; this only picks the hint), same as scripts/vehicle.ts
const RATINGS_OPEN_AT = Date.parse('2026-11-08T12:00:00Z');
const root = document.getElementById('vp');
if (root?.dataset.standout) init(root);

function init(root: HTMLElement) {
  const $ = (id: string) => document.getElementById(id) as HTMLButtonElement;
  const id = root.dataset.id!;
  let me: string | null = null;
  let owned = new Set<string>();
  let wished = new Set<string>();
  const loginBtn = () => backendConfigured ? '<button type="button" class="btn btn-discord btn-sm" data-login>Log in with Discord</button>' : '';
  const login = (extra: string) => {
    const url = new URL(location.href);
    if (extra) url.searchParams.set(extra, '1'); url.hash = '';
    getSupabase().auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: url.toString(), scopes: 'identify email guilds.join' } });
  };
  let pendingLogin = 'own';
  document.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('[data-login]')) login(pendingLogin); });

  // ---- compare: standouts only with standouts ----
  const cmpBtn = $('vh-cmp');
  const paintCompare = () => {
    const on = getSelected().includes(id);
    cmpBtn.setAttribute('aria-pressed', String(on));
    cmpBtn.querySelector('[data-l]')!.textContent = on ? 'In compare' : 'Compare';
  };
  cmpBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const sel = getSelected();
    const clash = !sel.includes(id) && kindClash('standout');
    if (!clash && !sel.includes(id) && sel.length >= MAX_COMPARE) { bubble(cmpBtn, `You can compare up to ${MAX_COMPARE} cars. Remove one in the compare bar first.`); return; }
    toggleSelected(id, 'standout');
    paintCompare();
    if (clash) bubble(cmpBtn, 'Standouts are only compared with other standouts, so this started a new comparison.', 5000);
    else hideBubble();
  });
  onCompareChange(paintCompare);
  window.addEventListener('pageshow', paintCompare);
  paintCompare();

  // ---- My garage + wishlist ----
  const garBtn = $('vh-gar');
  const wishBtn = $('vh-wish');
  const paint = () => {
    const o = owned.has(id), w = wished.has(id);
    garBtn.setAttribute('aria-pressed', String(o));
    garBtn.querySelector('[data-l]')!.textContent = o ? 'In My garage' : 'Add to My garage';
    wishBtn.hidden = o;
    wishBtn.setAttribute('aria-pressed', String(w));
    const label = w ? 'Remove from wishlist' : 'Add to wishlist';
    wishBtn.title = label; wishBtn.setAttribute('aria-label', label);
  };
  async function toggleGarage(anchor: HTMLElement = garBtn) {
    if (!me) { pendingLogin = 'own'; bubble(anchor, `Log in to track the cars you own.${loginBtn()}`, 6000); return; }
    const next = !owned.has(id);
    garBtn.disabled = true;
    try {
      await setOwned(me, id, next);
      next ? owned.add(id) : owned.delete(id);
      if (next) wished.delete(id); // the database took it off the wishlist
      ownerCount = Math.max(0, ownerCount + (next ? 1 : -1));
      paint();
      paintOwners();
      if (next) bubble(garBtn, `Added to <a href="${base}account/">My garage</a>.`, 5000); else hideBubble();
    } catch { bubble(garBtn, 'Could not save. Please try again.'); }
    garBtn.disabled = false;
  }
  async function toggleWish() {
    if (!me) { pendingLogin = 'wish'; bubble(wishBtn, `Log in to keep a wishlist.${loginBtn()}`, 6000); return; }
    const next = !wished.has(id);
    wishBtn.disabled = true;
    try {
      await setWished(me, id, next);
      next ? wished.add(id) : wished.delete(id);
      paint();
      if (next) bubble(wishBtn, `Added to your wishlist. View it in <a href="${base}account/#wishlist">My garage → Wishlist</a>.`, 5000); else hideBubble();
    } catch { bubble(wishBtn, 'Could not save. Please try again.'); }
    wishBtn.disabled = false;
  }

  // ---- driver rating (same as regular cars, Fausto 03.12.2026) ----
  const stars = [...document.querySelectorAll<HTMLButtonElement>('#vr-stars .vr-star')];
  const avgEl = document.getElementById('vr-avg');
  const sub = document.getElementById('vr-sub');
  let avg: number | null = null, count = 0, mine: number | null = null;
  const open = () => Date.now() >= RATINGS_OPEN_AT;
  function paintRating(saved = false) {
    if (!avgEl || !sub) return;
    const shown = mine ?? (avg != null ? Math.round(avg) : 0);
    stars.forEach((s, i) => s.classList.toggle('on', i < shown));
    document.getElementById('vr-stars')!.classList.toggle('is-locked', !open());
    avgEl.hidden = avg == null;
    if (avg != null) avgEl.textContent = avg.toFixed(1);
    const base1 = avg != null ? `${count} ${count === 1 ? 'rating' : 'ratings'}` : 'Not enough ratings yet';
    let act = '';
    if (saved) act = '<span class="vr-saved">Saved</span>';
    else if (mine != null) act = `You rated it ${mine} ${STAR_SVG} · <button type="button" class="vr-act" data-rate-hint>change</button>`;
    else if (!me && backendConfigured) act = '<button type="button" class="vr-act" data-rate-hint>log in to rate</button>';
    else act = '<button type="button" class="vr-act" data-rate-hint>rate it</button>';
    sub.innerHTML = mine != null && !saved ? act : `${base1} · ${act}`;
  }
  async function loadRatingSummary() {
    const { data } = await getSupabase().from('public_vehicle_ratings').select('rating_avg, rating_count').eq('vehicle_id', id).maybeSingle();
    count = Number(data?.rating_count ?? 0);
    avg = count >= 3 && data?.rating_avg != null ? Number(data.rating_avg) : null;
  }
  async function rate(n: number, anchor: HTMLElement) {
    if (!me) { pendingLogin = ''; bubble(anchor, `Log in to rate this car.${loginBtn()}`, 6000); return; }
    if (!open()) { bubble(anchor, 'Ratings are not open yet.'); return; }
    const { error } = await getSupabase().from('vehicle_ratings').upsert({ driver_id: me, vehicle_id: id, stars: n, updated_at: new Date().toISOString() }, { onConflict: 'driver_id,vehicle_id' });
    if (error) { bubble(anchor, 'Could not save your rating. Please try again.'); return; }
    mine = n;
    paintRating(true);
    window.setTimeout(() => { loadRatingSummary().then(() => paintRating()); }, 1500);
  }
  stars.forEach((s) => s.addEventListener('click', (e) => { e.stopPropagation(); rate(Number(s.dataset.star), s); }));
  document.addEventListener('click', (e) => {
    const hint = (e.target as HTMLElement).closest<HTMLElement>('[data-rate-hint]');
    if (!hint) return;
    e.stopPropagation();
    if (!me && backendConfigured) { pendingLogin = ''; bubble(hint, `Log in to rate this car.${loginBtn()}`, 6000); }
    else bubble(hint, 'Tap 1 to 5 stars. You can change your rating any time.');
  });
  paintRating();

  // ---- owner count under the stats (same as regular cars, Fausto 03.12.2026) ----
  let ownerCount = 0;
  function paintOwners() {
    const t = document.getElementById('vs-own-t');
    if (!t) return;
    const mine = owned.has(id);
    if (mine && ownerCount <= 1) t.innerHTML = `It's in <a class="vs-own-btn" href="${base}account/">your garage</a>`;
    else if (ownerCount >= 1) t.innerHTML = `<b>${ownerCount}</b> ${ownerCount === 1 ? 'driver has' : 'drivers have'} it in their garage${mine ? ' (you too)' : ''}`;
    else t.innerHTML = 'Be the first to add it to <button type="button" class="vs-own-btn" data-add-garage>your garage</button>';
  }
  document.addEventListener('click', (e) => {
    const add = (e.target as HTMLElement).closest<HTMLElement>('[data-add-garage]');
    if (add) { e.stopPropagation(); toggleGarage(add); }
  });

  // ---- Gellhorn: fastest drivers in this standout only (Fausto 03.12.2026) ----
  type SoLap = { rank: number; driver_id: string; driver: string; lap_time_ms: number };
  async function loadDrivers() {
    const box = document.getElementById('vg-drivers');
    if (!box) return;
    const laps = () => getSupabase().from('public_standout_driver_laps').select('rank,driver_id,driver,lap_time_ms')
      .eq('track_id', 'gellhorn-international-raceway').eq('platform', LEADERBOARD_PLATFORM).eq('vehicle_id', id);
    const [{ data: top, error }, own] = await Promise.all([
      laps().lte('rank', GELLHORN_ROWS).order('rank'),
      me ? laps().eq('driver_id', me).maybeSingle() : Promise.resolve({ data: null }),
    ]);
    if (error) return;
    const rows = (top ?? []) as SoLap[];
    if (!rows.length) return; // keep the "No laps yet" tile
    const myRow = (own as { data: SoLap | null }).data;
    const ids = [...rows.map((r) => r.driver_id), myRow?.driver_id];
    const [icons, bm] = await Promise.all([loadIconIds(ids), loadBadges(getSupabase(), ids).catch(() => null)]);
    let html = rows.map((r) => driverRowHtml({ rank: r.rank, driver: r.driver, ms: r.lap_time_ms, me: r.driver_id === me, icon: icons.has(r.driver_id), badge: bm?.get(r.driver_id) })).join('');
    if (myRow && myRow.rank > GELLHORN_ROWS) html += driverRowHtml({ rank: myRow.rank, driver: myRow.driver, ms: myRow.lap_time_ms, me: true, icon: icons.has(myRow.driver_id), badge: bm?.get(myRow.driver_id) });
    else if (!myRow) html += openRowHtml();
    box.innerHTML = html;
    for (const k of ['vg-dhead', 'vg-set', 'vg-lb']) { const el = document.getElementById(k); if (el) el.hidden = false; }
    const l = document.querySelector('#vg-set [data-l]');
    if (l) l.textContent = myRow ? 'Beat your time' : 'Set a Gellhorn time';
  }

  // ---- Gellhorn: the base car's class table, base row highlighted (Fausto 03.12.2026) ----
  async function loadClass() {
    const box = document.getElementById('vg-class');
    const baseId = root.dataset.base;
    if (!box || !baseId) return;
    const ids = (box.dataset.classIds ?? '').split(' ').filter(Boolean);
    const { data, error } = await getSupabase().from('public_leaderboard_ranks').select('scope_key,lap_time_ms')
      .eq('track_id', 'gellhorn-international-raceway').eq('platform', LEADERBOARD_PLATFORM).eq('scope', 'vehicle').eq('rank', 1);
    if (error || !data?.length) return;
    const bestBy = new Map((data as { scope_key: string; lap_time_ms: number }[]).map((r) => [r.scope_key, r.lap_time_ms]));
    const rows = ids.map((cid) => ({ id: cid, ms: bestBy.get(cid) ?? null }));
    box.innerHTML = classRowsHtml(rows, baseId, box.dataset.more);
    const timed = rows.filter((r) => r.ms != null).length;
    const sub = document.getElementById('vg-csub');
    if (sub) sub.textContent = timed < ids.length ? `${timed} of ${ids.length} cars have a lap · tap a car to open it` : 'Best lap per car · tap a car to open it';
  }

  garBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleGarage(); });
  wishBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleWish(); });
  paint();

  if (!backendConfigured) return;
  (async () => {
    me = await currentDriverId();
    const url = new URL(location.href);
    const pendingOwn = url.searchParams.get('own') === '1', pendingWish = url.searchParams.get('wish') === '1';
    if (pendingOwn || pendingWish) { url.searchParams.delete('own'); url.searchParams.delete('wish'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
    const sb = getSupabase();
    loadClass().catch(() => { /* keep the build-time table */ });
    loadDrivers().catch(() => { /* keep the start tile */ });
    await Promise.all([
      loadRatingSummary().catch(() => { /* keep "not enough ratings" */ }),
      sb.from('public_vehicle_owner_counts').select('owner_count').eq('vehicle_id', id).maybeSingle().then(({ data }) => { ownerCount = Number(data?.owner_count ?? 0); }),
    ]);
    paintOwners();
    if (!me) { paintRating(); return; }
    const [o, w, r] = await Promise.all([fetchOwned(), fetchWishList(), sb.from('vehicle_ratings').select('stars').eq('driver_id', me).eq('vehicle_id', id).maybeSingle()]);
    owned = o; wished = new Set(w);
    mine = (r as { data: { stars?: number } | null }).data?.stars ?? null;
    paint();
    paintRating();
    paintOwners();
    if (pendingOwn && !owned.has(id)) toggleGarage();
    if (pendingWish && !owned.has(id) && !wished.has(id)) toggleWish();
  })().catch(() => { /* keep the static buttons */ });
}

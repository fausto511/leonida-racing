// Vehicle page in the browser (Redesign phase 5, DEC-0118): compare, My Garage,
// driver rating, owner count and live Gellhorn rows. Never blocks: every live
// step falls back to what the HTML already shows.
// COPY STATUS: hint and status texts are Claude placeholders -> Codex (DEC-0088).
import { backendConfigured, getSupabase } from './supabase-client';
import { currentDriverId, fetchOwned, setOwned, fetchWishList, setWished } from './owned';
import { getSelected, toggleSelected, onCompareChange, kindClash } from './compare';
import { bubble, hideBubble } from './bubble';
import { LEADERBOARD_PLATFORM } from '../data/platforms';
import { iconsFromRows } from './icons';
import { badgesFromRows } from '../data/badge';
import { cachedRpc, clearLiveCache } from './live-cache';
import { lapTime } from '../data/leaderboard';
import { STAR_SVG } from '../data/site';
import { classRowsHtml, driverRowHtml, openRowHtml, startTileHtml, rivalsFromClass, rivalHtml, sortClass, GELLHORN_ROWS, type ClassRow } from '../data/vehicle-page';

const base = import.meta.env.BASE_URL;
const TRACK = 'gellhorn-international-raceway';
const MAX_COMPARE = 4;
// mirrors public.ratings_open() (DB decides; this only picks the hint)
const RATINGS_OPEN_AT = Date.parse('2026-11-08T12:00:00Z') /* opened early, Fausto 08.11. */;

const root = document.getElementById('vp');
if (root) init(root);

function init(root: HTMLElement) {
  const $ = (id: string) => document.getElementById(id);
  const id = root.dataset.id!;
  const model = root.dataset.model!;
  const cls = root.dataset.class!;
  const classIds = (root.dataset.classIds ?? '').split(' ').filter(Boolean);
  const rateable = Boolean(root.dataset.rateable);
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  let me: string | null = null;
  let owned = new Set<string>();
  let wished = new Set<string>();
  let classRows: ClassRow[] | null = null; // live rows once real laps exist

  const login = (extra = '') => {
    const url = new URL(location.href);
    if (extra) url.searchParams.set(extra, '1');
    url.hash = '';
    getSupabase().auth.signInWithOAuth({ provider: 'discord', options: { redirectTo: url.toString(), scopes: 'identify email guilds.join' } });
  };
  const loginBtn = (what: string) => backendConfigured ? `<button type="button" class="btn btn-discord btn-sm" data-login="${what}">Log in with Discord</button>` : '';

  // ---- compare ---------------------------------------------------------------
  const cmpBtn = $('vh-cmp') as HTMLButtonElement;
  function paintCompare() {
    const sel = getSelected();
    cmpBtn.setAttribute('aria-pressed', String(sel.includes(id)));
    cmpBtn.querySelector('[data-l]')!.textContent = sel.includes(id) ? 'In compare' : 'Compare';
    document.querySelectorAll<HTMLElement>('[data-compare]').forEach((b) => b.setAttribute('aria-pressed', String(sel.includes(b.dataset.compare!))));
  }
  function toggleCompare(carId: string, anchor: HTMLElement) {
    const sel = getSelected();
    const clash = !sel.includes(carId) && kindClash('car'); // standouts only with standouts (DEC-0268)
    if (!clash && !sel.includes(carId) && sel.length >= MAX_COMPARE) { bubble(anchor, `You can compare up to ${MAX_COMPARE} cars. Remove one in the compare bar first.`); return; }
    toggleSelected(carId); // the compare bar at the bottom shows the selection (DEC-0176), no extra hint
    paintCompare();
    if (clash) bubble(anchor, "Standouts are only compared with other standouts, so this started a new comparison."); else hideBubble();
  }
  onCompareChange(paintCompare);
  /** "vs →" / "Compare with the class leader": head to head on the compare page (just these two);
   *  "Pick any car": the stored selection plus this car (DEC-0128). */
  function compareWith(ids: string[], anchor: HTMLElement) {
    let list = ids;
    if (ids.length === 1) {
      const sel = kindClash('car') ? [] : getSelected();
      if (!sel.includes(ids[0]) && sel.length >= MAX_COMPARE) { bubble(anchor, `You can compare up to ${MAX_COMPARE} cars. Remove one in the compare bar first.`); return; }
      list = sel.includes(ids[0]) ? sel : [...sel, ids[0]];
    }
    location.href = `${base}cars/compare/?cars=${list.map(encodeURIComponent).join(',')}`;
  }
  cmpBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleCompare(id, cmpBtn); });
  paintCompare();
  window.addEventListener('pageshow', paintCompare);

  // ---- My Garage -------------------------------------------------------------
  const garBtn = $('vh-gar') as HTMLButtonElement;
  function paintGarage() {
    const on = owned.has(id);
    garBtn.setAttribute('aria-pressed', String(on));
    garBtn.querySelector('[data-l]')!.textContent = on ? 'In My garage' : 'Add to My garage';
    document.querySelectorAll<HTMLElement>('[data-garage]').forEach((b) => {
      const o = owned.has(b.dataset.garage!);
      b.setAttribute('aria-pressed', String(o));
      b.title = o ? 'Remove from My garage' : 'Mark as owned · adds it to My garage';
    });
  }
  async function toggleGarage(carId: string, anchor: HTMLElement, pendingKey = '') {
    if (!me) {
      bubble(anchor, `Log in to track the cars you own.${loginBtn(pendingKey || 'login')}`, 6000);
      return;
    }
    const next = !owned.has(carId);
    const btn = anchor instanceof HTMLButtonElement ? anchor : null;
    if (btn) btn.disabled = true;
    try {
      await setOwned(me, carId, next);
      next ? owned.add(carId) : owned.delete(carId);
      if (next) wished.delete(carId); // the database took it off the wishlist
      paintGarage();
      paintWish();
      if (carId === id) { ownerCount = Math.max(0, ownerCount + (next ? 1 : -1)); paintOwners(); }
      if (next) {
        let seen = false;
        try { seen = localStorage.getItem('lr-garage-hint') === '1'; localStorage.setItem('lr-garage-hint', '1'); } catch { /* ignore */ }
        try { localStorage.setItem('lr-engaged', '1'); } catch { /* strip save hint on the next visit (Fausto 15.11.) */ }
        if (!seen) bubble(anchor, 'Added to My garage. You’ll find it in the account menu.', 6000);
      }
    } catch {
      bubble(anchor, 'Could not save. Please try again.');
    }
    if (btn) btn.disabled = false;
  }
  garBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleGarage(id, garBtn, 'own'); });

  // ---- Wishlist (RS-0087, DEC-0189) -------------------------------------------
  // Heart next to "Add to My Garage", only while you don't own the car; owning
  // it takes it off the wishlist (the database does that itself).
  const wishBtn = $('vh-wish') as HTMLButtonElement;
  function paintWish() {
    const on = wished.has(id);
    wishBtn.hidden = owned.has(id);
    wishBtn.setAttribute('aria-pressed', String(on));
    const label = on ? 'Remove from wishlist' : 'Add to wishlist';
    wishBtn.title = label;
    wishBtn.setAttribute('aria-label', label);
    // hearts on the "similar cars" cards (same rule as the Cars page)
    document.querySelectorAll<HTMLButtonElement>('[data-wish]').forEach((b) => {
      const cid = b.dataset.wish!, own = owned.has(cid), w = !own && wished.has(cid);
      b.setAttribute('aria-pressed', String(w));
      b.classList.toggle('is-owned', own);
      b.setAttribute('aria-disabled', String(own));
      b.title = own ? 'Already in your garage' : w ? 'Remove from wishlist' : 'Add to wishlist';
    });
  }
  async function toggleWishCard(carId: string, b: HTMLButtonElement) {
    if (!me) { bubble(b, `Log in to keep a wishlist.${loginBtn('login')}`, 6000); return; }
    if (owned.has(carId)) { bubble(b, 'Already in your garage.'); return; }
    const next = !wished.has(carId);
    b.disabled = true;
    try { await setWished(me, carId, next); next ? wished.add(carId) : wished.delete(carId); paintWish(); }
    catch { bubble(b, 'Could not save. Please try again.'); }
    b.disabled = false;
  }
  wishBtn.addEventListener('click', async (e) => {
    e.stopPropagation();
    if (!me) { bubble(wishBtn, `Log in to keep a wishlist.${loginBtn('wish')}`, 6000); return; }
    const next = !wished.has(id);
    wishBtn.disabled = true;
    try {
      await setWished(me, id, next);
      next ? wished.add(id) : wished.delete(id);
      paintWish();
      if (next) bubble(wishBtn, `Added to your wishlist. View it in <a href="${base}account/#wishlist">My garage → Wishlist</a>.`, 5000);
      else hideBubble();
    } catch {
      bubble(wishBtn, 'Could not save. Please try again.');
    }
    wishBtn.disabled = false;
  });

  // ---- owner count -------------------------------------------------------------
  let ownerCount = 0;
  function paintOwners() {
    const t = $('vs-own-t')!;
    const mine = owned.has(id);
    // V3 (Fausto 15.10.): number from the first other driver on; only you -> "It's in your garage"
    if (mine && ownerCount <= 1) t.innerHTML = `It's in <a class="vs-own-btn" href="${base}account/">your garage</a>`;
    else if (ownerCount >= 1) t.innerHTML = `<b>${ownerCount}</b> ${ownerCount === 1 ? 'driver has' : 'drivers have'} it in their garage${mine ? ' (you too)' : ''}`;
    else t.innerHTML = 'Be the first to add it to <button type="button" class="vs-own-btn" data-add-garage>your garage</button>';
  }

  // ---- rating ----------------------------------------------------------------
  const stars = [...document.querySelectorAll<HTMLButtonElement>('#vr-stars .vr-star')];
  const avgEl = $('vr-avg')!;
  const sub = $('vr-sub')!;
  let avg: number | null = null, count = 0, mine: number | null = null;
  const open = () => Date.now() >= RATINGS_OPEN_AT;
  function paintRating(saved = false) {
    const shown = mine ?? (avg != null ? Math.round(avg) : 0);
    stars.forEach((s, i) => s.classList.toggle('on', i < shown));
    $('vr-stars')!.classList.toggle('is-locked', !rateable || !open());
    avgEl.hidden = avg == null;
    if (avg != null) avgEl.textContent = avg.toFixed(1);
    const base1 = avg != null ? `${count} ${count === 1 ? 'rating' : 'ratings'}` : 'Not enough ratings yet';
    let act = '';
    if (saved) act = '<span class="vr-saved">Saved</span>';
    else if (mine != null) act = `You rated it ${mine} ${STAR_SVG} · <button type="button" class="vr-act" data-rate-hint>change</button>`;
    else if (rateable && !me && backendConfigured) act = '<button type="button" class="vr-act" data-rate-hint>log in to rate</button>';
    else if (rateable) act = '<button type="button" class="vr-act" data-rate-hint>rate it</button>';
    sub.innerHTML = mine != null && !saved ? act : act ? `${base1} · ${act}` : base1; // no break before the dot
  }
  async function rate(n: number, anchor: HTMLElement) {
    if (!rateable) { bubble(anchor, 'This car can be rated once it is officially released.'); return; }
    if (!me) { bubble(anchor, `Log in to rate this car.${loginBtn('login')}`, 6000); return; }
    if (!open()) { bubble(anchor, 'Ratings open at launch. Come back on Nov 19 and give it 1 to 5 stars.'); return; }
    const { error } = await getSupabase().from('vehicle_ratings').upsert({ driver_id: me, vehicle_id: id, stars: n, updated_at: new Date().toISOString() }, { onConflict: 'driver_id,vehicle_id' });
    if (error) { bubble(anchor, 'Could not save your rating. Please try again.'); return; }
    clearLiveCache(); // own rating: show the new average at once (DEC-0274)
    mine = n;
    paintRating(true);
    window.setTimeout(() => { loadRatingSummary().then(() => paintRating()); }, 1500);
  }
  stars.forEach((s) => s.addEventListener('click', (e) => { e.stopPropagation(); rate(Number(s.dataset.star), s); }));
  function setRatingSummary(data: { rating_avg?: number | null; rating_count?: number | null } | null) {
    const c = Number(data?.rating_count ?? 0);
    count = c;
    avg = c >= 3 && data?.rating_avg != null ? Number(data.rating_avg) : null;
  }
  // only after an own rating; the first load comes from page_vehicle_live
  async function loadRatingSummary() {
    const { data } = await getSupabase().from('public_vehicle_ratings').select('rating_avg, rating_count').eq('vehicle_id', id).maybeSingle();
    setRatingSummary(data);
  }

  // ---- clicks ----------------------------------------------------------------
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const lb = t.closest<HTMLElement>('[data-login]');
    if (lb) { login(lb.dataset.login === 'own' || lb.dataset.login === 'wish' ? lb.dataset.login : ''); return; }
    const cmp = t.closest<HTMLElement>('[data-compare]');
    if (cmp) { e.preventDefault(); e.stopPropagation(); toggleCompare(cmp.dataset.compare!, cmp); return; }
    const wc = t.closest<HTMLButtonElement>('[data-wish]');
    if (wc) { e.preventDefault(); e.stopPropagation(); toggleWishCard(wc.dataset.wish!, wc); return; }
    const gar = t.closest<HTMLElement>('[data-garage]');
    if (gar) { e.preventDefault(); e.stopPropagation(); toggleGarage(gar.dataset.garage!, gar); return; }
    const add = t.closest<HTMLElement>('[data-add-garage]');
    if (add) { e.stopPropagation(); toggleGarage(id, add, 'own'); return; }
    const hint = t.closest<HTMLElement>('[data-rate-hint]');
    if (hint) {
      e.stopPropagation();
      if (!me && backendConfigured) bubble(hint, `Log in to rate this car.${loginBtn('login')}`, 6000);
      else if (!open()) bubble(hint, 'Ratings open at launch. Come back on Nov 19 and give it 1 to 5 stars.');
      else bubble(hint, 'Tap 1 to 5 stars. You can change your rating any time.');
      return;
    }
    const vs = t.closest<HTMLElement>('[data-vs]');
    if (vs) { e.preventDefault(); compareWith([id, vs.dataset.vs!], vs); return; }
    const lead = t.closest<HTMLElement>('[data-vs-leader]');
    if (lead) {
      e.preventDefault();
      const top = classRows ? sortClass(classRows).find((r) => r.ms != null) : null;
      const leaderId = top?.id ?? document.querySelector<HTMLAnchorElement>('#vg-class .vg-crow:not(.no-lap)')?.getAttribute('href')?.split('/').filter(Boolean).pop() ?? null;
      if (!leaderId) { bubble(lead, `No ${cls} has a Gellhorn lap yet.`); return; }
      if (leaderId === id) { bubble(lead, `The ${esc(model)} leads the ${esc(cls)} class.`); return; }
      compareWith([id, leaderId], lead);
      return;
    }
    const any = t.closest<HTMLElement>('[data-pick-any]');
    if (any) { e.preventDefault(); compareWith([id], any); return; }
    if (!t.closest('.lr-bubble')) hideBubble();
  });

  // ---- live Gellhorn ---------------------------------------------------------
  type RankRow = { scope_key: string; rank: number; driver_id: string; driver: string; lap_time_ms: number };
  // All public live data of this page in one call (page_vehicle_live, DEC-0274), cached 5 min in this tab.
  type Live = { best: { scope_key: string; lap_time_ms: number }[]; top: RankRow[]; own: RankRow | null; owner_count: number;
    rating: { rating_avg: number | null; rating_count: number } | null; icons: string[]; badges: unknown };
  async function loadGellhorn(live: Live) {
    const best = live.best;
    if (!best?.length) return; // no real lap anywhere yet -> keep the sample
    const bestBy = new Map(best.map((r) => [r.scope_key, r.lap_time_ms]));
    classRows = classIds.map((cid) => ({ id: cid, ms: bestBy.get(cid) ?? null }));
    $('vg-flag')!.hidden = true;
    $('vg-class')!.innerHTML = classRowsHtml(classRows, id, $('vg-class')!.dataset.more);
    const timed = classRows.filter((r) => r.ms != null).length;
    $('vg-csub')!.textContent = timed < classIds.length ? `${timed} of ${classIds.length} cars have a lap · tap a car to open it` : 'Best lap per car · tap a car to open it';
    // value tile
    const mineBest = bestBy.get(id) ?? null;
    // the Gellhorn tile left the panel (DEC-0249); keep this for when it returns
    const tile = $('vt-lap');
    const v = tile?.querySelector<HTMLElement>('[data-v]'), s = tile?.querySelector<HTMLElement>('[data-s]');
    if (!v || !s) { /* no tile */ }
    else if (mineBest != null) {
      const rank = 1 + classRows.filter((r) => r.ms != null && r.ms < mineBest).length;
      v.textContent = lapTime(mineBest); v.classList.remove('is-tba');
      s.textContent = `#${rank} of ${classIds.length} in ${cls} ↓`;
    } else { v.textContent = 'No lap yet'; v.classList.add('is-tba'); s.textContent = 'Submit the first lap\u00a0↓'; }
    // rivals
    const rv = rivalsFromClass(classRows, id);
    if (rv) { $('vh2h-list') && ($('vh2h-list')!.innerHTML = rv.map((r) => rivalHtml(r.id, r.note, id)).join('')); $('vh2h-sub') && ($('vh2h-sub')!.textContent = 'Closest matches at Gellhorn'); }
    // drivers in this car
    const rows = (live.top ?? []).slice(0, GELLHORN_ROWS);
    const myRow = me ? live.own : null;
    const box = $('vg-drivers')!;
    const has = rows.length > 0;
    ($('vg-dhead') as HTMLElement).hidden = !has;
    ($('vg-set') as HTMLElement).hidden = !has;
    ($('vg-lb') as HTMLElement).hidden = !has;
    ($('vg-how') as HTMLElement).hidden = has;
    if (!has) { box.innerHTML = startTileHtml(model, `${base}time-attack/submit/`); return; }
    const icons = iconsFromRows(live.icons), bm = badgesFromRows(live.badges); // ICON (DEC-0215) + Driver Badge (DEC-0230)
    let html = rows.map((r) => driverRowHtml({ rank: r.rank, driver: r.driver, ms: r.lap_time_ms, me: r.driver_id === me, icon: icons.has(r.driver_id), badge: bm?.get(r.driver_id) })).join('');
    if (myRow && myRow.rank > GELLHORN_ROWS) html += driverRowHtml({ rank: myRow.rank, driver: myRow.driver, ms: myRow.lap_time_ms, me: true, icon: icons.has(myRow.driver_id), badge: bm?.get(myRow.driver_id) });
    else if (!myRow) html += openRowHtml();
    box.innerHTML = html;
    $('vg-set')!.querySelector('[data-l]')!.textContent = myRow ? 'Beat your time' : 'Set a Gellhorn time';
  }

  // ---- sample until launch: painted from data-sample (never in the crawlable HTML) ----
  function showSample() {
    const drv = $('vg-drivers'), cl = $('vg-class'), cs = $('vg-csub'), rl = $('vh2h-list');
    if (!drv?.dataset.sample) return;
    drv.innerHTML = drv.dataset.sample;
    ($('vg-dhead') as HTMLElement).hidden = false;
    ($('vg-set') as HTMLElement).hidden = false;
    ($('vg-lb') as HTMLElement).hidden = false;
    ($('vg-how') as HTMLElement).hidden = true;
    if (cl?.dataset.sample) cl.innerHTML = cl.dataset.sample;
    if (cs?.dataset.sample) cs.textContent = cs.dataset.sample;
    if (rl?.dataset.sample) { rl.innerHTML = rl.dataset.sample; const sub = $('vh2h-sub'); if (sub) sub.textContent = 'Closest matches at Gellhorn'; }
    $('vg-flag')!.hidden = false;
  }

  // ---- start -----------------------------------------------------------------
  showSample();
  paintRating();
  if (!backendConfigured) return;
  (async () => {
    me = await currentDriverId();
    const sb = getSupabase();
    const liveP = cachedRpc<Live>(sb, `veh:${id}:${me ?? ''}`, 'page_vehicle_live',
      { p_vehicle: id, p_track: TRACK, p_platform: LEADERBOARD_PLATFORM, p_rows: GELLHORN_ROWS, p_driver: me });
    liveP.then((live) => { if (live) return loadGellhorn(live); }).catch(() => { /* keep the sample */ });
    const url = new URL(location.href);
    const pendingOwn = url.searchParams.get('own') === '1';
    const pendingWish = url.searchParams.get('wish') === '1';
    if (pendingOwn || pendingWish) { url.searchParams.delete('own'); url.searchParams.delete('wish'); history.replaceState(null, '', url.pathname + url.search + url.hash); }
    const [ownedSet, live, mineRes, wishList] = await Promise.all([
      me ? fetchOwned() : Promise.resolve(new Set<string>()),
      liveP.catch(() => null),
      me ? sb.from('vehicle_ratings').select('stars').eq('driver_id', me).eq('vehicle_id', id).maybeSingle() : Promise.resolve({ data: null }),
      me ? fetchWishList() : Promise.resolve([] as string[]),
    ]);
    owned = ownedSet;
    wished = new Set(wishList as string[]);
    setRatingSummary(live?.rating ?? null);
    ownerCount = Number(live?.owner_count ?? 0);
    mine = (mineRes as { data: { stars?: number } | null }).data?.stars ?? null;
    paintGarage();
    paintWish();
    paintOwners();
    paintRating();
    if (pendingOwn && me && !owned.has(id)) toggleGarage(id, garBtn);
    if (pendingWish && me && !owned.has(id) && !wished.has(id)) wishBtn.click();
  })().catch(() => { /* keep the static page */ });
}

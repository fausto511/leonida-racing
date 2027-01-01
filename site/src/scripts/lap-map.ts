// Lap Analyzer: the lap on a 3D track map (Fausto 01.01.2027). Canvas 2D, no library. Colours come from the design tokens:
// lime = faster, white = about the same, orange = slower, coral = the three biggest losses. The track has one width everywhere (Fausto).
import { GELLHORN_SECTORS as S, type GellhornSector } from '../data/gellhorn-sectors';
import { TRACK_POINTS as P, TRACK_LENGTH as T } from '../data/gellhorn-track';
import { speedHtml } from '../data/units';

/** you/ref: sector times in s. you = null: not readable (finish time missing). unsure: a checkpoint was hard to read. */
export type LapMapRow = { n: number; you: number | null; ref: number; unsure: boolean };
export type LapMapOptions = { rows: LapMapRow[]; watchLap: (sector: number) => void; refUrl: (sector: number) => string };

const HEIGHT = 2; // height scale (Fausto: true height is hard to see, x4 too much)
const BASE = 8; // the track sits this far above the ground plane
const EVEN = 0.05; // s: within this it counts as the same
const N = P.length;
const COLS = S.length;

const icon = (p: string) => `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  up: icon('<path d="M16 7h6v6"/><path d="m22 7-8.5 8.5-5-5L2 17"/>'),
  down: icon('<path d="M16 17h6v-6"/><path d="m22 17-8.5-8.5-5 5L2 7"/>'),
  play: icon('<polygon points="6 3 20 12 6 21 6 3"/>'),
  pause: icon('<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>'),
  prev: icon('<path d="m15 18-6-6 6-6"/>'),
  next: icon('<path d="m9 18 6-6-6-6"/>'),
  reset: icon('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
};
const fmt = (s: number) => { const ms = Math.round(s * 1000); return `${Math.floor(ms / 60000)}:${((ms % 60000) / 1000).toFixed(3).padStart(6, '0')}`; };
const sign = (d: number, k = 3) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(k)}`;
const tone = (d: number | null) => (d === null ? '' : d > EVEN ? 'is-slow' : d < -EVEN ? 'is-fast' : '');
type GroupKey = 'corner' | 'fast' | 'up' | 'down';
const GROUPS: Record<GroupKey, [string, (s: GellhornSector) => boolean]> = {
  corner: ['Corners', (s) => s.corner],
  fast: ['Fast parts', (s) => !s.corner],
  up: ['Uphill', (s) => s.slope === 'up'],
  down: ['Downhill', (s) => s.slope === 'down'],
};
const SECTOR_OF = P.map((p) => { const k = S.findIndex((s) => p.m >= s.from && p.m < s.to); return k < 0 ? COLS - 1 : k; });

/** position on the track m metres after the start line: [x, y, height] */
function posAt(m: number): [number, number, number] {
  m = ((m % T) + T) % T;
  let a = 0, b = N - 1;
  while (a < b) { const k = (a + b + 1) >> 1; if (P[k].m <= m) a = k; else b = k - 1; }
  const p = P[a], q = P[(a + 1) % N], end = a + 1 < N ? q.m : T, f = (m - p.m) / (end - p.m || 1);
  return [p.x + f * (q.x - p.x), p.y + f * (q.y - p.y), p.h + f * (q.h - p.h)];
}

/** One or two sentences about the lap. Plain rules, no AI. Names a weak spot only when both the sum and the loss per second agree. */
function summary(rows: LapMapRow[], diff: (number | null)[], big: number[]): string {
  const sum = (k: GroupKey) => rows.reduce((a, _, i) => a + (GROUPS[k][1](S[i]) ? diff[i] ?? 0 : 0), 0);
  const time = (k: GroupKey) => rows.reduce((a, r, i) => a + (GROUPS[k][1](S[i]) && diff[i] !== null ? r.ref : 0), 0) || 1;
  const total = diff.reduce((a: number, d) => a + (d ?? 0), 0);
  const cmp = (a: GroupKey, b: GroupKey) => {
    const x = sum(a) - sum(b), ra = sum(a) / time(a), rb = sum(b) / time(b);
    return x * (ra - rb) > 0 && Math.abs(x) > 0.1 && Math.abs(ra - rb) > 0.2 * Math.max(Math.abs(ra), Math.abs(rb)) ? Math.sign(x) : 0;
  };
  const out: string[] = [];
  const full = diff.every((d) => d !== null);
  if (full) out.push(Math.abs(total) < 0.005 ? 'You’re level with the reference lap.' : `You’re ${Math.abs(total).toFixed(2)} s ${total > 0 ? 'behind' : 'ahead'}.`);
  if (total > 0) {
    const c = cmp('corner', 'fast'), h = cmp('up', 'down');
    out.push(c > 0 ? 'You lose the most in the corners.' : c < 0 ? 'You lose the most on the fast parts.' : 'You lose about as much in corners as on the fast parts.');
    if (h) out.push(h > 0 ? 'Uphill costs you more than downhill.' : 'Downhill costs you more than uphill.');
  }
  if (big.length) {
    const names = [...big].sort((a, b) => a - b).map((i) => String(i + 1)); const last = names.pop();
    const list = names.length ? `sectors ${names.join(', ')} and ${last}, together` : `sector ${last},`;
    const lost = big.reduce((a, i) => a + (diff[i] ?? 0), 0).toFixed(2);
    out.push(total > 0 ? `Your biggest loss${big.length > 1 ? 'es are' : ' is'} ${list} ${lost} s.` : `You still lose time in ${list} ${lost} s.`);
  }
  const sure = diff.map((d, i) => (d === null || rows[i].unsure ? 0 : d)); const best = sure.indexOf(Math.min(...sure));
  if (sure[best] < -0.1) out.push(`Your best sector is ${best + 1}: ${Math.abs(sure[best]).toFixed(2)} s faster than the reference.`);
  return out.join(' ');
}

/** Draws the whole block into root and returns a function that stops everything. */
export function mountLapMap(root: HTMLElement, { rows, watchLap, refUrl }: LapMapOptions): () => void {
  const diff = rows.map((r) => (r.you === null ? null : r.you - r.ref));
  const cum = (v: (number | null)[]) => v.reduce<number[]>((a, x) => [...a, a[a.length - 1] + (x ?? 0)], [0]);
  const cumYou = cum(rows.map((r) => r.you)), cumRef = cum(rows.map((r) => r.ref));
  const complete = rows.every((r) => r.you !== null);
  // the three biggest losses; sectors with a hard-to-read checkpoint don't count
  const big = diff.map((d, i) => [d ?? 0, i]).filter(([d, i]) => d > EVEN && !rows[i].unsure).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i);
  let sel = big[0] ?? 0, group: GroupKey | null = null;

  const css = getComputedStyle(document.documentElement); const v = (n: string) => css.getPropertyValue(n).trim();
  const C = { lime: v('--lr-lime'), text: v('--lr-text'), orange: v('--lr-orange'), coral: v('--lr-coral'), card: v('--lr-card'), muted: v('--lr-muted'), side: v('--lr-line-soft'), sideOn: v('--lr-line-strong') };
  // the sides are solid: token line colour mixed onto the card colour once, so overlapping pieces show no stripes
  const solid = (over: string) => { const t = document.createElement('canvas').getContext('2d')!; t.fillStyle = C.card; t.fillRect(0, 0, 1, 1); t.fillStyle = over; t.fillRect(0, 0, 1, 1); const [r, gr, b] = t.getImageData(0, 0, 1, 1).data; return `rgb(${r},${gr},${b})`; };
  const side = solid(C.side), sideOn = solid(C.sideOn);
  const font = css.getPropertyValue('--gh-font-body') || 'sans-serif';
  const color = (i: number) => { const d = diff[i]; return d === null ? C.muted : big.includes(i) ? C.coral : d > EVEN ? C.orange : d < -EVEN ? C.lime : C.text; };
  const inGroup = (i: number) => !group || GROUPS[group][1](S[i]);

  root.innerHTML = `
    <div class="lm-say card"><p></p><div class="lm-groups" role="group" aria-label="Highlight on the map"></div></div>
    <div class="lm card">
      <div class="lm-view">
        <canvas tabindex="0" role="img" aria-label="3D track map of your lap. The same times are in the bars and the table below."></canvas>
        <p class="lm-leg"><span><i style="background:var(--lr-lime)"></i>faster</span><span><i style="background:var(--lr-text)"></i>about the same</span><span><i style="background:var(--lr-orange)"></i>slower</span><span><i style="background:var(--lr-coral)"></i>your biggest losses</span><span>height × ${HEIGHT}</span></p>
        <div class="lm-now"></div>
        <div class="lm-bar"><button type="button" class="btn btn-s btn-md lm-play"></button><button type="button" class="btn btn-s btn-md lm-ib lm-reset" aria-label="Reset the view" title="Reset the view">${I.reset}</button><span class="lm-clock tnum"></span></div>
      </div>
      <div class="lm-pan" aria-live="polite"></div>
      <div class="lm-strip"><p>Time lost (up) or gained (down) in each sector</p><div class="lm-bars"></div></div>
    </div>`;
  const q = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const cv = q<HTMLCanvasElement>('canvas'), g = cv.getContext('2d')!, pan = q('.lm-pan'), bars = q('.lm-bars'), groups = q('.lm-groups'), now = q('.lm-now'), clock = q('.lm-clock'), playBtn = q<HTMLButtonElement>('.lm-play');
  q('.lm-say p').textContent = summary(rows, diff, big);

  // ---- drawing ----
  type Pt = [number, number, number]; // screen x, screen y, depth (larger = further away)
  let yaw = 0, pitch = 0, playT: number | null = null, raf = 0, proj: (x: number, y: number, h: number) => Pt = () => [0, 0, 0];
  let top: Pt[] = [], foot: Pt[] = [], hidden: boolean[] = [];
  const home = () => { yaw = -0.12; pitch = 0.72; }; home();
  const at = (m: number): Pt => { const [x, y, h] = posAt(m); return proj(x, y, h + BASE); };
  /** is this point behind the side of a nearer piece of track? */
  const isHidden = (p: Pt): boolean => {
    for (let j = 0; j < N; j++) {
      const k = (j + 1) % N, ax = top[j][0], bx = top[k][0];
      if (ax === bx || p[0] < Math.min(ax, bx) || p[0] > Math.max(ax, bx)) continue;
      const f = (p[0] - ax) / (bx - ax), mix = (a: number, b: number) => a + f * (b - a);
      if (mix(top[j][2], top[k][2]) < p[2] - 14 && p[1] > mix(top[j][1], top[k][1]) + 1 && p[1] < mix(foot[j][1], foot[k][1])) return true;
    }
    return false;
  };
  function draw() {
    const w = cv.clientWidth, h = cv.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.lineJoin = 'round';
    const c = Math.cos(yaw), s = Math.sin(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
    const raw = (x: number, y: number, z: number): Pt => { const X = x * c - y * s, Y = x * s + y * c; return [X, -Y * sp - z * HEIGHT * cp, Y]; };
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const p of P) { const a = raw(p.x, p.y, p.h + BASE), b = raw(p.x, p.y, 0); x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, b[1]); }
    const small = w < 560, narrow = getComputedStyle(now).display !== 'none', padTop = small ? 62 : 48, padBottom = narrow ? 126 : 62, W = small ? 0.8 : 1;
    const k = Math.min((w - 56) / (x1 - x0), (h - padTop - padBottom) / (y1 - y0)), ox = w / 2 - ((x0 + x1) / 2) * k, oy = padTop + (h - padTop - padBottom) / 2 - ((y0 + y1) / 2) * k;
    proj = (x, y, z) => { const a = raw(x, y, z); return [ox + a[0] * k, oy + a[1] * k, a[2]]; };
    top = P.map((p) => proj(p.x, p.y, p.h + BASE)); foot = P.map((p) => proj(p.x, p.y, 0));
    hidden = top.map(isHidden);
    // sides, far to near
    const order = [...top.keys()].sort((a, b) => top[b][2] - top[a][2]);
    for (const i of order) {
      const j = (i + 1) % N;
      g.beginPath(); g.moveTo(top[i][0], top[i][1]); g.lineTo(top[j][0], top[j][1]); g.lineTo(foot[j][0], foot[j][1]); g.lineTo(foot[i][0], foot[i][1]); g.closePath();
      g.fillStyle = g.strokeStyle = SECTOR_OF[i] === sel ? sideOn : side; g.fill(); g.lineWidth = 0.8; g.stroke();
    }
    // track: only the visible runs of each sector, all with the same width
    const runs = S.map((sec) => {
      const pts: { p: Pt; hid: boolean }[] = []; const edge = (m: number) => { const p = at(m); pts.push({ p, hid: isHidden(p) }); };
      edge(sec.from); P.forEach((p, i) => { if (p.m > sec.from && p.m < sec.to) pts.push({ p: top[i], hid: hidden[i] }); }); edge(Math.min(sec.to, T - 0.01));
      const out: Pt[][] = []; let run: Pt[] | null = null;
      for (const { p, hid } of pts) { if (hid) run = null; else { if (!run) out.push((run = [])); run.push(p); } }
      return out;
    });
    const line = (i: number, stroke: string, lw: number, cap: CanvasLineCap) => { g.beginPath(); runs[i].forEach((r) => r.forEach((p, n) => (n ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])))); g.lineCap = cap; g.strokeStyle = stroke; g.lineWidth = lw * W; g.stroke(); };
    line(sel, C.text, 16, 'round');
    S.forEach((_, i) => line(i, C.card, 11.5, 'butt'));
    S.forEach((_, i) => { const on = inGroup(i); g.globalAlpha = on ? 1 : 0.22; if (rows[i].unsure) g.setLineDash([7, 4]); line(i, on ? color(i) : C.muted, 7.5, 'butt'); g.setLineDash([]); });
    g.globalAlpha = 1;
    // checkpoints
    S.slice(0, -1).forEach((sec) => { const p = at(sec.to); if (isHidden(p)) return; g.beginPath(); g.arc(p[0], p[1], 3.6 * W, 0, 7); g.fillStyle = C.card; g.fill(); g.lineWidth = 1.6; g.strokeStyle = C.text; g.stroke(); });
    // start line
    const a = at(0), b = at(8), vx = b[0] - a[0], vy = b[1] - a[1], vl = Math.hypot(vx, vy) || 1;
    if (!isHidden(a)) { g.beginPath(); g.moveTo(a[0] - (vy / vl) * 12, a[1] + (vx / vl) * 12); g.lineTo(a[0] + (vy / vl) * 12, a[1] - (vx / vl) * 12); g.lineCap = 'round'; g.strokeStyle = C.text; g.lineWidth = 3; g.stroke(); }
    // sector numbers: the free spot around the sector that is furthest from the track
    for (const i of new Set([...big.filter(inGroup), sel])) {
      const m = at((S[i].from + S[i].to) / 2); let spot: [number, number] = [m[0], m[1] - 25], best = -1;
      for (let n = 0; n < 16; n++) {
        const x = m[0] + Math.cos((n * Math.PI) / 8) * 25, y = m[1] + Math.sin((n * Math.PI) / 8) * 25;
        if (y < padTop + 8 || x < 16 || x > w - 16) continue;
        let d = Infinity; for (const p of top) d = Math.min(d, Math.hypot(p[0] - x, p[1] - y));
        if (d > best + 0.5) { best = d; spot = [x, y]; }
      }
      g.beginPath(); g.arc(spot[0], spot[1], 13, 0, 7); g.fillStyle = i === sel ? C.text : color(i); g.fill(); g.lineWidth = 3; g.strokeStyle = C.card; g.stroke();
      g.fillStyle = C.card; g.font = `700 13px ${font}`; g.textAlign = 'center'; g.fillText(String(i + 1), spot[0], spot[1] + 4.5);
    }
    // replay: you = solid dot, reference = ring. Between two checkpoints the position is estimated.
    if (playT !== null) for (const [times, you] of [[cumRef, false], [cumYou, true]] as [number[], boolean][]) {
      let i = 0; while (i < COLS - 1 && times[i + 1] <= playT) i++;
      const u = Math.min(1, (playT - times[i]) / (times[i + 1] - times[i])), p = at(Math.min(T - 0.1, S[i].from + u * (S[i].to - S[i].from)));
      g.globalAlpha = isHidden(p) ? 0.45 : 1; g.beginPath(); g.arc(p[0], p[1], you ? 9 : 8, 0, 7); g.fillStyle = you ? C.text : C.card; g.fill(); g.lineWidth = 3; g.strokeStyle = you ? C.card : C.text; g.stroke(); g.globalAlpha = 1;
    }
  }

  // ---- panel, bars, groups ----
  function panel() {
    const i = sel, s = S[i], r = rows[i], d = diff[i], gap = r.you === null ? null : cumYou[i + 1] - cumRef[i + 1];
    const mph = (t: number) => speedHtml(Math.round((s.length / t) * 2.23694));
    const next = i + 1 < COLS ? diff[i + 1] : null;
    const hint = r.you === null ? 'We couldn’t read the finish time. Enter your lap time above to see this sector.'
      : r.unsure ? 'A checkpoint was hard to read here, so this time can be off by a few tenths.'
      : d! < -EVEN ? 'You’re faster than the reference here.' : d! <= EVEN ? 'Practically the same as the reference.'
      : s.corner && next !== null && next > EVEN && !rows[i + 1].unsure ? 'You lose time here and in the next sector too. That often comes from the corner exit.'
      : big.includes(i) ? 'One of the sectors where you lose the most.' : '';
    pan.innerHTML = `
      <div class="lm-ph"><span>Sector ${i + 1} of ${COLS}</span><div><button type="button" class="btn btn-s btn-md lm-ib" data-step="-1" aria-label="Previous sector">${I.prev}</button><button type="button" class="btn btn-s btn-md lm-ib" data-step="1" aria-label="Next sector">${I.next}</button></div></div>
      <h3>${s.name}</h3>
      <p class="lm-tags"><span>${s.slope === 'up' ? `${I.up}Uphill` : s.slope === 'down' ? `${I.down}Downhill` : 'Level'}</span><span>${s.corner ? 'Mostly corner' : 'Mostly fast'}</span></p>
      <p class="lm-big tnum ${tone(d)}">${d === null ? '–' : `${r.unsure ? '≈ ' : ''}${sign(d)} s`} <small>in this sector</small></p>
      <table class="lm-t tnum"><thead><tr><th></th><th>You</th><th>Reference</th></tr></thead><tbody>
        <tr><th>Sector time</th><td>${r.you === null ? '–' : r.you.toFixed(3)}</td><td>${r.ref.toFixed(3)}</td></tr>
        <tr><th>Average speed</th><td>${r.you === null ? '–' : mph(r.you)}</td><td>${mph(r.ref)}</td></tr>
        <tr><th>${i < COLS - 1 ? `Clock at CP ${i + 1}` : 'Finish'}</th><td>${r.you === null ? '–' : fmt(cumYou[i + 1])}</td><td>${fmt(cumRef[i + 1])}</td></tr>
        <tr><th>Gap so far</th><td class="${tone(gap)}">${gap === null ? '–' : sign(gap)}</td><td></td></tr></tbody></table>
      ${hint ? `<p class="lm-hint">${hint}</p>` : ''}
      <div class="lm-btns"><button type="button" class="btn btn-p btn-md" data-watch>Watch your lap</button><a class="btn btn-s btn-md" href="${refUrl(i + 1)}" target="_blank" rel="noopener">Reference ↗</a></div>`;
    now.innerHTML = `<span>${i + 1}. ${s.name}</span><span class="tnum ${tone(d)}">${d === null ? '–' : `${sign(d)} s`}</span>`;
  }
  const known = diff.map((d) => d ?? 0), hi = Math.max(...known, 0), lo = Math.min(...known, 0), scale = 90 / (hi - lo || 1);
  bars.innerHTML = rows.map((r, i) => {
    const h = Math.max(3, Math.abs(known[i]) * scale);
    return `<button type="button" aria-label="Sector ${i + 1}, ${S[i].name}: ${diff[i] === null ? 'no time' : `${sign(known[i])} seconds`}" title="${i + 1}. ${S[i].name}: ${diff[i] === null ? '–' : `${sign(known[i])} s`}"><i style="top:${known[i] >= 0 ? hi * scale + 3 - h : hi * scale + 3}px;height:${h}px;background:${color(i)}"${r.unsure ? ' class="is-unsure"' : ''}></i><em>${i + 1}</em></button>`;
  }).join('');
  groups.innerHTML = (Object.keys(GROUPS) as GroupKey[]).map((k) => {
    const sum = rows.reduce((a, _, i) => a + (GROUPS[k][1](S[i]) ? known[i] : 0), 0);
    return `<button type="button" class="btn btn-s btn-md" data-g="${k}">${GROUPS[k][0]} <span class="tnum ${tone(sum)}">${sign(sum, 2)} s</span></button>`;
  }).join('');
  const marks = () => {
    [...bars.children].forEach((b, i) => { b.setAttribute('aria-pressed', String(i === sel)); b.classList.toggle('is-dim', !inGroup(i)); });
    groups.querySelectorAll<HTMLElement>('[data-g]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === group)));
  };
  const pick = (i: number) => { sel = (i + COLS) % COLS; panel(); marks(); draw(); };
  const playLabel = () => { playBtn.innerHTML = raf ? `${I.pause}Pause` : `${I.play}Play lap`; pan.setAttribute('aria-live', raf ? 'off' : 'polite'); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; playLabel(); };

  bars.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest('button'); if (b) pick([...bars.children].indexOf(b)); });
  groups.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-g]'); if (!b) return;
    const k = b.dataset.g as GroupKey; group = group === k ? null : k;
    pick(group ? [...S.keys()].filter((i) => inGroup(i) && diff[i] !== null).sort((x, y) => known[y] - known[x])[0] : sel);
  });
  pan.addEventListener('click', (e) => {
    const t = e.target as HTMLElement, step = t.closest<HTMLElement>('[data-step]');
    if (step) { const d = step.dataset.step!; pick(sel + Number(d)); pan.querySelector<HTMLElement>(`[data-step="${d}"]`)?.focus(); }
    else if (t.closest('[data-watch]')) { if (raf) stop(); watchLap(sel + 1); }
  });
  playBtn.hidden = !complete;
  playBtn.addEventListener('click', () => {
    if (raf) { stop(); return; }
    playT ??= 0; let last = performance.now();
    const frame = (t: number) => {
      playT = playT! + ((t - last) / 1000) * 6; last = t; // six times as fast as the lap
      if (playT >= Math.max(cumYou[COLS], cumRef[COLS])) { playT = null; clock.textContent = ''; stop(); draw(); return; }
      let i = 0; while (i < COLS - 1 && cumYou[i + 1] <= playT) i++;
      if (i !== sel) pick(i); else draw();
      clock.innerHTML = `${fmt(playT).slice(0, -2)} <i></i>You <i class="is-ring"></i>Ref.`; raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame); playLabel();
  });
  q('.lm-reset').addEventListener('click', () => { home(); draw(); });

  // turn by dragging, choose a sector by clicking the track
  const hit = (e: PointerEvent) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let k = -1, m = 26; top.forEach((p, i) => { if (hidden[i]) return; const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; k = i; } }); return k < 0 ? -1 : SECTOR_OF[k]; };
  let drag: { x: number; y: number; way: number } | null = null, pending = 0;
  const later = () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; draw(); }); };
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, way: 0 }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) { cv.classList.toggle('is-hit', hit(e) >= 0); return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.way += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
    if (drag.way > 6) { yaw += dx * 0.008; if (e.pointerType === 'mouse') pitch = Math.max(0.3, Math.min(1.5, pitch + dy * 0.006)); later(); }
  });
  cv.addEventListener('pointerup', (e) => { if (drag && drag.way <= 6) { const k = hit(e); if (k >= 0) pick(k); } drag = null; });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('keydown', (e) => { const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0; if (d) { e.preventDefault(); pick(sel + d); } });
  const ro = new ResizeObserver(later); ro.observe(cv);

  playLabel(); pick(sel);
  return () => { cancelAnimationFrame(raf); cancelAnimationFrame(pending); ro.disconnect(); };
}

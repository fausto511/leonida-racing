// Lap Analyzer core (Fausto 08.12.2026): reads the Gellhorn Time Trial HUD from a lap video in the browser.
// Mirrors the reference implementation Gellhorn Labs/sektoren-test/skript/hud.py + pipe.py:
//  - countdown (top centre) jumps by +10 s at every checkpoint -> checkpoint frames
//  - race clock (bottom right) = game time -> split at each checkpoint
// Digits are read by template matching (the HUD font is fixed; two HUD styles seen, both in the templates).
import TPL from '../data/lap-analyzer-templates.json';

const TW = 12, TH = 18;
export const W = 1280, H = 720;
// regions in 1280x720 coordinates
export const RA = { x: 540, y: 50, w: 200, h: 80 };   // countdown
export const RB = { x: 1000, y: 596, w: 280, h: 104 }; // race clock

type Tpl = { label: Int8Array; data: Float32Array[] };
function loadTpl(rows: [number, string][]): Tpl {
  return { label: Int8Array.from(rows.map((r) => r[0])), data: rows.map((r) => Float32Array.from(r[1], (c) => Number(c) / 9)) };
}
const T_CLK = loadTpl((TPL as any).clk), T_CD = loadTpl((TPL as any).cd);
// countdown digits at a higher resolution (16x24) for the fine search: 0 and 9 are too close at 12x18 in some HUD fonts
export const G16 = { w: 16, h: 24 }; const T_CD16 = loadTpl((TPL as any).cd16);

/** gray values of a region of the 1280x720 canvas */
export function grayRegion(img: ImageData, r: { x: number; y: number; w: number; h: number }): Uint8Array {
  const out = new Uint8Array(r.w * r.h), d = img.data, iw = img.width;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const p = ((r.y + y) * iw + r.x + x) * 4;
    out[y * r.w + x] = (d[p] * 299 + d[p + 1] * 587 + d[p + 2] * 114) / 1000;
  }
  return out;
}

type Comp = [number, number, number, number, number]; // x0, y0, w, h, label
function comps(b: Uint8Array, w: number, h: number): { cs: Comp[]; lab: Int32Array } {
  const lab = new Int32Array(w * h); const cs: Comp[] = []; let cur = 0; const st: number[] = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!b[i] || lab[i]) continue;
    cur++; lab[i] = cur; st.push(i); let x0 = x, x1 = x, y0 = y, y1 = y;
    while (st.length) {
      const p = st.pop()!; const py = (p / w) | 0, px = p - py * w;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (py + 1 < h && b[p + w] && !lab[p + w]) { lab[p + w] = cur; st.push(p + w); }
      if (py > 0 && b[p - w] && !lab[p - w]) { lab[p - w] = cur; st.push(p - w); }
      if (px + 1 < w && b[p + 1] && !lab[p + 1]) { lab[p + 1] = cur; st.push(p + 1); }
      if (px > 0 && b[p - 1] && !lab[p - 1]) { lab[p - 1] = cur; st.push(p - 1); }
    }
    cs.push([x0, y0, x1 - x0 + 1, y1 - y0 + 1, cur]);
  }
  return { cs, lab };
}

function glyph(lab: Int32Array, w: number, c: Comp, TW = 12, TH = 18): Float32Array {
  const [x0, y0, cw, ch, l] = c;
  const bw = Math.max(cw, Math.round(0.7 * ch)); const pad = Math.floor((bw - cw) / 2);
  const v = new Float32Array(TW * TH);
  for (let ty = 0; ty < TH; ty++) {
    const ya = Math.floor((ty * ch) / TH), yb = Math.max(ya + 1, Math.floor(((ty + 1) * ch) / TH));
    for (let tx = 0; tx < TW; tx++) {
      const xa = Math.floor((tx * bw) / TW), xb = Math.max(xa + 1, Math.floor(((tx + 1) * bw) / TW));
      let s = 0, n = 0;
      for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) {
        n++; const sx = xx - pad;
        if (sx >= 0 && sx < cw && lab[(y0 + yy) * w + x0 + sx] === l) s++;
      }
      v[ty * TW + tx] = s / n;
    }
  }
  return v;
}

function lines(g: Uint8Array, w: number, h: number, thr: number, merge = false) {
  const b = new Uint8Array(w * h); for (let i = 0; i < b.length; i++) b[i] = g[i] > thr ? 1 : 0;
  const { cs: all0, lab } = comps(b, w, h);
  // countdown only: a thin stroke can fall under the threshold and split a digit into a top and a bottom part
  // (a "3" on a dark background, RD Thrax 09.12.): merge parts stacked on top of each other into one component.
  // Not for the race clock: tested on 2 videos, it never helped there and cost a few reads
  const all = merge ? all0.filter((c) => c[3] >= 3).sort((p, q) => p[0] - q[0]) : all0; const gone = new Set<number>();
  for (let i = 0; merge && i < all.length; i++) {
    if (gone.has(i)) continue; const a = all[i];
    for (let j = i + 1; j < all.length && all[j][0] <= a[0] + a[2]; j++) {
      if (gone.has(j)) continue; const c = all[j];
      const ox = Math.min(a[0] + a[2], c[0] + c[2]) - Math.max(a[0], c[0]);
      const gap = Math.max(a[1], c[1]) - Math.min(a[1] + a[3], c[1] + c[3]);
      if (ox < 0.6 * Math.min(a[2], c[2]) || gap < -2 || gap > 0.25 * Math.max(a[3], c[3]) + 1 || Math.min(a[3], c[3]) < 0.3 * Math.max(a[3], c[3])
        || Math.max(a[2], c[2]) > 1.5 * Math.min(a[2], c[2])) continue; // only parts on top of each other, of similar width
      for (let y = c[1]; y < c[1] + c[3]; y++) for (let x = c[0]; x < c[0] + c[2]; x++) if (lab[y * w + x] === c[4]) lab[y * w + x] = a[4];
      const x0 = Math.min(a[0], c[0]), y0 = Math.min(a[1], c[1]);
      a[2] = Math.max(a[0] + a[2], c[0] + c[2]) - x0; a[3] = Math.max(a[1] + a[3], c[1] + c[3]) - y0; a[0] = x0; a[1] = y0; gone.add(j);
    }
  }
  for (let i = all.length - 1; i >= 0; i--) if (gone.has(i)) all.splice(i, 1);
  const cs = all.filter((c) => c[0] > 0 && c[1] > 0 && c[0] + c[2] < w && c[1] + c[3] < h && c[3] >= 8 && c[2] <= c[3] * 1.2)
    .sort((a, b2) => b2[3] - a[3]);
  const used = new Set<number>(); const L: Comp[][] = [];
  cs.forEach((c, i) => {
    if (used.has(i)) return;
    const cy = c[1] + c[3] / 2; const grp: Comp[] = [c]; used.add(i);
    cs.forEach((d, j) => {
      if (used.has(j)) return;
      if (Math.abs(d[3] - c[3]) <= 0.25 * c[3] && Math.abs(d[1] + d[3] / 2 - cy) <= 0.3 * c[3]) { grp.push(d); used.add(j); }
    });
    grp.sort((a, b2) => a[0] - b2[0]);
    let cur: Comp[] = [grp[0]];
    for (const d of grp.slice(1)) {
      const last = cur[cur.length - 1];
      if (d[0] - (last[0] + last[2]) > 1.2 * c[3]) { L.push(cur); cur = [d]; } else cur.push(d);
    }
    L.push(cur);
  });
  return { L, lab };
}

function pct(arr: Uint8Array, p: number): number {
  const s = Array.from(arr).sort((a, b) => a - b); const k = (s.length - 1) * p; const f = Math.floor(k);
  return s[f] + (s[Math.min(s.length - 1, f + 1)] - s[f]) * (k - f);
}

type LineHit = { lab: Int32Array; w: number; l: Comp[] };
function readLineComps(g: Uint8Array, w: number, h: number, thr: number, nd: number, local: boolean): LineHit | null {
  const { L, lab } = lines(g, w, h, thr, local);
  const c = L.filter((l) => l.length === nd); if (!c.length) return null;
  const l = c.reduce((a, b) => (b[0][3] > a[0][3] ? b : a));
  if (!local) return { lab, w, l };
  // countdown sits on a dark box: re-threshold the line between box and text
  const x0 = Math.max(0, l[0][0] - 2), x1 = Math.min(w, l[l.length - 1][0] + l[l.length - 1][2] + 2);
  const y0 = Math.max(0, Math.min(...l.map((q) => q[1])) - 2), y1 = Math.min(h, Math.max(...l.map((q) => q[1] + q[3])) + 2);
  const pw = x1 - x0 + 2, ph = y1 - y0 + 2; const patch = new Uint8Array(pw * ph); const inner = new Uint8Array((x1 - x0) * (y1 - y0));
  let k = 0;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const v = g[y * w + x]; patch[(y - y0 + 1) * pw + (x - x0 + 1)] = v; inner[k++] = v; }
  const t2 = (pct(inner, 0.95) + pct(inner, 0.5)) / 2;
  const r2 = lines(patch, pw, ph, t2, true); const c2 = r2.L.filter((q) => q.length === nd);
  if (!c2.length) return { lab, w, l };
  return { lab: r2.lab, w: pw, l: c2.reduce((a, b) => (b[0][3] > a[0][3] ? b : a)) };
}
function readLine(g: Uint8Array, w: number, h: number, thr: number, nd: number, local: boolean): Float32Array[] | null {
  const r = readLineComps(g, w, h, thr, nd, local); return r ? r.l.map((cc) => glyph(r.lab, r.w, cc)) : null;
}

/** nearest template; `max` = highest digit possible at this position (tens of minutes: 0, tens of seconds: 5).
 *  A digit counts only if it beats the second best clearly, absolute and relative to its own distance.
 *  Margins tested on held-out videos, night of 22./23.12.2026 */
function classify(v: Float32Array, T: Tpl, max = 9, minMargin = 5, minRatio = 0.3): number | null {
  const per = new Float64Array(10).fill(1e9);
  T.data.forEach((t, i) => {
    const lb = T.label[i]; if (lb > max) return;
    let e = 0; for (let j = 0; j < t.length; j++) { const d = t[j] - v[j]; e += d * d; }
    if (e < per[lb]) per[lb] = e;
  });
  let bl = 0; for (let k = 1; k <= max; k++) if (per[k] < per[bl]) bl = k;
  if (per[bl] > 60) return null; if (max === 0) return 0;
  let second = 1e9; for (let k = 0; k <= max; k++) if (k !== bl && per[k] < second) second = per[k];
  const m = second - per[bl];
  return m >= minMargin && m / (per[bl] + 4) >= minRatio ? bl : null;
}
const MAX_CLK = [0, 5, 5, 9, 9, 9, 9], MAX_CD = [0, 9, 5, 9];

/** race clock in seconds, or null */
export function readClock(img: ImageData, P: number): number | null {
  const g = grayRegion(img, RB);
  // bright scenes raise P: the digits get thin at 0.76 P and 0/6/8 look alike. Lower thresholds are tried only
  // when the usual one gives no clear reading
  for (const f of [0.76, 0.68, 0.6, 0.52]) {
    const r = readLineComps(g, RB.w, RB.h, f * P, 7, false); if (!r) continue;
    if (r.l[0][3] < 20) continue; // the small target time below the clock (03:15.000), not the clock
    const d = r.l.map((c, i) => classify(glyph(r.lab, r.w, c), T_CLK, MAX_CLK[i], 3, f === 0.76 ? 0.05 : 0.15)); if (d.some((x) => x === null)) continue;
    const [, m2, s1, s2, a, b, c] = d as number[];
    return m2 * 60 + s1 * 10 + s2 + (a * 100 + b * 10 + c) / 1000;
  }
  return null;
}
/** checkpoint countdown in seconds, or null */
export function readCountdown(img: ImageData, P: number): number | null {
  const g = grayRegion(img, RA); const gl = readLine(g, RA.w, RA.h, 0.8 * P, 4, true); if (!gl) return null;
  // countdown: stricter margin, in some HUD fonts 0 and 9 are close (a misread 0 -> 9 looks like a +9/+10 jump)
  const d = gl.map((v, i) => classify(v, T_CD, MAX_CD[i], 3, 0.15)); if (d.some((x) => x === null)) return null;
  const [m1, m2, s1, s2] = d as number[]; const ss = s1 * 10 + s2; if (ss > 59) return null;
  return (m1 * 10 + m2) * 60 + ss;
}
/** binary mask of the countdown region (for the exact frame of a jump) */
export function countdownMask(img: ImageData, P: number): Uint8Array {
  const g = grayRegion(img, RA); const m = new Uint8Array(g.length); const t = 0.8 * P;
  for (let i = 0; i < g.length; i++) m[i] = g[i] > t ? 1 : 0; return m;
}
export function brightness(img: ImageData): number { return pct(grayRegion(img, RB), 0.99); }

const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };
export { median };

export type Sample = { t: number; cd: number | null; clk: number | null; g16?: Float32Array[] | null };

/** video-minus-game offsets that agree with their neighbours */
export function offsets(samples: Sample[]): [number, number][] {
  let off = samples.filter((s) => s.clk !== null).map((s) => [s.t, s.t - (s.clk as number)] as [number, number]);
  if (!off.length) return [];
  const m0 = median(off.map((o) => o[1])); off = off.filter((o) => Math.abs(o[1] - m0) < 1);
  return off.filter((o, k) => {
    const win = off.slice(Math.max(0, k - 10), k + 11).map((q) => q[1]);
    return Math.abs(o[1] - median(win)) < 0.04;
  });
}

/** coarse checkpoint windows from the countdown: [time of last old-level read, time of first new-level read, new level] */
export function jumps(samples: Sample[]): [number, number, number][] {
  const g = samples.filter((s) => s.cd !== null);
  const b = g.map((s) => (s.cd as number) + s.t); const t = g.map((s) => s.t);
  const mb = b.map((_, k) => median(b.slice(Math.max(0, k - 2), k + 3)));
  const out: [number, number, number][] = []; if (!b.length) return out;
  let level = mb[0], low = 0, high = 0;
  for (let k = 1; k < b.length; k++) {
    const d = mb[k] - level;
    if (d > 7 && d < 13) {
      let m = Math.max(1, k - 2); while (m < b.length - 1 && Math.abs(b[m] - mb[k]) >= 1.5) m++;
      let p = m - 1; while (p > 0 && Math.abs(b[p] - level) >= 1.5 && t[m] - t[p] < 3) p--;
      // the same jump found twice (after a misread run) is skipped; a jump right after a long unread stretch is not
      const prev = out[out.length - 1];
      if (!prev || t[p] - prev[1] > 2 || Math.abs(mb[k] - prev[2]) > 5) out.push([t[p], t[m], mb[k]]);
      level = mb[k]; low = high = 0;
    } else if (d > 17 && d < 23) {
      // two checkpoints inside a stretch the countdown couldn't be read in: one window for each, the fine
      // search reads every frame in it
      let m = Math.max(1, k - 2); while (m < b.length - 1 && Math.abs(b[m] - mb[k]) >= 1.5) m++;
      let p = m - 1; while (p > 0 && Math.abs(b[p] - level) >= 1.5) p--;
      if (t[m] - t[p] < 16) { out.push([t[p], t[m], mb[k] - 10]); out.push([t[p], t[m], mb[k]]); }
      level = mb[k]; low = high = 0;
    } else if (Math.abs(d) <= 2) { level = mb[k]; low = high = 0; }
    else {
      low = d < 0 ? low + 1 : 0; high = d >= 13 ? high + 1 : 0;
      if (low >= 6 || high >= 6) { level = mb[k]; low = high = 0; }
    }
  }
  return out;
}

/** offset (video - game) around a video time */
export function offsetAt(off: [number, number][], t: number): number | null {
  const w = off.filter((o) => Math.abs(o[0] - t) <= 2).map((o) => o[1]);
  if (w.length >= 3) return median(w);
  const w2 = off.filter((o) => Math.abs(o[0] - t) <= 6).map((o) => o[1]);
  return w2.length ? median(w2) : null;
}

/** lap time: the clock stops at the finish and stays on that value. Only values right after the last running
 *  clock read count (after the finish the HUD can show other 7-digit times, e.g. the target time). */
export function finishTime(samples: Sample[], off: [number, number][], lastSplit: number): number | null {
  if (!off.length) return null;
  const lastRun = off[off.length - 1]; const cLast = lastRun[0] - lastRun[1];
  if (cLast < lastSplit) return null;
  // usually the last running read already is the final time: the clock stops there and the HUD fades out
  const same = samples.filter((s) => s.clk !== null && Math.abs((s.clk as number) - cLast) < 0.0005).length;
  // the last sector at Gellhorn takes about 3.5-4 s: a running clock that stops in that range is the finish
  if ((same >= 2 || samples[samples.length - 1].t - lastRun[0] > 0.5) && cLast - lastSplit > 2.5 && cLast - lastSplit < 6) return Math.round(cLast * 1000) / 1000;
  const after = samples.filter((s) => s.t > lastRun[0] && s.clk !== null && (s.clk as number) >= cLast && (s.clk as number) <= cLast + 0.3);
  const cnt = new Map<number, number>(); after.forEach((s) => cnt.set(s.clk as number, (cnt.get(s.clk as number) ?? 0) + 1));
  let best: number | null = null, bc = 0; cnt.forEach((c, v) => { if (c > bc) { bc = c; best = v; } });
  return bc >= 3 ? best : null;
}

/** one countdown frame: gray region, value (fixed templates) and 16x24 glyphs for the per-video font */
export type CdFrame = { gray: Uint8Array; v: number | null; g16: Float32Array[] | null };
export function cdFrame(img: ImageData, P: number): CdFrame {
  const gray = grayRegion(img, RA); const r = readLineComps(gray, RA.w, RA.h, 0.8 * P, 4, true);
  if (!r) return { gray, v: null, g16: null };
  const d = r.l.map((cc, i) => classify(glyph(r.lab, r.w, cc), T_CD, MAX_CD[i], 3, 0.15));
  let v: number | null = null;
  if (!d.some((x) => x === null)) { const [m1, m2, s1, s2] = d as number[]; const ss = s1 * 10 + s2; if (ss <= 59) v = (m1 * 10 + m2) * 60 + ss; }
  return { gray, v, g16: r.l.map((cc) => glyph(r.lab, r.w, cc, G16.w, G16.h)) };
}
/** distance of a 16x24 glyph to digit d: best of the shipped templates and this video's own template */
export function digitDist(d: number, v: Float32Array, own: (Float32Array | null)[]): number {
  let best = 1e9;
  T_CD16.data.forEach((t, i) => { if (T_CD16.label[i] !== d) return; let e = 0; for (let j = 0; j < t.length; j++) { const q = t[j] - v[j]; e += q * q; } if (e < best) best = e; });
  const o = own[d]; if (o) { let e = 0; for (let j = 0; j < o.length; j++) { const q = o[j] - v[j]; e += q * q; } if (e < best) best = e; }
  return best;
}
/** box of the tens-of-seconds digit of the countdown (global threshold), in region coordinates */
export function tensBox(gray: Uint8Array, P: number): [number, number, number, number] | null {
  const { L } = lines(gray, RA.w, RA.h, 0.8 * P, true); const c = L.filter((l) => l.length === 4); if (!c.length) return null;
  const l = c.reduce((a, b) => (b[0][3] > a[0][3] ? b : a)); const t = l[2];
  return [Math.max(0, t[0] - 2), Math.max(0, t[1] - 2), t[2] + 4, t[3] + 4];
}

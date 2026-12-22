// Straight-line speed of a Gellhorn lap (Fausto 22.12.2026, moderator lap check). Pure functions, no DOM.
// The game shows the distance to the next checkpoint under the pink checkpoint marker. The time between two fixed
// distances on a straight is the same measurement for every driver, whatever line he takes in the corners:
//  - faster on the straights than every other lap with this car -> the car itself may be changed
//  - same speed on the straights                                -> the time comes from driving
// Protocol: Gellhorn Labs/sektoren-test/Pruefung-HaytchTek-Emerus-2-43-755-2026-12-22.md
import FONT from '../data/lap-speed-font.json';

/** frames are drawn at this size; the marker text is about 12 px high there (17 px with the large HUD) */
export const SW = 1920, SH = 1080;
/** region searched for the marker, in 1920x1080 coordinates */
export const RM = { x: 300, y: 60, w: 1320, h: 720 };
export const CW = 128, CH = 56;      // text box under the marker

export type Box = [number, number, number, number];
/** pink ring of the checkpoint marker; img = region RM. prev: marker of the frame before (several pink things) */
export function findMarker(img: { data: Uint8ClampedArray; width: number }, prev: Box | null): Box | null {
  const S = 4, im = img.data, WW = img.width; const cols = (RM.w / S) | 0, rows = (640 / S) | 0; const m = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let n = 0;
    for (let a = 0; a < S; a += 2) for (let b = 0; b < S; b += 2) { const p = ((y * S + a) * WW + x * S + b) * 4; const R = im[p], G = im[p + 1], B = im[p + 2]; if (R > 190 && G < 160 && B > 105 && R - G > 80) n++; }
    if (n) m[y * cols + x] = 1;
  }
  const seen = new Uint8Array(m.length); let best: Box | null = null; let bs = 1e9;
  for (let i = 0; i < m.length; i++) {
    if (!m[i] || seen[i]) continue; const st = [i]; seen[i] = 1; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0, n = 0;
    while (st.length) {
      const q = st.pop()!; const x = q % cols, y = (q / cols) | 0; n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const a = x + dx, b = y + dy; if (a < 0 || b < 0 || a >= cols || b >= rows) continue; const z = b * cols + a; if (m[z] && !seen[z]) { seen[z] = 1; st.push(z); } }
    }
    const w = (x1 - x0 + 1) * S, h = (y1 - y0 + 1) * S; if (w < 12 || w > 40 || h < 12 || h > 40 || n < 5 || w / h <= 0.55 || w / h >= 1.8) continue;
    const c: Box = [x0 * S + RM.x, y0 * S + RM.y, w, h]; const s = prev ? Math.hypot(c[0] - prev[0], c[1] - prev[1]) : c[1]; if (s < bs) { bs = s; best = c; }
  }
  return best;
}

/** text box under the marker: darkest channel, below 150 = 0 (keeps the white text, drops most of the scenery) */
export function textBox(img: { data: Uint8ClampedArray; width: number; height: number }, b: Box): Uint8Array {
  const raw = new Uint8Array(CW * CH); const out = new Uint8Array(CW * CH); const X = Math.trunc(b[0] + b[2] / 2 - CW / 2) - RM.x, Y = b[1] + 14 - RM.y;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const xx = X + x, yy = Y + y; if (xx < 0 || yy < 0 || xx >= img.width || yy >= img.height) continue;
    const p = (yy * img.width + xx) * 4; const v = Math.min(img.data[p], img.data[p + 1], img.data[p + 2]);
    raw[y * CW + x] = v;
  }
  // 720p videos: scaling blurs the thin text and makes it darker. Take the level of the text from the middle of the
  // box (brightest 1.5 %), never above the usual 240
  const mid: number[] = []; for (let y = 6; y < 40; y++) for (let x = 24; x < 104; x++) mid.push(raw[y * CW + x]); mid.sort((a, b) => b - a);
  const hi = Math.max(150, Math.min(240, mid[Math.floor(mid.length * 0.015)])), lo = hi - 90;
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] >= hi ? 255 : raw[i] <= lo ? 0 : Math.round(((raw[i] - lo) / 90) * 15) * 17;
  return out;
}

type Cell = { ch: string; a: number; w: number; t: Float32Array; n: number };
type Size = { h: number; sp: number; hw: number; M: Record<string, Cell>; b: number[]; W: Float32Array[] };
const SIZES: Size[] = Object.values(FONT as any).map((z: any) => {
  const M: Record<string, Cell> = {};
  for (const [ch, q] of Object.entries<any>(z.M)) {
    const t = Float32Array.from(q.t.match(/../g)!, (x: any) => parseInt(x, 16)); const m = t.reduce((a, x) => a + x, 0) / t.length; let n = 0;
    for (let i = 0; i < t.length; i++) { t[i] -= m; n += t[i] * t[i]; }
    M[ch] = { ch, a: q.a, w: q.w, t, n: Math.sqrt(n) };
  }
  return { h: z.h, sp: z.sp, hw: z.hw, M, b: z.b, W: z.W.map((r: number[]) => Float32Array.from(r)) };
});
const LOW = -9, OFS = 0.45, SLACK = 0.4, PW = CW + 24;
const gain = (s: Size, c: Cell) => (c.ch >= '0' && c.ch <= '9' ? 0.64 * s.h : c.w);

/** score of one character for every position (normalized correlation), rows x PW */
function scores(img: Uint8Array, s: Size, c: Cell, rows: number): Float32Array {
  const out = new Float32Array(rows * PW).fill(LOW); const hh = s.h + 2, N = hh * c.w, g = gain(s, c);
  for (let y = 0; y < rows; y++) for (let x = 0; x + c.w <= CW; x++) {
    let sum = 0, sq = 0, cr = 0, k = 0;
    for (let j = 0; j < hh; j++) { let p = (y + j) * CW + x; for (let i = 0; i < c.w; i++, p++, k++) { const v = img[p]; sum += v; sq += v * v; cr += v * c.t[k]; } }
    const va = sq - (sum * sum) / N; out[y * PW + x] = ((va > 1 ? cr / (Math.sqrt(va) * c.n) : 0) - OFS) * g;
  }
  return out;
}
/** best score of the following cell when it starts d pixels to the right (one pixel of play) */
function follow(f: Float32Array, d: number, rows: number): Float32Array {
  const o = new Float32Array(f.length).fill(LOW);
  for (let y = 0; y < rows; y++) for (let x = 0; x < PW; x++) for (let e = -1; e <= 1; e++) { const k = x + d + e; if (k < 0 || k >= PW) continue; const v = f[y * PW + k] - (e ? SLACK : 0); if (v > o[y * PW + x]) o[y * PW + x] = v; }
  return o;
}
const add = (a: Float32Array, b: Float32Array) => a.map((x, i) => x + b[i]);

export type Dist = { m: number; mi: boolean; text: string; conf: number; score?: number };
/** distance in the text box, in metres; null if there is no clear text. The number is found as a whole
 *  (digits, gap, unit with their real spacing), then each digit is decided by a small trained classifier. */
export function readDistance(img: Uint8Array, sizes: number[] = [0, 1]): Dist | null {
  let best = { v: 6, s: null as Size | null, u: '', n: 0, y: 0, x: 0, S: {} as Record<string, Float32Array> };
  for (const s of sizes.map((i) => SIZES[i])) {
    const rows = CH - s.h - 1; const S: Record<string, Float32Array> = {}; for (const c of Object.values(s.M)) S[c.ch] = scores(img, s, c, rows);
    const digit = (F: Float32Array) => { const o = new Float32Array(F.length).fill(-1e9); for (let d = 0; d < 10; d++) { const c = s.M[String(d)]; if (!c) continue; const q = add(S[c.ch], follow(F, c.w, rows)); for (let i = 0; i < o.length; i++) if (q[i] > o[i]) o[i] = q[i]; } return o; };
    for (const u of ['m', 'ft', 'mi']) {
      if ([...u].some((c) => !S[c]) || (u === 'mi' && !S['.'])) continue;
      let F = S[u[u.length - 1]]; for (let j = u.length - 2; j >= 0; j--) F = add(S[u[j]], follow(F, s.M[u[j]].w, rows));
      F = follow(F, s.sp, rows);
      for (let n = 1; n <= 3; n++) {
        if (u === 'mi' && n === 3) { F = add(S['.'], follow(F, s.M['.'].w, rows)); F = add(S['0'], follow(F, s.M['0'].w, rows)); } else F = digit(F);
        if (u === 'mi' && n < 3) continue;
        for (let i = 0; i < F.length; i++) if (F[i] > best.v) best = { v: F[i], s, u, n, y: (i / PW) | 0, x: i % PW, S };
      }
    }
  }
  const s = best.s; if (!s) return null;
  // walk through the found place again: position of every digit
  type P = { x: number; q: number; d: [string, number][] };
  let seq: P[] = [{ x: best.x, q: 0, d: [] }];
  const pat = [...(best.u === 'mi' ? ['0', '.', 'D', 'D'] : Array(best.n).fill('D')), ' ', ...best.u];
  pat.forEach((p, i) => {
    const nx: P[] = [];
    for (const r of seq) for (let e = i ? -1 : 0; e <= (i ? 1 : 0); e++) {
      const c = e ? SLACK : 0; if (p === ' ') { nx.push({ x: r.x + s.sp + e, q: r.q - c, d: r.d }); continue; }
      for (const ch of p === 'D' ? '0123456789' : p) { const x = r.x + e; if (x < 0 || x >= PW || !best.S[ch]) continue; nx.push({ x: x + s.M[ch].w, q: r.q - c + best.S[ch][best.y * PW + x], d: p === 'D' ? [...r.d, [ch, x]] : r.d }); }
    }
    seq = nx.sort((a, b) => b.q - a.q).slice(0, 60);
  });
  let num = '', conf = 1; const hh = s.h + 2, w2 = 2 * s.hw; const v = new Float32Array(hh * w2);
  for (const [ch, x] of seq[0].d) {
    const x0 = x - s.M[ch].a - s.hw; let m = 0; for (let j = 0; j < hh; j++) for (let i = 0; i < w2; i++) { const xx = x0 + i; m += v[j * w2 + i] = xx >= 0 && xx < CW ? img[(best.y + j) * CW + xx] : 0; }
    m /= v.length; let sd = 0; for (const q of v) sd += (q - m) ** 2; sd = Math.sqrt(sd / v.length) + 12;
    const z = s.b.map((b, k) => { let a = b; const W = s.W[k]; for (let i = 0; i < v.length; i++) a += (W[i] * (v[i] - m)) / sd; return a; });
    const mx = Math.max(...z); const pr = 1 / z.reduce((a, q) => a + Math.exp(q - mx), 0); num += z.indexOf(mx); conf = Math.min(conf, pr);
  }
  const n = Number(num);
  return best.u === 'mi' ? { m: (n / 100) * 1609.344, mi: true, text: `0.${num}mi`, conf, score: best.v } : { m: n * (best.u === 'm' ? 1 : 0.3048), mi: false, text: num + best.u, conf, score: best.v };
}

/** HUD text sizes seen: normal, large, and two in between (scaled to the two trained sizes) */
const LOOKS = [{ size: 0, sx: 1, sy: 1 }, { size: 1, sx: 1, sy: 1 }, { size: 1, sx: 1.21, sy: 1.21 }, { size: 1, sx: 0.88, sy: 1.03 }];
function scaled(img: Uint8Array, sx: number, sy: number): Uint8Array {
  if (sx === 1 && sy === 1) return img; const o = new Uint8Array(img.length); const cx = CW / 2, cy = CH / 2;
  for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
    const fx = (x - cx) / sx + cx, fy = (y - cy) / sy + cy; const x0 = Math.floor(fx), y0 = Math.floor(fy); if (x0 < 0 || y0 < 0 || x0 >= CW - 1 || y0 >= CH - 1) continue;
    const a = fx - x0, b = fy - y0, p = y0 * CW + x0; o[y * CW + x] = (img[p] * (1 - a) + img[p + 1] * a) * (1 - b) + (img[p + CW] * (1 - a) + img[p + CW + 1] * a) * b;
  }
  return o;
}
/** takes a bright sky behind the text away: what is wider than a letter stroke (5 px) counts as background */
function flatten(img: Uint8Array): Uint8Array {
  const pass = (a: Uint8Array, dx: number, dy: number, pick: (x: number, y: number) => number) => { const o = new Uint8Array(a.length); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { let v = a[y * CW + x]; for (let e = -2; e <= 2; e++) { const X = x + e * dx, Y = y + e * dy; if (X >= 0 && Y >= 0 && X < CW && Y < CH) v = pick(v, a[Y * CW + X]); } o[y * CW + x] = v; } return o; };
  const bg = pass(pass(pass(pass(img, 1, 0, Math.min), 0, 1, Math.min), 1, 0, Math.max), 0, 1, Math.max);
  const mid: number[] = []; const o = img.map((v, i) => v - bg[i]); for (let y = 6; y < 40; y++) for (let x = 24; x < 104; x++) mid.push(o[y * CW + x]); mid.sort((a, b) => b - a);
  const top = Math.max(60, mid[Math.floor(mid.length * 0.015)]); return o.map((v) => Math.min(255, (v * 255) / top));
}
/** reader for one video: tries all text sizes until one is clearly the right one, then only that one (faster) */
export function distanceReader() {
  const pts = LOOKS.map(() => 0); let lock = -1, n = 0;
  return (raw: Uint8Array): Dist | null => {
    const img = flatten(raw);
    if (lock >= 0) return readDistance(scaled(img, LOOKS[lock].sx, LOOKS[lock].sy), [LOOKS[lock].size]);
    let best: Dist | null = null, bi = -1;
    LOOKS.forEach((l, i) => { const d = readDistance(scaled(img, l.sx, l.sy), [l.size]); if (d && (!best || (d.score! / SIZES[l.size].h) > (best.score! / SIZES[LOOKS[bi].size].h))) { best = d; bi = i; } });
    const b = best as Dist | null; if (b && b.conf > 0.7) { pts[bi]++; n++; const s = [...pts].sort((x, y) => y - x); if (n >= 10 && s[0] >= 2.5 * s[1]) lock = pts.indexOf(s[0]); }
    return b;
  };
}

/** straights where every driver goes straight at the marker: sector (= checkpoint it leads to), metres before it */
export const STRAIGHTS = [
  { sector: 4, hi: 420, lo: 40 }, { sector: 10, hi: 260, lo: 60 }, { sector: 14, hi: 360, lo: 60 }, { sector: 24, hi: 300, lo: 60 },
] as const;
/** checkpoint times of the 2:43.755 lap: where to look when the checkpoints of this video are not known */
export const CP_TIMES = [5.789, 13.184, 19.542, 26.835, 32.724, 39.684, 45.507, 52.366, 57.987, 64.077, 71.304, 77.06, 84.521, 91.113, 97.637, 104.129, 110.252, 117.211, 123.502, 130.73, 137.555, 143.545, 148.865, 154.62, 160.208];

export type Pt = { t: number; m: number; mi: boolean; metric?: boolean };
/** a player uses metres or miles/feet, never both: readings in the rarer unit are misread */
export function sameUnit(all: Pt[]): (p: Pt) => boolean { const n = all.filter((p) => p.metric).length; const metric = n * 2 > all.length; return (p) => Boolean(p.metric) === metric; }
/** time from hi to lo metres before the checkpoint. Misread numbers don't fit the curve and are dropped. */
export function straightTime(pts: Pt[], hi: number, lo: number): { sec: number; kmh: number; used: number; err: number } | null {
  // miles are rounded up to 0.01 mi (16 m): middle of the step; metres and feet are cut to whole numbers
  const p = pts.map((q) => ({ t: q.t, d: q.mi ? q.m - 8.05 : q.m - (Number.isInteger(q.m) ? 0.5 : 0.15), w: q.mi ? 9 : 2 })).filter((q) => q.d > lo - 14 && q.d < hi + 14).sort((a, b) => a.t - b.t);
  if (p.length < 7) return null; const t0 = p[0].t; for (const q of p) q.t -= t0;
  let best: typeof p = []; const n = p.length;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const all: [number, number, number][] = []; if (n <= 24) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) all.push([i, j, k]);
  else for (let i = 0; i < 3000; i++) { const a = [rnd() * n | 0, rnd() * n | 0, rnd() * n | 0].sort((x, y) => x - y); all.push(a as [number, number, number]); }
  for (const [i, j, k] of all) {
    const A = p[i], B = p[j], C = p[k]; if (B.t - A.t < 0.25 || C.t - B.t < 0.25) continue;
    const s1 = (B.d - A.d) / (B.t - A.t), s2 = (C.d - B.d) / (C.t - B.t); const a = (s2 - s1) / (C.t - A.t); const f = (t: number) => A.d + s1 * (t - A.t) + a * (t - A.t) * (t - B.t);
    if (Math.abs(a) > 9) continue; const end = p[n - 1].t; const v = (t: number) => -(s1 + a * (2 * t - A.t - B.t)); if (v(0) < 25 || v(end) < 25 || v(0) > 115 || v(end) > 115) continue;
    const inl = p.filter((q) => Math.abs(f(q.t) - q.d) < q.w + 1.5); if (inl.length > best.length) best = inl;
  }
  if (best.length < 7 || best.length < 0.4 * n) return null;
  if (Math.max(...best.map((q) => q.d)) < hi - 40 || Math.min(...best.map((q) => q.d)) > lo + 40) return null;
  // weighted parabola through the kept readings
  const fit = (P: typeof p) => {
    const M = Array.from({ length: 3 }, () => [0, 0, 0, 0]); for (const q of P) { const w = 1 / (q.w * q.w); const r = [1, q.t, q.t * q.t]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) M[i][j] += w * r[i] * r[j]; M[i][3] += w * r[i] * q.d; } }
    for (let i = 0; i < 3; i++) { let b = i; for (let k = i; k < 3; k++) if (Math.abs(M[k][i]) > Math.abs(M[b][i])) b = k; [M[i], M[b]] = [M[b], M[i]]; for (let k = 0; k < 3; k++) if (k !== i) { const z = M[k][i] / M[i][i]; for (let j = i; j < 4; j++) M[k][j] -= z * M[i][j]; } }
    const [c, b, a] = M.map((r, i) => r[3] / r[i]); const at = (d: number) => { let t = (hi - d) / 75; for (let i = 0; i < 30; i++) t -= (a * t * t + b * t + c - d) / (2 * a * t + b); return t; };
    return at(lo) - at(hi);
  };
  const sec = fit(best); if (!(sec > 0)) return null;
  // error: leave out one fifth of the readings at a time
  const parts = [0, 1, 2, 3, 4].map((k) => fit(best.filter((_, i) => i % 5 !== k))); const mean = parts.reduce((a, x) => a + x, 0) / 5; const err = Math.sqrt((4 / 5) * parts.reduce((a, x) => a + (x - mean) ** 2, 0));
  return { sec, kmh: ((hi - lo) / sec) * 3.6, used: best.length, err };
}

/** checkpoint times (video s) of this lap: the countdown jumps, matched to the 25 checkpoints by their distances in time.
 *  Works with missed or extra jumps and after a crash (one long gap). Too few jumps: scaled times of the reference lap. No clear match (long crash plus misread jumps): empty,
 *  a wrong straight must never be compared. */
export function checkpointTimes(startT: number, lap: number, jumps: number[]): number[] {
  const n = CP_TIMES.length; const k = lap / 163.755; const exp = CP_TIMES.map((c) => startT + c * k); const J = jumps.filter((j) => j > startT + 2);
  if (J.length < n / 2) return exp;
  const cost = CP_TIMES.map(() => J.map(() => 1e9)); const from: ([number, number] | null)[][] = CP_TIMES.map(() => J.map(() => null)); let best = 1e9, bi = 0, bj = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < J.length; j++) {
    cost[i][j] = Math.abs(J[j] - exp[i]) + i + j;
    for (let a = Math.max(0, i - 4); a < i; a++) for (let b = Math.max(0, j - 3); b < j; b++) { const c = cost[a][b] + Math.abs(J[j] - J[b] - (exp[i] - exp[a])) + (i - a - 1) + (j - b - 1); if (c < cost[i][j]) { cost[i][j] = c; from[i][j] = [a, b]; } }
    const end = cost[i][j] + (n - 1 - i) + (J.length - 1 - j); if (end < best) { best = end; bi = i; bj = j; }
  }
  if (best > 12) return [];
  const out: (number | null)[] = Array(n).fill(null); for (let c: [number, number] | null = [bi, bj]; c; c = from[c[0]][c[1]]) out[c[0]] = J[c[1]];
  // missed ones: expected distance to the nearest known checkpoint
  return out.map((t, i) => { if (t !== null) return t; for (let d = 1; d < n; d++) for (const q of [i - d, i + d]) if (out[q] != null) return out[q]! + exp[i] - exp[q]; return exp[i]; });
}

export type SpeedRow = { sector: number; sec: number; kmh: number; err: number; hi: number; lo: number };
export type SpeedCheck = { rows: SpeedRow[]; kmh: number | null; diff: number | null; compared: number };
/** diff: average difference in percent to the fastest measured times on the same straights (+ = faster) */
export function compareSpeed(rows: SpeedRow[], ref: Record<number, number> | null): SpeedCheck {
  const good = rows.filter((r) => r.err < 0.08); const len = good.reduce((a, r) => a + r.hi - r.lo, 0), sec = good.reduce((a, r) => a + r.sec, 0);
  const d = ref ? good.filter((r) => ref[r.sector]).map((r) => (ref[r.sector] / r.sec - 1) * 100) : [];
  return { rows: good, kmh: good.length >= 2 ? (len / sec) * 3.6 : null, diff: d.length >= 2 ? d.reduce((a, x) => a + x, 0) / d.length : null, compared: d.length };
}
/** measured on 22.12.2026: clean Emerus laps lie between -3.7 % and 0 %; readings repeat within about 1 % */
export const FASTER_LOOK = 1.5, FASTER_PROBLEM = 4;

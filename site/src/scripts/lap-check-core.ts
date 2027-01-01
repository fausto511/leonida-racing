// Lap check (Fausto 22.12.2026, moderator tool): checks a whole Gellhorn lap for things the frame rate check alone
// can't see. Input: race clock readings over the whole video (video time, clock). Pure functions, no DOM.
// Why it works: the race clock is GAME time. On an unmodified console it runs 0.1-0.4 % faster than the video
// over the whole lap, steadily. Anything that stops, slows or skips the game shows up as a kink:
//  - pause: video runs on, clock stands still  -> gap > 0
//  - Focus or weapon wheel (slow motion): clock runs on slowly  -> gap > 0, Focus also turns the picture purple
//  - cut or missing video: clock jumps ahead of the video                             -> gap < 0
//  - modified game: clock runs exactly with the video                               -> rate about 0
/** tint/warm: picture colour of the frame (tintOf), only set by the lap check */
export type Reading = { t: number; clk: number | null; tint?: number; warm?: number; lum?: number };
/** slowed: the clock kept running at reduced speed (slow motion); false: it stood still (pause, map, phone) */
export type ClockEvent = { at: number; clock: number; gap: number; slowed?: boolean };
export type FocusUse = { at: number; end: number; clock: number; gap: number };
export type ClockCheck = { rate: number | null; events: ClockEvent[]; readable: number; used: number; from: { t: number; clock: number } | null };
export type Finding = { code: 'rate' | 'focus' | 'slowmo' | 'cut' | 'finish' | 'start' | 'speed' | 'unreadable'; level: 'info' | 'look' | 'problem'; at?: number; text: string };

/** measured on the Gellhorn leaderboard videos, 388 videos, 22.12.2026: 0.13 to 0.43 %, modified game -0.01 % */
export const RATE_MIN = 0.08, RATE_MAX = 0.5;   // percent
export const GAP_MIN = 0.12;                    // seconds; single slow frames are 0.03-0.07

/** Focus (slow motion, DEC-0311): purple picture AND a clock that falls behind. Measured 01.01.2027 on a lap with about 60 uses:
 *  tint 14 to 16 with Focus, -8 to 4 without (7 clean laps, 1,500 pictures); clock at 16 % speed. Bright sun is warm, not purple. */
export const TINT_MIN = 8, WARM_MAX = 30;
/** night laps are dark (brightness about 20), so a weaker purple counts there if it is strong for the brightness */
export const TINT_DARK = 3, TINT_SHARE = 0.13;

/** average colour in the middle of the picture: tint = purple against green, warm = red against blue */
export function tintOf(d: Uint8ClampedArray, w: number, h: number): { tint: number; warm: number; lum: number } {
  let r = 0, g = 0, b = 0, n = 0; const x0 = Math.round(w * 0.08), x1 = Math.round(w * 0.92), y0 = Math.round(h * 0.21), y1 = Math.round(h * 0.78);
  for (let y = y0; y < y1; y += 8) for (let x = x0; x < x1; x += 8) { const i = (y * w + x) * 4; r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
  return { tint: ((r + b) / 2 - g) / n, warm: (r - b) / n, lum: (0.3 * r + 0.59 * g + 0.11 * b) / n };
}

const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

/** one reading per 0.2 s: slow motion that builds up over many frames stays visible */
function thin(readings: Reading[]): Reading[] {
  const m = new Map<number, Reading>();
  for (const r of readings) { const k = Math.floor(r.t / 0.2); const o = m.get(k); if (!o || (o.clk === null && r.clk !== null)) m.set(k, r); }
  return [...m.values()];
}

/** every use of Focus: purple readings in a row, confirmed by the clock losing at least a third of that time */
export function findFocus(readings: Reading[]): FocusUse[] {
  const p = [...readings].sort((a, b) => a.t - b.t); const on = (r: Reading) => { const k = r.tint ?? 0; return (r.warm ?? 0) < WARM_MAX && (k >= TINT_MIN || (k >= TINT_DARK && k > TINT_SHARE * (r.lum ?? 999))); };
  const out: FocusUse[] = [];
  for (let i = 0; i < p.length; i++) {
    if (!on(p[i])) continue;
    let j = i; for (let k = i + 1; k < p.length && p[k].t - p[j].t < 0.3; k++) if (on(p[k])) j = k;
    // the clock just outside the purple stretch; a misread clock there would run backwards or race ahead
    let a = i - 1, b = j + 1; while (a >= 0 && p[a].clk === null) a--; while (b < p.length && p[b].clk === null) b++;
    if (a >= 0 && b < p.length && p[i].t - p[a].t < 1.5 && p[b].t - p[j].t < 1.5) {
      const dt = p[b].t - p[a].t, dc = (p[b].clk as number) - (p[a].clk as number), gap = dt - dc;
      if (dc >= 0 && gap > 0.06 && gap > (p[j].t - p[i].t) / 3) out.push({ at: p[i].t, end: p[j].t, clock: p[a].clk as number, gap });
    }
    i = j;
  }
  return out;
}

/** Readings as if Focus had not been used: purple stretches out, the lost time taken off. The other checks then see a normal lap. */
function withoutFocus(readings: Reading[], uses: FocusUse[]): { r: Reading[]; back: (t: number) => number } {
  if (!uses.length) return { r: readings, back: (t) => t };
  const lost = (t: number) => uses.reduce((s, u) => s + (u.end < t ? u.gap : 0), 0);
  const r = readings.filter((x) => !uses.some((u) => x.t >= u.at - 0.05 && x.t <= u.end + 0.05)).map((x) => ({ ...x, t: x.t - lost(x.t), real: x.t }));
  return { r, back: (t) => r.reduce((a, x) => (Math.abs(x.t - t) < Math.abs(a.t - t) ? x : a)).real };
}

/** did the clock keep running (slow motion) or stand still (pause) while it lost the time? */
function isSlowed(p: { t: number; c: number }[], at: number, gap: number): boolean {
  const z = p.filter((x) => x.t >= at - 0.1 && x.t <= at + gap * 2 + 0.3); let still = 0, slow = 0;
  for (let i = 1; i < z.length; i++) { const dt = z[i].t - z[i - 1].t, v = (z[i].c - z[i - 1].c) / dt; if (v > -0.02 && v < 0.02) still += dt; else if (v >= 0.02 && v < 0.75) slow += dt; }
  return slow > still;
}

/** A video can show several attempts. Returns the readings of the lap that ends on the entered time, else of the longest one. */
export function pickLap(readings: Reading[], entered: number | null): Reading[] {
  const all = [...readings].sort((a, b) => a.t - b.t); const p = all.filter((r) => r.clk !== null) as { t: number; clk: number }[];
  const cuts: number[] = []; let start = 0;
  for (let i = 3; i < p.length - 3; i++) {
    const before = med(p.slice(Math.max(start, i - 5), i).map((r) => r.clk)), after = p.slice(i, i + 5).map((r) => r.clk);
    if (i > start && before - med(after) > 3 && before - p[i].clk > 3) { cuts.push(p[i].t); start = i; }
  }
  const b = [-1, ...cuts, Infinity]; const runs: { r: Reading[]; span: number; end: number }[] = [];
  for (let i = 0; i + 1 < b.length; i++) {
    const r = all.filter((x) => x.t >= b[i] && x.t < b[i + 1]); const c = r.filter((x) => x.clk !== null).map((x) => x.clk as number);
    if (c.length < 10) continue;
    runs.push({ r, span: med(c.slice(-5)) - med(c.slice(0, 5)), end: med(c.slice(-5)) });
  }
  if (!runs.length) return all;
  const hit = entered === null ? undefined : runs.filter((x) => Math.abs(x.end - entered) < 3).pop();
  return (hit ?? runs.reduce((a, x) => (x.span > a.span ? x : a))).r;
}

export function checkClock(input: Reading[], lap: number): ClockCheck {
  const readings = thin(input);
  const all = readings.filter((r) => r.clk === null || (r.clk >= 0 && r.clk <= lap)).sort((a, b) => a.t - b.t);
  const p = all.filter((r) => r.clk !== null).map((r) => ({ t: r.t, c: r.clk as number, o: r.t - (r.clk as number) }));
  const readable = all.length ? p.length / all.length : 0;
  if (p.length < 12) return { rate: null, events: [], readable, used: p.length, from: null };
  // Misread clocks: an offset that is far from the median of its neighbours (a real kink agrees with one side).
  // The normal drift is taken out first, so sparse and dense readings work the same way.
  const DRIFT = -0.0027; const q = p.map((r) => ({ ...r, z: r.o - DRIFT * r.t }));
  const step = med(q.slice(1).map((r, i) => r.t - q[i].t)); const W = step < 1 ? 5 : 2;
  const clean = q.filter((r, i) => {
    const b = q.slice(Math.max(0, i - W), i).map((x) => x.z), a = q.slice(i + 1, i + 1 + W).map((x) => x.z);
    return (b.length && Math.abs(med(b) - r.z) < 0.1) || (a.length && Math.abs(med(a) - r.z) < 0.1);
  });
  // kinks: level of the readings before against the level after; both sides must agree with themselves
  const ev: ClockEvent[] = [];
  for (let i = 1; i < clean.length; i++) {
    const b = clean.slice(Math.max(0, i - W), i), a = clean.slice(i, i + W); if (a.length < 2 || b.length < 2) continue;
    const mb = med(b.map((x) => x.z)), ma = med(a.map((x) => x.z)); const g = ma - mb; if (Math.abs(g) < GAP_MIN) continue;
    if (Math.abs(b[b.length - 1].z - mb) > 0.1 || Math.abs(a[0].z - ma) > 0.1) continue;
    if ([...b.map((x) => x.z - mb), ...a.map((x) => x.z - ma)].filter((x) => Math.abs(x) > 0.1).length > (b.length + a.length) / 5) continue;
    const e = { at: b[b.length - 1].t, clock: b[b.length - 1].c, gap: g }; const last = ev[ev.length - 1];
    if (last && clean.findIndex((x) => x.t === last.at) >= i - 1 - W && Math.sign(last.gap) === Math.sign(g)) { if (Math.abs(g) > Math.abs(last.gap)) ev[ev.length - 1] = e; } else ev.push(e);
  }
  // rate without the kinks
  const flat = clean.map((q) => ({ t: q.t, o: q.o - ev.filter((e) => e.at < q.t).reduce((s, e) => s + e.gap, 0) }));
  const sl: number[] = []; const st = Math.max(1, Math.floor(flat.length / 120));
  for (let i = 0; i < flat.length; i += st) for (let j = i + st; j < flat.length; j += st) if (flat[j].t - flat[i].t > 0.3 * lap) sl.push((flat[j].o - flat[i].o) / (flat[j].t - flat[i].t));
  for (const e of ev) if (e.gap > 0) e.slowed = isSlowed(p, e.at, e.gap);
  return { rate: sl.length ? -med(sl) * 100 : null, events: ev, readable, used: p.length, from: clean.length ? { t: clean[0].t, clock: clean[0].c } : null };
}

export const lapfmt = (x: number) => { const ms = Math.round(x * 1000); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };

/** entered: lap time from the submission (s) or null; finish: time the clock stopped on, null if not visible */
export function findings(readings: Reading[], entered: number | null, finish: number | null): { check: ClockCheck; list: Finding[]; focus: FocusUse[] } {
  const seen = readings.reduce((m, r) => (r.clk !== null && r.clk > m ? r.clk : m), 0);
  const focus = findFocus(readings); const calm = withoutFocus(readings, focus);
  const c = checkClock(calm.r, (finish ?? entered ?? seen) + 0.5); const list: Finding[] = [];
  for (const e of c.events) e.at = calm.back(e.at);
  // right next to a use of Focus a small leftover is measuring noise, not a cut
  if (focus.length) c.events = c.events.filter((e) => Math.abs(e.gap) > 0.4 || !focus.some((u) => e.at > u.at - 1 && e.at < u.end + 1));
  if (c.from) c.from.t = calm.back(c.from.t);
  if (focus.length) list.push({ code: 'focus', level: 'problem', at: focus[0].at, text: `Focus used ${focus.length === 1 ? 'once' : `${focus.length} times`}: slow motion, the clock lost ${focus.reduce((s, u) => s + u.gap, 0).toFixed(1)} s in total. Not allowed. The picture turns purple each time.` });
  if (c.rate === null) { list.push({ code: 'unreadable', level: 'look', text: 'The race clock could not be read well enough. Check this lap by eye.' }); return { check: c, list, focus }; }
  if (c.rate < RATE_MIN || c.rate > RATE_MAX) list.push({ code: 'rate', level: 'problem', text: `Clock speed: ${c.rate > 0 ? '+' : ''}${c.rate.toFixed(2)} % against the video. Normal is +0.1 to +0.4 %. The game or the video may be modified.` });
  for (const e of c.events) list.push(e.gap > 0
    // clock stood still = pause, map, phone: allowed (Fausto 22.12.2026, DEC-0296), information only.
    // clock ran slowly without the purple picture: could be Focus or the weapon wheel, a moderator looks (DEC-0311)
    ? e.slowed ? { code: 'slowmo', level: 'look', at: e.at, text: `Slow motion for a moment: the clock lost ${e.gap.toFixed(1)} s (at ${lapfmt(e.clock)}). Focus is not allowed, so watch this spot. It can also be the weapon wheel or a stutter in the recording.` } : { code: 'slowmo', level: 'info', at: e.at, text: `Info: the game was paused for ${e.gap.toFixed(1)} s (at ${lapfmt(e.clock)}), e.g. pause, map or phone. This is allowed.` }
    : { code: 'cut', level: 'problem', at: e.at, text: `The race clock jumps ${(-e.gap).toFixed(1)} s ahead (at ${lapfmt(e.clock)}). Cut, or the recording is missing frames.` });
  if (c.from && c.from.clock > 6) list.push({ code: 'start', level: 'look', at: c.from.t, text: `The start is missing. The clock is first readable at ${lapfmt(c.from.clock)}.` });
  if (finish === null) list.push({ code: 'finish', level: 'look', text: 'The final time could not be read. Compare it by eye.' });
  else if (entered !== null && Math.abs(finish - entered) > 0.0005) list.push({ code: 'finish', level: 'problem', text: `Wrong time: the video shows ${lapfmt(finish)}, entered was ${lapfmt(entered)}.` });
  return { check: c, list, focus };
}

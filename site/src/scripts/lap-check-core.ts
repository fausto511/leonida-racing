// Lap check (Fausto 22.12.2026, moderator tool): checks a whole Gellhorn lap for things the frame rate check alone
// can't see. Input: race clock readings over the whole video (video time, clock). Pure functions, no DOM.
// Why it works: the race clock is GAME time. On an unmodified console it runs 0.1-0.4 % faster than the video
// over the whole lap, steadily. Anything that stops, slows or skips the game shows up as a kink:
//  - weapon wheel (slow motion) or pause: video runs on, clock (almost) stands still  -> gap > 0
//  - cut or missing video: clock jumps ahead of the video                             -> gap < 0
//  - modified game: clock runs exactly with the video                               -> rate about 0
export type Reading = { t: number; clk: number | null };
export type ClockEvent = { at: number; clock: number; gap: number };
export type ClockCheck = { rate: number | null; events: ClockEvent[]; readable: number; used: number; from: { t: number; clock: number } | null };
export type Finding = { code: 'rate' | 'slowmo' | 'cut' | 'finish' | 'start' | 'speed' | 'unreadable'; level: 'info' | 'look' | 'problem'; at?: number; text: string };

/** measured on the Gellhorn leaderboard videos, 388 videos, 22.12.2026: 0.13 to 0.43 %, modified game -0.01 % */
export const RATE_MIN = 0.08, RATE_MAX = 0.5;   // percent
export const GAP_MIN = 0.12;                    // seconds; single slow frames are 0.03-0.07

const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; };

/** one reading per 0.2 s: slow motion that builds up over many frames stays visible */
function thin(readings: Reading[]): Reading[] {
  const m = new Map<number, Reading>();
  for (const r of readings) { const k = Math.floor(r.t / 0.2); const o = m.get(k); if (!o || (o.clk === null && r.clk !== null)) m.set(k, r); }
  return [...m.values()];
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
  return { rate: sl.length ? -med(sl) * 100 : null, events: ev, readable, used: p.length, from: clean.length ? { t: clean[0].t, clock: clean[0].c } : null };
}

export const lapfmt = (x: number) => { const ms = Math.round(x * 1000); return `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; };

/** entered: lap time from the submission (s) or null; finish: time the clock stopped on, null if not visible */
export function findings(readings: Reading[], entered: number | null, finish: number | null): { check: ClockCheck; list: Finding[] } {
  const seen = readings.reduce((m, r) => (r.clk !== null && r.clk > m ? r.clk : m), 0);
  const c = checkClock(readings, (finish ?? entered ?? seen) + 0.5); const list: Finding[] = [];
  if (c.rate === null) { list.push({ code: 'unreadable', level: 'look', text: 'The race clock could not be read well enough. Check this lap by eye.' }); return { check: c, list }; }
  if (c.rate < RATE_MIN || c.rate > RATE_MAX) list.push({ code: 'rate', level: 'problem', text: `Clock speed: ${c.rate > 0 ? '+' : ''}${c.rate.toFixed(2)} % against the video. Normal is +0.1 to +0.4 %. The game or the video may be modified.` });
  for (const e of c.events) list.push(e.gap > 0
    // allowed (Fausto 22.12.2026, DEC-0296): information only, never a finding
    ? { code: 'slowmo', level: 'info', at: e.at, text: `Info: the game was paused or slowed for ${e.gap.toFixed(1)} s (at ${lapfmt(e.clock)}), e.g. pause, map, phone or weapon wheel. This is allowed.` }
    : { code: 'cut', level: 'problem', at: e.at, text: `The race clock jumps ${(-e.gap).toFixed(1)} s ahead (at ${lapfmt(e.clock)}). Cut, or the recording is missing frames.` });
  if (c.from && c.from.clock > 6) list.push({ code: 'start', level: 'look', at: c.from.t, text: `The start is missing. The clock is first readable at ${lapfmt(c.from.clock)}.` });
  if (finish === null) list.push({ code: 'finish', level: 'look', text: 'The final time could not be read. Compare it by eye.' });
  else if (entered !== null && Math.abs(finish - entered) > 0.0005) list.push({ code: 'finish', level: 'problem', text: `Wrong time: the video shows ${lapfmt(finish)}, entered was ${lapfmt(entered)}.` });
  return { check: c, list };
}

// Lap check for moderators (Fausto 22.12.2026), grown out of the frame rate check (Fausto 17.12.2026, RS-0144).
// 1) Whole lap: race clock against video time (lap-check-core.ts): pause, map, weapon wheel, cuts, clock speed,
//    final time against the entered time. 2) Frame rate: reads the race clock of a Gellhorn lap video
// frame by frame in several windows and checks whether the game ran at the standard 30 fps.
// Why it works: the HUD clock shows the game time of the frame. At 30 fps it can only move in steps of
// 0 / 33 / 67 ms between two video frames (whatever the recording frame rate). Steps of ~25-28 ms mean the
// game produced frames faster than 30 fps (unlocked frame rate). Found in the HaytchTek review 17.12.2026.
// 3) Speed on four straights against the fastest measured laps with the same car (lap-speed-core.ts, Fausto 22.12.2026).
// Everything runs locally in the browser; nothing is uploaded. COPY: internal page, Claude.
import { W, H, readClock, readCountdown, jumps, brightness, median, type Sample } from './lap-analyzer-core';
import { findings, pickLap, lapfmt, tintOf, type Reading, type Finding, type ClockCheck, type FocusUse } from './lap-check-core';
import { SW, SH, RM, STRAIGHTS, FASTER_LOOK, FASTER_PROBLEM, findMarker, textBox, distanceReader, straightTime, sameUnit, checkpointTimes, compareSpeed, type Box, type Pt, type SpeedRow, type SpeedCheck } from './lap-speed-core';
import { speedRef, SPEED_REFS } from '../data/lap-speed-refs';
import { parseLapTimeToMs } from './lap-input';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1000 / 30;           // one game frame at 30 fps, ms
const TOL = 5;                    // ms tolerance around 0 / 33 / 67 / 100
const WINDOWS = 6, WIN_LEN = 4;   // seconds per window

export type Pair = { m: number; dc: number };
export type WinResult = { at: number; pairs: number; off: number; fps: number | null; seq: number[] };

/** share of clock steps that don't fit a 30 fps game, and the estimated game frame rate */
export function evaluate(dcs: number[]): { pairs: number; off: number; fps: number | null } {
  const d = dcs.filter((x) => x >= -1 && x <= 150);
  if (d.length === 0) return { pairs: 0, off: 0, fps: null };
  const offGrid = d.filter((x) => { const k = Math.round(x / STEP); return Math.abs(x - k * STEP) > TOL; }).length;
  // game frame time: sum of the steps / number of game frames in them (1 frame for 12-44 ms, 2 for 44-90 ms)
  const n1 = d.filter((x) => x > 12 && x < 44).length, n2 = d.filter((x) => x >= 44 && x < 90).length;
  const sum = d.filter((x) => x > 12 && x < 90).reduce((a, b) => a + b, 0);
  const fps = n1 + n2 > 0 ? 1000 / (sum / (n1 + 2 * n2)) : null;
  return { pairs: d.length, off: offGrid / d.length, fps };
}

export function verdict(off: number): 'standard' | 'unclear' | 'not-standard' {
  return off < 0.08 ? 'standard' : off > 0.25 ? 'not-standard' : 'unclear';
}

export function initFramerateCheck() {
  const input = $<HTMLInputElement>('fr-file'); if (!input) return;
  const status = $<HTMLElement>('fr-status'); const prog = $<HTMLElement>('fr-prog'); const bar = $<HTMLElement>('fr-bar');
  const out = $<HTMLElement>('fr-out'); const lapIn = $<HTMLInputElement>('fr-lap'); const player = $<HTMLVideoElement>('fr-player');
  const given = Number(new URLSearchParams(location.search).get('lap'));
  if (Number.isInteger(given) && given > 0 && given < 3_600_000) lapIn.value = lapfmt(given / 1000);
  const carIn = $<HTMLSelectElement>('fr-car'); const asked = new URLSearchParams(location.search).get('car') ?? '';
  carIn.innerHTML = `<option value="">Other car</option>${Object.keys(SPEED_REFS).sort().map((c) => `<option>${c}</option>`).join('')}`;
  carIn.value = speedRef(asked)?.car ?? '';
  out.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-at]'); if (!b) return;
    player.hidden = false; player.currentTime = Math.max(0, Number(b.dataset.at) - 1); player.play().catch(() => {}); player.scrollIntoView({ block: 'center', behavior: 'smooth' });
  });
  let running = false;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const work = document.createElement('video'); work.muted = true; work.preload = 'auto'; work.playsInline = true;
  const setStatus = (t: string, p?: number) => { status.textContent = t; if (p !== undefined) { prog.hidden = false; bar.style.width = `${Math.round(p * 100)}%`; } };
  const grab = () => { ctx.drawImage(work, 0, 0, W, H); return ctx.getImageData(0, 0, W, H); };
  const seek = (t: number) => new Promise<ImageData>((res, rej) => {
    const done = () => { work.removeEventListener('seeked', done); try { res(grab()); } catch (e) { rej(e); } };
    work.addEventListener('seeked', done); work.currentTime = t;
  });

  // every frame the browser shows in [t0, t0+len): media time + clock
  async function sample(t0: number, len: number, P: number): Promise<{ m: number; c: number | null }[]> {
    const pts: { m: number; c: number | null }[] = [];
    if ('requestVideoFrameCallback' in work) {
      await seek(t0);
      await new Promise<void>((res) => {
        let finished = false;
        const end = () => { if (finished) return; finished = true; work.pause(); res(); };
        const cb = (_n: number, meta: any) => {
          pts.push({ m: meta.mediaTime, c: readClock(grab(), P) });
          if (meta.mediaTime >= t0 + len || work.ended) end(); else (work as any).requestVideoFrameCallback(cb);
        };
        (work as any).requestVideoFrameCallback(cb);
        work.onended = end;
        work.playbackRate = 0.5; work.play().catch(end);
      });
    } else {
      for (let t = t0; t < t0 + len; t += 1 / 30) pts.push({ m: t, c: readClock(await seek(t), P) });
    }
    return pts;
  }

  // whole video at 4x speed: clock on every frame the browser shows (as in the Lap Analyzer); fallback: seek
  let cds: Sample[] = [];
  async function readAll(dur: number, P: number): Promise<Reading[]> {
    const pts: Reading[] = []; cds = [];
    if ('requestVideoFrameCallback' in work) {
      await seek(0);
      await new Promise<void>((res) => {
        let done = false;
        const end = () => { if (done) return; done = true; work.onpause = null; work.onended = null; work.pause(); res(); };
        const cb = (_n: number, meta: { mediaTime: number }) => {
          if (done) return;
          const img = grab(); pts.push({ t: meta.mediaTime, clk: readClock(img, P), ...tintOf(img.data, W, H) });
          if (pts.length % 2) cds.push({ t: meta.mediaTime, cd: readCountdown(img, P), clk: null });
          if (pts.length % 15 === 0) setStatus('Reading the whole lap…', 0.05 + 0.55 * (meta.mediaTime / dur));
          if (work.ended) end(); else (work as any).requestVideoFrameCallback(cb);
        };
        (work as any).requestVideoFrameCallback(cb);
        work.onended = end; work.onpause = () => { if (!work.ended && !done) work.play().catch(end); };
        work.playbackRate = 4; work.play().catch(end);
      });
    }
    if (pts.length < dur * 2) {
      pts.length = 0; cds = [];
      for (let t = 0; t < dur; t += 0.25) { const img = await seek(t); pts.push({ t, clk: readClock(img, P), ...tintOf(img.data, W, H) }); cds.push({ t, cd: readCountdown(img, P), clk: null }); if (pts.length % 10 === 0) setStatus('Reading the whole lap…', 0.05 + 0.55 * (t / dur)); }
    }
    return pts.sort((a, b) => a.t - b.t);
  }
  /** the clock stops on the lap time for a moment before it disappears */
  async function readFinish(lap: Reading[], P: number): Promise<number | null> {
    const c = lap.filter((r) => r.clk !== null) as { t: number; clk: number }[]; if (c.length < 10) return null;
    const off = median(c.slice(-9).map((r) => r.t - r.clk)); const last = c.filter((r) => Math.abs(r.t - r.clk - off) < 0.5).pop() ?? c[c.length - 1];
    const pts = await sample(Math.max(0, last.t - 0.5), 2, P); const seen = new Map<number, number[]>();
    for (const q of pts) if (q.c !== null && Math.abs(q.m - q.c - off) < 0.8) { const k = Math.round(q.c * 1000); seen.set(k, [...(seen.get(k) ?? []), q.m]); }
    const frozen = [...seen.entries()].filter(([, m]) => m.length >= 3 && Math.max(...m) - Math.min(...m) >= 0.06).map(([k]) => k);
    return frozen.length ? Math.max(...frozen) / 1000 : null;
  }

  /** speed on the straights: distance under the checkpoint marker while the video plays at normal speed */
  const sc = document.createElement('canvas'); sc.width = RM.w; sc.height = RM.h; const sx = sc.getContext('2d', { willReadFrequently: true })!;
  async function readSpeed(lap: Reading[], lapSec: number, rate: number | null): Promise<SpeedRow[]> {
    const c = lap.filter((r) => r.clk !== null) as { t: number; clk: number }[]; if (c.length < 10) return [];
    const start = median(c.slice(0, 15).map((r) => r.t - r.clk)); const a0 = lap[0].t, a1 = lap[lap.length - 1].t;
    const cp = checkpointTimes(start, lapSec, jumps(cds.filter((s) => s.t >= a0 - 1 && s.t <= a1 + 1).sort((a, b) => a.t - b.t)).map((j) => (j[0] + j[1]) / 2));
    if (!cp.length) return [];
    const kx = work.videoWidth / SW, ky = work.videoHeight / SH; const read = distanceReader(); const got: { s: (typeof STRAIGHTS)[number]; pts: Pt[] }[] = [];
    for (const [i, s] of STRAIGHTS.entries()) {
      setStatus(`Measuring the speed on the straights, part ${i + 1} of ${STRAIGHTS.length}…`, 0.62 + 0.2 * (i / STRAIGHTS.length));
      const from = cp[s.sector - 2] + 0.3, to = cp[s.sector - 1]; const pts: Pt[] = []; let prev: Box | null = null, seen = -9;
      const frame = (t: number) => {
        if (t < from || t > to) return; sx.drawImage(work, RM.x * kx, RM.y * ky, RM.w * kx, RM.h * ky, 0, 0, RM.w, RM.h); const img = sx.getImageData(0, 0, RM.w, RM.h);
        if (t - seen > 1.2) prev = null; const b = findMarker(img, prev); if (b) { prev = b; seen = t; } const at = b ?? prev; if (!at) return;
        const d = read(textBox(img, at)); if (d && d.conf > 0.5) pts.push({ t, m: d.m, mi: d.mi, metric: /\dm$/.test(d.text) });
      };
      if ('requestVideoFrameCallback' in work) {
        await seek(from);
        await new Promise<void>((res) => {
          let done = false; const end = () => { if (done) return; done = true; work.pause(); res(); };
          const cb = (_n: number, meta: { mediaTime: number }) => { if (done) return; frame(meta.mediaTime); if (meta.mediaTime >= to || work.ended) end(); else (work as any).requestVideoFrameCallback(cb); };
          (work as any).requestVideoFrameCallback(cb); work.onended = end; work.playbackRate = 0.75; work.play().catch(end);
        });
      } else for (let t = from; t < to; t += 0.12) { await seek(t); frame(t); }
      got.push({ s, pts });
    }
    // video time -> game time: the game clock runs a little faster than the video
    const k = 1 + (rate !== null && rate > 0 && rate < 0.6 ? rate : 0.27) / 100;
    const unit = sameUnit(got.flatMap((g) => g.pts));
    return got.flatMap(({ s, pts }) => { const r = straightTime(pts.filter(unit), s.hi, s.lo); return r ? [{ sector: s.sector, hi: s.hi, lo: s.lo, sec: r.sec * k, kmh: r.kmh / k, err: r.err }] : []; });
  }

  input.addEventListener('change', async () => {
    const f = input.files?.[0]; if (!f || running) return;
    const typed = lapIn.value.trim() ? parseLapTimeToMs(lapIn.value) : null;
    lapIn.setAttribute('aria-invalid', String(Boolean(lapIn.value.trim()) && typed === null));
    if (lapIn.value.trim() && typed === null) { setStatus('Enter the lap time like 2:43.755, or leave it empty.'); input.value = ''; return; }
    running = true; input.disabled = true;
    try { await run(f, typed === null ? null : typed / 1000); }
    catch (e) { console.error('lap check', e); setStatus('The check stopped with an error. Please try again.'); }
    finally { running = false; input.disabled = false; input.value = ''; prog.hidden = true; }
  });
  async function run(f: File, entered: number | null) {
    out.hidden = true; out.innerHTML = ''; player.hidden = true;
    work.src = URL.createObjectURL(f); player.src = work.src;
    try { await new Promise<void>((res, rej) => { work.onloadedmetadata = () => res(); work.onerror = () => rej(new Error('format')); }); }
    catch { setStatus('This video can’t be opened in this browser. Try an MP4 or WebM file.'); return; }
    const dur = work.duration;
    if (work.videoHeight < 700) { setStatus(`This video is ${work.videoHeight}p. The check needs 720p or higher.`); return; }
    setStatus('Reading the HUD brightness…', 0);
    const bs: number[] = []; for (let i = 1; i <= 8; i++) bs.push(brightness(await seek((dur * i) / 9)));
    const P = median(bs);
    const lap = pickLap(await readAll(dur, P), entered);
    const finish = await readFinish(lap, P);
    const res = findings(lap, entered, finish);
    const ref = speedRef(carIn.value); const lapSec = finish ?? entered ?? (lap.filter((r) => r.clk !== null).pop()?.clk ?? 0);
    let speed: SpeedCheck = compareSpeed([], null);
    // an extra: if it fails, the rest of the check still counts
    try { if (res.check.rate !== null && lapSec > 120 && !res.focus.length) speed = compareSpeed(await readSpeed(lap, lapSec, res.check.rate), ref?.best ?? null); } catch (e) { console.error('speed check', e); }
    if (speed.diff !== null && speed.diff > FASTER_LOOK) res.list.push({ code: 'speed', level: speed.diff > FASTER_PROBLEM ? 'problem' : 'look', text: `Faster on the straights than every ${ref!.car} lap we measured: +${speed.diff.toFixed(1)} %. The car may be changed. Compare the straights with another ${ref!.car} video.` });
    const read = lap.filter((r) => r.clk !== null); const from = read[0]?.t ?? 0, len = (read[read.length - 1]?.t ?? dur) - from;
    const wins: WinResult[] = []; const all: number[] = [];
    for (let w = 0; w < WINDOWS; w++) {
      const at = from + len * (0.04 + 0.92 * (w / (WINDOWS - 1))) - WIN_LEN / 2;
      setStatus(`Checking the frame rate, part ${w + 1} of ${WINDOWS}…`, 0.82 + 0.18 * (w / WINDOWS));
      const pts = await sample(Math.max(0, at), WIN_LEN, P);
      // video frame length from the media times, then only pairs of directly following frames
      const dm = pts.slice(1).map((p, i) => p.m - pts[i].m).filter((x) => x > 0);
      const fd = median(dm);
      const dcs: number[] = []; const seq: number[] = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (a.c === null || b.c === null) continue;
        if (Math.abs(b.m - a.m - fd) > 0.3 * fd) continue;
        if (res.focus.some((u) => b.m > u.at - 0.25 && a.m < u.end + 0.25)) continue; // slow motion: the clock steps say nothing about the frame rate
        dcs.push((b.c - a.c) * 1000);
        if (seq.length < 12) seq.push(b.c);
      }
      // the clock must run (no pre-race / finish screen)
      const cs = pts.map((p) => p.c).filter((c): c is number => c !== null);
      const running = cs.length > 10 && cs[cs.length - 1] - cs[0] > (res.focus.length ? 0.2 : 0.5) * WIN_LEN;
      const ev = running ? evaluate(dcs) : { pairs: 0, off: 0, fps: null };
      wins.push({ at: Math.max(0, at), ...ev, seq });
      if (running) all.push(...dcs);
    }
    const tot = evaluate(all);
    setStatus('Done.', 1);
    render(tot, wins, res, entered, finish, speed, ref);
  }

  function render(tot: { pairs: number; off: number; fps: number | null }, wins: WinResult[], res: { check: ClockCheck; list: Finding[]; focus: FocusUse[] }, entered: number | null, finish: number | null, speed: SpeedCheck, ref: ReturnType<typeof speedRef>) {
    const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
    const pct = (x: number) => `${Math.round(x * 100)}%`;
    let head: string;
    if (tot.pairs < 60) head = '<p class="fr-v fr-unclear"><b>Not enough clock readings.</b> The race clock could not be read on enough frames. Check the video quality (at least 720p) and try again.</p>';
    else {
      const v = verdict(tot.off);
      head = v === 'standard'
        ? `<p class="fr-v fr-ok"><b>Standard frame rate (30 fps).</b> The clock moves in steps of 0, 33 or 67 ms as expected.</p>`
        : v === 'not-standard'
          ? `<p class="fr-v fr-bad"><b>Not the standard frame rate.</b> The game ran at about ${tot.fps ? tot.fps.toFixed(0) : '?'} fps. ${pct(tot.off)} of the clock steps don't fit a 30 fps game.</p>`
          : `<p class="fr-v fr-unclear"><b>Unclear.</b> ${pct(tot.off)} of the clock steps don't fit a 30 fps game. Look at the clock frame by frame (see below) before deciding.</p>`;
    }
    const rows = wins.map((w) => `<tr><td>${mmss(w.at)}</td><td>${w.pairs || '–'}</td><td>${w.pairs ? pct(w.off) : '–'}</td><td>${w.fps ? w.fps.toFixed(1) : '–'}</td></tr>`).join('');
    const ev = wins.find((w) => w.seq.length >= 8);
    const seq = ev ? ev.seq.map((c, i) => `<li><span>${c.toFixed(3)}</span>${i ? `<em>+${Math.round((c - ev.seq[i - 1]) * 1000)} ms</em>` : ''}</li>`).join('') : '';
    // summary first: what a moderator has to look at
    const rateBad = tot.pairs >= 60 && verdict(tot.off) !== 'standard'; const rateThin = tot.pairs < 60;
    const problems = res.list.filter((x) => x.level === 'problem').length + (rateBad ? 1 : 0); const looks = res.list.filter((x) => x.level === 'look').length + (rateThin ? 1 : 0);
    const top = problems ? `<p class="fr-v fr-bad"><b>${problems === 1 ? '1 finding' : `${problems} findings`}.</b> Watch the spots below before you decide.</p>`
      : looks ? '<p class="fr-v fr-unclear"><b>Nothing suspicious found, but not everything could be read.</b> See below.</p>'
        : '<p class="fr-v fr-ok"><b>Nothing suspicious found.</b></p>';
    const li = res.list.map((x) => `<li class="is-${x.level}"><span>${x.text}</span>${x.at !== undefined ? `<button type="button" class="btn btn-s btn-sm" data-at="${x.at.toFixed(2)}">Watch at ${mmss(x.at)}</button>` : ''}</li>`);
    const has = (...k: Finding['code'][]) => res.list.some((x) => k.includes(x.code));
    if (!has('unreadable')) {
      if (!has('cut')) li.push(`<li class="is-ok"><span>${has('slowmo', 'focus') ? 'No cut found.' : 'No cut, pause or slow motion found.'}</span></li>`);
      if (!has('rate')) li.push(`<li class="is-ok"><span>Clock speed normal (+${res.check.rate!.toFixed(2)} % against the video).</span></li>`);
      if (finish !== null && !has('finish')) li.push(`<li class="is-ok"><span>${entered !== null ? 'Final time matches' : 'Final time in the video'}: <b class="tnum">${lapfmt(finish)}</b></span></li>`);
      if (!has('speed')) li.push(speed.diff !== null
        ? `<li class="is-ok"><span>Speed on the straights normal: ${Math.round(speed.kmh!)} km/h on average, ${speed.diff >= -0.3 ? 'like' : `${(-speed.diff).toFixed(1)} % slower than`} the fastest ${ref!.car} laps we measured.</span></li>`
        : `<li class="is-info"><span>${res.focus.length ? 'Speed on the straights: not measured, because Focus was used.' : speed.kmh === null ? 'Speed on the straights: could not be read in this video.' : ref ? `Speed on the straights: ${Math.round(speed.kmh)} km/h on average, too few straights to compare.` : `Speed on the straights: ${Math.round(speed.kmh)} km/h on average. No comparison laps for this car yet.`}</span></li>`);
    }
    const sp = speed.rows.map((r) => `<tr><td>${r.sector}</td><td>${r.hi} to ${r.lo} m</td><td>${r.sec.toFixed(2)} s</td><td>${Math.round(r.kmh)} km/h</td><td>${ref?.best[r.sector] ? `${ref.best[r.sector].toFixed(2)} s` : '–'}</td></tr>`).join('');
    out.innerHTML = `${top}<ul class="fr-list">${li.join('')}</ul>
      <p class="fr-note">Clock readable on ${pct(res.check.readable)} of the lap. Not checked: scripts, macros, nitrous, track limits, missing parts.</p>
      ${res.focus.length ? `<h2 class="fr-h">Where Focus was used</h2><div class="fr-spots">${res.focus.map((u) => `<button type="button" class="btn btn-s btn-sm" data-at="${u.at.toFixed(2)}">${mmss(u.at)}</button>`).join('')}</div>
      <p class="fr-note">Times in the video. A click starts one second earlier.</p>` : ''}
      ${sp ? `<h2 class="fr-h">Speed on the straights</h2>
      <table class="fr-t"><thead><tr><th>Sector</th><th>Before checkpoint</th><th>Time</th><th>Speed</th><th>Fastest measured</th></tr></thead><tbody>${sp}</tbody></table>
      <p class="fr-note">Same distance for every driver, so the times can be compared directly. Faster than everyone on most straights points to a changed car. Same speed means the lap time comes from the driving. Nitrous is included. Differences under about 1.5 % can't be told apart.</p>` : ''}
      <h2 class="fr-h">Frame rate</h2>${head}
      <table class="fr-t"><thead><tr><th>Video at</th><th>Clock steps</th><th>Not 30 fps</th><th>Game fps</th></tr></thead><tbody>${rows}</tbody></table>
      ${seq ? `<p class="fr-sub">Race clock on following frames (from ${mmss(ev!.at)}):</p><ol class="fr-seq">${seq}</ol>` : ''}
      <p class="fr-note">At 30 fps the clock can only move by 0, 33 or 67 ms from one video frame to the next. Steps of about 25–28 ms mean the game produced more than 30 frames per second. The lap time itself is still real time.</p>`;
    out.hidden = false;
  }
}

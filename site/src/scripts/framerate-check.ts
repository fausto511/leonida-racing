// Lap check for moderators (Fausto 22.12.2026), grown out of the frame rate check (Fausto 17.12.2026, RS-0144).
// 1) Whole lap: race clock against video time (lap-check-core.ts): pause, map, weapon wheel, cuts, clock speed,
//    final time against the entered time. 2) Frame rate: reads the race clock of a Gellhorn lap video
// frame by frame in several windows and checks whether the game ran at the standard 30 fps.
// Why it works: the HUD clock shows the game time of the frame. At 30 fps it can only move in steps of
// 0 / 33 / 67 ms between two video frames (whatever the recording frame rate). Steps of ~25-28 ms mean the
// game produced frames faster than 30 fps (unlocked frame rate). Found in the HaytchTek review 17.12.2026.
// Everything runs locally in the browser; nothing is uploaded. COPY: internal page, Claude.
import { W, H, readClock, brightness, median } from './lap-analyzer-core';
import { findings, pickLap, lapfmt, type Reading, type Finding, type ClockCheck } from './lap-check-core';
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
  async function readAll(dur: number, P: number): Promise<Reading[]> {
    const pts: Reading[] = [];
    if ('requestVideoFrameCallback' in work) {
      await seek(0);
      await new Promise<void>((res) => {
        let done = false;
        const end = () => { if (done) return; done = true; work.onpause = null; work.onended = null; work.pause(); res(); };
        const cb = (_n: number, meta: { mediaTime: number }) => {
          if (done) return;
          pts.push({ t: meta.mediaTime, clk: readClock(grab(), P) });
          if (pts.length % 15 === 0) setStatus('Reading the whole lap…', 0.05 + 0.55 * (meta.mediaTime / dur));
          if (work.ended) end(); else (work as any).requestVideoFrameCallback(cb);
        };
        (work as any).requestVideoFrameCallback(cb);
        work.onended = end; work.onpause = () => { if (!work.ended && !done) work.play().catch(end); };
        work.playbackRate = 4; work.play().catch(end);
      });
    }
    if (pts.length < dur * 2) {
      pts.length = 0;
      for (let t = 0; t < dur; t += 0.25) { pts.push({ t, clk: readClock(await seek(t), P) }); if (pts.length % 10 === 0) setStatus('Reading the whole lap…', 0.05 + 0.55 * (t / dur)); }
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
    const read = lap.filter((r) => r.clk !== null); const from = read[0]?.t ?? 0, len = (read[read.length - 1]?.t ?? dur) - from;
    const wins: WinResult[] = []; const all: number[] = [];
    for (let w = 0; w < WINDOWS; w++) {
      const at = from + len * (0.04 + 0.92 * (w / (WINDOWS - 1))) - WIN_LEN / 2;
      setStatus(`Checking the frame rate, part ${w + 1} of ${WINDOWS}…`, 0.62 + 0.38 * (w / WINDOWS));
      const pts = await sample(Math.max(0, at), WIN_LEN, P);
      // video frame length from the media times, then only pairs of directly following frames
      const dm = pts.slice(1).map((p, i) => p.m - pts[i].m).filter((x) => x > 0);
      const fd = median(dm);
      const dcs: number[] = []; const seq: number[] = [];
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        if (a.c === null || b.c === null) continue;
        if (Math.abs(b.m - a.m - fd) > 0.3 * fd) continue;
        dcs.push((b.c - a.c) * 1000);
        if (seq.length < 12) seq.push(b.c);
      }
      // the clock must run (no pre-race / finish screen)
      const cs = pts.map((p) => p.c).filter((c): c is number => c !== null);
      const running = cs.length > 10 && cs[cs.length - 1] - cs[0] > 0.5 * WIN_LEN;
      const ev = running ? evaluate(dcs) : { pairs: 0, off: 0, fps: null };
      wins.push({ at: Math.max(0, at), ...ev, seq });
      if (running) all.push(...dcs);
    }
    const tot = evaluate(all);
    setStatus('Done.', 1);
    render(tot, wins, res, entered, finish);
  }

  function render(tot: { pairs: number; off: number; fps: number | null }, wins: WinResult[], res: { check: ClockCheck; list: Finding[] }, entered: number | null, finish: number | null) {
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
    const problems = res.list.filter((x) => x.level === 'problem').length + (rateBad ? 1 : 0); const looks = res.list.length - res.list.filter((x) => x.level === 'problem').length + (rateThin ? 1 : 0);
    const top = problems ? `<p class="fr-v fr-bad"><b>${problems === 1 ? '1 finding' : `${problems} findings`}.</b> Watch the spots below before you decide.</p>`
      : looks ? '<p class="fr-v fr-unclear"><b>Nothing suspicious found, but not everything could be read.</b> See below.</p>'
        : '<p class="fr-v fr-ok"><b>Nothing suspicious found.</b></p>';
    const li = res.list.map((x) => `<li class="is-${x.level}"><span>${x.text}</span>${x.at !== undefined ? `<button type="button" class="btn btn-s btn-sm" data-at="${x.at.toFixed(2)}">Watch at ${mmss(x.at)}</button>` : ''}</li>`);
    const has = (...k: Finding['code'][]) => res.list.some((x) => k.includes(x.code));
    if (!has('unreadable')) {
      if (!has('slowmo', 'cut')) li.push('<li class="is-ok"><span>No pause, slow motion or cut found.</span></li>');
      if (!has('rate')) li.push(`<li class="is-ok"><span>Clock speed normal (+${res.check.rate!.toFixed(2)} % against the video).</span></li>`);
      if (finish !== null && !has('finish')) li.push(`<li class="is-ok"><span>${entered !== null ? 'Final time matches' : 'Final time in the video'}: <b class="tnum">${lapfmt(finish)}</b></span></li>`);
    }
    out.innerHTML = `${top}<ul class="fr-list">${li.join('')}</ul>
      <p class="fr-note">Clock readable on ${pct(res.check.readable)} of the lap. Not checked: scripts, macros, nitrous, track limits, missing parts.</p>
      <h2 class="fr-h">Frame rate</h2>${head}
      <table class="fr-t"><thead><tr><th>Video at</th><th>Clock steps</th><th>Not 30 fps</th><th>Game fps</th></tr></thead><tbody>${rows}</tbody></table>
      ${seq ? `<p class="fr-sub">Race clock on following frames (from ${mmss(ev!.at)}):</p><ol class="fr-seq">${seq}</ol>` : ''}
      <p class="fr-note">At 30 fps the clock can only move by 0, 33 or 67 ms from one video frame to the next. Steps of about 25–28 ms mean the game produced more than 30 frames per second. The lap time itself is still real time.</p>`;
    out.hidden = false;
  }
}

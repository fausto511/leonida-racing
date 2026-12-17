// Frame rate check (Fausto 17.12.2026, RS-0144): moderator tool. Reads the race clock of a Gellhorn lap video
// frame by frame in several windows and checks whether the game ran at the standard 30 fps.
// Why it works: the HUD clock shows the game time of the frame. At 30 fps it can only move in steps of
// 0 / 33 / 67 ms between two video frames (whatever the recording frame rate). Steps of ~25-28 ms mean the
// game produced frames faster than 30 fps (unlocked frame rate). Found in the HaytchTek review 17.12.2026.
// Everything runs locally in the browser; nothing is uploaded. COPY: internal page, Claude.
import { W, H, readClock, brightness, median } from './lap-analyzer-core';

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
  const out = $<HTMLElement>('fr-out');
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

  input.addEventListener('change', async () => {
    const f = input.files?.[0]; if (!f) return;
    out.hidden = true; out.innerHTML = '';
    work.src = URL.createObjectURL(f);
    try { await new Promise<void>((res, rej) => { work.onloadedmetadata = () => res(); work.onerror = () => rej(new Error('format')); }); }
    catch { setStatus('This video can’t be opened in this browser. Try an MP4 or WebM file.'); return; }
    const dur = work.duration;
    setStatus('Reading the HUD brightness…', 0);
    const bs: number[] = []; for (let i = 1; i <= 8; i++) bs.push(brightness(await seek((dur * i) / 9)));
    const P = median(bs);
    const wins: WinResult[] = []; const all: number[] = [];
    for (let w = 0; w < WINDOWS; w++) {
      const at = dur * (0.08 + 0.84 * (w / (WINDOWS - 1))) - WIN_LEN / 2;
      setStatus(`Reading the race clock, part ${w + 1} of ${WINDOWS}…`, w / WINDOWS);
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
    render(tot, wins);
  });

  function render(tot: { pairs: number; off: number; fps: number | null }, wins: WinResult[]) {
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
    out.innerHTML = `${head}
      <table class="fr-t"><thead><tr><th>Video at</th><th>Clock steps</th><th>Not 30 fps</th><th>Game fps</th></tr></thead><tbody>${rows}</tbody></table>
      ${seq ? `<p class="fr-sub">Race clock on following frames (from ${mmss(ev!.at)}):</p><ol class="fr-seq">${seq}</ol>` : ''}
      <p class="fr-note">At 30 fps the clock can only move by 0, 33 or 67 ms from one video frame to the next. Steps of about 25–28 ms mean the game produced more than 30 frames per second. The lap time itself is still real time.</p>`;
    out.hidden = false;
  }
}

// Lap Analyzer page script (Fausto 08.12.2026, test page). Everything runs locally: the chosen video is
// opened with an object URL, frames are drawn to a canvas and read with lap-analyzer-core.ts.
// COPY: all texts are Claude placeholders -> Codex (DEC-0088).
import { W, H, RA, readClock, cdFrame, digitDist, tensBox, countdownMask, brightness, offsets, jumps, offsetAt, finishTime, median, type Sample } from './lap-analyzer-core';
import { REFERENCE_LAPS, DEFAULT_REF, GELLHORN_CHECKPOINTS, type RefKey } from '../data/lap-analyzer';
import { GELLHORN_SECTORS, TRACK_VIEWBOX, START_LINE } from '../data/gellhorn-sectors';
import { getSupabase, backendConfigured } from './supabase-client';

/** Anonymous daily counter (Fausto 29.12.2026, privacy policy section 12): only what happened, no video, no lap time. */
function count(e: 'started' | 'finished' | 'low_res' | 'bad_format' | 'unreadable') {
  if (!backendConfigured || location.hostname !== 'leonidaracing.com') return;
  getSupabase().rpc('log_lap_analyzer', { p_event: e }).then(() => {}, () => {});
}

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(3).padStart(6, '0')}`;
const sign = (d: number) => `${d > 0 ? '+' : d < 0 ? '−' : '±'}${Math.abs(d).toFixed(3)}`;

function parseLap(v: string): number | null {
  const m = v.trim().match(/^(\d{1,2}):(\d{2})[.,](\d{3})$/); if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]) + Number(m[3]) / 1000;
}

const where = (n: number) => GELLHORN_SECTORS[n - 1].name;
/** Track map with the given sectors marked 1, 2, 3 (same order as the cards below it). */
function trackMap(marked: number[]): string {
  const line = (n: number) => GELLHORN_SECTORS[n - 1].line;
  const label = `Track map: ${marked.map((n, i) => `${i + 1}. ${where(n)}`).join(', ')}`;
  return `<div class="la-map card"><svg viewBox="${TRACK_VIEWBOX}" role="img" aria-label="${label}">
    <polyline class="la-map-t" points="${GELLHORN_SECTORS.map((s) => s.line).join(' ')}" />
    <line class="la-map-s" x1="${START_LINE.x1}" y1="${START_LINE.y1}" x2="${START_LINE.x2}" y2="${START_LINE.y2}" />
    ${marked.map((n) => `<polyline class="la-map-m" points="${line(n)}" />`).join('')}
    ${marked.map((n, i) => { const [x, y] = GELLHORN_SECTORS[n - 1].mid; return `<circle cx="${x}" cy="${y}" r="28" /><text x="${x}" y="${y}" dy=".36em">${i + 1}</text>`; }).join('')}
  </svg><p class="la-map-n">Don’t know the corners? <a href="${import.meta.env.BASE_URL}guide/gellhorn-motorsports-park/#corners" class="lr-noext" target="_blank" rel="noopener">See all eight in the Gellhorn guide</a></p></div>`;
}

export function initLapAnalyzer() {
  const input = $<HTMLInputElement>('la-file');
  const lapIn = $<HTMLInputElement>('la-lap');
  const status = $<HTMLElement>('la-status'); const bar = $<HTMLElement>('la-bar'); const prog = $<HTMLElement>('la-prog');
  const out = $<HTMLElement>('la-out'); const player = $<HTMLVideoElement>('la-player');
  const diagBox = $<HTMLElement>('la-diag');
  // diagnosis: what the tool read from the HUD (no images), for testers to send when a result looks wrong
  let diag: Record<string, unknown> = {};
  $<HTMLButtonElement>('la-diag-btn')?.addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(diag)], { type: 'application/json' }));
    a.download = `lap-analyzer-diagnosis-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.json`; a.click();
  });
  const mmss = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  if (!input) return;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const work = document.createElement('video'); work.muted = true; work.preload = 'auto'; work.playsInline = true;

  // reference lap switch (Fausto 26.12.2026): changing it redraws the result, the video isn't read again
  let REF = REFERENCE_LAPS[DEFAULT_REF]; let redraw: (() => void) | null = null;
  const refBtns = document.querySelectorAll<HTMLButtonElement>('[data-ref]');
  refBtns.forEach((b) => b.addEventListener('click', () => {
    REF = REFERENCE_LAPS[b.dataset.ref as RefKey];
    refBtns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    document.querySelectorAll<HTMLElement>('[data-ref-info]').forEach((x) => { x.hidden = x.dataset.refInfo !== b.dataset.ref; });
    redraw?.();
  }));
  // Browsers show (almost) no frames in a tab that isn't visible, so the reading would miss checkpoints:
  // wait there and go on when the visitor is back (Fausto 26.12.2026)
  let reading = false, playing = false;
  const visible = () => document.hidden ? new Promise<void>((r) => { const f = () => { if (!document.hidden) { document.removeEventListener('visibilitychange', f); r(); } }; document.addEventListener('visibilitychange', f); }) : Promise.resolve();
  let before = '';
  document.addEventListener('visibilitychange', () => {
    if (!reading) return;
    if (document.hidden) { before = status.textContent || ''; if (playing) work.pause(); status.textContent = 'Paused. Come back to this tab to go on.'; }
    else { status.textContent = before; if (playing) work.play().catch(() => {}); }
  });
  const setStatus = (t: string, p?: number) => { status.textContent = t; if (p !== undefined) { prog.hidden = false; bar.style.width = `${Math.round(p * 100)}%`; } };
  const seek = async (t: number) => { await visible(); return new Promise<ImageData>((res, rej) => {
    const done = () => { work.removeEventListener('seeked', done); try { ctx.drawImage(work, 0, 0, W, H); res(ctx.getImageData(0, 0, W, H)); } catch (e) { rej(e); } };
    work.addEventListener('seeked', done); work.currentTime = t;
  }); };

  // Once a video is picked, links open in a new tab: the result only lives on this page, leaving it means
  // reading the whole video again (Fausto 28.12.2026). Links to a spot on this page and downloads stay as they are.
  let picked = false;
  document.addEventListener('click', (e) => {
    if (!picked || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element | null)?.closest?.<HTMLAnchorElement>('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || !/^https?:$/.test(a.protocol)) return;
    if (a.hash && a.origin === location.origin && a.pathname === location.pathname) return;
    e.preventDefault(); window.open(a.href, '_blank', 'noopener');
  });

  lapIn.addEventListener('change', () => redraw?.());
  input.addEventListener('change', async () => {
    const f = input.files?.[0]; if (!f) return;
    picked = true; count('started');
    out.hidden = true; out.innerHTML = ''; diagBox.hidden = true; redraw = null;
    const url = URL.createObjectURL(f); work.src = url; player.src = url;
    try {
      await new Promise<void>((res, rej) => { work.onloadedmetadata = () => res(); work.onerror = () => rej(new Error('format')); });
    } catch { count('bad_format'); setStatus('This video can’t be opened in your browser. Try an MP4 file.'); return; }
    // 720p is required (Fausto 17.12.2026): below that the countdown can't be read reliably and checkpoints go off
    if (work.videoHeight < 700) { count('low_res'); setStatus(`Your video is ${work.videoHeight}p. The Lap Analyzer needs 720p or higher. Use the original recording from your console, not a compressed copy.`); return; }
    const dur = work.duration; const t0 = performance.now();
    diag = { tool: 'lap-analyzer 2026-12-17', ua: navigator.userAgent, video: { w: work.videoWidth, h: work.videoHeight, dur, mb: Math.round(f.size / 1e5) / 10 } };
    (window as any).__laDebug = diag;
    reading = true;
    // 1) brightness of the HUD text (night laps are darker)
    const bs: number[] = []; for (let i = 1; i <= 8; i++) bs.push(brightness(await seek((dur * i) / 9)));
    const P = median(bs);
    // 2) coarse pass: play the video fast and read the HUD on the frames the browser shows (much faster than
    //    seeking, which decodes from the last keyframe every time). Fallback: seek every 0.2 s.
    const samples: Sample[] = [];
    if ('requestVideoFrameCallback' in work) {
      await seek(0);
      await new Promise<void>((res) => {
        let done = false;
        const cb = (_n: number, meta: { mediaTime: number }) => {
          if (done) return;
          ctx.drawImage(work, 0, 0, W, H); const img = ctx.getImageData(0, 0, W, H);
          const cf = cdFrame(img, P); samples.push({ t: meta.mediaTime, cd: cf.v, clk: readClock(img, P), g16: samples.length % 3 === 0 ? cf.g16 : null });
          if (samples.length % 15 === 0) setStatus('Reading your lap…', (meta.mediaTime / dur) * 0.8);
          if (!work.ended) (work as any).requestVideoFrameCallback(cb); else { done = true; res(); }
        };
        (work as any).requestVideoFrameCallback(cb);
        work.onended = () => { done = true; res(); };
        work.onpause = () => { if (!work.ended && !done && !document.hidden) work.play().catch(() => {}); };
        work.playbackRate = 4; playing = true; if (!document.hidden) work.play().catch(() => res());
      });
      playing = false; work.onpause = null; work.pause();
    }
    if (samples.length < dur * 2) {
      samples.length = 0;
      for (let t = 0; t < dur; t += 0.2) {
        const img = await seek(t); const cf = cdFrame(img, P); samples.push({ t, cd: cf.v, clk: readClock(img, P), g16: cf.g16 });
        if (samples.length % 10 === 0) setStatus('Reading your lap…', (t / dur) * 0.8);
      }
    }
    samples.sort((a, b) => a.t - b.t); const tCoarse = performance.now();
    const off = offsets(samples); const J = jumps(samples);
    // diagnosis for testers' videos (read in the browser console): coarse countdown reads and checkpoint windows
    const r3 = (x: number | null) => (x === null ? null : Math.round(x * 1000) / 1000);
    Object.assign(diag, { P, n: samples.length, J: J.map((j) => j.map(r3)), cd: samples.map((q) => [r3(q.t), q.cd]), clk: samples.map((q) => [r3(q.t), r3(q.clk)]) });
    if (off.length < 50 || J.length < GELLHORN_CHECKPOINTS - 3) {
      // where in the video the countdown couldn't be read (inside the lap, at least 2.5 s)
      const lapA = off.length ? off[0][0] : 0, lapB = off.length ? off[off.length - 1][0] : dur;
      const gaps: [number, number][] = []; let last = lapA;
      for (const q of samples) { if (q.t < lapA || q.t > lapB || q.cd === null) continue; if (q.t - last >= 2.5) gaps.push([last, q.t]); last = q.t; }
      if (lapB - last >= 2.5) gaps.push([last, lapB]);
      const where = off.length < 50 ? ' The race clock at the bottom right couldn’t be read.'
        : gaps.length ? ` The countdown at the top of the screen couldn’t be read ${gaps.slice(0, 3).map(([x, y]) => `from ${mmss(x)} to ${mmss(y)}`).join(', ')} in your video${gaps.length > 3 ? ' and in more places' : ''}.` : '';
      count('unreadable'); setStatus(`We couldn’t read the race HUD in this video (${J.length} of ${GELLHORN_CHECKPOINTS} checkpoints found).${where} Use the original recording of a Gellhorn Time Trial lap, 720p or higher, with the HUD on.`);
      reading = false; prog.hidden = true; diagBox.hidden = false; return;
    }
    // 3) exact frame of each checkpoint (Gellhorn Labs/sektoren-test/skript/proto.py, tested against a
    //    reference from three methods). a) learn this video's countdown font from coarse reads that match the
    //    value expected from their level; b) around each jump read every frame and decide "old level or new
    //    level (+10 s)"; c) frames the digits can't be read in: watch only the tens digit (a jump changes it,
    //    a regular 1-second tick changes the units digit).
    const own: (Float32Array | null)[] = Array(10).fill(null);
    // Es[i]: countdown phase of segment i (countdown = ceil(Es[i] - t)); segment i lies before jump i
    const Es: (number | null)[] = Array(J.length + 1).fill(null);
    {
      const acc: Float32Array[][] = Array.from({ length: 10 }, () => []);
      const bounds = [0, ...J.map(([a, b]) => (a + b) / 2), dur];
      for (let i = 0; i + 1 < bounds.length; i++) {
        const seg = samples.filter((q) => q.cd !== null && q.t > bounds[i] + 0.3 && q.t < bounds[i + 1] - 0.3);
        if (seg.length < 5) continue;
        const bs = seg.map((q) => (q.cd as number) + q.t); const lvl = median(bs);
        const near = bs.filter((x) => Math.abs(x - lvl) < 1.2).sort((x, y) => x - y); if (near.length < 3) continue;
        const E = near[Math.floor(near.length * 0.1)];
        // cd + t lies in [phase, phase + 1): the middle of the 20th and the 80th percentile minus 1 is unbiased and
        // robust against a few misread coarse values
        Es[i] = (near[Math.floor(near.length * 0.2)] + near[Math.floor(near.length * 0.8)] - 1) / 2;
        for (const q of seg) {
          if (!q.g16 || q.g16.length !== 4) continue;
          const x = E - q.t; const c = Math.ceil(x); const fr = c - x;
          if (fr <= 0.06 || fr >= 0.94 || q.cd !== c) continue;
          const dg = [Math.floor(c / 600), Math.floor(c / 60) % 10, Math.floor((c % 60) / 10), c % 10];
          dg.forEach((d, j) => acc[d].push(q.g16![j]));
        }
      }
      acc.forEach((l, d) => { if (l.length >= 3) { const m = new Float32Array(l[0].length); l.forEach((v) => v.forEach((x, j) => (m[j] += x / l.length))); own[d] = m; } });
    }
    const fps = 60; const cps: number[] = []; const unsure = new Set<number>();
    const canPlay = 'requestVideoFrameCallback' in work;
    // plays from `from` at half speed and hands every presented frame to onFrame until it returns true
    const playFrames = async (from: number, onFrame: (img: ImageData, t: number) => boolean) => {
      await seek(Math.max(0, from));
      await new Promise<void>((res) => {
        let done = false;
        const finish = () => { if (done) return; done = true; playing = false; work.onpause = null; work.onended = null; work.pause(); res(); };
        const cb = (_n: number, meta: { mediaTime: number }) => {
          if (done) return;
          ctx.drawImage(work, 0, 0, W, H);
          if (onFrame(ctx.getImageData(0, 0, W, H), meta.mediaTime) || work.ended) finish(); else (work as any).requestVideoFrameCallback(cb);
        };
        (work as any).requestVideoFrameCallback(cb);
        work.onended = finish;
        work.onpause = () => { if (!done && !work.ended && !document.hidden) work.play().catch(finish); };
        work.playbackRate = 0.5; playing = true; if (!document.hidden) work.play().catch(finish);
      });
    };
    const xr = (m1: Uint8Array, m2: Uint8Array) => { let s2 = 0; for (let j = 0; j < m1.length; j++) s2 += m1[j] ^ m2[j]; return s2; };
    for (let k = 0; k < J.length; k++) {
      const [a, b, lvl] = J[k];
      // phase from the segment before the jump and the one after it (-10 s). They agree within about ±0.2 s on
      // the test laps. The first segment also holds the start countdown: for the first checkpoint only the segment
      // after it counts; if the two disagree, the last segment (finish) is the less reliable one
      const eB = Es[k], eA = Es[k + 1] !== null ? (Es[k + 1] as number) - 10 : null;
      const Eo = k === 0 && eA !== null ? eA : eB === null ? eA : eA === null ? eB : Math.abs(eB - eA) <= 0.5 ? (eB + eA) / 2 : k === J.length - 1 ? eB : null;
      // lab: 0 old level, 1 new level, 2 new level only if the phase estimate is a little off (old+9 / old+11, seen
      // when a checkpoint falls on a 1-second tick, NOISY 09.12.) - also what a misread units digit looks like
      type F = { t: number; lab: 0 | 1 | 2 | null; gray: Uint8Array; mask: Uint8Array };
      const fr: F[] = [];
      const label = (g: Float32Array[] | null, t: number): 0 | 1 | 2 | null => {
        if (!g || g.length !== 4) return null;
        // phase known: at time t only one old and one new value are possible (two near a 1-second tick). Compare
        // the frame with exactly these values instead of reading digits freely: old and new always differ in the
        // tens digit, so a units digit the font makes ambiguous (0/9 at night xI-GHOS, 6/8 in daylight iknmui,
        // 09.12.) can't decide it. Distances on test frames: right class 30-90, wrong class +110 or more
        if (Eo !== null) {
          const x = Eo - t; const c = Math.ceil(x); const fr = c - x;
          const ok = fr < 0.15 ? [c, c + 1] : fr > 0.85 ? [c, c - 1] : [c];
          const dist = (v: number) => { if (v < 0) return 1e9; const d = [Math.floor(v / 600), Math.floor(v / 60) % 10, Math.floor((v % 60) / 10), v % 10]; return d.reduce((s2, dd, j) => s2 + digitDist(dd, g[j], own), 0); };
          const b0 = Math.min(...ok.map(dist)), b1 = Math.min(...ok.map((v) => dist(v + 10)));
          const b2 = Math.min(...ok.flatMap((v) => [v + 9, v + 11]).filter((v) => !ok.includes(v - 10)).map(dist));
          const bn = Math.min(b1, b2);
          if (Math.min(b0, bn) > 150 || Math.abs(b0 - bn) < 40) return null;
          return b0 < bn ? 0 : b1 <= b2 ? 1 : 2;
        }
        const dg = g.map((v) => { let bd = 0, be = 1e9; for (let d = 0; d < 10; d++) { const e = digitDist(d, v, own); if (e < be) { be = e; bd = d; } } return bd; });
        const sec = dg[2] * 10 + dg[3]; if (sec > 59) return null;
        // minutes from the context: a misread minute digit must not throw the frame away
        let best = 1e9, lb: 0 | 1 = 0;
        for (let m = 0; m < 4; m++) for (const [L, l] of [[lvl, 1], [lvl - 10, 0]] as [number, 0 | 1][]) { const e = Math.abs(m * 60 + sec + t - L); if (e < best) { best = e; lb = l; } }
        return best < 3 ? lb : null;
      };
      const isNew = (q: F) => q.lab === 1 || q.lab === 2;
      // returns the jump frame, or "wait" while a candidate made of uncertain (2) reads still needs the next second
      const findJump = (final: boolean): F | null | 'wait' => {
        const rd = fr.filter((q) => q.lab !== null);
        for (let i = 0; i < rd.length; i++) {
          if (!isNew(rd[i])) continue;
          const nx = rd.slice(i + 1, i + 19); // the digit "pop" after a jump can look old for a few frames
          if (!(nx.length >= 6 && nx.filter(isNew).length >= 0.6 * nx.length)) continue;
          if (nx.filter((q) => q.lab === 1).length >= 3) return rd[i];
          // only uncertain reads: a real jump shows clear new-level values after the next tick, a misread digit
          // falls back to the old level
          const t0 = rd[i].t; const later = rd.filter((q) => q.t > t0 + 0.35 && q.t <= t0 + 1.2);
          const n1 = later.filter((q) => q.lab === 1).length, n0 = later.filter((q) => q.lab === 0).length;
          if (n1 >= 3 && n1 > n0) return rd[i];
          if (!final && fr[fr.length - 1].t < t0 + 1.2) return 'wait';
        }
        return null;
      };
      let hit: F | null = null;
      const add = (img: ImageData, t: number) => { const cf = cdFrame(img, P); fr.push({ t, lab: label(cf.g16, t), gray: cf.gray, mask: countdownMask(img, P) }); };
      const enough = () => {
        const h = findJump(false); const t = fr[fr.length - 1].t;
        return (h && h !== 'wait' && fr.filter((q) => q.t > h.t && q.lab !== null).length >= 18) || (t > b + 0.6 && h !== 'wait') || t > b + 2;
      };
      if (canPlay) {
        // play the window slowly and read every frame the browser shows (one seek per checkpoint instead of one
        // per frame: about 4x faster, 10.12.)
        await playFrames(a - 0.1, (img, t) => { add(img, t); return enough(); });
        fr.sort((x, y) => x.t - y.t);
      } else {
        for (let t = a - 0.1; ; t += 1 / fps) { add(await seek(t + 0.25 / fps), t); if (enough()) break; }
      }
      { const h = findJump(true); hit = h === 'wait' ? null : h; }
      // a frame the browser skipped right before the jump would move it one frame late: read it by seeking
      if (hit && canPlay) {
        const prev = fr.filter((q) => q.t < hit!.t).pop();
        if (prev && hit.t - prev.t > 1.5 / fps) {
          for (let t = hit.t - 1 / fps; t > prev.t + 0.5 / fps; t -= 1 / fps) add(await seek(t + 0.25 / fps), t);
          fr.sort((x, y) => x.t - y.t); const h = findJump(true); hit = h === 'wait' ? null : h;
        }
      }
      ((diag.fine ??= []) as unknown[]).push({ k, Eo: r3(Eo), hit: hit ? r3(hit.t) : null, fr: fr.map((q) => [r3(q.t), q.lab]) });
      if (!hit) {
        const D = xr(fr[0].mask, fr[fr.length - 1].mask);
        const i = fr.findIndex((q) => xr(q.mask, fr[0].mask) >= 0.5 * D);
        cps.push(fr[Math.max(0, i)].t); unsure.add(k);
      } else {
        let tj = hit.t;
        const olds = fr.filter((q) => q.t < hit!.t && q.lab === 0); const lo = olds[olds.length - 1];
        if (lo && tj - lo.t > 0.05) {
          const box = tensBox(lo.gray, P);
          if (box) {
            const [bx, by, bw, bh] = box; const t8 = 0.8 * P;
            const reg = (g: Uint8Array) => { const m = new Uint8Array(bw * bh); for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const yy = by + y, xx = bx + x; if (yy < RA.h && xx < RA.w) m[y * bw + x] = g[yy * RA.w + xx] > t8 ? 1 : 0; } return m; };
            const r0 = reg(lo.gray), D = xr(r0, reg(hit.gray));
            const z = fr.find((q) => q.t > lo.t && q.t <= hit!.t && xr(reg(q.gray), r0) >= 0.5 * D); if (z) tj = z.t;
          } else unsure.add(k);
        }
        // the countdown couldn't be read between the last old-level value (fine frames or coarse reads) and the
        // first new-level frame: the jump can lie anywhere in that gap, so the checkpoint is marked uncertain.
        // 360p world record video, 17.12.2026: CP 11 gap 0.94 s (+0.239 s), CP 14 gap 1.30 s (-0.758 s), both unmarked before
        const oldC = samples.filter((q) => q.cd !== null && q.t < hit!.t && Math.abs((q.cd as number) + q.t - (lvl - 10)) < 1.5).pop();
        const lastOld = Math.max(lo ? lo.t : -1, oldC ? oldC.t : -1);
        if (hit.t - lastOld > 0.1) unsure.add(k);
        cps.push(tj);
      }
      setStatus('Finding the checkpoints…', 0.8 + (0.2 * (k + 1)) / J.length);
    }
    diag.ms = { coarse: Math.round(tCoarse - t0), fine: Math.round(performance.now() - tCoarse) };
    // 4) splits in game time
    // keep only checkpoints inside the timed lap (a video can show a restart, the countdown before the start
    // or the beginning of the next lap)
    const lapFrom = off[0][0], lapTo = off[off.length - 1][0] + 0.2;
    const keep = cps.map((t, i) => { const o = offsetAt(off, t); return { t, s: o === null ? null : t - o, u: unsure.has(i) }; })
      .filter((c) => c.s !== null && c.t >= lapFrom && c.t <= lapTo && (c.s as number) > 0.5);
    // more than 25 candidates (a misread run can look like a +10 jump): keep, for every record checkpoint,
    // the candidate closest to where it should be on this lap (record splits scaled to this lap)
    if (keep.length > GELLHORN_CHECKPOINTS) {
      const wrCum: number[] = []; REF.sectors.slice(0, GELLHORN_CHECKPOINTS).reduce((a, x) => { wrCum.push(a + x); return a + x; }, 0);
      const scale = (keep[keep.length - 1].s as number) / wrCum[wrCum.length - 1];
      const pick = wrCum.map((w) => keep.reduce((b, c) => (Math.abs((c.s as number) - w * scale) < Math.abs((b.s as number) - w * scale) ? c : b)));
      keep.length = 0; [...new Set(pick)].forEach((c) => keep.push(c));
    }
    Object.assign(diag, { cps: cps.map(r3), keep: keep.map((c) => [r3(c.t), r3(c.s), c.u]) });
    cps.length = 0; keep.forEach((c) => cps.push(c.t));
    const unsureCp = keep.map((c, i) => (c.u ? i : -1)).filter((i) => i >= 0);
    const splits = keep.map((c) => c.s);
    if (splits.some((s) => s === null) || cps.length !== GELLHORN_CHECKPOINTS) {
      count('unreadable'); setStatus(`Found ${cps.length} of ${GELLHORN_CHECKPOINTS} checkpoints. Make sure the video shows one full lap from the start line to the finish.`);
      reading = false; prog.hidden = true; diagBox.hidden = false; return;
    }
    const sp = splits as number[];
    // finish: step frame by frame after the last running clock read; the clock stops on the lap time
    let finish: number | null = null;
    {
      const last = off[off.length - 1]; const cLast = last[0] - last[1]; const vals: number[] = [];
      const take = (img: ImageData) => { const v = readClock(img, P); if (v !== null && v >= cLast - 0.15 && v <= cLast + 0.6) vals.push(Math.round(v * 1000)); };
      if (canPlay) await playFrames(last[0] - 0.1, (img, t) => { take(img); return t > last[0] + 1.5; });
      else for (let t = last[0] - 0.1; t <= last[0] + 1.5; t += 1 / 60) take(await seek(t));
      const cnt = new Map<number, number>(); vals.forEach((v) => cnt.set(v, (cnt.get(v) ?? 0) + 1));
      const frozen = [...cnt.entries()].filter(([, c]) => c >= 4).map(([v]) => v);
      if (frozen.length) finish = Math.max(...frozen) / 1000;
      if (finish !== null && (finish - sp[sp.length - 1] < 2.5 || finish - sp[sp.length - 1] > 6)) finish = null;
      if (finish === null) finish = finishTime(samples, off, sp[sp.length - 1]);
    }
    const startVideo = offsetAt(off, samples.find((s) => s.clk !== null)!.t) ?? 0;
    reading = false; prog.hidden = true;
    Object.assign(diag, { finish, typed: parseLap(lapIn.value), splits: sp.map(r3), unsure: unsureCp, total: Math.round(performance.now() - t0) });
    count('finished'); setStatus(`Done in ${Math.round((performance.now() - t0) / 1000)} s.`); diagBox.hidden = false;
    // reads the typed lap time on every redraw, so it also works when entered after the analysis (Fausto 28.12.2026)
    redraw = () => { const typed = parseLap(lapIn.value); render(sp, finish ?? typed, finish, typed, [startVideo, ...cps], unsureCp); }; redraw();
  });

  function render(sp: number[], lap: number | null, finish: number | null, typed: number | null, starts: number[], unsureCp: number[]) {
    // checkpoint i (0-based) ends sector i+1 and starts sector i+2: both sector times depend on it
    const unsureSec = new Set<number>(); unsureCp.forEach((i) => { unsureSec.add(i + 1); unsureSec.add(i + 2); });
    const ends = lap !== null ? [...sp, lap] : sp;
    const sec = ends.map((e, i) => (i === 0 ? e : e - ends[i - 1]));
    // split = race clock when the sector ends (checkpoint n, or the finish for sector 26); "Watch" in the table
    // jumps to just before that moment so the split can be checked against the clock in the video
    const endVideo = (i: number) => (i + 1 < starts.length ? starts[i + 1] : starts[0] + (lap ?? 0));
    const rows = sec.map((s, i) => ({ n: i + 1, you: s, wr: REF.sectors[i], d: s - REF.sectors[i], start: starts[i], split: ends[i], end: endVideo(i) }));
    let gap = 0;
    const tr = rows.map((r) => { gap += r.d; return `<tr><td>${r.n}<span class="la-where-s">${where(r.n)}</span></td><td class="la-where">${where(r.n)}</td><td class="tnum la-split">${fmt(r.split)}<span>${r.n < 26 ? `CP ${r.n}` : 'Finish'}</span></td><td class="tnum">${unsureSec.has(r.n) ? '<span class="la-unsure" title="Checkpoint hard to read in this video, may be off by a few tenths">≈</span>' : ''}${r.you.toFixed(3)}</td><td class="tnum">${r.wr.toFixed(3)}</td><td class="tnum la-d ${r.d > 0.05 ? 'is-slow' : r.d < -0.05 ? 'is-fast' : ''}">${sign(r.d)}</td><td class="tnum la-gap">${sign(gap)}</td><td><button type="button" class="la-jump" data-t="${r.end}" title="Jump to just before ${r.n < 26 ? `checkpoint ${r.n}` : 'the finish'}">Watch</button></td></tr>`; }).join('');
    const worst = [...rows].filter((r) => !unsureSec.has(r.n)).sort((a, b) => b.d - a.d).filter((r) => r.d > 0).slice(0, 3);
    const yt = (n: number) => `https://www.youtube.com/watch?v=${REF.youtubeId}&t=${Math.max(0, Math.floor(REF.videoStart[n - 1] - 1))}s`;
    const check = finish === null
      ? (typed !== null ? `<p class="la-note">We couldn’t read the finish time, so the last sector uses the lap time you entered.</p>` : `<p class="la-note">We couldn’t read the finish time. Enter your lap time above to see the last sector.</p>`)
      : typed === null ? `<p class="la-ok">Lap time read from your video: <strong>${fmt(finish)}</strong></p>`
      : Math.abs(typed - finish) < 0.0005 ? `<p class="la-ok">✓ Your video shows ${fmt(finish)}, the same as the lap time you entered.</p>`
      : `<p class="la-warn">Your video shows ${fmt(finish)}, but you entered ${fmt(typed)}.</p>`;
    out.innerHTML = `
      <div class="la-sum card">
        <div><span class="la-k">Your lap</span><strong class="tnum">${lap !== null ? fmt(lap) : '–'}</strong></div>
        <div><span class="la-k">Reference lap</span><strong class="tnum">${fmt(REF.lapMs / 1000)}</strong><span class="la-s">${REF.label} · ${REF.driver} · ${REF.car}</span></div>
        <div><span class="la-k">Gap</span><strong class="tnum">${lap !== null ? sign(lap - REF.lapMs / 1000) : '–'}</strong></div>
      </div>
      ${check}
      ${unsureSec.size ? `<p class="la-note">≈ ${unsureSec.size} sectors are marked as uncertain: a checkpoint was hard to read in your video, so these times can be off by a few tenths.</p>` : ''}
      ${worst.length ? `<h2 class="lr-h2 lr-h2-s">Where you lose the most</h2>${trackMap(worst.map((r) => r.n))}<div class="la-worst">${worst.map((r, i) => `
        <div class="la-w card"><span class="la-k">${i + 1} · Sector ${r.n}</span><b class="la-w-n">${where(r.n)}</b><strong class="tnum is-slow">${sign(r.d)} s</strong>
          <span class="la-s">You ${r.you.toFixed(3)} · Reference ${r.wr.toFixed(3)}</span>
          <span class="la-btns"><button type="button" class="btn la-jump" data-t="${r.start}">Watch your lap</button><a class="btn btn-ghost" href="${yt(r.n)}" target="_blank" rel="noopener">Watch the reference ↗</a></span></div>`).join('')}</div>` : ''}
      <div class="la-player-wrap" id="la-player-slot"></div>
      <h2 class="lr-h2 lr-h2-s">Sector times</h2>
      <div class="la-table card"><table><thead><tr><th>Sector</th><th class="la-where">Where</th><th>Split</th><th>You</th><th>Ref.</th><th>Diff</th><th>Gap</th><th></th></tr></thead><tbody>${tr}</tbody></table></div>`;
    $('la-player-slot').appendChild(player); player.hidden = false;
    out.hidden = false;
    out.querySelectorAll<HTMLButtonElement>('.la-jump').forEach((b) => b.addEventListener('click', () => {
      player.currentTime = Math.max(0, Number(b.dataset.t) - 1); player.play().catch(() => {});
      player.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  }
}

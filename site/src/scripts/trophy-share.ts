// Share trophies as an image (Fausto 18.12.2026, stage 1): drawn in the browser on a canvas, 1080x1350
// (feeds of Instagram, X, Discord, Reddit). Phone: the system share sheet (image + text with link);
// desktop: download + text with link copied. Nothing is stored or made public. Two variants:
// "collection" (count, tiers, best three) and "single" (one earned trophy: new, or picked on its card).
// Colours: Corporate Design + trophy tier tones (DEC-0230 Nachtrag 17.12.). COPY: Claude placeholders -> Codex.
import { badgeHtml, badgeNumber, type Badge } from '../data/badge';

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum';
export interface ShareRow { key: string; name: string; tier: Tier; description: string; earned_at: string | null; is_new?: boolean }
const TIER_ORDER: Record<Tier, number> = { platinum: 4, gold: 3, silver: 2, bronze: 1 };
const TIER_LABEL: Record<Tier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };
const TIER_COL: Record<Tier, string> = { bronze: '#8E5A3A', silver: '#C7CCD6', gold: '#C8962A', platinum: '#F24B9D' };
const TIER_GLOW: Record<Tier, string> = { bronze: '#A8724F', silver: '#E6E9EE', gold: '#E9C46A', platinum: '#FF7DBA' };
const C = { bg: '#0B0B14', card: '#14141F', text: '#FBF7EA', soft: '#B4B4C2', muted: '#9C9CAB', orange: '#FF955A', line: 'rgba(200,200,222,.16)' };
const W = 1080, H = 1350, PAD = 84;
const DISPLAY = "'LR Display', 'Arial Narrow', sans-serif", TEXT = "'LR Text', -apple-system, 'Segoe UI', sans-serif";
const TROPHY_PATH = '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>';

/** best first: highest tier, then most recent */
export const bestOf = (rows: ShareRow[]) => rows.filter((r) => r.earned_at)
  .sort((a, b) => TIER_ORDER[b.tier] - TIER_ORDER[a.tier] || new Date(b.earned_at!).getTime() - new Date(a.earned_at!).getTime());

function img(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
const svgImg = (svg: string) => img('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));
const trophySvg = (col: string) => svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="240" height="240" fill="none" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${TROPHY_PATH}</svg>`);

function rr(x: CanvasRenderingContext2D, X: number, Y: number, w: number, h: number, r: number) {
  x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath();
}
function font(x: CanvasRenderingContext2D, px: number, weight = 800, display = true, spacing = 0) {
  x.font = `${weight} ${px}px ${display ? DISPLAY : TEXT}`;
  (x as any).letterSpacing = `${spacing}px`;
}
function fit(x: CanvasRenderingContext2D, text: string, max: number, px: number, weight = 800, display = true) {
  let s = px; font(x, s, weight, display); while (x.measureText(text).width > max && s > 20) { s -= 2; font(x, s, weight, display); } return s;
}
function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  if (line) out.push(line); return out;
}

async function base(x: CanvasRenderingContext2D, name: string, badge: Badge | undefined) {
  x.fillStyle = C.bg; x.fillRect(0, 0, W, H);
  // header band recipe (DEC-0174): pink 14 % top right, orange 10 % bottom left
  let g = x.createRadialGradient(W, 0, 0, W, 0, W * 1.1); g.addColorStop(0, 'rgba(242,75,157,.14)'); g.addColorStop(.55, 'rgba(242,75,157,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(0, H, 0, 0, H, W * .95); g.addColorStop(0, 'rgba(255,149,90,.10)'); g.addColorStop(.6, 'rgba(255,149,90,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  let nx = PAD;
  const bh = badge ? badgeHtml(badge, 132) : '';
  const m = bh.match(/<svg[\s\S]*<\/svg>/);
  if (badge && m) {
    const svg = m[0].replace(/<text[\s\S]*?<\/text>/, '').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    try { x.drawImage(await svgImg(svg), PAD, PAD, 132, 132); } catch { /* badge is optional */ }
    const num = badgeNumber(badge.n); font(x, num.length >= 3 ? 40 : 48, 800); x.fillStyle = C.text; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(num, PAD + 66, PAD + 68);
    nx = PAD + 160;
  }
  x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = C.text;
  // no subtitle: trophies cover more than Time Attack (garage, crews, community)
  fit(x, name.toUpperCase(), W - nx - PAD, 64); x.textBaseline = 'middle'; x.fillText(name.toUpperCase(), nx, PAD + 70); x.textBaseline = 'alphabetic';
}
async function footer(x: CanvasRenderingContext2D, logo: string) {
  const y = H - PAD;
  x.fillStyle = C.line; x.fillRect(PAD, y - 78, W - 2 * PAD, 2);
  let lx = PAD;
  try { const l = await img(logo); const h = 38; const w = (l.width / l.height) * h; x.drawImage(l, PAD, y - h - 2, w, h); lx = PAD + w + 18; } catch { /* mark is optional */ }
  font(x, 32, 800, true, 3); x.fillStyle = C.text; x.fillText('LEONIDA RACING', lx, y - 8);
  font(x, 28, 600, false); x.fillStyle = C.soft; x.textAlign = 'right'; x.fillText('leonidaracing.com', W - PAD, y - 8); x.textAlign = 'left';
}

export async function drawCollection(rows: ShareRow[], name: string, badge: Badge | undefined, logo: string, sticker?: (key: string) => string | undefined): Promise<HTMLCanvasElement> {
  await document.fonts.ready; await Promise.all([document.fonts.load(`800 60px ${DISPLAY}`), document.fonts.load(`600 24px ${TEXT}`)]).catch(() => {});
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!;
  await base(x, name, badge);
  const got = rows.filter((r) => r.earned_at).length;
  font(x, 26, 700, false, 5); x.fillStyle = C.orange; x.fillText('TROPHIES', PAD, 400);
  font(x, 220, 800); x.fillStyle = C.text; x.fillText(String(got), PAD - 8, 600);
  const w = x.measureText(String(got)).width; font(x, 76, 800); x.fillStyle = C.muted; x.fillText(` / ${rows.length}`, PAD + w, 600);
  let tx = PAD; const tiers: Tier[] = ['platinum', 'gold', 'silver', 'bronze'];
  for (const t of tiers) {
    const n = rows.filter((r) => r.tier === t && r.earned_at).length;
    x.fillStyle = TIER_COL[t]; x.beginPath(); x.arc(tx + 11, 658, 11, 0, Math.PI * 2); x.fill();
    font(x, 34, 800); x.fillStyle = C.text; x.fillText(String(n), tx + 32, 670); const nw = x.measureText(String(n)).width;
    font(x, 26, 600, false); x.fillStyle = C.muted; x.fillText(TIER_LABEL[t], tx + 42 + nw, 669);
    tx += 42 + nw + x.measureText(TIER_LABEL[t]).width + 46;
  }
  const best = bestOf(rows).slice(0, 3);
  let y = 730;
  for (const r of best) {
    const h = 128; rr(x, PAD, y, W - 2 * PAD, h, 18); x.fillStyle = C.card; x.fill();
    x.lineWidth = 2; x.strokeStyle = r.tier === 'platinum' ? 'rgba(242,75,157,.45)' : C.line; x.stroke();
    const st = sticker?.(r.key);
    try { if (st) x.drawImage(await img(st), PAD + 20, y + 14, 100, 100); else x.drawImage(await trophySvg(TIER_GLOW[r.tier]), PAD + 32, y + 28, 72, 72); } catch { /* icon optional */ }
    x.fillStyle = C.text; fit(x, r.name, W - 2 * PAD - 180, 44); x.fillText(r.name, PAD + 136, y + 62);
    font(x, 26, 600, false); x.fillStyle = TIER_COL[r.tier] === '#8E5A3A' ? '#A8724F' : TIER_COL[r.tier]; x.fillText(TIER_LABEL[r.tier], PAD + 136, y + 100);
    y += h + 22;
  }
  if (!best.length) { font(x, 34, 600, false); x.fillStyle = C.soft; x.fillText('The hunt starts now.', PAD, 790); }
  await footer(x, logo);
  return cv;
}

export async function drawNew(r: ShareRow, rows: ShareRow[], name: string, badge: Badge | undefined, logo: string, isNew = true, sticker?: string): Promise<HTMLCanvasElement> {
  await document.fonts.ready; await Promise.all([document.fonts.load(`800 60px ${DISPLAY}`), document.fonts.load(`600 24px ${TEXT}`)]).catch(() => {});
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d')!;
  await base(x, name, badge);
  const cx = W / 2;
  const glow = x.createRadialGradient(cx, 610, 0, cx, 610, 420);
  const tint: Record<Tier, string> = { bronze: 'rgba(142,90,58,.22)', silver: 'rgba(199,204,214,.16)', gold: 'rgba(200,150,42,.20)', platinum: 'rgba(242,75,157,.20)' };
  glow.addColorStop(0, tint[r.tier]); glow.addColorStop(1, 'rgba(11,11,20,0)'); x.fillStyle = glow; x.fillRect(0, 250, W, 760);
  x.textAlign = 'center'; font(x, 26, 700, false, 5); x.fillStyle = C.orange; x.fillText(isNew ? 'NEW TROPHY UNLOCKED' : 'TROPHY UNLOCKED', cx, 360);
  let drawn = false;
  if (sticker) { try { x.drawImage(await img(sticker), cx - 190, 380, 380, 380); drawn = true; } catch { /* fall back to the medal */ } }
  if (!drawn) {
    x.beginPath(); x.arc(cx, 560, 150, 0, Math.PI * 2); x.fillStyle = C.card; x.fill(); x.lineWidth = 6; x.strokeStyle = TIER_COL[r.tier]; x.stroke();
    try { x.drawImage(await trophySvg(TIER_GLOW[r.tier]), cx - 90, 470, 180, 180); } catch { /* icon optional */ }
  }
  x.fillStyle = C.text; fit(x, r.name.toUpperCase(), W - 2 * PAD, 84); x.fillText(r.name.toUpperCase(), cx, 810);
  font(x, 32, 700, false); x.fillStyle = TIER_COL[r.tier] === '#8E5A3A' ? '#A8724F' : TIER_COL[r.tier]; x.fillText(TIER_LABEL[r.tier], cx, 862);
  font(x, 34, 400, false); x.fillStyle = C.soft;
  wrap(x, r.description, W - 2 * PAD - 120).slice(0, 3).forEach((l, i) => x.fillText(l, cx, 940 + i * 48));
  const got = rows.filter((q) => q.earned_at).length;
  const when = !isNew && r.earned_at ? `Earned ${new Date(r.earned_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · ` : '';
  font(x, 28, 600, false); x.fillStyle = C.muted; x.fillText(`${when}${got} of ${rows.length} trophies`, cx, 1110);
  x.textAlign = 'left';
  await footer(x, logo);
  return cv;
}

/** share sheet where the browser can share files (phones), else download + copy the text */
export async function shareImage(cv: HTMLCanvasElement, fileName: string, text: string): Promise<'shared' | 'saved' | 'cancelled'> {
  const blob: Blob = await new Promise((res) => cv.toBlob((b) => res(b!), 'image/png'));
  const file = new File([blob], fileName, { type: 'image/png' });
  const nav = navigator as any;
  if (nav.canShare?.({ files: [file] })) {
    try { await nav.share({ files: [file], text }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  try { await navigator.clipboard.writeText(text); } catch { /* clipboard is optional */ }
  return 'saved';
}

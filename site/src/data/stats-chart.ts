// Stats chart (RS-0137, Fausto 07.12.2026): every regular car on two stats of your choice.
// One page under /cars/rankings/stats-chart/. Build and browser share these functions: the build renders the
// default view into the HTML (crawlable chart, insights, table), the browser re-renders on every change.
// Base cars only (no standouts, DEC-0260), stock values from the in-game vehicle menu / scanner.
// COPY STATUS: all texts = Claude placeholders 07.12.2026 -> Codex review (DEC-0088).
// INDEXING: approved by Fausto 07.12.2026 (indexed, in the sitemap). Set to false to take it out again.

export const STATS_CHART_INDEXABLE = true;
export const STATS_CHART_PATH = 'cars/rankings/stats-chart/';
/** Link into the chart (RS-0137, Fausto 07.12.2026: vehicle page, compare page, ranking / class / maker strip). */
export function chartHref(base: string, o: { x?: AxisKey; y?: AxisKey; cls?: string | null; make?: string | null; cars?: string[] } = {}): string {
  const q = new URLSearchParams();
  if (o.x && o.y && !(o.x === 'speed' && o.y === 'accel')) { q.set('x', o.x); q.set('y', o.y); }
  if (o.cls) q.set('class', o.cls);
  if (o.make) q.set('make', o.make);
  if (o.cars?.length) q.set('cars', o.cars.slice(0, 4).join(','));
  const qs = q.toString();
  return `${base}${STATS_CHART_PATH}${qs ? `?${qs}` : ''}`;
}

export type AxisKey = 'speed' | 'accel' | 'handling' | 'offroad' | 'road' | 'offrating' | 'cost' | 'sell' | 'lap';
/** lap: lower is better AND the axis is flipped, so faster is always up / right. Strength left out (07.12.2026):
 *  almost every car has 3.0, the chart would be a line. */
export interface Axis { key: AxisKey; label: string; short: string; money?: boolean; lap?: boolean; lowerBetter?: boolean; max?: number }
export const AXES: Axis[] = [
  { key: 'speed', label: 'Speed', short: 'Speed', max: 10 },
  { key: 'accel', label: 'Acceleration', short: 'Acceleration', max: 10 },
  { key: 'handling', label: 'Handling', short: 'Handling', max: 10 },
  { key: 'offroad', label: 'Off-road handling', short: 'Off-road', max: 10 },
  { key: 'road', label: 'Road rating', short: 'Road rating', max: 1000 },
  { key: 'offrating', label: 'Off-road rating', short: 'Off-road rating', max: 1000 },
  { key: 'cost', label: 'Cost to register', short: 'Cost', money: true, lowerBetter: true },
  { key: 'sell', label: 'Sell value', short: 'Sell value', money: true },
  { key: 'lap', label: 'Gellhorn lap', short: 'Gellhorn lap', lap: true, lowerBetter: true },
];
export const axisBy = (k: string): Axis => AXES.find((a) => a.key === k) ?? AXES[0];

/** Ready-made views (chips above the chart). */
export const PRESETS: { x: AxisKey; y: AxisKey; label: string }[] = [
  { x: 'speed', y: 'accel', label: 'Speed vs acceleration' },
  { x: 'cost', y: 'road', label: 'Road rating vs cost' },
  { x: 'speed', y: 'handling', label: 'Speed vs handling' },
  { x: 'road', y: 'offrating', label: 'Road vs off-road' },
  { x: 'cost', y: 'sell', label: 'Cost vs sell value' },
  { x: 'speed', y: 'lap', label: 'Speed vs Gellhorn lap' },
];
export const DEFAULT_VIEW = { x: 'speed' as AxisKey, y: 'accel' as AxisKey };

export interface ChartCar { id: string; make: string; model: string; cls: string; logo: string; v: Partial<Record<AxisKey, number>> }
export interface ChartState { x: AxisKey; y: AxisKey; cls: string | null; make?: string | null; hl: string[]; sort?: { col: 'x' | 'y' | 'name'; dir: 1 | -1 } }
/** class / manufacturer focus (other cars stay as faint context) */
export const isOn = (c: ChartCar, s: ChartState) => (!s.cls || c.cls === s.cls) && (!s.make || c.logo === s.make);
const focused = (s: ChartState) => Boolean(s.cls || s.make);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export const carName = (c: ChartCar) => `${c.make} ${c.model}`;
export const lapText = (ms: number, short = false) => {
  const m = Math.floor(ms / 60000), sec = (ms % 60000) / 1000;
  return short ? `${m}:${String(Math.round(sec)).padStart(2, '0')}` : `${m}:${sec.toFixed(3).padStart(6, '0')}`;
};
export function fmt(a: Axis, n: number, short = false): string {
  if (a.lap) return lapText(n, short);
  if (a.money) return short && n >= 1000 ? `$${Math.round(n / 100) / 10}k`.replace('.0k', 'k') : `$${Math.round(n).toLocaleString('en-US')}`;
  return a.max === 10 ? n.toFixed(1) : String(Math.round(n));
}
const better = (a: Axis, p: number, q: number) => (a.lowerBetter ? p < q : p > q);

/** cars that have both values; class filter does NOT remove cars (other classes stay as faint context) */
export const plotted = (cars: ChartCar[], s: ChartState) => cars.filter((c) => c.v[s.x] != null && c.v[s.y] != null);
const inFocus = (cars: ChartCar[], s: ChartState) => plotted(cars, s).filter((c) => isOn(c, s));

// ---------------------------------------------------------------------------------------------- chart
function niceRange(vals: number[], a: Axis): [number, number] {
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (a.max === 10) return [Math.max(0, Math.floor(lo - 0.5)), Math.min(10, Math.ceil(hi + 0.5))];
  const span = hi - lo || hi || 1, pad = span * 0.08;
  lo = Math.max(0, lo - pad); hi += pad;
  const step = niceStep((hi - lo) / 5);
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
}
function niceStep(raw: number): number {
  const p = 10 ** Math.floor(Math.log10(raw)), f = raw / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
}
function ticks(lo: number, hi: number, a: Axis): number[] {
  const step = a.max === 10 ? (hi - lo > 6 ? 2 : 1) : niceStep((hi - lo) / 5);
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t * 1000) / 1000);
  return out;
}

/** The scatter plot as SVG. w/h = drawing size in px (browser: real width, so dots keep their size on phones). */
export function chartSvg(cars: ChartCar[], s: ChartState, base: string, w = 960, h = 540): string {
  const ax = axisBy(s.x), ay = axisBy(s.y);
  const pts = plotted(cars, s);
  const narrow = w < 560;
  const L = narrow ? 44 : 60, R = 16, T = 16, B = narrow ? 40 : 48;
  if (pts.length < 2) return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="Not enough data"><text x="${w / 2}" y="${h / 2}" text-anchor="middle" fill="#9C9CAB" font-size="14">Not enough cars with both values yet</text></svg>`;
  const [x0, x1] = niceRange(pts.map((c) => c.v[s.x]!), ax), [y0, y1] = niceRange(pts.map((c) => c.v[s.y]!), ay);
  const fx = (v: number) => (ax.lap ? x1 - v + x0 : v), fy = (v: number) => (ay.lap ? y1 - v + y0 : v); // lap: faster = right / up
  const X = (v: number) => L + ((fx(v) - x0) / (x1 - x0 || 1)) * (w - L - R);
  const Y = (v: number) => h - B - ((fy(v) - y0) / (y1 - y0 || 1)) * (h - T - B);
  const grid = ticks(x0, x1, ax).map((t) => `<line x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${h - B}" stroke="rgba(200,200,222,.10)"/><text x="${X(t)}" y="${h - B + 18}" text-anchor="middle" fill="#9C9CAB" font-size="12">${fmt(ax, t, true)}</text>`).join('')
    + ticks(y0, y1, ay).map((t) => `<line x1="${L}" x2="${w - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="rgba(200,200,222,.10)"/><text x="${L - 8}" y="${Y(t) + 4}" text-anchor="end" fill="#9C9CAB" font-size="12">${fmt(ay, t, true)}</text>`).join('');
  const axes = `<line x1="${L}" x2="${w - R}" y1="${h - B}" y2="${h - B}" stroke="rgba(200,200,222,.28)"/><line x1="${L}" x2="${L}" y1="${T}" y2="${h - B}" stroke="rgba(200,200,222,.28)"/>`
    + `<text x="${w - R}" y="${h - 6}" text-anchor="end" fill="#B4B4C2" font-size="13">${esc(ax.label)}${ax.lap ? ' (faster →)' : ax.money && ax.lowerBetter ? ' (lower is cheaper)' : ''}${ax.lap ? '' : ' →'}</text>`
    + `<text x="${L + 8}" y="${T + 14}" fill="#B4B4C2" font-size="13">↑ ${esc(ay.label)}${ay.lap ? ' (faster ↑)' : ''}</text>`;
  // identical positions: spread a little so every car stays clickable
  const seen = new Map<string, number>();
  const pos = pts.map((c) => {
    const px = X(c.v[s.x]!), py = Y(c.v[s.y]!), k = `${Math.round(px)}:${Math.round(py)}`;
    const n = seen.get(k) ?? 0; seen.set(k, n + 1);
    const ang = n * 2.4, rad = n ? 3 + n * 1.6 : 0;
    return { c, px: px + Math.cos(ang) * rad, py: py + Math.sin(ang) * rad };
  });
  // labels: the best trade-offs (frontier), topped up with the best cars on both values combined
  const nLab = narrow ? 3 : 5;
  const fr = frontier(cars, s).slice(0, nLab);
  const focus = inFocus(cars, s), span = (k: AxisKey) => { const v = focus.map((c) => c.v[k]!); return [Math.min(...v), Math.max(...v) - Math.min(...v) || 1]; };
  const [mx0, mxs] = span(s.x), [my0, mys] = span(s.y);
  const score = (c: ChartCar) => (ax.lowerBetter ? 1 - (c.v[s.x]! - mx0) / mxs : (c.v[s.x]! - mx0) / mxs) + (ay.lowerBetter ? 1 - (c.v[s.y]! - my0) / mys : (c.v[s.y]! - my0) / mys);
  const topped = [...fr, ...[...focus].sort((a, b) => score(b) - score(a)).filter((c) => !fr.includes(c))].slice(0, nLab);
  const hl = new Set(s.hl), front = new Set(topped.map((c) => c.id));
  const r = narrow ? 5 : 5.5;
  const order = (o: (typeof pos)[number]) => (hl.has(o.c.id) ? 3 : isOn(o.c, s) ? 2 : 1);
  const dots = [...pos].sort((a, b) => order(a) - order(b)).map(({ c, px, py }) => {
    const on = isOn(c, s), isHl = hl.has(c.id);
    const fill = isHl ? '#F24B9D' : on ? (focused(s) ? '#FF955A' : '#B4B4C2') : '#3A3A4E';
    const label = `${carName(c)}: ${ax.short} ${fmt(ax, c.v[s.x]!)}, ${ay.short} ${fmt(ay, c.v[s.y]!)}`;
    return `<a href="${base}cars/vehicles/${c.id}/" class="sc-dot${on ? '' : ' is-off'}${isHl ? ' is-hl' : ''}" data-id="${c.id}" aria-label="${esc(label)}"><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${isHl ? r + 1.5 : r}" fill="${fill}"${on || isHl ? '' : ' fill-opacity=".9"'}/><title>${esc(label)}</title></a>`;
  }).join('');
  // direct labels: highlighted cars + the best cars on both stats (frontier)
  // labels without overlaps: picks first, then the top cars; each tries four spots around its dot, else it is left out
  const labelled = pos.filter((o) => hl.has(o.c.id) || (front.has(o.c.id) && isOn(o.c, s)))
    .sort((a, b) => Number(hl.has(b.c.id)) - Number(hl.has(a.c.id)) || topped.findIndex((c) => c.id === a.c.id) - topped.findIndex((c) => c.id === b.c.id));
  const boxes: [number, number, number, number][] = [];
  const hit = (b: [number, number, number, number]) => boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])
    || pos.some((d) => d.px > b[0] - 3 && d.px < b[2] + 3 && d.py > b[1] - 3 && d.py < b[3] + 3);
  const labels = labelled.map(({ c, px, py }) => {
    const tw = c.model.length * 6.6 + 4, th = 14;
    for (const [dx, dy, anchor] of [[9, -8, 'start'], [9, 16, 'start'], [-9, -8, 'end'], [-9, 16, 'end']] as const) {
      const x = px + dx, y = py + dy, x0b = anchor === 'start' ? x : x - tw;
      const b: [number, number, number, number] = [x0b, y - th + 3, x0b + tw, y + 3];
      if (b[0] < L || b[2] > w - R || b[1] < T || b[3] > h - B || hit(b)) continue;
      boxes.push(b);
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}" font-size="12" font-weight="600" fill="${hl.has(c.id) ? '#F24B9D' : '#FBF7EA'}" class="sc-lab">${esc(c.model)}</text>`;
    }
    return '';
  }).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(`${ay.label} against ${ax.label} for ${pts.length} GTA VI cars`)}">${grid}${axes}${dots}${labels}</svg>`;
}

/** One line under the chart: which corner is the good one in this view. */
export function readHint(s: ChartState): string {
  const ax = axisBy(s.x), ay = axisBy(s.y);
  const cheapX = Boolean(ax.money && ax.lowerBetter), cheapY = Boolean(ay.money && ay.lowerBetter);
  const corner = `${cheapY ? 'Bottom' : 'Top'} ${cheapX ? 'left' : 'right'}`;
  const good = (a: Axis) => (a.lap ? 'fast Gellhorn laps' : `high ${a1(a)}`);
  if (cheapX && cheapY) return `${corner}: cheapest on both.`;
  if (cheapX) return `${corner}: ${good(ay)} for little money.`;
  if (cheapY) return `${corner}: ${good(ax)} for little money.`;
  return `${corner}: ${good(ax)} and ${good(ay)}.`;
}

// ---------------------------------------------------------------------------------------------- insights
/** Cars no other car beats on both axes (in focus = class filter), best x first. */
export function frontier(cars: ChartCar[], s: ChartState): ChartCar[] {
  const ax = axisBy(s.x), ay = axisBy(s.y), list = inFocus(cars, s);
  const dominated = (c: ChartCar) => list.some((o) => o !== c
    && !better(ax, c.v[s.x]!, o.v[s.x]!) && !better(ay, c.v[s.y]!, o.v[s.y]!)
    && (better(ax, o.v[s.x]!, c.v[s.x]!) || better(ay, o.v[s.y]!, c.v[s.y]!)));
  return list.filter((c) => !dominated(c)).sort((a, b) => (better(ax, a.v[s.x]!, b.v[s.x]!) ? -1 : 1));
}
const link = (c: ChartCar, base: string) => `<a href="${base}cars/vehicles/${c.id}/">${esc(carName(c))}</a>`;
const listOf = (items: string[]) => items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;

/** 2-4 data sentences about the current view ("What stands out"). */
export function insightsHtml(cars: ChartCar[], s: ChartState, base: string, clsLabel?: string): string {
  const ax = axisBy(s.x), ay = axisBy(s.y), list = inFocus(cars, s);
  const scope = clsLabel ?? (s.cls ? `${s.cls} cars` : 'GTA VI cars');
  if (list.length < 3) return `<li>Not enough ${esc(scope)} have both values yet.</li>`;
  const out: string[] = [];
  const best = (a: Axis, k: AxisKey) => [...list].sort((p, q) => (better(a, p.v[k]!, q.v[k]!) ? -1 : 1))[0];
  const bx = best(ax, s.x), by = best(ay, s.y);
  const top = (a: Axis) => (a.lap ? 'fastest Gellhorn lap' : a.lowerBetter ? `lowest ${a1(a)}` : `highest ${a1(a)}`);
  out.push(bx.id === by.id
    ? `The ${link(bx, base)} is best on both: ${top(ax)} (${fmt(ax, bx.v[s.x]!)}) and ${top(ay)} (${fmt(ay, bx.v[s.y]!)}).`
    : `${cap(top(ax))}: the ${link(bx, base)} (${fmt(ax, bx.v[s.x]!)}). ${cap(top(ay))}: the ${link(by, base)} (${fmt(ay, by.v[s.y]!)}).`);
  const fr = frontier(cars, s);
  if (fr.length >= 2 && fr.length <= 6) out.push(`No other car beats ${listOf(fr.map((c) => `the ${link(c, base)}`))} on both ${a1(ax)} and ${a1(ay)}.`);
  // relation between the two values
  // lap times count "faster = more", so the sentences read the same way as for the stats
  const vx = (c: ChartCar) => (ax.lap ? -c.v[s.x]! : c.v[s.x]!), vy = (c: ChartCar) => (ay.lap ? -c.v[s.y]! : c.v[s.y]!);
  const n = list.length, mx = list.reduce((t, c) => t + vx(c), 0) / n, my = list.reduce((t, c) => t + vy(c), 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const c of list) { const dx = vx(c) - mx, dy = vy(c) - my; sxy += dx * dy; sxx += dx * dx; syy += dy * dy; }
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const lapView = ax.lap || ay.lap, other = ax.lap ? ay : ax;
  if (n >= 8 && lapView) {
    const usual = Math.abs(r) >= 0.8 ? 'usually' : Math.abs(r) >= 0.5 ? 'often' : null;
    out.push(usual && r > 0
      ? `Among ${esc(scope)} with a Gellhorn lap, more ${a1(other)} ${usual} means a faster lap.`
      : usual ? `Among ${esc(scope)} with a Gellhorn lap, more ${a1(other)} ${usual} comes with a slower lap: the stat alone doesn’t predict the lap.`
      : `Among ${esc(scope)} with a Gellhorn lap, ${a1(other)} says little about the lap time: the dots spread widely.`);
    if (Math.abs(r) >= 0.5 && sxx) {
      const slope = sxy / sxx, icpt = my - slope * mx;
      const res = list.map((c) => ({ c, d: vy(c) - (icpt + slope * vx(c)) })).sort((a, b) => b.d - a.d);
      const above = res[0];
      if (above && above.d > 0) out.push(ay.lap
        ? `Fastest at Gellhorn for its ${a1(ax)}: the ${link(above.c, base)}.`
        : `Most ${a1(ay)} for its Gellhorn lap: the ${link(above.c, base)}.`);
    }
  } else if (n >= 8) {
    const rel = Math.abs(r) >= 0.8 ? 'closely' : Math.abs(r) >= 0.5 ? 'loosely' : null;
    if (rel) out.push(r > 0
      ? `Among ${esc(scope)}, ${a1(ax)} and ${a1(ay)} go ${rel} together: a higher value on one ${rel === 'closely' ? 'usually' : 'often'} comes with a higher value on the other.`
      : `Among ${esc(scope)}, ${a1(ax)} and ${a1(ay)} pull ${rel === 'closely' ? 'clearly' : 'slightly'} in opposite directions.`);
    else out.push(`Among ${esc(scope)}, ${a1(ax)} says little about ${a1(ay)}: the dots spread widely.`);
    // biggest outlier above the trend (only if the trend means something)
    if (Math.abs(r) >= 0.5 && sxx) {
      const slope = sxy / sxx, icpt = my - slope * mx;
      const res = list.map((c) => ({ c, d: (vy(c) - (icpt + slope * vx(c))) * (ay.lowerBetter && !ay.lap ? -1 : 1) })).sort((a, b) => b.d - a.d);
      const above = res[0];
      if (above && above.d > 0) out.push(ay.money && ay.lowerBetter
        ? `Best deal for its ${a1(ax)}: the ${link(above.c, base)} costs less to register than its ${a1(ax)} would suggest.`
        : `Most above the trend: the ${link(above.c, base)}, with more ${a1(ay)} than its ${a1(ax)} would suggest.`);
    }
  }
  return out.map((t) => `<li>${t}</li>`).join('');
}
const a1 = (a: Axis) => (a.lap ? a.label : a.label.toLowerCase());
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

// ---------------------------------------------------------------------------------------------- table
export const TABLE_SHOW = 20;
/** default: best first by the up value (highest stat, cheapest cost, fastest lap) */
const defaultSort = (s: ChartState) => ({ col: 'y' as const, dir: (axisBy(s.y).lowerBetter ? 1 : -1) as 1 | -1 });
export function tableRows(cars: ChartCar[], s: ChartState): ChartCar[] {
  const sort = s.sort ?? defaultSort(s);
  const list = inFocus(cars, s);
  const key = (c: ChartCar) => (sort.col === 'name' ? carName(c) : c.v[sort.col === 'x' ? s.x : s.y]!);
  return [...list].sort((a, b) => {
    const p = key(a), q = key(b);
    return (typeof p === 'string' ? p.localeCompare(q as string) : (p as number) - (q as number)) * sort.dir || carName(a).localeCompare(carName(b));
  });
}
export function tableHtml(cars: ChartCar[], s: ChartState, base: string, all = false): string {
  const ax = axisBy(s.x), ay = axisBy(s.y), rows = tableRows(cars, s), sort = s.sort ?? defaultSort(s);
  const th = (col: 'name' | 'x' | 'y', label: string, cls = '') => {
    const on = sort.col === col;
    return `<th class="${cls}" aria-sort="${on ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sort="${col}">${esc(label)}${on ? (sort.dir === 1 ? ' ↑' : ' ↓') : ''}</button></th>`;
  };
  const hl = new Set(s.hl);
  const body = rows.map((c, i) => `<tr class="${i >= TABLE_SHOW && !all ? 'sc-more' : ''}${hl.has(c.id) ? ' is-hl' : ''}"><td class="sc-rk">${i + 1}</td><td><a class="sc-car" href="${base}cars/vehicles/${c.id}/"><img src="${base}images/logos/${c.logo}-gta-6-logo.svg" alt="" width="24" height="24" loading="lazy" /><b>${esc(carName(c))}</b></a></td><td class="sc-cls">${esc(c.cls)}</td><td class="num">${fmt(ax, c.v[s.x]!)}</td><td class="num">${fmt(ay, c.v[s.y]!)}</td></tr>`).join('');
  return `<thead><tr><th class="sc-rk">#</th>${th('name', 'Car')}<th class="sc-cls">Class</th>${th('x', ax.short, 'num')}${th('y', ay.short, 'num')}</tr></thead><tbody>${body}</tbody>`;
}

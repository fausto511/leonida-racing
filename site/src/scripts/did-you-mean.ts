// "Did you mean" (moved out of scripts/cars.ts, 01.12.2026): one matcher for the Cars page and the site
// search, so both suggest the same name for the same typo. Word by word like the search itself
// ("mamba gr" -> Mamba GT); a tie goes to the shorter name ("vapid dominatr" -> Dominator, not
// Dominator '67 Buggy). Names are compared in lower case.

export function lev(a: string, b: string): number {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}

/** The candidate whose name is closest to q, or null when nothing is close enough (or q matches exactly). */
/** strict: the site search compares against many more names than the Cars page, so it allows fewer
 *  wrong letters (1 per 4 letters instead of 1 per 3) to keep "nitro" from turning into "Astron". */
export function didYouMean<T>(q: string, items: T[], nameOf: (item: T) => string, strict = false): T | null {
  const qw = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!qw.length) return null;
  const wordDist = (w: string, x: string) => Math.min(lev(w, x), w.length >= 3 ? lev(w, x.slice(0, w.length)) : Infinity);
  let best: { item: T; s: number; words: number } | null = null;
  for (const item of items) {
    const name = nameOf(item).toLowerCase();
    const words = name.split(/\s+/).filter(Boolean);
    if (!words.length) continue;
    const perWord = qw.reduce((sum, w) => sum + Math.min(...words.map((x) => wordDist(w, x))), 0);
    const s = Math.min(perWord, lev(qw.join(' '), name));
    if (!best || s < best.s || (s === best.s && words.length < best.words)) best = { item, s, words: words.length };
  }
  const len = qw.join('').length;
  const max = strict ? Math.max(1, Math.floor(len / 4)) : Math.max(2, Math.floor(len / 3));
  return best && best.s > 0 && best.s <= max ? best.item : null;
}

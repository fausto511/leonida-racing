// Database values inside public copy (Fausto 07.12.2026): texts write {self.road}, {base.speed} or
// {<vehicle id>.acceleration} instead of a fixed number, so a corrected value in the database updates
// every sentence that quotes it. Relative claims ("more than doubles", "the best in the set",
// "edges out the Darkling") are listed in copy-checks.json and re-checked on every build;
// a claim that no longer holds is printed as a build warning so the sentence can be reworded.
import { standoutValues, vehicleValues, standoutOptions } from './vehicles';
import checks from './copy-checks.json';

const KEY: Record<string, string> = {
  speed: 'stat_speed', acceleration: 'stat_acceleration', asphalt: 'stat_handling_asphalt', offroad: 'stat_handling_offroad',
  strength: 'stat_strength', road: 'rating_road', offroadRating: 'rating_offroad', register: 'register_cost_gtad',
};
const baseOf: Record<string, string> = Object.fromEntries(standoutOptions.map((s) => [s.id, s.baseId]));
const TOKEN = /\{([a-z0-9-]+)\.([a-zA-Z]+)\}/g;

export function copyValue(id: string, metric: string): number | null {
  const key = (KEY[metric] ?? '') as keyof (typeof vehicleValues)[string];
  // standouts first: their values live apart from vehicleValues (DEC-0256)
  const row = standoutValues[id]?.[key] ?? vehicleValues[id]?.[key];
  return row?.value == null ? null : Number(row.value);
}
const fmt = (metric: string, n: number) =>
  metric === 'register' ? `$${Math.round(n).toLocaleString('en-US')}`
  : metric === 'road' || metric === 'offroadRating' ? String(Math.round(n)) : n.toFixed(1);

/** Replaces {self.x}, {base.x} and {<id>.x} with the current database value. selfId = the vehicle the text belongs to. */
export function fillCopy(text: string, selfId: string, baseId?: string): string {
  return text.replace(TOKEN, (_all, who: string, metric: string) => {
    const id = who === 'self' ? selfId : who === 'base' ? (baseId ?? baseOf[selfId] ?? selfId) : who;
    const v = copyValue(id, metric);
    if (v == null) {
      console.warn(`[copy] ${selfId}: no ${metric} value for ${id}`);
      return '';
    }
    return fmt(metric, v);
  });
}

type Check =
  | { id: string; t: 'rel'; a: string; b: string; m: string; mb?: string; op: '>' | '<' | '=' }
  | { id: string; t: 'eq'; a: string; b: string; m: string[] }
  | { id: string; t: 'ratio'; a: string; b: string; m: string; lo: number; hi: number; strict: boolean }
  | { id: string; t: 'ext'; a: string; m: string; among: string[]; max: boolean };

/** Build-time check of the relative claims; returns one line per claim that no longer matches the values. */
export function copyCheckFailures(): string[] {
  const out: string[] = [];
  const v = (id: string, m: string) => copyValue(id, m);
  for (const c of checks as unknown as Check[]) {
    if (c.t === 'rel') {
      const x = v(c.a, c.m), y = v(c.b, c.mb ?? c.m);
      if (x == null || y == null) continue;
      const op = x > y ? '>' : x < y ? '<' : '=';
      if (op !== c.op) out.push(`${c.id}: ${c.a} ${c.m} ${x} is no longer ${c.op} ${c.b} ${y}`);
    } else if (c.t === 'eq') {
      for (const m of c.m) {
        const x = v(c.a, m), y = v(c.b, m);
        if (x != null && y != null && x !== y) out.push(`${c.id}: text says the numbers match ${c.b}, but ${m} is ${x} vs ${y}`);
      }
    } else if (c.t === 'ratio') {
      const x = v(c.a, c.m), y = v(c.b, c.m);
      if (x == null || !y) continue;
      const r = x / y;
      if (c.strict ? r <= c.lo : r < c.lo || r > c.hi) out.push(`${c.id}: ${c.m} ratio ${r.toFixed(2)} no longer fits the wording`);
    } else if (c.t === 'ext') {
      const vals = c.among.map((id) => v(id, c.m)).filter((n): n is number => n != null);
      const mine = v(c.a, c.m);
      if (mine == null || !vals.length) continue;
      const ext = c.max ? Math.max(...vals) : Math.min(...vals);
      if (mine !== ext) out.push(`${c.id}: no longer the ${c.max ? 'highest' : 'lowest'} ${c.m} (${mine} vs ${ext})`);
    }
  }
  return out;
}

let reported = false;
/** Prints the failed claims once per build. */
export function reportCopyChecks(): void {
  if (reported) return;
  reported = true;
  const fails = copyCheckFailures();
  if (fails.length) console.warn(`[copy] ${fails.length} text claim(s) to reword:\n  ` + fails.join('\n  '));
}

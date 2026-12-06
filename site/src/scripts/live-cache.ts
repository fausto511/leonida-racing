// Short-lived browser cache for public live data (Fausto 06.12.2026, DEC-0274: save Supabase logs).
// sessionStorage = only this tab, gone when the tab closes. Every access is wrapped in try/catch:
// with storage blocked or full the page simply loads from the database as before.
// Only successful results are stored, never errors.
//
// Own actions (rate a car, change My Garage, submit / withdraw a lap, moderate a lap, rename)
// call clearLiveCache(), so the driver sees his change at once; other people's changes show
// up after at most the TTL.

const PREFIX = 'lr:c:';
export const LIVE_TTL = 5 * 60 * 1000;   // ranks, ratings, owner counts, ICONs
export const FLAG_TTL = 30 * 60 * 1000;  // site_flags
export const ME_TTL = 30 * 60 * 1000;    // own driver id, moderator flag

export function cacheGet<T>(key: string): T | undefined {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    if (!raw) return undefined;
    const e = JSON.parse(raw) as { t: number; v: T };
    if (!e || typeof e.t !== 'number' || Date.now() > e.t) { sessionStorage.removeItem(PREFIX + key); return undefined; }
    return e.v;
  } catch { return undefined; }
}

export function cacheSet<T>(key: string, value: T, ttl: number): void {
  try { sessionStorage.setItem(PREFIX + key, JSON.stringify({ t: Date.now() + ttl, v: value })); } catch { /* storage blocked or full */ }
}

/** Returns the cached value or runs load(); stores the result only if load() did not throw and keep(result) is true. */
export async function cached<T>(key: string, ttl: number, load: () => Promise<T>, keep: (v: T) => boolean = () => true): Promise<T> {
  const hit = cacheGet<T>(key);
  if (hit !== undefined) return hit;
  const v = await load();
  if (keep(v)) cacheSet(key, v, ttl);
  return v;
}

/** Drops cached live data after an own action. Keeps the own driver id / moderator flag unless all = true. */
export function clearLiveCache(all = false): void {
  try {
    const drop: string[] = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith(PREFIX) && (all || !k.startsWith(PREFIX + 'me:'))) drop.push(k);
    }
    drop.forEach((k) => sessionStorage.removeItem(k));
  } catch { /* storage blocked */ }
}

/** Calls an RPC through the cache; null (= not stored) on any error. */
export async function cachedRpc<T>(sb: { rpc: (fn: string, args?: Record<string, unknown>) => any }, key: string, fn: string, args: Record<string, unknown>, ttl = LIVE_TTL): Promise<T | null> {
  return cached<T | null>(key, ttl, async () => {
    const { data, error } = await sb.rpc(fn, args);
    if (error || data == null) return null;
    return data as T;
  }, (v) => v != null);
}

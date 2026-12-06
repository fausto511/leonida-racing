// Loads which of the given drivers have the ICON role (public view public_icons, DEC-0215).
// Never throws: on any error the page simply shows no badges.
// The view only lists the few ICON drivers, so the whole list is read once and kept for
// 5 minutes in this tab (DEC-0274) instead of one request per page section.
import { getSupabase } from './supabase-client';
import { cached, LIVE_TTL } from './live-cache';

export async function loadIconIds(ids: (string | null | undefined)[]): Promise<Set<string>> {
  const list = [...new Set(ids.filter((x): x is string => Boolean(x)))];
  const out = new Set<string>();
  if (!list.length) return out;
  try {
    const all = await cached<string[] | null>('icons', LIVE_TTL, async () => {
      const { data, error } = await getSupabase().from('public_icons').select('driver_id');
      return error ? null : ((data ?? []) as { driver_id: string }[]).map((r) => r.driver_id);
    }, (v) => v != null);
    const set = new Set(all ?? []);
    for (const id of list) if (set.has(id)) out.add(id);
  } catch { /* no badges */ }
  return out;
}

/** ICON ids as delivered by the page_*_live functions. */
export const iconsFromRows = (rows: unknown): Set<string> => new Set(Array.isArray(rows) ? (rows as string[]) : []);

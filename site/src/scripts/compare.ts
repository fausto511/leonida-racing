// Shared "compare" selection state, persisted in localStorage so marking a
// vehicle on the garage overview or on its own detail page stays in sync
// across page loads (Astro pages are separate documents, no shared JS state).
const KEY = 'gellhorn-compare-selected';

// Vehicle ids that were renamed; old ids stored in a visitor's browser are
// mapped to the new one (2026-09-30: Caracara -> Caracara 4x4).
const RENAMED: Record<string, string> = { 'vapid-caracara': 'vapid-caracara-4x4', 'vapid-contender': 'karin-contender', 'karin-sultan': 'emperor-sultan', 'grotti-furia': 'piccia-furia', 'pegassi-zorrusso': 'granforma-zorrusso', 'enus-paragon-r': 'ascot-paragon', 'vapid-chino': 'dundreary-chino-65', 'ubermacht-zion-cabrio': 'ubermacht-zion', 'dundreary-sirius': 'sirius-transgressor-67', 'ubermacht-sentinel-classic-cabrio': 'ubermacht-sentinel-classic', 'albany-buccaneer-custom': 'albany-buccaneer' };

export function getSelected(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const ids = raw ? (JSON.parse(raw) as string[]) : [];
    return [...new Set(ids.map((id) => RENAMED[id] ?? id))];
  } catch {
    return [];
  }
}

const EVT = 'lr-compare-change';

function setSelected(ids: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // storage unavailable (private browsing, disabled, quota) -- selection just won't persist
  }
  window.dispatchEvent(new CustomEvent(EVT));
}

/** Runs fn whenever the selection changes: in this tab (any script, incl. the compare bar) or in another tab. */
export function onCompareChange(fn: () => void) {
  window.addEventListener(EVT, fn);
  window.addEventListener('storage', (e) => { if (e.key === KEY) fn(); });
}

export function isSelected(id: string): boolean {
  return getSelected().includes(id);
}

// Standouts are compared only with standouts (DEC-0268, Fausto 02.12.2026): their values are
// pre-tuned, regular cars are stock. The selection remembers which kind it holds.
export type CompareKind = 'car' | 'standout';
const KIND_KEY = 'gellhorn-compare-kind';
export function getKind(): CompareKind {
  try { return localStorage.getItem(KIND_KEY) === 'standout' ? 'standout' : 'car'; } catch { return 'car'; }
}
function setKind(kind: CompareKind) {
  try { localStorage.setItem(KIND_KEY, kind); } catch { /* storage unavailable */ }
}
/** true = adding a car of this kind would mix standouts and regular cars */
export function kindClash(kind: CompareKind): boolean {
  return getSelected().length > 0 && getKind() !== kind;
}

// Toggles membership and returns the new state (true = now selected).
// A car of the other kind starts a new selection with just this car (callers say so first).
export function toggleSelected(id: string, kind: CompareKind = 'car'): boolean {
  const current = getSelected();
  const idx = current.indexOf(id);
  const next = idx !== -1 ? current.filter((x) => x !== id) : kindClash(kind) ? [id] : [...current, id];
  if (idx === -1) setKind(kind);
  setSelected(next);
  return next.includes(id);
}

/** Replace the whole selection (compare page: ?cars=, remove, clear). */
export function setSelectedList(ids: string[], kind?: CompareKind) {
  if (kind) setKind(kind);
  setSelected([...new Set(ids)]);
}

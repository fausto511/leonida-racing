// Header search suggestions (Fausto 30.11.2026, mockup variant A): one list under the field, groups in a
// fixed order, at most 3 per group, best match first. Enter without a picked row opens /search/?q=…
// (the form's normal submit). Arrow keys move, Esc closes. The index loads on first focus.
// COPY STATUS: labels are Claude placeholders -> Codex (DEC-0088).
import { GROUPS, search, loadIndex, loadLive, mark, esc, thumb, lapText, href, type Hit, type Results } from './site-search';

const PER_GROUP = 3;

export function rowHtml(h: Hit, q: string, best = false): string {
  const right = h.ms && (h.kind === 'lap' || h.kind === 'driver') ? `<span class="ss-r tnum">${lapText(h.ms)}</span>` : '';
  const sub = h.x && h.kind === 'car' ? `${esc(h.s)} · ${mark(h.x, q)}` : esc(h.s);
  const ex = h.x && h.kind !== 'car' ? `<span class="ss-x">${mark(h.x, q)}</span>` : '';
  return `<a class="ss-opt ss-k-${h.kind ?? 'page'}${best ? ' ss-best' : ''}" role="option" href="${href(h.h)}">${thumb(h)}<span class="ss-tx">${best ? '<span class="ss-eb">Best match</span>' : ''}<span class="ss-t">${mark(h.t, q)}</span><span class="ss-s">${sub}</span>${ex}</span>${right}</a>`;
}

function popHtml(r: Results): string {
  const q = r.q;
  const parts: string[] = [];
  if (r.best) parts.push(rowHtml(r.best, q, true));
  for (const g of GROUPS) {
    const list = r.groups[g.key].slice(0, PER_GROUP);
    if (!list.length) continue;
    parts.push(`<p class="ss-g">${g.label}</p>${list.map((h) => rowHtml(h, q)).join('')}`);
  }
  const all = `${href('search/')}?q=${encodeURIComponent(q)}`;
  if (!r.total) {
    return `<p class="ss-none">No results for “${esc(q)}”.${r.dym ? ` Did you mean <a href="${href('search/')}?q=${encodeURIComponent(r.dym)}">${esc(r.dym)}</a>?` : ''}</p>`;
  }
  return `${parts.join('')}<div class="ss-foot"><span class="ss-keys">↑↓ to move · Enter to open</span><a class="arrow" href="${all}">All ${r.total} results for “${esc(q)}” →</a></div>`;
}

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-site-search]')) {
  const input = form.querySelector<HTMLInputElement>('input[name="q"]')!;
  const pop = form.querySelector<HTMLElement>('.ss-pop')!;
  let seq = 0, timer = 0, active = -1;
  const opts = () => [...pop.querySelectorAll<HTMLAnchorElement>('.ss-opt')];
  const open = (on: boolean) => { pop.hidden = !on; input.setAttribute('aria-expanded', String(on)); if (!on) active = -1; };
  const setActive = (i: number) => {
    const o = opts();
    active = o.length ? (i + o.length) % o.length : -1;
    o.forEach((a, n) => a.classList.toggle('is-active', n === active));
    o[active]?.scrollIntoView({ block: 'nearest' });
  };
  const run = async () => {
    const q = input.value.trim();
    const my = ++seq;
    if (q.length < 2) { open(false); return; }
    const r = await search(q);
    if (my !== seq) return;
    pop.innerHTML = popHtml(r);
    active = -1;
    open(true);
  };
  input.addEventListener('focus', () => { loadIndex(); loadLive(); if (input.value.trim().length >= 2) run(); });
  input.addEventListener('input', () => { clearTimeout(timer); timer = window.setTimeout(run, 120); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (pop.hidden) run(); else setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Escape') { open(false); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = opts()[active].href; }
  });
  form.addEventListener('submit', (e) => { if (input.value.trim().length < 2) e.preventDefault(); });
  document.addEventListener('click', (e) => { if (!form.contains(e.target as Node)) open(false); });
  // "/" focuses the search (like most search-heavy sites), unless you are typing somewhere
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !t.isContentEditable && form.offsetParent) { e.preventDefault(); input.focus(); }
  });
}

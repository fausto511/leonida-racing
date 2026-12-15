// Stock | Tuned | Off-road switch in the stats section of vehicle and standout pages (Fausto 15.12.2026).
// The page renders every set's cells; those of other sets carry `hidden` and a data-m with their set key.
document.querySelectorAll<HTMLElement>('.vst-sw').forEach((sw) => {
  const section = sw.closest('section');
  if (!section) return;
  sw.querySelectorAll<HTMLButtonElement>('button[data-set]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.set;
      sw.querySelectorAll('button[data-set]').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      section.querySelectorAll<HTMLElement>('[data-m]').forEach((el) => { el.hidden = el.dataset.m !== key; });
    });
  });
});

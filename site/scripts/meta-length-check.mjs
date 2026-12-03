// Astro integration (Fausto 03.12.2026): after the build, check every page's <title> (≤ 60) and
// meta description (≤ 160) — the RS-0111 rule from seo-meta.ts — and list every page over the limit
// in the build log. Warns only, never fails the build: the 3-hourly data build must keep the site
// up to date even if a new car name makes one title too long.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TITLE_MAX = 60;
const DESC_MAX = 160;
const SKIP_DIRS = new Set(['og', '_astro', 'images', 'moderator', 'account']);
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', middot: '·' };
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
  .trim();

async function pages(dir, root) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (!(dir === root && SKIP_DIRS.has(e.name))) out.push(...(await pages(p, root))); }
    else if (e.name === 'index.html') out.push(p);
  }
  return out;
}

export function metaLengthCheck() {
  return {
    name: 'meta-length-check',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const over = [];
        for (const file of await pages(root, root)) {
          const html = await readFile(file, 'utf8');
          if (/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(html)) continue; // not shown in search
          const rel = '/' + path.relative(root, path.dirname(file)).split(path.sep).join('/');
          const title = decode(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? '');
          const desc = decode(html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] ?? '');
          if (title.length > TITLE_MAX) over.push(`${rel} title ${title.length}: ${title}`);
          if (desc.length > DESC_MAX) over.push(`${rel} description ${desc.length}`);
        }
        if (over.length) logger.warn(`${over.length} search snippet(s) over ${TITLE_MAX}/${DESC_MAX} characters:\n  ${over.join('\n  ')}`);
        else logger.info(`all titles ≤ ${TITLE_MAX} and descriptions ≤ ${DESC_MAX} characters`);
      },
    },
  };
}

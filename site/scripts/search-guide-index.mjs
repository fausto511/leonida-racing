// Astro integration (site search, 01.12.2026): after the build, read the rendered guide pages
// (dist/guide/**/index.html) and write dist/search-guide.json — one entry per section (title, text,
// link with #id) and one per FAQ question. Taken from the finished HTML, so every guide page and every
// text change is searchable without keeping a second copy of the guide text.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKIP = new Set(['sources', 'coverage']); // source lists and "Explore the site" are not content
const MAX_TEXT = 6000;

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', middot: '·', times: '×' };
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m);
/** remove whole elements whose class matches (status pills, source lists): they are not guide text */
function stripByClass(html, re) {
  const open = new RegExp(`<([a-z][a-z0-9]*)\\b[^>]*class="[^"]*\\b(?:${re})\\b[^"]*"[^>]*>`, 'i');
  for (let guard = 0; guard < 500; guard++) {
    const m = open.exec(html);
    if (!m) break;
    const tag = m[1].toLowerCase();
    const tok = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
    tok.lastIndex = m.index + m[0].length;
    let depth = 1, end = html.length, t;
    while (depth && (t = tok.exec(html))) { depth += t[1] ? -1 : 1; if (!depth) end = t.index + t[0].length; }
    html = html.slice(0, m.index) + ' ' + html.slice(end);
  }
  return html;
}
const text = (html) => decode(stripByClass(html, 'gd-pill|gd-src|gp-src|sr-only')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').replace(/\s+([,.;:!?)’])/g, '$1').replace(/([(‘“])\s+/g, '$1').trim();

async function pages(dir) {
  const out = [];
  let entries = [];
  try { entries = await readdir(dir, { withFileTypes: true }); } catch { return out; }
  for (const e of entries) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await pages(p)));
    else if (e.name === 'index.html') out.push(p);
  }
  return out;
}

export function searchGuideIndex() {
  return {
    name: 'search-guide-index',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const files = await pages(path.join(root, 'guide'));
        const items = [];
        for (const file of files) {
          const html = await readFile(file, 'utf8');
          const rel = path.relative(root, path.dirname(file)).split(path.sep).join('/');
          const href = rel ? `${rel}/` : '';
          const pageTitle = text(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? '') || 'Guide';
          const main = html.slice(html.search(/<main\b/i) >= 0 ? html.search(/<main\b/i) : 0);
          // every <section id="…"> up to the next one (sections are not nested on the guide pages)
          const starts = [...main.matchAll(/<section\b[^>]*\bid="([^"]+)"[^>]*>/gi)];
          starts.forEach((m, i) => {
            const id = m[1];
            if (SKIP.has(id)) return;
            const chunk = main.slice(m.index, i + 1 < starts.length ? starts[i + 1].index : main.search(/<\/main>/i) > 0 ? main.search(/<\/main>/i) : undefined);
            const title = text(chunk.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? '');
            if (!title) return;
            if (id === 'faq') {
              for (const f of chunk.matchAll(/<details\b[\s\S]*?<summary\b[\s\S]*?<h3\b[^>]*>([\s\S]*?)<\/h3>[\s\S]*?<\/summary>([\s\S]*?)<\/details>/gi)) {
                items.push({ t: text(f[1]), p: pageTitle, h: `${href}#faq`, x: text(f[2]).slice(0, MAX_TEXT), faq: 1 });
              }
              return;
            }
            const body = chunk.replace(/<h2\b[\s\S]*?<\/h2>/i, ' ');
            items.push({ t: title, p: pageTitle, h: `${href}#${id}`, x: text(body).slice(0, MAX_TEXT) });
          });
        }
        await writeFile(path.join(root, 'search-guide.json'), JSON.stringify({ items }));
        logger.info(`search-guide.json: ${items.length} guide entries from ${files.length} pages`);
      },
    },
  };
}

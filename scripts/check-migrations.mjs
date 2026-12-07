// Migration check (RS-0075, Fausto 07.12.2026): live migration history vs. files in supabase/migrations.
// Rule (supabase/MIGRATIONS.md): every live row has exactly one file <version>_<name>.sql, every other file
// is listed under "Sonderfälle" in MIGRATIONS.md. Only reads (Supabase Management API, database:read).
// Exit code 1 on any difference -> the GitHub workflow turns red and GitHub sends an e-mail. Nothing is changed.
// Local test without network: MIGRATIONS_JSON=path/to/list.json node scripts/check-migrations.mjs
import { readdirSync, readFileSync, appendFileSync } from 'node:fs';

const REF = process.env.PROJECT_REF || 'pprzkexqltudeuqjnsqa';
const dir = 'supabase/migrations';
let live;
if (process.env.MIGRATIONS_JSON) live = JSON.parse(readFileSync(process.env.MIGRATIONS_JSON, 'utf8'));
else {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) { console.error('Token missing: add the GitHub secret SUPABASE_MIGRATIONS_TOKEN (Supabase access token with database_migrations_read).'); process.exit(2); }
  const res = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/migrations`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) { console.error(`Supabase API ${res.status}: ${(await res.text()).slice(0, 300)}`); process.exit(2); }
  live = await res.json();
}
const liveNames = new Set(live.map((m) => `${m.version}_${m.name}`));
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).map((f) => f.slice(0, -4));
const fileSet = new Set(files);
const doc = readFileSync('supabase/MIGRATIONS.md', 'utf8');
const special = doc.slice(doc.indexOf('## Sonderfälle'), doc.indexOf('\n## ', doc.indexOf('## Sonderfälle') + 5));

const problems = [];
for (const n of [...liveNames].sort()) if (!fileSet.has(n)) {
  const v = n.slice(0, 14), same = files.filter((f) => f.slice(15) === n.slice(15));
  problems.push(`Live migration without a file: ${n}.sql${same.length ? ` (a file with the same name but another timestamp exists: ${same.join(', ')})` : ''}`);
}
for (const f of files.sort()) if (!liveNames.has(f) && !special.includes(`${f}.sql`)) problems.push(`File without a live row and not under Sonderfälle: ${f}.sql`);
const versions = files.map((f) => f.slice(0, 14));
for (const v of [...new Set(versions.filter((v, i) => versions.indexOf(v) !== i))]) problems.push(`Two files with timestamp ${v}`);

const summary = problems.length
  ? `## Migration check: ${problems.length} difference(s)\n\nLive rows: ${liveNames.size}, files: ${files.length}\n\n${problems.map((p) => `- ${p}`).join('\n')}\n\nFix as described in supabase/MIGRATIONS.md (RS-0075). The database itself is not touched by this check.\n`
  : `## Migration check: OK\n\nLive rows: ${liveNames.size}, files: ${files.length}. Every live row has its file, every other file is a listed special case.\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
process.exit(problems.length ? 1 : 0);

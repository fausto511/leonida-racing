// /help check (Fausto 23.12.2026): every slash command the bot registers must appear in /help.
// Reads supabase/functions/discord-interactions/index.ts, takes the top-level command names from COMMANDS and
// GUILD_COMMANDS and the /leonida feed subcommands, and looks for "/name" inside cmdHelp(). Nothing is changed.
// Exit code 1 if a command is missing -> the deploy workflow stops before anything is uploaded.
// Local: node scripts/check-bot-help.mjs [path/to/index.ts]
import { readFileSync } from 'node:fs';

const file = process.argv[2] || 'supabase/functions/discord-interactions/index.ts';
const src = readFileSync(file, 'utf8');

function block(start, endRe) {
  const i = src.indexOf(start);
  if (i < 0) throw new Error(`not found: ${start}`);
  const rest = src.slice(i);
  const m = rest.match(endRe);
  if (!m) throw new Error(`end not found after: ${start}`);
  return rest.slice(0, m.index);
}
// top-level entries are indented by exactly two spaces: '  { name: "car", ...'
const topNames = (b) => [...b.matchAll(/^  \{ name: "([a-z0-9-]+)"/gm)].map((m) => m[1]);

let commands, guild, feedSubs, help;
try {
  commands = topNames(block('const COMMANDS = [', /\n\];/));
  guild = topNames(block('const GUILD_COMMANDS = [', /\n\];/));
  const leonida = block('{ name: "leonida"', /\n\];/);
  feedSubs = [...leonida.matchAll(/\{ type: 1, name: "([a-z0-9-]+)"/g)].map((m) => m[1]);
  help = block('function cmdHelp(', /\n\}\n/);
} catch (e) {
  console.error(`check-bot-help: could not read the command list (${e.message}). Was the file restructured?`);
  process.exit(2);
}
if (commands.length < 5) { console.error(`check-bot-help: only ${commands.length} commands found, parser probably broken.`); process.exit(2); }

const missing = [];
for (const n of [...commands, ...guild]) {
  if (n === 'leonida' || n === 'help') continue; // leonida: checked per subcommand below; help is the list itself
  if (!new RegExp(`/${n}(?![a-z-])`).test(help)) missing.push(`/${n}`);
}
for (const s of feedSubs) if (!new RegExp(`\\b${s}\\b`).test(help)) missing.push(`/leonida feed ${s}`);

console.log(`Commands: ${commands.join(', ')}`);
console.log(`Official server only: ${guild.join(', ')}`);
console.log(`/leonida feed: ${feedSubs.join(', ')}`);
if (missing.length) {
  console.error(`\nMissing in /help: ${missing.join(', ')}`);
  console.error('Add them to cmdHelp() in discord-interactions/index.ts (and check the features page, WORKFLOW.md).');
  process.exit(1);
}
console.log('\n/help lists every command.');

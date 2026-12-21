// racing-license -- Racing License card for members of the official Discord server (RS-0159, Fausto 21.12.2026).
//
// Two jobs:
//   {"poll": true}   cron job "racing-license" (every 2 min). Reads the member list of the official server
//                    (needs the privileged "Server Members Intent" in the Developer Portal), gives every member
//                    a licence number once (table discord_licenses) and posts a welcome card for each new member
//                    in the channel stored in discord_bot_state 'license_channel'. No channel set -> numbers only.
//                    Name on the card: website name for registered drivers, else the Discord name.
//                    First run (empty table): numbers 1..N for everyone already there, by Discord join order,
//                    and no welcome posts for them.
//   {"render": {...}} called by discord-interactions for /license: renders the caller's card and puts it into
//                    the deferred reply (interaction token, no bot token needed).
// Auth: x-job-token (private.job_tokens 'racing-license') or the service-role key as bearer (discord-interactions).
//
// Card: SVG built in card.ts, rendered to PNG with resvg-wasm. Fonts and logo come from the website
// (site/public/fonts/license/, images/brand/), the avatar from the Discord CDN. Nothing is stored: every card
// is rendered on demand (Fausto: no stored images, free plan). Numbers: assigned once, never reused, kept when a
// member leaves (left_at) so a re-join keeps the old number.
// COPY STATUS: message texts are Claude placeholders, Codex review pending (DEC-0088).
import { createClient } from "jsr:@supabase/supabase-js@2";
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";
import QRCode from "npm:qrcode@1.5.4";
import { licenseSvg, type CardData, type Tier } from "./card.ts";

const SITE = "https://leonidaracing.com";
const APP_ID = "1552506662533861376";
const TOKEN = Deno.env.get("DISCORD_BOT_TOKEN") ?? "";
const GUILD = Deno.env.get("DISCORD_GUILD_ID") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const db = createClient(Deno.env.get("SUPABASE_URL")!, SERVICE_KEY, { auth: { persistSession: false } });
const WELCOME_MAX_AGE_MS = 24 * 3600e3; // only welcome members who joined in the last 24 h (no flood after an outage)
const WELCOME_PER_RUN = 5;

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string | Date) => { const d = new Date(iso); return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const licNo = (n: number) => `LR-${String(n).padStart(5, "0")}`;
const lapTime = (ms: number) => { const m = Math.floor(ms / 60000), s = ((ms % 60000) / 1000).toFixed(3).padStart(6, "0"); return `${m}:${s}`; };

async function discord(method: string, path: string, body?: unknown) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const r = await fetch(`https://discord.com/api/v10${path}`, {
      method, headers: { Authorization: `Bot ${TOKEN}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const text = await r.text();
    let data: any = null; try { data = text ? JSON.parse(text) : null; } catch { /* not json */ }
    if (r.status === 429) { await sleep(Math.min(10, Number(data?.retry_after ?? 1)) * 1000 + 100); continue; }
    return { ok: r.ok, status: r.status, data, text };
  }
  return { ok: false, status: 429, data: null, text: "rate limited" };
}

// ---------- assets (loaded once per instance) ----------
let assets: Promise<{ fonts: Uint8Array[]; logo: string }> | null = null;
const toB64 = (u8: Uint8Array) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
async function bin(url: string) { const r = await fetch(url); if (!r.ok) throw new Error(`${url} -> ${r.status}`); return new Uint8Array(await r.arrayBuffer()); }
function loadAssets() {
  if (!assets) assets = (async () => {
    await initWasm(fetch("https://cdn.jsdelivr.net/npm/@resvg/resvg-wasm@2.6.2/index_bg.wasm"));
    const files = ["license-display-600", "license-display-800", "license-text-600", "license-text-700"];
    const [logo, ...fonts] = await Promise.all([bin(`${SITE}/images/brand/lr-logo-color.png`), ...files.map((f) => bin(`${SITE}/fonts/license/${f}.ttf`))]);
    return { fonts, logo: `data:image/png;base64,${toB64(logo)}` };
  })().catch((e) => { assets = null; throw e; });
  return assets;
}

function avatarUrl(user: any, member?: any) {
  if (member?.avatar) return `https://cdn.discordapp.com/guilds/${GUILD}/users/${user.id}/avatars/${member.avatar}.png?size=256`;
  if (user.avatar) return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=256`;
  return `https://cdn.discordapp.com/embed/avatars/${Number((BigInt(user.id) >> 22n) % 6n)}.png`;
}
async function avatarData(user: any, member?: any) {
  try { return `data:image/png;base64,${toB64(await bin(avatarUrl(user, member)))}`; }
  catch { return `data:image/png;base64,${toB64(await bin(`https://cdn.discordapp.com/embed/avatars/0.png`))}`; }
}
// The fonts cover Latin only: drop other characters (emoji, other scripts); fall back to the username.
const latinName = (n: unknown) => { const s = String(n ?? "").normalize("NFC").replace(/[^\u0020-\u007E\u00A0-\u024F]/g, "").replace(/\s+/g, " ").trim(); return s.length >= 2 ? s.slice(0, 32) : ""; };
function cardName(user: any, member?: any) {
  for (const n of [member?.nick, user.global_name, user.username]) { const s = latinName(n); if (s) return s; }
  return String(user.username ?? "driver");
}
function qrMatrix(url: string) {
  const q = QRCode.create(url, { errorCorrectionLevel: "L" }); const n = q.modules.size;
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => !!q.modules.get(i, j)));
}

// ---------- card ----------
async function renderCard(user: any, member: any, lic: { license_no: number; issued_at: string }): Promise<{ png: Uint8Array; registered: boolean }> {
  const [{ fonts, logo }, avatar, statsRes] = await Promise.all([
    loadAssets(), avatarData(user, member), db.rpc("racing_license_data", { p_discord_user_id: user.id }),
  ]);
  if (statsRes.error) throw new Error(statsRes.error.message);
  const s: any = statsRes.data ?? { registered: false };
  const variant = (v: string | null, model: string) => !v ? null : v.endsWith(` ${model}`) ? v.slice(0, -(model.length + 1)) : v;
  const best = s.best ? { time: lapTime(s.best.lap_time_ms), car: `${s.best.make} ${s.best.model}${variant(s.best.variant_name, s.best.model) ? ` (${variant(s.best.variant_name, s.best.model)})` : ""}` } : null;
  const badgeOn = s.registered && s.badges_on && s.badge;
  const data: CardData = {
    // registered drivers: the website name (Fausto 21.12.2026); everyone else: the Discord name
    num: licNo(lic.license_no), name: s.registered && s.display_name ? latinName(s.display_name) || cardName(user, member) : cardName(user, member), avatar, logo,
    registered: !!s.registered, registeredSince: s.registered_at ? day(s.registered_at) : undefined,
    issued: day(lic.issued_at).toUpperCase(), asOf: day(new Date()).toUpperCase(),
    badge: badgeOn ? { n: s.badge.n, tier: s.badge.tier as Tier } : null,
    icon: !!s.icon, crew: s.crew?.tag ? { tag: s.crew.tag, color: s.crew.color ?? "" } : null,
    best, ahead: badgeOn && s.badge.ahead_pct != null ? s.badge.ahead_pct : null,
    carRecords: Number(s.car_records ?? 0), verifiedLaps: Number(s.verified_laps ?? 0), carsDriven: Number(s.badge?.n ?? 0),
    bestSeason: s.best_season ? { rank: s.best_season.rank, season: s.best_season.season_no } : null,
    trophies: Number(s.trophies ?? 0), trophiesTotal: Number(s.trophies_total ?? 0), garage: Number(s.garage ?? 0),
    qr: qrMatrix(SITE),
    // stamps (RS-0161): only for registered drivers
    record: s.stamps?.record ? { current: !!s.stamps.record.current } : null,
    season: s.stamps?.season ? { label: `S${s.stamps.season.no} · ${String(s.stamps.season.class ?? "").toUpperCase()}`, times: Number(s.stamps.season.times) } : null,
    dotm: s.stamps?.dotm ? { month: `${MONTHS[new Date(s.stamps.dotm.month).getUTCMonth()].toUpperCase()} ${new Date(s.stamps.dotm.month).getUTCFullYear()}`, times: Number(s.stamps.dotm.times) } : null,
    launchWeek: !!s.stamps?.launch_week,
  };
  const svg = licenseSvg(data);
  const png = new Resvg(svg, { font: { fontBuffers: fonts, defaultFontFamily: "LR Text", loadSystemFonts: false } }).render().asPng();
  return { png, registered: data.registered };
}

function messageBody(payload: Record<string, unknown>, png: Uint8Array, filename: string) {
  const fd = new FormData();
  fd.append("payload_json", JSON.stringify({ ...payload, attachments: [{ id: 0, filename }] }));
  fd.append("files[0]", new Blob([png], { type: "image/png" }), filename);
  return fd;
}
const registerRow = (registered: boolean) => registered ? [] :
  [{ type: 1, components: [{ type: 2, style: 5, label: "Register on Leonida Racing", url: `${SITE}/account/` }] }];

// ---------- numbers ----------
async function licenceFor(userId: string, joinedAt: string | null) {
  const { data } = await db.from("discord_licenses").select("license_no,issued_at").eq("discord_user_id", userId).maybeSingle();
  if (data) return { ...(data as { license_no: number; issued_at: string }), created: false };
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data: top } = await db.from("discord_licenses").select("license_no").order("license_no", { ascending: false }).limit(1).maybeSingle();
    const row = { discord_user_id: userId, license_no: (top?.license_no ?? 0) + 1, issued_at: joinedAt ?? new Date().toISOString() };
    const { error } = await db.from("discord_licenses").insert(row);
    if (!error) return { license_no: row.license_no, issued_at: row.issued_at, created: true };
    const { data: again } = await db.from("discord_licenses").select("license_no,issued_at").eq("discord_user_id", userId).maybeSingle();
    if (again) return { ...(again as { license_no: number; issued_at: string }), created: false };
  }
  throw new Error("could not assign a licence number");
}

async function listMembers() {
  const out: any[] = [];
  let after = "0";
  for (let page = 0; page < 20; page++) {
    const r = await discord("GET", `/guilds/${GUILD}/members?limit=1000&after=${after}`);
    if (!r.ok) throw new Error(`member list ${r.status}: ${r.text.slice(0, 200)}`);
    const list = r.data as any[];
    out.push(...list);
    if (list.length < 1000) break;
    after = list[list.length - 1].user.id;
  }
  return out.filter((m) => !m.user?.bot);
}

async function poll() {
  const members = await listMembers();
  const { data: rows, error } = await db.from("discord_licenses").select("discord_user_id,license_no,welcomed_at,left_at");
  if (error) throw new Error(error.message);
  const known = new Map((rows ?? []).map((r: any) => [r.discord_user_id, r]));
  const byJoin = [...members].sort((a, b) => String(a.joined_at).localeCompare(String(b.joined_at)) || a.user.id.localeCompare(b.user.id));

  // first run: number everyone already on the server, no welcome posts
  if (!known.size) {
    const all = byJoin.map((m, i) => ({ discord_user_id: m.user.id, license_no: i + 1, issued_at: m.joined_at, welcomed_at: null }));
    for (let i = 0; i < all.length; i += 500) { const { error: e } = await db.from("discord_licenses").insert(all.slice(i, i + 500)); if (e) throw new Error(e.message); }
    return { backfilled: all.length };
  }

  const present = new Set(members.map((m) => m.user.id));
  const gone = (rows ?? []).filter((r: any) => !r.left_at && !present.has(r.discord_user_id)).map((r: any) => r.discord_user_id);
  const back = (rows ?? []).filter((r: any) => r.left_at && present.has(r.discord_user_id)).map((r: any) => r.discord_user_id);
  if (gone.length) await db.from("discord_licenses").update({ left_at: new Date().toISOString() }).in("discord_user_id", gone);
  if (back.length) await db.from("discord_licenses").update({ left_at: null }).in("discord_user_id", back);

  const fresh = byJoin.filter((m) => !known.has(m.user.id));
  const { data: ch } = await db.from("discord_bot_state").select("value").eq("key", "license_channel").maybeSingle();
  const channel = /^\d{15,25}$/.test(String(ch?.value ?? "")) ? String(ch!.value) : null;
  let numbered = 0, welcomed = 0;
  for (const m of fresh) {
    const lic = await licenceFor(m.user.id, m.joined_at); numbered++;
    if (!lic.created || !channel || welcomed >= WELCOME_PER_RUN || Date.now() - new Date(m.joined_at).getTime() > WELCOME_MAX_AGE_MS) continue;
    try {
      const { png, registered } = await renderCard(m.user, m, lic);
      const payload = {
        content: `Welcome to Leonida Racing, <@${m.user.id}>! Here's your Racing License ${licNo(lic.license_no)}. It fills up as you drive. Type /license any time for an updated one.`,
        allowed_mentions: { users: [m.user.id] }, components: registerRow(registered),
      };
      const r = await fetch(`https://discord.com/api/v10/channels/${channel}/messages`, {
        method: "POST", headers: { Authorization: `Bot ${TOKEN}` }, body: messageBody(payload, png, `racing-license-${licNo(lic.license_no)}.png`),
      });
      if (!r.ok) { console.log("welcome post failed", r.status, (await r.text()).slice(0, 200)); continue; }
      await db.from("discord_licenses").update({ welcomed_at: new Date().toISOString() }).eq("discord_user_id", m.user.id);
      welcomed++;
    } catch (e) { console.error("welcome card", m.user.id, e); }
  }
  return { members: members.length, numbered, welcomed, left: gone.length, returned: back.length, channel: !!channel };
}

// /license: the interaction was deferred by discord-interactions; fill the reply here.
async function renderForInteraction(p: { token: string; user: any; member?: any }) {
  const hook = `https://discord.com/api/v10/webhooks/${APP_ID}/${p.token}/messages/@original`;
  try {
    const lic = await licenceFor(p.user.id, p.member?.joined_at ?? null);
    const { png, registered } = await renderCard(p.user, p.member, lic);
    const payload = { content: `Racing License ${licNo(lic.license_no)} · <@${p.user.id}>`, allowed_mentions: { parse: [] }, components: registerRow(registered) };
    const r = await fetch(hook, { method: "PATCH", body: messageBody(payload, png, `racing-license-${licNo(lic.license_no)}.png`) });
    if (!r.ok) console.log("license reply failed", r.status, (await r.text()).slice(0, 200));
    return { ok: r.ok };
  } catch (e) {
    console.error("license render", e);
    await fetch(hook, { method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: "Your licence couldn't be printed right now. Please try again in a moment.", allowed_mentions: { parse: [] } }) });
    return { ok: false };
  }
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const bearer = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  let allowed = bearer !== "" && bearer === SERVICE_KEY;
  if (!allowed) {
    const { data } = await db.rpc("check_job_token", { p_name: "racing-license", p_token: req.headers.get("x-job-token") ?? "" });
    allowed = data === true;
  }
  if (!allowed) return json({ error: "forbidden" }, 403);
  if (!TOKEN || !GUILD) return json({ error: "DISCORD_BOT_TOKEN / DISCORD_GUILD_ID missing" }, 500);
  const body = await req.json().catch(() => ({}));
  try {
    if (body?.poll === true) return json(await poll());
    if (body?.render?.token && body?.render?.user?.id) return json(await renderForInteraction(body.render));
    return json({ error: "nothing to do" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: String((e as Error)?.message ?? e).slice(0, 300) }, 500);
  }
});

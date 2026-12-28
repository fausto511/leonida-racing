// discord-interactions -- HTTP endpoint for the Leonida Racing Discord bot
// (RS-0067, DEC-0098, spec: Claude outputs/SPEC-Discord-Bot-Phase-1-2026-10-04.md).
//
// Discord calls this URL for every slash command, autocomplete and button.
// No JWT (Discord can't send one): every request is authenticated by the
// Ed25519 signature Discord puts on it, checked against the app's PUBLIC key
// (not a secret). Data is read server-side with the service role, but only
// what the website shows publicly (published events, Garage vehicles). Website + DB stay the single source of truth.
//
// Package 1: /events, /event, /car, /create-event.
// Package 2: /leonida feed events|vehicles|videos|list|edit|remove (table discord_feeds; "events" was "add" until 28.10.2026).
// /help (28.10.2026): for everyone; admins (Manage Server) also get the feed commands.
// /leonida feed gellhorn (DEC-0206, RS-0099, 01.11.2026): new video-verified lap records on Gellhorn
// International Raceway, all of them or only those of one crew's members (crew option: leaders/commissioners).
// The posts themselves come from discord-dispatch.
// Rate this car (RS-0100, 02.11.2026): the /car card (and single "New in Cars" posts from discord-dispatch) carry a
// select "rate:<c|n>:<vehicle_id>". Same table and rules as the website (rpc discord_rate_vehicle, ratings open at
// launch). On save the card is rebuilt (average from 3 ratings, select back to its placeholder), the voter gets a
// private confirmation; nobody else sees who rated what.
// /leaderboard (RS-0101, Fausto 02.11.2026): Gellhorn top 10, overall / one class / one car, optionally video-verified
// only, plus the caller's own place if they are further down. Same board as the website (PS5, best lap per driver
// overall and per class, views public_leaderboard / public_leaderboard_verified); public reply.
// Package 4: I'm in / Withdraw buttons on the cards (rpc discord_rsvp).
// /edit-event (DEC-0100, RS-0097, Fausto 02.11.2026): private panel for an own upcoming event with
// Edit details (form "evedit:<event_id>": title, start, end, description, max. participants),
// Close / Open sign-ups and Cancel event (buttons "evbtn:...", rpc discord_event_action). Saved through
// rpc discord_edit_event as that driver, so the website rules apply (host stages DEC-0209: title /
// description wait for review at stage 1/2, time only while >= 24 h away). Times in the form are UTC;
// the reply shows them in the user's own time zone. Named like /create-event (not "/event edit", because
// /event already takes an event option and can't also have subcommands).
// /ping (DEC-0129, 15.10.2026): official server only (registered as a guild command).
// /license (RS-0159, 21.12.2026): official server only; card rendered by the edge function racing-license.
// Verified Event Host pings Event / Playlist / LFG Pings in #events or #playlists;
// allowed_mentions limits the ping to exactly that role (never @everyone/@here).
// Role picker (15.10.2026, replaces Discord onboarding): select menus in #roles,
// custom_id "roles:<group>"; the choice replaces the member's roles of that group.
// /compare + /crew (15.10.2026, Fausto 07.10. "zuerst Compare und Crew posten"): only data the
// website shows publicly (Garage vehicles with release_id, published crews, public leaderboard).
// Prices / reference laps / verdict live in the site build, not the DB -> the bot links to
// /cars/compare/?cars=a,b (DEC-0128) instead of guessing them.
// LFG v1 (DEC-0111, Fausto 15.10.: #lfg under COMMUNITY, auto ping, end -> voice-chat):
// panel button "lfg:new" -> ephemeral selects (activity, players) -> rpc discord_lfg_create
// (max 3 per server, 1 per host), own voice channel + card with Join / Leave / Close.
// Ending (3 h, closed, or empty) is done by discord-dispatch (handleLfg). Rows are deleted then.
// Texts: Codex "Bot-Stimme" 15.10. (Codex Zuarbeit/Discord-Texte-Bot-Stimme-2026-10-15.md).
// Package 3: cards are posted by the separate function discord-dispatch; test
// events (hub_events.is_test) are never shown by these commands.
// Option "add_to_server_events" = DB column native_events (Discord scheduled events).
// The global command list is (re)registered with the bot token on Discord's
// verification PING and on the first request after a deploy whenever
// COMMANDS_VERSION differs from the one stored in discord_bot_state.
//
// COPY STATUS: all user-facing texts are Claude placeholders, Codex review pending.
import { createClient } from "jsr:@supabase/supabase-js@2";

const PUBLIC_KEY = "5aef5b94df1e1470f44ce3f5eac2e53618c6582759ebe295d9745eeceeb0cfe6";
const APP_ID = "1552506662533861376";
const SITE = "https://leonidaracing.com";
const BOT_GUIDE = `${SITE}/discord/bot/`; // bot info page (DEC-0134)
// Guild install with bot user + slash commands. Permissions: View Channels, Send Messages, Embed Links, Manage Events + Create Events (server events), Connect (needed to update server events an admin moved to a voice channel).
const INVITE = `https://discord.com/oauth2/authorize?client_id=${APP_ID}&scope=bot+applications.commands&permissions=17600777047040&integration_type=0`;
// Leonida Racing palette (DEC-0173): orange = our embeds
const ORANGE = 0xff955a;
const DISCORD_BOT_TOKEN = Deno.env.get("DISCORD_BOT_TOKEN") ?? "";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// Hidden on the website (fetch-vehicles HIDDEN, Fausto 09.12.2026): never offered by the bot either.
const HIDDEN_VEHICLES = "(mammoth-patriot-mil-spec)";

const EVENT_TYPES: Record<string, string> = { race: "Race", "time-attack": "Time Attack", league: "League", "car-meet": "Car Meet", cruise: "Cruise", other: "Other" };
const PLATFORMS: Record<string, string> = { ps5: "PS5", xbox: "Xbox Series X|S" };
const REMINDERS: Record<string, string> = { off: "Off", "24h": "24 hours before", "1h": "1 hour before", both: "24 hours and 1 hour before" };
const REMINDER_CHOICES = Object.entries(REMINDERS).map(([value, name]) => ({ name, value }));
const MAX_FEEDS_PER_SERVER = 10;
// ---------- /ping (official server only) ----------
const OFFICIAL_GUILD = Deno.env.get("DISCORD_GUILD_ID") ?? "";
const PING_TARGETS: Record<string, { role: string; label: string }> = {
  event: { role: "893112573237526588", label: "Event Pings" },
  playlist: { role: "893112193678209054", label: "Playlist Pings" },
  lfg: { role: "1560309891086811157", label: "LFG Pings" },
};
const PING_CHANNELS = ["878750571128053841", "896757714766675968"]; // #events, #playlists
const PING_COOLDOWN_MS = 15 * 60e3;
// ---------- role picker (official server only) ----------
// Group -> allowed role ids. Only these roles can ever be given/removed by the picker.
const ROLE_GROUPS: Record<string, string[]> = {
  region: ["878780420668416021", "878780421133963285", "878780421553401916", "1560309881662083153", "1560309885277569115", "1560309883708903525", "878780422404845578"],
  platform: ["1560309886997500076", "1560309888335482941", "1560309889606361282"],
  language: ["878755376567291966", "878766594757640212", "878766380529377380", "878766639217266798", "1557687190983802880", "1557686877967093832"],
  scene: ["1557446185634111629", "878767261274472508", "878768435574743080", "878774874661851177", "882407210431422495", "879339204700680213"],
  pings: ["893112573237526588", "893112193678209054", "1560309891086811157"],
};
const GUILD_COMMANDS = [
  { name: "ping", description: "Give the right crowd a heads-up about your event, playlist or LFG post.", dm_permission: false,
    options: [
      { type: 3, name: "audience", description: "Who should get the ping?", required: true, choices: Object.entries(PING_TARGETS).map(([value, t]) => ({ name: t.label, value })) },
      { type: 3, name: "message", description: "What do you want them to know?", required: true, max_length: 500 },
    ] },
  // Racing License (RS-0159): the number is the member number on this server, so official server only.
  { name: "license", description: "Show your Racing License", dm_permission: false },
  // Staff only (Manage Server; Discord hides it from everyone else, server admins can add roles under Integrations).
  { name: "license-for", description: "Show the Racing License of another member (staff)", dm_permission: false, default_member_permissions: "32",
    options: [{ type: 6, name: "driver", description: "Whose license?", required: true }] },
];

// Classes for /leaderboard (same as vehicles.classes / the website's class chips).
const LB_CLASSES = ["Super", "Sports", "Muscle", "Coupes", "Sedans", "SUVs", "Off-Road", "Pickups", "Vans"]; // in-game vehicle types (DEC-0253)
// /events, /event, /car, /create-event are open to everyone (Fausto 2026-10-07):
// read-only or link-only; publishing events still needs the host role on the website.
const COMMANDS = [
  { name: "events", description: "Upcoming GTA VI events from the Leonida Racing calendar", dm_permission: false,
    options: [
      { type: 3, name: "type", description: "Event type", required: false, choices: Object.entries(EVENT_TYPES).map(([value, name]) => ({ name, value })) },
      { type: 3, name: "platform", description: "Platform", required: false, choices: Object.entries(PLATFORMS).map(([value, name]) => ({ name, value })) },
    ] },
  { name: "event", description: "Show one event", dm_permission: false,
    options: [{ type: 3, name: "event", description: "Start typing the event name", required: true, autocomplete: true }] },
  { name: "car", description: "Vehicle card from Leonida Racing", dm_permission: false,
    options: [{ type: 3, name: "vehicle", description: "Start typing a make or model", required: true, autocomplete: true }] },
  { name: "create-event", description: "Create an event on Leonida Racing", dm_permission: false },
  { name: "edit-event", description: "Edit one of your upcoming events on Leonida Racing", dm_permission: false,
    options: [{ type: 3, name: "event", description: "Start typing the name of your event", required: true, autocomplete: true }] },
  { name: "help", description: "What the Leonida Racing bot can do", dm_permission: false },
  { name: "compare", description: "Put 2 to 4 cars side by side", dm_permission: false,
    options: [1, 2, 3, 4].map((n) => ({ type: 3, name: `car${n}`, description: n <= 2 ? "Start typing a make or model" : "Optional: another car", required: n <= 2, autocomplete: true })) },
  { name: "crew", description: "Crew card from Leonida Racing", dm_permission: false,
    options: [{ type: 3, name: "crew", description: "Start typing a crew name or tag", required: true, autocomplete: true }] },
  { name: "leaderboard", description: "Top 10 lap times at Gellhorn International Raceway", dm_permission: false,
    options: [
      { type: 3, name: "class", description: "Only this class", required: false, choices: LB_CLASSES.map((c) => ({ name: c, value: c })) },
      { type: 3, name: "car", description: "Only this car (start typing a make or model)", required: false, autocomplete: true },
      { type: 3, name: "manufacturer", description: "Only cars from this manufacturer", required: false, autocomplete: true },
      { type: 5, name: "verified", description: "Only laps with a checked video", required: false },
    ] },
  // Setup command: always "Manage Server" only (also checked at runtime).
  { name: "leonida", description: "Set up Leonida Racing on this server", default_member_permissions: "32", dm_permission: false,
    options: [{ type: 2, name: "feed", description: "Leonida Racing feeds for this server", options: [
      { type: 1, name: "events", description: "Post events from the public calendar, your crew or your host profile into a channel", options: [
        { type: 7, name: "channel", description: "Channel for the event posts", required: true, channel_types: [0, 5] },
        { type: 3, name: "source", description: "Which events", required: true, choices: [
          { name: "My crew", value: "crew" }, { name: "My host profile", value: "host" }, { name: "Public calendar", value: "public" }] },
        { type: 3, name: "platform", description: "Only this platform (required for the public calendar)", required: false, choices: Object.entries(PLATFORMS).map(([value, name]) => ({ name, value })) },
        { type: 3, name: "event_type", description: "Only this event type", required: false, choices: Object.entries(EVENT_TYPES).map(([value, name]) => ({ name, value })) },
        { type: 3, name: "crew", description: "Your crew (only needed if you lead or co-run more than one)", required: false, autocomplete: true },
        { type: 5, name: "add_to_server_events", description: "Also add each event to this server's Events (top of the channel list)", required: false },
        { type: 3, name: "reminders", description: "Reminder posts before the start", required: false, choices: REMINDER_CHOICES },
        { type: 5, name: "mention_attendees", description: "Mention drivers who are in when posting reminders", required: false },
      ] },
      // Own subcommand, so the event-only options (platform, reminders ...) don't show up (Fausto 06.10.).
      { type: 1, name: "vehicles", description: "Post new vehicles into a channel", options: [
        { type: 7, name: "channel", description: "Channel for the vehicle posts", required: true, channel_types: [0, 5] },
      ] },
      { type: 1, name: "videos", description: "Post new GTA videos and live streams from creators we follow", options: [
        { type: 7, name: "channel", description: "Channel for the video and stream posts", required: true, channel_types: [0, 5] },
      ] },
      { type: 1, name: "gellhorn", description: "Post new lap records from Gellhorn International Raceway", options: [
        { type: 7, name: "channel", description: "Channel for the record posts", required: true, channel_types: [0, 5] },
        { type: 3, name: "records", description: "All records or only your crew's", required: false, choices: [
          { name: "All records", value: "all" }, { name: "Only my crew's drivers", value: "crew" }] },
        { type: 3, name: "crew", description: "Your crew (only needed if you lead or co-run more than one)", required: false, autocomplete: true },
      ] },
      { type: 1, name: "list", description: "Show this server's feeds" },
      { type: 1, name: "edit", description: "Change a feed's options", options: [
        { type: 3, name: "feed", description: "Feed to change", required: true, autocomplete: true },
        { type: 5, name: "add_to_server_events", description: "Also add each event to this server's Events (top of the channel list)", required: false },
        { type: 3, name: "reminders", description: "Reminder posts before the start", required: false, choices: REMINDER_CHOICES },
        { type: 5, name: "mention_attendees", description: "Mention drivers who are in when posting reminders", required: false },
      ] },
      { type: 1, name: "remove", description: "Remove a feed", options: [
        { type: 3, name: "feed", description: "Feed to remove", required: true, autocomplete: true },
      ] },
    ] }] },
];
// Bump whenever COMMANDS changes -> re-registered automatically after deploy.
const COMMANDS_VERSION = "2026-12-28.1"; // /license wording (Codex review, Fausto 28.12.2026)

// ---------- helpers ----------
const hex = (h: string) => new Uint8Array(h.match(/.{1,2}/g)!.map((b) => parseInt(b, 16)));
let keyPromise: Promise<CryptoKey> | null = null;
async function verify(req: Request, body: string): Promise<boolean> {
  const sig = req.headers.get("x-signature-ed25519");
  const ts = req.headers.get("x-signature-timestamp");
  if (!sig || !ts) return false;
  keyPromise ??= crypto.subtle.importKey("raw", hex(PUBLIC_KEY), { name: "Ed25519" }, false, ["verify"]);
  try {
    return await crypto.subtle.verify("Ed25519", await keyPromise, hex(sig), new TextEncoder().encode(ts + body));
  } catch { return false; }
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
const reply = (data: Record<string, unknown>) => json({ type: 4, data: { allowed_mentions: { parse: [] }, ...data } });
const ephemeral = (content: string, components?: unknown[]) => reply({ content, flags: 64, ...(components ? { components } : {}) });
const unix = (iso: string) => Math.floor(new Date(iso).getTime() / 1000);
const linkButton = (label: string, url: string) => ({ type: 2, style: 5, label, url });
const row = (...buttons: unknown[]) => ({ type: 1, components: buttons });
const addButton = linkButton("Add to your server", INVITE);
// Leaf options, also inside subcommand groups / subcommands (types 1 and 2).
function leafOpts(i: any): any[] {
  let o: any[] = i.data?.options ?? [];
  while (o.length && (o[0].type === 1 || o[0].type === 2)) o = o[0].options ?? [];
  return o;
}
const subPath = (i: any) => { const p: string[] = []; let o: any[] = i.data?.options ?? []; while (o.length && (o[0].type === 1 || o[0].type === 2)) { p.push(o[0].name); o = o[0].options ?? []; } return p.join(" "); };
const opt = (i: any, name: string) => leafOpts(i).find((o: any) => o.name === name)?.value;
// Run work after the response has been sent (Supabase EdgeRuntime).
// @ts-ignore EdgeRuntime is provided by Supabase
const bg = (p: Promise<unknown>) => { try { EdgeRuntime.waitUntil(p.catch((e) => console.error(e))); } catch { p.catch((e) => console.error(e)); } };
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

async function registerCommandsIfChanged() {
  const { data } = await db.from("discord_bot_state").select("value").eq("key", "commands_version").maybeSingle();
  if (data?.value === COMMANDS_VERSION) return;
  await registerCommands();
}
async function registerCommands() {
  if (!DISCORD_BOT_TOKEN) return;
  const r = await fetch(`https://discord.com/api/v10/applications/${APP_ID}/commands`, {
    method: "PUT",
    headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(COMMANDS),
  });
  console.log("register commands", COMMANDS_VERSION, r.status, r.ok ? "" : await r.text());
  let g = { ok: true } as { ok: boolean };
  if (OFFICIAL_GUILD) {
    const gr = await fetch(`https://discord.com/api/v10/applications/${APP_ID}/guilds/${OFFICIAL_GUILD}/commands`, {
      method: "PUT",
      headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify(GUILD_COMMANDS),
    });
    console.log("register guild commands", gr.status, gr.ok ? "" : await gr.text());
    g = gr;
  }
  if (r.ok && g.ok) await db.from("discord_bot_state").upsert({ key: "commands_version", value: COMMANDS_VERSION, updated_at: new Date().toISOString() });
}
let commandsChecked = false;

// ---------- data ----------
const EVENT_COLS = "event_id,series_id,title,event_type,starts_at,ends_at,platforms,host_name,status,max_participants,registration,discord_url,series:hub_event_series(kind,freq,weekday,monthly_nth),host:crews(name,tag,discord_url),creator:drivers!hub_events_created_by_fkey(display_name,deleted_at)";
async function upcomingEvents(type?: string, platform?: string, limit = 5) {
  let q = db.from("hub_events").select(EVENT_COLS).eq("is_published", true).eq("is_test", false).eq("members_only", false).neq("status", "cancelled")
    .gte("starts_at", new Date(Date.now() - 3 * 3600e3).toISOString()).order("starts_at").limit(60);
  if (type) q = q.eq("event_type", type);
  if (platform) q = q.contains("platforms", [platform]);
  const { data } = await q;
  // Series / seasons (RS-0095): only the next date of each, like the Discord feed
  const seen = new Set<string>();
  const out: any[] = [];
  for (const e of (data ?? []) as any[]) {
    if (e.series_id && new Date(e.ends_at ?? new Date(e.starts_at).getTime() + 2 * 3600e3).getTime() < Date.now()) continue;
    if (e.series_id) { if (seen.has(e.series_id)) continue; seen.add(e.series_id); }
    out.push(e);
    if (out.length >= limit) break;
  }
  return out;
}
// "Round 3 of 10" (seasons) / "Weekly · Fri" (series). COPY STATUS: Claude placeholders, same as the website.
const WD = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const NTH: Record<string, string> = { "1": "1st", "2": "2nd", "3": "3rd", "4": "4th", "-1": "last" };
async function seriesTag(e: any): Promise<string> {
  const s = e.series;
  if (!e.series_id || !s) return "";
  if (s.kind === "league") {
    const { data } = await db.from("hub_events").select("event_id").eq("series_id", e.series_id).neq("status", "cancelled").order("starts_at").order("event_id");
    const list = (data ?? []) as any[];
    const n = list.findIndex((x) => x.event_id === e.event_id);
    return n >= 0 ? `Round ${n + 1} of ${list.length}` : "Championship";
  }
  const wd = WD[((s.weekday ?? 1) - 1) % 7];
  return s.freq === "weekly" ? `Weekly \u00b7 ${wd}` : s.freq === "biweekly" ? `Every 2 weeks \u00b7 ${wd}` : `Monthly \u00b7 ${NTH[String(s.monthly_nth)] ?? ""} ${wd}`;
}
async function goingCount(eventId: string) {
  const { count } = await db.from("hub_event_rsvps").select("event_id", { count: "exact", head: true }).eq("event_id", eventId);
  return count ?? 0;
}
const eventUrl = (e: any) => `${SITE}/community/events/#event-${e.event_id}`;
// Host = a person (PSN name, else the creator's site name); the crew as a tag behind it.
const hostPerson = (e: any) => e.host_name ?? (e.creator && !e.creator.deleted_at ? e.creator.display_name : null) ?? "Community host";
// Crew shown GTA-style as a tag behind the host name, e.g. "Fausto-511 [LR]".
const crewTag = (e: any) => e.host?.tag ? `[${e.host.tag}]` : e.host?.name ? `[${e.host.name}]` : "";
const withTag = (e: any, name: string) => crewTag(e) ? `${name} ${crewTag(e)}` : name;
const psnOrName = (e: any) => e.host_name ? `[${e.host_name}](https://profile.playstation.com/${encodeURIComponent(e.host_name)})` : hostPerson(e);
const typeLine = (e: any) => [EVENT_TYPES[e.event_type] ?? e.event_type, ...(e.platforms ?? []).map((p: string) => PLATFORMS[p] ?? p)].join(" \u00b7 ");
const goingValue = (e: any, going: number, closed: boolean) => (e.max_participants ? `${going} / ${e.max_participants}` : String(going)) + (closed ? "\nSign-ups closed" : "");
const hostLabel = (e: any) => withTag(e, hostPerson(e));

async function eventEmbed(e: any) {
  const going = await goingCount(e.event_id);
  // Compact on purpose: Discord mobile stacks every field, so type/platform go
  // into the author line and the crew tag behind the host name.
  const fields = [
    { name: "Starts", value: `<t:${unix(e.starts_at)}:F>\n<t:${unix(e.starts_at)}:R>`, inline: true },
    { name: "Host", value: withTag(e, psnOrName(e)), inline: true },
    { name: "Going", value: goingValue(e, going, e.registration === "closed"), inline: true },
  ];
  const tag = await seriesTag(e);
  return {
    author: { name: typeLine(e) }, title: clip(`${e.title}${tag ? ` \u00b7 ${tag}` : ""}`, 256), url: eventUrl(e), color: ORANGE, fields,
    image: { url: `${SITE}/images/hub/hub-events-1672.jpg` },
    footer: { text: "Leonida Racing · leonidaracing.com" },
  };
}

// ---------- commands ----------
async function cmdEvents(i: any) {
  const type = opt(i, "type"), platform = opt(i, "platform");
  const list = await upcomingEvents(type, platform);
  const what = [type && EVENT_TYPES[type], platform && PLATFORMS[platform]].filter(Boolean).join(" · ");
  if (!list.length) {
    return reply({ content: `No upcoming events${what ? ` (${what})` : ""} right now.`, components: [row(linkButton("Open the calendar", `${SITE}/community/events/`), addButton)] });
  }
  const tags = await Promise.all(list.map((e) => seriesTag(e)));
  const lines = list.map((e, n) => `**[${clip(e.title, 80)}](${eventUrl(e)})**${tags[n] ? ` · ${tags[n]}` : ""}\n<t:${unix(e.starts_at)}:f> · <t:${unix(e.starts_at)}:R> · ${EVENT_TYPES[e.event_type] ?? e.event_type} · ${hostLabel(e)}`);
  return reply({
    embeds: [{ title: `Upcoming events${what ? ` · ${what}` : ""}`, description: lines.join("\n\n"), color: ORANGE, footer: { text: "Leonida Racing · times shown in your time zone" } }],
    components: [row(linkButton("Full calendar", `${SITE}/community/events/`), addButton)],
  });
}

async function cmdEvent(i: any) {
  const id = String(opt(i, "event") ?? "");
  const { data: e } = await db.from("hub_events").select(EVENT_COLS).eq("event_id", id).eq("is_published", true).eq("is_test", false).eq("members_only", false).maybeSingle();
  if (!e) return ephemeral("I couldn't find that event. Pick one from the suggestions while typing.");
  return reply({ embeds: [await eventEmbed(e)], components: [row(linkButton("Details", eventUrl(e)), addButton)] });
}

// ---------- car card + Rate this car (RS-0100) ----------
// COPY STATUS: labels are Claude placeholders, Codex review pending.
const RATE_LABELS: Record<number, string> = { 5: "Dream car", 4: "Great", 3: "Decent", 2: "Meh", 1: "Not for me" };
// Coloured star emoji, only as many as the rating: easy to tell apart at a glance (Fausto 02.11.: outlined vs. filled was hard to see).
const stars = (n: number) => "\u2B50".repeat(n);
const rateRow = (vehicleId: string, variant: string) => ({ type: 1, components: [{ type: 3, custom_id: `rate:${variant}:${vehicleId}`, placeholder: "Rate this car",
  options: [5, 4, 3, 2, 1].map((n) => ({ label: stars(n), value: String(n), description: `${n} of 5 \u00b7 ${RATE_LABELS[n]}` })) }] });
const ratingLine = (avg: number | null, count: number | null) => (avg != null && (count ?? 0) >= 3 ? `\u2B50 ${Number(avg).toFixed(1)} \u00b7 ${count} ratings` : undefined);
const CAR_COLS = "vehicle_id,make,model,classes,drive,seats,storage,specialist,tracker,key_cloner_required,real_life_inspiration,first_seen_in,has_photo";
// ---- car values for /car and /compare (Fausto 23.11.2026: same order as the car page) ----
// COPY STATUS: labels = Claude placeholders, Codex review pending (DEC-0088).
const CONDITIONS = ["Top", "Good", "Average", "Poor", "Scrap"];
const STAT_ROWS: [string, string][] = [["stat_speed", "Speed"], ["stat_acceleration", "Acceleration"], ["stat_handling_asphalt", "Asphalt handling"], ["stat_handling_offroad", "Off-road handling"], ["stat_strength", "Strength"]];
const RANK_MIN = 5; // same as STATS_CLASS_MIN on the car page
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const DASH = "\u2014";
type SellVal = { value: number; rk: boolean };
type CarVals = { vals: Record<string, number>; sell: SellVal[]; ranks: Record<string, { rank: number; n: number } | null>; cls: string | null };
function splitValues(rows: any[]) {
  const vals: Record<string, number> = {}; const sell: SellVal[] = [];
  for (const r of rows) {
    if (r.tuning === "tuned") continue; // stock values only, like the car page
    if (r.metric === "sell_price_gtad") { sell.push({ value: Number(r.value), rk: r.method === "rk_randy" }); continue; }
    vals[r.metric] = Number(r.value);
  }
  return { vals, sell };
}
// Sell value like the car page (Fausto 09.12.2026, same rule as typicalSell in site/src/data/vehicles.ts, DEC-0266/0267):
// the highest regular scan worth at least 20% of the cost to register; otherwise Randy's RK$ offer; otherwise none.
// "Randy's offer" = approved website wording (Codex 05.12., Fausto 06.12.2026).
const SELL_MIN_SHARE = 0.20;
function sellText(sell: SellVal[], reg?: number | null): string | null {
  const regular = sell.filter((x) => !x.rk && (!reg || x.value >= reg * SELL_MIN_SHARE)).map((x) => x.value);
  if (regular.length) return usd(Math.max(...regular));
  const rk = sell.filter((x) => x.rk).map((x) => x.value);
  return rk.length ? `${usd(Math.max(...rk))} (Randy's offer)` : null;
}
async function carValues(v: any): Promise<CarVals> {
  const { data } = await db.from("vehicle_values").select("metric,value,tuning,condition,method").eq("vehicle_id", v.vehicle_id).eq("status", "current");
  const { vals, sell } = splitValues(data ?? []);
  const cls: string | null = (v.classes ?? [])[0] ?? null;
  const ranks: CarVals["ranks"] = { rating_road: null, rating_offroad: null };
  if (cls && (vals.rating_road != null || vals.rating_offroad != null)) {
    const { data: peers } = await db.from("vehicles").select("vehicle_id").contains("classes", [cls]);
    const ids = (peers ?? []).map((x: any) => x.vehicle_id);
    const { data: rv } = ids.length ? await db.from("vehicle_values").select("vehicle_id,metric,value,tuning").eq("status", "current").in("metric", ["rating_road", "rating_offroad"]).in("vehicle_id", ids) : { data: [] as any[] };
    for (const m of ["rating_road", "rating_offroad"]) {
      const own = vals[m];
      const all = (rv ?? []).filter((r: any) => r.metric === m && r.tuning !== "tuned").map((r: any) => Number(r.value));
      if (own != null && all.length >= RANK_MIN) ranks[m] = { rank: 1 + all.filter((x: number) => x > own).length, n: all.length };
    }
  }
  return { vals, sell, ranks, cls };
}
const statBlock = (vals: Record<string, number>) => {
  if (!STAT_ROWS.some(([k]) => vals[k] != null)) return DASH;
  const rows = STAT_ROWS.map(([k, label]) => {
    const x = vals[k];
    if (x == null) return `${label.padEnd(17)}    ${DASH}`;
    const n = Math.max(0, Math.min(10, Math.round(x)));
    return `${label.padEnd(17)} ${x.toFixed(1).padStart(4)}  ${"\u25A0".repeat(n)}${"\u25A1".repeat(10 - n)}`;
  });
  return "```\n" + rows.join("\n") + "\n```";
};
const blank = { name: "\u200b", value: "\u200b", inline: true };
async function carRating(id: string) {
  const { data } = await db.from("public_vehicle_ratings").select("rating_avg,rating_count").eq("vehicle_id", id).maybeSingle();
  return data as { rating_avg: number; rating_count: number } | null;
}
// variant "c" = /car answer, "n" = "New in Cars" post from discord-dispatch (same look as there).
// /car shows the values in the order of the car page (Fausto 23.11.2026); "New in Cars" keeps the short card
// (a new car rarely has values yet).
function carMessage(v: any, avg: number | null, count: number | null, variant: string, cv?: CarVals) {
  const url = `${SITE}/cars/vehicles/${v.vehicle_id}/`;
  const photo = v.has_photo ? { image: { url: `${SITE}/images/vehicles/${v.vehicle_id}-1280.webp` } } : {};
  const components = [row(linkButton("Open car page", url), addButton), rateRow(v.vehicle_id, variant)];
  if (variant === "n" || !cv) {
    const fields = [
      { name: "Class", value: (v.classes ?? []).join(", ") || DASH, inline: true },
      { name: "Drivetrain", value: v.drive || DASH, inline: true },
      { name: "Seats", value: v.seats ? String(v.seats) : DASH, inline: true },
    ];
    if (v.real_life_inspiration) fields.push({ name: "Real-life inspiration", value: v.real_life_inspiration, inline: false });
    if (v.first_seen_in) fields.push({ name: "First seen in", value: v.first_seen_in, inline: false });
    return {
      embeds: [{ ...(variant === "n" ? { author: { name: "New in Cars" } } : {}), title: `${v.make} ${v.model}`, url, color: ORANGE, description: ratingLine(avg, count), fields, ...photo, footer: { text: "Leonida Racing \u00b7 Cars" } }],
      components, allowed_mentions: { parse: [] },
    };
  }
  const { vals, sell, ranks, cls } = cv;
  const rating = (m: string) => {
    const x = vals[m]; if (x == null) return DASH;
    const r = ranks[m]; return `${Math.round(x)}${r && cls ? ` \u00b7 #${r.rank} of ${r.n} ${cls}` : ""}`;
  };
  const mph = vals.top_speed_mph;
  const fields = [
    { name: "Cost to register", value: vals.register_cost_gtad != null ? usd(vals.register_cost_gtad) : DASH, inline: true },
    { name: "Sell value", value: sellText(sell, vals.register_cost_gtad) ?? DASH, inline: true }, blank,
    { name: "Road rating", value: rating("rating_road"), inline: true },
    { name: "Off-road rating", value: rating("rating_offroad"), inline: true }, blank,
    { name: "In-game stats (stock)", value: statBlock(vals), inline: false },
    { name: "Top speed", value: mph != null ? `${mph.toFixed(1)} mph (${(mph * 1.609344).toFixed(1)} km/h)` : DASH, inline: true },
    { name: "Drive", value: v.drive && v.drive !== "n/a" ? v.drive : DASH, inline: true },
    { name: "Seats", value: v.seats ? String(v.seats) : DASH, inline: true },
    { name: "Storage", value: v.storage != null ? `${v.storage} ${v.storage === 1 ? "slot" : "slots"}` : DASH, inline: true },
    { name: "Specialist", value: v.specialist || DASH, inline: true },
    { name: "Tracker", value: v.tracker ? `${v.tracker}${v.key_cloner_required ? " \u00b7 Key Cloner needed" : ""}` : DASH, inline: true },
    { name: "Driver rating", value: ratingLine(avg, count) ?? "Not enough ratings yet", inline: false },
  ];
  const head = [(v.classes ?? []).join(", "), v.real_life_inspiration ? `Based on ${v.real_life_inspiration}` : ""].filter(Boolean).join(" \u00b7 ");
  return {
    embeds: [{ title: `${v.make} ${v.model}`, url, color: ORANGE, description: head || undefined, fields, ...photo, footer: { text: "Leonida Racing \u00b7 Cars" } }],
    components, allowed_mentions: { parse: [] },
  };
}
async function rateSelect(i: any) {
  const [, variant, vehicleId] = String(i.data?.custom_id ?? "").split(":");
  const n = Number(i.data?.values?.[0]);
  const { data, error } = await db.rpc("discord_rate_vehicle", { p_discord_id: discordId(i), p_vehicle: vehicleId ?? "", p_stars: n });
  if (error) throw error;
  const r = data as any;
  switch (r.status) {
    case "no_profile": return ephemeral("Log in on Leonida Racing to rate cars.", [row(linkButton("Log in", `${SITE}/account/`))]);
    case "not_open": return ephemeral("Ratings are closed right now. Nothing was saved.");
    case "not_found": return ephemeral("This car can't be rated.");
    case "saved": break;
    default: return ephemeral("Something went wrong on our side. Please try again in a moment.");
  }
  const { data: v } = await db.from("vehicles").select(CAR_COLS).eq("vehicle_id", vehicleId).maybeSingle();
  const name = v ? `${v.make} ${v.model}` : "this car";
  const text = r.prev && r.prev !== r.stars ? `Changed: ${stars(r.prev)} \u2192 ${stars(r.stars)} for **${name}**` : `Saved: ${stars(r.stars)} for **${name}**. Pick again to change it.`;
  // Private confirmation as a follow-up; the card itself is updated in place (type 7).
  // A follow-up only works once Discord has the type 7 answer -> short wait, one retry.
  bg((async () => {
    for (const wait of [700, 2000]) {
      await new Promise((res) => setTimeout(res, wait));
      const f = await fetch(`https://discord.com/api/v10/webhooks/${APP_ID}/${i.token}`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, flags: 64, allowed_mentions: { parse: [] } }) });
      if (f.ok) return;
      console.log("rating follow-up failed", f.status, (await f.text()).slice(0, 200));
    }
  })());
  if (!v) return json({ type: 6 });
  const kind = variant === "n" ? "n" : "c";
  return json({ type: 7, data: carMessage(v, r.avg, r.count, kind, kind === "c" ? await carValues(v) : undefined) });
}

async function cmdCar(i: any) {
  const id = String(opt(i, "vehicle") ?? "");
  const { data: v } = await db.from("vehicles").select(CAR_COLS).eq("vehicle_id", id).not("release_id", "is", null).not("vehicle_id", "in", HIDDEN_VEHICLES).maybeSingle();
  if (!v) return ephemeral("I couldn't find that vehicle. Pick one from the suggestions while typing.");
  const [rt, cv] = await Promise.all([carRating(v.vehicle_id), carValues(v)]);
  return reply(carMessage(v, rt?.rating_avg ?? null, rt?.rating_count ?? null, "c", cv));
}

// ---------- /leaderboard (RS-0101) ----------
// COPY STATUS: texts are Claude placeholders, Codex review pending.
const LB_TRACK = "gellhorn-international-raceway"; // website board: PS5 + Xbox on one board (DEC-0288)
const LB_TOP = 10;
const LB_URL = `${SITE}/time-attack/gellhorn-international-raceway/`;
// LB-PURE-START (pure helpers, tested outside Discord)
type LbRow = { driver: string; driver_id: string; vehicle_id: string; make: string; model: string; lap_time_ms: number; video_verified: boolean };
const mdEsc = (t: string) => String(t ?? "").replace(/([\\*_~`|>\[\]])/g, "\\$1");
const lbTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
const lbByTime = (a: LbRow, b: LbRow) => a.lap_time_ms - b.lap_time_ms || String(a.driver).localeCompare(String(b.driver));
// Same as the website: one car -> every driver's best on it; otherwise every driver once with his fastest car.
function lbRank(rows: LbRow[], vehicleId: string | null, allowed: Set<string> | null): LbRow[] {
  if (vehicleId) return rows.filter((r) => r.vehicle_id === vehicleId).sort(lbByTime);
  const best = new Map<string, LbRow>();
  for (const r of rows) {
    if (allowed && !allowed.has(r.vehicle_id)) continue;
    const cur = best.get(r.driver_id);
    if (!cur || lbByTime(r, cur) < 0) best.set(r.driver_id, r);
  }
  return [...best.values()].sort(lbByTime);
}
function lbLine(r: LbRow, rank: number, leader: number, showCar: boolean, tag: string | undefined, me: boolean) {
  const gap = rank === 1 ? "" : ` · +${((r.lap_time_ms - leader) / 1000).toFixed(3)}`;
  return `**${rank}.** ${mdEsc(r.driver)}${tag ? ` [${mdEsc(tag)}]` : ""}${me ? " ← you" : ""}${showCar ? ` · ${mdEsc(`${r.make} ${r.model}`)}` : ""} · **${lbTime(r.lap_time_ms)}**${gap}${r.video_verified ? " ✅" : ""}`;
}
// LB-PURE-END
async function cmdLeaderboard(i: any) {
  const cls = opt(i, "class") as string | undefined;
  const carId = (opt(i, "car") as string | undefined) || null;
  const verified = opt(i, "verified") === true;
  const mk = (opt(i, "manufacturer") as string | undefined) || null;
  let car: any = null;
  if (carId) {
    const { data } = await db.from("vehicles").select("vehicle_id,make,model,classes").eq("vehicle_id", carId).not("release_id", "is", null).not("vehicle_id", "in", HIDDEN_VEHICLES).maybeSingle();
    if (!data) return { content: "Car not found. Pick one from the list." };
    if (cls && !(data.classes ?? []).includes(cls)) return { content: "That car isn't in this class." };
    car = data;
  }
  let allowed: Set<string> | null = null;
  let makeName: string | null = null;
  if ((cls || mk) && !car) {
    let q = db.from("vehicles").select("vehicle_id,make").limit(2000);
    if (cls) q = q.contains("classes", [cls]);
    if (mk) q = q.eq("manufacturer_logo_slug", mk);
    const { data } = await q;
    allowed = new Set((data ?? []).map((v: any) => v.vehicle_id));
    if (mk) {
      makeName = (data ?? [])[0]?.make ?? null;
      if (!makeName) { const { data: m } = await db.from("vehicles").select("make").eq("manufacturer_logo_slug", mk).limit(1).maybeSingle(); makeName = m?.make ?? null; }
      if (!makeName) return { content: "I couldn't find that manufacturer. Pick one from the suggestions while typing." };
    }
  }
  const { data: raw, error } = await db.from(verified ? "public_leaderboard_verified" : "public_leaderboard")
    .select("driver,driver_id,vehicle_id,make,model,lap_time_ms,video_verified").eq("track_id", LB_TRACK).order("lap_time_ms");
  if (error) throw error;
  const ranked = lbRank((raw ?? []) as LbRow[], car?.vehicle_id ?? null, allowed);
  const scope = car ? `${car.make} ${car.model}` : [makeName, cls && `${cls} class`].filter(Boolean).join(" \u00b7 ") || "Overall";
  const params = new URLSearchParams();
  if (car) params.set("vehicle", car.vehicle_id); else { if (cls) params.set("class", cls); if (mk) params.set("make", mk); }
  if (verified) params.set("verified", "1");
  const url = `${LB_URL}${params.toString() ? `?${params}` : ""}#leaderboard`;
  const buttons = row(linkButton("Full leaderboard", url), linkButton("Submit a lap", `${SITE}/time-attack/submit/`), addButton);
  const title = `Gellhorn leaderboard · ${scope}${verified ? " · video verified" : ""}`;
  if (!ranked.length) {
    return { embeds: [{ author: { name: "Gellhorn International Raceway · PS5 + Xbox" }, title, url, color: ORANGE,
      description: `No ${verified ? "video-verified " : ""}times here yet. Be the first: submit a lap.`, footer: { text: "Leonida Racing · Time Attack" } }], components: [buttons] };
  }
  const me = await driverByDiscord(discordId(i));
  const myRank = me ? ranked.findIndex((r) => r.driver_id === me.driver_id) : -1;
  const shown = ranked.slice(0, LB_TOP);
  const ids = [...new Set([...shown.map((r) => r.driver_id), ...(myRank >= LB_TOP ? [ranked[myRank].driver_id] : [])])];
  // Crew tag like the website: main crew (is_primary) of published crews
  const tags = new Map<string, string>();
  const { data: roster } = await db.from("public_crew_roster").select("driver_id,tag,is_primary").in("driver_id", ids);
  for (const r of (roster ?? []) as any[]) if (!tags.has(r.driver_id) || r.is_primary) tags.set(r.driver_id, r.tag);
  const leader = ranked[0].lap_time_ms;
  const lines = shown.map((r, n) => lbLine(r, n + 1, leader, !car, tags.get(r.driver_id), n === myRank));
  if (myRank >= LB_TOP) lines.push("…", lbLine(ranked[myRank], myRank + 1, leader, !car, tags.get(ranked[myRank].driver_id), true));
  const anyVerified = shown.some((r) => r.video_verified) || (myRank >= LB_TOP && ranked[myRank].video_verified);
  return { embeds: [{ author: { name: "Gellhorn International Raceway · PS5 + Xbox" }, title, url, color: ORANGE, description: clip(lines.join("\n"), 4000),
    footer: { text: `${ranked.length} driver${ranked.length === 1 ? "" : "s"}${anyVerified ? " · ✅ = video checked" : ""} · PS5 + Xbox` } }], components: [buttons] };
}
// Public deferred reply (the leaderboard needs a few queries): answer within 3 s, fill in afterwards.
function deferPublic(i: any, work: () => Promise<Record<string, unknown>>) {
  bg((async () => {
    let out: Record<string, unknown>;
    try { out = await work(); } catch (e) { console.error(e); out = { content: "Something went wrong on our side. Please try again in a moment." }; }
    await fetch(`https://discord.com/api/v10/webhooks/${APP_ID}/${i.token}/messages/@original`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ components: [], allowed_mentions: { parse: [] }, ...out }),
    });
  })());
  return json({ type: 5 });
}

// ---------- /license (RS-0159) ----------
// Public deferred reply; the card is rendered by the edge function racing-license (resvg, fonts), which fills
// the reply through the interaction token. Kept out of this function so its cold start stays small.
// /license = always the caller's own card. /license-for = any member, staff only (checked here as well,
// not only by Discord's command permissions).
function cmdLicense(i: any, forOther = false) {
  let user = i.member?.user ?? i.user;
  let member = i.member;
  if (forOther) {
    if (!canManage(i)) return ephemeral("Only staff can show another member's license. Use /license for your own.");
    const id = String(i.data?.options?.find((o: any) => o.name === "driver")?.value ?? "");
    user = i.data?.resolved?.users?.[id];
    member = i.data?.resolved?.members?.[id];
    if (!user?.id || !member) return ephemeral("That member isn't on this server.");
    if (user.bot) return ephemeral("Bots don't get a license.");
  }
  if (!user?.id) return ephemeral("This command only works on the Leonida Racing server.");
  bg(fetch(`${Deno.env.get("SUPABASE_URL")}/functions/v1/racing-license`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
    body: JSON.stringify({ render: { token: i.token, user, member: member ? { nick: member.nick ?? null, avatar: member.avatar ?? null, joined_at: member.joined_at ?? null } : null } }),
  }).then(async (r) => { if (!r.ok) console.log("racing-license", r.status, (await r.text()).slice(0, 200)); }));
  return json({ type: 5 });
}

// ---------- /compare ----------
const COMPARE_TRACK = "gellhorn-international-raceway"; // same as the compare page (PS5 + Xbox, DEC-0288)
const lapTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(ms % 1000).padStart(3, "0")}`;
async function cmdCompare(i: any) {
  const ids = [...new Set([1, 2, 3, 4].map((n) => String(opt(i, `car${n}`) ?? "").trim()).filter(Boolean))];
  if (ids.length < 2) return ephemeral("Pick at least two different cars.");
  const { data } = await db.from("vehicles").select("vehicle_id,make,model,classes,drive,seats,acquisition,real_life_inspiration,has_photo").in("vehicle_id", ids).not("release_id", "is", null).not("vehicle_id", "in", HIDDEN_VEHICLES);
  const byId = new Map((data ?? []).map((v: any) => [v.vehicle_id, v]));
  const cars = ids.map((id) => byId.get(id)).filter(Boolean) as any[];
  if (cars.length < 2) return ephemeral("I couldn't find those cars. Pick them from the suggestions while typing.");
  const { data: laps } = await db.from("public_leaderboard_ranks").select("scope_key,lap_time_ms,driver").eq("track_id", COMPARE_TRACK)
    .eq("scope", "vehicle").eq("rank", 1).in("scope_key", cars.map((c) => c.vehicle_id));
  const best = new Map((laps ?? []).map((l: any) => [l.scope_key, l]));
  const fastest = Math.min(...[...best.values()].map((l: any) => l.lap_time_ms));
  // Values in the order of the car page (Fausto 23.11.2026); \u25B2 = best of these cars (higher is better).
  const { data: valRows } = await db.from("vehicle_values").select("vehicle_id,metric,value,tuning,condition,method").eq("status", "current")
    .in("metric", ["register_cost_gtad", "sell_price_gtad", "rating_road", "rating_offroad", "top_speed_mph"]).in("vehicle_id", cars.map((c) => c.vehicle_id));
  const cv = new Map(cars.map((c) => [c.vehicle_id, splitValues((valRows ?? []).filter((r: any) => r.vehicle_id === c.vehicle_id))]));
  const top = (m: string) => { const xs = cars.map((c) => cv.get(c.vehicle_id)!.vals[m]).filter((x): x is number => x != null); return xs.length > 1 ? Math.max(...xs) : null; };
  const tops = { rating_road: top("rating_road"), rating_offroad: top("rating_offroad"), top_speed_mph: top("top_speed_mph") } as Record<string, number | null>;
  const mark = (m: string, x: number) => (tops[m] != null && x === tops[m] ? " \u25B2" : "");
  const same = (f: (c: any) => string) => new Set(cars.map(f)).size === 1;
  const cls = (c: any) => (c.classes ?? []).join(" / ") || "\u2014";
  const lines = (c: any) => {
    const l: any = best.get(c.vehicle_id);
    const { vals, sell } = cv.get(c.vehicle_id)!;
    const num = (m: string, f: (x: number) => string) => (vals[m] != null ? `${f(vals[m])}${mark(m, vals[m])}` : DASH);
    return [
      `**Class** ${cls(c)}`,
      `**Cost to register** ${vals.register_cost_gtad != null ? usd(vals.register_cost_gtad) : DASH}`,
      `**Sell value** ${sellText(sell, vals.register_cost_gtad) ?? DASH}`,
      `**Road rating** ${num("rating_road", (x) => String(Math.round(x)))}`,
      `**Off-road rating** ${num("rating_offroad", (x) => String(Math.round(x)))}`,
      `**Top speed** ${num("top_speed_mph", (x) => `${x.toFixed(1)} mph`)}`,
      ...(best.size ? [`**Best lap** ${l ? `${lapTime(l.lap_time_ms)}${l.lap_time_ms === fastest && best.size > 1 ? " \u{1F3C1}" : ""}` : "\u2014"}`] : []),
    ].join("\n");
  };
  const fields: any[] = [];
  cars.forEach((c, n) => {
    fields.push({ name: clip(`${c.make} ${c.model}`, 256), value: lines(c), inline: true });
    if (cars.length === 4 && n === 1) fields.push({ name: "\u200b", value: "\u200b", inline: true }); // 2 + 2 instead of 3 + 1
  });
  if (cars.length === 4) fields.push({ name: "\u200b", value: "\u200b", inline: true });
  const notes = [
    best.size ? `Best lap = fastest community lap at Gellhorn in that car.` : "",
    same(cls) ? "" : "Different classes: they don't race each other on the leaderboard.",
    Object.values(tops).some((x) => x != null) ? "\u25B2 = best of these cars." : "",
    "Our verdict and more details are on the full comparison.",
  ].filter(Boolean).join("\n");
  const url = `${SITE}/cars/compare/?cars=${cars.map((c) => c.vehicle_id).join(",")}`;
  const photos = cars.filter((c) => c.has_photo);
  const embeds: any[] = [{
    title: clip(cars.map((c) => c.model).join(" vs "), 256), url, color: ORANGE, description: notes, fields,
    ...(photos[0] ? { image: { url: `${SITE}/images/vehicles/${photos[0].vehicle_id}-1280.webp` } } : {}),
    footer: { text: "Leonida Racing \u00b7 Cars" },
  }];
  // Extra embeds with the same url are shown as one image grid on desktop.
  for (const c of photos.slice(1)) embeds.push({ url, image: { url: `${SITE}/images/vehicles/${c.vehicle_id}-1280.webp` } });
  return reply({ embeds, components: [row(linkButton("Full comparison", url), addButton)] });
}

// ---------- /crew ----------
const FOCUS: Record<string, string> = { racing: "Racing", "time-attack": "Time Attack", league: "League", drift: "Drift", "car-meet": "Car Meets", cruise: "Cruises", "job-creation": "Job Creation" };
const REGIONS: Record<string, string> = { international: "International", "north-america": "North America", "south-america": "South America", europe: "Europe", "middle-east": "Middle East", africa: "Africa", asia: "Asia", oceania: "Oceania" };
const langName = (() => { let d: Intl.DisplayNames | null = null; try { d = new Intl.DisplayNames(["en"], { type: "language" }); } catch { /* fallback: code */ } return (c: string) => { try { return d?.of(c) ?? c; } catch { return c; } }; })();
const safeHttps = (u: string | null) => { try { const x = new URL(String(u ?? "")); return x.protocol === "https:" ? x.toString() : null; } catch { return null; } };
async function cmdCrew(i: any) {
  const id = String(opt(i, "crew") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return ephemeral("I couldn't find that crew. Pick one from the suggestions while typing.");
  const { data: c } = await db.from("crews").select("crew_id,name,tag,color,platforms,focus,region,languages,description,member_count,sc_member_range,discord_url,social_club_url,is_official,is_partner")
    .eq("crew_id", id).eq("is_published", true).maybeSingle();
  if (!c) return ephemeral("I couldn't find that crew. Pick one from the suggestions while typing.");
  const { data: next } = await db.from("hub_events").select("event_id,title,starts_at").eq("host_crew_id", c.crew_id).eq("is_published", true).eq("is_test", false).eq("members_only", false)
    .neq("status", "cancelled").gte("starts_at", new Date().toISOString()).order("starts_at").limit(1).maybeSingle();
  const url = `${SITE}/community/crews/#crew-${c.crew_id}`;
  const badges = [c.is_official ? "Official" : "", c.is_partner ? "Partner" : ""].filter(Boolean).join(" \u00b7 ");
  const fields: any[] = [
    { name: "Plays", value: [...(c.platforms ?? []).map((p: string) => PLATFORMS[p] ?? p), ...(c.focus ?? []).map((f: string) => FOCUS[f] ?? f)].join(" \u00b7 ") || "\u2014", inline: false },
    { name: "Region", value: REGIONS[c.region] ?? c.region ?? "\u2014", inline: true },
    { name: "Language", value: (c.languages ?? []).map(langName).join(", ") || "\u2014", inline: true },
  ];
  // DEC-0235: Social Club range instead of the Leonida member count (hidden for now)
  if (c.sc_member_range) fields.push({ name: "Social Club", value: `${c.sc_member_range}+ members`, inline: true });
  if (next) fields.push({ name: "Next event", value: `[${clip(next.title, 80)}](${SITE}/community/events/#event-${next.event_id})\n<t:${unix(next.starts_at)}:f> \u00b7 <t:${unix(next.starts_at)}:R>`, inline: false });
  const color = /^#[0-9a-f]{6}$/i.test(c.color ?? "") ? parseInt(c.color.slice(1), 16) : ORANGE;
  const dc = safeHttps(c.discord_url), sc = safeHttps(c.social_club_url);
  const buttons = [linkButton("View crew", url), ...(dc ? [linkButton("Crew Discord", dc)] : []), ...(sc ? [linkButton("Social Club", sc)] : []), addButton];
  return reply({
    embeds: [{
      author: badges ? { name: badges } : undefined, title: clip(`${c.name} [${c.tag}]`, 256), url, color: color || 0x0b0b14,
      description: c.description ? clip(String(c.description), 400) : undefined, fields,
      footer: { text: "Leonida Racing \u00b7 Crews" },
    }],
    components: [row(...buttons)],
  });
}

// /help (28.10.2026): everyone sees the commands they can use; admins also get the feed setup.
function cmdHelp(i: any) {
  const lines = [
    "**Leonida Racing** brings GTA VI events, cars and crews from leonidaracing.com into Discord.",
    "",
    "**Commands for everyone**",
    "\u2022 **/events** \u2014 upcoming events, filter by type or platform",
    "\u2022 **/event** \u2014 one event with start time, host and sign-ups",
    "\u2022 **/car** \u2014 a car's card \u00b7 **/compare** \u2014 2 to 4 cars side by side",
    "\u2022 **/crew** \u2014 a crew's card with its next event",
    "\u2022 **/leaderboard** \u2014 Gellhorn top 10, by class, car or manufacturer, optionally only video-verified laps, with your own place",
    "\u2022 **/create-event** \u2014 create an event on the website \u00b7 **/edit-event** \u2014 change one of your events",
    "",
    "**Buttons**",
    "\u2022 **I'm in / Withdraw** \u2014 sign up for an event or drop out",
    "\u2022 **Rate this car** \u2014 give a car 1\u20135 stars",
  ];
  if (OFFICIAL_GUILD && i.guild_id === OFFICIAL_GUILD) lines.push("\u2022 **Find Players** in #lfg \u2014 find people to race with", "\u2022 Role menus in #roles \u2014 pick region, platform, language and pings", "\u2022 **/ping** \u2014 event hosts can ping members about their event", "\u2022 **/license** \u2014 your Racing License with your number and stats");
  if (canManage(i)) lines.push("", "**Server setup** (you have Manage Server)",
    "\u2022 **/leonida feed events** \u2014 post events from the public calendar, your crew or your host profile",
    "\u2022 **/leonida feed vehicles** \u2014 new cars and new stats", "\u2022 **/leonida feed videos** \u2014 new GTA videos and live streams from creators we follow",
    "\u2022 **/leonida feed gellhorn** \u2014 new lap records on Gellhorn International Raceway, all or just your crew's",
    "\u2022 **/leonida feed list / edit / remove** \u2014 check, change or stop a feed");
  if (canManage(i) && OFFICIAL_GUILD && i.guild_id === OFFICIAL_GUILD) lines.push("\u2022 **/license-for** \u2014 show any member's Racing License");
  return ephemeral(lines.join("\n"), [row(linkButton("Bot guide", BOT_GUIDE), addButton)]);
}

// ---------- welcome after an install (Fausto 09.12.2026) ----------
// APPLICATION_AUTHORIZED for a server install with the bot scope: one short setup guide in the server's system
// channel (where Discord posts its own join messages). No system channel or no permission there -> nothing is posted.
// Events and crews are left out until GTA Online (launch rule). COPY: Claude placeholder, Codex review pending.
const WELCOME = {
  allowed_mentions: { parse: [] },
  embeds: [{ color: ORANGE, title: "Thanks for adding Leonida Racing",
    description: [
      "GTA VI car data and Gellhorn lap records, right here in Discord.",
      "",
      "**Set up feeds** (needs Manage Server), each in the channel you choose:",
      "\u2022 `/leonida feed gellhorn`: new lap records at Gellhorn International Raceway",
      "\u2022 `/leonida feed vehicles`: new cars and new stats",
      "\u2022 `/leonida feed videos`: new GTA videos and live streams from creators we follow",
      "",
      "**For everyone:** `/car`, `/compare` and `/leaderboard`. `/help` lists everything.",
    ].join("\n"),
    footer: { text: "Leonida Racing \u00b7 leonidaracing.com" } }],
  components: [row(linkButton("Bot guide", BOT_GUIDE))],
};
async function onWebhookEvent(ev: any) {
  if (ev?.type !== "APPLICATION_AUTHORIZED") return;
  const d = ev.data ?? {};
  if (d.integration_type !== 0 || !d.guild?.id || !(d.scopes ?? []).includes("bot")) return;
  const channel = d.guild.system_channel_id;
  if (!channel) { console.log("welcome: no system channel", d.guild.id); return; }
  // Discord sends the event while the bot is still joining; its role may not apply yet (403 Missing Access on 10.12.2026
  // after 3 s). Try at 3, 10 and 30 s; any other error ends it.
  for (const wait of [3000, 7000, 20000]) {
    await new Promise((res) => setTimeout(res, wait));
    const r = await api(`/channels/${channel}/messages`, { method: "POST", body: JSON.stringify(WELCOME) });
    const err = r.ok ? "" : (await r.text()).slice(0, 200);
    console.log("welcome", d.guild.id, r.status, err);
    if (r.ok || r.status !== 403) return;
  }
}

function cmdCreateEvent() {
  return ephemeral("Create your event on Leonida Racing. A moderator reviews your first events before they go live. After that, servers that follow your crew or the calendar show it automatically.",
    [row(linkButton("Create Event", `${SITE}/account/events/`))]);
}

// ---------- /edit-event (DEC-0100) ----------
// COPY STATUS: Claude placeholders, Codex review pending.
const utcText = (iso: string) => new Date(iso).toISOString().slice(0, 16).replace("T", " ");
// "2026-11-20 20:00", optional "UTC" / "Z" / "+01:00"; no zone = UTC
function parseStart(v: string): string | null {
  const m = v.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{1,2}):(\d{2})\s*(utc|z|[+-]\d{2}:?\d{2})?$/i);
  if (!m) return null;
  let zone = (m[6] ?? "Z").toUpperCase();
  if (zone === "UTC") zone = "Z";
  if (zone !== "Z" && !zone.includes(":")) zone = zone.slice(0, 3) + ":" + zone.slice(3);
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4].padStart(2, "0")}:${m[5]}:00${zone}`);
  return isNaN(d.getTime()) ? null : d.toISOString();
}
const textInput = (id: string, label: string, style: 1 | 2, value: string, required: boolean, min: number, max: number, placeholder?: string) =>
  ({ type: 1, components: [{ type: 4, custom_id: id, label, style, value: value || undefined, required, min_length: min, max_length: max, ...(placeholder ? { placeholder } : {}) }] });
// /edit-event opens a private panel for the event: Edit details (form), Close / Open sign-ups,
// Cancel event (asks first), Edit on website (everything else: type, platforms, location, crew, contact).
async function ownEvent(i: any, id: string): Promise<{ e: any; pending: Record<string, string | null> | null } | string> {
  const d = await driverByDiscord(discordId(i));
  if (!d) return "Log in on Leonida Racing with this Discord account first, then you can edit your events here.";
  const { data: e } = await db.from("hub_events").select("event_id,series_id,title,starts_at,ends_at,description,max_participants,registration,status,review_status,created_by,series:hub_event_series(kind)").eq("event_id", id).maybeSingle();
  if (!e || e.created_by !== d.driver_id) return "I couldn't find that event among yours. Pick one from the suggestions while typing.";
  if (e.review_status === "rejected" || e.review_status === "expired") return "This event can't be changed any more.";
  if (new Date(e.starts_at).getTime() <= Date.now()) return "This event has already started.";
  const { data: rv } = await db.from("hub_event_reviews").select("pending").eq("event_id", id).maybeSingle();
  return { e, pending: (rv?.pending ?? null) as Record<string, string | null> | null };
}
const evBtn = (label: string, style: number, action: string, id: string) => ({ type: 2, style, label, custom_id: `evbtn:${action}:${id}` });
function editPanel(e: any, pending: Record<string, unknown> | null, note = "") {
  const state = e.status === "cancelled" ? "Cancelled" : e.review_status === "pending" ? "In review" : e.review_status === "needs_changes" ? "Needs changes (see My events)" : "Live";
  const lines = [
    ...(note ? [note, ""] : []),
    `**${clip(e.title, 80)}**`,
    `Starts <t:${unix(e.starts_at)}:F> (your time)${e.ends_at ? ` \u00b7 ends <t:${unix(e.ends_at)}:t>` : ""}`,
    `${state} \u00b7 Sign-ups ${e.registration === "closed" ? "closed" : "open"}${e.max_participants ? ` \u00b7 max. ${e.max_participants}` : ""}`,
    ...(pending ? ["Changes to the title or description are waiting for a moderator."] : []),
    // RS-0095. COPY STATUS: Claude placeholder.
    ...(e.series_id ? [`This is one ${e.series?.kind === "league" ? "round of a championship" : "date of a series"}. Here you can move it, close its sign-ups or cancel it. Title, description and limit are changed for all ${e.series?.kind === "league" ? "rounds" : "dates"} under Your series on the website.`] : []),
  ];
  const buttons: unknown[] = [evBtn(e.series_id ? "Change time" : "Edit details", 1, "edit", e.event_id)];
  if (e.status !== "cancelled") buttons.push(
    e.registration === "closed" ? evBtn("Open sign-ups", 2, "open", e.event_id) : evBtn("Close sign-ups", 2, "close", e.event_id),
    evBtn("Cancel event", 4, "cancel", e.event_id));
  buttons.push(linkButton("Edit on website", `${SITE}/account/events/`));
  return { content: lines.join("\n"), flags: 64, components: [row(...buttons)], allowed_mentions: { parse: [] } };
}
async function cmdEditEvent(i: any) {
  const r = await ownEvent(i, String(opt(i, "event") ?? ""));
  if (typeof r === "string") return ephemeral(r, [row(linkButton("My events", `${SITE}/account/events/`))]);
  return reply(editPanel(r.e, r.pending));
}
function editModal(e: any, p: Record<string, string | null> | null) {
  const title = p?.title ?? e.title, desc = (p && "description" in p ? p.description : e.description) ?? "";
  if (e.series_id) return json({ type: 9, data: { custom_id: `evedit:${e.event_id}`, title: "Change time", components: [
    textInput("start", "Start (UTC) \u2013 YYYY-MM-DD HH:MM", 1, utcText(e.starts_at), true, 16, 22, "2026-11-20 20:00"),
    textInput("end", "End (UTC, optional) \u2013 YYYY-MM-DD HH:MM", 1, e.ends_at ? utcText(e.ends_at) : "", false, 0, 22, "2026-11-20 22:00"),
  ] } });
  return json({ type: 9, data: { custom_id: `evedit:${e.event_id}`, title: "Edit event", components: [
    textInput("title", "Title", 1, title, true, 3, 80),
    textInput("start", "Start (UTC) \u2013 YYYY-MM-DD HH:MM", 1, utcText(e.starts_at), true, 16, 22, "2026-11-20 20:00"),
    textInput("end", "End (UTC, optional) \u2013 YYYY-MM-DD HH:MM", 1, e.ends_at ? utcText(e.ends_at) : "", false, 0, 22, "2026-11-20 22:00"),
    textInput("description", "Description", 2, desc, false, 0, 600),
    textInput("max", "Max. participants (2\u2013500, empty = no limit)", 1, e.max_participants ? String(e.max_participants) : "", false, 0, 3),
  ] } });
}
const EDIT_ERRORS: [RegExp, string][] = [
  [/lead_time/, "The event has to start at least 24 hours from now, so a moderator has time to review it."],
  [/time_locked/, "You can only move the start while both the old and the new time are at least 24 hours away."],
  [/not_editable/, "This event can't be changed any more."],
  [/edit_series/, "This is part of a series or championship: change title, description and limit under Your series on the website."],
  [/not_before_launch/, "Events can start on Nov 19, 2026 (GTA VI launch day) at the earliest."],
  [/hub_events_check/, "The end has to be after the start."],
  [/emoji/i, "Please remove emoji from the title and description."],
  [/title_check/, "The title needs 3 to 80 characters."],
  [/max_participants/, "Max. participants must be between 2 and 500."],
];
const editError = (m: unknown) => (EDIT_ERRORS.find(([re]) => re.test(String(m ?? "")))?.[1] ?? "The website didn't accept this change.") + " Nothing was changed.";
// Panel buttons (custom_id "evbtn:<action>:<event_id>")
async function editButton(i: any) {
  const [, action, id] = String(i.data?.custom_id ?? "").split(":");
  const r = await ownEvent(i, id ?? "");
  if (typeof r === "string") return json({ type: 7, data: { content: r, components: [row(linkButton("My events", `${SITE}/account/events/`))] } });
  if (action === "edit") return editModal(r.e, r.pending);
  if (action === "cancel") return json({ type: 7, data: { content: `Cancel **${clip(r.e.title, 80)}**? Everyone who signed up sees it as cancelled, on the website and in Discord.`,
    components: [row(evBtn("Yes, cancel event", 4, "cancelyes", id), evBtn("Back", 2, "back", id))] } });
  if (action === "back") return json({ type: 7, data: editPanel(r.e, r.pending) });
  if (!["close", "open", "cancelyes"].includes(action)) return json({ type: 7, data: editPanel(r.e, r.pending, "This button doesn't work anymore.") });
  const { data, error } = await db.rpc("discord_event_action", { p_discord_id: discordId(i), p_event: id, p_action: action === "cancelyes" ? "cancel" : action });
  if (error) { console.error("discord_event_action", error); return json({ type: 7, data: editPanel(r.e, r.pending, "Something went wrong on our side. Check My events on the website before you try again.") }); }
  const res = data as any;
  if (res.status !== "saved") return json({ type: 7, data: editPanel(r.e, r.pending, res.status === "error" ? editError(res.message) : "Nothing was changed.") });
  const note = action === "close" ? "Sign-ups closed. People who already signed up stay in." : action === "open" ? "Sign-ups open again." : "Event cancelled.";
  const fresh = await ownEvent(i, id);
  return json({ type: 7, data: typeof fresh === "string" ? { content: note, components: [] } : editPanel(fresh.e, fresh.pending, `${note} Cards on all servers update within a minute.`) });
}
async function submitEditEvent(i: any) {
  const id = String(i.data.custom_id).slice(7);
  const val = (k: string) => String(i.data.components?.flatMap((r: any) => r.components ?? []).find((c: any) => c.custom_id === k)?.value ?? "").trim();
  // Answer: update the panel the form was opened from (type 7); if that fails Discord shows nothing, so the panel always carries the result.
  const panel = async (note: string) => { const r = await ownEvent(i, id); return json({ type: 7, data: typeof r === "string" ? { content: `${note}\n${r}`, components: [] } : editPanel(r.e, r.pending, note) }); };
  const start = parseStart(val("start"));
  if (!start) return await panel(`I couldn't read the start time \u201c${clip(val("start"), 30)}\u201d. Use YYYY-MM-DD HH:MM in UTC, e.g. 2026-11-20 20:00. Nothing was changed.`);
  const endRaw = val("end");
  const end = endRaw === "" ? null : parseStart(endRaw);
  if (endRaw !== "" && !end) return await panel(`I couldn't read the end time \u201c${clip(endRaw, 30)}\u201d. Use YYYY-MM-DD HH:MM in UTC, or leave it empty. Nothing was changed.`);
  if (end && end <= start) return await panel("The end has to be after the start. Nothing was changed.");
  // Dates of a series / rounds of a season: only the time comes from the form, the rest stays as it is
  const cur = await ownEvent(i, id);
  if (typeof cur === "string") return await panel(cur);
  const isSeries = Boolean(cur.e.series_id);
  const maxRaw = isSeries ? (cur.e.max_participants ? String(cur.e.max_participants) : "") : val("max");
  const max = maxRaw === "" ? null : Number(maxRaw);
  if (max !== null && (!Number.isInteger(max) || max < 2 || max > 500)) return await panel("Max. participants must be a whole number between 2 and 500, or empty. Nothing was changed.");
  const { data, error } = await db.rpc("discord_edit_event", { p_discord_id: discordId(i), p_event: id, p_title: isSeries ? cur.e.title : val("title"), p_starts_at: start, p_ends_at: end, p_description: isSeries ? (cur.e.description ?? "") : val("description"), p_max: max });
  if (error) { console.error("discord_edit_event", error); return await panel("Something went wrong on our side. Check My events on the website before you try again."); }
  const r = data as any;
  if (r.status === "error") return await panel(editError(r.message));
  if (r.status !== "saved") return await panel(r.status === "started" ? "This event has already started. Nothing was changed." : "I couldn't find that event among yours. Nothing was changed.");
  // texts decided by Fausto 10.11. (DEC-0212)
  return await panel(r.review_status === "pending" ? "Saved. Your event is still in review."
    : r.review_status === "needs_changes" ? "Updated and submitted for review."
    : r.pending ? "Saved. Changes to the title or description need moderator approval. Your other changes apply now."
    : "Saved. Its Discord cards update shortly.");
}

// ---------- autocomplete ----------
async function autocomplete(i: any) {
  const focused = i.data?.options?.find((o: any) => o.focused);
  const term = String(focused?.value ?? "").trim();
  let choices: { name: string; value: string }[] = [];
  if (i.data?.name === "event") {
    let q = db.from("hub_events").select("event_id,title,starts_at").eq("is_published", true).eq("is_test", false).eq("members_only", false).neq("status", "cancelled")
      .gte("starts_at", new Date(Date.now() - 3 * 3600e3).toISOString()).order("starts_at").limit(25);
    if (term) q = q.ilike("title", `%${term}%`);
    const { data } = await q;
    choices = (data ?? []).map((e: any) => ({ name: clip(`${e.title} · ${new Date(e.starts_at).toISOString().slice(0, 10)}`, 100), value: e.event_id }));
  } else if (i.data?.name === "edit-event") {
    const { data: d } = await db.from("drivers").select("driver_id").eq("discord_user_id", discordId(i)).is("deleted_at", null).maybeSingle();
    if (d) {
      let q = db.from("hub_events").select("event_id,title,starts_at,review_status").eq("created_by", d.driver_id).in("review_status", ["approved", "pending", "needs_changes"])
        .gte("starts_at", new Date().toISOString()).order("starts_at").limit(25);
      if (term) q = q.ilike("title", `%${term.replace(/[%_]/g, "")}%`);
      const { data } = await q;
      choices = (data ?? []).map((e: any) => ({ name: clip(`${e.title} · ${new Date(e.starts_at).toISOString().slice(0, 16).replace("T", " ")} UTC${e.review_status === "approved" ? "" : " · in review"}`, 100), value: e.event_id }));
    }
  } else if (i.data?.name === "crew") {
    let q = db.from("crews").select("crew_id,name,tag").eq("is_published", true).order("name").limit(25);
    const t = term.replace(/[,()%]/g, "");
    if (t) q = q.or(`name.ilike.%${t}%,tag.ilike.%${t}%`);
    const { data } = await q;
    choices = (data ?? []).map((c: any) => ({ name: clip(`${c.name} [${c.tag}]`, 100), value: c.crew_id }));
  } else if (i.data?.name === "leaderboard" && focused?.name === "manufacturer") {
    const t = term.replace(/[,()%]/g, "");
    let q = db.from("vehicles").select("make,manufacturer_logo_slug").not("release_id", "is", null).not("vehicle_id", "in", HIDDEN_VEHICLES).not("manufacturer_logo_slug", "is", null).order("make").limit(1000);
    if (t) q = q.ilike("make", `%${t}%`);
    const { data } = await q;
    const seen = new Map<string, string>();
    for (const v of (data ?? []) as any[]) if (!seen.has(v.manufacturer_logo_slug)) seen.set(v.manufacturer_logo_slug, v.make);
    choices = [...seen].slice(0, 25).map(([slug, make]) => ({ name: clip(make, 100), value: slug }));
  } else if (i.data?.name === "car" || i.data?.name === "compare" || i.data?.name === "leaderboard") {
    let q = db.from("vehicles").select("vehicle_id,make,model").not("release_id", "is", null).not("vehicle_id", "in", HIDDEN_VEHICLES).order("make").order("model").limit(25); // officially shown only
    if (term) q = q.or(`model.ilike.%${term.replace(/[,()%]/g, "")}%,make.ilike.%${term.replace(/[,()%]/g, "")}%`);
    const { data } = await q;
    choices = (data ?? []).map((v: any) => ({ name: clip(`${v.make} ${v.model}`, 100), value: v.vehicle_id }));
  }
  return json({ type: 8, data: { choices } });
}

// ---------- feeds (package 2) ----------
const PERM_ADMIN = 1n << 3n, PERM_MANAGE_GUILD = 1n << 5n, PERM_CREATE_EVENTS = 1n << 44n; // creating scheduled events needs CREATE_EVENTS
const SOURCES: Record<string, string> = { crew: "Crew", host: "Host profile", public: "Public calendar", vehicles: "New vehicles", videos: "Videos & streams", gellhorn: "Gellhorn records" };
// Feeds without event options (no platform, type, server events, reminders).
const NO_EVENT_OPTIONS = new Set(["vehicles", "videos", "gellhorn"]);
const canManage = (i: any) => { const p = BigInt(i.member?.permissions ?? "0"); return (p & PERM_ADMIN) !== 0n || (p & PERM_MANAGE_GUILD) !== 0n; };
const discordId = (i: any): string => i.member?.user?.id ?? i.user?.id ?? "";
const api = (path: string, init: RequestInit = {}) => fetch(`https://discord.com/api/v10${path}`, {
  ...init, headers: { Authorization: `Bot ${DISCORD_BOT_TOKEN}`, "Content-Type": "application/json", ...(init.headers ?? {}) },
});

// Deferred ephemeral reply: answer Discord within 3 s, finish the work afterwards.
function deferEphemeral(i: any, work: () => Promise<{ content: string; components?: unknown[] }>) {
  bg((async () => {
    let out: { content: string; components?: unknown[] };
    try { out = await work(); } catch (e) { console.error(e); out = { content: "Something went wrong on our side. Please try again in a moment." }; }
    await fetch(`https://discord.com/api/v10/webhooks/${APP_ID}/${i.token}/messages/@original`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: out.content, components: out.components ?? [], allowed_mentions: { parse: [] } }),
    });
  })());
  return json({ type: 5, data: { flags: 64 } });
}

async function driverByDiscord(id: string) {
  if (!id) return null;
  const { data } = await db.from("drivers").select("driver_id,display_name").eq("discord_user_id", id).is("deleted_at", null).maybeSingle();
  return data as { driver_id: string; display_name: string } | null;
}
async function rolesOf(driverId: string) {
  const { data } = await db.from("hub_roles").select("role,crew_id").eq("driver_id", driverId);
  return (data ?? []) as { role: string; crew_id: string | null }[];
}
async function leaderCrews(driverId: string) {
  // Crew leaders and commissioners can set up the crew feed (DEC-0205).
  const ids = (await rolesOf(driverId)).filter((r) => (r.role === "crew_leader" || r.role === "crew_commissioner") && r.crew_id).map((r) => r.crew_id!);
  if (!ids.length) return [];
  const { data } = await db.from("crews").select("crew_id,name,tag").in("crew_id", ids).order("name");
  return (data ?? []) as { crew_id: string; name: string; tag: string }[];
}
const profileButton = row(linkButton("Create Your Driver Profile", `${SITE}/account/`));

function feedLabel(f: any, names: { crews: Record<string, string>; hosts: Record<string, string> }) {
  if (f.source === "vehicles") return "New vehicles";
  if (f.source === "videos") return "Videos & streams";
  if (f.source === "gellhorn") return f.crew_id ? `Gellhorn records · Crew: ${names.crews[f.crew_id] ?? "unknown crew"}` : "Gellhorn records · all drivers";
  const src = f.source === "crew" ? `Crew: ${names.crews[f.crew_id] ?? "unknown crew"}`
    : f.source === "host" ? `Host: ${names.hosts[f.host_driver_id] ?? "unknown host"}` : "Public calendar";
  const filters = [...(f.platforms ?? []).map((p: string) => PLATFORMS[p] ?? p), ...(f.event_types ?? []).map((t: string) => EVENT_TYPES[t] ?? t)];
  return filters.length ? `${src} · ${filters.join(" · ")}` : src;
}
async function feedsWithNames(guildId: string) {
  const { data } = await db.from("discord_feeds").select("*").eq("guild_id", guildId).order("created_at");
  const feeds = (data ?? []) as any[];
  const crewIds = [...new Set(feeds.map((f) => f.crew_id).filter(Boolean))];
  const hostIds = [...new Set(feeds.map((f) => f.host_driver_id).filter(Boolean))];
  const crews: Record<string, string> = {}, hosts: Record<string, string> = {};
  if (crewIds.length) for (const c of (await db.from("crews").select("crew_id,name,tag").in("crew_id", crewIds)).data ?? []) crews[c.crew_id] = `${c.name} [${c.tag}]`;
  if (hostIds.length) for (const d of (await db.from("drivers").select("driver_id,display_name").in("driver_id", hostIds)).data ?? []) hosts[d.driver_id] = d.display_name;
  return { feeds, names: { crews, hosts } };
}
const optionsLine = (f: any) => f.source === "gellhorn" ? `Track, class and car records with a checked video${f.crew_id ? ", set by this crew's members" : ""}.`
  : f.source === "videos" ? "New videos from GTA and car channels we picked." : f.source === "vehicles" ? "One post per new vehicle, a summary when several arrive at once" : [
  `Server events: ${f.native_events ? "on" : "off"}`,
  `Reminders: ${REMINDERS[f.reminders] ?? f.reminders}`,
  ...(f.reminders !== "off" ? [`Mentions: ${f.mention_attendees ? "on" : "off"}`] : []),
].join(" · ");

async function cmdLeonida(i: any) {
  if (!i.guild_id) return ephemeral("This command only works on a server.");
  if (!canManage(i)) return ephemeral("Only members with the “Manage Server” permission can set up Leonida Racing feeds.");
  switch (subPath(i)) {
    case "feed events": return deferEphemeral(i, () => feedAdd(i));
    case "feed vehicles": return deferEphemeral(i, () => feedAdd(i, "vehicles"));
    case "feed videos": return deferEphemeral(i, () => feedAdd(i, "videos"));
    case "feed gellhorn": return deferEphemeral(i, () => feedAdd(i, "gellhorn"));
    case "feed list": return deferEphemeral(i, () => feedList(i));
    case "feed edit": return deferEphemeral(i, () => feedEdit(i));
    case "feed remove": return deferEphemeral(i, () => feedRemove(i));
  }
  return ephemeral("This action isn't available yet.");
}

async function feedAdd(i: any, forceSource?: string) {
  const channelId = String(opt(i, "channel") ?? "");
  const source = forceSource ?? String(opt(i, "source") ?? "");
  const platform = opt(i, "platform") as string | undefined;
  const eventType = opt(i, "event_type") as string | undefined;
  const nativeEvents = opt(i, "add_to_server_events") === true;
  const reminders = (opt(i, "reminders") as string | undefined) ?? "off";
  const mention = opt(i, "mention_attendees") === true;
  const who = discordId(i);

  const { count } = await db.from("discord_feeds").select("feed_id", { count: "exact", head: true }).eq("guild_id", i.guild_id);
  if ((count ?? 0) >= MAX_FEEDS_PER_SERVER) return { content: `This server already has ${MAX_FEEDS_PER_SERVER} feeds. Remove one with /leonida feed remove first.` };

  const row_: Record<string, unknown> = {
    guild_id: i.guild_id, channel_id: channelId, source,
    platforms: platform ? [platform] : null, event_types: eventType ? [eventType] : null,
    native_events: nativeEvents, reminders, mention_attendees: mention, created_by_discord_id: who,
  };
  let srcText = "the public calendar";
  const notes: string[] = [];
  if (source === "vehicles" || source === "videos") {
    if (platform || eventType || nativeEvents || reminders !== "off" || mention) notes.push("Event options don't apply to this feed and were ignored.");
    Object.assign(row_, { platforms: null, event_types: null, native_events: false, reminders: "off", mention_attendees: false });
    srcText = source === "videos" ? "new videos and live streams" : "new vehicles";
  } else if (source === "gellhorn") {
    // DEC-0206: all records, or only those of one crew's members (crew leaders / commissioners only)
    Object.assign(row_, { platforms: null, event_types: null, native_events: false, reminders: "off", mention_attendees: false });
    srcText = "new Gellhorn lap records";
    if ((opt(i, "records") ?? "all") === "crew") {
      const driver = await driverByDiscord(who);
      if (!driver) return { content: "To follow your crew's records, link this Discord account to a Leonida Racing driver profile first.", components: [profileButton] };
      const crews = await leaderCrews(driver.driver_id);
      if (!crews.length) return { content: "Only crew leaders and commissioners on Leonida Racing can add a crew records feed. Pick “All records” instead, or apply as crew leader on the website.", components: [row(linkButton("Apply as Crew Leader", `${SITE}/account/crew/`))] };
      const picked = opt(i, "crew") as string | undefined;
      const crew = picked ? crews.find((c) => c.crew_id === picked) : crews.length === 1 ? crews[0] : undefined;
      if (!crew) return { content: picked ? "You're not the leader or a commissioner of that crew on Leonida Racing." : "You lead or co-run more than one crew. Pick one with the crew option." };
      row_.crew_id = crew.crew_id; row_.created_by_driver_id = driver.driver_id;
      srcText = `new Gellhorn lap records by ${crew.name} [${crew.tag}]`;
    }
  } else if (source === "public") {
    if (!platform) return { content: "Please choose a platform for the public calendar, so the channel only gets events you can join." };
  } else {
    const driver = await driverByDiscord(who);
    if (!driver) return { content: "To post your own events, link this Discord account to a Leonida Racing driver profile first.", components: [profileButton] };
    row_.created_by_driver_id = driver.driver_id;
    if (source === "crew") {
      const crews = await leaderCrews(driver.driver_id);
      if (!crews.length) return { content: "You need to be a crew leader or commissioner on Leonida Racing to add a crew feed. You can apply on the website; a moderator reviews it.", components: [row(linkButton("Apply as Crew Leader", `${SITE}/account/crew/`))] };
      const picked = opt(i, "crew") as string | undefined;
      const crew = picked ? crews.find((c) => c.crew_id === picked) : crews.length === 1 ? crews[0] : undefined;
      if (!crew) return { content: picked ? "You're not the leader or a commissioner of that crew on Leonida Racing." : "You lead or co-run more than one crew. Pick one with the crew option." };
      row_.crew_id = crew.crew_id; srcText = `${crew.name} [${crew.tag}]`;
      notes.push("Crew-only events of this crew appear in this channel too. Everyone who can see this channel can read them."); // DEC-0205, text Fausto 10.11.
      if (nativeEvents) notes.push("Server events can be seen by everyone on this server, including crew-only ones."); // external events, privacy_level 2 = whole server
    } else if (source === "host") {
      if (!(await rolesOf(driver.driver_id)).some((r) => r.role === "event_host")) return { content: "You need the Event Host role on Leonida Racing to add a host feed. You get it with your first approved event.", components: [row(linkButton("Create an event", `${SITE}/account/events/`))] };
      row_.host_driver_id = driver.driver_id; srcText = `events hosted by ${driver.display_name}`;
    } else return { content: "Unknown source." };
  }

  // Can the bot post there? Test with the confirmation message itself.
  const filters = [platform && PLATFORMS[platform], eventType && EVENT_TYPES[eventType]].filter(Boolean).join(" · ");
  const post = await api(`/channels/${channelId}/messages`, { method: "POST", body: JSON.stringify({
    allowed_mentions: { parse: [] },
    embeds: [{ color: ORANGE, description: source === "videos" ? "This channel now gets new videos picked by Leonida Racing." : NO_EVENT_OPTIONS.has(source) ? `This channel now receives **${srcText}** via Leonida Racing.` : `This channel now receives events from **${srcText}**${filters ? ` (${filters})` : ""} via Leonida Racing.`, footer: { text: "Leonida Racing · leonidaracing.com" } }],
  }) });
  if (!post.ok) {
    console.log("feed add test post", post.status, await post.text());
    return { content: `I can't post in <#${channelId}>. Give Leonida Racing “View Channel”, “Send Messages” and “Embed Links” there, then try again.` };
  }
  const { error } = await db.from("discord_feeds").insert(row_);
  if (error) {
    // Not saved -> take the confirmation post back, so the channel doesn't announce a feed that doesn't exist (Codex 02.11.)
    try { const m = await post.clone().json(); if (m?.id) await api(`/channels/${channelId}/messages/${m.id}`, { method: "DELETE" }); } catch { /* best effort */ }
    if (error.code === "23505") return { content: `<#${channelId}> already has this feed.` };
    throw error;
  }
  if (!NO_EVENT_OPTIONS.has(source) && nativeEvents && (BigInt(i.app_permissions ?? "0") & PERM_CREATE_EVENTS) === 0n) notes.push("Adding to server events is switched on, but Leonida Racing doesn't have the “Create Events” permission yet. Until it does, only the posts in the channel will appear.");
  if (!NO_EVENT_OPTIONS.has(source) && mention && reminders === "off") notes.push("Mentions only apply to reminders, which are off for this feed.");
  return { content: [`Feed added: <#${channelId}> · ${srcText}${!NO_EVENT_OPTIONS.has(source) && filters ? ` · ${filters}` : ""}.`, ...notes].join("\n"), components: [row(linkButton("Bot guide", BOT_GUIDE))] };
}

async function feedList(i: any) {
  const { feeds, names } = await feedsWithNames(i.guild_id);
  if (!feeds.length) return { content: "No feeds on this server yet. Start with /leonida feed." };
  const lines = feeds.map((f, n) => `**${n + 1}.** <#${f.channel_id}> · ${feedLabel(f, names)}\n${optionsLine(f)}${f.last_error ? `\n⚠️ Last problem: ${clip(f.last_error, 150)}` : ""}`);
  return { content: clip(lines.join("\n\n"), 1900) };
}

async function feedOfGuild(i: any) {
  const id = String(opt(i, "feed") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const { data } = await db.from("discord_feeds").select("*").eq("feed_id", id).eq("guild_id", i.guild_id).maybeSingle();
  return data as any;
}
async function feedEdit(i: any) {
  const f = await feedOfGuild(i);
  if (!f) return { content: "I couldn't find that feed on this server. Pick one from the suggestions while typing." };
  if (NO_EVENT_OPTIONS.has(f.source)) return { content: "This feed has no options to change." };
  const patch: Record<string, unknown> = {};
  for (const [o, col] of [["add_to_server_events", "native_events"], ["reminders", "reminders"], ["mention_attendees", "mention_attendees"]]) { const v = opt(i, o); if (v !== undefined) patch[col] = v; }
  if (!Object.keys(patch).length) return { content: "Nothing to change. Pick at least one option." };
  patch.updated_at = new Date().toISOString();
  const { data: upd, error } = await db.from("discord_feeds").update(patch).eq("feed_id", f.feed_id).select("*").single();
  if (error) throw error;
  const { names } = await feedsWithNames(i.guild_id);
  const notes: string[] = [];
  if (upd.native_events && (BigInt(i.app_permissions ?? "0") & PERM_CREATE_EVENTS) === 0n) notes.push("Leonida Racing doesn't have the “Create Events” permission yet, so nothing will be added to your server events until it does.");
  return { content: [`Feed updated: <#${upd.channel_id}> · ${feedLabel(upd, names)}\n${optionsLine(upd)}`, ...notes].join("\n") };
}
async function feedRemove(i: any) {
  const f = await feedOfGuild(i);
  if (!f) return { content: "I couldn't find that feed on this server. Pick one from the suggestions while typing." };
  const { names } = await feedsWithNames(i.guild_id);
  // Remove the server events this feed created; posted cards stay in the channel.
  const { data: refs } = await db.from("discord_messages").select("scheduled_event_id").eq("feed_id", f.feed_id).not("scheduled_event_id", "is", null);
  for (const r of refs ?? []) if (r.scheduled_event_id !== "removed") await api(`/guilds/${i.guild_id}/scheduled-events/${r.scheduled_event_id}`, { method: "DELETE" });
  const { error } = await db.from("discord_feeds").delete().eq("feed_id", f.feed_id);
  if (error) throw error;
  return { content: `Feed removed: <#${f.channel_id}> · ${feedLabel(f, names)}. Posts already in the channel stay there.` };
}

async function feedAutocomplete(i: any) {
  const focused = leafOpts(i).find((o: any) => o.focused);
  const term = String(focused?.value ?? "").trim().toLowerCase();
  let choices: { name: string; value: string }[] = [];
  if (focused?.name === "crew") {
    const driver = await driverByDiscord(discordId(i));
    if (driver) choices = (await leaderCrews(driver.driver_id)).map((c) => ({ name: `${c.name} [${c.tag}]`, value: c.crew_id }));
  } else if (focused?.name === "feed" && i.guild_id && canManage(i)) {
    const [{ feeds, names }, ch] = await Promise.all([feedsWithNames(i.guild_id), api(`/guilds/${i.guild_id}/channels`).then((r) => r.ok ? r.json() : []).catch(() => [])]);
    const chName: Record<string, string> = {};
    for (const c of ch as any[]) chName[c.id] = c.name;
    choices = feeds.map((f) => ({ name: clip(`#${chName[f.channel_id] ?? f.channel_id} · ${feedLabel(f, names)}`, 100), value: f.feed_id }));
  }
  if (term) choices = choices.filter((c) => c.name.toLowerCase().includes(term));
  return json({ type: 8, data: { choices: choices.slice(0, 25) } });
}

// ---------- I'm in / Withdraw buttons (package 4) ----------
// custom_id "rsvp:in:<event_id>" / "rsvp:out:<event_id>" on the cards posted by
// discord-dispatch. Same rules as the website via rpc discord_rsvp. The card's
// "Going" count is refreshed by discord-dispatch within about a minute.
async function rsvpButton(i: any) {
  const [, action, eventId] = String(i.data?.custom_id ?? "").split(":");
  if (!/^[0-9a-f-]{36}$/.test(eventId ?? "")) return ephemeral("This button doesn't work anymore.");
  const { data, error } = await db.rpc("discord_rsvp", { p_event: eventId, p_discord_id: discordId(i), p_going: action === "in" });
  if (error) throw error;
  const r = data as any;
  const count = r.max ? `${r.going} / ${r.max}` : `${r.going}`;
  // Ways to reach the host (Fausto 2026-10-04): Discord invite and/or PSN profile page
  // (friend request straight from the PlayStation app or browser).
  const reach: unknown[] = [];
  if (r.discord_url) reach.push(linkButton("Host Discord", r.discord_url));
  if (r.host_name) reach.push(linkButton("Host PSN Profile", `https://profile.playstation.com/${encodeURIComponent(r.host_name)}`));
  reach.push(linkButton("Details", `${SITE}/community/events/#event-${eventId}`));
  const hostRow = [row(...reach)];
  const psn = r.host_name ? ` Host on PSN: **${r.host_name}** (send a friend request via the button below).` : "";
  // Seasons (RS-0095 part 2): the buttons stand for the whole season. COPY STATUS: Claude placeholders.
  if (r.season) {
    const t = String(r.title ?? "").replace(/ \(whole season\)$/, "");
    switch (r.status) {
      case "no_profile": return ephemeral("To join, create your Leonida Racing driver profile first. It uses this Discord account, so it only takes seconds. Then press \u201cJoin championship\u201d again.", [profileButton]);
      case "in": return ephemeral(`You're in for the whole championship of **${t}** \u2014 every round, ${count} drivers.${psn}${r.discord_url ? " Join the host's Discord for the lobby invites." : ""}`, hostRow);
      case "already": return ephemeral(`You're already in for the championship of **${t}** (${count} drivers).${psn}`, hostRow);
      case "out": return ephemeral(`You left the championship of **${t}**. You're no longer signed up for its rounds.`);
      case "not_in": return ephemeral(`You weren't signed up for the championship of **${t}**.`);
      case "full": return ephemeral(`Sorry, the championship of **${t}** is full (${count}).`);
      case "closed": return ephemeral(`Sign-ups for the championship of **${t}** are closed.`);
      case "cancelled": return ephemeral(`This round of **${t}** has been cancelled. You can still join the championship on the next round's card.`);
      case "past": return ephemeral(`The championship of **${t}** is already over.`);
      case "members_only": return ephemeral(`The championship of **${t}** is for crew members only. Join the crew on Leonida Racing to sign up.`); // no host contacts for non-members (Fausto 10.11.)
      case "blocked": return ephemeral(`You can't join the championship of **${t}**.`);
      case "not_found": return ephemeral("This championship isn't open for sign-ups.");
    }
  }
  switch (r.status) {
    case "no_profile": return ephemeral("To sign up, create your Leonida Racing driver profile first. It uses this Discord account, so it only takes seconds. Then press \u201cI'm in\u201d again.", [profileButton]);
    case "not_found": return ephemeral("This event isn't available anymore.");
    case "in": return ephemeral(`You're in for **${r.title}** \u2014 ${count} going.${psn}${r.discord_url ? " Join the host's Discord for the lobby invite." : ""}`, hostRow);
    case "already": return ephemeral(`You're already in for **${r.title}** (${count} going).${psn}`, hostRow);
    case "out": return ephemeral(`You're no longer signed up for **${r.title}**.`);
    case "not_in": return ephemeral(`You weren't signed up for **${r.title}**.`);
    case "full": return ephemeral(`Sorry, **${r.title}** is full (${count}).`);
    case "closed": return ephemeral(`Sign-ups for **${r.title}** are closed.`);
    case "cancelled": return ephemeral(`**${r.title}** has been cancelled.`);
    case "past": return ephemeral(`**${r.title}** is already over.`);
    // DEC-0205 / RS-0098. COPY final 10.11.2026 (Codex review + Fausto).
    case "members_only": return ephemeral(`**${r.title}** is for crew members only. Join the crew on Leonida Racing to sign up.`); // no host contacts for non-members (Fausto 10.11.)
    case "blocked": return ephemeral(`You can't sign up for **${r.title}**.`);
  }
  return ephemeral("This action isn't available yet.");
}

// ---------- /ping ----------
async function cmdPing(i: any) {
  if (!OFFICIAL_GUILD || i.guild_id !== OFFICIAL_GUILD) return ephemeral("This one only works on the Leonida Racing server.");
  const { data: ids } = await db.from("discord_bot_state").select("value").eq("key", "role_ids").maybeSingle();
  let hostRole = ""; try { hostRole = JSON.parse(ids?.value ?? "{}").event_host ?? ""; } catch { /* none */ }
  const roles: string[] = i.member?.roles ?? [];
  if (!hostRole || !roles.includes(hostRole)) return ephemeral("This one is for Verified Event Hosts. You get the role with your first approved event on Leonida Racing: My Account \u2192 Events.");
  if (!PING_CHANNELS.includes(i.channel_id)) return ephemeral("Use /ping in #events or #playlists to reach your crowd.");
  const t = PING_TARGETS[String(opt(i, "audience") ?? "")];
  const text = String(opt(i, "message") ?? "").trim();
  if (!t || !text) return ephemeral("Pick who to ping and add a short message.");
  const key = `ping_last:${discordId(i)}`;
  const { data: last } = await db.from("discord_bot_state").select("value").eq("key", key).maybeSingle();
  const lastAt = last ? Number(last.value) : 0;
  if (Date.now() - lastAt < PING_COOLDOWN_MS) return ephemeral(`Easy on the horn. You can ping again <t:${Math.floor((lastAt + PING_COOLDOWN_MS) / 1000)}:R>.`);
  await db.from("discord_bot_state").upsert({ key, value: String(Date.now()), updated_at: new Date().toISOString() });
  // Public reply: Discord shows "<host> used /ping" above it. Only the chosen role is pinged.
  return json({ type: 4, data: { content: clip(`<@&${t.role}> ${text}`, 2000), allowed_mentions: { parse: [], roles: [t.role] } } });
}

// ---------- LFG (DEC-0111) ----------
const LFG_CHANNEL = "1560406598512418920", LFG_CATEGORY = "1557675799585234944", LFG_ROLE = "1560309891086811157";
const LFG_MAX = 3;
const LFG_ACTIVITIES: Record<string, { label: string; emoji: string }> = {
  race: { label: "Race", emoji: "\u{1F3C1}" }, playlist: { label: "Playlist", emoji: "\u{1F4CB}" }, "car-meet": { label: "Car Meet", emoji: "\u{1F697}" },
  cruise: { label: "Cruise", emoji: "\u{1F6E3}\ufe0f" }, photo: { label: "Photo Session", emoji: "\u{1F4F8}" }, job: { label: "Job", emoji: "\u{1F4BC}" },
};
const LFG_PLAYERS: Record<string, string> = { "2-4": "2\u20134 players", "5-8": "5\u20138 players", "9+": "9+ players" };
const PERM_MANAGE_CHANNELS = 1n << 4n, PERM_MANAGE_MESSAGES = 1n << 13n;
const isMod = (i: any) => { const p = BigInt(i.member?.permissions ?? "0"); return (p & (PERM_ADMIN | PERM_MANAGE_GUILD | PERM_MANAGE_CHANNELS | PERM_MANAGE_MESSAGES)) !== 0n; };
async function lfgCard(l: any) {
  const a = LFG_ACTIVITIES[l.activity] ?? { label: l.activity, emoji: "" };
  const host = await driverByDiscord(l.host_discord_id);
  const { data: psn } = host ? await db.from("drivers").select("psn_name").eq("driver_id", host.driver_id).maybeSingle() : { data: null };
  const people: string[] = l.participants ?? [];
  const voiceUrl = `https://discord.com/channels/${l.guild_id}/${l.voice_channel_id}`;
  return {
    content: "", allowed_mentions: { parse: [] },
    embeds: [{
      title: `${a.emoji} ${a.label} \u00b7 looking for ${LFG_PLAYERS[l.players] ?? l.players}`, color: ORANGE,
      description: `Hop in ${l.voice_channel_id ? `<#${l.voice_channel_id}>` : "the voice"} and say hi.\nEnds <t:${unix(l.expires_at)}:R>.`,
      fields: [
        { name: "Host", value: `<@${l.host_discord_id}>${psn?.psn_name ? `\nPSN: ${psn.psn_name}` : ""}`, inline: true },
        { name: `In (${people.length})`, value: clip(people.map((u) => `<@${u}>`).join(" ") || "\u2014", 1000), inline: true },
      ],
      footer: { text: `Leonida Racing \u00b7 LFG ${l.slot} of ${LFG_MAX}` },
    }],
    components: [row(
      { type: 2, style: 3, label: "Join", custom_id: `lfg:join:${l.lfg_id}` },
      { type: 2, style: 2, label: "Leave", custom_id: `lfg:leave:${l.lfg_id}` },
      ...(l.voice_channel_id ? [linkButton("Open voice", voiceUrl)] : []),
      { type: 2, style: 4, label: "Close", custom_id: `lfg:close:${l.lfg_id}` },
    )],
  };
}
const lfgEndingCard = (l: any) => ({
  content: "", allowed_mentions: { parse: [] }, components: [],
  embeds: [{ title: `${LFG_ACTIVITIES[l.activity]?.label ?? l.activity} \u00b7 wrapping up`, color: 0x55556a, description: "This search is closing. The voice disappears in a minute." }],
});
const lfgActivityMenu = () => [{ type: 1, components: [{ type: 3, custom_id: "lfg:act", placeholder: "What are you up for?",
  options: Object.entries(LFG_ACTIVITIES).map(([value, a]) => ({ label: a.label, value })) }] }];
async function lfgComponent(i: any) {
  if (!OFFICIAL_GUILD || i.guild_id !== OFFICIAL_GUILD) return ephemeral("LFG only works on the Leonida Racing server.");
  const [, action, arg] = String(i.data?.custom_id ?? "").split(":");
  const uid = discordId(i);
  if (action === "new") {
    if (!(await driverByDiscord(uid))) return ephemeral("Starting a search needs a Leonida Racing account (log in with Discord, it only takes seconds). Joining others works without.", [profileButton]);
    const { data: own } = await db.from("discord_lfg").select("lfg_id").eq("host_discord_id", uid).maybeSingle();
    if (own) return ephemeral("You already have a search running. Close it first, then start a new one.");
    const { count } = await db.from("discord_lfg").select("lfg_id", { count: "exact", head: true }).eq("guild_id", i.guild_id);
    if ((count ?? 0) >= LFG_MAX) return ephemeral(`All ${LFG_MAX} LFG slots are taken right now. Jump into one of them, or check back soon.`);
    return reply({ content: "What are you up for? You start right away, the search runs for 3 hours.", flags: 64, components: lfgActivityMenu() });
  }
  if (action === "act") {
    const act = String(i.data?.values?.[0] ?? "");
    if (!LFG_ACTIVITIES[act]) return json({ type: 7, data: { content: "Pick an activity.", components: lfgActivityMenu() } });
    return json({ type: 7, data: { content: `**${LFG_ACTIVITIES[act].label}**. How many players are you looking for?`, components: [{ type: 1, components: [{ type: 3, custom_id: `lfg:ply:${act}`, placeholder: "Players",
      options: Object.entries(LFG_PLAYERS).map(([value, label]) => ({ label, value })) }] }] } });
  }
  if (action === "ply") return lfgCreate(i, arg, String(i.data?.values?.[0] ?? ""));
  const id = arg ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return ephemeral("This button doesn't work anymore.");
  if (action === "close") {
    const { data: l } = await db.from("discord_lfg").select("*").eq("lfg_id", id).maybeSingle();
    if (!l || l.closing) return ephemeral("This search is already over.");
    if (l.host_discord_id !== uid && !isMod(i)) return ephemeral("Only the host or a moderator can close this search.");
    await db.from("discord_lfg").update({ expires_at: new Date().toISOString() }).eq("lfg_id", id);
    return json({ type: 7, data: lfgEndingCard(l) });
  }
  if (action === "join" || action === "leave") {
    const { data: r, error } = await db.rpc("discord_lfg_join", { p_lfg: id, p_user: uid, p_join: action === "join" });
    if (error) throw error;
    const st = (r as any).status;
    if (st === "gone") return ephemeral("This search is already over.");
    if (st === "already") return ephemeral("You're already in. See you in the voice.");
    if (st === "not_in") return ephemeral("You weren't in this one.");
    if (st === "ended") return json({ type: 7, data: lfgEndingCard(r) });
    return json({ type: 7, data: await lfgCard(r) });
  }
  return ephemeral("This button doesn't work anymore.");
}
function lfgCreate(i: any, act: string, players: string) {
  const uid = discordId(i);
  const done = (content: string, components: unknown[] = []) => fetch(`https://discord.com/api/v10/webhooks/${APP_ID}/${i.token}/messages/@original`, {
    method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content, components, allowed_mentions: { parse: [] } }) });
  bg((async () => {
    if (!LFG_ACTIVITIES[act] || !LFG_PLAYERS[players]) return void await done("Something was missing. Hit Find Players again.");
    if (!(await driverByDiscord(uid))) return void await done("Starting a search needs a Leonida Racing account.", [profileButton]);
    const { data: c, error } = await db.rpc("discord_lfg_create", { p_guild: i.guild_id, p_channel: LFG_CHANNEL, p_host: uid, p_activity: act, p_players: players, p_max: LFG_MAX });
    if (error) throw error;
    const res = c as any;
    if (res.status === "own") return void await done("You already have a search running. Close it first, then start a new one.");
    if (res.status === "limit") return void await done(`All ${LFG_MAX} LFG slots just filled up. Jump into one of them, or try again soon.`);
    const fail = async (what: string, r: Response) => {
      console.log("lfg create failed", what, r.status, await r.text());
      await db.from("discord_lfg").delete().eq("lfg_id", res.lfg_id);
      await done("Couldn't set up your lobby. Please try again in a moment.");
    };
    const v = await api(`/guilds/${i.guild_id}/channels`, { method: "POST", headers: { "X-Audit-Log-Reason": "LFG" }, body: JSON.stringify({
      name: `\u{1F3AE} LFG ${res.slot} \u00b7 ${LFG_ACTIVITIES[act].label}`, type: 2, parent_id: LFG_CATEGORY }) });
    if (!v.ok) return void await fail("voice", v);
    const voice = (await v.json()).id;
    const { data: l } = await db.from("discord_lfg").update({ voice_channel_id: voice }).eq("lfg_id", res.lfg_id).select("*").single();
    const card = await lfgCard(l);
    const m = await api(`/channels/${LFG_CHANNEL}/messages`, { method: "POST", body: JSON.stringify({ ...card, content: `<@&${LFG_ROLE}>`, allowed_mentions: { parse: [], roles: [LFG_ROLE] } }) });
    if (!m.ok) { await api(`/channels/${voice}`, { method: "DELETE" }); return void await fail("card", m); }
    await db.from("discord_lfg").update({ message_id: (await m.json()).id }).eq("lfg_id", res.lfg_id);
    await done(`You're live. Your voice: <#${voice}>. People who hit Join show up on the card.`, [row(linkButton("Open voice", `https://discord.com/channels/${i.guild_id}/${voice}`))]);
  })().catch(async (e) => { console.error("lfg", e); await done("Something went wrong on our side. Please try again in a moment."); }));
  return json({ type: 6 });
}

// ---------- role picker ----------
function rolePicker(i: any) {
  if (!OFFICIAL_GUILD || i.guild_id !== OFFICIAL_GUILD) return ephemeral("This menu only works on the Leonida Racing server.");
  const group = String(i.data?.custom_id ?? "").slice("roles:".length);
  const allowed = ROLE_GROUPS[group];
  if (!allowed) return ephemeral("This menu doesn't work anymore.");
  const picked: string[] = (i.data?.values ?? []).filter((v: string) => allowed.includes(v));
  const has: string[] = i.member?.roles ?? [];
  const add = picked.filter((r) => !has.includes(r));
  const remove = allowed.filter((r) => has.includes(r) && !picked.includes(r));
  const uid = discordId(i);
  return deferEphemeral(i, async () => {
    const { data: g } = await api(`/guilds/${OFFICIAL_GUILD}/roles`).then(async (r) => ({ data: r.ok ? await r.json() : [] }));
    const name = (id: string) => (g as any[]).find((x) => x.id === id)?.name ?? "role";
    const failed: string[] = [];
    for (const r of add) { const res = await api(`/guilds/${OFFICIAL_GUILD}/members/${uid}/roles/${r}`, { method: "PUT", headers: { "X-Audit-Log-Reason": "Role picker" } }); if (!res.ok) failed.push(name(r)); }
    for (const r of remove) { const res = await api(`/guilds/${OFFICIAL_GUILD}/members/${uid}/roles/${r}`, { method: "DELETE", headers: { "X-Audit-Log-Reason": "Role picker" } }); if (!res.ok) failed.push(name(r)); }
    if (failed.length) console.log("role picker failed", group, failed);
    if (!add.length && !remove.length) return { content: "Nothing changed – you already had exactly that." };
    const parts = [add.length ? `Added: ${add.map(name).join(", ")}` : "", remove.length ? `Removed: ${remove.map(name).join(", ")}` : ""].filter(Boolean);
    return { content: failed.length ? `Some roles didn't stick (${failed.join(", ")}). Try again in a moment.` : `Done. ${parts.join(" · ")}` };
  });
}

// ---------- entry ----------
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Leonida Racing Discord bot", { status: 200 });
  const body = await req.text();
  if (!(await verify(req, body))) return new Response("invalid request signature", { status: 401 });
  const i = JSON.parse(body);

  // Discord Webhook Events (Fausto 09.12.2026): same endpoint, set under Developer Portal > Webhooks.
  // type 0 = webhook PING, type 1 + event = an event. Interactions never use type 0 and never carry "event".
  if (i.type === 0) return new Response(null, { status: 204 });
  if (i.type === 1 && i.event) { bg(onWebhookEvent(i.event)); return new Response(null, { status: 204 }); }

  if (i.type === 1) { // PING (Discord verifies the endpoint) -> also refresh the command list
    bg(registerCommands());
    return json({ type: 1 });
  }
  if (!commandsChecked) { commandsChecked = true; bg(registerCommandsIfChanged()); }
  try {
    if (i.type === 4) return i.data?.name === "leonida" ? await feedAutocomplete(i) : await autocomplete(i);
    if (i.type === 3 && String(i.data?.custom_id ?? "").startsWith("rsvp:")) return await rsvpButton(i);
    if (i.type === 3 && String(i.data?.custom_id ?? "").startsWith("roles:")) return rolePicker(i);
    if (i.type === 3 && String(i.data?.custom_id ?? "").startsWith("lfg:")) return await lfgComponent(i);
    if (i.type === 3 && String(i.data?.custom_id ?? "").startsWith("rate:")) return await rateSelect(i);
    if (i.type === 5 && String(i.data?.custom_id ?? "").startsWith("evedit:")) return await submitEditEvent(i);
    if (i.type === 3 && String(i.data?.custom_id ?? "").startsWith("evbtn:")) return await editButton(i);
    if (i.type === 2) {
      switch (i.data?.name) {
        case "events": return await cmdEvents(i);
        case "event": return await cmdEvent(i);
        case "car": return await cmdCar(i);
        case "compare": return await cmdCompare(i);
        case "crew": return await cmdCrew(i);
        case "leaderboard": return deferPublic(i, () => cmdLeaderboard(i));
        case "create-event": return cmdCreateEvent();
        case "edit-event": return await cmdEditEvent(i);
        case "help": return cmdHelp(i);
        case "leonida": return await cmdLeonida(i);
        case "ping": return await cmdPing(i);
        case "license": return cmdLicense(i);
        case "license-for": return cmdLicense(i, true);
      }
    }
    return ephemeral("This action isn't available yet.");
  } catch (err) {
    console.error(err);
    return ephemeral("Something went wrong on our side. Please try again in a moment.");
  }
});

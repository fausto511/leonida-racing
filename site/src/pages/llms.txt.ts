// llms.txt (llmstxt.org): a plain-text summary for AI assistants and
// answer engines (DEC-0082). Only facts that are true on the site today --
// Section names Cars/Community instead of The Garage/The Hub (04.11.2026, DEC-0088/0114; Claude, Codex review pending).
// intro, status and Garage/Calendar/Tracks lines = approved Codex copy (2026-10-01);
// update it when sections change. Map, standouts, rankings, seasons, lap analyzer, guide sub-pages and Labs tests added 22.12.2026 (Claude, Fausto OK). URLs follow `site` + `base`.
import type { APIRoute } from 'astro';
import { SITE_NAME, FREE_PROMISE } from '../data/site';
import { isLaunched } from '../data/launch';
// Free account section: Claude 15.11.2026 (RS-0127), Codex review applied 16.11.

// Status paragraph switches with the first build after launch (Fausto 18.11.2026).
const launched = isLaunched();
const STATUS = launched
  ? 'Status: GTA VI was released on November 19, 2026. Leonida Racing adds top speeds, Gellhorn lap times and costs to register as they are measured in the game, each with its source. GTA VI has no car dealers: cars are stolen and registered. Lap times are reviewed by moderators before they are published.'
  : `Status: GTA VI is scheduled for release on November 19, 2026. Leonida Racing is live before the game: current leaderboard entries, lap data, crews, and events marked as samples are demonstration content. GTA VI Time Attack is planned to accept real submissions from launch day, and its rules will be tested against the released game. Vehicles known only from unofficial pre-release material are marked "Not officially revealed" and excluded from search indexing. Users can already create crews and schedule community events in the Community section.`;

export const GET: APIRoute = ({ site }) => {
  const base = import.meta.env.BASE_URL;
  const u = (p: string) => new URL(`${base}${p}`, site).href;
  const body = `# ${SITE_NAME}

> Leonida Racing is an independent Grand Theft Auto VI (GTA 6) racing database and community. Cars covers GTA VI vehicles, classes, release information, first appearances, and real-life inspirations. Time Attack brings proof-based lap-time leaderboards to Gellhorn International Raceway. Community connects racers through crews and community events. Leonida Racing is not affiliated with Rockstar Games or Take-Two Interactive.

${STATUS}

## Cars

- [Cars](${u('cars/')}): browse GTA VI vehicles by class and manufacturer, with seats, drivetrain (carried over from GTA V), release details, first appearance, and primary real-life inspiration; costs to register, tested top speeds, and lap data ${launched ? 'are added as they are measured' : 'follow after launch'}
- [How we measure](${u('cars/how-we-measure/')}): where the car data comes from: cost to register, sell value with body condition, stats and ratings, read in the game on a PS5 with the current game version
- Standout vehicles: one-off variants of regular cars (custom liveries, often pre-tuned). Each has its own page below its base car, e.g. [Andrew Node's Thrax](${u('cars/vehicles/truffade-thrax/andrew-nodes-thrax/')}), with where to find it, what you need to get it, pre-tuned stats and ratings
- [Rankings](${u('cars/rankings/fastest/')}): GTA VI cars ranked by speed, acceleration, handling, road rating and off-road rating, overall and per class
- [Stats chart](${u('cars/rankings/stats-chart/')}): every car plotted on two stats of your choice, filterable by class
- [Real-life cars](${u('cars/real-life-cars/')}): every GTA VI car next to the real car it is based on
- [Compare](${u('cars/compare/')}): up to four cars side by side

## Map

- [Leonida Map](${u('map/')}): interactive GTA VI map for drivers: standout vehicles and hidden variants, mod shops, race venues, garages, Pay 'n' Spray, gas stations, stunt jumps and collectibles such as No Flusher tags, with search and filters; ?m=<marker> opens one marker, ?c=<category> shows one category

## Time Attack

- [Gellhorn Time Trial leaderboard](${u('time-attack/gellhorn-international-raceway/')}): Time Attack on the Gellhorn Raceway Time Trial, with the track record and the leaderboard, filterable by vehicle, driver or crew, and by verification level
- [How It Works](${u('time-attack/how-it-works/')}): how to submit a lap (screenshot or full lap video), review, video verification and the rules
- [Seasons](${u('time-attack/seasons/')}): two-week Time Attack seasons at Gellhorn, one vehicle class per season, with a class champion
- [Trophies](${u('trophies/')}): every Leonida Racing trophy and how to earn it, for Gellhorn laps, records, seasons, garage and crew
- [Lap Analyzer](${u('time-attack/lap-analyzer/')}): compares your Gellhorn Time Trial video sector by sector with a top reference lap, in the browser, nothing is uploaded

## Community

- [Community](${u('community/')}): GTA VI racing community overview
- [Event Calendar](${u('community/events/')}): GTA VI races, league rounds, community playlists, and car meets, with start times shown in each visitor’s local time zone
- [Crews](${u('community/crews/')}): racing crews and car meet communities
- [Tracks](${u('community/tracks/')}): planned directory for GTA VI community race jobs, with creator submissions, moderation, and filters once compatible creation tools are available

## Free account

- [Features](${u('features/')}): everything a free account does. ${FREE_PROMISE} Login with Discord (no new password; joins the Discord server). Private garage (cars you own, wishlist, collection by class and manufacturer), car ratings, Time Attack lap submissions (results screenshot or full lap video) with moderator review, personal records and submissions, up to five crews with an active crew tag, crew leader and track creator applications, direct event submissions with moderator review, event sign-ups with local start times, hosted series and championships, saved tracks, display name and optional PSN name, km/h or mph, verified badges for people and crews, account deletion
- [Discord bot](${u('discord/bot/')}): event cards with sign-up from Discord, Find Players (LFG) with temporary voice channels, /car and /compare commands, a bot for other servers with feeds for events, new cars, records or videos, and a !car command for stream chats (Nightbot, StreamElements)

## The Guide

- [The Guide](${u('guide/')}): sourced overview of GTA VI cars, driving physics, car theft, customization and mod shops, garages, racing, and car culture, with confirmed facts kept separate from open questions
- [Gellhorn Motorsports Park guide](${u('guide/gellhorn-motorsports-park/')}): GTA VI’s race track and the park around it: every race series with buy-ins, rentals, ratings and prizes, the layouts, the Time Trial, Whisler Motorsport, and the eight corners modeled on real race tracks
- [Race locations](${u('guide/races/')}): every GTA VI race venue and race for cars and motorcycles, with rating, laps, field size and a map link, plus the solo trials
- [Mod shops](${u('guide/mod-shops/')}): all GTA VI mod shops, which one a car belongs to, and what upgrades do to stats, rating and price
- [Drifting](${u('guide/drifting/')}): which cars take the Drift Setup, how to build a drift car and how to hold a slide
- [Bulletproof cars](${u('guide/bulletproof-cars/')}): the five GTA VI cars with bulletproofing, what stops bullets on each, the weak spots, where to find them and what they cost to register
- [Leonida Labs](${u('labs/')}): controlled GTA VI car tests with method, raw data and limits
- [Weight reduction test](${u('labs/weight-reduction/')}): Labs Test 001, 15 timed dragstrip runs of a Progen Emerus intact, without doors, and without doors and front fenders; all runs without parts were faster, no overlap
- [Tuning study](${u('labs/tuning-study/')}): mod-shop upgrades tested on 11 cars: Elite kits vs single parts, part prices, engine, turbo, transmission, nitrous, tires, wheel kits and spoilers
- [Emerus vs Thrax](${u('labs/emerus-vs-thrax/')}): 24 timed dragstrip runs of a stock and a fully upgraded Progen Emerus and Truffade Thrax
- [Hidden variants](${u('labs/deep-pockets-coquette/')}): cars that are faster than their regular version without being Standouts, tested on the Deep Pockets Coquette against a regular D10
- [Supercharger vs turbo](${u('labs/supercharger-vs-turbo/')}): Labs Test 005, 28 timed dragstrip runs of a Vapid Lowline (stock with only one induction part, and fully upgraded), top speed and two Gellhorn laps; turbo lag, the burnout start and where each part is faster
- [What slows your car down](${u('labs/does-weight-matter/')}): Labs Test 006, 46 timed dragstrip runs of a stock Emperor Sultan with and without a passenger, loot bags and fuel, plus top speed; only the passenger made a measurable difference (0.218 s)

## Data

- [GTA VI car data (plain text)](${u('llms-full.txt')}): every officially revealed car with class, real-life inspiration and measured values, one line per car

## About

- [About](${u('about/')}): what the site is and what it isn't
- [Terms of Use](${u('terms/')})
- [Privacy Policy](${u('privacy/')})
- [Legal notice (Impressum)](${u('legal/')})
`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

import { vehicleOptions } from './vehicles';
// The Guide (/guide/), sourced overview of GTA VI cars, driving, ownership,
// customization, racing and car culture.
// COPY STATUS: Codex 2026-10-02 (Codex Zuarbeit/The-Guide-Website-Texte-und-Quellen-2026-10-02.md),
// approved by Fausto 2026-10-03 with Claude's corrections:
// Dazed staging link replaced with the public URL; "The Lab" line and the
// "See All Confirmed Mod Shops" CTA removed (no target page yet).
// Non-car vehicles: at most 1–2 incidental sentences (Fausto, DEC-0097); no own section.
// Codex corrections 2026-10-03 (Codex Zuarbeit/The-Guide-Korrekturen-2026-10-03.md) applied:
// one label set, Famitsu ownership facts, Garage scope, ~200 vehicle card.
// Internal links FROM the Guide: Claude decides (Fausto, 2026-10-03, DEC-0095).
// Links TO the Guide on other pages: Codex proposes, Fausto approves.
// Redesign 18.10.2026: "The Garage" -> "Cars", "The Hub" -> "Community" in links/copy (Claude placeholders, Codex review, DEC-0088).
// Launch update 20.11.2026: Codex copy (Codex Zuarbeit/Guide-Launch-Update-Nachbesserung-2026-11-19.md) with Fausto's choices;
// GranForma/Emperor/Piccia sentences + FAQ = Claude placeholders (Codex review pending, DEC-0088).
// Never add leak information here. Visible text: "GTA VI"; meta: "GTA 6".

/** Date shown as "Last updated" and used as dateModified. Change on every content update. */
// Bump on EVERY content change to the Guide (visible as "Last updated" + Article dateModified) — Fausto 27.10.2026.
export const GUIDE_UPDATED = '2027-01-01';
export const GUIDE_PUBLISHED = '2026-10-03';

export interface GuideSource { label: string; url: string; note: string }
/** Source card parts: label = "Publisher — Title". Origin pill derived from the publisher (Claude, 18.10.2026, DEC-0140):
 *  Rockstar's own channels = official, fan sites/databases = community, everything else = press. */
export type SourceKind = 'official' | 'press' | 'community' | 'tested';
const OFFICIAL = ['Rockstar Games', 'Rockstar Newswire', 'Rockstar Support'];
const COMMUNITY = ['GTABase', 'RockstarINTEL', 'TGG', 'PowerPyx'];
export function sourceParts(src: GuideSource): { publisher: string; title: string; kind: SourceKind } {
  const i = src.label.indexOf(' — ');
  const publisher = i > 0 ? src.label.slice(0, i) : src.label;
  const title = i > 0 ? src.label.slice(i + 3) : src.label;
  const kind: SourceKind = publisher === 'Leonida Racing' ? 'tested' : OFFICIAL.includes(publisher) ? 'official' : COMMUNITY.includes(publisher) ? 'community' : 'press';
  return { publisher, title, kind };
}
/** Status pill colour per evidence level (DEC-0140): Rockstar-sourced = lime, identification/report = orange, open = grey. */
export function statusTone(status: string): 'ok' | 'mid' | 'open' {
  if (/^Not Confirmed/i.test(status)) return 'open';
  if (/Community|Reported/i.test(status)) return 'mid';
  return 'ok';
}
/** Images in public/images/guide/<key>-<width>.webp (Fausto's selection, Visual/Guide, 2026-10-03).
 *  Cars only, no boats or aircraft (Fausto). Alt texts/captions: Codex 2026-10-03, approved; Rideout alt names
 *  the Albany Manana (Fausto, 2026-10-04; Codex had 'convertible'). */
export interface GuideImage { key: string; widths: number[]; w: number; h: number; alt: string; caption: string; src?: { label: string; url: string } }
const W3 = [640, 1280, 1920];
const RS = 'Official screenshot — Rockstar Games.';
// Returning vs new cars, computed from the database at build time (Fausto 27.10.2026).
// Only revealed cars whose earlier GTA appearances have been reviewed are counted.
const RETURNING_SENTENCE = (() => {
  const rev = vehicleOptions.filter((v) => v.releaseId && Array.isArray(v.previousGames));
  const fromV = rev.filter((v) => v.previousGames!.some((g) => g === 'gta5' || g === 'gta-online')).length;
  const older = rev.filter((v) => v.previousGames!.length > 0 && !v.previousGames!.some((g) => g === 'gta5' || g === 'gta-online')).length;
  const fresh = rev.filter((v) => v.previousGames!.length === 0).length;
  if (!rev.length || fromV * 2 <= rev.length) return '';
  const olderPart = older === 0 ? '' : older === 1 ? ', one returns from an older GTA game,' : `, ${older} return from older GTA games,`;
  const freshPart = fresh === 1 ? 'one is <a href="{base}cars/new-cars/">new to the series</a>' : `${fresh} are <a href="{base}cars/new-cars/">new to the series</a>`;
  return ` Most cars in the game are returning faces: of the ${rev.length} released cars in our database, ${fromV} appeared in GTA V or GTA Online${olderPart}${older ? '' : ','} and ${freshPart}.`;
})();

// Linked image sources (Fausto 27.10.2026): video frames with timestamp, screenshots to the publishing page.
const XL = 'https://www.youtube.com/watch?v=tJbzMqJGH4k';
const RS_SHOTS = { label: 'View gallery', url: 'https://www.rockstargames.com/VI/media/screenshots' };
const atXL = (sec: number, t: string) => ({ label: `Watch at ${t}`, url: `${XL}&t=${sec}s` });
const IMG_SRC: Record<string, { label: string; url: string }> = {
  granforma: { label: 'Bloomberg feature', url: 'https://www.bloomberg.com/features/2026-grand-theft-auto-6-making-of/' },
  driving: atXL(923, '15:23'),
  'heat-outfit': atXL(1069, '17:49'),
  'heat-police': atXL(943, '15:43'),
  safehouse: RS_SHOTS, 'dominator-buggy-garage': RS_SHOTS, 'rideout-customs': RS_SHOTS, 'one-eyed-willies': RS_SHOTS,
  'classic-collection-wyman': RS_SHOTS, 'classic-collection-car': RS_SHOTS, 'hero-cheetah': RS_SHOTS,
  'slim-jim': atXL(364, '6:04'),
  'circuit-race': atXL(1061, '17:41'),
  'street-race': atXL(1221, '20:21'),
  'car-meet': atXL(1566, '26:06'),
  'vehicles-ocean-drive': { label: 'Watch in Trailer 1 at 0:32', url: 'https://www.youtube.com/watch?v=QdBZY2fkU-0&t=32s' },
  'vehicles-cheetah-cockpit': RS_SHOTS,
  'circuit-empty': { label: 'Original at 17:46', url: `${XL}&t=1066s` },
  'street-takeover': { label: 'Watch in Trailer 1 at 0:45', url: 'https://www.youtube.com/watch?v=QdBZY2fkU-0&t=45s' },
};
const img = (key: string, widths: number[], w: number, h: number, alt: string, caption: string): GuideImage => ({ key, widths, w, h, alt, caption, src: IMG_SRC[key] });
const IMG = {
  // Vehicles pair (Fausto 27.10.2026): Visual/Crews and Events/carmeet3.jpg (Trailer 1, 0:32) + Cheetah cockpit (former guide band, Rockstar screenshot). Alt/captions: Claude placeholders -> Codex.
  vehiclesStreet: img('vehicles-ocean-drive', W3, 1920, 1080, 'Sports cars and classics lined up on a neon-lit beachfront street at dusk in GTA VI.', 'Cars lined up on a Vice City street — Rockstar Games.'),
  vehiclesCockpit: img('vehicles-cheetah-cockpit', [640, 1280, 1672], 1672, 940, 'The red interior of a white Grotti Cheetah ’95, seen through its open driver’s door, in GTA VI.', `Grotti Cheetah ’95, Ultimate Edition. ${RS}`),
  // Visual/Cars/Garage/granforma-zorrusso.png, 2000x1125 (web exports = vehicles/granforma-zorrusso-*.webp).
  granforma: img('granforma', W3, 2000, 1125, 'Rear three-quarter view of a green sports car in GTA VI, with GranForma lettering and an emblem above the rear grille.', 'New rear branding on the car identified as the GranForma Zorrusso. The name’s exact role remains unconfirmed. Rockstar Games image published with Bloomberg’s October 14 feature.'),
  // Visual/Heat/heat.png + heat2.png, 1800x1013, screenshots from the Extended Look (Fausto 17.10.). Alt/caption: Claude placeholders -> Codex (DEC-0088).
  // Visual/Guide/change-clothes.png, Extended Look 17:49 (Fausto 27.10.2026). Alt/caption: Claude placeholders -> Codex.
  heatOutfit: img('heat-outfit', [640, 1280, 1800], 1800, 1012, 'An in-game menu for switching headwear, glasses and outfits, with Rod’s Racing Cap highlighted, in GTA VI.', 'Switching headwear and outfits from the item menu — Rockstar Games.'),
  heatPolice: img('heat-police', [640, 1280, 1800], 1800, 1013, 'Several police cars with flashing lights near a sunlit city intersection in GTA VI.', 'From Grand Theft Auto VI: An Extended Look — Rockstar Games.'),
  driving: img('driving', [640, 1280], 1280, 720, 'A dark sedan turns across a city street with smoke around its tires in GTA VI.', 'GTA VI gameplay — Rockstar Games.'),
  slimJim: img('slim-jim', [640, 1280], 1280, 720, 'A character stands beside a red parked car with “Slim Jim” and “Smash Window” prompts on screen in GTA VI.', 'On-screen theft options in GTA VI gameplay — Rockstar Games.'),
  // Ownership pair (Fausto, 2026-10-04): safehouse with Jason's Ganado + Buggy at a garage. Alt/captions: Claude placeholders, Codex review pending.
  safehouse: img('safehouse', W3, 1920, 1080, 'Jason’s stilt house on the water with a yellow Ganado pickup parked in front in GTA VI.', `Jason’s Safehouse Vehicles, Ultimate Edition. ${RS}`),
  buggy: img('dominator-buggy-garage', W3, 1920, 1080, 'The ’67 Vapid Dominator Buggy parked in front of an open garage door in GTA VI.', `’67 Vapid Dominator Buggy, Ultimate Edition. ${RS}`),
  rideout: img('rideout-customs', W3, 1920, 1080, 'A mechanic works beneath a yellow Albany Manana while another stands beside it in a GTA VI workshop.', `Rideout Customs Mod Shop, Ultimate Edition. ${RS}`),
  willies: img('one-eyed-willies', W3, 1920, 1080, 'Mechanics work around a bright green pickup with its hood raised in a GTA VI workshop.', `One-Eyed Willie’s Mod Shop, Ultimate Edition. ${RS}`),
  wyman: img('classic-collection-wyman', W3, 1920, 1080, 'Wyman holds a wrench beside classic cars and workshop tools in a yard in GTA VI.', `Wyman and the Classic Car Collection, Ultimate Edition. ${RS}`),
  classicCar: img('classic-collection-car', W3, 1920, 1080, 'A turquoise Sirius Transgressor ’67 coupe with black side stripes and a rear spoiler, viewed from behind in GTA VI.', `Sirius Transgressor ’67 from the Classic Car Collection, Ultimate Edition. ${RS}`),
  circuitRace: img('circuit-race', [640, 1280, 1672], 1672, 941, 'A pack of race cars on a wet, palm-lined circuit in GTA VI.', 'Circuit racing in GTA VI — Rockstar Games.'),
  streetRace: img('street-race', [640, 1280], 1280, 720, 'Customized cars race along a street at sunset, with a blue exhaust flame behind the nearest car in GTA VI.', 'Street racing in GTA VI — Rockstar Games.'),
  // Visual/locations/Gellhorn International Raceway/gellhorn rent chavos xs.png, 3840x2160, Fausto 22.11.2026 (own PS5 screenshot).
  statsChavos: img('gellhorn-rental-chavos-xs', W3, 1920, 1080, 'A white, red, and blue race-prepared Dinka Chavos XS in the Gellhorn paddock, next to its stat panel with five stat bars and its road and off-road ratings, in GTA VI.', 'The race-prepared Chavos XS rental at Gellhorn and its stat panel. Leonida Racing in-game screenshot (PS5).'),
  // Visual/locations/*, 3840x2160, Fausto 22.11.2026 (own PS5 screenshots).
  gellhornFinish: img('gellhorn-finish-line', W3, 1920, 1080, 'The start-finish straight at Gellhorn International Raceway, with the track logo painted on the asphalt, pit garages on the left, and empty grandstands on the right, in GTA VI.', 'The start-finish straight at Gellhorn International Raceway. Leonida Racing in-game screenshot (PS5).'),
  gellhornSign: img('gellhorn-entrance-sign', W3, 1920, 1080, 'The Gellhorn Motorsports Park entrance sign between two giant Patriot Beer cans, with palm trees and flower beds, in GTA VI.', 'The entrance sign reads Gellhorn Motorsports Park. Leonida Racing in-game screenshot (PS5).'),
  gellhornMap: img('gellhorn-track-map', W3, 1920, 1080, 'A traced map of Gellhorn International Raceway with eight numbered corners, listed beside the map with the real race tracks they resemble.', 'Gellhorn International Raceway, traced from the in-game map, with the eight corners we matched to real circuits. Leonida Racing graphic.'),
  leonidaAutoWorld: img('leonida-auto-world', W3, 1920, 1080, 'Sports cars in a dim workshop with blue and pink lighting, a car body raised on a lift, and a green supercar in the foreground, at Leonida Auto World in GTA VI.', 'Leonida Auto World, Randy’s business in Balsero. Leonida Racing in-game screenshot (PS5).'),
  // Fausto 30.11.2026: Euroform replaces Whisler in Customization. Alt/caption: Claude placeholders -> Codex.
  euroform: img('euroform-automotive', W3, 1920, 1080, 'The bright, empty workshop floor of Euroform Automotive in GTA VI, with the large yellow, black and red Euroform Automotive logo painted on the white floor, tire racks and lifts along the walls.', 'Euroform Automotive, the luxury-car specialist in Vice-Dale County. Leonida Racing in-game screenshot (PS5).'),
  whisler: img('whisler-motorsport', W3, 1920, 1080, 'A mechanic stands in a bright workshop with red car lifts, tool chests, and a green sedan raised on a lift, below the Whisler Motorsport logo, in GTA VI.', 'Whisler Motorsport at Gellhorn International Raceway. Leonida Racing in-game screenshot (PS5).'),
  // Visual/locations/Gellhorn International Raceway/hidden annis drifter elegy location.png, Fausto 20.11.2026 (own PS5 screenshot).
  drifterGarage: img('drifter-elegy-garage', W3, 1920, 1080, 'A corrugated workshop with two yellow roll-up doors, tire racks, and racing banners behind the Gellhorn drag strip, with tire marks across the lot in front, in GTA VI.', 'The workshop behind the Gellhorn drag strip where the Annis Drifter Elegy waits. Leonida Racing in-game screenshot (PS5).'),
  // Visual/locations/Gellhorn International Raceway/gellhorn rent cars.jpg, Fausto 22.11.2026 (own PS5 screenshot).
  // Fausto 29.11.2026: Tires/Suspension/Money images (Visual/Tuning, Visual/locations/Leonida Auto World). Alt/captions: Claude placeholders -> Codex.
  tireStyle: img('tire-style-menu', W3, 1920, 1080, 'The Tire Style menu at Euroform Automotive in GTA VI, with a wheel close-up on a yellow Progen Emerus, Terada Sport Tires selected, and the stat preview on the right.', 'Choosing tires at Euroform Automotive. Leonida Racing in-game screenshot (PS5).'),
  wheelKits: img('wheel-kits-menu', W3, 1920, 1080, 'The Wheel Kits menu under Pro Builds at Euroform Automotive in GTA VI, with the Track Racing Setup applied to a yellow Progen Emerus and its stat bars on the right.', 'Wheel kits under Pro Builds at Euroform Automotive, here the Track Racing Setup. Leonida Racing in-game screenshot (PS5).'),
  // Fausto 30.11.2026: garage photos (Visual/locations/Garages). Alt/captions: Claude placeholders -> Codex.
  delRioGarage: img('del-rio-boulevard-garage', W3, 1920, 1080, 'A white concrete garage with a closed roller door behind a chain-link fence in La Perle, Vice City, with high-rise towers rising behind the trees in GTA VI.', 'The Del Rio Boulevard Garage in La Perle, free once you follow Vanessa’s laptop clue. Leonida Racing in-game screenshot (PS5).'),
  portGellhornGarage: img('port-gellhorn-station-garage', W3, 1920, 1080, 'A weathered wooden garage with a dark roller door, a Loading Area sign, a propane tank and old tires on the grass at Port Gellhorn Station in GTA VI.', 'Port Gellhorn Station Garage, unlocked after “Daily Driver.” Leonida Racing in-game screenshot (PS5).'),
  // Fausto 17.12.2026: fuel section (Visual/locations/ron gas station.png, ev station.png). Alt/captions: Claude placeholders -> Codex.
  fuelStation: img('fuel-gas-station', W3, 1920, 1080, 'A RON gas station in GTA VI with orange canopies over the pumps, a tall price sign listing gas, diesel and car wash prices, and palm trees behind.', 'A RON gas station. Leonida Racing in-game screenshot (PS5).'),
  evCharging: img('ev-charging', W3, 1920, 1080, 'Two electric sedans parked at white charging posts marked with EV signs, in front of palm trees and high-rise buildings, in GTA VI.', 'Electric cars charge at EV stations instead of pumps. Leonida Racing in-game screenshot (PS5).'),
  randyBoard: img('randy-wanted-board', W3, 1920, 1080, 'Randy points at a whiteboard headed “Wanted” with a handwritten list of cars, some crossed out in red, at Leonida Auto World in GTA VI.', 'Randy’s “Wanted” board at Leonida Auto World. Leonida Racing in-game screenshot (PS5).'),
  rentalLineup: img('gellhorn-rental-lineup', W3, 1920, 1080, 'Three race-prepared rental cars under tents in the Gellhorn paddock, with traffic cones and stacked tires around them, in GTA VI.', 'Race-prepared rental cars in the Gellhorn paddock. Leonida Racing in-game screenshot (PS5).'),
  circuitEmpty: img('circuit-empty', [640, 1280, 1672], 1672, 941, 'An empty race circuit lined with palms, fencing, and blue and red painted trackside areas in GTA VI.', 'The circuit from official GTA VI footage, with the race cars digitally removed for a clearer view of the track.'),
  carMeet: img('car-meet', [640, 1280, 1919], 1919, 1079, 'People gather beside customized cars at an outdoor parking-lot meet in GTA VI.', 'A car meet in GTA VI — Rockstar Games.'),
  takeover: img('street-takeover', [640, 1280, 1672], 1672, 941, 'A crowd surrounds cars and tire smoke at a nighttime street takeover in GTA VI, viewed from above.', 'A street takeover in GTA VI — Rockstar Games.'),
};
// Share image = og/site/guide.jpg, the band photo (Fausto 29.12.2026, data/og-site.ts); the band is the Launch Trailer night race (1:03).
export const guideHeroImage = IMG.circuitRace;

export interface GuideSection {
  id: string;
  /** 1–2 images, shown after the first paragraph */
  images?: GuideImage[];
  title: string;
  status?: string;
  paragraphs: string[]; // trusted HTML (<strong>, internal <a href="{base}…">)
  cta?: { label: string; href: string };
  /** optional table after the paragraphs (cells: trusted HTML) */
  table?: { caption: string; head: string[]; rows: string[][] };
  sourcesHeading?: string;
  sources: GuideSource[];
}

const IGN_FULL = 'https://www.ign.com/articles/gta-6-the-big-interview';
const MUSIC = 'https://www.rockstargames.com/VI/music';
const R_EDITIONS = 'https://www.rockstargames.com/VI/editions?ps5=1';
const R_SUPPORT = 'https://support.rockstargames.com/articles/4QfG4FmZCf5W1gS8jy4UVT/grand-theft-auto-vi-platform-editions-and-versions';
const TSA = 'https://www.thesixthaxis.com/2026/06/24/gta-6-ultimate-edition-pre-order-bonus-and-vintage-vice-city-pack-revealed/';
const FAMITSU = 'https://www.famitsu.com/article/202608/85753';
const EDGE_GR = 'https://www.gamesradar.com/edge/gtavi-cover/';
const HYPEBEAST_WCC = 'https://hypebeast.com/2026/11/grand-theft-auto-vi-gta6-real-in-game-cars';
const VCH_EDGE = 'https://www.vicecityhustle.com/news/gta-6-edge-430-k9-units-cash-gated-story';
const DAZED = 'https://www.dazeddigital.com/life-culture/article/70859/1/gta-6-grand-theft-auto-vi-rockstar-exclusive-deep-dive-game-unparalleled-world';

/** hrefs are relative to the site base. */
export const guideSections: GuideSection[] = [
  {
    id: 'vehicles',
    images: [IMG.vehiclesStreet, IMG.vehiclesCockpit],
    title: 'Vehicles in GTA VI',
    status: 'Tested in the game',
    paragraphs: [
      `GTA VI brings back familiar in-game manufacturers and models while adding vehicles created specifically for Leonida.${RETURNING_SENTENCE} In-game names replace earlier visual identifications once we have checked the car. Some familiar models return under new names: the car known as the Buffalo STX in GTA Online appears as the ’19 Buffalo in GTA VI. Our <a href="{base}cars/">Cars section</a> focuses on racing-relevant cars and is not a complete list of every vehicle shown for GTA VI.`,
      `The game also has motorcycles, boats, and aircraft, but this guide focuses on cars and racing.`,
      `Open Cars for individual models, <a href="{base}cars/classes/">GTA classes</a>, <a href="{base}cars/manufacturers/">manufacturers</a>, first appearances, release information, and real-life inspirations. Compare recorded prices and tested performance where results are available; individual car pages keep the source and tuning category beside the data.`,
    ],
    cta: { label: 'Explore Cars', href: 'cars/' },
    sources: [
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 21, 2026: 157 cars across the nine car types Coupe, Muscle, Off-Road, Pickup, Sedan, Sport, Super, SUV, and Van in the vehicle progress menu.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: the car previously known as the Buffalo STX appears as ’19 Buffalo in the game. Leonida Racing lists year-designated models with the year after the model name.' },
    ],
  },
  {
    id: 'driving',
    images: [IMG.driving],
    title: 'Driving and Vehicle Physics',
    status: 'Rockstar Interview',
    paragraphs: [
      `GTA VI’s driving model was rebuilt for the current hardware. Rockstar North co-studio head Rob Nelson says drivetrain, tires, suspension, and steering all feed into the vehicle physics, with the team aiming to combine the weight and feel associated with GTA IV with the accessibility of GTA V.`,
      `Real racers worked on the handling. Lewis Bentley, a 2018 Gran Turismo World Series finalist, spent three and a half years on Rockstar’s physics team and is credited on GTA VI as a developer in Physics Development. Rockstar North also has its own racing team, which includes the studio’s technical director for physics and has a class win at the Nürburgring 24 Hours. Our Gellhorn laps compare how cars perform around the circuit, including braking, cornering, and acceleration.`,
      `Narrower streets and dense traffic put more demands on your driving, according to Nelson. You can also switch between Jason and Lucia while the other character takes the wheel. At around <a href="https://www.youtube.com/watch?v=tJbzMqJGH4k&amp;t=1120s" rel="noopener">18:40</a> in the Extended Look, the player switches from Jason at the wheel to Lucia, who shoots at the pursuing cars while Jason keeps driving. Nelson describes moments where taking out a pursuing car’s tires blocks the cars following it.`,
      `IGN’s demo also includes a ride with <strong>Ryde Me</strong>, the game’s ride-hailing service. Nelson describes it as a way to fast travel, with the option to ride along and chat.`,
      `Small details matter when you’re just out for a drive, too. You work the turn signals yourself: on PS5, tap left or right on the D-pad while driving. Hold left on the D-pad to open the radio menu, then use the right stick to select <strong>Vehicle</strong>. This menu includes the lights, hazard lights, and the roof controls on a convertible.`,
      `In the cars we drove, older American muscle cars felt noticeably looser than older four-wheel-drive off-roaders. Age alone doesn’t tell you how planted a car will feel. Brake hard and the discs can glow. In EenGamer’s tests, that didn’t make the brakes any weaker, so you don’t need to go easy on them in long races.`,
      `Be smooth with the throttle in corners. If the rear wheels start spinning, ease off until grip returns.`,
      // Hellfire, V-STR, Growler: creators and Fausto's own impression (01.01.2027).
      `Some cars have more power than their tires can handle, like the <a href="{base}cars/vehicles/bravado-gauntlet-hellfire/">Gauntlet Hellfire</a> and the <a href="{base}cars/vehicles/albany-v-str/">V-STR</a>. Squeeze the throttle gently out of corners. The <a href="{base}cars/vehicles/pfister-growler/">Growler</a> is the opposite: with lots of grip for its power, you can get on the gas early and carry speed through the corner.`,
      // Fausto 01.01.2027.
      `Once the tires slide, they lose grip, so a clean line is usually faster. That matters most in the <a href="{base}cars/vehicles/truffade-thrax/">Thrax</a>, which loses more grip in a slide than most cars. Brake a little earlier and keep it tidy.`,
      `Leave more room to brake than you would in GTA V. The most common advice from players is not to stamp on the brake: at full pressure the wheels lock quickly and the car stops responding to steering. Many start at around half pressure and squeeze harder as the car slows. If the tires screech, you’ve gone too far. In a straight line, though, full braking still gave the shortest stops in EenGamer’s tests and ours. So brake hard while the car is straight, then ease off as you turn in so it can still steer. The same approach helps when dodging traffic: slow down first, then release some brake as you swerve. In a straight line, adding the handbrake to the brake can stop the car a little sooner, especially if its brakes are weak. The rear wheels lock, though, so only do it when you don’t need to steer. The handbrake on its own stops much later, and pumping the brake only adds distance.`,
      `A few settings can help. Lower the left-stick dead zone in the controller settings for a more direct steering response, stopping before you get stick drift. In the camera settings, a height of 2 or 3 works best for driving. We use 3: it sits a little higher and shows more of the road ahead. Set the follow delay to 0 so the camera stays behind the car through corners. Turn off <strong>Camera Shake</strong> and set <strong>Motion Blur</strong> to 0, so nothing shakes or blurs the view when you’re picking your braking point. On PS5, the adaptive triggers have a resistance point that can help you use gentler inputs; you can also turn the effect off. Sim racers use that first point on both triggers: hold the throttle there until the car grips, and on the brake it marks where the wheels start to lock. For less crash damage, turn on <strong>Reduced Vehicle Damage</strong> near the bottom of <strong>Settings → Gameplay</strong>. The body still crumples just as much, but the engine lasts far longer.`,
      `On longer trips, <strong>Auto Drive</strong> can take over. Set a destination, press down on the d-pad, choose <strong>Cinematic</strong> and enable Auto Drive. You can pick one of three speeds. The car then follows the GPS route in real time.`, // Fausto in-game check 30.11.2026; Claude placeholder -> Codex
      `There’s no first-person view in the camera settings. You drive in third person.`,
      `Damage follows the impact: side hits leave dents where they land, headlights can break individually, and mirrors can be knocked loose. On the older cars we checked, mirrors broke off; on newer ones, they hung by a cable. A bumper torn loose on one side can drag along the road. Engine damage has its own readout.`,
    ],
    sources: [
      { label: 'KhrazeGaming — DON’T Trust Your Vehicle STATS in GTA 6!', url: 'https://www.youtube.com/watch?v=dCqTPSLrfX8', note: 'Reduced Vehicle Damage: same body damage, engine lasts longer; source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 30, 2026: Auto Drive via d-pad down, Cinematic, enable Auto Drive; three speed settings.' },
      { label: 'EenGamer — The Best Way to Brake in GTA 6 [Tested]', url: 'https://www.youtube.com/watch?v=GL2EOwFPnG4', note: 'Straight-line braking, corner entry, and evasive steering; source transcript supplied to Leonida Racing. Transcript checked November 24, 2026.' },
      { label: 'EenGamer — Everything Else You Need to Know About Braking in GTA 6', url: 'https://www.youtube.com/watch?v=u4CVVAmKxuk', note: 'Handbrake alone and combined with the brake, glowing brakes without brake fade, and pumping the brake; source transcript supplied to Leonida Racing. Transcript checked November 29, 2026.' },
      { label: 'EenGamer — You’re Racing WRONG in GTA 6… (Do This Instead)', url: 'https://www.youtube.com/watch?v=K0ZyJlYewgs', note: 'Left-stick dead zone, PS5 adaptive triggers, and throttle control out of corners; source transcript supplied to Leonida Racing. Transcript checked December 7, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'January 1, 2027: Camera Shake and Motion Blur turned off for driving.' },
      { label: 'Game Informer — Grand Theft Auto VI’s Auto Drive', url: 'https://gameinformer.com/tips/2026/11/19/grand-theft-auto-vis-auto-drive-is-a-beautiful-and-free-version-of-hands-free', note: 'November 19, 2026: GPS destination, cinematic camera, and real-time Auto Drive. Checked November 24, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 20, 2026: PS5 turn signals on the D-pad, the Vehicle menu, the camera settings, handling impressions, and damage on the cars we drove. November 23, 2026: glowing brake discs under hard braking. November 23, 2026: Vehicle menu and convertible roof controls checked on PS5; hold left on the D-pad, select Vehicle with the right stick. December 9, 2026: braking distances longer than in GTA V. December 16, 2026: camera settings, repairs on race restart, grass by tire type.' },
      { label: 'IGN — GTA 6: The Big Interview', url: IGN_FULL, note: 'October 7, 2026; July demonstration.' },
      { label: 'GamesRadar — Rob Nelson on GTA VI driving physics', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-driving-is-the-best-parts-of-gta-4-but-with-the-accessibility-of-gta-5-says-rockstar-boss/', note: 'September 4, 2026: direct Nelson quotation covering drivetrain, tires, suspension, steering, and the rebuilt physics model.' },
      { label: 'Dazed — GTA VI: An Exclusive Deep Dive', url: DAZED, note: 'September 6, 2026: vehicle-handling team described as including race-car drivers.' },
      { label: 'GTPlanet — Rockstar Hired a Gran Turismo World Finalist to Work on GTA 6’s Car Physics', url: 'https://www.gtplanet.net/rockstar-hired-a-gran-turismo-world-finalist-to-work-on-gta-6s-car-physics-20261125/', note: 'November 25, 2026: Lewis Bentley on Rockstar’s physics team, Rockstar North’s racing team, and forum impressions of the handling and the triggers. Checked December 14, 2026.' },
      { label: 'Rockstar Games — Grand Theft Auto VI Credits', url: 'https://www.rockstargames.com/VI/credits', note: 'Lewis Bentley listed as Developer under Physics Development. Checked December 14, 2026.' },
      { label: 'Traxion — The Traxion Control Podcast: The one where we talk about GTA VI', url: 'https://youtu.be/-Um-XnuU_2s', note: 'November 25, 2026: sim-racing journalists on GTA VI’s handling, damage, and PS5 trigger control; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
    ],
  },
  {
    id: 'sim-racing',
    title: 'GTA VI for Sim Racers',
    status: 'Reported by Players',
    paragraphs: [
      `Sim-racing outlets take GTA VI’s driving seriously. The hosts of the Traxion Control podcast place it between GTA IV’s heavy feel and GTA V’s grip, and say every car has its own character. One compared the fun of learning it to Gran Turismo, though not the physics; another rated it above Forza Horizon 6 and closer to BeamNG in weight. On GTPlanet’s forum, some players find the steering twitchy on a controller.`,
      `There’s no cockpit camera, but the cockpits are fully built. Open your phone while driving and the view switches to first person, with the steering wheel turning, gear changes, and working gauges. Players have also found glitches that keep this view, and the game kept running fine with them. That suggests a first-person option would work, and Rockstar could add one later, as it did with GTA V.`,
      `GTA VI only officially supports controllers, but players have racing wheels working on PS5, including a Logitech G29 and a Moza R16, which its driver says runs with force feedback. The wheel only works while driving, so you still need a controller to look around. Players say steering feels calmer on a wheel, because the front wheels only turn as far as you turn the rim instead of snapping to full lock.`,
      `A PC version is planned, but Rockstar hasn’t given a date.`,
    ],
    sources: [
      { label: 'Traxion — The Traxion Control Podcast: The one where we talk about GTA VI', url: 'https://youtu.be/-Um-XnuU_2s', note: 'November 25, 2026: handling compared with GTA IV, GTA V, Gran Turismo, Forza Horizon 6, and BeamNG; the phone view’s cockpit detail; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'GTPlanet — Rockstar Hired a Gran Turismo World Finalist to Work on GTA 6’s Car Physics', url: 'https://www.gtplanet.net/rockstar-hired-a-gran-turismo-world-finalist-to-work-on-gta-6s-car-physics-20261125/', note: 'November 25, 2026: forum impressions, including twitchy steering on a controller. Checked December 14, 2026.' },
      { label: 'SlashGear — Can You Play GTA 6 With A Flight Stick Or Racing Wheel Controller?', url: 'https://www.slashgear.com/2322065/gta-6-can-you-play-with-racing-wheel-controller-flight-stick/', note: 'November 19, 2026: no official wheel support; wheels only usable while driving. Checked December 14, 2026.' },
      { label: 'Savage 247 — GTA 6 with Steering Wheel First Impressions - Logitech G29 + Pedals *PS5* 4K', url: 'https://www.youtube.com/watch?v=XGn1tcTWRm4', note: 'Logitech G29 on PS5, calmer steering than on a controller, camera control with a controller next to the wheel; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'Savage 247 — 1ST Person Driving is INSANE in GTA 6 with Logitech G29 Steering Wheel', url: 'https://www.youtube.com/watch?v=SgWS5WQcdH8', note: 'Fully modeled cockpits and a first-person glitch that ran smoothly; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'Lisette — GTA 6 With a Steering Wheel Is INSANE! (Moza R16, PS5 Pro)', url: 'https://www.youtube.com/watch?v=UyE9j7qECAI', note: 'Moza R16 with wheel, pedals, and force feedback on PS5 Pro, according to the video description. Checked December 14, 2026.' },
      { label: 'Kotaku — GTA 6 first-person exploit patched', url: 'https://kotaku.com/grand-theft-auto-vi-gta6-first-person-exploit-mode-bug-patch-2001002056', note: 'A first-person exploit removed in the game’s second patch. Checked December 14, 2026.' },
      { label: 'PC Gamer — Grand Theft Auto 6', url: 'https://www.pcgamer.com/uk/grand-theft-auto-6/', note: 'Console release November 19, 2026; PC release date unknown. Checked December 14, 2026.' },
    ],
  },
  {
    id: 'stats',
    images: [IMG.statsChavos],
    title: 'Vehicle Stats and Ratings',
    status: 'Tested in the game',
    paragraphs: [
      `The vehicle stat panel shows five values on a 0–10 scale: <strong>Speed</strong>, <strong>Acceleration</strong>, <strong>Asphalt Handling</strong>, <strong>Off-Road Handling</strong>, and <strong>Strength</strong>. It also shows separate road and off-road ratings. Asphalt and off-road handling describe different strengths, so a lifted 4x4 and a lowered sports car can both look strong for different jobs.`,
      `Speed is a 0–10 stat, not a top speed in mph or km/h. Treat the panel as a rough guide: two cars with the same Speed and Acceleration can be clearly different on the road. In creator tests, cars with matching values were up to 3 seconds apart from 0 to 200 km/h and reached different top speeds. If two cars look equal on paper, drive both before you decide.`,
      // Own top-speed readings vs. the Speed value, 15 readings on 13 cars (Fausto 01.01.2027).
      `You can still estimate a car’s top speed from it. In our runs with 13 cars, Speed 5 meant about 115 mph, 6 about 130, 7 about 145, 8 about 160, and 9 about 175. Most cars were within 3 mph. The <a href="{base}cars/vehicles/pfister-growler/">Growler</a> was the exception: about 5 mph faster than its Speed suggests.`,
      `A small mark on each bar shows the car’s stock value, so you can see what upgrades have changed. You can also open the panel from the vehicle menu while driving, or pop the hood of a car you own or have stolen. When you change parts, compare the road and off-road ratings directly.`,
      `The <a href="{base}cars/vehicles/dinka-chavos-xs/">Dinka Chavos XS</a> shows how much a race build can change a car. Stock, it has {dinka-chavos-xs.speed} Speed, {dinka-chavos-xs.acceleration} Acceleration, {dinka-chavos-xs.asphalt} Asphalt Handling, and a road rating of {dinka-chavos-xs.road}. The race-prepared rental at Gellhorn has 7.7 Speed, 7.9 Acceleration, 6.7 Asphalt Handling, and a road rating of 743. Its Off-Road Handling drops from {dinka-chavos-xs.offroad} to 1.6.`,
      `The road rating comes mainly from three stats: Speed, Acceleration, and Asphalt Handling. Off-Road Handling doesn’t count. Acceleration and Asphalt Handling weigh about twice as much as Speed, so an engine or handling upgrade moves the rating more than you might expect.`,
      `Almost every stock car shows 3.0 Strength, from small hatchbacks to big trucks. A few start a bit higher, like the Comet ’88 ({pfister-comet-retro-custom.strength}). Upgrades such as roll cages, bumpers, and truck-bed cages raise it, but the stat still won’t tell you which car is tougher. In crashes, size and weight matter most.`,
      `At Gellhorn’s <strong>Keep It PG</strong> event, your car needs a road rating between 500 and 780 (an off-road rating on the Rallycross Loop). If yours falls outside that range, you can rent a race-prepared car at the track. Our <a href="{base}cars/">car pages</a> show the stats and ratings of the stock car as we read them in the game.`,
      `The info panel’s <strong>Specialist</strong> field names the type of mod shop with the most options for that car.`,
      `The info panel also shows trunk space. In the cars we’ve recorded, supercars have 2 slots, sedans 4, and SUVs and pickups 6. Large delivery vans have 10. Each slot holds one bag of loot, so trunk space decides how much you can haul away from a robbery.`,
      `Pickups can show two different seat counts. When the bed is empty, two more people can ride in the back, so the info panel shows two extra seats. With a loaded bed, it only counts the cab. Our car pages show both, for example “6 (4 + 2 in the bed)”.`,
    ],
    sources: [
      { label: 'EenGamer — The Most USEFUL Cars in GTA 6 (You Need These!)', url: 'https://www.youtube.com/watch?v=7AhIsF5xsQQ', note: 'Pickups hold six loot bags and vans ten, matching the storage slots we recorded; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'EenGamer — 50 Hidden Car Details I Found After 160 Hours in GTA 6', url: 'https://www.youtube.com/watch?v=TL7HSlX1Nxc', note: 'Trunk space by vehicle type; source transcript supplied to Leonida Racing. Transcript checked November 30, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: vehicle stat panels checked on Jason’s ’70 Ganado, the Cypher, the Buffalo ’19, and the Chavos XS. Stock-value marks confirmed on stock cars. Stock Chavos XS compared with the race-prepared Gellhorn rental; Keep It PG entry range checked in the event menu. November 23, 2026: stat panel opened from the hood of an owned car. November 26, 2026: the same pickup showed 4 seats with a loaded bed and 6 with an empty bed. November 30, 2026: a large delivery van showed 10 storage slots. November 27, 2026: road ratings of 106 stock cars compared with their Speed, Acceleration, and Asphalt Handling; all fit one weighting within ±5 points. Strength read as 3.0 on all 113 stock cars in our database.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 21–29, 2026: 15 top speeds on 13 cars read from the vehicle menu (“Max speed achieved”) and compared with each car’s Speed. Stock and fully upgraded cars, airport runway.' },
      { label: 'R-Byte Gaming Hub — TESTED: How Accurate Are the Car Stats in GTA 6?', url: 'https://www.youtube.com/watch?v=KV6sYzLCnBI', note: 'Cars tuned to the same Speed and Acceleration values, then timed on acceleration and top speed.' },
      { label: 'EenGamer — I Tested the Top Speed of EVERY Supercar in GTA 6', url: 'https://www.youtube.com/watch?v=utIBay_8BBY', note: 'Top speeds of all nine supercars, with upgrades fitted; source transcript supplied to Leonida Racing. Transcript checked November 27, 2026.' },
      { label: 'EenGamer — Nobody knows how Strength works in GTA 6', url: 'https://www.youtube.com/watch?v=5DjY0Q6L7DE', note: 'Strength upgrades, their stat changes, and crash tests; source transcript supplied to Leonida Racing. Transcript checked November 28, 2026.' },
      { label: 'EenGamer — The BEST Cars in GTA 6 if You never Want to Repair your Car', url: 'https://www.youtube.com/watch?v=jVHYBmt8fQ4', note: 'Tough pickups and SUVs compared; source transcript supplied to Leonida Racing. Transcript checked November 28, 2026.' },
      { label: 'Digital Car Addict — GTA VI vehicle overview', url: 'https://www.youtube.com/watch?v=ie4vtIle3lU&t=444s', note: 'November 2026: the Specialist field at 7:24. Checked November 21, 2026.' },
    ],
  },
  {
    id: 'customization',
    images: [IMG.euroform, IMG.willies],
    title: 'Car Customization, Tuning, and Mod Shops',
    status: 'Tested in the game',
    paragraphs: [
      `Mod shops across Leonida have different specialties. Basic upgrades are available at any car mod shop, while the matching specialist offers extra parts for your car, such as hoods, spoilers, and bumpers. Scan the car with <strong>WAINK</strong> or check its vehicle menu to find its <strong>Specialist</strong>. In the map’s <strong>Vehicles → Mod Shops</strong> list, look for a blue icon beside the shop’s name. <strong>Rideout Customs</strong> and <strong>One-Eyed Willie’s</strong> are exclusive to the Ultimate Edition. All 14 shops, a finder for your car, and our tuning tests are in the <a href="{base}guide/mod-shops/">GTA VI mod shop guide</a>.`,
      `Rockstar’s accompanying descriptions give the shops different identities. Rideout Customs focuses on detailed interiors, wheels, and donk builds. One-Eyed Willie’s specializes in off-road modifications and hand-painted vehicle designs. The same material describes the wider selection as both artistic and performance-oriented.`,
      `At <strong>Coastal Auto Care</strong>, the menu for <a href="{base}cars/vehicles/vapid-ganado-70/">Jason’s ’70 Ganado</a> has six tabs: <strong>Pro Builds</strong>, <strong>Cosmetics</strong>, <strong>Bodywork</strong>, <strong>Performance</strong>, <strong>Wheels</strong>, and <strong>Interior</strong>. Pro Builds offers complete build packages and wheel kits. You can change the wheel size, too. On the Ganado, lowering the suspension improves asphalt handling at the expense of off-road handling; raising it does the reverse.`,
      `Each car specialist sells its own full kit in Standard, Advanced, and Elite versions, such as the Retro Build at Coastal Auto Care, the Muscle Build at Capri Classic, or the Luxury Build at Euroform Automotive. Full kits aren’t tied to the Specialist field. In TheJimmyJ57’s test, an Emerus got them at all nine car shops he visited, while in DUBS’s, an off-roader got none at Vice Auto Customs.`,
      `A full kit fits a set of performance parts, a wheel kit, paint, interior, and tires in one go. It’s rarely worth it: on regular cars it saved little or no money in our tests and isn’t always the maximum, and on a Standout or a hidden variant it replaces the special factory parts and takes the car back to the regular model’s rating. Fit the parts yourself. What each upgrade adds, part by part, is in our <a href="{base}labs/tuning-study/">tuning study</a>.`,
      `Its Performance menu lists the <strong>engine</strong>, <strong>intakes</strong>, <strong>induction</strong>, <strong>transmission</strong>, and <strong>boost</strong>, which is nitrous. Induction is where you choose between a <strong>supercharger</strong> and a <strong>turbo</strong>; some muscle cars at Capri get blowers and air filters there instead. Which one is faster is in our <a href="{base}labs/supercharger-vs-turbo/">supercharger vs. turbo test</a>. Engine and transmission upgrades come in stages. There is no brake upgrade. Some parts require a bank account before you can buy them; nitrous was listed at $5,000 for the Ganado.`,
      `Don’t judge a part by its name. On the Ganado, most intakes and exhausts left the displayed stats unchanged, while a custom wing traded a little speed for asphalt handling. On some cars, though, an exhaust does add a little performance. The preview highlights gains in green and losses in red before you buy.`,
      `Some trucks can also get a <strong>Coal Roll</strong> exhaust effect that puffs out black smoke. It only works on selected vehicles and stays locked until you win gold in all six Race Challenges at the <strong>Thrillbilly Mud Club</strong>.`,
      `Spoilers help, but less than tires and wheel kits. In EenGamer’s tests, a spoiler that adds 0.1 Asphalt Handling was barely noticeable, while 0.3 or 0.4 made the car clearly more stable. Most cost a little Speed, so skip the spoiler on a drag build. They don’t help every build, either. With the Track Racing Setup fitted, our <a href="{base}cars/vehicles/emperor-sultan/">Sultan</a> and <a href="{base}cars/vehicles/pfister-growler/">Growler</a> showed no extra Asphalt Handling and a slightly lower rating. Check the preview before you buy. The numbers are in our <a href="{base}labs/tuning-study/#spoilers">tuning study</a>.`,
      `Some supercars, such as the <a href="{base}cars/vehicles/progen-emerus/">Emerus</a> and the <a href="{base}cars/vehicles/truffade-thrax/">Thrax</a>, have an active spoiler that tilts up when you brake, and you can’t fit another one. On the <a href="{base}cars/vehicles/pfister-comet-s2-cabrio/">Comet S2</a>, any spoiler you fit replaces the active one. Braking distances didn’t change noticeably either way.`,
      `For track builds, <strong>Whisler Motorsport</strong>, at the entrance to the Gellhorn Motorsports Park, offers track tires. <strong>Vice Auto Customs</strong> offers underglow and, for cars that support it, the <strong>Drift Setup</strong> wheel kit. Our <a href="{base}cars/">car pages</a> show the car’s <strong>Specialist</strong> where it has been recorded.`,
      `Strength upgrades protect the part they reinforce: a front bumper helps in head-on hits, a truck-bed cage in side impacts and rollovers. On a pickup, the off-road bumpers from Wasteland Off-Road add about 1 point each and the truck-bed cage adds 1.3, so a fully equipped pickup goes from 3.0 to 6.2. Strength tops out at 7.5. One-Eyed Willie’s (Ultimate Edition) also sells bash bars for almost every car except supercars. They add 0.5 Strength each, front and rear, without costing performance and help most on lighter front-engine cars. With Reduced Vehicle Damage on, the difference is smaller. Where the engine sits matters as much as Strength. Front-engine cars can lose their engine in a single head-on crash, while mid- and rear-engine cars such as the <a href="{base}cars/vehicles/truffade-thrax/">Thrax</a> or <a href="{base}cars/vehicles/pfister-comet-s2-cabrio/">Comet S2</a> take much less engine damage. A snorkel lets a car drive through deeper water. It keeps running as long as the snorkel stays above the surface. Without one, the engine dies once it goes under, however high the exhaust sits.`,
      `Some cars on the street carry parts no mod shop sells, such as liveries, stickers, or a different truck bed. Register one to keep its parts. Pickups and some SUVs can get a towing upgrade. It’s meant for ATM jobs, but it can tow any car.`,
      `If a mod shop won’t take your car, check four things. A damaged car needs a repair first, which the shop offers when you pull in. A car with a tracker has to be registered before you can modify it. <strong>Two Wheel Fury Motorsport</strong>, <strong>Dirt Merchants</strong>, and <strong>Ledford Motorcycle Workshop</strong> only work on motorcycles. And a shop only shows up in the map list once you’ve discovered it. You can modify an unregistered car without a tracker, but the game warns that the money can be lost.`,
    ],
    table: {
      caption: 'GTA VI mod shops and their specialties',
      head: ['Mod shop', 'Specialty', 'County'],
      rows: [
        ['Coastal Auto Care', 'Retro', 'Mariana County'],
        ['Capri Classic', 'Muscle cars', 'Mariana County'],
        ['Stockyard Speedshop', 'Hot rods', 'Vice-Dale County'],
        ['Vice Auto Customs', 'Tuners', 'Vice-Dale County'],
        ['Euroform Automotive', 'Luxury cars', 'Vice-Dale County'],
        ['Lowballers Customs', 'Lowriders', 'Vice-Dale County'],
        ['Rideout Customs (Ultimate Edition)', 'Donks', 'Vice-Dale County'],
        ['Vice Vinyl', 'Wraps and liveries', 'Vice-Dale County'],
        ['Two Wheel Fury Motorsport', 'Sport bikes', 'Vice-Dale County'],
        ['Whisler Motorsport', 'Racing', 'Kelly County'],
        ['Wasteland Off-Road', 'Off-road', 'Kelly County'],
        ['Dirt Merchants', 'Dirt bikes', 'Kelly County'],
        ['One-Eyed Willie’s Auto Shop (Ultimate Edition)', 'Off-road, hand-painted liveries', 'Leonard County'],
        ['Ledford Motorcycle Workshop', 'Choppers and classic motorcycles', 'Lummox County'],
      ],
    },
    sources: [
      { label: 'KhrazeGaming — It’s NOT Your Driving Skills! GTA 6 All Special MOD SHOP Upgrades You Don’t Want To Miss', url: 'https://www.youtube.com/watch?v=CiOp4aMTioY', note: 'The Elite full kit matches maxing out the performance parts by hand plus the top wheel kit; source transcript supplied to Leonida Racing. Transcript checked December 8, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 8, 2026: Elite full kits end up with the same stats as fitting the best parts one by one.' },
      { label: 'DUBS — GTA 6 ALL SPECIALIST GARAGES with UNIQUE VEHICLE MODS', url: 'https://www.youtube.com/watch?v=8sSgnOjaKeY', note: 'Full kits at every specialist shop, including the motorcycle shops; no full kits for an off-roader at Vice Auto Customs; no mods on cars with a tracker; unregistered cars can be modified. Source transcript supplied to Leonida Racing. Transcript checked December 8, 2026.' },
      { label: 'TheJimmyJ57 — What Unique Mods each Mod Shop in GTA 6 Has for a Super Car', url: 'https://www.youtube.com/watch?v=zulYVRdEluw', note: 'An Emerus offered full kits at nine car mod shops; source transcript supplied to Leonida Racing. Transcript checked December 8, 2026.' },
      { label: 'KeenGamer — GTA 6: All 14 Mod Shop Locations and Vehicle Customization', url: 'https://www.keengamer.com/articles/guides/gta-6-all-14-mod-shop-locations-and-vehicle-customization/', note: 'All 14 shops including the motorcycle shops, full kit tiers, and shops appearing in the map list once discovered. Checked December 8, 2026.' },
      { label: 'GTA Boss — GTA 6 Car Customization: Mod Shops, Pay ’n’ Spray', url: 'https://www.gtaboss.gg/gta-6/guides/gta-6-car-customization', note: 'Motorcycle-only shops turn cars away; repairs before modifications. Checked December 8, 2026.' },
      { label: 'Bloxodes — GTA 6 Car Customization', url: 'https://bloxodes.com/articles/gta-6-car-customization', note: 'A damaged car must be repaired before modifications; undiscovered shops don’t appear in the map list. Checked December 8, 2026.' },
      { label: 'meowdb — GTA 6 Mod Shops', url: 'https://meowdb.com/gta6/mod-shops', note: 'Menu photos with full kit names and prices; unregistered cars can be modified. Checked December 8, 2026.' },
      { label: 'The Diesel Podcast — The EASIEST Way to Unlock COAL ROLL in GTA 6', url: 'https://www.youtube.com/watch?v=NMRfgDYWEks', note: 'Gold in all Thrillbilly Mud Club challenges unlocks the Coal Roll emission effect for selected vehicles; source transcript supplied to Leonida Racing. Transcript checked December 7, 2026.' },
      { label: 'The Fifth Skill — Another 99 Incredible Details in Grand Theft Auto 6', url: 'https://thefifthskill.com/another-99-incredible-details-in-grand-theft-auto-6/', note: 'Golds in all Thrillbilly events unlock the coal roll emission type. Checked December 7, 2026.' },
      { label: 'Strategy Guides — GTA 6 Thrillbilly Mud Club Races', url: 'https://www.strategyguides.app/guides/gta-6/gta-6-thrillbilly-mud-club-races', note: 'In-game notice: Coal Roll emission effect unlocked for selected vehicles. Checked December 7, 2026.' },
      { label: 'Games.gg — GTA 6 Guide: All Race Challenge Locations', url: 'https://games.gg/grand-theft-auto-vi/guides/all-race-challenge-locations-in-gta-6/', note: 'Six of the 13 Race Challenges are at the Thrillbilly Mud Club, with their gold targets. Checked December 7, 2026.' },
      { label: 'KhrazeGaming — DON’T Trust Your Vehicle STATS in GTA 6!', url: 'https://www.youtube.com/watch?v=dCqTPSLrfX8', note: 'Crash tests on front-, mid-, and rear-engine cars, bash bars, and Reduced Vehicle Damage; source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'Nitret — I Tested Every Supercar in GTA 6', url: 'https://www.youtube.com/watch?v=pfIcxkmf0oM', note: 'Exhaust adding Acceleration on the Cheetah ’95; source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'EenGamer — How to make ANY CAR Stronger in GTA 6', url: 'https://www.youtube.com/watch?v=Nrt1LkzI58M', note: 'Bash bars at One-Eyed Willie’s, crash tests with and without them on a Toros, Comet S2, and Sultan; source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'EenGamer — 50 Hidden Car Details I Found After 160 Hours in GTA 6', url: 'https://www.youtube.com/watch?v=TL7HSlX1Nxc', note: 'Street-only parts and the towing upgrade; source transcript supplied to Leonida Racing. Transcript checked November 30, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'January 2, 2027: spoilers previewed on a Sultan and a Growler, with and without the Track Racing Setup.' },
      { label: 'EenGamer — Nobody knows how Spoilers work in GTA 6', url: 'https://www.youtube.com/watch?v=MLcnlSde_Og', note: 'Spoiler stat changes and handling on several cars, active spoilers, and braking tests; source transcript supplied to Leonida Racing. Transcript checked November 29, 2026.' },
      { label: 'EenGamer — Nobody knows how Strength works in GTA 6', url: 'https://www.youtube.com/watch?v=5DjY0Q6L7DE', note: 'Strength upgrades, their stat changes, and crash tests; source transcript supplied to Leonida Racing. Transcript checked November 28, 2026.' },
      { label: 'Digital Car Addict — GTA 6 - Top 10 BEST Cars You NEED To Own!', url: 'https://www.youtube.com/watch?v=mCpWSBvyZ7A', note: 'Strength gains from off-road bumpers, the truck-bed cage, and bash bars, and the 7.5 Strength cap; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'EenGamer — Nobody knows how Snorkels work in GTA 6', url: 'https://www.youtube.com/watch?v=edqbcy1XVmQ', note: 'Wading depth with and without a snorkel; source transcript supplied to Leonida Racing. Transcript checked November 28, 2026.' },
      { label: 'PowerPyx — GTA 6 All Mod Shops', url: 'https://www.powerpyx.com/gta-6-all-mod-shops/', note: 'November 18, 2026: shop list, specialties, counties, and Ultimate Edition shops. Checked November 24, 2026.' },
      { label: 'Digital Car Addict — GTA 6: All 14 Mod Shops Explained', url: 'https://www.youtube.com/watch?v=ijiUKmXx69Y', note: 'Specialist via scan or vehicle menu, Whisler track parts, supported drift suspension, and underglow at Vice Auto Customs. Checked November 24, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: Jason’s ’70 Ganado with the Retro Build – Ultimate Edition at Coastal Auto Care. Menu tabs, build and wheel kits, staged upgrades, nitrous, part previews, bank-account requirements, and the $5,000 nitrous listing checked on this car. November 22, 2026: Whisler Motorsport at Gellhorn, described in the game as a mod shop for custom parts and track-racing cosmetics, with a racing specialty. November 23, 2026: wheel size option.' },
      { label: 'Rockstar Games — GTA VI Editions', url: R_EDITIONS, note: 'names and Ultimate Edition inclusion.' },
      { label: 'TheSixthAxis — GTA VI Ultimate Edition details', url: TSA, note: 'Rockstar press descriptions of the shops and their specialties.' },
    ],
  },
  {
    id: 'tires',
    images: [IMG.tireStyle],
    title: 'Tires: What Each Type Does',
    status: 'Reported by Players',
    paragraphs: [
      `Tires can change how a car handles on asphalt and dirt. Check the mod-shop stat preview before buying: not every tire is a performance upgrade. For example, <strong>Whisler Motorsport</strong> stocks Track, Drag, Performance, Sport, Vintage, and Rally tires; <strong>Wasteland Off-Road</strong> offers Rally, All-terrain, Extreme, Sand, and Paddle tires. The <strong>Euroform Automotive</strong> menu shown here includes Terada Sport Tires.`, // Codex 05.12.2026, decided by Fausto 06.12.,
      `Tires won’t turn a car into something it isn’t. Rally tires did little for sporty cars on dirt in these tests, so start with a car whose base handling suits the job. <strong>Vice Auto Customs</strong> also offers Drift tires.`,
      `On grass or gravel, track tires can leave you stuck. Even one wheel off the track costs a lot of time. How much grass hurts depends on the tires: off-road tires cope well, track tires are the worst. Once the front wheels are on grass, the car barely turns. If you get stuck, hold the touchpad on PS5 to respawn on the track.`,
      `Burnouts wear down the tread, and a long one pops the tires.`,
    ],
    table: {
      caption: 'Reported effects of car tires in GTA VI',
      head: ['Tire', 'On asphalt', 'Off-road', 'Use'],
      rows: [
        ['Track', 'Most grip', 'Least grip', 'Circuit racing'],
        ['Performance / Sport', 'Slightly less grip than Track', 'More grip than Track in EenGamer’s tests', 'Fast road driving'],
        ['Drag', 'Strong launches, little cornering grip', 'Poor', 'Straight-line runs'],
        ['Muscle', 'Similar to Drag, with better cornering', 'Reduced grip', 'Muscle cars'],
        ['Vintage', 'Lower grip', 'Very little grip', 'Classic styling'],
        ['Rally', 'Less grip', 'Little improvement on sporty cars', 'Dirt-capable cars'],
        ['All-terrain / Paddle', 'Usable grip', 'Usable grip', 'Mixed surfaces'],
        ['Extreme', 'Slightly less grip', 'Better', 'Off-road driving'],
        ['Sand', 'Slightly more grip', 'Worse, but a little better on sand', 'Sand driving'],
        ['Standard / Lowrider', 'Baseline', 'Baseline', 'Lowrider changes the look'],
      ],
    },
    sources: [
      { label: 'EenGamer — 50 Hidden Car Details I Found After 160 Hours in GTA 6', url: 'https://www.youtube.com/watch?v=TL7HSlX1Nxc', note: 'Burnouts wearing down the tread; source transcript supplied to Leonida Racing. Transcript checked November 30, 2026.' },
      { label: 'Sambo iRacing — GTA 6 Racetrack Guide | Location, Races & A Full Lap', url: 'https://www.youtube.com/watch?v=1jToICSmPes', note: 'Respawning after getting stuck off the track at Gellhorn; source transcript supplied to Leonida Racing. Transcript checked November 26, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 24, 2026: track tires at Gellhorn; leaving the track onto grass or gravel left the car stuck. November 26, 2026: tire previews checked at a mod shop.' },
      { label: 'EenGamer — What do the Race Tyres do in GTA 6?', url: 'https://www.youtube.com/watch?v=RDuzqlbhKgM', note: 'Tire comparisons; source transcript supplied to Leonida Racing. Transcript checked November 24, 2026.' },
      { label: 'EenGamer — I Tested ALL 18 Tyres in GTA 6', url: 'https://www.youtube.com/watch?v=BMCe6hSfBoQ', note: 'Car-tire effects and equivalent tire types; source transcript supplied to Leonida Racing. Transcript checked November 24, 2026.' },
      { label: 'Digital Car Addict — GTA 6: All 14 Mod Shops Explained', url: 'https://www.youtube.com/watch?v=ijiUKmXx69Y', note: 'Shop tire selections and Drift tire availability; source transcript supplied to Leonida Racing. Transcript checked November 24, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'Euroform Automotive Tire Style menu showing Terada Sport Tires; source screenshot supplied to Leonida Racing. Checked against the existing image description December 5, 2026.' },
    ],
  },
  {
    id: 'suspension',
    title: 'Suspension: Wheel Kits',
    images: [IMG.wheelKits],
    status: 'Reported by Players',
    paragraphs: [
      `Suspension comes as <strong>wheel kits</strong>, found under Pro Builds in the mod shop. There are 17 in total, but each car and shop offers only some of them. Jason’s ’70 Ganado at Coastal Auto Care, for example, has three: stock, raised, and lowered.`,
      `Lower kits give more grip on asphalt and less off-road. Higher kits do the opposite. Wheel kits also change a car’s ratings. On the Ganado, the lowered kit raised the road rating from 486 to 504, so a different kit can push a car out of a race’s rating range. For Gellhorn and other asphalt races, take Street Racing or Track Racing if your car and shop offer them. Compare the two in the preview first: some cars show more Asphalt Handling with Track Racing, others show the same with both, and Street Racing is cheaper and keeps more off-road grip. Examples are in our <a href="{base}labs/tuning-study/#wheels">tuning study</a>.`,
      `You can mix a wheel kit from one shop with tires from another, for example a Track Racing kit with off-road tires.`,
      // Short since 17.12.2026 (Fausto): the car list lives on guide/drifting/ (from the database).
      `The <strong>Drift Setup</strong> wheel kit is only sold at Vice Auto Customs, and only some cars can take it. See the <a href="{base}guide/drifting/#cars">cars that take it</a> in our drifting guide.`,
    ],
    table: {
      caption: 'Reported effects of wheel kits in GTA VI',
      head: ['Wheel kit', 'Good for', 'Watch out'],
      rows: [
        ['Stock', 'The baseline', '–'],
        ['Dropped Stance, Slammed Lowrider, Lowered', 'More grip, steadier in corners', 'Little ground clearance'],
        ['Cambered Stance', 'Looks', 'Hurts handling'],
        ['Street Racing, Track Racing', 'Best grip on asphalt, fast corners. Track Racing rates higher and grips more on some cars; on a Blista ’85, +34 road rating', 'Curbs in the city'],
        ['Classic Muscle', 'City driving, police chases, launches', 'A little less grip than the racing kits'],
        ['Drift', 'Drifting', 'Slides in normal driving'],
        ['Drag Stance', 'Drag launches', 'Almost no grip at the front'],
        ['Raised', 'Curbs, gravel roads', 'Less grip on asphalt'],
        ['Moderate Lift', 'Gravel and dirt roads', 'Not enough for rough terrain'],
        ['All-Terrain Lift', 'Most off-road routes', 'Can roll over'],
        ['Extreme Off-Road', 'Very rough tracks, big jumps', 'Slower on gravel, rolls easily'],
        ['Subtle, Medium, Full Donk (Ultimate Edition)', 'Looks, curbs, bumps', 'More understeer the higher you go'],
      ],
    },
    sources: [
      { label: 'StevieWunderKid — ALL Confirmed Drift Setup Cars in GTA 6 (So Far!)', url: 'https://www.youtube.com/watch?v=kIVp5xY_WRg', note: 'Thirteen cars that take the Drift Setup wheel kit, found by the creator and his community; Vice Auto Customs only; the list may not be complete. Source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'StxnceUK — How Good Is GTA 6’s DRIFT Upgrade?', url: 'https://www.youtube.com/watch?v=qV2CFIpBpl8', note: 'Drift Setup on a stock Futo and a Sentinel ’85, before and after engine, transmission, and turbo upgrades; source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 8, 2026: Blista ’85 with engine, turbo, and transmission upgrades: Track Racing Setup instead of Street Racing Setup added 0.6 Asphalt Handling and 34 road rating.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 20, 2026: a wheel kit from one shop combined with tires from another.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: Wheel Kits under Pro Builds on Jason’s ’70 Ganado at Coastal Auto Care: Stock Calibration, Raised Suspension Kit, and Lowered Suspension Kit, with stat and rating previews.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'January 2, 2027: Street Racing Setup and Track Racing Setup compared on a Sultan and a Growler.' },
      { label: 'EenGamer — I Tested all 17 Wheel Kits in GTA 6', url: 'https://www.youtube.com/watch?v=5oc35fKqtlQ', note: 'Handling of all 17 wheel kits, Street Racing versus Track Racing, and Donk kits in the Ultimate Edition; source transcript supplied to Leonida Racing. Transcript checked November 26, 2026.' },
    ],
  },
  {
    id: 'racing',
    images: [IMG.circuitRace, IMG.streetRace],
    title: 'Racing in GTA VI',
    status: 'Tested in the game',
    paragraphs: [
      `GTA VI has circuit, street, off-road, elimination, and demolition races in story mode.`,
      // Link to the race locations page (Fausto 22.12.2026).
      `Every race with its rating, laps and field size, plus a map link for each, is in our <a href="{base}guide/races/">race locations guide</a>.`,
      // Six series + table: draft-claude 27.11.2026 (Fausto: reliable data belongs in the guide), Codex review pending (DEC-0088)
      `Story mode groups its races into six series: <strong>Hit and Run VC</strong> street races in Vice City, <strong>Animal Crackers</strong>, the events at <strong>Gellhorn International Raceway</strong>, elimination races at <strong>Boone Speedway</strong>, demolition races at <strong>Ambrosia Raceway</strong>, and the <strong>Thrillbilly Mud Club</strong>. The table below shows where each series races. Race venues show up on the map as blue icons once you get close.`,
      `Story mode has <strong>40 unique races</strong>. Win 20 different races for <strong>Earn Cash, Not Kudos</strong>, or 30 for the racing requirement toward 100% completion. Repeating the same race does not add another unique win.`,
      `The <strong>13 Race Challenges</strong> are a separate category, with time or score targets and bronze, silver, and gold medals. You need gold in 10 of them for 100% completion.`,
      `At <strong>Keep It PG</strong>, the event menu lists the lap count, field size, maximum payout, and accepted car ratings. You can compare those details before choosing your car.`,
      `At Gellhorn, races charge an entry fee, with a rental fee on top if you borrow a car. Only the top three get paid. A win covers those costs and leaves a profit, but finish fourth or lower in a rental and you lose money. In the races we played, the AI used heavy rubber-banding: rivals slowed sharply when we fell behind and caught up quickly when we pulled away. In corners, stay on the inside. Go around the outside and AI drivers tend to push you wide. Slipstream works, for you and the AI. Use it to close up and pass on the straights, and watch your mirror into braking zones: a rival in your slipstream often brakes too late and runs into the back of you.`,
      `Restarting a race repairs your car, so you can practice a route as often as you like without paying for repairs.`,
      `Nitrous returns as an upgrade: on Jason’s ’70 Ganado, it sits under <strong>Boost</strong> in the Performance menu. Nitrous is allowed in Gellhorn races, and it doesn’t count toward the road rating. In our tests on two cars, nitrous raised the Speed and Acceleration bars but left the rating unchanged, while even a level 1 transmission upgrade moved it. So nitrous won’t push your car out of a race’s rating range. A full charge lasts about 3 seconds and refills in about 30, whether you’re driving or standing still. Don’t save it up: once the bar is full, nothing more comes in. Empty it and it starts refilling right away.`,
      // Staying under 780 (Fausto 01.01.2027). Ratings read in game: Lowline 756 / 741, Growler 787. Supercharger only as a way to stay under the limit.
      `Racing under a 780 limit? Some cars fit even when fully upgraded: our <a href="{base}cars/vehicles/vapid-lowline/">Lowline</a> rates 756. The <a href="{base}cars/vehicles/pfister-growler/">Growler</a> lands at 787 with the turbo, just over. Switch to the supercharger, which shows a lower rating but is only slightly slower in our <a href="{base}labs/supercharger-vs-turbo/">supercharger vs. turbo test</a>. Ours came in at 775 that way, the same as EenGamer’s. If you still have to leave something out, give up some power before you give up grip.`,
      // Rating vs. lap time (Fausto 02.01.2027): Sultan and Growler laps by CARFEINE and Hudsonjay2 (Hornet Growler), no nitrous, track limits respected.
      `Don’t pick a car by its rating alone. Fully tuned, a <a href="{base}cars/vehicles/emperor-sultan/">Sultan</a> with the turbo rates almost the same as a Growler with the supercharger and shows more Speed. Around Gellhorn the Growler is still clearly faster, also for the drivers who have set laps in both. It shows a lot more Asphalt Handling. On a track with many corners, look at that stat first.`,
      `For your own car comparisons, keep <strong>top speed</strong> separate from <strong>lap time</strong>. One measures speed; the other includes the corners, braking, and acceleration of a particular route. The Gellhorn lap ranking uses the fastest published Time Attack lap for each car. Open the leaderboard to compare drivers and check the details of individual runs.`,
      `Some hot-lap drivers knock body panels off their car on purpose to save weight. In our dragstrip test, it worked: a fully upgraded <a href="{base}cars/vehicles/progen-emerus/">Emerus</a> was about 0.12 seconds faster without its doors and about 0.2 seconds, or 2%, faster without its doors and front fenders. That’s one car on a straight line so far. Whether it costs grip in corners hasn’t been tested yet. All 15 runs and the method are in our <a href="{base}labs/weight-reduction/">weight reduction test</a>. <a href="https://www.youtube.com/watch?v=gRIkoJBa2U4">Watch the test</a>.`,
    ],
    cta: { label: 'Go to Time Attack', href: 'time-attack/gellhorn-international-raceway/' },
    table: {
      caption: 'GTA VI race series and where to find them',
      head: ['Series', 'Races', 'Type', 'Where'],
      rows: [
        ['Hit and Run VC', '9', 'Street races', 'Vice City: Salton (3), La Perle (2), Ocean Beach (2), Gloriana Key (2)'],
        ['Animal Crackers', '8', 'Not confirmed yet', 'Lummox and Mariana counties: Grayson, Redshaw’s, Ranchers, Big Pine (2 each)'],
        ['Gellhorn International Raceway', '11', 'Circuit races, starting with the Keep It PG series', 'Kelly County, south of Port Gellhorn'],
        ['Boone Speedway', '2', 'Elimination races', 'Vice-Dale County, southwest corner of Hamlet'],
        ['Ambrosia Raceway', '2', 'Demolition races', 'Kelly County, Ambrosia area'],
        ['Thrillbilly Mud Club', '8', 'Dirt track (6) and oval (2)', 'North Kelly County'],
      ],
    },
    sources: [
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'January 2, 2027: nitrous on a Sultan measured from video: 3 seconds to empty, 30 seconds to refill, driving and standing still.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'January 2, 2027: fully tuned Sultan (turbo, no spoiler) at 769 road rating; fully tuned Growler at 775 with the supercharger and 787 with the turbo. Gellhorn laps from our leaderboard.' },
      { label: 'EenGamer — The FASTEST Cars for Racing in GTA 6! (ALL Races)', url: 'https://youtu.be/XdFYwY4uWEM', note: 'Growler with a supercharger at a 775 road rating; source transcript supplied to Leonida Racing. Transcript checked December 9, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 22–29, 2026: road ratings of a fully upgraded Lowline (756 with the turbo, 741 with the supercharger) and Growler (787 with the turbo).' },
      { label: 'EenGamer — You’re Racing WRONG in GTA 6… (Do This Instead)', url: 'https://www.youtube.com/watch?v=K0ZyJlYewgs', note: 'AI drivers using the slipstream and hitting the car ahead under braking; source transcript supplied to Leonida Racing. Transcript checked December 7, 2026.' },
      { label: 'Leonida Racing — GTA 6 Weight Reduction Test', url: 'https://www.youtube.com/watch?v=gRIkoJBa2U4', note: 'December 5, 2026: fully upgraded Emerus on the Gellhorn dragstrip, five runs each intact, without doors, and without doors and front fenders.' },
      { label: 'Sambo iRacing — GTA 6 Racetrack Guide | Location, Races & A Full Lap', url: 'https://www.youtube.com/watch?v=1jToICSmPes', note: 'Prize money for the top three only, respawning, and AI behavior on the outside line at Gellhorn; source transcript supplied to Leonida Racing. Transcript checked November 26, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: Keep It PG event menu at Gellhorn checked for laps, field size, maximum payout, and the accepted road-rating range. Nitrous checked in the Performance menu at Coastal Auto Care. November 21, 2026: entry fees and heavy rubber-banding in our Gellhorn races. November 22, 2026: race series and race counts checked in the Progress menu. November 24, 2026: nitrous allowed in Gellhorn races. November 26, 2026: road rating unchanged with and without nitrous (Andrew Node’s Thrax, 857). December 7, 2026: Übermacht APOC in the mod shop, nitrous added Speed +0.3 and Acceleration +0.4, road rating unchanged; Transmission Upgrade Level 1 on the same car added Acceleration +0.1 and raised the road rating by 3. November 26, 2026: prize money only for the top three, touchpad respawn on PS5, and AI drivers pushing you wide on the outside line confirmed. December 7, 2026: slipstream confirmed in races.' },
      { label: 'PowerPyx — GTA 6 All Unique Race Locations', url: 'https://www.powerpyx.com/gta-6-all-unique-race-locations-racing-activities/', note: 'November 18, 2026: 40 unique races, 20 different wins for Earn Cash, Not Kudos, 30 for 100% completion, entry and rental fees, and winning for a profit. Six series with race counts, race types and locations, blue map icons. Checked November 27, 2026; series and race counts match our Progress-menu check.' },
      { label: 'PowerPyx — GTA 6 All Race Challenge Locations & Gold Medals', url: 'https://www.powerpyx.com/gta-6-all-race-challenge-locations-gold-medals/', note: 'November 18, 2026: 13 separate medal challenges, with 10 gold medals required for 100% completion. Checked November 22, 2026.' },
    ],
  },
  {
    // Drifting: short summary since 17.12.2026 (Fausto); the full guide lives on guide/drifting/ (Claude, Fausto approved 17.12.).
    id: 'drifting',
    title: 'Drifting: Building a Drift Car',
    status: 'Reported by Players',
    paragraphs: [
      `Drifting in GTA VI starts with the <strong>Drift Setup</strong> wheel kit at <strong>Vice Auto Customs</strong>. Only some cars can take it. Our <a href="{base}guide/drifting/">drifting guide</a> lists them and shows how to build a drift car and hold a slide.`,
    ],
    cta: { label: 'Open the drifting guide', href: 'guide/drifting/' },
    sources: [
      { label: 'StevieWunderKid — ALL Confirmed Drift Setup Cars in GTA 6 (So Far!)', url: 'https://www.youtube.com/watch?v=kIVp5xY_WRg', note: 'Cars that take the Drift Setup wheel kit; Vice Auto Customs only. Source transcript supplied to Leonida Racing. Transcript checked December 4, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'Drift Setup offered for the Sultan; Blista ’85 and Penumbra FF ’97 checked without it (December 2026).' },
    ],
  },
  {
    id: 'gellhorn',
    images: [IMG.gellhornFinish, IMG.gellhornSign, IMG.gellhornMap],
    title: 'Gellhorn Motorsports Park',
    status: 'Tested in the game',
    paragraphs: [
      `Gellhorn International Raceway is a playable race venue south of Port Gellhorn. Earlier GTA games had stadium events, small ovals, and improvised routes, but never a permanent road course built into the map.`,
      // Short summary since 29.11.2026 (Fausto): details live on guide/gellhorn-motorsports-park/. Claude placeholder, Codex review pending.
      `The <strong>Gellhorn Motorsports Park</strong> around the circuit has three race series: <strong>Keep It PG</strong> for amateurs (cars rated 500–780), <strong>Supercars</strong> (700–999), and <strong>Superbikes</strong>. The introduction race unlocks Keep It PG, and placing there opens up more, for 11 races at the track. Race your own car if its rating fits, or rent a race-prepared car in the paddock. The park also has the <strong>Gellhorn Dragway</strong> and <strong>Whisler Motorsport</strong>, a mod shop for track builds. Leonida Racing runs its <a href="{base}time-attack/gellhorn-international-raceway/">Time Attack</a> on the Gellhorn Raceway Time Trial.`,
      `Eight of its corners resemble real circuits, from Suzuka’s 130R to the Nürburgring’s Karussell and the Corkscrew at Laguna Seca. Our <a href="{base}guide/gellhorn-motorsports-park/">Gellhorn Motorsports Park guide</a> lists every race with buy-ins, rentals, and prizes, and shows each corner from the air.`,
      `Rockstar’s research for GTA VI also included a Florida racetrack. In a November 2026 interview with The Guardian, Rockstar North co-studio head Rob Nelson recalled visiting a racetrack a few hours after a night in a Miami club. The coverage does not name the track or say whether the visit was tied to Gellhorn.`,
    ],
    cta: { label: 'Open the Gellhorn guide', href: 'guide/gellhorn-motorsports-park/' },
    sources: [
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: Gellhorn International Raceway in story mode, south of Port Gellhorn. Keep It PG checked with Basic Loop, Short Loop, Intermediate Loop CCW, and Long Loop; our races had 16 cars, with three laps on the Short Loop and five on the Basic Loop. Own-car entry and the Cypher, Buffalo ’19, and Chavos XS rentals checked. Rallycross Loop and Intermediate Loop CCW seen in the layout menu. November 27, 2026: aerial check of the track; the final corner matches Sebring’s Turn 17, and corners match Suzuka’s 130R, the Karussell, the Corkscrew, Knockhill, Istanbul Park Turn 8, and Monza’s Parabolica. One sequence likely follows the Porsche Curves. November 28, 2026: helicopter flight and lap; all eight corners matched, Sebring start-finish area, pit building, and paddock; rentals in the paddock; Whisler Motorsport at the park entrance, with track tires and no track suspension; layout names Basic, Short, Intermediate, and Long Loop. Race series read in the paddock: Keep It PG (five races, buy-in $500, rentals from $300, rating 500–780), Supercars (three races, buy-in $800, rentals from $600, rating 700–999), Superbikes; layouts Basic Loop, Basic Loop CCW, Short Loop, Intermediate Loop, Intermediate Loop CCW, Long Loop, Full Loop, and Rallycross Loop.' },
      { label: 'Sportskeeda — Rockstar congratulates its racing team on winning 24 Hours of Nürburgring', url: 'https://sportskeeda.com/gta/news-rockstar-congratulates-racing-team-winning-24-hours-nurburgring-shares-connection-gta-5', note: 'December 2022: Rockstar Newswire post on Rockstar Racing, a team of Rockstar North developers, winning the V4 division of the Nürburgring 24 Hours. Checked November 28, 2026.' },
      { label: 'The Day (The Washington Post) — How gaming developers became unlikely motorsports champions', url: 'https://www.theday.com/?p=372149', note: 'Rockstar Racing’s V4 division win at the Nürburgring 24 Hours. Checked November 28, 2026.' },
      { label: 'Porsche Newsroom — Knockhill Racing Circuit', url: 'https://newsroom.porsche.com/en/press-kits/718-spyder-cayman-gt4/der-knockhill-racing-circuit.html', note: 'Knockhill can be reached by car from Edinburgh within 45 minutes. Checked November 28, 2026.' },
      { label: 'PowerPyx — GTA 6 All Unique Race Locations', url: 'https://www.powerpyx.com/gta-6-all-unique-race-locations-racing-activities/', note: 'November 18, 2026: Gellhorn Raceway – Introduction unlocks the five-race Keep It PG series; 11 races at the track. Checked November 21, 2026.' },
      { label: 'Saukko505 — GTA 6 Has The Craziest Race Track EVER', url: 'https://www.youtube.com/watch?v=VE6hoeNapgQ', note: 'Pre-launch breakdown built from the leaked map and height map: Sebring paddock and start-finish, Nürburgring Karussell, Laguna Seca Corkscrew, Istanbul Park Turn 8, Monza Parabolica, and the Porsche Curves. Cross-checked against post-launch comparisons on November 27, 2026; Karussell, Corkscrew, and Sebring are named by all of them.' },
      { label: 'Motor1 — GTA 6 Is Finally Getting Real Racing', url: 'https://www.motor1.com/news/806207/grand-theft-auto-6-race-track-leaked/', note: 'updated August 27, 2026: earlier GTA games had small ovals, dirt tracks, and improvised routes, but no dedicated asphalt road course. Elements of Sebring, the Nürburgring, and Monza, but not a copy of any one track.' },
      { label: 'RockstarINTEL — New GTA VI Interview Reveals More Gameplay Features', url: 'https://rockstarintel.com/new-gta-vi-interview-reveals-more-gameplay-features/', note: 'November 2026: secondary coverage of The Guardian interview with Rob Nelson, including the racetrack visit during Florida research. Checked November 13, 2026.' },
    ],
  },
  {
    id: 'theft',
    images: [IMG.slimJim, IMG.leonidaAutoWorld],
    title: 'Stealing, Scanning, Selling, and Registering Cars',
    status: 'Rockstar Interview',
    paragraphs: [
      `Stealing a parked car in GTA VI is no longer described as the same one-button job for every vehicle. Nelson says some cars remain inaccessible early in the story until Jason or Lucia obtains the right tools. Drivers can still be carjacked, but unattended vehicles may demand a quieter or more technical approach.`,
      `Check the car before you commit. Nelson describes a <strong>phone scanner</strong> that shows whether a vehicle is locked, has an alarm, or carries a tracker. It also shows what the car is worth at a Pay ’n’ Spray or specialty car fence and how much it would cost to register it for yourself. A Slim Jim works for one car; another needs a key cloner.`,
      `Moses gives you the <strong>Slim Jim</strong> during the Chapter 2 mission <strong>Moses</strong>. It opens a locked car without breaking the window or setting off the alarm. Cars with keyless ignition still need the key cloner.`,
      `With the roof down, you can jump straight into a convertible without a Slim Jim. You still have to hotwire it or clone the key to start it.`,
      `The key cloner comes through the story. In Chapter 3, Randy provides it during his job to steal a Zorrusso; install it through your phone’s settings. Scan a car with WAINK to see whether it needs the key cloner.`,
      `Some keyless cars fight back with an <strong>Autonomous Security System</strong>. After you unlock one with the key cloner and get in, the car can lock its doors and announce that it’s driving you to the police. It doesn’t happen every time, and we’ve seen it on different models. Smash a window from the inside to climb out, but the car is lost.`,
      `Edge identifies <strong>WAINK</strong> as the app listing cars wanted by fences, including their security and tracking details. The fence usually has equipment to block a tracker’s signal at the drop-off.`,
      `To keep an eligible stolen car, register it as a personal vehicle. In Chapter 2, Moses in Port Gellhorn handles cars without trackers; respray the car, then choose <strong>Register</strong>. The first registration during his introduction is free. After <strong>Welcome to Vice City</strong> in Chapter 3, Pay ’n’ Spray shops can also register cars with standard trackers. Cars with an <strong>advanced tracker</strong> take longer. Work through Randy’s jobs until he sends you for a Mamba GT in Chapter 4 (“¡Dale Mamba!”). After you deliver it, Randy calls, and from then on every Pay ’n’ Spray registers and buys cars with advanced trackers. Check the scan before taking a car you want to keep. Nelson told Famitsu that unregistered stolen cars disappear when the game restarts.`,
      `To sell a stolen car, check its tracker first. Moses buys cars without one, and Pay ’n’ Spray shops take cars with a standard tracker from Chapter 3. Randy in Balsero buys selected high-end cars after his Zorrusso job. The scan shows which buyers want the car.`,
      `An <strong>advanced tracker</strong> can turn a slow getaway into a police alert: Nelson says it pings your location when you drive too slowly. Condition matters at delivery, too. A car fence pays less for damage, and you can repair the car before selling it.`,
      `<strong>Pay ’n’ Spray</strong> repairs engine and body damage. It can also respray a car the police are looking for, which clears its vehicle heat. That respray is a quick fix in a basic color, not a custom paint job; for that, go to a mod shop. You can’t pull in while the police can see you.`,
      `If the police have your description but not your car’s, a dark window tint won’t hide you. In tests with and without the darkest tint, officers took about as long to recognize the driver either way. Ducking works better: hold Circle on PS5 while driving, and police standing right next to the car take noticeably longer to spot you.`,
      `The driver can be a problem before you even reach the ignition. Edge describes motorists who flee and others who fight back with a weapon. An owner can also report a theft after you have driven away.`,
      `A car fence can also point you toward a specific job. In the demo, one has supplied a door code for a <strong>police impound lot</strong>, where Jason and Lucia can steal the requested car together or alone. This is a theft job, not an explanation of how to recover your own impounded vehicle. Nelson also says there are points in the story where earning money through activities such as stealing and selling cars is needed to advance the mission flow.`,
    ],
    sources: [
      { label: 'TheXclusiveAce — The Truth About Tinted Windows in GTA 6', url: 'https://www.youtube.com/watch?v=Jb1IYHk6bPw', note: 'Repeated tests with no tint and the darkest tint, with and without ducking, while police have the player’s description. Transcript checked December 21, 2026.' },
      { label: 'KhrazeGaming — GTA 6 How To Actually Remove Advanced Tracker', url: 'https://www.youtube.com/watch?v=RlUnos2T69M', note: 'Randy’s questline from the key cloner to “¡Dale Mamba!”; Pay ’n’ Spray registers advanced-tracker cars after Randy’s call; source transcript supplied to Leonida Racing. Transcript checked December 7, 2026.' },
      { label: 'VICE — GTA 6 Advanced Tracker Removal Explained', url: 'https://www.vice.com/en/article/gta-6-advanced-tracker-removal/', note: 'Deliver the Mamba GT to Randy in Chapter 4, wait for his call, then register or sell advanced-tracker cars at any Pay ’n’ Spray. Checked December 7, 2026.' },
      { label: 'PowerPyx — GTA 6 How to Register Advanced Tracker Cars', url: 'https://www.powerpyx.com/?p=380683', note: 'Randy’s questline: Clonin’ Keys, Makin’ G’s, Randy’s Wish List, then Dale Mamba. Checked December 7, 2026.' },
      { label: 'EenGamer — 50 Hidden Car Details I Found After 160 Hours in GTA 6', url: 'https://www.youtube.com/watch?v=TL7HSlX1Nxc', note: 'Entering convertibles without a Slim Jim; source transcript supplied to Leonida Racing. Transcript checked November 30, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 26, 2026: Übermacht Cypher unlocked with the key cloner; its Autonomous Security System locked the doors and announced a drive to the police. Escaped by smashing a window from the inside. Seen on different models, not every time.' },
      { label: 'IGN — GTA 6: The Big Interview', url: IGN_FULL, note: 'October 7, 2026; July demonstration.' },
      { label: 'Famitsu — Exclusive Interview with Rob Nelson', url: FAMITSU, note: 'August 28, 2026: vehicle registration, three initial storage spaces, purchasable garages, and the persistence rules for unregistered stolen vehicles.' },
      { label: 'Edge / GamesRadar — Grand Theft Auto VI exclusive: The state that never sleeps', url: EDGE_GR, note: 'October 29, 2026: WAINK, car security, trackers, and delivery condition. Checked October 30, 2026.' },
      { label: 'PowerPyx — GTA 6 How to Get Key Cloner', url: 'https://www.powerpyx.com/gta-6-how-to-get-key-cloner/', note: 'November 18, 2026: Chapter 3 story unlock during Randy’s Zorrusso job; vehicle scans identify key cloner requirements. Checked November 21, 2026.' },
      { label: 'GAMES.GG — Key Cloner Guide: How to Get It in Grand Theft Auto 6', url: 'https://games.gg/grand-theft-auto-vi/guides/grand-theft-auto-6-how-to-get-the-key-cloner/', note: 'November 19, 2026: phone settings installation during Randy’s Zorrusso assignment. Checked November 21, 2026.' },
      { label: 'GamesRadar — How to respray cars in GTA 6', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-respray-cars-how-to/', note: 'November 2026: a Pay ’n’ Spray respray removes vehicle heat; no entry while the police can see you. Checked November 21, 2026.' },
      { label: 'MetaForge — GTA 6 Pay ’n’ Spray Locations', url: 'https://metaforge.app/gta-6/gta-6-pay-n-spray-locations-how-to-lose-the-cops', note: 'November 2026: Repair covers engine and collision damage; Respray changes the color. Checked November 21, 2026.' },
      { label: 'Output Lag — GTA 6 How to Keep Stolen Cars and Register Them', url: 'https://outputlag.com/guides/gta-6-keep-register-cars/', note: 'November 2026: Pay ’n’ Spray resprays in basic colors only; full paint is at mod shops. Checked November 21, 2026.' },
      { label: 'PC Gamer — How to get a slim jim in GTA 6', url: 'https://www.pcgamer.com/games/grand-theft-auto/gta-6-slim-jim/', note: 'November 18, 2026: Chapter 2 Moses unlock, quiet entry, and the separate requirement for keyless ignition. Checked November 22, 2026.' },
      { label: 'PowerPyx — GTA 6 Moses walkthrough', url: 'https://www.powerpyx.com/gta-6-moses-take-a-vehicle-to-moses-walkthrough/', note: 'November 18, 2026: Slim Jim, untracked cars, respray before registration, and the first free registration. Checked November 22, 2026.' },
      { label: 'PowerPyx — GTA 6 Welcome to Vice City walkthrough', url: 'https://www.powerpyx.com/gta-6-welcome-to-vice-city-walkthrough/', note: 'November 18, 2026: standard-tracker sales and registration at Pay ’n’ Spray unlock after this Chapter 3 mission. Checked November 22, 2026.' },
      { label: 'PC Gamer — GTA 6 fence locations', url: 'https://www.pcgamer.com/games/grand-theft-auto/gta-6-fence-locations/', note: 'November 18, 2026: Moses in Port Gellhorn and Randy’s high-end car business in Balsero. Checked November 22, 2026.' },
    ],
  },
  {
    // Fausto 23.11.2026 (DEC-0247/0248). COPY: Claude draft -> Codex review (DEC-0088).
    id: 'money',
    title: 'Making Money with Stolen Cars',
    images: [IMG.randyBoard],
    status: 'Tested in the game',
    paragraphs: [
      `You can’t buy a car in GTA VI, but you can make money with one. Every scan in the <strong>WAiNK</strong> app shows two numbers that matter: <strong>Sell Value</strong>, what a buyer pays you for that car, and <strong>Cost to Register</strong>, what it costs to keep it.`,
      `Keeping a car can cost much more than selling it earns. Our Bravado Banshee scan showed a sell value of $6,650 and a registration cost of $24,500. Compare both before deciding which cars to keep.`, // Codex 30.11.2026, approved by Fausto 01.12.,
      `Registering a car just to sell it for more doesn’t pay off. Our Emancipator Stallion was worth $2,900 before we registered it and $5,350 after, but registering it costs $10,650. Only register the cars you want to keep.`, // Fausto 01.01.2027
      `The cost to register belongs to the model. Every time we scanned the same model, it showed the same cost to register. Each car page on Leonida Racing lists it.`,
      `Sell values can vary between cars of the same model. Body condition made no measurable difference in our scans. Our car pages show the highest qualifying sell value we have recorded, so check the car’s current <strong>WAiNK</strong> scan before selling. For buyers and repairs, see <a href="{base}guide/#theft">Stealing, Scanning, Selling, and Registering Cars</a>.`, // Codex 05.12.2026 (DEC-0267), decided by Fausto 06.12.
      `<strong>RK$</strong> marks Randy’s offer when we have no qualifying regular sell value. A regular sale can pay less.`, // Codex 05.12.2026, decided by Fausto 06.12.
      // Moses / Randy / best cars to sell (Fausto 09.12.2026, GSC queries). COPY: Claude draft -> Codex review (DEC-0088).
      `Your first registration with <strong>Moses</strong> is free, and it happens during his Chapter 2 mission, so you can’t save it for later. Choose a car without a tracker that would otherwise cost a lot to register. The best use of it is a tracker-free Standout that needs no key cloner: the Royal Ruby Emerus, a supercar in an open garage at the guarded Vespucci Mansion on Vespucci Island. Scan it with WAiNK first, as a few players have reported a tracker on it. Steal it before you start the Moses mission, because Standouts stop spawning once it begins, and note that registering a Standout replaces its unique name and its plate. The Black Moth Kamacho at the safehouse in Watson Bay is a tougher off-road alternative. If you’d rather keep a regular car, popular picks are the Vapid Dominator, with a cost to register of {vapid-dominator.register}, and the green Penumbra FF ’97 hidden on Vespucci Island at {maibatsu-penumbra-ff.register}. Our ranking of the <a href="{base}cars/rankings/most-expensive/">most expensive cars to register</a> shows what else the free slot could save.`,
      `<strong>Randy’s Wish List</strong> pays best. After his Zorrusso job in Chapter 3 (“Clonin’ Keys, Makin’ G’s”), Randy at Leonida Auto World wants 16 of the 20 cars on his “Wanted” board (the other four are already crossed off), from the Ascot Paragon and Piccia Furia to the Benefactor Dubsta and Bravado Banshee. The Mamba GT ’64 and, last of all, the Truffade Thrax follow as separate jobs. Pricier cars pay more, and a car in perfect condition earns a bonus of up to about $10,000, so repair it before delivery. Finishing the list pays $25,000 and earns the Supply & Demand trophy, Raul’s Tempesta, and the Domestic Timbers garage.`,
      `For regular sales, our <a href="{base}cars/rankings/most-valuable/">most valuable cars</a> ranking lists the highest sell values we have recorded, so you can see which cars are worth stealing for cash.`,
      `GTA+ members earn 10% more when they sell a vehicle they own.`,
      `Space is the real limit. You can own up to 22 cars in the standard game, so every car you register should earn its spot. Plan your garages on Leonida Racing and see which spaces are still free.`,
      `How we read and record these values: <a href="{base}cars/how-we-measure/">How we measure</a>.`,
    ],
    cta: { label: 'Manage your garages', href: 'account/#garages' },
    sources: [
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 21–23, 2026: WAiNK scans of 15 cars with sell value, cost to register and body condition; repeat scans of the Itali RSX and Granger 3600LX showed the same cost to register. November 27, 2026: repeat-scan comparison; no measurable body-condition effect on sell value.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 29, 2026: sell value of the Emancipator Stallion before and after registration, without the GTA+ bonus.' },
      { label: 'Leonida Racing — Sell value display', url: '', note: 'The displayed sell value is the highest regular scan worth at least 20% of the cost to register, with a labelled RK$ fallback (Randy’s offer). Rule agreed December 1, 2026.' },
      { label: 'Rockstar Games — GTA+', url: 'https://www.rockstargames.com/VI/gta-plus', note: 'Increased Sell Value: 10% more on owned vehicle sales. Checked November 23, 2026.' },
      { label: 'KeenGamer — 3 Best Cars to Register for Free at Moses’s Garage', url: 'https://www.keengamer.com/articles/guides/gta-6-3-best-cars-to-register-for-free-at-mosess-garage/', note: 'Vapid Dominator as a free-registration pick. Checked December 9, 2026.' },
      { label: 'Beebom — Best Cars to Register with Moses in GTA 6 Chapter 2', url: 'https://beebom.com/gta-6-best-cars-to-register-with-moses/', note: 'Penumbra FF on Vespucci Island and the Vapid Dominator as free-registration picks. Checked December 9, 2026.' },
      { label: 'GAMES.GG — Best Car to Take to Moses in Grand Theft Auto 6', url: 'https://games.gg/grand-theft-auto-vi/guides/best-car-to-take-to-moses-grand-theft-auto-6-picks-and-rules/', note: 'Tracker-free cars only; Black Moth Kamacho at the Watson Bay safehouse; Penumbra FF in a Vespucci Island garage. Checked December 9, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'Randy’s “Wanted” board at Leonida Auto World: 20 cars, read from our screenshots (December 9, 2026).' },
      { label: 'GTA6Chapter — GTA 6 Chapter 2 Cars', url: 'https://gta6chapter.com/chapter-2/cars', note: 'Royal Ruby Emerus at the Vespucci Mansion: untracked, no key cloner, so Moses can register it; no trunk space. Checked December 9, 2026.' },
      { label: 'U7BUY — GTA 6 Royal Ruby Emerus Location', url: 'https://www.u7buy.com/blog/gta-6-royal-ruby-emerus-location/', note: 'Open garage at the guarded Vespucci Mansion; unlocked, alarm off, no tracker at launch, though some players report one after an update. Checked December 9, 2026.' },
      { label: 'Rosenberry Rooms — Best Cars to Register with Moses in GTA 6 Chapter 2', url: 'https://www.rosenberryrooms.com/best-cars-to-register-with-moses-in-gta-6-chapter-2/', note: 'Black Moth Kamacho as a tracker-free Standout pick; Standout spawns switch off once the Moses mission starts. Checked December 9, 2026.' },
      { label: 'Of Zen and Computing — Best Cars to Register with Moses in GTA 6 Chapter 2', url: 'https://www.ofzenandcomputing.com/best-cars-to-register-with-moses-in-gta-6-chapter-2/', note: 'One-time spawns like the Black Moth Kamacho vanish once the Moses mission begins. Checked December 9, 2026.' },
      { label: 'GamesFuze — GTA 6 Car Registration Guide', url: 'https://gamesfuze.com/guides/gta-6-car-registration-guide-unique-cars-plates-original-paint/', note: 'Registering a Standout removes its unique name and replaces its plate. Checked December 9, 2026.' },
      { label: 'MeowDB — How to register a car in GTA 6', url: 'https://meowdb.com/gta6/register-a-car', note: 'The game warns that a unique vehicle loses its name when registered. Checked December 9, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'The free first registration can’t be saved for later (Fausto, December 9, 2026).' },
      { label: 'AlcastHQ — GTA 6 Randy’s Wish List', url: 'https://alcasthq.com/?p=89035', note: 'Unlock after Clonin’ Keys, Makin’ G’s; list with the Mamba GT and the Thrax last; condition bonus of up to $10,000; Raul’s Tempesta and Supply & Demand for finishing. Checked December 9, 2026.' },
      { label: 'U7BUY — GTA 6 Randy’s Wish List', url: 'https://www.u7buy.com/blog/gta-6-randys-wish-list/', note: 'Same list and order of the final requests; condition bonus of up to about $10,000; $25,000, Raul’s Tempesta, Domestic Timbers, and Supply & Demand for finishing. Checked December 9, 2026.' },
      { label: 'GTABoss — GTA 6 Randy’s Wish List', url: 'https://www.gtaboss.gg/gta-6/guides/gta-6-randys-wish-list', note: 'Completion reward: $25,000, Raul’s Tempesta, a Balsero garage, and Supply & Demand; Cypher, Carbonizzare, Neon, and Zorrusso already crossed off the board. Checked December 28, 2026.' },
      { label: 'GTABase — GTA 6 Cars & Vehicles Database', url: 'https://www.gtabase.com/gta-6/vehicles/', note: '16 garage spots plus two personal vehicles, 18 in total. Checked November 23, 2026.' },
    ],
  },
  {
    id: 'heat',
    title: 'Heat, Police Recognition, and Getaways',
    status: 'Rockstar Interview',
    images: [IMG.heatOutfit, IMG.heatPolice],
    paragraphs: [
      `The police response depends on what has been reported and what officers know. Nelson says a crime needs a witness or an alarm to reach the law. Police can know your appearance, your clothes, your vehicle, and that Jason and Lucia are traveling together. In the demonstration, switching to a car they do not recognize lowers their perception of you; splitting the pair up can help, too.`,
      `A baseball cap is not a complete escape plan. Nelson puts on glasses and a cap, then points out that the police still know his outfit. The same limitation applies to a haircut. A clothing store or a spare outfit from your personal vehicle gives you another option; in the shopping demonstration, he says buying and wearing a new outfit removes his current heat.`,
      `Sometimes the better exit is on foot. Nelson says a three-star pursuit in the city can be difficult to shake in a car unless it is very fast or you have a sports bike. His usual recommendation in that situation is to leave the streets and use the alleys. You can also wait for an area’s police search to die down instead of driving straight back into it.`,
      `Traffic laws aren’t the problem: in our tests, the police ignored us speeding right past them. Honking at them is another matter, and it can get their attention.`,
      // Police Tempesta: final text Fausto 09.11.2026 (DEC-0212)
      `Edge’s pursuit adds spike strips laid across the road, and Vice Beach Police has a supercar of its own: Rockstar’s November screenshots show the Pegassi Tempesta in VBPD colors.`,
      `Some Standouts are built to take gunfire, some on the windows, some on the tires. That helps in a getaway, but most of them handle poorly until you fit better suspension. Which ones they are, and where each one gives way, is in our <a href="{base}guide/bulletproof-cars/">bulletproof cars guide</a>.`,
    ],
    cta: { label: 'Compare the bulletproof cars', href: 'guide/bulletproof-cars/' },
    sources: [
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 23, 2026: police ignored speeding past them; honking drew their attention. December 29 and 30, 2026: shooting tests on the five bulletproof Standouts.' },
      { label: 'IGN — GTA 6: The Big Interview', url: IGN_FULL, note: 'October 7, 2026; July demonstration: reporting, recognition, outfit changes, vehicle swaps, splitting up, and escape advice.' },
      { label: 'Edge / GamesRadar — Grand Theft Auto VI exclusive: The state that never sleeps', url: EDGE_GR, note: 'October 29, 2026: spike strips during a police pursuit. Checked October 30, 2026.' },
      { label: 'Hypebeast / HYPEDRIVE — Grand Theft Auto VI real vs in-game cars', url: HYPEBEAST_WCC, note: 'November 2026: in-game screenshot of the Pegassi Tempesta in Vice Beach Police livery, supplied by Rockstar Games.' },
    ],
  },
  {
    id: 'ownership',
    images: [IMG.safehouse, IMG.buggy],
    title: 'Vehicle Ownership, Garages, and Safehouse Vehicles',
    status: 'Rockstar Interview',
    paragraphs: [
      `GTA VI has personal vehicles and expandable garage storage. Nelson told Famitsu that players begin with room for three vehicles. If all three spaces are occupied, one vehicle must be sold before another can be registered as personal. Buying garages around the map expands that capacity. You buy garages through the <strong>Vice City Real Estate</strong> app on your phone.`,
      `Rockstar’s Ultimate Edition includes Jason’s Safehouse Vehicles and the Ganado Retro Build. It also includes the <a href="{base}cars/vehicles/vapid-dominator-67-buggy/">’67 Vapid Dominator Buggy</a> with a garage, while the Vintage Vice City Pack includes the <a href="{base}cars/vehicles/vapid-stanier-55/">’55 Vapid Stanier Sedan</a> with a garage.`,
      `The accompanying Rockstar press material identifies those locations as Paradise Garage in Watson Bay and Shore Court Garage near Ocean Beach.`,
      `Your personal vehicle also acts as a mobile stash for spare outfits and purchased weapons. Wrecked it on the way somewhere? Call <strong>Joey</strong> from your phone contacts. In our test, the same car was waiting at the roadside a few seconds later, even though we had already driven on in another car. At around <a href="https://www.youtube.com/watch?v=tJbzMqJGH4k&amp;t=1069s" rel="noopener">17:49</a> in the Extended Look, Lucia changes her outfit while sitting in the car with Jason.`,
    ],
    sources: [
      { label: 'IGN — GTA 6: The Big Interview', url: IGN_FULL, note: 'October 7, 2026; July demonstration.' },
      { label: 'Famitsu — Exclusive Interview with Rob Nelson', url: FAMITSU, note: 'August 28, 2026: three initial vehicle spaces, the replacement rule when storage is full, and purchasable garages that expand ownership capacity.' },
      { label: 'PowerPyx — GTA 6 All Garage Locations', url: 'https://www.powerpyx.com/gta-6-all-garage-locations/', note: 'November 18, 2026: garages bought through the Vice City Real Estate phone app. Checked November 19, 2026.' },
      { label: 'Rockstar Games — GTA VI Editions', url: R_EDITIONS, note: 'Jason’s Safehouse Vehicles, Ganado Retro Build, and the named vehicle bonuses.' },
      { label: 'Rockstar Support — GTA VI Platforms, Editions, and Versions', url: R_SUPPORT, note: 'edition and pre-order package contents.' },
      { label: 'TheSixthAxis — GTA VI Ultimate Edition and Vintage Vice City Pack', url: TSA, note: 'June 24, 2026: documentation of Rockstar’s accompanying descriptions for Paradise Garage and Shore Court Garage.' },
      { label: 'Edge / GamesRadar — Grand Theft Auto VI exclusive: The state that never sleeps', url: EDGE_GR, note: 'October 29, 2026: vehicle storage and the personal vehicle as a stash. Checked October 30, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 20, 2026: personal car wrecked, continued in another car, called Joey; the same personal car was delivered to the roadside seconds later. Cost not checked.' },
    ],
  },
  {
    // RS-0088 (Fausto 22.11.2026). COPY: Claude draft -> Codex review (DEC-0088).
    id: 'garages',
    title: 'All Garages in GTA VI: Locations, Spaces and How to Get Them',
    images: [IMG.portGellhornGarage, IMG.delRioGarage],
    status: 'Reported by Players',
    paragraphs: [
      `Garages are the only property you can buy in GTA VI’s Story Mode. Every space in a garage lets you register one more personal car. Sixteen garages come with every copy of the game: eight you buy, four the story gives you, and four you unlock through side content. Three more are edition and GTA+ bonuses.`,
      `The standard-game garages add up to 20 spaces. Together with Jason’s and Lucia’s personal vehicles, that is room for 22 cars, or 25 with all three bonus garages. Motorcycles take a space too. One more, the McClane Garage after the last story mission, is reported both as free and as an Ultimate Edition bonus; we haven’t confirmed which.`,
      `The <strong>Vice City Real Estate</strong> app on your phone opens after the Chapter 2 mission “Daily Driver.” Each of the eight garages for sale has one space. Prices run from $5,000 to $50,000; BuckMe Gold members pay 20% less, which needs a $100,000 deposit in BuckMe Family Savings. Buy all eight and you unlock the Little Boxes trophy.`,
      `The story garages are free and bigger. Port Gellhorn Station comes after “Daily Driver,” Thompson Court after “Company Cars” in Chapter 4, and NE 15th Street and Pegassi Residences after “Operation Savage Glory” in Chapter 5. With three spaces, Pegassi Residences is the largest garage in the game.`,
      `One of them is the <strong>Del Rio Boulevard Garage</strong> in La Perle, and it comes with Vanessa’s pink Pfister Growler inside. In Chapter 3, examine the dog picture in the apartment’s entrance hallway and the notebook on the bedside table, including its back. Use the answers <strong>Muffins, Queen, 15</strong> to unlock Vanessa’s laptop, then read the message about Auntie’s Place. Head behind Aline’s Thrift Store, across the street from Twa Ponya Tattoo, find the white building behind the restaurant and enter <strong>92665</strong> on the keypad below the bow graffiti. The garage is free, holds one vehicle, and works like any other once the Growler is gone.`,
      `Three more come from side content. The <strong>Scuttlebutt Drive Garage</strong> unlocks after the Chapter 1 mission “Catch a Bigger Fish.” <strong>Southside Storage</strong>, at the southern tip of Salton, opens with the code 1010 once you’ve photographed all five 1010 murals from a Chapter 3 Snapmatic post; read the post before Chapter 4, or you can miss it. Inside is a custom ’95 Grotti Cheetah. <strong>Domestic Timbers</strong> in Balsero comes with Raul’s Tempesta when you finish Randy’s questline.`,
      `Shore Court Garage in Ocean Beach comes with the pre-order Vintage Vice City Pack, Paradise Garage in Watson Bay with the Ultimate Edition after the Chapter 2 mission “Thrillbillies,” and GTA+ members get the Caledonia Boulevard Garage in Crosstown from Chapter 3.`,
      `Keep track of your own setup on Leonida Racing: add the garages you own, park your cars in them and see which spaces are still free.`,
    ],
    table: {
      caption: 'GTA VI garages, spaces and how to get them',
      head: ['Garage', 'Area', 'Spaces', 'How to get it'],
      rows: [
        ['Mitchel Auto Center', 'Port Gellhorn', '1', '$5,000 ($4,000 with BuckMe Gold)'],
        ['Persistence Road Garage', 'Belville', '1', '$9,500 ($7,600)'],
        ['7th Avenue Garage', 'Salton, Vice City', '1', '$15,000 ($12,000)'],
        ['Store n’ Bolt', 'Ambrosia', '1', '$21,000 ($16,800)'],
        ['Wyatt Motors', 'Allied Crystal, Ambrosia', '1', '$27,000 ($21,600)'],
        ['Vela Rota Drive Garage', 'Capri', '1', '$30,000 ($24,000)'],
        ['Bonita Court Garage', 'Washington Beach', '1', '$42,500 ($34,000)'],
        ['Atlantic Court Garage', 'Ocean Beach', '1', '$50,000 ($40,000)'],
        ['Port Gellhorn Station Garage', 'Port Gellhorn', '1', 'Story: “Daily Driver” (Chapter 2)'],
        ['Thompson Court Garage', 'Ocean Beach', '2', 'Story: “Company Cars” (Chapter 4)'],
        ['NE 15th Street Garage', 'Stockyard, Vice City', '2', 'Story: “Operation Savage Glory” (Chapter 5)'],
        ['Pegassi Residences Garage', 'Tequesta Retreat, Vice City', '3', 'Story: “Operation Savage Glory” (Chapter 5)'],
        ['Del Rio Boulevard Garage', 'La Perle, Vice City', '1', 'Free: Vanessa’s laptop clue (Chapter 3), code 92665 behind Auntie’s Place'],
        ['Scuttlebutt Drive Garage', '–', '1', 'Free: “Catch a Bigger Fish” (Chapter 1)'],
        ['Southside Storage', 'Salton, Vice City', '1', 'Free: all five 1010 murals (Chapter 3), code 1010'],
        ['Domestic Timbers', 'Balsero, Vice City', '1', 'Free: Randy’s questline, with Raul’s Tempesta'],
        ['Shore Court Garage', 'Ocean Beach', '1', 'Pre-order bonus (Vintage Vice City Pack)'],
        ['Paradise Garage', 'Watson Bay', '1', 'Ultimate Edition'],
        ['Caledonia Boulevard Garage', 'Crosstown, Vice City', '1', 'GTA+, from Chapter 3'],
      ],
    },
    cta: { label: 'Sign in and manage your garages', href: 'account/#garages' },
    sources: [
      { label: 'Alcast — GTA 6 Garages', url: 'https://alcasthq.com/gta-6-garages/', note: 'All garages with price, spaces and unlock, including Scuttlebutt Drive, Caledonia Boulevard, Shore Court (Vintage Vice City Pack), Paradise after “Thrillbillies,” and McClane as an Ultimate Edition garage. Checked December 7, 2026.' },
      { label: 'KeenGamer — GTA 6 All Garage Locations and Prices', url: 'https://www.keengamer.com/articles/guides/gta-6-all-garage-locations-and-prices/', note: 'Secret and unlockable garages: Southside Storage, Domestic Timbers with Randy’s questline, Scuttlebutt Drive; Caledonia Boulevard as the GTA+ garage. Checked December 7, 2026.' },
      { label: 'PowerPyx — GTA 6 Collect the Tempesta Walkthrough', url: 'https://www.powerpyx.com/?p=380708', note: 'November 26, 2026: Randy’s last side mission; reward Raul’s Tempesta and the Domestic Timbers garage. Checked December 7, 2026.' },
      { label: 'GamesRadar — Where to find the 1010 Murals in GTA 6', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-1010-murals/', note: 'December 2, 2026: Snapmatic post, five murals, custom ’95 Grotti Cheetah and free garage. Checked December 7, 2026.' },
      { label: 'Beebom — GTA 6 1010 Mural Locations', url: 'https://beebom.com/gta-6-1010-mural-locations/', note: 'Snapmatic post missable after Chapter 3; code 1010 at Southside Storage. Checked December 7, 2026.' },
      { label: 'allthings.how — GTA+ Venturas BLVD Elegy from the Caledonia Boulevard Garage', url: 'https://allthings.how/?p=373668', note: 'In-game notice “+ Caledonia Boulevard Garage” for the GTA+ garage in Chapter 3. Checked December 7, 2026.' },
      { label: 'GamesRadar — GTA 6 Growler: where to find Vanessa’s pink Porsche', url: 'https://www.gamesradar.com/games/grand-theft-auto/gta-6-growler-pink-porsche/', note: 'November 25, 2026: Chapter 3 laptop clue, door code and access to the Del Rio Boulevard Garage. Checked November 28, 2026.' },
      { label: 'VGC — GTA 6 Auntie’s Place location in La Perle', url: 'https://www.videogameschronicle.com/guide/gta-6-aunties-place-location-laperle/', note: 'November 25, 2026: location behind Aline’s Thrift Store; the garage is free and can hold another car. Checked November 28, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 28, 2026: Del Rio Boulevard Garage unlocked through Vanessa’s laptop message; one space, no cost, Growler can be sold and the space used for another car.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 30, 2026: Vice City Real Estate app, six garages for sale and two owned. BuckMe Gold prices ($4,000 to $40,000), one parking spot each, and areas as listed in the app (Mitchel Auto Center: Port Gellhorn; Bonita Court Garage: Washington Beach).' },
      { label: 'PowerPyx — GTA 6 All Garage Locations', url: 'https://www.powerpyx.com/gta-6-all-garage-locations/', note: 'Eight garages for sale and four story garages with their spaces and unlock missions. Checked November 22, 2026.' },
      { label: 'Power Up Gaming — GTA 6: How to Buy Garages and Store Your Cars', url: 'https://powerupgaming.co.uk/2026/11/21/gta-6-how-to-buy-garages-and-store-your-cars/', note: 'November 21, 2026: regular and BuckMe Gold prices, spaces, story and bonus garages. Checked November 22, 2026.' },
      { label: 'gta6guide.fr — GTA 6 Properties: Houses, Garages, Prices & Locations', url: 'https://gta6guide.fr/en/gta-6/properties', note: 'All 15 garages with area and spaces. Checked November 22, 2026.' },
      { label: 'Game Checklists — GTA 6 Properties & Garages Checklist', url: 'https://game-checklists.com/gta6/properties-checklist/', note: 'Little Boxes trophy for buying all eight garages. Checked November 22, 2026.' },
      { label: 'Sportskeeda — How many cars can you own in GTA 6', url: 'https://www.sportskeeda.com/gta/how-many-cars-can-gta-6-will-stay-forever', note: '16 garage spaces across 12 garages, 18 cars in total; cars and motorcycles share the spaces. Checked November 23, 2026.' },
      { label: 'GTABase — GTA 6 Cars & Vehicles Database', url: 'https://www.gtabase.com/gta-6/vehicles/', note: 'One personal vehicle each for Jason and Lucia, 18 vehicles in total with every base-game garage. Checked November 23, 2026.' },
    ],
  },
  {
    id: 'fuel',
    title: 'Fuel, EV Charging, and Gas-Station Repairs',
    status: 'Tested in the game',
    images: [IMG.fuelStation, IMG.evCharging],
    paragraphs: [
      `While you drive, three gauges sit at the bottom left of the screen: fuel, engine health, and nitrous.`,
      `Fuel is part of every drive: when the tank runs low, you refuel at a gas station. PC Gamer reports that electric vehicles use charging points instead and that fuel lasts long enough that stops are infrequent.`,
      `How long a tank lasts depends mostly on your speed. In EenGamer’s tests, a <a href="{base}cars/vehicles/pegassi-vitello/">Pegassi Vitello</a> used half its tank in about 20 km at 200 to 270 km/h, but covered about 72 km on the same amount at 80 to 105 km/h (50 to 65 mph). Driven flat out, a full tank lasted roughly 18 to 30 minutes in other published tests. A stolen car may already be low on fuel, so check the gauge before a chase.`,
      `Burnouts burn fuel even when the car isn’t moving. Cars also differ: on the same route at the same speed, a <a href="{base}cars/vehicles/canis-kamacho/">Canis Kamacho</a> used more fuel than the Vitello, and more again when towing a trailer. A spoiler made no measurable difference.`,
      `Gas stations can repair your car, too, not just fill the tank.`,
      `A shot fuel tank leaks, and you lose fuel.`,
    ],
    sources: [
      { label: 'EenGamer — How Does Fuel ACTUALLY Work in GTA 6?', url: 'https://www.youtube.com/watch?v=QnomtYp5GcI', note: 'Fuel use at high and normal speed, burnouts, a spoiler, different vehicles, and towing a trailer; source transcript supplied to Leonida Racing. Transcript checked December 2, 2026.' },
      { label: 'EenGamer — 50 Hidden Car Details I Found After 160 Hours in GTA 6', url: 'https://www.youtube.com/watch?v=TL7HSlX1Nxc', note: 'Fuel tanks leaking when shot; source transcript supplied to Leonida Racing. Transcript checked November 30, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: refueling at a gas station in story mode. November 26, 2026: fuel, engine and nitrous gauges at the bottom left of the driving screen.' },
      { label: 'PC Gamer — Refueling cars in GTA 6 is barely necessary', url: 'https://www.pcgamer.com/games/grand-theft-auto/gta-6-refuel-repair-cars/', note: 'November 19, 2026: gas-station refueling, EV charging, how often you need to stop, and the Repair option in the gas-station Services menu. Checked November 21, 2026.' },
      { label: 'Kotaku — We Tested How Long It Takes To Run Out Of Gas In GTA 6', url: 'https://kotaku.com/we-tested-how-long-it-takes-to-run-out-of-gas-in-gta-6-2000755601', note: 'Checked November 21, 2026: pickup 29:08; Banshee 18:31.' },
      { label: 'MotiveGTA — How Long Does Fuel REALLY Last in GTA 6?', url: 'https://www.youtube.com/watch?v=jFHpHTjyQ8o&t=244s', note: 'November 2026: Willard Transient result at 4:04, Infernus ’96 at 6:01. Checked November 21, 2026.' },
      { label: 'Digital Car Addict — GTA VI vehicle overview', url: 'https://www.youtube.com/watch?v=ie4vtIle3lU&t=249s', note: 'November 2026: gas stations refuel and repair, and stolen cars can have different fuel levels, at 4:09. Checked November 20, 2026.' },
    ],
  },
  {
    id: 'standouts',
    images: [IMG.drifterGarage],
    title: 'Standout Vehicles and Special Finds',
    status: 'Reported by Players',
    paragraphs: [
      `<strong>Standouts</strong> are special versions of regular vehicles, with distinctive paint, parts, or a custom build.`,
      `Many Standouts have better stats than the stock version of their base car, because they come with parts already fitted. Andrew Node’s Thrax, for example, arrives with its engine and performance parts fully upgraded.`,
      `Don’t apply a full kit to a Standout: it removes its unique parts for good, and if they raised its rating, it drops to the regular model’s level. Fit single parts instead, and save the game before you change anything. Players report that kits can also remove bulletproof windows and tires.`,
      `A few Standouts come with bulletproofing, and none of them is protected all round. Our <a href="{base}guide/bulletproof-cars/">bulletproof cars guide</a> shows what stops bullets on each one, where to find it, and what it costs to register.`,
      `Whether a fully upgraded regular car can match its Standout is still open. We’re testing it.`,
      `Not every special car is a Standout. A blacked-out <strong>Invetero Coquette D10</strong> with a DEEPCKTS plate, parked outside a mansion garage on Starfish Island, scans as a regular Coquette D10 but comes with Engine Stage 2 and an induction part the mod shop doesn’t list. In our test it rated 748 as found against 707 for a regular D10, and 815 against 811 fully upgraded with single parts. An Elite kit takes it back to 811, so fit the parts one by one. <a href="{base}labs/deep-pockets-coquette/">Read the full test</a>`,
      `Pause the game, open <strong>Progress → Vehicles</strong>, and select the <strong>Standout</strong> tab. The builds are grouped into themed sets, including Street Racer, Stock Car, and Demolition Derby.`,
      `The <strong>Annis Drifter Elegy</strong> is a drift-built Elegy in a garage behind the drag strip at Gellhorn International Raceway.`,
      `Another special find is the green <strong>Maibatsu Penumbra FF ’97</strong> in a house garage on Vespucci Island, a nod to Brian O’Conner’s car in <em>The Fast and the Furious</em>.`,
      `Some Standout parts cannot be reapplied after you change them. Read the mod-shop warning before replacing them.`,
    ],
    sources: [
      { label: 'Digital Car Addict — GTA 6 - Top 10 BEST Cars You NEED To Own!', url: 'https://www.youtube.com/watch?v=mCpWSBvyZ7A', note: 'Bulletproof windows and tires lost through kits and tire or window options on Standouts; source transcript supplied to Leonida Racing. Transcript checked December 14, 2026.' },
      { label: 'Game8 — List of All Standout Vehicles', url: 'https://game8.co/games/GTA-6/archives/638607', note: 'Standouts with higher speed, acceleration, strength, or handling than their normal versions. Checked December 1, 2026.' },
      { label: 'Beebom — Best Standout Vehicles in GTA 6', url: 'https://beebom.com/best-gta-6-standout-vehicles/', note: 'Andrew Node’s Thrax arrives with its engine and performance parts fully upgraded. Checked December 1, 2026.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 19, 2026: Deep Pockets Coquette D10 scanned (no Standout), stat panel as found and after each upgrade, compared with a regular Coquette D10 at Euroform.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 20, 2026: Annis Drifter Elegy found in the garage behind the drag strip at Gellhorn International Raceway. November 26, 2026: Standout tab and themed sets checked under Map → Progress → Vehicles.' },
      { label: 'PowerPyx — GTA 6 Progress Database', url: 'https://www.powerpyx.com/gta-6-collectible-guide-progress-database/', note: 'November 18, 2026: separate Standout category and themed sets. Checked November 23, 2026.' },
      { label: 'GTABase — GTA VI vehicles', url: 'https://www.gtabase.com/gta-6/vehicles/', note: 'Custom variants and the warning about losing unique Standout parts. Checked November 23, 2026.' },
      { label: 'HowToVideoGame — GTA 6 Standout vehicles', url: 'https://howtovideogame.com/gta-6-standout-vehicles/', note: 'November 20, 2026: in-game warning that some unique parts cannot be reapplied after modification. Checked November 23, 2026.' },
      { label: 'KeenGamer — GTA 6 Fast and Furious secret car location', url: 'https://www.keengamer.com/articles/guides/gta-6-fast-and-furious-secret-car-location/', note: 'November 20, 2026: green Penumbra FF on Vespucci Island and the film reference. Checked November 23, 2026.' },
    ],
  },
  {
    id: 'classics',
    images: [IMG.wyman, IMG.classicCar],
    title: 'Classic Cars, Restoration, and Special Builds',
    status: 'Reported by Players',
    paragraphs: [
      // Post-launch rewrite, Claude 03.12.2026, approved by Fausto. Not tested by us yet (no cost/wreck count until checked).
      `GTA VI treats some cars as projects rather than finished purchases. <strong>Wyman’s Classic Car Collection</strong> is an Ultimate Edition side activity that starts in Chapter 2: once you collect the ’67 Vapid Dominator Buggy from Paradise Garage, Wyman texts you about his first project.`,
      `Scan each car’s wrecks with WAiNK, then pay Wyman to rebuild it. The cars come one at a time: the ’67 Sirius Transgressor, the ’70 Vapid Riata, the ’64 Declasse Mamba GT, and the Reynolds Kit Car. Each returns as a one-off version. After the fourth, Wyman adds a fifth car, the ’72 Schyster Deviant.`,
      `The <strong>Ganado Retro Build</strong> is another vehicle-specific conversion. At Coastal Auto Care, the Ganado’s Pro Builds menu lists the Ultimate Edition package alongside Standard, Advanced, and Elite versions.`,
    ],
    sources: [
      { label: 'GamesFuze — GTA 6 All Classic Vehicle Parts for Wyman Locations', url: 'https://gamesfuze.com/locations/gta-6-all-classic-vehicle-parts-for-wyman-locations/', note: 'November 2026: start after collecting the ’67 Vapid Dominator Buggy in Chapter 2, wrecks scanned with WAiNK, and the Transgressor, Riata, Mamba GT, and Reynolds Kit Car restorations. Checked December 3, 2026.' },
      { label: 'MetaForge — GTA 6 Wyman’s Cars: Classic Car Locations', url: 'https://metaforge.app/gta-6/gta-6-wymans-cars-classic-car-locations', note: 'Order of the four restorations, one-off versions, and the ’72 Schyster Deviant as the final car. Checked December 3, 2026.' },
      { label: 'Rockstar Support — GTA VI Editions', url: R_SUPPORT, note: 'Classic Car Collection and Ganado Retro Build as Ultimate Edition content.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: the Ganado’s Pro Builds menu at Coastal Auto Care, with the Retro Build – Ultimate Edition and Standard, Advanced, and Elite versions.' },
    ],
  },
  {
    id: 'granforma',
    images: [IMG.granforma],
    title: 'Familiar Cars, Different Badges: Buckingham and GranForma',
    status: 'Tested in the game',
    paragraphs: [
      `A familiar shape does not always come with a familiar badge. GTA VI is changing the branding on some returning cars, so the manufacturer you remember from GTA Online may no longer be the one on the bodywork.`,
      `The <a href="{base}cars/vehicles/buckingham-jubilee/">Jubilee</a> is a clear example. Known as the Enus Jubilee in GTA Online, the Rolls-Royce Cullinan-inspired SUV is a <a href="{base}cars/manufacturers/buckingham/">Buckingham</a> in GTA VI. That puts a familiar luxury SUV under a marque previously known for aircraft and the Tug boat.`,
      `The <a href="{base}cars/vehicles/buckingham-windsor-drop/">Windsor Drop</a>, inspired by the Rolls-Royce Dawn, made the same move from Enus to Buckingham.`,
      `The <a href="{base}cars/vehicles/granforma-zorrusso/">Zorrusso</a>, a Pegassi in GTA Online, is a <strong>GranForma</strong> in GTA VI. Its real-world inspiration is the Italdesign Zerouno.`,
      `It is not the only one. The <a href="{base}cars/vehicles/emperor-sultan/">Sultan</a> is listed under Emperor in GTA VI, and the <a href="{base}cars/vehicles/piccia-furia/">Furia</a> under Piccia.`,
      `Some cars keep their badge and change their name instead. The <a href="{base}cars/vehicles/ubermacht-zion/">Übermacht Apoc</a> brings together the Zion and Zion Cabrio from GTA V and GTA Online as one convertible with a roof you can close.`, // Codex 30.11.2026, approved by Fausto 02.12.
      `If you know the older cars, check the manufacturer first: our car pages use the in-game names.`,
    ],
    sources: [
      { label: 'GTABase — Jubilee in GTA Online', url: 'https://www.gtabase.com/grand-theft-auto-v/vehicles/enus-jubilee', note: 'The model’s earlier Enus identity.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'November 19, 2026: in-game names show the Zorrusso as a GranForma, the Sultan as an Emperor, and the Furia as a Piccia. December 3, 2026: Jubilee and Windsor Drop listed under Buckingham.' },
    ],
  },
  {
    id: 'car-culture',
    images: [IMG.carMeet, IMG.takeover],
    title: 'Car Meets, Street Takeovers, and Car Culture',
    status: 'Tested in the game',
    paragraphs: [
      // Post-launch rewrite, Claude 03.12.2026 from Fausto's in-game observation, approved.
      `Car culture shows up around Leonida’s races. Some race starts double as car meets: at a gas station, for example, a group of locals hangs out around their tuned cars while you line up. So far, those meets are scenery. We haven’t found a way to show your own car, get judged, or earn anything there.`,
      `Want a real meet with other drivers? Check our <a href="{base}community/events/">community events</a>.`,
      // Photo Studio paragraph: shortened to one sentence by Fausto 07.12.2026 (details not relevant for a racing site)
      `GTA VI has a built-in photo mode called <strong>Photo Studio</strong>, in the pause menu.`,
      `A good drive needs something on the radio, too. The stations range from Latin and country to metal, pop and southern hip-hop, and Rockstar’s music page also lists in-game podcasts.`,
    ],
    cta: { label: 'Find Community Events', href: 'community/events/' },
    sources: [
      { label: 'Rockstar Games — The Music of GTA VI', url: MUSIC, note: 'Official station previews and in-game podcasts; announcement dated October 8, 2026 in Newswire.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'Checked by December 3, 2026: car meets at race starts, such as a gas station, with locals standing around their tuned cars; no interaction or reward found.' },
      { label: 'Leonida Racing — In-game check (PS5)', url: '', note: 'December 7, 2026: Photo Studio in the pause menu.' },
    ],
  },
  {
    id: 'not-confirmed',
    title: 'What’s Next: Updates, GTA Online, and PC',
    status: 'Not Confirmed',
    paragraphs: [
      `GTA VI launched as a single-player game. Rockstar hasn’t announced a release date for its new online mode. Details of multiplayer racing and a <strong>Race Creator</strong> remain unannounced.`,
      `Rockstar lists GTA VI for PS5 and Xbox Series X|S, with no PC version announced. <strong>GamesBeat</strong> reports an early-2027 PC target, citing four unnamed industry sources. Rockstar hasn’t confirmed that window.`,
      `Rockstar hasn’t announced a schedule for new GTA VI cars. Our <a href="{base}cars/">car pages</a> cover the models we have checked.`,
      `Found something in the game we haven’t covered yet? Share it in <a href="{base}discord/">our Discord</a>.`,
    ],
    sourcesHeading: 'Sources and announcements checked',
    sources: [
      { label: 'Rockstar Games — Grand Theft Auto VI', url: 'https://www.rockstargames.com/VI', note: 'Official current platform listing: PS5 and Xbox Series X|S. Checked November 24, 2026.' },
      { label: 'PlayStation — Grand Theft Auto VI', url: 'https://www.playstation.com/en-us/games/grand-theft-auto-vi/', note: 'Official store information lists one player and offline play. Checked November 24, 2026.' },
      { label: 'Rockstar Support — GTA VI Platforms, Editions, and Versions', url: R_SUPPORT, note: 'Current official platform and edition information. Checked November 24, 2026.' },
      { label: 'Rockstar Games — GTA VI Newswire', url: 'https://www.rockstargames.com/newswire?tag=722', note: 'No new online, PC, or vehicle-update schedule found in recent GTA VI announcements. Checked November 24, 2026.' },
      { label: 'GamesBeat — Grand Theft Auto VI’s PC release is slated for Q1 2027', url: 'https://gamesbeat.com/grand-theft-auto-vis-pc-release-is-slated-for-q1-2027/', note: 'October 13, updated November 18, 2026: reported PC window from four unnamed sources; not an official Rockstar announcement. Checked November 24, 2026.' },
    ],
  },
];

/** "How Leonida Racing Covers ..." — The Lab line removed until the section exists. */
export const guideCoverage: { name: string; text: string }[] = [
  { name: 'Cars', text: 'brings models, classes, manufacturers and real-life inspirations together. Browse the available details and compare cars side by side.' },
  { name: 'Time Attack', text: 'is where your driving meets the stopwatch: Gellhorn lap submissions and leaderboards, with the required proof.' },
  { name: 'Community', text: 'connects drivers, crews, hosts and creators through events, car meets, playlists and Discord.' },
  { name: 'The Guide', text: 'explains what is known, shows where the information came from, and keeps confirmed facts separate from strong identifications and open questions.' },
];

/** FAQ: the same text is used for the visible answers and FAQPage JSON-LD. */
export const guideFaq: { q: string; a: string; aHtml?: string }[] = [
  { q: 'Do cars need fuel or charging in GTA VI?', a: 'Yes. Cars need fuel, and you refuel at gas stations. PC Gamer reports that electric vehicles charge at charging points and that fuel lasts long enough that stops are infrequent.' },
  { q: 'How long does a tank of fuel last in GTA VI?', a: 'It depends mostly on your speed. Driven flat out, a full tank lasted roughly 18 to 30 minutes in published tests. At around 80 to 105 km/h, half a tank lasted EenGamer almost 50 minutes.' },
  { q: 'Can you repair cars at gas stations in GTA VI?', a: 'Yes. Gas stations offer repairs as well as fuel.' },
  { q: 'Does GTA VI have nitrous?', a: 'Yes. Nitrous is an upgrade at mod shops; on Jason’s ’70 Ganado, it’s the Boost option in the Performance menu.' },
  { q: 'What do the car stats mean in GTA VI?', a: 'The panel shows Speed, Acceleration, Asphalt Handling, Off-Road Handling, and Strength on a 0–10 scale, plus road and off-road ratings. At Gellhorn’s Keep It PG event, the road rating decides whether your car is eligible, except on the Rallycross Loop, which uses the off-road rating.' },
  { q: 'Is GTA Online coming to GTA VI?', a: 'Rockstar hasn’t announced a release date for a new online mode. GTA VI launched as a single-player game; its existing races are story-mode events.' },
  { q: 'Do AI racers rubber-band in GTA VI?', a: 'Yes, and it’s very noticeable. In the races we played at Gellhorn, rivals slowed sharply when we fell behind and caught up quickly when we pulled away.' },
  { q: 'How do you respawn in a race in GTA VI?', a: 'On PS5, hold the touchpad to respawn on the track. It helps when you get stuck on grass or in a gravel trap.' },
  { q: 'Is the fastest GTA VI car also the best for Gellhorn?', a: 'Top speed and lap time measure different things. Use Gellhorn laps to compare tested cars, and the driver leaderboard to compare submitted runs. Keep tuning categories and test conditions consistent.' },
  { q: 'What’s the fastest supercar in GTA VI?', a: 'The Truffade Thrax. In EenGamer’s top-speed test of all nine supercars, with upgrades fitted, it reached about 299 km/h (186 mph), around 10 km/h more than the next car. The others topped out between about 280 and 290 km/h.' },
  { q: 'How do you use turn signals in GTA VI?', a: 'On PS5, tap left or right on the D-pad while driving.' },
  { q: 'How do you open or close a convertible roof in GTA VI?', a: 'Hold left on the D-pad to open the radio menu. Use the right stick to select Vehicle, then choose the roof control.' },
  { q: 'What are the best driving settings in GTA 6?', a: 'These work well for us: lower the left-stick Deadzone as far as you can without stick drift, set the camera Height for vehicles to 2 or 3 and the driver’s Follow Delay to 0. Turn off Camera Shake and set Motion Blur to 0. If you crash a lot, turn on Reduced Vehicle Damage.' },
  { q: 'How do you reduce vehicle damage in GTA VI?', a: 'Turn on Reduced Vehicle Damage near the bottom of Settings → Gameplay. The body still dents, but the engine survives much longer. Bash bars from One-Eyed Willie’s (Ultimate Edition) help too, most on front-engine cars.' },
  { q: 'How does Auto Drive work in GTA VI?', a: 'Set a destination, press down on the d-pad, choose Cinematic and enable Auto Drive. You can pick one of three speeds, and the car follows the GPS route in real time.' },
  { q: 'What’s the best way to brake in GTA VI?', a: 'Use full braking in a straight line. EenGamer’s tests found that this gave the shortest stops. Ease off as you turn into a corner or swerve, so the car can still steer.' },
  { q: 'Does the handbrake help you stop faster in GTA VI?', a: 'Only together with the normal brake, and only in a straight line. Both together can stop the car a little sooner, but the rear wheels lock, so you can’t steer. The handbrake on its own stops much later.' },
  { q: 'Does GTA VI have a first-person view?', a: 'No. There’s no first-person option in the camera settings, so you drive in third person.' },
  { q: 'How does the vehicle scanner work in GTA VI?', a: 'Rob Nelson describes a phone scanner that shows whether a car is locked, has an alarm or tracker, what it is worth at a Pay ’n’ Spray or specialty car fence, and what it costs to register for yourself. Different vehicles can require tools such as a Slim Jim or key cloner.' },
  { q: 'Can changing cars or clothes help you escape the police in GTA VI?', a: 'Yes. In Nelson’s demonstration, switching to a car the police do not recognize lowers their perception of you. He also says buying and wearing a new outfit removes his current heat. Glasses, a cap, or a haircut alone do not address clothing the police already recognize.' },
  { q: 'Who makes the Zorrusso in GTA VI?', a: 'GranForma. In GTA Online, the Zorrusso was a Pegassi. Not every former Pegassi model has moved.', aHtml: 'GranForma. In GTA Online, the <a href="{base}cars/vehicles/granforma-zorrusso/">Zorrusso</a> was a Pegassi. Not every former Pegassi model has moved.' },
  { q: 'Can I call my personal vehicle in GTA VI?', a: 'Yes. Call Joey from your phone contacts. In our test, he delivered the same personal car nearby within seconds after we had wrecked it.' },
  { q: 'How many cars are in GTA VI?', a: '157 across the game’s nine car types, as listed in the in-game vehicle progress menu. Our Cars section focuses on the racing-relevant ones.', aHtml: '157 across the game’s nine car types, as listed in the in-game vehicle progress menu. Our <a href="{base}cars/">Cars section</a> focuses on the racing-relevant ones.' },
  { q: 'What are Standout vehicles in GTA VI?', a: 'Special versions of regular vehicles with distinctive paint, parts, or custom builds. You can find their themed sets under Progress → Vehicles → Standout.' },
  { q: 'Are Standout vehicles better than regular cars in GTA VI?', a: 'Often better than the stock version, because their upgrades come pre-installed. Whether a fully upgraded regular car can match them isn’t settled yet.' },
  { q: 'Are there bulletproof cars in GTA VI?', a: 'Yes, five Standouts have bulletproof parts: the Emancipator Stallion, Devil’s Rope Gauntlet, Bourbon Windsor, Beast Chino and Tsunami Zorrusso. The Emancipator Stallion is the best protected: its windows, tires and engine all stand up to gunfire, and only the soft top doesn’t. Our bulletproof cars guide compares all five.', aHtml: 'Yes, five Standouts have bulletproof parts: the <a href="{base}guide/bulletproof-cars/#emancipator-stallion">Emancipator Stallion</a>, <a href="{base}guide/bulletproof-cars/#devils-rope-gauntlet">Devil’s Rope Gauntlet</a>, <a href="{base}guide/bulletproof-cars/#bourbon-windsor">Bourbon Windsor</a>, <a href="{base}guide/bulletproof-cars/#beast-chino">Beast Chino</a> and <a href="{base}guide/bulletproof-cars/#tsunami-zorrusso">Tsunami Zorrusso</a>. The Emancipator Stallion is the best protected: its windows, tires and engine all stand up to gunfire, and only the soft top doesn’t. Our <a href="{base}guide/bulletproof-cars/">bulletproof cars guide</a> compares all five.' },
  { q: 'How does stealing cars work in GTA VI?', a: 'Rockstar North’s Rob Nelson described a tiered system. Some parked vehicles require tools such as a Slim Jim or key cloner, while occupied vehicles can still be carjacked. A phone scanner can provide information about a vehicle’s security, tracker, value, and registration cost.' },
  { q: 'How do you get the Slim Jim in GTA VI?', a: 'Moses gives you the Slim Jim during the Chapter 2 mission Moses. It opens locked cars quietly, but it does not start cars with keyless ignition.' },
  { q: 'How do you get the key cloner in GTA VI?', a: 'Through the story, during Randy’s job to steal a Zorrusso in Chapter 3. Follow the prompt to install it through your phone’s settings.' },
  { q: 'Why did my stolen car lock me in and drive to the police in GTA VI?', a: 'Some keyless cars have an Autonomous Security System. It can lock the doors and drive you to the police, though not every time. Smash a window from the inside to escape; you lose the car.' },
  { q: 'Can stolen cars become personal vehicles?', a: 'Yes. Register an eligible stolen car to keep it as a personal vehicle. The scan shows whether it can be registered and what that costs. Available services depend on your story progress and the car’s tracker.' },
  { q: 'Where can you register cars in GTA VI?', a: 'Moses in Port Gellhorn registers eligible cars without trackers from his Chapter 2 introduction. After Welcome to Vice City in Chapter 3, Pay ’n’ Spray shops also register cars with standard trackers.' },
  { q: 'Where can you sell stolen cars in GTA VI?', a: 'Moses buys cars without a tracker. Pay ’n’ Spray shops take cars with a standard tracker from Chapter 3, and Randy in Balsero buys selected high-end cars after his Zorrusso job. The scan shows which buyers want the car.' },
  { q: 'Does GTA VI have car customization?', a: 'Yes. The mod-shop menu for Jason’s ’70 Ganado includes engine, transmission, and nitrous upgrades, plus bodywork, wheels, paint, and interiors.' },
  { q: 'How many mod shops are in GTA VI?', a: 'There are 14: eleven for cars and three for motorcycles. The car shops cover specialties such as retro builds, racing, lowriders, and off-road customization. Rideout Customs and One-Eyed Willie’s require the Ultimate Edition.' },
  { q: 'Which mod shop should I use in GTA VI?', a: 'Check your car’s Specialist field in the WAINK scan or vehicle menu. In Vehicles → Mod Shops on the map, a blue icon beside a shop’s name marks extra options for your current car. Other car mod shops still offer basic upgrades.' },
  { q: 'Why can’t I modify my car in GTA VI?', a: 'Repair it first; the mod shop offers that when you pull in. A car with a tracker has to be registered before you can modify it. The three motorcycle shops don’t take cars, and Rideout Customs and One-Eyed Willie’s need the Ultimate Edition.' },
  { q: 'What do the tires do in GTA VI?', a: 'Tire choice can change asphalt and off-road handling, so check the stat preview before buying. Track tires have the most road grip and the least off-road grip; Extreme tires help most off-road. Tires won’t turn a car into something it isn’t.' },
  { q: 'What’s the strongest car in GTA VI?', a: 'Large, heavy vehicles. Almost every stock car shows the same 3.0 Strength, so go by size and weight instead. In EenGamer’s tests, the Bison 3800 and the Sandking XL and XT took the most punishment, especially with bumpers and a truck-bed cage. The Contender and Caracara trade a little toughness for more speed.', aHtml: 'Large, heavy vehicles. Almost every stock car shows the same 3.0 Strength, so go by size and weight instead. In EenGamer’s tests, the <a href="{base}cars/vehicles/bravado-bison-3800/">Bison 3800</a> and the <a href="{base}cars/vehicles/vapid-sandking-xl/">Sandking XL</a> and <a href="{base}cars/vehicles/vapid-sandking-xt/">XT</a> took the most punishment, especially with bumpers and a truck-bed cage. The <a href="{base}cars/vehicles/karin-contender/">Contender</a> and <a href="{base}cars/vehicles/vapid-caracara-4x4/">Caracara</a> trade a little toughness for more speed.' },
  { q: 'Do snorkels work in GTA VI?', a: 'Yes. With a snorkel, a car keeps running in deep water as long as the snorkel stays above the surface. Without one, the engine dies once it goes under, however high the exhaust is.' },
  { q: 'Do spoilers do anything in GTA VI?', a: 'Yes, a little. Most add 0.1 to 0.4 Asphalt Handling and cost a little Speed. From about 0.3, the car feels noticeably more stable, but tires and wheel kits add more grip. On some builds a spoiler adds nothing, so check the preview. Skip it on a drag build.' },
  { q: 'Does removing body panels make your car faster in GTA VI?', a: 'In our dragstrip test, yes. A fully upgraded Emerus was about 0.2 seconds faster over the strip without its doors and front fenders, and every run beat every run with the panels on. Whether it costs grip in corners hasn’t been tested yet.' },
  { q: 'Which suspension is best for racing?', a: 'On asphalt, the Street Racing or Track Racing wheel kit. Both give the most grip. Track Racing grips more and rates higher (+34 road rating on a Blista ’85), so check that your car still fits the race’s rating range.' },
  { q: 'Which cars can use the Drift Setup in GTA VI?', a: 'Only some, and only at Vice Auto Customs. Players have found 13 so far, including the Feroci ’98, Futo ’85 and Sultan. Our drifting guide lists them all.', aHtml: 'Only some, and only at Vice Auto Customs. Players have found 13 so far, including the <a href="{base}cars/vehicles/karin-feroci/">Feroci ’98</a>, <a href="{base}cars/vehicles/karin-futo/">Futo ’85</a> and <a href="{base}cars/vehicles/emperor-sultan/">Sultan</a>. Our <a href="{base}guide/drifting/#cars">drifting guide</a> lists them all.' },
  { q: 'Does GTA VI have garages?', a: 'Yes. Players begin with storage for three vehicles, and buying garages expands that capacity. You buy garages through the Vice City Real Estate app on your phone. Rockstar has also revealed garage content tied to the ’67 Vapid Dominator Buggy and ’55 Vapid Stanier.', aHtml: 'Yes. Players begin with storage for three vehicles, and buying garages expands that capacity. You buy garages through the Vice City Real Estate app on your phone. Rockstar has also revealed garage content tied to the <a href="{base}cars/vehicles/vapid-dominator-67-buggy/">’67 Vapid Dominator Buggy</a> and <a href="{base}cars/vehicles/vapid-stanier-55/">’55 Vapid Stanier</a>.' },
  // COPY: Claude draft 23.11.2026 -> Codex review
  { q: 'How many cars can you own in GTA VI?', a: 'Up to 22 in the standard game: 20 garage spaces, including four free garages from side content, plus Jason’s and Lucia’s personal vehicles. The pre-order bonus, the Ultimate Edition and GTA+ each add one more space, for up to 25.' },
  { q: 'Is it better to sell or register a stolen car in GTA VI?', a: 'Sell it unless you want to keep it. Registering raises the sell value, but not by enough to cover the cost. Our Emancipator Stallion went from $2,900 to $5,350, and registering it costs $10,650.' },
  { q: 'Does condition change a car’s sell value in GTA VI?', a: 'Body condition made no measurable difference in our scans, although sell values varied between cars of the same model. Check the current WAiNK value before selling.' },
  // Fausto 09.12.2026 (GSC queries). COPY: Claude draft -> Codex review.
  { q: 'What is the best car to register for free with Moses in GTA VI?', a: 'A tracker-free car that would otherwise cost a lot to register, ideally a Standout that needs no key cloner, such as the Royal Ruby Emerus at the Vespucci Mansion. Scan it first and steal it before the Moses mission starts, because Standouts stop spawning during it. The free registration can’t be saved for later. Regular picks are the Vapid Dominator and the green Penumbra FF ’97 on Vespucci Island.' },
  { q: 'What cars does Randy want in GTA VI?', a: '16 of the 20 cars on his “Wanted” board at Leonida Auto World: Ascot Paragon, Grotti Itali RSX, Pegassi Tempesta, Pegassi Toros, Bravado Gauntlet Hellfire, Piccia Furia, Invetero Coquette D10, Pfister Growler, Buckingham Windsor Drop, Pegassi Infernus ’96, Gallivanter Baller ST-D, Ocelot Jugular, Benefactor Dubsta, Pegassi Vitello, Buckingham Jubilee, and Bravado Banshee. The other four are already crossed off. The Mamba GT ’64 and the Truffade Thrax follow as separate jobs. Deliver them in good condition for a bonus.' },
  { q: 'What do you get for finishing Randy’s Wish List in GTA VI?', a: '$25,000, the Supply & Demand trophy, Raul’s Tempesta, and the Domestic Timbers garage. Along the way, delivering the Mamba GT leads to registration for cars with advanced trackers.' },
  { q: 'What are the best cars to sell in GTA VI?', a: 'Cars on Randy’s Wish List pay the most. For regular sales, check the sell value in the WAiNK scan; our most valuable cars ranking lists the highest values we have recorded.', aHtml: 'Cars on Randy’s Wish List pay the most. For regular sales, check the sell value in the WAiNK scan; our <a href="{base}cars/rankings/most-valuable/">most valuable cars</a> ranking lists the highest values we have recorded.' },
  { q: 'What kinds of racing are in GTA VI?', a: 'Story mode includes circuit, street, off-road, elimination, and demolition races, plus separate Race Challenges with medal targets. Gellhorn events have car-rating requirements and offer rentals.' },
  { q: 'How many races are in GTA VI?', a: 'Story mode has 40 unique races and 13 separate Race Challenges. For 100% completion, win 30 different races and earn gold in 10 Race Challenges.' },
  { q: 'Where is Gellhorn International Raceway in GTA VI?', a: 'South of Port Gellhorn in Kelly County. It’s part of Gellhorn Motorsports Park and has several layouts.', aHtml: 'South of Port Gellhorn in Kelly County. It’s part of <a href="{base}guide/gellhorn-motorsports-park/">Gellhorn Motorsports Park</a> and has several layouts.' },
  { q: 'Are there car meets in GTA VI?', a: 'Yes, but so far only as scenery. Some races start at spots like a gas station, where locals hang out around their tuned cars. We haven’t found a way to join in, show your car, or earn anything there.' },
  { q: 'Will GTA VI have a Race Creator?', a: 'Rockstar has not confirmed a Race Creator or player-built race jobs for GTA VI.' },
  { q: 'Is GTA VI coming to PC?', a: 'Rockstar hasn’t announced a PC version. GamesBeat reports an early-2027 target, citing four unnamed industry sources, but Rockstar hasn’t confirmed it.' },
  { q: 'Where can I compare GTA VI cars?', a: 'Cars lets you browse racing-relevant GTA VI cars by class and manufacturer and compare the details currently available. Compare recorded prices, tested top speeds, and performance data where available, with sources and tuning categories kept alongside the results.', aHtml: '<a href="{base}cars/">Cars</a> lets you browse racing-relevant GTA VI cars by <a href="{base}cars/classes/">class</a> and <a href="{base}cars/manufacturers/">manufacturer</a> and <a href="{base}cars/compare/">compare</a> the details currently available. Compare recorded prices, tested top speeds, and performance data where available, with sources and tuning categories kept alongside the results.' },
  { q: 'Is there a Leonida Racing Discord for GTA VI racing?', a: 'Yes. Our Discord brings GTA racers, crews and car enthusiasts together to talk cars, share their work and find groups. You can join without a Leonida Racing account. A linked website account is needed for calendar event sign-ups and starting an LFG search.', aHtml: 'Yes. <a href="{base}discord/">Our Discord</a> brings GTA racers, crews and car enthusiasts together to talk cars, share their work and find groups. You can join without a Leonida Racing account. A linked website account is needed for calendar event sign-ups and starting an LFG search.' },
];

export const guideMethodology: string[] = [
  `Leonida Racing separates information into seven public evidence levels: <strong>Confirmed by Rockstar</strong>, <strong>Shown by Rockstar</strong>, <strong>Rockstar Interview</strong>, <strong>Reported from a Rockstar Demo</strong>, <strong>Tested in the game</strong>, <strong>Community Identification</strong>, and <strong>Not Confirmed</strong>. Each section carries one label for the evidence behind its central claim. When an individual detail uses a different evidence level, the text and its sources say so directly.`,
  `We check details in the game ourselves on PS5. These findings are labeled <strong>Tested in the game</strong>, with the car, shop, or event tested listed in the sources.`,
  `Official footage proves only what can be seen. A visible spoiler does not automatically prove a selectable spoiler upgrade, and a car at a meet does not automatically prove a player-hosted event system. Vehicle names and real-life inspirations identified by the community are labeled separately from Rockstar-confirmed names.`,
  `Sources are attached to the section they support, with timestamps for videos and official titles for screenshots. Reported theories may be included when they answer a useful question, with the publication and unconfirmed status made clear. Repetition across articles is not independent confirmation; an article’s use of leaked material is not presented as evidence from official footage. The page is updated when a source adds meaningful information or changes the evidence behind a claim.`,
];

/** Vehicle-count card (Fausto 2026-11-21): total of the nine in-game car types, no longer the GTABase count.
 *  Text: Codex 21.11.2026 (Guide-Update-2, point 17). Update value + checked date together. */
export const GUIDE_VEHICLES = {
  value: '157',
  label: 'Cars in the game',
  sourceLabel: '',
  sourceUrl: '',
  note: 'Across the game’s nine car types, as listed in the in-game vehicle progress menu. Checked November 21, 2026.',
};

// Share images (og:image) outside the Cars area, all with the Leonida Racing mark (Fausto 14.11.2026:
// every share image carries the logo). Rendered at build time by pages/og/site/[key].jpg.ts.
// src is relative to site/. src/assets/og/* are source photos only used here.
import type { EventType } from './hub';

export const ogSitePath = (key: string) => `og/site/${key}.jpg`;
const EVENT_TYPES: EventType[] = ['race', 'time-attack', 'league', 'car-meet', 'cruise', 'other'];

// title/kicker = the page has no picture of its own: its name over the section photo, so no two pages share a preview.
export const OG_SITE: { key: string; src: string; alt: string; title?: string; kicker?: string }[] = [
  // Home, account, legal pages and every page without its own (Fausto 14.11.: real game frame, not the AI image)
  { key: 'home', src: 'src/assets/og/home.jpg', alt: 'GTA VI race cars on Gellhorn International Raceway' },
  { key: 'hub', src: 'public/images/og/og-hub.jpg', alt: 'GTA VI car meet with customized cars and drivers' },
  // Gellhorn ranking + Time Attack: Visual/Racing/hotlap-gir-3 (1).png (Fausto 14.11.)
  // Gellhorn ranking + Time Attack: Visual/Racing/hotlap-gir-3 (1).png (Fausto 14.11.)
  { key: 'gellhorn', src: 'src/assets/og/gellhorn.jpg', alt: 'Race car on a wet Gellhorn International Raceway in GTA VI' },
  // Guide: its band photo (Fausto 29.12.2026: every page with a band shares that photo)
  { key: 'guide', src: 'public/images/guide/guide-band-1672.webp', alt: 'Night race through Vice City in GTA VI' },
  // One preview per page (Fausto 29.12.2026): the band photo, or what the page opens with.
  { key: 'guide-mod-shops', src: 'public/images/mod-shops/hero-rideout-workshop-1920.webp', alt: 'Car workshop at Rideout Customs in GTA VI' },
  { key: 'guide-bulletproof-cars', src: 'public/images/guide/bulletproof-gauntlet-1920.webp', alt: 'Bullets hitting the Devil’s Rope Gauntlet, a bulletproof car in GTA VI' },
  { key: 'guide-drifting', src: 'public/images/guide/drifter-elegy-garage-1920.webp', alt: 'Garage behind the Gellhorn drag strip in GTA VI' },
  { key: 'guide-races', src: 'public/images/guide/gellhorn-finish-line-1920.webp', alt: 'Finish line at Gellhorn International Raceway in GTA VI' },
  { key: 'guide-gellhorn', src: 'public/images/guide/gellhorn-park-aerial-1920.webp', alt: 'Aerial view of the Gellhorn Motorsports Park in GTA VI' },
  { key: 'ta-leaderboard', src: 'public/images/gellhorn-raceway-1672.jpg', alt: 'Gellhorn International Raceway in GTA VI' },
  { key: 'ta-seasons', src: 'public/images/gellhorn-supercars-paddock-1280.webp', alt: 'Supercars in the Gellhorn paddock in GTA VI' },
  { key: 'community', src: 'public/images/hub/community-band-1672.webp', alt: 'GTA VI racing community' },
  { key: 'community-events', src: 'public/images/hub/events-band-1672.webp', alt: 'GTA VI community event' },
  { key: 'community-crews', src: 'public/images/hub/crews-band-1672.webp', alt: 'GTA VI racing crew' },
  { key: 'community-tracks', src: 'public/images/hub/tracks-band-1672.webp', alt: 'GTA VI community track' },
  { key: 'discord', src: 'public/images/hub/hub-carmeet-1672.jpg', alt: 'Leonida Racing Discord server', title: 'Join our Discord', kicker: 'Leonida Racing' },
  { key: 'discord-bot', src: 'public/images/hub/hub-events-1672.jpg', alt: 'Leonida Racing Discord bot', title: 'Discord bot', kicker: 'Leonida Racing' },
  { key: 'about', src: 'public/images/hub/hub-carmeet-1672.jpg', alt: 'About Leonida Racing', title: 'About us', kicker: 'Leonida Racing' },
  { key: 'map', src: 'src/assets/og/map.jpg', alt: 'Interactive map of Leonida in GTA VI with cars, mod shops and races', title: 'GTA 6 Map', kicker: 'Leonida Racing' },
  { key: 'labs', src: 'public/images/labs/supercharger-vs-turbo/hero.webp', alt: 'Leonida Labs: GTA VI car tests', title: 'GTA 6 Car Tests', kicker: 'Leonida Labs' },
  { key: 'ta-submit', src: 'src/assets/og/gellhorn.jpg', alt: 'Submit a Gellhorn lap', title: 'Submit a lap', kicker: 'Time Attack' },
  { key: 'ta-lap-analyzer', src: 'public/images/gellhorn-corkscrew-1920.webp', alt: 'Corkscrew corner at Gellhorn International Raceway in GTA VI', title: 'Lap Analyzer', kicker: 'Time Attack' },
  { key: 'ta-how-it-works', src: 'src/assets/og/gellhorn.jpg', alt: 'How Time Attack works', title: 'How it works', kicker: 'Time Attack' },
  { key: 'ta-poll', src: 'src/assets/og/gellhorn.jpg', alt: 'Time Attack poll', title: 'Track limits: your vote', kicker: 'Time Attack' },
  { key: 'features', src: 'public/images/garage/cars-band-1920.webp', alt: 'Free features at Leonida Racing', title: 'Free garage, laps & crews', kicker: 'Leonida Racing' },
  { key: 'cars-how-we-measure', src: 'public/images/garage/cars-band-1920.webp', alt: 'How we measure cars in GTA VI', title: 'How we measure', kicker: 'GTA 6 Cars' },
  { key: 'cars-manufacturers', src: 'public/images/garage/cars-band-1920.webp', alt: 'GTA VI car manufacturers', title: 'Manufacturers', kicker: 'GTA 6 Cars' },
  { key: 'cars-classes', src: 'public/images/garage/cars-band-1920.webp', alt: 'GTA VI car classes', title: 'Car classes', kicker: 'GTA 6 Cars' },
  { key: 'cars-compare', src: 'public/images/garage/cars-band-1920.webp', alt: 'Compare GTA VI cars', title: 'Compare cars', kicker: 'GTA 6 Cars' },
  { key: 'cars-real-life', src: 'public/images/garage/cars-band-1920.webp', alt: 'GTA VI cars and their real-life counterparts', title: 'Real-life cars', kicker: 'GTA 6 Cars' },
  { key: 'cars-new', src: 'public/images/garage/cars-band-1920.webp', alt: 'New cars in GTA VI', title: 'New cars', kicker: 'GTA 6 Cars' },
  { key: 'cars-stats-chart', src: 'public/images/garage/cars-band-1920.webp', alt: 'GTA VI car stats chart', title: 'Stats chart', kicker: 'GTA 6 Cars' },
  ...EVENT_TYPES.map((t) => ({ key: `event-${t}`, src: `public/images/og/og-event-${t}.jpg`, alt: '' })),
];

/** Page path (below the base) -> its share image. Read by layouts/Base.astro; add a new page here. */
export const PAGE_OG: Record<string, string> = {
  'guide/mod-shops/': 'guide-mod-shops',
  'guide/bulletproof-cars/': 'guide-bulletproof-cars',
  'guide/drifting/': 'guide-drifting',
  'guide/races/': 'guide-races',
  'guide/gellhorn-motorsports-park/': 'guide-gellhorn',
  'time-attack/gellhorn-international-raceway/': 'ta-leaderboard',
  'time-attack/seasons/': 'ta-seasons',
  'community/': 'community',
  'community/events/': 'community-events',
  'community/crews/': 'community-crews',
  'community/tracks/': 'community-tracks',
  'discord/': 'discord',
  'discord/bot/': 'discord-bot',
  'about/': 'about',
  'map/': 'map',
  'labs/': 'labs',
  'time-attack/submit/': 'ta-submit',
  'time-attack/lap-analyzer/': 'ta-lap-analyzer',
  'time-attack/how-it-works/': 'ta-how-it-works',
  'time-attack/poll/': 'ta-poll',
  'features/': 'features',
  'cars/how-we-measure/': 'cars-how-we-measure',
  'cars/manufacturers/': 'cars-manufacturers',
  'cars/classes/': 'cars-classes',
  'cars/compare/': 'cars-compare',
  'cars/real-life-cars/': 'cars-real-life',
  'cars/new-cars/': 'cars-new',
  'cars/rankings/stats-chart/': 'cars-stats-chart',
};

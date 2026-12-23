// Data for /guide/mod-shops/ (Fausto 08./09.12.2026, DEC-0276).
// Sources: research doc "Mod-Shops in GTA VI – Recherche" (Claude Doc PBYQQL2LTmSoDG1mUciiUP), Gellhorn Labs/
// Launch-Wissen-Quellen Q8–Q52 and Fausto's in-game checks 19.11.–09.12.2026 (Blista '85, Furia, Carbonizzare,
// Coquette '64). Rule: two matching sources or our own check; single-source claims stay out.
// COPY STATUS: Claude draft 09.12.2026, approved by Fausto for launch; Codex style review pending (DEC-0088).

export interface ModShop {
  slug: string;
  name: string;
  kind: 'car' | 'bike';
  specialty: string;          // shown label
  specialist?: string;        // vehicles.specialist value that belongs here
  area: string;
  county: string;
  ultimate?: boolean;
  photo?: boolean;            // public/images/mod-shops/<slug>-exterior-{640,1280,1920}.webp
  photoAlt?: string;
  fullKit?: string;           // build name in Pro Builds → Full Kits
  wheelKits?: string[];
  only?: string[];            // highlights (2+ sources or our own check), not necessarily exclusive
  text: string; // trusted HTML; {base} = site base URL (links since 17.12.2026)
}

export const modShops: ModShop[] = [
  { slug: 'coastal-auto-care', name: 'Coastal Auto Care', kind: 'car', specialty: 'Retro', area: 'Southwest of Key Lento', county: 'Mariana County', photo: true,
    photoAlt: 'Coastal Auto Care, a turquoise roadside garage with pennant flags and hand-painted signs, in GTA VI.',
    fullKit: 'Retro Build', wheelKits: ['Raised Suspension Kit', 'Lowered Suspension Kit'],
    only: ['Retro Build for almost any car', 'Retro wheels and steering wheels'],
    text: 'The first mod shop the story takes you to, in the mission “Just a Scratch.” No car in our database has Retro as its specialist, yet Coastal sells its Retro Build to other cars too, even to an Emerus. With the Ultimate Edition, Jason’s ’70 Ganado gets a free Retro Build here in Chapter 1.' },
  { slug: 'capri-classic', name: 'Capri Classic', kind: 'car', specialty: 'Muscle cars', specialist: 'Muscle', area: 'Capri, south of Tortoise Lake', county: 'Mariana County', photo: true,
    photoAlt: 'Capri Classic, a long white workshop with a Capri Classic sign and a tow truck out front, in GTA VI.',
    fullKit: 'Muscle Build', wheelKits: ['Classic Muscle Setup', 'Raked Drag Stance'],
    only: ['Blowers and air filters that stick out of the hood', 'Intakes you can see through the hood', 'Drag, Muscle, and Vintage tires'],
    text: 'Muscle car country. The Raked Drag Stance adds the most Speed of any wheel kit we’ve tested, but it lowers the road rating. The Muscle Build Elite is the cheapest Elite kit we’ve seen, because it leaves out induction: you can add about 22 road rating on top.' },
  { slug: 'stockyard-speedshop', name: 'Stockyard Speedshop', kind: 'car', specialty: 'Hot rods', specialist: 'Hot Rods', area: 'North Stockyard', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Stockyard Speedshop, a graffiti-covered workshop with a big Stockyard Speedshop sign on the roof, in GTA VI.',
    fullKit: 'Hot Rod Build', wheelKits: ['Classic Muscle Setup', 'Raked Drag Stance'],
    only: ['Drag-style full kits with wide rear tires', 'Drag, Muscle, and Vintage tires'],
    text: 'The hot-rod specialist. Its Hot Rod Build turns a car into a drag build with wide rear tires, and it fits cars without a specialist too: we put one on a Vivanite van.' },
  { slug: 'vice-auto-customs', name: 'Vice Auto Customs', kind: 'car', specialty: 'Tuners', specialist: 'Tuner', area: 'Southeast Balsero', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Vice Auto Customs, a black workshop with VAC logos under an overpass, in GTA VI.',
    fullKit: 'Street Racing Build', wheelKits: ['Dropped Stance', 'Street Racing Setup', 'Cambered Stance', 'Drift Setup (some cars)'],
    only: ['Drift Setup wheel kit', 'Drift tires', 'Underglow'],
    text: 'The only shop with the Drift Setup, and only for <a href="{base}guide/drifting/#cars">some cars</a>. Our front-wheel-drive Blista ’85 didn’t get it. The Street Racing Setup is the cheap way to more grip on asphalt: $3,000 for a big gain.' },
  { slug: 'euroform-automotive', name: 'Euroform Automotive', kind: 'car', specialty: 'Luxury cars', specialist: 'Luxury', area: 'Little Cuba', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Euroform Automotive, a black corner building with car murals and the Euroform Automotive logo, in GTA VI.',
    fullKit: 'Luxury Build', wheelKits: ['Dropped Stance', 'Street Racing Setup', 'Cambered Stance', 'Track Racing Setup'],
    only: ['Track Racing Setup', 'Underglow'],
    text: 'The shop for luxury cars and supercars, and the best place for a track build: the Track Racing Setup grips more on asphalt and rates higher than the Street Racing Setup. Euroform sells it to other cars too.' },
  { slug: 'lowballers-customs', name: 'Lowballers Customs', kind: 'car', specialty: 'Lowriders', specialist: 'Lowriders', area: 'South Balsero', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Lowballers Customs with a colorful skull mural and lowriders parked out front, in GTA VI.',
    fullKit: 'Lowrider Build', wheelKits: ['Slammed Lowrider Setup'],
    only: ['Glitter and flip paints', 'Lowrider wheels'],
    text: 'Paint and wheels you won’t find anywhere else, and they fit other cars too.' },
  { slug: 'rideout-customs', name: 'Rideout Customs', kind: 'car', specialty: 'Donks', specialist: 'Donks', area: 'Crosstown', county: 'Vice-Dale County', ultimate: true, photo: true,
    photoAlt: 'Rideout Customs, a blue corner garage under a highway, in GTA VI.',
    fullKit: 'Donk Build', wheelKits: ['Subtle Donk Setup', 'Medium Donk Setup', 'Full Donk Setup'],
    only: ['Donk wheels and setups'],
    text: 'Ultimate Edition only. Detailed interiors, big wheels, and donk builds, even on a sedan.' },
  { slug: 'vice-vinyl', name: 'Vice Vinyl', kind: 'car', specialty: 'Wraps and liveries', area: 'South Stockyard', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Vice Vinyl, a workshop painted with a colorful wrap pattern, in GTA VI.',
    only: ['36 curated wraps'],
    text: 'Wraps for any car: 36 curated designs that no other shop sells. It has no full kits or wheel kits.' },
  { slug: 'whisler-motorsport', name: 'Whisler Motorsport', kind: 'car', specialty: 'Racing', area: 'Port Gellhorn, at the Gellhorn Motorsports Park', county: 'Kelly County', photo: true,
    photoAlt: 'Whisler Motorsport, a gray workshop with race cars parked out front, at the Gellhorn Motorsports Park in GTA VI.',
    fullKit: 'Racing Build', wheelKits: ['Track Racing Setup'],
    only: ['Track Racing Setup', 'Track, Drag, Performance, Sport, Vintage, and Rally tires'],
    text: 'Right at the entrance to the Gellhorn Motorsports Park. Like Euroform, it sells the Track Racing Setup.' },
  { slug: 'wasteland-off-road', name: 'Wasteland Off-Road', kind: 'car', specialty: 'Off-road', specialist: 'Off-Road', area: 'North of Port Gellhorn', county: 'Kelly County', photo: true,
    photoAlt: 'Wasteland Off-Road, a red brick workshop with a green roll-up door and stacked tires, in GTA VI.',
    fullKit: 'Off-Road Build', wheelKits: ['All-Terrain Lift Kit', 'Extreme Off-Road Lift Kit'],
    only: ['Snorkels', 'Rally, All-terrain, Extreme, Sand, and Paddle tires'],
    text: 'The off-road shop for everyone. Lift kits, snorkels, and the widest choice of off-road tires.' },
  { slug: 'one-eyed-willies', name: 'One-Eyed Willie’s Auto Shop', kind: 'car', specialty: 'Off-road, hand-painted liveries', specialist: 'Off-Road', area: 'North of Lake Leonida', county: 'Leonard County', ultimate: true, photo: true,
    photoAlt: 'One-Eyed Willie’s, a wooden shed painted with eyes and the words Paint Shop, in GTA VI.',
    only: ['Willie’s Creations mystery livery ($995)', 'Bash bars', 'Snorkels'],
    text: 'Ultimate Edition only. No full kits or lift kits here, but the only bash bars in the game and a mystery livery you only see after you buy it.' }, // 23.12.2026: Fausto in-game check (Tulip, Bobcat)
  { slug: 'two-wheel-fury', name: 'Two Wheel Fury Motorsport', kind: 'bike', specialty: 'Sport bikes', area: 'West of Southside', county: 'Vice-Dale County', photo: true,
    photoAlt: 'Two Wheel Fury Motorsport, a black workshop with a roller door, racing pennants and a TWF Motorsports sign, west of Southside in GTA VI.', // Fausto photo 17.12.2026; alt = Claude placeholder -> Codex
    text: 'Motorcycles only. Bring a car and the shop turns you away.' },
  { slug: 'dirt-merchants', name: 'Dirt Merchants', kind: 'bike', specialty: 'Dirt bikes', area: 'South of Port Gellhorn', county: 'Kelly County', photo: true,
    photoAlt: 'Dirt Merchants, a brick workshop with two roll-up doors and dirt bikes parked out front, south of Port Gellhorn in GTA VI.', // Fausto photo 16.12.2026; alt = Claude placeholder -> Codex
    wheelKits: ['All-terrain Setup'],
    text: 'Motorcycles only, for dirt bikes.' },
  { slug: 'ledford-motorcycle-workshop', name: 'Ledford Motorcycle Workshop', kind: 'bike', specialty: 'Choppers and classic motorcycles', area: 'Grayson', county: 'Lummox County', photo: true,
    photoAlt: 'Ledford Motorcycle Workshop, a stone garage with two roll-up doors and choppers parked out front, in Grayson in GTA VI.', // Fausto photo 17.12.2026; alt = Claude placeholder -> Codex
    text: 'Motorcycles only, for choppers and classic bikes.' },
];

// Specialist → shop slug(s). Off-Road has two shops; Willie's needs the Ultimate Edition.
export const SPECIALIST_SLUGS: Record<string, string[]> = {
  Tuner: ['vice-auto-customs'], Luxury: ['euroform-automotive'], 'Off-Road': ['wasteland-off-road', 'one-eyed-willies'],
  Muscle: ['capri-classic'], Donks: ['rideout-customs'], Lowriders: ['lowballers-customs'], 'Hot Rods': ['stockyard-speedshop'],
};

// What each shop offers to a car from another specialist (finder: "Also worth a trip").
export const ALSO: Record<string, string> = {
  'whisler-motorsport': 'Racing Build, Track Racing Setup, track tires',
  'euroform-automotive': 'Luxury Build, Track Racing Setup',
  'coastal-auto-care': 'Retro Build',
  'lowballers-customs': 'Lowrider Build, glitter paints, lowrider wheels',
  'vice-vinyl': '36 curated wraps',
  'vice-auto-customs': 'Street Racing Build, Street Racing Setup',
  'capri-classic': 'Muscle Build, drag tires',
  'rideout-customs': 'Donk Build',
  'one-eyed-willies': 'Willie’s Creations mystery livery',
  'stockyard-speedshop': 'Hot Rod Build',
  'wasteland-off-road': 'Lift kits, snorkels, off-road tires',
};

// Shops checked on a specific car (full kits or kits offered there). Emerus: TheJimmyJ57 drove it through the
// car shops (transcript 08.12.2026); Blista '85: our check at Euroform 08.12.2026.
export const CHECKED_AT: Record<string, string[]> = {
  'progen-emerus': ['coastal-auto-care', 'capri-classic', 'stockyard-speedshop', 'vice-auto-customs', 'lowballers-customs', 'rideout-customs', 'vice-vinyl', 'whisler-motorsport', 'one-eyed-willies'],
  'dinka-blista-compact': ['euroform-automotive'],
};

// Drift Setup yes/no now comes from the database (vehicles.drift_setup, Fausto 17.12.2026): see vehicleOptions[].driftSetup.

// Cars we fully measured (linked from the tests section).
export const TESTED_CARS: [string, string][] = [
  ['dinka-blista-compact', 'Dinka Blista ’85'], ['grotti-carbonizzare', 'Grotti Carbonizzare'],
  ['piccia-furia', 'Piccia Furia'], ['invetero-coquette-64', 'Invetero Coquette ’64'],
];

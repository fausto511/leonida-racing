// Shop profiles for /guide/mod-shops/ (Fausto 23.12.2026, DEC-0305; mockup "Mod Shops als Übersichtsseite", Vorschlag 3).
// Source: outputs/RECHERCHE-Mod-Shop-Teile-2026-12-23.md (Fausto's in-game checks 23.12.2026 + earlier checks + 2-source research).
// Rule: what is listed here was seen in the game or has two independent sources (null = not checked yet).
// "Only here" / "+N shops" tags are counted automatically within cars or within motorcycles, and only for
// part groups we checked in every shop of that kind, or that two sources tie to named shops (TAGGED). Other parts
// show no tag rather than a guessed one.

export type Part = string;
export interface ShopProfile {
  slug: string;              // = modShops[].slug in mod-shop-guide.ts
  logo: string | null;       // public/images/mod-shops/logos/<file>.webp (no logo for Two Wheel Fury yet)
  mapRef: string;            // map marker ref, /map/?m=<ref>
  specialistFor: string | null;
  fullKit: string | null | 'none';      // null = not checked yet
  wheelKits: Part[] | null | 'none';
  tires: Part[] | null;
  paint: Part[] | null;
  special: Part[];
  notes?: Partial<Record<'wheelKits' | 'tires' | 'paint' | 'special', string>>;
  unchecked?: boolean;       // profile not fully checked in the game yet
}

// Part groups that were checked in every shop of the same kind, so a count is honest.
export const TAGGED: Record<string, true> = {
  'Dropped Stance': true, 'Street Racing Setup': true, 'Cambered Stance': true, 'Track Racing Setup': true, 'Drift Setup': true,
  'Classic Muscle Setup': true, 'Raked Drag Stance': true, 'Slammed Lowrider Setup': true, 'Moderate Lift Kit': true,
  'All-Terrain Lift Kit': true, 'Extreme Off-Road Lift Kit': true, 'Raised Suspension Kit': true, 'Lowered Suspension Kit': true,
  'Custom Chopper Setup': true, 'All-terrain Setup': true,
  'Subtle Donk Setup': true, 'Medium Donk Setup': true, 'Full Donk Setup': true,
  Drift: true, Rally: true, Lowrider: true, Drag: true, Muscle: true, Sand: true, Paddle: true, 'All-terrain': true, Extreme: true,
  Chrome: true, Flip: true, Pearlescent: true, 'Brushed Metal': true, 'Satin Metallic': true, 'Premium Metallic': true,
  'Large flake glitter': true, 'Medium flake glitter': true, 'Fine flake glitter': true,
  Underglow: true, 'Bash bars': true, 'Willie’s Creations livery': true, '36 curated wraps': true, Snorkels: true,
  'Wheelie bar and drag chute': true, 'Visible intakes: trumpets and pipes': true, 'Rear plaques': true,
};

const BASIC = ['Gloss', 'Solid Metallic', 'Solid Satin', 'Solid Matte'];

export const shopProfiles: ShopProfile[] = [
  { slug: 'coastal-auto-care', logo: 'coastal-auto-care', mapRef: 'vehicle-mod-shop-006', specialistFor: 'Retro',
    fullKit: 'Retro Build', wheelKits: ['Raised Suspension Kit', 'Lowered Suspension Kit'], tires: ['Standard'],
    paint: ['Gloss', 'Solid Metallic'], special: ['Retro wheels', 'Retro steering wheels'] },
  { slug: 'capri-classic', logo: 'capri-classic', mapRef: 'vehicle-mod-shop-007', specialistFor: 'Muscle',
    fullKit: 'Muscle Build', wheelKits: ['Classic Muscle Setup', 'Raked Drag Stance'], tires: ['Standard', 'Drag', 'Muscle', 'Vintage'],
    paint: ['Smooth Gloss', 'Brushed Metal', 'Matte Metallic', 'Premium Metallic', 'Solid Satin', 'Solid Matte'],
    special: ['Visible intakes: trumpets and pipes', 'Wheelie bar and drag chute'] },
  { slug: 'stockyard-speedshop', logo: 'stockyard-speedshop', mapRef: 'vehicle-mod-shop-012', specialistFor: 'Hot Rods',
    fullKit: 'Hot Rod Build', wheelKits: ['Classic Muscle Setup', 'Raked Drag Stance'], tires: ['Standard', 'Drag', 'Muscle', 'Vintage'],
    paint: ['Gloss', 'Fine flake glitter', ...BASIC.slice(1)], notes: { paint: 'Glitter also as Glitter Flip' },
    special: ['Visible intakes: trumpets and pipes', 'Wheelie bar and drag chute'] },
  { slug: 'vice-auto-customs', logo: 'vice-auto-customs', mapRef: 'vehicle-mod-shop-009', specialistFor: 'Tuner',
    fullKit: 'Street Racing Build', wheelKits: ['Dropped Stance', 'Street Racing Setup', 'Cambered Stance', 'Drift Setup'],
    notes: { wheelKits: 'Drift Setup on some cars only' }, tires: ['Drift', 'Performance', 'Sport', 'Track'],
    paint: ['Gloss', 'Chrome', 'Brushed Metal', 'Flip', 'Pearlescent', 'Satin Metallic', 'Matte Metallic', 'Solid Metallic', 'Solid Satin', 'Solid Matte'],
    special: ['Underglow', 'Carbon fiber exterior trim', 'Smoke and color window tints', 'Colored exhaust flames'] }, // carbon trim: Fausto 23.12.2026, Bodywork → Trim
  { slug: 'euroform-automotive', logo: 'euroform-automotive', mapRef: 'vehicle-mod-shop-005', specialistFor: 'Luxury',
    fullKit: 'Luxury Build', wheelKits: ['Dropped Stance', 'Street Racing Setup', 'Cambered Stance', 'Track Racing Setup'],
    tires: ['Performance', 'Sport', 'Track'],
    paint: ['Smooth Gloss', 'Chrome', 'Brushed Metal', 'Flip', 'Pearlescent', 'Satin Metallic', 'Matte Metallic', 'Premium Metallic', 'Solid Satin', 'Solid Matte'],
    special: ['Underglow', 'Colored exhaust flames'] },
  { slug: 'lowballers-customs', logo: 'lowballers-customs', mapRef: 'vehicle-mod-shop-010', specialistFor: 'Lowriders',
    fullKit: 'Lowrider Build', wheelKits: ['Slammed Lowrider Setup'], tires: ['Standard', 'Lowrider'],
    paint: ['Gloss', 'Large flake glitter', 'Medium flake glitter', 'Fine flake glitter', 'Pearlescent', 'Solid Metallic'],
    notes: { paint: 'Each glitter also as Glitter Flip' }, special: ['Exterior trim in gold (12K to 24K)', 'Anodized exterior trim', 'Rear plaques', 'Shifters'],
    notes: { special: 'The gold and anodized finishes also work on the exhaust' } }, // trim: Fausto 23.12.2026 (Sentinel), Bodywork → Trim,
  { slug: 'rideout-customs', logo: 'rideout-customs', mapRef: 'vehicle-mod-shop-001', specialistFor: 'Donks',
    fullKit: 'Donk Build', wheelKits: ['Subtle Donk Setup', 'Medium Donk Setup', 'Full Donk Setup'], tires: ['Standard', 'Lowrider'],
    paint: ['Gloss', 'Large flake glitter', 'Medium flake glitter', 'Flip', 'Solid Metallic'],
    notes: { paint: 'Each glitter also as Glitter Flip' }, special: ['Rear plaques', 'Shifters'] }, // gold/anodized trim not checked here yet,
  { slug: 'vice-vinyl', logo: 'vice-vinyl', mapRef: 'vehicle-mod-shop-011', specialistFor: null,
    fullKit: 'none', wheelKits: 'none', tires: ['Performance', 'Sport', 'Track'],
    paint: ['Smooth Gloss', 'Chrome', 'Brushed Metal', 'Flip', 'Pearlescent', 'Satin Metallic', 'Matte Metallic', 'Premium Metallic', 'Solid Satin', 'Solid Matte'],
    special: ['36 curated wraps', 'Underglow', 'Smoke and color window tints', 'Colored exhaust flames'] },
  { slug: 'whisler-motorsport', logo: 'whisler-motorsport', mapRef: 'vehicle-mod-shop-004', specialistFor: null,
    fullKit: 'Racing Build', wheelKits: ['Track Racing Setup'], tires: ['Rally', 'Drag', 'Performance', 'Sport', 'Vintage', 'Track'],
    paint: ['Gloss', 'Solid Metallic'], special: ['Roll cage'], notes: { tires: 'The widest choice of tires for road cars' } }, // roll cage: Fausto in-game (Sultan), not at Wasteland; other shops unchecked
  { slug: 'wasteland-off-road', logo: 'wasteland-offroad', mapRef: 'vehicle-mod-shop-014', specialistFor: 'Off-Road',
    fullKit: 'Off-Road Build', wheelKits: ['Moderate Lift Kit', 'All-Terrain Lift Kit', 'Extreme Off-Road Lift Kit'],
    tires: ['Rally', 'All-terrain', 'Extreme', 'Sand', 'Paddle'], paint: BASIC,
    special: ['Snorkels', 'Bull bars and skid plates', 'Bed cages (pickups)', 'Off-road bumpers', 'Camo wraps', 'Coal Roll exhaust', 'Winch (some vehicles)'],
    notes: { special: 'Coal Roll is locked until you unlock it' } }, // Coal Roll: Fausto 23.12.2026 (Bison 900, locked). Underglow not seen (Bison, recheck pending)
  { slug: 'one-eyed-willies', logo: 'one-eyed-willies', mapRef: 'vehicle-mod-shop-015', specialistFor: 'Off-Road',
    fullKit: 'none', wheelKits: 'none', notes: { wheelKits: 'For lift kits, go to Wasteland Off-Road', tires: 'No Rally tires here' },
    tires: ['All-terrain', 'Extreme', 'Sand', 'Paddle'], paint: BASIC,
    special: ['Bash bars', 'Willie’s Creations livery', 'Snorkels', 'Bull bars and skid plates', 'Bed cages (pickups)'] },
  { slug: 'two-wheel-fury', logo: null, mapRef: 'vehicle-mod-shop-008', specialistFor: 'Sport bikes',
    fullKit: 'Racing Build', wheelKits: ['Track Racing Setup'], tires: ['Motorbike', 'Vintage', 'Sport'],
    paint: ['Smooth Gloss', 'Chrome', 'Brushed Metal', 'Flip', 'Pearlescent', 'Satin Metallic', 'Matte Metallic', 'Premium Metallic', 'Solid Matte'],
    special: ['Sprockets', 'Wheel covers'] },
  { slug: 'dirt-merchants', logo: 'dirt-merchants', mapRef: 'vehicle-mod-shop-013', specialistFor: 'Dirt bikes',
    fullKit: 'Off-Road Build', wheelKits: ['All-terrain Setup'], tires: ['Motorbike', 'All-terrain', 'Extreme'],
    paint: ['Gloss', 'Solid Metallic', 'Solid Matte'], special: ['Handguards', 'Handlebars', 'Sump guards', 'Frame and engine materials', 'Forks and mudguards', 'Sprockets', 'Wheel covers'],
    notes: { special: 'Handlebars and sump guards only on some bikes' } }, // 23.12.2026: SFB 1000 without, Enduro 72 with handlebars and sump guards
  { slug: 'ledford-motorcycle-workshop', logo: 'ledford-motorcycle', mapRef: 'vehicle-mod-shop-016', specialistFor: 'Choppers',
    fullKit: 'Classic Build', wheelKits: ['Custom Chopper Setup'], tires: ['Motorbike', 'Vintage', 'Sport'], notes: { tires: 'Sport tires give the higher road rating. The other two have the same stats and a higher off-road rating.' },
    paint: ['Smooth Gloss', 'Brushed Metal', 'Matte Metallic', 'Premium Metallic'],
    special: ['Handguards', 'Frame and engine materials', 'Forks and mudguards', 'Sprockets', 'Wheel covers'] }, // Fausto in-game 23.12.2026 (Nagasaki SFB 1000)
];

// What every car shop sells (table "Every car shop sells these", as in mockup V3; roll cage left out: seen at Whisler only).
export const COMMON_PARTS: [string, string][] = [
  ['Performance', 'Engine (Stage 1–4), induction, transmission, nitrous'],
  ['Bodywork', 'Hood, spoiler, front and rear bumpers, mirrors, windows'],
  ['Cosmetics', 'Respray, liveries, plates'], // decals not at Coastal (Fausto 23.12.2026)
  ['Wheels', 'Rims, rim colors, rim size'],
  ['Interior', 'Steering wheel, seats, upholstery'],
];

// Extra search words for the part search (lowercase).
export const PART_ALIASES: Record<string, string[]> = {
  Underglow: ['neon', 'underglow', 'lights under'], Handguards: ['handguard', 'hand guard'], 'Roll cage': ['roll cage', 'rollcage', 'cage'], 'Carbon fiber exterior trim': ['carbon', 'forged carbon', 'trim'], Handlebars: ['handlebar', 'bars'], 'Sump guards': ['sump', 'skid plate', 'bash plate'], 'Bash bars': ['bash', 'bumper bar'], Snorkels: ['snorkel'],
  'Colored exhaust flames': ['flames', 'backfire', 'exhaust flames', 'emission'], 'Smoke and color window tints': ['tint', 'murdered out', 'window'],
  'Drift Setup': ['drift kit', 'drift wheel kit', 'drift suspension'], Drift: ['drift tires', 'drift tyres'],
  'Large flake glitter': ['glitter'], 'Medium flake glitter': ['glitter'], 'Fine flake glitter': ['glitter'],
  'Willie’s Creations livery': ['mystery livery', 'willie'], '36 curated wraps': ['wrap', 'vinyl'],
  'Visible intakes: trumpets and pipes': ['intake', 'trumpet', 'blower'], 'Wheelie bar and drag chute': ['wheelie', 'parachute', 'chute'],
  'Raked Drag Stance': ['drag kit', 'drag stance'], 'Track Racing Setup': ['track kit', 'race suspension'],
  'Moderate Lift Kit': ['lift kit'], 'All-Terrain Lift Kit': ['lift kit'], 'Extreme Off-Road Lift Kit': ['lift kit'],
  'Exterior trim in gold (12K to 24K)': ['gold', 'trim', '24k', 'chrome trim'], 'Anodized exterior trim': ['anodized', 'trim'], 'Rear plaques': ['plaque'], Shifters: ['shifter'],
  'Coal Roll exhaust': ['coal roll', 'black smoke', 'rolling coal'], Rally: ['rally tires'], Track: ['slicks', 'race tires', 'track tires'], 'Winch (some vehicles)': ['winch'],
};

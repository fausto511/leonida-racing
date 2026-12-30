// Alt texts for vehicle photos on the vehicle detail pages (and their share
// image). Approved by Fausto 2026-10-02 (Codex Zuarbeit/Leonida-Racing-Alt-Texte.md;
// Kamacho + Riata Classic corrected to what the photo shows). In tiles and
// overviews the same photos stay decorative (alt=""), the name is right there.
// New photo: "[Color] [Make Model] [view/action] [setting]" -- only what is visible.
export const vehiclePhotoAlt: Record<string, string> = {
  'granforma-zorrusso': 'Red GranForma Zorrusso parked at a curb, front three-quarter view',
  // Added 2026-10-06 (Claude, from the photos; Fausto allowed alt texts without Codex):
  'annis-elegy-retro-custom': "Dark gray Annis Elegy '90 coupe parked in a sunlit lot, front three-quarter view",
  'declasse-tulip': 'Red Declasse Tulip driving toward the camera on a sunny road',
  'ubermacht-cypher': 'White Übermacht Cypher race car with a rear wing on a wet track, rear view',
  'vapid-caracara-4x4': 'Silver Vapid Caracara 4x4 pickup with hood stripe on a gravel driveway',
  'canis-kamacho': 'Green Canis Kamacho off-road truck against a glowing green backdrop',
  'declasse-mamba-gt': 'Red Declasse Mamba GT race car with number 36 livery',
  'sirius-transgressor-67': 'Turquoise Sirius Transgressor ’67 coupe viewed from the rear quarter',
  'grotti-cheetah-95': "Red Grotti Cheetah '95 with pop-up headlights in a parking space in front of a yellow building, front three-quarter view",
  'schyster-deviant': 'Schyster Deviant with red, white, and blue star-spangled livery',
  'vapid-dominator-67-buggy': "Lifted Vapid Dominator '67 Buggy outside an auto shop",
  'vapid-ganado-70': "Yellow Vapid Ganado '70 driving along a coastal road",
  'vapid-riata-classic': 'Dirt-covered white Vapid Riata ’70 with retro side stripes, close-up',
  'vapid-stanier-55': "Yellow and white Vapid Stanier '55 parked at a curb in front of a café terrace, front three-quarter view",
  // Added 2026-11-26 (Claude, from Fausto's in-game photos):
  'coil-raiden': 'Champagne Coil Raiden electric sedan parked in a parking space, front three-quarter view',
  'invetero-coquette': 'Silver Invetero Coquette with the roof panel off, parked in a parking lot, front three-quarter view',
  // Added 2026-11-26 evening (Claude, from Fausto's in-game photos):
  'declasse-granger-3600lx': "Red Declasse Granger 3600LX parked in front of a shop, front three-quarter view",
  'benefactor-schafter-v12': 'Red Benefactor Schafter V12 parked in a parking lot, front three-quarter view',
  'declasse-bobcat-xl-84': "Black Declasse Bobcat XL '84 pickup with a bull bar, parked in a parking lot, front three-quarter view",
  'albany-primo': 'Brown Albany Primo sedan parked in a parking lot, front three-quarter view',
  'willard-grouse-92': "Gray Willard Grouse '92 sedan at a gas station, front three-quarter view",
  // Added 2026-11-27 (Claude, from Fausto's in-game photos):
  'karin-futo': "Dark blue Karin Futo '85 parked in a parking lot in front of a concrete wall, front three-quarter view",
  'albany-manana': "Black Albany Manana '77 with the top up, parked in a parking lot, front three-quarter view",
  'imponte-phoenix': "Black Imponte Phoenix '77 parked in front of a shop, front three-quarter view",
  'ubermacht-sentinel-classic': "Cream Übermacht Sentinel '85 convertible with the top up, parked in a parking lot, front three-quarter view",
  // Added 2026-11-29 (Claude, from Fausto's in-game photos):
  'emperor-sultan': 'White Emperor Sultan sedan parked in front of a brick building, front three-quarter view',
  'albany-buccaneer': "White Albany Buccaneer '65 parked at a curb next to a bike lane, front three-quarter view",
  'karin-intruder': 'Dark gray Karin Intruder sedan parked in front of a sandwich shop, front three-quarter view',
  'dundreary-arcturus-93': "Dark red Dundreary Arcturus '93 parked in a parking lot, front three-quarter view",
  'declasse-walton-l35-stock': "Dark red Declasse Walton '81 pickup parked by the road, front three-quarter view",
  'vapid-montagne-pickup': 'White Vapid Montagne Pickup parked in a parking lot, front three-quarter view',
  // Added 2026-11-30 (Claude, from the photos):
  'dinka-sugoi': 'Blue Dinka Sugoi parked in a parking lot under palm trees, front three-quarter view',
  'willard-transient': 'Red Willard Transient parked in front of a garden with palm trees, front three-quarter view',
  'declasse-impaler-20': 'Red Declasse Impaler sedan parked in a sunny parking lot, front three-quarter view',
  'gallivanter-baller-ii': 'Black Gallivanter Baller SUV parked in front of a Chacey’s restaurant, front three-quarter view',
  'ocelot-jugular': 'Silver Ocelot Jugular sedan parked in front of a stone wall with palm trees, front three-quarter view',
  'karin-vivanite': 'Red Karin Vivanite minivan parked in front of a Chacey’s restaurant, front three-quarter view',
  // Added 2026-12-01 (Claude, from Fausto's in-game photos):
  'ubermacht-rebla-gts': 'Orange Übermacht Rebla GTS SUV parked in the shade of a building, front three-quarter view',
  'bravado-gresley-xt': 'White Bravado Gresley XT SUV parked in front of a warehouse, front three-quarter view',
  'declasse-vigero-zx-convertible': 'Gray Declasse Vigero ZX Convertible with the top down, parked in a parking lot, front three-quarter view',
  // Added 2026-12-01 midday (Claude, from Fausto's in-game photos):
  'declasse-bobcat-500-55': "Cream Declasse Bobcat 500 '55 pickup parked in a brick driveway in front of a house, front three-quarter view",
  'vapid-sandking-xt': 'Red Vapid Sandking XT dually pickup parked on a gravel lot, front three-quarter view',
  'vapid-sandking-xl': 'Red Vapid Sandking XL crew-cab pickup parked on a dirt lot next to a truck, front three-quarter view',
  'declasse-parkland-71': "Dark red Declasse Parkland '71 station wagon with wood-grain sides, parked in front of shops, front three-quarter view",
  // standouts (DEC-0256, 02.12.2026)
  'andrew-nodes-thrax': "Blue and black Andrew Node's Thrax standout parked in front of a shuttered garage, front three-quarter view",
  'blue-silk-walton': 'Metallic blue Blue Silk Walton standout pickup with chrome wheels in a parking lot, front three-quarter view',
  'nightlight-schafter': 'Orange Nightlight Schafter standout sedan with black stripes and a rear wing, parked in front of a building, front three-quarter view',
  'old-glory-caracara': 'Old Glory Caracara standout pickup with a stars-and-stripes wrap in a parking lot, front three-quarter view',
  'vanessas-growler': "Pink Vanessa's Growler standout sports car in a parking lot, front three-quarter view",
  'black-widow-emerus': 'Black Black Widow Emerus standout hypercar with sponsor livery and gold wheels at the Port Vice City container docks, front three-quarter view',
  'seaspray-emerus': 'Seaspray Emerus standout hypercar in light blue and orange with sponsor livery, orange wheels and a big rear wing, parked in front of a garage door, front three-quarter view',
  'reynolds-kit-car': 'Close-up of the pale green Reynolds Kit Car front with round headlight, R badge and wire wheel',
  'pegassi-infernus-classic': "Copper-orange Pegassi Infernus '96 parked on a sidewalk in front of a closed roller shutter, front three-quarter view",
  'vapid-marshall': 'Black Vapid Marshall monster truck with sponsor decals and huge tires on a dirt road, front three-quarter view',
  'devils-rope-gauntlet': "Devil's Rope Gauntlet standout muscle car with a dark rope-pattern wrap, front three-quarter view",
  'springtime-sungrazer': 'Cream and teal Springtime Sungrazer standout sedan in front of a coffee house, front three-quarter view',
  'pegassi-tempesta': 'Red Pegassi Tempesta supercar on a paved driveway in front of a house, front three-quarter view',
  'bravado-gauntlet-hellfire': 'Silver Bravado Gauntlet Hellfire muscle car parked in front of shops, front three-quarter view',
  'classique-stallion-68': "Light blue Classique Stallion '68 convertible parked by a wooden fence, front three-quarter view",
  'splattered-vitello': 'Splattered Vitello standout supercar with a pink and yellow paint-splatter finish in a parking lot, front three-quarter view',
  'anarchist-dominator': 'Matte black Anarchist Dominator standout muscle car with red racing stripes next to a traffic cone in a parking lot, front three-quarter view',
  'dundreary-chino-65': "Dark red Dundreary Chino '65 in front of a garage, front three-quarter view",
  'lipgloss-vitello': 'Metallic burgundy Lipgloss Vitello standout supercar with red wheels in a parking lot, front three-quarter view',
  'bravado-gauntlet-classic': "Purple Bravado Gauntlet Custom '69 with a black hood behind a building, front three-quarter view",
  'canis-mesa': 'Grey Canis Mesa SUV in a parking lot, front three-quarter view',
  'vapid-montagne': 'Blue Vapid Montagne SUV in a parking lot next to a stop sign, front three-quarter view',
  'invetero-coquette-d10': 'White Invetero Coquette D10 on a paved driveway in front of flower beds, front three-quarter view',
  'venturas-blvd-elegy': 'Venturas BLVD Elegy standout coupe with a black, white and blue sponsor livery and a rear wing in a parking lot, front three-quarter view',
  'buttermilk-comet-retro': 'Cream Buttermilk Comet Retro standout sports car with gold wheels in a parking lot, front three-quarter view',
  'pfister-astron': 'Dark brown Pfister Astron SUV on a red brick driveway circle, front three-quarter view',
  'pfister-comet-retro-custom': "Orange Pfister Comet '88 sports car on a sunny lot with palm trees behind it, front three-quarter view",
  'maibatsu-penumbra': 'White Maibatsu Penumbra coupe in a parking space in front of a concrete building, front three-quarter view',
  'chameleon-elegy': 'Purple Chameleon Elegy standout coupe with gold mesh wheels in a shaded parking lot, front three-quarter view',
  'vapid-dominator-gt': 'Silver Vapid Dominator GT convertible with the top down in a parking space in front of a building, front three-quarter view',
  'declasse-impaler-80': "White Declasse Impaler '80 sedan parked in front of a row of shops, front three-quarter view",
  'dundreary-landstalker-xl': 'Champagne-colored Dundreary Landstalker XL SUV in a parking lot with palm trees behind it, front three-quarter view',
  'benefactor-xls': 'Grey Benefactor XLS SUV in a sunny parking lot, front three-quarter view',
  'vapid-montagne-xl': 'Blue Vapid Montagne XL SUV parked in front of a building entrance, front three-quarter view',
  'progen-emerus': 'Red Progen Emerus hypercar with a black roof and a large rear wing in a parking lot, front three-quarter view',
  // Added 2026-12-07 (Claude, from Fausto's Visual/Cars/Garage photos):
  'vapid-dominator': 'Blue Vapid Dominator parked on a sunny driveway in front of a hedge, front three-quarter view',
  'gallivanter-baller-st-d': 'Dark gray Gallivanter Baller ST-D SUV with silver side trim in a parking lot behind a chain-link fence, front three-quarter view',
  'vapid-reclaimer': 'Red Vapid Reclaimer pickup at a Globe Oil gas station, front three-quarter view',
  'bareback-cypher': 'Red-orange Bareback Cypher standout coupe with an exposed engine and a rear wing, parked in front of a roller door, front three-quarter view',
  // Added 2026-12-08 (Claude, from Fausto's photos):
  'bravado-bison-1800': 'Champagne Bravado Bison 1800 crew-cab pickup in a parking lot in front of a repair shop, front three-quarter view',
  'bravado-bison-3800': 'Gray Bravado Bison 3800 heavy-duty crew-cab pickup outside an auto parts shop, front three-quarter view',
  'karin-rebel': "Tan Karin Rebel '84 4x4 pickup inside a car wash, front three-quarter view",
  'bravado-sojourn': 'Silver Bravado Sojourn minivan in a parking space, front three-quarter view',
  // Added 2026-12-15 (Claude, from Fausto's photo):
  'vapid-dominator-asp': 'Yellow Vapid Dominator ASP coupe in front of a tire shop garage, front three-quarter view',
  // Added 2026-12-18 (Claude, from Fausto's photos):
  'darkling-dominator': 'Purple Darkling Dominator standout with white racing stripes and a checkered side livery in a rail yard, front three-quarter view',
  'gunrunner-kamacho': 'Gunrunner Kamacho standout off-road pickup in green hexagon camouflage with a front bull bar and off-road tires, in front of a roller door, front three-quarter view',
  // Added 2026-12-19 (Claude, from Fausto's photo):
  'deep-pockets-coquette-d10': 'Blacked-out Invetero Coquette D10 with carbon trim and a DEEPCKTS license plate on a mansion driveway, front three-quarter view',
  // Added 2026-12-22 (Claude, from Fausto's photo):
  'drifter-elegy': 'Dark blue Annis Drifter Elegy drift car with Toro Wheels and sponsor livery, blue rims and an exposed intercooler, in front of a tire rack at a raceway workshop, front three-quarter view',
  // Added 2026-12-23 (Claude, from Fausto's photos):
  'moses-sultan': "Dark grey Moses' Sultan standout sedan with black wheels in a dim workshop, front three-quarter view",
  'vapid-reclaimer-70': "White Vapid Reclaimer '70 pickup with chrome grille and VAPID lettering in a sunlit lot, front three-quarter view",
  // Added 2026-12-25 (Claude, from Fausto's photo):
  'rauls-tempesta': "Lime green Raul's Tempesta standout supercar with black fender flares, hood lights and a roof light bar in front of a warehouse, front three-quarter view",
  // Added 2026-12-29 (Claude, from Fausto's photo):
  'gold-rush-tempesta': 'Chrome gold Pegassi Gold Rush Tempesta standout supercar with gold wheels in a green parking lot, front three-quarter view',
  // Fausto 29.12.2026
  'tsunami-zorrusso': 'Gray-blue GranForma Tsunami Zorrusso standout supercar with light blue racing livery and rear wing in front of an open garage, front three-quarter view',
  'emancipator-stallion': "Dark blue Classique Emancipator Stallion '68 standout muscle car with a red lower stripe and black soft top at a race track, front three-quarter view",
  'bourbon-windsor': 'Amber orange Buckingham Bourbon Windsor standout convertible donk with large gold wheels and the top down, front three-quarter view',
  // Fausto 30.12.2026
  'beast-chino': "Black Dundreary Beast Chino '65 standout coupe with chrome bumpers and whitewall tires in a parking lot, front three-quarter view",
};

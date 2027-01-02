// Leonida Labs test reports (Fausto 09.12.2026): only tests we can fully back up with recordings.
// Each report lives at /labs/<slug>/. No main-menu item for now, only a footer link.
// COPY STATUS: Claude copy goes live without waiting for Codex (Fausto 10.12.2026); Codex reviews afterwards and may suggest changes.
// draft: true = page is built but noindex, kept out of the /labs/ list, the sitemap and llms.txt (e.g. until screenshots are in).
export type LabKind = 'Track test' | 'Panel test';

export interface LabTest {
  no: string;          // "001"
  slug: string;        // URL below /labs/
  title: string;       // list + h1
  question: string;    // one line, what the test asks
  result: string;      // two sentences max
  kind: LabKind;
  date: string;        // ISO date of the test
  published: string;   // ISO date of the report
  image: string;       // below public/
  imageAlt: string;
  updated?: string;    // ISO date of the last update (ongoing studies)
  ongoing?: boolean;
  draft?: boolean;
}

export const LAB_TESTS: LabTest[] = [
  {
    no: '001',
    slug: 'weight-reduction',
    title: 'Weight reduction: doors and fenders off',
    question: 'Does a car accelerate faster in GTA VI when you knock its doors and front fenders off?',
    result: 'Yes, on our test car. Without doors the Progen Emerus was 0.12 s quicker on the Gellhorn dragstrip, without doors and front fenders 0.21 s (about 2%), and every run with fewer parts beat every run with more.',
    kind: 'Track test',
    date: '2026-12-05',
    published: '2026-12-09',
    image: 'images/labs/weight-reduction-runs.webp',
    imageAlt: 'Three dragstrip runs of a yellow Progen Emerus side by side in GTA VI: intact, without doors, and without doors and front fenders',
  },
  {
    no: '002',
    slug: 'tuning-study',
    title: 'Tuning study: what every upgrade really does',
    question: 'What do engine, turbo, transmission, nitrous, tires, wheel kits and Pro Build kits change in GTA VI, and what do they cost?',
    result: 'On a regular car, an Elite kit gives exactly the same stats as its single parts, and part prices are the same on every car. Upgrades help weak cars far more than fast ones, and nitrous never counts toward a car’s rating.',
    kind: 'Panel test',
    date: '2026-12-08',
    published: '2026-12-10',
    updated: '2027-01-02', // 02.01.2027: Sultan and Growler part by part, spoilers, Drift Setup
    ongoing: true,
    // draft removed 17.12.2026 (Fausto): live with Whisler screenshots
    image: 'images/labs/tuning-study/hero-exhaust.webp',
    imageAlt: 'The Custom Exhaust preview on a Progen Emerus in a GTA VI mod shop: the stat panel shows +0.1 Speed and +3 road rating in green',
  },
  {
    no: '003',
    slug: 'emerus-vs-thrax',
    title: 'Emerus vs. Thrax: which supercar is faster?',
    question: 'Which is faster in GTA VI, the Progen Emerus or the Truffade Thrax, and where?',
    result: 'The Thrax wins in a straight line, stock and fully upgraded, on the dragstrip and in top speed. Around Gellhorn the Emerus is quicker, because it carries more speed through the corners.',
    kind: 'Track test',
    date: '2026-12-10',
    published: '2026-12-15',
    image: 'images/labs/emerus-vs-thrax/hero.webp',
    imageAlt: 'A red Progen Emerus and a blue Truffade Thrax side by side at the start of the Gellhorn dragstrip in GTA VI',
  },
  {
    no: '004',
    slug: 'deep-pockets-coquette',
    // reframed 19.12.2026 (Fausto): the finding is the kind of car, not this one car
    title: 'Hidden variants: faster cars that aren’t Standouts',
    question: 'Are there faster versions of regular cars outside the Standout sets, how much faster are they, and does the edge survive a full upgrade?',
    result: 'Yes. The Deep Pockets Coquette is no Standout, yet it comes with a part you can’t buy: road rating 748 as found against 707 for a regular Coquette D10. Fully upgraded with single parts it stays 4 points ahead. An Elite kit takes the edge away.',
    kind: 'Panel test',
    date: '2026-12-19',
    published: '2026-12-19',
    image: 'images/labs/deep-pockets-coquette/hero.webp',
    imageAlt: 'A blacked-out Invetero Coquette D10 with a DEEPCKTS license plate on a mansion driveway in GTA VI, front three-quarter view',
    // published 19.12.2026 (Fausto): screenshots in; WAiNK scan and Elite preview read in game, not photographed
  },
  {
    no: '005',
    slug: 'supercharger-vs-turbo',
    // tests Fausto 21.–22.12.2026, Gellhorn laps YtTitanium-xever; report 27.12.2026 (Fausto: Test 5 after Hidden variants)
    title: 'Supercharger vs. turbo: which is faster?',
    question: 'The stat panel says the turbo beats the supercharger on Speed and Acceleration. Is that true on the track, and does the supercharger have a use at all?',
    result: 'Fully upgraded, the turbo is faster: quicker over the quarter mile, a higher top speed and a faster Gellhorn lap. The supercharger wins the launch, and on a stock car with only one part it beat the turbo in every dragstrip run, even though the panel says the opposite.',
    kind: 'Track test',
    date: '2026-12-21',
    published: '2026-12-27',
    image: 'images/labs/supercharger-vs-turbo/hero.webp',
    imageAlt: 'An orange Vapid Lowline on the start line of the Gellhorn dragstrip in GTA VI, with the grandstand behind it',
  },
  {
    no: '006',
    slug: 'does-weight-matter',
    // tests Fausto 30.12.2026 (T33), report 31.12.2026
    title: 'What slows your car down? Passenger, loot and fuel tested', // Fausto 31.12.2026
    question: 'Does a passenger, a trunk full of loot or a full tank slow your car down in GTA VI? And does it matter who drives?',
    result: 'A passenger does. With two people in the car, our stock Sultan was 0.218 s slower on the dragstrip. Four loot bags, a full tank and who’s driving made no difference we could measure.',
    kind: 'Track test',
    date: '2026-12-30',
    published: '2026-12-31',
    image: 'images/labs/does-weight-matter/hero-loading.webp',
    imageAlt: 'Jason and Lucia carrying loot bags to the open trunk of a yellow Emperor Sultan at the Gellhorn dragstrip in GTA VI',
  },
];

export const LAB_PUBLISHED = LAB_TESTS.filter((t) => !t.draft);
export const labDraftPaths = () => LAB_TESTS.filter((t) => t.draft).map((t) => `/labs/${t.slug}/`);

export const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

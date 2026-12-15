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
    result: 'An Elite kit gives exactly the same stats as its single parts, and part prices are the same on every car. Upgrades help weak cars far more than fast ones, and nitrous never counts toward a car’s rating.',
    kind: 'Panel test',
    date: '2026-12-08',
    published: '2026-12-10',
    updated: '2026-12-10',
    ongoing: true,
    draft: true, // TODO Fausto: mod shop screenshots, then draft: false
    image: 'images/labs/tuning-study/hero.webp',
    imageAlt: 'Mod shop stat panel in GTA VI with a part selected',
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
    draft: true, // TODO Fausto: YouTube link of the test video (VIDEO_URL in the page), then draft: false
    image: 'images/labs/emerus-vs-thrax/hero.webp',
    imageAlt: 'A red Progen Emerus and a blue Truffade Thrax side by side at the start of the Gellhorn dragstrip in GTA VI',
  },
];

export const LAB_PUBLISHED = LAB_TESTS.filter((t) => !t.draft);
export const labDraftPaths = () => LAB_TESTS.filter((t) => t.draft).map((t) => `/labs/${t.slug}/`);

export const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// Leonida Labs test reports (Fausto 09.12.2026): only tests we can fully back up with recordings.
// Each report lives at /labs/<slug>/. No main-menu item for now, only a footer link.
// COPY STATUS: Claude copy, live as written (Fausto 10.12.2026: Claude ran the tests with him); Codex only cross-checks facts/wording.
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
];

export const fmtDate = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

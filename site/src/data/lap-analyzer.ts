// Lap Analyzer (Fausto 08.12.2026, test page, noindex): compare a Gellhorn lap video with the reference lap
// sector by sector. The analysis runs in the visitor's browser (scripts/lap-analyzer.ts), nothing is uploaded.
// Reference lap (Fausto 23.12.2026): the top lap we can measure best, not always the record (e.g. record under review).
// Sectors measured by Claude from the original video file (Gellhorn Labs/sektoren-test, method:
// skript/pipe.py, checked with the Lap Analyzer itself), video use allowed by the driver (runs.video_use_ok). New reference lap = new numbers here.
export const LAP_ANALYZER_PATH = 'time-attack/lap-analyzer/';
export const LAP_ANALYZER_INDEXABLE = true; // Fausto 17.12.2026: indexable
export const GELLHORN_CHECKPOINTS = 25; // 26 sectors

export type ReferenceLap = { label: string; note: string; driver: string; lapMs: number; car: string; youtubeId: string; sectors: number[]; videoStart: number[] };
/** Two reference laps (Fausto 26.12.2026): "open" = fastest lap overall, "season" = fastest lap under the season rules
 *  (from Season 2: no nitro, all parts on, no cutting; DEC-0303). Labels don't say "record", so nothing is wrong
 *  the moment a lap is beaten. Emerus only for now. sectors: seconds, 1..26, race clock read on the first frame of each
 *  countdown jump (26.12.2026, the same method gives the old 2:43.797 splits back exactly). videoStart: video time (s)
 *  in the YouTube video where each sector starts. */
export const REFERENCE_LAPS: Record<'open' | 'season', ReferenceLap> = {
  open: {
    label: 'Open rules', note: 'Nitro, removed parts and cutting allowed',
    driver: 'YtTitanium-xever', lapMs: 163670, car: 'Progen Emerus (Black Widow)', youtubeId: 'CoeulhAuteU', // ±0.03 s
    sectors: [5.747, 7.387, 6.35, 7.284, 5.884, 7.016, 5.792, 6.817, 5.721, 6.082, 7.204, 5.715, 7.417, 6.584, 6.488, 6.476, 6.048, 6.95, 6.331, 7.253, 6.885, 5.882, 5.348, 5.719, 5.681, 3.609],
    videoStart: [3.078, 8.825, 16.2, 22.539, 29.813, 35.669, 42.676, 48.448, 55.255, 60.961, 67.034, 74.207, 79.913, 87.321, 93.86, 100.334, 106.773, 112.813, 119.753, 126.059, 133.3, 140.173, 146.046, 151.385, 157.09, 162.763],
  },
  season: {
    label: 'Season rules', note: 'No nitro, all parts on, no track-limit violations',
    driver: 'YtTitanium-xever', lapMs: 168199, car: 'Progen Emerus (Black Widow)', youtubeId: 'LSIOsm-Cq4A', // ±0.07 s, single frames missing in the video
    sectors: [5.923, 7.531, 6.599, 7.607, 6.07, 7.048, 5.837, 6.978, 5.822, 6.394, 7.213, 5.954, 7.793, 6.822, 6.547, 6.531, 6.325, 6.999, 6.508, 7.401, 6.964, 5.959, 5.421, 5.769, 6.529, 3.655],
    videoStart: [3.486, 9.409, 16.917, 23.49, 31.064, 37.087, 44.094, 49.9, 56.84, 62.646, 69.019, 76.193, 82.132, 89.906, 96.697, 103.203, 109.693, 116.016, 122.973, 129.446, 136.82, 143.76, 149.7, 155.105, 160.844, 167.351],
  },
};
export type RefKey = keyof typeof REFERENCE_LAPS;
export const DEFAULT_REF: RefKey = 'open';
export const refTime = (r: ReferenceLap) => `${Math.floor(r.lapMs / 60000)}:${((r.lapMs % 60000) / 1000).toFixed(3).padStart(6, '0')}`;

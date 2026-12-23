// Lap Analyzer (Fausto 08.12.2026, test page, noindex): compare a Gellhorn lap video with the reference lap
// sector by sector. The analysis runs in the visitor's browser (scripts/lap-analyzer.ts), nothing is uploaded.
// Reference lap (Fausto 23.12.2026): the top lap we can measure best, not always the record (e.g. record under review).
// Sectors measured by Claude from the original video file (Gellhorn Labs/sektoren-test, method:
// skript/pipe.py, checked with the Lap Analyzer itself), video use allowed by the driver (runs.video_use_ok). New reference lap = new numbers here.
export const LAP_ANALYZER_PATH = 'time-attack/lap-analyzer/';
export const LAP_ANALYZER_INDEXABLE = true; // Fausto 17.12.2026: indexable
export const GELLHORN_CHECKPOINTS = 25; // 26 sectors

export const REFERENCE_LAP = {
  driver: 'YtTitanium-xever',
  lapMs: 163797,
  car: 'Progen Emerus (Black Widow)',
  youtubeId: 'V3GT1KLFRvA',
  /** sector times in seconds, 1..26 (22.12.2026: all 25 checkpoints from the driver's 1080p/60 fps video, race clock
   *  read at each countdown jump, ±0.03 s; before: 2:46.536 by the same driver) */
  sectors: [5.782, 7.322, 6.386, 7.252, 5.931, 6.951, 5.733, 7.018, 5.719, 6.05, 7.227, 5.715, 7.554, 6.586, 6.418, 6.408, 6.17, 6.917, 6.336, 7.255, 6.821, 5.916, 5.381, 5.687, 5.717, 3.545],
  /** video time (s) in the YouTube video where each sector starts */
  videoStart: [3.526, 9.292, 16.593, 22.96, 30.191, 36.105, 43.036, 48.753, 55.751, 61.453, 67.486, 74.692, 80.391, 87.923, 94.49, 100.89, 107.28, 113.432, 120.329, 126.647, 133.881, 140.682, 146.581, 151.947, 157.618, 163.318],
};

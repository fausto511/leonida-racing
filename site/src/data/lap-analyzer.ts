// Lap Analyzer (Fausto 08.12.2026, test page, noindex): compare a Gellhorn lap video with the world record
// sector by sector. The analysis runs in the visitor's browser (scripts/lap-analyzer.ts), nothing is uploaded.
// WR sectors measured by Claude from the original video file (Gellhorn Labs/sektoren-test, method:
// skript/pipe.py), video use allowed by the driver (runs.video_use_ok). New WR = new file + new numbers here.
export const LAP_ANALYZER_PATH = 'time-attack/lap-analyzer/';
export const LAP_ANALYZER_INDEXABLE = false;
export const GELLHORN_CHECKPOINTS = 25; // 26 sectors

export const WORLD_RECORD = {
  driver: 'GrandCoast',
  lapMs: 167343,
  car: 'Progen Emerus (Black Widow)',
  youtubeId: 'EtEeVnOnoYs',
  /** sector times in seconds, 1..26 */
  sectors: [6.284, 7.354, 6.484, 7.387, 6.0, 7.071, 5.755, 7.152, 5.797, 6.317, 7.227, 5.669, 8.021, 6.606, 6.665, 6.531, 6.259, 7.084, 6.374, 7.355, 7.018, 6.083, 5.382, 5.922, 5.917, 3.629],
  /** video time (s) in the YouTube video where each sector starts (assumes the file matches the upload) */
  videoStart: [2.24, 8.74, 16.08, 22.56, 29.93, 35.92, 42.98, 48.68, 55.82, 61.59, 67.9, 75.09, 80.75, 88.76, 95.35, 101.99, 108.49, 114.71, 121.79, 128.14, 135.49, 142.49, 148.57, 153.94, 159.84, 165.75],
};

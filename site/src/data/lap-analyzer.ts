// Lap Analyzer (Fausto 08.12.2026, test page, noindex): compare a Gellhorn lap video with the world record
// sector by sector. The analysis runs in the visitor's browser (scripts/lap-analyzer.ts), nothing is uploaded.
// WR sectors measured by Claude from the original video file (Gellhorn Labs/sektoren-test, method:
// skript/pipe.py, checked with the Lap Analyzer itself), video use allowed by the driver (runs.video_use_ok). New WR = new file + new numbers here.
export const LAP_ANALYZER_PATH = 'time-attack/lap-analyzer/';
export const LAP_ANALYZER_INDEXABLE = true; // Fausto 17.12.2026: indexable
export const GELLHORN_CHECKPOINTS = 25; // 26 sectors

export const WORLD_RECORD = {
  driver: 'YtTitanium-xever',
  lapMs: 166536,
  car: 'Progen Emerus (Black Widow)',
  youtubeId: 'ot8p17_7fJM',
  /** sector times in seconds, 1..26 (10.12.2026: from the driver's 360p/30 fps video, every checkpoint checked
   *  frame by frame, ±0.033 s; record before: GrandCoast 2:47.343) */
  sectors: [5.918, 7.589, 6.553, 7.394, 6.022, 7.059, 5.778, 6.998, 5.867, 6.19, 7.236, 5.771, 7.598, 6.735, 6.581, 6.5, 6.155, 6.924, 6.545, 7.231, 7.027, 6.021, 5.485, 5.759, 5.988, 3.612],
  /** video time (s) in the YouTube video where each sector starts (assumes the file matches the upload) */
  videoStart: [2.824, 8.742, 16.316, 22.856, 30.23, 36.236, 43.277, 49.016, 55.989, 61.828, 68.001, 75.175, 80.948, 88.522, 95.195, 101.735, 108.208, 114.348, 121.255, 127.761, 134.968, 141.975, 147.981, 153.453, 159.193, 165.165],
};

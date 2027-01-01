// Gellhorn Time Trial: the 26 checkpoint sectors (Fausto 28.12.2026, names checked by him, DEC-0309).
// Sector n = from checkpoint n-1 (start line for 1) to checkpoint n (finish for 26). Used by the Lap Analyzer.
// from/to: metres along TRACK_POINTS (data/gellhorn-track.ts), about 10 m exact. length: metres as the game counts them, read from
// two lap videos (01.01.2027, within 3 m of each other), used for the average speed. slope: clear climbs and drops only.
// corner: at least half of the sector is a bend.
export type GellhornSector = { name: string; from: number; to: number; length: number; slope: 'up' | 'down' | 'level'; corner: boolean };
export const GELLHORN_SECTORS: GellhornSector[] = [
  { name: 'Start', from: 0, to: 367, length: 364, slope: 'level', corner: false },
  { name: 'Long left-hander', from: 367, to: 753, length: 384, slope: 'level', corner: true },
  { name: 'Fast left-hander', from: 753, to: 1163, length: 406, slope: 'level', corner: false },
  { name: 'Long straight', from: 1163, to: 1716, length: 548, slope: 'level', corner: false },
  { name: '130R', from: 1716, to: 2166, length: 446, slope: 'up', corner: false },
  { name: 'Right-hander into the tunnel', from: 2166, to: 2664, length: 494, slope: 'level', corner: false },
  { name: 'Tunnel exit', from: 2664, to: 3011, length: 344, slope: 'level', corner: true },
  { name: 'Right-hander after the tunnel', from: 3011, to: 3327, length: 314, slope: 'level', corner: true },
  { name: 'Right-hander before Karussell', from: 3327, to: 3585, length: 256, slope: 'up', corner: true },
  { name: 'Approach to Karussell', from: 3585, to: 3963, length: 375, slope: 'up', corner: false },
  { name: 'Karussell', from: 3963, to: 4323, length: 357, slope: 'level', corner: true },
  { name: 'Approach to Corkscrew', from: 4323, to: 4640, length: 314, slope: 'up', corner: false },
  { name: 'Corkscrew', from: 4640, to: 4991, length: 349, slope: 'down', corner: true },
  { name: 'Fast section after Corkscrew', from: 4991, to: 5464, length: 469, slope: 'down', corner: false },
  { name: 'Knockhill, entry', from: 5464, to: 5894, length: 426, slope: 'down', corner: false },
  { name: 'Knockhill, exit', from: 5894, to: 6258, length: 360, slope: 'down', corner: true },
  { name: 'Turn 8, entry', from: 6258, to: 6659, length: 398, slope: 'up', corner: false },
  { name: 'Turn 8', from: 6659, to: 7070, length: 408, slope: 'level', corner: true },
  { name: 'Approach to Parabolica', from: 7070, to: 7523, length: 449, slope: 'down', corner: false },
  { name: 'Parabolica', from: 7523, to: 7975, length: 448, slope: 'level', corner: true },
  { name: 'Porsche Curves, first part', from: 7975, to: 8452, length: 473, slope: 'level', corner: false },
  { name: 'Porsche Curves, second part', from: 8452, to: 8840, length: 385, slope: 'level', corner: true },
  { name: 'Right-hander after Porsche Curves', from: 8840, to: 9193, length: 350, slope: 'level', corner: true },
  { name: 'Approach to Sunset Bend', from: 9193, to: 9580, length: 383, slope: 'level', corner: false },
  { name: 'Sunset Bend', from: 9580, to: 9878, length: 296, slope: 'level', corner: true },
  { name: 'Finish straight', from: 9878, to: 10104, length: 224, slope: 'level', corner: false },
];

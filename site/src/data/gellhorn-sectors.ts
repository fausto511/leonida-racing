// Gellhorn Time Trial: where each of the 26 checkpoint sectors is (Fausto 28.12.2026, names checked by him, DEC-0309).
// Sector n = from checkpoint n-1 (start line for 1) to checkpoint n (finish for 26). Used by the Lap Analyzer.
// line/mid: the track traced from the in-game map, cut at the checkpoints with the HUD progress in a lap video (about 1 % exact).
export const TRACK_VIEWBOX = '0 0 1000 959';
export const START_LINE = { x1: 365, y1: 319, x2: 325, y2: 293 };
export type GellhornSector = { name: string; mid: [number, number]; line: string };
export const GELLHORN_SECTORS: GellhornSector[] = [
  { name: 'Start', mid: [289, 383], line: '345,306 304,368 292,381 278,391 259,398 241,401 222,400 197,393' },
  { name: 'Long left-hander', mid: [123, 415], line: '197,393 166,384 154,384 145,386 134,391 128,397 123,407 123,415 130,425 142,433 160,438 207,447' },
  { name: 'Fast left-hander', mid: [322, 452], line: '207,447 247,453 281,454 322,452 353,447 374,439 391,428 405,413 417,392' },
  { name: 'Long straight', mid: [494, 270], line: '417,392 437,357 487,283 502,255 529,193 542,171 562,143' },
  { name: '130R', mid: [641, 56], line: '562,143 588,112 624,72 641,56 656,46 674,39 693,36 715,37 755,40' },
  { name: 'Right-hander into the tunnel', mid: [873, 46], line: '755,40 839,46 904,46 923,49 940,58 951,70 959,84 963,103' },
  { name: 'Tunnel exit', mid: [951, 206], line: '963,103 963,125 952,184 952,237 950,252 944,271 929,302' },
  { name: 'Right-hander after the tunnel', mid: [922, 379], line: '929,302 924,314 922,326 927,356 928,367 925,374 920,381 911,387 896,391 847,390' },
  { name: 'Right-hander before Karussell', mid: [784, 386], line: '847,390 804,400 794,399 787,393 784,384 785,369 806,323' },
  { name: 'Approach to Karussell', mid: [843, 239], line: '806,323 821,282 833,257 890,164' },
  { name: 'Karussell', mid: [868, 149], line: '890,164 902,143 906,126 904,120 900,116 894,116 886,120 879,129 862,161 849,180 829,204 806,227' },
  { name: 'Approach to Corkscrew', mid: [738, 280], line: '806,227 779,250 745,275 684,313 676,322 672,329' },
  { name: 'Corkscrew', mid: [637, 410], line: '672,329 668,354 663,370 639,407 606,453 597,469 591,484' },
  { name: 'Fast section after Corkscrew', mid: [583, 603], line: '591,484 585,522 584,581 582,627 591,721' },
  { name: 'Knockhill, entry', mid: [560, 828], line: '591,721 589,743 582,777 576,798 568,817 556,834 522,868 498,905 492,912 485,917' },
  { name: 'Knockhill, exit', mid: [403, 883], line: '485,917 471,920 453,917 432,909 415,897 401,880 371,831 363,816 359,800' },
  { name: 'Turn 8, entry', mid: [356, 697], line: '359,800 356,763 356,620 355,604 352,592' },
  { name: 'Turn 8', mid: [264, 569], line: '352,592 346,581 340,574 329,566 318,561 306,558 293,557 281,560 269,565 258,574 249,585 240,600 234,616 231,628 231,640 233,653 238,665' },
  { name: 'Approach to Parabolica', mid: [296, 768], line: '238,665 276,737 308,787 319,805 334,846 341,880' },
  { name: 'Parabolica', mid: [252, 905], line: '341,880 340,892 337,903 332,910 322,917 311,921 299,922 286,921 271,916 243,899 228,886 215,872 197,844 185,813' },
  { name: 'Porsche Curves, first part', mid: [186, 686], line: '185,813 182,794 181,769 187,701 186,686 180,667 166,639 150,620 130,605 102,593' },
  { name: 'Porsche Curves, second part', mid: [38, 537], line: '102,593 80,583 63,571 48,555 38,537 36,521 39,506 62,453' },
  { name: 'Right-hander after Porsche Curves', mid: [96, 363], line: '62,453 82,388 92,369 103,355 117,344 135,336 150,334 178,335' },
  { name: 'Approach to Sunset Bend', mid: [261, 279], line: '178,335 194,333 206,329 221,319 236,306 274,264 323,196' },
  { name: 'Sunset Bend', mid: [382, 157], line: '323,196 343,176 361,163 376,157 387,158 397,166 404,182 405,200 401,219' },
  { name: 'Finish straight', mid: [376, 266], line: '401,219 395,235 385,253 345,306' },
];

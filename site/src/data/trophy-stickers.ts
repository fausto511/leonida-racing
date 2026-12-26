// Trophy stickers (Codex Zuarbeit/Trophaeen-Sticker/Set-02/check, Fausto 26.12.2026).
// Files: public/images/trophies/<key with dashes>-200.webp and -400.webp (padded square, transparent).
// 400 px is the largest size on purpose: enough for the share image and sharp screens, not more (Fausto: keep them small).
// Only stickers from the folder `check` are approved (Fausto 26.12.2026); Proof of Pace: draft 'videokarten-korrigiert'.
// Trophies not listed here keep the placeholder medal.
export const TROPHY_STICKERS = new Set<string>([
  'brand_loyalty', 'bull_run', 'centurion', 'change_of_keys', 'class_explorer', 'collectors_edition', 'complete_set',
  'day_one', 'declassified', 'dream_garage', 'everyones_a_critic', 'fifty_keys', 'flat_six_pack', 'fleet_driver',
  'full_bravado', 'full_spectrum', 'green_flag', 'keys_to_the_city', 'muscle_memory', 'no_favorites', 'on_the_clock',
  'open_garage', 'podium_pace', 'proof_of_pace', 'proven_pace', 'record_setter', 'road_tester', 'rotation', 'silver_arrows', 'squad_up',
  'super_league', 'team_player', 'the_one_percent', 'tifosi', 'top_ten', 'total_domination', 'vapid_fire', 'window_shopper',
]);
// Locked trophies load a pre-desaturated copy (-g200/-g400, 85 % grey), so the colour file only loads once a driver
// has the trophy (Fausto 26.12.2026). CSS still fades them (opacity) like the medal.
export const stickerSrc = (base: string, key: string, w: 200 | 400, grey = false) => `${base}images/trophies/${key.replace(/_/g, '-')}-${grey ? 'g' : ''}${w}.webp`;
/** <img> markup for a sticker shown at `px` (1x/2x sources) */
export const stickerImg = (base: string, key: string, px: number, grey = false) =>
  `<img class="tr-stk" src="${stickerSrc(base, key, 200, grey)}" srcset="${stickerSrc(base, key, 200, grey)} 1x, ${stickerSrc(base, key, 400, grey)} 2x" width="${px}" height="${px}" alt="" loading="lazy" decoding="async" draggable="false" />`;

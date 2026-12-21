// Racing License card (RS-0159): builds the SVG for one member. Pure function, no network.
// Layout = mockup v3 agreed with Fausto on 21.12.2026 (1200 x 756 px).
// Fonts: "LR Display" (Archivo wdth 112) and "LR Text" (Instrument Sans) as static TTF,
// see site/public/fonts/license/. COPY STATUS: card texts are Claude placeholders, Codex review pending (DEC-0088).

export type Tier = "grey" | "bronze" | "silver" | "gold" | "pink";
export interface CardData {
  num: string;               // "LR-00143"
  name: string;              // Discord name as shown on the card
  avatar: string;            // data: URL (png/jpeg)
  logo: string;              // data: URL of lr-logo-color.png
  registered: boolean;
  registeredSince?: string;  // "19 Nov 2026"
  issued: string;            // "21 DEC 2026"
  asOf: string;              // "21 DEC 2026"
  badge?: { n: number; tier: Tier } | null;
  icon?: boolean;
  crew?: { tag: string; color: string } | null;
  best?: { time: string; car: string } | null;
  ahead?: number | null;     // percent
  carRecords: number;
  verifiedLaps: number;
  carsDriven: number;
  bestSeason?: { rank: number; season: number } | null;
  trophies: number;
  trophiesTotal: number;
  garage: number;
  qr: boolean[][];           // QR modules, true = dark
  dotm?: { month: string; times: number } | null; // Driver of the Month: latest month ("DEC 2026") + how often (RS-0161)
  season?: { label: string; times: number } | null; // Season Champion: latest title ("S2 · SUPER") + how often
  record?: { current: boolean } | null;           // held the overall Gellhorn record at some point (King of Gellhorn rule)
  launchWeek?: boolean;                           // Leonida Racing account by 26.11.2026 (Fausto 21.12.)
}
const GOLD = "#C8962A";
// round stamp: text on a circle path (top + bottom), centre lines
function roundStamp(id: string, cx: number, cy: number, r: number, rot: number, col: string, top: string, bottom: string, mid: string[], op = ".85") {
  const ro = r - 13;
  const lines = mid.map((t, i) => `<text x="${cx}" y="${cy + (i - (mid.length - 1) / 2) * 16 + 5}" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="${i === 0 ? 18 : 12.5}" fill="${col}" letter-spacing="1.4">${esc(t)}</text>`).join("");
  return `<g transform="rotate(${rot} ${cx} ${cy})" opacity="${op}">
  <path id="${id}t" d="M ${cx - ro} ${cy} A ${ro} ${ro} 0 0 1 ${cx + ro} ${cy}" fill="none"/>
  <path id="${id}b" d="M ${cx - ro - 9} ${cy} A ${ro + 9} ${ro + 9} 0 0 0 ${cx + ro + 9} ${cy}" fill="none"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${col}" stroke-width="3"/>
  <circle cx="${cx}" cy="${cy}" r="${r - 24}" fill="none" stroke="${col}" stroke-width="1.2"/>
  <text font-family="LR Display" font-weight="800" font-size="11" fill="${col}" letter-spacing="1.6" text-anchor="middle"><textPath href="#${id}t" xlink:href="#${id}t" startOffset="50%">${esc(top)}</textPath></text>
  <text font-family="LR Display" font-weight="800" font-size="11" fill="${col}" letter-spacing="1.6" text-anchor="middle"><textPath href="#${id}b" xlink:href="#${id}b" startOffset="50%">${esc(bottom)}</textPath></text>
  ${lines}</g>`;
}
function stamps(d: CardData) {
  let s = "";
  if (d.season) s += roundStamp("ss", 1092, 402, 66, -10, GOLD, "SEASON CHAMPION", "GELLHORN", [...d.season.label.split(" · "), ...(d.season.times > 1 ? [`×${d.season.times}`] : [])]);
  if (d.launchWeek) s += roundStamp("lw", 1098, 236, 50, 12, C.pink, "LAUNCH WEEK", "LEONIDA RACING", ["NOV", "2026"], ".8");
  if (d.record) s += `<g transform="rotate(7 895 588)" opacity=".8">
  <ellipse cx="895" cy="588" rx="104" ry="46" fill="none" stroke="${C.bg}" stroke-width="3"/>
  <ellipse cx="895" cy="588" rx="96" ry="38" fill="none" stroke="${C.bg}" stroke-width="1.2"/>
  <text x="895" y="${d.record.current ? 576 : 582}" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="13" fill="${C.bg}" letter-spacing="2">GELLHORN</text>
  <text x="895" y="${d.record.current ? 595 : 601}" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="16" fill="${C.bg}" letter-spacing="1.5">RECORD HOLDER</text>
  ${d.record.current ? `<text x="895" y="612" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="11" fill="${C.pink}" letter-spacing="2.4">CURRENT</text>` : ""}</g>`;
  return s;
}

const W = 1200, H = 756;
const C = { bg: "#0B0B14", card: "#14141F", text: "#FBF7EA", pink: "#F24B9D", orange: "#FF955A", onpink: "#2A0F22", muted: "#9C9CAB" };
// dark text with opacity (resvg: fill + fill-opacity instead of rgba)
const D55 = `fill="${C.bg}" fill-opacity=".55"`, D80 = `fill="${C.bg}" fill-opacity=".72"`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// ---- Code128 (set B) ----
const C128 = "11011001100,11001101100,11001100110,10010011000,10010001100,10001001100,10011001000,10011000100,10001100100,11001001000,11001000100,11000100100,10110011100,10011011100,10011001110,10111001100,10011101100,10011100110,11001110010,11001011100,11001001110,11011100100,11001110100,11101101110,11101001100,11100101100,11100100110,11101100100,11100110100,11100110010,11011011000,11011000110,11000110110,10100011000,10001011000,10001000110,10110001000,10001101000,10001100010,11010001000,11000101000,11000100010,10110111000,10110001110,10001101110,10111011000,10111000110,10001110110,11101110110,11010001110,11000101110,11011101000,11011100010,11011101110,11101011000,11101000110,11100010110,11101101000,11101100010,11100011010,11101111010,11001000010,11110001010,10100110000,10100001100,10010110000,10010000110,10000101100,10000100110,10110010000,10110000100,10011010000,10011000010,10000110100,10000110010,11000010010,11001010000,11110111010,11000010100,10001111010,10100111100,10010111100,10010011110,10111100100,10011110100,10011110010,11110100100,11110010100,11110010010,11011011110,11011110110,11110110110,10101111000,10100011110,10001011110,10111101000,10111100010,11110101000,11110100010,10111011110,10111101110,11101011110,11110101110,11010000100,11010010000,11010011100".split(",");
const C128_STOP = "1100011101011";
export function code128(text: string): string {
  const vals = [...text].map((ch) => { const v = ch.charCodeAt(0) - 32; if (v < 0 || v > 94) throw new Error("code128: unsupported char"); return v; });
  let sum = 104; vals.forEach((v, i) => { sum += v * (i + 1); });
  return C128[104] + vals.map((v) => C128[v]).join("") + C128[sum % 103] + C128_STOP;
}
function barcode(text: string, x: number, y: number, h: number, m: number) {
  const bits = code128(text); let s = "";
  for (let i = 0; i < bits.length;) {
    if (bits[i] === "1") { let j = i; while (j < bits.length && bits[j] === "1") j++; s += `<rect x="${(x + i * m).toFixed(2)}" y="${y}" width="${((j - i) * m).toFixed(2)}" height="${h}" fill="${C.bg}"/>`; i = j; } else i++;
  }
  // dark bars on a light strip with quiet zones (scanners can't always read light-on-dark)
  const q = 10 * m, w = bits.length * m + 2 * q;
  return { svg: `<rect x="${x - q}" y="${y - 8}" width="${w.toFixed(2)}" height="${h + 16}" rx="6" fill="${C.text}"/>` + s, end: x - q + w };
}

function qrSvg(m: boolean[][], x: number, y: number, size: number) {
  const n = m.length, c = size / n; let r = "";
  m.forEach((row, i) => row.forEach((v, j) => { if (v) r += `<rect x="${(x + j * c).toFixed(2)}" y="${(y + i * c).toFixed(2)}" width="${(c + .3).toFixed(2)}" height="${(c + .3).toFixed(2)}"/>`; }));
  return `<rect x="${x - 10}" y="${y - 10}" width="${size + 20}" height="${size + 20}" rx="8" fill="${C.text}" stroke="${C.bg}" stroke-opacity=".18"/><g fill="${C.bg}">${r}</g>`;
}

function guilloche() {
  let out = "";
  for (let k = 0; k < 28; k++) {
    let d = "";
    for (let x = 0; x <= W; x += 6) {
      const y = H * .55 + Math.sin(x / W * Math.PI * 5 + k * .32) * H * .26 * Math.cos(k * .19) + Math.sin(x / 41 + k * .7) * 9;
      d += (x ? "L" : "M") + x + " " + y.toFixed(1);
    }
    out += `<path d="${d}" fill="none" stroke="${k % 2 ? C.pink : C.orange}" stroke-opacity=".10" stroke-width="1"/>`;
  }
  const cx = 710, cy = 582, R = 150;
  for (let k = 0; k < 48; k++) out += `<ellipse cx="${cx}" cy="${cy}" rx="${R}" ry="${(R * .34).toFixed(1)}" transform="rotate(${(k / 48 * 360).toFixed(1)} ${cx} ${cy})" fill="none" stroke="${C.pink}" stroke-opacity=".07"/>`;
  return out;
}

// Driver Badge, same drawing as site/src/data/badge.ts
const STOPS: Record<Tier, [string, string, string]> = {
  grey: ["#2E2E3A", "#5A5A6E", "#6E6E82"], bronze: ["#3A2820", "#8E5A3A", "#A8724F"], silver: ["#4A4D55", "#C7CCD6", "#E6E9EE"],
  gold: ["#6A4A12", "#C8962A", "#E9C46A"], pink: ["#5C2440", "#F24B9D", "#FF7DBA"],
};
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lerp = (a: string, b: string, k: number) => { const A = hex(a), B = hex(b); return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * k).toString(16).padStart(2, "0")).join(""); };
const pt = (r: number, deg: number) => { const a = deg * Math.PI / 180; return `${(50 + r * Math.cos(a)).toFixed(2)} ${(50 + r * Math.sin(a)).toFixed(2)}`; };
const badgeNumber = (n: number) => (n < 1000 ? String(n) : `${(Math.floor(n / 100) / 10).toString().replace(/\.0$/, "")}k`);
function badge(x: number, y: number, tier: Tier, n: number, size = 64) {
  const [s0, s1, s2] = STOPS[tier]; const SEG = 30; let arcs = "";
  for (let i = 0; i < SEG; i++) {
    const d0 = 150 + i * 240 / SEG, d1 = 150 + (i + 1) * 240 / SEG + .8, k = i / (SEG - 1);
    const col = k < .6 ? lerp(s0, s1, k / .6) : lerp(s1, s2, (k - .6) / .4);
    arcs += `<path d="M${pt(41.5, d0)} A41.5 41.5 0 0 1 ${pt(41.5, d1)}" stroke="${col}"/>`;
  }
  const num = badgeNumber(n), fs = num.length >= 3 ? 30 : num.length === 2 ? 36 : 42;
  return `<svg x="${x - size / 2}" y="${y - size / 2}" width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="#14141F"/><g fill="none" stroke-width="12">${arcs}</g><rect x="40" y="80" width="20" height="5" fill="${s1}"/><text x="50" y="65" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="${fs}" fill="#FBF7EA">${num}</text></svg>`;
}

// rough text width for LR Display 800 (uppercase) / LR Text 700, used for shrinking and chip sizes
const wDisplay = (s: string, fs: number) => s.length * fs * .74;
const wText = (s: string, fs: number) => s.length * fs * .5;
const clip = (s: string, fs: number, max: number, wf = wText) => { if (wf(s, fs) <= max) return s; let t = s; while (t.length > 1 && wf(t + "…", fs) > max) t = t.slice(0, -1); return t.trimEnd() + "…"; };

function tile(x: number, y: number, w: number, label: string, value: string, opts: { sub?: string; cap?: string; empty?: boolean } = {}) {
  const vfill = opts.empty ? `fill="${C.muted}"` : `fill="${C.bg}"`;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="86" rx="10" fill="#FFFFFF" fill-opacity=".55" stroke="${C.bg}" stroke-opacity=".14"/>
<text x="${x + 16}" y="${y + 26}" font-family="LR Text" font-weight="700" font-size="12.5" letter-spacing="1.6" ${D55}>${esc(label)}</text>
<text x="${x + 16}" y="${y + (opts.cap ? 58 : 66)}" font-family="LR Display" font-weight="800" font-size="30" ${vfill}>${esc(value)}</text>
${opts.cap ? `<text x="${x + 16}" y="${y + 78}" font-family="LR Text" font-weight="700" font-size="12.5" ${D55}>${esc(clip(opts.cap, 12.5, w - 26))}</text>` : ""}
${opts.sub ? `<text x="${x + w - 14}" y="${y + 66}" text-anchor="end" font-family="LR Text" font-weight="700" font-size="13" ${D55}>${esc(opts.sub)}</text>` : ""}</g>`;
}

export function licenseSvg(d: CardData): string {
  const empty = !d.registered;
  const dash = "—";
  const tiles: [string, string, { sub?: string; cap?: string }][] = [
    ["BEST LAP · GELLHORN", d.best?.time ?? dash, { cap: d.best?.car }],
    ["AHEAD OF", d.ahead != null ? `${d.ahead}%` : dash, { sub: d.ahead != null ? "same cars" : undefined }],
    ["CAR RECORDS", String(d.carRecords), {}],
    ["VIDEO-VERIFIED LAPS", String(d.verifiedLaps), {}],
    ["CARS DRIVEN", String(d.carsDriven), {}],
    ["BEST SEASON", d.bestSeason ? `P${d.bestSeason.rank}` : dash, { sub: d.bestSeason ? `Season ${d.bestSeason.season}` : undefined }],
    ["TROPHIES", `${d.trophies} / ${d.trophiesTotal}`, {}],
    ["MY GARAGE", String(d.garage), { sub: "cars" }],
  ];
  const tx = 356, ty = 318, tw = 186, gap = 14;
  const tilesSvg = tiles.map(([l, v, o], i) => tile(tx + (i % 4) * (tw + gap), ty + Math.floor(i / 4) * (86 + gap), tw, l, v,
    { ...o, empty: empty && (v === dash || v === "0" || v.startsWith("0 /")) })).join("");
  const emptyNote = empty ? `<rect x="${tx}" y="${ty}" width="${4 * tw + 3 * gap}" height="${2 * 86 + gap}" rx="10" fill="${C.text}" fill-opacity=".78"/>
<text x="${tx + (4 * tw + 3 * gap) / 2}" y="${ty + 82}" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="30" fill="${C.bg}">FILLS UP AS YOU DRIVE</text>
<text x="${tx + (4 * tw + 3 * gap) / 2}" y="${ty + 118}" text-anchor="middle" font-family="LR Text" font-weight="600" font-size="18" ${D80}>Submit laps, earn trophies, build your garage on leonidaracing.com</text>` : "";

  // chips on the DRIVER label line
  let cx = 420, chips = "";
  if (d.icon) { chips += `<rect x="${cx}" y="170" width="56" height="22" rx="6" fill="${C.pink}"/><text x="${cx + 28}" y="186" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="13" fill="${C.onpink}" letter-spacing="1">ICON</text>`; cx += 66; }
  if (d.crew?.tag) {
    const col = /^#[0-9a-f]{6}$/i.test(d.crew.color) ? d.crew.color : C.pink, w = Math.round(wDisplay(d.crew.tag, 13) * .9 + 24);
    chips += `<rect x="${cx}" y="170" width="${w}" height="22" rx="6" fill="none" stroke="${col}" stroke-width="2"/><text x="${cx + w / 2}" y="186" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="13" fill="${C.bg}" letter-spacing="1">${esc(d.crew.tag)}</text>`;
  }
  // name: badge (or none) then the name, shrunk to fit
  const hasBadge = !!d.badge;
  const nameX = hasBadge ? 440 : 356, nameMax = W - 52 - nameX;
  const nameUp = d.name.toUpperCase();
  let fs = 46; while (fs > 26 && wDisplay(nameUp, fs) > nameMax) fs -= 2;
  const nameTxt = clip(nameUp, fs, nameMax, wDisplay);

  const bc = barcode(d.num, 66, H - 66, 44, 2.6);
  const micro = ` LEONIDA RACING · ${d.num} ·`.repeat(40);
  const reg = d.registered ? `Registered since ${d.registeredSince}` : "Not registered yet";

  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
<defs>
 <clipPath id="cc"><rect width="${W}" height="${H}" rx="34"/></clipPath>
 <clipPath id="ph"><rect x="56" y="200" width="250" height="300" rx="14"/></clipPath>
 <linearGradient id="holo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${C.pink}" stop-opacity=".55"/><stop offset=".35" stop-color="#FBF7EA" stop-opacity=".9"/><stop offset=".6" stop-color="${C.orange}" stop-opacity=".55"/><stop offset="1" stop-color="${C.pink}" stop-opacity=".45"/></linearGradient>
 <linearGradient id="sheen" x1="0" y1="0" x2="1" y2=".35"><stop offset=".30" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".42" stop-color="#FFFFFF" stop-opacity=".26"/><stop offset=".5" stop-color="${C.pink}" stop-opacity=".08"/><stop offset=".58" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient>
 <path id="sealpath" d="M 710 582 m -66 0 a 66 66 0 1 1 132 0 a 66 66 0 1 1 -132 0"/>
</defs>
<g clip-path="url(#cc)">
 <rect width="${W}" height="${H}" fill="${C.text}"/>
 ${guilloche()}
 <image href="${d.logo}" xlink:href="${d.logo}" x="640" y="250" width="560" height="171" opacity=".06"/>
 <rect width="${W}" height="104" fill="${C.bg}"/>
 <image href="${d.logo}" xlink:href="${d.logo}" x="48" y="27" width="164" height="50"/>
 <text x="232" y="47" font-family="LR Display" font-weight="800" font-size="22" fill="${C.text}" letter-spacing="3">LEONIDA RACING</text>
 <text x="232" y="74" font-family="LR Text" font-weight="600" font-size="14" fill="${C.muted}" letter-spacing="2.4">RACE CONTROL</text>
 <text x="${W - 52}" y="66" text-anchor="end" font-family="LR Display" font-weight="800" font-size="40" fill="${C.pink}" letter-spacing="2">RACING LICENSE</text>
 <rect y="104" width="${W}" height="40" fill="${C.pink}"/>
 <text x="56" y="131" font-family="LR Display" font-weight="800" font-size="17" fill="${C.onpink}" letter-spacing="4">${empty ? "PROVISIONAL LICENSE · REGISTER ON LEONIDARACING.COM" : "LICENSED DRIVER"}</text>
 <text x="${W - 52}" y="131" text-anchor="end" font-family="LR Display" font-weight="800" font-size="17" fill="${C.onpink}" letter-spacing="3">${d.num}</text>
 <rect x="50" y="194" width="262" height="312" rx="18" fill="${C.bg}"/>
 <image href="${d.avatar}" xlink:href="${d.avatar}" x="56" y="200" width="250" height="300" preserveAspectRatio="xMidYMid slice" clip-path="url(#ph)"/>
 <text x="56" y="540" font-family="LR Text" font-weight="700" font-size="11.5" letter-spacing="1.6" ${D55}>STATS AS OF</text>
 <text x="56" y="564" font-family="LR Display" font-weight="800" font-size="18" fill="${C.bg}">${d.asOf}</text>
 <text x="356" y="186" font-family="LR Text" font-weight="700" font-size="12.5" letter-spacing="1.6" ${D55}>DRIVER</text>
 ${chips}
 ${hasBadge ? badge(392, 228, d.badge!.tier, d.badge!.n) : ""}
 <text x="${nameX}" y="${228 + fs * .33}" font-family="LR Display" font-weight="800" font-size="${fs}" fill="${C.bg}">${esc(nameTxt)}</text>
 <text x="356" y="290" font-family="LR Text" font-weight="600" font-size="16" ${D80}>LICENSE NO. <tspan font-family="LR Display" font-weight="800" fill="${C.pink}" fill-opacity="1" font-size="18">${d.num}</tspan>   ·   ${esc(reg)}</text>
 ${tilesSvg}${emptyNote}
 <g transform="rotate(-9 476 560)" opacity=".82">
  <rect x="378" y="524" width="196" height="70" rx="10" fill="none" stroke="${C.pink}" stroke-width="3"/>
  <rect x="384" y="530" width="184" height="58" rx="7" fill="none" stroke="${C.pink}" stroke-width="1.2"/>
  <text x="476" y="555" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="17" fill="${C.pink}" letter-spacing="3">ISSUED</text>
  <text x="476" y="578" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="17" fill="${C.pink}" letter-spacing="2">${d.issued}</text>
 </g>
 ${d.dotm ? `<g transform="rotate(-5 185 616)" opacity=".88">
  <rect x="60" y="592" width="250" height="52" rx="9" fill="none" stroke="${C.orange}" stroke-width="3"/>
  <rect x="65" y="597" width="240" height="42" rx="6" fill="none" stroke="${C.orange}" stroke-width="1.2"/>
  <text x="185" y="614" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="12.5" fill="${C.orange}" letter-spacing="1.8">DRIVER OF THE MONTH</text>
  <text x="185" y="632" text-anchor="middle" font-family="LR Display" font-weight="800" font-size="15" fill="${C.orange}" letter-spacing="2">${esc(d.dotm.month)}${d.dotm.times > 1 ? ` · ×${d.dotm.times}` : ""}</text>
 </g>` : ""}
 <circle cx="710" cy="582" r="78" fill="url(#holo)" opacity=".9"/>
 <circle cx="710" cy="582" r="78" fill="none" stroke="${C.bg}" stroke-opacity=".25"/>
 <circle cx="710" cy="582" r="56" fill="none" stroke="#FBF7EA" stroke-opacity=".9" stroke-width="1.5"/>
 <text font-family="LR Display" font-weight="800" font-size="11.5" letter-spacing="2" fill="${C.bg}" fill-opacity=".7"><textPath href="#sealpath" xlink:href="#sealpath" textLength="404" lengthAdjust="spacing">OFFICIAL · LEONIDA RACING · RACE CONTROL · </textPath></text>
 <circle cx="710" cy="582" r="44" fill="${C.bg}"/>
 <image href="${d.logo}" xlink:href="${d.logo}" x="676" y="571" width="70" height="21"/>
 ${qrSvg(d.qr, W - 178, H - 238, 116)}
 ${stamps(d)}
 <rect width="${W}" height="${H}" fill="url(#sheen)"/>
 <rect y="${H - 88}" width="${W}" height="88" fill="${C.bg}"/>
 ${bc.svg}
 <text x="${bc.end + 28}" y="${H - 50}" font-family="LR Display" font-weight="800" font-size="26" fill="${C.text}" letter-spacing="1">leonidaracing.com</text>
 <text x="${bc.end + 28}" y="${H - 26}" font-family="LR Text" font-weight="600" font-size="12" fill="${C.muted}" letter-spacing="1">Fictional community licence · not a real driving licence</text>
 <text x="${W - 52}" y="${H - 38}" text-anchor="end" font-family="LR Display" font-weight="800" font-size="22" fill="${C.pink}" letter-spacing="2">${d.num}</text>
 <text x="0" y="${H - 92}" font-family="LR Text" font-weight="600" font-size="6.5" fill="${C.bg}" fill-opacity=".35" letter-spacing=".5">${micro}</text>
</g>
<rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="33" fill="none" stroke="${C.bg}" stroke-opacity=".5" stroke-width="2"/>
</svg>`;
}

// THE SUNDAY LEDGER - one-image summary of Sunday 6 December 2026.
// Original program: draws the whole front page pixel by pixel and writes a PNG.
// Node standard library only, no network, deterministic output.
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";

const W = 1024, H = 1024;
type RGB = [number, number, number];
const NAVY: RGB = [13, 27, 56], INK: RGB = [24, 26, 34], PAPER: RGB = [247, 243, 233];
const RED: RGB = [183, 34, 42], GOLD: RGB = [201, 148, 42], TEAL: RGB = [18, 110, 110];
const GREY: RGB = [96, 100, 110], LIGHT: RGB = [232, 226, 210], WHITE: RGB = [255, 255, 255];
const SKY: RGB = [168, 200, 224], SAND: RGB = [222, 198, 150], GREEN: RGB = [52, 128, 74];
const ORANGE: RGB = [226, 116, 34], PURPLE: RGB = [96, 64, 140], PINK: RGB = [214, 130, 150];

const px = new Uint8Array(W * H * 3);
function set(x: number, y: number, c: RGB) {
  x |= 0; y |= 0;
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: RGB) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}
function frame(x: number, y: number, w: number, h: number, c: RGB, t = 1) {
  rect(x, y, w, t, c); rect(x, y + h - t, w, t, c);
  rect(x, y, t, h, c); rect(x + w - t, y, t, h, c);
}
function disc(cx: number, cy: number, r: number, c: RGB) {
  for (let j = cy - r; j <= cy + r; j++)
    for (let i = cx - r; i <= cx + r; i++)
      if ((i - cx) * (i - cx) + (j - cy) * (j - cy) <= r * r) set(i, j, c);
}
function ring(cx: number, cy: number, r: number, c: RGB, t = 2) {
  for (let j = cy - r - t; j <= cy + r + t; j++)
    for (let i = cx - r - t; i <= cx + r + t; i++) {
      const d = Math.sqrt((i - cx) * (i - cx) + (j - cy) * (j - cy));
      if (Math.abs(d - r) <= t / 2) set(i, j, c);
    }
}
function line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let k = 0; k <= n; k++) {
    const x = Math.round(x0 + (x1 - x0) * k / n), y = Math.round(y0 + (y1 - y0) * k / n);
    rect(x - (t >> 1), y - (t >> 1), t, t, c);
  }
}
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: RGB) {
  const minx = Math.min(x0, x1, x2), maxx = Math.max(x0, x1, x2);
  const miny = Math.min(y0, y1, y2), maxy = Math.max(y0, y1, y2);
  const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  for (let j = miny; j <= maxy; j++) for (let i = minx; i <= maxx; i++) {
    const a = ((x1 - i) * (y2 - j) - (y1 - j) * (x2 - i)) / area;
    const b = ((x2 - i) * (y0 - j) - (y2 - j) * (x0 - i)) / area;
    const d = 1 - a - b;
    if (a >= 0 && b >= 0 && d >= 0) set(i, j, c);
  }
}

// 5x7 bitmap glyphs, rows top to bottom, '#' = ink.
const GLYPH: Record<string, string[]> = {
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["###..", "#..#.", "#...#", "#...#", "#...#", "#..#.", "###.."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", "..#..", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "##..#", "#...#", "#...#", ".###."],
  "1": ["..#..", ".##..", "#.#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
  "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
  "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "#....", "####.", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".##..", "#...."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  "'": ["..#..", "..#..", ".#...", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "/": ["....#", "....#", "...#.", "..#..", ".#...", "#....", "#...."],
  "$": ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#.##", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "(": ["...##", "..#..", ".#...", ".#...", ".#...", "..#..", "...##"],
  ")": ["##...", "..#..", "...#.", "...#.", "...#.", "..#..", "##..."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
};
function textW(s: string, scale: number) { return s.length * 6 * scale - scale; }
function drawText(x: number, y: number, s: string, c: RGB, scale = 1) {
  let cx = x;
  for (const ch of s.toUpperCase()) {
    const g = GLYPH[ch] || GLYPH["?"];
    for (let r = 0; r < 7; r++) for (let col = 0; col < 5; col++)
      if (g[r][col] === "#") rect(cx + col * scale, y + r * scale, scale, scale, c);
    cx += 6 * scale;
  }
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(" "), lines: string[] = [];
  let cur = "";
  for (const w of words) {
    if ((cur + " " + w).trim().length > maxChars && cur) { lines.push(cur); cur = w; }
    else cur = (cur + " " + w).trim();
  }
  if (cur) lines.push(cur);
  return lines;
}
function para(x: number, y: number, s: string, maxChars: number, c: RGB, scale = 1, maxLines = 9, leading = 9) {
  const lines = wrap(s, maxChars).slice(0, maxLines);
  lines.forEach((ln, i) => drawText(x, y + i * leading * scale, ln, c, scale));
  return lines.length;
}

// ---- small drawn scenes, one per story kind ----
function scene(kind: string, x: number, y: number, w: number, h: number) {
  rect(x, y, w, h, SKY);
  const cx = x + w / 2, gy = y + h - 8;
  if (kind === "mine") {
    rect(x, gy, w, 8, SAND); tri(x + 4, gy, cx, y + 8, x + w - 4, gy, [150, 120, 84]);
    rect(cx - 3, gy - 14, 6, 14, INK); disc(cx, y + 12, 5, ORANGE);
  } else if (kind === "drone") {
    rect(x, gy, w, 8, [90, 110, 90]); rect(x + 8, gy - 16, w - 16, 16, GREY);
    disc(cx - 12, y + 12, 3, INK); disc(cx + 12, y + 12, 3, INK);
    line(cx - 12, y + 12, cx + 12, y + 12, INK, 2); disc(cx, gy - 20, 6, ORANGE); disc(cx, gy - 20, 3, GOLD);
  } else if (kind === "ship") {
    rect(x, gy - 6, w, 14, TEAL); tri(x + 6, gy - 6, x + w - 6, gy - 6, x + w - 14, gy + 2, RED);
    rect(cx - 12, gy - 16, 24, 10, INK); disc(cx + 14, gy - 18, 6, ORANGE); disc(cx + 14, gy - 18, 3, GOLD);
  } else if (kind === "tent") {
    rect(x, gy, w, 8, TEAL);
    tri(x + 6, gy, x + 20, gy - 18, x + 34, gy, SAND);
    tri(x + 26, gy, x + 40, gy - 18, x + 54, gy, LIGHT);
    line(x + 4, y + 10, x + 10, y + 20, TEAL, 2); line(cx, y + 8, cx + 6, y + 18, TEAL, 2);
    line(x + w - 14, y + 10, x + w - 8, y + 20, TEAL, 2);
  } else if (kind === "house") {
    rect(x, gy, w, 8, [110, 90, 60]);
    rect(x + 10, gy - 16, 18, 16, SAND); tri(x + 8, gy - 16, x + 19, gy - 26, x + 30, gy - 16, RED);
    disc(x + 42, gy - 22, 7, ORANGE); disc(x + 42, gy - 22, 4, GOLD); rect(x + 36, gy - 14, 12, 14, [80, 60, 50]);
  } else if (kind === "tunnel") {
    rect(x, y, w, h, [70, 74, 84]); disc(cx, gy + 2, 20, [30, 32, 40]);
    rect(x, gy + 2, w, 6, [30, 32, 40]); disc(cx, gy - 8, 7, ORANGE); disc(cx, gy - 8, 4, GOLD);
    rect(cx - 14, gy - 4, 28, 6, GREY);
  } else if (kind === "coin") {
    rect(x, y, w, h, NAVY); disc(cx, y + h / 2, 16, GOLD); ring(cx, y + h / 2, 16, ORANGE, 2);
    drawText(cx - 8, y + h / 2 - 7, "B", INK, 2);
    line(x + 6, y + 8, x + 20, y + 18, RED, 2); line(x + 20, y + 18, x + 34, y + 14, RED, 2);
    line(x + 34, y + 14, x + w - 6, y + 26, RED, 2);
  } else if (kind === "car") {
    rect(x, gy, w, 8, [60, 62, 70]); line(x, gy + 4, x + w, gy + 4, WHITE, 1);
    rect(cx - 20, gy - 10, 40, 8, RED); tri(cx - 8, gy - 10, cx + 2, gy - 20, cx + 14, gy - 10, RED);
    disc(cx - 12, gy - 1, 5, INK); disc(cx + 12, gy - 1, 5, INK);
    rect(x + w - 12, y + 6, 4, 22, GREY); disc(x + w - 10, y + 8, 3, GOLD);
  } else if (kind === "chart") {
    rect(x, y, w, h, WHITE);
    for (let i = 0; i < 5; i++) rect(x + 8 + i * 11, gy - 8 - i * 5, 7, 8 + i * 5, i % 2 ? TEAL : NAVY);
    line(x + 6, gy - 12, x + w - 6, y + 8, RED, 2);
  } else if (kind === "eye") {
    rect(x, y, w, h, [40, 44, 66]);
    disc(cx, y + h / 2, 15, WHITE); disc(cx, y + h / 2, 8, TEAL); disc(cx, y + h / 2, 4, INK);
    line(x + 8, y + 8, cx - 14, y + h / 2 - 6, GOLD, 1); line(x + w - 8, y + 8, cx + 14, y + h / 2 - 6, GOLD, 1);
  } else if (kind === "shield") {
    rect(x, y, w, h, [52, 60, 84]);
    tri(cx - 14, y + 8, cx + 14, y + 8, cx, gy, TEAL); rect(cx - 14, y + 8, 28, 12, TEAL);
    drawText(cx - 5, y + 14, "?", WHITE, 2);
  } else if (kind === "sun") {
    rect(x, gy, w, 8, SAND); disc(cx, y + 16, 11, ORANGE); disc(cx, y + 16, 8, GOLD);
    for (let a = 0; a < 8; a++) {
      const t = a * Math.PI / 4;
      line(cx + Math.cos(t) * 14, y + 16 + Math.sin(t) * 14, cx + Math.cos(t) * 19, y + 16 + Math.sin(t) * 19, ORANGE, 2);
    }
    tri(x + 8, gy, x + 18, gy - 14, x + 28, gy, GREEN); tri(x + 32, gy, x + 42, gy - 14, x + 52, gy, GREEN);
  } else { // scales / justice
    rect(x, y, w, h, LIGHT); line(cx, y + 8, cx, gy, INK, 2); line(x + 10, y + 12, x + w - 10, y + 12, INK, 2);
    tri(x + 4, y + 24, x + 16, y + 24, x + 10, y + 12, GOLD); tri(x + w - 16, y + 24, x + w - 4, y + 24, x + w - 10, y + 12, GOLD);
    rect(cx - 12, gy, 24, 3, INK);
  }
  frame(x, y, w, h, INK, 1);
}

type Story = { n: number; place: string; title: string; body: string; why: string; tag: string; kind: string; lon: number; lat: number };
const STORIES: Story[] = [
  { n: 1, place: "PAKISTAN", title: "REKO DIQ: 8 HOSTAGES DEAD", kind: "mine", lon: 62, lat: 29, tag: "CONFIRMED",
    body: "Militants killed 8 hostages incl. 1 Australian, 2 South Africans; all 7 attackers killed, 1,300+ evacuated. Barrick halted work Sunday.",
    why: "WHY: a flagship mine is now a war zone." },
  { n: 2, place: "RUSSIA", title: "REDKINO PLANT STRUCK", kind: "drone", lon: 36, lat: 57, tag: "REPORTED",
    body: "Ukrainian missiles and drones reportedly hit the sanctioned plant overnight into Sunday: 10+ explosions there.",
    why: "WHY: Kyiv reaches deep into Russia." },
  { n: 3, place: "HORMUZ", title: "IRAN: 5 TANKERS ABLAZE", kind: "ship", lon: 56, lat: 26, tag: "CLAIMED",
    body: "Tehran says five tankers exploded on unauthorized routes Saturday; AP could not verify. Another was hit off Dibba.",
    why: "WHY: the oil strait nears closure." },
  { n: 4, place: "GAZA", title: "STORMS DROWN THE CAMPS", kind: "tent", lon: 34, lat: 31, tag: "CONFIRMED",
    body: "Three storm waves flooded or damaged 103,630 tents; 220,000+ people affected. Another storm is coming, aid groups warn.",
    why: "WHY: winter is now the emergency." },
  { n: 5, place: "NIGERIA", title: "PLATEAU TOLL RISES TO 62", kind: "house", lon: 9, lat: 9, tag: "REPORTED",
    body: "Village attacks Thu-Fri: 58 residents and 4 security dead, 1,000+ houses burned. Plateau suspended political activity.",
    why: "WHY: violence shapes the election." },
  { n: 6, place: "CHINA", title: "TUNNEL FIRE KILLS 26", kind: "tunnel", lon: 120, lat: 27, tag: "CONFIRMED",
    body: "A truck tyre fire in Fujian's Jikeng Tunnel late Friday trapped a bus: 26 dead, 10 hurt, 5 detained, probe ordered.",
    why: "WHY: deadliest tunnel fire in years." },
  { n: 7, place: "MARKETS", title: "BITCOIN REBOUNDS $46,609", kind: "coin", lon: -74, lat: 40, tag: "CONFIRMED",
    body: "Bitcoin bounced to $46,609 by 12:37 UTC Sunday after Saturday's $40,833 low, still down about 26% in a week on quantum fears.",
    why: "WHY: crypto's floor is being tested." },
  { n: 8, place: "ABU DHABI", title: "F1 FINALE ON SUNDAY", kind: "car", lon: 54, lat: 24, tag: "SCHEDULED",
    body: "Season finale 13:00 UTC, 58 laps at Yas Marina. Hadjar took shock maiden pole; Antonelli joins F1's youngest front row.",
    why: "WHY: a rookie pole at the last race." },
  { n: 9, place: "NEW YORK", title: "WALL ST GOES 23/5", kind: "chart", lon: -74, lat: 41, tag: "SCHEDULED",
    body: "Nasdaq, NYSE Arca and three more exchanges open 9pm-4am ET Sunday: stocks trade 23 hours a day, five days a week.",
    why: "WHY: the closing bell is fading." },
  { n: 10, place: "DOHA", title: "MI6 WARNS ON AI RISKS", kind: "eye", lon: 51, lat: 25, tag: "CONFIRMED",
    body: "Spy chief Metreweli told Doha Forum Saturday AI brings catastrophic risks: chem, bio and autonomous weapons.",
    why: "WHY: spies now fear algorithms most." },
  { n: 11, place: "GAMBIA", title: "BARROW NEARS THIRD TERM", kind: "scales", lon: -17, lat: 13, tag: "REPORTED",
    body: "With 64% reported by 10:00 GMT Sunday, President Barrow led on 49.9% to Darboe's 27.9%. Official declaration still awaited.",
    why: "WHY: marble voting may keep him in power." },
  { n: 12, place: "AUSTRALIA", title: "SURFER KILLED BY SHARK", kind: "sun", lon: 150, lat: -36, tag: "CONFIRMED",
    body: "A 22-year-old surfer was killed Sunday morning at Handkerchief Beach, NSW, the area's first fatal attack on record. Beaches closed.",
    why: "WHY: fifth fatal shark attack this year." },
  { n: 13, place: "GAZA CITY", title: "HAMAS MILITARY CHIEF KILLED", kind: "drone", lon: 34, lat: 31, tag: "CONFIRMED",
    body: "Israel and Hamas said Nafiz Sobaih, head of Hamas's armed wing for six months, died in a pre-dawn Sunday airstrike; six killed in all.",
    why: "WHY: fifth Hamas commander lost since 2023." },
];

const BRIEFS: string[] = [
  "TIANWEN-2: China sampled asteroid Kamo'oalewa Sat, a first",
  "WBBL: Sydney Sixers win final by 1 wicket, 1 ball left",
  "MARSEILLE blast kills Brit student, 21; four injured",
  "NVIDIA delays 10-Q, cites material control weaknesses",
  "US admiral calls China orbital weapon test brazen",
  "F-16 HORMUZ crash: friendly fire now investigated",
  "IRGC claims it seized US rescue drone boat; unverified",
  "HOUTHI missile hits Farasan port pier, limited damage",
  "TANKER hit east of Dibba, engine-room fire, crew hurt",
  "GUTERRES in Doha: no stability without Palestine state",
  "MACHADO convoy pelted with stones Sat; no one hurt",
  "GREECE tax portal hacked Sat, offline 3 hours",
  "AUSTRALIA heatwave: high fire danger incl. Sydney",
  "TEXAS: man shot by ICE critical but stable Sat",
  "PREMIER LEAGUE Sun: Newcastle-Sunderland, Spurs-Arsenal",
  "NFL Sunday: 12 games, Texans at Steelers at night",
  "SAT SCORES: Man Utd 3-1 Coventry, Brentford 1-1 City",
  "HIV SHOT: generic lenacapavir $40/yr reaches Zambia",
  "GAZA: 150,000 aid tents stuck outside, awaiting entry",
  "F2: Ireland's Dunne champion as Tsolov crashes lap 1",
];

// ---- page ----
rect(0, 0, W, H, PAPER);
// masthead
rect(0, 0, W, 92, NAVY);
rect(0, 92, W, 4, GOLD);
drawText(28, 14, "THE SUNDAY LEDGER", WHITE, 4);
drawText(30, 52, "THE WORLD IN ONE DAY", GOLD, 2);
drawText(620, 18, "SUNDAY", WHITE, 3);
drawText(620, 44, "6 DECEMBER 2026", WHITE, 2);
drawText(848, 18, "34 STORIES", GOLD, 2);
drawText(848, 40, "ONE IMAGE", WHITE, 2);
drawText(848, 58, "EVENING EDITION", SKY, 1);
// UTC timeline
rect(0, 96, W, 30, LIGHT);
drawText(16, 104, "UTC", RED, 2);
const ticks: [string, string][] = [
  ["00:41", "REDKINO HIT"], ["DAWN", "HAMAS CHIEF"], ["10:00", "GAMBIA COUNT"],
  ["AM", "DUNNE F2 CHAMP"], ["13:00", "F1 FINALE"], ["14:00", "DERBIES"],
  ["16:30", "SPURS-ARSENAL"], ["02:00 MON", "WALL ST 23/5"],
];
ticks.forEach(([t, s], i) => {
  const x = 86 + i * 117;
  drawText(x, 100, t, NAVY, 1);
  drawText(x, 112, s, INK, 1);
  if (i) rect(x - 8, 102, 1, 18, GREY);
});
// numbers strip
rect(0, 126, W, 40, WHITE);
frame(0, 126, W, 40, GREY, 1);
const nums: [string, string][] = [
  ["13", "KILLED IN 2009"], ["8", "REKO DIQ DEAD"], ["62", "PLATEAU DEAD"],
  ["103,630", "GAZA TENTS HIT"], ["$46,609", "BITCOIN 12:37 UTC"], ["49.9%", "BARROW, 64% IN"],
];
nums.forEach(([n, s], i) => {
  const x = 24 + i * 168;
  drawText(x, 132, n, RED, 2);
  drawText(x, 150, s, GREY, 1);
  if (i) rect(x - 14, 132, 1, 28, LIGHT);
});
// headline
rect(16, 174, W - 32, 78, NAVY);
rect(16, 174, 8, 78, RED);
drawText(40, 182, "FORT HOOD GUNMAN EXECUTED BY FIRING SQUAD", WHITE, 2);
para(40, 204, "Nidal Hasan, who killed 13 soldiers in 2009, was executed Saturday evening US time (Sunday in Asia) - the first US military execution since 1961 and first firing squad since 1945. About 55 victims' relatives and survivors watched; he gave no final words.", 118, SKY, 1, 3, 10);
drawText(880, 182, "CONFIRMED", GOLD, 1);
drawText(880, 194, "AP / ARMY", SKY, 1);

// main cards: 13 in a 3-column grid, last row 1 wide card + map teaser handled below
const cardY = 260, cardH = 76, colW = 330, gap = 8;
STORIES.forEach((s, i) => {
  const col = i % 3, row = (i / 3) | 0;
  const x = 16 + col * (colW + gap), y = cardY + row * (cardH + 6);
  const w = row === 4 ? W - 32 : colW;
  rect(x, y, w, cardH, WHITE);
  frame(x, y, w, cardH, GREY, 1);
  rect(x, y, w, 3, [RED, TEAL, GOLD, PURPLE][i % 4]);
  scene(s.kind, x + 6, y + 8, 60, 60);
  disc(x + 14, y + 14, 9, RED);
  drawText(x + 14 - textW(String(s.n), 1) / 2, y + 11, String(s.n), WHITE, 1);
  const tx = x + 74, tw = w - 82;
  drawText(tx, y + 7, s.place, TEAL, 1);
  const tagW = textW(s.tag, 1) + 8;
  rect(x + w - tagW - 6, y + 5, tagW, 12, s.tag === "CONFIRMED" ? GREEN : s.tag === "SCHEDULED" ? PURPLE : ORANGE);
  drawText(x + w - tagW - 2, y + 8, s.tag, WHITE, 1);
  drawText(tx, y + 18, s.title, INK, row === 4 ? 2 : 1);
  const chars = Math.floor(tw / 6);
  para(tx, y + (row === 4 ? 36 : 30), s.body, chars, INK, 1, row === 4 ? 2 : 3, 9);
  drawText(tx, y + cardH - 12, s.why.slice(0, chars), RED, 1);
});

// world map strip with pins
const mapY = cardY + 5 * (cardH + 6) + 2; // 672
rect(16, mapY, W - 32, 64, [210, 226, 238]);
frame(16, mapY, W - 32, 64, GREY, 1);
drawText(24, mapY + 5, "WHERE IT HAPPENED", NAVY, 1);
// dotted continents, rough lon/lat boxes
const land: [number, number, number, number][] = [
  [-168, 66, -52, 15], [-80, 10, -35, -55], [-18, 70, 40, 36], [-18, 35, 52, -35],
  [40, 75, 180, 20], [68, 36, 97, 8], [97, 28, 142, 5], [112, -10, 154, -39],
];
for (const [lo1, la1, lo2, la2] of land)
  for (let lo = lo1; lo <= lo2; lo += 3) for (let la = la2; la <= la1; la += 3) {
    const ex = (lo - (lo1 + lo2) / 2) / ((lo2 - lo1) / 2);
    const ey = (la - (la1 + la2) / 2) / ((la1 - la2) / 2);
    if (ex * ex + ey * ey > 1) continue;
    const x = 16 + (lo + 180) / 360 * (W - 32);
    const y = mapY + 16 + (78 - la) / 140 * 44;
    if (y > mapY + 14 && y < mapY + 62) disc(x, y, 1, [110, 145, 110]);
  }
STORIES.forEach((s) => {
  const x = 16 + (s.lon + 180) / 360 * (W - 32);
  const y = mapY + 16 + (78 - s.lat) / 140 * 44;
  disc(x, y, 7, RED);
  drawText(x - textW(String(s.n), 1) / 2, y - 3, String(s.n), WHITE, 1);
});

// briefs
const briefY = mapY + 70;
drawText(16, briefY, "ALSO ON SUNDAY", NAVY, 2);
rect(16, briefY + 18, W - 32, 2, GOLD);
BRIEFS.forEach((b, i) => {
  const col = i < 10 ? 0 : 1, row = i % 10;
  const x = 16 + col * 500, y = briefY + 26 + row * 15;
  disc(x + 6, y + 4, 5, TEAL);
  drawText(x + 16, y, b.slice(0, 78), INK, 1);
});

// footer
const footY = briefY + 26 + 10 * 15 + 6;
rect(0, footY, W, H - footY, NAVY);
drawText(16, footY + 8, "DATE CHECK", GOLD, 1);
para(16, footY + 20, "Excluded as earlier days: Papua unrest (Sat), Sarov blast (Thu), Tunisia boat 23 dead (Fri). Sat-evening US stories were already Sunday in Asia; scheduled items are labelled.", 92, WHITE, 1, 3, 9);
drawText(600, footY + 8, "HOW SURE", GOLD, 1);
para(600, footY + 20, "CONFIRMED = official or multi-source. REPORTED = credible outlets, tolls may move. CLAIMED = one side only. SCHEDULED = still to come Sunday.", 66, WHITE, 1, 3, 9);
drawText(16, H - 14, "SOURCES: AP REUTERS BBC AL JAZEERA KYIV INDEPENDENT XINHUA SKY SPORTS COINDESK", SKY, 1);

// ---- PNG encode ----
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}
const raw = new Uint8Array(H * (1 + W * 3));
for (let y = 0; y < H; y++) raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
const ihdr = new Uint8Array(13);
const idv = new DataView(ihdr.buffer);
idv.setUint32(0, W); idv.setUint32(4, H);
ihdr[8] = 8; ihdr[9] = 2; // 8-bit truecolor
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", new Uint8Array(0)),
]);
mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.png", png);
console.log("wrote /output/entry.png", png.length, "bytes");

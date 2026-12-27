import { inv } from './shop';
import { litStage } from './lit/stage';
import { weather } from './weather';
import { KIN, kinRows, kinSize, paintKin } from './kin';
import { BOSSES, bossRows } from './bosses';
import { darker, figureBegin, figureEnd, hash3, inscribe, light, skySnap, written } from './written';
import { COLS, INK, ROWS, Screen, bayerAt, toScript } from './render';
import type { HeroKey } from './data';
import {
  DeathKind,
  deathMove,
  env,
  fine,
  paintChoir,
  paintVesperaTurn,
  paintCityReflection,
  paintEcho,
  paintBryn,
  paintCloseFace,
  paintFolk,
  FolkStyle,
  PoseBlend,
  paintIlm,
  paintLinnet,
  paintMoon,
  paintMoth,
  paintOdalys,
  paintWren,
  paintReflections,
  paintRule,
  paintSentry,
  paintSera,
  paintSpire,
  paintTitleLantern,
  paintVell,
  paintVellSky,
  paintVellWater,
  paintVespera,
  paintWarden,
  paintWickman,
  paintMapRiver,
  paintMapLamp,
  erodeFine,
  paintWordmark,
} from './fine';

export interface Sprite {
  rows: string[];
  map: Record<string, number>;
  w: number;
  h: number;
}

function sprite(rows: string[], map: Record<string, number>): Sprite {
  return { rows, map, w: Math.max(...rows.map((r) => r.length)), h: rows.length };
}

// ---------------------------------------------------------------- cast

export const SERA = sprite(
  [
    '      .##.',
    '     .####.',
    '     .#..#.',
    '     .####.',
    '    .######.',
    '   .########.',
    '   .###..###.',
    '   .###..###.',
    '   .########.',
    '   .*######..',
    '   .########.',
    '   .########.',
    '   .##....##.',
    '   .##....##.',
    '   .##....##.',
    '  ..##....##..',
    '  .###....###.',
    '   ..      ..',
  ],
  { '#': INK.dust, '.': INK.bone, ':': INK.lilac, '*': INK.gold, o: INK.ember, '=': INK.brass },
);

export const ILM = sprite(
  [
    '       .##.',
    '      .####.',
    '      .#..#.',
    '      .#..#.',
    '     .######.',
    '    .########',
    '    .###..###',
    '    .###..###',
    '    .########',
    '    .########',
    '    .########',
    '    .########',
    '    .######.',
    '    .######.',
    '   .########.',
    '    .######.',
    '    .######.',
  ],
  { '#': INK.teal, '.': INK.bone, ':': INK.frost, '*': INK.gold, o: INK.frost, '|': INK.brass },
);

export const ODALYS = sprite(
  [
    '     .####.',
    '    .######.',
    '    .#.##.#.',
    '    .######.',
    '   .########.',
    '  .###..###.',
    '  .##....##.',
    '  .##....##.',
    '  .########.',
    '  .##....##.',
    '  .##....##.',
    '   .##..##.',
    '   .##..##.',
    '   .##..##.',
    '  .###..###.',
    '   ..    ..',
  ],
  { '#': INK.plum, '.': INK.bone, ':': INK.rose, '*': INK.gold, '~': INK.ember, o: INK.ember },
);

/** Wren Ashgraft in cells: tall and narrow, a long smock, glass forearms (the ':' cells) either side. */
export const WREN = sprite(
  [
    '     .###.',
    '    .#####.',
    '    .#.#.#.',
    '    .#####.',
    '   .#######.',
    '  :.###.###.:',
    '  :.##...##.:',
    '  :.##...##.:',
    '   .#######.',
    '   .##...##.',
    '   .##...##.',
    '   .#######.',
    '   .#######.',
    '   .#######.',
    '    .##.##.',
    '    ..  ..',
  ],
  { '#': INK.plum, '.': INK.bone, ':': INK.frost, '*': INK.gold, o: INK.teal, '|': INK.brass },
);

export const BRYN = sprite(
  [
    '      .###.',
    '     .#####.',
    '    .#######.',
    '     .#...#.',
    '     .#...#.',
    '    .#######.',
    '   .#########.',
    '   .####.####.',
    '   .#########.',
    '   .####.####.',
    '   .#########.',
    '   .:#:#:#:#:.',
    '    .###.###.',
    '    .###.###.',
    '   .####.####.',
    '    ...   ...',
  ],
  { '#': INK.brass, '.': INK.bone, ':': INK.bone, '*': INK.gold, o: INK.frost },
);

export const LINNET = sprite(
  [
    '      .##.',
    '     .###.',
    '    .####.',
    '    .#..#.',
    '    .#..#.',
    '     .##.',
    '    .####.',
    '   .######.',
    '   .###.##.',
    '   .######.',
    '   .######.',
    '   .###.##.',
    '  .########.',
    '  .########.',
    '  .########.',
    '  .########.',
    '   .##..##.',
    '   ..   ..',
  ],
  { '#': INK.slate, '.': INK.bone, ':': INK.frost, '*': INK.gold, o: INK.gold },
);

export const SENTRY = sprite(
  [
    '    .----.',
    '   /      \\',
    '  |        |',
    '  | oooooo |',
    '   \\______/',
    '     |  |',
    '     |__|',
    '   .######.',
    '  /########\\',
    ' |##########|',
    ' |##########|',
    '  \\########/',
    "   `######'",
    '    ......',
  ],
  {
    _: INK.brass,
    '/': INK.brass,
    '\\': INK.brass,
    '|': INK.brass,
    '-': INK.brass,
    'o': INK.ember,
    '.': INK.dust,
    '#': INK.slate,
    '`': INK.dust,
    "'": INK.dust,
  },
);

/** Tollen in cells: a Sentry with a warm eye and a ringer's scarf. */
export const TOLLEN = sprite(
  [
    '    .----.',
    '   /      \\',
    '  |        |',
    '  | oooooo |',
    '   \\______/',
    '     |  |',
    '     |__|',
    '   .######.',
    '  /########\\',
    ' |##########|',
    ' |##########|',
    '  \\########/',
    "   `######'",
    '    ......',
  ],
  {
    _: INK.brass,
    '/': INK.brass,
    '\\': INK.brass,
    '|': INK.brass,
    '-': INK.brass,
    'o': INK.gold,
    '.': INK.dust,
    '#': INK.slate,
    '`': INK.dust,
    "'": INK.dust,
  },
);

export const WARDEN = sprite(
  [
    '      .##.',
    '     .####.',
    '     .#oo#.',
    '    .######.',
    '   .########.',
    '   .##.##.##.',
    '   .########.',
    '   .#.####.#.',
    '   .########.',
    '   .:######:.',
    '   .####.###.',
    '   .:######:.',
    '   .########.',
    '   .##.##.##.',
    '   .########.',
    '   .#.####.#.',
    '    .######.',
    '    .######.',
    '    .##..##.',
    '    .##..##.',
    '   ..####..',
    '   ....*...',
    '     .*.',
  ],
  { '#': INK.dust, '.': INK.bone, ':': INK.slate, o: INK.ember, '*': INK.gold },
);

export const VESPERA = sprite(
  [
    '        .##.',
    '       .####.',
    '       .#..#.',
    '      .######.',
    '     .########.',
    '    .##########.',
    '    .####..####.',
    '    .###....###.',
    '    .###....###.',
    '    .####..####.',
    '    .##########.',
    '    .##########.',
    '    .##########.',
    '    .##########.',
    '    .##########.',
    '    .##########.',
    '     .########.',
    '     .########.',
    '     .########.',
    '     .########.',
    '      .######.',
    '      .######.',
    '      .##..#.',
    '      .##..#.',
    '     ..####..',
    '     ........',
  ],
  { '#': INK.plum, '.': INK.bone, ':': INK.lilac, '*': INK.gold, o: INK.ember, '|': INK.gold },
);

export const CHOIR = sprite(
  [
    '         ...',
    '        .###.',
    '       .#####.',
    '      .##...##.',
    '     .########.',
    '    .##########.',
    '   .############.',
    '   .####....####.',
    '  .#####....#####.',
    '  .#####....#####.',
    '  .##############.',
    '  .##############.',
    '  .##############.',
    '  .##############.',
    ' .################.',
    ' .################.',
    ' .################.',
    ' .################.',
    '  .##############.',
    '  .##############.',
    '   .############.',
    '   .############.',
    '    .##########.',
    '     .########.',
    '      .######.',
    '       ......',
  ],
  { '#': INK.plum, '.': INK.lilac, ':': INK.dust, '*': INK.gold, o: INK.ember },
);

export const WICK = sprite(
  [
    '    *',
    '   (o)',
    '   .#.',
    '  .###.',
    '  #:#:#',
    '  .###.',
    ' .#####.',
    '.#######.|',
    '.##.#.##.|',
    '.##.#.##.|',
    '.#######.|',
    '.##:#:##.|',
    ' .#####. |',
    ' .#####. |',
    ' .##.##. |',
    ' .##.##. |',
    ' .##.##.',
    ' ..   ..',
  ],
  { '#': INK.dust, '.': INK.bone, ':': INK.bone, '*': INK.gold, o: INK.ember, '(': INK.brass, ')': INK.brass, '|': INK.brass },
);

export const ECHO = sprite(
  [
    '    .##.',
    '   .####.',
    '   .#..#.',
    '  .######.',
    '  .######.',
    '  .######.',
    '  .######.',
    '  .######.',
    '   .####.',
    '   .####.',
    '   .##..',
    '   ....',
  ],
  { '#': INK.plum, '.': INK.lilac, ':': INK.dust },
);

// ---------------------------------------------------------------- field

const HORIZON = 33;

function hash(x: number, y: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const STARS: Array<[number, number, number]> = [];
for (let i = 0; i < 70; i++) {
  STARS.push([Math.floor(hash(i, 3) * 158) + 1, Math.floor(hash(i, 9) * 24) + 4, hash(i, 17)]);
}

/** The drowned spires: x, width and height in cells, and ink. */
const SPIRES: Array<[number, number, number, number]> = [
  [1, 11, 21, INK.panel],
  [13, 5, 12, INK.ink],
  [88, 8, 6, INK.ink],
  [154, 6, 15, INK.panel],
];

function tower(s: Screen, x: number, w: number, h: number, ink: number, t: number): void {
  const top = HORIZON - h;
  const mid = x + Math.floor(w / 2);
  s.fill(x, top, w, h, ink);
  s.fill(mid - 1, top - 2, 2, 2, ink);
  s.set(mid, top - 3, '|', INK.dust);
  s.set(mid, top - 4, '*', INK.brass);
  // A handful of lit windows, so a silhouette still reads as a building.
  for (let r = top + 3; r < HORIZON - 2; r += 3) {
    for (let c = x + 2; c < x + w - 2; c += 3) {
      if (hash(c, r) > 0.74) s.set(c, r, '.', INK.brass);
    }
  }
  const lit = x + 2 + Math.floor(hash(x, h) * Math.max(1, w - 4));
  const litY = top + 5 + Math.floor(hash(h, x) * Math.max(1, h - 9));
  s.set(lit, litY, '*', INK.gold);
  for (let r = top + 4; r < HORIZON; r += 4) s.set(x, r, '|', INK.slate);
  void t;
}

const NIGHT_HYMN = 'who will read us when the reader is gone   the water does not keep a name   say it once more   ';
const SPINES = ['THE CHOIR OF VELL', 'REGISTER OF NAMES', 'LAMPWRIGHTS', 'THE FERRY BOOK'];
const DROWNED = 'tolly  marren  hask  oriel  ferrow  rook  aubel  sedge  quill  vane  lisle  cord  ';

/**
 * The battle stage, written: the night sky set with a hymn, the moon ringed with one word, the drowned
 * spires as the spines of books, and the water as lines of the names it has taken, running slowly out.
 */
function drawBackdropWritten(s: Screen, t: number, warm: boolean): void {
  s.fill(0, 0, COLS, HORIZON, INK.ink);
  const drift = Math.floor(t * 0.6);
  // The hymn is written high, above the stage, so the fight below stays clear.
  for (let r = 4; r < 19; r += 2) {
    const ink = r > 12 ? INK.slate : INK.panel;
    const density = 0.1 + (r - 4) * 0.008;
    for (let c = 0; c < COLS; c++) {
      // Whole words, not letters: the sky is a page with lines of it worn away.
      const chunk = Math.floor((c + drift + r * 13) / 9);
      if (hash3(chunk, r, 23) > density) continue;
      const ch = NIGHT_HYMN[(c + drift + r * 13) % NIGHT_HYMN.length];
      if (ch !== ' ') s.set(c, r, toScript(ch), ink);
    }
  }
  for (const [x, y, seed] of STARS) {
    if (y > 22) continue;
    const tw = Math.sin(t * 0.9 + seed * 12);
    if (tw > -0.2) s.set(x, y, tw > 0.7 ? '+' : '.', tw > 0.7 ? INK.paper : INK.dust);
  }
  // The moon, as it always was; its word is written in its reflection on the water.
  const mx = 121;
  const my = 10;
  const word = 'REMEMBER';
  if (s.fineOn) {
    paintMoon(fine, mx, my);
    fine.resolve(s, -1);
  } else for (let r = -5; r <= 5; r++) {
    for (let c = -5; c <= 5; c++) {
      const d = Math.sqrt(r * r + c * c);
      if (d > 5.3) continue;
      if (d > 4.1) s.set(mx + c, my + r, 'o', INK.bone);
      else if (hash(c + 40, r + 40) > 0.5) s.set(mx + c, my + r, '.', INK.dust);
    }
  }
  light.add(mx, my + 8, 34, 0.35);
  skySnap.take(s);

  // The drowned spires, as the spines of books: their titles run down them.
  SPIRES.forEach(([x, w, h, ink], n) => {
    const top = HORIZON - h;
    s.fill(x, top, w, h, ink === INK.ink ? INK.panel : INK.slate);
    const title = SPINES[n % SPINES.length];
    const mid = x + Math.floor(w / 2);
    for (let r = top + 1; r < HORIZON; r++) {
      const ch = title[(r - top - 1) % (title.length + 3)];
      if (ch && ch !== ' ') s.set(mid, r, toScript(ch), INK.bone);
      if (w > 5) {
        s.set(x, r, '|', INK.dust);
        s.set(x + w - 1, r, '|', INK.dust);
      }
    }
    // Bands across the spine, like the ribs of an old binding.
    for (let r = top + 2; r < HORIZON; r += 6) for (let c = x + 1; c < x + w - 1; c++) if (c !== mid) s.set(c, r, '=', INK.dust);
    s.set(mid, top - 1, '^', INK.dust);
    s.set(mid, top - 2, '*', INK.gold);
  });

  // The water: lines of drowned names, drifting out. The moon is a column of its word on the water.
  for (let r = HORIZON; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) s.bg[r * COLS + c] = INK.ink;
    const k = r - HORIZON;
    if (k % 2 === 0) {
      const speed = 1.2 + k * 0.25;
      const off = Math.floor(t * speed) + k * 17;
      for (let c = 0; c < COLS; c++) {
        const chunk = Math.floor((c + off) / 7);
        if (hash3(chunk, r, 29) > 0.55) continue;
        const ch = DROWNED[(c + off) % DROWNED.length];
        if (ch !== ' ') s.set(c, r, toScript(ch), hash3(chunk, r, 31) > 0.7 ? INK.teal : INK.slate);
      }
    } else {
      for (let c = 0; c < COLS; c++) if (hash3(c + Math.floor(t * 2), r, 33) > 0.9) s.set(c, r, '~', INK.panel);
    }
    const wob = Math.round(Math.sin(t * 0.7 + r) * 1.2);
    if (k % 2 === 1 || hash3(r, 1, 3) > 0.5) s.set(mx + wob, r, toScript(word[(r + Math.floor(t)) % word.length]), INK.lilac);
  }

  // Mist between the spires and the party: loose words.
  const MIST = ['who', 'was', 'her name', 'once', 'kept', 'gone'];
  for (let i = 0; i < 14; i++) {
    const w = MIST[i % MIST.length];
    const x = Math.floor((hash(i, 5) * 200 + t * (2 + hash(i, 7) * 3)) % (COLS + 30)) - 15;
    const y = 27 + Math.floor(hash(i, 11) * 6);
    inscribe(s, x, y, w.length, w, hash(i, 19) > 0.7 ? INK.lilac : INK.dust);
  }
  if (warm) light.add(118, 34, 22, 0.6);
}

let vellSky: { g: Uint16Array; fg: Uint8Array; bg: Uint8Array } | null = null;

export function drawBackdrop(s: Screen, t: number, warm = false, title = false): void {
  if (written.on && !title) {
    drawBackdropWritten(s, t, warm);
    return;
  }
  const vell = title && s.fineOn;
  // Sky: a slow dither through three inks, darkest at the top and the waterline.
  const bands: Array<[number, number, number, number]> = [
    [0, 15, INK.ink, INK.panel],
    [15, 26, INK.panel, INK.slate],
    [26, HORIZON, INK.slate, INK.ink],
  ];
  if (!vell) for (const [from, to, a, b] of bands) {
    for (let r = from; r < to; r++) {
      const p = (r - from) / Math.max(1, to - from);
      const ratio = p * 0.5;
      for (let c = 0; c < COLS; c++) {
        s.bg[r * COLS + c] = bayerAt(c, r) < ratio ? b : a;
      }
    }
  }
  if (vell) {
    // The title in fine print: a smooth sky instead of the cell dither, and no grey strip at the waterline.
    // It never changes, so it is painted once and laid down whole after that.
    if (!vellSky) {
      paintVellSky(fine, HORIZON);
      fine.resolve(s, -1);
      vellSky = { g: s.g.slice(0, HORIZON * COLS), fg: s.fg.slice(0, HORIZON * COLS), bg: s.bg.slice(0, HORIZON * COLS) };
    } else {
      s.g.set(vellSky.g);
      s.fg.set(vellSky.fg);
      s.bg.set(vellSky.bg);
    }
  } else {
    for (let c = 0; c < COLS; c++) {
      if (hash(c, 77) > 0.35) s.bg[(HORIZON - 1) * COLS + c] = INK.dust;
    }
  }

  for (const [x, y, seed] of STARS) {
    if (y > 23) continue;
    const tw = Math.sin(t * 0.9 + seed * 12);
    if (tw > -0.2) s.set(x, y, tw > 0.7 ? '+' : '.', tw > 0.7 ? INK.bone : INK.dust);
  }

  // The moon, printed as a stippled plate of bone.
  const mx = 121;
  const my = 10;
  const mr = 5;
  if (s.fineOn) {
    paintMoon(fine, mx, my);
    fine.resolve(s, -1);
  } else for (let r = -mr; r <= mr; r++) {
    for (let c = -mr; c <= mr; c++) {
      const d = Math.sqrt(r * r + c * c);
      if (d > mr + 0.3) continue;
      if (d > mr - 0.9) {
        s.set(mx + c, my + r, 'o', INK.bone);
      } else if (hash(c + 40, r + 40) > 0.5) {
        s.set(mx + c, my + r, '.', INK.dust);
      }
    }
  }

  // On the title, the drowned city of Vell stands behind the spires.
  if (vell) {
    paintVell(fine, HORIZON, t);
    fine.resolve(s, -1);
  }

  // Drowned spires, kept to the edges so the stage stays legible.
  if (s.fineOn) {
    for (const [x, w, h, ink] of SPIRES) paintSpire(fine, x, w, h, ink, HORIZON, t);
    fine.resolve(s, -1);
  } else {
    for (const [x, w, h, ink] of SPIRES) tower(s, x, w, h, ink, t);
  }

  // The court's water: dark stock, a little slate settling at the bottom.
  for (let r = HORIZON; r < ROWS; r++) {
    const p = (r - HORIZON) / (ROWS - HORIZON);
    const ratio = 0.03 + p * 0.18;
    for (let c = 0; c < COLS; c++) {
      s.bg[r * COLS + c] = vell ? INK.ink : bayerAt(c, r) < ratio ? INK.slate : INK.ink;
    }
    if ((r - HORIZON) % 3 === 1) {
      for (let c = 0; c < COLS; c++) {
        if (hash(c, r * 3) > 0.87) s.set(c, r, '~', hash(c, r) > 0.72 ? INK.teal : INK.dust);
        else if (hash(c, r * 5) > 0.94) s.set(c, r, '-', INK.dust);
      }
    }
  }
  if (vell) {
    paintVellWater(fine, HORIZON, t);
    fine.resolve(s, -1);
  }
  for (let r = HORIZON + 1; r < ROWS && !vell; r += 2) {
    const drift = Math.round(Math.sin(t * 0.5 + r) * 1.5);
    if (hash(r, 2) > 0.4) s.set(mx + drift, r, ':', INK.lilac);
  }

  // Mist between the spires and the party.
  for (let i = 0; i < 46; i++) {
    const x = Math.floor((hash(i, 5) * 200 + t * (3 + hash(i, 7) * 5)) % (COLS + 30)) - 15;
    const y = 27 + Math.floor(hash(i, 11) * 7);
    s.set(x, y, hash(i, 13) > 0.5 ? ':' : ',', hash(i, 19) > 0.8 ? INK.lilac : INK.dust);
  }


  if (warm) {
    // A lantern wash on the near water during the prologue.
    for (let i = 0; i < 30; i++) {
      const x = 100 + Math.floor(hash(i, 21) * 40);
      const y = 32 + Math.floor(hash(i, 23) * 5);
      s.set(x, y, '.', INK.ember);
    }
  }
}

/** The stone quay the party holds. Drawn under them in battle only. */
export function drawQuay(s: Screen, t: number): void {
  const x0 = 98;
  const w = COLS - x0;
  if (written.on) {
    // The quay, its stones each cut with the name of whoever laid it.
    s.fill(x0, 35, w, 3, INK.panel);
    s.hline(x0, 35, w, '_', INK.dust);
    const names = 'pell  rook  aubel  tolly  hask  harrow  crane  fenn  ';
    inscribe(s, x0, 36, w, names, INK.slate, 3);
    for (let c = x0 + 3; c < COLS; c += 9) s.set(c, 37, '|', INK.slate);
    const lx = x0 + 3;
    s.set(lx, 31, '*', INK.gold);
    s.set(lx, 32, '|', INK.brass);
    s.set(lx, 33, 'o', INK.ember);
    s.set(lx, 34, '|', INK.brass);
    light.add(lx, 33, 16, 0.75, 0.08 * Math.sin(t * 9));
    void darker;
    return;
  }
  s.fill(x0, 35, w, 3, INK.ink);
  s.hline(x0, 35, w, '-', INK.dust);
  for (let c = x0 + 3; c < COLS; c += 6) {
    s.set(c, 36, '|', INK.slate);
    s.set(c + 1, 36, '|', INK.slate);
    if (hash(c, 3) > 0.5) s.set(c + 2, 37, '.', INK.slate);
  }
  const lx = x0 + 3;
  s.set(lx, 31, '*', INK.gold);
  s.set(lx, 32, '|', INK.brass);
  s.set(lx, 33, 'o', INK.ember);
  s.set(lx, 34, '|', INK.brass);
  if (Math.sin(t * 3) > -0.4) s.set(lx - 1, 30, '.', INK.ember);
}

// ---------------------------------------------------------------- heroes

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen' | 'walk';

const FIGURE_NAME: Record<string, string> = {
  sera: 'SERA',
  bryn: 'BRYN',
  linnet: 'LINNET',
  odalys: 'ODALYS',
  ilm: 'ILM',
  wren: 'WREN',
  tollen: 'TOLLEN',
  sentry: 'TOLL',
  warden: 'CHOIR',
  pruner: 'PRUNER',
  vespera1: 'VESPERA',
  vespera2: 'VESPERA',
  echo: 'ECHO',
  wickman: 'WICK',
};

/** A blow landing: the body rocks back from it, the head and shoulders most, the feet planted. dir +1 is right. */
function recoil(dir: number): void {
  fine.warp((x, y, _ink, b) => {
    const up = 1 - (y - b.y0) / Math.max(1, b.y1 - b.y0);
    return [x + Math.round(dir * 3 * up * up), y];
  });
}

const HERO_SEED: Record<HeroKey, number> = { sera: 1, ilm: 2, bryn: 3, linnet: 4, odalys: 5, wren: 6, tollen: 7 };

export function drawHero(
  s: Screen,
  key: HeroKey,
  x: number,
  y: number,
  t: number,
  pose: Pose = 'idle',
  unmade = 0,
  opts: { flip?: boolean; lantern?: boolean; blend?: PoseBlend; dying?: number; hurt?: boolean; palms?: number } = {},
): void {
  if (litStage.on) {
    const a = heroArt(key);
    if (litStage.note(s, { kind: 'hero', key, x, y, w: a.w, h: a.h, pose, flip: !!opts.flip, lantern: opts.lantern !== false, unmade, dying: opts.dying ?? 0, hurt: !!opts.hurt, palms: opts.palms ?? 0, paint: (p, px, py) => drawHero(p, key, px, py, t, pose, unmade, { ...opts, flip: false }) })) return;
  }
  if (written.on && !s.fineOn && !opts.dying) {
    const a = heroArt(key);
    figureBegin(s, x - 4, y - 4, a.w + 8, a.h + 8);
    drawHeroBase(s, key, x, y, t, pose, unmade, opts);
    // An unmade hero loses the letters too: the name thins with them.
    figureEnd(s, unmade >= 3 ? '' : FIGURE_NAME[key]);
    return;
  }
  drawHeroBase(s, key, x, y, t, pose, unmade, opts);
}

function drawHeroBase(
  s: Screen,
  key: HeroKey,
  x: number,
  y: number,
  t: number,
  pose: Pose = 'idle',
  unmade = 0,
  opts: { flip?: boolean; lantern?: boolean; blend?: PoseBlend; dying?: number; hurt?: boolean; palms?: number } = {},
): void {
  const art = heroArt(key);
  let bob = 0;
  let dx = 0;
  if (pose === 'idle') bob = Math.round(Math.sin(t * 2.2 + (key === 'ilm' ? 1 : 0)) * 0.5);
  // Walking moves the legs, the hem and the arms, not the whole body: a full-cell hop reads as bouncing.
  if (pose === 'walk') bob = 0;
  if (pose === 'guard') bob = 1;
  if (pose === 'windup') dx = -1;
  if (pose === 'strike') dx = 3;
  if (pose === 'cast') bob = -1;
  if (pose === 'fallen') bob = 6;
  // In fine print the pose itself is drawn, so the plate only lunges toward the foes (they stand to the left).
  if (s.fineOn && pose === 'windup') dx = 1;
  if (s.fineOn && pose === 'strike') dx = -3;

  const px = x + dx + (opts.hurt && !s.fineOn ? 1 : 0);
  const py = y + bob;

  const plate = art.map['#'] ?? INK.panel;
  const fineArt = s.fineOn && pose !== 'fallen';
  if (pose !== 'fallen' && !fineArt) {
    s.silhouette(art.rows, px + 1, py + 1, INK.ink);
    s.halo(art.rows, px, py, INK.dust);
  }

  // The air around them: the wind (in their own frame: they face left unless flipped) and their own power.
  env.wind = (opts.flip ? -1 : 1) * weather.gusting;
  env.flare = pose === 'cast' ? 1 : pose === 'strike' ? 0.5 : 0;
  env.weapon = inv.equip[key]?.weapon ?? '';
  weather.figure(px + 2, py, art.w - 4);
  if (fineArt) {
    // Fine print: the rim, the eyes, the lantern and the sword are all in the dot plate.
    const b = opts.blend;
    if (key === 'sera') paintSera(fine, px, py, t, pose, opts.lantern !== false, b);
    else if (key === 'ilm') paintIlm(fine, px, py, t, pose, b, opts.palms ?? 0);
    else if (key === 'bryn') paintBryn(fine, px, py, t, pose, b);
    else if (key === 'linnet') paintLinnet(fine, px, py, t, pose, b);
    else if (key === 'wren') paintWren(fine, px, py, t, pose, b);
    else if (key === 'tollen') paintSentry(fine, px, py, t, !!opts.hurt, pose === 'cast' ? 'cast' : pose === 'strike' ? 'strike' : pose === 'windup' ? 'windup' : 'idle', true);
    else paintOdalys(fine, px, py, t, pose, b);
    // Breath, blinks and the weight moving: the party is alive between blows, less so on the move.
    if (opts.hurt && !opts.dying) recoil(1);
    // Sera's edges go clear as the Lantern fails: the last name Vell made, with less and less of Vell to hold it.
    if (key === 'sera' && inv.light < 45 && !opts.dying) fine.erode(((45 - inv.light) / 45) * 1.6, t);
    if (!opts.dying && !unmade) fine.alive(t, HERO_SEED[key], pose === 'idle' ? 1 : pose === 'walk' ? 0.5 : pose === 'guard' ? 0.5 : 0);
    erodeFine(fine, unmade, t);
    if (!opts.dying) braceForWeather(-1);
    if (weather.rain > 0.25) fine.sheen(INK.frost, weather.rain, t);
    if (opts.dying) fine.warp((dx, dy, _ink, b) => deathMove('collapse', dx, dy, b, opts.dying ?? 0, 0));
    if (opts.flip) fine.mirror();
    fine.resolve(s);
  }

  if (pose === 'fallen') {
    for (let r = 0; r < art.rows.length; r++) {
      const line = art.rows[r];
      for (let c = 0; c < line.length; c++) {
        if (line[c] !== ' ') s.set(px + c, py + r, hash(c, r) > 0.4 ? ':' : '.', INK.dust);
      }
    }
    return;
  }

  if (!fineArt && opts.dying) {
    cellDeath(s, art, px, py, plate, 'collapse', opts.dying, 0);
    return;
  }
  if (!fineArt) {
    s.sprite(art.rows, px, py, art.map, plate);
    cellStreamers(s, art.rows, px, py, art.map, plate, t);
    // Unmade, in cells: parts of the plate go blank or pale.
    if (unmade > 0) {
      for (let r = 0; r < art.rows.length; r++) {
        for (let c = 0; c < art.rows[r].length; c++) {
          if (art.rows[r][c] === ' ') continue;
          const h = hash(c + Math.floor(t * 2) * 3, r);
          if (h < 0.08 + unmade * 0.1) s.set(px + c, py + r, ' ', INK.ink, INK.ink);
          else if (h < 0.1 + unmade * 0.2) s.set(px + c, py + r, ':', INK.dust, INK.panel);
        }
      }
    }
  }

  // A pair of eyes, so each silhouette has a face at a glance.
  if (fineArt) {
    // Already printed.
  } else if (key === 'sera') {
    s.set(px + 7, py + 2, 'o', INK.gold);
    s.set(px + 9, py + 2, 'o', INK.gold);
  } else if (key === 'ilm') {
    s.set(px + 8, py + 2, 'o', INK.frost);
    s.set(px + 10, py + 2, 'o', INK.frost);
  } else if (key === 'bryn') {
    s.set(px + 6, py + 3, 'o', INK.frost);
    s.set(px + 8, py + 3, 'o', INK.frost);
  } else if (key === 'linnet') {
    s.set(px + 5, py + 3, 'o', INK.gold);
    s.set(px + 7, py + 3, 'o', INK.gold);
  } else if (key === 'wren') {
    s.set(px + 6, py + 2, 'o', INK.teal);
    s.set(px + 8, py + 2, 'o', INK.teal);
  } else if (key === 'tollen') {
    // His one eye is in the sprite itself: a slit, and it is warm.
  } else {
    s.set(px + 6, py + 2, 'o', INK.ember);
    s.set(px + 8, py + 2, 'o', INK.ember);
  }

  if (fineArt) {
    // Already printed.
  } else if (key === 'sera') {
    // Sword, upright at her right side.
    for (let r = 3; r < 15; r++) s.set(px + 14, py + r, '|', INK.bone);
    s.set(px + 14, py + 3, '/', INK.bone);
    s.set(px + 13, py + 13, '=', INK.brass);
    s.set(px + 15, py + 13, '=', INK.brass);
    s.set(px + 14, py + 14, '*', INK.gold);
    // Lantern glow at the hip.
    if (opts.lantern === false) return;
    const pulse = 0.5 + 0.5 * Math.sin(t * 3.9);
    s.set(px + 4, py + 9, 'o', pulse > 0.5 ? INK.ember : INK.brass);
    s.set(px + 3, py + 9, '*', INK.gold);
  } else if (key === 'bryn') {
    // The barge hook, taller than she is, its head curled back toward the foes.
    for (let r = -1; r < 16; r++) s.set(px + 1, py + r, '|', INK.brass);
    s.set(px + 1, py - 2, ')', INK.bone);
    s.set(px, py - 3, '_', INK.bone);
    s.set(px - 1, py - 2, '(', INK.bone);
  } else if (key === 'linnet') {
    // Ledger at her chest, quill in the far hand, a drop of ink at its tip.
    s.set(px + 1, py + 9, '[', INK.bone);
    s.set(px + 2, py + 9, '=', INK.bone);
    s.set(px + 10, py + 9, '/', INK.bone);
    s.set(px + 11, py + 8, '/', INK.paper);
    if (Math.sin(t * 2) > 0.3) s.set(px + 11, py + 10, '.', INK.plum);
  } else if (key === 'ilm') {
    // The book of the words that remain, held to his chest in both hands; a little frost turns about it.
    // When he casts, the book leaves his hands (the battle draws it floating), so here his hands are empty.
    // A plain walking staff, leaned in the crook of his far arm (no frost on it: the magic is the book's).
    for (let r = 0; r < 17; r++) s.set(px + 12, py + r, '|', INK.dust);
    s.set(px + 12, py - 1, 'T', INK.brass);
    const palms = opts.palms ?? 0;
    if (palms > 0) {
      // A hand out toward the foes, palm forward; both for the great spells.
      s.set(px + 4, py + 7, '=', INK.teal);
      s.set(px + 3, py + 7, '(', INK.bone);
      s.set(px + 2, py + 6, "'", INK.bone);
      if (palms > 1) {
        s.set(px + 5, py + 10, '=', INK.teal);
        s.set(px + 4, py + 10, '(', INK.bone);
        s.set(px + 3, py + 9, "'", INK.bone);
      }
    } else if (palms < 0) {
      s.set(px + 6, py + 9, '(', INK.bone);
      s.set(px + 9, py + 9, ')', INK.bone);
    } else {
      s.set(px + 6, py + 8, '[', INK.plum);
      s.set(px + 7, py + 8, '=', INK.bone);
      s.set(px + 8, py + 8, '=', INK.bone);
      s.set(px + 9, py + 8, ']', INK.plum);
      s.set(px + 6, py + 9, '(', INK.bone);
      s.set(px + 9, py + 9, ')', INK.bone);
      const a = t * 1.6;
      s.set(px + 7 + Math.round(Math.cos(a) * 4), py + 8 + Math.round(Math.sin(a) * 1.5), '.', Math.sin(a) > 0 ? INK.frost : INK.lilac);
    }
  } else if (key === 'wren') {
    // The pruning hook at her side, taller than she is, the blade curled toward the foes; glass catching light.
    for (let r = -2; r < 16; r++) s.set(px + 12, py + r, '|', INK.brass);
    s.set(px + 11, py - 3, '(', INK.bone);
    s.set(px + 10, py - 2, '_', INK.paper);
    if (Math.sin(t * 2.3) > 0.4) s.set(px + 2, py + 6, "'", INK.paper);
  } else if (key === 'tollen') {
    // A ringer's scarf knotted where a neck would be: two short ends, barely stirring.
    const sway = Math.round(Math.sin(t * 1.6) * 0.6);
    s.set(px + 6, py + 6, '~', INK.rose);
    s.set(px + 7, py + 6, 'o', INK.rose);
    s.set(px + 8 + sway, py + 7, ',', INK.rose);
  } else {
    // Scarf trailing right, never still.
    for (let i = 0; i < 6; i++) {
      const sy = py + 7 + Math.round(Math.sin(t * 3 + i * 0.7));
      s.set(px + 14 + i, sy, i > 3 ? ',' : '~', i > 3 ? INK.rose : INK.ember);
    }
    const ember = 0.5 + 0.5 * Math.sin(t * 5.2);
    if (ember > 0.6) {
      s.set(px + 3, py + 5, '*', INK.ember);
      s.set(px + 11, py + 5, '*', INK.ember);
    }
  }

  if (pose === 'guard') {
    for (let i = -2; i <= 2; i++) s.set(px + 7 + i, py + 18, 'o', INK.gold);
  }
  if (pose === 'cast' && !fineArt && key !== 'ilm' && key !== 'tollen') {
    const hand = px + 3;
    s.set(hand, py + 1, '*', INK.gold);
    s.set(hand, py, 'o', INK.gold);
  }
}

// ---------------------------------------------------------------- the people of Vell

const FOLK = sprite(
  [
    '    .###.',
    '   .#####.',
    '   .#...#.',
    '   .#...#.',
    '    .###.',
    '  .#######.',
    '  .###.###.',
    '  .#######.',
    '  .#######.',
    '  .###.###.',
    '  .#######.',
    '  .#######.',
    '  .#######.',
    '   .##.##.',
    '   .##.##.',
    '   ..  ..',
  ],
  { '#': INK.dust, '.': INK.bone },
);

export const FOLK_W = 12;
export const FOLK_H = 16;

/**
 * Bodies answer the weather: they lean into a strong wind (the head furthest over), and in hard
 * rain they hunch, head down and forward. `forward` is the way the figure faces, in its own frame.
 */
function braceForWeather(forward: number): void {
  const lean = Math.abs(env.wind) > 0.25 ? -env.wind * 3 : 0;
  const hunch = weather.rain > 0.3 ? weather.rain * 2 : 0;
  if (!lean && !hunch) return;
  fine.warp((x, y, _ink, b) => {
    const up = (b.y1 - y) / Math.max(1, b.y1 - b.y0);
    return [x + (lean + hunch * forward) * up * up, y + (up > 0.75 ? hunch * 0.6 : 0)];
  });
}

/**
 * In cell print, cloth in the wind: the downwind edge of the lower half of a figure frays into
 * streamers in its own ink, longer and quicker the harder it blows.
 */
function cellStreamers(s: Screen, rows: string[], px: number, py: number, map: Record<string, number>, plate: number, t: number): void {
  const w = weather.gusting;
  if (Math.abs(w) < 0.3) return;
  const right = w > 0;
  const start = Math.floor(rows.length * 0.4);
  for (let r = start; r < rows.length; r++) {
    const line = rows[r];
    let c = right ? line.length - 1 : 0;
    while (c >= 0 && c < line.length && line[c] === ' ') c += right ? -1 : 1;
    if (c < 0 || c >= line.length) continue;
    const ink = map[line[c]] ?? plate;
    const len = Math.round((Math.abs(w) - 0.25) * 3 * (0.5 + 0.5 * Math.sin(t * 8 + r * 1.3)));
    for (let k = 1; k <= len; k++) s.set(px + c + (right ? k : -k), py + r, k === len ? (right ? '`' : ',') : '~', k > 1 ? darker(ink, 1) : ink);
  }
}

/** Anyone in Vell, 12x16 cells: dot art in fine print, a plain plate in cells. */
export function drawFolk(s: Screen, x: number, y: number, t: number, style: FolkStyle, flip = false, name = ''): void {
  if (litStage.on && litStage.note(s, { kind: 'folk', key: 'folk', x, y, w: FOLK_W, h: FOLK_H, pose: 'idle', flip, lantern: false, unmade: 0, dying: 0, hurt: false, palms: 0, style, paint: (p, px, py) => drawFolk(p, px, py, t, style) })) return;
  if (written.on && !s.fineOn && name) {
    figureBegin(s, x - 1, y - 3, FOLK_W + 2, FOLK_H + 4);
    drawFolk(s, x, y, t, style, flip);
    figureEnd(s, name);
    return;
  }
  env.wind = (flip ? -1 : 1) * weather.gusting;
  env.flare = 0;
  weather.figure(x + 3, y, FOLK_W - 6);
  if (s.fineOn) {
    paintFolk(fine, x, y, t, style);
    fine.alive(t, (x * 7 + y * 3) % 23, 1);
    braceForWeather(-1);
    if (weather.rain > 0.25) fine.sheen(INK.frost, weather.rain, t);
    if (flip) fine.mirror();
    fine.resolve(s);
    return;
  }
  s.silhouette(FOLK.rows, x + 1, y + 1, INK.ink);
  s.sprite(FOLK.rows, x, y, { '#': style.coat, '.': style.trim }, style.coat);
  cellStreamers(s, FOLK.rows, x, y, { '#': style.coat, '.': style.trim }, style.coat, t);
  if (style.head !== 'hood') for (let c = 4; c < 7; c++) for (let r = 2; r < 4; r++) s.set(x + c, y + r, ' ', INK.bone, INK.bone);
  if (!style.smooth) {
    s.set(x + 4, y + 2, '.', style.head === 'hood' ? INK.gold : INK.ink);
    s.set(x + 6, y + 2, '.', style.head === 'hood' ? INK.gold : INK.ink);
  } else if (style.smooth === 'mouth') s.set(x + 5, y + 3, '-', INK.ember);
  if (style.prop === 'lamps') {
    s.set(x + 1, y + 10, 'o', INK.ember);
    s.set(x + 10, y + 10, 'o', INK.ember);
  }
  if (style.prop === 'shade') s.set(x + 1, y + 7, '#', INK.brass);
  if (style.prop === 'pole') for (let r = -2; r < 16; r++) s.set(x + 1, y + r, '|', INK.brass);
}

/** A face at close-up scale in a framed plate, coming apart as level goes from 0 to 1. */
export function drawCloseup(s: Screen, x: number, y: number, w: number, h: number, t: number, level: number): void {
  s.fill(x, y, w, h, INK.ink);
  for (let c = x; c < x + w; c++) {
    s.set(c, y, '-', INK.dust);
    s.set(c, y + h - 1, '-', INK.dust);
  }
  const cx = (x + w / 2) * 2;
  const cy = (y + h / 2) * 4 + 10;
  if (s.fineOn) {
    paintCloseFace(fine, cx, cy, t, level);
    fine.resolve(s);
    return;
  }
  const mx = Math.floor(x + w / 2);
  const my = Math.floor(y + h / 2);
  for (let r = -6; r <= 6; r++) for (let c = -8; c <= 8; c++) if ((c / 8) ** 2 + (r / 6.5) ** 2 <= 1) s.set(mx + c, my + r, ' ', INK.bone, INK.bone);
  if (level < 0.4) {
    s.set(mx - 3, my - 1, 'o', INK.ink, INK.bone);
    s.set(mx + 3, my - 1, 'o', INK.ink, INK.bone);
  }
  if (level < 0.7) s.text(mx - 2, my + 3, '---', INK.rose);
}

// ---------------------------------------------------------------- foes

export function drawFoe(
  s: Screen,
  key: string,
  x: number,
  y: number,
  t: number,
  pose: Pose = 'idle',
  hurt = false,
  dying = 0,
  state: Record<string, number> = {},
  hp = 1,
): void {
  const boss = BOSSES[key];
  if (litStage.on) {
    const a = boss ? { w: boss.w, h: boss.h } : foeArt(key);
    if (litStage.note(s, { kind: 'foe', key, x, y, w: a.w, h: a.h, pose, flip: false, lantern: false, unmade: 0, dying, hurt, palms: 0, paint: (p, px, py) => drawFoe(p, key, px, py, t, pose, hurt, dying, state, hp) })) return;
  }
  if (boss) {
    // A boss: always in dots, its own painting, alive between blows, rocked by them, dying its own way.
    env.wind = weather.gusting;
    env.flare = 0;
    if (written.on && !s.fineOn && !dying) figureBegin(s, x - 4, y - 4, boss.w + 8, boss.h + 8);
    boss.paint(fine, { x, y, t, pose: pose === 'walk' || pose === 'fallen' ? 'idle' : pose, hurt, s: state, hp });
    if (!dying) fine.alive(t, (x * 3 + y) % 29, pose === 'idle' ? 0.6 : 0);
    if (hurt && !dying) recoil(-1);
    if (weather.rain > 0.25) fine.sheen(INK.frost, weather.rain * 0.6, t);
    if (dying > 0) fine.warp((dx, dy, _ink, b) => deathMove(boss.death, dx, dy, b, dying, x * 31 + y));
    fine.resolve(s);
    if (written.on && !s.fineOn && !dying) figureEnd(s, boss.short);
    return;
  }
  if (written.on && !s.fineOn && !dying) {
    const a = foeArt(key);
    figureBegin(s, x - 4, y - 4, a.w + 8, a.h + 10);
    drawFoeBase(s, key, x, y, t, pose, hurt);
    figureEnd(s, pose === 'fallen' ? '' : (FIGURE_NAME[key] ?? KIN[key]?.short ?? ''));
    return;
  }
  drawFoeBase(s, key, x, y, t, pose, hurt, dying);
}

/**
 * Vespera turning, k from 0 (the Veil) to 1 (the Choir), drawn where the Veil stands. In fine print
 * it is one continuous painting; in cell print the veil's cells fall away from the top while the
 * Choir builds up out of the floor, throats and masks last.
 */
export function drawVesperaTurn(s: Screen, x: number, y: number, t: number, k: number): void {
  if (s.fineOn) {
    paintVesperaTurn(fine, x, y, t, k);
    fine.resolve(s);
    return;
  }
  const clamp = (v: number): number => Math.max(0, Math.min(1, v));
  const drop = clamp((k - 0.1) / 0.4) * 1.15;
  const grow = clamp((k - 0.24) / 0.7) * 1.25;
  const h = (a: number, b: number): number => {
    let n = Math.imul(a + 7, 374761393) ^ Math.imul(b + 3, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const choir = CHOIR;
  const cx = x - 4;
  for (let r = 0; r < choir.rows.length; r++) {
    const line = choir.rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const order = (1 - r / choir.h) * 0.55 + (Math.abs(c - choir.w / 2) / (choir.w / 2)) * 0.25 + h(r, c) * 0.15 + (r < 7 ? 0.3 : 0);
      if (grow <= order) continue;
      const ink = choir.map[ch] ?? INK.plum;
      s.set(cx + c, y + r, ' ', ink, ink);
    }
  }
  const veil = VESPERA;
  for (let r = 0; r < veil.rows.length; r++) {
    const line = veil.rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const order = r / veil.h + h(c, r) * 0.15;
      const ink = veil.map[ch] ?? INK.plum;
      if (drop > order + 0.08) {
        // Where the veil was: the absence, with the last stars of Vell in it, until the Choir fills it.
        const i = (y + r) * COLS + x + c;
        if (s.bg[i] !== INK.plum && s.bg[i] !== INK.lilac && grow < 1) s.set(x + c, y + r, h(r, c) > 0.85 ? '.' : ' ', INK.bone, ch === '.' ? INK.slate : INK.ink);
        continue;
      }
      if (drop > order) {
        // Coming away: a scrap, falling.
        const fy = y + r + Math.round((drop - order) * 60);
        s.set(x + c + (c < veil.w / 2 ? -1 : 1), fy, ',', INK.lilac);
      } else s.set(x + c, y + r, ' ', ink, ink);
    }
  }
}

/** How each foe dies: a bell shatters, wax melts, a robe empties, a voice unravels. */
const FOE_DEATH: Record<string, DeathKind> = { sentry: 'shatter', wickman: 'melt', warden: 'fold', pruner: 'fold', vespera1: 'unravel', vespera2: 'unravel', echo: 'unravel' };

/** The way this one goes, for whoever draws it going. */
export const deathOf = (key: string): DeathKind => BOSSES[key]?.death ?? KIN[key]?.death ?? FOE_DEATH[key] ?? 'collapse';

/** A sprite dying in cell print: each cell of it moved by its death, at cell scale. */
function cellDeath(s: Screen, art: Sprite, px: number, py: number, plate: number, kind: DeathKind, k: number, seed: number): void {
  const b = { x0: 0, y0: 0, x1: art.w - 1, y1: art.h - 1 };
  for (let r = 0; r < art.rows.length; r++) {
    const line = art.rows[r];
    for (let c = 0; c < line.length; c++) {
      const ch = line[c];
      if (ch === ' ') continue;
      const to = deathMove(kind, c, r, b, k, seed, 0.35);
      if (!to) continue;
      const ink = art.map[ch] ?? plate;
      s.set(px + Math.round(to[0]), py + Math.round(to[1]), ch, ink, kind === 'unravel' || kind === 'shatter' ? undefined : plate);
    }
  }
}

function drawFoeBase(
  s: Screen,
  key: string,
  x: number,
  y: number,
  t: number,
  pose: Pose = 'idle',
  hurt = false,
  dying = 0,
): void {
  const kin = KIN[key];
  if (kin) {
    // The rest of the bestiary: always in dots, whatever the print, since each is built from a plan.
    env.wind = weather.gusting;
    env.flare = 0;
    if (pose !== 'fallen') weather.figure(x + 2, y, kinSize(kin).w - 4);
    paintKin(fine, kin, x, y, t, pose === 'fallen' || pose === 'walk' ? 'idle' : pose, hurt);
    if (!dying) fine.alive(t, (x * 3 + y) % 29, pose === 'idle' ? 1 : 0);
    if (hurt && !dying) recoil(-1);
    if (weather.rain > 0.25) fine.sheen(INK.frost, weather.rain * 0.7, t);
    if (dying > 0) fine.warp((dx, dy, _ink, b) => deathMove(kin.death, dx, dy, b, dying, x * 31 + y));
    fine.resolve(s);
    return;
  }
  const art = foeArt(key);
  let bob = 0;
  if (pose === 'idle') bob = Math.round(Math.sin(t * (key === 'sentry' ? 1.6 : 1.1) + x) * 0.6);
  if (pose === 'windup') bob = -1;
  if (pose === 'strike') bob = 1;
  if (pose === 'cast') bob = -1;
  if (pose === 'fallen') bob = 4;

  const px = x;
  const py = y + bob;
  const plate = art.map['#'] ?? INK.panel;
  // Foes face right, toward the party: their power flares cloth back to the left.
  env.wind = weather.gusting;
  env.flare = pose === 'cast' ? -1 : pose === 'strike' ? -0.5 : 0;
  if (pose !== 'fallen') weather.figure(px + 2, py, art.w - 4);
  if (s.fineOn && pose !== 'fallen') {
    // Fine print: every foe has its own dot plate, tells included.
    if (key === 'sentry') paintSentry(fine, px, py, t, hurt, pose);
    else if (key === 'warden' || key === 'pruner') paintWarden(fine, px, py, t, pose === 'cast' || pose === 'windup', hurt, key === 'pruner');
    else if (key === 'vespera1') paintVespera(fine, px, py, t, pose);
    else if (key === 'vespera2') paintChoir(fine, px, py, t, pose);
    else if (key === 'wickman') paintWickman(fine, px, py, t, pose, hurt);
    else paintEcho(fine, px, py, t, pose);
    // Breath and blinks between blows; a blow rocks it back, away from the party.
    if (!dying) fine.alive(t, (x * 3 + y) % 29, pose === 'idle' ? 1 : 0);
    if (hurt && !dying) recoil(-1);
    if (weather.rain > 0.25) fine.sheen(INK.frost, weather.rain * 0.7, t);
    if (dying > 0) {
      const kind = FOE_DEATH[key];
      fine.warp((dx, dy, _ink, b) => deathMove(kind, dx, dy, b, dying, x * 31 + y));
    }
    fine.resolve(s);
    return;
  }
  if (dying > 0) {
    cellDeath(s, art, px, py, plate, FOE_DEATH[key], dying, x * 31 + y);
    return;
  }
  if (pose !== 'fallen') {
    s.silhouette(art.rows, px + 1, py + 1, INK.ink);
    s.halo(art.rows, px, py, INK.slate);
  }
  s.sprite(art.rows, px, py, art.map, plate);
  if (pose !== 'fallen') cellStreamers(s, art.rows, px, py, art.map, plate, t);

  if (key === 'sentry') {
    s.set(px + 5, py + 2, '-', hurt ? INK.bone : INK.ember);
    s.set(px + 6, py + 2, '-', hurt ? INK.bone : INK.ember);
    // Its shadow, one cell below the hover.
    s.set(px + 4, py + 12, '.', INK.dust);
    s.set(px + 5, py + 12, '.', INK.dust);
  }

  if (key === 'warden' || key === 'pruner') {
    // Nine rows of falling veil, replaced as they go, inside the 13-wide body.
    for (let i = 0; i < 9; i++) {
      const yy = py + 4 + ((i + Math.floor(t * 8)) % 14);
      s.set(px + (i % 2 === 0 ? 4 : 10), yy, ':', INK.plum);
    }
  }

  if (key === 'vespera1') {
    // A bone mask, then the veil coming apart in long seams.
    s.set(px + 9, py + 2, 'o', INK.bone);
    s.set(px + 11, py + 2, 'o', INK.bone);
    for (let c = 6; c < 15; c++) s.set(px + c, py + 5, '-', INK.gold);
    for (let r = 8; r < 21; r += 2) {
      s.set(px + 5, py + r, ':', INK.lilac);
      s.set(px + 16, py + r, ':', INK.lilac);
      s.set(px + 10, py + r, hash(r, 3) > 0.5 ? ':' : ',', INK.dust);
    }
    for (let i = 0; i < 14; i++) {
      const yy = py + 3 + ((i * 3 + Math.floor(t * 10)) % 24);
      const xx = px + 2 + Math.floor(hash(i, 3) * 15);
      if (yy > py + 3) s.set(xx, yy, hash(i, 7) > 0.6 ? ':' : ',', INK.dust);
    }
    for (let r = 7; r < 13; r++) s.set(px + 17, py + r, '|', INK.gold);
  }

  if (key === 'vespera2') {
    const breathe = Math.sin(t * 1.4);
    // Three throats, three masks, one absence where the head was.
    for (const [ox, oy] of [[6, 3], [11, 1], [16, 3]] as Array<[number, number]>) {
      s.set(px + ox, py + oy, 'o', INK.bone);
      s.set(px + ox, py + oy + 1, ':', INK.plum);
      s.set(px + ox, py + oy + 2, ',', INK.lilac);
    }
    for (let r = 8; r < 24; r += 3) {
      s.set(px + 4, py + r, ':', INK.lilac);
      s.set(px + 18, py + r, ':', INK.lilac);
    }
    for (let i = 0; i < 10; i++) {
      const xx = px + 1 + Math.floor(hash(i, 5) * 24);
      const yy = py + 20 + Math.floor((t * 6 + hash(i, 9) * 8) % 6);
      s.set(xx, yy, breathe > 0 ? ':' : '%', INK.dust);
    }
    s.set(px + 11, py + 3, ' ', INK.ink);
    s.set(px + 12, py + 3, '*', INK.ember);
  }

  if (key === 'echo') {
    s.set(px + 4, py + 2, '.', INK.dust);
    s.set(px + 5, py + 2, '.', INK.dust);
  }
}

// ---------------------------------------------------------------- title

export function drawTitlePlate(s: Screen, t: number, menu?: TitleMenu): void {
  if (s.fineOn) {
    drawTitleFine(s, t, menu);
    return;
  }
  drawBackdrop(s, t, true);

  // A slow moth of light above the water.
  const mothX = 74 + Math.round(Math.sin(t * 0.6) * 9);
  const mothY = 24 + Math.round(Math.cos(t * 0.9) * 3);
  s.set(mothX, mothY, '*', INK.gold);
  s.set(mothX + 1, mothY, '.', INK.bone);

  const title = 'AETHERBLOOM';
  const gap = 3;
  const width = title.length * (1 + gap) - gap;
  const x = Math.floor((COLS - width) / 2);
  const y = 12;
  const plateX = x - 9;
  const plateW = width + 18;

  // A printed title block, so the masthead never fights the dither.
  s.fill(plateX, y - 3, plateW, 14, INK.ink);
  s.hline(plateX, y - 3, plateW, '-', INK.slate);
  s.hline(plateX, y + 10, plateW, '-', INK.slate);
  s.set(plateX, y - 3, '*', INK.brass);
  s.set(plateX + plateW - 1, y - 3, '*', INK.brass);
  s.set(plateX, y + 10, '*', INK.brass);
  s.set(plateX + plateW - 1, y + 10, '*', INK.brass);

  // Printed shadow, then the ink. One letter catches the lantern.
  s.tracked(x + 1, y + 1, title, INK.ink, gap);
  s.tracked(x, y, title, INK.gold, gap);
  const glint = ((Math.floor(t * 0.9) % title.length) + title.length) % title.length;
  s.text(x + glint * (1 + gap), y, title[glint], INK.bone);

  s.hline(x, y + 2, width, '-', INK.brass);
  s.center('a chronicle in small print', y + 4, INK.bone);
  s.center('the drowned court', y + 7, INK.lilac);

  // Two lanterns at the edges of the plate.
  lantern(s, 17, 20, t);
  lantern(s, 139, 22, t + 2.1);

  // The title card at the foot of the page.
  s.fill(43, 41, 74, 12, INK.ink);
  s.hline(43, 41, 74, '-', INK.brass);
  s.hline(43, 52, 74, '-', INK.brass);
  titleCard(s, t, menu);
}

/**
 * The title in fine print: the same page and the same words, with the masthead, the lanterns, the moth,
 * the rules and the drowned court's reflections drawn at four times the detail.
 */
function drawTitleFine(s: Screen, t: number, menu?: TitleMenu): void {
  drawBackdrop(s, t, true, true);
  paintCityReflection(fine, HORIZON, t);
  paintReflections(fine, SPIRES, HORIZON, [121, 10], t);
  fine.resolve(s, -1);

  // A moth of light above the water, with a short trail.
  const moth = (tt: number): [number, number] => [(74 + Math.sin(tt * 0.6) * 9) * 2, (24 + Math.cos(tt * 0.9) * 3) * 4];
  const [mx, my] = moth(t);
  paintMoth(fine, Math.round(mx), Math.round(my), t, [moth(t - 0.12), moth(t - 0.24)].map(([a, b]) => [Math.round(a), Math.round(b)]));
  fine.resolve(s, -1);

  // The masthead plate.
  const plateX = 45;
  const plateW = 70;
  s.fill(plateX, 9, plateW, 17, INK.ink);
  paintRule(fine, plateX * 2, (plateX + plateW) * 2 - 1, 9 * 4 + 1, INK.brass);
  paintRule(fine, plateX * 2, (plateX + plateW) * 2 - 1, 25 * 4 + 1, INK.brass);
  fine.resolve(s, -1);

  const word = 'AETHERBLOOM';
  const width = word.length * 12 - 2;
  paintWordmark(fine, word, (COLS - Math.round(width / 2)) & ~1, 11 * 4, t);
  fine.resolve(s, -1);
  paintRule(fine, COLS - 40, COLS + 40, 19 * 4 + 1, INK.gold, INK.bone);
  fine.resolve(s, -1);
  s.center('a chronicle in small print', 21, INK.bone);
  s.center('the drowned court', 23, INK.lilac);

  // Two lanterns at the edges of the plate.
  paintTitleLantern(fine, 17, 20, t);
  paintTitleLantern(fine, 139, 22, t + 2.1);
  fine.resolve(s, -1);

  // The title card at the foot of the page.
  s.fill(43, 41, 74, 12, INK.ink);
  paintRule(fine, 43 * 2, 117 * 2 - 1, 41 * 4 + 1, INK.brass);
  paintRule(fine, 43 * 2, 117 * 2 - 1, 52 * 4 + 1, INK.brass);
  fine.resolve(s, -1);
  titleCard(s, t, menu);
}

/** The words of the title alone, for the lit scene that has the rest of it built. */
export function drawTitleWords(s: Screen, t: number, menu?: TitleMenu): void {
  s.center('a chronicle in small print', 21, INK.bone);
  s.center('the drowned court', 23, INK.lilac);
  titleCard(s, t, menu);
}

export interface TitleMenu {
  options: string[];
  sel: number;
}

/** The title card's text: the menu (Continue, New game, Load), or the old prompt if there is none. */
function titleCard(s: Screen, t: number, menu?: TitleMenu): void {
  if (!menu) {
    s.center('PRESS  Z  TO  BEGIN', 43, Math.sin(t * 2.2) > -0.2 ? INK.bone : INK.dust);
  } else {
    const y0 = menu.options.length > 1 ? 43 : 44;
    menu.options.forEach((o, i) => {
      const on = i === menu.sel;
      const label = on ? `>  ${o}  <` : o;
      s.center(label, y0 + i * 2, on ? (Math.sin(t * 2.2) > -0.4 ? INK.bone : INK.gold) : INK.dust);
    });
  }
  s.center('C  CODEX    E  EXPAND    M  SOUND', 50, INK.gold);
}

function lantern(s: Screen, x: number, y: number, t: number): void {
  s.set(x, y, ',', INK.brass);
  s.set(x + 1, y, '-', INK.brass);
  s.set(x + 2, y, '.', INK.brass);
  s.set(x, y + 1, '|', INK.brass);
  s.set(x + 1, y + 1, 'o', INK.gold);
  s.set(x + 2, y + 1, '|', INK.brass);
  s.set(x, y + 2, '|', INK.brass);
  s.set(x + 1, y + 2, '*', Math.sin(t * 4) > 0 ? INK.ember : INK.gold);
  s.set(x + 2, y + 2, '|', INK.brass);
  s.set(x + 1, y + 3, "'", INK.brass);
  for (let i = 0; i < 4; i++) {
    const dx = Math.round(Math.sin(t * 2 + i) * 2);
    s.set(x + 1 + dx, y - 1 - i, '.', INK.ember);
  }
}

export function heroArt(key: HeroKey): Sprite {
  return key === 'sera' ? SERA : key === 'ilm' ? ILM : key === 'bryn' ? BRYN : key === 'linnet' ? LINNET : key === 'wren' ? WREN : key === 'tollen' ? TOLLEN : ODALYS;
}

export function foeArt(key: string): Sprite {
  const boss = BOSSES[key];
  if (boss) return { rows: bossRows(boss), map: { '#': INK.plum }, w: boss.w, h: boss.h };
  const k = KIN[key];
  if (k) {
    const { w, h } = kinSize(k);
    return { rows: kinRows(k), map: { '#': k.look.body }, w, h };
  }
  return key === 'sentry' ? SENTRY : key === 'warden' || key === 'pruner' ? WARDEN : key === 'vespera1' ? VESPERA : key === 'vespera2' ? CHOIR : key === 'wickman' ? WICK : ECHO;
}

// ---------------------------------------------------------------- the map of Vell (Act I)

export interface MapNode {
  name: string;
  x: number;
  y: number;
  state: 'lit' | 'open' | 'locked' | 'lost';
  selected: boolean;
}

/** Where the Lethe-Vell runs across the map, as a row for each column (cells). */
const riverRow = (c: number): number => 8 + c * 0.42 + Math.sin(c / 9) * 4;

/**
 * Vell as a night chart: the Lethe-Vell crossing the city, streets as blocks of houses, lamps where
 * streets are still lit, dotted roads between the districts, and the drowned ones gone grey.
 */
export function drawVellMap(s: Screen, t: number, nodes: MapNode[], paths: Array<[number, number]>, built = false): void {
  if (built) {
    // The lit look has built the city itself, under the page (lit/city.ts): it is left clear, but for the names.
    s.hole(0, 3, 102, ROWS - 3);
    for (const n of nodes) {
      const lx = Math.max(2, Math.min(99 - n.name.length, n.x - Math.floor(n.name.length / 2)));
      const bg = n.selected ? INK.gold : INK.ink;
      s.fill(lx - (n.selected ? 3 : 1), n.y + 2, n.name.length + (n.selected ? 4 : 2), 1, bg);
      s.text(lx, n.y + 2, n.name, n.selected ? INK.ink : n.state === 'lost' ? INK.dust : n.state === 'locked' ? INK.lilac : n.state === 'lit' ? INK.gold : INK.bone);
      if (n.selected) s.set(lx - 2, n.y + 2, Math.sin(t * 6) > -0.3 ? '>' : ' ', INK.ink);
    }
    return;
  }
  s.fill(1, 4, 100, 53, INK.ink);

  // Streets, seen from above and to the south: each block of houses has a roof (two rows, the ridge
  // catching the light) and a front wall (one row) with its windows in it, so the city stands up off the
  // page. Districts that hold their light have lit windows; where the river has taken a district, rubble.
  // Further north (up the page) is further off, so the roofs there are a shade dimmer.
  for (let r = 5; r < 56; r++) {
    const rr = r % 4;
    if (rr === 3) continue; // a lane
    const far = r < 22;
    for (let c = 2; c < 100; c += 3) {
      if (Math.abs(r - riverRow(c)) < 3.5 || Math.abs(r - riverRow(c + 1)) < 3.5) continue;
      const blk = Math.floor(r / 4);
      if (hash(c * 3, blk * 5) < 0.3) continue;
      let lit = false;
      let lost = false;
      for (const n of nodes) {
        const d = Math.hypot((c - n.x) / 1.6, r - n.y);
        if (d < 8 && n.state === 'lit') lit = true;
        else if (d < 7 && n.state === 'lost') lost = true;
      }
      if (lost && !lit) {
        s.set(c, r, hash(c, r) > 0.5 ? ',' : '.', INK.slate, INK.ink);
        s.set(c + 1, r, hash(c + 1, r) > 0.6 ? ',' : ' ', INK.slate, INK.ink);
        continue;
      }
      if (rr === 0) {
        // The ridge, in the moon.
        s.set(c, r, '_', far ? INK.panel : INK.slate, far ? INK.slate : INK.dust);
        s.set(c + 1, r, '_', far ? INK.panel : INK.slate, far ? INK.slate : INK.dust);
      } else if (rr === 1) {
        s.set(c, r, ' ', INK.slate, far ? INK.panel : INK.slate);
        s.set(c + 1, r, ' ', INK.slate, far ? INK.panel : INK.slate);
      } else {
        // The front wall, in shadow, windows in it.
        for (const cc of [c, c + 1]) {
          const on = lit && hash(cc, r * 7) > 0.35;
          s.set(cc, r, on ? ':' : hash(cc, r) > 0.85 ? '.' : ' ', on ? (Math.sin(t * 1.3 + cc + r) > -0.7 ? INK.gold : INK.brass) : INK.slate, INK.ink);
        }
      }
    }
  }

  // The river.
  if (s.fineOn) {
    paintMapRiver(fine, riverRow, t);
    fine.resolve(s, -1);
  } else {
    for (let c = 1; c < 101; c++) {
      const cy = riverRow(c);
      for (let r = Math.round(cy - 2); r <= Math.round(cy + 2); r++) {
        if (r < 5 || r > 55) continue;
        s.bg[r * COLS + c] = bayerAt(c, r) < 0.3 ? INK.slate : INK.panel;
        s.g[r * COLS + c] = 0;
        if (hash(c, r + Math.floor(t * 2)) > 0.85) s.set(c, r, '~', INK.dust);
      }
    }
  }

  // Roads between districts.
  for (const [a, b] of paths) {
    const na = nodes[a];
    const nb = nodes[b];
    const steps = Math.max(Math.abs(nb.x - na.x), Math.abs(nb.y - na.y));
    for (let i = 3; i < steps - 2; i += 2) {
      const c = Math.round(na.x + ((nb.x - na.x) * i) / steps);
      const r = Math.round(na.y + ((nb.y - na.y) * i) / steps);
      const lit = na.state === 'lit' && nb.state !== 'locked' && nb.state !== 'lost';
      s.set(c, r, '·', lit ? INK.brass : INK.dust);
    }
  }

  // The districts: a lamp each, and a name.
  for (const n of nodes) {
    if (s.fineOn) {
      paintMapLamp(fine, n.x, n.y, t, n.state);
      fine.resolve(s, -1);
    } else {
      const ink = n.state === 'lit' ? INK.gold : n.state === 'open' ? INK.brass : n.state === 'lost' ? INK.slate : INK.dust;
      s.set(n.x, n.y - 1, n.state === 'lit' ? '*' : n.state === 'lost' ? 'x' : 'o', ink, INK.ink);
      s.set(n.x, n.y, '|', INK.brass, INK.ink);
    }
  }
  // Names after every lamp is down, so no lamp's fine print lands on another district's name.
  for (const n of nodes) {
    const label = n.name;
    const lx = Math.max(2, Math.min(100 - label.length, n.x - Math.floor(label.length / 2)));
    s.fill(lx - 1, n.y + 2, label.length + 2, 1, INK.ink);
    const ink = n.selected ? INK.bone : n.state === 'lost' ? INK.slate : n.state === 'locked' ? INK.dust : n.state === 'lit' ? INK.gold : INK.lilac;
    s.text(lx, n.y + 2, label, ink);
    if (n.selected) {
      const on = Math.sin(t * 6) > -0.3;
      s.set(lx - 2, n.y + 2, on ? '>' : ' ', INK.gold);
      s.set(n.x - 3, n.y - 3, ',', INK.gold);
      s.set(n.x + 3, n.y - 3, '.', INK.gold);
      s.set(n.x - 3, n.y + 1, '`', INK.gold);
      s.set(n.x + 3, n.y + 1, "'", INK.gold);
    }
  }
}


import { answer, hints, row } from './hands';
import { litStage } from './lit/stage';
import { early } from './lit/early';
import { KIN, kinRows, kinSize } from './kin';
import { BOSSES, bossRows } from './bosses';
import { COLS, INK, ROWS, Screen } from './render';
import { readIf } from './reading';
import type { HeroKey } from './data';
import {
  DeathKind, FolkStyle, PoseBlend,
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

function hash(x: number, y: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

const STARS: Array<[number, number, number]> = [];
for (let i = 0; i < 70; i++) {
  STARS.push([Math.floor(hash(i, 3) * 158) + 1, Math.floor(hash(i, 9) * 24) + 4, hash(i, 17)]);
}

// ---------------------------------------------------------------- heroes

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen' | 'walk';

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
  if (early.open && early.hold(() => drawHero(s, key, x, y, t, pose, unmade, opts))) return;
  if (litStage.on) {
    const a = heroArt(key);
    litStage.note(s, { kind: 'hero', key, x, y, w: a.w, h: a.h, pose, flip: !!opts.flip, lantern: opts.lantern !== false, unmade, dying: opts.dying ?? 0, hurt: !!opts.hurt, palms: opts.palms ?? 0 });
  }
}

export const FOLK_W = 12;
export const FOLK_H = 16;

/** Anyone in Vell, 12x16 cells: dot art in fine print, a plain plate in cells. */
export function drawFolk(s: Screen, x: number, y: number, t: number, style: FolkStyle, flip = false, name = ''): void {
  if (early.open && early.hold(() => drawFolk(s, x, y, t, style, flip, name))) return;
  if (litStage.on) litStage.note(s, { kind: 'folk', key: 'folk', x, y, w: FOLK_W, h: FOLK_H, pose: 'idle', flip, lantern: false, unmade: 0, dying: 0, hurt: false, palms: 0, style });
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
  if (early.open && early.hold(() => drawFoe(s, key, x, y, t, pose, hurt, dying, state, hp))) return;
  if (litStage.on) {
    const a = boss ? { w: boss.w, h: boss.h } : foeArt(key);
    litStage.note(s, { kind: 'foe', key, x, y, w: a.w, h: a.h, pose, flip: false, lantern: false, unmade: 0, dying, hurt, palms: 0 });
  }
}

/** How each foe dies: a bell shatters, wax melts, a robe empties, a voice unravels. */
const FOE_DEATH: Record<string, DeathKind> = { sentry: 'shatter', wickman: 'melt', warden: 'fold', pruner: 'fold', vespera1: 'unravel', vespera2: 'unravel', echo: 'unravel' };

/** The way this one goes, for whoever draws it going. */
export const deathOf = (key: string): DeathKind => BOSSES[key]?.death ?? KIN[key]?.death ?? FOE_DEATH[key] ?? 'collapse';

export function drawTitleWords(s: Screen, t: number, menu?: TitleMenu): void {
  s.center('a chronicle in small print', 21, INK.bone);
  s.center('the drowned court', 23, INK.lilac);
  titleCard(s, t, menu);
}

export interface TitleMenu {
  options: string[];
  sel: number;
  /** On a phone's pad, which has no V: full screen is a button of its own. */
  touch?: boolean;
  /** For a mouse over one of them. */
  choose?: (i: number) => void;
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
      if (menu.choose) answer(58, y0 + i * 2 - 0.6, 102, y0 + i * 2 + 1.4, on, () => menu.choose!(i));
      s.center(label, y0 + i * 2, on ? (Math.sin(t * 2.2) > -0.4 ? INK.bone : INK.gold) : INK.dust);
    });
  }
  if (menu?.touch) s.center('C  CODEX    M  SOUND', 50, INK.gold);
  else {
    const line = 'C  CODEX    V  FULLSCREEN    M  SOUND';
    hints(s, Math.floor((COLS - line.length) / 2), 50, line, INK.gold);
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

/**
 * Vell as a night chart: the Lethe-Vell crossing the city, streets as blocks of houses, lamps where
 * streets are still lit, dotted roads between the districts, and the drowned ones gone grey.
 */
export function drawVellMap(s: Screen, t: number, nodes: MapNode[]): void {
  // The city itself is under the page (lit/city.ts), which is left clear of everything but the names.
  s.hole(0, 3, 102, ROWS - 3);
  for (const n of nodes) {
    const lx = Math.max(2, Math.min(99 - n.name.length, n.x - Math.floor(n.name.length / 2)));
    const bg = n.selected ? INK.gold : INK.ink;
    s.fill(lx - (n.selected ? 3 : 1), n.y + 2, n.name.length + (n.selected ? 4 : 2), 1, bg);
    // In Vellish until the cursor comes to it or its lamps are lit again.
    const read = readIf(n.name, n.name.length, n.selected || n.state === 'lit' || n.state === 'lost', t, n.state === 'lit' || n.state === 'lost');
    s.sweep(lx, n.y + 2, n.name, read, n.selected ? INK.ink : n.state === 'lost' ? INK.dust : n.state === 'locked' ? INK.lilac : n.state === 'lit' ? INK.gold : INK.bone, n.selected ? INK.ink : INK.brass, INK.paper);
    if (n.selected) s.set(lx - 2, n.y + 2, Math.sin(t * 6) > -0.3 ? '>' : ' ', INK.ink);
  }
}

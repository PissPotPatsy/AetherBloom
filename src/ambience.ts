// The air of a place: wind, water, rain, fire, timber, far bells. It never stops while the company is somewhere, and it
// changes with the weather, the hour, and whether there is a wall between.
//
// A place is a row of the table (PLACES). Its beds are long loops (public/sfx/air) that begin and end without a join:
// two or three of them, and the rain. Over them come single things, one at a time, at no regular time and from no
// particular side. And each place has one thing in it that is a little wrong, or a little sad, which is heard once and
// not again: `once`. Nobody is told about it.
//
// Levels are dB. A bed at 0 comes out of the game at about -26 LUFS; how loud a whole place is, is TRIM's business, and
// the single things are set by measurement to stand a little over the bed of their own place (more so under a roof, where
// drips and boards come forward). Everything is counted from the desk's own clock, so a place can be rendered ahead of time (Air.run).

import { bytesOf, deaf } from './bank';
import { atOnce, inPieces } from './breath';
import type { Desk } from './desk';
import { ROOMS, Room } from './acoustics';
import { LATE_LOOPS } from './moments/late';

export type Hour = 'night' | 'dusk' | 'dawn' | 'day';

/** Where the company is, as the air hears it. */
export interface AirOf {
  /** Which place's air (a key of the table below), or null for none. */
  place: string | null;
  /** What the weather is doing outside: 0 still to 1 a gale (either way), 0 dry to 1 a downpour, 0 clear to 1 thick fog. */
  wind: number;
  rain: number;
  fog?: number;
  /** Under a roof: what is outside is heard through it. */
  indoors: boolean;
  hour: Hour;
  /** A fight: the air stands back from it. */
  fight?: boolean;
  /** The game is paused, or a page lies over it: the air goes down, and nothing happens in it. */
  paused?: boolean;
  /** A beat of the story that wants quiet: the far things only. */
  hush?: boolean;
  /** How far the place is doing what it does, 0 to 1: the Bell Towns ringing, the tower's clock going, the Great Kiln across the moor. */
  stir?: number;
  /** A fire in the open, near by: how near, 0 to 1, and which side. Or the pyre on the river, which is a greater one and further off. */
  hearth?: { level: number; pan: number; pyre: boolean } | null;
}

// ------------------------------------------------------------------ the beds

/** Every loop there is, and how long it is, in seconds. (Each file has a little more of itself at either end, PAD, so that no decoder's edge is ever heard.) */
const LOOPS = {
  wind: 16, howl: 18, reeds: 14, gap: 14, rainlight: 14, rainheavy: 14, rainroof: 14, river: 15, lap: 18, seafar: 18, seanear: 18, under: 18, cellar: 16, hall: 18,
  timber: 17, fire: 12, furnace: 15, bellfar: 20, glass: 18, paper: 12, pens: 14, clockwork: 7.85, chain: 18, ash: 12, hum: 20, room: 12,
  // (Laid here out of short takes, and not fetched: moments/late.ts.)
  pen: LATE_LOOPS.pen.secs, hammers: LATE_LOOPS.hammers.secs,
} as const;
type Loop = keyof typeof LOOPS;
const PAD = 0.1;
/** These have something over 6 kHz in them. */
const FINE = new Set<string>(['reeds', 'rainlight', 'fire']);
/** No more than this many are kept decoded once they have stopped sounding, nor sound at once. */
const KEPT = 5;
const MOST = 6;

interface Bed {
  f: Loop;
  /** Its level in still air, and in a gale (the same, if it does not mind the wind). */
  db: number;
  gale?: number;
  /** Added at night. */
  night?: number;
  /** Outside: heard through the wall when there is one. */
  out?: boolean;
  /** At the ear: it stays when the story hushes, and fog does not dull it. */
  near?: boolean;
  rate?: number;
  pan?: number;
  /** Added when the place does what it does (AirOf.stir). */
  stir?: number;
  /** When it stops it stops dead, in the middle of what it was doing, and the rest of the place holds its breath. */
  dead?: boolean;
  /** It goes round the company, once in so many seconds. */
  turn?: number;
  /** It breathes: seconds to a breath, and by how much (0 to 1; over that, it stops altogether for a while in each). */
  breath?: readonly [number, number];
}

interface Ev {
  /** Which takes (public/sfx/manifest.json). */
  k: string;
  /** Seconds between, least and most. For a `once`: how long after coming in. */
  every: readonly [number, number];
  db: number;
  /** How far off, 0 to 1: more echo and less edge. */
  far?: number;
  rate?: number;
  /** Where, -1 to 1 (anywhere within 0.8, if left out). */
  pan?: number;
  out?: boolean;
  /** Only at these hours. */
  at?: readonly Hour[];
  /** Only when the wind is over this. */
  wind?: number;
  /** Not in the rain. */
  dry?: boolean;
  /** Only when the place is doing what it does (AirOf.stir) more than this. */
  stir?: number;
  /** So many of them in a row, this many seconds apart. */
  n?: number;
  gap?: number;
  back?: boolean;
  /** What follows it, each time: which take, how many seconds after, how much louder or quieter than it, and how fast. */
  then?: ReadonlyArray<readonly [k: string, after: number, db: number, rate: number]>;
}

interface Place {
  beds: readonly Bed[];
  ev?: readonly Ev[];
  /** The one thing that is wrong here. */
  once?: Ev;
  /** What rain falls on: the ground (and so us), the roof over us, or nothing that can be heard. */
  rain?: 'open' | 'roof' | 'none';
  /** Under a roof, the least the weather outside is doing. */
  sky?: readonly [number, number];
}

const NIGHTS = ['night', 'dusk'] as const;
const DAYS = ['day', 'dawn'] as const;

const b = (f: Loop, db: number, more: Omit<Bed, 'f' | 'db'> = {}): Bed => ({ f, db, ...more });
/** What is on the other side of the wall. */
const o = (f: Loop, db: number, more: Omit<Bed, 'f' | 'db' | 'out'> = {}): Bed => ({ f, db, out: true, ...more });
const e = (k: string, lo: number, hi: number, db: number, more: Omit<Ev, 'k' | 'every' | 'db'> = {}): Ev => ({ k, every: [lo, hi], db, ...more });

// ------------------------------------------------------------------ the table

const DRIP = (db: number, lo = 4, hi = 13): Ev => e('air_drip', lo, hi, db, { far: 0.5 });
const PLANK = (db: number, lo = 11, hi = 30): Ev => e('air_plank', lo, hi, db, { far: 0.3 });
/** The Keeper at her work: a quarter turn of iron, and a stop; and after it, a pen. About every nine seconds, and never hurried. */
const WHEEL = (db: number, far: number, pan: number): Ev => e('wheel', 8.5, 9.5, db, { far, pan, rate: 0.5, then: [['creak', 0.12, 1, 0.72], ['steel', 0.95, -2, 0.3], ['write', 2.3, -5, 0.82]] });
/** The same wheel under the sea, with nothing on the end of it, and nobody writing it down. */
const WHEEL_BELOW = (db: number, far: number): Ev => e('wheel', 8.5, 9.5, db, { far, rate: 0.36, then: [['creak', 0.15, 3, 0.52], ['steel', 1.3, -1, 0.22]] });

export const PLACES: Record<string, Place> = {
  // ---------------------------------------------------------------- pages
  /** The title: black water, two lanterns. Something is being rowed, a long way out, and gets no nearer. */
  title: { beds: [b('lap', -10), b('fire', -19, { near: true }), b('hum', -23, { breath: [17, 0.7] })], ev: [DRIP(-10, 7, 19)], once: e('air_groan', 25, 60, -25, { far: 0.9, n: 3, gap: 3.4 }), rain: 'none' },
  /** The city from a height. */
  height: { beds: [b('wind', -13, { gale: -5 }), b('gap', -21, { gale: -12, breath: [13, 0.6] }), b('seafar', -19)], ev: [e('air_bell', 40, 110, -25, { far: 1 })], once: e('air_knock', 30, 70, -17, { far: 1, n: 3, gap: 0.8 }) },
  /** A book open on a knee, a small lamp. Once, a page turns that nobody turned. */
  page: { beds: [b('room', -14), b('fire', -20, { near: true }), o('wind', -16, { gale: -10 })], once: e('pageTurn', 70, 160, -24, { far: 0.6, pan: 0.7 }), rain: 'roof' },
  /** Nan's stall, in the hall that used to be full. */
  stall: { beds: [b('hall', -13), b('fire', -15, { near: true, pan: 0.35 }), o('wind', -14, { gale: -7 })], ev: [e('air_ember', 6, 20, -14, { pan: 0.35 }), PLANK(-21)], once: e('air_step', 30, 70, -14, { far: 0.9, n: 4, gap: 0.74, pan: -0.8 }), rain: 'roof' },
  /** Tamsin's boat. There is something breathing in one of the jars. */
  jars: { beds: [b('timber', -13), o('lap', -9), b('room', -18)], ev: [PLANK(-16, 9, 22), e('air_drip', 9, 24, -23, { rate: 1.3 })], once: e('air_breath', 14, 32, -23, { rate: 1.25, pan: 0.6 }), rain: 'roof' },

  // ---------------------------------------------------------------- Vell
  /** The Row at dusk: four hundred wicks, one faint breath. And knocking, on the inside of a door. */
  row: { beds: [b('wind', -17, { gale: -6 }), b('fire', -15), b('river', -20)], ev: [PLANK(-17, 14, 40), e('air_plank', 30, 70, -25, { far: 0.8, rate: 0.7, wind: 0.3 }), e('air_bell', 60, 150, -24, { far: 1 })], once: e('air_knock', 25, 65, -13, { far: 0.5, n: 3, gap: 0.95, pan: -0.5 }) },
  /** The Row with the river in it. Nothing human. */
  rowwet: { beds: [b('lap', -11), b('wind', -15, { gale: -5 })], ev: [DRIP(-15), e('air_under', 20, 55, -23, { far: 0.5 }), PLANK(-20)], once: e('air_knock', 25, 65, -15, { far: 0.6, n: 3, gap: 0.95, pan: -0.5 }) },
  /** The Oil Market: the vats drip, awnings, the river past the end of it. A coin goes down and round, and nobody picks it up. */
  market: { beds: [b('river', -14), b('wind', -15, { gale: -6 }), b('timber', -20, { gale: -14 })], ev: [e('air_drip', 3, 9, -15, { rate: 0.62, far: 0.3 }), PLANK(-20)], once: e('air_coin', 30, 70, -21, { far: 0.4 }) },
  /** The Ferry Steps: the wide river, and it on the stone. An oar, that stops halfway. */
  steps: { beds: [b('river', -14), b('lap', -13, { near: true }), b('wind', -17, { gale: -6 })], ev: [e('air_groan', 18, 45, -20, { far: 0.5, rate: 1.4 }), e('air_chain', 25, 70, -31, { far: 0.5 }), e('air_gull', 25, 60, -26, { far: 0.9, at: ['dawn'] })], once: e('air_groan', 30, 75, -21, { far: 0.8, rate: 1.7 }) },
  /** The river at night, from the barge. Far down, something goes under. */
  ferry: { beds: [b('lap', -10, { near: true }), b('river', -17), b('timber', -18), b('wind', -19, { gale: -8 })], ev: [PLANK(-20, 8, 22), e('air_under', 30, 60, -17)], once: e('air_bell', 20, 45, -24, { far: 1, rate: 0.72 }) },
  /** The Court of Names with everyone in it: cloth, wax, one breath between them. One of them draws it in and does not let it go. */
  court: { beds: [b('hall', -13), b('fire', -17), b('hum', -23, { breath: [9, 0.6] }), o('wind', -12, { gale: -5 })], ev: [PLANK(-22), e('air_cough', 18, 60, -18, { far: 0.8 }), e('pageTurn', 25, 70, -29, { far: 0.7 })], once: e('air_breath', 30, 80, -18, { far: 0.8 }), rain: 'roof', sky: [0.3, 0] },
  /** The same, half under. The pews knock together, like boats. */
  courtwet: { beds: [b('hall', -12), b('lap', -14, { rate: 0.8 }), b('hum', -21, { breath: [15, 0.8] })], ev: [DRIP(-13, 2.5, 9), e('air_knock', 14, 40, -19, { far: 0.8, rate: 0.6 })], once: e('air_breath', 25, 60, -18, { far: 1 }), rain: 'none' },
  /** The Clock Tower, at the foot: water in among iron. */
  towerfoot: { beds: [b('cellar', -12), b('lap', -15, { rate: 0.75 }), o('howl', -14, { gale: -4 })], ev: [DRIP(-10, 3, 9), e('air_chain', 15, 45, -27, { far: 0.6 })], once: e('air_under', 20, 60, -15, { far: 0.5 }), rain: 'roof', sky: [0.55, 0.3] },
  /** Its stair: dry boards, and the wind looking for the way in. It tries to tick, once. */
  tower: { beds: [b('timber', -13), b('gap', -18, { gale: -9 }), o('howl', -11, { gale: -2 })], ev: [PLANK(-16, 7, 20), e('air_chain', 25, 60, -29, { far: 0.7 })], once: e('air_tick', 20, 60, -19, { far: 0.7 }), rain: 'roof', sky: [0.55, 0.3] },
  /** Its loft: louvres, rope, the bell not ringing. */
  loftbell: { beds: [b('gap', -13, { gale: -6 }), b('wind', -13, { gale: -5 }), b('timber', -18), b('clockwork', -70, { stir: 56 })], ev: [PLANK(-14, 8, 24), e('air_chain', 18, 50, -28, { far: 0.5 })], once: e('air_bell', 20, 60, -30, { far: 1, rate: 0.6 }), rain: 'open', sky: [0.6, 0] },

  // ---------------------------------------------------------------- the river country and the hills
  /** The Reedways: ten thousand stems, boards, water under. Somewhere a cradle is being rocked; then it is not. */
  reedways: { beds: [b('reeds', -14, { gale: -4 }), b('lap', -14), b('wind', -20, { gale: -8 })], ev: [PLANK(-17, 7, 20), e('air_drip', 9, 26, -14), e('air_bell', 50, 130, -27, { far: 1 })], once: e('air_plank', 30, 80, -15, { far: 0.4, n: 6, gap: 1.35, rate: 0.9, pan: 0.6 }) },
  /** The Tollhouse: thousands of slips, stirring on their pins, and the river under the floor. A door shuts, far down, where there is no door. */
  tollhouse: { beds: [b('paper', -15, { gale: -10 }), b('timber', -15), o('lap', -7), o('reeds', -12, { gale: -3 })], ev: [PLANK(-15, 9, 25), e('pageTurn', 16, 50, -19, { far: 0.3 })], once: e('doorShut', 35, 80, -22, { far: 1, rate: 0.7 }), rain: 'roof', sky: [0.25, 0] },
  /** The Kilnhold: ash ticking on wool, wind off high ground. A crow, at half speed. */
  kilnhold: { beds: [b('wind', -13, { gale: -4, night: -7 }), b('ash', -20, { gale: -12, night: -10 }), b('furnace', -21, { rate: 0.9 })], ev: [e('air_ember', 9, 26, -14, { far: 0.3 }), e('air_ember', 20, 60, -15, { far: 0.5, rate: 0.6 })], once: e('air_crow', 25, 70, -26, { far: 0.8 }) },
  /** The High Moor. Somebody else's boots, when the company has stopped. And at the end of it the Great Kiln, breathing (stir): seven seconds to a breath, and brick ticking. */
  moor: { beds: [b('wind', -11, { gale: -2 }), b('howl', -20, { gale: -6 }), b('reeds', -21, { gale: -11, rate: 0.8 }), b('furnace', -44, { stir: 40, near: true, breath: [7, 0.5] }), b('fire', -102, { stir: 89, near: true })], ev: [e('air_crow', 45, 120, -27, { far: 1, at: DAYS }), e('air_ember', 3, 11, -17, { rate: 0.6, far: 0.4, pan: 0.6, stir: 0.75 })], once: e('air_step', 30, 80, -10, { far: 0.5, n: 5, gap: 0.68, pan: -0.7 }) },
  /** The Blank Parish. There is nothing. It is the only place with no air in it but this. A hearth settles. */
  parish: { beds: [b('room', -19, { rate: 0.8 })], once: e('air_ember', 25, 60, -27, { rate: 0.55, n: 3, gap: 0.5 }), rain: 'none' },
  /** What the Parish was: roofs, a street of people, a song. */
  parishwas: { beds: [b('hum', -14, { breath: [11, 0.4] }), b('fire', -16), b('wind', -20)], ev: [PLANK(-18), e('air_bird', 9, 26, -31, { far: 0.8 })], once: e('air_four', 14, 30, -28, { far: 0.8 }), rain: 'none' },
  /** The Scattering Ring: the wind goes round it and never past. A lid, set down. */
  ring: { beds: [b('wind', -12, { gale: -3, turn: 21 }), b('howl', -17, { gale: -7, turn: 34 }), b('ash', -17, { gale: -8 })], ev: [e('air_ember', 25, 70, -16, { far: 0.5, rate: 0.6 })], once: e('air_lid', 30, 80, -24, { far: 0.3 }) },
  /** The White Pans: a very wide flat wind. The pump goes on, one stroke in seven seconds, and then it misses one, and for a while nothing starts it. */
  pans: { beds: [b('wind', -12, { gale: -4, rate: 1.12 }), b('ash', -19, { gale: -11 }), b('seafar', -18)], ev: [e('air_pump', 6.6, 7.4, -20, { far: 0.5, pan: 0.6, at: ['day', 'dawn', 'dusk'] }), e('air_gull', 40, 110, -22, { far: 1, at: DAYS })], once: e('air_gull', 40, 90, -21, { far: 0.9, back: true }) },
  /** The Pans with the sea come over them. */
  panswet: { beds: [b('seanear', -13), b('lap', -14, { near: true }), b('wind', -16, { gale: -6 })], ev: [e('air_under', 25, 60, -18)], once: e('air_baby', 40, 90, -26, { far: 1, back: true }) },
  /** The Brine-House: tanks, slow drops, the sea through a wall. A knuckle on glass. Twice. */
  cellars: { beds: [b('cellar', -11), b('lap', -20, { rate: 0.6 }), o('seafar', -8), o('wind', -9, { gale: -2 })], ev: [DRIP(-14, 2.5, 8), e('air_drip', 7, 20, -13, { rate: 0.55, far: 0.9 }), e('air_groan', 35, 90, -18, { far: 0.6 })], once: e('air_glass', 25, 70, -20, { n: 2, gap: 0.42, rate: 1.7, pan: 0.5 }), rain: 'roof', sky: [0.3, 0] },
  /** The Violet Rows: the wind made into notes, glass touching glass. A face hums as you pass it. */
  orchard: { beds: [b('glass', -15, { gale: -7 }), b('wind', -16, { gale: -7 }), b('reeds', -23, { gale: -15 })], ev: [e('air_glass', 7, 22, -26, { far: 0.5 }), e('air_glass', 12, 40, -26, { far: 0.8, rate: 0.7 })], once: e('air_four', 25, 70, -28, { far: 0.6, pan: 0.5 }) },
  /** The Glass Reef: the tide in and out between the trunks. */
  reef: { beds: [b('seanear', -13), b('glass', -14, { breath: [18, 0.6] }), b('wind', -19, { gale: -9 })], ev: [e('air_glass', 6, 18, -26, { far: 0.5, rate: 0.8 }), e('air_under', 25, 60, -21)], once: e('air_four', 20, 60, -29, { far: 0.9, rate: 0.94 }) },
  /** The oldest grove: one great tree of glass, under strain; and four notes, every twenty seconds, always the same. */
  motherpane: { beds: [b('glass', -16, { rate: 0.6 }), b('hall', -17), o('wind', -13, { gale: -6 })], ev: [e('air_four', 19.8, 20.2, -25, { far: 0.7, pan: 0.15 }), e('air_groan', 20, 50, -20, { far: 0.6, rate: 2.1 })], once: e('air_glass', 40, 90, -21, { far: 0.4, rate: 0.42 }) },

  /** The rows, the reef and the oldest grove once they have been let go: wind through clear glass, and hardly a tick out of it. Nothing hums, and nobody has the four notes. One bird, that has not been here for eighty years. */
  orchardclear: { beds: [b('wind', -14, { gale: -6 }), b('gap', -22, { gale: -13, rate: 1.3 }), b('reeds', -22, { gale: -14 })], ev: [e('air_glass', 45, 110, -31, { far: 0.9, rate: 1.2 })], once: e('air_bird', 3, 6, -23, { far: 0.5, pan: -0.45, at: ['dawn', 'day'] }) },
  reefclear: { beds: [b('seanear', -13), b('wind', -17, { gale: -8 }), b('gap', -23, { gale: -14, rate: 1.3 })], ev: [e('air_glass', 40, 100, -31, { far: 0.9, rate: 1.2 }), e('air_under', 25, 60, -21)] },
  paneclear: { beds: [b('gap', -16, { gale: -9, rate: 1.15, breath: [16, 0.5] }), b('hall', -20), o('wind', -9, { gale: -4 })], ev: [e('air_glass', 45, 110, -30, { far: 0.9, rate: 0.8 })] },

  // ---------------------------------------------------------------- Quire, the Bellwold
  /** Ledger Canal: still water, pens behind walls, and the weather on the other side of the glass. */
  canal: { beds: [b('lap', -15), b('pens', -19), b('hall', -17), o('wind', -12, { gale: -4 })], ev: [e('pageTurn', 9, 26, -21, { far: 0.6 }), e('air_cough', 30, 90, -17, { far: 0.8, at: DAYS }), e('air_groan', 14, 40, -19, { far: 0.7, rate: 1.7, at: NIGHTS })], once: e('air_gull', 30, 80, -20, { out: true, far: 0.7 }), rain: 'roof', sky: [0.25, 0] },
  /** The Registry: a hundred nibs, never together. They stop. One goes on. */
  registry: { beds: [b('pens', -12, { night: -14 }), b('hall', -16), b('paper', -23)], ev: [e('pageTurn', 6, 18, -16, { far: 0.5 }), PLANK(-12), e('air_cough', 30, 80, -22, { far: 0.8, at: DAYS })], once: e('air_knock', 30, 80, -16, { rate: 0.72, far: 0.4 }), rain: 'roof' },
  /** The Stacks: shelves, and damp climbing. One register slides out by itself. */
  stacks: { beds: [b('timber', -13), b('cellar', -18), b('paper', -21), o('lap', -9)], ev: [PLANK(-18, 6, 18), DRIP(-16, 10, 30), e('pageTurn', 20, 50, -27, { far: 0.8 })], once: e('air_groan', 25, 70, -20, { far: 0.3, rate: 2.4 }), rain: 'none' },
  /** The Registry and the Stacks with the sea leaning on them. Pages turn themselves. And below, one pen, that stops. */
  paperdrowned: { beds: [b('under', -14), b('lap', -14, { rate: 0.75 }), b('paper', -18, { rate: 0.7 }), b('pen', -70, { stir: 62, near: true, dead: true, pan: 0.4 })], ev: [DRIP(-14, 3, 10), e('air_groan', 14, 35, -20, { far: 0.7, rate: 0.8 }), e('pageTurn', 8, 22, -23, { far: 0.5, rate: 0.7 })], once: e('air_breath', 25, 60, -17, { far: 0.6, rate: 0.8 }), rain: 'none' },
  /** The Lantern Room: soot, a draught going up a pipe, a ring of desks. A nail goes down the inside of the glass. */
  lanternroom: { beds: [b('fire', -13), b('gap', -18, { rate: 0.7, breath: [12, 0.5] }), b('pens', -20)], ev: [PLANK(-16), e('air_ember', 9, 28, -15)], once: e('air_glass', 25, 70, -19, { back: true, rate: 1.3, pan: 0.3 }), rain: 'none' },
  /** In the case, under the hood: everything through glass, and her own breath. */
  cage: { beds: [b('room', -10, { near: true }), o('fire', -6), o('pens', -10)], once: e('air_knock', 25, 60, -16, { n: 2, gap: 0.5, rate: 1.3, pan: -0.6 }), rain: 'none' },
  /** The Bell Towns: thirty towers on every hill, and none of them agrees. One of them answers late, and flat. */
  belltown: { beds: [b('wind', -14, { gale: -4 }), b('bellfar', -16, { stir: 11 }), b('timber', -23, { gale: -15 })], ev: [e('air_bell', 14, 40, -26, { far: 0.9 }), e('air_chain', 30, 80, -32, { far: 0.6 })], once: e('air_bell', 30, 80, -24, { far: 0.9, rate: 0.83 }) },
  /** The Ever-Bell's stair: black water below. The rope has a weight on it. */
  evertower: { beds: [b('timber', -14), b('gap', -16, { rate: 0.8, gale: -9 }), b('cellar', -19), o('bellfar', -6), b('hammers', -70, { stir: 64, near: true })], ev: [PLANK(-18, 8, 22), DRIP(-16, 6, 20)], once: e('air_groan', 25, 70, -21, { far: 0.4, n: 3, gap: 3.1, rate: 0.9 }), rain: 'roof', sky: [0.45, 0] },
  /** Under the bell itself. It is not ringing. It is very nearly not ringing. */
  everbell: { beds: [b('chain', -17, { rate: 0.7 }), b('gap', -14, { rate: 0.8, gale: -7 }), b('hum', -19, { rate: 0.75, breath: [19, 0.5] }), b('hammers', -70, { stir: 64, near: true })], ev: [PLANK(-21), e('air_chain', 14, 40, -25, { far: 0.6 })], once: e('air_bell', 20, 60, -23, { far: 0.8, rate: 0.5 }), rain: 'roof', sky: [0.5, 0] },

  // ---------------------------------------------------------------- the sea
  /** The Shoal: grey sea, no shore for it to break on. Far down a door turns over. */
  shoal: { beds: [b('seafar', -9), b('lap', -14, { near: true }), b('wind', -15, { gale: -5 })], ev: [e('air_drip', 9, 25, -16, { far: 0.2 })], once: e('air_under', 30, 80, -16, { rate: 0.55, n: 2, gap: 5 }) },
  /** The Bell Shards: every piece hums its own street. */
  shards: { beds: [b('chain', -16, { rate: 0.85 }), b('seafar', -12), b('hum', -20, { rate: 0.89, breath: [14, 0.6] }), b('wind', -18, { gale: -7 })], ev: [e('air_bell', 18, 50, -23, { far: 0.6, rate: 0.9 }), e('air_drip', 9, 25, -20, { far: 0.3 })], once: e('air_knock', 30, 80, -17, { far: 0.7, n: 2, gap: 0.62, rate: 0.7 }) },
  /** Aboard the Quiet, or what is left of the world for it to sail on. A bell under the keel, forty feet down. */
  sea: { beds: [b('seafar', -11), b('lap', -12, { near: true }), b('timber', -16), b('wind', -16, { gale: -4 })], ev: [PLANK(-15, 6, 18), e('air_groan', 14, 40, -20, { far: 0.2 }), e('air_under', 35, 90, -17)], once: e('air_bell', 30, 90, -21, { far: 1, rate: 0.62 }) },
  // (The outer waters, each a little further out than the last. The boat is the same boat. What is round her is less and less.)
  /** The Still Water: no wind, and no lap. The hull, far too loud. */
  seastill: { beds: [b('timber', -10, { near: true }), b('room', -17), b('under', -23)], ev: [PLANK(-11, 6, 16), e('air_groan', 14, 34, -17, { far: 0.1 })], once: e('air_glass', 30, 80, -24, { far: 0.7, rate: 0.7, n: 2, gap: 0.6 }) },
  /** The Low Water: fields. A bell with a cow on the end of it, forty feet down; and again; and that is all the cows. */
  sealow: { beds: [b('seafar', -14), b('lap', -12, { near: true }), b('timber', -16), b('wind', -18, { gale: -5 })], ev: [PLANK(-15, 7, 20), e('air_under', 35, 90, -18)], once: e('hit_bell', 24, 60, -17, { far: 0.9, rate: 0.82, n: 2, gap: 2.3, pan: -0.3 }) },
  /** The Drowned Steeples: six ropes, each taking its turn, and no bell on any of them. */
  seasteeples: { beds: [b('seafar', -13), b('lap', -14, { near: true }), b('timber', -16), b('wind', -19, { gale: -6 })], ev: [e('m_rope', 14, 26, -16, { far: 0.75, rate: 0.62, n: 6, gap: 1.75 }), PLANK(-17, 12, 30)], once: e('air_knock', 30, 80, -19, { far: 0.8, rate: 0.6, n: 5, gap: 0.62 }) },
  /** The Ink Shallows: the lap at half its pace, and nibs, in a current. */
  seaink: { beds: [b('lap', -12, { rate: 0.5, near: true }), b('pens', -20, { rate: 0.6, breath: [13, 0.7] }), b('timber', -18), b('under', -21)], ev: [PLANK(-18, 12, 34), e('air_under', 20, 50, -20, { rate: 0.7 })], once: e('air_whisper', 30, 80, -25, { far: 0.4, rate: 0.8 }) },
  /** The Unsung Water: one slow swell. It is somebody breathing, a long way under the boat, and asleep. */
  seaunsung: { beds: [b('seafar', -9, { rate: 0.8, breath: [14, 0.92] }), b('hum', -23, { rate: 0.67, breath: [14, 0.95] }), b('timber', -19, { breath: [14, 0.5] })], ev: [PLANK(-19, 13, 36)], once: e('air_plank', 40, 90, -17, { far: 0.6, n: 5, gap: 1.75, rate: 0.8 }) },
  /** The Unmade Sea: a lap, as at the side of any boat; and then for whole seconds none, as if there were no water there. */
  seaunmade: { beds: [b('lap', -11, { near: true, breath: [13, 1.7] }), b('timber', -21), b('room', -20, { rate: 0.7 })], ev: [PLANK(-20, 16, 44)], once: e('air_step', 30, 80, -15, { far: 0.3, n: 4, gap: 0.42, rate: 1.2 }) },
  /** The Kiln Island: a line of people shifting their feet, and the Kiln, that has eaten too much. */
  kilnisle: { beds: [b('furnace', -11), b('seafar', -16), b('ash', -22)], ev: [e('air_ember', 6, 18, -12, { far: 0.3 }), e('air_step', 14, 40, -17, { far: 0.4, n: 2, gap: 0.5 }), e('air_groan', 30, 80, -16, { far: 0.5, rate: 0.6 })], once: e('air_whisper', 25, 60, -22, { far: 0.7 }) },
  /** The same with the Kiln out. The first quiet here in two hundred years. */
  kilncold: { beds: [b('seafar', -14), b('fire', -20), b('ash', -24)], ev: [e('air_ember', 25, 70, -13, { rate: 0.6 })], once: e('air_breath', 30, 80, -23, { far: 0.5 }) },
  /** The Still: flat water, and one broom, always. It stops when it is listened to. No birds, no insects: everything a little too clean. */
  still: { beds: [b('room', -16), b('lap', -19, { rate: 0.6 })], ev: [e('air_broom', 9, 16, -31, { n: 5, gap: 1.4, far: 0.4, pan: -0.5, at: ['day', 'dawn', 'dusk'] }), e('doorShut', 60, 140, -23, { far: 0.6 })], once: e('air_broom', 50, 120, -27, { n: 1, far: 0.1, pan: 0.1 }) },

  // ---------------------------------------------------------------- the Choir, and past it
  /** The nave: the sea running off the roof, drops from forty metres, and far up, one breath. */
  nave: { beds: [b('hall', -12), b('lap', -16, { rate: 0.7 }), b('hum', -18, { breath: [14, 0.7] }), o('seafar', -7)], ev: [DRIP(-20, 2, 7), e('air_drip', 6, 20, -12, { rate: 0.6, far: 1 }), e('air_groan', 30, 80, -28, { far: 1, rate: 0.6 })], once: e('air_breath', 20, 60, -18, { far: 1, rate: 0.8 }), rain: 'none' },
  /** The undercroft: the organ's pipes going down past you, still water. */
  undercroft: { beds: [b('cellar', -11), b('hum', -22, { rate: 0.75, breath: [16, 0.6] }), b('under', -20)], ev: [DRIP(-15, 4, 14)], once: e('air_whisper', 25, 70, -23, { far: 0.9 }), rain: 'none' },
  /** The organ loft: bellows, five seconds in and five out, and the floor with them. */
  loft: { beds: [b('gap', -15, { rate: 0.55, breath: [10, 0.9] }), b('timber', -16, { breath: [10, 0.5] }), b('hall', -16), b('fire', -22, { near: true })], ev: [PLANK(-15), e('pageTurn', 30, 80, -26, { far: 0.3 })], once: e('air_step', 25, 60, -14, { far: 0.5, n: 3, gap: 0.8, pan: -0.8 }), rain: 'none' },
  /** Ilm's old cell, off the loft: a cot, a stool, and the sea still running down the window. The bellows are a wall away. */
  cell: { beds: [b('room', -14, { near: true }), o('gap', -9, { rate: 0.55, breath: [10, 0.9] }), o('lap', -8, { rate: 0.7 })], ev: [PLANK(-18)], once: e('pageTurn', 14, 40, -27, { far: 0.1, rate: 0.85, pan: 0.4 }), rain: 'none' },
  /** The Ink Sea: no waves. A skin, that takes the oar. Half a word. */
  inksea: { beds: [b('lap', -14, { rate: 0.5 }), b('ash', -20, { rate: 0.6 }), b('under', -18)], ev: [e('air_under', 14, 40, -19, { rate: 0.7 }), e('pageTurn', 20, 60, -25, { back: true, rate: 0.7, far: 0.3 })], once: e('air_whisper', 20, 60, -26, { far: 0.1, rate: 1.1 }), rain: 'none' },
  /** Under it, on the floor of the first song. Ten seconds in, ten seconds out. The breath is not hers. */
  deep: { beds: [b('under', -9, { breath: [20, 0.8] }), b('hum', -15, { rate: 0.67, breath: [20, 0.9] })], ev: [e('air_under', 16, 45, -23, { rate: 1.3 }), e('air_glass', 25, 60, -32, { rate: 0.4, far: 1 })], once: e('air_four', 30, 80, -28, { back: true, rate: 0.5, far: 1 }), rain: 'none' },
  /** The Sea's Edge: a tide with no water in it, always arriving. */
  edge: { beds: [b('hum', -15, { rate: 1.33, breath: [13, 0.8] }), b('seafar', -14, { rate: 1.4, breath: [17, 0.7] }), b('glass', -21, { rate: 0.5, breath: [23, 0.8] }), b('fire', -22, { near: true })], ev: [e('air_glass', 14, 40, -24, { rate: 0.5, far: 0.9 })], once: e('air_step', 30, 80, -9, { n: 3, gap: 0.9, far: 0.2, back: true }), rain: 'none' },
  /** The delta, a year on: wind in new reeds, the river, and birds, more than one. It is the only place in the game that sounds well. */
  delta: { beds: [b('reeds', -15, { gale: -7 }), b('river', -15), b('wind', -19, { gale: -9 })], ev: [e('air_bird', 5, 15, -27, { far: 0.5, at: ['day', 'dawn', 'dusk'] }), e('air_bird', 9, 30, -28, { far: 0.9, rate: 1.12, at: ['day', 'dawn', 'dusk'] }), PLANK(-18, 20, 60)], once: e('air_baby', 25, 70, -27, { far: 0.8 }) },
  /** Under water, on a held breath. */
  under: { beds: [b('under', -8)], ev: [e('air_under', 7, 20, -19), e('air_knock', 14, 40, -26, { rate: 0.45, far: 0.9 })], once: e('air_bell', 14, 35, -23, { rate: 0.55, far: 1 }), rain: 'none' },

  // ---------------------------------------------------------------- Under-Vell and Old Lethe
  /** The tunnels: the river overhead, oil in the pipes. Three knocks, in the lead. */
  feeds: { beds: [b('cellar', -12), b('hall', -18), o('river', -4)], ev: [DRIP(-13, 3, 10), e('air_drip', 9, 26, -23, { rate: 0.6, far: 1 }), e('air_chain', 40, 100, -29, { far: 0.9 }), WHEEL(-22, 0.9, 0.35)], once: e('air_knock', 30, 80, -15, { n: 3, gap: 0.7, rate: 1.25, far: 0.9 }), rain: 'none' },
  /** The Gallery of Lines: two hundred and twelve small flames, as one warm breath; and nearer, the wheel. */
  lines: { beds: [b('cellar', -15), b('hall', -17), b('fire', -14), o('river', -7)], ev: [DRIP(-17, 5, 16), WHEEL(-18.5, 0.55, 0.3)], once: e('air_ember', 20, 60, -16, { far: 0.3, rate: 0.7, n: 3, gap: 0.7 }), rain: 'none' },
  /** The cistern, with the wheel in it, and her. */
  wheel: { beds: [b('cellar', -12), b('lap', -14, { rate: 0.65 }), b('under', -17)], ev: [DRIP(-14, 2.5, 9), e('air_under', 16, 45, -18), WHEEL(-15, 0.2, 0.15)], once: e('air_breath', 20, 60, -19, { far: 0.5 }), rain: 'none' },
  /** The lines cut: no flame, no wheel. Drips; and it is a very great deal larger than it was. */
  linescut: { beds: [b('hall', -10), b('cellar', -15), o('river', -5)], ev: [e('air_drip', 4, 14, -14, { far: 1 }), e('air_drip', 9, 26, -20, { rate: 0.6, far: 1 })], once: e('air_ember', 20, 60, -17, { far: 0.6, rate: 0.6, n: 2, gap: 1.4 }), rain: 'none' },
  /** All of it under the sea, and Hesper still at it: brass tags, touching; and a quarter turn, and another, of a wheel with nothing on the end of it. */
  linesdrowned: { beds: [b('under', -8), b('hum', -24, { rate: 0.75, breath: [16, 0.7] })], ev: [e('hit_tin', 11, 28, -23, { rate: 0.55, n: 3, gap: 0.42, far: 0.6 }), WHEEL_BELOW(-18, 0.5), e('air_under', 14, 40, -20)], once: e('air_breath', 25, 70, -20, { far: 0.8, rate: 0.8 }), rain: 'none' },
  /** And after her: the tags, now and then, and water. */
  linesempty: { beds: [b('under', -9)], ev: [e('hit_tin', 16, 44, -25, { rate: 0.5, n: 3, gap: 0.5, far: 0.8 }), e('air_under', 14, 40, -20)], once: e('air_knock', 30, 80, -24, { rate: 0.5, far: 0.9 }), rain: 'none' },
  /** Where the river comes in. */
  drain: { beds: [b('river', -11, { rate: 0.85 }), b('cellar', -13)], ev: [DRIP(-12, 3, 9), e('air_under', 20, 50, -18)], once: e('air_breath', 25, 70, -20, { far: 1 }), rain: 'none' },
  /** The cistern, or all of it, drowned. */
  cistern: { beds: [b('cellar', -12), b('lap', -14, { rate: 0.65 }), b('under', -17)], ev: [DRIP(-14, 2.5, 9), e('air_under', 16, 45, -18), e('air_glass', 40, 90, -25, { rate: 0.8, far: 0.8 })], once: e('air_breath', 20, 60, -19, { far: 0.8, back: true }), rain: 'none' },
  /** A hall of Old Lethe: stone, holding its breath. The company's steps, answered after they have stopped. */
  lethe: { beds: [b('hall', -10), b('hum', -25, { rate: 0.6, breath: [21, 0.8] })], ev: [e('air_drip', 18, 60, -19, { rate: 0.7, far: 1 })], once: e('air_step', 25, 70, -20, { n: 3, gap: 0.72, far: 1 }), rain: 'none' },
  /** The cavern with the city hanging in it: chains as long as rivers, taking the weight. */
  lethevast: { beds: [b('chain', -12), b('hall', -14), b('hum', -21, { rate: 0.67, breath: [21, 0.7] })], ev: [e('air_chain', 9, 28, -13, { far: 1, rate: 0.7 }), e('air_groan', 25, 60, -19, { far: 1, rate: 0.55 })], once: e('air_bell', 30, 80, -23, { far: 1, rate: 0.4 }), rain: 'none' },

  // ---------------------------------------------------------------- the road, by the ground it crosses
  road: { beds: [b('wind', -13, { gale: -4 }), b('reeds', -21, { gale: -12, rate: 0.9 }), b('howl', -28, { gale: -11 })], ev: [e('air_crow', 50, 140, -27, { far: 1, at: DAYS }), e('air_bell', 70, 160, -25, { far: 1 })], once: e('air_step', 40, 110, -10, { far: 0.6, n: 4, gap: 0.7, pan: -0.8 }) },
  marsh: { beds: [b('reeds', -13, { gale: -4 }), b('lap', -16), b('wind', -20, { gale: -8 })], ev: [e('air_under', 30, 80, -26), e('air_drip', 12, 40, -13)], once: e('air_breath', 40, 100, -26, { far: 0.6 }) },
  water: { beds: [b('river', -13), b('lap', -15), b('wind', -17, { gale: -6 })], ev: [e('air_under', 40, 100, -23), e('air_groan', 40, 100, -23, { far: 0.8, rate: 1.5 })], once: e('air_groan', 40, 100, -24, { far: 0.9, rate: 1.7 }) },
  woods: { beds: [b('reeds', -14, { gale: -4, rate: 0.62 }), b('wind', -17, { gale: -6 }), b('timber', -20, { gale: -13 })], ev: [PLANK(-20, 12, 34), e('air_crow', 50, 140, -30, { far: 1, at: DAYS })], once: e('air_knock', 40, 100, -19, { far: 0.8, n: 3, gap: 1.1, rate: 0.6 }) },
  hamlet: { beds: [b('wind', -15, { gale: -5 }), b('fire', -19), b('reeds', -23, { gale: -13 })], ev: [PLANK(-19, 14, 40)], once: e('air_four', 40, 100, -29, { far: 0.9 }) },
  shore: { beds: [b('seanear', -11), b('wind', -16, { gale: -5 })], ev: [e('air_gull', 25, 80, -26, { far: 0.8, at: DAYS })], once: e('air_gull', 40, 100, -19, { far: 0.6, rate: 0.6 }) },
  /** In the Great Kiln's mouth. */
  kiln: { beds: [b('furnace', -7), b('fire', -14)], ev: [e('air_ember', 2, 8, -11), e('air_groan', 14, 40, -26, { rate: 0.5, far: 0.3 })], once: e('air_whisper', 14, 40, -14, { far: 0.5 }), rain: 'none' },
};

/**
 * What each place is turned down by, in dB: when it is still, and in a storm. These are measured and not chosen, so that a
 * place at rest is near -38 LUFS (the moor and the sea a little over it, the Still and the Parish well under), open country
 * in a storm at -30, and the same storm through a wall at -33 in a tower, -35 in a hall and -37 in a cellar. Under a roof
 * the second is for what comes through the wall, and the room itself keeps the first.
 */
const TRIM: Record<string, readonly [number, number]> = {
  title: [-2.9, -2.9], height: [-2.1, -2.9], page: [-1.1, -8.8], stall: [-2.7, -7], jars: [-3.4, -6.6], row: [-0.5, -2.5], rowwet: [-2.6, -3],
  market: [-1.9, -2.7], steps: [-2.6, -2.7], ferry: [-3.2, -2.6], court: [-2.6, -7.3], courtwet: [-1.7, -1.7], towerfoot: [-4.5, -5.3],
  tower: [-4.8, -6.5], loftbell: [-4.9, -6.7], reedways: [-3.9, -3.7], tollhouse: [-4.4, -7.4], kilnhold: [-3.8, -3.2], moor: [-3.4, -5.2],
  parish: [-0.2, -0.2], parishwas: [-1.2, -1.2], ring: [-4.1, -4.4], pans: [-3, -4.1], panswet: [-3.6, -2.9], cellars: [-8, -10.5],
  orchard: [-2.1, -3.2], reef: [-2, -2.2], motherpane: [-1.3, -4.5], canal: [-2.3, -5.8], registry: [-2.4, -9.1], stacks: [-3, -3],
  paperdrowned: [-1.4, -1.4], lanternroom: [-0.8, -0.8], cage: [-4, -4], belltown: [-3.1, -4.6], evertower: [-4.6, -5.5], everbell: [-1.4, -5.5],
  shoal: [-3.6, -3], shards: [-2.5, -2.6], sea: [-3.4, -2.8], kilnisle: [-1.8, -1.8], kilncold: [-1.7, -1.7], still: [-1.4, -1.4], nave: [-3, -3],
  undercroft: [-2.3, -2.3], cell: [-2.9, -2.9], loft: [-0.6, -0.6], inksea: [-1.5, -1.5], deep: [-1.4, -1.4], edge: [-0.5, -0.5],
  delta: [-2.4, -2.9], under: [-2, -2], feeds: [-3.9, -3.9], drain: [-2.9, -2.9], cistern: [-2.5, -2.5], lethe: [-2.3, -2.3],
  lethevast: [-1.9, -1.9], road: [-2.4, -4.5], marsh: [-4.2, -3.7], water: [-2.9, -2.7], woods: [-4.2, -4], hamlet: [-2.1, -2.8], shore: [-3.9, -3.1],
  orchardclear: [-2.5, -3.5], reefclear: [-2.5, -2.5], paneclear: [-2.5, -4.5],
  kiln: [-2, -2],
  seastill: [-3, -3], sealow: [-3, -3], seasteeples: [-3, -3], seaink: [-2, -2], seaunsung: [-2, -2], seaunmade: [-2, -2],
  lines: [-3, -3], wheel: [-2.5, -2.5], linescut: [-4.2, -4.2], linesdrowned: [-2, -2], linesempty: [-2, -2],
};

/** The small rooms, and how small, 0 to 1. The weather is a long way off in them, and what is left to hear is the company: a breath, a sleeve. */
const TIGHT: Partial<Record<Room, number>> = { cupboard: 1, cabin: 0.6, kiln: 0.5, cellar: 0.4 };
const BREATH: Ev = { k: 'air_breath', every: [3.6, 4.6], db: -21, far: 0.05, pan: 0.05 };
/** A storm, to somebody under a roof: the light is not seen, and what comes through the wall is only the bottom of it. */
const ROLL: Ev = { k: 'thunder_far', every: [22, 60], db: -17, far: 0.6, rate: 0.82, out: true };
/** A fire's own: a tick; a log settling; and, on a pyre, something giving way. */
const EMBER: Ev = { k: 'air_ember', every: [3.5, 12], db: -19, far: 0.3, rate: 0.7 };
const LOG: readonly Ev[] = [{ k: 'air_ember', every: [15, 40], db: -20, far: 0.35, rate: 0.5, n: 3, gap: 0.24 }, { k: 'hit_wood', every: [15, 40], db: -29, far: 0.5, rate: 0.46 }];
const GIVES: readonly Ev[] = [{ k: 'splinter', every: [15, 40], db: -27, far: 0.8, rate: 0.5 }, { k: 'crumble', every: [15, 40], db: -29, far: 0.8, rate: 0.6 }];
const SLEEVE: Ev = { k: 'cloth', every: [8, 17], db: -21, far: 0.25, rate: 0.72 };

// ------------------------------------------------------------------ which place the company is in

/** A walked street (walk.ts), told apart by the room it is just now, how far along it the company is, and whether they stand in water. */
export function streetAir(street: string, room: Room, x: number, wet: boolean, cold = false): string {
  if (room === 'underwater') return street === 'deep' ? 'deep' : 'under';
  if (street === 'steps' && room === 'sea') return 'ferry';
  if (street === 'parish' && room === 'street') return 'parishwas';
  switch (street) {
    case 'row': return wet ? 'rowwet' : 'row';
    case 'court': return room === 'drowned' || wet ? 'courtwet' : 'court';
    case 'tower': return x >= 220 ? 'loftbell' : x >= 110 ? 'tower' : 'towerfoot';
    case 'evertower': return x >= 190 ? 'everbell' : 'evertower';
    case 'orchard': return wet ? 'reef' : 'orchard';
    case 'pans': return wet ? 'panswet' : 'pans';
    case 'registry': case 'stacks': return room === 'drowned' ? 'paperdrowned' : street;
    case 'lanternroom': return room === 'cupboard' ? 'cage' : 'lanternroom';
    case 'loft': return room === 'cupboard' ? 'cell' : 'loft';
    case 'kilnisle': return cold ? 'kilncold' : 'kilnisle';
    default: return PLACES[street] ? street : 'row';
  }
}

/** The same place with nobody left in its glass (the grove let go, Chapter 11). */
const CLEAR: Record<string, string> = { orchard: 'orchardclear', reef: 'reefclear', motherpane: 'paneclear' };
export const letGo = (place: string): string => CLEAR[place] ?? place;

const GROUND: Record<string, string> = {
  street: 'row', canal: 'market', quay: 'steps', river: 'water', shore: 'shore', island: 'shore', cathedral: 'court', tower: 'tower', marsh: 'marsh', stilts: 'reedways',
  moor: 'moor', saltpan: 'pans', brine: 'pans', hill: 'moor', stones: 'kilnhold', hamlet: 'hamlet', kiln: 'kilnhold', orchard: 'orchard', reef: 'reef', glasscanal: 'canal',
  stacks: 'canal', belltower: 'belltown', fields: 'road', road: 'road', woods: 'woods', sea: 'sea', shallows: 'sea', inksea: 'inksea', edge: 'edge',
};
/** The outer waters (waters.ts), each with an air of its own. The rest are the sea. */
const OUTER: Partial<Record<string, string>> = { still: 'seastill', low: 'sealow', steeples: 'seasteeples', ink: 'seaink', unsung: 'seaunsung', unmade: 'seaunmade' };
/** Aboard the Quiet, over this water. */
export const seaAir = (water?: string): string => OUTER[water ?? ''] ?? 'sea';
const WITHIN: Record<string, string> = {
  hall: 'stall', tollhouse: 'tollhouse', clock: 'loftbell', court: 'court', choir: 'nave', stacks: 'stacks', lanternroom: 'lanternroom', everbell: 'everbell', brinehouses: 'cellars', greatkiln: 'kiln',
};
const LANDMARK: Record<string, string> = { parish: 'parish', ring: 'ring', motherpane: 'motherpane', still: 'still', choir: 'nave' };
/** A cell of the world: crossed on the road, or, `inside`, fought in. */
export function cellAir(cell: { terrain: string; landmark?: string }, act = 1, inside = false): string {
  const lm = cell.landmark ?? '';
  // (Fought over, from the boat: what it was is under the keel.)
  if (inside && act >= 3 && cell.terrain === 'shallows') return 'sea';
  if (inside && WITHIN[lm]) return act >= 3 && lm === 'stacks' ? 'paperdrowned' : WITHIN[lm];
  if (LANDMARK[lm]) return LANDMARK[lm];
  if (act >= 3 && (lm === 'steps' || lm === 'bridge')) return 'sea';
  return GROUND[cell.terrain] ?? 'road';
}
/** Under-Vell, by the room its part of it is; whether it is under the sea; and whether there is anybody at the wheel (`quiet`: there is not). */
export const underAir = (zone: string, drowned: boolean, quiet = false): string =>
  drowned ? (quiet ? 'linesempty' : 'linesdrowned')
    : zone === 'THE LETTING DRAIN' ? 'drain'
      : zone === 'THE CISTERN' ? (quiet ? 'cistern' : 'wheel')
        : quiet ? 'linescut'
          : zone === 'THE GALLERY OF LINES' ? 'lines' : 'feeds';

// ------------------------------------------------------------------ the air itself

interface Live {
  f: Loop;
  src: AudioBufferSourceNode;
  gain: GainNode;
  lp: BiquadFilterNode;
  pan: StereoPannerNode | null;
  /** What it was last sent to: its level (dB), its low-pass, its side. */
  db: number;
  hz: number;
  side: number;
  born: number;
  /** How it is to stop (Bed.dead). */
  dead?: boolean;
  /** Whether this look round asked for it. */
  wanted: boolean;
}

const GONE = -120;
/** Quieter than this is not worth a voice. */
const FLOOR = -36;
/** Seconds between looks round. */
const LOOK = 0.12;
const amp = (db: number): number => (db <= -90 ? 0 : Math.pow(10, db / 20));
const between = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);

export class Air {
  private readonly out: GainNode;
  private live: Live[] = [];
  private readonly bufs = new Map<Loop, AudioBuffer>();
  private readonly coming = new Map<Loop, Promise<AudioBuffer | null>>();
  /** The ones that would not come, and when they are next worth asking for. */
  private readonly lost = new Map<Loop, number>();
  private place: string | null = null;
  private inside = false;
  private level = 1;
  /** When it last looked round, was last spoken to, and when the company came in. */
  private at = -9;
  private heard = -9;
  private came = 0;
  private resting = false;
  /** When each single thing of this place is next due. */
  private due: number[] = [];
  private onceAt = Infinity;
  /** When the company is next heard to breathe, and to move. */
  private breathAt = 0;
  private sleeveAt = 0;
  private rollAt = 0;
  /** When the fire next ticks, and when a log in it next settles. */
  private emberAt = 0;
  private logAt = 0;
  /** The things that are heard once, and have been. */
  private readonly told = new Set<string>();
  /** Rendering ahead of time: nothing may start until every loop it wants is in. */
  private readonly offline: OfflineAudioContext | null;
  private holding: Promise<unknown>[] | null = null;

  /** `ready`: the short takes that are in are cut up and to hand, for the beds that are laid out of them. */
  constructor(private readonly desk: Desk, private readonly ready: () => void = () => undefined) {
    this.out = desk.ctx.createGain();
    this.out.connect(desk.air);
    this.offline = desk.ctx instanceof OfflineAudioContext ? desk.ctx : null;
    if (this.offline) return;
    // Nobody looking, or nothing calling: it dies down by itself. (Frames stop when the page is hidden.)
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.rest(); });
    window.setInterval(() => { if (this.live.length && (document.hidden || desk.ctx.currentTime - this.heard > 1.6)) this.rest(); }, 800);
  }

  /** Called every frame: it looks round eight times a second, and only acts on what has changed. */
  be(a: AirOf): void {
    const t = this.desk.now;
    this.heard = t;
    if (!this.offline && document.hidden) return;
    const moved = a.place !== this.place || a.indoors !== this.inside;
    if (!moved && t - this.at < LOOK && t >= this.at) return;
    this.at = t;
    const door = moved && a.indoors !== this.inside;
    if (a.place !== this.place) this.arrive(a.place, t);
    this.inside = a.indoors;
    if (this.resting) {
      this.resting = false;
      this.level = -1;
    }
    // (Muted: no loops are kept turning behind a shut desk.)
    const here = this.place !== null && (this.offline || this.desk.master.gain.value > 0.002) ? PLACES[this.place] : undefined;
    const level = a.paused ? 0.22 : a.fight ? 0.63 : 1;
    if (level !== this.level) {
      this.level = level;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setTargetAtTime(level, t, a.paused ? 0.2 : 0.6);
    }
    for (const l of this.live) l.wanted = false;
    if (here) {
      const sky = here.sky;
      let wind = Math.min(1, Math.abs(a.wind));
      let rain = a.rain;
      if (sky && a.indoors) {
        wind = Math.max(wind, sky[0]);
        rain = Math.max(rain, sky[1]);
      }
      // Behind a wall nothing is seen to sway, so the gusts are its own.
      if (a.indoors) wind = Math.min(1, wind * (1 + 0.3 * Math.sin(t * 0.53) + 0.16 * Math.sin(t * 1.31 + 1) + 0.1 * Math.sin(t * 2.7)));
      const fog = a.fog ?? 0;
      const wall = a.indoors ? Math.min(5000, ROOMS[this.desk.room].muffle) : 20000;
      const haze = fog > 0.04 ? 1500 + 15000 * Math.pow(1 - fog, 1.5) : 20000;
      const [still, wild] = TRIM[this.place!] ?? [-3, -3];
      const blow = Math.max(0, Math.min(1, Math.max((rain - 0.3) / 0.6, (wind - 0.5) / 0.35)));
      const turned = still + (wild - still) * blow;
      const how = door ? 0.22 : t - this.came < 3 ? 0.75 : 0.3;
      for (const x of here.beds) {
        // (On the moor the one fire is Cinder's until it is the Kiln's: they are the same loop.)
        if (x.f === 'fire' && x.stir && a.hearth) continue;
        let db = x.gale === undefined ? x.db : x.db + (x.gale - x.db) * Math.pow(wind, 0.8);
        if (x.night && a.hour === 'night') db += x.night;
        if (x.stir && a.stir) db += x.stir * a.stir;
        if (a.hush && !x.near) db -= 7;
        if (x.breath) db += 20 * Math.log10(Math.max(0, 1 - x.breath[1] * (0.5 + 0.5 * Math.cos((2 * Math.PI * t) / x.breath[0]))) + 0.02);
        const side = x.turn ? Math.sin((2 * Math.PI * t) / x.turn) * 0.75 : x.pan ?? 0;
        if (x.turn) db -= 1.5 - 1.5 * Math.cos((2 * Math.PI * t) / x.turn);
        const through = !!x.out && a.indoors;
        db += a.indoors && !through ? still : turned;
        this.ask(x.f, through ? db - 3 : x.near ? db + 2 * fog : db, through ? wall : x.near ? 20000 : haze, side, x.rate ?? 1, how, t);
        if (x.dead) for (const l of this.live) if (l.f === x.f) l.dead = true;
      }
      const on = here.rain ?? 'open';
      if (rain > 0.03 && on !== 'none') {
        if (a.indoors && on === 'roof') this.ask('rainroof', turned - 15 + 12 * rain, wall * 2.4, 0, 1, how, t);
        else {
          // Light rain is drops; heavy rain is one thing.
          if (rain < 0.62) this.ask('rainlight', turned - 17 + 14 * rain - (rain > 0.5 ? (rain - 0.5) * 60 : 0), haze, 0, 1, how, t);
          if (rain > 0.42) this.ask('rainheavy', turned - 15 + 11.5 * rain - (rain < 0.55 ? (0.55 - rain) * 90 : 0), haze, 0, 1, how, t);
        }
      }
      if (a.hearth && !here.beds.some((x) => x.f === 'fire' && !x.stir)) this.tend(a.hearth, a, how, t);
      if (!a.paused) this.things(here, a, wind, rain, wall, haze, t);
    }
    for (let i = this.live.length - 1; i >= 0; i--) if (!this.live[i].wanted) {
      const dead = this.live[i].dead && !moved && !a.fight;
      if (dead) {
        this.out.gain.setTargetAtTime(this.level * 0.2, t, 0.05);
        this.out.gain.setTargetAtTime(this.level, t + 1.7, 0.6);
      }
      this.end(i, t, dead ? 0.006 : door ? 0.3 : 0.7);
    }
  }

  /** What is sounding, for the suite and the bench. */
  report(): { place: string | null; beds: Array<{ f: string; db: number; hz: number }>; kept: string[]; resting: boolean } {
    return { place: this.place, beds: this.live.map((l) => ({ f: l.f, db: Math.round(l.db * 10) / 10, hz: Math.round(l.hz) })), kept: [...this.bufs.keys()], resting: this.resting };
  }

  /** For rendering ahead of time: so many seconds of a place, its gusts and all. `once`: when the thing that happens once happens. */
  run(a: AirOf, secs: number, once?: number): void {
    const t0 = this.desk.now;
    for (let s = 0; s < secs; s += LOOK) {
      const t = (this.desk.clock = t0 + s);
      const gust = Math.sin(t * 0.7) * 0.18 + Math.sin(t * 2.3 + 1) * 0.1 + Math.sin(t * 5.1) * 0.05;
      this.at = -9;
      this.be({ ...a, wind: a.indoors ? a.wind : a.wind + gust * Math.max(0.2, Math.abs(a.wind)) });
      if (s === 0 && once !== undefined) this.onceAt = t0 + once;
    }
  }

  private arrive(place: string | null, t: number): void {
    this.place = place;
    this.came = t;
    this.due = [];
    this.onceAt = Infinity;
    this.breathAt = t + between(1.5, 3.5);
    this.sleeveAt = t + between(3, 9);
    this.rollAt = t + between(6, 40);
    this.emberAt = t + between(2, 7);
    this.logAt = t + between(8, 24);
    const p = place !== null ? PLACES[place] : undefined;
    if (!p) return;
    for (const v of p.ev ?? []) this.due.push(t + 1.5 + Math.random() * v.every[1]);
    if (p.once && !this.told.has(place!)) this.onceAt = t + between(p.once.every[0], p.once.every[1]);
  }

  /**
   * A fire somebody has made, two or three steps off: low and uneven, mostly air, a tick now and then, and a log settling. It is
   * near, so a hush leaves it alone. The pyre is slower and lower, and something in it gives way.
   */
  private tend(h: { level: number; pan: number; pyre: boolean }, a: AirOf, tau: number, t: number): void {
    const down = 20 * Math.log10(Math.max(0.05, h.level));
    if (h.pyre) {
      this.ask('furnace', -13 + down, 1500, h.pan, 0.8, tau, t);
      this.ask('fire', -16 + down, 1500, h.pan, 0.7, tau, t);
    } else {
      this.ask('fire', -17 + down, 2100, h.pan, 0.84, tau, t);
      this.ask('furnace', -16 + down + 1.5 * Math.sin(t * 0.61) + 1.2 * Math.sin(t * 1.7 + 1), 1800, h.pan, 1.5, tau, t);
    }
    if (a.paused) return;
    if (t >= this.emberAt) {
      if (t - this.emberAt < 2) this.sound({ ...EMBER, pan: h.pan, db: EMBER.db + down, far: h.pyre ? 0.6 : 0.3 }, 20000, 20000);
      this.emberAt = t + between(EMBER.every[0], EMBER.every[1]);
    }
    if (t >= this.logAt) {
      if (t - this.logAt < 2) for (const v of h.pyre ? GIVES : LOG) this.sound({ ...v, pan: h.pan, db: v.db + down }, 20000, 20000);
      this.logAt = t + between(LOG[0].every[0], LOG[0].every[1]);
    }
  }

  /** The single things, each in its own time. */
  private things(p: Place, a: AirOf, wind: number, rain: number, wall: number, haze: number, t: number): void {
    const ev = p.ev;
    if (ev && !a.hush) {
      for (let i = 0; i < ev.length; i++) {
        if (t < this.due[i]) continue;
        const v = ev[i];
        // Late by more than a look round (the page was hidden, the game was paused): it is not caught up with.
        const late = t - this.due[i] > 2;
        this.due[i] = t + between(v.every[0], v.every[1]) + (v.n ?? 1) * (v.gap ?? 0) * (v.n ? 1 : 0);
        if (late || (v.at && !v.at.includes(a.hour)) || (v.wind !== undefined && wind < v.wind) || (v.dry && rain > 0.1) || (v.stir !== undefined && !((a.stir ?? 0) > v.stir))) continue;
        this.sound(v, a.indoors ? wall : 20000, haze);
      }
    }
    if (t >= this.rollAt) {
      if (t - this.rollAt < 2 && a.indoors && rain > 0.75 && (p.rain ?? 'open') !== 'none' && !a.hush) this.sound(ROLL, wall, haze);
      this.rollAt = t + between(ROLL.every[0], ROLL.every[1]);
    }
    const tight = a.indoors && !a.fight ? TIGHT[this.desk.room] ?? 0 : 0;
    if (tight) {
      this.breathAt = this.close(BREATH, tight, this.breathAt, t, wall, haze);
      if (!a.hush) this.sleeveAt = this.close(SLEEVE, tight, this.sleeveAt, t, wall, haze);
    }
    if (t >= this.onceAt && p.once) {
      // Not in a fight, and not under a line that matters.
      if (a.fight || a.hush || (p.once.at && !p.once.at.includes(a.hour))) this.onceAt = t + 6;
      else {
        this.onceAt = Infinity;
        this.told.add(this.place!);
        this.sound(p.once, a.indoors ? wall : 20000, haze);
      }
    }
  }

  /** One of the company's own, in a room this small: the smaller it is, the nearer and the oftener. Says when it is next due. */
  private close(v: Ev, tight: number, at: number, t: number, wall: number, haze: number): number {
    if (t < at) return at;
    if (t - at < 2) this.sound({ ...v, db: v.db - 5 * (1 - tight) }, wall, haze);
    return t + between(v.every[0], v.every[1]) * (1 + 2.4 * (1 - tight));
  }

  private sound(v: Ev, wall: number, haze: number): void {
    const far = v.far ?? 0.15;
    const pan = v.pan ?? between(-0.8, 0.8);
    const n = v.n ?? 1;
    const lp = Math.min(v.out ? wall * 1.6 : 20000, far > 0.3 ? haze : 20000, 9000 * Math.pow(1 - far, 1.3) + 1500);
    const g = amp(v.db + (v.out && wall < 20000 ? 4 : 0) + (Math.random() * 3 - 1.5)) * (this.level > 0 ? this.level : 1);
    for (let i = 0; i < n; i++) {
      // (Several in a row are one person's, or one thing's: nearly even, and dying a little.)
      const at = i * (v.gap ?? 1) * (i ? between(0.95, 1.07) : 1);
      this.desk.take(v.k, { gain: g * (n > 1 ? 1 - 0.1 * (n - 1 - i) / n : 1), rate: v.rate ?? 1, loose: n > 1 ? 0.03 : 0.07, at, pan, send: 0.3 + 0.7 * far, lp, back: v.back });
    }
    for (const [k, after, db, rate] of v.then ?? []) this.desk.take(k, { gain: g * amp(db), rate, at: after, pan, send: 0.3 + 0.7 * far, lp });
  }

  /** This loop, at this level, through this much wall. It is started if it is not sounding, and only told what has changed. */
  private ask(f: Loop, db: number, hz: number, side: number, rate: number, tau: number, t: number): void {
    let l = this.live.find((x) => x.f === f);
    if (!l) {
      if (db < FLOOR || this.live.length >= MOST) return;
      const made = this.start(f, rate, side, hz, t);
      if (!made) return;
      l = made;
    }
    l.wanted = db >= FLOOR - 6;
    const ctx = this.desk.ctx;
    const top = Math.min(hz, ctx.sampleRate / 2 - 200);
    if (Math.abs(db - l.db) > 0.35) {
      l.gain.gain.setTargetAtTime(amp(db), t, t - l.born < 2.5 ? Math.max(tau, 0.7) : tau);
      l.db = db;
    }
    if (Math.abs(top - l.hz) > l.hz * 0.04) {
      l.lp.frequency.setTargetAtTime(top, t, tau);
      l.hz = top;
    }
    if (l.pan && Math.abs(side - l.side) > 0.03) {
      l.pan.pan.setTargetAtTime(side, t, 0.3);
      l.side = side;
    }
    const src = l.src;
    if (Math.abs(src.playbackRate.value - rate) > 0.01 && t - l.born > 1) src.playbackRate.setTargetAtTime(rate, t, 0.8);
  }

  private start(f: Loop, rate: number, side: number, hz: number, t: number): Live | null {
    const buf = this.bufs.get(f);
    if (!buf && (this.lost.has(f) || !this.offline)) {
      if (t >= (this.lost.get(f) ?? -9) && !deaf()) void this.load(f);
      return null;
    }
    const ctx = this.desk.ctx;
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.5;
    lp.frequency.value = Math.min(hz, ctx.sampleRate / 2 - 200);
    src.loop = true;
    src.loopStart = PAD;
    src.loopEnd = PAD + LOOPS[f];
    src.playbackRate.value = rate;
    src.connect(lp).connect(gain);
    const pan = ctx.createStereoPanner();
    pan.pan.value = side;
    gain.connect(pan).connect(this.out);
    if (buf) src.buffer = buf;
    else this.hold(this.load(f).then((x) => { if (x) src.buffer = x; }));
    src.start(t, PAD + Math.random() * LOOPS[f]);
    const l: Live = { f, src, gain, lp, pan, db: GONE, hz: lp.frequency.value, side, born: t, wanted: true };
    this.live.push(l);
    return l;
  }

  /** It dies away, and then it is stopped, and then it is forgotten. */
  private end(i: number, t: number, tau: number): void {
    const l = this.live[i];
    this.live.splice(i, 1);
    l.gain.gain.setTargetAtTime(0, t, tau);
    l.src.stop(t + tau * 7);
    l.src.onended = () => { l.src.disconnect(); l.lp.disconnect(); l.gain.disconnect(); l.pan?.disconnect(); };
  }

  /** Everything down, quickly but not at once; and if nobody comes back, away. */
  private rest(): void {
    const t = this.desk.ctx.currentTime;
    if (!this.resting) {
      this.resting = true;
      this.at = t;
      this.out.gain.cancelScheduledValues(t);
      this.out.gain.setTargetAtTime(0, t, 0.25);
    } else if (t - this.at > 5) for (let i = this.live.length - 1; i >= 0; i--) this.end(i, t, 0.05);
  }

  private load(f: Loop): Promise<AudioBuffer | null> {
    let p = this.coming.get(f);
    if (p) return p;
    if (f in LATE_LOOPS) {
      this.ready();
      const work = LATE_LOOPS[f as keyof typeof LATE_LOOPS].lay(this.desk, PAD);
      const laid = (made: AudioBuffer | null): AudioBuffer | null => {
        this.coming.delete(f);
        if (made) this.bufs.set(f, made);
        else this.lost.set(f, this.desk.now + 1);
        return made;
      };
      if (this.offline) return Promise.resolve(laid(atOnce(work)));
      p = inPieces(work).then(laid);
      this.coming.set(f, p);
      return p;
    }
    p = (async () => {
      try {
        const bytes = await bytesOf(`sfx/air/${f}.ogg`, 2);
        if (!bytes) throw new Error(f);
        const buf = await this.decode(bytes, FINE.has(f) ? 32000 : 24000);
        this.lost.delete(f);
        this.bufs.set(f, buf);
        // They are long, so only a few are kept: the ones sounding, and the last ones that were.
        if (!this.offline) for (const k of this.bufs.keys()) if (this.bufs.size > KEPT && k !== f && !this.live.some((l) => l.f === k)) this.bufs.delete(k);
        return buf;
      } catch {
        this.lost.set(f, this.desk.now + 20);
        return null;
      } finally {
        this.coming.delete(f);
      }
    })();
    this.coming.set(f, p);
    return p;
  }

  /** Decoded no finer than there is anything in it to hear: half the memory, on a phone. (A browser that will not decode at another rate than its own gives it at that.) */
  private async decode(bytes: ArrayBuffer, rate: number): Promise<AudioBuffer> {
    const { ctx } = this.desk;
    if (ctx.sampleRate > rate) {
      try {
        return await new OfflineAudioContext(1, 1, rate).decodeAudioData(bytes.slice(0));
      } catch {
        /* at its own rate, then */
      }
    }
    return ctx.decodeAudioData(bytes);
  }

  /** The render waits at its first moment until what it needs has been read. */
  private hold(p: Promise<unknown>): void {
    if (this.holding) {
      this.holding.push(p);
      return;
    }
    const all = (this.holding = [p]);
    const ctx = this.offline!;
    void ctx.suspend(0).then(async () => {
      for (let i = 0; i < all.length; i++) await all[i];
      void ctx.resume();
    });
  }
}

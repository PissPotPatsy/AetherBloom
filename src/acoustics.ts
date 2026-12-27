/**
 * What every place in the game sounds like. A room is a box with a size, and something its walls are made of;
 * from those two things come the echo that a step, a page or a blow gets back in it. Nothing here is recorded.
 *
 * How an echo is built (buildImpulse):
 *   1. The first sounds back are worked out one by one. A flat wall is a mirror, so every echo is the sound itself
 *      coming from a mirror image of where it was made. Each image is as late as it is far, as faint as it is far,
 *      and has lost, in each octave, what each wall it touched has swallowed.
 *   2. Later there are too many to count (their number grows with the square of the time), and they are noise. Its
 *      level is not chosen: it is the level the images had reached. Each octave of it dies at its own speed
 *      (Eyring's formula over the walls, whatever stands in the room, and the air itself).
 *   3. What a box of walls cannot say is added by name: a hill's answer, a tunnel's organ notes, a bell joining in.
 * The octaves are made each at its own low rate and joined on the way up, so five seconds of cathedral cost a few
 * thousandths of a second. The dice are seeded: a room is the same room every time.
 *
 * An impulse holds only what comes BACK (the dry sound is the desk's to send), and all of them are brought to one
 * loudness: at wet 1 a room returns about as much as was sent. ROOMS[room].wet is therefore the true balance of
 * echo to dry. They must be given to a ConvolverNode whose `normalize` was set to false before its buffer.
 *
 * Note: 'court' here is a yard between walls. The Court of Names (the street called 'court' in walk.ts) is a cathedral.
 */

export type Room =
  // Under the sky
  | 'open' | 'moor' | 'shore' | 'sea' | 'reeds' | 'woods' | 'street' | 'court' | 'arcade' | 'glass'
  // Small rooms
  | 'cupboard' | 'cabin' | 'parlour' | 'cellar' | 'kiln'
  // Long, tall and large rooms
  | 'tunnel' | 'stair' | 'bell' | 'library' | 'hall' | 'cathedral' | 'drowned' | 'vast'
  // Not rooms
  | 'underwater' | 'void';

/** How much of a sound a surface swallows, 0 to 1, in the octaves round 125, 250, 500, 1000, 2000 and 4000 Hz. */
type Skin = readonly [number, number, number, number, number, number];
type Six = readonly [number, number, number, number, number, number];

const SKY: Skin = [1, 1, 1, 1, 1, 1];
const STONE: Skin = [0.02, 0.02, 0.03, 0.04, 0.05, 0.06];
const WETSTONE: Skin = [0.01, 0.01, 0.02, 0.02, 0.03, 0.04];
const BRICK: Skin = [0.03, 0.03, 0.03, 0.04, 0.05, 0.07];
const PLASTER: Skin = [0.14, 0.1, 0.06, 0.05, 0.05, 0.05];
const BOARDS: Skin = [0.18, 0.14, 0.1, 0.08, 0.08, 0.08];
const PLANK: Skin = [0.28, 0.22, 0.17, 0.1, 0.1, 0.11];
const PANES: Skin = [0.3, 0.2, 0.12, 0.07, 0.05, 0.04];
/** Thin panes let the lows through them and keep the rest. */
const GLASS: Skin = [0.5, 0.34, 0.16, 0.06, 0.03, 0.02];
const WATER: Skin = [0.01, 0.01, 0.013, 0.015, 0.02, 0.025];
const BOOKS: Skin = [0.3, 0.42, 0.5, 0.55, 0.55, 0.5];
const RUG: Skin = [0.08, 0.24, 0.5, 0.62, 0.68, 0.7];
const CLOTH: Skin = [0.12, 0.3, 0.5, 0.65, 0.7, 0.68];
const TURF: Skin = [0.11, 0.26, 0.55, 0.69, 0.85, 0.92];
const ASH: Skin = [0.15, 0.35, 0.55, 0.65, 0.7, 0.75];
const SHINGLE: Skin = [0.25, 0.5, 0.62, 0.68, 0.72, 0.75];
const REED: Skin = [0.12, 0.22, 0.4, 0.58, 0.76, 0.9];
const HEDGE: Skin = [0.72, 0.76, 0.8, 0.8, 0.84, 0.88];
/** A wall with doors, windows and alleys in it: some of what reaches it never comes back. */
const FRONTS: Skin = [0.24, 0.2, 0.18, 0.17, 0.19, 0.24];
/** Stone with openings in it (louvres, slits, an arch). */
const LOUVRES: Skin = [0.24, 0.22, 0.2, 0.2, 0.2, 0.2];

export interface RoomSpec {
  /** How much of what is sent to the room comes back, 0 to 1. At 1 the echo is as loud as the sound. */
  wet: number;
  /** The room's share of the music's echo, 0 to 1; the rest is the score's own fixed hall. */
  music: number;
  /** What is outside (wind, rain, a crowd) is heard in here through a low-pass at this many Hz. 20000: we are in it. */
  muffle: number;
  /** The room's hand on the direct sound of effects: up to three filters. A small room boxes it in; water shuts the top. */
  tone: Array<{ type: BiquadFilterType; f: number; q?: number; gain?: number }>;
  /** A low-pass on the music in here, in Hz (20000: none). */
  musicTone: number;
  /** How close and dry the company's own steps and cloth are, 0 (lost in the space) to 1 (at the ear). */
  near: number;

  /** Length, breadth and height, in metres. We face down the length. */
  size: readonly [number, number, number];
  /** What the two ends, the two sides, the floor and the roof are made of. */
  skin: readonly [Skin, Skin, Skin, Skin];
  /** What stands in the room and swallows sound: how many square metres of it, and what. */
  fill?: readonly [number, Skin];
  /** How rough it all is, 0 (mirrors: clean slaps, flutter) to 1 (every echo comes apart into many). */
  rough: number;
  /** How far away the sound is made, in metres (a third of the breadth of the room, up to 5, if left out). */
  reach?: number;
  /** The decay times themselves, in seconds, where a box's formula has nothing to say (out of doors). */
  decay?: Six;
  /** The wash under the first echoes, in decibels against what a closed room of this size would hold. */
  wash?: number;
  /** The wash comes late: it starts after this many seconds, and takes about this many to rise. */
  late?: readonly [number, number];
  /** How long the echoes are counted one by one, in seconds, where that is longer than the room needs (a flutter). */
  count?: number;
  /** Answers from far off: seconds, level against the direct sound, side (-1 to 1). */
  answers?: ReadonlyArray<readonly [number, number, number]>;
  /** Notes the place sings back of itself: Hz, decay in seconds, decibels over the rest of the echo in their own octave. */
  notes?: ReadonlyArray<readonly [number, number, number]>;
  /** The wash rises and falls slowly, as light does off moving water, 0 to 1. */
  lap?: number;
  /** How fast sound goes here, in metres a second, and how thirsty the air is for the highs (1 is ordinary air). */
  speed?: number;
  air?: number;
}

const lp = (f: number, q = 0.5): { type: BiquadFilterType; f: number; q: number } => ({ type: 'lowpass', f, q });
const hp = (f: number): { type: BiquadFilterType; f: number; q: number } => ({ type: 'highpass', f, q: 0.6 });
const bell = (f: number, gain: number, q = 0.9): { type: BiquadFilterType; f: number; q: number; gain: number } => ({ type: 'peaking', f, q, gain });
const low = (f: number, gain: number): { type: BiquadFilterType; f: number; gain: number } => ({ type: 'lowshelf', f, gain });
const high = (f: number, gain: number): { type: BiquadFilterType; f: number; gain: number } => ({ type: 'highshelf', f, gain });

export const ROOMS: Record<Room, RoomSpec> = {
  // ---------------------------------------------------------------- under the sky

  /** The road. Turf underfoot, a hedge some way off: a sound goes out, and only a little of it comes back, soft. */
  open: {
    wet: 0.1, music: 0.12, muffle: 20000, tone: [low(160, -1.5)], musicTone: 20000, near: 0.45,
    size: [46, 34, 16], skin: [HEDGE, HEDGE, TURF, SKY], rough: 0.7, reach: 3, decay: [1.1, 1, 0.9, 0.85, 0.7, 0.5], wash: -7, count: 0.16,
  },
  /** Nothing to answer. A shout on the moor is taken off your lips; much later the far slope gives back the least part of it. */
  moor: {
    wet: 0.06, music: 0.06, muffle: 20000, tone: [low(220, -3), high(5000, -1.5)], musicTone: 20000, near: 0.3,
    size: [150, 130, 60], skin: [HEDGE, SKY, TURF, SKY], rough: 0.8, reach: 3, decay: [1.6, 1.4, 1.1, 0.8, 0.5, 0.3], wash: -12, count: 0.1,
    answers: [[0.46, 0.085, 0.6], [0.63, 0.05, -0.7]],
  },
  /** Shingle, and a low cliff behind: one flat answer off the rock, and the rest goes out over the water. */
  shore: {
    wet: 0.1, music: 0.12, muffle: 20000, tone: [low(180, -2)], musicTone: 20000, near: 0.4,
    size: [70, 60, 24], skin: [HEDGE, SKY, SHINGLE, SKY], rough: 0.8, reach: 3, decay: [1.2, 1.1, 1, 0.95, 0.8, 0.55], wash: -9, count: 0.1,
    answers: [[0.155, 0.22, -0.8], [0.172, 0.12, -0.55], [0.21, 0.07, -0.9]],
  },
  /** Aboard the Quiet. The deck and the bulwarks say something back at once, close as a hand, and after them there is nothing at all. */
  sea: {
    wet: 0.12, music: 0.06, muffle: 20000, tone: [low(200, -2), bell(420, 1.5, 0.8)], musicTone: 20000, near: 0.4,
    size: [9, 3.2, 3], skin: [SKY, BOARDS, BOARDS, SKY], rough: 0.25, reach: 1.4, decay: [0.2, 0.2, 0.2, 0.18, 0.16, 0.14], wash: -16, count: 0.05,
    answers: [[0.02, 0.05, 0.8]],
  },
  /** Ten thousand stems. Sound goes in among them and is handed about, losing its edges, until it is only a softness. */
  reeds: {
    wet: 0.13, music: 0.14, muffle: 16000, tone: [high(3500, -3)], musicTone: 20000, near: 0.55,
    size: [16, 11, 5], skin: [REED, REED, WATER, SKY], rough: 1, reach: 2.5, decay: [0.55, 0.6, 0.6, 0.48, 0.3, 0.14], wash: 2,
  },
  /** Between the trunks. Nothing near, and then a great many small hard things far off, all answering at once: a wood rings, dimly, like a held breath. */
  woods: {
    wet: 0.2, music: 0.25, muffle: 20000, tone: [low(200, -1.5)], musicTone: 20000, near: 0.5,
    size: [44, 40, 18], skin: [REED, REED, ASH, SKY], rough: 1, reach: 3, decay: [0.8, 1, 1.35, 1.55, 1.3, 0.8], wash: 3, count: 0.14,
  },
  /** House fronts either side and a strip of sky: a step claps from wall to wall down the Row and goes up out of it. */
  street: {
    wet: 0.22, music: 0.25, muffle: 20000, tone: [], musicTone: 20000, near: 0.5,
    size: [70, 9, 11], skin: [HEDGE, FRONTS, BRICK, SKY], rough: 0.55, decay: [1.5, 1.4, 1.3, 1.2, 1.05, 0.8], wash: -5, count: 0.12,
  },
  /** A yard, or a ring of standing stones: walls on every side and no roof. It slaps, hard, and is over. */
  court: {
    wet: 0.26, music: 0.25, muffle: 20000, tone: [bell(700, 1)], musicTone: 20000, near: 0.5,
    size: [15, 12, 7], skin: [STONE, STONE, STONE, SKY], rough: 0.25, reach: 3, decay: [0.7, 0.72, 0.75, 0.72, 0.62, 0.48], wash: -6, count: 0.22,
  },
  /** Ledger Canal: a street with a glass roof over it and water down the middle. Wide, wet, and brighter than any street should be. */
  arcade: {
    wet: 0.32, music: 0.38, muffle: 2600, tone: [high(4000, 1)], musicTone: 20000, near: 0.45,
    size: [80, 15, 12], skin: [LOUVRES, FRONTS, WATER, PANES], rough: 0.4, decay: [1.1, 1.5, 2, 2.4, 2.5, 2],
  },
  /** The Orchard. Panes to left and right and nothing overhead: every sound runs between them, quick and bright, like a coin set spinning. */
  glass: {
    wet: 0.3, music: 0.3, muffle: 20000, tone: [low(300, -2.5), high(3800, 2)], musicTone: 20000, near: 0.55,
    size: [13, 3.6, 6], skin: [HEDGE, GLASS, TURF, SKY], rough: 0.04, reach: 1.6, decay: [0.25, 0.3, 0.45, 0.65, 0.8, 0.7], wash: -9, count: 0.55,
  },

  // ---------------------------------------------------------------- small rooms

  /** A cell, a niche, a crawlway: the walls are at your ears. Every sound arrives twice at once, hollow, and stops dead. */
  cupboard: {
    wet: 0.75, music: 0.65, muffle: 420, tone: [bell(340, 5, 1.1), hp(110), lp(6500)], musicTone: 5200, near: 1,
    size: [1.7, 1.05, 2.1], skin: [STONE, PLANK, STONE, PLANK], fill: [2, CLOTH], rough: 0.05, reach: 0.55, count: 0.045,
    notes: [[108, 0.2, 6], [166, 0.18, 6], [327, 0.14, 4]],
  },
  /** Boards all round, low overhead: a boat's cabin, the Tollhouse. Warm, boxy, a little knock in everything. */
  cabin: {
    wet: 0.5, music: 0.5, muffle: 900, tone: [bell(260, 3, 0.9), high(6000, -2)], musicTone: 12000, near: 0.85,
    size: [4.6, 3.4, 2.1], skin: [PLANK, PLANK, BOARDS, PLANK], fill: [2.2, CLOTH], rough: 0.3,
    notes: [[82, 0.35, 3], [125, 0.3, 2]],
  },
  /** A room somebody lives in: rug, curtain, books, a chair. It takes the end off everything you say. */
  parlour: {
    wet: 0.26, music: 0.35, muffle: 700, tone: [low(180, 1.5), high(5000, -2.5)], musicTone: 14000, near: 0.9,
    size: [5.2, 4.2, 2.6], skin: [PLASTER, CLOTH, RUG, PLASTER], fill: [5, CLOTH], rough: 0.7,
  },
  /** Low, wet, vaulted, and cold: the Brine-House, a drain room. A drip is a bell in here. It is small, and it goes on too long. */
  cellar: {
    wet: 0.46, music: 0.5, muffle: 380, tone: [bell(210, 2.5), bell(1500, 1.5, 0.7)], musicTone: 11000, near: 0.75,
    size: [9, 5, 2.7], skin: [WETSTONE, WETSTONE, WETSTONE, WETSTONE], rough: 0.35, decay: [1.7, 1.6, 1.4, 1.2, 0.95, 0.7],
    notes: [[64, 1.4, 2], [127, 1.3, 1]],
  },
  /** Inside the oven: a tight brick dome, the air thick and quick with heat. Everything is close, and has a low roar under it. */
  kiln: {
    wet: 0.52, music: 0.5, muffle: 520, tone: [bell(180, 4), bell(900, -2, 0.8), high(4200, -5)], musicTone: 6500, near: 0.85,
    size: [3.9, 3.7, 3.1], skin: [BRICK, BRICK, ASH, BRICK], fill: [1.5, ASH], rough: 0.2, decay: [1.1, 0.85, 0.62, 0.48, 0.34, 0.2], speed: 372, air: 3,
    notes: [[60, 1.1, 5], [97, 0.9, 4], [157, 0.7, 2]],
  },

  // ---------------------------------------------------------------- long, tall and large rooms

  /** Under-Vell. A long wet pipe of stone: the sides answer at once, the length answers for ever, and it hums on its own low notes. */
  tunnel: {
    wet: 0.42, music: 0.5, muffle: 350, tone: [bell(145, 2.5, 1), high(5500, -1.5)], musicTone: 13000, near: 0.6,
    size: [58, 2.6, 2.4], skin: [LOUVRES, WETSTONE, WETSTONE, WETSTONE], fill: [9, BRICK], rough: 0.3, count: 0.09,
    decay: [3, 2.7, 2.3, 1.9, 1.4, 0.85], notes: [[66, 2.9, 5], [71.5, 2.7, 3], [132, 2.5, 2], [143, 2.4, 0]],
  },
  /** A tower with a stair in it: narrow, and very tall. The sound goes up. A moment later the top drops it back to you. */
  stair: {
    wet: 0.36, music: 0.42, muffle: 1100, tone: [bell(500, 1.5)], musicTone: 20000, near: 0.55,
    size: [6, 5.4, 31], skin: [STONE, STONE, BOARDS, PLANK], rough: 0.35, count: 0.26, decay: [2.4, 2.5, 2.4, 2.1, 1.7, 1.1],
    answers: [[0.168, 0.3, 0.2], [0.336, 0.1, -0.2]],
  },
  /** A bell loft, with the bell in it. Whatever you do in here, the bronze has already begun, very quietly, to say it too. */
  bell: {
    wet: 0.4, music: 0.5, muffle: 2400, tone: [bell(1100, 1.5, 0.8)], musicTone: 20000, near: 0.55,
    size: [8, 7.4, 9.5], skin: [LOUVRES, LOUVRES, BOARDS, PLANK], rough: 0.3,
    // A bell's own partials (hum, prime, minor third, fifth, octave and up), on the hymn's D, each split in two so that it beats.
    notes: [
      [73.4, 4.6, 8], [146.8, 3.8, 10], [147.5, 3.8, 8], [174.6, 3.2, 9], [175.3, 3.2, 7], [220, 2.2, 5],
      [293.7, 2.8, 12], [294.8, 2.8, 9], [439, 1.6, 6], [587, 1.6, 10], [589, 1.5, 7], [881, 1, 7], [1174, 0.7, 5],
    ],
  },
  /** The Stacks. Big enough to lose the far wall, and every wall is paper: the size of it is there in how late it answers, and the answer is a hush. */
  library: {
    wet: 0.24, music: 0.35, muffle: 500, tone: [high(4500, -2.5)], musicTone: 15000, near: 0.7,
    size: [30, 13, 12], skin: [BOOKS, BOOKS, BOARDS, BOARDS], fill: [170, RUG], rough: 0.8,
  },
  /** A public room of stone with a timber roof: hard, cold, and it repeats you. */
  hall: {
    wet: 0.38, music: 0.5, muffle: 900, tone: [], musicTone: 20000, near: 0.5,
    size: [27, 13, 11], skin: [STONE, STONE, STONE, BOARDS], rough: 0.4, decay: [2.8, 3, 2.9, 2.5, 1.9, 1.2],
  },
  /** The Court of Names. (Its octaves die as St Paul's in London do, in the same proportions, held to half the time.) Tall, and never quite silent: each sound is taken up, and carried off, and set down a long way away. */
  cathedral: {
    wet: 0.46, music: 0.7, muffle: 600, tone: [low(200, 1)], musicTone: 20000, near: 0.35,
    size: [74, 27, 25], skin: [STONE, STONE, STONE, STONE], rough: 0.6, reach: 7, decay: [4.6, 4.95, 5, 4.5, 3.4, 2.1],
    // The piers of the aisle, nearer than any wall.
    answers: [[0.019, 0.15, 0.5], [0.031, 0.13, -0.7], [0.044, 0.11, 0.35]],
  },
  /** The same, half full of the sea. The roof has come down close, the floor is a mirror that will not lie still, and it all shines and slides. */
  drowned: {
    wet: 0.5, music: 0.7, muffle: 450, tone: [bell(320, 2), high(3500, 1.5)], musicTone: 20000, near: 0.45,
    size: [52, 22, 9], skin: [WETSTONE, WETSTONE, WATER, WETSTONE], rough: 0.25, reach: 4, decay: [2.7, 3, 3.3, 3.6, 3.4, 2.7], lap: 0.8,
  },
  /** Old Lethe. For a moment you think nothing came back. Then the dark does, all of it, from very far down. */
  vast: {
    wet: 0.4, music: 0.7, muffle: 300, tone: [low(200, 1.5), high(5500, -1.5)], musicTone: 20000, near: 0.3,
    size: [170, 78, 52], skin: [STONE, STONE, STONE, STONE], rough: 0.9, reach: 9, decay: [5, 5, 4.6, 3.7, 2.3, 1.2],
  },

  // ---------------------------------------------------------------- not rooms

  /** Down the rope. Sound is four times as fast, comes from no direction, and has no edges: a pressure, and your own blood. */
  underwater: {
    wet: 0.45, music: 0.6, muffle: 240, tone: [lp(620, 0.7), low(140, 2.5)], musicTone: 850, near: 0.8,
    size: [46, 40, 15], skin: [ASH, ASH, SHINGLE, WATER], rough: 1, reach: 2, speed: 1480, decay: [2.4, 2, 1.3, 0.7, 0.34, 0.16],
    notes: [[49, 2, 6]],
  },
  /** Past the end of what was sung. A sound stops as if it had been cut out of the page. Then, when you have stopped listening for it, it comes. */
  void: {
    wet: 0.3, music: 0.35, muffle: 20000, tone: [low(250, -4), high(6000, 1)], musicTone: 20000, near: 0.95,
    size: [200, 200, 100], skin: [SKY, SKY, SKY, SKY], rough: 1, decay: [3.2, 3.4, 3.4, 3, 2.2, 1.3], late: [0.55, 0.45],
  },
};

// ------------------------------------------------------------------ which room a place is

/**
 * The street the company is walking (walk.ts StreetId), and how far along it they are. `drowned`: the sea has it (Act III's
 * Registry and Stacks, the Court in the scene where it is under water). `caged`: Sera under the hood in the Lantern Room.
 */
export function streetRoom(street: string, x: number, at: { drowned?: boolean; caged?: boolean } = {}): Room {
  switch (street) {
    case 'court': return at.drowned ? 'drowned' : 'cathedral';
    case 'nave': case 'loft': return 'cathedral';
    case 'undercroft': case 'cellars': return 'cellar';
    case 'tower': return x >= 220 ? 'bell' : 'stair';
    case 'evertower': return x >= 190 ? 'bell' : 'stair';
    case 'lanternroom': return at.caged ? 'cupboard' : 'stair';
    case 'registry': case 'stacks': return at.drowned ? 'drowned' : 'library';
    case 'tollhouse': return 'cabin';
    case 'canal': return 'arcade';
    case 'orchard': case 'motherpane': return 'glass';
    case 'reedways': return 'reeds';
    case 'kilnhold': case 'parish': case 'ring': return 'court';
    case 'moor': case 'pans': return 'moor';
    case 'still': return 'open';
    case 'steps': case 'kilnisle': case 'shoal': case 'shards': case 'delta': return 'shore';
    case 'inksea': return 'sea';
    case 'deep': return 'underwater';
    case 'edge': return 'void';
    default: return 'street'; // the Row, the Oil Market, the Bell Towns
  }
}

const TERRAIN: Record<string, Room> = {
  street: 'street', canal: 'street', quay: 'shore', river: 'shore', shore: 'shore', island: 'shore', cathedral: 'cathedral', tower: 'stair',
  marsh: 'reeds', stilts: 'reeds', moor: 'moor', saltpan: 'moor', brine: 'moor', hill: 'moor', stones: 'court', hamlet: 'court', kiln: 'court',
  orchard: 'glass', reef: 'glass', glasscanal: 'arcade', stacks: 'arcade', belltower: 'open', fields: 'open', road: 'open', woods: 'woods',
  sea: 'sea', shallows: 'sea', inksea: 'sea', edge: 'void',
};
/** The story's places that a fight is inside of. (On the road they are only walked past.) */
const INSIDE: Record<string, Room> = {
  hall: 'hall', tollhouse: 'cabin', clock: 'bell', court: 'cathedral', choir: 'cathedral', stacks: 'library', lanternroom: 'stair', everbell: 'bell',
  brinehouses: 'cellar', greatkiln: 'kiln',
};
/** A cell of the world (world.ts): as it is crossed on the road, or, `inside`, as it is fought in. From Act III the sea is in the low places. */
export function cellRoom(cell: { terrain: string; landmark?: string }, act = 1, inside = false): Room {
  const lm = cell.landmark ?? '';
  if (inside && INSIDE[lm]) return act >= 3 && (lm === 'hall' || lm === 'stacks' || lm === 'lanternroom') ? 'drowned' : INSIDE[lm];
  if (lm === 'steps' || lm === 'bridge') return act >= 3 ? 'sea' : 'shore';
  return TERRAIN[cell.terrain] ?? 'open';
}

/** Under-Vell, by the part of it (explore.ts zoneOf). */
export function underRoom(zone: string): Room {
  return zone === 'THE STAIR' || zone === 'THE LETTING DRAIN' ? 'cellar' : zone === "TOBIN'S ROOM" ? 'parlour' : zone === 'THE CISTERN' ? 'drowned' : 'tunnel';
}

// ------------------------------------------------------------------ building an echo

/** Octaves: 125 Hz to 16 kHz. The skins say six; the top two are read on from the last. */
const N = 8;
/** What ordinary air takes from each octave, per metre (energy). */
const AIR = [0.0001, 0.0003, 0.0006, 0.001, 0.0019, 0.0058, 0.02, 0.055];
/** The longest echo there is, in seconds. */
const LONGEST = 5;
/** A half-band filter's odd taps: what halves and doubles the rate. */
const H0 = 0.6223, H1 = -0.1706, H2 = 0.0654, H3 = -0.0171;

const eight = (s: Skin): number[] => [...s, Math.min(1, s[5] * 1.05), Math.min(1, s[5] * 1.15)];

function seedOf(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h | 0 || 1;
}

/** What the numbers of a room come to: its size, how long each octave lasts, how long the echo is. For the desk, and for tests. */
export function measureRoom(room: Room): { volume: number; t60: number[]; box: number[]; seconds: number; mix: number } {
  const r = ROOMS[room];
  const [L, B, H] = r.size;
  const c = r.speed ?? 343;
  const V = L * B * H;
  const faces: Array<[number, Skin]> = [[2 * B * H, r.skin[0]], [2 * L * H, r.skin[1]], [L * B, r.skin[2]], [L * B, r.skin[3]]];
  const S = faces.reduce((a, f) => a + f[0], 0);
  const t60: number[] = [];
  const box: number[] = [];
  for (let k = 0; k < N; k++) {
    let a = 0;
    for (const [s, skin] of faces) a += s * eight(skin)[k];
    const mean = Math.min(0.99, a / S);
    const taken = -S * Math.log(1 - mean) + (r.fill ? r.fill[0] * eight(r.fill[1])[k] : 0) + 4 * AIR[k] * (r.air ?? 1) * V;
    box.push((55.26 * V) / (c * taken));
    t60.push(Math.min(LONGEST, !r.decay ? box[k] : k < 6 ? r.decay[k] : r.decay[5] * (k === 6 ? 0.55 : 0.3)));
  }
  // The echoes can be counted until there are about two thousand a second; from there they are a wash.
  const mix = r.late ? 0 : r.count ?? Math.max(0.025, Math.min(1.1, Math.sqrt((2000 * V) / (4 * Math.PI * c * c * c))));
  const notes = Math.max(0, ...(r.notes ?? []).map((n) => n[1] * 0.8));
  const start = r.late ? r.late[0] + r.late[1] : 0;
  const seconds = Math.min(LONGEST, Math.max(start + Math.max(...t60), notes, mix + 0.02));
  return { volume: V, t60, box, seconds, mix };
}

/** Doubles the rate of `x` into out[a..b): the samples there were, and the ones between them. */
function doubled(x: Float32Array, out: Float32Array, a: number, b: number): void {
  // x has 4 spare samples in front and at the end (see `room for the filters` below).
  for (let i = a & ~1; i < b; i += 2) {
    const j = (i >> 1) + 4;
    out[i + 4] = x[j];
    out[i + 5] = H0 * (x[j] + x[j + 1]) + H1 * (x[j - 1] + x[j + 2]) + H2 * (x[j - 2] + x[j + 3]) + H3 * (x[j - 3] + x[j + 4]);
  }
}

// The loops that do the work are small functions of their own, each given a stretch at a time: a browser learns to run those
// fast within the first few calls, and a room is only ever built once.

/** The dice of the wash: a new seed after filling out[a..b) with noise under a level going from e0 by de a step. */
function rain(seed: number, out: Float32Array, a: number, b: number, e0: number, de: number, base: Float32Array | null, alike: number, apart: number, keep: Float32Array | null): number {
  let q = seed;
  let e = e0;
  for (let j = a; j < b; j++) {
    q ^= q << 13;
    q ^= q >>> 17;
    q ^= q << 5;
    let v = q * 4.656612873e-10;
    if (keep !== null) keep[j] = v;
    if (base !== null) v = v * apart + base[j] * alike;
    out[j + 8] = v * e;
    e += de;
  }
  return q;
}

/** Adds the upper half of what w's rate can hold to y: one octave, and nothing under it. */
function topOctave(w: Float32Array, y: Float32Array, a: number, b: number): void {
  for (let j = a; j < b; j++) {
    const p = j + 8;
    y[j + 4] += 0.5 * (w[p] - H0 * (w[p - 1] + w[p + 1]) - H1 * (w[p - 3] + w[p + 3]) - H2 * (w[p - 5] + w[p + 5]) - H3 * (w[p - 7] + w[p + 7]));
  }
}

/** Everything under the first octave, but for what is too low to be a sound. */
function bottom(w: Float32Array, y: Float32Array, a: number, b: number, block: number): void {
  let dc = 0, dc2 = 0;
  for (let j = a; j < b; j++) {
    let v = w[j + 8];
    dc += block * (v - dc);
    v -= dc;
    dc2 += block * (v - dc2);
    y[j + 4] += v - dc2;
  }
}

/**
 * The counted echoes, their octaves joined: low ones first, each let through only below where the next begins.
 * m holds the filters between one stretch and the next.
 */
function join(e: Float32Array, f: Float32Array, a: number, b: number, ease: Float64Array, block: number, m: Float64Array): void {
  const e0 = ease[0], e1 = ease[1], e2 = ease[2], e3 = ease[3], e4 = ease[4], e5 = ease[5], e6 = ease[6];
  let a0 = m[0], a1 = m[1], a2 = m[2], a3 = m[3], a4 = m[4], a5 = m[5], a6 = m[6], dc = m[7], dc2 = m[8];
  for (let i = a, o = a * N; i < b; i++, o += N) {
    a0 += e0 * (e[o] - a0);
    a1 += e1 * (a0 + e[o + 1] - a1);
    a2 += e2 * (a1 + e[o + 2] - a2);
    a3 += e3 * (a2 + e[o + 3] - a3);
    a4 += e4 * (a3 + e[o + 4] - a4);
    a5 += e5 * (a4 + e[o + 5] - a5);
    a6 += e6 * (a5 + e[o + 6] - a6);
    // A real room has no echo under its lowest note, only pressure: take that away, and with it any click at the end.
    let v = a6 + e[o + 7];
    dc += block * (v - dc);
    v -= dc;
    dc2 += block * (v - dc2);
    f[i] = v - dc2;
  }
  m[0] = a0; m[1] = a1; m[2] = a2; m[3] = a3; m[4] = a4; m[5] = a5; m[6] = a6; m[7] = dc; m[8] = dc2;
}

/** One of the notes a place sings: a rise, a ring, an end. (u, v) is where it starts, (cs, sn) a sample's turn and loss. */
function sing(y: Float32Array, m: number, rise: number, drop: number, u: number, v: number, cs: number, sn: number): void {
  for (let i = 0; i < m; i++) {
    const g = i < rise ? 0.5 - 0.5 * Math.cos((Math.PI * i) / rise) : i > m - drop ? (m - i) / drop : 1;
    y[i + 4] += u * g;
    const q = u * cs - v * sn;
    v = u * sn + v * cs;
    u = q;
  }
}

/** Loudness, near enough as an ear has it for the sounds a game makes: little under 70 Hz, and falling off above a few thousand. */
function heardIn(y: Float32Array, a: number, b: number, hpA: number, lpA: number, m: Float64Array): void {
  let h = m[0], l = m[1], sum = m[2];
  for (let i = a; i < b; i++) {
    const v = y[i];
    h += hpA * (v - h);
    const w = v - h;
    l += lpA * (w - l);
    const q = l + 0.3 * (w - l);
    sum += q * q;
  }
  m[0] = h; m[1] = l; m[2] = sum;
}

/** The last few hundredths go out quietly under the wash, and what little push is left over is spread out and taken away. */
function settled(f: Float32Array, tail: number): void {
  const n = f.length;
  let push = 0;
  for (let i = 0; i < tail; i++) f[n - 1 - i] *= i / tail;
  for (let i = 0; i < n; i++) push += f[i];
  push /= n / 2;
  const turn = (2 * Math.PI) / n;
  for (let i = 0; i < n; i++) f[i] -= push * (0.5 - 0.5 * Math.cos(turn * i));
}

function laid(f: Float32Array, y: Float32Array, n: number): void {
  for (let i = 0; i < n; i++) y[i + 4] += f[i];
}

/** An answer from a long way off, at sample `from`: dull, and come apart on the way. Hands back the dice. */
function answer(seed: number, y: Float32Array, t: number, from: number, level: number, len: number, fs: number): number {
  const wide = Math.ceil((0.004 + t * 0.03) * fs);
  const dull = 1 - Math.exp((-2 * Math.PI * (700 / (0.1 + t))) / fs);
  const burst = new Float32Array(wide);
  let q = seed;
  let l1 = 0, l2 = 0, dc = 0, sum = 0, push = 0;
  for (let i = 0; i < wide; i++) {
    const x = i / wide;
    q ^= q << 13;
    q ^= q >>> 17;
    q ^= q << 5;
    l1 += dull * (q * 4.656612873e-10 * Math.sin(Math.PI * x) * Math.exp(-3 * x) - l1);
    l2 += dull * (l1 - l2);
    dc += (l2 - dc) * 0.012;
    burst[i] = (l2 - dc) * Math.min(1, (1 - x) * 8);
    push += burst[i];
  }
  push /= wide / 2;
  for (let i = 0; i < wide; i++) {
    burst[i] -= push * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / wide));
    sum += burst[i] * burst[i];
  }
  const g = level / Math.sqrt(sum || 1);
  for (let i = 0; i < wide && from + i < len; i++) y[from + i + 4] += burst[i] * g;
  return q;
}

function copied(y: Float32Array, d: Float32Array, a: number, b: number, gain: number): void {
  for (let i = a; i < b; i++) d[i] = y[i + 4] * gain;
}

/**
 * The echo of a room, built a step at a time: each `next()` is a millisecond or two of work, so that walking through a
 * door never drops a frame. The buffer is what it returns.
 */
export function* impulseSteps(ctx: BaseAudioContext, room: Room): Generator<void, AudioBuffer, void> {
  const r = ROOMS[room];
  const fs = ctx.sampleRate;
  const c = r.speed ?? 343;
  const { volume: V, t60, box, seconds, mix } = measureRoom(room);
  const len = Math.ceil(seconds * fs);
  const out = ctx.createBuffer(2, len, fs);
  let dice = seedOf(room);
  const rnd = (): number => {
    dice ^= dice << 13;
    dice ^= dice >>> 17;
    dice ^= dice << 5;
    return (dice >>> 0) / 4294967296;
  };

  // ---- 1. The echoes that can be counted, one by one, each put down in eight octaves.
  const [L, B, H] = r.size;
  const reach = r.reach ?? Math.max(0.5, Math.min(5, 0.33 * Math.min(L, B)));
  // Not in the middle of anything: a listener on a line of symmetry hears every echo twice at once.
  const ear = [L * 0.43, B * 0.46, Math.min(1.6, H * 0.62)];
  const src = [Math.min(L * 0.94, ear[0] + reach * 0.94), ear[1] + Math.min(reach * 0.3, B * 0.21), Math.min(1.1, H * 0.45)];
  const direct = Math.hypot(src[0] - ear[0], src[1] - ear[1], src[2] - ear[2]);
  const nE = Math.min(len, Math.ceil(mix * fs) + Math.ceil(0.02 * fs));
  const heard = mix * c + direct;
  const bandsOf = r.skin.map((s) => eight(s).map((v) => Math.sqrt(1 - Math.min(0.9999, v))));
  const filled = r.fill ? eight(r.fill[1]) : null;
  const sink = AIR.map((m, k) => 0.5 * m * (r.air ?? 1) + (filled ? (r.fill![0] * filled[k]) / (8 * V) : 0) + (r.decay ? Math.max(0, (6.9 / c) * (1 / t60[k] - 1 / box[k])) : 0));
  /** Mirror images along one axis: how far off, and what has been lost in each octave on the way. */
  const images = (size: number, s: number, e: number, near: number[], far: number[]): Array<{ d: number; hits: number; g: number[] }> => {
    const list: Array<{ d: number; hits: number; g: number[] }> = [];
    const most = Math.ceil(heard / (2 * size)) + 1;
    for (let n = -most; n <= most; n++)
      for (let q = 0; q < 2; q++) {
        const d = (q ? -s : s) + 2 * n * size - e;
        if (Math.abs(d) > heard) continue;
        const a = Math.abs(n - q);
        const b = Math.abs(n);
        const g = near.map((v, k) => Math.pow(v, a) * Math.pow(far[k], b));
        if (g[2] + g[4] > 0.004) list.push({ d, hits: a + b, g });
      }
    return list;
  };
  const xs = images(L, src[0], ear[0], bandsOf[0], bandsOf[0]);
  const ys = images(B, src[1], ear[1], bandsOf[1], bandsOf[1]);
  const zs = images(H, src[2], ear[2], bandsOf[2], bandsOf[3]);
  // Interleaved by octave: what each octave has more of than the one above it (see the joining, below).
  const early = [new Float32Array(nE * N), new Float32Array(nE * N)];
  const g8 = new Float64Array(N);
  let energy = 0;
  const put = (e: Float32Array, at: number, amp: number): void => {
    const i = Math.round(at);
    if (i < 0 || i >= nE) return;
    const o = i * N;
    for (let k = 0; k < N; k++) e[o + k] += amp * (g8[k] - (k + 1 < N ? g8[k + 1] : 0));
  };
  const ground = 0.15 * Math.min(1, (10 / H) ** 2);
  /** One echo at both ears: `side` is where it comes from. A rough room breaks it into several. */
  const land = (t: number, amp: number, side: number, hits: number, lag: number): void => {
    // The last of the count gives way to the wash.
    const k = (t - 0.6 * mix) / (0.4 * mix);
    const w = amp * (k > 0 ? Math.cos(Math.min(1, k) * Math.PI * 0.5) : 1);
    const parts = Math.min(6, Math.round(r.rough * hits * 1.6));
    const whole = parts ? Math.sqrt(1 - Math.min(0.85, r.rough * 0.3 * hits)) : 1;
    const bit = parts ? Math.sqrt((1 - whole * whole) / parts) : 0;
    energy += w * w * g8[3] * g8[3];
    for (let ch = 0; ch < 2; ch++) {
      const s = ch ? side : -side;
      const a = w * (1 + 0.42 * s);
      const at = (t - s * lag) * fs;
      put(early[ch], at, a * whole);
      for (let p = 0; p < parts; p++) put(early[ch], at + rnd() * rnd() * (0.0016 + 0.0014 * hits) * fs, rnd() < 0.5 ? a * bit : -a * bit);
    }
  };
  if (!r.late) {
    let work = 0;
    for (const x of xs)
      for (const y of ys) {
        const xy = x.d * x.d + y.d * y.d;
        if (xy > heard * heard) continue;
        const gxy = x.g[3] * y.g[3];
        if (gxy < 0.002) continue;
        for (const z of zs) {
          const hits = x.hits + y.hits + z.hits;
          if (!hits) continue;
          // Walls are not quite where a ruler puts them; in a rough room less and less so with every one it touches.
          const d = Math.sqrt(xy + z.d * z.d) + r.rough * hits * 0.25 * (rnd() - 0.5);
          if (d >= heard || d <= direct) continue;
          // (The ground right under a sound is in the recording of it already: only a little of that one echo is given twice.)
          const amp = (direct / d) * (hits === 1 && z.hits === 1 && z.d < 0 ? ground : 1);
          if (gxy * z.g[3] * amp < 0.0006) continue;
          for (let k = 0; k < N; k++) g8[k] = x.g[k] * y.g[k] * z.g[k] * Math.exp(-sink[k] * d);
          land((d - direct) / c, amp, y.d / d, hits, 0.00026);
        }
        if ((work += zs.length) > 1500) {
          work = 0;
          yield;
        }
      }
  }
  yield;

  // ---- 2. Joining the octaves: low ones first, each let through only the part of the band that is below the next.
  const first = [new Float32Array(nE), new Float32Array(nE)];
  const ease = new Float64Array(N - 1);
  for (let k = 0; k < N - 1; k++) ease[k] = 1 - Math.exp((-2 * Math.PI * 177 * 2 ** k) / fs);
  for (let ch = 0; ch < 2; ch++) {
    const e = early[ch];
    const f = first[ch];
    const block = 1 - Math.exp((-2 * Math.PI * 38) / fs);
    const held = new Float64Array(9);
    for (let a = 0; a < nE; a += 6000) {
      join(e, f, a, Math.min(nE, a + 6000), ease, block, held);
      yield;
    }
    settled(f, Math.min(nE, Math.ceil(0.012 * fs)));
    yield;
  }

  // ---- 3. The wash: noise, an octave at a time from the bottom, each at the lowest rate that will hold it.
  // The images' own level goes on: 4 pi c / V of energy a second, dying.
  const wash = direct * Math.sqrt((4 * Math.PI * c) / (V * fs)) * 10 ** ((r.wash ?? 0) / 20) * Math.sqrt(3);
  const on = r.late ? r.late[0] : 0;
  energy += ((wash * wash) / 3) * fs * (t60[3] / 13.8) * Math.pow(10, (-6 * mix) / t60[3]);
  const start = direct / c;
  /** How loud an octave of the wash is at a moment. */
  const loud = (k: number, t: number, last: number, ch: number): number => {
    if (t >= last) return 0;
    let v = Math.pow(10, (-3 * (t - on + start)) / t60[k]);
    if (r.late) v *= t < on ? 0 : 1 - Math.exp((-3 * (t - on)) / r.late[1]);
    else {
      const w = (t - 0.6 * mix) / (0.4 * mix);
      if (w < 1) v *= w <= 0 ? 0 : Math.sin(w * Math.PI * 0.5);
    }
    // Sliding light: slow, and never the same at both ears.
    if (r.lap) v *= 1 + r.lap * 0.5 * Math.sin(2 * Math.PI * (0.55 + k * 0.23) * t + k * 1.9 + ch * 2.1) * Math.min(1, t * 2);
    const left = (last - t) / (0.12 * last);
    return left < 1 ? v * left : v;
  };
  const spare: Float32Array[] = [];
  let joined: Float32Array[] = [];
  const NOTES_AT = 4;
  for (let k = 0; k < N; k++) {
    // k is the octave, 0 the lowest; its rate is the full one halved N-1-k times. Four samples more, fore and aft: room for the filters.
    const down = N - 1 - k;
    const rate = fs / 2 ** down;
    const n = (Math.ceil(len / 2 ** down) + 2) & ~1;
    const last = Math.min(seconds, on + (r.late ? r.late[1] : 0) + t60[k]);
    const nw = Math.min(n, Math.ceil(last * rate));
    const amp = wash * Math.pow(2, -down / 2);
    // The lowest octaves reach both ears nearly together, as they do in life.
    const alike = k < 1 ? 0.8 : k < 2 ? 0.6 : k < 3 ? 0.3 : 0;
    const apart = Math.sqrt(1 - alike * alike);
    const next: Float32Array[] = [];
    const both = alike ? new Float32Array(nw + 8) : null;
    for (let ch = 0; ch < 2; ch++) {
      const y = new Float32Array(n + 10);
      const step = 24576;
      if (k > 0) {
        for (let a = 0; a < n; a += step) {
          doubled(joined[ch], y, a, Math.min(n, a + step));
          if (n > step) yield;
        }
      }
      const w = spare[ch] ?? (spare[ch] = new Float32Array(Math.ceil(len) + 32));
      const base = ch ? both : null;
      const common = ch ? null : both;
      const BLOCK = 32;
      const from = Math.max(0, Math.floor((r.late ? on : 0.6 * mix) * rate) & ~(BLOCK - 1));
      let e0 = loud(k, from / rate, last, ch) * amp;
      w.fill(0, from, from + 8);
      for (let i = from; i < nw; i += BLOCK) {
        const e1 = loud(k, (i + BLOCK) / rate, last, ch) * amp;
        const de = (e1 - e0) / BLOCK;
        dice = rain(dice, w, i, Math.min(nw, i + BLOCK), e0, de, base, alike, apart, common);
        e0 = e1;
        if (nw > step && (i & 16383) === 0) yield;
      }
      if (nw > from) {
        w.fill(0, nw + 8, nw + 16);
        if (from === 0) w.fill(0, 0, 8);
        if (k === 0) {
          // The bottom of it all: everything below the first octave, but for what is too low to be a sound.
          bottom(w, y, from, nw, 1 - Math.exp((-2 * Math.PI * 38) / rate));
        } else {
          // Its own octave only: the upper half of what this rate can hold.
          for (let a = from; a < nw; a += step) {
            topOctave(w, y, a, Math.min(nw, a + step));
            if (nw > step) yield;
          }
        }
      }
      if (k === NOTES_AT && r.notes) {
        for (const [f, t, db] of r.notes) {
          // A note `db` over what the rest of the echo holds in its octave: it swells a moment as walls and bronze do, then dies.
          const tau = t / 6.91;
          const a0 = Math.sqrt((energy * ((1.41 * f) / fs) * 10 ** (db / 10) * 4) / (tau * fs));
          const turn = (2 * Math.PI * f) / rate;
          const keep = Math.exp(-1 / (tau * rate));
          const cs = Math.cos(turn) * keep;
          const sn = Math.sin(turn) * keep;
          const phase = rnd() * 6.283;
          const m = Math.min(n, Math.ceil(t * rate));
          sing(y, m, Math.min(m >> 2, Math.ceil((2.5 / f) * rate)), Math.ceil(m * 0.15), Math.cos(phase) * a0, Math.sin(phase) * a0, cs, sn);
        }
      }
      next[ch] = y;
      if (nw > 4096) yield;
    }
    joined = next;
  }

  // ---- 4. The two together, the far answers, and one loudness for every room.
  for (let ch = 0; ch < 2; ch++) {
    const y = joined[ch];
    const f = first[ch];
    laid(f, y, nE);
    for (const [t, level, side] of r.answers ?? []) {
      const a = level * (1 + 0.5 * (ch ? side : -side));
      dice = answer(dice, y, t, Math.round((t + side * (ch ? -0.0003 : 0.0003)) * fs), a, len, fs);
    }
  }
  yield;
  const heed = new Float64Array(3);
  const n = Math.min(len, Math.ceil((1.3 + on) * fs));
  const hpA = 1 - Math.exp((-2 * Math.PI * 70) / fs);
  const lpA = 1 - Math.exp((-2 * Math.PI * 900) / fs);
  for (let ch = 0; ch < 2; ch++) {
    heed[0] = heed[1] = 0;
    for (let a = 4; a < n + 4; a += 16384) heardIn(joined[ch], a, Math.min(n + 4, a + 16384), hpA, lpA, heed);
    yield;
  }
  // (1: white noise through the same ear, so that a single perfect echo would come back at exactly what was sent.)
  const gain = Math.sqrt((2 * oneClick(hpA, lpA)) / Math.max(1e-12, heed[2]));
  const fade = Math.min(len >> 2, Math.ceil(0.01 * fs));
  for (let ch = 0; ch < 2; ch++) {
    const y = joined[ch];
    const d = out.getChannelData(ch);
    for (let a = 0; a < len; a += 32768) {
      copied(y, d, a, Math.min(len, a + 32768), gain);
      if (len > 65536) yield;
    }
    for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    yield;
  }
  return out;
}

/** What the same ear lets through of a single click: the energy of one perfect echo. */
function oneClick(hpA: number, lpA: number): number {
  const m = new Float64Array(3);
  const click = new Float32Array(4000);
  click[0] = 1;
  heardIn(click, 0, 4000, hpA, lpA, m);
  return m[2];
}

/** The echo of a room, all at once. */
export function buildImpulse(ctx: BaseAudioContext, room: Room): AudioBuffer {
  const steps = impulseSteps(ctx, room);
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}

const built = new WeakMap<BaseAudioContext, Map<Room, Promise<AudioBuffer>>>();
/** The echo of a room, built a little at a time between frames and then kept. Ask for the rooms next door before the door opens. */
export function roomImpulse(ctx: BaseAudioContext, room: Room, slice = 3): Promise<AudioBuffer> {
  let kept = built.get(ctx);
  if (!kept) built.set(ctx, (kept = new Map()));
  let p = kept.get(room);
  if (!p) {
    p = new Promise((done, fail) => {
      const steps = impulseSteps(ctx, room);
      const some = (): void => {
        try {
          const until = performance.now() + slice;
          do {
            const s = steps.next();
            if (s.done) return done(s.value);
          } while (performance.now() < until);
          setTimeout(some, 0);
        } catch (e) {
          fail(e);
        }
      };
      setTimeout(some, 0);
    });
    kept.set(room, p);
  }
  return p;
}

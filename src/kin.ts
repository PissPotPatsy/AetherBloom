import { Element, FOES, Stats, StatusKind, UnitDef } from './data';
import { EMPTY, Fine, Paint, thick } from './fine';
import type { DeathKind } from './fine';
import { NAMES } from './ledger';
import { INK } from './render';
import { DARK_BORN, FOE_NAMES } from './tactics';
import type { Region } from './world';

/**
 * The bestiary: every creature of the world beyond the six drawn by hand, each built from a body plan
 * (a person, a beast, a flyer, a crawler, a heap, a golem, a crab, a boat) with its own look, features,
 * moves, tell and death. The plans are painted in fine print at any size, and move in every pose.
 */

export type Plan = 'folk' | 'beast' | 'flyer' | 'crawler' | 'heap' | 'golem' | 'crab' | 'boat';
export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen';

export interface Look {
  /** Lit edge, body, shaded edge, accent (eyes, flame, glints). */
  lit: number;
  body: number;
  shade: number;
  accent: number;
}

export interface Move {
  name: string;
  kind: 'phys' | 'mag' | 'status' | 'heal' | 'buff';
  element: Element;
  power: number;
  target: 'one' | 'all' | 'self' | 'allies';
  status?: StatusKind;
  turns?: number;
  weight: number;
  /** Something beyond the numbers: forget a skill, snuff the lantern, call another, steal from the pack, pull under. */
  special?: 'forget' | 'snuff' | 'call' | 'steal' | 'pull' | 'unmake';
}

export interface KinDef {
  id: string;
  name: string;
  short: string;
  role: string;
  regions: Array<Region | 'under'>;
  plan: Plan;
  look: Look;
  /** Features drawn on the plan. */
  f: string[];
  size: number;
  /** 1 (Vell) to 4 (after the Flood): how hard it hits. */
  tier: number;
  stats: [number, number, number, number, number, number];
  aff: Partial<Record<Element, number>>;
  moves: Move[];
  death: DeathKind;
  /** What it does before it acts, said once in the field notes. */
  tell: string;
  /** Who it was, if it was someone: names that can be read off it and said back. */
  names?: Array<[string, string, string]>;
  /** Flies or floats: stands higher on the field. */
  hover?: boolean;
}

// ------------------------------------------------------------------ the creatures

const L = (lit: number, body: number, shade: number, accent: number): Look => ({ lit, body, shade, accent });
const hit = (name: string, power: number, weight = 3, element: Element = 'none'): Move => ({ name, kind: 'phys', element, power, target: 'one', weight });
const spell = (name: string, element: Element, power: number, weight = 2, target: 'one' | 'all' = 'one'): Move => ({ name, kind: 'mag', element, power, target, weight });
const hex = (name: string, status: StatusKind, turns: number, weight = 1, target: 'one' | 'all' = 'one', element: Element = 'umbral'): Move => ({ name, kind: 'status', element, power: 0, target, status, turns, weight });

export const KIN: Record<string, KinDef> = {
  // Vell, drowning.
  smoothface: {
    id: 'smoothface', name: 'Smoothface', short: 'SMOOTH', role: 'A citizen whose name went out with their lamp', regions: ['vell'], plan: 'folk',
    look: L(INK.bone, INK.dust, INK.slate, INK.rose), f: ['smooth', 'apron', 'mouth'], size: 0.95, tier: 1,
    stats: [179, 69, 12, 35, 10, 14], aff: { radiant: 1.6, umbral: 0.55 }, death: 'melt',
    moves: [hit('Reaches', 6, 3), { ...hex('Says Your Name Wrong', 'slow', 2, 1), special: 'unmake' }],
    tell: 'Its mouth works at a name that is not there.',
    names: [['kin_mabry', 'Hollis Mabry', 'The baker, who still wears the apron. He used to leave the end of the loaf on the step for the ferry children.'], ['kin_dunne', 'Ada Dunne', 'Washed the Court steps every morning for forty years and never once went in.']],
  },
  lampmoth: {
    id: 'lampmoth', name: 'Lamp-moth', short: 'MOTH', role: 'Drawn to held names', regions: ['vell', 'under'], plan: 'flyer',
    look: L(INK.paper, INK.bone, INK.dust, INK.gold), f: ['moth'], size: 1, tier: 1, hover: true,
    stats: [237, 44, 8, 44, 10, 30], aff: { radiant: 2, ember: 1.4 }, death: 'unravel',
    moves: [hit('Batters the Light', 4, 2), { ...spell('Dust of Wings', 'umbral', 6, 2), special: 'snuff' }],
    tell: 'It circles the lantern, closer each time.',
  },
  gutterlost: {
    id: 'gutterlost', name: 'Gutterlost', short: 'GUTTER', role: 'Names washed into the drains', regions: ['vell', 'under'], plan: 'crawler',
    look: L(INK.frost, INK.dust, INK.slate, INK.paper), f: ['letters', 'wet'], size: 1, tier: 1,
    stats: [159, 79, 10, 79, 14, 18], aff: { radiant: 1.4, frost: 0.55, ember: 1.3 }, death: 'unravel',
    moves: [hit('Wet Grip', 5, 3), hex('Silt in the Mouth', 'silence', 2, 1)],
    tell: 'The letters rear up out of the water and spell nothing.',
  },
  bellhound: {
    id: 'bellhound', name: 'Outrunner', short: 'RUNNER', role: 'A small Sentry that runs ahead of the others', regions: ['vell', 'bellwold'], plan: 'beast',
    look: L(INK.gold, INK.brass, INK.plum, INK.bone), f: ['bellhead'], size: 0.85, tier: 1,
    stats: [162, 26, 16, 0, 12, 28], aff: { storm: 1.6, umbral: 0.55 }, death: 'shatter',
    moves: [hit('Snaps', 6, 3), { ...hex('Tolls for the Pack', 'haste', 2, 1, 'one'), kind: 'buff', target: 'allies', special: 'call' }],
    tell: 'It plants its feet and its bell swings back.',
  },
  shadecutter: {
    id: 'shadecutter', name: 'Shade-cutter', short: 'CUTTER', role: "A lampwright's apprentice gone to wick", regions: ['vell'], plan: 'folk',
    look: L(INK.lilac, INK.dust, INK.slate, INK.ember), f: ['wickhead', 'knife', 'apron'], size: 0.85, tier: 1,
    stats: [237, 38, 12, 19, 12, 24], aff: { radiant: 1.6, ember: 0, umbral: 0.55 }, death: 'melt',
    moves: [hit('Cuts a Letter', 8, 3), { ...spell('Cuts Your Name', 'umbral', 7, 1), special: 'unmake' }],
    tell: 'The knife comes up to a shade that is not there.',
    names: [['kin_pell', 'Ned Pell', 'Fourteen. Mother Aubel’s apprentice for a year; his own name was the next shade on the bench.'], ['kin_orrin', 'Jory Orrin', 'Cut the Row’s house-numbers, and no names at all. He said numbers were steadier.']],
  },

  // Old Lethe, under Under-Vell.
  kept: {
    id: 'kept', name: 'The Kept', short: 'KEPT', role: 'A soft shape of Lethe, hardened under held names', regions: ['under'], plan: 'folk',
    look: L(INK.dust, INK.slate, INK.panel, INK.gold), f: ['letters', 'hood'], size: 1.1, tier: 2,
    stats: [349, 84, 24, 56, 20, 10], aff: { radiant: 1.8, umbral: 0.45, frost: 0.8 }, death: 'unravel',
    moves: [hit('Falls on You', 9, 3), { ...hex('The Weight of Names', 'slow', 2, 1, 'all'), special: 'forget' }],
    tell: 'The letters crusted on it shift, and it leans, and keeps leaning.',
  },

  // Under-Vell.
  lineleech: {
    id: 'lineleech', name: 'Line-leech', short: 'LEECH', role: 'Drinks oil and memory', regions: ['under'], plan: 'crawler',
    look: L(INK.rose, INK.plum, INK.panel, INK.ember), f: ['leech'], size: 1, tier: 1,
    stats: [279, 63, 14, 56, 12, 12], aff: { radiant: 1.4, ember: 1.6, umbral: 0.55 }, death: 'melt',
    moves: [{ ...hit('Latches On', 7, 2), special: 'forget' }, { ...spell('Drinks the Oil', 'umbral', 4, 1), special: 'snuff' }],
    tell: 'It swells, and the line it hangs from goes quiet.',
  },
  valvewight: {
    id: 'valvewight', name: 'Valve-wight', short: 'VALVE', role: 'A lamplighter fused to a valve wheel', regions: ['under'], plan: 'folk',
    look: L(INK.brass, INK.slate, INK.panel, INK.gold), f: ['wheel', 'hood'], size: 1, tier: 2,
    stats: [300, 60, 20, 30, 14, 14], aff: { radiant: 1.6, storm: 1.3, umbral: 0.55 }, death: 'fold',
    moves: [hit('The Wheel Turns', 8, 3), hex('Shuts the Line', 'slow', 2, 1, 'all')],
    tell: 'The wheel stops, and turns the other way.',
    names: [['kin_tarrant', 'Bel Tarrant', 'Turned the Ferrow Yard valve for twenty years. Pip Lisle’s line ran through her wheel.'], ['kin_cobb', 'Wat Cobb', 'Hesper’s second. He would not leave her either.']],
  },
  tagswarm: {
    id: 'tagswarm', name: 'Tag-swarm', short: 'TAGS', role: 'Loose brass tags, rattling names', regions: ['under'], plan: 'heap',
    look: L(INK.gold, INK.brass, INK.plum, INK.paper), f: ['tags'], size: 1, tier: 1, hover: true,
    stats: [256, 24, 8, 36, 18, 26], aff: { storm: 1.6, radiant: 1.2 }, death: 'unravel',
    moves: [spell('Rattle of Names', 'umbral', 6, 3, 'all'), hex('Too Many Names', 'slow', 2, 1)],
    tell: 'Every tag turns edge-on at once.',
  },

  // The Reedways.
  faretaker: {
    id: 'faretaker', name: 'Fare-taker', short: 'FARE', role: 'Stilt-folk who take a name as toll', regions: ['reedways'], plan: 'folk',
    look: L(INK.sage, INK.teal, INK.slate, INK.brass), f: ['hood', 'pole', 'tags'], size: 1, tier: 1,
    stats: [351, 44, 16, 24, 12, 18], aff: { ember: 1.3, frost: 0.7 }, death: 'collapse',
    moves: [hit('Pole Sweep', 7, 3), { ...hex('Takes the Toll', 'slow', 1, 1), special: 'steal' }],
    tell: 'It holds out a hand for the fare.',
    names: [['kin_reeve', 'Ottar Reeve', 'Kept the north crossing. He wrote every fare in a book, and the book is gone.'], ['kin_linn', 'Sorrel Linn', 'Took a name as toll from everyone who passed, and kept them all in jars of reed-water.']],
  },
  reedwraith: {
    id: 'reedwraith', name: 'Reed-wraith', short: 'WRAITH', role: "A drowned ferryman's shape, woven of reeds", regions: ['reedways', 'wilds'], plan: 'folk',
    look: L(INK.sage, INK.teal, INK.panel, INK.frost), f: ['reeds', 'float'], size: 1.05, tier: 2,
    stats: [428, 47, 12, 57, 16, 22], aff: { ember: 1.8, frost: 0.55 }, death: 'unravel',
    moves: [spell('Hiss of the Reeds', 'storm', 7, 3), hex('Wind Through the Beds', 'slow', 2, 1, 'all', 'storm')],
    tell: 'The reeds lean all one way, though there is no wind.',
  },
  weireel: {
    id: 'weireel', name: 'Eel of the Weir', short: 'EEL', role: 'Long, pale, ringed with tags it swallowed', regions: ['reedways'], plan: 'crawler',
    look: L(INK.paper, INK.bone, INK.dust, INK.brass), f: ['eel', 'tags'], size: 1.1, tier: 2,
    stats: [245, 39, 14, 15, 14, 20], aff: { storm: 1.8, frost: 0.7 }, death: 'collapse',
    moves: [hit('Coils', 9, 3), { ...hit('Drags Under', 6, 1), special: 'pull' }],
    tell: 'It sinks, and the water goes still.',
  },
  mudmourner: {
    id: 'mudmourner', name: 'Mud-mourner', short: 'MOURNER', role: 'River silt that weeps and keeps you', regions: ['reedways', 'wilds'], plan: 'heap',
    look: L(INK.dust, INK.slate, INK.panel, INK.frost), f: ['mud'], size: 1.05, tier: 2,
    stats: [383, 77, 22, 55, 18, 8], aff: { ember: 1.4, frost: 0.55, storm: 0.7 }, death: 'melt',
    moves: [{ ...hit('Holds On', 6, 3), special: 'pull' }, { kind: 'heal', name: 'Weeps', element: 'umbral', power: 18, target: 'self', weight: 1 }],
    tell: 'It begins to cry, and the ground softens.',
  },

  // The Ember Downs.
  nameburnt: {
    id: 'nameburnt', name: 'Nameburnt', short: 'BURNT', role: "Cinder's people, who burned their own names", regions: ['downs'], plan: 'folk',
    look: L(INK.slate, INK.panel, INK.ink, INK.ember), f: ['crack', 'smooth'], size: 1, tier: 2,
    stats: [245, 52, 16, 25, 14, 20], aff: { frost: 1.6, ember: 0 }, death: 'collapse',
    moves: [hit('Charred Fist', 8, 3, 'ember'), hex('Smoulders', 'burn', 3, 1)],
    tell: 'The cracks in it brighten.',
    names: [['kin_hearth', 'Mother Hearth', 'She burned her name first, so the others would see it did not hurt. It did.'], ['kin_tamsin', 'Tamsin Rook', 'Dace Rook’s aunt. She left Vell for the Downs before the river came.']],
  },
  ashhound: {
    id: 'ashhound', name: 'Ash-hound', short: 'ASHDOG', role: 'Dogs of cinder that follow the wind', regions: ['downs'], plan: 'beast',
    look: L(INK.bone, INK.dust, INK.slate, INK.ember), f: ['embers'], size: 0.95, tier: 2,
    stats: [149, 45, 12, 14, 10, 30], aff: { frost: 1.6, ember: 0 }, death: 'collapse',
    moves: [hit('Burning Bite', 7, 3, 'ember'), hex('Scatters Embers', 'burn', 2, 1, 'all', 'ember')],
    tell: 'It drops its head and the embers on its back flare.',
  },
  kilngolem: {
    id: 'kilngolem', name: 'Claystack', short: 'TABLETS', role: 'Name tablets of fired clay, walking', regions: ['downs'], plan: 'golem',
    look: L(INK.rose, INK.plum, INK.panel, INK.ember), f: ['tablets'], size: 1, tier: 2,
    stats: [283, 121, 28, 25, 12, 8], aff: { storm: 1.6, frost: 1.3, ember: 0 }, death: 'shatter',
    moves: [hit('Falls On You', 12, 3), { ...hit('Cracks a Name Off', 6, 1), special: 'unmake' }],
    tell: 'Its top tablet grinds as it leans back.',
  },
  smokewife: {
    id: 'smokewife', name: 'Smokewife', short: 'SMOKE', role: "The Kiln's smoke, carrying last words", regions: ['downs'], plan: 'folk',
    look: L(INK.dust, INK.slate, INK.panel, INK.ember), f: ['smoke', 'float', 'smooth'], size: 1.1, tier: 2, hover: true,
    stats: [202, 42, 10, 75, 20, 22], aff: { storm: 1.8, ember: 0, frost: 1.2 }, death: 'unravel',
    moves: [spell('Last Words', 'umbral', 9, 3), hex('Smoke in the Lungs', 'silence', 2, 1, 'all')],
    tell: 'She breathes in, and the fire behind her dims.',
  },
  embercrow: {
    id: 'embercrow', name: 'Ember-crow', short: 'CROW', role: 'Birds that steal lit things', regions: ['downs', 'wilds'], plan: 'flyer',
    look: L(INK.bone, INK.slate, INK.panel, INK.ember), f: ['crow'], size: 1, tier: 2, hover: true,
    stats: [301, 28, 10, 12, 12, 34], aff: { storm: 1.6, frost: 1.3 }, death: 'collapse',
    moves: [hit('Pecks', 6, 3), { ...hit('Steals the Light', 3, 2), special: 'snuff' }],
    tell: 'It cocks its head at the lantern.',
  },

  // Saltmere.
  brined: {
    id: 'brined', name: 'The Brined', short: 'BRINED', role: 'Preserved elders, asking to be put back', regions: ['saltmere'], plan: 'folk',
    look: L(INK.frost, INK.sage, INK.teal, INK.bone), f: ['drip', 'smooth'], size: 0.95, tier: 2,
    stats: [293, 63, 22, 63, 22, 12], aff: { ember: 1.4, frost: 0.55 }, death: 'fold',
    moves: [hit('Polite Grip', 8, 3), spell('Brine-cold', 'frost', 8, 2, 'all'), { ...hex('Asks to Be Put Back', 'slow', 2, 1), special: 'pull' }],
    tell: 'It apologises, and reaches.',
    names: [['kin_salter', 'Grandmother Salter', 'Asked to be brined so her grandson would have someone to visit. He came twice.'], ['kin_moyle', 'Elder Moyle', 'Ninety-one. Still counts the Saltmere boats from his tank.']],
  },
  saltwight: {
    id: 'saltwight', name: 'Pan-stander', short: 'SALT', role: 'Someone who stood too long on the pans', regions: ['saltmere'], plan: 'folk',
    look: L(INK.paper, INK.bone, INK.dust, INK.frost), f: ['crust', 'smooth'], size: 1, tier: 2,
    stats: [276, 136, 24, 41, 12, 12], aff: { storm: 1.6, frost: 0.55, umbral: 0.7 }, death: 'shatter',
    moves: [hit('Crust Blow', 9, 3), hex('Salts the Wound', 'burn', 2, 1, 'one', 'none')],
    tell: 'Salt sifts off its shoulders as it turns.',
    names: [['kin_pannet', 'Ivo Pannet', 'Raked the pans for his whole life, and stood out one evening to watch them dry.']],
  },
  brineeel: {
    id: 'brineeel', name: 'Tank-lamprey', short: 'LAMPREY', role: 'Guards the elders in their tanks', regions: ['saltmere'], plan: 'crawler',
    look: L(INK.sage, INK.teal, INK.slate, INK.gold), f: ['eel'], size: 0.95, tier: 2,
    stats: [244, 44, 14, 22, 14, 24], aff: { storm: 1.8 }, death: 'collapse',
    moves: [hit('Lashes', 8, 3), { ...spell('Brine Spit', 'frost', 6, 1), special: 'pull' }],
    tell: 'It coils behind the glass.',
  },
  saltcrab: {
    id: 'saltcrab', name: 'Crystal-crab', short: 'CRAB', role: 'Grows its shell out of salt and names', regions: ['saltmere', 'sea'], plan: 'crab',
    look: L(INK.paper, INK.bone, INK.dust, INK.frost), f: ['spikes'], size: 0.9, tier: 2,
    stats: [295, 76, 30, 20, 16, 12], aff: { storm: 1.8, ember: 0.7 }, death: 'shatter',
    moves: [hit('Pinches', 8, 3), { ...hex('Shell Up', 'ward', 2, 1), kind: 'buff', target: 'self' }],
    tell: 'Both claws come up together.',
  },

  // The Glass Orchard.
  grafted: {
    id: 'grafted', name: 'The Grafted', short: 'GRAFT', role: 'Gardeners half turned to glass', regions: ['orchard'], plan: 'folk',
    look: L(INK.frost, INK.lilac, INK.plum, INK.paper), f: ['branches', 'glass'], size: 1.05, tier: 3,
    stats: [524, 55, 22, 40, 18, 16], aff: { storm: 1.8, ember: 0.55 }, death: 'shatter',
    moves: [hit('Branch Cut', 10, 3), spell('Bleeds Light', 'radiant', 8, 1)],
    tell: 'The branch in its arm rings like a struck glass.',
    names: [['kin_wren', 'Mabry Ashgraft', 'Wren’s cousin. She grafted her husband herself and then would not leave the tree.'], ['kin_lisle2', 'Tobit Lisle', 'Cut the first graft in the orchard, eighty years ago, and is most of a tree now.']],
  },
  prismmoth: {
    id: 'prismmoth', name: 'Prism-wing', short: 'PRISM', role: 'Splits light into seven colours, and one that hurts', regions: ['orchard'], plan: 'flyer',
    look: L(INK.paper, INK.lilac, INK.plum, INK.gold), f: ['moth', 'prism'], size: 1, tier: 3, hover: true,
    stats: [327, 25, 12, 48, 22, 32], aff: { storm: 1.6, radiant: 0.55 }, death: 'shatter',
    moves: [spell('The Eighth Colour', 'radiant', 9, 3), hex('Dazzle', 'slow', 2, 1, 'all', 'radiant')],
    tell: 'Its wings open and the light goes to bands.',
  },
  shardling: {
    id: 'shardling', name: 'Shardling', short: 'SHARD', role: 'Glass seedlings that walk', regions: ['orchard'], plan: 'crab',
    look: L(INK.paper, INK.frost, INK.lilac, INK.gold), f: ['spikes', 'glass'], size: 0.7, tier: 3,
    stats: [317, 34, 18, 14, 12, 26], aff: { storm: 2 }, death: 'shatter',
    moves: [hit('Splinters', 7, 3), { ...hex('Calls the Grove', 'haste', 2, 1), kind: 'buff', target: 'allies', special: 'call' }],
    tell: 'Its points turn toward you.',
  },
  glassfox: {
    id: 'glassfox', name: 'Glass-fox', short: 'FOX', role: 'Clear as water; seen only by what it reflects', regions: ['orchard'], plan: 'beast',
    look: L(INK.paper, INK.frost, INK.lilac, INK.gold), f: ['glass'], size: 0.85, tier: 3,
    stats: [298, 40, 14, 22, 18, 36], aff: { storm: 1.8, radiant: 0.7 }, death: 'shatter',
    moves: [hit('Quick Bite', 8, 3), { ...hex('Not There', 'haste', 2, 1, 'one', 'none'), kind: 'buff', target: 'self' }],
    tell: 'For a moment there is nothing to see.',
  },

  // Quire.
  shelfgolem: {
    id: 'shelfgolem', name: 'Shelfback', short: 'SHELF', role: 'A bookcase, walking', regions: ['quire'], plan: 'golem',
    look: L(INK.brass, INK.plum, INK.panel, INK.bone), f: ['shelves'], size: 1, tier: 3,
    stats: [591, 238, 30, 60, 16, 8], aff: { ember: 1.8, storm: 1.2 }, death: 'fold',
    moves: [hit('Slams Its Shelves', 12, 3), { ...hit('Falls Open', 6, 1), special: 'pull' }],
    tell: 'Its shelves swing open, every one.',
  },
  inkscribe: {
    id: 'inkscribe', name: 'Ink-scribe', short: 'SCRIBE', role: "Ottilie's clerks, writing you into the register", regions: ['quire'], plan: 'folk',
    look: L(INK.bone, INK.slate, INK.panel, INK.ink), f: ['quill', 'hood'], size: 0.95, tier: 3,
    stats: [313, 80, 16, 143, 24, 20], aff: { ember: 1.6, frost: 1.2, radiant: 0.8 }, death: 'fold',
    moves: [{ ...spell('Writes You Down', 'umbral', 8, 2), special: 'unmake' }, hex('Strikes You Out', 'silence', 2, 1)],
    tell: 'It dips the quill.',
    names: [['kin_vane', 'Clerk Vane', 'No relation to the Keeper, he always said. He was lying.'], ['kin_quaire2', 'Simeon Quaire', 'Ottilie’s brother, who copied the register by hand twice over.']],
  },
  censorling: {
    id: 'censorling', name: 'Censorling', short: 'CENSOR', role: 'A small blot with shears, cutting words out of the menu', regions: ['quire'], plan: 'golem',
    look: L(INK.paper, INK.bone, INK.slate, INK.ember), f: ['shears'], size: 0.95, tier: 3,
    stats: [354, 145, 18, 159, 22, 18], aff: { ember: 1.6, storm: 1.3 }, death: 'fold',
    moves: [hex('Cuts a Word', 'silence', 3, 3), hit('Snips', 8, 2)],
    tell: 'The shears open.',
  },
  indexcrawler: {
    id: 'indexcrawler', name: 'Index-crawler', short: 'INDEX', role: 'Card files that find you by your name', regions: ['quire'], plan: 'crawler',
    look: L(INK.paper, INK.bone, INK.dust, INK.ember), f: ['cards'], size: 1.1, tier: 3,
    stats: [305, 70, 18, 52, 16, 22], aff: { ember: 1.8 }, death: 'fold',
    moves: [hit('Finds You', 9, 3), { ...spell('Cross-reference', 'umbral', 7, 1, 'all'), special: 'unmake' }],
    tell: 'Its cards riffle to your name.',
  },
  marginghost: {
    id: 'marginghost', name: 'Margin-ghost', short: 'MARGIN', role: "A note in a book's margin, still arguing", regions: ['quire'], plan: 'heap',
    look: L(INK.bone, INK.slate, INK.panel, INK.lilac), f: ['margin'], size: 0.95, tier: 3, hover: true,
    stats: [498, 31, 10, 79, 24, 26], aff: { ember: 1.6, radiant: 1.3 }, death: 'unravel',
    moves: [spell('Objects', 'umbral', 8, 3), hex('Sic', 'slow', 2, 1)],
    tell: 'It underlines something twice.',
  },

  // The Bellwold.
  clapperhound: {
    id: 'clapperhound', name: 'Clapperjaw', short: 'CLAPPER', role: 'Iron clappers on legs, ringing as they run', regions: ['bellwold'], plan: 'beast',
    look: L(INK.bone, INK.dust, INK.slate, INK.gold), f: ['iron'], size: 0.95, tier: 3,
    stats: [380, 46, 24, 0, 12, 28], aff: { storm: 1.6, umbral: 0.55 }, death: 'shatter',
    moves: [hit('Rings You', 10, 3, 'storm'), hex('Deafening', 'silence', 1, 1, 'all', 'storm')],
    tell: 'It rears, and its clapper swings back.',
  },
  thedeaf: {
    id: 'thedeaf', name: 'The Deaf', short: 'DEAF', role: "Wax-eared folk who can't hear their names", regions: ['bellwold'], plan: 'folk',
    look: L(INK.bone, INK.rose, INK.plum, INK.bone), f: ['waxears', 'coat'], size: 1, tier: 3,
    stats: [494, 66, 20, 21, 18, 16], aff: { ember: 1.4, storm: 0.55 }, death: 'collapse',
    moves: [hit('Hits Anything That Speaks', 11, 3), hex('Shouts', 'slow', 2, 1, 'all', 'storm')],
    tell: 'It turns toward the last thing said.',
    names: [['kin_tollen2', 'Edda Tollen', 'Tollen’s mother. She plugged her ears with wax the morning the bells stopped saying her name.'], ['kin_harl', 'Brother Harl', 'Rang the noon bell, and asked to be let off it.']],
  },
  belfrybat: {
    id: 'belfrybat', name: 'Belfry-bat', short: 'BAT', role: 'Shrieks on the hour', regions: ['bellwold'], plan: 'flyer',
    look: L(INK.bone, INK.dust, INK.plum, INK.rose), f: ['bat'], size: 1, tier: 3, hover: true,
    stats: [391, 44, 10, 35, 14, 36], aff: { radiant: 1.6, storm: 1.3 }, death: 'collapse',
    moves: [spell('Shrieks the Hour', 'storm', 7, 2, 'all'), hit('Bites', 7, 3)],
    tell: 'It hangs still, and the hour comes.',
  },
  weightgolem: {
    id: 'weightgolem', name: 'Weightglass', short: 'WEIGHT', role: 'The weight of remembering, grown a shape', regions: ['bellwold'], plan: 'golem',
    look: L(INK.frost, INK.lilac, INK.plum, INK.ink), f: ['weight'], size: 1.1, tier: 3,
    stats: [353, 160, 32, 103, 22, 12], aff: { storm: 1.8, radiant: 1.2 }, death: 'shatter',
    moves: [hit('Bears Down', 18, 3), hex('The Weight', 'slow', 3, 1, 'all')],
    tell: 'Everything near it leans in.',
  },

  // The river country, on the road.
  heronthing: {
    id: 'heronthing', name: 'Heron-thing', short: 'HERON', role: "Too tall, in a fisherman's coat", regions: ['wilds', 'reedways'], plan: 'folk',
    look: L(INK.dust, INK.slate, INK.panel, INK.gold), f: ['heron', 'coat'], size: 1.15, tier: 2,
    stats: [334, 35, 14, 12, 14, 24], aff: { storm: 1.6, ember: 1.2 }, death: 'collapse',
    moves: [hit('Spears', 10, 3), { ...hex('Stands Very Still', 'haste', 2, 1, 'one', 'none'), kind: 'buff', target: 'self' }],
    tell: 'Its neck draws back.',
    names: [['kin_garrow', 'Tam Garrow', 'A fisherman of Heron Bend. His wife still sets his place at the table every night.']],
  },
  ferryghost: {
    id: 'ferryghost', name: 'Empty Boat', short: 'BOAT', role: 'A boat with no one in it, asking a fare', regions: ['wilds', 'reedways', 'mouth'], plan: 'boat',
    look: L(INK.dust, INK.slate, INK.panel, INK.frost), f: [], size: 1, tier: 2, hover: true,
    stats: [332, 62, 18, 68, 22, 14], aff: { radiant: 1.6, ember: 1.3, umbral: 0.55 }, death: 'unravel',
    moves: [{ ...spell('Asks the Fare', 'umbral', 6, 2), special: 'steal' }, hit('Rams', 9, 3)],
    tell: 'Its lantern lights, with nothing to light it.',
  },
  hedgeecho: {
    id: 'hedgeecho', name: 'Hedge-mimic', short: 'MIMIC', role: 'The last thing someone said on this road', regions: ['wilds', 'still', 'downs'], plan: 'heap',
    look: L(INK.sage, INK.teal, INK.slate, INK.lilac), f: ['hedge'], size: 0.95, tier: 2,
    stats: [364, 34, 12, 63, 18, 24], aff: { radiant: 1.6, ember: 1.4, umbral: 0.55 }, death: 'unravel',
    moves: [spell('Says It Again', 'umbral', 7, 3), hex('Over and Over', 'silence', 2, 1)],
    tell: 'The hedge draws breath.',
  },
  tollbandit: {
    id: 'tollbandit', name: 'Toll-bandit', short: 'BANDIT', role: 'Living people who rob names for the Registry', regions: ['wilds', 'still', 'saltmere'], plan: 'folk',
    look: L(INK.brass, INK.plum, INK.panel, INK.gold), f: ['mask', 'knife', 'coat'], size: 1, tier: 2,
    stats: [252, 36, 16, 13, 12, 24], aff: {}, death: 'collapse',
    moves: [hit('Cudgel', 9, 3), { ...hit('Goes Through Your Pack', 3, 1), special: 'steal' }],
    tell: 'He measures you for what you carry.',
    names: [['kin_kett', 'Mags Kett', 'Sells names to the Registry at a shilling apiece. Keeps her own in her boot.'], ['kin_dorran', 'Young Dorran', 'Joined the bandits because they fed him. He still writes home.']],
  },

  // After the Flood.
  drowned: {
    id: 'drowned', name: 'The Sunken', short: 'SUNKEN', role: 'Smoothfaces and Brined under the sea', regions: ['sea', 'mouth', 'inksea'], plan: 'folk',
    look: L(INK.teal, INK.slate, INK.panel, INK.frost), f: ['smooth', 'drip', 'float'], size: 1, tier: 4,
    stats: [340, 127, 22, 83, 22, 12], aff: { radiant: 1.6, storm: 1.4, ember: 0.4 }, death: 'melt',
    moves: [hit('Slow Embrace', 12, 3), { ...hex('Takes You Down', 'slow', 2, 1), special: 'pull' }],
    tell: 'Bubbles rise from where its mouth was.',
    names: [['kin_maud2', 'Ellis Ferrow, drowned', 'Maud’s husband again, under the sea now, still walking toward her window.']],
  },
  letterkin: {
    id: 'letterkin', name: 'Letterkin', short: 'LETTERS', role: 'Loose letters crawling into half-words', regions: ['inksea'], plan: 'crawler',
    look: L(INK.paper, INK.bone, INK.dust, INK.rose), f: ['letters'], size: 1.1, tier: 4,
    stats: [199, 59, 16, 59, 20, 28], aff: { radiant: 1.6 }, death: 'unravel',
    moves: [spell('Half a Word', 'umbral', 10, 3), { ...hit('Spells You', 8, 1), special: 'unmake' }],
    tell: 'The letters shuffle into a word you almost know.',
  },
  bellshard: {
    id: 'bellshard', name: 'Bell-shard', short: 'B.SHARD', role: 'A broken piece of bell, still ringing', regions: ['sea', 'bellwold'], plan: 'heap',
    look: L(INK.gold, INK.brass, INK.plum, INK.frost), f: ['shard'], size: 0.85, tier: 4, hover: true,
    stats: [299, 44, 26, 35, 18, 22], aff: { storm: 1.8, umbral: 0.55 }, death: 'shatter',
    moves: [spell('Rings Under Water', 'storm', 10, 3, 'all'), hit('Edge', 10, 2)],
    tell: 'It hums, and the water rings.',
  },
  reefgrafted: {
    id: 'reefgrafted', name: 'Coral-sewn', short: 'REEF', role: "The orchard's gardeners, now coral", regions: ['sea'], plan: 'folk',
    look: L(INK.rose, INK.plum, INK.panel, INK.gold), f: ['coral', 'branches', 'float'], size: 1.05, tier: 4,
    stats: [274, 91, 26, 58, 22, 14], aff: { storm: 1.8, ember: 0.55 }, death: 'shatter',
    moves: [hit('Coral Cut', 13, 3), hex('Spores', 'burn', 3, 1, 'all', 'verdant')],
    tell: 'The coral opens like a hand.',
    names: [['kin_wren2', 'Tansy Holm', 'Grew roses on the glass, before. Still grows something.']],
  },
  unwritten: {
    id: 'unwritten', name: 'Unwritten', short: 'UNWRIT', role: 'An outline with nothing inside', regions: ['inksea', 'sea'], plan: 'heap',
    look: L(INK.frost, INK.ink, INK.ink, INK.paper), f: ['unwritten'], size: 1.05, tier: 4,
    stats: [168, 71, 20, 71, 26, 24], aff: { radiant: 2, umbral: -1 }, death: 'unravel',
    moves: [{ ...spell('Unsings', 'umbral', 11, 3), special: 'unmake' }, hex('Nothing Here', 'silence', 2, 1, 'all')],
    tell: 'Its outline flickers, and for a moment you can see through it.',
  },
  brood: {
    id: 'brood', name: "The Leviathan's brood", short: 'BROOD', role: 'Small serpents of unsung names', regions: ['inksea'], plan: 'crawler',
    look: L(INK.lilac, INK.plum, INK.panel, INK.rose), f: ['brood'], size: 1, tier: 4,
    stats: [119, 32, 18, 26, 20, 32], aff: { radiant: 1.6, umbral: 0.55 }, death: 'unravel',
    moves: [hit('Bites a Letter Off', 10, 3), { ...hex('Calls the Brood', 'haste', 2, 1), kind: 'buff', target: 'allies', special: 'call' }],
    tell: 'It opens a mouth full of words.',
  },

  // The Old Places (oldplaces.ts): ruins from the Long Letting, off the road, harder than the country around
  // them. What lives in them is older than naming, so none of it has a name to read off.
  // The Blank Parish, in the river country.
  hearthsitter: {
    id: 'hearthsitter', name: 'Hearth-sitter', short: 'HEARTH', role: 'Hearth-ash that sits where a family sat', regions: [], plan: 'heap',
    look: L(INK.dust, INK.slate, INK.panel, INK.ember), f: ['hearth'], size: 0.95, tier: 2,
    stats: [236, 30, 18, 46, 20, 16], aff: { frost: 1.6, ember: 0.4 }, death: 'collapse',
    moves: [spell('Warms Its Hands', 'ember', 7, 3), hex('Sits With You', 'slow', 2, 1, 'all', 'ember')],
    tell: 'It leans toward the warmth, the way the old do at a fire.',
  },
  duskvoice: {
    id: 'duskvoice', name: 'Dusk-voice', short: 'DUSK', role: 'A singer from before the Holding, still singing the dead out', regions: [], plan: 'folk',
    look: L(INK.rose, INK.lilac, INK.plum, INK.gold), f: ['hood', 'singer', 'float'], size: 1.05, tier: 2,
    stats: [150, 22, 12, 40, 22, 24], aff: { umbral: 1.6, radiant: 0.5 }, death: 'unravel',
    moves: [spell('The Letting Song', 'radiant', 5, 4, 'all'), { ...hex('Let It Go', 'silence', 1, 1), special: 'forget' }],
    tell: 'It draws a breath that has no end to it.',
  },
  footing: {
    id: 'footing', name: 'Footing', short: 'FOOTING', role: 'The foundations of a house nobody named, walking', regions: [], plan: 'golem',
    look: L(INK.bone, INK.dust, INK.slate, INK.sage), f: ['footing'], size: 1.1, tier: 2,
    stats: [244, 46, 24, 10, 14, 10], aff: { storm: 1.5, umbral: 0.7 }, death: 'shatter',
    moves: [hit('Hearthstone', 9, 3), { ...hit('The Floor Gives', 6, 2), target: 'all' }],
    tell: 'The stones settle all at once, like a house deciding to fall.',
  },
  // The Scattering Ring, on the Ember Downs.
  ashwind: {
    id: 'ashwind', name: 'Windborne', short: 'WINDBORNE', role: 'The ash of the old Downs dead, given to the wind and never let settle', regions: [], plan: 'flyer',
    look: L(INK.bone, INK.dust, INK.slate, INK.ember), f: ['ashwind'], size: 1.35, tier: 2,
    stats: [150, 28, 10, 40, 16, 30], aff: { storm: 0.4, frost: 1.5, ember: 0.7 }, death: 'unravel',
    moves: [spell('Gust of Ash', 'storm', 3, 3, 'all'), hex('In Your Eyes', 'slow', 2, 1)],
    tell: 'It draws in on itself, the way the wind does before it gusts.',
  },
  ringstone: {
    id: 'ringstone', name: 'Ring-stone', short: 'RINGSTONE', role: 'A stone of the hilltop ring, smooth, unmarked, walking', regions: [], plan: 'golem',
    look: L(INK.bone, INK.dust, INK.slate, INK.gold), f: ['monolith'], size: 1.15, tier: 2,
    stats: [262, 50, 32, 18, 26, 8], aff: { storm: 1.4, umbral: 0.6 }, death: 'shatter',
    moves: [hit('Leans on You', 10, 3), { ...hex('The Hand in the Stone', 'ward', 2, 1), kind: 'buff', target: 'allies' }],
    tell: 'The hollow in it brightens, as if a hand had just been laid there.',
  },
  scatterer: {
    id: 'scatterer', name: 'Scatterer', short: 'SCATTER', role: 'Whoever threw the ash from the ring, still throwing', regions: [], plan: 'folk',
    look: L(INK.bone, INK.dust, INK.slate, INK.ember), f: ['hood', 'scatter'], size: 1.05, tier: 2,
    stats: [178, 36, 14, 40, 18, 22], aff: { umbral: 1.5, ember: 0.6 }, death: 'unravel',
    moves: [hit('A Fistful Thrown', 8, 3), { ...spell('Let It Blow Away', 'none', 5, 1, 'all'), special: 'forget' }],
    tell: 'It reaches into its cloak for another handful.',
  },
  // The sea after the Flood (waters.ts): each lives in one water and nowhere else, so none has a country here.
  casement: {
    id: 'casement', name: 'Sill-watcher', short: 'SILL', role: 'A window of Vell, and whoever sat up at it', regions: [], plan: 'golem',
    look: L(INK.bone, INK.dust, INK.slate, INK.gold), f: ['casement'], size: 0.8, tier: 2,
    stats: [260, 60, 18, 50, 16, 16], aff: { storm: 1.6, radiant: 1.4, umbral: 0.55, frost: 0.7 }, death: 'shatter',
    moves: [hit('Raps on the Glass', 9, 3), { ...spell('Leaves a Light On', 'umbral', 8, 2), special: 'snuff' }],
    tell: 'The hand behind the glass lifts off the sill.',
    names: [['kin_merrow', 'Hob Merrow', 'Sat up at a window on Shade Alley for the nine o’clock ferry. His wife was on it. Her supper is still under a plate.'], ['kin_sayle', 'Winnie Sayle', 'Seven, and sent to bed. She was only looking out to see if it was still light.']],
  },
  mooringwife: {
    id: 'mooringwife', name: 'Mooring-wife', short: 'MOORING', role: 'Held a rope until it held her', regions: [], plan: 'folk',
    look: L(INK.brass, INK.dust, INK.slate, INK.frost), f: ['mooring', 'smooth', 'drip'], size: 1, tier: 2,
    stats: [280, 60, 20, 40, 16, 12], aff: { ember: 1.5, storm: 1.3, frost: 0.55 }, death: 'unravel',
    moves: [{ ...hit('Throws You a Line', 9, 3), special: 'pull' }, hex('Makes You Fast', 'slow', 2, 1, 'all', 'none')],
    tell: 'She takes up the slack.',
    names: [['kin_tansley', 'Dorcas Tansley', 'Held the end of her son’s line at the Eel Weir while the water rose. She has not let go, and it is still taut.'], ['kin_rudd', 'Amery Rudd', 'Ferryman’s mate at the north crossing. He was told to hold the boat, and nobody came back to tell him to stop.']],
  },
  pageray: {
    id: 'pageray', name: 'Blotting-ray', short: 'RAY', role: 'Wet leaves of the register, stuck together and swimming', regions: [], plan: 'flyer',
    look: L(INK.paper, INK.bone, INK.dust, INK.lilac), f: ['ray'], size: 1.15, tier: 3, hover: true,
    stats: [280, 40, 14, 60, 22, 22], aff: { ember: 0.7, storm: 1.7, radiant: 1.4, umbral: 0.55 }, death: 'fold',
    moves: [spell('Lies Down on You', 'umbral', 9, 3), { ...hit('Comes Away With It', 7, 1), special: 'unmake' }],
    tell: 'It lifts at the edges, like a page about to be turned.',
  },
  sitter: {
    id: 'sitter', name: 'The Sitting', short: 'SITTING', role: 'Someone of the Still, who kept still enough', regions: [], plan: 'heap',
    look: L(INK.bone, INK.sage, INK.teal, INK.rose), f: ['sitter'], size: 1.1, tier: 3,
    stats: [320, 80, 26, 60, 22, 8], aff: { storm: 1.6, ember: 1.3, frost: 0.55, radiant: 1.4, umbral: 0.55 }, death: 'collapse',
    moves: [{ ...hit('Gets Up', 15, 2), special: 'pull' }, hex('Asks You to Sit', 'slow', 2, 1, 'all', 'none'), { kind: 'heal', name: 'Never Mind', element: 'none', power: 24, target: 'self', weight: 1 }],
    tell: 'The cup in its hand stops shaking.',
    names: [['kin_pask', 'Elin Pask', 'Put the kettle on when the water came in under the door, and sat down to wait for it to boil. Her husband Joss went as far as the wall.'], ['kin_orme', 'Gil Orme', 'Said every evening for thirty years that he would get up early and mend the gate.']],
  },
  lowing: {
    id: 'lowing', name: 'The Lowing', short: 'LOWING', role: 'One of the Low Sedge herd, still coming when called', regions: [], plan: 'beast',
    look: L(INK.bone, INK.rose, INK.plum, INK.gold), f: ['ribs'], size: 1.2, tier: 3,
    stats: [340, 80, 24, 30, 16, 14], aff: { storm: 1.6, ember: 1.4, frost: 0.7 }, death: 'collapse',
    moves: [hit('Leans on the Gate', 13, 3), hex('Calls to Be Let In', 'slow', 2, 1, 'all', 'storm')],
    tell: 'She drops her head, and the lamp inside her swings.',
    names: [['kin_marigold', 'Marigold', 'A red cow of Low Sedge, eleven years old. She would come to her name from three fields off, and she did.']],
  },
  steepleback: {
    id: 'steepleback', name: 'Steeple-back', short: 'STEEPLE', role: 'A crab in a drowned church’s spire', regions: [], plan: 'golem',
    look: L(INK.frost, INK.slate, INK.panel, INK.brass), f: ['steeple'], size: 0.95, tier: 4,
    stats: [260, 80, 34, 40, 18, 10], aff: { storm: 1.7, frost: 0.6, radiant: 1.2 }, death: 'shatter',
    moves: [hit('Brings the Steeple Down', 14, 3), spell('Service at Eleven', 'storm', 9, 1, 'all'), { ...hex('Draws In', 'ward', 2, 1, 'one', 'none'), kind: 'buff', target: 'self' }],
    tell: 'The weathercock on it swings round to face you.',
  },
  lull: {
    id: 'lull', name: 'The Lull', short: 'LULL', role: 'A lullaby with nobody left to sing it to', regions: [], plan: 'flyer',
    look: L(INK.paper, INK.frost, INK.lilac, INK.rose), f: ['lull'], size: 1.3, tier: 4, hover: true,
    stats: [230, 40, 16, 60, 26, 14], aff: { storm: 1.8, radiant: 0.7, frost: 0.5, ember: 1.3 }, death: 'melt',
    moves: [spell('There, There', 'frost', 11, 3), hex('Hush Now', 'silence', 2, 1, 'all', 'none'), { ...spell('Rocks You Under', 'umbral', 9, 1), special: 'pull' }],
    tell: 'Whoever is asleep in it turns over.',
  },
  notyet: {
    id: 'notyet', name: 'Not-yet', short: 'NOT YET', role: 'An animal nobody had finished thinking of', regions: [], plan: 'beast',
    look: L(INK.paper, INK.lilac, INK.slate, INK.ember), f: ['notyet'], size: 1.25, tier: 4,
    stats: [240, 70, 22, 70, 24, 24], aff: { radiant: 1.6, umbral: 0.4, verdant: 1.3 }, death: 'unravel',
    moves: [hit('Tries Having Teeth', 14, 3), { ...spell('Borrows How You Go', 'umbral', 11, 1), special: 'unmake' }, { ...hex('Thinks of Legs', 'haste', 2, 1, 'one', 'none'), kind: 'buff', target: 'self' }],
    tell: 'It looks at each of you in turn, for ideas.',
  },
};

// ------------------------------------------------------------------ registration

const TIER_MULT = [1, 1, 1.45, 2.1, 2.9];

/** The balance dials for every creature at once: health, and the force of blows and spells. */
export const KIN_TUNE = { hp: 1, atk: 1, mag: 1 };
/** The same dials for one creature, on top of the shared ones (used by the balance bench while fitting). */
export const KIN_TUNE_ID: Record<string, { hp?: number; atk?: number; mag?: number }> = {};

/** A unit's whole definition, for the battle: stats scaled by tier, moves as skills. */
export function kinUnit(k: KinDef, scale = 1): UnitDef {
  // At its country's level, a creature moves as far as a hero of that level would have (levels.ts levelScale).
  const m = TIER_MULT[k.tier] * scale;
  const [hp, atk, def, mag, res, spd] = k.stats;
  // Guard grows gently with the country; force grows as fast as a hero's does, so a creature of a
  // hard country can still hurt a company grown to meet it.
  const g = 0.75 + m / 4;
  const f = 0.6 + 0.4 * m;
  const o = KIN_TUNE_ID[k.id] ?? {};
  const stats: Stats = { hp: Math.round(hp * m * KIN_TUNE.hp * (o.hp ?? 1)), mp: 40, atk: Math.round(atk * f * KIN_TUNE.atk * (o.atk ?? 1)), def: Math.round(def * g), mag: Math.round(mag * f * KIN_TUNE.mag * (o.mag ?? 1)), res: Math.round(res * g), spd, lck: 8 };
  return { id: k.id, name: k.name, short: k.short, role: k.role, sprite: k.id as never, stats, affinities: k.aff, skills: [], foe: true };
}

/** Every creature into the battle's list of foes (again, after the dials move). */
export function registerKin(): void {
  for (const k of Object.values(KIN)) FOES[k.id] = kinUnit(k);
}

// Each creature into the battle's list of foes, and the names the people among them carry into the
// ledger and the battle's name pools.
registerKin();
for (const k of Object.values(KIN)) {
  // What light hurts and the dark feeds is stronger out of the lantern's reach.
  if ((k.aff.radiant ?? 1) >= 1.4 && (k.aff.umbral ?? 1) < 1) DARK_BORN.add(k.id);
  if (!k.names) continue;
  FOE_NAMES[k.id] = k.names.map(([id]) => ({ id }));
  for (const [id, name, note] of k.names) {
    if (!NAMES[id]) NAMES[id] = { name, where: `Read off ${k.name.toLowerCase().startsWith('the ') ? k.name.toLowerCase() : `${/^[aeiou]/i.test(k.name) ? 'an' : 'a'} ${k.name.toLowerCase()}`}, in a fight`, tag: name.toUpperCase(), note };
  }
}

/** The box a plan is drawn in, in dots, before scaling. */
const BOX: Record<Plan, [number, number]> = {
  folk: [24, 72],
  beast: [40, 38],
  flyer: [32, 30],
  crawler: [46, 24],
  heap: [34, 42],
  golem: [32, 76],
  crab: [36, 26],
  boat: [46, 30],
};

/** How big a creature stands on the page, in cells. */
export function kinSize(k: KinDef): { w: number; h: number } {
  const [bw, bh] = BOX[k.plan];
  return { w: Math.ceil((bw * k.size) / 2) + 1, h: Math.ceil((bh * k.size) / 4) + 1 };
}

/** A mask of the creature for the page: dust when it dies, the target box, the written world's frame. */
export function kinRows(k: KinDef): string[] {
  const { w, h } = kinSize(k);
  const rows: string[] = [];
  for (let r = 0; r < h; r++) {
    let line = '';
    for (let c = 0; c < w; c++) {
      const dx = (c + 0.5) / w - 0.5;
      const dy = (r + 0.5) / h - 0.5;
      line += dx * dx * 3 + dy * dy * 2.2 < 0.6 ? '#' : ' ';
    }
    rows.push(line);
  }
  return rows;
}

// ------------------------------------------------------------------ painting

const s1 = (v: number): number => Math.sin(v);

/**
 * Paint one creature at a cell position, in a pose, at time t. Each plan has its own idle life
 * (breathing, a trot, wingbeats, a crawl), its own tell on the wind-up, a lunge on the strike, and a
 * reach upward to cast. Foes face right, toward the party.
 */
export function paintKin(f: Fine, k: KinDef, cellX: number, cellY: number, t: number, pose: Pose, hurt: boolean): void {
  const sc = k.size;
  const ox = cellX * 2;
  const oy = cellY * 4;
  const ph = (cellX * 0.37 + cellY * 0.21) % 6.28;
  const lean = pose === 'windup' ? -2 : pose === 'strike' ? 3 : 0;
  const lift = pose === 'cast' ? -3 : 0;
  const bob = k.hover ? Math.round(s1(t * 2.2 + ph) * 2) : 0;
  const P = (x: number, y: number): [number, number] => [ox + x * sc, oy + (y + bob) * sc];
  const X = (x: number): number => ox + x * sc;
  const Y = (y: number): number => oy + (y + bob) * sc;
  const look = hurt ? { ...k.look, body: INK.bone, lit: INK.paper } : k.look;
  const side = (cx: number, w: number) => (x: number, _y?: number): number => (x < X(cx - w * 0.6) ? look.lit : x > X(cx + w * 0.6) ? look.shade : look.body);
  const g = { f, k, t, pose, ph, lean, lift, P, X, Y, sc, look, side, has: (s: string) => k.f.includes(s) };
  switch (k.plan) {
    case 'folk':
      folk(g);
      break;
    case 'beast':
      beast(g);
      break;
    case 'flyer':
      flyer(g);
      break;
    case 'crawler':
      crawler(g);
      break;
    case 'heap':
      heap(g);
      break;
    case 'golem':
      golem(g);
      break;
    case 'crab':
      crab(g);
      break;
    case 'boat':
      boat(g);
      break;
  }
  // A rim of light along the top of the body, so a dark creature still reads against a dark field.
  if (!g.has('unwritten') && !g.has('tags') && !g.has('margin')) rim(f, look.lit);
}

/** The topmost dot of each column (and the left edge's) catches the light. */
function rim(f: Fine, ink: number): void {
  const b = f.box();
  if (!b) return;
  for (let x = b.x0; x <= b.x1; x++) {
    for (let y = b.y0; y <= b.y1; y++) {
      const v = f.get(x, y);
      if (v === EMPTY) continue;
      if (v === INK.ink) f.plot(x, y, ink);
      break;
    }
  }
}

interface G {
  f: Fine;
  k: KinDef;
  t: number;
  pose: Pose;
  ph: number;
  lean: number;
  lift: number;
  P: (x: number, y: number) => [number, number];
  X: (x: number) => number;
  Y: (y: number) => number;
  sc: number;
  look: Look;
  side: (cx: number, w: number) => (x: number, y: number) => number;
  has: (s: string) => boolean;
}

function glints(g: G, x0: number, y0: number, x1: number, y1: number, n: number, ink: number): void {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((i * 7.3 + 3) % (x1 - x0));
    const y = y0 + ((i * 11.7 + 5) % (y1 - y0));
    if (Math.sin(g.t * 3 + i * 1.9) > 0.6) g.f.plot(g.X(x), g.Y(y), ink);
  }
}

/** A person, or what is left of one. */
function folk(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  if (has('mooring')) return mooring(g);
  const float = has('float');
  const breath = Math.round(s1(t * 1.8 + ph) * 0.6);
  const sway = s1(t * 1.3 + ph) * 1.2;
  const u = lean + (has('heron') ? 1 : 0);
  const top = has('heron') ? 18 : 22;
  // Legs, or the hem trailing off into nothing.
  if (!float) {
    f.rect(X(7), Y(62), 3 * g.sc, 10 * g.sc, look.shade);
    f.rect(X(14), Y(62), 3 * g.sc, 10 * g.sc, look.shade);
    if (has('heron')) {
      f.line(X(9), Y(60), X(8), Y(72), look.shade);
      f.line(X(15), Y(60), X(16), Y(72), look.shade);
    }
  }
  // The body.
  const hem = float ? 70 : 64;
  const body: Array<[number, number]> = [P(7 + u, top + breath), P(17 + u, top + breath), P(20, 42), P(22 + sway, hem), P(2 + sway, hem), P(4, 42)];
  if (has('reeds')) {
    // Woven of reeds: upright strokes in the shape of a body, gaps between, swaying.
    for (let x = 3; x <= 21; x += 2) {
      const lean2 = s1(t * 1.6 + x * 0.4 + ph) * 1.5;
      const y0 = top + Math.abs(x - 12) * 0.6 + breath;
      f.line(X(x + u * 0.5), Y(y0), X(x + lean2), Y(hem), x < 8 ? look.lit : x > 16 ? look.shade : look.body);
    }
  } else if (has('smoke')) {
    f.poly(body, (x, y) => ((x * 3 + y * 5 + Math.floor(t * 6)) % 7 < 2 ? EMPTY_INK : y > Y(56) && (x + y) % 3 === 0 ? EMPTY_INK : g.side(12, 10)(x, y)));
    for (let i = 0; i < 5; i++) {
      const life = (t * 0.5 + i / 5) % 1;
      f.plot(X(6 + i * 3 + s1(t + i) * 2), Y(top - 4 - life * 16), life < 0.5 ? look.body : look.shade);
    }
  } else {
    f.poly(body, g.side(12, 8));
  }
  // What they wear and carry.
  if (has('apron')) f.poly([P(8 + u, 32), P(16 + u, 32), P(17, 58), P(7, 58)], INK.bone);
  if (has('coat')) {
    f.line(X(12 + u), Y(top + 3), X(12), Y(hem - 1), look.shade);
    for (let i = 0; i < 4; i++) f.plot(X(13 + u * (1 - i / 4)), Y(top + 6 + i * 7), INK.brass);
  }
  if (has('crust')) glints(g, 3, top, 21, hem, 18, INK.paper);
  if (has('crack')) {
    const glow = s1(t * 2 + ph) > 0 || pose === 'windup' ? look.accent : INK.rose;
    f.line(X(8), Y(top + 6), X(12), Y(40), glow);
    f.line(X(12), Y(40), X(9), Y(54), glow);
    f.line(X(16), Y(top + 10), X(14), Y(50), glow);
  }
  if (has('glass')) {
    f.poly([P(12 + u, top), P(17 + u, top), P(20, 42), P(22 + sway, hem), P(12 + sway, hem)], (x, y) => ((x + y) % 5 === 0 ? INK.paper : look.lit));
    glints(g, 12, top, 22, hem, 8, INK.paper);
  }
  if (has('coral')) for (let i = 0; i < 7; i++) f.ellipse(X(4 + ((i * 5) % 17)), Y(top + 6 + ((i * 9) % 34)), 1.6 * g.sc, 1.6 * g.sc, i % 2 ? INK.rose : INK.gold);
  if (has('tags')) for (let i = 0; i < 4; i++) f.plot(X(6 + i * 4), Y(38 + (i % 2)), INK.gold);
  if (has('drip')) {
    for (let i = 0; i < 3; i++) {
      const life = (t * 0.7 + i / 3) % 1;
      f.plot(X(5 + i * 7), Y(hem + life * 7), INK.frost);
    }
  }
  // The near arm, and what is in the hand.
  const hand: Record<string, [number, number]> = { idle: [19, 44], guard: [18, 30], windup: [6, top - 6], strike: [27, 36], cast: [19, top - 10], fallen: [19, 44] };
  const [hx, hy] = hand[pose] ?? hand.idle;
  thick(f, X(16 + u), Y(top + 3), X(hx), Y(hy + (pose === 'idle' ? Math.round(sway) : 0)), look.body, 2);
  if (has('knife')) f.line(X(hx), Y(hy), X(hx + (pose === 'strike' ? 5 : 2)), Y(hy - 4), INK.frost);
  if (has('quill')) {
    f.line(X(hx), Y(hy), X(hx + 2), Y(hy - 7), INK.bone);
    const drip = (t * 1.2) % 1;
    f.plot(X(hx), Y(hy + 1 + drip * 6), INK.ink);
  }
  if (has('pole')) {
    const py = pose === 'strike' ? 0 : pose === 'windup' ? -6 : -2;
    f.line(X(hx - 1), Y(top - 14 + py), X(hx + 1), Y(72), INK.brass);
  }
  if (has('branches')) {
    const ring = pose === 'windup' ? INK.paper : INK.frost;
    f.line(X(hx), Y(hy), X(hx + 4), Y(hy - 6), ring);
    f.line(X(hx + 4), Y(hy - 6), X(hx + 8), Y(hy - 8), ring);
    f.line(X(hx + 4), Y(hy - 6), X(hx + 5), Y(hy - 11), ring);
    f.line(X(7), Y(top + 1), X(3), Y(top - 8), ring);
    f.line(X(3), Y(top - 8), X(0), Y(top - 10), ring);
    glints(g, 0, top - 12, 26, top + 4, 5, INK.paper);
  }
  if (has('wheel')) {
    // The valve wheel, fused into the hands, always turning.
    const cx = X(22);
    const cy = Y(40);
    const r = 8 * g.sc;
    const turn = t * (pose === 'windup' ? -3 : 1.2);
    f.ellipse(cx, cy, r, r, (x, y) => (Math.abs(Math.hypot(x - cx, y - cy) - r) < 1.2 ? INK.brass : EMPTY_INK));
    for (let s = 0; s < 4; s++) {
      const a = turn + (s * Math.PI) / 2;
      f.line(cx, cy, cx + Math.cos(a) * r, cy + Math.sin(a) * r, INK.brass);
    }
    f.plot(cx, cy, INK.gold);
  }
  // The head.
  const hx0 = 12 + u + (pose === 'cast' ? 0 : 0);
  const hy0 = top - 9 + breath + g.lift;
  if (has('heron')) {
    // A long neck and a narrow head, the beak toward you; it draws back to strike.
    const neck = pose === 'windup' ? -4 : pose === 'strike' ? 6 : 0;
    f.line(X(13 + u), Y(top), X(15 + neck), Y(top - 12), look.body);
    f.line(X(14 + u), Y(top), X(16 + neck), Y(top - 12), look.body);
    f.ellipse(X(16 + neck), Y(top - 14), 3 * g.sc, 2.5 * g.sc, look.body);
    f.line(X(18 + neck), Y(top - 14), X(28 + neck * 1.4), Y(top - 12), INK.brass);
    f.plot(X(16 + neck), Y(top - 15), look.accent);
  } else if (has('wickhead')) {
    f.ellipse(X(hx0), Y(hy0), 4 * g.sc, 6.5 * g.sc, (x) => (x > X(hx0 + 2) ? INK.bone : INK.paper));
    f.line(X(hx0), Y(hy0 - 7), X(hx0), Y(hy0 - 9), INK.ink);
    const tall = pose === 'windup' ? 1.5 : 2.6 + s1(t * 9) * 0.5;
    f.ellipse(X(hx0) + s1(t * 5) * 0.6, Y(hy0 - 10 - tall / 2), 1.4, tall, look.accent);
    f.plot(X(hx0), Y(hy0 - 10), INK.gold);
  } else if (has('hood')) {
    f.ellipse(X(hx0), Y(hy0), 5.5 * g.sc, 8 * g.sc, g.side(hx0, 4));
    f.ellipse(X(hx0 + 1), Y(hy0 + 2), 3 * g.sc, 4.5 * g.sc, INK.ink);
    f.plot(X(hx0), Y(hy0 + 1), look.accent);
    f.plot(X(hx0 + 2), Y(hy0 + 1), look.accent);
    if (has('singer')) {
      // Singing: the mouth a round open O, lit from inside; it never closes.
      const o = pose === 'cast' || pose === 'windup' ? 2.2 : 1.4 + s1(t * 2 + ph) * 0.3;
      f.ellipse(X(hx0 + 1), Y(hy0 + 4.5), o * g.sc * 0.7, o * g.sc, look.accent);
      f.plot(X(hx0 + 1), Y(hy0 + 4.5), INK.paper);
    }
  } else {
    const face: Paint = has('smooth') ? (x) => (x > X(hx0 + 2) ? look.body : INK.bone) : g.side(hx0, 3);
    f.ellipse(X(hx0), Y(hy0), 4.5 * g.sc, 7 * g.sc, face);
    if (has('mask')) f.rect(X(hx0 - 4), Y(hy0 - 1), 9 * g.sc, 2 * g.sc, INK.ink);
    if (!has('smooth')) {
      f.plot(X(hx0 + 1), Y(hy0 - 1), look.accent);
      f.plot(X(hx0 + 3), Y(hy0 - 1), look.accent);
    }
    if (has('mouth') || has('smooth')) {
      // The mouth that outlived the name: it keeps trying to say it.
      const open = pose === 'windup' || pose === 'cast' ? 2 : Math.max(0, Math.round(s1(t * 3.1 + ph) * 1.4));
      f.line(X(hx0 - 1), Y(hy0 + 3), X(hx0 + 2), Y(hy0 + 3), INK.plum);
      if (open > 0) f.rect(X(hx0 - 1), Y(hy0 + 3), 3 * g.sc, open, INK.ink);
    }
    if (has('waxears')) {
      f.ellipse(X(hx0 - 4), Y(hy0), 1.4, 2, INK.bone);
      f.ellipse(X(hx0 + 4), Y(hy0), 1.4, 2, INK.bone);
    }
  }
  f.outline(INK.ink);
  if (has('scatter')) {
    // Arms flung out from the shoulders, a fistful of ash leaving each hand and arcing away on the wind.
    const fling = pose === 'windup' ? 0.2 : pose === 'strike' || pose === 'cast' ? 1.4 : 0.7 + s1(t * 1.3 + ph) * 0.25;
    for (const dir of [-1, 1]) {
      const sx = hx0 + dir * 4;
      const ex = hx0 + dir * (10 + fling * 4);
      const ey = hy0 + 8 - fling * 6;
      f.line(X(sx), Y(hy0 + 10), X(ex), Y(ey), look.lit);
      f.line(X(sx), Y(hy0 + 11), X(ex), Y(ey + 1), look.body);
      f.line(X(sx), Y(hy0 + 12), X(ex), Y(ey + 2), look.shade);
      f.rect(X(ex - 1), Y(ey - 1), 2.4 * g.sc, 2.4 * g.sc, look.lit);
      for (let k = 0; k < 12; k++) {
        const life = (t * 0.8 + k / 12 + (dir > 0 ? 0.5 : 0)) % 1;
        f.rect(X(ex + dir * life * 14), Y(ey - life * 7 + life * life * 12), 1.3 * g.sc, 1.3 * g.sc, k % 5 === 0 ? look.accent : life < 0.5 ? look.lit : look.body);
      }
    }
  }
  if (has('singer')) {
    // The song going out from it in slow rings, wider and brighter when it sings at you.
    const big = pose === 'cast' || pose === 'windup';
    for (let k = 0; k < 3; k++) {
      const r = ((t * 0.7 + k / 3) % 1) * (big ? 16 : 9) + 3;
      for (let a = -0.9; a <= 0.9; a += 0.18) f.plot(X(hx0 + 1 + Math.cos(a + Math.PI) * r), Y(hy0 + 4.5 + Math.sin(a) * r * 0.8), k === 0 ? look.accent : look.lit);
    }
  }
  if (has('smoke') || has('reeds')) return;
  // The tell, drawn: a glow at the hand or the head while it gathers itself.
  if (pose === 'windup' || pose === 'cast') f.plot(X(hx) + 1, Y(hy) - 1, look.accent);
}

/** Four legs: hounds, foxes, things of iron. */
function beast(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  if (has('ribs')) return ribs(g);
  if (has('notyet')) return notyet(g);
  const trot = pose === 'idle' ? s1(t * 2.4 + ph) : 0;
  const crouch = pose === 'windup' ? 3 : 0;
  const dx = lean * 1.5;
  const by = 18 + crouch;
  // Legs: a slow weight shift in idle, braced on the wind-up, stretched on the lunge.
  const legs: Array<[number, number, number]> = [
    [11, 1, 0],
    [15, -1, 1.5],
    [27, 1, 3],
    [31, -1, 4.5],
  ];
  for (const [lx, dir, p2] of legs) {
    const swing = pose === 'strike' ? dir * 3 : Math.round(trot * dir * 1.5 + s1(t * 1.2 + p2) * 0.4);
    f.line(X(lx + dx), Y(by + 4), X(lx + dx + swing), Y(37), look.shade);
    f.line(X(lx + dx + 1), Y(by + 4), X(lx + dx + swing + 1), Y(37), look.shade);
  }
  // Body and tail.
  const tailUp = pose === 'windup' ? -6 : s1(t * 3 + ph) * 2;
  f.line(X(7 + dx), Y(by - 2), X(1 + dx), Y(by - 8 + tailUp), look.body);
  f.line(X(7 + dx), Y(by - 1), X(2 + dx), Y(by - 7 + tailUp), look.body);
  const breath = s1(t * 2 + ph) * 0.5;
  f.ellipse(X(20 + dx), Y(by), 13 * g.sc, (6.5 + breath) * g.sc, g.has('glass') ? (x, y) => ((x + y) % 4 === 0 ? INK.paper : (x * 3 + y) % 7 === 0 ? look.lit : EMPTY_INK) : g.side(20 + dx, 9));
  // Head: down and forward on the wind-up, up on a cast.
  const hy = by - 5 + (pose === 'windup' ? 4 : pose === 'cast' ? -5 : 0);
  const hx = 34 + dx + (pose === 'strike' ? 3 : 0);
  if (has('bellhead')) {
    f.poly([P(hx - 3, hy - 5), P(hx + 3, hy - 5), P(hx + 6, hy + 4), P(hx - 6, hy + 4)], (x) => (x < X(hx - 2) ? look.lit : look.body));
    const swing = pose === 'windup' ? -2 : s1(t * 4 + ph) * 1.2;
    f.plot(X(hx + swing), Y(hy + 5), INK.ink);
    f.plot(X(hx + swing), Y(hy + 6), look.shade);
  } else {
    f.ellipse(X(hx), Y(hy), 5 * g.sc, 4 * g.sc, has('glass') ? (x, y) => ((x + y) % 3 === 0 ? INK.paper : EMPTY_INK) : g.side(hx, 3));
    f.poly([P(hx + 3, hy - 1), P(hx + 9, hy + 1), P(hx + 3, hy + 3)], has('glass') ? INK.paper : look.body);
    f.poly([P(hx - 3, hy - 3), P(hx - 1, hy - 8), P(hx + 1, hy - 3)], look.shade);
    f.plot(X(hx + 2), Y(hy - 1), look.accent);
    if (pose === 'strike' || pose === 'windup') f.line(X(hx + 4), Y(hy + 2), X(hx + 8), Y(hy + 2), INK.ink);
  }
  if (has('iron')) {
    // A clapper hanging from its belly, swinging as it runs.
    const sw = s1(t * 4 + ph) * 3 + (pose === 'windup' ? -4 : 0);
    f.line(X(20 + dx), Y(by + 5), X(20 + dx + sw), Y(by + 12), INK.slate);
    f.ellipse(X(20 + dx + sw), Y(by + 13), 2, 2, INK.gold);
  }
  if (!has('glass')) f.outline(INK.ink);
  if (has('embers')) {
    for (let i = 0; i < 6; i++) {
      const life = (t * 0.9 + i / 6) % 1;
      f.plot(X(10 + i * 4 + dx), Y(by - 8 - life * 10), life < 0.4 ? INK.gold : life < 0.7 ? INK.ember : INK.rose);
    }
    for (let i = 0; i < 3; i++) if (s1(t * 2 + i * 2) > 0) f.plot(X(6 + i * 10), Y(38), INK.ember);
  }
  if (has('glass')) glints(g, 8 + dx, by - 7, 40 + dx, by + 6, 6, INK.gold);
}

/** Wings: moths, crows, bats. */
function flyer(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  if (has('ray')) return ray(g);
  if (has('lull')) return lull(g);
  if (has('ashwind')) {
    // Ash given to the wind long ago and never let settle: a turning column of grey, embers in it,
    // something like a face where it is thickest. It leans into a gust to strike.
    const gust = pose === 'windup' ? -5 : pose === 'strike' ? 6 : 0;
    // A dense core first, so it reads as a body; then the loose ash turning round it.
    f.poly([P(14 + lean, 40), P(10 + lean + gust * 0.3, 24), P(8 + lean + gust * 0.6, 8), P(24 + lean + gust * 0.6, 8), P(22 + lean + gust * 0.3, 24), P(18 + lean, 40)], (x, y) => ((y + Math.floor(t * 10)) % 5 === 0 ? look.body : look.shade));
    for (let i = 0; i < 140; i++) {
      const h = (i % 70) / 70;
      const r = 4 + h * 10 + s1(t * 2 + i) * 1.5;
      const a = t * (2.4 - h) + i * 2.399 + ph;
      const x = 16 + lean + Math.cos(a) * r + gust * h;
      const y = 40 - h * 34 + Math.sin(a) * r * 0.25;
      const ink = i % 11 === 0 ? look.accent : i % 3 === 0 ? look.lit : look.body;
      f.rect(X(x), Y(y), 1.2 * g.sc, 1.2 * g.sc, ink);
    }
    // The face: two darker hollows and a mouth, where the ash is thickest.
    f.plot(X(15 + lean + gust * 0.5), Y(16), INK.ink);
    f.plot(X(18 + lean + gust * 0.5), Y(16), INK.ink);
    f.line(X(15 + lean + gust * 0.5), Y(19), X(18 + lean + gust * 0.5), Y(19), INK.ink);
    return;
  }
  const beat = pose === 'windup' ? -1 : pose === 'cast' ? 1.2 : s1(t * (has('moth') || has('prism') ? 7 : 9) + ph);
  const cx = 16 + lean * 1.5;
  const cy = 15 + (pose === 'strike' ? 3 : 0);
  const wing = (dir: number, ink: Paint): void => {
    const tipY = cy - 11 * beat;
    const tipX = cx + dir * (14 - Math.abs(beat) * 2);
    f.poly([P(cx, cy - 2), P(tipX, tipY), P(cx + dir * 12, cy + 4 + (has('bat') ? 3 : 0)), P(cx, cy + 3)], ink);
    if (has('bat')) {
      for (let k = 1; k <= 3; k++) f.line(X(cx), Y(cy), X(cx + dir * 4 * k), Y(tipY + (cy + 4 - tipY) * (k / 4)), INK.ink);
    }
  };
  let wingInk: Paint = look.body;
  if (has('prism')) {
    const bands = [INK.rose, INK.gold, INK.sage, INK.frost, INK.lilac, INK.plum, INK.ember];
    wingInk = (x, y) => bands[Math.abs(Math.floor((x - X(cx)) / 2 + (y - Y(cy)) / 3 + t * 2)) % bands.length];
  } else if (has('moth')) {
    wingInk = (x, y) => (Math.hypot(x - X(cx + (x > X(cx) ? 7 : -7)), y - Y(cy - 3)) < 2.2 ? look.accent : (x + y) % 6 === 0 ? look.shade : look.body);
  } else if (has('crow')) wingInk = (x) => (Math.abs(x - X(cx)) > 9 ? look.shade : look.body);
  wing(-1, wingInk);
  wing(1, wingInk);
  // Body.
  f.ellipse(X(cx), Y(cy + 1), 2.5 * g.sc, 5 * g.sc, has('crow') ? look.body : look.shade);
  if (has('crow')) {
    f.ellipse(X(cx + 3), Y(cy - 3), 3, 2.5, look.body);
    f.poly([P(cx + 5, cy - 4), P(cx + 10, cy - 3), P(cx + 5, cy - 2)], INK.brass);
    f.plot(X(cx + 4), Y(cy - 4), look.accent);
  } else {
    f.plot(X(cx - 1), Y(cy - 3), look.accent);
    f.plot(X(cx + 1), Y(cy - 3), look.accent);
  }
  if (has('moth') || has('prism')) {
    f.line(X(cx - 1), Y(cy - 4), X(cx - 4), Y(cy - 9), look.shade);
    f.line(X(cx + 1), Y(cy - 4), X(cx + 4), Y(cy - 9), look.shade);
  }
  if (has('bat')) {
    f.poly([P(cx - 2, cy - 4), P(cx - 3, cy - 8), P(cx - 1, cy - 5)], look.shade);
    f.poly([P(cx + 2, cy - 4), P(cx + 3, cy - 8), P(cx + 1, cy - 5)], look.shade);
  }
  f.outline(INK.ink);
  // Dust off the wings.
  if (has('moth') || has('prism')) {
    for (let i = 0; i < 4; i++) {
      const life = (t * 0.8 + i / 4 + ph) % 1;
      if (life < 0.7) f.plot(X(cx - 8 + i * 5), Y(cy + 6 + life * 14), look.lit);
    }
  }
}

/** Long things that crawl and coil: letters, leeches, card files, eels, the brood. */
function crawler(g: G): void {
  const { f, t, pose, ph, lean, X, Y, look, has } = g;
  const n = has('eel') ? 12 : has('cards') ? 9 : has('leech') ? 7 : has('letters') ? 6 : 10;
  const rear = pose === 'windup' ? 1 : pose === 'strike' ? -0.3 : pose === 'cast' ? 0.7 : 0;
  const speed = pose === 'idle' ? 2.2 : 4;
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1);
    const x = 3 + k * 38 + lean * 2 * k;
    const wave = s1(t * speed + ph - k * 5) * (has('eel') ? 3 : 1.5);
    // The head end rears up on the wind-up.
    const y = (has('leech') ? 15 : 18) + wave - (k > 0.65 ? (k - 0.65) * 34 * rear : 0) - (has('eel') ? Math.sin(k * Math.PI) * 14 : 0);
    const r = has('leech') ? 8.5 - Math.abs(k - 0.45) * 9 : has('brood') ? 3.2 : has('eel') ? 3.4 : has('letters') ? 5 : 3.2;
    if (has('cards')) {
      f.rect(X(x - 2.5), Y(y - 3.5), 5 * g.sc, 7 * g.sc, i % 2 ? INK.bone : INK.paper);
      f.line(X(x - 1.5), Y(y - 1), X(x + 1.5), Y(y - 1), INK.dust);
      f.line(X(x - 1.5), Y(y + 1), X(x + 1), Y(y + 1), INK.dust);
      f.line(X(x - 2), Y(y + 4), X(x - 3), Y(23), INK.slate);
      f.line(X(x + 2), Y(y + 4), X(x + 3), Y(23), INK.slate);
    } else if (has('letters')) {
      // Each segment a letter, half-made, legs of ink under it.
      const glyph = (i * 7 + Math.floor(t * 0.6)) % 4;
      const ink = i === n - 1 ? look.accent : i % 3 === 0 ? look.lit : look.body;
      const q = r * 0.75;
      if (glyph === 0) f.ellipse(X(x), Y(y), r, r * 1.2, (xx, yy) => (Math.abs(Math.hypot(xx - X(x), (yy - Y(y)) / 1.2) - r + 0.8) < 1.1 ? ink : EMPTY_INK));
      else if (glyph === 1) {
        thick(f, X(x - q), Y(y + q * 1.4), X(x), Y(y - q * 1.4), ink, 1.5);
        thick(f, X(x), Y(y - q * 1.4), X(x + q), Y(y + q * 1.4), ink, 1.5);
        f.line(X(x - q / 2), Y(y + q / 2), X(x + q / 2), Y(y + q / 2), ink);
      } else if (glyph === 2) {
        thick(f, X(x - q), Y(y - q * 1.4), X(x - q), Y(y + q * 1.4), ink, 1.5);
        f.line(X(x - q), Y(y - q * 1.4), X(x + q), Y(y - q * 1.4), ink);
        f.line(X(x - q), Y(y), X(x + q / 2), Y(y), ink);
      } else {
        thick(f, X(x - q), Y(y - q * 1.4), X(x + q), Y(y + q * 1.4), ink, 1.5);
        thick(f, X(x + q), Y(y - q * 1.4), X(x - q), Y(y + q * 1.4), ink, 1.5);
      }
      if (has('wet')) f.plot(X(x), Y(y + 4), INK.frost);
      f.line(X(x - 1), Y(y + r), X(x - 1 + s1(t * 6 + i) * 1.5), Y(23), INK.slate);
      f.line(X(x + 1), Y(y + r), X(x + 1 - s1(t * 6 + i) * 1.5), Y(23), INK.slate);
    } else {
      const shade: Paint = (xx, yy) => (yy < Y(y - r * 0.4) ? look.lit : yy > Y(y + r * 0.4) ? look.shade : look.body);
      f.ellipse(X(x), Y(y), r * g.sc, r * g.sc * (has('leech') ? 0.9 : 1), shade);
      if (has('tags') && i % 3 === 1) f.plot(X(x), Y(y), INK.gold);
      if (has('brood') && i % 2 === 0) f.plot(X(x), Y(y - 1), INK.lilac);
    }
    if (i === n - 1 && !has('letters') && !has('cards')) {
      // The head: eyes, and a mouth that opens to strike.
      f.plot(X(x + 1), Y(y - 1), look.accent);
      if (has('leech')) f.ellipse(X(x + 3), Y(y), 1.6, 2.2, pose === 'idle' ? INK.plum : INK.rose);
      else if (pose !== 'idle') f.line(X(x + 2), Y(y + 1), X(x + 5), Y(y + 2), INK.ink);
    }
  }
  if (has('eel') || has('wet')) {
    // The water it comes out of.
    for (let x = 0; x < 46; x += 2) if (s1(t * 2 + x * 0.6) > -0.3) g.f.plot(X(x), Y(23), INK.frost);
  }
  if (!has('letters')) f.outline(INK.ink);
}

/** Heaps and clouds: mud, tags, a shard of bell, an outline, a hedge, a margin note. */
function heap(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  const cx = 17 + lean;
  if (has('sitter')) return sitter(g);
  if (has('hearth')) {
    // A hunched heap of ash sitting on a stone hearth, its head bowed, its hands out to a fire that went out a
    // thousand years ago and still glows a little in the mouth of the hearth.
    const reach = pose === 'windup' ? 4 : pose === 'strike' ? 7 : s1(t * 0.9 + ph);
    for (let i = 0; i < 6; i++) f.rect(X(3 + i * 5), Y(35 + (i % 2)), 4 * g.sc, 6 * g.sc, i % 2 ? INK.dust : INK.bone);
    f.ellipse(X(17), Y(40), 5 * g.sc, 3.5 * g.sc, (x) => (Math.sin(t * 6 + x * 0.3) > 0 ? INK.gold : INK.ember));
    f.poly([P(6, 35), P(7, 24), P(11, 16), P(17 + lean, 12), P(22 + lean, 14), P(25, 22), P(26, 35)], (x, y) => ((x * 7 + y * 5) % 13 === 0 ? look.accent : g.side(16, 8)(x, y)));
    // The head, bowed toward the hearth.
    f.ellipse(X(22 + lean), Y(14), 3.6 * g.sc, 3.4 * g.sc, look.body);
    f.plot(X(23 + lean), Y(15), look.accent);
    f.plot(X(25 + lean), Y(15), look.accent);
    // Hands out to the warmth.
    f.line(X(23), Y(24), X(28 + reach), Y(30), look.lit);
    f.line(X(22), Y(26), X(27 + reach), Y(32), look.body);
    f.plot(X(28 + reach), Y(30), look.accent);
    f.outline(INK.ink);
    // Embers going up off its back.
    for (let i = 0; i < 4; i++) {
      const life = (t * 0.5 + i * 0.27 + ph) % 1;
      f.plot(X(12 + i * 3 + s1(t + i) * 1.5), Y(14 - life * 14), life < 0.6 ? look.accent : INK.slate);
    }
    return;
  }
  if (has('mud')) {
    const swell = s1(t * 1.1 + ph) * 1.5 + (pose === 'windup' ? 3 : 0);
    f.poly([P(2, 42), P(4, 26 - swell), P(10, 14 - swell), P(17 + lean, 10 - swell), P(25, 15 - swell), P(31, 27 - swell), P(33, 42)], (x, y) => ((x * 5 + y * 3) % 11 === 0 ? look.lit : g.side(17, 10)(x, y)));
    // A face pressed into it, weeping.
    f.ellipse(X(cx - 3), Y(22 - swell), 1.6, 2.4, INK.ink);
    f.ellipse(X(cx + 3), Y(22 - swell), 1.6, 2.4, INK.ink);
    f.ellipse(X(cx), Y(30 - swell), 2.5, pose === 'idle' ? 1.2 : 2.6, INK.ink);
    for (let i = 0; i < 2; i++) {
      const life = (t * 0.6 + i * 0.5) % 1;
      f.plot(X(cx - 3 + i * 6), Y(25 - swell + life * 12), INK.frost);
    }
    f.outline(INK.ink);
    return;
  }
  if (has('tags')) {
    // A cloud of brass tags, each on its own orbit, closing in on the wind-up.
    const tight = pose === 'windup' ? 0.6 : pose === 'strike' ? 1.3 : 1;
    for (let i = 0; i < 40; i++) {
      const a = t * (0.8 + (i % 5) * 0.15) + i * 2.4;
      const r = (6 + (i % 7) * 2) * tight;
      const x = cx + Math.cos(a) * r * 1.2;
      const y = 20 + Math.sin(a * 1.3) * r * 0.8;
      const edge = Math.sin(a * 2) > 0.3 || pose === 'windup';
      f.rect(X(x), Y(y), edge ? 1 : 3, 3, i % 4 === 0 ? INK.gold : edge ? look.shade : look.body);
    }
    return;
  }
  if (has('shard')) {
    // A curved piece of bell, tipped, ringing: rings go out from it on the hum.
    const tip = s1(t * 1.4 + ph) * 3 + lean;
    f.poly([P(8 + tip, 12), P(24 + tip, 8), P(28, 30), P(22, 34), P(20, 20), P(10, 22)], g.side(18, 8));
    f.line(X(8 + tip), Y(12), X(24 + tip), Y(8), INK.gold);
    f.outline(INK.ink);
    const ring = (t * 0.9) % 1;
    for (let a = 0; a < 6.28; a += 0.35) f.plot(X(18 + Math.cos(a) * (8 + ring * 14)), Y(22 + Math.sin(a) * (5 + ring * 9)), ring < 0.5 ? INK.frost : INK.slate);
    return;
  }
  if (has('unwritten')) {
    // Only an outline: a person-shape drawn in dots, nothing inside, flickering.
    const pts: Array<[number, number]> = [[17, 2], [22, 6], [22, 12], [27, 16], [28, 30], [25, 42], [9, 42], [6, 30], [7, 16], [12, 12], [12, 6]];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      for (let k = 0; k < 1; k += 0.08) {
        if (s1(t * 6 + i * 3 + k * 20) < -0.75) continue;
        f.plot(X(ax + (bx - ax) * k + lean), Y(ay + (by - ay) * k), (i + Math.floor(k * 10)) % 3 ? look.lit : INK.paper);
      }
    }
    if (pose !== 'idle') f.plot(X(17 + lean), Y(9), INK.paper);
    return;
  }
  if (has('hedge')) {
    f.ellipse(X(17), Y(26), 15 * g.sc, 16 * g.sc, (x, y) => ((x * 3 + y * 7) % 9 === 0 ? look.lit : (x + y * 2) % 13 === 0 ? INK.panel : look.body));
    // The veil-fringe inside the hedge, and a hand raised to a mouth.
    const breathe = pose === 'windup' ? 3 : s1(t * 1.5 + ph) * 1.2;
    for (let x = 10; x < 25; x += 2) f.line(X(x), Y(18 - breathe), X(x + s1(t * 2 + x) * 0.8), Y(26), look.accent);
    f.ellipse(X(17 + lean), Y(22), 2.2, pose === 'cast' || pose === 'windup' ? 2.6 : 1, INK.ink);
    f.outline(INK.ink);
    return;
  }
  // A margin note: lines of handwriting shaped like a figure, arguing (they rewrite themselves).
  for (let r = 0; r < 12; r++) {
    const y = 6 + r * 3;
    const half = r < 3 ? 3 + r * 1.5 : r < 8 ? 8 : 8 - (r - 8) * 1.2;
    const jitter = Math.floor(t * 2 + r);
    for (let x = cx - half; x < cx + half; x += 1) {
      if (((Math.round(x) + jitter * 3 + r * 5) % 5) === 0) continue;
      f.plot(X(x + s1(t + r) * 0.5), Y(y + ((Math.round(x) + jitter) % 2)), r % 4 === 0 ? look.accent : look.lit);
    }
  }
  // Two underlines, struck on the tell.
  if (pose !== 'idle') {
    f.line(X(cx - 8), Y(41), X(cx + 8), Y(41), look.accent);
    f.line(X(cx - 7), Y(42), X(cx + 7), Y(42), look.accent);
  }
}

/** Big made things that walk: clay tablets, a bookcase, weight-glass, a pair of shears. */
function golem(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  if (has('casement')) return casement(g);
  if (has('steeple')) return steeple(g);
  const step = s1(t * 1.1 + ph);
  const tilt = lean * 1.5 + (pose === 'idle' ? step * 0.6 : 0);
  if (has('monolith')) {
    // One stone of a hilltop ring, worn smooth by a thousand years of wind and never marked; only a hollow at
    // shoulder height in the shape of a hand, lit from inside. It walks by rocking from corner to corner.
    const rock = pose === 'windup' ? -4 : pose === 'strike' ? 5 : step * 1.2;
    const sh = (x: number, y: number) => (x < X(12 + rock * 0.4) ? look.lit : (x + y) % 17 === 0 ? look.shade : look.body);
    f.poly([P(6 + rock * 0.2, 70), P(4 + rock * 0.6, 34), P(8 + rock, 10), P(16 + rock, 4), P(24 + rock, 9), P(27 + rock * 0.6, 36), P(26 + rock * 0.2, 70)], sh);
    // The hand-hollow.
    const hx = 15 + rock * 0.8;
    f.ellipse(X(hx), Y(30), 3 * g.sc, 3.6 * g.sc, look.accent);
    for (let k = -2; k <= 2; k++) f.line(X(hx + k * 1.1), Y(27), X(hx + k * 1.4), Y(23 - (k === 0 ? 1.5 : 0)), look.accent);
    f.plot(X(hx), Y(30), INK.paper);
    f.outline(INK.ink);
    return;
  }
  if (has('footing')) {
    // The footings of a house with no name over its door: a low wall of stones, three steps going up its
    // side to nothing, a hearthstone held up like a fist, moss in the joints. It walks on its corner-stones.
    const lift = pose === 'windup' ? -8 : pose === 'strike' ? 4 : step * 0.8;
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 6; i++) {
        const w = 5 + ((i + row) % 2);
        const x = 2 + i * 5 + (row % 2) * 2 + tilt * (row / 4);
        const y = 62 - row * 6;
        f.rect(X(x), Y(y), w * g.sc, 5 * g.sc, (xx, yy) => ((xx * 3 + yy) % 11 === 0 ? look.accent : (i + row) % 3 === 0 ? look.lit : look.body));
      }
    }
    // Steps up the left side, going nowhere.
    for (let k = 0; k < 3; k++) f.rect(X(-4 + k * 2 + tilt), Y(62 - k * 6), (6 - k * 2) * g.sc, 6 * g.sc, look.lit);
    // Corner-stones for feet.
    f.rect(X(4), Y(68 + Math.max(0, step)), 5 * g.sc, 4 * g.sc, look.shade);
    f.rect(X(26), Y(68 + Math.max(0, -step)), 5 * g.sc, 4 * g.sc, look.shade);
    // The hearthstone, raised over the wall.
    f.rect(X(18 + tilt), Y(34 + lift), 10 * g.sc, 6 * g.sc, (xx) => (xx < X(20 + tilt) ? look.lit : look.shade));
    f.line(X(22 + tilt), Y(40 + lift), X(22 + tilt), Y(44), look.body);
    f.outline(INK.ink);
    return;
  }
  if (has('tablets')) {
    // Stacked tablets, each a little off the one below; the top one grinds back on the wind-up.
    for (let i = 0; i < 6; i++) {
      const y = 66 - i * 11;
      const w = 22 - Math.abs(i - 2) * 2;
      const off = tilt * (i / 5) + s1(t * 0.8 + i) * 0.5;
      f.rect(X(16 - w / 2 + off), Y(y), w * g.sc, 10 * g.sc, (x, yy) => ((x + yy * 3) % 9 === 0 ? look.lit : i % 2 ? look.body : look.shade));
      // Names pressed into each one.
      for (let k = 0; k < 4; k++) f.plot(X(16 - w / 2 + off + 3 + k * 4), Y(y + 4), INK.ink);
      if (i === 5 && (pose === 'windup' || pose === 'cast')) f.line(X(16 - w / 2 + off), Y(y), X(16 + w / 2 + off), Y(y + 10), look.accent);
    }
    f.rect(X(9), Y(72), 4 * g.sc, 4 * g.sc, look.shade);
    f.rect(X(19), Y(72), 4 * g.sc, 4 * g.sc, look.shade);
    f.outline(INK.ink);
    return;
  }
  if (has('shelves')) {
    const open = pose === 'windup' ? 6 : pose === 'strike' ? 2 : Math.max(0, s1(t * 0.7 + ph) * 2);
    f.rect(X(3 + tilt), Y(6), 26 * g.sc, 66 * g.sc, look.body);
    for (let r = 0; r < 5; r++) {
      const y = 9 + r * 12;
      f.line(X(4 + tilt), Y(y + 10), X(28 + tilt), Y(y + 10), look.lit);
      // Spines, their colours shifting as the books shuffle.
      for (let b = 0; b < 10; b++) {
        const ink = [INK.rose, INK.sage, INK.frost, INK.bone, INK.lilac, INK.gold][(b + r * 3 + Math.floor(t * 0.5 + b * 0.3)) % 6];
        f.rect(X(5 + b * 2.3 + tilt), Y(y + 1 + ((b * 7 + r) % 3)), 1.6, 9 - ((b * 7 + r) % 3), ink);
      }
    }
    // The doors swing out on the tell.
    f.poly([P(3 + tilt, 6), P(3 + tilt - open, 8), P(3 + tilt - open, 70), P(3 + tilt, 72)], look.shade);
    f.poly([P(29 + tilt, 6), P(29 + tilt + open, 8), P(29 + tilt + open, 70), P(29 + tilt, 72)], look.shade);
    f.rect(X(6), Y(72), 3, 4, look.shade);
    f.rect(X(24), Y(72), 3, 4, look.shade);
    f.outline(INK.ink);
    return;
  }
  if (has('weight')) {
    // A block of weight-glass, the dark of everything remembered at its heart, the air bending in toward it.
    const pulse = s1(t * 1.6 + ph);
    f.poly([P(6 + tilt, 14), P(26 + tilt, 10), P(30, 70), P(2, 72)], (x, y) => ((x + y) % 6 === 0 ? INK.paper : x < X(10) ? look.lit : x > X(24) ? look.shade : look.body));
    f.ellipse(X(16 + tilt / 2), Y(40), (5 + pulse) * g.sc, (8 + pulse) * g.sc, look.accent);
    f.outline(INK.ink);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.28 + t * 0.4;
      const r = 22 - ((t * 6 + i * 3) % 10);
      f.plot(X(16 + Math.cos(a) * r), Y(40 + Math.sin(a) * r * 1.6), INK.slate);
    }
    return;
  }
  // The Censor: tall and thin, a pair of shears for a head, strips of cut paper falling off it.
  const open = pose === 'windup' ? 0.7 : pose === 'strike' ? 0 : 0.25 + s1(t * 2 + ph) * 0.1;
  f.poly([P(12 + tilt, 24), P(20 + tilt, 24), P(22, 72), P(10, 72)], g.side(16, 5));
  for (const dir of [-1, 1]) {
    const a = -Math.PI / 2 + dir * open;
    f.line(X(16 + tilt), Y(24), X(16 + tilt + Math.cos(a) * 18), Y(24 + Math.sin(a) * 20), INK.frost);
    f.line(X(16 + tilt + 1), Y(24), X(16 + tilt + 1 + Math.cos(a) * 17), Y(24 + Math.sin(a) * 19), look.lit);
  }
  f.ellipse(X(16 + tilt), Y(26), 2.5, 2.5, look.accent);
  f.outline(INK.ink);
  for (let i = 0; i < 5; i++) {
    const life = (t * 0.5 + i / 5) % 1;
    f.rect(X(8 + i * 4), Y(30 + life * 40), 1, 3, INK.bone);
  }
}

/** A crab of salt, or a walking glass seedling. */
function crab(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look, has } = g;
  const claw = pose === 'windup' ? -6 : pose === 'strike' ? 3 : s1(t * 1.4 + ph) * 1;
  const dx = lean;
  for (let i = 0; i < 4; i++) {
    const lx = 8 + i * 6 + dx;
    const sw = s1(t * 3 + i * 1.3 + ph) * 1.2;
    f.line(X(lx), Y(16), X(lx - 3 + sw), Y(26), look.shade);
  }
  f.ellipse(X(18 + dx), Y(15), 12 * g.sc, 6 * g.sc, g.side(18 + dx, 8));
  if (has('spikes')) {
    for (let i = 0; i < 6; i++) {
      const x = 9 + i * 3.5 + dx;
      const h = 4 + ((i * 5) % 4) + (has('glass') ? 3 : 0);
      f.poly([P(x - 1.5, 11), P(x, 11 - h), P(x + 1.5, 11)], i % 2 ? look.lit : INK.paper);
    }
  }
  for (const [cx, dir] of [[29, 1], [7, -1]] as Array<[number, number]>) {
    f.line(X(cx + dx), Y(15), X(cx + dx + dir * 3), Y(10 + claw), look.body);
    f.ellipse(X(cx + dx + dir * 4), Y(8 + claw), 3 * g.sc, 2.4 * g.sc, look.lit);
    f.line(X(cx + dx + dir * 4), Y(8 + claw), X(cx + dx + dir * 7), Y(7 + claw - (pose === 'idle' ? 0 : 2)), INK.ink);
  }
  f.plot(X(22 + dx), Y(12), look.accent);
  f.plot(X(25 + dx), Y(12), look.accent);
  f.outline(INK.ink);
  if (has('glass')) glints(g, 6, 4, 32, 20, 5, INK.gold);
}

/** A boat with no one in it. */
function boat(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, look } = g;
  const tilt = (pose === 'windup' ? -2 : pose === 'strike' ? 2 : s1(t * 1.2 + ph) * 0.8) + lean * 0.3;
  f.poly([P(2, 18 - tilt), P(44, 16 + tilt), P(38, 26), P(8, 26)], g.side(23, 14));
  f.line(X(2), Y(18 - tilt), X(44), Y(16 + tilt), look.lit);
  // The pole standing in the stern, and the prow lantern that lights itself.
  f.line(X(10), Y(17 - tilt), X(6), Y(0), INK.brass);
  f.line(X(42), Y(16 + tilt), X(42), Y(8 + tilt), INK.brass);
  const lit = pose !== 'idle' || s1(t * 0.7 + ph) > 0.6;
  f.rect(X(41), Y(8 + tilt), 3, 4, lit ? look.accent : INK.slate);
  f.outline(INK.ink);
  for (let x = 0; x < 46; x += 2) if (s1(t * 2 + x * 0.5) > -0.2) f.plot(X(x), Y(28), INK.frost);
}

// ------------------------------------------------------------------ the sea's own (waters.ts)

/** A window of Vell with the lamp still lit in it, and whoever sat up at it grown into the glass. It walks on its curtains. */
function casement(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const sw = s1(t * 1.1 + ph) * 0.8 + lean * 1.1;
  // The curtains, let down under the sill, go along the ground a hem at a time.
  for (let i = 0; i < 7; i++) {
    const x = 3 + i * 3.8 + sw;
    const drag = s1(t * 1.8 + i * 0.9 + ph) * 2.2;
    f.poly([P(x, 59), P(x + 3.8, 59), P(x + 3.2 + drag, 74 - (i % 2) * 2), P(x + 0.4 + drag, 75 - (i % 3))], i % 2 ? INK.rose : INK.plum);
  }
  // The frame, with a course of the wall's brick still round it.
  f.poly([P(0 + sw, 12), P(3 + sw, 6), P(29 + sw, 5), P(32 + sw, 13), P(32 + sw, 60), P(0 + sw, 60)], (x, y) => ((y - Math.floor(Y(0))) % 5 === 0 || (x + ((Math.floor(y / 5) % 2) * 3)) % 7 === 0 ? look.shade : look.body));
  f.rect(X(3 + sw), Y(9), 26 * sc, 50 * sc, look.lit);
  // The pane: a lamp low on the right of it, and the room going brown behind.
  const lx = X(23 + sw);
  const ly = Y(49);
  const glow = 10 + s1(t * 5 + ph) * 0.8;
  f.rect(X(5 + sw), Y(11), 22 * sc, 46 * sc, (x, y) => {
    const d = Math.hypot(x - lx, (y - ly) * 0.8) / sc;
    return d < glow ? INK.gold : d < glow + 7 ? INK.brass : d < glow + 17 ? INK.plum : INK.panel;
  });
  // Whoever it was: shoulders, a neck, a face pressed so long to the glass that it has taken the glass's flatness.
  f.poly([P(5 + sw, 57), P(5 + sw, 45), P(9 + sw, 41), P(15 + sw, 41), P(19 + sw, 46), P(20 + sw, 57)], INK.slate);
  f.rect(X(10 + sw), Y(36), 4 * sc, 7 * sc, look.body);
  f.ellipse(X(12 + sw), Y(28), 6 * sc, 9 * sc, look.lit);
  const blink = Math.sin(t * 0.9 + ph) > 0.992 ? 0.4 : 1.5;
  f.ellipse(X(10 + sw), Y(27), 1.3 * sc, blink * sc, INK.ink);
  f.ellipse(X(15 + sw), Y(27), 1.3 * sc, blink * sc, INK.ink);
  f.line(X(11 + sw), Y(33), X(14.5 + sw), Y(33), INK.plum);
  // The glazing bars go across all of it; where they cross the face the skin has healed round them.
  f.rect(X(17.5 + sw), Y(11), 1.4, 46 * sc, look.lit);
  f.rect(X(5 + sw), Y(40), 22 * sc, 1.4, look.lit);
  f.plot(X(17 + sw), Y(25), INK.rose);
  f.plot(X(17 + sw), Y(31), INK.rose);
  // Hands flat on the glass. The near one comes away to knock.
  const palm = (x: number, y: number, ink: number): void => {
    f.ellipse(X(x), Y(y), 2.1 * sc, 2.3 * sc, ink);
    for (let k = -2; k <= 2; k++) f.line(X(x + k * 0.9), Y(y - 1), X(x + k * 1.35), Y(y - 5.5 + Math.abs(k) * 0.8), ink);
  };
  palm(9 + sw, 52, look.lit);
  if (pose === 'strike') {
    // Through it: the arm comes out of the pane, and the pane goes out from it in lines.
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + 0.3;
      f.line(X(22 + sw), Y(36), X(22 + sw + Math.cos(a) * 9), Y(36 + Math.sin(a) * 13), INK.paper);
    }
    thick(f, X(20 + sw), Y(43), X(35 + sw), Y(35), look.body, 3);
    f.ellipse(X(36 + sw), Y(34.5), 2.6 * sc, 3 * sc, look.lit);
  } else palm(pose === 'windup' || pose === 'cast' ? 22 + sw : 20 + sw, pose === 'windup' || pose === 'cast' ? 24 : 50 + s1(t * 0.8) * 0.4, look.lit);
  // The sill, and the lamp on it.
  f.rect(X(-1 + sw), Y(57), 34 * sc, 3.5 * sc, look.lit);
  f.rect(X(22 + sw), Y(53), 2.6 * sc, 4 * sc, INK.brass);
  f.ellipse(X(23.2 + sw), Y(50), 1.1 * sc, (2.4 + s1(t * 8) * 0.5) * sc, INK.paper);
  f.outline(INK.ink);
}

/** A woman round a mooring post, or a mooring post with a woman round it: she held a rope until there was more rope than her. */
function mooring(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const pull = pose === 'windup' ? -3 : pose === 'strike' ? 3 : s1(t * 0.9 + ph) * 0.9;
  // The post, leaning the way the boat went.
  f.poly([P(8, 73), P(9.5 + lean * 0.4, 12), P(14.5 + lean * 0.4, 12), P(16, 73)], (x, y) => (x < X(10.5) ? INK.brass : (y + x * 3) % 13 === 0 ? INK.panel : INK.plum));
  f.ellipse(X(12 + lean * 0.4), Y(12), 3.6 * sc, 1.8 * sc, INK.brass);
  // Her body: turn over turn of wet rope, from the hem up, and in between the turns, her.
  for (let i = 0; i < 12; i++) {
    const y = 64 - i * 3.4;
    const w = 8.6 - Math.abs(i - 4) * 0.45 + s1(t * 1.6 + i * 0.7 + ph) * 0.3;
    const cx = 12 + pull * (i / 12) * 0.8;
    thick(f, X(cx - w), Y(y + 1.4), X(cx + w), Y(y - 1.4), i % 3 === 1 ? look.body : i % 3 === 2 ? look.lit : INK.bone, 2.6 * sc);
    for (let k = -3; k <= 3; k++) f.plot(X(cx + k * 2.3), Y(y - k * 0.4), look.shade);
  }
  const hx = 12 + pull + lean * 0.5;
  // The hair is rope too, unlaid, and goes down into the water behind her.
  for (let k = 0; k < 5; k++) {
    let px = X(hx - 3 - k * 0.5);
    let py = Y(13 + k);
    for (let j = 1; j <= 7; j++) {
      const nx = X(hx - 4 - k * 0.9 - j * 0.5 + s1(t * 1.4 + j * 0.8 + k) * 0.9);
      const ny = Y(13 + k + j * 7.6);
      f.line(px, py, nx, ny, k % 2 ? look.body : look.lit);
      px = nx;
      py = ny;
    }
  }
  // Her face, laid along the post with its eyes shut.
  f.ellipse(X(hx), Y(16), 4.4 * sc, 6 * sc, (x) => (x > X(hx + 2) ? look.body : INK.bone));
  f.line(X(hx - 0.5), Y(15), X(hx + 1.4), Y(15.6), INK.ink);
  f.line(X(hx + 2.4), Y(15.4), X(hx + 3.8), Y(15), INK.ink);
  f.line(X(hx), Y(19), X(hx + 2.4), Y(19), INK.plum);
  // The arm that throws: rope from the shoulder, and a loop at the end of it where a hand would be.
  const end: Record<string, [number, number]> = { idle: [21, 47], guard: [20, 34], windup: [3, 4], strike: [33, 33], cast: [19, 6], fallen: [20, 60] };
  const [ex, ey] = end[pose] ?? end.idle;
  thick(f, X(hx + 4), Y(26), X(ex), Y(ey), look.lit, 2);
  const r = pose === 'strike' ? 5.5 : pose === 'idle' ? 3.2 : 4.6;
  f.ellipse(X(ex + (pose === 'strike' ? 5 : 0)), Y(ey + (pose === 'idle' ? r + 1 : 0)), r * sc, r * 1.15 * sc, (x, y) => {
    const d = Math.hypot(x - X(ex + (pose === 'strike' ? 5 : 0)), (y - Y(ey + (pose === 'idle' ? r + 1 : 0))) / 1.15) / sc;
    return d > r - 1.5 ? INK.bone : EMPTY_INK;
  });
  f.outline(INK.ink);
  // Weed and barnacles round the foot, and the drip off her elbow.
  for (let i = 0; i < 6; i++) f.plot(X(6 + i * 2.2), Y(70 - (i % 3) * 3), i % 2 ? INK.sage : look.accent);
  for (let i = 0; i < 3; i++) f.plot(X(5 + i * 7), Y(62 + ((t * 0.7 + i / 3) % 1) * 10), look.accent);
}

/** A ray made of the register's own leaves, stuck together wet. On the side it lies down on you with, the names are backwards. */
function ray(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const beat = pose === 'windup' ? 1.1 : pose === 'strike' ? -0.9 : pose === 'cast' ? 0.8 : s1(t * 2 + ph);
  const cx = 16 + lean * 1.6;
  const cy = 15 + (pose === 'strike' ? 4 : 0);
  const tip = (d: number): [number, number] => [cx + d * (16.5 - Math.abs(beat) * 1.6), cy + 1 - beat * 8.5];
  // The tail: the ribbon that kept somebody's place.
  let px = X(cx - 1);
  let py = Y(cy + 7);
  for (let j = 1; j <= 6; j++) {
    const nx = X(cx - 1 - j * 1.2 + s1(t * 2.2 - j * 0.8 + ph) * 1.8);
    const ny = Y(cy + 7 + j * 2.1);
    thick(f, px, py, nx, ny, INK.rose, 1.4);
    px = nx;
    py = ny;
  }
  // The leaves, three deep, each a little off the one above.
  for (let k = 2; k >= 0; k--) {
    const o = k * 1.5;
    const [lx, ly] = tip(-1);
    const [rx, ry] = tip(1);
    f.poly([P(cx, cy - 8 + o), P(cx + 6, cy - 5 + o), P(rx, ry + o), P(cx + 7, cy + 5 + o), P(cx, cy + 9 + o * 0.6), P(cx - 7, cy + 5 + o), P(lx, ly + o), P(cx - 6, cy - 5 + o)], k === 0 ? look.lit : k === 1 ? look.body : look.shade);
  }
  // Two columns of names, ruled, and every line of them the wrong way round.
  for (let r = 0; r < 7; r++) {
    for (const d of [-1, 1]) {
      const y0 = cy - 4 + r * 1.9;
      const len = 5.5 + ((r * 5 + (d > 0 ? 3 : 0)) % 4);
      for (let i = 0; i < len; i++) {
        if ((i * 3 + r * 5 + (d > 0 ? 1 : 0)) % 5 === 0) continue;
        const k = i / 12;
        f.plot(X(cx + d * (1.6 + i)), Y(y0 - beat * 8.5 * k * k * 1.6), r === 3 && d > 0 ? look.accent : INK.dust);
      }
    }
  }
  f.line(X(cx), Y(cy - 7), X(cx), Y(cy + 8), look.shade);
  // The holes it was filed by are what it looks at you with.
  f.ellipse(X(cx - 2.6), Y(cy - 4.6), 1.1 * sc, 1.1 * sc, INK.ink);
  f.ellipse(X(cx + 2.6), Y(cy - 4.6), 1.1 * sc, 1.1 * sc, INK.ink);
  // A corner that will not lie flat.
  f.poly([P(cx - 4, cy - 7), P(cx - 7, cy - 10 - Math.abs(beat)), P(cx - 7.5, cy - 5)], look.body);
  f.outline(INK.ink);
  for (let i = 0; i < 5; i++) {
    const life = (t * 0.8 + i / 5) % 1;
    f.plot(X(cx - 10 + i * 5), Y(cy + 7 + life * 12), i % 2 ? INK.plum : INK.slate);
  }
}

/** Someone in a kitchen chair, with a cup, who has sat so long that the sea has furnished them. The face has opened. */
function sitter(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const up = pose === 'strike' ? -7 : pose === 'windup' ? -2 : 0;
  const br = s1(t * 0.8 + ph) * 0.5;
  // The chair. It gets up when they do.
  const cy = up * 0.8;
  for (const [x0, y0, x1, y1] of [[5, 9, 6, 41], [9, 8, 9, 41], [21, 27, 22, 41], [6, 27, 22, 27], [5, 12, 9, 12], [5, 17, 9, 17]] as Array<[number, number, number, number]>) thick(f, X(x0), Y(y0 + cy), X(x1), Y(y1 + cy), INK.brass, 1.8 * sc);
  // Shins and slippers.
  const legs = pose === 'strike' ? 3 : 0;
  thick(f, X(22 + legs), Y(27 + up * 0.5), X(23 + legs * 2), Y(39), look.shade, 4 * sc);
  thick(f, X(19 + legs), Y(27 + up * 0.5), X(19 + legs), Y(39), look.body, 4 * sc);
  f.poly([P(17 + legs, 38), P(24 + legs, 38), P(26 + legs, 41.5), P(17 + legs, 41.5)], INK.rose);
  f.poly([P(21 + legs * 2, 38), P(27 + legs * 2, 38), P(30 + legs * 2, 41.5), P(21 + legs * 2, 41.5)], INK.plum);
  // The lap, the cardigan, the shawl gone to weed.
  f.poly([P(8, 28 + up), P(9 + lean, 13 + up), P(18 + lean, 12 + up), P(20 + lean, 22 + up), P(25, 23 + up), P(25, 30 + up * 0.6), P(9, 30 + up * 0.6)], (x, y) => ((x * 7 + y * 5) % 17 === 0 ? INK.bone : g.side(15, 8)(x, y)));
  for (let i = 0; i < 6; i++) f.line(X(8 + i * 1.8 + lean), Y(14 + up), X(6 + i * 1.7 + s1(t * 1.2 + i) * 0.8), Y(23 + up + (i % 3) * 2), i % 2 ? INK.sage : INK.teal);
  // Barnacles, in the places a hand would rest.
  for (let i = 0; i < 9; i++) f.ellipse(X(10 + ((i * 5) % 14)), Y(24 + up + ((i * 7) % 6)), 0.9 * sc, 0.8 * sc, i % 3 ? look.lit : INK.dust);
  // The arm, and the cup it has kept level all this time.
  const hx = pose === 'strike' ? 32 : pose === 'windup' ? 24 : pose === 'cast' ? 27 : 26;
  const hy = pose === 'strike' ? 17 : pose === 'cast' ? 14 : 19 + (pose === 'idle' ? s1(t * 9) * 0.35 : 0);
  thick(f, X(17 + lean), Y(17 + up), X(21), Y(22 + up), look.body, 2.6 * sc);
  thick(f, X(21), Y(22 + up), X(hx), Y(hy + up * 0.4), look.lit, 2.4 * sc);
  f.rect(X(hx - 2), Y(hy - 3 + up * 0.4), 5 * sc, 3.6 * sc, INK.paper);
  f.line(X(hx - 3), Y(hy + 1.4 + up * 0.4), X(hx + 4), Y(hy + 1.4 + up * 0.4), INK.bone);
  // The head: grey hair in a net, and where the face was, the flower that found the warm of it.
  const fx = 15 + lean * 1.4;
  const fy = 8 + up + br;
  f.ellipse(X(fx - 1), Y(fy), 5 * sc, 5.4 * sc, look.lit);
  f.outline(INK.ink);
  const open = pose === 'windup' || pose === 'strike' ? 9 : pose === 'cast' ? 8 : 6 + s1(t * 0.9 + ph) * 1.1;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * 6.283 + s1(t * 1.1 + i) * 0.12;
    const l = open * (0.75 + 0.25 * s1(i * 2.3 + t * 1.4));
    f.line(X(fx + 1.5 + Math.cos(a) * 1.6), Y(fy + Math.sin(a) * 1.8), X(fx + 1.5 + Math.cos(a) * l), Y(fy + Math.sin(a) * l * 1.05), i % 2 ? INK.rose : INK.paper);
  }
  f.ellipse(X(fx + 1.5), Y(fy), 2.2 * sc, 2.4 * sc, INK.plum);
  f.plot(X(fx + 1.5), Y(fy), INK.ink);
}

/** A cow of Low Sedge. The hide has gone from the barrel of her, and somebody has hung a lamp inside. */
function ribs(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const dx = lean * 1.6;
  const by = 16 + (pose === 'windup' ? 1.5 : 0);
  // Legs: slow, set down one at a time, silt to the hock.
  ([[8, 0], [12, 1.7], [28, 3.2], [32, 4.8]] as Array<[number, number]>).forEach(([lx, p], i) => {
    const sw = pose === 'strike' ? (i > 1 ? 3 : -2) : s1(t * 1.3 + p + ph) * 1.1;
    thick(f, X(lx + dx), Y(by + 6), X(lx + dx + sw * 0.4), Y(28), i % 2 ? look.shade : look.body, 3 * sc);
    thick(f, X(lx + dx + sw * 0.4), Y(28), X(lx + dx + sw), Y(37), INK.dust, 2 * sc);
  });
  // Inside her, first: the dark, and the lamp on its hook, swinging as she goes.
  f.ellipse(X(20 + dx), Y(by + 2), 12 * sc, 8.5 * sc, INK.panel);
  const sway = s1(t * 1.5 + ph) * 1.6 + (pose === 'windup' ? -3 : pose === 'strike' ? 4 : 0);
  f.ellipse(X(20 + dx + sway), Y(by + 3), 6.2 * sc, 5.8 * sc, (x, y) => ((x + y) % 2 === 0 ? INK.ember : INK.plum));
  f.line(X(20 + dx), Y(by - 6), X(20 + dx + sway), Y(by), INK.brass);
  f.ellipse(X(20 + dx + sway), Y(by + 3), 2.5 * sc, 3.2 * sc, look.accent);
  f.plot(X(20 + dx + sway), Y(by + 3), INK.paper);
  // Ribs over it, hoop by hoop.
  for (let i = 0; i < 6; i++) {
    const x = 11.5 + i * 3.3 + dx;
    const bow = 1.6 + (i < 3 ? i * 0.4 : (5 - i) * 0.4);
    let px = X(x + 1);
    let py = Y(by - 6);
    for (let k = 1; k <= 6; k++) {
      const a = (k / 6) * Math.PI;
      const nx = X(x + 1 - Math.sin(a) * bow);
      const ny = Y(by - 6 + (k / 6) * 15.5);
      f.line(px, py, nx, ny, INK.bone);
      f.line(px + 1, py, nx + 1, ny, INK.dust);
      px = nx;
      py = ny;
    }
  }
  // The hide she has left: rump, shoulder, and along the back, with the red still in it.
  f.poly([P(5 + dx, by + 6), P(4 + dx, by - 4), P(9 + dx, by - 7.5), P(12 + dx, by - 6), P(10 + dx, by + 1), P(10 + dx, by + 8)], look.body);
  f.poly([P(27 + dx, by + 8), P(28 + dx, by - 5), P(33 + dx, by - 7), P(36 + dx, by - 1), P(33 + dx, by + 7)], (x) => (x < X(30 + dx) ? look.lit : look.body));
  f.poly([P(8 + dx, by - 7.5), P(20 + dx, by - 6), P(32 + dx, by - 7.5), P(32 + dx, by - 5), P(20 + dx, by - 3.6), P(8 + dx, by - 5)], look.body);
  // The tail, and weed on it.
  f.line(X(5 + dx), Y(by - 4), X(2 + dx + s1(t * 2 + ph)), Y(by + 9), look.shade);
  f.plot(X(2 + dx + s1(t * 2 + ph)), Y(by + 10), INK.sage);
  // The head: down on the wind-up, up and calling on a cast.
  const hx = 38 + dx + (pose === 'strike' ? 3 : 0);
  const hy = by - 5 + (pose === 'windup' ? 7 : pose === 'cast' ? -5 : s1(t * 0.9 + ph) * 0.8);
  thick(f, X(33 + dx), Y(by - 2), X(hx), Y(hy), look.body, 5 * sc);
  f.poly([P(hx - 3, hy - 3), P(hx + 3, hy - 3), P(hx + 7, hy + 4), P(hx + 5, hy + 7), P(hx, hy + 5), P(hx - 3, hy + 2)], (x) => (x > X(hx + 4) ? INK.bone : look.lit));
  f.line(X(hx - 2), Y(hy - 3), X(hx - 5), Y(hy - 7), INK.paper);
  f.line(X(hx + 2), Y(hy - 3), X(hx + 4), Y(hy - 8), INK.paper);
  f.ellipse(X(hx + 1.5), Y(hy), 1.1 * sc, 1.2 * sc, INK.ink);
  f.plot(X(hx + 6), Y(hy + 5), INK.ink);
  if (pose === 'cast' || pose === 'strike') f.line(X(hx + 1), Y(hy + 5.5), X(hx + 6), Y(hy + 7.5), INK.ink);
  // Her bell.
  f.poly([P(35 + dx, by + 2), P(37 + dx, by + 2), P(38 + dx + sway * 0.2, by + 6), P(34 + dx + sway * 0.2, by + 6)], INK.brass);
  f.outline(INK.ink);
}

/** A crab that was looking for a shell and found a church. */
function steeple(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const step = s1(t * 1.2 + ph);
  const sway = lean * 1.4 + step * 0.5;
  const drop = pose === 'windup' ? 3 : pose === 'strike' ? -1 : 0;
  const tip = pose === 'strike' ? 9 : pose === 'windup' ? -3 : 0;
  // Legs first, folded under the nave, three to a side.
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lift = Math.max(0, s1(t * 2.4 + i * 2.1 + (d > 0 ? 3.1 : 0) + ph)) * 2.4;
      const kx = 16 + d * (10 + i * 2.6);
      thick(f, X(16 + d * 6), Y(62), X(kx), Y(56 + i * 3 - lift), INK.rose, 2.4 * sc);
      thick(f, X(kx), Y(56 + i * 3 - lift), X(16 + d * (9 + i * 4)), Y(75 - lift), INK.plum, 1.8 * sc);
    }
  }
  // The tower: coursed stone, a clock stopped, a door it can no longer use.
  f.poly([P(6 + sway, 38 + drop), P(26 + sway, 38 + drop), P(27, 64 + drop), P(5, 64 + drop)], (x, y) => (Math.floor(y - Y(0)) % 5 === 0 ? look.shade : (x + Math.floor((y - Y(0)) / 5) * 4) % 9 === 0 ? look.shade : x < X(11) ? INK.dust : look.body));
  f.ellipse(X(16 + sway), Y(45 + drop), 4 * sc, 4.4 * sc, INK.bone);
  f.line(X(16 + sway), Y(45 + drop), X(16 + sway), Y(41.8 + drop), INK.ink);
  f.line(X(16 + sway), Y(45 + drop), X(13.6 + sway), Y(45 + drop), INK.ink);
  f.poly([P(13, 64 + drop), P(13, 57 + drop), P(16, 53 + drop), P(19, 57 + drop), P(19, 64 + drop)], INK.panel);
  // The belfry, with the bell in it, lit from somewhere under.
  f.rect(X(7 + sway), Y(28 + drop), 18 * sc, 10 * sc, look.shade);
  const ring = pose === 'cast' ? s1(t * 14) * 3 : s1(t * 1.6 + ph) * 1;
  f.poly([P(14 + sway, 29 + drop), P(18 + sway, 29 + drop), P(20 + sway + ring, 37 + drop), P(12 + sway + ring, 37 + drop)], look.accent);
  for (let i = 0; i < 4; i++) f.rect(X(7 + i * 5.6 + sway), Y(28 + drop), 1.4 * sc, 10 * sc, INK.dust);
  // The spire: slates, and the weathercock that turns to look.
  f.poly([P(5 + sway, 28 + drop), P(27 + sway, 28 + drop), P(16.6 + sway + tip, 4 + drop), P(15.4 + sway + tip, 4 + drop)], (x, y) => ((x + (Math.floor((y - Y(0)) / 3) % 2) * 2) % 4 === 0 ? look.shade : Math.floor(y - Y(0)) % 3 === 0 ? look.shade : x < X(14 + sway + tip * 0.5) ? look.lit : INK.teal));
  const wx = 16 + sway + tip;
  f.line(X(wx), Y(4 + drop), X(wx), Y(-1 + drop), INK.brass);
  const look2 = pose === 'idle' ? Math.sin(t * 0.6 + ph) : 1;
  f.line(X(wx - 3.5 * look2), Y(0 + drop), X(wx + 4 * look2), Y(0 + drop), INK.gold);
  f.plot(X(wx + 3 * look2), Y(-1.2 + drop), INK.gold);
  f.plot(X(wx - 3.4 * look2), Y(-1.6 + drop), INK.gold);
  // What lives in it: eyes on stalks at the door, and the claw it knocks with.
  for (const d of [-1, 1]) {
    f.line(X(16 + d * 1.5), Y(62 + drop), X(16 + d * 3 + step * 0.4), Y(57.5 + drop), INK.rose);
    f.ellipse(X(16 + d * 3 + step * 0.4), Y(57 + drop), 1.2 * sc, 1.2 * sc, INK.paper);
  }
  const cx = pose === 'strike' ? 36 : pose === 'windup' ? 26 : 31;
  const cy = pose === 'strike' ? 54 : pose === 'windup' ? 46 : 60 + step;
  thick(f, X(22), Y(64), X(cx - 3), Y(cy + 2), INK.rose, 3 * sc);
  f.ellipse(X(cx), Y(cy), 4.6 * sc, 3.4 * sc, INK.rose);
  f.poly([P(cx + 1, cy - 2.5), P(cx + 8, cy - 2 - (pose === 'windup' ? 3 : 1)), P(cx + 4, cy)], INK.bone);
  f.poly([P(cx + 1, cy + 2), P(cx + 8, cy + 2), P(cx + 4, cy + 0.4)], INK.bone);
  f.outline(INK.ink);
}

/** A jelly as clear as a night-light, going up and down, with a child curled in the middle of it who has not woken yet. */
function lull(g: G): void {
  const { f, t, pose, ph, lean, X, Y, sc, look } = g;
  const p = pose === 'windup' ? 1 : pose === 'strike' ? -1 : s1(t * 1.15 + ph);
  const cx = 16 + lean;
  const cy = 12 + (pose === 'cast' ? -2 : 0);
  const rx = 13.5 - p * 1.6;
  const ry = 9.5 + p * 1.6;
  // Ribbons, first, so the bell sits over them: lace, and cot-ribbon, and the strings of a mobile.
  for (let i = 0; i < 9; i++) {
    const x0 = cx - rx * 0.85 + (i / 8) * rx * 1.7;
    let px = X(x0);
    let py = Y(cy + 2);
    for (let j = 1; j <= 6; j++) {
      const reach = pose === 'strike' ? j * 1.6 : 0;
      const nx = X(x0 + s1(t * 1.5 - j * 0.7 + i * 1.1) * (0.5 + j * 0.35) + reach);
      const ny = Y(cy + 2 + j * (2.1 + (i % 3) * 0.35) - p * j * 0.25);
      if (i % 3 === 1) thick(f, px, py, nx, ny, INK.lilac, 1.8);
      else f.line(px, py, nx, ny, i % 3 ? INK.frost : INK.bone);
      px = nx;
      py = ny;
    }
    // At the end of the strings, the things that turned over somebody's bed.
    if (i % 3 === 0) {
      f.ellipse(px, py, 1.5, 1.5, i === 3 ? INK.gold : i === 6 ? INK.rose : INK.paper);
      f.plot(px + 1, py - 2, INK.gold);
    }
  }
  // The bell: solid at the rim, and thinner and thinner toward the middle, where it is only a gleam.
  const bx = X(cx);
  const yy = Y(cy);
  f.ellipse(bx, yy, rx * sc, ry * sc, (x, y) => {
    if (y > yy + 3.4 * sc) return EMPTY_INK;
    const d = Math.hypot((x - bx) / (rx * sc), (y - yy) / (ry * sc));
    if (d > 0.9) return look.lit;
    if (d > 0.76) return (x + y) % 2 ? look.body : look.shade;
    return (x * 2 + y * 3) % 7 === 0 ? look.body : (x + y) % 2 ? INK.slate : INK.panel;
  });
  // The one asleep: knees up, a thumb near the mouth, the breath going in when the bell does.
  const b = p * 0.4;
  f.ellipse(X(cx + 1.5), Y(cy - 0.5), (4.3 + b) * sc, (3 + b) * sc, look.accent);
  f.ellipse(X(cx - 3), Y(cy - 2.4), 2.7 * sc, 2.6 * sc, INK.bone);
  f.line(X(cx - 4.4), Y(cy - 2), X(cx - 3.2), Y(cy - 1.7), INK.plum);
  thick(f, X(cx - 0.5), Y(cy - 1), X(cx - 3), Y(cy + 0.4), INK.bone, 1.5);
  f.ellipse(X(cx + 4.6), Y(cy + 0.8), 1.7 * sc, 1.4 * sc, INK.bone);
  // The frill, opening and shutting.
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    const x = cx - rx + k * rx * 2;
    f.ellipse(X(x), Y(cy + 3 + s1(i * 1.9 + t * 2.3) * 0.5 - Math.sin(k * Math.PI) * -0.8), 1.1 * sc, 1 * sc, i % 2 ? INK.paper : INK.rose);
  }
  // A light along the top of it, sliding.
  const s = (t * 0.25 + ph) % 1;
  for (let i = 0; i < 5; i++) f.plot(X(cx - 7 + s * 9 + i), Y(cy - ry * 0.78 + Math.abs(s * 9 + i - 6) * 0.35), INK.paper);
}

/** The front of an animal, finished with love; and behind the shoulder, only what somebody had got down so far. */
function notyet(g: G): void {
  const { f, t, pose, ph, lean, P, X, Y, sc, look } = g;
  const dx = lean * 1.6;
  const by = 16;
  const idea = Math.floor(t * 0.45 + ph) % 3;
  // The back of it: guide lines, a circle for the haunch, three tries at a leg, none of them inked.
  const dash = (x0: number, y0: number, x1: number, y1: number, ink: number, gap = 3): void => {
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) * sc));
    for (let i = 0; i <= n; i++) if (i % gap) f.plot(X(x0 + ((x1 - x0) * i) / n), Y(y0 + ((y1 - y0) * i) / n), ink);
  };
  dash(0 + dx, by - 5, 24 + dx, by - 5, INK.slate, 2);
  dash(0 + dx, by + 6, 24 + dx, by + 6, INK.slate, 2);
  for (let a = 0; a < 6.283; a += 0.22) if (Math.floor(a / 0.22) % 3) f.plot(X(8 + dx + Math.cos(a) * 6.5), Y(by + 1 + Math.sin(a) * 6.5), look.shade);
  for (let k = 0; k < 3; k++) {
    const on = k === idea;
    const kx = 5 + k * 2.6 + dx;
    dash(kx, by + 6, kx - 3 + k * 2, by + 13, on ? look.lit : INK.slate, on ? 4 : 2);
    dash(kx - 3 + k * 2, by + 13, kx - 1 + k * 2.5, 37, on ? look.lit : INK.slate, on ? 4 : 2);
  }
  // A tail, tried twice.
  dash(2 + dx, by - 3, -2 + dx, by + 7 + s1(t * 2) * 2, idea === 1 ? look.lit : INK.slate);
  dash(2 + dx, by - 3, -4 + dx, by - 9 + s1(t * 2) * 2, idea === 2 ? look.lit : INK.slate);
  // Where it is getting to: the fill coming in from the shoulder, dot by dot, and not staying.
  const reach = 15 + s1(t * 0.7 + ph) * 3 + (pose === 'cast' ? -5 : 0);
  f.poly([P(8 + dx, by - 5), P(26 + dx, by - 6), P(26 + dx, by + 7), P(8 + dx, by + 6)], (x, y) => {
    const k = (x - X(reach + dx - 7)) / Math.max(1, X(26 + dx) - X(reach + dx - 7));
    return ((x * 7 + y * 11 + Math.floor(t * 3)) % 10) / 10 < k ? (y < Y(by - 2) ? look.lit : look.body) : EMPTY_INK;
  });
  // The front of it, done properly: chest, two legs with knees, a shoulder that has weight.
  f.ellipse(X(27 + dx), Y(by), 6.5 * sc, 7.5 * sc, (x, y) => (y < Y(by - 3) ? look.lit : x > X(30 + dx) ? INK.plum : look.body));
  const st = pose === 'strike' ? 4 : 0;
  const lift = pose === 'windup' ? -5 : Math.max(0, s1(t * 1.6 + ph)) * -1.5;
  thick(f, X(25 + dx), Y(by + 5), X(25 + dx - st * 0.4), Y(by + 13), look.body, 3 * sc);
  thick(f, X(25 + dx - st * 0.4), Y(by + 13), X(24 + dx), Y(37), look.body, 2.2 * sc);
  thick(f, X(30 + dx), Y(by + 4), X(32 + dx + st), Y(by + 12 + lift), look.lit, 3 * sc);
  thick(f, X(32 + dx + st), Y(by + 12 + lift), X(31 + dx + st * 1.6), Y(37 + lift), look.lit, 2.2 * sc);
  // The neck, and a kind face it has been given, which tries on ears.
  const hx = 35 + dx + (pose === 'strike' ? 4 : 0);
  const hy = by - 9 + (pose === 'windup' ? 3 : pose === 'cast' ? -3 : s1(t * 1.1 + ph) * 0.8);
  thick(f, X(29 + dx), Y(by - 4), X(hx - 1), Y(hy + 1), look.lit, 6 * sc);
  f.ellipse(X(hx), Y(hy), 4.4 * sc, 4.2 * sc, look.lit);
  f.poly([P(hx + 1, hy - 2.5), P(hx + 8, hy + 1), P(hx + 7.5, hy + 4), P(hx + 1, hy + 4)], look.body);
  if (idea === 0) {
    f.poly([P(hx - 3, hy - 3), P(hx - 4, hy - 10), P(hx - 0.5, hy - 4)], look.lit);
    f.poly([P(hx + 0.4, hy - 4), P(hx + 0.6, hy - 10), P(hx + 2.4, hy - 3)], look.body);
  } else if (idea === 1) {
    f.line(X(hx - 2), Y(hy - 3), X(hx - 6), Y(hy - 9), INK.bone);
    f.line(X(hx - 6), Y(hy - 9), X(hx - 3), Y(hy - 12), INK.bone);
    f.line(X(hx + 1), Y(hy - 4), X(hx + 4), Y(hy - 10), INK.bone);
    f.line(X(hx + 4), Y(hy - 10), X(hx + 2), Y(hy - 13), INK.bone);
  } else {
    f.poly([P(hx - 4, hy - 1), P(hx - 7, hy + 5), P(hx - 2, hy + 3)], look.body);
    f.poly([P(hx, hy - 4), P(hx + 3, hy - 8), P(hx + 3, hy - 3)], look.shade);
  }
  // One eye is right. The other is still only where it goes.
  f.ellipse(X(hx + 1.6), Y(hy - 0.8), 1.4 * sc, 1.5 * sc, INK.paper);
  f.ellipse(X(hx + 2), Y(hy - 0.7), 0.8 * sc, 0.9 * sc, look.accent);
  f.line(X(hx - 2.4), Y(hy - 1.8), X(hx - 0.6), Y(hy + 0.2), INK.slate);
  f.line(X(hx - 2.4), Y(hy + 0.2), X(hx - 0.6), Y(hy - 1.8), INK.slate);
  // The mouth, and, when it means it, more teeth than there was a plan for.
  f.line(X(hx + 3), Y(hy + 2.6), X(hx + 7.6), Y(hy + 2.4), INK.ink);
  if (pose === 'windup' || pose === 'strike') for (let i = 0; i < 7; i++) f.line(X(hx + 2 + i), Y(hy + 2.6), X(hx + 2 + i), Y(hy + 4.4 + (i % 3)), INK.paper);
}

/** Painted as nothing: lets a paint function leave a dot empty. */
const EMPTY_INK = EMPTY;

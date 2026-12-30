import { Element, FOES, Stats, StatusKind, UnitDef } from './data';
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
    names: [['kin_tollen2', 'Edda Tollen', 'Tollen’s mother. She had wax in her ears the morning the bells stopped saying her name, and never knew.'], ['kin_harl', 'Brother Harl', 'Rang the noon bell, and asked to be let off it.']],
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












// ------------------------------------------------------------------ the sea's own (waters.ts)










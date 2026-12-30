// Who lives where, and when they are about.
//
// It is the world's own business and not decoration: gulls and rats came up the river with the water, the crows of the
// Downs sit on the name-stones for the warmth, the bats of the Bellwold keep the hours. No bird has landed in the Glass
// Orchard for eighty years, until it is let go. On the Still, in the Blank Parish, in the Court, on the Ink Sea and past it,
// nothing lives, and that is said by there being nothing. The delta, a year on, is where they have all come back to.

import type { WildKind } from './kinds';

/** What it does here: a small scene of its own (index.ts). */
export type Way =
  /** Comes down on a roof, a post or a stone, has a look round, and goes. */
  | 'roof'
  /** Goes over, a long way off: one, or a few together. */
  | 'cross'
  /** Along the foot of the wall, in and out from behind things. */
  | 'wall'
  /** Across behind the people, with a stop in the middle. */
  | 'stroll'
  /** Already there when she comes to it, sitting. */
  | 'found'
  /** Swimming down the flooded street. */
  | 'swim'
  /** Standing in the shallows. */
  | 'wade'
  /** Up out of the water onto the edge, and back. */
  | 'pool'
  /** Across the open, and up on its haunches half way. */
  | 'field'
  /** Round a lamp. */
  | 'lamp'
  /** Hunting to and fro, overhead or over the reeds. */
  | 'air';

export interface Life {
  kind: WildKind;
  way: Way;
  /** How likely, against the others here. */
  w: number;
  /** The hours it is about: d day, a dawn, u dusk, n night. */
  at: string;
}
const e = (kind: WildKind, way: Way, w: number, at = 'daun'): Life => ({ kind, way, w, at });

/** The streets. `seldom`: how much longer between them than elsewhere. */
export const LIVES: Record<string, { seldom?: number; of: Life[] }> = {
  // Vell. Lamps, and so moths; doorsteps, and so cats; and whatever the cats are there for.
  row: { of: [e('cat', 'stroll', 3), e('cat', 'found', 3), e('moth', 'lamp', 3, 'aun'), e('rat', 'wall', 2, 'un'), e('crow', 'roof', 3, 'dau'), e('crow', 'cross', 1, 'dau'), e('bat', 'air', 1, 'u')] },
  market: { of: [e('cat', 'stroll', 2), e('cat', 'found', 2), e('moth', 'lamp', 3, 'aun'), e('rat', 'wall', 3), e('pigeon', 'roof', 3, 'dau'), e('crow', 'roof', 1, 'dau')] },
  steps: { of: [e('gull', 'roof', 3, 'dau'), e('gull', 'cross', 3, 'dau'), e('heron', 'wade', 3, 'dau'), e('rat', 'wall', 2, 'un'), e('moth', 'lamp', 2, 'un'), e('cat', 'stroll', 1), e('heron', 'cross', 1, 'au')] },
  // The stopped tower: what has got in by the louvres.
  tower: { seldom: 1.3, of: [e('bat', 'air', 3, 'un'), e('pigeon', 'roof', 3), e('moth', 'lamp', 1), e('rat', 'wall', 1)] },
  reedways: { of: [e('heron', 'wade', 3, 'dau'), e('frog', 'pool', 3), e('dragonfly', 'air', 3, 'da'), e('moth', 'lamp', 3, 'un'), e('gull', 'roof', 1, 'dau'), e('heron', 'cross', 1, 'dau'), e('bat', 'air', 2, 'un'), e('owl', 'roof', 1, 'n')] },
  tollhouse: { seldom: 1.3, of: [e('moth', 'lamp', 4), e('rat', 'wall', 2)] },
  // The Downs. Crows, on whatever is warm.
  kilnhold: { of: [e('crow', 'roof', 4, 'dau'), e('crow', 'cross', 2, 'dau'), e('rat', 'wall', 1, 'un'), e('owl', 'roof', 2, 'n'), e('moth', 'lamp', 1, 'n')] },
  moor: { of: [e('crow', 'roof', 4, 'dau'), e('crow', 'cross', 2, 'dau'), e('hare', 'field', 2), e('owl', 'roof', 3, 'n'), e('owl', 'cross', 1, 'n')] },
  ring: { seldom: 1.7, of: [e('crow', 'roof', 4), e('crow', 'cross', 1, 'dau')] },
  // Saltmere: the birds that follow the edge of the water, and what they follow it for.
  pans: { of: [e('wader', 'wade', 4), e('crab', 'stroll', 2), e('gull', 'cross', 2, 'dau'), e('gull', 'roof', 2, 'dau'), e('wader', 'cross', 1, 'dau'), e('moth', 'lamp', 1, 'n')] },
  cellars: { seldom: 1.6, of: [e('rat', 'wall', 3), e('crab', 'wall', 1)] },
  // Not a bird (see LET_GO). A moth, now and then, that has been at the light in the trees.
  orchard: { seldom: 1.8, of: [e('moth', 'air', 1, 'aun')] },
  motherpane: { seldom: 2, of: [e('moth', 'air', 1, 'aun')] },
  // Quire: pigeons under the glass, and the mice of the Registry have got bigger.
  canal: { of: [e('pigeon', 'roof', 4, 'dau'), e('cat', 'found', 2), e('cat', 'stroll', 1), e('rat', 'wall', 2, 'un'), e('moth', 'lamp', 2, 'un')] },
  registry: { seldom: 1.4, of: [e('moth', 'lamp', 3), e('rat', 'wall', 2), e('cat', 'found', 1)] },
  stacks: { seldom: 1.4, of: [e('moth', 'lamp', 3), e('rat', 'wall', 2)] },
  lanternroom: { seldom: 2, of: [e('moth', 'lamp', 2)] },
  belltown: { of: [e('pigeon', 'roof', 4, 'dau'), e('pigeon', 'cross', 1, 'dau'), e('bat', 'air', 3, 'un'), e('owl', 'roof', 3, 'un'), e('crow', 'roof', 1, 'da'), e('cat', 'found', 1), e('rat', 'wall', 1, 'n')] },
  evertower: { seldom: 1.2, of: [e('bat', 'air', 4, 'un'), e('pigeon', 'roof', 3), e('moth', 'air', 1)] },
  // The sea, and what is left standing in it.
  shoal: { of: [e('gull', 'roof', 4, 'dau'), e('gull', 'cross', 3, 'dau'), e('crab', 'stroll', 2), e('wader', 'wade', 2, 'dau'), e('owl', 'cross', 1, 'n')] },
  shards: { of: [e('gull', 'roof', 4, 'dau'), e('gull', 'cross', 3, 'dau'), e('crab', 'stroll', 2), e('wader', 'wade', 2, 'dau')] },
  kilnisle: { seldom: 1.3, of: [e('gull', 'roof', 3, 'dau'), e('gull', 'cross', 3, 'dau'), e('crab', 'wall', 1), e('crow', 'roof', 1, 'dau')] },
  // The Choir came up off the floor of the sea with what lived on it.
  nave: { seldom: 2, of: [e('crab', 'wall', 1)] },
  undercroft: { seldom: 1.8, of: [e('crab', 'wall', 1)] },
  // A year on.
  delta: { seldom: 0.3, of: [e('heron', 'cross', 2), e('gull', 'cross', 2), e('crow', 'cross', 1), e('dragonfly', 'air', 3, 'da'), e('hare', 'field', 3), e('pigeon', 'cross', 2, 'da'), e('wader', 'cross', 2), e('moth', 'air', 2, 'un'), e('moth', 'lamp', 2, 'un'), e('bat', 'air', 2, 'un'), e('owl', 'cross', 1, 'un')] },
};
/** The night the river is in the street: a rat that can swim, a gull that has come in to see. */
export const FLOODED: Life[] = [e('rat', 'swim', 3), e('gull', 'roof', 2), e('moth', 'lamp', 1), e('gull', 'cross', 1)];
/** The orchard, let go: "a bird has landed in a tree for the first time in eighty years". */
export const LET_GO: Life[] = [e('pigeon', 'roof', 2, 'dau'), e('pigeon', 'cross', 1, 'dau'), e('moth', 'air', 1, 'n')];
/** Who sits a storm out where it can be seen to. */
export const SHELTERS: ReadonlySet<string> = new Set(['cat found', 'rat wall', 'moth lamp', 'crab wall']);

/** Over a fight, a long way behind it: by the country it is in. (Under a roof there is nobody.) */
export const FAR: Record<string, Life[]> = {
  vell: [e('crow', 'cross', 2, 'dau'), e('gull', 'cross', 2, 'dau'), e('pigeon', 'cross', 2, 'da'), e('crow', 'roof', 1, 'dau'), e('bat', 'cross', 1, 'un'), e('owl', 'cross', 1, 'n')],
  wilds: [e('crow', 'cross', 3, 'dau'), e('heron', 'cross', 2, 'dau'), e('crow', 'roof', 2, 'dau'), e('owl', 'cross', 2, 'n'), e('bat', 'cross', 1, 'un')],
  reedways: [e('heron', 'cross', 3, 'dau'), e('gull', 'cross', 1, 'dau'), e('bat', 'cross', 2, 'un'), e('owl', 'cross', 1, 'n')],
  downs: [e('crow', 'cross', 3, 'dau'), e('crow', 'roof', 3, 'dau'), e('owl', 'cross', 2, 'n')],
  saltmere: [e('gull', 'cross', 3, 'dau'), e('wader', 'cross', 2), e('gull', 'roof', 1, 'dau')],
  quire: [e('pigeon', 'cross', 2, 'dau'), e('bat', 'cross', 1, 'un')],
  bellwold: [e('pigeon', 'cross', 3, 'dau'), e('crow', 'roof', 1, 'da'), e('bat', 'cross', 3, 'un'), e('owl', 'cross', 1, 'n')],
  mouth: [e('gull', 'cross', 3, 'daun'), e('heron', 'cross', 1, 'dau'), e('gull', 'roof', 1, 'dau')],
};
/** And named places nothing lives in, whatever country they are in. */
export const EMPTY: ReadonlySet<string> = new Set(['parish', 'court', 'still', 'choir', 'motherpane', 'inksea', 'edge']);

/** Which of them come down together, at most, when they go over. */
export const FLOCK: Partial<Record<WildKind, number>> = { crow: 5, gull: 3, pigeon: 5, wader: 6 };
/** Life size is 1 (and lit/fauna.ts draws the smallest a little over that already). The moths of Vell are the size of a hand. */
export const SIZE: Record<WildKind, number> = { cat: 1.12, rat: 1.35, crow: 1.2, gull: 1.2, heron: 1.1, pigeon: 1.2, owl: 1.2, bat: 1.4, moth: 1.7, dragonfly: 1.45, hare: 1.1, frog: 1.25, crab: 1.5, wader: 1.35 };
/** How tall it stands, and how far it is from its middle to its end (m). */
export const TALL: Record<WildKind, number> = { cat: 0.38, rat: 0.09, crow: 0.33, gull: 0.35, heron: 0.95, pigeon: 0.26, owl: 0.42, bat: 0.2, moth: 0.08, dragonfly: 0.08, hare: 0.45, frog: 0.09, crab: 0.12, wader: 0.2 };
export const LONG: Record<WildKind, number> = { cat: 0.42, rat: 0.26, crow: 0.6, gull: 0.75, heron: 0.95, pigeon: 0.42, owl: 0.65, bat: 0.3, moth: 0.12, dragonfly: 0.12, hare: 0.4, frog: 0.14, crab: 0.2, wader: 0.32 };
/** How fast it flies, or goes when it is frightened (m a second), and how near she can come first (m along the street). */
export const FAST: Record<WildKind, number> = { cat: 2.6, rat: 1.5, crow: 5.2, gull: 5.2, heron: 3.7, pigeon: 6.2, owl: 3.6, bat: 3.9, moth: 1.3, dragonfly: 2.6, hare: 5.5, frog: 1, crab: 0.5, wader: 5.6 };
export const SHY: Record<WildKind, number> = { cat: 0.55, rat: 1.7, crow: 1.9, gull: 1.7, heron: 2.6, pigeon: 1.4, owl: 1.0, bat: 0, moth: 0, dragonfly: 0, hare: 3.4, frog: 1.2, crab: 0.9, wader: 2.4 };
/** A hop as the body is drawn: how far it always is, for its size (m), or its feet would slide (lit/fauna.ts). */
export const HOP: Partial<Record<WildKind, number>> = { crow: 0.26 * 1.1, gull: 0.26 * 1.1, pigeon: 0.17 * 1.1, frog: 0.36 * 1.3 };
/** How long a body wants in one thing before it does the next: standing or sitting, before it goes; and getting up off the ground. */
export const HOLD = 0.25;
export const HOLD_CAT = 0.58;
export const RISE: Partial<Record<WildKind, number>> = { heron: 0.85 };

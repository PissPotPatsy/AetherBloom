// The cue sheet: what each story page plays, and what each place underfoot is made of. When a piece starts, stops and
// comes back is decided where it happens (walk.ts, main.ts); which room a place is, in acoustics.ts.

import type { Room } from './acoustics';
import type { Surface } from './foley';

// ------------------------------------------------------------------ floors

/** The streets that are not stone, as walk.ts names them (what lies over them, and where, is for the walk to say: Walk.floor). */
const FLOOR: Record<string, Surface> = {
  court: 'wood', tower: 'wood', reedways: 'wood', tollhouse: 'wood', stacks: 'wood', lanternroom: 'wood', loft: 'wood',
  kilnhold: 'ash', parish: 'ash', kilnisle: 'ash',
  moor: 'grass', ring: 'grass', orchard: 'grass', motherpane: 'grass', delta: 'grass',
  pans: 'salt',
  // Loose type, washed up like wrack; and the last shingle there is.
  inksea: 'gravel', edge: 'gravel',
  cellars: 'wet', undercroft: 'wet', shoal: 'wet', shards: 'wet',
  nave: 'shallow',
  // The first song, laid down in lines: hard and clear, and it answers a boot.
  deep: 'glass',
};
export const streetFloor = (street: string): Surface => FLOOR[street] ?? 'stone';

const GROUND: Record<string, Surface> = {
  road: 'gravel', river: 'gravel', shore: 'gravel', island: 'gravel', marsh: 'mud', stilts: 'wood', moor: 'grass', hill: 'grass', fields: 'grass',
  woods: 'grass', stones: 'grass', hamlet: 'gravel', kiln: 'ash', saltpan: 'salt', brine: 'salt', orchard: 'grass', reef: 'shallow', stacks: 'wood',
  cathedral: 'wood', tower: 'wood',
  // Aboard the Quiet it is her deck, whatever is under her.
  sea: 'wood', shallows: 'wood', inksea: 'wood', edge: 'wood',
};
/** A cell of the world (world.ts), on the road or fought on. */
export const cellFloor = (terrain: string): Surface => GROUND[terrain] ?? 'stone';

// ------------------------------------------------------------------ roofs

const SKY = new Set<Room>(['open', 'moor', 'shore', 'sea', 'reeds', 'woods', 'street', 'court', 'glass', 'void']);
/** Whether there is anything between the company and the sky. (Ledger Canal has its glass roof, but it is the street its music was written for.) */
export const roofed = (room: Room): boolean => room !== 'arcade' && !SKY.has(room);

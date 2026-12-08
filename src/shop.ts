import { Element, HEROES, HeroKey, ITEMS, Stats, UnitDef } from './data';

/**
 * Money, gear and the shop. Vell's money is marks: small brass coins, each stamped with a cut letter.
 * Each hero has a weapon slot (their own kind of weapon only) and a wear slot (most wearables suit anyone).
 */

export type Slot = 'weapon' | 'wear';

export interface Gear {
  id: string;
  name: string;
  slot: Slot;
  /** For a weapon, the one hero it suits. */
  who?: HeroKey;
  price: number;
  bonus: Partial<Stats>;
  /** Wearables that turn part of one element aside: the multiplier on damage of that kind. */
  guard?: Partial<Record<Element, number>>;
  desc: string;
}

export const GEAR: Gear[] = [
  // What each of them starts with.
  { id: 'sera0', name: "Lamplighter's Blade", slot: 'weapon', who: 'sera', price: 0, bonus: {}, desc: 'The blade every novice is given with her first wick.' },
  { id: 'bryn0', name: 'Barge Hook', slot: 'weapon', who: 'bryn', price: 0, bonus: {}, desc: 'An iron hook worn smooth on salt sacks.' },
  { id: 'linnet0', name: "Clerk's Pen", slot: 'weapon', who: 'linnet', price: 0, bonus: {}, desc: 'A steel nib from the Registry, still inky.' },
  { id: 'odalys0', name: 'Pyre Brand', slot: 'weapon', who: 'odalys', price: 0, bonus: {}, desc: 'A torch of bound reeds, lit from the pyre.' },
  { id: 'ilm0', name: 'Book of Storms', slot: 'weapon', who: 'ilm', price: 0, bonus: {}, desc: 'His own book. Fewer pages than it had.' },
  // Weapons.
  { id: 'sera1', name: 'Wick-Steel Blade', slot: 'weapon', who: 'sera', price: 220, bonus: { atk: 6 }, desc: 'Steel quenched in lamp oil. It holds an edge in the dark.' },
  { id: 'sera2', name: 'Brass Lantern-Blade', slot: 'weapon', who: 'sera', price: 420, bonus: { atk: 9, mag: 4 }, desc: 'A lamplighter-captain’s blade, a little lamp set in the guard.' },
  { id: 'bryn1', name: 'Salt-Iron Hook', slot: 'weapon', who: 'bryn', price: 200, bonus: { atk: 6, def: 2 }, desc: 'Iron cured in brine. Rust will not take it.' },
  { id: 'linnet1', name: 'Registry Nib', slot: 'weapon', who: 'linnet', price: 220, bonus: { mag: 6, res: 2 }, desc: 'A senior clerk’s nib. It writes before you finish thinking.' },
  { id: 'odalys1', name: 'Kiln Brand', slot: 'weapon', who: 'odalys', price: 240, bonus: { mag: 7 }, desc: 'Fired in a kiln on the Downs. It never quite goes out.' },
  { id: 'ilm1', name: 'Annotated Book', slot: 'weapon', who: 'ilm', price: 260, bonus: { mag: 6, mp: 8 }, desc: 'Someone else’s notes in the margins. They help.' },
  // Wearables.
  { id: 'gloves', name: 'Wax-Cloth Gloves', slot: 'wear', price: 90, bonus: { atk: 2, spd: 2 }, desc: 'A lamplighter’s gloves. Hot wax runs off them.' },
  { id: 'oilskin', name: 'Oilskin Coat', slot: 'wear', price: 120, bonus: { def: 5 }, desc: 'Keeps out the river, mostly.' },
  { id: 'wool', name: 'Salted Wool', slot: 'wear', price: 140, bonus: { def: 2, hp: 14 }, desc: 'A Saltmere jersey. It smells of the sea and it is very warm.' },
  { id: 'cloak', name: "Lamplighter's Cloak", slot: 'wear', price: 160, bonus: { def: 3, res: 4 }, desc: 'Grey, hooded, lined against the cold of the long rounds.' },
  { id: 'shawl', name: 'Ember-Stitched Shawl', slot: 'wear', price: 170, bonus: { mag: 2, res: 2 }, guard: { ember: 0.6 }, desc: 'Stitched with ash-thread. Fire slides off it.' },
  { id: 'veil', name: 'Mourning Veil', slot: 'wear', price: 200, bonus: { res: 5 }, guard: { umbral: 0.6 }, desc: 'Worn to the Reading by a widow. The dark finds it hard to see through.' },
];

export const gear = (id: string | null): Gear | undefined => (id ? GEAR.find((g) => g.id === id) : undefined);

/** Nan Tolly's stock in Act I: what the drowned hall still has on its shelves. */
export const ACT_ONE_STOCK = {
  items: [
    { id: 'tonic', price: 40 },
    { id: 'ether', price: 70 },
    { id: 'salt', price: 55 },
    { id: 'draught', price: 95 },
    { id: 'oil', price: 120 },
  ],
  weapons: ['sera1', 'sera2', 'bryn1', 'linnet1', 'odalys1'],
  wear: ['gloves', 'oilskin', 'wool', 'cloak', 'shawl', 'veil'],
};

/** What each fight pays, in marks. */
export const REWARD: Record<string, number> = { ferry: 120, oil: 160, court: 260 };

export interface Inventory {
  marks: number;
  items: Record<string, number>;
  /** Gear in the pack, not being worn or carried. */
  pack: string[];
  equip: Record<HeroKey, { weapon: string; wear: string | null }>;
}

export function freshInventory(): Inventory {
  const items: Record<string, number> = {};
  for (const it of ITEMS) items[it.id] = it.count;
  return {
    marks: 60,
    items,
    pack: [],
    equip: {
      sera: { weapon: 'sera0', wear: null },
      bryn: { weapon: 'bryn0', wear: null },
      linnet: { weapon: 'linnet0', wear: null },
      odalys: { weapon: 'odalys0', wear: null },
      ilm: { weapon: 'ilm0', wear: null },
    },
  };
}

export let inv: Inventory = freshInventory();

export function setInventory(next: Inventory | undefined): void {
  const base = freshInventory();
  if (!next) {
    inv = base;
    return;
  }
  inv = {
    marks: Math.max(0, Math.floor(next.marks ?? base.marks)),
    items: { ...base.items, ...(next.items ?? {}) },
    pack: Array.isArray(next.pack) ? next.pack.filter((id) => !!gear(id)) : [],
    equip: { ...base.equip, ...(next.equip ?? {}) },
  };
}

const STAT_KEYS: Array<keyof Stats> = ['hp', 'mp', 'atk', 'def', 'mag', 'res', 'spd', 'lck'];

export function bonusOf(key: HeroKey): Partial<Stats> {
  const e = inv.equip[key];
  const out: Partial<Stats> = {};
  for (const g of [gear(e.weapon), gear(e.wear)]) {
    if (!g) continue;
    for (const k of STAT_KEYS) if (g.bonus[k]) out[k] = (out[k] ?? 0) + (g.bonus[k] ?? 0);
  }
  return out;
}

/** A hero as they go into a fight: their stats with what they carry and wear. */
export function equippedDef(key: HeroKey): UnitDef {
  const base = HEROES.find((h) => h.id === key)!;
  const b = bonusOf(key);
  const stats = { ...base.stats };
  for (const k of STAT_KEYS) stats[k] += b[k] ?? 0;
  const wear = gear(inv.equip[key].wear);
  return { ...base, stats, affinities: { ...base.affinities, ...(wear?.guard ?? {}) } };
}

/** What putting a piece on a hero would change, stat by stat, against what they have on now. */
export function diff(key: HeroKey, g: Gear): Array<[string, number]> {
  const now = gear(g.slot === 'weapon' ? inv.equip[key].weapon : inv.equip[key].wear);
  const out: Array<[string, number]> = [];
  for (const k of STAT_KEYS) {
    const d = (g.bonus[k] ?? 0) - (now?.bonus[k] ?? 0);
    if (d) out.push([k.toUpperCase(), d]);
  }
  return out;
}

export function canWear(key: HeroKey, g: Gear): boolean {
  return g.slot === 'wear' || g.who === key;
}

/** Put a piece on: whatever it replaces goes back into the pack. */
export function equipPiece(key: HeroKey, id: string): void {
  const g = gear(id);
  if (!g || !canWear(key, g)) return;
  const i = inv.pack.indexOf(id);
  if (i >= 0) inv.pack.splice(i, 1);
  const e = inv.equip[key];
  const old = g.slot === 'weapon' ? e.weapon : e.wear;
  if (old) inv.pack.push(old);
  if (g.slot === 'weapon') e.weapon = id;
  else e.wear = id;
}

export function unwear(key: HeroKey): void {
  const e = inv.equip[key];
  if (e.wear) inv.pack.push(e.wear);
  e.wear = null;
}

export function owns(id: string): number {
  let n = inv.pack.filter((p) => p === id).length;
  for (const k of Object.keys(inv.equip) as HeroKey[]) {
    if (inv.equip[k].weapon === id) n++;
    if (inv.equip[k].wear === id) n++;
  }
  return n;
}

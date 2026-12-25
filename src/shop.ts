import { freshLevels, grownStats, skillsAt, tomeSkills } from './levels';
import { Element, HEROES, HeroKey, ITEMS, Stats, StatusKind, UnitDef } from './data';

/**
 * Money, gear and the shop. Vell's money is marks: small brass coins, each stamped with a cut letter.
 * Each hero has a weapon slot (their own kind of weapon only) and a wear slot (most wearables suit anyone).
 */

export type Slot = 'weapon' | 'wear';

/** What a piece does beyond the numbers. Every trait a hero carries is merged into one set in battle. */
export interface Traits {
  /** Plain attacks strike with this element. */
  strike?: Element;
  /** How much of that element's full force a plain attack carries, 0 to 1 (1 if unset). */
  blend?: number;
  /** Attacks and skills that land may leave this on the foe. */
  onHit?: { status: StatusKind; chance: number; turns: number };
  /** Begins every fight with these. */
  start?: Array<{ status: StatusKind; turns: number }>;
  /** MP back at the start of each of their turns. */
  mpTurn?: number;
  /** Added chance of a critical blow. */
  crit?: number;
  /** Skills of an element hit harder by this much (0.25 = a quarter more). */
  power?: Partial<Record<Element, number>>;
  /** Statuses that cannot take hold of them. */
  immune?: StatusKind[];
  /** Chance to shrug off being unmade. */
  keep?: number;
  /** Their healing heals this much more. */
  heals?: number;
  /** Words for blood: this share of every blow they take is paid out of their mana instead, while it lasts. */
  words?: number;
}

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
  traits?: Traits;
  desc: string;
}

export const GEAR: Gear[] = [
  // What each of them starts with.
  { id: 'sera0', name: "Lamplighter's Blade", slot: 'weapon', who: 'sera', price: 0, bonus: {}, desc: 'The blade every novice is given with her first wick.' },
  { id: 'bryn0', name: 'Barge Hook', slot: 'weapon', who: 'bryn', price: 0, bonus: {}, desc: 'An iron hook worn smooth on salt sacks.' },
  { id: 'linnet0', name: "Clerk's Pen", slot: 'weapon', who: 'linnet', price: 0, bonus: {}, desc: 'A steel nib from the Registry, still inky.' },
  { id: 'odalys0', name: 'Pyre Brand', slot: 'weapon', who: 'odalys', price: 0, bonus: {}, desc: 'A torch of bound reeds, lit from the pyre.' },
  { id: 'wren0', name: 'Pruning Hook', slot: 'weapon', who: 'wren', price: 0, bonus: {}, desc: 'A gardener’s long hook, its blade ground thin for glass. She holds it with hands she can’t feel.' },
  { id: 'tollen0', name: 'His Own Clapper', slot: 'weapon', who: 'tollen', price: 0, bonus: {}, desc: 'The iron tongue of his bell, worn bright where it strikes. It is also his voice.' },
  { id: 'ilm0', name: 'Book of Storms', slot: 'weapon', who: 'ilm', price: 0, bonus: {}, traits: { words: 0.25 }, desc: 'His own book. Fewer pages than it had. He pays for blows out of it.' },
  // Weapons.
  { id: 'sera1', name: 'Wick-Steel Blade', slot: 'weapon', who: 'sera', price: 320, bonus: { atk: 5 }, traits: { strike: 'radiant', blend: 0.6 }, desc: 'Steel quenched in lamp oil. It cuts with light, which the Choir cannot bear.' },
  // Found, never sold: on Aubel's bench, when every street of Vell is lit again (the side story Relighting Vell).
  { id: 'sera_shade', name: 'Aubel’s Shade', slot: 'weapon', who: 'sera', price: 0, bonus: { atk: 20, mag: 12, lck: 6 }, traits: { strike: 'radiant', blend: 1, power: { radiant: 0.4 }, crit: 0.1, mpTurn: 2 }, desc: 'Aubel’s last blade, with a lamp-shade for a guard, the shade cut with every name on Lampwrights’ Row. It cuts the way a name is read.' },
  { id: 'sera2', name: 'Brass Lantern-Blade', slot: 'weapon', who: 'sera', price: 600, bonus: { atk: 8, mag: 4 }, traits: { strike: 'radiant', blend: 0.8, power: { radiant: 0.25 }, crit: 0.05 }, desc: 'A lamplighter-captain’s blade, a little lamp set in the guard.' },
  { id: 'bryn1', name: 'Salt-Iron Hook', slot: 'weapon', who: 'bryn', price: 200, bonus: { atk: 6, def: 2 }, traits: { onHit: { status: 'slow', chance: 0.3, turns: 2 } }, desc: 'Iron cured in brine. What it catches, it holds back.' },
  { id: 'linnet1', name: 'Registry Nib', slot: 'weapon', who: 'linnet', price: 220, bonus: { mag: 6, res: 2 }, traits: { onHit: { status: 'silence', chance: 0.2, turns: 2 }, mpTurn: 2 }, desc: 'A senior clerk’s nib. It writes before you finish thinking, and strikes out what it disagrees with.' },
  { id: 'odalys1', name: 'Merrin’s Brand', slot: 'weapon', who: 'odalys', price: 240, bonus: { mag: 7 }, traits: { power: { ember: 0.25 }, onHit: { status: 'burn', chance: 0.3, turns: 3 } }, desc: 'Merrin Fenn’s, fired on the Downs and handed down. It never quite goes out.' },
  { id: 'wren1', name: 'Mother-Pane Shears', slot: 'weapon', who: 'wren', price: 680, bonus: { atk: 6, mag: 6 }, traits: { power: { verdant: 0.2, radiant: 0.15 }, onHit: { status: 'slow', chance: 0.25, turns: 1 } }, desc: 'Shears ground from a pane that fell off the oldest tree. They cut cleaner than steel, and the cut grows back slow.' },
  { id: 'ilm1', name: 'Annotated Book', slot: 'weapon', who: 'ilm', price: 260, bonus: { mag: 6, mp: 8 }, traits: { mpTurn: 3, power: { storm: 0.2 }, words: 0.35 }, desc: 'Someone else’s notes in the margins. They help.' },
  { id: 'ilm2', name: 'Rebound in Saltmere Leather', slot: 'weapon', who: 'ilm', price: 900, bonus: { mag: 12, mp: 20, res: 6 }, traits: { mpTurn: 4, power: { storm: 0.25 }, words: 0.45, start: [{ status: 'ward', turns: 2 }] }, desc: 'His book, sewn into salted leather by someone in Saltmere who did not ask what it was. Salt keeps things.' },
  { id: 'ilm3', name: 'A Cantor’s Hymnal', slot: 'weapon', who: 'ilm', price: 1600, bonus: { mag: 20, mp: 32, res: 10, def: 4 }, traits: { mpTurn: 5, power: { storm: 0.3 }, words: 0.55, immune: ['silence'] }, desc: 'A Choir hymnal, his old order’s, with every hymn crossed out and the weather written in over it.' },
  { id: 'ilm_wall', name: 'Pages Off the Wall', slot: 'weapon', who: 'ilm', price: 0, bonus: { mag: 16, mp: 28, res: 8 }, traits: { mpTurn: 4, power: { storm: 0.2 }, words: 0.5, keep: 0.3 }, desc: 'The Letting Gallery, copied in Linnet’s hand in the old script. Read aloud, it is the oldest song there is.' },
  // Wearables.
  // Found, never sold: one in each Old Place (oldplaces.ts).
  { id: 'duskshawl', name: 'The Dusk Mantle', slot: 'wear', price: 0, bonus: { res: 7, mag: 5, mp: 10 }, guard: { umbral: 0.75 }, traits: { heals: 0.2, immune: ['silence'] }, desc: 'Worn by whoever sang the parish’s dead out at dusk. No name was ever stitched into it. Heals a fifth more; nothing can make you keep quiet.' },
  // Found, never sold: one in each of the outer waters (waters.ts).
  { id: 'secondcup', name: 'The Second Cup', slot: 'wear', price: 0, bonus: { hp: 40, res: 10, mp: 14 }, traits: { heals: 0.25, start: [{ status: 'regen', turns: 4 }] }, desc: 'Poured on the Still for someone who had already gone. It has never got cold. Carry it level.' },
  { id: 'gateiron', name: 'The Gate-Iron', slot: 'weapon', who: 'bryn', price: 0, bonus: { atk: 24, def: 10, hp: 30 }, traits: { onHit: { status: 'slow', chance: 0.4, turns: 2 }, crit: 0.05 }, desc: 'What the gate at Low Sedge swung on. It is good at stopping things, and at letting them through.' },
  { id: 'ringerswax', name: 'Ringers’ Wax', slot: 'wear', price: 0, bonus: { res: 14, def: 6, spd: 4 }, guard: { storm: 0.6 }, traits: { immune: ['silence', 'slow'] }, desc: 'The smallest pair off the sill of a ringing-room. Nothing you are told to stop doing gets through it.' },
  { id: 'bertramsnib', name: 'Bertram’s Nib', slot: 'weapon', who: 'linnet', price: 0, bonus: { mag: 28, res: 10, mp: 20 }, traits: { mpTurn: 4, keep: 0.5, onHit: { status: 'silence', chance: 0.25, turns: 2 } }, desc: 'A copyist’s, worn to a stub on one word. It will not let a name be written wrong again.' },
  { id: 'onesleeve', name: 'A Coat With One Sleeve', slot: 'wear', price: 0, bonus: { hp: 50, atk: 8, mag: 8, def: 10, res: 12 }, guard: { radiant: 0.65, umbral: 0.8 }, traits: { keep: 0.5, start: [{ status: 'haste', turns: 2 }] }, desc: 'A child’s, from before the world was finished. It fits. The song that made everything else goes round it.' },
  { id: 'gloves', name: 'Wax-Cloth Gloves', slot: 'wear', price: 90, bonus: { atk: 2, spd: 2 }, traits: { crit: 0.08 }, desc: 'A lamplighter’s gloves. Hot wax runs off them, and so does a blade.' },
  { id: 'oilskin', name: 'Oilskin Coat', slot: 'wear', price: 120, bonus: { def: 5 }, traits: { immune: ['slow'] }, desc: 'Keeps out the river, mostly. Nothing drags at the hem.' },
  { id: 'wool', name: 'Salted Wool', slot: 'wear', price: 140, bonus: { def: 2, hp: 14 }, traits: { keep: 0.4 }, desc: 'A Saltmere jersey. Salt keeps things; it keeps you too.' },
  { id: 'cloak', name: "Lamplighter's Cloak", slot: 'wear', price: 160, bonus: { def: 3, res: 4 }, traits: { start: [{ status: 'ward', turns: 3 }] }, desc: 'Grey, hooded, lined against the cold of the long rounds. It goes into every fight already warded.' },
  { id: 'shawl', name: 'Ember-Stitched Shawl', slot: 'wear', price: 170, bonus: { mag: 2, res: 2 }, guard: { ember: 0.6 }, traits: { immune: ['burn'], power: { ember: 0.15 } }, desc: 'Stitched with ash-thread. Fire slides off it.' },
  { id: 'veil', name: 'Mourning Veil', slot: 'wear', price: 200, bonus: { res: 5 }, guard: { umbral: 0.6 }, traits: { immune: ['silence'] }, desc: 'Worn to the Reading by a widow. The dark finds it hard to see through, and no hymn can hush it.' },
  { id: 'coin', name: "Ferryman's Coin", slot: 'wear', price: 180, bonus: { spd: 3, lck: 4 }, traits: { start: [{ status: 'haste', turns: 2 }] }, desc: 'A fare never paid, on a cord. Whoever wears it is always first to the boat.' },
  { id: 'emptyjar', name: 'The Empty Jar', slot: 'wear', price: 900, bonus: { mp: 22, res: 6, lck: 4 }, traits: { mpTurn: 4 }, desc: 'One of Tamsin’s, with the stopper out and nothing in it. Whoever carries it breathes easier.' },
  { id: 'ribbon', name: 'Choir Ribbon', slot: 'wear', price: 190, bonus: { mp: 10, res: 2 }, traits: { mpTurn: 3 }, desc: 'Lilac silk from a cantor’s sleeve. It hums very quietly.' },
  { id: 'stole', name: 'Cantor’s Stole', slot: 'wear', price: 520, bonus: { mp: 18, res: 6, def: 3 }, guard: { umbral: 0.75 }, traits: { words: 0.15, mpTurn: 2 }, desc: 'Grey silk with the Choir’s words embroidered out. Whoever wears it pays for a little of every blow in breath.' },
  { id: 'frosthem', name: 'Frost-Hem', slot: 'wear', price: 640, bonus: { def: 8, res: 8 }, guard: { frost: 0.6, storm: 0.75 }, traits: { start: [{ status: 'ward', turns: 2 }] }, desc: 'A hem of frost that does not melt, cut from the edge of a storm. It turns aside what the weather throws.' },
  { id: 'lensglass', name: 'Lens-glass', slot: 'wear', price: 0, bonus: { mp: 20, res: 10, mag: 4 }, guard: { umbral: 0.6 }, traits: { mpTurn: 3, start: [{ status: 'regen', turns: 3 }] }, desc: 'A sliver of the Sounding Hall’s Lens, warm, keeping a little of the light Radiance put into it.' },
  { id: 'apron', name: "Baker's Apron", slot: 'wear', price: 150, bonus: { hp: 10, def: 2 }, traits: { heals: 0.3, start: [{ status: 'regen', turns: 2 }] }, desc: 'Floured, patched, kind. Whoever wears it mends people better.' },
];

/** What a piece does, in a line or two of plain words for the stall. */
export function traitText(g: Gear): string[] {
  const t = g.traits ?? {};
  const out: string[] = [];
  const verb = (st: StatusKind): string => (st === 'slow' ? 'slow' : st === 'burn' ? 'burn' : st === 'silence' ? 'silence' : st);
  const name = (st: StatusKind): string => st.charAt(0).toUpperCase() + st.slice(1);
  if (t.strike) out.push(t.blend && t.blend < 1 ? `Attacks carry ${t.blend >= 0.75 ? 'strong' : 'some'} ${t.strike} light.` : `Attacks strike with ${t.strike}.`);
  if (t.onHit) out.push(`Hits may ${verb(t.onHit.status)} the foe (${Math.round(t.onHit.chance * 100)}%).`);
  if (t.start) for (const st of t.start) out.push(`Starts every fight with ${name(st.status)}.`);
  if (t.mpTurn) out.push(`+${t.mpTurn} MP every turn.`);
  if (t.words) out.push(`Pays ${Math.round(t.words * 100)}% of every blow in mana instead of health.`);
  if (t.crit) out.push(`+${Math.round(t.crit * 100)}% critical blows.`);
  if (t.power) for (const [el, v] of Object.entries(t.power)) out.push(`${el.charAt(0).toUpperCase() + el.slice(1)} skills +${Math.round((v ?? 0) * 100)}%.`);
  if (t.immune) out.push(`Cannot be ${t.immune.map((st) => (st === 'slow' ? 'slowed' : st === 'burn' ? 'burned' : st === 'silence' ? 'silenced' : st)).join(' or ')}.`);
  if (t.keep) out.push(`${Math.round(t.keep * 100)}% chance to resist being unmade.`);
  if (t.heals) out.push(`Heals ${Math.round(t.heals * 100)}% more.`);
  if (g.guard) for (const [el, v] of Object.entries(g.guard)) out.push(`Takes ${Math.round((1 - (v ?? 1)) * 100)}% less ${el}.`);
  return out;
}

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
  weapons: ['sera1', 'sera2', 'bryn1', 'linnet1', 'odalys1', 'ilm1'],
  wear: ['gloves', 'oilskin', 'apron', 'wool', 'cloak', 'shawl', 'coin', 'ribbon', 'veil'],
};

/** Tamsin Quill's gear on the road: what people sold her that was too strange to keep. */
export const TAMSIN_STOCK = {
  weapons: ['ilm2', 'ilm3', 'wren1'],
  wear: ['stole', 'frosthem', 'veil', 'ribbon'],
};

/** What each fight pays, in marks. */
export const REWARD: Record<string, number> = { ferry: 120, oil: 160, court: 260, under: 40, guild: 150 };

export interface Inventory {
  marks: number;
  items: Record<string, number>;
  /** Gear in the pack, not being worn or carried. */
  pack: string[];
  equip: Record<HeroKey, { weapon: string; wear: string | null }>;
  /** The Lantern: Sera's light as the city's name, 0 to 100. Saved streets and names given back fill it; big plays spend it. */
  light: number;
  /** Each hero's level, and their experience toward the next. */
  levels: Record<HeroKey, { lv: number; xp: number }>;
  /** Spells bought as tomes, by who learned them, in the order learned. */
  spells: Record<HeroKey, string[]>;
  /** Mana carried between fights on the road, by hero; a hero not listed is full. Refilled at a Waystone. */
  mana: Partial<Record<HeroKey, number>>;
}

export function freshInventory(): Inventory {
  const items: Record<string, number> = {};
  for (const it of ITEMS) items[it.id] = it.count;
  return {
    light: 60,
    levels: freshLevels(),
    spells: { sera: [], bryn: [], linnet: [], odalys: [], ilm: [], wren: [], tollen: [] },
    mana: {},
    marks: 60,
    items,
    pack: [],
    equip: {
      sera: { weapon: 'sera0', wear: null },
      bryn: { weapon: 'bryn0', wear: null },
      linnet: { weapon: 'linnet0', wear: null },
      odalys: { weapon: 'odalys0', wear: null },
      ilm: { weapon: 'ilm0', wear: null },
      wren: { weapon: 'wren0', wear: null },
      tollen: { weapon: 'tollen0', wear: null },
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
    light: Math.max(0, Math.min(100, next.light ?? base.light)),
    levels: { ...base.levels, ...(next.levels ?? {}) },
    spells: { ...base.spells, ...(next.spells ?? {}) },
    mana: { ...(next.mana ?? {}) },
  };
}

/**
 * What the Flood took from Sera (Act III, from Chapter 15), which the reunions give back: how many of her skills
 * she cannot find, how far the Lantern will fill, and whether Ilm's name stops at its first letter. Set from the
 * story's flags by main.ts (`syncWorld`); never saved on its own.
 */
export const gaps = { skills: 0, cap: 100, ilm: false };

/** Fill or spend the Lantern, kept between 0 and what it will hold (100, or less after the Flood). */
export function lightBy(n: number): void {
  inv.light = Math.max(0, Math.min(gaps.cap, Math.round(inv.light + n)));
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
/** A hero's level, from the pack's record of them. */
export function levelOf(key: HeroKey): number {
  return inv.levels[key]?.lv ?? 1;
}

/** A hero as they stand: grown to their level (or the level given), with what they wear and carry, and what they have learned. */
export function equippedDef(key: HeroKey, lv = levelOf(key)): UnitDef {
  const base = HEROES.find((h) => h.id === key)!;
  const b = bonusOf(key);
  const stats = grownStats(key, lv);
  // Ilm's health never grows: not by level, not by anything he wears.
  for (const k of STAT_KEYS) if (!(key === 'ilm' && k === 'hp')) stats[k] += b[k] ?? 0;
  const wear = gear(inv.equip[key].wear);
  // A tome can teach early what a hero learns later by level (Radiance): list it once.
  const skills = [...skillsAt(key, lv), ...tomeSkills(inv.spells?.[key] ?? [])].filter((sk, i, all) => all.findIndex((o) => o.id === sk.id) === i);
  // The menus with holes: after the Flood, one or two of the things Sera knew by heart are not there.
  if (key === 'sera' && gaps.skills > 0) {
    for (const at of gaps.skills > 1 ? [1, 3] : [3]) {
      if (skills[at]) skills[at] = { ...skills[at], lost: true, name: '\u00b7 \u00b7 \u00b7 \u00b7 \u00b7', desc: 'There was something here. She knew it by heart.' };
    }
  }
  // What is worn stacks with what the hero already shrugs off (Tollen and storm), rather than replacing it.
  const affinities: Record<string, number> = { ...base.affinities };
  for (const [el, v] of Object.entries(wear?.guard ?? {})) affinities[el] = (affinities[el] ?? 1) * (v as number);
  return { ...base, stats, skills, affinities };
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

/** Everything a hero's weapon and wear do, merged. */
export function traitsOf(key: HeroKey): Traits {
  const e = inv.equip[key];
  const out: Traits = {};
  for (const g of [gear(e.weapon), gear(e.wear)]) {
    const t = g?.traits;
    if (!t) continue;
    if (t.strike) {
      out.strike = t.strike;
      out.blend = t.blend;
    }
    if (t.onHit) out.onHit = t.onHit;
    if (t.start) out.start = [...(out.start ?? []), ...t.start];
    if (t.mpTurn) out.mpTurn = (out.mpTurn ?? 0) + t.mpTurn;
    if (t.crit) out.crit = (out.crit ?? 0) + t.crit;
    if (t.power) {
      const power: Partial<Record<Element, number>> = { ...(out.power ?? {}) };
      for (const [el, v] of Object.entries(t.power) as Array<[Element, number]>) power[el] = (power[el] ?? 0) + v;
      out.power = power;
    }
    if (t.immune) out.immune = [...(out.immune ?? []), ...t.immune];
    if (t.keep) out.keep = Math.max(out.keep ?? 0, t.keep);
    if (t.heals) out.heals = (out.heals ?? 0) + t.heals;
    if (t.words) out.words = Math.min(0.8, (out.words ?? 0) + t.words);
  }
  return out;
}

/** How full the company's mana is on the road, 0 to 1 (1 when nobody has spent any). */
export function manaShare(keys: HeroKey[]): number {
  let have = 0;
  let max = 0;
  for (const k of keys) {
    const m = equippedDef(k).stats.mp;
    max += m;
    have += Math.min(m, inv.mana[k] ?? m);
  }
  return max ? have / max : 1;
}

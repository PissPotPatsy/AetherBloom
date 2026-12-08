import { HEROES, HeroKey, Skill, Stats } from './data';
import { KIN } from './kin';
import { BOSSES } from './bosses';

/**
 * Levels: what the company becomes by fighting. Built on what works in long, mechanic-heavy RPGs:
 *
 * - Every fight pays something, and the whole company shares it, the four in the light and the ones
 *   waiting alike, so switching someone in never costs them their place (as in FFX's sphere grid
 *   paying out every battle, and the experience share of most modern JRPGs).
 * - Experience follows the gap between a hero and what they fought (as in the Trails games): a
 *   fight above you pays far more, one far below pays almost nothing. Whoever falls behind catches
 *   up quickly, and grinding easy country stops paying, so play, not grinding, carries the party.
 * - Growth is fixed, never rolled: a hero at a level is always the same hero, with growth shaped
 *   by who they are (Bryn hardens, Linnet's ink deepens, Ilm's word grows long).
 * - The world does not level with you. Every country keeps its own danger, shown on the road, as
 *   Octopath Traveler shows a danger level: you can walk into the Downs at level four, and you are
 *   told what you are walking into first.
 * - Levels add new things to do, not only bigger numbers: each hero learns a new skill on the way.
 */

export const LEVEL_CAP = 40;

/** Experience from one level to the next: it climbs steadily, a little faster than the level. */
export function xpToNext(lv: number): number {
  return Math.round(20 * Math.pow(lv, 1.5));
}

/** How much stronger than their Act I selves the heroes are at a level (1 is Act I's strength). */
const ANCHORS: Array<[number, number]> = [
  [1, 0.94],
  [3, 1],
  [6, 1.08],
  [14, 1.5],
  [23, 2.2],
  [32, 2.9],
  [40, 3.4],
];

export function strengthAt(lv: number): number {
  const l = Math.max(1, Math.min(LEVEL_CAP, lv));
  for (let i = 1; i < ANCHORS.length; i++) {
    const [l0, k0] = ANCHORS[i - 1];
    const [l1, k1] = ANCHORS[i];
    if (l <= l1) return k0 + ((k1 - k0) * (l - l0)) / (l1 - l0);
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

/** The level a company should be by each act, for rehearsals and the balance bench. */
export const ACT_LEVEL = [1, 4, 14, 23, 32];

/** Who each hero becomes: how much of each stat their growth goes into (1 is the common rate). */
const GROWTH: Record<HeroKey, Partial<Record<keyof Stats, number>>> = {
  sera: { hp: 1, mp: 0.9, atk: 1.05, def: 1, mag: 0.8, res: 1, spd: 1 },
  bryn: { hp: 1.15, mp: 0.7, atk: 1, def: 1.15, mag: 0.6, res: 0.95, spd: 0.9 },
  linnet: { hp: 0.9, mp: 1.3, atk: 0.85, def: 0.9, mag: 1.15, res: 1.1, spd: 1.05 },
  odalys: { hp: 0.9, mp: 1.15, atk: 0.95, def: 0.9, mag: 1.15, res: 0.95, spd: 1.05 },
  ilm: { hp: 0.85, mp: 1.35, atk: 0.8, def: 0.85, mag: 1.2, res: 1.15, spd: 0.95 },
};

/** A hero's own stats at a level, before what they wear and carry. */
export function grownStats(key: HeroKey, lv: number): Stats {
  const base = HEROES.find((h) => h.id === key)!.stats;
  const k = strengthAt(lv);
  const w = GROWTH[key];
  // The same shape the act strength always had: health with the full factor, the rest gentler.
  const hp = Math.round(base.hp * (1 + (k - 1) * (w.hp ?? 1)));
  const soft = (v: number, s: keyof Stats): number => Math.round(v * (1 + (k - 1) * 0.4 * (w[s] ?? 1)));
  return {
    hp,
    mp: Math.round(base.mp * (1 + (k - 1) * 0.55 * (w.mp ?? 1))),
    atk: soft(base.atk, 'atk'),
    def: soft(base.def, 'def'),
    mag: soft(base.mag, 'mag'),
    res: soft(base.res, 'res'),
    spd: Math.round(base.spd * (1 + (k - 1) * 0.12 * (w.spd ?? 1))),
    lck: Math.round(base.lck * (1 + (k - 1) * 0.2)),
  };
}

// ------------------------------------------------------------------ what each hero learns

const LANTERN_SWEEP: Skill = {
  id: 'lanternSweep',
  name: 'Lantern Sweep',
  cost: 12,
  element: 'radiant',
  target: 'foes',
  power: 6,
  kind: 'phys',
  desc: 'The lantern swung in a wide arc: radiant, physical, every foe.',
  fx: 'lumen',
};

const BREAKWATER: Skill = {
  id: 'breakwater',
  name: 'Breakwater',
  cost: 9,
  element: 'frost',
  target: 'foe',
  power: 24,
  kind: 'phys',
  desc: 'All her weight behind the hook, like a sea wall. Frost, physical.',
  fx: 'brineHook',
};

const FAIR_COPY: Skill = {
  id: 'fairCopy',
  name: 'Fair Copy',
  cost: 7,
  element: 'none',
  target: 'ally',
  power: 34,
  kind: 'heal',
  desc: 'She writes an ally out again, clean. Heals.',
  fx: 'glintward',
};

const PYRE: Skill = {
  id: 'pyre',
  name: 'Pyre',
  cost: 11,
  element: 'ember',
  target: 'foe',
  power: 21,
  kind: 'mag',
  status: 'burn',
  turns: 2,
  desc: 'A pyre built round one foe. Ember, then Burn 2.',
  fx: 'cinderLance',
};

const THUNDERHEAD: Skill = {
  id: 'thunderhead',
  name: 'Thunderhead',
  cost: 13,
  element: 'storm',
  target: 'foe',
  power: 23,
  kind: 'mag',
  desc: 'A whole storm, said as one word. Storm.',
  fx: 'squall',
};

/** The skill each hero learns, and when. */
export const LEARN: Record<HeroKey, Array<[number, Skill]>> = {
  sera: [[8, LANTERN_SWEEP]],
  bryn: [[7, BREAKWATER]],
  linnet: [[5, FAIR_COPY]],
  odalys: [[9, PYRE]],
  ilm: [[12, THUNDERHEAD]],
};

/** A hero's skills at a level: their own, then what they have learned, in the order they learned it. */
export function skillsAt(key: HeroKey, lv: number): Skill[] {
  const own = HEROES.find((h) => h.id === key)!.skills;
  return [...own, ...LEARN[key].filter(([at]) => lv >= at).map(([, sk]) => sk)];
}

// ------------------------------------------------------------------ what foes are worth

/** The level things are, by how hard their country is (a creature's tier). */
export const TIER_LEVEL = [0, 3, 13, 22, 31];
const BOSS_LEVEL = [0, 5, 15, 24, 33];
const DRAWN_LEVEL: Record<string, number> = { sentry: 2, wickman: 3, echo: 4, warden: 5, vespera1: 6, vespera2: 34 };

export function foeLevel(id: string): number {
  if (KIN[id]) return TIER_LEVEL[KIN[id].tier];
  if (BOSSES[id]) return BOSS_LEVEL[BOSSES[id].actNo];
  return DRAWN_LEVEL[id] ?? 1;
}

const isBoss = (id: string): boolean => !!BOSSES[id] || ['warden', 'vespera1', 'vespera2'].includes(id);

/** What one foe is worth to a hero of its own level: a creature about a tenth of a level, a boss most of one. */
export function foeXp(id: string): number {
  const lv = foeLevel(id);
  return Math.round(xpToNext(lv) * (isBoss(id) ? 0.7 : 0.1));
}

/** The gap: a fight above you pays more (a quarter more a level, up to twice), one below you pays less. */
export function gapMult(foeLv: number, heroLv: number): number {
  const g = foeLv - heroLv;
  if (g >= 0) return Math.min(2, 1 + 0.25 * g);
  return Math.max(0.1, 1 + 0.18 * g);
}

export interface Growth {
  key: HeroKey;
  gained: number;
  from: number;
  to: number;
  learned: string[];
}

/** Experience for a won fight, to every hero in the company; returns what each gained and became. */
export function award(levels: Record<HeroKey, { lv: number; xp: number }>, foes: string[], company: HeroKey[], scale = 1): Growth[] {
  return company.map((key) => {
    const rec = levels[key];
    const from = rec.lv;
    let gained = 0;
    for (const id of foes) gained += foeXp(id) * gapMult(foeLevel(id), rec.lv);
    gained = Math.max(1, Math.round(gained * scale));
    rec.xp += gained;
    const learned: string[] = [];
    while (rec.lv < LEVEL_CAP && rec.xp >= xpToNext(rec.lv)) {
      rec.xp -= xpToNext(rec.lv);
      rec.lv += 1;
      for (const [at, sk] of LEARN[key]) if (at === rec.lv) learned.push(sk.name);
    }
    if (rec.lv >= LEVEL_CAP) rec.xp = 0;
    return { key, gained, from, to: rec.lv, learned };
  });
}

export function freshLevels(): Record<HeroKey, { lv: number; xp: number }> {
  return { sera: { lv: 1, xp: 0 }, bryn: { lv: 1, xp: 0 }, linnet: { lv: 1, xp: 0 }, odalys: { lv: 1, xp: 0 }, ilm: { lv: 1, xp: 0 } };
}

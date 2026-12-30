import { ADD_FIT, DRAWN_FIT, LEVEL_FIT, PACK, PACK_ID, SEA_BY, STORY_FIT, WATER_BY, WATER_CO, WATER_FIT, WATER_PACK } from './fitted';
import { lookOf } from './looks';
import { DISTRICTS, EncounterId, FOES, HeroKey, ITEMS, Item, Skill, StatusKind, UnitDef, Element } from './data';
import { Traits, equippedDef, inv, lightBy, traitsOf } from './shop';
import { NAMES, fateOf, held as heldNames, isTraced, learn, setFate } from './ledger';
import { KIN, KinDef, Move, kinSize, kinUnit } from './kin';
import { ACT_LEVEL, BOSS_AT, TIER_LEVEL, foeLevel, levelScale } from './levels';
import { BOSSES, BossApi } from './bosses';
import { DARK_BORN, FOE_NAMES, GIFT, GOAL_COST, GOAL_LABEL, Goal, HAZARD_LABEL, HAZARD_LEAD, Hazard, LANTERN_X, READ_LINE, pairName } from './tactics';

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen';
export type Side = 'party' | 'foes';
export type Tone = 'ink' | 'gold' | 'ember' | 'lilac' | 'sage' | 'dust' | 'frost';

export interface Status {
  kind: StatusKind;
  turns: number;
}

export interface Unit {
  uid: string;
  /** Given back or let go: not there to be relit or raised. */
  gone?: boolean;
  /** How many silences have taken on this boss: each makes the next less likely. */
  hushed?: number;
  /** Has called for help already, or came when called: it does not call again. */
  called?: boolean;
  def: UnitDef;
  side: Side;
  hp: number;
  mp: number;
  statuses: Status[];
  charge: number;
  guard: boolean;
  pose: Pose;
  x: number;
  y: number;
  hurt: number;
  flash: number;
  taunt: number;
  usedHush: boolean;
  usedKeen: boolean;
  tollCd: number;
  chorusCd: number;
  charging: boolean;
  isEcho: boolean;
  /** Came to a name burned, or was called up by Vespera: it was not here to be met, and nobody learns from it. */
  drawn?: boolean;
  /** How much of this unit's name has been unwritten, 0 to 3: a skill, then items, then the name itself. */
  unmade: number;
  /** What a hero's weapon and wear do beyond the numbers. */
  traits?: Traits;
  /** Who a foe was, if anyone, and a name that would stop it. */
  nameId?: string;
  knew?: string;
  nameRead?: boolean;
  /** Turns left burning a held name: hits harder, and the light reaches further. */
  kindled: number;
  /** Turns left of an ember ward: whoever strikes this unit catches fire. */
  thorns: number;
}

export interface LogLine {
  text: string;
  tone: Tone;
  /** It has quotation marks in it and nobody is speaking (main.ts, hearFoes). */
  noise?: boolean;
}

export interface FxEvent {
  kind:
    | 'cast'
    | 'hit'
    | 'heal'
    | 'buff'
    | 'death'
    | 'spawn'
    | 'telegraph'
    | 'resist'
    | 'dissolve'
    | 'impact'
    | 'parry'
    | 'tell'
    | 'release'
    | 'together'
    | 'book'
    // Only heard (main.ts battleSound): nothing in the fight waits on these, or knows of them.
    | 'count' // a machine's count goes on by one, or back: the hours, the tones
    | 'peal' // all three bells at once
    | 'layer' // the Everkept, a country less
    | 'peel' // a name read off the Leviathan, and that length of it coming away
    | 'recalls' // the name that ends it comes to somebody
    | 'shout'
    | 'crumble'
    | 'stands' // a hero gets up off the ground
    | 'ground'; // the tide, or lightning: nobody's doing
  unit?: Unit;
  target?: Unit;
  element?: Element;
  amount?: number;
  /** A foe's move held for the tell: how much later than usual it lands, so its look can cross in time. */
  lead?: number;
  crit?: boolean;
  spell?: string;
  /** The skill's own animation key. */
  fx?: string;
  /** A plain weapon attack, not a skill. */
  swing?: boolean;
  /** Who struck the blow (for its sound). */
  by?: Unit;
  /** The name being said aloud to somebody. */
  name?: string;
  /** Let go of, or only gone: false if nobody said their name. */
  named?: boolean;
  /** Why it came to nothing, where that is not simply that it did no harm: they are not there, or it is not their name. */
  why?: 'dark' | 'name';
}

export interface ItemStack {
  item: Item;
  count: number;
}

export type Action =
  | { kind: 'attack'; target: Unit }
  | { kind: 'skill'; skill: Skill; targets: Unit[] }
  | { kind: 'item'; item: Item; targets: Unit[] }
  | { kind: 'defend' }
  | { kind: 'flee' }
  | { kind: 'telegraph' }
  | { kind: 'echoCall' }
  | { kind: 'shed' }
  | { kind: 'name'; id: string; target: Unit | null }
  | { kind: 'team'; partner: Unit; goal: Goal; target: Unit | null }
  | { kind: 'lantern'; op: 'up' | 'down' | 'feed' };

/** Where the three fighters stand, left to right; a reserve takes the slot of whoever it replaces. */
const SLOTS: Array<[number, number]> = [
  [104, 17],
  [122, 18],
  [140, 19],
];

/** Act I's company: Sera with the two visitors, and Odalys from the Ferry Steps on. */
/** Lampwrights' Row: the houses Ilm must read up before the street stands, and how often foes go for him. */
export const ROW_HOUSES = 6;
const ROW_PULL = 0.25;
/** The reading half-shields him: blows that reach Ilm on the Row land at this share (after his guard). */
const ROW_WARD = 0.5;
/** The houses on the Row, as he reads them off their shades. */
const ROW_HOUSES_READ = ['the Pell house', 'Wicker and Daughters', 'the widow Ashe', 'the Corrigans', 'old Quill the glazier', 'the house with the blue door'];

/** How long Vespera takes to turn, Veil to Choir. */
export const TURN_TIME = 6;

export const ACT_ONE_ROSTER: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys'];
/** After the water at the end of Act I: Ilm walks with them. */
export const COMPANY_ROSTER: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm'];
/** Seconds Ilm spends finding the page before a spell goes. */
export const ILM_BOOK = 1.05;

/**
 * An Old Place keeps you: from one of its fights to the next there is no rest. Each hero's health and mana, as
 * fractions, carried into the next fight; whoever fell gets up with a tenth of their health. Empty outside a run.
 */
export const oldRun: { carry: Map<string, { hp: number; mp: number }> | null } = { carry: null };

/** Bring a fight's company in as the last fight of the run left them. */
export function applyRun(b: Battle): void {
  if (!oldRun.carry) return;
  for (const u of [...b.party, ...b.reserve]) {
    const c = oldRun.carry.get(u.def.id);
    if (!c) continue;
    u.hp = Math.max(Math.round(u.def.stats.hp * 0.1), Math.round(u.def.stats.hp * c.hp));
    u.mp = Math.round(u.def.stats.mp * c.mp);
  }
}

/** What the run takes on into the next fight, from a fight just won. */
export function keepRun(b: Battle): void {
  if (!oldRun.carry) return;
  for (const u of [...b.party, ...b.reserve]) oldRun.carry.set(u.def.id, { hp: Math.max(0, u.hp) / u.def.stats.hp, mp: u.mp / u.def.stats.mp });
}

/** Who a fight below the streets is against, set by the exploring scene before the fight starts. */
export const belowSetup: { foes: string[]; lead: string; level?: number; place?: string; ally?: 'vespera' | 'wren'; /** Names the foes carry: an Echo wearing someone's voice. */ names?: string[]; /** Act III: how many are aboard, for creatures met by a company of one or two. */ who?: string; company?: number } = { foes: ['echo', 'wickman'], lead: 'Something comes along the pipes toward the light.' };

/** Who a fight on the road is against, and where: set by the journey before the fight starts. */
/** Which boss a boss fight is against, where it came from, and the party's strength for a rehearsal. */
export const bossSetup: { id: string; back: 'road' | 'codex' | 'map' | 'walk'; /** Things the story says that a boss needs to know. */ told?: string[]; level?: number; company?: number; /** At sea: who is aboard, in order, joined with '+'. */ who?: string; asking?: boolean } = { id: 'hourkeeper', back: 'road' };

/** A level every hero fights at instead of their own (a codex rehearsal, the balance bench); 0 for their own. */
export const partyLevel = { at: 0 };

/** (At sea, `company` is how many are aboard and `who` they are: what comes up out of the water is sized to them. `pay` is what the water teaches, over the road's.) */
export const roadSetup: { foes: string[]; lead: string; place: string; names?: string[]; level?: number; company?: number; who?: string; pay?: number } = { foes: ['smoothface'], lead: 'Something on the road.', place: 'THE ROAD' };

/** A unit's strength moved by m, the way a creature's moves with its level: health fully, force and guard gently. */
function scaleDef(def: UnitDef, m: number, fit = { hp: 1, atk: 1 }): UnitDef {
  const st = def.stats;
  const f = 0.6 + 0.4 * m;
  const g = 0.75 + 0.25 * m;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * m * fit.hp), atk: Math.round(st.atk * f * fit.atk), mag: Math.round(st.mag * f * fit.atk), def: Math.round(st.def * g), res: Math.round(st.res * g) } };
}

/** Fitted on the boss bench for bosses met well below the act level they were balanced at: a company that early knows fewer skills. */
export const BOSS_FIT: Record<string, { hp: number; atk: number }> = { hesk: { hp: 0.95, atk: 0.9 }, censor: { hp: 1.08, atk: 1 } };

/**
 * A boss, or one of the things that come with it, at the chapter it stands in (levels.ts BOSS_AT):
 * moved from the act level it was balanced at, its adds by the same amount so the fight keeps its shape.
 */
export function bossAt(id: string, boss = id, asWritten = false): UnitDef {
  // (For the codex: as its own chapter has it, whatever fight was last set up.)
  const setup: Partial<typeof bossSetup> = asWritten ? {} : bossSetup;
  const d = BOSSES[boss];
  if (!d) return FOES[id];
  // An island of the sea: met at the sea's level by whoever Sera has found, which may be nobody.
  if (setup.level && setup.id === boss) {
    const few = seaFew(setup.company ?? 4);
    const fit = SEA_FIT[boss] ?? { hp: 1, atk: 1 };
    // And for exactly who is aboard, where that company has been played and fitted.
    const by = SEA_BY[`${boss}@${setup.who ?? ''}`] ?? { hp: 1, atk: 1 };
    const add = id !== boss ? ADD_FIT[boss] ?? { hp: 1, atk: 1 } : { hp: 1, atk: 1 };
    return scaleDef(FOES[id], levelScale(ACT_LEVEL[d.actNo], setup.level), { hp: few.hp * fit.hp * by.hp * add.hp, atk: few.atk * fit.atk * by.atk * add.atk });
  }
  const at = BOSS_AT[boss];
  const add = id !== boss ? ADD_FIT[boss] : undefined;
  // In its chapter a boss meets whoever the story has there (Tollen in front, Wren newly come), which is not the
  // company the codex rehearses it with: the chapter's own fit is on top.
  const here = setup.back === 'walk' ? STORY_FIT[`boss:${boss}`] : undefined;
  const fit = id === boss ? BOSS_FIT[id] : add;
  const both = here ? { hp: (fit?.hp ?? 1) * here.hp, atk: (fit?.atk ?? 1) * here.atk } : fit;
  if (!at) return both ? scaleDef(FOES[id], 1, both) : FOES[id];
  return scaleDef(FOES[id], levelScale(ACT_LEVEL[d.actNo], at), both);
}

/**
 * The sea's bosses were balanced against a company of four or five. Met by fewer they have less to chew through
 * and fewer people to hit, so they carry less health and hit a little softer (fitted on fightbench.py, Chapter 16).
 */
export const SEA_FEW: Array<{ hp: number; atk: number }> = [{ hp: 0.24, atk: 0.64 }, { hp: 0.46, atk: 0.78 }, { hp: 0.7, atk: 0.85 }, { hp: 1, atk: 1 }, { hp: 1.18, atk: 1.04 }, { hp: 1.36, atk: 1.08 }];
/** A boss met far below the act level it was balanced at, by a company that knows fewer skills (as BOSS_FIT, for the sea). */
export const SEA_FIT: Record<string, { hp: number; atk: number }> = { overfedkiln: { hp: 0.85, atk: 0.85 }, register: { hp: 1.25, atk: 0.88 }, overgraft: { hp: 1, atk: 1.32 }, sentrychoir: { hp: 0.95, atk: 0.8 } };

/** The dials for a company of n, which need not be whole: someone who can't bring their strength to a fight counts as half. */
export function seaFew(n: number): { hp: number; atk: number } {
  const k = Math.min(SEA_FEW.length, Math.max(1, n)) - 1;
  const a = SEA_FEW[Math.floor(k)];
  const b = SEA_FEW[Math.min(SEA_FEW.length - 1, Math.floor(k) + 1)];
  const f = k - Math.floor(k);
  return { hp: a.hp + (b.hp - a.hp) * f, atk: a.atk + (b.atk - a.atk) * f };
}

/** The company at sea as a number: how many are aboard. Who they are is the fitted table's business (fitted.ts SEA_BY). */
export function seaCompany(roster: HeroKey[]): number {
  return roster.length;
}

/**
 * A pack sized to its number (fitted.ts). Creatures are balanced two at a time. One met alone is an old one of its
 * kind, with more to it and a heavier hand; three together are each a little less.
 */
function forPack(def: UnitDef, n: number): UnitDef {
  const k = Math.max(1, Math.min(PACK.length, n));
  const own = PACK_ID[def.id];
  const p = (k === 1 ? own?.one : k === 3 ? own?.three : undefined) ?? PACK[k - 1];
  if (p.hp === 1 && p.atk === 1) return def;
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * p.hp), atk: Math.round(st.atk * p.atk), mag: Math.round(st.mag * p.atk) } };
}

/** The Choir's own, met loose on the road or below the streets and not in the set pieces they were drawn for (fitted.ts). */
function forLoose(def: UnitDef): UnitDef {
  const p = DRAWN_FIT[def.id];
  if (!p || (p.hp === 1 && p.atk === 1)) return def;
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * p.hp), atk: Math.round(st.atk * p.atk), mag: Math.round(st.mag * p.atk) } };
}

/** One of Act I's set fights, by how hard its own foes stand (fitted.ts). */
function forStory(def: UnitDef, enc: string, foes?: string[]): UnitDef {
  const p = (foes && STORY_FIT[`${enc}:${foes.join('+')}`]) ?? STORY_FIT[enc];
  if (!p || (p.hp === 1 && p.atk === 1)) return def;
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * p.hp), atk: Math.round(st.atk * p.atk), mag: Math.round(st.mag * p.atk) } };
}

/** A creature of the sea's islands, as it is for a company of n. */
function forFew(def: UnitDef, n?: number): UnitDef {
  if (!n || n === 4) return def;
  const few = seaFew(n);
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * few.hp), atk: Math.round(st.atk * few.atk), mag: Math.round(st.mag * few.atk) } };
}

/**
 * A creature of the waters, or of the drowned Under-Vell, for exactly who is aboard: as many as there are of them
 * (`seaFew`), and then this company's own dial (fitted.ts WATER_CO), since who they are matters as much as how many.
 */
function afloat(def: UnitDef, n: number, who: string, foes: string[]): UnitDef {
  const one = { hp: 1, atk: 1 };
  const all = [seaFew(n), WATER_FIT[def.id] ?? one, WATER_CO[who] ?? one, WATER_PACK[Math.min(3, foes.length) - 1], WATER_BY[`${foes.join('+')}@${who}`] ?? one];
  const hp = all.reduce((m, f) => m * f.hp, 1);
  const atk = all.reduce((m, f) => m * f.atk, 1);
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * hp), atk: Math.round(st.atk * atk), mag: Math.round(st.mag * atk) } };
}

/** Fitted dials for creatures fought below their tier's level, by tier. */
export const DOWN_FIT: Record<number, { hp: number; atk: number }> = { 3: { hp: 0.8, atk: 0.82 } };

/** A creature as it stands at a level: its country's, on the road, or its own tier's. */
export function foeAt(id: string, level?: number): UnitDef {
  const def = grownTo(id, level);
  const p = level ? LEVEL_FIT[`${id}@${level}`] : undefined;
  if (!p) return def;
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * p.hp), atk: Math.round(st.atk * p.atk), mag: Math.round(st.mag * p.atk) } };
}

/** A creature as its own water has it (waters.ts), for a full company: what the bestiary shows for one met only there. */
export function foeInWater(id: string, level: number): UnitDef {
  const def = foeAt(id, level);
  const p = WATER_FIT[id] ?? { hp: 1, atk: 1 };
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * p.hp), atk: Math.round(st.atk * p.atk), mag: Math.round(st.mag * p.atk) } };
}

function grownTo(id: string, level?: number): UnitDef {
  const k = KIN[id];
  // The Choir's own (an Echo, a Warden) met later on the river: grown the way a creature grows with its country,
  // force as fast as a hero's and guard more gently, from the level they were drawn at in Vell.
  if (!k && level && FOES[id] && !BOSSES[id] && level > foeLevel(id)) {
    const m = levelScale(foeLevel(id), level);
    const g = 0.75 + m / 4;
    const f = 0.6 + 0.4 * m;
    // They were drawn against the Act I company, which had a skill or two each; the company that meets them on the
    // river has many, so they carry more for every level they are met above where they were drawn
    // (fitted on fightbench.py against the Glass Orchard's other fights).
    // Up to ten levels' worth: past that, the river's own creatures are what is hard there.
    const up = Math.min(10, level - foeLevel(id));
    const hp = m * (1 + 0.06 * up);
    const hit = f * (1 + 0.03 * up);
    const st = FOES[id].stats;
    return { ...FOES[id], stats: { ...st, hp: Math.round(st.hp * hp), atk: Math.round(st.atk * hit), mag: Math.round(st.mag * hit), def: Math.round(st.def * g), res: Math.round(st.res * g) } };
  }
  if (!k || !level || level === TIER_LEVEL[k.tier]) return FOES[id];
  const def = kinUnit(k, levelScale(TIER_LEVEL[k.tier], level));
  // A company met below a creature's tier knows fewer skills than the one it was balanced against.
  // Scaling by strength alone leaves the glass, ink and bell creatures (tier 3) hard at Act II's levels;
  // this was fitted on the countries bench (bench.py countries). Tier 2 scales as it is.
  const fit = DOWN_FIT[k.tier];
  if (!fit || level > TIER_LEVEL[k.tier]) return def;
  const st = def.stats;
  return { ...def, stats: { ...st, hp: Math.round(st.hp * fit.hp), atk: Math.round(st.atk * fit.atk), mag: Math.round(st.mag * fit.atk) } };
}

/** Where a line of foes stands across the field: spaced by their widths, feet on the ground, flyers higher. */
function lineUp(ids: string[]): Array<[number, number]> {
  const sizes = ids.map((id) => (KIN[id] ? kinSize(KIN[id]) : { w: 12, h: 19 }));
  const total = sizes.reduce((a, z) => a + z.w, 0);
  // They come toward the light: the line starts well inside the field, nearer the lantern.
  const gap = Math.max(1, Math.floor((76 - total) / (ids.length + 1)));
  let x = 12 + gap;
  return sizes.map((z, i) => {
    const k = KIN[ids[i]];
    const at: [number, number] = [x, 37 - z.h - (k?.hover ? 6 : 0) + (i % 2)];
    x += z.w + gap;
    return at;
  });
}

// ------------------------------------------------------------------ skills the foes use

const E_STRIKE: Skill = { id: 'strike', name: 'Strike', cost: 0, element: 'none', target: 'foe', power: 6, kind: 'phys', desc: '', fx: 'strike' };
const E_TOLL: Skill = { id: 'toll', name: 'Toll', cost: 0, element: 'umbral', target: 'foes', power: 0, kind: 'status', status: 'slow', turns: 3, desc: '', fx: 'toll' };
const E_LAMENT: Skill = { id: 'lament', name: 'Lament', cost: 4, element: 'umbral', target: 'foe', power: 9, kind: 'mag', desc: '', fx: 'lament' };
const E_HUSH: Skill = { id: 'hush', name: 'Hush', cost: 4, element: 'umbral', target: 'foe', power: 0, kind: 'status', status: 'silence', turns: 2, desc: '', fx: 'hush' };
const E_PRUNE: Skill = { id: 'cutsBack', name: 'Cuts Back', cost: 4, element: 'none', target: 'foe', power: 14, kind: 'phys', status: 'slow', turns: 2, desc: '', fx: 'cutsBack' };
const E_KEEN: Skill = { id: 'keen', name: 'Keen', cost: 4, element: 'none', target: 'allies', power: 0, kind: 'buff', status: 'haste', turns: 3, desc: '', fx: 'keen' };
const E_REFRAIN: Skill = { id: 'refrain', name: 'Refrain', cost: 6, element: 'umbral', target: 'foe', power: 10, kind: 'mag', desc: '', fx: 'refrain' };
const E_VEIL: Skill = { id: 'veilRend', name: 'Veil Rend', cost: 0, element: 'none', target: 'foe', power: 16, kind: 'phys', desc: '', fx: 'veilRend' };
const E_UNMAKE: Skill = { id: 'unmake', name: 'Unmake', cost: 6, element: 'umbral', target: 'foe', power: 8, kind: 'special', desc: '', fx: 'unmake' };
const E_CHORUS: Skill = { id: 'chorus', name: 'Hollow Chorus', cost: 10, element: 'umbral', target: 'foes', power: 15, kind: 'mag', desc: '', fx: 'chorus' };
const E_WORD: Skill = { id: 'hollowWord', name: 'Hollow Word', cost: 4, element: 'umbral', target: 'foe', power: 11, kind: 'mag', desc: '', fx: 'hollowWord' };
const E_GUTTER: Skill = { id: 'gutter', name: 'Gutter', cost: 3, element: 'umbral', target: 'foe', power: 9, kind: 'mag', desc: '', fx: 'lament' };

/** The skill a unit has lost to Unmade, if any: the last one it learned. */
export function lostSkill(u: Unit): Skill | null {
  return u.unmade >= 1 && u.def.skills.length ? u.def.skills[u.def.skills.length - 1] : null;
}

// ------------------------------------------------------------------ runner

export class Runner {
  t = 0;
  done = false;
  duration = 0;
  onDone: (() => void) | null = null;
  private beats: Array<{ at: number; fn: () => void }> = [];
  private inOrder = true;

  at(time: number, fn: () => void): this {
    this.beats.push({ at: time, fn });
    this.inOrder = false;
    this.duration = Math.max(this.duration, time);
    return this;
  }

  update(dt: number): void {
    if (this.done) return;
    this.t += dt;
    if (!this.inOrder) {
      this.beats.sort((a, b) => a.at - b.at);
      this.inOrder = true;
    }
    while (this.beats.length && this.beats[0].at <= this.t) {
      const beat = this.beats.shift()!;
      beat.fn();
    }
    if (this.t >= this.duration) {
      this.done = true;
      this.onDone?.();
    }
  }
}

// ------------------------------------------------------------------ helpers

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hasStatus(u: Unit, kind: StatusKind): boolean {
  return u.statuses.some((s) => s.kind === kind);
}

export function addStatus(u: Unit, kind: StatusKind, turns: number): void {
  if (u.traits?.immune?.includes(kind)) return;
  const found = u.statuses.find((s) => s.kind === kind);
  if (found) found.turns = Math.max(found.turns, turns);
  else u.statuses.push({ kind, turns });
}

export function removeStatus(u: Unit, kind: StatusKind): void {
  u.statuses = u.statuses.filter((s) => s.kind !== kind);
}

/** The names that weigh: the held ones, but not one Sera only knows by what they lost (the Book of Returned Names). */
export function weighing(): number {
  return heldNames().filter((id) => !isTraced(id)).length;
}

/** The weight of names: past five held, every one the party carries slows them. */
export function weightMult(): number {
  const n = weighing();
  return n > 5 ? Math.max(0.7, 1 - 0.06 * (n - 5)) : 1;
}

function speedMult(u: Unit): number {
  const w = u.side === 'party' ? weightMult() : 1;
  if (hasStatus(u, 'haste')) return 1.35 * w;
  if (hasStatus(u, 'slow')) return 0.65 * w;
  return w;
}

/** Sera's big plays spend the Lantern. */
const LANTERN_SKILLS: Record<string, number> = { lumen: 5, lanternWard: 5 };

function makeUnit(def: UnitDef, side: Side, uid: string, x: number, y: number): Unit {
  return {
    uid,
    def,
    side,
    hp: def.stats.hp,
    mp: def.stats.mp,
    statuses: [],
    charge: 0,
    guard: false,
    pose: 'idle',
    x,
    y,
    hurt: 0,
    flash: 0,
    taunt: 0,
    usedHush: false,
    usedKeen: false,
    tollCd: 0,
    chorusCd: 2,
    charging: false,
    isEcho: def.id === 'echo',
    unmade: 0,
    kindled: 0,
    thorns: 0,
  };
}

// ------------------------------------------------------------------ battle

export class Battle {
  party: Unit[];
  /** Companions waiting out of the fight; Switch trades one for whoever is acting. */
  reserve: Unit[] = [];
  /** Every hero who stood in the light at some point in this fight: only they learn from it. */
  fought = new Set<string>();
  /** The level the creatures here stand at (their country's, or the boss's), when it isn't their tier's. */
  foeLevel: number | undefined = undefined;
  foes: Unit[];
  log: LogLine[] = [];
  turn = 0;
  round = 1;
  /** Lampwrights' Row: Ilm, reading the houses up out of the water. He does not act; the party keeps him standing. */
  ward: Unit | null = null;
  /** How many of the Row's houses he has read up so far. */
  houses = 0;
  private acted = new Set<string>();
  phase: 1 | 2 | 3 = 1;
  /** Seconds left of the Court's last moment, when the Veil parts and the masks show beneath it. */
  glimpse = 0;
  /** Seconds left of Vespera turning from the Veil into the Choir (TURN_TIME long). */
  turning = 0;
  outcome: 'win' | 'lose' | null = null;
  active: Unit | null = null;
  awaiting = false;
  runner: Runner | null = null;
  fx: FxEvent[] = [];
  items: ItemStack[];
  damageDealt = 0;
  itemsUsed = 0;
  turnsTaken = 0;
  /** Which fight this is: a district of Vell, or the Court with its boss phases. */
  readonly encounter: EncounterId;
  /** The place name shown in the header. */
  place: string;
  private rng: () => number;

  /** The lantern: how high the flame is turned (0 out, 3 full), and the oil left to burn, 0 to 100. */
  flame = 2;
  oil = 100;
  /** Rounds the whole field stays lit after the party lights it together. */
  revealed = 0;
  /** The ground the fight is on. */
  hazard: Hazard | null = null;
  /** A foe's tell: the window, in the runner's own seconds, when a guard turns the blow aside. */
  tell: { unit: Unit; open: number; close: number } | null = null;
  private parryGood = false;
  private parryTried = false;
  /** Names burned in the lantern this fight; each burns once. */
  burned = new Set<string>();
  /** Foes let go by name rather than beaten, and blows turned aside. */
  released = 0;
  /** Someone who stands with the company for this fight without being commanded (Vespera, in Chapter 14). */
  ally: 'vespera' | 'wren' | null = null;
  /** Vespera has just failed to hold a boss's voice back: said once, not every round. */
  private slipped = false;
  /** Chapter 16: Hesk has put the brand down. Nothing ends this but her name, said by the one she asked. */
  asking = false;
  private spawned = 0;
  /** The fight ended with a name, not a blow: the last foe standing was given back. */
  endedByName = false;
  /** Who was given back by name in this fight, in order. */
  givenBack: string[] = [];
  /** Names read off a foe that wears them (the Leviathan), in the order read. */
  readOff: string[] = [];
  /** Set while two of the party land a Together, so a foe can tell two voices from one (the First Name). */
  together = false;
  /** Names that can be said in this fight whatever became of them in the ledger: the ones it gives the player (api.learn). */
  private speak = new Set<string>();
  /** Names read off a foe in this fight. One can be in the ledger already as something other than held (kept in a lamp; or an errand's own, met before). */
  private showing = new Set<string>();
  /** Names a boss was given back in this fight. The ledger is told when the fight is won (main.ts commitWin). */
  saidBack: string[] = [];
  /** Creatures' names given back in this fight, and what each was before: a lost fight is a fight that did not happen. */
  private gave: Array<[string, ReturnType<typeof fateOf>]> = [];
  private give(id: string): void {
    this.gave.push([id, fateOf(id)]);
    setFate(id, 'given');
  }
  takeBack(): void {
    for (const [id, was] of this.gave.splice(0).reverse()) setFate(id, was ?? 'held');
  }
  /** What the story says is true about this fight that a boss may need: 'ilm:last' (his name is on the Leviathan). */
  told = new Set<string>();
  parries = 0;
  /** A blow that cannot miss in the dark (the lantern held right up to it). */
  private sure = false;
  /** The light held steady: no oil burned at the next round. */
  private steady = false;
  private saidLow = false;
  /** Commands cut out of the party's menus (the Censor). */
  erased = new Set<string>();
  /** One creature met alone on the road: an old one of its kind, harder than its pack-mates and worth more. */
  old = false;
  /** At sea: a creature sized to who is aboard, for what comes up and for anything it calls. */
  private sizeToBoat: (def: UnitDef) => UnitDef = (def) => def;
  /** How thin Sera came into this fight (Chapter 12's case): she starts it worn, and the room shows through her. */
  seraWorn = 0;
  /** What a boss can do to the fight. */
  readonly api: BossApi;

  constructor(seed = 0xa17e, encounter: EncounterId = 'court', roster: HeroKey[] = ACT_ONE_ROSTER) {
    // Chapter 1: Odalys is still on the Ferry Steps; only Bryn and Linnet woke in the hall with Sera.
    if (encounter === 'wake') roster = roster.filter((k) => k === 'sera' || k === 'bryn' || k === 'linnet');
    this.rng = mulberry32(seed);
    this.encounter = encounter;
    this.place = encounter === 'court' ? 'THE DROWNED COURT' : encounter === 'under' || encounter === 'guild' ? 'UNDER-VELL' : encounter === 'road' ? roadSetup.place : encounter === 'downs' ? 'THE EMBER DOWNS' : encounter === 'salt' ? 'SALTMERE' : encounter === 'glass' ? 'THE GLASS ORCHARD' : encounter === 'quire' ? 'QUIRE' : encounter === 'bell' ? (belowSetup.place ?? 'THE BELLWOLD') : encounter === 'old' ? (belowSetup.place ?? 'AN OLD PLACE') : encounter === 'boss' ? (BOSSES[bossSetup.id]?.where ?? 'THE DARK').toUpperCase() : DISTRICTS.find((d) => d.id === encounter)?.name ?? 'VELL';
    const units = roster.map((key, i) => {
      // Each hero comes in with what they carry and wear.
      const def = equippedDef(key, partyLevel.at || undefined);
      const [x, y] = SLOTS[Math.min(i, SLOTS.length - 1)];
      const u = makeUnit(def, 'party', key, x, y);
      u.traits = traitsOf(key);
      // On the road, mana stays spent between fights until a Waystone; everywhere else a fight starts full.
      const carried = encounter === 'road' || (encounter === 'boss' && bossSetup.back === 'road') ? inv.mana[key] : undefined;
      if (carried !== undefined && !partyLevel.at) u.mp = Math.max(0, Math.min(u.def.stats.mp, carried));
      // Gear that goes into the fight already working: a warded cloak, a coin that hurries you.
      for (const st of u.traits.start ?? []) addStatus(u, st.status, st.turns);
      return u;
    });
    this.party = units.slice(0, SLOTS.length);
    this.reserve = units.slice(SLOTS.length);
    for (const u of this.party) this.fought.add(u.def.id);
    this.api = {
      b: this,
      log: (text, tone = 'ink', noise) => this.pushLog(text, tone, noise),
      emit: (ev) => this.emit(ev),
      rng: () => this.rng(),
      hit: (actor, target, base, element, physical) => this.damage(actor, target, base, element, physical),
      heal: (target, amount) => {
        if (target.hp <= 0) return;
        target.hp = Math.min(target.def.stats.hp, target.hp + Math.round(amount));
        this.emit({ kind: 'heal', target, amount: Math.round(amount) });
      },
      unmake: (t) => this.unmake(t),
      kill: (u) => this.kill(u),
      release: (u, as, named) => this.release(u, as, named),
      spawn: (id, x, y) => {
        // What a boss of the sea grows is grown at the sea's level and for the company it is fighting, as the boss is.
        const sea = encounter === 'boss' && bossSetup.level;
        const def = sea && KIN[id] ? forFew(foeAt(id, bossSetup.level), bossSetup.company) : FOES[id];
        if (!def) return null;
        const u = makeUnit(def, 'foes', `${id}#${this.spawned++}`, x, y);
        this.foes.push(u);
        this.christen(u);
        this.emit({ kind: 'spawn', unit: u, element: 'umbral' });
        return u;
      },
      learn: (id) => {
        learn(id);
        this.speak.add(id);
      },
      end: (text) => {
        for (const f of this.foes) if (f.hp > 0) this.release(f, undefined, false);
        this.pushLog(text, 'gold');
      },
    };
    if (encounter === 'boss') {
      const d = BOSSES[bossSetup.id];
      for (const f of bossSetup.told ?? []) this.told.add(f);
      this.foeLevel = bossSetup.level ?? BOSS_AT[d.id];
      this.asking = !!bossSetup.asking && d.id === 'hesk2';
      // An island's boss can have someone beside the company who is not in it (Wren, rooted, at the Glass Reef).
      this.ally = bossSetup.back === 'walk' && bossSetup.level ? belowSetup.ally ?? null : null;
      // Alone, a boss stands in the middle of the field; with others, at the back of them.
      const boss = makeUnit(bossAt(d.id), 'foes', d.id, d.adds?.length ? 6 : Math.max(6, 46 - Math.floor(d.w / 2)), 37 - d.h);
      // Met by one aboard the Quiet, a boss brings one of its own with it at most: three of anything is a wall to one lamplighter.
      // Someone alone meets a boss with one of its company at most. The Sentry Choir is the exception: its
      // three bells are the boss, and the canon only rings while all three stand, so it comes whole to anyone.
      const adds = (d.adds ?? []).slice(0, d.id !== 'sentrychoir' && bossSetup.level && (bossSetup.company ?? 4) <= 1 ? 1 : undefined);
      const sameKind = adds.every((a) => a === d.id);
      if (sameKind && adds.length) {
        // Linked parts of one boss stand side by side.
        const step = Math.floor(78 / (adds.length + 1));
        boss.x = 6;
        this.foes = [boss, ...adds.map((id, i) => makeUnit(bossAt(id, d.id), 'foes', `${id}${i + 1}`, 6 + step * (i + 1), 37 - d.h - (i % 2) * 2))];
      } else {
        const spots = lineUp(adds);
        this.foes = [boss, ...adds.map((id, i) => makeUnit(bossAt(id, d.id), 'foes', `${id}${i}`, Math.max(d.w + 10, spots[i][0] + 20), spots[i][1]))];
        if (adds.length) {
          // The adds stand in front of it, nearer the light.
          let x = boss.x + d.w + 2;
          for (const a of this.foes.slice(1)) {
            a.x = Math.min(84, x);
            x += 15;
          }
        }
      }
      this.pushLog(this.asking ? belowSetup.lead : d.lead, 'lilac');
    } else if (encounter === 'oil') {
      // The Oil Market: the Wick-mother and the wick-men she keeps lit.
      const d = BOSSES.wickmother;
      this.foes = [makeUnit(FOES.wickmother, 'foes', 'wickmother', 12, 37 - d.h), makeUnit(FOES.wickman, 'foes', 'wickA', 50, 18), makeUnit(FOES.wickman, 'foes', 'wickB', 72, 18)];
      this.pushLog(this.asking ? belowSetup.lead : d.lead, 'lilac');
    } else if (encounter === 'road') {
      const spots = lineUp(roadSetup.foes);
      this.foeLevel = roadSetup.level;
      // An errand's foe is someone in particular, not an old one of its kind: it stands as two of them would, each.
      const many = roadSetup.names ? 2 : roadSetup.foes.length;
      // A pack whose members pull against each other (one too soft for the other's company) carries its own
      // fit, by who is in it and the country's level (fitted.ts, keys `road:<ids, sorted>@<level>`).
      const packKey = `road:${[...roadSetup.foes].sort().join('+')}@${roadSetup.level ?? 0}`;
      const packFit = roadSetup.names ? undefined : STORY_FIT[packKey];
      const inPack = (def: UnitDef): UnitDef => {
        if (!packFit || (packFit.hp === 1 && packFit.atk === 1)) return def;
        const st = def.stats;
        return { ...def, stats: { ...st, hp: Math.round(st.hp * packFit.hp), atk: Math.round(st.atk * packFit.atk), mag: Math.round(st.mag * packFit.atk) } };
      };
      if (roadSetup.company) {
        const { company, who, foes } = roadSetup;
        this.sizeToBoat = (def) => afloat(def, company, who ?? '', foes);
      }
      const sized = (def: UnitDef): UnitDef => (roadSetup.company ? this.sizeToBoat(inPack(def)) : inPack(forPack(forLoose(def), many)));
      this.foes = roadSetup.foes.map((id, i) => makeUnit(sized(foeAt(id, this.foeLevel)), 'foes', `${id}${i}`, spots[i][0], spots[i][1]));
      this.pushLog(roadSetup.lead, 'lilac');
      this.old = many === 1;
      if (this.old) this.pushLog(`${this.foes[0].def.name} is alone, and old, and stronger than the ones that go about together.`, 'dust');
    } else if (encounter === 'under' || encounter === 'guild' || encounter === 'wake' || encounter === 'clock' || encounter === 'downs' || encounter === 'old' || encounter === 'salt' || encounter === 'glass' || encounter === 'quire' || encounter === 'bell') {
      const spots: Array<[number, number]> = belowSetup.foes.length === 2 ? [[24, 19], [56, 17]] : [[16, 19], [40, 16], [64, 19]];
      // (Under-Vell's own stand at their tier's level, until it is drowned: then at the sea's, for who is aboard.)
      const drownedUnder = encounter === 'under' && !!belowSetup.company;
      this.foeLevel = (encounter === 'under' || encounter === 'guild') && !drownedUnder ? undefined : belowSetup.level;
      this.ally = belowSetup.ally ?? null;
      // At sea a fight is sized to the company; everywhere else, to how many of them there are.
      const loose = encounter === 'under' || encounter === 'guild' || encounter === 'glass' ? forLoose : (def: UnitDef): UnitDef => def;
      // And at sea, for exactly who is aboard, where that company has been played and fitted.
      const by = belowSetup.company ? SEA_BY[`${belowSetup.foes.join('+')}@${belowSetup.who ?? ''}`] : undefined;
      const aboard = (def: UnitDef): UnitDef => (by ? { ...def, stats: { ...def.stats, hp: Math.round(def.stats.hp * by.hp), atk: Math.round(def.stats.atk * by.atk), mag: Math.round(def.stats.mag * by.atk) } } : def);
      const sized = (def: UnitDef): UnitDef => drownedUnder ? afloat(def, belowSetup.company!, belowSetup.who ?? '', belowSetup.foes) : forStory(belowSetup.company ? aboard(forFew(def, belowSetup.company)) : forPack(loose(def), belowSetup.foes.length), encounter, belowSetup.foes);
      this.foes = belowSetup.foes.map((id, i) => makeUnit(sized(foeAt(id, this.foeLevel)), 'foes', `${id}${i}`, spots[i][0], KIN[id] ? 37 - kinSize(KIN[id]).h - (KIN[id].hover ? 6 : 0) + spots[i][1] - 19 : spots[i][1]));
      // (A creature's feet are on the ground whatever its height: a low one placed by its head stood off among the trees.)
      // An Echo wearing someone's voice can be given it back: a held name said to it releases it.
      (belowSetup.names ?? []).forEach((id, i) => {
        const f = this.foes[i];
        if (!id || !f) return;
        f.nameId = id;
        if (f.def.id === 'echo') f.isEcho = true;
      });
      this.pushLog(belowSetup.lead, 'lilac');
    } else if (encounter === 'row') {
      // Lampwrights' Row: Smoothfaces come down the street toward the sound of an old man reading.
      this.foes = [makeUnit(forStory(FOES.smoothface, 'row'), 'foes', 'smoothA', 8, 18), makeUnit(forStory(FOES.smoothface, 'row'), 'foes', 'smoothB', 32, 17)];
      const ilm = makeUnit(equippedDef('ilm'), 'party', 'ilm', 76, 14);
      // The reading wards him: blows on him land as if he were guarding.
      ilm.guard = true;
      ilm.pose = 'cast';
      this.ward = ilm;
      this.pushLog('The old man is Ilm. He reads, and the Row comes up out of the water, a house at a time. Keep him standing.', 'lilac');
    } else if (encounter === 'ferry') {
      this.foes = [
        makeUnit(forStory(FOES.sentry, 'ferry'), 'foes', 'sentryA', 17, 21),
        // An Echo: a borrowed voice drifting down the steps toward the barge, for the names it is burning.
        makeUnit(forStory(FOES.echo, 'ferry'), 'foes', 'echoA', 40, 17),
        makeUnit(forStory(FOES.sentry, 'ferry'), 'foes', 'sentryB', 62, 21),
      ];
      this.pushLog('The bells come down the steps, tolling for no one, and a borrowed voice drifts after them toward the barge.', 'lilac');
      if (this.reserve.some((u) => u.def.id === 'odalys')) this.pushLog('Odalys stands by her pyre. Switch, and she steps in.', 'ember');
    } else {
      this.foes = [
        makeUnit(FOES.sentry, 'foes', 'sentryA', 19, 21),
        makeUnit(FOES.sentry, 'foes', 'sentryB', 59, 21),
        makeUnit(FOES.warden, 'foes', 'warden', 36, 13),
      ];
      this.pushLog('The court is quiet. The bells are not.', 'lilac');
    }
    this.foes.forEach((f) => this.christen(f));
    // Chapter 1's first fight: one of the two still wears the baker's apron, and he is the baker.
    if (encounter === 'wake' && this.foes[0] && fateOf('kin_mabry') !== 'given' && fateOf('kin_mabry') !== 'let') {
      this.foes[0].nameId = 'kin_mabry';
      if (this.foes[1]?.nameId === 'kin_mabry') this.foes[1].nameId = 'kin_dunne';
    }
    // Each boss sets its own stage, once per kind.
    const started = new Set<string>();
    for (const f of this.foes) {
      const d = BOSSES[f.def.id];
      if (!d || started.has(d.id)) continue;
      started.add(d.id);
      d.start?.(this.api, f);
    }
    // An errand's foe is someone in particular.
    if (encounter === 'road' && roadSetup.names) {
      roadSetup.names.forEach((id, i) => {
        if (id && this.foes[i]) this.foes[i].nameId = id;
      });
    }
    // The pack, as it stands: the three every lamplighter carries, and anything else bought and not yet used.
    this.items = ITEMS.map((item) => ({ item, count: inv.items[item.id] ?? 0 })).filter((st) => st.count > 0 || ['tonic', 'ether', 'salt'].includes(st.item.id));
    this.pushLog(this.party.some((u) => u.def.id === 'sera') ? 'Sera lifts the lantern.' : 'No lantern. They fight by what light there is.', 'gold');
    if (encounter === 'wake') this.pushLog('Watch for the tell: a guard as the blow lands turns it.', 'dust');
    this.allyHolds();
    this.start();
    // Anyone whose lost thing Sera has found is known as soon as the lantern reaches them.
    for (const f of this.living('foes')) if (f.nameId && isTraced(f.nameId)) this.tryRead(f);
  }

  living(side: Side): Unit[] {
    return (side === 'party' ? this.party : this.foes).filter((u) => u.hp > 0);
  }

  all(side: Side): Unit[] {
    return side === 'party' ? this.party : this.foes;
  }

  pushLog(text: string, tone: Tone = 'ink', noise = false): void {
    this.log.push(noise ? { text, tone, noise } : { text, tone });
    if (this.log.length > 40) this.log.shift();
  }

  emit(ev: FxEvent): void {
    this.fx.push(ev);
  }

  // ---------------------------------------------------------------- the lantern, the ground, the names

  /** How far the lantern's light reaches across the field, in cells, from where it hangs. */
  reach(): number {
    if (this.flame <= 0) return 0;
    let r = [0, 30, 52, 80][this.flame];
    r += Math.min(4, heldNames().length) * 3;
    if (this.party.some((u) => u.kindled > 0 && u.hp > 0)) r += 12;
    if (this.hazard === 'fog') r -= 14;
    if (this.hazard === 'still') r -= 10;
    if (!this.party.some((u) => u.def.id === 'sera' && u.hp > 0)) r -= 10;
    // The Lantern itself: a strong light reaches further, a failing one less.
    r += Math.round((inv.light - 50) / 6);
    return Math.max(0, r);
  }

  /** Whether a unit stands in the light. The party always does: the lantern is theirs. */
  lit(u: Unit): boolean {
    if (u.side === 'party' || this.revealed > 0 || BOSSES[u.def.id]) return true;
    return LANTERN_X - (u.x + 10) <= this.reach();
  }

  /** What the fight is fought on, from the place and its weather; said once. */
  setGround(h: Hazard | null): void {
    this.hazard = h;
    if (h) this.pushLog(HAZARD_LEAD[h], 'frost');
  }

  hazardLabel(): string {
    return this.hazard ? HAZARD_LABEL[this.hazard] : '';
  }

  /** Give a foe the name of who it was, if its kind carries one and that name is still out there. */
  private christen(f: Unit): void {
    const pool = FOE_NAMES[f.def.id];
    if (!pool) return;
    const taken = new Set(this.foes.map((u) => u.nameId).filter(Boolean));
    const free = pool.filter((n) => !taken.has(n.id) && fateOf(n.id) !== 'given' && fateOf(n.id) !== 'let');
    if (!free.length) return;
    const pick = free[Math.floor(this.rng() * free.length)];
    f.nameId = pick.id;
    f.knew = pick.knew;
  }

  /** Read a foe's name off it: once it is weak enough and in the light (sooner with the lantern full). */
  private tryRead(f: Unit, force = false): void {
    if (!f.nameId || f.nameRead || f.hp <= 0) return;
    // What they lost, found in the world first (the Book of Returned Names): Sera knows them as soon as the light does.
    const known = isTraced(f.nameId);
    const at = known ? 1 : this.flame >= 3 || this.revealed > 0 ? 0.65 : 0.4;
    if (!force && (f.hp / f.def.stats.hp > at || !this.lit(f))) return;
    f.nameRead = true;
    learn(f.nameId);
    this.showing.add(f.nameId);
    if (known) this.pushLog(`Sera knows this one by what they lost: ${NAMES[f.nameId].name.toUpperCase()}. Say it, and it can go sooner.`, 'gold');
    else this.pushLog(`${READ_LINE[f.def.id] ?? 'A name shows on it'}: ${NAMES[f.nameId].name.toUpperCase()}. Say it, and it can go.`, 'gold');
    this.emit({ kind: 'telegraph', unit: f, element: 'radiant' });
  }

  /** Names that can be said in this fight: the held ones, any read off a foe in it, and any the fight itself has given. */
  namesToSay(): string[] {
    const names = heldNames();
    // (One read off a foe and given back since is done with, as it always was.)
    return [...new Set([...names, ...this.speak, ...[...this.showing].filter((id) => this.foes.some((f) => f.hp > 0 && f.nameId === id))])];
  }

  /** Whether the fight itself has given this name to be said in it: a boss's own, or one it wears. */
  gives(id: string): boolean {
    return this.speak.has(id);
  }

  /** Only a name still held can be burned, and only once. */
  canBurn(id: string): boolean {
    return !this.burned.has(id) && heldNames().includes(id);
  }

  /** A guard pressed while a foe is coming: in the window, the blow is turned. Returns how it went. */
  parry(): 'good' | 'early' | 'none' {
    if (!this.tell || !this.runner || this.parryTried) return 'none';
    this.parryTried = true;
    const now = this.runner.t;
    if (now >= this.tell.open && now <= this.tell.close) {
      this.parryGood = true;
      return 'good';
    }
    return 'early';
  }

  /** Whether a pair can act together toward a goal now. */
  canTeam(actor: Unit, partner: Unit, goal: Goal): boolean {
    const cost = GOAL_COST[goal];
    return partner !== actor && partner.side === 'party' && partner.hp > 0 && this.party.includes(partner) && actor.mp >= cost && partner.mp >= cost && !hasStatus(actor, 'silence') && !hasStatus(partner, 'silence');
  }

  /**
   * Whether a silence lands. On creatures, always. On the Choir's mouths, never. On a named boss, by that boss's own
   * chance (`hush` in bosses.ts), and each one that takes makes the next less likely, so none can be held silent.
   * A silence that lands always lasts its skill's turns (two of the target's own turns): the dice are only on landing.
   */
  private hush(t: Unit): 'takes' | 'resists' | 'never' {
    if (t.def.id === 'warden' || t.def.id === 'pruner' || t.def.id === 'vespera2') return 'never';
    const boss = BOSSES[t.def.id];
    if (!boss) return 'takes';
    const base = boss.hush ?? 0.45;
    if (base <= 0) return 'never';
    if (this.rng() >= base * Math.pow(0.6, t.hushed ?? 0)) return 'resists';
    t.hushed = (t.hushed ?? 0) + 1;
    return 'takes';
  }

  private release(f: Unit, as?: string, named = true): void {
    f.hp = 0;
    f.pose = 'fallen';
    f.statuses = [];
    f.gone = true;
    if (named) {
      // Every name given back fills the Lantern a little.
      lightBy(3);
      this.released += 1;
      this.givenBack.push(as ?? (f.nameId ? NAMES[f.nameId].name : f.def.name));
      this.endedByName = this.foes.every((x) => x.hp <= 0);
    }
    this.emit({ kind: 'release', unit: f, element: 'radiant', named });
  }

  /** Something comes toward the light wearing a borrowed voice. */
  private drawEcho(): void {
    if (this.living('foes').length >= 4) return;
    const spots: Array<[number, number]> = [[6, 23], [28, 24], [50, 23], [70, 24]];
    const alive = this.foes.filter((u) => u.hp > 0);
    const spot = spots.find(([x]) => !alive.some((u) => Math.abs(u.x - x) < 14));
    if (!spot) return;
    const e = makeUnit(FOES.echo, 'foes', `echo${Math.floor(this.rng() * 9999)}`, spot[0], spot[1]);
    e.isEcho = true;
    e.drawn = true;
    this.foes.push(e);
    this.emit({ kind: 'spawn', unit: e, element: 'umbral' });
    this.pushLog('Something comes toward the light, wearing a voice you know.', 'lilac');
  }

  /** At each new round: the lantern burns, and the ground does what it does. */
  /** Chapter 14: Vespera holds one voice back each round. It is the only thing she does, and she does it well. */
  private allyHolds(): void {
    if (this.ally === 'wren') {
      // Rooted beside the Mother Pane, she can still prune: any graft on the company, or else the nearest shardling.
      const held = [...this.party, ...this.reserve].filter((u) => u.hp > 0 && (u as Unit & { grafted?: number }).grafted);
      // She is being grafted in herself: she gets a hand free every other round (every round, if only one of them is standing).
      if (this.round % 2 === 1 && this.living('party').length > 1) return;
      if (held.length) {
        for (const u of held) (u as Unit & { grafted?: number }).grafted = 0;
        this.pushLog(`Wren reaches from where she is rooted and prunes the graft off ${held.map((u) => u.def.short).join(' and ')}.`, 'frost');
        this.emit({ kind: 'buff', target: held[0], element: 'frost' });
        return;
      }
      // The weakest first; one already cut back that far she prunes off altogether.
      const shard = this.living('foes').filter((f) => f.def.id === 'shardling').sort((x, y) => x.hp - y.hp)[0];
      if (shard) {
        const cut = Math.round(shard.def.stats.hp * 0.4);
        if (shard.hp <= cut) {
          this.kill(shard);
          this.pushLog('Wren prunes a shardling off at the root.', 'frost');
        } else {
          shard.hp -= cut;
          this.pushLog('Wren prunes a shardling back.', 'frost');
          this.emit({ kind: 'impact', target: shard, element: 'frost' });
        }
      }
      return;
    }
    if (this.ally !== 'vespera') return;
    const loud = this.living('foes').filter((f) => !hasStatus(f, 'silence'));
    if (!loud.length) return;
    const f = this.pick(loud);
    // Ordinary foes she holds every time. A named boss takes it by its own chance, less each time, as any silence does:
    // none can be held silent, by her or by anyone.
    if (this.hush(f) !== 'takes') {
      if (!this.slipped) this.pushLog(`Vespera reaches for ${f.def.short}’s voice, and it slips her.`, 'dust');
      this.slipped = true;
      return;
    }
    this.slipped = false;
    addStatus(f, 'silence', 1);
    this.pushLog(`Vespera holds ${f.def.short}’s voice back.`, 'lilac');
    this.emit({ kind: 'buff', target: f, element: 'umbral' });
  }

  private newRound(): void {
    this.allyHolds();
    const held = weighing();
    if (this.flame > 0 && !this.steady) {
      this.oil = Math.max(0, this.oil - (this.flame * 3 + held * 0.5 + (this.hazard === 'rain' || this.hazard === 'gale' ? 2 : this.hazard === 'still' ? -1 : 0)));
      if (this.oil <= 0) {
        this.flame = 0;
        this.pushLog('The lantern gutters out. The dark comes in.', 'dust');
      } else if (this.oil < 20 && !this.saidLow) {
        this.saidLow = true;
        this.pushLog('The lantern is low. Feed it, or turn it down.', 'dust');
      }
    }
    this.steady = false;
    this.revealed = Math.max(0, this.revealed - 1);
    const rounded = new Set<string>();
    for (const f of this.foes) {
      const d = BOSSES[f.def.id];
      if (!d?.round || rounded.has(d.id) || f.hp <= 0) continue;
      rounded.add(d.id);
      d.round(this.api, f);
    }
    if (this.ward && this.ward.hp > 0) {
      this.readHouse();
      // He takes no turns of his own for a status to run out on: on him they run by the round.
      for (const s of this.ward.statuses) s.turns -= 1;
      this.ward.statuses = this.ward.statuses.filter((s) => s.turns > 0);
    }
    const living = [...this.living('party'), ...this.living('foes')];
    if (this.hazard === 'tide' && this.round % 3 === 0) {
      this.pushLog('The tide surges up the steps.', 'frost');
      this.emit({ kind: 'ground', fx: 'tide', target: living[0] });
      for (const u of living) {
        if (u.guard) continue;
        addStatus(u, 'slow', 1);
        this.emit({ kind: 'buff', target: u, element: 'frost' });
      }
    }
    if (this.hazard === 'kiln' && living.length && this.rng() < 0.35) {
      const u = this.pick(living);
      addStatus(u, 'burn', 2);
      this.pushLog(`A spark off the kiln catches ${u.def.short}.`, 'ember');
      this.emit({ kind: 'buff', target: u, element: 'ember' });
    }
    if (this.hazard === 'storm' && this.round % 4 === 0 && living.length) {
      const u = this.pick(living);
      const dmg = Math.max(1, Math.round(u.def.stats.hp * 0.08));
      u.hp = Math.max(0, u.hp - dmg);
      u.hurt = 0.5;
      this.pushLog(`Lightning strikes the field. ${u.def.short} takes ${dmg}.`, 'frost');
      this.emit({ kind: 'ground', fx: 'bolt', target: u });
      this.emit({ kind: 'hit', target: u, element: 'storm', amount: dmg });
      if (u.hp <= 0) this.kill(u);
    }
  }

  /** What the ground does to a blow. */
  private groundMult(element: Element, physical: boolean): number {
    switch (this.hazard) {
      case 'kiln':
        return element === 'ember' ? 1.3 : element === 'frost' ? 0.7 : 1;
      case 'rain':
        return element === 'ember' ? 0.8 : 1;
      case 'drowned':
        return element === 'ember' ? 0.5 : element === 'frost' ? 1.2 : 1;
      case 'glass':
        return physical ? 1.15 : 1;
      case 'gale':
        return element === 'storm' ? 1.25 : element === 'ember' ? 0.8 : 1;
      default:
        return 1;
    }
  }

  /** Simulate the charge race forward without spending it. */
  preview(count = 6): Unit[] {
    const living = [...this.living('party'), ...this.living('foes')];
    const rate = living.map((u) => (u.def.stats.spd / 10) * speedMult(u));
    const ch = living.map((u) => u.charge);
    const out: Unit[] = [];
    for (let k = 0; k < count; k++) {
      let p = -1;
      for (let tick = 0; tick < 5000 && p < 0; tick++) {
        for (let i = 0; i < living.length; i++) ch[i] += rate[i];
        for (let i = 0; i < living.length; i++) {
          if (ch[i] >= 100 && (p < 0 || ch[i] > ch[p] || (ch[i] === ch[p] && living[i].def.stats.spd > living[p].def.stats.spd))) p = i;
        }
      }
      if (p < 0) break;
      ch[p] -= 100;
      out.push(living[p]);
    }
    return out;
  }

  private pickActor(): Unit | null {
    const living = [...this.living('party'), ...this.living('foes')];
    if (!living.length) return null;
    // Nobody's pace changes while the race runs: worked out once, not every tick (the names held are counted for it).
    const rate = living.map((u) => (u.def.stats.spd / 10) * speedMult(u));
    for (let tick = 0; tick < 5000; tick++) {
      for (let i = 0; i < living.length; i++) living[i].charge += rate[i];
      let picked: Unit | null = null;
      for (const u of living) {
        if (u.charge >= 100 && (!picked || u.charge > picked.charge || (u.charge === picked.charge && u.def.stats.spd > picked.def.stats.spd))) {
          picked = u;
        }
      }
      if (picked) {
        picked.charge -= 100;
        return picked;
      }
    }
    return living[0];
  }

  start(): void {
    this.nextTurn();
  }

  private nextTurn(): void {
    if (this.outcome || this.runner) return;
    const actor = this.pickActor();
    if (!actor) return;
    this.active = actor;
    this.turnsTaken += 1;
    if (this.acted.has(actor.uid)) {
      this.round += 1;
      this.acted.clear();
      this.newRound();
      // Something at the turn of the round (a bell ringing, a graft drinking) can fell the actor, or
      // everyone in the light: settle that first, so no one acts at an empty field.
      if (actor.hp <= 0 || !this.living('party').length || !this.living('foes').length) {
        this.active = null;
        this.afterAction();
        return;
      }
    }
    this.acted.add(actor.uid);
    actor.guard = false;

    // Turn-start upkeep.
    // (Hesk, asking, is past being burned down: nothing ends that but her name.)
    if (hasStatus(actor, 'burn') && !this.spared(actor)) {
      const dmg = Math.max(1, Math.round(actor.def.stats.hp * 0.04));
      actor.hp = Math.max(0, actor.hp - dmg);
      this.emit({ kind: 'hit', unit: actor, element: 'ember', amount: dmg });
      this.pushLog(`${actor.def.short} burns for ${dmg}.`, 'ember');
      if (actor.hp <= 0) this.kill(actor);
    }
    if (actor.hp > 0 && hasStatus(actor, 'regen')) {
      const heal = Math.max(1, Math.round(actor.def.stats.hp * 0.06));
      actor.hp = Math.min(actor.def.stats.hp, actor.hp + heal);
      this.emit({ kind: 'heal', unit: actor, amount: heal });
      this.pushLog(`${actor.def.short} regains ${heal}.`, 'sage');
    }
    if (actor.traits?.mpTurn && actor.hp > 0) actor.mp = Math.min(actor.def.stats.mp, actor.mp + actor.traits.mpTurn);
    actor.tollCd = Math.max(0, actor.tollCd - 1);
    actor.chorusCd = Math.max(0, actor.chorusCd - 1);

    if (actor.hp <= 0) {
      this.active = null;
      this.afterAction();
      return;
    }

    if (actor.side === 'party') {
      this.awaiting = true;
      actor.pose = 'idle';
    } else {
      this.awaiting = false;
      this.perform(actor, this.towardWard(this.aiAction(actor)));
    }
  }

  canUseSkill(unit: Unit, skill: Skill): boolean {
    if (skill.lost) return false;
    if (unit.side === 'party' && (LANTERN_SKILLS[skill.id] ?? 0) > inv.light) return false;
    return unit.mp >= skill.cost && !hasStatus(unit, 'silence') && lostSkill(unit) !== skill;
  }

  /** Unmade at 2 or more: the unit can no longer use items. */
  canUseItems(unit: Unit): boolean {
    return unit.unmade < 2;
  }

  /** Reserves who could step in now. */
  waiting(): Unit[] {
    return this.reserve.filter((u) => u.hp > 0);
  }

  /** Switch: a reserve takes the acting fighter's place and acts at once; the fighter steps back. */
  switchIn(incoming: Unit): boolean {
    const out = this.active;
    if (!this.awaiting || this.runner || !out || out.side !== 'party' || incoming.hp <= 0) return false;
    const r = this.reserve.indexOf(incoming);
    const slot = this.party.indexOf(out);
    if (r < 0 || slot < 0) return false;
    this.swap(slot, r);
    incoming.charge = out.charge;
    this.acted.delete(out.uid);
    this.acted.add(incoming.uid);
    this.active = incoming;
    this.pushLog(`${incoming.def.short} steps in for ${out.def.short}.`, 'gold');
    return true;
  }

  private swap(slot: number, r: number): void {
    const out = this.party[slot];
    const incoming = this.reserve[r];
    incoming.x = out.x;
    incoming.y = out.y;
    incoming.pose = 'idle';
    out.guard = false;
    out.pose = out.hp > 0 ? 'idle' : 'fallen';
    this.party[slot] = incoming;
    this.reserve[r] = out;
    this.fought.add(incoming.def.id);
    this.emit({ kind: 'spawn', unit: incoming, element: 'radiant' });
  }

  /** Unwrite one more piece of a party member's name. */
  private unmake(t: Unit): void {
    if (t.side !== 'party' || t.hp <= 0 || t.unmade >= 3) return;
    if (t.traits?.keep && this.rng() < t.traits.keep) {
      this.pushLog(`${t.def.short} keeps the name.`, 'sage');
      this.emit({ kind: 'resist', target: t });
      return;
    }
    t.unmade += 1;
    const lost = t.unmade === 1 ? `${lostSkill(t)?.name ?? 'a skill'} is forgotten` : t.unmade === 2 ? 'items slip out of reach' : 'the name begins to fade';
    this.pushLog(`${t.def.short} is unmade: ${lost}.`, 'lilac');
    this.emit({ kind: 'dissolve', target: t, element: 'umbral' });
  }

  submit(action: Action): boolean {
    if (!this.awaiting || !this.active || this.runner) return false;
    const actor = this.active;
    // A word the Censor has cut out of the menus cannot be chosen, by a hand or by Auto.
    const word = action.kind === 'skill' ? 'skill' : action.kind === 'item' ? 'item' : action.kind === 'team' ? 'together' : action.kind === 'name' ? 'name' : action.kind === 'lantern' ? 'lantern' : action.kind === 'defend' ? 'defend' : '';
    if (word && this.erased.has(word)) return false;
    if (action.kind === 'skill' && !this.canUseSkill(actor, action.skill)) return false;
    if (action.kind === 'item' && !this.canUseItems(actor)) return false;
    if (action.kind === 'item') {
      const stack = this.items.find((s) => s.item.id === action.item.id);
      if (!stack || stack.count <= 0) return false;
    }
    if (action.kind === 'team' && !this.canTeam(actor, action.partner, action.goal)) return false;
    if (action.kind === 'name' && !this.namesToSay().includes(action.id)) return false;
    if (action.kind === 'name' && !action.target && !this.canBurn(action.id)) return false;
    if (action.kind === 'lantern') {
      if (action.op === 'up' && (this.flame >= 3 || this.oil <= 0)) return false;
      if (action.op === 'down' && this.flame <= 0) return false;
      if (action.op === 'feed') {
        const stack = this.items.find((st) => st.item.id === 'oil');
        if (!stack || stack.count <= 0 || this.oil >= 100) return false;
        stack.count -= 1;
        this.itemsUsed += 1;
      }
    }
    if (action.kind === 'team') {
      actor.mp -= GOAL_COST[action.goal];
      action.partner.mp -= GOAL_COST[action.goal];
      // The partner spends their next turn on it.
      action.partner.charge -= 100;
    }
    this.awaiting = false;

    if (action.kind === 'skill') {
      actor.mp -= action.skill.cost;
      if (LANTERN_SKILLS[action.skill.id]) {
        lightBy(-LANTERN_SKILLS[action.skill.id]);
        this.pushLog('The Lantern dims a little for it.', 'dust');
      }
    }
    if (action.kind === 'item') {
      const stack = this.items.find((s) => s.item.id === action.item.id)!;
      stack.count -= 1;
      this.itemsUsed += 1;
    }
    this.perform(actor, action);
    return true;
  }

  // ---------------------------------------------------------------- choreography

  private perform(actor: Unit, action: Action): void {
    const r0 = new Runner();
    const isFoe = actor.side === 'foes';
    const windup = isFoe ? 0.2 : 0.24;
    const apply = 0.62;
    // A foe coming at the party shows it first: it holds the wind-up, and in the last moment before the
    // blow lands a guard turns it aside. Everything after the first beat waits on the tell.
    const harms = isFoe && (action.kind === 'attack' || (action.kind === 'skill' && action.skill.kind !== 'buff' && action.skill.kind !== 'status' && action.targets.some((u) => u.side === 'party')));
    const lead = harms ? 0.6 : 0;
    const r = { at: (time: number, fn: () => void) => r0.at(time > 0 ? time + lead : 0, fn) };
    this.parryGood = false;
    this.parryTried = false;
    this.tell = null;
    if (harms) {
      const impact = (action.kind === 'attack' ? apply * 0.62 : apply) + lead;
      this.tell = { unit: actor, open: impact - 0.34, close: impact + 0.04 };
      r0.at(impact - 0.34, () => this.emit({ kind: 'tell', unit: actor }));
    }

    if (action.kind === 'attack') {
      r.at(0, () => {
        actor.pose = 'windup';
        this.pushLog(`${actor.def.short} strikes.`);
      });
      r.at(windup, () => {
        actor.pose = 'strike';
        this.emit({ kind: 'cast', unit: actor, element: 'none', target: action.target, swing: true });
      });
      // A weapon can give a plain attack an element: a wick-steel blade cuts with light.
      const strike = actor.traits?.strike ? { ...E_STRIKE, element: actor.traits.strike } : E_STRIKE;
      r.at(apply * 0.62, () => this.landDamage(actor, [action.target], strike));
      r.at(0.8, () => {
        // (A foe felled by the answer to its own blow stays down.)
        if (actor.hp > 0) actor.pose = 'idle';
      });
    } else if (action.kind === 'skill' && actor.def.id === 'ilm' && actor.side === 'party' && action.skill.kind !== 'phys') {
      // Ilm reads every spell out of the book: it leaves his hands, opens, and the pages turn to the one
      // the spell is on; then he puts a hand out (both, for the great ones) and it goes.
      const skill = action.skill;
      r.at(0, () => {
        actor.pose = 'cast';
        this.pushLog(`${actor.def.short} opens the book: ${skill.name}.`, 'gold');
        this.emit({ kind: 'book', unit: actor, element: skill.element, spell: skill.id, target: action.targets[0] });
      });
      r.at(ILM_BOOK, () => this.emit({ kind: 'cast', unit: actor, element: skill.element, spell: skill.id, fx: skill.fx, target: action.targets[0] }));
      r.at(ILM_BOOK + apply - 0.1, () => this.landSkill(actor, skill, action.targets));
      r.at(ILM_BOOK + 1.2, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'skill') {
      const skill = action.skill;
      r.at(0, () => {
        actor.pose = skill.kind === 'phys' ? 'windup' : 'cast';
        this.pushLog(`${actor.def.short}: ${skill.name}.`, 'gold');
        this.emit({ kind: 'cast', unit: actor, element: skill.element, spell: skill.id, fx: skill.fx, target: action.targets[0], lead });
      });
      r.at(0.28, () => {
        if (skill.kind === 'phys') actor.pose = 'strike';
      });
      r.at(apply, () => this.landSkill(actor, skill, action.targets));
      r.at(1.05, () => {
        if (actor.hp > 0) actor.pose = 'idle';
      });
    } else if (action.kind === 'item') {
      r.at(0, () => {
        actor.pose = 'cast';
        this.pushLog(`${actor.def.short} uses ${action.item.name}.`, 'gold');
      });
      r.at(0.35, () => this.landItem(action.item, action.targets));
      r.at(0.7, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'defend') {
      r.at(0, () => {
        actor.guard = true;
        actor.pose = 'guard';
        const beforeMp = actor.mp;
        actor.mp = Math.min(actor.def.stats.mp, actor.mp + 8);
        const gained = actor.mp - beforeMp;
        this.pushLog(`${actor.def.short} guards. ${gained > 0 ? `+${gained} MP.` : 'MP full.'}`, 'dust');
        this.emit({ kind: 'buff', unit: actor, element: 'radiant' });
      });
      r.at(0.6, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'flee') {
      r.at(0, () => {
        this.pushLog('There is nowhere to run that the Choir is not.', 'lilac');
      });
      r.at(0.9, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'telegraph') {
      r.at(0, () => {
        actor.pose = 'cast';
        actor.charging = true;
        this.emit({ kind: 'telegraph', unit: actor, element: 'umbral' });
        this.pushLog('The Choir draws breath.', 'lilac');
      });
      r.at(1.1, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'echoCall') {
      r.at(0, () => {
        actor.pose = 'cast';
        this.pushLog('Vespera calls, and the Court answers.', 'lilac');
        this.emit({ kind: 'cast', unit: actor, element: 'umbral' });
      });
      r.at(0.6, () => this.spawnEchoes(actor));
      r.at(1.1, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'shed') {
      r.at(0, () => {
        actor.pose = 'cast';
        this.pushLog(`${actor.def.short} unmakes the silence.`, 'lilac');
        removeStatus(actor, 'silence');
        this.emit({ kind: 'dissolve', unit: actor, element: 'umbral' });
      });
      r.at(0.9, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'name') {
      const nm = NAMES[action.id]?.name ?? action.id;
      r.at(0, () => {
        actor.pose = 'cast';
        this.pushLog(action.target ? `${actor.def.short}: "${nm}."` : `${actor.def.short} holds ${nm} up to the lantern.`, 'gold');
        this.emit({ kind: 'cast', unit: actor, element: 'radiant', target: action.target ?? undefined, name: action.target ? action.id : undefined });
      });
      r.at(0.7, () => this.landName(actor, action.id, action.target));
      r.at(1.2, () => {
        actor.pose = 'idle';
      });
    } else if (action.kind === 'team') {
      const p = action.partner;
      const a = actor.def.id as HeroKey;
      const b = p.def.id as HeroKey;
      r.at(0, () => {
        actor.pose = action.goal === 'break' ? 'windup' : 'cast';
        p.pose = action.goal === 'break' ? 'windup' : 'cast';
        this.pushLog(`${actor.def.short} and ${p.def.short}: ${pairName(a, b)}. ${GOAL_LABEL[action.goal]}.`, 'gold');
        this.emit({ kind: 'together', unit: actor, target: p, spell: `${pairName(a, b)} · ${GOAL_LABEL[action.goal]}` });
        this.emit({ kind: 'cast', unit: actor, element: GIFT[a].element, target: action.target ?? undefined });
        this.emit({ kind: 'cast', unit: p, element: GIFT[b].element, target: action.target ?? undefined });
      });
      r.at(0.4, () => {
        if (action.goal === 'break') {
          actor.pose = 'strike';
          p.pose = 'strike';
        }
      });
      r.at(0.8, () => {
        this.together = true;
        try {
          this.landTeam(actor, p, action.goal, action.target);
        } finally {
          this.together = false;
        }
      });
      r.at(1.35, () => {
        actor.pose = 'idle';
        p.pose = p.hp > 0 ? 'idle' : 'fallen';
      });
    } else if (action.kind === 'lantern') {
      r.at(0, () => {
        actor.pose = 'cast';
        this.landLantern(actor, action.op);
      });
      r.at(0.6, () => {
        actor.pose = 'idle';
      });
    }

    r0.onDone = () => {
      this.runner = null;
      this.tell = null;
      this.parryGood = false;
      this.endTurn(actor);
    };
    this.runner = r0;
  }

  // ---------------------------------------------------------------- names, together, the lantern

  private landName(actor: Unit, id: string, target: Unit | null): void {
    const nm = NAMES[id]?.name ?? id;
    if (!target) {
      // Burned: held up to the flame. It burns hotter for it, and something comes to see what is burning.
      this.burned.add(id);
      actor.kindled = 3;
      this.pushLog(`The name burns in the lantern. ${actor.def.short} is kindled, and the light reaches further.`, 'gold');
      this.emit({ kind: 'buff', target: actor, element: 'radiant' });
      this.drawEcho();
      return;
    }
    if (target.hp <= 0) return;
    const boss = BOSSES[target.def.id];
    if (boss?.named && boss.named(this.api, target, id, actor)) return;
    if (target.def.id === 'vespera1' || target.def.id === 'vespera2') {
      this.pushLog('She has no use for names. Not yet.', 'lilac');
      this.emit({ kind: 'resist', target, why: 'name', by: actor, name: id });
      return;
    }
    if (target.isEcho) {
      this.pushLog(`The echo was wearing ${nm}'s voice. It gives it back, and goes.`, 'gold');
      this.release(target);
      return;
    }
    if (target.nameId === id && target.hp > target.def.stats.hp * (isTraced(id) ? 0.65 : 0.4) && !target.isEcho) {
      // Too soon to go, but the name still lands: it stops, struck by its own name, and almost remembers.
      target.charge -= 100;
      this.pushLog(`${nm}. It stops as if struck, almost remembering. Weaker, it could be given the name for good.`, 'gold');
      this.sure = true;
      this.damage(actor, target, target.def.stats.hp * 0.22, 'radiant', false);
      this.sure = false;
      return;
    }
    if (target.nameId === id) {
      this.give(id);
      this.pushLog(`${nm} hears their own name, and remembers. They put down what they were and walk out of the light.`, 'gold');
      this.release(target);
      return;
    }
    if (target.knew === id) {
      const own = target.nameId ? NAMES[target.nameId].name : '';
      if (target.nameId) {
        learn(target.nameId);
        this.give(target.nameId);
      }
      this.pushLog(own ? `${target.def.short} stops. It knew ${nm}. Its own name comes back to it, ${own}, and it goes.` : `${target.def.short} stops. It knew ${nm}, and it goes.`, 'gold');
      this.release(target);
      return;
    }
    this.pushLog(`${target.def.short} does not know that name.`, 'dust');
    this.emit({ kind: 'resist', target, why: 'name', by: actor, name: id });
  }

  private landTeam(a: Unit, b: Unit, goal: Goal, target: Unit | null): void {
    for (const u of this.party) {
      const g = u as Unit & { grafted?: number };
      if (g.grafted) {
        g.grafted = 0;
        this.pushLog(`Together they pull ${u.def.short} free of the graft.`, 'gold');
      }
    }
    const ga = GIFT[a.def.id as HeroKey];
    const gb = GIFT[b.def.id as HeroKey];
    const gifts = new Set([ga.gift, gb.gift]);
    const party = this.living('party');
    const foes = this.living('foes');
    const sa = a.def.stats;
    const sb = b.def.stats;
    if (goal === 'break') {
      const els = [ga.element, gb.element].filter((e) => e !== 'none');
      const spread = gifts.has('fire') || gifts.has('word');
      const list = spread ? foes : target && target.hp > 0 ? [target] : foes.slice(0, 1);
      let dealt = 0;
      for (const t of list) {
        const standing = t.hp > 0;
        const el: Element = els.length ? els.reduce((best, e) => ((t.def.affinities[e] ?? 1) > (t.def.affinities[best] ?? 1) ? e : best)) : 'none';
        const base = Math.max(4, (sa.atk + sb.atk) * 1.3 + (sa.mag + sb.mag) * 1.1 - t.def.stats.def) + 20;
        const before = t.hp;
        if (standing) this.emit({ kind: 'impact', target: t, element: el });
        this.sure = gifts.has('light');
        this.damage(a, t, base * (spread ? 0.65 : 1), el, el === 'none');
        this.sure = false;
        dealt += before - t.hp;
        if (gifts.has('guard') && t.hp > 0) {
          t.charge -= 60;
          this.pushLog(`${t.def.short} is staggered back.`, 'dust');
        }
        if (gifts.has('light')) this.tryRead(t, true);
      }
      if (gifts.has('mend') && dealt > 0) {
        const share = Math.max(1, Math.round((dealt * 0.4) / Math.max(1, party.length)));
        for (const u of party) this.heal(a, u, share - a.def.stats.mag / 3);
      }
      return;
    }
    if (goal === 'shield') {
      for (const u of party) {
        addStatus(u, 'ward', 3);
        if (gifts.has('mend')) addStatus(u, 'regen', 2);
        if (gifts.has('fire')) u.thorns = 3;
        if (gifts.has('word')) removeStatus(u, 'silence');
        this.emit({ kind: 'buff', target: u, element: 'radiant' });
      }
      if (gifts.has('guard')) {
        const front = ga.gift === 'guard' ? a : b;
        front.taunt = 3;
        this.pushLog(`${front.def.short} stands in front of everyone.`, 'gold');
      }
      if (gifts.has('light') && this.oil > 0) this.flame = Math.min(3, this.flame + 1);
      this.pushLog('The party is warded.', 'sage');
      return;
    }
    if (goal === 'mend') {
      const power = ((sa.mag + sb.mag) / 2 + 30) * (gifts.has('mend') ? 1.5 : 1);
      for (const u of party) {
        this.heal(a, u, power - a.def.stats.mag / 3);
        if (gifts.has('mend')) addStatus(u, 'regen', 2);
        if (gifts.has('light') && u.unmade > 0) u.unmade -= 1;
        if (gifts.has('fire')) u.statuses = u.statuses.filter((st) => st.kind !== 'burn' && st.kind !== 'slow');
        if (gifts.has('guard')) addStatus(u, 'ward', 2);
        if (gifts.has('word')) u.mp = Math.min(u.def.stats.mp, u.mp + 10);
      }
      return;
    }
    if (goal === 'unravel') {
      for (const f of foes) {
        this.emit({ kind: 'impact', target: f, element: ga.element !== 'none' ? ga.element : gb.element });
        addStatus(f, 'slow', 2);
        if (gifts.has('fire')) addStatus(f, 'burn', 3);
        if (gifts.has('word') && this.hush(f) === 'takes') addStatus(f, 'silence', 2);
        if (gifts.has('light')) f.statuses = f.statuses.filter((st) => st.kind !== 'haste' && st.kind !== 'ward');
        if (gifts.has('guard')) f.charge -= 50;
        this.emit({ kind: 'buff', target: f, element: 'umbral' });
      }
      if (gifts.has('mend')) for (const u of party) addStatus(u, 'regen', 2);
      this.pushLog('The foes come apart at the edges, and slow.', 'lilac');
      return;
    }
    // Light.
    this.oil = Math.min(100, this.oil + (gifts.has('light') ? 70 : 35));
    this.flame = Math.min(3, Math.max(1, this.flame + 1));
    this.revealed = 2;
    if (gifts.has('guard')) this.steady = true;
    this.pushLog('The lantern flares. The whole field is in the light.', 'gold');
    this.emit({ kind: 'buff', target: a, element: 'radiant' });
    if (gifts.has('mend')) for (const u of party) this.heal(a, u, 20 - a.def.stats.mag / 3);
    if (gifts.has('fire')) {
      for (const f of foes) if (DARK_BORN.has(f.def.id)) this.damage(a, f, f.def.stats.hp * 0.12, 'radiant', false);
    }
    for (const f of this.living('foes')) this.tryRead(f, gifts.has('word'));
  }

  private landLantern(actor: Unit, op: 'up' | 'down' | 'feed'): void {
    if (op === 'up') {
      this.flame = Math.min(3, this.flame + 1);
      this.pushLog(`${actor.def.short} turns the lantern up. It reaches further, and burns faster.`, 'gold');
    } else if (op === 'down') {
      this.flame = Math.max(0, this.flame - 1);
      this.pushLog(this.flame === 0 ? `${actor.def.short} shutters the lantern.` : `${actor.def.short} turns the lantern down. It will last longer.`, 'dust');
    } else {
      this.oil = Math.min(100, this.oil + 40);
      if (this.flame === 0) this.flame = 1;
      this.pushLog(`${actor.def.short} feeds the lantern.`, 'gold');
    }
    this.emit({ kind: 'buff', target: actor, element: 'radiant' });
    // The lantern is Sera's: she does it without stopping.
    if (actor.def.id === 'sera') actor.charge += 60;
    for (const f of this.living('foes')) this.tryRead(f);
  }

  private landSkill(actor: Unit, skill: Skill, targets: Unit[]): void {
    if (skill.id.startsWith('boss_') && skill.id.split('_')[1] !== 'none') {
      const special = skill.id.split('_')[1];
      if (skill.kind !== 'buff') this.landSkill(actor, { ...skill, id: 'boss_none' }, targets);
      if (!this.felled(actor, special, targets)) this.bossSpecial(actor, special, targets);
      return;
    }
    if (skill.id.startsWith('kin_') && skill.id.split('_')[1] !== 'none') {
      // The numbers first, then what the creature's move does beyond them.
      const plain = { ...skill, id: 'kin_none' };
      this.landSkill(actor, plain, targets);
      if (!this.felled(actor, skill.id.split('_')[1], targets)) this.kinSpecial(actor, skill, targets);
      return;
    }
    if (skill.kind === 'phys' || skill.kind === 'mag') {
      for (const t of targets) {
        if (t.hp > 0) this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
      }
      this.landDamage(actor, targets, skill);
      if (skill.id === 'gutter') for (const t of targets) this.unmake(t);
      if (skill.status && actor.hp > 0) {
        for (const t of targets) {
          if (t.hp <= 0) continue;
          addStatus(t, skill.status, skill.turns ?? 2);
          this.emit({ kind: 'buff', target: t, element: skill.element });
        }
      }
      return;
    }
    if (skill.kind === 'heal') {
      for (const t of targets) {
        if (t.hp <= 0 && skill.id !== 'lastRite') continue;
        // Its look lands on whoever it is for, as a blow's would.
        this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
        if (skill.id === 'lastRite') {
          // The one fire that is asked for: it burns nothing, and what it touches is kept.
          const back = t.unmade > 0;
          t.unmade = 0;
          if (t.hp <= 0) {
            t.hp = Math.round(t.def.stats.hp * 0.5);
            t.pose = 'idle';
            this.emit({ kind: 'heal', target: t, amount: t.hp });
            this.emit({ kind: 'stands', unit: t });
            this.pushLog(`${t.def.short} asked, and the fire keeps the name. ${t.def.short} stands.`, 'gold');
          } else {
            this.heal(actor, t, skill.power);
            this.pushLog(back ? `${t.def.short} asked. What was unmade is given back.` : `${t.def.short} asked, and is kept.`, 'gold');
          }
          continue;
        }
        this.heal(actor, t, skill.power);
        if (skill.id === 'ringName') t.taunt = (skill.turns ?? 2) + 1;
        if (skill.status) {
          addStatus(t, skill.status, skill.turns ?? 3);
          this.emit({ kind: 'buff', target: t, element: skill.element });
        }
      }
      return;
    }
    if (skill.kind === 'buff') {
      for (const t of targets) if (t.hp > 0) this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
      if (skill.id === 'saltLine') {
        for (const t of targets) {
          if (t.hp <= 0) continue;
          t.statuses = t.statuses.filter((st) => st.kind !== 'burn' && st.kind !== 'slow' && st.kind !== 'silence');
          addStatus(t, 'ward', skill.turns ?? 2);
          const remembered = t.unmade > 0;
          t.unmade = Math.max(0, t.unmade - 1);
          this.emit({ kind: 'buff', target: t, element: 'radiant' });
          this.pushLog(remembered ? `${t.def.short} is salted, and remembers a little.` : `${t.def.short} is salted and warded.`, 'sage');
        }
        return;
      }
      for (const t of targets) {
        if (skill.status) addStatus(t, skill.status, skill.turns ?? 3);
        if (skill.id === 'vow') t.taunt = skill.turns ?? 3;
        this.emit({ kind: 'buff', target: t, element: skill.element });
      }
      // (Sleeping, or drawing breath, the First Name sets nothing on anyone: its own line has said what it does.)
      if (!skill.status) return;
      const word = skill.status === 'haste' ? 'quickens the field' : skill.status === 'regen' ? 'mends the field' : 'sets a ward';
      this.pushLog(`${actor.def.short} ${word}.`, 'gold');
      return;
    }
    if (skill.kind === 'status') {
      for (const t of targets) {
        this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
        const hush = skill.status === 'silence' ? this.hush(t) : 'takes';
        if (hush !== 'takes') {
          this.pushLog(hush === 'never' ? `${t.def.short} is a mouth, not a speaker. Unaffected.` : `${t.def.short} speaks through it. The silence does not hold.`, 'dust');
          this.emit({ kind: 'resist', target: t });
          continue;
        }
        if (skill.status) addStatus(t, skill.status, skill.turns ?? 2);
        if (skill.status && t.traits?.immune?.includes(skill.status)) {
          // What they wear will not let it take hold (an oilskin, a veil, Ringers' Wax).
          this.pushLog(`${t.def.short} is untouched.`, 'dust');
          this.emit({ kind: 'resist', target: t });
          continue;
        }
        const word = skill.status === 'slow' ? 'slowed' : skill.status === 'burn' ? 'burning' : skill.status === 'silence' ? 'silenced' : skill.status ?? 'struck';
        this.pushLog(`${t.def.short} is ${word}.`, 'lilac');
        this.emit({ kind: 'buff', target: t, element: 'umbral' });
      }
      return;
    }
    if (skill.kind === 'special' && skill.id === 'errata') {
      for (const t of targets) {
        if (t.hp <= 0) continue;
        this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
        const struck = t.statuses.find((st) => st.kind === 'haste' || st.kind === 'ward' || st.kind === 'regen');
        if (struck) {
          t.statuses = t.statuses.filter((st) => st !== struck);
          this.pushLog(`${actor.def.short} strikes out ${t.def.short}'s ${struck.kind}.`, 'gold');
        } else {
          this.damage(actor, t, this.baseDamage(actor, t, { ...skill, kind: 'mag' }), 'none', false);
        }
      }
      return;
    }
    if (skill.kind === 'special') {
      for (const t of targets) {
        const ward = t.statuses.find((s) => s.kind === 'ward');
        const haste = t.statuses.find((s) => s.kind === 'haste');
        const strip = ward ?? haste;
        if (strip) {
          t.statuses = t.statuses.filter((s) => s !== strip);
          this.pushLog(`${t.def.short}'s ${strip.kind} is unmade.`, 'lilac');
          this.emit({ kind: 'dissolve', target: t, element: 'umbral' });
          continue;
        }
        this.damage(actor, t, Math.max(1, (actor.def.stats.mag * 2 - t.def.stats.res) * skill.power / 14), 'umbral', true);
        this.unmake(t);
      }
    }
  }

  /**
   * Whether the answer to its own blow has just felled whoever made this move: then what the move does beyond the blow
   * (a hand in the pack, a name taken) is not done. The roll a name would have been kept by is still made.
   */
  private felled(actor: Unit, special: string, targets: Unit[]): boolean {
    if (actor.hp > 0) return false;
    if (special === 'unmake' || special === 'forget') for (const t of targets) if (t.side === 'party' && t.hp > 0 && t.unmade < 3 && t.traits?.keep) this.rng();
    return true;
  }

  private landDamage(actor: Unit, targets: Unit[], skill: Skill): void {
    for (const t of targets) {
      if (t.hp <= 0) continue;
      this.damage(actor, t, this.baseDamage(actor, t, skill), skill.element, skill.kind === 'phys');
    }
  }

  private baseDamage(actor: Unit, target: Unit, skill: Skill): number {
    const a = actor.def.stats;
    const d = target.def.stats;
    if (skill.kind === 'phys') return Math.max(1, a.atk * 2 - d.def) + skill.power;
    return Math.max(1, ((a.mag * 2 - d.res) * skill.power) / 14);
  }

  private damage(actor: Unit, target: Unit, base: number, element: Element, physical: boolean): void {
    // The dark: a blow at something past the lantern's reach may find nothing there.
    if (actor.side === 'party' && target.side === 'foes' && !this.sure && !this.lit(target) && element !== 'radiant' && this.rng() < 0.35) {
      this.pushLog(`${actor.def.short} strikes at a shape in the dark, and finds nothing.`, 'dust');
      this.emit({ kind: 'resist', target, why: 'dark' });
      return;
    }
    const variance = 0.92 + this.rng() * 0.16;
    let amount = base * variance;
    const affinity = target.def.affinities[element] ?? 1;
    if (affinity < 0) {
      const heal = Math.max(1, Math.round(amount * 0.5));
      target.hp = Math.min(target.def.stats.hp, target.hp + heal);
      this.pushLog(`${target.def.short} absorbs ${heal}.`, 'lilac');
      this.emit({ kind: 'heal', target, amount: heal, element });
      return;
    }
    if (affinity === 0) {
      this.pushLog(`${target.def.short} is untouched.`, 'dust');
      this.emit({ kind: 'resist', target });
      return;
    }
    // A weapon's element on a plain blow carries only part of the element's full force.
    const blend = physical && actor.traits?.strike === element ? actor.traits.blend ?? 1 : 1;
    amount *= 1 + (affinity - 1) * blend;
    if (element !== 'none') amount *= 1 + (actor.traits?.power?.[element] ?? 0);
    // What lives in the dark is stronger there, and harder to hurt.
    if (actor.side === 'foes' && DARK_BORN.has(actor.def.id) && !this.lit(actor)) amount *= 1.25;
    if (target.side === 'foes' && DARK_BORN.has(target.def.id) && !this.lit(target)) amount *= 0.85;
    if (actor.kindled > 0) amount *= 1.4;
    amount *= this.groundMult(element, physical);
    const bossHit = BOSSES[target.def.id];
    if (bossHit?.struck) {
      amount = bossHit.struck(this.api, target, actor, amount, element);
      // Nothing of the blow is left (she stepped away, or will not be struck down).
      if (amount <= 0) {
        if (target.hp > 0) this.emit({ kind: 'resist', target });
        return;
      }
    }
    // A guard at the right moment: a blow turned aside entirely (and answered), a spell mostly.
    if (target.side === 'party' && actor.side === 'foes' && this.parryGood) {
      this.parries += 1;
      this.emit({ kind: 'parry', target, unit: actor });
      if (physical) {
        // One blow over all of them, and the first answer felled it: there is nothing left to answer.
        if (actor.hp <= 0) return;
        this.pushLog(`${target.def.short} turns the blow aside, and answers it.`, 'gold');
        const back = Math.max(1, Math.round((target.def.stats.atk * 2 - actor.def.stats.def) * 0.5));
        actor.hp = Math.max(0, actor.hp - back);
        actor.hurt = 0.4;
        this.damageDealt += back;
        this.emit({ kind: 'hit', target: actor, element: 'none', amount: back });
        if (actor.hp <= 0) this.kill(actor);
        return;
      }
      amount *= 0.4;
      this.pushLog(`${target.def.short} braces in time.`, 'gold');
    }
    if (target.guard) amount *= 0.5;
    if (target === this.ward) amount *= ROW_WARD;
    if (hasStatus(target, 'ward')) amount *= 0.75;
    const crit = this.rng() < Math.min(0.35, 0.015 + actor.def.stats.lck / 400 + (actor.traits?.crit ?? 0));
    if (crit) amount *= 1.65;
    // It fell to the same blow, a moment ago (a shardling, when the Overgraft it grew on is felled beside it).
    if (target.hp <= 0) return;
    amount = Math.max(1, Math.round(amount));
    if (this.spared(target)) amount = Math.min(amount, target.hp - 1);
    // Words for blood: some of the blow is paid out of mana instead, while there is mana to pay it.
    let paid = 0;
    if (target.traits?.words && target.mp > 0) {
      paid = Math.min(target.mp, Math.round(amount * target.traits.words));
      target.mp -= paid;
      amount -= paid;
    }
    const before = target.hp;
    target.hp = Math.max(0, target.hp - amount);
    if (actor.side === 'party') this.damageDealt += before - target.hp;
    target.hurt = 0.5;
    target.flash = 0.08;
    this.emit({ kind: 'hit', target, element, amount, crit, by: actor });
    const tag = crit ? ' CRIT' : affinity > 1 ? ' weak' : affinity < 1 ? ' resist' : '';
    this.pushLog(paid ? `${target.def.short} takes ${amount}${tag}, and pays ${paid} MP in words.` : `${target.def.short} takes ${amount}${tag}.`, paid ? 'lilac' : affinity > 1 ? 'gold' : 'ink');
    if (target.hp > 0 && target.thorns > 0 && physical && actor.hp > 0 && actor.side !== target.side) {
      addStatus(actor, 'burn', 2);
      this.pushLog(`${actor.def.short} catches fire on the ward.`, 'ember');
    }
    if (target.side === 'foes' && target.hp > 0) this.tryRead(target);
    if (target.hp <= 0) this.kill(target);
    else if (actor.traits?.onHit && this.rng() < actor.traits.onHit.chance) {
      const o = actor.traits.onHit;
      const before = hasStatus(target, o.status);
      if (o.status !== 'silence' || this.hush(target) === 'takes') addStatus(target, o.status, o.turns);
      if (!before && hasStatus(target, o.status)) {
        this.pushLog(`${target.def.short} is ${o.status === 'slow' ? 'slowed' : o.status === 'burn' ? 'burning' : o.status === 'silence' ? 'silenced' : o.status}.`, 'lilac');
        this.emit({ kind: 'buff', target, element: o.status === 'burn' ? 'ember' : 'umbral' });
      }
    }
  }

  /** Whether this is Hesk with the brand down: only the name she asked for ends that. */
  private spared(u: Unit): boolean {
    return this.asking && u.def.id === 'hesk2';
  }

  private heal(actor: Unit, target: Unit, power: number): void {
    if (target.hp <= 0) return;
    const amount = Math.round((power + actor.def.stats.mag / 3) * (1 + (actor.traits?.heals ?? 0)));
    const before = target.hp;
    target.hp = Math.min(target.def.stats.hp, target.hp + amount);
    const gained = target.hp - before;
    if (gained <= 0) return;
    this.emit({ kind: 'heal', target, amount: gained });
    this.pushLog(`${target.def.short} regains ${gained}.`, 'sage');
  }

  private landItem(item: Item, targets: Unit[]): void {
    for (const t of targets) {
      this.emit({ kind: 'impact', target: t, element: 'none', fx: `item:${item.id}` });
      if (item.id === 'tonic') {
        if (t.hp <= 0) {
          // A fallen name relit from Sera's own light.
          lightBy(-6);
          t.hp = Math.round(t.def.stats.hp * 0.25);
          t.pose = 'idle';
          this.pushLog(`${t.def.short} is kindled back.`, 'gold');
          this.emit({ kind: 'heal', target: t, amount: t.hp });
          this.emit({ kind: 'stands', unit: t });
        } else {
          const before = t.hp;
          t.hp = Math.min(t.def.stats.hp, t.hp + 38);
          this.emit({ kind: 'heal', target: t, amount: t.hp - before });
          this.pushLog(`${t.def.short} regains ${t.hp - before}.`, 'sage');
        }
      } else if (item.id === 'draught') {
        if (t.hp <= 0) continue;
        const before = t.hp;
        t.hp = Math.min(t.def.stats.hp, t.hp + 90);
        this.emit({ kind: 'heal', target: t, amount: t.hp - before });
        this.pushLog(`${t.def.short} regains ${t.hp - before}.`, 'sage');
      } else if (item.id === 'oil') {
        const before = t.mp;
        t.mp = Math.min(t.def.stats.mp, t.mp + 28);
        this.emit({ kind: 'heal', target: t, amount: t.mp - before });
        this.pushLog(`${t.def.short} recovers ${t.mp - before} MP.`, 'frost');
      } else if (item.id === 'ether') {
        const before = t.mp;
        t.mp = Math.min(t.def.stats.mp, t.mp + 14);
        this.emit({ kind: 'heal', target: t, amount: t.mp - before });
        this.pushLog(`${t.def.short} recovers ${t.mp - before} MP.`, 'frost');
      } else {
        t.statuses = [];
        const remembered = t.unmade > 0;
        t.unmade = 0;
        this.emit({ kind: 'buff', target: t, element: 'radiant' });
        this.pushLog(remembered ? `${t.def.short} is salted clean, and remembers.` : `${t.def.short} is salted clean.`, 'sage');
      }
    }
  }

  private kill(u: Unit): void {
    u.hp = 0;
    u.pose = 'fallen';
    u.statuses = [];
    u.guard = false;
    u.taunt = 0;
    u.kindled = 0;
    u.thorns = 0;
    this.emit({ kind: 'death', unit: u });
    this.pushLog(`${u.def.short} falls.`, 'dust');
    BOSSES[u.def.id]?.felled?.(this.api, u);
  }

  // ---------------------------------------------------------------- AI

  private targetPartyByTaunt(): Unit[] {
    const living = this.living('party');
    const taunter = living.find((u) => u.taunt > 0 && u.hp > 0);
    if (taunter && this.rng() < 0.7) return [taunter];
    return living;
  }

  private pick(list: Unit[]): Unit {
    return list[Math.floor(this.rng() * list.length)] ?? list[0];
  }

  /** A round of reading on the Row: another house up out of the water, and more of them drawn to it. */
  private readHouse(): void {
    const w = this.ward!;
    const name = ROW_HOUSES_READ[this.houses % ROW_HOUSES_READ.length];
    this.houses += 1;
    w.pose = 'cast';
    this.emit({ kind: 'buff', target: w, element: 'radiant' });
    this.pushLog(`Ilm reads ${name}. The house rises out of the water. (${this.houses}/${ROW_HOUSES})`, 'gold');
    if (this.houses >= ROW_HOUSES) {
      this.pushLog('The Row stands while he reads it. What is left of them goes back into the dark.', 'gold');
      // Nobody said their names: they go, but they are not given back.
      for (const f of this.foes) if (f.hp > 0) this.release(f, undefined, false);
      return;
    }
    // A fresh one comes every other round; the street is never empty while he reads.
    if (this.round % 2 === 0) this.reinforce(2);
  }

  /** Bring the Smoothfaces on the Row back up to `n`, from the dark at the far end of the street. */
  private reinforce(n: number): void {
    const spots: Array<[number, number]> = [[8, 18], [32, 17], [56, 18]];
    let came = 0;
    for (const [x, y] of spots) {
      if (this.living('foes').length >= n) break;
      if (this.foes.some((f) => f.hp > 0 && Math.abs(f.x - x) < 10)) continue;
      const u = makeUnit(forStory(FOES.smoothface, 'row'), 'foes', `smooth${Math.floor(this.rng() * 99999)}`, x, y);
      this.foes.push(u);
      this.christen(u);
      this.emit({ kind: 'spawn', unit: u, element: 'umbral' });
      came += 1;
    }
    if (came) this.pushLog(came > 1 ? 'More of them come down the Row toward the reading.' : 'Another comes down the Row toward the reading.', 'lilac');
  }

  /** On the Row, foes are drawn to the reading: some blows meant for the party go for Ilm instead. */
  private towardWard(a: Action): Action {
    const w = this.ward;
    if (!w || w.hp <= 0) return a;
    if (a.kind === 'attack' && this.rng() < ROW_PULL) return { ...a, target: w };
    if (a.kind === 'skill' && a.targets.length && a.targets.every((u) => u.side === 'party')) {
      if (a.targets.length > 1) return { ...a, targets: [...a.targets, w] };
      if (this.rng() < ROW_PULL) return { ...a, targets: [w] };
    }
    return a;
  }

  private aiAction(actor: Unit): Action {
    const party = this.living('party');
    const allies = this.living('foes');
    const boss = BOSSES[actor.def.id];
    // A silenced boss has only its body for as long as the silence holds.
    if (boss && hasStatus(actor, 'silence')) {
      this.pushLog(`${actor.def.short} tries to speak, and nothing comes.`, 'dust');
      const target = this.pick(this.targetPartyByTaunt());
      // (Hesk, asking, has put the brand down: silenced or not, she does not lift a hand.)
      return this.spared(actor) ? { kind: 'defend' } : { kind: 'attack', target };
    }
    if (boss) return boss.act(this.api, actor);
    const kin = KIN[actor.def.id];
    if (kin) return this.kinAction(actor, kin, party, allies);

    if (hasStatus(actor, 'silence')) {
      if (actor.def.id === 'vespera1') return { kind: 'shed' };
      return { kind: 'attack', target: this.pick(party) };
    }

    if (actor.def.id === 'sentry') {
      if (actor.tollCd <= 0 && this.rng() < 0.45) {
        actor.tollCd = 3;
        return { kind: 'skill', skill: E_TOLL, targets: party };
      }
      return { kind: 'attack', target: this.pick(this.targetPartyByTaunt()) };
    }

    if (actor.def.id === 'wickman') {
      if (actor.mp >= E_GUTTER.cost && this.rng() < 0.4) {
        actor.mp -= E_GUTTER.cost;
        return { kind: 'skill', skill: E_GUTTER, targets: [this.pick(this.targetPartyByTaunt())] };
      }
      return { kind: 'attack', target: this.pick(this.targetPartyByTaunt()) };
    }

    if (actor.def.id === 'pruner') {
      // It cuts back whatever has been grown on the company: the warded or hastened first, then whoever is nearest.
      const casters = party.filter((u) => u.mp >= 8);
      if (!actor.usedHush && casters.length) {
        actor.usedHush = true;
        return { kind: 'skill', skill: E_HUSH, targets: [this.pick(casters)] };
      }
      const grown = party.filter((u) => hasStatus(u, 'ward') || hasStatus(u, 'haste') || hasStatus(u, 'regen'));
      if (grown.length && this.rng() < 0.7) return { kind: 'skill', skill: E_PRUNE, targets: [this.pick(grown)] };
      if (this.rng() < 0.45) return { kind: 'skill', skill: E_PRUNE, targets: [this.pick(this.targetPartyByTaunt())] };
      if (this.rng() < 0.5) return { kind: 'skill', skill: E_LAMENT, targets: [this.pick(this.targetPartyByTaunt())] };
      return { kind: 'attack', target: this.pick(this.targetPartyByTaunt()) };
    }

    if (actor.def.id === 'warden') {
      const casters = party.filter((u) => u.mp >= 8);
      if (!actor.usedHush && casters.length) {
        actor.usedHush = true;
        return { kind: 'skill', skill: E_HUSH, targets: [this.pick(casters)] };
      }
      if (!actor.usedKeen && !allies.some((u) => hasStatus(u, 'haste'))) {
        actor.usedKeen = true;
        return { kind: 'skill', skill: E_KEEN, targets: allies };
      }
      if (this.rng() < 0.5) return { kind: 'skill', skill: E_LAMENT, targets: [this.pick(this.targetPartyByTaunt())] };
      return { kind: 'attack', target: this.pick(this.targetPartyByTaunt()) };
    }

    if (actor.def.id === 'vespera1') {
      const buffed = party.filter((u) => hasStatus(u, 'ward') || hasStatus(u, 'haste'));
      if (buffed.length && this.rng() < 0.55) {
        return { kind: 'skill', skill: E_UNMAKE, targets: [buffed[0]] };
      }
      const roll = this.rng();
      if (roll < 0.4) return { kind: 'skill', skill: E_REFRAIN, targets: [this.pick(this.targetPartyByTaunt())] };
      if (roll < 0.7) return { kind: 'skill', skill: E_VEIL, targets: [this.pick(this.targetPartyByTaunt())] };
      return { kind: 'skill', skill: E_UNMAKE, targets: [this.pick(party)] };
    }

    if (actor.def.id === 'vespera2') {
      if (actor.charging) {
        actor.charging = false;
        actor.chorusCd = 3;
        return { kind: 'skill', skill: E_CHORUS, targets: party };
      }
      if (actor.chorusCd <= 0) return { kind: 'telegraph' };
      const echoes = allies.filter((u) => u.isEcho);
      if (echoes.length < 2 && this.rng() < 0.35) return { kind: 'echoCall' };
      return { kind: 'skill', skill: E_WORD, targets: [this.pick(this.targetPartyByTaunt())] };
    }

    return { kind: 'skill', skill: E_WORD, targets: [this.pick(this.targetPartyByTaunt())] };
  }

  /** What one of the bestiary does: a weighted choice of its own moves, sensibly. */
  private kinAction(actor: Unit, k: KinDef, party: Unit[], allies: Unit[]): Action {
    const usable = k.moves.filter((m) => {
      if (m.kind === 'heal') return actor.hp < actor.def.stats.hp * 0.6;
      // Each calls for help once, and what comes when called does not call again.
      if (m.special === 'call') return allies.length < 4 && !actor.called;
      if (m.special === 'snuff') return this.flame > 0;
      if (m.special === 'steal') return this.items.some((st) => st.count > 0);
      if (m.kind === 'status' && m.status && m.target !== 'self' && m.target !== 'allies') return party.some((u) => !hasStatus(u, m.status!));
      return true;
    });
    let pool = usable.length ? usable : k.moves.filter((m) => m.kind === 'phys');
    if (hasStatus(actor, 'silence')) {
      const phys = usable.filter((m) => m.kind === 'phys');
      if (!phys.length) return { kind: 'attack', target: this.pick(this.targetPartyByTaunt()) };
      pool = phys;
    }
    let roll = this.rng() * pool.reduce((a, m) => a + m.weight, 0);
    let move: Move = pool[0];
    for (const m of pool) {
      roll -= m.weight;
      if (roll <= 0) {
        move = m;
        break;
      }
    }
    const skill: Skill = {
      id: `kin_${move.special ?? 'none'}_${k.id}`,
      name: move.name,
      cost: 0,
      element: move.element,
      target: move.target === 'all' ? 'foes' : move.target === 'self' ? 'self' : move.target === 'allies' ? 'allies' : 'foe',
      power: move.power,
      kind: move.kind,
      status: move.status,
      turns: move.turns,
      desc: '',
      // Its own look (looks.ts), or the plain one of its element.
      fx: lookOf(`k:${move.name}`) ? `k:${move.name}` : move.element === 'ember' ? 'cinderLance' : move.element === 'frost' ? 'frostbite' : move.element === 'storm' ? 'squall' : move.element === 'radiant' ? 'lumen' : move.kind === 'phys' ? 'strike' : 'lament',
    };
    const targets = move.target === 'all' ? party : move.target === 'self' ? [actor] : move.target === 'allies' ? allies : [this.pick(this.targetPartyByTaunt())];
    return { kind: 'skill', skill, targets };
  }

  /** What a boss's move does beyond the numbers. */
  private bossSpecial(actor: Unit, special: string, targets: Unit[]): void {
    const t = targets[0];
    if (special === 'unmake') {
      for (const u of targets) if (u.side === 'party' && u.hp > 0) this.unmake(u);
    } else if (special === 'relight') {
      // The Wick-mother lights her wick-men: the hurt healed, one fallen lit again.
      for (const w of this.foes) {
        if (w.def.id !== 'wickman') continue;
        if (w.hp > 0) {
          w.hp = Math.min(w.def.stats.hp, w.hp + Math.round(w.def.stats.hp * 0.4));
          this.emit({ kind: 'heal', target: w, amount: Math.round(w.def.stats.hp * 0.4) });
        }
      }
      const down = this.foes.find((w) => w.def.id === 'wickman' && w.hp <= 0 && !w.gone);
      if (down) {
        down.hp = Math.round(down.def.stats.hp * 0.5);
        down.pose = 'idle';
        this.emit({ kind: 'spawn', unit: down, element: 'ember' });
        this.pushLog('She lights a fallen wick-man again. It stands.', 'ember');
      } else this.pushLog('She lights her wick-men. The wax closes over their hurts.', 'ember');
    } else if (special === 'kiln') {
      this.oil = Math.max(0, this.oil - 20);
      this.flame = Math.max(0, this.flame - 1);
      this.pushLog('She feeds the lantern to the Kiln. The flame drops.', 'ember');
    } else if (special === 'erase') {
      const words = ['skill', 'item', 'together', 'name', 'lantern', 'defend'].filter((w) => !this.erased.has(w));
      if (words.length) {
        const w = words[Math.floor(this.rng() * words.length)];
        this.erased.add(w);
        this.pushLog(`The shears close. ${w.toUpperCase()} is cut out of every menu.`, 'lilac');
      }
    } else if (special === 'swallow' && t && t.hp > 0) {
      this.unmake(t);
      const heal = Math.round(actor.def.stats.hp * 0.06);
      actor.hp = Math.min(actor.def.stats.hp, actor.hp + heal);
      this.emit({ kind: 'heal', target: actor, amount: heal });
      this.pushLog(`It swallows a piece of ${t.def.short}'s name, and burns brighter.`, 'ember');
    } else if (special === 'graft' && t && t.hp > 0) {
      (t as Unit & { grafted?: number }).grafted = 1;
      addStatus(t, 'slow', 3);
      this.pushLog(`${t.def.short} is grafted in. Storm, or two of you together, can break it.`, 'lilac');
    } else if (special === 'seed') {
      const x = 30 + Math.floor(this.rng() * 30);
      const grown = this.api.spawn('shardling', x, 37 - kinSize(KIN.shardling).h);
      // The Overgraft keeps its shardlings as many as the company, never more: against one or two, what it grows
      // cannot call the grove for another.
      if (grown && this.living('party').length <= 2) grown.called = true;
      this.pushLog('A shardling grows off it and walks.', 'lilac');
    }
  }

  /** What a creature's move does beyond the numbers. */
  private kinSpecial(actor: Unit, skill: Skill, targets: Unit[]): void {
    const special = skill.id.split('_')[1];
    const t = targets[0];
    if (special === 'forget' || special === 'unmake') {
      for (const u of targets) if (u.side === 'party' && u.hp > 0) this.unmake(u);
    } else if (special === 'snuff') {
      this.oil = Math.max(0, this.oil - 15);
      this.pushLog('The lantern dims.', 'dust');
      if (this.oil <= 0) this.flame = 0;
    } else if (special === 'steal') {
      const stack = this.items.find((st) => st.count > 0);
      if (stack) {
        stack.count -= 1;
        this.pushLog(`${actor.def.short} takes one ${stack.item.name} from the pack.`, 'dust');
      }
    } else if (special === 'pull' && t && t.hp > 0) {
      addStatus(t, 'slow', 2);
      this.pushLog(`${t.def.short} is dragged down.`, 'frost');
    } else if (special === 'call') {
      const k = KIN[actor.def.id];
      if (!k || this.living('foes').length >= 4) return;
      const spots: Array<[number, number]> = [[4, 37 - kinSize(k).h], [30, 37 - kinSize(k).h], [56, 37 - kinSize(k).h]];
      const alive = this.foes.filter((u) => u.hp > 0);
      const spot = spots.find(([x]) => !alive.some((u) => Math.abs(u.x - x) < 12));
      if (!spot) return;
      const u = makeUnit(this.encounter === 'boss' ? bossAt(k.id, bossSetup.id) : this.sizeToBoat(foeAt(k.id, this.foeLevel)), 'foes', `${k.id}${Math.floor(this.rng() * 9999)}`, spot[0], spot[1] - (k.hover ? 6 : 0));
      actor.called = true;
      u.called = true;
      this.foes.push(u);
      this.christen(u);
      this.emit({ kind: 'spawn', unit: u, element: 'umbral' });
      this.pushLog(`Another ${k.name.toLowerCase().replace(/^the /, '')} comes.`, 'lilac');
    }
  }

  private spawnEchoes(actor: Unit): void {
    const echoes = this.foes.filter((u) => u.isEcho && u.hp > 0);
    if (echoes.length >= 2) return;
    const spots: Array<[number, number]> = [
      [17, 23],
      [70, 23],
    ];
    const used = new Set(this.foes.filter((u) => u.hp > 0).map((u) => `${u.x},${u.y}`));
    let made = 0;
    for (const [x, y] of spots) {
      if (made >= 2 - echoes.length) break;
      if (used.has(`${x},${y}`)) continue;
      const e = makeUnit(FOES.echo, 'foes', `echo${Math.floor(this.rng() * 9999)}`, x, y);
      e.isEcho = true;
      e.drawn = true;
      this.foes.push(e);
      this.emit({ kind: 'spawn', unit: e, element: 'umbral' });
      used.add(`${x},${y}`);
      made += 1;
    }
    if (made > 0) this.pushLog(made === 1 ? 'An echo takes its place in the fan.' : 'Two echoes take their places in the fan.', 'lilac');
    void actor;
  }

  // ---------------------------------------------------------------- turn end

  private endTurn(actor: Unit): void {
    actor.kindled = Math.max(0, actor.kindled - 1);
    actor.thorns = Math.max(0, actor.thorns - 1);
    actor.taunt = Math.max(0, actor.taunt - 1);
    for (const s of actor.statuses) s.turns -= 1;
    actor.statuses = actor.statuses.filter((s) => s.turns > 0);
    this.afterAction();
  }

  private afterAction(): void {
    if (this.outcome) return;

    let partyAlive = this.living('party');
    if (!partyAlive.length && this.waiting().length) {
      // Everyone in the light has fallen: whoever is waiting steps into it.
      this.party.forEach((u, slot) => {
        const r = this.reserve.findIndex((w) => w.hp > 0);
        if (u.hp <= 0 && r >= 0) {
          this.swap(slot, r);
          this.pushLog(`${this.party[slot].def.short} steps into the light.`, 'gold');
        }
      });
      partyAlive = this.living('party');
    }
    if (!partyAlive.length) {
      this.outcome = 'lose';
      this.pushLog('The lantern gutters. The page begins to close.', 'dust');
      return;
    }
    if (this.ward && this.ward.hp <= 0) {
      this.outcome = 'lose';
      this.pushLog('Ilm falls, and stops reading. The houses go back under the water, one after another.', 'dust');
      return;
    }
    if (this.ward && this.houses < ROW_HOUSES && !this.living('foes').length) this.reinforce(2);

    if (this.encounter !== 'court') {
      if (!this.living('foes').length) {
        this.outcome = 'win';
        this.pushLog(this.encounter === 'road' ? 'The road is quiet again.' : this.encounter === 'boss' ? 'It is over.' : 'It is quiet again. The light holds.', 'gold');
        return;
      }
      this.nextTurn();
      return;
    }

    if (this.phase === 1 && this.foes.find((u) => u.def.id === 'warden')!.hp <= 0) {
      this.transitionToVeil();
      return;
    }
    const veil = this.foes.find((u) => u.def.id === 'vespera1');
    if (this.phase === 2 && veil && veil.hp <= veil.def.stats.hp * 0.2) {
      this.transitionToGlimpse(veil);
      return;
    }
    if (this.phase === 3 && !this.living('foes').length) {
      this.outcome = 'win';
      this.pushLog('The Choir is quiet.', 'gold');
      return;
    }

    this.nextTurn();
  }

  private transitionToVeil(): void {
    this.awaiting = false;
    const r = new Runner();
    r.at(0, () => {
      this.pushLog('The bells fall silent, one at a time.', 'lilac');
      for (const f of this.foes) {
        if (f.def.id === 'sentry' && f.hp > 0) {
          f.hp = 0;
          f.pose = 'fallen';
          this.emit({ kind: 'dissolve', unit: f, element: 'umbral' });
        }
      }
    });
    r.at(1.1, () => {
      const v = makeUnit(FOES.vespera1, 'foes', 'vespera1', 38, 8);
      this.foes.push(v);
      this.phase = 2;
      this.pushLog('Vespera steps out of the veil behind them.', 'ember');
      this.emit({ kind: 'spawn', unit: v, element: 'umbral' });
      this.emit({ kind: 'telegraph', unit: v });
    });
    r.at(1.8, () => {
      this.active = null;
    });
    r.onDone = () => {
      this.runner = null;
      this.nextTurn();
    };
    this.runner = r;
  }

  /**
   * The Court's last beat: with the Veil almost down she stops singing, the veil parts for a breath on the
   * three masks beneath (her second form, fought in the Drowned Choir), and she walks out downriver.
   */
  private transitionToGlimpse(veil: Unit): void {
    this.awaiting = false;
    this.active = null;
    const r = new Runner();
    r.at(0, () => {
      veil.pose = 'idle';
      this.pushLog('Vespera stops singing.', 'lilac');
    });
    r.at(0.8, () => {
      this.glimpse = 2.4;
      this.pushLog('For a breath the veil parts: three masks on long throats, where her head should be.', 'lilac');
      this.emit({ kind: 'telegraph', unit: veil, element: 'umbral' });
    });
    r.at(3.4, () => {
      this.pushLog('"Not tonight."', 'ember');
    });
    r.at(4.2, () => {
      this.emit({ kind: 'dissolve', unit: veil, element: 'umbral' });
      this.foes = this.foes.filter((u) => u !== veil);
      this.pushLog('She walks out across the water, downriver, unhurried.', 'lilac');
    });
    r.at(5.0, () => {
      this.outcome = 'win';
      this.pushLog('The Court is quiet. The lantern is still lit.', 'gold');
    });
    r.onDone = () => {
      this.runner = null;
    };
    this.runner = r;
  }

  /** A rehearsal of the Veil from the codex: her alone in the Court, and the fight begun. */
  rehearseVeil(turn: boolean): void {
    this.stageVeil();
    if (turn) this.turnToChoir();
    else this.nextTurn();
  }

  /** The print room's stage: Vespera, the Veil, alone in the Court. */
  stageVeil(): void {
    this.foes = [makeUnit(FOES.vespera1, 'foes', 'vespera1', 38, 8)];
    this.phase = 2;
    this.runner = null;
    this.awaiting = false;
  }

  /**
   * The whole turn, Veil to Choir: the opening of her second fight, in the Drowned Choir. She stops
   * singing, the seams burn, the veil comes down, and three masks turn to look at the party.
   */
  turnToChoir(): void {
    const veil = this.foes.find((u) => u.def.id === 'vespera1');
    if (!veil) return;
    this.awaiting = false;
    this.active = null;
    const r = new Runner();
    r.at(0, () => {
      this.turning = TURN_TIME;
      veil.pose = 'idle';
      this.pushLog('Vespera stops singing. The seams of the veil begin to burn.', 'lilac');
    });
    r.at(TURN_TIME * 0.4, () => this.pushLog('The veil comes down.', 'lilac'));
    r.at(TURN_TIME * 0.75, () => this.pushLog('Three masks on long throats turn to look at you.', 'ember'));
    r.at(TURN_TIME, () => {
      const c = makeUnit(FOES.vespera2, 'foes', 'vespera2', veil.x - 4, veil.y);
      this.foes = this.foes.filter((u) => u !== veil);
      this.foes.push(c);
      this.phase = 3;
      this.pushLog('Vespera, the Choir.', 'ember');
    });
    r.onDone = () => {
      this.runner = null;
      this.nextTurn();
    };
    this.runner = r;
  }

  update(dt: number): void {
    if (this.runner) this.runner.update(dt);
    this.glimpse = Math.max(0, this.glimpse - dt);
    this.turning = Math.max(0, this.turning - dt);
    for (const u of [...this.party, ...this.foes, ...(this.ward ? [this.ward] : [])]) {
      u.hurt = Math.max(0, u.hurt - dt);
      u.flash = Math.max(0, u.flash - dt);
    }
  }

  queueNames(): Unit[] {
    return this.preview(6);
  }
}

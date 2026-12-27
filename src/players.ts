import type { Element, HeroKey, Skill } from './data';
import type { Action, Battle, Unit } from './game';
import { hasStatus, mulberry32 } from './game';
import { BOSSES } from './bosses';
import { GIFT, GOALS } from './tactics';

/**
 * The players of the balance bench. A fight is only well made if it tells them apart: someone who
 * presses Attack until it is over should lose it, and someone who reads the fight and uses what the
 * company has should win it. So the bench plays every fight as several people:
 *
 *   masher     Attack, on whatever is first, every turn.
 *   careless   Attacks and spells at random things; drinks a tonic only when someone is nearly gone.
 *   plain      Sensible and plain (heals at half, hardest blow at the right foe, says a name when the
 *              game spells it out). This is also what Auto battle plays.
 *   smart      Everything the company can do, used when it is worth it: the right three in the light,
 *              guards on the blows a boss announces, names said early, Together, the lantern, wards,
 *              silences. It comes in a few tempers; the bench reports the best of them for each fight.
 *   every      Any legal move at random, so that every move in the game is played hundreds of times
 *              in every fight. It is there to find crashes and dead moves, not to win.
 */

const STRIKE_POWER = 6;

export function estimate(actor: Unit, target: Unit, kind: 'phys' | 'mag', power: number, element: Element): number {
  const a = actor.def.stats;
  const d = target.def.stats;
  const base = kind === 'phys' ? Math.max(1, a.atk * 2 - d.def) + power : Math.max(1, ((a.mag * 2 - d.res) * power) / 14);
  const aff = target.def.affinities[element] ?? 1;
  return aff < 0 ? -base : base * aff;
}

/** What a boss cut out of the menus (the Censor): the word for each kind of action, as the menu has it. */
export function wordOf(a: Action): string {
  return a.kind === 'skill' ? 'skill' : a.kind === 'item' ? 'item' : a.kind === 'team' ? 'together' : a.kind === 'name' ? 'name' : a.kind === 'lantern' ? 'lantern' : a.kind === 'defend' ? 'defend' : '';
}

const can = (b: Battle, word: string): boolean => !b.erased.has(word);

const tried = new WeakMap<Battle, Set<string>>();

/** How the plain player plays: `names: false` is a player who has not yet learned that names end fights. */
export const simPlayer = { names: true };

/** A name worth saying now: one the game has told the player about, said once to each foe. */
function nameToSay(b: Battle, foes: Unit[]): Action | null {
  if (!simPlayer.names || !can(b, 'name')) return null;
  const held = new Set(b.namesToSay());
  // Hesk has asked one person for her name: whoever else has the turn waits for her.
  if (b.asking && held.has('hesk') && foes.length) {
    const asked = b.party.some((u) => u.def.id === 'odalys' && u.hp > 0);
    if (asked && b.active?.def.id !== 'odalys') return { kind: 'defend' };
    return { kind: 'name', id: 'hesk', target: foes.find((f) => f.def.id === 'hesk2') ?? foes[0] };
  }
  const said = tried.get(b) ?? new Set<string>();
  tried.set(b, said);
  for (const f of foes) {
    const boss = BOSSES[f.def.id];
    // A person under the creature, weak enough to go; or a boss's own name (the three voices).
    if (f.nameId && held.has(f.nameId) && (boss || f.hp <= f.def.stats.hp * 0.4) && !said.has(`${f.uid}:${f.nameId}`)) {
      said.add(`${f.uid}:${f.nameId}`);
      return { kind: 'name', id: f.nameId, target: f };
    }
    // A boss whose label is asking for a name: each one the fight has given for it, once. (Not every name in the
    // ledger, a turn apiece: someone who has found twenty would stand there reading them all to it first.)
    if (boss?.named && boss.meter && /SAY|ASKING|NAMES ON IT/.test(boss.meter(f))) {
      const id = [...held].find((n) => b.gives(n) && !said.has(`${f.uid}:${n}`));
      if (id) {
        said.add(`${f.uid}:${id}`);
        return { kind: 'name', id, target: f };
      }
    }
  }
  return null;
}

/** What a plain, sensible player does with this hero's turn: it takes the game's hints about names. Auto battle plays it too. */
export function plainTurn(b: Battle, actor: Unit): Action {
  // On the Row, Ilm reading in the middle of the street is someone to keep alive like the rest.
  const party = b.ward && b.ward.hp > 0 ? [...b.living('party'), b.ward] : b.living('party');
  const foes = b.living('foes');
  const named = nameToSay(b, foes);
  if (named) return named;
  // Someone close to falling: a tonic, if there is one.
  const low = party.filter((u) => u.hp < u.def.stats.hp * 0.3).sort((x, y) => x.hp / x.def.stats.hp - y.hp / y.def.stats.hp)[0];
  const tonic = b.items.find((st) => st.item.id === 'tonic' && st.count > 0);
  if (low && tonic && b.canUseItems(actor) && can(b, 'item')) return { kind: 'item', item: tonic.item, targets: [low] };
  const skills = can(b, 'skill') ? (actor.def.skills as Skill[]) : [];
  // A healing skill for anyone under half.
  const hurt = party.filter((u) => u.hp < u.def.stats.hp * 0.5).sort((x, y) => x.hp / x.def.stats.hp - y.hp / y.def.stats.hp)[0];
  const heal = skills.find((sk) => sk.kind === 'heal' && sk.id !== 'lastRite' && b.canUseSkill(actor, sk) && (sk.target !== 'self' || hurt === actor));
  if (hurt && heal) return { kind: 'skill', skill: heal, targets: heal.target === 'allies' ? b.living('party') : heal.target === 'self' ? [actor] : [hurt] };
  // Otherwise the hardest blow it has, at whatever it hurts most (finishing anything it can).
  let best: Action = { kind: 'attack', target: foes[0] };
  let bestScore = -Infinity;
  const consider = (score: number, act: Action): void => {
    if (score > bestScore) {
      bestScore = score;
      best = act;
    }
  };
  for (const f of foes) {
    const dmg = estimate(actor, f, 'phys', STRIKE_POWER, actor.traits?.strike ?? 'none');
    consider(dmg >= f.hp ? dmg * 1.5 : dmg, { kind: 'attack', target: f });
  }
  for (const sk of skills) {
    if ((sk.kind !== 'phys' && sk.kind !== 'mag') || !sk.power || !b.canUseSkill(actor, sk)) continue;
    const kind = sk.kind;
    if (sk.target === 'foes') {
      const total = foes.reduce((sum, f) => sum + Math.min(f.hp, estimate(actor, f, kind, sk.power, sk.element)), 0);
      consider(total * 0.95 - sk.cost * 0.4, { kind: 'skill', skill: sk, targets: foes });
    } else if (sk.target === 'foe') {
      for (const f of foes) {
        const dmg = estimate(actor, f, kind, sk.power, sk.element);
        consider((dmg >= f.hp ? dmg * 1.5 : dmg) - sk.cost * 0.4, { kind: 'skill', skill: sk, targets: [f] });
      }
    }
  }
  return best;
}

// ------------------------------------------------------------------ what was played

/** Every move made on the bench since it was last cleared, by name: proof that nothing in the menus goes unplayed. */
export const USES: Record<string, number> = {};

function used(key: string): void {
  USES[key] = (USES[key] ?? 0) + 1;
}

function tally(a: Action): void {
  if (a.kind === 'skill') used(`skill:${a.skill.id}`);
  else if (a.kind === 'item') used(`item:${a.item.id}`);
  else if (a.kind === 'team') used(`together:${a.goal}`);
  else if (a.kind === 'name') used(a.target ? 'name:said' : 'name:burned');
  else if (a.kind === 'lantern') used(`lantern:${a.op}`);
  else used(a.kind);
}

// ------------------------------------------------------------------ what a careful player learns

/**
 * What blows have really done in this fight, against what the numbers promised: a boss that takes a
 * third while it wears its names, a sister who will not guard against her sister, a phase that only
 * one of the company can hurt. A careful player learns these by watching (or reads them in the codex);
 * the smart player keeps them from one attempt at a fight to the next.
 */
const learned = new Map<string, { n: number; sum: number }>();

export function forgetFight(): void {
  learned.clear();
}

function phaseOf(t: Unit): string {
  const m = BOSSES[t.def.id]?.meter?.(t) ?? '';
  return m.replace(/[^A-Z ]/g, '').trim();
}

const keyOf = (actor: Unit, id: string, t: Unit): string => `${actor.def.id}|${id}|${t.def.id}|${phaseOf(t)}`;

function factor(key: string): number {
  const e = learned.get(key);
  return e && e.n >= 2 ? Math.max(0, Math.min(4, e.sum / e.n)) : 1;
}

/**
 * What the game says outright, before any blow has taught it: the Everkept's label names who each layer is
 * weak to; Hesk will not guard against her sister.
 */
function told(actor: Unit, element: Element, t: Unit): number {
  if (t.def.id === 'hesk') return actor.def.id === 'odalys' ? 2 : 1;
  const m = BOSSES[t.def.id]?.meter?.(t) ?? '';
  const who = /\u00b7 ([A-Z]+)$/.exec(m)?.[1];
  if (!who) return 1;
  if (who === 'STORM') return element === 'storm' ? 2.5 : 0.6;
  return actor.def.short === who ? 2.5 : 0.6;
}

/** What one fight's player keeps track of as it goes. */
const minds = new WeakMap<Battle, { hushes: number; cast: Record<string, number> }>();
const mindOf = (b: Battle): { hushes: number; cast: Record<string, number> } => {
  let m = minds.get(b);
  if (!m) minds.set(b, (m = { hushes: 0, cast: {} }));
  return m;
};

// ------------------------------------------------------------------ the players

export interface Player {
  id: string;
  /** How often a guard is pressed in time when a blow is coming (the Z that turns it aside). */
  parry: number;
  turn(b: Battle, actor: Unit, rng: () => number): Action;
}

const first = (b: Battle): Action => ({ kind: 'attack', target: b.living('foes')[0] });

const pick = <T>(list: T[], rng: () => number): T => list[Math.floor(rng() * list.length)] ?? list[0];

export const MASHER: Player = { id: 'masher', parry: 0, turn: (b) => first(b) };

export const CARELESS: Player = {
  id: 'careless',
  parry: 0,
  turn(b, actor, rng) {
    const foes = b.living('foes');
    const party = b.living('party');
    const tonic = b.items.find((st) => st.item.id === 'tonic' && st.count > 0);
    const gone = party.filter((u) => u.hp < u.def.stats.hp * 0.2)[0];
    if (gone && tonic && b.canUseItems(actor) && can(b, 'item') && rng() < 0.5) return { kind: 'item', item: tonic.item, targets: [gone] };
    const t = pick(foes, rng);
    const spells = can(b, 'skill') ? (actor.def.skills as Skill[]).filter((sk) => (sk.kind === 'phys' || sk.kind === 'mag') && b.canUseSkill(actor, sk)) : [];
    if (spells.length && rng() < 0.4) {
      const sk = pick(spells, rng);
      return { kind: 'skill', skill: sk, targets: sk.target === 'foes' ? foes : [t] };
    }
    return { kind: 'attack', target: t };
  },
};

export const PLAIN: Player = { id: 'plain', parry: 0, turn: (b, actor) => plainTurn(b, actor) };

/** Every legal move this hero has, for the player who tries them all. */
function everyMove(b: Battle, actor: Unit): Action[] {
  const foes = b.living('foes');
  const party = b.living('party');
  const out: Action[] = [];
  for (const f of foes) out.push({ kind: 'attack', target: f });
  if (can(b, 'skill')) {
    for (const sk of actor.def.skills as Skill[]) {
      if (!b.canUseSkill(actor, sk)) continue;
      if (sk.target === 'foes') out.push({ kind: 'skill', skill: sk, targets: foes });
      else if (sk.target === 'foe') for (const f of foes) out.push({ kind: 'skill', skill: sk, targets: [f] });
      else if (sk.target === 'allies') out.push({ kind: 'skill', skill: sk, targets: party });
      else if (sk.target === 'self') out.push({ kind: 'skill', skill: sk, targets: [actor] });
      else for (const u of sk.id === 'lastRite' ? b.party : party) out.push({ kind: 'skill', skill: sk, targets: [u] });
    }
  }
  if (can(b, 'item') && b.canUseItems(actor)) {
    for (const st of b.items) {
      if (st.count <= 0) continue;
      for (const u of st.item.id === 'tonic' ? b.party.filter((x) => !x.gone) : party) out.push({ kind: 'item', item: st.item, targets: [u] });
    }
  }
  if (can(b, 'defend')) out.push({ kind: 'defend' });
  if (can(b, 'name')) {
    for (const id of b.namesToSay().slice(0, 6)) {
      for (const f of foes) out.push({ kind: 'name', id, target: f });
      if (b.canBurn(id)) out.push({ kind: 'name', id, target: null });
    }
  }
  if (can(b, 'together')) {
    for (const p of party) for (const goal of GOALS) if (b.canTeam(actor, p, goal)) out.push({ kind: 'team', partner: p, goal, target: goal === 'break' ? foes[0] : null });
  }
  if (can(b, 'lantern')) for (const op of ['up', 'down', 'feed'] as const) out.push({ kind: 'lantern', op });
  if (b.encounter === 'court') out.push({ kind: 'flee' });
  return out;
}

export const EVERY: Player = {
  id: 'every',
  parry: 0.3,
  turn(b, actor, rng) {
    // Now and then, step someone in from the back first.
    const back = b.waiting();
    if (back.length && rng() < 0.12 && b.switchIn(pick(back, rng))) {
      used('switch');
      actor = b.active!;
    }
    const moves = everyMove(b, actor);
    // A kind of move first, then one of that kind, so the long lists (a name at every foe) do not crowd the rest out.
    const kinds = [...new Set(moves.map((m) => (m.kind === 'skill' ? `s:${m.skill.id}` : m.kind === 'item' ? `i:${m.item.id}` : m.kind === 'team' ? `t:${m.goal}` : m.kind === 'name' ? (m.target ? 'n' : 'burn') : m.kind === 'lantern' ? `l:${m.op}` : m.kind)))];
    const kind = pick(kinds, rng);
    const of = moves.filter((m) => (m.kind === 'skill' ? `s:${m.skill.id}` : m.kind === 'item' ? `i:${m.item.id}` : m.kind === 'team' ? `t:${m.goal}` : m.kind === 'name' ? (m.target ? 'n' : 'burn') : m.kind === 'lantern' ? `l:${m.op}` : m.kind) === kind);
    return pick(of, rng);
  },
};

// ------------------------------------------------------------------ the smart player

export interface Temper {
  id: string;
  parry: number;
  /** Heal someone under this share of their health. */
  heal: number;
  /** Bring the best of the company into the light, and the hurt out of it. */
  swap: boolean;
  /** Guard when a boss's count says the great blow is next. */
  cues: boolean;
  /** Wards and haste at the start of a long fight. */
  wards: boolean;
  /** Silences and slows. */
  hexes: boolean;
  /** Together: never, only to break, or all five. */
  together: 'never' | 'break' | 'all';
  /** Work the lantern. */
  lantern: boolean;
  /** Say a foe's name early, for the stop and the blow of it. */
  early: boolean;
  /** Finish the weakest first, rather than strike wherever it lands hardest. */
  focus: boolean;
  /** Burn a spare name in the lantern at a boss. */
  burn: boolean;
}

const hpOf = (u: Unit): number => u.hp / u.def.stats.hp;

/** What a blow should do to one foe, as a careful player would reckon it. */
function blow(b: Battle, actor: Unit, t: Unit, sk: Skill | null): number {
  const kind = sk && sk.kind === 'mag' ? 'mag' : sk && sk.kind === 'special' ? 'mag' : 'phys';
  const element: Element = sk ? (sk.kind === 'special' ? 'none' : sk.element) : actor.traits?.strike ?? 'none';
  let d = estimate(actor, t, kind, sk ? sk.power : STRIKE_POWER, element);
  if (d <= 0) return d;
  if (element !== 'none') d *= 1 + (actor.traits?.power?.[element] ?? 0);
  if (actor.kindled > 0) d *= 1.4;
  if (hasStatus(t, 'ward')) d *= 0.75;
  if (!b.lit(t) && element !== 'radiant') d *= 0.65;
  const key = keyOf(actor, sk ? sk.id : 'attack', t);
  return d * ((learned.get(key)?.n ?? 0) >= 2 ? factor(key) : told(actor, element, t));
}

interface Strike {
  act: Action;
  /** Health it should take off, all told. */
  dealt: number;
  score: number;
  cost: number;
}

/** The best blow this hero has now (whether or not they are the one acting: it is also how the back row is judged). */
function bestStrike(b: Battle, actor: Unit, focus: boolean): Strike {
  const foes = b.living('foes');
  let best: Strike = { act: { kind: 'attack', target: foes[0] }, dealt: 0, score: -Infinity, cost: 0 };
  const weigh = (t: Unit, d: number): number => {
    const got = Math.min(t.hp, Math.max(0, d));
    // A foe put down is a foe that does not act again; one nearly down is worth finishing first.
    return (d >= t.hp ? got + 0.5 * t.def.stats.hp * 0.2 + 8 : got) * (focus ? 1 + 0.6 * (1 - hpOf(t)) : 1);
  };
  const offer = (act: Action, targets: Unit[], sk: Skill | null): void => {
    let dealt = 0;
    let score = 0;
    for (const t of targets) {
      const d = blow(b, actor, t, sk);
      if (d < 0) score += d;
      else {
        dealt += Math.min(t.hp, d);
        score += weigh(t, d);
      }
    }
    score -= (sk?.cost ?? 0) * 0.3;
    if (score > best.score) best = { act, dealt, score, cost: sk?.cost ?? 0 };
  };
  for (const f of foes) offer({ kind: 'attack', target: f }, [f], null);
  if (can(b, 'skill')) {
    for (const sk of actor.def.skills as Skill[]) {
      if (sk.lost || actor.mp < sk.cost || hasStatus(actor, 'silence')) continue;
      if (actor === b.active && !b.canUseSkill(actor, sk)) continue;
      if (sk.kind === 'special' && sk.id === 'errata') {
        for (const f of foes) if (!f.statuses.some((s) => s.kind === 'haste' || s.kind === 'ward' || s.kind === 'regen')) offer({ kind: 'skill', skill: sk, targets: [f] }, [f], sk);
        continue;
      }
      if ((sk.kind !== 'phys' && sk.kind !== 'mag') || !sk.power) continue;
      if (sk.target === 'foes') offer({ kind: 'skill', skill: sk, targets: foes }, foes, sk);
      else if (sk.target === 'foe') for (const f of foes) offer({ kind: 'skill', skill: sk, targets: [f] }, [f], sk);
    }
  }
  return best;
}

/** The hardest thing a foe is likely to do to this hero in one go. */
function threat(f: Unit, u: Unit): number {
  const a = f.def.stats;
  const d = u.def.stats;
  return Math.max(Math.max(1, a.atk * 2 - d.def) + 12, ((a.mag * 2 - d.res) * 12) / 14) * (hasStatus(u, 'ward') ? 0.75 : 1);
}

/** Whether a boss's own count says its great blow is the next thing it does. */
function greatBlowNext(b: Battle): Unit | null {
  for (const f of b.living('foes')) {
    const m = BOSSES[f.def.id]?.meter?.(f) ?? '';
    if (/CHIMES \|\|/.test(m) || /TONES ####/.test(m) || f.charging) return f;
  }
  return null;
}

function healBy(actor: Unit, power: number): number {
  return Math.round((power + actor.def.stats.mag / 3) * (1 + (actor.traits?.heals ?? 0)));
}

function smartTurn(o: Temper, b: Battle, whose: Unit, rng: () => number): Action {
  let actor = whose;
  const foes = b.living('foes');
  const boss = foes.some((f) => BOSSES[f.def.id]);
  const inLight = (): Unit[] => (b.ward && b.ward.hp > 0 ? [...b.living('party'), b.ward] : b.living('party'));
  const top = (u: Unit): number => foes.reduce((m, f) => Math.max(m, threat(f, u)), 0);
  const needs = (u: Unit): boolean => hpOf(u) < o.heal || u.hp < top(u) * 1.15;

  // A name that ends it, as soon as the game has given it.
  const named = nameToSay(b, foes);
  if (named) return named;

  // The right three in the light: someone badly hurt steps back for someone whole, and whoever would do
  // far more to what is in front of them steps in for whoever does least.
  if (o.swap) {
    const back = b.waiting();
    if (back.length) {
      const mine = bestStrike(b, actor, o.focus);
      const fresh = back.filter((r) => hpOf(r) >= 0.5).map((r) => ({ r, s: bestStrike(b, r, o.focus) })).sort((x, y) => y.s.dealt - x.s.dealt)[0];
      const frail = actor.hp < top(actor) * 1.05;
      const hurt = hpOf(actor) < 0.3;
      const healer = (actor.def.skills as Skill[]).some((sk) => sk.kind === 'heal' && sk.target !== 'self' && actor.mp >= sk.cost) && inLight().some(needs);
      const sturdy = back.filter((r) => r.hp > top(r) * 1.4).sort((x, y) => bestStrike(b, y, o.focus).dealt - bestStrike(b, x, o.focus).dealt)[0];
      if (frail && sturdy && b.switchIn(sturdy)) {
        used('switch');
        actor = b.active!;
      } else if (fresh && ((hurt && hpOf(fresh.r) > hpOf(actor) + 0.25) || (!healer && fresh.s.dealt > mine.dealt * 1.35 + 4)) && b.switchIn(fresh.r)) {
        used('switch');
        actor = b.active!;
      }
    }
  }

  const party = inLight();
  const skills = can(b, 'skill') ? (actor.def.skills as Skill[]).filter((sk) => b.canUseSkill(actor, sk)) : [];
  const items = can(b, 'item') && b.canUseItems(actor) ? b.items.filter((st) => st.count > 0) : [];
  const strike = bestStrike(b, actor, o.focus);
  // About how many more rounds this will go, if everyone in the light keeps striking.
  const perRound = b.living('party').reduce((s, u) => s + Math.max(1, bestStrike(b, u, o.focus).dealt), 0);
  const left = foes.reduce((s, f) => s + f.hp, 0) / Math.max(1, perRound);
  const long = left > 2.2;

  // A foe whose own name is known but who is still too strong to go: the name stops it where it stands.
  if (o.early && can(b, 'name')) {
    const held = new Set(b.namesToSay());
    const t = foes.filter((f) => f.nameId && held.has(f.nameId) && !BOSSES[f.def.id] && hpOf(f) > 0.4 && f.def.stats.hp * 0.22 > strike.dealt * 0.7).sort((x, y) => y.hp - x.hp)[0];
    if (t) return { kind: 'name', id: t.nameId!, target: t };
  }

  // Someone down in the light, and a long way still to go: stand them up.
  const down = b.party.filter((u) => u.hp <= 0 && !u.gone);
  if (down.length && long) {
    const rite = skills.find((sk) => sk.id === 'lastRite');
    if (rite) return { kind: 'skill', skill: rite, targets: [down[0]] };
    const tonic = items.find((st) => st.item.id === 'tonic');
    if (tonic) return { kind: 'item', item: tonic.item, targets: [down[0]] };
  }

  // Healing: whatever gives the most back for the turn, once someone needs it.
  const wanting = party.filter(needs);
  if (wanting.length) {
    type Mend = { act: Action; worth: number };
    let best: Mend | null = null;
    const offer = (act: Action, worth: number): void => {
      if (worth > (best?.worth ?? 0)) best = { act, worth };
    };
    const missing = (u: Unit): number => u.def.stats.hp - u.hp;
    const lowest = [...wanting].sort((x, y) => hpOf(x) - hpOf(y))[0];
    for (const sk of skills) {
      if (sk.kind !== 'heal' || sk.id === 'lastRite') continue;
      const amt = healBy(actor, sk.power);
      const regen = sk.status === 'regen' ? 0.06 * (sk.turns ?? 3) * 0.6 : 0;
      if (sk.target === 'allies') offer({ kind: 'skill', skill: sk, targets: b.living('party') }, b.living('party').reduce((s, u) => s + Math.min(missing(u), amt + regen * u.def.stats.hp), 0) - sk.cost * 0.3);
      else if (sk.target === 'self') {
        if (needs(actor)) offer({ kind: 'skill', skill: sk, targets: [actor] }, Math.min(missing(actor), amt + regen * actor.def.stats.hp) - sk.cost * 0.3);
      } else offer({ kind: 'skill', skill: sk, targets: [lowest] }, Math.min(missing(lowest), amt + regen * lowest.def.stats.hp) - sk.cost * 0.3);
    }
    for (const st of items) {
      const amt = st.item.id === 'draught' ? 90 : st.item.id === 'tonic' ? 38 : 0;
      // What is in the pack is finite: it is for when nothing else will do, or the need is great.
      if (amt) offer({ kind: 'item', item: st.item, targets: [lowest] }, Math.min(missing(lowest), amt) * (hpOf(lowest) < 0.25 ? 1 : 0.7));
    }
    if (o.together === 'all' && can(b, 'together') && wanting.length >= 2) {
      for (const p of b.living('party')) {
        if (!b.canTeam(actor, p, 'mend')) continue;
        const gifts = new Set([GIFT[actor.def.id as HeroKey].gift, GIFT[p.def.id as HeroKey].gift]);
        const amt = healBy(actor, ((actor.def.stats.mag + p.def.stats.mag) / 2 + 30) * (gifts.has('mend') ? 1.5 : 1) - actor.def.stats.mag / 3);
        // It takes two turns: worth it only when it gives more than two turns of anything else would.
        offer({ kind: 'team', partner: p, goal: 'mend', target: null }, b.living('party').reduce((s, u) => s + Math.min(missing(u), amt), 0) * 0.55);
      }
    }
    const got = best as Mend | null;
    if (got && got.worth >= Math.min(30, lowest.def.stats.hp * 0.15)) return got.act;
  }

  // Held in the Overgraft's roots: storm breaks it (the blow below will, if this hero has one), or two together.
  const grafted = b.party.some((u) => u.hp > 0 && (u as Unit & { grafted?: number }).grafted);
  if (grafted) {
    const storm = skills.filter((sk) => sk.element === 'storm' && (sk.kind === 'phys' || sk.kind === 'mag')).sort((x, y) => y.power - x.power)[0];
    const og = foes.find((f) => f.def.id === 'overgraft');
    if (storm && og) return { kind: 'skill', skill: storm, targets: storm.target === 'foes' ? foes : [og] };
    if (o.together !== 'never' && can(b, 'together')) {
      const p = b.living('party').find((u) => b.canTeam(actor, u, 'light'));
      if (p) return { kind: 'team', partner: p, goal: 'light', target: null };
    }
  }

  // The great blow is next, and it lands before this hero moves again: guard.
  if (o.cues && can(b, 'defend')) {
    const big = greatBlowNext(b);
    if (big) {
      const order = b.preview(8);
      const it = order.indexOf(big);
      const me = order.indexOf(actor);
      if (it >= 0 && (me < 0 || it < me)) return { kind: 'defend' };
    }
  }

  // The lantern: a foe out past the light is a blow that may find nothing.
  if (o.lantern && can(b, 'lantern')) {
    const dark = foes.filter((f) => !b.lit(f)).length;
    if (b.oil <= 12 && b.flame > 0 && items.some((st) => st.item.id === 'oil')) return { kind: 'lantern', op: 'feed' };
    if (dark && b.flame < 3 && b.oil > 15 && (actor.def.id === 'sera' || dark >= 2) && left > 1.2) return { kind: 'lantern', op: 'up' };
    if (!dark && actor.def.id === 'sera' && b.flame === 3 && b.oil < 40 && boss) return { kind: 'lantern', op: 'down' };
  }

  // The start of a long fight: quicken, ward, silence, slow. One such thing a round, not everyone at once.
  if (long && skills.length) {
    const alive = b.living('party');
    const lack = (k: 'haste' | 'ward' | 'regen'): boolean => alive.filter((u) => hasStatus(u, k)).length * 2 < alive.length;
    const mind = mindOf(b);
    const lately = (k: string): boolean => b.round - (mind.cast[k] ?? -9) < 4;
    if (o.wards) {
      const haste = skills.find((sk) => sk.kind === 'buff' && sk.status === 'haste' && sk.target === 'allies');
      if (haste && lack('haste') && left > 3 && !lately('haste')) {
        mind.cast.haste = b.round;
        return { kind: 'skill', skill: haste, targets: alive };
      }
      const ward = skills.find((sk) => sk.kind === 'buff' && sk.status === 'ward' && sk.target === 'allies');
      if (ward && lack('ward') && boss && left > 3 && !lately('ward')) {
        mind.cast.ward = b.round;
        return { kind: 'skill', skill: ward, targets: alive };
      }
    }
    if (o.hexes) {
      // A silenced boss has only its body: worth a turn where it is likely to take, and not tried for ever.
      const loud = foes.filter((f) => !hasStatus(f, 'silence') && f.def.stats.mag > f.def.stats.atk * 0.8 && (BOSSES[f.def.id] ? (BOSSES[f.def.id].hush ?? 0.45) >= 0.4 && (f.hushed ?? 0) < 1 : true) && !['warden', 'pruner', 'vespera2'].includes(f.def.id));
      if (loud.length && left > 3 && mind.hushes < 2) {
        mind.hushes += 1;
        const all = skills.find((sk) => sk.kind === 'status' && sk.status === 'silence' && sk.target === 'foes');
        const one = skills.find((sk) => sk.kind === 'status' && sk.status === 'silence' && sk.target === 'foe');
        const worst = [...loud].sort((x, y) => y.def.stats.mag - x.def.stats.mag)[0];
        if (all && loud.length >= 2) return { kind: 'skill', skill: all, targets: foes };
        if (one && (BOSSES[worst.def.id] || foes.length <= 2)) return { kind: 'skill', skill: one, targets: [worst] };
      }
      const quick = foes.filter((f) => !hasStatus(f, 'slow'));
      const slow = skills.find((sk) => sk.kind === 'status' && sk.status === 'slow' && sk.target === 'foes');
      if (slow && quick.length >= 2 && quick.length === foes.length && left > 3 && !lately('slow')) {
        mind.cast.slow = b.round;
        return { kind: 'skill', skill: slow, targets: foes };
      }
    }
  }

  // Burning a spare name: the one who strikes hardest, at a boss with a long way to go.
  if (o.burn && boss && left > 4 && can(b, 'name') && actor.kindled <= 0 && foes.length < 3) {
    const spare = b.namesToSay().find((id) => b.canBurn(id) && !foes.some((f) => f.nameId === id));
    const hardest = b.living('party').every((u) => bestStrike(b, u, o.focus).dealt <= strike.dealt);
    if (spare && hardest) return { kind: 'name', id: spare, target: null };
  }

  // Together: when two as one do more than the two apart would.
  if (o.together !== 'never' && can(b, 'together')) {
    let pair: { act: Action; gain: number } | null = null;
    for (const p of b.living('party')) {
      if (p === actor) continue;
      const theirs = bestStrike(b, p, o.focus).dealt;
      if (b.canTeam(actor, p, 'break')) {
        const ga = GIFT[actor.def.id as HeroKey];
        const gb = GIFT[p.def.id as HeroKey];
        const gifts = new Set([ga.gift, gb.gift]);
        const spread = gifts.has('fire') || gifts.has('word');
        const list = spread ? foes : [[...foes].sort((x, y) => y.hp - x.hp)[0]];
        const sa = actor.def.stats;
        const sb = p.def.stats;
        let dealt = 0;
        for (const t of list) {
          const els = [ga.element, gb.element].filter((e) => e !== 'none');
          const aff = els.length ? Math.max(...els.map((e) => t.def.affinities[e] ?? 1)) : 1;
          const base = (Math.max(4, (sa.atk + sb.atk) * 1.3 + (sa.mag + sb.mag) * 1.1 - t.def.stats.def) + 20) * (spread ? 0.65 : 1) * Math.max(0, aff) * ((learned.get(keyOf(actor, 'attack', t))?.n ?? 0) >= 2 ? factor(keyOf(actor, 'attack', t)) : told(actor, 'none', t));
          dealt += Math.min(t.hp, base);
        }
        const gain = dealt - (strike.dealt + theirs) * 1.08;
        if (gain > (pair?.gain ?? 0)) pair = { act: { kind: 'team', partner: p, goal: 'break', target: list[0] }, gain };
      }
      if (o.together === 'all' && long && foes.length >= 2 && foes.every((f) => !hasStatus(f, 'slow')) && b.canTeam(actor, p, 'unravel')) {
        // Every foe slowed for two turns is about a third of their turns gone, against two of the company's.
        const gain = foes.reduce((s, f) => s + top(actor) * 0.7, 0) - (strike.dealt + theirs) * 0.5;
        if (foes.length >= 3 && gain > (pair?.gain ?? 0)) pair = { act: { kind: 'team', partner: p, goal: 'unravel', target: null }, gain };
      }
      if (o.together === 'all' && boss && left > 5 && b.round <= 2 && !b.living('party').some((u) => hasStatus(u, 'ward')) && b.canTeam(actor, p, 'shield') && !pair) {
        pair = { act: { kind: 'team', partner: p, goal: 'shield', target: null }, gain: 1 };
      }
    }
    const got = pair as { act: Action; gain: number } | null;
    if (got) return got.act;
  }

  // Nothing to cast with and a weak arm: take mana back (an ether, or a guard's breath) rather than tap at it.
  const casts = (actor.def.skills as Skill[]).filter((sk) => (sk.kind === 'phys' || sk.kind === 'mag') && sk.power > 0 && !sk.lost);
  if (long && casts.length && casts.every((sk) => actor.mp < sk.cost) && actor.def.stats.mag > actor.def.stats.atk * 1.5) {
    const ether = items.find((st) => st.item.id === 'oil') ?? items.find((st) => st.item.id === 'ether');
    if (ether) return { kind: 'item', item: ether.item, targets: [actor] };
    if (can(b, 'defend') && rng() < 0.5) return { kind: 'defend' };
  }

  return strike.act;
}

const temper = (id: string, over: Partial<Temper>): Temper => ({ id, parry: 0.4, heal: 0.45, swap: true, cues: true, wards: true, hexes: true, together: 'break', lantern: true, early: true, focus: true, burn: false, ...over });

/** The smart player's tempers. The bench plays each and reports the best: that is the fight played well. */
export const TEMPERS: Temper[] = [
  temper('tactician', {}),
  temper('striker', { wards: false, hexes: false, heal: 0.35, cues: false }),
  temper('warden', { heal: 0.55, together: 'all' }),
  temper('spreader', { focus: false, together: 'all' }),
  temper('kindler', { burn: true }),
];
// The same heads with no quick hands at all: nothing turned aside in time. The best of these is the fight won by thought alone.
for (const t of [...TEMPERS]) if (t.id !== 'kindler') TEMPERS.push({ ...t, id: `${t.id}:slow`, parry: 0 });

export const smartAs = (o: Temper): Player => ({ id: `smart:${o.id}`, parry: o.parry, turn: (b, actor, rng) => smartTurn(o, b, actor, rng) });

export const PLAYERS: Record<string, Player> = { masher: MASHER, careless: CARELESS, plain: PLAIN, every: EVERY, ...Object.fromEntries(TEMPERS.map((t) => [`smart:${t.id}`, smartAs(t)])) };

// ------------------------------------------------------------------ one fight, played to the end

/** Set `on` to keep every line of the next fights' logs (for reading one fight back). */
export const TRACE: { on: boolean; lines: string[] } = { on: false, lines: [] };

function trace(b: Battle, seen: Set<unknown>): void {
  for (const l of b.log) {
    if (seen.has(l)) continue;
    seen.add(l);
    TRACE.lines.push(l.text);
  }
}

/** One fight, played to the end by one player. */
export function playOut(b: Battle, who: Player, seed: number): Battle {
  const lines = new Set<unknown>();
  const rng = mulberry32(seed ^ 0x9e3779b9);
  let seen: unknown = null;
  let willGuard = false;
  let pend: { key: string; est: number; from: number } | null = null;
  for (let step = 0; step < 60000 && !b.outcome; step++) {
    if (b.awaiting && b.active?.side === 'party') {
      if (pend) {
        // What the last blow really did, against what it promised.
        if (pend.est > 0) {
          const e = learned.get(pend.key) ?? { n: 0, sum: 0 };
          e.n += 1;
          e.sum += Math.max(0, b.damageDealt - pend.from) / pend.est;
          if (e.n > 40) {
            e.n /= 2;
            e.sum /= 2;
          }
          learned.set(pend.key, e);
        }
        pend = null;
      }
      let act = who.turn(b, b.active, rng);
      const actor = b.active;
      // What it promises, before anything in the fight changes.
      let note: { key: string; est: number; from: number } | null = null;
      if (act.kind === 'attack' || (act.kind === 'skill' && (act.skill.kind === 'phys' || act.skill.kind === 'mag') && act.skill.power > 0)) {
        const sk = act.kind === 'skill' ? act.skill : null;
        const targets = act.kind === 'attack' ? [act.target] : act.targets;
        const t0 = targets.find((t) => t.hp > 0);
        if (t0) {
          const el: Element = sk ? sk.element : actor.traits?.strike ?? 'none';
          const est = targets.reduce((s, t) => s + (t.hp > 0 ? Math.min(t.hp, Math.max(0, estimate(actor, t, sk && sk.kind === 'mag' ? 'mag' : 'phys', sk ? sk.power : STRIKE_POWER, el))) : 0), 0);
          // Only blows that should not finish it tell anything: a killing blow's damage is cut short by the kill.
          if (targets.every((t) => t.hp > est * 1.3)) note = { key: keyOf(actor, sk ? sk.id : 'attack', t0), est, from: b.damageDealt };
        }
      }
      if ((wordOf(act) && b.erased.has(wordOf(act))) || !b.submit(act)) {
        // Not possible after all (cut from the menu, or no longer affordable): the plain thing, or else a blow.
        act = plainTurn(b, b.active);
        note = null;
        if ((wordOf(act) && b.erased.has(wordOf(act))) || !b.submit(act)) {
          act = first(b);
          b.submit(act);
        }
      }
      tally(act);
      pend = note;
      if (TRACE.on) TRACE.lines.push(`> ${actor.def.short} [${b.party.map((u) => `${u.def.short} ${u.hp}/${u.mp}`).join(', ')}] vs [${b.foes.filter((f) => f.hp > 0).map((f) => `${f.def.short} ${f.hp}`).join(', ')}] : ${act.kind}${act.kind === 'skill' ? ` ${act.skill.id}` : act.kind === 'item' ? ` ${act.item.id}` : act.kind === 'team' ? ` ${act.goal} with ${act.partner.def.short}` : act.kind === 'name' ? ` ${act.id}${act.target ? '' : ' (burned)'}` : act.kind === 'lantern' ? ` ${act.op}` : ''}`);
    } else {
      b.update(0.1);
      // A guard in time: decided once for each blow that is coming, pressed when its moment opens.
      if (who.parry > 0 && b.tell && b.runner) {
        if (seen !== b.tell) {
          seen = b.tell;
          willGuard = rng() < who.parry;
        }
        if (willGuard && b.runner.t >= b.tell.open && b.runner.t <= b.tell.close) {
          willGuard = false;
          if (b.parry() === 'good') used('guard in time');
        }
      }
    }
    if (TRACE.on) trace(b, lines);
    if (b.round > 60) break;
  }
  return b;
}

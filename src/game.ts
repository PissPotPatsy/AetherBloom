import { DISTRICTS, EncounterId, FOES, HeroKey, ITEMS, Item, Skill, StatusKind, UnitDef, Element } from './data';
import { Traits, equippedDef, inv, traitsOf } from './shop';

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen';
export type Side = 'party' | 'foes';
export type Tone = 'ink' | 'gold' | 'ember' | 'lilac' | 'sage' | 'dust' | 'frost';

export interface Status {
  kind: StatusKind;
  turns: number;
}

export interface Unit {
  uid: string;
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
  /** How much of this unit's name has been unwritten, 0 to 3: a skill, then items, then the name itself. */
  unmade: number;
  /** What a hero's weapon and wear do beyond the numbers. */
  traits?: Traits;
}

export interface LogLine {
  text: string;
  tone: Tone;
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
    | 'impact';
  unit?: Unit;
  target?: Unit;
  element?: Element;
  amount?: number;
  crit?: boolean;
  spell?: string;
  /** The skill's own animation key. */
  fx?: string;
  /** A plain weapon attack, not a skill. */
  swing?: boolean;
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
  | { kind: 'shed' };

/** Where the three fighters stand, left to right; a reserve takes the slot of whoever it replaces. */
const SLOTS: Array<[number, number]> = [
  [104, 17],
  [122, 18],
  [140, 19],
];

/** Act I's company: Sera with the two visitors, and Odalys from the Ferry Steps on. */
/** How long Vespera takes to turn, Veil to Choir. */
export const TURN_TIME = 6;

export const ACT_ONE_ROSTER: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys'];

/** Who a fight below the streets is against, set by the exploring scene before the fight starts. */
export const belowSetup: { foes: string[]; lead: string } = { foes: ['echo', 'wickman'], lead: 'Something comes along the pipes toward the light.' };

// ------------------------------------------------------------------ skills the foes use

const E_STRIKE: Skill = { id: 'strike', name: 'Strike', cost: 0, element: 'none', target: 'foe', power: 6, kind: 'phys', desc: '', fx: 'strike' };
const E_TOLL: Skill = { id: 'toll', name: 'Toll', cost: 0, element: 'umbral', target: 'foes', power: 0, kind: 'status', status: 'slow', turns: 3, desc: '', fx: 'toll' };
const E_LAMENT: Skill = { id: 'lament', name: 'Lament', cost: 4, element: 'umbral', target: 'foe', power: 9, kind: 'mag', desc: '', fx: 'lament' };
const E_HUSH: Skill = { id: 'hush', name: 'Hush', cost: 4, element: 'umbral', target: 'foe', power: 0, kind: 'status', status: 'silence', turns: 2, desc: '', fx: 'hush' };
const E_KEEN: Skill = { id: 'keen', name: 'Keen', cost: 4, element: 'none', target: 'allies', power: 0, kind: 'buff', status: 'haste', turns: 3, desc: '', fx: 'keen' };
const E_REFRAIN: Skill = { id: 'refrain', name: 'Refrain', cost: 6, element: 'umbral', target: 'foe', power: 10, kind: 'mag', desc: '', fx: 'refrain' };
const E_VEIL: Skill = { id: 'veilRend', name: 'Veil Rend', cost: 0, element: 'none', target: 'foe', power: 16, kind: 'phys', desc: '', fx: 'veilRend' };
const E_UNMAKE: Skill = { id: 'unmake', name: 'Unmake', cost: 6, element: 'umbral', target: 'foe', power: 8, kind: 'special', desc: '', fx: 'unmake' };
const E_CHORUS: Skill = { id: 'chorus', name: 'Hollow Chorus', cost: 10, element: 'umbral', target: 'foes', power: 15, kind: 'mag', desc: '', fx: 'chorus' };
const E_WORD: Skill = { id: 'hollowWord', name: 'Hollow Word', cost: 4, element: 'umbral', target: 'foe', power: 11, kind: 'mag', desc: '', fx: 'hollowWord' };
const E_GUTTER: Skill = { id: 'gutter', name: 'Gutter', cost: 3, element: 'umbral', target: 'foe', power: 9, kind: 'mag', desc: '', fx: 'lament' };

/** What each stack of Unmade takes, in order. */
export const UNMADE_STEPS = ['a skill', 'the use of items', 'the name'];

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

  at(time: number, fn: () => void): this {
    this.beats.push({ at: time, fn });
    this.duration = Math.max(this.duration, time);
    return this;
  }

  update(dt: number): void {
    if (this.done) return;
    this.t += dt;
    this.beats.sort((a, b) => a.at - b.at);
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

function speedMult(u: Unit): number {
  if (hasStatus(u, 'haste')) return 1.35;
  if (hasStatus(u, 'slow')) return 0.65;
  return 1;
}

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
  };
}

// ------------------------------------------------------------------ battle

export class Battle {
  party: Unit[];
  /** Companions waiting out of the fight; Switch trades one for whoever is acting. */
  reserve: Unit[] = [];
  foes: Unit[];
  log: LogLine[] = [];
  turn = 0;
  round = 1;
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
  readonly place: string;
  private rng: () => number;

  constructor(seed = 0xa17e, encounter: EncounterId = 'court', roster: HeroKey[] = ACT_ONE_ROSTER) {
    this.rng = mulberry32(seed);
    this.encounter = encounter;
    this.place = encounter === 'court' ? 'THE DROWNED COURT' : encounter === 'under' || encounter === 'guild' ? 'UNDER-VELL' : DISTRICTS.find((d) => d.id === encounter)?.name ?? 'VELL';
    const units = roster.map((key, i) => {
      // Each hero comes in with what they carry and wear.
      const def = equippedDef(key);
      const [x, y] = SLOTS[Math.min(i, SLOTS.length - 1)];
      const u = makeUnit(def, 'party', key, x, y);
      u.traits = traitsOf(key);
      // Gear that goes into the fight already working: a warded cloak, a coin that hurries you.
      for (const st of u.traits.start ?? []) addStatus(u, st.status, st.turns);
      return u;
    });
    this.party = units.slice(0, SLOTS.length);
    this.reserve = units.slice(SLOTS.length);
    if (encounter === 'under' || encounter === 'guild') {
      const spots: Array<[number, number]> = belowSetup.foes.length === 2 ? [[24, 19], [56, 17]] : [[16, 19], [40, 16], [64, 19]];
      this.foes = belowSetup.foes.map((id, i) => makeUnit(FOES[id], 'foes', `${id}${i}`, spots[i][0], spots[i][1]));
      this.pushLog(belowSetup.lead, 'lilac');
    } else if (encounter === 'oil') {
      this.foes = [
        makeUnit(FOES.wickman, 'foes', 'wickA', 18, 18),
        makeUnit(FOES.wickman, 'foes', 'wickB', 42, 16),
        makeUnit(FOES.wickman, 'foes', 'wickC', 66, 18),
      ];
      this.pushLog('Wax runs between the vats. The wicks turn toward the lantern.', 'lilac');
    } else if (encounter === 'ferry') {
      this.foes = [
        makeUnit(FOES.sentry, 'foes', 'sentryA', 17, 21),
        makeUnit(FOES.wickman, 'foes', 'wickA', 40, 17),
        makeUnit(FOES.sentry, 'foes', 'sentryB', 62, 21),
      ];
      this.pushLog('The bells come down the steps, tolling for no one.', 'lilac');
      if (this.reserve.some((u) => u.def.id === 'odalys')) this.pushLog('Odalys stands by her pyre. Switch, and she steps in.', 'ember');
    } else {
      this.foes = [
        makeUnit(FOES.sentry, 'foes', 'sentryA', 19, 21),
        makeUnit(FOES.sentry, 'foes', 'sentryB', 59, 21),
        makeUnit(FOES.warden, 'foes', 'warden', 36, 13),
      ];
      this.pushLog('The court is quiet. The bells are not.', 'lilac');
    }
    // The pack, as it stands: the three every lamplighter carries, and anything else bought and not yet used.
    this.items = ITEMS.map((item) => ({ item, count: inv.items[item.id] ?? 0 })).filter((st) => st.count > 0 || ['tonic', 'ether', 'salt'].includes(st.item.id));
    this.pushLog('Sera lifts the lantern.', 'gold');
    this.start();
  }

  living(side: Side): Unit[] {
    return (side === 'party' ? this.party : this.foes).filter((u) => u.hp > 0);
  }

  all(side: Side): Unit[] {
    return side === 'party' ? this.party : this.foes;
  }

  pushLog(text: string, tone: Tone = 'ink'): void {
    this.log.push({ text, tone });
    if (this.log.length > 40) this.log.shift();
  }

  emit(ev: FxEvent): void {
    this.fx.push(ev);
  }

  /** Simulate the charge race forward without spending it. */
  preview(count = 6): Unit[] {
    const living = [...this.living('party'), ...this.living('foes')];
    const charges = new Map(living.map((u) => [u.uid, u.charge]));
    const out: Unit[] = [];
    for (let k = 0; k < count; k++) {
      let picked: Unit | null = null;
      for (let tick = 0; tick < 5000 && !picked; tick++) {
        for (const u of living) charges.set(u.uid, (charges.get(u.uid) ?? 0) + (u.def.stats.spd / 10) * speedMult(u));
        let bestCharge = -1;
        for (const u of living) {
          const c = charges.get(u.uid) ?? 0;
          if (c >= 100 && (c > bestCharge || (c === bestCharge && picked && u.def.stats.spd > picked.def.stats.spd))) {
            bestCharge = c;
            picked = u;
          }
        }
      }
      if (!picked) break;
      charges.set(picked.uid, (charges.get(picked.uid) ?? 0) - 100);
      out.push(picked);
    }
    return out;
  }

  private pickActor(): Unit | null {
    const living = [...this.living('party'), ...this.living('foes')];
    if (!living.length) return null;
    for (let tick = 0; tick < 5000; tick++) {
      for (const u of living) u.charge += (u.def.stats.spd / 10) * speedMult(u);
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
    }
    this.acted.add(actor.uid);
    actor.guard = false;

    // Turn-start upkeep.
    if (hasStatus(actor, 'burn')) {
      const dmg = Math.max(1, Math.round(actor.def.stats.hp * 0.04));
      actor.hp = Math.max(0, actor.hp - dmg);
      this.emit({ kind: 'hit', unit: actor, element: 'ember', amount: dmg });
      this.pushLog(`${actor.def.short} burns for ${dmg}.`, 'ember');
      if (actor.hp <= 0) this.kill(actor);
    }
    if (hasStatus(actor, 'regen')) {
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
      this.perform(actor, this.aiAction(actor));
    }
  }

  canUseSkill(unit: Unit, skill: Skill): boolean {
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
    this.emit({ kind: 'spawn', unit: incoming, element: 'radiant' });
  }

  /** Unwrite one more piece of a party member's name. */
  private unmake(t: Unit): void {
    if (t.side !== 'party' || t.hp <= 0 || t.unmade >= 3) return;
    if (t.traits?.keep && this.rng() < t.traits.keep) {
      this.pushLog(`${t.def.short} keeps their name. The salt holds.`, 'sage');
      this.emit({ kind: 'resist', target: t });
      return;
    }
    t.unmade += 1;
    const lost = t.unmade === 1 ? `${lostSkill(t)?.name ?? 'a skill'} is forgotten` : t.unmade === 2 ? 'items slip from its hands' : 'its name begins to fade';
    this.pushLog(`${t.def.short} is unmade: ${lost}.`, 'lilac');
    this.emit({ kind: 'dissolve', target: t, element: 'umbral' });
  }

  submit(action: Action): boolean {
    if (!this.awaiting || !this.active || this.runner) return false;
    const actor = this.active;
    if (action.kind === 'skill' && !this.canUseSkill(actor, action.skill)) return false;
    if (action.kind === 'item' && !this.canUseItems(actor)) return false;
    if (action.kind === 'item') {
      const stack = this.items.find((s) => s.item.id === action.item.id);
      if (!stack || stack.count <= 0) return false;
    }
    this.awaiting = false;

    if (action.kind === 'skill') {
      actor.mp -= action.skill.cost;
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
    const r = new Runner();
    const isFoe = actor.side === 'foes';
    const windup = isFoe ? 0.2 : 0.24;
    const apply = 0.62;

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
        actor.pose = 'idle';
      });
    } else if (action.kind === 'skill') {
      const skill = action.skill;
      r.at(0, () => {
        actor.pose = skill.kind === 'phys' ? 'windup' : 'cast';
        this.pushLog(`${actor.def.short}: ${skill.name}.`, 'gold');
        this.emit({ kind: 'cast', unit: actor, element: skill.element, spell: skill.id, fx: skill.fx, target: action.targets[0] });
      });
      r.at(0.28, () => {
        if (skill.kind === 'phys') actor.pose = 'strike';
      });
      r.at(apply, () => this.landSkill(actor, skill, action.targets));
      r.at(1.05, () => {
        actor.pose = 'idle';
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
    }

    r.onDone = () => {
      this.runner = null;
      this.endTurn(actor);
    };
    this.runner = r;
  }

  private landSkill(actor: Unit, skill: Skill, targets: Unit[]): void {
    if (skill.kind === 'phys' || skill.kind === 'mag') {
      for (const t of targets) {
        if (t.hp > 0) this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
      }
      this.landDamage(actor, targets, skill);
      if (skill.id === 'gutter') for (const t of targets) this.unmake(t);
      if (skill.status) {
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
        if (t.hp <= 0) continue;
        this.heal(actor, t, skill.power);
        if (skill.status) {
          addStatus(t, skill.status, skill.turns ?? 3);
          this.emit({ kind: 'buff', target: t, element: skill.element });
        }
      }
      return;
    }
    if (skill.kind === 'buff') {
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
      const word = skill.status === 'haste' ? 'quickens the field' : skill.status === 'regen' ? 'mends the field' : 'sets a ward';
      this.pushLog(`${actor.def.short} ${word}.`, 'gold');
      return;
    }
    if (skill.kind === 'status') {
      for (const t of targets) {
        this.emit({ kind: 'impact', target: t, element: skill.element, spell: skill.id, fx: skill.fx });
        if (skill.status === 'silence' && (t.def.id === 'warden' || t.def.id === 'vespera2')) {
          this.pushLog(`${t.def.short} is a mouth, not a speaker. Unaffected.`, 'dust');
          this.emit({ kind: 'resist', target: t });
          continue;
        }
        if (skill.status) addStatus(t, skill.status, skill.turns ?? 2);
        this.pushLog(`${t.def.short} is silenced.`, 'lilac');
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
    if (target.guard) amount *= 0.5;
    if (hasStatus(target, 'ward')) amount *= 0.75;
    const crit = this.rng() < Math.min(0.35, target.def.stats.lck / 400 + actor.def.stats.lck / 800 + (actor.traits?.crit ?? 0));
    if (crit) amount *= 1.65;
    amount = Math.max(1, Math.round(amount));
    const before = target.hp;
    target.hp = Math.max(0, target.hp - amount);
    if (actor.side === 'party') this.damageDealt += before - target.hp;
    target.hurt = 0.5;
    target.flash = 0.08;
    this.emit({ kind: 'hit', target, element, amount, crit });
    const tag = crit ? ' CRIT' : affinity > 1 ? ' weak' : affinity < 1 ? ' resist' : '';
    this.pushLog(`${target.def.short} takes ${amount}${tag}.`, affinity > 1 ? 'gold' : 'ink');
    if (target.hp <= 0) this.kill(target);
    else if (actor.traits?.onHit && this.rng() < actor.traits.onHit.chance) {
      const o = actor.traits.onHit;
      const before = hasStatus(target, o.status);
      addStatus(target, o.status, o.turns);
      if (!before && hasStatus(target, o.status)) {
        this.pushLog(`${target.def.short} is ${o.status === 'slow' ? 'slowed' : o.status === 'burn' ? 'burning' : o.status === 'silence' ? 'silenced' : o.status}.`, 'lilac');
        this.emit({ kind: 'buff', target, element: o.status === 'burn' ? 'ember' : 'umbral' });
      }
    }
  }

  private heal(actor: Unit, target: Unit, power: number): void {
    if (target.hp <= 0) return;
    const amount = Math.round((power + actor.def.stats.mag / 3) * (1 + (actor.traits?.heals ?? 0)));
    const before = target.hp;
    target.hp = Math.min(target.def.stats.hp, target.hp + amount);
    const gained = target.hp - before;
    this.emit({ kind: 'heal', target, amount: gained });
    this.pushLog(`${target.def.short} regains ${gained}.`, 'sage');
  }

  private landItem(item: Item, targets: Unit[]): void {
    for (const t of targets) {
      if (item.id === 'tonic') {
        if (t.hp <= 0) {
          t.hp = Math.round(t.def.stats.hp * 0.25);
          t.pose = 'idle';
          this.pushLog(`${t.def.short} is kindled back.`, 'gold');
          this.emit({ kind: 'heal', target: t, amount: t.hp });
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
    this.emit({ kind: 'death', unit: u });
    this.pushLog(`${u.def.short} falls.`, 'dust');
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

  private aiAction(actor: Unit): Action {
    const party = this.living('party');
    const allies = this.living('foes');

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
    actor.guard = false;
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
      this.pushLog('The lantern gutters. The page begins to turn.', 'dust');
      return;
    }

    if (this.encounter !== 'court') {
      if (!this.living('foes').length) {
        this.outcome = 'win';
        this.pushLog('The street holds its light.', 'gold');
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

    this.nextTurn();
  }

  private transitionToVeil(): void {
    this.awaiting = false;
    const r = new Runner();
    r.at(0, () => {
      this.pushLog('The bells fall silent, one cell at a time.', 'lilac');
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
    for (const u of [...this.party, ...this.foes]) {
      u.hurt = Math.max(0, u.hurt - dt);
      u.flash = Math.max(0, u.flash - dt);
    }
  }

  queueNames(): Unit[] {
    return this.preview(6);
  }
}

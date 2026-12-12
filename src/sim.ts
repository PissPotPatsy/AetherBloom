import type { Element, EncounterId, HeroKey, Skill } from './data';
import { Action, Battle, Unit, applyRun, belowSetup, bossSetup, keepRun, oldRun, partyLevel, roadSetup } from './game';
import { ACT_LEVEL, BOSS_AT, REGION_LEVEL, TIER_LEVEL } from './levels';
import { OLD_PLACES } from './oldplaces';
import type { Hazard } from './tactics';
import { KIN } from './kin';
import { BOSSES, BOSS_ORDER } from './bosses';
import { ledgerSnapshot, restoreLedger } from './ledger';
import { inv } from './shop';

/**
 * The balance bench: fights played out in an instant by a sensible but plain player (no guards in
 * time, no team-ups, no lantern tricks; names only when the game spells them out), many times over, so each foe can be measured
 * against the party at the strength it would have when it meets it.
 */

export interface SimResult {
  label: string;
  runs: number;
  /** Share of fights won. */
  win: number;
  /** Average rounds to the end. */
  rounds: number;
  /** Average share of the party's health left at the end of a won fight. */
  left: number;
  /** Average heroes fallen in a won fight. */
  fallen: number;
  /** Average share of the foes' health left when a fight is lost. */
  foeLeft: number;
  /** The first error a fight threw, if any: a bug to fix, not a balance problem. */
  crash?: string;
}

const STRIKE_POWER = 6;

function estimate(actor: Unit, target: Unit, kind: 'phys' | 'mag', power: number, element: Element): number {
  const a = actor.def.stats;
  const d = target.def.stats;
  const base = kind === 'phys' ? Math.max(1, a.atk * 2 - d.def) + power : Math.max(1, ((a.mag * 2 - d.res) * power) / 14);
  const aff = target.def.affinities[element] ?? 1;
  return aff < 0 ? -base : base * aff;
}

const tried = new WeakMap<Battle, Set<string>>();

/** How the bench player plays: `names: false` is a player who has not yet learned that names end fights. */
export const simPlayer = { names: true };

/** A name worth saying now: one the game has told the player about, said once to each foe. */
function nameToSay(b: Battle, foes: Unit[]): Action | null {
  if (!simPlayer.names) return null;
  const held = new Set(b.namesToSay());
  const said = tried.get(b) ?? new Set<string>();
  tried.set(b, said);
  for (const f of foes) {
    const boss = BOSSES[f.def.id];
    // A person under the creature, weak enough to go; or a boss's own name (the three voices).
    if (f.nameId && held.has(f.nameId) && (boss || f.hp <= f.def.stats.hp * 0.4) && !said.has(`${f.uid}:${f.nameId}`)) {
      said.add(`${f.uid}:${f.nameId}`);
      return { kind: 'name', id: f.nameId, target: f };
    }
    // A boss whose label is asking for a name: try each held name on it once.
    if (boss?.named && boss.meter && /SAY|ASKING|NAMES ON IT/.test(boss.meter(f))) {
      const id = [...held].find((n) => !said.has(`${f.uid}:${n}`));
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
  if (low && tonic && b.canUseItems(actor)) return { kind: 'item', item: tonic.item, targets: [low] };
  // A healing skill for anyone under half.
  const hurt = party.filter((u) => u.hp < u.def.stats.hp * 0.5).sort((x, y) => x.hp / x.def.stats.hp - y.hp / y.def.stats.hp)[0];
  const heal = actor.def.skills.find((sk) => sk.kind === 'heal' && b.canUseSkill(actor, sk) && (sk.target !== 'self' || hurt === actor));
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
  for (const sk of actor.def.skills as Skill[]) {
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

/** One fight, played to the end. */
function play(b: Battle): Battle {
  for (let step = 0; step < 40000 && !b.outcome; step++) {
    if (b.awaiting && b.active?.side === 'party') {
      if (!b.submit(plainTurn(b, b.active))) b.submit({ kind: 'defend' });
    } else b.update(0.1);
    if (b.round > 60) break;
  }
  return b;
}

/**
 * After the water at the end of Act I, Ilm fights too: the bench plays later fights with him in the
 * front three (Sera, Bryn, Ilm; Linnet and Odalys waiting), the way a player who has him uses him.
 */
export const WITH_ILM: HeroKey[] = ['sera', 'bryn', 'ilm', 'linnet', 'odalys'];

/** Many fights against one line-up at one strength. */
export function bench(label: string, encounter: EncounterId, setup: () => void, level: number, runs = 24, roster?: HeroKey[], ground?: Hazard): SimResult {
  const keep = JSON.stringify(inv);
  const ledger = ledgerSnapshot();
  let wins = 0;
  let rounds = 0;
  let left = 0;
  let fallen = 0;
  let foeLeft = 0;
  let crash: string | undefined;
  for (let i = 0; i < runs; i++) {
    setup();
    partyLevel.at = level;
    const b = new Battle(0x5eed + i * 7919, encounter, roster);
    partyLevel.at = 0;
    if (ground) b.setGround(ground);
    try {
      play(b);
    } catch (e) {
      crash ??= `${(e as Error).message} @ ${((e as Error).stack ?? '').split('\n').slice(1, 4).map((l) => l.trim()).join(' < ')} [round ${b.round}, log: ${b.log.slice(-3).map((l) => l.text).join(' / ')}]`;
    }
    rounds += b.round;
    // Only who stood in the fight counts: a hero waiting in reserve the whole time is not health kept.
    const heroes = [...b.party, ...b.reserve].filter((u) => b.fought.has(u.def.id));
    if (b.outcome === 'win') {
      wins++;
      left += heroes.reduce((s, u) => s + Math.max(0, u.hp), 0) / heroes.reduce((s, u) => s + u.def.stats.hp, 0);
      fallen += heroes.filter((u) => u.hp <= 0).length;
    } else {
      foeLeft += b.foes.reduce((s, u) => s + Math.max(0, u.hp), 0) / b.foes.reduce((s, u) => s + u.def.stats.hp, 0);
    }
    Object.assign(inv, JSON.parse(keep));
    restoreLedger(ledger);
  }
  const r = (n: number): number => Math.round(n * 100) / 100;
  return { label, runs, win: r(wins / runs), rounds: r(rounds / runs), left: r(wins ? left / wins : 0), fallen: r(wins ? fallen / wins : 0), foeLeft: r(runs - wins ? foeLeft / (runs - wins) : 0), crash };
}

/** Each creature, met as a pair on the road, by a party at that creature's own level. */
export function benchCreatures(runs = 24, only?: string[]): SimResult[] {
  return Object.values(KIN)
    .filter((k) => !only || only.includes(k.id))
    .map((k) =>
      bench(
        k.id,
        'road',
        () => {
          roadSetup.foes = [k.id, k.id];
          roadSetup.lead = '';
          roadSetup.place = 'THE BENCH';
          roadSetup.names = undefined;
          roadSetup.level = undefined;
        },
        TIER_LEVEL[k.tier],
        runs,
        k.tier >= 2 ? WITH_ILM : undefined,
      ),
    );
}

/** Each of Act II's countries, by its own creatures in pairs, fought at the country's level by a company of that level. */
export function benchCountries(runs = 24, only?: string[]): SimResult[] {
  const out: SimResult[] = [];
  for (const [region, level] of Object.entries(REGION_LEVEL)) {
    for (const k of Object.values(KIN)) {
      if (!k.regions.includes(region as never) || (only && !only.includes(k.id) && !only.includes(region))) continue;
      out.push(
        bench(
          `${region}:${k.id}`,
          'road',
          () => {
            roadSetup.foes = [k.id, k.id];
            roadSetup.lead = '';
            roadSetup.place = 'THE BENCH';
            roadSetup.names = undefined;
            roadSetup.level = level;
          },
          level,
          runs,
          WITH_ILM,
        ),
      );
    }
  }
  // The Old Places' own creatures, at the place's level.
  for (const op of Object.values(OLD_PLACES)) {
    for (const id of [...new Set(op.fights.flatMap((f) => f.foes))]) {
      if (only && !only.includes(id) && !only.includes(op.id)) continue;
      out.push(
        bench(
          `${op.id}:${id}`,
          'road',
          () => {
            roadSetup.foes = [id, id];
            roadSetup.lead = '';
            roadSetup.place = 'THE BENCH';
            roadSetup.names = undefined;
            roadSetup.level = op.level;
          },
          op.level,
          runs,
          WITH_ILM,
          // On the place's own ground, as it is fought.
          op.field.ground,
        ),
      );
    }
  }
  roadSetup.level = undefined;
  return out;
}

/**
 * Whole runs through each Old Place: its fights one after another, on its own ground, with no rest between
 * (health and mana carry, as in the game), by a company `under` levels below the place. A run won is every fight won.
 */
export function benchOldRuns(runs = 24, under = 0): SimResult[] {
  const out: SimResult[] = [];
  const keep = JSON.stringify(inv);
  for (const op of Object.values(OLD_PLACES)) {
    const level = op.level - under;
    let wins = 0;
    let left = 0;
    let rounds = 0;
    let crash: string | undefined;
    for (let i = 0; i < runs; i++) {
      oldRun.carry = new Map();
      let won = true;
      for (const [k, f] of op.fights.entries()) {
        roadSetup.foes = [...f.foes];
        roadSetup.lead = '';
        roadSetup.place = 'THE BENCH';
        roadSetup.names = undefined;
        roadSetup.level = op.level;
        partyLevel.at = level;
        const b = new Battle(0x01d + i * 7919 + k * 131, 'road', WITH_ILM);
        partyLevel.at = 0;
        b.setGround(op.field.ground);
        applyRun(b);
        try {
          play(b);
        } catch (e) {
          crash ??= (e as Error).message;
        }
        rounds += b.round;
        if (b.outcome !== 'win') {
          won = false;
          break;
        }
        keepRun(b);
      }
      if (won) {
        wins++;
        const c = [...(oldRun.carry?.values() ?? [])];
        left += c.reduce((s, x) => s + x.hp, 0) / Math.max(1, c.length);
      }
      Object.assign(inv, JSON.parse(keep));
    }
    oldRun.carry = null;
    roadSetup.level = undefined;
    out.push({ label: `${op.id}@${level}`, win: +(wins / runs).toFixed(2), rounds: +(rounds / runs).toFixed(1), left: +(wins ? left / wins : 0).toFixed(2), fallen: 0, foeLeft: 0, crash } as SimResult);
  }
  return out;
}

/** Each boss, by a party at the level it should be by that act, as the codex rehearses it. */
export function benchBosses(runs = 16, only?: string[]): SimResult[] {
  return BOSS_ORDER.filter((b) => !['warden', 'vespera1', 'vespera2'].includes(b.id) && (!only || only.includes(b.id))).map((d) =>
    bench(
      d.id,
      'boss',
      () => {
        bossSetup.id = d.id; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false;
        bossSetup.back = 'codex';
      },
      BOSS_AT[d.id] ?? ACT_LEVEL[d.act],
      runs,
      d.act >= 2 ? WITH_ILM : undefined,
    ),
  );
}

/** The story's own fights of Act I, as written. */
export function benchStory(runs = 16): SimResult[] {
  // The levels a company has as each begins, counted from the experience of the fights before it
  // (Chapter 1's pair, the Steps, the Row, the Wick-mother, the two on the climb).
  const at: Record<string, number> = { ferry: 2, row: 2, oil: 3, court: 5 };
  const street = (foes: string[]): (() => void) => () => {
    belowSetup.foes = foes;
  };
  return [
    // Chapter 1: two Smoothfaces, the three who woke.
    bench('wake', 'wake', street(['smoothface', 'smoothface']), 1, runs),
    ...(['ferry', 'row', 'oil'] as EncounterId[]).map((enc) => bench(enc, enc, () => undefined, at[enc], runs)),
    // Chapter 5: the climb, then the Hour-Keeper at the bell.
    bench('clock:gears', 'clock', street(['sentry', 'sentry']), 5, runs),
    bench('clock:escapement', 'clock', street(['sentry', 'lampmoth']), 5, runs),
    bench('clock:hourkeeper', 'boss', () => {
      bossSetup.id = 'hourkeeper'; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false;
      bossSetup.back = 'walk';
    }, 5, runs),
    bench('court', 'court', () => undefined, at.court, runs),
  ];
}

import type { EncounterId, HeroKey } from './data';
import { ACT_ONE_ROSTER, Battle, COMPANY_ROSTER, applyRun, belowSetup, bossSetup, keepRun, oldRun, partyLevel, roadSetup, seaCompany } from './game';
import { ACT_LEVEL, BOSS_AT, REGION_LEVEL, TIER_LEVEL, TOMES, seaLevel } from './levels';
import { OLD_PLACES } from './oldplaces';
import type { Hazard } from './tactics';
import { KIN } from './kin';
import { BOSSES, BOSS_ORDER } from './bosses';
import { ledgerSnapshot, restoreLedger } from './ledger';
import { gaps, inv } from './shop';
import { hazardFor } from './tactics';
import { ENCOUNTER_PLACE, PLACES, cellAt } from './world';
import { ERRANDS } from './journey';
import { UNDER_LEVEL, UNDER_PACKS, WATERS, cellsOf, packsFor } from './waters';
import { PLAIN, PLAYERS, forgetFight, playOut } from './players';
import type { Player } from './players';

export { plainTurn, simPlayer } from './players';

/**
 * The balance bench: fights played out in an instant, many times over, by each of the bench's players
 * (players.ts: someone who only presses Attack, someone careless, someone plain and sensible, and someone
 * who uses everything the company has), so each fight can be measured against the party at the strength
 * it would have when it meets it, and against how well it is played.
 */

export interface SimResult {
  label: string;
  /** Who played it (players.ts). */
  player?: string;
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

/**
 * After the water at the end of Act I, Ilm fights too: the bench plays later fights with him in the
 * front three (Sera, Bryn, Ilm; Linnet and Odalys waiting), the way a player who has him uses him.
 */
export const WITH_ILM: HeroKey[] = ['sera', 'bryn', 'ilm', 'linnet', 'odalys'];

/** Many fights against one line-up at one strength. */
export function bench(label: string, encounter: EncounterId, setup: () => void, level: number, runs = 24, roster?: HeroKey[], ground?: Hazard | null, who: Player = PLAIN): SimResult {
  const keep = JSON.stringify(inv);
  // The smart player knows the fight a little before the counted attempts begin: a few goes at it first, not counted.
  forgetFight();
  const warm = who.id.startsWith('smart') ? 8 : 0;
  const ledger = ledgerSnapshot();
  let wins = 0;
  let rounds = 0;
  let left = 0;
  let fallen = 0;
  let foeLeft = 0;
  let crash: string | undefined;
  for (let i = -warm; i < runs; i++) {
    setup();
    partyLevel.at = level;
    const b = new Battle(0x5eed + i * 7919, encounter, roster);
    partyLevel.at = 0;
    if (ground) b.setGround(ground);
    try {
      playOut(b, who, 0x51a7 + i * 104729);
    } catch (e) {
      crash ??= `${(e as Error).message} @ ${((e as Error).stack ?? '').split('\n').slice(1, 4).map((l) => l.trim()).join(' < ')} [round ${b.round}, log: ${b.log.slice(-3).map((l) => l.text).join(' / ')}]`;
    }
    if (i < 0) {
      Object.assign(inv, JSON.parse(keep));
      restoreLedger(ledger);
      continue;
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
  return { label, player: who.id, runs, win: r(wins / runs), rounds: r(rounds / runs), left: r(wins ? left / wins : 0), fallen: r(wins ? fallen / wins : 0), foeLeft: r(runs - wins ? foeLeft / (runs - wins) : 0), crash };
}

/** Each creature, met as a pair on the road, by a party at that creature's own level. */
export function benchCreatures(runs = 24, only?: string[], who: Player = PLAIN): SimResult[] {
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
        undefined,
        who,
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
export function benchOldRuns(runs = 24, under = 0, who: Player = PLAIN, only?: string): SimResult[] {
  const out: SimResult[] = [];
  const keep = JSON.stringify(inv);
  for (const op of Object.values(OLD_PLACES)) {
    if (only && op.id !== only) continue;
    forgetFight();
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
          playOut(b, who, 0x01d + i * 104729 + k * 31);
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
    out.push({ label: `${op.id}@${level}`, player: who.id, runs, win: +(wins / runs).toFixed(2), rounds: +(rounds / runs).toFixed(1), left: +(wins ? left / wins : 0).toFixed(2), fallen: 0, foeLeft: 0, crash } as SimResult);
  }
  return out;
}

/** Each boss, by a party at the level it should be by that act, as the codex rehearses it. */
export function benchBosses(runs = 16, only?: string[], who: Player = PLAIN): SimResult[] {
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
      undefined,
      who,
    ),
  );
}

/** The story's own fights of Act I, as written. */
export function benchStory(runs = 16, who: Player = PLAIN, only?: string): SimResult[] {
  // The levels a company has as each begins, counted from the experience of the fights before it
  // (Chapter 1's pair, the Steps, the Row, the Wick-mother, the two on the climb).
  const at: Record<string, number> = { ferry: 2, row: 2, oil: 3, court: 5 };
  const street = (foes: string[]): (() => void) => () => {
    belowSetup.foes = foes;
  };
  const list: Array<[string, EncounterId, () => void, number]> = [
    // Chapter 1: two Smoothfaces, the three who woke.
    ['wake', 'wake', street(['smoothface', 'smoothface']), 1],
    ['ferry', 'ferry', () => undefined, at.ferry],
    ['row', 'row', () => undefined, at.row],
    ['oil', 'oil', () => undefined, at.oil],
    // Chapter 5: the climb, then the Hour-Keeper at the bell.
    ['clock:gears', 'clock', street(['sentry', 'sentry']), 5],
    ['clock:escapement', 'clock', street(['sentry', 'lampmoth']), 5],
    ['clock:hourkeeper', 'boss', () => {
      bossSetup.id = 'hourkeeper'; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false;
      bossSetup.back = 'walk';
    }, 5],
    ['court', 'court', () => undefined, at.court],
  ];
  return list.filter(([label]) => !only || only === label).map(([label, enc, setup, level]) => bench(label, enc, setup, level, runs, undefined, undefined, who));
}


// ------------------------------------------------------------------ every fight in the game

/**
 * One fight the game can put in front of a player, as it is met: its foes at their level, the company that
 * would be there in that order, and the ground it is fought on.
 */
export interface Fight {
  id: string;
  /**
   * pair: each creature, two of it, at its tier. road: every pack a country's road can roll (one to three of what
   * lives there). chapter: a chapter's own set fights. old: an Old Place's fights; oldrun: a whole run through one.
   * story: Act I as written. boss: a boss as its chapter has it. sea: Act III's fights, for every company that can
   * have been found by then. water: what comes up out of the sea to the lantern (waters.ts), and what waits in the
   * drowned Under-Vell, for the companies that can be aboard. rehearsal: a boss as the codex rehearses it.
   */
  group: 'pair' | 'road' | 'chapter' | 'old' | 'oldrun' | 'story' | 'boss' | 'sea' | 'water' | 'rehearsal' | 'drill';
  level: number;
  foes: string[];
  /** A boss, or a fight with one in it. */
  boss?: boolean;
  /** Ended by a name by design, whatever else is done (the Wick-mother, the voices, Hesk asking). */
  named?: boolean;
  play(who: Player, runs: number): SimResult;
}

const calm = { rain: 0, fog: 0 };

/** The ground a place is fought on in calm weather, as main.ts works it out. */
function groundAt(place: string, act: number): Hazard | null {
  const p = PLACES[place];
  if (!p) return null;
  const c = cellAt(p.x, p.y, act);
  return hazardFor(c.terrain, c.landmark, calm, act);
}

const onRoad = (foes: string[], level?: number, names?: string[]): (() => void) => () => {
  roadSetup.foes = foes;
  roadSetup.lead = '';
  roadSetup.place = 'THE BENCH';
  roadSetup.names = names;
  roadSetup.level = level;
};

/** What comes up out of a water, for whoever is aboard. */
const afloat = (foes: string[], level: number, co: HeroKey[]): (() => void) => () => {
  onRoad(foes, level)();
  roadSetup.company = co.length;
  roadSetup.who = co.join('+');
};

const inStreet = (foes: string[], level?: number, company?: () => number, ally?: 'vespera' | 'wren', who?: HeroKey[]): (() => void) => () => {
  belowSetup.foes = foes;
  belowSetup.level = level;
  belowSetup.company = company?.();
  belowSetup.who = who?.join('+');
  belowSetup.ally = ally;
  belowSetup.names = undefined;
};

const atBoss = (id: string, o: { level?: number; company?: () => number; who?: HeroKey[]; asking?: boolean; ally?: 'wren' | 'vespera'; told?: string[] } = {}): (() => void) => () => {
  bossSetup.id = id;
  bossSetup.back = 'walk';
  bossSetup.level = o.level;
  bossSetup.company = o.company?.();
  bossSetup.who = o.who?.join('+');
  bossSetup.asking = !!o.asking;
  bossSetup.told = o.told;
  belowSetup.ally = o.ally;
};

function tidy(): void {
  roadSetup.level = undefined;
  roadSetup.company = undefined;
  roadSetup.who = undefined;
  roadSetup.names = undefined;
  belowSetup.level = undefined;
  belowSetup.company = undefined;
  belowSetup.who = undefined;
  belowSetup.ally = undefined;
  bossSetup.level = undefined;
  bossSetup.company = undefined;
  bossSetup.asking = false;
  bossSetup.who = undefined;
  bossSetup.told = undefined;
  bossSetup.back = 'codex';
}

/** Every way of choosing one to `most` things from a list, order not counting. */
function packs(pool: string[], most: number): string[][] {
  const out: string[][] = [];
  const go = (from: number, have: string[]): void => {
    if (have.length) out.push(have);
    if (have.length >= most) return;
    for (let i = from; i < pool.length; i++) go(i, [...have, pool[i]]);
  };
  go(0, []);
  return out;
}

/** Who walks each country's road, in the order they stand (main.ts rosterNow). */
const ON_ROAD: Record<string, HeroKey[]> = {
  vell: ACT_ONE_ROSTER,
  reedways: COMPANY_ROSTER,
  wilds: COMPANY_ROSTER,
  downs: COMPANY_ROSTER,
  saltmere: COMPANY_ROSTER,
  orchard: COMPANY_ROSTER,
  quire: [...COMPANY_ROSTER, 'wren'],
  bellwold: ['sera', 'tollen', 'bryn', 'linnet', 'odalys', 'ilm', 'wren'],
};

/** The islands of Act III, who is found on each, and what is fought there. */
const ISLANDS: Array<{ id: string; finds: HeroKey[] }> = [
  { id: 'kiln', finds: ['odalys'] },
  { id: 'registry', finds: ['linnet', 'ilm'] },
  { id: 'reef', finds: ['wren'] },
  { id: 'shards', finds: ['tollen'] },
];

const SEA_ORDER: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];

/** A fight of the sea, with what Sera has lost by then (skills, and the Lantern's cap) for as long as it is played. */
function atSea<T>(done: number, f: () => T): T {
  const was = { ...gaps };
  const light = inv.light;
  gaps.skills = done >= 3 ? 0 : done >= 1 ? 1 : 2;
  gaps.cap = 50 + 10 * done;
  inv.light = Math.min(inv.light, gaps.cap);
  try {
    return f();
  } finally {
    Object.assign(gaps, was);
    inv.light = light;
  }
}

/**
 * Every company that can be aboard the Quiet, and how many islands it has been to: Sera with any of the four found
 * (Tollen perhaps gone again), Bryn once three are, and after the Choir nobody's Ilm; less whoever took an offer.
 */
export function crews(): Array<{ co: HeroKey[]; done: number }> {
  const out = new Map<string, { co: HeroKey[]; done: number }>();
  const put = (keys: HeroKey[], done: number): void => {
    const co = SEA_ORDER.filter((k) => keys.includes(k));
    if (!out.has(co.join('+'))) out.set(co.join('+'), { co, done });
  };
  for (let mask = 0; mask < 1 << ISLANDS.length; mask++) {
    const found = ISLANDS.filter((_, i) => mask & (1 << i));
    const keys: HeroKey[] = ['sera', ...found.flatMap((o) => o.finds)];
    put(keys, found.length);
    if (found.length >= 3) put([...keys, 'bryn'], found.length);
  }
  for (let mask = 0; mask < 8; mask++) {
    const gone = (['odalys', 'ilm', 'tollen'] as HeroKey[]).filter((_, i) => mask & (1 << i));
    put(SEA_ORDER.filter((k) => !gone.includes(k)), ISLANDS.length);
  }
  return [...out.values()];
}

let listed: Fight[] | null = null;

/** Every fight in the game, as the bench plays it. */
export function fights(): Fight[] {
  if (listed) return listed;
  const out: Fight[] = [];
  const add = (id: string, group: Fight['group'], level: number, foes: string[], enc: EncounterId, setup: () => void, roster: HeroKey[] | undefined, ground: Hazard | null, extra: Partial<Fight> = {}, done = -1): void => {
    out.push({
      id,
      group,
      level,
      foes,
      ...extra,
      play: (who, runs) => {
        const go = (): SimResult => bench(id, enc, setup, level, runs, roster, ground, who);
        const r = done >= 0 ? atSea(done, go) : go();
        tidy();
        return r;
      },
    });
  };

  // Each creature that is met at its tier's level (in Vell, below it, and out past the river's mouth), two of it.
  // The creatures of Act II's countries are always met at their country's level: they are in the road's packs below.
  for (const k of Object.values(KIN)) if (!k.regions.every((r) => REGION_LEVEL[r])) add(`pair:${k.id}`, 'pair', TIER_LEVEL[k.tier], [k.id, k.id], 'road', onRoad([k.id, k.id]), k.tier >= 2 ? COMPANY_ROSTER : ACT_ONE_ROSTER, null);

  // Every pack a road can roll: one to three of what lives in the country, at the country's level.
  for (const [region, roster] of Object.entries(ON_ROAD)) {
    const pool = Object.values(KIN).filter((k) => k.regions.includes(region as never) && k.tier < 4).map((k) => k.id);
    if (region === 'vell') pool.push('wickman', 'sentry');
    const level = REGION_LEVEL[region] ?? TIER_LEVEL[1];
    for (const foes of packs(pool, pool.length > 2 ? 3 : 2)) add(`road:${region}:${foes.join('+')}`, 'road', level, foes, 'road', onRoad(foes, REGION_LEVEL[region]), roster, null);
  }
  // The errands' own fights, where the road sends you.
  for (const e of ERRANDS) {
    if (!e.fight) continue;
    const region = e.regions.find((r) => REGION_LEVEL[r]) ?? 'vell';
    add(`errand:${e.id}`, 'road', REGION_LEVEL[region] ?? TIER_LEVEL[1], e.fight.foes, 'road', onRoad(e.fight.foes, REGION_LEVEL[region], e.fight.names), ON_ROAD[region], null, { named: !!e.fight.names });
  }

  // Act I as written.
  for (const label of ['wake', 'ferry', 'row', 'oil', 'clock:gears', 'clock:escapement', 'clock:hourkeeper', 'court']) {
    out.push({ id: `story:${label}`, group: 'story', level: label === 'wake' ? 1 : label === 'court' || label.startsWith('clock') ? 5 : label === 'oil' ? 3 : 2, foes: [label], boss: ['oil', 'clock:hourkeeper', 'court'].includes(label), named: label === 'oil', play: (who, runs) => benchStory(runs, who, label)[0] });
  }
  // Below Vell.
  add('chapter:under:wickman+echo', 'chapter', 3, ['wickman', 'echo'], 'under', inStreet(['wickman', 'echo']), ACT_ONE_ROSTER, null);
  // The halls of Old Lethe, found in Act II: the Kept stand at their own tier's level.
  add('chapter:hall:kept+kept', 'chapter', TIER_LEVEL[2], ['kept', 'kept'], 'guild', inStreet(['kept', 'kept']), COMPANY_ROSTER, null);
  add('chapter:hall:kept+kept+kept', 'chapter', TIER_LEVEL[2], ['kept', 'kept', 'kept'], 'guild', inStreet(['kept', 'kept', 'kept']), COMPANY_ROSTER, null);

  // Act II's chapters: each one's own fights, in its own country, by who is there.
  const quireCo: HeroKey[] = ['bryn', 'linnet', 'odalys', 'ilm', 'wren'];
  const chapter = (enc: EncounterId, region: string, foes: string[], roster: HeroKey[], level = REGION_LEVEL[region], ally?: 'vespera'): void =>
    add(`chapter:${region}:${foes.join('+')}${ally ? ':vespera' : ''}`, 'chapter', level, foes, enc, inStreet(foes, level, undefined, ally), roster, groundAt(ENCOUNTER_PLACE[enc] ?? 'steps', 1));
  chapter('downs', 'downs', ['nameburnt', 'nameburnt'], COMPANY_ROSTER);
  chapter('downs', 'downs', ['nameburnt', 'nameburnt', 'nameburnt'], COMPANY_ROSTER);
  chapter('downs', 'downs', ['ashhound', 'ashhound'], COMPANY_ROSTER);
  chapter('salt', 'saltmere', ['saltwight', 'saltwight'], COMPANY_ROSTER);
  chapter('salt', 'saltmere', ['brined', 'brineeel', 'brined'], COMPANY_ROSTER);
  chapter('salt', 'saltmere', ['saltcrab', 'saltcrab'], COMPANY_ROSTER);
  chapter('glass', 'orchard', ['shardling', 'shardling'], COMPANY_ROSTER);
  chapter('glass', 'orchard', ['grafted', 'grafted'], COMPANY_ROSTER);
  chapter('glass', 'orchard', ['grafted', 'shardling', 'grafted'], [...COMPANY_ROSTER, 'wren']);
  chapter('glass', 'orchard', ['echo', 'pruner', 'echo'], [...COMPANY_ROSTER, 'wren']);
  chapter('quire', 'quire', ['shelfgolem', 'shelfgolem'], quireCo);
  chapter('quire', 'quire', ['inkscribe', 'inkscribe', 'inkscribe'], quireCo);
  chapter('quire', 'quire', ['marginghost', 'indexcrawler'], quireCo);
  chapter('bell', 'bellwold', ['thedeaf', 'thedeaf'], ON_ROAD.bellwold);
  chapter('bell', 'bellwold', ['clapperhound', 'clapperhound'], ON_ROAD.bellwold);
  chapter('bell', 'bellwold', ['belfrybat', 'belfrybat'], ON_ROAD.bellwold);
  chapter('bell', 'bellwold', ['belfrybat', 'weightgolem'], ON_ROAD.bellwold);
  chapter('bell', 'bellwold', ['inkscribe', 'inkscribe', 'inkscribe'], ON_ROAD.bellwold, REGION_LEVEL.bellwold + 1, 'vespera');

  // The Old Places: each fight on its own ground, and a whole run through with no rest between.
  for (const op of Object.values(OLD_PLACES)) {
    op.fights.forEach((f, i) => add(`old:${op.id}:${i + 1}:${f.foes.join('+')}`, 'old', op.level, f.foes, 'road', onRoad([...f.foes], op.level), WITH_ILM, op.field.ground));
    out.push({ id: `oldrun:${op.id}`, group: 'oldrun', level: op.level, foes: op.fights.flatMap((f) => f.foes), play: (who, runs) => benchOldRuns(runs, 0, who, op.id)[0] });
  }

  // Act II's bosses where they are met, by who is there.
  add('boss:hesk', 'boss', BOSS_AT.hesk, ['hesk'], 'boss', atBoss('hesk'), COMPANY_ROSTER, groundAt('greatkiln', 1), { boss: true });
  add('boss:censor', 'boss', BOSS_AT.censor, ['censor'], 'boss', atBoss('censor'), [...COMPANY_ROSTER, 'wren'], groundAt('stacks', 1), { boss: true });
  add('boss:concordance', 'boss', BOSS_AT.concordance, ['concordance'], 'boss', atBoss('concordance'), ON_ROAD.bellwold, groundAt('everbell', 1), { boss: true });
  // Act IV's bosses have no chapters yet: they are met only as rehearsals, below.

  // Act III: each island's fights for every company that can have been found before it.
  for (const isle of ISLANDS) {
    const others = ISLANDS.filter((o) => o !== isle);
    for (let mask = 0; mask < 1 << others.length; mask++) {
      const before = others.filter((_, i) => mask & (1 << i));
      const done = before.length;
      const level = seaLevel(done);
      const found = before.flatMap((o) => o.finds);
      const co = SEA_ORDER.filter((k) => k === 'sera' || found.includes(k));
      const tag = `${done}:${co.join('+')}`;
      if (isle.id === 'kiln') {
        add(`sea:kiln:smokewife+embercrow@${tag}`, 'sea', level, ['smokewife', 'embercrow'], 'bell', inStreet(['smokewife', 'embercrow'], level, () => seaCompany(co), undefined, co), co, 'kiln', {}, done);
        // Odalys comes down to the Kiln beside them, and counts half.
        const withO = SEA_ORDER.filter((k) => co.includes(k) || k === 'odalys');
        add(`sea:kiln:overfedkiln@${tag}`, 'sea', level, ['overfedkiln'], 'boss', atBoss('overfedkiln', { level, company: () => seaCompany(withO) - 0.5, who: withO }), withO, 'kiln', { boss: true }, done);
        add(`sea:kiln:hesk2 asking@${tag}`, 'sea', level, ['hesk2'], 'boss', atBoss('hesk2', { level, company: () => seaCompany(withO), who: withO, asking: true }), withO, null, { boss: true, named: true }, done);
        // Afterwards, the raiders who come for what she carries: Odalys is aboard by then.
        add(`sea:kiln after:nameburnt+nameburnt@${tag}`, 'sea', seaLevel(done + 1), ['nameburnt', 'nameburnt'], 'bell', inStreet(['nameburnt', 'nameburnt'], seaLevel(done + 1), () => seaCompany(withO), undefined, withO), withO, null, {}, done + 1);
      } else if (isle.id === 'registry') {
        add(`sea:registry:register@${tag}`, 'sea', level, ['register'], 'boss', atBoss('register', { level, company: () => seaCompany(co), who: co }), co, groundAt('quire', 3), { boss: true }, done);
      } else if (isle.id === 'reef') {
        add(`sea:reef:overgraft@${tag}`, 'sea', level, ['overgraft'], 'boss', atBoss('overgraft', { level, company: () => seaCompany(co), who: co, ally: 'wren' }), co, groundAt('motherpane', 3), { boss: true }, done);
      } else {
        add(`sea:shards:sentrychoir@${tag}`, 'sea', level, ['sentrychoir'], 'boss', atBoss('sentrychoir', { level, company: () => seaCompany(co), who: co }), co, groundAt('everbell', 3), { boss: true }, done);
      }
    }
  }

  // Chapter 20, Saltmere's island: what comes in with the tide, for every company of three or four reunions. Bryn
  // is in it from the doors.
  for (let mask = 0; mask < 1 << ISLANDS.length; mask++) {
    const before = ISLANDS.filter((_, i) => mask & (1 << i));
    if (before.length < 3) continue;
    const found = before.flatMap((o) => o.finds);
    const co = SEA_ORDER.filter((k) => k === 'sera' || k === 'bryn' || found.includes(k));
    const level = seaLevel(before.length);
    const foes = ['saltwight', 'saltwight', 'saltcrab'];
    add(`sea:saltmere:${foes.join('+')}@${before.length}:${co.join('+')}`, 'sea', level, foes, 'bell', inStreet(foes, level, () => seaCompany(co), undefined, co), co, groundAt('saltmere', 3), {}, before.length);
  }

  // Chapter 22, the Drowned Choir: everyone found, less whoever took an offer (Odalys, Ilm, Tollen), at the sea's
  // full level. Ilm is still with them until the rose window.
  for (let mask = 0; mask < 8; mask++) {
    const gone = (['odalys', 'ilm', 'tollen'] as HeroKey[]).filter((_, i) => mask & (1 << i));
    const co = SEA_ORDER.filter((k) => !gone.includes(k));
    const level = seaLevel(ISLANDS.length);
    const tag = `${ISLANDS.length}:${co.join('+')}`;
    for (const foes of [['drowned', 'drowned', 'drowned'], ['echo', 'drowned', 'drowned'], ['vespera2']]) {
      add(`sea:choir:${foes.join('+')}@${tag}`, 'sea', level, foes, 'bell', inStreet(foes, level, () => seaCompany(co), undefined, co), co, groundAt('choir', 4), foes[0] === 'vespera2' ? { boss: true } : {}, ISLANDS.length);
    }
    add(`sea:choir:voices@${tag}`, 'sea', level, ['voices'], 'boss', atBoss('voices', { level, company: () => seaCompany(co), who: co }), co, groundAt('choir', 4), { boss: true, named: true }, ISLANDS.length);
  }

  // Chapter 23, the Ink Sea: Ilm is gone by now, one way or the other; Vespera fights beside whoever is left.
  for (let mask = 0; mask < 4; mask++) {
    const gone = (['odalys', 'tollen'] as HeroKey[]).filter((_, i) => mask & (1 << i));
    const co = SEA_ORDER.filter((k) => k !== 'ilm' && !gone.includes(k));
    const level = seaLevel(ISLANDS.length) + 2;
    const tag = `${ISLANDS.length}:${co.join('+')}`;
    for (const foes of [['letterkin', 'letterkin'], ['brood', 'brood', 'letterkin']]) {
      add(`sea:inksea:${foes.join('+')}@${tag}`, 'sea', level, foes, 'bell', inStreet(foes, level, () => seaCompany(co), 'vespera', co), co, groundAt('inksea', 4), {}, ISLANDS.length);
    }
    add(`sea:inksea:leviathan@${tag}`, 'sea', level, ['leviathan'], 'boss', atBoss('leviathan', { level, company: () => seaCompany(co), who: co, ally: 'vespera', told: ['ilm:last'] }), co, groundAt('inksea', 4), { boss: true }, ISLANDS.length);
  }

  // Chapter 24, the Sea's Edge: the Everkept, for every company that can reach it, Vespera beside them.
  for (let mask = 0; mask < 4; mask++) {
    const gone = (['odalys', 'tollen'] as HeroKey[]).filter((_, i) => mask & (1 << i));
    const co = SEA_ORDER.filter((k) => k !== 'ilm' && !gone.includes(k));
    const level = seaLevel(ISLANDS.length) + 4;
    add(`sea:edge:everkept@${ISLANDS.length}:${co.join('+')}`, 'sea', level, ['everkept'], 'boss', atBoss('everkept', { level, company: () => seaCompany(co), who: co, ally: 'vespera' }), co, groundAt('edge', 4), { boss: true }, ISLANDS.length);
  }

  // The First Name (side story after Chapter 23): a superboss, met at level 90 and judged there (bands.py SUPER);
  // the same fight at 80 and 99 is played too, to see the climb to it, and judged only for crashes.
  for (let mask = 0; mask < 4; mask++) {
    const gone = (['odalys', 'tollen'] as HeroKey[]).filter((_, i) => mask & (1 << i));
    const co = SEA_ORDER.filter((k) => k !== 'ilm' && !gone.includes(k));
    for (const level of [80, 90, 99]) {
      add(`sea:first:firstname@${level}:${co.join('+')}`, 'sea', level, ['firstname'], 'boss', atBoss('firstname', { level, company: () => seaCompany(co), who: co, ally: 'vespera' }), co, groundAt('inksea', 4), { boss: true }, ISLANDS.length);
    }
  }

  // The waters: what comes up to the lantern, every pack of every water, for every company that can be aboard and is
  // the size to meet it, at the water's own level.
  const aboard = crews();
  for (const w of Object.values(WATERS)) {
    // On the ground most of it is: open water, or the shallows over something.
    const cells = cellsOf(w.id).map(([x, y]) => cellAt(x, y, 3));
    const shallow = cells.filter((k) => k.terrain === 'shallows');
    const c = shallow.length * 2 >= cells.length ? shallow[0] : cells.find((k) => k.terrain === 'sea')!;
    for (const { co, done } of aboard) {
      for (const foes of packsFor(w, co.length)) add(`water:${w.id}:${foes.join('+')}@${done}:${co.join('+')}`, 'water', w.level, foes, 'road', afloat(foes, w.level, co), co, hazardFor(c.terrain, c.landmark, calm, 3), {}, done);
    }
  }
  // And under Vell, drowned.
  for (const { co, done } of aboard) {
    const packs = UNDER_PACKS.filter((p) => (co.length <= 1 ? p.length === 1 : co.length <= 3 ? p.length <= 2 : p.length >= 2));
    const level = UNDER_LEVEL;
    for (const foes of packs) add(`water:under:${foes.join('+')}@${done}:${co.join('+')}`, 'water', level, foes, 'under', inStreet(foes, level, () => co.length, undefined, co), co, 'drowned', {}, done);
  }

  // Every boss as the codex rehearses it: the company its chapter had (the four of Act I, or the five), at the level
  // the boss stands at there, on its own ground.
  for (const d of BOSS_ORDER) {
    if (['warden', 'vespera1', 'vespera2'].includes(d.id)) continue;
    const level = BOSS_AT[d.id] ?? ACT_LEVEL[d.act];
    const place = BOSSES[d.id].place;
    out.push({
      id: `rehearsal:${d.id}`,
      group: 'rehearsal',
      level,
      foes: [d.id],
      boss: true,
      named: ['wickmother', 'voices'].includes(d.id),
      play: (who, runs) => {
        const r = bench(`rehearsal:${d.id}`, 'boss', () => {
          bossSetup.id = d.id; bossSetup.level = undefined; bossSetup.company = undefined; bossSetup.asking = false;
          bossSetup.back = 'codex';
        }, level, runs, d.act >= 2 ? COMPANY_ROSTER : ACT_ONE_ROSTER, groundAt(place, d.act >= 3 ? 3 : 1), who);
        tidy();
        return r;
      },
    });
  }
  // The drill: all seven at a level where everything has been learned, against the last boss and against a pack.
  // It is not a fight the story has; it is there so that every move in the game can be made on the bench.
  const all: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];
  const turns: HeroKey[][] = [all, ['linnet', 'odalys', 'ilm', 'wren', 'tollen', 'sera', 'bryn'], ['wren', 'tollen', 'bryn', 'sera', 'linnet', 'odalys', 'ilm']];
  turns.forEach((roster, i) => {
    add(`drill:everkept:${i + 1}`, 'drill', 90, ['everkept'], 'boss', atBoss('everkept'), roster, null, { boss: true });
    add(`drill:pack:${i + 1}`, 'drill', 90, ['unwritten', 'drowned', 'letterkin'], 'road', onRoad(['unwritten', 'drowned', 'letterkin'], 90), roster, null);
  });
  listed = out;
  return out;
}

/** The pack of someone who has shopped and read everything: every tome learned by the first who can, and plenty of each thing to drink. */
function fullKit(): void {
  for (const t of TOMES) {
    const who = t.who.find((k) => !inv.spells[k].includes(t.id));
    if (who) inv.spells[who].push(t.id);
  }
  for (const id of ['tonic', 'ether', 'salt', 'draught', 'oil']) inv.items[id] = 6;
}

/**
 * Fights by id, played by the named players. `kit: 'full'` plays them with every tome learned and a full pack,
 * so every move there is can be made (it is how the every-move player goes in).
 */
export function arena(ids: string[], players: string[], runs: number, kit: 'bare' | 'full' = 'bare'): SimResult[] {
  const all = fights();
  const out: SimResult[] = [];
  const keep = JSON.stringify(inv);
  if (kit === 'full') fullKit();
  try {
    for (const id of ids) {
      const f = all.find((x) => x.id === id);
      if (!f) continue;
      for (const p of players) {
        const who = PLAYERS[p];
        if (!who) continue;
        out.push({ ...f.play(who, runs), label: id, player: p });
      }
    }
  } finally {
    Object.assign(inv, JSON.parse(keep));
  }
  return out;
}

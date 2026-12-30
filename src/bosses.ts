import { lookOf } from './looks';
import { FOES } from './data';
import type { Element, Skill, StatusKind } from './data';
import type { DeathKind } from './fine';
import type { Action, Battle, FxEvent, Unit } from './game';
import { NAMES } from './ledger';
import { toScript } from './render';

/**
 * The bosses: the sixteen fights the story turns on. The Choir Warden and Vespera's two forms are
 * drawn and run elsewhere; the other thirteen live here, each with its own body (src/lit), its own way of
 * fighting, and its own way of ending (several can be ended by a name instead of a blow).
 */

/** What a boss can do to the fight, handed to it by the battle. */
export interface BossApi {
  b: Battle;
  /** `noise`: there are quotation marks in it, but nobody is speaking, and the foes need not hold their tongues for it. */
  log(text: string, tone?: 'ink' | 'gold' | 'ember' | 'lilac' | 'sage' | 'dust' | 'frost', noise?: boolean): void;
  emit(ev: FxEvent): void;
  rng(): number;
  hit(actor: Unit, target: Unit, base: number, element: Element, physical: boolean): void;
  heal(target: Unit, amount: number): void;
  unmake(t: Unit): void;
  kill(u: Unit): void;
  /** Let a foe go, given back by name; `as` is the name it goes by, if not its own. */
  /** `named` false: it goes without its own name having been said. */
  release(u: Unit, as?: string, named?: boolean): void;
  spawn(id: string, x: number, y: number): Unit | null;
  learn(id: string): void;
  end(text: string): void;
}

export type Pose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen';

export interface BossDef {
  id: string;
  name: string;
  short: string;
  role: string;
  actNo: 1 | 2 | 3 | 4;
  /** The chance a silence takes on it (0 to 1; 0 is never). Left out, a little under half. Each one that takes makes the next less likely. */
  hush?: number;
  /** Where it is fought: a landmark of the world (its battleground), and the line that opens the fight. */
  place: string;
  where: string;
  lead: string;
  /** In cells. */
  w: number;
  h: number;
  stats: [number, number, number, number, number, number];
  aff: Partial<Record<Element, number>>;
  death: DeathKind;
  /** Foes that come with it, by id. */
  adds?: string[];
  /** The plain account, for the codex. */
  tell: string;
  note: string;
  act(api: BossApi, me: Unit): Action;
  start?(api: BossApi, me: Unit): void;
  round?(api: BossApi, me: Unit): void;
  /** A blow landing on it: change what it does, or how much the blow does. Returns the damage to take. */
  struck?(api: BossApi, me: Unit, by: Unit, amount: number, element: Element): number;
  /** It has just fallen, to anything (a blow, a burn, an answered blow, lightning). */
  felled?(api: BossApi, me: Unit): void;
  /** A name said to it: true if it was the right one (and the boss has handled the ending). */
  named?(api: BossApi, me: Unit, id: string, by: Unit): boolean;
  /** A short line for the boss's label: its count, its phase. */
  meter?(me: Unit): string;
}

/** A plain skill the boss uses this turn, built on the spot; specials go in the id. */
export function move(name: string, kind: Skill['kind'], element: Element, power: number, target: Skill['target'], special = 'none', status?: StatusKind, turns?: number): Skill {
  // Its own look (looks.ts), or the plain one of its element.
  const fx = lookOf(`b:${name}`) ? `b:${name}` : element === 'ember' ? 'cinderLance' : element === 'frost' ? 'frostbite' : element === 'storm' ? 'squall' : element === 'radiant' ? 'lumen' : kind === 'phys' ? 'strike' : 'lament';
  return { id: `boss_${special}_${name.replace(/\W/g, '')}`, name, cost: 0, element, target, power, kind, status, turns, desc: '', fx };
}

const foe = (api: BossApi): Unit[] => api.b.living('party');
const any = (api: BossApi): Unit => {
  const l = foe(api);
  const taunt = l.find((u) => u.taunt > 0);
  if (taunt && api.rng() < 0.7) return taunt;
  return l[Math.floor(api.rng() * l.length)];
};
const one = (api: BossApi, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: [any(api)] });
const all = (api: BossApi, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: foe(api) });
const self = (me: Unit, sk: Skill): Action => ({ kind: 'skill', skill: sk, targets: [me] });

function addName(id: string, name: string, where: string, note: string): void {
  if (!NAMES[id]) NAMES[id] = { name, where, tag: name.toUpperCase(), note };
}

addName('aubel', 'Mother Aubel', "Sera's own memory", 'The lampwright who cut half the names on the Row, and Sera’s. Lampwrights never cut their own names, so there is no shade to read it from. Only Sera knows it.');
addName('benedek', 'Benedek Quaire', 'The Tollhouse wall, in the water’s own hand', 'Ottilie Quaire’s son. A flood lifted his name off its page when he was a baby, and she has not been able to picture him since.');
addName('hesk', 'Hesk Fenn', 'Her own asking', 'Odalys’s sister, the Kiln-mother. She asked for her name to be burned into a stone before it went. She wasn’t frightened, and she wanted that known.');
addName('ione', 'Ione Vell', 'The Choir’s roll', 'Vespera’s choir-sister, first voice at the Reading. She sang the names of the drowned.');
addName('mabyn', 'Mabyn Rush', 'The Choir’s roll', 'Second voice at the Reading. She laughed in the loft and was told off for it every year.');
addName('cassia', 'Cassia Thorne', 'The Choir’s roll', 'Third voice. She held the longest notes, and held Vespera’s hand when the fever came.');
addName('vesp_mother', 'Orla Vey', 'The Leviathan', 'Vespera’s mother. A seamstress on the Row who mended the Choir’s veils.');

// ------------------------------------------------------------------ the bosses

const st = (b: Unit): Record<string, number> => {
  const u = b as Unit & { bossState?: Record<string, number> };
  if (!u.bossState) u.bossState = {};
  return u.bossState;
};
export const bossState = st;

export const BOSSES: Record<string, BossDef> = {
  wickmother: {
    id: 'wickmother', hush: 0.6, name: 'The Wick-mother', short: 'WICK-MOTHER', role: 'Mother Aubel, become what she cut', actNo: 1, place: 'market', where: 'The Oil Market',
    lead: 'In the market square, a woman in Aubel’s apron is cutting letters into the air.', w: 30, h: 26, stats: [1303, 51, 20, 58, 22, 18], aff: { radiant: 1.6, ember: 0, umbral: 0.55 }, death: 'melt',
    adds: ['wickman', 'wickman'],
    tell: 'Her crown of wicks drops low before she lights her wick-men; the knife goes back before it cuts.',
    note: 'She lights the wick-men to heal them, and relights the fallen. Radiant hurts her, and every radiant hit makes Sera’s lantern gutter. After three rounds Sera remembers a name no shade carries: say it to her.',
    start(api) {
      api.log('Wax runs between the vats toward her. Every wick-man turns to the woman in the apron.', 'lilac');
    },
    round(api, me) {
      if (api.b.round === 4 && !st(me).known) {
        st(me).known = 1;
        api.learn('aubel');
        api.emit({ kind: 'recalls', unit: me });
        api.log('Sera knows those hands. No lampwright cuts her own name, so there is no shade to read it from. Only Sera has it. (NAME: Aubel)', 'gold');
      }
    },
    act(api, me) {
      const wicks = api.b.foes.filter((f) => f.def.id === 'wickman');
      const down = wicks.find((w) => w.hp <= 0 && !w.gone);
      const hurt = wicks.some((w) => w.hp > 0 && w.hp < w.def.stats.hp * 0.6);
      if ((down || hurt) && api.rng() < 0.5) return self(me, move('Lights the Wicks', 'buff', 'ember', 0, 'self', 'relight'));
      if (api.rng() < 0.35) return all(api, move('Cuts the Air', 'mag', 'umbral', 9, 'foes'));
      return one(api, move('The Knife', 'phys', 'none', 12, 'foe', 'unmake'));
    },
    struck(api, me, by, amount, element) {
      if (element === 'radiant' && by.side === 'party') {
        api.b.oil = Math.max(0, api.b.oil - 6);
        api.log('Sera’s lantern gutters.', 'dust');
      }
      return amount;
    },
    named(api, me, id) {
      if (id !== 'aubel') return false;
      api.log('"Aubel." The knife stops in the air.', 'gold');
      if (api.b.foes.some((w) => w.def.id === 'wickman' && w.hp > 0)) api.log('Behind her, the wick-men go out.', 'gold');
      api.b.saidBack.push(id);
      // Her wick-men go out with her; nobody said their names.
      for (const w of api.b.foes) if (w.def.id === 'wickman' && w.hp > 0) api.release(w, undefined, false);
      api.release(me, 'Aubel');
      return true;
    },
    meter: (me) => (st(me).known ? 'SAY HER NAME' : ''),
  },
  hourkeeper: {
    id: 'hourkeeper', hush: 0.5, name: 'The Hour-Keeper', short: 'HOUR-KEEPER', role: 'A Sentry welded to the great bell', actNo: 1, place: 'clock', where: 'The Clock Tower',
    lead: 'Above the stopped gearworks, a Sentry hangs welded to the great bell. The hands on its face begin to move.', w: 30, h: 25, stats: [907, 68, 26, 22, 22, 14], aff: { storm: 1.6, umbral: 0.55, ember: 0.7 }, death: 'shatter',
    tell: 'It chimes once a turn, and the hand moves round. Every third chime is the hour, and the hour strikes everyone. Count them.',
    note: 'Its attacks come on the chimes. On the first and second it tolls one of you; on the third it strikes the hour across the whole party. Guard on the hour, or turn it with Z as it lands.',
    act(api, me) {
      const s = st(me);
      s.chime = (s.chime ?? 0) + 1;
      api.emit({ kind: 'count', unit: me, amount: s.chime % 3 || 3 });
      if (s.chime % 3 === 0) {
        api.log(`The bell strikes ${['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'][(s.chime / 3 - 1) % 12]}.`, 'ember');
        return all(api, move('The Hour', 'phys', 'storm', 16, 'foes'));
      }
      api.log(`${'Chime. '.repeat(s.chime % 3)}`.trim(), 'dust');
      return api.rng() < 0.4 ? one(api, move('Tolls', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2)) : one(api, move('Swings', 'phys', 'none', 10, 'foe'));
    },
    meter: (me) => `CHIMES ${'|'.repeat((st(me).chime ?? 0) % 3)}${'.'.repeat(2 - ((st(me).chime ?? 0) % 3))}`,
  },
  hesk: {
    id: 'hesk', hush: 0.5, name: 'Hesk Fenn', short: 'HESK', role: 'The Kiln-mother, Odalys’s sister', actNo: 2, place: 'greatkiln', where: 'The Great Kiln',
    lead: 'Hesk Fenn draws a brand out of the Kiln’s mouth. "Let me keep her. Ash doesn’t forget."', w: 26, h: 25, stats: [1998, 58, 26, 58, 28, 24], aff: { frost: 1.5, ember: 0 }, death: 'collapse',
    tell: 'She raises the brand before she feeds the Kiln; she draws back before she strikes.',
    note: 'She feeds the lantern to the Kiln: each time, the oil drains and the flame drops. Odalys hits her twice as hard: her sister is the one person she won’t guard against. When she is low, she steps back into the smoke.',
    start(api) {
      if (api.b.party.some((u) => u.def.id === 'odalys') || api.b.reserve.some((u) => u.def.id === 'odalys')) api.log('Odalys does not look away from her sister.', 'ember');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.3 && api.b.flame > 0) return all(api, move('Feeds the Kiln', 'mag', 'ember', 8, 'foes', 'kiln'));
      if (r < 0.55) return one(api, move('Brand', 'phys', 'ember', 13, 'foe', 'none', 'burn', 3));
      if (r < 0.75) return all(api, move('Ash on the Wind', 'status', 'ember', 0, 'foes', 'none', 'burn', 2));
      return one(api, move('Kiln-hand', 'phys', 'none', 14, 'foe'));
    },
    struck(api, me, by, amount) {
      const m = by.def.id === 'odalys' ? 2 : 1;
      if (me.hp - amount * m <= me.def.stats.hp * 0.25 && !st(me).gone) {
        st(me).gone = 1;
        api.log('Hesk’s arm comes down. She looks round at the smoke.', 'ember');
        api.end('The brand lies in the heather where she dropped it. It is still lit.');
        return 0;
      }
      return amount * m;
    },
  },
  censor: {
    id: 'censor', hush: 0.3, name: 'The Censor', short: 'CENSOR', role: 'A living blot of ink that erases', actNo: 2, place: 'stacks', where: 'The Stacks',
    lead: 'Between the shelves the ink has grown a pair of shears. It looks you over like a page, for mistakes.', w: 32, h: 24, stats: [1949, 61, 28, 85, 32, 22], aff: { ember: 1.4, radiant: 1.4, umbral: 0.4 }, death: 'unravel',
    tell: 'The shears open wide before it cuts a word.',
    note: 'It cuts the party’s commands out of their menus, one by one. Every quarter of its ink you take off gives a word back, and radiant light shows a word again where it was cut.',
    act(api, me) {
      const s = st(me);
      if (api.rng() < 0.45 && api.b.erased.size < 5) return all(api, move('Cuts a Word', 'buff', 'umbral', 0, 'foes', 'erase'));
      if (api.rng() < 0.5) return all(api, move('Blots', 'mag', 'umbral', 10, 'foes'));
      void s;
      return one(api, move('Drowns in Ink', 'mag', 'umbral', 15, 'foe', 'none', 'silence', 1));
    },
    struck(api, me, _by, amount, element) {
      // The quarter it has been brought to is remembered, so a line crossed by a burn or a turned blow still counts.
      const s = st(me);
      const tier = Math.max(0, Math.ceil(((me.hp - amount) / me.def.stats.hp) * 4));
      const crossed = tier < (s.tier ?? 4);
      if (crossed) s.tier = tier;
      if ((crossed || element === 'radiant') && api.b.erased.size) {
        const word = [...api.b.erased][0];
        api.b.erased.delete(word);
        api.log(`The word comes back: ${word.toUpperCase()}.`, 'gold');
      }
      return amount;
    },
    meter: (_me) => '',
  },
  concordance: {
    id: 'concordance', hush: 0.25, name: 'The Concordance', short: 'CONCORDANCE', role: 'Ottilie’s machine, to ring every name at once', actNo: 2, place: 'everbell', where: 'The Ever-Bell',
    lead: 'Under the Ever-Bell, Ottilie’s machine of brass and ink raises its hammers. "No one will ever be forgotten again."', w: 34, h: 25, stats: [1894, 47, 34, 52, 30, 16], aff: { storm: 1.6, frost: 1.2, ember: 0.7 }, death: 'shatter',
    adds: ['inkscribe', 'inkscribe'],
    tell: 'The gauge climbs a tone every turn. At five, it rings every name at once.',
    note: 'It gathers tones toward ringing everything: the more names the party holds, the harder that lands. Every guard in the party dampens it a tone; storm jars a tone loose. It cannot be fully stopped, only made to ring less.',
    act(api, me) {
      const s = st(me);
      s.tones = (s.tones ?? 0) + 1;
      if (s.tones >= 5) {
        s.tones = 0;
        const weight = api.b.namesToSay().length;
        api.log(`It rings every name in the registers at once. You can hear the ones you carry in it.`, 'ember');
        return all(api, move('Every Name at Once', 'mag', 'storm', 18 + weight * 2, 'foes'));
      }
      api.log(`The gauge climbs: ${s.tones} of 5.`, 'dust');
      api.emit({ kind: 'count', unit: me, amount: s.tones });
      return api.rng() < 0.5 ? one(api, move('Hammer', 'phys', 'none', 13, 'foe')) : all(api, move('Ink Spray', 'mag', 'umbral', 8, 'foes'));
    },
    round(api, me) {
      const guards = api.b.party.filter((u) => u.guard && u.hp > 0).length;
      if (guards && (st(me).tones ?? 0) > 0) {
        st(me).tones = Math.max(0, (st(me).tones ?? 0) - guards);
        api.log(`The party leans on the bell. The gauge drops to ${st(me).tones}.`, 'frost');
        api.emit({ kind: 'count', unit: me, amount: st(me).tones, element: 'frost' });
      }
    },
    struck(api, me, _by, amount, element) {
      if (element === 'storm' && (st(me).tones ?? 0) > 0) {
        st(me).tones! -= 1;
        api.log('The storm jars a tone loose.', 'frost');
        api.emit({ kind: 'count', unit: me, amount: st(me).tones, element: 'storm' });
      }
      return amount;
    },
    meter: (me) => `TONES ${'#'.repeat(st(me).tones ?? 0)}${'.'.repeat(5 - (st(me).tones ?? 0))}`,
  },
  overfedkiln: {
    id: 'overfedkiln', hush: 0.4, name: 'The Overfed Kiln', short: 'OVERFED KILN', role: 'A fire fed so many names it grew a shape', actNo: 3, place: 'greatkiln', where: 'The Kiln Island',
    lead: 'The Great Kiln stands up out of its own fire. It shouts the last name it ate.', w: 36, h: 25, stats: [2508, 83, 30, 62, 26, 14], aff: { frost: 1.8, storm: 1.2, ember: -1 }, death: 'collapse',
    tell: 'Its kiln-door mouth opens wide before it swallows.',
    note: 'It swallows: a party member loses a piece of their name and it heals. Every third of it you knock off crumbles away, and what is left is faster. Fire feeds it; frost cracks it.',
    act(api, me) {
      api.emit({ kind: 'shout', unit: me });
      const shouts = ['HALE', 'TOR', 'HOLLIS', 'ADA', 'SEF', 'PIP', 'OSK'];
      api.log(`It shouts: "${shouts[Math.floor(api.rng() * shouts.length)]}!"`, 'ember', true);
      if (api.rng() < 0.35) return one(api, move('Swallows a Name', 'mag', 'ember', 10, 'foe', 'swallow'));
      if (api.rng() < 0.5) return all(api, move('Coughs Ash', 'mag', 'ember', 11, 'foes', 'none', 'burn', 2));
      return one(api, move('Kiln-stamp', 'phys', 'none', 18, 'foe'));
    },
    struck(api, me, _by, amount) {
      // Each third crumbles once, however often it swallows its way back over the line.
      const s = st(me);
      const tier = Math.ceil(((me.hp - amount) / me.def.stats.hp) * 3);
      if (tier > 0 && tier < (s.tier ?? 3)) {
        s.tier = tier;
        s.crumble = 3 - tier;
        api.log('A third of it crumbles away into ash-letters. What is left moves faster.', 'ember');
        me.statuses = me.statuses.filter((x) => x.kind !== 'slow' && x.kind !== 'haste');
        me.statuses.push({ kind: 'haste', turns: 9 });
        api.emit({ kind: 'crumble', unit: me, amount: s.crumble });
      }
      return amount;
    },
  },
  register: {
    id: 'register', hush: 0.45, name: 'The Register', short: 'REGISTER', role: 'What Ottilie Quaire became', actNo: 3, place: 'quire', where: 'The Drowned Registry',
    lead: 'A body of ink in a clerk’s collar is writing one name over every wall, spelt a new way each time. "Name, please. And spell it for me."', w: 28, h: 25, stats: [5455, 58, 26, 103, 36, 22], aff: { ember: 1.4, radiant: 1.3, frost: 0.7 }, death: 'unravel',
    tell: 'She lifts the quill before she writes someone down.',
    note: 'She writes the party into her register: whoever is written down is slowed for two turns. Once her ink is half spent, her son’s name, read off the Tollhouse wall, can be given back to her.',
    start(api) {
      api.learn('benedek');
      api.log('You carry a name from the Tollhouse wall: Benedek Quaire.', 'gold');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.35) return one(api, move('Writes You Down', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2));
      if (r < 0.7) return all(api, move('Every Wall', 'mag', 'umbral', 12, 'foes'));
      return one(api, move('Strikes Through', 'mag', 'umbral', 18, 'foe', 'unmake'));
    },
    named(api, me, id, by) {
      if (id !== 'benedek') return false;
      if (me.hp > me.def.stats.hp * 0.5) {
        api.log('She is writing too fast to hear it. Not yet.', 'dust');
        api.emit({ kind: 'resist', unit: me, why: 'name', by, name: id });
        return true;
      }
      api.log(`${by.def.id === 'linnet' ? 'Linnet' : by.def.short} reads it to her: "Benedek."`, 'gold');
      api.log('"Say that again," she says, and for once she does not write it down.', 'gold');
      api.b.saidBack.push(id);
      api.release(me, 'Ottilie Quaire');
      return true;
    },
    meter: (me) => (me.hp <= me.def.stats.hp * 0.5 ? 'SAY HIS NAME' : ''),
  },
  overgraft: {
    id: 'overgraft', hush: 0.3, name: 'The Overgraft', short: 'OVERGRAFT', role: 'Every root in the orchard, knotted into one animal', actNo: 3, place: 'motherpane', where: 'The Glass Reef',
    lead: 'The roots of the orchard have knotted into one animal. It reaches for you the way a gardener reaches for a cutting.', w: 40, h: 25, stats: [3924, 27, 30, 24, 26, 18], aff: { storm: 1.8, ember: 0.6 }, death: 'shatter',
    tell: 'Its head pulls back, and the roots tighten.',
    note: 'It grafts one of the party in: they are held, and drained to feed it, until someone breaks the graft with storm or Together. Shardlings grow off it, and break when it falls.',
    act(api, me) {
      const r = api.rng();
      if (r < 0.3) return one(api, move('Grafts You In', 'phys', 'verdant', 10, 'foe', 'graft'));
      // Against one or two it keeps fewer shardlings walking: they are as many as the company, never more.
      if (r < 0.5 && api.b.living('foes').length < Math.min(3, 1 + api.b.living('party').length)) return self(me, move('Seeds', 'buff', 'verdant', 0, 'self', 'seed'));
      return all(api, move('Root-whip', 'phys', 'none', 12, 'foes'));
    },
    round(api, me) {
      for (const u of api.b.party) {
        if (u.hp > 0 && (u as Unit & { grafted?: number }).grafted) {
          const take = Math.round(u.def.stats.hp * 0.08);
          u.hp = Math.max(1, u.hp - take);
          api.heal(me, take * 2);
          api.log(`The graft drinks from ${u.def.short}.`, 'lilac');
        }
      }
    },
    struck(api, me, by, amount, element) {
      if (element === 'storm' || by.side !== 'party') {
        for (const u of api.b.party) {
          const g = u as Unit & { grafted?: number };
          if (g.grafted) {
            g.grafted = 0;
            api.log(`The graft on ${u.def.short} shatters.`, 'frost');
          }
        }
      }
      return amount;
    },
    felled(api) {
      // What it grew was grown off it: when the roots let go, the shardlings walking on them break where they stand.
      const grown = api.b.living('foes').filter((f) => f.def.id === 'shardling');
      for (const f of grown) api.kill(f);
      if (grown.length) api.log(grown.length > 1 ? 'Its shardlings break where they stand.' : 'Its shardling breaks where it stands.', 'frost');
    },
  },
  sentrychoir: {
    id: 'sentrychoir', hush: 0, name: 'The Sentry Choir', short: 'SENTRY CHOIR', role: 'Every Sentry in the sea, ringing over each other', actNo: 3, place: 'everbell', where: 'The Bell Shards',
    lead: 'Drawn to the broken bell, every Sentry in the sea has come. They begin to ring, one after another, in canon.', w: 18, h: 14, stats: [1194, 56, 28, 0, 22, 18], aff: { storm: 1.6, umbral: 0.55 }, death: 'shatter',
    adds: ['sentrychoir', 'sentrychoir'],
    tell: 'Each bell swings back in turn. When all three are still standing at the end of a round, they ring together.',
    note: 'Three bells in canon. While all three stand, every round ends with them ringing together across the whole party. Break one and the canon breaks.',
    start(api, me) {
      let i = 0;
      for (const f of api.b.foes) if (f.def.id === 'sentrychoir') st(f).part = i++;
      void me;
    },
    act(api) {
      return api.rng() < 0.5 ? one(api, move('Toll', 'phys', 'storm', 11, 'foe')) : one(api, move('Undertone', 'status', 'umbral', 0, 'foe', 'none', 'slow', 2));
    },
    round(api, me) {
      const bells = api.b.foes.filter((f) => f.def.id === 'sentrychoir' && f.hp > 0);
      if (bells.length === 3 && st(me).part === 0) {
        api.log('All three ring together.', 'ember');
        api.emit({ kind: 'peal', unit: me });
        for (const u of api.b.living('party')) api.hit(me, u, 22, 'storm', false);
      }
    },
  },
  hesk2: {
    id: 'hesk2', hush: 0.45, name: 'Hesk Fenn, slipping', short: 'HESK', role: 'The Kiln-mother, losing her name', actNo: 3, place: 'greatkiln', where: 'The Kiln Island',
    lead: 'Hesk is burning the living to keep them. Her own name is slipping: the blank is on her too.', w: 26, h: 25, stats: [4913, 67, 26, 67, 28, 22], aff: { frost: 1.5, ember: 0 }, death: 'collapse',
    tell: 'She raises the brand before she burns someone.',
    note: 'Every turn she loses a little more of herself. When she is low enough to listen, she asks Odalys to burn her name into a stone: say it, and it is kept.',
    act(api, me) {
      if (st(me).peace) {
        const lines = ['Hesk waits. She has her hands folded, the way she taught the novices to stand at a pressing.', 'Hesk says the back half of her name, to see if it is still there. It is.', 'Hesk looks at the stone, and then at her sister.'];
        api.log(lines[Math.floor(api.rng() * lines.length)], 'dust');
        return { kind: 'defend' };
      }
      me.hp = Math.max(1, me.hp - Math.round(me.def.stats.hp * 0.03));
      return api.rng() < 0.5 ? one(api, move('Brand', 'phys', 'ember', 15, 'foe', 'none', 'burn', 3)) : all(api, move('To Keep You', 'mag', 'ember', 12, 'foes', 'unmake'));
    },
    struck(api, me, _by, amount) {
      // Asking, she will not be struck down: that would be taking it.
      if (!st(me).peace) return amount;
      if (!st(me).said) api.log('Hesk does not lift a hand. "Not like that. I’m asking."', 'ember');
      st(me).said = 1;
      return Math.max(0, Math.min(amount, me.hp - 1));
    },
    start(api, me) {
      if (!api.b.asking) return;
      // Chapter 16, after the Kiln: there is no fight in her. The brand is on the ground.
      st(me).peace = 1;
      st(me).asked = 1;
      me.hp = Math.round(me.def.stats.hp * 0.45);
      // The one she asked is on her feet for it, whatever the Kiln did to her.
      for (const u of [...api.b.party, ...api.b.reserve]) {
        if (u.def.id === 'odalys' && u.hp <= 0) {
          u.hp = Math.max(1, Math.round(u.def.stats.hp * 0.25));
          u.pose = 'idle';
        }
      }
      api.learn('hesk');
      api.log('Hesk nods at the stone. "Go on, Odalys. Say it as you press it. I’d like to hear it whole." (NAME: Hesk)', 'ember');
    },
    round(api, me) {
      if (me.hp <= me.def.stats.hp * 0.45 && !st(me).asked) {
        st(me).asked = 1;
        api.learn('hesk');
        api.emit({ kind: 'recalls', unit: me });
        api.log('Hesk lowers the brand. "Odalys. Burn mine into a stone, before it goes. I’m asking." (NAME: Hesk)', 'ember');
      }
    },
    named(api, me, id, by) {
      if (id !== 'hesk' || !st(me).asked) return false;
      if (st(me).peace && by.def.id !== 'odalys' && api.b.party.some((u) => u.def.id === 'odalys' && u.hp > 0)) {
        api.log(`Hesk shakes her head. "Not you, ${by.def.id === 'sera' ? 'lamp' : by.def.name.split(' ')[0]}. I asked her."`, 'ember');
        return true;
      }
      api.log(by.def.id === 'odalys' ? 'Odalys says it. Then she burns it into the stone, letter by letter, and Hesk watches every one.' : `${by.def.short} says it, and burns it into the stone, letter by letter. Hesk watches every one.`, 'gold');
      api.b.saidBack.push(id);
      api.release(me, 'Hesk Fenn');
      return true;
    },
    meter: (me) => (st(me).asked ? 'SHE IS ASKING' : ''),
  },
  voices: {
    id: 'voices', hush: 0, name: 'The three voices', short: 'VOICE', role: 'Vespera’s choir-sisters, masks on long throats', actNo: 4, place: 'choir', where: 'The Drowned Choir',
    lead: 'Three masks look down from the organ loft on long throats. One hums a note, and the other two find theirs.', w: 18, h: 25, stats: [550, 45, 24, 64, 32, 24], aff: { radiant: 1.6, umbral: -1 }, death: 'unravel',
    adds: ['voices', 'voices'],
    tell: 'A mask opens its mouth wide before it sings at you.',
    note: 'Three linked voices. If one falls and the others still stand two rounds later, they sing it back. Bring them down close together, or say their names: after two rounds of listening, Ilm knows each one from the Choir’s roll.',
    start(api) {
      let i = 0;
      for (const f of api.b.foes) {
        if (f.def.id !== 'voices') continue;
        st(f).part = i;
        f.nameId = ['ione', 'mabyn', 'cassia'][i];
        i++;
      }
      api.log(api.b.party.concat(api.b.reserve).some((u) => u.def.id === 'ilm') ? 'Ilm has stopped to listen. He knows these parts. He used to know who sang them.' : 'Linnet is listening to them, pen up. She has the Choir’s roll in the ledger, from Quire.', 'dust');
    },
    act(api) {
      const r = api.rng();
      if (r < 0.4) return one(api, move('Her Part', 'mag', 'umbral', 13, 'foe'));
      if (r < 0.7) return all(api, move('Harmony', 'mag', 'umbral', 9, 'foes'));
      return one(api, move('Held Note', 'status', 'umbral', 0, 'foe', 'none', 'silence', 2));
    },
    round(api) {
      const voices = api.b.foes.filter((f) => f.def.id === 'voices');
      // Two rounds of listening, and Ilm has them: the names from the Choir's roll.
      if (api.b.round === 3 && !voices.some((v) => st(v).heard)) {
        for (const v of voices) {
          st(v).heard = 1;
          if (v.nameId) api.learn(v.nameId);
        }
        api.emit({ kind: 'recalls', unit: voices[0] });
        api.log(`${api.b.party.concat(api.b.reserve).some((u) => u.def.id === 'ilm') ? 'Ilm knows them now, from the Choir’s roll' : 'Linnet has found them in the roll'}: Ione, Mabyn and Cassia. (NAMES)`, 'gold');
      }
      const standing = voices.filter((v) => v.hp > 0);
      for (const v of voices) {
        if (v.hp > 0 || st(v).named || v.statuses.some((x) => x.kind === 'regen' && x.turns > 90)) continue;
        st(v).down = (st(v).down ?? 0) + 1;
        if (st(v).down >= 2 && standing.length) {
          v.hp = Math.round(v.def.stats.hp * 0.5);
          v.pose = 'idle';
          st(v).down = 0;
          api.log('The others sing her part, and she comes back.', 'lilac');
          api.emit({ kind: 'spawn', unit: v, element: 'umbral' });
        }
      }
    },
    named(api, me, id) {
      if (me.nameId !== id) return false;
      st(me).named = 1;
      api.b.saidBack.push(id);
      // Each goes as the roll remembers her.
      const went: Record<string, string> = {
        ione: 'The mask stops singing, in the middle of somebody’s name. It turns to look for Vespera, and goes quiet.',
        mabyn: 'The mask stops singing. It laughs, once, in quite the wrong place, and goes quiet.',
        cassia: 'She holds her note a little longer than it is written, and then the mask stops singing.',
      };
      api.log(`"${NAMES[id].name}." ${went[id] ?? 'The mask stops singing, and goes quiet.'}`, 'gold');
      api.release(me);
      return true;
    },
  },
  leviathan: {
    id: 'leviathan', hush: 0.25, name: 'The Leviathan', short: 'LEVIATHAN', role: 'A serpent of every unmade name', actNo: 4, place: 'inksea', where: 'The Ink Sea',
    lead: 'The Leviathan lifts its head and looks down at the lantern. The names on it move when it breathes.', w: 44, h: 25, stats: [5011, 103, 36, 103, 34, 20], aff: { radiant: 1.4 }, death: 'unravel',
    tell: 'It rears its head back before it bites; it opens its mouth of half-words before it speaks.',
    note: 'Its armour is names: while it wears them, blows do a third. Read a name you know off it (Name, to it) and that piece peels away with a blaze of light. Among them: Dace Rook, Aubel, Ellis Ferrow, Vespera’s family, and, if Odalys is with you, the forty-one on her arm.',
    start(api) {
      for (const id of ['dace', 'aubel', 'ellis', 'vesp_mother', 'vesp_father', 'vesp_brother']) api.learn(id);
      api.log('Among its glyphs you can read: DACE ROOK. AUBEL. ELLIS FERROW. And three names Vespera has not said in years. (NAMES)', 'gold');
      // Ilm went into the Choir's song in the loft: what was left of his name washed up here with the rest.
      if (api.b.told.has('ilm:last')) {
        api.learn('ilm_whole');
        api.log('And low on its throat, three words in a cantor’s hand: OSSIAN VAEL ILM. (NAMES)', 'gold');
      }
      // The forty-one Odalys pressed at Hesk since the water: they came up on her arm, and when they went they came here.
      if ([...api.b.party, ...api.b.reserve].some((u) => u.def.id === 'odalys')) {
        api.learn('forty_one');
        api.log('Down one flank, close-written, in a hand Odalys knows because it is hers: forty-one names. (NAMES)', 'gold');
      }
    },
    act(api) {
      const r = api.rng();
      if (r < 0.35) return all(api, move('Half-words', 'mag', 'umbral', 14, 'foes', 'unmake'));
      if (r < 0.7) return one(api, move('Bite', 'phys', 'none', 20, 'foe'));
      return all(api, move('Undertow', 'status', 'umbral', 0, 'foes', 'none', 'slow', 2));
    },
    struck(_api, me, _by, amount) {
      const left = 6 - (st(me).peeled ?? 0);
      return left > 0 ? amount / 3 : amount;
    },
    named(api, me, id) {
      const known = ['dace', 'aubel', 'ellis', 'vesp_mother', 'vesp_father', 'vesp_brother', 'pip', 'hask', 'marren', 'tobin', 'corin', 'crane', 'hesper', 'ilm_whole', 'forty_one'];
      const s = st(me);
      const read = (s.readMask ?? 0) | 0;
      const bit = known.indexOf(id);
      if (bit < 0 || read & (1 << bit)) return false;
      s.readMask = read | (1 << bit);
      s.peeled = (s.peeled ?? 0) + 1;
      const line: Record<string, string> = {
        dace: 'Dace Rook. A long way off, an Echo that has only ever said "Sera, run" stops after her name.',
        aubel: 'Aubel. The piece of it that was her comes away like cooling wax.',
        ellis: 'Ellis Ferrow. Somewhere upriver, a lamp in Maud’s window steadies.',
        vesp_mother: 'Orla Vey. Vespera makes a sound, and does not know why.',
        vesp_father: 'Teague Vey. Vespera puts her hand to where her mouth was.',
        vesp_brother: 'Little Wil. "He was six," Vespera says, at once. And then, "Who was?"',
        ilm_whole: 'Ossian Vael Ilm. Sera reads it into the lantern, not out over the water, and it burns there with the rest.',
        forty_one: 'Odalys reads them herself, forty-one, in her own handwriting, and does not stop until the last one is said. That whole flank of it comes away.',
      };
      api.b.readOff.push(id);
      api.log(line[id] ?? `${NAMES[id]?.name ?? id}. That piece of it peels away.`, 'gold');
      api.emit({ kind: 'peel', unit: me, spell: id });
      api.hit(me, me, me.def.stats.hp * 0.1, 'radiant', false);
      return true;
    },
    meter: (me) => `NAMES ON IT ${Math.max(0, 6 - (st(me).peeled ?? 0))}`,
  },
  // A side story's superboss (The First Name, after Chapter 23): met at level 90, for a company that has grown that far.
  firstname: {
    id: 'firstname', hush: 0.12, name: 'The First Name', short: 'FIRST NAME', role: 'The first thing ever sung, held ten thousand years', actNo: 4, place: 'inksea', where: 'Under the Ink Sea',
    lead: 'The first thing ever sung has one eye open. It is very tired, and it is trying to make out who you are.', w: 46, h: 25, stats: [4200, 125, 44, 125, 44, 14], aff: { umbral: 0.5, radiant: 0.8 }, death: 'fold',
    tell: 'It draws breath before it sings: the aether goes still for a round. Every third turn it sleeps.',
    note: 'Sung by everyone at once, it barely hears one voice: blows struck alone do half, two together (Together) land in full and more. Every third turn it sleeps, and lies open. Halfway down it wakes and sings, drawing breath first. It cannot be named; fire goes out on it after a turn.',
    start(api) {
      api.log('Pell, from the Quiet: "It was sung by everybody at once. One voice is nothing to it. Two together, it hears." (TOGETHER)', 'gold');
    },
    round(api, me) {
      const s = st(me);
      // It was sung before there was fire: fire goes out on it after one turn.
      if (me.statuses.some((x) => x.kind === 'burn')) {
        me.statuses = me.statuses.filter((x) => x.kind !== 'burn');
        api.log('The fire on it goes out. It was sung before there was fire.', 'dust');
      }
      if (!s.awake && me.hp < me.def.stats.hp * 0.5) {
        s.awake = 1;
        s.beat = 0;
        api.log('It is awake. It has not been awake since the world was sung, and it remembers how.', 'lilac');
      }
    },
    act(api, me) {
      const s = st(me);
      s.beat = (s.beat ?? 0) + 1;
      s.sleep = 0;
      if (s.breath) {
        s.breath = 0;
        return all(api, move('The First Song', 'mag', 'radiant', 30, 'foes'));
      }
      // Tired: every third turn it sleeps (asleep, it lies open).
      if (s.beat % 3 === 0) {
        s.sleep = 1;
        api.log('It sleeps. Its breath is the whole aether going in, and out.', 'dust');
        return self(me, move('Sleeps', 'buff', 'none', 0, 'self'));
      }
      // Awake, it sings: one turn drawing breath, the next the song.
      if (s.awake && s.beat % 3 === 1) {
        s.breath = 1;
        api.log('It draws breath. The aether goes still from one end of the sea to the other.', 'lilac');
        return self(me, move('Draws Breath', 'buff', 'none', 0, 'self'));
      }
      const r = api.rng();
      if (r < 0.4) return all(api, move('It Turns Over', 'phys', 'none', 16, 'foes', 'none', 'slow', 1));
      if (r < 0.8) return one(api, move('A Word of It', 'mag', 'radiant', 30, 'foe'));
      return all(api, move('Ten Thousand Years', 'status', 'none', 0, 'foes', 'none', 'slow', 2));
    },
    struck(api, me, _by, amount) {
      const s = st(me);
      let k = api.b.together ? 1.25 : 0.5;
      if (api.b.together && !s.heard) {
        s.heard = 1;
        api.log('Two voices at once. It hears that.', 'gold');
      }
      if (s.sleep) k *= 1.5;
      return amount * k;
    },
    named(api, me, id, by) {
      api.log('It has no letters. Nobody ever knew it; it was only ever sung.', 'dust');
      api.emit({ kind: 'resist', unit: me, why: 'name', by, name: id });
      return true;
    },
    meter: (me) => (st(me).sleep ? 'ASLEEP' : st(me).breath ? 'DRAWS BREATH' : st(me).awake ? 'AWAKE' : 'TIRED'),
  },
  everkept: {
    id: 'everkept', hush: 0.2, name: 'The Everkept', short: 'EVERKEPT', role: 'The weight itself', actNo: 4, place: 'edge', where: 'The Sea’s Edge',
    lead: 'The Everkept leans in over the shore. Everything the world would not put down is in it, and it is reaching for the lantern.', w: 42, h: 25, stats: [3570, 93, 34, 93, 34, 18], aff: {}, death: 'unravel',
    tell: 'The layer that is speaking lights up before it acts.',
    note: 'Its phases are the regions in reverse: ink, bells, glass, salt, ash, lamps. Each is weak to whoever learned that place’s lesson: ink to Linnet, salt to Bryn, ash to Odalys, lamps to Sera, bells to Tollen, glass to Wren (and both to storm). If one of them is not with you, that layer gives to nobody. Every round everything the company carries gets heavier: a little health off everyone, never the last of it. In its last phase it speaks in every loving voice.',
    round(api, me) {
      // The weight: every round, everything the company carries gets heavier. It never kills; it wears.
      if (api.b.round < 2 || me.hp <= 0) return;
      let any = false;
      for (const u of api.b.party) {
        if (u.hp <= 1) continue;
        const dmg = Math.max(1, Math.round(u.def.stats.hp * 0.04));
        u.hp = Math.max(1, u.hp - dmg);
        api.emit({ kind: 'hit', unit: u, element: 'none', amount: dmg, fx: 'weight' });
        any = true;
      }
      if (any && api.b.round % 3 === 2) api.log('Everything they carry gets heavier.', 'dust');
    },
    act(api, me) {
      const phase = st(me).phase ?? 0;
      const names = ['Every Page', 'Every Bell', 'Every Tree', 'Every Body Kept', 'Every Stone', 'Every Lamp'];
      if (phase === 5) {
        const voices = ['"Stay. It’s late, and the water’s up."', '"Keep the coat, at least. Please."', '"Not you as well. I’ve only you left."', '"Look at me. Properly. For later."'];
        api.log(voices[Math.floor(api.rng() * voices.length)], 'lilac');
      }
      return api.rng() < 0.5 ? all(api, move(names[phase], 'mag', phase === 1 ? 'storm' : phase === 4 ? 'ember' : 'umbral', 14 + phase * 2, 'foes')) : one(api, move('The Weight', 'phys', 'none', 22, 'foe', 'none', 'slow', 2));
    },
    struck(api, me, by, amount, element) {
      const phase = st(me).phase ?? 0;
      // Each layer gives to whoever learned that country's lesson; bells and glass give to storm as well.
      const who = ['linnet', 'tollen', 'wren', 'bryn', 'odalys', 'sera'][phase];
      const weak = by.def.id === who || ((phase === 1 || phase === 2) && element === 'storm');
      const out = amount * (weak ? 2.5 : 0.6);
      const next = Math.min(5, Math.floor((1 - (me.hp - out) / me.def.stats.hp) * 6));
      if (next > phase) {
        st(me).phase = next;
        const said = ['The ink runs off it. Under it, bells.', 'The bells crack. Under them, glass.', 'The glass breaks. Under it, salt, and the kept.', 'The salt falls away. Under it, ash-stones.', 'The stones split. Under them, every lamp anyone ever lit for anyone.'][next - 1];
        api.log(said, 'gold');
        api.emit({ kind: 'layer', unit: me, amount: next });
      }
      return out;
    },
    meter: (me) => ['INK · LINNET', 'BELLS · TOLLEN', 'GLASS · WREN', 'SALT · BRYN', 'ASH · ODALYS', 'LAMPS · SERA'][st(me).phase ?? 0],
  },
};

/** Every boss, in story order, with the three drawn elsewhere, for the codex and its rehearsals. */
export const BOSS_ORDER: Array<{ id: string; title: string; act: number; where: string }> = [
  { id: 'wickmother', title: 'The Wick-mother', act: 1, where: 'The Oil Market' },
  { id: 'hourkeeper', title: 'The Hour-Keeper', act: 1, where: 'The Clock Tower' },
  { id: 'warden', title: 'The Choir Warden', act: 1, where: 'The Drowned Court' },
  { id: 'vespera1', title: 'Vespera, the Veil', act: 1, where: 'The Drowned Court' },
  { id: 'hesk', title: 'Hesk Fenn', act: 2, where: 'The Great Kiln' },
  { id: 'censor', title: 'The Censor', act: 2, where: 'The Stacks' },
  { id: 'concordance', title: 'The Concordance', act: 2, where: 'The Ever-Bell' },
  { id: 'overfedkiln', title: 'The Overfed Kiln', act: 3, where: 'The Kiln Island' },
  { id: 'register', title: 'The Register', act: 3, where: 'The Drowned Registry' },
  { id: 'overgraft', title: 'The Overgraft', act: 3, where: 'The Glass Reef' },
  { id: 'sentrychoir', title: 'The Sentry Choir', act: 3, where: 'The Bell Shards' },
  { id: 'hesk2', title: 'Hesk Fenn, again', act: 3, where: 'The Kiln Island' },
  { id: 'voices', title: 'The three voices', act: 4, where: 'The Drowned Choir' },
  { id: 'vespera2', title: 'Vespera, the Choir', act: 4, where: 'The Drowned Choir' },
  { id: 'leviathan', title: 'The Leviathan', act: 4, where: 'The Ink Sea' },
  { id: 'everkept', title: 'The Everkept', act: 4, where: 'The Sea’s Edge' },
  { id: 'firstname', title: 'The First Name', act: 4, where: 'Under the Ink Sea' },
];

/** A mask of a boss for the page (dust, frames, bounds). */
export function bossRows(d: BossDef): string[] {
  const rows: string[] = [];
  for (let r = 0; r < d.h; r++) {
    let line = '';
    for (let c = 0; c < d.w; c++) {
      const dx = (c + 0.5) / d.w - 0.5;
      const dy = (r + 0.5) / d.h - 0.5;
      line += dx * dx * 2.4 + dy * dy * 2 < 0.62 ? '#' : ' ';
    }
    rows.push(line);
  }
  return rows;
}
export { toScript };

/** The balance dials for every boss at once: health, and the force of blows and spells. */
export const BOSS_TUNE = { hp: 1, atk: 1, mag: 1 };
/** The same dials for one boss, on top of the shared ones (used by the balance bench while fitting). */
export const BOSS_TUNE_ID: Record<string, { hp?: number; atk?: number; mag?: number }> = {};

/** Each boss into the battle's list of foes (again, after the dials move). */
export function registerBosses(): void {
  for (const d of Object.values(BOSSES)) {
    const [hp, atk, def, mag, res, spd] = d.stats;
    const o = BOSS_TUNE_ID[d.id] ?? {};
    FOES[d.id] = { id: d.id, name: d.name, short: d.short, role: d.role, sprite: d.id, stats: { hp: Math.round(hp * BOSS_TUNE.hp * (o.hp ?? 1)), mp: 60, atk: Math.round(atk * BOSS_TUNE.atk * (o.atk ?? 1)), def, mag: Math.round(mag * BOSS_TUNE.mag * (o.mag ?? 1)), res, spd, lck: 10 }, affinities: d.aff, skills: [], foe: true };
  }
}
registerBosses();

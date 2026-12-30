// The things in the world, as they sound: blows, footsteps, doors, paper, coins, the lantern, names, bells, and the
// menus. Recipes only: what a sound is made of. The desk (desk.ts) is where it is played.
//
// Nearly all of it is recorded (public/sfx, CREDITS.txt). The short takes are laid end to end in a few files, and
// foleysheet.ts says where each one is. What is drawn by hand here is what a recording cannot carry: the weight under a
// thing, and the lantern's flame, which has to last as long as she does.
//
// Weight comes from what is low, what is slow, and the quiet round it. Nothing here is only loud.

import { atOnce } from './breath';
import { MORE, type MoreMoments } from './moments';
import type { Kit } from './moments/kit';
import type { Desk, TakeOpts } from './desk';
import { SHEETS } from './foleysheet';

export type Sfx =
  | 'move'
  | 'confirm'
  | 'back'
  | 'text'
  | 'step'
  | 'hit'
  | 'crit'
  | 'heal'
  | 'buff'
  | 'ember'
  | 'frost'
  | 'storm'
  | 'radiant'
  | 'umbral'
  | 'death'
  | 'switch'
  | 'lampOut'
  | 'save'
  | 'deny'
  // The act the game is about, and never for anything else. A name read into the ledger; given back to whoever it
  // was; let go down the river; kept, cut in a post with a lamp over it; and the naming at the Reading.
  | 'name'
  | 'nameRead'
  | 'nameGiven'
  | 'nameLet'
  | 'nameKept'
  | 'nameLit'
  // The lantern.
  | 'lantern'
  | 'lampUp'
  | 'lampDown'
  | 'lampFeed'
  | 'lampFlare'
  | 'lampLit'
  | 'lampGutter'
  | 'wick'
  // Things handled.
  | 'pageTurn'
  | 'bookOpen'
  | 'bookClose'
  | 'cloth'
  | 'mapOpen'
  | 'mapShut'
  | 'packDown'
  | 'packUp'
  | 'load'
  | 'trace'
  | 'tome'
  | 'level'
  | 'coins'
  | 'equip'
  | 'oil'
  | 'rest'
  // Doors, and what turns.
  | 'stoneDoor'
  | 'door'
  | 'doorShut'
  | 'ironDoor'
  | 'valve'
  | 'pole'
  | 'landing'
  // The fight.
  | 'draw'
  | 'tell'
  | 'ill'
  | 'parry'
  | 'ward'
  | 'guard'
  | 'early'
  | 'heart'
  | 'stolen'
  | 'cutOut'
  | 'lost';

/** What a blow lands on: each has a contact, a body and a decay of its own. */
export type Material = 'flesh' | 'soft' | 'stone' | 'metal' | 'wood' | 'glass' | 'bell' | 'tin';
/** What a blow is struck with, layered over what it lands on. */
export type Weapon = 'blade' | 'hook' | 'pen' | 'brand' | 'book' | 'shears' | 'bell';

/** What the company is walking on: footsteps are recorded per surface. */
export type Surface = 'stone' | 'wood' | 'wet' | 'gravel' | 'mud' | 'ash' | 'grass' | 'salt' | 'shallow' | 'metal' | 'glass' | 'swim';

/** Four bells: one on a post, Tollen (himself, or a piece of him), a tower's, and the Ever-Bell. 'knuckles' is Tollen again, small and close. */
export type Bell = 'hand' | 'patched' | 'knuckles' | 'tower' | 'ever';

/** The large moments, each made once and used once (scene). */
export type Set =
  | 'split'
  | 'everyName'
  | 'flood'
  | 'under'
  | 'lastWick'
  | 'waterIn'
  | 'lampsOut'
  | 'faces'
  | 'waxPull'
  | 'choirRises'
  | 'tanks'
  | 'kilnStands'
  | 'branded'
  | 'stopped'
  | 'ferry'
  | 'row'
  | 'pagesGo'
  | 'frostGoes'
  | 'linesCut'
  | 'lens'
  | 'poured'
  | 'inkGoes'
  | 'ilmComes'
  | 'treesGo'
  | 'poleFalls'
  | 'firstBreath'
  | MoreMoments;

/** How loud a step on each floor is, and how much of it goes into the room. */
const FLOOR: Record<Surface, [number, number]> = {
  stone: [0.072, 0.5], wood: [0.08, 0.35], wet: [0.115, 0.45], gravel: [0.115, 0.3], mud: [0.1, 0.25], ash: [0.085, 0.2], grass: [0.135, 0.2],
  salt: [0.105, 0.3], shallow: [0.092, 0.5], metal: [0.115, 0.55], glass: [0.105, 0.5], swim: [0.34, 0.4],
};

/** One layer of a blow: which take, how loud, how fast, when, and anything else. */
type Layer = [key: string, gain: number, rate: number, at?: number, more?: TakeOpts];

/** What is under the contact, by what was struck: the body of the thing, the push of it (Hz to Hz, seconds, height), and what it does afterwards. */
const BODY: Record<Material, { body: Layer; push: [number, number, number, number]; after: Layer }> = {
  flesh: { body: ['bodyfall', 0.42, 1.05], push: [96, 44, 0.17, 0.2], after: ['cloth', 0.16, 0.8, 0.09, { lp: 2600 }] },
  soft: { body: ['squelch', 0.3, 0.8], push: [82, 38, 0.2, 0.18], after: ['cloth', 0.12, 0.6, 0.08, { lp: 1400 }] },
  stone: { body: ['skin', 0.42, 0.72], push: [78, 36, 0.2, 0.22], after: ['crumble', 0.32, 1.15, 0.07, { hold: 0.55, release: 0.35 }] },
  metal: { body: ['steel', 0.24, 0.42], push: [92, 48, 0.16, 0.18], after: ['steel', 0.1, 0.31, 0.05, { lp: 2400 }] },
  wood: { body: ['hit_wood', 0.34, 0.55], push: [104, 50, 0.15, 0.18], after: ['splinter', 0.34, 0.8, 0.012] },
  glass: { body: ['hit_glass', 0.26, 0.5], push: [110, 58, 0.12, 0.14], after: ['shards', 0.13, 0.95, 0.04, { hold: 0.7, release: 0.4 }] },
  bell: { body: ['bell_cracked', 0.3, 1.25], push: [90, 46, 0.18, 0.16], after: ['bell', 0.1, 1.5, 0.02, { lp: 1500, hold: 1.4, release: 1 }] },
  tin: { body: ['hit_tin', 0.24, 0.6], push: [100, 52, 0.12, 0.14], after: ['hit_tin', 0.1, 0.8, 0.13] },
};
/** The contact itself: how loud each recorded blow sits, plain and heavy. */
const HIT: Record<Material, [number, number]> = {
  flesh: [0.34, 0.44], soft: [0.36, 0.44], stone: [0.34, 0.44], metal: [0.36, 0.46], wood: [0.36, 0.25], glass: [0.32, 0.44], bell: [0.28, 0.32], tin: [0.34, 0.42],
};
const ARM: Record<Weapon, Layer[]> = {
  blade: [['blade', 0.24, 0.86]],
  hook: [['hook', 0.24, 0.88], ['creak', 0.1, 1.2, 0.04]],
  pen: [['pen', 0.2, 0.9], ['write', 0.08, 1.1, 0.03, { hold: 0.25 }]],
  brand: [['sizzle', 0.13, 0.85, 0.02, { hold: 0.55, release: 0.3 }], ['catch', 0.13, 0.9]],
  book: [['bookClose', 0.26, 0.82], ['pageTurn', 0.1, 0.9, 0.08]],
  shears: [['snip', 0.24, 0.85]],
  bell: [['bell_cracked', 0.2, 1.5, 0, { hold: 0.7, release: 0.5 }]],
};

/**
 * How loud each thing sits in the mix, over what its recipe says: measured (scripts/tools/score_render.py), on a street, against
 * the music. Feet about -28 dB at their peak, cloth and paper -24, menus -34, doors -20, blows -17 to -13, and the few
 * great things -10. One missing here is right as it is written.
 */
const TRIM: Record<string, number> = {
  blow: 0.8, fall: 0.47, fallen: 0.45, thunder_near: 0.4, thunder_mid: 0.5, thunder_far: 0.55,
  toll_patched: 0.5, toll_tower: 0.5, toll_ever: 0.42,
  door: 0.42, doorShut: 0.32, ironDoor: 0.32, stoneDoor: 0.3,
  pageTurn: 0.45, bookOpen: 0.45, bookClose: 0.35, cloth: 0.75, mapOpen: 0.85, load: 0.55, tome: 0.6, trace: 0.8, equip: 0.6,
  nameRead: 0.65, name: 0.65, nameGiven: 0.52,
  lantern: 0.7, lampFeed: 0.6, oil: 0.6, lampFlare: 0.55, lampGutter: 0.55, lampOut: 0.7, wick: 0.5,
  tell: 0.7, ill: 0.52, parry: 0.5, ward: 0.6, heart: 0.6, lost: 0.8, cutOut: 0.7,
  ember: 0.7, storm: 0.6, frost: 0.9, radiant: 0.85, umbral: 0.8,
  landing: 0.7, pagesGo: 0.55, split: 0.5, everyName: 0.25, flood: 0.45, under: 0.6, waterIn: 0.55, faces: 0.55, lampsOut: 0.55, kilnStands: 0.42, stopped: 0.45, lens: 0.7, linesCut: 0.75, choirRises: 0.5, lastWick: 0.8,
  inkGoes: 1.8, ilmComes: 1.25, treesGo: 2.2, poleFalls: 1.3, frostGoes: 1.8, firstBreath: 0.85,
};

const R = Math.random;
/** Somewhere either side of a number. */
const about = (v: number, by = 0.06): number => v * (1 - by + R() * by * 2);

interface Flame {
  hiss: GainNode;
  low: GainNode;
  waver: GainNode;
  tone: BiquadFilterNode;
}

export class Foley {
  /** The ground underfoot, set by whatever scene is walking. */
  surface: Surface = 'stone';
  private readonly lastSfx = new Map<string, number>();
  private foot = 0;
  private flame: Flame | null = null;
  private lit = -1;
  /** The trim of whatever is being made just now (TRIM). */
  private trim = 1;

  constructor(private readonly desk: Desk) {
    // (A page being rendered ahead of time has its takes already.)
    this.unpack();
  }

  // ---------------------------------------------------------------- what they are made with

  /** The sheets come in as one long take each: cut them up as soon as they are here. */
  unpack(): void {
    const { takes } = this.desk;
    for (const [sheet, table] of Object.entries(SHEETS)) {
      const whole = takes.get(sheet)?.[0];
      if (!whole) continue;
      takes.delete(sheet);
      atOnce(this.cut(whole, table));
    }
  }
  /** One sheet, cut up: a thing at a time, for whoever would rather not wait for all of it. */
  *cut(whole: AudioBuffer, table: Record<string, Array<[number, number]>>): Generator<void, void, void> {
    const { ctx, takes } = this.desk;
    for (const [key, marks] of Object.entries(table)) {
      takes.set(
        key,
        marks.map(([at, len]) => {
          const from = Math.round(at * whole.sampleRate);
          const n = Math.max(1, Math.min(whole.length - from, Math.round(len * whole.sampleRate)));
          const b = ctx.createBuffer(1, n, whole.sampleRate);
          b.copyToChannel(whole.getChannelData(0).subarray(from, from + n), 0);
          // (Cut out of the middle of a file: a thousandth of a second to come in, and a little more to go, so no edge is heard.)
          const d = b.getChannelData(0);
          const on = Math.min(n >> 2, Math.round(whole.sampleRate * 0.001));
          const off = Math.min(n >> 2, Math.round(whole.sampleRate * 0.004));
          for (let i = 0; i < on; i++) d[i] *= i / on;
          for (let i = 0; i < off; i++) d[n - 1 - i] *= i / off;
          return b;
        }),
      );
      yield;
    }
  }

  /** Make a thing at the level it was measured to need. */
  private level(name: string, make: () => void): void {
    const was = this.trim;
    this.trim = TRIM[name] ?? 1;
    make();
    this.trim = was;
  }

  /** One recorded take: how loud, how fast, when. False if there is none. */
  private t(key: string, gain: number, rate = 1, at = 0, more: TakeOpts = {}): boolean {
    this.unpack();
    // (Every take is let go of over its last hundredth of a second: some recordings end a hair away from nothing, and that ticks.)
    const edge = more.hold === undefined && more.release === undefined ? { attack: 0.0005, release: 0.01 } : undefined;
    return this.desk.take(key, { send: 0.45, ...edge, ...more, gain: gain * this.trim, rate, at });
  }
  private layer(l: Layer, scale = 1, slow = 1, at = 0, pan = 0): boolean {
    return this.t(l[0], l[1] * scale, l[2] * slow, at + (l[3] ?? 0), { pan, ...l[4] });
  }

  /** Weight: something low that gives as it lands, from one pitch to another. */
  private weight(from: number, to: number, len: number, peak: number, at = 0, send = 0.15, attack = 0.004): void {
    const { desk } = this;
    const t = desk.now + 0.004 + at;
    const g = desk.place(0, send);
    const e = desk.ctx.createGain();
    e.connect(g);
    desk.env(e, t, peak * this.trim, attack, Math.max(attack, len * 0.25), len * 0.75);
    // (Something slow to come up is slow to go: it is let finish, or the end of it ticks.)
    const o = desk.osc('sine', from, t, t + Math.max(attack, len * 0.25) + len * 0.75 + 0.03, e);
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + len * 0.8);
  }

  /** Air: moving, or let out, or burning. Noise through one filter that opens or closes as it goes. */
  private air(type: BiquadFilterType, from: number, to: number, len: number, peak: number, at = 0, o: { attack?: number; q?: number; pan?: number; send?: number; out?: number } = {}): void {
    const { desk } = this;
    const t = desk.now + 0.004 + at;
    const f = desk.filter(type, from, o.q ?? 0.8);
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + len);
    const e = desk.ctx.createGain();
    f.connect(e).connect(desk.place(o.pan ?? 0, o.send ?? 0.3));
    const attack = o.attack ?? 0.01;
    const out = o.out ?? (len - attack) * 0.7;
    desk.env(e, t, peak * this.trim, attack, Math.max(attack, len - out), out);
    desk.hiss(t, t + Math.max(attack, len - out) + out + 0.03, f);
  }

  /** A take that is dragged down (or up) as it sounds: something going under. */
  private sink(key: string, gain: number, from: number, to: number, len: number, at: number, lp: [number, number], send = 0.7): void {
    this.unpack();
    const bufs = this.desk.takes.get(key);
    if (!bufs?.length) return;
    const { ctx } = this.desk;
    const t = this.desk.now + 0.004 + at;
    const s = ctx.createBufferSource();
    s.buffer = bufs[0];
    s.playbackRate.setValueAtTime(from, t);
    s.playbackRate.exponentialRampToValueAtTime(to, t + len);
    const f = this.desk.filter('lowpass', lp[0]);
    f.frequency.setValueAtTime(lp[0], t);
    f.frequency.exponentialRampToValueAtTime(lp[1], t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * this.trim, t);
    g.gain.setValueAtTime(gain * this.trim, t + len * 0.5);
    g.gain.linearRampToValueAtTime(0, t + len);
    s.connect(f).connect(g).connect(this.desk.place(0, send));
    s.start(t);
    s.stop(t + len + 0.05);
  }

  /** Two beats of a heart, felt more than heard. */
  private beat(at: number, peak: number): void {
    this.weight(62, 40, 0.16, peak, at, 0.05, 0.012);
    this.weight(54, 36, 0.2, peak * 0.7, at + 0.27, 0.05, 0.014);
  }

  /** Whether this may sound again yet. */
  private due(name: string, gap: number): boolean {
    const now = this.desk.now;
    if (now - (this.lastSfx.get(name) ?? -9) < gap) return false;
    this.lastSfx.set(name, now);
    return true;
  }

  // ---------------------------------------------------------------- blows

  /**
   * A blow: the contact (recorded, by what it lands on), the body of the thing under it, the push of it, what it does
   * afterwards, and what it was struck with. A critical is not the same thing louder: the music draws back, there is
   * a gap with nothing in it, and then all of it lands lower, with a drum under it, and takes longer to be over.
   * `light` is for a spell's blow, whose own sound leads.
   */
  blow(mat: Material, crit = false, weapon: Weapon | null = null, light = false): void {
    if (this.due('hit', 0.03)) this.level('blow', () => this.land(mat, crit, weapon, light));
  }
  private land(mat: Material, crit: boolean, weapon: Weapon | null, light: boolean): void {
    // (Where blows sit over the music. Everything below is in proportion to a plain one.)
    const scale = light ? 0.28 : 0.5;
    const at = crit ? 0.075 : 0;
    const slow = crit ? 0.8 : 1;
    const b = BODY[mat];
    this.unpack();
    const heavy = crit && this.desk.takes.has(`crit_${mat}`);
    if (crit && !light) this.desk.giveWay(0.5, 0.7);
    const took = this.t(heavy ? `crit_${mat}` : `hit_${mat}`, HIT[mat][crit ? 1 : 0] * scale, crit && !heavy ? 0.78 : crit ? 0.9 : 0.96, at, { send: crit ? 0.6 : 0.45 });
    if (!took) this.air('lowpass', crit ? 1500 : 2000, 260, crit ? 0.22 : 0.14, 0.24 * scale, at);
    this.layer(b.body, scale * (crit ? 1.3 : 1), slow, at);
    const [from, to, len, peak] = b.push;
    this.weight(from * (crit ? 0.86 : 1), to * (crit ? 0.82 : 1), len * (crit ? 1.9 : 1), peak * scale * (crit ? 1.3 : 1), at, crit ? 0.3 : 0.12);
    if (crit && !light) this.t('boom', 0.34 * scale, 0.9, at, { send: 0.5, lp: 500 });
    if (!light) this.layer(b.after, scale * (crit ? 1.6 : 1), slow, at + (crit ? 0.05 : 0));
    if (weapon) for (const l of ARM[weapon]) this.layer(l, scale, crit ? 0.9 : 1, at);
  }

  /**
   * A bell, and in it a name: a stroke for each syllable, `gap` seconds apart, each stroke a little lower and a little
   * less than the last, as the hand gets tired. Four sizes: the one on the Ferrymen's post; Tollen, who is a bucket
   * with a crack in it ('knuckles' is the same bell, small and close); a tower's; and the Ever-Bell, which is mostly
   * felt, and is never heard whole.
   */
  toll(how: Bell, strokes = 2, gap?: number): void {
    this.level(`toll_${how}`, () => this.ring(how, strokes, gap));
  }
  private ring(how: Bell, strokes: number, gap?: number): void {
    const between = gap ?? (how === 'ever' ? 3.2 : how === 'tower' ? 1.9 : how === 'patched' ? 0.62 : how === 'hand' ? 0.34 : 0.32);
    for (let i = 0; i < strokes; i++) {
      const at = i * between;
      const down = (i ? 0.89 : 1) * (1 - 0.03 * Math.max(0, i - 1));
      const less = 1 - 0.07 * i;
      switch (how) {
        case 'hand':
          this.t('handbell', 0.16 * less, 0.62 * down, at, { send: 0.6, loose: 0.004 });
          break;
        case 'knuckles':
          this.t('bell_cracked', 0.15 * less, 1.42 * down, at, { send: 0.3, loose: 0.004, hold: 1.1, release: 0.8 });
          this.t('hit_wood', 0.09 * less, 0.9, at, { send: 0.15, lp: 1800 });
          break;
        case 'patched':
          if (!this.t('bell_cracked', 0.5 * less, 0.8 * down, at, { send: 0.75, loose: 0.004 })) this.air('bandpass', 420, 300, 0.7, 0.2, at, { q: 9 });
          this.t('hit_bell', 0.1 * less, 0.5 * down, at, { send: 0.4, loose: 0.01 });
          this.weight(92 * down, 60 * down, 0.5, 0.16 * less, at, 0.4);
          break;
        case 'tower':
          this.t('bell', 0.55 * less, 0.72 * down, at, { send: 0.9, loose: 0.003 });
          this.weight(70 * down, 50 * down, 0.9, 0.2 * less, at, 0.4);
          break;
        case 'ever':
          this.t('bell', 0.55 * less, 0.34 * down, at, { send: 0.8, loose: 0.003, lp: 900 });
          this.t('gong', 0.4 * less, 0.45 * down, at, { send: 0.7, loose: 0.003, lp: 600 });
          this.weight(46 * down, 31 * down, 3, 0.34 * less, at, 0.4, 0.02);
      }
    }
    if (how === 'ever') this.desk.giveWay(0.5, 2 + between * (strokes - 1));
    else if (how === 'patched' || how === 'tower') this.desk.giveWay(0.25, 0.6 + between * (strokes - 1));
  }

  /**
   * Something falling: what it was made of coming apart, and then settling, each piece later and less. Stone runs down
   * on itself, glass goes on falling after it has broken, wood gives before it goes, a bell has one toll left and
   * somebody's hand on it. Only what was ink or wax or smoke hisses away.
   */
  fall(mat: Material): void {
    if (this.due('death', 0.05)) this.level('fall', () => this.apart(mat));
  }
  private apart(mat: Material): void {
    this.unpack();
    const settle = (key: string, rate: number, gain: number, ats: number[], lp?: number): void =>
      ats.forEach((at, i) => this.t(key, gain * (1 - i / (ats.length + 1)), about(rate, 0.12), about(at, 0.05), { lp, send: 0.5 + i * 0.05, pan: (R() - 0.5) * 0.3 }));
    this.desk.giveWay(0.3, 0.9);
    switch (mat) {
      case 'stone':
        this.t('crit_stone', 0.4, 0.62);
        this.t('crumble', 0.4, 0.72, 0.1, { send: 0.6 });
        this.weight(64, 30, 0.8, 0.26, 0.02, 0.35);
        settle('hit_stone', 0.55, 0.2, [0.34, 0.62, 1.05, 1.7]);
        break;
      case 'glass':
        this.t('crit_glass', 0.36, 0.72);
        this.t('shards', 0.34, 0.7, 0.06, { send: 0.7 });
        this.t('glass', 0.12, 0.5114, 0.1, { send: 0.9, loose: 0.01 });
        this.weight(90, 50, 0.4, 0.14, 0.01, 0.3);
        settle('hit_glass', 1.05, 0.12, [0.5, 0.78, 1.2, 1.9]);
        break;
      case 'metal':
        this.t('crit_metal', 0.38, 0.62);
        this.t('steel', 0.3, 0.3, 0.02, { send: 0.7, lp: 1800 });
        this.weight(70, 36, 0.7, 0.24, 0.02, 0.3);
        settle('hit_metal', 0.55, 0.2, [0.42, 0.66, 0.82]);
        this.t('ironDoor', 0.16, 0.8, 0.5, { lp: 900 });
        break;
      case 'wood':
        this.t('splinter', 0.32, 0.7);
        this.t('crit_wood', 0.42, 0.62, 0.12);
        this.t('creak', 0.18, 0.6, 0.1, { send: 0.5 });
        this.weight(84, 40, 0.5, 0.2, 0.12, 0.3);
        settle('hit_wood', 0.6, 0.24, [0.45, 0.7, 1.15]);
        break;
      case 'bell':
        this.t('bell_cracked', 0.5, 0.62, 0, { send: 0.9, loose: 0.004, hold: 1.7, release: 0.12 });
        this.weight(74, 44, 1, 0.22, 0, 0.4);
        this.t('cloth', 0.18, 0.6, 1.62, { lp: 1200, send: 0.2 });
        break;
      case 'tin':
        settle('hit_tin', 0.75, 0.34, [0.01, 0.1, 0.19, 0.31, 0.52, 0.85]);
        this.weight(90, 50, 0.25, 0.12, 0, 0.2);
        break;
      case 'soft':
        // Nothing in it to break: it slumps, and lets out what it was holding.
        this.t('squelch', 0.3, 0.6);
        this.t('crit_soft', 0.3, 0.6, 0.02);
        this.air('lowpass', 1100, 130, 1.4, 0.13, 0.05, { attack: 0.08, send: 0.6 });
        this.weight(72, 38, 0.6, 0.18, 0.02, 0.3);
        this.t('grains', 0.07, 0.6, 0.45, { lp: 3000, send: 0.5 });
        break;
      default:
        this.t('cloth', 0.24, 0.7, 0, { lp: 2400 });
        this.t('bodyfall', 0.62, 0.86, 0.16, { send: 0.5 });
        this.weight(76, 38, 0.45, 0.26, 0.17, 0.25);
        this.t('breathOut', 0.13, 0.72, 0.42, { lp: 1800, send: 0.35 });
    }
  }

  /** One of the company going down: by who they are. Nobody's is a crash. */
  fallen(who: string): void {
    if (this.due('death', 0.05)) this.level('fallen', () => this.down(who));
  }
  private down(who: string): void {
    this.desk.giveWay(0.45, 1.6);
    this.t('cloth', 0.2, 0.7, 0, { lp: 2200 });
    if (who !== 'tollen') this.t('bodyfall', 0.5, 0.84, 0.12, { send: 0.35 });
    this.weight(70, 38, 0.5, 0.22, 0.13, 0.25);
    switch (who) {
      case 'sera':
        this.t('hit_tin', 0.14, 0.62, 0.3, { lp: 2400 });
        this.t('puff', 0.22, 0.8, 0.5, { send: 0.2 });
        break;
      case 'bryn':
        this.t('grains', 0.17, 0.8, 0.34, { hold: 0.85, release: 0.05 });
        this.t('grains', 0.15, 0.9, 1.0, { hold: 0.5, release: 0.03 });
        break;
      case 'linnet':
        this.t('pageTurn', 0.18, 0.7, 0.3);
        this.t('pageTurn', 0.12, 0.62, 0.7);
        [0.55, 0.68, 0.79, 0.88, 0.95].forEach((at, i) => this.t('hit_wood', 0.09 - i * 0.012, 1.7, at, { hp: 500, send: 0.3 }));
        break;
      case 'odalys':
        this.air('lowpass', 1600, 260, 1.6, 0.08, 0.35, { attack: 0.3 });
        this.t('step_ash', 0.14, 0.7, 0.4);
        break;
      case 'ilm':
        this.t('rime', 0.16, 0.6, 0.25, { send: 0.6 });
        this.t('bookClose', 0.26, 0.76, 0.42);
        break;
      case 'wren':
        this.t('hit_glass', 0.2, 0.6, 0.3, { send: 0.6 });
        this.t('shards', 0.07, 0.8, 0.34, { hold: 0.5, release: 0.4 });
        break;
      case 'tollen':
        this.t('bell_cracked', 0.42, 0.8, 0.1, { hold: 0.42, release: 0.06, send: 0.7, loose: 0.004 });
        this.t('cloth', 0.2, 0.6, 0.48, { lp: 1000, send: 0.1 });
        break;
      default:
        this.t('breathOut', 0.14, 0.75, 0.4);
    }
  }

  // ---------------------------------------------------------------- feet

  /** One foot: the heel, and then the ball of it, a little lighter and a little higher. */
  private tread(gain: number, at: number, far = 0): void {
    this.unpack();
    if (this.surface === 'swim') return this.stroke(gain, at, far);
    const ground = this.desk.takes.has(`step_${this.surface}`) ? this.surface : 'stone';
    const [level, send] = FLOOR[ground];
    const key = `step_${ground}`;
    this.foot ^= 1;
    const pan = (this.foot ? 0.05 : -0.05) * (1 + far * 2);
    const rate = (this.foot ? 1.02 : 0.96) * (1 - far * 0.07);
    const lp = far ? 3600 - far * 900 : undefined;
    const g = level * gain * about(1, 0.12);
    if (!this.t(key, g, rate, at, { pan, send: send + far * 0.15, lp })) this.air('lowpass', 700, 240, 0.07, 0.05 * gain, at);
    // Boards and flags are struck twice by one boot. (On loose ground the two run into each other, and are in the take.)
    if (ground === 'stone' || ground === 'wood') this.t(key, g * (0.32 + R() * 0.16), rate * 1.14, at + 0.07 + R() * 0.03, { pan, send, hp: 260, lp });
  }

  /** Not a step: a slow push off the bottom, and the silt it lifts; a sleeve, dragged through water; a little of her air. One to three or four yards. */
  private stroke(gain: number, at: number, far: number): void {
    if (!this.due(far ? 'strokeBehind' : 'stroke', 0.85)) return;
    this.foot ^= 1;
    const pan = (this.foot ? 0.18 : -0.18) * (1 + far);
    const [level, send] = FLOOR.swim;
    const g = level * gain * about(1, 0.12);
    this.t('m_swing', 0.17 * g, 0.42, at, { attack: 0.12, lp: 900, send, pan, take: 1 });
    this.t('cloth', 0.13 * g, 0.5, at + 0.12, { lp: 1000, send, pan });
    this.t('step_mud', 0.1 * g, 0.5, at + 0.04, { lp: 700, send });
    if (R() < 0.55) this.t('bubbles', 0.1 * g, 0.9, at + 0.35, { attack: 0.08, hold: 0.6, release: 0.3, lp: 1300, send, pan: -pan });
  }

  /** Whoever is behind her, one or two of them at most: the same ground, a little late, and further off. */
  behind(n: number): void {
    for (let i = 0; i < Math.min(2, n); i++) this.tread(0.4 - i * 0.14, 0.1 + i * 0.11 + R() * 0.04, 1 + i);
  }

  // ---------------------------------------------------------------- the lantern

  /**
   * The lantern itself, for as long as she has it lit: a small oil hiss, close, a flutter low in the throat of the
   * glass, and a tick now and then as the brass warms. `level` is how much light there is, 0 to 1 (0: out, or not hers);
   * under about a quarter it begins to fail, and goes on failing. Call it as often as you like: it only acts on a change.
   */
  lantern(level: number): void {
    const to = Math.max(0, Math.min(1, level));
    if (Math.abs(to - this.lit) < 0.015 && (to > 0) === (this.lit > 0)) return;
    const first = this.lit < 0;
    this.lit = to;
    if (!this.flame && to <= 0) return;
    const f = (this.flame ??= this.kindle());
    const t = this.desk.now;
    const over = first ? 0.6 : to > 0 ? 0.35 : 0.12;
    const low = to > 0 ? Math.max(0, 1 - to / 0.28) : 0;
    f.hiss.gain.setTargetAtTime(to > 0 ? 0.008 + 0.016 * to : 0, t, over);
    f.low.gain.setTargetAtTime(to > 0 ? 0.015 + 0.03 * to : 0, t, over);
    f.waver.gain.setTargetAtTime(0.16 + low * 0.8, t, over);
    f.tone.frequency.setTargetAtTime(2600 + 2600 * to, t, over);
  }

  /** The flame, made once and left burning. */
  private kindle(): Flame {
    const { desk } = this;
    const { ctx } = desk;
    const t = desk.now;
    const gain = (v: number): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      return g;
    };
    const loop = (b: AudioBuffer, out: AudioNode | AudioParam): void => {
      const s = ctx.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.connect(out as AudioNode);
      s.start(t);
    };
    // The waver: a slow, uneven shape, 7 s of it, that leans on how loud the flame is. When the oil is low it is given
    // room to lean until the flame is all but out, and that is the guttering.
    // (8000 a second is far more than it needs, and the least that every browser will take. It is worked out at every sixteenth, and drawn straight between.)
    const rate = 8000;
    const shape = ctx.createBuffer(1, rate * 7, rate);
    const d = shape.getChannelData(0);
    const P = [2, 5, 9, 17, 31, 52, 71].map((k) => [k, R() * 6.283] as const);
    const leaning = (i: number): number => {
      const u = (i / d.length) * 6.28318;
      let v = 0;
      for (const [k, p] of P) v += Math.sin(u * k + p) / (1 + k * 0.03);
      // Mostly a little; now and then a long lean away.
      const s = v / 4.2;
      return s < 0 ? -Math.min(1, s * s * 1.9) : s * 0.25;
    };
    for (let i = 0, a = leaning(0); i < d.length; i += 16) {
      const b = leaning(i + 16);
      for (let j = 0; j < 16; j++) d[i + j] = a + ((b - a) * j) / 16;
      a = b;
    }
    // A tick of warm brass, four in seven seconds, none on a beat.
    const ticks = ctx.createBuffer(1, 8000 * 11, 8000);
    const k = ticks.getChannelData(0);
    for (const at of [0.9, 3.7, 4.05, 7.6, 9.8]) {
      const h = 0.35 + R() * 0.65;
      for (let i = 0; i < 160; i++) k[Math.floor((at + R() * 0.0001) * 8000) + i] += h * Math.exp(-i / 16) * Math.sin(i * (1.5 + h * 0.4));
    }
    const out = desk.place(0, 0.12);
    const lean = gain(1);
    lean.connect(out);
    const waver = gain(0.16);
    loop(shape, waver);
    waver.connect(lean.gain);
    const hiss = gain(0);
    const tone = desk.filter('lowpass', 5000, 0.4);
    const top = desk.filter('highpass', 1700, 0.5);
    const noise = ctx.createBufferSource();
    noise.buffer = desk.noise;
    noise.loop = true;
    noise.start(t);
    noise.connect(top).connect(tone).connect(hiss).connect(lean);
    const low = gain(0);
    const throat = desk.filter('lowpass', 190, 0.9);
    noise.connect(throat).connect(low).connect(lean);
    const tick = gain(0.32);
    loop(ticks, tick);
    tick.connect(low);
    return { hiss, low, waver, tone };
  }

  /** A lamp going out: a wick drowned in its own oil, and a thread of smoke. `far` 0 at her hand, 1 the length of a street away. */
  private out(far = 0, at = 0, pan = 0, gain = 0.3): void {
    const g = gain * (1 - far * 0.62);
    const lp = 3800 - far * 2900;
    this.t('puff', g, 0.94 - far * 0.2, at, { pan, lp, send: 0.2 + far * 0.7 });
    this.air('bandpass', 2300 - far * 1300, 700, 0.75, 0.018 * (1 - far * 0.6), at + 0.16, { attack: 0.1, pan, send: 0.2 + far * 0.4, q: 1.4 });
  }

  /** Two fingers on a wick. Always the same: at Maud's window, at Nan's flame, and at the end. */
  private pinch(at = 0): void {
    this.t('pinch', 0.3, 0.9, at, { send: 0, loose: 0.01 });
    this.t('slap', 0.05, 1.7, at + 0.01, { send: 0, lp: 1500 });
  }

  // ---------------------------------------------------------------- doors and weather

  /**
   * The round door rolling aside in its groove. It does not want to go: the first of it is only the weight leaning, then
   * stone on stone, slow, then the run of it, and the settling at the end.
   */
  stoneDoor(): void {
    if (this.due('stoneDoor', 0.4)) this.level('stoneDoor', () => this.rollAside());
  }
  private rollAside(): void {
    this.desk.giveWay(0.35, 2);
    this.weight(44, 34, 2, 0.24, 0, 0.4, 0.5);
    this.t('grind', 0.3, 0.6, 0.12, { attack: 0.4, send: 0.6 });
    this.t('grind', 0.42, 0.85, 0.75, { attack: 0.3, send: 0.6 });
    for (let i = 0; i < 6; i++) this.t('hit_stone', 0.07 + R() * 0.06, 0.4 + R() * 0.15, 0.35 + i * 0.24 + R() * 0.1);
    this.air('lowpass', 260, 120, 1.9, 0.12, 0.1, { attack: 0.5, send: 0.5 });
    this.t('crit_stone', 0.5, 0.46, 2.05, { send: 0.7 });
    this.t('crumble', 0.14, 0.8, 2.15, { send: 0.6 });
    this.weight(62, 32, 0.7, 0.3, 2.05, 0.4);
  }

  /** Thunder, as far off as it is; `after` seconds from now, since the light always comes first. Near is a split, and then the roll. */
  thunder(how: 'near' | 'mid' | 'far', after = 0): void {
    this.level(`thunder_${how}`, () => this.roll(how, after));
  }
  private roll(how: 'near' | 'mid' | 'far', after: number): void {
    if (how === 'near') {
      this.desk.giveWay(0.35, 2.2, after);
      this.air('highpass', 1400, 500, 0.09, 0.2, after, { attack: 0.002, send: 0.6 });
      if (!this.t('thunder_near', 0.85, 0.94, after, { send: 0.4 })) this.air('lowpass', 1800, 90, 2.6, 0.3, after);
      this.t('thunder_far', 0.5, 0.9, after + 1.3, { send: 0.3 });
      this.weight(58, 30, 1.6, 0.3, after + 0.02, 0.2, 0.01);
    } else if (how === 'mid') {
      if (!this.t('thunder_mid', 0.6, 0.92, after, { attack: 0.06, send: 0.4 })) this.air('lowpass', 500, 80, 3, 0.2, after, { attack: 0.2 });
      this.t('thunder_far', 0.34, 1, after + 1.7, { send: 0.3 });
    } else if (!this.t('thunder_far', 0.5, 0.9 + R() * 0.16, after, { send: 0.3, pan: (R() - 0.5) * 0.8 })) this.air('lowpass', 160, 60, 4, 0.2, after, { attack: 1 });
  }

  /** Somebody's voice as their words print: a grain of breath with their pitch in it, one to a syllable or so. (A voice of its own, where one is made: creatures.ts.) */
  voice(v: { wave: OscillatorType; pitch: number; spread: number; len: number }): void {
    if (!this.due('text', Math.max(0.1, v.len * 2.2))) return;
    const f = (v.pitch + (R() - 0.5) * 2 * v.spread) * 0.5;
    const { desk } = this;
    const t = desk.now + 0.005;
    const len = 0.05 + v.len * 0.6;
    const g = desk.place(0, 0.12);
    const e = desk.ctx.createGain();
    const mouth = desk.filter('bandpass', Math.min(1500, f * 2.6), 2.2);
    mouth.connect(e).connect(g);
    desk.env(e, t, 0.05, len * 0.35, len * 0.4, len);
    desk.osc('triangle', f, t, t + len * 1.6, mouth);
    desk.hiss(t, t + len * 1.6, mouth);
  }

  // ---------------------------------------------------------------- everything by its name

  sfx(name: Sfx): void {
    if (!this.due(name, name === 'text' ? 0.09 : name === 'step' ? 0.12 : 0.03)) return;
    this.unpack();
    this.level(name, () => this.make(name));
  }
  private make(name: Sfx): void {
    const near: TakeOpts = { send: 0.04 };
    switch (name) {
      // The menus are a table with a lamp on it: paper, wood, close and dry. Moving over things is hardly there at all.
      case 'move':
        if (!this.t('move', 0.055, about(0.9), 0, near)) this.air('bandpass', 1500, 1100, 0.03, 0.02);
        break;
      case 'confirm':
        if (!this.t('confirm', 0.046, 0.96, 0, near)) this.air('lowpass', 700, 300, 0.06, 0.03);
        break;
      case 'back':
        if (!this.t('back', 0.038, 0.95, 0, near)) this.air('lowpass', 500, 260, 0.06, 0.026);
        break;
      case 'deny':
        if (!this.t('deny', 0.042, 0.9, 0, near)) this.air('lowpass', 260, 140, 0.1, 0.04);
        break;
      case 'text':
        this.t('nib', 0.018, about(0.85, 0.12), 0, near);
        break;

      case 'step':
        this.tread(1, 0);
        break;
      case 'hit':
      case 'crit':
        // (The blow keeps its own count: this call has just used it up.)
        this.lastSfx.delete('hit');
        this.blow('flesh', name === 'crit');
        break;

      // ---- names
      case 'name':
      case 'nameRead':
        // Breath, and then one low note on glass, about as long as it takes to say it.
        this.desk.giveWay(0.35, 1.4);
        this.t('breathIn', 0.11, 0.86, 0, { send: 0.15, lp: 3200 });
        if (!this.t('glass', 0.34, 0.6826, 0.52, { attack: 0.03, send: 0.8, loose: 0.001 })) this.air('bandpass', 294, 294, 1.5, 0.3, 0.52, { q: 30, attack: 0.05 });
        this.weight(73.4, 73.4, 1.3, 0.05, 0.55, 0.3, 0.12);
        break;
      case 'nameGiven':
        // Somebody lets out a breath they have had in for years. The hymn's first step on a hand bell, A and then D, and
        // no more of it than that.
        this.desk.giveWay(0.55, 3.2);
        this.t('breathOut', 0.17, 0.82, 0, { send: 0.35, lp: 3000 });
        this.t('chime', 0.3, 0.3746, 0.75, { send: 0.85, loose: 0.001, hold: 3.4, release: 1.6 });
        this.t('chime', 0.34, 0.5, 1.75, { send: 0.9, loose: 0.001 });
        this.weight(73.4, 73.4, 2.4, 0.07, 1.78, 0.4, 0.2);
        this.air('lowpass', 420, 240, 2.4, 0.03, 0.9, { attack: 0.9, send: 0.5 });
        break;
      case 'nameLet':
        // Said once; the hand opened; a small light past the iron, and the river has it, already some way off.
        this.desk.giveWay(0.35, 2.4);
        this.t('breathOut', 0.11, 0.9, 0, { send: 0.1, hold: 0.5, release: 0.2 });
        this.t('steel', 0.035, 0.85, 0.62, { send: 0.9, lp: 2600 });
        this.t('steel', 0.018, 0.74, 0.86, { send: 1, lp: 1600 });
        this.sink('glass', 0.16, 0.6826, 0.6, 2.2, 0.66, [2400, 300], 0.9);
        this.t('rush', 0.13, 0.62, 0.95, { attack: 0.8, lp: 520, send: 1, hold: 2.8, release: 1.6 });
        break;
      case 'nameKept':
        // Cut in a post, with a knife, letter by letter; and the flame it buys.
        this.desk.giveWay(0.3, 2);
        [0, 0.34, 0.6].forEach((at, i) => this.t('carve', 0.22 - i * 0.02, 0.9 + i * 0.07, at, { send: 0.3 }));
        this.t('grains', 0.03, 0.8, 0.95, { send: 0.2, lp: 3000 });
        this.t('catch', 0.2, 0.86, 1.25, { send: 0.4 });
        this.air('bandpass', 420, 520, 2, 0.05, 1.4, { attack: 0.5, send: 0.5, q: 1.2 });
        break;
      case 'nameLit':
        // The shade turning on its pin, the flame finding its height, somebody's breath; one note, and low. The room is
        // holding still, and so is this.
        this.desk.giveWay(0.3, 2.4);
        this.t('creak', 0.05, 1.7, 0, { send: 0.3, take: 0 });
        this.t('catch', 0.13, 0.76, 0.2, { send: 0.4, lp: 1200 });
        this.t('breathIn', 0.08, 0.8, 0.85, { send: 0.3, lp: 2600 });
        this.t('glass', 0.3, 0.5114, 1.35, { attack: 0.06, send: 0.95, loose: 0.001 });
        break;

      // ---- the lantern
      case 'lantern':
        // Lifted: the bail against the brass, and the flame leaning as it comes up.
        this.t('lantern', 0.2, 0.84, 0, { send: 0.3 });
        this.air('lowpass', 420, 260, 0.5, 0.05, 0.06, { attack: 0.12, send: 0.2 });
        break;
      case 'lampUp':
        this.t('wheel', 0.1, 0.95, 0, { send: 0.15 });
        this.air('bandpass', 1500, 3600, 0.9, 0.05, 0.3, { attack: 0.4, send: 0.2 });
        this.t('catch', 0.12, 0.8, 0.42, { send: 0.3, lp: 1600 });
        break;
      case 'lampDown':
        this.t('wheel', 0.09, 0.82, 0, { send: 0.15 });
        this.air('bandpass', 3200, 1100, 0.7, 0.04, 0.05, { attack: 0.03, send: 0.2 });
        this.t('hit_tin', 0.06, 0.7, 0.62, { send: 0.15, lp: 1500 });
        break;
      case 'lampFeed':
      case 'oil':
        this.t('cork', 0.15, 0.8, 0, { send: 0.15 });
        this.t('glug', 0.26, 0.88, 0.32, { send: 0.2 });
        this.t('glug', 0.2, 1.02, 0.95, { send: 0.2 });
        if (name === 'lampFeed') this.air('bandpass', 1700, 2900, 0.9, 0.035, 1.3, { attack: 0.5 });
        break;
      case 'lampFlare':
        // The head of a match, a breath of air going in, and then a low steady roar, no louder than a stove.
        this.desk.giveWay(0.35, 2.6);
        this.t('strike', 0.24, 0.9, 0, { send: 0.3 });
        this.t('catch', 0.36, 0.7, 0.14, { back: true, send: 0.3 });
        this.t('catch', 0.42, 0.7, 0.85, { send: 0.5 });
        this.t('roar', 0.34, 0.8, 0.9, { attack: 0.25, send: 0.4, lp: 900 });
        this.weight(58, 44, 1.6, 0.16, 0.86, 0.3, 0.05);
        break;
      case 'lampLit':
        // Lit again: tin, the match, the wick taking.
        this.t('hit_tin', 0.07, 0.75, 0, { send: 0.2, lp: 2200 });
        this.t('strike', 0.17, 0.95, 0.35, { send: 0.2 });
        this.t('catch', 0.2, 0.84, 0.72, { send: 0.35 });
        break;
      case 'lampGutter':
        // Out, in the middle of it. Three failings, the puff, and the dark is larger than it was.
        this.desk.giveWay(0.6, 2.2);
        [0, 0.27, 0.6].forEach((at, i) => this.air('bandpass', 1500 - i * 260, 500, 0.2 - i * 0.03, 0.12 - i * 0.02, at, { attack: 0.03, send: 0.1, q: 1.1 }));
        this.t('puff', 0.4, 0.8, 0.98, { send: 0.9 });
        this.weight(56, 32, 1.4, 0.14, 1, 0.7, 0.03);
        break;
      case 'lampOut':
        this.out(0.35, 0, 0, 0.32);
        break;
      case 'wick':
        this.pinch();
        this.air('bandpass', 1800, 2500, 1.4, 0.022, 0.25, { attack: 0.4, send: 0.1 });
        break;

      // ---- things handled
      case 'pageTurn':
        this.t('pageTurn', 0.26, 0.92, 0, { send: 0.3 });
        break;
      case 'bookOpen':
        this.t('bookOpen', 0.34, 0.84, 0, { send: 0.3 });
        this.weight(90, 60, 0.12, 0.05, 0.02);
        break;
      case 'bookClose':
        this.t('bookClose', 0.32, 0.84, 0, { send: 0.3 });
        this.weight(84, 52, 0.16, 0.09);
        break;
      case 'cloth':
        this.t('cloth', 0.17, 0.9, 0, { send: 0.2 });
        break;
      case 'mapOpen':
        this.t('unfold', 0.2, 0.86, 0, { send: 0.15 });
        this.t('cloth', 0.08, 0.75, 0.75, { send: 0.1, lp: 2000 });
        break;
      case 'mapShut':
        this.t('unfold', 0.15, 1.05, 0, { back: true, send: 0.15 });
        this.t('bookClose', 0.09, 0.8, 0.95, { send: 0.1, lp: 1400 });
        break;
      case 'packDown':
        // The lantern set down on stone, and the strap let go of.
        this.t('strap', 0.1, 0.9, 0, { send: 0.15 });
        this.t('hit_tin', 0.1, 0.55, 0.24, { send: 0.3, lp: 1500 });
        this.t('hit_stone', 0.09, 0.7, 0.24, { send: 0.3, lp: 1200 });
        break;
      case 'packUp':
        this.t('lantern', 0.12, 0.8, 0, { send: 0.2 });
        this.t('strap', 0.1, 1, 0.16, { send: 0.15 });
        break;
      case 'save':
        // A line written, the stop at the end of it, and the blotter.
        this.t('write', 0.11, 0.94, 0, { send: 0.08 });
        this.t('nib', 0.13, 0.7, 1.12, { send: 0.08 });
        this.t('confirm', 0.09, 0.7, 1.42, { send: 0.08, lp: 900 });
        break;
      case 'load':
        this.t('bookOpen', 0.3, 0.8, 0, { send: 0.2 });
        this.t('pageTurn', 0.15, 0.85, 0.34, { send: 0.2 });
        break;
      case 'trace':
        // Cloth folded back, and something small turned over to see the name.
        this.t('cloth', 0.17, 0.8, 0, { send: 0.2 });
        this.t('hit_wood', 0.07, 1.3, 0.42, { send: 0.2, lp: 2400 });
        this.t('hit_wood', 0.045, 1.1, 0.7, { send: 0.2, lp: 1800 });
        this.t('breathIn', 0.05, 0.85, 0.85, { send: 0.15, lp: 2600 });
        break;
      case 'tome':
        this.t('snip', 0.14, 0.66, 0, { send: 0.15 });
        this.t('pageTurn', 0.2, 0.8, 0.42, { send: 0.2 });
        break;
      case 'level':
        // Not a prize. A knot pulled tight, and one warm note low down.
        this.t('strap', 0.17, 0.72, 0, { send: 0.2 });
        this.t('creak', 0.05, 1.5, 0.12, { send: 0.2, take: 1 });
        this.t('chime', 0.17, 0.25, 0.42, { attack: 0.05, send: 0.6, loose: 0.001, lp: 900, hold: 2.4, release: 1.4 });
        break;
      case 'coins':
        this.t('coins', 0.17, 0.92, 0, { send: 0.2 });
        this.t('cloth', 0.08, 0.8, 0.1, { send: 0.1, lp: 1800 });
        break;
      case 'equip':
        this.t('equip', 0.24, 0.86, 0, { send: 0.2 });
        this.t('strap', 0.11, 0.85, 0.26, { send: 0.2 });
        break;
      case 'rest':
        this.t('breathOut', 0.13, 0.86, 0, { send: 0.25, lp: 3200 });
        this.t('cloth', 0.12, 0.7, 0.5, { send: 0.2, lp: 1600 });
        this.t('catch', 0.12, 0.7, 0.9, { send: 0.35, lp: 1000 });
        break;

      // ---- doors, and what turns
      case 'door':
        if (!this.t('door', 0.36, 0.9, 0, { send: 0.4 })) this.air('lowpass', 420, 160, 0.6, 0.1);
        this.weight(76, 48, 0.25, 0.08, 0.02, 0.2);
        break;
      case 'doorShut':
        if (!this.t('doorShut', 0.4, 0.9, 0, { send: 0.5 })) this.air('lowpass', 500, 120, 0.3, 0.16);
        this.weight(72, 38, 0.35, 0.16, 0.05, 0.3);
        break;
      case 'stoneDoor':
        this.stoneDoor();
        break;
      case 'ironDoor':
        // A bar dropping on the far side; a wheel; and the air behind it, which is warm.
        this.t('steel', 0.18, 0.34, 0, { send: 0.7, lp: 1500 });
        this.t('hit_metal', 0.12, 0.45, 0.05, { send: 0.6, lp: 1600 });
        this.t('wheel', 0.08, 0.55, 0.5, { send: 0.5, lp: 2200 });
        this.t('ironDoor', 0.42, 0.8, 1.15, { send: 0.6 });
        this.weight(60, 34, 0.8, 0.2, 1.17, 0.4);
        this.air('lowpass', 300, 480, 2, 0.05, 1.5, { attack: 0.7, send: 0.5 });
        break;
      case 'valve':
        this.t('wheel', 0.09, 0.5, 0, { send: 0.5, lp: 2000 });
        this.t('creak', 0.12, 0.72, 0.1, { send: 0.5, take: 0 });
        this.t('steel', 0.08, 0.3, 0.75, { send: 0.6, lp: 1000 });
        break;
      case 'pole':
        // Down until it finds the bottom, the lean on it, and the water let off it.
        this.t('slosh', 0.13, about(0.82, 0.1), 0, { send: 0.3, hold: 1.1, release: 0.5, pan: R() * 0.4 - 0.2 });
        this.t('creak', 0.05, about(0.95, 0.12), 0.3, { send: 0.2, lp: 1200 });
        break;
      case 'landing':
        this.t('step_gravel', 0.16, 0.55, 0, { send: 0.3 });
        this.t('grind', 0.13, 1.2, 0.05, { hold: 0.9, release: 0.5, send: 0.3 });
        this.t('hit_wood', 0.2, 0.42, 0.62, { send: 0.4, lp: 900 });
        this.t('slosh', 0.12, 0.9, 0.5, { send: 0.3 });
        break;

      // ---- the fight
      case 'draw':
        // Steel, but slowly, by people who would rather not.
        this.t('cloth', 0.13, 0.85, 0, { send: 0.2 });
        this.t('draw', 0.15, 0.8, 0.1, { send: 0.5 });
        break;
      case 'tell':
        // Something about to be done to somebody: a breath drawn, cloth going back with an arm, weight coming up off the
        // ground. It is always the same length, a quarter of a second, and it always stops short: the blow is in the gap.
        // (Most of it lies between 250 Hz and 2.5 kHz: it has to be heard on a telephone, in time.)
        this.air('bandpass', 360, 1150, 0.25, 0.4, 0, { attack: 0.19, q: 1.3, send: 0.12, out: 0.05 });
        this.t('cloth', 0.34, 1.1, 0.01, { send: 0.15, lp: 2800, hp: 220, attack: 0.09, hold: 0.24, release: 0.04 });
        this.weight(58, 96, 0.26, 0.08, 0, 0.05, 0.16);
        break;
      case 'ill':
        // Something laid on somebody that they would rather not have: wet cloth, and the drag of it. It only goes down.
        this.desk.giveWay(0.25, 0.6);
        this.t('squelch', 0.4, 0.62, 0, { send: 0.25, lp: 1800 });
        this.t('cloth', 0.34, 0.62, 0.04, { send: 0.2, lp: 1600, hp: 160 });
        this.t('groan', 0.26, 0.95, 0.08, { send: 0.3, lp: 900, attack: 0.08, hold: 0.7, release: 0.35 });
        this.air('bandpass', 620, 260, 0.8, 0.14, 0.05, { attack: 0.1, q: 2.2, send: 0.3 });
        this.weight(76, 41, 0.75, 0.07, 0.03, 0.25, 0.05);
        break;
      case 'parry':
        // Eighty thousandths of a second of nothing, and then it is caught: steel, and all of the weight of it, and feet.
        this.desk.giveWay(0.55, 0.6);
        this.t('crit_metal', 0.42, 0.74, 0.08, { send: 0.6 });
        this.t('steel', 0.2, 0.4, 0.08, { send: 0.7, lp: 2600 });
        this.weight(80, 40, 0.34, 0.26, 0.08, 0.3);
        this.t(`step_${this.surface}`, 0.18, 0.7, 0.2, { send: 0.4 });
        break;
      case 'ward':
        // It lands, and it might as well not have.
        this.t('ward', 0.18, 0.66, 0, { send: 0.3, lp: 1400 });
        this.t('skin', 0.26, 0.9, 0, { send: 0.3 });
        break;
      case 'guard':
        this.t(`step_${this.surface}`, 0.12, 0.82, 0, { send: 0.3 });
        this.t('strap', 0.12, 0.8, 0.05, { send: 0.2 });
        this.t('cloth', 0.15, 0.8, 0.08, { send: 0.2, lp: 2600 });
        this.t('breathIn', 0.08, 0.95, 0.16, { send: 0.1, hold: 0.35, release: 0.04 });
        this.weight(74, 58, 0.3, 0.09, 0.06);
        break;
      case 'early':
        // A blade with nothing at the end of it.
        this.air('bandpass', 500, 1300, 0.24, 0.12, 0, { attack: 0.1, send: 0.25, q: 1.1, out: 0.1 });
        break;
      case 'heart':
        this.desk.giveWay(0.35, 0.8);
        this.beat(0, 0.3);
        // (And the shirt it is under, for whoever is listening on a telephone.)
        this.t('skin', 0.2, 0.62, 0, { send: 0.03, lp: 520 });
        this.t('skin', 0.13, 0.55, 0.27, { send: 0.03, lp: 460 });
        break;
      case 'stolen':
        this.t('strap', 0.16, 1.05, 0, { send: 0.15 });
        this.t('coins', 0.13, 0.95, 0.14, { send: 0.4, pan: -0.25 });
        this.t('coins', 0.06, 0.86, 0.5, { send: 0.7, pan: -0.6, lp: 2200 });
        break;
      case 'cutOut':
        this.t('snip', 0.26, 0.6, 0, { send: 0.1 });
        this.t('snip', 0.22, 0.52, 0.3, { send: 0.1 });
        this.t('pageTurn', 0.08, 0.7, 0.85, { send: 0.2, lp: 2600 });
        break;
      case 'lost':
        // The hiss, the puff, and water. Nothing falls.
        this.t('puff', 0.36, 0.76, 0.25, { send: 0.5 });
        this.t('swell', 0.24, 0.7, 0.8, { send: 0.6, lp: 700 });
        this.weight(48, 34, 2.6, 0.12, 0.9, 0.4, 0.8);
        break;
      case 'switch':
        this.t(`step_${this.surface}`, 0.18, 0.95, 0, { send: 0.4, pan: 0.35 });
        this.t(`step_${this.surface}`, 0.2, 0.9, 0.26, { send: 0.3, pan: 0.2 });
        this.t('equip', 0.17, 0.9, 0.16, { send: 0.2, pan: 0.2 });
        this.t('cloth', 0.14, 0.85, 0.42, { send: 0.15, pan: 0.15 });
        break;
      case 'death':
        this.lastSfx.delete('death');
        this.fall('soft');
        break;

      // ---- magic, where nothing better was made for the spell (magic.ts has the real ones)
      case 'heal':
        this.t('breathOut', 0.13, 0.86, 0, { send: 0.35, lp: 3000 });
        this.air('bandpass', 260, 330, 1.3, 0.12, 0.1, { attack: 0.5, send: 0.6, q: 2.5 });
        this.t('cloth', 0.08, 0.7, 0.8, { send: 0.2, lp: 1600 });
        break;
      case 'buff':
        this.t('cloth', 0.13, 0.75, 0, { send: 0.2, lp: 2200 });
        this.weight(98, 98, 0.7, 0.07, 0.05, 0.4, 0.15);
        break;
      case 'ember':
        this.t('catch', 0.4, 0.72, 0, { send: 0.4 });
        this.t('roar', 0.3, 0.9, 0.08, { attack: 0.12, send: 0.4, hold: 1.2, release: 0.7 });
        this.weight(70, 40, 0.5, 0.18, 0.02, 0.3);
        break;
      case 'frost':
        this.t('icecrack', 0.3, 0.8, 0, { send: 0.6, hold: 1, release: 0.5 });
        this.t('rime', 0.16, 0.7, 0.05, { send: 0.6 });
        this.weight(76, 48, 0.35, 0.12, 0.01, 0.3);
        break;
      case 'storm':
        this.t('thunder_near', 0.5, 1.1, 0, { send: 0.4, hold: 1.4, release: 0.9 });
        this.weight(64, 34, 0.6, 0.2, 0.01, 0.3);
        break;
      case 'radiant':
        this.t('catch', 0.36, 0.86, 0, { send: 0.5 });
        this.air('bandpass', 420, 640, 1, 0.14, 0.05, { attack: 0.12, send: 0.7, q: 1.4 });
        this.t('steel', 0.04, 0.5, 0.05, { send: 0.9 });
        break;
      case 'umbral':
        this.t('breathOut', 0.26, 0.6, 0, { back: true, send: 0.7, lp: 2000 });
        this.weight(58, 36, 0.9, 0.2, 0.5, 0.4, 0.08);
        break;
    }
  }

  // ---------------------------------------------------------------- the large moments

  /** One of the story's large moments. `n` is which stage of it, or which of them, where there is more than one. */
  scene(what: Set, n = 0): void {
    this.unpack();
    const made = MORE[what];
    if (!made) return this.level(what, () => this.moment(what, n));
    const was = this.trim;
    this.trim = made.trim;
    // (The desk is handed over here: a field is set before the constructor has given it one.)
    made.make({ ...this.kit, desk: this.desk }, n);
    this.trim = was;
  }
  /** What a recipe in moments/ is made with. */
  private readonly kit: Kit = {
    desk: this.desk,
    t: (...a) => this.t(...a),
    weight: (...a) => this.weight(...a),
    air: (...a) => this.air(...a),
    sink: (...a) => this.sink(...a),
    beat: (...a) => this.beat(...a),
    pinch: (...a) => this.pinch(...a),
  };
  private moment(what: Set, n: number): void {
    const { desk } = this;
    switch (what) {
      case 'split': {
        // The bell. A stroke with nothing in it; then the tear, like ice on a lake, running away from her; then two
        // halves that used to be one, a quarter of a tone apart, leaning on each other. Then somebody takes the sound out.
        desk.giveWay(0.9, 7);
        this.t('bell', 0.6, 0.36, 0, { lp: 420, hold: 0.5, release: 0.25, send: 0.5, loose: 0 });
        this.t('boom', 0.8, 0.6, 0, { send: 0.5 });
        this.weight(58, 26, 1.4, 0.5, 0, 0.4);
        let at = 0.42;
        for (let i = 0; i < 9; i++) {
          this.t('icecrack', 0.5 - i * 0.035, 0.52 + i * 0.05, at, { pan: -0.35 + i * 0.13, lp: 6500 - i * 560, send: 0.3 + i * 0.08, hold: 0.6, release: 0.25 });
          at += 0.12 + i * 0.012;
        }
        this.t('steel', 0.16, 0.2, 0.5, { send: 0.8, lp: 1500, pan: 0.2 });
        for (const [r, pan] of [[0.44, -0.5], [0.4527, 0.5]] as const) this.t('bell', 0.4, r, 1.35, { attack: 0.2, hold: 3.6, release: 0.07, send: 0.35, loose: 0, pan, lp: 1600 });
        this.t('groan', 0.24, 0.5, 2.1, { hold: 2.85, release: 0.07, send: 0.3 });
        break;
      }
      case 'everyName':
        // Not thunder. Every one of them at once, whispered, until it is a wall; and one stroke under it.
        desk.giveWay(0.8, 4.6);
        this.t('wall', 0.5, 0.92, 0, { send: 0.5, loose: 0 });
        this.t('wall', 0.4, 0.7, 0.35, { send: 0.6, lp: 2600, pan: -0.5, loose: 0 });
        this.t('wall', 0.4, 0.78, 0.5, { send: 0.6, lp: 3200, pan: 0.5, loose: 0 });
        this.t('bell', 0.7, 0.34, 1.05, { send: 0.7, lp: 900, loose: 0, hold: 3.1, release: 0.05 });
        this.t('gong', 0.8, 0.45, 1.05, { send: 0.6, lp: 700, loose: 0, hold: 3.1, release: 0.05 });
        this.weight(48, 30, 3, 0.55, 1.05, 0.3, 0.02);
        // What is left when the top has been burnt off it: the white.
        this.air('lowpass', 2400, 240, 3, 0.3, 1.05, { attack: 0.12, send: 0.3, out: 0.06 });
        break;
      case 'flood':
        this.flood(n);
        break;
      case 'under': {
        // All the top of the world gone. What air she has, going past her ear; the lamp, through water; pages
        // turning over like slow wings. It goes from the top down.
        desk.giveWay(0.4, 9);
        this.t('slosh', 0.3, 0.5, 0, { lp: 700, send: 0.5 });
        this.t('swell', 0.4, 0.42, 0.1, { lp: 260, send: 0.5, attack: 0.6 });
        this.t('swell', 0.34, 0.36, 4.6, { lp: 200, send: 0.5, attack: 1.4 });
        this.t('bubbles', 0.16, 0.7, 0.5, { lp: 1400, send: 0.3, pan: -0.5 });
        this.t('bubbles', 0.12, 0.56, 3.1, { lp: 900, send: 0.3, pan: 0.45 });
        [1.1, 2.5, 4.1, 6].forEach((at, i) => this.t('pageTurn', 0.17 - i * 0.03, 0.4 - i * 0.03, at, { lp: 900 - i * 170, send: 0.5, pan: (i % 2 ? 1 : -1) * 0.35 }));
        this.air('bandpass', 1300, 380, 5.4, 0.04, 0.2, { attack: 0.5, send: 0.1, q: 1.6, out: 4 });
        // (Her heart is in the piece that plays under this: story.ts, under_water. Two would be somebody else's.)
        break;
      }
      case 'lastWick':
        // Two fingers. It dips, and holds, and thins for as long as it can; and there is no room round it at all.
        desk.giveWay(1, 5);
        this.pinch(0.1);
        this.air('bandpass', 2300, 3600, 2.3, 0.05, 0.22, { attack: 0.05, send: 0, q: 1.2, out: 1.7 });
        this.air('lowpass', 260, 90, 1.7, 0.08, 0.2, { attack: 0.1, send: 0, out: 1.3 });
        this.t('puff', 0.07, 1.1, 2.55, { send: 0, lp: 1800, hold: 0.28, release: 0.2 });
        break;
      case 'waterIn':
        // Black water finding the boards: a slide, and then a low spreading, and the pews beginning to knock.
        desk.giveWay(0.3, 6);
        this.t('slosh', 0.3, 0.55, 0, { lp: 1500, send: 0.5, take: 0 });
        this.t('swell', 0.4, 0.6, 0.4, { lp: 600, send: 0.6 });
        this.t('rush', 0.26, 0.5, 1.7, { attack: 1.8, lp: 900, send: 0.6 });
        this.t('swell', 0.44, 0.5, 4, { lp: 520, send: 0.6 });
        this.weight(44, 36, 7, 0.14, 0.6, 0.3, 2.4);
        [2.1, 3.0, 3.5, 4.7, 5.2, 5.5, 6.4].forEach((at, i) => this.t('hit_wood', 0.12 + i * 0.012, 0.42 + R() * 0.1, at, { lp: 900, send: 0.7, pan: R() * 1.4 - 0.7 }));
        break;
      case 'lampsOut': {
        // Down the wall, a row at a time: each lower than the last, and further.
        const far = Math.min(1, n / 7);
        this.out(far, 0, -0.5 + far * 0.4, 0.42);
        this.out(Math.min(1, far + 0.1), 0.09, 0.1 + far * 0.3, 0.3);
        this.out(Math.min(1, far + 0.15), 0.2, 0.5 - far * 0.2, 0.24);
        break;
      }
      case 'faces':
        // A hall full of people breathing in, and none of them finishing.
        desk.giveWay(0.5, 2.6);
        this.t('hall', 0.42, 0.92, 0, { send: 0.12, pan: -0.25, loose: 0.01 });
        this.t('hall', 0.36, 0.86, 0.02, { send: 0.12, pan: 0.3, loose: 0.01, hold: 1.2, release: 0.02 });
        break;
      case 'waxPull':
        // And then one of them, near enough to touch.
        this.t('squelch', 0.17, 0.42, 0, { send: 0.05, lp: 1100, take: 2 });
        this.t('strap', 0.05, 0.4, 0.12, { send: 0.05, lp: 900 });
        break;
      case 'choirRises': {
        // The sea drawing back, for longer than it should. A chord somebody was already holding. Then a cathedral, with the water
        // coming off it.
        desk.giveWay(0.4, 20);
        this.weight(36, 48, 17, 0.26, 0, 0.4, 8);
        this.t('swell', 0.36, 0.34, 0, { back: true, lp: 460, send: 0.9 });
        this.t('swell', 0.4, 0.36, 6, { back: true, lp: 620, send: 0.9 });
        this.t('groan', 0.3, 0.42, 7, { attack: 1.2, send: 1, lp: 700 });
        const t = desk.now;
        const e = desk.ctx.createGain();
        const f = desk.filter('lowpass', 240, 0.5);
        e.connect(f).connect(desk.place(0, 1));
        f.frequency.setValueAtTime(180, t);
        f.frequency.linearRampToValueAtTime(760, t + 15);
        e.gain.setValueAtTime(0, t + 1);
        e.gain.linearRampToValueAtTime(0.055 * this.trim, t + 11);
        e.gain.setValueAtTime(0.055 * this.trim, t + 15);
        e.gain.linearRampToValueAtTime(0, t + 20);
        // (Open: no third in it, and the ninth just off where it ought to be.)
        for (const [hz, d] of [[73.42, 0], [73.42, 5], [110, -3], [146.83, 3], [164.81, -14], [220, 2]] as const) desk.osc('triangle', hz, t + 1, t + 20.1, e, d);
        this.t('crumble', 0.3, 0.5, 9.4, { send: 1, lp: 1300 });
        [9, 10.2, 11.6, 13.2, 15].forEach((at, i) => this.t('rush', 0.34 - i * 0.04, 0.46 + i * 0.06, at, { attack: 0.7, lp: 1700 + i * 260, send: 0.95, pan: (i % 2 ? 0.55 : -0.55) * (0.4 + R() * 0.6) }));
        [12.2, 13.7, 14.5, 16.4].forEach((at, i) => this.t('slap', 0.26 - i * 0.04, 0.45, at, { lp: 1100, send: 1, pan: R() * 1.6 - 0.8 }));
        break;
      }
      case 'tanks':
        // Twelve tanks, a semitone between each and the next, from all round her, very softly.
        desk.giveWay(0.5, 3.6);
        for (let i = 0; i < 12; i++) this.t('glass', 0.075 - i * 0.002, 0.46 * Math.pow(2, i / 12), 0.08 * i + R() * 0.3, { attack: 0.5 + R() * 0.4, send: 0.9, loose: 0.004, pan: Math.sin(i * 2.4) * 0.8 });
        break;
      case 'kilnStands':
        // Brick getting up off brick. Mortar coming down. The mouth of it drawing in a breath. One groan.
        desk.giveWay(0.5, 4);
        this.weight(52, 30, 3.8, 0.34, 0, 0.4, 0.8);
        this.t('grind', 0.5, 0.52, 0, { attack: 0.3, send: 0.5, pan: -0.3 });
        this.t('grind', 0.5, 0.68, 0.9, { attack: 0.2, send: 0.5, pan: 0.3 });
        this.t('crumble', 0.34, 0.66, 0.8, { send: 0.5 });
        this.t('grains', 0.12, 0.6, 0.6, { send: 0.4, pan: 0.4 });
        this.t('grains', 0.1, 0.5, 1.5, { send: 0.4, pan: -0.4 });
        this.t('roar', 0.42, 0.72, 1.1, { back: true, send: 0.4 });
        this.t('groan', 0.46, 0.4, 2.0, { attack: 0.3, send: 0.7 });
        this.t('crit_stone', 0.5, 0.42, 3.3, { send: 0.7 });
        break;
      case 'branded':
        // A hot brand on stone: `n` strokes, unhurried, and a breath.
        for (let i = 0; i < Math.max(1, n); i++) {
          const at = i * 0.62;
          this.t('carve', 0.1, 0.6, at, { send: 0.3, lp: 2600 });
          this.t('sizzle', 0.13 - i * 0.006, 0.8 - i * 0.02, at + 0.05, { send: 0.3, hold: 0.55, release: 0.3 });
        }
        this.t('breathOut', 0.15, 0.78, Math.max(1, n) * 0.62 + 0.5, { send: 0.3, lp: 3000 });
        break;
      case 'stopped':
        // A bell, and a hand laid on it. Then the crack: a small bright tick going down metal.
        desk.giveWay(0.6, 3);
        this.t('bell_cracked', 0.55, 0.8, 0, { hold: 0.6, release: 0.05, send: 0.7, loose: 0.003 });
        this.weight(92, 60, 0.4, 0.2, 0, 0.4);
        this.t('cloth', 0.2, 0.6, 0.55, { send: 0.1, lp: 1000 });
        for (let i = 0; i < 9; i++) this.t('hit_glass', 0.05 + i * 0.004, 2.1 - i * 0.09, 1.35 + i * 0.045 * (1 - i * 0.03), { hp: 2400, send: 0.5, hold: 0.05, release: 0.03 });
        break;
      case 'ferry':
        // A pole finding the bottom, somewhere out there; again; and a hull whispering along the step.
        [0, 1.25, 2.4].forEach((at, i) => this.t('slosh', 0.09 + i * 0.05, 0.72 + i * 0.05, at, { lp: 700 + i * 900, send: 0.8 - i * 0.2, pan: -0.6 + i * 0.25 }));
        this.t('grind', 0.06, 1.4, 3.1, { lp: 1600, send: 0.4, attack: 0.2 });
        this.t('hit_wood', 0.14, 0.5, 3.9, { lp: 1000, send: 0.5 });
        break;
      case 'row':
        // Forty wicks, end to end, across the water.
        for (let i = 0; i < 12; i++) this.t('catch', 0.05 + 0.012 * Math.sin((i / 11) * 3.14), 0.9 + R() * 0.3, 0.1 + i * 0.17 + R() * 0.05, { pan: -0.8 + i * 0.145, lp: 1300, send: 0.9 });
        break;
      case 'pagesGo':
        // One name to a page, and each page a little less there than the one before.
        for (let i = 0; i < Math.max(1, n); i++) this.t('pageTurn', 0.24 * (1 - (i / Math.max(1, n)) * 0.7), 0.82, i * 1.1, { hp: 100 + i * 260, send: 0.3 });
        break;
      case 'frostGoes':
        this.t('rime', 0.18, 0.5, 0, { attack: 0.3, send: 0.4, hold: 1.7, release: 0.5 });
        this.t('rime', 0.12, 0.42, 1.2, { attack: 0.4, send: 0.5, hold: 1.8, release: 0.9 });
        break;
      case 'linesCut':
        // The great wheel all the way round. The gallery's lamps, one after another, away from you. And a long way over your head, a
        // street catching.
        desk.giveWay(0.4, 6);
        [0, 0.6, 1.2, 1.8].forEach((at, i) => this.t('wheel', 0.1, 0.5 - i * 0.04, at, { send: 0.6, lp: 1800 }));
        this.t('creak', 0.2, 0.5, 0.1, { send: 0.6, take: 0 });
        this.t('groan', 0.16, 0.7, 0.7, { send: 0.7, lp: 900 });
        this.t('steel', 0.2, 0.26, 2.3, { send: 0.8, lp: 900 });
        for (let i = 0; i < 9; i++) this.out(i / 9, 2.7 + i * 0.3, -0.5 + i * 0.11, 0.3);
        for (let i = 0; i < 6; i++) this.t('catch', 0.06, 0.9 + R() * 0.2, 6.2 + i * 0.16, { lp: 800, send: 1, pan: 0.2 + i * 0.1 });
        break;
      case 'poured':
        // A stone jug, tipped; water over a shoulder; the salt fizzing, and sliding; and then a tank of water, settling.
        this.t('glug', 0.2, 0.62, 0, { send: 0.3 });
        this.t('rush', 0.2, 0.95, 0.35, { attack: 0.3, lp: 3200, send: 0.35, hold: 2.6, release: 1.2 });
        this.t('sizzle', 0.06, 0.6, 0.9, { attack: 0.5, hp: 1800, send: 0.3, hold: 2.4, release: 1.4 });
        [1.3, 2.1, 2.9].forEach((at, i) => this.t('grains', 0.09 - i * 0.02, 0.62, at, { send: 0.4, lp: 3000, pan: i * 0.2 - 0.2 }));
        this.t('slosh', 0.12, 0.6, 3.6, { lp: 1200, send: 0.6 });
        this.t('slosh', 0.06, 0.5, 5, { lp: 800, send: 0.7 });
        break;
      case 'inkGoes':
        // A thousand lines letting go of the plaster; then down a stair; then one drop at a time.
        this.air('bandpass', 2600, 700, 2.6, 0.06, 0, { attack: 0.8, q: 0.7, send: 0.5 });
        this.t('grains', 0.06, 0.5, 0.3, { lp: 2600, send: 0.5 });
        this.t('rush', 0.16, 0.8, 1.2, { attack: 0.9, lp: 1500, send: 0.6, pan: 0.3, hold: 1.6, release: 1.4 });
        [4.2, 4.9, 6].forEach((at, i) => this.t('bubbles', 0.09 - i * 0.02, 1.5, at, { hold: 0.1, release: 0.08, lp: 2400, send: 0.9, pan: 0.5 }));
        break;
      case 'ilmComes':
        // Frost drawing in over water to one place; wet pages coming off it; a coat with somebody in it; and he breathes in.
        this.t('rime', 0.16, 0.7, 0, { back: true, send: 0.5, pan: -0.5 });
        this.t('rime', 0.18, 0.62, 0.9, { back: true, send: 0.4, pan: 0.45 });
        [1, 1.6, 2.1, 2.5].forEach((at, i) => this.t('pageTurn', 0.11 + i * 0.025, 0.74, at, { lp: 1900, send: 0.4, pan: (i % 2 ? 1 : -1) * (0.5 - i * 0.12) }));
        this.t('cloth', 0.17, 0.7, 2.8, { lp: 2200, send: 0.2 });
        this.t('breathIn', 0.13, 0.76, 3.3, { lp: 3000, send: 0.2 });
        break;
      case 'treesGo':
        // Hum after hum, the youngest and the highest first; each stops, and there is a dry tick of glass where it was. The last is low.
        for (let i = 0; i < 9; i++) {
          const at = i * 0.62 + i * i * 0.03;
          const pan = Math.sin(i * 2.1) * 0.7 * (1 - i / 9);
          this.t('glass', 0.05 + i * 0.006, 1.02 * Math.pow(0.89, i), at, { attack: 0.18, hold: 0.62, release: 0.03, send: 0.6, pan });
          this.t('hit_glass', 0.05, 1.6 - i * 0.08, at + 0.68, { hp: 1200, hold: 0.06, release: 0.05, send: 0.5, pan });
        }
        break;
      case 'poleFalls':
        // One pole on stone stairs, a long way behind them.
        [0, 0.42, 0.7, 0.88].forEach((at, i) => this.t('hit_wood', 0.17 - i * 0.03, 0.9 + i * 0.05, at, { lp: 1300, hp: 200, send: 1, pan: -0.5 }));
        break;
      case 'firstBreath':
        // The whole sea, out; and it does not come back.
        desk.giveWay(0.6, 8);
        this.t('lastbreath', 0.5, 0.86, 0, { send: 0.7, lp: 2600 });
        this.t('swell', 0.2, 0.34, 0.6, { lp: 360, send: 0.7, attack: 1.6 });
        this.weight(46, 30, 8, 0.14, 0.2, 0.4, 2.4);
        break;
      case 'lens':
        // The lantern opened all the way, and the hall telling her how big it is.
        desk.giveWay(0.5, 5);
        this.t('catch', 0.36, 0.6, 0, { send: 0.7 });
        this.t('roar', 0.4, 0.62, 0.2, { attack: 1.4, send: 1 });
        this.t('roar', 0.34, 0.5, 2, { attack: 1.4, send: 1 });
        this.air('bandpass', 320, 760, 5, 0.16, 0.3, { attack: 2.6, send: 1, q: 1.1 });
        this.weight(52, 66, 4.6, 0.16, 0.2, 0.7, 2);
        break;
    }
  }

  /**
   * The Flood, in four stages, each lower than the one before. First it is only pressure. Then trees, and masonry, a long
   * way off. Then it is in the street: doors, crockery, and one bell pulled under. Then it is over everything.
   */
  private flood(stage: number): void {
    const { desk } = this;
    if (stage <= 1) {
      desk.giveWay(0.35, 5);
      this.weight(34, 46, 6.5, 0.36, 0, 0.3, 3.4);
      this.weight(51, 58, 6.2, 0.14, 0.4, 0.3, 3.6);
      this.t('thunder_far', 0.4, 0.5, 0.8, { attack: 2, send: 0.5 });
    } else if (stage === 2) {
      desk.giveWay(0.4, 5);
      this.weight(46, 40, 6, 0.36, 0, 0.3, 1.6);
      this.t('swell', 0.5, 0.42, 0, { lp: 420, send: 0.7 });
      [0.7, 1.5, 1.9, 3.1].forEach((at, i) => this.t('splinter', 0.3, 0.42 + i * 0.04, at, { lp: 900, send: 1, pan: -0.6 + i * 0.3 }));
      this.t('crumble', 0.42, 0.5, 2.1, { lp: 700, send: 1, pan: 0.4 });
      this.t('groan', 0.3, 0.5, 1.2, { lp: 700, send: 1 });
    } else if (stage === 3) {
      desk.giveWay(0.5, 5.5);
      this.weight(42, 34, 6.5, 0.4, 0, 0.3, 0.5);
      this.t('rush', 0.6, 0.62, 0, { attack: 0.5, lp: 2600, send: 0.5 });
      this.t('rush', 0.55, 0.5, 2, { attack: 0.8, lp: 1900, send: 0.5 });
      this.t('doorShut', 0.4, 0.62, 0.5, { send: 0.6, pan: -0.5 });
      this.t('ironDoor', 0.26, 0.7, 1.4, { send: 0.6, pan: 0.5 });
      [1.2, 1.32, 1.5, 1.95, 2.6].forEach((at) => this.t('hit_glass', 0.16, 0.7 + R() * 0.3, at, { lp: 3000, send: 0.5, pan: R() - 0.5 }));
      this.sink('bell', 0.5, 0.8, 0.42, 3.4, 2.2, [2200, 180]);
      this.t('slosh', 0.4, 0.5, 3.2, { lp: 1600, send: 0.5 });
    } else {
      desk.giveWay(0.5, 6);
      this.weight(38, 24, 7.5, 0.46, 0, 0.3, 0.6);
      this.t('rush', 0.55, 0.42, 0, { attack: 0.3, lp: 900, send: 0.5 });
      this.t('swell', 0.6, 0.36, 0.6, { lp: 420, send: 0.6 });
      this.t('groan', 0.3, 0.34, 1, { lp: 420, send: 0.7 });
      this.sink('rush', 0.5, 0.5, 0.26, 5.4, 1.8, [800, 110], 0.5);
    }
  }
}

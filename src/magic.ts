// What magic sounds like: bronze, breath, glass, water, paper, bowed strings. One sound in flight and one on landing for
// every motif in looks.ts, and one for each thing that can be laid on somebody.
//
// A move is a gesture (its motif: jaws, a tide, a cloth let fall) in somebody's coat (whose it is: Sera's lamp, Bryn's
// salt, a foe's own stuff gone bad). The gesture is a recipe below; the coat only says which takes it reaches for. So
// there are 29 gestures and 13 coats here, and not 280 sounds.
//
// Three weights: 1 is close and has no floor under it; 2 has a body, a breath after the contact; 3 has a moment of
// nothing first, then a lower body and what falls after. Bigger is longer and lower, never only louder.
//
// Times are the drawing's (fx.ts, lit/motifs.ts): a move sets off at 0 and is there at 0.62 (Ilm's at 0.52); a landing
// counts from when it arrives.

import type { Desk, TakeOpts } from './desk';

// ------------------------------------------------------------------ whose it is

type CoatName = 'lamp' | 'salt' | 'ink' | 'ash' | 'book' | 'pane' | 'bronze' | 'choir' | 'green' | 'dust' | 'storm' | 'throat' | 'flask';

/** What somebody's magic is made of: what crosses the air, what touches, what is left, what sings, what is given, what falls, and their own small sound. */
interface Coat {
  air: string;
  touch: string;
  rest: string;
  voice: string;
  give: string;
  grain: string;
  own: string;
  /** Their voice's pitch, against the take's. */
  sing?: number;
}

const COATS: Record<CoatName, Coat> = {
  // Sera: lamp oil, a wick, and a breath.
  lamp: { air: 'm_torch', touch: 'm_match', rest: 'm_flame', voice: 'm_flame', give: 'm_flame', grain: 'm_match', own: 'lantern' },
  // Bryn: brine and what it leaves.
  salt: { air: 'm_shingle', touch: 'm_wave', rest: 'm_salt', voice: 'm_choir', give: 'm_pour', grain: 'm_salt', own: 'm_salt', sing: 0.84 },
  // Linnet: a nib, rag paper, and half a word.
  ink: { air: 'm_nib', touch: 'm_sheet', rest: 'm_nib', voice: 'm_whisper', give: 'm_leaves', grain: 'm_nib', own: 'pen' },
  // Odalys: draught, wood giving, coals.
  ash: { air: 'm_torch', touch: 'm_snap', rest: 'm_coal', voice: 'm_flame', give: 'm_coal', grain: 'm_coal', own: 'm_puff', sing: 0.7 },
  // Ilm: leaves, a cover, and his own low voice under them.
  book: { air: 'm_leaves', touch: 'bookClose', rest: 'm_chant', voice: 'm_chant', give: 'm_leaves', grain: 'm_drop', own: 'pageTurn' },
  // Wren: a wet rim, a splinter, green wood.
  pane: { air: 'm_rim', touch: 'm_shard', rest: 'm_creak', voice: 'm_rim', give: 'm_rim', grain: 'm_shard', own: 'hit_glass' },
  // Tollen, and everything that was cast.
  bronze: { air: 'm_bronze', touch: 'hit_bell', rest: 'm_bronze', voice: 'm_bronze', give: 'm_bronze', grain: 'hit_tin', own: 'hit_bell' },
  // The Choir and what it left: breath going the wrong way, half-words, women.
  choir: { air: 'm_inhale', touch: 'm_teeth', rest: 'm_whisper', voice: 'm_choir', give: 'm_choir', grain: 'm_nib', own: 'm_whisper' },
  // What grows.
  green: { air: 'm_creak', touch: 'm_snap', rest: 'm_leaves', voice: 'm_groan', give: 'm_leaves', grain: 'm_leaves', own: 'm_snap', sing: 1.1 },
  // Cloth, stone and dust: whatever has no light in it at all.
  dust: { air: 'm_fall', touch: 'm_fall', rest: 'm_grit', voice: 'm_groan', give: 'm_sigh', grain: 'm_grit', own: 'm_fall' },
  storm: { air: 'm_wind', touch: 'm_sheet', rest: 'm_wind', voice: 'm_wind', give: 'm_wind', grain: 'm_drop', own: 'm_wind' },
  // An animal's.
  throat: { air: 'm_cough', touch: 'm_wet', rest: 'm_rope', voice: 'm_groan', give: 'm_groan', grain: 'm_grit', own: 'm_groan', sing: 1.15 },
  flask: { air: 'm_cork', touch: 'm_cork', rest: 'm_pour', voice: 'm_sigh', give: 'm_pour', grain: 'm_salt', own: 'm_gulp' },
};

const CASTER: Record<string, CoatName> = { sera: 'lamp', bryn: 'salt', linnet: 'ink', odalys: 'ash', ilm: 'book', wren: 'pane', tollen: 'bronze' };

/** Moves whose stuff is not what their element or their maker would say. */
const OWN: Record<string, CoatName> = {
  'item:tonic': 'flask', 'item:ether': 'flask', 'item:draught': 'flask', 'item:oil': 'lamp', 'item:salt': 'salt',
  griefJar: 'flask', lampblack: 'dust', glassRain: 'pane', weirSong: 'salt', lullaby: 'choir', cradleSong: 'choir', bellHush: 'bronze', theHour: 'bronze',
  'k:Weeps': 'salt', 'k:Rattle of Names': 'dust', 'k:Brine Spit': 'salt', 'k:Dust of Wings': 'dust', 'k:Shouts': 'throat', 'k:Says It Again': 'throat', 'k:Hiss of the Reeds': 'green',
  'k:Coils': 'throat', 'k:Steals the Light': 'lamp', 'k:Warms Its Hands': 'ash', 'k:Spores': 'dust', 'k:Raps on the Glass': 'pane', 'k:Throws You a Line': 'dust', 'k:Service at Eleven': 'choir',
  'k:Calls to Be Let In': 'choir', 'k:The Letting Song': 'choir', 'k:Never Mind': 'salt', 'k:Thinks of Legs': 'throat', 'k:Tries Having Teeth': 'throat', 'k:Bites': 'throat',
  'b:Every Name at Once': 'choir', 'b:Bite': 'throat', 'b:Sleeps': 'throat', 'b:Draws Breath': 'throat', 'b:The First Song': 'choir', 'b:Root-whip': 'green', 'b:Harmony': 'choir', 'b:Her Part': 'choir', 'b:Held Note': 'choir',
};

/** A foe's stuff, by the ink it is drawn in, where its element says nothing. (INK's names, by hue.) */
function stuffOf(ink: number): CoatName {
  const r = (ink >> 16) & 255;
  const g = (ink >> 8) & 255;
  const b = ink & 255;
  const hi = Math.max(r, g, b);
  const lo = Math.min(r, g, b);
  if (hi - lo < 44) return 'dust';
  if (hi === r) return b > g ? 'choir' : g > r * 0.62 ? 'bronze' : 'ash';
  if (hi === g) return b > r * 1.12 ? 'salt' : 'green';
  return r > g ? 'ink' : 'salt';
}

/**
 * A move's voice, for `spell`: its gesture, its coat, whether it has gone bad, how long it is in the air and how long
 * it waits first, and a grain of its own so that two moves of one kind and one maker are still two moves. Pure: it
 * rolls no dice.
 */
export function voiceOf(key: string, look: { m: string; ink: number }, element: string, who: string, party: boolean, wait = 0): string {
  let coat = OWN[key];
  if (!coat && party) coat = CASTER[who];
  coat ??= element === 'radiant' ? 'lamp' : element === 'ember' ? 'ash' : element === 'frost' ? 'salt' : element === 'verdant' ? 'green' : element === 'umbral' ? 'choir' : element === 'storm' ? (stuffOf(look.ink) === 'bronze' || look.m === 'song' || look.m === 'nova' ? 'bronze' : 'storm') : stuffOf(look.ink);
  let h = 7;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) % 997;
  return `${look.m}/${coat}/${party ? '' : '!'}${party && who === 'ilm' ? '@' : ''}/${h % 9}/${wait}`;
}

/** What comes when something lands with no look of its own (two acting as one, weather). */
export function bareVoice(element: string, who = ''): string {
  const m = element === 'ember' ? 'smoulder' : element === 'frost' ? 'tide' : element === 'storm' ? 'shock' : element === 'radiant' ? 'flare' : element === 'verdant' ? 'bloom' : element === 'umbral' ? 'sink' : 'slam';
  const c = CASTER[who] ?? (element === 'ember' ? 'ash' : element === 'frost' ? 'salt' : element === 'storm' ? 'storm' : element === 'radiant' ? 'lamp' : element === 'verdant' ? 'green' : element === 'umbral' ? 'choir' : 'dust');
  return `${m}/${c}//4/0`;
}

// ------------------------------------------------------------------ one move, as it is being made

interface Cast {
  /** Seconds from now that it begins. */
  at: number;
  pan: number;
  p: 1 | 2 | 3;
  name: CoatName;
  c: Coat;
  bad: boolean;
  /** Everything's pitch: lower for the great ones, lower and duller for what has gone bad. */
  rate: number;
  /** Seconds in the air, and when the air must be empty again. */
  T: number;
  E: number;
}

interface Lay extends TakeOpts {
  /** Do not lower it with the rest. */
  true?: boolean;
}

/** How loud each landing is at each weight, so that all of them sit together (measured: see docs/SOUND.md). */
const TRIM: Record<string, [number, number, number]> = {
  bloom: [0.99, 1.24, 1.19], call: [1.11, 1.12, 1.19], drain: [0.79, 1.18, 1.17], flare: [0.83, 0.95, 1.0], grip: [0.78, 0.95, 1.04],
  gust: [0.92, 1.07, 1.42], hail: [0.79, 0.98, 0.91], jaws: [0.43, 0.58, 0.81], lash: [0.73, 0.91, 0.62], mend: [0.7, 0.72, 0.82],
  nova: [0.65, 0.7, 0.83], pages: [0.67, 0.76, 0.79], prism: [1.4, 1.52, 1.85], rake: [1.07, 1.18, 1.24], rally: [0.64, 0.65, 0.92],
  script: [0.84, 1.18, 1.19], shell: [1.14, 0.91, 1.06], shock: [0.94, 0.96, 1.16], sink: [0.89, 0.84, 0.88], slam: [0.76, 0.63, 0.89],
  smoulder: [0.7, 0.87, 1.05], song: [0.88, 1.08, 0.98], spray: [1.04, 1.36, 1.49], stamp: [0.57, 0.58, 0.87], steal: [2.4, 2.4, 2.4],
  sweep: [0.85, 0.88, 1.19], thrust: [1.1, 0.96, 0.99], tide: [0.99, 1.05, 1.33], veil: [0.68, 0.82, 0.88],
};
const TRIM_GO: Record<string, [number, number, number]> = {
  bloom: [1.32, 0.9, 0.85], call: [0.65, 0.91, 0.92], drain: [0.38, 0.56, 0.91], flare: [2.11, 1.97, 2.28], grip: [1.65, 1.8, 1.47],
  gust: [0.96, 1.27, 1.03], hail: [1.54, 1.56, 1.89], jaws: [0.48, 0.54, 0.61], lash: [0.64, 0.69, 0.79], mend: [0.84, 0.97, 0.89],
  nova: [0.75, 0.79, 1.26], pages: [0.43, 0.5, 0.6], prism: [1.49, 2.15, 3], rake: [0.41, 0.47, 0.62], rally: [0.84, 0.99, 1.06],
  script: [0.5, 0.76, 0.71], shell: [0.7, 0.78, 0.84], shock: [0.73, 0.84, 0.9], sink: [0.56, 0.67, 0.79], slam: [0.62, 0.78, 1.03],
  smoulder: [0.71, 0.67, 0.73], song: [1.27, 1.35, 1.51], spray: [0.48, 0.59, 0.7], stamp: [0.82, 1.01, 0.94], steal: [0.52, 0.56, 0.46],
  sweep: [0.97, 1.2, 1.2], thrust: [1.27, 1.59, 1.47], tide: [0.75, 0.89, 0.81], veil: [0.72, 0.74, 0.8],
};

export class Magic {
  constructor(private readonly desk: Desk) {}

  private last = { motif: '', t: -9, n: 0 };
  private laid = { what: '', t: -9, n: 0 };
  private level = 1;
  private body?: PeriodicWave;

  // ---------------------------------------------------------------- what they are made with

  /** A take, in this move's voice. */
  lay(k: Cast, key: string, o: Lay = {}): void {
    const rate = (o.rate ?? 1) * (o.true ? 1 : k.rate);
    const lp = k.bad ? Math.min(o.lp ?? 3600, 3600) : o.lp;
    this.desk.take(key, { ...o, rate, lp, gain: (o.gain ?? 0.3) * this.level, at: Math.max(0, k.at + (o.at ?? 0)), pan: o.pan ?? k.pan, send: o.send ?? (k.p === 3 ? 0.6 : k.p === 2 ? 0.48 : 0.36), loose: o.loose ?? 0.025 });
  }

  /** A take that is over by `end`, growing towards it: what is on its way. */
  until(k: Cast, key: string, end: number, o: Lay = {}): void {
    const buf = this.desk.takes.get(key)?.[0];
    if (!buf) return;
    const len = Math.min(end, o.hold ?? 9, buf.duration / ((o.rate ?? 1) * (o.true ? 1 : k.rate)));
    this.lay(k, key, { ...o, at: end - len, attack: o.attack ?? len * 0.7, hold: len, release: o.release ?? 0.035 });
  }

  /** Weight: a low body and the air it moves. Its second and third harmonics are for speakers that cannot reach it. */
  weight(k: Cast, f: number, len: number, gain: number, at = 0, attack = 0.014): void {
    const { desk } = this;
    const t = desk.now + 0.003 + k.at + at;
    const out = desk.place(k.pan * 0.4, 0.25);
    // (One oscillator with its harmonics in it, not three.)
    this.body ??= desk.ctx.createPeriodicWave(new Float32Array(4), new Float32Array([0, 0.55, 0.3, 0.14]), { disableNormalization: true });
    const b = desk.ctx.createGain();
    b.connect(out);
    desk.env(b, t, gain * this.level, attack, len * 0.18, len * 0.82);
    const o = desk.osc('sine', f * 1.12, t, t + len + 0.05 + attack, b);
    o.setPeriodicWave(this.body);
    o.frequency.exponentialRampToValueAtTime(f * 0.9, t + attack + len * 0.6);
    const lp = desk.filter('lowpass', f * 3.2, 0.5);
    const g = desk.ctx.createGain();
    lp.connect(g).connect(out);
    desk.env(g, t, gain * 0.4 * this.level, attack * 1.5, len * 0.1, len * 0.7);
    desk.hiss(t, t + len + attack + 0.05, lp);
  }

  /** A held low tone that leans from one pitch to another: a weight coming on, or a breath let go. */
  lean(k: Cast, from: number, to: number, len: number, gain: number, at = 0, attack = 0.3): void {
    const { desk } = this;
    const t = desk.now + 0.003 + k.at + at;
    const lp = desk.filter('lowpass', Math.max(from, to) * 2.6, 0.4);
    const g = desk.ctx.createGain();
    lp.connect(g).connect(desk.place(k.pan * 0.6, 0.55));
    desk.env(g, t, gain * this.level, attack, len * 0.55, len * 0.6);
    for (const d of [-5, 4]) {
      const o = desk.osc('triangle', from, t, t + len * 1.3 + attack, lp, d);
      o.frequency.setValueAtTime(from, t + len * 0.3);
      o.frequency.exponentialRampToValueAtTime(to, t + len * 0.62);
    }
  }

  /** A heart: two soft knocks, and again. */
  heart(k: Cast, beats: number, gain: number, at = 0, gap = 0.62): void {
    for (let i = 0; i < beats; i++) {
      this.lay(k, 'm_drum', { at: at + i * gap, rate: 0.95, true: true, gain, lp: 260, hold: 0.22, release: 0.12, send: 0.2 });
      this.lay(k, 'm_drum', { at: at + i * gap + 0.17, rate: 1.12, true: true, gain: gain * 0.62, lp: 260, hold: 0.2, release: 0.12, send: 0.2 });
    }
  }

  /** Ears ringing: hardly there, and gone again. */
  ring(k: Cast, len: number): void {
    const t = this.desk.now + 0.003 + k.at;
    const g = this.desk.ctx.createGain();
    g.connect(this.desk.place(k.pan * 0.3, 0.2));
    this.desk.env(g, t, 0.006 * this.level, 0.08, len * 0.3, len * 0.8);
    this.desk.osc('sine', 2930, t, t + len * 1.3 + 0.1, g);
  }

  /** The first few hundredths of a second of something torn: only the edge of it. */
  crack(k: Cast, len: number): void {
    const t = this.desk.now + 0.003 + k.at;
    const hp = this.desk.filter('bandpass', 2600, 0.4);
    const g = this.desk.ctx.createGain();
    hp.connect(g).connect(this.desk.place(k.pan, 0.5));
    this.desk.env(g, t, 0.34 * this.level, 0.002, len * 0.4, len);
    this.desk.hiss(t, t + len * 1.5 + 0.03, hp);
  }

  /** The music thins, so that what comes is heard. */
  hush(k: Cast, depth: number, hold: number, at = 0): void {
    this.desk.giveWay(depth, hold, k.at + at);
  }

  // ---------------------------------------------------------------- what is called

  /**
   * A spell or a move: on its way, or landing. `motif` is a voice (voiceOf), or a gesture alone, which is then nobody's
   * in particular. `power` 1 a blow, 2 a heavy one or one on everybody, 3 the worst there is. `x` is a page cell, 0 to
   * 160. False if there is no recipe for it, or its takes are not here.
   */
  spell(motif: string, phase: 'go' | 'land', power = 1, x = 80): boolean {
    if (!this.desk.takes.has('m_rip')) return false;
    const [m, coat = 'dust', marks = '', grain = '4', wait = '0'] = motif.split('/');
    const go = GO[m];
    const land = LAND[m];
    if (!go || !land) return false;
    const now = this.desk.now;
    const p = (power >= 3 ? 3 : power >= 2 ? 2 : 1) as 1 | 2 | 3;
    const bad = marks.includes('!');
    const T = marks.includes('@') ? 0.52 : 0.62;
    const name = (coat in COATS ? coat : 'dust') as CoatName;
    const k: Cast = {
      at: Number(wait) || 0,
      pan: Math.max(-0.75, Math.min(0.75, (x - 80) / 110)),
      p,
      name,
      c: COATS[name],
      bad,
      rate: [1, 1, 0.89, 0.78][p] * (bad ? 0.86 : 1) * (0.93 + Number(grain) * 0.0175),
      T,
      E: T - [0, 0.035, 0.07, 0.14][p],
    };
    if (phase === 'go') {
      this.level = (TRIM_GO[m] ?? [1, 1, 1])[p - 1];
      if (p === 3) this.hush(k, 0.35, 0.8, Math.max(0, T - 0.2));
      go.call(this, k);
      this.level = 1;
      return true;
    }
    k.at = 0;
    // One move on several of them is one sound, answered from each of the others: not three of it at once.
    if (this.last.motif === motif && now - this.last.t < 0.05) {
      this.last.n += 1;
      this.lay(k, m === 'mend' ? 'm_sigh' : k.c.touch, { at: 0.05 + this.last.n * 0.065, gain: 0.16, hold: 0.4, release: 0.25, rate: 0.95 });
      return true;
    }
    this.last = { motif, t: now, n: 0 };
    this.level = (TRIM[m] ?? [1, 1, 1])[p - 1];
    // The fight's own music stands back for every spell: a little for a small one.
    this.hush(k, [0, 0.2, 0.3, 0.42][p], [0, 0.35, 0.5, 0.7][p]);
    land.call(this, k);
    this.level = 1;
    return true;
  }

  /**
   * Something laid on somebody, or lifted from them (burn, slow, ward, silence, unmade...). After a move it waits for
   * the move to finish speaking, and says nothing the move has said. False if there is nothing here for it.
   */
  state(what: string, on: boolean, x = 80): boolean {
    const f = STATE[what];
    if (!f || !this.desk.takes.has('m_rip')) return false;
    const now = this.desk.now;
    const after = now - this.last.t;
    if (on && after < 0.25 && SAID[this.last.motif.split('/')[0]]?.includes(what)) return true;
    const k: Cast = { at: after < 0.12 ? 0.32 : 0, pan: Math.max(-0.75, Math.min(0.75, (x - 80) / 110)), p: 1, name: 'dust', c: COATS.dust, bad: false, rate: 1, T: 0, E: 0 };
    // Several at once: the first is heard, the next two fainter, and a crowd is not a crowd of sounds.
    const key = `${what}${on}`;
    if (now - this.laid.t < 0.05) this.laid.n += 1;
    else this.laid = { what: key, t: now, n: 0 };
    const n = this.laid.n;
    if (n > 2 || (n > 0 && this.laid.what === key && n > 1)) return true;
    k.at += n * 0.16;
    this.level = (STATE_TRIM[on ? what : `-${what}`] ?? 1) * (n ? 0.55 : 1);
    f.call(this, k, on);
    this.level = 1;
    return true;
  }
}

/** What a move has already said by landing: the ward is the shell closing, the haste is the breath. */
const SAID: Record<string, string[]> = { shell: ['ward', 'taunt'], rally: ['haste', 'kindled'], smoulder: ['burn'], mend: ['heal', 'regen'], flare: ['heal'], pages: ['heal'], song: ['heal'] };
/** How loud each thing laid on somebody is, and lifted (`-`), against the rest: under the blows, and the bad ones no louder than the good (measured, as TRIM). */
const STATE_TRIM: Record<string, number> = {
  slow: 0.42, '-slow': 0.95, spit: 0.7, burn: 0.85, '-burn': 1, unmade: 1.5, '-unmade': 1.7, '-graft': 0.6, ward: 1.25, '-ward': 1.25, kindled: 0.6, '-lamp': 1.3, word: 0.75, '-word': 1.2, house: 0.85,
};

/** What can be seen to be on somebody, for `Marks`. */
interface Marked {
  uid: string;
  hp: number;
  statuses: ReadonlyArray<{ kind: string }>;
  unmade: number;
  guard: boolean;
  kindled: number;
  thorns: number;
  taunt: number;
  grafted?: number;
}

/** What is on whom, remembered from one moment to the next, so that a thing lifted is heard as well as a thing laid on. It only looks. */
export class Marks {
  private readonly was = new Map<string, { on: Set<string>; unmade: number }>();
  private field: { flame: number; oil: number; cut: number; houses: number } | null = null;

  /** What has changed on these since last time. The fallen are forgotten in silence, and nobody is heard the first time they are seen. */
  changes<U extends Marked>(units: Iterable<U>): Array<{ u: U; what: string; on: boolean }> {
    const out: Array<{ u: U; what: string; on: boolean }> = [];
    for (const u of units) {
      const on = new Set(u.statuses.map((s) => s.kind));
      if (u.guard) on.add('guard');
      if (u.kindled > 0) on.add('kindled');
      if (u.thorns > 0) on.add('thorns');
      if (u.taunt > 0) on.add('taunt');
      if (u.grafted) on.add('graft');
      const w = this.was.get(u.uid);
      this.was.set(u.uid, { on, unmade: u.unmade });
      if (!w || u.hp <= 0) continue;
      if (u.unmade !== w.unmade) out.push({ u, what: 'unmade', on: u.unmade > w.unmade });
      for (const k of on) if (!w.on.has(k)) out.push({ u, what: k, on: true });
      for (const k of w.on) if (!on.has(k)) out.push({ u, what: k, on: false });
    }
    return out;
  }

  /** And on the field itself: the lantern, a word cut out of the menus, a house read up. */
  fieldChanges(flame: number, oil: number, cut: number, houses: number): Array<{ what: string; on: boolean }> {
    const f = this.field;
    this.field = { flame, oil, cut, houses };
    if (!f) return [];
    const out: Array<{ what: string; on: boolean }> = [];
    if (oil - f.oil > 15) out.push({ what: 'oil', on: true });
    else if (flame !== f.flame) out.push({ what: 'lamp', on: flame > f.flame });
    if (cut !== f.cut) out.push({ what: 'word', on: cut > f.cut });
    if (houses > f.houses) out.push({ what: 'house', on: true });
    return out;
  }
}

type Recipe = (this: Magic, k: Cast) => void;
const by = <A>(k: Cast, one: A, two: A, three: A): A => (k.p === 1 ? one : k.p === 2 ? two : three);
/** A small wander, so that no two of a thing are the same. (The desk's dice, never the fight's.) */
const loose = (a: number): number => (Math.random() - 0.5) * 2 * a;

// ------------------------------------------------------------------ on its way

const GO: Record<string, Recipe> = {
  // A mouth opening. Nothing crosses the air.
  jaws(k) {
    this.lay(k, 'm_wet', { at: k.E - 0.22, gain: 0.3, rate: 0.85, hold: 0.2, release: 0.08 });
    if (k.p > 1) this.until(k, 'm_teeth', k.E, { gain: 0.1, hold: 0.4, lp: 2600, rate: 0.8 });
  },
  // Three short cuts at the air, uneven, each lower.
  rake(k) {
    [[0.33, 1.12, 0.3], [0.2, 0.98, 0.34], [0.08, 0.84, 0.4]].forEach(([b, r, g]) => this.lay(k, 'm_cut', { at: k.E - b, rate: r, gain: g, hold: 0.16, release: 0.07 }));
    this.until(k, k.c.air, k.E, { gain: 0.09, hold: 0.34, hp: 500 });
  },
  // A weight leaving the ground, and then nothing at all.
  slam(k) {
    this.lay(k, 'm_fall', { at: 0.02, gain: 0.26, rate: 0.9, hold: 0.36, release: 0.2 });
    this.until(k, 'm_inhale', k.T - 0.24, { gain: 0.2, rate: 0.85, lp: 2600, release: 0.05 });
  },
  // Rope, or a wet hand, along the ground.
  grip(k) {
    this.until(k, 'm_rope', k.E, { gain: 0.36, rate: 1.05, hold: 0.55 });
    this.until(k, k.name === 'ash' ? 'm_coal' : 'm_shingle', k.E, { gain: 0.16, lp: 1700, hold: 0.5 });
  },
  // The voice itself, already coming outward.
  song(k) {
    this.until(k, k.c.voice, k.E, { gain: 0.34, rate: k.c.sing ?? 1, attack: 0.42, release: 0.05, send: 0.9 });
  },
  // A nib, fast and then faster.
  script(k) {
    this.until(k, k.name === 'choir' ? 'm_whisper' : 'm_nib', k.E * 0.6, { gain: 0.24, rate: 1.05, attack: 0.05, hold: 0.32 });
    this.until(k, k.name === 'choir' ? 'm_whisper' : 'm_nib', k.E, { gain: 0.36, rate: 1.35, attack: 0.05, hold: 0.26 });
  },
  // A throat opening on something with grit in it.
  spray(k) {
    this.lay(k, 'm_cough', { at: 0.05, gain: 0.32, hold: k.E - 0.06, release: 0.12, rate: k.bad ? 0.85 : 1.05 });
    this.until(k, k.c.rest, k.E, { gain: 0.16, attack: 0.3, hp: 300 });
  },
  // The wrong way: from them to it, louder and never higher.
  drain(k) {
    this.until(k, 'm_teeth', k.E, { gain: 0.34, rate: 0.72, attack: 0.5 });
    this.until(k, 'm_flame', k.E, { gain: 0.1, rate: 0.8, attack: 0.05 });
  },
  // A wet finger on glass, finding its note.
  prism(k) {
    this.until(k, 'm_rim', k.E, { gain: 0.3, rate: 1.2, attack: 0.42, release: 0.05 });
  },
  // Something long coming round low, from the far side.
  sweep(k) {
    this.lay(k, 'm_swing', { at: 0.05, gain: 0.3, rate: 0.72, pan: -k.pan, attack: 0.15, hold: 0.4, release: 0.2 });
    this.until(k, 'm_swing', k.E, { gain: 0.42, rate: 0.85, hold: 0.36, pan: 0, attack: 0.2, back: true });
  },
  // A held breath, and one straight pull of air.
  thrust(k) {
    this.until(k, 'm_inhale', k.E - 0.2, { gain: 0.14, rate: 1.05, hold: 0.26, release: 0.02 });
    this.until(k, 'm_cut', k.E, { gain: 0.4, rate: 0.95, hold: 0.15, back: true });
  },
  // Nothing travels. The air over them thickens.
  sink(k) {
    this.lean(k, 98, 73.4, k.E * 0.62, 0.14, 0, 0.16);
    this.until(k, 'm_rub', k.E, { gain: 0.2, rate: 0.9, attack: 0.4 });
  },
  // Air drawn up past you.
  flare(k) {
    this.until(k, 'm_torch', k.E, { gain: 0.5, rate: 0.85, attack: 0.4, take: 1 });
    this.until(k, 'm_inhale', k.E, { gain: 0.12, attack: 0.4 });
  },
  // A sign scraped on the floor.
  call(k) {
    this.lay(k, 'm_brick', { at: 0.08, gain: 0.32, hold: 0.24, release: 0.08, rate: 1.05 });
    this.until(k, 'm_brick', k.E, { gain: 0.36, hold: 0.24, rate: 0.85, attack: 0.05 });
  },
  // Hands, or plates, gathering.
  shell(k) {
    this.until(k, 'cloth', k.E, { gain: 0.2, hold: 0.34, attack: 0.1 });
    this.until(k, k.c.rest, k.E, { gain: 0.15, hold: 0.28, lp: 3000 });
  },
  // Breath on coals.
  smoulder(k) {
    this.until(k, 'm_sigh', k.E, { gain: 0.3, rate: 0.85, lp: 1400, attack: 0.3, take: 1 });
    this.until(k, 'm_coal', k.E, { gain: 0.09, attack: 0.4 });
  },
  // The gesture is the flight: wind, far and then here. It does not stop for the landing.
  gust(k) {
    this.lay(k, 'm_wind', { at: 0, gain: 0.5, rate: 0.95, pan: -k.pan * 0.6, attack: k.T, hold: k.T + 0.45, release: 0.4 });
  },
  steal(k) {
    this.lay(k, 'm_cut', { at: k.E - 0.16, gain: 0.3, rate: 1.05, hold: 0.13, release: 0.05 });
    this.lay(k, 'm_fall', { at: k.E - 0.13, gain: 0.14, rate: 1.4, hold: 0.12, release: 0.05, take: 1 });
  },
  // Uncoiling.
  lash(k) {
    this.until(k, k.name === 'green' ? 'm_creak' : k.name === 'salt' || k.name === 'bronze' ? 'm_chain' : 'm_rope', k.E, { gain: 0.3, hold: 0.32, rate: 1.1, attack: 0.12 });
  },
  // A cork, a hand laid down, a flame leaned closer.
  mend(k) {
    if (k.name === 'flask') this.lay(k, 'm_cork', { at: 0.05, gain: 0.3, hold: 0.4, release: 0.15 });
    else this.until(k, k.c.give, k.E, { gain: 0.17, hold: 0.42, attack: 0.3, lp: 2400 });
    this.lay(k, 'm_fall', { at: k.E - 0.3, gain: 0.12, rate: 0.95, hold: 0.24, release: 0.1, take: 1 });
  },
  // One of them breathes in.
  rally(k) {
    if (k.bad) this.until(k, k.c.voice, k.E, { gain: 0.26, rate: k.c.sing ?? 1, hold: 0.45 });
    else this.until(k, 'm_inhale', k.E, { gain: 0.3, rate: 1, hold: 0.5 });
  },
  // Something above lets go; the first of it is here.
  hail(k) {
    this.until(k, 'm_wind', k.T - 0.14, { gain: 0.12, hp: 1500, rate: 1.1, take: 0, attack: 0.3 });
    [0.2, 0.13, 0.05].forEach((b, i) => this.lay(k, k.c.grain, { at: k.T - b + loose(0.02), gain: 0.06 + i * 0.03, rate: 1.1 + loose(0.12), hold: 0.1, release: 0.06, pan: k.pan + loose(0.3), lp: 2600 + i * 900 }));
  },
  // Ground parting.
  bloom(k) {
    this.until(k, 'm_grit', k.E, { gain: 0.3, rate: 0.7, lp: 1000, attack: 0.35 });
    this.until(k, 'm_creak', k.E, { gain: 0.12, rate: 0.8, attack: 0.3, hold: 0.35 });
  },
  // A page corner lifting; then the air goes dead.
  shock(k) {
    if (k.name === 'book') this.lay(k, 'pageTurn', { at: 0.04, gain: 0.2 });
    this.until(k, 'm_wind', k.T - 0.1, { gain: 0.2, rate: 0.8, take: 1, attack: 0.36, release: 0.01 });
    this.hush(k, 0.5, 0.12, k.T - 0.12);
  },
  // Water drawn back over stones.
  tide(k) {
    this.until(k, 'm_shingle', k.E, { gain: 0.42, rate: k.name === 'ink' ? 0.7 : 0.95, lp: k.name === 'ink' ? 900 : 4200, attack: 0.3, release: 0.06 });
  },
  // Everything drawn to one point.
  nova(k) {
    this.until(k, 'm_gong', k.E, { gain: 0.4, attack: 0.5, hold: 0.58, rate: 1.1 });
    this.until(k, k.c.air, k.E, { gain: 0.24, attack: 0.4, hold: 0.45 });
  },
  // An arm raised.
  stamp(k) {
    this.lay(k, 'cloth', { at: k.E - 0.4, gain: 0.2, hold: 0.24, release: 0.08 });
    this.until(k, 'm_press', k.E, { gain: 0.13, hold: 0.2, rate: 0.9 });
  },
  // Leaves lifting off a book.
  pages(k) {
    this.until(k, 'm_leaves', k.E, { gain: 0.3, attack: 0.28 });
    this.lay(k, 'pageTurn', { at: 0.06, gain: 0.16 });
  },
  // Cloth let fall from a height.
  veil(k) {
    this.until(k, 'm_fall', k.E, { gain: 0.3, rate: 0.75, hold: 0.42, attack: 0.26, lp: 1800, take: 1, release: 0.08 });
  },
};

// ------------------------------------------------------------------ and there

const LAND: Record<string, Recipe> = {
  // Teeth meeting through cloth.
  jaws(k) {
    this.lay(k, 'm_bite', { gain: 0.62 });
    this.weight(k, by(k, 92, 74, 54), by(k, 0.14, 0.3, 0.6), by(k, 0.16, 0.3, 0.36), by(k, 0, 0.02, 0.02));
    this.lay(k, k.c.touch, { gain: 0.15, hold: 0.2, release: 0.12, lp: 2600 });
    // Shaken, twice.
    if (k.p > 1) [0.19, 0.36].forEach((at, i) => this.lay(k, 'm_rip', { at, gain: 0.26 - i * 0.07, rate: 0.72, hold: 0.13, release: 0.07, lp: 3200 }));
    // And a second set, late.
    if (k.p === 3) {
      this.lay(k, 'm_bite', { at: 0.56, gain: 0.5, rate: 0.72 });
      this.weight(k, 44, 0.7, 0.26, 0.58);
    }
  },
  // Canvas, or paper, in strips. The last one catches.
  rake(k) {
    const n = k.p === 3 ? 5 : 3;
    const key = k.name === 'ink' || k.name === 'book' ? 'm_sheet' : 'm_rip';
    for (let i = 0; i < n; i++) this.lay(k, key, { at: i * 0.06, gain: 0.26 + (i / n) * 0.16, rate: 1.12 - i * 0.07, hold: i === n - 1 ? 0.5 : 0.085, release: i === n - 1 ? 0.3 : 0.03, pan: k.pan + (i / (n - 1) - 0.5) * 0.2 });
    this.lay(k, k.c.touch, { at: 0.01, gain: 0.15, hold: 0.3, release: 0.18 });
    if (k.p === 2) this.weight(k, 84, 0.34, 0.3, 0.15);
    // Silk, the length of a room.
    if (k.p === 3) {
      this.lay(k, 'm_rip', { at: 0.32, gain: 0.3, rate: 0.5, lp: 3800, attack: 0.05, send: 0.9 });
      this.weight(k, 46, 0.9, 0.36, 0.3, 0.05);
    }
  },
  // The heaviest there is: one thud, no boom, and what it shook loose.
  slam(k) {
    this.lay(k, 'm_slab', { gain: by(k, 0.62, 0.7, 0.7), rate: by(k, 1.05, 0.95, 0.88) });
    this.weight(k, by(k, 72, 58, 43), by(k, 0.3, 0.55, 1), by(k, 0.3, 0.42, 0.46), by(k, 0, 0.022, 0.03), 0.008);
    if (k.name !== 'dust') this.lay(k, k.c.touch, { gain: 0.26, hold: 0.45, release: 0.3 });
    this.lay(k, 'm_grit', { at: 0.11, gain: by(k, 0.13, 0.2, 0.24), rate: by(k, 1.05, 0.9, 0.75) });
    if (k.p > 1) this.lay(k, 'm_drum', { at: 0.05, gain: 0.3, rate: 0.8, send: 1 });
    // It settles, again.
    if (k.p === 3) {
      this.lay(k, 'm_slab', { at: 0.42, gain: 0.36, rate: 0.72, lp: 900 });
      this.lay(k, 'm_grit', { at: 0.5, gain: 0.17, rate: 0.55, lp: 2400 });
    }
  },
  // Closing, not hitting.
  grip(k) {
    this.lay(k, 'm_rope', { gain: 0.5, rate: 0.95, attack: 0.05 });
    this.lay(k, 'm_wet', { at: 0.03, gain: 0.26, rate: 0.75 });
    this.weight(k, by(k, 88, 72, 58), by(k, 0.6, 0.8, 1.3), by(k, 0.16, 0.24, 0.3), 0, 0.22);
    this.lay(k, 'm_sigh', { at: 0.17, gain: 0.2, rate: 1.12, hold: 0.32, release: 0.2, take: 1 });
    if (k.name === 'ash') this.lay(k, 'm_coal', { gain: 0.22, attack: 0.1 });
    if (k.p > 1) this.lay(k, 'm_rope', { at: 0.42, gain: 0.42, rate: 0.82 });
    // It does not let go.
    if (k.p === 3) this.lay(k, 'm_creak', { at: 0.75, gain: 0.26, rate: 0.7, attack: 0.3, lp: 1400 });
  },
  // Pressure, and a voice with its beginning taken off.
  song(k) {
    const r = k.c.sing ?? 1;
    const long = by(k, 1.1, 1.8, 3.4);
    this.lay(k, k.c.voice, { gain: 0.4, rate: r, attack: k.name === 'bronze' ? 0.008 : 0.09, hold: long, release: long * 0.5, send: 0.9 });
    this.lay(k, k.c.voice, { gain: 0.42, rate: r * 0.5, true: true, attack: 0.05, hold: long, release: long * 0.6, lp: 620 });
    if (k.p > 1) this.lay(k, k.c.voice, { at: 0.05, gain: 0.32, rate: r * 1.0595, attack: 0.12, hold: long * 0.9, release: long * 0.5, pan: -k.pan * 0.5, send: 0.9 });
    if (k.p === 3) {
      this.lay(k, k.c.voice, { at: 0.18, gain: 0.26, rate: r * 0.749, attack: 0.3, hold: long, release: 1.6, send: 1.1 });
      this.weight(k, 44, 2, 0.3, 0, 0.12);
    }
    this.ring(k, by(k, 0.5, 0.8, 1.5));
  },
  // Letters driven in, dry, one after another; then the line.
  script(k) {
    const n = k.p === 3 ? 8 : 6;
    for (let i = 0; i < n - 1; i++) this.lay(k, 'm_nib', { at: 0.01 + (i / (n - 1)) * 0.3 + loose(0.01), gain: 0.9 + 0.04 * i, rate: 1 + loose(0.14), hold: 0.05, release: 0.025, pan: k.pan + loose(0.15), send: 0.2 });
    const strike = k.p === 3 ? 0.43 : 0.35;
    this.lay(k, 'm_nib', { at: strike, gain: 0.55, rate: 0.62, hold: 0.42, release: 0.14 });
    this.weight(k, by(k, 128, 100, 56), by(k, 0.13, 0.26, 0.7), by(k, 0.22, 0.28, 0.36), strike, 0.006);
    // It tears.
    if (k.p > 1) this.lay(k, 'm_sheet', { at: strike + 0.05, gain: 0.34, rate: 0.85 });
    // They pile up, and stop as one.
    if (k.p === 3) this.lay(k, 'm_whisper', { gain: 0.4, attack: 0.36, hold: 0.42, release: 0.012, rate: 1.25, send: 0.8 });
  },
  // On cloth, and on skin.
  spray(k) {
    const what = k.name === 'ink' || k.name === 'salt' || k.name === 'flask' ? 'm_wave' : k.name === 'ash' ? 'm_coal' : 'm_grit';
    this.lay(k, 'm_salt', { gain: 0.3, rate: k.name === 'ink' ? 0.55 : 0.85, hold: 0.5, release: 0.35 });
    this.lay(k, what, { at: 0.02, gain: 0.26, rate: 1.1, hold: 0.45, release: 0.3, lp: 2800 });
    this.weight(k, by(k, 124, 100, 66), 0.24, by(k, 0.17, 0.24, 0.28), 0, 0.02);
    this.lay(k, 'm_puff', { gain: 0.3, rate: 0.7 });
    if (k.p > 1) this.lay(k, 'm_cough', { at: 0.4, gain: 0.26, rate: 0.82, lp: 2600 });
    if (k.p === 3) {
      this.lay(k, 'm_torch', { at: 0.05, gain: 0.34, rate: 0.65, take: 1 });
      this.lay(k, 'm_coal', { at: 0.4, gain: 0.2, rate: 0.9 });
    }
  },
  // It ends at whoever took it: a pulse that is theirs and then its, and a swallow.
  drain(k) {
    const to = -k.pan;
    this.lay(k, 'm_drain', { gain: 0.42, attack: 0.18, hold: 0.55, release: 0.12, pan: k.pan * 0.5 });
    [k.pan, 0, to].forEach((pan, i) => this.lay(k, 'm_drum', { at: 0.02 + i * 0.27, gain: 0.3 + i * 0.05, rate: 1.15 - i * 0.1, true: true, lp: 240, hold: 0.24, release: 0.14, pan }));
    this.lay(k, 'm_gulp', { at: 0.6, gain: 0.55, rate: 0.9, pan: to });
    if (k.p > 1) this.lay(k, 'm_puff', { at: 0.42, gain: 0.32, rate: 0.75 });
    // A word cut off; then something fed.
    if (k.p === 3) {
      this.lay(k, 'm_whisper', { gain: 0.3, hold: 0.34, release: 0.008 });
      this.lay(k, 'm_torch', { at: 0.72, gain: 0.34, rate: 0.7, pan: to, take: 1 });
      this.lay(k, 'm_groan', { at: 0.8, gain: 0.26, rate: 0.7, pan: to, lp: 900 });
    }
  },
  // Thin glass notes that do not agree. There is nothing under them, and that is what is wrong.
  prism(k) {
    const notes = [1.13, 1.31, 1.46, 1.72, 1.97];
    const long = by(k, 0.85, 1.1, 1.8);
    notes.forEach((r, i) => this.lay(k, 'm_rim', { at: i * 0.012, gain: 0.2 - i * 0.018, rate: r, true: true, attack: 0.012, hold: long - i * 0.06, release: long * 0.6, pan: k.pan + (i - 2) * 0.16, send: 0.7, hp: 420 }));
    this.lay(k, 'm_shard', { gain: 0.18, hold: 0.16, release: 0.14, lp: 3800, hp: 500 });
    if (k.p > 1) this.lay(k, 'm_rim', { at: 0.2, gain: 0.2, rate: 1.055, true: true, attack: 0.15, hold: long, release: 0.5, hp: 420, send: 0.7 });
  },
  // Through all of them: a soft body, a body, a body.
  sweep(k) {
    const d = k.pan >= 0 ? 1 : -1;
    this.lay(k, 'm_swing', { gain: 0.36, rate: 0.8, hold: 0.36, release: 0.2 });
    [0, 0.075, 0.155].forEach((at, i) => this.lay(k, i === 1 ? 'm_slab' : 'm_fall', { at, gain: i === 1 ? 0.26 : 0.4, rate: 1.12 - i * 0.08, hold: 0.3, release: 0.18, lp: 1700, pan: k.pan + (i - 1) * 0.34 * d }));
    this.lay(k, k.name === 'bronze' || k.name === 'dust' ? 'm_chain' : k.c.rest, { at: 0.04, gain: 0.15, hold: 0.4, release: 0.24 });
    this.weight(k, by(k, 96, 76, 54), by(k, 0.28, 0.5, 0.9), by(k, 0.15, 0.27, 0.32), 0.02, 0.05);
    if (k.p === 2) this.lay(k, 'm_swing', { at: 0.4, gain: 0.26, rate: 0.7, back: true, pan: -k.pan * 0.5 });
    // The air stays cut.
    if (k.p === 3) this.lay(k, 'm_wind', { at: 0.2, gain: 0.3, rate: 0.55, lp: 700, attack: 0.25, hold: 1.3, release: 0.8, take: 1, send: 0.9 });
  },
  // The point, and then through.
  thrust(k) {
    this.lay(k, 'm_bite', { gain: 0.36, rate: 1.25, hold: 0.09, release: 0.05, take: 2 });
    this.lay(k, 'm_slab', { at: 0.012, gain: 0.44, rate: 1.7, hold: 0.13, release: 0.08 });
    this.lay(k, k.c.touch, { at: 0.02, gain: 0.24, hold: 0.16, release: 0.12, rate: 1.05 });
    this.lay(k, 'm_snap', { at: 0.085, gain: 0.13, rate: 1.4, hold: 0.06, release: 0.04, pan: k.pan + (k.pan < 0 ? -0.2 : 0.2) });
    this.weight(k, by(k, 104, 84, 56), by(k, 0.11, 0.2, 0.5), by(k, 0.16, 0.28, 0.42), 0.015, 0.006);
    // Out again, which is worse.
    if (k.p === 2) this.lay(k, 'm_wet', { at: 0.27, gain: 0.3, rate: 0.7 });
    // Nobody makes a sound.
    if (k.p === 3) this.hush(k, 0.75, 0.55, 0.06);
  },
  // Laid on, not dropped: the high end of everything is taken away.
  sink(k) {
    const long = by(k, 1, 1.4, 2.8);
    this.weight(k, by(k, 52, 45, 36), long, by(k, 0.32, 0.4, 0.46), 0, long * 0.36);
    this.lay(k, 'm_rub', { gain: 0.44, rate: by(k, 1, 0.85, 0.7), attack: 0.25, hold: long, release: long * 0.4 });
    this.lay(k, 'm_creak', { at: 0.26, gain: 0.24, rate: 0.72, lp: 850, attack: 0.15, hold: long * 0.7, release: 0.3, take: 0 });
    this.lay(k, 'm_sigh', { at: 0.42, gain: 0.17, rate: 0.75, lp: 1000, take: 2 });
    if (k.name !== 'dust') this.lay(k, k.c.rest, { at: 0.15, gain: 0.14, rate: 0.7, lp: 900, attack: 0.3, hold: long * 0.8, release: 0.5 });
    if (k.p > 1) this.lay(k, 'm_slab', { at: 0.6, gain: 0.2, rate: 1.1, lp: 600 });
    if (k.p === 3) this.lay(k, 'm_groan', { at: 0.5, gain: 0.26, rate: 0.55, lp: 600, attack: 0.8, hold: 3, release: 1.6, send: 1 });
  },
  // A lamp opened all the way: the catch, and then the glow that stays.
  flare(k) {
    const long = by(k, 1.2, 1.7, 2.6);
    const glow = k.name === 'book' ? 'm_wind' : k.name === 'bronze' ? 'm_bronze' : 'm_flame';
    this.lay(k, 'm_torch', { gain: 0.5, rate: by(k, 1, 0.9, 0.8), take: 0 });
    this.lay(k, 'm_match', { at: 0.03, gain: 0.13, rate: 0.9, hold: 0.3, release: 0.2, lp: 3600 });
    this.lay(k, glow, { at: 0.03, gain: 0.42, rate: 1.1, attack: 0.12, hold: long, release: long * 0.6, take: 0, lp: 2400 });
    this.weight(k, by(k, 98, 72, 52), by(k, 0.4, 0.7, 1.2), by(k, 0.16, 0.28, 0.36), 0, 0.06);
    if (k.p > 1) this.lay(k, 'm_bronze', { at: 0.05, gain: 0.13, rate: 1.5, attack: 0.05, hold: long, release: long * 0.7, lp: 1500, send: 0.9 });
    // Every lamp in the street.
    if (k.p === 3) [-0.55, 0.55].forEach((pan, i) => this.lay(k, 'm_flame', { at: 0.22 + i * 0.16, gain: 0.2, rate: 1.45 - i * 0.3, hp: 350, attack: 0.5, hold: long, release: 1.4, pan, send: 0.8 }));
  },
  // It is answered, once, from outside the light.
  call(k) {
    this.lay(k, 'm_brick', { gain: 0.26, rate: 0.8, hold: 0.28, release: 0.12 });
    this.weight(k, by(k, 70, 58, 44), by(k, 0.7, 1, 1.6), by(k, 0.2, 0.28, 0.34), 0, 0.2);
    const far = k.pan > 0 ? 0.75 : -0.75;
    this.lay(k, k.name === 'throat' ? 'm_groan' : k.c.voice, { at: 0.32, gain: 0.3, rate: (k.c.sing ?? 1) * 1.05, lp: 1100, hp: 160, attack: 0.12, hold: 1, release: 0.6, pan: far, send: 1.3 });
    if (k.p > 1) this.lay(k, 'm_groan', { at: 0.85, gain: 0.2, rate: 0.95, lp: 800, hp: 160, attack: 0.15, hold: 1, release: 0.6, pan: -far, send: 1.4 });
    // The whole place, drawn in and held.
    if (k.p === 3) this.lay(k, 'm_wind', { at: 0.1, gain: 0.4, rate: 0.62, take: 1, attack: 1.4, hold: 1.7, release: 0.05, pan: 0 });
  },
  // Closed round, and holding: a door let to by someone inside.
  shell(k) {
    this.lay(k, k.c.rest, { gain: 0.26, attack: 0.16, hold: 0.7, release: 0.4, lp: 3600 });
    this.lay(k, 'm_slab', { at: 0.2, gain: 0.42, rate: 1.22, lp: 1000 });
    this.lay(k, k.c.touch, { at: 0.21, gain: 0.2, rate: 0.85, hold: 0.32, release: 0.22, lp: 2600 });
    this.weight(k, by(k, 98, 78, 60), by(k, 0.5, 0.75, 1.1), by(k, 0.16, 0.24, 0.3), 0.16, 0.09);
    if (k.p > 1) this.lay(k, 'm_slab', { at: 0.47, gain: 0.3, rate: 1.05, lp: 800, pan: -k.pan * 0.5 });
    // One on each side, and a hand on each.
    if (k.p === 3) [0.2, 0.5, 0.8, 1.1].forEach((at, i) => this.lay(k, k.name === 'bronze' ? 'm_bronze' : k.c.touch, { at, gain: 0.26, rate: 1.1 - i * 0.05, hold: 0.24, release: 0.14, lp: 1900, pan: [-0.6, 0.6, -0.25, 0.25][i] }));
  },
  // A tick, and then it crawls.
  smoulder(k) {
    this.lay(k, 'm_match', { gain: 0.24, rate: 0.85, hold: 0.35, release: 0.25 });
    this.lay(k, 'm_coal', { at: 0.06, gain: by(k, 0.42, 0.46, 0.46), attack: 0.22, rate: by(k, 1, 0.92, 0.85) });
    this.lay(k, 'm_flame', { at: 0.05, gain: 0.2, rate: 0.72, attack: 0.3, hold: 1.5, release: 0.8, lp: 900 });
    this.weight(k, by(k, 92, 74, 56), 0.9, by(k, 0.1, 0.18, 0.26), 0, 0.3);
    if (k.p > 1) {
      this.lay(k, 'm_snap', { at: 0.72, gain: 0.26, rate: 0.75, lp: 3000 });
      this.lay(k, 'm_slab', { at: 0.76, gain: 0.2, rate: 1.2, lp: 700 });
    }
  },
  // It does not land. It goes through.
  gust(k) {
    this.lay(k, 'm_wind', { gain: 0.46, rate: by(k, 1.1, 1, 0.88), attack: 0.03, hold: by(k, 0.9, 1.2, 1.9), release: by(k, 0.6, 0.8, 1.3), pan: k.pan * 1.3, take: 1 });
    this.lay(k, k.name === 'ash' || k.name === 'dust' ? 'm_grit' : 'm_leaves', { gain: 0.24, rate: 1.15, hold: 0.8, release: 0.5, attack: 0.05 });
    this.weight(k, by(k, 104, 86, 60), by(k, 0.5, 0.7, 1.2), by(k, 0.16, 0.24, 0.3), 0, 0.14);
    if (k.p > 1) {
      this.lay(k, 'm_fall', { at: 0.34, gain: 0.26, rate: 0.9, pan: k.pan + 0.2 });
      this.lay(k, 'm_slab', { at: 0.5, gain: 0.2, rate: 1.3, lp: 1100, pan: k.pan - 0.2 });
    }
    // There are voices in it.
    if (k.p === 3) {
      this.lay(k, 'm_whisper', { at: 0.15, gain: 0.22, rate: 0.8, lp: 1800, attack: 0.4, send: 1 });
      this.lay(k, 'm_choir', { at: 0.3, gain: 0.16, rate: 0.75, lp: 800, attack: 0.5, hold: 1.8, release: 1, send: 1.1 });
    }
  },
  // A buckle, and something light going away.
  steal(k) {
    this.lay(k, 'equip', { gain: 0.28, rate: 1.05, hold: 0.24, release: 0.1, true: true });
    this.lay(k, k.name === 'lamp' ? 'hit_glass' : 'coins', { at: 0.13, gain: 0.2, rate: 0.9, hold: 0.2, release: 0.1, lp: 3800, pan: k.pan * 0.5, true: true });
    this.lay(k, k.name === 'lamp' ? 'hit_glass' : 'coins', { at: 0.32, gain: 0.08, rate: 0.95, hold: 0.2, release: 0.12, lp: 2600, pan: -k.pan * 0.8, send: 0.8, true: true });
  },
  // Wet, and knotted. The crack is at the end of the curl.
  lash(k) {
    const at = k.p === 3 ? [0, 0.09, 0.17, 0.27] : [0.13];
    this.lay(k, 'm_cut', { gain: 0.24, rate: 1, hold: 0.13, release: 0.05 });
    at.forEach((a, i) => this.lay(k, 'm_whip', { at: a, gain: 0.62 - i * 0.06, rate: 1 - i * 0.06, take: i % 2, pan: k.pan + (at.length > 1 ? (i - 1.5) * 0.25 : 0) }));
    this.lay(k, k.name === 'green' ? 'm_snap' : 'm_rip', { at: at[0] + 0.005, gain: 0.22, rate: 1.1, hold: 0.07, release: 0.05, lp: 3800 });
    this.weight(k, by(k, 112, 92, 58), by(k, 0.12, 0.24, 0.7), by(k, 0.17, 0.27, 0.36), at[0] + 0.01, 0.006);
    // Round, and then it pulls.
    if (k.p === 2) this.lay(k, 'm_rope', { at: 0.3, gain: 0.4, rate: 1 });
    if (k.p === 3) this.lay(k, 'm_grit', { at: 0.3, gain: 0.22, rate: 0.7, lp: 2000 });
  },
  // Relief. A breath let go, and a warmth that comes up one step and stops there.
  mend(k) {
    if (k.bad) {
      this.lay(k, k.c.give, { gain: 0.32, rate: 0.85, attack: 0.15, hold: 1.1, release: 0.6, lp: 1800 });
      this.lean(k, 174.6, 155.6, 0.9, 0.07);
      this.lay(k, 'm_wet', { at: 0.3, gain: 0.2, rate: 0.6 });
      return;
    }
    // A flask has no flight (an item is only ever landed), so it is opened here.
    if (k.name === 'flask') this.lay(k, 'm_cork', { gain: 0.26, hold: 0.3, release: 0.12, true: true });
    this.lay(k, 'm_sigh', { at: k.name === 'flask' ? 0.24 : 0.04, gain: 0.34, rate: k.name === 'salt' || k.name === 'book' || k.name === 'bronze' ? 0.8 : 1, take: k.name === 'lamp' || k.name === 'pane' ? 0 : k.name === 'ink' || k.name === 'ash' ? 1 : 2, true: true });
    this.lean(k, 174.6, 196, by(k, 0.85, 1.1, 1.7), by(k, 0.1, 0.11, 0.12));
    this.lean(k, 87.3, 98, by(k, 0.85, 1.1, 1.7), by(k, 0.1, 0.13, 0.16));
    this.lay(k, k.c.give, { at: 0.1, gain: 0.2, rate: 0.9, attack: 0.2, hold: by(k, 0.9, 1.2, 1.8), release: 0.6, lp: 2200, true: true });
    // Everyone's.
    if (k.p > 1) this.lay(k, 'm_sigh', { at: 0.3, gain: 0.2, rate: 0.88, pan: -k.pan * 0.6, true: true });
    // Something of their own comes back.
    if (k.p === 3) this.lay(k, k.c.own, { at: 1.15, gain: 0.2, rate: 0.9, lp: 3000, true: true });
  },
  // The rest of them breathe in.
  rally(k) {
    if (k.bad) {
      this.lay(k, k.c.voice, { gain: 0.36, rate: (k.c.sing ?? 1) * 1.08, attack: 0.02, hold: 0.45, release: 0.2 });
      this.lay(k, k.c.voice, { at: 0.24, gain: 0.36, rate: (k.c.sing ?? 1) * 1.08, attack: 0.02, hold: 0.5, release: 0.3 });
      this.heart(k, 3, 0.4, 0.02, 0.36);
      return;
    }
    this.lay(k, 'm_inhale', { at: 0.02, gain: 0.24, rate: 1.08, pan: k.pan - 0.3, take: 1 });
    this.lay(k, 'm_fall', { gain: 0.34, rate: 1, hold: 0.4, release: 0.2, lp: 2200 });
    this.lay(k, 'equip', { at: 0.1, gain: 0.13, hold: 0.3, release: 0.15, true: true });
    this.lay(k, k.c.touch, { at: 0.16, gain: 0.14, rate: 1, hold: 0.4, release: 0.3, lp: 3000 });
    this.heart(k, by(k, 1, 2, 2), 0.48, 0.12);
  },
  // Small hard things, far and then near.
  hail(k) {
    const soft = k.c.grain === 'm_leaves' || k.c.grain === 'm_drop';
    this.lay(k, k.name === 'pane' ? 'm_shard' : k.name === 'lamp' || k.name === 'bronze' ? 'm_grit' : 'm_salt', { gain: 0.26, rate: 0.95, attack: 0.02, hold: 0.75, release: 0.45 });
    const n = 4;
    for (let i = 0; i < n; i++) this.lay(k, k.c.grain, { at: 0.015 + (i / n) * 0.42 + loose(0.03), gain: (soft ? 0.5 : 0.36) - i * 0.03, rate: 0.85 + Math.random() * 0.5, hold: 0.16, release: 0.12, pan: k.pan + loose(0.4) });
    this.weight(k, by(k, 116, 92, 62), by(k, 0.16, 0.3, 0.7), by(k, 0.12, 0.22, 0.32), 0.04, 0.02);
    // Three more, late.
    if (k.p > 1) [0.62, 0.79, 1.06].forEach((at) => this.lay(k, k.c.grain, { at, gain: 0.22, rate: 0.8 + Math.random() * 0.3, hold: 0.16, release: 0.12, pan: k.pan + loose(0.5) }));
    // The ground is covered.
    if (k.p === 3) this.lay(k, 'm_grit', { at: 0.5, gain: 0.26, rate: 0.6, lp: 2400, attack: 0.2 });
  },
  // Growth, with force behind it.
  bloom(k) {
    this.lay(k, 'm_creak', { gain: 0.46, rate: by(k, 1.05, 0.95, 0.85), attack: 0.24, hold: by(k, 1, 1.5, 2.2), release: 0.4 });
    this.lay(k, 'm_slab', { gain: 0.24, rate: 1.3, lp: 800 });
    this.weight(k, by(k, 82, 66, 48), by(k, 0.4, 0.6, 1.1), by(k, 0.18, 0.26, 0.32), 0.01, 0.03);
    this.lay(k, 'm_drop', { at: 0.31, gain: 0.3, rate: 1.7, hp: 700, send: 0.8 });
    this.lay(k, 'm_leaves', { at: 0.28, gain: 0.17, rate: 0.95, hold: 0.7, release: 0.4 });
    if (k.p > 1) this.lay(k, 'm_creak', { at: 0.9, gain: 0.28, rate: 0.72, attack: 0.2, lp: 2000, pan: -k.pan * 0.4 });
    // Glasses, grown and not poured, under the creak.
    if (k.p === 3) [0.63, 0.75, 0.94].forEach((r, i) => this.lay(k, 'm_rim', { at: 0.45 + i * 0.3, gain: 0.17, rate: r, true: true, attack: 0.6, hold: 2.2, release: 1.2, pan: (i - 1) * 0.5, send: 0.9 }));
  },
  // The tear is here; the thunder is further off than you want.
  shock(k) {
    this.crack(k, 0.03);
    this.lay(k, 'm_sheet', { gain: 0.5, rate: 0.6, hold: 0.4, release: 0.25 });
    if (k.p > 1) [0.11, 0.24].forEach((at, i) => this.lay(k, 'm_sheet', { at, gain: 0.36 - i * 0.1, rate: 0.7 - i * 0.1, hold: 0.25, release: 0.15, pan: -k.pan * (i + 1) * 0.5 }));
    const long = by(k, 1.2, 2, 4.4);
    this.lay(k, 'm_thunder', { at: 0.18, gain: by(k, 0.4, 0.5, 0.56), rate: by(k, 1.15, 1, 0.98), attack: 0.06, hold: long, release: long * 0.55, send: 0.8 });
    this.weight(k, by(k, 58, 48, 38), by(k, 0.7, 1.2, 2.2), by(k, 0.2, 0.32, 0.4), 0.2, 0.08);
    // His voice is in it.
    if (k.p === 3) this.lay(k, 'm_chant', { at: 0.7, gain: 0.24, rate: 0.72, lp: 900, attack: 0.5, send: 1 });
  },
  // It comes up under them, stands, and breaks over.
  tide(k) {
    const ink = k.name === 'ink' || k.name === 'choir';
    const lp = ink ? 1100 : 4600;
    this.lay(k, 'm_under', { gain: 0.3, attack: 0.16, hold: 0.6, release: 0.3 });
    this.weight(k, by(k, 82, 64, 48), by(k, 0.9, 1.2, 1.9), by(k, 0.24, 0.34, 0.42), 0, 0.3);
    this.lay(k, 'm_wave', { at: 0.27, gain: 0.52, rate: by(k, 1.05, 0.95, 0.9) * (ink ? 0.75 : 1), attack: 0.13, lp, hold: by(k, 1.3, 1.9, 2.8), release: by(k, 0.8, 1.1, 1.7) });
    if (!ink) this.lay(k, 'm_salt', { at: 0.72, gain: 0.11, rate: 0.9, attack: 0.1 });
    // And goes out again, over them.
    if (k.p > 1) this.lay(k, 'm_shingle', { at: 1.05, gain: 0.24, rate: 0.85, lp, pan: -k.pan * 0.4 });
    // Their ears go under.
    if (k.p === 3) {
      this.lay(k, 'm_under', { at: 0.62, gain: 0.48, rate: 0.7, hold: 1.8, attack: 0.2, release: 0.8, lp: 700 });
      this.lay(k, 'm_groan', { at: 0.8, gain: 0.16, rate: 0.6, lp: 420, attack: 0.5, hold: 1.8, release: 0.9 });
    }
  },
  // Out from the middle, through all of them.
  nova(k) {
    const slow = k.p === 3;
    this.weight(k, by(k, 62, 50, 38), by(k, 0.7, 1.1, 2.2), by(k, 0.32, 0.42, 0.46), 0, slow ? 0.05 : 0.01);
    this.lay(k, 'm_gong', { gain: by(k, 0.34, 0.4, 0.44), rate: by(k, 1.15, 1, 0.9), hold: by(k, 1.3, 1.9, 3.6), release: by(k, 0.9, 1.3, 2.4), attack: slow ? 0.12 : 0.004, send: 0.8 });
    this.lay(k, k.c.voice, { gain: 0.3, rate: k.c.sing ?? 1, attack: slow ? 0.25 : 0.04, hold: by(k, 1, 1.6, 3.4), release: by(k, 0.6, 1, 2), send: 0.8 });
    if (k.name === 'ash') this.lay(k, 'm_torch', { gain: 0.42, rate: 0.8 });
    else if (k.c.touch !== k.c.voice) this.lay(k, k.c.touch, { gain: 0.36, rate: 0.8, hold: 0.7, release: 0.45 });
    if (k.c.rest !== k.c.voice) this.lay(k, k.c.rest, { at: 0.24, gain: 0.22, attack: 0.08 });
    // The walls.
    if (k.p > 1) [-0.7, 0.7].forEach((pan, i) => this.lay(k, 'm_drum', { at: 0.16 + i * 0.07, gain: 0.2, rate: 0.9, pan, send: 1.1 }));
  },
  // Pressed, and leaned on.
  stamp(k) {
    const at = 0.085;
    this.lay(k, 'm_slab', { at, gain: 0.46, rate: 1.36, lp: 2200, hold: 0.35, release: 0.2 });
    this.lay(k, 'hit_wood', { at, gain: 0.3, rate: 0.62, lp: 1800, true: true });
    this.weight(k, by(k, 108, 88, 54), by(k, 0.16, 0.34, 0.8), by(k, 0.22, 0.32, 0.4), at + by(k, 0, 0.02, 0.03), 0.006);
    this.lay(k, 'm_press', { at: at + 0.05, gain: 0.26, rate: 0.75, hold: 0.36, release: 0.14 });
    if (k.name === 'ash' || k.name === 'lamp' || k.name === 'bronze') this.lay(k, 'm_sizzle', { at: at + 0.02, gain: 0.34, hold: by(k, 0.7, 1, 1.6), release: 0.5, lp: 4600 });
    else this.lay(k, 'm_sheet', { at: at + 0.16, gain: 0.26, rate: 0.85 });
    // The wrist.
    if (k.p > 1) this.lay(k, 'm_press', { at: 0.52, gain: 0.24, rate: 0.62, hold: 0.4, release: 0.16 });
    // An engine's weight.
    if (k.p === 3) {
      this.lay(k, 'm_chain', { at: 0.25, gain: 0.18, rate: 0.7, lp: 2400 });
      this.lay(k, 'm_rip', { at: 0.5, gain: 0.26, rate: 0.62 });
    }
  },
  // They settle, one by one.
  pages(k) {
    const wet = k.name === 'salt' || k.bad;
    const lp = wet ? 2200 : undefined;
    [0, 0.17, 0.38, 0.64].forEach((at, i) => this.lay(k, 'pageTurn', { at, gain: 0.36 - i * 0.05, rate: (wet ? 0.75 : 1) - i * 0.05, pan: k.pan + loose(0.35), lp, send: 0.4 }));
    if (k.p > 1) this.lay(k, 'm_leaves', { at: 0.05, gain: 0.26, rate: 0.95, lp });
    if (k.p === 3) this.lay(k, 'm_leaves', { at: 0.75, gain: 0.26, rate: 0.75, pan: -k.pan * 0.6, attack: 0.1 });
    if (wet) this.lay(k, 'm_wet', { gain: 0.18, rate: 0.7 });
    // The cover, laid down.
    const end = by(k, 0.9, 1.05, 2.1);
    this.lay(k, 'bookClose', { at: end, gain: 0.3, rate: 0.8, lp: 2400 });
    this.weight(k, by(k, 118, 92, 60), by(k, 0.14, 0.24, 0.6), by(k, 0.1, 0.16, 0.26), end + 0.02, 0.008);
  },
  // It covers them, and what is under it is quieter.
  veil(k) {
    this.lay(k, 'm_fall', { gain: 0.34, rate: 0.62, attack: 0.16, lp: 1500, take: 1 });
    this.lay(k, 'm_fall', { at: 0.3, gain: 0.42, rate: 0.8, lp: 1000, take: 0 });
    this.lay(k, k.c.rest, { at: 0.1, gain: 0.18, rate: 0.78, lp: 800, attack: 0.22, hold: by(k, 0.8, 1.2, 2), release: by(k, 0.5, 0.7, 1.2) });
    this.weight(k, by(k, 104, 84, 62), by(k, 0.45, 0.7, 1.2), by(k, 0.13, 0.2, 0.26), 0.3, 0.1);
    this.hush(k, by(k, 0.25, 0.35, 0.45), by(k, 0.4, 0.6, 1));
    if (k.p > 1) this.lay(k, 'm_fall', { at: 0.58, gain: 0.3, rate: 0.66, lp: 800, pan: -k.pan * 0.4, take: 0 });
    // The breath under it goes on.
    if (k.p === 3) {
      this.lay(k, 'm_sigh', { at: 1, gain: 0.26, rate: 0.62, lp: 750, attack: 0.3, take: 2 });
      this.lay(k, 'm_inhale', { at: 2.3, gain: 0.18, rate: 0.62, lp: 700, take: 0 });
    }
  },
};

// ------------------------------------------------------------------ laid on them, and lifted

/** Bad ones close something: a breath, a step, a word. Lifted, it opens. Good ones settle; lifted, they drop away. */
const STATE: Record<string, (this: Magic, k: Cast, on: boolean) => void> = {
  // Cloth catching. / Pinched out.
  burn(k, on) {
    if (on) {
      this.lay(k, 'm_match', { gain: 0.26, rate: 0.95, hold: 0.4, release: 0.25 });
      this.lay(k, 'm_coal', { at: 0.12, gain: 0.26, rate: 1.1, attack: 0.2, hold: 0.9, release: 0.5 });
      this.lay(k, 'm_fall', { gain: 0.16, rate: 1.2, take: 1 });
      return;
    }
    this.lay(k, 'm_puff', { gain: 0.3, rate: 0.9 });
    this.lay(k, 'm_sizzle', { at: 0.05, gain: 0.12, hold: 0.45, release: 0.35, lp: 2600 });
  },
  // Each time it bites: a spit, not a blow.
  spit(k) {
    this.lay(k, 'm_coal', { gain: 0.36, rate: 1.25, hold: 0.14, release: 0.1, take: 0 });
    this.lay(k, 'm_match', { at: 0.02, gain: 0.16, rate: 1.2, hold: 0.12, release: 0.08 });
  },
  // Wet cloth hung on them, and a drag. / It drops off, and they step out of it.
  slow(k, on) {
    if (on) {
      this.lay(k, 'm_wet', { gain: 0.3, rate: 0.6 });
      this.lay(k, 'm_fall', { gain: 0.36, rate: 0.6, take: 0, lp: 1500 });
      this.lay(k, 'm_rope', { at: 0.3, gain: 0.26, rate: 0.62, attack: 0.15, lp: 1200 });
      this.lean(k, 110, 82.4, 0.7, 0.1, 0.1, 0.12);
      return;
    }
    this.lay(k, 'm_fall', { gain: 0.3, rate: 0.95, take: 0, lp: 1700 });
    this.lay(k, 'step_stone', { at: 0.3, gain: 0.12, rate: 0.95 });
    this.lay(k, 'step_stone', { at: 0.52, gain: 0.1, rate: 1 });
  },
  // A breath taken to speak with, and a hand over it. / Air.
  silence(k, on) {
    if (on) {
      this.lay(k, 'm_inhale', { gain: 0.34, rate: 1.05, hold: 0.24, release: 0.008, take: 0, send: 0 });
      this.lay(k, 'm_fall', { at: 0.235, gain: 0.36, rate: 1.15, lp: 620, take: 1, send: 0 });
      this.hush(k, 0.55, 0.7, 0.22);
      return;
    }
    this.lay(k, 'm_sigh', { gain: 0.32, rate: 1, attack: 0.05, take: 1, send: 0.8 });
    this.lay(k, 'm_wind', { gain: 0.07, hp: 700, attack: 0.3, hold: 0.9, release: 0.6, take: 0, send: 0.8 });
  },
  // Salt set down in four places round them, close. / Blown.
  ward(k, on) {
    if (on) {
      [-0.28, 0.26, -0.12, 0.12].forEach((d, i) => this.lay(k, 'm_salt', { at: i * 0.12, gain: 0.24, rate: 0.85 - i * 0.04, hold: 0.13, release: 0.07, pan: k.pan + d, send: 0.15 }));
      this.lay(k, 'm_slab', { at: 0.47, gain: 0.24, rate: 1.4, lp: 700, send: 0.2 });
      this.weight(k, 98, 0.5, 0.12, 0.46, 0.05);
      return;
    }
    this.lay(k, 'm_puff', { gain: 0.24, rate: 0.75 });
    this.lay(k, 'm_salt', { at: 0.05, gain: 0.16, rate: 1.15, attack: 0.03, hold: 0.7, release: 0.6, pan: k.pan * 1.4 });
  },
  // A quick breath, and cloth snapping. / A stumble.
  haste(k, on) {
    if (on) {
      this.lay(k, 'm_inhale', { gain: 0.3, rate: 1.15, take: 1 });
      this.lay(k, 'm_fall', { at: 0.22, gain: 0.3, rate: 1.35, take: 1 });
      this.lay(k, 'm_fall', { at: 0.36, gain: 0.34, rate: 1.5, take: 1 });
      return;
    }
    this.lay(k, 'step_stone', { gain: 0.16, rate: 0.85 });
    this.lay(k, 'step_stone', { at: 0.12, gain: 0.2, rate: 0.75 });
    this.lay(k, 'm_fall', { at: 0.16, gain: 0.22, rate: 0.85, take: 0, lp: 1300 });
    this.lay(k, 'm_sigh', { at: 0.2, gain: 0.14, rate: 0.9, take: 2, hold: 0.5, release: 0.3 });
  },
  // A warm breath, and one drop into water. / The drop alone.
  regen(k, on) {
    if (on) {
      this.lay(k, 'm_sigh', { gain: 0.24, rate: 0.9, take: 0 });
      this.lean(k, 174.6, 196, 0.7, 0.07);
      this.lay(k, 'm_drop', { at: 0.5, gain: 0.34, rate: 0.95, send: 0.8 });
      return;
    }
    this.lay(k, 'm_drop', { gain: 0.24, rate: 0.62, lp: 1500, send: 1 });
  },
  drop(k) {
    this.lay(k, 'm_drop', { gain: 0.32, rate: 0.95, send: 0.8 });
    this.lay(k, 'm_sigh', { at: 0.06, gain: 0.11, rate: 0.95, take: 0 });
  },
  // Three stitches pulled, and somebody's voice with the middle gone out of it. / The voice, whole.
  unmade(k, on) {
    if (on) {
      [0, 0.13, 0.3].forEach((at, i) => this.lay(k, 'm_snap', { at, gain: 0.2 + i * 0.04, rate: 1.5 - i * 0.12, hold: 0.035, release: 0.025, lp: 3600, take: 1, send: 0.1 }));
      this.lay(k, 'm_choir', { at: 0.42, gain: 0.26, rate: 1.05, attack: 0.05, hold: 0.24, release: 0.012, take: 0, send: 0.25 });
      this.lay(k, 'm_choir', { at: 0.86, gain: 0.15, rate: 0.99, attack: 0.012, hold: 0.36, release: 0.28, take: 0, send: 0.25 });
      this.hush(k, 0.4, 0.8);
      return;
    }
    this.lay(k, 'm_nib', { gain: 0.24, rate: 0.75, hold: 0.3, release: 0.1 });
    this.lay(k, 'm_choir', { at: 0.16, gain: 0.24, rate: 1.05, attack: 0.16, hold: 1, release: 0.6, take: 0 });
  },
  // A root tightening on a wrist. / Green wood and glass.
  graft(k, on) {
    if (on) {
      this.lay(k, 'm_creak', { gain: 0.36, rate: 1.15, attack: 0.1, hold: 0.7, release: 0.2, take: 0 });
      this.lay(k, 'm_rope', { at: 0.2, gain: 0.3, rate: 0.9 });
      this.lay(k, 'm_sigh', { at: 0.34, gain: 0.13, rate: 1.15, hold: 0.25, release: 0.1, take: 1 });
      return;
    }
    this.lay(k, 'm_snap', { gain: 0.44, rate: 0.9 });
    this.lay(k, 'm_shard', { at: 0.05, gain: 0.2, rate: 1, hold: 0.5, release: 0.35 });
    this.lay(k, 'm_inhale', { at: 0.25, gain: 0.2, take: 1 });
  },
  // Coals breathed on. / They settle, grey.
  kindled(k, on) {
    this.lay(k, 'm_sigh', { gain: on ? 0.24 : 0, rate: 0.8, lp: 1300, take: 2 });
    this.lay(k, 'm_coal', { at: on ? 0.2 : 0, gain: on ? 0.34 : 0.14, rate: on ? 0.95 : 0.7, attack: on ? 0.4 : 0.02, hold: on ? 1.3 : 0.6, release: 0.5, lp: on ? 5000 : 1300 });
    if (on) this.lay(k, 'm_torch', { at: 0.42, gain: 0.26, rate: 0.75, take: 0 });
  },
  thorns(k, on) {
    if (!on) return;
    this.lay(k, 'm_coal', { gain: 0.24, rate: 1.05, attack: 0.1, hold: 0.7, release: 0.4 });
    this.lay(k, 'm_snap', { at: 0.12, gain: 0.14, rate: 1.1, hold: 0.1, release: 0.06 });
  },
  // Feet planted.
  taunt(k, on) {
    if (!on) return;
    this.lay(k, 'm_slab', { gain: 0.28, rate: 1.5, lp: 900 });
    this.lay(k, 'm_slab', { at: 0.17, gain: 0.34, rate: 1.35, lp: 900 });
    this.lay(k, 'equip', { at: 0.05, gain: 0.12, hold: 0.3, release: 0.15 });
  },
  // Feet, cloth, buckles, and a breath held. It is let go in silence.
  guard(k, on) {
    if (!on) return;
    this.lay(k, 'm_fall', { gain: 0.26, rate: 0.9, take: 1 });
    this.lay(k, 'equip', { at: 0.06, gain: 0.17, hold: 0.32, release: 0.14 });
    this.lay(k, 'm_slab', { at: 0.12, gain: 0.26, rate: 1.4, lp: 700 });
    this.lay(k, 'm_inhale', { at: 0.12, gain: 0.15, rate: 0.95, hold: 0.36, release: 0.02, take: 1 });
  },
  // The lantern: up, a catch and a wider glow; down, a glow drawn in.
  lamp(k, on) {
    this.lay(k, 'lantern', { gain: 0.16 });
    if (on) {
      this.lay(k, 'm_torch', { at: 0.12, gain: 0.24, rate: 0.95, take: 0 });
      this.lay(k, 'm_flame', { at: 0.14, gain: 0.3, rate: 1.15, attack: 0.3, hold: 1.3, release: 0.8 });
      return;
    }
    this.lay(k, 'm_flame', { gain: 0.22, rate: 0.75, attack: 0.02, hold: 0.7, release: 0.6, lp: 800 });
    this.lay(k, 'm_puff', { at: 0.4, gain: 0.16, rate: 0.7 });
  },
  oil(k) {
    this.lay(k, 'm_cork', { gain: 0.24, hold: 0.35, release: 0.12 });
    this.lay(k, 'm_pour', { at: 0.26, gain: 0.24, rate: 0.78, lp: 2200, hold: 0.9, release: 0.3 });
    this.lay(k, 'm_flame', { at: 0.95, gain: 0.24, rate: 1.05, attack: 0.3, hold: 1.1, release: 0.7 });
  },
  // Shears through heavy paper, and the slip falling. / Pressed flat again with a thumb.
  word(k, on) {
    if (on) {
      this.lay(k, 'blade', { gain: 0.13, rate: 0.8, lp: 4200, send: 0.2 });
      this.lay(k, 'm_sheet', { at: 0.03, gain: 0.44, rate: 0.72, send: 0.2 });
      this.lay(k, 'pageTurn', { at: 0.55, gain: 0.13, rate: 0.85, lp: 2600, send: 0.3 });
      this.hush(k, 0.35, 0.8);
      return;
    }
    this.lay(k, 'pageTurn', { gain: 0.2, rate: 0.9, lp: 3400 });
    this.lay(k, 'm_fall', { at: 0.24, gain: 0.24, rate: 1.2, lp: 700, take: 1 });
  },
  // A name shows on something: a breath caught, and letters coming to rest like grit on glass.
  read(k) {
    this.lay(k, 'm_inhale', { gain: 0.32, rate: 0.92, hold: 0.55, release: 0.03, take: 1 });
    [0.42, 0.55, 0.64, 0.82, 1.02].forEach((at, i) => this.lay(k, 'm_salt', { at: at + loose(0.02), gain: 0.18 - i * 0.02, rate: 0.95 + loose(0.2), hold: 0.045, release: 0.03, hp: 900, lp: 4600, pan: k.pan + loose(0.2) }));
    this.hush(k, 0.5, 1.1);
  },
  // A house read up out of a flood: stone, water running off it, and one window.
  house(k) {
    this.lay(k, 'm_under', { gain: 0.24, rate: 1 });
    this.lay(k, 'm_brick', { at: 0.12, gain: 0.32, rate: 0.62, attack: 0.25, lp: 1600 });
    this.weight(k, 58, 1.1, 0.26, 0.1, 0.35);
    this.lay(k, 'm_slab', { at: 0.95, gain: 0.34, rate: 0.95, lp: 1200 });
    this.lay(k, 'm_shingle', { at: 0.6, gain: 0.2, rate: 1, back: true });
    this.lay(k, 'm_match', { at: 1.4, gain: 0.17, rate: 0.95, send: 0.7 });
  },
  // Laid on where it already was: only that it is still there.
  again(k, on) {
    if (on) this.lay(k, 'm_fall', { gain: 0.16, rate: 0.95, take: 1, lp: 1800 });
    else this.lay(k, 'm_rope', { gain: 0.15, rate: 0.7, hold: 0.5, release: 0.25, lp: 1000 });
  },
  // Ilm finding the page: his own voice, low, under the leaves, and it stops where the spell starts.
  reads(k) {
    this.lay(k, 'm_chant', { at: 0.42, gain: 0.3, rate: 0.86, lp: 1100, attack: 0.5, hold: 0.6, release: 0.04, send: 0.4 });
  },
  // Two breaths, taken at once.
  together(k) {
    this.lay(k, 'm_inhale', { gain: 0.3, rate: 0.92, hold: 0.7, release: 0.04, pan: k.pan - 0.3, take: 0 });
    this.lay(k, 'm_inhale', { at: 0.04, gain: 0.26, rate: 1.05, pan: k.pan + 0.3, take: 1 });
    this.weight(k, 82, 0.6, 0.16, 0.16, 0.25);
  },
  // A wound closing on its own. On this side of the page it is a breath; on that side it is not.
  heal(k) {
    if (k.pan < -0.05) {
      this.lay(k, 'm_groan', { gain: 0.2, rate: 0.85, attack: 0.2, hold: 0.9, release: 0.5, lp: 900 });
      this.lay(k, 'm_wet', { at: 0.2, gain: 0.2, rate: 0.6 });
      return;
    }
    this.lay(k, 'm_sigh', { gain: 0.3, rate: 0.95, take: 0 });
    this.lean(k, 174.6, 196, 0.8, 0.09);
    this.lay(k, 'm_fall', { at: 0.3, gain: 0.12, rate: 0.9, take: 1 });
  },
  // Something coming undone that was holding: a breath going in where one should come out.
  dissolve(k) {
    this.lay(k, 'm_sigh', { gain: 0.3, rate: 0.78, back: true, take: 2 });
    this.lay(k, 'm_whisper', { at: 0.3, gain: 0.2, rate: 0.85, lp: 2600, attack: 0.3 });
    this.lean(k, 98, 73.4, 0.9, 0.08);
  },
};

// What the small things that live here sound like, which is hardly at all: a wingbeat going away, one low croak, claws
// on slate, a frog that stops. All of it sits under the company's own feet (by measurement: see TRIM), goes through
// the room they are in, and gives way to everything else. A cat makes no sound.
//
//   hearWild('crow', 'wings', pan, far)    something was heard: true. Not now, or it has nothing to say: false.
//   hushWild('frog')                       it stops, in the middle of what it was doing.
//
// It may be asked for at any time, by anybody, with the sound locked, stopped, off or missing. It is refused under a
// line that is being said, in a quiet beat, in a fight, and with a page over the game (audio.ts, `lendEars`); and it
// keeps its own count of how lately anything was heard.
//
// The recordings are ones the game has already: the wings and the raven are two of its foes' (public/sfx/CREDITS.txt).
// Its dice are its own, seeded, and never the game's.

import type { Desk } from '../desk';
import type { Surface } from '../foley';
import type { WildKind } from './kinds';

export type WildSound = 'wings' | 'call' | 'feet' | 'splash' | 'land';

/** A stretch of a recording: where it begins and how long it is, in seconds, and what brings it level with the others like it. */
type Cut = readonly [from: number, len: number, gain: number];

/** Single wingbeats, out of a crow getting up (cry_2). The first is the push off. */
const BEATS: readonly Cut[] = [[4.17, 0.075, 0.34], [4.25, 0.06, 1], [4.4, 0.06, 0.95], [4.52, 0.07, 1], [4.625, 0.045, 0.95]];

/** How each of them flies, by ear: beats a second (as it is drawn: src/lit/fauna.ts), how many before it is out of hearing, how slowly the beat is played, how much of it is only air, and how dull it is (Hz). */
const WINGS: Partial<Record<WildKind, readonly [hz: number, n: number, rate: number, air: number, lp: number]>> = {
  crow: [3.9, 7, 0.72, 0.5, 4200],
  gull: [2.7, 5, 0.6, 0.8, 3400],
  heron: [2.1, 5, 0.42, 1, 2600],
  pigeon: [6.2, 8, 1.05, 0, 5000],
  wader: [7.2, 8, 1.15, 0, 4200],
  // (An owl is only the air it moves. A bat is a scrap of leather, and a moth is less than that.)
  owl: [3, 4, 0, 1, 1400],
  bat: [8.2, 7, 1.7, 0, 6000],
  moth: [9.5, 8, 1.25, 0, 3600],
};

/** How loud each comes out, over what its recipe says: by measurement, so that near by (`far` 0) a wing or a call peaks a little under a footstep, and the rest well under. */
const TRIM: Partial<Record<WildKind, Partial<Record<WildSound, number>>>> = {
  crow: { wings: 0.24, call: 0.056, feet: 0.038, land: 0.096 },
  pigeon: { wings: 0.24, feet: 0.028, land: 0.12 },
  gull: { wings: 0.17, call: 0.06, feet: 0.07, splash: 0.059, land: 0.11 },
  heron: { wings: 0.2, call: 0.056, feet: 0.071, splash: 0.048, land: 0.12 },
  wader: { wings: 0.19, feet: 0.054, splash: 0.038, land: 0.063 },
  owl: { wings: 0.16, call: 0.02, feet: 0.031, land: 0.072 },
  bat: { wings: 0.094 },
  dragonfly: { wings: 0.034 },
  moth: { wings: 0.07 },
  frog: { call: 0.085, splash: 0.051, land: 0.05 },
  rat: { feet: 0.037, splash: 0.038 },
  hare: { feet: 0.08, land: 0.049 },
  crab: { feet: 0.033, splash: 0.027 },
};

/** How long before another of the same sort may be heard, whoever it is. */
const GAP: Record<WildSound, number> = { wings: 2.5, call: 90, feet: 5, splash: 2, land: 2 };

const BIRDS = new Set<WildKind>(['crow', 'gull', 'heron', 'pigeon', 'wader', 'owl']);
const SOFT = new Set<Surface>(['mud', 'ash', 'grass', 'wet', 'shallow', 'swim']);

const amp = (db: number): number => Math.pow(10, db / 20);
const within = (v: number, lo: number, hi: number): number => (v > lo ? Math.min(v, hi) : lo);

/** Something sounding now: its gain, and when it will be over. */
interface Going {
  kind: WildKind;
  gain: GainNode;
  end: number;
}

export class Heard {
  /** The ground underfoot is the ground under them. */
  surface: () => Surface = () => 'stone';
  private going: Going[] = [];
  private readonly last: Partial<Record<WildSound, number>> = {};
  /** Whether the company has been anywhere else since something called. */
  private moved = true;
  private seed = 0x5eed;
  private trim = 1;

  /** `ready`: the sheets of short takes are cut up and to hand. */
  constructor(private readonly desk: Desk, private readonly ready: () => void = () => undefined) {}

  /** The company has come somewhere else. */
  visit(): void {
    this.moved = true;
  }

  /** Asked for by whatever has just moved. It is not heard if one like it was, lately. A call is heard once to a visit. */
  hear(kind: WildKind, what: WildSound, pan: number, far: number): boolean {
    // (Whatever a frog was saying, it is not saying it on its way into the water.)
    if (kind === 'frog' && what !== 'call') this.hush(kind);
    const now = this.desk.now;
    const last = this.last[what];
    if (last !== undefined && now - last < GAP[what]) return false;
    if (what === 'call' && !this.moved) return false;
    if (!this.make(kind, what, pan, far)) return false;
    this.last[what] = now;
    if (what === 'call') this.moved = false;
    return true;
  }

  /** They stop: all of them, or one kind. */
  hush(kind?: WildKind): void {
    if (!this.going.length) return;
    const t = this.desk.now;
    this.going = this.going.filter((g) => {
      if (g.end <= t) return false;
      if (kind && g.kind !== kind) return true;
      g.gain.gain.cancelScheduledValues(t);
      g.gain.gain.setValueAtTime(1, t);
      g.gain.gain.linearRampToValueAtTime(0, t + 0.09);
      return false;
    });
  }

  /**
   * The sound itself, whatever else is going on (a reel asks for it here). `pan` -1 to 1; `far` 0, as near as the company's
   * own feet, to 1, the end of the street: quieter, duller, and more of it the room's. False: there is nothing to hear.
   */
  make(kind: WildKind, what: WildSound, pan = 0, far = 0): boolean {
    if (kind === 'cat') return false;
    this.ready();
    const { ctx } = this.desk;
    const side = within(pan, -0.9, 0.9);
    const off = within(far, 0, 1);
    const t = this.desk.now + 0.012;
    const gain = ctx.createGain();
    const air = this.desk.filter('lowpass', 9000 * Math.pow(1 - off, 1.4) + 1300, 0.4);
    const pans = ctx.createStereoPanner();
    pans.pan.value = side;
    this.trim = (TRIM[kind]?.[what] ?? 1) * amp(-7 * off);
    const secs = this[what](kind, t, air);
    if (!secs) return false;
    if (what === 'wings') {
      // Going away: further to the side it is on, and into the dark.
      pans.pan.setValueAtTime(side, t);
      pans.pan.linearRampToValueAtTime(within(side * 1.5, -0.95, 0.95), t + secs);
      air.frequency.setValueAtTime(air.frequency.value, t);
      air.frequency.exponentialRampToValueAtTime(Math.max(600, air.frequency.value * 0.3), t + secs);
    }
    air.connect(pans).connect(gain).connect(this.desk.place(0, 0.3 + 0.6 * off));
    this.going = this.going.filter((g) => g.end > t);
    this.going.push({ kind, gain, end: t + secs });
    return true;
  }

  // ---------------------------------------------------------------- what each of them does. Each says how long it goes on, or 0

  private wings(kind: WildKind, t: number, out: AudioNode): number {
    if (kind === 'dragonfly') return this.whirr(t, 0.55, out);
    const w = WINGS[kind];
    if (!w || (w[2] && !this.has('cry_2'))) return 0;
    const [hz, n, rate, air, lp] = w;
    const tone = this.thin(lp, out);
    let at = 0;
    for (let i = 0; i < n; i++) {
      // The first are the hardest and the quickest; then it has the air under it, and is going.
      const k = Math.pow(1 - i / n, 1.25) * this.about(1, 0.12);
      if (rate) this.bit('cry_2', BEATS[i ? 1 + (this.roll(4) | 0) : 0], t + at, rate * this.about(1, 0.05), k, tone);
      if (air) this.breath(t + at, 0.62 / hz, kind === 'owl' ? 640 : Math.max(620, 900 * rate), 0.42 * air * k, tone);
      at += (this.about(1, 0.05) * (i < 2 ? 0.86 : 1)) / hz;
    }
    return at + 0.3;
  }

  private call(kind: WildKind, t: number, out: AudioNode): number {
    switch (kind) {
      case 'crow':
        // One. It is lower than a crow ought to be.
        return this.bit('air_crow', [0.02, 1.35, 1], t, 1.25 * this.about(1, 0.04), 1, out, 0.02, 0.5);
      case 'heron':
        // Shorter, and shut off.
        return this.bit('air_crow', [0.1, 0.62, 1], t, 1.02 * this.about(1, 0.04), 1, out, 0.03, 0.16);
      case 'gull':
        return this.bit('air_gull', [0.02, 1.2, 1], t, 0.7 * this.about(1, 0.03), 1, out, 0.06, 0.8);
      case 'owl':
        return this.hoot(t, out);
      case 'frog':
        return this.croaks(t, out);
      default:
        return 0;
    }
  }

  private feet(kind: WildKind, t: number, out: AudioNode): number {
    const soft = SOFT.has(this.surface());
    switch (kind) {
      case 'rat':
        // Along the foot of a wall, in bursts.
        return soft ? this.patter(t, 7, 0.085, 'step_grass', 1.7, 1.1, out) : this.patter(t, 11, 0.068, 'nib', 1.45, 1, out);
      case 'crab':
        return soft ? this.patter(t, 6, 0.11, 'step_salt', 1.8, 0.8, out) : this.patter(t, 8, 0.095, 'nib', 1.9, 0.8, out);
      case 'crow':
      case 'pigeon':
      case 'owl':
        return soft ? this.patter(t, 3, 0.24, 'step_grass', 1.35, 1.1, out) : this.patter(t, 3, 0.21, 'nib', 0.9, 1, out);
      case 'gull':
        return this.patter(t, 3, 0.27, 'step_mud', 1.3, 0.5, out);
      case 'heron':
        // One foot, put down; and after a while the other.
        return this.patter(t, 2, 1.05, 'step_shallow', 0.72, 0.8, out);
      case 'wader':
        return this.patter(t, 5, 0.12, 'step_shallow', 1.5, 0.6, out);
      case 'hare': {
        // Two and two, and gone.
        for (let i = 0; i < 4; i++) this.patter(t + i * 0.34, 2, 0.075, 'step_grass', 0.8, 0.8 * (1 - i * 0.2), out);
        return this.has('step_grass') ? 1.7 : 0;
      }
      default:
        return 0;
    }
  }

  private splash(kind: WildKind, t: number, out: AudioNode): number {
    const big = kind === 'heron' || kind === 'gull';
    if (!big && kind !== 'frog' && kind !== 'rat' && kind !== 'wader' && kind !== 'crab') return 0;
    const tone = this.desk.filter('lowpass', big ? 1900 : 1300, 0.5);
    tone.connect(out);
    // (The hole it goes in by, and the water closing.)
    const drop = big ? 0 : this.bit('air_drip', [0, 0.3, 1], t, kind === 'frog' ? 0.5 : 0.75, 1, tone, 0.004, 0.1, 2);
    const wash = this.bit('slosh', [0.36, big ? 0.9 : 0.42, 1], t + (big ? 0 : 0.03), this.about(big ? 0.85 : 1.1, 0.06), big ? 1 : 0.4, tone, 0.02, big ? 0.7 : 0.3);
    return Math.max(drop, wash);
  }

  private land(kind: WildKind, t: number, out: AudioNode): number {
    if (kind === 'frog') return this.patter(t, 1, 0.1, 'step_mud', 1.5, 1, out);
    if (kind === 'hare') return this.patter(t, 2, 0.08, 'step_grass', 0.8, 1, out);
    const w = WINGS[kind];
    if (!w || !BIRDS.has(kind)) return 0;
    // Two beats against the air, shorter than the rest; and it has hold of something.
    const tone = this.thin(w[4], out);
    const gap = 0.6 / w[0];
    for (let i = 0; i < 2; i++) {
      if (w[2]) this.bit('cry_2', BEATS[1 + i * 2], t + i * gap, w[2] * 1.15, 0.8 - i * 0.25, tone);
      this.breath(t + i * gap, gap * 0.9, 700, 0.3 * w[3], tone);
    }
    const claws = this.patter(t + gap * 2, 2, 0.06, SOFT.has(this.surface()) ? 'step_grass' : 'nib', 0.8, 0.5, out);
    return gap * 2 + Math.max(claws, 0.2);
  }

  // ---------------------------------------------------------------- what they are made with

  /** Feathers, and none of the weight behind them: the bottom of a wingbeat is where the wind already is, and is only lost in it. */
  private thin(hz: number, out: AudioNode): AudioNode {
    const f = this.desk.filter('highpass', hz * 0.11, 0.6);
    f.connect(this.desk.filter('lowpass', hz, 0.5)).connect(out);
    return f;
  }

  private has(key: string): boolean {
    return !!this.desk.takes.get(key)?.length;
  }

  /** Its own dice: 0 up to `n`. */
  private roll(n: number): number {
    this.seed = (this.seed + 0x6d2b79f5) | 0;
    let r = Math.imul(this.seed ^ (this.seed >>> 15), 1 | this.seed);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return (((r ^ (r >>> 14)) >>> 0) / 4294967296) * n;
  }
  private about(v: number, by: number): number {
    return v * (1 - by + this.roll(by * 2));
  }

  /** A stretch of a recording, shut at both ends so that neither is heard. Says how long it lasts, or 0 if it is not here. */
  private bit(key: string, cut: Cut | null, t: number, rate: number, gain: number, out: AudioNode, attack = 0.005, release = 0.03, take = -1): number {
    const bufs = this.desk.takes.get(key);
    if (!bufs?.length) return 0;
    const buf = bufs[take < 0 ? this.roll(bufs.length) | 0 : take % bufs.length];
    const from = cut ? Math.min(cut[0], buf.duration) : 0;
    const len = Math.min(cut ? cut[1] : buf.duration, buf.duration - from);
    const secs = len / rate;
    if (secs < 0.01) return 0;
    const { ctx } = this.desk;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    const up = Math.min(attack, secs * 0.3);
    const down = Math.min(release, secs * 0.65);
    const peak = gain * (cut ? cut[2] : 1) * this.trim;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(peak, t + up);
    g.gain.setValueAtTime(peak, t + secs - down);
    g.gain.linearRampToValueAtTime(0, t + secs);
    src.connect(g).connect(out);
    src.start(t, from);
    src.stop(t + secs + 0.01);
    return secs;
  }

  /** Air, pushed: up, and gone. */
  private breath(t: number, len: number, hz: number, gain: number, out: AudioNode): void {
    const { ctx, noise } = this.desk;
    const n = ctx.createBufferSource();
    n.buffer = noise;
    n.loop = true;
    const f = this.desk.filter('bandpass', hz, 0.8);
    f.frequency.setValueAtTime(hz, t);
    f.frequency.exponentialRampToValueAtTime(hz * 0.55, t + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain * this.trim, t + len * 0.4);
    g.gain.linearRampToValueAtTime(0, t + len);
    n.connect(f).connect(g).connect(out);
    n.start(t, this.roll(1.5));
    n.stop(t + len + 0.01);
  }

  /** A run of small feet: not even, and each a little different. */
  private patter(t: number, n: number, gap: number, key: string, rate: number, gain: number, out: AudioNode): number {
    if (!this.has(key)) return 0;
    let at = 0;
    let end = 0;
    for (let i = 0; i < n; i++) {
      end = at + this.bit(key, null, t + at, rate * this.about(1, 0.1), gain * this.about(0.8, 0.25), out, 0.001, 0.02);
      at += gap * this.about(1, 0.22) * (n > 5 && i % 4 === 3 ? 1.9 : 1);
    }
    return end;
  }

  /** Four stiff wings, too fast to count. */
  private whirr(t: number, len: number, out: AudioNode): number {
    const beat = this.desk.ctx.createGain();
    beat.gain.value = 0.5;
    const depth = this.desk.ctx.createGain();
    depth.gain.value = 0.5;
    this.desk.osc('sine', 31, t, t + len + 0.02, depth);
    depth.connect(beat.gain);
    beat.connect(out);
    this.breath(t, len, 2500, 1, beat);
    return len;
  }

  /** One note, low, with breath in it, that sinks as it ends. */
  private hoot(t: number, out: AudioNode): number {
    const { ctx } = this.desk;
    const len = 1.05;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(this.trim, t + 0.13);
    g.gain.linearRampToValueAtTime(0.72 * this.trim, t + 0.5);
    g.gain.linearRampToValueAtTime(0, t + len);
    g.connect(out);
    const second = ctx.createGain();
    second.gain.value = 0.07;
    second.connect(g);
    const hz = this.about(322, 0.03);
    for (const [k, to] of [[1, g], [2, second]] as const) {
      const o = this.desk.osc('sine', hz * k, t, t + len + 0.01, to);
      o.frequency.setValueAtTime(hz * 0.955 * k, t);
      o.frequency.linearRampToValueAtTime(hz * k, t + 0.16);
      o.frequency.setValueAtTime(hz * k, t + 0.5);
      o.frequency.linearRampToValueAtTime(hz * 0.93 * k, t + len);
    }
    this.breath(t, len * 0.8, 520, 0.12, out);
    return len;
  }

  /** A frog, by itself, not hurrying. It gets through a few of them, unless somebody comes. */
  private croaks(t: number, out: AudioNode): number {
    if (!this.has('air_crow')) return 0;
    const { ctx } = this.desk;
    const n = 4 + (this.roll(3) | 0);
    const throat = ctx.createGain();
    throat.gain.value = 0.5;
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    depth.connect(throat.gain);
    const f = this.desk.filter('lowpass', 1200, 0.8);
    throat.connect(f).connect(out);
    let at = 0;
    let end = 0;
    for (let i = 0; i < n; i++) {
      end = at + this.bit('air_crow', [0.1 + this.roll(0.3), 0.27, 1], t + at, 0.6 * this.about(1, 0.05), this.about(0.9, 0.1), throat, 0.07, 0.14);
      at += this.about(1.5, 0.2);
    }
    // (What makes it a croak: it comes in beads.)
    this.desk.osc('triangle', 22, t, t + end + 0.02, depth);
    return end;
  }
}

let ears: () => Heard | null = () => null;
/** audio.ts says here who is listening: nobody, whenever this is no moment for it. */
export const lendEars = (f: () => Heard | null): void => { ears = f; };

/** Something small has been heard, on this side and this far off (0 near, 1 far). Call it once, as the thing begins. False: it was not heard, and that is nearly always all right. */
export const hearWild = (kind: WildKind, what: WildSound, pan = 0, far = 0.4): boolean => ears()?.hear(kind, what, pan, far) ?? false;

/** It stops, wherever it had got to: the frog, when she comes near. */
export const hushWild = (kind?: WildKind): void => ears()?.hush(kind);

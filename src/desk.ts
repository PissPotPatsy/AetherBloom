// The mixing desk: where every sound in the game goes through, and the few tools sounds are made with. It works the
// same on the live page and on a page rendered ahead of time (scripts/tools/score_render.py), so what is measured is
// what is heard.
//
//   effects ---- the room's tone ---------+
//      \-------- the room's echo ---------+
//   music ------ the room's tone, ducked -+--- glue --- limiter --- out
//      \-------- the score's hall --------+
//       \------- the room's echo ---------+
//   air (wind, water, rain) -- muffled when it is outside and we are not --+

import { ROOMS, Room, buildImpulse, roomImpulse } from './acoustics';
import { atOnce, inPieces } from './breath';

/** One instrument in the bank: a file of notes laid end to end. */
export interface Voice {
  file: string;
  kind: 'sustain' | 'strike';
  gain: number;
  attack: number;
  release: number;
  /** [midi, start, length, loop start, loop end], seconds in the file. */
  notes: Array<[number, number, number, number?, number?]>;
}

/** A recorded take asked for: how it is to be played. */
export interface TakeOpts {
  rate?: number;
  gain?: number;
  /** Seconds from now. */
  at?: number;
  /** Share sent to the room's echo. */
  send?: number;
  pan?: number;
  /** A low-pass and a high-pass, Hz. */
  lp?: number;
  hp?: number;
  /** Fade it in, and out again after so long. */
  attack?: number;
  hold?: number;
  release?: number;
  /** Which take, if it matters. */
  take?: number;
  /** How far the pitch may wander, as a share (default 0.05). */
  loose?: number;
  /** Played backwards. */
  back?: boolean;
}

/** A room's echo, and how much of it is heard. */
interface Echo {
  room: Room;
  /** Where what is to be echoed goes in. */
  into: GainNode;
  gain: GainNode;
  /** Whether anything is being sent to it. */
  fed: boolean;
}

/** Seconds of an echo to a convolver: see `fit`. */
const PIECE = 1;

const wide = (g: GainNode): GainNode => {
  g.channelCount = 2;
  g.channelCountMode = 'explicit';
  return g;
};

export class Desk {
  readonly master: GainNode;
  readonly music: GainNode;
  /** The score's own echo. */
  readonly musicSend: GainNode;
  readonly sfx: GainNode;
  /** The echo of wherever the company is. */
  readonly send: GainNode;
  readonly air: GainNode;
  readonly noise: AudioBuffer;
  readonly takes = new Map<string, AudioBuffer[]>();
  private readonly backs = new WeakMap<AudioBuffer, AudioBuffer>();
  private readonly lastTake = new Map<string, number>();
  private readonly duck: GainNode;
  private readonly musicTone: BiquadFilterNode;
  private readonly musicRoom: GainNode;
  private readonly musicHall: GainNode;
  private readonly out: DynamicsCompressorNode;
  private toneIn: GainNode;
  /** When it began to open. */
  private toneAt = -9;
  private tone: BiquadFilterNode[] = [];
  private echo: Echo | null = null;
  /** The echoes made so far, each on convolvers of its own, the last used last. */
  private readonly echoes = new Map<Room, Echo>();
  private readonly making = new Map<Room, Promise<Echo>>();
  room: Room = 'street';
  /** Set while a page is being rendered ahead of time: when the sound being put down is to be heard. */
  clock: number | null = null;
  /** Now, as far as a sound being made is concerned. Every recipe counts from here, never from the context's own clock. */
  get now(): number {
    return this.clock ?? this.ctx.currentTime;
  }

  constructor(readonly ctx: BaseAudioContext, level: number) {
    const gain = (v: number): GainNode => {
      const g = ctx.createGain();
      g.gain.value = v;
      // Always two channels: a bus that falls back to one as a panned sound ends resets the filters after it, and they tick.
      return wide(g);
    };
    this.master = gain(level);
    const glue = ctx.createDynamicsCompressor();
    glue.threshold.value = -18;
    glue.knee.value = 12;
    glue.ratio.value = 2.2;
    glue.attack.value = 0.018;
    glue.release.value = 0.28;
    this.out = ctx.createDynamicsCompressor();
    this.out.threshold.value = -4;
    this.out.knee.value = 2;
    this.out.ratio.value = 18;
    this.out.attack.value = 0.002;
    this.out.release.value = 0.12;
    this.master.connect(glue).connect(this.out).connect(ctx.destination);

    this.sfx = gain(0.6);
    this.toneIn = gain(1);
    this.sfx.connect(this.toneIn);
    this.send = gain(1);
    this.music = gain(0.55);
    this.duck = gain(1);
    this.musicTone = ctx.createBiquadFilter();
    this.musicTone.type = 'lowpass';
    this.musicTone.frequency.value = Math.min(20000, ctx.sampleRate / 2 - 100);
    this.musicTone.Q.value = 0.3;
    this.music.connect(this.musicTone).connect(this.duck).connect(this.master);
    this.musicSend = gain(0.55);
    this.musicHall = gain(1);
    this.musicRoom = gain(0);
    this.musicSend.connect(this.musicHall);
    // (On the live page the hall opens a moment after the first key, not while it is being pressed.)
    if (this.live) void roomImpulse(ctx, 'cathedral').then((b) => inPieces(this.fit(b, this.musicHall, this.duck)));
    else atOnce(this.fit(buildImpulse(ctx, 'cathedral'), this.musicHall, this.duck));
    this.musicSend.connect(this.musicRoom).connect(this.send);

    this.air = gain(0.5);
    this.air.connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = this.noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.enter(this.room, true);
  }

  /** Whether this is the page as it is played, and not one being rendered ahead of time. */
  private get live(): boolean {
    return this.ctx instanceof AudioContext;
  }

  /**
   * An echo put between two nodes. Handing a convolver five seconds of one stops the page for as long as two or three frames, and
   * on a phone for as long as ten; so it is given to several, a second of it to each, and each is a second later than the last.
   * What comes out is the same.
   */
  private *fit(b: AudioBuffer, from: AudioNode, to: AudioNode): Generator<void, void, void> {
    const { ctx } = this;
    const n = b.sampleRate * PIECE;
    let at = from;
    for (let a = 0; ; ) {
      const len = Math.min(n, b.length - a);
      const part = ctx.createBuffer(b.numberOfChannels, len, b.sampleRate);
      for (let c = 0; c < b.numberOfChannels; c++) part.copyToChannel(b.getChannelData(c).subarray(a, a + len), c);
      const conv = ctx.createConvolver();
      conv.normalize = false;
      conv.buffer = part;
      at.connect(conv).connect(to);
      a += n;
      if (a >= b.length) return;
      const later = ctx.createDelay(PIECE);
      later.delayTime.value = PIECE;
      at.connect(later);
      at = later;
      yield;
    }
  }
  private hang(room: Room): Echo {
    const into = wide(this.ctx.createGain());
    const gain = this.ctx.createGain();
    gain.gain.value = 0;
    gain.connect(this.master);
    return { room, into, gain, fed: false };
  }
  private keep(e: Echo): Echo {
    this.echoes.set(e.room, e);
    this.trim(e.room);
    return e;
  }
  /**
   * The last few are kept: a journey goes back and forth between the same two or three, so those are never let go. One
   * still dying away is let finish, and goes after.
   */
  private trim(room?: Room): void {
    for (const [k, old] of [...this.echoes].slice(0, -4)) {
      if (this.echoes.size <= 6) return;
      if (k === room || k === this.room || old === this.echo || old.fed) continue;
      this.echoes.delete(k);
      old.gain.disconnect();
    }
  }
  private starve(e: Echo): void {
    if (e.fed) this.send.disconnect(e.into);
    e.fed = false;
  }

  /**
   * A door, or the edge of somewhere, is near: its echo is built now, between frames, so that nothing has to wait for it on
   * the way through. One at a time. (True: it is ready.)
   */
  near(room: Room): boolean {
    if (this.echoes.has(room)) return true;
    if (this.live && !this.making.size) void this.make(room);
    return false;
  }
  private make(room: Room): Promise<Echo> {
    let p = this.making.get(room);
    if (!p) {
      const e = this.hang(room);
      p = roomImpulse(this.ctx, room)
        .then((b) => inPieces(this.fit(b, e.into, e.gain)))
        .then(() => {
          this.making.delete(room);
          return this.keep(e);
        });
      this.making.set(room, p);
    }
    return p;
  }

  /** From one echo to another: the last is left to die away under the new. */
  private echoTo(e: Echo, wet: number, now: boolean): void {
    const t = this.now;
    const old = this.echo;
    if (old === e) return;
    this.echo = e;
    this.echoes.delete(e.room);
    this.echoes.set(e.room, e);
    if (!e.fed) this.send.connect(e.into);
    e.fed = true;
    e.gain.gain.cancelScheduledValues(t);
    if (now) e.gain.gain.setValueAtTime(wet, t);
    else e.gain.gain.setTargetAtTime(wet, t, 0.35);
    if (!old) return;
    old.gain.gain.cancelScheduledValues(t);
    old.gain.gain.setTargetAtTime(0, t, now ? 0.001 : 0.35);
    // (Nothing more goes into it, unless they have come back; what is in it runs out unheard.)
    this.later(2500, () => {
      if (this.echo === old) return;
      this.starve(old);
      this.trim();
    });
  }

  /** The room itself stops, and is not heard again for so long (audio.cut). */
  still(secs: number): void {
    if (!this.echo) return;
    const t = this.now;
    const g = this.echo.gain.gain;
    g.cancelScheduledValues(t);
    g.setTargetAtTime(0, t, 0.01);
    g.setTargetAtTime(ROOMS[this.echo.room].wet, t + secs, 0.6);
  }

  /** The company has come somewhere that sounds different: one echo dies away as the other comes up, and nothing clicks. */
  enter(room: Room, now = false): void {
    const ctx = this.ctx;
    const t = this.now;
    const r = ROOMS[room];
    this.room = room;
    // Each place has an echo of its own. One that was not made ready is made now, a little at a time, and the old one goes on till then.
    const kept = this.echoes.get(room);
    if (kept) this.echoTo(kept, r.wet, now);
    else if (!this.live) {
      const e = this.hang(room);
      atOnce(this.fit(buildImpulse(ctx, room), e.into, e.gain));
      this.echoTo(this.keep(e), r.wet, now);
    }
    else void this.make(room).then((e) => { if (this.room === room) this.echoTo(e, r.wet, now); });
    this.musicTone.frequency.setTargetAtTime(Math.min(r.musicTone, ctx.sampleRate / 2 - 100), t, now ? 0.001 : 0.8);
    this.musicHall.gain.setTargetAtTime(1 - 0.75 * r.music, t, now ? 0.001 : 0.8);
    this.musicRoom.gain.setTargetAtTime(r.music * 0.8, t, now ? 0.001 : 0.8);
    // The direct sound: what a small room, or water, does to it before any echo.
    const inn = wide(ctx.createGain());
    let node: AudioNode = inn;
    this.tone = r.tone.map((f) => {
      const b = ctx.createBiquadFilter();
      b.type = f.type;
      b.frequency.value = f.f;
      if (f.q !== undefined) b.Q.value = f.q;
      if (f.gain !== undefined) b.gain.value = f.gain;
      node.connect(b);
      node = b;
      return b;
    });
    node.connect(this.master);
    const was = this.toneIn;
    // (Through one door and straight on through another: the first is not all the way open yet, and closes from where it is.)
    const open = Math.max(0, Math.min(1, (t - this.toneAt) / 0.25));
    this.toneIn = inn;
    this.toneAt = now ? -9 : t;
    if (now) {
      this.sfx.disconnect();
      this.sfx.connect(inn);
      return;
    }
    // (Shut from the start, and not only from now: on a page rendered ahead of time, every room there will be is already here.)
    inn.gain.value = 0;
    inn.gain.setValueAtTime(0, t);
    inn.gain.linearRampToValueAtTime(1, t + 0.25);
    this.sfx.connect(inn);
    was.gain.cancelScheduledValues(t);
    if (open < 1) was.gain.linearRampToValueAtTime(open, t);
    else was.gain.setValueAtTime(1, t);
    was.gain.linearRampToValueAtTime(0, t + 0.25);
    this.later(500, () => { this.sfx.disconnect(was); was.disconnect(); });
  }

  /** Tidying up once something has died away. (A page being rendered is thrown away whole.) */
  private later(ms: number, what: () => void): void {
    if (this.ctx instanceof AudioContext) window.setTimeout(what, ms);
  }

  /** Something that matters is sounding: the music makes way for it, and comes back slowly. */
  giveWay(depth: number, hold: number, at = 0): void {
    let t = this.now + at;
    const to = 1 - depth;
    const end = t + hold;
    const g = this.duck.gain;
    const { way } = this;
    if (t < way.end && to > way.to) {
      // Something greater is still sounding. A lesser thing does not bring the music back early; at most it holds it a little longer.
      if (end <= way.end) return;
      t = way.end;
    }
    g.cancelScheduledValues(t);
    g.setTargetAtTime(to, t, 0.03);
    g.setTargetAtTime(1, end, 0.5);
    this.way = { to, end };
  }
  private way = { to: 1, end: 0 };

  // ---------------------------------------------------------------- what sounds are made with

  /** Up to a height, held, and away. */
  env(g: GainNode, t: number, peak: number, attack: number, hold: number, release: number): void {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + Math.max(attack, hold));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(attack, hold) + release);
  }

  osc(type: OscillatorType, f: number, t: number, end: number, out: AudioNode, detune = 0): OscillatorNode {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = f;
    o.detune.value = detune;
    o.connect(out);
    o.start(t);
    o.stop(end);
    return o;
  }

  hiss(t: number, end: number, out: AudioNode): AudioBufferSourceNode {
    const n = this.ctx.createBufferSource();
    n.buffer = this.noise;
    n.loop = true;
    n.connect(out);
    n.start(t, Math.random() * 1.5);
    n.stop(end);
    return n;
  }

  filter(type: BiquadFilterType, f: number, q = 0.7, gain = 0): BiquadFilterNode {
    const b = this.ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = Math.min(f, this.ctx.sampleRate / 2 - 100);
    b.Q.value = q;
    b.gain.value = gain;
    return b;
  }

  /** Somewhere to put a sound: panned, with a share going to the room's echo. */
  place(pan = 0, send = 0.5, out: AudioNode = this.sfx): GainNode {
    const g = this.ctx.createGain();
    let node: AudioNode = g;
    if (pan) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      node = p;
    }
    node.connect(out);
    if (send > 0) {
      const s = this.ctx.createGain();
      s.gain.value = send;
      node.connect(s).connect(this.send);
    }
    return g;
  }

  /** One recorded take, never the same one twice running. False if there is none loaded. */
  take(key: string, o: TakeOpts = {}): boolean {
    const bufs = this.takes.get(key);
    if (!bufs?.length) return false;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    const last = this.lastTake.get(key) ?? -1;
    let i = o.take ?? Math.floor(Math.random() * bufs.length);
    if (o.take === undefined && bufs.length > 1 && i === last) i = (i + 1) % bufs.length;
    this.lastTake.set(key, i);
    const buf = bufs[i % bufs.length];
    src.buffer = o.back ? this.backwards(buf) : buf;
    const loose = o.loose ?? 0.05;
    src.playbackRate.value = (o.rate ?? 1) * (1 - loose + Math.random() * loose * 2);
    const t = this.now + 0.003 + (o.at ?? 0);
    const g = ctx.createGain();
    const peak = (o.gain ?? 0.35) * (0.86 + Math.random() * 0.14);
    const len = buf.duration / src.playbackRate.value;
    // (Started first: a source cannot be told when to stop until it has been told when to start.)
    src.start(t);
    if (o.attack || o.hold !== undefined || o.release) {
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(peak, t + (o.attack ?? 0.003));
      const hold = Math.max(o.attack ?? 0.003, Math.min(o.hold ?? len, len) - (o.release ?? 0.05));
      g.gain.setValueAtTime(peak, t + hold);
      g.gain.linearRampToValueAtTime(0, t + hold + (o.release ?? 0.05));
      src.stop(t + hold + (o.release ?? 0.05) + 0.02);
    } else g.gain.value = peak;
    let node: AudioNode = src;
    if (o.hp) { const f = this.filter('highpass', o.hp); node.connect(f); node = f; }
    if (o.lp) { const f = this.filter('lowpass', o.lp); node.connect(f); node = f; }
    node.connect(g).connect(this.place(o.pan, o.send ?? 0.5));
    return true;
  }

  private backwards(b: AudioBuffer): AudioBuffer {
    let r = this.backs.get(b);
    if (!r) {
      r = this.ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
      for (let c = 0; c < b.numberOfChannels; c++) {
        const d = Float32Array.from(b.getChannelData(c)).reverse();
        r.copyToChannel(d, c);
      }
      this.backs.set(b, r);
    }
    return r;
  }
}

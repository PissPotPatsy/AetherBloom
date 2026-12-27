// The players: they read a piece (src/score) a moment ahead of when it is heard, and play it on the sampled
// instruments, or on drawn ones where a sample will not load.

import type { Bank } from './bank';
import type { Desk } from './desk';
import { TRACKS, TrackId } from './score';
import { Inst, Part, Track, noteOf, tokens } from './score/types';

/** A line being played: where its notes go, and whether the fight wants it. */
interface Line {
  part: Part;
  tokens: string[];
  out: GainNode;
  wanted: boolean;
}
/** A track being played: where it has got to, and its own gain (which is what fades). */
export interface Playing {
  id: TrackId;
  track: Track;
  gain: GainNode;
  lines: Line[];
  longest: number;
  step: number;
  next: number;
  /** Set on a track that is fading out: when the fade ends and it stops. */
  until?: number;
  /** Not to begin before its instruments are here. */
  waiting: boolean;
}

/** What is drawn when a sampled instrument is not there. */
const DRAWN: Partial<Record<Inst, Inst>> = {
  violin: 'lead', viola: 'lead', cello: 'lead', psaltery: 'lead', recorder: 'lead', flute: 'lead', clarinet: 'lead', bassoon: 'lead', horn: 'lead',
  tremhigh: 'pad', tremlow: 'pad', organ: 'pad', pedal: 'low', bass: 'low', glass: 'pad',
  pizz: 'pluck', piano: 'pluck', harp: 'pluck', musicbox: 'bell', marimba: 'pluck',
  tubular: 'bell', handbell: 'bell', vibes: 'bell', timpani: 'kick', drum: 'kick', frame: 'kick', anvil: 'snare',
};
const SUNG = new Set<Inst>(['choir', 'men', 'hum', 'voice', 'child']);
const HITS = new Set<Inst>(['drum', 'frame', 'gong', 'swell', 'anvil', 'kick', 'snare', 'hat']);

/** The same looseness every time for the same note, so a render and the live page agree. */
const seeded = (a: number, b: number): number => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export class Players {
  /** 0 a fight that is going well, 1 one that is nearly lost. */
  private tension = 0;
  private indoors = false;

  constructor(private readonly desk: Desk, private readonly bank: Bank) {}

  /** Which sampled instruments a piece asks for. */
  static cast(id: TrackId): string[] {
    return [...new Set(TRACKS[id].parts.map((p) => p.inst as string))];
  }

  begin(id: TrackId, start: number, fade: number): Playing {
    const { ctx } = this.desk;
    const track = TRACKS[id];
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0, now);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(1, start + fade);
    gain.connect(this.desk.music);
    // The echo fades with it: a piece that has gone leaves only the end of its own last note.
    const echo = ctx.createGain();
    echo.gain.value = 0.75 + 0.75 * (track.room ?? 0);
    gain.connect(echo).connect(this.desk.musicSend);
    const lines = track.parts.map((part): Line => {
      const out = ctx.createGain();
      const wanted = this.wants(part);
      out.gain.value = wanted ? 1 : 0;
      let node: AudioNode = out;
      if (part.tone) {
        const f = this.desk.filter('lowpass', part.tone, 0.5);
        node.connect(f);
        node = f;
      }
      if (part.pan) {
        const p = ctx.createStereoPanner();
        p.pan.value = part.pan;
        node.connect(p);
        node = p;
      }
      node.connect(gain);
      // More of this line than of the rest in the echo.
      if (part.send) {
        const s = ctx.createGain();
        s.gain.value = part.send;
        node.connect(s).connect(this.wet(gain));
      }
      return { part, tokens: tokens(part.pattern), out, wanted };
    });
    return { id, track, gain, lines, longest: Math.max(...lines.map((l) => l.tokens.length)), step: 0, next: start, waiting: false };
  }

  /** One extra echo send for a piece, which fades as the piece does. */
  private readonly wets = new WeakMap<GainNode, GainNode>();
  private wet(gain: GainNode): GainNode {
    let w = this.wets.get(gain);
    if (!w) {
      w = this.desk.ctx.createGain();
      w.gain.value = 1;
      w.connect(this.desk.musicSend);
      this.wets.set(gain, w);
    }
    return w;
  }

  private wants(p: Part): boolean {
    return !(p.open && this.indoors) && (p.above === undefined || this.tension > p.above) && (p.below === undefined || this.tension <= p.below);
  }

  /** How the fight stands. Lines come and go with it over a few seconds. */
  setTension(v: number, playing: Playing[]): void {
    this.tension = v;
    this.settle(playing);
  }

  /** Gone in under a roof, or come out from under one. */
  setIndoors(v: boolean, playing: Playing[]): void {
    this.indoors = v;
    this.settle(playing);
  }

  private settle(playing: Playing[]): void {
    const t = this.desk.ctx.currentTime;
    for (const p of playing) for (const l of p.lines) {
      const w = this.wants(l.part);
      if (w === l.wanted) continue;
      l.wanted = w;
      l.out.gain.setTargetAtTime(w ? 1 : 0, t, w ? 0.9 : 1.6);
    }
  }

  /** How long a step lasts: a phrase leans back as it ends, and the next one makes a little of it up. */
  private stepLength(tr: Track, step: number): number {
    const base = 60 / tr.bpm / tr.steps;
    if (!tr.sway) return base;
    const n = tr.phrase ?? 32;
    const at = (step % n) / n;
    const lean = at > 0.75 ? ((at - 0.75) / 0.25) ** 1.5 * 0.3 : at < 0.5 ? -0.05 * Math.sin((at / 0.5) * Math.PI) : 0;
    return base * (1 + lean * tr.sway);
  }

  /** Put down the notes due before `to`. False when a piece that does not loop has run out. */
  play(cur: Playing, to: number): boolean {
    const { ctx } = this.desk;
    if (cur.waiting) return true;
    const tr = cur.track;
    // Fallen behind (a stall, a throttled timer in a hidden tab): skip what was missed, not play it all at once.
    while (cur.next < ctx.currentTime - 0.25) {
      cur.next += this.stepLength(tr, cur.step);
      cur.step += 1;
    }
    while (cur.next < to) {
      if (!tr.loop && cur.step >= cur.longest) return false;
      const pass = Math.floor(cur.step / cur.longest) % (tr.passes ?? 1);
      cur.lines.forEach((line, li) => {
        const { part, tokens: toks } = line;
        const i = cur.step % toks.length;
        const tok = toks[i];
        if (tok === '.' || tok === '-') return;
        if (part.on && !part.on.includes(pass)) return;
        // Nobody plays to an empty room: a line the fight does not want is not worked out.
        if (!line.wanted) return;
        let hold = 1;
        while (toks[(i + hold) % toks.length] === '-' && hold < toks.length) hold++;
        let dur = 0;
        for (let k = 0; k < hold; k++) dur += this.stepLength(tr, cur.step + k);
        const loose = (part.human ?? 0.012) * (seeded(cur.step, li) - 0.35);
        const t = Math.max(ctx.currentTime, cur.next + loose);
        if (HITS.has(part.inst) || /^x/.test(tok)) {
          const hard = noteOf('C4' + tok.slice(1))?.hard ?? 1;
          this.hit(part, t, hard * (0.9 + 0.2 * seeded(cur.step, li + 9)), line.out, cur.step);
          return;
        }
        const chord = tok.split('+');
        const all = noteOf(chord[chord.length - 1])?.hard ?? 1;
        chord.forEach((n, k) => {
          const q = noteOf(n);
          if (q) this.note(part, q.midi + 12 * (part.octave ?? 0), t + k * (part.human ?? 0.012) * 0.7 * seeded(cur.step, k + 30), dur, all * (0.93 + 0.14 * seeded(cur.step, li * 7 + k)), line.out);
        });
      });
      cur.next += this.stepLength(tr, cur.step);
      cur.step += 1;
    }
    return true;
  }

  private note(part: Part, midi: number, t: number, dur: number, hard: number, out: AudioNode): void {
    const s = this.bank.get(part.inst);
    const peak = part.gain * hard;
    if (!s) {
      // (A drawn one is some 12 dB louder than a recorded one asked to play as hard.)
      const standIn = DRAWN[part.inst] !== undefined || SUNG.has(part.inst);
      this.drawn(DRAWN[part.inst] ?? part.inst, 440 * 2 ** ((midi - 69) / 12), t, dur, standIn ? peak * 0.27 : peak, out);
      return;
    }
    const { ctx } = this.desk;
    let z = s.v.notes[0];
    for (const n of s.v.notes) if (Math.abs(n[0] - midi) < Math.abs(z[0] - midi)) z = n;
    const src = ctx.createBufferSource();
    src.buffer = s.buf;
    const rate = 2 ** ((midi - z[0]) / 12);
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    // Played softly, an instrument is darker, not only quieter.
    const soft = this.desk.filter('lowpass', Math.min(18000, 1500 + 7500 * hard ** 1.4 + midi * 14), 0.3);
    src.connect(soft).connect(g).connect(out);
    const level = peak * s.v.gain;
    if (s.v.kind === 'strike') {
      // Struck or plucked: it rings its own length, damped if the note is short.
      const len = z[2] / rate;
      const ring = Math.min(len, Math.max(dur + (part.release ?? 1.6), 0.3));
      g.gain.setValueAtTime(level, t);
      if (ring < len - 0.05) {
        g.gain.setValueAtTime(level, t + Math.max(0.01, ring - 0.4));
        g.gain.linearRampToValueAtTime(0.0001, t + ring);
      }
      src.start(t, z[1], z[2]);
      src.stop(t + ring + 0.05);
      return;
    }
    const attack = Math.min(part.attack ?? s.v.attack, dur * 0.6 + 0.05);
    const release = part.release ?? s.v.release;
    const from = part.slur ? Math.max(ctx.currentTime, t - attack * 0.5) : t;
    const end = t + dur;
    if (z[3] !== undefined && z[4] !== undefined) {
      src.loop = true;
      src.loopStart = z[3];
      src.loopEnd = z[4];
    }
    const swell = part.swell ?? 0;
    g.gain.setValueAtTime(0, from);
    if (swell > 0 && dur > 0.9) {
      // A held note grows to a little past its middle and falls back.
      g.gain.linearRampToValueAtTime(level * (1 - 0.45 * swell), from + attack);
      g.gain.linearRampToValueAtTime(level * (1 + 0.15 * swell), t + dur * 0.58);
      g.gain.linearRampToValueAtTime(level * (1 - 0.5 * swell), end);
    } else {
      g.gain.linearRampToValueAtTime(level, from + attack);
      g.gain.setValueAtTime(level, Math.max(from + attack, end));
    }
    g.gain.setTargetAtTime(0, Math.max(from + attack, end), release / 3.2);
    src.start(from, z[1]);
    src.stop(Math.max(from + attack, end) + release * 1.7);
  }

  private hit(part: Part, t: number, hard: number, out: AudioNode, step: number): void {
    const s = this.bank.get(part.inst);
    if (!s) {
      const d = DRAWN[part.inst] ?? part.inst;
      if (d === 'kick' || d === 'snare' || d === 'hat') this.drum(d, t, part.gain * hard, out);
      return;
    }
    const { ctx } = this.desk;
    const z = s.v.notes[Math.floor(seeded(step, 3) * s.v.notes.length)];
    const src = ctx.createBufferSource();
    src.buffer = s.buf;
    const rate = 2 ** (((part.octave ?? 0) * 12 + (seeded(step, 5) - 0.5) * 0.5) / 12);
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.setValueAtTime(part.gain * hard * s.v.gain, t);
    const f = this.desk.filter('lowpass', Math.min(18000, 900 + 7000 * hard ** 1.5), 0.3);
    src.connect(f).connect(g).connect(out);
    src.start(t, z[1], z[2]);
  }

  // ---------------------------------------------------------------- the drawn instruments

  private vibrato(o: OscillatorNode, t: number, end: number, rate: number, cents: number, delay: number): void {
    const { ctx } = this.desk;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(cents, t + delay);
    lfo.connect(depth).connect(o.detune);
    lfo.start(t);
    lfo.stop(end);
  }

  private drawn(inst: Inst, f: number, t: number, dur: number, gain: number, out: AudioNode): void {
    const d = this.desk;
    const { ctx } = d;
    if (inst === 'kick' || inst === 'snare' || inst === 'hat') {
      this.drum(inst, t, gain, out);
      return;
    }
    const g = ctx.createGain();
    g.connect(out);
    const via = (v: number): GainNode => {
      const q = ctx.createGain();
      q.gain.value = v;
      q.connect(g);
      return q;
    };
    if (inst === 'bell') {
      const end = t + 2.6;
      d.env(g, t, gain, 0.003, 0.003, 2.3);
      d.osc('sine', f, t, end, g);
      d.osc('sine', f * 2.76, t, end, via(0.22));
      d.osc('sine', f * 5.4, t, t + 0.5, via(0.05));
    } else if (inst === 'pluck') {
      const end = t + 0.9;
      const lp = d.filter('lowpass', 2400);
      lp.frequency.setValueAtTime(2400, t);
      lp.frequency.exponentialRampToValueAtTime(380, t + 0.35);
      lp.connect(g);
      d.env(g, t, gain, 0.004, 0.01, 0.75);
      d.osc('triangle', f, t, end, lp);
      d.osc('sawtooth', f, t, end, lp, 5);
    } else if (inst === 'low') {
      const end = t + dur + 0.3;
      d.env(g, t, gain, 0.03, dur * 0.9, 0.25);
      d.osc('triangle', f, t, end, g);
      d.osc('sine', f / 2, t, end, via(0.5));
    } else if (inst === 'pad') {
      const end = t + dur + 1.2;
      const lp = d.filter('lowpass', 900);
      lp.connect(g);
      d.env(g, t, gain, 0.5, dur, 1.0);
      d.osc('sawtooth', f, t, end, lp, -7);
      d.osc('sawtooth', f, t, end, lp, 7);
    } else if (inst === 'choir' || inst === 'men' || inst === 'hum' || inst === 'voice' || inst === 'child') {
      const one = inst === 'voice' || inst === 'child';
      const end = t + dur + 1.5;
      const lp = d.filter('lowpass', one ? 1800 : 1200);
      lp.connect(d.filter('peaking', 750, 2, 9)).connect(g);
      d.env(g, t, gain, one ? 0.12 : 0.7, dur, one ? 0.5 : 1.3);
      for (const c of one ? [0] : [-9, 0, 9]) this.vibrato(d.osc(one ? 'triangle' : 'sawtooth', f, t, end, lp, c), t, end, 4.8 + c * 0.02, one ? 14 : 6, 0.4);
    } else {
      // Anything bowed or blown.
      const end = t + dur + 0.35;
      const lp = d.filter('lowpass', 1900);
      lp.connect(g);
      d.env(g, t, gain * 0.8, 0.09, dur * 0.92, 0.3);
      this.vibrato(d.osc('triangle', f, t, end, lp), t, end, 5, 9, 0.3);
      d.osc('sine', f * 2, t, end, via(0.1));
    }
  }

  private drum(inst: Inst, t: number, gain: number, out: AudioNode): void {
    const d = this.desk;
    const g = d.ctx.createGain();
    g.connect(out);
    if (inst === 'kick') {
      d.env(g, t, gain, 0.003, 0.012, 0.32);
      const o = d.osc('sine', 110, t, t + 0.4, g);
      o.frequency.setValueAtTime(110, t);
      o.frequency.exponentialRampToValueAtTime(38, t + 0.18);
      return;
    }
    const f = inst === 'snare' ? d.filter('bandpass', 1500, 0.8) : d.filter('highpass', 6000);
    f.connect(g);
    d.env(g, t, gain, 0.002, 0.008, inst === 'snare' ? 0.14 : 0.04);
    d.hiss(t, t + 0.22, f);
  }
}

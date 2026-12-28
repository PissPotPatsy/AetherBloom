import { COLS, INK, ROWS, Screen, toScript } from './render';
import type { Look, Motif } from './looks';
import { darker } from './inks';

/** How a spell crosses the field from whoever cast it to whoever it is for. */
export type TravelStyle = 'bolt' | 'orb' | 'lob' | 'chain' | 'scatter' | 'wave' | 'script' | 'strikeout' | 'sky' | 'rise' | 'ring' | 'shock' | 'none';

/** What each weapon looks like when it swings. */
export type SwingKind = 'blade' | 'hook' | 'pen' | 'brand' | 'book' | 'shears' | 'bell' | 'censer' | 'wick' | 'veil' | 'echo';

interface Projectile {
  style: TravelStyle;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  delay: number;
  age: number;
  dur: number;
  ink: number;
  word: string;
}

const GLYPHS = ['.', ',', ':', ';', '+', '*', "'", '`', '~', '-', '=', '/', '\\'];

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  ch: string;
  ink: number;
  gravity: number;
  /** Seconds before it appears: a stroke drawn along its length, a fall that starts late. */
  delay: number;
  /** The move it was laid down for, if any. */
  tag: Motif | '';
}

interface Beam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  max: number;
  ink: number;
  ch: string;
  tag: Motif | '';
}

/** A move on its way (`go`, landing at 0.6) or arriving (`land`): whose, on whom, and how long since. */
export interface MoveAct {
  phase: 'go' | 'land';
  lk: Look;
  /** Whoever it is for, their feet, and whoever it came from. */
  x: number;
  y: number;
  feet: number;
  fx: number;
  fy: number;
  dir: number;
  age: number;
  seed: number;
}

interface Floater {
  x: number;
  y: number;
  life: number;
  max: number;
  text: string;
  ink: number;
}

export class Fx {
  particles: Particle[] = [];
  beams: Beam[] = [];
  floaters: Floater[] = [];
  projectiles: Projectile[] = [];
  flash = 0;
  flashInk: number = INK.bone;
  shake = 0;
  /** How hard the field is shaking (cells at the peak), and how long this shake was set for. */
  shakeAmp = 1;
  shakeMax = 0.12;
  /** The way the last blow was going (-1 left, 1 right): the shake starts with a kick that way. */
  shakeDir = 0;
  /** Things to happen a moment from now: the second cut of a rake, the crash after a fall. */
  private timers: Array<{ in: number; fn: () => void }> = [];
  /** Where the move now landing came from, set when it was made. */
  from: { x: number; y: number } | null = null;
  /** Whoever the move now on its way was aimed at first: what falls or closes on them was started early. */
  private goAt: { x: number; y: number } | null = null;
  /** The last place a leaping move (lightning) landed, and when, so the next target can be leapt to. */
  private leap: { x: number; y: number; at: number } | null = null;
  private clock = 0;
  /** Where a move is landing, the field behind it goes quiet a moment, so the move reads against it. */
  private focuses: Array<{ x: number; y: number; r: number; life: number; max: number }> = [];

  /** Quiet the field round (x, y) for `dur` seconds: everything behind the fighters dims there. */
  focus(x: number, y: number, r: number, dur: number): void {
    this.focuses.push({ x, y, r, life: dur, max: dur });
  }

  /** Dim the backdrop where moves are landing: drawn after the field, before anyone on it. */
  dimBack(s: Screen, ox: number, oy: number): void {
    for (const f of this.focuses) {
      const k = Math.min(1, (f.life / f.max) * 1.6);
      const rx = f.r;
      const ry = f.r * 0.55;
      for (let y = Math.max(0, Math.floor(f.y - ry + oy)); y <= Math.min(ROWS - 1, Math.ceil(f.y + ry + oy)); y++)
        for (let x = Math.max(0, Math.floor(f.x - rx + ox)); x <= Math.min(COLS - 1, Math.ceil(f.x + rx + ox)); x++) {
          const d = Math.hypot((x - ox - f.x) / rx, (y - oy - f.y) / ry);
          if (d > 1) continue;
          const steps = Math.round(k * (d < 0.55 ? 2 : 1));
          if (steps <= 0) continue;
          const i = y * COLS + x;
          s.fg[i] = darker(s.fg[i], steps);
          s.bg[i] = darker(s.bg[i], steps);
        }
    }
  }

  /** Where something bright is on the field this moment, for the lit look to light its surroundings by: cells and ink. */
  glows(): Array<{ x: number; y: number; ink: number; k: number }> {
    const out: Array<{ x: number; y: number; ink: number; k: number }> = [];
    for (const p of this.projectiles) {
      if (p.delay > 0 || p.style === 'none') continue;
      const k = Math.min(1, p.age / Math.max(0.01, p.dur));
      out.push({ x: p.x1 + (p.x2 - p.x1) * k, y: p.y1 + (p.y2 - p.y1) * k, ink: p.ink, k: 1 });
    }
    // The sparks of what has landed, gathered by where along the field they are.
    const bins = new Map<number, { n: number; x: number; y: number; inks: Map<number, number> }>();
    const put = (x: number, y: number, ink: number, w: number): void => {
      const k = Math.round(x / 24);
      const q = bins.get(k) ?? { n: 0, x: 0, y: 0, inks: new Map<number, number>() };
      q.n += w;
      q.x += x * w;
      q.y += y * w;
      q.inks.set(ink, (q.inks.get(ink) ?? 0) + w);
      bins.set(k, q);
    };
    for (const p of this.particles) if (p.delay <= 0) put(p.x, p.y, p.ink, p.life / p.max);
    for (const m of this.beams) put((m.x1 + m.x2) / 2, Math.max(m.y1, m.y2) - 3, m.ink, 14 * (m.life / m.max));
    for (const q of bins.values()) if (q.n > 3) out.push({ x: q.x / q.n, y: q.y / q.n, ink: [...q.inks].sort((a, b) => b[1] - a[1])[0][0], k: Math.min(1.5, q.n / 14) });
    out.sort((a, b) => b.k - a.k);
    return out;
  }

  /** Do this `sec` seconds from now. */
  later(sec: number, fn: () => void): void {
    // Whatever it was part of when it was put off, it is still part of when it comes.
    const tag = this.tag;
    this.timers.push({
      in: sec,
      fn: () => {
        const was = this.tag;
        this.tag = tag;
        fn();
        this.tag = was;
      },
    });
  }

  /** The move being drawn just now: marks laid for it carry its name, so the lit look can draw it in its own way. */
  private tag: Motif | '' = '';
  /** Every move crossing or landing this moment, for the lit look. */
  acts: MoveAct[] = [];
  private act(phase: 'go' | 'land', lk: Look, x: number, y: number, feet: number, from: { x: number; y: number }): void {
    if (this.acts.length > 24) this.acts.shift();
    this.acts.push({ phase, lk, x, y, feet, fx: from.x, fy: from.y, dir: Math.sign(x - from.x) || 1, age: 0, seed: (x * 7.3 + y * 3.1 + this.clock * 13) % 97 });
  }

  clear(): void {
    this.timers = [];
    this.acts = [];
    this.tag = '';
    this.focuses = [];
    this.from = null;
    this.leap = null;
    this.projectiles = [];
    this.particles = [];
    this.beams = [];
    this.floaters = [];
    this.flash = 0;
    this.shake = 0;
    this.shakeAmp = 1;
  }

  /** Shake the field: `amp` cells at the peak, for `dur` seconds, kicked first toward `dir`. */
  quake(amp: number, dur: number, dir = 0): void {
    if (amp >= this.shakeAmp * (this.shake / Math.max(0.01, this.shakeMax)) || this.shake <= 0) {
      this.shakeAmp = amp;
      this.shakeMax = dur;
      this.shake = dur;
      this.shakeDir = dir;
    }
  }

  /** Where the field is pushed this frame by the shake: a kick the blow's way first, then dying tremor. */
  shakeOffset(): [number, number] {
    if (this.shake <= 0) return [0, 0];
    const k = this.shake / Math.max(0.01, this.shakeMax);
    const amp = this.shakeAmp * k;
    if (k > 0.82 && this.shakeDir) return [Math.round(this.shakeDir * amp), 0];
    return [Math.round((Math.random() * 2 - 1) * amp), Math.round((Math.random() * 2 - 1) * amp * 0.5)];
  }

  /**
   * A blow landing, with its weight: `power` 1 (a blow), 2 (a heavy blow, a critical, a spell on many) or
   * 3 (a great spell, a boss's worst). A star at the point of contact, sparks thrown the way the blow
   * was going (`dir`), and from power 2 a shockwave along the ground at `feet` with dust kicked up.
   */
  impact(x: number, y: number, ink: number, power: number, dir: number, feet: number): void {
    const p = Math.max(1, Math.min(3, power));
    const lit = INK.paper;
    // The star: a hard bright cross for a breath.
    const arm = 1 + p;
    const life = 0.07 + p * 0.03;
    this.beam(x - arm, y, x + arm, y, ink, '-', life);
    this.beam(x, y - Math.ceil(arm * 0.55), x, y + Math.ceil(arm * 0.55), ink, '|', life);
    if (p >= 2) {
      this.beam(x - arm + 1, y - 1, x + arm - 1, y + 1, ink, '\\', life * 0.8);
      this.beam(x - arm + 1, y + 1, x + arm - 1, y - 1, ink, '/', life * 0.8);
    }
    this.beam(x, y, x, y, lit, '*', life + 0.03);
    // Sparks, thrown on with the blow.
    const n = 6 + p * 6;
    const chs = ['-', '=', "'", '*', '`', ','];
    for (let i = 0; i < n; i++) {
      const a = (dir || (Math.random() < 0.5 ? -1 : 1)) > 0 ? (Math.random() - 0.5) * 1.6 : Math.PI + (Math.random() - 0.5) * 1.6;
      const v = (16 + p * 8) * (0.5 + Math.random() * 0.8);
      this.spawn(x, y, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 3, 0.18 + Math.random() * 0.22 + p * 0.05, chs[i % chs.length], i % 4 === 0 ? lit : ink, 22);
    }
    // Every blow lifts a little dust where they stand.
    for (let i = 0; i < 4; i++) this.spawn(x + (Math.random() - 0.5) * 6, feet, (Math.random() - 0.5) * 8, -3 - Math.random() * 3, 0.35, '.', INK.dust, 14);
    if (p >= 2) {
      // The ground answers: a wave out along it both ways, and dust thrown up.
      this.travel('shock', x, feet, x, feet, ink, '', 0, 0.22 + p * 0.06);
      for (let i = 0; i < 6 + p * 5; i++) {
        const side = i % 2 ? 1 : -1;
        this.spawn(x + side * Math.random() * 4, feet, side * (4 + Math.random() * 10), -4 - Math.random() * 6, 0.4 + Math.random() * 0.4, i % 3 ? '.' : ',', INK.dust, 16);
      }
    }
    if (p >= 3) {
      this.flash = Math.max(this.flash, 0.12);
      this.flashInk = ink;
    }
    this.quake(p === 1 ? 1 : p === 2 ? 2 : 3, 0.1 + p * 0.06, dir);
  }


  private spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    life: number,
    ch: string,
    ink: number,
    gravity = 0,
    delay = 0,
  ): void {
    this.particles.push({ x, y, vx, vy, life, max: life, ch, ink, gravity, delay, tag: this.tag });
  }

  burst(x: number, y: number, ink: number, count = 14, speed = 12, gravity = 6): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.spawn(
        x,
        y,
        Math.cos(a) * v,
        Math.sin(a) * v * 0.7,
        0.35 + Math.random() * 0.5,
        GLYPHS[Math.floor(Math.random() * GLYPHS.length)],
        ink,
        gravity,
      );
    }
  }

  ring(x: number, y: number, ink: number, radius = 4, count = 24, ch = '*'): void {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.spawn(
        x + Math.cos(a) * radius,
        y + Math.sin(a) * radius * 0.55,
        Math.cos(a) * 8,
        Math.sin(a) * 5,
        0.5,
        ch,
        ink,
      );
    }
  }

  beam(x1: number, y1: number, x2: number, y2: number, ink: number, ch = '*', life = 0.18): void {
    this.beams.push({ x1, y1, x2, y2, life, max: life, ink, ch, tag: this.tag });
  }

  float(x: number, y: number, text: string, ink: number): void {
    this.floaters.push({ x, y, text, life: 1.15, max: 1.15, ink });
  }

  cast(spell: string, x: number, y: number, elementInk: number): void {
    switch (spell) {
      case 'stormfall':
        for (let i = 0; i < 3; i++) {
          this.beam(x + (i - 1) * 7, 2, x + (i - 1) * 5, y, INK.lilac, i === 1 ? '*' : '|', 0.22);
        }
        this.burst(x, y - 2, INK.frost, 18, 14, 8);
        this.flash = 0.12;
        this.flashInk = INK.frost;
        break;
      case 'emberNova':
        for (let i = 0; i < 36; i++) {
          this.spawn(
            x + (Math.random() - 0.5) * 22,
            y + 6 + Math.random() * 4,
            (Math.random() - 0.5) * 3,
            -8 - Math.random() * 12,
            0.7 + Math.random() * 0.7,
            Math.random() > 0.5 ? '*' : "'",
            Math.random() > 0.4 ? INK.ember : INK.gold,
            -4,
          );
        }
        this.ring(x, y, INK.ember, 3, 20, '*');
        break;
      case 'cinderLance':
        this.beam(x - 10, y - 2, x + 2, y, INK.ember, '=', 0.2);
        this.burst(x, y, INK.ember, 10, 9, 5);
        break;
      case 'lumen':
        this.beam(x - 18, y, x + 2, y, INK.gold, '=', 0.28);
        this.burst(x, y, INK.gold, 12, 10, 2);
        this.flash = 0.1;
        this.flashInk = INK.gold;
        break;
      case 'glintward':
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * Math.PI * 2;
          this.spawn(
            x + Math.cos(a) * 7,
            y + Math.sin(a) * 11,
            -Math.cos(a) * 7,
            -Math.sin(a) * 9,
            0.65,
            i % 2 ? '+' : '*',
            i % 3 ? INK.sage : INK.gold,
            0,
          );
        }
        break;
      case 'hush':
        for (let i = 0; i < 3; i++) {
          this.ring(x, y, INK.plum, 2 + i * 3, 14, i % 2 ? '~' : '(');
        }
        break;
      case 'unmake':
        for (let i = 0; i < 26; i++) {
          this.spawn(
            x + (Math.random() - 0.5) * 9,
            y - 6 + Math.random() * 14,
            (Math.random() - 0.5) * 3,
            2 + Math.random() * 7,
            0.8 + Math.random() * 0.6,
            Math.random() > 0.5 ? ':' : '%',
            INK.plum,
            5,
          );
        }
        this.flash = 0.1;
        this.flashInk = INK.plum;
        break;
      case 'chorus':
        for (let i = 0; i < 30; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 26 + Math.random() * 18;
          this.spawn(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, -Math.cos(a) * 18, -Math.sin(a) * 9, 0.9, i % 3 ? ':' : '*', i % 4 ? INK.plum : INK.ember, 0);
        }
        this.flash = 0.22;
        this.flashInk = INK.bone;
        this.shake = 0.22;
        break;
      case 'veilRend':
        this.beam(x - 6, y - 12, x + 12, y + 6, INK.gold, '/', 0.22);
        this.burst(x, y, INK.gold, 9, 9, 4);
        break;
      case 'refrain':
        for (let i = 0; i < 18; i++) {
          this.spawn(x + (Math.random() - 0.5) * 10, y - 8, (Math.random() - 0.5) * 2, 4 + Math.random() * 6, 0.8, ':', INK.plum, 3);
        }
        break;
      case 'lament':
        for (let i = 0; i < 12; i++) {
          this.spawn(x + (Math.random() - 0.5) * 8, y - 4, (Math.random() - 0.5) * 2, -3 - Math.random() * 3, 0.7, '~', INK.lilac, 0);
        }
        break;
      case 'toll':
        for (let i = 0; i < 3; i++) this.ring(x, y, INK.lilac, 3 + i * 4, 18, '~');
        break;
      case 'keen':
      case 'haste':
        this.ring(x, y, INK.frost, 3, 12, '>');
        break;
      case 'ward':
      case 'wardAll':
        this.ring(x, y, INK.gold, 4, 16, 'o');
        break;
      case 'brineHook':
        this.beam(x + 16, y - 6, x + 1, y, INK.bone, '~', 0.22);
        this.burst(x, y, INK.frost, 12, 10, 4);
        break;
      case 'hookSweep':
        for (let i = 0; i < 22; i++) {
          const a = Math.PI * (0.15 + (i / 22) * 0.7);
          this.spawn(x + Math.cos(a) * 26, y + 4 + Math.sin(a) * 4, -Math.cos(a) * 14, 0, 0.45, i % 2 ? '~' : '_', i % 3 ? INK.brass : INK.bone, 0);
        }
        this.shake = 0.12;
        break;
      case 'ledgerLine':
        this.beam(x + 18, y - 1, x - 6, y - 1, INK.plum, '_', 0.3);
        this.burst(x, y, INK.dust, 8, 7, 2);
        break;
      case 'blot':
        for (let i = 0; i < 16; i++) {
          this.spawn(x + (Math.random() - 0.5) * 6, y - 2 + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 6, 2 + Math.random() * 4, 0.7, i % 2 ? '#' : '%', INK.plum, 4);
        }
        break;
      case 'errata':
        this.beam(x - 6, y - 4, x + 6, y + 4, INK.ember, 'x', 0.24);
        this.beam(x - 6, y + 4, x + 6, y - 4, INK.ember, 'x', 0.24);
        break;
      case 'hollowWord':
        this.burst(x, y, INK.plum, 10, 8, 3);
        break;
      default:
        this.burst(x, y, elementInk, 10, 8, 4);
    }
  }

  /** `say` is where the number goes: beside or over whoever was struck, never on their face. */
  hit(x: number, y: number, amount: number, elementInk: number, crit: boolean, power = 1, dir = 0, feet = y + 6, say = { x, y: y - 4 }): void {
    this.burst(x, y, elementInk, crit ? 16 : 8, crit ? 14 : 9, 8);
    this.impact(x, y, elementInk === INK.dust ? INK.bone : elementInk, crit ? Math.max(2, power) : power, dir, feet);
    // The number comes up hard, and a critical says so.
    this.float(say.x, say.y, crit ? `${amount}!` : `${amount}`, crit ? INK.gold : INK.paper);
    if (crit) this.float(say.x, say.y - 3, 'CRITICAL', INK.ember);
  }

  heal(x: number, y: number, amount: number, say = { x, y: y - 4 }): void {
    for (let i = 0; i < 8; i++) {
      this.spawn(x + (Math.random() - 0.5) * 8, y + 4, 0, -4 - Math.random() * 4, 0.7, '+', INK.sage, 0);
    }
    this.float(say.x, say.y, `+${amount}`, INK.sage);
  }

  buff(x: number, y: number, ink: number): void {
    this.ring(x, y, ink, 4, 10, 'o');
  }

  death(x: number, y: number, w: number, h: number): void {
    for (let i = 0; i < 30; i++) {
      const cx = x + Math.random() * w;
      const cy = y + Math.random() * h;
      this.spawn(cx, cy, (Math.random() - 0.5) * 2, 3 + Math.random() * 8, 1.0 + Math.random() * 0.6, Math.random() > 0.5 ? ':' : '.', INK.dust, 8);
    }
  }

  summon(x: number, y: number): void {
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn2(x + Math.cos(a) * 4, y + Math.sin(a) * 6, Math.cos(a) * 6, Math.sin(a) * 4, 0.6, ':', INK.lilac);
    }
  }

  private spawn2(x: number, y: number, vx: number, vy: number, life: number, ch: string, ink: number): void {
    this.spawn(x, y, vx, vy, life, ch, ink, 0);
  }

  telegraph(x: number, y: number): void {
    this.ring(x, y - 12, INK.ember, 3, 16, '!');
    this.float(x, y - 16, '!!', INK.ember);
    this.shake = Math.max(this.shake, 0.1);
  }

  // ------------------------------------------------------------------ the looks of moves (looks.ts)

  /**
   * A move going out from whoever made it, at (x1, y1), toward whoever it is for, at (x2, y2): the wind-up, and
   * for the moves that cross the field (a grip reaching, a spray, a gust, a song), the crossing.
   */
  go(lk: Look, x1: number, y1: number, x2: number, y2: number, word = '', lead = 0): void {
    this.from = { x: x1, y: y1 };
    if (lead > 0) {
      // Held for the tell: it gathers on them now, and crosses in time to land when the blow does.
      this.channel(x1, y1 - 2, lk.ink, lk.ch ?? '.');
      this.later(lead, () => this.go(lk, x1, y1, x2, y2, word));
      return;
    }
    this.act('go', lk, x2, y2, y2 + 7, this.from);
    this.tag = lk.m;
    const dir = Math.sign(x2 - x1) || 1;
    const ink2 = lk.ink2 ?? INK.paper;
    const ch = lk.ch ?? '*';
    const big = lk.big ? 1.6 : 1;
    const dx = x2 - x1;
    const dy = y2 - y1;
    // What comes down on them, or closes on them, is already on its way so it arrives with the blow (0.62 s on).
    const ARRIVE = 0.6;
    this.goAt = { x: x2, y: y2 };
    if (lk.m === 'jaws') {
      const w = lk.big ? 8 : 6;
      const top = ch === 'v' ? 'v' : ch;
      const bot = ch === 'v' ? '^' : ch === '>' ? '<' : ch;
      for (let k = -w; k <= w; k++) {
        // The jaw behind the teeth, then the teeth, wide open over them and closing.
        const edge = Math.abs(k) === w ? 1 : 0;
        this.spawn(x2 + k, y2 - 8 + edge, 0, 48, 0.15, '=', lk.ink, 0, ARRIVE - 0.15);
        this.spawn(x2 + k, y2 - 7 + edge, 0, 48, 0.15, top, ink2, 0, ARRIVE - 0.15);
        this.spawn(x2 + k, y2 + 7 - edge, 0, -48, 0.15, '=', lk.ink, 0, ARRIVE - 0.15);
        this.spawn(x2 + k, y2 + 6 - edge, 0, -48, 0.15, bot, ink2, 0, ARRIVE - 0.15);
      }
    }
    if (lk.m === 'slam') {
      const w = lk.big ? 9 : 6;
      for (let r = 0; r < 3; r++) for (let k = -w; k <= w; k++) this.spawn(x2 + k, y2 - 18 + r, 0, 95, 0.19, r === 2 ? '=' : ch, r === 2 ? ink2 : lk.ink, 0, ARRIVE - 0.19);
    }
    if (lk.m === 'hail') {
      for (let i = 0; i < 18 * big; i++) {
        const d = ARRIVE - 0.2 - Math.random() * 0.2 + (i % 3) * 0.08;
        this.spawn(x2 + (Math.random() - 0.5) * 14, y2 - 16, 0, 80, 0.2, ch, i % 3 ? lk.ink : ink2, 0, d);
      }
    }
    switch (lk.m) {
      case 'jaws':
      case 'rake':
      case 'slam':
      case 'thrust':
      case 'sweep':
      case 'stamp':
      case 'lash':
        // A blow: a breath of its glyph gathered at the leading edge, pulled back the way the arm goes.
        for (let i = 0; i < 7; i++) this.spawn(x1 + dir * (3 + i * 0.6), y1 - 2 + (i % 3) - 1, -dir * 10, 0, 0.18 + i * 0.02, i % 2 ? ch : "'", i % 3 ? lk.ink : ink2, 0);
        break;
      case 'grip': {
        // Three tendrils grow across the field, the root first, and all let go together when it lands.
        const n = Math.max(8, Math.round(Math.abs(dx) / 2));
        for (let j = 0; j < 3; j++)
          for (let i = 0; i <= n; i++) {
            const k = i / n;
            const wob = Math.sin(k * Math.PI * 3 + j * 2.1) * (1.5 + j * 0.5) * (1 - k * 0.6);
            this.spawn(x1 + dx * k, y1 - 2 + dy * k + wob + (j - 1), 0, 0, 0.62 - k * 0.42 + 0.05, i % 2 ? ch : '-', j === 1 ? ink2 : lk.ink, 0, 0.06 + k * 0.42);
          }
        break;
      }
      case 'song':
        // It opens its mouth and the sound goes out in rings, then across.
        for (let r = 0; r < 3; r++) this.later(r * 0.08, () => this.ring(x1 + dir * 3, y1 - 3, r === 1 ? ink2 : lk.ink, 2 + r * 2, 12, ch));
        this.travel('wave', x1 + dir * 4, y1 - 2, x2, y2, lk.ink, '', 0.16, 0.42);
        break;
      case 'script':
        this.travel('script', x1 + dir * 3, y1 - 2, x2, y2, lk.ink, word, 0.08, 0.46);
        break;
      case 'spray': {
        // Out of the mouth in a cone, spreading as it goes, the near part first.
        const tt = 0.38;
        for (let i = 0; i < 46 * big; i++) {
          const sp = (Math.random() - 0.5) * (6 + Math.abs(dx) * 0.18);
          this.spawn(x1 + dir * 3, y1 - 2, (dx / tt) * (0.8 + Math.random() * 0.3), (dy + sp) / tt, tt + Math.random() * 0.12, i % 3 ? ch : '.', i % 4 ? lk.ink : ink2, 2, 0.06 + Math.random() * 0.16);
        }
        break;
      }
      case 'gust':
        // The wind comes off them and across the whole field.
        for (let i = 0; i < 34 * big; i++) {
          const y = y2 - 12 + Math.random() * 20;
          this.spawn(x1 + dir * 2, y, dir * (90 + Math.random() * 50), (Math.random() - 0.5) * 3, 0.7, i % 3 ? ch : i % 2 ? '~' : '-', i % 5 ? lk.ink : ink2, 0, Math.random() * 0.3);
        }
        break;
      case 'steal':
        // A hand, quick, out across the field.
        for (let i = 0; i < 9; i++) this.spawn(x1 + dir * 3, y1 - 1, dx / 0.3, dy / 0.3, 0.3, i === 0 ? (dir > 0 ? '>' : '<') : i < 3 ? '=' : '-', i === 0 ? ink2 : lk.ink, 0, 0.1 + i * 0.022);
        break;
      case 'pages':
        for (let i = 0; i < 12; i++) this.spawn(x1 + dir * 2, y1 - 3, dir * (4 + Math.random() * 12), -6 - Math.random() * 8, 0.6, i % 2 ? '=' : '-', i % 3 ? lk.ink : ink2, 10);
        break;
      case 'prism':
        this.ring(x1, y1 - 2, INK.paper, 3, 14, '+');
        break;
      default:
        // Power gathering on them in its own glyph and ink.
        this.channel(x1, y1 - 2, lk.ink, ch);
    }
    this.tag = '';
  }

  /** A move arriving on whoever it is for, at (x, y); `feet` is where they stand. */
  land(lk: Look, x: number, y: number, feet = y + 7, word = '', arrived = false): void {
    const from = this.from ?? { x: x + 30, y };
    const dir = Math.sign(x - from.x) || 1;
    const ink2 = lk.ink2 ?? INK.paper;
    const ch = lk.ch ?? '*';
    const big = !!lk.big;
    const n = big ? 1.6 : 1;
    const rnd = (a: number): number => (Math.random() - 0.5) * a;
    // The field goes quiet round it, so it reads.
    this.focus(x, y, big ? 22 : 16, big ? 0.75 : 0.55);
    // Was this the one it was aimed at (its fall or its jaws already on the way), or another of many?
    const primed = arrived || (!!this.goAt && Math.abs(this.goAt.x - x) < 3 && Math.abs(this.goAt.y - y) < 3);
    // Used once: the next move, or the next of many, starts its own.
    if (primed && !arrived) this.goAt = null;
    if (!primed && (lk.m === 'jaws' || lk.m === 'slam' || lk.m === 'hail')) {
      // Another of many: it comes for them too, quickly, and lands a breath after the first.
      const w = lk.m === 'slam' ? (big ? 9 : 6) : big ? 8 : 6;
      this.act('go', lk, x, y, feet, from);
      this.acts[this.acts.length - 1].age = 0.6 - (lk.m === 'hail' ? 0.2 : 0.08);
      this.tag = lk.m;
      if (lk.m === 'slam') for (let r = 0; r < 2; r++) for (let k = -w; k <= w; k++) this.spawn(x + k, y - 9 + r, 0, 110, 0.08, r ? '=' : ch, r ? ink2 : lk.ink, 0);
      if (lk.m === 'jaws') for (let k = -w; k <= w; k++) {
        this.spawn(x + k, y - 5, 0, 55, 0.08, ch === 'v' ? 'v' : ch, ink2, 0);
        this.spawn(x + k, y + 4, 0, -45, 0.08, ch === 'v' ? '^' : ch, ink2, 0);
      }
      if (lk.m === 'hail') for (let i = 0; i < 14 * n; i++) this.spawn(x + rnd(14), y - 16, 0, 80, 0.2, ch, i % 3 ? lk.ink : ink2, 0, Math.random() * 0.15);
      this.later(lk.m === 'hail' ? 0.2 : 0.08, () => this.land(lk, x, y, feet, word, true));
      this.tag = '';
      return;
    }
    this.act('land', lk, x, y, feet, from);
    this.tag = lk.m;
    switch (lk.m) {
      case 'jaws': {
        // Teeth above and below, closing; then they meet, and what they bit spatters.
        const w = big ? 8 : 6;
        const top = ch === 'v' ? 'v' : ch;
        const bot = ch === 'v' ? '^' : ch === '>' ? '<' : ch;
        {
          // They meet: the bite, held a breath, and what it bit spatters.
          this.beam(x - w, y - 1, x + w, y - 1, ink2, top, 0.16);
          this.beam(x - w, y, x + w, y, ink2, bot, 0.16);
          this.beam(x - w - 1, y - 2, x + w + 1, y - 2, lk.ink, '=', 0.14);
          this.beam(x - w - 1, y + 1, x + w + 1, y + 1, lk.ink, '=', 0.14);
          this.beam(x, y, x, y, INK.paper, '*', 0.1);
          for (let i = 0; i < 14 * n; i++) this.spawn(x + rnd(w * 2), y, rnd(16), -6 - Math.random() * 10, 0.55, i % 2 ? ',' : '.', lk.ink, 26);
          this.quake(big ? 2 : 1, 0.14, dir);
        }
        break;
      }
      case 'rake': {
        // Cuts, one after another, each a step further on.
        const cuts = big ? 5 : 3;
        const c = '/\\|-_'.includes(ch) ? ch : '/';
        for (let i = 0; i < cuts; i++) {
          this.later(i * 0.06, () => {
            const ox = x - 4 + i * 2.5 * dir;
            const [ax, ay, bx, by] = c === '-' || c === '_' ? [ox - 4, y - 3 + i * 2, ox + 4, y - 3 + i * 2] : c === '|' ? [ox, y - 5, ox, y + 5] : c === '\\' ? [ox - 3, y - 5, ox + 3, y + 5] : [ox + 3, y - 5, ox - 3, y + 5];
            this.beam(ax, ay, bx, by, ink2, c, 0.14);
            this.beam(ax + dir, ay, bx + dir, by, lk.ink, c, 0.2);
            for (let k = 0; k < 4; k++) this.spawn(bx, by, dir * (6 + Math.random() * 10), rnd(10), 0.25, "'", lk.ink, 10);
          });
        }
        this.later(cuts * 0.06, () => this.quake(big ? 2 : 1, 0.1, dir));
        break;
      }
      case 'slam': {
        // It comes down from above: a block of it, falling, and then the ground answers.
        const w = big ? 9 : 6;
        {
          // It lands on them: the block crushed flat for a breath, then the ground answers.
          for (let r = -1; r <= 0; r++) this.beam(x - w - 1, y + r, x + w + 1, y + r, r ? lk.ink : ink2, r ? ch : '=', 0.12);
          this.travel('shock', x, feet, x, feet, lk.ink, '', 0, 0.3);
          for (let i = 0; i < 16 * n; i++) {
            const side = i % 2 ? 1 : -1;
            this.spawn(x + side * Math.random() * w, feet, side * (6 + Math.random() * 12), -5 - Math.random() * 7, 0.55, i % 3 ? '.' : ch, i % 4 ? INK.dust : lk.ink, 18);
          }
          this.quake(big ? 3 : 2, big ? 0.3 : 0.2, 0);
        }
        break;
      }
      case 'grip':
        // It takes hold: coils drawn tight round them.
        for (let r = 0; r < 3; r++)
          for (let i = 0; i < 14; i++) {
            const a = (i / 14) * Math.PI * 2 + r;
            const rad = 8 - r * 1.5;
            this.spawn(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.9, -Math.cos(a) * 9, -Math.sin(a) * 8, 0.32 + r * 0.06, i % 2 ? ch : '~', r === 1 ? ink2 : lk.ink, 0, r * 0.05);
          }
        this.quake(1, 0.1, -dir);
        break;
      case 'song':
        // It arrives as rings opening out of them, one inside another, and the notes hang after.
        for (let r = 0; r < (big ? 4 : 3); r++) this.later(r * 0.07, () => this.ring(x, y, r % 2 ? ink2 : lk.ink, 2 + r * 1.5, 16, ch));
        for (let i = 0; i < 6 * n; i++) this.spawn(x + rnd(10), y - 3, rnd(3), -3 - Math.random() * 4, 0.9, i % 2 ? ch : "'", lk.ink, 0, 0.1 + Math.random() * 0.2);
        if (big) this.quake(2, 0.2, 0);
        break;
      case 'script': {
        // Letters rain onto them, then a line is struck through.
        const letters = toScript((word || 'written').replace(/[^a-z]/gi, '').toLowerCase() || 'written');
        for (let i = 0; i < 12 * n; i++) this.spawn(x + rnd(12), y - 14, 0, 60, 0.2, letters[i % letters.length], i % 3 ? lk.ink : ink2, 0, i * 0.02);
        this.later(0.24 + 12 * n * 0.02 * 0.5, () => {
          this.beam(x - 7, y, x + 7, y, ink2, ch === '~' ? '~' : '-', 0.3);
          this.beam(x - 6, y + 1, x + 6, y + 1, lk.ink, '-', 0.22);
        });
        break;
      }
      case 'spray':
        // It hangs on them a moment, a cloud of it.
        for (let i = 0; i < 24 * n; i++) this.spawn(x + rnd(12), y + rnd(12), rnd(5), rnd(3) - 1, 0.7 + Math.random() * 0.4, i % 2 ? ch : '.', i % 3 ? lk.ink : ink2, 0);
        break;
      case 'drain': {
        // Something drawn out of them and back across the field, to whoever took it; they dim as it goes.
        const tt = 0.5;
        for (let i = 0; i < 20 * n; i++) {
          const sx = x + rnd(8);
          const sy = y + rnd(8);
          this.spawn(sx, sy, (from.x - sx) / tt, (from.y - sy) / tt, tt, i % 2 ? ch : '.', i % 3 ? lk.ink : ink2, 0, i * 0.015);
        }
        this.ring(x, y, INK.slate, 3, 10, '.');
        break;
      }
      case 'prism': {
        // Light broken into every colour there is, and one more.
        const inks = [INK.frost, INK.lilac, INK.gold, INK.rose, INK.sage, INK.teal, INK.paper];
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2 + 0.3;
          this.beam(x, y, Math.round(x + Math.cos(a) * 14), Math.round(y + Math.sin(a) * 8), inks[i], Math.abs(Math.cos(a)) > 0.8 ? '-' : Math.abs(Math.sin(a)) > 0.8 ? '|' : Math.cos(a) * Math.sin(a) > 0 ? '\\' : '/', 0.22);
        }
        for (let i = 0; i < 30 * n; i++) {
          const a = (i / 30) * Math.PI * 2;
          this.spawn(x, y, Math.cos(a) * 22, Math.sin(a) * 12, 0.4 + (i % 3) * 0.08, i % 3 === 0 ? ch : Math.abs(Math.cos(a)) > 0.7 ? '-' : Math.abs(Math.sin(a)) > 0.7 ? '|' : Math.cos(a) * Math.sin(a) > 0 ? '\\' : '/', inks[i % inks.length], 0);
        }
        this.flash = Math.max(this.flash, 0.1);
        this.flashInk = INK.paper;
        break;
      }
      case 'sweep': {
        // A long low arc across the whole line, from the far end to the near.
        for (let i = 0; i <= 24; i++) {
          const k = i / 24;
          const px = x - dir * 16 + dir * 32 * k;
          const py = y + 3 - Math.sin(k * Math.PI) * 4;
          this.spawn(px, py, dir * 6, 0, 0.18, i % 3 ? ch : '=', lk.ink, 0, k * 0.16);
          this.spawn(px, py + 1, dir * 4, 0, 0.14, '-', ink2, 0, k * 0.16 + 0.03);
        }
        this.later(0.16, () => this.quake(big ? 2 : 1, 0.12, dir));
        break;
      }
      case 'thrust': {
        // A straight lance from them, through, and out the back.
        const x0 = from.x + dir * 3;
        this.beam(x0, y, x + dir * 9, y, lk.ink, ch, 0.16);
        this.beam(x - dir * 3, y, x + dir * 9, y, ink2, ch === '-' ? '=' : ch, 0.1);
        this.spawn(x + dir * 10, y, dir * 8, 0, 0.18, dir > 0 ? '>' : '<', ink2, 0);
        for (let i = 0; i < 10 * n; i++) this.spawn(x + dir * 3, y, dir * (12 + Math.random() * 16), rnd(14), 0.3, i % 2 ? "'" : '-', lk.ink, 8);
        this.quake(big ? 2 : 1, 0.1, dir);
        break;
      }
      case 'sink':
        // Something presses down on them from above, and leaves its mark over their head.
        for (let i = 0; i < 18 * n; i++) this.spawn(x + rnd(10), y - 10 - Math.random() * 4, 0, 18 + Math.random() * 8, 0.6, i % 2 ? ch : '.', i % 4 ? lk.ink : ink2, 0, Math.random() * 0.2);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.spawn(x + Math.cos(a) * 9, feet + Math.sin(a) * 1.5, -Math.cos(a) * 12, 0, 0.5, '_', lk.ink, 0, 0.25);
        }
        this.spawn(x, y - 9, 0, 0, 0.9, ch, ink2, 0, 0.3);
        break;
      case 'flare': {
        // A column of light from above, white at its heart.
        const w = big ? 2 : 1;
        for (let k = -w; k <= w; k++) this.beam(x + k, 3, x + k, feet, k === 0 ? ink2 : lk.ink, k === 0 ? ch : ':', 0.22 + (w - Math.abs(k)) * 0.05);
        for (let i = 0; i < 14 * n; i++) this.spawn(x, feet, rnd(26), -2 - Math.random() * 6, 0.4, "'", lk.ink, 6);
        this.flash = Math.max(this.flash, big ? 0.18 : 0.1);
        this.flashInk = lk.ink;
        if (big) this.quake(2, 0.2, 0);
        break;
      }
      case 'call': {
        // A sign drawn on the ground at their feet, and something rising out of it.
        const cx = from.x;
        const cy = feet;
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * Math.PI * 2;
          this.spawn(cx + Math.cos(a) * 9, cy + Math.sin(a) * 1.6, 0, 0, 0.7, i % 2 ? ch : '-', lk.ink, 0, i * 0.012);
        }
        for (let i = 0; i < 10 * n; i++) this.spawn(cx + rnd(14), cy, 0, -10 - Math.random() * 10, 0.6, '|', i % 2 ? ink2 : lk.ink, 0, 0.25 + Math.random() * 0.2);
        break;
      }
      case 'shell':
        // Plates close round them from every side, and hold a moment.
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          this.spawn(x + Math.cos(a) * 12, y + Math.sin(a) * 8, -Math.cos(a) * 22, -Math.sin(a) * 14, 0.2, ch, lk.ink, 0);
          this.spawn(x + Math.cos(a) * 7.6, y + Math.sin(a) * 5.2, 0, 0, 0.5, ch, i % 3 ? lk.ink : ink2, 0, 0.2);
        }
        break;
      case 'smoulder':
        // They catch, low down, and embers go up off them.
        for (let k = -3; k <= 3; k++) this.spawn(x + k, feet - 1, 0, -2, 0.5, '^', k % 2 ? lk.ink : ink2, 0, Math.abs(k) * 0.04);
        for (let i = 0; i < 16 * n; i++) this.spawn(x + rnd(8), feet - 2, rnd(4), -6 - Math.random() * 8, 0.7 + Math.random() * 0.4, i % 2 ? ch : "'", i % 3 ? lk.ink : ink2, -2, Math.random() * 0.3);
        break;
      case 'gust':
        // The wind goes through them: streaks, and what it carries.
        for (let i = 0; i < 14 * n; i++) this.spawn(x - dir * 6, y + rnd(12), dir * (40 + Math.random() * 30), rnd(3), 0.35, i % 2 ? ch : '~', i % 3 ? lk.ink : ink2, 0, Math.random() * 0.15);
        break;
      case 'steal':
        // It comes back with something of theirs held up.
        // It comes back with something of theirs held up, bright, trailing.
        for (let i = 0; i < 8; i++) this.spawn(x, y - 1, (from.x - x) / 0.45, (from.y - y) / 0.45, 0.45, i === 0 ? '@' : i < 3 ? ch : '.', i < 3 ? ink2 : lk.ink, 0, i * 0.025);
        this.spawn(x, y - 1, (from.x - x) / 0.45, (from.y - y) / 0.45, 0.45, dir > 0 ? '<' : '>', lk.ink, 0, 0.01);
        this.ring(x, y, lk.ink, 4, 14, '.');
        this.float(x, y - 9, '-1', INK.dust);
        break;
      case 'lash': {
        // A whip along a curve from them to whoever it is for, faster at the end, and the crack.
        const nn = Math.max(10, Math.round(Math.abs(x - from.x) / 2));
        for (let i = 0; i <= nn; i++) {
          const k = i / nn;
          const px = from.x + (x - from.x) * k;
          const py = from.y + (y - from.y) * k - Math.sin(k * Math.PI) * 6;
          this.spawn(px, py, 0, 0, 0.16, i % 2 ? ch : '~', lk.ink, 0, k * k * 0.14);
        }
        this.later(0.14, () => {
          this.beam(x, y, x, y, ink2, '*', 0.12);
          for (let i = 0; i < 8; i++) this.spawn(x, y, rnd(24), rnd(14), 0.25, "'", ink2, 0);
          this.quake(big ? 2 : 1, 0.1, dir);
        });
        break;
      }
      case 'mend':
        // Something given back: marks rising through them, and a soft ring round.
        for (let i = 0; i < 20 * n; i++) this.spawn(x + rnd(10), feet - Math.random() * 4, rnd(1.5), -6 - Math.random() * 7, 1.0, i % 2 ? ch : '+', i % 3 ? lk.ink : ink2, 0, Math.random() * 0.3);
        this.ring(x, y, lk.ink, 5, 14, '.');
        break;
      case 'rally':
        // Courage going up through them, in three columns.
        for (let c = -1; c <= 1; c++) for (let i = 0; i < 4; i++) this.spawn(x + c * 3, feet - i * 2, 0, -14, 0.45, ch, c === 0 ? ink2 : lk.ink, 0, i * 0.06 + Math.abs(c) * 0.05);
        this.ring(x, y, lk.ink, 4, 12, 'o');
        break;
      case 'hail':
        // A fall of small hard things from above, each striking.
        // The last of it still coming down as the first strike, each throwing up a chip.
        for (let i = 0; i < 18 * n; i++) {
          const px = x + rnd(14);
          const d = Math.random() * 0.2;
          if (i % 3 === 0) this.spawn(px, y - 16, 0, 80, 0.2, ch, ink2, 0, d);
          this.spawn(px, y + rnd(6), rnd(12), -4 - Math.random() * 4, 0.22, "'", i % 2 ? ink2 : lk.ink, 18, d);
        }
        this.quake(big ? 2 : 1, 0.15, 0);
        break;
      case 'bloom':
        // Something grows up out of the ground under them, and opens.
        for (let k = -4; k <= 4; k += 2)
          for (let h = 0; h < 6; h++) this.spawn(x + k, feet - h, 0, 0, 0.5, h === 5 ? ch : '|', h === 5 ? ink2 : lk.ink, 0, h * 0.04 + Math.abs(k) * 0.02);
        this.later(0.26, () => {
          for (let i = 0; i < 10 * n; i++) this.spawn(x + rnd(10), feet - 6, rnd(10), -3 - Math.random() * 4, 0.5, i % 2 ? ch : ',', i % 3 ? lk.ink : ink2, 6);
        });
        break;
      case 'shock': {
        // Lightning: down from the sky onto the first, then leaping from each to the next.
        const prev = this.leap && this.clock - this.leap.at < 0.5 ? this.leap : null;
        const sx = prev ? prev.x : x + rnd(4);
        const sy = prev ? prev.y : 3;
        const steps = Math.max(4, Math.round(Math.max(Math.abs(x - sx), Math.abs(y - sy)) / 3));
        let px = sx;
        let py = sy;
        for (let i = 1; i <= steps; i++) {
          const k = i / steps;
          const nx = sx + (x - sx) * k + (i < steps ? rnd(4) : 0);
          const ny = sy + (y - sy) * k + (i < steps && prev ? rnd(4) : 0);
          this.beam(Math.round(px), Math.round(py), Math.round(nx), Math.round(ny), i % 2 ? lk.ink : ink2, ch, 0.18);
          px = nx;
          py = ny;
        }
        this.burst(x, y, ink2, 8 * n, 12, 2);
        this.flash = Math.max(this.flash, 0.08);
        this.flashInk = lk.ink;
        this.leap = { x, y, at: this.clock };
        break;
      }
      case 'tide': {
        // Water rising under them, row on row, then breaking over.
        const rows = big ? 9 : 7;
        for (let r = 0; r < rows; r++) for (let k = -7; k <= 7; k++) this.spawn(x + k, feet - r, 0, 0, 0.22, (k + r) % 3 ? ch : '~', r % 2 ? lk.ink : ink2, 0, r * 0.035);
        this.later(rows * 0.035 + 0.05, () => {
          for (let i = 0; i < 18 * n; i++) this.spawn(x + rnd(14), y - 4, rnd(16), -4 - Math.random() * 5, 0.5, i % 2 ? ',' : "'", i % 3 ? lk.ink : ink2, 26);
          this.quake(big ? 2 : 1, 0.14, dir);
        });
        break;
      }
      case 'nova':
        // A burst out from the middle of them, two rings and a flash.
        this.ring(x, y, ink2, 3, 20, ch);
        this.later(0.08, () => this.ring(x, y, lk.ink, 6, 26, ch));
        this.burst(x, y, lk.ink, 18 * n, 16, 2);
        this.flash = Math.max(this.flash, big ? 0.16 : 0.08);
        this.flashInk = lk.ink;
        this.quake(big ? 3 : 2, 0.2, 0);
        break;
      case 'stamp': {
        // A seal pressed hard into them: its frame, its mark, and the jolt.
        const w = big ? 5 : 4;
        const h = big ? 3 : 2;
        this.beam(x - w, y - h, x + w, y - h, lk.ink, '-', 0.3);
        this.beam(x - w, y + h, x + w, y + h, lk.ink, '-', 0.3);
        this.beam(x - w, y - h, x - w, y + h, lk.ink, '|', 0.3);
        this.beam(x + w, y - h, x + w, y + h, lk.ink, '|', 0.3);
        this.beam(x, y, x, y, ink2, ch, 0.45);
        for (let k = -2; k <= 2; k++) this.beam(x + k, y, x + k, y, ink2, ch, 0.25);
        for (let i = 0; i < 10 * n; i++) this.spawn(x + rnd(w * 2), y + rnd(h * 2), rnd(18), rnd(10), 0.3, "'", ink2, 0);
        this.quake(big ? 3 : 2, 0.14, dir);
        break;
      }
      case 'pages':
        // Pages turning round them, and settling.
        for (let i = 0; i < 24 * n; i++) {
          const a = Math.random() * Math.PI * 2;
          this.spawn(x + Math.cos(a) * 7, y + Math.sin(a) * 5, -Math.sin(a) * 12, Math.cos(a) * 6, 0.7, i % 2 ? '=' : '-', i % 3 ? lk.ink : ink2, 4, Math.random() * 0.15);
        }
        this.spawn(x, y - 7, 0, 0, 0.7, ch, ink2, 0, 0.15);
        break;
      case 'veil':
        // Something drawn down over them like cloth, its hem bright.
        for (let r = 0; r < 9; r++) for (let k = -5; k <= 5; k++) this.spawn(x + k + (r % 2), y - 8 + r * 1.6, 0, 0, 0.42 - r * 0.02, r === 8 ? '~' : ch, r === 8 ? ink2 : lk.ink, 0, r * 0.03);
        break;
    }
    this.tag = '';
  }

  /** A single drifting mark: auras, weather on the field, anything small and continuous. */
  mote(x: number, y: number, vx: number, vy: number, life: number, ch: string, ink: number, gravity = 0): void {
    if (this.particles.length > 700) return;
    this.spawn(x, y, vx, vy, life, ch, ink, gravity);
  }

  /** Power gathering on a caster before it goes: marks drawn in from a ring around them. */
  channel(x: number, y: number, ink: number, ch = '.'): void {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2 + Math.random() * 0.3;
      const r = 6 + Math.random() * 3;
      const life = 0.32 + Math.random() * 0.12;
      this.spawn(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.55, (-Math.cos(a) * r) / life, (-Math.sin(a) * r * 0.55) / life, life, i % 3 ? ch : '*', ink, 0);
    }
  }

  /** A spell on its way: launched after `delay`, arriving `dur` later, drawn in its own style. */
  travel(style: TravelStyle, x1: number, y1: number, x2: number, y2: number, ink: number, word = '', delay = 0.12, dur = 0.4): void {
    if (style === 'none') return;
    this.projectiles.push({ style, x1, y1, x2, y2, delay, age: 0, dur, ink, word });
  }

  /**
   * A weapon's own swing, at (x, y), toward `dir` (-1 left, 1 right). An aura ink, when the weapon
   * carries one, threads its light through the stroke.
   */
  swing(kind: SwingKind, x: number, y: number, dir: number, aura?: number): void {
    const arc = (r: number, a0: number, a1: number, n: number, chs: string, ink: number, life = 0.22, spin = 0): void => {
      for (let i = 0; i < n; i++) {
        const a = a0 + ((a1 - a0) * i) / (n - 1);
        const px = x + Math.cos(a) * r * dir;
        const py = y + Math.sin(a) * r * 0.6;
        this.spawn(px, py, Math.cos(a) * spin * dir, Math.sin(a) * spin, life + i * 0.012, chs[i % chs.length], ink, 0);
      }
    };
    switch (kind) {
      case 'blade':
        // A clean crescent, top to bottom, the edge bright.
        arc(6, -1.3, 1.1, 11, '\\|/-', INK.paper, 0.16, 3);
        arc(5, -1.1, 0.9, 8, "'.", aura ?? INK.frost, 0.22, 6);
        break;
      case 'hook':
        // A wide low sweep, the chain rattling out, salt thrown off the iron.
        arc(8, -0.2, 1.4, 12, '~-~o', INK.dust, 0.24, 2);
        for (let i = 0; i < 8; i++) this.spawn(x + dir * 4, y + 3, dir * (4 + Math.random() * 10), -4 - Math.random() * 6, 0.5, '.', aura ?? INK.bone, 14);
        break;
      case 'pen':
        // One fast stab, a line of ink, and a splash at its end.
        for (let i = 0; i < 9; i++) this.spawn(x + dir * i, y, dir * 2, 0, 0.12 + i * 0.01, i === 8 ? '>' : '-', INK.lilac, 0);
        for (let i = 0; i < 7; i++) this.spawn(x + dir * 9, y, dir * (2 + Math.random() * 6), (Math.random() - 0.5) * 8, 0.45, Math.random() > 0.5 ? ',' : '.', aura ?? INK.plum, 10);
        break;
      case 'brand':
        // A burning arc; embers left hanging in it.
        arc(6, -1.0, 1.0, 10, '^*`', INK.ember, 0.2, 2);
        for (let i = 0; i < 10; i++) this.spawn(x + dir * (3 + Math.random() * 5), y + (Math.random() - 0.5) * 6, dir * 2, -6 - Math.random() * 6, 0.6, Math.random() > 0.5 ? '`' : "'", aura ?? INK.gold, -2);
        break;
      case 'book':
        // The book snaps open: pages flap out, and frost after them.
        for (let i = 0; i < 10; i++) this.spawn(x, y - 2, dir * (6 + Math.random() * 10), (Math.random() - 0.7) * 10, 0.5, i % 2 ? '=' : '-', INK.bone, 4);
        for (let i = 0; i < 8; i++) this.spawn(x + dir * 3, y, dir * (3 + Math.random() * 8), (Math.random() - 0.5) * 6, 0.55, '*', aura ?? INK.frost, 0);
        break;
      case 'shears':
        // The pruning hook comes down in one long curve, from high behind her to low in front, and
        // what it cuts falls as glass: bright splinters, and a petal or two after them.
        arc(9, -1.5, 0.6, 14, "(('`", INK.bone, 0.2, 1.5);
        arc(8, -1.3, 0.5, 10, "'", aura ?? INK.frost, 0.26, 4);
        for (let i = 0; i < 9; i++) this.spawn(x + dir * (4 + Math.random() * 4), y + 2, dir * (2 + Math.random() * 6), -3 - Math.random() * 5, 0.55, i % 3 ? '/' : "'", i % 2 ? INK.frost : INK.paper, 16);
        for (let i = 0; i < 3; i++) this.spawn(x + dir * 5, y, dir * 2, -1, 1.1, ',', i % 2 ? INK.lilac : INK.rose, 3);
        break;
      case 'bell':
        // The bell swings and tolls: rings of sound.
        this.ring(x, y, INK.brass, 3, 14, 'o');
        this.ring(x, y, INK.dust, 6, 18, '.');
        break;
      case 'censer':
        arc(7, -1.2, 1.2, 12, '()', INK.plum, 0.25, 2);
        for (let i = 0; i < 10; i++) this.spawn(x + dir * 5, y, dir * Math.random() * 4, -3 - Math.random() * 4, 0.8, ':', INK.lilac, -1);
        break;
      case 'wick':
        // A lash of flame off the wick-head, and wax spattering.
        for (let i = 0; i < 8; i++) this.spawn(x + dir * i, y - 4 + Math.round(Math.sin(i) * 1.5), dir * 3, 0, 0.18 + i * 0.015, '~', INK.ember, 0);
        for (let i = 0; i < 6; i++) this.spawn(x + dir * 6, y, dir * Math.random() * 6, -2, 0.6, '.', INK.bone, 16);
        break;
      case 'veil':
        // The veil ripples out like a wave of cloth.
        for (let r = 0; r < 6; r++) for (let k = -3; k <= 3; k++) this.spawn(x + dir * r * 2, y + k * 2, dir * 10, 0, 0.18 + r * 0.04, '~', r % 2 ? INK.plum : INK.lilac, 0);
        break;
      case 'echo':
        for (let i = 0; i < 8; i++) this.spawn(x, y, dir * (4 + i * 2), (Math.random() - 0.5) * 3, 0.4, '?', INK.lilac, 0);
        break;
    }
  }

  update(dt: number): void {
    this.clock += dt;
    for (const a of this.acts) a.age += dt;
    if (this.acts.length) this.acts = this.acts.filter((a) => a.age < 1.5);
    for (const f of this.focuses) f.life -= dt;
    this.focuses = this.focuses.filter((f) => f.life > 0);
    if (this.timers.length) {
      const due = this.timers.filter((tm) => (tm.in -= dt) <= 0);
      this.timers = this.timers.filter((tm) => tm.in > 0);
      for (const tm of due) tm.fn();
    }
    for (const p of this.projectiles) p.age += dt;
    this.projectiles = this.projectiles.filter((p) => p.age < p.delay + p.dur + 0.05);
    this.flash = Math.max(0, this.flash - dt);
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.particles) {
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }
      p.life -= dt;
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.gravity < 0) p.vy *= 0.99;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const b of this.beams) b.life -= dt;
    this.beams = this.beams.filter((b) => b.life > 0);
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= dt * 6;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  private drawProjectile(s: Screen, p: Projectile, ox: number, oy: number): void {
    const u = (p.age - p.delay) / p.dur;
    if (u < 0 || u > 1) return;
    const e = u * u * (3 - 2 * u);
    const at = (k: number, lift = 0): [number, number] => [
      Math.round(p.x1 + (p.x2 - p.x1) * k) + ox,
      Math.round(p.y1 + (p.y2 - p.y1) * k - Math.sin(k * Math.PI) * lift) + oy,
    ];
    const dir = Math.sign(p.x2 - p.x1) || 1;
    switch (p.style) {
      case 'bolt': {
        // A lance of light: the whole line drawn at once, thick and white at its head.
        for (let i = 0; i <= 24; i++) {
          const k = (i / 24) * e;
          const [x, y] = at(k);
          s.set(x, y, i > 21 ? '*' : '=', i > 18 ? INK.paper : p.ink);
          if (i > 14) {
            s.set(x, y - 1, '-', p.ink);
            s.set(x, y + 1, '-', p.ink);
          }
        }
        const [hx, hy] = at(e);
        s.set(hx + dir, hy, '>', INK.paper);
        break;
      }
      case 'orb': {
        const [x, y] = at(e, 2);
        // A ball of it, with a ring of its own light, and a tail.
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) s.set(x + dx, y + dy, 'o', p.ink);
        s.set(x, y, '@', INK.paper);
        for (let k = 1; k < 7; k++) {
          const [tx, ty] = at(Math.max(0, e - k * 0.035), 2);
          s.set(tx, ty, k < 3 ? 'o' : '.', p.ink);
        }
        break;
      }
      case 'lob': {
        const [x, y] = at(e, 9);
        s.set(x, y, '*', INK.gold);
        s.set(x - dir, y, '^', p.ink);
        for (let k = 1; k < 6; k++) {
          const [tx, ty] = at(Math.max(0, e - k * 0.035), 9);
          s.set(tx, ty, k % 2 ? '`' : "'", p.ink);
        }
        break;
      }
      case 'chain': {
        for (let i = 0; i <= 20; i++) {
          const k = (i / 20) * e;
          const [x, y] = at(k, 2);
          s.set(x, y, i % 2 ? '-' : 'o', i === 20 ? INK.paper : p.ink);
        }
        const [hx, hy] = at(e, 2);
        s.set(hx, hy, 'J', INK.bone);
        break;
      }
      case 'scatter': {
        for (let k = 0; k < 7; k++) {
          const spread = (k - 3) * 0.9;
          const [x, y] = at(Math.min(1, e * (0.85 + (k % 3) * 0.07)), 2);
          s.set(x, Math.round(y + spread * e), k % 2 ? '.' : ':', p.ink);
        }
        break;
      }
      case 'wave': {
        const [x, y] = at(e);
        for (let k = -3; k <= 3; k++) s.set(x - dir * Math.abs(k), y + k, k % 2 ? '~' : ')', p.ink);
        break;
      }
      case 'script': {
        // A line written across the field in Vellish, letter by letter.
        const word = toScript(p.word || 'ledger');
        const n = Math.max(1, Math.round(e * 30));
        for (let i = 0; i < n; i++) {
          const [x, y] = at(i / 30);
          s.set(x, y, word[i % word.length], i > n - 3 ? INK.paper : p.ink);
        }
        break;
      }
      case 'strikeout': {
        const [x, y] = at(e);
        for (let k = -4; k <= 4; k++) s.set(x + k, y, '-', k === 0 ? INK.paper : p.ink);
        break;
      }
      case 'sky': {
        // Called down from above: a jagged bolt that flickers as it falls, white at its heart, with the
        // element's light either side of it, and the sky lit where it broke.
        const top = 3;
        const yy = Math.round(top + (p.y2 - top) * e);
        let x = Math.round(p.x2);
        const seed = Math.floor(p.age * 30);
        for (let y = top; y <= yy; y++) {
          const step = ((y * 7 + seed * 13) % 5) - 2;
          const nx = Math.round(p.x2 + Math.max(-2, Math.min(2, step)));
          const ch = nx > x ? '\\' : nx < x ? '/' : '|';
          x = nx;
          s.set(x + ox, y + oy, y === yy ? '*' : ch, y === yy || y % 3 === 0 ? INK.paper : p.ink);
          if (y % 2 === 0) {
            s.set(x - 1 + ox, y + oy, ':', p.ink);
            s.set(x + 1 + ox, y + oy, ':', p.ink);
          }
        }
        if (e > 0.9) for (let k = -3; k <= 3; k++) s.set(Math.round(p.x2) + k + ox, top + oy, k % 2 ? '~' : '=', p.ink);
        break;
      }
      case 'rise': {
        // Called up from below: the ground opens under the target and it comes up through them.
        const bottom = 47;
        const yy = Math.round(bottom - (bottom - p.y2) * e);
        for (let y = bottom; y >= yy; y--) {
          const w = y === yy ? 0 : Math.max(0, Math.round((bottom - y) / 5) - 1);
          for (let dx = -w; dx <= w; dx++) s.set(Math.round(p.x2) + dx + ox, y + oy, y === yy ? '*' : dx === 0 ? '|' : '^', y === yy ? INK.paper : p.ink);
        }
        for (let dx = -4; dx <= 4; dx++) s.set(Math.round(p.x2) + dx + ox, bottom + oy, Math.abs(dx) % 2 ? '_' : '.', p.ink);
        break;
      }
      case 'shock': {
        // A wave out along the ground both ways from where it landed, thinning as it goes.
        const r = Math.round(1 + u * 16);
        const fade = 1 - u;
        for (let k = -r; k <= r; k++) {
          if (Math.abs(k) < r - 4) continue;
          if (fade < 0.4 && (k & 1)) continue;
          s.set(Math.round(p.x1) + k + ox, Math.round(p.y1) + oy, Math.abs(k) === r ? '~' : '=', Math.abs(k) >= r - 1 ? INK.paper : p.ink);
        }
        if (u < 0.5) for (let k = -2; k <= 2; k++) s.set(Math.round(p.x1) + k + ox, Math.round(p.y1) - 1 + oy, '^', p.ink);
        break;
      }
      case 'ring': {
        const r = 2 + e * 10;
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          s.set(Math.round(p.x1 + Math.cos(a) * r) + ox, Math.round(p.y1 + Math.sin(a) * r * 0.55) + oy, 'o', p.ink);
        }
        break;
      }
    }
  }

  draw(s: Screen, ox: number, oy: number): void {
    for (const p of this.projectiles) this.drawProjectile(s, p, ox, oy);
    for (const b of this.beams) {
      const steps = Math.max(Math.abs(b.x2 - b.x1), Math.abs(b.y2 - b.y1));
      for (let i = 0; i <= steps; i++) {
        const t = i / Math.max(1, steps);
        const x = Math.round(b.x1 + (b.x2 - b.x1) * t);
        const y = Math.round(b.y1 + (b.y2 - b.y1) * t);
        const ch = b.ch === '=' ? (i % 2 ? '=' : '-') : b.ch;
        s.set(x + ox, y + oy, ch, b.ink);
      }
    }
    for (const p of this.particles) {
      if (p.delay > 0) continue;
      const alpha = p.life / p.max;
      if (alpha < 0.25 && Math.random() > 0.5) continue;
      s.set(Math.round(p.x) + ox, Math.round(p.y) + oy, p.ch, p.ink);
    }
    for (const f of this.floaters) {
      const x = Math.round(f.x - f.text.length / 2);
      s.text(x + ox, Math.round(f.y) + oy, f.text, f.ink);
    }
  }
}

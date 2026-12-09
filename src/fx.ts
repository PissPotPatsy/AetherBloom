import { INK, Screen, toScript } from './render';

/** How a spell crosses the field from whoever cast it to whoever it is for. */
export type TravelStyle = 'bolt' | 'orb' | 'lob' | 'chain' | 'scatter' | 'wave' | 'script' | 'strikeout' | 'sky' | 'rise' | 'ring' | 'shock' | 'none';

/** What each weapon looks like when it swings. */
export type SwingKind = 'blade' | 'hook' | 'pen' | 'brand' | 'book' | 'bell' | 'censer' | 'wick' | 'veil' | 'echo';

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

  clear(): void {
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
  ): void {
    this.particles.push({ x, y, vx, vy, life, max: life, ch, ink, gravity });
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
    this.beams.push({ x1, y1, x2, y2, life, max: life, ink, ch });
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

  hit(x: number, y: number, amount: number, elementInk: number, crit: boolean, power = 1, dir = 0, feet = y + 6): void {
    this.burst(x, y, elementInk, crit ? 16 : 8, crit ? 14 : 9, 8);
    this.impact(x, y, elementInk === INK.dust ? INK.bone : elementInk, crit ? Math.max(2, power) : power, dir, feet);
    // The number comes up hard, and a critical says so.
    this.float(x, y - 4, crit ? `${amount}!` : `${amount}`, crit ? INK.gold : INK.paper);
    if (crit) this.float(x, y - 7, 'CRITICAL', INK.ember);
  }

  heal(x: number, y: number, amount: number): void {
    for (let i = 0; i < 8; i++) {
      this.spawn(x + (Math.random() - 0.5) * 8, y + 4, 0, -4 - Math.random() * 4, 0.7, '+', INK.sage, 0);
    }
    this.float(x, y - 4, `+${amount}`, INK.sage);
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
    for (const p of this.projectiles) p.age += dt;
    this.projectiles = this.projectiles.filter((p) => p.age < p.delay + p.dur + 0.05);
    this.flash = Math.max(0, this.flash - dt);
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.particles) {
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

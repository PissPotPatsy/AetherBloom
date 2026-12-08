import { INK, Screen } from './render';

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
  flash = 0;
  flashInk: number = INK.bone;
  shake = 0;

  clear(): void {
    this.particles = [];
    this.beams = [];
    this.floaters = [];
    this.flash = 0;
    this.shake = 0;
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

  hit(x: number, y: number, amount: number, elementInk: number, crit: boolean): void {
    this.burst(x, y, elementInk, crit ? 18 : 10, crit ? 16 : 10, 8);
    this.float(x, y - 4, `${amount}`, crit ? INK.gold : INK.bone);
    if (crit) this.float(x + 2, y - 6, '!', INK.gold);
    this.shake = Math.max(this.shake, crit ? 0.18 : 0.12);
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

  update(dt: number): void {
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

  draw(s: Screen, ox: number, oy: number): void {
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

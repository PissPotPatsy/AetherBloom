// Moves, drawn as light. fx.ts keeps every spark, stroke, word and wave where it really is, between cells; the print
// has to round them to the page's grid, and this does not. Each is a letter or a stroke of light with a beginning, a
// middle and an end: it comes up, it travels along its own line, and it goes out. Nothing blinks and nothing steps.

import type { Fx } from '../fx';
import { INK, toScript } from '../render';
import { mixc, mul } from './body';
import { Pen, drawnHere } from './motifs';
import type { LitGL, RGB } from './gl';

export interface Glow {
  /** Page cells. */
  x: number;
  y: number;
  ink: number;
  k: number;
}

const CW = 6;
const CH = 9;
const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => {
  const k = clamp01(v);
  return k * k * (3 - 2 * k);
};
const out3 = (v: number): number => 1 - (1 - clamp01(v)) ** 3;
/** Smooth noise, -1 to 1. */
const wob = (t: number, s: number): number => Math.sin(t * 1.0 + s) * 0.5 + Math.sin(t * 2.3 + s * 1.7) * 0.3 + Math.sin(t * 4.1 + s * 2.9) * 0.2;
const frac = (x: number): number => x - Math.floor(x);
const rnd = (i: number, s: number): number => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);

/** Letters that are strokes lie along the way they are going. */
const STROKES = new Set(['-', '=', '/', '\\', '|', "'", '`', '_', '~', ',', '^', '>', '<']);

export class Spells {
  /** What is lighting the field this moment, brightest first. */
  readonly glows: Glow[] = [];
  /** Waves going out along the ground: x (page px), how far (px), strength. */
  readonly waves: Array<{ x: number; r: number; k: number }> = [];

  private pen: Pen | null = null;

  constructor(private readonly ink: (i: number) => RGB) {}

  private hot(i: number, k = 1): RGB {
    const c = this.ink(i);
    const l = Math.max(c[0], c[1], c[2], 0.05);
    return mul(c, (2.6 * k) / Math.sqrt(l));
  }

  private glow(x: number, y: number, ink: number, k: number): void {
    if (!(k > 0.004)) return;
    // Near ones are one light: many small sparks make one glow, not a strobe of them.
    for (const g of this.glows)
      if (Math.abs(g.x - x) < 15) {
        const n = g.k + k;
        g.x += ((x - g.x) * k) / n;
        g.y += ((y - g.y) * k) / n;
        if (k > g.k) g.ink = ink;
        g.k = Math.min(1.35, n);
        return;
      }
    this.glows.push({ x, y, ink, k });
  }

  draw(gl: LitGL, fx: Fx, t: number): void {
    this.glows.length = 0;
    this.waves.length = 0;
    const white = this.hot(INK.paper);
    if (this.pen?.gl !== gl) this.pen = new Pen(gl, (i, k) => this.hot(i, k), (x, y, i, k) => this.glow(x, y, i, k), (x, r, k) => this.waves.push({ x, r, k }));
    this.pen.all(fx.acts);
    for (const p of fx.projectiles) this.projectile(gl, p, t, white);

    // Strokes: a line of light that is drawn, held and let go, its letters riding on it.
    for (const b of fx.beams) {
      if (b.tag) continue;
      const age = b.max - b.life;
      const k = b.life / b.max;
      const grow = out3(age / Math.min(0.06, b.max * 0.4));
      const fade = smooth(k * 1.6);
      const x1 = (b.x1 + 0.5) * CW;
      const y1 = (b.y1 + 0.5) * CH;
      const x2 = (b.x2 + 0.5) * CW;
      const y2 = (b.y2 + 0.5) * CH;
      const dx = x2 - x1;
      const dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const c = this.hot(b.ink);
      if (len < 4) {
        const s = 26 * (0.6 + 0.7 * out3(age / b.max));
        gl.disc(x1, y1, s, mul(c, 0.9 * fade));
        gl.letter(x1, y1, 17 * (1.25 - 0.35 * k), b.ch, mul(c, fade), age * 3);
        this.glow(b.x1, b.y1, b.ink, 0.5 * fade);
        continue;
      }
      const mx = x1 + dx * 0.5;
      const my = y1 + dy * 0.5;
      const a = Math.atan2(dy, dx);
      gl.streak(mx, my, len * grow * 1.06, 17 * fade, a, mul(c, 0.42 * fade));
      gl.streak(mx, my, len * grow, 5.5 * fade, a, mul(mixc(c, white, 0.55), 0.95 * fade));
      const n = Math.max(2, Math.round(len / 8.5));
      const lie = '-=_~'.includes(b.ch) ? a : b.ch === '|' ? a - Math.PI / 2 : 0;
      for (let i = 0; i <= n; i++) {
        const q = (i / n - 0.5) * grow;
        gl.letter(mx + dx * q, my + dy * q, 12, b.ch, mul(c, fade * 0.95), lie);
      }
      this.glow((b.x1 + b.x2) / 2, Math.abs(dy) > Math.abs(dx) * 2 ? Math.max(b.y1, b.y2) - 5 : (b.y1 + b.y2) / 2, b.ink, Math.min(0.55, 0.045 * n) * fade);
    }

    // Sparks and motes.
    for (const p of fx.particles) {
      if (p.delay > 0 || drawnHere(p.tag, p.vx)) continue;
      const age = p.max - p.life;
      const k = clamp01(p.life / p.max);
      const up = smooth(age / Math.min(0.07, p.max * 0.3));
      const f = up * smooth(k * 2.1);
      const x = (p.x + 0.5) * CW;
      const y = (p.y + 0.5) * CH;
      const vx = p.vx * CW;
      const vy = p.vy * CH;
      const v = Math.hypot(vx, vy);
      const c = this.hot(p.ink, f);
      const size = (9.5 + 3.2 * (1 - k)) * (0.75 + 0.25 * up);
      const still = v < 18;
      const turn = still ? wob(t * 1.4, p.x * 3 + p.y) * 0.25 : STROKES.has(p.ch) ? along(p.ch, Math.atan2(vy, vx)) : 0;
      if (v > 90) {
        // Fast ones leave a line of light behind them.
        const L = Math.min(46, v * 0.045) * up;
        gl.streak(x - (vx / v) * L * 0.5, y - (vy / v) * L * 0.5, L, 4.2, Math.atan2(vy, vx), mul(c, 0.5));
      }
      gl.letter(x, y, size, p.ch, c, turn);
      this.glow(p.x, p.y, p.ink, 0.055 * f);
    }

    // Numbers and words: up quickly, a little past their size, then settling and going out.
    for (const f of fx.floaters) {
      const age = f.max - f.life;
      const pop = age < 0.09 ? 0.5 + 0.85 * out3(age / 0.09) : 1 + 0.35 * Math.exp(-(age - 0.09) * 14);
      const fade = smooth(f.life / 0.4);
      const crit = f.text.endsWith('!') || f.text === 'CRITICAL';
      const s = (crit ? 19 : /[0-9]/.test(f.text) ? 16.5 : 13) * pop;
      const w = s * 0.62;
      const x0 = (f.x + 0.5) * CW - ((f.text.length - 1) * w) / 2;
      const c = mul(this.hot(f.ink), 0.8 * fade);
      const dark: RGB = [0.004, 0.006, 0.014];
      for (let i = 0; i < f.text.length; i++) if (f.text[i] !== ' ') gl.letter(x0 + i * w + 1.4, (f.y + 0.5) * CH + 1.6, s, f.text[i], mul(dark, fade), 0, fade);
      for (let i = 0; i < f.text.length; i++) if (f.text[i] !== ' ') gl.letter(x0 + i * w, (f.y + 0.5) * CH, s, f.text[i], c, 0, fade);
    }
    this.glows.sort((a, b) => b.k - a.k);
    if (this.glows.length > 5) this.glows.length = 5;
  }

  private projectile(gl: LitGL, p: Fx['projectiles'][number], t: number, white: RGB): void {
    const u = (p.age - p.delay) / p.dur;
    if (u < 0 || u > 1.02) return;
    const e = smooth(u);
    const c = this.hot(p.ink);
    const X = (k: number): number => (p.x1 + (p.x2 - p.x1) * k + 0.5) * CW;
    const Y = (k: number, lift = 0): number => (p.y1 + (p.y2 - p.y1) * k - Math.sin(k * Math.PI) * lift + 0.5) * CH;
    const dir = Math.sign(p.x2 - p.x1) || 1;
    const inOut = smooth(u * 7) * smooth((1.02 - u) * 9);
    /** The way it is going at k. */
    const way = (k: number, lift = 0): number => Math.atan2(Y(Math.min(1, k + 0.02), lift) - Y(Math.max(0, k - 0.02), lift), X(Math.min(1, k + 0.02)) - X(Math.max(0, k - 0.02)));
    /** A tail of light and letters behind something on its way. */
    const tail = (lift: number, len: number, wide: number, chars: string, col: RGB): void => {
      const n = 14;
      for (let i = n; i >= 1; i--) {
        const k1 = Math.max(0, e - (i / n) * len);
        const k0 = Math.max(0, e - ((i - 1) / n) * len);
        const f = (1 - i / n) ** 1.4 * inOut;
        const x1 = X(k1);
        const y1 = Y(k1, lift);
        const x0 = X(k0);
        const y0 = Y(k0, lift);
        const L = Math.hypot(x0 - x1, y0 - y1);
        if (L > 0.3) gl.streak((x0 + x1) / 2, (y0 + y1) / 2, L * 1.5, wide * (0.35 + 0.65 * f), Math.atan2(y0 - y1, x0 - x1), mul(col, 0.55 * f));
        if (i % 2 === 0) {
          const w = wob(t * 5, i) * wide * 0.35 * (i / n);
          gl.letter(x1, y1 + w, 8 + 4 * f, chars[(i >> 1) % chars.length], mul(col, 0.9 * f), wob(t * 3, i * 2) * 0.8);
        }
      }
    };
    switch (p.style) {
      case 'bolt': {
        const hx = X(e);
        const hy = Y(e);
        tail(0, 0.75, 13, '=-=~', c);
        gl.disc(hx, hy, 44, mul(c, 0.65 * inOut));
        gl.streak(hx - dir * 12, hy, 44, 7, way(e), mul(white, 0.9 * inOut));
        gl.letter(hx, hy, 17, '>', mul(white, inOut), dir > 0 ? way(e) : way(e));
        this.glow(hx / CW, hy / CH, p.ink, 1.25 * inOut);
        break;
      }
      case 'orb': {
        const hx = X(e);
        const hy = Y(e, 2);
        tail(2, 0.42, 15, 'o*.o', c);
        const r = 9 + 2 * wob(t * 6, 1);
        gl.disc(hx, hy, 62, mul(c, 0.6 * inOut));
        gl.disc(hx, hy, 24, mul(white, 0.9 * inOut));
        for (let i = 0; i < 8; i++) {
          const a = t * 9 + (i / 8) * Math.PI * 2;
          gl.letter(hx + Math.cos(a) * r * 1.25, hy + Math.sin(a) * r, 9, i % 2 ? 'o' : '*', mul(c, inOut), a);
        }
        this.glow(hx / CW, hy / CH, p.ink, 1.3 * inOut);
        break;
      }
      case 'lob': {
        const hx = X(e);
        const hy = Y(e, 9);
        tail(9, 0.4, 14, "^'`*", c);
        gl.disc(hx, hy, 54, mul(c, 0.65 * inOut));
        gl.disc(hx, hy, 18, mul(white, 0.85 * inOut));
        gl.letter(hx, hy, 17, '*', mul(this.hot(INK.gold), inOut), t * 11 * dir);
        this.glow(hx / CW, hy / CH, p.ink, 1.2 * inOut);
        break;
      }
      case 'chain': {
        // Links paid out along a line that sags and pulls straight as it bites.
        const sag = 14 * (1 - e) + 3;
        const n = 26;
        for (let i = 0; i <= n; i++) {
          const k = (i / n) * e;
          const y = Y(k, 1) + Math.sin((i / n) * Math.PI) * sag;
          gl.letter(X(k), y, 10.5, i % 2 ? '-' : 'o', mul(c, 0.8 * inOut), i % 2 ? way(Math.max(0.02, k), 1) : 0);
        }
        gl.disc(X(e), Y(e, 1), 26, mul(white, 0.5 * inOut));
        gl.letter(X(e), Y(e, 1), 20, 'J', mul(this.hot(INK.bone), inOut), dir > 0 ? -1.2 : 1.2);
        this.glow(p.x1 + (p.x2 - p.x1) * e, p.y1 + (p.y2 - p.y1) * e, p.ink, 0.5 * inOut);
        break;
      }
      case 'scatter':
        for (let k = 0; k < 16; k++) {
          const q = clamp01(e * (0.82 + rnd(k, 1) * 0.24));
          const spread = (rnd(k, 2) - 0.5) * 7.5 * q;
          const x = X(q);
          const y = Y(q, 1.5 + rnd(k, 3) * 1.5) + spread * CH;
          gl.streak(x - dir * 7, y, 15, 3, way(q, 2), mul(c, 0.5 * inOut));
          gl.letter(x, y, 8 + rnd(k, 4) * 5, k % 3 ? ':' : '*', mul(k % 4 ? c : white, 0.9 * inOut), t * 8 + k);
        }
        this.glow(p.x1 + (p.x2 - p.x1) * e, p.y1 + (p.y2 - p.y1) * e, p.ink, 0.6 * inOut);
        break;
      case 'wave': {
        // Rings of sound, one behind another, opening as they cross.
        for (let q = 0; q < 4; q++) {
          const k = e - q * 0.085;
          if (k <= 0) continue;
          const f = inOut * (1 - q * 0.22);
          const r = 17 + 27 * k;
          for (let i = 0; i <= 16; i++) {
            const a = (i / 16 - 0.5) * 2.1;
            const x = X(k) + dir * (Math.cos(a) - 1) * r * 0.85;
            const y = Y(k) + Math.sin(a) * r;
            gl.letter(x, y, 11.5 - q, i % 2 ? ')' : '~', mul(q ? c : mixc(c, white, 0.5), 0.85 * f), i % 2 ? a * dir + (dir < 0 ? Math.PI : 0) : a * dir + Math.PI / 2);
          }
          gl.streak(X(k) - dir * 3, Y(k), 9, r * 1.7, 0, mul(c, 0.20 * f));
        }
        this.glow(p.x1 + (p.x2 - p.x1) * e, p.y1 + (p.y2 - p.y1) * e, p.ink, 0.9 * inOut);
        break;
      }
      case 'script': {
        // A line of Vellish written across the air, each letter lit as the pen makes it and cooling after.
        const word = toScript(p.word || 'ledger');
        const n = 34;
        const head = e * n;
        for (let i = 0; i < n; i++) {
          const on = clamp01(head - i);
          if (on <= 0) continue;
          const cool = Math.exp(-(head - i) * 0.16);
          const k = i / n;
          const bob = Math.sin(i * 0.7 - t * 4) * 2.2;
          gl.letter(X(k), Y(k, 1.5) + bob, 12 + 5 * cool, word[i % word.length], mul(mixc(c, white, cool), on * smooth((1.02 - u) * 5) * (0.55 + 0.6 * cool)), Math.sin(i * 1.3) * 0.12);
        }
        gl.disc(X(e), Y(e, 1.5), 34, mul(white, 0.55 * inOut));
        this.glow(p.x1 + (p.x2 - p.x1) * e, p.y1 + (p.y2 - p.y1) * e, p.ink, 0.8 * inOut);
        break;
      }
      case 'strikeout': {
        const hx = X(e);
        const hy = Y(e);
        const w = 26 + 34 * out3(u);
        gl.streak(hx, hy, w * 1.5, 15, 0, mul(c, 0.5 * inOut));
        gl.streak(hx, hy, w * 1.2, 4.5, 0, mul(white, inOut));
        for (let k = -4; k <= 4; k++) gl.letter(hx + (k / 4) * w * 0.55, hy, 12, '-', mul(c, inOut), 0);
        this.glow(hx / CW, hy / CH, p.ink, 0.8 * inOut);
        break;
      }
      case 'sky': {
        // Lightning. It feels its way down, then the whole of it burns at once, flickers twice and goes. The line it
        // takes is its own: it never redraws itself somewhere else.
        const x0 = (p.x2 + 0.5) * CW;
        const top = 22;
        const foot = (p.y2 + 0.5) * CH;
        const seed = p.x2 * 1.37 + p.y2;
        const n = 15;
        const px = (i: number): number => x0 + (i === n ? 0 : (rnd(i, seed) - 0.5) * 34 * (1 - (i / n) * 0.55)) + (i === 0 ? (rnd(77, seed) - 0.5) * 60 : 0);
        const py = (i: number): number => top + ((foot - top) * i) / n;
        const down = clamp01(u / 0.45);
        const burn = u < 0.45 ? 0.35 : Math.max(0, 1 - (u - 0.45) / 0.57) * (0.72 + 0.28 * Math.cos((u - 0.45) * 34));
        for (let i = 0; i < n; i++) {
          const f = clamp01(down * n - i);
          if (f <= 0) break;
          const ax = px(i);
          const ay = py(i);
          const bx = ax + (px(i + 1) - ax) * f;
          const by = ay + (py(i + 1) - ay) * f;
          const L = Math.hypot(bx - ax, by - ay);
          const a = Math.atan2(by - ay, bx - ax);
          const mx = (ax + bx) / 2;
          const my = (ay + by) / 2;
          gl.streak(mx, my, L * 1.25, 30, a, mul(c, 0.5 * burn));
          gl.streak(mx, my, L * 1.12, 6.5, a, mul(white, 1.25 * burn));
          gl.letter(mx, my, 13, Math.abs(bx - ax) < 3 ? '|' : bx > ax ? '\\' : '/', mul(white, 1.1 * burn), 0);
          // Branches, thinner, off to the side.
          if (rnd(i, seed + 5) > 0.62 && f >= 1) {
            const s = rnd(i, seed + 9) > 0.5 ? 1 : -1;
            let cx = bx;
            let cy = by;
            for (let j = 0; j < 4; j++) {
              const nx = cx + s * (7 + rnd(i * 7 + j, seed) * 9);
              const ny = cy + 6 + rnd(i * 5 + j, seed) * 9;
              gl.streak((cx + nx) / 2, (cy + ny) / 2, Math.hypot(nx - cx, ny - cy) * 1.15, 4.2 - j * 0.7, Math.atan2(ny - cy, nx - cx), mul(mixc(c, white, 0.4), burn * (0.9 - j * 0.18)));
              cx = nx;
              cy = ny;
            }
          }
        }
        if (down >= 1) {
          gl.disc(x0, foot, 96, mul(c, 0.75 * burn));
          gl.disc(x0, foot, 34, mul(white, burn));
        }
        gl.streak(x0, top - 2, 130, 26, 0, mul(c, 0.32 * burn));
        this.glow(p.x2, p.y2 - 2, p.ink, 1.7 * (down >= 1 ? burn : 0.25));
        break;
      }
      case 'rise': {
        // Up out of the ground: the floor lights, splits, and a column climbs through them, licking and turning.
        const x0 = (p.x2 + 0.5) * CW;
        const base = 326;
        const tip = base - (base - (p.y2 - 4) * CH) * out3(u * 1.25);
        const f = smooth(u * 8) * smooth((1.02 - u) * 4);
        gl.streak(x0, base, 120 * out3(u * 3), 22, 0, mul(c, 0.55 * f));
        gl.streak(x0, (base + tip) / 2, base - tip, 46 * f, Math.PI / 2, mul(c, 0.42 * f));
        gl.streak(x0, (base + tip) / 2, (base - tip) * 0.94, 15 * f, Math.PI / 2, mul(white, 0.75 * f));
        for (let i = 0; i < 44; i++) {
          const q = frac(rnd(i, 3) + t * (0.9 + rnd(i, 4) * 0.8));
          const y = base - (base - tip) * q;
          const w = (19 - 13 * q) * (0.4 + 0.6 * rnd(i, 5));
          const a = t * 7 + i * 2.4 + q * 5;
          gl.letter(x0 + Math.cos(a) * w, y, 9 + 6 * (1 - q), i % 4 ? '^' : '*', mul(i % 3 ? c : white, 0.85 * f * smooth(q * 6) * smooth((1 - q) * 3)), Math.sin(a) * 0.3);
        }
        gl.disc(x0, tip, 50 * f, mul(white, 0.6 * f));
        this.glow(p.x2, p.y2 + 2, p.ink, 1.5 * f);
        this.waves.push({ x: x0, r: 20 + 60 * out3(u), k: 0.8 * f });
        break;
      }
      case 'shock': {
        // Out along the ground both ways, a low wall of light that thins as it goes, and the grass goes down before it.
        const r = (1 + out3(u) * 17) * CW;
        const f = (1 - clamp01(u)) ** 1.2 * smooth(u * 12);
        const x0 = (p.x1 + 0.5) * CW;
        const y0 = (p.y1 + 0.5) * CH;
        const n = 46;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const front = 0.65 + 0.35 * Math.sin(a);
          gl.letter(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.24, 10 + 3 * front, i % 3 ? '~' : '=', mul(i % 5 ? c : white, 0.8 * f * front), 0);
        }
        gl.ring(x0, y0, r * 2.12, r * 0.56, mul(c, 0.55 * f));
        this.waves.push({ x: x0, r, k: f });
        this.glow(p.x1, p.y1 - 1, p.ink, 0.7 * f);
        break;
      }
      case 'ring': {
        const r = (2 + e * 10) * CW;
        const x0 = (p.x1 + 0.5) * CW;
        const y0 = (p.y1 + 0.5) * CH;
        for (let i = 0; i < 28; i++) {
          const a = (i / 28) * Math.PI * 2 + e * 1.4;
          gl.letter(x0 + Math.cos(a) * r, y0 + Math.sin(a) * r * 0.82, 11, i % 2 ? 'o' : '*', mul(c, 0.85 * inOut), a);
        }
        gl.ring(x0, y0, r * 2.1, r * 1.72, mul(c, 0.4 * inOut));
        this.glow(p.x1, p.y1, p.ink, 0.6 * inOut);
        break;
      }
    }
  }
}

/** Turn a stroke so it lies along `a`. Each is drawn at its own slant to begin with. */
function along(ch: string, a: number): number {
  switch (ch) {
    case '|':
    case "'":
    case '`':
    case ',':
    case '^':
      return a + Math.PI / 2;
    case '/':
      return a + 1.05;
    case '\\':
      return a - 1.05;
    case '<':
      return a + Math.PI;
    default:
      // A dash is the same dash either way: keep it from standing on its head.
      return Math.abs(a) > Math.PI / 2 && ch !== '>' ? a + Math.PI : a;
  }
}

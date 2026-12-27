// Fine print: a 320x240 dot layer that sits on the 160x60 page.
//
// Every cell of the page is still one glyph with one glyph ink and one stock ink. Fine art is
// painted here at two dots across and four down per cell, then resolved: each cell keeps its
// two most useful inks and becomes a dot glyph. So the page stays a page of printed characters,
// with four times the detail across and four times down where the art asks for it.

import { GLYPHS } from './font';
import { COLS, INK, INK_LUM, NO_BG, ROWS, Screen, bayerAt, dotGlyph } from './render';

export const FW = COLS * 2; // 320
export const FH = ROWS * 4; // 240
export const EMPTY = 255;

export type Paint = number | ((x: number, y: number) => number);

function hash(x: number, y: number): number {
  let h = Math.imul(x + 11, 374761393) ^ Math.imul(y + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** A 4x4 ordered threshold at dot resolution, for gradients inside fine art. */
/**
 * The air around whoever is being painted. `wind` is the wind across them in their own frame (positive
 * blows toward their back), `flare` is a power gust from their own casting, 0 to 1. Callers set it
 * before painting a figure; the painters move hems, robes, veils and hair by it.
 */
export const env = { wind: 0, flare: 0, weapon: '', glass: 0.5 };
/**
 * How far the glass has climbed Wren's arms, as a share of the arm from the fingertips: 0.5 is to the elbows
 * (where she starts), less if the grove was let go (it receded an inch), more if it was kept (past the elbows).
 */
export function wrenGlass(flags: { has(k: string): boolean }): number {
  return flags.has('grove:let') ? 0.4 : flags.has('grove:kept') ? 0.66 : 0.5;
}

/** How far, in dots, cloth near the hem is pushed this instant: wind, a flutter that grows with it, a flare. */
export function gust(t: number, phase = 0): number {
  const w = env.wind;
  const flutter = Math.sin(t * 9 + phase) * Math.min(1.2, Math.abs(w) * 1.6);
  return w * 4 + flutter + env.flare * (1.5 + Math.sin(t * 14 + phase));
}

/** A blink: a few frames shut every three to five seconds, sometimes twice. */
export function blinking(t: number, seed: number): boolean {
  const period = 3.1 + (seed % 5) * 0.45;
  const ph = (t + seed * 1.37) % period;
  return ph < 0.11 || (seed % 3 === 0 && ph > 0.24 && ph < 0.33);
}

/** A habit: a short thing a person does now and then, as 0..1 that eases in and out (period, length in s). */
export function habitK(t: number, seed: number, period: number, len: number): number {
  const ph = (t + seed * 3.1) % (period + (seed % 4));
  if (ph > len) return 0;
  const u = ph / len;
  return Math.sin(Math.PI * Math.min(1, u * 1.25)) ** 0.7;
}

// Room to work in, made once: these run for every figure of every frame.
const COUNT = new Uint8Array(16);
const CELL = new Uint8Array(8);
const INKS = new Uint8Array(8);
const ROW = new Uint8Array(FW);
const HELD = new Uint32Array(FW * FH);
const CROSS: number[] = [];

export class Fine {
  readonly dots = new Uint8Array(FW * FH).fill(EMPTY);
  /** The same dots two at a time: a cell is four of these, one under another. */
  private readonly pairs = new Uint16Array(this.dots.buffer);
  private x0 = FW;
  private y0 = FH;
  private x1 = -1;
  private y1 = -1;

  private touch(x: number, y: number): void {
    if (x < this.x0) this.x0 = x;
    if (y < this.y0) this.y0 = y;
    if (x > this.x1) this.x1 = x;
    if (y > this.y1) this.y1 = y;
  }

  /** The bounds of what is painted, or null when nothing is. */
  box(): { x0: number; y0: number; x1: number; y1: number } | null {
    return this.x1 < 0 ? null : { x0: this.x0, y0: this.y0, x1: this.x1, y1: this.y1 };
  }

  get(x: number, y: number): number {
    if (x < 0 || y < 0 || x >= FW || y >= FH) return EMPTY;
    return this.dots[y * FW + x];
  }

  plot(x: number, y: number, ink: number): void {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= FW || y >= FH || ink === EMPTY) return;
    this.dots[y * FW + x] = ink;
    this.touch(x, y);
  }

  private paint(x: number, y: number, p: Paint): void {
    this.plot(x, y, typeof p === 'number' ? p : p(x, y));
  }

  /** The dots from xa to xb of one row, all whole numbers. */
  private span(xa: number, xb: number, y: number, p: Paint): void {
    if (y < 0 || y >= FH) return;
    const a = Math.max(0, xa);
    const b = Math.min(FW - 1, xb);
    if (!(a <= b)) return;
    const { dots } = this;
    const o = y * FW;
    let first = -1;
    let last = -1;
    if (typeof p === 'number') {
      if (p === EMPTY) return;
      for (let x = a; x <= b; x++) dots[o + x] = p;
      first = a;
      last = b;
    } else {
      for (let x = a; x <= b; x++) {
        const ink = p(x, y);
        if (ink === EMPTY) continue;
        dots[o + x] = ink;
        if (first < 0) first = x;
        last = x;
      }
      if (first < 0) return;
    }
    this.touch(first, y);
    this.touch(last, y);
  }

  rect(x: number, y: number, w: number, h: number, p: Paint): void {
    if (Number.isInteger(x) && Number.isInteger(y)) {
      const xb = Math.ceil(x + w) - 1;
      for (let yy = y; yy < y + h; yy++) this.span(x, xb, yy, p);
      return;
    }
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.paint(xx, yy, p);
  }

  /** Dots are 3px wide and 2px apart in height, so pass rx and ry in dots, not pixels. */
  ellipse(cx: number, cy: number, rx: number, ry: number, p: Paint): void {
    const xa = Math.floor(cx - rx);
    const xb = Math.ceil(cx + rx);
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      const dy = (y - cy) / ry;
      // One run of dots to a row: in from either end to the rim.
      let a = xa;
      let b = xb;
      while (a <= b && !(((a - cx) / rx) * ((a - cx) / rx) + dy * dy <= 1)) a++;
      while (b > a && !(((b - cx) / rx) * ((b - cx) / rx) + dy * dy <= 1)) b--;
      if (a <= b) this.span(a, b, y, p);
    }
  }

  /** Even-odd scanline fill of a closed polygon. */
  poly(pts: Array<[number, number]>, p: Paint): void {
    let top = Infinity;
    let bot = -Infinity;
    for (const q of pts) {
      top = Math.min(top, q[1]);
      bot = Math.max(bot, q[1]);
    }
    top = Math.max(0, Math.floor(top));
    bot = Math.min(FH - 1, Math.ceil(bot));
    const xs = CROSS;
    for (let y = top; y <= bot; y++) {
      const sy = y + 0.5;
      let n = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[i + 1 < pts.length ? i + 1 : 0];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          // Where the edge crosses this row, put in its place from left to right.
          const x = a[0] + ((sy - a[1]) / (b[1] - a[1])) * (b[0] - a[0]);
          let k = n++;
          while (k > 0 && xs[k - 1] > x) {
            xs[k] = xs[k - 1];
            k--;
          }
          xs[k] = x;
        }
      }
      for (let k = 0; k + 1 < n; k += 2) this.span(Math.ceil(xs[k] - 0.5), Math.floor(xs[k + 1] - 0.5), y, p);
    }
  }

  line(ax: number, ay: number, bx: number, by: number, p: Paint): void {
    const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay), 1);
    for (let i = 0; i <= n; i++) this.paint(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n, p);
  }

  /** Unmaking: drop dots and bleach colours in the painted area, by level 1 to 3. */
  erode(level: number, t: number): void {
    if (this.x1 < 0 || level <= 0) return;
    const drift = Math.floor(t * 2);
    const gone = 0.1 + level * 0.12;
    const pale = level * 0.18;
    for (let y = this.y0; y <= this.y1; y++) {
      for (let x = this.x0; x <= this.x1; x++) {
        const i = y * FW + x;
        if (this.dots[i] === EMPTY) continue;
        const h = hash(x + drift * 3, y + (drift % 7));
        if (h < gone) this.dots[i] = EMPTY;
        else if (h < gone + pale && this.dots[i] !== INK.ink) this.dots[i] = INK.dust;
      }
    }
  }

  /** Darken everything painted since the last resolve by one step of the palette: a figure out of the light. */
  dim(): void {
    if (this.x1 < 0) return;
    // ink panel slate dust lilac frost teal sage plum rose ember brass gold bone paper
    const darker = [0, 0, 1, 2, 2, 3, 2, 2, 1, 8, 8, 2, 11, 3, 3];
    for (let y = this.y0; y <= this.y1; y++) {
      for (let x = this.x0; x <= this.x1; x++) {
        const i = y * FW + x;
        if (this.dots[i] !== EMPTY) this.dots[i] = darker[this.dots[i] & 15];
      }
    }
  }

  /** Flip everything painted since the last resolve left to right within its own bounds: a figure turning round. */
  mirror(): void {
    if (this.x1 < 0) return;
    for (let y = this.y0; y <= this.y1; y++) {
      const row = this.dots.subarray(y * FW + this.x0, y * FW + this.x1 + 1);
      row.reverse();
    }
  }

  /** A one-dot rim around everything painted since the last resolve, so silhouettes hold on any stock. */
  outline(ink: number): void {
    if (this.x1 < 0) return;
    const xa = Math.max(0, this.x0 - 1);
    const ya = Math.max(0, this.y0 - 1);
    const xb = Math.min(FW - 1, this.x1 + 1);
    const yb = Math.min(FH - 1, this.y1 + 1);
    const { dots } = this;
    let n = 0;
    for (let y = ya; y <= yb; y++) {
      for (let x = xa; x <= xb; x++) {
        const i = y * FW + x;
        if (dots[i] !== EMPTY) continue;
        if ((x > 0 && dots[i - 1] !== EMPTY) || (x < FW - 1 && dots[i + 1] !== EMPTY) || (y > 0 && dots[i - FW] !== EMPTY) || (y < FH - 1 && dots[i + FW] !== EMPTY)) {
          HELD[n++] = i;
          this.touch(x, y);
        }
      }
    }
    for (let k = 0; k < n; k++) dots[HELD[k]] = ink;
  }

  /**
   * Move every dot painted since the last resolve: `fn` gets each dot and the painted bounds, and
   * returns where the dot goes, or null to drop it. Deaths are made of this: shattering, melting,
   * folding, unravelling.
   */
  warp(fn: (x: number, y: number, ink: number, b: { x0: number; y0: number; x1: number; y1: number }) => [number, number] | null): void {
    if (this.x1 < 0) return;
    const b = { x0: this.x0, y0: this.y0, x1: this.x1, y1: this.y1 };
    let n = 0;
    for (let y = b.y0; y <= b.y1; y++) {
      for (let x = b.x0; x <= b.x1; x++) {
        const i = y * FW + x;
        const ink = this.dots[i];
        if (ink === EMPTY) continue;
        HELD[n++] = (i << 8) | ink;
        this.dots[i] = EMPTY;
      }
    }
    this.x0 = FW;
    this.y0 = FH;
    this.x1 = -1;
    this.y1 = -1;
    for (let k = 0; k < n; k++) {
      const i = HELD[k] >>> 8;
      const ink = HELD[k] & 255;
      const to = fn(i % FW, Math.floor(i / FW), ink, b);
      if (to) this.plot(to[0], to[1], ink);
    }
  }

  /**
   * Life, laid over any figure that stands still: breath lifts the shoulders and the head a dot on each
   * in-breath (the chest stretches rather than tearing); the weight moves slowly from foot to foot, so the
   * body leans a dot one way and then the other, the feet staying put; now and then the head turns a dot
   * toward something; and the eyes blink. `k` scales it all (1 standing, 0.5 walking, 0 in a fight).
   */
  alive(t: number, seed: number, k = 1): void {
    if (this.x1 < 0 || k <= 0) return;
    const b = { x0: this.x0, y0: this.y0, x1: this.x1, y1: this.y1 };
    const hgt = b.y1 - b.y0;
    if (hgt < 12) return;
    // Blink: eyes are bright dots with dark above and below them, in the top third of the figure.
    if (blinking(t, seed)) {
      const top = b.y0 + Math.round(hgt * 0.32);
      for (let y = b.y0 + 1; y < top; y++) {
        for (let x = b.x0; x <= b.x1; x++) {
          const ink = this.dots[y * FW + x];
          if (ink !== INK.gold && ink !== INK.frost && ink !== INK.paper && ink !== INK.ember && ink !== INK.rose) continue;
          const up = this.dots[(y - 1) * FW + x];
          const dn = this.dots[(y + 1) * FW + x];
          if ((up === INK.ink || up === INK.panel) && (dn === INK.ink || dn === INK.panel)) this.dots[y * FW + x] = INK.slate;
        }
      }
    }
    const breath = Math.sin(t * 1.9 + seed * 2.3) > 0.35 ? 1 : 0;
    const lean = Math.round(Math.sin(t * 0.42 + seed * 1.7) * 1.2 * k);
    const glance = habitK(t, seed + 5, 13, 1.4) > 0.5 ? (seed % 2 ? 1 : -1) : 0;
    if (!breath && !lean && !glance) return;
    const chest = b.y0 + Math.round(hgt * 0.42);
    const neck = b.y0 + Math.round(hgt * 0.24);
    // Whole rows move, each by its own amount, so they are moved as rows, from the top down.
    const { dots } = this;
    const dy = breath && k >= 0.5 ? -1 : 0;
    this.x0 = FW;
    this.y0 = FH;
    this.x1 = -1;
    this.y1 = -1;
    for (let y = b.y0; y <= b.y1; y++) {
      const o = y * FW;
      const up = (y - b.y0) / Math.max(1, chest - b.y0);
      const dx = y > chest ? 0 : Math.round(lean * (1 - up) * 0.9 + (y < neck ? glance : 0));
      const ty = y > chest ? y : y + dy;
      if (dx || ty !== y) {
        for (let x = b.x0; x <= b.x1; x++) {
          ROW[x] = dots[o + x];
          dots[o + x] = EMPTY;
        }
        if (ty < 0) continue;
        for (let x = Math.max(b.x0, -dx); x <= Math.min(b.x1, FW - 1 - dx); x++) if (ROW[x] !== EMPTY) dots[ty * FW + x + dx] = ROW[x];
      }
      // The bounds again, from what is there now.
      let xa = Math.max(0, b.x0 + dx);
      let xb = Math.min(FW - 1, b.x1 + dx);
      const at = ty * FW;
      while (xa <= xb && dots[at + xa] === EMPTY) xa++;
      while (xb >= xa && dots[at + xb] === EMPTY) xb--;
      if (xa > xb) continue;
      this.touch(xa, ty);
      this.touch(xb, ty);
    }
    // Fill the line the breath opened at the chest.
    if (breath && k >= 0.5) {
      for (let x = b.x0 - 2; x <= b.x1 + 2; x++) {
        const below = this.get(x, chest + 1);
        if (below !== EMPTY && this.get(x, chest) === EMPTY) this.plot(x, chest, below);
      }
    }
  }

  /** Rain on a figure: the topmost dot of each column catches the wet, and some dots below it run. */
  sheen(ink: number, amount: number, t: number): void {
    if (this.x1 < 0 || amount <= 0) return;
    const tick = Math.floor(t * 6);
    for (let x = this.x0; x <= this.x1; x++) {
      for (let y = this.y0; y <= this.y1; y++) {
        if (this.dots[y * FW + x] === EMPTY) continue;
        if (hash(x, 3) < 0.25 + amount * 0.5) this.dots[y * FW + x] = ink;
        // A drop running down from the top.
        const run = y + 2 + ((tick + Math.floor(hash(x, 9) * 30)) % 14);
        if (hash(x, tick) < amount * 0.22 && run <= this.y1 && this.dots[run * FW + x] !== EMPTY) this.dots[run * FW + x] = ink;
        break;
      }
    }
  }

  /**
   * Turn the painted dots into page cells, then clear them.
   * Full cells keep their two most common inks: the commoner is the stock, the other the dots,
   * and any third ink goes to whichever of the two it is closer to in brightness.
   * Edge cells keep the page's stock beneath, unless the art's own rim ink is there to stand in for it.
   */
  resolve(s: Screen, rimInk: number = INK.ink): void {
    if (this.x1 < 0) return;
    const cx0 = Math.floor(this.x0 / 2);
    const cy0 = Math.floor(this.y0 / 4);
    const cx1 = Math.min(COLS - 1, Math.floor(this.x1 / 2));
    const cy1 = Math.min(ROWS - 1, Math.floor(this.y1 / 4));
    const { dots, pairs } = this;
    const count = COUNT;
    const cell = CELL;
    for (let cy = cy0; cy <= cy1; cy++) {
      for (let cx = cx0; cx <= cx1; cx++) {
        // The bounds are inside the page, so the eight dots of a cell always are.
        const at = cy * 4 * COLS + cx;
        const two = pairs[at];
        if (two === pairs[at + COLS] && two === pairs[at + COLS * 2] && two === pairs[at + COLS * 3]) {
          if (two === 0xffff) continue;
          const first = two & 255;
          if (first === two >> 8 && first < 15) {
            // Eight of the same: the commonest cell there is, and nothing to choose.
            const i = cy * COLS + cx;
            s.g[i] = 0;
            s.bg[i] = first;
            continue;
          }
        }
        // The inks there are, and how many dots of each.
        let covered = 0;
        let inks = 0;
        for (let k = 0; k < 8; k++) {
          const v = dots[at * 2 + (k >> 1) * FW + (k & 1)];
          cell[k] = v;
          if (v === EMPTY) continue;
          covered++;
          if (count[v & 15]++ === 0) INKS[inks++] = v & 15;
        }
        // The ink there is most of, and the next: of two as common, the darker one.
        let a = -1;
        let b = -1;
        for (let j = 0; j < inks; j++) {
          const q = INKS[j];
          const n = count[q];
          if (a < 0 || n > count[a] || (n === count[a] && INK_LUM[q] < INK_LUM[a])) {
            b = a;
            a = q;
          } else if (b < 0 || n > count[b] || (n === count[b] && INK_LUM[q] < INK_LUM[b])) b = q;
        }
        const rim = rimInk >= 0 && count[rimInk] > 0;
        for (let j = 0; j < inks; j++) count[INKS[j]] = 0;
        let bg: number;
        let fg: number;
        if (covered === 8) {
          bg = a;
          fg = b < 0 ? a : b;
        } else if (rim && b >= 0) {
          // The rim ink stands in for the stock, so the art's own colour can take the dots.
          bg = rimInk;
          fg = a !== rimInk ? a : b;
        } else {
          bg = -1;
          fg = a;
        }
        let pattern = 0;
        for (let k = 0; k < 8; k++) {
          const v = cell[k];
          if (v === EMPTY) continue;
          const ink = v & 15;
          const toFg = bg < 0 ? true : Math.abs(INK_LUM[ink] - INK_LUM[fg]) < Math.abs(INK_LUM[ink] - INK_LUM[bg]) || ink === fg;
          if (toFg && ink !== bg) pattern |= 1 << k;
        }
        const i = cy * COLS + cx;
        if (bg >= 0) {
          if (pattern === 0) {
            s.g[i] = 0;
            s.bg[i] = bg;
          } else if (pattern === 255) {
            s.g[i] = 0;
            s.bg[i] = fg;
          } else s.setGlyph(cx, cy, dotGlyph(pattern), fg, bg);
        } else {
          s.setGlyph(cx, cy, dotGlyph(pattern), fg, s.bg[i] === NO_BG ? undefined : s.bg[i]);
        }
      }
    }
    for (let y = this.y0; y <= this.y1; y++) this.dots.fill(EMPTY, y * FW + this.x0, y * FW + this.x1 + 1);
    this.x0 = FW;
    this.y0 = FH;
    this.x1 = -1;
    this.y1 = -1;
  }
}

export const fine = new Fine();

// ---------------------------------------------------------------- poses

export type FinePose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'fallen' | 'walk';

/** Where a figure is coming from: the last pose, and how far (0 to 1) it has moved into the new one. */
export interface PoseBlend {
  from: FinePose;
  k: number;
}

const ease = (k: number): number => k * k * (3 - 2 * k);

/**
 * A pose table read at the current pose, eased in from the last one: the in-between frames.
 * 'walk' and any missing pose read as idle.
 */
function mixPose<T extends number[]>(table: Record<string, T>, pose: FinePose, blend?: PoseBlend): T {
  const to = table[pose] ?? table.idle;
  if (!blend || blend.k >= 1 || blend.from === pose) return to;
  const from = table[blend.from] ?? table.idle;
  const e = ease(Math.max(0, blend.k));
  return to.map((v, i) => (from[i] ?? v) + (v - (from[i] ?? v)) * e) as T;
}

/** The walk cycle: -1 to 1, one stride per half second. */
const stride = (pose: FinePose, t: number): number => (pose === 'walk' ? Math.sin(t * 11) : 0);

/** A limb or shaft about w dots thick from a to b, thickened across its main direction. */
export function thick(f: Fine, ax: number, ay: number, bx: number, by: number, p: Paint, w = 3): void {
  const across = Math.abs(bx - ax) * 3 > Math.abs(by - ay) * 2.25;
  const lo = -Math.floor(w / 2);
  for (let k = lo; k < lo + w; k++) {
    if (across) f.line(ax, ay + k, bx, by + k, p);
    else f.line(ax + k, ay, bx + k, by, p);
  }
}

/**
 * A sword drawn from its crossguard at (gx, gy), blade pointing deg degrees (0 = right, -90 = up),
 * measured in screen pixels so it keeps its length at any angle. Returns where the hand grips it.
 */
function sword(f: Fine, gx: number, gy: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  const at = (along: number, off = 0): [number, number] => [gx + (c * along - s * off) / 3, gy + (s * along + c * off) / 2.25];
  // Each blade looks like what it is: plain steel, wick-steel with a gold edge, or the captain's brass blade.
  const steel = env.weapon === 'sera2' ? INK.gold : INK.bone;
  const edge = env.weapon === 'sera1' ? INK.gold : env.weapon === 'sera2' ? INK.paper : INK.frost;
  for (let p = 2; p <= 100; p += 1.5) {
    const [x, y] = at(p);
    f.plot(x, y, steel);
    if (p > 8 && p < 94) {
      const [ex, ey] = at(p, 3);
      f.plot(ex, ey, edge);
    }
  }
  for (let o = -9; o <= 9; o += 1.5) {
    const [x, y] = at(0, o);
    f.plot(x, y, INK.brass);
  }
  if (env.weapon === 'sera2') {
    // A little lamp set in the guard.
    const [lx, ly] = at(4, 0);
    f.rect(lx - 1, ly - 1, 3, 3, INK.gold);
    f.plot(lx, ly, INK.paper);
  }
  for (let p = -2; p >= -12; p -= 1.5) {
    const [x, y] = at(p);
    f.plot(x, y, INK.brass);
  }
  const [px, py] = at(-14);
  f.plot(px, py, INK.gold);
  return at(-6);
}

// ---------------------------------------------------------------- Sera, in fine print

/**
 * Sera Vell at four times the print, 28x72 dots on her 14x18-cell plate. The lantern at her hip is
 * the key light, so her near side catches it and her far side falls into slate. Each pose is drawn,
 * not shifted: she lifts the blade on the windup, cuts down and across on the strike, holds it
 * level across her body on guard, and raises the lantern to cast.
 */
export function paintSera(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', lantern = true, blend?: PoseBlend): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const flick = 0.5 + 0.5 * Math.sin(t * 3.9);
  const sway = Math.sin(t * 1.7);
  const step = stride(pose, t);
  // [hem swing, hood dip, front-foot stride]
  const [hemF, hd0, strideF] = mixPose(
    { idle: [sway * 1.2, 0, 0], walk: [step * 2, 0, step * 2.5], guard: [0, 0, 0], windup: [1, 0, 0], strike: [-2, -1, -2], cast: [sway, 0, 0] },
    pose,
    blend,
  );
  const hem = Math.round(hemF + gust(t));
  let hd = hd0;
  const peer = pose === 'idle' && !blend ? Math.round(habitK(t, 1, 9, 2.6) * -1) : 0;
  hd += peer;

  // Cloak in flat dust: a two-dot lilac rim where the lantern catches it, a slate band on the far side.
  const cloakEdge = (y: number): [number, number] => {
    const v = (y - oy - 18) / 45;
    return [ox + 10 - Math.min(1, v * 2.2) * 5 - Math.max(0, v - 0.6) * 5, ox + 18 + Math.min(1, v * 2.2) * 5 + Math.max(0, v - 0.6) * 5];
  };
  const cloak = (x: number, y: number): number => {
    const [l, r] = cloakEdge(y);
    if (x - l < 2) return INK.lilac;
    if (r - x < 2) return INK.slate;
    return INK.dust;
  };
  f.poly([P(10, 18), P(18, 18), P(22, 27), P(23, 46), P(25 + hem, 63), P(3 + hem, 63), P(5, 46), P(6, 27)], cloak);

  // The robe beneath, a slate wedge with a bone trim on the lit edge, and one fold on the shadow side.
  f.poly([P(13, 24), P(15, 24), P(17 + hem, 62), P(11 + hem, 62)], INK.slate);
  f.line(ox + 13, oy + 24, ox + 11 + hem, oy + 62, INK.bone);
  f.line(ox + 19, oy + 32, ox + 21 + hem, oy + 60, INK.slate);

  // Belt and buckle.
  f.line(ox + 6, oy + 38, ox + 22, oy + 38, INK.brass);
  f.plot(ox + 14, oy + 38, INK.gold);
  f.plot(ox + 13, oy + 38, INK.gold);

  // Hood: a soft point at the crown, the opening in shadow, two gold eyes. It dips into the strike.
  f.ellipse(ox + 14 + hd, oy + 11, 5.5, 9, (x) => (x < ox + 10 + hd ? INK.lilac : x > ox + 17 + hd ? INK.slate : INK.dust));
  f.plot(ox + 14 + hd, oy + 1, INK.dust);
  f.plot(ox + 15 + hd, oy + 0, INK.dust);
  f.ellipse(ox + 14.5 + hd, oy + 13, 3, 5, INK.ink);
  f.plot(ox + 13 + hd, oy + 13, INK.gold);
  f.plot(ox + 16 + hd, oy + 13, INK.gold);
  f.line(ox + 11 + hd, oy + 9, ox + 11 + hd, oy + 17, INK.bone);

  // Boots under the hem: planted wide on the strike.
  const lift = pose === 'walk' ? Math.max(0, step) : 0;
  const sf = Math.round(strideF);
  f.rect(ox + 7 + hem + sf, oy + 64 - lift, 5, 6, INK.slate);
  f.rect(ox + 16 + hem - Math.round(step * 2), oy + 64 - Math.max(0, -step), 5, 6, INK.slate);
  f.plot(ox + 11 + hem + sf, oy + 68 - lift, INK.dust);
  f.plot(ox + 20 + hem - Math.round(step * 2), oy + 68, INK.dust);

  // Lantern arm and lantern: at the hip, or raised high to cast.
  // Her habit: now and then she lifts the lantern to look into the dark, and the hood turns after it.
  const look = pose === 'idle' && !blend ? habitK(t, 1, 9, 2.6) : 0;
  const [lxF, lyF] = mixPose({ idle: [2 - look * 2, 44 - look * 16], walk: [2 + step, 44], cast: [-1, 6] }, pose, blend);
  const lx = Math.round(lxF);
  const ly = Math.round(lyF);
  thick(f, ox + 8, oy + 25, ox + lx + 3, oy + ly - 3, cloak);
  f.plot(ox + lx + 3, oy + ly - 3, INK.bone);
  if (lantern) {
  f.line(ox + lx + 1, oy + ly - 1, ox + lx + 4, oy + ly - 1, INK.brass);
  f.plot(ox + lx + 2, oy + ly - 2, INK.brass);
  f.rect(ox + lx, oy + ly, 5, 9, INK.brass);
  f.rect(ox + lx + 1, oy + ly + 1, 3, 7, flick > 0.5 || pose === 'cast' ? INK.gold : INK.brass);
  f.plot(ox + lx + 2, oy + ly + 4, INK.bone);
  f.plot(ox + lx + 2, oy + ly + 5, flick > 0.5 ? INK.ember : INK.gold);
  f.line(ox + lx + 1, oy + ly + 9, ox + lx + 3, oy + ly + 9, INK.brass);
  }

  // Sword arm and sword, by pose.
  // Angles run continuously (-180 for left, -200 for down-left) so a swing eases the long way round.
  const blade: Record<string, [number, number, number]> = {
    idle: [26, 51, -90],
    walk: [26, 51, -90 + step * 4],
    guard: [24, 36, -180],
    windup: [24, 14, -55],
    strike: [2, 34, -200],
    cast: [26, 51, -90],
  };
  const [gx, gy, deg] = mixPose(blade, pose, blend);
  // Draw the arm first so the hilt sits over the hand.
  const a = (deg * Math.PI) / 180;
  const hx = ox + gx - (Math.cos(a) * 6) / 3;
  const hy = oy + gy - (Math.sin(a) * 6) / 2.25;
  thick(f, ox + 20, oy + 25, hx, hy, INK.slate);
  f.plot(hx, hy, INK.bone);
  sword(f, ox + gx, oy + gy, deg);

  f.outline(INK.ink);

  // The cut: a frost arc behind the blade on the strike, once the swing has landed.
  if (pose === 'strike' && (!blend || blend.k > 0.6)) {
    for (let d = -60; d >= -200; d -= 7) {
      const r = (d * Math.PI) / 180;
      const x = ox + 16 + (Math.cos(r) * 92) / 3;
      const y = oy + 24 + (Math.sin(r) * 92) / 2.25;
      if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, (d / 7) % 2 ? INK.frost : INK.lilac);
    }
  }

  // Lantern light spills past the rim: warm motes that drift and flicker, a wide ring when she casts.
  const motes = !lantern ? 0 : pose === 'cast' ? 14 : 7;
  for (let i = 0; i < motes; i++) {
    const ang = t * (pose === 'cast' ? 2.4 : 0.8) + i * ((Math.PI * 2) / motes);
    const r = (pose === 'cast' ? 9 : 5) + 3 * hash(i, 3);
    const x = ox + lx + 2 + Math.cos(ang) * r * 0.75;
    const y = oy + ly + 4 + Math.sin(ang) * r;
    if (hash(i, Math.floor(t * 6)) > 0.35 && f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.ember : INK.gold);
  }
}

// ---------------------------------------------------------------- the drowned moon, in fine print

/** The moon at the old plate's centre, round at last: lit from the upper left, with seas and a cool rim. */
export function paintMoon(f: Fine, cellX: number, cellY: number): void {
  const cx = cellX * 2 + 1;
  const cy = cellY * 4 + 2;
  const rx = 10.5;
  const ry = 14;
  f.ellipse(cx, cy, rx, ry, (x, y) => {
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    // Flat bone, a frost limb on the side away from the light.
    return (dx + 0.25) * (dx + 0.25) + (dy + 0.2) * (dy + 0.2) > 1.05 ? INK.frost : INK.bone;
  });
  // Seas in flat lilac, so they read as shapes rather than noise.
  const seas: Array<[number, number, number, number]> = [
    [-3, -4, 3, 3.4],
    [3, 3, 2.6, 3.6],
    [-3, 6, 1.6, 2],
    [5, -6, 1.3, 1.6],
  ];
  for (const [sx, sy, srx, sry] of seas) f.ellipse(cx + sx, cy + sy, srx, sry, INK.lilac);
}

// ---------------------------------------------------------------- Ilm, in fine print

/**
 * Ilm, Warden of Storms: narrow, stooped one cell toward the foes, hem eight wide, and the book of
 * the words that remain held to his chest in both hands, a little frost turning about it; a plain
 * walking staff leans in the crook of his arm. He never
 * steps; the hem drifts over a scatter of frost. To cast, the book leaves his hands (the battle draws it
 * floating open in front of him) and he puts a hand forward, palm out, or both for the great spells
 * (`palms`: 0 none, 1 one hand, 2 both).
 */
export function paintIlm(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', blend?: PoseBlend, palms = 0): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const drift = Math.sin(t * 1.3);
  const hemW = Math.round(drift + gust(t, 1));

  // Robe: sage on the lit edge, teal across, slate on the far side.
  const robeEdgeL = (y: number): number => ox + 8 - ((y - oy - 17) / 49) * 3;
  const robe = (x: number, y: number): number => (x - robeEdgeL(y) < 2 ? INK.sage : x > ox + 19 ? INK.slate : INK.teal);
  f.poly([P(10, 17), P(19, 17), P(21, 30), P(21, 50), P(23 + hemW, 66), P(6 + hemW, 66), P(8, 50), P(8, 30)], robe);

  // A frost sash across the chest and a brass cord at the waist.
  f.line(ox + 9, oy + 24, ox + 19, oy + 33, INK.frost);
  f.line(ox + 9, oy + 25, ox + 19, oy + 34, INK.frost);
  f.line(ox + 8, oy + 38, ox + 21, oy + 38, INK.brass);
  f.line(ox + 11, oy + 39, ox + 10, oy + 44, INK.brass);

  // Hood, pushed forward of the body: he leans in, and further into a strike.
  const [leanF] = mixPose({ idle: [0], walk: [-1], strike: [-2], windup: [1], cast: [-1] }, pose, blend);
  const lean = Math.round(leanF);
  f.ellipse(ox + 13 + lean, oy + 10, 5, 8, (x) => (x < ox + 10 + lean ? INK.sage : x > ox + 16 + lean ? INK.slate : INK.teal));
  f.plot(ox + 12 + lean, oy + 1, INK.teal);
  f.ellipse(ox + 12.5 + lean, oy + 12, 2.6, 4.2, INK.ink);
  f.plot(ox + 11 + lean, oy + 12, INK.frost);
  f.plot(ox + 14 + lean, oy + 12, INK.frost);
  f.poly([P(11 + lean, 15), P(15 + lean, 15), P(14 + lean, 22), P(12 + lean, 22)], INK.bone);
  f.plot(ox + 13 + lean, oy + 23, INK.bone);

  // A plain walking staff, ash wood, leaned into the crook of his far arm: something to lean on, not
  // to cast with. When he casts it stands where he leaves it.
  const [stF] = mixPose({ idle: [0], walk: [1], windup: [2], strike: [-2], guard: [0], cast: [3] }, pose, blend);
  const st = Math.round(stF);
  f.line(ox + 27 + st, oy + 67, ox + 21 + st, oy + 1, INK.dust);
  f.line(ox + 26 + st, oy + 67, ox + 20 + st, oy + 1, INK.brass);
  f.rect(ox + 19 + st, oy - 1, 3, 2, INK.dust);

  const casting = palms !== 0;
  if (!casting) {
    // Both arms in to the chest, holding the book closed against him. His habit: he lifts it to read a
    // name in it, and bows his head to it.
    const read = pose === 'idle' && !blend ? habitK(t, 2, 11, 3.2) : 0;
    const [bxF, byF] = mixPose({ idle: [7, 30 - read * 6], cast: [6, 26], guard: [8, 27], windup: [10, 29], strike: [2, 27] }, pose, blend);
    const bx = Math.round(bxF);
    const by = Math.round(byF);
    thick(f, ox + 9, oy + 21, ox + bx, oy + by + 3, robe);
    thick(f, ox + 19, oy + 21, ox + bx + 8, oy + by + 4, robe);
    // The book: a thick old binding, plum, with a bone edge of pages and a frost clasp.
    f.rect(ox + bx, oy + by, 9, 7, INK.plum);
    f.line(ox + bx + 1, oy + by + 6, ox + bx + 8, oy + by + 6, INK.bone);
    f.line(ox + bx + 8, oy + by + 1, ox + bx + 8, oy + by + 6, INK.bone);
    f.plot(ox + bx + 4, oy + by + 3, INK.frost);
    f.line(ox + bx + 1, oy + by + 1, ox + bx + 6, oy + by + 1, INK.lilac);
    if (env.weapon === 'ilm1' || env.weapon === 'ilm3') f.line(ox + bx + 2, oy + by + 3, ox + bx + 2, oy + by + 5, INK.lilac);
    if (env.weapon === 'ilm2') f.rect(ox + bx, oy + by + 2, 9, 1, INK.dust);
    if (env.weapon === 'ilm_wall') f.line(ox + bx + 1, oy + by + 4, ox + bx + 6, oy + by + 4, INK.gold);
    f.plot(ox + bx, oy + by + 3, INK.bone);
    f.plot(ox + bx + 9, oy + by + 4, INK.bone);
  } else {
    // A hand put out toward the foes, palm forward, fingers up; both, for the great spells.
    const hand = (sx: number, sy: number, hx: number, hy: number): void => {
      thick(f, ox + sx, oy + sy, ox + hx + 2, oy + hy + 2, robe);
      f.rect(ox + hx, oy + hy - 1, 3, 4, INK.bone);
      for (let k = 0; k < 4; k++) f.plot(ox + hx + (k % 2), oy + hy - 2 - Math.floor(k / 2), INK.bone);
      f.plot(ox + hx - 1, oy + hy + 1, INK.bone);
    };
    if (palms < 0) {
      // The book has left his hands: they stay open and low in front of him, as if still holding its shape.
      hand(9, 21, 3, 31);
      hand(19, 22, 9, 32);
    } else {
      hand(9, 21, -4, 22);
      if (palms > 1) hand(19, 22, -2, 30);
      else thick(f, ox + 19, oy + 21, ox + 17, oy + 34, robe);
    }
  }

  f.outline(INK.ink);

  // A little frost turning about him at the shoulder, quickening when he casts.
  const rr = palms > 0 ? 7 : 5;
  const rcx = ox + 13;
  const rcy = oy + 26;
  const n = palms > 0 ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const a = t * (palms > 0 ? 4 : 1.4) + (i / n) * Math.PI * 2;
    const x = rcx + Math.cos(a) * rr * 1.6;
    const y = rcy + Math.sin(a) * rr * 0.5;
    if (Math.sin(a) > 0 || f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, Math.sin(a) > 0 ? INK.frost : INK.lilac);
  }

  // Frost settling under the hem where his feet should be.
  for (let i = 0; i < 6; i++) {
    const x = ox + 8 + i * 3 + Math.round(Math.sin(t * 2 + i) * 1);
    const y = oy + 68 + ((i + Math.floor(t * 3)) % 3);
    if (f.get(x, y) === EMPTY) f.plot(x, y, i % 2 ? INK.frost : INK.lilac);
  }
}

// ---------------------------------------------------------------- Odalys, in fine print

/**
 * Odalys Fenn, Ashbinder: shortest of the three, widest stance, left arm wrapped to the elbow,
 * a flame cupped in that hand, and the ember scarf that trails five cells right in every pose.
 * She draws the flame to her chest on the windup, throws the wrapped arm out to strike, and
 * lifts the flame high and wide to cast.
 */
export function paintOdalys(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', blend?: PoseBlend): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const flick = 0.5 + 0.5 * Math.sin(t * 5.2);

  // Legs in a wide stance, slate trousers, brass-capped boots. The front foot steps in on a strike.
  const wk = stride(pose, t);
  // Her habit: she shifts her feet as if the deck were still moving under them.
  const deck = pose === 'idle' && !blend ? Math.sin(t * 0.9) * habitK(t, 5, 12, 4) : 0;
  const [stepF] = mixPose({ idle: [deck * 2], walk: [wk * 3], strike: [-3], windup: [1] }, pose, blend);
  const step = Math.round(stepF);
  const back = Math.round(-wk * 3);
  f.poly([P(6, 36), P(11, 36), P(8 + step, 56), P(3 + step, 56)], INK.slate);
  f.poly([P(13, 36), P(18, 36), P(22 + back, 56), P(17 + back, 56)], INK.slate);
  f.rect(ox + 2 + step, oy + 56 - (wk > 0 ? 1 : 0), 7, 4, INK.dust);
  f.rect(ox + 16 + back, oy + 56 - (wk < 0 ? 1 : 0), 7, 4, INK.dust);
  f.line(ox + 2 + step, oy + 56, ox + 8 + step, oy + 56, INK.brass);
  f.line(ox + 16 + back, oy + 56, ox + 22 + back, oy + 56, INK.brass);

  // Jacket: rose where her own flame lights it, plum across, slate on the far side.
  const coat = (x: number): number => (x < ox + 7 ? INK.rose : x > ox + 16 ? INK.slate : INK.plum);
  const jh = Math.round(gust(t, 2) * 0.6);
  f.poly([P(6, 19), P(18, 19), P(19 + jh, 37), P(5 + jh, 37)], coat);
  f.line(ox + 12, oy + 21, ox + 12, oy + 36, INK.ink);
  f.line(ox + 5, oy + 36, ox + 19, oy + 36, INK.brass);
  f.plot(ox + 8, oy + 37, INK.gold);
  f.plot(ox + 16, oy + 37, INK.gold);

  // Head: plum hair, a bone face, ember eyes.
  f.ellipse(ox + 12, oy + 9, 4.5, 7.5, (x) => (x > ox + 14 ? INK.slate : INK.plum));
  f.ellipse(ox + 11.5, oy + 11, 2.6, 4, INK.bone);
  f.plot(ox + 10, oy + 10, INK.ember);
  f.plot(ox + 13, oy + 10, INK.ember);
  f.plot(ox + 11, oy + 13, INK.rose);
  f.line(ox + 8, oy + 3, ox + 15, oy + 3, INK.rose); // hair catching the flame

  // Far arm.
  f.poly([P(17, 20), P(20, 20), P(22, 33), P(19, 33)], INK.slate);
  f.plot(ox + 21, oy + 34, INK.bone);

  // The near arm, wrapped from wrist to elbow, by pose: [elbow x, elbow y, hand x, hand y, flame size].
  const arms: Record<string, [number, number, number, number, number]> = {
    idle: [3, 28, 2, 36, 3],
    guard: [4, 28, 5, 34, 2],
    windup: [3, 28, 9, 28, 4],
    strike: [-1, 24, -8, 25, 4],
    cast: [0, 20, -4, 11, 5],
  };
  const [ex, ey, hx, hy, fs] = mixPose(arms, pose, blend).map(Math.round);
  thick(f, ox + 5, oy + 21, ox + ex, oy + ey, coat);
  thick(f, ox + ex, oy + ey, ox + hx, oy + hy, (x, y) => ((x + y) % 2 ? INK.bone : INK.dust));

  // The scarf: wrapped twice at the throat.
  f.rect(ox + 7, oy + 16, 11, 3, INK.ember);
  f.line(ox + 7, oy + 18, ox + 17, oy + 18, INK.rose);

  f.outline(INK.ink);

  // ...then trailing right in a slow wave, longer and wilder when she moves.
  const wild = pose === 'strike' || pose === 'cast' ? 1.8 : 1;
  for (let i = 0; i <= 22; i++) {
    const x = ox + 17 + i;
    const y = oy + 18 + Math.sin(t * 3 * wild + i * 0.35) * (1 + i * 0.12) * wild;
    f.plot(x, y, i > 15 ? INK.rose : INK.ember);
    if (i < 14) f.plot(x, y + 1, i % 4 === 0 ? INK.rose : INK.ember);
  }

  // The flame in the wrapped hand, and embers climbing off it.
  const fx = ox + hx - Math.floor(fs / 2);
  const fy = oy + hy - fs;
  f.plot(ox + hx, oy + hy, INK.bone);
  f.rect(fx, fy, fs, fs, flick > 0.5 ? INK.gold : INK.ember);
  if (fs >= 4) f.rect(fx + 1, fy + 1, fs - 2, fs - 2, INK.bone);
  if (env.weapon === 'odalys1') {
    // The Merrin’s Brand burns higher and whiter, with a ring of heat round it.
    f.rect(fx, fy - 2, fs, 2, flick > 0.5 ? INK.ember : INK.gold);
    f.plot(ox + hx, fy - 3, INK.paper);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 3;
      const px = ox + hx + Math.cos(a) * (fs + 1);
      const py = fy + fs / 2 + Math.sin(a) * (fs * 0.8);
      if (f.get(Math.round(px), Math.round(py)) === EMPTY) f.plot(px, py, INK.rose);
    }
  }
  f.plot(ox + hx, fy - 1, INK.ember);
  if (flick > 0.4) f.plot(ox + hx, fy - 2, INK.gold);
  const sparks = pose === 'cast' ? 12 : pose === 'strike' ? 9 : 6;
  for (let i = 0; i < sparks; i++) {
    const life = (t * 0.7 + i / sparks) % 1;
    let x = ox + hx + Math.sin(t * 2 + i * 2.1) * 2;
    let y = fy - life * 18;
    if (pose === 'strike') {
      // A trail flung back toward her, along the line of the throw.
      x = ox + hx + life * 14;
      y = oy + hy - 1 + Math.sin(i * 1.7) * 2;
    } else if (pose === 'cast') {
      const a = (i / sparks) * Math.PI * 2 + t * 2;
      x = ox + hx + Math.cos(a) * (3 + life * 8);
      y = fy + Math.sin(a) * (3 + life * 8) * 0.8;
    }
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, life > 0.6 ? INK.rose : INK.ember);
  }
}

// ---------------------------------------------------------------- Wren, in fine print

/**
 * Wren Ashgraft, glass gardener: tall and narrow, a violet smock with the sleeves rolled, a sage apron, ash-fair
 * hair tied back. Both arms are glass from the fingertips up (env.glass of the arm; to the elbows when she
 * joins), clear, with the light going through and catching on the edges. She can't feel her hands. A long
 * pruning hook, its blade ground thin: raised on the windup, swept down and across to strike; to cast she opens
 * a glass hand and petals come off it.
 */
export function paintWren(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', blend?: PoseBlend): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const wk = stride(pose, t);
  // Her habit: she listens. Now and then her head tips a little, toward something only she can hear.
  const tilt = pose === 'idle' && !blend ? habitK(t, 6, 14, 3) : 0;
  const [stepF] = mixPose({ idle: [0], walk: [wk * 3], strike: [-2], windup: [1] }, pose, blend);
  const step = Math.round(stepF);
  const back = Math.round(-wk * 3);

  // Legs under a long smock: only the boots show, and a little of the stride.
  f.rect(ox + 6 + step, oy + 52, 6, 4, INK.slate);
  f.rect(ox + 13 + back, oy + 52, 6, 4, INK.slate);
  f.line(ox + 5 + step, oy + 56, ox + 11 + step, oy + 56, INK.dust);
  f.line(ox + 13 + back, oy + 56, ox + 19 + back, oy + 56, INK.dust);

  // The smock: lilac where the orchard's light falls on it, plum across, slate on the far side; long, the hem moving.
  const coat = (x: number): number => (x < ox + 8 ? INK.lilac : x > ox + 16 ? INK.slate : INK.plum);
  const hem = Math.round(gust(t, 4) * 0.8);
  f.poly([P(7, 18), P(17, 18), P(20 + hem, 52), P(4 + hem, 52)], coat);
  // The apron, sage, with a pocket full of glass offcuts that glint.
  f.poly([P(8, 28), P(16, 28), P(17 + hem, 49), P(7 + hem, 49)], INK.sage);
  f.rect(ox + 9, oy + 38, 6, 4, INK.teal);
  if (Math.sin(t * 2.3) > 0.5) f.plot(ox + 11, oy + 38, INK.paper);
  f.line(ox + 7, oy + 28, ox + 17, oy + 28, INK.teal);

  // Head: ash-fair hair tied back, a bone face, teal eyes; it tips when she listens.
  const hx = 12 + tilt * 1.5;
  // Ash-fair hair: dust, lit bone along the crown where the orchard's light catches it.
  f.ellipse(ox + hx, oy + 9, 4.5, 7.5, (x, y) => (y < oy + 5 && x < ox + hx + 1 ? INK.bone : x > ox + hx + 2 ? INK.slate : INK.dust));
  f.ellipse(ox + hx - 0.5, oy + 11, 2.6, 4, INK.bone);
  f.plot(ox + hx - 2, oy + 10, INK.teal);
  f.plot(ox + hx + 1, oy + 10, INK.teal);
  f.plot(ox + hx - 1, oy + 13, INK.rose);
  // The tail of her hair, down her back, and the sage band holding it.
  f.line(ox + hx + 4, oy + 6, ox + hx + 6, oy + 17 + hem * 0.3, INK.dust);
  f.plot(ox + hx + 4, oy + 6, INK.sage);
  f.plot(ox + hx + 4, oy + 7, INK.sage);

  // An arm in two parts, cloth then glass: the glass runs from the hand up the arm as far as env.glass reaches.
  const glassFrom = (ax: number, ay: number, ex: number, ey: number, hx2: number, hy2: number): void => {
    const g = Math.max(0, Math.min(1, env.glass));
    // Upper arm then forearm, each half the arm; glass covers the last g of it.
    const segs: Array<[number, number, number, number, number, number]> = [
      [ax, ay, ex, ey, 0, 0.5],
      [ex, ey, hx2, hy2, 0.5, 1],
    ];
    for (const [x0, y0, x1, y1, k0, k1] of segs) {
      const n = 10;
      for (let i = 0; i < n; i++) {
        const u0 = i / n;
        const u1 = (i + 1) / n;
        const k = k0 + (k1 - k0) * (u0 + u1) / 2;
        const glass = k >= 1 - g;
        const xa = x0 + (x1 - x0) * u0;
        const ya = y0 + (y1 - y0) * u0;
        const xb = x0 + (x1 - x0) * u1;
        const yb = y0 + (y1 - y0) * u1;
        // Glass: frost, with the light going through in lilac and a bright edge; cloth: the smock's colour.
        thick(f, ox + xa, oy + ya, ox + xb, oy + yb, glass ? (x, y) => ((x + y + Math.floor(t * 3)) % 5 === 0 ? INK.paper : (x + y) % 3 === 0 ? INK.lilac : INK.frost) : coat);
      }
    }
  };

  // The far arm, glass to the elbow, resting on the hook's shaft.
  glassFrom(17, 20, 20, 29, 19, 37);

  // The near arm and the hook, by pose: [elbow x, elbow y, hand x, hand y, hook angle (0 up, +ve toward the foes)].
  const arms: Record<string, [number, number, number, number, number]> = {
    idle: [4, 28, 4, 36, -0.15],
    walk: [4, 28, 4, 36, -0.15],
    guard: [5, 27, 7, 33, -0.7],
    windup: [6, 23, 10, 16, 0.4],
    strike: [0, 26, -6, 30, -2.2],
    cast: [1, 22, -4, 18, -0.9],
  };
  const [ex, ey, hx2, hy2, ang] = mixPose(arms, pose, blend);
  glassFrom(7, 20, ex, ey, hx2, hy2);
  // The hand itself, open in a cast: clear glass fingers.
  if (pose === 'cast') for (let i = 0; i < 4; i++) f.line(ox + hx2, oy + hy2, ox + hx2 - 3 - i * 0.4, oy + hy2 - 3 + i * 1.5, i % 2 ? INK.frost : INK.paper);

  f.outline(INK.ink);

  // The pruning hook: a long shaft through the hand, the thin curved blade at the top.
  if (pose !== 'cast') {
    const len = 34;
    const dx = Math.sin(-ang) * -1;
    const dy = -Math.cos(ang);
    const bx = ox + hx2 + dx * len * 0.7;
    const by = oy + hy2 + dy * len * 0.7;
    const tx = ox + hx2 - dx * len * 0.3;
    const ty = oy + hy2 - dy * len * 0.3;
    f.line(tx, ty, bx, by, INK.brass);
    f.line(tx + 1, ty, bx + 1, by, INK.dust);
    // The blade: a hook curving back toward the foes, ground bright along its edge.
    for (let i = 0; i <= 8; i++) {
      const a = ang - 1.2 + (i / 8) * 2.4;
      const r = 5;
      const px = bx + Math.sin(a) * -r - 4;
      const py = by + -Math.cos(a) * r * 0.9;
      f.plot(px, py, i < 2 ? INK.dust : env.weapon === 'wren1' ? INK.frost : INK.bone);
      if (i > 3) f.plot(px + 1, py, INK.paper);
    }
  }

  // Glass petals: a few always turning about her when she casts or strikes, the orchard's light in them.
  const petals = pose === 'cast' ? 10 : pose === 'strike' ? 6 : 2;
  for (let i = 0; i < petals; i++) {
    const a = t * 1.7 + (i / petals) * Math.PI * 2;
    const r = pose === 'cast' ? 6 + (i % 3) * 2 : 9;
    const px = ox + (pose === 'cast' ? hx2 - 4 : 12) + Math.cos(a) * r;
    const py = oy + (pose === 'cast' ? hy2 : 24) + Math.sin(a) * r * 0.6;
    if (f.get(Math.round(px), Math.round(py)) === EMPTY) f.plot(px, py, [INK.lilac, INK.frost, INK.rose, INK.paper][i % 4]);
  }
}

// ---------------------------------------------------------------- Bryn, in fine print

/**
 * Bryn Harrow, salt-barge hand: broad and short, a brass oilskin with a gold edge where the lantern
 * catches it, a sage knit cap, salt crusting her sleeves and hem. The barge hook is taller than she is,
 * its head curled back like a question. She draws it back on the windup, swings it out flat to strike,
 * holds it across her body on guard, and flings salt from her free hand to cast.
 */
export function paintBryn(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', blend?: PoseBlend): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];

  // Boots and trousers, planted wide; the front foot steps in on a strike.
  const wk = stride(pose, t);
  const [stepF] = mixPose({ idle: [0], walk: [wk * 3], strike: [-3], windup: [1] }, pose, blend);
  const step = Math.round(stepF);
  const back = Math.round(-wk * 3);
  f.poly([P(8, 44), P(13, 44), P(12 + step, 58), P(7 + step, 58)], INK.dust);
  f.poly([P(16, 44), P(21, 44), P(23 + back, 58), P(18 + back, 58)], INK.slate);
  f.rect(ox + 5 + step, oy + 58 - (wk > 0 ? 1 : 0), 8, 5, INK.slate);
  f.rect(ox + 17 + back, oy + 58 - (wk < 0 ? 1 : 0), 8, 5, INK.slate);
  f.line(ox + 5 + step, oy + 58, ox + 12 + step, oy + 58, INK.dust);

  // The oilskin: gold on the lit edge, brass across, dust on the far side, toggles down the front.
  const coat = (x: number): number => (x < ox + 8 ? INK.gold : x > ox + 21 ? INK.dust : INK.brass);
  const ch = Math.round(gust(t, 3) * 0.7);
  f.poly([P(9, 18), P(21, 18), P(24, 30), P(25 + ch, 47), P(5 + ch, 47), P(6, 30)], coat);
  f.line(ox + 15, oy + 20, ox + 15, oy + 46, INK.dust);
  for (const y of [24, 30, 36, 42]) f.plot(ox + 14, oy + y, INK.bone);
  // Salt dried white along the hem and cuffs.
  for (let i = 0; i < 20; i++) {
    const x = ox + 5 + i;
    if (hash(i, 3) > 0.45) f.plot(x, oy + 46 - (hash(i, 5) > 0.7 ? 1 : 0), INK.bone);
  }

  // Head: a broad bone face, rose cheeks, frost eyes looking toward the foes, and the knit cap.
  // His habit: he rolls his shoulders and settles his weight forward, as if the next one is his.
  const roll = pose === 'idle' && !blend ? habitK(t, 3, 10, 1.8) : 0;
  const lean = Math.round(mixPose({ idle: [-roll * 2], strike: [-2], windup: [1] }, pose, blend)[0]);
  f.ellipse(ox + 15 + lean, oy + 12, 4.5, 6, INK.bone);
  f.rect(ox + 12 + lean, oy + 12, 1, 2, INK.slate);
  f.rect(ox + 15 + lean, oy + 12, 1, 2, INK.slate);
  f.plot(ox + 12 + lean, oy + 15, INK.rose);
  f.plot(ox + 17 + lean, oy + 15, INK.rose);
  f.ellipse(ox + 15 + lean, oy + 6, 5.5, 4.5, (x) => (x > ox + 18 + lean ? INK.teal : INK.sage));
  f.rect(ox + 10 + lean, oy + 8, 11, 2, INK.teal);
  f.plot(ox + 15 + lean, oy + 1, INK.bone);
  f.plot(ox + 16 + lean, oy + 1, INK.bone);

  // The hook, by pose: the pole from base to head, then the curl of the hook.
  const hooks: Record<string, Array<[number, number]>> = {
    idle: [[3, 62], [3, -2], [2, -5], [0, -6], [-2, -5], [-3, -3], [-3, -1]],
    cast: [[3, 62], [3, -2], [2, -5], [0, -6], [-2, -5], [-3, -3], [-3, -1]],
    guard: [[1, 52], [26, 12], [28, 9], [28, 6], [26, 4], [24, 5]],
    windup: [[17, 50], [6, -4], [5, -7], [3, -8], [1, -7], [0, -5]],
    strike: [[16, 34], [-16, 30], [-19, 30], [-21, 32], [-21, 35], [-19, 37]],
  };
  // Every hook has seven points, so one pose eases into the next point by point.
  const flat = (pts: Array<[number, number]>): number[] => {
    const full = [...pts];
    while (full.length < 7) full.push(full[full.length - 1]);
    return full.flat();
  };
  const tables: Record<string, number[]> = {};
  for (const k of Object.keys(hooks)) tables[k] = flat(hooks[k]);
  const mixed = mixPose(tables, pose, blend);
  const hk: Array<[number, number]> = [];
  for (let i = 0; i < mixed.length; i += 2) hk.push([Math.round(mixed[i]), Math.round(mixed[i + 1])]);
  const [bx, by] = hk[0];
  const [tx, ty] = hk[1];
  const hx = ox + tx + (bx - tx) * 0.55;
  const hy = oy + ty + (by - ty) * 0.55;

  // Far arm: down at her side, or raised high to fling salt.
  if (pose === 'cast') {
    thick(f, ox + 21, oy + 21, ox + 25, oy + 7, coat);
    f.plot(ox + 25, oy + 6, INK.bone);
  } else {
    f.poly([P(21, 20), P(24, 20), P(26, 34), P(23, 34)], INK.dust);
    f.plot(ox + 24, oy + 35, INK.bone);
  }
  // Near arm to the pole.
  thick(f, ox + 9, oy + 21, hx, hy, coat);
  f.line(ox + bx, oy + by, ox + tx, oy + ty, INK.dust);
  f.line(ox + bx + 1, oy + by, ox + tx + 1, oy + ty, INK.brass);
  for (let i = 1; i + 1 < hk.length; i++) f.line(ox + hk[i][0], oy + hk[i][1], ox + hk[i + 1][0], oy + hk[i + 1][1], INK.bone);
  const [ex, ey] = hk[hk.length - 1];
  f.plot(ox + ex, oy + ey, INK.frost);
  f.plot(hx, hy, INK.bone);
  if (env.weapon === 'bryn1') {
    // Salt-iron: the hook crusted white, the crust glinting.
    for (let i = 1; i < hk.length; i++) {
      f.plot(ox + hk[i][0] + 1, oy + hk[i][1], INK.paper);
      if (Math.sin(t * 3 + i) > 0.6) f.plot(ox + hk[i][0], oy + hk[i][1] - 1, INK.frost);
    }
    for (let k = 0; k < 6; k++) f.plot(ox + bx + (tx - bx) * (k / 6) + 2, oy + by + (ty - by) * (k / 6), INK.paper);
  }

  f.outline(INK.ink);

  // Salt: a few grains drifting off her, a bright fan when she flings it.
  const grains = pose === 'cast' ? 16 : 5;
  for (let i = 0; i < grains; i++) {
    const life = (t * (pose === 'cast' ? 1.4 : 0.35) + i / grains) % 1;
    let x = ox + 6 + hash(i, 9) * 18;
    let y = oy + 20 + life * 40;
    if (pose === 'cast') {
      const a = -Math.PI * 0.9 + (i / grains) * Math.PI * 0.8;
      x = ox + 25 + Math.cos(a) * life * 16;
      y = oy + 6 + Math.sin(a) * life * 10 + life * life * 18;
    }
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.bone : INK.frost);
  }
  if (pose === 'strike') {
    for (let i = 0; i < 9; i++) {
      const x = ox - 18 + i * 3;
      const y = oy + 38 + Math.sin(i) * 1.5;
      if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 2 ? INK.frost : INK.bone);
    }
  }
}

// ---------------------------------------------------------------- Linnet, in fine print

/**
 * Linnet Crane, ink-clerk of Quire: the narrowest of the party, a long slate clerk's coat with a frost
 * edge, a bone collar, hair pinned up in a bun, gold spectacles. A ledger in the near hand and a quill
 * in the far one, fingertips black with ink. She draws the quill back on the windup, rules a line through
 * the air to strike, holds the ledger up as a shield on guard, and opens it high to cast, letters rising.
 */
export function paintLinnet(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', blend?: PoseBlend): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const wk = stride(pose, t);
  const sway = Math.round((pose === 'walk' ? wk * 2 : Math.sin(t * 1.5)) + gust(t, 4));

  // Small boots under a long hem, stepping out from under it when she walks.
  f.rect(ox + 6 + Math.round(wk * 2), oy + 66 - (wk > 0 ? 1 : 0), 4, 4, INK.slate);
  f.rect(ox + 12 - Math.round(wk * 2), oy + 66 - (wk < 0 ? 1 : 0), 4, 4, INK.slate);

  // The coat: a frost edge where the lantern finds it, slate across, panel on the far side.
  // The lit edge follows the coat's own left edge, two dots wide all the way down.
  const edgeL = (y: number): number => {
    const v = y - oy;
    return v < 36 ? ox + 7 - ((v - 20) / 16) * 2 : ox + 5 + ((v - 36) / 30) * (sway - 2);
  };
  const coat = (x: number, y: number): number => (x - edgeL(y) < 1 ? INK.frost : x > ox + 15 ? INK.panel : INK.slate);
  f.poly([P(7, 20), P(15, 20), P(17, 36), P(19 + sway, 66), P(3 + sway, 66), P(5, 36)], coat);
  f.line(ox + 11, oy + 24, ox + 11 + sway, oy + 65, INK.panel);
  f.line(ox + 5, oy + 36, ox + 17, oy + 36, INK.brass);
  // The ink-pot at her belt.
  f.rect(ox + 14, oy + 37, 3, 3, INK.frost);
  f.plot(ox + 15, oy + 38, INK.ink);
  // A narrow bone collar, open at the throat.
  f.line(ox + 8, oy + 19, ox + 11, oy + 23, INK.bone);
  f.line(ox + 14, oy + 19, ox + 11, oy + 23, INK.bone);

  // Head: hair pinned up in a dust bun with a brass pin, a bone face, gold spectacles.
  // Her habit: a quick look back over her shoulder, the way she came.
  const back = pose === 'idle' && !blend ? habitK(t, 4, 8, 1.1) : 0;
  const lean = Math.round(mixPose({ idle: [back * 2], strike: [-2], windup: [1] }, pose, blend)[0]);
  f.ellipse(ox + 12 + lean, oy + 9, 4.5, 6, INK.dust);
  f.ellipse(ox + 15 + lean, oy + 3, 2.5, 3, INK.dust);
  f.line(ox + 13 + lean, oy + 2, ox + 18 + lean, oy + 4, INK.brass);
  f.ellipse(ox + 11 + lean, oy + 12, 3.2, 5, INK.bone);
  f.plot(ox + 9 + lean, oy + 12, INK.gold);
  f.plot(ox + 12 + lean, oy + 12, INK.gold);
  f.plot(ox + 10 + lean, oy + 12, INK.brass);
  f.plot(ox + 11 + lean, oy + 16, INK.rose);

  // The ledger in the near hand: at her chest, up as a shield, or open high to cast.
  const books: Record<string, [number, number, number, number]> = {
    idle: [1, 27, 6, 8],
    windup: [2, 28, 6, 8],
    strike: [4, 30, 6, 8],
    guard: [-2, 18, 7, 14],
    cast: [-4, 10, 11, 7],
  };
  const [lx, ly, lw, lh] = mixPose(books, pose, blend).map(Math.round);
  thick(f, ox + 7, oy + 22, ox + lx + 2, oy + ly + 2, coat);
  f.rect(ox + lx, oy + ly, lw, lh, INK.bone);
  if (pose === 'cast') f.line(ox + lx + 5, oy + ly, ox + lx + 5, oy + ly + lh - 1, INK.plum);
  else f.line(ox + lx, oy + ly, ox + lx, oy + ly + lh - 1, INK.plum);
  for (let r = 2; r < lh - 1; r += 2) f.line(ox + lx + 2, oy + ly + r, ox + lx + lw - 2, oy + ly + r, INK.dust);

  // The quill in the far hand, by pose: [hand x, hand y, tip x, tip y].
  const quills: Record<string, [number, number, number, number]> = {
    idle: [17, 34, 21, 24],
    guard: [16, 30, 20, 21],
    windup: [20, 18, 24, 9],
    strike: [-2, 22, -9, 20],
    cast: [19, 10, 22, -1],
  };
  const [qx, qy, tx, ty] = mixPose(quills, pose, blend).map(Math.round);
  thick(f, ox + 15, oy + 22, ox + qx, oy + qy, coat);
  // The Registry Nib is a gold nib on a black quill.
  const nib = env.weapon === 'linnet1';
  f.line(ox + qx, oy + qy, ox + tx, oy + ty, nib ? INK.plum : INK.bone);
  f.plot(ox + tx, oy + ty, nib ? INK.gold : INK.paper);
  if (nib) f.plot(ox + tx + Math.sign(tx - qx), oy + ty + Math.sign(ty - qy), INK.gold);
  // Fingertips black with ink.
  f.plot(ox + qx, oy + qy, INK.plum);
  f.plot(ox + lx + 2, oy + ly + 2, INK.plum);

  f.outline(INK.ink);

  // A ruled line of ink drawn through the air on the strike.
  if (pose === 'strike') {
    for (let i = 0; i < 16; i++) f.plot(ox + tx - i * 1.5, oy + ty + 1, i % 2 ? INK.plum : INK.bone);
  }
  // Letters lifting off the open ledger as she casts, a slow drip from the quill otherwise.
  if (pose === 'cast') {
    for (let i = 0; i < 14; i++) {
      const life = (t * 0.9 + i / 14) % 1;
      const x = ox + lx + 1 + (i % 5) * 2 + Math.sin(t * 2 + i) * 2;
      const y = oy + ly - 2 - life * 16;
      if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, life > 0.6 ? INK.dust : INK.plum);
    }
  } else {
    const drip = (t * 0.8) % 1;
    const y = oy + ty + 2 + drip * 10;
    if (pose === 'idle' && f.get(ox + tx, Math.round(y)) === EMPTY) f.plot(ox + tx, y, INK.plum);
  }
}

// ---------------------------------------------------------------- the people of Vell, in fine print

export interface FolkStyle {
  coat: number;
  trim: number;
  head: 'hood' | 'cap' | 'bun' | 'bare' | 'shawl';
  hair?: number;
  apron?: number;
  prop?: 'lamps' | 'shade' | 'loaf' | 'pot' | 'pole' | 'none';
  /** Unmade to the face: 'blank' takes every feature, 'mouth' leaves the mouth talking. */
  smooth?: 'blank' | 'mouth';
  /** Skin other than bone: the Nameburnt's charcoal. */
  skin?: number;
  /** A gardener of the Glass Orchard: how far the glass has come up the arms, 0 none to 1 the shoulder. */
  glass?: number;
  /** A scribe of Quire: how far the ink has come up the arms, the same way. */
  inked?: number;
  /** The Bellwold: wax in the ears. */
  wax?: boolean;
}

/**
 * Anyone in Vell, on a 12x16-cell plate (24x64 dots): boots, a long coat with a lit edge, an optional
 * apron, a head by style, and something carried. Faces turn to the left, like the party's.
 */
export function paintFolk(f: Fine, cellX: number, cellY: number, t: number, st: FolkStyle): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const sway = Math.round(Math.sin(t * 1.4 + cellX) * 0.8 + gust(t, cellX));

  f.rect(ox + 7, oy + 58, 4, 5, INK.slate);
  f.rect(ox + 13, oy + 58, 4, 5, INK.slate);

  const edge = (y: number): number => ox + 7 - ((y - oy - 20) / 37) * 3;
  const coat = (x: number, y: number): number => (x - edge(y) < 1 ? st.trim : x > ox + 17 ? INK.slate : st.coat);
  f.poly([P(7, 20), P(17, 20), P(19, 40), P(20 + sway, 57), P(4 + sway, 57), P(5, 40)], coat);
  if (st.apron !== undefined) {
    f.poly([P(8, 30), P(16, 30), P(17, 55), P(7, 55)], st.apron);
    f.line(ox + 8, oy + 30, ox + 16, oy + 30, INK.dust);
  }
  f.line(ox + 6, oy + 36, ox + 18, oy + 36, INK.dust);

  // Arms, and what the hands hold.
  const hold = st.prop === 'shade' || st.prop === 'loaf' || st.prop === 'pot';
  const [nhx, nhy] = hold ? [8, 30] : [5, 41];
  thick(f, ox + 7, oy + 22, ox + nhx, oy + nhy, coat, 2);
  f.poly([P(16, 21), P(19, 21), P(21, 38), P(18, 38)], INK.slate);
  f.plot(ox + nhx, oy + nhy + 1, INK.bone);
  f.plot(ox + 20, oy + 39, INK.bone);
  if (st.glass || st.inked) {
    // Glass (or ink) from the fingertips up as far as it has come: frost and light through it, or black with a plum sheen.
    const g = Math.min(1, st.glass ?? st.inked ?? 0);
    const pane = st.glass
      ? (x: number, y: number): number => ((x + y + Math.floor(t * 3)) % 5 === 0 ? INK.paper : (x + y) % 3 === 0 ? INK.lilac : INK.frost)
      : (x: number, y: number): number => ((x + y) % 4 === 0 ? INK.plum : INK.ink);
    thick(f, ox + nhx + (7 - nhx) * g, oy + nhy + (22 - nhy) * g, ox + nhx, oy + nhy + 2, pane, 2);
    thick(f, ox + 20 - 2 * g, oy + 40 - 18 * g, ox + 20, oy + 40, pane, 2);
  }
  if (st.prop === 'lamps') {
    for (const [lx, ly] of [[2, 42], [18, 40]] as Array<[number, number]>) {
      f.rect(ox + lx, oy + ly, 4, 6, INK.brass);
      f.rect(ox + lx + 1, oy + ly + 1, 2, 4, INK.ember);
    }
  } else if (st.prop === 'shade') {
    f.rect(ox + 3, oy + 26, 8, 8, INK.brass);
    f.line(ox + 4, oy + 28, ox + 9, oy + 28, INK.gold);
    f.line(ox + 4, oy + 31, ox + 7, oy + 31, INK.gold);
    f.line(ox + 11, oy + 30, ox + 14, oy + 27, INK.bone);
  } else if (st.prop === 'loaf') {
    f.ellipse(ox + 6, oy + 30, 3.5, 2.5, INK.brass);
    f.line(ox + 4, oy + 30, ox + 8, oy + 30, INK.gold);
  } else if (st.prop === 'pot') {
    // An ash-pot held to the chest in both arms, its lid on.
    f.ellipse(ox + 11, oy + 32, 4.5, 5, INK.brass);
    f.line(ox + 7, oy + 31, ox + 15, oy + 31, INK.ember);
    f.rect(ox + 8, oy + 26, 7, 2, INK.dust);
    f.plot(ox + 11, oy + 25, INK.dust);
    thick(f, ox + 17, oy + 22, ox + 14, oy + 32, coat, 2);
  } else if (st.prop === 'pole') {
    f.line(ox + 1, oy + 62, ox + 9, oy - 6, INK.brass);
  }

  // Head.
  const hair = st.hair ?? INK.dust;
  if (st.head === 'hood' || st.head === 'shawl') {
    f.ellipse(ox + 12, oy + 11, 5.5, 9, (x) => (x < ox + 9 ? st.trim : x > ox + 15 ? INK.slate : st.coat));
    f.ellipse(ox + 11.5, oy + 13, 3, 5, st.head === 'hood' ? INK.ink : INK.bone);
  } else {
    f.ellipse(ox + 12, oy + 12, 3.6, 5.5, st.skin ?? INK.bone);
    if (st.head === 'cap') f.ellipse(ox + 12, oy + 7, 4.6, 3, hair);
    if (st.head === 'bun') {
      f.ellipse(ox + 13, oy + 9, 4.2, 4.5, hair);
      f.ellipse(ox + 12, oy + 13, 3.2, 4.5, st.skin ?? INK.bone);
      f.ellipse(ox + 16, oy + 4, 2.2, 2.5, hair);
    }
  }
  if (st.wax) {
    // Wax in both ears, bone-white, a plug each side of the head.
    f.rect(ox + 7, oy + 11, 2, 2, INK.bone);
    f.rect(ox + 16, oy + 11, 2, 2, INK.bone);
  }
  const lit = st.head === 'hood';
  if (!st.smooth) {
    // Charcoal skin takes ember eyes: the last of the fire they burned their names in.
    const eye = lit ? INK.gold : st.skin !== undefined ? INK.ember : INK.slate;
    f.plot(ox + 10, oy + 12, eye);
    f.plot(ox + 13, oy + 12, eye);
    if (!lit) f.line(ox + 11, oy + 16, ox + 12, oy + 16, INK.rose);
  } else if (st.smooth === 'mouth') {
    f.line(ox + 11, oy + 16, ox + 12, oy + 16, INK.ember);
  }
  f.outline(INK.ink);
}

/**
 * A face at close-up scale, coming apart from the name inward: brows, eyes, nose and mouth go dot by
 * dot as level runs from 0 to 1, until only smooth bone is left. Centred on (cx, cy) in dots.
 */
export function paintCloseFace(f: Fine, cx: number, cy: number, t: number, level: number): void {
  const k = 1.55;
  const keep = (x: number, y: number): boolean => hash(x * 3, y * 5) > level * 1.1;
  // Hair, the face lit from the left, an ear.
  f.ellipse(cx + 1, cy - 25 * k, 18 * k, 12 * k, INK.slate);
  f.ellipse(cx, cy, 15 * k, 26 * k, (x) => (x > cx + 9 * k ? INK.dust : INK.bone));
  f.ellipse(cx - 15.5 * k, cy + 2 * k, 2 * k, 5 * k, INK.bone);
  const feature = (x: number, y: number, ink: number): void => {
    if (keep(Math.round(x), Math.round(y))) f.plot(x, y, ink);
  };
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 6 * k;
    // Brows, then eyes with a glint.
    for (let dx = -4; dx <= 4; dx++) feature(ex + dx, cy - 10 * k + Math.abs(dx) * 0.3, INK.slate);
    for (let dx = -3; dx <= 3; dx++) for (let dy = -1; dy <= 1; dy++) feature(ex + dx, cy - 4 * k + dy, dx === -1 && dy === -1 ? INK.bone : Math.abs(dx) === 3 ? INK.dust : INK.ink);
  }
  for (let dy = -3; dy <= 9; dy++) feature(cx - 1 + dy * 0.15, cy + dy, INK.dust);
  feature(cx - 3, cy + 6 * k, INK.dust);
  feature(cx + 2, cy + 6 * k, INK.dust);
  for (let dx = -7; dx <= 7; dx++) {
    feature(cx + dx, cy + 14 * k + (Math.abs(dx) > 5 ? -1 : 0), INK.rose);
    if (Math.abs(dx) < 5) feature(cx + dx, cy + 14 * k + 1, INK.plum);
  }
  if (level > 0.2) {
    // The skin smoothing over: pale dust lifting off the edge.
    for (let i = 0; i < 40 * level; i++) {
      const a = hash(i, 7) * Math.PI * 2;
      const r = 1 + ((t * 0.4 + hash(i, 3)) % 1) * 0.4;
      f.plot(cx + Math.cos(a) * 16 * k * r, cy + Math.sin(a) * 27 * k * r, INK.dust);
    }
  }
  f.outline(INK.ink);
}

// ---------------------------------------------------------------- the Hollow Sentry, in fine print

/**
 * A bell-headed automaton that never touches the ground. The bell swings on its neck, the slit eye
 * burns ember (bone when struck), and its shadow sits a cell below the hover.
 */
export function paintSentry(f: Fine, cellX: number, cellY: number, t: number, hurt: boolean, pose: FinePose = 'idle', ringer = false): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  // The bell swings hard before Toll.
  const swing = Math.sin(t * (pose === 'cast' ? 5 : 1.6) + cellX) * (pose === 'cast' ? 4.5 : 1.6);
  const sx = (y: number): number => (swing * (20 - y)) / 20; // the bell pivots at its neck

  // Bell: dome and flared lip, gold where the light rakes it.
  for (let y = 1; y <= 18; y++) {
    const half = y < 9 ? Math.sqrt(Math.max(0, 1 - ((9 - y) / 8) ** 2)) * 7 : 7 + ((y - 9) / 9) * 3.5;
    const cx = ox + 13 + sx(y);
    for (let x = Math.ceil(cx - half); x <= Math.floor(cx + half); x++) {
      const u = (x - (cx - half)) / (2 * half);
      f.plot(x, oy + y, u < 0.22 ? INK.gold : u > 0.78 ? INK.dust : INK.brass);
    }
  }
  f.line(ox + 2 + sx(18), oy + 18, ox + 24 + sx(18), oy + 18, INK.gold);
  f.line(ox + 6 + sx(6), oy + 6, ox + 20 + sx(6), oy + 6, INK.dust);
  // The slit eye: an ink slot exactly one print row tall, so the ember burns at full strength.
  // The slit eye brightens before Strike.
  // Tollen's eye is warm, not ember: whoever is in there is still looking out.
  const eye = hurt || pose === 'strike' ? INK.bone : pose === 'windup' || ringer ? INK.gold : INK.ember;
  const ex = ox + 8 + Math.round(sx(10) / 2) * 2;
  f.rect(ex, oy + 8, 10, 4, INK.ink);
  f.rect(ex + 1, oy + 9, 8, 2, eye);
  // Clapper and neck.
  f.ellipse(ox + 13 + sx(20) , oy + 20, 1.5, 1.5, INK.ink);
  f.rect(ox + 12, oy + 21, 3, 7, INK.brass);
  f.line(ox + 12, oy + 21, ox + 12, oy + 27, INK.gold);

  // Body: a dust urn lit from the upper left, slate on the far side, a brass band with gold rivets.
  const shell = (x: number, y: number): number => (x < ox + 7 && y < oy + 40 ? INK.lilac : x > ox + 18 || y > oy + 45 ? INK.slate : INK.dust);
  f.ellipse(ox + 13, oy + 38, 10, 10, shell);
  f.poly([[ox + 5, oy + 42], [ox + 21, oy + 42], [ox + 13, oy + 53]], shell);
  f.line(ox + 3, oy + 37, ox + 23, oy + 37, INK.brass);
  f.line(ox + 3, oy + 38, ox + 23, oy + 38, INK.brass);
  for (let x = ox + 5; x <= ox + 21; x += 4) f.plot(x, oy + 37, INK.gold);
  f.line(ox + 13, oy + 29, ox + 13, oy + 35, INK.slate);
  f.line(ox + 13, oy + 40, ox + 13, oy + 50, INK.slate);

  if (ringer) {
    // A ringer's scarf, still knotted where his neck was, the ends lifting in whatever wind there is.
    const lift = gust(t, 7) * 2;
    f.rect(ox + 9, oy + 25, 9, 3, INK.ember);
    f.line(ox + 9, oy + 25, ox + 17, oy + 25, INK.rose);
    for (let i = 0; i < 9; i++) f.plot(ox + 18 + i, oy + 26 + i * 0.6 - lift * (i / 9), i % 3 ? INK.ember : INK.plum);
    for (let i = 0; i < 7; i++) f.plot(ox + 19 + i, oy + 28 + i * 0.7 - lift * (i / 7), INK.plum);
  }
  f.outline(INK.ink);

  // Its shadow, a cell below the hover: a soft pool on the water, wider when the bell is still.
  const w = 6 - Math.abs(swing);
  for (let x = Math.round(ox + 13 - w); x <= Math.round(ox + 13 + w); x++) {
    if ((x + Math.floor(t * 4)) % 2 === 0) f.plot(x, oy + 57, INK.dust);
  }
}

// ---------------------------------------------------------------- the Choir Warden, in fine print

/**
 * A veiled cantor: a tall mitre, a veil over everything but the mouth (it is a mouth, not a speaker),
 * nine rows of veil falling and replaced, and a gold censer on a chain that rises before Hush.
 */
export function paintWarden(f: Fine, cellX: number, cellY: number, t: number, raised: boolean, hurt: boolean, shears = false): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const robe = (x: number): number => (x < ox + 6 ? INK.lilac : x > ox + 20 ? INK.slate : INK.dust);

  // Mitre, trimmed in gold.
  f.poly([P(13, 0), P(19, 14), P(7, 14)], (x) => (x < ox + 11 ? INK.lilac : x > ox + 15 ? INK.slate : INK.dust));
  f.line(ox + 13, oy + 2, ox + 13, oy + 12, INK.gold);
  f.line(ox + 7, oy + 14, ox + 19, oy + 14, INK.gold);

  // The veiled face: ember eyes through the veil, an open mouth beneath it.
  // Flat slate, so each eye's cell holds just two inks and the ember survives the print.
  f.ellipse(ox + 13, oy + 21, 6, 7, INK.slate);
  f.line(ox + 8, oy + 16, ox + 8, oy + 26, INK.dust);
  f.line(ox + 18, oy + 16, ox + 18, oy + 26, INK.dust);
  const eye = hurt ? INK.bone : INK.ember;
  f.rect(ox + 10, oy + 18, 2, 2, eye);
  f.rect(ox + 15, oy + 18, 2, 2, eye);
  f.ellipse(ox + 13, oy + 24, 2, 2.6, INK.ink);
  f.plot(ox + 13, oy + 25, INK.plum);

  // Robe, with two folds and a bone hem.
  const rw = Math.round(gust(t, 5) * 0.8);
  f.poly([P(6, 27), P(20, 27), P(23, 42), P(22 + rw, 80), P(4 + rw, 80), P(3, 42)], robe);
  f.line(ox + 9, oy + 34, ox + 8, oy + 78, INK.slate);
  f.line(ox + 17, oy + 34, ox + 18, oy + 78, INK.slate);
  f.line(ox + 4, oy + 80, ox + 22, oy + 80, INK.bone);

  // Hands folded at the chain.
  f.rect(ox + 11, oy + 42, 5, 3, INK.bone);

  // Nine rows of veil falling down the robe, each replaced as it reaches the hem.
  for (let i = 0; i < 9; i++) {
    const y = oy + 30 + ((i * 6 + Math.floor(t * 16)) % 48);
    const x = ox + 6 + ((i * 5) % 14);
    f.plot(x, y, INK.plum);
    f.plot(x, y + 1, INK.plum);
  }

  if (shears) {
    // The Pruner: no censer. Long glass shears held in the folded hands, the blades down along the robe toward the
    // company, open a little at rest and wide before it cuts; glass cuttings falling off them.
    const open = raised ? 0.55 : 0.12 + Math.sin(t * 1.4) * 0.05;
    const hx = ox + 13;
    const hy = oy + 44;
    for (const side of [-1, 1]) {
      const a = 0.9 + side * open;
      const ex = hx + Math.cos(a) * 34;
      const ey = hy + Math.sin(a) * 34;
      thick(f, hx, hy, ex, ey, (x, y) => ((x + y + Math.floor(t * 4)) % 6 === 0 ? INK.paper : side < 0 ? INK.frost : INK.lilac), 2);
      // The handle's loop, back toward the hands.
      f.ellipse(hx - Math.cos(a) * 5, hy - Math.sin(a) * 5, 2.4, 2.4, INK.brass);
    }
    f.ellipse(hx, hy, 1.6, 1.6, INK.gold);
    for (let i = 0; i < 4; i++) {
      const life = (t * 0.4 + i / 4) % 1;
      const x = hx + 22 + i * 3;
      const y = hy + 22 + life * 30;
      if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 2 ? INK.frost : INK.paper);
    }
    f.outline(INK.ink);
    return;
  }

  // The censer on its chain: it swings at rest and rises before Hush.
  const sw = Math.round(Math.sin(t * 1.2) * 2);
  const cy = raised ? 70 : 85;
  f.line(ox + 13, oy + 45, ox + 13 + sw, oy + cy - 3, INK.brass);

  f.outline(INK.ink);

  f.ellipse(ox + 13 + sw, oy + cy, 3, 2.6, (x) => (x < ox + 13 + sw ? INK.gold : INK.brass));
  f.plot(ox + 13 + sw, oy + cy, Math.sin(t * 6) > 0 ? INK.ember : INK.gold);
  for (let i = 0; i < 5; i++) {
    const life = (t * 0.5 + i / 5) % 1;
    const x = ox + 13 + sw + Math.sin(t * 1.5 + i * 1.7) * (1 + life * 2);
    const y = oy + cy - 4 - life * 14;
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, INK.lilac);
  }
}

// ---------------------------------------------------------------- Vespera, the Veil, in fine print

/**
 * A woman-shaped absence. A bone mask under a gold circlet, a plum veil split by lilac seams, and inside
 * the veil a dark figure-shaped hollow with the last stars of Vell in it. Veil Rend's gold blade stands at
 * her side, and scraps of veil come away and fall.
 */
export function paintVespera(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle'): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];

  // The veil.
  const veil = (x: number): number => (x < ox + 6 ? INK.lilac : x > ox + 26 ? INK.slate : INK.plum);
  const vw = Math.round(gust(t, 6) * 1.4);
  f.poly([P(10, 16), P(22, 16), P(28, 40), P(30 + vw, 100), P(2 + vw, 100), P(4, 40)], veil);
  for (let y = oy + 24; y < oy + 100; y++) {
    const k = (y - oy) * 0.18 + t * 0.6;
    // The seams burn bone before Refrain, as the veil drops.
    const seam = pose === 'cast' ? INK.bone : INK.lilac;
    f.plot(ox + 7 + Math.round(Math.sin(k) * 1.2), y, seam);
    f.plot(ox + 25 + Math.round(Math.sin(k + 1.4) * 1.2), y, seam);
  }
  // A ragged hem, coming apart.
  for (let x = ox + 2; x <= ox + 30; x++) {
    if (hash(x, Math.floor(t * 2)) > 0.55) f.plot(x, oy + 101, INK.plum);
  }

  // The absence: a figure-shaped hollow, with stars.
  f.ellipse(ox + 16, oy + 30, 3, 4.5, INK.ink);
  f.poly([P(13, 35), P(19, 35), P(22, 60), P(20, 92), P(12, 92), P(10, 60)], INK.ink);
  for (let i = 0; i < 9; i++) {
    const x = ox + 12 + Math.floor(hash(i, 41) * 9);
    const y = oy + 32 + Math.floor(hash(i, 43) * 56);
    if (Math.sin(t * 2 + i * 1.9) > -0.2) f.plot(x, y, i % 3 ? INK.dust : INK.bone);
  }

  // Head, mask and circlet.
  f.ellipse(ox + 16, oy + 9, 5, 8, (x) => (x < ox + 13 ? INK.lilac : INK.plum));
  f.ellipse(ox + 16, oy + 11, 3.2, 5, INK.bone);
  const holes = pose === 'cast' ? INK.ember : INK.ink;
  f.rect(ox + 14, oy + 10, 1, 2, holes);
  f.rect(ox + 18, oy + 10, 1, 2, holes);
  f.line(ox + 15, oy + 15, ox + 17, oy + 15, INK.dust);
  f.line(ox + 10, oy + 20, ox + 22, oy + 20, INK.gold);
  f.plot(ox + 16, oy + 19, INK.gold);

  // Veil Rend: a gold blade at her side, gathered high before the cut, then swept low across.
  const blades: Record<string, [number, number, number, number]> = {
    windup: [30, 34, 40, 2],
    strike: [6, 40, 42, 66], // cuts down and across, toward the party on her right
  };
  const bl = blades[pose];
  if (bl) {
    thick(f, ox + bl[0], oy + bl[1], ox + bl[2], oy + bl[3], INK.gold, 2);
    f.line(ox + bl[0], oy + bl[1] + 1, ox + bl[2], oy + bl[3] + 1, INK.brass);
    f.plot(ox + bl[2], oy + bl[3], INK.bone);
  } else {
    f.line(ox + 34, oy + 27, ox + 34, oy + 52, INK.gold);
    f.line(ox + 33, oy + 30, ox + 33, oy + 50, INK.brass);
    f.plot(ox + 34, oy + 26, INK.bone);
  }

  f.outline(INK.ink);

  // Scraps of veil drifting down and away.
  for (let i = 0; i < 12; i++) {
    const life = (t * 0.35 + hash(i, 7)) % 1;
    const x = ox + 2 + Math.floor(hash(i, 3) * 30) + Math.sin(t + i) * 2;
    const y = oy + 30 + life * 74;
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 2 ? INK.dust : INK.lilac);
  }
}

// ---------------------------------------------------------------- Vespera, the Choir, in fine print

/**
 * Three silhouettes fanned wide from one body, three bone masks on long throats, and a hole where the
 * head was, with one ember burning in it. When the Choir draws breath, dust lifts off the hem.
 */
export function paintChoir(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle'): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const breathe = Math.sin(t * 1.4);
  // It fans wide to draw breath and cast; the masks crane forward to strike.
  const fan = Math.round(breathe * 1.5) + (pose === 'cast' ? 4 : 0);
  const crane = pose === 'windup' || pose === 'strike' ? -3 : 0;

  const body = (x: number): number => (x < ox + 4 ? INK.lilac : x > ox + 34 ? INK.slate : INK.plum);
  f.poly([P(11, 20), P(27, 20), P(34 + fan, 32), P(38 + fan, 70), P(30, 100), P(8, 100), P(0 - fan, 70), P(4 - fan, 32)], body);
  f.line(ox + 8, oy + 36, ox + 8, oy + 96, INK.lilac);
  f.line(ox + 30, oy + 36, ox + 30, oy + 96, INK.lilac);
  f.line(ox + 19, oy + 44, ox + 19, oy + 98, INK.slate);

  // Three throats rising out of the shoulders, fanned, each ending in a bone mask.
  const heads: Array<[number, number, number]> = [
    [7 - fan + crane, 13, 13],
    [19 + crane, 9, 19],
    [31 + fan + crane, 13, 25],
  ];
  for (const [hx, hy, base] of heads) {
    for (let w = -1; w <= 1; w++) f.line(ox + hx + w, oy + hy + 4, ox + base + w, oy + 22, INK.plum);
    f.ellipse(ox + hx, oy + hy, 3, 4.5, INK.bone);
    f.rect(ox + hx - 2, oy + hy - 1, 1, 2, INK.ink);
    f.rect(ox + hx + 1, oy + hy - 1, 1, 2, INK.ink);
    f.line(ox + hx - 1, oy + hy + 2, ox + hx + 1, oy + hy + 2, INK.plum);
  }

  // The hole where the head was: an open dark in the breast, one ember burning in it.
  f.ellipse(ox + 19, oy + 33, 4, 6, INK.ink);

  f.outline(INK.ink);

  const glow = Math.sin(t * 5);
  f.plot(ox + 19, oy + 33, glow > -0.3 ? INK.ember : INK.gold);
  f.plot(ox + 19, oy + 34, INK.ember);
  if (pose === 'cast') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 2;
      const x = ox + 19 + Math.cos(a) * 6;
      const y = oy + 33 + Math.sin(a) * 8;
      if (f.get(Math.round(x), Math.round(y)) !== INK.ink) f.plot(x, y, i % 2 ? INK.ember : INK.rose);
    }
  }
  if (glow > 0.4) {
    f.plot(ox + 19, oy + 32, INK.gold);
    f.plot(ox + 18, oy + 33, INK.rose);
    f.plot(ox + 20, oy + 33, INK.rose);
  }

  // Dust lifting off the hem with each breath.
  for (let i = 0; i < 14; i++) {
    const life = (t * 0.6 + hash(i, 9)) % 1;
    const x = ox + 2 + Math.floor(hash(i, 5) * 34);
    const y = oy + 100 - life * (breathe > 0 ? 22 : 10);
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.dust : INK.lilac);
  }
}

// ---------------------------------------------------------------- Vespera, turning

const seg = (k: number, a: number, b: number): number => Math.max(0, Math.min(1, (k - a) / (b - a)));
const smooth = (v: number): number => v * v * (3 - 2 * v);

/**
 * Vespera, the Veil, turning into Vespera, the Choir, at any point k from 0 (the Veil) to 1 (the Choir).
 * The seams burn bone; the veil splits down them and falls in three panels; the mask cracks and drops
 * away; the hollow inside her widens into the Choir's body as its stars go out; three throats rise out
 * of the shoulders one after another, each growing a mask that turns, last, to look at you. Drawn at
 * the Veil's place; the Choir's own painter stands four cells to the left, and k = 1 matches it.
 */
export function paintVesperaTurn(f: Fine, cellX: number, cellY: number, t: number, k: number): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const burn = seg(k, 0, 0.14);
  const drop = smooth(seg(k, 0.12, 0.46));
  const crack = seg(k, 0.3, 0.42);
  const fall = smooth(seg(k, 0.4, 0.56));
  const grow = smooth(seg(k, 0.36, 0.86));
  const hole = smooth(seg(k, 0.42, 0.62));
  const necks = [smooth(seg(k, 0.5, 0.7)), smooth(seg(k, 0.6, 0.8)), smooth(seg(k, 0.7, 0.9))];
  const turn = seg(k, 0.86, 1);
  const shudder = burn > 0 && drop < 1 ? Math.round(Math.sin(t * 40) * (1 - drop)) : 0;
  const lerp = (a: number, b: number, v: number): number => a + (b - a) * v;

  // The body: the narrow hollow inside the veil widening into the Choir's fanned shape.
  const from: Array<[number, number]> = [[13, 22], [19, 22], [21, 34], [22, 60], [20, 96], [12, 96], [10, 60], [11, 34]];
  const to: Array<[number, number]> = [[3, 20], [19, 20], [26, 32], [30, 70], [22, 100], [0, 100], [-8, 70], [-4, 32]];
  const pts = from.map(([x, y], i) => [ox + lerp(x, to[i][0], grow), oy + lerp(y, to[i][1], grow)] as [number, number]);
  // Dot by dot the absence fills with the Choir's cloth; the stars in it go out.
  // The cloth rises from the hem with a ragged front, filling the absence from the bottom up.
  const front = oy + 104 - ((grow - 0.15) / 0.75) * 104;
  f.poly(pts, (x, y) => (y > front + hash(x * 3, y * 5) * 10 - 5 ? (x < ox - 4 ? INK.lilac : x > ox + 26 ? INK.slate : INK.plum) : INK.ink));
  // While she is mostly absence, a faint lilac edge keeps her shape against the dark.
  if (grow < 0.7) {
    const rim = grow < 0.35 ? INK.lilac : INK.dust;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      if (ay < front || by < front) f.line(Math.round(ax), Math.round(ay), Math.round(bx), Math.round(by), rim);
    }
  }
  for (let i = 0; i < 9; i++) {
    if (hash(i, 77) < grow * 1.4) continue;
    const x = ox + 12 + Math.floor(hash(i, 41) * 9);
    const y = oy + 32 + Math.floor(hash(i, 43) * 56);
    if (Math.sin(t * 2 + i * 1.9) > -0.2) f.plot(x, y, i % 3 ? INK.dust : INK.bone);
  }
  if (grow > 0.8) {
    f.line(ox, oy + 36, ox, oy + 96, INK.lilac);
    f.line(ox + 22, oy + 36, ox + 22, oy + 96, INK.lilac);
    f.line(ox + 11, oy + 44, ox + 11, oy + 98, INK.slate);
  }

  // The veil, in three panels split at the seams, falling and swinging apart.
  if (drop < 1) {
    const top = 16 + drop * 84;
    const panels: Array<[number, number, number, number]> = [
      [2, 7, -1, INK.lilac],
      [7, 25, 0, INK.plum],
      [25, 30, 1, INK.slate],
    ];
    for (const [x0, x1, side, ink] of panels) {
      const sway = side * drop * 6 + shudder;
      const fallFast = side === 0 ? 1.15 : 0.9;
      const y0 = oy + Math.min(100, 16 + (top - 16) * fallFast);
      if (y0 >= oy + 100) continue;
      const w0 = x0 + (side === 0 ? 3 : 0);
      const w1 = x1 - (side === 0 ? 3 : 0);
      f.poly([[ox + w0 + sway * 0.3, y0], [ox + w1 + sway * 0.3, y0], [ox + x1 + sway, oy + 100], [ox + x0 + sway, oy + 100]], ink);
    }
    // The seams: lilac, then burning bone, splitting.
    const seam = burn >= 1 ? INK.bone : burn > 0.4 ? INK.dust : INK.lilac;
    for (let y = oy + Math.round(top) + 4; y < oy + 100; y++) {
      const kk = (y - oy) * 0.18 + t * 0.6;
      f.plot(ox + 7 - drop * 2 + Math.round(Math.sin(kk) * 1.2), y, seam);
      f.plot(ox + 25 + drop * 2 + Math.round(Math.sin(kk + 1.4) * 1.2), y, seam);
    }
  }
  // The fallen veil, pooled at her feet.
  if (drop > 0) {
    for (let x = ox - 4; x <= ox + 34; x++) {
      const hh = Math.round(drop * (2 + hash(x, 3) * 3) * (1 - turn * 0.6));
      for (let y = 0; y < hh; y++) f.plot(x, oy + 100 - y, y === hh - 1 ? INK.lilac : INK.plum);
    }
  }

  // The head and mask: cracking, then dropping away into the dark.
  if (fall < 1) {
    const my = fall * 60;
    f.ellipse(ox + 16, oy + 9 + my, 5, 8, (x) => (x < ox + 13 ? INK.lilac : INK.plum));
    f.ellipse(ox + 16, oy + 11 + my, 3.2, 5, INK.bone);
    f.rect(ox + 14, oy + 10 + my, 1, 2, burn > 0.5 ? INK.ember : INK.ink);
    f.rect(ox + 18, oy + 10 + my, 1, 2, burn > 0.5 ? INK.ember : INK.ink);
    if (crack > 0) f.line(ox + 13, oy + 7 + my, ox + 13 + Math.round(crack * 6), oy + 15 + my, INK.ink);
    f.line(ox + 10, oy + 20 + my * 1.2, ox + 22, oy + 20 + my * 1.2, INK.gold);
  }

  // The hole in the breast where the head was, opening, an ember kindling in it.
  const cx = ox + lerp(16, 11, grow);
  if (hole > 0) f.ellipse(cx, oy + 33, 4 * hole, 6 * hole, INK.ink);

  // Three throats rising, one after another, each growing a mask; last of all the masks turn.
  const fan = Math.round(Math.sin(t * 1.4) * 1.5 * turn);
  const heads: Array<[number, number, number]> = [
    [11, 9, 11],
    [-1 - fan, 13, 5],
    [23 + fan, 13, 17],
  ];
  heads.forEach(([hx, hy, base], i) => {
    const p = necks[i];
    if (p <= 0) return;
    const bx = ox + base;
    const by = oy + 22;
    const x = bx + (ox + hx - bx) * p;
    const y = by + (oy + hy - by) * p;
    for (let w = -1; w <= 1; w++) f.line(bx + w, by, x + w, y + 4 * p, INK.plum);
    if (p > 0.5) {
      const r = (p - 0.5) * 2;
      f.ellipse(x, y, 3 * r, 4.5 * r, INK.bone);
      // The masks come up facing away, and turn.
      const look = i === 0 ? turn : seg(turn, i * 0.2, 0.6 + i * 0.2);
      if (look > 0.5) {
        f.rect(x - 2, y - 1, 1, 2, INK.ink);
        f.rect(x + 1, y - 1, 1, 2, INK.ink);
        f.line(x - 1, y + 2, x + 1, y + 2, INK.plum);
      } else if (r > 0.6) f.line(x - 2, y, x + 2, y, INK.dust);
    }
  });

  f.outline(INK.ink);

  if (hole > 0.3) {
    const glow = Math.sin(t * 5);
    f.plot(cx, oy + 33, glow > -0.3 ? INK.ember : INK.gold);
    if (hole > 0.8) f.plot(cx, oy + 34, INK.ember);
  }
  // The veil coming away in scraps; then, at the end, the Choir's dust lifting off the hem.
  const scraps = Math.round(10 + drop * (1 - turn) * 30);
  for (let i = 0; i < scraps; i++) {
    const life = (t * 0.5 + hash(i, 7)) % 1;
    const x = ox + Math.floor(hash(i, 3) * 34) - 2 + Math.sin(t + i) * 3;
    const y = oy + 20 + life * 82;
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 2 ? INK.dust : INK.lilac);
  }
  if (turn > 0) {
    for (let i = 0; i < 14; i++) {
      const life = (t * 0.6 + hash(i, 9)) % 1;
      const x = ox - 6 + Math.floor(hash(i, 5) * 34);
      const y = oy + 100 - life * 22 * turn;
      if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.dust : INK.lilac);
    }
  }
}

// ---------------------------------------------------------------- Echo, in fine print

/** A borrowed voice: a small veiled shape whose veil is cut to a fringe that never stops moving. */
export function paintEcho(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle'): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];

  f.poly([P(4, 11), P(12, 11), P(14, 36), P(2, 36)], (x) => (x < ox + 5 ? INK.lilac : x > ox + 12 ? INK.slate : INK.plum));
  f.ellipse(ox + 8, oy + 6, 3.5, 5.5, (x) => (x < ox + 6 ? INK.lilac : INK.plum));
  f.ellipse(ox + 8, oy + 8, 2, 3, INK.ink);
  f.plot(ox + 7, oy + 8, INK.dust);
  f.plot(ox + 9, oy + 8, INK.dust);
  // A hand raised toward the mouth.
  f.plot(ox + 11, oy + 14, INK.bone);
  f.plot(ox + 11, oy + 13, INK.bone);

  f.outline(INK.ink);

  // Before Hollow Word: rings of borrowed sound leaving the mouth.
  if (pose === 'cast') {
    for (let r = 2; r <= 6; r += 2) {
      for (let a = -0.9; a <= 0.9; a += 0.3) {
        const x = ox + 5 - Math.cos(a) * (r + ((t * 6) % 2));
        const y = oy + 9 + Math.sin(a) * r * 1.3;
        if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, INK.lilac);
      }
    }
  }

  // The fringe.
  for (let x = ox + 2; x <= ox + 14; x += 2) {
    const len = 3 + Math.round((Math.sin(t * 3 + x * 0.9) + 1) * 2.5);
    for (let k = 1; k <= len; k++) f.plot(x, oy + 36 + k, k > len - 2 ? INK.lilac : INK.plum);
  }
}

// ---------------------------------------------------------------- scenery and the title, in fine print

/**
 * A drowned spire on the same footprint as the cell tower (x, w, h in cells, standing on the horizon):
 * a pointed roof and a needle in place of the stepped block, a moonlit right edge, and lit windows
 * on a dot grid, a few of them flickering.
 */
export function paintSpire(f: Fine, x: number, w: number, h: number, ink: number, horizon: number, t: number): void {
  const x0 = x * 2;
  const x1 = (x + w) * 2 - 1;
  const base = horizon * 4 - 1;
  const top = (horizon - h) * 4;
  const mid = Math.round((x0 + x1) / 2);
  const roof = Math.min(14, Math.max(6, w * 2));
  f.rect(x0, top, x1 - x0 + 1, base - top + 1, ink);
  f.poly([[x0, top + 0.5], [x1 + 1, top + 0.5], [mid + 0.5, top - roof]], ink);
  f.line(mid, top - roof - 1, mid, top - roof - 6, INK.dust);
  f.plot(mid, top - roof - 7, INK.brass);
  // Moonlit edge (the moon is to the right) and buttress ribs on the dark side.
  f.line(x1, top, x1, base, INK.slate);
  f.line(x1 - 1, top - 1, mid + 1, top - roof + 1, INK.slate);
  for (let y = top + 6; y < base; y += 8) f.plot(x0, y, INK.slate);
  // Windows: pairs of dots on a grid, some lit, one burning gold.
  for (let y = top + 5; y < base - 6; y += 7) {
    for (let xx = x0 + 3; xx < x1 - 2; xx += 4) {
      const hv = hash(xx * 3 + x, y);
      if (hv > 0.72) {
        const lit = hv > 0.93 && Math.sin(t * 2.3 + xx) > -0.4;
        f.plot(xx, y, lit ? INK.gold : INK.brass);
        f.plot(xx, y + 1, lit ? INK.gold : INK.brass);
      }
    }
  }
}

/** A double rule with diamond ends and a diamond at the centre, for the title plate and the start card. */
export function paintRule(f: Fine, x0: number, x1: number, y: number, ink: number, gem: number = INK.gold): void {
  f.line(x0 + 3, y, x1 - 3, y, ink);
  f.line(x0 + 3, y + 2, x1 - 3, y + 2, ink);
  const diamond = (cx: number): void => {
    f.plot(cx, y - 1, gem);
    f.line(cx - 1, y, cx + 1, y, gem);
    f.line(cx - 2, y + 1, cx + 2, y + 1, gem);
    f.line(cx - 1, y + 2, cx + 1, y + 2, gem);
    f.plot(cx, y + 3, gem);
  };
  diamond(x0 + 1);
  diamond(x1 - 1);
  diamond(Math.round((x0 + x1) / 2));
}

/**
 * The masthead in fine print: the 5x8 face blown up so each pixel fills one print cell exactly (2x4 dots),
 * with the dot layer used where cells can't go: diagonals smoothed with corner fills, a slate shadow set
 * half a cell down and right, and a band of lantern light sweeping slowly across. Gold with a bone top
 * edge and a brass foot. x must be even. Returns the width in dots.
 */
export function paintWordmark(f: Fine, text: string, x: number, y: number, t: number): number {
  const pw = 2;
  const ph = 4;
  const adv = 5 * pw + 2;
  const width = text.length * adv - 2;
  const sweep = ((t * 0.22) % 1.5) * (width + 60) - 30;
  const on = (rows: string[], r: number, c: number): boolean => r >= 0 && r < 8 && c >= 0 && c < 5 && rows[r]?.[c] === '1';
  const inkAt = (gx: number, gy: number, r: number, dy: number): number => {
    if (Math.abs(gx - x - sweep + (gy - y) * 0.7) < 4) return INK.bone;
    if (r === 0 && dy === 0) return INK.bone;
    return r >= 6 ? INK.brass : INK.gold;
  };
  for (const pass of ['shadow', 'ink'] as const) {
    [...text].forEach((ch, i) => {
      const rows = (GLYPHS[ch] ?? GLYPHS['?']).trim().split(/\s+/);
      const lx = x + i * adv;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 5; c++) {
          if (!on(rows, r, c)) continue;
          const px = lx + c * pw;
          const py = y + r * ph;
          if (pass === 'shadow') {
            f.rect(px + 1, py + 2, pw, ph, INK.slate);
            continue;
          }
          for (let dy = 0; dy < ph; dy++) for (let dx = 0; dx < pw; dx++) f.plot(px + dx, py + dy, inkAt(px + dx, py + dy, r, dy));
          // Smooth the steps of a diagonal: fill the inner corner where two pixels touch only at a point.
          for (const dc of [-1, 1]) {
            if (on(rows, r + 1, c + dc) && !on(rows, r, c + dc) && !on(rows, r + 1, c)) {
              const sx = dc > 0 ? px + pw : px - 1;
              f.plot(sx, py + ph - 1, inkAt(sx, py + ph - 1, r, 1));
              f.plot(sx, py + ph - 2, inkAt(sx, py + ph - 2, r, 1));
              const ux = dc > 0 ? px + pw - 1 : px;
              f.plot(ux, py + ph, inkAt(ux, py + ph, r + 1, 1));
            }
          }
        }
      }
    });
  }
  return width;
}

/**
 * A hanging lantern on a chain: a brass cap and finial, a glass body barred in brass with a flame
 * that leans and flickers inside, a base, and a halo of warm motes with sparks climbing off the cap.
 */
export function paintTitleLantern(f: Fine, cellX: number, cellY: number, t: number): void {
  const cx = cellX * 2 + 3;
  const top = cellY * 4;
  const flick = Math.sin(t * 4) * 0.5 + Math.sin(t * 9.3) * 0.5;
  for (let y = top - 14; y < top - 1; y += 2) f.plot(cx, y, INK.brass);
  f.plot(cx, top - 1, INK.gold);
  f.poly([[cx - 3, top], [cx + 4, top], [cx + 5, top + 3], [cx - 4, top + 3]], INK.brass);
  f.rect(cx - 4, top + 3, 9, 12, INK.brass);
  f.rect(cx - 3, top + 4, 7, 10, INK.gold);
  // The flame: an ember tongue around a bone core, leaning with the flicker.
  const lean = Math.round(flick);
  f.ellipse(cx + lean * 0.5, top + 9, 1.6, 3.2, INK.ember);
  f.plot(cx + lean, top + 6, INK.ember);
  f.rect(cx, top + 8, 1, 3, INK.bone);
  // Bars in front of the glass.
  f.line(cx - 2, top + 4, cx - 2, top + 13, INK.brass);
  f.line(cx + 2, top + 4, cx + 2, top + 13, INK.brass);
  f.rect(cx - 4, top + 15, 9, 2, INK.brass);
  f.plot(cx, top + 17, INK.gold);
  f.outline(INK.ink);
  // Halo and sparks.
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.6;
    const r = 9 + 2 * Math.sin(t * 2 + i);
    const x = cx + Math.cos(a) * r * 0.75;
    const y = top + 9 + Math.sin(a) * r;
    if (hash(i, Math.floor(t * 5)) > 0.4 && f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.ember : INK.gold);
  }
  for (let i = 0; i < 5; i++) {
    const life = (t * 0.5 + i / 5) % 1;
    const x = cx + Math.sin(t * 2 + i * 1.3) * 2;
    const y = top - 3 - life * 16;
    if (f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, life > 0.6 ? INK.rose : INK.ember);
  }
}

/** A moth of light: a gold body, bone wings that beat, and a short ember trail. */
export function paintMoth(f: Fine, x: number, y: number, t: number, trail: Array<[number, number]>): void {
  trail.forEach(([tx, ty], i) => f.plot(tx, ty, i === 0 ? INK.ember : INK.rose));
  const up = Math.sin(t * 18) > 0;
  f.plot(x, y, INK.gold);
  f.plot(x, y + 1, INK.brass);
  f.plot(x - 1, y + (up ? -1 : 1), INK.bone);
  f.plot(x + 1, y + (up ? -1 : 1), INK.bone);
}

/**
 * The drowned court's water as a mirror: each spire hangs upside down beneath its own base in broken,
 * rippling rows that thin out with depth, lit windows included, and the moon lays a widening, shivering
 * road of light down toward the viewer.
 */
export function paintReflections(
  f: Fine,
  spires: Array<[number, number, number, number]>,
  horizon: number,
  moonCell: [number, number],
  t: number,
): void {
  const hy = horizon * 4;
  // One broken row of reflection per print row, so the water reads as dashes, like the page's own '~'.
  for (const [x, w, h] of spires) {
    const depth = Math.round(h * 4 * 0.7);
    for (let d = 1; d < depth; d += 4) {
      const shift = Math.round(Math.sin(t * 1.4 + d * 0.45) * 1.5);
      const fade = d / depth;
      for (let xx = x * 2; xx < (x + w) * 2; xx++) {
        if (hash(xx, d + Math.floor(t * 3)) < 0.15 + fade * 0.75) continue;
        const lit = hash(xx * 3 + x, hy - d) > 0.9;
        f.plot(xx + shift, hy + d, lit ? INK.brass : INK.slate);
      }
    }
  }
  const [mx, my] = moonCell;
  const cx = mx * 2 + 1;
  for (let k = 1; k < 64; k += 4) {
    const w = 2 + k * 0.18;
    const c = cx + Math.sin(t * 2 + k * 0.4) * 2;
    const ink = k < 16 ? INK.bone : k < 36 ? INK.frost : INK.lilac;
    for (let xx = Math.round(c - w); xx <= Math.round(c + w); xx++) {
      if (hash(xx, k + Math.floor(t * 4)) > 0.3) f.plot(xx, hy + k, ink);
    }
  }
  void my;
}

// ---------------------------------------------------------------- Vell, the drowned city, for the title

/** Vell's skyline stays where it is; it is worked out once. */
const skylines = new Map<number, Building[]>();

/** The title's sky in fine dots: ink overhead, through panel, to a slate haze where the city meets the water. */
export function paintVellSky(f: Fine, horizon: number): void {
  const hy = horizon * 4;
  for (let y = 0; y < hy; y++) {
    const v = y / hy;
    for (let x = 0; x < FW; x++) {
      const b = bayerAt(x, y);
      let ink: number;
      if (v < 0.45) ink = b < v / 0.45 * 0.6 ? INK.panel : INK.ink;
      else if (v < 0.85) ink = b < (v - 0.45) / 0.4 * 0.7 ? INK.slate : INK.panel;
      else ink = b < (v - 0.85) / 0.15 * 0.35 ? INK.dust : INK.slate;
      f.plot(x, y, ink);
    }
  }
}

export type Building = { x0: number; x1: number; top: number; roof: 'gable' | 'flat' | 'step' | 'dome' };

/**
 * Vell's skyline in dots, fixed for the page: a run of narrow houses with gables, stepped gables, domes
 * and parapets, low under the masthead and taller on either side of it.
 */
export function vellSkyline(horizon: number): Building[] {
  const kept = skylines.get(horizon);
  if (kept) return kept;
  const hy = horizon * 4;
  const out: Building[] = [];
  let x = 0;
  let i = 0;
  while (x < FW) {
    const w = 7 + Math.floor(hash(i, 1) * 8);
    const open = x < 90 || x > 228; // either side of the masthead plate
    const rise = 9 + Math.floor(hash(i, 2) * (open ? 22 : 14));
    const r = hash(i, 4);
    const roof: Building['roof'] = r < 0.45 ? 'gable' : r < 0.65 ? 'step' : r < 0.82 ? 'flat' : 'dome';
    out.push({ x0: x, x1: Math.min(FW - 1, x + w - 1), top: hy - rise, roof });
    x += w + (hash(i, 3) > 0.75 ? 2 : 0);
    i++;
  }
  skylines.set(horizon, out);
  return out;
}

/** One house: an ink body with a moonlit right edge, its roof, and a few windows, almost all of them dark. */
function paintHouse(f: Fine, b: Building, hy: number, t: number): void {
  const { x0, x1, top, roof } = b;
  const w = x1 - x0 + 1;
  const mid = (x0 + x1) / 2;
  f.rect(x0, top, w, hy - top + 2, INK.ink);
  if (roof === 'gable') {
    const rise = Math.round((w / 2) * 1.2);
    f.poly([[x0 - 0.5, top + 0.5], [x1 + 1.5, top + 0.5], [mid + 0.5, top - rise]], INK.ink);
    f.line(mid + 1, top - rise + 1, x1 + 1, top, INK.slate);
  } else if (roof === 'step') {
    for (let k = 0; k < 3; k++) f.rect(x0 + k * 2, top - k * 3 - 3, w - k * 4, 3, INK.ink);
    f.line(x1 - 4, top - 9, x1 - 4, top - 7, INK.slate);
  } else if (roof === 'dome') {
    f.ellipse(mid, top, w / 2, w * 0.55, (_x, y) => (y <= top ? INK.ink : INK.ink));
    f.plot(Math.round(mid), Math.round(top - w * 0.55) - 1, INK.dust);
  } else {
    for (let xx = x0; xx <= x1; xx += 2) f.plot(xx, top - 1, INK.ink);
  }
  f.line(x1, top, x1, hy, INK.slate);
  // Windows: one in a long while still holds a light.
  for (let y = top + 4; y < hy - 3; y += 6) {
    for (let xx = x0 + 2; xx < x1 - 1; xx += 3) {
      const h = hash(xx * 7 + 1, y);
      if (h > 0.985) {
        const on = Math.sin(t * 1.7 + xx) > -0.6;
        f.plot(xx, y, on ? INK.gold : INK.brass);
        f.plot(xx, y + 1, on ? INK.gold : INK.brass);
      } else if (h > 0.9) {
        f.plot(xx, y, INK.panel);
        f.plot(xx, y + 1, INK.panel);
      }
    }
  }
}

/**
 * The Drowned Court: a nave with a steep roof, two bell towers with needles, a lilac rose window,
 * bells hanging in the tower openings, and the great door already under the water.
 */
function paintCourt(f: Fine, cx: number, hy: number, t: number): void {
  const x0 = cx - 24;
  const x1 = cx + 24;
  f.rect(x0 + 4, hy - 34, x1 - x0 - 7, 36, INK.ink);
  f.poly([[x0 + 3.5, hy - 33.5], [x1 - 2.5, hy - 33.5], [cx + 0.5, hy - 48]], INK.ink);
  f.line(cx + 1, hy - 47, x1 - 3, hy - 34, INK.slate);
  for (const tx of [x0, x1 - 10]) {
    f.rect(tx, hy - 62, 11, 64, INK.ink);
    f.poly([[tx - 0.5, hy - 61.5], [tx + 11.5, hy - 61.5], [tx + 5.5, hy - 80]], INK.ink);
    f.line(tx + 5, hy - 81, tx + 5, hy - 86, INK.dust);
    f.plot(tx + 5, hy - 87, INK.gold);
    f.line(tx + 10, hy - 62, tx + 10, hy, INK.slate);
    // The bell opening, and the bell, still swaying.
    f.rect(tx + 3, hy - 56, 5, 8, INK.panel);
    f.plot(tx + 5 + Math.round(Math.sin(t * 0.8 + tx) * 0.6), hy - 51, INK.brass);
    f.plot(tx + 5 + Math.round(Math.sin(t * 0.8 + tx) * 0.6), hy - 50, INK.brass);
  }
  // Rose window.
  f.ellipse(cx, hy - 24, 4.5, 6, INK.lilac);
  f.ellipse(cx, hy - 24, 2.5, 3.5, INK.plum);
  f.plot(cx, hy - 24, Math.sin(t * 0.5) > 0 ? INK.gold : INK.brass);
  for (let k = 0; k < 4; k++) f.line(x0 + 12 + k * 7, hy - 16, x0 + 12 + k * 7, hy - 10, INK.panel);
}

/** The whole drowned city behind the masthead, the Court on the left and Vell's bell tower on the right. */
export function paintVell(f: Fine, horizon: number, t: number): void {
  const hy = horizon * 4;
  for (const b of vellSkyline(horizon)) paintHouse(f, b, hy, t);
  paintCourt(f, 64, hy, t);
  // Vell's bell tower, to the right, under the moon.
  const bx = 268;
  f.rect(bx, hy - 58, 9, 60, INK.ink);
  f.poly([[bx - 1.5, hy - 57.5], [bx + 10.5, hy - 57.5], [bx + 4.5, hy - 72]], INK.ink);
  f.plot(bx + 4, hy - 73, INK.gold);
  f.line(bx + 8, hy - 58, bx + 8, hy, INK.slate);
  // A clock face that stopped when the lamps went out: a brass rim, a dark dial, two bone hands.
  f.ellipse(bx + 4, hy - 46, 3, 4, INK.brass);
  f.ellipse(bx + 4, hy - 46, 2, 2.8, INK.panel);
  f.line(bx + 4, hy - 46, bx + 4, hy - 48, INK.bone);
  f.line(bx + 4, hy - 46, bx + 5, hy - 46, INK.bone);
  // Foam where the water bites into the walls.
  for (let x = 0; x < FW; x++) if (hash(x, Math.floor(t * 2)) > 0.7) f.plot(x, hy - 1, INK.dust);
}

/** Broken, rippling reflections of the city's houses under the waterline. */
export function paintCityReflection(f: Fine, horizon: number, t: number): void {
  const hy = horizon * 4;
  for (const b of vellSkyline(horizon)) {
    const depth = Math.round((hy - b.top) * 0.6);
    for (let d = 3; d < depth; d += 4) {
      const shift = Math.round(Math.sin(t * 1.4 + d * 0.45 + b.x0) * 1.5);
      for (let xx = b.x0; xx <= b.x1; xx++) {
        if (hash(xx, d + Math.floor(t * 3)) < 0.35 + (d / depth) * 0.55) continue;
        f.plot(xx + shift, hy + d, INK.panel);
      }
    }
  }
}

/** Dark water for the title: still ink, with short ripple dashes that drift and thin out toward the viewer. */
export function paintVellWater(f: Fine, horizon: number, t: number): void {
  const hy = horizon * 4;
  for (let y = hy + 1; y < FH; y += 3) {
    const near = (y - hy) / (FH - hy);
    const len = 2 + Math.round(near * 4);
    const drift = Math.floor(t * (1 + near * 3));
    for (let x = 0; x < FW; x += len + 3) {
      if (hash(Math.floor((x + drift) / 5), y) < 0.82 + near * 0.1) continue;
      f.line(x, y, x + len, y, near < 0.4 ? INK.slate : INK.panel);
    }
  }
}

// ---------------------------------------------------------------- the Wick-man, in fine print

/**
 * A Lamplighter whose name went out and who kept burning anyway: a long coat, a lighting pole with
 * a hook, and where the head should be a lump of running wax with a wick burning on top. No face;
 * the wax has smoothed it over. Drips run down the coat and fall from the hem. Before Gutter the
 * flame sinks low and dull; when struck it flares white.
 */
export function paintWickman(f: Fine, cellX: number, cellY: number, t: number, pose: FinePose = 'idle', hurt = false): void {
  const ox = cellX * 2;
  const oy = cellY * 4;
  const P = (x: number, y: number): [number, number] => [ox + x, oy + y];
  const coat = (x: number): number => (x < ox + 5 ? INK.lilac : x > ox + 15 ? INK.slate : INK.dust);

  // Legs and the long coat.
  f.rect(ox + 5, oy + 66, 3, 6, INK.slate);
  f.rect(ox + 12, oy + 66, 3, 6, INK.slate);
  f.poly([P(5, 24), P(15, 24), P(18, 40), P(19, 68), P(1, 68), P(2, 40)], coat);
  f.line(ox + 10, oy + 30, ox + 10, oy + 67, INK.slate);
  f.line(ox + 3, oy + 46, ox + 18, oy + 46, INK.brass);

  // The lighting pole and the arm that holds it; the hook lifts on a windup.
  const lift = pose === 'windup' || pose === 'cast' ? -6 : pose === 'strike' ? 4 : 0;
  f.line(ox + 20, oy + 10 + lift, ox + 20, oy + 72, INK.brass);
  f.line(ox + 20, oy + 10 + lift, ox + 17, oy + 6 + lift, INK.brass);
  f.plot(ox + 16, oy + 7 + lift, INK.brass);
  thick(f, ox + 14, oy + 26, ox + 19, oy + 40 + Math.round(lift / 2), coat);
  f.plot(ox + 19, oy + 40 + Math.round(lift / 2), INK.bone);

  // The wax head: smooth, faceless, running.
  f.ellipse(ox + 10, oy + 15, 4.5, 8, (x, y) => (x > ox + 12 ? INK.bone : (x + y) % 5 === 0 ? INK.bone : INK.paper));
  f.plot(ox + 8, oy + 14, INK.bone);
  f.plot(ox + 12, oy + 14, INK.bone);
  for (let i = 0; i < 4; i++) {
    const x = ox + 6 + i * 3;
    const len = 4 + Math.round((Math.sin(t * 0.7 + i * 1.9) + 1) * 4);
    f.line(x, oy + 20, x, oy + 20 + len, INK.paper);
  }
  // The wick.
  f.line(ox + 10, oy + 5, ox + 10, oy + 7, INK.ink);

  f.outline(INK.ink);

  // The flame: low and dull before Gutter, white when struck, otherwise flickering ember and gold.
  const low = pose === 'windup' || pose === 'cast';
  const tall = low ? 1.6 : 3 + Math.sin(t * 9) * 0.6;
  const outer = hurt ? INK.bone : low ? INK.rose : INK.ember;
  const inner = hurt ? INK.paper : low ? INK.dust : INK.gold;
  f.ellipse(ox + 10 + Math.sin(t * 5) * 0.6, oy + 4 - tall + 1, 1.5, tall, outer);
  f.plot(ox + 10, oy + 4, inner);
  if (!low) f.plot(ox + 10, oy + 3, inner);
  // Wax falling from the hem.
  for (let i = 0; i < 3; i++) {
    const life = (t * 0.6 + i / 3) % 1;
    const x = ox + 3 + i * 7;
    const y = oy + 69 + life * 6;
    if (f.get(x, Math.round(y)) === EMPTY) f.plot(x, y, INK.bone);
  }
}

// ---------------------------------------------------------------- unmaking

/**
 * Unwrite part of whatever was painted since the last resolve: dots go missing, and more of what is
 * left loses its colour to dust, more with each level (0 to 3). The pattern crawls slowly, so an unmade
 * body looks unstable rather than simply speckled.
 */
export function erodeFine(f: Fine, level: number, t: number): void {
  if (level <= 0) return;
  f.erode(level, t);
}

// ---------------------------------------------------------------- the map of Vell, in fine print

/** The Lethe-Vell across the map: dark water with drifting ripples and a pale edge where it meets the streets. */
export function paintMapRiver(f: Fine, rowOf: (c: number) => number, t: number): void {
  for (let x = 2; x < 202; x++) {
    const cy = rowOf(x / 2) * 4 + 2;
    const half = 9 + Math.sin(x / 13) * 2;
    for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
      if (y < 20 || y > 223) continue;
      const edge = Math.abs(y - cy) > half - 1;
      let ink: number = INK.panel;
      if (edge) ink = INK.dust;
      else if ((y + Math.floor(t * 3)) % 4 === 0 && hash(Math.floor((x + t * 4) / 5), y) > 0.7) ink = INK.slate;
      f.plot(x, y, ink);
    }
  }
}

/** A district's lamp on the map: lit and glowing, open and waiting, locked and dark, or drowned and broken. */
export function paintMapLamp(f: Fine, cellX: number, cellY: number, t: number, state: 'lit' | 'open' | 'locked' | 'lost'): void {
  const cx = cellX * 2 + 1;
  const top = cellY * 4 - 8;
  const frame = state === 'lost' ? INK.slate : state === 'locked' ? INK.dust : INK.brass;
  const glass = state === 'lit' ? INK.gold : state === 'open' ? (Math.sin(t * 3) > 0 ? INK.brass : INK.panel) : INK.ink;
  f.line(cx, top - 2, cx, top - 1, frame);
  f.rect(cx - 2, top, 5, 2, frame);
  f.rect(cx - 2, top + 2, 5, 6, frame);
  f.rect(cx - 1, top + 3, 3, 4, glass);
  if (state === 'lit') f.plot(cx, top + 4, INK.bone);
  f.rect(cx - 2, top + 8, 5, 1, frame);
  if (state === 'lost') {
    f.plot(cx + 2, top + 1, INK.ink);
    f.line(cx - 2, top + 9, cx + 3, top + 10, INK.slate);
  }
  f.outline(INK.ink);
  if (state === 'lit') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + t * 0.5;
      const r = 6 + Math.sin(t * 2 + i) * 1.2;
      const x = cx + Math.cos(a) * r * 0.75;
      const y = top + 5 + Math.sin(a) * r;
      if (hash(i, Math.floor(t * 4)) > 0.35 && f.get(Math.round(x), Math.round(y)) === EMPTY) f.plot(x, y, i % 3 ? INK.ember : INK.gold);
    }
  }
}

/** How a body comes apart when it dies. */
export type DeathKind = 'shatter' | 'melt' | 'fold' | 'unravel' | 'collapse';

/**
 * Where a dot of a dying body goes at time k (0 alive, 1 gone), in dot space within its bounds.
 * Shared by fine print (each dot) and cell print (each cell, at a quarter of the scale).
 */
export function deathMove(kind: DeathKind, x: number, y: number, b: { x0: number; y0: number; x1: number; y1: number }, k: number, seed: number, scale = 1): [number, number] | null {
  const cx = (b.x0 + b.x1) / 2;
  const cy = (b.y0 + b.y1) / 2;
  const hgt = Math.max(1, b.y1 - b.y0);
  const r = hash(x * 3 + seed, y * 7);
  switch (kind) {
    case 'shatter': {
      // A bell cracks: pieces fly out from the middle, then fall.
      const dx = (x - cx) / (b.x1 - b.x0 + 1);
      const dy = (y - cy) / hgt;
      const v = 0.6 + r;
      const nx = x + (dx * 26 + (r - 0.5) * 10) * k * v * scale;
      const ny = y + (dy * 14 - 8) * k * v * scale + 60 * k * k * scale;
      return k > 0.2 && r < (k - 0.2) * 0.9 ? null : [nx, ny];
    }
    case 'melt': {
      // Wax runs: the top slumps into the base and spreads into a puddle.
      const up = (b.y1 - y) / hgt;
      const ny = y + up * hgt * Math.min(1, k * 1.1) * (0.75 + r * 0.25);
      const spread = 1 + k * 1.6 * (1 - up * 0.3);
      const nx = cx + (x - cx) * spread + (r - 0.5) * 3 * k * scale;
      return k > 0.85 && r < (k - 0.85) * 6 ? null : [nx, Math.min(b.y1 + 2 * scale, ny)];
    }
    case 'fold': {
      // A robe empties: it sinks in on itself and lies flat.
      const ny = b.y1 - (b.y1 - y) * (1 - k * 0.92);
      const nx = x + Math.sin((y - b.y0) * 0.4) * 3 * k * scale;
      return k > 0.7 && r < (k - 0.7) * 2.5 ? null : [nx, ny];
    }
    case 'unravel': {
      // A voice comes undone: each line of it slides away, the lines in turns, and thins.
      const row = Math.floor((y - b.y0) / (2 * scale));
      const dir = row % 2 ? 1 : -1;
      const nx = x + dir * k * k * 70 * scale * (0.5 + hash(row, seed) * 0.8);
      return r < k * 0.95 ? null : [nx, y];
    }
    case 'collapse': {
      // A hero falls: knees, then down.
      const ny = b.y1 - (b.y1 - y) * (1 - k * 0.55);
      const nx = x + (b.y1 - y) * 0.25 * k;
      return [nx, ny];
    }
  }
}

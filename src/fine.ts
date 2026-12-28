// Fine print: a 320x240 dot layer that sits on the 160x60 page.
//
// Every cell of the page is still one glyph with one glyph ink and one stock ink. Fine art is
// painted here at two dots across and four down per cell, then resolved: each cell keeps its
// two most useful inks and becomes a dot glyph. So the page stays a page of printed characters,
// with four times the detail across and four times down where the art asks for it.

import { GLYPHS } from './font';
import { COLS, INK, INK_LUM, NO_BG, ROWS, Screen, dotGlyph } from './render';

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
            s.over[i] = 1;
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
          s.over[i] = 1;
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

/** A limb or shaft about w dots thick from a to b, thickened across its main direction. */
export function thick(f: Fine, ax: number, ay: number, bx: number, by: number, p: Paint, w = 3): void {
  const across = Math.abs(bx - ax) * 3 > Math.abs(by - ay) * 2.25;
  const lo = -Math.floor(w / 2);
  for (let k = lo; k < lo + w; k++) {
    if (across) f.line(ax, ay + k, bx, by + k, p);
    else f.line(ax + k, ay, bx + k, by, p);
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
 * The masthead in fine print: the 5x8 face blown up so each pixel fills one print cell exactly (2x4 dots),
 * with the dot layer used where cells can't go: diagonals smoothed with corner fills, a slate shadow set
 * half a cell down and right, and a band of lantern light sweeping slowly across. Gold with a bone top
 * edge and a brass foot. x must be even. Returns the width in dots.
 */
export function paintWordmark(f: Fine, text: string, x: number, y: number, t: number, shadow = true): number {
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
  for (const pass of shadow ? (['shadow', 'ink'] as const) : (['ink'] as const)) {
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

/** How a body comes apart when it dies. */
export type DeathKind = 'shatter' | 'melt' | 'fold' | 'unravel' | 'collapse';

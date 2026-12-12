import { COLS, DOT_BASE, INK, INK_LUM, NO_BG, ROWS, Screen, dotGlyph, glyphChar, glyphIndex, isScriptGlyph, toScript } from './render';

/**
 * The written world: an art direction where everything on the page is made of writing.
 *
 * - Near things are words: walls are lines of the names of the people inside, roofs are pen hatching,
 *   the street is a ruled line with its own name running along the gutter, lamps orbit with the
 *   letters of the names they hold.
 * - Light reveals the writing. In full light the words read; in half light they thin and darken;
 *   in the dark they come apart into grain, then into a few loose marks on black paper.
 * - Distance does the same as darkness: the far city is grain, never words.
 * - Every character leaves their own marks behind them.
 *
 * It is drawn as a pass over the ordinary scene, so the old look and the new can be compared by a key.
 */

export const written = { on: false };

// ------------------------------------------------------------------ inks by brightness

const ORDER: number[] = Array.from({ length: 15 }, (_, i) => i).sort((a, b) => INK_LUM[a] - INK_LUM[b]);
const RANK: number[] = [];
ORDER.forEach((ink, r) => (RANK[ink] = r));

/** The ink n steps darker (or lighter, if n is negative) by brightness, staying in the cool family. */
// Walk the cool ramp for blues and greys; warm inks fall into the warm ramp, then into the dark.
// (Built once: darker() runs for thousands of cells a frame when the field dims behind a move.)
const RAMPS: number[][] = [
  [INK.ink, INK.panel, INK.slate, INK.dust, INK.lilac, INK.frost, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.plum, INK.ember, INK.brass, INK.gold, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.slate, INK.teal, INK.sage, INK.frost, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.plum, INK.rose, INK.ember, INK.gold, INK.bone, INK.paper],
];

export function darker(ink: number, n = 1): number {
  if (ink === NO_BG || ink >= 15) return ink;
  for (const ramp of RAMPS) {
    const i = ramp.indexOf(ink);
    if (i >= 0) return ramp[Math.max(0, Math.min(ramp.length - 1, i - n))];
  }
  return ORDER[Math.max(0, Math.min(14, RANK[ink] - n))];
}

export function hash3(x: number, y: number, z = 0): number {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// ------------------------------------------------------------------ the light

/** How much light falls on each cell, 0 to about 1.2. */
export class LightMap {
  readonly v = new Float32Array(COLS * ROWS);

  clear(ambient: number): void {
    this.v.fill(ambient);
  }

  /** A soft round light. Cells are 6x9 pixels, so the circle is measured in pixels. */
  add(cx: number, cy: number, radius: number, strength: number, flicker = 0): void {
    const rpx = radius * 6;
    const x0 = Math.max(0, Math.floor(cx - radius));
    const x1 = Math.min(COLS - 1, Math.ceil(cx + radius));
    const ry = Math.ceil(rpx / 9);
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(ROWS - 1, Math.ceil(cy + ry));
    const s = strength * (1 - flicker);
    for (let y = y0; y <= y1; y++) {
      const dy = (y - cy) * 9;
      for (let x = x0; x <= x1; x++) {
        const dx = (x - cx) * 6;
        const d = Math.sqrt(dx * dx + dy * dy) / rpx;
        if (d >= 1) continue;
        const k = 1 - d;
        const add = s * k * k * (3 - 2 * k);
        const i = y * COLS + x;
        // Lights add, but softly: two lamps are brighter than one, not twice as bright.
        this.v[i] = this.v[i] + add * (1 - Math.min(1, this.v[i]) * 0.55);
      }
    }
  }

  at(x: number, y: number): number {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return 0;
    return this.v[y * COLS + x];
  }
}

export const light = new LightMap();

// ------------------------------------------------------------------ snapshots

export class Snap {
  readonly g = new Uint16Array(COLS * ROWS);
  readonly fg = new Uint8Array(COLS * ROWS);
  readonly bg = new Uint8Array(COLS * ROWS);
  take(s: Screen): void {
    this.g.set(s.g);
    this.fg.set(s.fg);
    this.bg.set(s.bg);
  }
  same(s: Screen, i: number): boolean {
    return this.g[i] === s.g[i] && this.bg[i] === s.bg[i] && (this.g[i] === 0 || this.fg[i] === s.fg[i]);
  }
}

export const skySnap = new Snap();
export const sceneSnap = new Snap();

// ------------------------------------------------------------------ writing materials

/** Write a run of text across a span of cells as a material: letters of `text` in Vellish, set like a page. */
export function inscribe(s: Screen, x: number, y: number, w: number, english: string, fg: number, phase = 0): void {
  if (!english) return;
  const text = toScript(english);
  for (let c = 0; c < w; c++) {
    const xx = x + c;
    if (xx < 0 || xx >= COLS || y < 0 || y >= ROWS) continue;
    const ch = text[(((c + phase) % text.length) + text.length) % text.length];
    if (ch === ' ') continue;
    const i = y * COLS + xx;
    s.g[i] = glyphIndex(ch);
    s.fg[i] = fg;
  }
}

/** A cell of grain: a dot pattern at a given density, steady from frame to frame (it can shimmer slowly). */
export function grain(s: Screen, x: number, y: number, density: number, fg: number, bg: number | undefined, seed = 0): void {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
  let pat = 0;
  for (let k = 0; k < 8; k++) if (hash3(x * 2 + (k & 1), y * 4 + (k >> 1), seed) < density) pat |= 1 << k;
  const i = y * COLS + x;
  s.g[i] = pat ? dotGlyph(pat) : 0;
  s.fg[i] = fg;
  if (bg !== undefined) s.bg[i] = bg;
}

// ------------------------------------------------------------------ the reveal pass

/**
 * Re-print the scene by its light. Cells that belong to characters (anything drawn after `sceneSnap`)
 * keep their detail; the sky (anything still as it was at `skySnap`) has its own writing and is left be.
 * Between rows y0 and y1 only.
 */
export function reveal(s: Screen, y0: number, y1: number, t: number): void {
  const slow = Math.floor(t * 1.5);
  for (let y = Math.max(0, y0); y < Math.min(ROWS, y1); y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (!sceneSnap.same(s, i)) continue; // a character, a bubble, the dark wave: keep it.
      if (skySnap.same(s, i)) continue; // the sky and the far city: already written.
      const L = light.v[i];
      const g = s.g[i];
      const bg = s.bg[i];
      const isDot = g >= DOT_BASE;
      const tone = g && !isDot ? s.fg[i] : bg === NO_BG ? INK.ink : isDot ? s.fg[i] : darker(bg, -1);
      if (L >= 0.62) {
        if (L > 1.0 && g && !isDot) {
          s.fg[i] = darker(s.fg[i], -1);
          // In the lantern's full light the writing can be read: Vellish turns to English.
          if (isScriptGlyph(g) && L > 1.15) s.g[i] = glyphIndex(String.fromCharCode(glyphChar(g).charCodeAt(0) - 0xe000 + 97));
        }
        continue;
      }
      if (L >= 0.4) {
        if (g && !isDot) s.fg[i] = darker(s.fg[i], 1);
        continue;
      }
      if (L >= 0.2) {
        // Half dark: the words thin out into grain, but the shapes keep their tone.
        const k = (L - 0.2) / 0.2;
        if (g && !isDot && hash3(x, y, 7) < k * 0.8) s.fg[i] = darker(s.fg[i], 2);
        else if (tone !== INK.ink) grain(s, x, y, 0.08 + 0.3 * k, darker(tone, g ? 1 : 0), bg, y < 30 ? 0 : slow % 3);
        continue;
      }
      // Dark: a few loose marks on black paper.
      const k = Math.max(0, L / 0.2);
      const under = darker(bg, 1);
      if (tone === INK.ink || tone === INK.panel) {
        s.g[i] = 0;
        s.bg[i] = under;
        continue;
      }
      if (hash3(x, y, 11 + (slow % 5)) < 0.03 * (1 + k * 3)) {
        s.g[i] = glyphIndex(hash3(x, y, 3) > 0.5 ? '.' : '`');
        s.fg[i] = darker(tone, 1);
        s.bg[i] = under;
      } else grain(s, x, y, 0.1 * k, darker(tone, 1), under, 1);
    }
  }
}

/** Ink soaking in from the edges of the page: an uneven black border with a grainy front. */
export function bleed(s: Screen, y0: number, y1: number, t: number, depth = 7): void {
  for (let y = y0; y < y1; y++) {
    for (let x = 0; x < COLS; x++) {
      const edge = Math.min(x / 1.5, COLS - 1 - x) / depth;
      if (edge >= 1.4) continue;
      const n = hash3(Math.floor(x / 3), Math.floor(y / 2), 41) * 0.5 + hash3(x, y, 42) * 0.25 + 0.15 * Math.sin(t * 0.4 + y * 0.3);
      const v = edge + n * 0.6;
      const i = y * COLS + x;
      if (!sceneSnap.same(s, i)) continue;
      if (v < 0.55) {
        s.g[i] = 0;
        s.bg[i] = INK.ink;
      } else if (v < 0.8) grain(s, x, y, 0.55 - (v - 0.55) * 1.6, INK.ink, undefined, 2);
    }
  }
}

// ------------------------------------------------------------------ marks: what each character leaves behind

interface Mark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ch: string;
  ink: number;
  life: number;
  max: number;
}

const marks: Mark[] = [];

export type MarkStyle = 'light' | 'salt' | 'ink' | 'ember' | 'frost' | 'dash' | 'chip';

const STYLE: Record<MarkStyle, { chars: string; inks: number[]; vy: number; spread: number }> = {
  light: { chars: '\'`,.', inks: [INK.gold, INK.bone, INK.brass], vy: -2.2, spread: 1.2 },
  dash: { chars: '—-', inks: [INK.bone, INK.dust], vy: -1.2, spread: 0.8 },
  salt: { chars: '.:\'·', inks: [INK.paper, INK.bone, INK.frost], vy: 3.0, spread: 1.5 },
  ink: { chars: 'aeilnorstu', inks: [INK.lilac, INK.dust], vy: 2.4, spread: 0.6 },
  ember: { chars: '\'`.*', inks: [INK.ember, INK.gold, INK.rose], vy: -3.0, spread: 1.4 },
  frost: { chars: '*.+·', inks: [INK.frost, INK.paper], vy: 0.8, spread: 1.6 },
  chip: { chars: '.', inks: [INK.bone, INK.dust, INK.paper], vy: 4.5, spread: 2.4 },
};

/** Shed one mark. `word`, if given, is spelled out a letter at a time instead of the style's marks. */
export function shed(style: MarkStyle, x: number, y: number, seed: number, word?: string): void {
  if (marks.length > 220) return;
  const st = STYLE[style];
  const r = hash3(seed, 1, 9);
  const ch = word ? toScript(word[seed % word.length]) : st.chars[Math.floor(r * st.chars.length)];
  marks.push({
    x: x + (hash3(seed, 2, 9) - 0.5) * st.spread * 2,
    y,
    vx: (hash3(seed, 3, 9) - 0.5) * st.spread,
    vy: st.vy * (0.6 + hash3(seed, 4, 9) * 0.8),
    ch,
    ink: st.inks[Math.floor(hash3(seed, 5, 9) * st.inks.length)],
    life: 0,
    max: 1.2 + hash3(seed, 6, 9) * 1.2,
  });
}

export function tickMarks(dt: number): void {
  for (let k = marks.length - 1; k >= 0; k--) {
    const m = marks[k];
    m.life += dt;
    m.x += m.vx * dt;
    m.y += m.vy * dt;
    if (m.life >= m.max) marks.splice(k, 1);
  }
}

export function drawMarks(s: Screen): void {
  for (const m of marks) {
    const x = Math.round(m.x);
    const y = Math.round(m.y);
    if (x < 0 || x >= COLS || y < 3 || y >= 47) continue;
    const fade = m.life / m.max;
    s.set(x, y, m.ch, fade > 0.66 ? darker(m.ink, 2) : fade > 0.33 ? darker(m.ink, 1) : m.ink);
  }
}

export function clearMarks(): void {
  marks.length = 0;
}

/** A name written in the air over someone, clearer the more light they stand in. */
export function nameOver(s: Screen, cx: number, y: number, name: string, ink: number): void {
  const L = light.at(Math.round(cx), y + 4);
  if (L < 0.3) return;
  const x = Math.round(cx - name.length / 2);
  const tone = L > 0.8 ? ink : L > 0.55 ? darker(ink, 1) : darker(ink, 2);
  // Close in the light a name reads in English; at the edge of it, only in Vellish, coming and going.
  const shown = L > 0.8 ? name : toScript(name);
  for (let k = 0; k < name.length; k++) {
    if (name[k] === ' ') continue;
    if (L < 0.55 && hash3(x + k, y, 5) > (L - 0.3) * 4) continue;
    s.set(x + k, y, shown[k], tone);
  }
}

// ------------------------------------------------------------------ words in flight: spells spelled out

interface Flyer {
  word: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  t0: number;
  dur: number;
  ink: number;
}

const flyers: Flyer[] = [];

/** A skill's name, flying letter by letter from whoever cast it to whoever it is for, and landing. */
export function spell(word: string, x0: number, y0: number, x1: number, y1: number, t: number, ink: number): void {
  flyers.push({ word: word.toUpperCase(), x0, y0, x1, y1, t0: t, dur: 0.8 + word.length * 0.04, ink });
}

export function drawFlyers(s: Screen, t: number): void {
  for (let k = flyers.length - 1; k >= 0; k--) {
    const f = flyers[k];
    const age = t - f.t0;
    if (age > f.dur + 1.6) {
      flyers.splice(k, 1);
      continue;
    }
    const n = f.word.length;
    for (let i = 0; i < n; i++) {
      const ch = f.word[i];
      if (ch === ' ') continue;
      // Each letter leaves a little after the one before it, along a shallow arc.
      const u = Math.max(0, Math.min(1, (age - i * 0.03) / f.dur));
      if (u <= 0) continue;
      const e = u * u * (3 - 2 * u);
      const arc = Math.sin(e * Math.PI) * -4;
      let x = f.x0 + (f.x1 - f.x0) * e;
      let y = f.y0 + (f.y1 - f.y0) * e + arc;
      if (u >= 1) {
        // Landed: the word sets itself across the target, then fades.
        x = f.x1 - n / 2 + i;
        y = f.y1 - 1;
        const fade = (age - f.dur) / 1.6;
        if (fade > 0.85) continue;
        // Landed, the word is read: it sweeps from Vellish into English, left to right.
        const readTo = (age - f.dur) * 40;
        if (i >= readTo) {
          s.set(Math.round(x), Math.round(y), toScript(ch), f.ink, darker(f.ink, 3));
          continue;
        }
        s.set(Math.round(x), Math.round(y), ch, fade > 0.6 ? darker(f.ink, 2) : fade > 0.3 ? darker(f.ink, 1) : INK.paper, fade < 0.3 ? darker(f.ink, 3) : undefined);
        continue;
      }
      // In flight each letter is printed on a dark slug, with a faint trail behind it.
      const rx = Math.round(x);
      const ry = Math.round(y);
      s.set(rx, ry, toScript(ch), i === 0 ? INK.paper : f.ink, INK.ink);
      const back = Math.sign(f.x1 - f.x0) || 1;
      s.set(rx - back, ry, '·', darker(f.ink, 2));
    }
  }
}

/** Letters of a name knocked loose by a blow; all of them, when it falls. */
export function chip(name: string, x: number, y: number, seed: number, all = false): void {
  const letters = name.replace(/[^A-Za-z]/g, '');
  const n = all ? letters.length : 2;
  if (!letters) return;
  for (let i = 0; i < n; i++) shed('chip', x + (all ? i - letters.length / 2 : 0), y, seed * 31 + i, letters[(all ? i : seed + i) % letters.length]);
}

// ------------------------------------------------------------------ figures drawn from their own names

const figBox = { x: 0, y: 0, w: 0, h: 0 };
const figBg = new Uint8Array(COLS * ROWS);
const figG = new Uint16Array(COLS * ROWS);

/** Before a figure is drawn in cell print: remember what was under it. */
export function figureBegin(s: Screen, x: number, y: number, w: number, h: number): void {
  figBox.x = x;
  figBox.y = y;
  figBox.w = w;
  figBox.h = h;
  for (let r = y; r < y + h; r++) {
    if (r < 0 || r >= ROWS) continue;
    for (let c = x; c < x + w; c++) {
      if (c < 0 || c >= COLS) continue;
      const i = r * COLS + c;
      figBg[i] = s.bg[i];
      figG[i] = s.g[i];
    }
  }
}

/**
 * After: every plain cell of the figure's body is written with the letters of its name, a shade lighter
 * than the cloth, so a figure in cell print is its name made into a shape.
 */
export function figureEnd(s: Screen, name: string): void {
  const letters = (name ?? '').replace(/[^A-Za-z]/g, '').toUpperCase();
  if (!letters) return;
  const { x, y, w, h } = figBox;
  let k = 0;
  for (let r = y; r < y + h; r++) {
    if (r < 0 || r >= ROWS) continue;
    for (let c = x; c < x + w; c++) {
      if (c < 0 || c >= COLS) continue;
      const i = r * COLS + c;
      // A plain cell of the figure: no glyph, or a glyph printed in the same ink as its ground.
      const plain = s.g[i] === 0 || (s.g[i] < DOT_BASE && s.fg[i] === s.bg[i]);
      if (!plain || s.bg[i] === NO_BG || s.bg[i] === INK.ink) continue;
      if (s.bg[i] === figBg[i] && s.g[i] === figG[i]) continue; // not part of the figure
      // Alternate rows only, like lines of writing on cloth.
      if ((r - y) % 2 === 1) continue;
      s.g[i] = glyphIndex(toScript(letters[k % letters.length]));
      s.fg[i] = darker(s.bg[i], -1);
      k++;
    }
  }
}

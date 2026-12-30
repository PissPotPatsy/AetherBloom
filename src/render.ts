import { GLYPHS } from './font';

export const COLS = 160;
export const ROWS = 60;
export const CELL_W = 6;
export const CELL_H = 9;
export const PX_W = COLS * CELL_W; // 960
export const PX_H = ROWS * CELL_H; // 540

/** The fifteen inks of Aetherbloom. Index order is the palette order. */
export const INK = {
  ink: 0,
  panel: 1,
  slate: 2,
  dust: 3,
  lilac: 4,
  frost: 5,
  teal: 6,
  sage: 7,
  plum: 8,
  rose: 9,
  ember: 10,
  brass: 11,
  gold: 12,
  bone: 13,
  paper: 14,
} as const;

const HEX = [
  '#0F1526',
  '#17203A',
  '#2E3A5C',
  '#4A5578',
  '#8A8FBE',
  '#9CC0D6',
  '#6E9C9B',
  '#8AAA98',
  '#6A5478',
  '#B76C86',
  '#C9715A',
  '#A87B4C',
  '#D8B26C',
  '#DAD5C6',
  '#F2EDDF',
];

function pack(hex: string, mul = 1): number {
  const r = Math.min(255, Math.round(parseInt(hex.slice(1, 3), 16) * mul));
  const g = Math.min(255, Math.round(parseInt(hex.slice(3, 5), 16) * mul));
  const b = Math.min(255, Math.round(parseInt(hex.slice(5, 7), 16) * mul));
  return (255 << 24) | (b << 16) | (g << 8) | r;
}

/** Base inks, then dimmed copies at +16 for the printed-plate edge and disabled states. */
export const COLORS: number[] = [
  ...HEX.map((h) => pack(h)),
  ...HEX.map((h) => pack(h, 0.62)),
];
export const DIM = 16;
export const PALETTE_HEX: string[] = HEX;
export const NO_BG = 255;

/** Perceived brightness of each base ink, 0-255. Used when a fine cell must pick its two inks. */
export const INK_LUM: number[] = HEX.map((h) => {
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return r * 0.299 + g * 0.587 + b * 0.114;
});

/**
 * Fine print: glyph ids from DOT_BASE up are dot glyphs, one per 2x4 dot pattern (256 of them).
 * Bit k is the dot in column (k & 1) and row (k >> 1). Each dot is 2x2 pixels in the 6x9 cell,
 * with a one-pixel gutter after each column and a one-pixel foot, like the 5x8 face.
 */
export const DOT_BASE = 0x1000;
export const dotGlyph = (pattern: number): number => DOT_BASE + (pattern & 255);

const CHARS: string[] = [' '];
const GLYPH_INDEX = new Map<string, number>([[' ', 0]]);
const MASKS: Uint8Array[] = [new Uint8Array(8)];

for (const ch of Object.keys(GLYPHS)) {
  if (ch === ' ') continue;
  const rows = GLYPHS[ch].trim().split(/\s+/);
  const mask = new Uint8Array(8);
  for (let i = 0; i < 8; i++) mask[i] = parseInt(rows[i] ?? '00000', 2);
  GLYPH_INDEX.set(ch, MASKS.length);
  CHARS.push(ch);
  MASKS.push(mask);
}

/** The Vellish script lives at U+E000 (a) to U+E019 (z). */
const SCRIPT_LO = GLYPH_INDEX.get('\uE000') ?? -1;
const SCRIPT_HI = GLYPH_INDEX.get('\uE019') ?? -1;
export const isScriptGlyph = (gid: number): boolean => gid >= SCRIPT_LO && gid <= SCRIPT_HI;

/** English letters written in the Vellish script; everything else (numbers, stops, spaces) as it is. */
export function toScript(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.toLowerCase().charCodeAt(0);
    out += c >= 97 && c <= 122 ? String.fromCharCode(0xe000 + c - 97) : ch;
  }
  return out;
}

const SCRIPT_OF: Record<string, string> = {};
/** One letter's own in Vellish, without making a new string of it. */
export const scriptOf = (ch: string): string => SCRIPT_OF[ch] ?? (SCRIPT_OF[ch] = toScript(ch));

/** The same table by character code: every cell printed asks for one, thousands a frame. */
const GLYPH_BY_CODE = new Uint16Array(65536).fill(GLYPH_INDEX.get('?') ?? 0);
for (const [ch, id] of GLYPH_INDEX) if (ch.length === 1) GLYPH_BY_CODE[ch.charCodeAt(0)] = id;
/** The script glyph of a character code: its letter in Vellish, or itself. */
function scriptGlyph(code: number): number {
  const c = code >= 65 && code <= 90 ? code + 32 : code;
  return GLYPH_BY_CODE[c >= 97 && c <= 122 ? 0xe000 + c - 97 : code];
}

export function glyphIndex(ch: string): number {
  return ch && ch.length === 1 ? GLYPH_BY_CODE[ch.charCodeAt(0)] : GLYPH_INDEX.get(ch) ?? GLYPH_INDEX.get('?') ?? 0;
}

export function glyphChar(id: number): string {
  return CHARS[id] ?? ' ';
}

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function bayerAt(x: number, y: number): number {
  return BAYER[((y % 4) + 4) % 4][((x % 4) + 4) % 4] / 16;
}

/**
 * A grain threshold for haze, fog and ground: an even scatter with no rows or columns in it. The
 * ordered dither makes vertical combs on these tall cells; this reads as mist or soil instead.
 */
export function grainAt(x: number, y: number): number {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A 160x60 page of printed cells, rasterised to a 960x540 pixel buffer. */
/** An ink with that much of the dark over it (0 none, 255 all), as the page is printed. */
function dimmed(col: number, k: number): number {
  if (!k) return col;
  const q = 255 - k;
  const ch = (at: number, dark: number): number => Math.round((((col >>> at) & 255) * q + dark * k) / 255) << at;
  return (0xff000000 | ch(16, 0x0a) | ch(8, 0x05) | ch(0, 0x04)) >>> 0;
}

export class Screen {
  readonly g = new Uint16Array(COLS * ROWS);
  readonly fg = new Uint8Array(COLS * ROWS);
  readonly bg = new Uint8Array(COLS * ROWS);
  /** Cells something has been painted on since the sky went down (lit/stage.ts, openSky): a dark wall is no less a wall for being the ink of the night. */
  readonly over = new Uint8Array(COLS * ROWS);
  /** Darkness over the lit scene, cell by cell (0 clear, 255 black): drawn as shade, not as printed squares. */
  readonly shade = new Uint8Array(COLS * ROWS);
  /** Fine print: when on, cast and scenery that have fine art draw through the dot layer. */
  fineOn = true;
  /** The lit look: the field's empty cells are clear glass, and the lit scene under the page shows through them, down to this row (0: none). */
  glass = 0;
  /** And from this row: the heading keeps its paper, except on the first page. */
  glassTop = 3;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly image: ImageData;
  private readonly u32: Uint32Array;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');
    this.ctx = ctx;
    this.image = new ImageData(PX_W, PX_H);
    this.u32 = new Uint32Array(this.image.data.buffer);
    // A tab brought back, or a canvas the browser had to throw away, may have lost what was on it.
    canvas.addEventListener('contextrestored', () => this.reprint());
    document.addEventListener('visibilitychange', () => this.reprint());
    this.clear();
  }

  clear(bg: number = NO_BG): void {
    this.g.fill(0);
    this.fg.fill(INK.bone);
    this.bg.fill(bg);
    this.shade.fill(0);
  }

  /** Rows y0 to y1 back to bare page: nothing printed, nothing behind. */
  clearField(y0: number, y1: number): void {
    this.g.fill(0, y0 * COLS, y1 * COLS);
    this.bg.fill(NO_BG, y0 * COLS, y1 * COLS);
  }

  /** Fill cells with a background ink (no glyph). */
  fill(x: number, y: number, w: number, h: number, ink: number): void {
    for (let r = y; r < y + h; r++) {
      if (r < 0 || r >= ROWS) continue;
      const row = r * COLS;
      for (let c = x; c < x + w; c++) {
        if (c < 0 || c >= COLS) continue;
        this.bg[row + c] = ink;
        this.g[row + c] = 0;
        this.over[row + c] = 1;
      }
    }
  }

  ditherFill(x: number, y: number, w: number, h: number, a: number, b: number, ratio = 0.5): void {
    for (let r = y; r < y + h; r++) {
      if (r < 0 || r >= ROWS) continue;
      const row = r * COLS;
      for (let c = x; c < x + w; c++) {
        if (c < 0 || c >= COLS) continue;
        this.bg[row + c] = bayerAt(c, r) < ratio ? a : b;
        this.g[row + c] = 0;
        this.over[row + c] = 1;
      }
    }
  }

  /** Draw a glyph. The cell keeps whatever background it already had unless one is passed. */
  set(x: number, y: number, ch: string, fg: number, bg?: number): void {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    const i = y * COLS + x;
    this.g[i] = glyphIndex(ch);
    this.fg[i] = fg;
    if (bg !== undefined) {
      this.bg[i] = bg;
      this.over[i] = 1;
    }
  }

  setGlyph(x: number, y: number, id: number, fg: number, bg?: number): void {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    const i = y * COLS + x;
    this.g[i] = id;
    this.fg[i] = fg;
    if (bg !== undefined) {
      this.bg[i] = bg;
      this.over[i] = 1;
    }
  }

  /**
   * A line of the world's own writing, being read: the first `english` characters are in English, the
   * rest still in the Vellish script, and the letters at the front of the reading glint as they turn. On paper, where
   * a pale letter would not show, the glint is a gold mark that runs along the line. `gap`: cells between the letters.
   */
  sweep(x: number, y: number, line: string, english: number, fg: number, scriptFg: number, glint: number = INK.ember, gap = 0): void {
    const n = Math.max(0, Math.min(line.length, Math.floor(english)));
    for (let k = 0; k < line.length; k++) {
      const code = line.charCodeAt(k);
      const cx = x + k * (1 + gap);
      const front = n < line.length ? n - 1 - k : 99;
      if (cx < 0 || cx >= COLS || y < 0 || y >= ROWS) continue;
      const under = this.bg[y * COLS + cx];
      const pale = under === INK.paper || under === INK.bone || under === INK.gold;
      if (front === 0 && pale) this.setGlyph(cx, y, GLYPH_BY_CODE[code], INK.ink, under === INK.gold ? INK.paper : INK.gold);
      else if (code === 32) continue;
      else if (k >= n) this.setGlyph(cx, y, scriptGlyph(code), scriptFg);
      else this.setGlyph(cx, y, GLYPH_BY_CODE[code], front === 0 ? glint : front > 0 && front < 3 ? (pale ? INK.ember : INK.gold) : fg);
    }
  }

  /** Draw a plain string. Returns the width used. */
  text(x: number, y: number, s: string, fg: number): number {
    let cx = x;
    let cy = y;
    for (const ch of s) {
      if (ch === '\n') {
        cy += 1;
        cx = x;
        continue;
      }
      this.set(cx, cy, ch, this.inked(cx, cy, fg));
      cx += 1;
    }
    return cx - x;
  }

  /** Words on paper in the two palest inks are printed deeper: gold or sage on it can't be read. */
  private inked(x: number, y: number, fg: number): number {
    if (this.bg[y * COLS + x] !== INK.paper) return fg;
    return fg === INK.gold ? INK.brass : fg === INK.sage || fg === INK.frost ? fg + DIM : fg;
  }

  /** Draw a string with extra cells between characters, for mastheads and kickers. */
  tracked(x: number, y: number, s: string, fg: number, gap: number): number {
    let cx = x;
    for (const ch of s) {
      this.set(cx, y, ch, this.inked(cx, y, fg));
      cx += 1 + gap;
    }
    return cx - x;
  }

  textWidth(s: string): number {
    return [...s].length;
  }

  center(s: string, y: number, fg: number): void {
    this.text(Math.floor((COLS - this.textWidth(s)) / 2), y, s, fg);
  }

  /** Paper window with an ASCII frame. `read`: how many letters of its title are in English yet. */
  window(x: number, y: number, w: number, h: number, title?: string, opts?: { paper?: number; ink?: number; rule?: number }, read = Infinity): void {
    const paper = opts?.paper ?? INK.paper;
    const ink = opts?.ink ?? INK.ink;
    const rule = opts?.rule ?? INK.slate;
    // The frame is ruled inside the edge of the paper, so a heading in the first row has stock above it.
    this.fill(x, y, w, h, paper);
    for (let c = 1; c < w - 1; c++) {
      this.set(x + c, y, '-', rule);
      this.set(x + c, y + h - 1, '-', rule);
    }
    for (let r = 1; r < h - 1; r++) {
      this.set(x, y + r, '|', rule);
      this.set(x + w - 1, y + r, '|', rule);
    }
    this.set(x, y, '+', rule);
    this.set(x + w - 1, y, '+', rule);
    this.set(x, y + h - 1, '+', rule);
    this.set(x + w - 1, y + h - 1, '+', rule);
    if (title) {
      // The heading is printed inside the stock, with its own rule beneath.
      this.sweep(x + 3, y + 1, title, read, INK.brass, INK.brass);
      this.hline(x + 2, y + 2, w - 4, '-', INK.dust);
    }
    // Printed shadow on the plate.
    for (let c = 1; c < w; c++) this.set(x + c, y + h, ' ', ink, INK.ink);
  }

  /** Clear glass: in the lit look, what is under the page shows here. */
  hole(x: number, y: number, w: number, h: number): void {
    for (let r = Math.max(0, y); r < Math.min(ROWS, y + h); r++)
      for (let c = Math.max(0, x); c < Math.min(COLS, x + w); c++) {
        const i = r * COLS + c;
        this.g[i] = 0;
        this.bg[i] = NO_BG;
      }
  }

  hline(x: number, y: number, w: number, ch = '-', fg: number = INK.gold): void {
    for (let i = 0; i < w; i++) this.set(x + i, y, ch, fg);
  }

  bar(x: number, y: number, w: number, ratio: number, fg: number, empty: number = INK.dust): number {
    const filled = Math.max(0, Math.min(w, Math.round(w * ratio)));
    for (let i = 0; i < w; i++) this.set(x + i, y, i < filled ? '#' : '-', i < filled ? fg : empty);
    return x + w;
  }

  sprite(rows: string[], x: number, y: number, map: Record<string, number>, backdrop?: number): void {
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        const ch = line[c];
        if (ch === ' ' || ch === '') continue;
        const ink = map[ch] ?? INK.bone;
        this.set(x + c, y + r, ch, ink, backdrop);
      }
    }
  }

  /** A one-cell stipple around a sprite, so its silhouette reads on a dark page. */
  halo(rows: string[], x: number, y: number, ink: number): void {
    const filled = (r: number, c: number): boolean => {
      if (r < 0 || r >= rows.length) return false;
      const line = rows[r];
      if (c < 0 || c >= line.length) return false;
      return line[c] !== ' ';
    };
    for (let r = -1; r <= rows.length; r++) {
      for (let c = -1; c <= Math.max(...rows.map((line) => line.length)); c++) {
        if (filled(r, c)) continue;
        let near = false;
        for (let dr = -1; dr <= 1 && !near; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if ((dr || dc) && filled(r + dr, c + dc)) {
              near = true;
              break;
            }
          }
        }
        if (near) this.set(x + c, y + r, '.', ink);
      }
    }
  }

  /** A sprite drawn as silhouette only, for the dead and for plate studies. */
  silhouette(rows: string[], x: number, y: number, ink: number): void {
    for (let r = 0; r < rows.length; r++) {
      const line = rows[r];
      for (let c = 0; c < line.length; c++) {
        if (line[c] !== ' ') this.set(x + c, y + r, line[c], ink);
      }
    }
  }

  private readonly wasG = new Uint16Array(COLS * ROWS);
  private readonly wasFg = new Uint8Array(COLS * ROWS);
  private readonly wasBg = new Uint8Array(COLS * ROWS);
  private readonly wasJoined = new Uint8Array(COLS * ROWS);
  private readonly wasShade = new Uint8Array(COLS * ROWS);
  private shown = false;
  private glassWas = 0;
  /** Print the whole page next time: whoever cleared the canvas or changed the inks calls this. */
  reprint(): void {
    this.shown = false;
  }

  present(): void {
    // Only what has changed is printed again: most of the page is the same as it was a sixtieth of a second ago, and
    // over a lit scene most of it is not there at all.
    const px = this.u32;
    const all = !this.shown || this.glass * 64 + this.glassTop !== this.glassWas;
    this.shown = true;
    this.glassWas = this.glass * 64 + this.glassTop;
    const { wasG, wasFg, wasBg } = this;
    let top = ROWS;
    let bottom = -1;
    for (let r = 0; r < ROWS; r++) {
      const rowBase = r * CELL_H * PX_W;
      for (let c = 0; c < COLS; c++) {
        const i = r * COLS + c;
        const bg = this.bg[i];
        const gid = this.g[i];
        // (The gap after a Vellish letter belongs to the letter after it too.)
        const joined = gid >= SCRIPT_LO && gid <= SCRIPT_HI && c + 1 < COLS && isScriptGlyph(this.g[i + 1]) ? 1 : 0;
        if (!all && gid === wasG[i] && bg === wasBg[i] && (gid === 0 || this.fg[i] === wasFg[i]) && joined === this.wasJoined[i] && this.shade[i] === this.wasShade[i]) continue;
        wasG[i] = gid;
        wasBg[i] = bg;
        wasFg[i] = this.fg[i];
        this.wasJoined[i] = joined;
        this.wasShade[i] = this.shade[i];
        if (r < top) top = r;
        bottom = r;
        const base = rowBase + c * CELL_W;
        {
          const col = bg !== NO_BG ? dimmed(COLORS[bg], this.shade[i]) : r >= this.glassTop && r < this.glass ? ((this.shade[i] << 24) | 0x0a0504) >>> 0 : COLORS[INK.ink];
          for (let yy = 0; yy < CELL_H; yy++) {
            const p = base + yy * PX_W;
            px[p] = col;
            px[p + 1] = col;
            px[p + 2] = col;
            px[p + 3] = col;
            px[p + 4] = col;
            px[p + 5] = col;
          }
        }
        if (gid >= DOT_BASE) {
          const pat = gid - DOT_BASE;
          const col = bg !== NO_BG ? dimmed(COLORS[this.fg[i]], this.shade[i]) : COLORS[this.fg[i]];
          for (let k = 0; k < 8; k++) {
            if (!(pat & (1 << k))) continue;
            const p = base + (k >> 1) * 2 * PX_W + (k & 1) * 3;
            px[p] = col;
            px[p + 1] = col;
            px[p + PX_W] = col;
            px[p + PX_W + 1] = col;
          }
        } else if (gid) {
          const mask = MASKS[gid];
          const col = bg !== NO_BG ? dimmed(COLORS[this.fg[i]], this.shade[i]) : COLORS[this.fg[i]];
          for (let yy = 0; yy < 8; yy++) {
            const bits = mask[yy];
            if (!bits) continue;
            const p = base + yy * PX_W;
            if (bits & 16) px[p] = col;
            if (bits & 8) px[p + 1] = col;
            if (bits & 4) px[p + 2] = col;
            if (bits & 2) px[p + 3] = col;
            if (bits & 1) px[p + 4] = col;
          }
          // Vellish letters in a word share one rail: close the gap to the next letter.
          if (joined) px[base + 5] = col;
        }
      }
    }
    if (bottom >= 0) this.ctx.putImageData(this.image, 0, 0, 0, top * CELL_H, PX_W, (bottom - top + 1) * CELL_H);
  }

  /** Wrap text to a cell width, preserving explicit newlines. */
  wrap(s: string, width: number): string[] {
    const out: string[] = [];
    for (const para of s.split('\n')) {
      if (para === '') {
        out.push('');
        continue;
      }
      let line = '';
      for (const word of para.split(' ')) {
        if (line === '') {
          line = word;
        } else if (line.length + 1 + word.length <= width) {
          line += ' ' + word;
        } else {
          out.push(line);
          line = word;
        }
      }
      if (line !== '') out.push(line);
    }
    return out;
  }

  /** A paragraph being read (see sweep): `english` letters of it, counted through its lines, `step` rows apart. */
  readParagraph(x: number, y: number, width: number, s: string, english: number, fg: number, scriptFg: number, maxLines = 99, step = 1): number {
    const lines = this.wrap(s, width);
    const n = Math.min(lines.length, maxLines);
    let left = english;
    for (let i = 0; i < n; i++) {
      this.sweep(x, y + i * step, lines[i], left, fg, scriptFg);
      left -= lines[i].length + 1;
    }
    return n;
  }

  paragraph(x: number, y: number, width: number, s: string, fg: number, maxLines = 99): number {
    const lines = this.wrap(s, width);
    const n = Math.min(lines.length, maxLines);
    for (let i = 0; i < n; i++) this.text(x, y + i, lines[i], fg);
    return n;
  }
}

export const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

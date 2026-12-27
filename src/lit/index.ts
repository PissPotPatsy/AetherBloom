// The lit look, for the rest of the game: one switch, one canvas under the page, and a call to draw a fight in it.
//
// The battle engine knows nothing about it. It hands over who is standing where, in cells, and this finds the spot
// on the ground that prints there; so the menus, the names, the numbers and the touch targets all stay true.

import type { FolkStyle } from '../fine';
import { DOT_BASE, INK, NO_BG, PALETTE_HEX, Screen, glyphChar } from '../render';
import { Act, BODIES } from './cast';
import { BODIES2 } from './cast2';
import { BODIES3 } from './cast3';
import { BODIES4 } from './cast4';
import { BODIES5 } from './cast5';
import { BODIES6 } from './cast6';
import { BODIES7 } from './cast7';
import { C, Fig, LitPose, Rig, mixc, moving, mul, newRig, spring } from './body';
import { Air, FrameIn, Ground, LitGL, MAT, P3, PointLight, CAM, Mesh, RGB, VIEW, VIEW_W, groundAt, metre, setView, swayAt } from './gl';
import { AIR, GROUND, Place, PlaceIn, buildPlace } from './place';
import type { Fx } from '../fx';
import { boltFar, boltOver, strike, struck } from './bolt';
import { Spells } from './spells';
import { streetProps } from './street';
import { litStage, openSky } from './stage';
import { Thing, drawThing } from './things';
import { SERA_AT, TitlePlace, titleLive, titlePlace, titleStars } from './title';

const KEY = 'aether.lit';

export interface Stand {
  uid: string;
  /** Sprite key. */
  key: string;
  side: 'party' | 'foes';
  /** Cells. */
  x: number;
  y: number;
  w: number;
  h: number;
  pose: LitPose;
  from: LitPose | null;
  k: number;
  hurt: number;
  /** 0 alive, up to 1 gone. */
  dying: number;
  /** Outside the lantern's reach. */
  dark: boolean;
  unmade: number;
  palms: number;
  weapon: string;
  down?: boolean;
  /** Facing right rather than the way their side faces. */
  flip?: boolean;
  /** Carrying a lit lantern, 0 to 1 (Sera). */
  flame?: number;
  /** Standing in water, this many metres down. */
  sunk?: number;
  /** Driven back by a blow this frame: how far, along the page, in metres. */
  kick?: number;
  /** Shaking where they stand, 0 to 1. */
  trembling?: number;
  /** On a street, on their own feet: their legs answer to the ground they cover. */
  walker?: boolean;
  /** How they go: shatter, melt, fold, unravel, collapse. */
  death?: string;
  state?: Record<string, number>;
  hp?: number;
  style?: FolkStyle;
  /** Paints them the old way on a spare page, at a cell: for whoever has no body of their own. */
  paint?: (s: Screen, x: number, y: number) => void;
  /** A ward going round them; a hush over their head. */
  ward?: boolean;
  hushed?: boolean;
}

export interface LitFrame {
  t: number;
  place: PlaceIn;
  placeKey: string;
  stands: Stand[];
  wind: number;
  rain: number;
  /** The lantern: flame 0 to 3, reach as an x on the page (px) past which the field is dark, or null when all is seen. */
  flame: number;
  edge: number | null;
  flash: number;
  flashInk: number;
  /** Every spark, stroke and word in the air. */
  fx: Fx;
  /** Lampwrights' Row: how far each house Ilm has read is up out of the water, 0 to 1. */
  houses: number[];
  /** Draws the far country the old way onto a spare page. */
  matte: (s: Screen) => void;
  /** Seen on a whole page rather than across a fight: the row of pixels people's feet are on, and the page's x that the middle of the place is put at. */
  page?: { foot: number; x: number };
  /** Lamps held just out of a picture: page pixels. */
  lamps?: Array<{ x: number; foot: number }>;
  /** Not somebody but something: what, and where on the page (px). */
  thing?: { what: Thing; x: number; foot: number };
  /** How far it has come up out of the dark, 0 to 1. */
  up?: number;
}

/** A small thing built to be looked down on, or into: the city, the country, a stall. Its own file builds it. */
export interface Model {
  /** Another key is another model. */
  key: string;
  /** Where the horizon is on the page (px; far above it to look down) and how high the eye is (m). */
  hz: number;
  h: number;
  /** The page's x (px) the middle of it is put at. */
  x?: number;
  /** What never moves, built once, when it is first looked at (the camera is already set). */
  build: () => { mesh: Mesh; grass?: Float32Array; lamps?: Array<PointLight & { seed: number }> };
  /** What does, every frame. */
  live?: (g: LitGL, lights: PointLight[], gust: [number, number, number]) => void;
  air: Air;
  ground: Ground;
  t: number;
  wind: number;
  rain?: number;
  /** Cloud, as sky() makes it: how thick a night it is (0 none). */
  cloud?: number;
  stands?: Stand[];
  ripples?: Array<[number, number, number, number]>;
  up?: number;
}

Object.assign(BODIES, BODIES2, BODIES3, BODIES4, BODIES5, BODIES6, BODIES7);

export const INK_RGB: RGB[] = PALETTE_HEX.map((h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2) as RGB);
const RAW: RGB[] = PALETTE_HEX.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB);
/** The same, squared: as light. */
const SQ = RAW.map((c) => c.map((v) => (v * v) / 255) as RGB);
const byInk = (i: number): RGB => INK_RGB[i % 16] ?? INK_RGB[13];

interface StreetSpec {
  kind: number;
  a: RGB;
  b: RGB;
  wet: number;
  indoor?: boolean;
  /** Blades to a stretch of street, their height, and their two colours. */
  grass?: [number, number, RGB, RGB];
}
const SETTS = { kind: GROUND.setts, a: [0.30, 0.33, 0.42] as RGB, b: [0.42, 0.42, 0.46] as RGB };
const BOARDS = { kind: GROUND.boards, a: [0.32, 0.25, 0.2] as RGB, b: [0.44, 0.35, 0.27] as RGB };
const FLAGS = { kind: GROUND.flags, a: [0.24, 0.27, 0.4] as RGB, b: [0.42, 0.42, 0.53] as RGB };
const WATER = { kind: GROUND.water, a: [0.13, 0.2, 0.3] as RGB, b: [0.2, 0.3, 0.4] as RGB };
const ASH = { kind: GROUND.drift, a: [0.27, 0.26, 0.29] as RGB, b: [0.44, 0.41, 0.42] as RGB };
/** What is underfoot on each street the company walks. */
const STREET: Record<string, StreetSpec> = {
  row: { ...SETTS, wet: 0.35, grass: [260, 0.14, C.teal, C.sage] },
  market: { ...SETTS, wet: 0.45 },
  steps: { ...SETTS, wet: 0.65, grass: [320, 0.18, C.teal, C.sage] },
  tower: { ...BOARDS, wet: 0, indoor: true },
  reedways: { ...BOARDS, wet: 0.3, grass: [1500, 0.42, C.teal, C.sage] },
  tollhouse: { ...BOARDS, wet: 0, indoor: true },
  kilnhold: { ...ASH, wet: 0, grass: [500, 0.25, C.dust, C.brass] },
  moor: { kind: GROUND.earth, a: [0.2, 0.2, 0.2], b: [0.32, 0.27, 0.25], wet: 0, grass: [5200, 0.36, mixc(C.plum, C.dust, 0.5), mixc(C.sage, C.brass, 0.4)] },
  parish: { ...ASH, wet: 0, grass: [1500, 0.3, C.dust, mixc(C.sage, C.dust, 0.5)] },
  ring: { ...ASH, wet: 0, grass: [1500, 0.3, C.dust, mixc(C.sage, C.dust, 0.5)] },
  pans: { kind: GROUND.drift, a: [0.7, 0.72, 0.78], b: [0.95, 0.95, 0.95], wet: 0.5 },
  cellars: { ...SETTS, wet: 0.5, indoor: true },
  orchard: { kind: GROUND.earth, a: [0.24, 0.2, 0.32], b: [0.36, 0.3, 0.44], wet: 0.2, grass: [4200, 0.3, mixc(C.lilac, C.plum, 0.4), C.frost] },
  motherpane: { kind: GROUND.earth, a: [0.24, 0.2, 0.32], b: [0.36, 0.3, 0.44], wet: 0.2, grass: [4200, 0.3, mixc(C.lilac, C.plum, 0.4), C.frost] },
  canal: { ...SETTS, wet: 0.75 },
  registry: { ...FLAGS, wet: 0.1, indoor: true },
  stacks: { ...BOARDS, wet: 0, indoor: true },
  lanternroom: { ...BOARDS, wet: 0, indoor: true },
  belltown: { ...SETTS, wet: 0.1, grass: [900, 0.24, C.teal, C.sage] },
  evertower: { ...BOARDS, wet: 0, indoor: true },
  shoal: { ...BOARDS, wet: 0.5 },
  shards: { ...BOARDS, wet: 0.5 },
  kilnisle: { ...ASH, wet: 0.1 },
  still: { kind: GROUND.earth, a: [0.24, 0.24, 0.2], b: [0.34, 0.32, 0.25], wet: 0.1, grass: [3200, 0.28, C.teal, C.sage] },
  nave: { ...FLAGS, wet: 0.7, indoor: true },
  undercroft: { ...FLAGS, wet: 0.8, indoor: true },
  loft: { ...BOARDS, wet: 0.2, indoor: true },
  inksea: { ...BOARDS, wet: 0.5 },
  deep: { ...WATER, wet: 1 },
  edge: { ...WATER, a: [0.36, 0.36, 0.55], wet: 1 },
  delta: { kind: GROUND.earth, a: [0.24, 0.24, 0.2], b: [0.34, 0.32, 0.25], wet: 0.4, grass: [3200, 0.3, C.teal, C.sage] },
};
function streetGrass(s: StreetSpec): Float32Array {
  if (!s.grass) return new Float32Array(0);
  const [n, h, a, b] = s.grass;
  const out: number[] = [];
  let q = 77;
  const r = (): number => {
    q = (q * 48271) % 2147483647;
    return q / 2147483647;
  };
  for (let i = 0; i < n; i++) {
    // Along the foot of the wall, and along the near edge of the page; the way between is trodden.
    const v = r();
    const z = v < 0.62 ? -2.3 + r() * r() * 1.7 : 0.7 + r() * 1.3;
    const c = mul(mixc(a, b, r()), 0.5 + r() * 0.8);
    out.push(r() * 16, z, h * (0.5 + r()) * (v < 0.62 ? 1.1 : 0.8), r(), ...c, 0);
  }
  return new Float32Array(out);
}

const same = (a: ArrayLike<number>, b: ArrayLike<number>): boolean => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
};
/** Each of `n` four-part colours, `step` apart from `at`, becomes the mean of itself and `r` either side. */
function blurLine(src: Uint8Array, dst: Uint8Array, at: number, step: number, n: number, r: number): void {
  for (let c = 0; c < 4; c++) {
    const o = at + c;
    const last = o + (n - 1) * step;
    let sum = src[o] * r;
    for (let k = 0; k <= r; k++) sum += src[Math.min(last, o + k * step)];
    for (let i = 0; i < n; i++) {
      dst[o + i * step] = sum / (r * 2 + 1);
      sum += src[Math.min(last, o + (i + r + 1) * step)] - src[Math.max(o, o + (i - r) * step)];
    }
  }
}

const LETTER = /[A-Za-z]/;
/** Which glyphs are letters: 0 not looked at yet, 1 no, 2 yes. */
const letters = new Uint8Array(DOT_BASE);
function isLetter(g: number): boolean {
  if (g <= 0 || g >= DOT_BASE) return false;
  if (!letters[g]) letters[g] = LETTER.test(glyphChar(g)) ? 2 : 1;
  return letters[g] === 2;
}
function isWord(s: Screen, i: number, x: number): boolean {
  const at = (k: number): boolean => k >= 0 && isLetter(s.g[k]);
  return at(i) && ((x > 1 && at(i - 1) && at(i - 2)) || (x > 0 && x < 159 && at(i - 1) && at(i + 1)) || (x < 158 && at(i + 1) && at(i + 2)));
}

/** How the wind moves what hangs: a steady lean, and a swing that widens with it. There is always a little. */
const gustOf = (t: number, wind: number): [number, number, number] => [Math.max(-1.3, Math.min(1.3, wind)), 0.018 + 0.075 * Math.min(1.2, Math.abs(wind)), t];

const frac = (x: number): number => x - Math.floor(x);
/** A number only this one has, whatever the page does. */
function seedOf(id: string): number {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return (h % 628) / 100;
}
/** A body giving out, its own way: d from 0 to 1. */
function fall(g: Fig, kind: string, d: number, t: number, seed: number): void {
  const e = d * d * (3 - 2 * d);
  if (kind === 'melt') {
    g.tall = 1 - 0.82 * e;
    g.wide = 1 + 0.75 * e;
  } else if (kind === 'shatter') {
    // Struck, it rocks, and goes over in pieces.
    g.bend += Math.sin(Math.min(1, d * 3) * Math.PI) * -0.25 + e * -0.5;
    g.tall = 1 - 0.35 * e;
  } else if (kind === 'fold') {
    g.tall = 1 - 0.62 * e;
    g.bend += 0.75 * e;
  } else if (kind === 'unravel') {
    g.tall = 1 + 0.16 * e;
    g.wide = 1 - 0.55 * e;
    g.bend += Math.sin(t * 5 + seed) * 0.10 * e;
  } else {
    g.tall = 1 - 0.7 * e;
    g.bend += 0.4 * e;
  }
}

/** The same person gets the same name every frame: who they are, and which one of them. */
function nameless(k: string, nth: Map<string, number>): string {
  const n = nth.get(k) ?? 0;
  nth.set(k, n + 1);
  return `${k}#${n}`;
}

class Lit {
  on = false;
  gl: LitGL | null = null;
  private failed = false;
  /** The graphics were taken away (a phone does it to a page out of sight): the tries left at getting them back, and when. */
  private lost = { tries: 0, at: 0, tier: 0 };
  private place: Place | null = null;
  private placeKey = '';
  private spare: Screen | null = null;
  private shown = false;
  private lastMatte = -9;
  private ripples: Array<{ x: number; z: number; t: number }> = [];
  private feet = new Map<string, string>();

  init(): void {
    const q = new URLSearchParams(location.search).get('lit');
    let v: string | null = null;
    try {
      v = localStorage.getItem(KEY);
    } catch {
      /* a private window: the look just isn't remembered */
    }
    // On unless it was turned off. (The tests' browser plays in print unless it asks: there is no graphics chip in it.)
    this.on = q !== null ? q === '1' : v !== null ? v === '1' : !navigator.webdriver;
  }

  toggle(): boolean {
    this.on = !this.on;
    this.hopeless = 0;
    try {
      localStorage.setItem(KEY, this.on ? '1' : '0');
    } catch {
      /* not remembered */
    }
    if (!this.on) this.show(false);
    return this.on;
  }

  /** Whether the lit page can be drawn here at all: an old phone falls back to print. */
  ready(page: HTMLCanvasElement): boolean {
    if (!this.on || this.failed) return false;
    if (this.gl) return true;
    if (this.lost.tries && performance.now() < this.lost.at) return false;
    try {
      const g = new LitGL();
      if (!g.ok) throw new Error('no float buffers');
      this.gl = g;
      g.tier = Math.max(this.lost.tier, Math.min(2, Number(new URLSearchParams(location.search).get('litq') ?? 0) || 0));
      page.parentElement?.insertBefore(g.canvas, page);
      g.canvas.addEventListener('webglcontextlost', () => {
        // The next one starts with nothing: it has to be put on the page again, and given its place and its picture.
        this.show(false);
        g.canvas.remove();
        this.gl = null;
        this.placeKey = '';
        this.modelKey = '';
        this.street = '';
        this.matteIs = '';
        this.lost = { tries: 5, at: 0, tier: g.tier };
      });
      return true;
    } catch (e) {
      console.warn('lit look unavailable:', e);
      // Never yet drawn here: it can't be. Lost a moment ago: the page is in print until it can be had again.
      if (this.lost.tries > 0) {
        this.lost.tries--;
        this.lost.at = performance.now() + 2000;
      }
      this.failed = !this.lost.tries;
      return false;
    }
  }

  /** Put the lit canvas exactly under the battlefield part of the page. */
  show(v: boolean, page?: HTMLCanvasElement): void {
    if (!this.gl) return;
    const c = this.gl.canvas;
    if (v && page) {
      const w = page.offsetWidth;
      const h = (page.offsetHeight * VIEW.h) / 540;
      const key = `${page.offsetLeft},${page.offsetTop},${w},${h}`;
      if (c.dataset.at !== key) {
        c.dataset.at = key;
        c.style.left = `${page.offsetLeft}px`;
        c.style.top = `${page.offsetTop}px`;
        c.style.width = `${w}px`;
        c.style.height = `${h}px`;
        this.wanted = Math.max(1280, w * Math.min(2, window.devicePixelRatio || 1));
        this.gl.resize(this.wanted);
      }
    }
    if (v !== this.shown) {
      this.shown = v;
      document.body.classList.toggle('litfield', v);
      c.style.display = v ? 'block' : 'none';
    }
  }

  private page(): Screen {
    if (!this.spare) {
      const c = document.createElement('canvas');
      c.width = 4;
      c.height = 4;
      this.spare = new Screen(c);
      this.spare.fineOn = true;
    }
    return this.spare;
  }

  /**
   * The colour of each cell of a page, as a picture: what the far country looks like from here. It is work enough to
   * cost a frame if done at once, so after the first time it is done a step a frame, and only if the painting has
   * changed.
   */
  private *baker(f: LitFrame): Generator<void> {
    const s = this.page();
    s.clear(INK.ink);
    openSky.want = true;
    openSky.known = false;
    f.matte(s);
    openSky.want = false;
    const from = 5 * 160;
    const n = 27 * 160;
    const was = this.vista;
    const now = { g: s.g.slice(from, from + n), fg: s.fg.slice(from, from + n), bg: s.bg.slice(from, from + n), sky: new Uint8Array(n) };
    for (let i = 0; i < n; i++) now.sky[i] = openSky.at(s, from + i) ? 255 : 0;
    this.vista = now;
    if (was && this.matteIs === 'vista' && same(was.g, now.g) && same(was.fg, now.fg) && same(was.bg, now.bg)) return;
    yield;
    const MW = 320;
    const MH = 152;
    const out = new Uint8Array(MW * MH * 4);
    // The old field's land ends near row 31; the sheet shows rows 5 to 31, dot by dot, pressed to fit the sky.
    for (let y = 0; y < MH; y++) {
      if (y === 76) yield;
      const dy = Math.floor((5 + (y / MH) * 26.2) * 4);
      const row = (dy >> 2) - 5;
      for (let x = 0; x < MW; x++) {
        const i = row * 160 + (x >> 1);
        const g = now.g[i];
        const rb = RAW[(now.bg[i] === NO_BG ? INK.ink : now.bg[i]) % 16];
        const rf = RAW[now.fg[i] % 16];
        const o = (y * MW + x) * 4;
        const c = g >= DOT_BASE && (g - DOT_BASE) & (1 << ((dy & 3) * 2 + (x & 1))) ? rf : rb;
        const k = g && g < DOT_BASE ? 0.26 : 0;
        out[o] = c[0] + (rf[0] - c[0]) * k;
        out[o + 1] = c[1] + (rf[1] - c[1]) * k;
        out[o + 2] = c[2] + (rf[2] - c[2]) * k;
        out[o + 3] = now.sky[i];
      }
    }
    yield;
    // Take the checker out of the dithered skies (a cell wide), so the lit page has real gradients.
    const mid = new Uint8Array(out.length);
    for (let y = 0; y < MH; y++) blurLine(out, mid, y * MW * 4, 4, MW, 3);
    yield;
    for (let x = 0; x < MW; x++) blurLine(mid, out, x * 4, MW * 4, MH, 4);
    yield;
    for (let i = 0; i < out.length; i++) if ((i & 3) < 3) out[i] = Math.round((out[i] / 255) ** 2 * 255);
    this.gl!.setMatte(out);
    this.matteIs = 'vista';
  }
  private vista: { g: Uint16Array; fg: Uint8Array; bg: Uint8Array; sky: Uint8Array } | null = null;
  private baking: Generator<void> | null = null;
  /** Whose picture is hung behind the scene just now. */
  private matteIs: 'flat' | 'vista' | 'title' | '' = '';

  /**
   * A foe as the game has always painted it, given a body: the painting is puffed out from its own outline, so it has
   * a round side and a dark side, throws a shadow, and is printed in letters that follow its shape.
   */
  private relief(st: Stand, at: P3, k: number, here: number, bend = 0, breath = 0): void {
    if (!st.paint) return;
    const s = this.page();
    s.clear();
    const pad = 6;
    const x0 = Math.max(0, Math.min(160 - st.w - pad * 2, 60));
    const y0 = 14;
    st.paint(s, x0 + pad, y0);
    const cw = st.w + pad * 2;
    const ch = st.h + 9;
    const W = cw * 2;
    const H = ch * 4;
    const ink = new Int16Array(W * H).fill(-1);
    for (let y = 0; y < ch; y++)
      for (let x = 0; x < cw; x++) {
        const cy = y0 - 7 + y;
        const cx = x0 + x;
        if (cy < 0 || cy > 59 || cx > 159) continue;
        const i = cy * 160 + cx;
        const g = s.g[i];
        const bg = s.bg[i];
        if (!g && bg === NO_BG) continue;
        for (let b = 0; b < 8; b++) {
          const o = (y * 4 + (b >> 1)) * W + x * 2 + (b & 1);
          if (g >= DOT_BASE) {
            if ((g - DOT_BASE) & (1 << b)) ink[o] = s.fg[i];
            else if (bg !== NO_BG) ink[o] = bg;
          } else if (bg !== NO_BG) ink[o] = bg;
          else if (g && (b === 2 || b === 5)) ink[o] = s.fg[i];
        }
      }
    // How deep inside its own outline each dot is.
    const d = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) d[i] = ink[i] >= 0 ? 99 : 0;
    const ax = 3;
    const ay = 2.25;
    const diag = Math.hypot(ax, ay);
    const at2 = (x: number, y: number): number => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (d[y * W + x]) d[y * W + x] = Math.min(d[y * W + x], at2(x - 1, y) + ax, at2(x, y - 1) + ay, at2(x - 1, y - 1) + diag, at2(x + 1, y - 1) + diag);
    for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) if (d[y * W + x]) d[y * W + x] = Math.min(d[y * W + x], at2(x + 1, y) + ax, at2(x, y + 1) + ay, at2(x + 1, y + 1) + diag, at2(x - 1, y + 1) + diag);
    // A page pixel in metres at its depth; dots are 3 by 2.25 pixels.
    const px = k;
    const VW = W + 1;
    const hgt = new Float32Array(VW * (H + 1));
    for (let y = 0; y <= H; y++)
      for (let x = 0; x <= W; x++) {
        const a = (at2(x - 1, y - 1) + at2(x, y - 1) + at2(x - 1, y) + at2(x, y)) / 4;
        hgt[y * VW + x] = Math.sqrt(Math.min(a, 26)) * 4.4;
      }
    for (let pass = 0; pass < 2; pass++) {
      const c = hgt.slice();
      for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (c[y * VW + x] > 0) hgt[y * VW + x] = (c[y * VW + x] * 2 + c[y * VW + x - 1] + c[y * VW + x + 1] + c[(y - 1) * VW + x] + c[(y + 1) * VW + x]) / 6;
    }
    const vix = new Int32Array(VW * (H + 1)).fill(-1);
    const m = this.gl!.dyn;
    const footY = (7 + st.h) * 4;
    const midX = (pad + st.w / 2) * 2;
    let glow: { x: number; y: number; n: number; c: RGB } = { x: 0, y: 0, n: 0, c: [0, 0, 0] };
    const vert = (x: number, y: number): number => {
      const o = y * VW + x;
      if (vix[o] >= 0) return vix[o];
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      let hot = 0;
      for (let q = 0; q < 4; q++) {
        const xx = x - (q & 1);
        const yy = y - (q >> 1);
        if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
        const i = ink[yy * W + xx];
        if (i < 0) continue;
        const c = byInk(i);
        r += c[0];
        g += c[1];
        b += c[2];
        n++;
        if (i === INK.gold || i === INK.ember) hot++;
      }
      n = n || 1;
      const hx = (hgt[y * VW + Math.min(W, x + 1)] - hgt[y * VW + Math.max(0, x - 1)]) / 6;
      const hy = (hgt[Math.min(H, y + 1) * VW + x] - hgt[Math.max(0, y - 1) * VW + x]) / 4.5;
      const nl = Math.hypot(hx, hy, 1);
      // At the outline, slide the corner in toward what is filled: a drawn edge, not a stair.
      let ex = 0;
      let ey = 0;
      if (n < 4 && n > 0)
        for (let q = 0; q < 4; q++) {
          const xx = x - (q & 1);
          const yy = y - (q >> 1);
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && ink[yy * W + xx] >= 0) {
            ex += (xx + 0.5 - x) / n;
            ey += (yy + 0.5 - y) / n;
          }
        }
      const X = (x + ex * (n === 1 ? 1 : 0.5) - midX) * 3 * px;
      const Y = (footY - y - ey * (n === 1 ? 1 : 0.5)) * 2.25 * px;
      const z = hgt[o] * px * 0.9;
      const up = Math.max(0, Y) / 1.7;
      const lean = (bend + breath) * up * Math.sqrt(up);
      const kd = st.dark ? 0.55 : 1.5;
      const c: RGB = [(r / n) * kd + 0.02, (g / n) * kd + 0.02, (b / n) * kd + 0.03];
      vix[o] = m.vert([at[0] + X + lean, at[1] + Math.max(0.005, Y * (1 + breath * 0.8)), at[2] + z - 0.1], [-hx / nl, hy / nl, 1 / nl], X + z * 0.6, -Y, c, hot >= 2 ? 0.55 : 0, MAT.relief, 4.1 * px, here, 0.9);
      return vix[o];
    };
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = ink[y * W + x];
        if (i < 0) continue;
        const a = vert(x, y);
        const b = vert(x + 1, y);
        const c = vert(x, y + 1);
        const e = vert(x + 1, y + 1);
        m.tri(a, c, b);
        m.tri(b, c, e);
        if (i === INK.gold || i === INK.ember) {
          glow.x += x;
          glow.y += y;
          glow.n++;
        }
      }
    if (glow.n > 6) this.lights.push({ p: [at[0] + (glow.x / glow.n - midX) * 3 * px, (footY - glow.y / glow.n) * 2.25 * px, at[2] + 0.5], r: 1.4 + Math.min(1.6, glow.n / 90), c: mul([1.5, 0.8, 0.35], Math.min(1.5, 0.4 + glow.n / 80) * here) });
  }

  private lights: PointLight[] = [];
  private readonly spells = new Spells(byInk);

  /** A new frame: nobody standing, no letters loose. */
  start(): void {
    this.gl?.begin();
  }

  private wanted = 1920;
  private slow = { last: 0, n: 0, sum: 0 };
  private hopeless = 0;
  /** Told when the lit look has been put away because this machine can't carry it. */
  gaveUp: (() => void) | null = null;
  /** Watch how long frames take, and draw less if this machine can't keep up: smaller first, then thinner grass. */
  private pace(): void {
    const now = performance.now();
    const d = now - this.slow.last;
    this.slow.last = now;
    if (d > 400 || this.steady) return;
    // (One long frame, a place being built, is not a slow machine: it counts for no more than a very slow one.)
    this.slow.sum += Math.min(d, 100);
    if (++this.slow.n < 50) return;
    const avg = this.slow.sum / this.slow.n;
    this.slow.n = 0;
    this.slow.sum = 0;
    if (avg > 25 && this.gl && this.gl.tier < 2) {
      this.gl.tier++;
      this.gl.resize(this.wanted);
    } else if (avg > 75 && this.gl) {
      // As little as it can be, and still under fourteen frames a second, twice running: this machine is better off
      // with the print, and is told so once. (The button brings the lit look back.)
      if (++this.hopeless >= 2) {
        this.on = false;
        this.show(false);
        try {
          localStorage.setItem(KEY, '0');
        } catch {
          /* not remembered */
        }
        this.gaveUp?.();
      }
    } else this.hopeless = 0;
  }
  /** ?litq=0..2 holds the quality where it is put, for pictures. */
  private steady = new URLSearchParams(location.search).has('litq');

  /** How everyone is moving, kept between frames. */
  private rigs = new Map<string, Rig>();
  private lastT = 0;
  private frameNo = 0;

  /** Put everyone where they stand; returns where their feet part the grass. */
  private stand(stands: Stand[], t: number, wind: number, wet: number, flame: number): FrameIn['push'] {
    const g = this.gl!;
    const push: FrameIn['push'] = [];
    // A hit stops the clock for a breath: everyone holds, and the blow shows. A long gap is a scene change, not a leap.
    const dt = Math.max(0, Math.min(0.1, t - this.lastT));
    this.lastT = t;
    this.frameNo++;
    for (const st of stands) {
      let rig = this.rigs.get(st.uid);
      if (!rig || (rig.seen < this.frameNo - 30)) this.rigs.set(st.uid, (rig = newRig()));
      const fresh = rig.seen < this.frameNo - 1;
      rig.seen = this.frameNo;
      const seed = seedOf(st.uid);
      const fx = (st.x + st.w / 2) * 6;
      const fy = Math.min(VIEW.h - 8, (st.y + st.h) * 9 - 2);
      const at = groundAt(fx, fy);
      const pxm = metre(at[2]);
      const face = (st.side === 'party' ? -1 : 1) * (st.flip ? -1 : 1);
      if (fresh) {
        rig.x = at[0];
        rig.face = face;
        rig.lay = st.down ? 1 : 0;
      }
      // Ground covered since the last frame turns the legs.
      const gone = at[0] - rig.x;
      rig.x = at[0];
      const pace = dt > 0 ? Math.abs(gone) / dt : 0;
      const stepping = st.walker && pace > 0.15 && pace < 6 ? 1 : 0;
      if (dt > 0) rig.going += (stepping - rig.going) * (1 - Math.exp(-dt * 11));
      rig.phase += Math.min(0.4, Math.abs(gone) / 0.26) * (st.walker ? 1 : 0);
      // Turning round takes a moment, through facing us.
      rig.face += (face - rig.face) * (1 - Math.exp(-dt * 13));
      if (Math.abs(face - rig.face) < 0.01) rig.face = face;
      // Into the blow, and driven back by one.
      const reach = st.walker ? 0 : st.pose === 'strike' ? 0.42 : st.pose === 'windup' ? -0.16 : st.pose === 'cast' ? 0.05 : 0;
      [rig.root, rig.rootV] = spring(rig.root, rig.rootV, reach, st.pose === 'strike' ? 26 : 11, st.pose === 'strike' ? 0.6 : 0.85, dt);
      if (st.kick) {
        // The blow lands whole, at once; the spring only brings them home.
        rig.knock = st.kick;
        rig.knockV = 0;
      } else [rig.knock, rig.knockV] = spring(rig.knock, rig.knockV, 0, 15, 0.42, dt);
      const laid = st.down || (st.side === 'party' && st.dying > 0 && !st.walker);
      rig.lay += ((laid ? 1 : 0) - rig.lay) * (1 - Math.exp(-dt * (laid ? 5.5 : 7)));
      if (st.sunk) at[1] = -st.sunk;
      push.push([at[0], at[2], 0.62 + rig.lay * 0.4, 1]);
      const foe = st.side === 'foes';
      const here = foe ? Math.max(0, 1 - Math.max(0, st.dying - 0.12) / 0.8) * (st.unmade ? 1 - st.unmade * 0.16 : 1) : st.unmade ? 1 - st.unmade * 0.16 : 1;
      const tremble = st.trembling ? Math.sin(t * 67 + seed) * 0.018 * st.trembling : 0;
      const body = BODIES[st.key];
      if (body) {
        const k = (st.h * 9 * 1.05 * pxm) / body.h;
        const f = rig.face >= 0 ? 1 : -1;
        const p: P3 = [at[0] + face * rig.root * 0.8 + rig.knock * 0.55 + tremble, at[1], at[2] + rig.lay * 0.25];
        const fig = new Fig(g.dyn, this.lights, p, k, f, 0, (4.1 * pxm) / k, here, st.hurt);
        fig.spin = (1 - Math.abs(rig.face)) * (Math.PI / 2 - 0.62);
        fig.bend = rig.knock * f * 0.9 + rig.rootV * 0.02 * (face === f ? 1 : -1);
        fig.lay = rig.lay;
        if (foe && st.dying > 0) fall(fig, st.death ?? 'collapse', st.dying, t, seed);
        fig.air = Math.max(-1.6, Math.min(2.2, wind * -f + (rig.rootV * 0.5 + (dt > 0 ? (gone * face) / dt : 0) * 0.32) * (rig.lay < 0.5 ? 1 : 0)));
        moving.rig = rig;
        moving.dt = dt;
        moving.t = t;
        moving.seed = seed;
        // Cloth trails whatever the body does.
        const drag = (rig.rootV * 0.5 + (dt > 0 ? (gone * face) / dt : 0) * 0.32) * (rig.lay < 0.5 ? 1 : 0);
        const act: Act = { t: t + seed, pose: st.pose === 'walk' ? 'walk' : st.pose, from: st.from, k: st.k, wind: Math.max(-1.6, Math.min(2.2, wind * -f + drag)), flame: st.key === 'sera' ? (st.flame ?? flame) * (1 - rig.lay) : 1 - rig.lay, palms: st.palms, weapon: st.weapon, seed, style: st.style, going: rig.going, phase: rig.phase, state: st.state, hp: st.hp };
        body.draw(fig, act);
        moving.rig = null;
      } else {
        const p: P3 = [at[0] + face * rig.root * 0.6 + rig.knock * 0.5 + tremble, at[1], at[2]];
        this.relief(st, p, pxm, here, rig.knock * 0.7 + rig.rootV * 0.03 * face, Math.sin(t * 1.5 + seed) * 0.012);
      }
      // Statuses come and go; what shows them fades in and out.
      rig.ward += ((st.ward && !st.dying ? 1 : 0) - rig.ward) * (1 - Math.exp(-dt * 7));
      rig.hush += ((st.hushed && !st.dying ? 1 : 0) - rig.hush) * (1 - Math.exp(-dt * 7));
      if (rig.ward > 0.02) {
        const cy = (st.y + st.h * 0.52) * 9;
        const rx = (st.w / 2 + 1.5) * 6;
        for (let k = 0; k < 3; k++)
          for (let j = 0; j < 7; j++) {
            const a = t * 2.1 + (k * Math.PI * 2) / 3 - j * 0.085;
            const front = 0.45 + 0.55 * Math.sin(a);
            const v = rig.ward * front * (1 - j / 7) ** 1.6;
            const x = fx + Math.cos(a) * rx;
            const y = cy + Math.sin(a) * 15;
            if (j === 0) {
              g.disc(x, y, 24, mul(C.frost, 0.55 * v));
              g.letter(x, y, 13, 'o', mul(C.frost, 1.6 * v));
            } else g.streak(x, y, 12, 4.5 * (1 - j / 8), Math.atan2(Math.cos(a) * 15, -Math.sin(a) * rx), mul(C.frost, 0.7 * v));
          }
      }
      if (rig.hush > 0.02) for (let k = 0; k < 3; k++) g.letter(fx + (k - 1) * 9, st.y * 9 - 12 + Math.sin(t * 2.4 - k * 0.7) * 2, 13, '.', mul(C.dust, rig.hush * (0.7 + 0.7 * Math.max(0, Math.sin(t * 2.4 - k * 0.7)))));
      if (foe && st.dying > 0) this.scatter(st, at, pxm, st.dying, seed);
      if (st.sunk && Math.floor(t * 1.1 + seed) !== Math.floor((t - dt) * 1.1 + seed) && this.ripples.length < 8) this.ripples.push({ x: at[0], z: at[2] + 0.1, t });
      // A step in standing water sends a ring out.
      const beat = `${st.pose}${Math.floor(rig.phase / Math.PI)}`;
      if (wet > 0.2 && this.feet.get(st.uid) !== beat) {
        this.feet.set(st.uid, beat);
        this.ripples.push({ x: at[0], z: at[2] + 0.1, t });
      }
    }
    if (this.rigs.size > 60) for (const [k, r] of this.rigs) if (r.seen < this.frameNo - 60) this.rigs.delete(k);
    return push;
  }

  /** What a foe is made of coming away as it goes: its letters leave it, each on its own way out. */
  private scatter(st: Stand, at: P3, pxm: number, d: number, seed: number): void {
    const kind = st.death ?? 'collapse';
    const n = Math.min(150, Math.round(st.w * st.h * 0.4));
    const cx = (st.x + st.w / 2) * 6;
    const foot = (st.y + st.h) * 9 - 4;
    const word = 'aeilnorstuvhmcdgw';
    for (let i = 0; i < n; i++) {
      const h1 = frac(Math.sin(i * 12.9898 + seed) * 43758.5453);
      const h2 = frac(Math.sin(i * 78.233 + seed) * 24634.6345);
      const h3 = frac(Math.sin(i * 39.425 + seed) * 13758.234);
      // From the top down, so it is seen to go.
      const born = 0.10 + (kind === 'collapse' || kind === 'melt' ? h2 : 1 - h2) * 0.42;
      const e = (d - born) / 0.48;
      if (e <= 0 || e >= 1) continue;
      let x = cx + (h1 - 0.5) * st.w * 5.2;
      let y = foot - h2 * st.h * 8.6;
      const o = 1 - (1 - e) * (1 - e);
      if (kind === 'shatter') {
        x += (h1 - 0.5) * 210 * o;
        y += -46 * h3 * o + 120 * e * e;
        y = Math.min(y, foot + 6 * h3);
      } else if (kind === 'unravel' || kind === 'fold') {
        x += Math.sin(e * 5 + h3 * 6) * 13 + (h1 - 0.5) * 30 * o;
        y -= (70 + 80 * h3) * o;
      } else {
        x += (h1 - 0.5) * 34 * o;
        y = Math.min(foot + h3 * 7, y + 130 * e * e * (0.6 + h3));
      }
      const fade = Math.sin(Math.PI * Math.min(1, e * 1.15)) ** 0.7;
      const c = kind === 'melt' ? C.bone : kind === 'shatter' ? C.gold : h3 > 0.75 ? C.gold : C.lilac;
      this.gl!.letter(x, y, 8 + 4 * h3, String.fromCharCode(0xe000 + word.charCodeAt(i % word.length) - 97), mul(c, 1.25 * fade), (h1 - 0.5) * e * 5);
    }
    void at;
    void pxm;
  }

  private signs: Array<{ x: number; y: number; ch: string; ink: number }> = [];
  private street = '';
  private flat = new Uint8Array(320 * 188 * 4);
  /** A colour for every dot row of a sky painted in bands: what each row mostly is, run together. */
  private rows = new Float32Array(47 * 4 * 3);
  private raw = new Float32Array(47 * 3);
  private skyRows(s: Screen): void {
    const raw = this.raw.fill(0);
    let last = -1;
    for (let y = 0; y < 47; y++) {
      let n = 0;
      for (let x = 0; x < 160; x += 2) {
        const i = y * 160 + x;
        if (!openSky.at(s, i)) continue;
        const c = RAW[s.bg[i] % 16] ?? RAW[0];
        for (let k = 0; k < 3; k++) raw[y * 3 + k] += c[k];
        n++;
      }
      if (n) {
        for (let k = 0; k < 3; k++) raw[y * 3 + k] /= n;
        if (last < 0) for (let q = 0; q < y; q++) raw.copyWithin(q * 3, y * 3, y * 3 + 3);
        last = y;
      } else if (last >= 0) raw.copyWithin(y * 3, last * 3, last * 3 + 3);
    }
    for (let d = 0; d < 188; d++) {
      const at = (d + 0.5) / 4 - 0.5;
      for (let k = 0; k < 3; k++) {
        let sum = 0;
        let w = 0;
        for (let q = -4; q <= 4; q++) {
          const y = Math.max(0, Math.min(46, Math.round(at) + q));
          const v = Math.max(0, 1 - Math.abs(Math.round(at) + q - at) / 4.2);
          sum += raw[y * 3 + k] * v;
          w += v;
        }
        this.rows[d * 3 + k] = sum / w;
      }
    }
  }

  /** The street as painted, before anyone is on it, dot by dot. */
  takeScenery(s: Screen): void {
    const o = this.flat;
    // A street stood still in is the same painting as last time, but for what moves in it: only cells that changed are
    // taken again.
    const { wasG, wasFg, wasBg, wasSky } = this.scene;
    const bands = openSky.known && openSky.bands;
    let all = !this.scene.taken;
    if (bands) {
      this.skyRows(s);
      for (let i = 0; i < this.rows.length; i++)
        if (Math.abs(this.rows[i] - this.rowsWas[i]) > 0.75) {
          all = true;
          this.rowsWas.set(this.rows);
          break;
        }
    }
    this.scene.taken = true;
    this.signs.length = 0;
    let changed = all;
    for (let y = 0; y < 47; y++)
      for (let x = 0; x < 160; x++) {
        const i = y * 160 + x;
        const g = s.g[i];
        const sky = openSky.at(s, i) ? 255 : 0;
        // A word painted on a wall stays a word: two letters or more in a row are kept, and printed sharp.
        if (g && g < DOT_BASE && isWord(s, i, x)) this.signs.push({ x, y, ch: glyphChar(g), ink: s.fg[i] });
        if (!all && g === wasG[i] && s.fg[i] === wasFg[i] && s.bg[i] === wasBg[i] && sky === wasSky[i]) continue;
        changed = true;
        wasG[i] = g;
        wasFg[i] = s.fg[i];
        wasBg[i] = s.bg[i];
        wasSky[i] = sky;
        const bg = SQ[(s.bg[i] === NO_BG ? INK.ink : s.bg[i]) % 16];
        const fg = SQ[s.fg[i] % 16];
        const faint = g > 0 && g < DOT_BASE;
        const rb = RAW[(s.bg[i] === NO_BG ? INK.ink : s.bg[i]) % 16];
        const rf = RAW[s.fg[i] % 16];
        for (let b = 0; b < 8; b++) {
          const p = ((y * 4 + (b >> 1)) * 320 + x * 2 + (b & 1)) * 4;
          if (sky && bands) {
            // Between the bands, by the dot row.
            const r = (y * 4 + (b >> 1)) * 3;
            for (let k = 0; k < 3; k++) o[p + k] = (this.rows[r + k] * this.rows[r + k]) / 255;
          } else if (faint) for (let k = 0; k < 3; k++) o[p + k] = (rb[k] + (rf[k] - rb[k]) * 0.3) ** 2 / 255;
          else {
            const c = g >= DOT_BASE && (g - DOT_BASE) & (1 << b) ? fg : bg;
            o[p] = c[0];
            o[p + 1] = c[1];
            o[p + 2] = c[2];
          }
          o[p + 3] = sky;
        }
      }
    if (changed) this.flatNew = true;
    openSky.known = false;
    openSky.want = false;
  }
  private scene = { taken: false, wasG: new Uint16Array(160 * 47), wasFg: new Uint8Array(160 * 47), wasBg: new Uint8Array(160 * 47), wasSky: new Uint8Array(160 * 47) };
  private rowsWas = new Float32Array(47 * 4 * 3);
  private flatNew = true;

  /** A street, a chapter, a cutscene: the painted scenery stood up behind a real floor, and everyone given a body. */
  walk(f: { t: number; wind: number; rain: number }): void {
    const g = this.gl!;
    this.pace();
    setView('walk');
    const st = litStage;
    CAM.x = st.exact * 6 * metre(0);
    // The street was painted on whole cells; it and everyone on it slide the odd part of one, so nothing steps.
    const odd = (st.exact - st.cam) * 6;
    const flooded = st.cam + 80 < st.flood;
    const spec = flooded ? { ...(STREET[st.street] ?? STREET.row), ...WATER, wet: 1, grass: undefined } : STREET[st.street] ?? STREET.row;
    const key = `walk:${st.street}:${flooded}`;
    if (this.street !== key || this.placeKey !== '') {
      this.street = key;
      this.placeKey = '';
      this.place = null;
      g.setPlace(streetProps(st.street, st.cells, spec.wet).mesh, streetGrass(spec));
      this.ripples = [];
    }
    if (this.flatNew || this.matteIs !== 'flat') g.setMatte(this.flat);
    this.flatNew = false;
    this.matteIs = 'flat';
    this.lights = [];
    const base = AIR[st.light] ?? AIR.night;
    const indoor = !!spec.indoor;
    const air = { ...base, sun: mul(base.sun, indoor ? 0.55 : 1), amb: mul(base.amb, indoor || st.light === 'night' ? 1.5 : 1), matteK: indoor ? 1.15 : { night: 0.85, dusk: 0.85, dawn: 1.0, day: 1.15 }[st.light] ?? 0.8 };
    const z = -2.4;
    const m = metre(z);
    const W = (VIEW_W / 2) * m;
    const y = (py: number): number => CAM.h - (py - CAM.hz) * m;
    const q = [[-W, y(423), 0, 1], [W, y(423), 1, 1], [W, y(0), 1, 0], [-W, y(0), 0, 0]].map(([x, yy, u, v]) => g.dyn.vert([CAM.x + x * 1.04 - odd * m, yy, z], [0, 0, 1], u, v, [1, 1, 1], 0, MAT.flat, 1, 1, 0)).map((ix, c) => {
      // A little wider than the page, its edge drawn out, so sliding never shows a gap.
      g.dyn.v[ix * 16 + 6] = c === 0 || c === 3 ? -0.02 : 1.02;
      return ix;
    });
    g.dyn.tri(q[0], q[1], q[2]);
    g.dyn.tri(q[0], q[2], q[3]);
    const nth = new Map<string, number>();
    const stands = st.actors.map((a): Stand => ({
      uid: nameless(a.kind + a.key + (a.style ? `${a.style.coat},${a.style.trim},${a.style.head},${a.style.prop ?? ''}` : ''), nth),
      walker: true, key: a.key, side: a.kind === 'foe' ? 'foes' : 'party', x: a.x - odd / 6, y: a.kind === 'folk' ? a.y - 1.1 : a.y, w: a.w, h: a.h, pose: a.pose as LitPose, from: null, k: 1, hurt: a.hurt ? 0.4 : 0, dying: a.dying, dark: false,
      unmade: a.unmade, palms: a.palms, weapon: '', flip: a.flip, flame: a.lantern ? st.flame : 0, style: a.style, paint: a.paint, sunk: a.x + 6 + st.cam < st.flood ? 0.42 : 0, death: a.dying ? 'unravel' : undefined,
    }));
    const wet = Math.min(1, spec.wet + (indoor ? 0 : f.rain * 0.45));
    const push = this.stand(stands, f.t, indoor ? f.wind * 0.15 : f.wind, wet, st.flame);
    for (const q of this.signs) {
      // Anyone standing in front of a sign hides it.
      if (stands.some((a) => q.x >= a.x + 1 && q.x < a.x + a.w - 1 && q.y >= a.y && q.y < a.y + a.h)) continue;
      g.letter(q.x * 6 + 3 - odd, q.y * 9 + 4.5, 9, q.ch, mul(byInk(q.ink), 1.1));
    }
    const hit = indoor ? 0 : strike();
    if (!indoor) {
      const { wasSky } = this.scene;
      boltOver(g, hit, (cx, cy) => cx >= 0 && cx < 160 && cy >= 0 && cy < 47 && wasSky[cy * 160 + cx] > 0, odd);
      this.rainOn(f.t, f.rain, f.wind);
    }
    this.ripples = this.ripples.filter((r) => f.t - r.t < 1.6).slice(-8);
    g.draw({
      t: f.t, air: struck(air, hit), ground: { kind: spec.kind, a: spec.a, b: spec.b, wet }, lights: this.lights, wind: f.wind, rain: indoor ? 0 : f.rain, push: push.slice(0, 8),
      ripples: this.ripples.map((r) => [r.x, r.z, (f.t - r.t) * 0.9, 1 - (f.t - r.t) / 1.6]), shake: [0, 0], gust: gustOf(f.t, indoor ? f.wind * 0.12 : f.wind), sky: indoor ? [0, 0, 0, 0] : this.sky(f.t, f.rain, 1.4, f.wind), flash: 0, flashC: [0, 0, 0], wrap: 16, flatK: indoor ? 1.5 : { night: 1.15, dusk: 0.85, dawn: 0.6, day: 0.34 }[st.light] ?? 1,
    });
  }

  private drift = 3;
  private driftT = 0;
  /** The clouds: more of them in rain, quicker in wind, and never jumping when the wind changes. */
  private sky(t: number, rain: number, fog: number, wind: number): [number, number, number, number] {
    this.drift += Math.max(0, Math.min(0.1, t - this.driftT)) * (0.016 + 0.05 * Math.abs(wind));
    this.driftT = t;
    const cover = Math.min(1, 0.5 + rain * 0.5 + fog * 0.2);
    return [cover, this.drift, t * 0.012, 0.6 - 0.25 * rain];
  }

  battle(f: LitFrame): void {
    const g = this.gl!;
    this.pace();
    setView('battle');
    CAM.x = 0;
    if (f.placeKey !== this.placeKey || !this.place) {
      this.street = '';
      this.placeKey = f.placeKey;
      // The last few places are kept: a list gone up and down, a page turned back to the fight it came from.
      const name = `${f.placeKey}|${f.place.fog}|${f.place.rain}`;
      let kept = this.places.get(name);
      if (kept) this.places.delete(name);
      else {
        kept = buildPlace(f.place);
        if (this.places.size > 4) this.places.delete(this.places.keys().next().value!);
      }
      this.places.set(name, kept);
      this.place = kept;
      g.setPlace(this.place.mesh, this.place.grass);
      this.lastMatte = -9;
      this.baking = null;
      this.ripples = [];
    }
    if (!f.place.indoor) {
      const first = this.lastMatte < 0 || this.matteIs !== 'vista';
      if (!this.baking && (first || Math.abs(f.t - this.lastMatte) > 5)) {
        this.lastMatte = f.t;
        if (first) this.matteIs = '';
        this.baking = this.baker(f);
      }
      // All of it at once when there is nothing up yet; a step a frame after that.
      if (this.baking) do if (this.baking.next().done) this.baking = null;
      while (first && this.baking);
    }
    if (f.page) {
      // The same place at the same size, its people's feet put on another line of the page.
      setView('page', f.page.foot - 185);
      CAM.x = (VIEW_W / 2 - f.page.x) * metre(-0.4);
    }
    // (Before it is drawn, not after: a canvas given a new size is wiped.)
    if (this.wanted) g.resize(this.wanted);
    const pl = this.place;
    this.lights = [];
    // Indoors there is only a draught.
    const wind = f.place.indoor ? f.wind * 0.15 : f.wind;
    const gust = gustOf(f.t, wind);
    const push = this.stand(f.stands, f.t, wind, pl.ground.wet, f.flame / 3);
    // The houses Ilm has read stand up behind the street, lit.
    f.houses.forEach((k, i) => {
      const e = 1 - (1 - k) ** 3;
      const h = 2.1 + ((i * 5) % 4) * 0.22;
      const x = -5.6 + i * 1.12;
      const fig = new Fig(g.dyn, this.lights, [x, -h * 1.35 * (1 - e), -2.75], 1, 1, 0, 0.055);
      const wall = mul(mixc(C.lilac, C.plum, 0.4 + (i % 3) * 0.15), 0.55);
      fig.box([0, h / 2, 0], [0.5, h / 2, 0.4], { c: wall, mat: MAT.stone, rim: 0 });
      for (const s of [-1, 1]) fig.strip([[s * 0.6, h - 0.06, 0], [0, h + 0.5, 0]], 0.95, [0, 0, 1], { c: mul(C.plum, 0.9), mat: MAT.wood });
      fig.box([0, h + 0.14, 0.3], [0.24, 0.16, 0.06], { c: wall, mat: MAT.stone, rim: 0 });
      for (let q = 0; q < 2; q++) for (const wx of [-0.23, 0.23]) if (0.62 + q * 0.78 < h - 0.2) fig.box([wx, 0.62 + q * 0.78, 0.41], [0.12, 0.17, 0.012], { c: C.gold, mat: MAT.paper, glow: 0.9 * e * (0.9 + 0.1 * Math.sin(f.t * 2 + i + wx * 9)) });
      if (i % 2 === 0 && this.lights.length < 7) this.lights.push({ p: [x, 1.0, -1.9], r: 2.1, c: mul([1.7, 1.0, 0.42], e) });
    });
    const hit = f.place.indoor ? 0 : strike();
    boltFar(g, hit);
    // What a move is doing in the air lights whoever is near it.
    this.spells.draw(g, f.fx, f.t);
    for (const q of this.spells.glows) {
      const p = groundAt(q.x * 6, 318);
      const pxm = metre(p[2]);
      this.lights.push({ p: [p[0], Math.max(0.3, (318 - q.y * 9) * pxm), p[2] + 0.55], r: 2.6, c: mul(byInk(q.ink), 2.0 * q.k) });
    }
    if (f.thing) drawThing(f.thing.what, g.dyn, this.lights, groundAt(f.thing.x, f.thing.foot), f.t, wind, (x, y, size, ch, c, turn) => g.letter(x, y, size, ch, c, turn, 0));
    for (const l of f.lamps ?? []) {
      const p = groundAt(l.x, l.foot);
      this.lights.push({ p: [p[0], 1.9, p[2] + 1.9], r: 3.9, c: mul([1.45, 1.2, 0.92], f.place.indoor ? 1.5 : 1) });
    }
    for (const l of pl.lamps) {
      const [dx, dy] = l.hang ? swayAt(l.p[0], l.hang, gust) : [0, 0];
      const gut = Math.min(1, Math.abs(wind)) * (0.5 + 0.5 * Math.sin(f.t * 19 + l.seed * 7) * Math.sin(f.t * 11.3 + l.seed * 3));
      this.lights.push({ p: [l.p[0] + dx, l.p[1] + dy, l.p[2]], r: l.r, c: mul(l.c, (1 + 0.07 * Math.sin(f.t * 7.3 + l.seed * 5) + 0.05 * Math.sin(f.t * 13 + l.seed)) * (1 - 0.24 * gut)) });
    }
    this.ripples = this.ripples.filter((r) => f.t - r.t < 1.6).slice(-8);
    g.draw({
      t: f.t,
      air: struck(f.up === undefined ? pl.air : { ...pl.air, tint: mul(pl.air.tint, f.up) }, hit),
      ground: pl.ground,
      lights: this.lights,
      wind: f.wind,
      rain: f.rain,
      // A shockwave lays the grass down as it passes.
      push: [...this.spells.waves.slice(0, 2).map((w): [number, number, number, number] => [groundAt(w.x, 318)[0], -0.4, 0.5 + w.r * 0.0125, 1.1 * w.k]), ...push].slice(0, 8),
      ripples: this.ripples.map((r) => [r.x, r.z, (f.t - r.t) * 0.9, 1 - (f.t - r.t) / 1.6]),
      shake: [0, 0],
      gust,
      moon: pl.moon,
      sky: f.place.indoor ? [0, 0, 0, 0] : this.sky(f.t, f.rain, f.place.fog, f.wind),
      // A flash comes up at once and dies away, never cuts.
      flash: 0.42 * (1 - Math.exp(-f.flash * 6)),
      flashC: byInk(f.flashInk),
    });
  }

  private places = new Map<string, Place>();
  private front: TitlePlace | null = null;
  /** The first page: the gate of the drowned court, and Sera coming in by it. `up` is how far it has come up out of the dark. */
  title(f: { t: number; wind: number; up: number }): void {
    const g = this.gl!;
    this.pace();
    setView('title');
    if (this.wanted) g.resize(this.wanted);
    CAM.x = 0;
    const here = (this.front ??= titlePlace());
    if (this.placeKey !== 'title' || this.matteIs !== 'title') {
      this.placeKey = 'title';
      this.street = '';
      this.place = null;
      this.baking = null;
      g.setPlace(here.mesh, new Float32Array(0));
      g.setMatte(here.sky);
      this.matteIs = 'title';
      this.ripples = [];
    }
    this.lights = [];
    const gust = gustOf(f.t, f.wind);
    const sera: Stand = {
      uid: 'title-sera', key: 'sera', side: 'party', flip: true, x: SERA_AT.x - 7, y: SERA_AT.foot - SERA_AT.tall, w: 14, h: SERA_AT.tall, pose: 'idle', from: null, k: 1, hurt: 0, dying: 0, dark: false, unmade: 0, palms: 0, weapon: '',
      flame: 1, sunk: -(0.2 + 0.014 * Math.sin(f.t * 1.1) + 0.008 * Math.sin(f.t * 1.9 + 1)),
    };
    this.stand([sera], f.t, f.wind, 1, 1);
    titleLive(g.dyn, this.lights, f.t, f.wind, gust, (x, y, size, i, c, turn) => g.letter(x, y, size, String.fromCharCode(0xe000 + ((i * 7) % 20)), c, turn, 0));
    titleStars(f.t, (x, y, size, ch, c) => g.letter(x, y, size, ch, c, 0, 0));
    for (const l of here.lamps) this.lights.push({ ...l, c: mul(l.c, 1 + 0.07 * Math.sin(f.t * 7.3 + l.seed * 5) + 0.05 * Math.sin(f.t * 13 + l.seed)) });
    this.ripples = this.ripples.filter((r) => f.t - r.t < 1.6).slice(-8);
    const e = f.up * f.up * (3 - 2 * f.up);
    g.draw({
      t: f.t,
      air: { sunDir: [0.46, 0.6, 0.65], sun: [1.0, 1.16, 1.62], amb: [0.075, 0.095, 0.17], fog: [0.085, 0.115, 0.22], fogK: 0.034, matteK: 0.95, tint: [e, e, 1.02 * e] },
      ground: { kind: GROUND.water, a: [0.1, 0.15, 0.24], b: [0.2, 0.3, 0.4], wet: 1 },
      lights: this.lights, wind: f.wind, rain: 0, push: [],
      ripples: this.ripples.map((r) => [r.x, r.z, (f.t - r.t) * 0.9, 1 - (f.t - r.t) / 1.6]),
      shake: [0, 0], gust, moon: here.moon, sky: this.sky(f.t, 0, 0.3, f.wind), flash: 0, flashC: [0, 0, 0],
    });
  }

  private models = new Map<string, ReturnType<Model['build']>>();
  private modelKey = '';
  /** A model on the page: the city from above, the whole country, a stall. */
  model(f: Model): void {
    const g = this.gl!;
    this.pace();
    setView('page', f.hz, f.h);
    if (this.wanted) g.resize(this.wanted);
    CAM.x = 0;
    if (this.placeKey !== 'model' || this.modelKey !== f.key) {
      let it = this.models.get(f.key);
      if (!it) {
        if (this.models.size > 5) this.models.delete(this.models.keys().next().value!);
        this.models.set(f.key, (it = f.build()));
      }
      this.placeKey = 'model';
      this.modelKey = f.key;
      this.street = '';
      this.place = null;
      this.baking = null;
      g.setPlace(it.mesh, it.grass ?? new Float32Array(0));
      this.ripples = [];
    }
    const it = this.models.get(f.key)!;
    if (f.x !== undefined) CAM.x = (VIEW_W / 2 - f.x) * metre(0);
    this.lights = [];
    const gust = gustOf(f.t, f.wind);
    const push = f.stands ? this.stand(f.stands, f.t, f.wind, f.ground.wet, 1) : [];
    f.live?.(g, this.lights, gust);
    for (const l of it.lamps ?? []) this.lights.push({ ...l, c: mul(l.c, 1 + 0.07 * Math.sin(f.t * 7.3 + l.seed * 5) + 0.05 * Math.sin(f.t * 13 + l.seed)) });
    const e = f.up ?? 1;
    g.draw({
      t: f.t, air: struck({ ...f.air, tint: mul(f.air.tint, e) }, f.cloud ? strike() * 0.7 : 0), ground: f.ground, lights: this.lights, wind: f.wind, rain: f.rain ?? 0, push: push.slice(0, 8), ripples: f.ripples ?? [], shake: [0, 0], gust,
      sky: f.cloud ? this.sky(f.t, f.rain ?? 0, f.cloud, f.wind) : [0, 0, 0, 0], flash: 0, flashC: [0, 0, 0],
    });
  }

  /** Rain, as strokes of light at three depths. */
  rainOn(t: number, rain: number, wind: number): void {
    if (!this.gl || rain < 0.06) return;
    const n = Math.round(420 * rain);
    for (let i = 0; i < n; i++) {
      const d = 1 + (i % 3);
      const h1 = ((i * 7919) % 1009) / 1009;
      const h2 = ((i * 104729) % 1013) / 1013;
      const sp = 620 / d;
      const y = ((h2 * 420 + t * sp) % 380) - 20;
      const x = ((h1 * 1100 + y * wind * 0.35 + 40 * d) % 1060) - 50;
      this.gl.letter(x, y, 13 / Math.sqrt(d), wind > 0.35 ? '/' : '|', mul([0.30, 0.42, 0.62], 0.75 / d), 0);
    }
  }

  /**
   * Take a page the game has just drawn loose letters on (sparks, spells, numbers) and print them as light. What is
   * given a background stays on the page above.
   */
  takeLetters(s: Screen, before: { g: Uint16Array; fg: Uint8Array }, rows: [number, number]): void {
    if (!this.gl) return;
    for (let y = rows[0]; y < rows[1]; y++)
      for (let x = 0; x < 160; x++) {
        const i = y * 160 + x;
        const g = s.g[i];
        if (!g || (g === before.g[i] && s.fg[i] === before.fg[i]) || s.bg[i] !== NO_BG) continue;
        const c = byInk(s.fg[i]);
        const l = Math.max(c[0], c[1], c[2], 0.05);
        const e = mul(c, 3.1 / Math.sqrt(l));
        if (g >= DOT_BASE) {
          for (let b = 0; b < 8; b++) if ((g - DOT_BASE) & (1 << b)) this.gl.letter(x * 6 + (b & 1) * 3 + 1.5, y * 9 + (b >> 1) * 2.25 + 1, 5, '*', e);
        } else this.gl.letter(x * 6 + 3, y * 9 + 4.5, 12.5, glyphChar(g), e);
        s.g[i] = before.g[i];
        s.fg[i] = before.fg[i];
      }
  }

}

export const lit = new Lit();
export { VIEW_W, C };

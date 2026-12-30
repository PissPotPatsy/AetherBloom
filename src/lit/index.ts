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
import { CAMP } from './camp';
import { C, Fig, LitPose, Rig, mixc, moving, mul, newRig, spring } from './body';
import { Air, FrameIn, Ground, LitGL, MAT, P3, PointLight, CAM, Mesh, RGB, STEPS, VIEW, VIEW_W, groundAt, metre, setView, swayAt } from './gl';
import { CELL, WAY, cellAt, riseOf } from './hallstone';
import { AIR, GROUND, Place, PlaceIn, buildPlace } from './place';
import type { Fx } from '../fx';
import { viewOf } from '../backdrops';
import { farCountry } from './far';
import { boltFar, boltOver, strike, struck } from './bolt';
import { Spells } from './spells';
import { Mark, Marks } from './marks';
import { ROOMS, now } from './rooms';
import { streetProps } from './street';
import { INSIDES, clearInside, insideMesh, insideMoves, room as hour, roomKey } from './insides';
import { buildFronts, clearOf, farSheet, ferrymen, frontLights, frontSigns, fronts, housed, isBuilt } from './fronts';
import { land, landLamps, landOf } from './land';
import { grove, groveClear, groveOf } from './glass';
import { sea, seaOf } from './sea';
import { pen } from './letters';
import { town as quarter, townOf } from './quire';
import { Shelf, type Steps } from './shelf';
import { litStage, openSky, type Actor } from './stage';
import { Thing, drawThing } from './things';
import { SERA_AT, TitlePlace, titleLive, titlePlace, titleStars } from './title';
import { overhead, wild } from '../wild';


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
  /** Where they stand, if it is known: a floor that climbs isn't found from the page. */
  at?: P3;
  /** Standing in water, this many metres down. */
  sunk?: number;
  /** In the air: how many cells above the ground it is over. */
  lift?: number;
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
  /** A ward going round them; a hush over their head. */
  ward?: boolean;
  hushed?: boolean;
}

export interface LitFrame {
  t: number;
  /** Somebody's side of it is being told over it: their head is drawn beside the words. */
  heads?: boolean;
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
  /** What the fight has to say over them: lives, turns, aims, the few words. */
  marks?: readonly Mark[];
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
  /** Seen as a street is rather than from above, with the eye this far along it (m). */
  view?: 'walk';
  camX?: number;
  /** Where there is no floor (gl.ts, FrameIn). */
  gap?: P3;
  /** What never moves, built once, when it is first looked at (the camera is already set). */
  build: () => { mesh: Mesh; grass?: Float32Array; lamps?: Array<PointLight & { seed: number }> };
  /** The same, a piece at a time, for one that takes long. */
  steps?: () => Steps<ReturnType<Model['build']>>;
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
  /** People talk here: their heads are drawn beside the words. */
  heads?: boolean;
  up?: number;
}

Object.assign(BODIES, BODIES2, BODIES3, BODIES4, BODIES5, BODIES6, BODIES7, CAMP);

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
  still: { kind: GROUND.earth, a: [0.24, 0.24, 0.2], b: [0.34, 0.32, 0.25], wet: 0.1 },
  nave: { ...FLAGS, wet: 0.7, indoor: true },
  undercroft: { ...FLAGS, wet: 0.8, indoor: true },
  loft: { ...BOARDS, wet: 0.2, indoor: true },
  inksea: { ...BOARDS, wet: 0.5 },
  deep: { ...WATER, wet: 1 },
  edge: { ...WATER, a: [0.36, 0.36, 0.55], wet: 1 },
  delta: { kind: GROUND.earth, a: [0.24, 0.24, 0.2], b: [0.34, 0.32, 0.25], wet: 0.4, grass: [3200, 0.3, C.teal, C.sage] },
};
/** Grass with no height, for the title: nothing to see, but what draws grass is first drawn with there, and not in the middle of the first street (as BustPass.prime). */
const NO_HEIGHT = new Float32Array(Array.from({ length: 24 }, (_, i) => [(i % 8) - 4, -1, 0, 0, 0, 0, 0, 0]).flat());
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

const LETTER = /[A-Za-z\uE000-\uE019]/;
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

  /** Nothing is drawn, though everything is worked out: for the tests, whose browser has no graphics chip in it (?lit=1 draws). */
  blind = navigator.webdriver && new URLSearchParams(location.search).get('lit') !== '1';

  /** Get the lit page ready to draw on, if it isn't. False only on a machine that can't draw it at all. */
  ready(page: HTMLCanvasElement): boolean {
    if (this.gl || this.blind) return true;
    if (this.failed) return false;
    if (this.lost.tries && performance.now() < this.lost.at) return true;
    try {
      const g = new LitGL(this.lost.tier || this.firstStep());
      if (!g.ok) throw new Error('no float buffers');
      this.gl = g;
      this.slow.n = -30;
      this.slow.sum = 0;
      page.parentElement?.insertBefore(g.canvas, page);
      g.canvas.addEventListener('webglcontextlost', () => {
        // The next one starts with nothing: it has to be put on the page again, and given its place and its picture.
        this.show(false);
        g.canvas.remove();
        g.taken();
        this.gl = null;
        this.placeKey = '';
        this.modelKey = '';
        this.street = '';
        this.matteIs = '';
        this.lost = { tries: 5, at: 0, tier: g.tier };
      });
      return true;
    } catch (e) {
      console.warn('no pictures:', e);
      // Never yet drawn here: it can't be. Lost a moment ago: the page is dark until it can be had again.
      if (this.lost.tries > 0) {
        this.lost.tries--;
        this.lost.at = performance.now() + 2000;
      }
      this.failed = !this.lost.tries;
      if (this.failed) this.gaveUp?.();
      return !this.failed;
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
        // (Given its new size as the next frame begins: a canvas is wiped by it, and this one has just been drawn.)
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
  private *baker(f: LitFrame): Steps<void> {
    const s = this.page();
    s.clear(INK.ink);
    openSky.want = true;
    openSky.known = false;
    const v = viewOf(() => f.matte(s));
    openSky.want = false;
    const far = v && (yield* farCountry(v));
    if (far) {
      // Out of doors it is laid out from the map itself; only what has no far country is taken from the painting.
      if (this.matteIs === 'vista' && this.farIs === far.key) return;
      this.gl!.setMatte(far.rgba);
      this.matteIs = 'vista';
      this.farIs = far.key;
      this.vista = null;
      return;
    }
    this.farIs = '';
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
  private skyAt = -9;
  private vista: { g: Uint16Array; fg: Uint8Array; bg: Uint8Array; sky: Uint8Array } | null = null;
  private baking: Generator<void> | null = null;
  private farIs = '';
  /** Whose picture is hung behind the scene just now. */
  private matteIs: 'flat' | 'vista' | 'title' | 'dark' | '' = '';

  private lights: PointLight[] = [];
  private readonly spells = new Spells(byInk);
  private readonly marks = new Marks(byInk);

  /** A new frame: nobody standing, no letters loose. */
  start(): void {
    this.gl?.begin();
  }

  private wanted = 1920;
  private slow = { last: 0, n: 0, sum: 0, long: false, good: 0, up: -1e9, rest: 20000, not: 0, was: 0, same: 0, capped: 0 };
  /** Told when this machine turns out not to be able to draw the pictures at all. */
  gaveUp: (() => void) | null = null;
  /** ?litq=0..5 holds the quality where it is put, for pictures. */
  private steady = new URLSearchParams(location.search).has('litq');
  /** A phone's best is one step down from a desk's: its page is small, and so is what draws it. */
  private readonly best = ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4 || (matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) <= 500) ? 1 : 0;
  /** Where to start: where it is held, or where this machine had got to last time. */
  private firstStep(): number {
    const most = STEPS.length - 1;
    if (this.steady) return Math.max(0, Math.min(most, Number(new URLSearchParams(location.search).get('litq')) || 0));
    let was = 0;
    try {
      was = Number(localStorage.getItem('aether.litstep')) || 0;
    } catch {
      // Nothing kept from last time.
    }
    return Math.max(this.best, Math.min(most, was));
  }
  private goTo(step: number): void {
    const g = this.gl!;
    g.tier = Math.max(this.best, Math.min(STEPS.length - 1, step));
    g.resize(this.wanted);
    this.slow.good = 0;
    this.slow.n = -8;
    this.slow.sum = 0;
    try {
      localStorage.setItem('aether.litstep', String(g.tier));
    } catch {
      // It will be found again.
    }
  }
  /**
   * Watch how long frames take, and draw less if this machine can't keep up. When there has been room to spare for a
   * good while it is tried one step up again, but only as a new place opens, where nobody can see it change; if that
   * was too much it comes straight back, and waits three times as long before it tries again.
   */
  private pace(): void {
    const s = this.slow;
    const now = performance.now();
    const d = now - s.last;
    s.last = now;
    if (!this.gl || this.steady) return;
    // (One long frame, a place being built or the page put away, is not a slow machine. Two together are.)
    const long = d > 400;
    if (long && !s.long) {
      s.long = true;
      return;
    }
    s.long = long;
    if (++s.n <= 0) return;
    s.sum += Math.min(d, long ? 400 : 100);
    const avg = s.sum / s.n;
    if (s.n < (avg > 70 ? 12 : 50)) return;
    s.n = 0;
    s.sum = 0;
    const at = this.gl.tier;
    // A big page has to keep up with the screen; a small one only has to move.
    if (avg > [25, 25, 28, 34, 42][at] && at < STEPS.length - 1) {
      if (now - s.up < 20000) s.rest = Math.min(900000, s.rest * 3);
      s.not = now + s.rest;
      // Drawing less, and the frames came no quicker: it is the screen that is slow (30 a second, to save a battery), not the drawing.
      // (Asked twice: a screen shows a frame on its own beat, and one step less may only just miss the next.)
      s.same = s.was && avg < 36 && Math.abs(avg - s.was) < s.was * 0.05 ? s.same + 1 : 0;
      if (s.same >= 2) {
        s.capped = avg;
        s.was = s.same = 0;
        this.goTo(Math.max(this.best, at - 2));
        return;
      }
      if (s.capped && Math.abs(avg - s.capped) < s.capped * 0.05) return;
      s.capped = 0;
      s.was = avg;
      this.goTo(at + (avg > 70 ? 2 : 1));
    } else s.good = avg < 18.5 ? s.good + 1 : 0;
  }
  /** A new place is opening: the moment to try for a better picture, if there has been room for one. */
  private roomToSpare(): void {
    const s = this.slow;
    const now = performance.now();
    if (!this.gl || this.steady || this.gl.tier <= this.best || s.good < 10 || now < s.not) return;
    s.up = now;
    this.goTo(this.gl.tier - 1);
  }

  /** How everyone is moving, kept between frames. */
  private rigs = new Map<string, Rig>();
  private lastT = 0;
  private frameNo = 0;

  /** Whether whoever is standing there is in a fight. */
  private armed = false;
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
      const fy = Math.min(VIEW.h - 8, (st.y + st.h + (st.lift ?? 0)) * 9 - 2);
      const at: P3 = st.at ? [st.at[0], st.at[1], st.at[2]] : groundAt(fx, fy);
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
      else if (st.lift) at[1] = st.lift * 9 * pxm;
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
        rig.dim = rig.dim < 0 ? (st.dark ? 1 : 0) : rig.dim + ((st.dark ? 1 : 0) - rig.dim) * (1 - Math.exp(-dt * 4));
        fig.dim = rig.dim > 0.01 ? rig.dim : 0;
        if (foe && st.dying > 0) fall(fig, st.death ?? 'collapse', st.dying, t, seed);
        fig.air = Math.max(-1.6, Math.min(2.2, wind * -f + (rig.rootV * 0.5 + (dt > 0 ? (gone * face) / dt : 0) * 0.32) * (rig.lay < 0.5 ? 1 : 0)));
        moving.rig = rig;
        moving.dt = dt;
        moving.t = t;
        moving.seed = seed;
        // Cloth trails whatever the body does.
        const drag = (rig.rootV * 0.5 + (dt > 0 ? (gone * face) / dt : 0) * 0.32) * (rig.lay < 0.5 ? 1 : 0);
        const act: Act = { t: t + seed, pose: st.pose === 'walk' ? 'walk' : st.pose, from: st.from, k: st.k, wind: Math.max(-1.6, Math.min(2.2, wind * -f + drag)), flame: st.key === 'sera' ? (st.flame ?? flame) * (1 - rig.lay) : 1 - rig.lay, palms: st.palms, weapon: st.weapon, seed, style: st.style, going: rig.going, phase: rig.phase, armed: this.armed, state: st.state, hp: st.hp };
        body.draw(fig, act);
        moving.rig = null;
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
      if (st.sunk && st.sunk > 0 && Math.floor(t * 1.1 + seed) !== Math.floor((t - dt) * 1.1 + seed) && this.ripples.length < 8) this.ripples.push({ x: at[0], z: at[2] + 0.1, t });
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
            for (let k = 0; k < 3; k++) {
              const v = faint ? this.rows[r + k] + (rf[k] - this.rows[r + k]) * 0.3 : this.rows[r + k];
              o[p + k] = (v * v) / 255;
            }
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
  walk(f: { t: number; wind: number; rain: number; storm?: boolean; quiet?: boolean; talk?: boolean }): void {
    const g = this.blind ? null : this.gl;
    if (!g) return;
    this.pace();
    setView('walk');
    if (this.wanted) g.resize(this.wanted);
    const st = litStage;
    CAM.x = st.exact * 6 * metre(0);
    // The street was painted on whole cells; it and everyone on it slide the odd part of one, so nothing steps.
    const odd = (st.exact - st.cam) * 6;
    const flooded = st.cam + 80 < st.flood;
    const room = ROOMS[st.street];
    // Vell's own streets are built, house by house (fronts.ts).
    const town = !room && fronts.on && isBuilt(st.street);
    // The tall insides are built too (insides.ts): the painting is not hung at all.
    const inside = !room && INSIDES.has(st.street);
    const spec: StreetSpec = inside ? { ...STREET[st.street], ...(st.street === 'tower' || st.street === 'topview' ? { ...WATER, wet: 1, indoor: true } : {}) } : room ? { ...room.ground, indoor: true } : town && st.street === 'steps' ? { ...STREET.steps, ...WATER, wet: 1 } : flooded ? { ...(STREET[st.street] ?? STREET.row), ...WATER, wet: 1, grass: undefined } : STREET[st.street] ?? STREET.row;
    const t0 = performance.now();
    // The country is built (land.ts), and the painting behind it is only its sky.
    const country = !room && sea.on ? seaOf(st.street, st.light, st.cells, () => streetProps(st.street, st.cells, spec.wet).mesh) : !room && grove.on ? groveOf(st.street, st.light, st.cells, () => streetProps(st.street, st.cells, spec.wet, (x) => groveClear(st.street, x)).mesh) : !room && land.on ? landOf(st.street, st.light, st.cells, () => streetProps(st.street, st.cells, spec.wet).mesh) : !room && quarter.on ? townOf(st.street, st.light, st.cells, () => streetProps(st.street, st.cells, spec.wet).mesh) : null;
    const key = inside ? `in:${st.street}:${roomKey(st.light)}` : country ? country.key : `walk:${st.street}:${flooded}${town ? st.light + fronts.out : ''}${room && now.drowned ? ':drowned' : ''}`;
    let next: { mesh: Mesh; grass: Float32Array } | null = null;
    if (this.street !== key || this.placeKey !== '') {
      if (country) next = country;
      else {
        // (The houses are the walk's own list: another list is another street.)
        const name = town ? key + JSON.stringify([fronts.houses, fronts.lamps, fronts.width]) : key;
        next = this.streets.get(name) ?? this.streets.put({
          key: name, grass: streetGrass(spec),
          mesh: room ? room.build() : inside ? insideMesh(streetProps(st.street, st.cells, spec.wet, (x) => clearInside(st.street, x)).mesh, st.street, st.light)
            : town ? buildFronts(streetProps(st.street, st.cells, spec.wet, (x) => clearOf(st.street, x)).mesh, st.street, st.light) : streetProps(st.street, st.cells, spec.wet).mesh,
        });
      }
      // What took long to build is handed over in the next frame and drawn in the one after: three short waits, not
      // one long one. Until then the street is as it was, or the page is dark if they come from somewhere else.
      const { mesh } = next;
      if (!room) wild.see(mesh, st.cells);
      if (!mesh.pack && (this.holding === mesh || performance.now() - t0 > 12)) {
        if (this.holding === mesh) g.prepare(mesh, next.grass);
        this.holding = mesh;
        next = null;
        if (this.placeKey !== '' || this.standing !== st.street) {
          g.blank();
          return;
        }
      }
    }
    if (next) {
      this.roomToSpare();
      this.street = key;
      this.standing = st.street;
      this.holding = null;
      this.placeKey = '';
      this.place = null;
      g.setPlace(next.mesh, next.grass.length || !country ? next.grass : streetGrass(spec));
      wild.on(next.mesh);
      this.ripples = [];
    }
    // The water comes up a room by the room going down in it, a finger at a time.
    g.drop = room?.low?.() ?? 0;
    if (!room && !inside) {
      if (this.flatNew || this.matteIs !== 'flat') g.setMatte(this.flat);
      this.flatNew = false;
      this.matteIs = 'flat';
    }
    this.lights = [];
    const base = AIR[st.light] ?? AIR.night;
    const indoor = !!spec.indoor;
    const air: Air = room ? room.air() : { ...base, sun: mul(base.sun, indoor ? 0.55 : 1), amb: mul(base.amb, indoor || st.light === 'night' ? 1.5 : 1), matteK: indoor ? 1.15 : { night: 0.85, dusk: 0.85, dawn: 1.0, day: 1.15 }[st.light] ?? 0.8 };
    // Out in the country by day there is nothing between them and the sun.
    if (country && st.light === 'day') {
      air.sun = mul(air.sun, 1.3);
      air.amb = mul(air.amb, 1.45);
      air.matteK *= 1.35;
    }
    // (From the top of the tower the city goes on a long way before the haze has it.)
    if (st.street === 'topview') Object.assign(air, { fogK: 0.012, fog: mul(base.fog, 0.45) });
    const z = country ? country.z : town ? farSheet(st.street) : -2.4;
    const m = metre(z);
    const W = (VIEW_W / 2) * m;
    const y = (py: number): number => CAM.h - (py - CAM.hz) * m;
    if (room) room.live(g, this.lights, f.t);
    else if (!inside) {
    const q = [[-W, y(423), 0, 1], [W, y(423), 1, 1], [W, y(0), 1, 0], [-W, y(0), 0, 0]].map(([x, yy, u, v]) => g.sheet.vert([CAM.x + x * 1.04 - (country ? 0 : odd * m), yy, z], [0, 0, 1], u, v, [1, 1, 1], 0, MAT.flat, 1, 1, 0)).map((ix, c) => {
      // A little wider than the page, its edge drawn out, so sliding never shows a gap.
      g.sheet.v[ix * 16 + 6] = c === 0 || c === 3 ? -0.02 : 1.02;
      return ix;
    });
    g.sheet.tri(q[0], q[1], q[2]);
    g.sheet.tri(q[0], q[2], q[3]);
    }
    // A lantern is a small thing under an open sky: at night strength it burns a pale coat white as it goes by.
    const byDay = indoor || room ? 1 : ({ day: 0.22, dawn: 0.55 }[st.light] ?? 1);
    const nth = new Map<string, number>();
    // Anyone whose feet are nowhere near the ground is up in the air over it, and not a long way off.
    const high = (a: Actor): boolean => !room && a.y + a.h < 38;
    const stands = st.actors.map((a): Stand => ({
      uid: nameless(a.kind + a.key + (a.style ? `${a.style.coat},${a.style.trim},${a.style.head},${a.style.prop ?? ''}` : ''), nth),
      walker: true, key: a.key, side: a.kind === 'foe' ? 'foes' : 'party', x: a.x - odd / 6, y: high(a) ? 44 - a.h : a.kind === 'folk' ? a.y - 1.1 : a.y, w: a.w, h: a.h, pose: a.pose as LitPose, from: null, k: 1, hurt: a.hurt ? 0.4 : 0, dying: a.dying, dark: false,
      unmade: a.unmade, palms: a.palms, weapon: '', flip: a.flip, flame: a.lantern ? st.flame * byDay : 0, style: a.style, sunk: high(a) ? (a.y + a.h - 44) * 9 * metre(0) : room ? (st.street === 'court' ? now.deep : 0) - (now.rise[a.key] ?? 0)  : inside ? Math.max(0, Math.min(0.42, (st.flood - a.x - 6 - st.cam) * 0.05)) : 0.42 * Math.max(0, Math.min(1, (st.flood - a.x - 6 - st.cam) / 7)), death: a.dying ? 'unravel' : undefined, down: a.pose === 'fallen',
    }));
    // Whoever hangs in the air (a Warden in the nave, a bell over the water) is up in it, a step behind the company:
    // read as standing on the ground, their feet would put them a street away.
    if (inside) for (const a of stands) {
      const foot = (a.y + a.h) * 9 - 2;
      if (foot > 376) continue;
      const back = CAM.d + 1;
      a.sunk = (foot - CAM.hz) * (back / CAM.f) - CAM.h;
      a.y = (CAM.hz + (CAM.f * CAM.h) / back + 2) / 9 - a.h;
    }
    const inCourt = st.street === 'court';
    const wet = inCourt ? now.wet : Math.min(1, spec.wet + (indoor ? 0 : f.rain * 0.45));
    const push = this.stand(stands, f.t, room?.wind ? room.wind(f.t) : indoor ? f.wind * 0.15 : f.wind, wet, st.flame);
    // Whoever writes on the street this frame has the pen, and does not write over anyone stood in front.
    pen.g = g;
    pen.hidden = (px, py) => {
      for (const a of stands) {
        const down = (py - a.y * 9) / (a.h * 9);
        // (One of the company is narrow at the head and wide at the hem; anything else is taken for as wide as it stands.)
        if (down >= 0 && down < 1 && Math.abs(px - (a.x + a.w / 2) * 6) < (a.side === 'foes' ? a.w / 2 - 1 : a.w * (0.15 + 0.22 * down)) * 6) return true;
      }
      return false;
    };
    if (country) {
      landLamps(country, this.lights, f.t);
      country.live({ m: g.dyn, lights: this.lights, t: f.t, wind: f.wind, letter: (x, y2, size, ch, c, turn, solid) => g.letter(x, y2, size, ch, c, turn, solid), disc: (x, y2, size, c) => g.disc(x, y2, size, c) });
    }
    if (town) {
      if (st.street === 'steps') ferrymen(g.dyn, this.lights, f.t);
      frontLights(this.lights, st.street, st.light, f.t);
      frontSigns(st.street);
    }
    if (inside) insideMoves(g.dyn, this.lights, st.street, st.light, f.t);
    // Whatever small thing is about, behind them all (wild/index.ts): told how things stand, moved, and drawn.
    const n = wild.now;
    n.t = f.t;
    n.street = st.street;
    n.light = st.light;
    n.cells = st.cells;
    n.camX = CAM.x;
    n.wind = f.wind;
    n.rain = indoor ? 0 : f.rain;
    n.storm = !indoor && !!f.storm;
    n.bolt = indoor ? 0 : strike();
    n.quiet = !!f.quiet;
    n.talk = !!f.talk;
    // (Under the sea, in somebody's memory, or in the middle of what the place is remembered for.)
    n.shut = !!room || (land.on && land.past) || (quarter.on && quarter.drowned) || (grove.on && (grove.wet || grove.gone > 0)) || (inside && (hour.split || hour.releasing || hour.echoed || hour.dark || (hour.wreck && st.street === 'evertower')));
    n.water = (country?.ground ?? spec).kind === GROUND.water;
    n.roofed = indoor || st.street === 'canal';
    n.flood = st.flood > 0 && !inside ? (st.flood * 6 - 480) * metre(0) : -1e9;
    n.far = z;
    n.free = grove.on && grove.quiet;
    n.stands = stands;
    n.lights = this.lights;
    wild.tick(n);
    wild.draw(g.dyn, this.lights, f.wind);
    for (let i = 0; i < wild.dropped && this.ripples.length < 8; i++) this.ripples.push({ x: wild.drops[i * 2], z: wild.drops[i * 2 + 1], t: f.t });
    if (!room && !inside) for (const q of this.signs) {
      // Anyone standing in front of a sign hides it.
      if (stands.some((a) => q.x >= a.x + 1 && q.x < a.x + a.w - 1 && q.y >= a.y && q.y < a.y + a.h)) continue;
      g.letter(q.x * 6 + 3 - odd, q.y * 9 + 4.5, 9, q.ch, mul(byInk(q.ink), 1.1));
    }
    const hit = indoor ? 0 : strike();
    if (!indoor) {
      const { wasSky } = this.scene;
      boltOver(g, hit, (cx, cy) => cx >= 0 && cx < 160 && cy >= 0 && cy < 47 && wasSky[cy * 160 + cx] > 0 && !(town && housed(st.street, cx, cy)), odd);
      this.rainOn(f.t, f.rain, f.wind);
    }
    this.ripples = this.ripples.filter((r) => f.t - r.t < 1.6).slice(-8);
    g.draw({
      t: f.t, air: struck(air, hit), ground: inCourt && now.deep > 0 ? { kind: GROUND.water, a: [0.045, 0.06, 0.11], b: spec.b, wet: 1 } : country?.ground ?? { kind: spec.kind, a: spec.a, b: spec.b, wet }, lights: this.lights, wind: f.wind, rain: indoor ? 0 : f.rain, push: push.slice(0, 8),
      ripples: this.ripples.map((r) => [r.x, r.z, (f.t - r.t) * 0.9, 1 - (f.t - r.t) / 1.6]), shake: [0, 0], gust: gustOf(f.t, indoor ? f.wind * 0.12 : f.wind), sky: indoor ? [0, 0, 0, 0] : this.sky(f.t, f.rain, 1.4, f.wind), flash: 46 * now.white ** 3, flashC: [1, 0.97, 0.9], heads: true, wrap: country?.wrap ?? 16, flatK: indoor ? 1.5 : { night: 1.15, dusk: 0.85, dawn: 0.6, day: 0.34 }[st.light] ?? 1,
      // The darkest inks brought up enough to see a wall by; paper and paint are left as they are.
      lift: indoor ? 2.7 : { night: 1.8, dusk: 2.3 }[st.light] ?? 1.15,
    });
  }

  /** Which street stands there now, and one that is built and not yet handed over. */
  private standing = '';
  private holding: Mesh | null = null;
  /** The streets and rooms lately walked, as they were built. */
  private streets = new Shelf<{ key: string; mesh: Mesh; grass: Float32Array }>();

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
    const g = this.blind ? null : this.gl;
    if (!g) return;
    this.pace();
    setView('battle');
    CAM.x = 0;
    if (f.placeKey !== this.placeKey || !this.place) {
      this.roomToSpare();
      this.street = '';
      this.placeKey = f.placeKey;
      // The last few places are kept: a list gone up and down, a page turned back to the fight it came from.
      const name = `${f.placeKey}|${f.place.fog}|${f.place.rain}`;
      let kept = this.places.get(name);
      let slow = false;
      this.places.delete(name);
      if (!kept || kept.mesh.gone) {
        const from = performance.now();
        kept = buildPlace(f.place);
        overhead.seeField(kept.mesh);
        slow = performance.now() - from > 12;
        if (this.places.size > 4) this.places.delete(this.places.keys().next().value!);
      }
      this.places.set(name, kept);
      if (slow) {
        // (Drawn in the next frame: this one has been long enough.)
        g.prepare(kept.mesh, kept.grass);
        this.placeKey = '';
        g.blank();
        return;
      }
      this.place = kept;
      g.setPlace(this.place.mesh, this.place.grass);
      overhead.on(this.place.mesh);
      this.lastMatte = -9;
      this.baking = null;
      this.ripples = [];
    }
    if (!f.place.indoor) {
      // (Nothing up yet: the sky is dark, and comes up out of it when it is painted.)
      const first = this.lastMatte < 0 || (this.matteIs !== 'vista' && this.matteIs !== 'dark');
      if (!this.baking && (first || Math.abs(f.t - this.lastMatte) > 5)) {
        this.lastMatte = f.t;
        this.baking = this.baker(f);
        if (first && !this.work(this.baking)) {
          g.setMatte(new Uint8Array(320 * 152 * 4));
          this.matteIs = 'dark';
          this.skyAt = f.t;
        }
      }
      // As much as there is time for when there is nothing up yet; a step a frame after that.
      if (this.baking && !first) {
        const dark = this.matteIs === 'dark';
        if (dark) this.skyAt = f.t;
        if (dark ? this.work(this.baking) : this.baking.next().done) this.baking = null;
      } else if (this.baking && this.matteIs !== 'dark') this.baking = null;
    }
    if (f.page) {
      // The same place at the same size, its people's feet put on another line of the page.
      setView('page', f.page.foot - 185);
      CAM.x = (VIEW_W / 2 - f.page.x) * metre(-0.4);
    }
    // (Before it is drawn, not after: a canvas given a new size is wiped.)
    if (this.wanted) g.resize(this.wanted);
    const pl = this.place;
    if (pl.eye !== undefined) CAM.x = pl.eye;
    this.lights = [];
    // Indoors there is only a draught.
    const wind = f.place.indoor ? f.wind * 0.15 : f.wind;
    const gust = gustOf(f.t, wind);
    this.armed = !f.placeKey.startsWith('view:');
    const push = this.stand(f.stands, f.t, wind, pl.ground.wet, f.flame / 3);
    this.armed = false;
    // The houses Ilm has read stand up behind the street, lit.
    f.houses.forEach((k, i) => {
      const e = 1 - (1 - k) ** 3;
      const h = 2.1 + ((i * 5) % 4) * 0.22;
      // Behind Ilm, and all six of them short of him.
      const x = -7.9 + i * 1.1;
      const fig = new Fig(g.dyn, this.lights, [x, -h * 1.5 * (1 - e), -6.4], 1.1, 1, 0, 0.06);
      const wall = mul(mixc(C.lilac, C.plum, 0.4 + (i % 3) * 0.15), 0.55);
      fig.box([0, h / 2, 0], [0.5, h / 2, 0.4], { c: wall, mat: MAT.stone, rim: 0 });
      // A gable to the street, a slab of slates down each side of it, a chimney, a door: a house, not the front of one.
      fig.strip([[0, h - 0.01, 0.4], [0, h + 0.5, 0.4]], [1.0, 0.02], [1, 0, 0], { c: wall, mat: MAT.stone });
      const slate = mul(mixc(C.plum, C.slate, 0.45 + 0.12 * (i % 3)), 0.85);
      for (const s of [-1, 1]) fig.box([s * 0.27, h + 0.23, 0.0], [0.38, 0.035, 0.5], { c: slate, mat: MAT.stone }, [s * 0.5, -0.5, 0], [s * 0.5, 0.5, 0]);
      fig.box([i % 2 ? 0.28 : -0.28, h + 0.5, -0.1], [0.075, 0.26, 0.075], { c: mul(wall, 0.8), mat: MAT.stone, rim: 0 });
      fig.box([0, 0.27, 0.4], [0.13, 0.27, 0.02], { c: mul(C.brass, 0.35), mat: MAT.wood });
      fig.box([0, 0.03, 0.47], [0.2, 0.03, 0.08], { c: mul(C.dust, 0.6), mat: MAT.stone });
      const lit = 0.9 * e * (0.9 + 0.1 * Math.sin(f.t * 2 + i));
      const pane = (wx: number, wy: number, w: number, hh: number): void => {
        fig.box([wx, wy, 0.405], [w + 0.025, hh + 0.025, 0.012], { c: mul(C.brass, 0.4), mat: MAT.wood, rim: 0 });
        fig.box([wx, wy, 0.415], [w, hh, 0.012], { c: C.gold, mat: MAT.paper, glow: lit * (0.92 + 0.08 * Math.sin(f.t * 3.1 + wx * 9 + wy)) });
        fig.box([wx, wy, 0.43], [0.008, hh, 0.004], { c: mul(C.brass, 0.3), mat: MAT.wood, rim: 0 });
        fig.box([wx, wy, 0.43], [w, 0.008, 0.004], { c: mul(C.brass, 0.3), mat: MAT.wood, rim: 0 });
        fig.box([wx, wy - hh - 0.035, 0.43], [w + 0.04, 0.015, 0.03], { c: mul(C.dust, 0.6), mat: MAT.stone, rim: 0 });
      };
      for (let q = 0; q < 2; q++) for (const wx of [-0.27, 0.27]) if (0.72 + q * 0.78 < h - 0.2) pane(wx, 0.72 + q * 0.78, 0.1, 0.16);
      pane(0, h + 0.12, 0.06, 0.08);
      if (i % 2 === 0 && this.lights.length < 7) this.lights.push({ p: [x, 1.0, -5.3], r: 2.1, c: mul([1.7, 1.0, 0.42], e) });
    });
    const hit = f.place.indoor ? 0 : strike();
    boltFar(g, hit);
    // What a move is doing in the air lights whoever is near it.
    this.spells.draw(g, f.fx, f.t);
    if (f.marks) this.marks.draw(g, this.lights, f.marks, f.t);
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
    pl.live?.(g, this.lights, f.t, (x, y) => f.stands.some((s) => x > (s.x + 1) * 6 && x < (s.x + s.w - 1) * 6 && y > s.y * 9 && y < (s.y + s.h) * 9));
    // Something going over, a long way behind them (never in a picture of a place: only in a fight).
    if (!f.page && !f.placeKey.startsWith('view:')) {
      overhead.fight({ t: f.t, key: f.placeKey, place: f.place, wind, bolt: hit, camX: CAM.x, stands: f.stands });
      overhead.draw(g.dyn, this.lights, wind);
    }
    for (const l of pl.lamps) {
      const [dx, dy] = l.hang ? swayAt(l.p[0], l.hang, gust) : [0, 0];
      const gut = Math.min(1, Math.abs(wind)) * (0.5 + 0.5 * Math.sin(f.t * 19 + l.seed * 7) * Math.sin(f.t * 11.3 + l.seed * 3));
      this.lights.push({ p: [l.p[0] + dx, l.p[1] + dy, l.p[2]], r: l.r, c: mul(l.c, (1 + 0.07 * Math.sin(f.t * 7.3 + l.seed * 5) + 0.05 * Math.sin(f.t * 13 + l.seed)) * (1 - 0.24 * gut)) });
    }
    this.ripples = this.ripples.filter((r) => f.t - r.t < 1.6).slice(-8);
    g.draw({
      t: f.t,
      air: struck({ ...pl.air, matteK: pl.air.matteK * Math.max(0, Math.min(1, (f.t - this.skyAt) / 0.5)), tint: f.up === undefined ? pl.air.tint : mul(pl.air.tint, f.up) }, hit),
      ground: pl.ground,
      gap: pl.gap,
      heads: f.heads,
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
    const g = this.blind ? null : this.gl;
    if (!g) return;
    this.pace();
    setView('title');
    if (this.wanted) g.resize(this.wanted);
    CAM.x = 0;
    if (this.front?.mesh.gone) this.front = null;
    const here = (this.front ??= titlePlace());
    if (this.placeKey !== 'title' || this.matteIs !== 'title') {
      this.placeKey = 'title';
      this.street = '';
      this.place = null;
      this.baking = null;
      g.setPlace(here.mesh, NO_HEIGHT);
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
    // (Never from black: the first frame there is, is already the gate at night.)
    const e = 0.34 + 0.66 * f.up * f.up * (3 - 2 * f.up);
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
  private risen = -9;
  /** What is being made a piece at a time: one thing at once. */
  private job: { key: string; steps: Steps<ReturnType<Model['build']>> } | null = null;
  private keepModel(key: string, it: ReturnType<Model['build']>): void {
    this.models.delete(key);
    if (this.models.size > 5) this.models.delete(this.models.keys().next().value!);
    this.models.set(key, it);
  }
  /** Get on with something somebody is waiting for, for most of a frame: what it came to, or null if it isn't done. */
  private work<T>(steps: Steps<T>): { value: T } | null {
    // (Frames spent on this say nothing about how quick the drawing is.)
    this.slow.n = Math.min(this.slow.n, -2);
    this.slow.sum = 0;
    const until = performance.now() + 22;
    for (;;) {
      const r = steps.next();
      if (r.done) return { value: r.value };
      if (performance.now() >= until) return null;
    }
  }
  /** Make something that will soon be wanted, in the moments when there is nothing else to do. */
  ahead(f: Model): void {
    const had = this.models.get(f.key);
    if (!this.gl || this.blind || this.job || !f.steps || (had && !had.mesh.gone) || typeof requestIdleCallback !== 'function') return;
    const job = (this.job = { key: f.key, steps: f.steps() });
    const go = (d: IdleDeadline): void => {
      while (this.job === job) {
        if (d.timeRemaining() < 4) {
          requestIdleCallback(go);
          return;
        }
        const r = job.steps.next();
        if (!r.done) continue;
        this.job = null;
        this.keepModel(f.key, r.value);
      }
    };
    requestIdleCallback(go);
  }
  /** A model on the page: the city from above, the whole country, a stall. */
  model(f: Model): void {
    const g = this.blind ? null : this.gl;
    if (!g) return;
    this.pace();
    setView(f.view ?? 'page', f.hz, f.h);
    if (this.wanted) g.resize(this.wanted);
    CAM.x = f.camX ?? 0;
    if (this.placeKey !== 'model' || this.modelKey !== f.key) {
      let it = this.models.get(f.key);
      if (!it || it.mesh.gone) {
        if (f.steps) {
          // It takes long enough to be felt: the page is dark while it is made, goes on answering, and comes up after.
          if (this.job?.key !== f.key) this.job = { key: f.key, steps: f.steps() };
          const made = this.work(this.job.steps);
          if (!made) {
            this.placeKey = 'building';
            this.risen = f.t;
            g.blank();
            return;
          }
          this.job = null;
          it = made.value;
        } else it = f.build();
        this.keepModel(f.key, it);
      }
      // (A big one is made in one frame, handed over in the next and drawn in the one after.)
      if (!it.mesh.pack && it.mesh.nv > 12000) {
        if (this.holding === it.mesh) g.prepare(it.mesh, it.grass ?? new Float32Array(0));
        this.holding = it.mesh;
        this.placeKey = 'building';
        this.risen = f.t;
        g.blank();
        return;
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
    // (Looked at now, it is the youngest: whatever is made meanwhile never pushes out what is on the page.)
    this.models.delete(f.key);
    this.models.set(f.key, it);
    if (f.x !== undefined) CAM.x = (VIEW_W / 2 - f.x) * metre(0);
    this.lights = [];
    const gust = gustOf(f.t, f.wind);
    const push = f.stands ? this.stand(f.stands, f.t, f.wind, f.ground.wet, 1) : [];
    f.live?.(g, this.lights, gust);
    for (const l of it.lamps ?? []) this.lights.push({ ...l, c: mul(l.c, 1 + 0.07 * Math.sin(f.t * 7.3 + l.seed * 5) + 0.05 * Math.sin(f.t * 13 + l.seed)) });
    const e = (f.up ?? 1) * Math.max(0, Math.min(1, (f.t - this.risen) / 0.35));
    g.draw({
      t: f.t, air: struck({ ...f.air, tint: mul(f.air.tint, e) }, f.cloud ? strike() * 0.7 : 0), ground: f.ground, lights: this.lights, wind: f.wind, rain: f.rain ?? 0, push: push.slice(0, 8), ripples: f.ripples ?? [], shake: [0, 0], gust,
      sky: f.cloud ? this.sky(f.t, f.rain ?? 0, f.cloud, f.wind) : [0, 0, 0, 0], flash: 0, flashC: [0, 0, 0], gap: f.gap, heads: f.heads,
    });
  }

  /**
   * On a page seen as a street is: who stands at this cell of it, on the line the company walks, stands where? `on` takes
   * how many rows the floor has risen there; `cell` is how far along the hall that really is, on the wall behind them.
   */
  along(cell: number, cam: number): { cell: number; on: (rows: number) => P3 } {
    const x = cam * CELL + (cell * 6 - VIEW_W / 2) * metre(WAY);
    return { cell: cellAt(x), on: (rows) => [x, riseOf(rows), WAY] };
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

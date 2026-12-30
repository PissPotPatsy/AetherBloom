// What moves in the two carved halls on the lit page: the light, the carvings while light is on them, the writing, the
// aether, the water that climbs, the round door, and every window of Lethe. The stone itself is in hallstone.ts.

import { C, Fig, mixc, mul } from './body';
import { Air, CAM, LitGL, MAT, Mesh, P3, PointLight, RGB, STRIDE, VIEW, VIEW_W, metre, toPage } from './gl';
import { BACKED, CHANNEL, CELL, Chisel, DEEP, HallPlan, HallStone, LENS, PIT, WALL, WELL_Z, alongAt, cellAt, hallFight, hallStone, highAt, rnd, riseOf, wetAt } from './hallstone';
import type { Model, Stand } from './index';
import type { Place } from './place';

const { sin, cos, floor, max, min, abs, PI, round, exp } = Math;
const TAU = PI * 2;
const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => {
  const k = c01(v);
  return k * k * (3 - 2 * k);
};
const frac = (v: number): number => v - floor(v);

/** What the gallery knows, for the page to be drawn by. */
export interface HallView {
  t: number;
  plan: HallPlan;
  /** The cell at the left of the page, and between cells. */
  cam: number;
  /** Seconds since Radiance filled the hall: -1 never, Infinity long ago. */
  radiant: number;
  /** How much of the overlook's view has lit for them, 0 to 1. */
  awe: number;
  /** The gallery's own light at a cell of the page: what is read, and what plays, goes by this. */
  light: (x: number, y: number) => number;
  /** How far a carving has played; cut it. */
  play: (k: number) => number;
  cut: (k: number, c: Chisel) => void;
  shown: (k: number) => boolean;
  /** What is written over a panel: letters by line, already in the script or in English, and how each is inked. */
  words: (k: number) => { title: string; /** How many letters of the title are in English. */ titled: number; read: boolean; lines: string[]; upTo: number };
  script: (s: string) => string;
  woke: (k: number) => boolean;
  /** The round door: how far its word has been read, 0 to 1, and whether it has gone aside. */
  word: number;
  open: boolean;
  /** Sera first. */
  stands: Stand[];
  /** Lethe's own people going by: where, and how much of them can be seen. */
  folk: Array<{ x: number; k: number; aside: boolean; n: number }>;
}

/** How much of Lethe can be seen from here: all of it under Radiance, some of it wherever the hall opens over the pit. */
function seen(p: HallPlan, middle: number, radiant: number, awe: number): { R: number; k: number } {
  const R = radiant < 0 ? 0 : radiant === Infinity ? 1 : smooth(radiant / 2.6);
  const over = p.overlook && p.bridge ? smooth((middle - p.overlook[0] + 110) / 110) * (1 - smooth((middle - p.bridge[1] - 10) / 90)) : 0;
  // (And again at the hall's far end, where there is no more hall.)
  const end = p.grand ? 0.6 * smooth((middle - (p.length - 150)) / 60) : 0;
  return { R, k: max(R, over * (0.62 + 0.53 * awe), end) };
}

function airOf(p: HallPlan, middle: number, R: number, k: number): Air {
  const o = max(0, k - R);
  const side = p.lens !== undefined ? max(-1, min(1, (p.lens - middle) / 70)) : 0;
  const sum = (a: RGB, b: RGB, kb: number, c: RGB, kc: number): RGB => [a[0] + b[0] * kb + c[0] * kc, a[1] + b[1] * kb + c[1] * kc, a[2] + b[2] * kb + c[2] * kc];
  return {
    // A little cold comes down from somewhere; the Lens throws its light along the floor, up every edge that faces it.
    sunDir: R > 0.02 ? [side * 1.1 * R, 0.75 - 0.4 * R, 0.6] : [-0.35, 0.75, 0.55],
    sun: sum([0.09, 0.115, 0.175], [2.1, 1.4, 0.68], R, [0.2, 0.3, 0.36], o),
    amb: sum([0.024, 0.03, 0.054], [0.14, 0.105, 0.078], R, [0.03, 0.05, 0.06], o),
    fog: sum([0.012, 0.017, 0.034], [0.25, 0.2, 0.17], R, [0.14, 0.27, 0.33], o),
    fogK: 0.03 - 0.012 * min(1, o), matteK: 1, tint: mul([1, 0.985, 0.98], 1 + 0.36 * (1 - R) * (1 - min(1, o))),
  };
}

// ------------------------------------------------------------------ pieces

function face(m: Mesh, x0: number, y0: number, x1: number, y1: number, z: number, u: number, v: number, c: RGB, glow: number, mat: number, gs: number): void {
  const o = m.nv;
  m.room(4);
  const w = x1 - x0;
  const h = y1 - y0;
  m.put(x0, y0, z, 0, 0, 1, u, v, c[0], c[1], c[2], glow, mat, gs, 1, 0);
  m.put(x1, y0, z, 0, 0, 1, u + w, v, c[0], c[1], c[2], glow, mat, gs, 1, 0);
  m.put(x1, y1, z, 0, 0, 1, u + w, v + h, c[0], c[1], c[2], glow, mat, gs, 1, 0);
  m.put(x0, y1, z, 0, 0, 1, u, v + h, c[0], c[1], c[2], glow, mat, gs, 1, 0);
  m.tri(o, o + 1, o + 2);
  m.tri(o, o + 2, o + 3);
}

/** Water going up: a round of it, from the dark to the roof, its letters running with it. */
function rising(m: Mesh, x: number, y0: number, y1: number, z: number, r: number, t: number, speed: number, k: number, gs: number): void {
  const N = 7;
  const V = 10;
  const first = m.nv;
  for (let j = 0; j <= V; j++) {
    const y = y0 + ((y1 - y0) * j) / V;
    for (let i = 0; i <= N; i++) {
      const a = -PI / 2 + (i / N) * PI;
      const wob = 1 + 0.12 * sin(y * 2.1 - t * 3 + i * 1.7);
      const lit = 0.55 + 0.45 * sin(i * 2.4 + y * 0.8 - t * 2.2);
      const swell = 1 + 0.35 * sin(y * 0.9 + t * 0.8) + (y < 0.6 ? (0.6 - y) * 0.12 : 0);
      m.put(x + sin(a) * r * wob * swell + sin(y * 1.1 - t * 1.3) * r * 0.5, y, z + cos(a) * r, sin(a), 0, cos(a), a * r * 1.4, y - t * speed, C.frost[0] * (0.5 + 0.5 * lit), C.frost[1] * (0.5 + 0.5 * lit), C.frost[2] * (0.6 + 0.4 * lit), k * (0.12 + 0.5 * lit * lit), MAT.water, gs, i === 0 || i === N ? 0.45 : 1, 1);
    }
  }
  const W = N + 1;
  for (let j = 0; j < V; j++)
    for (let i = 0; i < N; i++) {
      const a = first + j * W + i;
      m.tri(a, a + 1, a + W);
      m.tri(a + 1, a + W + 1, a + W);
    }
}

/** Copy a mesh in, turned about its middle and put somewhere. */
function stamp(to: Mesh, from: Mesh, at: P3, turn: number): void {
  const o0 = to.room(from.nv);
  const c = cos(turn);
  const s = sin(turn);
  const v = to.v;
  v.set(from.v.subarray(0, from.nv * STRIDE), o0);
  for (let o = o0; o < o0 + from.nv * STRIDE; o += STRIDE) {
    const x = v[o];
    const y = v[o + 1];
    const nx = v[o + 3];
    const ny = v[o + 4];
    v[o] = at[0] + x * c - y * s;
    v[o + 1] = at[1] + x * s + y * c;
    v[o + 2] += at[2];
    v[o + 3] = nx * c - ny * s;
    v[o + 4] = nx * s + ny * c;
  }
  const base = to.nv;
  to.nv += from.nv;
  for (let i = 0; i < from.ni; i += 3) to.tri(base + from.i[i], base + from.i[i + 1], base + from.i[i + 2]);
}

/** Behind everything: the cavern's far side, and the light that comes up it; then every window that is lit. */
function lethe(g: LitGL, lights: PointLight[], stone: HallStone, t: number, R: number, k: number, radiant: number, back = 0): void {
  if (k < 0.01) return;
  const m = g.dyn;
  const Z = -73;
  const mm = metre(Z);
  const half = (VIEW_W / 2) * mm * 1.04;
  const top = CAM.h + CAM.hz * mm;
  const low = CAM.h - (VIEW.h - CAM.hz) * mm - 1;
  const NX = 20;
  const NY = 10;
  const first = m.nv;
  m.room((NX + 1) * (NY + 1));
  const px = alongAt(PIT.cell);
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      const x = CAM.x - half + (i / NX) * half * 2;
      const y = low + (j / NY) * (top - low);
      const f = 1 - j / NY;
      // Brightest low down, over the pit; the rock takes it unevenly.
      const over = exp(-(((x - px) / 21) ** 2));
      const rock = 0.55 + 0.45 * sin(x * 0.31 + y * 0.22) * sin(x * 0.13 - y * 0.41 + 2);
      const v = k * (0.03 + 0.03 * over + f * f * (0.2 + 0.6 * over)) * (0.6 + 0.6 * rock);
      const warm = R * (1 - over * 0.7);
      const c: RGB = [v * (0.36 + 0.4 * warm), v * (0.62 + 0.02 * warm), v * (0.78 - 0.34 * warm)];
      m.put(x, y, Z, 0, 0, 1, x, y, c[0], c[1], c[2], 1.01, MAT.earth, 0.42, 1, 0);
    }
  const W = NX + 1;
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      const a = first + j * W + i;
      m.tri(a, a + 1, a + W);
      m.tri(a + 1, a + W + 1, a + W);
    }
  // The heart of it, at the very bottom, lighting every wall that looks down on it.
  const depth = -10.6;
  if (abs(px - CAM.x) < 45) lights.push({ p: [px, -8.5, PIT.z + back + 4], r: 17, c: mul([5.4, 9.6, 11], k) });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + t * 0.1;
    const [x, y] = toPage([px + cos(a) * 3, depth + 0.3, PIT.z + back + sin(a) * 3]);
    if (x > -150 && x < VIEW_W + 150) g.disc(x, y, 90 + 20 * sin(t * 0.7 + i), mul([0.5, 0.8, 0.9], 0.10 * k));
  }
  // The windows. Under Radiance they answer as the light reaches them, one after another.
  const front = radiant >= 0 && radiant !== Infinity ? radiant * 9 : 1e6;
  const lens = alongAt(352);
  for (const q of stone.panes) {
    const w = CAM.d - q.z;
    const dx = q.x - CAM.x;
    if (abs(dx) > (VIEW_W / 2 + 12) * (w / CAM.f)) continue;
    let on = k;
    if (front < 200) on = max(k - R, c01((front - abs(q.x - lens) - (-q.z) * 0.25) / 3));
    // Somebody goes by, or goes to bed.
    const tw = sin(t * (0.25 + q.s * 0.5) + q.s * 40);
    if (tw < -0.72) on *= 0.15;
    if (on < 0.05) continue;
    const pit = q.y < 0 ? 1.15 : 1;
    const c = mixc(C.gold, q.s > 0.75 ? C.ember : C.paper, 0.25);
    face(m, q.x - q.w, q.y - q.h, q.x + q.w, q.y + q.h, q.z, 0, 0, mul(c, 0.75 * on * pit), 1.02 + 0.25 * on, MAT.paper, 0.0036 * w);
  }
}

/** The bright things the hall has whoever is in it: water up the wall, the round door. */
function works(g: LitGL, lights: PointLight[], plan: HallPlan, stone: HallStone, t: number, k: number, roll: number, back: number, down: number): void {
  if (plan.upfall !== undefined) {
    const x = alongAt(plan.upfall);
    if (abs(x - CAM.x) < 11) {
      // Three strands of it, going round each other.
      for (let i = 0; i < 3; i++) {
        const a = t * 0.5 + (i / 3) * TAU;
        rising(g.dyn, x + cos(a) * 0.24, -12, 9, -5.3 + back + sin(a) * 0.2, 0.17 + 0.05 * i, t + i * 1.7, 2.1 + i * 0.5, 0.7, 0.085);
      }
      lights.push({ p: [x, 1.4 - down, -4.3 + back], r: 2.5, c: [0.75, 1.15, 1.45] });
      const [px, py] = toPage([x, -0.6, -4.9 + back]);
      for (let i = 0; i < 12; i++) {
        const f = frac(t * 0.8 + i / 12);
        g.letter(px + (rnd(i, 3) - 0.5) * 110, py + 20 - f * 70, 8, '\'', mul(C.frost, 0.9 * (1 - f)));
      }
    }
  }
  if (k > 0.05) for (const s of [-1, 1]) {
    const x = alongAt(PIT.cell) + s * 21;
    if (abs(x - CAM.x) < 38) rising(g.dyn, x, -12, 16, -63 + back, 0.9, t, 5, 0.9 * k, 0.33);
  }
  const d = stone.disc;
  if (d && roll < 1 && abs(d.at[0] - CAM.x) < 11) {
    // It rolls: as far round as it goes along.
    const along = roll * (d.r * 2 + 0.25);
    // (And back a little, into its slot, or its edge would come out through the names.)
    stamp(g.dyn, d.mesh, [d.at[0] + along, d.at[1], d.at[2] - 0.45 * roll], -along / d.r);
  }
}

/** The word on the round door, letter by letter as it is read; it goes aside with the stone. */
function wordOn(g: LitGL, lights: PointLight[], stone: HallStone, t: number, gone: number, word: number, script: (s: string) => string, hid: (x: number, y: number) => boolean, light: (x: number, y: number) => number): void {
  const d = stone.disc;
  if (!d || abs(d.at[0] - CAM.x) > 9 || gone > 0.9) return;
  const along = gone * (d.r * 2 + 0.25);
  let lit = 0;
  for (let i = 0; i < 40; i++) {
    const a = (i + 0.5) / 40;
    const an = a * TAU - PI + along / d.r;
    const X = cos(an) * 1.14 + along;
    const Y = -sin(an) * 1.14;
    if (Math.hypot(X, Y) > d.r - 0.12) continue;
    const [x, y] = toPage([d.at[0] + X, d.at[1] + Y, d.at[2] + 0.03]);
    const on = a < word;
    if (on) lit++;
    if (hid(x, y) || d.at[1] + Y < 0.2) continue;
    const L = light(max(0, min(159, floor(x / 6))), floor(y / 9));
    if (on) g.disc(x, y, 26, mul(C.gold, 0.3 + 0.08 * sin(t * 3 + i)));
    g.letter(x, y, 14, script('aeilnorstuvhm'[i % 13]), on ? mul(C.gold, 2.1) : mul(mixc(C.dust, C.brass, 0.4), 0.2 + 0.9 * min(1, L)));
  }
  if (lit) lights.push({ p: [d.at[0] + along * 0.4, d.at[1], d.at[2] + 0.9], r: 2.2, c: mul([2.0, 1.3, 0.5], lit / 40) });
}

// ------------------------------------------------------------------ the hall, walked

/** A few chisels, handed round: no more than a page's worth of panels is ever cut at once. */
const cuts: Array<{ key: string; play: number; used: number; c: Chisel }> = [];
let turn = 0;
function carving(v: HallView, k: number): Chisel {
  const key = `${v.plan.id}:${k}`;
  let q = cuts.find((e) => e.key === key);
  if (!q) {
    if (cuts.length < 4) cuts.push((q = { key, play: NaN, used: 0, c: new Chisel() }));
    else {
      q = cuts.reduce((a, b) => (a.used < b.used ? a : b));
      q.key = key;
      q.play = NaN;
    }
  }
  q.used = ++turn;
  const play = v.play(k);
  if (q.play !== play) {
    q.play = play;
    q.c.begin(v.plan.panels[k].x);
    v.cut(k, q.c);
    q.c.end();
  }
  return q.c;
}

/** The carving as it stands, with what is gilded in it only as bright as the light on it, and the shadows the lantern throws from it. */
function put(m: Mesh, from: Mesh, glow: (x: number) => number, lamp: P3 | null, R: number): void {
  if (!from.nv) return;
  const o0 = m.room(from.nv);
  const n = from.nv * STRIDE;
  m.v.set(from.v.subarray(0, n), o0);
  const v = m.v;
  for (let o = o0; o < o0 + n; o += STRIDE) if (v[o + 11] > 0) v[o + 11] *= glow(v[o]);
  let base = m.nv;
  m.nv += from.nv;
  for (let i = 0; i < from.ni; i += 3) m.tri(base + from.i[i], base + from.i[i + 1], base + from.i[i + 2]);
  if (!lamp) return;
  const s0 = m.room(from.nv);
  const w = m.v;
  w.set(from.v.subarray(0, n), s0);
  for (let o = s0; o < s0 + n; o += STRIDE) {
    const h = max(0, w[o + 2] - DEEP);
    const dx = w[o] - lamp[0];
    const dy = w[o + 1] - lamp[1];
    const near = max(0.35, lamp[2] - w[o + 2]);
    let k = h / near;
    const l = Math.hypot(dx, dy) * k;
    if (l > 0.34) k *= 0.34 / l;
    w[o] += dx * k;
    w[o + 1] += dy * k;
    w[o + 2] = DEEP + 0.004;
    w[o + 3] = 0;
    w[o + 4] = 0;
    w[o + 5] = 1;
    // (Under Radiance no shadow is all dark: there is light from everywhere.)
    w[o + 8] = 0.022 + 0.13 * R;
    w[o + 9] = 0.026 + 0.11 * R;
    w[o + 10] = 0.04 + 0.10 * R;
    w[o + 11] = 0;
    w[o + 12] = MAT.stone;
    w[o + 15] = 0;
  }
  base = m.nv;
  m.nv += from.nv;
  for (let i = 0; i < from.ni; i += 3) m.tri(base + from.i[i], base + from.i[i + 1], base + from.i[i + 2]);
}

let roll = { key: '', k: 0, t: 0 };

/** The hall as they walk it, for lit.model to draw. */
export function hallModel(v: HallView): Model {
  const p = v.plan;
  const stone = hallStone(p);
  const middle = v.cam + 80;
  const { R, k } = seen(p, middle, v.radiant, v.awe);
  // The door goes aside while they watch; come back later, it is already gone.
  if (roll.key !== p.id) roll = { key: p.id, k: v.open ? 1 : 0, t: v.t };
  const step = max(0, min(0.1, v.t - roll.t));
  roll.t = v.t;
  roll.k = v.open ? min(1, roll.k + step / 2.6) : 0;
  return {
    key: `hall:${p.id}`, heads: true,
    view: 'walk',
    camX: v.cam * CELL,
    hz: 0,
    h: 0,
    // (All of it goes to the chip, once, and only what can be seen of it is drawn. A fight in it wants it again.)
    build: () => {
      stone.mesh.keep = true;
      return { mesh: stone.mesh, grass: stone.grass };
    },
    air: airOf(p, middle, R, k),
    ground: { kind: 5, a: [0.2, 0.22, 0.3], b: [0.27, 0.28, 0.35], wet: 0.6 },
    gap: stone.gap,
    t: v.t,
    wind: 0.05,
    stands: v.stands,
    live: (g, lights) => live(g, lights, v, stone, R, k),
  };
}

function live(g: LitGL, lights: PointLight[], v: HallView, stone: HallStone, R: number, k: number): void {
  const m = g.dyn;
  const p = v.plan;
  const t = v.t;
  const lamp = lights[0] ? ([lights[0].p[0], lights[0].p[1], lights[0].p[2]] as P3) : null;
  // Her lantern reaches the wall whole: nothing in here has any other light to be seen by.
  if (lights[0]) {
    lights[0].r = 3.0;
    lights[0].c = mul(lights[0].c, 1.3);
  }
  const px = (cell: number): number => (cell - v.cam) * 6;
  const onPage = (cell: number, by: number): boolean => cell > v.cam - by && cell < v.cam + 160 + by;
  const hid = (x: number, y: number): boolean => v.stands.some((s) => x > (s.x + 1.5) * 6 && x < (s.x + s.w - 1.5) * 6 && y > (s.y + 0.5) * 9 && y < (s.y + s.h) * 9);
  const bins = new Float32Array(21);
  for (let i = 0; i <= 20; i++) bins[i] = v.light(min(159, i * 8), 20);
  const glow = (x: number): number => min(1.25, bins[max(0, min(20, round((cellAt(x) - v.cam) / 8)))] * 1.05);

  // The carvings, and the writing over them.
  p.panels.forEach((q, i) => {
    if (!onPage(q.x + q.w / 2, q.w / 2 + 4) || !v.shown(i)) return;
    const c = carving(v, i);
    const far = lamp ? max(0, abs(lamp[0] - alongAt(q.x + q.w / 2)) - (q.w / 2) * CELL) : 99;
    put(m, c.mesh, glow, lamp && far < 3 ? lamp : null, R);
    for (const l of c.letters) {
      const x = px(q.x + l.x) + 3;
      const y = (9 + l.y) * 9 + 4.5;
      const L = v.light(floor(x / 6), 9 + l.y);
      if (L < 0.12 || x < 0 || x > VIEW_W || hid(x, y)) continue;
      g.letter(x + 1.2, y + 1.5, 11.5, l.ch, [0, 0, 0], 0, min(0.8, L));
      g.letter(x, y, 11.5, l.ch, mul(mixc(C.gold, C.paper, 0.25), min(1.5, L * 1.25)));
    }
    const w = v.words(i);
    const print = (s: string, cx: number, y: number, size: number, ink: (at: number) => RGB): void => {
      const adv = size * 0.667;
      let x = cx - (s.length * adv) / 2 + adv / 2;
      for (let n = 0; n < s.length; n++, x += adv) {
        if (s[n] === ' ' || x < 2 || x > VIEW_W - 2) continue;
        const L = v.light(floor(x / 6), min(7, floor(y / 9)));
        if (L < 0.15) continue;
        const a = smooth((L - 0.12) / 0.5);
        g.letter(x + 0.9, y + 1.1, size, s[n], [0, 0, 0], 0, 0.75 * a);
        g.letter(x, y, size, s[n], mul(ink(n), 0.35 + 0.85 * a), 0, a);
      }
    };
    const mid = px(q.x + q.w / 2);
    const gold = mixc(C.gold, C.brass, 0.35);
    const n0 = Math.floor(w.titled);
    print([...w.title].map((ch, n) => (n < n0 ? ch : v.script(ch))).join(''), mid, 31.5, 9.5, (n) => (n < n0 ? (n === n0 - 1 && n0 < w.title.length ? mul(C.paper, 1.7) : w.read ? C.gold : C.bone) : gold));
    let left = w.upTo;
    w.lines.forEach((ln, j) => {
      const s = [...ln].map((ch, n) => (n < left ? ch : v.script(ch))).join('');
      const l0 = left;
      print(s, mid, 43 + j * 10.2, 9, (n) => (n < l0 ? (n >= l0 - 1 && l0 < 900 ? mul(C.paper, 1.5) : C.bone) : gold));
      left -= ln.length + 1;
    });
  });

  // The aether, breathing up out of its kerbs.
  for (const w of p.wells) {
    if (!onPage(w, 34)) continue;
    const x = alongAt(w);
    const breath = 0.75 + 0.25 * sin(t * 0.9 + w);
    const [hx, hy] = toPage([x, 0.1, WELL_Z]);
    lights.push({ p: [x, 0.95, WELL_Z - 0.15], r: 2.0, c: mul([0.85, 1.35, 1.7], breath) });
    g.disc(hx, hy, 95, mul([0.35, 0.62, 0.8], 0.55 * breath));
    g.disc(hx, hy - 70, 120, mul([0.2, 0.36, 0.5], 0.28 * breath));
    for (let i = 0; i < 22; i++) {
      const f = frac(t * (0.12 + rnd(i, w) * 0.1) + rnd(i, w + 1));
      const lx = hx + ((rnd(i, w + 2) - 0.5) * 9 + sin(t + i) * 1.5) * 6 * (0.35 + 0.65 * f);
      g.letter(lx, hy - f * 290, 10 - 3 * f, f > 0.7 ? '\'' : f > 0.35 ? ':' : '.', mul(C.frost, 1.3 * breath * (1 - f) * min(1, f * 8)));
    }
  }

  // The glass bowls: dark until the lantern is held up to them, and then they keep it.
  p.bowls.forEach((b, i) => {
    if (!onPage(b.x, 45)) return;
    const on = v.woke(i);
    const at: P3 = [alongAt(b.x), highAt(b.y + 0.3), WALL + 0.76];
    const f = new Fig(m, lights, at, 1, 1, 0, 0.045);
    const c = mixc(C.teal, C.frost, 0.5);
    f.tube([[0, -0.02, 0], [0, 0, 0], [0, 0.05, 0], [0, 0.15, 0], [0, 0.2, 0], [0, 0.21, 0], [0, 0.19, 0], [0, 0.05, 0]], [0.05, 0.12, 0.21, 0.28, 0.29, 0.27, 0.25, 0.1], { c: mul(c, on ? 0.9 : 0.4), mat: MAT.glass, glow: on ? 0.35 : 0.02, seg: 14 });
    if (!on) return;
    const beat = 1 + 0.05 * sin(t * 2 + i);
    f.ball([0, 0.17, 0], [0.2, 0.08, 0.2], { c: mul(mixc(C.frost, C.paper, 0.5), 1.4), mat: MAT.wax, glow: 1.7 * beat, seg: 8, rim: 0 });
    lights.push({ p: [at[0], at[1] + 0.35, at[2] + 0.35], r: 2.9, c: mul([1.5, 2.1, 2.6], beat) });
  });

  // Lethe's people: soft shapes in the cold light, going on with their day.
  for (const q of v.folk) {
    const f = new Fig(m, lights, [alongAt(q.x), q.aside ? 0.25 : 0, WALL + 0.42], 1, q.n % 2 ? 1 : -1, 0.7, 0.07, 0.55 + 0.35 * q.k * (q.aside ? 0.4 : 1));
    const s = { c: mul(mixc(C.frost, C.lilac, 0.4), 0.3), mat: MAT.script, glow: 1.1 * q.k * (q.aside ? 0.4 : 1), rim: 1.2 } as const;
    const w = sin(t * 2.2 + q.n);
    f.tube([[0, 0.05, 0], [0.02 * w, 0.4, 0], [0, 0.85, 0], [0.02, 1.2, 0], [0.02, 1.38, 0]], [[0.2 + 0.03 * w, 0.2], [0.17, 0.17], [0.12, 0.14], [0.12, 0.17], [0.04, 0.05]], { ...s, fold: 0.14, folds: 7, seg: 16 }, false);
    f.ball([0.05, 1.53, 0], [0.095, 0.125, 0.09], { ...s, seg: 8 });
  }

  // The black water in the floor, running uphill, against the stair.
  for (let c = floor(v.cam / 10) * 10 - 10; c < v.cam + 175; c += 10) {
    let a = c;
    let b = c + 10;
    while (a < b && !wetAt(p, a)) a++;
    while (b > a && !wetAt(p, b)) b--;
    if (b - a < 1) continue;
    const x0 = alongAt(a);
    const x1 = alongAt(b);
    const o = m.nv;
    for (const [x, z, w] of [[x0, CHANNEL[1], 0], [x1, CHANNEL[1], 0], [x1, CHANNEL[0], 1], [x0, CHANNEL[0], 1]]) m.vert([x, 0.012, z], [0, 1, 0.25], x + t * 0.5, w * 0.38 * 2.4, [0.10, 0.2, 0.25], 0.16, MAT.water, 0.1, 1, 0.5);
    m.tri(o, o + 1, o + 2);
    m.tri(o, o + 2, o + 3);
  }

  // The Lens: dark glass, or all the light there is.
  if (p.lens !== undefined && onPage(p.lens, 60)) {
    const x = alongAt(p.lens);
    if (R > 0) {
      const o = m.nv;
      const N = 30;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * TAU;
        const pulse = 0.8 + 0.35 * sin(t * 3 - i * 0.6);
        const c = mul(mixc(C.gold, C.brass, 0.4), R * (0.8 + 0.2 * pulse));
        for (const [r, e] of [[0.02, 0.85], [LENS.r - 0.05, 0.6]]) m.vert([x + cos(a) * r, 0.052, LENS.z + sin(a) * r], [0, 1, 0], cos(a) * r, sin(a) * r, mul(c, e), 1.02, MAT.script, 0.12, 1, 0);
      }
      for (let i = 0; i < N; i++) {
        m.tri(o + i * 2, o + i * 2 + 1, o + i * 2 + 2);
        m.tri(o + i * 2 + 1, o + i * 2 + 3, o + i * 2 + 2);
      }
      lights.push({ p: [x, 0.55, LENS.z], r: 4.6, c: mul([2.0, 1.35, 0.62], R) });
      const [hx, hy] = toPage([x, 0.05, LENS.z]);
      for (let i = 0; i < 5; i++) g.disc(hx + (i - 2) * 46, hy - 14, 150, mul([0.9, 0.62, 0.28], 0.07 * R));
      for (let i = 0; i < 26; i++) {
        const f = frac(t * (0.1 + rnd(i, 7) * 0.12) + rnd(i, 8));
        g.letter(hx + (rnd(i, 9) - 0.5) * 240 * (1 - f * 0.4), hy - f * 330, 9, rnd(i, 10) > 0.7 ? '*' : '\'', mul(C.gold, 1.5 * R * (1 - f) * min(1, f * 6)));
      }
    } else if (abs(p.lens - (v.stands[0].x + 7 + v.cam)) < 12) {
      const [hx, hy] = toPage([x, 0.05, LENS.z]);
      for (let i = 0; i < 9; i++) if (sin(t * 2 + i * 2.3) > 0.4) g.letter(hx + cos((i / 9) * TAU) * 108, hy + sin((i / 9) * TAU) * 17, 10, '*', mul(C.teal, 0.9 * sin(t * 2 + i * 2.3)));
    }
    // The light going out from it: a ring of it over the floor and the stones, and what it leaves in the air.
    if (v.radiant >= 0 && v.radiant < 6) {
      const e = v.radiant * 75 * 6;
      const [hx, hy] = toPage([x, 0.05, LENS.z]);
      const fade = 1 - v.radiant / 6;
      if (e < 1500) {
        g.ring(hx, hy, e * 2, (e * 2) / 1.47, mul(C.paper, 0.9 * fade), 7);
        g.ring(hx, hy, e * 1.94, (e * 1.94) / 1.47, mul(C.gold, 0.7 * fade), 16);
      }
      g.disc(hx, hy - 30, 700, mul(C.gold, 0.5 * exp(-v.radiant * 1.1)));
      // Two lamps of it, going away along the walls.
      for (const s of [-1, 1]) if (v.radiant < 1.8) lights.push({ p: [x + s * v.radiant * 75 * CELL, 1.6, -1.4], r: 3, c: [3.4, 2.5, 1.3] });
    }
  }
  if (R > 0 && p.lens !== undefined) {
    const reach = v.radiant * 75;
    for (let i = 0; i < 70; i++) {
      const wx = rnd(i, 71) * p.length;
      if (abs(wx - p.lens) > reach) continue;
      const x = px(wx) + sin(t * 0.5 + i) * 18;
      const y = 27 + ((((rnd(i, 72) * 350 - t * (9 + rnd(i, 73) * 18)) % 350) + 350) % 350);
      if (x < 0 || x > VIEW_W || hid(x, y)) continue;
      g.letter(x, y, 9, sin(t * 4 + i) > 0.6 ? '*' : '.', mul(sin(t * 3 + i) > 0 ? C.gold : C.paper, 1.1));
    }
  }

  if (p.grand) {
    lethe(g, lights, stone, t, R, k, v.radiant);
    works(g, lights, p, stone, t, k, roll.k * roll.k * (3 - 2 * roll.k), 0, 0);
    // What comes up out of the pit, slowly, into the dark of the roof.
    if (k > R + 0.02 && p.overlook && p.bridge && v.cam + 80 < p.bridge[1] + 20) {
      const near = (k - R) * 1.2;
      const [cx] = toPage([alongAt(PIT.cell), 0, PIT.z]);
      for (let i = 0; i < 60; i++) {
        const f = frac(t * (0.02 + rnd(i, 9) * 0.04) + rnd(i, 10));
        const x = cx + (rnd(i, 8) - 0.5) * 1100 + sin(t * 0.3 + i) * 12;
        const y = 415 - f * 385;
        if (x < 0 || x > VIEW_W || hid(x, y) || y > 368 - riseOf(p.floorAt(floor(v.cam + x / 6))) * 75 && y < 395) continue;
        g.letter(x, y, 9, f > 0.4 ? '.' : '\'', mul(f > 0.5 ? C.lilac : C.paper, 0.85 * near * (1 - f * 0.6)));
      }
    }
    const d = stone.disc;
    wordOn(g, lights, stone, t, roll.k * roll.k * (3 - 2 * roll.k), v.word, v.script, hid, (x, y) => v.light(x, y));
    if (v.radiant < 0 && v.open && d) lights.push({ p: [d.at[0], d.at[1], WALL - 1.6], r: 1.8, c: [1.1, 1.8, 2.3] });
  }
}

// ------------------------------------------------------------------ the hall, fought in

/** Where a fight in a hall stands: its middle cell, and what light there is. */
export interface HallFight {
  plan: HallPlan;
  cell: number;
  radiant: boolean;
  script: (s: string) => string;
}
export function hallPlace(f: HallFight): Place {
  const stone = hallFight(f.plan, f.cell);
  const { R, k } = seen(f.plan, f.cell, f.radiant ? Infinity : -1, 0.6);
  const air = airOf(f.plan, f.cell, R, k);
  const down = f.plan.floorAt(f.cell) ? riseOf(f.plan.floorAt(f.cell)) + 0.02 : 0;
  // A fight is lit all round: whoever is in it has to be seen.
  air.amb = [air.amb[0] + 0.05, air.amb[1] + 0.055, air.amb[2] + 0.08];
  const x = alongAt(f.cell);
  return {
    mesh: stone.mesh, grass: stone.grass, gap: stone.gap, eye: x, air,
    ground: { kind: 5, a: [0.2, 0.22, 0.3], b: [0.27, 0.28, 0.35], wet: 0.6 },
    lamps: [
      { p: [x - 3.6, 2.5, 1.3], r: 3.6, c: [1.5, 1.65, 2.0], seed: 1 },
      { p: [x - 1.4, 2.6, -1.5], r: 3.0, c: [1.3, 1.1, 0.9], seed: 1 },
      { p: [x + 2.8, 2.4, -1.7], r: 3.2, c: [2.0, 1.35, 0.7], seed: 4 },
    ],
    live: (g, lights, t, hid) => {
      lethe(g, lights, stone, t, R, k, f.radiant ? Infinity : -1, BACKED);
      works(g, lights, f.plan, stone, t, k, 0, BACKED, down);
      wordOn(g, lights, stone, t, 0, 0, f.script, (px, py) => hid(px, py), () => 0.5);
    },
  };
}

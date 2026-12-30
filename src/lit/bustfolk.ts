// Everyone who speaks, as they look close to: the same coat, hood, hair and years as the body that stands in the street
// (cast.ts, cast2.ts and the walk's own styles), and what could only be seen from here.

import { MAT, P3, RGB } from './gl';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';
import type { Sculpt, Who, BustKey } from './bust';
import { BONE, CLOAK, FAIR, WARM, beard, bun, buttons, combed, crossed, edge, flatcap, glassHand, knit, moustache, parted } from './bustkit';
import { RIVER } from './crowd_river';
import { ASH } from './crowd_ash';
import { STILL } from './crowd_still';
import { BELLS } from './crowd_bells';
import { FAR } from './crowd_far';

const { sin, cos, abs, max, min, exp, PI } = Math;

/** Hesk, and the woman in ash-grey before she says her name: they are one person. */
const HESK: Who = {
  skin: mixc(mixc(BONE, C.brass, 0.2), C.dust, 0.16), temple: 1, cheek: 1.02, jaw: 0.98, chin: 1.05, gaunt: 0.85, ridge: 1.15, brow: mul(C.dust, 0.55), thick: 0.9, browY: -0.02, slope: 0.01,
  eye: mul(C.ember, 1.1), shine: 0.35, open: 0.74, nose: 1.08, hump: 0.7, noseW: 0.92, mouth: 1.02, full: 0.72, lip: mixc(mul(C.rose, 0.45), C.dust, 0.3), blush: 0.15, age: 0.5, mood: { knit: 0.45, frown: 0.18 },
  wear: (s) => {
    s.coat(mixc(C.dust, C.slate, 0.35), { edge: mul(C.ember, 0.8), open: mul(C.slate, 0.4) });
    s.neck(0.95);
    s.collar(mul(C.slate, 0.8), { h: 0.3, r: 0.46, flare: 0.05, open: 0.42, mat: MAT.coat });
    const ash = mixc(C.dust, C.lilac, 0.1);
    s.ears();
    s.hair(ash, { ...combed(0.78), strands: 30, streak: mul(C.bone, 0.7) });
    bun(s, [0.05, 1.16, -0.62], 0.33, ash);
    // What the heat has got loose.
    for (const q of [-1, 1]) s.lock([[q * 0.24, 0.96, 0.46], [q * 0.44, 0.92, 0.6], [q * 0.62, 0.62, 0.56], [q * 0.66, 0.3, 0.5]], 0.03, mul(ash, 1.1));
    for (const q of [-1, 1]) s.lock([[q * 0.6, 0.62, 0.36], [q * 0.76, 0.3, 0.28], [q * 0.74, -0.12, 0.3], [q * 0.69, -0.42, 0.34]], 0.04, ash);
    // Name-stones on a cord, each burned with a name.
    for (let i = 0; i < 7; i++) {
      const q = (i / 6 - 0.5) * 2;
      s.body.ball([q * 0.42, -1.44 - 0.2 * (1 - q * q), 0.32 + 0.2 * (1 - q * q)], [0.072, 0.062, 0.045], { c: i % 2 ? mul(C.ember, 0.9) : mul(C.dust, 0.6), mat: i % 2 ? MAT.wax : MAT.stone, seg: 7, g: 0.7, glow: i % 2 ? 0.75 : 0 });
    }
  },
  marks: (s) => {
    s.flecks(16, 5, (i) => [0.24 + 0.36 * rnd(i, 1), -0.12 - 0.42 * rnd(i, 2)], (i) => 0.012 + 0.02 * rnd(i, 3), mixc(mul(C.slate, 0.8), C.dust, 0.3));
    s.flecks(7, 6, (i) => [-0.2 + 0.4 * rnd(i, 7), 0.42 + 0.2 * rnd(i, 8)], (i) => 0.012 + 0.016 * rnd(i, 9), mixc(mul(C.slate, 0.8), C.dust, 0.3));
  },
};

/** Vespera and Tollen and Pell have no face to build; everyone else is a head with their own bones. */
export const FOLK_BUSTS: Record<BustKey, Who> = {
  ...RIVER, ...ASH, ...STILL, ...BELLS, ...FAR,
  // Nineteen or so. The hood is deep, and her face stays in the shade of it; the eyes find whatever light there is.
  sera: {
    skin: FAIR, temple: 0.95, cheek: 0.98, jaw: 0.9, chin: 0.97, gaunt: 0.34, ridge: 0.6, brow: mul(C.slate, 0.4), thick: 0.85, slope: 0.02, eye: mixc(mul(C.slate, 2.4), C.frost, 0.3), shine: 0.22, open: 0.95, big: 1.07, cant: 0.25,
    nose: 0.9, noseW: 0.86, tip: 0.5, mouth: 0.92, full: 0.98, blush: 0.5, shade: 0.5,
    wear: (s) => {
      const cloak = mixc(CLOAK, C.lilac, 0.22);
      s.coat(cloak, { mat: MAT.script, fold: 0.09, folds: 10, open: mul(C.slate, 0.45), edge: C.paper });
      // The mantle over her shoulders, hemmed in gold.
      s.body.tube([[0, -1.24, -0.17], [0, -1.42, -0.17], [0, -1.62, -0.17], [0, -1.95, -0.16], [0, -2.36, -0.14], [0, -2.44, -0.14]], [[0.45, 0.43], [0.86, 0.6], [1.3, 0.72], [1.66, 0.82], [1.82, 0.9], [1.82, 0.9]], { c: (u, v) => (v > 0.88 ? C.gold : mul(mixc(CLOAK, C.lilac, 0.36), 0.9 + 0.1 * sin(u * 50))), mat: MAT.script, fold: 0.08, folds: 8, seg: 52, rim: 1.1 }, false);
      s.neck(0.88);
      const h = mul(C.slate, 0.62);
      s.hair(h, { edge: parted(0.80, -0.2, -0.8), lift: () => 0.09, strands: 24, part: true });
      for (const q of [-1, 1]) s.lock([[q * 0.06, 0.92, 0.6], [q * 0.44, 0.62, 0.62], [q * 0.65, 0.06, 0.44], [q * 0.6, -0.46, 0.42], [q * 0.55, -0.82, 0.42]], q > 0 ? 0.05 : 0.066, h);
      s.lock([[-0.02, 0.9, 0.62], [-0.28, 0.66, 0.76], [-0.49, 0.26, 0.68], [-0.5, -0.12, 0.62], [-0.46, -0.3, 0.64]], 0.034, h);
      s.hood(mixc(CLOAK, C.lilac, 0.34), { mat: MAT.script, deep: 0.92, wide: 1.06, high: 1.03, back: 1.45, lining: mul(CLOAK, 0.38), slack: 0.03 });
      s.body.ball([0, -1.4, 0.44], [0.1, 0.1, 0.05], { c: C.gold, mat: MAT.metal, seg: 9, g: 0.6, glow: 0.2 });
    },
  },
  // A lampwright of sixty years: small, broad, brown from the forge, hair pinned up out of the flux.
  aubel: {
    skin: mixc(BONE, C.brass, 0.17), temple: 1.02, cheek: 1.12, jaw: 1.08, chin: 0.93, gaunt: 0.22, ridge: 0.9, brow: mul(C.bone, 0.5), thick: 1.05, slope: 0.07, eye: mul(C.teal, 1.0), open: 0.76, big: 0.97, cant: -0.7,
    nose: 1.0, noseW: 1.22, tip: 0.1, mouth: 1.02, full: 0.72, blush: 0.75, age: 1,
    wear: (s) => {
      s.coat(mixc(C.dust, C.lilac, 0.12), { edge: C.lilac, open: mul(C.bone, 0.55), w0: 0.05 });
      s.neck(1.02);
      s.collar(C.lilac, { h: 0.2, r: 0.5, flare: 0.09, open: 0.5 });
      // The bib of her apron, oiled leather, and a knife in it.
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(0.95, 1.5, v); return [x, -1.78 - 1.9 * v, 0.72 - 0.16 * x * x + 0.03]; }, { c: (u, v) => mul(C.brass, (v < 0.08 || abs(u - 0.5) > 0.46 ? 0.95 : 0.6) + 0.06 * sin(u * 30 + v * 17)), mat: MAT.coat, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.4, -1.27, -0.05], [q * 0.46, -1.42, 0.3], [q * 0.45, -1.8, 0.7]], 0.15, [1, 0, 0], { c: mul(C.brass, 0.72), mat: MAT.coat });
      s.body.rod([[0.34, -2.02, 0.76], [0.42, -1.52, 0.72]], 0.036, { c: mul(C.brass, 0.4), mat: MAT.wood });
      s.body.ball([0.425, -1.5, 0.72], 0.05, { c: C.gold, mat: MAT.metal, seg: 7 });
      s.ears();
      const h = mixc(C.bone, C.dust, 0.3);
      s.hair(h, { edge: edge(0.80, 0.1, -0.72), lift: (a, v) => 0.12 + 0.06 * v * abs(sin(a)), strands: 22, streak: mul(C.dust, 0.9), rough: 0.9 });
      bun(s, [0.2, 1.24, -0.28], 0.36, h);
      s.head.rod([[-0.28, 1.12, 0.02], [0.66, 1.44, -0.3]], 0.022, { c: C.brass, mat: MAT.metal });
      for (const [q, k] of [[-1, 1], [1, 0.8]]) s.lock([[q * 0.58, 0.72, 0.35], [q * 0.76, 0.42, 0.34], [q * 0.78, 0.06 * k, 0.24], [q * 0.71, -0.2 * k, 0.28]], 0.036, h);
      s.lock([[0.2, 0.9, 0.5], [0.4, 0.86, 0.66], [0.5, 0.6, 0.66], [0.46, 0.42, 0.68]], 0.026, h);
    },
  },
  // Quick, sandy, freckled, and never still. A lampboy's cap that will not stay on that much hair.
  dace: {
    skin: FAIR, temple: 0.98, cheek: 1.0, jaw: 0.97, chin: 0.98, gaunt: 0.25, ridge: 0.85, brow: mul(C.brass, 0.7), thick: 1.15, slope: 0.0, eye: mul(C.sage, 0.95), open: 0.95, big: 1.02, cant: 0.1, nose: 0.98, noseW: 1.04, tip: 0.7, mouth: 1.1, full: 0.8, blush: 0.8,
    wear: (s) => dace(s),
    marks: (s) => s.flecks(30, 11, (i) => { const q = i % 2 ? 1 : -1; return [q * (0.05 + 0.45 * rnd(i, 1) ** 0.8), -0.10 - 0.2 * rnd(i, 2) + 0.03 * rnd(i, 5)]; }, (i) => 0.011 + 0.010 * rnd(i, 3), mul(mixc(C.ember, C.brass, 0.5), 0.55)),
  },
  // The same boy with the blank on him. They left him his mouth.
  'dace:gone': { skin: mixc(BONE, C.paper, 0.2), temple: 0.98, cheek: 1.0, jaw: 0.97, chin: 0.98, gaunt: 0.1, ridge: 0.5, brow: C.brass, eye: C.sage, mouth: 1.1, full: 0.8, blush: 0.2, gone: 'mouth', wear: (s) => dace(s) },
  // Broad and weathered, wind in her face since she could stand. The oilskin, the cap with the turned-up band.
  bryn: {
    skin: mixc(FAIR, C.brass, 0.12), temple: 1.05, cheek: 1.1, jaw: 1.17, chin: 1.0, gaunt: 0.15, ridge: 1.2, brow: mul(mixc(C.brass, C.bone, 0.2), 0.75), thick: 1.3, browY: -0.012, slope: 0.02, eye: mul(C.frost, 0.85), open: 0.78, big: 0.96, cant: -0.15, nose: 1.02, noseW: 1.16, hump: 0.55, mouth: 1.1, full: 0.86, blush: 1.35, age: 0.18,
    wear: (s) => {
      const oil = mixc(C.brass, C.gold, 0.3);
      s.coat(mul(oil, 0.88), { wide: 1.08, fold: 0.04, folds: 7, open: mul(C.brass, 0.22), w0: 0.006, paint: (fr, v, c) => (rnd(Math.floor(fr * 90), Math.floor(v * 40)) > 0.965 ? C.paper : c) });
      s.neck(1.12);
      s.collar(C.bone, { h: 0.26, r: 0.5, flare: 0.0 });
      s.collar(oil, { y: -1.44, h: 0.34, r: 0.6, flare: 0.13, open: 0.32, mat: MAT.coat });
      buttons(s, 0.12, -1.75, 5, C.paper);
      s.ears();
      const h = mixc(C.brass, C.bone, 0.3);
      s.hair(h, { edge: edge(0.62, -0.2, -0.98), lift: () => 0.09, top: 0.78, strands: 20, streak: mul(C.brass, 0.8), rough: 1 });
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.lock([[q * (0.62 - i * 0.02), 0.56, 0.36 - i * 0.12], [q * 0.79, 0.24, 0.3 - i * 0.14], [q * (0.8 + 0.03 * i), -0.18, 0.2 - i * 0.12], [q * (0.7 + 0.05 * rnd(i, 2)), -0.56 - 0.12 * rnd(i, 3), 0.26 - i * 0.1]], 0.062, h);
      s.lock([[-0.1, 0.66, 0.72], [0.14, 0.58, 0.82], [0.32, 0.44, 0.78]], 0.045, h);
      knit(s, C.sage, C.teal, 0.56);
      s.head.ball([0.02, 1.62, -0.16], 0.17, { c: (u, v) => mul(C.paper, 0.75 + 0.3 * sin(u * 40) * sin(v * 23)), mat: MAT.cloth, seg: 11 });
    },
  },
  // Long, narrow and exact. Hair pulled back so hard it lifts her brows, and the gold rims.
  linnet: {
    skin: BONE, temple: 0.96, cheek: 0.9, jaw: 0.84, chin: 1.08, gaunt: 0.55, ridge: 0.6, brow: mul(C.dust, 0.42), thick: 0.72, browY: 0.02, slope: -0.01, eye: mul(C.plum, 1.0), open: 0.88, big: 1.0, cant: 0.4, nose: 1.1, noseW: 0.82, hump: 0.25, mouth: 0.86, full: 0.74, blush: 0.25,
    wear: (s) => {
      s.coat(mixc(mixc(C.slate, C.frost, 0.32), C.lilac, 0.25), { wide: 0.86, drop: 0.05, open: C.frost, w0: 0.012, fold: 0.06 });
      s.neck(0.84);
      s.collar(C.paper, { h: 0.34, r: 0.42, flare: 0.02, open: 0.2 });
      for (const q of [-1, 1]) s.web(3, 3, (u, v) => [q * (0.03 + 0.24 * u + 0.05 * v), -1.24 - 0.3 * v * (1 - 0.4 * u), 0.28 + 0.16 * v - 0.1 * u], { c: C.paper, mat: MAT.cloth, here: () => 0.1 }, q < 0);
      s.body.box([0.62, -2.02, 0.62], [0.09, 0.09, 0.03], { c: C.frost, mat: MAT.metal, glow: 0.12, g: 0.6 });
      s.ears();
      const h = mixc(C.dust, C.lilac, 0.32);
      s.hair(h, { ...combed(0.80), lift: () => 0.05, strands: 34 });
      bun(s, [0.0, 1.13, -0.66], 0.29, h);
      s.head.rod([[-0.5, 1.42, -0.52], [0.42, 1.0, -0.42]], 0.02, { c: C.brass, mat: MAT.metal });
      s.lock([[0.42, 0.82, 0.42], [0.66, 0.6, 0.4], [0.71, 0.2, 0.34], [0.66, -0.1, 0.38]], 0.024, h);
      s.glasses(mul(C.gold, 0.95));
    },
  },
  // Soft and far away, a wet shawl over silver hair.
  maud: {
    skin: mixc(BONE, C.lilac, 0.08), temple: 0.97, cheek: 0.98, jaw: 0.92, chin: 0.97, gaunt: 0.62, ridge: 0.6, brow: mul(C.lilac, 0.55), thick: 0.75, browY: 0.012, slope: 0.09, eye: mul(C.slate, 1.5), open: 0.74, big: 1.05, cant: -0.9, nose: 0.98, noseW: 0.95, mouth: 0.9, full: 0.66, blush: 0.35, age: 0.95, mood: { grief: 0.18 },
    shade: 0.12,
    wear: (s) => {
      s.coat(mixc(C.slate, C.lilac, 0.12), { wide: 0.92, drop: 0.07 });
      s.neck(0.9);
      const h = mixc(C.lilac, C.paper, 0.4);
      s.hair(h, { edge: parted(0.84, 0.0, -0.72), lift: () => 0.09, strands: 20, part: true });
      for (const q of [-1, 1]) s.lock([[q * 0.03, 0.96, 0.5], [q * 0.34, 0.78, 0.6], [q * 0.6, 0.4, 0.44], [q * 0.68, -0.04, 0.34]], 0.095, h, { flat: 0.4 });
      s.hood(mixc(C.lilac, C.slate, 0.42), { deep: 0.5, wide: 0.99, high: 1.02, back: 1.12, slack: 0.045, rim: C.lilac, lining: mul(C.slate, 0.55), join: 0.3 });
      crossed(s, mixc(C.lilac, C.slate, 0.45), C.lilac);
    },
  },
  // Flour in his eyebrows. A big soft man with a good moustache.
  baker: {
    skin: mixc(FAIR, C.rose, 0.10), temple: 1.04, cheek: 1.2, jaw: 1.24, chin: 0.92, gaunt: 0, ridge: 1.1, brow: mul(C.paper, 0.8), thick: 1.7, slope: 0.05, eye: mul(C.slate, 1.2), open: 0.74, big: 0.92, cant: -0.3, nose: 1.0, noseW: 1.4, tip: 0.4, mouth: 1.06, full: 0.85, blush: 1.5, age: 0.45, mood: { smile: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.plum, C.lilac, 0.1), { wide: 1.14, edge: C.rose, open: mul(C.bone, 0.7), w0: 0.03 });
      s.neck(1.25);
      s.collar(C.rose, { h: 0.22, r: 0.58, flare: 0.06, open: 0.5 });
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.1, 1.8, v); return [x, -1.9 - 1.8 * v, 0.74 - 0.14 * x * x + 0.03]; }, { c: (u, v) => mul(C.bone, 0.75 + 0.07 * sin(u * 21 + v * 9)), mat: MAT.cloth, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.46, -1.3, 0.0], [q * 0.55, -1.5, 0.4], [q * 0.52, -1.92, 0.72]], 0.14, [1, 0, 0], { c: mul(C.bone, 0.8), mat: MAT.cloth });
      s.ears();
      s.hair(mul(C.bone, 0.8), { edge: edge(0.7, -0.08, -0.7), lift: () => 0.06, top: 0.74, strands: 26 });
      // The cap: a full soft crown gathered into a band.
      s.head.tube([[0, 0.60, -0.10], [0, 0.72, -0.12], [0, 0.88, -0.14]], [[0.85, 0.77], [0.87, 0.80], [0.84, 0.77]].map(([a, b]) => [b + 0.17, a] as [number, number]), { c: mul(C.rose, 0.85), mat: MAT.cloth, seg: 34 }, false);
      s.head.ball([0.08, 1.12, -0.2], [1.04, 0.5, 1.02], { c: (u, v) => mul(C.rose, 0.72 + 0.2 * sin(u * 75) * v), mat: MAT.cloth, seg: 24, rim: 1.1 }, undefined, (n) => [n[0], n[1] * (n[1] < 0 ? 0.6 : 1) + 0.12 * n[0] * n[0] * -1, n[2]]);
    },
    marks: (s) => {
      moustache(s, mul(C.paper, 0.72), 1);
      s.flecks(14, 21, (i) => [-0.5 + rnd(i, 1), -0.2 + 0.6 * rnd(i, 2)], (i) => 0.012 + 0.014 * rnd(i, 3), C.paper);
    },
  },
  // Not a face: a mask as smooth as a lamp shade, in the opening of a veil that is written all over.
  vespera: { skin: C.bone, brow: C.plum, eye: C.ink, bare: true, kind: 'mask', give: 0.55, wear: (s) => vespera(s), live: (s, st) => {
    const k = 0.02 + 0.98 * (st.round ?? 0);
    const ry = 0.095 * k + 0.05 * (st.jaw ?? 0);
    const mouth = (x: number, y: number, off: number): P3 => { const p = shade(Math.asin(clamp(abs(x) / 0.61)) * Math.sign(x) / 2.7 + 0.5, (0.86 - y) / 1.84, off); return [x, y, p[2]]; };
    s.web(18, 2, (u, v) => { const e = u * TAU; return mouth(cos(e) * 0.075 * k * (1 - v), -0.53 + sin(e) * ry * (1 - v), 0.018 * k - 0.004); }, { c: (_u, v) => (v < 0.3 ? mul(C.plum, 0.35) : C.black), mat: 17, g: 1.2, rim: 0 }, true);
  } },
  // Twenty-odd, burnt and unbowed. The red scarf; a stranger's name coming up through the linen.
  odalys: {
    skin: WARM, temple: 0.99, cheek: 1.08, jaw: 0.98, chin: 1.0, gaunt: 0.42, ridge: 0.95, brow: mul(C.plum, 0.4), thick: 1.25, browY: -0.015, slope: -0.02, eye: mul(C.ember, 1.15), shine: 0.4, open: 0.84, big: 1.03, cant: 0.75, nose: 0.98, noseW: 0.98, hump: 0.35, mouth: 1.04, full: 1.18, lip: mul(C.rose, 0.55), blush: 0.45, mood: { knit: 0.22 },
    wear: (s) => {
      const coat = mixc(C.plum, C.rose, 0.4);
      s.coat(mul(coat, 0.9), { wide: 0.98, open: mul(C.plum, 0.25), w0: 0.008, fold: 0.045, paint: (fr, _v, c) => (fr > 0.02 && fr < 0.034 ? mul(coat, 0.45) : c) });
      s.neck(0.93);
      s.ears();
      const h = mixc(mul(C.plum, 0.72), C.rose, 0.22);
      s.hair(h, { edge: parted(0.74, -0.25, -1.1), lift: (a, v) => 0.11 + 0.08 * v * abs(sin(a)), strands: 18, streak: mixc(C.plum, C.rose, 0.55), rough: 1.1 });
      bun(s, [-0.1, 1.2, -0.52], 0.31, h);
      for (const q of [-1, 1]) for (let i = 0; i < 5; i++) s.lock([[q * (0.6 - 0.03 * i), 0.66, 0.4 - i * 0.14], [q * 0.82, 0.24, 0.36 - i * 0.16], [q * (0.86 - 0.02 * i), -0.3, 0.26 - i * 0.14], [q * (0.72 + 0.1 * rnd(i, 1)), -0.86, 0.22 - i * 0.1], [q * (0.8 + 0.1 * rnd(i, 2)), -1.22 - 0.2 * rnd(i, 3), 0.16 - i * 0.08]], 0.085, h);
      s.lock([[0.08, 0.86, 0.6], [-0.2, 0.74, 0.76], [-0.46, 0.44, 0.68], [-0.54, 0.16, 0.58]], 0.055, h);
      // The scarf, twice round, and its end over the shoulder.
      for (const [y, r, t] of [[-1.34, 0.6, 0.2], [-1.16, 0.53, -0.3]]) {
        const pts: P3[] = [];
        for (let i = 0; i <= 26; i++) { const e = (i / 26) * TAU + t; pts.push([sin(e) * r, y - 0.07 * cos(e) + 0.03 * sin(e * 3 + y), -0.14 + cos(e) * r * 0.86]); }
        s.body.tube(pts, [0.135], { c: (u, v) => mul(C.ember, 0.74 + 0.16 * sin(u * 19 + v * 30)), mat: MAT.cloth, seg: 11, g: 0.9, rim: 1.1 }, false);
      }
      s.body.strip([[0.3, -1.4, 0.44], [0.42, -1.72, 0.7], [0.46, -2.2, 0.82], [0.4, -2.8, 0.88]], [0.24, 0.3, 0.33, 0.34], [1, 0, -0.2], { c: (_u, v) => mixc(C.ember, C.rose, v * 0.8), mat: MAT.cloth });
      // Linen round the arm and shoulder, and what is written under it.
      for (let i = 0; i < 8; i++) s.web(14, 2, (u, v) => {
        const e = lerp(-2.0, -0.42 - 0.05 * (i % 3), u);
        const y = -1.52 - i * 0.235 - v * 0.27 + 0.16 * (e + 1.2);
        return s.onCoat(e, y, 0.035 + 0.03 * sin(v * PI) + 0.012 * (i % 2));
      }, { c: (u, v) => mul(C.bone, 0.66 + 0.2 * sin(v * PI) + 0.06 * sin(u * 30 + i)), mat: MAT.cloth, g: 0.8, here: () => 0, rim: 1 });
      for (let i = 0; i < 7; i++) s.body.box(s.onCoat(-0.86 + (i - 3) * 0.05, -2.2 + 0.02 * (i % 2), 0.08), [0.013, 0.045 + 0.02 * (i % 3), 0.012], { c: mul(C.plum, 0.5), mat: MAT.cloth, g: 0.5 });
    },
  },
  // A Ferryman has no face that anyone remembers. The hood is dark all the way in, and there are two small lights in it.
  pell: { skin: C.ink, brow: C.ink, eye: C.gold, bare: true, kind: 'hood', give: 0.6, wear: (s) => pell(s), live: (s, st) => {
    // Two small lights, a long way in.
    for (const q of [-1, 1]) s.head.ball([q * 0.215, 0.05, 0.72], [0.042, 0.034 * (1 - 0.97 * (st.blink ?? 0)), 0.02], { c: mul(C.gold, 1.5), mat: 17, seg: 8, glow: 1.9, rim: 0 });
  } },
  // Older than the Row. Frost on the hood's edge where he has been standing still.
  ilm: {
    skin: mixc(BONE, C.frost, 0.16), temple: 0.98, cheek: 0.94, jaw: 0.9, chin: 1.0, gaunt: 1, ridge: 1.35, brow: mul(C.paper, 0.85), thick: 1.7, browY: -0.02, slope: 0.09, eye: mul(C.frost, 1.15), shine: 0.55, open: 0.72, big: 0.98, cant: -0.6, nose: 1.24, noseW: 0.98, hump: 1, mouth: 0.92, full: 0.6, blush: 0.12, age: 1, shade: 0.42,
    wear: (s) => {
      s.coat(mixc(C.teal, C.sage, 0.5), { mat: MAT.script, wide: 0.92, drop: 0.08, fold: 0.09, paint: (fr, v, c) => (abs(fr - 0.10 - v * 0.05) < 0.022 ? C.frost : c) });
      s.neck(0.88);
      s.hair(mul(C.bone, 0.85), { ...combed(0.84), strands: 18 });
      for (const q of [-1, 1]) s.lock([[q * 0.4, 0.72, 0.5], [q * 0.63, 0.3, 0.44], [q * 0.68, -0.2, 0.34], [q * 0.64, -0.8, 0.34], [q * 0.56, -1.25, 0.46]], 0.075, mul(C.bone, 0.9));
      const rim = s.hood(mixc(C.teal, C.sage, 0.55), { mat: MAT.script, deep: 0.88, wide: 1.05, high: 1.05, back: 1.35, lining: mul(C.teal, 0.35), slack: 0.035 });
      for (let i = 0; i < 46; i++) {
        const p = rim(0.24 + 0.52 * rnd(i, 1), 0.01 + 0.04 * rnd(i, 2));
        s.head.ball([p[0], p[1] + 0.03 * rnd(i, 3), p[2] - 0.1 * rnd(i, 5)], 0.014 + 0.016 * rnd(i, 4), { c: C.paper, mat: MAT.glass, seg: 4, glow: 0.4, rim: 0 });
      }
    },
    marks: (s) => {
      moustache(s, mul(C.paper, 0.78), 0.8);
      beard(s, mul(C.paper, 0.8), 1.15);
    },
  },
  // She counts while she smiles. Red hair, a purple shawl with money in the hem, and something breathing in a jar.
  tamsin: {
    skin: mixc(WARM, C.rose, 0.06), temple: 0.97, cheek: 1.12, jaw: 0.93, chin: 0.98, gaunt: 0.4, ridge: 0.75, brow: mul(C.ember, 0.42), thick: 0.85, browY: 0.024, slope: 0.015, eye: mul(C.brass, 1.25), open: 0.8, big: 1.0, cant: 0.95, nose: 1.02, noseW: 0.92, tip: 0.8, mouth: 1.03, full: 0.95, lip: mul(C.rose, 0.6), blush: 0.75, age: 0.28, mood: { smile: 0.1 }, shade: 0.1,
    wear: (s) => {
      s.coat(mixc(C.plum, C.lilac, 0.12), { edge: C.gold, open: C.lilac, w0: 0.03 });
      s.neck(0.92);
      const h = mul(C.ember, 0.62);
      s.hair(h, { edge: parted(0.80, 0.0, -0.72), part: true, lift: (a, v) => 0.12 + 0.05 * v * abs(sin(a)), strands: 18, streak: mul(C.ember, 0.95) });
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.lock([[q * (0.1 + i * 0.12), 0.94 - 0.02 * i, 0.55], [q * (0.42 + 0.08 * i), 0.7, 0.6 - 0.08 * i], [q * (0.66 + 0.02 * i), 0.22, 0.44 - 0.1 * i], [q * (0.7 + 0.04 * i), -0.36, 0.36 - 0.1 * i], [q * (0.62 + 0.05 * i), -0.82, 0.42 - 0.08 * i]], 0.075, h);
      s.hood(mul(C.gold, 0.62), { deep: 0.34, wide: 1.02, high: 1.07, back: 1.12, rim: mul(C.plum, 0.9), lining: mul(C.brass, 0.4), slack: 0.05, join: 0.34 });
      crossed(s, mul(C.gold, 0.6), mul(C.plum, 0.9), { pin: C.gold });
      for (const q of [-1, 1]) { s.head.rod([[q * 0.73, -0.2, -0.02], [q * 0.75, -0.3, 0.0]], 0.012, { c: C.gold, mat: MAT.metal }); s.head.ball([q * 0.755, -0.36, 0.0], [0.045, 0.065, 0.03], { c: C.gold, mat: MAT.metal, seg: 7, g: 0.6, glow: 0.3 }); }
      // The jar.
      s.body.tube([[1.18, -2.3, 0.75], [1.18, -2.24, 0.75], [1.18, -1.74, 0.75], [1.18, -1.64, 0.75], [1.18, -1.58, 0.75]], [0.17, 0.2, 0.2, 0.13, 0.13], { c: (u, v) => mul(C.frost, 0.42 + 0.35 * (sin(u * TAU + 1) > 0.8 ? 1 : 0) + 0.1 * v), mat: MAT.glass, seg: 16, rim: 2 });
      s.body.tube([[1.18, -1.6, 0.75], [1.18, -1.48, 0.75]], [0.125, 0.14], { c: mul(C.brass, 0.8), mat: MAT.wood, seg: 12 });
      s.body.ball([1.18, -2.0, 0.86], [0.08, 0.12, 0.07], { c: C.lilac, mat: MAT.wax, seg: 9, glow: 1.0, rim: 0 });
    },
  },
  hesk: HESK,
  ashgrey: HESK,
  // Charcoal, and the names burned off it. A child's face, or near it, with the fire still in the cracks.
  cinder: {
    skin: mixc(mul(C.slate, 1.15), C.dust, 0.25), temple: 1.0, cheek: 1.0, jaw: 0.88, chin: 0.86, gaunt: 0.1, ridge: 0.5, brow: mul(C.ink, 1.4), thick: 0.9, slope: 0.0, eye: mul(C.gold, 1.1), shine: 0.85, open: 0.96, big: 1.24, cant: 0.25, nose: 0.74, noseW: 0.96, tip: 0.8, mouth: 0.9, full: 1.0, lip: mul(C.plum, 0.35), blush: 0,
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.4), { wide: 0.84, drop: 0.06, edge: mul(C.ember, 0.75), open: mul(C.ink, 0.6), fold: 0.1, folds: 11, mat: MAT.cloth });
      s.neck(0.86);
      s.collar(mul(C.ember, 0.5), { h: 0.2, r: 0.46, flare: 0.05, open: 0.4 });
      s.ears();
      const h = mul(C.panel, 1.5);
      s.hair(h, { edge: edge(0.66, 0.0, -0.7), lift: () => 0.07, strands: 15, rough: 1.6, streak: mul(C.slate, 0.5) });
      // Singed short, and standing every way.
      for (let i = 0; i < 44; i++) {
        const a = (rnd(i, 1) - 0.5) * 5.4;
        const y = 0.72 + 0.42 * rnd(i, 2);
        const p = s.skull(a, y, 0.05);
        const q = s.skull(a + 0.25 * (rnd(i, 3) - 0.5), y + 0.12, 0.26 + 0.1 * rnd(i, 4));
        s.lock([p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 0.03, (p[2] + q[2]) / 2], q], 0.05, i % 5 ? h : mul(C.slate, 0.55));
      }
    },
    marks: (s) => {
      // Where it cracked: dark, and red at the bottom of it.
      const crack = (x0: number, y0: number, a0: number, n: number, k: number): void => {
        let x = x0;
        let y = y0;
        let a = a0;
        const pts: Array<[number, number]> = [];
        for (let i = 0; i <= n; i++) { pts.push([x, y]); a += (rnd(i + k, 5) - 0.5) * 1.9; x += cos(a) * 0.055; y += sin(a) * 0.055; }
        s.line(pts, 0.062, mul(C.ink, 0.35));
        s.line(pts, 0.024, C.ember, { glow: 1.5, off: 0.012 });
      };
      crack(0.42, 0.62, -2.0, 6, 1);
      crack(-0.5, 0.1, -1.4, 8, 12);
      crack(0.52, -0.1, -2.2, 6, 23);
      crack(-0.12, 0.66, -0.6, 4, 34);
      crack(0.1, -0.86, 0.4, 5, 45);
      crack(-0.36, -0.52, -1.0, 4, 56);
    },
  },
  // Bryn over again, younger, rounder and louder: freckles, two plaits, a softer coat let out for the spring.
  effie: {
    skin: mixc(FAIR, C.rose, 0.06), temple: 1.0, cheek: 1.17, jaw: 1.02, chin: 0.93, gaunt: 0, ridge: 0.7, brow: mul(mixc(C.brass, C.ember, 0.25), 0.7), thick: 1.0, browY: 0.02, slope: 0.02, eye: mul(C.frost, 0.9), open: 0.96, big: 1.08, cant: 0.1, nose: 0.88, noseW: 1.05, tip: 1, mouth: 1.08, full: 1.05, blush: 1.4, mood: { smile: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.sage, C.lilac, 0.1), { wide: 0.96, edge: C.brass, open: C.bone, w0: 0.035 });
      s.neck(0.94);
      s.collar(C.bone, { h: 0.18, r: 0.49, flare: 0.14, open: 0.35 });
      s.ears();
      const h = mixc(mixc(C.brass, C.ember, 0.25), C.bone, 0.12);
      s.hair(h, { edge: parted(0.72, -0.05, -0.72), lift: () => 0.1, top: 0.95, strands: 20, streak: mul(C.brass, 0.8) });
      for (const q of [-1, 1]) {
        s.lock([[q * 0.05, 0.94, 0.58], [q * 0.4, 0.72, 0.62], [q * 0.66, 0.28, 0.4], [q * 0.74, -0.2, 0.2]], 0.09, h);
        // The plait: one lump over another.
        for (let i = 0; i < 9; i++) {
          const v = i / 8;
          s.head.ball([q * (0.79 + 0.05 * sin(v * 3)) + (i % 2 ? 0.035 : -0.035), -0.32 - v * 1.25, 0.18 + 0.32 * v], [0.115 - 0.03 * v, 0.115, 0.1], { c: (u, vv) => mul(h, 0.68 + 0.35 * sin(u * 16 + vv * 12 + i * 2)), mat: MAT.hair, seg: 8, g: 0.8 });
        }
        s.head.ball([q * 0.8, -1.66, 0.5], [0.09, 0.07, 0.09], { c: C.rose, mat: MAT.cloth, seg: 7 });
      }
      knit(s, C.brass, mixc(C.brass, C.gold, 0.5), 0.74);
    },
    marks: (s) => s.flecks(26, 31, (i) => [(i % 2 ? 1 : -1) * (0.04 + 0.44 * rnd(i, 1)), -0.09 - 0.17 * rnd(i, 2)], (i) => 0.012 + 0.009 * rnd(i, 3), mul(mixc(C.ember, C.rose, 0.4), 0.6)),
  },
  // The one who said no. Tired eyes that still look at things; the only mended coat in the Still.
  keeper: {
    skin: mixc(BONE, C.dust, 0.1), temple: 0.99, cheek: 0.98, jaw: 1.0, chin: 1.05, gaunt: 0.78, ridge: 1.05, brow: mul(C.dust, 0.7), thick: 1.1, browY: -0.012, slope: 0.055, eye: mul(C.brass, 1.0), open: 0.7, big: 1.0, cant: -0.35, nose: 1.12, noseW: 1.02, hump: 0.6, mouth: 1.04, full: 0.62, blush: 0.2, age: 0.9, mood: { knit: 0.15 }, shade: 0.1,
    wear: (s) => {
      s.coat(mixc(C.dust, C.lilac, 0.1), { edge: C.brass, open: mul(C.slate, 0.8), w0: 0.03, paint: (fr, v, c) => (fr > 0.13 && fr < 0.2 && v > 0.42 && v < 0.62 ? mixc(C.slate, C.brass, 0.3) : c) });
      s.neck(0.94);
      const h = mixc(C.bone, C.dust, 0.35);
      s.hair(h, { edge: parted(0.86, 0.05, -0.72), part: true, lift: () => 0.08, strands: 24, streak: mul(C.dust, 0.7) });
      for (const q of [-1, 1]) s.lock([[q * 0.12, 0.96, 0.5], [q * 0.46, 0.72, 0.52], [q * 0.67, 0.28, 0.32], [q * 0.7, -0.1, 0.22]], 0.08, h, { flat: 0.4 });
      s.hood(mixc(C.brass, C.dust, 0.62), { deep: 0.28, wide: 1.0, high: 1.04, back: 1.1, rim: mul(C.brass, 0.95), lining: mul(C.dust, 0.35), slack: 0.05, join: 0.36 });
      crossed(s, mixc(C.brass, C.dust, 0.66), mul(C.brass, 0.95), { pin: C.brass });
    },
  },
  // The salt-midwife: level, sparing, white with it. Her shawl is pinned like a bandage.
  isk: {
    skin: mixc(WARM, C.dust, 0.05), temple: 1.02, cheek: 1.05, jaw: 1.1, chin: 1.04, gaunt: 0.5, ridge: 1.25, brow: mul(C.bone, 0.55), thick: 1.2, browY: -0.028, slope: -0.005, eye: mul(C.teal, 1.05), open: 0.64, big: 0.94, cant: -0.1, nose: 1.14, noseW: 1.12, hump: 0.9, mouth: 1.08, full: 0.56, blush: 0.4, age: 0.85, mood: { frown: 0.14 }, shade: 0.12,
    wear: (s) => {
      s.coat(mixc(C.slate, C.lilac, 0.12), { wide: 1.04, edge: C.bone, open: mul(C.bone, 0.8), w0: 0.05 });
      s.neck(1.02);
      const h = mul(C.paper, 0.86);
      s.hair(h, { ...combed(0.74), lift: () => 0.05, strands: 28 });
      // White linen drawn close and flat across the brow, and the ends of it folded to the throat.
      s.hood(mul(C.bone, 0.9), { deep: 0.55, wide: 0.9, high: 0.99, back: 1.05, rim: C.frost, lining: mul(C.bone, 0.45), slack: 0.018, join: 0.33 });
      s.web(16, 3, (u, v) => { const a = (u - 0.5) * 2.4; const p = s.skull(a, lerp(0.74, 0.5, v) - 0.05 * a * a, 0.05); return p; }, { c: (_u, v) => (v > 0.7 ? C.frost : mul(C.bone, 0.9)), mat: MAT.cloth });
      crossed(s, mul(C.bone, 0.86), C.frost, { pin: C.frost });
    },
    marks: (s) => s.flecks(10, 41, (i) => [-0.45 + 0.9 * rnd(i, 1), -0.75 + 0.6 * rnd(i, 2)], (i) => 0.010 + 0.010 * rnd(i, 3), C.paper, 0.1),
  },
  // Kept in brine longer than anyone has been alive. He has gone the white of it, and it has grown on him.
  amos: {
    skin: mixc(C.paper, C.frost, 0.32), temple: 1.0, cheek: 0.92, jaw: 0.92, chin: 1.02, gaunt: 1, ridge: 1.3, brow: C.paper, thick: 1.6, browY: -0.03, slope: 0.1, eye: mul(C.teal, 1.2), shine: 0.25, open: 0.5, big: 0.98, cant: -0.8, nose: 1.18, noseW: 1.12, hump: 0.5, mouth: 1.0, full: 0.5, lip: mixc(C.lilac, C.frost, 0.4), blush: 0, age: 1,
    wear: (s) => {
      s.coat(mixc(C.frost, C.lilac, 0.15), { drop: 0.12, wide: 0.9, edge: C.paper, open: mul(C.bone, 0.8), w0: 0.03, fold: 0.11 });
      s.neck(0.86);
      s.collar(C.bone, { h: 0.12, r: 0.5, flare: 0.08, open: 0.6 });
      s.ears();
      // A fringe of it round a bare crown, floating as if there were still water.
      const h = mul(C.paper, 0.9);
      for (let i = 0; i < 46; i++) {
        const q = i % 2 ? 1 : -1;
        const a = q * lerp(1.12, 3.05, (i >> 1) / 22);
        const o = 0.12 + 0.16 * rnd(i, 2);
        const n = -0.38 - 0.42 * rnd(i, 3);
        s.lock([s.skull(a, 0.56 + 0.1 * rnd(i, 1), 0.01), s.skull(a, 0.24, 0.1), s.skull(a * 1.01, -0.1, 0.1 + o * 0.5), s.skull(a, n, 0.12 + o)], 0.1, mul(h, 0.85 + 0.2 * rnd(i, 4)));
      }
      // Crystals where he leans on nothing: the collar, the shoulder.
      for (let i = 0; i < 16; i++) {
        const a = rnd(i, 7) * 2.6 - 1.3;
        s.body.box([sin(a) * (0.62 + 0.6 * rnd(i, 8)), -1.42 - 0.32 * rnd(i, 9), 0.1 + 0.5 * cos(a)], [0.035, 0.035, 0.035], { c: C.paper, mat: MAT.glass, glow: 0.15 }, [1, rnd(i, 1), 0.4], [0.1, 1, rnd(i, 2)]);
      }
    },
    marks: (s) => {
      s.flecks(38, 51, (i) => [-0.56 + 1.12 * rnd(i, 1), i % 3 ? 0.3 + 0.55 * rnd(i, 2) : -0.7 + 0.6 * rnd(i, 2)], (i) => 0.012 + 0.022 * rnd(i, 3) ** 2, (i) => (i % 3 ? C.paper : C.frost), 0.12);
      moustache(s, mul(C.paper, 0.85), 0.55);
      beard(s, mul(C.paper, 0.85), 0.6);
    },
  },
  // Ash-fair hair tied back and always getting away; she listens with her head on one side. Glass to the wrists.
  wren: {
    skin: mixc(BONE, C.rose, 0.07), temple: 0.97, cheek: 1.02, jaw: 0.88, chin: 0.95, gaunt: 0.28, ridge: 0.55, brow: mul(mixc(C.bone, C.brass, 0.4), 0.52), thick: 0.85, browY: 0.012, slope: 0.03, eye: mul(C.teal, 1.15), shine: 0.15, open: 0.95, big: 1.08, cant: -0.15, nose: 0.92, noseW: 0.9, tip: 0.6, mouth: 0.94, full: 0.95, blush: 0.75,
    wear: (s) => {
      const violet = mixc(mixc(C.plum, C.slate, 0.3), C.lilac, 0.18);
      s.coat(violet, { wide: 0.86, drop: 0.05, fold: 0.1, folds: 11, paint: (_fr, v, c) => (abs(v - 0.44) < 0.018 ? mul(C.plum, 0.5) : c) });
      s.neck(0.86);
      s.collar(C.sage, { h: 0.2, r: 0.45, flare: 0.09, open: 0.3 });
      s.ears();
      const h = mixc(mixc(C.bone, C.gold, 0.2), C.dust, 0.2);
      s.hair(h, { edge: parted(0.82, 0.0, -0.72), part: true, lift: () => 0.085, strands: 26, streak: mul(C.dust, 0.9) });
      // Tied behind, the tail of it brought over one shoulder.
      s.lock([[0.42, -0.5, -0.55], [0.68, -0.82, -0.3], [0.76, -1.24, 0.16], [0.66, -1.72, 0.56], [0.56, -2.3, 0.78], [0.6, -2.7, 0.8]], 0.15, h, { flat: 0.8, end: 0.2 });
      s.head.ball([0.62, -0.76, -0.36], [0.14, 0.1, 0.14], { c: C.sage, mat: MAT.cloth, seg: 8 });
      for (const [q, k] of [[-1, 1], [1, 0.72]]) {
        s.lock([[q * 0.16, 0.86, 0.6], [q * 0.46, 0.66, 0.64], [q * 0.64, 0.24, 0.5], [q * 0.62, -0.28 * k, 0.48], [q * 0.56, -0.62 * k, 0.52]], 0.036, h);
        s.lock([[q * 0.56, 0.6, 0.42], [q * 0.76, 0.3, 0.32], [q * 0.76, -0.2 * k, 0.26], [q * 0.8, -0.5 * k, 0.24]], 0.03, h);
      }
      glassHand(s, [-0.98, -1.5, 0.98], 1, 1);
    },
    marks: (s) => s.flecks(16, 61, (i) => [(i % 2 ? 1 : -1) * (0.04 + 0.32 * rnd(i, 1)), -0.10 - 0.13 * rnd(i, 2)], (i) => 0.010 + 0.007 * rnd(i, 3), mul(mixc(C.brass, C.rose, 0.5), 0.6)),
  },
  // Sixty years a gardener of glass, and it has had both his arms. Dry, brown, and in no hurry.
  sallow: {
    skin: mixc(WARM, C.dust, 0.08), temple: 1.0, cheek: 1.02, jaw: 0.98, chin: 1.1, gaunt: 0.9, ridge: 1.3, brow: mul(C.bone, 0.75), thick: 1.8, browY: -0.02, slope: 0.075, eye: mul(C.sage, 1.0), open: 0.64, big: 0.94, cant: -0.55, nose: 1.16, noseW: 1.3, hump: 0.4, mouth: 1.1, full: 0.6, blush: 0.55, age: 1,
    wear: (s) => {
      s.coat(mixc(C.sage, C.lilac, 0.1), { wide: 0.92, drop: 0.08, edge: C.frost, open: mul(C.teal, 0.7), w0: 0.03 });
      s.neck(0.95);
      s.collar(C.frost, { h: 0.2, r: 0.5, flare: 0.08, open: 0.45 });
      s.ears();
      s.hair(mul(C.bone, 0.82), { edge: edge(0.72, -0.12, -0.8), lift: () => 0.06, top: 0.8, strands: 20, rough: 1.2 });
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.lock([[q * 0.66, 0.5, 0.2 - i * 0.16], [q * 0.8, 0.22, 0.14 - i * 0.16], [q * 0.84, -0.12, 0.08 - i * 0.16], [q * 0.9, -0.26, 0.0 - i * 0.16]], 0.06, mul(C.bone, 0.82));
      flatcap(s, mixc(C.teal, C.sage, 0.35));
      // Glass to the shoulder: a hand raised, and the whole sleeve of him behind it.
      const arm: P3[] = [];
      for (let i = 0; i <= 12; i++) { const v = i / 12; arm.push([-0.98 - 0.52 * sin(v * 2.3), -1.42 - 0.12 * sin(v * 3) - 1.5 * v ** 1.5, -0.12 + 0.55 * v]); }
      s.body.tube(arm, arm.map((_p, i) => 0.2 + 0.2 * sin(clamp(i / 5) * PI * 0.5) - 0.06 * clamp((i - 6) / 6)), { c: (u, v) => mixc(C.frost, C.lilac, 0.35 + 0.35 * sin(u * 11 + v * 9)), mat: MAT.glass, glow: 0.1, seg: 18, rim: 2.2 });
      glassHand(s, [-0.98, -1.5, 1.0], 1.08, 1);
    },
    marks: (s) => {
      // Two days of not shaving.
      s.flecks(70, 71, (i) => { const x = -0.52 + 1.04 * rnd(i, 1); return [x, -0.72 - 0.26 * rnd(i, 2) + 0.35 * x * x * 2.2]; }, () => 0.0085, mul(C.bone, 0.75));
    },
  },
  // The Registrar: warm, exact, unhurried, and ink to the wrist.
  ottilie: {
    skin: mixc(BONE, C.rose, 0.04), temple: 1.02, cheek: 1.04, jaw: 1.02, chin: 0.98, gaunt: 0.3, ridge: 0.8, brow: mul(C.dust, 0.6), thick: 0.85, browY: 0.025, slope: 0.04, eye: mul(C.slate, 1.5), open: 0.78, big: 0.96, cant: -0.2, nose: 1.06, noseW: 1.02, hump: 0.3, mouth: 1.0, full: 0.78, lip: mul(C.plum, 0.7), blush: 0.45, age: 0.6,
    wear: (s) => {
      s.coat(mixc(C.plum, C.slate, 0.15), { edge: C.gold, open: mul(C.plum, 0.4), w0: 0.012 });
      s.neck(0.96);
      s.collar(mul(C.plum, 0.7), { h: 0.38, r: 0.47, flare: 0.03, open: 0.16, mat: MAT.coat });
      s.collar(C.gold, { y: -0.985, h: 0.045, r: 0.495, flare: 0.0, open: 0.16, mat: MAT.metal });
      s.ears();
      const h = mixc(C.dust, C.bone, 0.18);
      s.hair(h, { edge: edge(0.80, 0.06, -0.72), lift: (a, v) => 0.16 + 0.08 * v * abs(sin(a)), strands: 20, streak: mul(C.bone, 0.8), rough: 0.4 });
      bun(s, [0, 1.36, -0.24], 0.36, h);
      // A pen behind the ear, and the wire of her spectacles on a chain.
      s.head.strip([[0.72, 0.02, 0.1], [0.86, 0.36, -0.06], [0.99, 0.72, -0.22], [1.04, 0.98, -0.34]], [0.02, 0.10, 0.13, 0.02], [0.5, -0.2, 0.7], { c: C.paper, mat: MAT.hair, glow: 0.06 });
      s.glasses(mul(C.brass, 1.05), 0.16);
      for (const q of [-1, 1]) {
        const pts: P3[] = [];
        for (let i = 0; i <= 14; i++) { const v = i / 14; pts.push([q * lerp(0.78, 0.5, v ** 2), lerp(0.02, -1.2, v) - 0.14 * sin(v * PI), lerp(-0.1, 0.36, v)]); }
        s.head.rod(pts, 0.012, { c: C.gold, mat: MAT.metal });
      }
      // Her hands, folded at the collar, black to the wrist.
      const v0 = s.m.nv;
      const ink = (u: number, v: number): RGB => mixc(mul(C.ink, 1.6), C.plum, 0.14 + 0.1 * sin(u * 12 + v * 7));
      for (const q of [-1, 1]) {
        s.body.tube([[q * 1.1, -3.3, 0.7], [q * 0.62, -2.78, 0.98], [q * 0.24, -2.42, 1.06]], [0.26, 0.17, 0.12], { c: (u, v) => (v < 0.45 ? mixc(C.plum, C.slate, 0.15) : v < 0.52 ? C.gold : ink(u, v)), mat: MAT.coat, seg: 13 });
        s.body.ball([q * 0.12, -2.34, 1.08], [0.19, 0.15, 0.12], { c: ink, mat: MAT.skin, seg: 11 });
        for (let i = 0; i < 4; i++) s.body.tube([[q * 0.06, -2.24 - i * 0.075, 1.16], [-q * 0.08, -2.22 - i * 0.078, 1.2 - q * 0.02], [-q * 0.2, -2.26 - i * 0.08, 1.12]], [0.043, 0.04, 0.02], { c: ink, mat: MAT.skin, seg: 7 });
      }
      for (let k = v0; k < s.m.nv; k++) s.m.v[k * 16 + 1] += 0.4;
    },
  },
  // Seventy, with a lamplighter's shoulders. Everything she needs is pushed into her hair or down her nose.
  nan: {
    skin: mixc(mixc(FAIR, C.rose, 0.10), C.brass, 0.10), temple: 1.02, cheek: 1.2, jaw: 1.17, chin: 0.9, gaunt: 0.06, ridge: 0.7, brow: mul(C.bone, 0.62), thick: 1.1, browY: 0.022, slope: 0.06, eye: mul(C.frost, 0.95), shine: 0.12, open: 0.72, big: 1.0, cant: -0.5,
    nose: 0.96, noseW: 1.28, tip: 0.9, mouth: 1.12, full: 0.7, blush: 1.45, age: 1, mood: { smile: 0.3, squint: 0.2 },
    wear: (s) => {
      s.coat(mixc(C.slate, C.lilac, 0.3), { wide: 1.06, edge: C.brass, open: mul(C.bone, 0.5), w0: 0.03 });
      s.neck(1.08);
      s.collar(mixc(C.slate, C.lilac, 0.42), { h: 0.2, r: 0.52, flare: 0.08, open: 0.5 });
      // The kerchief every lamplighter ties the same way, and the brass badge of the hall.
      const pts: P3[] = [];
      for (let i = 0; i <= 24; i++) { const e = (i / 24) * TAU; pts.push([sin(e) * 0.56, -1.24 - 0.09 * cos(e) + 0.02 * sin(e * 4), -0.12 + cos(e) * 0.5]); }
      s.body.tube(pts, [0.115], { c: (u, v) => mul(C.ember, 0.66 + 0.14 * sin(u * 17 + v * 26)), mat: MAT.cloth, seg: 10, g: 0.9 }, false);
      s.body.ball([0.02, -1.36, 0.46], [0.13, 0.12, 0.1], { c: mul(C.ember, 0.74), mat: MAT.cloth, seg: 9 });
      for (const [x, l] of [[-0.1, 0.6], [0.12, 0.5]]) s.body.strip([[x * 0.4, -1.38, 0.5], [x, -1.6, 0.68], [x * 1.7, -1.6 - l * 0.5, 0.8], [x * 2.1, -1.6 - l, 0.84]], [0.1, 0.2, 0.22, 0.04], [1, 0, 0], { c: (_u, v) => mul(C.ember, 0.72 - 0.14 * v), mat: MAT.cloth });
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.0, 1.7, v); return [x, -2.02 - 1.7 * v, 0.76 - 0.15 * x * x + 0.03]; }, { c: (u, v) => mul(C.brass, (v < 0.08 || abs(u - 0.5) > 0.46 ? 0.95 : 0.58) + 0.06 * sin(u * 30 + v * 17)), mat: MAT.coat, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.44, -1.28, -0.05], [q * 0.52, -1.48, 0.34], [q * 0.48, -2.04, 0.74]], 0.15, [1, 0, 0], { c: mul(C.brass, 0.7), mat: MAT.coat });
      s.body.ball([0.66, -1.92, 0.66], [0.1, 0.12, 0.04], { c: C.gold, mat: MAT.metal, seg: 9, g: 0.6, glow: 0.18 });
      s.ears();
      const h = mixc(C.bone, C.paper, 0.45);
      s.hair(h, { edge: edge(0.82, 0.08, -0.72), lift: (a, v) => 0.13 + 0.07 * v * abs(sin(a)), strands: 20, streak: mul(C.dust, 1.1), rough: 1 });
      bun(s, [-0.08, 1.28, -0.34], 0.38, h);
      // A taper through the bun, and a pencil. She has been looking for the pencil.
      s.head.rod([[-0.66, 1.52, -0.3], [0.44, 1.12, -0.06]], 0.026, { c: C.gold, mat: MAT.metal });
      s.head.rod([[0.5, 1.62, -0.36], [-0.3, 1.16, -0.02]], 0.022, { c: mul(C.ember, 0.8), mat: MAT.wood });
      for (const [q, k] of [[-1, 1], [1, 0.7]]) s.lock([[q * 0.54, 0.76, 0.38], [q * 0.77, 0.46, 0.36], [q * 0.8, 0.08 * k, 0.26], [q * 0.74, -0.24 * k, 0.3]], 0.034, h);
      s.lock([[-0.12, 0.94, 0.52], [-0.34, 0.9, 0.68], [-0.46, 0.66, 0.68], [-0.42, 0.5, 0.7]], 0.026, h);
      s.glasses(mul(C.gold, 0.95), 0.15);
    },
  },
  // The Keeper of the Lines. Forty-odd and grey with it, exact, and no sleep in her; the wax has started at her collar.
  hesper: {
    skin: mixc(BONE, C.slate, 0.07), temple: 0.98, cheek: 0.96, jaw: 1.0, chin: 1.06, gaunt: 0.95, ridge: 0.9, brow: mul(C.dust, 0.62), thick: 1.0, browY: -0.006, slope: 0.055, eye: mul(C.slate, 1.7), shine: 0.1, open: 0.74, big: 1.0, cant: -0.45,
    nose: 1.08, noseW: 0.94, hump: 0.35, mouth: 0.98, full: 0.62, lip: mixc(mul(C.rose, 0.4), C.slate, 0.25), blush: 0.1, age: 0.62, mood: { grief: 0.16, frown: 0.12 }, shade: 0.12,
    wear: (s) => {
      const wax = mixc(C.bone, C.gold, 0.14);
      s.coat(mixc(C.slate, C.dust, 0.16), { wide: 0.94, drop: 0.06, edge: C.brass, open: mul(C.slate, 0.4), w0: 0.012 });
      s.neck(0.92);
      s.collar(mul(C.slate, 0.9), { h: 0.34, r: 0.46, flare: 0.02, open: 0.3, mat: MAT.coat });
      s.ears();
      const h = mixc(C.bone, C.dust, 0.42);
      s.hair(h, { edge: parted(0.84, 0.02, -0.72), part: true, lift: () => 0.07, strands: 26, streak: mul(C.dust, 0.75) });
      for (const q of [-1, 1]) s.lock([[q * 0.04, 0.96, 0.52], [q * 0.36, 0.78, 0.6], [q * 0.62, 0.36, 0.46], [q * 0.69, -0.1, 0.34]], 0.07, h, { flat: 0.4 });
      s.hood(mixc(C.slate, C.lilac, 0.2), { deep: 0.4, wide: 1.0, high: 1.03, back: 1.14, slack: 0.04, rim: mul(C.brass, 0.85), lining: mul(C.slate, 0.42), join: 0.32 });
      crossed(s, mixc(C.slate, C.lilac, 0.22), mul(C.brass, 0.85));
      // The keys of the valves, on their ring, and the drip from every lamp she has ever trimmed.
      const ring: P3[] = [];
      for (let i = 0; i <= 18; i++) { const e = (i / 18) * TAU; ring.push([0.5 + cos(e) * 0.13, -2.1 + sin(e) * 0.13, 0.95]); }
      s.body.tube(ring, [0.017], { c: C.brass, mat: MAT.metal, seg: 6 }, false);
      for (let i = 0; i < 4; i++) { const x = 0.41 + i * 0.062; s.body.rod([[x, -2.22, 0.95 + 0.02 * i], [x + 0.02 * (i - 1.5), -2.52 - 0.05 * (i % 2), 0.99]], 0.02, { c: mul(C.brass, 0.7 + 0.12 * (i % 3)), mat: MAT.metal }); }
      for (let i = 0; i < 9; i++) {
        const e = lerp(0.5, 1.9, rnd(i, 1));
        const y = -1.3 - 0.4 * rnd(i, 2);
        const n = 0.25 + 0.5 * rnd(i, 3);
        const run: P3[] = [0, 0.5, 1].map((v) => s.onCoat(e, y - n * v, 0.16 + 0.04 * v));
        s.body.tube(run, [0.03, 0.036, 0.048], { c: wax, mat: MAT.wax, seg: 7, glow: 0.16 });
      }
    },
    marks: (s) => {
      // It has got as far as her jaw on the one side. She hasn't mentioned it.
      const wax = mul(mixc(C.paper, C.gold, 0.14), 0.95);
      const from = s.m.nv;
      s.web(20, 12, (u, v) => {
        const x = lerp(0.34, 0.66, u) + 0.02 * sin(v * 6);
        const y = lerp(-0.42 + 0.26 * u + 0.05 * sin(u * 11 + 1), -0.93 + 0.05 * sin(u * 15), v);
        return [x, y, s.over(x, y) + 0.006 + 0.03 * sin(clamp(v * 1.4) * PI * 0.5) * max(0, sin(u * PI)) ** 0.5];
      }, { c: (u, v) => mul(wax, 0.86 + 0.1 * sin(u * 22 + v * 5)), mat: MAT.wax, glow: 0.14, g: 0.8, rim: 0.6 }, true);
      s.cling(from);
      for (const [x, y, l] of [[0.47, -0.22, 0.0], [0.56, -0.12, 0.05], [0.36, -0.5, 0.04]]) s.flecks(1, 91, () => [x, y + l], () => 0.026, wax);
    },
  },
  // Wren's mother, in the heart of the pane: Wren's bones, thirty for good, and all of it gone to glass but the listening.
  ysolde: {
    skin: mixc(mul(C.frost, 0.95), C.paper, 0.35), waxen: true, temple: 0.97, cheek: 1.0, jaw: 0.88, chin: 0.96, gaunt: 0.4, ridge: 0.55, brow: mul(mixc(C.plum, C.lilac, 0.4), 0.6), thick: 0.8, browY: 0.014, slope: 0.045, eye: mul(C.teal, 1.35), shine: 0.6, open: 0.82, big: 1.08, cant: -0.2,
    nose: 0.93, noseW: 0.9, tip: 0.5, mouth: 0.94, full: 0.95, lip: mixc(C.lilac, C.frost, 0.35), blush: 0.05, mood: { grief: 0.12, smile: 0.12 }, give: 0.45,
    wear: (s) => {
      const glass = (k: number) => (u: number, v: number): RGB => mul(mixc(C.frost, C.lilac, 0.35 + 0.35 * sin(u * 17 + v * 11)), k);
      s.coat(mixc(C.lilac, C.frost, 0.45), { mat: MAT.glass, wide: 0.86, drop: 0.08, fold: 0.1, folds: 11, open: mul(C.plum, 0.3), w0: 0.02, edge: C.frost });
      s.neck(0.85);
      s.ears();
      const h = mixc(mixc(C.plum, C.lilac, 0.45), C.frost, 0.2);
      s.hair(h, { edge: parted(0.82, -0.1, -0.9), part: true, lift: () => 0.09, strands: 24, streak: mul(C.frost, 0.8) });
      // Down either side of her, and on into the glass.
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.lock([[q * (0.05 + i * 0.08), 0.95 - 0.02 * i, 0.55 - 0.06 * i], [q * (0.46 + 0.05 * i), 0.62, 0.56 - 0.1 * i], [q * (0.68 + 0.04 * i), -0.02, 0.4 - 0.1 * i], [q * (0.62 + 0.09 * i + 0.05 * rnd(i, q > 0 ? 8 : 9)), -0.9 - 0.1 * i, 0.44 - 0.1 * i], [q * (0.7 + 0.13 * i - 0.1 * rnd(i, q > 0 ? 6 : 7)), -1.8, 0.7 - 0.1 * i], [q * (0.66 + 0.2 * i), -2.8, 0.8 - 0.1 * i]], 0.085, h, { flat: 0.45, end: 0.35 });
      // The pane she is in: facets behind her, their edges lit, and leaves of it at her shoulders.
      const half = (v: number): number => 1.5 * sin(clamp(v * 1.06) * PI * 0.5) ** 0.62 * (1 - 0.12 * v);
      const leaf = (u: number, v: number, z = 0): P3 => { const x = (u - 0.5) * 2; return [x * half(v), 1.72 - 4.9 * v, -0.62 + 0.30 * x * x + z]; };
      s.web(18, 16, leaf, { c: (u, v) => {
        const x = abs(u - 0.5) * 2;
        return mixc(mixc(mul(C.plum, 0.32), mul(C.teal, 0.30), 0.5 + 0.5 * sin(v * 7 + u * 3)), C.frost, 0.05 + 0.4 * ramp(0.72, 1, x));
      }, mat: MAT.glass, glow: 0.05, here: () => 0, rim: 1.2 });
      // Its lit edge, and the lines it broke and healed along.
      for (const q of [0, 1]) { const e: P3[] = []; for (let i = 0; i <= 16; i++) e.push(leaf(q, i / 16, 0.02)); s.body.tube(e, [0.026], { c: C.frost, mat: MAT.wax, seg: 5, glow: 0.5, rim: 0 }, false); }
      for (const [u0, v0, u1, v1] of [[0.5, 0.0, 0.24, 0.2], [0.24, 0.2, 0.0, 0.34], [0.24, 0.2, 0.3, 0.42], [0.5, 0.0, 0.79, 0.24], [0.79, 0.24, 1, 0.3], [0.79, 0.24, 0.74, 0.5], [0.3, 0.42, 0.0, 0.62], [0.74, 0.5, 1, 0.6]]) {
        const e: P3[] = []; for (let i = 0; i <= 4; i++) e.push(leaf(lerp(u0, u1, i / 4), lerp(v0, v1, i / 4), 0.02)); s.body.tube(e, [0.012], { c: C.lilac, mat: MAT.wax, seg: 4, glow: 0.35, rim: 0 }, false);
      }
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = q * (0.74 + 0.2 * i);
        const y = -1.34 - 0.1 * i;
        s.body.strip([[x, y - 0.1, 0.2], [x + q * 0.08, y + 0.12, 0.26], [x + q * 0.13, y + 0.34 + 0.06 * (i % 2), 0.2]], [0.02, 0.14, 0.004], [1, 0, 0.3 * q], { c: glass(0.9), mat: MAT.glass, glow: 0.2, rim: 2 });
      }
    },
    marks: (s) => {
      // Where the grafts took: clear lines, and light in the bottom of them.
      const seam = (pts: Array<[number, number]>): void => { s.line(pts, 0.022, mul(C.frost, 0.62), { even: true }); s.line(pts, 0.008, C.frost, { glow: 0.4, off: 0.011, even: true }); };
      seam([[-0.52, 0.5], [-0.47, 0.3], [-0.52, 0.08], [-0.44, -0.14], [-0.48, -0.36], [-0.4, -0.6]]);
      seam([[-0.47, 0.3], [-0.36, 0.42], [-0.3, 0.62]]);
      seam([[-0.48, -0.36], [-0.34, -0.42], [-0.3, -0.5]]);
      seam([[0.5, 0.16], [0.54, -0.1], [0.47, -0.36], [0.5, -0.58]]);
    },
  },
  // Vespera Vey, with the veil put back. What the mask was over: a singer's face that nobody has used for nine years,
  // herself among them, still coming in. The page's own words show through it at the edges.
  vey: {
    skin: mixc(BONE, C.lilac, 0.16), temple: 0.95, cheek: 1.0, jaw: 0.86, chin: 0.98, gaunt: 0.62, ridge: 0.6, brow: mul(mixc(C.plum, C.slate, 0.3), 0.42), thick: 0.85, browY: 0.012, slope: 0.05, eye: mixc(mul(C.plum, 1.25), C.lilac, 0.3), shine: 0.12, open: 0.8, big: 1.05, cant: 0.15,
    nose: 1.02, noseW: 0.84, hump: 0.18, mouth: 1.04, full: 1.02, lip: mixc(mul(C.rose, 0.55), C.plum, 0.25), blush: 0.3, age: 0.3, mood: { grief: 0.34 }, shade: 0.1, give: 0.8,
    wear: (s) => {
      const cloth = mixc(C.plum, C.lilac, 0.24);
      s.coat(mul(cloth, 0.8), { mat: MAT.script, wide: 0.82, drop: 0.16, fold: 0.12, folds: 9, open: mul(C.ink, 0.5), w0: 0.05, edge: mul(C.lilac, 1.2) });
      s.neck(0.82);
      s.ears();
      const h = mixc(mul(C.plum, 0.5), C.slate, 0.35);
      s.hair(h, { edge: parted(0.80, -0.16, -0.9), part: true, lift: () => 0.085, strands: 26, streak: mul(C.lilac, 0.7) });
      for (const q of [-1, 1]) for (let i = 0; i < 2; i++) s.lock([[q * (0.05 + 0.1 * i), 0.94, 0.58], [q * (0.42 + 0.08 * i), 0.66, 0.62 - 0.1 * i], [q * (0.65 + 0.05 * i), 0.08, 0.46 - 0.12 * i], [q * (0.63 + 0.06 * i), -0.6, 0.42 - 0.08 * i], [q * (0.52 + 0.1 * i), -1.3, 0.5 - 0.08 * i]], 0.068, h);
      // The same veil, put back off her brow: its seams are still lit, what is left of them.
      const rim = s.hood(cloth, { mat: MAT.script, deep: 0.36, wide: 1.06, high: 1.13, back: 1.5, slack: 0.055, rim: mul(C.lilac, 1.3), lining: mul(C.plum, 0.2), low: -2.4, join: 0.72 });
      for (const q of [-1, 1]) for (let i = 0; i < 9; i++) s.head.ball(rim(0.5 + q * lerp(0.09, 0.42, i / 8), 0.0), 0.019, { c: i % 3 ? C.lilac : C.paper, mat: MAT.wax, seg: 5, glow: i % 4 === 1 ? 0.1 : 0.7, rim: 0 });
    },
    marks: (s) => {
      // The mend that ran down the mask runs down her as well, and the crying has been going on for some time.
      s.line([[0.21, 0.62], [0.27, 0.46], [0.22, 0.32], [0.30, 0.2]], 0.014, mul(C.lilac, 0.6));
      s.line([[0.44, -0.1], [0.42, -0.2], [0.45, -0.32]], 0.012, mul(C.lilac, 0.6));
    },
  },
  // Not a face either: a bell where the head was, one slit, and something warm that looks out of it.
  tollen: { skin: C.brass, brow: C.brass, eye: C.gold, bare: true, kind: 'bell', give: 0.4, wear: (s) => tollen(s), live: (s, st) => {
    // The slit's own light: narrow when he is sad, wide when he is startled.
    const h = 0.15 * (1 + 0.55 * (st.wide ?? 0) - 0.5 * (st.grief ?? 0) + 0.12 * (st.smile ?? 0));
    const arc = (y: number, e: number, off: number): P3 => [sin(e) * (R(y) + off), y, -0.1 + cos(e) * (R(y) + off)];
    s.web(26, 2, (u, v) => arc(0.165 + (0.5 - v) * h * (1 - abs(u * 2 - 1) ** 3) - 0.03 * (st.grief ?? 0) * abs(u * 2 - 1), (u - 0.5) * 1.72, 0.03), { c: (u) => {
      const two = max(exp(-(((u - 0.32) / 0.085) ** 2)), exp(-(((u - 0.68) / 0.085) ** 2)));
      return mul(mixc(C.gold, C.paper, 0.15 + 0.4 * two), 0.22 + 0.95 * two);
    }, mat: 17, glow: 1.5, rim: 0 });
  } },
};

function dace(s: Sculpt): void {
  s.coat(mixc(C.dust, C.lilac, 0.14), { wide: 0.94, edge: C.lilac, open: mul(C.bone, 0.7), w0: 0.02 });
  s.neck(0.94);
  s.collar(C.lilac, { h: 0.16, r: 0.48, flare: 0.1, open: 0.4 });
  s.ears();
  const h = mixc(mul(C.brass, 1.05), C.ember, 0.16);
  s.hair(h, { edge: edge(0.66, 0.0, -0.72), lift: () => 0.1, top: 0.93, strands: 14, rough: 2, streak: mul(C.gold, 0.9) });
  // Curls, and more curls.
  for (let i = 0; i < 100; i++) {
    const a = (rnd(i, 1) - 0.5) * 5.8;
    const front = abs(a) < 1;
    const y = front ? 0.62 + 0.24 * rnd(i, 2) : lerp(-0.45, 0.75, rnd(i, 2));
    const p = s.skull(a, y, 0.10 + 0.06 * rnd(i, 3));
    const r = 0.058 + 0.05 * rnd(i, 4);
    const lean = (rnd(i, 6) - 0.5) * 1.6;
    const c = mixc(h, rnd(i, 5) > 0.5 ? C.gold : mul(C.ember, 0.6), 0.28);
    const pts: P3[] = [];
    for (let k = 0; k <= 8; k++) { const e = (k / 8) * TAU * 1.5 * (i % 2 ? 1 : -1) + i; const q = r * (1.15 - 0.95 * (k / 8)); pts.push([p[0] + cos(e) * q, p[1] + sin(e) * q, p[2] + 0.06 * (k / 8) + cos(e) * q * lean]); }
    s.head.tube(pts, [0.042], { c: (u, v) => mul(c, 0.75 + 0.35 * sin(u * 15 + v * 11)), mat: MAT.hair, seg: 5, g: 0.75 });
  }
  // The cap, pushed to the back of it.
  s.head.ball([-0.08, 0.92, -0.32], [0.98, 0.46, 0.94], { c: (u, v) => mul(mixc(C.lilac, C.dust, 0.35), 0.8 + 0.12 * sin(u * 40) * v), mat: MAT.cloth, seg: 22, rim: 1.1 }, undefined, (n) => [n[0], n[1] * (n[1] < 0 ? 0.45 : 1) + 0.16 * n[2] * -1, n[2]]);
  s.web(18, 4, (u, v) => { const a = (u - 0.5) * 2.1; const r = 0.86 + 0.3 * v * cos(a * 0.8); return [sin(a) * r - 0.05, 0.92 - 0.05 * v - 0.07 * a * a + 0.12 * cos(a) * 0.4, -0.18 + cos(a) * (0.86 + 0.24 * v)]; }, { c: mul(mixc(C.lilac, C.dust, 0.35), 0.72), mat: MAT.cloth });
}

/** The curve of her mask. */
const shade = (u: number, v: number, off = 0): P3 => {
  const e = (u - 0.5) * 2.7;
  const y = lerp(0.86, -0.98, v);
  const k = (y + 0.06) / 0.92;
  const w = 0.60 * Math.sqrt(max(0, 1 - abs(k) ** 2.5)) * (y < 0 ? 1 - 0.12 * k * k : 1) + 0.01;
  const z = 0.12 + cos(e) * (0.50 * Math.sqrt(max(0, 1 - abs(k) ** 2.4)) + 0.02);
  const nose = 0.075 * exp(-((sin(e) * w / 0.07) ** 2)) * ramp(0.3, -0.2, y) * ramp(-0.42, -0.28, y);
  const socket = 0.03 * exp(-(((abs(sin(e) * w) - 0.25) / 0.17) ** 2) - ((y - 0.06) / 0.12) ** 2);
  return [sin(e) * (w + off), y, z + nose - socket + off];
};

function vespera(s: Sculpt): void {
  const cloth = mixc(C.plum, C.lilac, 0.24);
  s.coat(mul(cloth, 0.8), { mat: MAT.script, wide: 0.82, drop: 0.16, fold: 0.12, folds: 9, open: C.black, w0: 0.06, edge: mul(C.lilac, 1.2) });
  // Nobody's throat; the dark goes down into the collar.
  s.head.tube([[0, 0.9, -0.3], [0, 0, -0.2], [0, -0.9, -0.2], [0, -1.7, -0.1]], [[0.5, 0.5], [0.72, 0.7], [0.55, 0.55], [0.7, 0.8]], { c: C.black, mat: MAT.cloth, seg: 18, rim: 0 });
  // The veil: two layers, the under one longer, and the seams of it are the spells she sang.
  const rim = s.hood(cloth, { mat: MAT.script, deep: 0.74, wide: 1.0, high: 1.12, back: 1.5, slack: 0.05, rim: mul(C.lilac, 1.35), lining: mul(C.plum, 0.12), low: -2.4, join: 0.72 });
  for (const q of [-1, 1]) for (let i = 0; i < 15; i++) {
    s.head.ball(rim(0.5 + q * lerp(0.05, 0.4, i / 14), 0.03), 0.021, { c: i % 3 ? C.lilac : C.paper, mat: MAT.wax, seg: 5, glow: 0.9, rim: 0 });
  }
  // The mask: a lamp shade's curve, two cuts it does not look through, and a mouth that is only there while she sings.
  const at = shade;
  s.web(36, 34, (u, v) => at(u, v), { c: (u, v) => {
    const p = at(u, v);
    let c = mixc(C.bone, C.paper, 0.3);
    // A fine crack, mended, from the temple to the cheek.
    const crack = exp(-(((p[0] - 0.2 - 0.1 * sin(p[1] * 9)) / 0.012) ** 2)) * ramp(0.72, 0.5, p[1]) * ramp(-0.3, 0.0, p[1]);
    c = mixc(c, mul(C.lilac, 0.7), 0.7 * crack);
    return mixc(c, mul(C.rose, 0.55), 0.55 * exp(-((p[0] / 0.12) ** 2) - ((p[1] + 0.52) / 0.045) ** 2));
  }, mat: MAT.wax, glow: 0.05, rim: 0.5, g: 0.9 });
  for (const q of [-1, 1]) s.web(12, 2, (u, v) => {
    const x = q * (0.245 + (u - 0.5) * 0.31);
    const sag = 0.05 * (1 - ((u - 0.5) * 2) ** 2);
    const th = 0.026 * (1 - ((u - 0.5) * 2) ** 2) + 0.003;
    const y = 0.05 - sag + (0.5 - v) * 2 * th;
    const e = Math.asin(clamp(abs(x) / 0.61)) * Math.sign(x);
    const p = at(e / 2.7 + 0.5, (0.86 - y) / 1.84, 0.012);
    return [x, y, p[2]];
  }, { c: C.black, mat: 17, rim: 0 }, q < 0);
}

function pell(s: Sculpt): void {
  const cloth = mixc(mul(C.slate, 1.15), C.dust, 0.2);
  s.coat(cloth, { wide: 0.98, drop: 0.12, fold: 0.1, folds: 8, mat: MAT.cloth });
  s.head.ball([0, 0.05, -0.12], [0.84, 1.12, 0.78], { c: C.black, mat: MAT.cloth, seg: 14, rim: 0 });
  s.hood(cloth, { deep: 0.98, wide: 1.04, high: 1.04, back: 1.5, peak: 0.16, lining: mul(C.ink, 0.35), slack: 0.05, rim: mul(C.slate, 1.0), join: 0.5 });
  crossed(s, mul(cloth, 0.8), mul(C.slate, 0.9), { y: -1.18 });
  // The pole across his shoulder.
  s.body.tube([[1.02, -3.9, 0.55], [1.14, -1.4, 0.42], [1.24, 1.6, 0.2]], [0.052, 0.05, 0.045], { c: (_u, v) => mul(C.brass, 0.6 + 0.12 * sin(v * 60)), mat: MAT.wood, seg: 9 });
}

/** A bell from the side: how wide it is at each height. */
const B: Array<[number, number]> = [[1.12, 0.06], [1.10, 0.26], [1.03, 0.43], [0.9, 0.56], [0.7, 0.64], [0.4, 0.69], [0.1, 0.735], [-0.2, 0.80], [-0.44, 0.89], [-0.62, 1.0], [-0.74, 1.08], [-0.80, 1.09]];
const R = (y: number): number => { for (let i = 0; i + 1 < B.length; i++) if (y <= B[i][0] && y >= B[i + 1][0]) return lerp(B[i + 1][1], B[i][1], (y - B[i + 1][0]) / (B[i][0] - B[i + 1][0])); return 1; };

function tollen(s: Sculpt): void {
  const clay = mixc(C.dust, C.lilac, 0.42);
  // The shoulder of the urn, banded and riveted, and the post the bell is hung on.
  s.body.tube([[0, -1.56, -0.1], [0, -1.66, -0.1], [0, -1.86, -0.1], [0, -2.14, -0.1], [0, -2.5, -0.1], [0, -3.0, -0.1], [0, -3.6, -0.1]], [0.4, 0.72, 1.12, 1.42, 1.62, 1.7, 1.64], { c: (u, v) => (abs(((u * 8) % 1) - 0.5) > 0.465 ? mul(C.slate, 0.35) : mul(clay, 0.7 + 0.12 * sin(Math.floor(u * 8) * 2.3) + 0.05 * sin(v * 40))), mat: MAT.metal, seg: 48, rim: 1.4 }, false);
  s.body.tube([[0, -2.36, -0.1], [0, -2.38, -0.1], [0, -2.58, -0.1], [0, -2.6, -0.1]], [1.60, 1.68, 1.70, 1.64], { c: mul(C.brass, 0.8), mat: MAT.metal, seg: 44 }, false);
  for (let i = 0; i < 13; i++) { const q = (i / 12 - 0.5) * 2.7; s.body.ball([sin(q) * 1.7, -2.48, -0.1 + cos(q) * 1.7], 0.055, { c: C.gold, mat: MAT.metal, seg: 6, g: 0.6 }); }
  s.body.tube([[0, -0.9, -0.1], [0, -1.62, -0.1]], [0.15, 0.17], { c: C.brass, mat: MAT.metal, seg: 14 }, false);
  // The bell. Rain has been at it: green in the runs under each band.
  s.head.tube(B.map((q): P3 => [0, q[0], -0.1]), B.map((q) => q[1]), { c: (u, v) => {
    const run = sin(u * 47) * 0.5 + sin(u * 29 + 2) * 0.5;
    return mixc(mixc(mul(C.brass, 0.62), mul(C.teal, 0.42), run > 0.2 && v > 0.25 ? 0.45 : 0.06), C.gold, v > 0.93 ? 0.7 : 0);
  }, mat: MAT.metal, seg: 48, rim: 1.3, g: 0.95 }, false);
  for (const [y, w, c] of [[0.78, 0.03, C.brass], [0.7, 0.02, C.brass], [-0.36, 0.028, C.brass], [-0.76, 0.04, C.gold]] as Array<[number, number, RGB]>)
    s.head.tube([[0, y + w, -0.1], [0, y, -0.1], [0, y - w, -0.1]], [R(y) + 0.005, R(y) + w, R(y) + 0.008], { c: mul(c, 0.8), mat: MAT.metal, seg: 40, g: 0.7 }, false);
  const crown: P3[] = [];
  for (let i = 0; i <= 12; i++) { const e = (i / 12) * PI; crown.push([cos(e) * 0.17, 1.08 + sin(e) * 0.24, -0.1]); }
  s.head.tube(crown, [0.045], { c: C.brass, mat: MAT.metal, seg: 8 });
  // Dark inside the mouth of it, and the clapper that is his voice.
  s.head.tube([[0, -0.70, -0.1], [0, -0.79, -0.1]], [0.95, 1.05], { c: C.black, mat: MAT.cloth, seg: 24, rim: 0 });
  // (Hung a little free of the head: it is carried by both, so it lags.)
  const c0 = s.m.nv;
  s.head.rod([[0, -0.7, 0.02], [0, -1.0, 0.06]], 0.03, { c: mul(C.brass, 0.6), mat: MAT.metal });
  s.head.ball([0, -1.08, 0.07], [0.14, 0.15, 0.14], { c: mul(C.brass, 0.75), mat: MAT.metal, seg: 12 });
  for (let k = c0; k < s.m.nv; k++) s.m.v[k * 16 + 14] = 0.35;
  // The slit, its two lips, and who is still in there.
  const arc = (y: number, e: number, off: number): P3 => [sin(e) * (R(y) + off), y, -0.1 + cos(e) * (R(y) + off)];
  s.web(24, 3, (u, v) => arc(lerp(0.33, 0.0, v), (u - 0.5) * 2.0, 0.012), { c: C.black, mat: MAT.cloth, rim: 0 });
  for (const [y, w] of [[0.35, 0.05], [-0.02, 0.036]]) {
    const lip: P3[] = [];
    for (let i = 0; i <= 18; i++) lip.push(arc(y, (i / 18 - 0.5) * 2.1, 0.02));
    s.head.tube(lip, [w], { c: C.brass, mat: MAT.metal, seg: 8, g: 0.7 });
  }
  // A ringer's scarf, still knotted where his neck was.
  for (const [y, r, t] of [[-1.42, 0.3, 0], [-1.52, 0.36, 1]]) {
    const pts: P3[] = [];
    for (let i = 0; i <= 20; i++) { const e = (i / 20) * TAU + t; pts.push([sin(e) * r, y + 0.03 * sin(e * 2), -0.08 + cos(e) * r]); }
    s.body.tube(pts, [0.1], { c: (u, v) => mul(C.ember, 0.72 + 0.16 * sin(u * 19 + v * 26)), mat: MAT.cloth, seg: 10 }, false);
  }
  s.body.ball([0.1, -1.5, 0.34], [0.13, 0.12, 0.1], { c: mul(C.ember, 0.8), mat: MAT.cloth, seg: 9 });
  for (const [x, l, c] of [[0.02, 0.8, C.ember], [0.26, 0.62, C.rose]] as Array<[number, number, RGB]>) s.body.strip([[x + 0.08, -1.52, 0.45], [x + 0.13, -1.75, 0.96], [x + 0.16, -1.8 - l * 0.4, 1.42], [x + 0.18, -1.8 - l * 0.7, 1.62], [x + 0.2, -1.8 - l, 1.72]], [0.14, 0.2, 0.24, 0.26], [1, 0, 0], { c: mul(c, 0.8), mat: MAT.cloth });
}

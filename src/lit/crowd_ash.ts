// The Ember Downs, the Kiln Island and the Nameburnt: faces met once. See bustfolk.ts for how a head is described.

import type { Sculpt, Who } from './bust';
import type { AshFolk } from './cue';
import { MAT, P3, RGB } from './gl';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';
import { BONE, FAIR, WARM, beard, bun, combed, crossed, edge, moustache, parted } from './bustkit';

const { sin, cos, abs, max, sqrt, PI } = Math;

const BROWN = mixc(mul(C.brass, 0.62), C.plum, 0.16);
const ASHEN = mixc(C.dust, C.slate, 0.35);
const EMBER = mul(C.ember, 0.8);
/** A lip on a darker skin. */
const lipOf = (skin: RGB, k = 0.45): RGB => mixc(mul(C.rose, 0.42), skin, k);
/** Skin after the burning: charcoal, each their own. */
const char = (k: number, tint: RGB, t: number): RGB => mixc(mul(C.slate, k), tint, t);

/** A hand closed over something, its arm coming up from side `q`: four fingers across, and a thumb. */
function hand(s: Sculpt, at: P3, q: 1 | -1, skin: RGB, sleeve: RGB, o: { k?: number; thumb?: number; mat?: number } = {}): void {
  const k = o.k ?? 1;
  const [x, y, z] = at;
  const c = (u: number, v: number): RGB => mul(skin, 0.86 + 0.08 * sin(u * 12 + v * 7));
  const mat = o.mat ?? MAT.skin;
  s.body.tube([[x + q * 0.98 * k, y - 1.05 * k, z - 0.42], [x + q * 0.55 * k, y - 0.5 * k, z - 0.12], [x + q * 0.3 * k, y - 0.18 * k, z - 0.02]], [0.27 * k, 0.21 * k, 0.17 * k], { c: (u, v) => mul(sleeve, 0.8 + 0.12 * sin(u * 25 + v * 9)), mat: MAT.cloth, seg: 13 });
  s.body.tube([[x + q * 0.34 * k, y - 0.23 * k, z - 0.03], [x + q * 0.16 * k, y - 0.05 * k, z]], [0.1 * k, 0.1 * k], { c, mat, seg: 10 });
  s.body.ball([x + q * 0.1 * k, y, z], [0.16 * k, 0.15 * k, 0.1 * k], { c, mat, seg: 10, g: 0.8 });
  for (let i = 0; i < 4; i++) {
    const yy = y + (0.1 - i * 0.07) * k;
    const l = [0.9, 1, 0.95, 0.78][i] * k;
    s.body.tube([[x + q * 0.04 * k, yy, z + 0.06], [x - q * 0.1 * l, yy + 0.015, z + 0.1], [x - q * 0.25 * l, yy, z + 0.05]], [0.045 * k, 0.043 * k, 0.03 * k], { c, mat, seg: 7, g: 0.8 });
  }
  const t = o.thumb ?? 1;
  s.body.tube([[x + q * 0.1 * k, y + 0.09 * k, z + 0.05], [x + q * 0.02 * k, y + 0.2 * k * t, z + 0.09], [x - q * 0.07 * k, y + 0.27 * k * t, z + 0.08]], [0.056 * k, 0.05 * k, 0.034 * k], { c, mat, seg: 7, g: 0.8 });
}
/** Where the burning shows: dark at the edges, and a low red at the bottom. */
function crack(s: Sculpt, pts: Array<[number, number]>, w = 1, c: RGB = C.ember, glow = 1.1, bent = 0.42): void {
  // (No crack runs straight: each piece of it is bent, and the halves bent again.)
  let p = pts;
  for (let k = 0; k < 2; k++) p = p.flatMap((a, i): Array<[number, number]> => {
    const b = p[i + 1];
    if (!b) return [a];
    const n = (rnd(i + p.length, a[0] * 91 + a[1] * 37 + k) - 0.5) * bent;
    return [a, [(a[0] + b[0]) / 2 - (b[1] - a[1]) * n, (a[1] + b[1]) / 2 + (b[0] - a[0]) * n]];
  });
  s.line(p, 0.05 * w, mul(C.ink, 0.35));
  s.line(p, 0.018 * w, c, { glow, off: 0.012 });
}
/** The bare scalp, for whoever has no hair to cover it. */
const scalp = (s: Sculpt, c: RGB): void => s.head.ball([0, 0.5, -0.12], [0.75, 0.68, 0.86], { c, mat: MAT.skin, seg: 20, g: 0.86 });
/** A beard kept close to the jaw, thin enough to be skin at its edges. */
function close(s: Sculpt, c: RGB, o: { lip?: number; side?: number; thick?: number } = {}): void {
  const from = s.m.nv;
  s.web(36, 9, (u, v) => {
    const t = (u - 0.5) * 2;
    const a = abs(t);
    const top = lerp(s.my - (o.lip ?? 0.13), o.side ?? -0.1, a ** 2.6);
    const y = lerp(top, -1.02, v);
    const p = s.at(t * 1.36, y);
    const n = 0.004 + (o.thick ?? 0.05) * sin(v * PI * 0.85) ** 0.7 + 0.007 * sin(t * 47 + v * 13);
    return [p[0] + sin(t * 1.36) * n, p[1] - n * v, p[2] + cos(t * 1.36) * n];
  }, { c: (u, v) => mixc(mul(c, 0.8 + 0.25 * sin(u * 90 + v * 14)), mul(s.w.skin, 0.6), 0.6 * ramp(0.16, 0, v)), mat: MAT.hair, rim: 0.6, g: 0.7 });
  s.cling(from, 1);
}
/** A patch laid on the coat, as flat as the coat is. */
function patch(s: Sculpt, e: number, y: number, w: number, h: number, lean: number, c: (u: number, v: number) => RGB, mat: number, o: { off?: number; glow?: number } = {}): void {
  s.web(5, 3, (u, v) => { const x = (u - 0.5) * w; const d = (0.5 - v) * h; return s.onCoat(e + x + d * lean * 0.8, y + d + x * lean, (o.off ?? 0.03) + 0.012 * sin(u * 5 + v * 3)); }, { c, mat, glow: o.glow ?? 0, here: () => 0, g: 0.6 });
}
/** A ring of rolled cloth, or rope, or hair. */
function ring(s: Sculpt, on: 'head' | 'body', at: P3, r: [number, number], w: number, c: (u: number, v: number) => RGB, o: { mat?: number; tilt?: number; wave?: number; seg?: number } = {}): void {
  const pts: P3[] = [];
  for (let i = 0; i <= 26; i++) { const e = (i / 26 + 0.5) * TAU; pts.push([at[0] + sin(e) * r[0], at[1] - (o.tilt ?? 0.08) * cos(e) + (o.wave ?? 0.02) * sin(e * 3 + 1), at[2] + cos(e) * r[1]]); }
  s[on].tube(pts, [w], { c, mat: o.mat ?? MAT.cloth, seg: o.seg ?? 9, g: 0.9 }, false);
}
/** Hair burned back to nothing much: a few singed ends. */
function singed(s: Sculpt, n: number, c: RGB, o: { y0: number; y1: number; round?: number; long?: number; seed?: number }): void {
  for (let i = 0; i < n; i++) {
    const q = o.seed ?? 0;
    const a = (rnd(i, q + 1) - 0.5) * (o.round ?? 5.4);
    const y = lerp(o.y0, o.y1, rnd(i, q + 2));
    const l = (o.long ?? 0.14) * (0.6 + 0.7 * rnd(i, q + 4));
    const p = s.skull(a, y, 0.03);
    const e = s.skull(a + 0.3 * (rnd(i, q + 3) - 0.5), y + l * 0.5, 0.05 + l);
    s.lock([p, [(p[0] + e[0]) / 2, (p[1] + e[1]) / 2 + 0.03, (p[2] + e[2]) / 2], e], 0.045, mul(c, 0.8 + 0.4 * rnd(i, q + 5)));
  }
}
/** Ash, blown on and not wiped off. */
const ash = (s: Sculpt, n: number, seed: number, at: (i: number) => [number, number], c: RGB = C.dust): void => s.flecks(n, seed, at, (i) => 0.01 + 0.016 * rnd(i, seed + 3), c);

export const ASH: Record<AshFolk, Who> = {
  // The one who presses the dead. A big slow man in a hood, with a stone held to him while it is still warm.
  ashbinder: {
    skin: BROWN, temple: 1.04, cheek: 1.12, jaw: 1.2, chin: 0.97, gaunt: 0.15, ridge: 1.3, brow: mul(C.ink, 1.3), thick: 1.5, browY: -0.012, slope: 0.05, eye: mul(C.brass, 0.85), open: 0.7, big: 0.95, cant: -0.4,
    nose: 1.02, noseW: 1.42, mouth: 1.14, full: 1.2, lip: lipOf(BROWN), blush: 0.1, age: 0.5, mood: { grief: 0.14 }, shade: 0.12,
    wear: (s) => {
      s.coat(ASHEN, { wide: 1.1, edge: EMBER, open: mul(C.slate, 0.4) });
      s.neck(1.16);
      s.hair(mul(C.slate, 0.5), { edge: edge(0.74, 0.06, -0.7), lift: () => 0.035, strands: 30 });
      s.hood(mixc(ASHEN, C.dust, 0.4), { deep: 0.42, wide: 1.06, high: 1.03, back: 1.14, rim: mul(C.ember, 0.55), lining: mul(C.slate, 0.4), join: 0.42 });
      ring(s, 'body', [0, -1.24, -0.14], [0.57, 0.52], 0.135, (u, v) => mul(mixc(ASHEN, C.dust, 0.4), 0.66 + 0.14 * sin(u * 13 + v * 31)), { tilt: 0.14, wave: 0.03 });
      s.body.ball([0.02, -1.98, 0.86], [0.34, 0.3, 0.12], { c: (u, v) => mul(C.dust, 0.7 + 0.12 * sin(u * 31 + v * 17)), mat: MAT.stone, seg: 14 });
      for (const [x, y, l, a] of [[-0.2, -1.87, 0.055, 0], [-0.155, -1.85, 0.03, 1.1], [-0.09, -1.86, 0.055, 0.15], [-0.035, -1.87, 0.055, -0.35], [0.015, -1.86, 0.055, 0.35], [0.09, -1.86, 0.05, 0], [0.125, -1.83, 0.028, 1.4], [0.125, -1.885, 0.025, 1.5]]) s.body.box([x, y, 0.985 - 0.5 * x * x], [0.010, l, 0.012], { c: C.ember, mat: MAT.wax, glow: 0.7, g: 0.5 }, [cos(a), -sin(a), 0], [sin(a), cos(a), 0]);
      hand(s, [0.2, -2.08, 0.98], 1, mixc(BROWN, C.ink, 0.35), ASHEN);
    },
    marks: (s) => {
      close(s, mixc(C.ink, C.dust, 0.32), { lip: 0.17 });
      // He wiped his brow with the thumb he does it with.
      for (let i = 0; i < 6; i++) { const y = 0.60 - i * 0.03; s.line([[0.0 + 0.04 * rnd(i, 1), y], [0.1, y - 0.004], [0.2, y - 0.03], [0.3, y - 0.075], [0.36 + 0.08 * rnd(i, 2), y - 0.12]], 0.03, mixc(BROWN, C.bone, 0.34 + 0.14 * rnd(i, 3)), { off: 0.004 + 0.001 * i }); }
      ash(s, 10, 3, (i) => [0.3 + 0.24 * rnd(i, 1), -0.14 - 0.25 * rnd(i, 2)], mixc(BROWN, C.bone, 0.3));
    },
  },
  // Forty years of looking in at the spy-hole: brick-red, no eyebrows to speak of, and his bit of smoked glass pushed up.
  kilnkeeper: {
    skin: mixc(mixc(BONE, C.ember, 0.3), C.rose, 0.14), temple: 1.06, cheek: 1.2, jaw: 1.3, chin: 0.94, gaunt: 0.1, ridge: 1.45, brow: mixc(C.ember, BONE, 0.35), thick: 0.45, browY: 0.01, slope: 0.04, eye: mul(C.frost, 0.9), open: 0.5, big: 0.88, cant: -0.3,
    nose: 1.08, noseW: 1.5, hump: 0.3, tip: 0.3, mouth: 1.16, full: 0.5, blush: 1.6, age: 1, mood: { squint: 0.55 },
    wear: (s) => {
      s.coat(mixc(C.slate, C.lilac, 0.08), { wide: 1.12, drop: -0.04, edge: C.brass, open: mul(C.bone, 0.5), w0: 0.04 });
      s.neck(1.24);
      s.collar(mul(C.slate, 1.1), { h: 0.16, r: 0.56, flare: 0.09, open: 0.55 });
      s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.0, 1.7, v); return [x, -1.86 - 1.8 * v, 0.75 - 0.15 * x * x + 0.03]; }, { c: (u, v) => mul(C.brass, (v < 0.08 || abs(u - 0.5) > 0.46 ? 0.9 : 0.52) + 0.07 * sin(u * 30 + v * 17)), mat: MAT.coat, here: () => 0 });
      for (const q of [-1, 1]) s.body.strip([[q * 0.44, -1.28, -0.05], [q * 0.52, -1.48, 0.36], [q * 0.46, -1.9, 0.74]], 0.15, [1, 0, 0], { c: mul(C.brass, 0.66), mat: MAT.coat });
      s.ears();
      s.hair(mixc(C.dust, C.bone, 0.45), { edge: edge(0.95, 0.12, -0.7, 1.1), lift: () => 0.028, strands: 40, rough: 1.4 });
      // The strap, and the glass he looks through, black from it.
      s.web(48, 2, (u, v) => { const a = (u - 0.5) * TAU; return s.skull(a, 0.70 + 0.06 * cos(a) - 0.12 * v, 0.055); }, { c: (_u, v) => mul(C.brass, 0.34 + 0.1 * v), mat: MAT.coat }, true);
      const lens = (u: number, v: number, off = 0): P3 => { const a = (u - 0.5) * 0.92; const p = s.skull(a, 0.62 + 0.27 * (1 - v), 0.09 + 0.14 * (1 - v) + off); return [p[0] * 1.02, p[1], p[2]]; };
      s.web(12, 5, (u, v) => lens(u, v), { c: (u, v) => mixc(mul(C.ink, 0.9), C.brass, 0.10 + 0.16 * max(0, sin(u * 7 + v * 3))), mat: MAT.glass, rim: 2 });
      s.head.tube(Array.from({ length: 33 }, (_, i): P3 => { const k = i / 8; const q = k % 1; return k >= 4 ? lens(0, 0) : k < 1 ? lens(q, 0) : k < 2 ? lens(1, q) : k < 3 ? lens(1 - q, 1) : lens(0, 1 - q); }), [0.026], { c: mul(C.brass, 0.85), mat: MAT.metal, seg: 6, g: 0.7 }, false);
    },
    marks: (s) => {
      s.flecks(60, 13, (i) => { const x = -0.5 + rnd(i, 1); return [x, -0.7 - 0.26 * rnd(i, 2) + 0.75 * x * x]; }, () => 0.010, mul(C.paper, 0.9));
      ash(s, 9, 14, (i) => [0.28 + 0.26 * rnd(i, 1), -0.24 - 0.3 * rnd(i, 2)], mul(C.slate, 0.4));
    },
  },
  // She can't read. She leans her face on the stone as well as her hand, and nobody has told her what it left there.
  stonewoman: {
    skin: mixc(WARM, C.dust, 0.12), temple: 0.94, cheek: 0.96, jaw: 0.9, chin: 1.1, gaunt: 0.8, ridge: 0.75, brow: mul(C.dust, 0.6), thick: 0.8, browY: 0.015, slope: 0.1, eye: mul(C.plum, 0.75), open: 0.72, big: 1.04, cant: -0.8,
    nose: 1.18, noseW: 0.96, hump: 0.75, mouth: 0.96, full: 0.6, blush: 0.35, age: 0.8, mood: { grief: 0.42, smile: 0.14 }, shade: 0.08,
    wear: (s) => {
      const plum = mixc(C.plum, C.slate, 0.15);
      s.coat(mul(plum, 0.85), { wide: 0.88, drop: 0.09, edge: C.dust, open: mul(C.plum, 0.35), w0: 0.012 });
      s.neck(0.86);
      const h = mixc(C.dust, C.bone, 0.2);
      s.hair(h, { edge: parted(0.80, -0.05, -0.8), part: true, lift: () => 0.06, strands: 28, streak: mul(C.bone, 0.75) });
      for (const q of [-1, 1]) s.lock([[q * 0.05, 0.92, 0.56], [q * 0.4, 0.7, 0.6], [q * 0.61, 0.2, 0.44], [q * 0.62, -0.2, 0.34]], 0.06, h, { flat: 0.4 });
      s.hood(mixc(C.plum, C.dust, 0.2), { deep: 0.46, wide: 0.96, high: 1.03, back: 1.14, slack: 0.05, rim: C.dust, lining: mul(C.plum, 0.4), join: 0.3 });
      crossed(s, mixc(C.plum, C.dust, 0.16), C.dust);
    },
    marks: (s) => {
      // His name, the wrong way round, in ash.
      const c = mixc(mixc(WARM, C.dust, 0.12), C.slate, 0.95);
      const g = (x: number, l: Array<Array<[number, number]>>): void => { for (const p of l) s.line(p.map(([a, b]) => [x + a * 0.06, -0.12 - (x - 0.3) * 0.2 + b * 0.115] as [number, number]), 0.027, c, { off: 0.005, even: true }); };
      ash(s, 26, 22, (i) => [0.24 + 0.32 * rnd(i, 1), -0.10 - 0.2 * rnd(i, 2)], mixc(mixc(WARM, C.dust, 0.12), C.dust, 0.55));
      g(0.235, [[[0.5, 0.05], [0.45, -0.5], [0.5, -1.05]], [[0.5, -0.1], [0.1, -0.35], [0.5, -0.6]]]);
      g(0.315, [[[0.5, 0.05], [0.45, -1]], [[0.0, -0.7], [0.48, -0.35], [0.95, -0.75]]]);
      g(0.40, [[[0.85, 0], [0.8, -1]], [[0.8, -0.05], [0.1, -0.45], [0.8, -0.8]]]);
      g(0.485, [[[0.15, 0], [0.5, -0.95], [0.9, 0.05]], [[0.1, -1.05], [0.9, -1.0]]]);
    },
  },
  // He asks everyone off the boats. Washed, shaved, buttoned for it, and a label on his coat with nothing written on it.
  lineman: {
    skin: mixc(mixc(BONE, C.frost, 0.2), C.dust, 0.06), temple: 1.03, cheek: 0.94, jaw: 0.9, chin: 0.94, gaunt: 0.5, ridge: 0.65, brow: mixc(mul(C.dust, 0.75), BONE, 0.2), thick: 0.75, browY: 0.02, slope: 0.07, eye: mixc(mul(C.slate, 1.6), C.frost, 0.35), open: 0.96, big: 1.04, cant: -0.5,
    nose: 1.05, noseW: 0.9, tip: 0.2, mouth: 0.88, full: 0.7, blush: 0.12, age: 0.45, mood: { grief: 0.5, up: 0.35, smile: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.teal, C.slate, 0.35), { wide: 0.9, drop: 0.07, edge: mul(C.bone, 0.8), open: mul(C.slate, 0.5), w0: 0.012, paint: (fr, v, c) => mixc(c, C.frost, 0.28 * ramp(0.2, 0.75, v) * (0.6 + 0.4 * sin(fr * 40))) });
      s.neck(0.88);
      s.collar(C.bone, { h: 0.26, r: 0.44, flare: 0.03, open: 0.2 });
      s.collar(mixc(C.teal, C.slate, 0.3), { y: -1.42, h: 0.28, r: 0.55, flare: 0.12, open: 0.4, mat: MAT.coat });
      s.ears();
      const h = mixc(C.dust, C.frost, 0.22);
      // Combed over wet, from low on the one side.
      s.hair(h, { edge: (a) => edge(0.88 + 0.1 * max(0, sin(a * 1.4)), 0.06, -0.62)(a), lift: (a) => 0.05 + 0.05 * max(0, -sin(a)), strands: 34, rough: 0.2, streak: mul(C.bone, 0.7) });
      for (let i = 0; i < 4; i++) s.lock([[0.46 - 0.04 * i, 0.9 - 0.02 * i, 0.26 + 0.04 * i], [0.08, 1.09 - 0.05 * i, 0.46 + 0.055 * i], [-0.3, 0.98 - 0.05 * i, 0.5 + 0.04 * i], [-0.58, 0.7 - 0.05 * i, 0.34 + 0.03 * i]], 0.045, h);
      s.head.ball([-0.03, 1.15, -0.06], [0.13, 0.04, 0.13], { c: (u) => mul(h, 0.75 + 0.2 * sin(u * 60)), mat: MAT.hair, seg: 10 });
      // The label, on its string.
      s.body.rod([[0.32, -1.62, 0.6], [0.38, -1.78, 0.76], [0.46, -1.9, 0.8]], 0.012, { c: C.bone, mat: MAT.cloth });
      s.web(5, 4, (u, v) => [0.3 + 0.36 * u + 0.1 * v, -1.88 - 0.3 * v * 1.5 + 0.05 * u, 0.83 + 0.03 * sin(u * 3) - 0.02 * v], { c: (u, v) => mul(C.paper, abs(u - 0.5) > 0.44 || v < 0.06 ? 0.7 : 0.92), mat: MAT.wax, here: () => 0, glow: 0.08 });
    },
    marks: (s) => moustache(s, mixc(C.dust, C.bone, 0.3), 0.42),
  },
  // Kiln-mother's orders. Thirty, square and tired, ash in her crown of plait, and the slate she takes them down on.
  islebinder: {
    skin: mixc(mixc(BONE, BROWN, 0.55), C.rose, 0.04), temple: 1.0, cheek: 1.12, jaw: 1.14, chin: 0.98, gaunt: 0.28, ridge: 0.9, brow: mul(C.slate, 0.35), thick: 1.4, browY: -0.02, slope: -0.03, eye: mul(C.sage, 0.75), open: 0.68, big: 1.0, cant: 0.55,
    nose: 0.96, noseW: 1.3, hump: 0.1, mouth: 1.0, full: 1.1, blush: 0.4, age: 0.26, mood: { frown: 0.22, knit: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.dust, C.slate, 0.2), { wide: 1.02, edge: EMBER, open: mul(C.slate, 0.45) });
      s.neck(1.02);
      s.ears();
      const h = mixc(mul(C.slate, 0.6), C.dust, 0.42);
      s.hair(h, { edge: parted(0.78, 0.04, -0.72), part: true, lift: () => 0.06, strands: 26, streak: mul(C.dust, 0.9) });
      // The plait, right round.
      for (let k = 0; k < 3; k++) {
        const pts: P3[] = [];
        for (let i = 0; i <= 78; i++) {
          const a = (i / 78 + 0.5) * TAU;
          const e = i * 0.94 + (k * TAU) / 3;
          pts.push(s.skull(a, 0.94 + 0.07 * cos(a) + 0.058 * sin(e), 0.075 + 0.04 * sin(e * 2)));
        }
        s.head.tube(pts, [0.062], { c: (u, v) => mul(mixc(h, C.dust, 0.3 + 0.3 * rnd(Math.floor(v * 30), k)), 0.7 + 0.35 * sin(u * 25 + v * 60)), mat: MAT.hair, seg: 6, g: 0.7 }, false);
      }
      for (const q of [-1, 1]) s.lock([[q * 0.6, 0.6, 0.4], [q * 0.73, 0.3, 0.32], [q * 0.73, -0.05, 0.3], [q * 0.77, -0.3, 0.3]], 0.026, h);
      // What she breathes through up at the top, pulled down.
      ring(s, 'body', [0, -1.2, -0.14], [0.52, 0.48], 0.13, (u, v) => mul(C.bone, 0.52 + 0.14 * sin(u * 19 + v * 33)), { tilt: 0.12 });
      s.web(10, 5, (u, v) => [(u - 0.5) * lerp(0.66, 0.12, v), -1.22 - 0.36 * v, 0.44 + 0.12 * v + 0.05 * cos((u - 0.5) * 3)], { c: (u, v) => mul(C.bone, 0.56 + 0.1 * sin(u * 22 + v * 7) - 0.12 * v), mat: MAT.cloth, here: () => 0 });
      // The slate: strokes, no names.
      const X: P3 = [0.97, 0.16, 0.18];
      const Y: P3 = [-0.16, 0.98, -0.1];
      s.body.box([0.3, -2.12, 0.9], [0.44, 0.33, 0.02], { c: mul(C.brass, 0.42), mat: MAT.wood }, X, Y);
      s.body.box([0.3, -2.12, 0.915], [0.38, 0.27, 0.02], { c: mul(C.ink, 1.3), mat: MAT.stone }, X, Y);
      for (let i = 0; i < 9; i++) { const a = -0.28 + 0.13 * (i % 5); const b = i < 5 ? 0.12 : -0.08; s.body.box([0.3 + a * X[0] + b * Y[0], -2.12 + a * X[1] + b * Y[1], 0.94 + a * X[2] + b * Y[2]], [0.012, 0.07, 0.006], { c: C.bone, mat: MAT.wax, glow: 0.15 }, X, Y); }
      hand(s, [0.72, -2.2, 0.98], 1, mixc(mixc(BONE, BROWN, 0.55), C.dust, 0.35), mixc(C.dust, C.slate, 0.2), { k: 0.86, thumb: 0.8 });
    },
    marks: (s) => ash(s, 20, 33, (i) => (i % 2 ? [0.2 + 0.36 * rnd(i, 1), 0.66 - 0.22 * rnd(i, 2)] : [0.34 + 0.24 * rnd(i, 1), -0.2 - 0.3 * rnd(i, 2)]), mixc(C.dust, C.bone, 0.4)),
  },
  // Eight, and he went up. The wind has had his hair ever since.
  ashchild: {
    small: 0.8, skin: mixc(FAIR, BROWN, 0.22), temple: 1.05, cheek: 1.2, jaw: 1.0, chin: 0.82, gaunt: 0, ridge: 0.3, brow: mul(mixc(C.brass, C.dust, 0.4), 0.6), thick: 0.8, browY: 0.03, slope: 0.03, eye: mul(C.teal, 1.05), shine: 0.12, open: 1.0, big: 1.32, cant: 0.05,
    nose: 0.62, noseW: 1.0, tip: 1.6, mouth: 0.84, full: 0.95, blush: 1.7, mood: { grief: 0.18, up: 0.2 },
    wear: (s) => {
      s.coat(ASHEN, { wide: 0.76, drop: -0.12, edge: mul(C.ember, 0.6), open: mul(C.slate, 0.4), w0: 0.01 });
      s.neck(0.74);
      ring(s, 'body', [0, -1.12, -0.12], [0.54, 0.49], 0.16, (u, v) => mul(C.ember, 0.52 + 0.14 * sin(u * 17 + v * 29)), { tilt: 0.1 });
      s.body.strip(Array.from({ length: 13 }, (_, i): P3 => { const v = i / 12; return [0.42 + 1.05 * v, -1.16 + 0.1 * v + 0.09 * sin(v * 7), 0.1 - 0.2 * v]; }), [0.18, 0.2, 0.22, 0.24, 0.25, 0.26, 0.26, 0.26, 0.26, 0.25, 0.25, 0.24, 0.23], [0, 1, 0.3], { c: (_u, v) => mul(C.ember, 0.6 - 0.15 * v), mat: MAT.cloth });
      s.ears();
      const h = mixc(mixc(C.brass, C.dust, 0.35), C.bone, 0.15);
      s.hair(h, { edge: edge(0.70, 0.12, -0.6), lift: () => 0.07, strands: 18, rough: 1.4 });
      // All of it one way.
      for (let i = 0; i < 40; i++) {
        const a = lerp(-1.9, 1.7, rnd(i, 1));
        const y = 0.70 + 0.36 * rnd(i, 2);
        const p = s.skull(a, y, 0.02);
        const l = 0.3 + 0.28 * rnd(i, 3);
        const up = 0.06 + 0.16 * rnd(i, 4);
        s.lock([p, [p[0] + l * 0.5, max(p[1], 0.86) + up, p[2] + 0.02], [p[0] + l * 1.1, max(p[1], 0.8) + up * 1.1, p[2] - 0.08], [p[0] + l * 1.7, p[1] + up * 0.3 + 0.1 * rnd(i, 6), p[2] - 0.2]], 0.125, mul(h, 0.78 + 0.35 * rnd(i, 5)), { flat: 0.5 });
      }
    },
    marks: (s) => {
      ash(s, 14, 43, (i) => (i % 2 ? [0.26 + 0.3 * rnd(i, 1), -0.12 - 0.26 * rnd(i, 2)] : [-0.3 + 0.7 * rnd(i, 1), 0.4 + 0.24 * rnd(i, 2)]), mixc(C.dust, C.bone, 0.3));
    },
  },
  // Hesk before any of it: her bones, her eyes, that knit in the brow already, brown hair the wind has got loose, and her
  // father in the pot.
  hesk12: {
    small: 0.86, skin: mixc(mixc(FAIR, C.brass, 0.2), C.rose, 0.05), temple: 1.0, cheek: 1.05, jaw: 0.9, chin: 0.9, gaunt: 0.12, ridge: 0.7, brow: mul(mixc(C.plum, C.slate, 0.35), 0.42), thick: 0.9, browY: -0.01, slope: 0.01, eye: mul(C.ember, 1.1), shine: 0.35, open: 0.9, big: 1.14, cant: 0.0,
    nose: 0.88, hump: 0.42, noseW: 0.9, mouth: 0.94, full: 0.8, blush: 0.8, mood: { knit: 0.42, frown: 0.16 },
    wear: (s) => {
      s.coat(ASHEN, { wide: 0.8, drop: -0.04, edge: EMBER, open: mul(C.slate, 0.4) });
      s.neck(0.8);
      s.collar(mul(C.slate, 0.8), { h: 0.24, r: 0.45, flare: 0.05, open: 0.42, mat: MAT.coat });
      s.ears();
      const h = mixc(mul(C.plum, 0.72), C.brass, 0.14);
      s.hair(h, { ...combed(0.78), strands: 26, streak: mul(mixc(C.plum, C.brass, 0.4), 0.95) });
      bun(s, [0.05, 1.12, -0.6], 0.28, h);
      for (const q of [-1, 1]) s.lock([[q * 0.24, 0.96, 0.46], [q * 0.44, 0.92, 0.6], [q * 0.62, 0.62, 0.56], [q * 0.66, 0.3, 0.5]], 0.032, mul(h, 1.15));
      for (const q of [-1, 1]) s.lock([[q * 0.6, 0.62, 0.36], [q * 0.76, 0.3, 0.28], [q * 0.76, -0.12, 0.28], [q * 0.72, -0.46, 0.32]], 0.044, h);
      // The pot, its lid on, and both hands round it.
      const clay = mixc(C.brass, C.rose, 0.35);
      s.body.tube([[0, -2.6, 0.98], [0, -2.3, 0.98], [0, -1.98, 0.98], [0, -1.78, 0.98], [0, -1.7, 0.98]], [0.34, 0.46, 0.44, 0.28, 0.27], { c: (u, v) => mul(clay, (abs(v - 0.62) < 0.05 ? 0.4 : 0.62) + 0.07 * sin(u * 23 + v * 9)), mat: MAT.stone, seg: 24 });
      s.body.tube([[0, -1.7, 0.98], [0, -1.64, 0.98], [0, -1.58, 0.98], [0, -1.53, 0.98]], [0.31, 0.31, 0.13, 0.08], { c: mul(clay, 0.75), mat: MAT.stone, seg: 20 });
      for (const q of [-1, 1] as const) hand(s, [q * 0.3, -2.1 - 0.1 * q, 1.34], q, mixc(FAIR, C.brass, 0.2), ASHEN, { k: 0.72 });
    },
  },
  // One of those who came for the lamp. Other people's labels sewn on him, and none of them his.
  raider: {
    skin: char(1.0, C.plum, 0.22), temple: 1.02, cheek: 1.04, jaw: 1.18, chin: 1.08, gaunt: 0.7, ridge: 1.5, brow: mul(C.ink, 1.2), thick: 1.4, browY: -0.02, slope: -0.01, eye: mul(C.ember, 1.15), shine: 0.55, open: 0.86, big: 0.98, cant: 0.1,
    nose: 1.12, noseW: 1.16, hump: 1.1, mouth: 1.1, full: 0.75, lip: mul(C.plum, 0.4), blush: 0, age: 0.2, mood: { grief: 0.34, frown: 0.2 },
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.5), { wide: 1.08, edge: mul(C.ember, 0.6), open: mul(C.ink, 0.6), fold: 0.09, mat: MAT.cloth });
      s.neck(1.1);
      s.collar(mul(C.slate, 0.7), { h: 0.34, r: 0.54, flare: 0.14, open: 0.5, mat: MAT.coat });
      s.ears();
      scalp(s, char(0.95, C.plum, 0.22));
      // It took the hair on the one side and left it on the other.
      const h = mul(C.panel, 1.6);
      s.hair(h, { edge: (a) => lerp(edge(0.70, 0.02, -0.6)(a), 1.06, ramp(-0.15, 0.55, sin(a) * (abs(a) > 2.4 ? 0.3 : 1))), lift: () => 0.045, strands: 26, rough: 1.8 });
      for (let i = 0; i < 26; i++) { const a = -0.2 - 1.9 * rnd(i, 11); const p = s.skull(a, 0.74 + 0.34 * rnd(i, 12), 0.04); s.lock([p, [p[0] - 0.05, p[1] + 0.08, p[2] + 0.06], [p[0] - 0.16 - 0.1 * rnd(i, 13), p[1] + 0.05, p[2] + 0.1]], 0.06, mul(h, 0.8 + 0.5 * rnd(i, 14))); }
      for (let i = 0; i < 9; i++) patch(s, 0.30 + 0.24 * (i % 3) + 0.08 * rnd(i, 1), -1.56 - 0.2 * Math.floor(i / 3) - 0.07 * rnd(i, 2), 0.17 + 0.05 * rnd(i, 4), 0.105, 0.5 * (rnd(i, 3) - 0.5), () => mul(i % 3 ? C.bone : C.lilac, 0.6 + 0.25 * rnd(i, 5)), MAT.script);
    },
    marks: (s) => {
      crack(s, [[0.2, 0.98], [0.27, 0.84], [0.26, 0.7], [0.32, 0.56], [0.3, 0.44], [0.36, 0.33]], 1.1);
      crack(s, [[0.26, 0.7], [0.38, 0.72], [0.48, 0.64]], 0.8);
      crack(s, [[0.45, -0.14], [0.42, -0.27], [0.43, -0.4], [0.39, -0.52], [0.40, -0.64], [0.34, -0.76], [0.33, -0.88]], 1.2);
      crack(s, [[0.42, -0.27], [0.32, -0.32], [0.27, -0.4]], 0.8);
      crack(s, [[-0.44, 0.02], [-0.5, -0.1], [-0.43, -0.2], [-0.47, -0.32]], 0.9);
    },
  },
  // Broad, bald and gentle, and he watches the pot and not you. It has crazed him all over, like a glaze.
  stirs: {
    skin: char(1.05, C.brass, 0.24), temple: 1.08, cheek: 1.2, jaw: 1.2, chin: 0.9, gaunt: 0, ridge: 1.0, brow: mul(C.ink, 1.3), thick: 1.2, browY: 0.012, slope: 0.09, eye: mul(C.gold, 0.95), shine: 0.45, open: 0.62, big: 0.98, cant: -0.7,
    nose: 0.94, noseW: 1.5, tip: 0.3, mouth: 1.08, full: 0.95, lip: mul(C.plum, 0.36), blush: 0, age: 0.6, mood: { looky: -0.35, smile: 0.14 },
    wear: (s) => {
      s.coat(mixc(mixc(C.panel, C.slate, 0.5), C.brass, 0.08), { wide: 1.16, edge: mul(C.ember, 0.55), open: mul(C.ink, 0.6), w0: 0.02, mat: MAT.cloth });
      s.neck(1.28);
      ring(s, 'body', [0, -1.3, -0.14], [0.66, 0.56], 0.11, (u, v) => mul(C.brass, 0.4 + 0.12 * sin(u * 17 + v * 33)), { tilt: 0.12 });
      s.ears();
      for (let i = 0; i < 22; i++) { const q = i % 2 ? 1 : -1; const a = q * lerp(1.35, 2.9, (i >> 1) / 10); s.lock([s.skull(a, 0.36, 0.0), s.skull(a, 0.14, 0.05), s.skull(a, -0.16 - 0.1 * rnd(i, 1), 0.05)], 0.07, mul(C.panel, 1.4)); }
      scalp(s, char(1.0, C.brass, 0.24));
      // The spoon. It is a tent-peg, but it stirs.
      s.body.tube([[0.5, -3.0, 0.9], [0.4, -2.2, 1.02], [0.33, -1.62, 1.0], [0.31, -1.44, 0.98]], [0.05, 0.05, 0.055, 0.04], { c: (_u, v) => mul(C.bone, 0.5 + 0.1 * sin(v * 50)), mat: MAT.wood, seg: 9 });
      hand(s, [0.44, -2.02, 1.06], 1, char(1.25, C.brass, 0.24), mixc(C.panel, C.slate, 0.6), { k: 1.05 });
    },
    marks: (s) => {
      const g = mixc(C.ember, C.gold, 0.35);
      const fine = (p: Array<[number, number]>): void => crack(s, p, 0.62, g, 1.0);
      fine([[-0.1, 0.92], [0.0, 0.8], [0.1, 0.72], [0.12, 0.58], [0.24, 0.5]]);
      fine([[0.1, 0.72], [0.26, 0.74], [0.36, 0.66], [0.5, 0.66]]);
      fine([[0.36, 0.66], [0.38, 0.52], [0.48, 0.42], [0.46, 0.3]]);
      fine([[0.0, 0.8], [-0.16, 0.7], [-0.2, 0.56], [-0.32, 0.5], [-0.36, 0.38]]);
      fine([[0.54, -0.08], [0.46, -0.18], [0.5, -0.3], [0.42, -0.4]]);
      fine([[0.46, -0.18], [0.36, -0.2], [0.3, -0.28]]);
      fine([[-0.46, -0.1], [-0.4, -0.2], [-0.46, -0.32]]);
    },
  },
  // Thin, young, in a cap, always getting to four. They are burned down the side of his face where he can feel them.
  counts: {
    skin: char(1.2, C.dust, 0.5), temple: 1.05, cheek: 1.0, jaw: 0.82, chin: 1.1, gaunt: 0.8, ridge: 0.7, brow: mul(C.ink, 1.4), thick: 0.8, browY: 0.02, slope: 0.0, eye: mixc(C.gold, C.sage, 0.4), shine: 0.5, open: 0.94, big: 1.0, cant: 0.1,
    nose: 1.12, noseW: 0.82, hump: 0.2, tip: 0.3, mouth: 0.84, full: 0.72, lip: mul(C.plum, 0.42), blush: 0, mood: { up: 0.22, knit: 0.16 },
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.6), { wide: 0.84, drop: 0.07, edge: mul(C.ember, 0.55), open: mul(C.ink, 0.6), mat: MAT.cloth });
      s.neck(0.8);
      s.collar(mul(C.lilac, 0.4), { h: 0.24, r: 0.44, flare: 0.08, open: 0.36 });
      s.ears();
      const h = mul(C.panel, 1.5);
      s.hair(h, { edge: edge(0.6, -0.04, -0.72), lift: () => 0.06, top: 0.7, strands: 18, rough: 1.4 });
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.lock([[q * 0.64, 0.42, 0.28 - i * 0.17], [q * 0.74, 0.18, 0.24 - i * 0.17], [q * (0.78 + 0.03 * i), -0.06 - 0.06 * rnd(i, 2), 0.2 - i * 0.16]], 0.06, h);
      // A round cap pulled down hard, a hole scorched in it.
      const cap = mixc(C.slate, C.lilac, 0.16);
      s.web(44, 10, (u, v) => {
        const a = (u - 0.5) * TAU;
        const p = s.skull(a, 0.60 + 0.03 * cos(a), 0.075);
        const e = v * PI * 0.5;
        const k = sin(e) ** 0.62 * (1 + 0.06 * sin(v * PI) + 0.012 * sin(a * 7 + v * 5));
        return [p[0] * k - 0.05 * (1 - v), p[1] + (0.62 + 0.03 * sin(a * 2)) * cos(e), (p[2] + 0.1) * k - 0.1 - 0.06 * (1 - v)];
      }, { c: (u, v) => mul(cap, (0.74 + 0.1 * sin(u * TAU * 6) * (1 - v)) * (v > 0.94 ? 0.6 : 1)), mat: MAT.coat, rim: 1.1 }, true);
      ring(s, 'head', [0, 0.60, -0.03], [s.wide(0.6) + 0.07, 0.87], 0.05, (_u, v) => mul(cap, 0.6 + 0.12 * sin(v * 120)), { tilt: -0.03, wave: 0.01, seg: 7 });
      s.head.ball([-0.05, 1.23, -0.16], 0.045, { c: mul(cap, 0.5), mat: MAT.cloth, seg: 6 });
    },
    marks: (s) => {
      for (let i = 0; i < 4; i++) { const x = 0.30 + i * 0.078; const y = -0.12 - 0.02 * (i % 2); crack(s, [[x, y], [x + 0.008, y - 0.13], [x, y - 0.27 - 0.03 * (i % 3)]], 0.8, C.ember, 1.1, 0.12); }
      crack(s, [[-0.4, 0.62], [-0.36, 0.5], [-0.42, 0.4], [-0.38, 0.3]], 0.8);
    },
  },
  // She doesn't remember tying them. Hooded, long-boned, sure of her hands, and the rope of them round her neck.
  knots: {
    skin: char(0.95, C.rose, 0.12), temple: 0.97, cheek: 1.08, jaw: 0.9, chin: 1.04, gaunt: 0.55, ridge: 0.65, brow: mul(C.ink, 1.2), thick: 0.75, browY: 0.01, slope: 0.05, eye: mul(C.brass, 1.2), shine: 0.55, open: 0.76, big: 1.02, cant: 0.6,
    nose: 1.06, noseW: 1.06, hump: 0.45, mouth: 1.06, full: 1.1, lip: mul(C.plum, 0.42), blush: 0, age: 0.42, mood: { looky: -0.2 }, shade: 0.06,
    wear: (s) => {
      const cloth = mixc(mixc(C.panel, C.slate, 0.55), C.rose, 0.08);
      s.coat(cloth, { wide: 0.98, edge: mul(C.ember, 0.5), open: mul(C.ink, 0.6), mat: MAT.cloth });
      s.neck(0.92);
      s.hair(mul(C.panel, 1.4), { edge: parted(0.78, -0.1, -0.8), part: true, lift: () => 0.07, strands: 22 });
      s.hood(mixc(cloth, C.dust, 0.2), { deep: 0.56, wide: 1.0, high: 1.05, back: 1.2, peak: 0.06, slack: 0.05, rim: mul(mixc(C.rose, C.dust, 0.6), 0.6), lining: mul(C.ink, 0.8), join: 0.4 });
      ring(s, 'body', [0, -1.18, -0.14], [0.55, 0.53], 0.14, (u, v) => mul(mixc(cloth, C.dust, 0.2), 0.7 + 0.14 * sin(u * 13 + v * 31)), { tilt: 0.14, wave: 0.03 });
      // Mooring rope, and a knot for every boat.
      const rope = (u: number, v: number): RGB => mul(C.bone, 0.46 + 0.2 * sin(u * TAU + v * 90));
      const at = (v: number): P3 => { const e = lerp(-1.5, 1.5, v); return s.onCoat(e * 0.92, -1.27 - 0.84 * max(0, cos(e)) ** 1.3, 0.07); };
      s.body.tube(Array.from({ length: 25 }, (_, i) => at(i / 24)), [0.05], { c: rope, mat: MAT.cloth, seg: 8, g: 0.7 });
      for (const v of [0.2, 0.31, 0.42, 0.56, 0.69, 0.8]) {
        const p = at(v);
        for (const t of [-1, 1]) ring(s, 'body', [p[0] + t * 0.03, p[1], p[2] + 0.02], [0.075, 0.075], 0.036, (u, w) => rope(u, w * 0.3), { tilt: 0.05 * t, seg: 6 });
        s.body.ball([p[0], p[1], p[2] + 0.02], [0.085, 0.08, 0.075], { c: rope, mat: MAT.cloth, seg: 8, g: 0.7 });
      }
      const p = at(0.56);
      hand(s, [p[0] + 0.1, p[1] - 0.15, p[2] + 0.06], 1, char(1.3, C.rose, 0.14), mul(cloth, 1.2), { k: 0.95, thumb: 0.72 });
    },
    marks: (s) => {
      // Two that crossed, and drew tight.
      crack(s, [[0.14, 0.68], [0.22, 0.58], [0.27, 0.47], [0.38, 0.40], [0.5, 0.38]], 0.85);
      crack(s, [[0.4, 0.66], [0.33, 0.55], [0.28, 0.46], [0.26, 0.34]], 0.85);
      crack(s, [[0.52, -0.14], [0.49, -0.27], [0.5, -0.38], [0.45, -0.5], [0.45, -0.62]], 1);
      crack(s, [[-0.24, -0.76], [-0.3, -0.66], [-0.26, -0.56]], 0.8);
    },
  },
  // Two notes. Young, round, half asleep in a blanket; what light is left in her is in her throat.
  hums: {
    skin: char(1.25, C.lilac, 0.22), temple: 1.0, cheek: 1.16, jaw: 0.94, chin: 0.86, gaunt: 0, ridge: 0.45, brow: mul(C.ink, 1.4), thick: 0.75, browY: 0.028, slope: 0.075, eye: mul(C.gold, 1.05), shine: 0.55, open: 0.66, big: 1.12, cant: -0.1,
    nose: 0.82, noseW: 1.12, tip: 0.5, mouth: 0.86, full: 1.2, lip: mul(C.plum, 0.5), blush: 0, mood: { smile: 0.16, round: 0.12, looky: -0.2, grief: 0.16 },
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.5), { wide: 0.88, mat: MAT.cloth, open: mul(C.ink, 0.6) });
      s.neck(0.86);
for (const [x, l] of [[-0.02, 0.2], [0.13, 0.28]]) { const v0 = s.m.nv; s.head.tube(Array.from({ length: 7 }, (_, i): P3 => { const v = i / 6; const q = x + 0.016 * sin(v * 9 + x * 40); return [q, -1.02 - l * v, sqrt(1 - (q / 0.33) ** 2) * 0.345 - 0.165 + 0.02 * v]; }), [0.002, 0.008, 0.010, 0.010, 0.010, 0.007, 0.002], { c: C.gold, mat: 17, seg: 5, glow: 1.0, rim: 0 }); s.root(v0, -1.35, -0.95); }
      s.ears();
      const h = mul(mixc(C.panel, C.plum, 0.2), 1.5);
      s.hair(h, { edge: edge(0.74, 0.02, -0.7), lift: (a, v) => 0.1 + 0.07 * v * abs(sin(a)), strands: 18, rough: 1.1 });
      bun(s, [-0.12, 1.24, -0.3], 0.34, h);
      singed(s, 16, h, { y0: 0.75, y1: 1.05, round: 4, long: 0.12, seed: 70 });
      // The blanket, to the ears.
      const w = mixc(C.lilac, C.slate, 0.5);
      for (const [i, y, r] of [[0, -1.5, 0.86], [1, -1.3, 0.7]]) ring(s, 'body', [0, y, -0.16], [r + 0.1, r * 0.78], 0.24, (u, v) => mul(abs(((u + 0.1) % 0.5) - 0.25) < 0.05 ? C.rose : w, 0.6 + 0.14 * sin(u * 13 + v * 25 + i)), { tilt: 0.16, wave: 0.05, seg: 12 });
      s.web(30, 6, (u, v) => { const e = lerp(-2.4, 2.4, u); const p = s.onCoat(e, -1.62 - 1.5 * v, 0.16 + 0.05 * sin(e * 7 + v * 3)); return p; }, { c: (u, v) => mul(abs(v - 0.55) < 0.07 ? C.rose : w, 0.62 + 0.1 * sin(u * 44)), mat: MAT.cloth, here: () => 0 });
    },
    marks: (s) => {
      crack(s, [[0.13, -0.98], [0.17, -0.89], [0.18, -0.8], [0.25, -0.73]], 0.7, C.gold);
      crack(s, [[0.54, 0.32], [0.5, 0.43], [0.49, 0.54], [0.42, 0.64]], 0.8);
      crack(s, [[-0.5, -0.08], [-0.44, -0.18], [-0.48, -0.28]], 0.7);
    },
  },
  // The last on the stair: grey right through, white-haired, a brand held up behind him. He isn't going anywhere.
  nameburnt: {
    skin: char(1.1, mixc(C.dust, C.bone, 0.28), 0.62), temple: 1.04, cheek: 1.06, jaw: 1.02, chin: 1.14, gaunt: 0.9, ridge: 1.35, brow: mul(C.bone, 0.5), thick: 1.6, browY: -0.02, slope: 0.05, eye: mul(C.ember, 1.1), shine: 0.5, open: 0.72, big: 0.94, cant: -0.3,
    nose: 1.2, noseW: 1.1, hump: 0.6, mouth: 1.04, full: 0.6, lip: mul(C.plum, 0.5), blush: 0, age: 0.8, mood: { knit: 0.12 },
    wear: (s) => {
      s.coat(mixc(C.panel, C.slate, 0.45), { wide: 1.02, edge: mul(C.ember, 0.6), open: mul(C.ink, 0.6), mat: MAT.cloth });
      s.neck(1.0);
      s.collar(mul(C.slate, 0.6), { h: 0.3, r: 0.5, flare: 0.1, open: 0.45, mat: MAT.coat });
      s.ears();
      const h = mixc(C.dust, C.bone, 0.45);
      s.hair(h, { edge: edge(0.9, 0.06, -0.8), lift: () => 0.06, strands: 24, rough: 0.8, streak: mul(C.dust, 0.7) });
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.lock([[q * (0.42 + 0.02 * i), 0.84, 0.16 - i * 0.14], [q * 0.76, 0.24, 0.16 - i * 0.15], [q * (0.79 + 0.02 * i), -0.36, 0.1 - i * 0.12], [q * (0.74 + 0.06 * rnd(i, 1)), -0.8 - 0.12 * rnd(i, 2), 0.12 - i * 0.1], [q * (0.8 + 0.06 * rnd(i, 3)), -1.16 - 0.1 * rnd(i, 4), 0.14 - i * 0.1]], 0.12, h, { flat: 0.5, end: 0.3 });
      // The brand.
      s.body.tube([[0.9, -3.4, 0.62], [1.06, -1.8, 0.5], [1.16, -0.3, 0.36]], [0.055, 0.05, 0.06], { c: (_u, v) => mul(C.brass, 0.4 - 0.25 * v), mat: MAT.wood, seg: 9 });
      s.body.ball([1.18, -0.16, 0.34], [0.12, 0.2, 0.12], { c: mul(C.ink, 0.8), mat: MAT.cloth, seg: 9 });
      for (let i = 0; i < 4; i++) {
        const l = [0.62, 0.42, 0.34, 0.26][i];
        const x = 1.18 + [0, 0.075, -0.07, 0.02][i];
        s.body.tube(Array.from({ length: 9 }, (_, k): P3 => { const v = k / 8; return [x + 0.05 * sin(v * 4 + i * 2) * v, -0.22 + l * v, 0.40 + 0.04 * (i % 2)]; }), [0.05, 0.095, 0.115, 0.108, 0.088, 0.064, 0.042, 0.02, 0.002].map((q) => q * (i ? 0.72 : 1)), { c: (_u, v) => mixc(C.gold, C.ember, v ** 0.8), mat: 17, seg: 10, glow: i ? 0.8 : 0.95, rim: 0 });
      }
    },
    marks: (s) => {
      beard(s, mixc(C.dust, C.bone, 0.35), 0.1);
      moustache(s, mixc(C.dust, C.bone, 0.4), 0.75);
      crack(s, [[-0.06, 0.88], [0.02, 0.74], [-0.04, 0.62], [0.05, 0.5], [0.02, 0.38], [0.09, 0.26]], 1);
      crack(s, [[0.05, 0.5], [0.18, 0.52], [0.26, 0.6], [0.4, 0.58]], 0.8);
      crack(s, [[0.58, 0.0], [0.53, -0.1], [0.52, -0.2], [0.46, -0.3]], 1);
      crack(s, [[-0.42, -0.08], [-0.48, -0.2], [-0.4, -0.3]], 0.8);
    },
  },
  // Six or so. One crack, a small one. The pale mark on her brow is a thumb: somebody's, before.
  burntchild: {
    small: 0.76, skin: char(1.3, mixc(C.dust, C.rose, 0.18), 0.36), temple: 1.06, cheek: 1.24, jaw: 1.0, chin: 0.81, gaunt: 0, ridge: 0.3, brow: mul(C.ink, 1.5), thick: 0.7, browY: 0.035, slope: 0.05, eye: mul(C.gold, 1.1), shine: 0.7, open: 1.0, big: 1.38, cant: 0.0,
    nose: 0.56, noseW: 0.96, tip: 1.6, mouth: 0.78, full: 1.0, lip: mul(C.plum, 0.45), blush: 0, mood: { grief: 0.25 },
    wear: (s) => {
      // Her mother's coat.
      s.coat(mixc(C.plum, C.slate, 0.45), { wide: 0.96, drop: -0.16, edge: mul(C.ember, 0.6), open: mul(C.ink, 0.6), w0: 0.03 });
      s.neck(0.74);
      s.collar(mixc(C.plum, C.slate, 0.3), { y: -1.28, h: 0.44, r: 0.66, flare: 0.16, open: 0.5, mat: MAT.coat });
      s.ears();
      const h = mixc(mul(C.panel, 1.7), C.dust, 0.16);
      s.hair(h, { edge: parted(0.70, 0.04, -0.66), part: true, lift: () => 0.07, strands: 16, rough: 1.2 });
      for (const q of [-1, 1]) {
        const at: P3 = [q * 0.72, 0.62, -0.16];
        s.head.ball(at, [0.1, 0.1, 0.1], { c: mul(C.ember, 0.75), mat: MAT.cloth, seg: 8 });
        for (let i = 0; i < 9; i++) { const e = (i / 9) * TAU; s.lock([at, [at[0] + q * 0.16, at[1] + 0.08 + 0.1 * sin(e), at[2] + 0.1 * cos(e)], [at[0] + q * (0.24 + 0.1 * rnd(i, 1)), at[1] + 0.02 + 0.22 * sin(e), at[2] + 0.2 * cos(e)]], 0.075, h, { end: 0.35 }); }
      }
      singed(s, 14, h, { y0: 0.72, y1: 1.05, round: 4.4, long: 0.1, seed: 90 });
    },
    marks: (s) => {
      crack(s, [[0.54, -0.12], [0.51, -0.2], [0.51, -0.28], [0.46, -0.36]], 0.85);
      const pale = mixc(s.w.skin, C.bone, 0.42);
      for (let i = 0; i < 7; i++) { const k = (i - 3) / 3.4; const l = 0.12 * sqrt(1 - k * k); const x = 0.07 + k * 0.072; s.line([[x + 0.02, 0.46 + l], [x + 0.006 + 0.014 * k, 0.46 + l * 0.45], [x + 0.012 * k, 0.46 - l * 0.3], [x - 0.01, 0.46 - l]], 0.0165, mixc(pale, s.w.skin, 0.2 + 0.5 * abs(k)), { off: 0.004 }); }
    },
  },
};

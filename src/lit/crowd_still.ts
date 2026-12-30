// Faces met once: see bustfolk.ts for how a head is described.
// The people of the Still said yes, nine years ago, and it was taken off them. So their hair is older than their faces:
// `age` is kept low where the bones are not, brows sit level, and nobody's mouth is holding anything back.

import { MAT, type P3, type RGB } from './gl';
import type { Sculpt, Who } from './bust';
import type { StillFolk } from './cue';
import { BONE, FAIR, WARM, beard, bun, combed, edge, parted } from './bustkit';
import { C, mixc, mul } from './body';
import { TAU, clamp, lerp, ramp, rnd } from './cast3';

const { sin, cos, abs, max, min, PI } = Math;

/** Skins the river country has besides bone: weathered, and born to it. */
const TAWNY = mul(mixc(BONE, C.brass, 0.4), 0.72);
const BROWN = mul(mixc(mixc(BONE, C.brass, 0.56), C.rose, 0.08), 0.46);
/** A shirt front. */
const LINEN = mul(C.bone, 0.52);
const DARK = mul(mixc(mixc(BONE, C.brass, 0.58), C.plum, 0.14), 0.3);

/** The bib of an apron and its two straps: every one of them clean. */
function apron(s: Sculpt, c: RGB, o: { top?: number; w?: number; hem?: RGB } = {}): void {
  const { top = -1.86, w = 1 } = o;
  s.web(12, 8, (u, v) => { const x = (u - 0.5) * lerp(1.0, 1.7, v) * w; return [x, top - 1.8 * v, 0.76 - 0.15 * x * x]; }, { c: (u, v) => (v < 0.07 ? o.hem ?? mul(c, 0.95) : mul(c, 0.7 + 0.06 * sin(u * 25 + v * 11))), mat: MAT.cloth, here: () => 0 });
  for (const q of [-1, 1]) s.body.strip([[q * 0.45 * w, -1.28, -0.02], [q * 0.53 * w, -1.48, 0.38], [q * 0.47 * w, top - 0.03, 0.75]], 0.13, [1, 0, 0], { c: mul(c, 0.74), mat: MAT.cloth });
}
/** A hand closed round something upright at `o`, and the sleeve it comes out of. `q` is which side it comes from. */
function hold(s: Sculpt, o: P3, r: number, q: number, skin: RGB, sleeve: RGB, cuff: RGB): void {
  const sk = { c: (u: number, v: number): RGB => mul(skin, 0.78 + 0.1 * sin(u * 9 + v * 5)), mat: MAT.skin };
  const w: P3 = [o[0] + q * (r + 0.1), o[1] - 0.12, o[2] - 0.08];
  s.body.tube([[q * 1.42, -3.2, 0.3], [q * lerp(1.42, abs(w[0]), 0.55), o[1] - 0.62, o[2] - 0.3], [w[0] + q * 0.07, w[1] - 0.16, w[2] - 0.05]], [0.33, 0.25, 0.17], { c: (u, v) => (v > 0.86 ? cuff : mul(sleeve, 0.84 + 0.08 * sin(u * 25 + v * 9))), mat: MAT.coat, seg: 14 });
  s.body.ball(w, [0.12, 0.19, 0.14], { ...sk, seg: 11 });
  for (let i = 0; i < 4; i++) {
    const y = o[1] + 0.12 - i * 0.088;
    const pts: P3[] = [1.75, 1.0, 0.25, -0.5].map((e, k): P3 => [o[0] + q * sin(e) * (r + 0.045), y - 0.012 * k, o[2] + cos(e) * (r + 0.045)]);
    s.body.tube(pts, [0.05, 0.05, 0.046, 0.028], { ...sk, seg: 7 });
  }
}
/** A cup without a handle, as they all are here. */
function cup(s: Sculpt, o: P3, c: RGB, inside: RGB): void {
  s.body.tube([[o[0], o[1] - 0.2, o[2]], [o[0], o[1] - 0.17, o[2]], [o[0], o[1], o[2]], [o[0], o[1] + 0.2, o[2]]], [0.09, 0.13, 0.165, 0.185], { c: (_u, v) => (v > 0.9 ? mul(c, 1.1) : mul(c, 0.84)), mat: MAT.wax, seg: 18, rim: 1 }, false);
  s.body.ball([o[0], o[1] + 0.165, o[2]], [0.172, 0.02, 0.172], { c: inside, mat: MAT.wax, seg: 12, rim: 0.2 });
}
/** A kingcup, off the wall. */
function kingcup(s: Sculpt, o: P3): void {
  s.body.rod([[o[0], o[1] - 0.24, o[2] - 0.05], o], 0.016, { c: mul(C.sage, 0.6), mat: MAT.cloth });
  s.body.ball([o[0] + 0.1, o[1] - 0.14, o[2] - 0.02], [0.1, 0.075, 0.02], { c: mul(C.sage, 0.62), mat: MAT.cloth, seg: 7 });
  for (let i = 0; i < 5; i++) { const e = (i / 5) * TAU + 0.3; s.body.ball([o[0] + cos(e) * 0.068, o[1] + sin(e) * 0.068, o[2] + 0.02], [0.056, 0.056, 0.03], { c: C.gold, mat: MAT.wax, seg: 7, glow: 0.12 }); }
  s.body.ball([o[0], o[1], o[2] + 0.045], 0.034, { c: mul(C.brass, 0.9), mat: MAT.wax, seg: 6 });
}
/** Cloth lying close on the skull, from the crown to `e` at each way round. */
function close(s: Sculpt, c: (a: number, v: number) => RGB, e: (a: number) => number, off: number, slack = 0.012): void {
  s.web(52, 9, (u, v) => {
    const a = (u - 0.5) * TAU;
    const p = s.skull(a, lerp(1.14, e(a), v ** 0.9), off * sin(min(1, v * 3.2) * PI * 0.5) * (1 - 0.38 * ramp(0.72, 1, v)) + slack * sin(a * 9 + v * 6) * v);
    p[1] += off * (1 - v) ** 2;
    return p;
  }, { c: (u, v) => c((u - 0.5) * TAU, v), mat: MAT.cloth, rim: 1 }, true);
}
/** Chalk, where fingers have been: a few short swipes of it. */
function chalk(s: Sculpt, x: number, y: number, tilt: number, n: number): void {
  // Each is several faint ones, one inside the other, so that it has no edge.
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const l = (0.1 + 0.03 * rnd(i, 151)) * (1 - 0.22 * k);
    const x0 = x + i * 0.02;
    const y0 = y - i * 0.07;
    s.line([-1, -0.6, -0.2, 0.2, 0.6, 1].map((q): [number, number] => [x0 + q * l, y0 + q * l * tilt - 0.012 * q * q]), 0.075 - 0.02 * k, mixc(s.w.skin, C.paper, 0.16 + 0.14 * k), { off: 0.006 + 0.002 * k });
  }
}

export const STILL: Record<StillFolk, Who> = {
  // A WOMAN SWEEPING. Fifty, wide in the cheek, scrubbed. There is a ring on the hand on the broom; she has not looked at it.
  sweeper: {
    skin: mixc(FAIR, C.rose, 0.05), temple: 1.0, cheek: 1.16, jaw: 1.03, chin: 0.9, gaunt: 0.05, ridge: 0.55, brow: mul(mixc(C.brass, C.dust, 0.5), 0.6), thick: 0.8, browY: 0.03, slope: 0.035, eye: mul(C.frost, 0.8), open: 0.82, big: 1.02, cant: 0.35,
    nose: 0.86, noseW: 1.14, tip: 1, mouth: 1.08, full: 0.86, blush: 1.1, age: 0.42, mood: { smile: 0.24, up: 0.1 },
    wear: (s) => {
      const coat = mixc(C.frost, C.slate, 0.35);
      s.coat(mul(coat, 0.8), { wide: 1.0, edge: C.bone, open: LINEN, w0: 0.02 });
      s.neck(1.0);
      s.collar(C.bone, { h: 0.16, r: 0.5, flare: 0.1, open: 0.45 });
      apron(s, C.paper);
      s.ears();
      s.hair(mixc(C.brass, C.dust, 0.55), { edge: parted(0.8, 0.12, -0.7), part: true, lift: () => 0.07, strands: 26, streak: mul(C.bone, 0.7) });
      // A cloth tied at the back, out of the dust there isn't.
      const e = (a: number): number => lerp(0.93, -0.42, ramp(0.35, 2.3, abs(a)));
      close(s, (a, v) => (v > 0.93 ? C.bone : mul(mixc(C.frost, C.paper, 0.35), 0.82 + 0.08 * sin(a * 9 + v * 6))), e, 0.145, 0.014);
      s.head.ball([0.1, -0.44, -0.98], [0.16, 0.12, 0.12], { c: C.bone, mat: MAT.cloth, seg: 9 });
      for (const q of [-1, 1]) s.head.strip([[q * 0.2, -0.44, -0.95], [q * 0.5, -0.62, -0.82], [q * 0.6, -1.0, -0.72]], [0.1, 0.2, 0.18], [0.3, 1, 0], { c: mul(C.frost, 0.85), mat: MAT.cloth });
      s.body.tube([[-0.68, -3.6, 1.02], [-0.8, -1.92, 1.02], [-0.93, -0.72, 0.98]], [0.052], { c: (_u, v) => mul(C.brass, 0.72 + 0.1 * sin(v * 70)), mat: MAT.wood, seg: 9 });
      hold(s, [-0.81, -1.92, 1.02], 0.05, -1, s.w.skin, mul(coat, 0.8), C.bone);
      const ring: P3[] = [];
      for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU; ring.push([-0.83 + 0.01 * cos(a), -1.976 + cos(a) * 0.058, 1.115 + sin(a) * 0.058]); }
      s.body.tube(ring, [0.02], { c: C.gold, mat: MAT.metal, seg: 6, glow: 0.35 }, false);
    },
  },
  // THE POSTMISTRESS. Sixty-odd, brown and narrow, hair gone white in wings. She holds the post sorted by its colours.
  postmistress: {
    skin: BROWN, temple: 1.0, cheek: 0.97, jaw: 0.84, chin: 1.0, gaunt: 0.42, ridge: 0.6, brow: mul(C.bone, 0.6), thick: 0.75, browY: 0.035, slope: 0.05, eye: mul(C.brass, 0.34), open: 0.8, big: 0.98, cant: -0.2,
    nose: 1.04, noseW: 1.1, hump: 0.15, mouth: 0.86, full: 1.0, lip: mul(mixc(C.rose, C.plum, 0.4), 0.42), blush: 0.4, age: 0.46, mood: { smile: 0.2, up: 0.15 },
    wear: (s) => {
      const coat = mixc(C.lilac, C.plum, 0.2);
      s.coat(mul(coat, 0.72), { wide: 0.88, drop: 0.05, edge: C.bone, open: LINEN, w0: 0.02 });
      s.neck(0.88);
      s.collar(C.bone, { h: 0.26, r: 0.44, flare: 0.03, open: 0.25 });
      s.ears();
      const h = mixc(C.bone, C.paper, 0.35);
      s.hair(h, { edge: parted(0.84, -0.18, -0.74), part: true, lift: (a, v) => 0.09 + 0.12 * v * abs(sin(a)), strands: 22, streak: mul(C.dust, 1.0), rough: 0.35 });
      bun(s, [0.0, -0.28, -1.02], 0.36, h);
      bun(s, [0.0, 1.0, -0.62], 0.27, h);
      // Blue, then bone, then rose: whoever they are to.
      const cols: RGB[] = [mul(C.frost, 0.85), mul(C.bone, 0.95), mixc(C.rose, C.bone, 0.45)];
      for (let i = 0; i < 3; i++) {
        const t = -0.42 + i * 0.34;
        const at = (x: number, y: number, z: number): P3 => [0.34 + x * cos(t) + y * sin(t), -2.12 - x * sin(t) + y * cos(t), 1.02 + z - i * 0.035];
        s.web(8, 14, (u, v) => at((u - 0.5) * 0.44, 0.72 - v * 0.72, 0), { c: (u, v) => (abs(v - 0.42 + abs(u - 0.5) * 0.7) < 0.075 ? mul(cols[i], 0.4) : cols[i]), mat: MAT.cloth, here: () => 0, rim: 0.8 });
        s.body.ball(at(0, 0.44, 0.02), [0.05, 0.05, 0.02], { c: mul(C.ember, 0.7), mat: MAT.wax, seg: 7 });
      }
      hold(s, [0.36, -2.12, 1.0], 0.07, 1, s.w.skin, mul(coat, 0.72), C.bone);
    },
  },
  // A MAN AT THE STALL. Annis Kell's husband. A big heavy head, made for haggling, with all the mind gone out of the jaw.
  stallman: {
    skin: mixc(mixc(FAIR, C.brass, 0.16), C.rose, 0.05), temple: 1.06, cheek: 1.12, jaw: 1.3, chin: 1.0, gaunt: 0.05, ridge: 1.1, brow: mul(C.bone, 0.45), thick: 1.3, browY: 0.018, slope: 0.07, eye: mul(C.sage, 0.7), open: 0.72, big: 0.94, cant: -0.55,
    nose: 1.12, noseW: 1.42, tip: -0.2, mouth: 1.16, full: 0.74, blush: 0.9, age: 0.5, mood: { smile: 0.26, up: 0.15 },
    wear: (s) => {
      const coat = mixc(C.sage, C.teal, 0.3);
      s.coat(mul(coat, 0.62), { wide: 1.16, edge: mul(C.bone, 0.7), open: LINEN, w0: 0.05 });
      s.neck(1.24);
      s.collar(mul(C.bone, 0.9), { h: 0.16, r: 0.6, flare: 0.08, open: 0.5 });
      apron(s, C.bone, { w: 1.15 });
      s.ears();
      for (const q of [-1, 1]) s.head.ball([q * (s.wide(-0.02) + 0.05), -0.07, -0.1], [0.05, 0.22, 0.13], { c: mixc(s.w.skin, C.rose, 0.22), mat: MAT.skin, g: 0.8, seg: 10 });
      s.hair(mixc(C.bone, C.dust, 0.5), { edge: edge(0.7, 0.1, -0.7), lift: () => 0.06, top: 0.9, strands: 26, streak: mul(C.bone, 0.75) });
      // A soft cap with no peak, let down on one side.
      const f = mixc(C.sage, C.slate, 0.45);
      s.head.ball([0.1, 0.98, -0.16], [0.95, 0.36, 0.98], { c: (u, v) => mul(f, 0.62 + 0.08 * sin(u * 60) * v), mat: MAT.cloth, seg: 22, rim: 1.1 }, undefined, (n) => [n[0], n[1] * (n[1] < 0 ? 0.6 : 1) - 0.22 * n[0], n[2]]);
      s.web(40, 3, (u, v) => { const a = (u - 0.5) * TAU; return s.skull(a, lerp(0.9, 0.66, v) + 0.04 * cos(a), 0.12 + 0.03 * sin(v * PI)); }, { c: (u) => mul(f, 0.5 + 0.12 * sin(u * 44 * PI)), mat: MAT.cloth, rim: 1 }, true);
      // Pears. Whatever you think.
      const pear = (o: P3, c: RGB): void => {
        s.body.tube([[o[0], o[1] - 0.2, o[2]], [o[0], o[1] - 0.17, o[2]], [o[0], o[1] - 0.04, o[2]], [o[0] + 0.01, o[1] + 0.13, o[2]], [o[0] + 0.02, o[1] + 0.25, o[2]], [o[0] + 0.02, o[1] + 0.29, o[2]]], [0.05, 0.13, 0.185, 0.125, 0.08, 0.02], { c: (u, v) => mixc(c, C.rose, 0.28 * max(0, sin(u * TAU + 1)) * (1 - v)), mat: MAT.wax, seg: 15, rim: 0.8 });
        s.body.rod([[o[0] + 0.02, o[1] + 0.27, o[2]], [o[0] + 0.06, o[1] + 0.4, o[2]]], 0.016, { c: mul(C.brass, 0.4), mat: MAT.wood });
      };
      pear([-0.5, -1.9, 1.06], mixc(C.gold, C.sage, 0.45));
      hold(s, [-0.5, -2.0, 1.04], 0.17, -1, s.w.skin, mul(coat, 0.62), C.bone);
    },
  },
  // A WOMAN AT THE KILN. She is Odalys Fenn, and nobody has told her. The same bones and the same hair (see odalys in
  // bustfolk.ts); no scarf, no linen, bare to the shoulder with nothing written there, and no fight left in the brows.
  kilnwoman: {
    skin: WARM, temple: 0.99, cheek: 1.08, jaw: 0.98, chin: 1.0, gaunt: 0.28, ridge: 0.8, brow: mul(C.plum, 0.4), thick: 1.2, browY: 0.022, slope: 0.035, eye: mul(C.ember, 0.75), open: 0.86, big: 1.05, cant: 0.6,
    nose: 0.98, noseW: 0.98, hump: 0.35, mouth: 1.04, full: 1.18, lip: mul(C.rose, 0.55), blush: 0.6, mood: { smile: 0.14, up: 0.1 },
    wear: (s) => {
      const coat = mixc(C.plum, C.rose, 0.4);
      s.coat(mul(coat, 0.8), { wide: 0.76, open: LINEN, edge: C.bone, w0: 0.03 });
      s.neck(0.93);
      apron(s, C.bone, { w: 0.92 });
      s.ears();
      const h = mixc(mul(C.plum, 0.72), C.rose, 0.22);
      s.hair(h, { edge: parted(0.78, 0.0, -0.74), part: true, lift: (a, v) => 0.10 + 0.06 * v * abs(sin(a)), strands: 20, streak: mixc(C.plum, C.rose, 0.55), rough: 0.6 });
      bun(s, [-0.1, 1.2, -0.52], 0.31, h);
      s.lock([[0.1, 0.9, 0.58], [0.42, 0.7, 0.6], [0.66, 0.24, 0.42], [0.64, -0.18, 0.4]], 0.034, h);
      const sk = (u: number, v: number): RGB => mul(s.w.skin, 0.82 + 0.05 * sin(u * 8 + v * 6));
      for (const q of [-1, 1]) {
        s.body.tube([[q * 0.78, -1.56, -0.16], [q * 1.0, -1.66, -0.16], [q * 1.15, -1.88, -0.14], [q * 1.21, -2.25, -0.06], [q * 1.24, -2.7, 0.1], [q * 1.22, -3.2, 0.3]], [0.2, 0.24, 0.255, 0.235, 0.21, 0.19], { c: sk, mat: MAT.skin, seg: 18 });
        // The sleeves, rolled as far as they go.
        s.body.tube([[q * 0.66, -1.5, -0.16], [q * 0.86, -1.585, -0.16], [q * 0.99, -1.65, -0.16], [q * 1.06, -1.72, -0.155], [q * 1.075, -1.745, -0.155]], [0.2, 0.25, 0.285, 0.29, 0.25], { c: (_u, v) => mul(coat, v > 0.7 ? 0.95 : 0.8), mat: MAT.cloth, seg: 16 });
      }
      // The pot of salve.
      s.body.tube([[0.5, -2.2, 1.04], [0.5, -2.16, 1.04], [0.5, -1.92, 1.04], [0.5, -1.86, 1.04]], [0.12, 0.17, 0.18, 0.15], { c: (_u, v) => (v > 0.55 ? mul(C.teal, 0.9) : mul(C.brass, 0.7)), mat: MAT.wax, seg: 16 }, false);
      s.body.ball([0.5, -1.87, 1.04], [0.14, 0.03, 0.14], { c: C.paper, mat: MAT.wax, seg: 10 });
      hold(s, [0.5, -2.06, 1.04], 0.16, 1, s.w.skin, s.w.skin, s.w.skin);
    },
    // Glaze, where she pushed her hair back.
    marks: (s) => s.flecks(9, 141, (i) => [-0.5 + 0.16 * rnd(i, 1), 0.36 + 0.2 * rnd(i, 2)], (i) => 0.012 + 0.016 * rnd(i, 3), mul(C.teal, 0.8)),
  },
  // CORWIN HALE. Long and brown and seventy, white whiskers, his hat on for the garden. A kingcup in his coat; he could
  // not say who told him about them.
  corwin: {
    skin: mixc(mul(mixc(BONE, C.brass, 0.3), 0.84), C.rose, 0.08), temple: 0.96, cheek: 0.94, jaw: 0.94, chin: 1.14, gaunt: 0.55, ridge: 0.95, brow: mul(C.paper, 0.75), thick: 1.35, browY: 0.04, slope: 0.08, eye: mul(C.frost, 0.95), open: 0.8, big: 1.0, cant: -0.5,
    nose: 1.24, noseW: 1.02, hump: 0.75, tip: -0.3, mouth: 1.0, full: 0.62, blush: 0.8, age: 0.5, mood: { smile: 0.2, up: 0.15 },
    wear: (s) => {
      const coat = mul(C.teal, 0.72);
      s.coat(coat, { wide: 0.94, drop: 0.08, edge: C.bone, open: LINEN, w0: 0.035 });
      s.neck(0.94);
      s.collar(C.bone, { h: 0.2, r: 0.48, flare: 0.08, open: 0.5 });
      apron(s, C.sage, { top: -2.0 });
      s.ears();
      const h = mul(C.paper, 0.82);
      s.hair(h, { edge: edge(0.72, -0.15, -0.72), lift: () => 0.06, top: 0.86, strands: 22, streak: mul(C.bone, 0.7) });
      // A soft cap with a short peak, the band of it gone pale.
      const f = mixc(C.teal, C.slate, 0.4);
      close(s, (a, v) => (v > 0.8 ? mul(C.bone, 0.62) : mul(f, 0.62 + 0.07 * sin(a * 8) * v)), (a) => 0.66 - 0.16 * (1 - cos(a)) * 0.5, 0.17, 0.006);
      s.web(20, 4, (u, v) => { const a = (u - 0.5) * 2.0; const p = s.skull(a, 0.69, 0.1); const k = v * max(0, cos(a * 1.35)); return [p[0] * (1 + 0.06 * k), p[1] - 0.12 * k, p[2] + 0.36 * k]; }, { c: (_u, v) => mul(f, v > 0.8 ? 0.9 : 0.55), mat: MAT.coat, rim: 1.1 });
      kingcup(s, s.onCoat(0.72, -1.72, 0.09));
    },
    marks: (s) => {
      // Whiskers from the ear to the corner of the jaw, and the chin left bare.
      const c = mul(C.paper, 0.8);
      for (const q of [-1, 1]) {
        const from = s.m.nv;
        s.web(9, 12, (u, v) => {
          const y = lerp(0.1, -0.74, v);
          const e = lerp(1.62, 1.12 - 0.42 * v ** 1.6, u);
          const p = s.at(q * e, y);
          const n = 0.02 + 0.1 * sin(u * PI) ** 0.7 * sin(clamp(v * 0.9 + 0.12) * PI) ** 0.6 + 0.014 * sin(v * 40 + u * 9);
          return [p[0] + q * sin(e) * n, p[1], p[2] + cos(e) * n];
        }, { c: (u, v) => mul(c, 0.8 + 0.22 * sin(v * 34 + u * 12)), mat: MAT.hair, g: 0.8, rim: 0.8 }, q > 0);
        s.cling(from, 0);
      }
    },
  },
  // ANSELMA. Small, round and pink, a white plait round her head. Two cups, and the same flower.
  anselma: {
    skin: mixc(FAIR, C.rose, 0.08), temple: 1.02, cheek: 1.24, jaw: 1.14, chin: 0.87, gaunt: 0, ridge: 0.45, brow: mul(C.bone, 0.66), thick: 0.8, browY: 0.045, slope: 0.075, eye: mul(C.slate, 1.7), open: 0.86, big: 1.08, cant: -0.45,
    nose: 0.84, noseW: 1.08, tip: 0.6, mouth: 0.84, full: 0.86, blush: 1.4, age: 0.46, mood: { smile: 0.18, up: 0.2, grief: 0.1 },
    wear: (s) => {
      const coat = mixc(C.rose, C.plum, 0.2);
      s.coat(mul(coat, 0.72), { wide: 0.96, drop: 0.04, edge: C.bone, open: LINEN, w0: 0.03 });
      s.neck(0.98);
      s.collar(C.bone, { h: 0.12, r: 0.52, flare: 0.16, open: 0.4 });
      apron(s, C.paper);
      s.ears();
      const h = mixc(C.paper, C.bone, 0.5);
      s.hair(h, { edge: parted(0.8, 0.02, -0.72), part: true, lift: () => 0.09, strands: 24, streak: mul(C.dust, 1.2), rough: 0.5 });
      // Wound over from ear to ear, three strands of it.
      for (let k = 0; k < 3; k++) {
        const pts: P3[] = [];
        for (let i = 0; i <= 44; i++) {
          const v = i / 44;
          const e = lerp(-1.5, 1.5, v);
          const o = v * TAU * 5.5 + (k / 3) * TAU;
          const d = 0.075 * sin(o);
          pts.push([sin(e) * (0.8 + d), 0.4 + cos(e) * (0.82 + d), 0.02 - 0.06 * cos(e) + 0.1 * sin(o * 2)]);
        }
        s.head.tube(pts, pts.map((_p, i) => 0.085 * sin(clamp(0.12 + min(i, 44 - i) / 9) * PI * 0.5)), { c: (u, v) => mul(h, 0.74 + 0.28 * sin(u * 19 + v * 60)), mat: MAT.hair, seg: 7, g: 0.8 });
      }
      for (const q of [-1, 1]) {
        cup(s, [q * 0.42, -1.92 + 0.05 * q, 1.02], mixc(C.bone, C.frost, 0.3), q > 0 ? mul(C.brass, 0.5) : mul(C.brass, 0.42));
        hold(s, [q * 0.42, -1.99 + 0.05 * q, 1.02], 0.15, q, s.w.skin, mul(coat, 0.72), C.bone);
      }
      kingcup(s, s.onCoat(-0.88, -1.64, 0.08));
    },
  },
  // THE SCHOOLMISTRESS. Nell, off the Downs, thirty-five: the Downs' amber eye and square jaw, and chalk on her.
  teacher: {
    skin: mixc(TAWNY, C.rose, 0.05), temple: 0.99, cheek: 1.1, jaw: 1.02, chin: 1.02, gaunt: 0.24, ridge: 0.45, brow: mul(C.brass, 0.5), thick: 0.72, browY: 0.03, slope: 0.01, eye: mul(mixc(C.brass, C.ember, 0.35), 0.72), open: 0.9, big: 1.07, cant: 0.3,
    nose: 1.0, noseW: 0.9, tip: 0.6, mouth: 0.96, full: 0.98, blush: 0.55, age: 0.12, mood: { smile: 0.18, up: 0.05 },
    wear: (s) => {
      s.coat(mixc(C.slate, C.dust, 0.2), { wide: 0.92, edge: C.bone, open: LINEN, w0: 0.02 });
      s.neck(0.96);
      s.collar(C.bone, { h: 0.32, r: 0.45, flare: 0.02, open: 0.14 });
      apron(s, C.paper, { w: 0.95 });
      s.ears();
      const h = mul(C.brass, 0.95);
      s.hair(h, { edge: edge(0.76, -0.06, -0.72), lift: (a, v) => 0.13 + 0.08 * v * abs(sin(a)), strands: 26, streak: mul(C.gold, 0.8), rough: 0.4 });
      bun(s, [0.12, 1.24, -0.5], 0.3, h);
      for (const q of [-1, 1]) s.lock([[q * 0.62, 0.5, 0.36], [q * 0.77, 0.2, 0.3], [q * 0.74, -0.2, 0.3], [q * 0.7, -0.44, 0.36]], 0.032, h);
      // A stick of chalk behind the ear.
      s.head.rod([[0.84, -0.04, 0.34], [1.05, 0.34, 0.04]], 0.036, { c: C.paper, mat: MAT.wax });
    },
    marks: (s) => { chalk(s, 0.4, -0.4, 0.8, 3); },
  },
  // A CHILD. Born here: nothing to forget, and draws it anyway. The roof slate says a stair, going down, and a round door.
  stillchild: {
    skin: mixc(BROWN, TAWNY, 0.3), small: 0.8, temple: 1.08, cheek: 1.24, jaw: 1.08, chin: 0.85, gaunt: 0, ridge: 0.25, brow: mul(C.plum, 0.22), thick: 0.75, browY: 0.045, slope: 0.02, eye: mul(C.brass, 0.55), open: 0.98, big: 1.28, cant: 0.15,
    nose: 0.58, noseW: 1.02, tip: 1.1, mouth: 0.78, full: 1.1, lip: mul(mixc(C.rose, C.plum, 0.25), 0.5), blush: 0.9, mood: { smile: 0.1, up: 0.1 },
    wear: (s) => {
      const coat = mixc(C.bone, C.lilac, 0.3);
      s.coat(mul(coat, 0.85), { wide: 0.76, drop: 0.04, edge: C.frost, open: mul(C.slate, 0.7), w0: 0.01 });
      s.neck(0.8);
      s.collar(mul(C.frost, 0.8), { h: 0.14, r: 0.44, flare: 0.12, open: 0.4 });
      s.ears();
      const h = mul(mixc(C.plum, C.brass, 0.5), 0.3);
      s.hair(h, { edge: edge(0.7, 0.0, -0.66), lift: () => 0.17, strands: 15, rough: 1.8, streak: mul(C.brass, 0.4) });
      // Curls, cut short by someone kind: most of each is in under the rest.
      for (let i = 0; i < 84; i++) {
        const a = ((i * 0.382) % 1 - 0.5) * 5.4;
        const y = lerp(1.13, abs(a) < 1 ? 0.7 : lerp(0.5, -0.32, ramp(1, 1.7, abs(a))), (i + 0.5) / 84);
        s.head.ball(s.skull(a, y, 0.13 + 0.05 * rnd(i, 3)), [0.13 + 0.03 * rnd(i, 4), 0.11, 0.12], { c: (u, v) => mul(h, 0.75 + 0.2 * rnd(i, 5) + 0.45 * sin(u * 12 + v * 15 + i)), mat: MAT.hair, seg: 6, g: 0.75 });
      }
      const at = (x: number, y: number, z: number): P3 => [0.06 + x * 0.98 - y * 0.12, -1.9 + y + x * 0.1, 0.98 + z - 0.12 * y];
      s.web(10, 8, (u, v) => at((u - 0.5) * 1.3, 0.46 - v * 0.98, 0), { c: (u, v) => mul(C.slate, (min(u, 1 - u, v, 1 - v) < 0.06 ? 0.95 : 0.6) + 0.03 * sin(u * 30 + v * 21)), mat: MAT.stone, here: () => 0 });
      const ch = { c: C.paper, mat: MAT.wax, glow: 0.2 };
      const ring: P3[] = [];
      for (let i = 0; i <= 16; i++) { const e = (i / 16) * TAU; ring.push(at(cos(e) * 0.17, -0.22 + sin(e) * 0.17, 0.02)); }
      s.body.tube(ring, [0.017], { ...ch, seg: 5 }, false);
      s.body.ball(at(0.07, -0.22, 0.02), 0.022, ch);
      // Each step has its two ends drawn, the way a child will.
      for (let i = 0; i < 6; i++) {
        const w = 0.54 - i * 0.058;
        const y = 0.36 - 0.088 * i + 0.004 * i * i;
        const y1 = y - 0.08 + 0.008 * i;
        s.body.rod([at(-w, y, 0.02), at(0, y + 0.012 * (i % 2), 0.02), at(w, y - 0.008, 0.02)], 0.012, ch);
        for (const q of [-1, 1]) if (i < 5) s.body.rod([at(q * (w - 0.055), y, 0.02), at(q * (w - 0.055), y1, 0.02)], 0.011, ch);
      }
      for (const q of [-1, 1]) for (let i = 0; i < 4; i++) s.body.tube([at(q * 0.7, 0.02 - i * 0.085, -0.03), at(q * 0.66, 0.02 - i * 0.085, 0.05), at(q * 0.54, 0.03 - i * 0.085, 0.045)], [0.045, 0.045, 0.026], { c: mixc(s.w.skin, C.paper, 0.25), mat: MAT.skin, seg: 7 });
    },
    marks: (s) => { chalk(s, 0.36, -0.24, 0.5, 3); },
  },
  // A MAN READING. He is Ilm (see ilm in bustfolk.ts), with the frost off him and the hood back, and the writing gone
  // out of his coat. The book has nothing in it either.
  reader: {
    skin: mixc(BONE, C.rose, 0.06), temple: 0.98, cheek: 0.96, jaw: 0.9, chin: 1.0, gaunt: 0.72, ridge: 1.1, brow: mul(C.paper, 0.85), thick: 1.5, browY: 0.03, slope: 0.07, eye: mul(C.frost, 0.9), open: 0.8, big: 1.02, cant: -0.45,
    nose: 1.24, noseW: 0.98, hump: 1, mouth: 0.92, full: 0.66, blush: 0.6, age: 0.4, mood: { smile: 0.3, up: 0.1 },
    wear: (s) => {
      const coat = mixc(C.teal, C.sage, 0.5);
      s.coat(mul(coat, 0.72), { wide: 0.92, drop: 0.08 });
      s.neck(0.88);
      s.ears();
      const h = mul(C.bone, 0.9);
      s.hair(h, { ...combed(0.84), strands: 24, streak: C.paper });
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.lock([[q * (0.5 + 0.03 * i), 0.74, 0.34 - 0.14 * i], [q * (0.74 + 0.02 * i), 0.3, 0.14 - 0.14 * i], [q * (0.74 + 0.02 * i), -0.4, 0.08 - 0.12 * i], [q * (0.68 + 0.06 * i), -1.0, 0.16 - 0.1 * i], [q * (0.74 + 0.08 * i), -1.4, 0.3 - 0.1 * i]], 0.13, h, { flat: 0.5, end: 0.2 });
      // The hood, down round his shoulders.
      const pts: P3[] = [];
      for (let i = 0; i <= 28; i++) { const e = (i / 28) * TAU; pts.push([sin(e) * 0.72, -1.36 - 0.13 * cos(e) + 0.02 * sin(e * 5), -0.2 + cos(e) * 0.54]); }
      s.body.tube(pts, [0.16], { c: (u, v) => mul(coat, 0.7 + 0.14 * sin(u * 13 + v * 34)), mat: MAT.cloth, seg: 11 }, false);
      // Held open under the beard, tipped so the smallest ones can see.
      for (const q of [-1, 1]) {
        s.web(9, 6, (u, v) => [q * u * 0.62, -1.8 - v * 0.62 - 0.03 * u, 1.16 + 0.1 * sin(u * PI * 0.9) - 0.05 * u - 0.1 * v + 0.12], { c: (u) => mul(C.paper, 0.75 + 0.35 * u ** 0.4), mat: MAT.cloth, here: () => 0, rim: 0.5 }, q < 0);
        s.web(4, 4, (u, v) => [q * u * 0.67, -1.76 - v * 0.7, 1.1 - 0.05 * u - 0.1 * v + 0.1], { c: mul(C.plum, 0.5), mat: MAT.coat, here: () => 0 }, q < 0);
        hold(s, [q * 0.6, -2.0, 1.18], 0.05, q, s.w.skin, mul(coat, 0.72), mul(coat, 0.9));
      }
    },
    marks: (s) => {
      beard(s, mul(C.paper, 0.8), 0.72);
    },
  },
  // A MAN FROM THE STILL. Forty, dark, soft in the face, in a hat too clean for the road. His sister's shawl is over his
  // shoulder, for when she comes in.
  stillman: {
    skin: DARK, temple: 1.0, cheek: 1.08, jaw: 1.06, chin: 0.98, gaunt: 0.12, ridge: 0.9, brow: mul(C.ink, 0.9), thick: 1.25, browY: 0.03, slope: 0.05, eye: mul(C.brass, 0.3), open: 0.8, big: 1.02, cant: -0.2,
    nose: 0.98, noseW: 1.4, tip: 0, mouth: 1.12, full: 1.22, lip: mul(mixc(C.rose, C.plum, 0.4), 0.2), blush: 0.3, age: 0.2, mood: { up: 0.2, grief: 0.12, smile: 0.14 },
    wear: (s) => {
      s.coat(mixc(C.bone, C.dust, 0.42), { wide: 1.06, edge: mul(C.bone, 0.62), open: mul(C.slate, 0.8), w0: 0.02 });
      s.neck(1.1);
      s.collar(mixc(C.bone, C.dust, 0.3), { h: 0.24, r: 0.54, flare: 0.1, open: 0.4, mat: MAT.coat });
      s.ears();
      s.hair(mul(C.ink, 1.5), { edge: edge(0.68, 0.02, -0.6), lift: () => 0.05, top: 0.86, strands: 34, rough: 1.4 });
      // The hat.
      const f = mixc(C.bone, C.brass, 0.25);
      s.web(48, 9, (u, v) => {
        const a = (u - 0.5) * TAU;
        const p = s.skull(a, 0.72, 0.1);
        if (v < 0.62) { const k = v / 0.62; const r = 1.02 * sin(k * PI * 0.5) ** 0.8; return [p[0] * r, 1.3 + 0.16 * abs(sin(a)) * k * (1 - k) * 2 - 0.56 * k ** 2.8, (p[2] + 0.1) * r - 0.1]; }
        const k = (v - 0.62) / 0.38;
        return [p[0] * (1 + 0.62 * k), 0.74 - 0.05 * k + 0.14 * k * k * sin(a) ** 2, (p[2] + 0.1) * (1 + 0.46 * k) - 0.1];
      }, { c: (u, v) => mul(v > 0.42 && v < 0.63 ? mul(C.slate, 0.9) : f, (v > 0.62 ? 0.62 : 0.7) + 0.05 * sin(u * 70 + v * 30)), mat: MAT.cloth, rim: 1.1 }, true);
      s.web(48, 3, (u, v) => { const a = (u - 0.5) * TAU; const p = s.skull(a, 0.72, 0.1); return [p[0] * (1 + 0.62 * v), 0.725 - 0.05 * v + 0.14 * v * v * sin(a) ** 2, (p[2] + 0.1) * (1 + 0.46 * v) - 0.1]; }, { c: mul(f, 0.32), mat: MAT.cloth, rim: 0.3 });
      const sh = mixc(C.rose, C.plum, 0.4);
      const lay = (u: number, v: number): P3 => {
        // Up from behind, over the shoulder, and down the front of him.
        const b = clamp(v / 0.3);
        const p = s.onCoat(lerp(1.75, 0.78, smooth01(b)) + (u - 0.5) * 0.5, lerp(-1.36, -2.75, max(0, v - 0.12) / 0.88) - 0.12 * (u - 0.5), 0.08 + 0.035 * sin(u * 17 + v * 5));
        return p;
      };
      s.web(12, 18, lay, { c: (u, v) => mul(sh, (abs(((v * 9) % 1) - 0.5) < 0.12 ? 0.85 : 0.5) + 0.1 * sin(u * 17 + v * 5)), mat: MAT.cloth, here: () => 0, rim: 1 });
    },
    // A beard kept so short it is only a shadow.
    marks: (s) => s.flecks(150, 171, (i) => { const x = -0.6 + 1.2 * rnd(i, 1); return [x, -0.74 - 0.27 * rnd(i, 2) + 1.05 * x * x * (0.6 + 0.4 * rnd(i, 2))]; }, () => 0.0085, mixc(mul(C.ink, 0.8), s.w.skin, 0.25)),
  },
  // JOSS PASK, the evening of the water: before anyone came round offering to take things away. So it is all still on
  // him. Wet to the ribs, his own cup in his hand, and drunk.
  joss: {
    skin: mixc(BONE, C.dust, 0.12), temple: 1.0, cheek: 0.96, jaw: 0.98, chin: 1.06, gaunt: 0.95, ridge: 1.0, brow: mul(mixc(C.dust, C.bone, 0.45), 0.42), thick: 1.1, browY: 0.0, slope: 0.09, eye: mul(C.slate, 1.6), open: 0.84, big: 1.04, cant: -0.8,
    nose: 1.06, noseW: 1.16, hump: 0.2, tip: -0.4, mouth: 1.02, full: 0.6, lip: mixc(mul(C.rose, 0.4), C.slate, 0.35), blush: 0.15, age: 0.7, mood: { grief: 0.4, looky: -0.12 },
    wear: (s) => {
      const coat = mixc(C.brass, C.dust, 0.55);
      const wet = (y: number, c: RGB): RGB => mul(c, y > 0.36 ? 0.4 : 0.78);
      s.coat(coat, { wide: 0.96, drop: 0.14, open: mul(C.bone, 0.75), w0: 0.05, paint: (fr, v, c) => wet(v + 0.02 * sin(fr * 60), c) });
      s.neck(0.94);
      s.collar(mul(C.bone, 0.8), { h: 0.14, r: 0.5, flare: 0.12, open: 0.75 });
      s.ears();
      const h = mul(mixc(C.dust, C.bone, 0.55), 0.62);
      s.hair(h, { edge: edge(0.82, -0.05, -0.8), lift: () => 0.045, strands: 18, streak: mul(C.bone, 0.55), rough: 0.7 });
      // Plastered down, and running.
      for (const [a, b, n, r] of [[-0.42, 0.5, 0.56, 0.075], [-0.36, 0.3, 0.64, 0.05], [-0.3, 0.98, 0.34, 0.08], [-0.62, -0.74, 0.5, 0.06], [-0.7, -1.02, 0.24, 0.08], [-0.46, -0.1, 0.54, 0.035]])
        s.lock([s.skull(a, 1.04, 0.06), s.skull(lerp(a, b, 0.45), lerp(0.94, n, 0.25), 0.06), s.skull(lerp(a, b, 0.85), lerp(0.9, n, 0.65), 0.025), s.skull(b, n, 0.015)], r, h, { flat: 0.3 });
      for (const q of [-1, 1]) for (let i = 0; i < 3; i++) s.lock([s.skull(q * (1.35 + 0.3 * i), 0.4, 0.03), s.skull(q * (1.38 + 0.3 * i), 0.0, 0.05), s.skull(q * (1.42 + 0.3 * i), -0.4 - 0.1 * i, 0.03)], 0.07, h, { flat: 0.4 });
      for (let i = 0; i < 12; i++) s.head.ball(s.skull(-1.3 + 2.6 * rnd(i, 4), 0.72 + 0.25 * rnd(i, 5), 0.07), [0.012, 0.03 * rnd(i, 6) + 0.012, 0.012], { c: C.frost, mat: MAT.glass, seg: 5, glow: 0.12, rim: 0 });
      cup(s, [0.38, -1.84, 1.02], mixc(C.bone, C.frost, 0.3), mul(C.ink, 0.6));
      hold(s, [0.38, -1.92, 1.02], 0.15, 1, s.w.skin, mul(coat, 0.4), mul(coat, 0.34));
    },
    marks: (s) => {
      s.flecks(60, 181, (i) => { const x = -0.52 + 1.04 * rnd(i, 1); return [x, -0.74 - 0.25 * rnd(i, 2) + 0.75 * x * x]; }, () => 0.0085, mul(C.bone, 0.6));
    },
  },
};

function smooth01(k: number): number {
  return k * k * (3 - 2 * k);
}

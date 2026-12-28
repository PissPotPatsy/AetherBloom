// What stands along a street the company walks: real things on the real ground, between the painted fronts and the
// people, low enough to hide nobody. Each street gets what belongs to it, laid out once by its own seed, and the
// lamps, the wet stone and the shadows treat them like everything else.

import { CAM, MAT, Mesh, P3, PointLight, RGB, VIEW_W, metre } from './gl';
import { C, Fig, mixc, mul } from './body';

type Prop = 'barrel' | 'crate' | 'post' | 'fence' | 'stone' | 'brick' | 'salt' | 'trap' | 'nets' | 'bell' | 'glass' | 'pew' | 'gear' | 'books' | 'sheaf' | 'bucket' | 'pipes' | 'sacks' | 'planks' | 'pot' | 'wreck' | 'wick';

/** What belongs where, and how many steps between one thing and the next (metres). */
const ALONG: Record<string, { of: Prop[]; gap: number }> = {
  row: { of: ['barrel', 'crate', 'bucket', 'post', 'pipes', 'wick', 'pot'], gap: 2.5 },
  market: { of: ['barrel', 'crate', 'sacks', 'barrel', 'pot'], gap: 1.7 },
  steps: { of: ['post', 'nets', 'post', 'crate', 'bucket', 'planks'], gap: 2.2 },
  tower: { of: ['gear', 'crate', 'gear', 'pipes'], gap: 2.8 },
  reedways: { of: ['post', 'trap', 'nets', 'bucket', 'planks', 'pot'], gap: 2.4 },
  tollhouse: { of: ['books', 'crate', 'sacks'], gap: 2.8 },
  kilnhold: { of: ['brick', 'pot', 'sacks', 'brick', 'pot'], gap: 2.9 },
  // (The moor, the Parish and the Ring have their stones from land.ts.)
  moor: { of: ['fence'], gap: 7 },
  parish: { of: ['fence'], gap: 6 },
  pans: { of: ['salt', 'planks', 'bucket', 'salt', 'post'], gap: 2.6 },
  cellars: { of: ['barrel', 'barrel', 'sacks', 'salt'], gap: 1.8 },
  orchard: { of: ['glass', 'fence', 'bucket', 'glass'], gap: 3 },
  motherpane: { of: ['glass'], gap: 3.2 },
  canal: { of: ['post', 'crate', 'books', 'post', 'pipes'], gap: 2.4 },
  registry: { of: ['books', 'pew', 'books'], gap: 2.6 },
  stacks: { of: ['books', 'crate', 'books'], gap: 2 },
  lanternroom: { of: ['wick', 'crate', 'gear'], gap: 2.8 },
  belltown: { of: ['bell', 'fence', 'sheaf', 'barrel'], gap: 3 },
  evertower: { of: ['gear', 'bell', 'planks'], gap: 3 },
  shoal: { of: ['post', 'wreck', 'planks', 'nets'], gap: 3.2 },
  shards: { of: ['wreck', 'post', 'planks'], gap: 3.4 },
  kilnisle: { of: ['brick', 'pot', 'brick', 'stone'], gap: 2.8 },
  still: { of: ['fence', 'pot', 'barrel', 'sheaf', 'bucket'], gap: 2.6 },
  nave: { of: ['pew', 'stone', 'pew'], gap: 2.6 },
  undercroft: { of: ['stone', 'pew', 'stone'], gap: 3 },
  loft: { of: ['planks', 'crate'], gap: 3 },
  inksea: { of: ['wreck', 'post', 'books'], gap: 3.4 },
  delta: { of: ['sheaf', 'fence'], gap: 4 },
};

export function streetProps(street: string, cells: number, wet: number, clear?: (x: number) => boolean): { mesh: Mesh; lamps: Array<PointLight & { seed: number }> } {
  const mesh = new Mesh();
  const lamps: Array<PointLight & { seed: number }> = [];
  const spec = ALONG[street];
  if (!spec) return { mesh, lamps };
  let s = [...street].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 77) || 1;
  const r = (): number => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
  const none: PointLight[] = [];
  // From off the left of the page at its start to off the right at its end.
  const m0 = metre(0);
  const lo = -(VIEW_W / 2) * m0 - 2;
  const hi = cells * 6 * m0 - (VIEW_W / 2) * m0 + 2;
  let i = Math.floor(r() * 7);
  for (let x = lo + r() * spec.gap; x < hi; x += spec.gap * (0.65 + r() * 0.8)) {
    const z = -1.62 - r() * 0.5;
    const kind = spec.of[i++ % spec.of.length];
    // Nothing is left standing in a doorway: it goes to the wall beside it.
    for (let k = 0; clear && k < 12 && !clear(x); k++) x += 0.12;
    if (clear && !clear(x)) continue;
    const g = new Fig(mesh, none, [x, 0, z], 1, r() > 0.5 ? 1 : -1, (r() - 0.5) * 0.7, 0.062);
    if (kind === 'sheaf' || kind === 'nets') {
      g.hang = kind === 'nets' ? 0.92 : 0;
      g.give = kind === 'nets' ? 0.4 : 0.12;
    }
    put(g, kind, r, wet);
    // A thing or two keeps company with something smaller.
    if (r() > 0.62) put(new Fig(mesh, none, [x + 0.5 + r() * 0.25, 0, z + 0.12], 0.72, 1, r() * 2, 0.062), kind === 'stone' || kind === 'salt' || kind === 'brick' ? kind : spec.of[(i + 1) % spec.of.length], r, wet);
  }
  void CAM;
  return { mesh, lamps };
}

const wood = (r: () => number, k = 0.55): RGB => mul(mixc(C.brass, C.dust, r() * 0.4), k * (0.8 + r() * 0.35));

function put(g: Fig, kind: Prop, r: () => number, wet: number): void {
  switch (kind) {
    case 'barrel': {
      const c = wood(r);
      const h = 0.62 + r() * 0.16;
      g.tube([[0, 0, 0], [0, h * 0.25, 0], [0, h * 0.5, 0], [0, h * 0.75, 0], [0, h, 0], [0, h - 0.03, 0]], [0.19, 0.235, 0.25, 0.235, 0.19, 0.17], { c, mat: MAT.wood, seg: 14 });
      for (const y of [0.14, 0.86]) g.tube([[0, h * y - 0.02, 0], [0, h * y + 0.02, 0]], [0.222, 0.222], { c: mul(C.slate, 1.1), mat: MAT.metal, seg: 14 });
      return;
    }
    case 'crate': {
      const c = wood(r, 0.5);
      const w = 0.24 + r() * 0.1;
      g.box([0, w, 0], [w * 1.15, w, w], { c, mat: MAT.wood });
      for (const y of [0.04, w * 2 - 0.04]) g.box([0, y, w + 0.012], [w * 1.17, 0.035, 0.012], { c: mul(c, 1.35), mat: MAT.wood });
      for (const x of [-1, 1]) g.box([x * w * 1.1, w, w + 0.012], [0.035, w, 0.012], { c: mul(c, 1.35), mat: MAT.wood });
      if (r() > 0.55) g.box([0.05, w * 2 + w * 0.62, -0.03], [w * 0.7, w * 0.62, w * 0.62], { c: mul(c, 1.12), mat: MAT.wood }, [1, 0, 0.35]);
      return;
    }
    case 'post': {
      const c = wood(r, 0.5);
      const h = 0.75 + r() * 0.4;
      const ln = (r() - 0.5) * 0.14;
      g.tube([[0, -0.1, 0], [ln, h, 0], [ln, h + 0.03, 0]], [0.085, 0.07, 0.03], { c, mat: MAT.wood, seg: 9 });
      // A turn of rope left on it, and the end of it hanging.
      for (let k = 0; k < 3; k++) g.tube([[ln * 0.8, h * 0.78 + k * 0.035 - 0.014, 0], [ln * 0.8, h * 0.78 + k * 0.035 + 0.014, 0]], [0.094, 0.094], { c: C.brass, mat: MAT.cloth, seg: 10 });
      g.rod([[ln + 0.09, h * 0.78, 0.02], [ln + 0.15, h * 0.4, 0.05], [ln + 0.13, 0.03, 0.09], [ln + 0.3, 0.02, 0.12]], 0.013, { c: C.brass, mat: MAT.cloth });
      return;
    }
    case 'fence': {
      const c = wood(r, 0.45);
      const n = 3 + Math.floor(r() * 2);
      for (let k = 0; k < n; k++) g.tube([[k * 0.46, -0.05, 0], [k * 0.46 + (r() - 0.5) * 0.07, 0.62 + r() * 0.12, 0]], [0.034, 0.028], { c, mat: MAT.wood, seg: 6 });
      for (const y of [0.24, 0.5]) g.rod([[-0.12, y + (r() - 0.5) * 0.05, 0.02], [(n - 1) * 0.46 + 0.12, y + (r() - 0.5) * 0.06, 0.02]], 0.02, { c, mat: MAT.wood });
      return;
    }
    case 'stone': {
      const h = 0.3 + r() * 0.5;
      const w = 0.16 + r() * 0.14;
      g.tube([[0, -0.08, 0], [0.02, h * 0.55, 0], [0.04, h * 0.93, 0], [0.04, h, 0]], [[w, w * 0.65], [w * 0.92, w * 0.6], [w * 0.66, w * 0.42], [0.05, 0.03]], { c: mixc(C.dust, C.slate, 0.3 + r() * 0.4), mat: MAT.stone, seg: 9 });
      return;
    }
    case 'brick': {
      const c = mul(mixc(C.rose, C.brass, 0.55), 0.5);
      for (let y = 0; y < 4; y++) for (let x = 0; x < 4 - (y > 2 ? 2 : 0); x++) if (r() > 0.08) g.box([(x - 1.5) * 0.2 + (y % 2) * 0.08, 0.05 + y * 0.095, (r() - 0.5) * 0.03], [0.09, 0.042, 0.1], { c: mul(c, 0.75 + r() * 0.6), mat: MAT.stone });
      return;
    }
    case 'salt': {
      const h = 0.36 + r() * 0.3;
      g.tube([[0, h, 0], [0, h * 0.55, 0], [0, 0, 0]], [0.03, h * 0.52, h * 0.95], { c: mul(C.paper, 0.6), mat: MAT.earth, seg: 14, fold: 0.05, folds: 5 });
      if (r() > 0.5) g.rod([[h * 0.5, 0, 0.1], [h * 0.2, h * 1.9, 0]], 0.017, { c: wood(r), mat: MAT.wood });
      return;
    }
    case 'trap': {
      // An eel trap: a woven throat of withies.
      const c = mixc(C.brass, C.sage, 0.35);
      for (const x of [-0.3, -0.12, 0.08, 0.28]) g.tube([[x - 0.012, 0.17, 0], [x + 0.012, 0.17, 0]], [0.165 - Math.abs(x) * 0.12, 0.165 - Math.abs(x) * 0.12], { c, mat: MAT.wood, seg: 14 });
      for (let k = 0; k < 9; k++) {
        const q = (k / 9) * Math.PI * 2;
        g.rod([[-0.36, 0.17 + Math.sin(q) * 0.11, Math.cos(q) * 0.11], [0, 0.17 + Math.sin(q) * 0.165, Math.cos(q) * 0.165], [0.34, 0.17 + Math.sin(q) * 0.1, Math.cos(q) * 0.1]], 0.009, { c, mat: MAT.wood });
      }
      return;
    }
    case 'nets': {
      const c = mul(mixc(C.teal, C.dust, 0.4), 0.8);
      g.rod([[-0.42, 0, 0], [-0.4, 0.95, 0]], 0.022, { c: wood(r), mat: MAT.wood });
      g.rod([[0.42, 0, 0], [0.4, 0.9, 0]], 0.022, { c: wood(r), mat: MAT.wood });
      for (let k = 0; k <= 6; k++) {
        const v = k / 6;
        g.rod([[-0.4, 0.92 - v * 0.34, 0.01], [-0.15, 0.78 - v * 0.42 + Math.sin(k) * 0.02, 0.05], [0.16, 0.76 - v * 0.43, 0.05], [0.4, 0.88 - v * 0.32, 0.01]], 0.0065, { c, mat: MAT.cloth });
        g.rod([[-0.38 + v * 0.76, 0.9 - Math.sin(v * Math.PI) * 0.14, 0.03], [-0.36 + v * 0.74 + 0.03, 0.5 - Math.sin(v * Math.PI) * 0.12, 0.06]], 0.0065, { c, mat: MAT.cloth });
      }
      g.ball([0.1, 0.3, 0.07], 0.045, { c: C.brass, mat: MAT.wood, seg: 8 });
      return;
    }
    case 'bell': {
      const c = mixc(C.brass, C.gold, 0.25);
      const p: P3[] = [[0, 0.5, 0], [0, 0.47, 0], [0, 0.3, 0], [0, 0.12, 0], [0, 0.02, 0]];
      g.tube(p, [0.05, 0.13, 0.17, 0.22, 0.29], { c, mat: MAT.metal, seg: 18 });
      g.tube([[0, 0.5, 0], [0, 0.58, 0]], [0.035, 0.035], { c, mat: MAT.metal, seg: 8 });
      return;
    }
    case 'glass': {
      const c = mixc(C.frost, C.lilac, r());
      for (let k = 0; k < 5; k++) {
        const q = (k - 2) * 0.13;
        const h = 0.25 + r() * 0.42;
        g.tube([[q, -0.03, 0], [q + (r() - 0.5) * 0.1, h * 0.6, 0], [q + (r() - 0.5) * 0.18, h, 0]], [0.05, 0.036, 0.004], { c, mat: MAT.glass, seg: 5, glow: 0.05 });
      }
      return;
    }
    case 'pew': {
      const c = wood(r, 0.42);
      g.box([0, 0.36, 0], [0.62, 0.028, 0.17], { c, mat: MAT.wood });
      g.box([0, 0.62, -0.16], [0.62, 0.24, 0.025], { c, mat: MAT.wood });
      for (const x of [-0.6, 0.6]) g.box([x, 0.42, -0.02], [0.03, 0.44, 0.19], { c: mul(c, 1.2), mat: MAT.wood });
      return;
    }
    case 'gear': {
      const c = mixc(C.brass, C.slate, r() * 0.5);
      const R = 0.24 + r() * 0.2;
      const n = 12;
      const rim: P3[] = [];
      for (let k = 0; k <= 20; k++) rim.push([Math.cos((k / 20) * 6.2832) * R, R + 0.05 + Math.sin((k / 20) * 6.2832) * R, 0]);
      g.rod(rim, 0.036, { c, mat: MAT.metal });
      for (let k = 0; k < n; k++) {
        const q = (k / n) * 6.2832;
        g.box([Math.cos(q) * (R + 0.05), R + 0.05 + Math.sin(q) * (R + 0.05), 0], [0.035, 0.03, 0.03], { c, mat: MAT.metal }, [Math.cos(q), Math.sin(q), 0]);
        if (k % 3 === 0) g.rod([[0, R + 0.05, 0], [Math.cos(q) * R, R + 0.05 + Math.sin(q) * R, 0]], 0.02, { c, mat: MAT.metal });
      }
      g.ball([0, R + 0.05, 0.01], 0.055, { c: C.brass, mat: MAT.metal, seg: 10 });
      return;
    }
    case 'books': {
      let y = 0;
      for (let k = 0; k < 4 + Math.floor(r() * 6); k++) {
        const h = 0.028 + r() * 0.03;
        g.box([(r() - 0.5) * 0.07, y + h, 0], [0.17 + r() * 0.06, h, 0.12 + r() * 0.03], { c: mul(mixc([C.plum, C.teal, C.rose, C.brass][Math.floor(r() * 4)], C.dust, 0.25), 0.8), mat: MAT.paper });
        y += h * 2;
      }
      g.strip([[-0.1, y + 0.01, 0.06], [0, y + 0.035, 0.06], [0.13, y + 0.01, 0.06]], 0.17, [0, 0, 1], { c: C.bone, mat: MAT.paper });
      return;
    }
    case 'sheaf': {
      const c = mixc(C.gold, C.brass, 0.4);
      for (let k = 0; k < 14; k++) {
        const q = (k / 14) * 6.2832;
        g.rod([[Math.cos(q) * 0.15, 0, Math.sin(q) * 0.12], [Math.cos(q) * 0.04, 0.38, Math.sin(q) * 0.04], [Math.cos(q) * 0.2, 0.74 + r() * 0.1, Math.sin(q) * 0.16]], 0.017, { c: mul(c, 0.7 + r() * 0.5), mat: MAT.leaf });
      }
      g.tube([[0, 0.35, 0], [0, 0.41, 0]], [0.07, 0.07], { c: C.brass, mat: MAT.cloth, seg: 10 });
      return;
    }
    case 'bucket': {
      const c = wood(r);
      g.tube([[0, 0, 0], [0, 0.28, 0], [0, 0.24, 0]], [0.115, 0.15, 0.135], { c, mat: MAT.wood, seg: 12 });
      for (const y of [0.06, 0.22]) g.tube([[0, y - 0.012, 0], [0, y + 0.012, 0]], [0.13 + y * 0.09, 0.13 + y * 0.09], { c: C.slate, mat: MAT.metal, seg: 12 });
      g.rod([[-0.145, 0.27, 0], [-0.1, 0.4, 0.02], [0, 0.45, 0.03], [0.1, 0.4, 0.02], [0.145, 0.27, 0]], 0.009, { c: C.slate, mat: MAT.metal });
      return;
    }
    case 'pipes': {
      const c = mixc(C.slate, C.brass, 0.3);
      for (const [x, h] of [[0, 1.15], [0.17, 0.85]]) {
        g.rod([[x, 0, 0], [x, h, 0], [x + 0.08, h + 0.09, 0], [x + 0.3, h + 0.1, 0]], 0.036, { c, mat: MAT.metal });
        for (const y of [0.3, 0.7]) g.tube([[x, h * y - 0.02, 0], [x, h * y + 0.02, 0]], [0.055, 0.055], { c: mul(c, 1.25), mat: MAT.metal, seg: 9 });
      }
      return;
    }
    case 'sacks':
      for (const [x, y, z, k] of [[-0.2, 0, 0, 1], [0.2, 0, 0.04, 0.92], [0, 0.22, -0.02, 0.86]]) {
        const c = mul(mixc(C.dust, C.brass, r() * 0.5), 0.85);
        g.tube([[x, y, z], [x, y + 0.1 * k, z], [x, y + 0.24 * k, z], [x + 0.02, y + 0.32 * k, z], [x + 0.03, y + 0.39 * k, z]], [[0.17 * k, 0.13 * k], [0.2 * k, 0.15 * k], [0.15 * k, 0.12 * k], 0.04, 0.065], { c, mat: MAT.cloth, seg: 12, fold: 0.05, folds: 6 });
      }
      return;
    case 'planks':
      for (let k = 0; k < 4; k++) g.box([(r() - 0.5) * 0.12, 0.03 + k * 0.055, (r() - 0.5) * 0.05], [0.55 + r() * 0.25, 0.024, 0.085], { c: wood(r), mat: MAT.wood }, [1, (r() - 0.5) * 0.04, (r() - 0.5) * 0.2]);
      return;
    case 'pot': {
      const c = mul(mixc(C.rose, C.brass, 0.5 + r() * 0.4), 0.68);
      g.tube([[0, 0, 0], [0, 0.12, 0], [0, 0.26, 0], [0, 0.35, 0], [0, 0.4, 0], [0, 0.38, 0]], [0.09, 0.17, 0.175, 0.09, 0.115, 0.08], { c, mat: MAT.wax, seg: 14 });
      return;
    }
    case 'wreck': {
      const c = mul(mixc(C.slate, C.brass, 0.4), 0.62);
      for (let k = 0; k < 6; k++) g.tube([[k * 0.24 - 0.6, -0.1, 0], [k * 0.24 - 0.62, 0.3 + r() * 0.2, 0.02], [k * 0.24 - 0.5, 0.62 + Math.sin(k * 0.7) * 0.26, 0.09]], [0.035, 0.03, 0.012], { c, mat: MAT.wood, seg: 6 });
      g.rod([[-0.75, 0.1, 0.02], [0, 0.04, 0.02], [0.78, 0.16, 0.02]], 0.045, { c, mat: MAT.wood });
      return;
    }
    case 'wick': {
      // A lamp-post's base left standing, with the lamp gone out in it.
      const c = mixc(C.slate, C.brass, 0.4);
      g.tube([[0, 0, 0], [0, 0.1, 0], [0, 0.2, 0], [0, 0.9, 0]], [0.12, 0.1, 0.045, 0.035], { c, mat: MAT.metal, seg: 9 });
      for (const s of [-1, 1]) g.rod([[s * 0.07, 0.94, 0.03], [s * 0.1, 1.2, 0.03]], 0.01, { c, mat: MAT.metal });
      g.box([0, 0.92, 0], [0.1, 0.018, 0.08], { c, mat: MAT.metal });
      g.box([0, 1.06, 0], [0.075, 0.12, 0.055], { c: mul(C.frost, 0.16), mat: MAT.glass });
      g.tube([[0, 1.2, 0], [0, 1.32, 0]], [0.13, 0.02], { c, mat: MAT.metal, seg: 8 });
      return;
    }
  }
  void wet;
}

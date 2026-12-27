// Lightning, for the lit look. The light comes first and is most of it: for a breath the whole place is lit from where
// the strike is, cold and hard, and the clouds from inside. A near one is seen, a crack of letters down the sky with its
// branches; the far ones are only the light, somewhere behind the weather. weather.ts says when, where and how far off,
// and has the thunder follow.

import { weather } from '../weather';
import { Air, CAM, LitGL, MAT, P3, VIEW_W, metre } from './gl';

/** Asked for less movement and glare: half the light. */
const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** How bright it is now, 0 to 1: a strike, a dip, and once more, weaker. */
export function strike(): number {
  if (weather.flash <= 0) return 0;
  const age = (1 - weather.flash) / 2.5;
  const k = Math.exp(-age * 17) + 0.62 * Math.exp(-(((age - 0.15) / 0.045) ** 2)) + 0.16 * weather.flash;
  return Math.min(1, k) * (0.45 + 0.55 * weather.near) * (calm ? 0.5 : 1);
}

/** The place as it is lit for that breath. */
export function struck(air: Air, k: number): Air {
  if (k < 0.01) return air;
  const x = (weather.boltX - 80) / 80;
  const d = Math.hypot(x * 0.9, 0.72, 0.4);
  const add = (c: readonly number[], r: number, g: number, b: number): [number, number, number] => [c[0] + r * k, c[1] + g * k, c[2] + b * k];
  return {
    ...air,
    // (The moon's shadows for most of it; the strike's own while it is the brightest thing there is.)
    sunDir: k > 0.3 ? [(x * 0.9) / d, 0.72 / d, 0.4 / d] : air.sunDir,
    sun: add(air.sun, 2.3, 2.7, 3.9),
    amb: add(air.amb, 0.2, 0.25, 0.4),
    fog: add(air.fog, 0.13, 0.155, 0.27),
    matteK: air.matteK * (1 + 0.8 * k),
  };
}

const roll = (i: number, seed: number): number => {
  const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

type Pt = [number, number];
/** The crack itself, in page pixels, down from the cloud to `foot`: the stem, and what it throws off. The same for one strike as long as it lasts. */
function crack(top: number, foot: number): Array<{ line: Pt[]; w: number }> {
  const seed = weather.boltX;
  const out: Array<{ line: Pt[]; w: number }> = [];
  const n = 15;
  const stem: Pt[] = [];
  let x = weather.boltX * 6;
  for (let i = 0; i <= n; i++) {
    stem.push([x, top + ((foot - top) * i) / n]);
    x += (roll(i, seed) - 0.5) * 46 + (roll(i >> 2, seed + 3) - 0.5) * 20;
  }
  out.push({ line: stem, w: 5.2 });
  for (let b = 0; b < 4; b++) {
    const from = 2 + Math.floor(roll(b, seed + 7) * (n - 5));
    const side = roll(b, seed + 9) > 0.5 ? 1 : -1;
    const line: Pt[] = [stem[from]];
    let [bx, by] = stem[from];
    for (let i = 0; i < 3 + Math.floor(roll(b, seed + 5) * 3); i++) {
      bx += side * (10 + roll(i + b * 9, seed + 11) * 22);
      by += ((foot - top) / n) * (0.55 + 0.5 * roll(i + b * 9, seed + 13));
      line.push([bx, by]);
    }
    out.push({ line, w: 2.3 });
  }
  return out;
}

const CORE: [number, number, number] = [0.86, 0.92, 1];

/** Seen across a country: it stands on the horizon, behind everything that is built here. */
export function boltFar(g: LitGL, k: number): void {
  if (k < 0.06 || weather.near < 0.4) return;
  const z = -43;
  const m = metre(z);
  const at = ([px, py]: Pt): P3 => [CAM.x + (px - VIEW_W / 2) * m, CAM.h + (CAM.hz - py) * m, z];
  const far = weather.near < 0.8 ? 0.6 : 1;
  for (const { line, w } of crack(8, CAM.hz + CAM.h / m - 4)) {
    for (let i = 0; i + 1 < line.length; i++) {
      const a = at(line[i]);
      const b = at(line[i + 1]);
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const thin = w * far * m * 0.5 * (1 - (0.45 * i) / line.length);
      const nx = (-(b[1] - a[1]) / len) * thin;
      const ny = ((b[0] - a[0]) / len) * thin;
      const v = (p: P3, s: number, u: number, q: number): number => g.dyn.vert([p[0] + nx * s, p[1] + ny * s, z], [0, 0, 1], u, q, CORE, 5 * k * far, MAT.wax, 9 * m, 1, 0);
      const q = [v(a, -1, 0, 0), v(a, 1, thin * 2, 0), v(b, 1, thin * 2, len), v(b, -1, 0, len)];
      g.dyn.tri(q[0], q[1], q[2]);
      g.dyn.tri(q[0], q[2], q[3]);
    }
  }
}

/** Seen over a street: only where the sky is, so the roofs stand in front of it. */
export function boltOver(g: LitGL, k: number, open: (x: number, y: number) => boolean, odd: number): void {
  if (k < 0.06 || weather.near < 0.4) return;
  const far = weather.near < 0.8 ? 0.6 : 1;
  for (const { line, w } of crack(24, 205)) {
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i];
      const [bx, by] = line[i + 1];
      const len = Math.hypot(bx - ax, by - ay);
      const turn = Math.atan2(by - ay, bx - ax);
      const steps = Math.max(1, Math.round(len / 7));
      for (let s = 0; s < steps; s++) {
        const u = (s + 0.5) / steps;
        const x = ax + (bx - ax) * u;
        const y = ay + (by - ay) * u;
        if (!open(Math.floor((x + odd) / 6), Math.floor(y / 9))) continue;
        const c = 5 * k * far;
        g.streak(x, y, len / steps + 3, w * far * 1.5, turn, [c * 0.8, c * 0.88, c]);
        if (w > 3) g.letter(x, y, 13, bx > ax ? '\\' : '/', [c, c * 1.04, c * 1.15], 0, 0);
      }
    }
  }
}

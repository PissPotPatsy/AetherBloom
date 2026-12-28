// Bodies for the lit page. A figure is swept cloth and tapered limbs, built fresh every frame from where the
// hands and feet are, so a pose is a set of places to put them and every in-between comes for free.
//
// A figure's own space: f is the way it faces, y is up, s is toward whoever is watching. One unit is a metre.

import { MAT, Mesh, P3, PointLight, RGB, STRIDE } from './gl';

export type Tint = RGB | ((u: number, v: number) => RGB);

const lin = (h: string): RGB => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.0) as RGB;
/** The game's own inks, as cloth and metal rather than print. */
export const C = {
  ink: lin('#0F1526'), panel: lin('#17203A'), slate: lin('#3D4C78'), dust: lin('#66739C'), lilac: lin('#A9ADDD'), frost: lin('#B4D9EE'),
  teal: lin('#74B0AE'), sage: lin('#9CC4AE'), plum: lin('#83628F'), rose: lin('#D0718F'), ember: lin('#EE7A52'), brass: lin('#CC934F'),
  gold: lin('#F2C468'), bone: lin('#E6E0CF'), paper: lin('#FBF6E8'), black: [0.004, 0.005, 0.01] as RGB,
};
export const mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];
export const mixc = (a: RGB, b: RGB, k: number): RGB => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

export interface Skin {
  c: Tint;
  mat: number;
  glow?: number;
  rim?: number;
  /** Folds: how deep (share of the radius at the hem) and how many round. */
  fold?: number;
  folds?: number;
  /** Letters bigger or smaller than the figure's own. */
  g?: number;
  seg?: number;
}

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: P3): number => Math.hypot(a[0], a[1], a[2]);
const unit = (a: P3): P3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const mix3 = (a: P3, b: P3, k: number): P3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** Two bones from a to b: where the joint goes, bent toward `hint`. */
export function joint(a: P3, b: P3, l1: number, l2: number, hint: P3): P3 {
  const d = sub(b, a);
  const L = Math.min(len(d), (l1 + l2) * 0.999);
  const n = unit(d);
  const x = (L * L + l1 * l1 - l2 * l2) / (2 * L || 1);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const dot = hint[0] * n[0] + hint[1] * n[1] + hint[2] * n[2];
  const p = unit([hint[0] - n[0] * dot, hint[1] - n[1] * dot, hint[2] - n[2] * dot]);
  return [a[0] + n[0] * x + p[0] * h, a[1] + n[1] * x + p[1] * h, a[2] + n[2] * x + p[2] * h];
}

/** Round once in N steps, worked out the first time and kept: every sleeve in the game goes round the same way. */
interface Turn {
  cos: Float64Array;
  sin: Float64Array;
}
const ROUND: Turn[] = [];
function circle(N: number): Turn {
  let t = ROUND[N];
  if (!t) {
    t = ROUND[N] = { cos: new Float64Array(N + 1), sin: new Float64Array(N + 1) };
    for (let j = 0; j <= N; j++) {
      t.cos[j] = Math.cos((j / N) * Math.PI * 2);
      t.sin[j] = Math.sin((j / N) * Math.PI * 2);
    }
  }
  return t;
}
const HALF: Turn[] = [];
function half(M: number): Turn {
  let t = HALF[M];
  if (!t) {
    t = HALF[M] = { cos: new Float64Array(M + 1), sin: new Float64Array(M + 1) };
    for (let i = 0; i <= M; i++) {
      t.cos[i] = Math.cos((i / M) * Math.PI);
      t.sin[i] = Math.sin((i / M) * Math.PI);
    }
  }
  return t;
}
/** How cloth is folded round it: in and out, and which way each side of a fold faces. */
const FOLDS = new Map<number, { w: Float64Array; d: Float64Array }>();
function foldsOf(N: number, fn: number): { w: Float64Array; d: Float64Array } {
  const key = N * 1000 + fn;
  let t = FOLDS.get(key);
  if (!t) {
    t = { w: new Float64Array(N + 1), d: new Float64Array(N + 1) };
    for (let j = 0; j <= N; j++) {
      const a = (j / N) * Math.PI * 2;
      t.w[j] = Math.sin(a * fn + Math.sin(a * 2 + 1.3) * 1.2);
      t.d[j] = Math.cos(a * fn + Math.sin(a * 2 + 1.3) * 1.2) * fn;
    }
    // (Someone may animate the number of folds: don't keep every one of them.)
    if (FOLDS.size < 200) FOLDS.set(key, t);
  }
  return t;
}
const KEEP = new Uint8Array(4096);
/** A row of corners on its way from a figure to the page: where each is, and which way it looks. */
const ROW = 256;
const S = new Float64Array(6 * ROW);

export class Fig {
  private cy = 1;
  private sy = 0;
  constructor(
    readonly m: Mesh,
    readonly lights: PointLight[],
    /** Where the feet are, how big a metre is, which way it faces (1 right, -1 left), and how far it is turned to us. */
    readonly at: P3,
    readonly k: number,
    readonly face: number,
    yaw: number,
    /** Letter size in this figure's metres. */
    readonly gs: number,
    /** How much of it is still here, 0 to 1. */
    readonly here = 1,
    readonly hurt = 0,
  ) {
    this.turn(yaw);
  }

  /** The whole body thrown back or forward from the feet (metres at head height), and laid down, 0 to 1. */
  bend = 0;
  lay = 0;
  /** How far out of the light it stands, 0 to 1. */
  dim = 0;
  /** Sinking into itself: how much of its height is left, and how much wider it has got. */
  tall = 1;
  wide = 1;
  /**
   * Scenery that hangs or gives: the height it hangs from (or grows from), in the figure's own metres, and how freely
   * it swings (1 a lamp on a hook, 0.05 a tree). The wind then moves it on the card, at no cost here. NaN: stands still.
   */
  hang = NaN;
  give = 1;
  /** For the living, `here` is how much of them is left; for scenery that swings, it is how far below its hook this is. */
  private hereAt(y: number): number {
    return this.hang === this.hang ? 2 + Math.min(6, Math.abs(this.hang - y) * this.k * this.give) : this.here;
  }
  /** The air going past them, toward their back: the wind, and their own moving. Flames lean in it. */
  air = 0;
  /** Turning round: added to whatever way it faces. */
  spin = 0;

  turn(yaw: number): void {
    this.cy = Math.cos(yaw + this.spin);
    this.sy = Math.sin(yaw + this.spin);
  }

  /** From the figure's space to the world's. */
  out(p: P3): P3 {
    // (In the last place in the row, where nobody part way through one is writing.)
    const o = (ROW - 1) * 6;
    S[o] = p[0];
    S[o + 1] = p[1];
    S[o + 2] = p[2];
    this.carry(ROW - 1, ROW);
    return [S[o], S[o + 1], S[o + 2]];
  }
  /**
   * Corners `from` to `to` in S, out of the figure's own space into the world's, where they lie. Thousands of corners a
   * frame go through here: it asks the figure how it stands once a row, not once a corner, and leaves no rubbish.
   */
  private carry(from: number, to: number): void {
    const { cy, sy, k, face, wide, tall, bend, lay } = this;
    const [X, Y, Z] = this.at;
    const c = lay ? Math.cos(lay * 1.5) : 1;
    const s = lay ? Math.sin(lay * 1.5) : 0;
    for (let o = from * 6; o < to * 6; o += 6) {
      let f0 = S[o] * wide;
      let y = S[o + 1] * tall;
      if (bend) {
        // Bent like a reed: the feet stay, the head goes furthest, and it loses a little height as it goes over.
        const u = Math.max(0, y) / 1.7;
        const b = bend * u * Math.sqrt(u);
        f0 += b;
        y -= b * b * 0.22;
      }
      if (lay) {
        const f1 = f0 * c - y * s;
        y = Math.max(0.02, f0 * s * 0.6 + y * c + 0.11 * lay);
        f0 = f1;
      }
      const z0 = S[o + 2] * wide;
      S[o] = X + (f0 * cy - z0 * sy) * k * face;
      S[o + 1] = Y + y * k;
      S[o + 2] = Z + (f0 * sy + z0 * cy) * k;
      const nx = S[o + 3];
      const nz = S[o + 5];
      S[o + 3] = (nx * cy - nz * sy) * face;
      S[o + 5] = nx * sy + nz * cy;
    }
  }
  /** A row of `n` corners from S into the mesh, all of one stuff; what else each has (uv, colour) is there already. */
  private row(n: number, glow: number, mat: number, gs: number, rim: number): void {
    const m = this.m;
    const v = m.v;
    let o = m.nv * STRIDE;
    if (this.hang === this.hang) for (let j = 0; j < n; j++) v[o + j * STRIDE + 14] = this.hereAt(S[j * 6 + 1]);
    else for (let j = 0; j < n; j++) v[o + j * STRIDE + 14] = this.here;
    this.carry(0, n);
    for (let q = 0; q < n * 6; q += 6, o += STRIDE) {
      v[o] = S[q];
      v[o + 1] = S[q + 1];
      v[o + 2] = S[q + 2];
      v[o + 3] = S[q + 3];
      v[o + 4] = S[q + 4];
      v[o + 5] = S[q + 5];
      v[o + 11] = glow;
      v[o + 12] = mat;
      v[o + 13] = gs;
      v[o + 15] = rim;
    }
    m.nv += n;
  }
  /** One corner: where it is and which way it looks, both in the figure's own space. */
  private corner(px: number, py: number, pz: number, nx: number, ny: number, nz: number, u: number, w: number, c: RGB, glow: number, mat: number, gs: number, rim: number): number {
    const o = this.m.room(1);
    const v = this.m.v;
    S[0] = px;
    S[1] = py;
    S[2] = pz;
    S[3] = nx;
    S[4] = ny;
    S[5] = nz;
    v[o + 6] = u;
    v[o + 7] = w;
    v[o + 8] = c[0];
    v[o + 9] = c[1];
    v[o + 10] = c[2];
    this.row(1, glow, mat, gs, rim);
    return this.m.nv - 1;
  }
  private tint(c: Tint, u: number, v: number): RGB {
    const a = typeof c === 'function' ? c(u, v) : c;
    if (this.dim > 0) {
      // Past the lantern: a shape, with only its own fires (which glow) to go by.
      const k = 1 - 0.72 * this.dim;
      const b: RGB = [a[0] * k * (1 - 0.2 * this.dim), a[1] * k, a[2] * k * (1 + 0.25 * this.dim)];
      return this.hurt > 0 ? mixc(b, [1.0, 0.95, 0.9], Math.min(0.7, this.hurt)) : b;
    }
    return this.hurt > 0 ? mixc(a, [1.0, 0.95, 0.9], Math.min(0.7, this.hurt)) : a;
  }

  /** A lit thing: a flame, a lantern. r is how far it reaches, in world metres. */
  light(p: P3, r: number, c: RGB): void {
    if (this.here > 0.15) this.lights.push({ p: this.out(p), r, c: mul(c, this.here) });
  }

  /**
   * A swept tube through `pts`, each ring with its own two radii: r[0] fore and aft, r[1] side to side. Upright
   * paths make robes, bent ones make sleeves and legs.
   */
  tube(pts: P3[], r: Array<[number, number] | number>, s: Skin, close = true): void {
    const N = s.seg ?? 14;
    const k = this.k;
    const gs = this.gs * (s.g ?? 1) * k;
    const glow = s.glow ?? 0;
    const rim = s.rim ?? 1;
    const n = pts.length;
    let along = 0;
    let maxR = 0;
    for (const q of r) maxR = Math.max(maxR, typeof q === 'number' ? q : (q[0] + q[1]) / 2);
    const flat = typeof s.c === 'function' ? null : this.tint(s.c, 0, 0);
    const { cos, sin } = circle(N);
    const fold = s.fold ?? 0;
    const folds = fold ? foldsOf(N, s.folds ?? 9) : null;
    const first = this.m.nv;
    let rx = 0;
    let rz = 1;
    // A round thing carries its sides along it from its first ring, so however it coils it never turns over at a
    // stroke. (An oval one has a front and a side, and is set by them.)
    let round = true;
    for (const q of r) if (typeof q !== 'number' && q[0] !== q[1]) round = false;
    let Lx = 0;
    let Ly = 0;
    let Lz = 0;
    let Ox = 0;
    let Oy = 0;
    let Oz = 0;
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const pb = pts[i ? i - 1 : 0];
      const pn = pts[i + 1 < n ? i + 1 : n - 1];
      let Tx = pn[0] - pb[0];
      let Ty = pn[1] - pb[1];
      let Tz = pn[2] - pb[2];
      const dl = Math.sqrt(Tx * Tx + Ty * Ty + Tz * Tz) || 1;
      Tx /= dl;
      Ty /= dl;
      Tz /= dl;
      let Ax: number;
      let Ay: number;
      let Az: number;
      const turned = round && i ? 1 + Tx * Ox + Ty * Oy + Tz * Oz : 0;
      if (turned > 1e-3) {
        // The last ring's side, turned as little as the path has turned.
        const q = (Lx * Tx + Ly * Ty + Lz * Tz) / turned;
        Ax = Lx - q * (Tx + Ox);
        Ay = Ly - q * (Ty + Oy);
        Az = Lz - q * (Tz + Oz);
      } else if (round) {
        // A = T x ref: straight toward us, and leaning off that, little by little, when the path itself comes at us.
        const e = Math.max(0, Math.min(1, (Math.abs(Tz) - 0.8) / 0.17));
        const w = e * e * (3 - 2 * e);
        Ax = Ty * (1 - w) - Tz * w * 0.7;
        Ay = Tz * w * 0.7 - Tx * (1 - w);
        Az = (Tx - Ty) * w * 0.7;
      } else {
        if (Math.abs(Tz) > 0.93) {
          rx = 1;
          rz = 0;
        }
        Ax = Ty * rz;
        Ay = Tz * rx - Tx * rz;
        Az = -Ty * rx;
      }
      // B = A x T.
      let l = Math.sqrt(Ax * Ax + Ay * Ay + Az * Az) || 1;
      Ax /= l;
      Ay /= l;
      Az /= l;
      Lx = Ax;
      Ly = Ay;
      Lz = Az;
      Ox = Tx;
      Oy = Ty;
      Oz = Tz;
      let Bx = Ay * Tz - Az * Ty;
      let By = Az * Tx - Ax * Tz;
      let Bz = Ax * Ty - Ay * Tx;
      l = Math.sqrt(Bx * Bx + By * By + Bz * Bz) || 1;
      Bx /= l;
      By /= l;
      Bz /= l;
      if (i) along += Math.sqrt((p[0] - pb[0]) ** 2 + (p[1] - pb[1]) ** 2 + (p[2] - pb[2]) ** 2);
      const q = r[Math.min(r.length - 1, i)];
      const ra = typeof q === 'number' ? q : q[0];
      const rb = typeof q === 'number' ? q : q[1];
      const v = i / (n - 1);
      // The slope of the sides leans the light up or down them.
      const pq = r[Math.min(r.length - 1, Math.max(0, i - 1))];
      const nq = r[Math.min(r.length - 1, i + 1)];
      const slope = ((typeof nq === 'number' ? nq : (nq[0] + nq[1]) / 2) - (typeof pq === 'number' ? pq : (pq[0] + pq[1]) / 2)) / dl;
      const fo = fold ? fold * v ** 1.3 : 0;
      const ia = 1 / Math.max(ra, 0.001);
      const ib = 1 / Math.max(rb, 0.001);
      let o = this.m.room(N + 1);
      const mv = this.m.v;
      for (let j = 0; j <= N; j++, o += STRIDE) {
        const ca = cos[j];
        const sa = sin[j];
        const w = folds ? folds.w[j] : 0;
        const kk = 1 + fo * w;
        const ea = ca * ra * kk;
        const eb = sa * rb * kk;
        const nc = ca * ia;
        const ns = sa * ib;
        const nl = Math.sqrt(nc * nc + ns * ns) || 1;
        const t2 = folds ? -fo * folds.d[j] * 0.55 : 0;
        const c1 = nc / nl - sa * t2;
        const s1 = ns / nl + ca * t2;
        const nx = Ax * c1 + Bx * s1 - Tx * slope;
        const ny = Ay * c1 + By * s1 - Ty * slope;
        const nz = Az * c1 + Bz * s1 - Tz * slope;
        const m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        const at = j * 6;
        S[at] = p[0] + Ax * ea + Bx * eb;
        S[at + 1] = p[1] + Ay * ea + By * eb;
        S[at + 2] = p[2] + Az * ea + Bz * eb;
        S[at + 3] = nx / m;
        S[at + 4] = ny / m;
        S[at + 5] = nz / m;
        const c = flat ?? this.tint(s.c, j / N, v);
        const shade = 1 - fo * 1.6 * (0.5 - 0.5 * w);
        mv[o + 6] = (j / N) * Math.PI * 2 * maxR * k;
        mv[o + 7] = along * k;
        mv[o + 8] = c[0] * shade;
        mv[o + 9] = c[1] * shade;
        mv[o + 10] = c[2] * shade;
      }
      this.row(N + 1, glow, s.mat, gs, rim);
    }
    const W = N + 1;
    for (let i = 0; i + 1 < n; i++)
      for (let j = 0; j < N; j++) {
        const a = first + i * W + j;
        this.m.tri(a, a + W, a + 1);
        this.m.tri(a + 1, a + W, a + W + 1);
      }
    if (close)
      for (const e of [0, n - 1]) {
        const p = pts[e];
        const o = pts[e ? e - 1 : 1];
        const dx = p[0] - o[0];
        const dy = p[1] - o[1];
        const dz = p[2] - o[2];
        const m = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        const c = this.corner(p[0], p[1], p[2], dx / m, dy / m, dz / m, 0, 0, flat ?? this.tint(s.c, 0, e ? 1 : 0), glow, s.mat, gs, 0);
        const row = first + e * W;
        for (let j = 0; j < N; j++) this.m.tri(c, row + j, row + j + 1);
      }
  }

  /** A ball, squashed as you like. `keep` leaves parts out: a hood is a ball with the front missing. */
  ball(c: P3, r: P3 | number, s: Skin, keep?: (n: P3) => boolean, bend?: (n: P3) => P3): void {
    const R0 = typeof r === 'number' ? r : r[0];
    const R1 = typeof r === 'number' ? r : r[1];
    const R2 = typeof r === 'number' ? r : r[2];
    const M = s.seg ?? 12;
    const N = M + 4;
    const k = this.k;
    const gs = this.gs * (s.g ?? 1) * k;
    const glow = s.glow ?? 0;
    const rim = s.rim ?? 1;
    const flat = typeof s.c === 'function' ? null : this.tint(s.c, 0, 0);
    const { cos, sin } = circle(N);
    const up = half(M);
    const first = this.m.nv;
    const W = N + 1;
    const ok = keep ? KEEP : null;
    for (let i = 0; i <= M; i++) {
      const st = up.sin[i];
      const ct = up.cos[i];
      let o = this.m.room(W);
      const mv = this.m.v;
      for (let j = 0; j <= N; j++, o += STRIDE) {
        const nx = st * cos[j];
        const nz = st * sin[j];
        let bx = nx;
        let by = ct;
        let bz = nz;
        if (bend) {
          const b = bend([nx, ct, nz]);
          bx = b[0];
          by = b[1];
          bz = b[2];
        }
        const ax = nx / R0;
        const ay = ct / R1;
        const az = nz / R2;
        const m = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
        const at = j * 6;
        S[at] = c[0] + bx * R0;
        S[at + 1] = c[1] + by * R1;
        S[at + 2] = c[2] + bz * R2;
        S[at + 3] = ax / m;
        S[at + 4] = ay / m;
        S[at + 5] = az / m;
        const q = flat ?? this.tint(s.c, j / N, i / M);
        mv[o + 6] = (j / N) * Math.PI * 2 * R2 * k;
        mv[o + 7] = (i / M) * Math.PI * R1 * k;
        mv[o + 8] = q[0];
        mv[o + 9] = q[1];
        mv[o + 10] = q[2];
        if (ok) ok[i * W + j] = keep!([nx, ct, nz]) ? 1 : 0;
      }
      this.row(W, glow, s.mat, gs, rim);
    }
    for (let i = 0; i < M; i++)
      for (let j = 0; j < N; j++) {
        const o = i * W + j;
        if (ok && !(ok[o] && ok[o + W] && ok[o + 1])) continue;
        const a = first + o;
        this.m.tri(a, a + W, a + 1);
        this.m.tri(a + 1, a + W, a + W + 1);
      }
  }

  /** A flat ribbon along `pts`, `w` wide, spread in direction `across`: scarves, blades, pages, straps. */
  strip(pts: P3[], w: number | number[], across: P3, s: Skin): void {
    const [ax, ay, az] = unit(across);
    const k = this.k;
    const gs = this.gs * (s.g ?? 1) * k;
    const glow = s.glow ?? 0;
    const first = this.m.nv;
    let along = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const pb = pts[i ? i - 1 : 0];
      const pn = pts[i + 1 < pts.length ? i + 1 : i];
      if (i) along += Math.sqrt((p[0] - pb[0]) ** 2 + (p[1] - pb[1]) ** 2 + (p[2] - pb[2]) ** 2);
      const ww = (typeof w === 'number' ? w : w[Math.min(w.length - 1, i)]) / 2;
      let tx = pn[0] - pb[0];
      let ty = pn[1] - pb[1];
      let tz = pn[2] - pb[2];
      let l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1;
      tx /= l;
      ty /= l;
      tz /= l;
      let nx = ty * az - tz * ay;
      let ny = tz * ax - tx * az;
      let nz = tx * ay - ty * ax;
      l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      // Whichever side is toward us is the front.
      if ((nx / l) * this.sy + (nz / l) * this.cy < 0) l = -l;
      nx /= l;
      ny /= l;
      nz /= l;
      const c = this.tint(s.c, 0.5, i / Math.max(1, pts.length - 1));
      this.corner(p[0] - ax * ww, p[1] - ay * ww, p[2] - az * ww, nx, ny, nz, -ww * k, along * k, c, glow, s.mat, gs, 0.4);
      this.corner(p[0] + ax * ww, p[1] + ay * ww, p[2] + az * ww, nx, ny, nz, ww * k, along * k, c, glow, s.mat, gs, 0.4);
      if (i) {
        const a = first + i * 2;
        this.m.tri(a - 2, a, a - 1);
        this.m.tri(a - 1, a, a + 1);
      }
    }
  }

  /** A box from its middle, half sizes, with its own axes. */
  box(c: P3, h: P3, s: Skin, X: P3 = [1, 0, 0], Y: P3 = [0, 1, 0]): void {
    const x = unit(X);
    const z = unit(cross(x, Y));
    const y = cross(z, x);
    const ax = [x, y, z];
    const k = this.k;
    const gs = this.gs * (s.g ?? 1) * k;
    const glow = s.glow ?? 0;
    for (let d = 0; d < 3; d++)
      for (let sg = -1; sg <= 1; sg += 2) {
        const e = (d + 1) % 3;
        const g = (d + 2) % 3;
        const D = ax[d];
        const E = ax[e];
        const G = ax[g];
        const first = this.m.nv;
        for (let q = 0; q < 4; q++) {
          // Round the face: low low, high low, high high, low high.
          const a = q === 1 || q === 2 ? 1 : -1;
          const b = q > 1 ? 1 : -1;
          this.corner(
            c[0] + D[0] * h[d] * sg + E[0] * h[e] * a + G[0] * h[g] * b, c[1] + D[1] * h[d] * sg + E[1] * h[e] * a + G[1] * h[g] * b, c[2] + D[2] * h[d] * sg + E[2] * h[e] * a + G[2] * h[g] * b,
            D[0] * sg, D[1] * sg, D[2] * sg,
            (d === 2 ? h[e] * a * sg : h[g] * b) * k, (d === 2 ? -h[g] * b : d === 1 ? h[e] * a : -h[e] * a) * k,
            this.tint(s.c, (a + 1) / 2, (b + 1) / 2), glow, s.mat, gs, 0.25,
          );
        }
        this.m.tri(first, first + 1, first + 2);
        this.m.tri(first, first + 2, first + 3);
      }
  }

  // ---------------------------------------------------------------- the parts every body has

  /** An arm: shoulder to hand, bent at the elbow, in a sleeve that opens toward the wrist. */
  arm(sh: P3, hand: P3, s: Skin, o: { up?: number; lo?: number; r?: number; cuff?: number; skin?: RGB; hint?: P3; palm?: number } = {}): void {
    const r = o.r ?? 0.065;
    const el = joint(sh, hand, o.up ?? 0.3, o.lo ?? 0.29, o.hint ?? [-0.5, -1, 0.35]);
    const w = mix3(el, hand, 0.86);
    this.tube([sh, mix3(sh, el, 0.5), el, mix3(el, w, 0.55), w], [r * 1.12, r, r * 0.92, r * 0.95 + (o.cuff ?? 0) * 0.5, r * 0.72 + (o.cuff ?? 0)], { fold: 0.1, folds: 5, seg: 10, ...s });
    this.ball(hand, o.palm ?? 0.045, { c: o.skin ?? C.bone, mat: MAT.skin, seg: 7 });
  }

  /** A leg in trousers and a boot. */
  leg(hip: P3, foot: P3, s: Skin, boot: Skin, r = 0.085): void {
    // (No longer than they need to be to stand on: with more, a leg at rest is bent like a heron's.)
    const kn = joint(hip, [foot[0], foot[1] + 0.09, foot[2]], 0.366, 0.366, [1, 0.15, 0]);
    const an: P3 = [foot[0], foot[1] + 0.12, foot[2]];
    this.tube([hip, mix3(hip, kn, 0.55), kn, mix3(kn, an, 0.6), an], [r * 1.15, r * 1.05, r * 0.9, r * 0.8, r * 0.72], { fold: 0.05, folds: 4, seg: 9, ...s });
    this.tube([[foot[0], foot[1] + 0.26, foot[2]], [foot[0], foot[1] + 0.1, foot[2]], [foot[0] + 0.01, foot[1] + 0.02, foot[2]]], [r * 0.98, r * 0.95, r], { seg: 9, ...boot });
    this.ball([foot[0] + 0.08, foot[1] + 0.045, foot[2]], [0.13, 0.05, 0.062], { seg: 7, ...boot });
  }

  /** The foot of someone in a long robe: a boot and the shin above it, all that shows. */
  boot(foot: P3, s: Skin, shin: Skin, r = 0.07): void {
    this.tube([[foot[0] - 0.03, foot[1] + 0.42, foot[2]], [foot[0] - 0.01, foot[1] + 0.24, foot[2]]], [r, r * 0.9], { seg: 9, ...shin });
    this.tube([[foot[0] - 0.01, foot[1] + 0.26, foot[2]], [foot[0], foot[1] + 0.1, foot[2]], [foot[0] + 0.01, foot[1] + 0.02, foot[2]]], [r * 0.98, r * 0.95, r], { seg: 9, ...s });
    this.ball([foot[0] + 0.08, foot[1] + 0.045, foot[2]], [0.13, 0.05, 0.062], { seg: 7, ...s });
  }

  /** A pole, a hilt, a wire: thin and round. */
  rod(pts: P3[], r: number, s: Skin): void {
    this.tube(pts, [r], { seg: 6, g: 0.8, ...s });
  }

  /** A flame: a teardrop that leans and licks, and lights what is near it. */
  flame(p: P3, h: number, t: number, seed: number, reach: number, power = 1, hot: RGB = C.gold, cool: RGB = C.ember): void {
    const a = Math.sin(t * 9.1 + seed * 4) * 0.5 + Math.sin(t * 5.3 + seed) * 0.5;
    // In moving air it lies over the way it is blown, shortens, and gutters: quick and never twice the same.
    const W = Math.max(-1.8, Math.min(2.2, this.air));
    const blown = Math.min(1, Math.abs(W));
    const gut = blown * (0.5 + 0.5 * Math.sin(t * 23 + seed * 7) * Math.sin(t * 13.7 + seed * 3));
    const H = h * (1 + 0.16 * a) * (1 - 0.18 * blown - 0.26 * gut);
    const over = W * h * (0.62 + 0.14 * Math.sin(t * 17 + seed));
    const pts: P3[] = [];
    const r: number[] = [];
    for (let i = 0; i <= 6; i++) {
      const v = i / 6;
      pts.push([p[0] - over * v ** 1.6 + Math.sin(t * 6 + seed + v * 3) * 0.16 * h * v * v + Math.sin(t * 19 - v * 6 + seed) * 0.1 * h * blown * v, p[1] + H * v, p[2] + Math.cos(t * 4.7 + seed + v * 2) * 0.09 * h * v * v]);
      r.push(h * 0.3 * Math.sin(Math.PI * Math.min(1, 0.16 + v * 0.84)) * (1 - v * 0.35) * (1 - 0.18 * gut) + 0.002);
    }
    this.tube(pts, r, { c: (_u, v) => mixc(mul(hot, 2.4), mul(cool, 1.7), v), mat: MAT.wax, glow: 1.4 * power, seg: 8, g: 0.8, rim: 0 });
    this.light([p[0] - over * 0.4, p[1] + H * 0.4, p[2] + 0.05], reach * (1 + 0.05 * a), mul(mixc(hot, cool, 0.35 + 0.25 * gut), 2.2 * power * (1 + 0.1 * a) * (1 - 0.42 * gut)));
  }
}

// ---------------------------------------------------------------- poses

export type LitPose = 'idle' | 'guard' | 'windup' | 'strike' | 'cast' | 'walk' | 'fallen';

/**
 * Where a body puts itself: [lean forward, drop, twist, front foot, back foot, near hand f y s, far hand f y s, nod, weapon turn].
 * near is the hand on our side.
 */
export type PoseRow = number[];
export const POSE = { lean: 0, drop: 1, twist: 2, ff: 3, bf: 4, nf: 5, ny: 6, ns: 7, af: 8, ay: 9, as: 10, nod: 11, wt: 12 } as const;

const ease = (k: number): number => k * k * (3 - 2 * k);

/**
 * How a body moves between poses: every number of its pose is on a spring. A blow is a stiff, loose spring that
 * goes past and comes back; settling is a soft, heavy one. A pose changed half way through another simply bends
 * the motion, so nothing ever jumps. Kept per person between frames.
 */
export interface Rig {
  row: number[] | null;
  vel: number[];
  /** Stepping into a blow, along the way they face (metres), and how fast. */
  root: number;
  rootV: number;
  /** Driven back by a blow: metres at head height, and its speed. */
  knock: number;
  knockV: number;
  /** Walking: 0 still to 1 in stride, and where in the stride, in turns of the leg. */
  going: number;
  phase: number;
  /** Which way they face, 0 right to 1 left, on its way round. */
  face: number;
  /** Down, 0 to 1. */
  lay: number;
  x: number;
  seen: number;
  /** How far a ward, and a hush, have come on. */
  ward: number;
  hush: number;
  /** How far out of the lantern's light it is (-1: not been looked at yet). */
  dim: number;
  /** Clocks that run at whatever rate is asked of them just now. */
  clocks: number[];
}
export const newRig = (): Rig => ({ row: null, vel: [], root: 0, rootV: 0, knock: 0, knockV: 0, going: 0, phase: 0, face: -1, lay: 0, x: 0, seen: -99, ward: 0, hush: 0, dim: -1, clocks: [] });

/** [how quick, how loose] for each pose being gone to. */
const SPRING: Record<LitPose, [number, number]> = { idle: [10, 0.82], guard: [17, 0.72], windup: [13, 0.86], strike: [34, 0.56], cast: [12, 0.78], walk: [12, 0.9], fallen: [8, 1] };

/** One step of a spring from v (moving at d) to `to`: the exact answer for a spring, so a slow frame can't blow it up. */
export function spring(v: number, d: number, to: number, w: number, z: number, dt: number): [number, number] {
  const x = v - to;
  const wd = w * Math.sqrt(Math.max(1e-6, 1 - z * z));
  const e = Math.exp(-z * w * dt);
  const c = Math.cos(wd * dt);
  const s = Math.sin(wd * dt);
  const b = (d + z * w * x) / wd;
  const nx = e * (x * c + b * s);
  return [to + nx, -z * w * nx + e * (-x * wd * s + b * wd * c)];
}

/** Whoever is being drawn now, for posed() to move. */
export const moving: { rig: Rig | null; dt: number; t: number; seed: number } = { rig: null, dt: 0, t: 0, seed: 0 };

/**
 * How far on something that swings has got, when how fast it swings can change: wound on a little every frame. (Time
 * multiplied by a speed leaps the moment the speed does.)
 */
export function wound(i: number, rate: number, a: { t: number; seed: number }): number {
  const rig = moving.rig;
  if (!rig) return a.t * rate;
  return (rig.clocks[i] = (rig.clocks[i] ?? a.seed * 3) + rate * moving.dt);
}

/**
 * Something hung from a hand or a hook, as an angle from straight down (toward the front of whoever holds it): it lags
 * when they start, runs on when they stop, and leans off the wind. `len` is how far down it hangs.
 */
export function pendulum(i: number, g: Fig, p: P3, a: { t: number; wind: number; seed: number }, len: number): number {
  const rig = moving.rig;
  const idle = Math.sin(a.t * 2.1 + a.seed) * 0.05;
  if (!rig) return idle - a.wind * 0.2;
  // Where the hook is in the world, in their own metres, the way they face.
  const hook = (g.out(p)[0] / g.k) * g.face;
  const at = 8 + i * 3;
  const c = rig.clocks;
  if (c[at] === undefined || Math.abs(c[at] - hook) > 0.8) {
    c[at] = hook;
    c[at + 1] = 0;
  }
  const w = Math.sqrt(9.8 / Math.max(0.12, len));
  [c[at], c[at + 1]] = spring(c[at], c[at + 1], hook - a.wind * len * 0.42, w, 0.13, moving.dt);
  return Math.max(-1.1, Math.min(1.1, Math.atan2(c[at] - hook, len) + idle));
}

export function posed(table: Partial<Record<LitPose, PoseRow>> & { idle: PoseRow }, pose: LitPose, from: LitPose | null, k: number): PoseRow {
  const to = table[pose] ?? table.idle;
  const rig = moving.rig;
  if (rig) {
    if (!rig.row || rig.row.length !== to.length) {
      rig.row = to.slice();
      rig.vel = to.map(() => 0);
    } else if (moving.dt > 0) {
      const [w, z] = SPRING[pose] ?? SPRING.idle;
      for (let i = 0; i < to.length; i++) {
        // The weapon follows the hand a breath late and swings wider.
        const late = i === POSE.wt ? 0.86 : i === POSE.nod ? 0.7 : 1;
        const r = spring(rig.row[i], rig.vel[i], to[i], w * late, i === POSE.wt ? z * 0.9 : z, moving.dt);
        rig.row[i] = r[0];
        rig.vel[i] = r[1];
      }
    }
    const out = rig.row.slice();
    if (out.length > POSE.wt && rig.going < 0.95) {
      // Nobody stands like a post: the weight goes from one foot to the other, the shoulders and the hands with it.
      const q = (pose === 'idle' ? 1 : 0.35) * (1 - rig.going);
      const a = moving.t * 0.62 + moving.seed;
      const b = moving.t * 0.97 + moving.seed * 1.7;
      out[POSE.lean] += Math.sin(a) * 0.013 * q;
      out[POSE.twist] += Math.sin(b * 0.7) * 0.07 * q;
      out[POSE.ny] += Math.sin(b + 0.6) * 0.012 * q;
      out[POSE.nf] += Math.sin(a + 0.9) * 0.010 * q;
      out[POSE.ay] += Math.sin(b + 1.4) * 0.011 * q;
      out[POSE.nod] += Math.sin(a * 0.8 + 2) * 0.010 * q;
      out[POSE.wt] += Math.sin(b + 1.1) * 1.3 * q;
    }
    return out;
  }
  if (!from || k >= 1) return to.slice();
  const a = table[from] ?? table.idle;
  const e = ease(Math.max(0, k));
  return to.map((v, i) => a[i] + (v - a[i]) * e);
}

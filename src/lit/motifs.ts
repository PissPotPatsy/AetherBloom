// The shape of each kind of move, in light. looks.ts says what a move is (jaws, a tide, a cloth drawn over) and in
// which inks; fx.ts lays it down in cells for the print. Here the same move is one drawn thing with a line to it: it
// swells, goes where it is going along a curve, and dies away. Letters ride on the light, because everything in this
// world is written. Times match fx.ts: a move sets off at 0 and is there at 0.6; `land` starts when it arrives.

import type { MoveAct } from '../fx';
import { INK } from '../render';
import { mixc, mul } from './body';
import type { LitGL, RGB } from './gl';

const CW = 6;
const CH = 9;
const TAU = Math.PI * 2;
const c01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number): number => {
  const k = c01(v);
  return k * k * (3 - 2 * k);
};
const out3 = (v: number): number => 1 - (1 - c01(v)) ** 3;
const in2 = (v: number): number => c01(v) ** 2;
/** Up over `a` seconds, held, and down over the last `b` of `life`. */
const env = (t: number, a: number, life: number, b: number): number => smooth(t / a) * smooth((life - t) / b);
const frac = (x: number): number => x - Math.floor(x);
const rnd = (i: number, s: number): number => frac(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);
type P2 = [number, number];

export class Pen {
  constructor(
    readonly gl: LitGL,
    private readonly hot: (ink: number, k?: number) => RGB,
    private readonly light: (x: number, y: number, ink: number, k: number) => void,
    private readonly wave: (x: number, r: number, k: number) => void,
  ) {}

  /** A stroke along a curve from `a` to `b` of its way, `wide` px at each point, with a white-hot heart. */
  private ribbon(f: (k: number) => P2, a: number, b: number, wide: (k: number) => number, col: RGB, bright: (k: number) => number, n = 20, ch = '', heart = 0.55): void {
    if (b - a < 0.002) return;
    const gl = this.gl;
    let p = f(a);
    const white = this.hot(INK.paper);
    for (let i = 1; i <= n; i++) {
      const k = a + ((b - a) * i) / n;
      const q = f(k);
      const m = k - (b - a) / n / 2;
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const t = Math.atan2(q[1] - p[1], q[0] - p[0]);
      const v = bright(m);
      const w = wide(m);
      if (v > 0.01 && w > 0.2 && L > 0.05) {
        const x = (p[0] + q[0]) / 2;
        const y = (p[1] + q[1]) / 2;
        gl.streak(x, y, L * 1.9 + w * 0.3, w * 2.3, t, mul(col, 0.2 * v));
        gl.streak(x, y, L * 1.7, w * 0.72, t, mul(mixc(col, white, heart * 0.4), 0.3 * v));
        if (ch && i % 2 === 0) gl.letter(x, y, Math.min(16, 9.5 + w * 0.5), ch, mul(col, 0.85 * v), '-=_~>'.includes(ch) ? t : 0);
      }
      p = q;
    }
  }

  /** Everything on its way or landing. A cut that takes the whole line is one cut, and a burst among them one burst, however many it lands on. */
  all(acts: MoveAct[]): void {
    const swept = acts.filter((a) => a.phase === 'land' && (a.lk.m === 'sweep' || a.lk.m === 'nova'));
    for (const a of acts) {
      const same = a.phase === 'land' && (a.lk.m === 'sweep' || a.lk.m === 'nova') ? swept.filter((b) => b.lk === a.lk && Math.abs(b.age - a.age) < 0.12) : [a];
      if (same[0] !== a) continue;
      if (same.length < 2) this.draw(a);
      else {
        const xs = same.map((b) => b.x);
        const lo = Math.min(...xs);
        const hi = Math.max(...xs);
        this.draw({ ...a, x: (lo + hi) / 2, y: same.reduce((n, b) => n + b.y, 0) / same.length }, (hi - lo) / 2);
      }
    }
  }

  /** `reach`: how much further to either side it goes, in cells. */
  draw(a: MoveAct, reach = 0): void {
    const { lk, dir, seed } = a;
    const gl = this.gl;
    const t = a.age;
    const big = lk.big ? 1.45 : 1;
    const c = this.hot(lk.ink, 0.62);
    const c2 = this.hot(lk.ink2 ?? INK.paper, 0.62);
    const ch = lk.ch ?? '*';
    const x = (a.x + 0.5) * CW;
    const y = (a.y + 0.5) * CH;
    const foot = (a.feet + 0.5) * CH;
    const fx = (a.fx + 0.5) * CW;
    const fy = (a.fy + 0.5) * CH;
    const R = 46 * big;
    const lit = (k: number, lx = a.x, ly = a.y): void => this.light(lx, ly, lk.ink, k);
    /** Letters on a ring, lying along it. */
    const circle = (cx: number, cy: number, rx: number, ry: number, k: number, col: RGB, turn: number, n: number, g = ch, size = 11): void => {
      if (k <= 0.01) return;
      for (let i = 0; i < n; i++) {
        const q = (i / n) * TAU + turn;
        gl.letter(cx + Math.cos(q) * rx, cy + Math.sin(q) * ry, size, g, mul(col, k), 0);
      }
    };

    if (a.phase === 'go') {
      switch (lk.m) {
        case 'jaws': {
          // Wide open over them, and closing.
          const k = c01((t - 0.36) / 0.24);
          if (k <= 0 || t > 0.62) return;
          const gap = 74 * (1 - in2(k)) * big;
          this.jaw(x, y, gap, R, c, c2, smooth(k * 3), ch);
          return;
        }
        case 'slam': {
          const k = c01((t - 0.36) / 0.24);
          if (k <= 0 || t > 0.62) return;
          const w = 42 * big;
          const yy = y - 190 * (1 - in2(k));
          gl.streak(x, yy - 60, 130, w * 2, Math.PI / 2, mul(c, 0.3 * k));
          gl.streak(x, yy, w * 2.3, 24, 0, mul(c, 0.9 * k));
          gl.streak(x, yy + 7, w * 2, 8, 0, mul(c2, 0.95 * k));
          for (let r = 0; r < 3; r++) for (let i = -5; i <= 5; i++) gl.letter(x + (i / 5) * w, yy - r * 9, 13, r ? ch : '=', mul(r ? c : c2, k), 0);
          return;
        }
        case 'grip': {
          // Three tendrils feel their way across, the root thick and the tip thin, and take hold together.
          const e = smooth((t - 0.05) / 0.5);
          const f = smooth((0.78 - t) / 0.2);
          for (let j = 0; j < 3; j++)
            this.ribbon((k) => [fx + (x - fx) * k, fy - 14 + (y - fy + 14) * k + Math.sin(k * 9 + j * 2.1 - t * 5) * (17 + j * 5) * (1 - k * 0.6) * Math.min(1, k * 5) + (j - 1) * 7], 0, e, (k) => 7.5 * (1 - 0.7 * k), j === 1 ? c2 : c, () => 0.62 * f, 30, j === 1 ? '~' : ch, 0.25);
          lit(0.35 * f * e, a.fx + (a.x - a.fx) * e);
          return;
        }
        case 'gust': {
          // Long lines of wind, bending as they go, across the whole field.
          for (let i = 0; i < 13; i++) {
            const d = rnd(i, seed) * 0.3;
            const e = (t - d) / 0.62;
            if (e <= 0 || e >= 1.3) continue;
            const yy = y - 95 + rnd(i, seed + 1) * 165;
            const span = x - fx + dir * 170;
            this.ribbon((k) => [fx + span * k, yy + Math.sin(k * 7 + i + t * 3) * (6 + 7 * rnd(i, 3))], c01(e - 0.34), c01(e), (k) => 3.4 * Math.sin(Math.PI * c01((k - (e - 0.34)) / 0.34)), i % 4 ? c : c2, () => 0.75, 16, i % 3 ? '' : ch, 0.35);
          }
          lit(0.3 * env(t, 0.1, 0.9, 0.3), a.fx + (a.x - a.fx) * c01(t / 0.6));
          return;
        }
        case 'spray': {
          // A breath: a cone that opens as it goes, thick with it.
          const e = c01((t - 0.05) / 0.46);
          const f = smooth((0.8 - t) / 0.28);
          if (e <= 0) return;
          for (let i = 0; i < 26; i++) {
            const k = e * frac(rnd(i, seed) + t * 1.6);
            const w = 8 + 46 * k;
            const yy = fy - 16 + (y - fy + 16) * k + (rnd(i, seed + 2) - 0.5) * w * 1.7;
            gl.disc(fx + (x - fx) * k, yy, 18 + 44 * k, mul(i % 4 ? c : c2, 0.17 * f * (1 - k * 0.45)));
          }
          lit(0.6 * f * e, a.fx + (a.x - a.fx) * e * 0.8);
          return;
        }
        case 'steal': {
          const e = out3((t - 0.1) / 0.4);
          const f = smooth((0.7 - t) / 0.15);
          this.ribbon((k) => [fx + (x - fx) * k, fy + (y - fy) * k - Math.sin(k * Math.PI) * 16], c01(e - 0.4), e, (k) => 6 * c01((k - e + 0.4) / 0.4), c, () => 0.8 * f, 16, '=');
          return;
        }
        default: {
          // Gathering: light drawn in to whoever is making it, and held there.
          if (['rake', 'thrust', 'sweep', 'stamp', 'lash', 'song', 'script', 'pages', 'hail'].includes(lk.m)) return;
          const k = env(t, 0.42, 0.66, 0.12);
          gl.disc(fx, fy - 14, 30 + 26 * k, mul(c, 0.55 * k));
          for (let i = 0; i < 3; i++) {
            const e = frac(t * 1.7 + i / 3);
            circle(fx, fy - 14, 52 * (1 - e), 40 * (1 - e), k * Math.sin(Math.PI * e) * 0.8, i % 2 ? c2 : c, t * 2.4 + i, 11, i % 2 ? '.' : ch, 9);
          }
          lit(0.7 * k, a.fx, a.fy - 2);
        }
      }
      return;
    }

    // ---------------------------------------------------------------- arriving
    switch (lk.m) {
      case 'jaws': {
        const f = smooth((0.3 - t) / 0.24);
        if (f <= 0) return;
        this.jaw(x, y, 3 + t * 20, R, c, c2, f, ch);
        gl.streak(x, y, R * 2.6 * out3(t / 0.1), 7 * f, 0, mul(c2, f));
        lit(0.8 * f);
        return;
      }
      case 'rake': {
        // Cuts, one after another: each a crescent that opens from one end and closes from the same.
        const n = lk.big ? 5 : 3;
        const flat = ch === '-' || ch === '_';
        const lean = ch === '\\' ? -1 : ch === '|' ? 0 : 1;
        for (let i = 0; i < n; i++) {
          const q = t - i * 0.06;
          if (q < 0 || q > 0.34) continue;
          const head = out3(q / 0.09);
          const end = smooth((q - 0.1) / 0.24);
          const ox = flat ? 0 : (i - (n - 1) / 2) * 15 * dir;
          const oy = flat ? (i - (n - 1) / 2) * 16 : 0;
          const L = 47 * big;
          const g = (k: number): P2 => {
            const u = k * 2 - 1;
            const bow = (1 - u * u) * 13 * dir;
            return flat ? [x + ox + u * L * dir, y + oy + bow * dir * 0.6] : [x + ox - lean * u * L * 0.55 + bow, y + oy + u * L];
          };
          this.ribbon(g, end * 0.96, head, (k) => 8.5 * Math.sin(Math.PI * k) ** 0.75 * (1 - end * 0.5), i % 2 ? c2 : c, () => 1.15 * (1 - end * 0.6), 18, '', 0.75);
        }
        lit(0.75 * env(t, 0.04, 0.4, 0.3));
        return;
      }
      case 'slam': {
        const f = smooth((0.42 - t) / 0.36);
        const w = 44 * big;
        gl.streak(x, y + 8 * out3(t / 0.1), w * (2.3 + 1.6 * out3(t / 0.14)), 26 * f, 0, mul(c, 0.9 * f));
        gl.streak(x, y + 10 * out3(t / 0.1), w * 2.6, 7 * f, 0, mul(c2, f));
        // Dust thrown up both ways, low.
        for (let i = 0; i < 12; i++) {
          const s = i % 2 ? 1 : -1;
          const e = out3(t / (0.5 + rnd(i, seed) * 0.3));
          gl.disc(x + s * (12 + 78 * e * (0.4 + rnd(i, 2))), foot - 14 * e * rnd(i, 4) - 3, 20 + 34 * e, mul(this.hot(INK.dust), 0.14 * smooth((0.75 - t) / 0.6)));
        }
        this.wave(x, 20 + 95 * out3(t / 0.45), f);
        lit(0.7 * f);
        return;
      }
      case 'grip': {
        // Coils drawn tight round them, each turn behind and before.
        const k = smooth(t / 0.16);
        const f = smooth((0.62 - t) / 0.25);
        for (let j = 0; j < 3; j++) {
          const rx = (56 - j * 4) * (1.25 - 0.62 * k);
          const oy = (j - 1) * 26;
          this.ribbon((u) => [x + Math.cos(u * TAU * 1.25 + j * 2 + t * 3) * rx, y + oy + Math.sin(u * TAU * 1.25 + j * 2 + t * 3) * 11 + (u - 0.5) * 14], 0, smooth(t / 0.12), (u) => 5.5 * (0.5 + 0.5 * Math.sin(Math.PI * u)), j === 1 ? c2 : c, (u) => f * (0.5 + 0.5 * Math.max(0, Math.sin(u * TAU * 1.25 + j * 2 + t * 3))), 26, j === 1 ? '~' : ch, 0.3);
        }
        lit(0.5 * f);
        return;
      }
      case 'song': {
        const n = lk.big ? 5 : 4;
        for (let r = 0; r < n; r++) {
          const q = (t - r * 0.09) / 0.62;
          if (q <= 0 || q >= 1) continue;
          const f = Math.sin(Math.PI * q) ** 0.8;
          const rr = (12 + 84 * out3(q)) * big;
          gl.ring(x, y, rr * 2.2, rr * 1.75, mul(r % 2 ? c2 : c, 0.42 * f));
          circle(x, y, rr, rr * 0.78, 0.85 * f, r % 2 ? c2 : c, r * 0.4 + t * 0.7, 18, r % 2 ? '~' : ch, 11);
        }
        lit(0.6 * env(t, 0.08, 0.8, 0.5));
        return;
      }
      case 'script': {
        // The line struck through: the pen crosses once, hard, and the ink bleeds.
        const q = t - 0.32;
        if (q < 0 || q > 0.6) return;
        const f = smooth((0.6 - q) / 0.4);
        this.ribbon((k) => [x + (k - 0.5) * 100 * big, y + Math.sin(k * 5 + seed) * 2.5 - (k - 0.5) * 7], 0, out3(q / 0.1), (k) => 5.5 * (0.6 + 0.5 * Math.sin(k * 9 + seed)), c2, () => f, 20, '', 0.4);
        lit(0.5 * f);
        return;
      }
      case 'spray': {
        const f = smooth(t / 0.08) * smooth((1.0 - t) / 0.8);
        for (let i = 0; i < 14; i++) {
          const q = rnd(i, seed) * TAU;
          const e = 0.4 + out3(t / 0.9);
          gl.disc(x + Math.cos(q) * 34 * rnd(i, 5) * e, y + Math.sin(q) * 36 * rnd(i, 6) * e - t * 14, 34 + 30 * t, mul(i % 3 ? c : c2, 0.15 * f));
        }
        lit(0.6 * f);
        return;
      }
      case 'drain': {
        // Drawn out of them in a long skein, back to whoever is taking it, thinning as it goes.
        const e = smooth(t / 0.55);
        const f = smooth((0.95 - t) / 0.3);
        for (let j = 0; j < 3; j++) {
          const tail = smooth((t - 0.38) / 0.5);
          this.ribbon((k) => [x + (fx - x) * k, y + (fy - y) * k + Math.sin(k * 10 + j * 2.1 + t * 7) * 15 * Math.sin(Math.PI * k) - Math.sin(Math.PI * k) * 22], tail, e, (k) => 6 * (1 - 0.6 * k), j ? c : c2, () => 0.6 * f, 28, j === 1 ? ch : '', 0.35);
        }
        gl.disc(x, y, 70 * (1 - 0.6 * smooth(t / 0.5)), mul(c, 0.4 * smooth((0.55 - t) / 0.4)));
        gl.disc(fx, fy - 8, 26 + 34 * e, mul(c2, 0.45 * e * f));
        lit(0.6 * f * e, a.fx, a.fy);
        return;
      }
      case 'prism': {
        // One white line in, and every colour out of it.
        const f = smooth((0.75 - t) / 0.5);
        const inks = [INK.rose, INK.ember, INK.gold, INK.sage, INK.teal, INK.frost, INK.lilac];
        this.ribbon((k) => [fx + (x - fx) * k, fy - 12 + (y - fy + 12) * k], smooth((t - 0.1) / 0.3), out3(t / 0.08), () => 4.5, this.hot(INK.paper), () => 0.9 * f, 14, '', 0.9);
        inks.forEach((ink, i) => {
          const q = (i / 6 - 0.5) * 1.5;
          const e = out3((t - 0.05) / 0.22);
          const L = 118 * big;
          this.ribbon((k) => [x + dir * Math.cos(q) * L * k, y + Math.sin(q) * L * 0.8 * k], smooth((t - 0.32) / 0.4), e, (k) => 2.5 + 8 * k, this.hot(ink), (k) => 0.95 * f * (1 - 0.6 * k), 12, i % 2 ? ch : '', 0.2);
        });
        gl.disc(x, y, 50, mul(this.hot(INK.paper), 0.9 * smooth((0.3 - t) / 0.25)));
        lit(0.9 * f);
        return;
      }
      case 'sweep': {
        // One long low crescent through the lot of them.
        const head = out3(t / 0.2);
        const end = smooth((t - 0.12) / 0.32);
        const W = 96 + reach * CW;
        const g = (k: number): P2 => [x - dir * W + dir * 2 * W * k, y + 34 - Math.sin(k * Math.PI) * (40 + reach * 0.9)];
        this.ribbon(g, end * 0.97, head, (k) => 14 * big * Math.sin(Math.PI * k) ** 0.7 * (1 - 0.5 * end), c, () => 1.35 * (1 - end * 0.5), 30 + Math.round(reach / 2), ch, 0.9);
        lit(0.8 * (1 - end), a.x + dir * (W / CW) * (head * 2 - 1));
        return;
      }
      case 'thrust': {
        const head = out3(t / 0.07);
        const end = smooth((t - 0.1) / 0.24);
        const x1 = fx + dir * 20;
        const x2 = x + dir * 74 * big;
        this.ribbon((k) => [x1 + (x2 - x1) * k, fy + (y - fy) * Math.min(1, k * 1.15)], end, head, (k) => 8 * big * (0.35 + 0.65 * k) * (1 - 0.6 * end), c, () => 1.1 * (1 - end * 0.5), 22, ch, 0.8);
        if (end < 1) gl.letter(x2, y, 18, dir > 0 ? '>' : '<', mul(c2, 1 - end), 0);
        gl.ring(x + dir * 10, y, 26 + 90 * out3(t / 0.3), (40 + 110 * out3(t / 0.3)) * 0.8, mul(c2, 0.55 * smooth((0.32 - t) / 0.3)));
        lit(0.9 * (1 - end));
        return;
      }
      case 'sink': {
        // A weight coming down on them, slow, and the ring of it closing on the ground.
        const f = env(t, 0.15, 1.15, 0.4);
        const yy = y - 92 + 74 * smooth(t / 0.6);
        gl.disc(x, yy, 74 * big, mul(c, 0.4 * f));
        gl.streak(x, yy, 104 * big, 15, 0, mul(c, 0.55 * f));
        for (let i = 0; i < 9; i++) {
          const q = (i - 4) / 4;
          this.ribbon((k) => [x + q * 46 + Math.sin(k * 5 + i + t * 2) * 3, yy + 6 + k * (52 - 20 * q * q)], 0, smooth(t / 0.35), (k) => 5.5 * (1 - k), i % 3 ? c : c2, (k) => 0.55 * f * (1 - k * 0.6), 8, '', 0.1);
        }
        const rr = 74 * (1.25 - 0.75 * smooth(t / 0.7));
        gl.ring(x, foot, rr * 2, rr * 0.5, mul(c, 0.6 * f));
        gl.letter(x, y - 74, 20, ch, mul(c2, smooth((t - 0.25) / 0.2) * smooth((1.15 - t) / 0.3)), 0);
        lit(0.45 * f);
        return;
      }
      case 'flare': {
        // A column of light, let down and lifted away again.
        const grow = out3(t / 0.12);
        const f = smooth((0.62 - t) / 0.42);
        const w = (lk.big ? 62 : 40) * (0.35 + 0.65 * grow) * (0.4 + 0.6 * f);
        const h = foot - 24;
        gl.streak(x, 24 + h / 2, h * 1.35, w * 2.1, Math.PI / 2, mul(c, 0.34 * f));
        gl.streak(x, 24 + h / 2, h * 1.3, w * 0.8, Math.PI / 2, mul(c, 0.55 * f));
        gl.streak(x, 24 + h / 2, h * 1.25, w * 0.26, Math.PI / 2, mul(c2, 0.9 * f));
        for (let i = 0; i < 26; i++) {
          const k = frac(rnd(i, seed) - t * (0.7 + rnd(i, 2)));
          gl.letter(x + (rnd(i, 4) - 0.5) * w * 1.3, 24 + h * (1 - k), 10, i % 3 ? ch : ':', mul(i % 4 ? c : c2, 0.7 * f * Math.sin(Math.PI * k)), 0);
        }
        gl.streak(x, foot, w * 3.4, 20, 0, mul(c, 0.7 * f));
        this.wave(x, 20 + 70 * grow, 0.7 * f);
        lit(1.2 * f);
        return;
      }
      case 'call': {
        // A sign written on the ground, turning, and what answers coming up out of it.
        const f = env(t, 0.25, 1.3, 0.4);
        const cx = fx;
        for (const [r, s, g] of [[62, 1, ch], [42, -1.4, '-'], [22, 2, '.']] as Array<[number, number, string]>) circle(cx, foot, r * out3(t / 0.35), r * 0.24 * out3(t / 0.35), f * 0.95, g === '-' ? c2 : c, t * s, Math.round(r / 2.6), g, 10);
        gl.ring(cx, foot, 138, 34, mul(c, 0.4 * f));
        for (let i = 0; i < 16; i++) {
          const k = frac(rnd(i, seed) + t * (0.5 + rnd(i, 3) * 0.5));
          const xx = cx + (rnd(i, 5) - 0.5) * 96;
          gl.streak(xx, foot - k * 88, 26, 3.2, Math.PI / 2, mul(i % 3 ? c : c2, 0.8 * f * Math.sin(Math.PI * k) * smooth((t - 0.2) / 0.3)));
        }
        lit(0.8 * f, a.fx, a.feet - 5);
        return;
      }
      case 'shell': {
        // Plates come in from every side, lock, ring once, and hold.
        const k = out3(t / 0.24);
        const f = smooth((1.05 - t) / 0.5);
        const n = 16;
        for (let i = 0; i < n; i++) {
          const q = (i / n) * TAU + 0.2 * (1 - k);
          const r = 1 + 0.75 * (1 - k);
          const px = x + Math.cos(q) * 48 * r;
          const py = y + Math.sin(q) * 60 * r;
          const v = f * k;
          const glint = Math.exp(-(((frac(i / n - t * 1.1 + 0.3) - 0.5) * 9) ** 2));
          gl.streak(px, py, 24, 7, q + Math.PI / 2, mul(mixc(c, c2, glint), (0.5 + 0.9 * glint) * v));
          gl.letter(px, py, 13, ch, mul(i % 3 ? c : c2, v * (0.7 + 0.6 * glint)), 0);
        }
        gl.ring(x, y, 112, 140, mul(c2, 0.9 * Math.exp(-(((t - 0.25) * 11) ** 2))));
        lit(0.5 * f * k);
        return;
      }
      case 'smoulder': {
        // It catches at the hem and climbs: tongues that lean, split and go to nothing.
        const f = env(t, 0.18, 1.35, 0.55);
        for (let i = 0; i < 11; i++) {
          const q = (i - 5) / 5;
          const h = (34 + 40 * rnd(i, seed)) * big * (0.75 + 0.25 * Math.sin(t * 13 + i * 2)) * f * (1.1 - 0.5 * q * q);
          this.ribbon((k) => [x + q * 34 + Math.sin(k * 4 - t * 9 + i) * 8 * k, foot - 6 - k * h], 0, 1, (k) => 10 * (1 - k) ** 0.8, i % 3 ? c : c2, (k) => 1.25 * f * (1 - 0.55 * k), 9, i % 2 ? ch : '', 0.35);
        }
        lit(0.95 * f * (0.9 + 0.1 * Math.sin(t * 17)), a.x, a.feet - 5);
        return;
      }
      case 'gust': {
        const f = smooth((0.5 - t) / 0.3);
        for (let i = 0; i < 7; i++) {
          const e = (t - i * 0.02) / 0.4;
          if (e <= 0 || e > 1.4) continue;
          const oy = (i - 3) * 17;
          this.ribbon((k) => [x - dir * 92 + dir * 200 * k, y + oy - Math.exp(-(((k - 0.46) * 5) ** 2)) * (oy > 0 ? -13 : 13)], c01(e - 0.45), c01(e), (k) => 4 * Math.sin(Math.PI * c01((k - e + 0.45) / 0.45)), i % 3 ? c : c2, () => 0.85 * f, 14, i % 2 ? ch : '', 0.4);
        }
        return;
      }
      case 'steal': {
        // Back the way it came, with something bright in it.
        const e = smooth(t / 0.45);
        const f = smooth((0.65 - t) / 0.2);
        const p = (k: number): P2 => [x + (fx - x) * k, y - 8 + (fy - y + 8) * k - Math.sin(k * Math.PI) * 30];
        this.ribbon(p, c01(e - 0.35), e, (k) => 6 * c01((k - e + 0.35) / 0.35), c, () => 0.75 * f, 14);
        const q = p(e);
        gl.disc(q[0], q[1], 30, mul(c2, 0.8 * f));
        gl.letter(q[0], q[1], 16, '@', mul(c2, f), t * 6);
        lit(0.6 * f, a.x + (a.fx - a.x) * e);
        return;
      }
      case 'lash': {
        // The curl runs down it, and the crack is at the end.
        const e = c01(t / 0.15);
        const f = smooth((0.42 - t) / 0.24);
        const loop = e * 1.1;
        this.ribbon((k) => [fx + (x - fx) * k, fy + (y - fy) * k - Math.sin(k * Math.PI) * 48 * (1 - 0.75 * e) - Math.exp(-(((k - loop) * 7) ** 2)) * 30], 0, 0.35 + 0.65 * e, (k) => 5.5 * (1 - 0.7 * k), c, () => 0.95 * f, 32, ch, 0.4);
        const q = t - 0.13;
        if (q > 0) {
          const g = smooth((0.24 - q) / 0.22);
          gl.disc(x, y, 60, mul(c2, 0.9 * g));
          for (let i = 0; i < 8; i++) gl.streak(x + Math.cos(i * 0.785 + seed) * 34 * out3(q / 0.12), y + Math.sin(i * 0.785 + seed) * 30 * out3(q / 0.12), 32 * g, 4, i * 0.785 + seed, mul(c2, g));
          lit(1.1 * g);
        }
        return;
      }
      case 'mend': {
        // Two threads of light wind up round them, and close over their head.
        const f = env(t, 0.2, 1.4, 0.5);
        const head = smooth(t / 0.75);
        const tail = smooth((t - 0.5) / 0.8);
        for (let j = 0; j < 2; j++)
          this.ribbon((k) => [x + Math.cos(k * TAU * 1.6 + j * Math.PI + t * 1.6) * 34 * (1 - 0.35 * k), foot - 4 - k * 122 + Math.sin(k * TAU * 1.6 + j * Math.PI + t * 1.6) * 7], tail, head, (k) => 5 * Math.sin(Math.PI * c01((k - tail) / Math.max(0.05, head - tail))) ** 0.6, j ? c2 : c, (k) => f * (0.55 + 0.45 * Math.sin(k * TAU * 1.6 + j * Math.PI + t * 1.6)), 30, '', 0.35);
        gl.ring(x, foot, 60 + 70 * out3(t / 0.7), 15 + 17 * out3(t / 0.7), mul(c, 0.6 * smooth((0.8 - t) / 0.6)));
        gl.disc(x, y, 110, mul(c, 0.17 * f));
        lit(0.7 * f);
        return;
      }
      case 'rally': {
        const f = env(t, 0.1, 0.95, 0.4);
        for (let q = -1; q <= 1; q++) {
          const d = Math.abs(q) * 0.06;
          const e = out3((t - d) / 0.4);
          const tail = smooth((t - d - 0.25) / 0.6);
          const xx = x + q * 23;
          const g = q === 0 ? c2 : c;
          this.ribbon((k) => [xx, foot - k * (128 - Math.abs(q) * 22)], tail, e, (k) => 6.5 * (1 - 0.5 * k), g, () => 0.8 * f, 12);
          if (tail < 1) gl.letter(xx, foot - e * (128 - Math.abs(q) * 22), 20, ch, mul(g, f), 0);
        }
        gl.streak(x, foot, 110, 13, 0, mul(c, 0.6 * f));
        lit(0.7 * f);
        return;
      }
      case 'hail':
        lit(0.6 * env(t, 0.03, 0.5, 0.35));
        gl.streak(x, foot, 100, 12, 0, mul(c, 0.5 * env(t, 0.03, 0.5, 0.35)));
        return;
      case 'bloom': {
        // Stems up out of the ground, leaning out, and a flower opened on each.
        const f = smooth((1.4 - t) / 0.5);
        const n = lk.big ? 9 : 7;
        for (let i = 0; i < n; i++) {
          const q = (i / (n - 1)) * 2 - 1;
          const d = Math.abs(q) * 0.09;
          const e = out3((t - d) / 0.42);
          const h = (76 - 26 * Math.abs(q)) * big;
          const tip = (k: number): P2 => [x + q * (26 + 26 * k * k) + Math.sin(t * 2.2 + i) * 3 * k, foot - k * h];
          this.ribbon(tip, 0, e, (k) => 4.4 * (1 - 0.55 * k), c, () => 0.6 * f, 12, '', 0.12);
          const o = smooth((t - d - 0.28) / 0.3);
          if (o > 0) {
            const p = tip(1);
            for (let j = 0; j < 6; j++) {
              const u = (j / 6) * TAU + i + t * 0.4;
              gl.streak(p[0] + Math.cos(u) * 7 * o, p[1] + Math.sin(u) * 6 * o, 14 * o, 6.5 * o, u, mul(c2, 0.72 * f));
            }
            gl.letter(p[0], p[1], 13 * o, ch, mul(c2, f), 0);
          }
        }
        lit(0.65 * f * smooth(t / 0.3), a.x, a.feet - 5);
        return;
      }
      case 'shock': {
        // Out of the sky, or from the last one struck: it finds its way, burns white, flickers and is gone.
        const f = smooth((0.42 - t) / 0.34) * (0.7 + 0.3 * Math.cos(t * 44));
        const n = 12;
        const grow = c01(t / 0.05);
        const p = (i: number): P2 => [x + (i === n ? 0 : (rnd(i, seed) - 0.5) * 40 * (1 - (i / n) * 0.5)), 22 + (y + 14 - 22) * (i / n)];
        for (let i = 0; i < n * grow; i++) {
          const a1 = p(i);
          const b1 = p(i + 1);
          const L = Math.hypot(b1[0] - a1[0], b1[1] - a1[1]);
          const q = Math.atan2(b1[1] - a1[1], b1[0] - a1[0]);
          const mx = (a1[0] + b1[0]) / 2;
          const my = (a1[1] + b1[1]) / 2;
          gl.streak(mx, my, L * 1.3, 28, q, mul(c, 0.5 * f));
          gl.streak(mx, my, L * 1.12, 6, q, mul(c2, 1.25 * f));
          if (rnd(i, seed + 5) > 0.66) gl.streak(b1[0] + (rnd(i, 8) > 0.5 ? 13 : -13), b1[1] + 9, 34, 3.6, rnd(i, 8) > 0.5 ? 0.6 : Math.PI - 0.6, mul(c2, 0.8 * f));
        }
        gl.disc(x, y + 14, 90, mul(c, 0.8 * f));
        gl.streak(x, foot, 130, 14, 0, mul(c, 0.55 * f));
        lit(1.3 * f);
        return;
      }
      case 'tide': {
        // The water comes up under them in a long swell, stands, curls over the way it is going, and falls to foam.
        const up = smooth(t / 0.34);
        const fall = smooth((t - 0.42) / 0.4);
        const f = smooth((1.05 - t) / 0.45) * smooth(t / 0.06);
        const W = 88 * big;
        const H = 92 * big * up * (1 - 0.86 * fall);
        const crest = (u: number): P2 => {
          const s = Math.exp(-((u * 1.55) ** 2));
          return [x + u * W + dir * s * (14 + 46 * smooth((t - 0.22) / 0.34)) * (0.4 + 0.6 * up), foot - H * s + Math.sin(u * 9 - t * 9) * 3];
        };
        // The body of it, in sheets, each running along under the crest.
        for (let r = 1; r <= 6; r++) {
          const m = r / 6.6;
          this.ribbon((k) => {
            const q = crest(k * 2 - 1);
            return [q[0] - dir * m * 12 * up, q[1] + (foot - q[1]) * m + Math.sin(k * 14 - t * 11 + r * 2) * 2.2];
          }, 0, 1, (k) => (7.5 - r * 0.6) * Math.sin(Math.PI * k) ** 0.5, r % 2 ? c : mul(c, 0.7), () => 0.42 * f, 20, r % 2 ? '~' : '', 0.1);
        }
        this.ribbon((k) => crest(k * 2 - 1), 0, 1, (k) => 8 * Math.sin(Math.PI * k), c2, () => 0.95 * f, 26, ch, 0.7);
        // Where it comes down: foam, spreading.
        if (fall > 0) for (let i = 0; i < 12; i++) gl.disc(x + dir * 40 + (rnd(i, seed) - 0.5) * 190 * out3(fall), foot - 6 - rnd(i, 3) * 26 * Math.sin(Math.PI * fall), 24 + 22 * fall, mul(c2, 0.2 * f));
        this.wave(x, 20 + 80 * up, 0.7 * f);
        lit(0.65 * f, a.x, a.feet - 4);
        return;
      }
      case 'nova': {
        const f = smooth((0.8 - t) / 0.6);
        for (let r = 0; r < 3; r++) {
          const q = t - r * 0.07;
          if (q <= 0) continue;
          const rr = (10 + (128 + reach * 2.2) * out3(q / 0.6)) * big;
          const v = smooth((0.65 - q) / 0.55);
          gl.ring(x, y, rr * 2.2, rr * 1.7, mul(r % 2 ? c2 : c, 0.75 * v));
          if (r < 2) circle(x, y, rr, rr * 0.77, v, r ? c2 : c, r + t, 24, ch, 12);
        }
        for (let i = 0; i < 14; i++) {
          const q = (i / 14) * TAU + seed;
          const e = out3(t / 0.4);
          gl.streak(x + Math.cos(q) * 78 * e * big, y + Math.sin(q) * 60 * e * big, 56 * (1 - e) + 14, 4.5, Math.atan2(Math.sin(q) * 0.77, Math.cos(q)), mul(i % 2 ? c : c2, 0.95 * smooth((0.5 - t) / 0.4)));
        }
        gl.disc(x, y, 130 * big * (1 - 0.4 * out3(t / 0.3)), mul(c, 0.9 * smooth((0.35 - t) / 0.32)));
        gl.disc(x, y, 54 * big, mul(c2, smooth((0.24 - t) / 0.2)));
        this.wave(x, 24 + 110 * out3(t / 0.5), f);
        lit(1.25 * f);
        return;
      }
      case 'stamp': {
        // Big and faint, then down to its size in a breath, and pressed: the mark stays, and cools.
        const k = in2(t / 0.09);
        const s = 1 + 1.1 * (1 - k);
        const f = smooth((0.85 - t) / 0.5) * (0.25 + 0.75 * k);
        const w = 31 * big * s;
        const h = 27 * big * s;
        const heat = Math.exp(-Math.max(0, t - 0.09) * 7);
        for (const [x1, y1, x2, y2] of [[-w, -h, w, -h], [w, -h, w, h], [w, h, -w, h], [-w, h, -w, -h]])
          this.ribbon((u) => [x + x1 + (x2 - x1) * u, y + y1 + (y2 - y1) * u], 0, 1, () => 5 + 3 * heat, mixc(c, c2, heat), () => f, 8);
        gl.disc(x, y, 90 * big, mul(c, 0.7 * heat * k));
        gl.letter(x, y, 38 * big * s, ch, mul(mixc(c, c2, 0.4 + 0.6 * heat), f), 0);
        lit(0.9 * f * (0.4 + 0.6 * heat));
        return;
      }
      case 'pages': {
        // Leaves of it, going round them, each turning over as it goes, and coming to rest.
        const f = env(t, 0.12, 1.3, 0.45);
        for (let i = 0; i < 13; i++) {
          const q = (i / 13) * TAU + out3(t / 1.2) * 3.4 + rnd(i, seed) * 0.4;
          const r = 34 + 24 * rnd(i, 2);
          const px = x + Math.cos(q) * r;
          const py = y - 24 + rnd(i, 6) * 62 + Math.sin(q) * 9 + 16 * in2(t / 1.2);
          const turn = Math.cos(t * 5 + i * 1.9);
          const front = 0.55 + 0.45 * Math.sin(q);
          const w = 17 * Math.abs(turn) + 2;
          for (let j = -1; j <= 1; j++) gl.streak(px, py + j * 5, w, 5.5, 0.18 * Math.sin(i + t * 3), mul(i % 3 ? c : c2, (0.42 + 0.3 * Math.max(0, turn)) * f * front));
          if (Math.abs(turn) > 0.5) gl.letter(px, py, 9, i % 2 ? '=' : '-', mul(c2, 0.7 * f * front), 0);
        }
        lit(0.5 * f);
        return;
      }
      case 'veil': {
        // Cloth let down over them: it falls, sways, and its hem is the bright part.
        const f = env(t, 0.1, 1.2, 0.5);
        const drop = out3(t / 0.45);
        const top = y - 72;
        const L = (foot - 8 - top) * drop;
        const n = 13;
        const at = (u: number, k: number): P2 => [x + u * (24 + 22 * k) + Math.sin(u * 5 + k * 3 - t * 3.4) * 6 * k, top + L * k + Math.cos(u * 6 + t * 2.4) * 4 * k + u * u * 10 * (1 - k)];
        for (let i = 0; i < n; i++) {
          const u = (i / (n - 1)) * 2 - 1;
          const fold = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(u * 13 + t * 1.7));
          this.ribbon((k) => at(u, k), 0, 1, () => 7, c, (k) => 0.42 * f * fold * (0.55 + 0.45 * k), 9, i % 3 === 1 ? ch : '', 0);
        }
        this.ribbon((k) => at(k * 2 - 1, 1), 0, 1, () => 4.6, c2, () => 0.95 * f, 18, '~', 0.4);
        lit(0.35 * f);
        return;
      }
    }
  }

  /** Two rows of teeth on a curve, `gap` apart. */
  private jaw(x: number, y: number, gap: number, R: number, c: RGB, c2: RGB, f: number, ch: string): void {
    for (const s of [-1, 1]) {
      const g = (k: number): P2 => {
        const u = k * 2 - 1;
        return [x + u * R, y + s * (gap * 0.5 + 5) + s * (u * u) * -10 + s * 7];
      };
      this.ribbon(g, 0, 1, (k) => 7.5 * Math.sin(Math.PI * k) ** 0.4, c, () => 0.75 * f, 16, '', 0.15);
      for (let i = 0; i <= 8; i++) {
        const p = g(i / 8);
        const L = 21 * (1 - 0.45 * Math.abs(i / 4 - 1)) * (i % 2 ? 0.72 : 1);
        this.gl.streak(p[0], p[1] - (s * L) / 2, L * 1.25, 7, Math.PI / 2, mul(c2, 0.85 * f));
        if (i % 2 === 0) this.gl.letter(p[0], p[1] + s * 5, 11, ch, mul(c, 0.8 * f), 0);
      }
    }
  }
}

/** The marks fx.ts lays on the grid to build a shape that is drawn here instead: standing ones, and straight strokes. */
export function drawnHere(tag: string, vx: number): boolean {
  return tag !== '' && vx === 0 && tag !== 'script' && tag !== 'hail';
}

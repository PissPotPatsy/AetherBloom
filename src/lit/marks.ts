// What a fight has to tell you, laid over the lit page as light: how much life is left in each of them, whose turn it
// is, who is being aimed at, when to guard, and the few words that go with those. Nothing here is a printed block.
//
// Places are in page cells (6 by 9 pixels), and may fall between them.

import { INK } from '../render';
import { C, Fig, mixc, mul } from './body';
import { CAM, LitGL, MAT, RGB, VIEW_W, metre } from './gl';
import type { PointLight } from './gl';

export type Mark =
  /** Life, as a string of small lights that go out from the far end. `id` keeps what it last showed. */
  | { k: 'life'; id: string; x: number; y: number; w: number; ratio: number; ink: number }
  /** Words of light. `x` is the first letter's, or the middle one's when `mid`. */
  | { k: 'word'; x: number; y: number; text: string; ink: number; mid?: boolean; size?: number; power?: number }
  /** Whose turn it is. */
  | { k: 'turn'; x: number; y: number; ink: number }
  /** Who is being aimed at: their box on the page. */
  | { k: 'aim'; x: number; y: number; w: number; h: number; ink: number }
  /** A blow on its way; `open` is when a guard turns it. */
  | { k: 'tell'; x: number; y: number; open: boolean; call: string }
  /** The slip of paper something said is written on; the words themselves are printed on the page. */
  | { k: 'slip'; x: number; y: number; w: number; h: number; tail: number; age: number }
  /** A pair acting together: their name across the field, `up` 0 to 1. */
  | { k: 'banner'; y: number; text: string; shown: number; up: number };

const CW = 6;
const CH = 9;
const DARK: RGB = [0.004, 0.006, 0.014];

export class Marks {
  /** What each string of lights was last showing, and when it was last asked for. */
  private readonly shown = new Map<string, { v: number; was: number; at: number }>();
  private last = 0;

  constructor(private readonly ink: (i: number) => RGB) {}

  private hot(i: number, k = 1): RGB {
    const c = this.ink(i);
    return mul(c, (1.5 * k) / Math.sqrt(Math.max(c[0], c[1], c[2], 0.05)));
  }

  /** Letters, each over its own shadow, so they read on a bright field as well as a dark one. */
  private words(gl: LitGL, x: number, y: number, text: string, size: number, step: number, c: RGB): void {
    for (let i = 0; i < text.length; i++) if (text[i] !== ' ') {
      gl.letter(x + i * step + 1, y + 1, size, text[i], DARK, 0, 0.95);
      gl.letter(x + i * step - 0.6, y - 0.4, size, text[i], DARK, 0, 0.7);
    }
    for (let i = 0; i < text.length; i++) if (text[i] !== ' ') gl.letter(x + i * step, y, size, text[i], c, 0, 1);
  }

  /** The paper things have to be in the scene before it is drawn, like anyone else in it. */
  draw(gl: LitGL, lights: PointLight[], marks: readonly Mark[], t: number): void {
    const dt = Math.max(0, Math.min(0.1, t - this.last));
    this.last = t;
    for (const m of marks) {
      const X = 'x' in m ? (m.x + 0.5) * CW : 0;
      const Y = (m.y + 0.5) * CH;
      if (m.k === 'life') this.life(gl, m, X, Y, t, dt);
      else if (m.k === 'word') {
        const s = m.size ?? 11.5;
        const step = s * 0.62;
        this.words(gl, m.mid ? X - ((m.text.length - 1) * step) / 2 : X, Y, m.text, s, step, this.hot(m.ink, m.power ?? 1));
      } else if (m.k === 'turn') {
        // A small light that comes down to them and up again.
        const y = Y + Math.sin(t * 4) * 3;
        const c = this.hot(m.ink, 1.5);
        gl.disc(X, y, 26, mul(c, 0.3));
        gl.letter(X + 1, y + 1, 14, 'v', DARK, 0, 0.9);
        gl.letter(X, y, 14, 'v', c, 0, 1);
      } else if (m.k === 'aim') this.aim(gl, m, t);
      else if (m.k === 'tell') {
        const c = this.hot(m.open ? INK.gold : INK.ember, m.open ? 1.7 : 1.3);
        const beat = m.open ? 0.75 + 0.25 * Math.sin(t * 20) : 0.8;
        gl.disc(X, Y, m.open ? 54 : 34, mul(c, 0.3 * beat));
        this.words(gl, X, Y, '!', m.open ? 21 : 16, 1, mul(c, beat));
        if (m.open) {
          const step = 7.4;
          this.words(gl, X - ((m.call.length - 1) * step) / 2, Y - 19, m.call, 13.5, step, this.hot(INK.paper, 0.9 + 0.5 * beat));
          gl.streak(X, Y - 10, m.call.length * step * 1.5, 5, 0, mul(c, 0.6));
        }
      } else if (m.k === 'banner') {
        const step = 13;
        const x0 = (VIEW_W - (m.text.length - 1) * step) / 2;
        const c = this.hot(INK.gold, 1.5 * m.up);
        for (const s of [-1, 1]) gl.streak(VIEW_W / 2, Y + s * 17, m.text.length * step * (0.7 + 0.8 * m.up), 6, 0, mul(this.hot(INK.brass), 0.8 * m.up));
        this.words(gl, x0, Y, m.text.slice(0, m.shown), 20, step, c);
      } else if (m.k === 'slip') this.slip(gl, lights, m);
    }
    if (this.shown.size > 40) for (const [k, v] of this.shown) if (t - v.at > 4 || t < v.at) this.shown.delete(k);
  }

  private life(gl: LitGL, m: Extract<Mark, { k: 'life' }>, X: number, Y: number, t: number, dt: number): void {
    let s = this.shown.get(m.id);
    if (!s) this.shown.set(m.id, (s = { v: m.ratio, was: m.ratio, at: t }));
    // What is lost goes white, holds a moment, and goes out.
    s.v += (m.ratio - s.v) * (1 - Math.exp(-dt * 16));
    s.was = Math.max(s.v, s.was + (s.v - s.was) * (1 - Math.exp(-dt * 3.2)));
    s.at = t;
    const c = this.hot(m.ink, 1.05);
    const pale = this.hot(INK.paper, 1.1);
    const clamp = (v: number): number => Math.max(0, Math.min(1, v));
    for (let i = 0; i < m.w; i++) {
      const x = X + i * CW;
      // (The last of it never looks like nothing.)
      const on = clamp(s.v * m.w - i + (i === 0 && m.ratio > 0 ? 0.35 : 0));
      const lost = clamp(s.was * m.w - i) - on;
      gl.letter(x + 0.8, Y + 0.8, 10.5, '#', DARK, 0, 0.85);
      gl.letter(x, Y, 9, 'o', mul(this.ink(INK.dust), 0.45), 0, 0.9);
      if (on > 0.02) {
        gl.disc(x, Y, 13, mul(c, 0.42 * on));
        gl.letter(x, Y, 9.5, '#', mul(c, 0.35 + 0.65 * on), 0, on);
      }
      if (lost > 0.02) gl.letter(x, Y, 9.5, '#', mul(pale, lost), 0, lost);
    }
  }

  private aim(gl: LitGL, m: Extract<Mark, { k: 'aim' }>, t: number): void {
    const c = this.hot(m.ink, 1.25 + 0.35 * Math.sin(t * 7));
    const g = 3 + 2 * Math.sin(t * 3.5);
    const x0 = m.x * CW - g;
    const y0 = Math.max(30, m.y * CH - g);
    const x1 = (m.x + m.w) * CW + g;
    const y1 = Math.min(38 * CH - 6, (m.y + m.h) * CH + g);
    const L = Math.min(26, (x1 - x0) * 0.3);
    const H = Math.min(24, (y1 - y0) * 0.3);
    for (const [x, sx] of [[x0, 1], [x1, -1]])
      for (const [y, sy] of [[y0, 1], [y1, -1]]) {
        gl.streak(x + (sx * L) / 2 - sx * 2, y, L * 1.25, 5, 0, c);
        gl.streak(x, y + (sy * H) / 2 - sy * 2, H * 1.25, 5, Math.PI / 2, c);
        gl.disc(x, y, 16, mul(c, 0.35));
      }
    // And a light on the ground round their feet.
    gl.ring((x0 + x1) / 2, y1 - 9, (x1 - x0) * 1.02, Math.max(16, (x1 - x0) * 0.2), mul(c, 0.45), 3.2);
  }

  /** A slip of paper held up beside whoever spoke, close to us, a little curled, with a corner pointing at them. */
  private slip(gl: LitGL, lights: PointLight[], m: Extract<Mark, { k: 'slip' }>): void {
    const z = 2.6;
    const k = metre(z);
    const up = 1 - (1 - Math.min(1, m.age / 0.16)) ** 3;
    const cx = (m.x + m.w / 2) * CW;
    const at = (px: number, py: number): [number, number] => [(px - cx) * k, CAM.h - (py - CAM.hz) * k];
    const fig = new Fig(gl.dyn, lights, [CAM.x + (cx - VIEW_W / 2) * k, 0, z], 1, 1, 0, 0.03);
    const w = ((m.w * CW) / 2 + 5) * k * (0.6 + 0.4 * up);
    const [, top] = at(0, m.y * CH - 3);
    const [, bot] = at(0, (m.y + m.h) * CH + 4);
    const N = 10;
    const pts: Array<[number, number, number]> = [];
    const wide: number[] = [];
    for (let i = 0; i <= N; i++) {
      const v = i / N;
      const u = v * 2 - 1;
      // Its ends curl toward us and are torn, not cut.
      pts.push([u * w, (top + bot) / 2, 0.05 * u * u]);
      wide.push((top - bot) * (i === 0 || i === N ? 0.8 : 1 + 0.03 * Math.sin(i * 2.7)) * up);
    }
    const paper = (_u: number, v: number): RGB => mixc(C.bone, C.brass, 0.05 + 0.22 * Math.abs(v * 2 - 1) ** 5);
    const skin = { c: paper, mat: MAT.wax, glow: 1.15, rim: 0, g: 0.4 };
    fig.strip(pts, wide, [0, 1, 0], skin);
    const [tx] = at((m.tail + 0.5) * CW, 0);
    const x = Math.max(-w + 0.06, Math.min(w - 0.06, tx));
    fig.strip([[x, bot + 0.01, 0.004], [x + 0.01, bot - 0.075, 0.004]], [0.075, 0.004], [1, 0, 0], skin);
  }
}

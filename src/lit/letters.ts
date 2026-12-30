// Words on boards, walls and stones in the lit look: letters of light set on the thing they are written on, in Vellish
// until Sera is near enough, and then English a letter at a time with a glint at the front of it (src/reading.ts says how
// far). index.ts lends the pen each frame, and says which spots of the page somebody is standing in front of.

import { scriptOf } from '../render';
import { readNear } from '../reading';
import { C } from './body';
import { CAM, type LitGL, type RGB, VIEW_W, metre } from './gl';

export const pen = {
  g: null as LitGL | null,
  hidden: (_px: number, _py: number): boolean => false,
};

const NIGHT: RGB = [0, 0, 0];
const FRONT: RGB = [2.1, 1.9, 1.45];
const HALO: RGB = [0.62, 0.42, 0.17];
const WARM: RGB = [1.25, 0.95, 0.5];
/** English on a dark board, and the script it comes out of. */
export const PALE: RGB = [C.paper[0] * 0.95, C.paper[1] * 0.93, C.paper[2] * 0.86];
export const GILT: RGB = [C.gold[0] * 1.05, C.gold[1] * 1.0, C.gold[2] * 0.95];

/** Which cell of the street a place in the scene is at. */
const cellOf = (x: number): number => x / (6 * metre(0)) + 80;

/**
 * `text` with its middle at (x, y, z), `step` metres from letter to letter. `key` is whatever it is written on (kept for
 * good: an object of the street's, or a constant string). `shade` is how dark its own shadow is, cut into a pale thing;
 * `late`, how many cells after the rest of it she has to come before this line is read.
 */
export function written(key: unknown, text: string, x: number, y: number, z: number, step: number, ink: RGB = PALE, script: RGB = GILT, shade = 0.75, late = 0): void {
  const read = Math.floor(readNear(key, text.length, cellOf(x), text.length / 2 - late));
  const g = pen.g;
  if (!g) return;
  const m = metre(z);
  const adv = step / m;
  const size = adv * 1.5;
  const px0 = VIEW_W / 2 + (x - CAM.x) / m - ((text.length - 1) / 2) * adv;
  const py = CAM.hz + (CAM.h - y) / m;
  if (px0 > VIEW_W + 20 || px0 + text.length * adv < -20) return;
  const turning = read > 0 && read < text.length;
  for (let k = 0; k < text.length; k++) {
    const ch = text[k];
    const px = px0 + k * adv;
    if (ch === ' ' || px < -12 || px > VIEW_W + 12 || pen.hidden(px, py)) continue;
    const back = turning ? read - 1 - k : 99;
    const front = back === 0;
    if (front) g.disc(px, py, size * 3.4, HALO);
    const as = k < read ? ch : scriptOf(ch);
    const big = front ? size * 1.16 : size;
    if (shade) g.letter(px + 1, py + 1.2, big, as, NIGHT, 0, shade);
    g.letter(px, py, big, as, front ? FRONT : back > 0 && back < 3 ? WARM : k < read ? ink : script, 0, 1);
  }
}

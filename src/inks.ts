import { COLS, INK, INK_LUM, NO_BG, ROWS, Screen, glyphIndex, toScript } from './render';

/** Small helpers the drawing files share: an ink by so many steps darker, a steady scatter, and a run of script. */

// Every ink by brightness, for one that is in no family below.
const ORDER: number[] = Array.from({ length: 15 }, (_, i) => i).sort((a, b) => INK_LUM[a] - INK_LUM[b]);
const RANK: number[] = [];
ORDER.forEach((ink, r) => (RANK[ink] = r));

// Walk the cool ramp for blues and greys; warm inks fall into the warm ramp, then into the dark.
// (Built once: darker() runs for thousands of cells a frame when the field dims behind a move.)
const RAMPS: number[][] = [
  [INK.ink, INK.panel, INK.slate, INK.dust, INK.lilac, INK.frost, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.plum, INK.ember, INK.brass, INK.gold, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.slate, INK.teal, INK.sage, INK.frost, INK.bone, INK.paper],
  [INK.ink, INK.panel, INK.plum, INK.rose, INK.ember, INK.gold, INK.bone, INK.paper],
];

/** The ink n steps darker (or lighter, if n is negative) by brightness, staying in its own family. */
export function darker(ink: number, n = 1): number {
  if (ink === NO_BG || ink >= 15) return ink;
  for (const ramp of RAMPS) {
    const i = ramp.indexOf(ink);
    if (i >= 0) return ramp[Math.max(0, Math.min(ramp.length - 1, i - n))];
  }
  return ORDER[Math.max(0, Math.min(14, RANK[ink] - n))];
}

export function hash3(x: number, y: number, z = 0): number {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Write a run of text across a span of cells as a material: letters of `text` in Vellish, set like a page. */
export function inscribe(s: Screen, x: number, y: number, w: number, english: string, fg: number, phase = 0): void {
  if (!english) return;
  const text = toScript(english);
  for (let c = 0; c < w; c++) {
    const xx = x + c;
    if (xx < 0 || xx >= COLS || y < 0 || y >= ROWS) continue;
    const ch = text[(((c + phase) % text.length) + text.length) % text.length];
    if (ch === ' ') continue;
    const i = y * COLS + xx;
    s.g[i] = glyphIndex(ch);
    s.fg[i] = fg;
  }
}

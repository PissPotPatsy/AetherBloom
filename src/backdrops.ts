import { COLS, INK, ROWS, Screen, bayerAt, grainAt, toScript } from './render';
import { fine, paintMoon } from './fine';
import { Cell, Region, Terrain } from './world';
import { WeatherSet, weather } from './weather';
import { darker, hash3, inscribe, light, written } from './written';
import { Pano, drawView, drawViewNear, hasView, skyColumn, viewFor, warmth } from './vista';

/**
 * Battle backgrounds, built from the cell the fight is in. Five layers, each chosen and laid out by
 * the cell: the sky (by time of day and the weather), the far skyline (by region), the props of the
 * place (by landmark and terrain), the ground, and the footing the party stands on. Every cell has
 * its own seed, so the same kind of place is never laid out twice the same way.
 */

export type DayLight = 'night' | 'dusk' | 'dawn' | 'day';

export interface Vista {
  cell: Cell;
  light: DayLight;
  /** The weather outside, even when the fight is indoors (it shows in the windows). */
  outside: WeatherSet;
  act: number;
  /** Which way the fight looks (an index into FACINGS); by default, the way the cell faces. */
  facing?: number;
  /** A fight below the streets, in Under-Vell's tunnels: dry, or under the sea. */
  under?: 'dry' | 'drowned';
}

/** The horizon row: sky above, ground below. */
export const HZ = 30;
const FOOT = 38;

function h(seed: number, k: number): number {
  let x = (seed ^ Math.imul(k + 1, 2654435761)) | 0;
  x = Math.imul(x ^ (x >>> 15), 2246822519);
  x = Math.imul(x ^ (x >>> 13), 3266489917);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const pick = <T>(seed: number, k: number, list: T[]): T => list[Math.floor(h(seed, k) * list.length)];
const W = (s: Screen, x: number, y: number, ch: string, fg: number, bg?: number): void => {
  if (x >= 0 && x < COLS && y >= 3 && y < ROWS) s.set(x, y, ch, fg, bg);
};
const F = (s: Screen, x: number, y: number, w: number, hh: number, ink: number): void => s.fill(x, Math.max(3, y), w, hh - Math.max(0, 3 - y), ink);

/** A horizon profile: rolling ground, seeded. */
function ridge(seed: number, x: number, base: number, amp: number, k = 0): number {
  return Math.round(base - amp * (0.5 + 0.3 * Math.sin(x * (0.04 + h(seed, 40 + k) * 0.05) + h(seed, 41 + k) * 6) + 0.2 * Math.sin(x * 0.13 + h(seed, 42 + k) * 6)));
}

// ------------------------------------------------------------------ sky

function drawSky(s: Screen, v: Vista, t: number, eye = HZ): void {
  const { cell } = v;
  const view = hasView(cell);
  const cloud = Math.min(1, v.outside.rain * 1.1 + v.outside.fog * 0.5);
  if (cell.region === 'inksea') {
    s.fill(0, 3, COLS, HZ - 3, INK.ink);
    // A red eclipse: a dark disc with a burning rim.
    const ex = 40 + Math.floor(h(cell.seed, 1) * 80);
    for (let r = -6; r <= 6; r++) {
      for (let c = -10; c <= 10; c++) {
        const d = Math.sqrt((c / 1.6) ** 2 + r * r);
        if (d > 6.4) continue;
        W(s, ex + c, 11 + r, d > 5.4 ? (d > 6 ? '.' : 'o') : ' ', d > 5.4 ? (Math.sin(t * 2 + c) > 0 ? INK.rose : INK.ember) : INK.ink, INK.ink);
      }
    }
    return;
  }
  if (cell.region === 'edge') {
    for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < (y - 3) / (HZ - 3) ? INK.lilac : INK.plum;
    for (let i = 0; i < 40; i++) W(s, Math.floor(h(cell.seed, 60 + i) * COLS), 4 + Math.floor(h(cell.seed, 100 + i) * 20), pick(cell.seed, 140 + i, ['*', '+', "'"]), pick(cell.seed, 180 + i, [INK.paper, INK.bone, INK.gold]));
    return;
  }
  // At dawn and dusk the warm end of the sky is where the sun is: east at dawn, west at dusk.
  const warm = !view ? 1 : v.light === 'dawn' ? warmth(v, 90) : v.light === 'dusk' ? warmth(v, 270) : 1;
  const bands: Record<DayLight, Array<[number, number, number, number]>> = {
    night: [[3, HZ, INK.ink, INK.panel]],
    dusk: warm < 0.35 ? [
      [3, 16, INK.ink, INK.panel],
      [16, HZ, INK.panel, INK.plum],
    ] : [
      [3, 14, INK.ink, INK.panel],
      [14, 23, INK.panel, INK.plum],
      [23, HZ, INK.plum, INK.rose],
    ],
    dawn: warm < 0.35 ? [
      [3, 14, INK.slate, INK.lilac],
      [14, HZ, INK.lilac, INK.frost],
    ] : [
      [3, 12, INK.slate, INK.lilac],
      [12, 22, INK.lilac, INK.rose],
      [22, HZ, INK.rose, INK.gold],
    ],
    day: [
      [3, 14, INK.frost, INK.bone],
      [14, HZ, INK.bone, INK.paper],
    ],
  };
  for (const [y0, y1, a, b] of bands[v.light]) {
    for (let y = y0; y < y1; y++) {
      // Flat at either end of each band, dithered only through the middle of it.
      const p = Math.max(0, Math.min(1, ((y - y0) / Math.max(1, y1 - y0) - 0.3) / 0.4));
      for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < (v.light === 'night' ? p * 0.6 : p) ? b : a;
    }
  }
  // Overcast: the cloud comes down over everything; by day it greys the whole sky.
  if (cloud > 0.25) {
    const top = v.light === 'day' ? INK.dust : INK.slate;
    const under = v.light === 'day' ? INK.frost : INK.panel;
    for (let y = 3; y < HZ - 4; y++) {
      for (let x = 0; x < COLS; x++) {
        const n = (Math.sin(x * 0.071 + t * 0.12 + cell.seed) * Math.sin(y * 0.83 + x * 0.019) + Math.sin(x * 0.023 - y * 0.31 + cell.seed * 0.7)) * 0.25 + 0.5;
        const k = cloud * (1 - (y - 3) / (HZ - 3)) * (0.6 + n * 0.5);
        if (grainAt(Math.floor((x + Math.floor(t * 1.5)) / 4), y) < k) s.bg[y * COLS + x] = k > 0.55 ? top : under;
      }
    }
  }
  if (cloud < 0.35) {
    if (v.light === 'night' || v.light === 'dusk') {
      for (let i = 0; i < 60; i++) {
        const x = Math.floor(h(cell.seed, 200 + i) * COLS);
        const y = 4 + Math.floor(h(cell.seed, 300 + i) * 16);
        if (Math.sin(t * 0.9 + i) > -0.3) W(s, x, y, h(cell.seed, 400 + i) > 0.85 ? '+' : '.', h(cell.seed, 400 + i) > 0.85 ? INK.paper : INK.dust);
      }
      const moonCol = view ? skyColumn(v, 160) : 70 + Math.floor(h(cell.seed, 10) * 70);
      if (v.light === 'night' && moonCol !== null && (view || h(cell.seed, 9) > 0.25)) {
        const mx = moonCol;
        const my = 7 + Math.floor(h(cell.seed, 11) * 5);
        if (s.fineOn) {
          paintMoon(fine, mx, my);
          fine.resolve(s, -1);
        } else for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) if (Math.hypot(r, c) <= 4.3) W(s, mx + c, my + r, Math.hypot(r, c) > 3.3 ? 'o' : '.', Math.hypot(r, c) > 3.3 ? INK.bone : INK.dust);
        if (written.on) light.add(mx, my + 10, 40, 0.3);
      }
    }
    if (v.light === 'dusk' && view) {
      const dc = skyColumn(v, 270);
      if (dc !== null) for (let r = -2; r <= 2; r++) for (let c = -4; c <= 4; c++) if ((c / 4) ** 2 + (r / 2) ** 2 <= 1) W(s, dc + c, eye - 3 + r, ' ', INK.rose, (c / 4) ** 2 + (r / 2) ** 2 > 0.5 ? INK.ember : INK.rose);
    }
    if (v.light === 'day' || v.light === 'dawn') {
      const sunCol = view ? skyColumn(v, v.light === 'dawn' ? 90 : 180) : 30 + Math.floor(h(cell.seed, 12) * 100);
      const sx = sunCol ?? -99;
      const sy = v.light === 'dawn' ? Math.min(24, eye - 5) : 8;
      if (sunCol !== null) for (let r = -3; r <= 3; r++) for (let c = -5; c <= 5; c++) if ((c / 5) ** 2 + (r / 3) ** 2 <= 1) W(s, sx + c, sy + r, ' ', INK.paper, (c / 5) ** 2 + (r / 3) ** 2 > 0.5 ? INK.gold : INK.paper);
      if (written.on && sunCol !== null) light.add(sx, sy + 12, 90, 0.7);
      // A few clouds by day.
      for (let i = 0; i < 5; i++) {
        const cx = Math.floor(((h(cell.seed, 500 + i) * 200 + t * 1.5) % 200) - 20);
        const cy = 6 + Math.floor(h(cell.seed, 510 + i) * 10);
        for (let k = 0; k < 14; k++) W(s, cx + k, cy + (k % 5 === 0 ? -1 : 0), ' ', INK.paper, k % 3 ? INK.paper : INK.bone);
      }
    }
  }
}

// ------------------------------------------------------------------ props of the place

function lampPost(s: Screen, x: number, y: number, lit: boolean, t: number): void {
  for (let r = y; r < HZ + 2; r++) W(s, x, r, '|', INK.brass);
  W(s, x - 1, y - 1, '_', INK.brass);
  W(s, x + 1, y - 1, '_', INK.brass);
  W(s, x, y - 1, lit ? 'o' : 'o', lit ? (Math.sin(t * 7 + x) > -0.6 ? INK.gold : INK.ember) : INK.slate);
  if (lit && written.on) light.add(x, y + 2, 18, 0.9, 0.05 * Math.sin(t * 9 + x));
  if (lit) for (let i = 0; i < 4; i++) W(s, x + Math.round(Math.cos(t + i * 1.6) * 2), y - 1 + Math.round(Math.sin(t + i * 1.6)), '.', INK.ember);
}

function drawProps(s: Screen, v: Vista, t: number): void {
  const { cell } = v;
  const seed = cell.seed;
  const tr: Terrain = cell.terrain;
  const lm = cell.landmark;
  if (tr === 'cathedral') {
    drawNave(s, v, t);
    return;
  }
  switch (tr) {
    case 'street':
    case 'canal':
    case 'quay': {
      const n = 2 + Math.floor(h(seed, 1) * 2);
      for (let i = 0; i < n; i++) lampPost(s, 8 + Math.floor(h(seed, 2 + i) * 80), 18 + Math.floor(h(seed, 6 + i) * 4), h(seed, 10 + i) < (v.act === 1 ? 0.45 : 0.8), t);
      if (lm === 'market' || (tr === 'canal' && h(seed, 20) > 0.5)) {
        // Oil vats and a barge.
        for (let i = 0; i < 3; i++) {
          const x = 4 + i * 26 + Math.floor(h(seed, 30 + i) * 8);
          for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) W(s, x + c, HZ - 5 + r, r === 0 ? '_' : c === 0 || c === 8 ? '|' : ' ', INK.brass, r === 0 ? undefined : INK.plum);
          W(s, x + 4, HZ - 6, '*', INK.ember);
        }
      }
      if (lm === 'steps') {
        // The pyre barge, burning.
        const x = 10 + Math.floor(h(seed, 40) * 30);
        for (let c = 0; c < 18; c++) W(s, x + c, HZ + 1, c === 0 ? '\\' : c === 17 ? '/' : '_', INK.brass);
        for (let i = 0; i < 12; i++) W(s, x + 3 + Math.floor(h(seed, 50 + i) * 12), HZ - Math.floor(h(seed, 70 + i) * 5 + Math.sin(t * 6 + i) * 1.5), pick(seed, 90 + i, ['^', '*', '`']), pick(seed, 110 + i, [INK.ember, INK.gold, INK.rose]));
        if (written.on) light.add(x + 9, HZ - 2, 22, 0.9, 0.1 * Math.sin(t * 8));
      }
      break;
    }
    case 'tower': {
      // Inside the clock: gears and the great bell.
      for (let i = 0; i < 4; i++) {
        const cx = 15 + i * 22;
        const cy = 12 + (i % 2) * 8;
        const rr = 4 + (i % 2) * 2;
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2 + (i % 2 ? t * 0.2 : -t * 0.2);
          W(s, Math.round(cx + Math.cos(a) * rr * 1.6), Math.round(cy + Math.sin(a) * rr), k % 2 ? '#' : 'o', INK.brass);
        }
      }
      break;
    }
    case 'stilts':
    case 'marsh':
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(h(seed, 20 + i) * 90);
        for (let y = HZ - 6; y < HZ + 2; y++) W(s, x, y, '#', INK.dust);
      }
      break;
    case 'moor':
    case 'stones': {
      const ring = tr === 'stones' || lm === 'kilnhold';
      for (let i = 0; i < (ring ? 6 : 2); i++) {
        const x = 6 + i * 14 + Math.floor(h(seed, 20 + i) * 6);
        const hh = 5 + Math.floor(h(seed, 30 + i) * 5);
        // A standing stone: a worn, rounded head, lichen, and a lean.
        for (let r = 0; r < hh; r++) {
          const y = HZ + 1 - hh + r;
          const lean = Math.round(((hh - r) / hh) * (h(seed, 40 + i) - 0.5) * 2);
          for (let c = 0; c < 3; c++) W(s, x + c + lean, y, r === 0 ? (c === 1 ? 'n' : ' ') : h(seed, i * 50 + r * 3 + c) > 0.8 ? ',' : ' ', r === 0 ? INK.bone : INK.sage, INK.dust);
        }
        if (ring) inscribe(s, x, HZ - hh + 2, 3, 'ash', INK.slate, i);
      }
      break;
    }
    case 'kiln': {
      // The Great Kiln: a dome of fired brick with a mouth of fire.
      for (let r = 0; r < 12; r++) {
        const half = Math.round(Math.sqrt(Math.max(0, 144 - (12 - r) ** 2)) * 1.4);
        for (let c = -half; c <= half; c++) W(s, 45 + c, HZ - 12 + r, ' ', INK.ember, (c + r) % 4 ? INK.plum : INK.rose);
      }
      for (let r = 0; r < 5; r++) for (let c = -4; c <= 4; c++) W(s, 45 + c, HZ - 5 + r, pick(seed, r * 9 + c + 200 + Math.floor(t * 8), ['^', '*', ' ']), INK.gold, INK.ember);
      if (written.on) light.add(45, HZ - 2, 30, 1.1, 0.1 * Math.sin(t * 7));
      break;
    }
    case 'saltpan':
      for (let i = 0; i < 6; i++) {
        const x = 4 + Math.floor(h(seed, 20 + i) * 85);
        for (let r = 0; r < 4; r++) for (let c = -r; c <= r; c++) W(s, x + c, HZ - 3 + r, c === -r ? '/' : c === r ? '\\' : ' ', INK.bone, INK.paper);
      }
      break;
    case 'brine':
      for (let i = 0; i < 2; i++) {
        const x = 6 + i * 52 + Math.floor(h(seed, 20 + i) * 10);
        for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) W(s, x + c, HZ - 5 + r, c === 0 || c === 11 ? '|' : r === 0 ? '_' : ' ', INK.frost, r === 0 ? undefined : INK.teal);
        W(s, x + 5, HZ - 3, 'o', INK.bone);
      }
      break;
    case 'orchard':
    case 'reef':
      // Two glass trees close by, framing the view; the rest of the orchard is out in it.
      for (let i = 0; i < 2; i++) {
        const x = i === 0 ? 6 + Math.floor(h(seed, 20) * 8) : 78 + Math.floor(h(seed, 21) * 12);
        const top = HZ - 14 + Math.floor(h(seed, 22 + i) * 4);
        const hh = HZ - 4 - top;
        for (let r = 0; r < hh; r++) for (let c = -r; c <= r; c++) W(s, x + c, top + r, c === -r ? '/' : c === r ? '\\' : Math.sin(t * 2 + c + r) > 0.9 ? '*' : ' ', INK.paper, (c + r) % 2 ? INK.lilac : INK.frost);
        for (let y = top + hh; y < HZ + 2; y++) W(s, x, y, '|', INK.lilac);
      }
      break;
    case 'stacks': {
      // Out among the Stacks: a wall of the nearest, pasted with census pages, and pages adrift.
      const x = 2 + Math.floor(h(seed, 30) * 10);
      for (let y = 8; y < HZ + 2; y++) for (let c = 0; c < 18; c++) W(s, x + c, y, c === 0 || c === 17 ? '|' : y === 8 ? '=' : ' ', INK.frost, y === 8 ? undefined : INK.panel);
      for (let y = 10; y < HZ; y += 2) inscribe(s, x + 1, y, 16, 'name born died ', INK.dust, y * 3);
      for (let i = 0; i < 8; i++) W(s, Math.floor((h(seed, 300 + i) * 160 + t * 3) % COLS), 6 + Math.floor(h(seed, 320 + i) * 20 + Math.sin(t + i) * 2), '=', INK.bone);
      break;
    }
    case 'hill':
    case 'belltower': {
      // The nearest bell tower, at the edge of the view.
      if (tr === 'hill' && h(seed, 19) < 0.5) break;
      const x = 3 + Math.floor(h(seed, 20) * 10);
      F(s, x, HZ - 16, 7, 18, INK.slate);
      for (let r = 0; r < 4; r++) for (let c = -r; c <= r; c++) W(s, x + 3 + c, HZ - 13 + r, ' ', INK.brass, INK.brass);
      W(s, x + 3, HZ - 9, 'o', INK.gold);
      W(s, x + 3, HZ - 17, '^', INK.dust);
      break;
    }
    case 'hamlet': {
      // Cottages: low walls, thatch, a lit window or two, a well.
      for (let i = 0; i < 3; i++) {
        const x = 4 + i * 28 + Math.floor(h(seed, 20 + i) * 8);
        const w = 12 + Math.floor(h(seed, 30 + i) * 5);
        for (let r = 0; r < 5; r++) for (let c = 0; c < w; c++) W(s, x + c, HZ - 4 + r, c === 0 || c === w - 1 ? '|' : ' ', INK.dust, INK.panel);
        for (let r = 0; r < 4; r++) for (let c = r; c < w - r; c++) W(s, x + c, HZ - 5 - r, c === r ? '/' : c === w - r - 1 ? '\\' : '_', INK.brass, INK.plum);
        if (h(seed, 40 + i) < (v.light === 'day' ? 0 : 0.7)) {
          W(s, x + 3, HZ - 2, ':', INK.gold, INK.brass);
          if (written.on) light.add(x + 3, HZ - 2, 6, 0.4);
        }
      }
      break;
    }
    case 'woods': {
      // Trunks close by, and the canopy over them.
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 24 + Math.floor(h(seed, 20 + i) * 10);
        for (let y = HZ - 12; y < HZ + 2; y++) W(s, x, y, '|', INK.brass, INK.ink);
        for (let r = -3; r <= 3; r++) for (let c = -8; c <= 8; c++) if ((c / 8) ** 2 + (r / 3) ** 2 <= 1) W(s, x + c, HZ - 14 + r, (c + r * 3) % 5 === 0 ? '&' : ' ', INK.teal, v.light === 'day' ? INK.teal : INK.panel);
      }
      break;
    }
    case 'road':
    case 'fields':
      for (let x = 0; x < 96; x += 6) W(s, x, HZ, '+', INK.dust);
      if (h(seed, 5) > 0.4) {
        const x = 20 + Math.floor(h(seed, 6) * 50);
        for (let y = HZ - 6; y < HZ + 1; y++) W(s, x, y, '|', INK.brass);
        inscribe(s, x - 4, HZ - 6, 9, pick(seed, 7, ['quire', 'vell', 'saltmere', 'the downs']), INK.bone, 0);
      }
      break;
    case 'shallows':
      // Drowned roofs and a spire, just breaking the water.
      for (let i = 0; i < 5; i++) {
        const x = Math.floor(h(seed, 20 + i) * 90);
        const w = 6 + Math.floor(h(seed, 30 + i) * 8);
        for (let c = 0; c < w; c++) W(s, x + c, HZ + 1 - Math.min(c, w - 1 - c, 2), c < w / 2 ? '/' : '\\', INK.dust);
      }
      break;
    case 'island':
      // Rocks at the water's edge: rounded, cracked, with a tuft or two of grass on top.
      for (let i = 0; i < 3; i++) {
        const x = 4 + i * 30 + Math.floor(h(seed, 20 + i) * 12);
        const w = 7 + Math.floor(h(seed, 30 + i) * 7);
        const hh = 2 + Math.floor(h(seed, 35 + i) * 3);
        for (let c = 0; c < w; c++) {
          const top = HZ + 1 - Math.round(Math.sqrt(Math.max(0, 1 - ((c - w / 2) / (w / 2)) ** 2)) * hh);
          for (let y = top; y <= HZ + 1; y++) W(s, x + c, y, y === top ? (h(seed, c + i * 40) > 0.7 ? '"' : '_') : h(seed, c * 9 + y) > 0.85 ? '/' : ' ', y === top ? INK.sage : INK.panel, y === top ? INK.dust : INK.slate);
        }
      }
      break;
  }
}

/**
 * Inside a cathedral, in depth: the nave goes back bay by bay to the altar under the rose window, the
 * piers and pointed arches shrinking toward it, tall windows down both walls with the weather outside
 * running down them, and the pews standing in black water that holds the rose window's light.
 */
function drawNave(s: Screen, v: Vista, t: number): void {
  // The far end sits between the enemies and the party, so the rose window is never hidden.
  const vx = 74;
  const vy = 17;
  const flash = weather.flash > 0.5;
  for (let y = 3; y < ROWS; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = grainAt(x, y) < 0.06 ? INK.panel : INK.ink;
  const bays = 7;
  const scale = (a: number): number => 1 / (1 + a * 0.55);
  // The far wall: the rose window over the altar.
  const fs = scale(bays);
  for (let y = Math.round(vy - 30 * fs) - 6; y <= vy + 4; y++) for (let x = Math.round(vx - 76 * fs); x <= vx + 76 * fs; x++) if (y >= 3) s.bg[y * COLS + x] = INK.panel;
  const rr = 4.5;
  const ry = vy - 7;
  for (let r = -rr; r <= rr; r++) {
    for (let c = -rr * 1.8; c <= rr * 1.8; c++) {
      const d = Math.sqrt((c / 1.8) ** 2 + r * r);
      if (d > rr + 0.3) continue;
      const spoke = Math.abs((Math.atan2(r, c / 1.8) * 4) / Math.PI) % 1 < 0.22;
      W(s, Math.round(vx + c), Math.round(ry + r), spoke ? '*' : d > rr - 0.8 ? 'o' : '.', spoke ? INK.bone : Math.sin(t * 1.5 + d) > 0 ? INK.lilac : INK.plum, INK.ink);
    }
  }
  if (written.on) light.add(vx, ry + 6, 26, 0.6);
  // The altar on its steps, two lamps on it, one lit.
  for (let st = 0; st < 3; st++) for (let c = -7 + st * 2; c <= 7 - st * 2; c++) W(s, vx + c, vy + 3 - st, st === 2 ? '_' : '=', INK.dust, INK.slate);
  W(s, vx - 3, vy, 'o', Math.sin(t * 7) > -0.6 ? INK.gold : INK.ember, INK.slate);
  W(s, vx + 3, vy, 'o', INK.slate, INK.slate);
  if (written.on) light.add(vx - 3, vy + 1, 10, 0.7);
  // Bays, far to near: piers, pointed arches, windows, and the family lamps on the piers.
  for (let a = bays - 1; a >= 0; a--) {
    const sc = scale(a);
    const next = scale(a + 1);
    const hw = 76 * sc;
    const floor = Math.round(vy + 22 * sc);
    const spring = Math.round(vy - 8 * sc);
    const apex = vy - 30 * sc;
    const near = a <= 1;
    const stone = near ? INK.dust : a <= 3 ? INK.slate : INK.panel;
    const face = near ? INK.slate : INK.panel;
    // The windows in this bay, on both walls, with the weather running down them.
    for (const side of [-1, 1]) {
      const x0 = Math.round(vx + side * hw * 0.98);
      const x1 = Math.round(vx + side * 76 * next * 1.02);
      const top = Math.round(vy - 22 * (sc + next) / 2);
      const bot = Math.round(vy - 2 * (sc + next) / 2);
      for (let x = Math.min(x0, x1) + 1; x < Math.max(x0, x1); x++) {
        const f = (x - Math.min(x0, x1)) / Math.max(1, Math.abs(x1 - x0));
        const inset = Math.round(Math.abs(x1 - x0) * 0.25);
        if (x < Math.min(x0, x1) + inset || x > Math.max(x0, x1) - inset) continue;
        const t0 = Math.round(top + (side < 0 ? f : 1 - f) * 2 * sc);
        for (let y = t0; y < bot; y++) {
          const rain = v.outside.rain > 0.1 && Math.floor(y * 1.7 + x * 3 - t * 18) % 5 === 0;
          W(s, x, y, rain ? '|' : ' ', INK.frost, y === t0 ? INK.slate : flash ? INK.lilac : a > 3 ? INK.panel : INK.slate);
        }
        W(s, x, t0 - 1, '^', INK.slate);
      }
    }
    // The piers.
    const pw = Math.max(1, Math.round(5 * sc));
    for (const side of [-1, 1]) {
      const px = Math.round(vx + side * hw);
      for (let y = spring; y <= floor; y++) {
        for (let w = 0; w < pw; w++) {
          const x = px + (side < 0 ? -w : w);
          W(s, x, y, w === 0 ? '|' : ' ', stone, w === 0 ? face : stone);
        }
      }
      // A family lamp on each pier: nearly all of them dark.
      const ly = Math.round(vy - 1 * sc);
      const lit = (a * 7 + (side > 0 ? 3 : 0)) % 5 === 0;
      W(s, px + side * (pw + 0), ly, 'o', lit ? (Math.sin(t * 6 + a) > -0.5 ? INK.gold : INK.ember) : INK.slate);
      if (lit && written.on) light.add(px + side * pw, ly + 2, 6 * sc + 3, 0.6);
    }
    // The pointed arch over the bay, from pier to pier.
    for (let u = 0; u <= 1; u += 0.5 / Math.max(8, hw)) {
      const yy = spring - (spring - apex) * Math.sqrt(Math.max(0, 1 - (1 - u) ** 2));
      for (const side of [-1, 1]) {
        const x = Math.round(vx + side * hw * (1 - u));
        const y = Math.round(yy);
        if (y < 3) continue;
        W(s, x, y, side < 0 ? (u > 0.9 ? '^' : '/') : u > 0.9 ? '^' : '\\', stone, near ? face : undefined);
        if (near && y + 1 < spring) W(s, x, y + 1, ' ', stone, INK.panel);
      }
    }
    // The pews, rail by rail, standing in black water; an aisle up the middle.
    const nextFloor = Math.round(vy + 22 * next);
    for (let y = nextFloor + 1; y <= floor; y += Math.max(1, Math.round(2 * sc))) {
      const k = (y - vy) / 22;
      const outer = 76 * k * 0.85;
      const inner = 76 * k * 0.16;
      for (const side of [-1, 1]) for (let x = Math.round(vx + side * inner); side < 0 ? x >= vx + side * outer : x <= vx + side * outer; x += side) W(s, x, y, '_', near ? INK.brass : INK.dust, INK.ink);
    }
  }
  // The water: the rose window's light lying in it, and slow rings.
  for (let y = vy + 4; y < 40; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (s.g[i]) continue;
      if (Math.abs(x - vx) < 6 - (y - vy) * 0.08 && Math.sin(t * 2 + y + x * 0.5) > 0.2) W(s, x, y, '~', Math.sin(t + y) > 0 ? INK.lilac : INK.plum);
      else if (Math.sin(x * 0.4 + y * 1.3 + t * 0.9) > 0.97) W(s, x, y, '~', INK.slate);
    }
  }
}

// ------------------------------------------------------------------ the ground

function water(s: Screen, v: Vista, t: number, y0: number, ink: number, glint: number): void {
  for (let y = y0; y < ROWS; y++) {
    const k = y - y0;
    for (let x = 0; x < COLS; x++) {
      s.bg[y * COLS + x] = grainAt(x, y) < 0.04 + k * 0.012 ? ink : INK.ink;
      if (k % 2 === 1 && Math.sin(x * 0.7 + y + t * (1.2 + k * 0.2) + v.cell.seed) > 0.86) W(s, x, y, '~', glint);
    }
  }
}

function drawGround(s: Screen, v: Vista, t: number): void {
  const tr = v.cell.terrain;
  const seed = v.cell.seed;
  const wet = v.outside.rain > 0.3;
  switch (tr) {
    case 'river':
    case 'canal':
    case 'quay':
    case 'stilts':
    case 'marsh':
    case 'sea':
    case 'shallows':
    case 'glasscanal':
    case 'cathedral':
    case 'island':
    case 'reef':
      water(s, v, t, HZ, tr === 'glasscanal' || tr === 'reef' ? INK.lilac : tr === 'cathedral' ? INK.panel : INK.slate, tr === 'reef' ? INK.frost : INK.teal);
      if (tr === 'marsh') for (let x = 0; x < COLS; x++) if (h(seed, 900 + x) > 0.7) W(s, x, HZ + 1 + Math.floor(h(seed, 950 + x) * 4), '|', INK.sage);
      if (tr === 'cathedral') for (let i = 0; i < 6; i++) for (let c = 0; c < 12; c++) W(s, 4 + i * 16 + c, HZ + 2 + (i % 2), c === 0 || c === 11 ? '|' : '_', INK.brass);
      break;
    case 'inksea':
      for (let y = HZ; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        s.bg[y * COLS + x] = INK.ink;
        if (Math.sin(x * 0.5 + y * 2 + t) > 0.93) W(s, x, y, '~', INK.rose);
      }
      break;
    case 'edge':
      for (let y = HZ; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
        s.bg[y * COLS + x] = bayerAt(x, y) < 0.3 ? INK.lilac : INK.plum;
        if (h(seed, x * 40 + y) > 0.97) W(s, x, y, '*', INK.paper);
      }
      break;
    default: {
      const ground: Partial<Record<Terrain, [number, number, string]>> = {
        street: [INK.panel, INK.slate, '_.'],
        tower: [INK.panel, INK.brass, '=_'],
        moor: [v.light === 'day' ? INK.teal : INK.panel, INK.sage, '",`'],
        stones: [INK.panel, INK.dust, '",.'],
        kiln: [INK.plum, INK.ember, '.,`'],
        saltpan: [v.light === 'day' ? INK.bone : INK.dust, v.light === 'day' ? INK.dust : INK.bone, '-._'],
        brine: [INK.slate, INK.frost, '-.'],
        orchard: [INK.plum, INK.lilac, '*.\''],
        stacks: [INK.panel, INK.brass, '_='],
        hill: [v.light === 'day' ? INK.sage : INK.panel, INK.teal, '",'],
        belltower: [v.light === 'day' ? INK.sage : INK.panel, INK.dust, '",.'],
        fields: [v.light === 'day' ? INK.sage : INK.panel, INK.teal, '"\','],
        woods: [INK.panel, INK.teal, '",`'],
        road: [INK.panel, INK.brass, '.-'],
        hamlet: [v.light === 'day' ? INK.sage : INK.panel, INK.brass, '.,'],
        shore: [v.light === 'day' ? INK.brass : INK.slate, INK.bone, '.~'],
      };
      const [bg, fg, chs] = ground[tr] ?? [INK.panel, INK.slate, '.'];
      for (let y = HZ; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          // A light grain of a second ink, thickening a little toward the front: soil, not a checkerboard.
          s.bg[y * COLS + x] = grainAt(x, y) < 0.05 + (y - HZ) * 0.012 ? (fg === INK.sage ? INK.teal : bg === INK.panel ? INK.ink : INK.slate) : bg;
          const k = h(seed, x * 64 + y);
          if (k > 0.9) W(s, x, y, chs[Math.floor(k * 100) % chs.length], fg);
          // Rain stands in puddles on hard ground and reflects the light.
          if (wet && (tr === 'street' || tr === 'road' || tr === 'saltpan') && k < 0.07) W(s, x, y, '~', INK.frost, INK.slate);
        }
      }
    }
  }
}

// ------------------------------------------------------------------ the party's footing

/** Where the party stands: a quay, a deck, a rise of turf, a salt bank, a glass ledge, a floor. */
export function drawFooting(s: Screen, v: Vista, t: number): void {
  const x0 = 98;
  const w = COLS - x0;
  const tr = v.cell.terrain;
  const deck = tr === 'river' || tr === 'sea' || tr === 'shallows' || tr === 'stilts' || tr === 'marsh' || tr === 'inksea';
  const stone = tr === 'street' || tr === 'quay' || tr === 'canal' || tr === 'tower' || tr === 'cathedral' || tr === 'glasscanal';
  const top = 35;
  if (deck) {
    // A boat's deck: the ferry before the Flood, the Quiet after.
    s.fill(x0, top, w, 3, INK.plum);
    s.hline(x0, top, w, '=', INK.brass);
    for (let c = x0 + 2; c < COLS; c += 5) s.set(c, top + 1, '|', INK.brass);
    const bob = Math.round(Math.sin(t * 1.4));
    s.set(x0 - 1, top + bob, '\\', INK.brass);
  } else if (stone) {
    s.fill(x0, top, w, 3, INK.ink);
    s.hline(x0, top, w, '-', INK.dust);
    for (let c = x0 + 3; c < COLS; c += 6) {
      s.set(c, top + 1, '|', INK.slate);
      s.set(c + 1, top + 1, '|', INK.slate);
    }
  } else {
    const [ink, mark] =
      tr === 'saltpan' || tr === 'brine'
        ? [INK.bone, INK.paper]
        : tr === 'orchard' || tr === 'reef'
          ? [INK.lilac, INK.frost]
          : tr === 'kiln'
            ? [INK.plum, INK.ember]
            : tr === 'stacks'
              ? [INK.brass, INK.gold]
              : tr === 'edge'
                ? [INK.lilac, INK.paper]
                : [INK.teal, INK.sage];
    for (let c = x0; c < COLS; c++) {
      const rise = Math.round(Math.sin((c - x0) * 0.15) * 0.8);
      for (let y = top + rise; y < top + 4; y++) s.set(c, y, (c + y) % 5 === 0 ? '"' : ' ', mark, ink);
    }
  }
  // Sera's lantern is always somewhere near: a post on the quay, a hook on the deck.
  const lx = x0 + 3;
  s.set(lx, top - 4, '*', INK.gold);
  s.set(lx, top - 3, '|', INK.brass);
  s.set(lx, top - 2, 'o', INK.ember);
  s.set(lx, top - 1, '|', INK.brass);
  if (Math.sin(t * 3) > -0.4) s.set(lx - 1, top - 5, '.', INK.ember);
  if (written.on) light.add(lx, top - 2, 16, 0.75, 0.08 * Math.sin(t * 9));
}

/** What each region is written with, in the written world. */
const REGION_WORDS: Record<Region, string> = {
  vell: 'tolly marren hask oriel ferrow rook aubel sedge ',
  reedways: 'fare paid fare paid never read ',
  downs: 'ash keeps what fire takes ',
  saltmere: 'salt keeps salt keeps ',
  orchard: 'grafted kept grafted kept ',
  quire: 'name born died entered ',
  bellwold: 'rung at dawn rung at dusk ',
  wilds: 'the river road to the sea ',
  mouth: 'the water does not keep a name ',
  sea: 'the water does not keep a name ',
  still: 'quiet quiet quiet ',
  inksea: 'unwritten unwritten ',
  edge: 'bloom ',
};
const HYMN = 'who will read us when the reader is gone   the water does not keep a name   say it once more   ';

/**
 * The written world over a battleground: the hymn set in lines across the sky with words worn away,
 * and every solid shape on the skyline written with what its region keeps, in Vellish.
 */
function writeVista(s: Screen, v: Vista, t: number, skyTo: number, skyBg: Uint8Array): void {
  const words = toScript(REGION_WORDS[v.cell.region]);
  const drift = Math.floor(t * 0.6);
  for (let y = 4; y < skyTo; y++) {
    for (let x = 0; x < COLS; x++) {
      const i = y * COLS + x;
      if (s.g[i]) continue;
      const bg = s.bg[i];
      const sky = bg === skyBg[i];
      if (y % 2 === 0 && y < 20 && sky) {
        // The hymn, high up: whole words, sparse.
        if (hash3(Math.floor((x + drift + y * 13) / 9), y, 23) < 0.16) {
          const ch = HYMN[(x + drift + y * 13) % HYMN.length];
          if (ch !== ' ') s.set(x, y, toScript(ch), darker(bg, -1));
        }
      } else if (y % 2 === 1 && y >= 10 && !sky) {
        // Shapes on the skyline are written with the region's words.
        const ch = words[(x + y * 7) % words.length];
        if (ch !== ' ' && bg !== INK.ink) s.set(x, y, ch, darker(bg, -1));
      }
    }
  }
}

/** The whole background for a fight in this cell. */
export function drawVista(s: Screen, v: Vista, t: number): void {
  s.fill(0, 0, COLS, ROWS, INK.ink);
  if (v.under) {
    drawUnder(s, v, t);
    return;
  }
  const p: Pano | null = viewFor(v, HZ);
  drawSky(s, v, t, p?.horizon ?? HZ);
  const skyBg = written.on ? s.bg.slice() : new Uint8Array(0);
  if (p) {
    drawView(s, p, v, t);
    drawAir(s, v, t);
  } else drawIndoors(s, v);
  if (written.on) writeVista(s, v, t, HZ, skyBg);
  drawGround(s, v, t);
  if (p) drawViewNear(s, p, v, t);
  if (!drawSetPiece(s, v, t)) drawProps(s, v, t);
}

/**
 * Below the streets: a brick vault going back into the dark, arch after arch, the feed pipes along
 * both walls with their brass tags, alcove lamps on the dead lines, and the oil channel down the
 * middle. Drowned, the water stands to the springing of the arches and the grates let down light.
 */
function drawUnder(s: Screen, v: Vista, t: number): void {
  const drowned = v.under === 'drowned';
  const vx = 52;
  const vy = 19;
  for (let y = 3; y < ROWS; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = grainAt(x, y) < 0.05 ? INK.panel : INK.ink;
  // The channel and the floor, converging on the dark.
  for (let y = vy + 1; y < 40; y++) {
    const k = (y - vy) / (40 - vy);
    const half = 3 + k * 26;
    const floorHalf = 10 + k * 90;
    for (let x = Math.floor(vx - floorHalf); x <= vx + floorHalf; x++) {
      if (x < 0 || x >= COLS) continue;
      const inChannel = Math.abs(x - vx) < half;
      const bg = inChannel ? INK.ink : k > 0.6 ? INK.plum : k > 0.3 ? INK.panel : INK.ink;
      s.bg[y * COLS + x] = bg;
      if (inChannel && Math.sin(x * 0.6 + y * 1.7 + t * 1.6) > 0.9) W(s, x, y, '~', INK.brass);
      else if (!inChannel && (x + y * 3) % 9 === 0 && k > 0.3) W(s, x, y, '_', INK.slate);
    }
  }
  // Arches, far to near; each a ring of brick with the walls going down to the floor.
  for (let a = 6; a >= 0; a--) {
    const sc = 1 / (1 + a * 0.6);
    const hw = 74 * sc;
    const spring = vy - 2 * sc;
    const crown = vy - 17 * sc;
    const floor = vy + 21 * sc;
    const ink = a > 3 ? INK.slate : a > 1 ? INK.plum : INK.rose;
    const fill = a > 3 ? INK.panel : INK.plum;
    for (let c = -hw; c <= hw; c += 0.5) {
      const q = c / hw;
      const y = Math.round(spring - Math.sqrt(Math.max(0, 1 - q * q)) * (spring - crown));
      W(s, Math.round(vx + c), y, (Math.round(c) + a) % 3 ? '_' : '|', ink, fill);
      if (a <= 2) W(s, Math.round(vx + c), y - 1, ' ', ink, INK.ink);
    }
    for (let y = Math.round(spring); y <= floor; y++) {
      for (const side of [-1, 1]) {
        const x = Math.round(vx + side * hw);
        W(s, x, y, '|', ink, fill);
        W(s, x - side, y, (y + a) % 2 ? '=' : '_', ink, fill);
      }
    }
    // An alcove lamp at each pier, on a dead line, still fed.
    if (!drowned || a > 4) {
      for (const side of [-1, 1]) {
        const x = Math.round(vx + side * (hw - 2 * sc - 1));
        const y = Math.round(spring + 3 * sc);
        W(s, x, y, 'o', Math.sin(t * 6 + a * 2 + side) > -0.5 ? INK.gold : INK.ember, a > 3 ? INK.panel : INK.brass);
        if (written.on && a < 4) light.add(x, y, 6 * sc + 3, 0.5);
      }
    }
  }
  // The feed pipes, running along both walls into the dark, with their tags.
  for (const side of [-1, 1]) {
    for (const lane of [0, 1]) {
      for (let k = 0.05; k <= 1; k += 0.004) {
        const x = Math.round(vx + side * (74 * k + 2));
        const y = Math.round(vy + (4 + lane * 3) * k);
        if (x >= 0 && x < COLS) W(s, x, y, '=', k > 0.4 ? INK.brass : INK.dust, k > 0.4 ? INK.panel : undefined);
      }
      for (let n = 0; n < 6; n++) {
        const k = 0.3 + n * 0.12;
        const x = Math.round(vx + side * (74 * k + 2));
        const y = Math.round(vy + (4 + lane * 3) * k) + 1;
        W(s, x, y, toScript('aeilnorstu'[(n + lane * 3) % 10]), INK.ink, INK.bone);
      }
    }
  }
  if (drowned) {
    // Under the sea: the water to the springing, a ripple line, light coming down through grates.
    for (let y = vy - 1; y < 40; y++) for (let x = 0; x < COLS; x++) if (grainAt(x, y) < 0.55) s.bg[y * COLS + x] = y < vy + 3 ? INK.slate : INK.panel;
    for (let x = 0; x < COLS; x++) if (Math.sin(x * 0.3 + t) > 0.3) W(s, x, vy - 1, '~', INK.frost);
    for (let i = 0; i < 3; i++) {
      const gx = 20 + i * 45;
      for (let y = 4; y < 38; y++) if (grainAt(gx + y, y) < 0.5) W(s, gx + Math.round((y - 4) * 0.3), y, "'", INK.frost);
    }
    for (let i = 0; i < 20; i++) W(s, Math.floor(h(i, 21) * COLS), Math.round(36 - ((t * (1 + h(i, 22)) * 3 + h(i, 23) * 30) % 32)), 'o', INK.frost);
  } else {
    // Oil drips from the pipe joints.
    for (let i = 0; i < 8; i++) {
      const x = Math.floor(h(i, 31) * COLS);
      const y = 8 + Math.floor(((t * 4 + h(i, 32) * 20) % 24));
      W(s, x, y, "'", INK.brass);
    }
  }
}

/** Indoors there is no view: the dark of a room, for the set piece to furnish. */
function drawIndoors(s: Screen, v: Vista): void {
  if (v.cell.terrain === 'cathedral') return;
  for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < 0.1 ? INK.panel : INK.ink;
  // A window, with the weather outside going past it.
  for (let y = 7; y < 18; y++) for (let c = 0; c < 6; c++) W(s, 112 + c, y, v.outside.rain > 0.1 && (y * 3 + c * 5) % 7 === 0 ? '|' : ' ', INK.frost, y === 7 || c === 0 || c === 5 ? INK.slate : INK.panel);
}

/** What is in the air of a region, over the view: embers riding the wind on the downs, loose letters over the Ink Sea. */
function drawAir(s: Screen, v: Vista, t: number): void {
  const seed = v.cell.seed;
  if (v.cell.region === 'downs') {
    for (let i = 0; i < 18; i++) {
      const x = Math.floor((h(seed, 800 + i) * 200 + t * (6 + h(seed, 820 + i) * 6) * Math.sign(weather.wind || 1)) % (COLS + 20) + COLS + 20) % (COLS + 20) - 10;
      const y = 8 + Math.floor(h(seed, 840 + i) * 18 + Math.sin(t + i) * 1.5);
      W(s, x, y, h(seed, 860 + i) > 0.5 ? '`' : "'", h(seed, 880 + i) > 0.5 ? INK.ember : INK.gold);
    }
  }
  if (v.cell.region === 'inksea') {
    for (let i = 0; i < 30; i++) W(s, Math.floor(h(seed, 100 + i) * COLS), 14 + Math.floor(h(seed, 130 + i) * 14 + Math.sin(t + i)), toScript('aeilnorstu'[i % 10]), INK.dust);
  }
}

// ------------------------------------------------------------------ the story's places, set by hand

/**
 * Drowned Vell, and the Reedways under the sea (Act III on): the tops of the houses Sera walked past,
 * a lamp post or two still standing up out of the water, mooring posts, and nothing burning.
 */
function drownedStreets(s: Screen, v: Vista, t: number): void {
  const seed = v.cell.seed;
  const night = v.light === 'night' || v.light === 'dusk';
  for (let i = 0; i < 5; i++) {
    const x = 2 + i * 19 + Math.floor(h(seed, 20 + i) * 6);
    const w = 10 + Math.floor(h(seed, 30 + i) * 6);
    const rise = 2 + Math.floor(h(seed, 40 + i) * 4);
    for (let r = 0; r < rise; r++) for (let c = r; c < w - r; c++) W(s, x + c, HZ + 1 - rise + r + 1, c === r ? '/' : c === w - r - 1 ? '\\' : ' ', INK.dust, night ? INK.panel : INK.slate);
    if (h(seed, 50 + i) > 0.6) for (let y = HZ - 6 - rise; y < HZ + 1; y++) W(s, x + w / 2, y, y === HZ - 6 - rise ? '^' : '|', INK.dust, night ? INK.panel : INK.slate);
  }
  for (let i = 0; i < 2; i++) {
    const x = 30 + i * 38 + Math.floor(h(seed, 60 + i) * 8);
    for (let y = HZ - 8; y < HZ + 2; y++) W(s, x, y, '|', INK.brass);
    W(s, x, HZ - 9, 'o', INK.slate);
  }
  for (let i = 0; i < 6; i++) W(s, 4 + Math.floor(h(seed, 70 + i) * 88), HZ + 1 + Math.floor(Math.sin(t * 0.8 + i) + 1), '~', INK.frost);
}

/**
 * The Drowned Registry (Act III on): Quire under the sea. The glass roofs are broken arches with
 * the sky through them, the census walls lean half under the water, and ledgers float in the
 * canals with the ink running out of them; frost hangs where Ilm reads to a city that can't hear.
 */
function drownedRegistry(s: Screen, v: Vista, t: number): void {
  const seed = v.cell.seed;
  // What is left of the glass roofs: arches with whole panes gone.
  for (let x = 0; x < COLS; x++) {
    const k = (x % 26) / 25;
    const y = 5 + Math.round((1 - Math.sin(k * Math.PI)) * 6);
    if (h(seed, Math.floor(x / 4) + 7) < 0.35) continue;
    W(s, x, y, x % 26 === 0 ? '|' : h(seed, x + 300) < 0.1 ? '/' : '_', INK.frost);
    if (x % 26 === 0) for (let r = y + 1; r < HZ; r++) if (h(seed, r * 7 + x) > 0.3) W(s, x, r, '|', INK.frost);
  }
  // Census walls, leaning, sunk to their middles; the water line cuts across the names.
  for (let i = 0; i < 3; i++) {
    const x = 3 + i * 30 + Math.floor(h(seed, 20 + i) * 6);
    const lean = (h(seed, 30 + i) - 0.5) * 0.4;
    for (let r = 0; r < 14; r++) {
      const y = HZ - 12 + r;
      const off = Math.round((13 - r) * lean);
      for (let c = 0; c < 18; c++) W(s, x + c + off, y, ' ', INK.dust, y >= HZ ? INK.slate : INK.bone);
      if (y < HZ && r % 2 === 0) inscribe(s, x + 1 + off, y, 16, 'name born died entered ', y >= HZ - 2 ? INK.frost : INK.dust, y * 5 + i);
    }
  }
  // Ledgers afloat, drifting, their ink running into the water behind them.
  for (let i = 0; i < 9; i++) {
    const x = Math.floor((h(seed, 50 + i) * 150 + t * (0.8 + h(seed, 60 + i))) % COLS);
    const y = HZ + 1 + Math.floor(h(seed, 70 + i) * 5);
    W(s, x, y, '=', INK.bone);
    W(s, x + 1, y, '=', INK.bone);
    for (let k = 1; k < 4; k++) W(s, x - k, y, '~', k === 1 ? INK.dust : INK.slate);
  }
  // Frost, hanging in the air over the canal.
  for (let i = 0; i < 14; i++) {
    const x = 20 + Math.floor(h(seed, 90 + i) * 70 + Math.sin(t * 0.4 + i) * 2);
    const y = 12 + Math.floor(h(seed, 110 + i) * 14 + Math.cos(t * 0.3 + i));
    W(s, x, y, i % 3 ? '.' : '*', INK.frost);
  }
  if (written.on) light.add(55, 20, 26, 0.35);
}

function box(s: Screen, x: number, y: number, w: number, hh: number, bg: number, edge?: number): void {
  for (let r = 0; r < hh; r++) {
    for (let c = 0; c < w; c++) {
      const e = edge !== undefined && (r === 0 || c === 0 || c === w - 1);
      W(s, x + c, y + r, e ? (r === 0 ? '_' : '|') : ' ', edge ?? INK.dust, bg);
    }
  }
}

function fireAt(s: Screen, x: number, y: number, w: number, t: number, big = 1): void {
  for (let i = 0; i < 10 * big; i++) {
    const fx = x + Math.floor(h(i, 3) * w);
    const fy = y - Math.floor(h(i, 5) * 4 * big + Math.sin(t * 7 + i) * 1.4);
    W(s, fx, fy, ['^', '*', '`', "'"][i % 4], [INK.gold, INK.ember, INK.rose, INK.paper][(i + Math.floor(t * 6)) % 4]);
  }
  if (written.on) light.add(x + w / 2, y - 2, 18 + w, 0.95, 0.1 * Math.sin(t * 8));
}

/**
 * Each story place has its own set, drawn over the cell's skyline. Returns false where a place has no
 * set of its own (the cell's props are drawn instead).
 */
export function drawSetPiece(s: Screen, v: Vista, t: number): boolean {
  const lm = v.cell.landmark;
  const night = v.light === 'night' || v.light === 'dusk';
  if (v.act >= 3 && (lm === 'quire' || lm === 'stacks' || lm === 'lanternroom')) {
    drownedRegistry(s, v, t);
    return true;
  }
  if (v.act >= 3 && (lm === 'steps' || lm === 'market' || lm === 'bridge' || lm === 'row' || lm === 'reedways')) {
    drownedStreets(s, v, t);
    return true;
  }
  switch (lm) {
    case 'steps': {
      // The Ferry Steps: stone stairs running down into the river from the left, mooring posts, the
      // ferrymen's poles, and Odalys's pyre barge burning on the water.
      for (let k = 0; k < 10; k++) {
        const x = k * 7;
        const y = 12 + k * 2;
        for (let r = y; r < HZ + 2; r++) for (let c = 0; c < 8; c++) W(s, x + c, r, r === y ? '=' : (r - y) % 2 ? ' ' : '_', r === y ? (night ? INK.dust : INK.bone) : INK.slate, night ? INK.slate : INK.dust);
      }
      for (let i = 0; i < 4; i++) for (let y = HZ - 4; y < HZ + 3; y++) W(s, 72 + i * 6, y, '#', INK.brass);
      for (let i = 0; i < 3; i++) for (let y = 6 + i * 2; y < HZ + 2; y++) W(s, 40 + i * 17 + Math.round((y - 6) * 0.2), y, '/', INK.brass);
      const bx = 14;
      for (let c = 0; c < 26; c++) W(s, bx + c, HZ + 2, c === 0 ? '\\' : c === 25 ? '/' : '_', INK.brass, INK.plum);
      for (let c = 2; c < 24; c += 3) W(s, bx + c, HZ + 1, '=', INK.bone);
      fireAt(s, bx + 4, HZ, 18, t, 2);
      return true;
    }
    case 'market': {
      // The Oil Market: great brass-banded vats, pipes between them, striped stall awnings, drums.
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 22;
        const top = 12 + (i % 2) * 3;
        box(s, x, top, 14, HZ + 1 - top, INK.plum);
        for (let r = top + 2; r < HZ; r += 5) for (let c = 0; c < 14; c++) W(s, x + c, r, '=', INK.brass);
        for (let c = 0; c < 14; c++) W(s, x + c, top, c % 2 ? '-' : '_', INK.brass);
        if (i < 3) for (let c = 14; c < 22; c++) W(s, x + c, top + 4, '=', INK.slate);
        W(s, x + 7, top - 1, 'o', night ? INK.ember : INK.slate);
      }
      for (let i = 0; i < 3; i++) {
        const x = 8 + i * 30;
        for (let c = 0; c < 12; c++) W(s, x + c, 22, c % 2 ? '\\' : '/', c % 4 < 2 ? INK.rose : INK.bone);
        W(s, x, 23, '|', INK.brass);
        W(s, x + 11, 23, '|', INK.brass);
      }
      for (let i = 0; i < 6; i++) box(s, 4 + i * 14, HZ - 2, 4, 3, INK.ember, INK.brass);
      // Oil on the water: a slick that catches the light.
      for (let x = 0; x < 96; x++) if (Math.sin(x * 0.3 + t) > 0.6) W(s, x, HZ + 2, '~', [INK.rose, INK.gold, INK.teal, INK.lilac][x % 4]);
      return true;
    }
    case 'court':
    case 'choir': {
      drawNave(s, v, t);
      if (lm === 'choir') {
        // The Drowned Choir's organ, its pipes standing out of the water at the far end.
        for (let i = 0; i < 9; i++) for (let y = 5 + (i % 3); y < 14; y++) W(s, 40 + i * 2 + (i > 4 ? 3 : 0), y, '|', i % 2 ? INK.bone : INK.dust);
      }
      return true;
    }
    case 'clock': {
      // Inside the Clock Tower: the back of the great dial, its numerals mirrored, gears and the bell.
      for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < 0.12 ? INK.slate : INK.panel;
      for (let r = -9; r <= 9; r++) {
        for (let c = -16; c <= 16; c++) {
          const d = Math.sqrt((c / 1.7) ** 2 + r * r);
          if (d > 9.4) continue;
          W(s, 48 + c, 14 + r, d > 8.6 ? 'o' : ' ', INK.bone, d > 8.6 ? undefined : INK.panel);
        }
      }
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        W(s, Math.round(48 - Math.cos(a) * 13), Math.round(14 + Math.sin(a) * 7.5), 'XIIVXIIVXIIV'[k], INK.dust);
      }
      W(s, 48, 13, '|', INK.bone);
      W(s, 48, 12, '|', INK.bone);
      W(s, 47, 14, '/', INK.bone);
      for (let i = 0; i < 3; i++) {
        const cx = 8 + i * 70;
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2 + (i % 2 ? 0.2 : -0.2) * t;
          W(s, Math.round(cx + Math.cos(a) * 8), Math.round(24 + Math.sin(a) * 4.5), k % 2 ? '#' : 'o', INK.brass);
        }
      }
      return true;
    }
    case 'row': {
      // Lampwrights' Row: workshop fronts with shades hung in every window, cut and uncut.
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 24;
        box(s, x, 10, 20, HZ + 1 - 10, INK.panel, INK.slate);
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 4; c++) {
            const sx = x + 2 + c * 4;
            const sy = 13 + r * 5;
            W(s, sx, sy, '/', INK.brass);
            W(s, sx + 1, sy, '_', INK.brass);
            W(s, sx + 2, sy, '\\', INK.brass);
            W(s, sx + 1, sy + 1, toScript('aeilnorst'[(i + r + c) % 9]), INK.gold, (i + r + c) % 3 ? INK.ink : INK.brass);
          }
        }
        if (i === 1) inscribe(s, x + 6, 10, 8, 'aubel', INK.paper);
      }
      return true;
    }
    case 'hall': {
      // The Lamplighters' Hall, water to the knee: hooks of lamps, a long table, the tall doors.
      for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < 0.1 ? INK.panel : INK.ink;
      for (let x = 4; x < 92; x += 5) {
        W(s, x, 8, 'J', INK.brass);
        W(s, x, 9, 'o', (x * 3) % 7 === 0 ? INK.gold : INK.slate);
      }
      box(s, 70, 6, 14, HZ - 6, INK.slate, INK.brass);
      for (let c = 0; c < 40; c++) W(s, 14 + c, HZ - 2, '_', INK.brass);
      W(s, 14, HZ - 1, '|', INK.brass);
      W(s, 53, HZ - 1, '|', INK.brass);
      return true;
    }
    case 'bridge': {
      // The Lamplighters' Bridge: one stone arch over the canal.
      for (let c = 0; c < 96; c++) {
        const y = 18 + Math.round((((c - 48) / 48) ** 2) * 6);
        for (let r = y; r < y + 3; r++) W(s, c, r, r === y ? '=' : ' ', INK.dust, INK.slate);
      }
      for (let c = 20; c < 76; c++) {
        const y = 21 + Math.round(Math.sqrt(Math.max(0, 1 - ((c - 48) / 28) ** 2)) * -0) + Math.round((1 - Math.sqrt(Math.max(0, 1 - ((c - 48) / 28) ** 2))) * 8);
        W(s, c, y + 3, '_', INK.dust);
      }
      return true;
    }
    case 'tollhouse': {
      // Inside the Tollhouse: every wall papered with names paid as fares, never read aloud.
      for (let y = 3; y < HZ; y++) inscribe(s, 0, y, COLS, 'fare paid by a name nobody will read ', y % 2 ? INK.dust : INK.slate, y * 11);
      for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = INK.panel;
      for (let i = 0; i < 6; i++) for (let y = 3; y < HZ + 2; y++) W(s, 6 + i * 16, y, '|', INK.brass, INK.ink);
      return true;
    }
    case 'reedways': {
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 24;
        box(s, x, 12, 16, 8, INK.panel, INK.dust);
        for (let c = 0; c < 16; c++) W(s, x + c, 11, c < 8 ? '/' : '\\', INK.dust);
        for (let y = 20; y < HZ + 2; y++) {
          W(s, x + 1, y, '|', INK.brass);
          W(s, x + 14, y, '|', INK.brass);
        }
        for (let y = 20; y < HZ; y++) W(s, x + 8, y, y % 2 ? '#' : '-', INK.dust);
        if (night) W(s, x + 4, 15, ':', INK.gold, INK.brass);
        for (let c = 0; c < 10; c++) W(s, x + 3 + c, 21 + Math.round(Math.sin(c * 0.6) * 0.6), '+', INK.slate);
      }
      return true;
    }
    case 'kilnhold':
    case 'greatkiln': {
      // A ring of standing stones pressed with ash-names; in the middle, the kiln.
      for (let i = 0; i < 7; i++) {
        const x = 4 + i * 13;
        const hh = 7 + (i % 3) * 2;
        box(s, x, HZ + 1 - hh, 4, hh, INK.dust);
        for (let r = 0; r < hh - 1; r += 2) W(s, x + 1, HZ + 1 - hh + r + 1, toScript('ash'[r % 3]), INK.ink, INK.dust);
      }
      if (lm === 'greatkiln') {
        for (let r = 0; r < 14; r++) {
          const half = Math.round(Math.sqrt(Math.max(0, 196 - (14 - r) ** 2)) * 1.3);
          for (let c = -half; c <= half; c++) W(s, 48 + c, HZ - 14 + r, ' ', INK.ember, (c + r) % 4 ? INK.plum : INK.rose);
        }
        for (let r = 0; r < 6; r++) for (let c = -5; c <= 5; c++) W(s, 48 + c, HZ - 6 + r, ['^', '*', ' '][(r * 7 + c + Math.floor(t * 9)) % 3 & 3] ?? ' ', INK.gold, INK.ember);
        fireAt(s, 43, HZ - 14, 10, t, 1.5);
      } else fireAt(s, 44, HZ, 8, t);
      return true;
    }
    case 'watchtower': {
      box(s, 40, 5, 10, HZ + 1 - 5, INK.slate, INK.dust);
      for (let y = 8; y < HZ; y += 4) W(s, 44, y, ':', night ? INK.gold : INK.ink, INK.ink);
      fireAt(s, 41, 5, 8, t, 1.4);
      return true;
    }
    case 'cinder': {
      // Cinder's camp: a fire, ragged shelters, and the Nameburnt around it, charcoal-dark.
      fireAt(s, 42, HZ, 10, t, 1.6);
      for (let i = 0; i < 3; i++) {
        const x = 6 + i * 32;
        for (let r = 0; r < 6; r++) for (let c = -r; c <= r; c++) W(s, x + 8 + c, HZ - 6 + r, c === -r ? '/' : c === r ? '\\' : ' ', INK.dust, INK.panel);
      }
      for (let i = 0; i < 5; i++) {
        const x = 26 + i * 9;
        box(s, x, HZ - 6, 3, 6, INK.ink);
        W(s, x + 1, HZ - 7, 'o', INK.ink, INK.ink);
        W(s, x + 1, HZ - 5, '.', INK.ember);
      }
      return true;
    }
    case 'brinehouses': {
      // The brine-houses: tanks of green water, each with an elder sitting very still inside.
      for (let i = 0; i < 4; i++) {
        const x = 3 + i * 23;
        box(s, x, 14, 18, HZ + 1 - 14, INK.teal, INK.frost);
        box(s, x + 6, 19, 5, 6, INK.sage);
        W(s, x + 8, 18, 'o', INK.bone, INK.sage);
        for (let k = 0; k < 4; k++) W(s, x + 2 + k * 4, 15 + Math.round(Math.sin(t + k + i) * 0.6), 'o', INK.frost);
      }
      return true;
    }
    case 'saltmere': {
      for (let i = 0; i < 5; i++) {
        const x = 4 + i * 18;
        for (let r = 0; r < 6; r++) for (let c = -r; c <= r; c++) W(s, x + c, HZ - 5 + r, c === -r ? '/' : c === r ? '\\' : ' ', INK.bone, INK.paper);
      }
      // A wind-pump, turning.
      for (let y = 8; y < HZ; y++) W(s, 84, y, '|', INK.brass);
      for (let k = 0; k < 4; k++) {
        const a = t * 2 + (k * Math.PI) / 2;
        for (let r = 1; r < 6; r++) W(s, Math.round(84 + Math.cos(a) * r * 1.7), Math.round(8 + Math.sin(a) * r), '*', INK.bone);
      }
      return true;
    }
    case 'motherpane': {
      // The Mother Pane: one tree of glass far bigger than the rest, faces in its facets.
      for (let r = 0; r < 20; r++) {
        for (let c = -r * 2; c <= r * 2; c++) {
          const glint = Math.sin(t * 1.3 + c * 0.7 + r) > 0.9;
          W(s, 48 + c, 3 + r, c === -r * 2 ? '/' : c === r * 2 ? '\\' : glint ? '*' : (c + r) % 9 === 0 ? 'o' : ' ', glint ? INK.paper : INK.bone, (c + r) % 3 ? INK.lilac : INK.frost);
        }
      }
      for (let y = 23; y < HZ + 2; y++) for (let c = -2; c <= 2; c++) W(s, 48 + c, y, '|', INK.lilac, INK.plum);
      return true;
    }
    case 'quire': {
      // Quire: glass roofs over the canal in long arches overhead, census pages on every wall.
      for (let x = 0; x < COLS; x++) {
        const k = (x % 24) / 23;
        const y = 4 + Math.round(Math.sin(k * Math.PI) * -0 + (1 - Math.sin(k * Math.PI)) * 5);
        W(s, x, y, x % 24 === 0 ? '|' : '_', INK.frost);
        for (let r = y + 1; r < y + 2; r++) W(s, x, r, ' ', INK.frost, INK.panel);
      }
      for (let i = 0; i < 4; i++) {
        const x = 2 + i * 24;
        box(s, x, 12, 20, HZ + 1 - 12, night ? INK.dust : INK.bone);
        for (let y = 13; y < HZ; y += 2) inscribe(s, x + 1, y, 18, 'name born died entered ', night ? INK.slate : INK.dust, y * 5 + i);
      }
      return true;
    }
    case 'lanternroom': {
      // The Lantern Room: Sera's lamp in a brass soot-collector, and the glass cell.
      for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < 0.15 ? INK.panel : INK.ink;
      box(s, 40, 8, 16, 18, INK.brass, INK.gold);
      for (let y = 4; y < 8; y++) W(s, 47, y, '|', INK.brass);
      W(s, 48, 18, 'o', INK.gold, INK.brass);
      fireAt(s, 45, 18, 6, t);
      for (let y = 6; y < HZ; y++) {
        W(s, 6, y, '|', INK.frost);
        W(s, 24, y, '|', INK.frost);
      }
      return true;
    }
    case 'everbell':
    case 'shoal': {
      if (lm === 'shoal') {
        for (let c = 0; c < 90; c++) {
          const y = HZ - 1 - Math.round(Math.sin((c / 90) * Math.PI) * 6);
          for (let r = y; r < HZ + 2; r++) W(s, c, r, ' ', INK.dust, INK.slate);
        }
        return true;
      }
      // The Ever-Bell in its frame: bigger than a house.
      box(s, 20, 4, 3, HZ - 3, INK.brass);
      box(s, 72, 4, 3, HZ - 3, INK.brass);
      for (let c = 20; c < 75; c++) W(s, c, 4, '=', INK.brass);
      for (let r = 0; r < 20; r++) {
        const half = Math.round(6 + r * 0.9 + (r > 16 ? (r - 16) * 2 : 0));
        for (let c = -half; c <= half; c++) W(s, 48 + c, 6 + r, ' ', INK.gold, c < -half + 2 ? INK.gold : c > half - 3 ? INK.ember : INK.brass);
      }
      inscribe(s, 36, 16, 25, 'every name in the river ', INK.ink, 0);
      return true;
    }
    case 'still': {
      // The Still: neat cottages in a row, window boxes, a calm street; nobody visiting anybody.
      for (let i = 0; i < 5; i++) {
        const x = 2 + i * 19;
        box(s, x, 16, 16, HZ + 1 - 16, INK.bone, INK.dust);
        for (let c = 0; c < 16; c++) W(s, x + c, 15, c < 8 ? '/' : '\\', INK.rose);
        box(s, x + 6, 22, 4, HZ + 1 - 22, INK.sage);
        W(s, x + 2, 19, '*', INK.rose);
        W(s, x + 12, 19, '*', INK.gold);
      }
      return true;
    }
    case 'inksea': {
      // The Leviathan, far off: a serpent made of loose letters, rising and going under.
      for (let k = 0; k < 120; k++) {
        const x = 10 + k * 0.7;
        const y = 18 - Math.sin(k * 0.09 + t * 0.4) * 6;
        if (y < HZ - 1) W(s, Math.round(x), Math.round(y), toScript('abcdefghijklmnopqrstuvwxyz'[k % 26]), k % 7 ? INK.slate : INK.rose);
      }
      return true;
    }
    case 'edge': {
      // The sea's edge: the aether rising, the first blooms opening in the air.
      for (let i = 0; i < 26; i++) {
        const x = Math.floor(h(i, 9) * 96);
        const y = HZ - ((t * (2 + h(i, 4) * 3) + h(i, 7) * 30) % 26);
        W(s, x, Math.round(y), '*', [INK.paper, INK.gold, INK.bone, INK.lilac][i % 4]);
        W(s, x - 1, Math.round(y), '(', INK.lilac);
        W(s, x + 1, Math.round(y), ')', INK.lilac);
      }
      return true;
    }
  }
  return false;
}

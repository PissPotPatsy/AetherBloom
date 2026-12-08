import { COLS, INK, ROWS, Screen, bayerAt, toScript } from './render';
import { fine, paintMoon } from './fine';
import { Cell, Region, Terrain } from './world';
import { WeatherSet, weather } from './weather';
import { darker, hash3, inscribe, light, written } from './written';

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

function drawSky(s: Screen, v: Vista, t: number): void {
  const { cell } = v;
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
  const bands: Record<DayLight, Array<[number, number, number, number]>> = {
    night: [[3, HZ, INK.ink, INK.panel]],
    dusk: [
      [3, 14, INK.ink, INK.panel],
      [14, 23, INK.panel, INK.plum],
      [23, HZ, INK.plum, INK.rose],
    ],
    dawn: [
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
      const p = (y - y0) / Math.max(1, y1 - y0);
      for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < (v.light === 'night' ? p * 0.5 : p) ? b : a;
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
        if (bayerAt(x, y) < k) s.bg[y * COLS + x] = k > 0.55 ? top : under;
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
      if (v.light === 'night' && h(cell.seed, 9) > 0.25) {
        const mx = 70 + Math.floor(h(cell.seed, 10) * 70);
        const my = 7 + Math.floor(h(cell.seed, 11) * 5);
        if (s.fineOn) {
          paintMoon(fine, mx, my);
          fine.resolve(s, -1);
        } else for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) if (Math.hypot(r, c) <= 4.3) W(s, mx + c, my + r, Math.hypot(r, c) > 3.3 ? 'o' : '.', Math.hypot(r, c) > 3.3 ? INK.bone : INK.dust);
        if (written.on) light.add(mx, my + 10, 40, 0.3);
      }
    }
    if (v.light === 'day' || v.light === 'dawn') {
      const sx = 30 + Math.floor(h(cell.seed, 12) * 100);
      const sy = v.light === 'dawn' ? 24 : 8;
      for (let r = -3; r <= 3; r++) for (let c = -5; c <= 5; c++) if ((c / 5) ** 2 + (r / 3) ** 2 <= 1) W(s, sx + c, sy + r, ' ', INK.paper, (c / 5) ** 2 + (r / 3) ** 2 > 0.5 ? INK.gold : INK.paper);
      if (written.on) light.add(sx, sy + 12, 90, 0.7);
      // A few clouds by day.
      for (let i = 0; i < 5; i++) {
        const cx = Math.floor(((h(cell.seed, 500 + i) * 200 + t * 1.5) % 200) - 20);
        const cy = 6 + Math.floor(h(cell.seed, 510 + i) * 10);
        for (let k = 0; k < 14; k++) W(s, cx + k, cy + (k % 5 === 0 ? -1 : 0), ' ', INK.paper, k % 3 ? INK.paper : INK.bone);
      }
    }
  }
}

// ------------------------------------------------------------------ the far skyline, by region

const dark = (v: Vista): boolean => v.light === 'night' || v.light === 'dusk';

function farInk(v: Vista, near = false): number {
  if (v.light === 'day') return near ? INK.dust : INK.lilac;
  if (v.light === 'dawn') return near ? INK.slate : INK.plum;
  return near ? INK.panel : INK.slate;
}

function drawFar(s: Screen, v: Vista, t: number): void {
  const { cell } = v;
  const seed = cell.seed;
  const ink = farInk(v);
  const r: Region = cell.region;
  if (cell.terrain === 'cathedral') return; // indoors
  switch (r) {
    case 'vell': {
      // Narrow houses shoulder to shoulder, gabled, a few still lit; spires; the Court's two towers if it is near.
      let x = -Math.floor(h(seed, 1) * 8);
      let i = 0;
      while (x < COLS) {
        const w = 6 + Math.floor(h(seed, 20 + i) * 9);
        const top = HZ - 5 - Math.floor(h(seed, 60 + i) * 9);
        for (let c = 0; c < w; c++) {
          const peak = Math.min(c, w - 1 - c);
          const roof = top - Math.min(3, peak);
          for (let y = roof; y < HZ; y++) if (x + c >= 0 && x + c < COLS && y >= 3) s.bg[y * COLS + x + c] = ink;
        }
        const litFrac = v.act === 1 ? 0.12 : 0.4;
        for (let k = 0; k < 3; k++) {
          const wx = x + 1 + Math.floor(h(seed, 100 + i * 3 + k) * Math.max(1, w - 2));
          const wy = top + 1 + Math.floor(h(seed, 160 + i * 3 + k) * 4);
          if (h(seed, 220 + i * 3 + k) < litFrac && dark(v)) {
            W(s, wx, wy, ':', INK.gold, INK.brass);
            if (written.on) light.add(wx, wy, 5, 0.35);
          } else W(s, wx, wy, ' ', INK.ink, INK.ink);
        }
        x += w + (h(seed, 260 + i) > 0.7 ? 1 : 0);
        i++;
      }
      for (let k = 0; k < 2; k++) {
        const sx = Math.floor(h(seed, 300 + k) * COLS);
        const sh = 14 + Math.floor(h(seed, 310 + k) * 8);
        F(s, sx, HZ - sh, 3, sh, ink);
        W(s, sx + 1, HZ - sh - 1, '|', INK.dust);
        W(s, sx + 1, HZ - sh - 2, '*', INK.brass);
      }
      if (cell.landmark === 'clock' || (cell.x === 3 && cell.y === 8)) {
        // The Clock Tower: a tall shaft, its face stopped at the hour the lamps went out.
        F(s, 70, 6, 12, HZ - 6, farInk(v, true));
        for (let r2 = -3; r2 <= 3; r2++) for (let c = -4; c <= 4; c++) if ((c / 4) ** 2 + (r2 / 3) ** 2 <= 1) W(s, 76 + c, 10 + r2, (c / 4) ** 2 + (r2 / 3) ** 2 > 0.6 ? 'o' : ' ', INK.bone, INK.ink);
        W(s, 76, 9, '|', INK.bone);
        W(s, 77, 10, '/', INK.bone);
      }
      break;
    }
    case 'reedways': {
      // Houses on stilts over the water, and reed beds.
      for (let i = 0; i < 7; i++) {
        const x = Math.floor(h(seed, 20 + i) * 150);
        const w = 8 + Math.floor(h(seed, 30 + i) * 8);
        const top = 14 + Math.floor(h(seed, 40 + i) * 6);
        F(s, x, top, w, 5, ink);
        for (let c = 0; c < w; c++) W(s, x + c, top - 1, c === 0 ? '/' : c === w - 1 ? '\\' : '_', INK.dust);
        for (let y = top + 5; y < HZ + 1; y++) {
          W(s, x + 1, y, '|', INK.dust);
          W(s, x + w - 2, y, '|', INK.dust);
        }
        if (dark(v) && h(seed, 50 + i) > 0.4) W(s, x + 2 + Math.floor(w / 3), top + 2, ':', INK.gold, INK.brass);
      }
      for (let x = 0; x < COLS; x++) if (h(seed, 600 + x) > 0.55) for (let y = HZ - 1 - Math.floor(h(seed, 700 + x) * 4); y < HZ + 1; y++) W(s, x, y, h(seed, x + y) > 0.5 ? '|' : '/', INK.sage);
      break;
    }
    case 'downs': {
      // The moor: long low swells, standing stones on the skyline, a watchtower, embers riding the wind.
      for (let x = 0; x < COLS; x++) for (let y = ridge(seed, x, HZ - 2, 10); y < HZ; y++) if (y >= 3) s.bg[y * COLS + x] = v.light === 'day' ? INK.sage : INK.plum;
      for (let i = 0; i < 5; i++) {
        const x = 10 + Math.floor(h(seed, 20 + i) * 140);
        const base = ridge(seed, x, HZ - 2, 10);
        const sh = 3 + Math.floor(h(seed, 30 + i) * 4);
        F(s, x, base - sh, 2, sh, INK.dust);
      }
      if (cell.landmark === 'watchtower' || h(seed, 7) > 0.7) {
        const x = 20 + Math.floor(h(seed, 8) * 110);
        const base = ridge(seed, x, HZ - 2, 10);
        F(s, x, base - 12, 4, 12, ink);
        W(s, x + 1, base - 13, '^', INK.dust);
        if (dark(v)) W(s, x + 1, base - 10, '*', INK.ember);
      }
      for (let i = 0; i < 18; i++) {
        const x = Math.floor((h(seed, 800 + i) * 200 + t * (6 + h(seed, 820 + i) * 6)) % (COLS + 20)) - 10;
        const y = 8 + Math.floor(h(seed, 840 + i) * 18 + Math.sin(t + i) * 1.5);
        W(s, x, y, h(seed, 860 + i) > 0.5 ? '`' : "'", h(seed, 880 + i) > 0.5 ? INK.ember : INK.gold);
      }
      break;
    }
    case 'saltmere': {
      // Flat to the edge of the world: low drying sheds, and the pans shining white.
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(h(seed, 20 + i) * 150);
        const w = 7 + Math.floor(h(seed, 30 + i) * 10);
        F(s, x, HZ - 4, w, 4, ink);
        for (let c = 0; c < w; c++) W(s, x + c, HZ - 5, c < w / 2 ? '/' : '\\', INK.dust);
      }
      for (let y = HZ - 2; y < HZ; y++) for (let x = 0; x < COLS; x++) if (h(seed, x * 7 + y) > 0.6) W(s, x, y, '-', v.light === 'day' ? INK.paper : INK.bone);
      break;
    }
    case 'orchard': {
      // Glass trees: violet crowns of facets, light breaking through them.
      for (let i = 0; i < 9; i++) {
        const x = Math.floor(h(seed, 20 + i) * 156);
        const top = 10 + Math.floor(h(seed, 30 + i) * 8);
        const w = 5 + Math.floor(h(seed, 40 + i) * 5);
        for (let r2 = 0; r2 < w; r2++) {
          for (let c = -r2; c <= r2; c++) {
            const glint = Math.sin(t * 1.5 + x + r2 + c) > 0.85;
            W(s, x + c, top + r2, c === -r2 ? '/' : c === r2 ? '\\' : glint ? '*' : ' ', glint ? INK.paper : INK.frost, (c + r2) % 3 ? INK.lilac : INK.plum);
          }
        }
        for (let y = top + w; y < HZ; y++) W(s, x, y, '|', INK.lilac);
      }
      break;
    }
    case 'quire': {
      // The Registry City: glass roofs over the canals in arches, and houses papered in census pages.
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(h(seed, 20 + i) * 150);
        const w = 10 + Math.floor(h(seed, 30 + i) * 10);
        const top = 12 + Math.floor(h(seed, 40 + i) * 8);
        F(s, x, top, w, HZ - top, ink);
        for (let y = top + 1; y < HZ; y += 2) inscribe(s, x + 1, y, w - 2, 'name born died name born died ', v.light === 'day' ? INK.bone : INK.dust, y * 3);
      }
      for (let x = 0; x < COLS; x += 12) for (let k = 0; k < 12; k++) {
        const y = 16 - Math.round(Math.sin((k / 11) * Math.PI) * 4);
        W(s, x + k, y, k === 0 ? '(' : k === 11 ? ')' : '_', INK.frost);
      }
      break;
    }
    case 'bellwold': {
      // Hill towns crowded with bell towers.
      for (let x = 0; x < COLS; x++) for (let y = ridge(seed, x, HZ - 3, 12); y < HZ; y++) if (y >= 3) s.bg[y * COLS + x] = v.light === 'day' ? INK.sage : INK.slate;
      for (let i = 0; i < 8; i++) {
        const x = 6 + Math.floor(h(seed, 20 + i) * 148);
        const base = ridge(seed, x, HZ - 3, 12);
        const th = 6 + Math.floor(h(seed, 30 + i) * 8);
        F(s, x, base - th, 3, th, ink);
        W(s, x, base - th - 1, '/', INK.dust);
        W(s, x + 1, base - th - 1, 'A', INK.brass);
        W(s, x + 2, base - th - 1, '\\', INK.dust);
      }
      break;
    }
    case 'mouth':
    case 'sea':
    case 'still': {
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(h(seed, 20 + i) * 150);
        const w = 6 + Math.floor(h(seed, 30 + i) * 14);
        for (let c = 0; c < w; c++) W(s, x + c, HZ - 1 - Math.round(Math.sin((c / w) * Math.PI) * 2), ' ', ink, ink);
      }
      if (cell.landmark === 'choir' || (r === 'sea' && v.act >= 4 && h(seed, 3) > 0.5)) drawCathedralFar(s, 60, v, t);
      break;
    }
    case 'inksea': {
      // Shards of land, black on black, and loose letters floating.
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(h(seed, 20 + i) * 150);
        const hh = 3 + Math.floor(h(seed, 30 + i) * 7);
        for (let k = 0; k < hh; k++) W(s, x + k, HZ - hh + k, '/', INK.slate, INK.ink);
      }
      for (let i = 0; i < 30; i++) W(s, Math.floor(h(seed, 100 + i) * COLS), 14 + Math.floor(h(seed, 130 + i) * 14 + Math.sin(t + i)), toScript('aeilnorstu'[i % 10]), INK.dust);
      break;
    }
    case 'edge':
      break;
    default: {
      // The river country: hedgerows, round trees, a far hill.
      for (let x = 0; x < COLS; x++) for (let y = ridge(seed, x, HZ - 1, 5); y < HZ; y++) if (y >= 3) s.bg[y * COLS + x] = v.light === 'day' ? INK.sage : INK.panel;
      const trees = cell.terrain === 'woods' ? 22 : 8;
      for (let i = 0; i < trees; i++) {
        const x = Math.floor(h(seed, 20 + i) * 156);
        const base = ridge(seed, x, HZ - 1, 5);
        const rr = 2 + Math.floor(h(seed, 30 + i) * 3);
        for (let r2 = -rr; r2 <= rr; r2++) for (let c = -rr * 2; c <= rr * 2; c++) if ((c / (rr * 2)) ** 2 + (r2 / rr) ** 2 <= 1) W(s, x + c, base - rr - 2 + r2, ' ', INK.teal, (c + r2) % 4 ? (v.light === 'day' ? INK.teal : INK.slate) : INK.panel);
        W(s, x, base - 1, '|', INK.dust);
      }
    }
  }
}

function drawCathedralFar(s: Screen, x: number, v: Vista, t: number): void {
  // The Drowned Choir, risen: two towers, a nave, the rose window still burning lilac.
  const ink = farInk(v, true);
  F(s, x, 8, 6, HZ - 8, ink);
  F(s, x + 30, 8, 6, HZ - 8, ink);
  F(s, x + 6, 14, 24, HZ - 14, ink);
  for (let c = 0; c < 24; c++) W(s, x + 6 + c, 13 - Math.min(c, 23 - c) / 4, '^', INK.dust);
  for (let r = -3; r <= 3; r++) for (let c = -5; c <= 5; c++) if ((c / 5) ** 2 + (r / 3) ** 2 <= 1) W(s, x + 18 + c, 18 + r, (c + r) % 2 ? '*' : 'o', Math.sin(t * 2 + c) > 0 ? INK.lilac : INK.plum, INK.ink);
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
        F(s, x, HZ + 1 - hh, 3, hh, INK.dust);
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
      for (let i = 0; i < 3; i++) {
        const x = 6 + i * 28;
        for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) W(s, x + c, HZ - 7 + r, c === 0 || c === 11 ? '|' : r === 0 ? '_' : ' ', INK.frost, r === 0 ? undefined : INK.teal);
        W(s, x + 5, HZ - 4, 'o', INK.bone);
      }
      break;
    case 'orchard':
    case 'reef':
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 30 + Math.floor(h(seed, 20 + i) * 10);
        for (let r = 0; r < 10; r++) for (let c = -r; c <= r; c++) W(s, x + c, 6 + r, c === -r ? '/' : c === r ? '\\' : Math.sin(t * 2 + c + r) > 0.9 ? '*' : ' ', INK.paper, (c + r) % 2 ? INK.lilac : INK.frost);
        for (let y = 16; y < HZ + 2; y++) W(s, x, y, '|', INK.lilac);
      }
      break;
    case 'stacks':
      // Shelves floor to ceiling, ladders, pages adrift.
      for (let x = 0; x < 96; x += 16) {
        for (let y = 5; y < HZ + 2; y++) {
          W(s, x, y, '|', INK.brass);
          W(s, x + 14, y, '|', INK.brass);
          if (y % 4 === 0) for (let c = 1; c < 14; c++) W(s, x + c, y, '_', INK.brass);
          else for (let c = 1; c < 14; c++) W(s, x + c, y, '|', pick(seed, x * 50 + y * 14 + c, [INK.rose, INK.teal, INK.plum, INK.dust, INK.brass, INK.sage]));
        }
      }
      for (let i = 0; i < 10; i++) W(s, Math.floor((h(seed, 300 + i) * 160 + t * 3) % COLS), 6 + Math.floor(h(seed, 320 + i) * 20 + Math.sin(t + i) * 2), '=', INK.bone);
      break;
    case 'hill':
    case 'belltower':
      for (let i = 0; i < 2; i++) {
        const x = 20 + i * 40 + Math.floor(h(seed, 20 + i) * 10);
        F(s, x, HZ - 16, 7, 18, INK.slate);
        for (let r = 0; r < 4; r++) for (let c = -r; c <= r; c++) W(s, x + 3 + c, HZ - 13 + r, ' ', INK.brass, INK.brass);
        W(s, x + 3, HZ - 9, 'o', INK.gold);
        W(s, x + 3, HZ - 17, '^', INK.dust);
      }
      break;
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
      for (let i = 0; i < 4; i++) {
        const x = Math.floor(h(seed, 20 + i) * 90);
        F(s, x, HZ - 2, 6 + Math.floor(h(seed, 30 + i) * 6), 3, INK.slate);
      }
      break;
  }
}

/** Inside a cathedral: pillars, the rose window, pews in black water, and the weather on the windows. */
function drawNave(s: Screen, v: Vista, t: number): void {
  for (let y = 3; y < HZ; y++) for (let x = 0; x < COLS; x++) s.bg[y * COLS + x] = bayerAt(x, y) < 0.12 ? INK.panel : INK.ink;
  // Tall windows, with the outside weather streaming down them.
  for (let i = 0; i < 5; i++) {
    const x = 8 + i * 32;
    for (let y = 6; y < 22; y++) {
      for (let c = 0; c < 5; c++) {
        const rain = v.outside.rain > 0.1 && (Math.floor(y * 1.7 + c * 3 - t * 18) % 5 === 0);
        W(s, x + c, y, rain ? '|' : ' ', INK.frost, y === 6 ? INK.slate : weather.flash > 0.5 ? INK.lilac : INK.panel);
      }
    }
    W(s, x + 2, 5, '^', INK.slate);
  }
  // Pillars.
  for (let i = 0; i < 6; i++) {
    const x = 2 + i * 32 - 4;
    for (let y = 3; y < HZ + 2; y++) W(s, x, y, '|', INK.slate, INK.panel);
  }
  // The rose window.
  for (let r = -5; r <= 5; r++) {
    for (let c = -9; c <= 9; c++) {
      const d = Math.sqrt((c / 1.7) ** 2 + r * r);
      if (d > 5.3) continue;
      const spoke = Math.abs(Math.atan2(r, c / 1.7) * 4) % 1 < 0.2;
      W(s, 80 + c, 11 + r, spoke ? '*' : d > 4.4 ? 'o' : '.', spoke ? INK.bone : Math.sin(t * 1.5 + d) > 0 ? INK.lilac : INK.plum, INK.ink);
    }
  }
  if (written.on) light.add(80, 18, 30, 0.6);
  // Lamps on the walls, one for each family; nearly all dark.
  for (let x = 2; x < COLS; x += 5) for (let y = 24; y < 28; y += 3) W(s, x, y, 'o', (x * 7 + y) % 23 === 0 ? INK.gold : INK.slate);
}

// ------------------------------------------------------------------ the ground

function water(s: Screen, v: Vista, t: number, y0: number, ink: number, glint: number): void {
  for (let y = y0; y < ROWS; y++) {
    const k = y - y0;
    for (let x = 0; x < COLS; x++) {
      s.bg[y * COLS + x] = bayerAt(x, y) < 0.04 + k * 0.012 ? ink : INK.ink;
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
        saltpan: [v.light === 'day' ? INK.paper : INK.dust, INK.bone, '-._'],
        brine: [INK.slate, INK.frost, '-.'],
        orchard: [INK.plum, INK.lilac, '*.\''],
        stacks: [INK.panel, INK.brass, '_='],
        hill: [v.light === 'day' ? INK.sage : INK.panel, INK.teal, '",'],
        belltower: [v.light === 'day' ? INK.sage : INK.panel, INK.dust, '",.'],
        fields: [v.light === 'day' ? INK.sage : INK.panel, INK.teal, '"\','],
        woods: [INK.panel, INK.teal, '",`'],
        road: [INK.panel, INK.brass, '.-'],
        shore: [v.light === 'day' ? INK.brass : INK.slate, INK.bone, '.~'],
      };
      const [bg, fg, chs] = ground[tr] ?? [INK.panel, INK.slate, '.'];
      for (let y = HZ; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          s.bg[y * COLS + x] = bayerAt(x, y) < 0.15 + (y - HZ) * 0.02 ? fg === INK.sage ? INK.teal : INK.slate : bg;
          const k = h(seed, x * 64 + y);
          if (k > 0.82) W(s, x, y, chs[Math.floor(k * 100) % chs.length], fg);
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
  drawSky(s, v, t);
  const skyBg = written.on ? s.bg.slice() : new Uint8Array(0);
  drawFar(s, v, t);
  if (written.on) writeVista(s, v, t, HZ, skyBg);
  drawGround(s, v, t);
  if (!drawSetPiece(s, v, t)) drawProps(s, v, t);
}

// ------------------------------------------------------------------ the story's places, set by hand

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
  switch (lm) {
    case 'steps': {
      // The Ferry Steps: stone stairs running down into the river from the left, mooring posts, the
      // ferrymen's poles, and Odalys's pyre barge burning on the water.
      for (let k = 0; k < 10; k++) {
        const x = k * 7;
        const y = 12 + k * 2;
        for (let r = y; r < HZ + 2; r++) for (let c = 0; c < 8; c++) W(s, x + c, r, r === y ? '=' : (r - y) % 2 ? ' ' : '_', r === y ? INK.bone : INK.slate, INK.dust);
      }
      for (let i = 0; i < 4; i++) for (let y = HZ - 4; y < HZ + 3; y++) W(s, 72 + i * 6, y, '#', INK.brass);
      for (let i = 0; i < 3; i++) for (let y = 6 + i * 2; y < HZ + 2; y++) W(s, 40 + i * 17 + Math.round((y - 6) * 0.2), y, '/', INK.brass);
      const bx = 14;
      for (let c = 0; c < 26; c++) W(s, bx + c, HZ + 2, c === 0 ? '\\' : c === 25 ? '/' : '_', INK.brass, INK.plum);
      for (let c = 2; c < 24; c += 3) W(s, bx + c, HZ + 1, '=', INK.bone);
      fireAt(s, bx + 3, HZ, 20, t, 3);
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
      // The altar on its steps, the two lamps on it (one lit), and the Choir's loft above.
      box(s, 36, HZ - 3, 22, 4, INK.slate, INK.dust);
      box(s, 40, HZ - 6, 14, 3, INK.panel, INK.bone);
      W(s, 43, HZ - 7, 'o', INK.gold);
      W(s, 50, HZ - 7, 'o', INK.slate);
      if (written.on) light.add(43, HZ - 6, 16, 0.8);
      for (let c = 0; c < COLS; c += 6) W(s, c, 4, c % 12 ? '^' : 'n', INK.slate);
      if (lm === 'choir') {
        // The Drowned Choir's organ, its pipes standing out of the water.
        for (let i = 0; i < 14; i++) for (let y = 4 + (i % 4) * 2; y < 16; y++) W(s, 110 + i * 3, y, '|', i % 2 ? INK.bone : INK.dust);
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
        box(s, x, 12, 20, HZ + 1 - 12, INK.bone);
        for (let y = 13; y < HZ; y += 2) inscribe(s, x + 1, y, 18, 'name born died entered ', INK.dust, y * 5 + i);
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

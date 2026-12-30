// The names of places on the maps of the river country (the road's, journey.ts, and the atlas): printed beside their
// marks, in Vellish until the company or the cursor comes near one or somebody has been there, and then in English.

import { countryCell } from './lit/country';
import { readIf } from './reading';
import { COLS, INK, type Screen } from './render';

interface Place {
  x: number;
  y: number;
  name: string;
}
interface Label {
  place: Place;
  x: number;
  y: number;
  /** There is no room for it among the others: it is there only while somebody is near it. */
  tight?: boolean;
}

/** How near is near, in cells of the country. */
const NEAR = 3;
const LEFT = 1;
const RIGHT = 129;
const TOP = 4;
const FOOT = 37;

/** Where every name goes, so that none lies over another or over a mark: worked out once for a map, with a clear line above and below each. */
function lay(places: Place[], act: number): Label[] {
  const taken = new Set<number>();
  const take = (x: number, y: number, n: number): void => {
    for (let k = 0; k < n; k++) taken.add(y * COLS + x + k);
  };
  const spots = places.map((p) => countryCell(p.x, p.y, act));
  for (const [x, y] of spots) take(x - 1, y, 3);
  const named = new Set<number>();
  const out: Label[] = [];
  places.forEach((place, i) => {
    const [mx, my] = spots[i];
    const n = place.name.length;
    const mid = mx - (n >> 1);
    const room: Array<[number, number]> = [[mx + 3, my], [mx - n - 2, my], [mid, my - 1], [mid, my + 1], [mx + 2, my - 1], [mx + 2, my + 1], [mx - n - 1, my - 1], [mx - n - 1, my + 1], [mid, my - 2], [mid, my + 2]];
    const fits = (x: number, y: number, clear: boolean): boolean => {
      if (x < LEFT || x + n > RIGHT || y < TOP || y >= FOOT) return false;
      for (let k = -1; k <= n; k++) {
        if (taken.has(y * COLS + x + k)) return false;
        if (clear && (named.has((y - 1) * COLS + x + k) || named.has((y + 1) * COLS + x + k))) return false;
      }
      return true;
    };
    const at = room.find(([x, y]) => fits(x, y, true));
    if (at) {
      take(at[0], at[1], n);
      for (let k = 0; k < n; k++) named.add(at[1] * COLS + at[0] + k);
      out.push({ place, x: at[0], y: at[1] });
      return;
    }
    const near = room.find(([x, y]) => x >= LEFT && x + n <= RIGHT && y >= TOP && y < FOOT);
    if (near) out.push({ place, x: near[0], y: near[1], tight: true });
  });
  return out;
}

const maps = new Map<string, Label[]>();
/** `map` says whose map it is; `at` where the company or the cursor is; `known` whether a place has been come to. */
export function mapNames(s: Screen, map: string, act: number, places: () => Place[], at: readonly [number, number], known: (p: Place) => boolean, t: number, foot = FOOT, from = 0): void {
  const id = map + act;
  let labels = maps.get(id);
  if (!labels) maps.set(id, (labels = lay(places(), act).sort((a, b) => Number(!!a.tight) - Number(!!b.tight))));
  const [cx, cy] = countryCell(at[0], at[1], act);
  for (const l of labels) {
    // (Nor over whoever is talking, at the left of the page.)
    if (l.y >= foot || l.x < from) continue;
    const { name, x, y } = l.place;
    const been = known(l.place);
    const near = Math.abs(x - at[0]) <= NEAR && Math.abs(y - at[1]) <= NEAR;
    if (l.tight && !near) continue;
    // The country goes a little darker under a name, so that it can be read over anything.
    s.shade.fill(near ? 175 : 100, l.y * COLS + l.x - 1, l.y * COLS + l.x + name.length + 1);
    s.sweep(l.x, l.y, name, readIf(l, name.length, been || near, t, been), been ? INK.gold : INK.bone, INK.lilac, INK.paper);
    // Never over the company itself, or the cursor: they walk through a name and it closes behind them.
    if (l.y === cy) for (let c = Math.max(l.x - 1, cx - 2); c <= Math.min(l.x + name.length, cx + 2); c++) {
      s.g[l.y * COLS + c] = 0;
      s.shade[l.y * COLS + c] = 0;
    }
  }
}

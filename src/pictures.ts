// Where the people in the menus' pictures stand: every creature in the country it comes from, everyone in the company
// somewhere of their own.

import { BOSSES } from './bosses';
import { KIN } from './kin';
import { PLACES, cellAt } from './world';
import { PRESETS } from './weather';
import { waterOf } from './waters';
import { OLD_PLACES } from './oldplaces';
import type { Vista } from './backdrops';

type Spot = [place: string | [number, number], light?: Vista['light'], act?: number];

const REGION: Record<string, Spot> = {
  vell: ['row'],
  under: ['row'],
  reedways: ['reedways', 'dusk'],
  downs: ['cinder', 'dusk'],
  wilds: [[21, 14], 'dusk'],
  saltmere: ['saltmere'],
  orchard: ['orchard'],
  quire: ['stacks'],
  bellwold: ['bellwold', 'dawn'],
  still: ['still', 'dawn', 3],
  mouth: ['choir', 'night', 3],
  inksea: ['inksea', 'night', 3],
  edge: ['edge', 'dawn', 3],
  sea: [[30, 21], 'night', 3],
};
const OWN: Record<string, Spot> = {
  // The company.
  sera: ['steps'],
  bryn: ['saltmere', 'dusk'],
  linnet: ['stacks'],
  odalys: ['kilnhold', 'dusk'],
  ilm: ['row'],
  wren: ['orchard'],
  tollen: ['bellwold', 'dawn'],
  // Whoever has no country in the lists.
  sentry: ['steps'],
  wickman: ['market'],
  echo: ['court'],
  pruner: ['orchard'],
  warden: ['court'],
  vespera1: ['court'],
  vespera2: ['choir', 'night', 3],
};

export interface Home {
  v: Vista;
  indoor: boolean;
  /** Standing in water, this deep (m). */
  sunk: number;
  /** The same place a fight is still standing in, by its key: nothing to build. */
  key?: string;
}

const homes = new Map<string, Home>();
/** The place behind somebody's picture. */
export function homeOf(id: string): Home {
  let h = homes.get(id);
  if (h) return h;
  const kin = KIN[id];
  const at = waterOf(id);
  // What lives nowhere on the lists is at sea, or in one of the Old Places.
  const old = Object.values(OLD_PLACES).find((o) => o.fights.some((f) => f.foes.includes(id)));
  const region = kin ? kin.regions[0] ?? 'sea' : '';
  const boss = BOSSES[id]?.place;
  const spot = OWN[id] ?? (kin && !kin.regions.length && old ? [old.place, 'dusk'] as Spot : boss ? [boss, boss === 'edge' ? 'dawn' : 'night', BOSSES[id].actNo >= 4 ? 3 : 1] as Spot : REGION[region] ?? REGION.vell);
  const p = typeof spot[0] === 'string' ? PLACES[spot[0]] : { x: spot[0][0], y: spot[0][1] };
  const act = spot[2] ?? 1;
  h = { v: { cell: cellAt(p.x, p.y, act), light: spot[1] ?? 'night', outside: PRESETS.mist, act }, indoor: region === 'under', sunk: region === 'sea' && at && !old && !kin?.hover ? 0.18 : 0 };
  homes.set(id, h);
  return h;
}

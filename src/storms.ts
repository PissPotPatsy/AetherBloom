// The storms that go over the road. Not often: one in every two hundred steps, and never two together. One is
// heard first, a long way off; then it is overhead for a while; then it goes, and it is only raining again.
//
// Which steps have one is worked out from how far the company has come, so nothing is kept and a saved game comes back to
// the same sky. It is weather to look at and to hear, and nothing else: the ground a fight is fought on (tactics.ts,
// hazardFor) is asked of the country's own weather, as if there were no storm.

import type { Cell } from './world';
import type { WeatherSet } from './weather';

/** Steps from one storm's stretch to the next. */
const EVERY = 200;
/** How long it is coming, and going. */
const EDGE = 4;

const roll = (n: number, k: number): number => {
  const v = Math.sin(n * 127.1 + k * 311.7 + 41.3) * 43758.5453;
  return v - Math.floor(v);
};

/** 0 none, 1 overhead, and between the two while it comes and goes. */
export function stormAt(steps: number): number {
  const n = Math.floor(steps / EVERY);
  const long = 10 + Math.floor(roll(n, 1) * 9) + EDGE * 2;
  // (Not in the first steps out of Vell.)
  const first = n === 0 ? 45 : 30;
  const from = n * EVERY + first + Math.floor(roll(n, 2) * (EVERY - long - first));
  const i = steps - from;
  if (i < 0 || i >= long) return 0;
  return Math.min(1, (i + 1) / (EDGE + 1), (long - i) / (EDGE + 1));
}

/** Where the air is the place's own, and no storm comes: under glass or stone, the Still, the Ink Sea and what is past it. */
const own = (c: Cell, w: WeatherSet): boolean => !w.rain || !!w.carry || c.region === 'still' || c.region === 'inksea' || c.region === 'edge';

/** The weather on this step of the road: the country's own, with whatever is going over it. */
export function overhead(w: WeatherSet, c: Cell, steps: number): WeatherSet {
  const k = own(c, w) ? 0 : stormAt(steps);
  if (!k) return w;
  const wind = Math.sign(w.wind || 1) * Math.min(1, Math.abs(w.wind) + 0.5 * k);
  return { ...w, wind, rain: Math.max(w.rain, w.rain + (0.95 - w.rain) * k), storm: true, far: k < 0.75 };
}

/** What happens on this step: 'heard' as it is first heard, 'over' as it comes overhead. */
export function stormTurn(w: WeatherSet, c: Cell, steps: number): 'heard' | 'over' | null {
  if (own(c, w)) return null;
  const now = stormAt(steps);
  const was = stormAt(steps - 1);
  return now > 0 && was === 0 ? 'heard' : now === 1 && was < 1 ? 'over' : null;
}

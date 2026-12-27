// Looking at a place from the road or the atlas: the same lit country a fight would be fought in, with nobody in it but
// the company, stopped.

import { drawVista } from '../backdrops';
import type { Vista } from '../backdrops';
import { Fx } from '../fx';
import { COLS, INK, Screen } from '../render';
import { INDOORS } from '../world';
import { weather } from '../weather';
import { heroArt } from '../art';
import { LitFrame, Stand, lit } from './index';
import { litPage } from './stage';

const still = new Fx();
/** Draws it under rows 3 to 37 of the page and leaves them clear. False when the page is in print. */
export function litView(s: Screen, v: Vista, t: number, company: boolean): boolean {
  if (!litPage.want) return false;
  const c = v.cell;
  const indoor = !!c.landmark && INDOORS.includes(c.landmark);
  const who: Array<['sera' | 'bryn' | 'linnet', number, number]> = company ? [['sera', 104, 17], ['bryn', 122, 18], ['linnet', 140, 19]] : [];
  const stands = who.map(([key, x, y], i): Stand => {
    const a = heroArt(key);
    return { uid: `view-${key}`, key, side: 'party', x, y, w: a.w, h: a.h, pose: 'idle', from: null, k: 1, hurt: 0, dying: 0, dark: false, unmade: 0, palms: 0, weapon: '', flame: i ? 0 : 1 };
  });
  lit.start();
  const rain = indoor ? 0 : v.outside.rain;
  if (!indoor) lit.rainOn(t, rain, weather.gusting);
  lit.battle({
    t, place: { terrain: c.terrain, region: c.region, landmark: c.landmark, seed: c.seed, light: v.light as LitFrame['place']['light'], rain, fog: v.outside.fog, act: v.act, indoor },
    placeKey: `view:${c.x},${c.y},${v.act},${v.light},${v.facing ?? ''},${v.outside.fog},${rain}`, stands, wind: weather.gusting, rain, flame: 3, edge: null, flash: 0, flashInk: INK.paper, houses: [], fx: still,
    matte: (p) => drawVista(p, v, t),
  });
  litPage.rows = 38;
  s.hole(0, 3, COLS, 35);
  return true;
}

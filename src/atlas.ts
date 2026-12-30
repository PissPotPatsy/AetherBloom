import { COLS, INK, NO_BG, ROWS, Screen } from './render';
import { Cell, PLACES, WORLD_H, WORLD_W, cellAt, climateOf, world } from './world';
import { DayLight, drawFooting, drawVista } from './backdrops';
import { PRESETS, weather } from './weather';
import { drawHero } from './art';
import { litView } from './lit/view';
import { FACINGS, FACING_NAMES, facingOf } from './vista';
import { litPage, litStage } from './lit/stage';
import { lit } from './lit/index';
import { countryAt, countryCell, countryModel, countryUnder } from './lit/country';
import { hints, hit, press } from './hands';
import { mapNames } from './mapnames';
import { readFresh } from './reading';

/**
 * The atlas: the whole world on one page, cell by cell, before or after the Flood. Move over any
 * cell to read what it is; Z shows the fight that would happen there, in any light and weather.
 */

const CW = 2;
const OX = 2;
const OY = 5;

const LIGHTS: DayLight[] = ['night', 'dusk', 'dawn', 'day'];
const SKIES = ['clear', 'breeze', 'wind', 'mist', 'fog', 'rain', 'storm'] as const;

export const atlas = {
  x: PLACES.steps.x,
  y: PLACES.steps.y,
  act: 1,
  preview: false,
  light: 2 as number,
  sky: 5 as number,
  back: 'title' as string,
  /** In a preview, which way to look; null is the cell's own way. */
  facing: null as number | null,
};

export function atlasCell(): Cell {
  return cellAt(atlas.x, atlas.y, atlas.act);
}

/** Keys: arrows move (or, in a preview, change the light and the weather); Z previews; F floods. */
export function atlasKey(k: string): 'leave' | null {
  if (atlas.preview) {
    if (k === 'left' || k === 'right') atlas.light = (atlas.light + (k === 'left' ? 3 : 1)) % 4;
    if (k === 'up' || k === 'down') atlas.sky = (atlas.sky + (k === 'up' ? SKIES.length - 1 : 1)) % SKIES.length;
    if (k === 'still') atlas.facing = ((atlas.facing ?? facingOf(atlasCell(), atlas.act)) + 1) % FACINGS.length;
    if (k === 'confirm' || k === 'cancel') atlas.preview = false;
    applyAtlasWeather(true);
    return null;
  }
  if (k === 'left') atlas.x = Math.max(0, atlas.x - 1);
  if (k === 'right') atlas.x = Math.min(WORLD_W - 1, atlas.x + 1);
  if (k === 'up') atlas.y = Math.max(0, atlas.y - 1);
  if (k === 'down') atlas.y = Math.min(WORLD_H - 1, atlas.y + 1);
  if (k === 'still') atlas.act = atlas.act >= 3 ? 1 : 3;
  if (k === 'confirm') {
    atlas.preview = true;
    atlas.facing = null;
    applyAtlasWeather(true);
  }
  if (k === 'cancel') return 'leave';
  return null;
}

function applyAtlasWeather(snap: boolean): void {
  weather.climate(climateOf(atlasCell(), SKIES[atlas.sky]), snap);
}

export function drawAtlas(s: Screen, t: number): void {
  if (atlas.preview) {
    drawPreview(s, t);
    return;
  }
  s.fill(0, 0, COLS, ROWS, INK.ink);
  s.text(2, 1, 'THE ATLAS', INK.gold);
  s.text(13, 1, atlas.act >= 3 ? 'AFTER THE FLOOD: THE UNWRITTEN SEA' : 'BEFORE THE FLOOD: THE RIVER COUNTRY', INK.bone);
  s.hline(0, 2, COLS, '-', INK.slate);
  s.text(2, 3, 'the Lethe-Vell, from Vell on its delta to the sea where the first names were sung', INK.lilac);
  litAtlas(s, t);
  // Under a mouse, the cell pointed at is the one the page is about; a click shows the fight there.
  hit(0, 4, 131, 42, (at) => {
    const c = countryUnder(at, atlas.act);
    if (c) [atlas.x, atlas.y] = c;
  }, () => press('confirm'), { is: (at) => !!countryUnder(at, atlas.act) });
  // The cursor.

  const c = atlasCell();
  s.window(132, 5, 26, 36, 'CELL');
  s.text(134, 8, `${c.x},${c.y}`, INK.dust);
  s.readParagraph(134, 10, 23, c.name, readFresh('atlas', c.name, t, 40, 0.08), INK.ink, INK.brass, 3);
  s.text(134, 14, c.region.toUpperCase(), INK.brass);
  s.text(134, 16, c.terrain, INK.slate);
  if (c.landmark) s.text(134, 18, `story: ${c.landmark}`, INK.plum);
  s.text(134, 20, `height ${Math.round(c.height * 100)}`, INK.dust);
  s.text(134, 21, `looks ${FACING_NAMES[facingOf(c, atlas.act)]}`, INK.dust);
  const cl = climateOf(c, world.story);
  s.text(134, 23, 'IN ACT I TONIGHT', INK.gold);
  s.text(134, 25, `wind ${Math.round(cl.wind * 100)}`, INK.slate);
  s.text(134, 26, `rain ${Math.round(cl.rain * 100)}`, INK.slate);
  s.text(134, 27, `fog  ${Math.round(cl.fog * 100)}`, INK.slate);
  hints(s, 134, 32, 'ARROWS  move', INK.dust, 23);
  hints(s, 134, 34, 'Z  see a fight here', INK.dust);
  hints(s, 134, 36, 'F  before / after', INK.dust);
  hints(s, 134, 38, 'X  back', INK.dust);
  s.text(2, 43, '@ a place in the story    ~ water    " moor    & woods    m hamlets    : roads    ^ glass    A bells    # streets    | the Stacks', INK.lilac);
  s.text(2, 45, `${WORLD_W} by ${WORLD_H} cells, every one its own battleground, looking out at what can really be seen from it`, INK.lilac);
}

/** The country itself, carved and lit, with the page's marks standing over it. */
function litAtlas(s: Screen, t: number): void {
  lit.start();
  lit.model(countryModel({ t, act: atlas.act, wind: 0.3 + 0.15 * Math.sin(t * 0.4), who: 'atlas', at: [atlas.x, atlas.y] }));
  litPage.rows = ROWS;
  s.hole(0, 4, 131, 38);
  for (const p of Object.values(PLACES)) {
    const c = cellAt(p.x, p.y, atlas.act);
    if (!c.landmark || c.landmark === 'shards') continue;
    const [mx, my] = countryCell(p.x, p.y, atlas.act);
    s.set(mx, my, '@', INK.gold, INK.ink);
  }
  mapNames(s, 'atlas', atlas.act, () => Object.values(PLACES).filter((p) => { const m = cellAt(p.x, p.y, atlas.act).landmark; return m && m !== 'shards'; }), [atlas.x, atlas.y], () => false, t);
  if (Math.sin(t * 6) > -0.3) {
    const [px, py] = countryAt(atlas.x, atlas.y, atlas.act);
    const mx = Math.floor(px / 6);
    const my = Math.floor(py / 9);
    s.set(mx - 2, my, '[', INK.paper);
    s.set(mx + 2, my, ']', INK.paper);
  }
}

function drawPreview(s: Screen, t: number): void {
  const c = atlasCell();
  const v = { cell: c, light: LIGHTS[atlas.light], outside: PRESETS[SKIES[atlas.sky]], act: atlas.act, facing: atlas.facing ?? undefined };
  const facing = atlas.facing ?? facingOf(c, atlas.act);
  if (!litView(s, v, t, ['sera', 'bryn', 'linnet'])) {
    drawVista(s, v, t);
    drawFooting(s, v, t);
    weather.drawFogBack(s, 16, 38);
    drawHero(s, 'sera', 104, 17, t, 'idle');
    drawHero(s, 'bryn', 122, 18, t + 0.3, 'idle');
    drawHero(s, 'linnet', 140, 19, t + 0.6, 'idle');
    weather.drawFront(s, 3, 38, [33, 37], false);
  }
  s.fill(0, 0, COLS, 3, INK.ink);
  s.text(2, 1, c.name.toUpperCase(), INK.gold);
  s.text(3 + c.name.length, 1, `  ${c.region} · ${c.terrain} · ${c.x},${c.y}`, INK.lilac);
  s.fill(0, 39, COLS, ROWS - 39, INK.ink);
  s.hline(0, 39, COLS, '-', INK.slate);
  s.text(2, 41, `LIGHT  ${LIGHTS[atlas.light].toUpperCase()}`, INK.bone);
  s.text(2, 43, `WEATHER  ${SKIES[atlas.sky].toUpperCase()}`, INK.bone);
  s.text(2, 45, `LOOKING  ${FACING_NAMES[facing].toUpperCase()}${atlas.facing === null ? '' : '  (turned)'}`, INK.bone);
  hints(s, 2, 48, 'LEFT/RIGHT  light      UP/DOWN  weather      F  turn to look another way      Z/X  back to the atlas', INK.lilac);
  ['right', 'down', 'still'].forEach((k, i) => hit(1, 40.5 + i * 2, 44, 42.5 + i * 2, undefined, () => press(k)));
}

/**
 * The Flood, as the map sees it (Chapter 14): the river country going under from the Ever-Bell outward. `k` runs
 * 0 to 1: everything nearer the bell than the water's front is drawn as it will be after, the rest as it was.
 */
export function drawFloodMap(s: Screen, t: number, k: number): void {
  const bell = PLACES.everbell;
  let far = 1;
  for (const [cx, cy] of [[0, 0], [WORLD_W, 0], [0, WORLD_H], [WORLD_W, WORLD_H]]) far = Math.max(far, Math.hypot((cx - bell.x) * 0.6, cy - bell.y));
  const mx = Math.floor((COLS - WORLD_W * CW) / 2);
  // It takes the whole page from the street it is told on: the carved country, and the water going out over it.
  lit.start();
  lit.model(countryModel({ t, act: 1, wind: 0.5, who: 'flood', flood: k, offset: (mx - OX) * 6 }));
  for (let i = 0; i < COLS * ROWS; i++) if (s.bg[i] === NO_BG) s.bg[i] = INK.ink;
  s.hole(mx, OY, WORLD_W * CW, 37);
  litPage.rows = ROWS;
  litStage.used = false;
}

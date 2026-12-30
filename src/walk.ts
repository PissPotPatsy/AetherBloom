import { COLS, INK, NO_BG, ROWS, Screen, bayerAt, scriptOf, toScript } from './render';
import { BEAT, Telling, readFresh, readNear, reader } from './reading';
import { Spot as Pointed, answer, anywhere, course, hints, hit, how, learned, onTouch, onward, pointed, press, said } from './hands';
import { FOLK_H, drawFoe, drawFolk, drawHero } from './art';
import { FolkStyle, fine, paintWordmark } from './fine';
import type { HeroKey } from './data';
import type { OldPlace } from './oldplaces';
import { audio } from './audio';
import { litPage, litStage, openSky } from './lit/stage';
import { isLand, land } from './lit/land';
import { TANKS, grove, isGrove } from './lit/glass';
import { BRIDGE, fronts, isBuilt } from './lit/fronts';
import { layDown, lightFire } from './lit/camp';
import { early } from './lit/early';
import { isSea, sea } from './lit/sea';
import { isTown, town } from './lit/quire';
import { room as inside } from './lit/insides';
import { now, sinking } from './lit/rooms';
import { inv, lightBy } from './shop';
import { REGION_LEVEL } from './levels';
import type { Room, Surface, TrackId } from './audio';
import { streetRoom } from './acoustics';
import { roofed, streetFloor } from './cues';
import type { WalkSnap } from './save';
import { BUST_NAMES, PortraitKey, busts } from './lit/cue';
import { framed, seat, type Shot } from './talk';
import { PRESETS, WeatherSet, weather } from './weather';
import { PERSONAS, Persona, UNBODIED, personaOf, voiceOfSpeaker } from './personality';

/** Hesk Fenn, the Kiln-mother: ash-grey, the family's bun. */
const ASH_GREY: FolkStyle = { coat: INK.dust, trim: INK.ember, head: 'bun', hair: INK.dust, apron: INK.slate, prop: 'none' };
/** The Nameburnt: charcoal for skin, embers where the names were. */
const NAMEBURNT: FolkStyle = { coat: INK.panel, trim: INK.ember, head: 'bare', hair: INK.ink, prop: 'none', skin: INK.slate };
/** Saltmere's kept elders: salt-white, stiff, their lashes crystal. */
const ELDER: FolkStyle = { coat: INK.bone, trim: INK.frost, head: 'shawl', hair: INK.paper, prop: 'none', skin: INK.paper };
/** Grandfather Salt, the oldest of them, Bryn's great-grandfather. */
const GRANDFATHER: FolkStyle = { coat: INK.frost, trim: INK.paper, head: 'bare', hair: INK.paper, apron: INK.bone, prop: 'none', skin: INK.paper };
/** Pan-standers before they move: salt, in the shape of someone who stood too long. */
/** The Bellwold's people: wax in their ears, shouting; the wardens of the bell. */
const WAX_WOMAN: FolkStyle = { coat: INK.plum, trim: INK.rose, head: 'shawl', hair: INK.dust, apron: INK.bone, prop: 'none', wax: true };
const WAX_GIRL: FolkStyle = { coat: INK.sage, trim: INK.bone, head: 'bare', hair: INK.brass, prop: 'none', wax: true };
const BELL_WARDEN: FolkStyle = { coat: INK.slate, trim: INK.brass, head: 'hood', prop: 'lamps', wax: true };
/** Quire's people: scribes and clerks inked to the wrist, the further the longer they have written; Vell's survivors. */
const SCRIBE: FolkStyle = { coat: INK.slate, trim: INK.frost, head: 'bun', hair: INK.dust, apron: INK.bone, prop: 'none', inked: 0.35 };
const DOORCLERK: FolkStyle = { coat: INK.slate, trim: INK.gold, head: 'cap', hair: INK.plum, prop: 'none', inked: 0.25 };
const OTTILIE: FolkStyle = { coat: INK.plum, trim: INK.gold, head: 'bun', hair: INK.dust, apron: INK.slate, prop: 'none', inked: 0.2 };
const TAM: FolkStyle = { coat: INK.slate, trim: INK.frost, head: 'bare', hair: INK.brass, prop: 'none', inked: 0.5 };
const VELL_A: FolkStyle = { coat: INK.dust, trim: INK.lilac, head: 'shawl', hair: INK.bone, prop: 'none' };
const VELL_B: FolkStyle = { coat: INK.brass, trim: INK.gold, head: 'cap', hair: INK.slate, prop: 'none' };
const VELL_C: FolkStyle = { coat: INK.sage, trim: INK.bone, head: 'bun', hair: INK.plum, prop: 'loaf' };
/** The Glass Orchard's gardeners: glass from the fingertips in, the longer they have tended the further. */
const GRAFTER: FolkStyle = { coat: INK.plum, trim: INK.lilac, head: 'bun', hair: INK.dust, apron: INK.sage, prop: 'none', glass: 0.25 };
const HOB: FolkStyle = { coat: INK.sage, trim: INK.frost, head: 'cap', hair: INK.bone, apron: INK.teal, prop: 'none', glass: 1 };
const PAN_STANDER: FolkStyle = { coat: INK.paper, trim: INK.bone, head: 'bare', hair: INK.bone, prop: 'none', skin: INK.bone };
/** Saltmere's people. */
// Chapter 22: Tamsin in the narthex; Ilm, as frost.
const TAMSIN_C: FolkStyle = { coat: INK.plum, trim: INK.gold, head: 'shawl', hair: INK.ember, apron: INK.lilac, prop: 'none' };
const FROST_ILM: FolkStyle = { coat: INK.frost, trim: INK.paper, head: 'hood', apron: INK.frost, prop: 'none' };
/** The company by their whole names, as Ilm reads them. */
const NAME_OF: Partial<Record<HeroKey, string>> = { sera: 'Sera Vell', bryn: 'Bryn Harrow', linnet: 'Linnet Crane', odalys: 'Odalys Fenn', wren: 'Wren Ashgraft', tollen: 'Tollen', ilm: 'Ilm' };
// Chapter 21: the people of the Still. Clean coats, pale aprons, nothing mended in a hurry.
const SWEEPER: FolkStyle = { coat: INK.frost, trim: INK.bone, head: 'shawl', apron: INK.paper, prop: 'pole' };
const POSTMISTRESS: FolkStyle = { coat: INK.lilac, trim: INK.bone, head: 'bun', hair: INK.bone, apron: INK.paper, prop: 'none' };
const STALLKEEPER: FolkStyle = { coat: INK.sage, trim: INK.bone, head: 'cap', hair: INK.dust, apron: INK.bone, prop: 'none' };
const CORWIN: FolkStyle = { coat: INK.teal, trim: INK.bone, head: 'cap', hair: INK.bone, apron: INK.sage, prop: 'pot' };
const ANSELMA: FolkStyle = { coat: INK.rose, trim: INK.bone, head: 'bun', hair: INK.bone, apron: INK.paper, prop: 'pot' };
const SCHOOLMISTRESS: FolkStyle = { coat: INK.slate, trim: INK.bone, head: 'bun', hair: INK.brass, apron: INK.paper, prop: 'none' };
// Annis Kell, the Keeper: the only one here in a mended coat.
const KEEPER: FolkStyle = { coat: INK.dust, trim: INK.brass, head: 'shawl', hair: INK.bone, apron: INK.slate, prop: 'none' };
const EFFIE: FolkStyle = { coat: INK.sage, trim: INK.brass, head: 'cap', hair: INK.sage, apron: INK.bone, prop: 'none' };
const ISK: FolkStyle = { coat: INK.slate, trim: INK.bone, head: 'shawl', hair: INK.paper, apron: INK.bone, prop: 'none' };
const RAKER: FolkStyle = { coat: INK.dust, trim: INK.bone, head: 'cap', hair: INK.slate, prop: 'pole' };

/** Who is there in each Old Place's memory. */
const PAST_FIGURES: Record<string, Figure[]> = {
  parish: [
    { kind: 'folk', x: 238, style: { coat: INK.plum, trim: INK.rose, head: 'shawl', hair: INK.brass, prop: 'none' }, name: '', flip: false },
    { kind: 'sleeper', x: 252, ink: INK.bone },
    { kind: 'folk', x: 270, style: { coat: INK.dust, trim: INK.sage, head: 'bare', hair: INK.panel, prop: 'none' }, name: '', flip: true },
    { kind: 'folk', x: 284, style: { coat: INK.sage, trim: INK.brass, head: 'cap', hair: INK.brass, prop: 'none' }, name: '', flip: true },
  ],
  // Hesk at twelve, alone in the ring with the pot held to her chest.
  ring: [{ kind: 'folk', x: 252, style: { coat: INK.dust, trim: INK.ember, head: 'bun', hair: INK.plum, apron: INK.slate, prop: 'pot' }, name: '', flip: false }],
};
/** Those whose memory a testimony is, and their faces as they were then. */
const NARRATORS: Record<string, PortraitKey> = { YSEL: 'ysel', HESK: 'hesk12' };

/** Each street's weather. The run is a storm off the river, blowing the way she runs. */
const CLIMATE: Record<string, WeatherSet> = {
  row: PRESETS.breeze,
  market: { wind: 0.5, rain: 0, fog: 0.05 },
  steps: PRESETS.mist,
  court: { wind: 0, rain: 0, fog: 0 },
  tower: { wind: 0.12, rain: 0, fog: 0.06 },
  reedways: { wind: 0.3, rain: 0, fog: 0.03 },
  tollhouse: { wind: 0, rain: 0, fog: 0.05 },
  kilnhold: { wind: 0.3, rain: 0, fog: 0.04 },
  moor: { wind: 0.3, rain: 0, fog: 0.06 },
  parish: { wind: 0, rain: 0, fog: 0.22, carry: 'still' },
  ring: { wind: 0.45, rain: 0, fog: 0.08, carry: 'ash' },
  pans: { wind: 0.55, rain: 0, fog: 0.05 },
  cellars: { wind: 0, rain: 0, fog: 0.14 },
  // The Sea's Edge: the aether coming up, a little wind off it; the delta, a year on, a light breeze.
  edge: { wind: 0.25, rain: 0, fog: 0.08 },
  delta: { wind: 0.2, rain: 0, fog: 0 },
  // Under the Ink Sea: still water, clear.
  deep: { wind: 0, rain: 0, fog: 0.05 },
  // The Ink Sea: no wind; the eclipse's light is thick with it.
  inksea: { wind: 0.08, rain: 0, fog: 0.1 },
  // The Choir: still air, and the sea's damp in it.
  nave: { wind: 0, rain: 0, fog: 0.08 },
  undercroft: { wind: 0, rain: 0, fog: 0.16 },
  loft: { wind: 0, rain: 0, fog: 0.05 },
  // The Still: no wind, no rain, nothing in the air at all.
  still: { wind: 0, rain: 0, fog: 0 },
  orchard: { wind: 0.25, rain: 0, fog: 0.04 },
  motherpane: { wind: 0.05, rain: 0, fog: 0.1 },
  canal: { wind: 0, rain: 0, fog: 0.03 },
  registry: { wind: 0, rain: 0, fog: 0.05 },
  stacks: { wind: 0, rain: 0, fog: 0.16 },
  lanternroom: { wind: 0, rain: 0, fog: 0.06 },
  belltown: { wind: 0.35, rain: 0, fog: 0.04 },
  evertower: { wind: 0, rain: 0, fog: 0.1 },
  shoal: { wind: 0.3, rain: 0, fog: 0.4 },
  shards: { wind: 0.2, rain: 0, fog: 0.25 },
  // No wind at all on the Kiln Island: the smoke goes straight up.
  kilnisle: { wind: 0, rain: 0, fog: 0.1 },
  run: { wind: -0.85, rain: 0.95, fog: 0.2, storm: true },
  dawn: { wind: 0.2, rain: 0.1, fog: 0.35 },
};
import { drawFloodMap } from './atlas';

/**
 * Walking scenes: Vell seen side-on, a street at a time, with the party drawn at full size in front of
 * the houses. The prologue is the first use: the city at dusk, the Reading in the Court, and the run.
 */

export type StreetId = 'edge' | 'delta' | 'deep' | 'inksea' | 'nave' | 'undercroft' | 'loft' | 'still' | 'kilnisle' | 'shards' | 'shoal' | 'row' | 'market' | 'steps' | 'court' | 'tower' | 'reedways' | 'tollhouse' | 'kilnhold' | 'moor' | 'parish' | 'ring' | 'pans' | 'cellars' | 'orchard' | 'motherpane' | 'canal' | 'registry' | 'stacks' | 'lanternroom' | 'belltown' | 'evertower';

interface House {
  x: number;
  w: number;
  h: number;
  ink: number;
  door?: number;
  sign?: string;
}

interface Lamp {
  x: number;
  y: number;
  id: string;
  /** A lamp that keeps failing (Maud Ferrow's husband's): it gutters unless its wick was trimmed. */
  gutter?: boolean;
}

interface Npc {
  id: string;
  name: string;
  x: number;
  style?: FolkStyle;
  hero?: HeroKey;
}

interface Street {
  name: string;
  width: number;
  houses: House[];
  lamps: Lamp[];
  npcs: Npc[];
  /** Places to look at that are not people. */
  spots: Array<{ id: string; x: number; label: string }>;
  left?: { to: StreetId; at: number };
  right?: { to: StreetId; at: number };
}

const FEET = 44;
/** Where the party stands in a fight: an Old Place's street is raised to meet it. */
const BATTLE_FEET = 37;
const SPEED = 30;

const AUBEL: FolkStyle = { coat: INK.dust, trim: INK.lilac, head: 'bun', hair: INK.bone, apron: INK.brass, prop: 'shade' };
const PRENTICE: FolkStyle = { coat: INK.slate, trim: INK.dust, head: 'cap', hair: INK.plum, prop: 'none' };
const BAKER: FolkStyle = { coat: INK.plum, trim: INK.rose, head: 'cap', hair: INK.bone, apron: INK.bone, prop: 'loaf' };
const MAUD: FolkStyle = { coat: INK.slate, trim: INK.lilac, head: 'shawl', prop: 'none' };
const DACE: FolkStyle = { coat: INK.dust, trim: INK.lilac, head: 'cap', hair: INK.brass, prop: 'lamps' };
const PEW_A: FolkStyle = { coat: INK.teal, trim: INK.sage, head: 'cap', hair: INK.slate, prop: 'none' };
const PEW_B: FolkStyle = { coat: INK.rose, trim: INK.ember, head: 'bun', hair: INK.plum, prop: 'none' };
/**
 * Dark laid over a cell, 0 to 1. In print it is a scatter of ink; over the lit scene it is shade, and as smooth as shade
 * is (ink there is the blue of the page, and paler than the night it was meant to be).
 */
function darken(s: Screen, x: number, y: number, k: number): void {
  if (k <= 0 || x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
  const i = y * COLS + x;
  if ((litStage.used || litPage.rows > 0) && y >= 3 && y < 47) {
    if (s.bg[i] !== NO_BG || s.g[i]) {
      // Something printed over the scene: it goes when the dark is more than half way over it.
      // (A plain margin, round the country going under, waits until nothing shows it has gone.)
      if (k < (litPage.rows > 0 && !s.g[i] ? 0.93 : 0.5)) return;
      s.g[i] = 0;
      s.bg[i] = NO_BG;
    }
    const v = Math.min(1, k);
    s.shade[i] = Math.max(s.shade[i], Math.round(255 * v * v * (3 - 2 * v)));
  } else {
    const v = Math.min(1, k);
    s.shade[i] = Math.max(s.shade[i], Math.round(255 * v * v * (3 - 2 * v)));
  }
}

/** The dark above and below a scene that is being told: slid in by the hair, not by the line. */
function letterbox(s: Screen, top: number, foot: number): void {
  for (let y = 0; y < Math.max(top, foot); y++) for (let x = 0; x < COLS; x++) for (const [k, row] of [[top - y, 3 + y], [foot - y, 46 - y]]) {
    if (k <= 0.01) continue;
    const i = row * COLS + x;
    if (s.bg[i] === NO_BG && k > 0.5) s.g[i] = 0;
    s.shade[i] = Math.max(s.shade[i], Math.round(255 * Math.min(1, k)));
  }
}

/** A spot that is somebody: spoken to, not looked at. */
const PERSON = /^(Pell|Tamsin Quill|Vespera|Effie Harrow|Linnet|the baker|an elder|a (man|woman|gardener)|the (one (who|with)|Ashbinder|small bell)|someone|Cinder)\b/;
const STREETS: Record<StreetId, Street> = {
  // Chapter 24: the Sea's Edge, and (after Bloom) the delta a year later.
  edge: {
    name: 'THE SEA\u2019S EDGE',
    width: 330,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:boat', x: 10, label: 'Pell, and the Quiet' },
      { id: 'd:vespera', x: 40, label: 'Vespera' },
      { id: 'd:fire', x: 104, label: 'the fire' },
      { id: 'd:edge', x: 200, label: 'the aether, rising' },
    ],
  },
  delta: {
    name: 'THE DELTA',
    width: 240,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [],
  },
  // The First Name (side story): the floor of the aether under the Ink Sea.
  deep: {
    name: 'UNDER THE INK SEA',
    width: 300,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:pell', x: 16, label: 'Pell' },
      { id: 'd:floor', x: 90, label: 'the floor' },
      { id: 'd:threads', x: 170, label: 'threads of light' },
    ],
  },
  // Chapter 23: the Ink Sea. Islands of loose letters under the red eclipse.
  inksea: {
    name: 'THE INK SEA',
    width: 300,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:boat', x: 8, label: 'Pell, and the Quiet' },
      { id: 'd:vespera', x: 30, label: 'Vespera' },
      { id: 'd:letters', x: 70, label: 'the letters' },
      { id: 'd:half', x: 140, label: 'the waterline' },
      { id: 'd:clear', x: 177, label: 'clear water' },
    ],
  },
  // Chapter 22: the Drowned Choir, risen. The nave (the narthex at its foot), the Undercroft under it, the organ loft.
  nave: {
    name: 'THE NAVE',
    width: 380,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:boat', x: 8, label: 'Pell, on the steps' },
      { id: 'd:tamsin', x: 54, label: 'Tamsin Quill' },
      { id: 'd:waystone', x: 104, label: 'the Waystone' },
      { id: 'd:down', x: 132, label: 'the stair down' },
      { id: 'd:wardens', x: 214, label: 'the Wardens, singing' },
      { id: 'd:up', x: 344, label: 'the great stair' },
    ],
  },
  undercroft: {
    name: 'THE UNDERCROFT',
    width: 220,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:back', x: 12, label: 'the stair up' },
      { id: 'd:shapes', x: 70, label: 'the carved walls' },
      { id: 'd:song', x: 146, label: 'the frieze' },
    ],
  },
  loft: {
    name: 'THE ORGAN LOFT',
    width: 400,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:back', x: 12, label: 'the stair down' },
      { id: 'd:turning', x: 38, label: 'a broken seal' },
      { id: 'd:cell', x: 106, label: 'a small cell' },
      { id: 'd:organ', x: 214, label: 'the Organ of Names' },
      { id: 'd:score', x: 248, label: 'the music desk' },
    ],
  },
  // Chapter 21: the Still. One street, swept, on an island of people who took the offer.
  still: {
    name: 'THE STILL',
    width: 568,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'd:boat', x: 10, label: 'Pell, and the Quiet' },
      { id: 'd:sweep', x: 58, label: 'a woman sweeping' },
      { id: 'd:post', x: 112, label: 'the post office' },
      { id: 'd:stall', x: 168, label: 'the market' },
      { id: 'd:odalys', x: 190, label: 'a woman glazing pots' },
      { id: 'd:baker', x: 218, label: 'the baker' },
      { id: 'd:corwin', x: 272, label: 'a man in his garden' },
      { id: 'd:wall', x: 308, label: 'the wall between the gardens' },
      { id: 'd:anselma', x: 338, label: 'a woman in her garden' },
      { id: 'd:tollen', x: 380, label: 'the school bell' },
      { id: 'd:school', x: 400, label: 'the school' },
      { id: 'd:ilm', x: 420, label: 'a man reading' },
      { id: 'd:well', x: 446, label: 'the well' },
      { id: 'd:keeper', x: 506, label: 'the last house' },
      { id: 'd:seawall', x: 546, label: 'the sea wall' },
    ],
  },
  row: {
    name: "LAMPWRIGHTS' ROW",
    width: 300,
    houses: [
      { x: 2, w: 50, h: 34, ink: INK.panel, door: 20, sign: 'THE LAMPLIGHTERS' },
      { x: 56, w: 26, h: 26, ink: INK.slate, door: 9, sign: 'SHADES' },
      { x: 85, w: 32, h: 29, ink: INK.panel, door: 12, sign: 'AUBEL' },
      { x: 120, w: 24, h: 24, ink: INK.slate, door: 8 },
      { x: 147, w: 30, h: 31, ink: INK.panel, door: 11, sign: 'WICKS' },
      { x: 180, w: 22, h: 25, ink: INK.slate, door: 7 },
      { x: 205, w: 32, h: 28, ink: INK.panel, door: 12, sign: 'BRASS' },
      { x: 240, w: 26, h: 24, ink: INK.slate, door: 9 },
      { x: 269, w: 31, h: 30, ink: INK.panel, door: 11 },
    ],
    lamps: [
      { x: 16, y: 22, id: 'hall' },
      { x: 54, y: 24, id: 'r1' },
      { x: 83, y: 23, id: 'r2' },
      { x: 145, y: 24, id: 'r3' },
      { x: 203, y: 24, id: 'r4' },
      { x: 238, y: 25, id: 'r5' },
      { x: 267, y: 24, id: 'r6' },
    ],
    npcs: [
      { id: 'aubel', name: 'MOTHER AUBEL', x: 104, style: AUBEL },
      { id: 'prentice', name: 'AN APPRENTICE', x: 214, style: PRENTICE },
    ],
    spots: [{ id: 'hall', x: 24, label: "the Lamplighters' hall" }],
    right: { to: 'market', at: 10 },
  },
  market: {
    name: 'THE OIL MARKET',
    width: 320,
    houses: [
      { x: 4, w: 30, h: 26, ink: INK.slate, door: 11 },
      { x: 37, w: 36, h: 30, ink: INK.panel, door: 14, sign: 'BREAD' },
      { x: 76, w: 26, h: 24, ink: INK.slate, door: 9, sign: 'OIL' },
      { x: 105, w: 30, h: 28, ink: INK.panel, door: 11 },
      { x: 150, w: 30, h: 27, ink: INK.slate, door: 11, sign: 'FERROW' },
      { x: 183, w: 28, h: 31, ink: INK.panel, door: 10 },
      { x: 214, w: 34, h: 26, ink: INK.slate, door: 13, sign: 'OIL' },
      { x: 251, w: 30, h: 30, ink: INK.panel, door: 11 },
      { x: 284, w: 34, h: 25, ink: INK.slate, door: 12 },
    ],
    lamps: [
      { x: 35, y: 24, id: 'baker' },
      { x: 74, y: 25, id: 'm1' },
      { x: 148, y: 25, id: 'maud', gutter: true },
      { x: 212, y: 25, id: 'm2' },
      { x: 282, y: 26, id: 'm3' },
    ],
    npcs: [
      { id: 'baker', name: 'THE BAKER', x: 46, style: BAKER },
      { id: 'maud', name: 'MAUD FERROW', x: 160, style: MAUD },
      { id: 'linnet', name: 'A CLERK', x: 246, hero: 'linnet' },
    ],
    spots: [{ id: 'bakerLamp', x: 30, label: "the baker's lamp" }],
    left: { to: 'row', at: 282 },
    right: { to: 'steps', at: 12 },
  },
  steps: {
    name: 'THE FERRY STEPS',
    width: 340,
    houses: [],
    lamps: [
      { x: 30, y: 30, id: 's1' },
      { x: 120, y: 30, id: 's2' },
      { x: 210, y: 30, id: 's3' },
    ],
    npcs: [
      { id: 'bryn', name: 'A BARGEWOMAN', x: 80, hero: 'bryn' },
      { id: 'dace', name: 'DACE ROOK', x: 196, style: DACE },
    ],
    spots: [
      { id: 'ferry', x: 140, label: 'the ferrymen' },
      { id: 'court', x: 296, label: 'the Court of Names' },
    ],
    left: { to: 'market', at: 300 },
  },
  court: {
    name: 'THE COURT OF NAMES',
    width: 160,
    houses: [],
    lamps: [],
    npcs: [{ id: 'ilm', name: 'AN OLD MAN', x: 142, hero: 'ilm' }],
    spots: [{ id: 'altar', x: 74, label: 'the altar' }],
  },
  // Chapter 5: inside the Clock Tower, from the flooded gearworks up to the bell loft.
  tower: { name: 'THE CLOCK TOWER', width: 330, houses: [], lamps: [], npcs: [], spots: [] },
  // Chapter 9: the Ashbinders' town on the Downs, among its standing stones, the watchtower at the far end.
  kilnhold: {
    name: 'THE KILNHOLD',
    width: 320,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'binder', name: 'an Ashbinder', x: 70, style: { coat: INK.dust, trim: INK.ember, head: 'hood', prop: 'none' } },
      { id: 'potter', name: 'a kiln-keeper', x: 132, style: { coat: INK.slate, trim: INK.brass, head: 'bare', hair: INK.dust, apron: INK.brass, prop: 'none' } },
      { id: 'mourner', name: 'a woman at a stone', x: 196, style: { coat: INK.plum, trim: INK.dust, head: 'shawl', hair: INK.dust, prop: 'none' } },
    ],
    spots: [
      { id: 'stones', x: 104, label: 'the Fenn stone' },
      { id: 'hesk', x: 280, label: 'Hesk, at the watchtower' },
    ],
  },
  // Chapter 9: the high moor at night and morning, Cinder's fire, and the Great Kiln in its stone circle.
  moor: { name: 'THE HIGH MOOR', width: 340, houses: [], lamps: [], npcs: [], spots: [] },
  // An Old Place (oldplaces.ts): a town from before names, in a fold of the river country.
  parish: { name: 'THE BLANK PARISH', width: 300, houses: [], lamps: [], npcs: [], spots: [] },
  // An Old Place on the Downs: a ring of unmarked stones on a hilltop, the wind going round inside it.
  ring: { name: 'THE SCATTERING RING', width: 300, houses: [], lamps: [], npcs: [], spots: [] },
  // Chapter 10: Saltmere's White Pans, the wind-pump, the Brine-Houses and the jetty.
  pans: {
    name: 'THE WHITE PANS',
    width: 330,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'raker', name: 'a salt-raker', x: 64, style: RAKER },
      { id: 'effie', name: 'Effie Harrow', x: 146, style: EFFIE },
      { id: 'isk', name: 'Isk Marrow', x: 248, style: ISK },
    ],
    spots: [
      { id: 'pump', x: 112, label: 'the wind-pump' },
      { id: 'door', x: 302, label: 'the Brine-House door' },
      // Chapter 20, with the sea over the pans.
      { id: 'd:boat', x: 10, label: 'the Quiet' },
      { id: 'd:pump', x: 112, label: 'the wind-pump' },
      { id: 'd:effie', x: 150, label: 'Effie Harrow' },
      { id: 'd:door', x: 302, label: 'the Brine-House doors' },
    ],
  },
  // Chapter 13: the Bellwold. The bell towns, and the Ever-Bell's tower.
  belltown: {
    name: 'THE BELL TOWNS',
    width: 330,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'shouter', name: 'a woman with wax in her ears', x: 44, style: WAX_WOMAN },
      { id: 'child', name: 'a girl', x: 194, style: WAX_GIRL },
      { id: 'tollen', name: 'a Sentry ringing', x: 274, hero: 'tollen' },
    ],
    spots: [
      { id: 'belfry', x: 86, label: 'a bell tower' },
      { id: 'ringer', x: 110, label: 'a still Sentry' },
      { id: 'inn', x: 240, label: 'the inn' },
      { id: 'gate', x: 312, label: 'the road up' },
    ],
  },
  evertower: {
    name: 'THE EVER-BELL',
    width: 300,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'cellar', x: 30, label: 'the cellar steps' },
      { id: 'weightglass', x: 146, label: 'the weight-glass' },
      { id: 'bell', x: 288, label: 'the stair to the bell' },
    ],
  },
  // Chapter 16: what is left of the Ember Downs. The landing, the new stones, the line, the Great Kiln.
  kilnisle: {
    name: 'THE KILN ISLAND',
    width: 300,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'boat', x: 32, label: 'Pell, and the Quiet' },
      { id: 'tide', x: 56, label: 'the tideline' },
      { id: 'newstones', x: 73, label: 'the new stones' },
      { id: 'mother', x: 89, label: 'the third stone from the gate' },
      { id: 'man', x: 108, label: 'a man in the line' },
      { id: 'binder', x: 124, label: 'the Ashbinder with the slate' },
      { id: 'cinder', x: 152, label: 'someone sitting out of the line' },
      { id: 'tamsin', x: 178, label: 'Tamsin Quill' },
      // Afterwards (the island once its chapter is done).
      { id: 'r1', x: 106, label: 'the one who stirs' },
      { id: 'r2', x: 116, label: 'the one who counts' },
      { id: 'r3', x: 136, label: 'the one with the knots' },
      { id: 'r4', x: 146, label: 'the one who hums' },
      { id: 'hesk', x: 254, label: 'Hesk' },
      { id: 'ama', x: 125, label: 'Cinder' },
      { id: 'plant', x: 209, label: 'a bare place by the path' },
    ],
  },
  // Chapter 19: the same rock and stump, with what is left of the Ever-Bell lying about it at low water.
  shards: {
    name: 'THE BELL SHARDS',
    width: 160,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 's:boat', x: 10, label: 'Pell, and the Quiet' },
      { id: 's:lip', x: 50, label: 'the lip of the bell' },
      { id: 's:mark', x: 88, label: 'a piece with the founder’s mark' },
      { id: 's:tollen', x: 126, label: 'the small bell' },
      { id: 's:deep', x: 146, label: 'the deep side of the rock' },
    ],
  },
  // Chapter 15: a rock in a grey sea that was the highest hill in the Bellwold.
  shoal: {
    name: 'THE SHOAL',
    width: 160,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'edge', x: 12, label: 'the water' },
      { id: 'stump', x: 40, label: 'the top of a bell tower' },
      { id: 'vespera', x: 98, label: 'Vespera' },
      { id: 'pell', x: 126, label: 'Pell' },
    ],
  },
  // Chapter 12: Quire. Ledger Canal under its glass roof; the Registry; the Stacks; the Lantern Room.
  canal: {
    name: 'LEDGER CANAL',
    width: 320,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'scribe', name: 'a scribe', x: 54, style: SCRIBE },
      { id: 'vellwoman', name: 'a woman from Vell', x: 134, style: VELL_A },
      { id: 'doorclerk', name: 'a door-clerk', x: 254, style: DOORCLERK },
    ],
    spots: [
      { id: 'pages', x: 100, label: 'a census wall' },
      { id: 'door', x: 302, label: 'the Registry' },
    ],
  },
  registry: {
    name: 'THE REGISTRY',
    width: 250,
    houses: [],
    lamps: [],
    npcs: [{ id: 'ottilie', name: 'Ottilie Quaire', x: 164, style: OTTILIE }],
    spots: [
      { id: 'downstair', x: 20, label: 'the stair down to the Stacks' },
      { id: 'desk', x: 150, label: 'the Registrar’s desk' },
      { id: 'outdoor', x: 232, label: 'the way out' },
      // Chapter 17, the same hall under the sea.
      { id: 'd:rope', x: 16, label: 'the rope' },
      { id: 'd:ledgers', x: 62, label: 'the ledgers on the water' },
      { id: 'd:roof', x: 96, label: 'the glass roof' },
      { id: 'd:book', x: 152, label: 'the book' },
      { id: 'd:stair', x: 236, label: 'the stair down to the Stacks' },
    ],
  },
  stacks: {
    name: 'THE STACKS',
    width: 300,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'upstair', x: 12, label: 'the stair up' },
      { id: 'deserter', x: 150, label: 'the Choir’s shelf' },
      { id: 'diary', x: 230, label: 'a locked drawer' },
      { id: 'clerkstair', x: 290, label: 'the clerks’ stair' },
      // Chapter 17.
      { id: 'd:up', x: 12, label: 'the stair up, and the rope' },
      { id: 'd:walls', x: 60, label: 'the writing on the walls' },
      { id: 'd:linnet', x: 126, label: 'Linnet' },
    ],
  },
  lanternroom: {
    name: 'THE LANTERN ROOM',
    width: 220,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'celldoor', x: 66, label: 'the cell door' },
      { id: 'hood', x: 82, label: 'your lamp, under the hood' },
      { id: 'glass', x: 92, label: 'the glass' },
      { id: 'tam', x: 104, label: 'the junior clerk' },
      { id: 'oldlamp', x: 152, label: 'the city’s lamp' },
    ],
  },
  // Chapter 11: the Violet Rows, the Glass Orchard's slope of grafted trees.
  orchard: {
    name: 'THE VIOLET ROWS',
    width: 330,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'grafter', name: 'a grafter', x: 70, style: GRAFTER },
      { id: 'hob', name: 'Hob Sallow', x: 146, style: HOB },
      { id: 'wren', name: 'Wren Ashgraft', x: 254, hero: 'wren' },
    ],
    spots: [
      { id: 'tree', x: 104, label: 'a grafted tree' },
      { id: 'bed', x: 200, label: 'the empty bed' },
      { id: 'gate', x: 316, label: 'the path up' },
      // Chapter 18, the same rows as a reef.
      { id: 'd:boat', x: 14, label: 'Pell, and the Quiet' },
      { id: 'd:gardener', x: 78, label: 'a gardener in the reef' },
      { id: 'd:seedling', x: 112, label: 'something in the water' },
      { id: 'd:bed', x: 204, label: 'Wren’s seed-bed' },
      { id: 'd:path', x: 318, label: 'the path up to the grove' },
    ],
  },
  // Chapter 11: the oldest grove, and the Mother Pane.
  motherpane: {
    name: 'THE OLDEST GROVE',
    width: 260,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'down', x: 14, label: 'the path down' },
      { id: 'clouded', x: 66, label: 'the clouded trees' },
      { id: 'pane', x: 196, label: 'the Mother Pane' },
      // Chapter 18.
      { id: 'd:down', x: 14, label: 'the path down' },
      { id: 'd:pane', x: 198, label: 'the Mother Pane' },
    ],
  },
  // Chapter 10: under the Brine-House, where the dead are kept in brine.
  cellars: {
    name: 'THE BRINE-HOUSE',
    width: 290,
    houses: [],
    lamps: [],
    npcs: [],
    spots: [
      { id: 'stairs', x: 12, label: 'the steps up' },
      { id: 'shelf', x: 44, label: 'the salt-cake shelf' },
      { id: 'tank', x: 96, label: 'an elder in the brine' },
      { id: 'amos', x: 240, label: 'Grandfather Salt' },
      // Chapter 20: the salt-boxes between the tanks.
      { id: 'd:stairs', x: 12, label: 'the steps up' },
      { id: 'd:shelf', x: 44, label: 'the salt-cake shelf' },
      { id: 'd:tank', x: 84, label: 'an elder in the brine' },
      { id: 'd:cradle', x: 170, label: 'a salt-box' },
      { id: 'd:niece', x: 238, label: 'the last salt-box' },
      { id: 'd:amos', x: 266, label: 'the great tank' },
    ],
  },
  // Chapter 8: the Ferrymen's hall, papered floor to rafters with fares.
  tollhouse: { name: 'THE TOLLHOUSE', width: 160, houses: [], lamps: [], npcs: [], spots: [] },
  // Chapter 8: a town on stilts where the Ferrymen moor. Boardwalks over the river, from Pell's mooring to the far landing.
  reedways: {
    name: 'THE REEDWAYS',
    width: 340,
    houses: [],
    lamps: [],
    npcs: [
      { id: 'fisher', name: 'a child fishing', x: 58, style: { coat: INK.teal, trim: INK.sage, head: 'bare', hair: INK.ember, prop: 'pole' } },
      { id: 'cook', name: 'the eel-cook', x: 92, style: { coat: INK.brass, trim: INK.gold, head: 'shawl', hair: INK.bone, apron: INK.bone, prop: 'none' } },
      { id: 'tamsin', name: 'Tamsin Quill', x: 116, style: { coat: INK.plum, trim: INK.gold, head: 'shawl', hair: INK.ember, apron: INK.lilac, prop: 'none' } },
      { id: 'veils', name: 'a net-mender', x: 146, style: { coat: INK.sage, trim: INK.teal, head: 'cap', hair: INK.dust, prop: 'none' } },
      { id: 'downs', name: 'a kiln-trader', x: 196, style: { coat: INK.dust, trim: INK.ember, head: 'hood', prop: 'none' } },
      { id: 'quire', name: 'a woman from Vell', x: 236, style: { coat: INK.plum, trim: INK.lilac, head: 'bun', hair: INK.bone, prop: 'lamps' } },
      { id: 'ferryman', name: 'a Ferryman', x: 284, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' } },
    ],
    spots: [
      { id: 'post', x: 172, label: "the Ferrymen's post" },
      { id: 'tollhouse', x: 262, label: 'the Tollhouse' },
    ],
  },
};

/** The Clock Tower's three floors, by how far along the climb the company is. */
const TOWER_FLOORS: Array<{ from: number; name: string }> = [
  { from: 0, name: 'THE CLOCK TOWER \u00b7 THE GEARWORKS' },
  { from: 110, name: 'THE CLOCK TOWER \u00b7 THE ESCAPEMENT' },
  { from: 220, name: 'THE CLOCK TOWER \u00b7 THE BELL LOFT' },
];
const towerFloor = (x: number): number => (x >= 220 ? 2 : x >= 110 ? 1 : 0);

type Step =
  | { kind: 'say'; who?: string; text: string; shot?: Shot }
  | { kind: 'choice'; who?: string; text: string; options: string[]; on: (i: number) => void; shot?: Shot }
  | { kind: 'wait'; s: number }
  /** A voice speaking to someone asleep: Z wakes them while it speaks; if it finishes first, they answer it. */
  | { kind: 'wake'; who?: string; text: string; secs: number; prompt: string; on: (woke: boolean) => void }
  | { kind: 'do'; fn: () => void };

interface Walker {
  x: number;
  facing: 1 | -1;
}

function hash(x: number, y: number): number {
  let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** 'MOTHER AUBEL' as 'Mother Aubel', 'THE BAKER' as 'the baker'. */
/**
 * The row a hero's figure starts on so that it stands on the street. They are not all one height: Bryn is short,
 * Odalys a little shorter than Sera, and Tollen hangs over the road with his shadow on it.
 */
const STANDS_LOWER: Partial<Record<HeroKey, number>> = { bryn: 2, odalys: 1, tollen: 3 };
const heroTop = (key: HeroKey): number => FEET - 18 + (STANDS_LOWER[key] ?? 0);

/** What each of the names written on the drowned Stacks' walls is kept by, while it is read. */
const WALLED = Array.from({ length: 34 }, (_, i) => `walled ${i}`);
/** Chapter 14, every name at once: some of the names the game has given the player to hold, and some it never did. */
const EVERY_NAME = ['AUBEL', 'DACE ROOK', 'MAUD FERROW', 'ELLIS FERROW', 'TOBIN VANE', 'HESPER VANE', 'YSOLDE ASHGRAFT', 'BENEDEK', 'ORLA VEY', 'TEAGUE VEY', 'WIL VEY', 'AMOS HARROW', 'EDDA TOLLEN', 'HOLLIS MABRY', 'PIP LISLE', 'CORIN', 'TAM IVERS', 'IVY FERROW', 'WENNA HASK', 'BROTHER HARL', 'CINDER', 'HESK FENN'];

/** How many strokes a name is, on a bell. */
const SYLLABLES: Record<string, number> = {
  AUBEL: 2, 'ELLIS FERROW': 4, 'DACE ROOK': 2, 'ORLA VEY': 3, 'TEAGUE VEY': 2, 'LITTLE WIL': 3, 'AMOS HARROW': 4, 'YSOLDE ASHGRAFT': 4, 'OSSIAN VAEL ILM': 5, ILM: 1,
};

/** The ways between streets that are not at the end of one: where each is, and what is through it. */
const DOORS: Partial<Record<StreetId, Array<[StreetId, number]>>> = {
  steps: [['court', 296]], court: [['steps', 30]], reedways: [['tollhouse', 262]], kilnhold: [['moor', 230]], moor: [['kilnhold', 30]],
  pans: [['cellars', 302]], cellars: [['pans', 14]], orchard: [['motherpane', 300]],
  canal: [['registry', 302]], registry: [['stacks', 236], ['stacks', 20], ['canal', 60]], stacks: [['lanternroom', 290], ['registry', 12]], lanternroom: [['stacks', 14]],
  belltown: [['evertower', 280]], evertower: [['belltown', 14]],
  nave: [['undercroft', 132], ['loft', 344]], undercroft: [['nave', 12]], loft: [['nave', 12]], edge: [['delta', 290]],
};

/** How far apart the company walks: closer once six follow, so the last of them is still on the page. */
const followGap = (n: number): number => (n >= 6 ? 11 : n >= 5 ? 12 : 14);

function titled(name: string): string {
  return name
    .toLowerCase()
    .split(' ')
    .map((w) => (['the', 'a', 'an'].includes(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ');
}

/** The light a street is seen in: the prologue is dusk and night; Act I ends at dawn. */
export type Light = 'dusk' | 'dawn' | 'day' | 'night';

/** Someone or something standing in a cutscene: a hero, a foe, a townsperson, or a fire to sit by. */
export interface Figure {
  kind: 'hero' | 'folk' | 'fire' | 'sleeper' | 'sentry';
  /** A sleeper's coat. */
  ink?: number;
  x: number;
  key?: HeroKey;
  flip?: boolean;
  style?: FolkStyle;
  name?: string;
  /** Asleep: lying down. */
  asleep?: boolean;
  /** Which one this is, for a script that moves or removes it. */
  id?: string;
  /** Fading: how much of the world shows through (0 to 1). */
  thin?: number;
}

/** A cutscene from anywhere: a street, its light, who is there, and what is said. */
export interface SceneSpec {
  /** Story flags the street should be drawn by. */
  flags?: string[];
  street: StreetId;
  light: Light;
  x: number;
  facing?: 1 | -1;
  party: HeroKey[];
  /** The header's right side: the chapter, or what the night is. */
  title: string;
  music?: TrackId | null;
  /** Heard from somewhere other than the street it is seen in. */
  room?: Room;
  /** The Court after the Reading: the nave under water, every lamp dark, Vespera at the altar. */
  drowned?: boolean;
  /** The Clock Tower's clock is going. */
  runs?: boolean;
  figures?: Figure[];
  /** `do` is something that happens (or is heard) just before the line, after its wait. */
  lines: Array<{ who?: string; text?: string; shot?: Shot; wait?: number; quiet?: boolean; do?: () => void }>;
}

export class Walk {
  street: StreetId = 'row';
  light: Light = 'dusk';
  x = 60;
  facing: 1 | -1 = 1;
  moving = false;
  named = false;
  lantern = false;
  /** The run: Vell going dark behind the party, street by street. */
  running = false;
  done = false;
  onDone: (() => void) | null = null;
  readonly flags = new Set<string>();
  readonly followers: Array<{ key: HeroKey; w: Walker }> = [];

  private queue: Step[] = [];
  private reveal = 0;
  private readonly telling = new Telling();
  /** The last line spoken, kept on the page while a scene plays out between lines. */
  private lastLine: { who?: string; text: string } | null = null;
  private lastShot: Shot | null = null;
  /** Who Sera is talking to, so the conversation is framed as two portraits. */
  private convo: PortraitKey | null = null;
  /** Letterboxing, 0 to 1: the page closes in for scenes. */
  private cine = 0;
  /** The opening: the camera drifts along the rooftops before the player is given the street. */
  private intro = 0;
  private choiceSel = 0;
  /** How long the voice in a 'wake' step has been speaking. */
  private wakeAge = 0;
  private waitLeft = 0;
  private fade = 0;
  private fadeDir = 0;
  private pending: (() => void) | null = null;
  private darkX = 0;
  private darkDelay = 0;
  private caught = 0;
  private bubbleT = 0;
  private chatClock = 6;
  private chatIdx = 0;
  private chat: { key: HeroKey; text: string; life: number; age: number } | null = null;
  private lastDrawT = 0;
  private drawDt = 0;
  private fallen = false;
  private stepT = 0;

  /**
   * Chapter 1, The Last Lamp: waking in the Lamplighters' hall after the Reading, the Row under water to
   * the knee, nothing lit but the lantern. 'wake' plays it; 'prologue' is the walk to the Reading.
   */
  mode: 'prologue' | 'wake' | 'tower' | 'leave' | 'fare' | 'scene' | 'reed' | 'downs' | 'old' | 'salt' | 'glass' | 'quire' | 'bell' = 'prologue';
  /** Chapter 7: 0 at the Court's doors, 1 Ilm, 2 the cost, 3 the Lamplighters, 4 the ferry, 5 on the water. */
  private leaveStage = 0;
  /** A quiet beat: no header, no hints. */
  private quiet = false;
  /** Chapter 7's night on the water (0 while on the Steps). */
  private nightT = 0;
  /** Chapter 2: where Pell's ferry is, coming in out of the dark (-30 before it is seen). */
  private pellX = -30;
  /** Chapter 8: what the walk asks main for (Tamsin's stall, the Tollhouse), and how far the chapter has got. */
  request: 'shop' | 'tollhouse' | 'dive' | 'rest' | null = null;
  private reedStage = 0;
  /** A cutscene's people, and its header. */
  private figures: Figure[] = [];
  private sceneTitle = '';
  private drowned = false;
  /** Odalys answered the voice and left. */
  private odalysGone = false;
  /** A fight the walk is asking for (the Smoothfaces in the dark past the light); main takes it from here. A boss fight names its boss. */
  fight: { foes: string[]; lead: string; boss?: string; level?: number; /** Names the foes carry (an Echo wearing someone's voice). */ names?: string[]; ally?: 'vespera' | 'wren'; /** Act III: met at the sea's level by whoever is aboard. */ sea?: boolean; /** How many that is, if not a plain count (someone whose strength is no use here is half). */ company?: number; /** Hesk, with the brand down. */ asking?: boolean } | null = null;
  /** Chapter 5's beats: 0 climbing, 1 the gearworks fought, 2 the escapement fought, 3 at the bell, 4 the Hour-Keeper beaten, 5 the view. */
  private towerStage = 0;
  /** Seconds since the view from the top opened (0 while it is shut). */
  private viewT = 0;
  /** Once the clock runs again, the wheels turn. */
  private clockRuns = false;
  /** Chapter 1's beats: 0 walking to the dark, 1 fought, 2 met Dace on the bridge. */
  private wakeStage = 0;

  // The Court.
  private courtStage = 0;
  private choir: Array<{ x: number; to: number }> = [];
  private vespera = false;
  private aubelX = -20;
  private altarLit = false;
  private nameT = 0;
  private darkRows = 0;
  private pewSmooth = false;
  private daceSmooth = false;
  private closeup = -1;
  private water = 46;

  constructor(mode: 'prologue' | 'wake' | 'tower' | 'leave' | 'fare' | 'scene' | 'reed' | 'downs' | 'old' | 'salt' | 'glass' | 'quire' | 'bell' = 'prologue') {
    this.mode = mode;
    if (mode === 'wake') {
      this.wakeUp();
      return;
    }
    if (mode === 'tower') {
      this.climbIn();
      return;
    }
    if (mode === 'leave') {
      this.leaving();
      return;
    }
    if (mode === 'fare') {
      this.fare();
      return;
    }
    // A cutscene is filled in by Walk.scene, not here.
    if (mode === 'scene') return;
    // Chapter 8 is set up by Walk.reedways, which knows who is still in the company.
    if (mode === 'reed' || mode === 'downs' || mode === 'old' || mode === 'salt' || mode === 'glass' || mode === 'quire' || mode === 'bell') return;
    audio.music('dusk');
    this.intro = 0.0001;
    this.wait(5.2);
    this.say(undefined, 'Vell, at dusk. Tonight is the Reading, and tonight the Lamplighters\u2019 girl is to be named.');
  }

  // ------------------------------------------------------------------ Chapter 1: The Last Lamp

  private wakeUp(): void {
    this.cue('vell_dark');
    this.street = 'row';
    this.light = 'night';
    this.x = 22;
    this.facing = 1;
    this.named = true;
    this.lantern = true;
    this.flags.add('aubel');
    this.flags.add('dace');
    this.join('bryn');
    this.join('linnet');
    this.say(undefined, 'Waking. Water to the knee, cold, and the hall dark except for the lamp you are still holding. Only two others are in the hall with you.');
    this.say('BRYN', 'She\u2019s awake. Good. I was about to start talking to the lamp.', { left: 'sera', right: 'bryn' });
    this.say('SERA', 'Where is everyone?', { left: 'sera', right: 'bryn', exprL: 'sad' });
    this.say('LINNET', 'Gone. Or here and not here. (I counted.) The Reading unsang the lamps on the Court\u2019s walls, and every name on them went out with them. Ours were never on them. We\u2019re visitors. And yours was in Aubel\u2019s hands.', { left: 'sera', right: 'linnet' });
    this.say('BRYN', 'So we\u2019re spared on a technicality. I\u2019ll take it.', { left: 'sera', right: 'bryn' });
    this.say('LINNET', 'The light costs. Every time it does anything, it burns a little lower. I\u2019ll keep count. (I was going to anyway.)', { left: 'sera', right: 'linnet' });
    this.say(undefined, 'Beyond the lantern\u2019s circle the Row is black, and something in the black is standing very still.');
  }

  /** Chapter 1 as the walk goes: the fight in the dark, then Dace on the bridge, then the end of the Row. */
  private wakeBeats(): void {
    if (this.busy || this.fadeDir !== 0) return;
    if (this.wakeStage === 0 && this.x > 132) {
      this.wakeStage = 0.5;
      this.say(undefined, 'Two of them, standing in the water just past the light. Their faces have gone smooth. One of them still wears the baker\u2019s apron.');
      this.say('BRYN', 'They\u2019re turning toward the lamp.', { left: 'sera', right: 'bryn' });
      this.act(() => {
        // Nothing is played for what comes after it: Dace is met in silence, and it is meant.
        audio.music(null);
        this.fight = { foes: ['smoothface', 'smoothface'], lead: 'Two Smoothfaces turn toward the lantern. One wears the baker\u2019s apron.' };
      });
    }
    if (this.wakeStage === 1 && this.x > 222) {
      this.wakeStage = 2;
      this.say(undefined, 'Dace Rook is standing on the Lamplighters\u2019 bridge where it crosses the water at the end of the Row. Only a mouth is left of his face.');
      this.say('DACE', 'Sera, run.', { left: 'sera', exprL: 'sad', right: 'dace', exprR: 'blank' });
      this.say(undefined, 'There is nothing in him to fight. You walk past him.');
      this.say('SERA', 'I am.', { left: 'sera', exprL: 'sad', tearL: true, right: 'dace', exprR: 'blank' });
      this.say('DACE', 'Sera, run.', { left: 'sera', exprL: 'sad', right: 'dace', exprR: 'blank' });
    }
    if (this.wakeStage === 2 && this.x > 276) {
      this.wakeStage = 3;
      this.say(undefined, 'From the end of the Row you can see across the water. On the Ferry Steps, someone has lit a fire.');
      this.say('SERA', 'Someone\u2019s still out there.');
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    }
  }

  // ------------------------------------------------------------------ Chapter 5: The Clock Tower

  /**
   * The Sentries on the bridges to the Court move only on the hour, and there has been no hour since the
   * oldest lamp went out. The company climbs the stopped tower to start it again.
   */
  private climbIn(): void {
    // Three streets hold their light by now.
    this.cue('vell_dark', 0.6);
    this.street = 'tower';
    this.light = 'night';
    this.x = 50;
    this.facing = 1;
    this.named = true;
    this.lantern = true;
    this.flags.add('aubel');
    this.flags.add('dace');
    this.join('bryn');
    this.join('linnet');
    this.join('odalys');
    this.say(undefined, 'The Clock Tower. Its door is off its hinges and the river is in the bottom of it, among the gearworks. Above, very far up, the great bell hangs still.');
    this.say('LINNET', 'The bridges to the Court are held by Sentries, and Sentries only move on the hour. There hasn\u2019t been an hour since the oldest lamp on the Court\u2019s wall went out. (I asked the clock. It didn\u2019t answer.)', { left: 'sera', right: 'linnet' });
    this.say('ODALYS', 'So we go up and make one.');
    this.say('BRYN', 'Wet stairs. Lovely. Mind the wheels, they bite.', { left: 'sera', right: 'bryn' });
  }

  /** Chapter 5 as the climb goes. */
  private towerBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.fight) return;
    if (this.towerStage === 0 && this.x > 66) {
      this.towerStage = 0.5;
      this.say(undefined, 'Two bells hang over the water between the wheels, each above its own shadow. As the light reaches them they turn.');
      this.say('SERA', 'Watch them. They swing before they strike.');
      this.act(() => {
        this.fight = { foes: ['sentry', 'sentry'], lead: 'Two Hollow Sentries turn over the flooded gearworks. Watch the bells: they swing before they strike.' };
      });
    }
    if (this.towerStage === 1 && this.x > 112) {
      this.towerStage = 1.2;
      this.say(undefined, 'Up the first stair, out of the water. Dry boards, and over them the escapement: a wheel as tall as a house, stopped between one tooth and the next.');
      this.say('LINNET', 'Forty stairs. (Thirty-nine. The last one was a plank.)', { left: 'sera', right: 'linnet' });
    }
    if (this.towerStage === 1.2 && this.x > 172) {
      this.towerStage = 1.5;
      this.say(undefined, 'A Sentry hangs in the stopped pendulum\u2019s shadow, and a moth comes off the wheel toward the names you carry.');
      this.act(() => {
        this.fight = { foes: ['sentry', 'lampmoth'], lead: 'A Sentry over the escapement, and a lamp-moth drawn to the names you hold.' };
      });
    }
    if (this.towerStage === 2 && this.x > 224) {
      this.towerStage = 2.5;
      this.say(undefined, 'The bell loft. The louvres stand open on the night, and the great bell fills the middle of it. Something is welded to the bell, and a clock face is set in it, the hands stopped at nothing.');
      this.say('BRYN', 'Who welds a thing like that to a bell?', { left: 'sera', right: 'bryn' });
      this.say('SERA', 'It moves on the hour. Count the chimes.');
      this.say('ODALYS', 'Every third one, guard. I can count to three.');
    }
    if (this.towerStage === 2.5 && this.x > 262) {
      this.towerStage = 3;
      this.act(() => {
        this.fight = { foes: ['hourkeeper'], lead: 'Above the stopped gearworks, a Sentry hangs welded to the great bell. The hands on its face begin to move.', boss: 'hourkeeper' };
      });
    }
  }

  /** The view from the top, and the clock taking up the hour again. */
  private theView(): void {
    this.towerStage = 5;
    audio.music(null);
    this.say(undefined, 'The Hour-Keeper comes away from the bell in pieces. The loft is quiet. Through the louvres, the whole of Vell lies below.');
    this.act(() => {
      this.viewT = 0.0001;
    });
    this.wait(2.4);
    this.say(undefined, 'From the top, Vell is almost all dark: a black city with a few lines of light in it, and the river through the middle like a crease in a page.');
    this.act(() => audio.music('sera'));
    this.say('SERA', 'Forty-one streets lit. At dusk it was four hundred.');
    this.say('LINNET', 'Forty-one. (I counted too.) (I wish I hadn\u2019t.)', { left: 'sera', right: 'linnet', exprL: 'sad' });
    this.say(undefined, 'Far downriver there is a red glow along the edge of the sky.');
    this.say('ODALYS', 'That\u2019s the Downs. The kilns. That\u2019s home.');
    this.say(undefined, 'And on the roof of the Court of Names, small and very still, a veiled figure is looking up at them.');
    this.say('BRYN', 'She\u2019s seen us.', { left: 'sera', right: 'bryn' });
    this.say('SERA', 'Good.');
    this.act(() => {
      this.clockRuns = true;
      audio.toll('tower', 1);
    });
    this.say(undefined, 'Below them the great wheels take up the hour. The bell strikes one, and on the bridges to the Court the Sentries turn, and go back to their posts.');
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  // ------------------------------------------------------------------ the Old Places

  /** The Old Place being walked, how many of its fights are done, and whether this is the first visit. */
  old: OldPlace | null = null;
  private oldFight = 0;
  private oldFirst = false;
  private oldStage = 0;
  /** The testimony: the place as it was, a thousand years ago. */
  private past = false;

  /** An Old Place: in by the lantern; its fights; the first time, its testimony and its gear. */
  static oldPlace(op: OldPlace, o: { first: boolean; partyLevel: number; company: HeroKey[] }): Walk {
    const w = new Walk('old');
    w.old = op;
    w.oldFirst = o.first;
    w.street = op.place as StreetId;
    w.light = 'night';
    w.x = 22;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    for (const k of o.company) w.join(k);
    audio.music('oldplace');
    w.quiet = true;
    if (o.first) {
      for (const line of op.intro) w.say(undefined, line);
      // The rule of every Old Place, said once: it keeps you (game.ts oldRun).
      w.say(undefined, 'There is no resting in an Old Place. The hurts from one fight go with you into the next.');
    } else w.say(undefined, op.again);
    if (o.partyLevel < op.level - 2) {
      // The road asks before a country far above the company; an Old Place asks too, at its door.
      w.say('BRYN', `Whatever’s in there is stronger than we are. I’d let it sleep, for now.`, { left: 'bryn', right: 'sera' });
      w.queue.push({
        kind: 'choice',
        text: `Danger ${op.level}. The company is level ${o.partyLevel}. No rest inside.`,
        options: ['Go in anyway', 'Come back when we’re stronger'],
        on: (i) => {
          if (i === 1) {
            w.queue.length = 0;
            w.flags.add('turned');
            w.act(() => {
              w.done = true;
              w.fadeDir = 1;
              w.pending = () => w.onDone?.();
            });
          }
        },
      });
    }
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** Beaten in an Old Place: back out to the road (it is still there, and so are they). */
  leaveOld(): void {
    this.fight = null;
    this.done = true;
    this.onDone?.();
  }

  private oldHint(): string {
    if (!this.old) return '';
    if (this.oldFight < this.old.fights.length) return 'Keep to the lantern. Something lives here.';
    return this.oldFirst ? 'The dusk-stone, at the end of the street.' : '';
  }

  /** Fights where they wait; then, the first time, the dusk-stone and what it remembers. */
  private oldBeats(): void {
    const op = this.old;
    if (!op || this.busy || this.fadeDir !== 0 || this.fight || this.done) return;
    const f = op.fights[this.oldFight];
    if (f && this.x + 7 > f.x) {
      this.say(undefined, f.lead);
      this.act(() => {
        this.fight = { foes: f.foes, lead: f.lead, level: op.level };
      });
      return;
    }
    if (f) return;
    if (this.oldStage === 0 && (this.x + 7 > 262 || !this.oldFirst)) {
      this.oldStage = 1;
      if (this.oldFirst) this.testimony(op);
      else this.say(undefined, 'There’s nothing more here tonight.');
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    }
  }

  /** The place's memory, told by someone who was there: the street as it was, then back. */
  private testimony(op: OldPlace): void {
    const lines = op.testimony.lines;
    this.say(undefined, lines[0][1]);
    this.wait(0.8);
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.past = true;
        this.light = 'dusk';
        this.figures = PAST_FIGURES[op.id] ?? [];
        audio.music(op.testimony.music ?? 'letting');
      };
    });
    // The last lines (after the light goes) are back in the present.
    const back = lines.findIndex((l, i) => i > 1 && l[0] === '');
    lines.forEach(([who, text], i) => {
      if (i === 0) return;
      if (i === back) {
        this.act(() => {
          this.fadeDir = 1;
          this.pending = () => {
            this.past = false;
            this.light = 'night';
            this.figures = [];
            audio.music('oldplace');
          };
        });
        this.wait(1);
      }
      if (i > 2 && i < back && i % 2 === 1) this.wait(1.2);
      // 'ODALYS?' only if she is with them; 'ILM!ODALYS' only if she isn't.
      const [name, cond] = who.split(/[?!]/);
      const here = (k: string): boolean => this.followers.some((f) => f.key === k.toLowerCase());
      if (who.includes('?') && !here(name)) return;
      // Nor anyone else who is not with them: in Act I the road is open before Ilm has joined.
      if (name && !NARRATORS[name] && !here(name)) return;
      if (who.includes('!') && here(cond)) return;
      const key = name.toLowerCase() as PortraitKey;
      // The one remembering is alone at the page: it is their memory, not a conversation. (As they were then: see drawFrame.)
      this.say(name || undefined, text, name ? { left: NARRATORS[name] ?? key } : undefined);
    });
    this.act(() => {
      this.flags.add(`testimony:${op.id}`);
      this.flags.add(`loot:${op.id}`);
    });
    this.say(undefined, op.lootLine);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** The Scattering Ring: a bare hilltop, heather to the edge of the sky, a ring of unmarked stones and the wind
   *  going round inside it, ash in the wind. In Hesk's memory, the same hill on a winter night thirty years ago. */
  private drawRing(s: Screen, t: number, cam: number): void {
    const past = this.past;
    this.bandSky(s, past ? [[14, INK.ink], [24, INK.panel]] : [[10, INK.slate], [17, INK.lilac], [26, INK.dust]]);
    if (past && !land.on) for (let i = 0; i < 50; i++) {
      const x = Math.floor(hash(i, 43) * 420 - cam * 0.05) % COLS;
      if (x >= 0) s.set(x, 4 + Math.floor(hash(i, 47) * 14), '.', INK.dust);
    }
    if (land.on) return;
    this.hills(s, cam, 0.2, 26, 2, 0.04, past ? INK.slate : INK.plum, past ? INK.dust : INK.lilac, 51);
    this.heath(s, cam, 31, past, false);
    // The ring: stones stood round the hilltop, the far ones smaller, none of them marked. The tallest has a hollow.
    // Taller than a person, the far side of the ring lower and further off; the tallest has a hand's hollow in it.
    const ring: Array<[number, number, number]> = [[40, 10, 19], [96, 12, 22], [150, 11, 20], [204, 12, 23], [256, 14, 29], [300, 11, 21]];
    // Pale, against the dusk: blank stone is the lightest thing on the hill.
    const lit = past ? [INK.bone, INK.dust, INK.slate] : [INK.paper, INK.bone, INK.slate];
    for (const [x0, w, h] of ring) {
      const sx = x0 - cam;
      if (sx < -16 || sx > COLS) continue;
      for (let y = FEET - h; y <= FEET; y++) for (let d = 0; d < w; d++) {
        const x = sx + d;
        // Weathered round at the top, a little narrower than at the foot.
        const top = y - (FEET - h);
        if (x < 0 || x >= COLS || (top < 2 && (d < 2 - top || d > w - 3 + top))) continue;
        // Smooth and unmarked, unlike every stone in the Kilnhold: only lichen, low down.
        const lichen = top > h * 0.6 && hash(x0 + d, y) > 0.9;
        s.set(x, y, lichen ? '.' : ' ', past ? INK.slate : INK.sage, d === 0 ? lit[0] : d < w * 0.55 ? lit[1] : lit[2]);
      }
      // The hollow worn by every hand that came here: four fingers over a palm, warm when the lantern is near.
      if (x0 === 256) {
        const near = Math.abs(this.x + 7 - 263) < 30 && !past;
        const glow = near && Math.sin(t * 2) > -0.4;
        const hollow = glow ? INK.gold : INK.slate;
        for (const [d, y] of [[5, -18], [6, -19], [7, -19], [8, -18], [5, -17], [6, -17], [7, -17], [8, -17], [5, -16], [6, -16], [7, -16], [8, -16], [9, -16], [6, -15], [7, -15]])
          if (sx + d >= 0 && sx + d < COLS) s.set(sx + d, FEET + y, ' ', INK.ink, hollow);
      }
    }
    // The wind going round inside the ring, ash in it.
    for (let i = 0; i < 36; i++) {
      const a = t * 0.9 + i * 0.37;
      const x = Math.floor(((hash(i, 53) * 300 + t * (18 + hash(i, 54) * 20)) % 300) - cam);
      const y = FEET - 4 - Math.floor(hash(i, 55) * 22) + Math.round(Math.sin(a) * 2);
      if (x >= 0 && x < COLS && y > 3) s.set(x, y, hash(i, 56) > 0.7 ? '~' : '.', past ? INK.slate : hash(i, 57) > 0.85 ? INK.ember : INK.bone);
    }
    for (let x = 0; x < COLS; x++) for (let y = FEET - 1; y <= FEET + 2; y++) s.set(x, y, hash(x + cam, y) > 0.82 ? ',' : ' ', past ? INK.panel : INK.slate, y === FEET + 2 ? INK.ink : past ? INK.slate : INK.dust);
  }

  /** The Blank Parish: foundations, steps up to nothing, cold hearths and a well, and the dusk-stone at the end. As it was, at dusk, in the testimony. */
  private drawParish(s: Screen, t: number, cam: number): void {
    const past = this.past;
    if (past) this.bandSky(s, [[9, INK.plum], [15, INK.rose], [20, INK.gold], [24, INK.dust]]);
    else this.bandSky(s, [[12, INK.ink], [20, INK.panel], [26, INK.slate]]);
    if (!past && !land.on) {
      // A low moon, enough to see the footings by.
      const mx = 120 - Math.floor(cam * 0.04);
      [2, 3, 3, 2].forEach((half, r) => {
        for (let c = -half; c <= half; c++) if (mx + c >= 0 && mx + c < COLS) s.set(mx + c, 6 + r, ' ', INK.ink, INK.bone);
      });
    }
    if (!past && !land.on) for (let i = 0; i < 40; i++) {
      const x = Math.floor(hash(i, 23) * 420 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t * 0.8 + i) > -0.3) s.set(x, 4 + Math.floor(hash(i, 29) * 13), hash(i, 25) > 0.85 ? '+' : '.', hash(i, 25) > 0.85 ? INK.bone : INK.dust);
    }
    if (land.on) return;
    this.hills(s, cam, 0.25, 25, 2, 0.05, past ? INK.lilac : INK.panel, past ? INK.rose : INK.dust, 31);
    // Grass, long, over everything.
    for (let y = 30; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const r = hash(x + cam, y + 50);
      s.set(x, y, r > 0.82 ? (r > 0.92 ? '"' : "'") : ' ', past ? INK.sage : INK.dust, past ? INK.teal : INK.slate);
    }
    // The houses: footings and a hearth, now; whole, with roofs and lit doors, in the testimony.
    for (const [hx0, w] of [[10, 22], [46, 18], [96, 24], [136, 18], [178, 22]] as Array<[number, number]>) {
      const hx = hx0 - cam;
      if (hx > COLS || hx + w < 0) continue;
      const wall = past ? 11 : 3 + (hx0 % 3);
      for (let y = FEET - wall; y <= FEET; y++) for (let d = 0; d < w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        const door = past && d >= Math.floor(w / 2) - 1 && d <= Math.floor(w / 2) + 1 && y > FEET - 5;
        const win = past && (d === 3 || d === w - 4) && (y === FEET - 7 || y === FEET - 6);
        const broken = !past && y < FEET - 1 && hash(d + hx0, y + 61) > 0.7;
        if (broken) continue;
        // Stones in courses: a seam every few cells, offset each row.
        const seam = (d + (y % 2) * 2) % 5 === 0;
        s.set(x, y, door || win ? ' ' : seam ? '|' : ' ', past ? INK.dust : INK.slate, door || win ? INK.gold : past ? INK.bone : y % 2 ? INK.dust : INK.bone);
      }
      if (past) for (let r = 0; r < 4; r++) for (let d = -1 + r; d <= w - r; d++) {
        const x = hx + d;
        if (x >= 0 && x < COLS) s.set(x, FEET - 12 - (3 - r), r === 0 ? '^' : '/', INK.brass, INK.sage);
      }
      // The hearth: a small arch of stones, cold now.
      const hc = hx + Math.floor(w / 2) + 5;
      if (!past) for (let d = -2; d <= 2; d++) if (hc + d >= 0 && hc + d < COLS) s.set(hc + d, FEET - 3, d === -2 ? '(' : d === 2 ? ')' : '_', INK.bone, INK.slate);
    }
    // Steps that go up to nothing.
    const st = 82 - cam;
    for (let k = 0; k < 4; k++) for (let d = k * 2; d < 10; d++) if (st + d >= 0 && st + d < COLS) s.set(st + d, FEET - k, '=', INK.bone, past ? INK.dust : INK.slate);
    // The well.
    const wl = 164 - cam;
    for (let d = 0; d < 7; d++) for (let y = FEET - 3; y <= FEET; y++) if (wl + d >= 0 && wl + d < COLS) s.set(wl + d, y, y === FEET - 3 ? '=' : d === 0 || d === 6 ? '|' : ' ', INK.bone, d === 0 || d === 6 || y === FEET - 3 ? INK.dust : INK.ink);
    // The dusk-stone: one tall stone with a hollow worn at shoulder height, where the hands went.
    const ds = 262 - cam;
    if (ds > -10 && ds < COLS) {
      this.standingStone(s, ds, 9, 18, !past, 41, cam);
      for (let d = 3; d < 6; d++) for (let y = FEET - 12; y < FEET - 10; y++) if (ds + d >= 0 && ds + d < COLS) {
        // At the hollow, by the lantern, the marks show for a moment: a tune, not a name.
        const near = Math.abs(this.x + 7 - 266) < 24 && !past;
        s.set(ds + d, y, near && Math.sin(t * 2 + d) > 0 ? '~' : ' ', INK.gold, INK.ink);
      }
    }
    // The path, grassed over.
    for (let x = 0; x < COLS; x++) for (let y = FEET - 1; y <= FEET + 2; y++) s.set(x, y, hash(x + cam, y) > 0.8 ? ',' : ' ', past ? INK.sage : INK.slate, y === FEET + 2 ? INK.ink : past ? INK.dust : INK.panel);
  }

  // ------------------------------------------------------------------ Chapter 9: The Ember Downs

  /** How far Chapter 9 has got: 0 the Kilnhold by day, 1 the raid, 2 Cinder's fire, 3 the theft, 4 the Kiln, 5 after. */
  private downsStage = 0;
  /** The Lantern spent while Hesk has it, and what is still owed to the next whole point. */
  private stolenLost = 0;
  private stolenOwe = 0;

  /** Odalys's home moor: the Kilnhold among its stones, Hesk's case, the raid, Cinder, the theft, the Kiln. */
  static downs(withOdalys: boolean): Walk {
    const w = new Walk('downs');
    w.street = 'kilnhold';
    w.light = 'day';
    w.x = 22;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    w.figures = [{ kind: 'folk', x: 54, style: ASH_GREY, name: '', flip: true }];
    audio.music('downs');
    w.quiet = true;
    w.say(undefined, 'The Ember Downs. Two days up from the river the land goes high and bare, and the wind carries ash off it like snow that won’t settle.');
    w.wait(1.4);
    w.say(undefined, 'The Kilnhold stands among standing stones. Every stone is pressed with names in ash, from the ground to as high as a woman can reach.');
    if (withOdalys) {
      w.say('ODALYS', 'Every Fenn who ever died is on one of these. My mother’s on the third from the gate.', { left: 'odalys', right: 'sera' });
      w.say('HESK', 'Little sister. And Vell’s lamp. Come in out of the wind. Nobody here will take anything from you that you don’t give.', { left: 'odalys', right: 'hesk', exprR: 'smile' });
    } else {
      w.say(undefined, 'The woman in ash-grey is waiting at the first stone. She came up from the river ahead of them.');
      w.say('HESK', 'You came anyway. Good. Come in out of the wind. I want you to see what my sister gave up.', { left: 'sera', right: 'hesk' });
    }
    w.act(() => {
      // Hesk goes ahead to the watchtower, and waits there to make her case.
      w.figures = [{ kind: 'folk', x: 284, style: ASH_GREY, name: '', flip: true }];
      w.quiet = false;
    });
    return w;
  }

  /** The Kilnhold's people, the Fenn stone, and Hesk's case at the watchtower. */
  private downsTalk(id: string): void {
    const o = !this.odalysAway;
    switch (id) {
      case 'binder':
        this.say('AN ASHBINDER', 'We press the dead into the stones while the ash is still warm. The Choir can sing a name out of a living throat. It can’t sing one out of stone.');
        this.say('AN ASHBINDER', 'Hesk says there’s room on the stones for a whole city.');
        break;
      case 'potter':
        this.say('A KILN-KEEPER', 'The little kilns are for the household dead. The Great Kiln’s for more than that. It’s up past the circle. Nobody goes up there but Hesk.');
        if (!this.flags.has('old:ring')) {
          // The right person: an Old Place, heard of in town.
          this.say('A KILN-KEEPER', 'Then there’s the old ring, on the hilltop past Cinder’s camp, where the Nameburnt are. Blank stones. The wind won’t leave it alone. Nobody goes up there at all. Not even Hesk.');
          this.say(undefined, 'Rumour noted: a ring of blank stones on the hilltop past Cinder’s camp.');
          this.act(() => this.flags.add('old:ring'));
        }
        break;
      case 'mourner':
        this.say('A WOMAN AT A STONE', 'My son’s on this one. I can’t read. I come and put my hand on it.');
        this.say('A WOMAN AT A STONE', 'It’s warm, some days. That’s the kiln, still in it.');
        break;
      case 'stones':
        if (o) {
          this.say('ODALYS', 'Merrin Fenn. My mother. She asked for it at the end, and I pressed it myself. Hesk did our father. She was better at it. She was better at all of it.', { left: 'odalys', exprL: 'sad', right: 'sera' });
          this.say('ODALYS', 'There’s a stone with my name on it up in the circle. They make one for every child, the day it’s born. It waits.', { left: 'odalys', right: 'sera' });
        } else {
          this.say(undefined, 'Fenn after Fenn after Fenn, in ash, down the face of the stone. At the bottom someone has left a space.');
        }
        break;
      case 'hesk':
        if (this.flags.has('case')) {
          this.say('HESK', 'Sleep on it. The tower’s warm.', { left: 'sera', right: 'hesk' });
          break;
        }
        this.say('HESK', 'Sit. I’ll say this once, and then you can sleep on it.', { left: 'sera', right: 'hesk' });
        this.say('HESK', 'The Choir unsings. Fire doesn’t care what’s sung. Put that lamp in the Great Kiln and every name in it is pressed into ash. Vell, kept, for good. Nobody will ever unsing it again.', { left: 'sera', right: 'hesk' });
        this.say('LINNET', 'And Sera?', { left: 'linnet', right: 'hesk' });
        this.say('HESK', 'She’d be kept too. The way ash is kept.', { left: 'linnet', right: 'hesk' });
        this.wait(1.6);
        this.say('HESK', 'Never cold again. Never hungry. Never anything. I won’t pretend that’s nothing.', { left: 'sera', right: 'hesk', exprR: 'sad' });
        if (o) {
          this.say('ODALYS', 'Hesk.', { left: 'odalys', exprL: 'sad', right: 'hesk' });
          this.say('HESK', 'You know I’m right. You’d have stayed to argue if I wasn’t.', { left: 'odalys', right: 'hesk' });
        } else {
          this.say('HESK', 'My sister would tell you I’m right. She’d have stayed to argue if I wasn’t.', { left: 'sera', right: 'hesk' });
        }
        this.say('SERA', 'I’ll think about it.', { left: 'sera', right: 'hesk' });
        this.act(() => this.flags.add('case'));
        this.nightFalls();
        break;
    }
  }

  /** Evening at the Kilnhold, then the raid. */
  private nightFalls(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'night';
        this.downsStage = 1;
        this.figures = [];
        audio.music(null);
        this.placeCompany(196, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, 'They are given beds in the watchtower. At dusk the wind drops, and the ash stops falling.');
    this.wait(1.4);
    this.say(undefined, 'Then someone down at the stones starts shouting.');
    this.say(undefined, 'The Nameburnt come down out of the dark: people with charcoal for skin, who burned their own names to get away from the Choir. Nothing can unsing them now. Nothing can hold them either.');
    this.say('BRYN', 'Not the stones. They’re coming for the lamp!', { left: 'bryn', right: undefined });
    this.act(() => {
      this.quiet = false;
      this.fight = { foes: ['nameburnt', 'nameburnt'], lead: 'The Nameburnt come over the stones toward the lantern, grabbing at the names in the light.', level: REGION_LEVEL.downs };
    });
  }

  /** Put the company somewhere at once (inside a fade), the others behind Sera. */
  private placeCompany(x: number, facing: 1 | -1): void {
    this.x = x;
    this.facing = facing;
    this.followers.forEach((f, i) => {
      f.w.x = x - facing * followGap(this.followers.length) * (i + 1);
      f.w.facing = facing;
    });
  }

  /** Between fights, Chapter 9 goes on. */
  private downsAfterFight(): void {
    this.fight = null;
    const o = !this.odalysAway;
    if (this.downsStage === 1) {
      this.downsStage = 1.5;
      this.say(undefined, 'More of them, at the foot of the watchtower.');
      this.act(() => {
        this.fight = { foes: ['nameburnt', 'nameburnt', 'nameburnt'], lead: 'Three more come down from the moor. They don’t call to each other. They don’t know each other’s names.', level: REGION_LEVEL.downs };
      });
    } else if (this.downsStage === 1.5) {
      this.downsStage = 2;
      this.act(() => {
        this.quiet = true;
        this.figures = [
          { kind: 'folk', x: 236, style: NAMEBURNT, name: '', flip: true },
          { kind: 'folk', x: 252, style: NAMEBURNT, name: '' },
        ];
      });
      this.say(undefined, 'At the edge of the lantern’s light two of the raiders stop running. One of them looks at the other.');
      this.say('A RAIDER', 'You. I know you.');
      this.wait(1.4);
      this.say('A RAIDER', '…Yes.');
      this.act(() => audio.sfx('lampDown'));
      this.say(undefined, 'Sera lowers the lantern. Out of its light they look at each other like strangers, and go.');
      this.act(() => {
        this.figures = [{ kind: 'folk', x: 250, style: NAMEBURNT, name: '' , flip: true }];
      });
      this.wait(1.4);
      this.say(undefined, 'One of them stays. She sits down just past where the light reaches, and watches it.');
      this.say(o ? 'ODALYS' : 'BRYN', o ? 'That one. The others call her Cinder.' : 'That one’s been watching the lamp since they came. The rest called her Cinder.', { left: o ? 'odalys' : 'bryn', right: 'cinder' });
      this.say('CINDER', 'They have to call me something.', { left: o ? 'odalys' : 'bryn', right: 'cinder' });
      this.say(undefined, o ? 'When she walks off onto the moor, Odalys follows her, and the company follows Odalys.' : 'When she walks off onto the moor, Sera follows her, and the company follows Sera.');
      this.act(() => {
        this.fadeDir = 1;
        this.pending = () => {
          this.street = 'moor';
          this.light = 'night';
          this.placeCompany(34, 1);
          this.figures = [
            { kind: 'fire', x: 70 },
            { kind: 'folk', x: 80, style: NAMEBURNT, name: '', flip: true },
          ];
        };
      });
      this.wait(1.2);
      this.campfire();
    } else if (this.downsStage === 3.1) {
      this.downsStage = 3.5;
      this.say(undefined, 'The hounds go down into the heather and don’t get up. Across the moor, the smoke over the Kiln is thicker.');
    } else if (this.downsStage === 4) {
      this.downsStage = 5;
      this.heskGoes();
    }
  }

  /** Cinder's fire: a name burned onto living skin, and the morning. */
  private campfire(): void {
    const o = !this.odalysAway;
    this.act(() => {
      this.leanTo(0);
      audio.music('ama', { late: 1.5, over: 5 });
    });
    if (o) {
      this.say('CINDER', 'You’re Hesk’s sister. The one who does it right. Burn me a name. A new one. Something I can keep.', { left: 'odalys', right: 'cinder' });
      this.say('ODALYS', 'It doesn’t work on the living. Not on skin.', { left: 'odalys', exprL: 'sad', right: 'cinder' });
      this.say('CINDER', 'Try.', { left: 'odalys', right: 'cinder' });
      this.act(() => audio.scene('ashWrite'));
      this.say(undefined, 'Odalys takes a stick from the fire, and with the ash on its end she writes on the back of Cinder’s hand. It takes a long time. Cinder doesn’t move.');
      this.wait(1.4);
      this.say('ODALYS', 'Ama Fenn.', { left: 'odalys', right: 'cinder' });
      this.say('CINDER', 'Ama.', { left: 'odalys', right: 'cinder', exprR: 'smile' });
      this.wait(1.2);
      this.say('CINDER', 'Ama.', { left: 'odalys', right: 'cinder', exprR: 'smile' });
    } else {
      this.say('CINDER', 'You’re a clerk. Clerks write names down so they stay. Write me one. Something I can keep.', { left: 'linnet', right: 'cinder' });
      this.say('LINNET', 'Ink doesn’t take on skin. (It takes. It doesn’t stay.)', { left: 'linnet', exprL: 'sad', right: 'cinder' });
      this.say('CINDER', 'Try.', { left: 'linnet', right: 'cinder' });
      this.act(() => audio.scene('ashWrite', 1));
      this.say(undefined, 'Linnet writes on the back of Cinder’s hand, in the script she keeps for the Registry. It takes a long time. Cinder doesn’t move.');
      this.wait(1.4);
      this.say('LINNET', 'Ama.', { left: 'linnet', right: 'cinder' });
      this.say('CINDER', 'Ama.', { left: 'linnet', right: 'cinder', exprR: 'smile' });
    }
    this.act(() => audio.music(null, { out: 4 }));
    this.say(undefined, 'They sleep by the fire.');
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'dawn';
        // Gone already, before anyone has noticed.
        this.lantern = false;
        audio.music('downs', { late: 3, over: 5 });
      };
    });
    this.wait(1.4);
    this.act(() => audio.scene('ashFlake', o ? 0 : 1));
    this.say(undefined, o ? 'In the morning the name has flaked off the back of Cinder’s hand. There is a little grey dust on the heather where it fell.' : 'In the morning the ink has run off the back of Cinder’s hand, and there’s a grey stain on the heather where it dripped.');
    this.say('CINDER', 'It was nice. For a night.', { left: o ? 'odalys' : 'linnet', right: 'cinder', exprR: 'smile' });
    this.wait(1.8);
    if (o) {
      this.say('ODALYS', 'Ash keeps names. I always said that.', { left: 'odalys', exprL: 'sad' });
      this.wait(1.2);
      this.say('ODALYS', 'It keeps them for the dead.', { left: 'odalys', exprL: 'sad' });
    } else {
      this.say('LINNET', 'Writing it down keeps it. That’s the whole of what I know.', { left: 'linnet', exprL: 'sad' });
      this.wait(1.2);
      this.say('LINNET', '(On paper.)', { left: 'linnet', exprL: 'sad' });
    }
    this.theft();
  }

  /** Hesk takes the lantern while Sera sleeps: the crossing, with Sera thinning the longer it is gone. */
  private theft(): void {
    this.wait(1.4);
    this.act(() => {
      this.lantern = false;
      this.figures = [{ kind: 'fire', x: 70 }];
      audio.music('theft');
    });
    this.say(undefined, 'Sera reaches for the lamp, and her hand closes on heather.', { left: 'sera', exprL: 'shock' });
    this.say(undefined, 'The lantern is gone. In the frost on the heather, one set of footprints goes up the moor toward the stone circle.');
    this.say('BRYN', 'Hesk.', { left: 'bryn', right: 'sera' });
    this.say('ILM', 'She’ll put it in the Kiln. Go, Sera. Go now.', { left: 'ilm', right: 'sera' });
    this.act(() => {
      this.quiet = false;
      this.downsStage = 3;
    });
  }

  /** Hesk at the mouth of the Great Kiln, and the lantern taken back. */
  private atTheKiln(): void {
    const o = !this.odalysAway;
    this.downsStage = 3.9;
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.placeCompany(236, 1);
        this.figures = [{ kind: 'folk', x: 262, style: ASH_GREY, name: '', flip: true }];
        audio.music('hesk');
      };
    });
    this.wait(1.2);
    this.say(undefined, 'The Great Kiln stands in the middle of the stone circle, a dome of black brick as big as a house, its mouth open and roaring. Hesk stands at the mouth with the lantern held out over the fire.');
    this.say('HESK', 'I meant to do it while you slept. I couldn’t. I wanted you to see it done right.', { left: 'sera', right: 'hesk' });
    this.wait(1.4);
    if (o) {
      this.say(undefined, 'Odalys walks past Sera, up to her sister, and takes the lantern out of her hands. Hesk lets her.');
      this.wait(1.2);
      this.say('ODALYS', 'I’m not coming home, Hesk.', { left: 'odalys', right: 'hesk', exprR: 'sad' });
      this.say(undefined, 'She gives the lantern back to Sera.');
    } else {
      this.say(undefined, 'Bryn gets there first. She doesn’t ask. She takes the lantern by the bottom and pulls, and it comes out of Hesk’s hands.');
      this.say('BRYN', 'You’d have dropped it.', { left: 'bryn', right: 'hesk' });
      this.say(undefined, 'She gives it back to Sera.');
    }
    this.act(() => {
      this.lantern = true;
      audio.scene('lampGiven', 1);
      // What was spent while it was gone mostly comes back with it. Not all.
      lightBy(Math.round(this.stolenLost * 0.65));
    });
    if (this.stolenLost > 3) this.say(undefined, 'The lantern is in Sera’s hands again, and most of her comes back with it. Not all.', { left: 'sera', exprL: 'sad' });
    this.say('HESK', o ? 'Then I’ll take it from both of you.' : 'Then I’ll take it the hard way.', { left: 'sera', right: 'hesk' });
    this.act(() => {
      this.quiet = false;
      this.downsStage = 4;
      this.figures = [];
      this.fight = { foes: ['hesk'], lead: 'Hesk Fenn draws a brand out of the Kiln’s mouth. Behind her the fire roars.', boss: 'hesk' };
    });
  }

  /** Hesk, beaten, steps back into the smoke; the Nameburnt follow the lantern down; Odalys's stone. */
  private heskGoes(): void {
    const o = !this.odalysAway;
    this.act(() => {
      this.quiet = true;
      this.figures = [{ kind: 'folk', x: 262, style: ASH_GREY, name: '', flip: true }];
    });
    this.say(undefined, 'Hesk goes down on one knee at the mouth of the Kiln. Then she gets up, slowly, and steps back into the smoke.');
    if (o) this.say('HESK', 'You’ll come home when it’s your own name burning.', { left: 'odalys', exprL: 'sad', right: 'hesk' });
    else this.say('HESK', 'Tell my sister, if you find her. She’ll come home when it’s her own name burning.', { left: 'sera', right: 'hesk' });
    this.act(() => {
      this.figures = [];
    });
    this.wait(1.4);
    this.say(undefined, 'The smoke closes over where she was.');
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'dawn';
        this.placeCompany(40, -1);
        this.figures = [96, 112, 126, 140].map((x, i) => ({ kind: 'folk' as const, x: x + (i % 2) * 3, style: NAMEBURNT, name: '', flip: true }));
        audio.music('downs');
      };
    });
    this.wait(1.4);
    this.say(undefined, 'They go down off the Downs in the morning. The Nameburnt follow, at a distance, all the way to the river: near the lantern, they can remember each other.');
    this.wait(1.4);
    this.say(undefined, 'At the water they stop. Sera looks back. They’re standing in a line in the heather, like people seeing someone off.');
    this.wait(2);
    this.act(() => {
      this.figures = [];
    });
    this.say(undefined, 'Then they turn round and go back up into the smoke.');
    this.wait(1.4);
    if (o) {
      this.say(undefined, 'Before they left the circle, Odalys knelt and prised one small stone out of the ring: her own, pressed with her name the day she was born, and waiting.');
      this.say('ODALYS', 'If I’m going to argue with fire, I’ll carry my own.', { left: 'odalys', right: 'sera' });
    } else {
      this.say(undefined, 'Before they left the circle, Sera found a small stone pressed ODALYS FENN, waiting in the ring with the others. She prised it out.');
      this.say('SERA', 'For when we find her.', { left: 'sera', exprL: 'sad' });
    }
    this.act(() => {
      this.flags.add('namestone');
      this.flags.add('ch9');
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** The theft's clock, and the beats on the moor. */
  private downsBeats(dt: number): void {
    if (this.busy || this.fadeDir !== 0 || this.fight || this.request) return;
    if (this.downsStage >= 3 && this.downsStage < 3.9) {
      // Every moment the lantern is gone, a little more of Sera goes with it.
      this.stolenOwe += dt * 2.6;
      while (this.stolenOwe >= 1 && inv.light > 8) {
        this.stolenOwe -= 1;
        lightBy(-1);
        this.stolenLost++;
      }
      if (this.downsStage === 3 && this.x > 150) {
        // Hesk's dogs, once, halfway across; after them the stage is 3.5 (downsAfterFight).
        this.downsStage = 3.1;
        this.say(undefined, 'Two ash-hounds come up out of the heather: Hesk’s dogs, left to keep the way.');
        this.act(() => {
          this.fight = { foes: ['ashhound', 'ashhound'], lead: 'Two ash-hounds, set to keep the way to the Kiln. Without the lantern, Sera’s light is only her own.', level: REGION_LEVEL.downs };
        });
      }
      if (this.downsStage === 3.5 && this.x > 220) this.atTheKiln();
    }
  }

  private downsHint(): string {
    if (this.downsStage === 0) return this.flags.has('case') ? '' : 'Look round the Kilnhold. Hesk is waiting at the watchtower.';
    if (this.downsStage >= 3 && this.downsStage < 3.9) return `Hesk has the lantern. The Great Kiln is across the moor.   THE LANTERN ${inv.light}`;
    return '';
  }

  /** Big flat sky in solid bands (no dither: it reads as a checker at this size). */
  private bandSky(s: Screen, bands: Array<[number, number]>): void {
    let y = 3;
    for (const [to, ink] of bands) {
      for (; y < to; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, ink);
    }
    // The last band runs on down behind the hills, so nothing shows through between them.
    const last = bands[bands.length - 1][1];
    for (; y < FEET; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, last);
    openSky.drawn(s, true);
  }

  /** Rolling hills across the screen, behind the street: tops by a slow wave, filled down to the ground. */
  private hills(s: Screen, cam: number, k: number, base: number, amp: number, freq: number, ink: number, edge: number, seed: number): void {
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam * k;
      const top = Math.round(base - amp * (0.6 * Math.sin(wx * freq + seed) + 0.4 * Math.sin(wx * freq * 2.3 + seed * 2)));
      for (let y = Math.max(3, top); y < FEET - 1; y++) s.set(x, y, y === top ? (hash(Math.floor(wx), seed) > 0.6 ? '’' : ' ') : ' ', edge, ink);
    }
  }

  /** Heather from a row down to the path: a solid ground with tufts here and there, and gorse in flower on the moor. */
  private heath(s: Screen, cam: number, from: number, night: boolean, gorse: boolean): void {
    for (let y = from; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const r = hash(wx, y + 40);
      const flower = gorse && !night && r > 0.975;
      const tuft = r > 0.8;
      s.set(x, y, flower ? '*' : tuft ? (r > 0.9 ? '"' : "'") : ' ', flower ? INK.gold : night ? INK.slate : INK.rose, night ? INK.panel : INK.plum);
    }
  }

  /** Embers on the wind, going up and away. */
  private embers(s: Screen, t: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const life = (t * (0.25 + hash(i, 61) * 0.3) + hash(i, 62)) % 1;
      const x = Math.floor((hash(i, 63) * COLS + life * 40) % COLS);
      const y = Math.floor(FEET - 2 - life * 38);
      if (y >= 4) s.set(x, y, life < 0.6 ? '*' : '.', life < 0.4 ? INK.gold : INK.ember);
    }
  }

  /** One standing stone pressed with ash-names: the Kilnhold's, and the Kiln's circle. */
  private standingStone(s: Screen, sx: number, w: number, h: number, night: boolean, seed: number, cam0 = 0): void {
    for (let y = FEET - h; y <= FEET; y++) {
      for (let d = 0; d < w; d++) {
        const x = sx + d;
        if (x < 0 || x >= COLS) continue;
        const top = y === FEET - h;
        if (top && (d === 0 || d === w - 1)) continue;
        const lit = d === 0;
        // Names pressed in ash: short grey strokes in rows, never quite letters.
        const name = !top && y % 2 === 0 && d > 0 && d < w - 1 && hash(Math.floor((sx + cam0) / 1) * 7 + seed + d, y) > 0.3;
        s.set(x, y, name ? '-~=-'[Math.floor(hash(y + seed, d) * 4)] : ' ', night ? INK.panel : INK.slate, night ? (lit ? INK.slate : INK.panel) : lit ? INK.bone : INK.dust);
      }
    }
  }

  /** The Kilnhold: low stone houses with turf roofs, small kilns, the standing stones, the watchtower. */
  private drawKilnhold(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    if (night) this.bandSky(s, [[12, INK.ink], [20, INK.panel]]);
    else this.bandSky(s, [[10, INK.bone], [20, INK.paper]]);
    if (night && !land.on) for (let i = 0; i < 40; i++) {
      const x = Math.floor(hash(i, 3) * 420 - cam * 0.05) % COLS;
      if (x >= 0) s.set(x, 4 + Math.floor(hash(i, 9) * 11), hash(i, 5) > 0.8 ? '+' : '.', hash(i, 5) > 0.8 ? INK.bone : INK.dust);
    }
    if (land.on) return;
    this.hills(s, cam, 0.2, 21, 3, 0.05, night ? INK.panel : INK.lilac, night ? INK.slate : INK.dust, 1);
    this.hills(s, cam, 0.45, 27, 3, 0.07, night ? INK.slate : INK.dust, night ? INK.dust : INK.bone, 4);
    // Heather on the near slope, in clumps.
    this.heath(s, cam, 31, night, false);
    // Low stone houses with turf roofs, a lit window at night.
    for (const hx0 of [8, 150, 214]) {
      const hx = hx0 - cam;
      if (hx > COLS || hx < -24) continue;
      const w = 20;
      for (let y = FEET - 8; y <= FEET; y++) for (let d = 0; d < w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        const door = d >= 8 && d <= 10 && y > FEET - 5;
        const win = (d === 3 || d === 4 || d === 15 || d === 16) && (y === FEET - 5 || y === FEET - 4);
        s.set(x, y, door || win ? ' ' : (x + y) % 3 === 0 ? '#' : ' ', night ? INK.panel : INK.slate, door ? INK.ink : win ? (night ? INK.gold : INK.ink) : night ? INK.slate : INK.dust);
      }
      for (let r = 0; r < 3; r++) for (let d = -1 + r; d <= w - r; d++) {
        const x = hx + d;
        if (x >= 0 && x < COLS) s.set(x, FEET - 9 - (2 - r), r === 0 ? '^' : '"', night ? INK.panel : INK.teal, night ? INK.slate : INK.sage);
      }
    }
    // The household kilns: small beehive domes, their mouths red.
    for (const kx0 of [44, 186]) {
      const kx = kx0 - cam;
      for (let r = 0; r < 5; r++) for (let d = -r - 1; d <= r + 1; d++) {
        const x = kx + d;
        const y = FEET - 4 + r;
        if (x < 0 || x >= COLS) continue;
        const mouth = r >= 3 && Math.abs(d) <= 1;
        s.set(x, y, mouth ? (Math.sin(t * 6 + kx0) > 0 ? '^' : '*') : r % 2 ? '=' : ' ', mouth ? INK.gold : night ? INK.panel : INK.slate, mouth ? INK.ember : night ? INK.slate : INK.brass);
      }
      const puff = (t * 0.8 + kx0) % 4;
      if (kx >= 0 && kx < COLS) s.set(kx + Math.round(puff), Math.floor(FEET - 6 - puff * 2), 'o', night ? INK.slate : INK.dust);
    }
    // The standing stones, by the path.
    for (const [sx0, w, h, seed] of [[28, 9, 15, 1], [64, 8, 12, 2], [98, 11, 17, 3], [124, 8, 13, 4], [172, 10, 16, 5], [202, 8, 12, 6], [238, 9, 15, 7]]) {
      const sx = sx0 - cam;
      if (sx > -12 && sx < COLS) this.standingStone(s, sx, w, h, night, seed, cam);
    }
    // The watchtower at the far end, a brazier burning on top.
    const tx = 270 - cam;
    if (tx > -20 && tx < COLS) {
      for (let y = FEET - 32; y <= FEET; y++) for (let d = 0; d < 16; d++) {
        const x = tx + d;
        if (x < 0 || x >= COLS) continue;
        const crenel = y === FEET - 32 && d % 3 === 1;
        const slit = (d === 7 || d === 8) && (y === FEET - 24 || y === FEET - 23 || y === FEET - 14 || y === FEET - 13);
        const door = d >= 6 && d <= 9 && y > FEET - 6;
        if (crenel) continue;
        s.set(x, y, slit || door ? ' ' : (x + y * 2) % 5 === 0 ? '#' : ' ', night ? INK.panel : INK.slate, door ? INK.ink : slit ? (night ? INK.gold : INK.ink) : night ? INK.slate : INK.dust);
      }
      const glow = Math.sin(t * 5) > 0;
      for (let d = 5; d < 11; d++) if (tx + d >= 0 && tx + d < COLS) s.set(tx + d, FEET - 33, '^', glow ? INK.gold : INK.ember, INK.ink);
    }
    this.embers(s, t, night ? 34 : 18);
    // The path: packed ash.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      for (let y = FEET - 1; y <= FEET + 2; y++) s.set(x, y, hash(wx, y) > 0.85 ? '.' : ' ', night ? INK.panel : INK.slate, y === FEET + 2 ? INK.ink : night ? INK.slate : INK.dust);
    }
  }

  /** The high moor: heather and gorse, Cinder's fire, and the Great Kiln in its circle of stones. */
  private drawMoor(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    if (night) this.bandSky(s, [[12, INK.ink], [20, INK.panel]]);
    else {
      this.bandSky(s, [[9, INK.slate], [15, INK.lilac], [19, INK.rose], [22, INK.gold]]);
      // A low sun coming up behind the far hills, and long thin clouds across the bands.
      const sx = 100 - Math.floor(cam * 0.05);
      if (!land.on) [3, 6, 7, 8].forEach((half, r) => {
        for (let c = -half; c <= half; c++) if (sx + c >= 0 && sx + c < COLS) s.set(sx + c, 18 + r, ' ', INK.ink, Math.abs(c) > half - 2 ? INK.gold : INK.paper);
      });
      for (let i = 0; i < 5 && !land.on; i++) {
        const len = 18 + Math.floor(hash(i, 81) * 26);
        const cx = Math.floor(((hash(i, 82) * 240 + t * 0.8 - cam * 0.1) % 240 + 240) % 240) - 40;
        const cy = 6 + Math.floor(hash(i, 83) * 11);
        const ink = cy < 9 ? INK.lilac : cy < 15 ? INK.rose : INK.gold;
        for (let d = 0; d < len; d++) if (cx + d >= 0 && cx + d < COLS) s.set(cx + d, cy, ' ', INK.ink, ink);
      }
    }
    if (night && !land.on) for (let i = 0; i < 46; i++) {
      const x = Math.floor(hash(i, 13) * 420 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t + i) > -0.4) s.set(x, 4 + Math.floor(hash(i, 19) * 12), hash(i, 15) > 0.8 ? '+' : '.', hash(i, 15) > 0.8 ? INK.bone : INK.dust);
    }
    if (land.on) return;
    // Far hills pale toward the sky, near ones darker.
    this.hills(s, cam, 0.2, 23, 2, 0.04, night ? INK.panel : INK.dust, night ? INK.slate : INK.lilac, 7);
    this.hills(s, cam, 0.5, 28, 2, 0.06, night ? INK.slate : INK.plum, night ? INK.dust : INK.dust, 9);
    this.heath(s, cam, 32, night, true);
    // The circle's stones, and the Great Kiln in the middle of them.
    for (const [sx0, w, h, seed] of [[212, 8, 11, 11], [236, 6, 9, 12], [304, 6, 9, 13], [322, 8, 11, 14]]) {
      const sx = sx0 - cam;
      if (sx > -12 && sx < COLS) this.standingStone(s, sx, w, h, night, seed, cam);
    }
    const kx = 278 - cam;
    if (kx > -30 && kx < COLS + 30) {
      for (let y = FEET - 18; y <= FEET; y++) {
        const r = y - (FEET - 18);
        const half = Math.round(Math.sqrt(Math.max(0, 1 - ((18 - r) / 18) ** 2)) * 22);
        for (let d = -half; d <= half; d++) {
          const x = kx + d;
          if (x < 0 || x >= COLS) continue;
          // The mouth: an arch, white-gold at the heart, red at its edges.
          const up = FEET - y;
          const mouth = up < 8 && Math.abs(d) <= Math.round(6 * Math.sqrt(Math.max(0, 1 - (up / 8) ** 2)));
          const flick = Math.sin(t * 7 + d + up) > 0;
          const heart = Math.abs(d) <= 2 && up < 5;
          s.set(x, y, mouth ? (flick ? '^' : '*') : (d + (r % 2) * 2) % 4 === 0 ? '|' : '=', mouth ? (heart ? INK.paper : INK.gold) : INK.slate, mouth ? (heart ? INK.gold : INK.ember) : INK.panel);
        }
      }
      // Smoke going up off the top and leaning with the wind, embers in it.
      for (let k = 0; k < 14; k++) {
        const rise = (t * 1.4 + k * 0.9) % 14;
        const x = kx + Math.round(rise * 1.2 + Math.sin(t + k) * 1.5);
        const y = FEET - 19 - Math.floor(rise);
        if (x >= 0 && x < COLS && y >= 3) s.set(x, y, rise > 8 ? '.' : 'o', rise > 8 ? INK.slate : INK.dust);
      }
    }
    // Cinder's fire, at night: a warm pool on the heather around it.
    if (night && this.figures.some((f) => f.kind === 'fire')) {
      const fx = 76 - cam;
      for (let y = FEET - 4; y <= FEET + 1; y++) for (let d = -14; d <= 14; d++) {
        const x = fx + d;
        const k = (d / 14) ** 2 + ((y - FEET) / 4) ** 2;
        if (x >= 0 && x < COLS && k < 1) s.bg[y * COLS + x] = k < 0.3 ? INK.rose : k < 0.65 ? INK.plum : INK.slate;
      }
    }
    // The fire's light on the ground in front of the mouth.
    if (kx > -12 && kx < COLS + 12) for (let d = -9; d <= 9; d++) {
      const x = kx + d;
      if (x >= 0 && x < COLS && Math.abs(d) > 2) s.set(x, FEET + 1, Math.sin(t * 5 + d) > 0 ? '~' : '-', Math.abs(d) < 6 ? INK.gold : INK.ember);
    }
    this.embers(s, t, night ? 16 : 10);
    // A sheep-track through the heather, underfoot.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      for (let y = FEET - 1; y <= FEET + 2; y++) s.set(x, y, hash(wx, y) > 0.8 ? ',' : ' ', night ? INK.panel : INK.slate, y === FEET + 2 ? INK.ink : night ? INK.slate : INK.dust);
    }
    // At the bottom of the moor, after the Kiln: the river, where the Nameburnt stop.
    if (this.downsStage >= 5) {
      for (let x = 0; x < 24 - cam; x++) for (let y = 30; y <= FEET + 2; y++) {
        const edge = x === 23 - cam;
        s.set(x, y, edge ? '(' : (x * 3 + y * 5 + Math.floor(t * 1.5)) % 13 === 0 ? '~' : ' ', edge ? INK.bone : INK.frost, y < 34 ? INK.teal : INK.slate);
      }
    }
  }

  // ------------------------------------------------------------------ Chapter 8: The Reedways

  /** Who answered Vespera on the river and left, if anyone: Chapter 8 is written around the gap. */
  private odalysAway = false;

  /** The first full day of the game, on a town of boardwalks where the Ferrymen moor. */
  static reedways(withOdalys: boolean): Walk {
    const w = new Walk('reed');
    w.street = 'reedways';
    w.light = 'day';
    w.x = 22;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    audio.music('reedways');
    w.quiet = true;
    w.say(undefined, 'Pell ties up at the Reedways in the middle of the morning, and nobody in the boat says anything for a while.');
    w.wait(1.4);
    w.say(undefined, 'The sun is on the water. There are children fishing off the walkways, and somewhere someone is frying eel.');
    w.wait(1.6);
    w.say('BRYN', 'Look at it. All that light, and nobody’s got to carry it.', { left: 'sera', right: 'bryn', exprR: 'smile' });
    w.say('ILM', 'Towns built to drown. They put the houses back up every spring, a little higher. Nobody here expects anything to last, and they’re kind about it.', { left: 'sera', right: 'ilm' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** Talking on the boardwalks, and the three stops: Tamsin's boat, the post, the Tollhouse. */
  private reedTalk(id: string): void {
    switch (id) {
      case 'fisher':
        this.say('A CHILD FISHING', 'You came down from Vell? Is it true it’s all dark? My gran says there were so many lamps you could read by them at midnight.');
        this.say('SERA', 'You could.', { left: 'sera', exprL: 'sad' });
        this.say('A CHILD FISHING', 'I’ve caught two. You can have the little one.');
        break;
      case 'cook':
        this.say('THE EEL-COOK', 'Hot eel, love, on a stick. You look like you’ve been walking in the dark a week.');
        this.say('BRYN', 'Two nights. Long ones. Give her two sticks.', { left: 'bryn', right: undefined });
        this.act(() => this.flags.add('eel'));
        break;
      case 'veils':
        this.say('A NET-MENDER', 'Veils on the water, three mornings running. Grey, like a widow’s, drifting downriver with nobody in them. My nets came up with one.');
        this.say('A NET-MENDER', 'It was warm.');
        this.act(() => this.flags.add('rumour:veils'));
        break;
      case 'downs':
        this.say('A KILN-TRADER', 'Ashbinders are gathering on the Downs. Every kiln-boat on the river’s going up to them. Something’s got them burning everybody who’ll stand still for it.');
        this.act(() => this.flags.add('rumour:downs'));
        break;
      case 'quire':
        this.say('A WOMAN FROM VELL', 'You’re from Vell? So am I. Copper Lane. There’s word the Registrar of Quire will take any of us in. Sanctuary, she’s calling it. She’ll write our names down properly, so they can’t be lost again.');
        this.say('LINNET', 'She would.', { left: 'linnet', right: undefined, exprL: 'sad' });
        this.act(() => this.flags.add('rumour:quire'));
        break;
      case 'ferryman':
        this.say('A FERRYMAN', 'The Tollhouse is open to anyone. Go in and see the fares, if you like. We don’t read them.');
        if (!this.flags.has('old:parish')) {
          // The right person: one of the Old Places, heard of in town.
          this.say('A FERRYMAN', 'If you go up into the river country, mind the fold east of here. There’s a town in it with no names on any door. We don’t pole past it after dark.');
          this.say(undefined, 'Rumour noted: an unwritten town in a fold of the river country, east of the Reedways.');
          this.act(() => this.flags.add('old:parish'));
        }
        break;
      case 'tamsin':
        if (!this.flags.has('tamsin')) {
          this.say(undefined, 'A narrow boat with an awning, its benches crowded with stoppered jars. Something faint is moving in each of them, like breath on glass.');
          this.say('TAMSIN QUILL', 'Tamsin Quill. Names, mostly. Bits of them. A grandmother’s lullaby name, lightly used. Takes the edge off a bad night.', { left: 'sera', right: 'tamsin', exprR: 'smile' });
          this.say('LINNET', 'Those are people.', { left: 'linnet', right: 'tamsin', exprL: 'sad' });
          this.say('TAMSIN QUILL', 'They were. Now they’re what people brought me so they could stop carrying them. I don’t steal, love. I’m where things are put down.', { left: 'linnet', right: 'tamsin' });
          this.say('TAMSIN QUILL', 'I’ll be wherever you’re going. Don’t ask how. It spoils it.', { left: 'sera', right: 'tamsin', exprR: 'smile' });
          this.act(() => this.flags.add('tamsin'));
        }
        this.act(() => {
          this.request = 'shop';
        });
        break;
      case 'post':
        if (this.flags.has('letter')) {
          this.say(undefined, 'The Ferrymen’s post: a box on a pole, and a bell to ring for the boat. Linnet’s letter has gone.');
          break;
        }
        this.say(undefined, 'The Ferrymen’s post: a box on a pole over the water, and a bell to ring for the boat.');
        this.say('LINNET', 'I have to send a report. A clerk of the Registry reports, whatever happens.', { left: 'sera', right: 'linnet' });
        this.say(undefined, 'She writes it standing up, the ledger for a desk. Vell is gone. Its last name is alive, and carrying a lamp.', { left: 'sera', right: 'linnet' });
        this.act(() => audio.sfx('pageTurn'));
        this.say('LINNET', 'There. The Registrar will know we’re alive. She’ll be glad. She was always kind to me.', { left: 'sera', right: 'linnet', exprR: 'smile' });
        this.act(() => {
          this.flags.add('letter');
          audio.toll('hand', 2);
        });
        break;
      case 'tollhouse':
        this.act(() => {
          this.request = 'tollhouse';
        });
        break;
    }
  }

  /** Back from the Tollhouse. */
  afterTollhouse(): void {
    this.flags.add('tollhouse');
  }

  /** The end of the day: once the letter is sent and the Tollhouse seen, the far landing brings the kiln-boats. */
  private reedBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.request) return;
    if (this.reedStage === 0 && this.flags.has('letter') && this.flags.has('tollhouse')) this.reedStage = 1;
    if (this.reedStage === 1 && this.x + 7 > 296) {
      this.reedStage = 2;
      this.act(() => {
        this.fadeDir = 1;
        this.pending = () => {
          this.light = 'night';
          this.quiet = true;
          audio.music(null);
          // The company at the far landing, facing the kiln-boats; Pell beside them, the woman in ash-grey coming off the first boat.
          this.x = 254;
          this.facing = 1;
          this.followers.forEach((f, i) => {
            f.w.x = this.x - followGap(this.followers.length) * (i + 1);
            f.w.facing = 1;
          });
          this.figures = [
            { kind: 'folk', x: 278, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true },
            { kind: 'folk', x: 296, style: { coat: INK.dust, trim: INK.ember, head: 'bun', hair: INK.dust, apron: INK.slate, prop: 'none' }, name: '', flip: true },
          ];
        };
      });
      this.wait(1.2);
      this.act(() => audio.sfx('landing'));
      this.say(undefined, 'By nightfall the windows along the walkways are lit, and three kiln-boats come up the channel with their stacks still glowing, and tie up at the far landing.');
      this.wait(1.6);
      this.say(undefined, 'A woman in ash-grey steps off the first. She goes straight to Pell, and points at the lamp in Sera’s hands.');
      this.say('A WOMAN IN ASH-GREY', 'That one. What do you want for it?', { left: 'pell', right: 'ashgrey' });
      this.say('PELL', 'I don’t sell names.', { left: 'pell', right: 'ashgrey' });
      if (this.odalysAway) {
        this.say(undefined, 'Then she sees the wrappings Sera has kept, folded over the lantern’s handle.');
        this.wait(1.6);
        this.say('A WOMAN IN ASH-GREY', 'Those are my sister’s. Where is she?', { left: 'sera', right: 'ashgrey', exprR: 'shock' });
        this.say('SERA', 'She went with the voice on the water. She was tired.', { left: 'sera', exprL: 'sad', right: 'ashgrey' });
        this.say('A WOMAN IN ASH-GREY', 'Then you’ve brought me nothing.', { left: 'sera', right: 'ashgrey', exprR: 'sad' });
        this.say('A WOMAN IN ASH-GREY', 'Hesk Fenn. I’ll be at the Kilnhold. I don’t expect you’ll come.', { left: 'sera', right: 'ashgrey' });
      } else {
        this.say(undefined, 'Then she sees Odalys.');
        this.wait(1.8);
        this.say('A WOMAN IN ASH-GREY', 'Little sister. You’ve brought me Vell.', { left: 'odalys', exprL: 'shock', right: 'ashgrey', exprR: 'smile' });
        this.say('ODALYS', 'Hesk.', { left: 'odalys', exprL: 'sad', right: 'hesk' });
        this.say('HESK', 'Bring it up to the Kilnhold. Hear me once, and then say no to my face.', { left: 'odalys', right: 'hesk' });
      }
      this.act(() => audio.sfx('pole'));
      this.say(undefined, 'She is back aboard before anyone answers. The kiln-boats cast off in the dark.');
      this.act(() => {
        this.flags.add('hesk');
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    }
  }

  /** The Tollhouse inside: every fare ever paid, pinned to the walls in no order. None of it is meant to be read. */
  private drawTollhouse(s: Screen, t: number, cam: number): void {
    if (land.on) return;
    // Slips pinned in rows on dark plank, every one a fare. Lit by one lamp in the middle: near it they're bone,
    // further off dust, then slate; the far corners are dark.
    const lampX = 80 - cam;
    for (let y = 3; y < 47; y++) for (let x = 0; x < COLS; x++) s.set(x, y, (x + cam) % 7 === 0 ? '|' : ' ', INK.panel, INK.ink);
    for (let row = 0; row < 21; row++) {
      const y = 4 + row * 2;
      let wx = cam - 6 - Math.floor(hash(row, 2) * 6);
      while (wx < cam + COLS) {
        const w = 3 + Math.floor(hash(wx, row) * 4);
        const x0 = wx - cam;
        if (hash(wx, row + 50) > 0.12) {
          const d = Math.hypot((x0 + w / 2 - lampX) / 2.2, (y - 19) * 1.2) / 44 + hash(wx, row + 9) * 0.25;
          const tone = d < 0.45 ? 0 : d < 0.8 ? 1 : d < 1.15 ? 2 : 3;
          if (tone < 3) {
            const bg = [INK.bone, INK.dust, INK.slate][tone];
            const fg = [INK.dust, INK.slate, INK.panel][tone];
            for (let d2 = 0; d2 < w; d2++) {
              const x = x0 + d2;
              if (x < 0 || x >= COLS) continue;
              s.set(x, y, d2 > 0 && d2 < w - 1 && hash(x + cam, y) > 0.3 ? '~' : ' ', fg, bg);
            }
          }
        }
        wx += w + 1 + Math.floor(hash(wx, row + 7) * 2);
      }
    }
    // Rafters, with names pinned up into them too.
    for (const ry of [6, 14]) for (let x = 0; x < COLS; x++) s.set(x, ry, (x + cam) % 9 === 0 ? '+' : '=', INK.dust, INK.panel);
    // One lamp on a chain in the middle of the hall, the only warm thing in it.
    const lx = 80 - cam;
    for (let y = 7; y < 18; y++) if (lx >= 0 && lx < COLS) s.set(lx, y, '|', INK.dust, INK.ink);
    const flick = Math.sin(t * 5) > 0.2;
    for (let d = -2; d <= 2; d++) if (lx + d >= 0 && lx + d < COLS) s.set(lx + d, 18, d === 0 ? '#' : '-', flick ? INK.gold : INK.ember, INK.ink);
    // The floor: boards, and the river showing between them.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      s.set(x, FEET + 1, wx % 6 === 0 ? '+' : '=', INK.dust, INK.panel);
      for (let y = FEET + 2; y < 47; y++) s.set(x, y, (wx + y) % 11 === 0 ? '~' : ' ', INK.slate, INK.ink);
    }
  }

  /** The Reedways, side-on: a far bank of reeds and huts, the river, a row of houses on stilts, and the boardwalk underfoot. */
  private drawReedways(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    const put = (x: number, y: number, ch: string, fg: number, bg?: number): void => {
      if (x >= 0 && x < COLS && y >= 3 && y < 47) s.set(x, y, ch, fg, bg);
    };
    const bgAt = (x: number, y: number, bg: number): void => {
      if (x >= 0 && x < COLS && y >= 3 && y < 47) s.bg[y * COLS + x] = bg;
    };
    // The sky: clear by day, with a pale sun; by night, ink with stars over the far bank.
    for (let y = 3; y < (land.on ? FEET : 21); y++) {
      for (let x = 0; x < COLS; x++) {
        // Solid bands with a single broken row between them: a checker at this size reads as noise.
        const day = y < 15 ? INK.frost : INK.bone;
        const dark = y < 12 ? INK.ink : y < 17 ? INK.panel : INK.slate;
        s.set(x, y, ' ', INK.ink, night ? dark : day);
      }
    }
    openSky.drawn(s, true);
    if (night) {
      // A moon, low, so there's light enough to see the town by.
      const mx = 30 - Math.floor(cam * 0.05);
      if (!land.on) for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) bgAt(mx + c, 6 + r, INK.bone);
      if (!land.on) for (let i = 0; i < 46; i++) {
        const x = Math.floor(hash(i, 3) * 420 - cam * 0.05) % COLS;
        const y = 4 + Math.floor(hash(i, 9) * 12);
        if (x >= 0 && Math.sin(t * 0.9 + i) > -0.4) put(x, y, hash(i, 5) > 0.8 ? '+' : '.', hash(i, 5) > 0.8 ? INK.bone : INK.dust);
      }
    } else if (!land.on) {
      const sx = 128 - Math.floor(cam * 0.05);
      for (let r = -2; r <= 2; r++) for (let c = -4; c <= 4; c++) {
        const d = (c / 4) ** 2 + (r / 2) ** 2;
        if (d <= 1) bgAt(sx + c, 7 + r, d > 0.55 ? INK.paper : INK.paper);
      }
      // Long thin clouds, drifting.
      for (let i = 0; i < 6; i++) {
        const len = 14 + Math.floor(hash(i, 21) * 22);
        const cx = Math.floor(((hash(i, 22) * 260 + t * 1.2 - cam * 0.12) % 260 + 260) % 260) - 50;
        const cy = 5 + Math.floor(hash(i, 23) * 8);
        for (let d = 0; d < len; d++) bgAt(cx + d, cy, INK.paper);
        for (let d = 3; d < len - 4; d++) bgAt(cx + d, cy - 1, INK.paper);
      }
    }
    if (land.on) return;
    // The far bank: low huts on stilts and a line of reeds, slower than the boardwalk.
    const far = Math.floor(cam * 0.3);
    for (let x = 0; x < COLS; x++) {
      const wx = x + far;
      put(x, 20, hash(wx, 31) > 0.5 ? '|' : '/', night ? INK.slate : INK.teal, night ? INK.panel : INK.sage);
      put(x, 19, hash(wx, 32) > 0.6 ? (hash(wx, 33) > 0.5 ? '|' : "'") : ' ', night ? INK.slate : INK.teal, hash(Math.floor(wx / 4), 34) > 0.4 ? (night ? INK.panel : INK.sage) : night ? INK.slate : INK.bone);
    }
    // A few huts on the far bank, small with distance, standing on their own stilts in the reeds.
    for (let i = 0; i < 8; i++) {
      const hx = i * 47 + Math.floor(hash(i, 34) * 18) - far;
      const w = 3 + Math.floor(hash(i, 35) * 3);
      for (let d = 0; d < w; d++) {
        put(hx + d, 16, ' ', INK.ink, night ? INK.panel : INK.dust);
        put(hx + d, 17, d === 1 && night && hash(i, 36) > 0.4 ? ' ' : ' ', INK.ink, d === 1 && night && hash(i, 36) > 0.4 ? INK.gold : night ? INK.panel : INK.dust);
        put(hx + d, 18, d === 0 || d === w - 1 ? '|' : ' ', night ? INK.panel : INK.dust, night ? INK.slate : INK.bone);
      }
      for (let d = -1; d <= w; d++) put(hx + d, 15, d === -1 ? '/' : d === w ? '\\' : '_', night ? INK.panel : INK.dust, night ? INK.slate : INK.bone);
    }
    // The river, catching the light.
    const sunX = 128 - Math.floor(cam * 0.05);
    for (let y = 21; y < FEET - 2; y++) {
      for (let x = 0; x < COLS; x++) {
        const wx = x + cam;
        const bg = night ? (y < 28 ? INK.slate : INK.panel) : y < 28 ? INK.teal : INK.slate;
        const ripple = (wx * 3 + y * 7 + Math.floor(t * 1.4)) % 23 === 0;
        const sunlit = !night && y < 25 && Math.abs(x - sunX) < 4 && (x + y + Math.floor(t * 3)) % 4 === 0;
        put(x, y, sunlit ? '=' : ripple ? '~' : ' ', sunlit ? INK.paper : night ? INK.dust : INK.frost, bg);
      }
    }
    // Reeds standing in the water between the houses.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      if (hash(Math.floor(wx / 3), 41) < 0.72) continue;
      const tall = 2 + Math.floor(hash(wx, 42) * 4);
      for (let y = FEET - 2 - tall; y < FEET - 2; y++) put(x, y, hash(wx, y) > 0.5 ? '|' : '/', night ? INK.slate : INK.sage);
    }
    // Houses on stilts, built to drown and built again each spring a little higher.
    const houses: Array<[number, number, number]> = [
      [4, 20, 12], [40, 18, 10], [76, 22, 13], [140, 16, 10], [186, 20, 12], [218, 16, 9],
    ];
    for (const [hx0, w, hgt] of houses) {
      const hx = hx0 - cam;
      if (hx + w < -2 || hx > COLS + 2) continue;
      this.drawStilts(s, hx, w, hgt, night, t, put);
    }
    // The Tollhouse: the biggest house on the river, its walls outside pinned with fares too.
    const th = 246 - cam;
    if (th > -40 && th < COLS + 2) {
      this.drawStilts(s, th, 34, 17, night, t, put);
      const sign = 'TOLLHOUSE';
      for (let i = 0; i < 13; i++) put(th + 11 + i, FEET - 21, ' ', INK.gold, INK.panel);
      s.sweep(th + 13, FEET - 21, sign, readNear('tollhouse', sign.length, 263), INK.bone, INK.gold, INK.paper);
      for (let i = 0; i < 22; i++) {
        const fx = th + 2 + Math.floor(hash(i, 51) * 30);
        const fy = FEET - 18 + Math.floor(hash(i, 52) * 9);
        if (Math.abs(fx - (th + 17)) < 3 && fy > FEET - 15) continue;
        put(fx, fy, '-', night ? INK.dust : INK.slate, night ? INK.slate : INK.bone);
      }
    }
    // Tamsin's boat, moored behind the walk: a striped awning over a bench of stoppered jars, each breathing.
    const tb = 106 - cam;
    if (tb > -30 && tb < COLS) {
      for (let x = 0; x < 28; x++) {
        put(tb + x, FEET - 3, x === 0 ? '\\' : x === 27 ? '/' : '_', INK.bone, INK.plum);
        put(tb + x, FEET - 12, x % 4 < 2 ? '=' : '-', INK.bone, x % 4 < 2 ? INK.plum : INK.lilac);
        if (x > 0 && x < 27) put(tb + x, FEET - 11, x % 2 ? 'v' : ' ', INK.plum, INK.ink);
      }
      for (const px of [1, 26]) for (let y = FEET - 10; y < FEET - 3; y++) put(tb + px, y, '|', INK.bone, INK.ink);
      for (let k = 0; k < 10; k++) {
        const jx = tb + 3 + k * 2 + (k >= 5 ? 2 : 0);
        const breath = Math.sin(t * 1.4 + k * 0.9) > 0;
        put(jx, FEET - 5, '_', INK.brass, INK.ink);
        put(jx, FEET - 4, breath ? 'o' : '.', [INK.lilac, INK.rose, INK.gold, INK.frost, INK.sage][k % 5], INK.ink);
      }
    }
    // The Ferrymen's post on the boardwalk: a red box on a pole, and a bell to ring for the boat.
    const px = 170 - cam;
    for (let y = FEET - 10; y <= FEET; y++) put(px + 2, y, '|', INK.bone, INK.ink);
    for (let d = 0; d < 5; d++) for (let r = 0; r < 3; r++) put(px + d, FEET - 13 + r, r === 1 && d > 0 && d < 4 ? '=' : ' ', INK.ink, INK.ember);
    put(px + 5, FEET - 12, '-', INK.bone);
    put(px + 6, FEET - 11, Math.sin(t * 2) > 0.6 ? 'o' : 'O', INK.gold);
    // Lamps on posts along the walk, lit at night.
    if (night) {
      for (let i = 0; i < 12; i++) {
        const lx = i * 30 + 24 - cam;
        if (lx < -1 || lx > COLS) continue;
        for (let y = FEET - 7; y <= FEET - 2; y++) put(lx, y, '|', INK.dust, INK.ink);
        put(lx, FEET - 8, 'o', Math.sin(t * 4 + i) > -0.5 ? INK.gold : INK.ember, INK.ink);
      }
    }
    // The kiln-boats at the far landing, once they've come: stacks still glowing, smoke going up.
    if (night && this.reedStage >= 2) {
      for (let b = 0; b < 3; b++) {
        const bx = 288 + b * 18 - cam;
        // Low black hulls with a dust rail; a fat brick stack amidships, its mouth still red.
        for (let x = 0; x < 16; x++) {
          put(bx + x, FEET - 3, x === 0 ? '\\' : x === 15 ? '/' : '_', INK.dust, INK.ink);
          put(bx + x, FEET - 4, '=', INK.dust, INK.panel);
        }
        for (let y = FEET - 13; y < FEET - 4; y++) for (let d = 0; d < 3; d++) put(bx + 6 + d, y, d === 1 && y % 2 ? '=' : ' ', INK.slate, d === 0 ? INK.dust : INK.slate);
        const glow = Math.sin(t * 4 + b * 1.3);
        for (let d = -1; d < 4; d++) put(bx + 6 + d, FEET - 14, d < 0 || d > 2 ? ' ' : '^', glow > 0 ? INK.gold : INK.ember, d < 0 || d > 2 ? INK.plum : glow > 0.4 ? INK.ember : INK.rose);
        for (let k = 0; k < 6; k++) {
          const rise = (t * 1.6 + k * 1.3 + b) % 9;
          put(bx + 7 + Math.round(Math.sin(t * 0.7 + k) * (rise / 3)), FEET - 15 - Math.floor(rise), rise > 5 ? '.' : 'o', rise > 5 ? INK.slate : INK.dust);
        }
        if ((Math.floor(t * 6) + b * 3) % 4 === 0) put(bx + 6 + ((b + Math.floor(t * 3)) % 3), FEET - 16 - (Math.floor(t * 5) % 3), '*', INK.ember);
      }
    }
    // The boardwalk underfoot: planks with their seams, a dark front edge, posts going down into the water.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      put(x, FEET - 2, wx % 9 === 0 ? '|' : '_', night ? INK.panel : INK.dust, night ? INK.slate : INK.bone);
      put(x, FEET - 1, wx % 9 === 4 ? '|' : ' ', night ? INK.panel : INK.dust, night ? INK.dust : INK.brass);
      put(x, FEET, wx % 9 === 0 ? '|' : ' ', night ? INK.panel : INK.dust, night ? INK.dust : INK.brass);
      put(x, FEET + 1, '_', night ? INK.ink : INK.panel, night ? INK.panel : INK.dust);
      put(x, FEET + 2, wx % 12 === 0 ? '|' : (wx + Math.floor(t * 2)) % 13 === 0 ? '~' : ' ', wx % 12 === 0 ? INK.dust : INK.slate, INK.ink);
    }
  }

  /** One house on stilts: posts into the water, a plank floor, board walls, a reed roof, two windows and a door. */
  private drawStilts(s: Screen, hx: number, w: number, hgt: number, night: boolean, t: number, put: (x: number, y: number, ch: string, fg: number, bg?: number) => void): void {
    const floor = FEET - 7;
    const top = floor - hgt;
    const wall = night ? INK.slate : INK.brass;
    const seam = night ? INK.panel : INK.dust;
    for (const px of [hx + 1, hx + Math.floor(w / 2), hx + w - 2]) for (let y = floor + 1; y < FEET - 2; y++) put(px, y, '|', INK.ink, night ? INK.slate : INK.dust);
    for (let x = -1; x <= w; x++) put(hx + x, floor, '_', night ? INK.slate : INK.dust, night ? INK.ink : INK.panel);
    for (let y = top; y < floor; y++) for (let x = 0; x < w; x++) put(hx + x, y, x % 4 === 3 ? '|' : ' ', seam, wall);
    // Reed thatch, three rows deep.
    for (let r = 0; r < 3; r++) {
      for (let x = -2 + r; x <= w + 1 - r; x++) {
        const edge = x === -2 + r ? '/' : x === w + 1 - r ? '\\' : (x + r) % 2 ? '/' : '|';
        put(hx + x, top - 1 - (2 - r), edge, night ? INK.panel : INK.teal, night ? INK.dust : INK.sage);
      }
    }
    // Windows: dark by day; at night, lit, the way they were in Vell.
    const flick = Math.sin(t * 3 + hx) > -0.7;
    for (const wx of [hx + 2, hx + w - 5]) {
      // At night each lit window lays a broken gold line on the water under the house.
      if (night) for (let y = floor + 1; y < FEET - 2; y++) if ((y + Math.floor(t * 2)) % 2 === 0) put(wx + 1 + Math.round(Math.sin(t * 2 + y) * 0.6), y, '-', flick ? INK.gold : INK.ember);
      for (let d = 0; d < 3; d++) for (let r = 0; r < 2; r++) put(wx + d, top + 2 + r, d === 1 ? '|' : ' ', night ? INK.ember : INK.dust, night ? (flick ? INK.gold : INK.ember) : INK.ink);
    }
    // The door, and a ladder down to the boardwalk.
    const dx = hx + Math.floor(w / 2) - 1;
    for (let y = floor - 5; y < floor; y++) for (let d = 0; d < 3; d++) put(dx + d, y, ' ', INK.ink, night ? INK.ink : INK.panel);
    for (let y = floor + 1; y < FEET - 2; y++) put(dx + 1, y, 'H', night ? INK.dust : INK.bone, night ? INK.ink : INK.slate);
    // Washing on a line by day.
    if (!night && w >= 18) for (let d = 0; d < 5; d++) put(hx + w + 1 + d, top + 3, d % 2 ? ' ' : ' ', INK.bone, d % 2 ? INK.rose : INK.paper);
  }

  // ------------------------------------------------------------------ cutscenes

  /** A cutscene anywhere, from a spec: it plays its lines and then hands back to whoever started it. */
  static scene(spec: SceneSpec): Walk {
    const w = new Walk('scene');
    w.street = spec.street;
    w.light = spec.light;
    w.x = spec.x;
    w.facing = spec.facing ?? 1;
    w.named = true;
    w.lantern = true;
    w.heardFrom = spec.room ?? null;
    w.clockRuns = !!spec.runs;
    w.flags.add('aubel');
    w.flags.add('dace');
    for (const k of spec.party) w.join(k);
    w.figures = spec.figures ?? [];
    // What the place has become since the company walked it (the Glass Orchard, let or kept).
    for (const f of spec.flags ?? []) w.flags.add(f);
    if (w.flags.has('grove:let')) w.glassStage = 3;
    w.sceneTitle = spec.title;
    if (spec.drowned) {
      w.drowned = true;
      w.vespera = true;
      w.darkRows = 7;
      w.water = 38;
    }
    audio.music(spec.music ?? null);
    for (const l of spec.lines) {
      if (l.quiet !== undefined) {
        const q = l.quiet;
        w.act(() => {
          w.quiet = q;
        });
      }
      if (l.wait) w.wait(l.wait);
      if (l.do) w.act(l.do);
      if (l.text) w.say(l.who, l.text, l.shot);
    }
    w.act(() => {
      w.done = true;
      w.fadeDir = 1;
      w.pending = () => w.onDone?.();
    });
    return w;
  }

  /** A cutscene's people, among the company. */
  private drawFigures(s: Screen, cam: number, t: number): void {
    // Cells drawn over the street must clear its fine print, or the dots of the houses show through.
    for (const f of this.figures) {
      // (In print a figure is set on whole columns: halfway between two, none of it would land.)
      const x = f.x - cam;
      if (x < -20 || x > COLS + 4) continue;
      if (f.kind === 'hero' && f.key) drawHero(s, f.key, x, heroTop(f.key), t, f.asleep ? 'fallen' : f.id?.startsWith('r:') ? 'walk' : 'idle', 0, { flip: !!f.flip });
      else if (f.kind === 'folk' && f.style && f.thin) {
        // Someone the Flood has started on: that much of them is gone.
        drawFolk(s, x, FEET - FOLK_H, t, f.style, !!f.flip, f.name ?? '');
        litStage.actors[litStage.actors.length - 1].unmade = f.thin * 4.2;
      } else if (f.kind === 'folk' && f.style && f.thin) {
        // Someone the Flood has started on: drawn, and then some of what was behind them put back.
        const x0 = Math.max(0, x - 1);
        const x1 = Math.min(COLS - 1, x + 13);
        const y0 = FEET - FOLK_H - 1;
        const w = x1 - x0 + 1;
        if (w > 0) {
          const keep: number[] = [];
          for (let y = y0; y <= FEET; y++) for (let xx = x0; xx <= x1; xx++) keep.push(s.g[y * COLS + xx], s.fg[y * COLS + xx], s.bg[y * COLS + xx]);
          drawFolk(s, x, FEET - FOLK_H, t, f.style, !!f.flip, f.name ?? '');
          let k = 0;
          for (let y = y0; y <= FEET; y++) for (let xx = x0; xx <= x1; xx++, k += 3) {
            const edge = Math.abs(xx - x - 6) / 7;
            if (hash(xx * 3 + f.x + Math.floor(t * 1.5), y) < f.thin * (0.4 + edge * 0.5)) {
              s.g[y * COLS + xx] = keep[k];
              s.fg[y * COLS + xx] = keep[k + 1];
              s.bg[y * COLS + xx] = keep[k + 2];
            }
          }
        }
      } else if (f.kind === 'folk' && f.style) drawFolk(s, x, FEET - FOLK_H, t, f.style, !!f.flip, f.name ?? '');
      else if (f.kind === 'sentry') drawFoe(s, 'sentry', x, FEET - 16, t, 'idle');
      else if (f.kind === 'sleeper' && layDown(s, x + 6, FEET - (f.x % 2 ? 0.7 : 0), f.ink ?? INK.slate, f.key ?? f.id)) continue;
      else if (f.kind === 'fire' && lightFire(s, x, FEET)) continue;
      else if (f.kind === 'sleeper') {
        // Someone asleep under their coat, drawn in the dot layer so it sits in the street's own light.
        const px = (x + 6) * 2;
        const py = (FEET - 1) * 4 + 2;
        const breath = Math.sin(t * 1.3 + f.x) * 0.8;
        fine.ellipse(px, py - 2, 11, 4 + breath, (xx) => (xx < px - 4 ? INK.dust : f.ink ?? INK.slate));
        fine.ellipse(px - 12, py - 3, 3, 3, INK.bone);
        fine.line(px - 10, py + 2, px + 11, py + 2, INK.ink);
        // Resolve now: a hero drawn after this mirrors whatever dots are still pending.
        fine.resolve(s);
      } else if (f.kind === 'fire') {
        // The warm round the fire, on the ground and whoever is near it.
        for (let yy = FEET - 7; yy <= FEET + 1; yy++) for (let d = -14; d <= 14; d++) {
          const cx2 = x + d;
          if (cx2 < 0 || cx2 >= COLS) continue;
          const k = (d / 14) ** 2 + ((yy - FEET) / 6) ** 2 + bayerAt(cx2, yy) * 0.3;
          const i2 = yy * COLS + cx2;
          if (k < 1 && (s.bg[i2] === INK.ink || s.bg[i2] === INK.panel || s.bg[i2] === INK.slate)) s.bg[i2] = k < 0.45 ? INK.plum : INK.panel;
        }
        // A small fire in the dot layer: embers rising, a ring of stones.
        const px = x * 2;
        const py = FEET * 4;
        for (let i = 0; i < 26; i++) {
          const k = (t * 1.7 + i * 0.137) % 1;
          const fx = px + Math.sin(i * 2.3 + t * 3) * (4 - k * 3);
          const fy = py - 2 - k * 16;
          fine.plot(fx, fy, k < 0.35 ? INK.gold : k < 0.7 ? INK.ember : INK.rose);
        }
        fine.ellipse(px, py - 3, 4, 3, INK.gold);
        for (let d = -7; d <= 7; d += 2) fine.plot(px + d, py + 1, INK.dust);
        fine.resolve(s);
      }
    }
  }

  // ------------------------------------------------------------------ Chapter 2: the fare

  /** After the Steps are lit: Pell's ferry, a name for a fare, and Odalys paying it off her own arm. */
  private fare(): void {
    this.street = 'steps';
    this.light = 'night';
    this.x = 156;
    this.facing = -1;
    this.named = true;
    this.lantern = true;
    this.flags.add('aubel');
    this.flags.add('dace');
    this.join('bryn');
    this.join('linnet');
    audio.music(null);
    this.say(undefined, 'The bells lie quiet on the steps. Behind them the pyre barge is still burning, and the woman who lit it is lashing the last of the drowned to it.');
    this.say('ODALYS', 'You’re still here. Stand downwind, then.', { left: 'sera', right: 'odalys' });
    this.say(undefined, 'The river is over the lower steps now. There is no way on but the water.');
    this.act(() => {
      this.pellX = 60;
      audio.scene('ferry');
    });
    this.wait(2.4);
    this.say(undefined, 'Out of the dark a ferry comes, poled by someone in a hood. There is no name on its bow.');
    this.say('PELL', 'Across? The fare is a name.', { left: 'sera', right: 'pell' });
    this.say('SERA', 'I’ve only got one. I’ve had it since dusk.', { left: 'sera', exprL: 'sad', right: 'pell' });
    this.act(() => {
      this.quiet = true;
    });
    this.wait(1.6);
    this.act(() => audio.sfx('cloth'));
    this.say(undefined, 'Odalys pulls back her sleeve. On the blank skin of her arm a name is coming up, like a bruise: someone she never met.', { left: 'odalys', exprL: 'sad', right: 'pell' });
    this.say('ODALYS', 'Take this one.', { left: 'odalys', exprL: 'sad', right: 'pell' });
    this.act(() => audio.scene('farePaid'));
    this.say(undefined, 'Pell reads it off her arm, under his breath. It fades as he reads, and is gone.', { left: 'odalys', right: 'pell' });
    this.wait(1.4);
    this.say('PELL', 'That one wasn’t yours.', { left: 'odalys', right: 'pell' });
    this.say('ODALYS', 'None of them are.', { left: 'odalys', exprL: 'sad', right: 'pell' });
    this.act(() => {
      this.quiet = false;
      this.join('odalys');
    });
    this.say(undefined, 'She steps onto the ferry without being asked.');
    this.say('ODALYS', 'Somebody has to stand downwind of you.', { left: 'sera', right: 'odalys' });
    this.say('PELL', 'Lampwrights’ Row. Someone there is still reading. I can hear him from the water.', { left: 'sera', right: 'pell' });
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** Chapter 2's people on the Steps: Odalys at her pyre, and Pell coming in on the water. */
  private drawFare(s: Screen, cam: number, t: number): void {
    if (!this.flags.has('odalys')) {
      const ox = 142 - cam;
      if (ox > -16 && ox < COLS) drawHero(s, 'odalys', ox, heroTop('odalys'), t, 'idle', 0, { flip: true });
    }
    // (Built, the pyre and Pell's boat are out on the water: lit/fronts.ts.)
    if (litStage.used) return;
    // The pyre on the barge, still burning.
    for (let i = 0; i < 14; i++) {
      const fx = 100 + ((i * 7) % 24) - cam;
      const fy = FEET - 8 - Math.floor(((t * 3 + i * 0.37) % 1) * 6);
      if (fx >= 0 && fx < COLS) s.set(fx, fy, i % 3 ? '^' : '\'', i % 2 ? INK.ember : INK.gold);
    }
    if (this.pellX > -30) {
      const px = Math.round(this.pellX) - cam;
      for (let x = -4; x < 18; x++) if (px + x >= 0 && px + x < COLS) s.set(px + x, FEET + 1, x === -4 ? '\\' : x === 17 ? '/' : '_', INK.dust, INK.ink);
      drawFolk(s, px + 4, FEET - FOLK_H, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, 'PELL');
    }
  }

  // ------------------------------------------------------------------ Chapter 7: Leaving Vell

  /** The Court is answered for. The first dawn of the game, down the Ferry Steps to Pell's boat. */
  private leaving(): void {
    this.street = 'steps';
    this.light = 'dawn';
    this.x = 300;
    this.facing = -1;
    this.named = true;
    this.lantern = true;
    this.flags.add('aubel');
    this.flags.add('dace');
    this.join('bryn');
    this.join('linnet');
    this.join('odalys');
    this.quiet = true;
    audio.music(null);
    this.act(() => audio.scene('row'));
    this.say(undefined, 'The Court folds back into its page. Across the water, the lamps of Lampwrights’ Row come on, all at once, end to end, Aubel’s workshop among them. The Row remembers its name.');
    this.say(undefined, 'Vespera walks out over the water, downriver, unhurried. Nobody follows her.');
    this.wait(2.6);
    this.say(undefined, 'Then it gets light.');
    this.wait(1.8);
    this.say('BRYN', 'There it is. I thought they’d unsung that and all.', { left: 'sera', right: 'bryn' });
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Chapter 7 as the company goes down the Steps. */
  private leaveBeats(): void {
    if (this.busy || this.fadeDir !== 0) return;
    if (this.leaveStage === 0 && this.x < 252) {
      this.leaveStage = 1;
      this.act(() => audio.music('ilm'));
      this.say(undefined, 'An old man is sitting on the steps with his book shut on his knee.');
      this.say('ILM', 'You brought me a street.');
      this.say('ILM', 'It stands by itself. I listened to it all night, and it didn’t need me once.');
      this.act(() => this.join('ilm'));
      this.say('ILM', 'I’ll walk with you, child. Slowly.');
    }
    if (this.leaveStage === 1 && this.x < 206) {
      this.leaveStage = 2;
      this.act(() => {
        this.quiet = true;
        audio.music(null);
      });
      this.say(undefined, 'Sera lifts her left hand against the grey light. She can see the steps through it.');
      this.wait(2.2);
      this.say('BRYN', 'Sera. Your hand.', { left: 'sera', right: 'bryn' });
      this.say('ILM', 'You were the last name Vell ever made. And Vell is all that holds you.');
      this.say('SERA', 'And when the river takes the rest?', { left: 'sera', exprL: 'sad' });
      this.say('ILM', 'Then you go with it. A street at a time.');
      this.act(() => {
        this.quiet = false;
      });
    }
    if (this.leaveStage === 2 && this.x < 188) {
      this.leaveStage = 3;
      this.say(undefined, 'The Lamplighters who are left are waiting on the steps. Eleven of them.');
      this.say('NAN TOLLY', 'Stay, love. There’s eleven of us, and you. We could keep forty-one streets lit a good long while.');
      this.say('SERA', 'The river takes a street a night. Twelve of us could light one a night, if we never slept.');
      this.say('SERA', 'That’s the arithmetic. And Vespera’s going downriver.');
      this.wait(1.4);
      this.say('SERA', 'One lamp can’t hold a city.');
      this.wait(1.6);
      this.say('NAN TOLLY', 'Aubel would have said that. In fewer words.');
      this.say(undefined, 'Nan holds out the hall’s oldest flame in its lamp, the one Sera’s name was lit from. It is burning crooked.');
      this.queue.push({
        kind: 'choice',
        who: 'NAN TOLLY',
        text: 'Before you go.',
        options: ['Trim the wick'],
        on: () => {
          this.flags.add('oldest');
          audio.sfx('wick');
          this.queue.unshift(
            { kind: 'say', text: 'You pinch the wick short, and the flame stands up straight.' },
            { kind: 'say', who: 'NAN TOLLY', text: 'There. We’ll keep it from here.' },
            // They are not singers. It goes on as she walks down past them, once.
            { kind: 'do', fn: () => audio.music('eleven', { late: 1, over: 3 }) },
          );
        },
      });
    }
    if (this.leaveStage === 3 && this.x < 62) {
      this.leaveStage = 4;
      this.say(undefined, 'Pell’s ferry is waiting at the bottom of the Steps, the boat with no name on its bow.');
      this.say('PELL', 'The fare’s been paid.');
      this.say('ODALYS', 'Don’t thank me. Get in.');
      this.act(() => {
        this.fadeDir = 1;
        this.pending = () => {
          this.nightT = 0.0001;
          this.light = 'night';
          this.quiet = true;
          audio.music('dusk');
        };
      });
      this.wait(1.2);
      this.act(() => audio.sfx('pole'));
      this.say(undefined, 'Pell poles them out. Behind them the lit Row is a single line of light on a black page, and then the river bends, and it is gone.');
      this.wait(2.2);
      // The Waystone night on the water (docs/CRAFT.md rule 6): Ilm reads aloud, before the voice comes.
      this.act(() => audio.music('night_ilm'));
      this.say(undefined, 'Ilm has his book open on his knees, and is reading aloud to whoever is still awake. Tonight that is only Sera.');
      this.say('ILM', '“…and the river kept the lamp, and the lamp kept the river, and neither of them…” Mm. Neither of them…', { left: 'sera', right: 'ilm' });
      this.wait(1.6);
      this.say('ILM', 'There was a word there. It was a good one.', { left: 'sera', right: 'ilm', exprR: 'sad' });
      this.say('SERA', 'Read the next bit.', { left: 'sera', right: 'ilm' });
      this.say(undefined, 'He does. His voice goes on a while after his eyes have closed.');
      this.act(() => {
        this.flags.add('night:ilm');
        this.leaveStage = 5;
        audio.music(null);
      });
      this.wait(1.6);
      this.say(undefined, 'Later. The others are asleep in the bottom of the boat, Ilm too, his book shut on his chest. Pell poles and says nothing.');
      this.wait(2.6);
      this.act(() => audio.music('vespera'));
      this.say(undefined, 'A voice comes over the water, very soft. It is speaking to Odalys.');
      this.queue.push({
        kind: 'wake',
        who: 'A VOICE ON THE WATER',
        text: 'Your arm aches with people you never met. I could make it quiet. No more strangers coming up through your skin. No more standing downwind. Only rest. Say yes, and it’s done.',
        secs: 16,
        prompt: 'wake her',
        on: (woke) => this.offerAnswered(woke),
      });
    }
  }

  /** The first offer, answered: woken in time, or not. */
  private offerAnswered(woke: boolean): void {
    audio.music(null);
    if (woke) {
      this.queue.unshift(
        { kind: 'say', text: 'Sera says her name.' },
        { kind: 'say', who: 'SERA', text: 'Odalys.' },
        { kind: 'say', text: 'Odalys starts. The voice is gone.' },
        { kind: 'say', who: 'ODALYS', text: 'I was going to say no.' },
        { kind: 'say', who: 'SERA', text: 'I know.' },
        { kind: 'wait', s: 1.6 },
        { kind: 'say', who: 'ODALYS', text: 'Stand downwind of me, then.' },
        { kind: 'do', fn: () => this.leaveDone() },
      );
      return;
    }
    this.queue.unshift(
      { kind: 'say', text: 'Odalys looks at the water for a long time.' },
      { kind: 'say', who: 'ODALYS', text: 'Yes.' },
      { kind: 'wait', s: 2.6 },
      {
        kind: 'do',
        fn: () => {
          this.odalysGone = true;
          this.flags.add('offerGone');
        },
      },
      { kind: 'say', text: 'In the morning her place in the boat is empty. Her wrappings are folded on the bench, and there are no names on them.' },
      { kind: 'say', who: 'PELL', text: 'She paid her own fare. I didn’t ask with what.' },
      { kind: 'do', fn: () => this.leaveDone() },
    );
  }

  private leaveDone(): void {
    this.done = true;
    this.fadeDir = 1;
    this.pending = () => this.onDone?.();
  }

  /** On the Steps: Ilm on the step, the eleven, Pell's boat; and then the night on the water. */
  private drawLeave(s: Screen, cam: number, t: number): void {
    // Pell, at the bottom of the Steps, with his pole.
    const px = 26 - cam;
    if (px > -16 && px < COLS) drawFolk(s, px, FEET - FOLK_H, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, 'PELL');
    // The Lamplighters who are left, eleven of them, in two rows on the Steps.
    const coats = [INK.slate, INK.dust, INK.panel, INK.plum, INK.slate, INK.dust, INK.teal, INK.slate, INK.panel, INK.dust, INK.plum];
    for (let i = 0; i < 11; i++) {
      const back = i % 2 === 1;
      const lx = 108 + i * 7 - cam;
      if (lx < -16 || lx > COLS) continue;
      const style: FolkStyle = { coat: coats[i], trim: INK.brass, head: i % 3 === 0 ? 'cap' : i % 3 === 1 ? 'bun' : 'hood', hair: INK.bone, prop: i === 4 ? 'lamps' : 'none' };
      drawFolk(s, lx, FEET - FOLK_H - (back ? 2 : 0), t, style, true, i === 4 ? 'NAN TOLLY' : '');
    }
    // Ilm, sitting on a step with his book shut, until he gets up.
    if (!this.flags.has('ilm')) {
      const ix = 236 - cam;
      if (ix > -16 && ix < COLS) drawHero(s, 'ilm', ix, FEET - 18, t, 'idle', 0, { flip: true });
    }
  }

  /** Night on the river: Pell's boat, the company asleep, and the voice. */
  private drawNight(s: Screen, t: number): void {
    const h = (a: number, b: number): number => {
      const v = Math.sin(a * 63.7 + b * 17.9) * 3758.5453;
      return v - Math.floor(v);
    };
    for (let y = 3; y < 47; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        s.g[i] = 0;
        if (y < 24) s.set(x, y, h(x, y) > 0.988 ? '.' : ' ', INK.dust, INK.ink);
        else s.set(x, y, (x * 3 + y * 7 + Math.floor(t * 1.5)) % 11 === 0 ? '~' : ' ', INK.panel, INK.ink);
      }
    }
    // Behind them, for a while, the lit Row: one line of light on a black page.
    if (this.leaveStage < 5) for (let x = 14; x < 40; x++) s.set(x, 23, '-', INK.gold, INK.ink);
    // Odalys, sitting up in the boat, listening; Pell at the stern. The hull is drawn over them to the waist.
    const bx = 56;
    const by = 38;
    if (!this.odalysGone) drawHero(s, 'odalys', bx + 24, by - 10, t, 'idle', 0, { flip: false });
    drawFolk(s, bx + 38, by - FOLK_H, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, '');
    for (let y = by - 3; y <= by; y++) {
      const inset = y - (by - 3);
      for (let x = inset; x < 50 - inset; x++) {
        const edge = x === inset || x === 49 - inset;
        s.g[y * COLS + bx + x] = 0;
        s.set(bx + x, y, y === by - 3 ? (edge ? (x === inset ? '\\' : '/') : '=') : edge ? (x === inset ? '\\' : '/') : y === by ? '_' : ' ', y === by - 3 ? INK.dust : INK.slate, INK.ink);
      }
    }
    // Below the hull is only the river: nothing of whoever is sitting in the boat shows through it.
    for (let y = by + 1; y < 47; y++) {
      for (let x = bx - 2; x < bx + 54; x++) {
        if (x < 0 || x >= COLS) continue;
        s.g[y * COLS + x] = 0;
        s.set(x, y, ' ', INK.panel, INK.ink);
      }
    }
    // The sleepers, heaped under their coats along the bottom of the boat.
    const sleepers: Array<[number, number]> = [[bx + 4, INK.brass], [bx + 11, INK.slate], [bx + 18, INK.teal]];
    // Ilm is sitting up reading until his eyes close.
    if (this.flags.has('ilm') && this.leaveStage >= 5) sleepers.push([bx + 31, INK.sage]);
    for (const [x, ink] of sleepers) for (let dx = 0; dx < 6; dx++) s.set(x + dx, by - 4, dx === 0 ? '(' : dx === 5 ? ')' : '~', ink, INK.ink);
    // The lantern, low, by Sera.
    s.set(bx + 3, by - 5, Math.sin(t * 5) > -0.3 ? '*' : 'o', INK.gold, INK.ink);
    // Her place, once she has gone: the wrappings folded on the bench.
    if (this.odalysGone) for (let dx = 0; dx < 5; dx++) s.set(bx + 26 + dx, by - 4, '=', INK.bone, INK.ink);
    // The river under the boat.
    for (let x = bx - 6; x < bx + 56; x++) if ((x + Math.floor(t * 2)) % 4 === 0) s.set(x, by + 1, '~', INK.slate, INK.ink);
  }

  /** Back from the fight in the dark. */
  /** Back from a fight: the street's own weather at once, not the battle's fading out over it. */
  private snapWeather = false;

  afterFight(): void {
    this.snapWeather = true;
    if (this.mode === 'old') {
      this.fight = null;
      this.oldFight++;
      return;
    }
    if (this.mode === 'downs') {
      this.downsAfterFight();
      return;
    }
    if (this.mode === 'salt') {
      this.saltAfterFight();
      return;
    }
    if (this.mode === 'glass') {
      this.glassAfterFight();
      return;
    }
    if (this.mode === 'quire') {
      this.quireAfterFight();
      return;
    }
    if (this.mode === 'bell') {
      this.bellAfterFight();
      return;
    }
    if (this.mode === 'tower') {
      this.fight = null;
      if (this.towerStage === 0.5) {
        this.towerStage = 1;
        this.say('BRYN', 'They fell in their own shadows. Tidy.', { left: 'sera', right: 'bryn' });
      } else if (this.towerStage === 1.5) {
        this.towerStage = 2;
        this.say('LINNET', 'The moth went for the ledger. It knew which pages were full.', { left: 'sera', right: 'linnet' });
      } else if (this.towerStage === 3) {
        this.towerStage = 4;
        this.theView();
      }
      return;
    }
    this.fight = null;
    this.wakeStage = 1;
    this.say('LINNET', 'One of them was the baker. He told me he leaves the end of the loaf on the step for the ferry children. (I wrote that down. I don\u2019t know why.)', { left: 'sera', right: 'linnet' });
    this.say('BRYN', 'The lamp\u2019s lower. I saw it.', { left: 'sera', right: 'bryn' });
  }

  // ------------------------------------------------------------------ saving

  /** Saving is allowed while walking freely, before the Reading starts. */
  get canSave(): boolean {
    return !this.busy && !this.running && !this.done && this.courtStage === 0 && this.mode === 'prologue';
  }

  get placeName(): string {
    return STREETS[this.street].name;
  }

  snapshot(): WalkSnap {
    return {
      street: this.street,
      x: Math.round(this.x),
      facing: this.facing,
      flags: [...this.flags],
      followers: this.followers.map((f) => f.key),
      named: this.named,
      lantern: this.lantern,
      light: this.light,
    };
  }

  static restore(snap: WalkSnap): Walk {
    const w = new Walk();
    w.queue.length = 0;
    w.intro = 0;
    w.street = snap.street;
    w.x = snap.x;
    w.facing = snap.facing;
    w.named = snap.named;
    w.lantern = snap.lantern;
    w.light = snap.light;
    for (const f of snap.flags) w.flags.add(f);
    for (const k of snap.followers) {
      w.followers.push({ key: k, w: { x: w.x - w.facing * 14 * (w.followers.length + 1), facing: w.facing } });
    }
    // (In the Court too it is still the evening: the Reading is not begun till she is at the altar.)
    return w;
  }

  // ------------------------------------------------------------------ script

  private say(who: string | undefined, text: string, shot?: Shot): void {
    this.queue.push({ kind: 'say', who, text, shot });
  }

  private wait(s: number): void {
    this.queue.push({ kind: 'wait', s });
  }

  private act(fn: () => void): void {
    this.queue.push({ kind: 'do', fn });
  }

  private me(): string {
    return this.named ? 'SERA' : '\u2014';
  }

  get busy(): boolean {
    return this.queue.length > 0 || this.fadeDir !== 0;
  }

  /** Where she came ashore, until she has gone a few steps from it: the way back is not offered before that, or a key pressed once too often as the landing talk ends takes her off again. */
  private ashore: number | null = null;
  private strayed = false;
  private wayOut(id: string): boolean {
    return this.mode === 'bell' && !['nave', 'undercroft', 'loft'].includes(this.street) && (id === 'd:boat' || id === 'd:rope' || id === 'd:up' || (id === 'boat' && this.bellStage === 31));
  }
  private nearest(from = this.x + 7, reach = 12): { id: string; label: string; x: number; spot?: boolean } | null {
    // Chapter 1: the Row is empty; nobody is left on it to talk to.
    if (this.mode !== 'prologue' && this.mode !== 'reed' && this.mode !== 'salt' && this.mode !== 'glass' && this.mode !== 'quire' && this.mode !== 'bell' && !(this.mode === 'downs' && this.downsStage === 0)) return null;
    const st = STREETS[this.street];
    const cx = from;
    let best: { id: string; label: string; x: number; spot?: boolean } | null = null;
    let bd = reach;
    for (const n of st.npcs) {
      // An older chapter's street reused under the sea: its people are not there to be spoken to.
      if (this.mode === 'bell' && this.bellStage >= 40) continue;
      if (n.id === 'linnet' && this.flags.has('linnet')) continue;
      if (n.id === 'bryn' && this.flags.has('bryn')) continue;
      if (n.id === 'wren' && this.flags.has('wren')) continue;
      if (this.quireGone(n.id) || this.bellGone(n.id)) continue;
      if (n.id === 'aubel' && this.street === 'row' && this.running) continue;
      if (this.running && n.id !== 'dace') continue;
      const d = Math.abs(n.x + 6 - cx);
      if (d < bd) {
        bd = d;
        best = { id: n.id, label: n.name === n.name.toUpperCase() ? titled(n.name) : n.name, x: n.x };
      }
    }
    for (const sp of this.running ? [] : st.spots) {
      // On the shoal, Vespera and Pell are only there to be spoken to while they are there.
      if ((sp.id === 'vespera' && this.vesperaX < 0) || (sp.id === 'pell' && !this.flags.has('ferry'))) continue;
      // On the Kiln Island the line is not there to be spoken to once the Kiln is out and it has sat down.
      // The drowned Registry has its own things to look at; Chapter 12's are under water.
      if ((this.mode === 'bell' && ((this.bellStage >= 40 && this.bellStage < 60) || this.bellStage >= 70)) !== sp.id.startsWith('d:')) continue;
      // On the Still, whoever of the company took the offer is here to be spoken to, and nobody else of them is.
      if (this.street === 'still' && ((sp.id === 'd:odalys' && !this.flags.has('gone:odalys')) || (sp.id === 'd:ilm' && !this.flags.has('gone:ilm')) || (sp.id === 'd:tollen' && !this.flags.has('gone:tollen')))) continue;
      if (this.street === 'kilnisle') {
        const after = this.bellStage === 31;
        if (sp.id === 'ama' && !(after && this.flags.has('cinder:camp'))) continue;
        if (sp.id === 'plant' && !(after && this.flags.has('seed:have') && !this.flags.has('seed:kiln') && this.followers.some((f) => f.key === 'wren'))) continue;
        if (!after && (['r1', 'r2', 'r3', 'r4', 'hesk'].includes(sp.id) || (this.flags.has('edge') && sp.id !== 'mother' && sp.id !== 'newstones'))) continue;
        if (after && (sp.id === 'man' || sp.id === 'binder')) continue;
        // Cinder is at her stone until she goes up to the fire; then she is spoken to there.
        if (after && sp.id === 'cinder' && this.flags.has('cinder:camp')) continue;
      }
      if (!this.strayed && this.wayOut(sp.id)) continue;
      // (Once the Sunken are on it, the loft's stair is shut behind her.)
      if (this.street === 'loft' && sp.id === 'd:back' && this.flags.has('ch2:burnt')) continue;
      const d = Math.abs(sp.x - cx);
      if (d < bd) {
        bd = d;
        best = { id: sp.id, label: sp.label, x: sp.x, spot: true };
      }
    }
    return best;
  }

  // ------------------------------------------------------------------ the mouse (hands.ts)

  /** The street's cell at the left edge of the page, as it was last drawn. */
  private camAt = 0;
  /** Who or what the pointer is on. */
  private under(c: Pointed | null): ReturnType<Walk['nearest']> {
    return c && c.y >= 14 && c.y < 46.5 && !this.running ? this.nearest(c.x + this.camAt, 7) : null;
  }
  /** A click in the street: to that place, or to whoever is there, and then what Z does with them. */
  private aim(c: Pointed): void {
    const n = this.under(c);
    if (!n) {
      course.set(c.x + this.camAt - 7);
      return;
    }
    this.goTo(n);
  }
  /** Up to someone or something, and then what Z does with them. */
  private goTo(n: NonNullable<ReturnType<Walk['nearest']>>): void {
    const at = n.x + (n.spot ? 0 : 6);
    const side = this.x + 7 <= at ? 1 : -1;
    const then = (): void => {
      this.facing = side;
      this.talk(n.id);
    };
    // Up to them, and not on top of them; near enough already, where she stands.
    if (Math.abs(at - this.x - 7) < 11) course.set(this.x, then, 12);
    else course.set(at - side * 9 - 7, then, 12);
  }
  /** The street as a mouse has it, while she is free to walk. */
  private streetHits(): void {
    const st = STREETS[this.street];
    // Off the end of the street is the next one.
    const out = (c: Pointed): boolean => this.mode === 'prologue' && ((!!st.left && c.x + this.camAt < 7) || (!!st.right && c.x + this.camAt > st.width - 7));
    hit(0, 3, COLS, 47, undefined, (c) => this.aim(c), { hold: (c) => this.aim(c), plain: (c) => !this.under(c) && !out(c), touch: true });
  }

  private talk(id: string): void {
    learned.did('talked');
    if (this.mode === 'downs') {
      this.downsTalk(id);
      return;
    }
    if (this.mode === 'salt') {
      this.saltTalk(id);
      return;
    }
    if (this.mode === 'glass') {
      this.glassTalk(id);
      return;
    }
    if (this.mode === 'quire') {
      this.quireTalk(id);
      return;
    }
    if (this.mode === 'bell') {
      this.bellTalk(id);
      return;
    }
    if (this.mode === 'reed') {
      this.reedTalk(id);
      return;
    }
    const me = this.me();
    const faces: Record<string, PortraitKey> = { aubel: 'aubel', baker: 'baker', maud: 'maud', linnet: 'linnet', bryn: 'bryn', dace: 'dace' };
    this.convo = this.running ? null : faces[id] ?? null;
    if (this.running) {
      if (id === 'dace') this.say('DACE', 'Sera, run.');
      return;
    }
    switch (id) {
      case 'aubel':
        if (!this.flags.has('aubel')) {
          this.say('MOTHER AUBEL', "There you are. No, don't look. Don't\u2014 there. You looked at the shade, not the letters. Good girl.");
          this.say('MOTHER AUBEL', '\u201cA name you read before it\u2019s burning is only spelling.\u201d My mother said that, and she cut half the names on this street.', { left: 'sera', right: 'aubel', exprR: 'smile', insert: 'shade' });
          this.say(me, 'Is it a good one?', { left: 'sera', right: 'aubel', exprL: 'smile' });
          this.say('MOTHER AUBEL', "It's yours. That's the only kind there is. Go on down to the Ferry Steps: Dace has the altar lamps and he'll lose them without you. I'll bring this when it's lit.");
          this.act(() => this.flags.add('aubel'));
        } else this.say('MOTHER AUBEL', 'Go on. The Steps. Last light.');
        break;
      case 'prentice':
        this.say('AN APPRENTICE', "Mother Aubel's been at that one shade since noon. Whoever it's for, she likes them.");
        break;
      case 'hall':
        this.say(undefined, "The Lamplighters' hall. The door is open and the hall is empty: everyone has gone down to the Court for the Reading.");
        break;
      case 'baker':
        this.say('THE BAKER', "Evening, Lamplighters' girl! Tonight's the night, eh? Come by after. I'll have something warm for whatever they call you.", { left: 'sera', right: 'baker', exprR: 'smile' });
        break;
      case 'bakerLamp':
        this.say(undefined, 'Six names on one shade, cut small to fit: the baker, his wife, four children. The newest is still bright brass.');
        break;
      case 'maud':
        if (this.flags.has('wick')) {
          this.say('MAUD FERROW', 'There he is. Steady as anything. Go on, you\u2019ll be late.');
          break;
        }
        if (this.flags.has('wickLeft')) {
          this.say('MAUD FERROW', 'Go on, love. The Reading won\u2019t wait.');
          break;
        }
        this.say('MAUD FERROW', "My husband's lamp keeps guttering. Forty years it's burned steady, and this week it won't stay lit.", { left: 'sera', right: 'maud', exprR: 'sad' });
        this.queue.push({
          kind: 'choice',
          who: 'MAUD FERROW',
          text: 'You know lamps, don\u2019t you? You\u2019re one of theirs.',
          options: ['Trim the wick', 'Leave it, and hurry on'],
          on: (i) => {
            if (i === 0) {
              this.flags.add('wick');
              audio.sfx('wick');
              this.queue.unshift(
                { kind: 'say', text: 'You pinch the wick short, and the flame stands up straight.', shot: { left: 'sera', right: 'maud' } },
                { kind: 'say', who: 'MAUD FERROW', text: 'There. There he is.', shot: { left: 'sera', right: 'maud', exprR: 'smile', tearR: true } },
              );
            } else {
              this.flags.add('wickLeft');
              this.queue.unshift({ kind: 'say', who: 'MAUD FERROW', text: 'No, you\u2019re right. Go on, you\u2019ll be late.' });
            }
          },
        });
        break;
      case 'linnet':
        this.say('A CLERK', "Excuse me, the Court of Names? I've been sent from Quire to copy the Reading, and every street in this city is called Lamp-something.");
        this.say(me, 'Follow me.');
        this.say('LINNET', "Linnet Crane, clerk of the Registry. Thank you. And you are\u2026 sorry, I didn't catch your name.");
        this.say(me, "I don't have one yet. Tonight.");
        this.say('LINNET', '(writing) Then I\u2019ll leave a space.', { left: 'sera', right: 'linnet', exprR: 'smile' });
        this.act(() => this.join('linnet'));
        break;
      case 'bryn':
        this.say('A BARGEWOMAN', "Mind the salt, it bites. You're a Lamplighter? Good. Tell me where they want forty pounds of festival salt and I'll carry it there myself. I'm sick of this boat.");
        this.say(me, 'The Court. I\u2019m going now.');
        this.say('BRYN', 'Bryn Harrow, Saltmere. At home we keep names in salt. Lamps seem very exposed.', { left: 'sera', right: 'bryn', exprR: 'smile' });
        this.act(() => this.join('bryn'));
        break;
      case 'ferry':
        this.say(undefined, "A ferryman poles past, reading the lit windows under his breath. He doesn't look at you. They never do.");
        break;
      case 'dace':
        if (!this.flags.has('dace')) {
          this.say('DACE ROOK', 'There you are! Two lamps for the altar, and I\u2019m carrying both, thank you.', { left: 'sera', right: 'dace', exprR: 'smile' });
          this.say('DACE ROOK', 'Tonight you get a name, and I get to be the first to get it wrong.', { left: 'sera', right: 'dace', exprR: 'smile', exprL: 'smile' });
          this.act(() => this.flags.add('dace'));
        } else this.say('DACE ROOK', 'Come on. Last light.');
        break;
      case 'court': {
        const missing: string[] = [];
        if (!this.flags.has('aubel')) missing.push('Mother Aubel wanted to see you first, on the Row.');
        if (!this.flags.has('dace')) missing.push('Dace has the altar lamps. He is somewhere on the Steps.');
        if (!this.flags.has('linnet')) missing.push('Someone in the Oil Market looked lost: a clerk, asking for the Court.');
        if (!this.flags.has('bryn')) missing.push('There is a salt barge tied up at the Steps, and a bargewoman looking for the Court.');
        if (missing.length) {
          this.say(undefined, `The great doors of the Court stand open on lamplight. ${missing[0]}`);
          break;
        }
        this.say(undefined, 'The great doors stand open on lamplight. Inside, the whole city is waiting.');
        this.act(() => this.go('court', 22, 1));
        break;
      }
      case 'ilm':
        this.say(undefined, 'In the back pew a hooded old man sits an inch above the floor. There is frost on the boards beneath him. No one else looks at him.');
        break;
      case 'altar':
        if (this.courtStage === 0) this.reading();
        break;
    }
  }

  private join(key: HeroKey): void {
    this.flags.add(key);
    this.followers.push({ key, w: { x: this.x - this.facing * 14 * (this.followers.length + 1), facing: this.facing } });
  }

  private go(to: StreetId, at: number, facing: 1 | -1): void {
    this.fadeDir = 1;
    // One foot on this floor, and one on the next.
    audio.surface = this.floor;
    audio.step();
    if (to === 'cellars') audio.sfx('door');
    this.pending = () => {
      this.street = to;
      // The Drowned Choir: far up over the nave, gone under its floor, where the older song is, and close at the organ.
      if (this.mode === 'bell' && this.bellStage >= 90 && this.bellStage < 100) audio.music(to === 'undercroft' ? 'letting' : to === 'loft' ? 'vespera' : 'mouth');
      this.x = at;
      this.facing = facing;
      this.followers.forEach((f, i) => {
        f.w.x = at - facing * followGap(this.followers.length) * (i + 1);
        f.w.facing = facing;
      });
      audio.surface = this.floor;
      audio.step(this.followers.length);
      if (this.running) {
        this.darkX = STREETS[to].width + 16;
        this.darkDelay = 0.5;
      }
    };
  }

  /** Something more to do at the dark of the change `go` has just begun. */
  private onArrival(fn: () => void): void {
    const turn = this.pending;
    this.pending = () => {
      turn?.();
      fn();
    };
  }

  // ------------------------------------------------------------------ the Reading

  private reading(): void {
    this.courtStage = 1;
    audio.music('reading');
    this.x = 50;
    this.facing = 1;
    this.followers.forEach((f, i) => {
      f.w.x = 6 + i * 16;
      f.w.facing = 1;
    });
    this.say(undefined, 'Lamps line every wall of the Court, one for each family in Vell, the oldest at the top.');
    this.act(() => {
      this.choir = [168, 178, 188, 198].map((x, i) => ({ x, to: [44, 56, 100, 112][i] }));
    });
    this.wait(1.6);
    this.act(() => (this.vespera = true));
    this.say(undefined, 'The Choir files in, veiled. The youngest cantor, Vespera, steps to the front, and when she sings, every child in the pews goes quiet to listen.', { right: 'vespera', exprR: 'sing', left: 'sera', exprL: 'calm' });
    this.act(() => (this.aubelX = -14));
    this.wait(1.8);
    this.say(undefined, 'At the last light of dusk, Mother Aubel sets the new lamp on the altar and lights it from the Lamplighters\u2019 oldest flame.', { left: 'sera', right: 'aubel', exprR: 'smile' });
    this.act(() => {
      this.altarLit = true;
      this.nameT = 4.2;
      audio.sfx('nameLit');
    });
    this.wait(1.4);
    this.say(undefined, 'The shade turns, and the name falls across the floor in light.', { left: 'sera', exprL: 'shock' });
    this.act(() => (this.named = true));
    this.say('SERA', '\u2026Sera.', { left: 'sera', exprL: 'smile', tearL: true, right: 'aubel', exprR: 'smile' });
    this.wait(0.6);
    this.say(undefined, 'Vespera finishes the year\u2019s newest name. She pauses. Then she goes back to the oldest, and begins again, and sings it from its end.', { right: 'vespera', exprR: 'sing' });
    this.act(() => {
      this.darkRows = 0.01;
      // She pauses: the Court stops, two seconds of nothing, and then the last note first.
      audio.music('backwards', { out: 0.8, late: 2.8 });
    });
    this.wait(2.6);
    this.act(() => {
      this.pewSmooth = true;
      this.closeup = 0;
      audio.scene('faces');
    });
    this.wait(3.2);
    this.act(() => (this.closeup = -1));
    this.say(undefined, "A man in the front pew looks up, and his face is smooth: brow, nose and mouth gone soft as unworked wax. No one screams. Not yet.");
    this.wait(1.4);
    this.act(() => {
      this.daceSmooth = true;
      audio.scene('waxPull');
    });
    this.say(undefined, 'Three rows from the bottom, the Rooks\u2019 lamp goes out. Dace turns to you with nothing left to turn with.', { left: 'sera', exprL: 'shock', right: 'dace', exprR: 'blank' });
    this.say('DACE', 'Sera, run.', { left: 'sera', exprL: 'shock', right: 'dace', exprR: 'blank' });
    this.say('DACE', 'Sera, run.', { left: 'sera', exprL: 'sad', tearL: true, right: 'dace', exprR: 'blank' });
    this.act(() => {
      this.water = 45;
      audio.scene('waterIn');
    });
    this.wait(1.2);
    this.act(() => audio.scene('lampGiven'));
    this.say(undefined, 'Black water comes in under the doors. Mother Aubel takes the lamp from the altar, closes your hands around it, and pushes you toward the Lamplighters\u2019 door.', { insert: 'lamp' });
    this.say('MOTHER AUBEL', "It's yours. It's the only thing in this city that is.", { left: 'sera', exprL: 'shock', right: 'aubel', exprR: 'sad', tearR: true });
    this.act(() => {
      this.lantern = true;
      this.altarLit = false;
      this.running = true;
      this.flags.add('run');
      audio.music('run');
    });
    this.say(undefined, 'Run.');
    this.act(() => this.go('steps', 286, -1));
  }

  // ------------------------------------------------------------------ input

  key(k: string): void {
    const head = this.queue[0];
    if (this.fadeDir !== 0 || this.done) return;
    if (this.sung > 10 && k === 'confirm') {
      this.heard = true;
      return;
    }
    if (head && head.kind === 'wake') {
      if (k === 'confirm' && this.wakeAge > 0.6) {
        this.queue.shift();
        this.wakeAge = 0;
        this.reveal = 0;
        head.on(true);
      }
      return;
    }
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      if (head.kind === 'choice' && this.reveal >= head.text.length) {
        if (k === 'up' || k === 'left') this.choiceSel = (this.choiceSel + head.options.length - 1) % head.options.length;
        if (k === 'down' || k === 'right') this.choiceSel = (this.choiceSel + 1) % head.options.length;
      }
      if (k === 'confirm') {
        if (this.reveal < head.text.length) this.reveal = head.text.length;
        else {
          this.queue.shift();
          learned.did('turned');
          this.lastLine = { who: head.who, text: head.text };
          this.lastShot = this.frameOf(head);
          this.reveal = 0;
          if (head.kind === 'choice') {
            const pick = this.choiceSel;
            this.choiceSel = 0;
            // A choice made is wood; a line turned is the corner of a page, unless the scene is holding its breath. The wick has its own.
            if (head.options[pick] !== 'Trim the wick') audio.sfx('confirm');
            head.on(pick);
          } else if (!this.quiet) audio.sfx('text');
        }
      }
      return;
    }
    if (head) return;
    if (k === 'confirm') {
      const n = this.nearest();
      if (n) this.talk(n.id);
      else if (!this.running) {
        // Asked for a few steps too soon, with them in plain sight: she goes over, rather than nothing happening.
        const far = this.nearest(this.x + 7, 26);
        // (But never to what ends or begins something: that is walked up to.)
        if (far && !this.wayOut(far.id) && far.id !== 'altar' && far.id !== 'court') this.goTo(far);
      }
    }
  }

  // ------------------------------------------------------------------ update

  update(dt: number, held: { left: boolean; right: boolean }): void {
    this.dt = dt;
    if (this.breakT >= 0) this.breakT += dt;
    if (this.flood >= 0) this.flood = Math.min(this.floodTo, this.flood + dt * 0.14);
    if (this.rise < this.riseTo) this.rise = Math.min(this.riseTo, this.rise + dt / 9);
    // The song turned on the company comes on slowly and goes off at once, when the name is sung.
    if (this.unsung < this.unsungTo) this.unsung = Math.min(this.unsungTo, this.unsung + dt / 4);
    else if (this.unsung > this.unsungTo) this.unsung = Math.max(this.unsungTo, this.unsung - dt / (this.unsungTo === 0 ? 0.6 : 3));
    if (this.releaseT >= 0) {
      // The Release: each of them walks the one street on business of their own, and turns at its ends.
      this.releaseT += dt;
      for (const f of this.figures) {
        if (!f.id?.startsWith('r:')) continue;
        f.x += (f.flip ? 1 : -1) * dt * 7;
        if (f.x > 430) f.flip = false;
        else if (f.x < 150) f.flip = true;
      }
    }
    if (this.flare > 0.35) this.flare = Math.max(0.35, this.flare - dt * 0.16);
    if (this.showT > 0) this.showT -= dt;
    if (this.sink >= 0) this.sink += dt;
    if (this.sinkEnd >= 0) this.sinkEnd += dt;
    if (this.fadeDir !== 0) {
      this.fade += this.fadeDir * dt * 4;
      if (this.fade >= 1 && this.fadeDir > 0) {
        this.fade = 1;
        this.pending?.();
        this.pending = null;
        this.fadeDir = this.done ? 0 : -1;
      } else if (this.fade <= 0 && this.fadeDir < 0) {
        this.fade = 0;
        this.fadeDir = 0;
      }
    }
    if (this.done) return;

    // The script.
    while (this.queue.length) {
      const head = this.queue[0];
      if (head.kind === 'do') {
        this.queue.shift();
        head.fn();
        continue;
      }
      if (head.kind === 'wait') {
        if (this.waitLeft <= 0) this.waitLeft = head.s;
        this.waitLeft -= dt;
        if (this.waitLeft <= 0) {
          this.waitLeft = 0;
          this.queue.shift();
          continue;
        }
      }
      break;
    }
    const head = this.queue[0];
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      const before = Math.floor(this.reveal);
      // Each speaker reads at their own pace, in their own voice.
      const who = this.speaking(head.who);
      this.reveal = this.telling.tell(head, this.reveal, dt, who?.pace ?? 1);
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(who?.voice ?? voiceOfSpeaker(head.who));
    }
    if (head && head.kind === 'wake') {
      // The voice takes its time, and it does not wait for anyone.
      const before = Math.floor(this.reveal);
      this.wakeAge += dt;
      this.reveal = Math.min(head.text.length, (this.wakeAge / (head.secs * 0.75)) * head.text.length);
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(this.speaking(head.who)?.voice ?? voiceOfSpeaker(head.who));
      if (this.wakeAge >= head.secs) {
        this.queue.shift();
        this.wakeAge = 0;
        this.reveal = 0;
        head.on(false);
      }
    }

    // Scenes close the page in; the opening drifts along the roofs first.
    const framed = this.intro > 0 || this.courtStage > 0 || (head && 'shot' in head && !!head.shot) || (!!this.queue.length && !!this.lastShot && this.courtStage > 0);
    this.cine += ((framed ? 1 : 0) - this.cine) * Math.min(1, dt * 6);
    if (this.intro > 0) {
      this.intro += dt;
      if (this.intro > 5.4) this.intro = 0;
    }
    if (!this.queue.length) {
      this.telling.rest();
      this.convo = null;
      this.lastShot = null;
    }

    // The Court's own clockwork.
    for (const c of this.choir) c.x += Math.sign(c.to - c.x) * Math.min(Math.abs(c.to - c.x), dt * 26);
    if (this.aubelX > -20 && this.aubelX < 60) this.aubelX = Math.min(60, this.aubelX + dt * 30);
    this.nameT = Math.max(0, this.nameT - dt);
    if (this.darkRows > 0 && this.darkRows < 7) {
      const before = Math.floor(this.darkRows);
      this.darkRows = Math.min(7, this.darkRows + dt * 1.1);
      if (Math.floor(this.darkRows) > before) audio.scene('lampsOut', Math.floor(this.darkRows));
    }
    if (this.closeup >= 0) this.closeup = Math.min(1, this.closeup + dt / 2.6);
    if (this.water < 46 && this.water > 34) this.water -= dt * 4;
    this.bubbleT += dt;
    // On the road, the others talk: a line now and then, in their own way, about the street.
    this.chatClock += dt;
    if (this.chat) this.chat.life -= dt;
    // (Nobody chats across two people talking.)
    if (this.chat && (busts.seat[0] || busts.seat[1])) this.chat.life = Math.min(this.chat.life, 0.35);
    if (this.chat && this.chat.life <= 0) this.chat = null;
    // (Only the prologue's: the same streets come back drowned in Chapter 1 and at dawn in Chapter 7.)
    if (this.mode === 'prologue' && !this.chat && !this.quiet && this.chatClock > 11 && this.moving && !this.busy && !this.running && this.followers.length) {
      this.chatClock = 0;
      const f = this.followers[Math.floor(Math.random() * this.followers.length)];
      const lines = PERSONAS[f.key]?.chatter?.[this.street];
      if (lines?.length) {
        const text = lines[this.chatIdx++ % lines.length];
        this.chat = { key: f.key, text, life: 4 + text.length * 0.05, age: 0 };
      }
    }
    if (this.chat) this.chat.age += dt;

    if (this.mode === 'wake') this.wakeBeats();
    if (this.mode === 'tower') this.towerBeats();
    if (this.mode === 'leave') this.leaveBeats();
    if (this.mode === 'reed') this.reedBeats();
    if (this.mode === 'downs') this.downsBeats(dt);
    if (this.mode === 'salt') this.saltBeats();
    if (this.mode === 'glass') this.glassBeats();
    if (this.mode === 'quire') this.quireBeats();
    if (this.mode === 'bell') this.bellBeats();
    if (this.mode === 'old') this.oldBeats();
    if (this.mode === 'fare' && this.pellX > -30 && this.pellX < 122) this.pellX = Math.min(122, this.pellX + dt * 26);
    if (this.nightT > 0) this.nightT += dt;
    if (this.viewT > 0) this.viewT += dt;
    // Walking.
    const st = STREETS[this.street];
    const free = !this.queue.length && !this.fight && this.fadeDir === 0 && !this.fallen && (this.street !== 'court' || this.courtStage === 0);
    // (Her own feet come first: a direction held is a change of mind, on a pad as on the keys.)
    if (!free || held.left || held.right) course.stop();
    const dir = free ? (held.left || held.right ? (held.left ? -1 : 0) + (held.right ? 1 : 0) : course.steer(this.x, dt * (this.running ? SPEED * 1.15 : SPEED))) : 0;
    this.moving = dir !== 0;
    if (free && !this.strayed) {
      this.ashore ??= this.x;
      this.strayed = Math.abs(this.x - this.ashore) > 4;
    }
    if (dir !== 0) {
      learned.did('walked');
      this.stepT += dt;
      if (this.stepT > 0.27) {
        this.stepT = 0;
        audio.surface = this.floor;
        audio.step(this.followers.filter((f) => f.key !== this.stay).length);
      }
      this.facing = dir > 0 ? 1 : -1;
      this.x += dir * dt * (this.running ? SPEED * 1.15 : SPEED);
    }
    const minX = 0;
    const maxX = st.width - 14;
    if (this.x < minX) {
      this.x = minX;
      if (st.left && dir < 0 && this.mode === 'prologue') this.exit('left');
    }
    if (this.x > maxX) {
      this.x = maxX;
      if (st.right && dir > 0 && this.mode === 'prologue') this.exit('right');
    }
    if (this.mode !== 'prologue' && this.x < 4) this.x = 4;
    if (this.mode === 'tower' && this.towerStage < 2.5 && this.x > 300) this.x = 300;
    if (this.street === 'court' && this.courtStage === 0) this.x = Math.max(14, Math.min(132, this.x));
    if (this.inCell) this.x = Math.max(58, Math.min(94, this.x));
    // The Kiln Island: the sea behind her, the Kiln's mouth in front.
    if (this.street === 'kilnisle') this.x = Math.max(30, Math.min(this.bellStage === 31 ? 236 : 224, this.x));

    // Followers keep a few paces behind.
    this.followers.forEach((f, i) => {
      if (this.street === 'court' && this.courtStage > 0) return;
      if (f.key === this.stay) return;
      const target = this.x - this.facing * followGap(this.followers.length) * (i + 1);
      const d = target - f.w.x;
      if (Math.abs(d) > 1) {
        f.w.x += Math.sign(d) * Math.min(Math.abs(d), dt * (this.running ? SPEED * 1.25 : SPEED * 1.1));
        f.w.facing = d > 0 ? 1 : -1;
      } else f.w.facing = this.facing;
    });

    // The run: the dark follows, a lamp at a time.
    if (this.running && this.street !== 'court' && !this.fallen) {
      const was = this.darkX;
      if (this.darkDelay > 0) this.darkDelay -= dt;
      else this.darkX -= dt * 28;
      // Each lamp as it is passed. (Maud's holds, if somebody trimmed it.)
      if (st.lamps.some((l) => l.x <= was && l.x > this.darkX && !(l.gutter && this.flags.has('wick')))) audio.sfx('lampOut');
      if (this.darkX < this.x + 10 && !this.queue.length && this.fadeDir === 0) {
        this.caught += 1;
        this.say(undefined, this.caught === 1 ? 'The dark catches the hem of your cloak, and for a moment you cannot remember which way the hall is. Run.' : 'Run.');
        const entry = this.street === 'steps' ? 286 : this.street === 'market' ? 300 : 280;
        this.act(() => this.go(this.street, entry, -1));
      }
      if (this.street === 'row' && this.x < 26 && !this.fallen) this.finish();
    }
  }

  private exit(side: 'left' | 'right'): void {
    if (this.busy) return;
    const st = STREETS[this.street];
    const e = side === 'left' ? st.left : st.right;
    if (!e) return;
    if (this.running && side === 'right') {
      this.say(undefined, 'The water is already over that street. Run the other way.');
      return;
    }
    this.go(e.to, e.at, side === 'left' ? -1 : 1);
  }

  private finish(): void {
    this.fallen = true;
    audio.music(null);
    // Somebody going down on stone, and the lantern after her.
    audio.fall('flesh');
    audio.sfx('packDown');
    this.say(undefined, "You reach the Lamplighters' hall, and fall. The water closes over the step behind you. The lamp in your hands is still burning.");
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  // ------------------------------------------------------------------ Chapter 10: Saltmere

  /** Where Chapter 10 has got to: 0 the White Pans by day, 1 the Brine-House, 2 the jetty at dusk. */
  private saltStage = 0;

  /** Chapter 10: Bryn's home. The pans won't dry; the elders are restless; Grandfather Salt asks to go. */
  // ------------------------------------------------------------------ Chapter 13: the Bellwold

  /** Chapter 13: 0 the bell towns at dusk, 1 at dawn (Tollen), 2 the Ever-Bell's tower, 3 at the bell. */
  private bellStage = 0;
  /** Ringing: the dusk and dawn peals, 0 quiet; it fades on its own. */
  private peal = 0;

  // ------------------------------------------------------------------ Chapter 15: the Shoal

  /**
   * Chapter 15 (the Bellwold's mode, from stage 20): Sera wakes alone on a rock in the sea, weeks after the Flood.
   * Vespera is there, and asks only what Vell's lamps looked like from the river at dusk; Sera tells her, and it
   * gets dark while she does. Then Pell's ferry, the Ferrymen's secret, and the Quiet.
   */
  static shoal(): Walk {
    const w = new Walk('bell');
    w.street = 'shoal';
    w.light = 'day';
    w.x = 58;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace']) w.flags.add(f);
    w.bellStage = 20;
    w.peal = 0;
    w.vesperaX = 104;
    w.figures = [];
    audio.music(null);
    w.quiet = true;
    w.say(undefined, `A rock in a grey sea, and Sera on it, on her side, with the lantern against her chest.`);
    w.wait(1.6);
    w.say(undefined, `Weeks have gone. She can tell by her hair, and by how little oil is left.`);
    w.say(undefined, `She counts the company the way Linnet would. She gets as far as one.`);
    w.wait(1.4);
    w.say(undefined, `There was someone who read. I—. The name stops there, like a page torn down the fold.`);
    w.say(undefined, `Two of the things her hands knew how to do are gone. The lantern will only fill by half now. She tries twice.`);
    w.say(undefined, `She holds her hand up to the light. She can see the rock through it, and it is still a hand. Somewhere under all that water, one street of Vell has not gone out.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  // ------------------------------------------------------------------ Chapter 16: The Kiln Island

  /** The level the island stands at: the sea's, by how many islands Sera has already been to. */
  private isleLevel = 22;
  /** Whether this island gives Sera back one of the two things her hands lost. */
  private isleGives = true;
  /** The Great Kiln has been brought down, and is out. */
  private kilnOut = false;
  /** Whether this walk is one of Act III's islands (the Kiln Island, the Drowned Registry): main.ts takes its flags as they are set. */
  get island(): boolean {
    return this.mode === 'bell' && this.bellStage >= 30;
  }
  /** Whether this is the Kiln Island with the Great Kiln out: its fights have no heat on them. */
  get kilnCold(): boolean {
    return this.street === 'kilnisle' && this.kilnOut;
  }
  /** The Great Kiln has stood up off its floor, and is being fought. */
  private kilnUp = false;
  /** The island is being drawn behind a fight: the stones are kept pale and few, so what is fought stands out. */
  private behindFight = false;
  /** Hesk's stone by the dead Kiln: blank, pressed because she asked, or pressed by her own hand. */
  private heskStone: '' | 'asked' | 'taken' = '';

  /**
   * Chapter 16: what is left of the Ember Downs. Sera lands with whoever she has found by then (`been`: how many
   * islands that took her). The Ashbinders are burning everyone the sea
   * brings in, the fading living too. With Odalys in the world she is at the Kiln's mouth, unwinding her arm;
   * if she answered the voice in Chapter 7, Hesk is there alone, with nobody to ask.
   */
  static kilnIsle(withOdalys: boolean, level: number, company: HeroKey[] = [], been = 0): Walk {
    const w = new Walk('bell');
    w.street = 'kilnisle';
    w.light = 'day';
    w.x = 31;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace']) w.flags.add(f);
    w.bellStage = 30;
    w.peal = 0;
    w.vesperaX = -99;
    w.odalysAway = !withOdalys;
    w.isleLevel = level;
    const coat = (c: number, trim: number, head: FolkStyle["head"], hair: number = INK.slate): FolkStyle => ({ coat: c, trim, head, hair, prop: 'none' });
    w.figures = [
      { kind: 'folk', id: 'binder1', x: 49, style: ASH_GREY, name: '', flip: true },
      { kind: 'folk', id: 'binder2', x: 61, style: { ...ASH_GREY, head: 'hood' }, name: '' },
      // The line, up the path to the Kiln. Some of them have started to go.
      { kind: 'folk', id: 'line', x: 98, style: coat(INK.sage, INK.dust, 'cap'), name: '', thin: 0.35 },
      { kind: 'folk', id: 'man', x: 108, style: coat(INK.teal, INK.bone, 'bare', INK.dust), name: '', thin: 0.5 },
      { kind: 'folk', id: 'woman', x: 117, style: coat(INK.plum, INK.rose, 'shawl', INK.brass), name: '', thin: 0.7 },
      { kind: 'folk', id: 'slate', x: 128, style: { ...ASH_GREY, prop: 'shade' }, name: '', flip: true },
      { kind: 'folk', id: 'line', x: 140, style: coat(INK.brass, INK.bone, 'bun', INK.slate), name: '' },
      { kind: 'folk', id: 'cinder', x: 154, style: NAMEBURNT, name: '', flip: true },
      { kind: 'folk', id: 'tamsin', x: 172, style: { coat: INK.plum, trim: INK.gold, head: 'shawl', hair: INK.ember, apron: INK.lilac, prop: 'none' }, name: '', flip: true },
      { kind: 'folk', id: 'line', x: 197, style: coat(INK.slate, INK.dust, 'hood'), name: '', thin: 0.6 },
      { kind: 'folk', id: 'line', x: 204, style: coat(INK.rose, INK.bone, 'bun', INK.ember), name: '', thin: 0.25 },
      { kind: 'folk', id: 'line', x: 215, style: coat(INK.sage, INK.bone, 'cap'), name: '', thin: 0.8 },
    ];
    // The company, up the path behind her.
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    // One of the two skills she lost comes back with the first island, the other with the third (main.ts, syncWorld).
    w.isleGives = been === 0 || been === 2;
    if (withOdalys) w.figures.push({ kind: 'hero', id: 'odalys', key: 'odalys', x: 244 });
    w.figures.push({ kind: 'folk', id: 'hesk', x: withOdalys ? 268 : 246, style: ASH_GREY, name: '', flip: withOdalys });
    audio.music('downs');
    w.quiet = true;
    w.say(undefined, `The Ember Downs are an island now. The standing stones walk down into the sea, and go on standing under it.`);
    w.wait(1.4);
    w.say(undefined, `Ash lies on the water like a skin. The Quiet leaves a black line through it, coming in.`);
    w.say('PELL', `I’ll stand her off. What the sea brings in, they burn. All of it.`, { left: 'sera', right: 'pell' });
    w.wait(1.2);
    w.say(undefined, `Smoke stands over the far end of the island, straight up. There is no wind today, and nowhere to stand downwind.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** What can be looked at and who can be spoken to on the way up the island. */
  private isleTalk(id: string): void {
    if (this.bellStage === 31) return this.afterTalk(id);
    const o = !this.odalysAway;
    const again = this.flags.has(`isle:${id}`);
    this.flags.add(`isle:${id}`);
    if (id === 'boat') {
      this.say(undefined, `Pell, a boat’s length out, with the pole across his knees. He is not looking at the island.`);
      if (!again) this.say('PELL', `Take your time, child. It’s slack water. She’ll sit.`, { left: 'sera', right: 'pell' });
    } else if (id === 'tide') {
      if (again) return this.say(undefined, `They do not look up. There is another one coming in.`);
      this.say(undefined, `The tideline. Two Ashbinders are lifting the drowned out of the shallows onto a hurdle, gently, on the count of three.`);
      this.say(undefined, `One goes through a man’s pockets for anything with his name on it. She finds a ferry ticket, reads it twice, and keeps it.`);
    } else if (id === 'newstones') {
      this.say(undefined, `New stones, hip-high, cut since the Flood. They stand as close together as people at a market.`);
      if (!again) this.say(undefined, `The ash on them is still soft. Sera reads four names. She doesn’t know any of them. Somebody did.`);
    } else if (id === 'mother') {
      this.say(undefined, `The third stone from where the gate was. MERRIN FENN, pressed by a daughter’s thumb, with twenty years of rain on it and every letter there.`);
      if (this.heskStone === 'taken') this.say(undefined, `Odalys’s wrappings are at the foot of it, in their coil.`);
      else if (o) this.say(undefined, `Someone has cleaned the ash out of the letters this morning, with a fingernail. It is how you leave a thing you won’t be back to.`);
      else this.say(undefined, `The ash has filled the letters nearly level. Nobody has cleaned them since the water.`);
    } else if (id === 'man') {
      if (again) return this.say('A MAN IN THE LINE', `Not you, then. No. I asked you.`);
      this.say('A MAN IN THE LINE', `Do you know me? I ask everyone off the boats. Somebody might.`);
      this.say('SERA', `No. I’m sorry.`, { left: 'sera', exprL: 'sad' });
      this.wait(1);
      this.say('A MAN IN THE LINE', `No. Well. Then the stone can have it. I’m not using it.`);
    } else if (id === 'binder') {
      if (again) return this.say('ASHBINDER', `Kiln-mother’s orders. She says it’s a kindness. She says it every morning, to hear it.`);
      this.say('SERA', `That woman’s alive.`, { left: 'sera' });
      this.say('ASHBINDER', `She’s going. Tomorrow she won’t be anyone. Tonight she can still be a name on a stone. Which would you want?`);
      this.wait(1.4);
      this.say('ASHBINDER', `You’re thin yourself, lamp. I can see the path through your hand.`);
      this.say('ASHBINDER', `The line starts back there.`);
    } else if (id === 'cinder') {
      if (again) return this.say('CINDER', `Ama. Ama. No. It’s gone again. Go on up.`, { left: 'sera', right: 'cinder' });
      this.say(undefined, `A woman sits out of the line with her back to a stone and one hand open on her knee. Charcoal to the wrist. The line goes round her.`);
      this.say('CINDER', `They won’t take me. I went up twice. There’s nothing on me to press.`, { left: 'sera', right: 'cinder' });
      this.say('CINDER', `Somebody wrote one here once. It was gone by morning. I remember that it was. Not what.`, { left: 'sera', right: 'cinder' });
      this.wait(1.4);
      this.say('SERA', o ? `Ama Fenn. Odalys gave you half of hers.` : `Ama. Linnet wrote it, in the hand she kept for the Registry.`, { left: 'sera', right: 'cinder' });
      this.say('CINDER', `Ama.`, { left: 'sera', right: 'cinder', exprR: 'smile' });
      this.wait(1.6);
      this.say('CINDER', `Say it again tomorrow. I won’t have it by then.`, { left: 'sera', right: 'cinder' });
      this.say(undefined, `Sera says it again now, in case of tomorrow. Then she goes on up.`);
      this.act(() => {
        this.flags.add('side:cinder');
      });
    } else if (id === 'tamsin') {
      if (!again) {
        this.say(undefined, `Tamsin Quill, on a crate of stoppered jars, a little way off the path. There is no boat she could have come in.`);
        this.say('TAMSIN QUILL', `Don’t ask how. I don’t ask you.`, { left: 'sera', right: 'tamsin', exprR: 'smile' });
        this.say('TAMSIN QUILL', `They wanted my ledger for the Kiln. Every name I ever bought, with the price beside it. I said those aren’t mine to keep, and they are certainly not theirs.`, { left: 'sera', right: 'tamsin' });
        this.say('TAMSIN QUILL', `There’s one in here I shouldn’t have sold. I’ve been through it four times since the water and I can’t find which. I used to know it without looking.`, { left: 'sera', right: 'tamsin', exprR: 'sad' });
      }
      this.act(() => {
        this.flags.add('side:tamsin');
        this.request = 'shop';
      });
    }
  }

  /** The line, the smoke, and the edge: what happens as Sera goes up the island. */
  private isleBeats(): void {
    if (this.bellStage === 31) return this.afterBeats();
    const cx = this.x + 7;
    if (!this.flags.has('line') && cx > 100) {
      this.flags.add('line');
      this.say(undefined, `A line of people on the path, all the way up to the Kiln. Some of them are hard to look at. The stones show through.`);
      this.say('ASHBINDER', `Name?`);
      this.say(undefined, `The woman nearest opens her mouth. She looks at her hands, as if it might be written there.`);
      this.say('ASHBINDER', `Close enough. Go up.`);
      return;
    }
    if (!this.flags.has('smoke') && cx > 184) {
      this.say(undefined, `The smoke off the Kiln comes down across the path, against no wind at all. There are words in it.`);
      this.act(() => {
        this.fight = { foes: ['smokewife', 'embercrow'], sea: true, lead: 'Smokewives: the Kiln’s smoke, carrying last words. There are a great many last words now.', level: this.isleLevel };
      });
      return;
    }
    if (this.flags.has('smoke') && !this.flags.has('edge') && cx > 226) {
      this.flags.add('edge');
      this.theEdge();
    }
  }

  /** At the Great Kiln's mouth. */
  private theEdge(): void {
    const o = !this.odalysAway;
    this.act(() => {
      this.quiet = true;
      audio.music(null);
    });
    this.say(undefined, `The Great Kiln fills the stone circle. It has been fed until the brick split, and the fire stands in the cracks.`);
    if (!o) {
      this.say(undefined, `Hesk is at the mouth with her sleeve rolled to the shoulder. She has put herself at the front of her own line.`);
      this.say('HESK', `Vell’s lamp. Where’s my sister?`, { left: 'sera', right: 'hesk' });
      this.say(undefined, `Sera holds out the wrappings. She has carried them since the river.`);
      this.wait(1.6);
      this.say(undefined, `Hesk looks at them for a long time. She does not take them.`);
      this.say('HESK', `Then there’s no one to ask.`, { left: 'sera', right: 'hesk', exprR: 'sad' });
      this.say('HESK', `You wait to be asked. I taught her that. Then the water came, and I stopped waiting.`, { left: 'sera', right: 'hesk' });
      this.say('HESK', `My name’s going. The front of it first. So I’ll take it, the way I took the rest.`, { left: 'sera', right: 'hesk' });
      this.wait(1.2);
      this.say(undefined, `She says her name into the Kiln’s mouth. What is left of it.`);
      this.say(undefined, `The Kiln has been fed on names for two hundred years. It knows one when it hears one.`);
      this.wait(1);
      this.act(() => audio.scene('kilnStands'));
      this.say(undefined, `The brick stands up.`);
      this.act(() => {
        this.quiet = false;
        this.kilnUp = true;
        this.fight = { foes: ['overfedkiln'], boss: 'overfedkiln', sea: true, level: this.isleLevel, lead: 'The Great Kiln stands up out of its own fire. It shouts the last name it ate.' };
      });
      return;
    }
    this.say(undefined, `Odalys is at the mouth with her back to the path. She is unwinding the wrappings from her arm and laying them down in a coil, the way you would for someone else.`);
    this.say(undefined, `The blank skin goes past her shoulder now. It is covered in names, coming up like bruises, in her own hand.`);
    this.say('SERA', `Odalys.`, { left: 'sera', right: 'odalys' });
    this.wait(1.6);
    this.say(undefined, `She doesn’t turn round.`);
    this.say('ODALYS', `Forty-one since the water. I pressed every one of them. Then they came up on me anyway.`, { left: 'sera', right: 'odalys', exprR: 'sad' });
    this.say('ODALYS', `None of them asked. Hesk says they would have, if they could. Hesk says a great deal.`, { left: 'sera', right: 'odalys' });
    this.say(undefined, `The small stone she prised out of this ring before the winter is back in its gap, with her name on it since the day she was born.`);
    this.say('ODALYS', `I’ve still got mine. I checked this morning. The stone’s back where it goes. It only wants the rest of me.`, { left: 'sera', right: 'odalys', exprR: 'sad' });
    this.queue.push({
      kind: 'choice',
      text: 'What Sera says.',
      options: ['“There’s no wind.”', this.followers.some((f) => f.key === 'ilm') ? '“Ilm’s got his name back.”' : '“I’ve lost his name.”', 'Nothing. Pick up the wrappings.'],
      on: (i) => {
        this.flags.add(`kiln:${['downwind', 'ilm', 'wrappings'][i]}`);
        if (i === 0) {
          this.say('SERA', `There’s no wind. I looked for somewhere to stand downwind of you, and there isn’t one.`, { left: 'sera', right: 'odalys' });
          this.wait(1.2);
          this.say(undefined, `Odalys’s hands stop.`);
          this.say('ODALYS', `You were never downwind. I only said it so you’d stay close.`, { left: 'sera', right: 'odalys', exprR: 'sad' });
        } else if (i === 1 && this.followers.some((f) => f.key === 'ilm')) {
          this.say('SERA', `Ilm is behind me on the path. He was a book and some frost, and he had got as far as the letter I. We told him the rest.`, { left: 'sera', right: 'odalys' });
          this.wait(1.6);
          this.say('ODALYS', `Then it can be done.`, { left: 'sera', right: 'odalys', exprR: 'sad' });
          this.say(undefined, `She looks at her arm.`);
        } else if (i === 1) {
          this.say('SERA', `There was someone who read. I’ve got one letter of him. You’d know the rest.`, { left: 'sera', exprL: 'sad', right: 'odalys' });
          this.say(undefined, `Odalys turns round with her mouth open to say it.`);
          this.wait(1.6);
          this.say('ODALYS', `I had it this morning. I had it next to mine.`, { left: 'sera', right: 'odalys', exprR: 'sad' });
          this.say(undefined, `She looks at her arm, where it isn’t.`);
        } else {
          this.say(undefined, `Sera picks the wrappings up off the ground and holds them out, the way you hand someone their coat.`);
          this.say('ODALYS', `Don’t. I folded those.`, { left: 'sera', right: 'odalys' });
          this.wait(1.2);
          this.say(undefined, `She takes them anyway. She doesn’t put them on.`);
        }
        this.say('HESK', `Leave her be, lamp. She came home. I said she would.`, { left: 'odalys', right: 'hesk' });
        this.say('ODALYS', `I didn’t come home. I ran out of other places.`, { left: 'odalys', right: 'hesk' });
        this.say('HESK', `I’ve pressed more names than anyone living. Ask them. Ask any of them who I`, { left: 'odalys', right: 'hesk' });
        this.wait(1.4);
        this.say(undefined, `She stops. She looks into the fire for the rest of it.`);
        this.say(undefined, `That was nearly a name, and the Kiln heard it. It has been fed on names for two hundred years, and on forty-one this month.`);
        this.wait(1);
        this.act(() => audio.scene('kilnStands'));
        this.say(undefined, `The brick stands up.`);
        this.say('ODALYS', `Don’t let me burn it. Everything I’ve got feeds it.`, { left: 'sera', right: 'odalys' });
        this.act(() => {
          // She is with Sera from here: main.ts takes the flag and puts her in the company.
          this.flags.add('found:odalys');
          this.figures = this.figures.filter((f) => f.id !== 'odalys');
          this.join('odalys');
          this.placeCompany(this.x, 1);
          this.quiet = false;
          this.kilnUp = true;
          // Odalys is beside Sera, but everything she has feeds it: she counts for half here.
          this.fight = { foes: ['overfedkiln'], boss: 'overfedkiln', sea: true, company: this.followers.length + 0.5, level: this.isleLevel, lead: 'The Great Kiln stands up out of its own fire. It shouts the last name it ate.' };
        });
      },
    });
  }

  private isleAfterFight(): void {
    if (this.bellStage === 31) return this.afterAfterFight();
    const o = !this.odalysAway;
    if (!this.flags.has('smoke')) {
      this.flags.add('smoke');
      this.say(undefined, `The smoke lifts and goes back up. The last thing in it was someone asking if the kettle was off.`);
      return;
    }
    if (!this.flags.has('kiln')) {
      this.flags.add('kiln');
      this.kilnOut = true;
      this.kilnUp = false;
      this.placeCompany(206, 1);
      const hk = this.figures.find((f) => f.id === 'hesk');
      if (hk && o) {
        hk.x = 252;
        hk.flip = true;
      }
      this.quiet = true;
      audio.music(null);
      this.say(undefined, `The Great Kiln lies in a drift of letters. The fire in it is out. Nobody living has seen it out.`);
      this.wait(1.6);
      this.say(undefined, `Nobody in the line moves. Then the man at the front sits down on the path.`);
      if (!o) {
        this.act(() => {
          this.heskStone = 'taken';
          const h = this.figures.find((f) => f.id === 'hesk');
          if (h) {
            h.x = 248;
            h.flip = true;
          }
          this.placeCompany(206, 1);
        });
        this.say(undefined, `Hesk is on her knees at a stone, pressing with a brand that has gone cold. She does it by feel.`);
        this.wait(1.4);
        this.say(undefined, `HESK FENN. The last N leans. She took it. Nobody gave it.`);
        this.say('HESK', `Read it to me.`, { left: 'sera', right: 'hesk' });
        this.say('SERA', `Hesk Fenn.`, { left: 'sera', right: 'hesk' });
        this.wait(1.4);
        this.say('HESK', `Is that right? I’ll have to take your word.`, { left: 'sera', right: 'hesk', exprR: 'sad' });
        this.say(undefined, `Sera lays Odalys’s wrappings at the foot of the third stone from the gate, under MERRIN FENN, where there was room.`);
        this.wait(1.6);
        this.say(undefined, `She knows the island again: the gate, the third stone, who stood downwind of whom. ${this.isleGives ? 'One of the things her hands had lost is back in them. ' : ''}The lantern takes a little more oil.`);
        this.isleEnd();
        return;
      }
      this.say('HESK', `Sister.`, { left: 'odalys', right: 'hesk' });
      this.say('HESK', `I’ve had my name on my tongue since the water, and every morning there’s less. Fenn, I’ve got. The front is going.`, { left: 'odalys', right: 'hesk', exprR: 'sad' });
      this.say('HESK', `I never pressed mine. I was always going to get to it.`, { left: 'odalys', right: 'hesk' });
      this.say('HESK', `I’m not frightened. I want that known.`, { left: 'odalys', right: 'hesk' });
      this.say('HESK', `Burn it into a stone before it goes. You do it. You were always worse at it than me. You’ll take more care.`, { left: 'odalys', right: 'hesk' });
      this.wait(1.2);
      this.say('HESK', `I’m asking.`, { left: 'odalys', right: 'hesk' });
      this.say('ODALYS', `The Kiln’s out.`, { left: 'odalys', exprL: 'sad', right: 'hesk' });
      this.wait(1.2);
      this.say(undefined, `Sera opens the lantern’s door and holds it out.`);
      this.say('HESK', `I tried to put that in the fire once.`, { left: 'sera', right: 'hesk' });
      this.say('SERA', `I remember.`, { left: 'sera', right: 'hesk' });
      this.say(undefined, `Odalys lights the brand at it.`);
      this.act(() => {
        this.fight = { foes: ['hesk2'], boss: 'hesk2', sea: true, asking: true, level: this.isleLevel, lead: 'Hesk Fenn has put the brand down, and is asking. Nothing ends this but her name, and it is Odalys she asked.' };
      });
      return;
    }
    // Her name, said because she asked.
    this.flags.add('asked');
    this.heskStone = 'asked';
    const h = this.figures.find((f) => f.id === 'hesk');
    if (h) {
      h.x = 250;
      h.flip = true;
    }
    this.placeCompany(206, 1);
    this.say(undefined, `HESK FENN, on a stone by the dead Kiln, in a hand that took care.`);
    this.wait(1.6);
    this.say(undefined, `Hesk reads it. Her lips move.`);
    this.say('HESK', `That’s it. That’s the one.`, { left: 'odalys', right: 'hesk', exprR: 'smile' });
    this.wait(1.4);
    this.say(undefined, `She will not have it by winter. The stone will.`);
    this.say('ODALYS', `She asked.`, { left: 'odalys', right: 'sera' });
    this.say('ODALYS', `That’s forty-two, since the water. One of them asked.`, { left: 'odalys', right: 'sera' });
    this.act(() => audio.music('night_odalys', { late: 0.6, over: 3 }));
    this.say(undefined, `The names on Odalys’s arm have stopped coming up. They do not go. She winds the wrappings back on over them.`);
    this.say('HESK', `Go on, then. I can still do the asking. I’ve the voice for it.`, { left: 'odalys', right: 'hesk' });
    this.say(undefined, `Odalys takes the small stone back out of the ring, the one with her own name on it, and puts it in her pack.`);
    this.wait(1.2);
    this.say('ODALYS', `Somebody has to stand downwind of you.`, { left: 'sera', right: 'odalys' });
    this.wait(1.6);
    this.say(undefined, `Odalys Fenn is with Sera again. She brings LAST RITE: a fire that keeps a name only if its owner asks.`);
    this.say(undefined, `${this.isleGives ? 'One of the things Sera’s hands had lost is back in them. ' : ''}The lantern takes a little more oil.`);
    this.isleEnd();
  }

  private isleEnd(): void {
    this.wait(1.2);
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  // ------------------------------------------------------------------ The Kiln Island, afterwards (and its two side stories)

  /** Cinder's Name, as the walk was given it: 0 not begun, 1 the round is set and it is the same day, 2 a night has gone, 3 it holds. */
  private cinderAt = 0;
  /** Tamsin's Ledger: 0 not begun, 1 the line is found (the jar is under Ashby Rood), 2 the jar is up, 3 Sera has the name, 4 closed. */
  private tamsinAt = 0;

  /**
   * The Kiln Island once its chapter is done: the Kiln out, Hesk asking, the line sat down. Cinder's people have
   * made their fire among the new stones, and Tamsin is on her crate with the ledger.
   */
  static kilnAfter(odalys: boolean, company: HeroKey[], level: number, cinder: number, tamsin: number, begun: string[]): Walk {
    const w = new Walk('bell');
    w.street = 'kilnisle';
    w.light = cinder === 2 ? 'dawn' : 'day';
    w.x = 31;
    w.facing = 1;
    w.named = true;
    // The morning she comes back to see whether it held, the lantern stays in the boat: that is the test.
    w.lantern = cinder !== 2;
    for (const f of ['aubel', 'dace', 'line', 'smoke', 'kiln', ...begun]) w.flags.add(f);
    w.bellStage = 31;
    w.peal = 0;
    w.vesperaX = -99;
    w.odalysAway = !odalys;
    w.isleLevel = level;
    w.kilnOut = true;
    w.heskStone = odalys ? 'asked' : 'taken';
    w.cinderAt = cinder;
    w.tamsinAt = tamsin;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    const coat = (c: number, trim: number, head: FolkStyle['head'], hair: number = INK.slate): FolkStyle => ({ coat: c, trim, head, hair, prop: 'none' });
    const camp = w.flags.has('cinder:camp');
    w.figures = [
      { kind: 'folk', id: 'binder1', x: 49, style: ASH_GREY, name: '', flip: true },
      { kind: 'folk', id: 'binder2', x: 61, style: { ...ASH_GREY, head: 'hood' }, name: '' },
      // Cinder's people, at a fire among the new stones, where nobody else will sit.
      { kind: 'fire', x: 122 },
      { kind: 'folk', id: 'r1', x: 100, style: NAMEBURNT, name: '' },
      { kind: 'folk', id: 'r2', x: 110, style: { ...NAMEBURNT, head: 'cap' }, name: '' },
      { kind: 'folk', id: 'r3', x: 130, style: { ...NAMEBURNT, head: 'hood' }, name: '', flip: true },
      { kind: 'folk', id: 'r4', x: 140, style: { ...NAMEBURNT, head: 'bun' }, name: '', flip: true },
      { kind: 'folk', id: 'cinder', x: camp ? 119 : 154, style: { ...NAMEBURNT, trim: INK.gold }, name: '', flip: true },
      { kind: 'folk', id: 'tamsin', x: 172, style: { coat: INK.plum, trim: INK.gold, head: 'shawl', hair: INK.ember, apron: INK.lilac, prop: 'none' }, name: '', flip: true },
      // The line has sat down: the ones who were going, about the path in ones and twos.
      { kind: 'folk', id: 'sat', x: 197, style: coat(INK.slate, INK.dust, 'hood'), name: '', thin: 0.6 },
      { kind: 'folk', id: 'sat', x: 221, style: coat(INK.sage, INK.bone, 'cap'), name: '', thin: 0.8, flip: true },
      { kind: 'folk', id: 'hesk', x: 250, style: { ...ASH_GREY, prop: 'shade' }, name: '', flip: true },
    ];
    // Nobody is being burned here now. And on the morning, nothing at all, until it is known.
    audio.music(cinder === 2 ? null : 'downs_cold');
    if (cinder === 2) {
      w.quiet = true;
      w.say(undefined, `Morning on the Kiln Island. The Quiet comes in on a flat sea, and Sera leaves the lantern in the boat.`);
      w.say('PELL', `I’ll mind it. Go and see.`, { left: 'sera', right: 'pell' });
      w.act(() => {
        w.quiet = false;
      });
    } else w.say(undefined, `The Kiln Island. No smoke over it. The line has sat down about the path, in ones and twos, like people after a bell that did not ring.`);
    return w;
  }

  /** The Kiln Island afterwards: who is there to be spoken to. */
  private afterTalk(id: string): void {
    const o = !this.odalysAway;
    const again = this.flags.has(`isle2:${id}`);
    this.flags.add(`isle2:${id}`);
    if (id === 'boat') {
      this.say(undefined, `Pell brings the Quiet in against the stones and holds her there with the pole.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'tide') this.say(undefined, `They are still lifting the drowned out of the shallows. The ones who are only fading they sit down by the path under a blanket, and ask.`);
    else if (id === 'newstones') this.say(undefined, `The new stones. No more have been cut since the Kiln went out. The Nameburnt have made their fire in among them, where nobody else will sit.`);
    else if (id === 'mother') {
      this.say(undefined, `The third stone from where the gate was. MERRIN FENN.`);
      if (!o) this.say(undefined, `Odalys’s wrappings are at the foot of it, in their coil. Somebody has weighted them with a pebble.`);
      else if (this.flags.has('odalys')) this.say('ODALYS', `I’ll be back to clean it out. Tell her that, if I forget to.`, { left: 'odalys', right: 'sera' });
    } else if (id === 'hesk') {
      if (o) {
        this.say('HESK', again ? `Yes or nothing. I can wait.` : `I ask them now. Do you want it kept? Yes, or nothing. I can tell the difference. I always could. I didn’t stop to look.`, { left: 'sera', right: 'hesk' });
        if (!again && this.flags.has('odalys')) {
          this.say('HESK', `Read me mine, sister.`, { left: 'odalys', right: 'hesk' });
          this.say('ODALYS', `Hesk Fenn.`, { left: 'odalys', right: 'hesk' });
          this.say('HESK', `That’s the one.`, { left: 'odalys', right: 'hesk', exprR: 'smile' });
        }
      } else {
        this.say('HESK', `Read it to me.`, { left: 'sera', right: 'hesk' });
        this.say('SERA', `Hesk Fenn.`, { left: 'sera', right: 'hesk' });
        this.say('HESK', `Is that right? I’ll have to take your word.`, { left: 'sera', right: 'hesk', exprR: 'sad' });
      }
    } else if (id === 'plant') {
      const last = this.flags.has('seed:shoal') && this.flags.has('seed:toll');
      this.say(undefined, `Wren kneels in the ash by the path and makes a hole with one glass finger.`);
      if (this.flags.has('odalys')) {
        this.say('ODALYS', `Glass, in ash. It won’t take.`, { left: 'odalys', right: 'wren' });
        this.say('WREN', `Ash is what glass is made of.`, { left: 'odalys', right: 'wren', exprR: 'smile' });
      } else this.say('WREN', `Ash is what glass is made of. It’ll know where it is.`, { left: 'wren' });
      this.act(() => {
        this.flags.add('seed:kiln');
      });
      this.say(undefined, `It stands up in the grey with its two leaves. Some of the people sitting about the path turn round to look at something that is not going.`);
      if (last) this.seedsDone();
    } else if (id === 'cinder' || id === 'ama') this.cinderTalk();
    else if (id === 'r1' || id === 'r2' || id === 'r3' || id === 'r4') this.raiderTalk(id);
    else if (id === 'tamsin') this.tamsinTalk();
  }

  /** Glass Seedlings: the third of three is in. */
  private seedsDone(): void {
    this.say(undefined, `That is the last of the three.`);
    this.say('WREN', `There’ll be a glass tree on each of them by the time anyone comes to look. Trees are slow. I told them that’s all right.`, { left: 'wren', right: 'sera' });
    this.act(() => {
      this.flags.add('seed:done');
    });
  }

  /** Cinder's Name: a name that holds because everyone she lives with says it, every day. */
  private cinderTalk(): void {
    const o = this.flags.has('odalys');
    if (this.flags.has('cinder:held')) return this.say('AMA', `Ama. Yes. Still. The one who counts got to me before the gulls did.`, { left: 'sera', right: 'cinder', exprR: 'smile' });
    if (this.flags.has('cinder:round')) {
      this.say('CINDER', this.cinderAt === 2 ? `Go on up to the fire. I’m not going to tell you what they said.` : `Still the same day. They’ve still got it, with you standing here. That proves nothing.`, { left: 'sera', right: 'cinder' });
      if (this.cinderAt !== 2) this.say(undefined, `There is no knowing until the lamp has been away a night.`);
      return;
    }
    if (this.flags.has('cinder:camp')) return this.say('CINDER', this.flags.has('cinder:fought') ? `Talk to them. Each of them does one thing every day, and none of them knows why.` : `Go on up to the fire. Mind the first part.`, { left: 'sera', right: 'cinder' });
    this.say(undefined, `Cinder is where she was, with her hand open on her knee.`);
    this.say('CINDER', `You’re the one with the lamp. You said something to me.`, { left: 'sera', right: 'cinder' });
    this.say('SERA', `Ama.`, { left: 'sera', right: 'cinder' });
    this.say('CINDER', `Ama.`, { left: 'sera', right: 'cinder', exprR: 'smile' });
    this.wait(1.4);
    this.say('CINDER', `It stays while you’re standing there. It’s the lamp. We can keep hold of each other near a lamp. Away from it I’m whoever is nearest the pot.`, { left: 'sera', right: 'cinder' });
    if (o) this.say('ODALYS', `I wrote it on your hand. I’ve never written one slower. It was dust by morning.`, { left: 'odalys', exprL: 'sad', right: 'cinder' });
    this.say('CINDER', `Come up to the fire. Mind the first part. They won’t know you, and they’ll want what you’re carrying.`, { left: 'sera', right: 'cinder' });
    this.act(() => {
      this.flags.add('side:cinder');
      this.flags.add('cinder:camp');
      const c = this.figures.find((f) => f.id === 'cinder');
      if (c) c.x = 119;
    });
  }

  /** The four at the fire, and the one thing each of them still does every day. */
  private raiderTalk(id: string): void {
    const WHO: Record<string, string> = { r1: 'THE ONE WHO STIRS', r2: 'THE ONE WHO COUNTS', r3: 'THE ONE WITH THE KNOTS', r4: 'THE ONE WHO HUMS' };
    const who = WHO[id];
    if (!this.flags.has('cinder:fought')) return this.say(undefined, `One of the Nameburnt, at the fire, looking at the lantern and not at Sera.`);
    if (this.flags.has('cinder:held')) return this.say(who, `Ama.`);
    if (this.flags.has(`cinder:${id}`)) return this.say(who, id === 'r2' ? `Four. Ama.` : `Ama.`);
    if (id === 'r1') {
      this.say(undefined, `He stirs the pot. He has stirred it every morning since the Downs, and could not tell you who it is for.`);
      this.say('SERA', `When you stir it, say Ama. To her. That’s all.`, { left: 'sera' });
      this.say(who, `Ama, while I stir. I can do a thing while I do a thing.`);
    } else if (id === 'r2') {
      this.say(who, `Four of us. It’s always four, and I always count.`);
      this.say('SERA', `Count her last. When you get to her, say Ama.`, { left: 'sera' });
      this.say(who, `Three. Four. Ama. Yes.`);
    } else if (id === 'r3') {
      this.say(undefined, `She goes down to the boats at dusk and puts her thumb on every knot. She does not remember tying them.`);
      this.say('SERA', `Tie one for her. When your thumb finds it, say Ama.`, { left: 'sera' });
      this.say(who, `I’ll tie it now. I’d forget, after.`);
    } else {
      this.say(undefined, `Two notes, every evening, under her breath. She does not know the rest of the song. There may not be any.`);
      this.say('SERA', `Put a word to it. It’s two notes. A, ma.`, { left: 'sera' });
      this.act(() => audio.scene('twoNotes'));
      this.say(undefined, `She hums it. It fits.`);
    }
    this.act(() => {
      this.flags.add(`cinder:${id}`);
      if (!['r1', 'r2', 'r3', 'r4'].every((r) => this.flags.has(`cinder:${r}`))) return;
      this.wait(1.2);
      this.act(() => audio.scene('fourMornings'));
      this.say(undefined, `Round the fire, in the lamp’s light, they try it. Ama. Three, four, Ama. A thumb on a knot. Two notes.`);
      this.say('CINDER', `That’s the lamp.`, { left: 'sera', right: 'cinder' });
      this.say('SERA', `Yes. It won’t last past me.`, { left: 'sera', right: 'cinder' });
      this.say('SERA', `In Vell we lit the lamps in the same order every night. Nobody remembered why. You lit the next one because you’d lit the last.`, { left: 'sera', right: 'cinder' });
      this.say('CINDER', `And when you’ve gone?`, { left: 'sera', right: 'cinder' });
      this.say('SERA', `Then it’s only what they do.`, { left: 'sera', right: 'cinder' });
      this.say(undefined, `There is no knowing until the lamp has been away a night. Come back when it has.`);
      this.act(() => {
        this.flags.add('cinder:round');
      });
    });
  }

  /** Tamsin's Ledger: the one name she sold and cannot read. */
  private tamsinTalk(): void {
    const shop = (): void => {
      this.act(() => {
        this.request = 'shop';
      });
    };
    if (this.flags.has('tamsin:done')) {
      this.say('SERA', `Posy.`, { left: 'sera', right: 'tamsin' });
      this.say('TAMSIN QUILL', `Thank you.`, { left: 'sera', right: 'tamsin', exprR: 'smile' });
      return shop();
    }
    if (this.tamsinAt >= 3) {
      this.say('SERA', `Posy.`, { left: 'sera', right: 'tamsin' });
      this.wait(2);
      this.say('TAMSIN QUILL', `That isn’t her name. Her name was Rosalind Quill, and it’s in the Registry, under the sea with the rest. Posy’s what I called her.`, { left: 'sera', right: 'tamsin', exprR: 'sad' });
      this.say('TAMSIN QUILL', `I sold the one that hurt.`, { left: 'sera', right: 'tamsin', exprR: 'sad' });
      this.wait(1.6);
      this.say('TAMSIN QUILL', `Say it again.`, { left: 'sera', right: 'tamsin' });
      this.say('SERA', `Posy.`, { left: 'sera', right: 'tamsin' });
      this.wait(1.4);
      this.say('TAMSIN QUILL', this.flags.has('cinder:held') ? `It won’t stay. I sold the place it stays. The burnt ones have it right: daily, like bread. You’d have to come by and say it.` : `It won’t stay. I sold the place it stays. You’d have to come by and say it.`, { left: 'sera', right: 'tamsin' });
      this.act(() => audio.scene('griefPoured'));
      this.say(undefined, `She takes the grey jar off the top of the crate, the one with GRIEF on its label, pulls the stopper, and pours it out into the ash. Nothing that can be seen comes out. Several people on the path look up.`);
      this.wait(2.6);
      this.say('TAMSIN QUILL', `I’m out of that line. Don’t ask me for it. Everything else, prices are firm.`, { left: 'sera', right: 'tamsin', exprR: 'smile' });
      this.say(undefined, `Tamsin’s ledger is closed. She has put out what she was keeping back for a better customer.`);
      this.act(() => {
        this.flags.add('tamsin:done');
      });
      return;
    }
    if (this.flags.has('tamsin:ledger')) {
      this.say('TAMSIN QUILL', this.tamsinAt === 2 ? `That’s my jar. And a ferry ticket. So she paid her fare with it. Then it’s on the Tollhouse wall with every other fare on this river, and I can’t read it there either.` : `Ashby Rood. North and west of here, under forty feet of water. A ferryman’s widow. I’m still asking.`, { left: 'sera', right: 'tamsin' });
      return shop();
    }
    this.say('TAMSIN QUILL', `Found the one I shouldn’t have sold. I crossed off every line I could read.`, { left: 'sera', right: 'tamsin' });
    this.say('TAMSIN QUILL', `One line left. “One girl’s name, eight winters old, hardly used.” Nothing in the name column. I sold it so well I can’t read my own hand.`, { left: 'sera', right: 'tamsin' });
    this.say('TAMSIN QUILL', `It was my daughter’s. I sold it the winter she died, to stop it hurting, and it stopped. That’s the trade. I’ve done it for half the river.`, { left: 'sera', right: 'tamsin', exprR: 'sad' });
    this.say('TAMSIN QUILL', `Sold on at Ashby Rood, to a ferryman’s widow, for bad nights. Ashby Rood is under forty feet of water, and I don’t swim.`, { left: 'sera', right: 'tamsin' });
    this.say('SERA', `I’ve a rope and a lamp.`, { left: 'sera', right: 'tamsin' });
    this.say('TAMSIN QUILL', `I’m not asking.`, { left: 'sera', right: 'tamsin' });
    this.wait(1.6);
    this.say('TAMSIN QUILL', `I’m asking.`, { left: 'sera', right: 'tamsin', exprR: 'sad' });
    this.act(() => {
      this.flags.add('side:tamsin');
      this.flags.add('tamsin:ledger');
    });
  }

  /** Afterwards: the Nameburnt's first look at the lantern, and the morning that shows whether the name held. */
  private afterBeats(): void {
    const cx = this.x + 7;
    if (this.flags.has('cinder:camp') && !this.flags.has('cinder:fought') && cx > 96 && cx < 146) {
      this.say(undefined, `The Nameburnt get up from their fire among the new stones. They look at the lantern, and then at Sera, the way you look at a full plate.`);
      this.act(() => {
        this.fight = { foes: ['nameburnt', 'nameburnt'], sea: true, lead: 'The Nameburnt, who raid for names to feel like someone. They do not know her, and they want what she is carrying.', level: this.isleLevel };
      });
      return;
    }
    if (this.cinderAt === 2 && !this.flags.has('cinder:held') && cx > 96) {
      this.flags.add('cinder:held');
      const o = this.flags.has('odalys');
      this.act(() => audio.scene('fourMornings', 1));
      this.say(undefined, `The one who stirs is stirring. He does not look up.`);
      this.say('THE ONE WHO STIRS', `Ama.`);
      this.say('THE ONE WHO COUNTS', `Three. Four. Ama.`);
      this.act(() => audio.scene('fourMornings', 2));
      this.say(undefined, `The one with the knots has her thumb on a knot.`);
      this.say('THE ONE WITH THE KNOTS', `Ama.`);
      this.act(() => audio.scene('twoNotes', 1));
      this.say(undefined, `Two notes, from under a blanket.`);
      this.wait(1.6);
      this.act(() => {
        this.leanTo(1);
        audio.music('ama', { over: 4 });
      });
      this.say('AMA', `They said it before I was awake.`, { left: 'sera', right: 'cinder' });
      this.say('AMA', `I don’t know one of them. They don’t know me. They know what to call me.`, { left: 'sera', right: 'cinder', exprR: 'smile' });
      if (o) {
        this.say('ODALYS', `No ash, no ink. A pot, and a bit of knotted rope.`, { left: 'odalys', right: 'cinder' });
        this.say('ODALYS', `Every day, though. I’d not last a week.`, { left: 'odalys', right: 'cinder' });
      } else this.say('SERA', `It isn’t kept anywhere. It’s only said.`, { left: 'sera', right: 'cinder' });
      this.wait(1.2);
      this.say('AMA', `When the lamp goes up against whatever that is in the sea, we’ll come. We fight better near it. We know who we’re standing next to.`, { left: 'sera', right: 'cinder' });
      this.say(undefined, `Cinder’s name holds. It is Ama, as long as four people go on with their mornings.`);
    }
  }

  private afterAfterFight(): void {
    this.flags.add('cinder:fought');
    this.say('CINDER', `That’s enough. She’s with the lamp. Sit down.`, { left: 'sera', right: 'cinder' });
    this.say(undefined, `They sit. In the lantern’s light they look at each other, and one of them laughs, as if he had just been told who everyone was.`);
  }

  // ------------------------------------------------------------------ Chapter 17: The Drowned Registry

  /** Ilm took the offer under the Ever-Bell (Chapter 14): he is not here. */
  private regIlmGone = false;
  /** A follower who stays where they are for the length of a scene (Ilm, where he was given back). */
  private stay: HeroKey | null = null;
  /** Ilm gathering out of frost and wet paper: null when he is not, -1 as it begins, then the time it began. */
  private regGatherAt: number | null = null;
  /** Which of Sera's memories of Ilm the player can give: the night on the water, and what he said under the Bell. */
  private regNights = { water: false, bell: false };

  /**
   * Chapter 17: sunken Quire. Under the Registry's glass roof there is still a hall of air; Ilm is a voice, a book
   * and a scatter of frost, reading floating ledgers. Below, in the Stacks, Linnet is copying for what Ottilie became.
   * Played over two dives: the name Ottilie wants is on the Tollhouse wall, and has to be fetched.
   */
  static drowned(company: HeroKey[], level: number, ilmGone: boolean, nights: { water: boolean; bell: boolean }, begun: string[]): Walk {
    const w = new Walk('bell');
    w.light = 'night';
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', ...begun]) w.flags.add(f);
    w.bellStage = 40;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    w.regIlmGone = ilmGone;
    w.regNights = nights;
    // Ilm already given back on an earlier dive: nobody is reading aloud in the hall any more.
    if (w.flags.has('reg:ilm')) w.flags.add('voice');
    for (const k of company) w.join(k);
    audio.music(null);
    if (w.flags.has('reg:linnet')) {
      // The second dive: straight down to the Stacks, with the page.
      w.street = 'stacks';
      w.x = 96;
      w.placeCompany(w.x, 1);
      w.figures = [{ kind: 'hero', id: 'linnet', key: 'linnet', x: 124, flip: true }];
      w.flags.add('stacks');
      w.quiet = true;
      w.say(undefined, `Down the rope again, through the hall and down the stair. The pen is still going at the far end of the Stacks.`);
      if (w.flags.has('reg:benedek')) {
        w.say(undefined, `Linnet looks at the sheet for a long time. Salt, in no hand.`);
        w.say('LINNET', `Four months. It says four months. She never gave me that part to write. (I thought she’d forgotten it.)`, { left: 'sera', right: 'linnet', exprR: 'sad' });
        w.wait(1.4);
        w.act(() => {
          w.penStill = true;
          audio.scene('penStops');
        });
        w.say(undefined, `At the far end of the Stacks, the pen stops.`);
      } else w.say('LINNET', `You haven’t got it. (I can tell. You’d be holding it differently.)`, { left: 'sera', right: 'linnet' });
      w.act(() => {
        w.quiet = false;
      });
      return w;
    }
    w.street = 'registry';
    w.x = 14;
    w.placeCompany(w.x, 1);
    w.quiet = true;
    w.say(undefined, `The Registry’s glass roof held. Under it there is still a hall-full of air, and the whole sea leaning on the panes.`);
    w.wait(1.2);
    w.say(undefined, `Sera comes down the rope into water to the knee. Every ledger in Quire is afloat on it, open, turning its own pages.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private regTalk(id: string): void {
    const again = this.flags.has(`reg2:${id}`);
    this.flags.add(`reg2:${id}`);
    if (id === 'd:rope' || id === 'd:up') {
      this.say(undefined, id === 'd:up' ? `The stair up to the hall, and the rope. Pell has the other end.` : `The rope, up through a broken pane to the Quiet. Pell has the other end.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:ledgers') {
      this.say(undefined, `She lifts one out of the water. The ink has not run. Ottilie’s clerks used good ink.`);
      if (!again) this.say(undefined, `“Vey, Orla. Vey, Teague. Vey, Wil.” A household, in a fair hand, entered and ruled off.`);
    } else if (id === 'd:roof') {
      this.say(undefined, `Fish go over the glass where the pigeons used to. A keel crosses, slowly, and comes back: the Quiet, keeping station.`);
    } else if (id === 'd:book') this.theBook();
    else if (id === 'd:stair') {
      if (!this.flags.has('reg:ilm')) return this.say(undefined, `The stair down to the Stacks. Behind her, in the hall, somebody is reading aloud.`);
      this.say(undefined, `The stair down to the Stacks. The water is at the fourth step, and holds there. Below, a pen is going.`);
      this.go('stacks', 20, 1);
    } else if (id === 'd:walls') {
      this.say(undefined, this.flags.has('reg:done') ? `The walls are clean. There is not a letter on them.` : `BENEDIK. BENNEDEC. BENEDECK QUAIR. BENADEK. On every wall, every shelf-end, the risers of the stair. The newest are still running.`);
    } else if (id === 'd:linnet' && this.figures.some((f) => f.id === 'linnet')) {
      this.say('LINNET', this.flags.has('reg:benedek') ? `(She won’t hear it at first. She’ll want to enter us.)` : `The Tollhouse. The back wall, not the paper. Ask Pell. (He’ll say no first.)`, { left: 'sera', right: 'linnet' });
    }
  }

  /** Giving him back: each of the company says one thing they saw him do, into his book, and it holds. */
  private theBook(): void {
    if (this.flags.has('reg:ilm')) return this.say(undefined, this.regIlmGone ? `The shut book, on the water. Sera leaves it where it is.` : `The place where the book hung. There is a little frost on the water there, going.`);
    if (this.regIlmGone) return;
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.act(() => {
      this.quiet = true;
      // A step back from it, so there is room for him.
      this.placeCompany(Math.min(this.x, 126), 1);
    });
    this.say(undefined, `The book’s last page is blank and dry. It is the only dry thing in Quire.`);
    this.say('A VOICE', `If you have an entry, enter it. I can’t witness it. I haven’t the hands.`);
    const opts: Array<[string, string, string]> = [['The houses on the Row', 'row', `On Lampwrights’ Row you read the houses back out of the water, one name at a time, and each one stood up when you said it. You were out of breath, and you didn’t stop.`]];
    if (this.regNights.water) opts.push(['The night on the ferry', 'water', `You read to me on the ferry, the night before the river. “The river kept the lamp, and the lamp kept the river.” You lost a word and went on without it. You were asleep before you stopped.`]);
    if (this.regNights.bell) opts.push(['Under the Ever-Bell', 'bell', `Under the Bell you told me what you said to a girl whose mother was a year dead. You left none of it out. I didn’t know a person could say that about himself and still be standing at the end.`]);
    const rest = (): void => {
      this.say(undefined, `The words stay on the page. The ink is frost.`);
      if (has('odalys')) this.say('ODALYS', `You walked in my smoke a whole winter and never once moved upwind. You said the ash had better manners than most clerks.`, { left: 'odalys' });
      if (has('bryn')) this.say('BRYN', `You ate my stew and said it was the first thing in a year that tasted of where it came from.`, { left: 'bryn' });
      if (has('wren')) this.say('WREN', `You asked me the names of the trees and wrote down every one. Even the ones I made up.`, { left: 'wren' });
      if (has('tollen')) this.act(() => audio.toll('knuckles', 1));
      if (has('tollen')) this.say(undefined, `Tollen rings once: the note he rings at dawn. The book takes that too.`);
      if (this.followers.length) this.say(undefined, `Those stay as well, each in its own hand.`);
      this.wait(1.4);
      this.say(undefined, `Frost comes in to the book from the corners of the hall, like filings to a magnet, and wet pages off the water after it. They make a sleeve, and a shoulder. Then the rest.`);
      this.act(() => {
        this.regGatherAt = -1;
        audio.scene('ilmComes');
        // One phrase of his own, as there comes to be somebody to have it.
        audio.music('ilm');
      });
      this.wait(3.6);
      this.act(() => {
        this.regGatherAt = null;
        this.flags.add('reg:ilm');
        this.flags.add('found:ilm');
        this.join('ilm');
        const me = this.followers[this.followers.length - 1];
        me.w.x = 154;
        me.w.facing = -1;
        this.stay = 'ilm';
      });
      this.wait(1.2);
      this.say('ILM', `Sera.`, { left: 'sera', right: 'ilm' });
      this.say('ILM', `I had got as far as I. It’s a poor name to answer to.`, { left: 'sera', right: 'ilm', exprR: 'sad' });
      this.say('SERA', `Ilm.`, { left: 'sera', right: 'ilm' });
      this.say(undefined, `One syllable. She has the whole of it again.`);
      this.act(() => audio.music(null));
      this.wait(1.2);
      this.say('ILM', `There is someone below, in the Stacks. Copying. I could hear the pen. I did not know whose it was. A good clerk’s, I thought.`, { left: 'sera', right: 'ilm' });
      this.act(() => {
        this.quiet = false;
        this.stay = null;
      });
    };
    if (opts.length === 1) {
      this.say('SERA', opts[0][2], { left: 'sera' });
      this.act(() => {
        this.flags.add(`reg:gave:${opts[0][1]}`);
      });
      rest();
      return;
    }
    this.queue.push({
      kind: 'choice',
      text: 'What Sera enters.',
      options: opts.map((o) => o[0]),
      on: (i) => {
        this.flags.add(`reg:gave:${opts[i][1]}`);
        this.say('SERA', opts[i][2], { left: 'sera' });
        rest();
      },
    });
  }

  private regBeats(): void {
    const cx = this.x + 7;
    if (this.street === 'registry') {
      if (!this.flags.has('voice') && cx > 112) {
        this.flags.add('voice');
        if (this.regIlmGone) {
          this.say(undefined, `A book lies shut on the water, with frost on its cover. The pages turn on every other ledger in the hall, and not on that one.`);
          this.say(undefined, `Nobody is reading. Sera does not open it. It isn’t hers to.`);
          this.say(undefined, `Somewhere below, a pen is going.`);
          this.act(() => {
            this.flags.add('reg:ilm');
          });
          return;
        }
        this.say(undefined, `Somebody is reading aloud. One voice, in an empty hall, to a city that can’t hear it.`);
        this.say('A VOICE', `“Harrow, Amos. Brine-man. Entered.” Next. “Marrow, Isk. Midwife. Entered.” Next.`);
        this.say(undefined, `There is nobody there. A book hangs open at the height of a man’s hands, and frost turns in the air where the rest of him would be.`);
        this.say('SERA', `It’s Sera.`, { left: 'sera' });
        this.say('A VOICE', `Are you entered? I can’t find you. I can’t find myself, either. I am as far as the letter I, and then the page is wet.`);
        this.say('A VOICE', `So I read. Somebody ought to say them. Even to the fish.`);
      }
      return;
    }
    // The Stacks.
    if (!this.flags.has('stacks')) {
      this.flags.add('stacks');
      this.say(undefined, `The Stacks. Every wall, every shelf-end, every riser of the stair has one name written on it in fresh ink, and it is never spelled the same way twice.`);
      this.say(undefined, `BENEDIK. BENNEDEC. BENEDECK QUAIR. BENADEK. The newest are still running.`);
      this.act(() => {
        this.figures = [{ kind: 'hero', id: 'linnet', key: 'linnet', x: 124, flip: true }];
      });
      return;
    }
    if (!this.flags.has('reg:linnet') && cx > 98) {
      const ilm = this.followers.some((f) => f.key === 'ilm');
      this.flags.add('reg:linnet');
      this.quiet = true;
      this.say(undefined, `Linnet is at a clerk’s desk with the water round her ankles, copying. She is inked to the elbow. She doesn’t look up for the count of three, and then she does.`);
      this.say('LINNET', `Sera.`, { left: 'sera', right: 'linnet', exprR: 'sad' });
      this.say('LINNET', `(Don’t look at the hands.)`, { left: 'sera', right: 'linnet', exprR: 'sad' });
      this.say('LINNET', `After the water there was one thing left in the world that wanted copying, and I can copy. So I have been copying.`, { left: 'sera', right: 'linnet' });
      this.say('LINNET', `It’s Benedek. The Registrar’s son. B, E, N, E, D, E, K. I’ve had it since I was fifteen. I write it fair, and she reads it and says no, and gives it me again spelled some new way.`, { left: 'sera', right: 'linnet' });
      this.say('LINNET', `Four thousand and some. I stopped the tally. (I never stop the tally.)`, { left: 'sera', right: 'linnet', exprR: 'sad' });
      if (ilm) this.say('ILM', `She does not want it from a clerk. She has had it from clerks for twenty years.`, { left: 'ilm', right: 'linnet' });
      this.say('LINNET', `She wants the page. The one the spring flood washed clean, the night she lost him. It was never the spelling.`, { left: 'sera', right: 'linnet' });
      this.say('SERA', `The Tollhouse. It keeps what the water takes.`, { left: 'sera', right: 'linnet' });
      this.wait(1.2);
      this.say('LINNET', `Then take a clean sheet. (It’s the last one I have that I haven’t put him on.)`, { left: 'sera', right: 'linnet' });
      this.say('LINNET', `Go on. I’ll keep her writing. She likes to be watched at it.`, { left: 'sera', right: 'linnet' });
      this.act(() => {
        this.quiet = false;
      });
      return;
    }
    if (this.flags.has('reg:benedek') && !this.flags.has('register') && cx > 190) {
      this.flags.add('register');
      this.quiet = true;
      this.say(undefined, `What Ottilie Quaire built has her collar on. It is ink to the ceiling, and it turns round with the pen still moving.`);
      this.say('THE REGISTER', `Clerk Crane. You have brought persons into the Stacks without entering them.`);
      this.say('THE REGISTER', `Hold still, all of you. I shall enter you.`);
      this.say('LINNET', `(Sera. Beside me, please. Not behind.)`, { left: 'sera', right: 'linnet' });
      this.act(() => {
        this.flags.add('found:linnet');
        this.figures = this.figures.filter((f) => f.id !== 'linnet');
        this.join('linnet');
        this.placeCompany(this.x, 1);
        this.quiet = false;
        this.fight = { foes: ['register'], boss: 'register', sea: true, level: this.isleLevel, lead: 'In the drowned halls a body of ink in a clerk’s collar is writing one name over every wall, and never spelling it the same way.' };
      });
    }
  }

  private regAfterFight(): void {
    const n = this.followers.length + 1;
    this.flags.add('reg:done');
    this.quiet = true;
    this.say(undefined, `The ink stands in the shape of a woman at a desk. The pen has stopped.`);
    this.say(undefined, `Linnet reads it to her off the sheet. Six years a clerk, and it is the one thing she has to give her.`);
    this.say('LINNET', `Benedek Quaire. Four months.`, { left: 'linnet', right: 'ottilie' });
    this.wait(2);
    this.say('OTTILIE QUAIRE', `Benedek.`, { left: 'linnet', right: 'ottilie' });
    this.wait(1.6);
    this.say('OTTILIE QUAIRE', `Oh. Of course. Benedek.`, { left: 'linnet', right: 'ottilie', exprR: 'smile' });
    this.act(() => audio.scene('inkGoes'));
    this.say(undefined, `Her ink runs out along the shelves and down the stair into the canal, and the name on every wall goes with it, the wrong ones first.`);
    this.wait(1.6);
    this.say(undefined, `The ink goes off Linnet’s arms with the rest. The pale band is still on her finger.`);
    this.act(() => audio.music('night_linnet', { late: 0.6, over: 3 }));
    this.say('LINNET', `${['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][Math.min(6, n - 1)]} of us. One lamp. No ring.`, { left: 'sera', right: 'linnet' });
    this.say('LINNET', `(I’ll count again on the boat.)`, { left: 'sera', right: 'linnet', exprR: 'smile' });
    this.wait(1.2);
    this.say(undefined, this.followers.some((f) => f.key === 'ilm') ? `Linnet Crane and Ilm are with Sera again. The lantern takes a little more oil.` : `Linnet Crane is with Sera again. The lantern takes a little more oil.`);
    this.isleEnd();
  }

  /** What is drawn over the drowned Registry and Stacks: Ilm's book and its frost, Linnet's desk, the name on the walls, the Register. */
  private drawDrowned(s: Screen, t: number, cam: number): void {
    if (this.street === 'registry' && town.on) {
      if (this.flags.has('reg:ilm') && !this.regIlmGone) return;
      town.book = this.regIlmGone ? 2 : 1;
      town.back = 0;
      if (this.regIlmGone || this.regGatherAt === null) return;
      if (this.regGatherAt < 0) this.regGatherAt = t;
      // Given back: he comes on slowly, out of the frost that stood where he was.
      town.back = Math.min(1, (t - this.regGatherAt) / 3.2);
      drawHero(s, 'ilm', 154 - cam, heroTop('ilm'), t, 'idle', (1 - town.back) * 6, { flip: true });
      return;
    }
    if (this.street === 'registry') {
      // The glass roof, with the sea on it: what light there is comes down through it, green.
      for (let y = 3; y <= 6; y++) for (let x = 0; x < COLS; x++) {
        const wx = x + Math.floor(cam * 0.5);
        const rib = wx % 23 === 0;
        if (y === 3) s.set(x, y, rib ? '+' : Math.sin(wx * 0.4 + t * 0.8) > 0.8 ? '~' : ' ', rib ? INK.slate : INK.frost, INK.teal);
        else if (rib) s.set(x, y, '|', INK.slate, INK.panel);
        else if (bayerAt(x, y) < (7 - y) * 0.16) s.set(x, y, ' ', INK.ink, y === 4 ? INK.slate : INK.panel);
      }
      // A keel going over.
      const kx = Math.round(120 + Math.sin(t * 0.12) * 60 - cam * 0.5);
      for (let d = 0; d < 20; d++) if (kx + d >= 0 && kx + d < COLS) s.set(kx + d, 3, d === 0 || d === 19 ? '\\' : '=', INK.slate, INK.panel);
      for (let i = 0; i < 9; i++) {
        const fx = Math.floor(((hash(i, 301) * 300 + t * (3 + hash(i, 302) * 4)) % 300) - cam * 0.5);
        if (fx >= 0 && fx < COLS) s.set(fx, 4 + (i % 2), '>', INK.teal);
      }
      if (this.flags.has('reg:ilm') && !this.regIlmGone) return;
      const bx = 152 - cam;
      if (bx < -12 || bx > COLS + 12) return;
      if (this.regIlmGone) {
        // Shut, on the water, with frost on its cover.
        for (let d = -3; d <= 3; d++) if (bx + d >= 0 && bx + d < COLS) s.set(bx + d, FEET - 8, d === 0 ? '|' : '=', INK.frost, INK.plum);
        return;
      }
      // Given back: a sleeve first, from the hand that holds the book, then a shoulder, then the rest.
      let g = 0;
      if (this.regGatherAt !== null) {
        if (this.regGatherAt < 0) this.regGatherAt = t;
        g = Math.min(1, (t - this.regGatherAt) / 3.2);
        const hx = bx + 2;
        const top = heroTop('ilm');
        const x0 = Math.max(0, hx - 1);
        const x1 = Math.min(COLS - 1, hx + 15);
        const keep: number[] = [];
        for (let y = top - 1; y <= FEET; y++) for (let x = x0; x <= x1; x++) keep.push(s.g[y * COLS + x], s.fg[y * COLS + x], s.bg[y * COLS + x]);
        drawHero(s, 'ilm', hx, top, t, 'idle', 0, { flip: true });
        let k = 0;
        for (let y = top - 1; y <= FEET; y++) for (let x = x0; x <= x1; x++, k += 3) {
          // How far this cell is from the book in his hands; what is nearer is made first.
          const d = Math.hypot((x - bx) * 0.9, (y - (FEET - 12)) * 1.2) / 16;
          if (d + hash(x * 5, y * 3) * 0.25 < g * 1.25) continue;
          s.g[y * COLS + x] = keep[k];
          s.fg[y * COLS + x] = keep[k + 1];
          s.bg[y * COLS + x] = keep[k + 2];
        }
        // Wet pages off the water, and frost from the corners of the hall, coming in.
        for (let i = 0; i < 30; i++) {
          const life = (g * 1.6 + hash(i, 331)) % 1;
          const a = hash(i, 332) * 6.283;
          const r = (1 - life) * (20 + hash(i, 333) * 50);
          const x = Math.round(bx + Math.cos(a) * r);
          const y = Math.round(FEET - 12 + Math.sin(a) * r * 0.35 + (i % 3 === 0 ? (1 - life) * 8 : 0));
          if (g < 1 && x >= 0 && x < COLS && y > 4 && y < FEET - 6) s.set(x, y, i % 3 === 0 ? '=' : hash(i, 334) > 0.5 ? '*' : '.', i % 3 === 0 ? INK.bone : INK.frost);
        }
      }
      // Open at the height of a man's hands, and frost where the rest of him would be.
      const bob = Math.round(Math.sin(t * 1.3) * 0.6);
      const by = FEET - 13 + bob;
      for (let d = -4; d <= 4; d++) {
        const x = bx + d;
        if (x < 0 || x >= COLS) continue;
        s.g[by * COLS + x] = 0;
        s.g[(by - 1) * COLS + x] = 0;
        s.set(x, by, d === 0 ? 'v' : '_', INK.slate, INK.paper);
        if (Math.abs(d) < 4 && d !== 0) s.set(x, by - 1, (d + Math.floor(t * 2)) % 3 === 0 ? '-' : '=', INK.slate, INK.bone);
      }
      for (let i = 0; i < Math.round(26 * (1 - g)); i++) {
        const a = t * (0.5 + hash(i, 311) * 0.7) + hash(i, 312) * 6.3;
        const r = 2 + hash(i, 313) * 5;
        const x = Math.round(bx + Math.cos(a) * r);
        const y = Math.round(by - 3 + Math.sin(a * 0.7) * 6 + (hash(i, 314) - 0.5) * 6);
        if (x >= 0 && x < COLS && y > 4 && y < FEET - 7) s.set(x, y, hash(i, 315) > 0.6 ? '*' : '.', hash(i, 316) > 0.5 ? INK.frost : INK.paper);
      }
      return;
    }
    if (this.street !== 'stacks') return;
    const done = this.flags.has('reg:done');
    // One name on every wall, and never the same way twice.
    if (!done) {
      const WRONG = ['BENEDIK', 'BENNEDEC', 'BENEDECK QUAIR', 'BENADEK', 'BENEDEC', 'BENNEDIK QUAIRE', 'BENEDEKK', 'BEN ADEC'];
      for (let i = 0; i < 34; i++) {
        const word = WRONG[i % WRONG.length];
        const wx = Math.floor(hash(i, 321) * 330) - 10;
        const y = 5 + Math.floor(hash(i, 322) * (FEET - 16));
        const x0 = wx - Math.floor(cam * (y < 14 ? 0.4 : y < 25 ? 0.6 : 0.85));
        // (Not over another of them.)
        let over = false;
        for (let j = 0; j < i && !over; j++) {
          const jx = Math.floor(hash(j, 321) * 330) - 10;
          over = 5 + Math.floor(hash(j, 322) * (FEET - 16)) === y && jx < wx + word.length + 1 && wx < jx + WRONG[j % WRONG.length].length + 1;
        }
        if (over) continue;
        const fresh = i % 5 === 0;
        s.sweep(x0, y, word, readNear(WALLED[i], word.length, x0 + cam + word.length / 2), fresh ? INK.bone : INK.lilac, fresh ? INK.gold : INK.brass, INK.paper);
        for (let k = 0; k < word.length; k++) {
          const x = x0 + k;
          if (x < 0 || x >= COLS || word[k] === ' ') continue;
          // The newest are still running.
          if (fresh && hash(i * 7 + k, 323) > 0.6 && y + 1 < FEET - 8) s.set(x, y + 1, Math.sin(t * 2 + k) > 0 ? '\'' : '.', INK.plum);
        }
      }
    }
    // Linnet's desk.
    if (!town.on && this.figures.some((f) => f.id === 'linnet')) {
      const dx = 114 - cam;
      for (let d = 0; d < 9; d++) {
        const x = dx + d;
        if (x < 0 || x >= COLS) continue;
        s.g[(FEET - 9) * COLS + x] = 0;
        s.set(x, FEET - 9, d > 1 && d < 6 ? '=' : ' ', INK.ink, d > 1 && d < 6 ? INK.paper : INK.brass);
        if (d === 0 || d === 8) s.set(x, FEET - 8, '|', INK.brass);
      }
    }
    // What Ottilie became, at the far end, writing.
    if (!done && !this.behindFight) {
      const rx = 252 - cam;
      if (rx > -30 && rx < COLS) drawFoe(s, 'register', rx, FEET - 25 - (town.on ? 0 : 5), t, this.flags.has('reg:benedek') ? 'idle' : 'cast');
    }
  }

  // ------------------------------------------------------------------ Chapter 18: The Glass Reef

  /**
   * Chapter 18: the Glass Orchard is a reef. Waded at low water, over Chapter 11's two streets. What Chapter 11
   * decided shows: a grove let go has open water and seedlings in it and has left Wren less far gone; a grove kept
   * is overgrown and loud, and Ysolde is still in the Mother Pane to ask.
   */
  static reef(company: HeroKey[], level: number, let_: boolean, after = false, begun: string[] = []): Walk {
    const w = new Walk('bell');
    w.street = 'orchard';
    w.light = 'dusk';
    w.x = 14;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', let_ ? 'grove:let' : 'grove:kept']) w.flags.add(f);
    w.bellStage = 50;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    w.glassStage = let_ ? 3 : 2;
    // Let go, the Mother Pane is clear and nobody is in it.
    w.unmaking = let_ ? 1 : 0;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    audio.music('orchard');
    if (after) {
      // Once its chapter is done: no fights, Wren walking in it, and the seedlings to be carried off (if the grove was let go).
      w.bellStage = 51;
      for (const f of ['reef', 'grove', 'wren', 'reef:done', ...begun]) w.flags.add(f);
      w.say(undefined, `The reef at low water. It rings less than it did. Nothing in it is reaching for anything.`);
      return w;
    }
    w.quiet = true;
    w.say(undefined, `The Glass Orchard is a reef now. At low water the tops of the rows stand out of the sea, and the sea goes in and out between them, ringing.`);
    w.say('PELL', `No nearer. She’d open on that like a letter. You’ll have to wade.`, { left: 'sera', right: 'pell' });
    w.say(undefined, let_ ? `There is open water in it, where the oldest trees went clear and let go. In the gaps something small is standing up out of the sand.` : `It has grown since the water. It is as thick as a hedge, and all of it is humming, every tree a little out of time with the next.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private reefTalk(id: string): void {
    const let_ = this.flags.has('grove:let');
    const again = this.flags.has(`reef2:${id}`);
    this.flags.add(`reef2:${id}`);
    if (id === 'd:boat') {
      this.say(undefined, `Pell, standing the Quiet off the reef, a long wade out.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:gardener') {
      this.say(undefined, again ? `He is humming. It is not a tune. It is one note, held.` : `A gardener, to the waist in the reef, with his shears still raised to a branch. Glass to the eyes. Coral has begun on his sleeves.`);
    } else if (id === 'd:seedling' && this.bellStage === 51 && let_ && this.followers.some((f) => f.key === 'wren')) {
      // Glass Seedlings: three at a time, in the bailing-tin.
      if (this.flags.has('seed:done')) return this.say(undefined, `There are more of them than there were. Nobody planted these either.`);
      if (this.flags.has('seed:have')) return this.say('WREN', `Three is what the tin holds. Ask me again when those are planted.`, { left: 'wren', right: 'sera' });
      this.say('WREN', `Three will travel. They want sea-water, and no lid. They need to hear what’s going on.`, { left: 'wren', right: 'sera' });
      this.say(undefined, `Wren lifts three seedlings out of the sand with her glass fingers, which is the only way to do it without cutting them, and sets them in the Quiet’s bailing-tin.`);
      this.say('WREN', `One to an island, somewhere with nothing growing. They don’t like company yet.`, { left: 'wren', right: 'sera', exprL: 'smile' });
      this.act(() => {
        this.flags.add('seed:have');
      });
    } else if (id === 'd:seedling') {
      if (!let_) return this.say(undefined, `Roots as thick as an arm under the water, all going the same way: up the hill, to the Mother Pane.`);
      this.say(undefined, `A glass seedling the height of a hand, with two leaves. Nobody planted it.`);
      if (!again) this.say(undefined, `It is the first new thing Sera has seen since the Bell.`);
    } else if (id === 'd:bed') {
      this.say(undefined, `Wren’s seed-bed, under a foot of sea. The labels are still in it, in her hand: the names of the trees, and three she made up.`);
    } else if (id === 'd:path') {
      if (!this.flags.has('reef')) return;
      this.say(undefined, `The path up to the oldest grove. The sea goes up it too, as far as the first of the clouded trees.`);
      this.go('motherpane', 20, 1);
      // Wren is where she was seen, if the company went back down without going up to her.
      if (this.flags.has('grove') && !this.flags.has('wren')) this.onArrival(() => this.wrenAtThePane());
    } else if (id === 'd:down') {
      this.say(undefined, `The path down to the rows, and the long wade out.`);
      this.go('orchard', 300, -1);
      this.onArrival(() => (this.figures = []));
    } else if (id === 'd:pane' && this.bellStage === 51 && this.followers.some((f) => f.key === 'wren')) {
      this.say('WREN', `Evening. Ysolde.`, { left: 'wren' });
      this.say(undefined, let_ ? `The evening goes through the empty pane. She says it anyway.` : `The face in the glass is only glass now. The reef has her four notes, and gives them back with every tide, and Wren joins in for one round.`);
    } else if (id === 'd:pane') {
      this.say(undefined, this.flags.has('found:wren') ? `The Mother Pane, with one clean break in it at the height of a wrist.` : let_ ? `The Mother Pane, clear from root to crown, and empty. The evening goes straight through it.` : `The Mother Pane. It weeps light into the sea. The face in the heart of it has its eyes shut.`);
    }
  }

  private wrenAtThePane(): void {
    this.figures = [{ kind: 'hero', id: 'wren', key: 'wren', x: 172, flip: false }];
  }

  private reefBeats(): void {
    const cx = this.x + 7;
    const let_ = this.flags.has('grove:let');
    if (this.bellStage === 51) return;
    if (this.street === 'orchard') {
      if (!this.flags.has('reef') && cx > 150) {
        this.say(undefined, this.followers.length ? `The Grafted come up out of the reef where the row was: gardeners, half glass, with their shears open.` : `One of the Grafted comes up out of the reef where the row was: a gardener, half glass, with his shears open.`);
        this.act(() => {
          // One of them for a lamplighter alone; a shardling walks with it if she has company.
          this.fight = { foes: this.followers.length ? ['grafted', 'shardling'] : ['grafted'], sea: true, lead: 'The Grafted: gardeners half turned to glass, who prune whatever is not rooted.', level: this.isleLevel };
        });
      }
      return;
    }
    if (!this.flags.has('grove')) {
      this.flags.add('grove');
      this.say(undefined, `The oldest grove. The sea is to the knee here too, and the Mother Pane stands up out of it, taller than a house.`);
      this.say(undefined, let_ ? `It is clear from root to crown, and empty. The evening goes straight through it.` : `It weeps light into the water. Ysolde, Wren’s mother, is in the heart of it, humming four notes, and the whole reef is humming them back wrong.`);
      if (!let_) audio.music('grove');
      this.act(() => this.wrenAtThePane());
      return;
    }
    if (!this.flags.has('wren') && cx > 140) {
      this.flags.add('wren');
      this.quiet = true;
      this.say(undefined, let_ ? `Wren is standing beside the Mother Pane with one hand flat on it. She is glass to both wrists. Roots have come up round her boots.` : `Wren is standing beside the Mother Pane with one hand flat on it. She is glass past the elbow on that side, and up under her collar. Roots have come up round her boots.`);
      if (let_) {
        this.say('WREN', `Sera. I thought you’d be along. I kept a place.`, { left: 'sera', right: 'wren', exprR: 'smile' });
        this.say('WREN', `I came back to see what came up. Things are coming up. Did you see? Then I stood here to rest, and the roots are quicker than they used to be.`, { left: 'sera', right: 'wren' });
      } else {
        this.say('SERA', `Wren.`, { left: 'sera', right: 'wren' });
        this.say(undefined, `She doesn’t turn. Sera says it again, louder, over the humming.`);
        this.say('WREN', `Oh. Is somebody there? I’m sorry. They’re all talking at once.`, { left: 'sera', right: 'wren', exprR: 'sad' });
        this.say('WREN', `I came back to look after her. Somebody had to prune. Then it seemed easier to stand still.`, { left: 'sera', right: 'wren', exprR: 'sad' });
      }
      this.say('WREN', `It’s grafting me in. I can feel where. It’s neat work. I’d have cut it the same.`, { left: 'sera', right: 'wren' });
      this.wait(1.2);
      this.act(() => audio.scene('reefStands', 0));
      this.say(undefined, `Under the water, every root in the orchard is moving the same way.`);
      this.act(() => audio.scene('reefStands', 1));
      this.say(undefined, `The reef stands up.`);
      this.wait(2.2);
      this.say('WREN', `I can’t move my feet. I can still prune. Keep it off the lantern.`, { left: 'sera', right: 'wren' });
      this.act(() => {
        this.quiet = false;
        this.fight = { foes: ['overgraft'], boss: 'overgraft', sea: true, ally: 'wren', level: this.isleLevel, lead: 'The roots of the orchard have knotted into one animal. It reaches for you the way a gardener reaches for a cutting.' };
      });
    }
  }

  private reefAfterFight(): void {
    const let_ = this.flags.has('grove:let');
    if (!this.flags.has('reef')) {
      this.flags.add('reef');
      this.say(undefined, this.followers.length ? `They go back down into the reef and are still. One of them has Hob Sallow’s hat on.` : `He goes back down into the reef and is still. He has Hob Sallow’s hat on.`);
      return;
    }
    this.flags.add('reef:done');
    this.quiet = true;
    this.say(undefined, `The Overgraft lies in pieces as far as the tide-line, and every piece of it is still trying to root.`);
    this.say(undefined, `One graft is left. It goes from the Mother Pane into Wren’s wrist, clear as a vein.`);
    if (let_) {
      this.act(() => audio.music(null));
      this.say(undefined, `There is nobody in the pane to ask. So Wren hums it herself: four notes, falling, the way you would to a child who won’t sleep.`);
      this.act(() => audio.scene('wrenHums'));
      this.wait(4.4);
    } else {
      this.act(() => {
        this.unmaking = 0.9;
        audio.music(null);
      });
      this.say(undefined, `The humming stops. For the first time since the water, the face in the glass opens its eyes.`);
      this.say('YSOLDE', `Wren. Cut it.`, { left: 'wren', exprL: 'shock', right: 'ysolde' });
      this.say('WREN', `It’s you. If I cut it, that’s you.`, { left: 'wren', exprL: 'sad', right: 'ysolde' });
      this.say('YSOLDE', `You’ve pruned harder than this. Cut it, love.`, { left: 'wren', exprL: 'sad', tearL: true, right: 'ysolde', exprR: 'smile' });
      this.wait(1.6);
    }
    this.act(() => audio.state('graft', false, 112));
    this.say(undefined, `Wren has no shears. She closes her glass hand on the graft, and it parts the way glass does, clean.`);
    if (!let_) {
      this.say(undefined, `In the pane, the eyes close.`, { left: 'wren', exprL: 'sad' });
      this.wait(1.4);
    }
    this.act(() => {
      this.flags.add('found:wren');
      this.flags.add('wren:hands');
      this.figures = this.figures.filter((f) => f.id !== 'wren');
      this.join('wren');
      const me = this.followers[this.followers.length - 1];
      me.w.x = 172;
      this.stay = 'wren';
    });
    this.say(undefined, let_ ? `The glass stops at her wrists. It does not go back. Her hands stay as they are: clear, and cold, and hers.` : `The glass goes back down her arms as far as the wrists, and stops there. Her hands stay as they are: clear, and cold, and hers.`);
    this.say('WREN', `I’ll say her name every day. That’s enough.`, { left: 'sera', right: 'wren' });
    this.act(() => audio.music('night_wren', { late: 0.6, over: 3 }));
    this.wait(1.6);
    this.say('WREN', `That was always enough.`, { left: 'sera', right: 'wren', exprR: 'smile' });
    if (let_) {
      this.say('WREN', `And those seedlings want carrying somewhere with nothing growing. I’ve counted eleven islands from up here.`, { left: 'sera', right: 'wren' });
      this.act(() => {
        this.flags.add('side:seedlings');
      });
    }
    this.say(undefined, `Wren Ashgraft is with Sera again. Her hands can hold the lantern without burning. The lantern takes a little more oil.`);
    this.act(() => {
      this.stay = null;
    });
    this.isleEnd();
  }

  /** Saltmere and the orchard as they stand this frame, for the lit look to build (lit/glass.ts). */
  private setGrove(): void {
    grove.on = isGrove(this.street);
    if (!grove.on) return;
    const bell = this.mode === 'bell';
    const clear = bell && this.bellStage >= 70 && this.bellStage < 80;
    const reef = bell && this.bellStage >= 50 && this.bellStage < 70;
    const let_ = this.flags.has('grove:let');
    grove.wet = reef || (clear && this.street === 'pans' && !this.flags.has('cl:out'));
    grove.out = this.flags.has('cl:out');
    grove.quiet = let_ && this.glassStage >= 3;
    grove.gone = let_ && this.unmaking > 0 ? (reef ? 2 : this.unmaking) : 0;
    grove.weep = this.flags.has('grove:kept');
    grove.gardener = reef;
    grove.graft = reef && this.figures.some((f) => f.id === 'wren');
    grove.cake = this.flags.has('cake');
    grove.amosGone = this.flags.has('amos:let');
    grove.pour = this.pouring;
    grove.boxes = clear;
    grove.word = clear && this.showT > 0 ? (this.shown === 0 ? 1 : this.shown === 1 ? 4 : -1) : -1;
    grove.faint = grove.amosGone && grove.word !== 4;
    grove.flare = clear ? this.flare : 0;
    grove.flareX = this.x + 7 + this.facing * 4;
    grove.rise = clear ? this.rise : 0;
    grove.effie = clear ? this.figures.find((f) => f.id === 'effie')?.x ?? -1 : -1;
  }

  /** What the reef adds over Chapter 11's streets: coral on the gardeners, seedlings in the gaps, the last graft. */
  private drawReef(s: Screen, t: number, cam: number): void {
    const let_ = this.flags.has('grove:let');
    if (this.street === 'orchard') {
      // A gardener the reef has kept, shears raised.
      const gx = 72 - cam;
      if (gx > -14 && gx < COLS && !this.behindFight) {
        drawFolk(s, gx, FEET - FOLK_H, t * 0.05, { coat: INK.frost, trim: INK.lilac, head: 'cap', hair: INK.frost, prop: 'none', skin: INK.frost }, false, '');
        for (let i = 0; i < 10 && !grove.on; i++) {
          const x = gx + 1 + Math.floor(hash(i, 341) * 11);
          const y = FEET - 3 - Math.floor(hash(i, 342) * 12);
          if (x >= 0 && x < COLS) s.set(x, y, hash(i, 343) > 0.5 ? '*' : '+', hash(i, 344) > 0.5 ? INK.rose : INK.lilac);
        }
      }
      // Seedlings in the open water, if the grove was let go: two leaves each, the height of a hand.
      if (let_ && !grove.on) for (const sx0 of [104, 112, 127, 188, 236]) {
        const x = sx0 - cam;
        if (x < 1 || x >= COLS - 1) continue;
        const y = FEET - 8;
        s.set(x, y, '|', INK.frost);
        s.set(x - 1, y - 1, '\\', Math.sin(t * 2 + sx0) > 0.7 ? INK.paper : INK.frost);
        s.set(x + 1, y - 1, '/', INK.frost);
      }
      return;
    }
    if (this.street !== 'motherpane' || grove.on) return;
    // The last graft: from the Pane into her wrist, clear as a vein, until she closes her hand on it.
    if (this.figures.some((f) => f.id === 'wren')) {
      const wx = 172 - cam;
      for (let d = 12; d < 26; d++) {
        const x = wx + d;
        if (x < 0 || x >= COLS) continue;
        s.set(x, FEET - 11 - Math.round(Math.sin(d * 0.5) * 1.2), Math.sin(t * 3 - d * 0.6) > 0.5 ? '=' : '-', Math.sin(t * 3 - d * 0.6) > 0.5 ? INK.paper : INK.frost);
      }
      for (let d = -2; d < 16; d++) if (wx + d >= 0 && wx + d < COLS && d % 3 !== 1) s.set(wx + d, FEET - 7, d % 2 ? '~' : '%', INK.lilac);
    }
  }

  // ------------------------------------------------------------------ Chapter 20: The Clear Children

  /** The Drowned Choir coming up out of the sea at the river's mouth: 0 under, 1 standing. */
  private rise = 0;
  private riseTo = 0;
  /** The lantern going up like a struck match as Sera says a child's name: 1 at the word, falling to what it keeps. */
  private flare = 0;

  /**
   * Chapter 20: Saltmere's island. The pans are under the sea; the Brine-House stands on its rise with the doors
   * barred against every tide, and Bryn asleep against them. Since the water the babies are born clear, and no
   * name will stay on them: the cellar is so full of names held that there is no room for a new one. Sera, who
   * was a clear thing once, says one anyway. It does not hold; her lantern goes up. Then the tide goes out all at
   * once, and the Drowned Choir stands up at the river's mouth.
   */
  static clear(company: HeroKey[], level: number, amosKept: boolean): Walk {
    const w = new Walk('bell');
    w.street = 'pans';
    w.light = 'dusk';
    w.x = 14;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', 'cake', amosKept ? 'amos:kept' : 'amos:let']) w.flags.add(f);
    w.bellStage = 70;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [
      { kind: 'folk', id: 'effie', x: 150, style: EFFIE, name: '', flip: true },
      { kind: 'folk', id: 'isk', x: 284, style: ISK, name: '' },
      { kind: 'sleeper', id: 'bryn', x: 300, ink: INK.brass },
    ];
    audio.music('saltmere');
    w.quiet = true;
    w.say(undefined, `Saltmere is an island. The pans are still there, white under a foot of sea, and the Brine-House stands on its rise at the end of them with the water on three sides.`);
    w.say('PELL', `I’ll hold her off the pans. There’s walls under there I can’t see.`, { left: 'sera', right: 'pell' });
    w.wait(1.2);
    w.say(undefined, `It is very quiet, for a town with new babies in it.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private clearTalk(id: string): void {
    const again = this.flags.has(`cl2:${id}`);
    this.flags.add(`cl2:${id}`);
    const let_ = this.flags.has('amos:let');
    if (id === 'd:boat') {
      if (this.flags.has('found:bryn') && !this.flags.has('clear:done')) return this.say(undefined, `Pell lifts a hand from the Quiet. Bryn does not look at the boat.`);
      this.say(undefined, `Pell, standing the Quiet off the drowned pans.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:pump') {
      this.say(undefined, again ? `It turns. Nothing comes up the pipe.` : `The wind-pump, turning, with the sea round its feet and nothing left to pump the sea out of.`);
    } else if (id === 'd:effie') {
      if (again) return this.say('EFFIE HARROW', `She’s at the doors. She’s always at the doors.`, { left: 'effie', right: 'sera' });
      this.say('EFFIE HARROW', `Sera. You’ll be wanting Bryn. She’s up at the doors. Tell her I said she’s to eat something.`, { left: 'effie', right: 'sera' });
      this.say(undefined, `There is a blanket over her shoulder, damp at one end, and nobody in it.`);
      this.wait(1.2);
      this.say('EFFIE HARROW', `Mine’s down with the others, out of the wet. She’s well. She feeds, she sleeps, she shouts. She just won’t keep what we call her.`, { left: 'effie', right: 'sera', exprL: 'sad' });
    } else if (id === 'd:door') {
      if (!this.flags.has('cl:tide')) return;
      this.say(undefined, `The Brine-House doors, with an oar through the handles and the salt worn off them in the shape of a back.`);
      this.go('cellars', 24, 1);
      // Down there it is the tanks' light and the lantern's, and nothing else; and nobody of those up on the pans.
      this.onArrival(() => {
        this.light = 'night';
        this.figures = [];
      });
    } else if (id === 'd:stairs') {
      if (!this.flags.has('clear:done')) return this.say(undefined, `The steps up, and the doors, and the sea on the other side of them.`);
      this.say(undefined, `The steps up. The doors stand open. Nobody has barred them.`);
      this.go('pans', 280, -1);
    } else if (id === 'd:shelf') {
      this.say(undefined, again ? `A hundred and forty salt-cakes, each with a name pressed in it, each one dry.` : `The salt-cake shelf. Bryn’s is on the top row, where she put it the day the pans would not dry. It is dry. She has kept it dry.`);
    } else if (id === 'd:tank') {
      this.say('AN ELDER', again ? `Is it spring?` : `Is it spring yet?`);
      if (!again) this.say(undefined, `It has asked every day since the water. Nobody has the heart to say which spring.`);
    } else if (id === 'd:niece') {
      if (this.flags.has('cl:niece')) return;
      if (!this.flags.has('cl:named')) return this.say(undefined, `The last salt-box, under the great tank. Bryn is not looking at it.`);
      this.lastBox();
    } else if (id === 'd:cradle') {
      this.say(undefined, again ? `Asleep. You can see the pillow through her.` : `A salt-box with a blanket in it, and in the blanket a child as clear as water, asleep, with one fist up by her ear.`);
    } else if (id === 'd:amos') {
      if (let_) return this.say(undefined, again ? `Fresh water, and nobody in it.` : `Grandfather Salt’s tank. The water in it is fresh, and clear, and there is nobody in it. Someone has kept it filled.`);
      this.say('GRANDFATHER SALT', again ? `Ask me in the spring.` : `Little Bryn’s friend. With the lamp. I asked you, and you kept me. I have been thinking about that.`, { left: 'amos', right: 'sera' });
      if (!again) this.say('GRANDFATHER SALT', `I take up a great deal of room. Don’t I.`, { left: 'amos', right: 'sera' });
    }
  }

  private clearBeats(): void {
    const cx = this.x + 7;
    if (this.street === 'pans') {
      if (!this.flags.has('cl:doors') && cx > 246) {
        this.flags.add('cl:doors');
        this.quiet = true;
        this.say(undefined, `The doors are barred from outside with an oar. Bryn is lying across the foot of them under her coat, asleep, and Isk Marrow is standing over her with a boat-hook.`);
        this.say('ISK MARROW', `Don’t wake her. It’s her hour.`, { left: 'isk', right: 'sera' });
        this.wait(1.2);
        this.act(() => {
          this.figures = this.figures.filter((f) => f.id !== 'bryn');
          this.figures.push({ kind: 'hero', id: 'bryn', key: 'bryn', x: 298, flip: true });
        });
        this.say('BRYN', `I’m awake. I’m always awake.`, { left: 'bryn', right: 'sera' });
        this.wait(1.6);
        this.say('BRYN', `Sera.`, { left: 'bryn', right: 'sera', exprL: 'smile' });
        this.say('BRYN', `You took your time. Stand on the top step. Tide’s on the turn.`, { left: 'bryn', right: 'sera' });
        this.say(undefined, `It comes up the steps the way it has come four times a day for weeks. It does not come empty.`);
        this.act(() => {
          // She is in the company from here: she has been fighting this fight without one.
          this.figures = this.figures.filter((f) => f.id !== 'bryn');
          this.flags.add('found:bryn');
          this.join('bryn');
          this.followers[this.followers.length - 1].w.x = 298;
          this.quiet = false;
          this.fight = { foes: ['saltwight', 'saltwight', 'saltcrab'], sea: true, level: this.isleLevel, lead: 'What the pans kept comes in with every tide. It wants the dry dark behind the doors, and the salt that is in it.' };
        });
      }
      return;
    }
    // The Brine-House.
    if (!this.flags.has('cl:in')) {
      this.flags.add('cl:in');
      this.quiet = true;
      this.say(undefined, `The Brine-House. The elders sit in their tanks as they always have, and between the tanks, where there was room, there are salt-boxes with blankets in them.`);
      this.say('ISK MARROW', `Eleven born since the water. Come and see what I do every morning, and what comes of it.`, { left: 'isk', right: 'sera' });
      this.act(() => {
        this.quiet = false;
        this.figures = [
          { kind: 'folk', id: 'isk', x: 122, style: ISK, name: '' },
        ];
      });
      return;
    }
    if (!this.flags.has('cl:named') && cx > 104) {
      this.flags.add('cl:named');
      this.quiet = true;
      this.say(undefined, `Isk Marrow wets her thumb, touches salt, touches the child’s tongue, and says a name.`);
      this.act(() => {
        this.shown = 0;
        this.showT = 2.6;
        audio.scene('nameSlips', 0);
      });
      this.say(undefined, `For the length of the word the child is there: a boy, cross about it, with somebody’s ears.`);
      this.wait(1.6);
      this.say(undefined, `Then it runs off him like water off a glazed dish, and he is clear again.`);
      this.say('ISK MARROW', `It used to last till noon. Now it’s gone before I’ve finished saying it.`, { left: 'isk', right: 'sera' });
      this.say('ISK MARROW', `There’s a hundred and forty names in this cellar, and every one of them holding. There’s no room left for a new one to stand.`, { left: 'isk', right: 'sera', exprL: 'sad' });
      this.say(undefined, `Bryn has not stopped to watch. She has gone on down the cellar, to the last salt-box, and is standing over it.`);
      this.act(() => {
        const b = this.followers.find((f) => f.key === 'bryn');
        if (b) {
          b.w.x = 246;
          b.w.facing = -1;
        }
        this.stay = 'bryn';
        this.quiet = false;
      });
    }
  }

  /** The last salt-box: her sister's child. Bryn's name for her, and Sera asking to be told it. */
  private lastBox(): void {
    {
      this.flags.add('cl:niece');
      this.quiet = true;
      const let_ = this.flags.has('amos:let');
      this.say(undefined, let_ ? `Bryn has stopped at the last salt-box, beside the tank where her great-grandfather is not. Her sister’s.` : `Bryn has stopped at the last salt-box, under her great-grandfather’s tank. Her sister’s.`);
      this.say('BRYN', `I had a name for her. I picked it on the river, coming home, before any of this.`, { left: 'bryn', right: 'sera' });
      this.say('BRYN', `I don’t say it now. I can’t watch it come off her.`, { left: 'bryn', right: 'sera', exprL: 'sad' });
      if (let_) this.say('ISK MARROW', `That one keeps hers longest. Till supper, some days. Only her, and only in that corner. I couldn’t tell you why.`, { left: 'isk', right: 'sera' });
      this.wait(1.6);
      this.say(undefined, `Sera looks at the child a long time. She was this once: a clear thing on a step, before Aubel cut her a lamp.`);
      this.say('SERA', `Tell me it. Once.`, { left: 'sera', right: 'bryn' });
      this.wait(2.2);
      this.say('BRYN', `Lowen.`, { left: 'bryn', right: 'sera' });
      this.queue.push({
        kind: 'choice',
        text: `The salt is in a dish on the tank’s rim.`,
        options: ['Say her name'],
        on: () => this.nameHer(),
      });
    }
  }

  /** Sera says a child's name. It does not hold. The lantern goes up. */
  private nameHer(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.say(undefined, `Sera wets her thumb, and touches salt, and touches the child’s tongue.`);
    this.wait(1.2);
    this.say('SERA', `Lowen.`, { left: 'sera' });
    this.act(() => {
      this.shown = 1;
      this.showT = 3.4;
      this.flare = 1;
      this.flags.add('clear:lit');
      audio.scene('nameSlips', 1);
      audio.sfx('lampFlare');
    });
    this.say(undefined, `For the length of the word there is a girl in the box, looking at the lamp.`);
    this.wait(2.4);
    this.say(undefined, `Then it slides off her, like salt off glass.`);
    this.wait(1.2);
    this.say(undefined, `The lantern has gone up like a struck match. It has not burned like this since the night of the Reading, and it does not go back down.`);
    this.say('BRYN', `It took. For a breath, it took.`, { left: 'bryn', right: 'sera' });
    this.wait(1.6);
    // The understanding, said by whoever is there to say it.
    if (has('ilm')) {
      this.say('ILM', `Keep every name, and the unborn have nowhere to stand. Let every name go, and no one is left who loved them.`, { left: 'ilm', right: 'sera' });
      this.say('ILM', `There may be a third way to do it. A letting go that leaves seed.`, { left: 'ilm', right: 'sera' });
      this.say('ILM', `I do not know its grammar yet.`, { left: 'ilm', right: 'sera', exprL: 'sad' });
    } else if (has('wren')) {
      this.say('WREN', `Hold on to all of it and nothing new can root. Clear it all and there’s nobody left to tend what comes up.`, { left: 'wren', right: 'sera' });
      this.say('WREN', `There’s a third thing. You let go, and you leave seed.`, { left: 'wren', right: 'sera' });
      this.say('WREN', `I don’t know how. Any weed can do it.`, { left: 'wren', right: 'sera' });
    } else if (has('odalys')) {
      this.say('ODALYS', `Keep them all and the babies go without. Burn them all and there’s no one left who’d know a name if they heard one.`, { left: 'odalys', right: 'sera' });
      this.say('ODALYS', `There’s a third way to let go. One that leaves something in the ash.`, { left: 'odalys', right: 'sera' });
      this.say('ODALYS', `Don’t ask me how.`, { left: 'odalys', right: 'sera' });
    } else {
      this.say('BRYN', `If we hold every one of them, she never gets hers. If we let it all go, there’s no one left to call her by it.`, { left: 'bryn', right: 'sera' });
      this.say('BRYN', `There has to be a third thing. A letting go that leaves something. The way a pan leaves salt.`, { left: 'bryn', right: 'sera' });
      this.say('BRYN', `I don’t know how yet.`, { left: 'bryn', right: 'sera' });
    }
    this.wait(2);
    this.act(() => {
      audio.music(null);
      audio.scene('tanks');
    });
    this.say(undefined, `Every tank in the cellar rings, very slightly, like a glass with a wet finger on it. The elders have stopped speaking.`);
    this.say('ISK MARROW', `Bryn. The tide’s gone out. All of it. It isn’t due.`, { left: 'isk', right: 'bryn' });
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'pans';
        this.light = 'night';
        this.stay = null;
        this.placeCompany(250, 1);
        this.figures = [{ kind: 'folk', id: 'isk', x: 292, style: ISK, name: '', flip: true }];
        this.flags.add('cl:out');
      };
    });
    this.wait(1.6);
    this.say(undefined, `From the Brine-House steps the whole sea is running one way: east, to the river’s mouth, where it has begun to boil.`);
    // The rise keeps to the telling, however long anyone lingers on a line: the spire, and it waits there;
    // then the rest of it, while nothing is said.
    this.act(() => {
      this.riseTo = 0.34;
      audio.music('vespera');
      // (The sea goes back for nine seconds of it, and then the roof is up, with the water coming off.)
      audio.scene('choirRises');
    });
    this.wait(3.2);
    this.say(undefined, `Something is coming up out of it. A spire first. Then a roof the length of a town.`);
    this.act(() => {
      this.riseTo = 1;
    });
    this.wait(4.4);
    this.say(undefined, `The Drowned Choir stands up out of the sea, streaming. Its rose window is still lit: lilac, against a sky going dark.`);
    this.wait(2.6);
    this.say('BRYN', `It doesn’t want the doors any more.`, { left: 'bryn', right: 'isk' });
    this.say('ISK MARROW', `No. Go on, girl. I’ve held these with worse help than Effie.`, { left: 'isk', right: 'bryn' });
    this.wait(1.6);
    this.say('BRYN', `I said if it came up the river I’d meet it holding the lamp.`, { left: 'bryn', right: 'sera' });
    this.say('BRYN', `It’s come up.`, { left: 'bryn', right: 'sera' });
    this.say(undefined, `Bryn Harrow is with Sera again. The lantern takes a little more oil, and has it to spare.`);
    this.act(() => {
      this.flags.add('clear:done');
    });
    this.clearNight();
  }

  /** The night after: Bryn salts the stew; Tollen rings softly; and the third offer, if he is there to hear it. */
  private clearNight(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'cellars';
        this.light = 'night';
        this.placeCompany(150, 1);
        this.figures = [];
        audio.music('night_bryn');
      };
    });
    this.wait(1.6);
    this.say(undefined, `Isk will not hear of the boat. They eat on the Brine-House floor, between the salt-boxes, and Bryn salts the stew the way she does: twice, tasting between.`);
    this.say('BRYN', `Needs more.`, { left: 'bryn' });
    this.say(undefined, `It does not. She adds it anyway. Nobody says so.`);
    this.act(() => {
      this.flags.add('night:bryn');
    });
    if (!has('tollen')) {
      this.wait(1.6);
      this.act(() => audio.music(null));
      this.say(undefined, `They sleep there. Out past the doors the sea has gone somewhere else for the night.`);
      return this.isleEnd();
    }
    this.wait(1.6);
    this.say(undefined, `Tollen has hung himself from a beam over the children, and rings the hours very softly, so as not to wake them.`);
    this.act(() => {
      this.flags.add('night:tollen');
      audio.music(null, { out: 2 });
      audio.toll('knuckles', 3, 1.6);
    });
    this.wait(4.6);
    this.thirdOffer(`Later. The lamp is turned down. A voice comes down the steps with the damp. It is speaking to Tollen, and only to Tollen.`, 'ON THE STAIR');
  }

  /** The third offer: Vespera to Tollen. A name said does not reach him; he has to be rung. */
  private thirdOffer(lead: string, where: string): void {
    this.act(() => audio.music('vespera'));
    this.say(undefined, lead);
    this.queue.push({
      kind: 'wake',
      who: `A VOICE ${where}`,
      text: 'Bell. You have rung for every one of them, and every one of them is still gone. You could stop ringing. Come and hang in my tower, where it is always the hour before. Only be still, and it’s done.',
      secs: 16,
      prompt: 'ring his name',
      on: (rung) => {
        audio.music(null);
        if (rung) {
          this.say(undefined, `Sera does not say it. She reaches up in the dark and rings him with her knuckles, twice.`);
          this.act(() => audio.toll('knuckles'));
          this.say(undefined, `TOL. LEN.`);
          this.wait(1.4);
          this.say('TOLLEN', `I was listening. I’m sorry. It was a very quiet voice.`, { left: 'tollen', right: 'sera' });
          this.say('TOLLEN', `I’ll ring the next hour a little louder.`, { left: 'tollen', right: 'sera' });
        } else {
          this.act(() => this.flags.add('offer_tollen'));
          this.wait(1.6);
          this.say(undefined, `He listens. He hangs very still.`);
          this.wait(2.2);
          this.act(() => {
            const i = this.followers.findIndex((f) => f.key === 'tollen');
            if (i >= 0) this.followers.splice(i, 1);
          });
          this.say(undefined, `In the morning there is a hook in the beam, and nothing on it. Nobody heard the hour.`);
        }
        this.isleEnd();
      },
    });
  }

  private clearAfterFight(): void {
    this.flags.add('cl:tide');
    this.quiet = true;
    this.say(undefined, `They go back down with the water. The next tide is six hours off.`);
    this.say('BRYN', `Fourth today. I stopped counting days. I count tides.`, { left: 'bryn', right: 'sera' });
    this.say('ISK MARROW', `Bring her in out of it. She’ll want to show you why she won’t leave, and she won’t say it out here.`, { left: 'isk', right: 'sera' });
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Whose face shows for a breath as a name is said over a salt-box (0 Isk's boy, 1 Lowen), and for how long yet. */
  private shown = -1;
  private showT = 0;

  /** What Chapter 20 adds to Saltmere: the sea over the pans, the oar through the doors, the salt-boxes, the Choir rising. */
  private drawClear(s: Screen, t: number, cam: number): void {
    if (grove.on) return;
    if (this.street === 'pans') {
      const night = this.light === 'night';
      // The Drowned Choir, out at the river's mouth: a roof the length of a town, three towers, a rose window.
      if (this.rise > 0) {
        const cx = 92 - Math.round(cam * 0.08);
        const base = 21;
        const k = Math.min(1, this.rise);
        // It comes up whole: the building is drawn sunk by however much of it is still under, and the
        // sea hides what is below the waterline. So the spire breaks the surface first, then the roof.
        const up = Math.round(18 * k);
        const sunk = 18 - up;
        const put = (x: number, y: number, ch: string, fg: number, bg: number): void => {
          const yy = y + sunk;
          if (x >= 0 && x < COLS && yy >= 3 && yy <= base) s.set(x, yy, ch, fg, bg);
        };
        const stone = INK.plum;
        // The nave: long and low, a row of lancets along it, buttresses between.
        for (let d = -40; d <= 40; d++) for (let h = 0; h < 7; h++) {
          const edge = h === 6;
          const lancet = h >= 2 && h <= 4 && d % 6 === 0;
          const buttress = d % 6 === 3 && h < 5;
          put(cx + d, base - h, edge ? (d % 2 ? '^' : '-') : lancet ? 'i' : buttress ? '|' : ' ', edge ? INK.lilac : lancet ? (Math.sin(t * 0.9 + d) > 0.2 ? INK.lilac : INK.slate) : INK.slate, stone);
        }
        // The towers: the middle one tallest, each tapering to a spire.
        for (const [dx, half, tall] of [[-27, 4, 12], [0, 6, 18], [27, 4, 13]] as Array<[number, number, number]>) {
          for (let h = 6; h < tall; h++) {
            const taper = h > tall - 6 ? Math.ceil(((h - (tall - 6)) / 5) * half) : 0;
            const wide = half - taper;
            for (let d = -wide; d <= wide; d++) {
              const rim = Math.abs(d) === wide;
              put(cx + dx + d, base - h, wide === 0 ? '+' : rim ? (taper ? (d < 0 ? '/' : '\\') : '|') : h % 4 === 1 && !taper && Math.abs(d) < wide - 1 ? ':' : ' ', wide === 0 ? INK.paper : rim ? INK.lilac : INK.slate, stone);
            }
          }
        }
        // The rose window, in the face of the middle tower: still lit, and the only light out there.
        const wy = base - 9;
        if (wy + sunk + 2 <= base) {
          const beat = 0.5 + 0.5 * Math.sin(t * 1.3);
          const rose = ['  .-.  ', ' (*|*) ', '(-=@=-)', ' (*|*) ', "  '-'  "];
          rose.forEach((row, r) => {
            // Glass with a light behind it: lilac panes, dark tracery, and a pale heart that breathes.
            for (let c = 0; c < row.length; c++) if (row[c] !== ' ') {
              const heart = row[c] === '@' || (r === 2 && Math.abs(c - 3) === 1);
              const pane = row[c] === '*' || row[c] === '=' || row[c] === '|' || row[c] === '-';
              put(cx - 3 + c, wy - 2 + r, row[c], heart ? INK.plum : pane ? INK.ink : INK.lilac, heart ? (beat > 0.4 ? INK.paper : INK.frost) : pane ? INK.lilac : INK.ink);
            }
          });
        }
        // The sea running off its roofs, and boiling where it stands.
        for (let d = -44; d <= 44; d++) {
          const x = cx + d;
          if (x < 0 || x >= COLS) continue;
          if (Math.sin(t * 5 + d * 1.7) > 0.1 - (1 - k) * 0.7) s.set(x, base, hash(d + Math.floor(t * 6), 97) > 0.5 ? 'o' : '~', INK.frost, INK.slate);
          if (hash(d, 311) > 0.55) {
            // A fall of water down the stone, quick while it is still rising and thinning once it stands.
            const fall = Math.floor((t * (k < 1 ? 9 : 5) + hash(d, 313) * 9) % 9);
            const y = base - 7 + fall + (Math.abs(d) < 7 ? -8 : Math.abs(Math.abs(d) - 27) < 5 ? -4 : 0);
            if (k < 1 || hash(d + Math.floor(t * 2), 317) > 0.6) put(x, y, "'", INK.frost, stone);
          }
        }
      }
      // The rise the Brine-House stands on, and its doors, with an oar through the handles.
      const dx = 300 - cam;
      for (let x = Math.max(0, 268 - cam); x < COLS; x++) {
        const wx = x + cam;
        const lift = Math.min(3, Math.floor((wx - 268) / 6));
        for (let y = FEET - 4 - lift; y <= FEET + 2; y++) s.set(x, y, y === FEET - 4 - lift ? (wx % 6 === 0 ? '_' : '=') : hash(wx, y) > 0.9 ? '.' : ' ', INK.bone, night ? INK.slate : INK.dust);
      }
      if (dx > -20 && dx < COLS + 4) {
        for (let y = 14; y <= FEET - 8; y++) for (let d = -2; d < 16; d++) {
          const x = dx + d;
          if (x < 0 || x >= COLS) continue;
          const post = d === -2 || d === 15 || d === 6 || d === 7;
          s.set(x, y, post ? '|' : y === 14 ? '=' : (d + y) % 5 === 0 ? ':' : ' ', post ? INK.slate : INK.dust, night ? INK.panel : INK.bone);
        }
        // The oar, until the sea stops wanting the doors.
        if (!this.flags.has('cl:out')) for (let d = -4; d < 18; d++) if (dx + d >= 0 && dx + d < COLS) s.set(dx + d, 26, d > 13 ? '#' : '=', INK.brass, INK.ink);
      }
      // Effie's bundle: a child, and the weave of the blanket showing through her hand.
      const ef = this.figures.find((f) => f.id === 'effie');
      if (ef) {
        const ex = ef.x - cam + 3;
        for (let d = 0; d < 4; d++) if (ex + d >= 0 && ex + d < COLS) s.set(ex + d, FEET - 13, d === 3 ? ')' : d === 0 ? '(' : (d + Math.floor(t * 2)) % 2 ? '.' : ':', INK.frost);
      }
      return;
    }
  }

  /** What stands in front of the company in the Brine-House: the salt-boxes they gather behind, and the lantern's flare. */
  private drawClearFront(s: Screen, t: number, cam: number): void {
    if (this.street !== 'cellars' || grove.on) return;
    if (this.flare > 0.36) {
      // The lantern, gone up like a struck match: rays as the word is said, thinning to what it keeps.
      const lx = Math.round(this.x - cam) + 7 + this.facing * 4;
      const ly = FEET - 9;
      const reach = 4 + (this.flare - 0.35) * 34;
      for (let a = 0; a < 20; a++) {
        const ang = (a / 20) * Math.PI * 2 + Math.sin(t * 2 + a) * 0.05;
        for (let r = 3; r < reach; r += 1) {
          const x = Math.round(lx + Math.cos(ang) * r * 2);
          const y = Math.round(ly + Math.sin(ang) * r);
          if (x < 0 || x >= COLS || y < 4 || y > FEET) continue;
          if (hash(a * 7 + Math.floor(r), Math.floor(t * 9)) > 0.45 + r / (reach * 2)) s.set(x, y, r < reach * 0.4 ? '*' : r < reach * 0.75 ? '+' : '.', r < reach * 0.5 ? INK.paper : INK.gold);
        }
      }
    }
    // The salt-boxes between the tanks: a hood, a blanket, and a child you can see the blanket through.
    const boxes = [98, 132, 166, 200, 234];
    boxes.forEach((bx0, i) => {
      const bx = bx0 - cam;
      if (bx < -14 || bx > COLS) return;
      const lit = this.showT > 0 && ((this.shown === 0 && i === 1) || (this.shown === 1 && i === 4));
      // Where her great-grandfather was let go, the last of them keeps a little of what she is called.
      const faint = i === 4 && this.flags.has('amos:let') && !lit;
      const put = (d: number, y: number, ch: string, fg: number, bg?: number): void => {
        if (bx + d < 0 || bx + d >= COLS) return;
        // Over the company's boots: clear their fine print first.
        s.g[y * COLS + bx + d] = 0;
        s.set(bx + d, y, ch, fg, bg ?? INK.ink);
      };
      const top = FEET - 5;
      // A cradle from the side: a hood at the head end, the blanket drawn up, the box on its rockers.
      for (let d = 0; d < 5; d++) put(d, top, d === 0 || d === 4 ? '.' : '-', INK.bone, INK.slate);
      for (const y of [top + 1, top + 2]) {
        put(0, y, '|', INK.bone, INK.slate);
        for (let d = 1; d < 5; d++) put(d, y, ' ', INK.slate, INK.slate);
      }
      put(4, top + 1, ')', INK.bone, INK.slate);
      // The blanket: its weave when the child is clear, and for the length of a word a colour.
      for (let d = 5; d < 12; d++) {
        const wave = (d + (lit ? Math.floor(t * 4) : 0)) % 3 === 0;
        put(d, top + 1, d === 11 ? '.' : wave ? '~' : '-', lit ? INK.paper : INK.sage, lit ? INK.rose : INK.slate);
        put(d, top + 2, d % 2 ? ':' : '.', lit ? INK.paper : INK.frost, lit ? INK.rose : INK.slate);
      }
      put(4, top + 2, lit ? '=' : ':', lit ? INK.paper : INK.frost, lit ? INK.rose : INK.slate);
      put(12, top + 2, '|', INK.bone, INK.slate);
      for (let d = 0; d < 13; d++) put(d, top + 3, d === 0 ? '\\' : d === 12 ? '/' : '_', INK.bone, INK.slate);
      put(1, top + 4, '(', INK.dust);
      put(11, top + 4, ')', INK.dust);
      // The child's head on the pillow. Clear, it is an outline with the pillow showing through it.
      // Said, it is a face: hair, two eyes, turned to the lamp.
      if (bx + 1 >= 0 && bx + 4 < COLS) {
        const hx = (bx + 2) * 2 + 1.5;
        const hy = (top + 1) * 4 + 3.5;
        if (lit) {
          // A face is two inks, like everyone's: the skin, and the dark of the eyes and the mouth.
          fine.ellipse(hx, hy, 3.2, 3.4, (x, y) => ((y === Math.floor(hy) && (x === Math.floor(hx) - 1 || x === Math.floor(hx) + 2)) || (y === Math.floor(hy) + 2 && x === Math.floor(hx) + 1) ? INK.slate : INK.paper));
        } else {
          const rim = faint ? INK.bone : INK.frost;
          fine.ellipse(hx, hy, 3.2, 3.4, rim);
          fine.ellipse(hx, hy, 2.2, 2.4, INK.slate);
          if (faint) {
            // A little of her stays: the eyes, some days till supper.
            fine.plot(Math.floor(hx) - 1, Math.floor(hy), INK.bone);
            fine.plot(Math.floor(hx) + 2, Math.floor(hy), INK.bone);
          }
        }
        fine.resolve(s, INK.slate);
      }
    });
  }

  // ------------------------------------------------------------------ Chapter 24: The Aetherbloom

  /**
   * Chapter 24: the Sea's Edge, where the first names were sung. The aether is coming up everywhere at once. A last
   * fire with the company; the Everkept rises; then the lantern, and the choice: Vespera's offer (Release, if it is
   * not refused), Hold, or Bloom. `story` carries the flags the endings are coloured by.
   */
  static edge(company: HeroKey[], level: number, story: string[]): Walk {
    const w = new Walk('bell');
    w.street = 'edge';
    w.light = 'dusk';
    w.x = 14;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.bellStage = 120;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    for (const f of story) w.flags.add(f);
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [];
    // The aether has a sound of its own, and there is nothing else out here to have one.
    audio.music(null);
    w.quiet = true;
    w.say(undefined, `East of the Ink Sea the black water thins, and goes clear, and then there is no water at all: only the aether, coming up out of the edge of the world like a tide that has forgotten how to stop.`);
    w.say('PELL', `This is where they sang the first names. I said I’d bring you to it.`, { left: 'pell', right: 'sera' });
    w.say('PELL', `I won’t take you over. Nobody takes anyone over. You walk.`, { left: 'pell', right: 'sera' });
    w.say(undefined, `In the air above the edge, things are opening: flowers, or the shapes of flowers, made of light. The next bloom has begun.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private edgeTalk(id: string): void {
    const again = this.flags.has(`eg:${id}`);
    this.flags.add(`eg:${id}`);
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    if (id === 'd:boat') {
      if (this.flags.has('eg:lev')) return this.say('PELL', `I’ll be here. Whichever way it goes, somebody should be at the boat.`, { left: 'pell', right: 'sera' });
      this.say('PELL', again ? `Go on. I’ve waited ten thousand years; I can wait an afternoon.` : `I’ll be here. Whichever way it goes, somebody should be at the boat.`, { left: 'pell', right: 'sera' });
    } else if (id === 'd:fire') {
      if (again) return this.say(undefined, `The little fire, banked. Nobody wants to be the one to put it out.`);
      this.say(undefined, `Bryn has made a fire on the last of the shingle, out of driftwood that was once somebody’s door. They sit round it because it is what you do at the end of a road.`);
      if (has('bryn')) this.say('BRYN', `That was a good door. Somebody hung that straight. Well, sit down. It’ll only burn the once.`, { left: 'bryn', right: 'sera' });
      if (has('linnet')) this.say('LINNET', `I’ve been counting. I copied four hundred and twelve names into this book and never met one of them. (Four. I have met four.) I don’t know what to do with that.`, { left: 'linnet', right: 'sera' });
      if (has('odalys')) this.say('ODALYS', `No wind out here, either. I’ll stand downwind of you anyway.`, { left: 'odalys', right: 'sera', exprL: 'smile' });
      if (has('wren')) this.say('WREN', `Look, the fire goes straight through my hands. Left’s showing off. Right’s still sulking. It’s very pretty, actually.`, { left: 'wren', right: 'sera' });
      if (has('tollen')) this.say('TOLLEN', `I’m going to ring very quietly tonight, so nobody wakes. Then very loudly tomorrow.`, { left: 'tollen', right: 'sera' });
      if (this.flags.has('ink:kept')) this.say(undefined, `In the lantern, the letters off the Ink Sea are still warm. Bryn has found her B.`);
      if (this.flags.has('ilm_name')) this.say(undefined, `In the lantern, three words burn steadily among the others: Ossian Vael Ilm. Sera finds she has been looking at them.`);
      else this.say(undefined, `There is a space at the fire where somebody would have sat with a book open. Nobody sits in it.`);
      this.say('SERA', `I didn’t have a name when this started. I’ve had all of yours.`, { left: 'sera' });
    } else if (id === 'd:edge') {
      this.say(undefined, again ? `The aether, rising. The blooms, opening in it.` : `Where the shingle stops, the world stops. Past it the aether is coming up, slow and bright, and everything it touches goes soft at the edges, the way a word does when you have said it too many times.`);
      if (!again) this.say(undefined, `It is only a tide. It came the last time, and the time before, and every time there were people at the edge who did not want it to.`);
    } else if (id === 'd:vespera') {
      // What Sera told her on the Shoal (Chapter 15) about Vell's lamps, kept.
      const lamps = this.flags.has('lamps:order') ? `You said it was like someone writing a word, and going back to dot it. I have been trying to think which word.` : this.flags.has('lamps:colour') ? `Butter left out, you said. And the one in the water always the steadier.` : this.flags.has('lamps:hands') ? `You said they were being held up. I think about that more than I think about the lamps.` : '';
      if (!again && lamps) this.say('VESPERA', lamps, { left: 'vespera', right: 'sera' });
      if (this.flags.has('vesp:grief')) this.say('VESPERA', again ? `Orla. Teague. Little Wil. It still hurts. Good.` : `I’ve got three names back, and they hurt all the time. I used to think that was the thing to cure.`, { left: 'vespera', right: 'sera' });
      else this.say('VESPERA', again ? `I counted us at the fire. I made it three too many.` : `I don’t know what I lost. I only know I’d have it back if I could.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    }
  }

  private edgeBeats(): void {
    if (this.quiet || this.queue.length || this.fight) return;
    if (this.x > 262 && !this.flags.has('eg:lev')) {
      this.flags.add('eg:lev');
      this.quiet = true;
      // Its own piece as it rises, and on into the fight without a break.
      this.act(() => this.cue('everkept'));
      this.say(undefined, `The aether heaves, and something comes up out of it that is not aether at all.`);
      this.say(undefined, `Every lamp anyone ever lit for anyone. Ash-stones by the hundred. Glass trees. Bells. Register pages, fluttering. Salted bodies standing close with their hands on each other’s shoulders. All of it fused into one shape.`);
      this.say(undefined, `It does not want to hurt anyone. It wants nothing, ever, to end.`);
      this.say('VESPERA', `That is everything nobody would put down. I helped. I sang half of that into it.`, { left: 'vespera', right: 'sera' });
      this.act(() => {
        this.fight = { foes: ['everkept'], boss: 'everkept', lead: 'Out of the aether rises the weight itself.', sea: true, level: this.isleLevel, ally: 'vespera' };
      });
    }
  }

  private edgeAfterFight(): void {
    this.laidDown = true;
    audio.music(null);
    this.act(() => audio.scene('setDown', 0));
    this.say(undefined, `The Everkept comes apart: not broken, set down, layer after layer, ink and bells and glass and salt and ash and lamps, sliding back into the aether as weight.`);
    this.say(undefined, `The aether is still rising. It comes up round Sera’s boots, bright and cold, and the lantern in her hand is the only thing on the shore that is not going soft.`);
    this.say(undefined, `Every Lamplighter learns two things, the night they take the pole: how to light a lamp, and how to put one out.`);
    this.wait(1.2);
    this.act(() => audio.music('vespera'));
    this.queue.push({
      kind: 'wake',
      who: 'VESPERA',
      text: 'I said I would ask you once. I am sorry. I could do it for you. Gently. Unsing all of it, starting with them, so nobody has to watch. Nothing would hurt. You only have to not answer.',
      secs: 17,
      prompt: 'refuse her',
      on: (refused) => {
        audio.music(null);
        if (!refused) return this.releaseAtEdge();
        this.say('SERA', `No. Thank you. No.`, { left: 'sera', right: 'vespera' });
        this.say('VESPERA', `I know. I only had to ask. I’m glad you answered.`, { left: 'vespera', right: 'sera' });
        // What each side of it does, and what it costs, said once before it is asked.
        this.say(undefined, `She could lift the lantern. Every name in it would come back just as it was, and stay that way for as long as she held it up.`);
        this.say(undefined, `She could put it out. They would go back into the aether as seed, for whoever comes after, and her own name would go with them.`);
        this.queue.push({
          kind: 'choice',
          text: 'The lantern.',
          options: ['Hold: relight every name', 'Bloom: let it go out'],
          on: (i) => (i === 0 ? this.hold() : this.bloom()),
        });
      },
    });
  }

  /** Release, at the lantern: Vespera's offer, not answered. */
  private releaseAtEdge(): void {
    this.act(() => (this.aetherOver = true));
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.wait(1.6);
    this.say(undefined, `Sera does not answer. It is a very gentle voice, and the aether is very bright, and it is true that nothing hurts.`);
    this.wait(2);
    this.act(() => this.cue('unloved'));
    const gone = this.forgetting();
    this.say(undefined, `The song goes out over the shore, softly, beginning with the people round the fire.`);
    if (has('bryn')) this.say('BRYN', `Sera, the fire’s`, { left: 'bryn', right: 'sera' });
    gone('bryn');
    this.wait(1.4);
    this.say(undefined, `They stop knowing one another in the middle of a sentence, and go on being kind to strangers.`);
    if (has('linnet')) this.say(undefined, `Linnet looks at the book in her hands, and hopes whoever lost it comes back for it.`);
    gone('linnet');
    if (has('wren')) this.say(undefined, `Wren holds her hands up to the light. She thinks they are pretty.`);
    gone('wren');
    if (has('tollen')) this.act(() => audio.toll('knuckles', 1));
    if (has('tollen')) this.say(undefined, `A bell rings once, and does not ask what for.`);
    gone('tollen');
    this.wait(2.2);
    this.act(() => audio.music(null));
    this.say(undefined, `The aether comes up over a calm, empty sea. Nothing hurts. Nothing is loved.`);
    this.act(() => this.flags.add('release'));
    this.isleEnd();
  }

  /** Hold: refuse the bloom, and relight every name the party carries. */
  private hold(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.say(undefined, `Sera lifts the lantern over her head, and every name the company has carried comes back at once.`);
    this.act(() => {
      audio.toll('ever', 1);
      this.flags.add('eg:held');
    });
    this.wait(1.4);
    this.act(() => audio.scene('setDown', 1));
    this.say(undefined, `The Everkept settles back into the world as weight. The aether falls, sighing, the whole sea at once. The tide goes out and does not come back.`);
    this.wait(2);
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'night';
        // From here to the title, the same thirty-two seconds, exactly.
        this.cue('hold_loop');
      };
    });
    this.wait(1.6);
    this.say(undefined, `And Vell stands on its delta exactly as it was on the evening of the Reading: lit, every window, every bracket. Aubel is in her workshop with the door open. The baker’s lamp has six names on it.`);
    if (this.flags.has('wick')) this.say(undefined, `Maud Ferrow is at her window. Her husband’s lamp burns straight and steady, the way Sera left it.`);
    if (this.flags.has('amos:kept')) this.say(undefined, `In the Brine-House at Saltmere, Grandfather Salt is still talking. He will be talking for a long time.`);
    if (this.flags.has('grove:kept')) this.say(undefined, `On its hill, with no sea in it, the reef goes on singing in the voices it kept.`);
    if (this.flags.has('vesp:grief')) this.say(undefined, `Vespera takes the Reading back up. She sings her family’s names every year, and every year it is the first year.`);
    else this.say(undefined, `Vespera takes the Reading back up. She sings the names in the right order, every year, and does not know why her voice catches.`);
    if (this.flags.has('ilm_name')) this.say(undefined, `On the Row, Ilm is reading aloud. He does not lose a word. He does not find a new one, either.`);
    if (has('linnet')) this.say(undefined, `Linnet keeps her ledger. It never gets any shorter.`);
    if (has('wren')) this.say(undefined, `Wren’s hands are glass to the wrist. They will not get worse.`);
    if (has('tollen')) this.say(undefined, `Tollen rings the dusk. It is always the same dusk.`);
    this.say(undefined, `Nothing is lost. Nothing closes.`);
    this.wait(2.4);
    this.say(undefined, `At dusk Sera sits on the Ferry Steps with the lantern beside her, and the city behind her is a page of light.`);
    this.say(undefined, `Behind her, at the top of the Steps, Isk Marrow is holding a child born this spring. The child is clear as water. Its name will not stay.`);
    this.act(() => this.flags.add('hold'));
    this.isleEnd();
  }

  /** Bloom: let the lantern go out, willingly. Sera fades with Vell's names; then the epilogue, a year later. */
  private bloom(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    const loved = ['AUBEL', 'ELLIS FERROW', 'DACE ROOK'];
    if (this.flags.has('vesp:grief')) loved.push('ORLA VEY', 'TEAGUE VEY', 'LITTLE WIL');
    if (this.flags.has('amos:let')) loved.push('AMOS HARROW');
    if (this.flags.has('grove:let')) loved.push('YSOLDE ASHGRAFT');
    loved.push(this.flags.has('ilm_name') ? 'OSSIAN VAEL ILM' : 'ILM');
    this.say(undefined, `Sera holds the lantern out over the edge, and does not lift it.`);
    if (has('tollen')) {
      this.say('TOLLEN', `I’ll ring them. Once each. So they hear it going the right way.`, { left: 'tollen', right: 'sera' });
      for (const n of loved) {
        // A stroke for each syllable, and each name a little slower than the last.
        const slow = 0.55 + 0.06 * loved.indexOf(n);
        this.act(() => audio.toll('patched', SYLLABLES[n], slow));
        this.say('TOLLEN', `${n}.`, { left: 'tollen' });
      }
    } else {
      this.say(undefined, `There is no bell to ring them. Wren says them instead, quietly, every one, the way you would read a list to someone falling asleep.`);
      this.say('WREN', loved.map(titled).join('. ') + '.', { left: 'wren', right: 'sera' });
    }
    if (has('odalys')) {
      this.act(() => audio.scene('givenUp', 0));
      this.say(undefined, this.flags.has('odalys:said') ? `Odalys unwinds her wrappings, which have had nothing under them since the Ink Sea, and drops them in the fire.` : `Odalys unwinds her wrappings and drops them in the fire. What is left of the strangers’ names on her arm goes up as sparks, let go instead of kept, and the skin underneath is her own.`);
      // At the Kiln, Sera held them out to her like a coat.
      this.say('ODALYS', this.flags.has('kiln:wrappings') ? `You handed me these once, like a coat. I’m warm enough.` : `There. Nobody downwind of anybody.`, { left: 'odalys', right: 'sera', exprL: 'smile' });
    } else this.say(undefined, `On the Still, a woman glazing a pot stops and looks east for a moment, and does not know why. Her arms are bare. There is nobody written on them.`);
    if (has('linnet')) {
      this.act(() => audio.scene('givenUp', 1));
      this.say(undefined, `Linnet closes her ledger. She tears the pages out one at a time and gives them to the lantern, and the names she copied on the night of the Reading go home with Vell’s.`);
      this.say('LINNET', `I left a space for you. On the first page. I filled it in. (That one I am keeping.)`, { left: 'linnet', right: 'sera' });
    }
    if (has('bryn')) this.say('BRYN', `Effie says she’s having two. I’ve picked the name for the next one. No. You’ll not get it out of me.`, { left: 'bryn', right: 'sera' });
    this.say(undefined, `Sera’s hands are going clear. The lantern is getting heavy in them.`);
    this.say('WREN', `Give it here. Glass hands don’t burn.`, { left: 'wren', right: 'sera' });
    this.say(undefined, `Wren holds the lantern while Sera says Vell’s names one last time: the Row, the Steps, the Oil Market, the Court, every lamp on every bracket, in order, the way she was taught.`);
    this.wait(1.4);
    this.say(undefined, this.flags.has('wick') ? `There is one thing left. She did it first at Maud Ferrow’s window, an hour before she had a name. This time the wick is her own.` : `There is one thing left. She did it on the Ferry Steps, for Nan Tolly, with the hall’s oldest flame. This time the wick is her own.`);
    this.trimTheWick();
  }

  /** The last prompt in the game: the player trims Sera's own wick. It waits as long as it takes. */
  private trimTheWick(): void {
    this.queue.push({
      kind: 'wake',
      who: 'THE LANTERN',
      text: 'Trim the wick.',
      secs: 30,
      prompt: 'trim the wick',
      on: (trimmed) => {
        if (!trimmed) {
          this.say(undefined, `The flame stands there, waiting. Nobody else can do it.`);
          this.trimTheWick();
          return;
        }
        this.act(() => {
          this.lantern = false;
          this.flags.add('eg:trimmed');
          // Two fingers, and the flame thinning, with nothing round it; and then the whole of the song, this once.
          audio.scene('lastWick');
          this.leanTo(0);
          audio.music('hymn', { late: 5 });
        });
        this.say(undefined, `The flame goes small, and smaller, and is a point, and is not.`);
        this.say(undefined, `As the light goes, everyone still on the shore sings the hymn’s last line, the one Vespera stopped short of at the Reading: say the name and it stays lit.`);
        this.say(undefined, `Vell’s names go up into the aether as seeds, and Sera’s hands with them, and her sleeves.`);
        this.say('SERA', `Hold the light steady. Everything else is arithmetic.`, { left: 'sera', right: 'wren' });
        this.wait(1.6);
        this.say('SERA', `I did the arithmetic.`, { left: 'sera', right: 'wren', exprL: 'smile' });
        this.wait(2.4);
        this.say(undefined, `The aether falls back. Where the river was, it leaves new land.`);
        // Who there is to tell of, a year on: asked now, before the shore is emptied of them.
        const with_ = this.followers.map((f) => f.key);
        this.act(() => {
          this.fadeDir = 1;
          this.pending = () => {
            this.street = 'delta';
            this.light = 'day';
            this.x = 20;
            this.alone = true;
            // Sera went with the names: nobody of the company walks here; the delta is only looked at.
            this.past = true;
            this.followers.splice(0, this.followers.length);
            this.figures = [];
            this.quiet = true;
          };
        });
        this.wait(1.6);
        // The new land is looked at until the last of it has died away: nobody talks over that note.
        this.act(() => this.untilSung(with_));
      },
    });
  }

  /** How long the new land has been looked at while they sing, and whether whoever plays has asked to go on. (It is over a minute: after a while a key is answered, and the hymn sings on.) */
  private sung = 0;
  private heard = false;
  /** Stands still for as long as the hymn is sounding; at once, where nothing is. */
  private untilSung(with_: HeroKey[]): void {
    if (!audio.hearing('hymn') || this.heard) {
      this.sung = 0;
      this.epilogue(with_);
      return;
    }
    this.sung += 0.4;
    this.queue.unshift({ kind: 'wait', s: 0.4 }, { kind: 'do', fn: () => this.untilSung(with_) });
  }

  /** One year later, on the delta where Vell stood. */
  private epilogue(with_: HeroKey[]): void {
    this.say(undefined, `One year later.`);
    this.say(undefined, `Flowers grow on the delta where Vell stood. Each petal is faintly lettered, in a hand nobody can read. People have started calling them aetherblooms.`);
    this.say(undefined, `Isk Marrow goes round the Brine-House with her thumb wet. Lowen keeps her name now. So do the other ten. Then Effie’s second, an hour old, red-faced and loud. There is a name ready. Bryn chose it.`);
    this.say('ISK MARROW', `Sera.`, { left: 'isk' });
    this.act(() => audio.scene('nameSlips', 2));
    this.say(undefined, `It holds.`);
    if (this.flags.has('found:odalys') && !this.flags.has('offer_odalys')) {
      this.say(undefined, `Pell asks Odalys for a name. She thinks about it a long time, and gives him back his own.`);
      this.say('ODALYS', `You’ve been Pell for ten thousand years. Keep it on purpose.`, { left: 'odalys', right: 'pell' });
    } else this.say(undefined, `Pell ties the Quiet up at the new landing and sits a long time on the gunwale, as if waiting for somebody to ask him something.`);
    if (this.flags.has('first:held')) this.say(undefined, `The first name went out of the lantern with the rest. Pell took his hood off for it.`);
    if (this.flags.has('ilm_name')) this.say(undefined, `Where the Bellwold stood, a tree has grown, and the wind through it says a whole name: Ossian Vael Ilm.`);
    else this.say(undefined, `Where the Bellwold stood, a tree has grown, and the wind through it says Ilm. That is also enough.`);
    if (this.flags.has('vesp:grief')) this.say(undefined, `At the first new Reading, Vespera sings her family’s names once, Orla, Teague, Little Wil, and then lets the year close.`);
    if (this.flags.has('wick')) this.say(undefined, `Maud Ferrow is at the first Reading there, in her good coat, holding nobody’s hand and not minding.`);
    if (this.flags.has('amos:let')) this.say(undefined, `In the crowd of flowers on the delta there is one taller than the rest, the colour of salt. Bryn stops by it every morning.`);
    if (this.flags.has('grove:let')) this.say(undefined, `Glass seedlings have come up along the new shore, clear as water, humming four notes in the evenings.${this.flags.has('seed:done') ? ' Three of them are trees by now.' : ''}`);
    else if (this.flags.has('grove:kept')) this.say(undefined, `Out past the new shore the reef is still singing, under everything.`);
    if (this.flags.has('first:let')) this.say(undefined, `Out at sea the water is lighter than it has ever been. Pell says it is because nobody is holding it.`);
    const has = (k: HeroKey): boolean => with_.includes(k);
    if (has('linnet')) this.say(undefined, `Linnet has a new ledger. It is mostly spaces.`);
    if (has('wren')) this.say(undefined, `Wren has dug a bed with nothing in it yet. She tells it good evening.`);
    if (has('tollen')) this.say(undefined, `Tollen rings at dawn. Some mornings it is his own name. Some mornings it is somebody new.`);
    this.say(undefined, `On the Still, Annis Kell has the kettle on. Forty people are asking one another’s names${this.flags.has('letter:garden:read') ? ', and somebody has remembered who takes honey' : ''}.`);
    this.wait(2.4);
    this.act(() => {
      this.light = 'dusk';
    });
    this.wait(1.2);
    this.act(() => {
      this.flags.add('eg:lamp');
      // (As Sera's own was lit, at the Reading.)
      audio.sfx('nameLit');
    });
    this.say(undefined, `At dusk there is a single new lamp on the delta, cut with a name you never see. A page of light, laid open, with room on it.`);
    this.act(() => this.flags.add('bloom'));
    this.isleEnd();
  }

  private edgeHint(): string {
    if (this.street === 'delta' || this.flags.has('eg:lev')) return '';
    if (!this.flags.has('eg:d:fire')) return 'A last fire, on the last of the shingle.';
    return 'The aether is rising past the end of the shore.';
  }

  /** The Sea's Edge: lilac sky going to plum, the aether coming up past the end of the shingle, blooms of light in it. */
  private drawEdge(s: Screen, t: number, cam: number): void {
    // Lilac overhead going to plum at the shingle; along the horizon, the aether's own light, brighter toward the edge.
    const ex = 330 - cam;
    for (let y = 3; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const v = (y - 3) / (FEET - 4);
      let bg: number = bayerAt(x, y) < v * 1.25 ? INK.plum : y < 9 && bayerAt(x + 1, y) < (9 - y) / 7 ? INK.slate : INK.lilac;
      const glow = Math.max(0, 1 - Math.abs(y - 24) / 9) * Math.max(0, 1 - (ex - x) / 260);
      if (glow > 0 && bayerAt(x + 5, y + 2) < glow * 1.3) bg = bayerAt(x, y + 7) < glow * 0.8 ? INK.paper : INK.bone;
      s.set(x, y, ' ', INK.ink, bg);
    }
    openSky.drawn(s);
    if (sea.on && sea.vell) {
      // Evening, and Vell under it, as it was: the city is built, and this is only the night over it.
      this.bandSky(s, [[10, INK.ink], [16, INK.panel], [21, INK.slate], [47, INK.plum]]);
      for (let i = 0; i < 46; i++) {
        const x = Math.floor(hash(i, 23) * COLS);
        if (Math.sin(t + i) > -0.3) s.set(x, 4 + Math.floor(hash(i, 29) * 12), hash(i, 31) > 0.85 ? '+' : '.', hash(i, 31) > 0.85 ? INK.bone : INK.dust);
      }
    }
    // The aether rising: motes going up, thicker toward the edge.
    for (let i = 0; i < 90 && !sea.on; i++) {
      const wx = Math.floor(hash(i, 41) * 420);
      const x = wx - Math.round(cam * 0.6);
      if (x < 0 || x >= COLS) continue;
      const y = FEET - 2 - Math.floor((t * (1.2 + hash(i, 43) * 2) + hash(i, 47) * 40) % 40);
      if (y > 3 && hash(i, 53) < 0.4 + wx / 500) s.set(x, y, hash(i, 59) > 0.7 ? '*' : "'", hash(i, 61) > 0.6 ? INK.paper : INK.bone);
    }
    // Blooms of light opening in the air.
    for (let i = 0; i < 26 && !sea.on; i++) {
      const wx = 40 + Math.floor(hash(i, 67) * 380);
      const x = wx - Math.round(cam * 0.5);
      const y = 6 + Math.floor(hash(i, 71) * 20 + Math.sin(t * 0.4 + i) * 1.5);
      if (x < 2 || x >= COLS - 2) continue;
      // Each bloom opens and closes slowly: a bud, then petals, then a full flower of light.
      const open = (Math.sin(t * 0.5 + i * 1.7) + 1) / 2;
      s.set(x, y, '*', open > 0.5 ? INK.paper : INK.gold, open > 0.75 ? INK.gold : undefined);
      if (open > 0.25) {
        s.set(x - 1, y, '(', INK.paper);
        s.set(x + 1, y, ')', INK.paper);
      }
      if (open > 0.5) {
        s.set(x, y - 1, 'o', INK.bone);
        s.set(x, y + 1, 'o', INK.bone);
      }
      if (open > 0.75) {
        s.set(x - 2, y, '-', INK.bone);
        s.set(x + 2, y, '-', INK.bone);
      }
    }
    // The shingle, and where it stops: past 330 the world is the aether, bright, coming up.
    for (let x = 0; x < COLS && !sea.on; x++) {
      const wx = x + cam;
      if (wx > 330) {
        const bright = Math.min(1, (wx - 330) / 40);
        for (let y = 10; y < 48; y++) if (bayerAt(x, y) < bright * (0.4 + (y - 10) / 60)) s.set(x, y, hash(wx, y + Math.floor(t * 3)) > 0.85 ? "'" : ' ', INK.paper, bayerAt(x + 2, y) < bright * 0.5 ? INK.paper : INK.bone);
        continue;
      }
      for (let y = FEET - 1; y < 48; y++) s.set(x, y, hash(wx, y) > 0.75 ? '.' : hash(wx, y) > 0.55 ? ',' : ' ', INK.slate, y === FEET - 1 ? INK.dust : INK.panel);
    }
    // The Quiet at the landing, and Pell.
    for (let d = 0; d < 18 && !sea.on; d++) {
      const x = 0 + d - cam;
      if (x < 0 || x >= COLS) continue;
      s.set(x, FEET - 2, d === 0 || d === 17 ? (d ? '/' : '\\') : '_', INK.brass, INK.panel);
      s.set(x, FEET - 1, ' ', INK.ink, INK.brass);
    }
    if (6 - cam > -12 && 6 - cam < COLS) drawFolk(s, 6 - cam, FEET - FOLK_H, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, 'PELL');
    // The last fire, on the shingle.
    const fx = 104 - cam;
    if (sea.on && !sea.vell && !sea.over && fx > -14 && fx < COLS + 14) early.hold(() => lightFire(s, fx, FEET - 1));
    if (fx > -4 && fx < COLS + 4 && !sea.on) {
      for (let d = -3; d <= 3; d++) if (fx + d >= 0 && fx + d < COLS) s.set(fx + d, FEET - 2, d % 2 ? '=' : '-', INK.brass);
      for (let k = 0; k < 4; k++) {
        const x = fx + Math.round(Math.sin(t * 5 + k) * 1.2);
        const y = FEET - 3 - k;
        if (x >= 0 && x < COLS) s.set(x, y, k < 2 ? '^' : "'", k < 1 ? INK.gold : k < 3 ? INK.ember : INK.rose);
      }
    }
    if (!this.fight && !this.flags.has('eg:held') && this.lantern) {
      const rear = this.followers.reduce((m, f) => (this.facing > 0 ? Math.min(m, f.w.x) : Math.max(m, f.w.x)), this.x);
      const vx = Math.round(rear - this.facing * 16) - cam;
      if (vx > -30 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 28, t, 'idle');
    }
  }

  /** One year later: the delta where Vell stood, new land, lettered flowers; at dusk, one new lamp. */
  private drawDelta(s: Screen, t: number, cam: number): void {
    const dusk = this.light === 'dusk';
    for (let y = 3; y < 30; y++) for (let x = 0; x < COLS; x++) {
      const v = (y - 3) / 27;
      s.set(x, y, ' ', INK.ink, dusk ? (bayerAt(x, y) < v ? INK.rose : INK.plum) : bayerAt(x, y) < v ? INK.bone : INK.frost);
    }
    if (sea.on) return openSky.drawn(s, true);
    // The river, gone; a low line of new hills where it was.
    for (let x = 0; x < COLS; x++) {
      const top = 26 + Math.round(Math.sin((x + cam * 0.3) * 0.05) * 2);
      for (let y = top; y < 30; y++) s.set(x, y, ' ', INK.ink, dusk ? INK.slate : INK.sage);
    }
    for (let y = 30; y < 48; y++) for (let x = 0; x < COLS; x++) s.set(x, y, hash(x, y) > 0.8 ? ',' : ' ', dusk ? INK.slate : INK.teal, dusk ? INK.panel : INK.sage);
    // The aetherblooms: a flower head with a letter on each petal, everywhere, nodding; bigger nearer.
    for (let y = 31; y < 47; y += 3) for (let x = (y * 7) % 9; x < COLS - 2; x += 7 + (y % 3)) {
      const wx = x + Math.round(cam * (0.4 + (y - 30) / 30));
      if (hash(wx, y) < 0.3) continue;
      const sway = Math.round(Math.sin(t * 1.2 + wx * 0.3) * 0.6);
      const bg = [INK.gold, INK.rose, INK.lilac, INK.paper][Math.floor(hash(wx, y + 3) * 4)];
      const p1 = 'aeilmnorstuv'[Math.floor(hash(wx, y + 1) * 12)];
      const p2 = 'aeilmnorstuv'[Math.floor(hash(wx + 1, y + 1) * 12)];
      const hx = x + sway;
      // Petals are cells of colour with a letter on each; the heart is a darker eye.
      s.set(hx - 1, y, p1, dusk ? INK.lilac : INK.plum, dusk ? undefined : bg);
      s.set(hx, y, '*', dusk ? INK.rose : INK.ember, dusk ? undefined : INK.bone);
      s.set(hx + 1, y, p2, dusk ? INK.lilac : INK.plum, dusk ? undefined : bg);
      if (y + 1 < 48) s.set(x, y + 1, '|', dusk ? INK.slate : INK.teal);
      if (y + 2 < 48 && y > 38) s.set(x, y + 2, '|', dusk ? INK.slate : INK.teal);
    }
    // At dusk, one new lamp, lit, with a name cut in it that is never shown.
    if (this.flags.has('eg:lamp')) {
      const lx = 120 - cam;
      if (lx > 0 && lx < COLS - 3) {
        for (let y = FEET - 12; y < FEET; y++) s.set(lx, y, '|', INK.brass);
        s.set(lx - 1, FEET - 14, '[', INK.brass);
        s.set(lx, FEET - 14, '*', INK.gold);
        s.set(lx + 1, FEET - 14, ']', INK.brass);
        s.set(lx, FEET - 15, '^', INK.brass);
      }
    }
  }

  // ------------------------------------------------------------------ The First Name (side story, after Chapter 23)

  /**
   * The First Name: Pell takes the Quiet down through the clear water to the floor of the aether, where the first
   * thing ever sung has been held for ten thousand years. Pell tells his story on the way. Waking it is a fight met
   * at level 90 (a superboss, for a company that has grown that far); leaving it sleeping is always allowed.
   */
  static firstName(company: HeroKey[], vespera: boolean): Walk {
    const w = new Walk('bell');
    w.street = 'deep';
    w.light = 'night';
    w.x = 22;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.bellStage = 110;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = 90;
    if (vespera) w.flags.add('vesp:with');
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [];
    // Asleep: only the breath of the piece it is fought to.
    w.cue('deep');
    w.quiet = true;
    w.act(() => audio.sfx('pole'));
    w.say(undefined, `Pell does not put the rope out. He sets the pole down into the clear water, leans on it, and the Quiet goes under: not sinking, only going down, the way a boat goes along.`);
    w.say('PELL', `She was never a boat that floats. She’s a boat nobody named. The water can’t tell she’s there.`, { left: 'pell', right: 'sera' });
    w.say(undefined, `Under the Ink Sea the aether is clear and very deep. Letters go up past the hull like bubbles. A long way down there is a light, and the light is breathing.`);
    w.say(undefined, `The Quiet settles on the floor of it as if on a shore.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private firstTalk(id: string): void {
    const again = this.flags.has(`fn:${id}`);
    this.flags.add(`fn:${id}`);
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    if (id === 'd:pell') {
      if (this.flags.has('first:done')) return this.say('PELL', `Let’s go up. It’s lighter, going up.`, { left: 'pell', right: 'sera' });
      if (again) {
        this.say('PELL', `It’s tired, child. I can hear it from here. I always could.`, { left: 'pell', right: 'sera' });
        this.queue.push({
          kind: 'choice',
          text: 'Go back up?',
          options: ['Stay', 'Go back up'],
          on: (i) => {
            if (i === 1) this.act(() => this.leaveFirst());
          },
        });
        return;
      }
      this.say('PELL', `I was there when it was sung. Not a ferryman then. Not anything. Nobody was anything.`, { left: 'pell', right: 'sera' });
      this.say('PELL', `There was the aether, and all of us in it, and none of us had a name, because there was nothing to tell anyone apart from. Then some of us sang.`, { left: 'pell', right: 'sera' });
      this.say('PELL', `Everyone who would, at once. One sound. It wasn’t anyone’s name. It only said, here’s somebody. Everything after was sung off the end of it, the way you light a lamp off a lamp.`, { left: 'pell', right: 'sera' });
      this.say('SERA', `And you didn’t sing.`, { left: 'sera', right: 'pell' });
      this.say('PELL', `I told you we kept our mouths shut. I didn’t tell you why. I didn’t want to be told apart. That’s all it was.`, { left: 'pell', right: 'sera' });
      this.say('PELL', `They held it. You have to hold a thing you sing, or it goes. They held it so hard that when they were gone the holding went on without them. Ten thousand years. Nobody has ever once let it go.`, { left: 'pell', right: 'sera' });
    } else if (id === 'd:floor') {
      this.say(undefined, again ? `The pale lines, one over another, humming under her boots.` : `The floor of the aether is made of the first song: long pale lines laid one over another, like a stave nobody ever wrote notes on. Where Sera’s boots touch it, it hums.`);
      if (!again && has('tollen')) this.say('TOLLEN', `It’s the note under every bell I ever rang. I didn’t know it had a bottom.`, { left: 'tollen', right: 'sera' });
    } else if (id === 'd:threads') {
      this.say(undefined, again ? `Threads of light, going up into the dark. Some of them are hers.` : `Up close, things are coming off it: fine threads of light, going up into the dark, thousands of them. Every name ever sung was lit off one of those threads.`);
      if (!again) this.say(undefined, `Sera finds one going up past her, thin as a hair, and knows it without being told. It is the one her own name hangs from.`);
      if (!again && has('linnet')) this.say('LINNET', `Mine’s the thinnest thing I’ve ever seen. I could break it with a breath. (I won’t.)`, { left: 'linnet', right: 'sera' });
      if (!again && this.flags.has('vesp:with')) this.say('VESPERA', `I cut so many of these. I thought I was only singing.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    }
  }

  /** Back up the clear water, with nothing woken. The side story stays open. */
  private leaveFirst(): void {
    this.act(() => audio.sfx('pole'));
    this.say(undefined, `Pell leans on the pole, and the Quiet goes up the way it came down.`);
    this.say('PELL', `It’ll keep. That’s all it’s ever done.`, { left: 'pell', right: 'sera' });
    this.isleEnd();
  }

  private firstBeats(): void {
    if (this.quiet || this.queue.length || this.fight || this.flags.has('first:done')) return;
    if (this.x > 214 && !this.flags.has('fn:near')) {
      this.flags.add('fn:near');
      this.quiet = true;
      this.say(undefined, `It is lying along the floor of the aether, curled, the way something sleeps that has been tired for a very long time. It is enormous. Sera cannot see the end of it.`);
      this.say(undefined, `Its breathing is the whole sea going in and out. Every thread of light in the dark goes back to it.`);
      this.say('PELL', `That’s it. That’s the first one. It doesn’t know us. It doesn’t know anything; it’s only held.`, { left: 'pell', right: 'sera' });
      const low = this.followers.length ? Math.min(...this.followers.map((f) => inv.levels[f.key]?.lv ?? 1), inv.levels.sera?.lv ?? 1) : 1;
      if (low < 80) this.say('PELL', `If you wake it, you fight it. You’re not grown enough for that yet. I wouldn’t. But it isn’t mine to say.`, { left: 'pell', right: 'sera' });
      this.queue.push({
        kind: 'choice',
        text: 'Wake it?',
        options: ['Wake it', 'Let it sleep'],
        on: (i) => {
          if (i === 1) {
            this.say(undefined, `Sera steps back from it. It goes on breathing.`);
            this.act(() => {
              this.flags.delete('fn:near');
              this.x = 190;
              this.placeCompany(this.x, -1);
              this.quiet = false;
            });
            return;
          }
          this.say(undefined, `Sera lifts the lantern and says, out loud, the only thing anyone has ever said to it. It is not a word. It is the one sound.`);
          this.say(undefined, `It opens one eye, and the eye is the size of the dark.`);
          this.act(() => {
            this.flags.add('fn:woke');
            this.fight = { foes: ['firstname'], boss: 'firstname', lead: 'The first thing ever sung, awake.', sea: true, level: 90, ally: this.flags.has('vesp:with') ? 'vespera' : undefined };
          });
        },
      });
    }
  }

  private firstAfterFight(): void {
    this.say(undefined, `It does not die. It can’t; it was the first thing that was. It stops holding itself up, and lies down along the floor of the aether, and the light in it goes the colour of a lamp turned low.`);
    this.say('PELL', `There’s nobody left holding it but you. The lantern would take it. It’s been waiting for this one since the glass was cut.`, { left: 'pell', right: 'sera' });
    this.queue.push({
      kind: 'choice',
      text: 'The first name.',
      options: ['Hold it: into the lantern', 'Let it go'],
      on: (i) => {
        if (i === 0) {
          this.say(undefined, `Sera holds the lantern up, and the first name goes into it, all of it. The lantern does not get heavier. It gets steadier, the way a flame does out of the wind.`);
          this.say('PELL', `Better you than the dark, I suppose.`, { left: 'pell', right: 'sera' });
          this.act(() => {
            this.flags.add('first:held');
            inv.light = 100;
          });
        } else {
          this.say(undefined, `Sera sets the lantern down on the stave and says nothing. For the first time in ten thousand years, nobody is holding it.`);
          this.wait(1.6);
          this.act(() => audio.music(null));
          this.act(() => audio.scene('firstBreath'));
          this.say(undefined, `It lets out one breath, the whole aether going out at once, and does not take another.`);
          this.say(undefined, `Up above, everything is still there.`);
          this.say(undefined, `Pell puts his hood back. Under it, for a moment, there is a face, very old and quite ordinary. Then he puts the hood up again.`);
          this.say('PELL', `Well. That’s that, then.`, { left: 'pell', right: 'sera' });
          this.act(() => this.flags.add('first:let'));
        }
        this.say('PELL', i === 0 ? `Feel the water? It’s lighter. You’ve got it now, not the sea. The Quiet can go down anywhere.` : `Feel the water? It’s lighter. Nothing’s holding the sea shut any more. The Quiet can go down anywhere now.`, { left: 'pell', right: 'sera' });
        this.act(() => this.flags.add('first:done'));
        this.isleEnd();
      },
    });
  }

  private firstHint(): string {
    if (this.flags.has('first:done')) return '';
    if (!this.flags.has('fn:d:pell')) return 'Pell, by the Quiet, has something to say.';
    return 'At the far end, the light is breathing. Pell, by the Quiet, will take you back up.';
  }

  /** Under the Ink Sea: clear aether going down to a floor of pale lines, and the first name curled on it. */
  private drawDeep(s: Screen, t: number, cam: number): void {
    // Black overhead (the Ink Sea's underside), with the clear window they came down through; then down into deep blues.
    // Dithered all the way down, not in bands: black under the ink, deepening blues, and the first name's own light
    // coming up from the far end, so the water is lit from below where it lies.
    const stops: number[] = [INK.ink, INK.panel, INK.slate];
    const gx = 300 - cam;
    for (let y = 3; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const v = Math.min(stops.length - 1.001, ((y - 3) / (FEET - 4)) * (stops.length - 1) * 1.15);
      const i = Math.floor(v);
      let bg = bayerAt(x, y) < v - i ? stops[i + 1] : stops[i];
      const g = 1 - Math.hypot((x - gx) / 110, (y - 30) / 34);
      if (g > 0 && !sea.on) bg = bayerAt(x + 3, y) < g * 1.4 ? (bayerAt(x, y + 5) < g * 0.9 ? INK.lilac : INK.teal) : bg;
      s.set(x, y, ' ', INK.ink, bg);
    }
    const built = sea.on;
    const wx0 = 20 - Math.round(cam * 0.25);
    for (let y = 3; y < 6 && !built; y++) for (let x = wx0 - 9 + (y - 3) * 2; x <= wx0 + 9 - (y - 3) * 2; x++) if (x >= 0 && x < COLS) s.set(x, y, y === 3 ? '~' : ' ', INK.frost, INK.teal);
    // Letters going up like bubbles.
    for (let i = 0; i < 60 && !built; i++) {
      const x = Math.floor((hash(i, 11) * 600 - cam * (0.3 + hash(i, 13) * 0.5)) % COLS + COLS) % COLS;
      const y = FEET - 2 - Math.floor((t * (1 + hash(i, 17) * 2) + hash(i, 19) * 40) % 40);
      if (y > 3) s.set(x, y, 'AEILMNORSTUV'[i % 12], hash(i, 23) > 0.7 ? INK.frost : INK.dust);
    }
    // Threads of light going up from the far end, thicker toward it.
    for (let i = 0; i < 70 && !built; i++) {
      const wx = 150 + Math.floor(hash(i, 29) * 190);
      const x = wx - cam;
      if (x < 0 || x >= COLS) continue;
      const top = 4 + Math.floor(hash(i, 31) * 14);
      for (let y = top; y < FEET - 1; y++) if ((y + i) % 3 && hash(wx, y) > 0.35 - (wx - 150) / 600) s.set(x, y, (y + Math.floor(t * 2)) % 6 ? ':' : '.', hash(i, 37) > 0.6 ? INK.paper : INK.bone);
    }
    // The floor: the first song, pale lines laid one over another.
    for (let x = 0; x < COLS && !built; x++) {
      const wx = x + cam;
      for (let y = FEET - 1; y < 48; y++) {
        const line = (y - (FEET - 1)) % 2 === 0;
        s.set(x, y, line ? (hash(wx, y) > 0.92 ? '~' : '-') : ' ', (y + Math.floor(wx / 9)) % 3 ? INK.bone : INK.frost, INK.panel);
      }
    }
    // The Quiet, resting on the floor, and Pell beside her.
    for (let d = 0; d < 18 && !built; d++) {
      const x = 2 + d - cam;
      if (x < 0 || x >= COLS) continue;
      s.set(x, FEET - 3, d === 0 || d === 17 ? (d ? '/' : '\\') : '_', INK.brass, INK.panel);
      s.set(x, FEET - 2, ' ', INK.ink, INK.brass);
    }
    if (14 - cam > -12 && 14 - cam < COLS) drawFolk(s, 14 - cam, FEET - FOLK_H, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, 'PELL');
    // The first name, curled at the far end, breathing: drawn while it is asleep and not being fought.
    if (!this.fight && !built) {
      const done = this.flags.has('first:done');
      const cx = 300 - cam;
      const cy = 30;
      const br = Math.sin(t * (done ? 0.2 : 0.5)) * (done ? 0.5 : 1.5);
      const rx = 52 + br;
      const ry = 18 + br * 0.4;
      for (let y = 8; y < FEET - 1; y++) for (let x = Math.max(0, Math.floor(cx - rx)); x < Math.min(COLS, Math.ceil(cx + rx)); x++) {
        const d = Math.hypot((x - cx) / rx, (y - cy) / ry);
        if (d > 1) continue;
        // A curl, not rings: the groove winds in toward the heart, the way something sleeps wrapped round itself.
        const a = Math.atan2((y - cy) / ry, (x - cx) / rx) / (Math.PI * 2);
        const groove = ((d * 4.5 - a + t * 0.02) % 1 + 1) % 1 < 0.16;
        const bg = groove ? (d < 0.5 ? INK.lilac : INK.plum) : d < 0.3 ? (done ? INK.bone : INK.paper) : d < 0.62 ? INK.bone : d < 0.86 ? INK.lilac : bayerAt(x, y) < (1 - d) * 6 ? INK.lilac : INK.plum;
        s.set(x, y, groove && hash(x, y) > 0.8 ? '~' : ' ', INK.paper, bg);
      }
      // Its eye, shut: a line far up on the curl.
      for (let d = -4; d <= 4; d++) if (cx - 22 + d >= 0 && cx - 22 + d < COLS) s.set(cx - 22 + d, cy - 9, '-', INK.plum, INK.bone);
    }
    // Vespera, a little behind the company, if she came down with them.
    if (this.flags.has('vesp:with') && !this.fight) {
      const rear = this.followers.reduce((m, f) => (this.facing > 0 ? Math.min(m, f.w.x) : Math.max(m, f.w.x)), this.x);
      const vx = Math.round(rear - this.facing * 16) - cam;
      if (vx > -30 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 28, t, 'idle');
    }
  }

  // ------------------------------------------------------------------ Chapter 23: The Ink Sea

  /**
   * Chapter 23: the Ink Sea, under the red eclipse, where unmade names wash up. The Quiet goes out over black water
   * to islands of loose letters; Vespera is with them, and fights beside them on her own. The Leviathan rises, and is
   * read: every name the company knows on it peels a piece away.
   */
  static inkSea(company: HeroKey[], level: number, ilmLast: boolean, unmade = false): Walk {
    const w = new Walk('bell');
    w.street = 'inksea';
    w.light = 'dusk';
    w.x = 12;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', 'cake']) w.flags.add(f);
    if (ilmLast) w.flags.add('ilm:last');
    if (unmade) w.flags.add('unmade:all');
    w.bellStage = 100;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [];
    audio.music('inksea');
    w.quiet = true;
    w.say(undefined, `Past the river’s mouth the sea goes black. Not dark: black, the way ink is, and it takes the oar the way ink would. Overhead the sun has a disc across it, and the light that gets round the edge is red.`);
    w.say('PELL', `I’ve not been out this far since the start of it. Nobody has. There’s no fare out here. Nobody to pay it.`, { left: 'pell', right: 'sera' });
    w.say(undefined, `There are islands, low ones, and they are made of letters: loose letters, washed up and drifted together, the way wrack does on a beach.`);
    w.say('VESPERA', `This is where they come. Everything I ever unsang. I never came to look.`, { left: 'vespera', right: 'sera' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private inkTalk(id: string): void {
    const again = this.flags.has(`ink2:${id}`);
    this.flags.add(`ink2:${id}`);
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    if (id === 'd:boat') {
      this.say(undefined, `Pell, holding the Quiet against an island of letters with the pole. The ink won’t let go of it.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:letters') {
      this.say(undefined, again ? `Letters, drifted together. An M, a lot of Es.` : `Sera puts her hand into the letters. They are cold, and they hold the shapes of hands that cut them: a lamp-maker’s A, a clerk’s R, an E burned into stone.`);
      if (!again) this.say(undefined, `None of them spells anything. They were names once, all of them, and then they were unsung, and this is what is left: the letters, and no one to be them.`);
      // Nobody held them in the Choir: some of what the song took from the company washed up here.
      if (!again && this.flags.has('unmade:all')) {
        this.say(undefined, `Some of them are still warm. An S with a lamp-maker’s serif. A B, an R, a Y, in a hand Sera knows. Bits of the company, come out here on the tide after the Choir, when nobody was there to hold them.`);
        this.say('SERA', `Those are ours.`, { left: 'sera' });
        this.say(undefined, `She takes them, all she can find, and puts them in the lantern. They do not make anyone whole. They are not lost, either.`);
        this.act(() => this.flags.add('ink:kept'));
      }
    } else if (id === 'd:half') {
      this.say(undefined, `At the waterline the letters are moving, crawling together into half-words: MAR, ELLI, SOM. Trying to be someone again, and not knowing who.`);
      if (!again && has('linnet')) this.say('LINNET', `That middle one wants an S. I could finish a good many of them. (I have the other halves in the book.)`, { left: 'linnet', right: 'sera' });
    } else if (id === 'd:vespera') {
      if (this.flags.has('ink:done')) return this.say('VESPERA', this.flags.has('vesp:grief') ? `I keep saying their names, under my breath. To see if it still hurts. It does.` : `There ought to be three more in the boat. I don’t know who.`, { left: 'vespera', right: 'sera' });
      this.say('VESPERA', again ? `I’m only walking beside you. You don’t have to keep looking round to see if I’m still here.` : `I sang a city out from under itself. I remember doing it. I don’t remember why it seemed so kind.`, { left: 'vespera', right: 'sera', exprL: 'sad' });
      if (!again) this.say('VESPERA', `I had people. I can feel the shape of where they were. Like a tooth that’s gone.`, { left: 'vespera', right: 'sera', exprL: 'sad' });
    } else if (id === 'd:clear') {
      if (again) return this.say(undefined, `The clear water, going down. A long way down, there is a light.`);
      this.say(undefined, `In one place the ink is clear, a circle of it, like a window. Under it the water goes down a very long way, and at the bottom something is lit.`);
      this.say(undefined, `This is the place where the first name was said, once, and held, and never put down.`);
      if (this.flags.has('first:score')) this.say('SERA', `It’s what the Score was pointing at.`, { left: 'sera' });
      this.say('PELL', `Not today. Too deep for one breath of light. Some day, maybe.`, { left: 'pell', right: 'sera' });
      this.act(() => this.flags.add('first:open'));
    }
  }

  private inkBeats(): void {
    if (this.quiet || this.queue.length || this.fight) return;
    if (this.x > 110 && !this.flags.has('ink:kin')) {
      this.flags.add('ink:kin');
      this.quiet = true;
      this.say(undefined, `The half-words have noticed the lantern. They come up out of the ink toward it, the way the Echoes did in Vell, wanting to be read.`);
      this.act(() => {
        this.fight = { foes: ['letterkin', 'letterkin'], lead: 'Letters crawl up out of the ink toward the lantern.', sea: true, level: this.isleLevel, ally: 'vespera' };
      });
      return;
    }
    if (this.x > 196 && this.flags.has('ink:kinDone') && !this.flags.has('ink:brood')) {
      this.flags.add('ink:brood');
      this.quiet = true;
      this.say(undefined, `Something the length of a boat goes under the Quiet, and then several smaller somethings, written all over, come up the side of the island.`);
      this.act(() => {
        this.fight = { foes: ['brood', 'brood', 'letterkin'], lead: 'The Leviathan’s brood come up out of the ink.', sea: true, level: this.isleLevel, ally: 'vespera' };
      });
      return;
    }
    if (this.x > 250 && this.flags.has('ink:broodDone') && !this.flags.has('ink:lev')) {
      this.flags.add('ink:lev');
      this.quiet = true;
      this.act(() => {
        audio.music(null);
        audio.scene('inkRises');
      });
      this.say(undefined, `The ink heaves. Out of it, under the red eclipse, a serpent rises, written all over in names, coil after coil of them, more than the sea has room for.`);
      this.say(undefined, `Some of them you know.`);
      this.say('VESPERA', `I made that. One name at a time, for nine years.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
      this.act(() => {
        this.fight = { foes: ['leviathan'], boss: 'leviathan', lead: 'The Leviathan rises out of the Ink Sea.', sea: true, level: this.isleLevel, ally: 'vespera' };
      });
    }
  }

  private inkAfterFight(): void {
    const read = (id: string): boolean => this.flags.has(`read:${id}`);
    if (this.flags.has('ink:lev')) return this.afterLeviathan();
    if (this.flags.has('ink:brood')) {
      this.flags.add('ink:broodDone');
      this.say(undefined, `They go back under. The big one does not come up. Not yet.`);
    } else {
      this.flags.add('ink:kinDone');
      this.say(undefined, `The letters fall apart again on the shingle of other letters, and lie still.`);
    }
    void read;
    this.act(() => (this.quiet = false));
  }

  private afterLeviathan(): void {
    this.laidDown = true;
    const read = (id: string): boolean => this.flags.has(`read:${id}`);
    const family = read('vesp_mother') && read('vesp_father') && read('vesp_brother');
    this.say(undefined, `The Leviathan goes down into the ink in pieces, coil by coil, and the letters it was made of spread out on the black water like a slick, and go still.`);
    if (read('dace')) this.act(() => audio.scene('poleFalls'));
    if (read('dace')) this.say(undefined, `Far behind them, on a stair in the Drowned Choir, a lamp-pole falls over. Somewhere, a boy’s voice says: Sera. You ran.`);
    if (read('ilm_whole')) {
      this.say(undefined, `In the lantern, among all the others, three words burn that were not there this morning. Ossian Vael Ilm. Sera did not let them go out over the water. She is not going to.`);
      this.act(() => this.flags.add('ilm_name'));
    } else if (this.flags.has('ilm:last')) this.say(undefined, `Somewhere in the slick, among the loose letters, is what was left of Ilm’s name. Nobody read it. The ink closes over it.`);
    // The forty-one, read off it by the one who pressed them.
    if (read('forty_one') && this.followers.some((f) => f.key === 'odalys')) {
      this.say(undefined, `Odalys is sitting on the shingle of letters with her sleeve rolled up. The skin of her arm is her own, wrist to shoulder.`);
      this.say('ODALYS', `I said them. All of them. I thought they would come back up on me after. They didn’t.`, { left: 'odalys', right: 'sera' });
      this.say('PELL', `There was never a fare on those. You paid it anyway.`, { left: 'pell', right: 'odalys' });
      this.act(() => this.flags.add('odalys:said'));
    }
    if (family) {
      this.say(undefined, `Vespera is sitting in the bottom of the Quiet with her hands over where her face was.`);
      this.say('VESPERA', `Orla. Teague. Little Wil.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
      this.say('VESPERA', `Oh. It’s heavy. I’d forgotten it was heavy because I loved them.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
      this.wait(1.6);
      this.say('SERA', `You could put it down again. Nobody would blame you. I wouldn’t.`, { left: 'sera', right: 'vespera' });
      this.say('VESPERA', `No. I’ll carry it. It’s the only thing of theirs I have.`, { left: 'vespera', right: 'sera' });
      this.act(() => this.flags.add('vesp:grief'));
    } else {
      this.say(undefined, `Vespera watches the letters spread on the water. Some of them were hers. She does not know which, and does not ask.`);
    }
    // The clear water can be come back to, whether or not anyone had the time to look into it (the side story The First Name).
    if (!this.flags.has('first:open')) {
      this.say('PELL', `There was a clear place, back there. You were busy. It goes down a long way, and there’s a light in it.`, { left: 'pell', right: 'sera' });
      this.act(() => this.flags.add('first:open'));
    }
    this.act(() => {
      this.flags.add('ink:done');
      audio.music('sera');
    });
    this.wait(1.2);
    this.say(undefined, `East of here the black water runs to an edge, and past the edge the aether is coming up. The Sea’s Edge.`);
    this.say('PELL', `I’ll take you to it.`, { left: 'pell', right: 'sera' });
    this.isleEnd();
  }

  private inkHint(): string {
    if (this.flags.has('ink:done')) return '';
    if (!this.flags.has('ink:kinDone')) return 'Islands of loose letters. Vespera is with the company.';
    if (!this.flags.has('ink:broodDone')) return 'Further out, the islands are moving.';
    return 'Something very large is under the ink, at the far end.';
  }

  /** The Ink Sea: black water under a red eclipse, and islands of loose letters. */
  private drawInkSea(s: Screen, t: number, cam: number): void {
    // The sky: red at the rim, black overhead, and the eclipsed sun with its corona.
    // Bands from black overhead to ember at the rim, each seam dithered into the next so they do not read as stripes.
    const bands: Array<[number, number]> = [[7, INK.ink], [11, INK.panel], [15, INK.plum], [19, INK.rose], [22, INK.ember]];
    for (let b = 0, y = 3; b < bands.length; b++) {
      const [to, ink] = bands[b];
      const next = bands[b + 1]?.[1];
      for (; y < to; y++) for (let x = 0; x < COLS; x++) {
        const seam = next !== undefined && y === to - 1 && (x + y) % 2 === 0;
        const near = next !== undefined && y === to - 2 && hash(x, y) > 0.8;
        s.set(x, y, seam ? ':' : near ? '.' : ' ', next ?? ink, ink);
      }
    }
    if (sea.on) for (let y = 22; y < 28; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, INK.ember);
    openSky.drawn(s, true);
    const sx = 116 - Math.round(cam * 0.04);
    const sy = 9;
    for (let y = 3; y < 18 && !sea.on; y++) for (let x = sx - 16; x <= sx + 16; x++) {
      if (x < 0 || x >= COLS) continue;
      const r = Math.hypot((x - sx) / 2, y - sy);
      if (r < 3.4) s.set(x, y, ' ', INK.ink, INK.ink);
      else if (r < 4.4) s.set(x, y, (Math.floor(t * 3) + x + y) % 3 === 0 ? '*' : ' ', INK.gold, INK.ember);
      else if (r < 6.5 && hash(x, y + Math.floor(t)) > 0.55) s.set(x, y, '.', INK.rose);
    }
    // The sea: black, flat, with dull red where the eclipse catches it.
    for (let y = sea.on ? 28 : 22; y < 48; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + Math.round(cam * (0.3 + (y - 22) / 40));
      const glint = hash(Math.floor((wx + t * 2) / 2), y) > (y < 26 ? 0.9 : 0.96);
      s.set(x, y, glint ? '-' : ' ', y < 26 ? INK.rose : INK.plum, INK.ink);
    }
    // Far off, letters floating on the water.
    for (let i = 0; i < 46 && !sea.on; i++) {
      const x = Math.floor((hash(i, 3) * 900 - cam * 0.5 + t * 1.5) % COLS);
      const y = 23 + Math.floor(hash(i, 5) * 10);
      if (x >= 0 && x < COLS) s.set(x, y, 'AEIMNORSTLV'[i % 11], hash(i, 7) > 0.5 ? INK.dust : INK.slate, INK.ink);
    }
    // The islands of letters the company walks on: low heaps, with the clear water between two of them.
    const ground = (wx: number): number => {
      if (wx > 168 && wx < 186) return 99;
      return FEET - 1 - Math.round(1.5 + Math.sin(wx * 0.07) * 1.2);
    };
    for (let x = 0; x < COLS && !sea.on; x++) {
      const wx = x + cam;
      const top = ground(wx);
      if (top === 99) {
        // The clear water: a window down, with a light a long way below.
        for (let y = FEET - 2; y < 48; y++) {
          const deep = y - (FEET - 2);
          // Clear water going down: teal under the surface, darker below, and one far point of light at the bottom.
          const point = y === 47 && Math.abs(wx - 177) < 1;
          const bg = deep === 0 ? INK.teal : deep < 2 ? INK.slate : INK.panel;
          s.set(x, y, deep === 0 ? '~' : point ? '*' : hash(wx, y + Math.floor(t * 2)) > 0.88 ? '.' : ' ', point ? INK.paper : INK.frost, bg);
        }
        continue;
      }
      for (let y = top; y < 48; y++) {
        const h = hash(wx, y);
        s.set(x, y, 'ABCDEFGHIKLMNOPRSTUVWY'[Math.floor(h * 22)], h > 0.7 ? INK.bone : h > 0.35 ? INK.dust : INK.slate, y === top ? INK.panel : INK.ink);
      }
    }
    // The Quiet, held against the first island.
    const qx = 0 - cam;
    for (let d = 0; d < 16 && !sea.on; d++) {
      const x = qx + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, FEET - 2, d === 0 || d === 15 ? (d ? '/' : '\\') : '_', INK.brass, INK.ink);
      s.set(x, FEET - 1, ' ', INK.ink, INK.brass);
    }
    // Vespera, walking with them: a veil a little behind the company's line, not in it. Not while she is in a fight.
    if (!this.fight) {
      const rear = this.followers.reduce((m, f) => (this.facing > 0 ? Math.min(m, f.w.x) : Math.max(m, f.w.x)), this.x);
      const vx = Math.round(rear - this.facing * 16) - cam;
      if (vx > -30 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 28, t, 'idle');
    }
    // The Leviathan, before it is fought: three humps of written serpent far out, rising and going under.
    if (this.flags.has('ink:kinDone') && !this.flags.has('ink:lev') && !sea.on) {
      const letters = 'OSSIANVAELDACEAUBELORLATEAGUEWIL';
      for (let k = 0; k < 3; k++) {
        const cx = 120 + k * 14 - Math.round(cam * 0.35);
        const rise = 2.6 + Math.sin(t * 0.7 + k * 1.3) * 1.2;
        for (let d = -6; d <= 6; d++) {
          const x = cx + d;
          if (x < 0 || x >= COLS) continue;
          const top = Math.round(23.5 - rise * Math.sqrt(Math.max(0, 1 - (d / 6.5) ** 2)));
          // Only the arch shows: its written back, and a dark band of body under it; the ink hides the rest.
          s.set(x, top, letters[(k * 13 + d + 6) % letters.length], INK.bone, INK.plum);
          if (top + 1 <= 23) s.set(x, top + 1, hash(x, k) > 0.7 ? '.' : ' ', INK.lilac, INK.panel);
        }
      }
    }
  }

  /** The song turned on the company: how far their names have greyed (0 to 1), and where it stands. */
  private unsung = 0;
  private unsungTo = 0;

  /**
   * Chapter 22: the Drowned Choir, risen at the river's mouth. The climb, every chapter coming back on it, the three
   * voices at the organ, Vespera at the rose window, Ilm's last words, and her name sung forward.
   */
  static choir(company: HeroKey[], level: number, cinder: boolean, story: string[] = []): Walk {
    const w = new Walk('bell');
    w.street = 'nave';
    w.light = 'night';
    w.x = 10;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', 'cake']) w.flags.add(f);
    if (cinder) w.flags.add('cinder:held');
    for (const f of story) w.flags.add(f);
    w.bellStage = 90;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    // Tamsin and the Waystone's keepers belong to the nave, and are drawn with it.
    w.figures = [];
    // The song is a long way over their heads. (Under the floor there is an older one, and in the loft there is her: see go.)
    audio.music('mouth');
    w.quiet = true;
    w.say(undefined, `The doors of the Drowned Choir stand open, as Annis said they would. Inside, the sea is still running off the walls, and the nave goes up into the dark further than the lantern reaches.`);
    w.say(undefined, `Somewhere above, voices are singing the names of the world, steadily, the way a tide goes out. There is nobody singing them.`);
    w.say('PELL', `I’ll be on the steps. However long.`, { left: 'sera', right: 'pell' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private choirTalk(id: string): void {
    this.lookedAt = id;
    const again = this.flags.has(`ch2:${id}`);
    this.flags.add(`ch2:${id}`);
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    if (id === 'd:boat') {
      this.say(undefined, `Pell, on the Choir’s steps, with the pole across his knees and the Quiet tied to a gargoyle.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:tamsin') {
      if (!again) {
        this.say('TAMSIN QUILL', `Sera Vell. I had a feeling. Mind the puddles, the whole floor’s been under the sea.`, { left: 'tamsin', right: 'sera' });
        // She asked for it to be said to her, wherever they met.
        if (this.flags.has('tamsin:done')) this.say('SERA', `Posy.`, { left: 'tamsin', exprL: 'smile', right: 'sera' });
        this.say('TAMSIN QUILL', `End of the world. Prices are firm.`, { left: 'tamsin', right: 'sera', exprL: 'smile' });
      } else this.say('TAMSIN QUILL', `Still firm.`, { left: 'tamsin', right: 'sera' });
      this.act(() => (this.request = 'shop'));
    } else if (id === 'd:waystone') {
      this.say(undefined, again ? `The Waystone, and its three keepers, burning steadily.` : `A Waystone, set in the floor of the nave, older than the Choir. Three wick-men stand round it with their wicks lit, facing outward, the way the Lamplighters stood watch on the Row.`);
      if (!again) {
        this.say(undefined, `They were lit from the hall’s oldest flame. Somebody has carried it a long way, and kept it trimmed.`);
        this.say('SERA', `Nan.`, { left: 'sera' });
      }
      this.say(undefined, `The company sits a while inside the ring of them, and gets its breath, and its strength.`);
      this.act(() => (this.request = 'rest'));
    } else if (id === 'd:wardens') {
      this.say(undefined, again ? `The Wardens go on singing. One of them is singing a name from Copper Lane, among a great many others.` : `High in the nave, veils hang in the air with nothing in them, and sing: the Wardens, the old roll of the Choir, keeping on out of habit.`);
      if (!again && has('linnet')) this.say('LINNET', `They’re on the Ts. (They’ve been on the Ts since the Flood. There are a great many Ts.)`, { left: 'linnet', right: 'sera' });
    } else if (id === 'd:down') {
      this.say(undefined, `A stair goes down under the nave, carved, and not by the Choir.`);
      this.go('undercroft', 14, 1);
    } else if (id === 'd:up') {
      if (!this.flags.has('ch2:echo')) return this.say(undefined, `The great stair goes up into the dark. Something is standing on it, a long way up, saying the same thing over and over.`);
      this.say(undefined, `The great stair, up to the organ loft.`);
      this.go('loft', 14, 1);
    } else if (id === 'd:back') {
      if (this.street === 'loft') this.go('nave', 330, -1);
      else this.go('nave', 120, 1);
    } else if (id === 'd:shapes') {
      this.say(undefined, `The Undercroft is the Choir’s first hall, and it is not carved in letters. It is carved in Lethe’s shapes, the ones the children on the Still draw without knowing what they are.`);
      if (!again && has('ilm')) this.say('ILM', `The Choir was built on top of this. We were told it was a crypt. It is older than writing.`, { left: 'ilm', right: 'sera' });
    } else if (id === 'd:song') {
      this.say(undefined, `Along one wall, a frieze: the releasing song, as it was first sung. People stand in a line and pass something from hand to hand, and the last of them opens their hands over water.`);
      this.say(undefined, `It is the hymn backwards, the way Vespera sang it at the Reading. But the people in the frieze are not empty afterwards. Something comes up where they stood.`);
      if (!again) this.say(has('wren') ? 'WREN' : 'BRYN', has('wren') ? `Seed. They’ve carved seed coming up.` : `There’s something growing out of the water. Look.`, { left: has('wren') ? 'wren' : 'bryn', right: 'sera' });
      this.act(() => this.flags.add('ch2:releasing'));
    } else if (id === 'd:turning') {
      if (again) return this.say(undefined, `The Turning. The ink on the walls is a thousand years old and has not run.`);
      this.say(undefined, `The Turning: a sealed choir loft, the seal broken by the sea. Here the cantors who voted to Hold, a thousand years ago, wrote down why, on the walls, all of them, in their own hands.`);
      this.say(undefined, `“I had a daughter. I will not be the one who lets her go.”`);
      this.say(undefined, `“If we let them go, who will know they were ever loved? Not us. We will have let them.”`);
      this.say(undefined, `“We are tired. We are going to hold on anyway. Forgive us, whoever comes after.”`);
      this.say(has('linnet') ? 'LINNET' : 'SERA', has('linnet') ? `They wrote it down so it would be true. (I’ve done that.)` : `The daughter. Nobody wrote her name.`, has('linnet') ? { left: 'linnet', right: 'sera' } : { left: 'sera' });
    } else if (id === 'd:cell') {
      if (again) return this.say(undefined, `Ilm’s cell. A cot, a stool, and a book with a broken spine.`);
      this.say(undefined, `A cell, very small. A cot, a stool, a window with the sea still running down it. A book on the stool with a broken spine.`);
      this.say(undefined, `It is a primer, the first book a cantor sings from. Every name in it is written twice: once forward, and once, smaller, backward underneath, the way you would practise a scale up and down.`);
      if (has('ilm')) {
        this.say('ILM', `Mine. I taught her from it. Up and down, so the voice knows both ways and chooses.`, { left: 'ilm', right: 'sera', exprL: 'sad' });
        this.say('ILM', `After the fever she chose. Three names, her own family, and I wouldn’t let her put them down. I made her sing them every year. I thought I was keeping them for her.`, { left: 'ilm', right: 'sera', exprL: 'sad' });
        this.say('ILM', `The book I carry is another like it, with the backward lines cut out. I did it myself, the night I left. You can see the stubs.`, { left: 'ilm', right: 'sera' });
      } else this.say(undefined, `Inside the cover, in a careful young hand: VESPERA, HER BOOK. And under it, in an old one: ILM, WHO TAUGHT HER BOTH WAYS.`);
    } else if (id === 'd:organ') {
      if (again) return this.say(undefined, `The Organ of Names breathes in and out. The floor shakes with it.`);
      this.say(undefined, `The Organ of Names: the machine that sings the world’s names to keep them held. Its pipes do not go up. They go down, through the floor of the loft, through the nave, through the Undercroft, and on down.`);
      this.say(undefined, `Into Old Lethe. That is where the weight goes. Every name the world will not put down is pressed into the dark under the river, a little deeper every year.`);
      if (!again && has('odalys')) this.say('ODALYS', `It’s a kiln. It’s a kiln the wrong way up.`, { left: 'odalys', right: 'sera' });
    } else if (id === 'd:score') {
      this.say(undefined, again ? `The fragment of the First Score, pinned under a candlestick.` : `On the organ’s music desk, under a candlestick, a fragment of very old paper: the First Score. Most of it has gone, and what is left is less a tune than a direction.`);
      if (!again) this.say(undefined, `It points east, past the river’s mouth, out over the Ink Sea, to the place where the first name was said. Under it someone has written: the name is still there. Nobody has ever put it down.`);
      this.act(() => this.flags.add('ch2:score'));
    }
  }

  private choirBeats(): void {
    if (this.quiet || this.queue.length || this.fight) return;
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    // The nave: the drowned come up out of the floor where the sea left them.
    if (this.street === 'nave' && this.x > 196 && !this.flags.has('ch2:sunken')) {
      this.flags.add('ch2:sunken');
      this.quiet = true;
      this.say(undefined, `The floor of the nave is still a foot under water. Something stands up out of it, and then two more. The Sunken: Smoothfaces and Brined, once, until the sea took them in.`);
      this.act(() => {
        this.fight = { foes: ['drowned', 'drowned', 'drowned'], lead: 'The Sunken stand up out of the flooded nave.', sea: true, level: this.isleLevel };
      });
      return;
    }
    // The great stair: Dace's Echo, the first voice the company ever met in the dark.
    if (this.street === 'nave' && this.x > 300 && this.flags.has('ch2:sunkenDone') && !this.flags.has('ch2:echoMet')) {
      this.flags.add('ch2:echoMet');
      this.quiet = true;
      this.say(undefined, `Halfway up the great stair a veil is standing with a lamp-pole, saying the same thing in a boy’s voice.`);
      this.say('AN ECHO', `Sera, run. Sera, run. Sera, run.`);
      this.wait(1.2);
      this.say(undefined, `It is the last thing Dace Rook said, on the night of the Reading. It has come all this way to say it.`);
      if (has('bryn')) this.say('BRYN', `That’s the lamp-boy. That’s his voice. Oh, Sera.`, { left: 'bryn', right: 'sera', exprL: 'sad' });
      this.act(() => {
        this.fight = { foes: ['echo', 'drowned', 'drowned'], names: ['dace'], lead: 'Dace’s Echo comes down the stair, and the Sunken with it. Say his name to it, and it can give his voice back.', sea: true, level: this.isleLevel };
      });
      return;
    }
    // The loft: what followed them up the stair, and who came up behind it.
    if (this.street === 'loft' && this.x > 60 && !this.flags.has('ch2:burnt')) {
      this.flags.add('ch2:burnt');
      this.quiet = true;
      this.say(undefined, `Behind them the stair is filling. More of the Sunken are coming up it, a great many, out of the flooded nave.`);
      this.say(undefined, `And something else is coming up behind those: grey people with their names burned off them, carrying brands. The Nameburnt.`);
      if (this.flags.has('cinder:held')) {
        this.say('AMA', `Go on. We’ll have the stair.`, { left: 'cinder', right: 'sera' });
        this.say(undefined, `They stand on the top step, in the edge of the lantern’s light, with their backs to the company. In the light they know who they are standing next to, and they say so, name by name.`);
        this.say('AMA', `Tor. Wenna. Hale. Sef. Go on, Sera.`, { left: 'cinder', right: 'sera' });
      } else {
        this.say(undefined, `They stand on the top step, in the edge of the lantern’s light, with their backs to the company, and hold it. They have no names to say to each other. In the light they look at each other’s faces anyway.`);
        this.say('A NAMEBURNT', `We’ll have the stair.`);
      }
      this.act(() => {
        this.quiet = false;
      });
      return;
    }
    // The organ loft: the three voices.
    if (this.street === 'loft' && this.x > 256 && !this.flags.has('ch2:voices')) {
      this.flags.add('ch2:voices');
      this.quiet = true;
      this.say(undefined, `In the organ loft three veils rise out of the choir stalls on long throats, with masks for faces, and take up the parts they sang at the Reading.`);
      this.say(undefined, `Vespera’s choir-sisters. They sang beside her the night the city went out.`);
      this.act(() => {
        this.fight = { foes: ['voices'], boss: 'voices', lead: 'The three voices take up their parts.', sea: true, level: this.isleLevel };
      });
      return;
    }
    // The rose window: Vespera, the Choir.
    if (this.street === 'loft' && this.x > 322 && this.flags.has('ch2:voicesDone') && !this.flags.has('ch2:choir')) {
      this.flags.add('ch2:choir');
      this.quiet = true;
      this.act(() => audio.music(null));
      this.say(undefined, `At the rose window, with the lilac light coming through her, Vespera is singing.`);
      this.say(undefined, `The veil is down. Three masks on long throats are fanned round the place where her head should be: the faces the company saw for a breath at the Court, the night it began.`);
      this.say('VESPERA', `You came. Show me the third thing, then. I’ll sing until you do.`, { left: 'vespera', right: 'sera' });
      this.act(() => {
        this.fight = { foes: ['vespera2'], lead: 'Vespera, the Choir, at the rose window.', sea: true, level: this.isleLevel };
      });
    }
  }

  private choirAfterFight(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    if (this.flags.has('ch2:choir')) {
      this.flags.add('ch2:after');
      return this.unsingThem();
    }
    if (this.flags.has('ch2:voices')) {
      this.flags.add('ch2:voicesDone');
      this.say(undefined, `The masks go down into their veils. The organ goes on breathing.`);
      this.act(() => (this.quiet = false));
      return;
    }
    if (this.flags.has('ch2:echoMet')) {
      this.flags.add('ch2:echo');
      this.say(undefined, `The stair is quiet. On the step where the Echo stood there is a lamp-pole, and nothing else.`);
      if (has('bryn')) this.say('BRYN', `Two words, and he got them to you. I’d have liked that boy.`, { left: 'bryn', right: 'sera' });
      this.act(() => (this.quiet = false));
      return;
    }
    this.flags.add('ch2:sunkenDone');
    this.say(undefined, `They go back down into the water, and lie still. The sea runs off the walls and over them.`);
    this.act(() => (this.quiet = false));
  }

  /** The song turned on the company; Ilm holds them while it runs, if Ilm is there to. */
  private unsingThem(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.quiet = true;
    this.say(undefined, `Vespera is not beaten. She stops fighting, and turns her song on them, all of them, at once.`);
    this.act(() => {
      this.unsungTo = 1;
      audio.music('backwards');
    });
    this.wait(2.2);
    this.say(undefined, `Sera reaches for Bryn’s name and finds the space where it goes. She cannot read her own on her own coat.`);
    if (has('ilm')) {
      this.say(undefined, `Ilm opens his book.`);
      this.say('ILM', `I wouldn’t let her put them down, and I was wrong.`, { left: 'ilm', right: 'vespera', exprL: 'sad' });
      this.say('ILM', `I won’t make you hold on either. I’ll only hold you long enough to choose.`, { left: 'ilm', right: 'sera' });
      // The memory Sera gave him back in the Registry (Chapter 17) is how he reads now.
      if (this.flags.has('reg:gave:row')) this.say(undefined, `He is out of breath, and he does not stop.`);
      else if (this.flags.has('reg:gave:water')) this.say(undefined, `He does not lose a word.`);
      else if (this.flags.has('reg:gave:bell')) this.say(undefined, `He leaves none of it out.`);
      this.act(() => {
        this.unsungTo = 0.35;
        this.cue('ilm_last');
      });
      const names = ['sera', ...this.followers.map((f) => f.key).filter((k) => k !== 'ilm')] as HeroKey[];
      names.forEach((k, i) => {
        this.say('ILM', `${NAME_OF[k] ?? k.toUpperCase()}.`, { left: 'ilm' });
        // At every page somebody stops playing, until it is only him.
        if (i < names.length - 1) this.act(() => this.leanTo((i + 1) / names.length));
      });
      this.act(() => {
        this.cue('ilm_held');
        audio.scene('pagesGo', names.length);
      });
      this.say(undefined, `One name to a page, forward, and each page goes blank as he turns it. He reads until the book is empty, and holds the last of them in his mouth while the song runs.`);
      this.wait(1.6);
      this.act(() => {
        // Nothing is played now until her name is.
        audio.music(null);
        audio.scene('frostGoes');
        this.flags.add('ilm:last');
        const i = this.followers.findIndex((f) => f.key === 'ilm');
        // Where he stood: the frost is the shape of him, in his place in the line.
        const at = i >= 0 ? Math.round(this.followers[i].w.x) : this.x - 20;
        if (i >= 0) this.followers.splice(i, 1);
        this.figures.push({ kind: 'folk', id: 'frost', x: at, style: FROST_ILM, name: '', thin: 0.15 });
      });
      this.say(undefined, `Then the book is empty. Ilm is frost on the floor of the loft, in the shape of a man reading.`);
      this.wait(2);
      this.act(() => {
        const f = this.figures.find((g) => g.id === 'frost');
        if (f) f.thin = 0.75;
      });
      this.say(undefined, `And then not even that.`);
      this.act(() => {
        this.figures = this.figures.filter((g) => g.id !== 'frost');
      });
    } else {
      this.say(undefined, `Nobody holds them. There is nobody left who could.`);
      this.say(undefined, `The song goes through them like water through a net. Afterwards they know where they are and what they came for, and not much else. Bryn calls Sera “Lantern”. Sera calls her nothing at all.`);
      this.act(() => {
        this.flags.add('unmade:all');
        this.unsungTo = 0.7;
      });
    }
    this.wait(1.2);
    this.say(undefined, `The reversed song is still running through the world. It stops only if a whole name is sung forward, with no gap.`);
    this.say(undefined, `There is one name everyone in Vell knows the shape of: cut into a lamp on Lampwrights’ Row, the street that remembered its name. It has not gone out, even under the sea. Hers.`);
    this.say('SERA', `Ves. Per. A. One each. No gap.`, { left: 'sera' });
    this.act(() => this.singHer(0));
  }

  /** Her name, sung forward, a syllable each: Sera, then Bryn, then Tollen's bell (or Sera, if there is no bell). */
  private singHer(at: number): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    const bell = has('tollen');
    const who = at === 0 ? 'SERA' : at === 1 ? (has('bryn') ? 'BRYN' : 'SERA') : bell ? 'TOLLEN' : 'SERA';
    const syl = ['VES', 'PER', 'A'][at];
    this.queue.push({
      kind: 'wake',
      who: `${who}, ${at === 2 && bell ? 'RINGING' : 'SINGING'}`,
      text: at === 0 ? `The first syllable. Then the next has to come before this one stops.` : at === 1 ? `Pass it on. Before it stops.` : bell ? `The last of it. He has been waiting all his life to be rung for something.` : `The last of it, and no bell to carry it. Sera sings it herself.`,
      secs: at === 0 ? 8 : 3.2,
      prompt: `${at === 2 && bell ? 'ring' : 'sing'} ${syl}`,
      on: (done) => {
        if (!done) {
          // What was faint under the last note comes up through the gap.
          this.cue('backwards');
          this.say(undefined, `There is a gap, no wider than a breath, and the song runs on through it.`);
          this.say('SERA', `Again. From the start.`, { left: 'sera' });
          this.act(() => this.singHer(0));
          return;
        }
        // One note each, held until the next. (The bell's single stroke is in the last of them, on the note that is due.)
        if (at === 0) this.cue('ves');
        else if (at === 1) this.cue('per', has('bryn') ? 0 : 1);
        else this.cue('a_', bell ? 0 : 1);
        this.say(undefined, `${syl}.`);
        if (at < 2) {
          this.act(() => this.singHer(at + 1));
          return;
        }
        this.act(() => {
          this.unsungTo = 0;
          // The masks go down the moment the name is whole.
          this.flags.add('ch2:free');
          // The one hard stop in the game.
          audio.cut();
          this.lean = 0;
        });
        this.wait(1.8);
        this.freeHer();
      },
    });
  }

  private freeHer(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.say(undefined, `Vespera. Forward, whole, no gap. The song stops, everywhere, all at once, the way a held breath stops.`);
    this.wait(1.6);
    this.say(undefined, `The three masks go down into the veil like candles into water. What is left at the rose window is a veil, and the shape of someone inside it, weeping.`);
    this.say('VESPERA', `I don’t know what I’m crying for. Isn’t that strange. It feels like something I put down.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    if (this.flags.has('ilm:last')) this.say('VESPERA', `There was someone. He taught me both ways.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    this.say('SERA', this.flags.has('ch2:score') ? `Come with us. East. The Score says the first name is still there.` : `Come with us. East. Everything you unsang went that way. You ought to see it.`, { left: 'sera', right: 'vespera' });
    this.say('VESPERA', `I won’t be told what to sing. I can’t think why I mind. But I’ll walk beside you, and I’ll hold back what sings at you.`, { left: 'vespera', right: 'sera' });
    if (has('linnet')) this.say('LINNET', `Ticked. One, forward. (My hand shook.)`, { left: 'linnet', right: 'sera' });
    this.act(() => {
      this.flags.add('vespera:guest');
      this.flags.add('choir:done');
      audio.music('sera');
    });
    this.wait(1.2);
    this.say(undefined, `Vespera is with Sera. She does not look back at the window.`);
    this.isleEnd();
  }

  private choirHint(): string {
    if (this.flags.has('choir:done')) return '';
    if (this.street === 'undercroft') return this.flags.has('ch2:releasing') ? 'The stair goes back up to the nave.' : 'The Undercroft: carved walls, and a frieze along one of them.';
    if (this.street === 'nave') return !this.flags.has('ch2:sunkenDone') ? 'Tamsin, the Waystone, and the flooded nave. A stair goes down under it.' : !this.flags.has('ch2:echo') ? 'Something is on the great stair, at the far end of the nave.' : 'The great stair goes up to the organ loft.';
    return !this.flags.has('ch2:voicesDone') ? 'The Turning, a small cell, and the organ loft at the end.' : 'The rose window, at the far end of the loft.';
  }

  /** The nave, the Undercroft and the loft. */
  private drawChoir(s: Screen, t: number, cam: number): void {
    const st = this.street;
    const stone = INK.panel;
    const deep = INK.ink;
    for (let y = 3; y < 48; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, y < FEET ? deep : INK.slate);
    if (st === 'undercroft') {
      // Low arches, carved all over in shapes that are not letters.
      for (let x = 0; x < COLS; x++) {
        const wx = x + cam;
        for (let y = 10; y < FEET; y++) {
          const bay = ((wx % 40) + 40) % 40;
          const arch = y < 18 && Math.abs(bay - 20) > 14 - (18 - y) * 0.2 * 6;
          const pier = bay < 4 || bay > 36;
          if (pier || arch) s.set(x, y, (wx * 7 + y * 3) % 11 === 0 ? ':' : ' ', INK.slate, stone);
          else if (y > 20 && y < 36 && hash(Math.floor(wx / 3), Math.floor(y / 2)) > 0.62) {
            const shapes = ['o', 'v', '^', '<', '>', ')', '(', '=', 'u'];
            s.set(x, y, shapes[Math.floor(hash(wx, y) * shapes.length)], hash(wx + 1, y) > 0.5 ? INK.dust : INK.slate, deep);
          }
        }
        for (let y = 3; y < 10; y++) s.set(x, y, ' ', INK.ink, stone);
      }
      // The frieze: people in a line passing something hand to hand; the last opens their hands over water, and seed comes up.
      const fx = 120 - cam;
      for (let i = 0; i < 9; i++) {
        const px = fx + i * 6;
        if (px < 0 || px >= COLS - 3) continue;
        const lit = this.flags.has('ch2:releasing');
        s.set(px, 13, 'o', lit ? INK.bone : INK.dust, stone);
        s.set(px, 14, i === 8 ? 'Y' : '|', lit ? INK.bone : INK.dust, stone);
        s.set(px + 2, 14, i < 8 ? '-' : ' ', lit ? INK.gold : INK.dust, stone);
        if (i === 8) {
          s.set(px + 2, 16, '~', INK.frost, stone);
          s.set(px + 3, 15, lit ? '*' : '.', lit ? INK.sage : INK.dust, stone);
          s.set(px + 3, 16, '|', lit ? INK.sage : INK.dust, stone);
        }
      }
      // The stair back up.
      const sx = 6 - cam;
      for (let k = 0; k < 10; k++) for (let d = 0; d < 8; d++) if (sx + d + k >= 0 && sx + d + k < COLS) s.set(sx + d + k, FEET - 1 - k, d === 0 ? '/' : '_', INK.dust, INK.slate);
    } else {
      // The nave or the loft: piers going up out of sight, lancets of lilac glass between them, the sea running off the stone.
      for (let x = 0; x < COLS; x++) {
        const wx = x + Math.floor(cam * (st === 'loft' ? 0.9 : 1));
        const bay = ((wx % 46) + 46) % 46;
        for (let y = 3; y < FEET; y++) {
          if (bay < 6) {
            s.set(x, y, bay === 0 || bay === 5 ? '|' : (y % 6 === 0 ? '=' : ' '), INK.slate, stone);
          } else if (bay > 16 && bay < 30 && y > 6 && y < 26) {
            // A lancet: a tall pointed window of lilac glass, leaded, lit from outside by the window at the end.
            const mid = 23;
            const top = 6 + Math.abs(bay - mid) * 1.2;
            if (y > top) {
              const lead = (bay - 17) % 4 === 0 || y % 5 === 0;
              s.set(x, y, lead ? '+' : ' ', INK.slate, lead ? INK.ink : (hash(wx, y) > 0.8 ? INK.lilac : INK.plum));
            }
          }
          // Water running down the stone.
          if (bay < 6 && hash(wx, 41) > 0.5 && (y + Math.floor(t * 8) + wx) % 9 === 0) s.set(x, y, "'", INK.frost, stone);
        }
      }
      if (st === 'nave') {
        // The floor: still under a foot of sea, with the lantern in it.
        for (let x = 0; x < COLS; x++) for (let y = FEET; y < 48; y++) s.set(x, y, (x + cam + Math.floor(t * 3)) % 7 === 0 && y === FEET ? '~' : ' ', INK.frost, y === FEET ? INK.slate : INK.panel);
        // The Wardens, high in the nave, singing on with no singers.
        for (const wx0 of [170, 250]) {
          const wx = wx0 - cam;
          if (wx > -16 && wx < COLS) drawFoe(s, 'warden', wx, 8 + Math.round(Math.sin(t * 0.7 + wx0) * 1.5), t, 'idle');
        }
        // Tamsin's stall: a trestle, a lamp, a ledger, and Tamsin behind it.
        const tx = 44 - cam;
        if (tx > -20 && tx < COLS) drawFolk(s, tx + 2, FEET - FOLK_H, t, TAMSIN_C, true, '');
        if (tx > -16 && tx < COLS) for (let d = 0; d < 14; d++) if (tx + d >= 0 && tx + d < COLS) {
          s.set(tx + d, FEET - 6, d % 2 ? '=' : '-', INK.brass, INK.plum);
          if (d === 1 || d === 12) for (let y = FEET - 5; y < FEET; y++) s.set(tx + d, y, '|', INK.dust);
          if (d > 2 && d < 11) s.set(tx + d, FEET - 7, hash(d, 3) > 0.5 ? 'o' : 'u', hash(d, 5) > 0.5 ? INK.gold : INK.sage);
        }
        // The Waystone, and the three wick-men round it, burning.
        const ws = 100 - cam;
        for (let d = 0; d < 8; d++) for (let y = FEET - 4; y < FEET; y++) if (ws + d >= 0 && ws + d < COLS) s.set(ws + d, y, y === FEET - 4 ? '^' : '#', INK.dust, INK.slate);
        for (const d of [-10, 14, 26]) {
          const wx = ws + d;
          if (wx > -12 && wx < COLS) {
            drawFoe(s, 'wickman', wx, FEET - 15, t, 'idle');
          }
        }
        // The great stair at the end of the nave, going up into the dark; and the stair down, under the floor.
        const gx = 330 - cam;
        for (let k = 0; k < 30; k++) for (let d = 0; d < 10; d++) {
          const x = gx + k + d;
          const y = FEET - 1 - k;
          if (x >= 0 && x < COLS && y > 3) s.set(x, y, d === 0 ? '/' : '_', INK.dust, INK.slate);
        }
        const dx = 128 - cam;
        for (let d = 0; d < 12; d++) if (dx + d >= 0 && dx + d < COLS) s.set(dx + d, FEET, d % 3 === 0 ? 'v' : '_', INK.dust, INK.ink);
        if (this.flags.has('ch2:echo')) {
          const px = gx + 14;
          if (px >= 0 && px < COLS) for (let y = FEET - 26; y < FEET - 14; y++) s.set(px, y, '|', INK.brass);
        }
      } else {
        // The loft: boards, the Turning's broken seal, Ilm's cell, the organ's pipes going down through the floor,
        // and at the end the rose window, lit.
        for (let x = 0; x < COLS; x++) for (let y = FEET; y < 48; y++) s.set(x, y, (x + cam) % 6 === 0 ? '|' : '_', INK.dust, INK.slate);
        const door = (x0: number, w: number, open: boolean): void => {
          const dx = x0 - cam;
          for (let y = FEET - 14; y < FEET; y++) for (let d = 0; d < w; d++) {
            const x = dx + d;
            if (x < 0 || x >= COLS) continue;
            const edge = d === 0 || d === w - 1 || y === FEET - 14;
            s.set(x, y, edge ? '#' : ' ', INK.dust, edge ? INK.slate : open ? INK.ink : INK.brass);
          }
        };
        door(30, 14, true);
        door(100, 10, true);
        // The Organ of Names: pipes of every height, going down through the floor; they breathe.
        const ox = 180 - cam;
        // The case: dark wood, the full width of the pipes, open at the floor where they go down.
        for (let y = 9; y < FEET; y++) for (let d = -2; d < 70; d++) {
          const x = ox + d;
          if (x >= 0 && x < COLS && (d < 0 || d > 66 || y < 11)) s.set(x, y, y === 9 ? '_' : ' ', INK.brass, INK.plum);
        }
        for (let i = 0; i < 22; i++) {
          const px = ox + 1 + i * 3;
          // Tallest in the middle, falling away to both sides, the way organ pipes stand.
          const h = 12 + Math.round(20 * Math.cos(((i - 10.5) / 11) * 1.3));
          const breathe = Math.sin(t * 1.1 - i * 0.35) > 0.55;
          for (let y = FEET - h; y < 48; y++) for (const d of [0, 1]) {
            if (px + d < 0 || px + d >= COLS) continue;
            const mouth = y === FEET - h + 3;
            s.set(px + d, y, y === FEET - h ? (d ? '\\' : '/') : mouth ? (d ? '>' : '<') : ' ', INK.ink, y >= FEET ? INK.slate : mouth ? INK.ink : d ? (breathe ? INK.gold : INK.brass) : breathe ? INK.bone : INK.gold);
          }
        }
        // The rose window: big, lit, at the end of the loft.
        const rx = 372 - cam;
        const cy = 20;
        for (let y = 5; y < 36; y++) for (let x = rx - 22; x <= rx + 22; x++) {
          if (x < 0 || x >= COLS) continue;
          const dx = (x - rx) / 2;
          const dy = y - cy;
          const r = Math.hypot(dx, dy);
          if (r > 11) continue;
          const ang = Math.atan2(dy, dx);
          const spoke = Math.abs(Math.sin(ang * 6)) < 0.18;
          const ring = Math.abs(r - 6) < 0.6 || r > 10.3;
          const glass = this.unsung > 0.2 ? INK.slate : r < 2.2 ? INK.paper : (Math.floor(r) + Math.floor((ang + 4) * 3)) % 2 ? INK.lilac : INK.plum;
          s.set(x, y, spoke || ring ? '+' : ' ', INK.ink, spoke || ring ? INK.ink : glass);
        }
        // Vespera at the window: the Choir while she sings, a veil once her name is sung.
        // Not while she is being fought: then she is in the fight, not the window.
        if (this.flags.has('ch2:voicesDone') && (!this.flags.has('ch2:choir') || this.flags.has('ch2:after'))) {
          const vx = rx - 10;
          if (vx > -30 && vx < COLS) drawFoe(s, this.flags.has('ch2:free') ? 'vespera1' : 'vespera2', vx, FEET - 28, t, 'idle');
        }
      }
    }
    // The song turned on the company: everything goes toward the colour of nothing.
    if (this.unsung > 0.02) {
      for (let y = 3; y < FEET; y++) for (let x = 0; x < COLS; x++) {
        if (bayerAt(x, y) < this.unsung * 0.55) {
          const i = y * COLS + x;
          s.bg[i] = s.bg[i] === INK.ink ? INK.ink : INK.slate;
          s.fg[i] = INK.dust;
        }
      }
    }
  }

  // ------------------------------------------------------------------ Chapter 21: The Still

  /** Chapter 21's letters, by where each is delivered: 0 not yet, 1 read aloud, 2 left on the sill. */
  private letter: Record<string, number> = { baker: 0, garden: 0, school: 0 };
  /** The night of the last offer: the others are asleep indoors, and only Sera is in the street. */
  private alone = false;
  /** The Release ending, once it has begun: the company walking past one another, seconds in (-1: not begun). */
  private releaseT = -1;

  /**
   * Chapter 21: the Still. One street of white houses on an island of people who took the offer. Nothing is
   * fought here. `gone` is whoever of the company took it too: they live here now, and do not know anyone.
   */
  static still(company: HeroKey[], gone: { odalys: boolean; ilm: boolean; tollen: boolean }, third: boolean, kept: string[] = []): Walk {
    const w = new Walk('bell');
    w.street = 'still';
    w.light = 'day';
    w.x = 14;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', 'cake']) w.flags.add(f);
    if (third) w.flags.add('clear:lit');
    // What was done here on an earlier landing stands: letters delivered, the ledger, the map.
    for (const f of kept) {
      w.flags.add(f);
      const m = /^letter:(baker|garden|school):(read|left)$/.exec(f);
      if (m) w.letter[m[1]] = m[2] === 'read' ? 1 : 2;
    }
    w.bellStage = 80;
    w.peal = 0;
    w.vesperaX = -99;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [
      { kind: 'folk', id: 'sweep', x: 58, style: SWEEPER, name: '', flip: true },
      { kind: 'folk', id: 'post', x: 116, style: POSTMISTRESS, name: '' },
      { kind: 'folk', id: 'stall', x: 172, style: STALLKEEPER, name: '', flip: true },
      { kind: 'folk', id: 'baker', x: 222, style: { ...BAKER, apron: INK.paper }, name: '', flip: true },
      { kind: 'folk', id: 'corwin', x: 274, style: CORWIN, name: '' },
      { kind: 'folk', id: 'anselma', x: 340, style: ANSELMA, name: '', flip: true },
      { kind: 'folk', id: 'school', x: 402, style: SCHOOLMISTRESS, name: '', flip: true },
      { kind: 'folk', id: 'keeper', x: 508, style: KEEPER, name: '', flip: true },
    ];
    if (gone.odalys) {
      w.flags.add('gone:odalys');
      w.figures.push({ kind: 'hero', id: 'g:odalys', key: 'odalys', x: 190 });
    }
    if (gone.ilm) {
      w.flags.add('gone:ilm');
      w.figures.push({ kind: 'hero', id: 'g:ilm', key: 'ilm', x: 420 });
    }
    if (gone.tollen) {
      w.flags.add('gone:tollen');
      w.figures.push({ kind: 'hero', id: 'g:tollen', key: 'tollen', x: 380 });
    }
    if (w.flags.has('st:keeper')) w.vesperaX = 544;
    audio.music('still');
    w.quiet = true;
    w.say(undefined, `The Still has a harbour wall, whitewashed, and one street. Somebody has swept the street this morning, and the wall, and the step down to the water.`);
    w.say('PELL', `I’ll wait off the wall. I’d sooner not tie up. Everyone who ties up here stays.`, { left: 'sera', right: 'pell' });
    w.wait(1.2);
    w.say(undefined, `Nobody is hurrying. Nobody is visiting anybody. A woman looks up from her broom and smiles, the way one does at strangers.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private stillTalk(id: string): void {
    const again = this.flags.has(`st2:${id}`);
    this.flags.add(`st2:${id}`);
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    const carrying = this.flags.has('st:letters');
    if (id === 'd:boat') {
      this.say(undefined, this.flags.has('st:keeper') ? `Pell, standing the Quiet off the wall. He has not sat down all day.` : `Pell, standing the Quiet off the wall, with the pole across his knees.`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 'd:sweep') {
      if (this.flags.has('ledger:told')) return this.say('A WOMAN SWEEPING', `The step can wait. I’m trying to think how he laughed.`);
      if (again) return this.say('A WOMAN SWEEPING', `Mind the step. It’s just been done.`);
      this.say('A WOMAN SWEEPING', `Good morning. Mind the step, it’s just been done.`);
      this.say('SERA', `Who do you sweep it for?`, { left: 'sera' });
      this.say('A WOMAN SWEEPING', `For it to be swept.`);
      this.say(undefined, `She says it kindly. There is a ring on her hand. She turns it while she talks, and does not look at it.`);
    } else if (id === 'd:post') {
      if (carrying || this.flags.has('st:posted')) {
        const left = Object.values(this.letter).filter((v) => v === 0).length;
        return this.say('THE POSTMISTRESS', left ? `Still the ${left === 1 ? 'one' : left === 2 ? 'two' : 'three'}? There’s no hurry. There never is.` : `All three. Well. That’s the first post I’ve had go out.`);
      }
      this.say(undefined, `The post office. Every pigeonhole behind the counter is full, and the sacks under it, and there is a tin on the step with this morning’s in it, still wet.`);
      this.say('THE POSTMISTRESS', `They come in on the tide. I sort them by the colour of the paper. I did try by name.`);
      this.say('SERA', `Nobody collects them?`, { left: 'sera' });
      this.say('THE POSTMISTRESS', `Nobody knows the hand. You don’t open a letter from a stranger, do you? It wouldn’t be right.`);
      if (has('linnet')) this.say('LINNET', `These three have the street on them. This street. (I could walk to all three from here.)`, { left: 'linnet', right: 'sera' });
      else this.say(undefined, `Three of this morning’s have the street written on them, under names. Sera could walk to all three from here.`);
      this.say('THE POSTMISTRESS', `Take them, if you like. It would be nice for them to have had a visitor.`);
      this.act(() => this.flags.add('st:letters'));
      this.say(undefined, `Three letters: the baker, with a child’s capital B; Mr Corwin Hale, at the garden with the blue gate; the schoolmistress, in a hand from the Downs.`);
    } else if (id === 'd:stall') {
      this.say(undefined, again ? `Pears, a comb, a pan with a mended handle. No prices on anything.` : `The market: three stalls and a scale nobody is using. Pears, a comb, a pan with a mended handle. No prices on anything.`);
      if (this.flags.has('ledger:told')) return this.say('A MAN AT THE STALL', `What did I ask for these, before? You’d know better than me.`);
      this.say('A MAN AT THE STALL', `Whatever you think it’s worth. Or nothing, if you’re short. It all comes to the same by evening.`);
      if (!again && has('bryn')) this.say('BRYN', `Nobody’s beaten him down in years. Look at him. He’s forgotten how to mind.`, { left: 'bryn', right: 'sera' });
    } else if (id === 'd:odalys') {
      if (again) return this.say('A WOMAN AT THE KILN', `Keep it out of the salt water, that burn.`, { left: 'kilnwoman', right: 'sera' });
      this.say(undefined, `A woman is glazing pots at the end stall, with her sleeves rolled. Her arms are bare to the shoulder. There is nothing written on them.`);
      this.say('A WOMAN AT THE KILN', `You’ve a burn on that hand. From a lamp, is it? I’ve salve. Sit.`, { left: 'kilnwoman', right: 'sera' });
      this.wait(1.4);
      this.say('SERA', `Odalys.`, { left: 'sera', right: 'kilnwoman' });
      this.say('A WOMAN AT THE KILN', `That’s pretty. Is it yours?`, { left: 'kilnwoman', right: 'sera', exprL: 'smile' });
      this.say(undefined, `She does the hand carefully, the way she always did, and wraps it, and tucks the end in.`);
      this.say(undefined, `Sera puts a small stone down on the end of the stall. ODALYS FENN, pressed the day she was born. The woman says it is nice work, and stands it against the door to hold it open.`);
    } else if (id === 'd:baker') {
      if (carrying && !this.letter.baker) return this.deliver('baker');
      if (again) return this.say('THE BAKER', `I’ll leave the end on the step. Somebody’ll be along for it.`, { left: 'sera', right: 'baker', exprR: 'smile' });
      this.say(undefined, `The baker. The last time Sera saw that apron it was wet to the bib, on Lampwrights’ Row, and there was no face over it. Someone very gentle has found him since, and given him back the face, and kept the rest.`);
      this.say('THE BAKER', `Morning! You’ve the look of a walk on you. Here. End of the loaf. I always seem to cut one too many.`, { left: 'sera', right: 'baker', exprR: 'smile' });
      this.say('SERA', `You left it on the step. For the ferry children.`, { left: 'sera', right: 'baker' });
      this.say('THE BAKER', `Did I? That sounds like a kind thing to do. I hope I did.`, { left: 'sera', right: 'baker', exprR: 'smile' });
      this.say(undefined, `His apron is clean. There were six names on his lamp, and he is happy.`);
    } else if (id === 'd:corwin' || id === 'd:anselma') {
      const him = id === 'd:corwin';
      if (carrying && !this.letter.garden) return this.deliver('garden', him);
      if (this.letter.garden === 1) return this.say(him ? 'CORWIN HALE' : 'ANSELMA', him ? `She put honey in mine, and none in hers. That’s how we have it.` : `He’s carried a chair round. We’re only sitting. It’s very strange, sitting.`);
      if (this.flags.has('ledger:told')) return this.say(him ? 'CORWIN HALE' : 'ANSELMA', him ? `The clerk says I had a wife. I’ve been trying to think how you ask.` : `Two cups. The clerk told me whose.`);
      if (him) {
        if (again) return this.say('CORWIN HALE', `They do best along the wall. I couldn’t tell you who told me.`);
        this.say('CORWIN HALE', `Good day to you. Mind the border. Kingcups. They do best along the wall.`);
        this.say(undefined, `He nods over the wall at the woman in the next garden, as a man nods to a neighbour, and she nods back.`);
      } else {
        if (again) return this.say('ANSELMA', `Two cups. Every morning. I pour the other one on the kingcups.`);
        this.say('ANSELMA', `You’ll think me foolish. I keep putting out two cups.`);
        this.say('ANSELMA', `I live alone. I’ve always lived alone. And every morning there’s the two of them on the sill, and one going cold.`);
        this.say(undefined, `She looks at the wall while she says it. On the other side a man is weeding the same flowers.`);
      }
    } else if (id === 'd:wall') {
      this.say(undefined, `The wall between the two gardens. Kingcups down both sides of it, planted on the same day by the look of them, in the same hand.`);
      if (!again && has('wren')) this.say('WREN', `One root. It goes under. They’ve been watering each other’s for years.`, { left: 'wren', right: 'sera' });
    } else if (id === 'd:school') {
      if (carrying && !this.letter.school) return this.deliver('school');
      if (this.flags.has('st:map')) return this.say('THE SCHOOLMISTRESS', `They’ll have drawn another by tomorrow. It’s always that door.`);
      this.say(undefined, `The school. The slates say: the sea is flat. The day is long. We are well. There is no lesson about before.`);
      this.say('THE SCHOOLMISTRESS', `We don’t teach them what was. It only upsets, and none of us could say it right anyway.`);
      this.say(undefined, `The children on the step were born here. They are drawing with chalk, all of them the same thing: a stair as wide as a street, going down, and at the bottom of it a round door.`);
      this.say('A CHILD', `It’s where the names come from. You go down. I’ve never been. Nobody’s been.`);
      if (has('ilm')) this.say('ILM', `Old Lethe. Drawn right, to the number of steps. No one on this island has seen it. Who told them?`, { left: 'ilm', right: 'sera' });
      else if (has('linnet')) this.say('LINNET', `That’s the door under Vell. Exactly. (I’ve got it in the margin.)`, { left: 'linnet', right: 'sera' });
      this.say('A CHILD', `You can have mine. I’ll do another.`);
      this.act(() => this.flags.add('st:map'));
      this.say(undefined, `Sera has the children’s map: Old Lethe, in chalk, on a roof slate.`);
    } else if (id === 'd:ilm') {
      if (again) return this.say('A MAN READING', `Sit, if you like. It isn’t about anyone.`, { left: 'reader', right: 'sera' });
      this.say(undefined, `A man is reading to the smallest ones from a book with nothing in it. He turns the pages at the right places. There is no frost on him anywhere.`);
      this.say('A MAN READING', `And then nothing happened to anybody, and they were all quite well. The end. Shall I read it again?`, { left: 'reader', right: 'sera' });
      this.wait(1.4);
      this.say('SERA', `Ilm. You read a street back, once. A house at a time.`, { left: 'sera', right: 'reader' });
      this.say('A MAN READING', `What a thing to be able to do. I should like to have met him.`, { left: 'reader', right: 'sera' });
    } else if (id === 'd:tollen') {
      if (again) this.act(() => audio.toll('knuckles', 1));
      if (again) return this.say(undefined, `Noon. He rings it on the stroke, and stops.`);
      this.say(undefined, `The school has a bell now. It stands by the door and rings the hours, exactly, and nothing between them.`);
      this.say('SERA', `Tollen.`, { left: 'sera', right: 'tollen' });
      this.wait(1.6);
      this.say(undefined, `It is not an hour. He does not ring.`);
    } else if (id === 'd:well') {
      if (has('linnet') && !this.flags.has('st:ledger')) {
        this.say(undefined, `The well, and a bench. Linnet has sat down on it with the ledger open, and has not turned a page since the post office.`);
        this.say('LINNET', `Four of them are in here. The sweeper. Both gardeners. The man at the stall. Vell names, all four. I copied them off their lamps the night of the Reading. (I’ve been carrying them since.)`, { left: 'linnet', right: 'sera' });
        this.say('LINNET', `I could read them out. Who they were. Who each of them had. (It’s only one page.)`, { left: 'linnet', right: 'sera', exprL: 'sad' });
        this.queue.push({
          kind: 'choice',
          who: 'LINNET',
          text: `(Do I tell them?)`,
          options: ['Tell them', 'Close the book'],
          on: (i) => {
            this.flags.add('st:ledger');
            this.flags.add(i === 0 ? 'ledger:told' : 'ledger:kept');
            if (i === 0) {
              this.say(undefined, `Linnet goes back up the street with the book open and reads four people one line each. She does it the way she does everything: exactly, and without raising her voice.`);
              this.wait(1.6);
              this.say(undefined, `The sweeper sits down on her clean step and holds her ring still. The man at the stall asks what a thing is worth, for the first time in years, and cannot stop asking.`);
              this.say('LINNET', `(Ticked. All four. The sweeper asked me what he was like. The book doesn’t say.)`, { left: 'linnet', right: 'sera', exprL: 'sad' });
            } else {
              this.say(undefined, `Linnet shuts the ledger and does up the strap.`);
              this.say('LINNET', `They’re in the book. (That isn’t the same as being told.) I’ll go on carrying them. (It’s only four.)`, { left: 'linnet', right: 'sera' });
            }
          },
        });
        return;
      }
      this.say(undefined, again ? `The well. The rope is new. The bucket has never been dropped.` : `The well, and a bench facing nothing in particular. The water is sweet. Everyone here drinks from it, and nobody remembers being told to.`);
    } else if (id === 'd:keeper') {
      if (this.flags.has('st:keeper')) return this.say('ANNIS KELL', `She’s at the sea wall. She’s been there since noon. She doesn’t sweep.`, { left: 'keeper', right: 'sera' });
      this.say(undefined, `The last house on the street. An old woman is mending a net on the step, and she looks at Sera’s lamp before she looks at Sera.`);
      this.say('ANNIS KELL', `You’ll be the one with the lamp, then. Sit. I’m Annis Kell. I’m the only one here who’ll remember you came.`, { left: 'keeper', right: 'sera' });
      this.say('SERA', `You didn’t take it.`, { left: 'sera', right: 'keeper' });
      this.say('ANNIS KELL', `Forty-one of us came off the one boat. She asked us on the wall there, one at a time, very gently. Forty said yes.`, { left: 'keeper', right: 'sera' });
      this.say('ANNIS KELL', `I bank their fires for them. They forget to be cold. I get them in when it rains.`, { left: 'keeper', right: 'sera' });
      this.wait(1.2);
      this.say('ANNIS KELL', `Don’t look at me like that, girl. Have you watched people sleep, where you’ve been? Here they sleep. My husband is the man at the stall. He hasn’t had the dream about the water in nine years.`, { left: 'keeper', right: 'sera', exprL: 'sad' });
      this.say('ANNIS KELL', `I wouldn’t take it. And I wouldn’t take it off them. I’ve had nine years to work out which of those I’ve got wrong, and I’m no nearer.`, { left: 'keeper', right: 'sera' });
      if (this.letter.baker === 1 || this.letter.garden === 1 || this.letter.school === 1 || this.flags.has('ledger:told')) this.say('ANNIS KELL', `You’ve been giving some of it back. I heard. I’ll sit up with them tonight. It’s what I’m for.`, { left: 'keeper', right: 'sera' });
      this.act(() => {
        this.flags.add('st:keeper');
        this.vesperaX = 544;
      });
      this.say('ANNIS KELL', `There’s someone at the sea wall asking for you. She’s been there since noon. She doesn’t sweep.`, { left: 'keeper', right: 'sera' });
    } else if (id === 'd:seawall') {
      if (!this.flags.has('st:keeper')) return this.say(undefined, `The sea wall, at the end of the street. Flat water. Far out, where the river’s mouth is, something stands on the horizon that was not there a month ago.`);
      if (!this.flags.has('st:word')) this.theWord();
    }
  }

  /** A letter handed over: read aloud, and they have their grief again; left on the sill, and they are left in peace. */
  private deliver(which: 'baker' | 'garden' | 'school', toHim = true): void {
    const what = which === 'baker' ? `The baker’s letter. A child’s hand, in pencil, pressed hard.` : which === 'garden' ? `Mr Corwin Hale’s letter. The hand is a woman’s. It was written here, on this street, nine years ago, and has been round by sea to get back.` : `The schoolmistress’s letter, from the Downs. Something is folded in it that leaves grey on the fingers.`;
    this.queue.push({
      kind: 'choice',
      text: what,
      options: ['Read it aloud', 'Leave it on the sill'],
      on: (i) => {
        this.letter[which] = i === 0 ? 1 : 2;
        this.flags.add(`letter:${which}:${i === 0 ? 'read' : 'left'}`);
        if (Object.values(this.letter).every((v) => v > 0)) this.flags.add('st:posted');
        if (which === 'baker') {
          if (i === 0) {
            this.say('SERA', `Da. The end of the loaf wasn’t on the step. I waited. Rue.`, { left: 'sera', right: 'baker' });
            this.wait(2);
            this.say('THE BAKER', `Rue.`, { left: 'sera', right: 'baker', exprR: 'sad' });
            this.say('THE BAKER', `She was the last on. We had to cut it small to fit. Oriel held the shade.`, { left: 'sera', right: 'baker', exprR: 'sad' });
            this.say(undefined, `He sits down on a flour sack with the letter flat on his knee. He is not happy. He is a man with four children, somewhere.`);
          } else {
            this.say('THE BAKER', `For me? Well. Nobody writes to me. I’ll put it by the till. It’ll do for the stove, if nothing else.`, { left: 'sera', right: 'baker', exprR: 'smile' });
            this.say(undefined, `He puts it by the till, face down, and cuts the end off a loaf, and looks for a moment as if he has forgotten what it is for.`);
          }
        } else if (which === 'garden') {
          if (i === 0) {
            this.say('SERA', `Corwin. In case it doesn’t take, or takes one of us and not the other: you have honey in it and I don’t. I’ll put out the two cups. Come over the wall. Anselma.`, { left: 'sera' });
            this.wait(2);
            this.say('CORWIN HALE', `Anselma.`);
            this.say(undefined, `He says it to the wall. On the other side a trowel stops.`);
            const told = this.flags.has('ledger:told');
            this.say('ANSELMA', told ? `So it’s true, then. We were married.` : `I think we were married.`);
            this.say('CORWIN HALE', told ? `It’s in your writing. I’m so sorry. I’d have come round sooner.` : `I think we were. I’m so sorry. I don’t know your second name.`);
            this.say(undefined, `He carries a chair round by the gate, because neither of them can remember whether he is allowed over the wall.`);
          } else {
            this.say(toHim ? 'CORWIN HALE' : 'ANSELMA', toHim ? `Hale, that’s me. I don’t know the hand. I’ll not open it. It wouldn’t be right, from a stranger.` : `For next door. I’ll put it over the wall for him. He’s a very civil man. I’ve never liked to trouble him.`);
            this.say(undefined, `It goes on the sill, under a flowerpot, with the kingcups. Two cups are on the other sill. One is going cold.`);
          }
        } else {
          if (i === 0) {
            this.say('SERA', `Nell. Mother is on the hill with the rest. I pressed her myself, as high as I could reach. This is the ash from the trough, so you have some of her. Come home if it stops. Ada.`, { left: 'sera' });
            this.wait(2);
            this.say('THE SCHOOLMISTRESS', `It’s stopped, has it? I don’t know what it is, that’s stopped.`);
            this.say(undefined, `She has the grey on her fingers. She does not wipe it off. She wipes the slates instead, all of them, and stands looking at the clean ones.`);
            this.say('THE SCHOOLMISTRESS', `I’ll want something else to write on these. Tomorrow. I’ll think what.`);
          } else {
            this.say('THE SCHOOLMISTRESS', `From the Downs? I don’t know anyone on the Downs. How kind of them, whoever they are.`);
            this.say(undefined, `She props it on the mantel, unopened, where the children can see the stamp.`);
          }
        }
      },
    });
  }

  /** Vespera at the sea wall, at dusk. For the first time in the game, someone says the title. */
  private theWord(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.quiet = true;
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'dusk';
        this.placeCompany(522, 1);
      };
      audio.music('vespera');
    });
    this.wait(1.6);
    this.say(undefined, `Evening comes to the Still the way it comes to a painting. Vespera is standing at the sea wall with her veil put back, looking at the water where the river’s mouth is.`);
    this.say('VESPERA', `You’ve seen them. They’re well. I want you to have seen that before I say the rest.`, { left: 'vespera', right: 'sera' });
    this.say('VESPERA', `The Aetherbloom is coming whether we choose or not. The aether will rise over everything, and the world will be sung again.`, { left: 'vespera', right: 'sera' });
    this.say('VESPERA', `All that’s left to decide is what goes into the song. Everything, and nothing new can grow. Nothing, and nothing will be loved.`, { left: 'vespera', right: 'sera' });
    this.say('VESPERA', `I only know those two.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    this.wait(1.6);
    if (this.flags.has('clear:lit')) {
      const who: HeroKey | null = has('bryn') ? 'bryn' : has('wren') ? 'wren' : has('ilm') ? 'ilm' : has('odalys') ? 'odalys' : null;
      if (who === 'bryn') this.say('BRYN', `There’s a third. We’ve seen it take, for a breath. On a child, in a cellar.`, { left: 'bryn', right: 'vespera' });
      else if (who === 'wren') this.say('WREN', `There’s a third. You let go, and you leave seed. I’ve planted it.`, { left: 'wren', right: 'vespera' });
      else if (who === 'ilm') this.say('ILM', `There is a third. I do not have its grammar. I have seen it hold for the length of one word.`, { left: 'ilm', right: 'vespera' });
      else if (who === 'odalys') this.say('ODALYS', `There’s a third. Something left in the ash. Don’t ask me how.`, { left: 'odalys', right: 'vespera' });
      else this.say('SERA', `There’s a third.`, { left: 'sera', right: 'vespera' });
      this.say('VESPERA', `Then show me it. I have looked for nine years, from inside the only two I know.`, { left: 'vespera', right: 'sera' });
    } else {
      this.say('SERA', `Then you don’t know enough.`, { left: 'sera', right: 'vespera' });
      this.say('VESPERA', `No. I never have. I only know it has to stop hurting.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    }
    this.say('VESPERA', `Sleep here tonight. Annis will find you beds. I will ask you once, and then never again.`, { left: 'vespera', right: 'sera' });
    this.act(() => {
      this.flags.add('st:word');
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'night';
        this.vesperaX = -99;
        this.alone = true;
        this.placeCompany(486, 1);
      };
    });
    this.wait(1.8);
    this.say(undefined, `Annis Kell gives them her loft. The sheets are ironed. Everyone else is asleep within a minute, which has not happened since Vell.`);
    this.say(undefined, `Sera sits on the step under the one lit window on the street, with the lamp turned down. A voice comes up from the sea wall with the sound of the flat water. It is speaking to Sera, and only to Sera.`);
    this.queue.push({
      kind: 'wake',
      who: 'A VOICE FROM THE SEA WALL',
      text: 'Sera. You were a clear thing on a step once, and it did not hurt. You have carried it far enough. Put the lamp down. I will hold every one of them. You needn’t hold anything. Only be still, and it’s done.',
      secs: 16,
      prompt: 'say her own name',
      on: (said) => {
        audio.music(null);
        if (said) {
          this.say('SERA', `Sera Vell.`, { left: 'sera' });
          this.act(() => audio.scene('lampRises'));
          this.say(undefined, `She says it the way Aubel cut it: both parts, forward, with no gap. The lamp on the step comes up a little, by itself.`);
          this.wait(1.4);
          this.say('SERA', `No. Thank you. I know you mean it kindly.`, { left: 'sera' });
          this.say(undefined, `The voice does not ask again. It said it would not.`);
          this.act(() => {
            this.fadeDir = 1;
            this.pending = () => {
              this.light = 'dawn';
              this.alone = false;
              this.placeCompany(470, -1);
            };
            audio.music('sera');
          });
          this.wait(1.6);
          this.say(undefined, `Morning. The street has been swept. Annis Kell is on her step with the net, and a lit candle beside her that she has plainly sat up with.`);
          this.say('ANNIS KELL', `You’re still you, then. I listened for it. Go on. The Choir’s doors are open this morning, out at the river’s mouth. They weren’t yesterday.`, { left: 'keeper', right: 'sera' });
          this.say('ANNIS KELL', `If you find your third thing, come back and tell forty people. I’ll have the kettle on.`, { left: 'keeper', right: 'sera', exprL: 'smile' });
          this.act(() => this.flags.add('still:done'));
          this.isleEnd();
        } else this.release();
      },
    });
  }

  /** The Release ending: nobody said no. The company stop knowing one another, and go on being kind to strangers. */
  private release(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.act(() => this.flags.add('offer_sera'));
    this.wait(2);
    this.say(undefined, `Sera listens. It is a very gentle voice, and she is very tired, and it is true that it did not hurt.`);
    this.wait(2.4);
    const gone = this.forgetting();
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'dawn';
        this.lantern = false;
        this.alone = false;
        this.placeCompany(300, 1);
        this.cue('unloved');
      };
    });
    this.wait(1.8);
    this.say(undefined, `Morning. The street has been swept.`);
    if (has('bryn')) {
      this.say('BRYN', `Sera, did you bank the`, { left: 'bryn', right: 'sera' });
      this.wait(1.6);
      this.say(undefined, `She stops. She looks at the girl in front of her, and smiles, the way one does at strangers.`);
      this.say('BRYN', `Forgive me. I thought you were someone.`, { left: 'bryn', right: 'sera', exprL: 'smile' });
    } else this.say(undefined, `Someone begins to say her name across the street, and gets as far as the first sound, and smiles instead, the way one does at strangers.`);
    gone('bryn');
    if (has('linnet')) this.say(undefined, `Linnet finds a book in her coat with a great many names in it, in her own hand. She does not know whose they are. She leaves it at the post office, in case somebody comes for it.`);
    gone('linnet');
    if (has('wren')) this.say(undefined, `Wren shows the smallest children how the light goes through her hands. She does not wonder how they came to be like that.`);
    gone('wren');
    if (has('odalys')) this.say(undefined, `The day is warm, and Odalys unwinds her wrappings. Her arm is bare underneath. She cannot think what they were for.`);
    if (has('tollen')) this.act(() => audio.toll('knuckles', 1));
    if (has('tollen')) this.say(undefined, `By the school a bell rings the hour, exactly, and nothing between.`);
    gone('tollen');
    this.act(() => {
      // The company, as strangers: each sets off along the one street on business of their own.
      const keys = this.followers.map((f) => f.key);
      this.followers.splice(0, this.followers.length);
      keys.forEach((k, i) => this.figures.push({ kind: 'hero', id: `r:${k}`, key: k, x: 236 + i * 34, flip: i % 2 === 0 }));
      this.releaseT = 0;
    });
    this.wait(2.6);
    this.say(undefined, `They pass one another on the Still’s one street, and nod. Everyone here is kind to strangers.`);
    this.wait(2.2);
    this.say(undefined, `There is a lamp on the sea wall. It is not lit. Hardly anybody remembers whose it was, and it is swept round, carefully, every morning.`);
    this.wait(2.2);
    this.act(() => audio.music(null));
    this.say(undefined, `Out on the flat water Pell poles the Quiet away, alone, the way the Ferrymen always have.`);
    this.wait(2.6);
    this.say(undefined, `The aether comes up over a calm, empty sea. Nothing hurts. Nothing is loved.`);
    this.act(() => this.flags.add('release'));
    this.isleEnd();
  }

  private stillBeats(): void {
    if (this.quiet || this.queue.length) return;
    // Vespera is found by walking to her: nobody on this island calls out.
    if (this.flags.has('st:keeper') && !this.flags.has('st:word') && this.x > 530) this.theWord();
  }

  private stillHint(): string {
    if (this.flags.has('st:word')) return '';
    if (this.flags.has('st:keeper')) return 'Someone is waiting at the sea wall, at the end of the street.';
    if (this.flags.has('st:letters') && !this.flags.has('st:posted')) return 'Three letters: the baker, the garden with the blue gate, the school. The last house on the street has someone on its step.';
    return 'One street. Nobody here is in a hurry. The last house has someone on its step.';
  }

  private drawStill(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    const dusk = this.light === 'dusk';
    const dawn = this.light === 'dawn';
    this.bandSky(s, night ? [[11, INK.ink], [17, INK.panel], [22, INK.slate]] : dusk ? [[8, INK.plum], [13, INK.rose], [18, INK.ember], [22, INK.gold]] : dawn ? [[9, INK.lilac], [15, INK.rose], [22, INK.bone]] : [[9, INK.lilac], [22, INK.frost]]);
    if (night) for (let i = 0; i < 40; i++) {
      const x = Math.floor(hash(i, 23) * 400 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t + i) > -0.3) s.set(x, 4 + Math.floor(hash(i, 29) * 14), hash(i, 31) > 0.85 ? '+' : '.', hash(i, 31) > 0.85 ? INK.bone : INK.dust);
    }
    const wall = night ? INK.dust : dusk ? INK.rose : INK.paper;
    const shadeInk = night ? INK.slate : dusk ? INK.plum : INK.bone;
    const roof = night ? INK.panel : dusk ? INK.plum : INK.dust;
    const water = night ? INK.panel : dusk ? INK.plum : dawn ? INK.lilac : INK.teal;
    // The sea behind the street, flat as a table, and far out the thing that stood up at the river's mouth.
    const rim = sea.on ? 28 : 22;
    for (let x = 0; x < COLS; x++) for (let y = rim; y < FEET; y++) {
      // Flat water all the way in to the harbour wall, which runs the length of the street behind the houses.
      if (y >= 40 && !sea.on) s.set(x, y, y === 40 ? '_' : (x + cam + y) % 11 === 0 ? '.' : ' ', INK.dust, wall);
      else s.set(x, y, (y === 22 || y === 30) && hash(x + Math.floor(cam * 0.05), y) > 0.9 ? '-' : ' ', night ? INK.dust : INK.paper, water);
    }
    const chx = 118 - Math.round(cam * 0.03);
    for (let d = -9; d <= 9; d++) for (let h = 0; h < 2; h++) if (chx + d >= 0 && chx + d < COLS) s.set(chx + d, rim - 1 - h, ' ', INK.ink, INK.plum);
    for (const [dx, tall] of [[-6, 3], [0, 5], [6, 3]] as Array<[number, number]>) for (let h = 2; h < tall; h++) if (chx + dx >= 0 && chx + dx < COLS) s.set(chx + dx, rim - 1 - h, h === tall - 1 ? '^' : ' ', INK.lilac, INK.plum);
    if (chx >= 0 && chx < COLS && Math.sin(t * 1.3) > -0.6) s.set(chx, rim - 3, '*', INK.paper, INK.plum);
    // The houses: every one the same height, the same white, the same distance from the next.
    const houses: Array<{ x: number; w: number; kind: 'house' | 'post' | 'bread' | 'school' | 'keeper' }> = [
      { x: 30, w: 22, kind: 'house' }, { x: 64, w: 22, kind: 'house' }, { x: 98, w: 26, kind: 'post' }, { x: 200, w: 26, kind: 'bread' },
      { x: 250, w: 20, kind: 'house' }, { x: 346, w: 20, kind: 'house' }, { x: 384, w: 34, kind: 'school' }, { x: 462, w: 22, kind: 'house' }, { x: 496, w: 24, kind: 'keeper' },
    ];
    for (const h of sea.on ? [] : houses) {
      const hx = h.x - cam;
      if (hx > COLS || hx < -h.w - 2) continue;
      // Tall enough to live in, and no taller: the school is the only roof that stands above the rest.
      const top = h.kind === 'school' ? 13 : 16;
      for (let y = top - 5; y < FEET; y++) for (let d = -1; d <= h.w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        if (y < top) {
          // The roof: a plain pitch, swept like everything else.
          const inset = (top - y) * 2 - 1;
          if (d < inset - 1 || d > h.w - inset) continue;
          s.set(x, y, (d + y) % 5 === 0 ? '/' : ' ', INK.slate, roof);
        } else if (d >= 0 && d < h.w) {
          s.set(x, y, y === top ? '_' : ' ', INK.dust, d > h.w - 5 ? shadeInk : wall);
        }
      }
      const put = (d: number, y: number, ch: string, fg: number, bg: number): void => {
        if (hx + d >= 0 && hx + d < COLS) s.set(hx + d, y, ch, fg, bg);
      };
      // One window, one door, one step. The Keeper's is the only window with a light in it after dark.
      const lit = h.kind === 'keeper' && (night || dusk || dawn);
      for (let y = 21; y <= 26; y++) for (let d = 3; d <= 9; d++) put(d, y, y === 23 && d === 6 ? '+' : d === 6 ? '|' : y === 23 ? '-' : ' ', lit ? INK.brass : INK.dust, lit ? INK.gold : night ? INK.ink : INK.slate);
      for (let d = 2; d <= 10; d++) put(d, 27, '=', INK.dust, wall);
      const dx = h.w - 10;
      for (let y = 31; y < FEET; y++) for (let d = dx; d < dx + 7; d++) put(d, y, y === 31 ? '_' : y === 38 && d === dx + 5 ? 'o' : d === dx || d === dx + 6 ? '|' : ' ', INK.slate, h.kind === 'house' ? INK.dust : h.kind === 'keeper' ? INK.brass : INK.teal);
      for (let d = dx - 1; d <= dx + 7; d++) put(d, FEET - 1, '=', INK.dust, wall);
      const sign = h.kind === 'post' ? 'POST' : h.kind === 'bread' ? 'BREAD' : h.kind === 'school' ? 'SCHOOL' : '';
      if (sign) s.sweep(hx + Math.floor((h.w - sign.length) / 2), top + 2, sign, readNear(sign, sign.length, h.x + h.w / 2), INK.slate, INK.brass);
      if (h.kind === 'post') {
        // Pigeonholes through the open hatch, every one of them full.
        for (let y = 30; y <= 38; y++) for (let d = 2; d <= 12; d++) put(d, y, d % 2 ? (hash(d + y * 7, 3) > 0.25 ? '=' : '-') : '|', hash(d, y) > 0.5 ? INK.bone : INK.frost, INK.slate);
        for (let d = 2; d <= 12; d++) put(d, 39, '=', INK.dust, wall);
        put(14, FEET - 2, 'U', INK.dust, wall);
      } else if (h.kind === 'school') {
        // Slates along the wall, and the step where the children draw.
        for (const d of [3, 12]) for (let y = 31; y <= 36; y++) for (let k = 0; k < 7; k++) put(d + k, y, (y === 32 || y === 34) && k > 0 && k < 6 ? '-' : y === 35 && k > 1 && k < 4 ? '-' : ' ', INK.bone, INK.slate);
        if (!night) for (const [d, ink] of [[7, INK.teal], [11, INK.rose], [15, INK.sage]] as Array<[number, number]>) {
          put(d, FEET - 3, 'o', INK.bone, wall);
          put(d, FEET - 2, 'A', ink, wall);
          put(d + 1, FEET - 1, Math.sin(t * 3 + d) > 0 ? ',' : '.', INK.bone, wall);
        }
      }
    }
    // The market: three stalls under striped awnings, and a scale nobody is using.
    for (const sx0 of sea.on ? [] : [146, 164, 182]) {
      const sx = sx0 - cam;
      if (sx > COLS || sx < -16) continue;
      for (let d = 0; d < 14; d++) {
        const x = sx + d;
        if (x < 0 || x >= COLS) continue;
        for (const y of [28, 29]) s.set(x, y, ' ', INK.ink, d % 4 < 2 ? (night ? INK.slate : INK.rose) : wall);
        if (d % 2) s.set(x, 30, 'v', night ? INK.slate : INK.rose);
        if (d === 0 || d === 13) for (let y = 30; y < FEET; y++) s.set(x, y, '|', INK.dust);
        if (d > 0 && d < 13) {
          s.set(x, 40, '_', INK.dust, INK.brass);
          s.set(x, 39, hash(sx0 + d, 5) > 0.6 ? 'o' : hash(sx0 + d, 5) > 0.3 ? 'u' : ' ', hash(sx0 + d, 9) > 0.5 ? INK.sage : INK.gold);
        }
      }
    }
    // The two gardens: a low wall between, a blue gate, and the same kingcups down both sides of it.
    const gx = 262 - cam;
    for (let d = 0; d < 96 && !sea.on; d++) {
      const x = gx + d;
      if (x < 0 || x >= COLS) continue;
      const mid = d >= 46 && d <= 49;
      if (mid) for (let y = 37; y < FEET; y++) s.set(x, y, (y + d) % 2 ? '#' : '=', INK.dust, shadeInk);
      else {
        const nearWall = d > 34 && d < 61;
        const row = d % 4 === 1;
        // Beds of turned earth, and in them rows of the same flower: tallest and thickest along the wall they share.
        const bed = night ? INK.panel : INK.sage;
        s.set(x, FEET - 1, row ? '|' : ',', INK.teal, bed);
        s.set(x, FEET - 2, row ? '|' : ' ', INK.teal, bed);
        if (row) s.set(x, FEET - 3, nearWall ? '*' : hash(d, 11) > 0.5 ? '"' : "'", nearWall ? (night ? INK.brass : INK.gold) : INK.teal, nearWall ? bed : undefined);
        if (row && nearWall) s.set(x, FEET - 4, Math.sin(t * 1.2 + d) > 0.3 ? '*' : '.', night ? INK.brass : INK.gold);
      }
      if (d === 8 || d === 9) for (let y = 39; y < FEET; y++) s.set(x, y, '|', INK.paper, INK.frost);
    }
    // The well, and a bench facing nothing in particular.
    const wx = 440 - cam;
    if (wx > -14 && wx < COLS && !sea.on) {
      const put = (d: number, y: number, ch: string, fg: number, bg?: number): void => {
        if (wx + d >= 0 && wx + d < COLS) s.set(wx + d, y, ch, fg, bg);
      };
      for (let d = 0; d < 9; d++) {
        put(d, 33, d === 0 ? '/' : d === 8 ? '\\' : '-', INK.dust, roof);
        for (let y = 41; y < FEET; y++) put(d, y, d % 3 === 0 ? '|' : '_', INK.dust, shadeInk);
      }
      for (let y = 34; y < 41; y++) {
        put(0, y, '|', INK.dust);
        put(8, y, '|', INK.dust);
        put(4, y, ':', INK.bone);
      }
      for (let d = 12; d < 22; d++) put(d, FEET - 3, '=', INK.dust, INK.brass);
      put(12, FEET - 2, '|', INK.dust);
      put(21, FEET - 2, '|', INK.dust);
    }
    // The sea wall at the street's end, whitewashed, and after the Release a lamp on it that is not lit.
    const ex = 536 - cam;
    for (let d = 0; d < 30 && !sea.on; d++) {
      const x = ex + d;
      if (x < 0 || x >= COLS) continue;
      for (let y = 40; y < FEET; y++) s.set(x, y, y === 40 ? '_' : (d + y) % 6 === 0 ? '.' : ' ', INK.dust, d > 22 ? shadeInk : wall);
    }
    if (this.releaseT >= 0 && !sea.on && ex + 14 >= 0 && ex + 14 < COLS) {
      s.set(ex + 14, 39, 'A', INK.brass);
      s.set(ex + 14, 38, 'o', INK.dust);
    }
    if (this.vesperaX > 0 && this.vesperaX - cam > -20 && this.vesperaX - cam < COLS) drawFoe(s, 'vespera1', this.vesperaX - cam, FEET - 27, t, 'idle');
    // The street itself: pale, level, and swept in the same strokes from one end to the other.
    for (let y = FEET; y < 48 && !sea.on; y++) for (let x = 0; x < COLS; x++) {
      const wxx = x + cam;
      const stroke = (wxx + y * 3) % 9 === 0;
      s.set(x, y, stroke ? '/' : ' ', night ? INK.slate : INK.dust, night ? INK.panel : dusk ? INK.plum : y === FEET ? INK.paper : INK.bone);
    }
  }

  // ------------------------------------------------------------------ Chapter 19: The Bell Shards

  /**
   * Chapter 19: what is left of the Ever-Bell, about a rock at low water. Tollen drifts among the pieces, ringing
   * them at random, his name forgotten. Three shards held his town: two on the rock, one down the deep side (a
   * dive). Fitted, they will take one name; every Sentry in the sea comes to the sound; then each of the company
   * takes a turn at the rope.
   */
  static shards(company: HeroKey[], level: number, owed = false): Walk {
    const w = new Walk('bell');
    w.street = 'shards';
    w.light = 'day';
    w.x = 20;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace']) w.flags.add(f);
    w.bellStage = 60;
    w.peal = 0;
    w.vesperaX = -99;
    w.isleLevel = level;
    for (const k of company) w.join(k);
    w.placeCompany(w.x, 1);
    w.figures = [{ kind: 'hero', id: 'tollen', key: 'tollen', x: 124, flip: true }];
    if (owed) w.flags.add('offer3:owed');
    w.cue('tollen_cracked');
    w.quiet = true;
    w.say(undefined, `The Bell Shards. What is left of the Ever-Bell lies about a rock at low water, in pieces the size of carts, green already, and every one of them humming.`);
    w.say(undefined, `Each piece has a handful of names in it. Put an ear to one and it is a street.`);
    w.say(undefined, `Out in the shallows a small cracked bell is drifting from shard to shard, striking each as he comes to it. He does not keep time.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private shardsTalk(id: string): void {
    const again = this.flags.has(`sh2:${id}`);
    this.flags.add(`sh2:${id}`);
    const n = (): number => ['shard:1', 'shard:2', 'shard:3'].filter((f) => this.flags.has(f)).length;
    if (id === 's:boat') {
      this.say(undefined, `Pell, standing the Quiet off the bronze. “It’d ring her like a spoon on a glass.”`);
      this.act(() => {
        this.done = true;
        this.fadeDir = 1;
        this.pending = () => this.onDone?.();
      });
    } else if (id === 's:lip' || id === 's:mark') {
      const f = id === 's:lip' ? 'shard:1' : 'shard:2';
      if (this.flags.has(f)) return this.say(undefined, `The big piece hums on without the part she took. It has other streets in it.`);
      this.say(undefined, id === 's:lip' ? `The lip of the Ever-Bell, on its side. Sera puts her ear to it. A street, said very fast, over and over: the ringers’ row, in the town under the hill.` : `A piece with the founder’s mark on it. Inside the hum: a chandler’s, a school, a well with a bucket. The same town.`);
      if (!this.flags.has('tollen:met')) return this.say(undefined, `A bit of it is loose. She does not know yet why she would want it.`);
      this.say(undefined, `Where the crack ran there is a piece no bigger than a plate, loose. It comes away in her hands, still saying its street.`);
      this.act(() => {
        this.flags.add(f);
        if (n() === 3) this.fitted();
      });
    } else if (id === 's:deep') {
      if (this.flags.has('shard:3')) return this.say(undefined, `The deep side of the rock. The rope is still wet.`);
      if (!this.flags.has('tollen:met')) return this.say(undefined, `The deep side of the rock. The biggest piece went down here. The water over it is the colour of a bruise, and it hums.`);
      this.say(undefined, again ? `The rope, and the deep side of the rock.` : `The biggest piece went down the deep side: the crown of the bell, where the ringers’ loft was. Pell throws the rope across without being asked.`);
      this.act(() => {
        this.request = 'dive';
      });
    } else if (id === 's:tollen' && this.figures.some((f) => f.id === 'tollen')) {
      if (this.flags.has('tollen:met')) return this.say('TOLLEN', n() >= 2 ? `There’s a piece missing. I can hear where it isn’t.` : `Is it dawn yet?`, { left: 'sera', right: 'tollen' });
      this.quiet = true;
      this.say(undefined, `He comes round when she speaks, the way a weathercock does.`);
      this.say('TOLLEN', `Is it dawn? I ring at dawn. There’s a thing I ring.`, { left: 'sera', right: 'tollen' });
      this.say('SERA', `Your name.`, { left: 'sera', right: 'tollen' });
      this.say('TOLLEN', `That’s it. What is it?`, { left: 'sera', right: 'tollen', exprR: 'sad' });
      this.say('SERA', `Tollen.`, { left: 'sera', right: 'tollen' });
      this.wait(1.4);
      this.say('TOLLEN', `Tollen. Tollen. No. It doesn’t ring. It only gets said.`, { left: 'sera', right: 'tollen', exprR: 'sad' });
      this.say('TOLLEN', `The second part used to take longer, some mornings. Now it’s both. It wants ringing, on something that knew me.`, { left: 'sera', right: 'tollen' });
      this.say(undefined, `The town under the hill is in three of these pieces. Two are on the rock. The third went down the deep side.`);
      this.act(() => {
        this.flags.add('tollen:met');
        this.quiet = false;
      });
    }
  }

  /** Back up the rope from the deep side, with the crown piece or without it. */
  diveDone(found: boolean): void {
    if (!found) return this.say(undefined, `Pell hauls her up over the lip of the rock with nothing. The crown is still down there, humming.`);
    this.say(undefined, `A piece of the crown, with the ringers’ loft in it: a stair, a row of pegs, six ropes. It is the size of a hand and it weighs like a child.`);
    this.flags.add('shard:3');
    if (this.flags.has('shard:1') && this.flags.has('shard:2')) this.fitted();
  }

  /** Three pieces from three sides of one crack. */
  private fitted(): void {
    this.quiet = true;
    // Over to the stump of the tower, where there is a window to hang it in.
    this.placeCompany(62, -1);
    this.act(() => audio.music(null));
    this.say(undefined, `Three pieces, from three sides of the same crack. They fit.`);
    this.say(undefined, `Sera binds them with the Quiet’s mooring rope and hangs them in the stump of the tower, in its last window. It is a bell again, about the size of a bucket.`);
    this.wait(1.2);
    this.say(undefined, `The humming on the rock changes. Out on the water, every Sentry in the sea turns the same way.`);
    this.act(() => {
      this.flags.add('fitted');
      this.quiet = false;
      this.fight = { foes: ['sentrychoir'], boss: 'sentrychoir', sea: true, level: this.isleLevel, lead: 'The Sentries have come to the broken bell, all of them. They begin to ring, one after another, in canon.' };
    });
  }

  private shardsAfterFight(): void {
    const has = (k: HeroKey): boolean => this.followers.some((f) => f.key === k);
    this.flags.add('shards:done');
    this.quiet = true;
    this.placeCompany(64, -1);
    const tf = this.figures.find((f) => f.id === 'tollen');
    if (tf) {
      tf.x = 46;
      tf.flip = false;
    }
    this.say(undefined, `The Sentries hang where they stopped, and do not ring.`);
    this.say(undefined, `The patched bell will take one name. Pell’s rope goes up over the sill. Tollen has drifted in under it without being called.`);
    this.say(undefined, `Sera takes the rope first.`);
    this.act(() => audio.toll('patched'));
    this.say(undefined, `TOL. LEN.`);
    if (has('odalys')) {
      this.say('ODALYS', `I’ve only ever burned them.`, { left: 'odalys' });
      this.act(() => audio.toll('patched'));
      this.say(undefined, `She pulls. TOL. LEN.`);
    }
    if (has('linnet')) {
      this.say('LINNET', `(Two syllables. I’ve checked.)`, { left: 'linnet' });
      this.act(() => audio.toll('patched'));
      this.say(undefined, `She pulls. TOL. LEN.`);
    }
    if (has('ilm')) {
      this.say('ILM', `One whole name, forward, with no gap. I have stood under many bells, and never pulled one.`, { left: 'ilm' });
      this.act(() => audio.toll('patched'));
      this.say(undefined, `He pulls. TOL. LEN.`);
    }
    if (has('wren')) {
      this.say('WREN', `It knows this one. Listen.`, { left: 'wren' });
      this.act(() => audio.toll('patched'));
      this.say(undefined, `She pulls. TOL. LEN.`);
    }
    if (has('bryn')) {
      this.say('BRYN', `Hauled worse than this.`, { left: 'bryn' });
      this.act(() => audio.toll('patched'));
      this.say(undefined, `She pulls. TOL. LEN.`);
    }
    this.act(() => this.cue('tollen'));
    this.wait(1.6);
    this.say('TOLLEN', `Tollen.`, { left: 'sera', right: 'tollen' });
    this.wait(1.2);
    this.say('TOLLEN', `Thank you. It’s very loud in here when it’s quiet.`, { left: 'sera', right: 'tollen' });
    this.act(() => {
      this.flags.add('found:tollen');
      this.figures = this.figures.filter((f) => f.id !== 'tollen');
      this.join('tollen');
      const me = this.followers[this.followers.length - 1];
      me.w.x = 46;
      this.stay = 'tollen';
    });
    this.say('TOLLEN', `Behind me. When we go. I remember that part.`, { left: 'sera', right: 'tollen' });
    this.say(undefined, `Tollen is with Sera again. The lantern takes a little more oil.`);
    this.act(() => {
      this.stay = null;
    });
    if (this.flags.has('offer3:owed')) {
      // The Choir stood up before he was found: her voice has been waiting for him.
      this.act(() => {
        this.fadeDir = 1;
        this.pending = () => {
          this.light = 'night';
          audio.music(null);
          this.flags.add('night:tollen');
        };
      });
      this.wait(1.6);
      this.say(undefined, `They sleep on the rock, under the patched bell. Tollen hangs in the window beside it and rings the hours very softly, so as not to wake them.`);
      this.act(() => audio.toll('knuckles', 3, 1.6));
      this.wait(4.6);
      return this.thirdOffer(`Later. A voice comes in over the water with the tide. It is speaking to Tollen, and only to Tollen.`, 'ON THE WATER');
    }
    this.isleEnd();
  }

  /** What the Bell Shards add to the rock: the pieces, green and humming; the patched bell in the tower's last window. */
  private drawShards(s: Screen, t: number, cam: number): void {
    const piece = (x0: number, w: number, h: number, seed: number, taken: boolean): void => {
      for (let d = 0; d < w; d++) {
        const x = x0 - cam + d;
        if (x < 0 || x >= COLS) continue;
        // A curved wall of bronze lying on its side: higher at one end, the lip rolled.
        const top = FEET - 1 - Math.round(h * Math.sin((d / (w - 1)) * Math.PI * 0.8 + 0.3));
        for (let y = top; y <= FEET - 1; y++) {
          const hum = Math.sin(t * 3 + d * 0.9 + seed) > 0.75 && y === top;
          const green = hash(d + seed * 9, y) > 0.55;
          s.g[y * COLS + x] = 0;
          s.set(x, y, hum ? '~' : y === top ? '=' : green ? ':' : ' ', hum ? INK.paper : y === top ? INK.gold : INK.teal, green ? INK.sage : INK.brass);
        }
      }
      // Where the plate-sized piece came away.
      if (taken) {
        const x = x0 - cam + Math.floor(w / 2);
        if (x >= 1 && x < COLS - 1) for (let dx = -1; dx <= 1; dx++) s.set(x + dx, FEET - 3, ' ', INK.ink, INK.panel);
      }
    };
    piece(40, 20, 7, 1, this.flags.has('shard:1'));
    piece(80, 16, 5, 2, this.flags.has('shard:2'));
    // Others, further out, half under.
    for (const [x0, w] of [[108, 9], [142, 12]]) for (let d = 0; d < w; d++) {
      const x = x0 - cam + d;
      if (x < 0 || x >= COLS) continue;
      const up = Math.round(2 * Math.sin((d / (w - 1)) * Math.PI));
      for (let k = 0; k <= up; k++) s.set(x, FEET + 1 - k, k === up ? '=' : ' ', INK.gold, INK.brass);
    }
    // The patched bell, hung in the last window of the stump.
    if (this.flags.has('fitted')) {
      const bx = 34 - cam + 5;
      const swing = this.flags.has('shards:done') ? Math.round(Math.sin(t * 2.2)) : 0;
      for (let r = 0; r < 4; r++) for (let d = -r; d <= r; d++) {
        const x = bx + 1 + d + swing;
        if (x < 0 || x >= COLS || Math.abs(d) > 2) continue;
        s.g[(FEET - 8 + r) * COLS + x] = 0;
        s.set(x, FEET - 8 + r, r === 3 ? '_' : d === 0 && r === 1 ? '/' : ' ', INK.ink, r === 3 ? INK.gold : INK.brass);
      }
      if (bx + 1 >= 0 && bx + 1 < COLS) s.set(bx + 1, FEET - 9, '|', INK.bone);
    }
  }

  /** A glass seedling that has been planted: two leaves, catching what light there is. */
  private drawSapling(s: Screen, x: number, y: number, t: number, ink: number = INK.frost, glint: number = INK.paper): void {
    if (x < 1 || x >= COLS - 1) return;
    for (const yy of [y, y - 1, y - 2]) for (const xx of [x - 1, x, x + 1]) s.g[yy * COLS + xx] = 0;
    s.set(x, y, '|', ink);
    s.set(x, y - 1, '|', ink);
    s.set(x - 1, y - 2, '\\', Math.sin(t * 2 + x) > 0.6 ? glint : ink);
    s.set(x + 1, y - 2, '/', ink);
    s.set(x, y - 2, Math.sin(t * 1.5 + x) > 0.8 ? '*' : '.', glint);
  }

  /** The Quiet: a hull with nothing written on it. */
  private drawQuiet(s: Screen, bx: number, t: number): void {
    for (let dx = 0; dx < 26; dx++) {
      const x = bx + dx;
      if (x < 0 || x >= COLS) continue;
      const bob = Math.round(Math.sin(t * 1.1) * 0.4);
      const rise = dx < 3 ? 2 - dx : dx > 22 ? dx - 23 : 0;
      for (let r = 0; r < 3; r++) {
        const y = FEET - 2 + bob + r - (r === 0 ? rise : 0);
        if (r === 2 && (dx < 2 || dx > 23)) continue;
        s.g[y * COLS + x] = 0;
        s.set(x, y, r === 0 ? '=' : dx % 5 === 2 ? '|' : ' ', INK.slate, r === 0 ? INK.bone : r === 1 ? INK.dust : INK.slate);
      }
    }
  }

  /** The Kiln Island: stones into the sea, the new stones, the line, and the Great Kiln under its own smoke. */
  private drawKilnIsle(s: Screen, t: number, cam: number): void {
    const out = this.kilnOut;
    const up = this.kilnUp;
    const KX = 262;
    const kx = KX - cam;
    // An ash sky: no sun in it, and a pall along the top that the Kiln put there.
    const SKY = [INK.slate, INK.dust, INK.bone, INK.bone, INK.paper, INK.paper];
    for (let y = 3; y < (sea.on ? 30 : 26); y++) {
      const f = ((y - 3) / 23) * (SKY.length - 1);
      for (let x = 0; x < COLS; x++) {
        const near = Math.max(0, 1 - Math.abs(x - kx) / 46);
        const k = f + Math.sin((x + cam * 0.15) * 0.04 + y * 0.5 + t * 0.03) * 0.5 - (y < 9 ? near * 1.6 : 0);
        let ink: number = SKY[Math.max(0, Math.min(SKY.length - 1, Math.floor(k + bayerAt(x, y) * 0.9)))];
        // The fire on the underside of its own smoke.
        if (!out && y > 12 && near > 0 && bayerAt(x, y) < near * ((y - 12) / 13) * 1.1) ink = y > 21 && near > 0.5 ? INK.ember : INK.rose;
        s.g[y * COLS + x] = 0;
        s.set(x, y, ' ', INK.ink, ink);
      }
    }
    openSky.drawn(s, true);
    // The sea, past the back of the island, with the ash lying on it.
    for (let y = 26; y < 30 && !sea.on; y++) for (let x = 0; x < COLS; x++) {
      const ash = hash(Math.floor((x + cam * 0.4) / 2), y * 7) > 0.45;
      s.g[y * COLS + x] = 0;
      s.set(x, y, ash ? '-' : ' ', INK.bone, y === 26 ? INK.slate : INK.dust);
    }
    if (sea.on) {
      // The rest of it is built. Pell, a boat's length out, sitting in her.
      if (9 - cam > -12) drawFolk(s, 9 - cam, FEET - FOLK_H - 2, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, '');
      return;
    }
    // The smoke: straight up, because there is no wind.
    if (!out && !up && kx > -30 && kx < COLS + 30) {
      for (let y = 3; y < FEET - 20; y++) {
        const up = FEET - 20 - y;
        const half = 3 + Math.floor(up / 5);
        for (let d = -half; d <= half; d++) {
          const x = kx + d;
          if (x < 0 || x >= COLS) continue;
          const edge = Math.abs(d) / (half + 1);
          const roll = Math.sin(y * 0.9 - t * 1.6 + d * 0.5);
          if (edge > 0.75 && roll < 0) continue;
          s.g[y * COLS + x] = 0;
          s.set(x, y, roll > 0.55 ? 'o' : roll < -0.6 ? '.' : ' ', INK.dust, edge < 0.35 ? INK.panel : INK.slate);
        }
      }
    }
    // The back of the island: ash over heather, down to the path.
    for (let y = 30; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const r = hash(wx, y + 71);
      const heather = r > 0.975;
      s.g[y * COLS + x] = 0;
      if (wx < 20 + (y - 30) * 0.6) {
        // The landing end: water, with the ash lying on it.
        s.set(x, y, hash(Math.floor(wx / 2), y * 5) > 0.45 ? '-' : ' ', INK.bone, y < 33 ? INK.dust : INK.slate);
        continue;
      }
      s.set(x, y, heather ? '"' : r > 0.8 ? (r > 0.9 ? '.' : ',') : ' ', heather ? INK.plum : INK.dust, y === 30 ? INK.dust : y < 33 && bayerAt(x, y) > (y - 30) / 3 ? INK.dust : INK.bone);
    }
    // The new stones: hip-high, cut since the Flood, as close as people at a market.
    for (let i = 0; i < (this.behindFight ? 0 : 46); i++) {
      const wx = 50 + i * 4.6 + Math.floor(hash(i, 21) * 3);
      if (wx > KX - 34) break;
      const row = i % 3;
      const x0 = Math.round(wx - cam);
      const base = FEET - 2 - row * 2;
      const hgt = 3 + (hash(i, 23) > 0.6 ? 1 : 0);
      for (let y = base - hgt; y <= base; y++) for (let d = 0; d < 3; d++) {
        const x = x0 + d;
        if (x < 0 || x >= COLS) continue;
        if (y === base - hgt && d !== 1) continue;
        s.g[y * COLS + x] = 0;
        s.set(x, y, y > base - hgt && d === 1 && y % 2 === 0 ? '-' : ' ', INK.panel, d === 2 ? INK.panel : y === base - hgt ? INK.dust : row === 2 ? INK.dust : INK.slate);
      }
    }
    // The old stones, by the path. The third from where the gate was is Merrin Fenn's.
    for (const [sx0, w, h, seed] of [[58, 8, 13, 31], [72, 7, 11, 32], [84, 11, 16, 33], [132, 8, 13, 34], [162, 10, 15, 35], [186, 7, 11, 36]]) {
      const sx = sx0 - cam;
      if (sx > -12 && sx < COLS) this.standingStone(s, sx, w, h, !this.behindFight, seed, cam);
    }
    const mx = 84 - cam;
    if (mx > -12 && mx < COLS) {
      s.fill(mx + 2, FEET - 13, 6, 1, this.behindFight ? INK.dust : INK.panel);
      s.fill(mx + 3, FEET - 11, 4, 1, this.behindFight ? INK.dust : INK.panel);
      s.sweep(mx + 2, FEET - 13, 'MERRIN', readNear('merrin', 6, 89.5), this.behindFight ? INK.panel : INK.bone, this.behindFight ? INK.panel : INK.gold, INK.paper);
      s.sweep(mx + 3, FEET - 11, 'FENN', readNear('merrin fenn', 4, 89.5), this.behindFight ? INK.panel : INK.bone, this.behindFight ? INK.panel : INK.gold, INK.paper);
      if (this.heskStone === 'taken') for (let d = 2; d < 8; d++) if (mx + d >= 0 && mx + d < COLS) s.set(mx + d, FEET - 1, d % 2 ? '@' : 'o', INK.slate, INK.paper);
    }
    // Odalys's own stone, back in its gap in the ring until she takes it out again.
    if (!this.odalysAway && this.heskStone !== 'asked') {
      const ox = 229 - cam;
      for (let r = 0; r < 2; r++) for (let d = 0; d < 4; d++) {
        const x = ox + d;
        if (x < 0 || x >= COLS || (r === 0 && (d === 0 || d === 3))) continue;
        s.g[(FEET - 3 + r) * COLS + x] = 0;
        s.set(x, FEET - 3 + r, r === 1 && (d === 1 || d === 2) ? '-' : ' ', INK.ember, r === 0 ? INK.slate : INK.panel);
      }
    }
    // The circle round the Kiln, and Hesk's stone in it.
    for (const [sx0, w, h, seed] of [[236, 9, 10, 41], [208, 7, 9, 43], [300, 7, 10, 42]]) {
      const sx = sx0 - cam;
      if (sx <= -12 || sx >= COLS || (seed === 41 && !out)) continue;
      this.standingStone(s, sx, w, h, !this.behindFight || seed === 41, seed, cam);
      if (seed !== 41) continue;
      // Hers has nothing on it until the end.
      for (let y = FEET - 9; y < FEET; y++) for (let d = 1; d < w - 1; d++) if (sx + d >= 0 && sx + d < COLS) s.set(sx + d, y, ' ', INK.ink, d === 1 ? INK.dust : INK.slate);
      if (this.heskStone) {
        ['HESK', 'FENN'].forEach((line, r) => {
          const read = Math.floor(readNear(r ? 'hesk fenn' : 'hesk', 4, 240.5));
          for (let i = 0; i < 4; i++) {
            // Asked for: the Kiln's own ember, even. Taken: cold ash, and the N leans.
            const lean = this.heskStone === 'taken' && r === 1 && i === 3 ? 1 : 0;
            const x = sx + 2 + i + (this.heskStone === 'taken' ? r : 0);
            const lit = this.heskStone === 'asked' && Math.sin(t * 2 + i + r) > -0.6;
            if (x >= 0 && x < COLS) s.set(x, FEET - 7 + r * 2 + lean, i < read ? line[i] : scriptOf(line[i]), this.heskStone === 'asked' ? (lit ? INK.gold : INK.ember) : INK.bone, this.heskStone === 'asked' ? INK.panel : INK.slate);
          }
        });
      }
    }
    // The Great Kiln: fed until the brick split. Afterwards, a drift of letters.
    if (kx > -40 && kx < COLS + 40 && !up) {
      if (!out) {
        const H = 21;
        for (let y = FEET - H; y <= FEET; y++) {
          const r = y - (FEET - H);
          const half = Math.round(Math.sqrt(Math.max(0, 1 - ((H - r) / H) ** 2)) * 27);
          for (let d = -half; d <= half; d++) {
            const x = kx + d;
            if (x < 0 || x >= COLS) continue;
            const up = FEET - y;
            const mouth = up < 9 && Math.abs(d) <= Math.round(7 * Math.sqrt(Math.max(0, 1 - (up / 9) ** 2)));
            const flick = Math.sin(t * 7 + d + up) > 0;
            const heart = Math.abs(d) <= 3 && up < 6;
            // Cracks up through the brick from the mouth, with the fire standing in them.
            const crack = !mouth && (Math.abs(d - Math.round(Math.sin(up * 0.9) * 2) - 13) < 1 || Math.abs(d + Math.round(Math.sin(up * 0.7 + 1) * 2) + 15) < 1 || (up > 9 && Math.abs(d - Math.round(Math.sin(up * 1.1 + 2) * 1.5) + 2) < 1));
            if (mouth) s.set(x, y, flick ? '^' : '*', heart ? INK.paper : INK.gold, heart ? INK.gold : INK.ember);
            else if (crack) s.set(x, y, Math.sin(t * 5 + up) > 0 ? '*' : '\'', INK.gold, INK.ember);
            else s.set(x, y, (d + (r % 2) * 2) % 4 === 0 ? '|' : '=', INK.slate, INK.panel);
            s.g[y * COLS + x] = 0;
          }
        }
        // Its light on the path.
        for (let d = -14; d <= 14; d++) {
          const x = kx + d;
          if (x >= 0 && x < COLS && Math.abs(d) > 3) s.set(x, FEET + 1, Math.sin(t * 5 + d) > 0 ? '~' : '-', Math.abs(d) < 8 ? INK.gold : INK.ember);
        }
      } else {
        // What is left of the dome: one side of it, and half the arch of the mouth with nothing in it.
        for (let y = FEET - 17; y <= FEET; y++) for (let d = 10; d <= 27; d++) {
          const x = kx + d;
          if (x < 0 || x >= COLS) continue;
          const up = FEET - y;
          if (up > 17 - Math.floor(hash(d, 77) * 4) - Math.max(0, 16 - d) || d > 27 - Math.floor(up / 6)) continue;
          const mouth = d < 15 && up < 8 - (d - 10);
          s.g[y * COLS + x] = 0;
          s.set(x, y, mouth ? ' ' : (d + (up % 2) * 2) % 4 === 0 ? '|' : '=', INK.slate, mouth ? INK.ink : INK.panel);
        }
        // What stood up and came down: a drift against it, every brick a letter out of somebody's name. Cold.
        const ABC = 'ADEHILMNORST';
        for (let d = -18; d <= 30; d++) {
          const x = kx + d;
          if (x < 0 || x >= COLS) continue;
          const k = (d - 6) / 24;
          const hgt = Math.round((1 - k * k) * 8 + hash(d + 80, 5) * 2 - 1);
          for (let up = 0; up < hgt; up++) {
            const y = FEET - up;
            const top = up >= hgt - 2;
            const letter = hash(d, up + 9) > (top ? 0.25 : 0.45);
            s.g[y * COLS + x] = 0;
            s.set(x, y, letter ? ABC[Math.floor(hash(d * 3 + up, 17) * ABC.length)] : ' ', top ? INK.paper : INK.dust, top ? INK.slate : INK.panel);
          }
        }
      }
    }
    // Ash coming down everywhere, slowly, straight.
    for (let i = 0; i < (out ? 14 : 34); i++) {
      const life = (t * (0.05 + hash(i, 91) * 0.05) + hash(i, 92)) % 1;
      const x = Math.floor(hash(i, 93) * COLS);
      const y = 4 + Math.floor(life * (FEET - 5));
      const on = s.bg[y * COLS + x];
      s.set(x, y, '.', on === INK.bone || on === INK.paper || on === INK.dust ? INK.slate : INK.bone);
    }
    if (!out) this.embers(s, t, 14);
    // The path: packed ash.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      for (let y = FEET - 1; y <= FEET + 2; y++) {
        s.g[y * COLS + x] = 0;
        s.set(x, y, hash(wx, y) > 0.85 ? '.' : ' ', INK.slate, y === FEET + 2 ? INK.panel : INK.dust);
      }
      for (let y = FEET + 3; y <= 47; y++) {
        s.g[y * COLS + x] = 0;
        s.set(x, y, ' ', INK.ink, INK.ink);
      }
    }
    // Stood up and gone from its floor: a ring of broken brick, and the bed of the fire it left.
    if (up && kx > -40 && kx < COLS + 40) {
      for (let d = -27; d <= 27; d++) {
        const x = kx + d;
        if (x < 0 || x >= COLS) continue;
        const rim = Math.abs(d) > 19;
        const hgt = rim ? 2 + Math.floor(hash(d, 55) * 4) : 1;
        for (let k = 0; k < hgt; k++) {
          const y = FEET - k;
          s.g[y * COLS + x] = 0;
          if (rim) s.set(x, y, (d + k) % 3 === 0 ? '|' : '=', INK.slate, INK.panel);
          else s.set(x, y, Math.sin(t * 6 + d * 1.7) > 0.2 ? '^' : '*', Math.abs(d) < 8 ? INK.paper : INK.gold, Math.abs(d) < 8 ? INK.gold : INK.ember);
        }
      }
    }
    // On the pale ash it is drawn dark, with a green glint: the only green on the island.
    if (this.flags.has('seed:kiln')) this.drawSapling(s, 215 - cam, FEET - 2, t, INK.teal, INK.sage);
    // The Nameburnt's fire, afterwards: a pot on three stones.
    for (const f of this.figures) {
      if (f.kind !== 'fire' || this.behindFight) continue;
      const fx = f.x - cam;
      for (let d = -2; d <= 2; d++) {
        const x = fx + d;
        if (x < 0 || x >= COLS) continue;
        s.g[(FEET - 2) * COLS + x] = 0;
        s.g[(FEET - 3) * COLS + x] = 0;
        s.set(x, FEET - 2, Math.sin(t * 7 + d * 2) > 0 ? '^' : '*', Math.abs(d) < 2 ? INK.paper : INK.gold, Math.abs(d) < 2 ? INK.gold : INK.ember);
        if (Math.abs(d) < 2) s.set(x, FEET - 3, d === 0 ? 'U' : Math.sin(t * 5 + d) > 0.3 ? '\'' : ' ', d === 0 ? INK.bone : INK.gold, d === 0 ? INK.panel : INK.ember);
      }
    }
    // The landing: the sea comes up over the path, with old stones standing in it.
    const shore = 28 - cam;
    if (shore > 0) {
      for (const [sx0, w, h, seed] of [[3, 8, 12, 51], [15, 7, 9, 52]]) this.standingStone(s, sx0 - cam, w, h, true, seed, cam);
      for (let y = FEET - 3; y <= 47; y++) for (let x = 0; x < Math.min(COLS, shore + (y > FEET ? 2 : 0)); x++) {
        const wx = x + cam;
        const d = (y - (FEET - 3)) / (47 - (FEET - 3));
        const ash = hash(Math.floor(wx / 2), y * 5) > 0.4 && !(y === FEET - 2 && wx < 26);
        const edge = x >= shore - 2 && y <= FEET;
        s.g[y * COLS + x] = 0;
        // The line the Quiet cut through the ash, coming in.
        s.set(x, y, edge ? '~' : ash ? (d > 0.4 ? '~' : '-') : ' ', INK.bone, edge ? INK.dust : d < 0.5 ? INK.slate : INK.panel);
      }
      this.drawQuiet(s, 0 - cam, t);
      drawFolk(s, 9 - cam, FEET - FOLK_H - 2, t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, '');
    }
    // Tamsin's crate of jars.
    const jx = 186 - cam;
    {
      for (let d = 0; d < 7; d++) {
        const x = jx + d;
        if (x < 0 || x >= COLS) continue;
        s.set(x, FEET - 1, d % 3 === 0 ? '|' : '=', INK.panel, INK.brass);
        if (d % 2 === 1) {
          s.set(x, FEET - 2, 'o', INK.paper, [INK.teal, INK.lilac, INK.gold][(d >> 1) % 3]);
          s.set(x, FEET - 3, '\'', INK.brass);
        }
      }
    }
  }

  /** Vespera asks for the lamps of Vell at dusk, and Sera gives her one true thing about them. */
  private theLamps(): void {
    this.act(() => {
      this.quiet = true;
      audio.music('vespera');
    });
    this.say(undefined, `Vespera is at the edge of the rock with the hem of her veil lifted out of the water. She does not turn round.`);
    this.say('VESPERA', `I wanted to set the world down gently. Ottilie dropped it.`, { left: 'sera', right: 'vespera' });
    this.wait(2);
    this.say('VESPERA', `Tell me something, lamplighter. What did Vell’s lamps look like from the river at dusk?`, { left: 'sera', right: 'vespera' });
    this.say('VESPERA', `I sang there nine years. I can’t find it.`, { left: 'sera', right: 'vespera', exprR: 'sad' });
    this.queue.push({
      kind: 'choice',
      text: 'What Sera tells her.',
      options: ['The order they were lit in', 'The colour on the water', 'Who was holding them'],
      on: (i) => {
        this.flags.add(`lamps:${['order', 'colour', 'hands'][i]}`);
        if (i === 0) {
          this.say('SERA', `The Row first. Then the Steps. Then the Oil Market all at once, because Nan did hers with a taper on a pole and wouldn’t wait.`, { left: 'sera', right: 'vespera' });
          this.say('SERA', `From the river it looked like someone writing a word, and going back to dot it.`, { left: 'sera', right: 'vespera' });
        } else if (i === 1) {
          this.say('SERA', `Yellow. Not gold. Butter left out.`, { left: 'sera', right: 'vespera' });
          this.say('SERA', `And every one of them twice, once up and once in the water. The one in the water was always the steadier.`, { left: 'sera', right: 'vespera' });
        } else {
          this.say('SERA', `You couldn’t see the lamps for the people. Dace on the bridge with his arm up. Maud. Old Cobb, who did the Court and took an hour over it.`, { left: 'sera', right: 'vespera' });
          this.say('SERA', `From the river it looked like the lamps were being held up. They were.`, { left: 'sera', right: 'vespera' });
        }
        this.act(() => {
          this.light = 'dusk';
        });
        this.wait(1.6);
        this.say(undefined, `Vespera listens with her eyes shut. It gets dark while Sera is telling it.`);
        this.wait(2);
        this.say('VESPERA', `Thank you.`, { left: 'sera', right: 'vespera' });
        this.wait(1.6);
        this.say('VESPERA', `That was mine once. Now all I have is that you told me.`, { left: 'sera', right: 'vespera', exprR: 'sad' });
        this.wait(2);
        this.act(() => {
          this.vesperaX = -99;
          audio.music(null);
          audio.sfx('cloth');
        });
        this.say(undefined, `She offers nothing. She lets the veil down, and where she stood the rock is dry.`);
        this.act(() => {
          this.flags.add('lamps');
          this.quiet = false;
        });
      },
    });
  }

  /** Pell, the Ferrymen, and the boat. */
  private theQuiet(): void {
    this.act(() => {
      this.quiet = true;
      audio.music('reedways');
    });
    this.say('PELL', `You’ll be wanting to know why I’m dry.`, { left: 'sera', right: 'pell' });
    this.wait(1.4);
    this.say('PELL', `When the others sang the world, some of us would not be named. We stood at the back and kept our mouths shut.`, { left: 'sera', right: 'pell' });
    this.say('PELL', `The aether can’t unmake what was never made. So we can sail it. That is all the Ferrymen are.`, { left: 'sera', right: 'pell' });
    this.wait(2);
    this.say('PELL', `We kept nothing. So nothing could be taken.`, { left: 'sera', right: 'pell' });
    this.wait(1.6);
    // He says so, and it is.
    this.act(() => audio.music(null));
    this.say('PELL', `It’s very quiet, child. I wouldn’t recommend it.`, { left: 'sera', right: 'pell' });
    this.wait(1.6);
    this.say(undefined, `Pell holds the boat to the rock with one foot. It has no name. The Ferrymen call it the Quiet, which is not one.`);
    this.wait(1.4);
    this.say(undefined, `Sera looks at the sea. The Downs are in it, and Quire, and Saltmere, and everyone.`);
    this.wait(2.4);
    this.say('SERA', `I can’t hold all of it.`, { left: 'sera', exprL: 'sad', right: undefined });
    this.wait(2.4);
    this.say('SERA', `I can hold them.`, { left: 'sera', right: undefined });
    this.wait(1.6);
    this.act(() => {
      this.flags.add('quiet');
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** The shoal: overcast and then dusk over a sea with no shore, a rock, and the top of a bell tower. */
  private drawShoal(s: Screen, t: number, cam: number): void {
    const dusk = this.light === 'dusk';
    const HZ = sea.on ? 28 : 31;
    const SKY = dusk ? [INK.panel, INK.plum, INK.plum, INK.ember, INK.brass] : [INK.lilac, INK.lilac, INK.frost, INK.frost, INK.bone];
    for (let y = 3; y < HZ; y++) {
      const f = ((y - 3) / (HZ - 3)) * (SKY.length - 1);
      for (let x = 0; x < COLS; x++) {
        // Slow cloud: the bands lean and drift.
        const k = f + Math.sin((x + cam * 0.2) * 0.05 + y * 0.4 + t * 0.05) * 0.6;
        const i = Math.max(0, Math.min(SKY.length - 1, Math.floor(k + bayerAt(x, y) * 0.9)));
        s.g[y * COLS + x] = 0;
        s.set(x, y, ' ', INK.ink, SKY[i]);
      }
    }
    openSky.drawn(s, true);
    // What is left of the hills, a long way off.
    for (let x = 0; x < COLS && !sea.on; x++) {
      const wx = x + cam * 0.3;
      const h = Math.max(0, Math.sin(wx * 0.045 + 1) * 2.2 + Math.sin(wx * 0.11) * 1 - 1.4);
      for (let r = 0; r < Math.round(h); r++) s.set(x, HZ - 1 - r, ' ', INK.ink, dusk ? INK.panel : INK.slate);
    }
    // The sea.
    for (let y = HZ; y <= 47; y++) {
      for (let x = 0; x < COLS; x++) {
        const d = (y - HZ) / (47 - HZ);
        const glint = Math.sin((x + cam) * (0.5 - d * 0.3) + y * 1.9 + t * (0.6 + d)) > 0.86;
        const bg = d < 0.12 ? (dusk ? INK.plum : INK.slate) : d < 0.7 ? INK.panel : INK.ink;
        s.g[y * COLS + x] = 0;
        s.set(x, y, glint ? (d > 0.5 ? '~' : '-') : ' ', dusk ? INK.ember : INK.dust, bg);
      }
    }
    // The rock: a low back of stone out of the water, wet at the edges.
    for (let x = 0; x < COLS && !sea.on; x++) {
      const wx = x + cam;
      if (wx < 4 || wx > 150) continue;
      const edge = Math.min(wx - 4, 150 - wx);
      const top = FEET - (edge < 6 ? 0 : 1) + (edge < 3 ? 1 : 0) + (hash(wx >> 2, 61) > 0.7 && edge > 8 ? -0 : 0);
      for (let y = top; y <= 47; y++) {
        const wet = y >= FEET + 2 || edge < 3;
        s.g[y * COLS + x] = 0;
        s.set(x, y, hash(wx, y) > 0.82 ? (wet ? '~' : '.') : ' ', wet ? INK.dust : INK.slate, wet ? INK.slate : y === top ? (dusk ? INK.ember : INK.bone) : INK.dust);
      }
    }
    // The top of a bell tower, to the sill of its last window. No bell in it.
    const tx = 34 - cam;
    for (let y = FEET - 13; y < FEET && !sea.on; y++) {
      for (let dx = 0; dx < 13; dx++) {
        const x = tx + dx;
        if (x < 0 || x >= COLS) continue;
        // Broken along the top.
        if (y < FEET - 13 + Math.floor(hash(dx, 3) * 3)) continue;
        const arch = dx >= 4 && dx <= 8 && y >= FEET - 9 && y <= FEET - 3 && !(y === FEET - 9 && (dx === 4 || dx === 8));
        s.g[y * COLS + x] = 0;
        s.set(x, y, arch ? ' ' : (dx + y) % 3 === 0 ? '_' : ' ', INK.slate, arch ? INK.ink : dx < 2 ? (dusk ? INK.ember : INK.bone) : dx > 10 ? INK.slate : INK.dust);
      }
    }
    if (this.flags.has('seed:shoal') && !sea.on) this.drawSapling(s, tx + 6, FEET - 4, t);
    if (this.street === 'shards' && !sea.on) this.drawShards(s, t, cam);
    // Vespera at the edge.
    const vx = this.vesperaX - cam;
    if (this.vesperaX > 0 && vx > -20 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 27, t, 'idle');
    // The Quiet: a hull with nothing written on it, held to the rock.
    if (this.flags.has('ferry') && !sea.on) this.drawQuiet(s, 131 - cam, t);
    if (this.street === 'shards' && !sea.on) this.drawQuiet(s, -14 - cam, t);
  }

  // ------------------------------------------------------------------ Chapter 14: the Breaking of the Bell

  /**
   * Chapter 14, in the Ever-Bell's tower a day later (the Bellwold's own mode, from stage 10): Ottilie and the
   * Concordance; Linnet says her name; Vespera comes to stop it and the company fights beside her; the Concordance;
   * Tollen in the mouth of the bell; every name at once; the Flood; the second offer, to Ilm; Sera sinking.
   */
  static breaking(withOdalys: boolean, withWren: boolean): Walk {
    const w = new Walk('bell');
    w.street = 'evertower';
    w.light = 'day';
    w.x = 36;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    for (const f of ['aubel', 'dace', 'tollen', 'weight', 'cellar', 'deaf', 'clappers', 'bats', 'golem']) w.flags.add(f);
    w.odalysAway = !withOdalys;
    w.join('tollen');
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    if (withWren) w.join('wren');
    w.bellStage = 10;
    w.peal = 0;
    w.figures = [
      { kind: 'folk', x: 92, style: { ...BELL_WARDEN, inked: 0.5 }, name: '' },
      { kind: 'folk', x: 112, style: { ...BELL_WARDEN, inked: 0.5 }, name: '', flip: true },
    ];
    audio.music('quire');
    w.quiet = true;
    w.say(undefined, `The Ever-Bell’s tower, the next noon. The Registry’s barges are tied up under the hill with their lamps out, a long black line of them on the river.`);
    w.wait(1.2);
    w.say(undefined, `Inside, the wardens stand along the wall with ink to their wrists and their mouths shut. Something is hammering, up under the bell.`);
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** Ottilie, her machine, Linnet, and then Vespera on the stair. */
  private theConcordance(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.placeCompany(150, 1);
        this.figures.push({ kind: 'folk', x: 190, style: OTTILIE, name: '', flip: true });
      };
    });
    this.wait(1.2);
    this.say(undefined, `Under the great bell stands a machine of brass and ink as tall as the stair: hammers on long arms, and a drum of register pages turning under them. Ottilie Quaire stands at its side with a register open on her arm.`);
    this.wait(1.4);
    this.say('OTTILIE QUAIRE', `Sera Vell. No one will ever be forgotten again. Isn’t that what you’re fighting for?`, { left: 'ottilie', right: 'sera' });
    this.wait(2);
    this.say('LINNET', `Ottilie.`, { left: 'linnet', exprL: 'sad', right: 'ottilie' });
    this.wait(2);
    this.say(undefined, `It is the first time Linnet has said it. The Registrar looks up from the page, and down again, and goes on writing.`);
    this.say('OTTILIE QUAIRE', `Every name in my registers, in one stroke. Stand clear of the hammers, Linnet.`, { left: 'ottilie', right: 'linnet' });
    this.wait(1.6);
    this.act(() => {
      this.vesperaX = 172;
      audio.music('vespera');
    });
    this.say(undefined, `The light in the slits goes the grey of a veil. Vespera is standing between them and the machine, where nobody was.`);
    this.wait(1.2);
    this.say('VESPERA', `Put it down, Ottilie.`, { left: 'vespera', right: 'ottilie' });
    this.say('OTTILIE QUAIRE', `You, of all people.`, { left: 'vespera', right: 'ottilie' });
    this.wait(1.2);
    this.say('VESPERA', `Lamplighter. I will hold its voice. Take her scribes off the drum.`, { left: 'vespera', exprL: 'sing', right: 'sera' });
    this.say('BRYN', `We’re with her now?`, { left: 'bryn', right: 'sera' });
    this.say('ILM', `For the length of one bell.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.act(() => {
      this.quiet = false;
      this.fight = { foes: ['inkscribe', 'inkscribe', 'inkscribe'], lead: 'Ottilie’s ink-scribes come down off the drum. Vespera stands with the company and holds a voice back, one each round.', level: REGION_LEVEL.bellwold + 1, ally: 'vespera' };
    });
  }

  /** The Concordance is down. It finishes anyway. */
  private theBreaking(): void {
    this.act(() => {
      this.quiet = true;
      audio.music(null);
      this.fadeDir = 1;
      this.pending = () => {
        // Under the bell itself, for what happens there.
        this.placeCompany(208, 1);
        this.vesperaX = 228;
        this.figures = this.figures.filter((f) => f.style !== OTTILIE);
        this.figures.push({ kind: 'folk', x: 282, style: OTTILIE, name: '', flip: true });
      };
    });
    this.wait(1.2);
    this.act(() => audio.scene('lastHammer'));
    this.say(undefined, `The Concordance comes apart: arms, drum, pages. Its last hammer is already falling. It was built to finish.`);
    this.wait(1.4);
    this.say('TOLLEN', `Behind me.`, { left: 'tollen', right: 'sera' });
    this.wait(1.2);
    this.act(() => {
      const at = this.followers.findIndex((f) => f.key === 'tollen');
      if (at >= 0) this.followers.splice(at, 1);
      this.cracked = true;
      this.cue('flood1');
    });
    this.say(undefined, `He goes up past all of them, into the mouth of the Ever-Bell, and puts himself between the hammer and the bronze.`);
    this.wait(2);
    this.act(() => audio.scene('stopped'));
    this.say(undefined, `“TOL—”`);
    this.wait(1.6);
    this.say(undefined, `It is not his name that comes out. There is a line down him from lip to crown, thin and bright.`);
    this.wait(2);
    this.say('VESPERA', `I can’t hold all of them.`, { left: 'vespera', exprL: 'sad', right: 'sera' });
    this.act(() => {
      this.breakT = 0;
      this.lastShot = null;
      // No music for the white, or for the split.
      audio.music(null);
      audio.scene('everyName');
    });
    this.wait(4.2);
    this.say(undefined, `Every name at once. The bell rings the whole river country in a single stroke.`);
    this.wait(2.4);
    this.act(() => {
      // Out of the white: the tower again, and the bell with a line down it.
      this.breakT = -1;
      this.split = true;
      audio.scene('split');
    });
    this.say(undefined, `The bell splits.`);
    // (Five seconds of it, and then nothing at all, before the water.)
    this.wait(4.6);
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.breakT = -1;
        this.flood = 0;
        this.floodTo = 0.08;
        this.followers.length = 0;
        this.cue('flood2');
        audio.scene('flood', 1);
      };
    });
    this.wait(1.6);
    this.say(undefined, `Everything the world was holding presses down on the aether at once, and the river comes up over the hills.`);
    this.act(() => {
      this.floodTo = 0.26;
      audio.scene('flood', 2);
    });
    this.wait(2.2);
    this.say(undefined, `The Bellwold goes under.`);
    this.act(() => {
      this.floodTo = 0.58;
      this.cue('flood3');
      audio.scene('flood', 3);
    });
    this.wait(2.6);
    this.say(undefined, `Then the Downs.`);
    this.act(() => {
      this.floodTo = 1.2;
      this.cue('flood4');
      audio.scene('flood', 4);
    });
    this.wait(3.2);
    this.say(undefined, `Then the map.`);
    this.wait(3.4);
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.flood = -1;
        this.sink = 0;
        this.cue('under_water');
        audio.scene('under');
      };
    });
    this.wait(1.6);
    this.say(undefined, `Black water. No up. The company is thrown apart in it like pages.`);
    this.wait(2);
    this.act(() => audio.music('vespera'));
    this.say(undefined, `A voice comes through the water, very soft. It is speaking to Ilm, and only to Ilm.`);
    this.queue.push({
      kind: 'wake',
      who: 'A VOICE IN THE WATER',
      text: 'Teacher. You have one syllable left, and it hurts to carry. Set it down. I will take the last of it, and you will never have said that to me.',
      secs: 16,
      prompt: 'call his name',
      on: (called) => this.ilmAnswered(called),
    });
  }

  /** The second offer, answered: Sera called him in time, or she let him listen. */
  private ilmAnswered(called: boolean): void {
    audio.music(null);
    if (called) {
      this.say('SERA', `Ilm!`, { left: 'sera', exprL: 'shock', right: undefined });
      this.wait(1.4);
      this.say(undefined, `His hand finds her sleeve. Then the water takes them different ways.`);
    } else {
      this.act(() => this.flags.add('offer_ilm'));
      this.wait(1.6);
      this.say(undefined, `He listens. It is the voice he taught.`);
      this.wait(2);
      this.say(undefined, `Where he was there is a book, turning over slowly, going down.`);
    }
    this.wait(2);
    this.act(() => {
      this.sinkEnd = 0;
      this.cue('under_water');
    });
    this.say(undefined, `Sera sinks. Her lamp is the only light there is, and it is getting smaller.`);
    this.wait(6);
    this.act(() => {
      this.flags.add('broken');
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** What stands in the tower in Chapter 14, drawn over the tower and behind the company. */
  private drawBreaking(s: Screen, t: number, cam: number): void {
    // The Concordance under the bell, until it is broken; then its wreck.
    const mx = 204 - cam;
    if (!this.flags.has('concordance')) {
      if (mx > -40 && mx < COLS) drawFoe(s, 'concordance', mx, FEET - 25, t, this.flags.has('scribes') ? 'cast' : 'idle');
    } else {
      for (let d = 0; d < 30; d++) {
        const x = mx + d;
        if (x < 0 || x >= COLS) continue;
        const hgt = 1 + Math.floor(hash(d, 77) * 3);
        for (let r = 0; r < hgt; r++) s.set(x, FEET - 2 - r, hash(d, r) > 0.6 ? '=' : hash(d, r) > 0.3 ? '/' : '_', hash(d, r + 9) > 0.7 ? INK.gold : INK.brass, INK.ink);
      }
    }
    // Vespera on the stair.
    const vx = this.vesperaX - cam;
    if (this.vesperaX > 0 && vx > -20 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 27, t, this.breakT >= 0 || this.cracked ? 'cast' : 'idle');
    // Tollen in the mouth of the bell, and the line down him.
    if (this.cracked) {
      const tx = 253 - cam;
      if (tx > -16 && tx < COLS) {
        drawHero(s, 'tollen', tx, 14, t, 'guard', 0, { flip: true });
        if (Math.sin(t * 9) > -0.6) for (let r = 0; r < 12; r++) s.set(tx + 7 + (r % 3 === 1 ? 1 : 0), 15 + r, r % 3 === 1 ? '\\' : '|', INK.paper);
      }
    }
    // The split in the Ever-Bell.
    if (this.split) {
      const bx = 260 - cam;
      for (let y = 3; y < 18; y++) {
        const x = bx + Math.round(Math.sin(y * 1.7) * 2);
        if (x >= 1 && x < COLS - 1) {
          s.set(x, y, y % 2 ? '/' : '\\', INK.paper, INK.ink);
          s.set(x + 1, y, ' ', INK.ink, INK.ink);
        }
      }
    }
  }

  /** Every name at once; the Flood on the map; Sera sinking. Each takes the whole page. */
  private drawBreakingScreens(s: Screen, t: number): void {
    if (this.breakT >= 0 && litStage.used) {
      // Lit: the names hang in the tower itself, more and more of them, until the light they come to takes the page.
      const k = Math.min(1, this.breakT / 4);
      for (let y = 3; y < 47; y++) {
        const line = EVERY_NAME[(y * 7) % EVERY_NAME.length] + ' \u00b7 ' + EVERY_NAME[(y * 3 + 2) % EVERY_NAME.length] + ' \u00b7 ' + EVERY_NAME[(y * 5 + 1) % EVERY_NAME.length] + ' \u00b7 ';
        const off = Math.floor(hash(y, 3) * 40 + t * (4 + (y % 5) * 3));
        for (let x = 0; x < COLS; x++) {
          if (hash((x + off) >> 3, y) > k * k * 1.3 || hash(x, y + 9) < now.white * 1.2) continue;
          s.set(x, y, line[(x + off) % line.length], hash((x + off) >> 3, y + 5) > 1.1 - k ? INK.paper : INK.gold);
        }
      }
    } else if (this.breakT >= 0) {
      // Names, more and more of them, over everything, until the page is all names and then all light.
      const k = Math.min(1, this.breakT / 4);
      for (let y = 3; y <= 47; y++) {
        const line = EVERY_NAME[(y * 7) % EVERY_NAME.length] + ' \u00b7 ' + EVERY_NAME[(y * 3 + 2) % EVERY_NAME.length] + ' \u00b7 ' + EVERY_NAME[(y * 5 + 1) % EVERY_NAME.length] + ' \u00b7 ';
        const off = Math.floor(hash(y, 3) * 40 + t * (4 + (y % 5) * 3));
        for (let x = 0; x < COLS; x++) {
          if (hash(x >> 2, y) > k * k * 1.15) continue;
          const ch = line[(x + off) % line.length];
          const hot = k > 0.8 && bayerAt(x, y) < (k - 0.8) * 5;
          s.g[y * COLS + x] = 0;
          s.set(x, y, hot ? ' ' : ch, hot ? INK.paper : k > 0.55 ? INK.paper : INK.gold, hot ? INK.paper : k > 0.6 && hash(x, y + 5) > 0.5 ? INK.brass : INK.ink);
        }
      }
    }
    if (this.flood >= 0) {
      s.fill(0, 3, COLS, 45, INK.ink);
      drawFloodMap(s, t, this.flood);
      s.sweep(4, 4, 'THE FLOOD', readFresh('flood', 'THE FLOOD', t), INK.paper, INK.gold, INK.gold);
      const where = this.flood < 0.22 ? 'the Bellwold' : this.flood < 0.5 ? 'the Ember Downs' : this.flood < 0.8 ? 'Quire, the Orchard, Saltmere' : this.flood < 1 ? 'the Reedways, and Vell' : 'the Unwritten Sea';
      s.sweep(COLS - 4 - where.length, 4, where, readFresh('flood at', where, t), INK.frost, INK.gold, INK.paper);
    }
    if (this.sink >= 0 && !litStage.used) {
      s.fill(0, 3, COLS, 45, INK.ink);
      // What is in the water with her: pages, going down slower than she is.
      for (let i = 0; i < 26; i++) {
        const x = Math.floor(hash(i, 5) * COLS);
        const y = 3 + Math.floor((hash(i, 9) * 45 + this.sink * (1.5 + hash(i, 2) * 2)) % 45);
        s.set(x, y, hash(i, 4) > 0.6 ? '=' : hash(i, 4) > 0.3 ? '-' : '.', INK.panel);
      }
      // Sera and her lamp: the lamp is the only light, and after the last line it shrinks and goes down.
      const e = Math.max(0, this.sinkEnd);
      const r = Math.max(0.5, 9 - e * 1.5);
      const cx = 80 + Math.round(Math.sin(this.sink * 0.5) * 2);
      const cy = 18 + Math.min(22, this.sink * 0.35 + e * 2.2);
      for (let y = 3; y <= 47; y++) for (let x = 0; x < COLS; x++) {
        const d = Math.hypot((x - cx) / 2, y - cy);
        if (d > r) continue;
        const u = d / r + bayerAt(x, y) * 0.3;
        s.set(x, y, ' ', INK.ink, u < 0.35 ? INK.gold : u < 0.7 ? INK.brass : INK.plum);
      }
      s.set(cx, Math.round(cy), 'o', INK.paper, INK.gold);
      if (r > 3) {
        // Her shape above the lamp, dark against it: hair going up, an arm down to the handle.
        const ly = Math.round(cy);
        for (const [dx, dy, ch] of [[-1, -6, '\\'], [0, -6, '|'], [1, -6, '/'], [-1, -5, '('], [1, -5, ')'], [-1, -4, '/'], [0, -4, '#'], [1, -4, '\\'], [0, -3, '#'], [1, -3, '\\'], [0, -2, '|'], [2, -2, '|'], [2, -1, '|']] as Array<[number, number, string]>) {
          if (ly + dy >= 3) s.set(cx + dx - 1, ly + dy, ch, INK.ink);
        }
      }
    }
  }

  static bellwold(withOdalys: boolean, withWren: boolean): Walk {
    const w = new Walk('bell');
    w.street = 'belltown';
    w.light = 'dusk';
    w.x = 20;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    if (withWren) w.join('wren');
    w.figures = [{ kind: 'sentry', x: 104 }];
    audio.music('bellwold');
    w.quiet = true;
    w.peal = 1;
    w.say(undefined, `The Bellwold, at dusk, and every bell in it ringing. Hill towns stacked up the slopes, a tower on every roof, and every tower going at once.`);
    w.wait(1.2);
    w.say(undefined, `They are ringing names. Every name in the hills, twice a day, at dawn and at dusk. The people of the towns have wax in their ears, and shout.`);
    w.say('BRYN', `WHAT?`, { left: 'bryn', right: 'sera' });
    w.say('SERA', `I said it’s loud.`, { left: 'sera', right: 'bryn' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  private bellTalk(id: string): void {
    if (this.bellStage >= 120) return this.edgeTalk(id);
    if (this.bellStage >= 110) return this.firstTalk(id);
    if (this.bellStage >= 100) return this.inkTalk(id);
    if (this.bellStage >= 90) return this.choirTalk(id);
    if (this.bellStage >= 80) return this.stillTalk(id);
    if (this.bellStage >= 70) return this.clearTalk(id);
    if (this.bellStage >= 60) return this.shardsTalk(id);
    if (this.bellStage >= 50) return this.reefTalk(id);
    if (this.bellStage >= 40) return this.regTalk(id);
    if (this.bellStage >= 30) return this.isleTalk(id);
    if (this.bellStage >= 20) {
      // Chapter 15: the shoal.
      if (id === 'stump') {
        this.say(undefined, `The top of a bell tower, to the sill of its last window. This was the highest hill in the Bellwold.`);
        this.say(undefined, `There is no bell in it.`);
      } else if (id === 'edge') this.say(undefined, `Grey to every edge. No road in it. Things turn over in it a long way down: a door, a pew, a page.`);
      else if (id === 'vespera' && !this.flags.has('lamps')) this.theLamps();
      else if (id === 'pell' && !this.flags.has('quiet')) this.theQuiet();
      return;
    }
    if (this.bellStage >= 10) {
      // Chapter 14: the same tower, a day later.
      if (id === 'cellar') this.say(undefined, `The cellar steps. Yesterday there were six of them above the water. There are four.`);
      else if (id === 'weightglass') this.say(undefined, `The weight-glass has gone over its brim. The black has run down the brass and across the floor, and nobody is mopping it.`);
      else if (id === 'bell' && !this.flags.has('ottilie')) this.say('ILM', `Not past the hammers. Not yet.`, { left: 'ilm', right: 'sera' });
      return;
    }
    switch (id) {
      case 'shouter':
        this.say('A WOMAN WITH WAX IN HER EARS', `WHAT? NAMES! EVERY NAME IN THE HILLS! TWICE A DAY! YOU GET USED TO IT!`);
        this.say('A WOMAN WITH WAX IN HER EARS', `I CAN’T HEAR MY OWN ANY MORE! IT’S BEING RUNG, ISN’T IT?`);
        break;
      case 'ringer':
        this.say(undefined, `A Hollow Sentry in a tower doorway, quite still, its bell swaying in the noise from the others. There is a rope-burn on the lintel at the height a man’s hands would be.`);
        this.say('LINNET', `It was a ringer. (Is a ringer?) (Nobody wrote it down.)`, { left: 'linnet', exprL: 'sad', right: 'sera' });
        break;
      case 'child':
        if (this.bellStage === 1) {
          this.say('A GIRL', `That one rings himself. Every morning. Mam says don’t stare.`);
          break;
        }
        this.say(undefined, `A girl on a doorstep has taken the wax out of one ear, and is listening hard, with her eyes shut.`);
        this.say('A GIRL', `There. That one. That’s me. They ring me at the end of the second street.`);
        this.say('A GIRL', `Mam says I’ll go deaf. But you have to hear your own name sometimes. Or how do you know?`);
        break;
      case 'belfry':
        if (this.bellStage === 1) this.say(undefined, `A tower over a baker’s. The bell hangs still, and there is flour on everything.`);
        else this.say(undefined, `A tower over a baker’s, the bell in it going so hard the whole roof shakes. Flour comes down off the eaves like snow.`);
        break;
      case 'inn':
        if (this.bellStage === 0 && this.flags.has('deaf')) this.toDawn();
        else if (this.bellStage === 0) this.say('ILM', `Not yet. Something in the street does not… like voices.`, { left: 'ilm', right: 'sera' });
        else this.say(undefined, `The inn, its shutters stuffed with wax.`);
        break;
      case 'tollen':
        if (this.bellStage === 1 && !this.flags.has('tollen')) this.tollenJoins();
        break;
      case 'gate':
        if (this.bellStage === 1 && this.flags.has('clappers')) this.upToTheBell();
        else this.say(undefined, `The road up to the Ever-Bell, steep, between towers.`);
        break;
      case 'cellar':
        this.say(undefined, `Steps down under the tower. Six steps, and then black water, still as ink, as far down as the lantern reaches. The cellars were dry a year ago, the warden says. They are full now, and filling.`);
        this.wait(2);
        this.say('ILM', `Vespera was not lying.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
        this.act(() => this.flags.add('cellar'));
        break;
      case 'warden':
      case 'weightglass':
        this.say('A WARDEN OF THE BELL', `The weight-glass. It measures the aether: the water under the world. Where the remembering is heaviest, it rises.`);
        this.say(undefined, `A column of glass taller than a man, black liquid in it to the brim, and a brass line on the wall where it stood forty years ago, at the warden’s hip.`);
        this.say('A WARDEN OF THE BELL', `We ring the most names in the river country. We are sinking fastest. Every year the Ever-Bell rings them all, and every year it’s heavier to ring.`);
        this.act(() => this.flags.add('weight'));
        break;
      case 'bell':
        if (!this.flags.has('weight') || !this.flags.has('cellar')) {
          this.say('ILM', `Not until we have seen both: the wardens’ glass, and the cellars, as Vespera said. Then the bell.`, { left: 'ilm', right: 'sera' });
          break;
        }
        if (this.flags.has('golem')) this.theConfession();
        break;
    }
  }

  /** The night at the inn, and the dawn peal. */
  private toDawn(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.light = 'dawn';
        this.bellStage = 1;
        this.figures = [{ kind: 'sentry', x: 104 }];
        this.placeCompany(214, 1);
        this.peal = 1;
      };
    });
    this.wait(1.2);
    this.say(undefined, `They sleep with wax in their ears, like everyone. At dawn every bell in the hills begins again.`);
    this.wait(1.6);
    this.act(() => {
      this.peal = 0;
      audio.music(null);
    });
    this.say(undefined, `And then they stop, all of them, the way they do between the names. In the gap, from the top of the street, one bell goes on by itself.`);
    // Three times, and nothing else in the hills.
    this.act(() => audio.toll('knuckles', 2, 0.4));
    this.wait(1);
    this.act(() => audio.toll('knuckles', 2, 0.4));
    this.wait(1);
    this.act(() => audio.toll('knuckles', 2, 0.4));
    this.say(undefined, `“TOL-LEN. TOL-LEN. TOL-LEN.”`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Tollen: a Sentry that remembers being a man. */
  private tollenJoins(): void {
    this.act(() => this.cue('tollen'));
    this.say(undefined, `A Hollow Sentry hangs a hand’s breadth above the cobbles at the top of the street, ringing its own name. There is a ringer’s scarf knotted where its neck would be, and its eye is warm.`);
    this.act(() => audio.toll('knuckles', 2, 0.4));
    this.say('TOLLEN', `TOL-LEN. …Still here. Good.`, { left: 'tollen', right: 'sera' });
    this.say('SERA', `You’re—`, { left: 'sera', exprL: 'shock', right: 'tollen' });
    this.say('TOLLEN', `A Sentry. Yes. I was a ringer. Thirty years on the dusk bell. Then one dusk I was the bell.`, { left: 'tollen', right: 'sera' });
    this.say('TOLLEN', `Every dawn, my own name. So I stay me. Some mornings the second part takes longer.`, { left: 'tollen', exprL: 'sad', right: 'sera' });
    this.wait(1.4);
    this.say('TOLLEN', `I’m going up to the Ever-Bell. Once a year it rings every name in the river country.`, { left: 'tollen', right: 'sera' });
    this.wait(2);
    this.say('TOLLEN', `I want to hear if it still rings mine.`, { left: 'tollen', exprL: 'sad', right: 'sera' });
    this.wait(1.2);
    this.say('ILM', `Then walk with us. We are going up as well. I have something to say under it.`, { left: 'ilm', right: 'tollen' });
    this.act(() => this.join('tollen'));
    this.say(undefined, `Tollen goes with the company. He doesn’t walk. He hangs over the road and comes along it, and his shadow keeps up.`);
  }

  private upToTheBell(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'evertower';
        this.light = 'day';
        this.bellStage = 2;
        this.figures = [{ kind: 'folk', x: 152, style: BELL_WARDEN, name: '', flip: true }];
        this.placeCompany(60, 1);
        this.peal = 0;
        audio.music(null);
      };
    });
    this.wait(1.2);
    this.say(undefined, `The Ever-Bell’s tower stands on the highest hill, older than the towns. Inside, a stair goes up and round into the dark where the bell hangs, and down under it to the wardens’ rooms.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** At the bell: Ilm tells all of it. */
  private theConfession(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.placeCompany(250, 1);
        audio.music('ilm');
      };
    });
    this.wait(1.2);
    this.say(undefined, `Under the Ever-Bell. It is the size of a house, and so still that the dust lies on its lip. Tollen hangs beneath the rim of it, a small bell under a great one, and does not ring. Ilm stands under it for a long time with his book shut.`);
    this.wait(2);
    this.say('ILM', `She called me teacher. You heard her.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.say('ILM', `At fifteen she sang the year’s names at the Reading in Vell. I stood behind her and was… There was a word there.`, { left: 'ilm', right: 'sera' });
    this.say('ILM', `Then the fever came through her street. Her mother. Her father. Her brother.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.say('ILM', `At the next Reading their names were hers to sing. She begged me to let her stop. Only theirs.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.act(() => audio.music(null));
    this.wait(2.4);
    this.say('ILM', `“A cantor does not choose which names to carry.”`, { left: 'ilm', right: 'sera' });
    this.wait(2);
    this.say('ILM', `I said that to a girl whose mother was a year dead.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.wait(1.6);
    this.say('ILM', `I have had a long time to hear it.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.wait(2);
    this.say('ILM', `When the Choir began to follow her, I left. Wherever they sang, I called a storm over the service.`, { left: 'ilm', right: 'sera' });
    this.say('ILM', `Thunder drowns a song.`, { left: 'ilm', right: 'sera' });
    this.wait(2.4);
    this.say('ILM', `What she sings can be stopped. One whole name, sung forward. Every syllable. No gap.`, { left: 'ilm', right: 'sera' });
    this.say('ILM', `They unsang mine, for deserting. I have one syllable left.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.wait(2.4);
    this.say('SERA', `Ilm.`, { left: 'sera', right: 'ilm' });
    this.wait(1.6);
    this.act(() => {
      this.flags.add('confession');
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  private bellAfterFight(): void {
    this.fight = null;
    if (this.bellStage >= 120) return this.edgeAfterFight();
    if (this.bellStage >= 110) return this.firstAfterFight();
    if (this.bellStage >= 100) return this.inkAfterFight();
    if (this.bellStage >= 90) return this.choirAfterFight();
    if (this.bellStage >= 80) return;
    if (this.bellStage >= 70) return this.clearAfterFight();
    if (this.bellStage >= 60) return this.shardsAfterFight();
    if (this.bellStage >= 50) return this.reefAfterFight();
    if (this.bellStage >= 40) return this.regAfterFight();
    if (this.bellStage >= 30) return this.isleAfterFight();
    if (this.bellStage >= 10) {
      if (!this.flags.has('scribes')) {
        this.flags.add('scribes');
        this.say(undefined, `The scribes go down in a spill of ink. The drum goes on turning.`);
        this.say('OTTILIE QUAIRE', `It doesn’t need them. It only needed to be begun.`, { left: 'ottilie', right: 'linnet' });
        this.act(() => {
          this.fight = { foes: ['concordance'], boss: 'concordance', lead: 'The Concordance raises its hammers under the Ever-Bell. Vespera cannot hold a bell and a machine: this one is the company’s.' };
        });
      } else {
        this.flags.add('concordance');
        this.theBreaking();
      }
      return;
    }
    if (this.bellStage === 0) {
      this.flags.add('deaf');
      this.say(undefined, `The Deaf sit down in the street where they are, and put their hands over their ears, and are quiet.`);
      this.say('BRYN', `Right. Quietly, then.`, { left: 'bryn', right: 'sera' });
    } else if (this.bellStage === 1) {
      this.flags.add('clappers');
      this.say(undefined, `The Clapperjaws fall in a heap of iron that rings, and rings, and stops.`);
      this.say('TOLLEN', `Clappers that got loose. They go looking for a bell.`, { left: 'tollen', right: 'sera' });
      this.wait(1.2);
      this.say('TOLLEN', `Not this one.`, { left: 'tollen', right: 'sera' });
    } else if (this.bellStage === 2 && !this.flags.has('golem')) {
      if (this.flags.has('bats')) {
        this.flags.add('golem');
        this.say(undefined, `The Weightglass sets down on the stair as if it were finally allowed to, and is only the weight of a stone.`);
      } else {
        this.flags.add('bats');
        this.say(undefined, `The Belfry-bats go back up into the dark under the bell, shrieking the hour.`);
      }
    }
  }

  private bellBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.fight || this.request) return;
    if (this.bellStage >= 120) return this.edgeBeats();
    if (this.bellStage >= 110) return this.firstBeats();
    if (this.bellStage >= 100) return this.inkBeats();
    if (this.bellStage >= 90) return this.choirBeats();
    if (this.bellStage >= 80) return this.stillBeats();
    if (this.bellStage >= 70) return this.clearBeats();
    if (this.bellStage >= 60) return;
    if (this.bellStage >= 50) return this.reefBeats();
    if (this.bellStage >= 40) return this.regBeats();
    if (this.bellStage >= 30) return this.isleBeats();
    if (this.bellStage >= 20) {
      if (this.flags.has('lamps') && !this.flags.has('ferry')) {
        this.flags.add('ferry');
        this.act(() => {
          this.figures.push({ kind: 'folk', x: 136, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true });
        });
        this.wait(1.2);
        this.say(undefined, `A boat comes out of the grey with no lamp on it, and no name on its bow.`);
        this.say('PELL', `There you are, child.`, { left: 'sera', right: 'pell' });
      }
      return;
    }
    if (this.bellStage === 10 && !this.flags.has('ottilie') && this.x + 7 > 128) {
      this.flags.add('ottilie');
      this.theConcordance();
    }
    if (this.bellStage === 0 && !this.flags.has('deaf') && this.x + 7 > 150) {
      this.flags.add('deaf');
      this.say(undefined, `Two townsfolk turn round in the street, wax to the brim of both ears. They are looking at Bryn’s mouth.`);
      this.act(() => {
        this.flags.delete('deaf');
        this.fight = { foes: ['thedeaf', 'thedeaf'], lead: 'The Deaf, who fight anything that speaks. Say nothing you can help.', level: REGION_LEVEL.bellwold };
      });
    }
    if (this.bellStage === 1 && this.flags.has('tollen') && !this.flags.has('clappers') && this.x + 7 > 290) {
      this.flags.add('clappers');
      this.act(() => audio.scene('clappersRun'));
      this.say(undefined, `On the road up, iron clappers come running on legs, ringing as they run.`);
      this.say('TOLLEN', `Behind me.`, { left: 'tollen', right: 'sera' });
      this.act(() => {
        this.flags.delete('clappers');
        this.fight = { foes: ['clapperhound', 'clapperhound'], lead: 'Clapperjaws on the road up to the Ever-Bell.', level: REGION_LEVEL.bellwold };
      });
    }
    if (this.bellStage === 2 && !this.flags.has('bats') && this.x + 7 > 80) {
      this.flags.add('bats');
      this.act(() => audio.cry('belfrybat', 'appear', 130));
      this.say(undefined, `Something in the stairwell shrieks the hour. It isn’t the hour.`);
      this.act(() => {
        this.flags.delete('bats');
        this.fight = { foes: ['belfrybat', 'belfrybat'], lead: 'Belfry-bats in the Ever-Bell’s tower.', level: REGION_LEVEL.bellwold };
      });
    }
    if (this.bellStage === 2 && this.flags.has('bats') && !this.flags.has('golem') && this.x + 7 > 210) {
      this.flags.add('golem');
      this.say(undefined, `On the stair up to the bell, something has grown out of the weight in the air: a shape of black glass, too heavy for what it is, and everything near it goes slow.`);
      this.say('TOLLEN', `Behind me. All of you.`, { left: 'tollen', right: 'sera' });
      this.act(() => {
        this.flags.delete('golem');
        this.fight = { foes: ['belfrybat', 'weightgolem'], lead: 'A Weightglass on the stair: the weight of remembering, grown a shape. A bat comes back down round it.', level: REGION_LEVEL.bellwold };
      });
    }
  }

  private bellHint(): string {
    if (this.bellStage >= 120) return this.edgeHint();
    if (this.bellStage >= 110) return this.firstHint();
    if (this.bellStage >= 100) return this.inkHint();
    if (this.bellStage >= 90) return this.choirHint();
    if (this.bellStage >= 80) return this.stillHint();
    if (this.bellStage >= 70) return this.flags.has('clear:done') ? '' : this.street === 'cellars' ? (this.flags.has('cl:niece') ? '' : this.flags.has('cl:named') ? 'Bryn has gone on down the cellar, to the last salt-box.' : 'Isk Marrow, among the salt-boxes.') : this.flags.has('cl:tide') ? 'The Brine-House doors.' : 'The Brine-House, on its rise at the far end of the pans.';
    if (this.bellStage >= 60) return !this.flags.has('tollen:met') ? 'A small bell, drifting, out at the far end of the rock.' : this.flags.has('fitted') ? '' : 'Three pieces held his town: two on the rock, one down the deep side.';
    if (this.bellStage === 51) return this.flags.has('seed:have') && !this.flags.has('seed:done') ? 'Three seedlings, in the bailing-tin. Somewhere with nothing growing.' : 'Pell is standing the Quiet off the reef.';
    if (this.bellStage >= 50) return this.street === 'orchard' ? (this.flags.has('reef') ? 'The path up to the oldest grove, at the far end of the rows.' : 'The rows, and the wade between them.') : 'The Mother Pane, at the top of the grove.';
    if (this.bellStage >= 40) return this.street === 'registry' ? (this.flags.has('reg:ilm') ? 'The stair down to the Stacks, at the far end of the hall.' : this.flags.has('voice') ? 'The book.' : 'Somebody is reading aloud, further in.') : this.flags.has('reg:benedek') ? 'The far end of the Stacks, where the pen stopped.' : this.flags.has('reg:linnet') ? 'The Tollhouse keeps what the water takes. The stair up, and the rope.' : 'A pen, going, somewhere along the Stacks.';
    if (this.bellStage === 31) return this.flags.has('cinder:camp') && !this.flags.has('cinder:round') ? 'The Nameburnt’s fire, among the new stones.' : 'Pell is holding the boat at the landing.';
    if (this.bellStage >= 30) return this.flags.has('kiln') ? '' : this.flags.has('edge') ? '' : 'The smoke, at the far end of the island.';
    if (this.bellStage >= 20) return this.flags.has('ferry') ? 'Pell is waiting with the boat.' : this.flags.has('lamps') ? '' : 'Someone is standing at the edge of the rock.';
    if (this.bellStage >= 10) return this.flags.has('ottilie') ? '' : 'The hammering, up under the bell.';
    if (this.bellStage === 0) return this.flags.has('deaf') ? 'The inn, up the street.' : '';
    if (this.bellStage === 1) return !this.flags.has('tollen') ? 'The bell at the top of the street, ringing a name.' : 'The road up to the Ever-Bell.';
    if (!this.flags.has('weight')) return 'The wardens’ weight-glass.';
    if (!this.flags.has('cellar')) return 'The cellar steps.';
    return 'The stair up to the bell.';
  }

  /** The Bellwold's people and places that are not there any more: Tollen until dawn and after he joins. */
  private bellGone(id: string): boolean {
    if (this.mode !== 'bell') return false;
    if (id === 'tollen') return this.bellStage !== 1 || this.flags.has('tollen');
    return false;
  }

  /** A bell tower on a roof: belfry, the bell swinging (hard while the peal is on), and the sound going off it. */
  private bellTower(s: Screen, x: number, top: number, w: number, t: number, seed: number, dark: boolean, lit: number): void {
    const swing = Math.sin(t * (this.peal > 0.2 ? 5 + (seed % 3) : 0.6) + seed) * (this.peal > 0.2 ? 1.4 : 0.3);
    for (let y = top; y < top + 9; y++) for (let d = 0; d < w; d++) {
      const xx = x + d;
      if (xx < 0 || xx >= COLS || y < 3) continue;
      const roof = y < top + 3;
      const inset = roof ? top + 3 - y : 0;
      if (d < inset || d >= w - inset) continue;
      const opening = !roof && y < top + 7 && d > 1 && d < w - 2;
      s.set(xx, y, roof ? '/' : opening ? ' ' : '|', dark ? INK.slate : INK.dust, roof ? (dark ? INK.ink : INK.plum) : opening ? INK.ink : dark ? INK.panel : lit);
    }
    // The bell.
    const bx = x + Math.round(w / 2 + swing);
    for (let r = 0; r < 3; r++) for (let d = -1 - r; d <= 1 + r; d++) {
      const xx = bx + d;
      if (xx >= 0 && xx < COLS && top + 4 + r >= 3) s.set(xx, top + 4 + r, r === 2 ? '-' : ' ', INK.gold, dark ? INK.brass : INK.gold);
    }
    // Sound going off it while the peal is on.
    if (this.peal > 0.2) for (let k = 0; k < 3; k++) {
      const r = ((t * 6 + k * 3 + seed) % 9) + 2;
      for (const sd of [-1, 1]) {
        const xx = bx + sd * Math.round(r);
        const yy = top + 4 - Math.round(r / 3);
        if (xx >= 0 && xx < COLS && yy >= 3) s.set(xx, yy, sd < 0 ? '(' : ')', r < 6 ? INK.bone : INK.dust);
      }
    }
  }

  /** The bell towns: steep streets of tall narrow houses, a bell tower on every roof, the hills going up behind with more. */
  private drawBelltown(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    // At night the towns read the way they do at dawn, darker: the plaster grey, the windows black.
    const dawn = this.light === 'dawn' || night;
    this.bandSky(s, night ? [[11, INK.ink], [17, INK.panel], [22, INK.slate]] : dawn ? [[8, INK.slate], [13, INK.lilac], [17, INK.rose], [21, INK.gold]] : [[7, INK.panel], [11, INK.plum], [15, INK.rose], [19, INK.ember], [22, INK.gold]]);
    if (night) for (let i = 0; i < 40; i++) {
      const x = Math.floor(hash(i, 41) * 400 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t + i) > -0.3) s.set(x, 4 + Math.floor(hash(i, 43) * 10), hash(i, 47) > 0.85 ? '+' : '.', hash(i, 47) > 0.85 ? INK.bone : INK.dust);
    }
    // Hills behind, with far towers on them.
    this.hills(s, cam, 0.2, 18, 3, 0.04, dawn ? INK.dust : INK.plum, dawn ? INK.lilac : INK.rose, 3);
    for (let i = 0; i < 22; i++) {
      const x = Math.round(i * 19 + hash(i, 3) * 8 - cam * 0.2);
      if (x < -4 || x >= COLS + 4) continue;
      const top = 15 - Math.round(3 * Math.sin((x + cam * 0.2) * 0.04 + 3)) - Math.floor(hash(i, 5) * 3);
      for (let y = top; y < top + 5; y++) if (x >= 0 && x < COLS) s.set(x, y, y === top ? '^' : '|', INK.slate, dawn ? INK.dust : INK.plum);
      if (this.peal > 0.2 && Math.sin(t * 6 + i) > 0.3 && x + 1 < COLS && x >= 0) s.set(x + 1, top + 1, ')', INK.bone);
    }
    if (town.on) return;
    this.hills(s, cam, 0.45, 25, 2, 0.06, dawn ? INK.slate : INK.panel, dawn ? INK.dust : INK.plum, 8);
    // The street's houses: tall and narrow, plaster lit warm, shutters stuffed with wax, a tower on each.
    for (let i = 0; i < 18; i++) {
      const hx = Math.round(i * 22 - cam * 0.85);
      const w = 16 + Math.floor(hash(i, 11) * 4);
      const top = 16 + Math.floor(hash(i, 13) * 5);
      if (hx > COLS || hx + w < 0) continue;
      const lit = night ? INK.slate : dawn ? INK.bone : INK.rose;
      for (let y = top + 9; y < FEET - 1; y++) for (let d = 0; d < w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        const win = (y - top) % 5 === 2 && d % 5 === 2;
        const wax = win && hash(i * 9 + d, y) > 0.5;
        s.set(x, y, win ? (wax ? 'o' : ' ') : d === 0 ? '|' : ' ', wax ? INK.bone : INK.dust, win ? (dawn ? INK.slate : INK.ink) : d < 2 ? lit : dawn ? INK.dust : INK.plum);
      }
      this.bellTower(s, hx + Math.floor((w - 8) / 2), top, 8, t, i, false, lit);
    }
    // The cobbles, steep: the street climbs to the right.
    for (let y = FEET - 1; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      s.set(x, y, (wx + y * 2) % 4 === 0 ? 'o' : '.', INK.slate, dawn ? INK.dust : INK.panel);
    }
  }

  /** The Ever-Bell's tower: the wardens' room with the weight-glass, the cellar steps into black water, the stair up, the bell. */
  private drawEvertower(s: Screen, t: number, cam: number): void {
    for (let y = 3; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const stone = ((wx + (Math.floor(y / 2) % 2) * 3) % 6 === 0 || y % 2 === 0) && hash(wx, y) > 0.5;
      // Old stone, lighter where the day comes in at the slits, dark up in the well of the tower.
      const slant = (y - 8) * 0.6;
      const near = Math.min(Math.abs(wx - 70 - slant), Math.abs(wx - 180 - slant));
      s.set(x, y, stone ? (y % 2 === 0 ? '_' : '|') : ' ', INK.slate, y < 9 ? INK.ink : near < 10 + bayerAt(x, y) * 8 && y > 9 ? INK.slate : INK.panel);
    }
    // Two window slits, and the day coming down through them in bars.
    for (const lx0 of [70, 180]) {
      const lx = lx0 - cam;
      for (let y = 8; y < 16; y++) for (let d = 0; d < 2; d++) if (lx + d >= 0 && lx + d < COLS) s.set(lx + d, y, ' ', INK.ink, INK.bone);
      for (let y = 16; y < FEET - 1; y++) {
        const x = lx + Math.round((y - 12) * 0.6);
        for (let d = 0; d < 4; d++) if (x + d >= 0 && x + d < COLS && hash(x + d, y) > 0.3) s.set(x + d, y, hash(x + d, y + 1) > 0.5 ? "'" : '.', INK.paper);
      }
    }
    // The great bell above, filling the top of the tower: dark bronze, dust on its lip.
    const bx = 260 - cam;
    for (let y = 3; y < 18; y++) {
      const k = (y - 3) / 15;
      const half = Math.round(8 + k * k * 22);
      for (let d = -half; d <= half; d++) {
        const x = bx + d;
        if (x < 0 || x >= COLS) continue;
        const edge = Math.abs(d) === half;
        s.set(x, y, y === 17 ? '=' : edge ? (d < 0 ? '/' : '\\') : ' ', y === 17 ? INK.bone : INK.gold, d < -half * 0.4 ? INK.brass : d > half * 0.5 ? INK.panel : INK.dust);
      }
    }
    // The stair going up and round to the bell.
    for (let y = 18; y < FEET - 1; y++) {
      const x = 196 + Math.round((FEET - 1 - y) * 2.4) - cam;
      for (let d = 0; d < 6; d++) if (x + d >= 0 && x + d < COLS) s.set(x + d, y, d === 0 ? '/' : '_', INK.dust, INK.slate);
    }
    // The weight-glass: a column of glass taller than a man, brass-collared, black in it to the brim and moving a
    // little at the top; on the wall beside it, the brass line where it stood forty years ago, at the knee.
    const gx = 138 - cam;
    if (gx > -10 && gx < COLS + 2) {
      for (let y = 13; y < FEET - 1; y++) for (let d = 0; d < 8; d++) {
        const x = gx + d;
        if (x < 0 || x >= COLS) continue;
        const glass = d === 0 || d === 7;
        const collar = y === 13 || y === FEET - 2 || y === 28;
        const surface = y === 15;
        if (collar) s.set(x, y, '=', INK.gold, INK.brass);
        else if (glass) s.set(x, y, '|', INK.paper, INK.frost);
        else if (y < 15) s.set(x, y, ' ', INK.ink, INK.frost);
        else s.set(x, y, surface ? (Math.sin(t * 2 + d) > 0 ? '~' : '-') : d === 1 && y % 3 === 0 ? "'" : ' ', surface ? INK.lilac : INK.slate, INK.ink);
      }
      for (let d = -6; d < 0; d++) if (gx + d >= 0 && gx + d < COLS) s.set(gx + d, FEET - 9, d === -6 ? '>' : '-', INK.gold);
      for (let d = 8; d < 12; d++) if (gx + d >= 0 && gx + d < COLS) s.set(gx + d, 15, d === 11 ? '<' : '-', INK.ember);
    }
    // The cellar steps, going down into black water.
    const cx = 18 - cam;
    for (let y = FEET - 6; y <= FEET + 2; y++) for (let d = 0; d < 20; d++) {
      const x = cx + d;
      if (x < 0 || x >= COLS) continue;
      const water = y > FEET - 2;
      s.set(x, y, water ? (Math.sin(d * 0.8 + t) > 0.9 ? '~' : ' ') : (d + y) % 4 === 0 ? '_' : ' ', water ? INK.slate : INK.dust, water ? INK.ink : INK.slate);
    }
    // The floor.
    for (let y = FEET - 1; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      if (wx >= 18 && wx < 38) continue;
      s.set(x, y, wx % 5 === 0 ? '|' : '_', INK.dust, INK.slate);
    }
  }

  // ------------------------------------------------------------------ Chapter 12: Quire

  /**
   * Chapter 12: 0 Ledger Canal by day, 1 the Registry, 2 the Stacks by day, 3 the Registry at dusk, then the
   * Lantern Room and the request; 5, 7, 9 Sera in the glass cell; 6, 8 Linnet leading the others through the
   * drowned Stacks; 10 the Censor and after; 11 out on the canal at night.
   */
  private quireStage = 0;
  /** Who walks the street: Sera, or (while she is in the cell) Linnet. */
  lead: HeroKey = 'sera';
  /** How far Sera has thinned in the cell, 0 to 1: her lamp burning into the collector, a little of her with it. */
  private thin = 0;
  /** How thin Sera was when she came out of the case: she fights the Censor that way (main.ts). */
  worn = 0;
  /** Chapter 14: seconds into every name at once (-1 before); the Flood on the map, 0 to 1 (-1 off); seconds sinking, and seconds since the last line of it (-1 off). */
  private breakT = -1;
  private flood = -1;
  /** How far the Flood has been told to come: the telling sets the pace, not a clock. */
  private floodTo = 0;
  private sink = -1;
  private sinkEnd = -1;
  /** Chapter 14: Tollen has gone up into the bell; the bell has split. */
  private cracked = false;
  private split = false;
  /** The frame's length, for the things that wear by the clock (Sera in the case). */
  private dt = 0;
  /** Everyone who walks with Sera, kept while the company is split. */
  private whole: HeroKey[] = [];

  /** The Lantern Room's scribes at their desks round the room, writing. */
  private lanternScribes(): Figure[] {
    return [12, 32, 178, 198].map((x, i) => ({ kind: 'folk' as const, x, style: SCRIBE, name: '', flip: i > 1 }));
  }

  /** Who leads and who follows, at once (inside a fade). */
  private setCompany(lead: HeroKey, keys: HeroKey[], x: number, facing: 1 | -1): void {
    this.lead = lead;
    this.followers.length = 0;
    this.x = x;
    this.facing = facing;
    for (const k of keys) this.followers.push({ key: k, w: { x: x - facing * 14 * (this.followers.length + 1), facing } });
  }

  /** Sera alone in the glass cell, the walls either side of her. */
  private get inCell(): boolean {
    return this.mode === 'quire' && this.street === 'lanternroom' && this.lead === 'sera' && this.quireStage >= 5 && this.quireStage < 10;
  }

  static quire(withOdalys: boolean, withWren: boolean): Walk {
    const w = new Walk('quire');
    w.street = 'canal';
    w.light = 'day';
    w.x = 24;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    if (withWren) w.join('wren');
    w.whole = w.followers.map((f) => f.key);
    // Vell's survivors in a line along the quay, waiting to be written down.
    w.figures = [
      { kind: 'folk', x: 76, style: VELL_A, name: '', flip: true },
      { kind: 'folk', x: 90, style: VELL_B, name: '', flip: true },
      { kind: 'folk', x: 104, style: VELL_C, name: '', flip: true },
    ];
    audio.music('quire');
    w.quiet = true;
    w.say(undefined, `Quire. The river runs into the city under a roof of glass, so that no rain will ever fall on the registers, and the light comes down through it clean and white.`);
    w.wait(1.2);
    w.say(undefined, `Every house along the canal is papered in census pages. The walls are names, floor to eaves, in a careful hand.`);
    w.say('LINNET', `Home. Everything here is written down. (It always helped.)`, { left: 'linnet', exprL: 'smile', right: 'sera' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** Quire's people, the census walls, Ottilie, the Stacks, and the Lantern Room. */
  private quireTalk(id: string): void {
    const o = !this.odalysAway;
    switch (id) {
      case 'scribe':
        this.say(undefined, `A scribe at a desk on the quay, inked to the wrist, as all Quire’s scribes are. She writes without looking up.`);
        this.say('A SCRIBE', `Name, parish, lamp. Next. Name, parish, lamp. You’re from Vell too? Join the line. Everyone gets written.`);
        break;
      case 'vellwoman':
        this.say('A WOMAN FROM VELL', `They gave us bread and a bed, and wrote us down. Every one of us, in proper ink.`);
        this.say('A WOMAN FROM VELL', `I feel… kept. Is that the word? I can’t tell if I like it.`);
        if (o) this.say('ODALYS', `It’s the word. Nobody ever likes it.`, { left: 'odalys', right: 'sera' });
        break;
      case 'pages':
        this.say(undefined, `A census wall: a page for every house, every name on it, the year it was written. The bottom row has run in the damp and been written again, in a newer hand, right over the old.`);
        this.say('LINNET', `We copy them out every spring. The ones that run. (Most of them run.)`, { left: 'linnet', right: 'sera' });
        break;
      case 'doorclerk':
        this.say('A DOOR-CLERK', this.quireStage >= 11 ? `…` : `Clerk Crane! The Registrar’s been asking after you every day since the letter came. Go straight up.`);
        break;
      case 'door':
        if (this.quireStage >= 11) {
          this.say(undefined, `The Registry’s door, shut, and a clerk behind it who did not see them go.`);
          break;
        }
        this.intoTheRegistry();
        break;
      case 'ottilie':
        if (this.quireStage === 1 && !this.flags.has('received')) this.received();
        else if (this.quireStage === 3) this.theRequest();
        else this.say('OTTILIE QUAIRE', `The Stacks are yours, Clerk Crane. Find whatever your friends need.`, { left: 'ottilie', right: 'linnet' });
        break;
      case 'desk':
        if (this.quireStage >= 10 && !this.flags.has('ring')) {
          this.theRing();
          break;
        }
        this.say(undefined, this.flags.has('ring') ? `A clerk’s ring on the Registrar’s desk, beside her pen.` : `The Registrar’s desk: registers stacked shoulder-high, an inkstand, a pen worn to the shape of one hand.`);
        break;
      case 'downstair':
        if (this.quireStage === 1 && this.flags.has('received')) this.downToTheStacks();
        else if (this.quireStage >= 10) this.say('LINNET', `Not that way. Out. The canal.`, { left: 'linnet', right: 'sera' });
        else this.say('LINNET', `The Stacks. The Registrar first. (You don’t go down without asking.)`, { left: 'linnet', right: 'sera' });
        break;
      case 'outdoor':
        if (this.quireStage >= 10 && this.flags.has('ring')) this.outToTheCanal();
        else if (this.quireStage >= 10) this.say('LINNET', `One moment. Her desk first. I have something to give back.`, { left: 'linnet', right: 'sera' });
        else this.say(undefined, `The way out to the canal.`);
        break;
      case 'deserter':
        if (this.flags.has('ilm_cantor')) {
          this.say(undefined, `The Choir’s shelf. One page out of its place, where Ilm put it back.`);
          break;
        }
        this.theDeserter();
        break;
      case 'diary':
        if (this.flags.has('diary')) {
          this.say(undefined, `The Registrar’s diary, back in its drawer. Linnet locked it again.`);
          break;
        }
        this.theDiary();
        break;
      case 'upstair':
        if (this.quireStage === 2) {
          if (!this.flags.has('ilm_cantor') || !this.flags.has('diary')) {
            this.say('ILM', `Not yet. There is something down here we have not read.`, { left: 'ilm', right: 'sera' });
            break;
          }
          this.quireDusk();
        } else this.say(undefined, `The stair up to the Registry.`);
        break;
      case 'clerkstair':
        if (this.quireStage === 8 && this.flags.has('margin')) this.toSera(9);
        else this.say('LINNET', `Clerks’ stair. Not yet: there’s a landing below we have to get through first.`, { left: 'linnet', right: 'bryn' });
        break;
      case 'oldlamp':
        this.say(undefined, this.quireStage >= 5 ? `The city’s own lamp, guttering on its stand. Beside it, Sera’s burns very steadily, and very black.` : `Quire’s own lamp, that has burned since the city was founded. The flame is the size of a fingernail. The name on its shade has nearly gone.`);
        break;
      case 'hood':
        this.say(undefined, `Her lamp, under a brass hood. The soot goes up the pipe, black and steady, and somewhere above a nib is waiting for it.`);
        this.say('SERA', `One. Two. Three…`, { left: 'sera', exprL: 'sad', right: undefined });
        this.say(undefined, `Every time she breathes out, there is a little less of her to breathe.`);
        this.act(() => this.flags.add('hood'));
        if (this.quireStage === 5 && this.flags.has('glass')) this.toLinnet(6);
        break;
      case 'glass':
        this.say(undefined, `Glass on every side, clean as water. Outside it the scribes of the Lantern Room write, and write, in a black so deep it shines.`);
        this.say(undefined, `Sera counts the panes. Forty-one. She counts them again, and it keeps being forty-one.`);
        this.act(() => this.flags.add('glass'));
        if (this.quireStage === 5 && this.flags.has('hood')) this.toLinnet(6);
        break;
      case 'tam':
        if (this.quireStage === 7) this.theJuniorClerk();
        else this.say(undefined, `The junior clerk at the nearest desk, writing.`);
        break;
      case 'celldoor':
        if (this.quireStage === 9) this.outOfTheCell();
        else this.say(undefined, `The cell door, latched outside.`);
        break;
    }
  }

  /** Into the Registry, where Linnet's Registrar is waiting. */
  private intoTheRegistry(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'registry';
        this.light = 'day';
        this.quireStage = 1;
        this.figures = [];
        this.placeCompany(60, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `The Registry is a hall of shelves, and every shelf is a register, and every register is full. High windows let the white light down in bars. At the far end, at a desk built up with books like a wall, a woman is writing.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Ottilie Quaire receives her clerk, and asks after the lamp. */
  private received(): void {
    const o = !this.odalysAway;
    this.say(undefined, `Ottilie Quaire puts down her pen when she sees Linnet, and stands, and comes round the desk to take both her hands, ink and all.`);
    this.say('OTTILIE QUAIRE', `Linnet Crane. My good, careful clerk. You came all the way home.`, { left: 'ottilie', exprL: 'smile', right: 'linnet' });
    this.say('LINNET', `Registrar. I— the Reading. I copied what I could. Not all of it.`, { left: 'linnet', exprL: 'sad', right: 'ottilie' });
    this.say('OTTILIE QUAIRE', `More than anyone else. And your letter. Thank you for your letter. Every word of it.`, { left: 'ottilie', exprL: 'smile', right: 'linnet' });
    this.say('OTTILIE QUAIRE', `Now. Which of you is the girl with the lamp? I should so like to meet her.`, { left: 'ottilie', exprL: 'smile', right: 'sera' });
    this.wait(1.4);
    this.say(undefined, `Linnet’s hands go still in the Registrar’s.`);
    this.say('LINNET', `(The letter.) (That’s why we were let in.)`, { left: 'linnet', exprL: 'shock', right: 'sera' });
    this.say('SERA', `I’m Sera.`, { left: 'sera', right: 'ottilie' });
    this.say('OTTILIE QUAIRE', `Of course you are. Rest. Eat. The Stacks are yours, all of them, if your friends need anything finding. We’ll talk at dusk.`, { left: 'ottilie', exprL: 'smile', right: 'sera' });
    if (o) this.say('ODALYS', `She’s kind. I hate it when they’re kind.`, { left: 'odalys', right: 'sera' });
    this.act(() => this.flags.add('received'));
  }

  private downToTheStacks(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'stacks';
        this.light = 'day';
        this.quireStage = 2;
        this.placeCompany(30, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `The Stacks go down under the city in galleries, shelf over shelf, every register Quire has ever kept. The lowest levels are under the canal. Down there the damp gets in, and the names run.`);
    this.say('ILM', `The Choir kept its books here too. Before. I would like to see what they wrote.`, { left: 'ilm', right: 'sera' });
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Ilm's page: what he was, and no more. */
  private theDeserter(): void {
    this.say(undefined, `A shelf with the Choir’s mark on its end, a long mouth with no face. The deserters’ register. Ilm takes down the last book with both hands.`);
    this.say(undefined, `One page has been under water. The ink has run down it in long grey tears, and one entry is left:`);
    this.wait(1.2);
    this.say(undefined, `“Ilm, Cantor. Deserted. Unsung by order.” There was more of the name in front of that. It has run.`);
    this.say('ILM', `I was a cantor of the Choir.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.wait(1);
    this.say('ILM', `That is all I will say. The rest has run, as you see.`, { left: 'ilm', exprL: 'sad', right: 'sera' });
    this.act(() => this.flags.add('ilm_cantor'));
  }

  /** The Registrar's diary, and her son. */
  private theDiary(): void {
    this.say(undefined, `A desk at the end of the gallery with a locked drawer. Linnet knows where the key is. She always knew.`);
    this.say('LINNET', `Her diary. We weren’t to touch it. (I read it once. I was fifteen.)`, { left: 'linnet', exprL: 'sad', right: 'sera' });
    this.say(undefined, `Twenty years ago. A spring flood under the city. The lowest registers went under for a night, and when the water went down, one page was clean.`);
    this.say(undefined, `“Benedek Quaire. Four months.” She has written it on the inside of the cover, over and over, in every ink Quire has ever made.`);
    this.wait(1.4);
    this.say(undefined, `The last line, in the newest ink: “I cannot picture his face.”`);
    this.act(() => this.flags.add('diary'));
  }

  /** Back up at dusk, to the Registrar. */
  private quireDusk(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'registry';
        this.light = 'dusk';
        this.quireStage = 3;
        this.placeCompany(40, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `When they come up it is dusk, and the bars of light in the Registry have gone amber.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** The Perpetual Register: the Lantern Room, and the request, and Sera's no; and that night. */
  private theRequest(): void {
    this.say('OTTILIE QUAIRE', `Come and see the Lantern Room. I want you to understand, before I ask.`, { left: 'ottilie', right: 'sera' });
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'lanternroom';
        this.light = 'dusk';
        this.figures = [...this.lanternScribes(), { kind: 'folk', x: 168, style: OTTILIE, name: '', flip: true }];
        this.placeCompany(140, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `A round room, high as a well. Scribes at a ring of desks, and in the middle, on a stand, the lamp Quire was founded by. Its flame is the size of a fingernail.`);
    this.say(undefined, `Beside it, a case of clean glass, empty, with a brass hood over the place a lamp would go, and a pipe from the hood up into the dark.`);
    this.say('OTTILIE QUAIRE', `Ink runs. Every spring we copy out what ran, and every spring there is less to copy from. Names go white on the page. A child’s name went white on mine.`, { left: 'ottilie', exprL: 'sad', right: 'sera' });
    this.say('OTTILIE QUAIRE', `Soot from a flame that cannot be unsung makes an ink that cannot be unwritten. Yours is the only one left.`, { left: 'ottilie', right: 'sera' });
    this.wait(1.4);
    this.say('OTTILIE QUAIRE', `Let it burn here, under the hood, and you beside it. Nobody would ever be forgotten again.`, { left: 'ottilie', exprL: 'smile', right: 'sera' });
    this.wait(2);
    this.say('SERA', `No.`, { left: 'sera', right: 'ottilie' });
    this.wait(1.2);
    this.say('OTTILIE QUAIRE', `…I thought you might say that. Sleep on it. I always find things are clearer in the morning.`, { left: 'ottilie', right: 'sera' });
    // That night: the order Linnet doesn't carry out, and the clerks.
    this.act(() => {
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'registry';
        this.light = 'night';
        this.quireStage = 4;
        this.figures = [];
        this.placeCompany(150, 1);
      };
    });
    this.wait(1.4);
    this.say(undefined, `That night a note comes to Linnet’s room, folded the clerks’ way. “Bring her to the Lantern Room before the bell. O. Q.”`);
    this.say(undefined, `Linnet reads it three times. Then she puts it in her waxed book, with her own name, and sits on the end of her bed until the bell.`);
    this.wait(1.4);
    this.say(undefined, `She doesn’t go. It doesn’t matter. The other clerks come anyway, very quietly, with a blanket and a lamp-hook, the way you would take something fragile down off a shelf.`);
    this.act(() => {
      this.flags.add('taken');
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'lanternroom';
        this.light = 'night';
        this.quireStage = 5;
        this.figures = [...this.lanternScribes(), { kind: 'folk', x: 116, style: TAM, name: '', flip: true }];
        this.setCompany('sera', [], 70, 1);
        this.thin = 0.2;
      };
    });
    this.wait(1.6);
    this.act(() => audio.music('sera'));
    this.say(undefined, `Sera wakes in the glass case in the Lantern Room. Her lamp is beside her, under the brass hood, burning. It has never burned so steadily.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Cut to Linnet and the others, in the drowned Stacks. */
  private toLinnet(stage: number): void {
    const others = this.whole.filter((k) => k !== 'linnet');
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'stacks';
        this.light = 'night';
        this.quireStage = stage;
        this.figures = [];
        this.setCompany('linnet', others, stage === 6 ? 30 : 200, 1);
        audio.music('quire');
      };
    });
    this.wait(1.2);
    if (stage === 6) {
      this.say(undefined, `Under the city, in the dark, Linnet leads the others down past the dry galleries to where the Stacks go under the canal.`);
      this.say('LINNET', `Clerks’ stair, at the far end. It comes out behind the Lantern Room. Nobody uses it but clerks who are late. (I was always late.)`, { left: 'linnet', right: 'bryn' });
      this.say('BRYN', `No lantern. Stay close to me, then.`, { left: 'bryn', right: 'linnet' });
    } else {
      this.say(undefined, `Down in the drowned Stacks the water is up to the knee, and the pages float.`);
    }
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Cut back to Sera in the cell. */
  private toSera(stage: number): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'lanternroom';
        this.light = 'night';
        this.quireStage = stage;
        this.figures = [...this.lanternScribes(), { kind: 'folk', x: 116, style: TAM, name: '', flip: true }];
        this.setCompany('sera', [], 80, 1);
        this.thin = stage === 7 ? 0.45 : 0.7;
        audio.music('sera');
      };
    });
    this.wait(1.2);
    this.say(undefined, stage === 7 ? `In the glass case it is later. Sera can see the lamp through her own hand now.` : `Later again. The lamp burns. Sera has stopped counting out loud, because the numbers take breath.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** The junior clerk, whose name she says back to him. */
  private theJuniorClerk(): void {
    this.say(undefined, `The nearest desk is a junior clerk’s, a boy with his sleeves inked to the elbow, copying with the new black ink. He doesn’t look up.`);
    this.say('SERA', `What are you writing?`, { left: 'sera', right: undefined });
    this.say('A JUNIOR CLERK', `Your name, miss. Over and over. Into the Register, so it never runs.`);
    this.say('SERA', `Then you know mine. What’s yours?`, { left: 'sera', right: undefined });
    this.say('A JUNIOR CLERK', `Clerks don’t— we’re on the register, miss. That’s where we are.`);
    this.wait(1.4);
    this.say(undefined, `His name is on his cuff, the way every clerk’s is, sewn in. Sera reads it through the glass.`);
    this.say('SERA', `Tam Ivers.`, { left: 'sera', right: undefined });
    this.wait(2);
    this.say(undefined, `He stops writing. He looks at the page, and at her, and at the page.`);
    this.toLinnet(8);
  }

  /** Tam lets her out. */
  private outOfTheCell(): void {
    this.say(undefined, `Tam Ivers is standing at the cell door with his hand on the latch.`);
    this.say('TAM IVERS', `It won’t come out right any more. I write your name and it comes out mine.`);
    this.wait(1.2);
    this.act(() => audio.sfx('door'));
    this.say(undefined, `He lifts the latch. Sera takes her lamp out from under the hood, and the soot stops, and somewhere above a nib goes dry.`);
    this.say('TAM IVERS', `Clerks’ stair. Behind the shelves. Go on.`);
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'stacks';
        this.light = 'night';
        this.quireStage = 10;
        this.figures = [];
        // She comes out as thin as the case left her, and fights the Censor that way.
        this.worn = Math.max(0.3, this.thin);
        this.thin = 0;
        this.flags.add('freed');
        this.setCompany('sera', this.whole, 276, -1);
        audio.music('quire');
      };
    });
    this.wait(1.2);
    this.say(undefined, `Halfway down the clerks’ stair, in the dark, a lantern coming down meets the others coming up.`);
    this.say('LINNET', `You’re thinner.`, { left: 'linnet', exprL: 'sad', right: 'sera' });
    this.say('LINNET', `She sent me a note. I sat on my bed with it. (I should have come to your door.)`, { left: 'linnet', exprL: 'sad', right: 'sera' });
    this.say('SERA', `You came.`, { left: 'sera', exprL: 'smile', right: 'linnet' });
    this.wait(1.2);
    this.say(undefined, `Below them the flood moves. The ink in it gathers, and stands up, and where it touches the floating pages the names go white.`);
    this.say('LINNET', `That’s the Censor. (The Registrar’s.) It was only ever meant for mistakes.`, { left: 'linnet', exprL: 'shock', right: 'sera' });
    this.act(() => {
      this.quiet = false;
      this.fight = { foes: ['censor'], boss: 'censor', lead: 'The Censor stands up out of the drowned Stacks. It cuts words out of your menus; take its ink off, or show it radiant light, and they come back.' };
    });
  }

  /** Up through the dark Registry: the ring. */
  private theRing(): void {
    this.say(undefined, `Linnet stops at the Registrar’s desk. She works her clerk’s ring off her finger, which takes a while, because she has worn it since she was twelve.`);
    this.act(() => {
      audio.music(null, { out: 2 });
      audio.scene('ringDown');
    });
    this.say(undefined, `She sets it down beside Ottilie’s pen, and straightens it, so it is square with the edge of the desk.`);
    this.wait(1.4);
    this.say('LINNET', `There.`, { left: 'linnet', exprL: 'sad', right: 'sera' });
    this.act(() => this.flags.add('ring'));
  }

  private outToTheCanal(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'canal';
        this.light = 'night';
        this.quireStage = 11;
        this.figures = [];
        this.placeCompany(290, -1);
        audio.music('quire', { late: 1.5, over: 5 });
      };
    });
    this.wait(1.2);
    this.say(undefined, `Out on Ledger Canal it is the dead middle of the night. Pell is where they left him, at the far end of the quay, with the pole already in his hands.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Down the glass canals, and the barges after them. */
  private theEscape(): void {
    this.act(() => audio.sfx('pole'));
    this.say(undefined, `They push off. Nobody comes running. The Registrar doesn’t come at all.`);
    this.wait(1.2);
    this.act(() => audio.scene('lampsOut', 7));
    this.say(undefined, `Then, behind them, one by one, the Registry’s barges put out their lamps and follow: not fast, not close, all the way down the glass canals and out toward the Bellwold.`);
    this.say('ILM', `She is not chasing us, child. She is… seeing where we go.`, { left: 'ilm', right: 'sera' });
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** Between fights, Chapter 12 goes on. */
  private quireAfterFight(): void {
    this.fight = null;
    if (this.quireStage === 2) {
      this.flags.add('shelves');
      this.say(undefined, `The Shelfbacks settle where they stand, registers spilling out of them, and are bookcases again.`);
      this.say('LINNET', `They’re only meant to keep things in order. (We’re out of order.)`, { left: 'linnet', right: 'sera' });
    } else if (this.quireStage === 6) {
      this.flags.add('scribes');
      this.say(undefined, `The Ink-scribes go back into the water as ink. One of them had been writing Bryn’s name on the back of its own hand.`);
      this.say('BRYN', `Wrong. It’s spelled wrong. Good.`, { left: 'bryn', right: 'linnet' });
    } else if (this.quireStage === 8) {
      this.flags.add('margin');
      this.say(undefined, `The margin-note stops arguing in the middle of a word. The card files fold up and float.`);
      this.say('LINNET', `Up. The clerks’ stair. Now.`, { left: 'linnet', right: 'bryn' });
    } else if (this.quireStage === 10) {
      this.worn = 0;
      this.say(undefined, `The Censor comes apart into the flood, and the words it cut drift back up through the water to where they were.`);
      this.say(undefined, `Sera’s hand is solid again on the lantern’s handle. Mostly. She doesn’t look at it for long.`);
      this.act(() => {
        this.quiet = true;
        this.fadeDir = 1;
        this.pending = () => {
          this.street = 'registry';
          this.light = 'night';
          this.placeCompany(30, 1);
        };
      });
      this.wait(1.2);
      this.say(undefined, `Up the stair and out into the Registry. It is dark, and empty, and the Registrar’s desk is lit by one candle she has left burning.`);
      this.act(() => {
        this.quiet = false;
      });
    }
  }

  private quireBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.fight || this.request) return;
    if (this.quireStage === 2 && !this.flags.has('shelves') && this.x + 7 > 116) {
      this.flags.add('shelves');
      this.act(() => {
        audio.scene('shelvesStep');
        audio.cry('shelfgolem', 'appear', 120);
      });
      this.say(undefined, `Two bookcases at the end of the gallery step away from the wall, registers grinding in their shelves.`);
      this.act(() => {
        this.flags.delete('shelves');
        this.fight = { foes: ['shelfgolem', 'shelfgolem'], lead: 'Two Shelfbacks, come off the wall to put you back where you belong.', level: REGION_LEVEL.quire };
      });
    }
    if (this.quireStage === 6 && !this.flags.has('scribes') && this.x + 7 > 104) {
      this.flags.add('scribes');
      this.say(undefined, `Three Ink-scribes come up out of the flood, pens first, writing the company into the register as they come.`);
      this.act(() => {
        this.flags.delete('scribes');
        this.fight = { foes: ['inkscribe', 'inkscribe', 'inkscribe'], lead: 'Ink-scribes in the drowned Stacks, three of them, and no lantern. Linnet leads.', level: REGION_LEVEL.quire };
      });
    }
    if (this.quireStage === 6 && this.flags.has('scribes') && this.x + 7 > 200) this.toSera(7);
    if (this.quireStage === 8 && !this.flags.has('margin') && this.x + 7 > 240) {
      this.flags.add('margin');
      this.say(undefined, `A note in the margin of a drowned register is still arguing with the page. Behind it, card files come crawling along the shelves, reading names off the company.`);
      this.act(() => {
        this.flags.delete('margin');
        this.fight = { foes: ['marginghost', 'indexcrawler'], lead: 'A Margin-ghost and an Index-crawler, in the dark below the clerks’ stair.', level: REGION_LEVEL.quire };
      });
    }
    if (this.quireStage === 11 && !this.flags.has('escape') && this.x + 7 < 40) {
      this.flags.add('escape');
      this.theEscape();
    }
    // Sera thins while she is in the case, a little all the time.
    if (this.inCell && this.thin < 0.85) this.thin += this.dt * 0.024;
  }

  private quireHint(): string {
    switch (this.quireStage) {
      case 0:
        return 'The Registry, at the end of the canal.';
      case 1:
        return this.flags.has('received') ? 'The stair down to the Stacks.' : 'The Registrar, at her desk.';
      case 2:
        return !this.flags.has('ilm_cantor') ? 'The Choir’s shelf.' : !this.flags.has('diary') ? 'A locked drawer at the end of the gallery.' : 'The stair back up.';
      case 3:
        return 'The Registrar is waiting.';
      case 5:
        return 'Look at your lamp, and at the glass.';
      case 6:
      case 8:
        return 'Linnet leads. The clerks’ stair is at the far end.';
      case 7:
        return 'The junior clerk, outside the glass.';
      case 9:
        return 'The cell door.';
      case 10:
        return this.flags.has('ring') ? 'Out, to the canal.' : 'The Registrar’s desk.';
      default:
        return this.flags.has('escape') ? '' : 'The boat, at the far end of the quay.';
    }
  }

  /** A page of census writing: lines of small letters, as a wall is papered with them. */
  private pageText(wx: number, y: number): string {
    if (y % 2 === 1) return ' ';
    // Words of three to seven letters with a space between, the way a census line reads.
    const word = Math.floor(wx / 6 + hash(y, 7) * 6);
    const at = wx % 6;
    if (at >= 3 + Math.floor(hash(word, y) * 3)) return ' ';
    return 'aeinorstlmcdhu'[Math.floor(hash(wx, y * 3) * 14)];
  }

  /** The drowned Stacks' water, over the company's legs: to the knee, black, a page going by now and then. */
  private drawFlood(s: Screen, cam: number, t: number, until = Infinity, dusk = false): void {
    // The lit look floods the floor itself, and stands the company in it.
    if (litStage.used) {
      litStage.flood = until;
      return;
    }
    // The company stands with its feet at about FEET - 4; knee-deep is three rows above that.
    for (let y = FEET - 7; y <= FEET; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      // Dry ground beyond `until` (the rise the Brine-House stands on).
      if (wx >= until) continue;
      const surface = y === FEET - 7;
      // The surface catches what little light there is; under it, black water with the legs gone into it.
      if (surface && Math.sin(wx * 0.5 + t * 2) < -0.5) continue;
      s.g[y * COLS + x] = 0;
      const page = hash(Math.floor((wx + t * 2) / 4), y + 30) > 0.95;
      const ripple = !surface && Math.sin(wx * 0.3 + t * 1.4 + y * 2) > 0.92;
      if (dusk) {
        // Open water under an evening sky: it holds the sky's colours, and darkens toward the company's feet.
        const glint = !surface && hash(Math.floor((wx + t * 3) / 3), y + 61) > 0.93;
        s.set(x, y, surface ? '~' : glint ? '-' : ripple ? '~' : ' ', surface ? INK.gold : glint ? INK.gold : INK.rose, surface ? INK.rose : y <= FEET - 5 ? INK.plum : y <= FEET - 2 ? INK.slate : INK.panel);
        continue;
      }
      s.set(x, y, surface ? '~' : page ? '=' : ripple ? '-' : ' ', surface ? INK.frost : page ? INK.bone : INK.slate, surface ? INK.slate : y === FEET - 6 ? INK.panel : INK.ink);
    }
  }

  /** Ledger Canal: the glass roof, the houses papered in census pages, the canal, the quay with its scribes. */
  private drawCanal(s: Screen, t: number, cam: number): void {
    if (town.on) return;
    const night = this.light === 'night';
    // The glass roof: a pale vault of panes, iron ribs going over every few strides, the sky beyond white by day.
    for (let y = 3; y < 12; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + Math.floor(cam * 0.8);
      const rib = wx % 18 === 0;
      const bar = y % 4 === 3;
      const glint = !night && Math.abs(((wx - y * 2 + t * 3) % 40 + 40) % 40 - 20) < 0.6;
      s.set(x, y, rib ? '|' : bar ? '-' : glint ? '/' : ' ', night ? INK.slate : INK.dust, night ? (y < 7 ? INK.ink : INK.panel) : glint ? INK.paper : y < 7 ? INK.frost : INK.bone);
    }
    // The houses across the canal, papered from the water to the eaves in census pages.
    for (let y = 12; y < 31; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, night ? INK.ink : INK.slate);
    for (let i = 0; i < 20; i++) {
      const hx = Math.round(i * 24 - cam * 0.6);
      const w = 20 + Math.floor(hash(i, 4) * 4);
      const top = 13 + Math.floor(hash(i, 5) * 4);
      if (hx > COLS || hx + w < 0) continue;
      for (let y = top; y < 31; y++) for (let d = 0; d < w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        const roof = y < top + 2;
        const win = !roof && y % 5 === 2 && d % 6 === 3;
        const lit = night ? hash(i * 7 + d, y) > 0.55 : false;
        if (roof) s.set(x, y, y === top ? '_' : '/', INK.dust, night ? INK.panel : INK.plum);
        else if (win) s.set(x, y, ' ', INK.ink, lit ? INK.gold : night ? INK.ink : INK.panel);
        else s.set(x, y, this.pageText(Math.floor(i * 31 + d), y), night ? INK.slate : INK.dust, night ? INK.panel : d === 0 ? INK.paper : INK.bone);
      }
    }
    // The canal: still water under glass, the houses' pages and the roof ribs doubled in it.
    for (let y = 31; y < 37; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const ripple = Math.sin(wx * 0.35 + t * 1.2 + y * 1.7) > 0.93;
      s.set(x, y, ripple ? '~' : (wx + y) % 23 === 0 ? '.' : ' ', night ? INK.gold : INK.paper, night ? (y < 34 ? INK.ink : INK.panel) : y < 33 ? INK.teal : INK.slate);
    }
    // Barges moored along the far side; at night, the Registry's, with their lamps.
    for (const bx0 of [40, 170, 280]) {
      const bx = Math.round(bx0 - cam * 0.9);
      for (let d = 0; d < 16; d++) {
        const x = bx + d;
        if (x < 0 || x >= COLS) continue;
        s.set(x, 32, d === 0 || d === 15 ? (d === 0 ? '\\' : '/') : '=', INK.brass, INK.plum);
      }
      if (night && bx + 8 >= 0 && bx + 8 < COLS) s.set(bx + 8, 31, Math.sin(t * 5 + bx0) > -0.6 ? '*' : 'o', INK.gold);
    }
    // The quay: dressed stone, the edge in brass, and the scribes' desks along it.
    for (let y = 37; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const edge = y === 37;
      s.set(x, y, edge ? '=' : (wx % 9 === 0 && y % 2 === 0) || (wx % 9 === 4 && y % 2 === 1) ? '|' : ' ', edge ? INK.brass : night ? INK.panel : INK.dust, edge ? INK.slate : night ? INK.ink : y < FEET ? INK.slate : INK.panel);
    }
    if (this.quireStage < 11) for (const dx0 of [48, 112]) {
      const dx = dx0 - cam;
      for (let d = 0; d < 9; d++) {
        const x = dx + d;
        if (x < 0 || x >= COLS) continue;
        s.set(x, FEET - 6, d === 2 || d === 6 ? '=' : '_', INK.bone, INK.brass);
        if (d === 0 || d === 8) for (let y = FEET - 5; y < FEET; y++) s.set(x, y, '|', INK.brass);
        if (d > 1 && d < 7) s.set(x, FEET - 7, d === 5 ? 'u' : '=', d === 5 ? INK.ink : INK.paper);
      }
    }
    // The Registry's door at the end of the quay: columns, steps, the word over the lintel.
    const rx = 290 - cam;
    if (rx > -30 && rx < COLS + 4) {
      for (let y = 14; y <= FEET; y++) for (let d = 0; d < 30; d++) {
        const x = rx + d;
        if (x < 0 || x >= COLS) continue;
        const col = d === 2 || d === 3 || d === 26 || d === 27;
        const door = d >= 10 && d <= 19 && y >= FEET - 14;
        const lintel = y === 16;
        s.set(x, y, col ? '|' : lintel ? '=' : door ? (d === 10 || d === 19 ? '|' : ' ') : this.pageText(d * 5, y), col ? (night ? INK.slate : INK.bone) : lintel ? INK.gold : door ? INK.brass : night ? INK.slate : INK.dust, door ? (night ? INK.ink : INK.panel) : col ? (night ? INK.dust : INK.paper) : night ? INK.panel : INK.bone);
      }
      s.fill(rx + 11, 15, 8, 1, night ? INK.dust : INK.bone);
      s.sweep(rx + 11, 15, 'REGISTRY', readNear('registry', 8, 306), INK.ink, INK.ink);
    }
    // Their own boat, at the start of the quay.
    const jx = 0 - cam;
    const bob = Math.round(Math.sin(t * 1.5) * 0.5);
    for (let r = 0; r < 3; r++) for (let d = r; d < 18 - r; d++) {
      const x = jx + 3 + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, 34 + r + bob, r === 0 ? '=' : ' ', INK.gold, r === 0 ? INK.brass : r === 1 ? INK.ember : INK.plum);
    }
  }

  /** The Registry: shelves of registers to the roof, bars of light, Ottilie's desk walled with books. */
  private drawRegistry(s: Screen, t: number, cam: number): void {
    if (town.on) return;
    const light = this.light;
    const back = light === 'night' ? INK.ink : INK.panel;
    for (let y = 3; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, back);
    // Shelves of registers up the back wall: spines in rows, each a register, colours by the decade they were bound.
    const spineInks = [INK.plum, INK.slate, INK.brass, INK.dust, INK.teal, INK.ember];
    for (let y = 5; y < FEET - 1; y++) {
      const shelf = y % 6 === 4;
      for (let x = 0; x < COLS; x++) {
        const wx = x + Math.floor(cam * 0.7);
        if (wx % 46 < 2) {
          s.set(x, y, '|', INK.dust, INK.ink);
          continue;
        }
        if (shelf) {
          s.set(x, y, '=', INK.brass, INK.ink);
          continue;
        }
        const r = hash(Math.floor(wx / 2), Math.floor(y / 6) + 3);
        const ink = y < 17 ? (r > 0.7 ? INK.slate : INK.panel) : r > 0.93 ? INK.brass : r > 0.8 ? INK.plum : r > 0.55 ? INK.dust : INK.slate;
        void spineInks;
        const gap = hash(Math.floor(wx / 2), Math.floor(y / 6) + 9) > 0.93;
        s.set(x, y, gap ? ' ' : wx % 2 === 0 ? '|' : ' ', light === 'night' ? INK.panel : INK.slate, gap ? INK.ink : light === 'night' ? INK.ink : ink);
      }
    }
    // Bars of light from the high windows, white by day, amber at dusk; at night only the candle.
    if (light !== 'night') {
      for (const lx0 of [30, 110, 190]) {
        const lx = Math.round(lx0 - cam * 0.7);
        for (let y = 3; y < FEET; y++) {
          const x = lx + Math.round((y - 3) * 0.5);
          for (let d = 0; d < 5; d++) if (x + d >= 0 && x + d < COLS && hash(x + d, y) > 0.15) s.set(x + d, y, hash(x + d, y + 1) > 0.5 ? "'" : '.', light === 'dusk' ? INK.gold : INK.paper);
        }
      }
    }
    // The floor: boards, polished.
    for (let y = FEET - 1; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) s.set(x, y, (x + cam) % 7 === 0 ? '|' : '_', INK.dust, light === 'night' ? INK.ink : INK.slate);
    // The stair down to the Stacks, at the left: a dark well with a rail.
    const sx = 14 - cam;
    for (let y = FEET - 10; y <= FEET; y++) for (let d = 0; d < 12; d++) {
      const x = sx + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, y, d === 0 || d === 11 ? '|' : (d + y) % 3 === 0 ? '_' : ' ', INK.brass, INK.ink);
    }
    // Ottilie's desk: a wall of registers with a gap in it for her to write in, the inkstand, the pen; at night, one candle.
    const dx = 140 - cam;
    if (dx > -30 && dx < COLS + 4) {
      for (let y = FEET - 9; y <= FEET; y++) for (let d = 0; d < 24; d++) {
        const x = dx + d;
        if (x < 0 || x >= COLS) continue;
        const top = y === FEET - 5;
        const stack = y < FEET - 5 && (d < 7 || d > 16);
        const leg = y > FEET - 5 && (d === 1 || d === 22);
        if (top) s.set(x, y, '=', INK.gold, INK.brass);
        else if (stack) s.set(x, y, '=', INK.bone, [INK.plum, INK.slate, INK.dust][(d + y) % 3]);
        else if (leg) s.set(x, y, '|', INK.brass);
      }
      if (dx + 11 >= 0 && dx + 11 < COLS) s.set(dx + 11, FEET - 6, 'u', INK.ink, INK.paper);
      if (dx + 13 >= 0 && dx + 13 < COLS) s.set(dx + 13, FEET - 6, '/', INK.bone);
      if (this.flags.has('ring') && dx + 15 >= 0) s.set(dx + 15, FEET - 6, 'o', INK.gold);
      if (light === 'night') {
        const cx = dx + 9;
        for (let y = FEET - 14; y <= FEET; y++) for (let d = -16; d <= 16; d++) {
          const x = cx + d;
          const k = (d / 16) ** 2 + ((y - (FEET - 7)) / 9) ** 2;
          if (x >= 0 && x < COLS && k < 1 && s.bg[y * COLS + x] === INK.ink) s.bg[y * COLS + x] = k < 0.4 ? INK.plum : INK.panel;
        }
        if (cx >= 0 && cx < COLS) {
          s.set(cx, FEET - 7, Math.sin(t * 9) > 0 ? '^' : "'", INK.gold);
          s.set(cx, FEET - 6, '|', INK.bone);
        }
      }
    }
    // The doors out, at the right: to the Lantern Room's stair, and the canal.
    const ex = 228 - cam;
    for (let y = FEET - 14; y <= FEET; y++) for (let d = 0; d < 12; d++) {
      const x = ex + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, y, d === 0 || d === 11 ? '|' : y === FEET - 14 ? '=' : ' ', INK.brass, light === 'night' ? INK.ink : INK.slate);
    }
  }

  /** The Stacks: galleries of registers going down under the canal; dry above by day, drowned to the knee below at night. */
  private drawStacks(s: Screen, t: number, cam: number): void {
    if (town.on) return;
    const drowned = this.light === 'night';
    for (let y = 3; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, drowned ? INK.ink : INK.panel);
    // Gallery over gallery: three floors of shelves receding, iron walkways between them, ladders.
    const floors: Array<[number, number, number]> = [[5, 13, 0.4], [15, 24, 0.6], [26, FEET - 2, 0.85]];
    floors.forEach(([y0, y1, k], fi) => {
      for (let y = y0; y <= y1; y++) for (let x = 0; x < COLS; x++) {
        const wx = x + Math.floor(cam * k);
        if (y === y1) {
          s.set(x, y, wx % 3 === 0 ? '+' : '-', fi === 2 ? INK.dust : INK.slate, INK.ink);
          continue;
        }
        if (wx % (30 + fi * 6) < 1) {
          s.set(x, y, 'H', fi === 2 ? INK.brass : INK.dust, INK.ink);
          continue;
        }
        if ((y - y0) % 4 === 3) {
          s.set(x, y, '=', fi === 2 ? INK.brass : INK.slate, INK.ink);
          continue;
        }
        const r = hash(Math.floor(wx / 2), y + fi * 9);
        const ink = r > 0.94 ? INK.brass : r > 0.8 ? INK.plum : r > 0.5 ? INK.dust : INK.slate;
        // Lower down, the damp: the spines go pale where the names have run.
        const run = drowned ? fi > 0 && hash(wx, y) > 0.5 : fi === 2 && y > y1 - 4 && hash(wx, y) > 0.6;
        s.set(x, y, wx % 2 === 0 ? '|' : ' ', run ? INK.bone : INK.ink, run ? INK.dust : fi === 0 ? INK.panel : drowned ? (fi === 1 ? INK.panel : INK.slate) : ink);
      }
    });
    // A few hanging lamps by day; none below.
    if (!drowned) for (const lx0 of [40, 140, 240]) {
      const lx = Math.round(lx0 - cam * 0.85);
      if (lx < 0 || lx >= COLS) continue;
      for (let y = 26; y < 30; y++) s.set(lx, y, '|', INK.brass);
      s.set(lx, 30, Math.sin(t * 4 + lx0) > -0.7 ? 'o' : '*', INK.gold);
    }
    // The floor. Below, the flood: black water to the knee, pages floating, ink lifting off them.
    for (let y = FEET - 1; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      if (!drowned) {
        s.set(x, y, wx % 6 === 0 ? '+' : '-', INK.dust, INK.slate);
        continue;
      }
      const page = hash(Math.floor((wx + t * 1.5) / 3), y) > 0.9;
      s.set(x, y, page ? '=' : Math.sin(wx * 0.4 + t * 1.1 + y) > 0.9 ? '~' : ' ', page ? INK.bone : INK.slate, y === FEET - 1 ? INK.panel : INK.ink);
    }
    if (drowned) for (let i = 0; i < 18; i++) {
      const life = (t * 0.25 + hash(i, 51)) % 1;
      const x = Math.floor(hash(i, 52) * COLS);
      const y = Math.floor(FEET - 1 - life * 10);
      s.set(x, y, life < 0.5 ? '.' : ':', INK.plum);
    }
    // The Choir's shelf: its end carved with a long mouth and no face.
    const cx = 150 - cam;
    if (cx > -4 && cx < COLS) for (let y = FEET - 12; y < FEET - 1; y++) s.set(cx, y, y === FEET - 8 ? 'O' : '|', y === FEET - 8 ? INK.lilac : INK.plum, INK.ink);
    // The Registrar's old desk with its drawer, by day.
    const dx = 226 - cam;
    if (!drowned && dx > -10 && dx < COLS) for (let d = 0; d < 9; d++) {
      const x = dx + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, FEET - 5, '=', INK.brass, INK.plum);
      if (d === 4) s.set(x, FEET - 4, 'o', INK.gold, INK.plum);
      if (d === 0 || d === 8) for (let y = FEET - 4; y < FEET - 1; y++) s.set(x, y, '|', INK.brass);
    }
    // The clerks' stair at the far end: a narrow spiral going up into the dark.
    const kx = 284 - cam;
    for (let y = 6; y < FEET - 1; y++) for (let d = 0; d < 8; d++) {
      const x = kx + d;
      if (x < 0 || x >= COLS) continue;
      const tread = (y + Math.floor(d / 2)) % 3 === 0;
      s.set(x, y, d === 0 || d === 7 ? '|' : tread ? '_' : ' ', INK.brass, INK.ink);
    }
    // The stair up to the Registry at the near end.
    const ux = 4 - cam;
    for (let y = FEET - 14; y < FEET - 1; y++) for (let d = 0; d < 10; d++) {
      const x = ux + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, y, (d + (FEET - y)) % 4 === 0 ? '/' : ' ', INK.dust, INK.ink);
    }
  }

  /** The Lantern Room: a round room high as a well, the founding lamp, the scribes' ring, and the glass case. */
  private drawLanternRoom(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    const occupied0 = this.quireStage >= 5 && this.quireStage < 10;
    for (let y = 3; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      // The round wall going up into the well, lit by whatever burns in the room: the founding lamp, and at night Sera's.
      const wx = x + cam;
      const dy = y - (FEET - 10);
      const k = Math.min(Math.sqrt(((wx - 152) / 70) ** 2 + (dy / 31.5) ** 2), occupied0 ? Math.sqrt(((wx - 82) / 60) ** 2 + (dy / 27) ** 2) : 9) + bayerAt(x, y) * 0.25;
      const bg = k < 0.55 ? (night ? INK.plum : INK.lilac) : k < 0.9 ? (night ? INK.panel : INK.plum) : k < 1.3 ? INK.panel : INK.ink;
      const rib = wx % 16 === 0 && y < FEET - 1;
      s.set(x, y, rib ? '|' : ' ', k < 0.9 ? INK.slate : INK.panel, bg);
    }
    // The scribes' desks in a ring, and the scribes' hands moving: black ink by night.
    for (const dx0 of [10, 30, 114, 176, 196]) {
      const dx = dx0 - cam;
      for (let d = 0; d < 9; d++) {
        const x = dx + d;
        if (x < 0 || x >= COLS) continue;
        s.set(x, FEET - 6, '=', INK.bone, INK.brass);
        if (d === 0 || d === 8) for (let y = FEET - 5; y < FEET; y++) s.set(x, y, '|', INK.brass);
        if (d > 1 && d < 7) s.set(x, FEET - 7, Math.sin(t * 6 + dx0 + d) > 0.5 ? '~' : '=', night ? INK.ink : INK.dust, INK.paper);
      }
    }
    // The founding lamp on its stand: a flame the size of a fingernail, the name on its shade nearly gone.
    const lx = 150 - cam;
    if (lx > -6 && lx < COLS + 6) {
      for (let y = FEET - 9; y < FEET; y++) if (lx >= 0 && lx < COLS) s.set(lx, y, '|', INK.brass);
      for (let d = -2; d <= 2; d++) if (lx + d >= 0 && lx + d < COLS) {
        s.set(lx + d, FEET - 12, d === 0 ? (Math.sin(t * 7) > 0 ? "'" : '.') : '-', d === 0 ? INK.gold : INK.dust, INK.brass);
        s.set(lx + d, FEET - 11, ' ', INK.ink, INK.bone);
        s.set(lx + d, FEET - 10, '=', INK.brass, INK.brass);
      }
    }
    // The glass case: clean panes, a brass hood over where a lamp goes, and the pipe up into the dark. Soot rising in it.
    const gx = 56 - cam;
    const occupied = this.quireStage >= 5 && this.quireStage < 10;
    for (let y = FEET - 22; y <= FEET; y++) for (let d = 0; d < 56; d++) {
      const x = gx + d;
      if (x < 0 || x >= COLS) continue;
      const edge = d === 0 || d === 55;
      const frame = y === FEET - 22 || y === FEET;
      const mullion = d % 8 === 0;
      if (edge || frame) s.set(x, y, frame ? '=' : '|', INK.frost, INK.slate);
      else if (mullion && y % 3 === 0) s.set(x, y, '|', INK.frost);
      else if (Math.abs(((d - y + t * 2) % 34 + 34) % 34 - 17) < 0.5) s.set(x, y, '/', INK.paper);
    }
    // The hood and its pipe.
    const hx = gx + 26;
    for (let d = -4; d <= 4; d++) if (hx + d >= 0 && hx + d < COLS) s.set(hx + d, FEET - 14 + Math.round(Math.abs(d) / 2), '^', INK.gold, INK.brass);
    for (let y = 3; y < FEET - 15; y++) if (hx >= 0 && hx < COLS) s.set(hx, y, '|', INK.brass, INK.slate);
    if (occupied) {
      // Sera's lamp under the hood, burning steadily, and black soot going up the pipe all the time.
      for (let y = FEET - 13; y <= FEET - 10; y++) for (let d = -1; d <= 1; d++) if (hx + d >= 0 && hx + d < COLS) s.set(hx + d, y, y === FEET - 13 ? '*' : ' ', INK.paper, y === FEET - 13 ? INK.gold : INK.brass);
      for (let i = 0; i < 14; i++) {
        const k = (t * 0.7 + i / 14) % 1;
        const y = Math.round(FEET - 16 - k * (FEET - 20));
        if (hx >= 0 && hx < COLS && y >= 3) s.set(hx, y, k < 0.5 ? ':' : '.', INK.ink, INK.slate);
      }
    }
  }

  // ------------------------------------------------------------------ Chapter 11: the Glass Orchard

  /** Chapter 11: 0 the Violet Rows at evening, 1 up in the oldest grove at night, 2 the choice made, 3 back down at dawn. */
  private glassStage = 0;
  /** The Unmaking going through the grove, if she was let: 0 not yet, rising past 1 as the trees go quiet. */
  private unmaking = 0;
  /** What was chosen for Grandfather Salt in Saltmere, for what Bryn says in the grove. */
  private amosKept = false;
  /** Where Vespera stands in the grove (off the street while she is not there). */
  private vesperaX = -99;

  static glassOrchard(withOdalys: boolean, amosKept = false): Walk {
    const w = new Walk('glass');
    w.amosKept = amosKept;
    w.street = 'orchard';
    w.light = 'dusk';
    w.x = 24;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    audio.music('orchard');
    w.quiet = true;
    w.say(undefined, `The Glass Orchard, at evening. The slope goes up in rows of trees, and every tree is glass: violet in the low sun, clear at the edges, the light going through them and coming out a colour it wasn’t.`);
    w.wait(1.2);
    w.say(undefined, `Each tree was someone. The gardeners graft the dead into the glass, and the glass keeps them. You can see faces in the facets, if you stand still.`);
    w.say('ILM', `Listen. The trees are asking for something.`, { left: 'ilm', right: 'sera' });
    w.say('SERA', `They’re beautiful. I don’t think they want to be.`, { left: 'sera', exprL: 'sad', right: 'ilm' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** The Violet Rows' people and trees, and the Mother Pane. */
  private glassTalk(id: string): void {
    switch (id) {
      case 'grafter':
        this.say('A GRAFTER', `Mind the bark. It’s sharp where it’s new. Not that any of it’s new.`);
        this.say(undefined, `Her hands are glass to the second knuckle. The grafting knife is tied to her wrist with twine, for when she drops it.`);
        this.say('A GRAFTER', `It starts in the fingers. Everyone who tends them. You don’t notice till you drop a cup.`);
        break;
      case 'tree':
        this.say(undefined, `A grafted tree, a man’s face in the lowest pane. His mouth moves. Close to, you can hear it, like a finger on the rim of a glass.`);
        this.say(undefined, this.glassStage >= 2 && this.flags.has('grove:let') ? `It is clear glass now, and quiet. Nobody is in it.` : `“…please… please… please…”`);
        if (this.glassStage < 2) this.say('LINNET', `Please what? (Has nobody asked him?)`, { left: 'linnet', exprL: 'sad', right: 'sera' });
        break;
      case 'bed':
        this.say(undefined, `A bed dug for a new tree, ringed with stones. The stake is grey with age. Nothing has ever grown in it.`);
        if (this.flags.has('grove:let')) break;
        this.say('HOB SALLOW', `Forty years that’s been ready. Graft takes, the glass comes up, a tree stands. Forty years since one did.`, { left: 'sallow', right: 'sera' });
        this.say('HOB SALLOW', `They won’t take any more. The last we did had to share an old tree, twenty-six years back. They’re full.`, { left: 'sallow', right: 'sera' });
        break;
      case 'hob':
        if (this.flags.has('hob')) {
          this.say('HOB SALLOW', this.glassStage >= 3 ? `Go on. Look after her hands.` : `Wren’s at the top of the rows. She’ll be talking to someone. Let her finish.`, { left: 'sallow', right: 'sera' });
          break;
        }
        this.say(undefined, `An old man sits on an upturned bucket between the rows. His arms are glass to the shoulder; he rests them on his knees like tools he has put down.`);
        this.say('HOB SALLOW', `Lamplighter. Haven’t seen a lantern up the rows since my father’s day. Hob Sallow. I’d shake, but.`, { left: 'sallow', exprL: 'smile', right: 'sera' });
        this.say('HOB SALLOW', `Sixty years I’ve tended. The trees take a little of you every time you touch them, and you keep touching them.`, { left: 'sallow', right: 'sera' });
        this.say('BRYN', `Same as salt. That starts with your knuckles.`, { left: 'bryn', right: 'sallow' });
        this.say('HOB SALLOW', `The young one’s going quicker than I did. She’s twenty-six. Wren Ashgraft. Talks to the trees every evening. They talk back.`, { left: 'sallow', exprL: 'sad', right: 'sera' });
        this.act(() => this.flags.add('hob'));
        break;
      case 'wren':
        if (!this.flags.has('shards')) {
          this.say(undefined, `A young woman stands at a tree with her forehead against the glass and her eyes shut. Her hands are clear to the elbow. She doesn’t look round.`);
          this.say('WREN', `Shh. She’s nearly finished.`, { left: 'wren', right: 'sera' });
          break;
        }
        this.wrenJoins();
        break;
      case 'gate':
        if (this.glassStage >= 3) {
          this.say(undefined, `The path up to the grove. The light at the top of it is ${this.flags.has('grove:let') ? 'the ordinary colour of morning' : 'violet, and weeping'}.`);
          break;
        }
        if (!this.flags.has('wren')) {
          this.say('SERA', `Not without someone who knows the way.`, { left: 'sera', right: undefined });
          break;
        }
        this.upToTheGrove();
        break;
      case 'clouded':
        this.say(undefined, `The oldest trees have gone cloudy, like a glass left out in the rain. The faces in them are very small and very far in.`);
        this.say('WREN', `The first gardeners. They were here before the orchard was an orchard. They don’t talk any more. They hum.`, { left: 'wren', right: 'sera' });
        break;
      case 'pane':
        if (this.glassStage >= 2) {
          this.say(undefined, this.flags.has('grove:let') ? `The Mother Pane is clear from root to crown. The light goes straight through it, the colour it came in.` : `The Mother Pane weeps light, slow drops of it, and Ysolde’s face in the heart of it hums.`);
          break;
        }
        this.theMotherPane();
        break;
      case 'down':
        if (this.glassStage < 2) {
          this.say('WREN', `Not yet. Come and meet her first.`, { left: 'wren', right: 'sera' });
          break;
        }
        this.downAtDawn();
        break;
    }
  }

  /** Wren, after the shardlings: she has heard who the company is, and has a thing to ask. */
  private wrenJoins(): void {
    const o = !this.odalysAway;
    this.say('WREN', `Thank you. They don’t mean it, the little ones. They come off the trees looking for something warm.`, { left: 'wren', right: 'sera' });
    this.say('WREN', `Wren Ashgraft. I keep the top rows. You’re the lantern from Vell.`, { left: 'wren', exprL: 'smile', right: 'sera' });
    this.say('SERA', `Your hands.`, { left: 'sera', exprL: 'sad', right: 'wren' });
    this.say('WREN', `To the elbow. I can’t feel them. I can hold a pruning hook all night and never know I’m holding it, so I look.`, { left: 'wren', right: 'sera' });
    this.say('WREN', `Every evening I go up to the Mother Pane and talk to my mother. Ysolde. They put her in with the old ones the year I was born. She hums me the same four notes she always has.`, { left: 'wren', right: 'sera' });
    this.say('WREN', `And every evening it costs a little more of me.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    this.wait(1);
    this.say('ILM', `There is… a way of letting them go. I have seen it done. I taught the one who does it.`, { left: 'ilm', right: 'wren' });
    this.say('WREN', `I don’t want to let anyone go. I want to stop turning to glass. There must be a way to do both. Nobody here has looked.`, { left: 'wren', right: 'ilm' });
    if (o) this.say('ODALYS', `There isn’t. There never is. But come and look with us anyway.`, { left: 'odalys', right: 'wren' });
    else this.say('LINNET', `We’re looking too, I think. (Nobody had said so out loud.) Come with us.`, { left: 'linnet', right: 'wren' });
    this.say('WREN', `Then come up to the grove first. Meet her. If I’m going, she ought to know.`, { left: 'wren', exprL: 'smile', right: 'sera' });
    this.act(() => this.join('wren'));
    this.say(undefined, `Wren Ashgraft walks with the company.`);
  }

  /** Up the slope into the oldest grove, at nightfall. */
  private upToTheGrove(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'motherpane';
        this.light = 'night';
        audio.music('grove');
        this.glassStage = 1;
        this.figures = [];
        this.placeCompany(26, 1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `Up the slope the rows close in. Night comes on, and the trees go on giving back light they took in the day, so that the oldest grove is never quite dark.`);
    this.say(undefined, `At the top stands the Mother Pane, the first tree, taller than a house, and in the heart of its trunk a woman’s face with her eyes closed.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Ysolde, and Vespera, and the choice. */
  private theMotherPane(): void {
    const o = !this.odalysAway;
    this.act(() => this.placeCompany(178, 1));
    this.say(undefined, `Wren puts her glass hand flat on the trunk, under her mother’s face.`);
    this.say('WREN', `Evening. I’ve brought people. One of them’s a lantern.`, { left: 'wren', exprL: 'smile', right: undefined });
    this.say(undefined, `The face in the glass doesn’t open its eyes. It hums: a little falling tune, four notes, over and over, the way you would to a child who won’t sleep.`);
    this.wait(1.4);
    this.act(() => {
      this.vesperaX = 238;
      audio.music('vespera');
    });
    this.say(undefined, `Someone is standing on the far side of the Mother Pane, veiled, her hands folded. Nobody saw her come.`);
    this.say('VESPERA', `You’re smaller, teacher.`, { left: 'vespera', exprL: 'sing', right: 'ilm' });
    this.say('ILM', `And you are… louder, child. I could hear you from Vell.`, { left: 'ilm', exprL: 'sad', right: 'vespera' });
    this.say('VESPERA', `Every tree on this hill is begging. You can all hear it. Please, they say. Please. I’m the only one who ever asks what comes after.`, { left: 'vespera', exprL: 'sing', right: 'sera' });
    this.say('VESPERA', `Every name you hold weighs, lamplighter. The water under the world comes up to meet it. Look in the cellars of the bell towns.`, { left: 'vespera', exprL: 'sing', right: 'sera' });
    this.say('VESPERA', `I can make them quiet. Every name on the hill, gone back into the river. Your gardener keeps her hands.`, { left: 'vespera', exprL: 'sing', right: 'wren' });
    this.say(undefined, `Wren puts her forehead to the glass, the way she does to listen.`);
    this.wait(1.2);
    this.say('WREN', `…They’re saying yes. Not all of them. Most of them.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    this.say('WREN', `Mother isn’t saying anything. She’s just humming.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    this.wait(1);
    this.say('WREN', `They don’t want to be kept. They want to be remembered. It isn’t the same.`, { left: 'wren', right: 'vespera' });
    this.say('VESPERA', `No. It isn’t. Which do you think I’m offering?`, { left: 'vespera', exprL: 'sing', right: 'wren' });
    if (o) this.say('ODALYS', `She’s not wrong. That’s the worst thing about her.`, { left: 'odalys', right: 'sera' });
    this.say('BRYN', this.amosKept ? `Grandad asked to go, and I made him wait another spring. That was for me, that was. Not him.` : `We let Grandad go because he asked. Most of them isn’t all of them.`, { left: 'bryn', right: 'sera' });
    this.say('WREN', `Sera. It’s your lantern. You say. I can’t, not with her humming.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    this.queue.push({
      kind: 'choice',
      text: 'Vespera has offered to unmake the grove.',
      options: ['Let her', 'Stop her'],
      on: (i) => {
        if (i === 0) this.letHer();
        else this.stopHer();
      },
    });
  }

  /** Let her: the grove's keepers come up out of the ground to stop it, and the company holds them off while she sings. */
  private letHer(): void {
    this.say(undefined, `Sera lowers the lantern. Vespera lifts her veil an inch, and begins.`);
    this.say(undefined, `The ground breaks. The grafted come up out of the roots on glass feet, and the little shardlings off every branch, all of them going for Vespera.`);
    this.say('WREN', `They’re keeping her off the trees. It’s what they were grafted for. Hold them. Gently, if you can.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    this.act(() => {
      this.flags.add('grove:let');
      this.glassStage = 2;
      this.fight = { foes: ['grafted', 'shardling', 'grafted'], lead: 'The grove’s keepers come up out of the roots to stop the Unmaking. Hold them off while she sings.', level: REGION_LEVEL.orchard };
    });
  }

  /** Stop her: she goes, and leaves her Pruner behind. */
  private stopHer(): void {
    this.say(undefined, `Sera lifts the lantern between Vespera and the tree.`);
    this.say('VESPERA', `Then keep them, teacher’s friends. I’m sorry. It’s a long time, keeping.`, { left: 'vespera', exprL: 'sing', right: 'sera' });
    this.act(() => {
      this.vesperaX = -99;
      this.flags.add('grove:kept');
      this.glassStage = 2;
    });
    this.act(() => audio.music(null));
    this.say(undefined, `She goes the way she came, and leaves her Pruner on the path: a Choir Warden with shears in its veils, and two Echoes saying please in borrowed voices.`);
    this.act(() => {
      this.fight = { foes: ['echo', 'pruner', 'echo'], lead: 'The Pruner and two Echoes, between the company and the Mother Pane. Its shears open wide before it cuts.', level: REGION_LEVEL.orchard };
    });
  }

  /** Down through the rows at dawn, to Hob, and away. */
  private downAtDawn(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'orchard';
        this.light = 'dawn';
        // Let go, nothing hums: not the trees, and not this, until they are down the hill.
        audio.music(this.flags.has('grove:let') ? null : 'orchard');
        this.glassStage = 3;
        this.figures = [];
        this.placeCompany(300, -1);
      };
    });
    this.wait(1.2);
    this.say(undefined, this.flags.has('grove:let') ? `They come down at dawn through rows of clear glass. Nothing hums. Somewhere a bird has landed in a tree for the first time in eighty years.` : `They come down at dawn through the violet rows. Every tree is weeping light, and every one of them is still saying please.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Hob at the foot of the rows, and the road. */
  private hobGoodbye(): void {
    const let_ = this.flags.has('grove:let');
    this.say('HOB SALLOW', let_ ? `Quiet. Never heard it quiet. I don’t know what I’ll tend.` : `Still singing up there. I heard it all night. I’ll be up the rows in an hour, same as ever.`, { left: 'sallow', exprL: 'sad', right: 'wren' });
    this.say('HOB SALLOW', `Show me, girl.`, { left: 'sallow', right: 'wren' });
    this.say(undefined, let_ ? `Wren holds up her hands. The glass has gone back an inch below the elbow, and the skin it left is pink and new.` : `Wren holds up her hands. The glass has come an inch past her elbows in the night.`);
    if (let_) {
      this.say('WREN', `I can feel the wind on that inch. Only that inch. I keep touching it.`, { left: 'wren', exprL: 'smile', right: 'sallow' });
      this.say('WREN', `I can’t remember who was in the third tree on the left. I tended him for ten years. I can’t remember.`, { left: 'wren', exprL: 'sad', right: 'sallow' });
      this.say('WREN', `But I’ve got her song. Four notes. I’ll sing it so it isn’t lost.`, { left: 'wren', right: 'sera' });
    } else {
      this.say('WREN', `She hummed all night. I listened to every bar. It was worth an inch.`, { left: 'wren', exprL: 'smile', right: 'sallow' });
      this.say('WREN', `It’ll be worth the next inch too.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    }
    this.say('HOB SALLOW', `Go on, then. Find your both-at-once. I’d tell you there isn’t one, but I never looked.`, { left: 'sallow', right: 'wren' });
    this.say(undefined, `Wren goes down the hill with the lantern.`);
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** Between fights, Chapter 11 goes on. */
  private glassAfterFight(): void {
    this.fight = null;
    if (this.glassStage === 0) {
      this.say(undefined, `The shardlings break, and run back into the grass as sand.`);
      this.say('WREN', `Oh, you poor things.`, { left: 'wren', exprL: 'sad', right: undefined });
      this.say(undefined, `The young woman at the top of the rows has turned round at last. She is holding a long pruning hook in two hands she is watching very carefully.`);
    } else if (this.glassStage === 1) {
      this.flags.add('grafted');
      this.say(undefined, `The grafted sink back into the roots. One of them says thank you before it goes.`);
      this.say('WREN', `They aren’t angry. They never are. They’re asking.`, { left: 'wren', exprL: 'sad', right: 'sera' });
    } else if (this.glassStage === 2 && this.flags.has('grove:let')) {
      this.say(undefined, `The last of the keepers goes down into the roots, and Vespera’s song goes up into the grove unopposed.`);
      this.act(() => {
        this.quiet = true;
        this.unmaking = 0.001;
        audio.music('letting');
        audio.scene('treesGo');
      });
      this.wait(4);
      this.say(undefined, `It goes through the trees from the youngest back, one by one, the colour leaving each, and the face in it, and the humming. Ysolde last. She opens her eyes, once, at Wren.`);
      this.say('VESPERA', `There. Remembered, if you like. Not kept.`, { left: 'vespera', exprL: 'sing', right: 'ilm' });
      this.act(() => {
        this.vesperaX = -99;
        this.quiet = false;
        audio.music(null);
      });
      this.say(undefined, `When they look again she has gone, and the Mother Pane is clear glass, and nobody is in it.`);
      this.say('WREN', `…`, { left: 'wren', exprL: 'sad', right: undefined });
    } else if (this.glassStage === 2) {
      this.say(undefined, `The Pruner folds down into its veils. The Echoes go on saying please for a while after, and then stop.`);
      this.act(() => audio.music('grove'));
      this.say(undefined, `Behind them, the Mother Pane weeps light, and Ysolde hums.`);
      this.say('WREN', `Thank you. I— thank you.`, { left: 'wren', exprL: 'smile', right: 'sera' });
      this.say(undefined, `She puts both hands on the trunk and stays there until morning.`);
    }
  }

  private glassBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.fight || this.request) return;
    if (this.glassStage === 0 && !this.flags.has('shards') && this.x + 7 > 250) {
      this.flags.add('shards');
      this.act(() => audio.scene('cupDrops'));
      this.say(undefined, `Something comes off the nearest tree with a sound like a dropped cup: a shardling, a glass seedling on glass legs, and then another, making for the lantern.`);
      this.act(() => {
        this.fight = { foes: ['shardling', 'shardling'], lead: 'Shardlings off the trees, coming for the lantern’s warmth.', level: REGION_LEVEL.orchard };
      });
    }
    if (this.glassStage === 1 && !this.flags.has('grafted') && this.x + 7 > 108) {
      this.flags.add('grafted');
      this.say(undefined, `Between the clouded trees, two shapes step out of the roots: gardeners, or what the glass has made of them, their faces calm and their mouths saying please.`);
      this.act(() => {
        this.flags.delete('grafted');
        this.fight = { foes: ['grafted', 'grafted'], lead: 'The grafted, out of the roots, saying please.', level: REGION_LEVEL.orchard };
      });
    }
    if (this.glassStage === 3 && !this.flags.has('bye') && this.x + 7 < 170) {
      this.flags.add('bye');
      this.hobGoodbye();
    }
  }

  private glassHint(): string {
    if (this.glassStage === 0) return !this.flags.has('hob') ? 'An old gardener sits between the rows.' : !this.flags.has('wren') ? 'Wren Ashgraft, at the top of the rows.' : 'The path up to the oldest grove.';
    if (this.glassStage === 1) return this.flags.has('grafted') ? 'The Mother Pane, at the top of the grove.' : '';
    if (this.glassStage === 2) return 'The path down.';
    return this.flags.has('bye') ? '' : 'Down the rows.';
  }

  /**
   * A glass tree, in cells: a clear tapering trunk and a crown of crystal lobes, each lobe cut into four facets
   * (lit violet and frost toward the light, plum and shadow away from it), a glint walking across them, and a face
   * in the lowest lobe if it is near enough to see one. `quiet` is a tree the Unmaking has been through: clear glass,
   * only its edges catching the light, the sky through it. `weep` lets it drip light.
   */
  private glassTree(s: Screen, cx: number, base: number, h: number, w: number, seed: number, t: number, o: { face?: boolean; quiet?: boolean; weep?: number; dawn?: boolean; far?: boolean; milky?: boolean }): void {
    const quiet = !!o.quiet;
    const crownH = Math.round(h * (o.far ? 0.7 : 0.66));
    const trunkTop = base - h + crownH - 1;
    // Old glass goes milky: bone and dust where the young trees are violet.
    const lit = o.milky ? INK.dust : o.dawn ? INK.rose : INK.lilac;
    const hi = o.milky ? INK.bone : INK.frost;
    const low = o.milky ? INK.slate : INK.plum;
    // The trunk: tapering, clear, a bright edge on the lit side.
    for (let y = trunkTop; y <= base; y++) {
      const k = (y - trunkTop) / Math.max(1, base - trunkTop);
      const tw = o.far ? 1 : Math.max(2, Math.round(2 + k * (w > 16 ? 3 : 2)));
      for (let d = 0; d < tw; d++) {
        const x = cx - Math.floor(tw / 2) + d;
        if (x < 0 || x >= COLS || y < 3) continue;
        if (quiet) {
          if (d === 0 || d === tw - 1) s.set(x, y, '|', d === 0 ? INK.paper : INK.bone);
        } else s.set(x, y, d === 0 && !o.far ? '|' : ' ', INK.paper, d === 0 ? hi : d === tw - 1 ? low : lit);
      }
    }
    // The lobes, back to front: left, right, the top, then the big one in front.
    const top = base - h;
    const j = (n: number): number => (hash(seed, n) - 0.5);
    const lobes: Array<[number, number, number, number]> = o.far
      ? [[0, top + crownH * 0.5, w / 2, crownH / 2]]
      : [
          [-w * (0.28 + j(1) * 0.1), top + crownH * (0.62 + j(2) * 0.1), w * 0.24, crownH * 0.3],
          [w * (0.3 + j(3) * 0.1), top + crownH * (0.55 + j(4) * 0.1), w * 0.24, crownH * 0.32],
          [w * j(5) * 0.2, top + crownH * 0.24, w * 0.22, crownH * 0.26],
          // The first tree is grander: more of it, spread wider.
          ...(w > 40
            ? ([
                [-w * 0.4, top + crownH * 0.78, w * 0.14, crownH * 0.2],
                [w * 0.42, top + crownH * 0.74, w * 0.14, crownH * 0.22],
                [-w * 0.16, top + crownH * 0.18, w * 0.14, crownH * 0.18],
                [w * 0.2, top + crownH * 0.12, w * 0.12, crownH * 0.16],
              ] as Array<[number, number, number, number]>)
            : []),
          [w * j(6) * 0.1, top + crownH * 0.56, w * 0.36, crownH * 0.42],
        ];
    const face: { at: [number, number] | null } = { at: null };
    lobes.forEach(([lx0, ly, a, bb], li) => {
      const lx = cx + Math.round(lx0);
      for (let y = Math.floor(ly - bb); y <= Math.ceil(ly + bb); y++) {
        if (y < 3) continue;
        for (let x = Math.floor(lx - a); x <= Math.ceil(lx + a); x++) {
          if (x < 0 || x >= COLS) continue;
          const dx = (x - lx) / a;
          const dy = (y - ly) / bb;
          const r = Math.abs(dx) + Math.abs(dy);
          if (r > 1) continue;
          const rim = r > 0.82;
          if (quiet) {
            if (rim) s.set(x, y, (dx < 0) === (dy < 0) ? '/' : '\\', dx < 0 ? INK.paper : INK.bone);
            continue;
          }
          // Four facets, lit from the upper left.
          const facet = dy < 0 ? (dx < 0 ? hi : lit) : dx < 0 ? lit : low;
          const glint = !o.far && Math.abs((((x - y) + t * 4 + seed * 9) % 30 + 30) % 30 - 15) < 0.55;
          const seam = !o.far && (Math.abs(dx) < 0.06 || Math.abs(dy) < 0.08);
          const ink = rim ? (dx < 0 && dy < 0 ? INK.paper : dx > 0 && dy > 0 ? INK.panel : facet) : facet;
          s.set(x, y, seam ? (Math.abs(dx) < 0.06 ? '|' : '-') : rim && dx < 0 && dy < 0 ? '/' : ' ', INK.paper, glint ? INK.paper : ink);
        }
      }
      if (li === lobes.length - 1) face.at = [lx, Math.round(ly + bb * 0.35)];
    });
    // A face in the front lobe: eyes, and a mouth that moves when it asks.
    if (o.face && !quiet && !o.far && face.at) {
      const [fx, fy] = face.at;
      const asking = Math.sin(t * 2.2 + seed) > 0.2;
      for (const [dx, dy, ch] of [[-2, 0, 'o'], [2, 0, 'o'], [0, 2, asking ? 'O' : '-']] as Array<[number, number, string]>) {
        const x = fx + dx;
        if (x >= 0 && x < COLS) s.set(x, fy + dy, ch, INK.panel);
      }
      // Now and then the asking can be read, very faint, beside it.
      if (Math.sin(t * 0.7 + seed * 2.1) > 0.7) {
        const word = 'please';
        const x0 = fx + Math.round(w * 0.36) + 2;
        // (It comes as the world's own writing does, and is English by the time it is at its clearest.)
        s.sweep(x0, fy + 1, word, ((Math.sin(t * 0.7 + seed * 2.1) - 0.7) / 0.2) * word.length, INK.lilac, INK.plum, INK.paper);
      }
    }
    // Weeping: slow drops of light falling off the underside of the crown.
    if (o.weep && !quiet) {
      const under = top + crownH;
      for (let i = 0; i < o.weep; i++) {
        const k = (t * 0.45 + hash(i, seed)) % 1;
        const x = cx + Math.round((hash(i, seed + 3) - 0.5) * w * 0.7);
        const y = Math.round(under - 2 + k * (base - under + 2));
        if (x >= 0 && x < COLS && y < base) s.set(x, y, k < 0.8 ? ',' : '.', k < 0.5 ? INK.gold : INK.lilac);
      }
    }
  }

  /** The Violet Rows: the slope of glass trees at evening, the gardeners between them, the empty bed, the path up. */
  private drawOrchard(s: Screen, t: number, cam: number): void {
    const dawn = this.light === 'dawn';
    const night = this.light === 'night';
    const quiet = this.flags.has('grove:let') && this.glassStage >= 3;
    this.bandSky(s, night ? [[10, INK.ink], [16, INK.panel], [22, INK.slate]] : dawn ? [[8, INK.slate], [13, INK.lilac], [18, INK.rose], [22, INK.gold]] : [[7, INK.panel], [12, INK.plum], [17, INK.lilac], [22, INK.rose]]);
    // A low sun behind the slope at evening; at dawn it comes up the other side.
    const sx = (dawn ? 30 : 128) - Math.floor(cam * 0.04);
    if (!night && !grove.on) [2, 4, 5].forEach((half, r) => {
      for (let c = -half; c <= half; c++) if (sx + c >= 0 && sx + c < COLS) s.set(sx + c, 18 + r, ' ', INK.ink, Math.abs(c) > half - 2 ? INK.gold : INK.paper);
    });
    if (grove.on) {
      for (let y = 22; y < 47; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, night ? INK.panel : INK.plum);
      return;
    }
    // The slope: far rows going up the hill, small trees on the ridge catching the light.
    this.hills(s, cam, 0.2, 21, 3, 0.03, dawn ? INK.dust : INK.plum, dawn ? INK.rose : INK.lilac, 4);
    for (let i = 0; i < 24; i++) {
      const wx = i * 13 + Math.floor(hash(i, 5) * 6);
      const x = Math.round(wx - cam * 0.2);
      if (x < -4 || x >= COLS + 4) continue;
      const top = 21 - Math.round(3 * (0.6 * Math.sin((x + cam * 0.2) * 0.03 + 4) + 0.4 * Math.sin((x + cam * 0.2) * 0.069 + 8)));
      this.glassTree(s, x, top + 2, 6, 4, i, t, { far: true, quiet, dawn });
    }
    this.hills(s, cam, 0.5, 27, 2, 0.05, dawn ? INK.plum : INK.slate, dawn ? INK.lilac : INK.plum, 6);
    for (let i = 0; i < 18; i++) {
      const wx = i * 24 + Math.floor(hash(i, 9) * 10);
      const x = Math.round(wx - cam * 0.5);
      if (x < -8 || x >= COLS + 8) continue;
      this.glassTree(s, x, 31, 13, 11, i + 50, t, { quiet, dawn });
    }
    // The near ground: violet grass, glass grit in it catching light, the path along the row.
    for (let y = 31; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const r = hash(x + cam, y + 70);
      s.set(x, y, r > 0.93 ? "'" : r > 0.86 ? ',' : ' ', r > 0.93 ? INK.paper : INK.lilac, dawn ? INK.dust : INK.slate);
    }
    // The near trees, along the row, each someone.
    for (const [tx0, h, w, seed] of [[30, 27, 26, 1], [104, 30, 28, 2], [170, 26, 24, 3], [270, 30, 28, 4]] as Array<[number, number, number, number]>) {
      const tx = tx0 - cam;
      if (tx < -12 || tx > COLS + 12) continue;
      this.glassTree(s, tx, FEET - 1, h, w, seed, t, { face: true, quiet, weep: this.flags.has('grove:kept') ? 6 : 2, dawn });
    }
    // The empty bed: a ring of stones, a grey stake, nothing in it.
    const bx = 200 - cam;
    if (bx > -6 && bx < COLS + 6) {
      for (let d = -4; d <= 4; d++) if (bx + d >= 0 && bx + d < COLS) s.set(bx + d, FEET - 1, Math.abs(d) === 4 || d % 2 === 0 ? 'o' : '_', INK.dust);
      for (let y = FEET - 7; y < FEET - 1; y++) if (bx >= 0 && bx < COLS) s.set(bx, y, '|', INK.dust);
    }
    // The path up the slope at the end of the row.
    const gx = 312 - cam;
    for (let y = 31; y < FEET - 1; y++) {
      const x = gx + Math.round((FEET - 1 - y) * 0.6);
      if (x >= 0 && x < COLS) s.set(x, y, '/', INK.bone, INK.dust);
    }
    // The path itself, and glass petals coming down the slope on the wind.
    for (let x = 0; x < COLS; x++) s.set(x, FEET - 1, hash(x + cam, 3) > 0.8 ? '.' : ' ', INK.lilac, dawn ? INK.lilac : INK.plum);
    for (let x = 0; x < COLS; x++) for (let y = FEET; y <= FEET + 2; y++) s.set(x, y, hash(x + cam, y) > 0.85 ? ',' : ' ', INK.lilac, INK.panel);
    if (!quiet) this.petals(s, t, 18);
  }

  /** Glass petals on the wind. */
  private petals(s: Screen, t: number, n: number): void {
    for (let i = 0; i < n; i++) {
      const life = (t * (0.08 + hash(i, 91) * 0.07) + hash(i, 92)) % 1;
      const x = Math.floor((hash(i, 93) * COLS + life * 60 + Math.sin(t + i) * 2) % COLS);
      const y = Math.floor(6 + life * (FEET - 8));
      if (y >= 4) s.set(x, y, Math.sin(t * 3 + i) > 0 ? "'" : ',', i % 3 === 0 ? INK.paper : i % 3 === 1 ? INK.frost : INK.rose);
    }
  }

  /** The oldest grove, at night: clouded old trees, and the Mother Pane with Ysolde in its heart. */
  private drawMotherPane(s: Screen, t: number, cam: number): void {
    const quiet = this.flags.has('grove:let') && this.unmaking > 0;
    this.bandSky(s, [[10, INK.ink], [18, INK.panel], [24, INK.slate]]);
    for (let i = 0; i < 46; i++) {
      const x = Math.floor(hash(i, 13) * 420 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t * 0.7 + i) > -0.4) s.set(x, 4 + Math.floor(hash(i, 19) * 14), hash(i, 15) > 0.8 ? '+' : '.', hash(i, 15) > 0.8 ? INK.bone : INK.dust);
    }
    if (grove.on) {
      for (let y = 24; y < 47; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, INK.panel);
      const vx = this.vesperaX - cam;
      if (this.vesperaX > 0 && vx > -16 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 26, t, this.unmaking > 0 && this.unmaking < 1.2 ? 'cast' : 'idle');
      if (this.unmaking > 0 && this.unmaking < 3) this.unmaking += this.drawDt * 0.28;
      return;
    }
    this.hills(s, cam, 0.3, 26, 2, 0.05, INK.panel, INK.slate, 9);
    // The Unmaking goes through the grove from the oldest down: each tree goes quiet when it reaches it.
    const reached = (wx: number): boolean => quiet && this.unmaking * 300 > 300 - wx;
    for (let i = 0; i < 14; i++) {
      const wx = i * 22 + Math.floor(hash(i, 21) * 8);
      const x = Math.round(wx - cam * 0.5);
      if (x < -8 || x >= COLS + 8) continue;
      this.glassTree(s, x, 33, 14, 12, i + 80, t, { quiet: reached(wx * 2) });
    }
    for (let y = 33; y < FEET - 1; y++) for (let x = 0; x < COLS; x++) {
      const r = hash(x + cam, y + 30);
      s.set(x, y, r > 0.95 ? "'" : r > 0.9 ? '.' : ' ', INK.frost, INK.panel);
    }
    // The clouded trees: the first gardeners, gone milky with age.
    for (const [tx0, h, w, seed] of [[56, 27, 24, 11], [122, 29, 26, 12]] as Array<[number, number, number, number]>) {
      const tx = tx0 - cam;
      if (tx < -12 || tx > COLS + 12) continue;
      this.glassTree(s, tx, FEET - 1, h, w, seed, t, { face: true, quiet: reached(tx0), weep: 2, milky: true });
      // Cloud in the glass.
      if (!reached(tx0)) for (let i = 0; i < 24; i++) {
        const x = tx + Math.round((hash(i, seed) - 0.5) * w * 0.8);
        const y = FEET - 1 - Math.round(h * 0.45) - Math.round(hash(i, seed + 1) * h * 0.4);
        if (x >= 0 && x < COLS) s.set(x, y, ':', INK.bone);
      }
    }
    // The Mother Pane: taller than a house, a trunk wide enough to hold a woman, the crown filling the sky.
    const mx = 212 - cam;
    if (mx > -40 && mx < COLS + 40) {
      const motherQuiet = quiet && this.unmaking > 0.95;
      this.glassTree(s, mx, FEET - 1, 41, 56, 7, t, { quiet: motherQuiet, weep: this.flags.has('grove:kept') ? 14 : 5 });
      // The trunk, wide, and the pane in its heart.
      for (let y = FEET - 21; y < FEET - 1; y++) for (let d = -7; d <= 7; d++) {
        const x = mx + d;
        if (x < 0 || x >= COLS) continue;
        const edge = Math.abs(d) === 7;
        // Clear once she has gone: only its edges, and the night through it.
        if (motherQuiet) {
          if (edge) s.set(x, y, '|', d < 0 ? INK.paper : INK.bone);
          continue;
        }
        s.set(x, y, edge ? '|' : ' ', INK.paper, edge ? INK.frost : d < 0 ? INK.lilac : INK.plum);
      }
      // Roots going out into the ground, glass too.
      for (const dir of [-1, 1]) for (let k = 0; k < 10; k++) {
        const x = mx + dir * (6 + k);
        if (x >= 0 && x < COLS) s.set(x, FEET - 1 + (k > 5 ? 0 : 0), k % 3 === 0 ? (dir < 0 ? '/' : '\\') : '_', motherQuiet ? INK.dust : INK.frost);
      }
      // Ysolde's face, in fine print in the heart of the pane: eyes shut, humming; at the end, once, open.
      if (!motherQuiet) {
        const px = mx * 2;
        const py = (FEET - 13) * 4;
        // Her hair, long, down the glass either side of her face.
        // The glass deep in the heart of the trunk, dark, so she shows in it.
        fine.ellipse(px, py, 13, 26, INK.panel);
        fine.ellipse(px, py - 2, 11, 23, (xx, yy) => (yy > py + 14 ? INK.panel : xx < px ? INK.slate : INK.plum));
        fine.ellipse(px, py + 1, 8.5, 14, (xx) => (xx < px - 3 ? INK.paper : INK.frost));
        fine.ellipse(px, py - 11, 9, 4.5, INK.slate);
        const open = this.unmaking > 0.85;
        for (const ex of [-4, 4]) {
          if (open) {
            fine.ellipse(px + ex, py - 2, 1.6, 1.2, INK.teal);
            fine.plot(px + ex - 1, py - 3, INK.paper);
          } else {
            // Shut, the lids heavy: a curve with lashes under it.
            fine.line(px + ex - 2, py - 2, px + ex + 2, py - 2, INK.slate);
            fine.plot(px + ex - 1, py - 1, INK.dust);
            fine.plot(px + ex + 1, py - 1, INK.dust);
          }
          fine.line(px + ex - 2, py - 6, px + ex + 2, py - 6, INK.dust);
        }
        fine.line(px, py, px - 1, py + 5, INK.dust);
        fine.plot(px - 2, py + 5, INK.dust);
        const hum = Math.sin(t * 3.1) > 0 ? 1 : 0;
        fine.line(px - 3, py + 9, px + 3, py + 9, INK.rose);
        if (hum) fine.line(px - 2, py + 10, px + 2, py + 10, INK.plum);
        // Her humming, as four notes rising off the glass.
        for (let i = 0; i < 4; i++) {
          const k = (t * 0.35 + i / 4) % 1;
          fine.plot(px + 9 + Math.sin(k * 6 + i) * 3, py - k * 30, [INK.lilac, INK.frost, INK.paper, INK.lilac][i]);
        }
        fine.resolve(s);
      }
    }
    // Vespera, on the far side of the tree.
    if (this.vesperaX > 0) {
      const vx = this.vesperaX - cam;
      if (vx > -16 && vx < COLS) drawFoe(s, 'vespera1', vx, FEET - 26, t, this.unmaking > 0 && this.unmaking < 1.2 ? 'cast' : 'idle');
    }
    // The Unmaking: notes going out through the grove, and the colour coming off the trees as dust.
    if (this.unmaking > 0 && this.unmaking < 1.4) {
      for (let i = 0; i < 40; i++) {
        const k = (t * 0.6 + hash(i, 41)) % 1;
        const x = Math.round(COLS - (this.unmaking * 300 - cam) + (hash(i, 42) - 0.5) * 40);
        const y = Math.round(8 + hash(i, 43) * (FEET - 10) + k * 6);
        if (x >= 0 && x < COLS && y < FEET) s.set(x, y, k < 0.5 ? toScript('abcdefgh'[i % 8]) : '.', k < 0.5 ? INK.lilac : INK.dust);
      }
    }
    if (this.unmaking > 0 && this.unmaking < 3) this.unmaking += this.drawDt * 0.28;
    if (!quiet) this.petals(s, t, 10);
  }

  static saltmere(withOdalys: boolean): Walk {
    const w = new Walk('salt');
    w.street = 'pans';
    w.light = 'day';
    w.x = 30;
    w.facing = 1;
    w.named = true;
    w.lantern = true;
    w.flags.add('aubel');
    w.flags.add('dace');
    w.odalysAway = !withOdalys;
    w.join('bryn');
    w.join('linnet');
    w.join('ilm');
    if (withOdalys) w.join('odalys');
    // Out on the far pans, shapes standing very still.
    w.figures = [
      { kind: 'folk', x: 214, style: PAN_STANDER, name: '', flip: true },
      { kind: 'folk', x: 228, style: PAN_STANDER, name: '' },
    ];
    audio.music('saltmere');
    w.quiet = true;
    w.say(undefined, `Saltmere. The river spreads out flat and shallow, and the town is mostly sky: pan after white pan, each holding a little of the sea out to dry.`);
    w.wait(1.2);
    w.say(undefined, `Except they aren’t drying. Water lies on every pan, a finger deep, and nothing moves on it.`);
    w.say('BRYN', `That’s not right. That’s not right at all.`, { left: 'bryn', exprL: 'sad', right: 'sera' });
    w.say('BRYN', `Home. Give me a minute with it.`, { left: 'bryn', right: 'sera' });
    w.act(() => {
      w.quiet = false;
    });
    return w;
  }

  /** The people on the pans, the wind-pump, the Brine-House and what is in it. */
  private saltTalk(id: string): void {
    const o = !this.odalysAway;
    switch (id) {
      case 'raker':
        this.say('A SALT-RAKER', `Three weeks the pans have stood like that. Rake it and it closes up behind the rake.`);
        this.say('A SALT-RAKER', `What salt does come up won’t take a name. You press one in at night and by morning it’s smooth.`);
        break;
      case 'pump':
        this.say(undefined, `The wind-pump turns and turns and brings up nothing but more of the same water.`);
        break;
      case 'effie':
        if (this.flags.has('effie')) {
          this.say('EFFIE HARROW', this.saltStage >= 2 ? `Go on, then.` : `Go and check your cake. You’ve still got your coat on.`, { left: 'effie', right: 'bryn' });
          break;
        }
        this.say('EFFIE HARROW', `Bryn? Bryn! Look at you. Salt in your hair and Vell on your boots.`, { left: 'effie', exprL: 'smile', right: 'bryn' });
        this.say('BRYN', `Look at you. You’re enormous.`, { left: 'bryn', exprL: 'smile', right: 'effie' });
        this.say('EFFIE HARROW', `Spring. Isk says spring. She’ll name it out on the pans, the way she named us.`, { left: 'effie', exprL: 'smile', right: 'bryn' });
        this.say('EFFIE HARROW', `If the pans are dry by then.`, { left: 'effie', exprL: 'sad', right: 'bryn' });
        this.say('EFFIE HARROW', `Go and check your cake. You know you want to. You haven’t even taken your coat off.`, { left: 'effie', right: 'bryn' });
        this.act(() => this.flags.add('effie'));
        break;
      case 'isk':
        if (this.flags.has('isk')) {
          this.say('ISK MARROW', `Down to the elders. Go on.`, { left: 'isk', right: 'bryn' });
          break;
        }
        this.say(undefined, `Isk Marrow, the salt-midwife, dips a finger in the standing water and puts it to her tongue, the way she does with a newborn.`);
        this.say('ISK MARROW', `Taste that, Bryn Harrow.`, { left: 'isk', right: 'bryn' });
        this.say('BRYN', `…It’s gone sweet.`, { left: 'bryn', exprL: 'sad', right: 'isk' });
        this.say('ISK MARROW', `The river’s carrying something it can’t hold, and it’s laying it down here to rest. The sea’s coming up the river to meet us.`, { left: 'isk', right: 'bryn' });
        if (o) this.say('ODALYS', `It’s the same up on the Downs. The ash won’t settle.`, { left: 'odalys', right: 'isk' });
        this.say('ISK MARROW', `Go down to the elders. They’ve been restless all week, and they’ll want to see you.`, { left: 'isk', right: 'bryn' });
        this.act(() => this.flags.add('isk'));
        break;
      case 'door':
        if (this.saltStage >= 2) {
          this.say(undefined, `The Brine-House door. Isk has shut it for the night.`);
          break;
        }
        if (!this.flags.has('isk')) {
          this.say('BRYN', `Isk first. She’ll be out on the pans. She always wants to see you before anyone else does.`, { left: 'bryn', right: 'sera' });
          break;
        }
        this.downToTheElders();
        break;
      case 'shelf':
        if (this.flags.has('cake')) {
          this.say(undefined, `Bryn’s salt-cake, on the top shelf now, where it’s driest.`);
          break;
        }
        this.say(undefined, this.flags.has('effie') ? `Bryn goes to the shelf before she takes her coat off, the way Effie said she would.` : `Bryn goes to the shelf before she takes her coat off.`);
        this.say(undefined, `Rows of salt-cakes, each pressed with a name. She finds hers without looking.`);
        this.say('BRYN', `Still there. Still me.`, { left: 'bryn', exprL: 'smile', right: 'sera' });
        this.wait(1.2);
        this.say('BRYN', `It’s damp. It’s never been damp.`, { left: 'bryn', exprL: 'sad', right: 'sera' });
        this.say('LINNET', `Put it higher.`, { left: 'linnet', right: 'bryn' });
        this.say(undefined, `She puts it on the top shelf, and takes her coat off.`);
        this.act(() => this.flags.add('cake'));
        break;
      case 'tank':
        this.say(undefined, `An elder sits in the brine, stiff with salt, her eyelashes white with crystal. Her lips move, very slowly.`);
        this.say('AN ELDER', `…Is it… spring… yet?`);
        this.say('BRYN', `Not yet, Nan Corra. Not yet.`, { left: 'bryn', right: undefined });
        break;
      case 'amos':
        if (this.flags.has('amos:let') || this.flags.has('amos:kept')) {
          this.say(undefined, this.flags.has('amos:let') ? `The deepest tank holds clear water and nothing else.` : `Grandfather Salt sits in the deepest tank with his eyes closed. Next spring, he said.`);
          break;
        }
        if (!this.flags.has('cake')) {
          this.say('BRYN', `My cake first. It’s on the shelf by the steps. Then him.`, { left: 'bryn', right: 'sera' });
          break;
        }
        this.grandfatherSalt();
        break;
      case 'stairs':
        if (!this.flags.has('amos:let') && !this.flags.has('amos:kept')) {
          this.say('BRYN', `Grandad first. He’s at the back. He’s always at the back.`, { left: 'bryn', right: 'sera' });
          break;
        }
        this.upAtDusk();
        break;
    }
  }

  /** Down the Brine-House steps, where the dead are kept in brine. */
  private downToTheElders(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'cellars';
        this.light = 'night';
        this.saltStage = 1;
        this.placeCompany(26, 1);
        // Two of the elders are out of their tanks, walking the aisle.
        this.figures = [
          { kind: 'folk', x: 150, style: ELDER, name: '', flip: true },
          { kind: 'folk', x: 168, style: ELDER, name: '' },
        ];
      };
    });
    this.wait(1.2);
    this.say(undefined, `Down the Brine-House steps it is cool and wet and smells like the sea kept in a jar. The tanks go back in a row, and in each one an elder sits in the brine, salted, keeping.`);
    this.say(undefined, `Two of the tanks are empty. Their elders are out in the aisle, walking very slowly, dripping.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Grandfather Salt: the first who ever asked to go. */
  private grandfatherSalt(): void {
    const o = !this.odalysAway;
    // They stand back from the glass, so he can be seen.
    this.act(() => this.placeCompany(226, 1));
    this.say(undefined, `In the deepest tank sits the oldest of them: Amos Harrow, Bryn’s great-grandfather. Everyone calls him Grandfather Salt. His eyes open.`);
    this.say('GRANDFATHER SALT', `Bryn. Little Bryn. You’ve taken your coat off. You’re stopping, then.`, { left: 'amos', right: 'bryn' });
    this.say('BRYN', `Grandad.`, { left: 'bryn', exprL: 'smile', right: 'amos' });
    this.say('GRANDFATHER SALT', `I have been kept a long time. Long enough to be tired of it. The salt’s going soft on me, love. I can feel it.`, { left: 'amos', right: 'bryn' });
    this.say('GRANDFATHER SALT', `Pour the fresh water over me. Let me go down the river with the rest of it.`, { left: 'amos', right: 'sera' });
    this.wait(1.2);
    this.say('BRYN', `No. We keep. That’s what we do. You’re the one who taught me that.`, { left: 'bryn', exprL: 'sad', right: 'amos' });
    this.say('GRANDFATHER SALT', `I taught you that before the pans stopped drying.`, { left: 'amos', right: 'bryn' });
    this.say('BRYN', `Sera. Don’t.`, { left: 'bryn', exprL: 'sad', right: 'sera' });
    if (o) this.say('ODALYS', `He’s asked, Bryn. You heard him ask.`, { left: 'odalys', right: 'bryn' });
    this.say('LINNET', `There’s a column for kept and a column for dead. (There isn’t a third.)`, { left: 'linnet', right: 'sera' });
    this.queue.push({
      kind: 'choice',
      text: 'Grandfather Salt has asked for the fresh water.',
      options: ['Pour the fresh water', 'Keep him'],
      on: (i) => {
        if (i === 0) this.pourHim();
        else this.keepHim();
        this.act(() => {
          this.figures = [{ kind: 'folk', x: 196, style: ISK, name: '', flip: false }];
        });
        this.say(undefined, `Isk Marrow has come down the steps behind them. She stands a while before she speaks.`);
        this.say('ISK MARROW', `Holding is a kindness until it isn’t. Nobody ever knows the day it changes.`, { left: 'isk', right: 'bryn' });
      },
    });
  }

  private pourHim(): void {
    this.say(undefined, `Sera takes the jug of fresh water from the shelf. Bryn doesn’t stop her. Bryn climbs up and holds his hand while it goes over him.`);
    this.act(() => {
      this.quiet = true;
      this.pouring = 0.001;
      audio.scene('poured');
      audio.music('given');
    });
    this.wait(3.2);
    this.say(undefined, `The salt runs off him like a coat taken off at the door. For a moment he is a man of ninety in a tank of water, smiling at her. Then he is the water.`);
    this.say('BRYN', `…`, { left: 'bryn', exprL: 'sad', right: undefined });
    this.act(() => {
      this.flags.add('amos:let');
      this.quiet = false;
      // (Its last note is left to ring in the water. The pans have nothing to say until the jetty: backInTheBoat.)
    });
  }

  private keepHim(): void {
    this.say(undefined, `Sera puts the jug down. Bryn breathes out.`);
    this.say('GRANDFATHER SALT', `Next spring, then. I’ll ask you again.`, { left: 'amos', right: 'sera' });
    this.say(undefined, `He closes his eyes. The salt on his lashes doesn’t move.`);
    this.act(() => this.flags.add('amos:kept'));
  }

  /** Back up to the pans at dusk, and the jetty, and the boat. */
  private upAtDusk(): void {
    this.act(() => {
      this.quiet = true;
      this.fadeDir = 1;
      this.pending = () => {
        this.street = 'pans';
        this.light = 'dusk';
        this.saltStage = 2;
        this.figures = [];
        this.placeCompany(170, -1);
      };
    });
    this.wait(1.2);
    this.say(undefined, `When they come up it is dusk. The pans hold the whole sky, red, and none of it dries.`);
    this.act(() => {
      this.quiet = false;
    });
  }

  /** Bryn at the jetty: home, or the lamp. */
  private backInTheBoat(): void {
    if (this.flags.has('amos:let')) audio.music('saltmere', { late: 1.5, over: 6 });
    this.say(undefined, this.flags.has('effie') ? `Effie has come down to the jetty, a hand at her back.` : `Bryn’s sister Effie has come down to the jetty, a hand at her back and the baby out in front of her.`);
    this.say('EFFIE HARROW', `Stay. Please. There’s a bed. There’s always a bed.`, { left: 'effie', exprL: 'sad', right: 'bryn' });
    this.wait(1.4);
    this.say(undefined, `Bryn looks at the pans that won’t dry, and at her sister, and back at the pans.`);
    this.say('BRYN', `If the sea’s coming up the river, I’d rather meet it holding the lamp.`, { left: 'bryn', right: 'effie' });
    this.say('EFFIE HARROW', `Then come back for the naming.`, { left: 'effie', exprL: 'smile', right: 'bryn' });
    this.say('BRYN', `Spring.`, { left: 'bryn', exprL: 'smile', right: 'effie' });
    this.say(undefined, `Bryn gets back in the boat. Pell pushes off before anyone can say anything else.`);
    this.act(() => {
      this.done = true;
      this.fadeDir = 1;
      this.pending = () => this.onDone?.();
    });
  }

  /** Between fights, Chapter 10 goes on. */
  private saltAfterFight(): void {
    this.fight = null;
    if (this.saltStage === 0) {
      this.figures = [];
      this.say(undefined, `The pan-standers go back to salt where they fell, two white crusts on the water, each the shape of someone long gone.`);
      this.say('BRYN', `That one’s old Pannet. Stood out there every morning for sixty years. I used to wave.`, { left: 'bryn', exprL: 'sad', right: 'sera' });
    } else if (this.saltStage === 1) {
      this.figures = [];
      this.flags.add('putback');
      this.say(undefined, `They help the two elders back into the brine. They both say thank you, and close their eyes.`);
    } else if (this.saltStage === 2) {
      this.backInTheBoat();
    }
  }

  private saltBeats(): void {
    if (this.busy || this.fadeDir !== 0 || this.fight || this.request) return;
    if (this.saltStage === 0 && !this.flags.has('stood') && this.x + 7 > 196) {
      this.flags.add('stood');
      this.say(undefined, `Out on the far pans, the two shapes that were standing very still start to walk toward the lantern. Salt, in the shapes of people who stood too long.`);
      this.act(() => {
        this.fight = { foes: ['saltwight', 'saltwight'], lead: 'Pan-standers come in off the pans, slow, crusted, the water closing behind them.', level: REGION_LEVEL.saltmere };
      });
    }
    if (this.saltStage === 1 && !this.flags.has('putback') && this.x + 7 > 132) {
      this.flags.add('putback');
      this.say('A BRINED ELDER', `Oh. Excuse me. I seem to have got out. Would you be very kind and put me back?`);
      this.say(undefined, `Something long and pale comes up out of the open tank after her: the lamprey that keeps the elders, and doesn’t like them out.`);
      this.act(() => {
        this.flags.delete('putback');
        this.fight = { foes: ['brined', 'brineeel', 'brined'], lead: 'The elders want to go back. The tank-lamprey wants everyone back, the lantern too.', level: REGION_LEVEL.saltmere };
      });
    }
    if (this.saltStage === 2 && !this.flags.has('crabs') && this.x + 7 < 52) {
      this.flags.add('crabs');
      this.say(undefined, `Crystal-crabs have come up out of the brine onto the jetty, their shells grown out of salt and the names pressed into it.`);
      this.act(() => {
        this.fight = { foes: ['saltcrab', 'saltcrab'], lead: 'Crystal-crabs on the jetty, between the company and the boat.', level: REGION_LEVEL.saltmere };
      });
    }
  }

  private saltHint(): string {
    if (this.saltStage === 0) return !this.flags.has('isk') ? 'Look round the pans. Isk Marrow, the salt-midwife, is out on them.' : 'The Brine-House, at the end of the pans.';
    if (this.saltStage === 1) return !this.flags.has('cake') ? 'Bryn’s salt-cake is on the shelf by the steps.' : !this.flags.has('amos:let') && !this.flags.has('amos:kept') ? 'Grandfather Salt is in the deepest tank.' : 'Back up the steps.';
    return this.flags.has('crabs') ? '' : 'The boat is at the jetty.';
  }

  /** Grandfather Salt's salt running off him as the fresh water goes over: 0 not yet, rising to 1. */
  private pouring = 0;

  /** The White Pans: a big sky, the pans holding water that won't dry, the wind-pump, the Brine-Houses, the jetty. */
  private drawPans(s: Screen, t: number, cam: number): void {
    const night = this.light === 'night';
    // At night the pans hold the stars and the dark, and read the way they do at dusk otherwise.
    const dusk = this.light === 'dusk' || night;
    this.bandSky(s, night ? [[11, INK.ink], [17, INK.panel], [21, INK.slate]] : dusk ? [[8, INK.plum], [13, INK.rose], [17, INK.ember], [21, INK.gold]] : [[9, INK.lilac], [15, INK.frost], [21, INK.bone]]);
    if (night) for (let i = 0; i < 40; i++) {
      const x = Math.floor(hash(i, 23) * 400 - cam * 0.05) % COLS;
      if (x >= 0 && Math.sin(t + i) > -0.3) s.set(x, 4 + Math.floor(hash(i, 29) * 14), hash(i, 31) > 0.85 ? '+' : '.', hash(i, 31) > 0.85 ? INK.bone : INK.dust);
    }
    if (grove.on) {
      for (let y = 21; y < 47; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, night ? INK.slate : dusk ? (y < 26 ? INK.gold : INK.ember) : INK.frost);
      return;
    }
    // The sea, far off, flat as a line, catching the light.
    for (let x = 0; x < COLS; x++) {
      s.set(x, 21, hash(x + Math.floor(cam * 0.1), 21) > 0.85 ? '-' : ' ', night ? INK.dust : dusk ? INK.gold : INK.paper, night ? INK.slate : dusk ? INK.ember : INK.frost);
      s.set(x, 22, ' ', INK.ink, night ? INK.panel : dusk ? INK.plum : INK.lilac);
    }
    // Low far shore, and the Brine-Houses' roofs along it, whitewashed with salt, vents breathing.
    for (const [hx0, w] of [[150, 30], [196, 40]] as Array<[number, number]>) {
      const hx = Math.round(hx0 - cam * 0.5);
      if (hx > COLS || hx < -w) continue;
      for (let y = 16; y <= 22; y++) for (let d = 0; d < w; d++) {
        const x = hx + d;
        if (x < 0 || x >= COLS) continue;
        const roof = y < 19;
        const inset = roof ? 19 - y : 0;
        if (d < inset || d >= w - inset) continue;
        s.set(x, y, roof && d % 4 === 0 ? '/' : ' ', INK.slate, roof ? (dusk ? INK.plum : INK.dust) : d < w / 3 ? (dusk ? INK.rose : INK.paper) : dusk ? INK.dust : INK.bone);
      }
      for (const v of [6, 18]) if (hx + v >= 0 && hx + v < COLS) {
        s.set(hx + v, 15, '#', INK.dust, INK.slate);
        if (Math.sin(t * 1.3 + v) > 0) s.set(hx + v + 1, 13 - Math.floor((t * 2 + v) % 3), '~', INK.bone);
      }
    }
    // The wind-pump: a lattice tower with four sails, always turning.
    const px = 112 - cam;
    if (px > -12 && px < COLS + 12) {
      for (let y = 10; y <= 22; y++) {
        const half = Math.floor((y - 10) / 3);
        for (const d of [-half, half]) if (px + d >= 0 && px + d < COLS) s.set(px + d, y, d < 0 ? '/' : '\\', INK.dust);
        if (y % 3 === 0) for (let d = -half + 1; d < half; d++) if (px + d >= 0 && px + d < COLS) s.set(px + d, y, '-', INK.slate);
      }
      const a0 = t * 1.4;
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k * Math.PI) / 2;
        for (let r = 1; r <= 7; r++) {
          const x = Math.round(px + Math.cos(a) * r * 1.6);
          const y = Math.round(9 + Math.sin(a) * r * 0.8);
          if (x >= 0 && x < COLS && y >= 3) s.set(x, y, r > 3 ? '#' : '+', r > 3 ? (dusk ? INK.rose : INK.paper) : INK.dust);
        }
      }
      if (px >= 0 && px < COLS) s.set(px, 9, 'o', INK.brass);
    }
    // The pans, side-on: flat squares of still water going away to the sea, each a mirror of the sky, with the
    // raised walks between them running toward the horizon. Further off they are thinner, as flat things are.
    const horizon = 22;
    const ground = FEET + 2;
    const rowsAt = [23, 24, 26, 29, 33, 38, 44];
    const sky = night ? [INK.slate, INK.panel, INK.panel, INK.ink] : dusk ? [INK.gold, INK.ember, INK.rose, INK.plum] : [INK.paper, INK.frost, INK.frost, INK.lilac];
    for (let y = 23; y <= ground; y++) {
      const z = (y - horizon) / (ground - horizon);
      const walkRow = rowsAt.includes(y);
      // The walks between pans: thin, pale, raised; across the view in rows, and running away from you in lines
      // that lean in toward the middle of the horizon (a single stroke each, so the water stays the picture).
      const walk = night ? (z > 0.55 ? INK.dust : INK.slate) : dusk ? (z > 0.55 ? INK.bone : INK.rose) : z > 0.55 ? INK.paper : INK.bone;
      const ink = sky[Math.min(3, Math.floor((1 - z) * 4))];
      const prevBx = (-1 - COLS / 2) / Math.max(0.08, z) + COLS / 2 + cam;
      let last = Math.floor(prevBx / 44);
      for (let x = 0; x < COLS; x++) {
        const bx = (x - COLS / 2) / Math.max(0.08, z) + COLS / 2 + cam;
        const lane = Math.floor(bx / 44);
        const crossing = lane !== last;
        last = lane;
        if (walkRow) {
          s.set(x, y, hash(x + cam, y) > 0.8 ? '.' : '-', INK.dust, walk);
          continue;
        }
        if (crossing && z > 0.12) {
          s.set(x, y, x < COLS / 2 ? '/' : '\\', walk, ink);
          continue;
        }
        // Still water a finger deep: the sky upside down in it, a ripple now and then.
        const ripple = Math.sin(bx * 0.3 + t * 0.8 + y * 2) > 0.95;
        s.set(x, y, ripple ? '~' : ' ', night ? INK.dust : dusk ? INK.gold : INK.paper, ink);
      }
    }
    // The near Brine-House at the end of the pans, whitewashed with salt, its door the one they go down by.
    const nx = 286 - cam;
    for (let y = 22; y <= FEET; y++) for (let d = 0; d < 46; d++) {
      const x = nx + d;
      if (x < 0 || x >= COLS) continue;
      const roof = y < 28;
      const inset = roof ? (28 - y) * 2 : 0;
      if (d < inset - 6 || d > 52 - inset) continue;
      const door = d >= 13 && d <= 18 && y >= 35;
      const lit = d < 16;
      s.set(x, y, door ? (d === 13 || d === 18 ? '|' : ' ') : roof && (d + y) % 5 === 0 ? '/' : !roof && hash(x + cam, y) > 0.94 ? '!' : ' ', door ? INK.brass : INK.dust, door ? INK.panel : roof ? (dusk ? INK.plum : INK.slate) : lit ? (dusk ? INK.rose : INK.paper) : dusk ? INK.dust : INK.bone);
    }
    // Salt heaps along the walks, white cones.
    for (const hx0 of [40, 92, 172, 262]) {
      const hx = hx0 - cam;
      for (let r = 0; r < 4; r++) for (let d = -r; d <= r; d++) if (hx + d >= 0 && hx + d < COLS) s.set(hx + d, FEET - 3 + r, r === 0 ? '^' : ' ', INK.paper, d < 0 ? INK.paper : INK.bone);
    }
    // The jetty, and the boat they came in, bobbing.
    const jx = 0 - cam;
    for (let x = Math.max(0, jx); x < jx + 24 && x < COLS; x++) s.set(x, FEET + 1, x % 3 === 0 ? '|' : '=', INK.brass, INK.panel);
    // The boat they came in on, tied to the jetty, rising and settling: a clinker hull and a stub mast.
    const bob = Math.round(Math.sin(t * 1.5) * 0.6);
    for (let r = 0; r < 3; r++) for (let d = r; d < 18 - r; d++) {
      const x = jx + 3 + d;
      if (x < 0 || x >= COLS) continue;
      s.set(x, FEET - 2 + r + bob, r === 0 ? '=' : ' ', INK.gold, r === 0 ? INK.brass : r === 1 ? INK.ember : INK.plum);
    }
    for (let y = FEET - 11; y < FEET - 2; y++) if (jx + 11 >= 0 && jx + 11 < COLS) s.set(jx + 11, y + bob, '|', INK.brass);
    for (let y = FEET - 10; y < FEET - 4; y++) if (jx + 12 >= 0 && jx + 12 < COLS) s.set(jx + 12, y + bob, ')', dusk ? INK.rose : INK.bone);
  }

  /** The Brine-House cellar: a vault, the shelf of salt-cakes, the tanks with the elders in them, lantern-lit. */
  private drawCellars(s: Screen, t: number, cam: number): void {
    if (grove.on) {
      for (let y = 3; y < 47; y++) for (let x = 0; x < COLS; x++) s.set(x, y, ' ', INK.ink, INK.ink);
      // Only who sits in the tanks: further back than anyone walks, so higher up the page and nearer its middle.
      // (Nobody is in two places: while the two who got out stand on the floor, theirs are empty.)
      const out = this.saltStage === 1 && (!this.flags.has('putback') || this.figures.some((f) => f.style === ELDER)) ? [148, 182] : [];
      for (const [tx, wide] of TANKS) {
        const big = wide > 16;
        if (out.includes(tx) || (big && (grove.amosGone || this.pouring > 1.3))) continue;
        const x = 80 + (tx + wide / 2 - cam - 80) * (14 / 16.05) - 6;
        if (x > -14 && x < COLS) drawFolk(s, x, FEET - FOLK_H - 1.54, t * 0.2, big ? GRANDFATHER : ELDER, false, '');
      }
      if (this.pouring > 0 && this.pouring < 2.2) this.pouring += this.drawDt * 0.45;
      return;
    }
    // Vault and walls, salt crusted white down the stone where it weeps.
    for (let y = 3; y <= FEET + 2; y++) for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const arch = y < 9 && Math.abs(((wx % 38) - 19)) < 19 - (9 - y) * 2.4;
      const crust = y > 9 && hash(wx, Math.floor(y / 3)) > 0.93;
      s.set(x, y, crust ? '!' : ' ', INK.dust, arch ? INK.panel : y < 9 ? INK.ink : INK.panel);
    }
    for (let x = 0; x < COLS; x++) if ((x + cam) % 38 === 0) for (let y = 3; y < FEET; y++) s.set(x, y, '|', INK.slate, INK.ink);
    // The floor: wet stone, the tanks' light lying on it.
    for (let x = 0; x < COLS; x++) for (let y = FEET + 1; y <= FEET + 2; y++) s.set(x, y, hash(x + cam, y) > 0.86 ? '~' : ' ', INK.teal, INK.slate);
    // The shelf of salt-cakes by the steps: three rows, a name pressed into each.
    const sx = 30 - cam;
    for (const [row, y] of [[0, 20], [1, 26], [2, 32]] as Array<[number, number]>) {
      for (let d = -1; d < 22; d++) if (sx + d >= 0 && sx + d < COLS) s.set(sx + d, y + 3, '=', INK.brass, INK.panel);
      for (let k = 0; k < 6; k++) {
        const cx = sx + k * 4;
        const bryns = row === 0 && k === 2;
        if (bryns && !this.flags.has('cake')) continue;
        for (let d = 0; d < 3; d++) for (let e = 0; e < 2; e++) if (cx + d >= 0 && cx + d < COLS) s.set(cx + d, y + 1 + e, e === 0 && d === 1 ? toScript('abcdefgh'[(k + row) % 8]) : ' ', INK.dust, bryns ? INK.paper : INK.bone);
      }
    }
    // Bryn's, before she has it in her hands: on the middle shelf, sweating.
    if (!this.flags.has('cake')) {
      for (let d = 0; d < 3; d++) for (let e = 0; e < 2; e++) if (sx + 8 + d >= 0 && sx + 8 + d < COLS) s.set(sx + 8 + d, 27 + e, e === 1 && Math.sin(t * 3 + d) > 0.6 ? "'" : ' ', INK.frost, INK.bone);
    }
    // The tanks: brass-banded, glass, brine to the brim, an elder sitting in each.
    const out = this.saltStage === 1 && !this.flags.has('putback') ? [148, 182] : [];
    const tanks = [80, 114, 148, 182, 216];
    for (const tx0 of [...tanks, 254]) {
      const big = tx0 === 254;
      const tw = big ? 20 : 16;
      const tx = tx0 - cam;
      if (tx > COLS || tx < -tw) continue;
      const top = FEET - (big ? 26 : 22);
      const gone = big && this.flags.has('amos:let');
      for (let y = top; y <= FEET; y++) for (let d = 0; d < tw; d++) {
        const x = tx + d;
        if (x < 0 || x >= COLS) continue;
        const band = y === top || y === FEET || y === top + 1;
        const edge = d === 0 || d === tw - 1;
        if (band || edge) {
          s.set(x, y, band ? '=' : '|', INK.gold, INK.brass);
          continue;
        }
        const surface = y === top + 2;
        const clearing = big && this.pouring > 0 ? Math.min(1, this.pouring) : 0;
        const water = gone || clearing > (FEET - y) / (FEET - top) ? INK.frost : INK.teal;
        s.set(x, y, surface ? '~' : d === 2 && (y + Math.floor(t * 3)) % 4 === 0 ? "'" : ' ', INK.frost, water);
      }
      // Who sits in it. As the fresh water goes over Grandfather Salt, the salt comes off him and rises, and then
      // there is only the water.
      const pouringOff = big && this.pouring > 1.3;
      if (!out.includes(tx0) && !gone && !pouringOff) drawFolk(s, tx + Math.floor(tw / 2) - 6, FEET - FOLK_H, t * 0.2, big ? GRANDFATHER : ELDER, false, '');
      if (big && this.pouring > 0 && !gone) {
        const n = Math.round(30 * Math.min(1, this.pouring) * (this.pouring > 1.6 ? Math.max(0, 2.2 - this.pouring) / 0.6 : 1));
        for (let i = 0; i < n; i++) {
          const px = tx + 3 + Math.floor(hash(i, 91) * (tw - 6));
          const py = FEET - 2 - Math.floor(((t * (4 + hash(i, 92) * 5) + hash(i, 93) * 30) % (FEET - top - 4)));
          if (px >= 0 && px < COLS) s.set(px, py, i % 4 === 0 ? '*' : i % 3 ? '.' : "'", i % 2 ? INK.paper : INK.bone);
        }
      }
      // A slow bubble.
      const by = FEET - Math.floor((t * 3 + tx0) % (FEET - top - 3));
      if (tx + 5 >= 0 && tx + 5 < COLS && !gone) s.set(tx + 5, by, 'o', INK.paper);
    }
    if (this.pouring > 0 && this.pouring < 2.2) this.pouring += this.drawDt * 0.45;
  }

  // ------------------------------------------------------------------ drawing

  /** How things stand on the places of the sea, for the lit look, which builds them (lit/sea.ts). */
  private seaStands(): void {
    sea.on = isSea(this.street);
    if (!sea.on) return;
    const f = this.flags;
    sea.ferry = f.has('ferry');
    sea.taken1 = f.has('shard:1');
    sea.taken2 = f.has('shard:2');
    sea.fitted = f.has('fitted');
    sea.ringing = f.has('shards:done');
    sea.seed = this.street === 'kilnisle' ? f.has('seed:kiln') : f.has('seed:shoal');
    sea.up = this.street === 'kilnisle' && this.kilnUp;
    sea.out = this.street === 'kilnisle' && this.kilnOut;
    sea.hesk = this.heskStone;
    sea.own = !this.odalysAway && this.heskStone !== 'asked';
    sea.coil = this.heskStone === 'taken';
    sea.left = this.releaseT >= 0;
    sea.humps = f.has('ink:kinDone') && !f.has('ink:lev');
    sea.great = f.has('ink:lev') && !this.fight && !this.laidDown;
    sea.lain = f.has('first:done');
    sea.kept = f.has('eg:lev') && !this.fight && !this.laidDown;
    sea.over = this.aetherOver;
    sea.vell = this.street === 'edge' && f.has('eg:held') && this.light === 'night';
    sea.lamp = f.has('eg:lamp');
  }
  /** The great thing of this chapter has been fought, and is gone; the aether has come up over everything (Release). */
  private laidDown = false;
  private aetherOver = false;

  /**
   * The place itself behind a fight in it (an Old Place's): the street as it stands where the company was stopped,
   * raised so its ground meets the battle's. The fight is here, not in some country like it.
   */
  backdrop(s: Screen, t: number): void {
    const st = STREETS[this.street];
    land.on = false;
    grove.on = false;
    sea.on = false;
    town.on = false;
    // The foes come from the left of where the company stands: the camera sits a little behind them.
    const cam = Math.max(0, Math.min(st.width - COLS, Math.round(this.x - 70)));
    s.fill(0, 0, COLS, ROWS, INK.ink);
    if (this.street === 'parish') this.drawParish(s, t, cam);
    else if (this.street === 'ring') this.drawRing(s, t, cam);
    else if (this.street === 'pans') this.drawPans(s, t, cam);
    else if (this.street === 'still') this.drawStill(s, t, cam);
    else if (this.street === 'nave' || this.street === 'undercroft' || this.street === 'loft') this.drawChoir(s, t, cam);
    else if (this.street === 'inksea') this.drawInkSea(s, t, cam);
    else if (this.street === 'deep') this.drawDeep(s, t, cam);
    else if (this.street === 'edge') this.drawEdge(s, t, cam);
    else if (this.street === 'delta') this.drawDelta(s, t, cam);
    else if (this.street === 'cellars') this.drawCellars(s, t, cam);
    else if (this.street === 'orchard') this.drawOrchard(s, t, cam);
    else if (this.street === 'motherpane') this.drawMotherPane(s, t, cam);
    else if (this.street === 'canal') this.drawCanal(s, t, cam);
    else if (this.street === 'registry') this.drawRegistry(s, t, cam);
    else if (this.street === 'stacks') this.drawStacks(s, t, cam);
    else if (this.street === 'lanternroom') this.drawLanternRoom(s, t, cam);
    else if (this.street === 'belltown') this.drawBelltown(s, t, cam);
    else if (this.street === 'evertower') this.drawEvertower(s, t, cam);
    else if (this.street === 'shoal' || this.street === 'shards') this.drawShoal(s, t, cam);
    else if (this.street === 'kilnisle') {
      this.behindFight = true;
      this.drawKilnIsle(s, t, cam);
      this.behindFight = false;
    } else this.drawStreet(s, t, st, cam);
    if (this.mode === 'bell' && this.bellStage >= 40) {
      this.behindFight = true;
      if (this.bellStage >= 50) this.drawReef(s, t, cam);
      else this.drawDrowned(s, t, cam);
      this.behindFight = false;
    }
    const dy = FEET - BATTLE_FEET;
    for (let r = 0; r < ROWS - dy; r++) {
      const to = r * COLS;
      const from = (r + dy) * COLS;
      s.g.copyWithin(to, from, from + COLS);
      s.fg.copyWithin(to, from, from + COLS);
      s.bg.copyWithin(to, from, from + COLS);
    }
  }

  draw(s: Screen, t: number): void {
    this.drawDt = Math.min(0.1, Math.max(0, t - this.lastDrawT));
    this.lastDrawT = t;
    reader.x = this.x + 7;
    reader.t = t;
    s.fill(0, 0, COLS, ROWS, INK.ink);
    const st = STREETS[this.street];
    let exact = Math.max(0, Math.min(st.width - COLS, this.x + 7 - 76));
    let cam = this.street === 'court' ? 0 : Math.max(0, Math.min(st.width - COLS, Math.round(this.x + 7 - 76)));
    if (this.intro > 0) {
      // The opening: drift in from the far end of the Row.
      const k = Math.min(1, this.intro / 4.6);
      const e = k * k * (3 - 2 * k);
      exact = (st.width - COLS) * (1 - e) + exact * e;
      cam = Math.round((st.width - COLS) * (1 - e) + cam * e);
    }

    this.camAt = cam;
    weather.climate(CLIMATE[this.street === 'court' ? 'court' : this.running ? 'run' : this.light === 'dawn' && this.street === 'steps' ? 'dawn' : this.street], this.snapWeather);
    this.snapWeather = false;
    // The country streets are built (lit/land.ts): their painters only paint them the sky.
    this.setGrove();
    land.on = isLand(this.street);
    land.past = this.past;
    land.hall = this.flags.has('hall:salt') ? 'salt' : this.flags.has('hall:seed') ? 'seed' : '';
    this.seaStands();
    land.more = this.street === 'moor' ? this.downsStage >= 5 : this.street === 'reedways' && this.light === 'night' && this.reedStage >= 2;
    land.near = Math.abs(this.x + 7 - (this.street === 'ring' ? 263 : 266)) < (this.street === 'ring' ? 30 : 24);
    // Anyone the painter puts in the scenery itself waits until the street is handed over, and gets a body.
    early.start(true);
    // Quire and the bell towns are built (lit/quire.ts).
    town.on = isTown(this.street);
    town.drowned = this.mode === 'bell' && this.bellStage >= 40 && (this.street === 'registry' || this.street === 'stacks');
    town.desks = this.quireStage < 11;
    town.ring = this.flags.has('ring');
    town.linnet = this.street === 'stacks' && town.drowned && this.figures.some((f) => f.id === 'linnet');
    town.peal = this.peal;
    town.book = 0;
    if (this.street === 'court') this.drawCourt(s, t);
    else if (this.street === 'tower') this.drawTower(s, t, cam);
    else if (this.street === 'reedways') this.drawReedways(s, t, cam);
    else if (this.street === 'tollhouse') this.drawTollhouse(s, t, cam);
    else if (this.street === 'kilnhold') this.drawKilnhold(s, t, cam);
    else if (this.street === 'moor') this.drawMoor(s, t, cam);
    else if (this.street === 'parish') this.drawParish(s, t, cam);
    else if (this.street === 'ring') this.drawRing(s, t, cam);
    else if (this.street === 'pans') this.drawPans(s, t, cam);
    else if (this.street === 'still') this.drawStill(s, t, cam);
    else if (this.street === 'nave' || this.street === 'undercroft' || this.street === 'loft') this.drawChoir(s, t, cam);
    else if (this.street === 'inksea') this.drawInkSea(s, t, cam);
    else if (this.street === 'deep') this.drawDeep(s, t, cam);
    else if (this.street === 'edge') this.drawEdge(s, t, cam);
    else if (this.street === 'delta') this.drawDelta(s, t, cam);
    else if (this.street === 'cellars') this.drawCellars(s, t, cam);
    else if (this.street === 'orchard') this.drawOrchard(s, t, cam);
    else if (this.street === 'motherpane') this.drawMotherPane(s, t, cam);
    else if (this.street === 'canal') this.drawCanal(s, t, cam);
    else if (this.street === 'registry') this.drawRegistry(s, t, cam);
    else if (this.street === 'stacks') this.drawStacks(s, t, cam);
    else if (this.street === 'lanternroom') this.drawLanternRoom(s, t, cam);
    else if (this.street === 'belltown') this.drawBelltown(s, t, cam);
    else if (this.street === 'evertower') this.drawEvertower(s, t, cam);
    else if (this.street === 'shoal' || this.street === 'shards') this.drawShoal(s, t, cam);
    else if (this.street === 'kilnisle') this.drawKilnIsle(s, t, cam);
    else this.drawStreet(s, t, st, cam);
    if (this.mode === 'bell' && this.bellStage >= 10 && this.street === 'evertower') this.drawBreaking(s, t, cam);
    if (this.mode === 'bell' && this.bellStage >= 70 && this.bellStage < 80) this.drawClear(s, t, cam);
    else if (this.mode === 'bell' && this.bellStage >= 50) this.drawReef(s, t, cam);
    else if (this.mode === 'bell' && this.bellStage >= 40) this.drawDrowned(s, t, cam);
    openSky.settle(s);
    if (this.street !== 'court') weather.drawFogBack(s, 12, FEET + 2, cam);
    // The lit look takes the street from here: it is drawn, and nobody is on it yet.
    // (The Court, the boat, the water and the face are rooms built whole: rooms.ts. The Flood is the country itself.)
    const room = this.roomNow(t);
    // (What the tall insides need to know to be built as they are now: insides.ts.)
    const overlook = this.street === 'tower' && this.viewT > 0.8;
    inside.running = this.clockRuns;
    inside.face = this.mode === 'tower' && this.towerStage < 4;
    inside.hands = this.towerStage >= 3;
    inside.caged = this.street === 'lanternroom' && this.quireStage >= 5 && this.quireStage < 10;
    inside.split = this.split;
    inside.wreck = this.mode === 'bell' && this.bellStage >= 10 && this.flags.has('concordance');
    inside.releasing = this.flags.has('ch2:releasing');
    inside.echoed = this.flags.has('ch2:echo');
    inside.dark = this.unsung > 0.2;
    if (this.flood < 0) litStage.begin(s, { cam: room || overlook ? 0 : cam, exact: room || overlook ? 0 : exact, cells: st.width, street: room || (overlook ? 'topview' : this.street), light: this.running ? 'night' : land.on && this.street === 'ring' ? (this.past ? 'night' : 'dusk') : this.light, flame: this.lantern ? 0.75 : 0 });
    early.release();
    if (litStage.used && this.street === 'tower' && !overlook) litStage.flood = 108;
    if (this.street === 'court') this.drawCourtPeople(s, t);

    // People, back to front: the people of the street, the followers, then Sera.
    for (const n of st.npcs) {
      if (!this.npcHere(n)) continue;
      const sx = n.x - cam;
      if (sx < -16 || sx > COLS) continue;
      if (n.hero) drawHero(s, n.hero, sx, heroTop(n.hero), t, 'idle', 0, { flip: false });
      else if (n.style) {
        const style = n.id === 'dace' && this.running ? { ...n.style, smooth: 'mouth' as const, prop: 'none' as const } : n.style;
        drawFolk(s, sx, FEET - FOLK_H, t, style, false, n.name.replace(/^(THE|A|AN|MOTHER) /, ''));
        if (n.id === 'dace' && this.running && Math.sin(this.bubbleT * 2.2) > -0.2) this.bubble(s, sx + 3, FEET - FOLK_H - 3, 'Sera, run.');
      }
    }
    if (this.mode === 'leave' && this.nightT <= 0) this.drawLeave(s, cam, t);
    if (this.mode === 'fare') this.drawFare(s, cam, t);
    if (this.mode === 'scene' || this.mode === 'reed' || this.mode === 'downs' || this.mode === 'old' || this.mode === 'salt' || this.mode === 'glass' || this.mode === 'quire' || this.mode === 'bell') this.drawFigures(s, cam, t);
    // In a testimony the company isn't there: it is someone else's memory.
    if (!(this.street === 'court' && this.courtStage > 0) && !this.past && !this.alone) {
      for (const f of this.followers) this.drawWalker(s, f.key, f.w.x - cam, f.w.facing, t, true);
    }
    if (this.past) {
      // nobody
    } else if (this.fallen) drawHero(s, 'sera', Math.round(this.x - cam), FEET - 18, t, 'fallen');
    else if (this.lead !== 'sera') this.drawWalker(s, this.lead, this.x - cam, this.facing, t, true);
    else {
      drawHero(s, 'sera', this.x - cam, FEET - 18, t, this.moving ? 'walk' : 'idle', this.thin * 4.6, { flip: this.facing > 0, lantern: this.lantern });
    }

    if (this.mode === 'bell' && this.bellStage >= 70 && this.bellStage < 80) this.drawClearFront(s, t, cam);
    if (this.running && this.street !== 'court') this.drawDark(s, cam, t);
    if (this.mode === 'wake') this.drawWake(s, cam, t);
    if (this.mode === 'tower') this.drawTowerFront(s, cam, t);
    if (litStage.used && room && room !== 'court') {
      // Nobody from the street is in these but whoever is put there now.
      s.clearField(3, 47);
      litStage.actors.length = 0;
      if (room === 'boat') this.litBoat(s, t);
      else if (room === 'under') this.litUnder(s, t);
    } else if (this.mode === 'leave' && this.nightT > 0) this.drawNight(s, t);
    litStage.end();
    if (this.chat) {
      const f = this.followers.find((ff) => ff.key === this.chat!.key);
      if (f) {
        const text = this.chat.text;
        const w = Math.min(46, text.length);
        const lines = s.wrap(text, w);
        const bx = Math.max(1, Math.min(COLS - w - 3, Math.round(f.w.x - cam + 7 - w / 2)));
        const by = FEET - 21 - lines.length;
        s.fill(bx, by, w + 2, lines.length, INK.bone);
        let left = (this.chat.age - BEAT) * 44;
        lines.forEach((ln, i) => {
          s.sweep(bx + 1, by + i, ln, Math.max(0, left), INK.ink, INK.brass);
          left -= ln.length;
        });
        s.set(bx + Math.floor(w / 2), by + lines.length, 'v', INK.bone);
        // It goes as it came to be there: into the dark of the street.
        const gone = Math.round(255 * Math.max(0, 1 - this.chat.life / 0.35));
        if (gone) for (let y = by; y < by + lines.length; y++) s.shade.fill(gone, y * COLS + bx, y * COLS + bx + w + 2);
      }
    }
    if (this.street !== 'court' && this.nightT <= 0 && !litStage.used) weather.drawFront(s, 3, FEET + 2, [FEET, FEET + 1], false);
    // The drowned Stacks' water, over everyone's legs; Sera thinning in the case. Last, so nothing draws over them.
    if ((this.street === 'stacks' && this.light === 'night') || (this.mode === 'bell' && this.bellStage >= 40 && (this.street === 'registry' || this.street === 'orchard' || this.street === 'motherpane'))) this.drawFlood(s, cam, t);
    if (this.mode === 'bell' && this.bellStage >= 70 && this.bellStage < 80 && this.street === 'pans' && !this.flags.has('cl:out')) this.drawFlood(s, cam, t, 266, true);
    if (this.thin > 0 && !litStage.used && this.lead === 'sera' && !this.past) this.drawThin(s, Math.round(this.x - cam), t);

    // The close-up of the first unmade face.
    if (litStage.used) {
      // Into the face and out of it through the dark.
      const k = Math.max(1 - Math.abs(this.closeK * 2 - 1), room === 'boat' ? this.dipK : 0);
      if (k > 0) for (let y = 3; y < 47; y++) for (let x = 0; x < COLS; x++) darken(s, x, y, k * 1.15);
    } 

    // The name, falling across the floor in light.
    if (this.nameT > 0 && this.nameT < 4.0 && !(litStage.used && this.street === 'court')) {
      paintWordmark(fine, 'SERA', 2 * 69, 4 * 33, t * 3);
      fine.resolve(s, -1);
    }

    if (this.breakT >= 0 || this.flood >= 0 || this.sink >= 0) this.drawBreakingScreens(s, t);

    this.drawFrame(s, t);
    this.drawHeader(s, st);
    this.drawBox(s, t);
    // While the city's name is up there is nothing to read: the page under the street comes in after it.
    const away = this.intro > 0 ? Math.min(1, (5.4 - this.intro) / 0.5) : 0;
    if (away > 0) for (let y = 47; y < ROWS; y++) for (let x = 0; x < COLS; x++) darken(s, x, y, away);

    if (this.fade > 0) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          darken(s, x, y, this.fade);
        }
      }
    }
  }

  /** Chapter 5: the inside of the Clock Tower, side-on. The gearworks in the river, the escapement, the bell loft. */
  private drawTower(s: Screen, t: number, cam: number): void {
    const h = (a: number, b: number): number => {
      const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    const put = (x: number, y: number, ch: string, fg: number, bg?: number): void => {
      if (x >= 0 && x < COLS && y >= 3 && y < 47) s.set(x, y, ch, fg, bg);
    };
    // Stone walls: courses of block, the mortar a shade lighter than the dark.
    for (let y = 3; y < 47; y++) {
      for (let x = 0; x < COLS; x++) {
        const wx = x + cam;
        const course = Math.floor(y / 3);
        const joint = y % 3 === 0 || (wx + course * 5) % 11 === 0;
        if (joint) put(x, y, h(wx, y) > 0.5 ? '.' : '_', INK.panel);
        else if (h(wx, y) > 0.985) put(x, y, ',', INK.panel);
      }
    }
    // The floors above, seen from below: a beam every floor, posts between them.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      put(x, 6, '=', INK.slate);
      if (wx % 55 < 2) for (let y = 7; y < FEET + 1; y++) put(x, y, wx % 55 === 0 ? '|' : '#', INK.slate);
    }
    // The stair that climbs the whole height of the tower, flight by flight in the back.
    for (let wx = 0; wx < 330; wx++) {
      const x = wx - cam;
      const local = wx % 110;
      const y = FEET - 2 - Math.round(local * 0.32);
      if (local < 4 || y < 8) continue;
      put(x, y, '/', INK.dust);
      put(x + 1, y, '_', INK.panel);
    }
    const wheel = (cx: number, cy: number, r: number, a0: number, ink: number, teeth: number): void => {
      const x0 = cx - cam;
      if (x0 + r * 2 + 3 < 0 || x0 - r * 2 - 3 > COLS) return;
      // Cells are about twice as tall as they are wide, so the wheel is drawn twice as wide.
      for (let k = 0; k < 96; k++) {
        const a = (k / 96) * Math.PI * 2;
        put(Math.round(x0 + Math.cos(a) * r * 2), Math.round(cy + Math.sin(a) * r), 'o', ink);
      }
      for (let k = 0; k < teeth; k++) {
        const a = a0 + (k / teeth) * Math.PI * 2;
        put(Math.round(x0 + Math.cos(a) * (r + 1.2) * 2), Math.round(cy + Math.sin(a) * (r + 1.2)), '+', ink);
      }
      for (let k = 0; k < 4; k++) {
        const a = a0 + (k / 4) * Math.PI;
        const ch = Math.abs(Math.cos(a)) > 0.8 ? '-' : Math.abs(Math.sin(a)) > 0.8 ? '|' : Math.cos(a) * Math.sin(a) > 0 ? '\\' : '/';
        for (let j = -r + 1; j < r; j++) put(Math.round(x0 + Math.cos(a) * j * 2), Math.round(cy + Math.sin(a) * j), ch, INK.slate);
      }
      put(x0, cy, 'O', INK.brass);
    };
    const turn = this.clockRuns ? t * 0.35 : 0.2;
    // The gearworks: two wheels half sunk in the river.
    wheel(34, 26, 10, turn, INK.dust, 16);
    wheel(84, 31, 6, -turn * 1.6 + 0.3, INK.slate, 10);
    // The escapement: its wheel, the anchor over it, and the long pendulum, stopped.
    wheel(170, 20, 8, this.clockRuns ? Math.floor(t * 2) * 0.26 : 0.1, INK.dust, 15);
    const ax = 170 - cam;
    for (let k = -8; k <= 8; k++) put(ax + k, 9 + Math.round(Math.abs(k) * 0.35), k === 0 ? '^' : '-', INK.brass);
    const swing = this.clockRuns ? Math.sin(t * 1.6) * 0.18 : 0;
    const px = 140;
    for (let y = 7; y < 36; y++) put(Math.round(px - cam + swing * (y - 7) * 2), y, '|', INK.slate);
    const bx = Math.round(px - cam + swing * 29 * 2);
    for (let dy = -2; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (dx * dx / 9 + dy * dy / 4 <= 1) put(bx + dx, 37 + dy, dy === 0 && dx === 0 ? 'O' : '#', INK.brass);
    // The bell loft: louvres open on the night, slats across them.
    for (const lx of [230, 306]) {
      for (let y = 9; y < 32; y++) {
        for (let dx = 0; dx < 18; dx++) {
          const x = lx + dx - cam;
          const sky = h(lx + dx, y) > 0.97 ? '.' : ' ';
          put(x, y, (y + dx) % 4 === 0 ? '/' : sky, (y + dx) % 4 === 0 ? INK.slate : INK.dust, INK.panel);
        }
      }
    }
    // The great bell, and the clock face set into what is welded to it.
    const cx = 284 - cam;
    for (let y = 8; y < 36; y++) put(cx, y, y < 12 ? '|' : ' ', INK.slate);
    for (let y = 12; y < 36; y++) {
      const half = Math.round(3 + (y - 12) * 0.55 + (y > 31 ? (y - 31) * 1.6 : 0));
      for (let dx = -half; dx <= half; dx++) {
        const edge = Math.abs(dx) === half || y === 35;
        put(cx + dx, y, edge ? (y === 35 ? '=' : '#') : bayerAt(cx + dx, y) < 0.35 ? ':' : ' ', edge ? INK.brass : INK.dust, edge ? undefined : INK.ink);
      }
    }
    if (this.towerStage < 4) {
      // The face: a ring, and two hands stopped at nothing.
      for (let k = 0; k < 40; k++) {
        const a = (k / 40) * Math.PI * 2;
        put(Math.round(cx + Math.cos(a) * 8), Math.round(23 + Math.sin(a) * 4), 'o', INK.bone);
      }
      const hands = this.towerStage >= 3 ? t * 0.8 : -Math.PI / 2;
      for (let j = 1; j < 4; j++) put(Math.round(cx + Math.cos(hands) * j * 2), Math.round(23 + Math.sin(hands) * j), '*', INK.gold);
      for (let j = 1; j < 3; j++) put(Math.round(cx + j * 2 * Math.cos(-Math.PI / 2 + 0.9)), Math.round(23 + j * Math.sin(-Math.PI / 2 + 0.9)), '*', INK.gold);
    }
    // The floor: under water at the bottom, boards above it.
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      if (towerFloor(wx) > 0) {
        put(x, FEET + 1, '=', INK.dust);
        put(x, FEET + 2, wx % 6 === 0 ? '|' : '-', INK.slate);
      } else {
        for (let y = FEET - 3; y <= FEET + 2; y++) {
          const w = Math.sin(wx * 0.4 + t * 2 + y) > 0.3;
          if (y === FEET - 3 && !w) continue;
          put(x, y, w ? '~' : '-', y === FEET - 3 ? INK.frost : INK.slate, y === FEET - 3 ? undefined : INK.ink);
        }
      }
    }
  }

  /** Over the tower's people: the Sentries waiting over their shadows, the lantern's circle, and the view. */
  private drawTowerFront(s: Screen, cam: number, t: number): void {
    // The bells that hang over the water and the wheel, before they are fought.
    const waiting: Array<[number, number, number]> = [];
    if (this.towerStage < 1) waiting.push([88, 0, 0], [104, 0, 1]);
    if (this.towerStage >= 1 && this.towerStage < 2) waiting.push([196, 1, 0]);
    for (const [wx, floor, k] of waiting) {
      const x = wx - cam;
      if (x < -20 || x > COLS) continue;
      const bob = Math.round(Math.sin(t * 1.4 + k * 2) * 1.2);
      drawFoe(s, 'sentry', x, FEET - 24 + bob - (floor ? 2 : 0), t, 'idle');
    }
    // The lantern's circle, wider than on the Row: the tower is narrow, and the light comes back off the stone.
    if (this.viewT <= 0) {
      const sx = this.x - cam + 7;
      for (let y = 3; y < 47; y++) {
        for (let x = 0; x < COLS; x++) {
          const wx = x + cam;
          // The night comes in through the louvres; the lantern isn't needed there.
          if ((wx >= 230 && wx < 248) || (wx >= 306 && wx < 324)) if (y >= 9 && y < 32) continue;
          const d = Math.sqrt(((x - sx) / 1.6) ** 2 + ((y - (FEET - 10)) * 1.1) ** 2);
          // (Over the lit scene the lantern has a real reach of its own; this only lets the corners go.)
          darken(s, x, y, litStage.used ? Math.min(0.4, (d - 40) / 60) : (d - 26) / 16);
        }
      }
    }
    if (this.viewT > 0 && litStage.used) {
      // Lit: the loft goes dark, and the view comes up in its place (lit/topview.ts), with nobody in the way of it.
      const k = this.viewT < 0.8 ? this.viewT / 0.8 : 1 - (this.viewT - 0.8) / 0.9;
      if (this.viewT > 0.8) litStage.actors.length = 0;
      for (let y = 3; y < 47; y++) for (let x = 0; x < COLS; x++) darken(s, x, y, k);
    } else if (this.viewT > 0) this.drawView(s, t);
  }

  /** From the top of the Clock Tower: Vell nearly all dark, forty-one streets lit, the Downs red on the edge of the sky. */
  private drawView(s: Screen, t: number): void {
    const k = Math.min(1, this.viewT / 1.6);
    const h = (a: number, b: number): number => {
      const v = Math.sin(a * 91.7 + b * 47.3) * 24634.6345;
      return v - Math.floor(v);
    };
    const riverAt = (y: number): number => 132 - (y - 19) * 3.4 + Math.sin(y * 0.45) * 5;
    for (let y = 3; y < 47; y++) {
      for (let x = 0; x < COLS; x++) {
        if (bayerAt(x, y) >= k) continue;
        let ch = ' ';
        let fg: number = INK.panel;
        let bg: number = INK.ink;
        if (y < 19) {
          // The sky, with a few stars, and the Downs burning red along its edge far downriver.
          if (h(x, y) > 0.985) {
            ch = '.';
            fg = INK.dust;
          }
          const glow = x > 104 ? Math.max(0, 1 - Math.hypot((x - 138) / 30, (y - 19) / 7)) : 0;
          if (glow > 0 && bayerAt(x + 3, y) < glow) {
            bg = glow > 0.55 ? INK.ember : INK.plum;
            ch = y === 18 && h(x, 3) > 0.7 ? '^' : ch;
            fg = INK.rose;
          } else if (y > 15 && bayerAt(x, y) < (y - 15) / 8) bg = INK.panel;
        } else {
          const rx = riverAt(y);
          const half = 1 + (y - 19) * 0.22;
          if (Math.abs(x - rx) <= half) {
            ch = (x + y + Math.floor(t * 2)) % 5 === 0 ? '~' : '-';
            fg = INK.slate;
            bg = INK.panel;
          } else {
            // Roofs: the dark city, blocks of houses going on and on.
            const block = h(Math.floor(x / 4), Math.floor(y / 2));
            ch = block > 0.55 ? (y % 2 ? '#' : '^') : block > 0.3 ? ':' : ' ';
            fg = INK.panel;
          }
        }
        const i = y * COLS + x;
        s.g[i] = 0;
        s.set(x, y, ch, fg, bg);
      }
    }
    if (k < 1) return;
    // The forty-one streets still lit: short lines of light, most of them near the three the company saved.
    let n = 0;
    for (let j = 0; n < 41 && j < 400; j++) {
      const y = 20 + Math.floor(h(j, 1) * 26);
      const x = Math.floor(h(j, 2) * 150) + 4;
      if (Math.abs(x - riverAt(y)) < 4 + (y - 19) * 0.25) continue;
      const len = 2 + Math.floor(h(j, 3) * (3 + (y - 19) * 0.3));
      const ink = n < 3 ? INK.gold : INK.brass;
      for (let d = 0; d < len; d++) if (x + d < COLS) s.set(x + d, y, '-', ink, INK.ink);
      n++;
    }
    // The Court of Names, and on its roof a veiled figure watching.
    const cx = 44;
    for (let y = 16; y < 25; y++) {
      const half = y < 19 ? 1 + (y - 16) : 7;
      for (let dx = -half; dx <= half; dx++) s.set(cx + dx, y, y === 16 ? '^' : '#', INK.slate, INK.ink);
    }
    s.set(cx, 21, 'o', INK.lilac, INK.ink);
    if (Math.sin(t * 0.9) > -0.6) {
      s.set(cx + 3, 17, '^', INK.lilac, INK.ink);
      s.set(cx + 3, 18, '|', INK.lilac, INK.ink);
    }
    // The louvre's frame around the view.
    for (let y = 3; y < 47; y++) {
      s.set(0, y, '#', INK.slate, INK.ink);
      s.set(COLS - 1, y, '#', INK.slate, INK.ink);
    }
  }

  /** Chapter 1 over the Row: Dace on the bridge, the river to the knee, and nothing lit past the lantern. */
  private drawWake(s: Screen, cam: number, t: number): void {
    // The river, in over the cobbles to the knee: it rises over everyone's feet, as far as the bridge.
    if (litStage.used) litStage.flood = BRIDGE;
    else for (let y = FEET - 3; y <= FEET + 2; y++) {
      for (let x = 0; x < COLS; x++) {
        const w = Math.sin((x + cam) * 0.4 + t * 2 + y) > 0.3;
        if (y === FEET - 3 && !w) continue;
        s.set(x, y, w ? '~' : '-', y === FEET - 3 ? INK.frost : INK.slate, y === FEET - 3 ? undefined : INK.ink);
      }
    }
    // The lantern's circle: past it the Row is black.
    const sx = this.x - cam + 7;
    for (let y = 3; y < 47; y++) {
      for (let x = 0; x < COLS; x++) {
        const d = Math.sqrt(((x - sx) / 1.6) ** 2 + ((y - (FEET - 10)) * 1.1) ** 2);
        darken(s, x, y, (d - 22) / 14);
      }
    }
    // Dace's Echo, on the bridge at the end of the Row, once the party has come that far: drawn over the
    // dark, because what is left of him stands in its own small light.
    if (this.wakeStage >= 1) {
      const dx = 262 - cam;
      if (dx > -16 && dx < COLS) {
        if (!litStage.used) for (let c = -6; c < 22; c++) s.set(dx + c, FEET - 1, c % 3 ? '=' : '|', INK.slate);
        drawFolk(s, dx, FEET - FOLK_H - 1, t, { ...STREETS.steps.npcs[1].style!, smooth: 'mouth', prop: 'none' }, false, 'DACE');
        if (Math.sin(this.bubbleT * 2.2) > -0.2 && !this.busy) this.bubble(s, dx + 3, FEET - FOLK_H - 4, 'Sera, run.');
      }
    }
    // In the dark ahead, before the fight: two faces that are not faces, catching the edge of the light.
    if (this.wakeStage < 1) {
      for (const fx of [160, 176]) {
        const ex = fx - cam;
        if (ex < 0 || ex >= COLS) continue;
        if (Math.sin(t * 1.3 + fx) > -0.5) {
          s.set(ex + 2, FEET - 15, '.', INK.bone);
          s.set(ex + 4, FEET - 15, '.', INK.bone);
        }
      }
    }
  }

  /** Sera thinning in the case: the room showing through her, more the longer she is in it. */
  private drawThin(s: Screen, sx: number, t: number): void {
    for (let y = FEET - 18; y < FEET; y++) for (let x = sx; x < sx + 14; x++) {
      if (x < 0 || x >= COLS) continue;
      // The lit case shows through her where she has thinned, more toward her edges, a little moving.
      const edge = Math.abs(x - sx - 7) / 7;
      if (hash(x * 3 + Math.floor(t * 2), y) < this.thin * (0.35 + edge * 0.6)) {
        s.g[y * COLS + x] = 0;
        s.set(x, y, hash(x, y) > 0.6 ? '.' : ' ', INK.lilac, INK.plum);
      }
    }
  }

  /** Whether one of a street's people is standing on it now: for drawing them and for writing their names over them. */
  private npcHere(n: Npc): boolean {
    const m = this.mode;
    if (this.street === 'court') return false;
    if (this.mode === 'bell' && this.bellStage >= 40) return false;
    // By night on the Downs the townsfolk are indoors (the raid is fought in an empty street).
    if (m !== 'prologue' && m !== 'reed' && m !== 'salt' && m !== 'glass' && m !== 'quire' && m !== 'bell' && !(m === 'downs' && this.street === 'kilnhold' && this.downsStage < 1)) return false;
    if ((n.id === 'linnet' || n.id === 'bryn' || n.id === 'wren') && this.flags.has(n.id)) return false;
    if (this.quireGone(n.id) || this.bellGone(n.id)) return false;
    return !this.running || n.id === 'dace';
  }

  /** The air of the room the company is standing in, if it is a room: a fight indoors has no rain on it. */
  get indoorAir(): WeatherSet | null {
    return ['evertower', 'registry', 'stacks', 'lanternroom', 'cellars', 'tollhouse', 'tower'].includes(this.street) ? CLIMATE[this.street] : null;
  }

  /** Who is speaking, by ear. The voice in the drowned Registry is Ilm's, with nobody left round it: his pitch and his pace, and no body to it. */
  private speaking(who?: string): Persona | undefined {
    const ilm = who === 'A VOICE' && this.street === 'registry' ? personaOf('ILM') : undefined;
    return ilm ? { ...ilm, voice: UNBODIED } : personaOf(who);
  }

  /** What the piece being played leans on (audio.tension), where the story and not a fight says how far: main.ts keeps it so, frame by frame. */
  lean = 0;
  private leanTo(v: number): void {
    this.lean = v;
    audio.tension(v);
  }
  /** A piece, and how far it leans as it begins: its players have to know before they come in. */
  private cue(id: TrackId, lean = 0): void {
    this.leanTo(lean);
    audio.music(id);
  }
  /** Release: each of them forgotten is a note gone out of the tune. The last to go leaves one, whoever it was. */
  private forgetting(): (who: HeroKey) => void {
    const all = (['bryn', 'linnet', 'wren', 'tollen'] as HeroKey[]).filter((k) => this.followers.some((f) => f.key === k));
    return (who) => {
      // Nobody but Sera: half at the first line about them, and the rest at the last.
      const v = all.length ? (all.includes(who) ? (all.indexOf(who) + 1) / all.length : null) : who === 'bryn' ? 0.5 : who === 'tollen' ? 1 : null;
      if (v !== null) this.act(() => this.leanTo(v));
    };
  }

  /** Where a cutscene is heard from, if that is not where it is seen. */
  private heardFrom: Room | null = null;
  /** Whether the water is over the company's boots where Sera stands (drawWake, drawFlood). */
  private get wading(): boolean {
    if (this.mode === 'wake' || this.drowned) return true;
    if (this.street === 'tower') return towerFloor(this.x) === 0;
    if (this.street === 'stacks' && this.light === 'night') return true;
    if (this.mode !== 'bell') return false;
    if (this.bellStage >= 40 && this.bellStage < 60) return true;
    // The rise the Brine-House stands on is dry; so are the pans, once the sea has gone to fetch the Choir.
    return this.bellStage >= 70 && this.bellStage < 80 && this.street === 'pans' && this.x + 7 < 266 && !this.flags.has('cl:out');
  }

  /** What is underfoot. */
  get floor(): Surface {
    if (this.nightT > 0) return 'wood';
    if (this.inCell) return 'glass';
    if (this.wading) return 'shallow';
    const at = this.x + 7;
    // The foot of the Ferry Steps, and of the Ever-Bell's cellar steps.
    if (this.street === 'steps' && at < 76) return 'wet';
    if (this.street === 'evertower' && at < 40) return 'wet';
    // The deck of the Quiet, before the islands of letters; and the Ever-Bell, lying about its rock.
    if (this.street === 'inksea' && at < 18) return 'wood';
    if (this.street === 'shards' && ((at > 40 && at < 60) || (at > 80 && at < 96))) return 'metal';
    return streetFloor(this.street);
  }

  /** What was last looked at in the loft, for the cell (it is too small to stand in and not hear it). */
  private lookedAt = '';
  /** The room the company is standing in, as the ear has it. */
  get room(): Room {
    if (this.heardFrom) return this.heardFrom;
    if (this.sink >= 0) return 'underwater';
    if (this.nightT > 0) return 'sea';
    // The Flood is seen from very high up, and so is a memory's own street: neither is the room it is told in.
    if (this.flood >= 0) return 'open';
    if (this.past && this.street === 'parish') return 'street';
    if (this.street === 'loft' && this.lookedAt === 'd:cell' && this.queue.length && Math.abs(this.x + 7 - 106) < 16) return 'cupboard';
    return streetRoom(this.street, this.x, { drowned: this.drowned || (this.mode === 'bell' && this.bellStage >= 40 && this.bellStage < 50), caged: this.inCell });
  }

  /** The rooms a few steps off, the nearest way out first: their echoes are made ready before anybody is in them. */
  roomsNear(): Room[] {
    const at = this.x + 7;
    const st = STREETS[this.street];
    const drowned = this.mode === 'bell' && this.bellStage >= 40 && this.bellStage < 50;
    const ways: Array<[number, Room]> = [];
    const way = (x: number, room: Room): void => void ways.push([Math.abs(at - x), room]);
    if (st.left) way(0, streetRoom(st.left.to, st.left.at, { drowned }));
    if (st.right) way(st.width, streetRoom(st.right.to, st.right.at, { drowned }));
    for (const [to, x] of DOORS[this.street] ?? []) way(x, streetRoom(to, 20, { drowned }));
    // Up inside a tower, to where the bell hangs.
    if (this.street === 'tower') way(227, 'bell');
    if (this.street === 'evertower') way(197, 'bell');
    if (this.street === 'lanternroom') way(at, 'cupboard');
    if (this.street === 'loft') way(106, 'cupboard');
    return ways.filter((w) => w[0] < 70).sort((a, b) => a[0] - b[0]).map((w) => w[1]);
  }

  /** The grove was let go, and it has gone all the way through: there is nobody in the glass to hum. */
  get groveEmpty(): boolean {
    return this.flags.has('grove:let') && (this.unmaking >= 1 || this.glassStage >= 3);
  }
  /** The pen in the drowned Stacks has stopped. */
  private penStill = false;

  /** For the air (ambience.ts): a beat that wants quiet; and the hills ringing, or the great clock going, the hammers under the bell or the pen in the Stacks, 0 to 1. */
  get hushed(): boolean {
    return this.quiet;
  }
  get stirring(): number {
    if (this.street === 'moor') return this.draught;
    if (this.mode === 'bell' && this.bellStage === 10) return this.street === 'evertower' && !this.fight && !this.flags.has('concordance') ? (this.flags.has('ottilie') || this.x >= 190 ? 0.97 : 0.9 + (0.05 * this.x) / 190) : 0;
    if (this.mode === 'bell' && this.bellStage >= 40 && this.bellStage < 50) {
      if (this.flags.has('reg:done')) return 0;
      if (this.street === 'registry') return 0.77;
      return this.flags.has('register') ? 1 : this.penStill ? 0 : 0.8 + 0.18 * Math.max(0, Math.min(1, (this.x - 20) / 200));
    }
    return this.street === 'tower' ? (this.clockRuns ? 1 : 0) : this.peal;
  }
  /** The Great Kiln, from out on the moor: nothing until past the hounds, then a pressure, then a breath, then a roar. It leans toward the lamp while that is held over it. */
  private get draught(): number {
    const near = 1 - Math.max(0, Math.abs(this.x - 262) - 26) / 86;
    if (near <= 0) return 0;
    return Math.min(1, 0.6 + 0.33 * Math.min(1, near) + (this.downsStage === 3.9 && !this.lantern ? 0.07 : 0));
  }
  /** The nearest fire that can be seen, for the air: how near it is (0 to 1) and on which side; or, in Chapter 2, the pyre out on the river. */
  get hearth(): { level: number; pan: number; pyre: boolean } | null {
    const pyre = this.mode === 'fare';
    let at = pyre ? 112 : NaN;
    if (!pyre) for (const f of this.figures) if (f.kind === 'fire' && !(Math.abs(at - this.x) <= Math.abs(f.x - this.x))) at = f.x;
    if (Number.isNaN(at)) return null;
    const level = 1 - Math.max(0, Math.abs(at - this.x) - 12) / 110;
    return level > 0 ? { level, pan: Math.max(-0.7, Math.min(0.7, (at - this.x) / 70)), pyre } : null;
  }

  /** Under a roof, or as good as: the oldest grove closes over them. */
  get indoors(): boolean {
    return roofed(this.room) || this.street === 'motherpane';
  }

  /** Chapter 12's people who are not there any more: the quay's at night, Ottilie after dusk. */
  private quireGone(id: string): boolean {
    if (this.mode !== 'quire') return false;
    if (this.street === 'canal') return this.quireStage >= 11;
    if (id === 'ottilie') return this.quireStage >= 4 || (this.quireStage === 3 && this.street !== 'registry');
    return false;
  }

  private drawWalker(s: Screen, key: HeroKey, sx: number, facing: number, t: number, moving: boolean): void {
    if (sx < -16 || sx > COLS) return;
    const walking = moving && this.moving;
    drawHero(s, key, sx, heroTop(key), t + (key === 'bryn' ? 0.13 : 0.27), walking ? 'walk' : 'idle', 0, { flip: facing > 0 });
  }

  private bubble(s: Screen, x: number, y: number, text: string): void {
    const w = text.length + 2;
    s.fill(x, y, w, 1, INK.bone);
    s.sweep(x + 1, y, text, readFresh('bubble', text, this.lastDrawT, 30, 0.12), INK.ink, INK.brass);
    // (In the dark past the lantern the tail goes with the rest of it.)
    if (x + 1 >= 0 && x + 1 < COLS && s.shade[(y + 1) * COLS + x + 1] < 110) s.set(x + 1, y + 1, 'v', INK.bone);
  }

  private drawSky(s: Screen, cam: number, t: number, dark: boolean): void {
    // The sky, by the hour: ink to panel at dusk; slate, lilac and rose at dawn; frost to bone by day.
    const bands: Record<Light, Array<[number, number, number, number]>> = {
      dusk: [[3, FEET, INK.ink, INK.panel]],
      dawn: [
        [3, 13, INK.slate, INK.lilac],
        [13, 22, INK.lilac, INK.rose],
        [22, FEET, INK.rose, INK.dust],
      ],
      day: [
        [3, 16, INK.frost, INK.bone],
        [16, FEET, INK.bone, INK.paper],
      ],
      night: [[3, FEET, INK.ink, INK.ink]],
    };
    for (const [from, to, a, b] of bands[this.light]) {
      for (let r = from; r < to; r++) {
        const p = (r - from) / Math.max(1, to - from);
        const ratio = this.light === 'dusk' ? p * 0.45 : p;
        for (let c = 0; c < COLS; c++) s.bg[r * COLS + c] = bayerAt(c, r) < ratio ? b : a;
      }
    }
    for (let i = 0; i < (this.light === 'dusk' || this.light === 'night' ? 50 : 0); i++) {
      const x = Math.floor(hash(i, 3) * 400 - cam * 0.1) % COLS;
      const y = 4 + Math.floor(hash(i, 9) * 12);
      if (x >= 0 && Math.sin(t * 0.9 + i) > -0.3) s.set(x, y, hash(i, 5) > 0.8 ? '+' : '.', hash(i, 5) > 0.8 ? INK.bone : INK.dust);
    }
    openSky.drawn(s, true);
    if (fronts.on) return;
    // Far roofs of the city, moving slower than the street.
    const off = cam * 0.35;
    let bx = -Math.floor(off % 600);
    for (let i = 0; bx < COLS && i < 80; i++) {
      const w = 7 + Math.floor(hash(i, 4) * 10);
      const h = 4 + Math.floor(hash(i, 1) * 8) + (hash(i, 6) > 0.9 ? 6 : 0);
      const top = 24 - h;
      for (let c = 0; c < w; c++) {
        const x = bx + c;
        if (x < 0 || x >= COLS) continue;
        // A pitched roof or a flat one, then the wall down to the street.
        const pitch = hash(i, 8) > 0.5 ? Math.min(c, w - 1 - c) : 2;
        const roof = top - Math.min(2, pitch);
        for (let r = roof; r < 30; r++) s.set(x, r, ' ', INK.ink, this.light === 'dusk' || this.light === 'night' ? INK.panel : this.light === 'dawn' ? INK.plum : INK.frost);
      }
      for (let k = 0; k < 2; k++) {
        const wx = bx + 1 + Math.floor(hash(i, k + 11) * (w - 2));
        const wy = top + 1 + Math.floor(hash(i, k + 21) * Math.max(1, h - 1));
        if (wx >= 0 && wx < COLS && !dark && this.light === 'dusk' && hash(i, k + 31) > 0.3) s.set(wx, wy, '.', hash(i, k) > 0.5 ? INK.gold : INK.brass, INK.panel);
      }
      bx += w + (hash(i, 9) > 0.7 ? 2 : 0);
    }
  }

  /**
   * The city behind the street: two ranks of roofs further off, sliding past slower than the street as the
   * camera goes, so the street stands in front of somewhere. The far rank is half air; the near one has
   * its own lit windows, and now and then a lamp tower or a spire.
   */
  private drawBehind(s: Screen, cam: number, t: number): void {
    const dusky = this.light === 'night' || this.light === 'dusk' || this.running;
    const day = this.light === 'day';
    const ranks = [
      { k: 0.2, pitch: 9, hmin: 6, hmax: 17, lift: 12, fill: dusky ? INK.panel : day ? INK.bone : INK.lilac, air: dusky ? 0.45 : 0.6, edge: dusky ? INK.slate : day ? INK.dust : INK.rose, lit: dusky ? 0.1 : 0, seed: 11 },
      { k: 0.5, pitch: 13, hmin: 10, hmax: 24, lift: 6, fill: dusky ? INK.panel : day ? INK.dust : INK.slate, air: 0, edge: dusky ? INK.slate : day ? INK.slate : INK.lilac, lit: dusky ? 0.22 : this.light === 'dawn' ? 0.06 : 0, seed: 23 },
    ];
    const ground = this.street === 'steps' ? FEET - 8 : FEET;
    for (const R of ranks) {
      const off = cam * R.k;
      const i0 = Math.floor((off - 30) / R.pitch);
      for (let i = i0; i < i0 + Math.ceil(COLS / R.pitch) + 6; i++) {
        const w = R.pitch - 1 - Math.floor(hash(i, R.seed) * 3);
        const x0 = Math.round(i * R.pitch - off);
        const h = R.hmin + Math.floor(hash(i * 3, R.seed + 1) * (R.hmax - R.hmin));
        const top = ground - R.lift - h;
        const kind = hash(i * 5, R.seed + 2);
        const peak = kind < 0.55 ? Math.floor(w / 2) : 0;
        const spire = kind > 0.93;
        for (let y = top - (peak ? Math.min(4, peak) : 0) - (spire ? 9 : 0); y < ground; y++) {
          for (let c = 0; c < w; c++) {
            const x = x0 + c;
            if (x < 0 || x >= COLS || y < 3) continue;
            let inside = y >= top;
            let edge = y === top;
            if (!inside && peak) {
              const up = top - y;
              const half = peak - Math.floor((up * peak) / Math.min(4, peak));
              inside = Math.abs(c - peak) <= half && up <= Math.min(4, peak);
              edge = inside && Math.abs(c - peak) === half;
            }
            if (!inside && spire) {
              inside = Math.abs(c - Math.floor(w / 2)) <= (top - y > 6 ? 0 : 1) && top - y <= 9 - (peak ? 0 : 4) + 4;
              edge = inside;
            }
            if (!inside) continue;
            // The far rank thins into the air: a dither of the sky through it.
            if (R.air && bayerAt(x, y) < R.air * (1 - (y - top) / Math.max(1, ground - top)) * 0.9) {
              s.over[y * COLS + x] = 1;
              continue;
            }
            const win = !edge && y > top + 1 && (c % 3 === 1) && ((y - top) % 3 === 1) && hash(i * 31 + c, y * 7 + R.seed) < R.lit;
            const flick = win && Math.sin(t * 0.7 + i + c) > -0.95;
            s.set(x, y, win ? (R.k < 0.3 ? '.' : ':') : edge ? (peak && y < top ? (c < peak ? '/' : '\\') : '_') : ' ', win ? (flick ? INK.gold : INK.brass) : R.edge, R.fill);
          }
        }
      }
    }
  }

  /** Whether the houses here are built this frame (lit/fronts.ts), and what the lit look needs to know to build them. */
  private builtHere(st: Street): boolean {
    fronts.on = early.open && isBuilt(this.street) && this.flood < 0;
    if (!fronts.on) return false;
    fronts.houses = st.houses;
    fronts.lamps = st.lamps;
    fronts.width = st.width;
    fronts.dark = this.running ? this.darkX : Infinity;
    fronts.out = this.mode === 'wake';
    fronts.pyre = this.mode === 'fare';
    // Pell's boat, coming in on its own light; or waiting at the bottom of the Steps with him stood beside it.
    fronts.pell = this.mode === 'fare';
    fronts.boat = this.mode === 'leave' ? 38 : this.mode === 'fare' && this.pellX > -30 ? this.pellX + 12 : -99;
    const T = this.lastDrawT;
    fronts.low = !this.flags.has('wick') && Math.sin(T * 7) + Math.sin(T * 2.3) > 0.6;
    return true;
  }

  private drawStreet(s: Screen, t: number, st: Street, cam: number): void {
    const built = this.builtHere(st);
    this.drawSky(s, cam, t, this.running);
    // The lit look stands the street itself up, and the city across the water with it.
    if (built) return;
    this.drawBehind(s, cam, t);
    if (this.street === 'steps') this.drawRiver(s, t, cam);

    for (const h of st.houses) {
      const sx = h.x - cam;
      if (sx + h.w < 0 || sx > COLS) continue;
      const top = FEET - h.h;
      const darkHere = this.running && h.x + h.w / 2 > this.darkX;
      // Roof: a gable in dust over the wall.
      const peak = Math.floor(h.w / 2);
      for (let r = 0; r < Math.min(6, peak); r++) {
        const y = top - 6 + r;
        const half = Math.floor(((r + 1) / 6) * peak);
        for (let c = peak - half; c <= peak + half; c++) {
          const x = sx + c;
          if (x < 0 || x >= COLS) continue;
          s.set(x, y, c === peak - half ? '/' : c === peak + half ? '\\' : ' ', INK.dust, INK.slate);
        }
      }
      s.fill(sx, top, h.w, h.h, h.ink);
      for (let r = top; r < FEET; r++) {
        for (let c = 0; c < h.w; c++) {
          const x = sx + c;
          if (x < 0 || x >= COLS) continue;
          if (hash(h.x + c, r) > 0.93) s.set(x, r, '.', INK.dust, h.ink);
        }
      }
      // Windows: lit gold, or dark once the run has passed them.
      for (let wy = top + 3; wy < FEET - 14; wy += 8) {
        for (let wx = 3; wx < h.w - 6; wx += 9) {
          if (h.door !== undefined && Math.abs(wx + 2 - h.door - 3) < 6 && wy > FEET - 22) continue;
          const lit = !darkHere && hash(h.x + wx, wy) > (this.light === 'dusk' ? 0.2 : this.light === 'dawn' ? 0.85 : this.light === 'night' ? 0.7 : 2);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 5; c++) {
              const x = sx + wx + c;
              if (x < 0 || x >= COLS) continue;
              const frame = r === 0 || c === 0 || c === 4;
              if (frame) s.set(x, wy + r, c === 0 || c === 4 ? '|' : '_', INK.dust, h.ink);
              else s.set(x, wy + r, lit && (r + c) % 2 === 0 ? ':' : ' ', INK.gold, lit ? INK.brass : INK.ink);
            }
          }
        }
      }
      if (h.door !== undefined) {
        const dx = sx + h.door;
        for (let r = FEET - 12; r < FEET; r++) {
          for (let c = 0; c < 7; c++) {
            const x = dx + c;
            if (x < 0 || x >= COLS) continue;
            const edge = c === 0 || c === 6;
            s.set(x, r, edge ? '|' : r === FEET - 12 ? '_' : ' ', INK.brass, INK.ink);
          }
        }
      }
      if (h.sign) {
        const tx = sx + Math.floor((h.w - h.sign.length) / 2);
        const ty = top + 1;
        s.fill(tx - 1, ty, h.sign.length + 2, 1, INK.slate);
        // Signs are in Vellish. Coming near one reads it, and English sweeps through; walk on and it goes back (reading.ts).
        s.sweep(tx, ty, h.sign, readNear(h, h.sign.length, h.x + h.w / 2), INK.bone, INK.gold, INK.paper);
      }
    }

    for (const l of st.lamps) {
      const sx = l.x - cam;
      if (sx < -2 || sx > COLS + 1) continue;
      const out = (this.running && l.x > this.darkX) || this.light === 'day';
      const gutter = l.gutter && !this.flags.has('wick') && Math.sin(t * 7) + Math.sin(t * 2.3) > 0.6;
      s.set(sx, l.y - 2, '_', INK.brass);
      s.set(sx + 1, l.y - 2, '|', INK.brass);
      s.set(sx, l.y - 1, '|', INK.brass);
      if (out) {
        // Maud's lamp: if its wick was trimmed, a little of it holds even in the dark.
        const holds = l.gutter && this.flags.has('wick');
        s.set(sx, l.y, 'o', holds ? INK.ember : INK.slate);
        continue;
      }
      s.set(sx, l.y, 'o', gutter ? INK.brass : INK.gold, INK.ink);
      if (!gutter) {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + t;
          const gx = Math.round(sx + Math.cos(a) * 2.5);
          const gy = Math.round(l.y + Math.sin(a) * 1.3);
          if (gx >= 0 && gx < COLS && (i + Math.floor(t * 4)) % 3) s.set(gx, gy, '.', INK.ember);
        }
      }
    }

    // The street: cobbles and a gutter. Written, it is a ruled line with the street's name along it.
    for (let r = FEET; r < FEET + 2; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = c + cam;
        s.set(c, r, r === FEET ? (hash(wx, r) > 0.5 ? '_' : '.') : hash(wx, r) > 0.7 ? ',' : ' ', INK.slate, INK.panel);
      }
    }

    // The Court of Names, closing the Steps.
    if (this.street === 'steps') this.drawCourtFront(s, t, 250 - cam);
  }

  private drawRiver(s: Screen, t: number, cam: number): void {
    for (let r = 28; r < 40; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = c + cam;
        s.bg[r * COLS + c] = INK.ink;
        if ((r - 28) % 3 === 1 && hash(wx, r) > 0.82) s.set(c, r, '~', hash(wx + 3, r) > 0.6 ? INK.teal : INK.dust);
        if (!this.running && hash(wx, r * 7) > 0.97) s.set(c, r, '.', INK.ember);
      }
    }
    for (let r = 40; r < FEET; r++) {
      for (let c = 0; c < COLS; c++) {
        const wx = c + cam;
        const stairs = (wx % 60) < 10;
        s.set(c, r, stairs ? '=' : hash(wx, r) > 0.8 ? '.' : ' ', INK.dust, stairs ? INK.slate : INK.panel);
      }
    }
    // Ferrymen poling past on the water, reading the windows.
    for (let i = 0; i < 2; i++) {
      const bx = Math.round(((t * (6 + i * 3) + i * 170) % 420) - 40 - cam * 0.8);
      if (bx < -12 || bx > COLS) continue;
      s.text(bx, 37, '\\________/', INK.brass);
      s.set(bx + 4, 35, 'o', INK.dust);
      s.set(bx + 4, 36, '#', INK.slate);
      for (let r = 30; r < 37; r++) s.set(bx + 7 - Math.floor((r - 30) / 3), r, '/', INK.brass);
    }
    // Bryn's salt barge, tied up.
    const bx = 64 - cam;
    if (bx > -40 && bx < COLS) {
      s.text(bx, 39, '\\' + '_'.repeat(30) + '/', INK.brass);
      for (let i = 0; i < 6; i++) s.text(bx + 3 + i * 4, 38, '()', INK.bone);
      for (let r = 30; r < 38; r++) s.set(bx + 26, r, '|', INK.brass);
    }
  }

  private drawCourtFront(s: Screen, t: number, sx: number): void {
    if (sx > COLS) return;
    const top = 4;
    for (let r = top; r < FEET; r++) {
      for (let c = 0; c < 90; c++) {
        const x = sx + c;
        if (x < 0 || x >= COLS) continue;
        const tower = c < 14 || c > 72;
        if (!tower && r < top + 8) continue;
        s.set(x, r, hash(x + 500, r) > 0.9 ? '.' : ' ', INK.dust, tower ? INK.panel : INK.slate);
      }
    }
    // Rose window.
    const rx = sx + 43;
    const ry = top + 16;
    for (let r = -5; r <= 5; r++) {
      for (let c = -8; c <= 8; c++) {
        const d = (c / 8) ** 2 + (r / 5) ** 2;
        const x = rx + c;
        if (x < 0 || x >= COLS || d > 1) continue;
        s.set(x, ry + r, d > 0.7 ? 'o' : (c + r) % 2 ? '+' : '*', d > 0.7 ? INK.lilac : Math.sin(t + c) > 0 ? INK.lilac : INK.plum, INK.ink);
      }
    }
    // The great doors, open on lamplight.
    for (let r = FEET - 16; r < FEET; r++) {
      for (let c = 33; c < 53; c++) {
        const x = sx + c;
        if (x < 0 || x >= COLS) continue;
        const edge = c === 33 || c === 52;
        s.set(x, r, edge ? '|' : r === FEET - 16 ? '_' : hash(c, r) > 0.7 ? ':' : ' ', edge ? INK.brass : INK.gold, edge ? INK.ink : this.running ? INK.ink : INK.brass);
      }
    }
    s.sweep(sx + 30, top + 26, 'THE COURT OF NAMES', readNear('court board', 18, 293), INK.bone, INK.gold, INK.paper);
  }

  private drawDark(s: Screen, cam: number, t: number): void {
    // Past the edge of the dark, the street is ink; the edge itself crawls.
    const edge = Math.round(this.darkX - cam);
    for (let r = 3; r < 47; r++) {
      const wob = Math.round(Math.sin(r * 0.7 + t * 5) * 1.5);
      for (let c = Math.max(0, edge + wob); c < COLS; c++) {
        darken(s, c, r, (c - edge - wob) / 3);
      }
    }
  }

  /** How far into a close look we are: 0 the street, 1 the face (or the thing), and dark half way; and what at. */
  private closeK = 0;
  private closeOn = '';
  private whiteK = 0;
  private rowK = 1;
  private bookK = 0;
  private dipK = 0;

  /** Which of the rooms the scene is in, if it is in one, and how things stand there. */
  private roomNow(t: number): string {
    const dt = this.drawDt;
    // What is looked at close: a face, or what a line holds up to be seen.
    const head = this.queue[0];
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    const shot = line ? line.shot : this.queue.length ? this.lastShot : null;
    const want = this.closeup >= 0 ? 'face' : shot?.insert ?? '';
    if (this.closeK === 0) this.closeOn = want;
    this.closeK = Math.max(0, Math.min(1, this.closeK + (want && want === this.closeOn ? dt : -dt) / 0.7));
    // The white comes up with the names, and goes slower than it came.
    const hot = this.breakT >= 0 ? Math.max(0, Math.min(1, (this.breakT / 4 - 0.7) / 0.3)) : 0;
    this.whiteK = Math.max(hot, this.whiteK - dt / 1.6);
    now.white = this.whiteK;
    now.rise = {};
    if (this.closeK > 0.5) {
      now.smooth = this.closeup < 0 ? 1 : this.closeup;
      return this.closeOn;
    }
    if (this.sink >= 0) {
      now.sink = this.sink;
      now.end = this.sinkEnd;
      this.bookK = this.flags.has('offer_ilm') ? Math.min(1, this.bookK + dt / 1.8) : 0;
      now.book = this.bookK;
      return 'under';
    }
    if (this.mode === 'leave' && this.nightT > 0) {
      this.rowK = Math.max(0, Math.min(1, this.rowK + (this.leaveStage < 5 ? dt : -dt) / 4));
      now.row = this.rowK;
      // Later, and later still: whoever has lain down or gone has done it in the dark between.
      const asleep = this.flags.has('ilm') && this.leaveStage >= 5;
      const same = now.asleep === asleep && now.folded === this.odalysGone;
      this.dipK = Math.max(0, Math.min(1, this.dipK + (same ? -dt : dt) / 0.55));
      if (this.dipK === 1 || this.nightT < 0.2) {
        now.asleep = asleep;
        now.folded = this.odalysGone;
      }
      return 'boat';
    }
    if (this.street !== 'court') return '';
    now.drowned = this.drowned;
    now.dark = this.darkRows;
    now.altar = this.altarLit;
    now.name = this.nameT;
    now.oldMan = !this.drowned;
    // First the floor goes wet from wall to wall, then the water has a depth to it.
    now.wet = this.drowned ? 1 : 0.2 + 0.8 * Math.max(0, Math.min(1, (45 - this.water) / 3));
    now.deep = this.drowned ? 0.42 : 0.42 * Math.max(0, Math.min(1, (42 - this.water) / 8));
    // Vespera is on the top step, which is as high as the river comes.
    now.rise = { vespera1: 0.51, echo: 0.5, ...(this.drowned ? {} : { ilm: 0.05 + now.deep }) };
    void t;
    return 'court';
  }

  /** Whoever is in the Court: the Choir filing in, Vespera at the front, the people in the pews we know by name. */
  private drawCourtPeople(s: Screen, t: number): void {
    for (const c of this.choir) {
      if (c.x >= COLS) continue;
      drawFoe(s, 'echo', c.x, 20, t, this.vespera ? 'cast' : 'idle');
      // They hang in the air at the foot of the steps, not over the wall behind them.
      const a = litStage.actors[litStage.actors.length - 1];
      if (litStage.on && a?.key === 'echo') a.y = 40.5 - a.h;
    }
    if (this.vespera) drawFoe(s, 'vespera1', 72, 14, t, this.darkRows > 0 && !this.drowned ? 'cast' : 'idle');
    if (this.drowned) return;
    drawFolk(s, 24, FEET - FOLK_H, t, this.pewSmooth ? { ...PEW_A, smooth: 'blank' } : PEW_A);
    drawFolk(s, 118, FEET - FOLK_H, t, this.darkRows >= 3 ? { ...PEW_B, smooth: 'blank' } : PEW_B);
    drawFolk(s, 96, FEET - FOLK_H, t, this.daceSmooth ? { ...DACE, smooth: 'mouth', prop: 'none' } : DACE);
    if (this.daceSmooth && Math.sin(this.bubbleT * 2.2) > -0.2) this.bubble(s, 98, FEET - FOLK_H - 3 + Math.round(now.deep * 8), 'Sera, run.');
    if (this.aubelX > -20) drawFolk(s, this.aubelX, FEET - FOLK_H, t, AUBEL, true);
    drawHero(s, 'ilm', 142, FEET - 18, t, 'idle');
    if (this.courtStage > 0) {
      drawHero(s, 'bryn', 4, FEET - 16, t, 'idle', 0, { flip: true });
      drawHero(s, 'linnet', 40, FEET - 18, t, this.darkRows > 0 ? 'cast' : 'idle', 0, { flip: true });
    }
  }

  /** The boat, lit: Sera awake in the bow with the lantern, Ilm with his book, Odalys listening, Pell at the stern. */
  private litBoat(s: Screen, t: number): void {
    const top = (tall: number): number => 43 - tall;
    now.rise = { sera: -0.5, ilm: -0.52, odalys: -0.52, folk: 0.1 };
    drawHero(s, 'sera', 53, top(18), t, 'idle', 0, { flip: true, lantern: true });
    if (!now.asleep) drawHero(s, 'ilm', 92, top(18), t, 'idle', 0, { flip: false });
    if (!now.folded) drawHero(s, 'odalys', 78, top(18), t, 'idle', 0, { flip: false });
    drawFolk(s, 105, top(FOLK_H), t, { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, false, '');
  }

  /** Under the water, lit: Sera and her lamp, and for a little while the others, going away from her. */
  private litUnder(s: Screen, t: number): void {
    const me = sinking();
    litStage.flame = me.flame;
    const put = (key: HeroKey, x: number, foot: number, tall: number, lantern: boolean, flip: boolean, gone = 0): void => {
      if (x < -40 || x > 1000 || foot < 20 || gone >= 1) return;
      drawHero(s, key, x / 6 - 7, 0, t, 'idle', gone * 6, { flip, lantern });
      const a = litStage.actors[litStage.actors.length - 1];
      if (!a || a.key !== key) return;
      a.x = x / 6 - a.w / 2;
      a.h = tall / 9;
      a.y = 45 - a.h;
      // Hung in the water: as far off the floor as the page says.
      now.rise[key] = (45 * 9 - 2 - foot) * 0.0119;
    };
    // Further and further off, until the page runs out.
    const k = this.sink;
    const far = 1 / (1 + 0.11 * k);
    put('bryn', 300 - k * 17, 330 - k * 5, 122 * far, false, true);
    put('linnet', 640 + k * 15, 250 - k * 7, 114 * far, false, false);
    put('ilm', 545 + Math.min(k, 9) * 13 + Math.max(0, k - 9) * 3, 190 - Math.min(k, 9) * 2 - k * 0.8, 100 * far, false, false, now.book);
    put('sera', me.x, me.foot, me.tall, true, true);
  }

  private drawCourt(s: Screen, t: number): void {
    for (let r = 3; r < FEET; r++) for (let c = 0; c < COLS; c++) s.bg[r * COLS + c] = bayerAt(c, r) < 0.15 ? INK.panel : INK.ink;
    // Pillars, and the lamps of every family between them.
    for (let p = 0; p < 6; p++) {
      const px = p * 31 + 2;
      for (let r = 3; r < FEET; r++) {
        s.set(px, r, '|', INK.slate, INK.panel);
        s.set(px + 1, r, ' ', INK.slate, INK.panel);
        s.set(px + 2, r, '|', INK.slate, INK.panel);
      }
    }
    for (let row = 0; row < 7; row++) {
      const y = 6 + row * 4;
      for (let c = 7; c < COLS - 4; c += 5) {
        if (c % 31 < 5) continue;
        const dark = this.darkRows > 0 && row < this.darkRows;
        if (dark) s.set(c, y, '.', INK.slate);
        else {
          s.set(c, y, 'o', (c + row + Math.floor(t * 2)) % 7 ? INK.gold : INK.ember);
          if ((c + row) % 3 === 0) s.set(c, y - 1, '.', INK.ember);
        }
      }
    }
    // The rose window above the altar.
    for (let r = -3; r <= 3; r++) {
      for (let c = -6; c <= 6; c++) {
        const d = (c / 6) ** 2 + (r / 3) ** 2;
        if (d <= 1) s.set(80 + c, 4 + r + 1, d > 0.6 ? 'o' : '*', d > 0.6 ? INK.lilac : INK.plum, INK.ink);
      }
    }
    // The altar and the new lamp.
    s.fill(73, FEET - 6, 14, 6, INK.slate);
    s.hline(73, FEET - 6, 14, '=', INK.brass);
    s.set(79, FEET - 8, '_', INK.brass);
    s.set(79, FEET - 7, this.altarLit ? 'o' : '.', this.altarLit ? INK.gold : INK.dust, INK.ink);
    if (this.altarLit) for (let i = 0; i < 8; i++) s.set(79 + Math.round(Math.cos(i + t * 2) * 3), FEET - 7 + Math.round(Math.sin(i + t * 2) * 1.5), '.', INK.gold);

    // The floor, and the water coming in over it.
    for (let c = 0; c < COLS; c++) {
      s.set(c, FEET, '_', INK.slate, INK.panel);
      s.set(c, FEET + 1, hash(c, 3) > 0.6 ? ',' : ' ', INK.slate, INK.panel);
    }

    if (this.water < 46) {
      const top = Math.round(this.water);
      for (let r = top; r < FEET + 2; r++) {
        for (let c = 0; c < COLS; c++) {
          if (r === top && hash(c, Math.floor(t * 4)) > 0.5) s.set(c, r, '~', INK.teal, INK.ink);
          else if (r > top) s.set(c, r, hash(c + Math.floor(t * 3), r) > 0.85 ? '~' : ' ', INK.teal, INK.ink);
        }
      }
    }
  }

  /** Who is beside a line: as the scene says, or whoever Sera is talking to, or whoever speaks. (In a memory, only whose it is.) */
  private frameOf(line: { who?: string; shot?: Shot }): Shot | null {
    if (line.shot || this.convo) return line.shot ?? { left: 'sera', right: this.convo! };
    const shot = this.mode === 'old' ? null : framed(line.who);
    // Her answer is to whoever has just spoken to her.
    if (shot && !shot.right && this.lastShot?.right && this.lastShot.right !== 'sera') shot.right = this.lastShot.right;
    return shot;
  }

  /** The cutscene frame: letterbox bars, the two portraits, and any close-up insert. */
  private drawFrame(s: Screen, t: number): void {
    // (In the Court the floor is part of it: the name falls there, and the water comes in over it.)
    const ease = this.cine * this.cine * (3 - 2 * this.cine);
    if (this.cine > 0) letterbox(s, ease * 5, ease * (this.street === 'court' ? 1 : 5));
    if (this.intro > 0) {
      busts.seat[0] = busts.seat[1] = null;
      const a = Math.min(1, this.intro / 1.2) * Math.min(1, (5.4 - this.intro) / 0.8);
      // The city's name over its own roofs, and the evening: only the night behind it, a little deeper.
      for (let y = 8; y < 30; y++) for (let x = 30; x < 130; x++) {
        const d = Math.hypot((x - 80) / 50, (y - 18) / 11);
        if (d < 1) darken(s, x, y, a * 0.72 * (1 - d * d));
      }
      if (a > 0.3) {
        paintWordmark(fine, 'VELL', 2 * 69, 4 * 12, t, false);
        fine.resolve(s, -1);
        for (let y = 11; y < 22; y++) for (let x = 66; x < 96; x++) if (s.bg[y * COLS + x] !== NO_BG) s.shade[y * COLS + x] = 0;
        // It is lit from the first letter to the last, and goes the same way.
        const shown = (a - 0.3) / 0.5;
        if (shown < 1) for (let y = 11; y < 22; y++) for (let x = 66; x < 96; x++) if ((x - 66) / 30 > shown) {
          s.g[y * COLS + x] = 0;
          s.bg[y * COLS + x] = NO_BG;
        }
        if (a > 0.6) {
          // The card is written in Vellish first; English comes through it as the camera settles.
          const line = 'THE EVENING OF THE READING';
          s.sweep(Math.floor((COLS - line.length) / 2), 23, line, Math.max(0, (this.intro - 1.8) * 12), INK.bone, INK.brass, INK.gold);
        }
      }
      return;
    }
    const head = this.queue[0];
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    const shot: Shot | null = line ? this.frameOf(line) : this.queue.length ? this.lastShot : null;
    // Whoever speaks in the next lines, and whoever is near enough to be spoken to: their faces are made ready.
    busts.soon.length = 0;
    for (const q of this.queue) {
      if (busts.soon.length > 7) break;
      const next = 'shot' in q ? q.shot : null;
      if (next?.left) busts.soon.push({ key: next.left, expr: next.exprL ?? 'calm' });
      if (next?.right) busts.soon.push({ key: next.right, expr: next.exprR ?? 'calm' });
    }
    if (!this.queue.length) {
      busts.soon.push({ key: 'sera', expr: 'calm' });
      const id = this.nearest()?.id;
      if (id && id in BUST_NAMES) busts.soon.push({ key: id as PortraitKey, expr: 'calm' });
    }
    seat(s, {
      shot, who: line?.who, key: this.mode === 'old' && line?.who ? NARRATORS[line.who] : undefined, talking: !!line && this.reveal < line.text.length, lantern: this.lantern,
      unveiled: this.flags.has('ch2:free') || this.bellStage >= 100,
      dark: this.mode === 'wake' || this.mode === 'tower' || this.running,
    });
  }

  private drawHeader(s: Screen, st: Street): void {
    s.fill(0, 0, COLS, 3, INK.panel);
    s.text(2, 1, 'NAME', INK.dust);
    s.text(8, 1, this.named ? 'SERA VELL' : '\u2014', this.named && this.unsung < 0.3 ? INK.gold : this.named ? INK.dust : INK.bone);
    const title = this.nightT > 0 ? 'THE LETHE-VELL' : this.street === 'tower' ? TOWER_FLOORS[towerFloor(this.x)].name.replace('THE CLOCK TOWER \u00b7 ', '') : st.name;
    s.sweep(Math.floor((COLS - title.length) / 2), 1, title, readFresh('street', title, this.lastDrawT), INK.bone, INK.gold, INK.paper);
    const right = this.quiet ? '' : this.mode === 'old' && this.old ? `AN OLD PLACE \u00b7 DANGER ${this.old.level}` : this.mode === 'downs' ? 'CHAPTER 9 \u00b7 THE EMBER DOWNS' : this.mode === 'salt' ? 'CHAPTER 10 \u00b7 SALTMERE' : this.mode === 'glass' ? 'CHAPTER 11 \u00b7 THE GLASS ORCHARD' : this.mode === 'quire' ? 'CHAPTER 12 \u00b7 QUIRE' : this.mode === 'bell' ? (this.street === 'delta' ? 'ONE YEAR LATER' : this.bellStage >= 120 ? 'CHAPTER 24 \u00b7 THE AETHERBLOOM' : this.bellStage >= 110 ? 'THE FIRST NAME \u00b7 A SIDE STORY' : this.bellStage >= 100 ? 'CHAPTER 23 \u00b7 THE INK SEA' : this.bellStage >= 90 ? 'CHAPTER 22 \u00b7 THE DROWNED CHOIR' : this.bellStage >= 80 ? 'CHAPTER 21 \u00b7 THE STILL' : this.bellStage >= 70 ? 'CHAPTER 20 \u00b7 THE CLEAR CHILDREN' : this.bellStage >= 60 ? 'CHAPTER 19 \u00b7 THE BELL SHARDS' : this.bellStage === 51 ? 'THE GLASS REEF, AFTERWARDS' : this.bellStage >= 50 ? 'CHAPTER 18 \u00b7 THE GLASS REEF' : this.bellStage >= 40 ? 'CHAPTER 17 \u00b7 THE DROWNED REGISTRY' : this.bellStage === 31 ? 'THE KILN ISLAND, AFTERWARDS' : this.bellStage >= 30 ? 'CHAPTER 16 \u00b7 THE KILN ISLAND' : this.bellStage >= 20 ? 'CHAPTER 15 \u00b7 THE SHOAL' : this.bellStage >= 10 ? 'CHAPTER 14 \u00b7 THE BREAKING OF THE BELL' : 'CHAPTER 13 \u00b7 THE BELLWOLD') : this.mode === 'reed' ? 'CHAPTER 8 \u00b7 THE REEDWAYS' : this.mode === 'scene' ? this.sceneTitle : this.mode === 'fare' ? 'CHAPTER 2 \u00b7 THE FERRY STEPS' : this.mode === 'leave' ? 'CHAPTER 7 \u00b7 LEAVING VELL' : this.mode === 'tower' ? 'CHAPTER 5 \u00b7 THE CLOCK TOWER' : this.mode === 'wake' ? 'CHAPTER 1 \u00b7 THE LAST LAMP' : this.running ? 'THE READING, BACKWARDS' : 'PROLOGUE \u00b7 VELL AT DUSK';
    s.text(157 - right.length, 1, right, this.running ? INK.ember : INK.dust);
    s.hline(0, 2, COLS, '-', INK.slate);
  }

  private drawBox(s: Screen, t: number): void {
    const head = this.queue[0];
    if (head && head.kind === 'wake') {
      // The voice, and the time there is to wake whoever it is speaking to.
      s.window(2, 47, 156, 12, head.who, undefined, (this.wakeAge / 0.35) * (head.who?.length ?? 0));
      const lines = s.wrap(head.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((line, i) => {
        s.sweep(5, 50 + i * 2, line, Math.max(0, left), INK.lilac, INK.brass);
        left -= line.length;
      });
      const k = Math.max(0, 1 - this.wakeAge / head.secs);
      // (A finger has to be put on the words that say what it does: one still going through the talk must not do it.)
      if (onTouch()) hit(2, 52, 100, 60, undefined, () => press('confirm'), { touch: true });
      else anywhere();
      if (Math.sin(t * 4) > -0.5) s.text(5, 56, said(`Z  ${head.prompt}`), INK.ink);
      const w = Math.round(60 * k);
      for (let i = 0; i < 60; i++) s.set(24 + i, 56, i < w ? '=' : '.', i < w ? INK.brass : INK.dust);
      return;
    }
    const speaker = head && (head.kind === 'say' || head.kind === 'choice') && head.who ? head.who : undefined;
    s.window(2, 47, 156, 12, speaker, undefined, this.telling.name(speaker?.length ?? 0));
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      // The line arrives in the world's own script, and the reading sweeps English through it.
      const lines = s.wrap(head.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((line, i) => {
        s.sweep(5, 50 + i * 2, line, Math.max(0, left), head.who ? INK.ink : INK.plum, INK.brass);
        left -= line.length;
      });
      const done = this.reveal >= head.text.length;
      if (head.kind !== 'choice' || !done) anywhere();
      // (Whoever has never played here is told what goes on to the next line.)
      if (done && head.kind === 'say' && !learned.turns) s.text(134, 56, onward(), INK.brass);
      if (head.kind === 'choice' && done) {
        head.options.forEach((o, i) => {
          const x = 5 + i * 34;
          const on = i === this.choiceSel;
          answer(x - 2, 54.5, x + Math.max(o.length + 1, 31), 58, on, () => (this.choiceSel = i));
          if (on) s.set(x - 2, 56, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
          s.text(x, 56, o, on ? INK.ink : INK.dust);
        });
      } else if (done) s.set(153, 56, Math.sin(t * 5) > 0 ? 'v' : ' ', INK.gold);
      return;
    }
    if (head && this.lastLine) {
      // Between lines of a scene: the last line stays, quieter, and nothing asks for a key.
      s.wrap(this.lastLine.text, 148)
        .slice(0, 3)
        .forEach((line, i) => s.text(5, 50 + i * 2, line, INK.dust));
      if (this.sung > 10) {
        anywhere(true);
        s.set(153, 56, Math.sin(t * 3) > 0 ? 'v' : ' ', INK.dust);
      }
      return;
    }
    if (!head) this.lastLine = null;
    else return;
    const near = this.nearest();
    if (!this.fight && this.fadeDir === 0 && !this.fallen) this.streetHits();
    // Whoever the pointer is on is named, near or not: a click goes to them.
    const far = this.under(pointed());
    const n = far ?? near;
    if (this.running) s.text(5, 50, 'RUN.  The hall is at the far end of the Row.', Math.sin(t * 6) > -0.2 ? INK.ember : INK.plum);
    else if (this.street === 'court') s.text(5, 50, 'The whole city is here. Take your place at the altar when you are ready.', INK.slate);
    else s.text(5, 50, this.hint(), INK.slate);
    if (!learned.all && this.mode === 'prologue' && !this.running) s.text(5, 52, how(), INK.brass);
    if (n) hints(s, 5, 54, `${n.id === near?.id ? 'Z' : 'CLICK'}  ${n.id === 'altar' ? 'take your place at the altar' : n.id === 'tollhouse' ? 'go into the Tollhouse' : this.wayOut(n.id) ? (n.id === 'd:rope' || n.id === 'd:up' ? 'go back up the rope' : 'go back to the boat') : ['hall', 'bakerLamp', 'ferry', 'court', 'ilm', 'post'].includes(n.id) || (n.spot && this.mode !== 'prologue' && this.mode !== 'reed' && !['hesk', 'amos', 'tam', 'tank', 'ottilie', 'vespera', 'pell'].includes(n.id) && !PERSON.test(n.label)) ? `look at ${n.label}` : `talk to ${n.label}`}`, INK.ink);
    hints(s, 120, 56, onTouch() ? 'ARROWS  walk' : 'ARROWS  walk     X  pause', INK.dust, 36);
  }

  private hint(): string {
    if (this.quiet) return '';
    if (this.mode === 'old') return this.oldHint();
    if (this.mode === 'downs') return this.downsHint();
    if (this.mode === 'salt') return this.saltHint();
    if (this.mode === 'glass') return this.glassHint();
    if (this.mode === 'quire') return this.quireHint();
    if (this.mode === 'bell') return this.bellHint();
    if (this.mode === 'reed') return this.reedStage < 1 ? 'Look round. Tamsin Quill, the Tollhouse, the Ferrymen\u2019s post.' : this.reedStage < 2 ? 'The far landing, when you\u2019re ready.' : '';
    if (this.mode === 'leave') return this.leaveStage < 4 ? 'The ferry is at the bottom of the Steps.' : '';
    if (this.mode === 'tower') return this.towerStage < 1 ? 'The gearworks are flooded. Keep to the light, and climb.' : this.towerStage < 2 ? 'The stair goes on up past the escapement.' : this.towerStage < 4 ? 'The great bell is at the top. Count its chimes.' : 'The view from the top.';
    if (this.mode === 'wake') return this.wakeStage < 1 ? 'The Row is under water and dark. Keep to the light, and walk.' : this.wakeStage < 2 ? 'The bridge is at the far end of the Row.' : 'The end of the Row looks out across the water.';
    if (!this.flags.has('aubel')) return 'Mother Aubel is in her workshop on the Row.';
    if (!this.flags.has('dace')) return 'Dace is waiting at the Ferry Steps with the altar lamps, past the Oil Market.';
    if (!this.flags.has('linnet') || !this.flags.has('bryn')) return 'Visitors still cannot find the Court. Look in the Oil Market and on the Ferry Steps.';
    return 'The Court of Names is at the far end of the Ferry Steps.';
  }
}

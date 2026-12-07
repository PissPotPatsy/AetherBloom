export type Element = 'none' | 'ember' | 'frost' | 'storm' | 'radiant' | 'umbral' | 'verdant';
export type StatusKind = 'burn' | 'slow' | 'haste' | 'silence' | 'ward' | 'regen';
export type TargetKind = 'foe' | 'foes' | 'ally' | 'allies' | 'self';
export type HeroKey = 'sera' | 'ilm' | 'odalys';
export type FoeKey = 'sentry' | 'warden' | 'vespera1' | 'vespera2' | 'echo';

export interface Stats {
  hp: number;
  mp: number;
  atk: number;
  def: number;
  mag: number;
  res: number;
  spd: number;
  lck: number;
}

export interface Skill {
  id: string;
  name: string;
  cost: number;
  element: Element;
  target: TargetKind;
  power: number;
  kind: 'phys' | 'mag' | 'heal' | 'buff' | 'status' | 'special';
  status?: StatusKind;
  turns?: number;
  desc: string;
  fx: string;
}

export interface Item {
  id: string;
  name: string;
  count: number;
  desc: string;
}

export interface UnitDef {
  id: string;
  name: string;
  short: string;
  role: string;
  sprite: HeroKey | FoeKey;
  stats: Stats;
  affinities: Partial<Record<Element, number>>;
  skills: Skill[];
  foe: boolean;
}

export const ELEMENT_INK: Record<Element, number> = {
  none: 13,
  ember: 10,
  frost: 5,
  storm: 4,
  radiant: 12,
  umbral: 8,
  verdant: 7,
};

export const ELEMENT_SIGIL: Record<Element, string> = {
  none: ' ',
  ember: '*',
  frost: '+',
  storm: '~',
  radiant: 'o',
  umbral: ':',
  verdant: ',',
};

export const STATUS_LABEL: Record<StatusKind, string> = {
  burn: 'B',
  slow: 'S',
  haste: 'H',
  silence: '!',
  ward: 'W',
  regen: 'R',
};

export const STATUS_INK: Record<StatusKind, number> = {
  burn: 10,
  slow: 3,
  haste: 5,
  silence: 8,
  ward: 12,
  regen: 7,
};

const VOW: Skill = {
  id: 'vow',
  name: 'Vow of Steel',
  cost: 0,
  element: 'radiant',
  target: 'self',
  power: 0,
  kind: 'buff',
  status: 'ward',
  turns: 3,
  desc: 'Ward 3. Foe strikes are drawn to her.',
  fx: 'ward',
};

const LUMEN: Skill = {
  id: 'lumen',
  name: 'Lumen Lance',
  cost: 8,
  element: 'radiant',
  target: 'foe',
  power: 18,
  kind: 'phys',
  desc: 'A lance of lantern-light. Radiant, physical.',
  fx: 'lumen',
};

const LANTERN_WARD: Skill = {
  id: 'lanternWard',
  name: 'Lantern Ward',
  cost: 12,
  element: 'radiant',
  target: 'allies',
  power: 0,
  kind: 'buff',
  status: 'ward',
  turns: 2,
  desc: 'Ward 2 to the whole party.',
  fx: 'wardAll',
};

const STORMFALL: Skill = {
  id: 'stormfall',
  name: 'Stormfall',
  cost: 10,
  element: 'storm',
  target: 'foes',
  power: 9,
  kind: 'mag',
  desc: 'Three bolts over every foe. Storm.',
  fx: 'stormfall',
};

const GLINTWARD: Skill = {
  id: 'glintward',
  name: 'Glintward',
  cost: 6,
  element: 'verdant',
  target: 'ally',
  power: 40,
  kind: 'heal',
  status: 'regen',
  turns: 3,
  desc: 'Heals 46, then Regen 3.',
  fx: 'glintward',
};

const HUSH: Skill = {
  id: 'hush',
  name: 'Hush',
  cost: 8,
  element: 'umbral',
  target: 'foe',
  power: 0,
  kind: 'status',
  status: 'silence',
  turns: 2,
  desc: 'Silence 2. The Choir is immune.',
  fx: 'hush',
};

const EMBER_NOVA: Skill = {
  id: 'emberNova',
  name: 'Ember Nova',
  cost: 12,
  element: 'ember',
  target: 'foes',
  power: 8,
  kind: 'mag',
  status: 'burn',
  turns: 3,
  desc: 'Fire over every foe, then Burn 3.',
  fx: 'emberNova',
};

const CINDER: Skill = {
  id: 'cinder',
  name: 'Cinder Lance',
  cost: 5,
  element: 'ember',
  target: 'foe',
  power: 12,
  kind: 'mag',
  desc: 'A spear of ash. Ember.',
  fx: 'cinderLance',
};

const ASHSTEP: Skill = {
  id: 'ashstep',
  name: 'Ashstep',
  cost: 7,
  element: 'none',
  target: 'ally',
  power: 0,
  kind: 'buff',
  status: 'haste',
  turns: 3,
  desc: 'Haste 3 to one ally.',
  fx: 'haste',
};

export const HEROES: UnitDef[] = [
  {
    id: 'sera',
    name: 'Sera Vell',
    short: 'SERA',
    role: 'Lantern Knight',
    sprite: 'sera',
    stats: { hp: 118, mp: 38, atk: 34, def: 30, mag: 14, res: 20, spd: 21, lck: 16 },
    affinities: {},
    skills: [VOW, LUMEN, LANTERN_WARD],
    foe: false,
  },
  {
    id: 'ilm',
    name: 'Ilm',
    short: 'ILM',
    role: 'Warden of Storms',
    sprite: 'ilm',
    stats: { hp: 88, mp: 58, atk: 14, def: 18, mag: 36, res: 32, spd: 23, lck: 12 },
    affinities: {},
    skills: [STORMFALL, GLINTWARD, HUSH],
    foe: false,
  },
  {
    id: 'odalys',
    name: 'Odalys Fenn',
    short: 'ODALYS',
    role: 'Ashbinder',
    sprite: 'odalys',
    stats: { hp: 88, mp: 50, atk: 18, def: 20, mag: 38, res: 24, spd: 26, lck: 18 },
    affinities: {},
    skills: [EMBER_NOVA, CINDER, ASHSTEP],
    foe: false,
  },
];

export const FOES: Record<string, UnitDef> = {
  sentry: {
    id: 'sentry',
    name: 'Hollow Sentry',
    short: 'SENTRY',
    role: 'Bell-headed automaton',
    sprite: 'sentry',
    stats: { hp: 60, mp: 0, atk: 26, def: 22, mag: 0, res: 14, spd: 16, lck: 6 },
    affinities: { storm: 1.6, umbral: 0.55 },
    skills: [],
    foe: true,
  },
  warden: {
    id: 'warden',
    name: 'Choir Warden',
    short: 'WARDEN',
    role: 'Veiled cantor',
    sprite: 'warden',
    stats: { hp: 120, mp: 24, atk: 18, def: 24, mag: 30, res: 28, spd: 18, lck: 8 },
    affinities: { ember: 0.55, radiant: 1.6, umbral: 0.55 },
    skills: [],
    foe: true,
  },
  vespera1: {
    id: 'vespera1',
    name: 'Vespera, the Veil',
    short: 'VESPERA',
    role: 'The Unmaking, veiled',
    sprite: 'vespera1',
    stats: { hp: 340, mp: 40, atk: 30, def: 28, mag: 30, res: 30, spd: 24, lck: 12 },
    affinities: { ember: 0.55, radiant: 1.6, umbral: -1 },
    skills: [],
    foe: true,
  },
  vespera2: {
    id: 'vespera2',
    name: 'Vespera, the Choir',
    short: 'CHOIR',
    role: 'The Unmaking, fanned wide',
    sprite: 'vespera2',
    stats: { hp: 320, mp: 60, atk: 30, def: 26, mag: 32, res: 28, spd: 28, lck: 14 },
    affinities: { storm: 1.6, radiant: 1.6, umbral: -1 },
    skills: [],
    foe: true,
  },
  echo: {
    id: 'echo',
    name: 'Echo',
    short: 'ECHO',
    role: 'A borrowed voice',
    sprite: 'echo',
    stats: { hp: 40, mp: 12, atk: 16, def: 12, mag: 20, res: 14, spd: 30, lck: 10 },
    affinities: { radiant: 1.6, umbral: 0.55 },
    skills: [],
    foe: true,
  },
};

export const ITEMS: Item[] = [
  { id: 'tonic', name: 'Lantern Tonic', count: 3, desc: '38 HP, or revives a fallen ally at 25%.' },
  { id: 'ether', name: 'Ether', count: 2, desc: 'Restores 14 MP.' },
  { id: 'salt', name: 'Ward Salt', count: 2, desc: 'Clears every status on one ally.' },
];

export const PROLOGUE: Array<{ kicker: string; title: string; body: string }> = [
  {
    kicker: 'THE LANTERN CITY',
    title: 'Vell kept its name in lamps.',
    body: 'Every household owned a lantern cut with the family name, and at dusk the whole town was legible from the water. A page of light, laid open on the river.',
  },
  {
    kicker: 'THE CHOIR',
    title: 'The Choir did not burn it.',
    body: 'It unwove the names, one at a time. The lamps went out because there was nothing left for them to hold. What it unmakes is never found again.',
  },
  {
    kicker: 'THE LAST LIGHT',
    title: 'One lantern would not go out.',
    body: 'Sera Vell carries it. Ilm keeps the words that remain. Odalys burns what the river left. Three answers, and none of them an answer at all.',
  },
  {
    kicker: 'THE DROWNED COURT',
    title: 'Vespera offers a kindness.',
    body: 'Let her unmake your grief, she says, and you will never have to carry it again. The river takes the city one street at a time, and waits for their reply.',
  },
];

export const CODEX_HEROES: Array<{ key: HeroKey; title: string; text: string; quote: string }> = [
  {
    key: 'sera',
    title: 'SERA VELL · LANTERN KNIGHT',
    text: 'Tallest of the party by one cell, though Ilm\'s staff rises above her helm. Pauldrons six wide. Cloak flares left, never across the sword arm. The lantern at her right hip is the only warm light on her outline.',
    quote: '"Hold the light steady. Everything else is arithmetic."',
  },
  {
    key: 'ilm',
    title: 'ILM · WARDEN OF STORMS',
    text: 'Narrow and stooped one cell forward. Hem eight wide. The staff is the tallest point in the party, a ring of frost spinning two cells above the shaft. He never steps; he drifts one cell.',
    quote: '"A word is a door. Most people only ever knock."',
  },
  {
    key: 'odalys',
    title: 'ODALYS FENN · ASHBINDER',
    text: 'Shortest by three cells, widest stance at eight. Left arm wrapped to the elbow. The scarf trails five cells right in every pose, and always reads as its own shape.',
    quote: '"Everything burns. Some things just argue first."',
  },
];

export const CODEX_FOES: Array<{ key: FoeKey; title: string; stats: string; tell: string; note: string }> = [
  {
    key: 'sentry',
    title: 'HOLLOW SENTRY',
    stats: 'HP 60 · ATK 26 · DEF 22 · RES 14 · SPD 16',
    tell: 'The bell swings before Toll. The slit eye brightens before Strike.',
    note: 'No legs: it hovers one cell above its own shadow and never touches the ground. Weak to storm, resists umbral.',
  },
  {
    key: 'warden',
    title: 'CHOIR WARDEN',
    stats: 'HP 120 · ATK 18 · DEF 24 · MAG 30 · RES 28 · SPD 18',
    tell: 'The censer rises before Hush; the veil stills before Lament.',
    note: 'Nine rows of veil fall and are replaced. Immune to silence - it is a mouth, not a speaker.',
  },
  {
    key: 'vespera1',
    title: 'VESPERA, THE VEIL',
    stats: 'HP 340 · ATK 30 · DEF 28 · MAG 30 · RES 30 · SPD 24',
    tell: 'The veil drops three rows before Refrain. It gathers into a blade before Veil Rend.',
    note: 'A woman-shaped absence. Her veil is the spell list. Weak to radiant; umbral is absorbed.',
  },
  {
    key: 'vespera2',
    title: 'VESPERA, THE CHOIR',
    stats: 'HP 320 · ATK 30 · DEF 26 · MAG 32 · RES 28 · SPD 28',
    tell: 'The Choir draws breath a turn before the Chorus. The log says so first.',
    note: 'Three silhouettes fanned wide, a hole where the head was. Weak to storm and radiant; absorbs umbral.',
  },
  {
    key: 'echo',
    title: 'ECHO',
    stats: 'HP 40 · ATK 16 · DEF 12 · MAG 20 · RES 14 · SPD 30',
    tell: 'It raises a hand to its mouth before Hollow Word.',
    note: 'A borrowed voice with the veil cut to a fringe. A direct hit removes one; area damage leaves it at a sliver.',
  },
];

export const PROLOGUE_FOOT = 'Z  continue      X  skip';

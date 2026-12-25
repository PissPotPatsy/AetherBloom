export type Element = 'none' | 'ember' | 'frost' | 'storm' | 'radiant' | 'umbral' | 'verdant';
export type StatusKind = 'burn' | 'slow' | 'haste' | 'silence' | 'ward' | 'regen';
export type TargetKind = 'foe' | 'foes' | 'ally' | 'allies' | 'self';
export type HeroKey = 'sera' | 'bryn' | 'linnet' | 'odalys' | 'ilm' | 'wren' | 'tollen';
export type FoeKey = 'sentry' | 'warden' | 'pruner' | 'vespera1' | 'vespera2' | 'echo' | 'wickman';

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
  /** A skill Sera had and cannot find (Act III, the menus with holes): listed, greyed, unusable. */
  lost?: boolean;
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
  sprite: HeroKey | FoeKey | string;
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

/** Unmade is not a timed status: it is a count of how much of a name has been unwritten (0 to 3). */
export const UNMADE_INK = 8;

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

// Wren Ashgraft, glass gardener of the Orchard: she tends, she prunes, and the trees' light comes off her hands.
const TEND: Skill = {
  id: 'tend',
  name: 'Tend',
  cost: 6,
  element: 'verdant',
  target: 'ally',
  power: 40,
  kind: 'heal',
  status: 'regen',
  turns: 2,
  desc: 'The way she tends the grafted: heals 40, then Regen 2.',
  fx: 'glintward',
};

const PRUNE: Skill = {
  id: 'prune',
  name: 'Prune',
  cost: 4,
  element: 'verdant',
  target: 'foe',
  power: 13,
  kind: 'phys',
  status: 'slow',
  turns: 1,
  desc: 'The pruning hook, close and quick, where it will grow back slower. Verdant, physical, then Slow 1.',
  fx: 'strike',
};

const PETALFALL: Skill = {
  id: 'petalfall',
  name: 'Petalfall',
  cost: 10,
  element: 'radiant',
  target: 'foes',
  power: 8,
  kind: 'mag',
  desc: 'Glass petals off her sleeves, falling edge first on every foe. Radiant.',
  fx: 'lumen',
};

// Tollen, a Hollow Sentry who remembers being a man: the clapper is his voice, and he rings to stay himself.
const TOLL: Skill = {
  id: 'clapper',
  name: 'Toll',
  cost: 4,
  element: 'storm',
  target: 'foe',
  power: 16,
  kind: 'phys',
  status: 'slow',
  turns: 1,
  desc: 'The clapper swung through, and the whole bell after it. Storm, physical, then Slow 1.',
  fx: 'strike',
};

const DAMPEN: Skill = {
  id: 'dampen',
  name: 'Dampen',
  cost: 12,
  element: 'none',
  target: 'allies',
  power: 0,
  kind: 'buff',
  status: 'ward',
  turns: 2,
  desc: 'He stills his own bell mid-swing, and every blow on the company lands dull. Ward 2, everyone.',
  fx: 'wardAll',
};

const OWN_NAME: Skill = {
  id: 'ringName',
  name: 'Rings His Name',
  cost: 6,
  element: 'radiant',
  target: 'self',
  power: 34,
  kind: 'heal',
  status: 'regen',
  turns: 2,
  desc: 'TOL-LEN, twice, to stay himself. Heals him, then Regen 2, and everything turns toward the sound.',
  fx: 'glintward',
};

const SALT_LINE: Skill = {
  id: 'saltLine',
  name: 'Salt Line',
  cost: 7,
  element: 'radiant',
  target: 'ally',
  power: 0,
  kind: 'buff',
  status: 'ward',
  turns: 2,
  desc: 'Clears burn, slow and silence, gives back one Unmade, then Ward 2.',
  fx: 'saltLine',
};

const BRINE_HOOK: Skill = {
  id: 'brineHook',
  name: 'Brine Hook',
  cost: 5,
  element: 'frost',
  target: 'foe',
  power: 12,
  kind: 'phys',
  status: 'slow',
  turns: 2,
  desc: 'Hooks a foe off its feet. Frost, physical, then Slow 2.',
  fx: 'brineHook',
};

const HOOK_SWEEP: Skill = {
  id: 'hookSweep',
  name: 'Hook Sweep',
  cost: 10,
  element: 'none',
  target: 'foes',
  power: 0,
  kind: 'phys',
  desc: 'The barge hook swung low across every foe.',
  fx: 'hookSweep',
};

const LEDGER_LINE: Skill = {
  id: 'ledgerLine',
  name: 'Ledger Line',
  cost: 4,
  element: 'none',
  target: 'foe',
  power: 13,
  kind: 'mag',
  desc: 'A ruled line of ink, drawn through a foe.',
  fx: 'ledgerLine',
};

const BLOT: Skill = {
  id: 'blot',
  name: 'Blot',
  cost: 6,
  element: 'umbral',
  target: 'foe',
  power: 0,
  kind: 'status',
  status: 'silence',
  turns: 2,
  desc: 'Ink over the mouth: Silence 2. The Choir is immune.',
  fx: 'blot',
};

const ERRATA: Skill = {
  id: 'errata',
  name: 'Errata',
  cost: 8,
  element: 'none',
  target: 'foe',
  power: 10,
  kind: 'special',
  desc: "Strikes out a foe's haste, ward or regen. If it has none, the ink cuts instead.",
  fx: 'errata',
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
    id: 'bryn',
    name: 'Bryn Harrow',
    short: 'BRYN',
    role: 'Salt-barge hand',
    sprite: 'bryn',
    stats: { hp: 112, mp: 34, atk: 30, def: 28, mag: 12, res: 22, spd: 19, lck: 14 },
    affinities: {},
    skills: [SALT_LINE, BRINE_HOOK, HOOK_SWEEP],
    foe: false,
  },
  {
    id: 'linnet',
    name: 'Linnet Crane',
    short: 'LINNET',
    role: 'Ink-clerk of Quire',
    sprite: 'linnet',
    stats: { hp: 84, mp: 56, atk: 12, def: 16, mag: 34, res: 30, spd: 25, lck: 16 },
    affinities: {},
    skills: [LEDGER_LINE, BLOT, ERRATA],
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
  {
    id: 'wren',
    name: 'Wren Ashgraft',
    short: 'WREN',
    role: 'Glass gardener',
    sprite: 'wren',
    stats: { hp: 96, mp: 48, atk: 24, def: 24, mag: 28, res: 28, spd: 22, lck: 15 },
    affinities: {},
    skills: [TEND, PRUNE, PETALFALL],
    foe: false,
  },
  {
    id: 'tollen',
    name: 'Tollen',
    short: 'TOLLEN',
    role: 'Hollow ringer',
    sprite: 'tollen',
    stats: { hp: 142, mp: 30, atk: 30, def: 34, mag: 14, res: 22, spd: 12, lck: 10 },
    affinities: { storm: 0.7 },
    skills: [TOLL, DAMPEN, OWN_NAME],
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
    stats: { hp: 132, mp: 0, atk: 32, def: 22, mag: 0, res: 14, spd: 16, lck: 6 },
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
    stats: { hp: 200, mp: 24, atk: 20, def: 24, mag: 32, res: 28, spd: 18, lck: 8 },
    affinities: { ember: 0.55, radiant: 1.6, umbral: 0.55 },
    skills: [],
    foe: true,
  },
  // Chapter 11: the Warden Vespera leaves in the Glass Orchard if she is stopped. Drawn at the orchard's level.
  pruner: {
    id: 'pruner',
    name: 'The Pruner',
    short: 'PRUNER',
    role: 'A Choir Warden with shears',
    sprite: 'pruner',
    stats: { hp: 400, mp: 40, atk: 40, def: 34, mag: 52, res: 38, spd: 20, lck: 8 },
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
    stats: { hp: 420, mp: 40, atk: 30, def: 28, mag: 30, res: 30, spd: 24, lck: 12 },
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
    stats: { hp: 640, mp: 60, atk: 36, def: 26, mag: 38, res: 28, spd: 28, lck: 14 },
    affinities: { storm: 1.6, radiant: 1.6, umbral: -1 },
    skills: [],
    foe: true,
  },
  wickman: {
    id: 'wickman',
    name: 'Wick-man',
    short: 'WICK',
    role: 'A Lamplighter whose name went out',
    sprite: 'wickman',
    stats: { hp: 86, mp: 12, atk: 26, def: 14, mag: 20, res: 12, spd: 20, lck: 6 },
    affinities: { radiant: 1.6, ember: 0, umbral: 0.55 },
    skills: [],
    foe: true,
  },
  echo: {
    id: 'echo',
    name: 'Echo',
    short: 'ECHO',
    role: 'A borrowed voice',
    sprite: 'echo',
    stats: { hp: 80, mp: 12, atk: 19, def: 12, mag: 24, res: 14, spd: 30, lck: 10 },
    affinities: { radiant: 1.6, umbral: 0.55 },
    skills: [],
    foe: true,
  },
};

export const ITEMS: Item[] = [
  { id: 'tonic', name: 'Lantern Tonic', count: 3, desc: '38 HP, or revives a fallen ally at 25%.' },
  { id: 'ether', name: 'Ether', count: 2, desc: 'Restores 14 MP.' },
  { id: 'salt', name: 'Ward Salt', count: 2, desc: 'Clears every status on one ally.' },
  { id: 'draught', name: 'Tallow Draught', count: 0, desc: '90 HP. Thick, warm and awful.' },
  { id: 'oil', name: 'Lamp Oil', count: 0, desc: 'Restores 28 MP. Do not ask how it is taken.' },
];

export const PROLOGUE: Array<{ kicker: string; title: string; body: string }> = [
  {
    kicker: 'THE LANTERN CITY',
    title: 'Vell kept its names in lamps.',
    body: "At a child's first dusk the lantern-makers cut its name into a shade and lit it from the family's oldest flame. At dusk the whole city lit at once, and the ferrymen read Vell from the water like a page.",
  },
  {
    kicker: 'THE READING',
    title: 'Once a year, the Choir sang every name.',
    body: 'In the Court of Names the Choir sang the city, living and dead, so no name would slip back into the river. This year they sang it backwards. Each name they unsang went dark in its lamp, then in its house, then in the faces of the people who loved it.',
  },
  {
    kicker: 'THE LAST NAME',
    title: 'One lamp would not go out.',
    body: 'At dusk that same night the Lamplighters had cut one more name, for a foundling: Sera. The song unwound the city from its oldest name to its newest, and it never reached the last one.',
  },
  {
    kicker: 'THE LETHE-VELL',
    title: 'Three walked out of the Court.',
    body: "Two visitors left beside her, untouched: Bryn Harrow, whose name is kept in salt in Saltmere, and Linnet Crane, whose name is written in Quire's ink. The song never reached them. Now the river is rising, and Sera holds the light and counts the streets still lit.",
  },
];

export type EncounterId = 'oil' | 'ferry' | 'row' | 'clock' | 'court' | 'under' | 'guild' | 'road' | 'boss' | 'wake' | 'downs' | 'old' | 'salt' | 'glass' | 'quire' | 'bell';

/** Act I: the districts of Vell the party can still save, in the order the map lists them. */
export const DISTRICTS: Array<{
  id: EncounterId;
  name: string;
  kicker: string;
  title: string;
  body: string;
  saved: string;
  foes: string;
  x: number;
  y: number;
}> = [
  {
    id: 'ferry',
    name: 'THE FERRY STEPS',
    kicker: 'WHERE VELL WAS READ FROM THE WATER',
    title: 'A woman is burning the dead.',
    body: 'Odalys Fenn is lashing the drowned onto a pyre barge before the song can find them. Bell-headed things are coming down the steps, tolling for names nobody remembers. "If they\'re ash, they\'re kept," she says, not looking up. "If you want to stand there, stand downwind."',
    saved: 'The Ferry Steps stay lit. Odalys pays the ferryman with a stranger\'s name off her arm, and steps aboard with you. Odalys joins the party.',
    foes: 'Hollow Sentries, a Wick-man',
    x: 58,
    y: 30,
  },
  {
    id: 'row',
    name: "LAMPWRIGHTS' ROW",
    kicker: 'WHERE THE LAMPS WERE MADE',
    title: 'An old man is reading the houses.',
    body: 'An old man drifts down the Row an inch above the water, reading names off the broken shades. Every house he reads rises out of the river; when he stops, one slumps back. He doesn\'t look up. "Keep the light on the page, child. I\'m old, and the letters are small." Down the Row, smooth faces are turning toward the sound of him reading.',
    saved: 'Six houses stand on Lampwrights\' Row while he reads them. He will not come: "The Row stands only while I read it. Bring me back a street that can stand by itself, child, and I\'ll walk with you." Aubel\'s workshop is empty. A trail of wax drops runs toward the Oil Market.',
    foes: 'Smoothfaces, drawn to the reading',
    x: 16,
    y: 11,
  },
  {
    id: 'oil',
    name: 'THE OIL MARKET',
    kicker: 'WHERE THE POOR KEPT THEIR LAMPS',
    title: 'The wicks still burn.',
    body: 'Lamplighters tended the lamps of the poor here. When the names went out, some of them kept burning anyway, with nothing left to light. They walk between the vats now, wax running, looking for a name to hold.',
    saved: 'The Oil Market stays lit. Where Aubel went out, in the ash and the cooling wax, lies her knife: the Lampwright\'s Knife, that leaves nothing behind when it cuts. Sera takes it. With it she can cut a name into a dead lamp and light it again, and that is how a street is kept from here on. Linnet writes down three names before the water can take them.',
    foes: 'Wick-men',
    x: 26,
    y: 40,
  },
  {
    id: 'clock',
    name: 'THE CLOCK TOWER',
    kicker: 'THE STOPPED HOUR OVER THE RIVER',
    title: 'There has been no hour since the oldest lamp went out.',
    body: 'Hollow Sentries hold the bridges to the Court, and they move only on the hour. The clock stopped when the oldest lamp on the Court\'s wall went out, and nobody has climbed the tower since. Its gearworks are in the river now. At the top the great bell hangs still, and something is welded to it.',
    saved: 'The clock runs again. On the bridges to the Court, the Sentries have gone back to their posts.',
    foes: 'Hollow Sentries, Lamp-moths, the Hour-Keeper',
    x: 88,
    y: 50,
  },
  {
    id: 'court',
    name: 'THE COURT OF NAMES',
    kicker: 'THE DROWNED COURT',
    title: 'Vespera asks for nothing yet.',
    body: 'The cathedral where the Choir sang the Reading backwards. The river is in the nave now, over the pews, and every lamp on the walls is dark. Vespera is waiting at the altar.',
    saved: 'The Court folds back into its page.',
    foes: 'Hollow Sentries, the Choir Warden, Vespera, the Veil',
    x: 82,
    y: 15,
  },
];

/** The last page of Act I, after the Court. */
export const ACT_ONE_END = {
  kicker: 'END OF ACT I',
  title: 'One lamp, going downriver.',
  body: "Pell's ferry goes on down the river with five of them in it. Behind them eleven Lamplighters are keeping forty-one streets lit, and what is left of the city is all that holds Sera. Ahead of them, somewhere, the Choir is singing backwards.",
};

export const CODEX_HEROES: Array<{ key: HeroKey; title: string; text: string; quote: string }> = [
  {
    key: 'sera',
    title: 'SERA VELL · LANTERN KNIGHT',
    text: 'Tallest of the party by one cell, though Ilm\'s staff rises above her helm. Pauldrons six wide. Cloak flares left, never across the sword arm. The lantern at her right hip is the only warm light on her outline.',
    quote: '"Hold the light steady. Everything else is arithmetic."',
  },
  {
    key: 'bryn',
    title: 'BRYN HARROW · SALT-BARGE HAND',
    text: 'Broad and short, oilskin coat, a knit cap, salt crusting her sleeves. The barge hook is taller than she is, its head curled back like a question. Her name is kept in salt at home, so the Reading never reached it.',
    quote: '"At home we keep names in salt. Lamps seem very exposed."',
  },
  {
    key: 'linnet',
    title: 'LINNET CRANE · INK-CLERK',
    text: 'Narrowest of the party: a long clerk\'s coat, a bone collar, her hair pinned up, spectacles. A ledger in one hand and a quill in the other, fingertips black with ink. She copied the Reading as it went backwards.',
    quote: '"I write things down. It\'s the only thing my hands know."',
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
  {
    key: 'wren',
    title: 'WREN ASHGRAFT · GLASS GARDENER',
    text: 'Tall and narrow, in a violet gardener’s smock with the sleeves rolled. Both arms glass from the fingertips to the elbows, clear, with the light going through them; she can’t feel her hands. A long pruning hook. She hears the grafted dead, and tends them.',
    quote: '"They don’t want to be kept. They want to be remembered. It isn’t the same."',
  },
  {
    key: 'tollen',
    title: 'TOLLEN · A RINGER, WORN INTO HIS BELL',
    text: 'A Hollow Sentry who remembers being a man: a bell with no legs, hovering a hand above its own shadow, a ringer’s scarf still knotted where his neck was. His voice comes from the clapper. He rings his own name every dawn to stay himself, and slowly, heavily, he will stand in front of anything.',
    quote: '"TOL-LEN. TOL-LEN. …Still here. Good."',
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
    key: 'pruner',
    title: 'THE PRUNER',
    stats: 'HP 400 · ATK 40 · DEF 34 · MAG 52 · RES 38 · SPD 20',
    tell: 'The shears open wide before Cuts Back. The veil stills before Lament.',
    note: 'A Choir Warden with long glass shears where its censer was. It cuts away what has been grown on you: wards and haste first. Immune to silence, like any Warden.',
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
    key: 'wickman',
    title: 'WICK-MAN',
    stats: 'HP 54 · ATK 22 · DEF 14 · MAG 18 · RES 12 · SPD 20',
    tell: 'The flame gutters low before Gutter.',
    note: 'A Lamplighter whose name went out and who kept burning anyway. Wax runs where the face was. Its Gutter unmakes a little of whoever it touches. Fire does nothing; light does.',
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

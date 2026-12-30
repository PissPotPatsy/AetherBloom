import { lit } from './lit/index';
import { litPage } from './lit/stage';
import { countryCell, countryModel, countryUnder } from './lit/country';
import { Dir, anywhere, halts, hints, hit, press, route, said, onTouch } from './hands';
import { BOOK_PAGES, returnedCount } from './ledger';
import { litView } from './lit/view';
import { alone } from './talk';
import { audio } from './audio';
import { personaOf, voiceOfSpeaker } from './personality';
import { mapNames } from './mapnames';
import { Telling, readFresh } from './reading';
import { drawHero } from './art';
import { DayLight, drawFooting, drawVista } from './backdrops';
import type { HeroKey } from './data';
import { KIN } from './kin';
import { NAMES, learn } from './ledger';
import { COLS, INK, ROWS, Screen } from './render';
import { gaps, inv, lightBy, manaShare } from './shop';
import { REGION_LEVEL, TIER_LEVEL } from './levels';
import { OLD_PLACES, oldPlaceAt } from './oldplaces';
import { FIND_AFTER, LEADS, SIGNS, WATERS, Water, WaterId, packSize, waterAt } from './waters';
import { overhead, stormAt, stormTurn } from './storms';
import { Cell, HAMLETS, PLACES, Region, Terrain, WORLD_H, WORLD_W, cellAt, climateOf, world } from './world';
import { WeatherSet, weather } from './weather';

/**
 * The journey: the party walking the river country cell by cell on the world map. Every step the
 * day turns a little; now and then something happens: a fight with what lives there, the party
 * talking among themselves, a traveller with a rumour that becomes an errand, or a place seen for
 * the first time, shown in full and explained.
 */

// ------------------------------------------------------------------ what can happen

type Line = [HeroKey | string, string];

/** The party talking on the road, by region. Each is one short exchange. */
const BANTER: Partial<Record<Region, Line[][]>> = {
  vell: [
    [['sera', 'Count the lit windows with me.'], ['bryn', 'Nine.'], ['sera', 'Eleven. There’s two in the attics. Nobody looks up.']],
    [['linnet', 'Every street here has two names. (My map only has the old ones.)'], ['odalys', 'That’ll be why we’ve passed the same dead cat three times.']],
  ],
  reedways: [
    [['bryn', 'Stilts all the way out. And look at that lashing. There’s a granny knot holding up somebody’s kitchen.'], ['linnet', '(Could we stand somewhere else while you tell me?)']],
    [['odalys', 'The reeds are whispering.'], ['sera', 'They do that.'], ['odalys', 'They’re whispering names, Sera.']],
  ],
  downs: [
    [['odalys', "My mother's name is in one of these stones."], ['bryn', 'Which one?'], ['odalys', 'Third from the gate. I pressed it. Don’t ask me if it helped.']],
    [['linnet', 'The ash gets into everything.'], ['odalys', 'Shake your boots out before we leave. Some of that’s my aunts.']],
  ],
  saltmere: [
    [['odalys', 'You pickle your grandparents.'], ['bryn', 'We keep them. It’s not the same.'], ['odalys', '...It’s a bit the same.']],
    [['sera', 'I can still see the salt with my eyes shut.'], ['linnet', 'I’ve been writing with mine shut. (It’s legible.)']],
  ],
  orchard: [
    [['linnet', "Don't touch the trees."], ['bryn', "I wasn't going to."], ['linnet', 'You were. Everyone does. (It’s how the gardeners started.)']],
    [['sera', 'There’s a face in that one.'], ['odalys', 'There’s one in all of them. Keep walking.']],
  ],
  quire: [[['linnet', 'I used to be proud of this city. Every name written down and kept dry.'], ['sera', 'And now?'], ['linnet', "I still am, a bit. (I keep wondering who we left out.)"]]],
  bellwold: [[['bryn', 'You always know when it’s dawn, here.'], ['sera', 'How?'], ['bryn', "You’re up, you’ve one boot on, and you can’t hear yourself swear."]]],
  wilds: [
    [['sera', 'No lamps out here.'], ['bryn', 'No names either. Just the road.'], ['linnet', 'The road has a name.'], ['bryn', 'Does it?'], ['linnet', 'The Road. (I was hoping for more as well.)']],
    [['odalys', 'Smell that? Somebody’s frying onions.'], ['sera', 'It smells like before.']],
  ],
  mouth: [[['linnet', 'It’s widest here. I measured it. (I ran out of string.)'], ['sera', 'I’ve got some string.']]],
  still: [[['bryn', 'Nobody’s so much as borrowing an egg.'], ['linnet', 'They think if they keep still enough, nothing will change.'], ['sera', 'Does it work?'], ['linnet', 'Look around.']]],
  sea: [[['sera', 'Vell is under there somewhere.'], ['odalys', 'So is everything. Row.']]],
};

/** A place, the first time the party comes to it: shown in full, with what it is. */
const SIGHTS: Record<string, string> = {
  hall: "The Lamplighters' Hall. Sera grew up under this roof, among ladders and oil and the smell of hot brass. Every lamp the order tends has its name on a board inside, and someone still dusts the boards.",
  row: "Lampwrights' Row, where the shades are cut. The lantern-makers cut every name in Vell but their own: it was bad luck, they said. It was the first street to go dark.",
  market: 'The Oil Market: barges and vats, and the poor quarter round them. Under the vats a stair goes down to the lines that feed every lamp in the city.',
  steps: 'The Ferry Steps. At dusk the ferrymen used to stand here and read the city from the water, window by window, like a page.',
  court: 'The Court of Names. Every lantern-name in Vell was written here once, and sung once a year. On the last night it was sung backwards.',
  clock: 'The Clock Tower, stopped at the hour the lamps went out. Nobody has wound it. Nobody wants to know what time it would say.',
  bridge: "The Lamplighters' Bridge. Agnes Crane kept its lamp for fifty years and then asked for her line to be cut. \"I've seen enough bridges.\"",
  tollhouse: 'The Tollhouse, on its stilts, where every fare on the river ends up. The fare is a name, and always has been. The Ferrymen pin them up and do not read them.',
  reedways: 'The Reedways: a town on stilts in a sea of reeds. The houses are built to be drowned and built again. The people here have always expected the water.',
  kilnhold: 'The Kilnhold. Standing stones pressed with ash, a name burned into each. Ash cannot be unwritten: it can no longer change.',
  greatkiln: 'The Great Kiln. The Downs burn their names here so the Choir cannot unsing them. It has not gone out in two hundred years, and it is getting hungrier.',
  watchtower: 'The Watchtower over the moor. From the top you can see the river all the way to the sea, and on clear nights the rose window of the Drowned Choir, still burning.',
  cinder: "Cinder's camp. The Nameburnt burned their own names to hide from the Choir. They are gentle, and charcoal-dark, and they cannot remember what they were afraid of.",
  brinehouses: 'The Brine-Houses. Saltmere keeps its elders in tanks of green water and visits them on feast days. Some of them still nod.',
  saltmere: 'Saltmere: pans of salt to the edge of sight, white enough to hurt. Salt keeps. That is the whole of what they believe.',
  motherpane: "The Mother Pane, the first glass tree, grafted with the orchard's first dead. Stand close and you can see their faces in the facets. They can see you.",
  orchard: 'The Glass Orchard. The dead are grafted into crystal trees here and kept forever. The gardeners turn to glass from the fingertips in.',
  quire: 'Quire, the city of scribes, built over a glass canal. Every name in the world is written down here, in ink: the weakest hold of all.',
  stacks: 'The Stacks: the register of every name, shelf on shelf. The ink is fading from the bottom rows, where the damp gets in.',
  lanternroom: "The Lantern Room. The scribes read by a lamp that has burned since Quire was founded. The name on its shade is the city's own.",
  bellwold: 'The Bellwold: hill towns crowded with bell towers. Every name is rung at dawn and dusk so the air remembers it. The air is getting tired.',
  everbell: 'The Ever-Bell, bigger than a house, every name in the river country cut round its lip. When it rings, the whole valley says everyone at once.',
  choir: "The Drowned Choir. The rose window still burns above the water. Under it the singers' veils move with nobody inside them.",
  still: 'The Still, an island where nothing changes. Nobody visits anybody. They believe that if they keep still enough, the Choir will not notice them.',
  inksea: 'The Ink Sea, where unmade names wash up. The water is black and full of letters, and some of them are trying to spell something.',
  edge: "The Sea's Edge. Past here the world has not been sung yet.",
};

/** An errand: someone on the road says something, and it leads somewhere. */
interface Errand {
  id: string;
  who: string;
  regions: Region[];
  says: string[];
  /** One line for the rumours list. */
  rumour: string;
  at: { x: number; y: number };
  place: string;
  arrive: string[];
  fight?: { foes: string[]; lead: string; names?: string[] };
  /** A name the errand puts in the ledger. */
  name?: string;
  marks: number;
  item?: string;
  done: string;
}

const hamlet = (name: string): { x: number; y: number } => {
  const h = HAMLETS.find((v) => v.name === name)!;
  // The cell the hamlet's middle is in (rounding up put four errands in the field beside their hamlet).
  return { x: Math.floor(h.x), y: Math.floor(h.y) };
};

export const ERRANDS: Errand[] = [
  {
    id: 'ferrowlamp', who: 'A BARGEWOMAN', regions: ['vell', 'reedways'],
    says: ['There’s a lamp still lit in Ferrow Green, in a house where everyone’s gone.', 'Nobody’s feeding it. Nobody knows whose it is. I row past it every night and I can’t stand it.'],
    rumour: 'A lamp lit in an empty house at Ferrow Green.', at: hamlet('Ferrow Green'), place: 'FERROW GREEN',
    arrive: ['The house is empty, the door off its hinges. On the sill a lamp burns with no oil in it.', 'The name on the shade is PIP LISLE. Five years old. His mother still trims it, wherever she is.'],
    name: 'pip', marks: 60, item: 'oil', done: 'The lamp goes out, gently, as if it had been waiting for someone to read it.',
  },
  {
    id: 'moths', who: "A LAMPLIGHTER'S APPRENTICE", regions: ['vell', 'wilds'],
    says: ['The moths are thick at Wickham Lees. Thick as snow.', 'They only come to held names. Something there is holding a great many.'],
    rumour: 'Moths thick as snow at Wickham Lees.', at: hamlet('Wickham Lees'), place: 'WICKHAM LEES',
    arrive: ['In the middle of the green, a lantern on a post, still lit, its shade cut with forty names.', 'Somebody hung every name in the village on it before they left. The moths have found it.'],
    fight: { foes: ['lampmoth', 'lampmoth', 'lampmoth'], lead: 'The moths turn from the lantern to yours.' },
    marks: 120, done: 'The forty names burn on in the village lantern, steadier now. Someone will come back for them.',
  },
  {
    id: 'heron', who: "A FISHERMAN'S WIDOW", regions: ['reedways', 'wilds', 'mouth'],
    says: ['Something stands in the shallows at Heron Bend. Too tall. It wears my husband’s coat.', 'His name was Tam Garrow. If it’s him, tell him I set his place every night. If it isn’t, bring me the coat.'],
    rumour: "Something in Tam Garrow's coat at Heron Bend.", at: hamlet('Heron Bend'), place: 'HERON BEND',
    arrive: ['It stands in the shallows with its back to you, quite still, in a fisherman’s coat that is far too short for it.'],
    fight: { foes: ['heronthing'], lead: 'It turns. There is nothing of a face, only the coat.', names: ['kin_garrow'] },
    name: 'kin_garrow', marks: 130, done: 'The coat lies folded on the bank. You take it back to her. She does not ask.',
  },
  {
    id: 'bellriver', who: "A BELL-RINGER'S DAUGHTER", regions: ['bellwold', 'wilds'],
    says: ["My father's bell fell from the tower at Thornbury and rolled into the river.", 'It is still ringing. I can hear it at night, under the water, saying his name.'],
    rumour: 'A fallen bell ringing in the river at Thornbury.', at: hamlet('Thornbury'), place: 'THORNBURY',
    arrive: ['The river goes round a bend below the tower. Something under the water is ringing, very slowly, the same name over and over.'],
    fight: { foes: ['bellshard', 'bellshard'], lead: 'The bell has broken. Its pieces come up out of the water, still ringing.' },
    marks: 150, item: 'tonic', done: 'The ringing stops. Upstream, his daughter will hear it stop, and know.',
  },
  {
    id: 'ashstone', who: 'A CHILD OF THE NAMEBURNT', regions: ['downs'],
    says: ["There's a stone at Ashby Rood with my mother's ash in it.", 'The crows took the top off it to get at the embers. I can’t reach to put it back.'],
    rumour: 'Crows at a name-stone at Ashby Rood.', at: hamlet('Ashby Rood'), place: 'ASHBY ROOD',
    arrive: ['The stone stands on its own at the edge of the moor, its cap-stone thrown down in the heather.', 'Black birds sit on it in a row, picking at the last warm ash.'],
    fight: { foes: ['embercrow', 'embercrow', 'embercrow'], lead: 'The crows lift, all at once, toward the lantern.' },
    marks: 110, done: 'You set the cap-stone back. Her mother’s name is still in there: nobody can read it, and nobody can take it.',
  },
  {
    id: 'salter', who: 'A SALTMERE GRANDSON', regions: ['saltmere'],
    says: ['Grandmother Salter climbed out of her tank and walked down to the pans.', 'Will you bring her back? Gently. She only wanted to see them.'],
    rumour: 'Grandmother Salter wandering the salt pans.', at: { x: PLACES.saltmere.x, y: PLACES.saltmere.y }, place: 'THE SALT PANS',
    arrive: ['She is standing on the pans in the evening, quite still, salt drying white on her shoulders.', '"Oh," she says, when she sees you. "Have you come to put me back?"'],
    fight: { foes: ['brined'], lead: 'She apologises, and reaches for you anyway. Say her name and she might remember herself.', names: ['kin_salter'] },
    marks: 100, done: 'She walks back with you, slowly, and lets herself be helped into the tank. "Thank you," she says. "It was very white."',
  },
  {
    id: 'cutpages', who: 'A CLERK ON THE ROAD', regions: ['quire', 'wilds'],
    says: ['Somebody is cutting names out of the register at the Stacks.', 'The pages come out with little windows in them. I have counted three hundred.'],
    rumour: 'Names cut out of the register at the Stacks.', at: { x: PLACES.stacks.x, y: PLACES.stacks.y }, place: 'THE STACKS',
    arrive: ['Between the shelves, the sound of shears. Paper falls like snow, each scrap a name with nothing round it.'],
    fight: { foes: ['censorling', 'inkscribe'], lead: 'A censorling turns from the shelf. Its clerk dips a quill.' },
    marks: 160, item: 'draught', done: 'You gather the cut names into an envelope. Someone in Quire will know where each one goes.',
  },
  {
    id: 'seedling', who: 'A GARDENER WITH GLASS FINGERS', regions: ['orchard'],
    says: ['Under the Mother Pane there is a seedling walking. It is my son’s graft.', 'Don’t hurt it if you can help it. He never would stay in bed either.'],
    rumour: "A gardener's son's graft walking under the Mother Pane.", at: { x: PLACES.motherpane.x, y: PLACES.motherpane.y }, place: 'THE MOTHER PANE',
    arrive: ['Among the roots of the great glass tree, small things of glass walk in circles, ringing faintly when they touch.'],
    fight: { foes: ['shardling', 'shardling'], lead: 'They turn their points toward the light.' },
    marks: 140, done: 'One seedling stays still when the rest are broken. You plant it in the shade of the Mother Pane. It stays.',
  },
  {
    id: 'shoresister', who: 'A MAN FROM THE STILL', regions: ['still', 'wilds'],
    says: ['My sister has stood on the shore at Low Sedge for a week. She will not come in.', 'She says she is waiting to be told her name.'],
    rumour: 'A woman waiting on the shore at Low Sedge.', at: hamlet('Low Sedge'), place: 'LOW SEDGE',
    arrive: ['She is standing at the water’s edge with her shoes in her hand.', 'You tell her what her brother calls her: Nell. She laughs, as if she had only forgotten where she put it, and walks home.'],
    marks: 80, done: 'Her brother will not believe you did nothing but say it.',
  },
];


/** How dangerous a country is, as a level: the level of the hardest thing that lives there. */
export function dangerOf(region: Region): number {
  if (REGION_LEVEL[region]) return REGION_LEVEL[region];
  return TIER_LEVEL[Math.max(1, ...kinFor(region).map((id) => KIN[id]?.tier ?? 1))];
}

/** The company's level, for comparing with a country's danger: the four who walk the road. */
/** Who is on the road now. main.ts sets it from the roster, so the road counts Ilm, Wren and Tollen, and stops counting whoever has gone. */
let roadCompany: HeroKey[] = ['sera', 'bryn', 'linnet', 'odalys'];
export function setRoadCompany(keys: HeroKey[]): void {
  if (keys.length) roadCompany = [...keys];
}

export function companyLevel(): number {
  const keys = roadCompany;
  return Math.round(keys.reduce((n, k) => n + (inv.levels[k]?.lv ?? 1), 0) / keys.length);
}

const REGION_LABEL: Partial<Record<Region, string>> = { downs: 'the Ember Downs', reedways: 'the Reedways', saltmere: 'Saltmere', orchard: 'the Glass Orchard', quire: 'Quire', bellwold: 'the Bellwold', wilds: 'the river country', mouth: 'the river mouth', sea: 'the drowned sea', still: 'the Still', inksea: 'the Ink Sea', edge: 'the Sea’s Edge', vell: 'Vell' };

/** What lives where: the creatures a fight in each region draws from. */
function kinFor(region: Region): string[] {
  const list = Object.values(KIN)
    // The drowned are the Flood's: before it, the river mouth has only what the river always had.
    .filter((k) => k.regions.includes(region) && (k.tier < 4 || world.act >= 3))
    .map((k) => k.id);
  if (region === 'vell') list.push('wickman', 'sentry');
  if (region === 'mouth' || region === 'edge') list.push('echo');
  return list.length ? list : ['smoothface'];
}

// ------------------------------------------------------------------ the journey

/** Whether the story has seen a dawn yet (Chapter 8). */
let morning = true;
export const setRoadMorning = (on: boolean): void => {
  morning = on;
};
const LIGHTS: DayLight[] = ['dusk', 'night', 'night', 'dawn', 'day', 'day'];
const BLOCKED: Terrain[] = ['sea', 'inksea', 'edge', 'reef'];

export type JourneyOut = { kind: 'fight'; foes: string[]; lead: string; place: string; names?: string[]; level?: number; water?: WaterId } | { kind: 'find'; water: WaterId } | { kind: 'boss'; id: string } | { kind: 'shop'; keeper: 'tamsin' } | { kind: 'dive' } | { kind: 'land'; isle: 'kiln' | 'tollhouse' | 'reef' | 'shoal' | 'shards' | 'saltmere' | 'still' | 'choir' | 'inksea' | 'first' | 'edge' } | { kind: 'leave' } | null;

/** Who waits at a place on the road, the first time the party comes to it. */
export const ROAD_BOSSES: Record<string, { id: string; intro: Line[] }> = {
  clock: { id: 'hourkeeper', intro: [['', 'The Clock Tower. Flooded gearworks, and above them the great bell, quite still.'], ['bryn', 'Something is welded to it.'], ['sera', 'It moves on the hour. Count the chimes.']] },
  // Hesk at the Great Kiln is Chapter 9's now (walk.ts, Walk.downs), not the road's.
  // The Censor in the Stacks is Chapter 12's now (walk.ts, Walk.quire), not the road's.
  // The Concordance under the Ever-Bell is Chapter 14's now (walk.ts, Walk.breaking), not the road's.
};

export interface JourneySnap {
  x: number;
  y: number;
  steps: number;
  heard: string[];
  done: string[];
  seen: string[];
  beaten?: string[];
  /** Aboard the Quiet: cells sailed, whether Pell has said about the lantern, where she last tied up, and the fights won in each water. */
  sea?: { aboard: number; told: boolean; land: [number, number, string] | null; wins: Record<string, number> };
}

/** Cells sailed before anything comes up at all: long enough to learn the boat. */
const LEARN_BOAT = 16;
/** And cells between one thing and the next, at the least. */
const BREATHING = 5;

export class Journey {
  x = PLACES.steps.x;
  y = PLACES.steps.y;
  steps = 0;
  heard = new Set<string>();
  /** Bosses met on the road and beaten. */
  beaten = new Set<string>();
  done = new Set<string>();
  seen = new Set<string>(['steps']);
  /** What is on screen besides the map: someone talking, a place shown, or the view from here. */
  mode: 'map' | 'talk' | 'sight' | 'look' | 'memory' = 'map';
  /** A step into a country far above the company, waiting on the player's word. */
  private ask: { dx: number; dy: number; region: Region } | null = null;
  /** Countries the player has chosen to walk into anyway. */
  private braved = new Set<Region>();
  /** The same for the waters: a course into a far deeper one, waiting on the player's word, and the ones already chosen. */
  private askSea: { dx: number; dy: number; water: Water } | null = null;
  private bravedSea = new Set<WaterId>();
  /** What has seen the lantern and is coming up toward it: met, or let go by with the lantern covered. */
  trouble: { foes: string[]; water: Water } | null = null;
  /** The water a fight is on in, to go back to. */
  private fighting: WaterId | null = null;
  /** Cells sailed aboard the Quiet, and since the last thing came up. */
  aboard = 0;
  private sinceTrouble = 0;
  /** Pell has said what the lantern is, out here. */
  private told = false;
  /** Where the Quiet last tied up: a loss at sea ends there. */
  private lastLand: [number, number, string] | null = null;
  /** Fights won in each water, and (from the story, main.ts) the things the outer ones have already shown. */
  wins: Partial<Record<WaterId, number>> = {};
  finds = new Set<string>();
  /** A chapter is under way between two landings: nothing comes up. Set by main.ts from the story. */
  calm = false;
  private lines: Array<{ who: string; text: string }> = [];
  /** Which of the lines is being shown. */
  lineAt = 0;
  private sightOf: string | null = null;
  /** The place being shown for the first time, if one is. */
  get showing(): string | null {
    return this.mode === 'sight' ? this.sightOf : null;
  }
  /** Which line is being said, and how many letters of it have been. */
  private said: { who: string; text: string } | null = null;
  private reveal = 0;
  private readonly telling = new Telling();
  /** The line on the page, if it is one that is said a letter at a time. A new one starts from its first letter. */
  private get line(): { who: string; text: string } | null {
    const line = this.mode === 'talk' || this.mode === 'memory' ? this.lines[this.lineAt] ?? null : null;
    if (line !== this.said) {
      this.said = line;
      this.reveal = 0;
    }
    return line;
  }
  /** Whether there is more of it to come. */
  private get printing(): boolean {
    const line = this.line;
    return !!line && this.reveal < line.text.length;
  }

  /** Whoever is talking goes on talking, in their own voice; the drowned, telling it, from under the planks. `at once`: nothing on the page is to move. */
  update(dt: number, atOnce = false): void {
    const line = this.line;
    if (!line) this.telling.rest();
    if (!line || !this.printing) return;
    if (atOnce) this.reveal = line.text.length;
    const before = Math.floor(this.reveal);
    this.reveal = this.telling.tell(line, this.reveal, dt, personaOf(line.who)?.pace ?? 1);
    if (Math.floor(this.reveal) > before && line.text[before] !== ' ') audio.voice(voiceOfSpeaker(line.who), this.mode === 'memory' && !!line.who);
  }

  /** Somebody's head is beside the words, or on its way out of the light. */
  private met = false;
  /** The errand whose fight is on, to finish when the party comes back. */
  pending: string | null = null;
  private after: (() => void) | null = null;
  private rng = Math.random;
  note = '';

  get light(): DayLight {
    const l = LIGHTS[Math.floor(this.steps / 8) % LIGHTS.length];
    // Until the city is behind them there has been no morning in this story to walk in.
    return morning ? l : l === 'dawn' ? 'dusk' : l === 'day' ? 'night' : l;
  }

  get cell() {
    return cellAt(this.x, this.y, world.act);
  }

  snapshot(): JourneySnap {
    return { x: this.x, y: this.y, steps: this.steps, heard: [...this.heard], done: [...this.done], seen: [...this.seen], beaten: [...this.beaten], sea: { aboard: this.aboard, told: this.told, land: this.lastLand, wins: { ...this.wins } as Record<string, number> } };
  }

  static restore(s: JourneySnap): Journey {
    const j = new Journey();
    j.x = s.x;
    j.y = s.y;
    j.steps = s.steps;
    j.heard = new Set(s.heard);
    j.done = new Set(s.done);
    j.seen = new Set(s.seen);
    j.beaten = new Set(s.beaten ?? []);
    if (s.sea) {
      j.aboard = s.sea.aboard ?? 0;
      j.told = !!s.sea.told;
      j.lastLand = s.sea.land ?? null;
      j.wins = { ...(s.sea.wins ?? {}) };
    }
    return j;
  }

  /** Back from a boss on the road. */
  afterBoss(id: string, won: boolean): void {
    if (won) {
      this.beaten.add(id);
      inv.marks += 200;
      this.say([['', 'It is quiet there now. +200 marks.']]);
    } else this.afterFight(false);
  }

  /** Back from a fight: finish an errand that was fought for, or say the road is quiet. */
  afterFight(won: boolean): void {
    const e = this.pending ? ERRANDS.find((v) => v.id === this.pending) : null;
    this.pending = null;
    if (this.fighting) {
      this.afterWater(this.fighting, won);
      return;
    }
    if (!won) {
      // A loss on the road: they come to at the last place they knew, a little poorer.
      const at = this.leftVell ? PLACES.reedways : PLACES.steps;
      this.x = at.x;
      this.y = at.y;
      inv.marks = Math.max(0, inv.marks - 30);
      this.say([['', this.leftVell ? 'They come to on the landing at the Reedways, with no memory of the road back. Someone has gone through their pockets.' : 'They come to on the Ferry Steps, with no memory of the road back. Someone has gone through their pockets.']]);
      return;
    }
    if (e) this.finish(e);
  }

  /** Back from what came up out of a water. */
  private afterWater(id: WaterId, won: boolean): void {
    this.fighting = null;
    this.sinceTrouble = 0;
    if (!won) {
      // As on the road: they come to at the last place they knew, rested and a little poorer.
      const [x, y, name] = this.lastLand ?? this.shoalWater();
      this.x = x;
      this.y = y;
      inv.marks = Math.max(0, inv.marks - 30);
      this.say([['', `They come to in the bottom of the boat, tied up off ${name}. Pell is wringing out Sera’s coat. He does not say what he gave for them.`]]);
      return;
    }
    this.wins[id] = (this.wins[id] ?? 0) + 1;
    const w = WATERS[id];
    if (!w.find || this.finds.has(id) || (this.wins[id] ?? 0) < FIND_AFTER) return;
    // An outer water, fought in long enough, shows what it has: somebody's side of it, and the thing itself.
    const lines = [...w.find.lines, ['', w.find.finder && !this.isAboard(w.find.finder[0]) ? w.find.finder[1] : w.find.lootLine] as [string, string]];
    this.lines = lines.map(([who, text]) => ({ who, text }));
    this.lineAt = 0;
    this.mode = 'memory';
    this.after = () => (this.out = { kind: 'find', water: id });
  }

  /** The water off the Shoal, where the Quiet was first put on the sea. */
  private shoalWater(): [number, number, string] {
    const at = [this.x, this.y];
    this.launchNear(PLACES.everbell.x, PLACES.everbell.y);
    const out: [number, number, string] = [this.x, this.y, 'the Shoal'];
    [this.x, this.y] = at;
    return out;
  }

  /** Whether anything can come up yet: the boat has been learned, and no chapter is between two landings. */
  get awake(): boolean {
    return this.quiet && !this.calm && this.aboard >= LEARN_BOAT;
  }

  /** Something has seen the lantern. It is seen coming, and the company says what to do about it. */
  private comesUp(w: Water): void {
    const n = packSize(roadCompany.length, this.rng());
    const packs = w.packs.filter((p) => p.length === n);
    const list = packs.length ? packs : w.packs.filter((p) => p.length <= n);
    const foes = list[Math.floor(this.rng() * list.length)] ?? w.packs[0];
    this.trouble = { foes, water: w };
    const pell: Line[] = this.told ? [] : [['PELL', 'Nothing out here can see this boat. Nobody ever gave her a name.'], ['PELL', 'That lamp, though. That they can see.']];
    this.told = true;
    this.say([['', SIGNS[foes[0]] ?? 'Something is coming up toward the lantern.'], ...pell, ['', this.troubleLine(w)]]);
  }

  private troubleLine(w: Water): string {
    return `Danger ${w.level}; the company is level ${companyLevel()}.      Z  let it come        X  cover the lantern, and lie still`;
  }

  private finish(e: Errand): void {
    this.done.add(e.id);
    inv.marks += e.marks;
    lightBy(5);
    if (e.item) inv.items[e.item] = (inv.items[e.item] ?? 0) + 1;
    // (Tam Garrow is read, and may be given back, in the fight that ends his errand: he is in the ledger already then.)
    const fresh = !!e.name && learn(e.name);
    const got = `+${e.marks} marks${e.item ? `, and a ${e.item === 'oil' ? 'flask of lamp oil' : e.item === 'tonic' ? 'Lantern Tonic' : e.item === 'draught' ? 'Tallow Draught' : e.item}` : ''}${fresh ? `. ${NAMES[e.name!]?.name ?? ''} goes into the ledger` : ''}.`;
    audio.scene('errandEnd', ERRANDS.indexOf(e));
    if (fresh) window.setTimeout(() => audio.sfx('nameRead'), 2100);
    this.say([['', e.done], ['', got]]);
  }

  private say(lines: Line[], then?: () => void): void {
    this.lines = lines.map(([who, text]) => ({ who: who ? (who.length < 8 ? who.toUpperCase() : who) : '', text }));
    this.lineAt = 0;
    this.mode = 'talk';
    this.after = then ?? null;
  }

  /** One step: where it lands, and what happens there. */
  /** Act III: the company is aboard the Quiet, Pell's ferry, which sails the sea the Flood left. Set by main.ts from the story. */
  quiet = false;
  /** Chapter 8 is done: the company has left Vell, and a lost fight ends at the Reedways, not back in the city. Set by main.ts from the story. */
  leftVell = false;
  /** The islands of the sea whose chapters are written: open to land on, or done and left alone. Set by main.ts from the story. */
  isles: Record<string, 'open' | 'done' | undefined> = {};
  /** After the First Name: the Quiet can go down over any water, not only the shallows. */
  deep = false;
  /** Cells a side story is pointing at, marked on the sea like an errand. Set by main.ts from the story. */
  wants: Array<[number, number]> = [];
  /** The Book of Returned Names: where what each one lost lies, marked once the book is open, and whether it was found. Set by main.ts. */
  traces: Array<[number, number, boolean]> = [];
  /** What looking around here turns up, asked of main.ts as the company stops (a trace, found or remembered). */
  onLook: ((x: number, y: number) => string) | null = null;
  /** Whether one of the company is aboard. Set by main.ts. */
  isAboard: (key: string) => boolean = () => true;
  private lookNote = '';
  /** Relighting Vell: its forty-one streets on the sea, and how many of each street's three lamps are lit. Set by main.ts. */
  streets: Array<[number, number, number]> = [];

  /** Put the Quiet on the water nearest a place (the shoal Sera woke on is inland of its own island). */
  launchNear(px: number, py: number): void {
    let best: [number, number] | null = null;
    let bd = Infinity;
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        const t = cellAt(x, y, 3).terrain;
        if (t !== 'sea' && t !== 'shallows') continue;
        const d = Math.hypot(x - px, y - py);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    }
    if (best) [this.x, this.y] = best;
  }

  /** A cell sailed: where it goes, whether that ties the boat up somewhere, and whether anything comes up. */
  private sail(nx: number, ny: number): JourneyOut {
    const lv = companyLevel();
    const from = waterAt(this.x, this.y);
    const to = waterAt(nx, ny);
    // Into a water far deeper than the company: say so first, as the road does, and let them put about.
    if (this.awake && to && to.id !== from?.id && to.level >= lv + 5 && !this.bravedSea.has(to.id)) {
      this.askSea = { dx: nx - this.x, dy: ny - this.y, water: to };
      this.say([
        ['', `Ahead is ${to.said}. What lives there is danger ${to.level}; the company is level ${lv}.`],
        ['PELL', to.level >= lv + 12 ? 'I’ve poled over that. I didn’t look down.' : 'It’s deeper than you are. I’ll go if you say.'],
        ['', 'Z  go on anyway        X  put about'],
      ]);
      return null;
    }
    const was = [this.x, this.y];
    const out = this.sailTo(nx, ny);
    const moved = this.x !== was[0] || this.y !== was[1];
    const c = cellAt(nx, ny, world.act);
    if (out?.kind === 'land') {
      const name = c.name.replace(/^The /, 'the ').replace(/, on its stilts$/, '');
      this.lastLand = [this.x, this.y, name];
      inv.mana = {};
      return out;
    }
    if (!moved) {
      // Any shore will do to lie up under: no landing, but a night's rest, as at a Waystone.
      if (['island', 'reef', 'cathedral'].includes(c.terrain) && Object.keys(inv.mana).length) {
        inv.mana = {};
        this.note = `${c.name}. They do not land. They lie up under it for the night, and their mana comes back.`;
      }
      return out;
    }
    if (out) return out;
    this.aboard += 1;
    // A lamp under the water, over a hamlet or a named place, is still a lamp kept lit for travellers.
    if ((c.landmark || c.name.startsWith('Drowned ') && c.region !== 'vell') && c.terrain === 'shallows' && Object.keys(inv.mana).length) {
      inv.mana = {};
      this.note = `${c.name}, and a Waystone still lit down in it. They lie over the light for the night, and their mana comes back.`;
    }
    this.sinceTrouble += 1;
    if (!to || this.mode !== 'map' || !this.awake || this.sinceTrouble < BREATHING) return null;
    const rate = (c.terrain === 'shallows' ? 0.09 : 0.12) + (this.light === 'night' ? 0.04 : 0) + (to.outer ? 0.05 : 0);
    if (this.rng() < rate) this.comesUp(to);
    return null;
  }

  /** A step aboard the Quiet: the sea and the shallows are hers; the reef, the Ink Sea and the edge are not; the islands open as their chapters are written. */
  private sailTo(nx: number, ny: number): JourneyOut {
    const to = cellAt(nx, ny, world.act);
    if (to.name === 'The Kiln Island' && this.isles.kiln) return { kind: 'land', isle: 'kiln' };
    if (to.terrain === 'reef' && this.isles.reef) return { kind: 'land', isle: 'reef' };
    if (to.name === 'The Bell Shards' && to.terrain === 'island' && this.isles.shards === 'open') return { kind: 'land', isle: 'shards' };
    // Saltmere, once any three have been found: Bryn is there. Before that, and afterwards, Pell only stands off it.
    if (to.name === 'Saltmere Island' && this.isles.saltmere) {
      if (this.isles.saltmere === 'open') return { kind: 'land', isle: 'saltmere' };
      this.note = 'Saltmere, with the doors standing open. Isk Marrow lifts a boat-hook to them from the steps.';
      return null;
    }
    // The Sea's Edge, once the Leviathan is read: where the first names were sung. The last landing.
    if (to.terrain === 'edge') {
      if (this.isles.edge === 'open') return { kind: 'land', isle: 'edge' };
      this.note = "The Sea's Edge. Past here the world has not been sung yet. Pell will not go nearer.";
      return null;
    }
    // The Ink Sea, once Vespera is with them: Pell will go out over it as far as the islands of letters.
    if (to.terrain === 'inksea') {
      if (this.isles.inksea === 'open') return { kind: 'land', isle: 'inksea' };
      // The First Name: the clear water, going down.
      if (this.isles.first === 'open') return { kind: 'land', isle: 'first' };
      this.note = this.isles.inksea === 'done' ? 'The Ink Sea, with the slick of letters on it gone still.' : 'The Ink Sea. Pell looks at it for a while, and turns the bow. “Not with the company you’ve got.”';
      return null;
    }
    // The Drowned Choir, once the Still has been and gone: its doors stand open at the river's mouth.
    if (to.terrain === 'cathedral' && to.name === 'The Drowned Choir') {
      if (this.isles.choir === 'open') return { kind: 'land', isle: 'choir' };
      this.note = this.isles.choir === 'done' ? 'The Drowned Choir, with its window dark and its doors open. Nothing is singing.' : 'The Drowned Choir, with its doors shut. “The other islands first, child,” says Pell. “Then the Still. Then here.”';
      return null;
    }
    // The Still, once everyone has been found and the Choir has stood up. Before that Pell will not go near it.
    if (to.region === 'still' && to.terrain === 'island') {
      if (this.isles.still === 'open') return { kind: 'land', isle: 'still' };
      this.note = this.isles.still === 'done' ? 'The Still. A candle is burning in the last house, in daylight.' : 'The Still. Pell takes the Quiet wide of it. "Everyone who ties up there stays."';
      return null;
    }
    // The Shoal's own cell is inland of its island: any shore of that island will do to land on.
    if (this.isles.shoal === 'open' && to.terrain === 'island' && Math.hypot(nx - PLACES.everbell.x, ny - PLACES.everbell.y) < 4.7) return { kind: 'land', isle: 'shoal' };
    if (to.name.startsWith('The Tollhouse') && this.isles.tollhouse) {
      if (this.isles.tollhouse === 'open') return { kind: 'land', isle: 'tollhouse' };
      this.note = 'The Tollhouse, on its stilts. Pell lifts one hand to it, and poles on.';
      return null;
    }
    if (to.terrain !== 'sea' && to.terrain !== 'shallows') {
      this.note =
        to.terrain === 'reef'
            ? 'The reef. Pell will not take the Quiet over it.'
            : `${to.name}. Pell holds the Quiet off it with the pole. “Not that one. Not yet.”`;
      // A named place is still seen, the first time, from the water.
      if (to.landmark && SIGHTS[to.landmark] && !this.seen.has(to.landmark)) {
        this.seen.add(to.landmark);
        this.sightOf = to.landmark;
        this.mode = 'sight';
        this.lines = [{ who: to.name.toUpperCase(), text: SIGHTS[to.landmark] }];
        this.lineAt = 0;
        this.after = null;
      }
      return null;
    }
    this.x = nx;
    this.y = ny;
    // (Sailed over is seen.)
    if (to.landmark) this.seen.add(to.landmark);
    this.steps += 1;
    weather.climate(this.air(to));
    this.note = this.storm(to) || (to.terrain === 'shallows' ? `${to.name}, a long way under the keel. Z  dive.` : this.deep && to.terrain === 'sea' ? 'Open water, and the Quiet can go down through it. Z  dive.' : '');
    return null;
  }

  /** The weather over a cell of the road, now. */
  air(c: Cell): WeatherSet {
    return overhead(climateOf(c, world.story), c, this.steps);
  }

  private dark = 0;
  private darkT = -9;
  /** How far a storm has closed over the map: it comes on and goes off a little behind the steps. */
  private gloom(t: number): number {
    const to = this.air(this.cell).storm ? stormAt(this.steps) : 0;
    const dt = t - this.darkT;
    this.darkT = t;
    if (dt < 0 || dt > 1) this.dark = to;
    else this.dark += Math.max(-dt * 0.4, Math.min(dt * 0.4, to - this.dark));
    return this.dark;
  }

  /** A storm heard, or come overhead, on this step: its first stroke, and what is said of it. */
  private storm(to: Cell): string {
    const turn = stormTurn(climateOf(to, world.story), to, this.steps);
    if (!turn) return '';
    weather.bolt(turn === 'heard' ? 1 : 0.1);
    const water = to.terrain === 'sea' || to.terrain === 'shallows';
    if (turn === 'heard') return water ? 'Thunder, a long way off over the water.' : 'Thunder, a long way off.';
    return water ? 'The storm is over the boat.' : 'The storm is overhead.';
  }

  private step(dx: number, dy: number): JourneyOut {
    const nx = Math.max(0, Math.min(WORLD_W - 1, this.x + dx));
    const ny = Math.max(0, Math.min(WORLD_H - 1, this.y + dy));
    // Walking into the edge of the world is not a step: no day turns, and nothing comes.
    if (nx === this.x && ny === this.y) return null;
    // Nothing at sea can see a boat that was never named. The lantern in her bow, they can (sail, comesUp).
    if (this.quiet) return this.sail(nx, ny);
    const to = cellAt(nx, ny, world.act);
    if (BLOCKED.includes(to.terrain)) {
      this.note = to.terrain === 'edge' ? 'Past here the world is not sung yet.' : 'Open water. There is no road across it.';
      return null;
    }
    // Into a country far beyond the company: say so first, and let them turn back.
    const danger = dangerOf(to.region);
    const lv = companyLevel();
    if (to.region !== this.cell.region && danger >= lv + 5 && !this.braved.has(to.region)) {
      this.ask = { dx, dy, region: to.region };
      const name = REGION_LABEL[to.region] ?? to.region;
      this.say([
        ['', `Ahead is ${name}. What lives there is danger ${danger}; the company is level ${lv}.`],
        ['sera', danger >= lv + 12 ? 'We’ve met nothing like what lives out there. We’re not ready.' : 'It’ll be harder than anything we’ve walked through. We can still turn back.'],
        ['', 'Z  go on anyway        X  turn back'],
      ]);
      return null;
    }
    this.x = nx;
    this.y = ny;
    this.steps += 1;
    this.note = this.storm(to);
    weather.climate(this.air(to));
    // A Waystone: every hamlet and every named place keeps a lamp lit for travellers. Resting at it
    // gives back the mana spent on the road.
    if ((to.terrain === 'hamlet' || to.landmark) && Object.keys(inv.mana).length) {
      inv.mana = {};
      this.note = `A Waystone at ${to.name}: a lamp kept lit for travellers. The company rests, and their mana comes back.`;
    }
    // An errand reached.
    const e = ERRANDS.find((v) => this.heard.has(v.id) && !this.done.has(v.id) && v.at.x === nx && v.at.y === ny);
    if (e) {
      audio.scene('errandHere', ERRANDS.indexOf(e));
      if (e.fight) {
        const fight = e.fight;
        this.say(e.arrive.map((t) => ['', t] as Line), () => {
          this.pending = e.id;
          this.out = { kind: 'fight', foes: fight.foes, lead: fight.lead, place: e.place, names: fight.names, level: REGION_LEVEL[to.region] };
        });
      } else this.say(e.arrive.map((t) => ['', t] as Line), () => this.finish(e));
      return null;
    }
    // A boss waiting there, the first time: the place is shown, then who is in it.
    const waiting = to.landmark ? ROAD_BOSSES[to.landmark] : undefined;
    const meet = waiting && !this.beaten.has(waiting.id) ? (): void => this.say(waiting.intro, () => (this.out = { kind: 'boss', id: waiting.id })) : undefined;
    // A place seen for the first time.
    // (Not the stopped Clock Tower, once the company has started it again.)
    if (to.landmark && SIGHTS[to.landmark] && !this.seen.has(to.landmark) && !(to.landmark === 'clock' && this.beaten.has('hourkeeper'))) {
      this.seen.add(to.landmark);
      this.sightOf = to.landmark;
      this.mode = 'sight';
      this.lines = [{ who: to.name.toUpperCase(), text: SIGHTS[to.landmark] }];
      this.lineAt = 0;
      this.after = meet ?? null;
      return null;
    }
    if (meet) {
      meet();
      return null;
    }
    // An Old Place is not the road: stepping onto its cell goes in (main.ts), and nothing of the road's happens there
    // first. (A fight rolled on that step used to leave the company standing on the place without having entered it.)
    if (oldPlaceAt(nx, ny, PLACES)) return null;
    // Nor is the place where the next chapter waits, though the company may have seen it before: the chapter begins on this
    // step (main.ts), and a fight rolled on it took the chapter's place.
    if (this.wants.some(([x, y]) => x === nx && y === ny)) return null;
    // Otherwise, now and then, something on the road.
    const quiet = to.terrain === 'road' ? 0.07 : to.terrain === 'hamlet' ? 0.05 : to.landmark ? 0.03 : 0.12;
    if (this.rng() > quiet + (this.light === 'night' ? 0.04 : 0)) return null;
    const roll = this.rng();
    // The right person on the road, now and then, who knows of an Old Place nearby.
    const old = Object.values(OLD_PLACES).find((o) => o.rumour.regions.includes(to.region) && !this.heard.has(`old:${o.id}`) && !this.seen.has(o.place));
    if (old && roll < 0.12) {
      this.heard.add(`old:${old.id}`);
      this.say([...old.rumour.says.map((t) => [old.rumour.who, t] as Line), ['', `Rumour noted: ${old.rumour.note}`]]);
      return null;
    }
    const errand = ERRANDS.find((v) => v.regions.includes(to.region) && !this.heard.has(v.id));
    if (errand && roll < 0.3) {
      this.heard.add(errand.id);
      this.say([...errand.says.map((t) => [errand.who, t] as Line), ['', `Rumour noted: ${errand.rumour}`]]);
      return null;
    }
    // Only talk between people who are both still on the road.
    const names: readonly string[] = ['sera', 'bryn', 'linnet', 'odalys', 'ilm', 'wren', 'tollen'];
    const talk = BANTER[to.region]?.filter((lines) => lines.every(([who]) => !names.includes(who) || (roadCompany as string[]).includes(who)));
    if (talk?.length && roll < 0.5) {
      this.say(talk[Math.floor(this.rng() * talk.length)]);
      return null;
    }
    // A fight with what lives here.
    const pool = kinFor(to.region);
    const n = 1 + Math.floor(this.rng() * (pool.length > 2 ? 3 : 2));
    const foes = Array.from({ length: n }, () => pool[Math.floor(this.rng() * pool.length)]);
    const first = KIN[foes[0]];
    return { kind: 'fight', foes, lead: first ? `${first.name} on the road. ${first.tell}` : 'Something on the road.', place: to.name.toUpperCase(), level: REGION_LEVEL[to.region] };
  }

  private out: JourneyOut = null;

  key(k: string): JourneyOut {
    // The first press finishes what is being said; the next goes on.
    if ((k === 'confirm' || k === 'cancel') && this.printing) {
      this.reveal = this.said!.text.length;
      return null;
    }
    if (this.mode === 'talk' && (this.trouble || this.askSea)) {
      // The last line is the question; what comes before it can be read at leisure.
      if (this.lineAt < this.lines.length - 1) {
        if (k === 'confirm' || k === 'cancel') this.lineAt += 1;
        return null;
      }
      if (k !== 'confirm' && k !== 'cancel') return null;
      this.mode = 'map';
      const { trouble, askSea } = this;
      this.trouble = null;
      this.askSea = null;
      if (askSea) {
        if (k === 'cancel') {
          this.note = 'Pell puts the Quiet about.';
          return null;
        }
        this.bravedSea.add(askSea.water.id);
        return this.step(askSea.dx, askSea.dy);
      }
      if (k === 'cancel') {
        // The lantern under its cloth: they are nobody, in a boat nobody named, and it goes by. It costs a little light.
        lightBy(-2);
        this.sinceTrouble = -BREATHING - 3;
        this.note = 'Sera puts her coat over the lantern. It goes by underneath them, slowly. Nobody breathes out until it has. (-2 light)';
        return null;
      }
      this.fighting = trouble!.water.id;
      return { kind: 'fight', foes: [...trouble!.foes], lead: LEADS[trouble!.foes[0]] ?? 'It comes up out of the water.', place: trouble!.water.name, level: trouble!.water.level, water: trouble!.water.id };
    }
    if (this.mode === 'talk' && this.ask) {
      // The last line of the warning is the question.
      if (this.lineAt < this.lines.length - 1) {
        if (k === 'confirm' || k === 'cancel') this.lineAt += 1;
        return null;
      }
      if (k !== 'confirm' && k !== 'cancel') return null;
      const ask = this.ask;
      this.ask = null;
      this.mode = 'map';
      if (k === 'cancel') {
        this.note = 'The company turns back.';
        return null;
      }
      this.braved.add(ask.region);
      return this.step(ask.dx, ask.dy);
    }
    if (this.mode === 'talk' || this.mode === 'sight' || this.mode === 'memory') {
      if (k === 'confirm' || k === 'cancel') {
        this.lineAt += 1;
        if (this.lineAt >= this.lines.length) {
          this.mode = 'map';
          this.sightOf = null;
          const then = this.after;
          this.after = null;
          then?.();
        }
      }
      const o = this.out;
      this.out = null;
      return o;
    }
    if (this.mode === 'look') {
      if (k === 'confirm' || k === 'cancel') this.mode = 'map';
      if (k === 'confirm' && this.overDeep) return { kind: 'dive' };
      // At sea: the lantern held out over the side, on purpose, for whatever will come to it.
      const w = this.awake ? waterAt(this.x, this.y) : null;
      if (k === 'down' && w) {
        this.sinceTrouble = 0;
        this.comesUp(w);
      }
      return null;
    }
    if (k === 'left') return this.step(-1, 0);
    if (k === 'right') return this.step(1, 0);
    if (k === 'up') return this.step(0, -1);
    if (k === 'down') return this.step(0, 1);
    // Tamsin Quill's boat is moored at the Reedways: Z there is a visit to her, not a look round.
    if (k === 'confirm' && this.atTamsin()) return { kind: 'shop', keeper: 'tamsin' };
    // Aboard the Quiet, over the shallows, Z goes down the rope.
    if (k === 'confirm' && this.quiet && (this.cell.terrain === 'shallows' || (this.deep && this.cell.terrain === 'sea' && !this.overDeep))) return { kind: 'dive' };
    if (k === 'confirm') {
      this.mode = 'look';
      this.lookNote = this.onLook?.(this.x, this.y) ?? '';
    }
    if (k === 'cancel') return { kind: 'leave' };
    return null;
  }

  /** Where a click on the map has sent them, and what had been said when they set out. */
  private goal: { x: number; y: number; at: [number, number]; note: string } | null = null;
  private stepAt = 0;
  private goTo(x: number, y: number): void {
    if (this.goal && this.goal.x === x && this.goal.y === y) return;
    if (x === this.x && y === this.y) return;
    this.goal = { x, y, at: [this.x, this.y], note: this.note };
  }
  halt(): void {
    this.goal = null;
  }
  /** The next step of the way there, as a key, when it is time for one. Anything that happens on the road ends it. */
  onward(t: number): Dir | null {
    const g = this.goal;
    if (!g) return null;
    // (What is said of every shallows that can be dived in is not news.)
    const news = this.note && this.note !== g.note && !/Z {2}dive\.$/.test(this.note);
    if (this.mode !== 'map' || news || this.x !== g.at[0] || this.y !== g.at[1]) {
      this.goal = null;
      return null;
    }
    if (t - this.stepAt < 0.17 && t >= this.stepAt) return null;
    const land = (x: number, y: number): boolean => {
      const at = cellAt(x, y, world.act).terrain;
      return this.quiet ? at === 'sea' || at === 'shallows' : !BLOCKED.includes(at);
    };
    const there = (x: number, y: number): boolean => x === g.x && y === g.y;
    // Through nowhere that would keep them, unless that is where they are going.
    const waits = (x: number, y: number): boolean => (!this.quiet && !!oldPlaceAt(x, y, PLACES)) || this.wants.some(([wx, wy]) => wx === x && wy === y);
    const far = (x: number, y: number): number => Math.hypot(x - g.x, y - g.y);
    let way = route(this.x, this.y, WORLD_W, WORLD_H, (x, y) => there(x, y) || (land(x, y) && !waits(x, y)), far);
    if (way.far > 0) way = route(this.x, this.y, WORLD_W, WORLD_H, (x, y) => there(x, y) || land(x, y), far);
    const next = way.steps[0];
    if (!next) {
      this.goal = null;
      return null;
    }
    this.stepAt = t;
    g.note = this.note;
    g.at = [this.x + (next === 'right' ? 1 : next === 'left' ? -1 : 0), this.y + (next === 'down' ? 1 : next === 'up' ? -1 : 0)];
    if (way.steps.length === 1) this.goal = null;
    return next;
  }

  /** What a mouse can do on the map: go to any cell of it, or, on their own, what Z does there. */
  private mapHits(): void {
    halts.road = () => this.halt();
    const cell = (at: { x: number; y: number }): [number, number] | null => countryUnder(at, world.act);
    hit(0, 3, 131, 41, undefined, (at) => {
      const c = cell(at);
      if (c && c[0] === this.x && c[1] === this.y) press('confirm');
      else if (c) this.goTo(...c);
    }, { is: (at) => !!cell(at), hold: (at) => {
      const c = cell(at);
      if (c) this.goTo(...c);
    } });
  }

  /** Standing at the Reedways, where Tamsin Quill's boat is moored. */
  atTamsin(): boolean {
    // (Before the Flood: after it that cell is open sea, and she is on the Kiln Island.)
    return !this.quiet && this.x === PLACES.reedways.x && this.y === PLACES.reedways.y;
  }

  draw(s: Screen, t: number): void {
    if (this.mode === 'look' || this.mode === 'sight' || this.mode === 'memory') {
      this.drawView(s, t);
      return;
    }
    this.drawMap(s, t);
    this.met = alone(s, this.mode === 'talk' ? this.lines[this.lineAt] ?? null : null, t, false, this.printing);
    if (this.mode === 'talk') this.drawTalk(s, t);
  }

  private drawMap(s: Screen, t: number): void {
    s.fill(0, 0, COLS, ROWS, INK.ink);
    s.text(2, 1, this.quiet ? 'THE UNWRITTEN SEA' : 'THE ROAD', INK.gold);
    s.text(this.quiet ? 21 : 12, 1, this.quiet ? 'aboard the Quiet' : 'the river country, by road and boat', INK.lilac);
    const ln = this.light.toUpperCase();
    s.text(156 - ln.length, 1, ln, this.light === 'night' ? INK.lilac : INK.brass);
    s.hline(0, 2, COLS, '-', INK.slate);
    // Where a cell of the country is on the page: in its own row, or over the carved land it stands on.
    const spot = (x: number, y: number, dx = 0): [number, number] => {
      const [mx, my] = countryCell(x, y, world.act);
      return [mx - 1 + dx, my];
    };
    lit.start();
    lit.model(countryModel({ t, act: world.act, wind: weather.gusting, who: this.quiet ? 'boat' : 'foot', at: [this.x, this.y], light: this.light, storm: this.gloom(t), heads: this.met || this.mode === 'talk' }));
    litPage.rows = ROWS;
    s.hole(0, 3, 131, this.note ? 38 : 39);
    for (const p of Object.values(PLACES)) {
      const c = cellAt(p.x, p.y, world.act);
      if (!c.landmark || !SIGHTS[c.landmark]) continue;
      const been = this.seen.has(c.landmark);
      const [mx, my] = spot(p.x, p.y, 1);
      s.set(mx, my, been ? '@' : '?', been ? INK.gold : INK.bone, INK.ink);
    }
    // Their names beside them: in Vellish until the company is near, or has been.
    const landmark = (p: { x: number; y: number }): string => cellAt(p.x, p.y, world.act).landmark ?? '';
    mapNames(s, 'road', world.act, () => Object.values(PLACES).filter((p) => SIGHTS[landmark(p)]), [this.x, this.y], (p) => this.seen.has(landmark(p)), t, this.note ? 38 : 39, this.met ? 42 : 0);
    // The Old Places, once heard of or found: lilac, and a '?' until someone has been in.
    // (After the Flood neither they nor an errand can be come to: what was only heard of is not marked on the sea.)
    for (const o of Object.values(OLD_PLACES)) {
      const p = PLACES[o.place];
      const found = this.seen.has(o.place);
      if (!p || (!found && (this.quiet || !this.heard.has(`old:${o.id}`)))) continue;
      if (found || Math.sin(t * 3) > -0.3) s.set(...spot(p.x, p.y, 1), found ? 'O' : '?', INK.paper, INK.plum);
    }
    // Errands heard and not done, marked where they lead.
    for (const e of ERRANDS) {
      if (this.quiet || !this.heard.has(e.id) || this.done.has(e.id)) continue;
      if (Math.sin(t * 4) > -0.2) s.set(...spot(e.at.x, e.at.y), '!', INK.ember, INK.ink);
    }
    // The Book of Returned Names: something someone lost, still lying where it was left.
    for (const [wx, wy, found] of this.traces) s.set(...spot(wx, wy, 1), '§', found ? INK.gold : INK.bone, found ? (INK.ink) : INK.plum);
    // Relighting Vell: a dead lamp for every street Linnet has names for, lit as its lamps are cut.
    for (const [wx, wy, on] of this.streets) s.set(...spot(wx, wy, 1), 'i', on >= 3 ? INK.gold : on ? INK.brass : INK.dust, on >= 3 ? INK.plum : INK.ink);
    for (const [wx, wy] of this.wants) if (Math.sin(t * 4) > -0.2) s.set(...spot(wx, wy), '!', INK.ember, INK.ink);
    // The party: the lantern, and its light round them.
    const [px, py] = spot(this.x, this.y);
    // The party itself: a lit block that pulses, so it can always be found.
    const on = Math.sin(t * 5) > -0.2;
    // Themselves, with the lantern: only the brackets are the page's.
    s.set(px - 1, py, '[', on ? INK.paper : INK.gold);
    s.set(px + 3, py, ']', on ? INK.paper : INK.gold);

    // The panel: where they are, what they have heard.
    const c = this.cell;
    s.window(132, 4, 27, 36, 'HERE');
    s.readParagraph(134, 7, 24, c.name, readFresh('here', c.name, t, 40, 0.08), INK.ink, INK.brass, 3);
    const water = this.quiet ? waterAt(this.x, this.y) : null;
    s.text(134, 11, water ? water.name : c.region.toUpperCase(), INK.brass);
    s.text(134, 12, c.terrain, INK.slate);
    // How dangerous the country is: the hardest thing that lives here.
    const danger = dangerOf(c.region);
    const lv = companyLevel();
    s.text(134, 13, 'DANGER', INK.slate);
    if (this.quiet) s.text(141, 13, water ? String(water.level) : '\u00b7', !water ? INK.sage : water.level >= lv + 5 ? INK.ember : water.level > lv ? INK.brass : INK.sage);
    else s.text(141, 13, String(danger), danger >= lv + 5 ? INK.ember : danger > lv ? INK.brass : INK.sage);
    s.text(145, 13, `PARTY LV ${lv}`, INK.slate);
    const mana = manaShare(roadCompany);
    s.text(134, 14, 'MANA', INK.slate);
    s.bar(141, 14, 15, mana, mana < 0.35 ? INK.ember : INK.teal, INK.dust);
    s.text(134, 15, `step ${this.steps}`, INK.dust);
    s.text(134, 16, `marks ${inv.marks}`, INK.dust);
    s.text(146, 16, `light ${inv.light}${gaps.cap < 100 ? `/${gaps.cap}` : ''}`, inv.light < 25 ? INK.ember : INK.gold);
    if (mana < 1) s.text(134, 17, this.quiet ? 'm rests at any shore' : 'm rests at a Waystone', INK.dust);
    s.text(134, 18, 'RUMOURS', INK.gold);
    let y = 20;
    const open = this.quiet ? [] : ERRANDS.filter((e) => this.heard.has(e.id) && !this.done.has(e.id));
    const olds = this.quiet ? [] : Object.values(OLD_PLACES).filter((o) => this.heard.has(`old:${o.id}`) && !this.seen.has(o.place));
    const lies = water?.find && !this.finds.has(water.id) ? water : null;
    if (lies) {
      const n = this.wins[lies.id] ?? 0;
      y += s.paragraph(134, y, 23, n ? '? Something of somebody’s is down here. The lantern has nearly found it.' : '? Something of somebody’s is down here. What lives on it has to be fought off.', INK.lilac, 4) + 1;
    }
    if (!open.length && !olds.length && !lies) s.paragraph(134, y, 24, this.quiet ? 'Nothing yet. There is nobody out here to ask.' : 'Nothing yet. People on the road talk.', INK.dust, 2);
    for (const o of olds) {
      const lines = s.wrap(`? ${o.rumour.note}`, 23).slice(0, 4);
      if (y + lines.length > 35) break;
      lines.forEach((ln, i) => s.text(134, y + i, ln, i === 0 ? INK.lilac : INK.slate));
      y += lines.length + 1;
    }
    for (const e of open) {
      const lines = s.wrap(`! ${e.rumour}`, 23).slice(0, 3);
      if (y + lines.length > 35) break;
      lines.forEach((ln, i) => s.text(134, y + i, ln, i === 0 ? INK.ink : INK.slate));
      y += lines.length + 1;
    }
    const doneN = ERRANDS.filter((e) => this.done.has(e.id)).length;
    if (doneN) s.text(134, 37, `${doneN} errand${doneN > 1 ? 's' : ''} done`, INK.sage);
    // The Book of Returned Names: a page for every foe given its own name back.
    const book = returnedCount();
    if (book) s.text(134, 38, `names returned ${Math.min(book, BOOK_PAGES)}/${BOOK_PAGES}`, book >= BOOK_PAGES ? INK.gold : INK.brass);
    // (Two rows, and past the panel's foot: what a dive brought up can take more than one.)
    if (this.note) s.paragraph(2, 41, 154, said(this.note), INK.bone, 2);
    const lost = this.traces.length ? '    § something lost' : '';
    s.text(2, 43, this.quiet ? `@ the Quiet    ? not yet seen    @ seen    ~ shallows    o islands    * the reef${this.streets.length ? `    i a street of Vell (${this.streets.filter((v) => v[2] >= 3).length}/41)` : ''}${lost}` : `@ the party    ? a place not yet seen    @ seen    ! an errand    O an old place    ~ water    " moor    & woods    m hamlets    : roads${lost}`, INK.lilac);
    if (this.mode === 'map') {
      this.mapHits();
      if (this.quiet) {
        const over = this.cell.terrain === 'shallows' || (this.deep && this.cell.terrain === 'sea');
        hints(s, 2, 47, over ? 'ARROWS  sail     Z  dive     X  menu: save' : 'ARROWS  sail     Z  look around     X  menu: save', over ? INK.gold : INK.bone, 128);
        s.paragraph(2, 50, 128, 'The Quiet, Pell’s ferry: a boat with no name, which the Flood could not take and nothing at sea can see. Open water is hers, and over the shallows Sera can go down the rope with the lantern. Pell knows which islands the company is ready for. What lives out here can see the lantern: let it come, or cover the light and it goes by.', INK.lilac, 3);
      } else {
      hints(s, 2, 47, this.atTamsin() ? "ARROWS  walk     Z  Tamsin Quill's boat     X  menu: save, map of Vell" : 'ARROWS  walk     Z  look around     X  menu: save, map of Vell', this.atTamsin() ? INK.gold : INK.bone, 128);
      s.paragraph(2, 50, 128, 'Every step turns the day a little. Out here there are fights with what lives in each country, people with rumours worth following, and places worth stopping for.', INK.lilac, 3);
      }
    }
  }

  private drawTalk(s: Screen, t: number): void {
    const line = this.lines[this.lineAt];
    if (!line) return;
    s.fill(0, 44, COLS, 16, INK.ink);
    s.window(2, 45, 156, 13);
    const hero = ['SERA', 'BRYN', 'LINNET', 'ODALYS', 'ILM', 'PELL'].includes(line.who);
    if (line.who) s.sweep(5, 47, line.who, this.printing ? this.telling.name(line.who.length) : line.who.length, hero ? INK.brass : INK.plum, INK.dust);
    // (A question is its last line, with a key for each answer: those are what can be clicked, once it has been asked.)
    if (/(^|   )Z {2}/.test(line.text)) {
      const asked = line.text.replace(/ {4,}(?=[ZX] {2})/g, '        ');
      if (this.printing) {
        this.print(s, 5, 48, 148, said(asked), INK.ink, 5);
        anywhere();
      } else hints(s, 5, 48, asked, INK.ink, 148, true);
      return;
    }
    anywhere();
    this.print(s, 5, line.who ? 49 : 48, 148, line.text, INK.ink, 5);
    if (!this.printing) s.text(140, 56, Math.sin(t * 5) > 0 ? said('Z  ...') : '', INK.slate);
  }

  /** A line in the world's own script, and the English coming through it as it is said. */
  private print(s: Screen, x: number, y: number, width: number, text: string, ink: number, most: number): void {
    let left = this.printing ? Math.floor(this.reveal) : Infinity;
    s.wrap(text, width).slice(0, most).forEach((ln, i) => {
      s.sweep(x, y + i, ln, Math.max(0, left), ink, INK.brass);
      left -= ln.length + 1;
    });
  }

  /** Open water the Quiet can go down through, with something in it that would come to a lantern: looked at first, and then either. */
  private get overDeep(): boolean {
    return this.quiet && this.deep && this.awake && this.cell.terrain === 'sea';
  }

  /** The view from here: the cell's own vista, going back into the distance. */
  private drawView(s: Screen, t: number): void {
    const c = this.cell;
    const v = { cell: c, light: this.light, outside: this.air(c), act: world.act };
    const here: HeroKey[] = ['sera', ...roadCompany.filter((k) => k !== 'sera')];
    if (!litView(s, v, t, this.mode === 'look' ? here : [], this.mode === 'memory')) {
      drawVista(s, v, t);
      drawFooting(s, v, t);
      weather.drawFogBack(s, 16, 38);
      if (this.mode === 'look') {
        here.slice(0, 3).forEach((k, i) => drawHero(s, k, 104 + i * 18, 17 + i, t + i * 0.3, 'idle'));
      }
      weather.drawFront(s, 3, 38, [33, 37], false);
    }
    s.fill(0, 0, COLS, 3, INK.ink);
    s.sweep(2, 1, c.name.toUpperCase(), readFresh('view', c.name, t), INK.gold, INK.brass, INK.paper);
    s.text(4 + c.name.length, 1, `${c.region} · ${c.terrain}`, INK.lilac);
    s.fill(0, 39, COLS, ROWS - 39, INK.ink);
    s.hline(0, 39, COLS, '-', INK.slate);
    if (this.mode === 'sight') {
      // Letterboxed, the way a place is shown for the first time.
      const line = this.lines[this.lineAt];
      const shown = line ? line.text : '';
      s.sweep(4, 42, (this.sightOf ? c.name : '').toUpperCase(), readFresh('sight', c.name, t), INK.gold, INK.brass, INK.paper, 1);
      s.paragraph(4, 45, 150, shown, INK.bone, 6);
      anywhere();
      s.text(140, 56, Math.sin(t * 5) > 0 ? said('Z  ...') : '', INK.lilac);
    } else if (this.mode === 'memory') {
      // What an outer water has kept: told by whoever it belonged to, over the water it is under.
      const w = waterAt(this.x, this.y);
      const line = this.lines[this.lineAt];
      alone(s, line ?? null, t, true, this.printing);
      s.tracked(4, 42, (w?.find?.title ?? '').toUpperCase(), INK.gold, 1);
      if (line?.who) s.text(4, 45, w?.find?.who ?? line.who, INK.brass);
      this.print(s, 4, line?.who ? 47 : 45, 150, line?.text ?? '', line?.who ? INK.paper : INK.bone, 6);
      if (!this.printing) s.text(140, 56, Math.sin(t * 5) > 0 ? said('Z  ...') : '', INK.lilac);
      anywhere();
    } else {
      const used = s.paragraph(4, 42, 150, ((c.landmark === 'clock' && !this.quiet && this.beaten.has('hourkeeper')) || (this.quiet && (c.terrain === 'sea' || c.landmark === 'watchtower')) ? undefined : SIGHTS[c.landmark ?? '']) ?? `${c.name}. The party stops, and looks.`, INK.bone, 5);
      if (this.lookNote) s.paragraph(4, 43 + used, 150, this.lookNote, INK.gold, 54 - 43 - used);
      anywhere();
      hints(s, 4, 56, this.overDeep ? 'Z  go down        DOWN  hold the lantern out over the side        X  back to the boat' : this.quiet ? `Z  back to the boat${this.awake ? '        DOWN  hold the lantern out over the side' : ''}` : 'Z  back to the road', INK.lilac, 0, true);
    }
  }
}

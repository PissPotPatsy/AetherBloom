import { UNDER_PACKS, packSize } from './waters';
import { COLS, INK, Screen, toScript } from './render';
import { audio } from './audio';
import { personaOf, voiceOfSpeaker } from './personality';
import { NAMES, count, drawLedger, fateOf, held, knows, learn, sayable, setFate } from './ledger';

/**
 * Exploring: places the party walks through on its own feet, seen from above, lit by nothing but
 * Sera's lantern and whatever lamps are still burning. The first is Under-Vell, the Lamplighters'
 * oil tunnels under the Oil Market: "The Long Feed".
 *
 * Every lamp in Vell is fed by a line under the streets, and every line has a brass tag with the
 * name its lamp holds. When someone died the guild cut their line and let the lamp go out: the
 * Letting, and the oil went to the living. Eleven years ago the Keeper of the Lines, Hesper Vane,
 * could not cut her son's. Then she could not cut anyone's. Under the market she has been feeding
 * every dead line in Vell ever since, and the poor quarter has gone dark for it.
 *
 * The shared system (see ledger.ts) runs through all of it: read the names on the walls in the
 * light, then hold them, cut them into dead lamps to make Waystones, say them to whoever they belong
 * to, or let them go at the drain. Every place has two states: dry in Act I, drowned in Act III.
 */

export type UnderState = 'dry' | 'drowned';

export interface ExploreSnap {
  place: 'under';
  state: UnderState;
  x: number;
  y: number;
  facing: Dir;
  oil: number;
  flags: string[];
  seen: string;
}

type Dir = 'up' | 'down' | 'left' | 'right';
const DX: Record<Dir, number> = { up: 0, down: 0, left: -1, right: 1 };
const DY: Record<Dir, number> = { up: -1, down: 1, left: 0, right: 0 };

type Step =
  | { kind: 'say'; who?: string; text: string }
  | { kind: 'choice'; who?: string; text: string; options: string[]; on: (i: number) => void }
  | { kind: 'do'; fn: () => void };

// ------------------------------------------------------------------ the map

/*
 * Under-Vell, 100 by 34 tiles. Walls #, pipes =, alcove lamps +, floor ., wet floor ,, the oil
 * channel ~ (crossed at the bridges _), grates ^ with the street's light coming down. Letters and
 * digits are the places to look: see THINGS below.
 */
const MAP = [
  '###############################3####################################################################',
  '###########################.........################################################################',
  '#######a###################.e.......4##############################################...............##',
  '##............#############.........#########==+===+===+==g+===+===+===+===+====###...............##',
  '##.S........L.=====b==========..========d====...................................###.......^.....7.##',
  '##......^....................................................................5..###...............##',
  '#1..................................^.....p.....................................###...............##',
  '##................................................#......#......#......#........#.................##',
  '##..o.........==========c==========2=========~~~~~~~_~~~~~~~~~~~~~~_~~~~~~~~~~~_D...K.............##',
  '##............###############################.....#......#......#......#........#......~~~~~~~~...##',
  '#############################################..............................r....###....~~~~~~~~...##',
  '#############################################...q.......M.......................###....~~~~~~~~...##',
  '#############################################..........................C........###....~~~~~~~~...##',
  '#############################################====+===+===+==...==+===+f==+===+==###....~~~~~~~~...##',
  '############################################################...####################....~~~~~~~~...##',
  '############################################################...####################....~~~~~~~~...##',
  '############################################################...####################...............##',
  '############################################################...####################...............##',
  '############################################################...####################......HWw......##',
  '############################################################...####################...............##',
  '#######################################################h####...####################...............##',
  '##################################################.......................##########...............##',
  '##################################################.N.....................##########...............##',
  '##################################################.......................#############..........####',
  '##################################################............^.......6..#############..........####',
  '##################################################.......................#############..........####',
  '##################################################.......................#############.........8####',
  '##################################################..Y....................#############..........####',
  '##########################################################,,,,,,,#####################..........####',
  '##########################################################,,,,,,,#####################..........####',
  '##########################################################,,,,,,,#####################.......U..####',
  '#############################################################V######################################',
  '####################################################################################################',
  '####################################################################################################',
];
const W = MAP[0].length;
const H = MAP.length;

/** Wall-like: you can't walk into it and light stops at it. Tags, notices and the drain are on walls. */
const WALL = new Set(['#', '=', '+', 'D', '1', '2', '3', '4', 'V', 'a', 'b', 'c', 'd', 'f', 'g', 'h']);
/** Standing in the room: you can't walk through it, but light goes past. */
const BLOCK = new Set(['e', '5', '6', '7', '8', 'L', 'M', 'N', 'W', 'w', 'H', 'C', '~']);
const OIL = new Set(['o', 'p', 'q', 'r']);
const TAG_OF: Record<string, string> = { a: 'ellis', b: 'hask', c: 'pip', d: 'dace', e: 'tobin', f: 'corin', g: 'marren', h: 'crane' };

/** Where you are, by the part of the tunnels. */
export function zoneOf(x: number, y: number): string {
  if (x <= 13) return 'THE STAIR';
  if (y <= 3 && x >= 26 && x <= 36) return "TOBIN'S ROOM";
  if (x <= 44) return 'THE FEEDS';
  if (x >= 80) return 'THE CISTERN';
  if (y >= 14) return 'THE LETTING DRAIN';
  return 'THE GALLERY OF LINES';
}

// ------------------------------------------------------------------ who walks

interface Fig {
  hood: number;
  face: number;
  coat: number;
  trim: number;
  mark: string;
}
const FIGS: Record<string, Fig> = {
  sera: { hood: INK.lilac, face: INK.bone, coat: INK.plum, trim: INK.lilac, mark: '|' },
  bryn: { hood: INK.teal, face: INK.bone, coat: INK.brass, trim: INK.ember, mark: '#' },
  linnet: { hood: INK.slate, face: INK.bone, coat: INK.panel, trim: INK.frost, mark: ':' },
  odalys: { hood: INK.slate, face: INK.bone, coat: INK.dust, trim: INK.ember, mark: '*' },
  hesper: { hood: INK.dust, face: INK.bone, coat: INK.slate, trim: INK.brass, mark: '|' },
};
const PARTY = ['sera', 'bryn', 'linnet', 'odalys'];

/** Each tile is four characters by two; the view is forty tiles by about twenty. */
const TW = 4;
const TH = 2;
const VW = 40;
const VH = 21;

// ------------------------------------------------------------------ the scene

/**
 * Flags that outlast the visit. Each one is mirrored into the saved story as it is set, and read back from it when
 * the party comes down again: the tunnels' own under `uv:<dry|drowned>:`, the halls of Lethe's (which do not change
 * with the Flood) under `lethe:`. So a lit Waystone stays lit, an opened door stays open, and nothing is said twice.
 */
const HALL_FLAG = /^(letting|sounding):/;
class Kept extends Set<string> {
  private readonly story: Set<string>;
  private readonly own: string;
  constructor(story: Set<string>, state: UnderState) {
    super();
    this.story = story;
    this.own = `uv:${state}:`;
    for (const f of story) {
      if (f.startsWith(this.own)) super.add(f.slice(this.own.length));
      else if (f.startsWith('lethe:')) super.add(f.slice(6));
    }
  }
  private key(f: string): string {
    return HALL_FLAG.test(f) ? `lethe:${f}` : this.own + f;
  }
  add(f: string): this {
    // (Set's own constructor may call add before the fields are there.)
    this.story?.add(this.key(f));
    return super.add(f);
  }
  delete(f: string): boolean {
    this.story?.delete(this.key(f));
    return super.delete(f);
  }
}

/** What has been seen of each state of the tunnels, kept between visits and with the save. */
const SEEN: Partial<Record<UnderState, Uint8Array>> = {};
export function underSeen(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, a] of Object.entries(SEEN)) out[k] = Array.from(a ?? [], (v) => (v ? '1' : '0')).join('');
  return out;
}
export function restoreUnderSeen(data?: Record<string, string>): void {
  for (const k of Object.keys(SEEN)) delete SEEN[k as UnderState];
  for (const [k, str] of Object.entries(data ?? {})) {
    const a = new Uint8Array(W * H);
    for (let n = 0; n < Math.min(str.length, a.length); n++) a[n] = str[n] === '1' ? 1 : 0;
    SEEN[k as UnderState] = a;
  }
}

export class Explore {
  readonly state: UnderState;
  x = 3;
  y = 5;
  facing: Dir = 'down';
  /** Lantern oil, 0 to 100. */
  oil = 100;
  /** What has happened down here. Kept: it outlasts the visit (see `Kept`). */
  readonly flags: Set<string>;
  /** A fight the scene is asking for; the game starts it and clears this. */
  battle: null | { kind: 'under' | 'guild'; foes: string[]; lead: string } = null;
  /** The party has climbed back out. */
  leaving = false;
  /** The party is going down the old stair, into the Letting Gallery. */
  descend = false;
  /** The ledger page is open. */
  ledgerOpen = false;
  private ledgerSel = 0;

  private readonly grid: string[][];
  private readonly seen: Uint8Array;
  private light = new Float32Array(W * H);
  private warm = new Float32Array(W * H);
  private lightDirty = true;
  private from = { x: 3, y: 5 };
  private move = 1;
  private trail: Array<{ x: number; y: number }> = [];
  private trailFrom: Array<{ x: number; y: number }> = [];
  private stepsSinceFight = 0;
  private safe = { x: 3, y: 5 };
  private queue: Step[] = [];
  private reveal = 0;
  private choiceSel = 0;
  private lastLine: { who?: string; text: string } | null = null;
  private t = 0;
  private story: Set<string>;

  /** Who is with Sera (their names as the dialogue has them). Lines by anyone else are not said. Null: everyone. */
  company: string[] | null = null;

  constructor(state: UnderState, story: Set<string>, fresh = true, company: string[] | null = null) {
    this.company = company;
    this.state = state;
    this.story = story;
    this.flags = new Kept(story, state);
    this.grid = MAP.map((row) => row.split(''));
    // What has been seen of the tunnels stays seen, visit to visit.
    this.seen = SEEN[state] ?? (SEEN[state] = new Uint8Array(W * H));
    this.trail = [
      { x: 4, y: 4 },
      { x: 4, y: 5 },
      { x: 3, y: 6 },
    ];
    this.trailFrom = this.trail.map((p) => ({ ...p }));
    // A save from before the tunnels remembered: what the story knows was done down here is put back.
    if (state === 'dry' && !this.flags.has('came')) {
      for (const w of ['L', 'M', 'N']) if (story.has(`under:way:${w}`)) this.flags.add(`way:${w}`);
      if (story.has('under:done')) for (const f of ['came', 'door', 'guild', 'met']) this.flags.add(f);
    }
    // What the dry tunnels became, carried into the drowned ones.
    if (state === 'drowned') {
      for (const w of ['L', 'M', 'N']) if (story.has(`under:way:${w}`)) this.flags.add(`way:${w}`);
      if (story.has('under:let') || story.has('under:latelet')) this.flags.add('cut');
      this.oil = 70;
    }
    this.applyFlags();
    // The way down is described once. After that they know it.
    if (fresh && !this.flags.has('came')) this.opening();
    this.flags.add('came');
  }

  // ------------------------------------------------------------------ saving

  get canSave(): boolean {
    return !this.busy && this.nextToLitLamp();
  }

  /** What is underfoot: the sea, over all of it; else stone, and wet where the channel, the cistern or the drain is beside her. */
  get floor(): 'shallow' | 'wet' | 'stone' {
    if (this.state === 'drowned') return 'shallow';
    const near = [[0, -1], [0, 1], [-1, 0], [1, 0]].some(([dx, dy]) => this.grid[this.y + dy]?.[this.x + dx] === '~');
    return near || zoneOf(this.x, this.y) === 'THE LETTING DRAIN' ? 'wet' : 'stone';
  }

  get placeName(): string {
    return this.state === 'drowned' ? 'UNDER-VELL, DROWNED' : 'UNDER-VELL';
  }

  snapshot(): ExploreSnap {
    let seen = '';
    for (let i = 0; i < this.seen.length; i++) seen += this.seen[i] ? '1' : '0';
    return { place: 'under', state: this.state, x: this.x, y: this.y, facing: this.facing, oil: Math.round(this.oil), flags: [...this.flags], seen };
  }

  static restore(snap: ExploreSnap, story: Set<string>): Explore {
    const e = new Explore(snap.state, story, false);
    e.x = snap.x;
    e.y = snap.y;
    e.from = { x: snap.x, y: snap.y };
    e.safe = { x: snap.x, y: snap.y };
    e.facing = snap.facing;
    e.oil = snap.oil;
    for (const f of snap.flags) e.flags.add(f);
    for (let i = 0; i < Math.min(snap.seen.length, e.seen.length); i++) e.seen[i] = snap.seen[i] === '1' ? 1 : 0;
    e.trail = [0, 1, 2].map(() => ({ x: snap.x, y: snap.y }));
    e.trailFrom = e.trail.map((p) => ({ ...p }));
    e.applyFlags();
    return e;
  }

  /** After a defeat: back to the last lamp the party rested at, a little oil in the lantern. */
  retreat(): void {
    this.x = this.safe.x;
    this.y = this.safe.y;
    this.from = { ...this.safe };
    this.trail = [0, 1, 2].map(() => ({ ...this.safe }));
    this.trailFrom = this.trail.map((p) => ({ ...p }));
    this.oil = Math.max(this.oil, 45);
    this.queue.length = 0;
    this.lightDirty = true;
    this.say(undefined, 'They come to by the last lamp they lit, with the taste of oil in their mouths. Nobody says anything for a while.');
  }

  /** A fight is over: mark what it settled. */
  afterBattle(kind: 'under' | 'guild'): void {
    this.stepsSinceFight = 0;
    if (kind === 'guild') {
      this.flags.add('guild');
      this.say('ODALYS', this.flags.has('corin') ? 'Two. Whoever the third was, he went quietly. Thank you for that.' : 'They were lamplighters. They were still doing their rounds.');
      this.say('SERA', 'Somebody’s at the wheel. Come on.');
    }
  }

  private applyFlags(): void {
    if (this.flags.has('door') || this.state === 'drowned') this.grid[8][80] = '.';
    for (const ch of OIL) {
      if (this.flags.has(`took:${ch}`)) this.replace(ch, '.');
    }
    if (this.flags.has('corin') || this.state === 'drowned') this.replace('C', '.');
    // Hesper is not at her wheel under the sea if she cut her own line and went up, then or since.
    if (this.state === 'drowned' && this.flags.has('cut')) this.replace('H', '.');
    this.lightDirty = true;
  }

  private replace(ch: string, to: string): void {
    for (const row of this.grid) for (let x = 0; x < W; x++) if (row[x] === ch) row[x] = to;
  }

  // ------------------------------------------------------------------ the script

  private say(who: string | undefined, text: string): void {
    if (who && this.company && ['BRYN', 'LINNET', 'ODALYS', 'ILM', 'WREN', 'TOLLEN'].includes(who) && !this.company.includes(who)) return;
    this.queue.push({ kind: 'say', who, text });
  }

  private here(who: string): boolean {
    return !this.company || this.company.includes(who);
  }

  private ask(who: string | undefined, text: string, options: string[], on: (i: number) => void): void {
    this.queue.push({ kind: 'choice', who, text, options, on });
  }

  private act(fn: () => void): void {
    this.queue.push({ kind: 'do', fn });
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  private opening(): void {
    if (this.state === 'drowned') {
      this.say(undefined, 'Under the sea, where the Oil Market was, a stair goes down into water that has stopped moving. Sera’s lantern burns in it as if nobody has told it to go out.');
      this.say('BRYN', 'Swim slow. Nothing down here is in a hurry any more.');
      this.say('LINNET', '(The tags will have run. Brass keeps the shape of letters longer than paint does. Read close.)');
      return;
    }
    this.say(undefined, 'Under the Oil Market a stair goes down that the street never talks about. The air is lamp oil and wet brick. Somewhere ahead, valves are turning.');
    this.say('LINNET', '(The Lamplighters’ feed. I’ve seen it on the Registry’s plans. Never down here.) Every lamp in Vell is on a line, and every line has a name on it.');
    this.say('ODALYS', 'And someone’s still pumping. Listen.');
    this.say('BRYN', 'Smells like a bilge with ambitions.');
    this.say('SERA', 'Stay in the light. If the lantern runs low, say so.');
    this.say(undefined, 'The lantern burns oil as you walk. Names you hold burn in it too: it reaches further and burns faster, and the Echoes come for what you carry. L opens the ledger.');
  }

  // ------------------------------------------------------------------ input

  key(k: string): void {
    if (this.ledgerOpen) {
      if (k === 'up') this.ledgerSel = Math.max(0, this.ledgerSel - 1);
      if (k === 'down') this.ledgerSel = Math.min(Math.max(0, count('held') + count('kept') + count('given') + count('let') - 1), this.ledgerSel + 1);
      if (k === 'cancel' || k === 'ledger' || k === 'confirm') this.ledgerOpen = false;
      return;
    }
    const head = this.queue[0];
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      if (head.kind === 'choice' && this.reveal >= head.text.length) {
        if (k === 'left' || k === 'up') this.choiceSel = (this.choiceSel + head.options.length - 1) % head.options.length;
        if (k === 'right' || k === 'down') this.choiceSel = (this.choiceSel + 1) % head.options.length;
      }
      if (k === 'confirm') {
        if (this.reveal < head.text.length) this.reveal = head.text.length;
        else {
          this.queue.shift();
          this.lastLine = { who: head.who, text: head.text };
          this.reveal = 0;
          if (head.kind === 'choice') {
            const pick = this.choiceSel;
            this.choiceSel = 0;
            head.on(pick);
          }
          audio.sfx('text');
        }
      }
      return;
    }
    // Something is about to happen (a second key in the same frame): it is not hers to act yet.
    if (head) return;
    if (k === 'ledger') {
      this.ledgerOpen = true;
      this.ledgerSel = 0;
      audio.sfx('load');
      return;
    }
    if (k === 'confirm') this.interact();
    // A tap is a step, even between frames.
    if ((k === 'up' || k === 'down' || k === 'left' || k === 'right') && this.move >= 1 && !this.battle && !this.leaving) this.tryStep(k);
  }

  // ------------------------------------------------------------------ moving

  update(dt: number, held4: { up: boolean; down: boolean; left: boolean; right: boolean }): void {
    this.t += dt;
    // Run 'do' steps as soon as they come up.
    while (this.queue.length && this.queue[0].kind === 'do') {
      const st = this.queue.shift() as { kind: 'do'; fn: () => void };
      st.fn();
    }
    const head = this.queue[0];
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      const before = Math.floor(this.reveal);
      const who = personaOf(head.who);
      this.reveal = Math.min(head.text.length, this.reveal + dt * 60 * (who?.pace ?? 1));
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(voiceOfSpeaker(head.who));
    }
    if (this.move < 1) {
      this.move = Math.min(1, this.move + dt / (this.state === 'drowned' ? 0.2 : 0.11));
      return;
    }
    if (this.busy || this.ledgerOpen || this.battle || this.leaving || this.descend) return;
    const dir: Dir | null = held4.up ? 'up' : held4.down ? 'down' : held4.left ? 'left' : held4.right ? 'right' : null;
    if (!dir) return;
    this.tryStep(dir);
  }

  private tryStep(dir: Dir): void {
    this.facing = dir;
    const nx = this.x + DX[dir];
    const ny = this.y + DY[dir];
    if (!this.walkable(nx, ny)) return;
    this.trailFrom = this.trail.map((p) => ({ ...p }));
    this.trail.unshift({ x: this.x, y: this.y });
    this.trail.length = 3;
    this.from = { x: this.x, y: this.y };
    this.x = nx;
    this.y = ny;
    this.move = 0;
    this.lightDirty = true;
    this.stepped();
  }

  private walkable(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= W || y >= H) return false;
    const ch = this.grid[y][x];
    if (WALL.has(ch)) return false;
    if (ch === '~') return this.state === 'drowned';
    if (BLOCK.has(ch)) return false;
    return true;
  }

  /** The lantern's reach, in tiles. */
  get reach(): number {
    const names = held().length;
    const base = this.state === 'drowned' ? 2.6 : 3.2;
    return Math.min(9, base + (this.oil / 100) * (this.state === 'drowned' ? 2.8 : 4) + names * 0.35);
  }

  private stepped(): void {
    audio.surface = this.floor;
    audio.step(Math.min(1, this.company?.length ?? 1));
    const names = held().length;
    this.oil = Math.max(0, this.oil - 0.22 * (1 + names * 0.1));
    if (this.oil <= 0 && !this.flags.has('saidDry')) {
      this.flags.add('saidDry');
      this.say('SERA', 'The lantern’s nearly dry. Stay close. Closer than that.');
    } else if (this.oil < 20 && !this.flags.has('saidLow')) {
      this.flags.add('saidLow');
      this.say('LINNET', '(The flame’s gone blue at the bottom. That means low. I read it somewhere. I’m not guessing.)');
    }
    const ch = this.grid[this.y][this.x];
    if (OIL.has(ch)) {
      this.grid[this.y][this.x] = '.';
      this.flags.add(`took:${ch}`);
      this.oil = Math.min(100, this.oil + 35);
      audio.sfx('oil');
      this.say(undefined, this.state === 'drowned' ? 'A guild flask, still stoppered. Oil keeps under water. Sera fills the lantern.' : 'A guild flask, half full, left on a ledge for whoever came next. Sera fills the lantern.');
      return;
    }
    if (ch === 'S') {
      this.ask(undefined, 'The stair up to the Oil Market.', ['Go up', 'Stay'], (i) => {
        if (i === 0) this.leaving = true;
      });
      return;
    }
    if (ch === 'Y') {
      // Further down than anyone thought there was: the top of the Letting Stair, and Old Lethe.
      const been = this.flags.has('letting:came');
      this.ask(undefined, been ? 'The old stair under the drain room, down to the carved gallery.' : 'Behind the drain room’s back wall, where the stone has slumped, a stair goes on down. It is not the guild’s: the steps are worn in the middle by more feet than Vell has ever had.', ['Go down', 'Stay'], (i) => {
        if (i === 0) this.descend = true;
      });
      return;
    }
    if (ch === 'U') {
      if (!this.flags.has('met') && this.state === 'dry') {
        this.say(undefined, 'A ladder up through a hatch into the market. Not yet: the valves are still turning.');
        return;
      }
      this.ask(undefined, 'The ladder up through the hatch.', ['Climb out', 'Stay'], (i) => {
        if (i === 0) this.leaving = true;
      });
      return;
    }
    if (this.x >= 83 && !this.flags.has('guild') && this.state === 'dry') {
      const n = this.flags.has('corin') ? 2 : 3;
      this.say(undefined, `${n === 3 ? 'Three' : 'Two'} wick-men stand at the cistern’s edge in guild coats, their wicks bowed, keeping the Keeper’s watch. They turn toward the lantern.`);
      if (n === 2) this.say('BRYN', 'There’s a gap in the line where a third should be.');
      this.act(() => {
        this.battle = { kind: 'guild', foes: n === 3 ? ['wickman', 'wickman', 'wickman'] : ['wickman', 'wickman'], lead: 'The guild who stayed: they keep the Keeper’s watch.' };
      });
      return;
    }
    // In the dark the Echoes come, and they come sooner for someone carrying names.
    this.stepsSinceFight++;
    const zone = zoneOf(this.x, this.y);
    if (this.state === 'dry' && zone !== 'THE STAIR' && zone !== "TOBIN'S ROOM" && zone !== 'THE CISTERN' && this.stepsSinceFight > 14) {
      const lit = this.staticLight(this.x, this.y) > 0.25;
      const chance = 0.028 * (1 + names * 0.18) * (this.oil <= 0 ? 2 : 1) * (lit ? 0.35 : 1);
      if (Math.random() < chance) this.ambush(names);
    }
    // Drowned, it is not echoes. Something lets go of the lines as the lantern goes by.
    if (this.state === 'drowned' && zone !== 'THE STAIR' && zone !== "TOBIN'S ROOM" && zone !== 'THE CISTERN' && this.stepsSinceFight > 22) {
      if (Math.random() < 0.03 * (this.staticLight(this.x, this.y) > 0.25 ? 0.35 : 1)) this.drownedAmbush();
    }
  }

  /** What was always down here and kept out of the way of the lamps. There are no lamps now. */
  private drownedAmbush(): void {
    // (In a tunnel, somebody alone meets one of anything.)
    const aboard = this.company?.length ?? 1;
    const n = aboard <= 1 ? 1 : packSize(aboard, Math.random());
    const packs = UNDER_PACKS.filter((p) => p.length === n);
    const foes = packs[Math.floor(Math.random() * packs.length)];
    const lead: Record<string, string> = {
      valvewight: 'A wheel is turning in the dark ahead, very slowly, with somebody’s hands still on it.',
      tagswarm: 'Every tag that ever came off its hook is hanging in the water, and they all turn edge-on at once.',
    };
    this.act(() => {
      this.battle = { kind: 'under', foes: [...foes], lead: lead[foes[0]] };
    });
  }

  private ambush(names: number): void {
    const sets = [
      ['echo', 'wickman'],
      ['echo', 'echo'],
      ['wickman', 'echo', 'echo'],
    ];
    const foes = sets[Math.floor(Math.random() * sets.length)];
    const lead = names > 2 ? 'Borrowed voices come down the tunnel, saying the names Sera carries.' : 'Something comes along the pipes toward the light.';
    if (names > 2 && !this.flags.has('saidEcho')) {
      this.flags.add('saidEcho');
      this.say('ODALYS', 'They’re saying the names you’re carrying. Hear that? They want them.');
    }
    this.act(() => {
      this.battle = { kind: 'under', foes, lead };
    });
  }

  // ------------------------------------------------------------------ looking at things

  /** What is in front of Sera, or next to her if nothing is. */
  private target(): { x: number; y: number; ch: string } | null {
    const tries: Array<[number, number]> = [[DX[this.facing], DY[this.facing]], [0, -1], [0, 1], [-1, 0], [1, 0]];
    for (const [dx, dy] of tries) {
      const x = this.x + dx;
      const y = this.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const ch = this.grid[y][x];
      if (/[a-hA-Z0-9]/.test(ch) && ch !== 'S' && ch !== 'U' && ch !== 'K' && ch !== 'Y') return { x, y, ch };
    }
    return null;
  }

  private label(ch: string): string {
    if (TAG_OF[ch]) return 'read the tag';
    if ('LMN'.includes(ch)) return this.flags.has(`way:${ch}`) ? 'rest at the lamp' : 'look at the dead lamp';
    if (ch === 'D') return 'the Keeper’s door';
    if (ch === 'V') return 'the Letting Drain';
    if (ch === 'C') return 'the sleeping wick-man';
    if (ch === 'H' || ch === 'W' || ch === 'w') return this.flags.has('met') ? 'Hesper' : 'the woman at the wheel';
    return 'look';
  }

  private interact(): void {
    const tg = this.target();
    if (!tg) return;
    const ch = tg.ch;
    if (TAG_OF[ch]) this.readTag(TAG_OF[ch]);
    else if ('LMN'.includes(ch)) this.deadLamp(ch);
    else if (ch === 'D') this.door();
    else if (ch === 'V') this.drain();
    else if (ch === 'C') this.corin();
    else if (ch === 'H' || ch === 'W' || ch === 'w') this.keeper();
    else this.lore(ch);
  }

  private readTag(id: string): void {
    const d = NAMES[id];
    const drowned = this.state === 'drowned';
    if (drowned) this.say(undefined, 'The paint has gone. The brass still holds the shapes of the letters, and the lantern finds them.');
    if (id === 'tobin') this.say(undefined, drowned ? 'The stool has floated to the ceiling. The little lamp is still tied to it, and still lit.' : 'A stool, and on it a child’s lamp small enough to hold in one hand. It is lit. Someone has trimmed it for a very long time.');
    if (id === 'dace' && !drowned) this.say(undefined, 'This tag is new. The paint is still wet.');
    this.say(undefined, d.tag);
    const first = learn(id);
    if (first) {
      this.act(() => audio.sfx('nameRead'));
      if (!drowned) this.tagTalk(id);
      this.say(undefined, `${d.name} is in the ledger, held.`);
    } else this.say(undefined, `${d.name}. ${fateOf(id) === 'let' ? 'Let go, at the drain.' : 'Already in the ledger.'}`);
  }

  private tagTalk(id: string): void {
    switch (id) {
      case 'ellis':
        this.say('SERA', 'Maud’s Ellis. She trimmed his wick every night. She thought it was just a stubborn lamp.');
        this.say('LINNET', '(Three years past. The guild should have cut it.)');
        this.say('ODALYS', 'Should have. Everyone’s full of should have, tonight.');
        break;
      case 'hask':
        this.say('BRYN', 'Baker’s mum. Six names on his lamp and he’d tell you all six whether you asked or not.');
        this.say('SERA', 'He never asked for her to be cut. Nobody told him she wasn’t.');
        break;
      case 'pip':
        this.say(undefined, 'Under the tag, scratched in another hand: his mother still trims it.');
        this.say('ODALYS', '…Five.');
        if (this.here('ODALYS')) this.say('BRYN', 'Leave it, Odalys.');
        this.say('ODALYS', 'I wasn’t going to say anything.');
        break;
      case 'dace':
        this.say('SERA', '…That’s Dace.');
        this.say('BRYN', 'Somebody down here knew him by tonight.');
        this.say('SERA', 'He hated the dark. He said it was cheaper. He wouldn’t want a line.');
        this.say('LINNET', '(Do you want me to write him down?)');
        this.say('SERA', 'Write him down.');
        break;
      case 'tobin':
        this.say('SERA', '“My boy.”');
        this.say('ODALYS', 'That’s not guild lettering. That’s a mother’s.');
        break;
      case 'marren':
        this.say('LINNET', '(This one’s been polished. With a sleeve, I think. Often.)');
        this.say('SERA', 'Someone comes and stands here.');
        break;
      case 'corin':
        this.say('BRYN', '“He asked.” Asked not to be cut, or asked to stay down here?');
        this.say('SERA', 'Both, I think.');
        break;
      case 'crane':
        this.say('LINNET', '(Cut. This one’s cut. It’s the only one I’ve seen.)');
        this.say('SERA', 'She asked for it.');
        break;
    }
  }

  private lore(ch: string): void {
    const drowned = this.state === 'drowned';
    switch (ch) {
      case '1':
        this.say(undefined, 'A guild board, carved deep: WHEN A NAME IS GONE, CUT ITS LINE AND LET THE LIGHT GO OUT. THE RIVER TAKES WHAT WE LET GO, AND THE OIL GOES TO THE LIVING. — THE LETTING.');
        if (!this.flags.has('l1')) {
          this.flags.add('l1');
          this.say('BRYN', 'Sensible people, your lamplighters.');
          this.say('SERA', 'They were.');
        }
        break;
      case '2':
        this.say(undefined, 'A letter rolled tight and pushed into a pipe joint. A guild order: “Keeper. The Ferrow line, the Hask line, the Lisle line and forty others are past their year. Cut them. The poor quarter is going dark.” Across it, in large careful letters: NO.');
        break;
      case '3':
        this.say(undefined, drowned ? 'The chalk is gone. Someone scratched the lines into the brick before the water came, so they would stay.' : 'Chalk on the brick, at a child’s height: a boat, a lamp in the boat, a sun with too many rays. Someone has gone over the lines again and again so they won’t fade.');
        break;
      case '4':
        this.say(undefined, 'Tally marks in fives, all along the wall and round the corner. Eleven years of nights, if they are nights.');
        if (!this.flags.has('l4')) {
          this.flags.add('l4');
          this.say('LINNET', '(Four thousand and some. I counted the first wall. Sorry. I count when I’m nervous.)');
          this.say('SERA', 'So do I.');
        }
        break;
      case '5':
        this.say(undefined, 'The Keeper’s book, open on a lectern. Every page is the same: the oil that came in, the oil that went out, and where. Every line goes to the dead. At the foot of each page, smaller: still lit.');
        if (!this.flags.has('l5')) {
          this.flags.add('l5');
          this.say('ODALYS', 'She’s been starving the living to keep the dead lit.');
          this.say('SERA', 'She’s been leaving a light on for someone. That’s all it is. It’s just very big.');
        }
        break;
      case '6':
        this.say(undefined, 'A basket of brass tags, each with a notch cut through the name. The last one in is Agnes Crane’s. After hers, nobody’s was cut.');
        break;
      case '7':
        this.say(undefined, drowned ? 'The chair is still here. The coat has gone.' : 'A chair, and a blanket on it, and on the blanket, folded very small, a child’s coat with the elbows mended.');
        break;
      case '8':
        this.say(undefined, drowned ? 'A cup, still on its saucer, under the sea.' : 'A cup of tea gone cold with a skin on it. The spoon is laid beside it, just so.');
        break;
    }
  }

  private nextToLitLamp(): boolean {
    for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
      const ch = this.grid[this.y + dy]?.[this.x + dx];
      if (ch && 'LMN'.includes(ch) && this.flags.has(`way:${ch}`)) return true;
    }
    return false;
  }

  private deadLamp(ch: string): void {
    const lit = this.flags.has(`way:${ch}`);
    if (lit) {
      const id = [...this.flags].find((f) => f.startsWith(`wayname:${ch}:`))?.split(':')[2];
      const who = id ? NAMES[id]?.name : undefined;
      this.say(undefined, `${this.state === 'drowned' ? `Still burning, under the sea${who ? `, with ${who}’s name cut into its post` : ''}. A name keeps a lamp lit wherever it is` : `The lamp burns${who ? ` with ${who}’s name cut into its post` : ''}`}. The lantern is filled from it. (X: you can save here.)`);
      this.act(() => {
        this.oil = 100;
        this.safe = { x: this.x, y: this.y };
        audio.sfx('rest');
      });
      return;
    }
    this.say(undefined, 'A dead lamp on its post. With the Lampwright’s Knife, Sera can cut a name into the post and light it again: a Waystone, to rest by.');
    const names = held();
    if (!names.length) {
      this.say('SERA', 'I need a name to cut. There are names on the walls.');
      return;
    }
    const opts = names.slice(0, 4).map((id) => NAMES[id].name);
    this.ask('SERA', 'Whose name will keep it?', [...opts, 'Not now'], (i) => {
      if (i >= opts.length) return;
      const id = names[i];
      setFate(id, 'kept');
      this.flags.add(`way:${ch}`);
      this.flags.add(`wayname:${ch}:${id}`);
      this.story.add(`under:way:${ch}`);
      this.oil = 100;
      this.safe = { x: this.x, y: this.y };
      this.lightDirty = true;
      audio.sfx('nameKept');
      this.say('SERA', `${NAMES[id].name}. Stay lit.`);
      this.say(undefined, `The knife goes in easily, as if the post was waiting. The lamp takes. ${NAMES[id].name} is kept in it now, and out of the lantern. (X: you can save here.)`);
      if (id === 'dace') this.say('BRYN', 'He’d have complained about the price of the oil.');
      if (id === 'pip') this.say('ODALYS', 'Good. Somewhere with a light on.');
    });
  }

  private door(): void {
    if (this.flags.has('door')) return;
    this.say(undefined, 'The Keeper’s door: iron, with a valve wheel for a handle and a brass plate that asks, WHOSE LINE IS THIS?');
    if (fateOf('tobin') === 'let') {
      this.say('A VOICE', '…Someone let him go at the drain. I heard it go past.');
      this.say('A VOICE', 'Come in, then.');
      this.act(() => this.openDoor());
      return;
    }
    const names = sayable();
    if (!names.length) {
      this.say('SERA', 'I don’t know whose. Not yet.');
      return;
    }
    // The last five learned; Tobin's is always among them once it has been read, or the door could shut for good.
    const last = names.slice(-5);
    const ids = names.includes('tobin') && !last.includes('tobin') ? ['tobin', ...last.slice(1)] : last;
    const opts = ids.map((id) => NAMES[id].name);
    this.ask('SERA', 'Say a name to the plate.', [...opts, 'Not now'], (i) => {
      if (i >= ids.length) return;
      if (ids[i] === 'tobin') {
        this.say('SERA', 'Tobin Vane.');
        this.say(undefined, 'Something heavy on the far side lets go. The door opens on warm air and the smell of a great deal of oil.');
        this.act(() => this.openDoor());
      } else {
        this.say('SERA', `${NAMES[ids[i]].name}.`);
        this.say(undefined, 'The plate does not move. Whoever set this door set it to one name only.');
        if (!knows('tobin')) this.say('LINNET', '(Someone this close to the Keeper. Someone she’d set a door to. We passed a little room off the Feeds.)');
      }
    });
  }

  private openDoor(): void {
    this.flags.add('door');
    this.grid[8][80] = '.';
    this.lightDirty = true;
    audio.sfx('ironDoor');
  }

  private corin(): void {
    this.say(undefined, 'A wick-man in a guild coat sits against the pipes with his knees drawn up, asleep, if they sleep. The wick where his head was burns very low. His tag is on the pipe just above him.');
    if (knows('corin') && fateOf('corin') !== 'let') {
      this.ask('SERA', '', ['Say his name', 'Let him sleep'], (i) => {
        if (i !== 0) return;
        this.say('SERA', 'Corin Ash.');
        this.say(undefined, 'The wax of his face fills in for a moment: a broad man with bad teeth, kind about the eyes.');
        this.say('CORIN ASH', 'Is it morning? …Tell Hesper I’ve gone up. Tell her it’s all right to.');
        this.say(undefined, 'He goes out the way you turn a lamp down in a room where someone is sleeping.');
        this.act(() => {
          setFate('corin', 'given');
          this.flags.add('corin');
          this.replace('C', '.');
          this.lightDirty = true;
          audio.sfx('lampOut');
        });
      });
      return;
    }
    this.ask('SERA', '', ['Wake him', 'Let him sleep'], (i) => {
      if (i !== 0) return;
      this.say(undefined, 'The light touches the wax, and the wick flares, and he stands up all at once.');
      this.act(() => {
        this.flags.add('corin');
        this.replace('C', '.');
        this.battle = { kind: 'under', foes: ['wickman', 'echo'], lead: 'A lamplighter whose name went out, woken by the light.' };
      });
    });
  }

  private drain(): void {
    this.say(undefined, 'The Letting Drain. Under the grating the river goes past in the dark, very fast. The guild let their names go here.');
    const names = held();
    if (!names.length) {
      this.say('SERA', this.state === 'drowned' ? 'Nothing to let go. Not that I’m carrying.' : 'I’m not carrying anyone. Not yet.');
      return;
    }
    const opts = names.slice(0, 4).map((id) => NAMES[id].name);
    this.ask('SERA', 'Let a name go?', [...opts, 'Not now'], (i) => {
      if (i >= opts.length) return;
      const id = names[i];
      this.act(() => audio.sfx('nameLet'));
      this.say(undefined, `Sera says it once, clearly, and opens her hand over the water. A small light goes down through the grating and is gone.`);
      this.act(() => {
        setFate(id, 'let');
        this.oil = Math.min(100, this.oil + 15);
        this.lightDirty = true;
      });
      const lines: Record<string, Array<[string, string]>> = {
        dace: [['SERA', 'Go on, Dace. Run.']],
        pip: [['ODALYS', 'There. You’re not five any more. You’re the river.']],
        tobin: [['SERA', 'I’m sorry. She’ll have to do the rest herself.']],
        ellis: [['SERA', 'Maud can stop trimming it now. She won’t know why it went out. I hope it’s easier.']],
        hesper: [['BRYN', 'Didn’t think she’d want carrying.'], ['SERA', 'No.']],
        crane: [['LINNET', '(Second time. Agnes Crane, let go twice. I think she’d laugh.)']],
      };
      for (const [who, text] of lines[id] ?? [['LINNET', '(I’ll keep the spelling. Only the spelling.)']]) this.say(who, text);
      if (!this.flags.has('letOnce')) {
        this.flags.add('letOnce');
        const asks = ['ODALYS', 'BRYN', 'LINNET'].find((k) => this.here(k));
        if (asks) {
          this.say(asks, 'Lighter?');
          this.say('SERA', '…Yes. I didn’t think it would be.');
        }
      }
    });
  }

  // ------------------------------------------------------------------ the Keeper

  private keeper(): void {
    if (this.state === 'drowned') {
      this.drownedKeeper();
      return;
    }
    if (this.flags.has('met')) {
      this.say('HESPER VANE', this.flags.has('cut') ? 'Go on up. I know where the living lines are. I’ll keep those.' : 'Mind the pool on your way out. Tell him— no. There’s no one up there to tell.');
      return;
    }
    if (!this.flags.has('guild')) return;
    this.flags.add('met');
    this.say(undefined, 'At the great wheel a woman in a lamplighter’s coat turns a valve a quarter turn, writes in a book, and turns another. She does not look up.');
    this.say('HESPER VANE', 'Mind the pool. It’s deeper than it looks. Everything down here is.');
    this.say('SERA', 'You’re the Keeper.');
    this.say('HESPER VANE', 'Hesper Vane. Somebody should know it, for when I’m wax. The guild’s all wax now, upstairs. They kept walking their rounds.');
    this.act(() => {
      learn('hesper');
      audio.sfx('nameRead');
    });
    this.say(undefined, 'Hesper Vane is in the ledger, held.');
    this.say('SERA', 'The lines. You never cut them.');
    this.say('HESPER VANE', 'I cut Agnes Crane’s. She asked me. Then I went home, and Tobin had a fever, and by the morning he had a line.');
    this.say('HESPER VANE', 'I couldn’t. Not his. And if not his, how could I cut anyone else’s? Everyone down here is somebody’s Tobin.');
    this.say('LINNET', '(The poor quarter went dark for it.)');
    this.say('HESPER VANE', 'I know what it cost. I have it written down to the drop.');
    this.say('ODALYS', 'Then cut them. The river’s coming whether you do or not.');
    this.say('HESPER VANE', 'When the river comes they’ll all go out anyway. At least they’ll go out lit.');
    this.say('SERA', 'Two hundred and twelve lamps in the Gallery. I counted. The poor quarter has eleven.');
    this.say('HESPER VANE', 'A counter. So was he.');
    this.ask('SERA', 'The lines.', ['Let them go', 'Leave them lit'], (i) => (i === 0 ? this.letLines() : this.keepLines()));
  }

  private letLines(): void {
    this.say('SERA', 'Let them go, Hesper. Not because they don’t matter. Because the oil is for whoever is still in the dark up there.');
    this.say('HESPER VANE', '…You’ll have to say his. I can turn the wheel or I can say his name. I’ve never once managed both.');
    const tf = fateOf('tobin');
    if (tf === 'let') {
      this.say('HESPER VANE', 'No. You said it already, at the drain. I heard it go past. He’s gone on ahead, then.');
    } else if (tf) {
      this.say('SERA', 'Tobin Vane.');
      this.say('HESPER VANE', 'Tobin Vane. Seven. My boy.');
      this.act(() => setFate('tobin', 'given'));
    } else {
      this.say('SERA', 'I don’t know his name. I’m sorry.');
      this.say('HESPER VANE', 'Tobin. It was Tobin.');
      this.say(undefined, 'It is the first time she has said it aloud in eleven years. It comes out quite ordinary.');
    }
    this.act(() => audio.scene('linesCut'));
    this.say(undefined, 'She turns the wheel all the way round. Down the Gallery the lamps go out one by one, very gently, the way you close doors in a house where people are sleeping.');
    this.act(() => {
      this.flags.add('cut');
      this.story.add('under:let');
      this.story.delete('under:held');
      this.lightDirty = true;
    });
    this.say(undefined, 'Then, through every grating, the street lamps of the poor quarter take the oil and flare, one after another, all the way up the hill.');
    this.say('BRYN', 'Would you look at that.');
    this.say('ODALYS', '…Huh.');
    this.say('HESPER VANE', 'Go on up. I’ll stay. Somebody has to keep the lines for the living, and I know where every one of them runs.');
    this.say('SERA', 'Eleven. Twelve. Thirteen… I’ll lose count. Good.');
    this.act(() => this.finish());
  }

  private keepLines(): void {
    this.say('SERA', 'Keep them lit. They aren’t mine to cut.');
    this.say('HESPER VANE', 'No. They aren’t.');
    this.act(() => audio.sfx('valve'));
    this.say(undefined, 'She goes back to the wheel. A quarter turn, a line in the book, another quarter turn.');
    this.say('HESPER VANE', 'If you pass his room on the way out, trim the wick. Just a little. He never liked it smoking.');
    this.act(() => {
      this.flags.add('kept');
      this.story.add('under:held');
      this.story.delete('under:let');
    });
    this.say('BRYN', 'Right.');
    this.say('ODALYS', 'It’s the wrong choice. I’d have made it too.');
    this.say(undefined, 'Behind them the Gallery stays lit, two hundred and twelve lamps for nobody. Above them the poor quarter stays dark.');
    this.act(() => this.finish());
  }

  private finish(): void {
    this.story.add('under:done');
    this.oil = 100;
    this.say(undefined, 'The ladder at the far end of the cistern goes up through a hatch into the market.');
  }

  private drownedKeeper(): void {
    if (this.flags.has('cut') || this.story.has('under:let')) {
      this.say(undefined, 'The wheel is still. Every line has been cut and its brass end tied off, neatly, the way the guild taught. The book lies open on the wheel’s rim.');
      this.say(undefined, 'In the last alcove one lamp is burning, on a new line. The tag is freshly cut, in a careful hand: IVY FERROW · BORN THE NIGHT OF THE FLOOD · LIVING.');
      this.say(undefined, 'The last line in the book, under the sea: “Ivy Ferrow, one lamp. Living. Going up now. — H.V.”');
      this.say('SERA', 'Maud has a granddaughter.');
      this.say('BRYN', 'Course she has. People are stubborn.');
      this.say('ODALYS', 'She went up. The Keeper. She cut her own line and went up.');
      this.say('SERA', 'She kept one for the living first.');
      return;
    }
    this.say(undefined, 'Hesper is at the wheel. The wax has her to the shoulders, and she is still turning it: a quarter turn, and another. The lines go nowhere now. The lamps they feed are under the sea.');
    const opts: string[] = [];
    const ids: string[] = [];
    if (knows('tobin') && fateOf('tobin') !== 'let') {
      opts.push('Say “Tobin Vane”');
      ids.push('tobin');
    }
    if (knows('hesper') && fateOf('hesper') !== 'let') {
      opts.push('Say “Hesper Vane”');
      ids.push('hesper');
    }
    if (!opts.length) {
      this.say(undefined, 'She can’t hear you. Nobody has said a name she knows in a very long time.');
      this.say('LINNET', '(If we knew what to call her. If we knew who she was waiting for.)');
      return;
    }
    this.ask('SERA', '', [...opts, 'Leave her'], (i) => {
      if (i >= ids.length) return;
      if (ids[i] === 'tobin') {
        this.say('SERA', 'Tobin Vane.');
        this.say('HESPER VANE', '…Tobin?');
        this.say(undefined, 'Her hands stop. For a moment there is a face in the wax, listening very hard to something a long way off.');
        this.say('HESPER VANE', 'Oh. He isn’t down here, is he. He never was.');
        this.act(() => {
          setFate('tobin', 'given');
          audio.sfx('nameGiven');
        });
      } else {
        this.say('SERA', 'Hesper Vane.');
        this.say('HESPER VANE', 'Somebody… knew it.');
        this.act(() => {
          setFate('hesper', 'given');
          audio.sfx('nameGiven');
        });
      }
      this.say(undefined, 'She lets go of the wheel. Along the drowned Gallery the last lamps go out, gently, one by one, and the water is only water.');
      this.say('SERA', 'It isn’t too late. It’s only later.');
      this.act(() => {
        this.flags.add('cut');
        this.story.add('under:latelet');
        this.lightDirty = true;
        audio.sfx('lampOut');
      });
    });
  }

  // ------------------------------------------------------------------ light

  private opaque(x: number, y: number): boolean {
    const ch = this.grid[y]?.[x];
    return ch === undefined || WALL.has(ch);
  }

  private los(x0: number, y0: number, x1: number, y1: number): boolean {
    let x = x0;
    let y = y0;
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (x === x1 && y === y1) return true;
      if (!(x === x0 && y === y0) && this.opaque(x, y)) return false;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }

  private sources(): Array<{ x: number; y: number; r: number; k: number; warm: number }> {
    const out: Array<{ x: number; y: number; r: number; k: number; warm: number }> = [];
    const drowned = this.state === 'drowned';
    const cut = this.flags.has('cut');
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const ch = this.grid[y][x];
        if (ch === '+' && !cut) out.push({ x, y, r: drowned ? 2.2 : 3, k: drowned ? 0.35 : 0.5, warm: 1 });
        else if (ch === '^') out.push({ x, y, r: 2.6, k: this.flags.has('cut') ? 0.55 : 0.3, warm: cut ? 0.8 : 0.2 });
        else if ('LMN'.includes(ch) && this.flags.has(`way:${ch}`)) out.push({ x, y, r: 4.5, k: 0.8, warm: 1 });
        else if (ch === 'e') out.push({ x, y, r: 3, k: 0.55, warm: 1 });
        else if (ch === 'H' && !(drowned && cut)) out.push({ x, y, r: 4, k: 0.6, warm: 1 });
        else if (ch === 'C') out.push({ x, y, r: 2, k: 0.3, warm: 1 });
      }
    }
    if (drowned && cut) out.push({ x: 96, y: 3, r: 3.2, k: 0.7, warm: 1 }); // Ivy Ferrow's lamp
    return out;
  }

  private staticLight(x: number, y: number): number {
    return this.light[y * W + x];
  }

  private relight(): void {
    this.light.fill(0);
    this.warm.fill(0);
    const add = (sx: number, sy: number, r: number, k: number, warm: number, mark: boolean): void => {
      const R = Math.ceil(r);
      for (let y = sy - R; y <= sy + R; y++) {
        for (let x = sx - R; x <= sx + R; x++) {
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const d = Math.hypot(x - sx, y - sy);
          if (d > r) continue;
          if (!this.los(sx, sy, x, y)) continue;
          const v = k * (1 - (d / r) ** 1.4);
          const i = y * W + x;
          if (v > this.light[i]) {
            this.light[i] = v;
            this.warm[i] = warm;
          }
          if (mark && v > 0.08) this.seen[i] = 1;
        }
      }
    };
    for (const s of this.sources()) add(s.x, s.y, s.r, s.k, s.warm, false);
    // Sera's lantern, last: it is the light that lets her remember what she has seen.
    add(this.x, this.y, this.reach, 1, 1, true);
    this.lightDirty = false;
  }

  // ------------------------------------------------------------------ drawing

  draw(s: Screen, t: number): void {
    if (this.lightDirty) this.relight();
    const drowned = this.state === 'drowned';
    s.fill(0, 0, COLS, 60, INK.ink);
    const k = this.move;
    const fx = this.from.x + (this.x - this.from.x) * k;
    const fy = this.from.y + (this.y - this.from.y) * k;
    // A close camera: each tile is four characters by two, following Sera both ways.
    const camX = Math.max(0, Math.min(W - VW, fx - VW / 2 + 0.5));
    const camY = Math.max(0, Math.min(H - VH, fy - VH / 2 + 0.5));
    const ox = -camX * TW;
    const oy = 4 - camY * TH;
    const x0 = Math.max(0, Math.floor(camX) - 1);
    const y0 = Math.max(0, Math.floor(camY) - 1);
    for (let y = y0; y < Math.min(H, y0 + VH + 3); y++) {
      for (let x = x0; x < Math.min(W, x0 + VW + 3); x++) {
        const sx = Math.round(x * TW + ox);
        const sy = Math.round(y * TH + oy);
        if (sx <= -TW || sx >= COLS || sy < 3 || sy >= 46) continue;
        const i = y * W + x;
        let L = this.light[i];
        const remembered = this.seen[i] === 1;
        if (L < 0.06 && !remembered) continue;
        // The lantern breathes.
        if (L > 0) L = Math.max(0, L + 0.04 * Math.sin(t * 9 + i));
        this.drawTile(s, sx, sy, x, y, L, remembered, t, drowned);
      }
    }
    // The party: Sera with the lantern, the others a step behind each.
    const followers = PARTY.slice(1).filter((key) => this.here(key.toUpperCase())).map((key, n) => {
      const a = this.trailFrom[n] ?? this.trail[n];
      const b = this.trail[n];
      const dir: Dir = b.x > a.x ? 'right' : b.x < a.x ? 'left' : b.y < a.y ? 'up' : 'down';
      return { key, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir };
    });
    const walking = k < 1;
    for (const f of followers.reverse()) this.drawFig(s, f.key, Math.round(f.x * TW + ox), Math.round(f.y * TH + oy), f.dir, t, false, false, walking);
    this.drawFig(s, 'sera', Math.round(fx * TW + ox), Math.round(fy * TH + oy), this.facing, t, true, false, walking);
    if (drowned) {
      // Bubbles from the party, rising.
      for (let n = 0; n < 7; n++) {
        const bx = Math.round(fx * TW + ox + 2 + Math.sin(t * 2 + n) * 2);
        const by = Math.round(fy * TH + oy - 2 - ((t * 3 + n * 1.7) % 8));
        if (by > 3 && by < 46) s.set(bx, by, n % 2 ? 'o' : '.', INK.frost);
      }
    }
    this.drawHeader(s);
    this.drawBox(s, t);
    if (this.ledgerOpen) {
      for (let i = 0; i < COLS * 60; i++) {
        s.bg[i] = INK.ink;
        s.fg[i] = INK.panel;
      }
      drawLedger(s, this.ledgerSel);
    }
  }

  private drawTile(s: Screen, sx: number, sy: number, x: number, y: number, L: number, rem: boolean, t: number, drowned: boolean): void {
    const ch = this.grid[y][x];
    const lit = L > 0.06;
    // Three steps of light and one of memory.
    const band = !lit ? 0 : L > 0.62 ? 3 : L > 0.32 ? 2 : 1;
    const warm = this.warm[y * W + x] > 0.5;
    const put = (dx: number, dy: number, c: string, fg: number, bg?: number): void => {
      if (sy + dy < 3 || sy + dy >= 46) return;
      s.set(sx + dx, sy + dy, c, fg, bg);
    };
    const row = (dy: number, cs: string, fg: number, bg: number): void => {
      for (let i = 0; i < TW; i++) put(i, dy, cs[i] ?? ' ', fg, bg);
    };
    // The lantern's pool: warmest in the middle, cooling to the edge. Memory is only an outline.
    const floorBg = drowned ? [INK.ink, INK.panel, INK.slate, INK.teal][band] : [INK.ink, INK.panel, INK.slate, warm ? INK.plum : INK.dust][band];
    const floorFg = drowned ? [INK.panel, INK.slate, INK.teal, INK.frost][band] : [INK.slate, INK.slate, INK.dust, warm ? INK.brass : INK.bone][band];
    if (WALL.has(ch)) {
      const below = this.grid[y + 1]?.[x] ?? '#';
      // Anything set into a wall (a tag, a door, the board) shows its face even with more wall below it.
      const face = (ch !== '#' && ch !== '=' && ch !== '+') || (y + 1 < H && !WALL.has(below));
      const nearFloor = face || [[0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(([dx, dy]) => !WALL.has(this.grid[y + dy]?.[x + dx] ?? '#'));
      if (!nearFloor) return;
      const wallBg = drowned ? [INK.panel, INK.panel, INK.slate, INK.slate][band] : [INK.panel, INK.panel, INK.slate, INK.plum][band];
      const brick = drowned ? [INK.slate, INK.slate, INK.teal, INK.frost][band] : [INK.slate, INK.slate, INK.dust, INK.rose][band];
      const brickRows = (): void => {
        row(0, y % 2 ? '_|__' : '__|_', brick, wallBg);
        row(1, y % 2 ? '__|_' : '_|__', brick, wallBg);
      };
      if (!face) {
        // The top of a wall: dark mass, its edge just catching the light.
        row(0, '    ', brick, lit ? INK.panel : INK.ink);
        row(1, '    ', brick, lit ? INK.panel : INK.ink);
        return;
      }
      if (ch === '#' || !lit) {
        brickRows();
        if (!lit && TAG_OF[ch]) row(0, ' [] ', INK.slate, wallBg);
        if (!lit && ch === '+' && !this.flags.has('cut')) put(2, 0, 'o', INK.ember, INK.ink);
        if (!lit && ch === 'D') row(0, '[  ]', INK.slate, wallBg);
        return;
      }
      const pipes = (): void => row(1, '====', drowned ? INK.teal : band >= 3 ? INK.gold : INK.brass, wallBg);
      if (ch === '=') {
        row(0, '====', drowned ? INK.teal : band >= 3 ? INK.gold : INK.brass, wallBg);
        pipes();
        return;
      }
      if (ch === '+') {
        const on = !this.flags.has('cut');
        row(0, on ? ' () ' : ' () ', on ? INK.gold : INK.slate, wallBg);
        if (on) put(1, 0, 'o', Math.sin(t * 6 + x) > -0.5 ? INK.gold : INK.ember, drowned ? INK.slate : INK.brass);
        pipes();
        return;
      }
      if (TAG_OF[ch]) {
        const id = TAG_OF[ch];
        const read = knows(id);
        const nm = NAMES[id].name;
        const ini = nm[0] + (nm.split(' ')[1]?.[0] ?? '');
        if (read) {
          put(0, 0, '[', INK.brass, wallBg);
          put(1, 0, ini[0], fateOf(id) === 'let' ? INK.lilac : INK.ink, drowned ? INK.dust : INK.bone);
          put(2, 0, ini[1] ?? ' ', fateOf(id) === 'let' ? INK.lilac : INK.ink, drowned ? INK.dust : INK.bone);
          put(3, 0, ']', INK.brass, wallBg);
        } else {
          put(0, 0, '[', INK.brass, wallBg);
          put(1, 0, toScript(ini[0].toLowerCase()), INK.gold, INK.brass);
          put(2, 0, toScript((ini[1] ?? 'a').toLowerCase()), INK.gold, INK.brass);
          put(3, 0, ']', INK.brass, wallBg);
        }
        if (id === 'tobin') return;
        pipes();
        return;
      }
      if (ch === 'D') {
        const open = this.flags.has('door');
        row(0, open ? '|  |' : '[##]', INK.gold, INK.brass);
        row(1, open ? '|  |' : '[()]', INK.gold, INK.brass);
        return;
      }
      if (ch === 'V') {
        row(0, '\\||/', INK.frost, INK.slate);
        row(1, Math.sin(t * 6) > 0 ? '~ ~ ' : ' ~ ~', INK.frost, INK.panel);
        return;
      }
      // Notices, a letter, chalk, tallies.
      if (ch === '1') {
        row(0, '[==]', INK.bone, INK.brass);
        row(1, ' || ', INK.brass, wallBg);
      } else if (ch === '2') {
        row(0, '==@=', INK.brass, wallBg);
        put(2, 0, '@', INK.bone, wallBg);
        pipes();
      } else if (ch === '3') {
        brickRows();
        row(0, ' /\\ ', INK.paper, wallBg);
        row(1, '\\__/', INK.paper, wallBg);
        if (drowned) {
          row(0, ' /\\ ', INK.dust, wallBg);
          row(1, '\\__/', INK.dust, wallBg);
        }
      } else if (ch === '4') {
        row(0, '||||', INK.bone, wallBg);
        row(1, '|||/', INK.bone, wallBg);
      }
      return;
    }
    // Floors, and what stands on them.
    if (ch === '~' && !drowned) {
      for (let dy = 0; dy < TH; dy++) for (let dx = 0; dx < TW; dx++) {
        const g = Math.sin(t * 1.3 + (x * 4 + dx) * 0.7 + (y * 2 + dy) * 1.3);
        put(dx, dy, lit && g > 0.8 ? '~' : ' ', band >= 2 ? INK.brass : INK.plum, INK.ink);
      }
      return;
    }
    for (let dy = 0; dy < TH; dy++) {
      for (let dx = 0; dx < TW; dx++) {
        const n = ((x * 4 + dx) * 7 + (y * 2 + dy) * 13) % 23;
        put(dx, dy, n === 0 ? '.' : n === 7 ? ',' : ' ', floorFg, floorBg);
      }
    }
    if (drowned && lit) {
      const g = Math.sin(t * 1.1 + x * 0.9 + y * 1.3);
      if (g > 0.8) put((x + y) % 4, (x % 2), '~', INK.frost, floorBg);
    }
    if (ch === ',' && lit) {
      put((x * 3) % 4, 0, '~', drowned ? INK.frost : INK.teal, floorBg);
      put((x * 3 + 2) % 4, 1, '~', drowned ? INK.frost : INK.teal, floorBg);
    }
    if (ch === '_') {
      row(0, '====', INK.brass, floorBg);
      row(1, '|  |', INK.brass, INK.ink);
    }
    if (ch === '^') {
      row(0, '#==#', INK.brass, floorBg);
      row(1, '#==#', INK.brass, floorBg);
      if (lit && Math.sin(t * 2 + x) > 0.2) put(1 + Math.floor(t * 3) % 2, Math.floor(t * 2) % 2, "'", this.flags.has('cut') ? INK.gold : INK.frost, floorBg);
    }
    if (!lit) {
      // Remembered: only the shape of things, as dots on the dark.
      row(0, (x + y) % 3 ? '    ' : ' .  ', INK.panel, INK.ink);
      row(1, '    ', INK.panel, INK.ink);
      if (OIL.has(ch) || '5678LMNeWwHC'.includes(ch)) put(1, 1, '.', INK.slate, INK.ink);
      if (ch === 'S' || ch === 'U' || ch === 'Y') row(1, ' .. ', INK.slate, INK.ink);
      return;
    }
    if (OIL.has(ch)) {
      put(1, 0, '(', INK.ember, floorBg);
      put(2, 0, ')', INK.ember, floorBg);
      put(1, 1, '[', INK.brass, floorBg);
      put(2, 1, ']', INK.brass, floorBg);
    } else if (ch === 'S') {
      row(0, '/__/', INK.bone, INK.dust);
      row(1, '/__/', INK.dust, INK.slate);
    } else if (ch === 'Y') {
      row(0, '\\__\\', INK.frost, INK.panel);
      row(1, '\\__\\', INK.teal, INK.ink);
    } else if (ch === 'U') {
      row(0, ' |=|', INK.brass, floorBg);
      row(1, ' |=|', INK.brass, floorBg);
    } else if ('LMN'.includes(ch)) {
      const on = this.flags.has(`way:${ch}`);
      if (on) {
        put(1, 0, '(', INK.brass, INK.brass);
        put(2, 0, '*', Math.sin(t * 7 + x) > -0.4 ? INK.gold : INK.ember, INK.brass);
        put(3, 0, ')', INK.brass, floorBg);
      } else {
        put(1, 0, '(', INK.dust, floorBg);
        put(2, 0, 'i', INK.dust, floorBg);
        put(3, 0, ')', INK.dust, floorBg);
      }
      put(2, 1, '|', on ? INK.brass : INK.slate, floorBg);
    } else if (ch === 'e') {
      put(1, 0, 'o', INK.gold, INK.brass);
      put(2, 0, '*', Math.sin(t * 8) > -0.3 ? INK.gold : INK.ember, INK.brass);
      row(1, ' /\\ ', INK.brass, floorBg);
    } else if (ch === '5') {
      row(0, '[==]', INK.bone, INK.plum);
      row(1, ' || ', INK.brass, floorBg);
    } else if (ch === '6') {
      row(0, 'u==u', INK.brass, floorBg);
      row(1, '\\__/', INK.brass, floorBg);
    } else if (ch === '7') {
      row(0, ' |~ ', INK.dust, floorBg);
      put(2, 0, '~', INK.rose, floorBg);
      row(1, ' |_|', INK.dust, floorBg);
    } else if (ch === '8') {
      put(1, 1, 'c', INK.bone, floorBg);
      put(2, 1, '_', INK.bone, floorBg);
    } else if (ch === 'W' || ch === 'w') {
      const spin = this.flags.has('cut') ? 0 : Math.floor(t * 2) % 4;
      const spoke = ['|', '/', '-', '\\'][spin];
      if (ch === 'W') {
        row(0, ' /--', INK.gold, floorBg);
        row(1, ' \\--', INK.gold, floorBg);
        put(3, 0, spoke, INK.gold, INK.brass);
      } else {
        row(0, '--\\ ', INK.gold, floorBg);
        row(1, '--/ ', INK.gold, floorBg);
        put(0, 1, spoke, INK.gold, INK.brass);
      }
    } else if (ch === 'H') {
      this.drawFig(s, 'hesper', sx, sy, 'right', t, true, drowned && !this.flags.has('cut'), false);
    } else if (ch === 'C') {
      // A wick-man asleep: wax head, the wick burning low, knees up.
      put(1, -1, Math.sin(t * 5) > -0.3 ? '^' : "'", INK.ember);
      put(1, 0, 'o', INK.dust, INK.bone);
      put(2, 0, ' ', INK.bone, INK.bone);
      row(1, ' /\\ ', INK.dust, INK.slate);
    }
  }

  private drawFig(s: Screen, key: string, sx: number, sy: number, dir: Dir, t: number, lantern: boolean, wax = false, walking = false): void {
    const f = FIGS[key];
    if (!f) return;
    const put = (dx: number, dy: number, c: string, fg: number, bg?: number): void => {
      if (sy + dy < 3 || sy + dy >= 46) return;
      s.set(sx + dx, sy + dy, c, fg, bg);
    };
    const hood = wax ? INK.bone : f.hood;
    const coat = wax ? INK.bone : f.coat;
    const face = wax ? INK.dust : f.face;
    const right = dir !== 'left';
    // Head: the hood or hair as a block of colour, the face a pale block on the side they face.
    if (dir === 'up') {
      put(1, -1, ' ', face, hood);
      put(2, -1, ' ', face, hood);
    } else if (dir === 'down') {
      put(1, -1, ' ', face, face);
      put(2, -1, ' ', face, hood);
    } else {
      put(right ? 1 : 2, -1, ' ', face, hood);
      put(right ? 2 : 1, -1, ' ', face, face);
    }
    // Body: the coat, with a trim down the front.
    put(1, 0, right ? ' ' : f.mark, f.trim, coat);
    put(2, 0, right ? f.mark : ' ', f.trim, coat);
    // Hem and feet, stepping when they walk.
    const step = walking ? Math.floor(t * 10) % 2 : 0;
    put(1, 1, step ? '/' : '|', coat);
    put(2, 1, step ? '\\' : '|', coat);
    if (lantern) {
      const lx = right ? 3 : 0;
      put(lx, 0, '*', Math.sin(t * 9) > -0.5 ? INK.gold : INK.ember, key === 'sera' && this.oil <= 0 ? INK.panel : INK.brass);
    }
  }

  private drawHeader(s: Screen): void {
    s.fill(0, 0, COLS, 3, INK.panel);
    s.text(2, 1, this.state === 'drowned' ? 'UNDER-VELL, UNDER THE SEA' : 'UNDER-VELL · THE LONG FEED', INK.gold);
    const zone = zoneOf(this.x, this.y);
    s.text(Math.floor((COLS - zone.length) / 2), 1, zone, INK.bone);
    s.text(112, 1, 'LANTERN', INK.dust);
    const w = 16;
    const filled = Math.round((this.oil / 100) * w);
    for (let i = 0; i < w; i++) s.set(120 + i, 1, i < filled ? '=' : '-', i < filled ? (this.oil < 20 ? INK.ember : INK.gold) : INK.slate);
    const names = `HELD ${held().length}`;
    s.text(138, 1, names, held().length ? INK.gold : INK.dust);
    s.text(146, 1, `LET ${count('let')}`, count('let') ? INK.lilac : INK.dust);
    s.hline(0, 2, COLS, '-', INK.slate);
  }

  private drawBox(s: Screen, t: number): void {
    const head = this.queue.find((q) => q.kind !== 'do') as Step | undefined;
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    s.fill(0, 46, COLS, 14, INK.ink);
    s.window(2, 47, 156, 12, line?.who ? line.who : undefined);
    if (line) {
      const lines = s.wrap(line.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((ln, i) => {
        s.sweep(5, 50 + i * 2, ln, Math.max(0, left), line.who ? INK.ink : INK.plum, INK.brass);
        left -= ln.length;
      });
      const done = this.reveal >= line.text.length;
      if (line.kind === 'choice' && done) {
        const per = Math.max(22, Math.floor(148 / line.options.length));
        line.options.forEach((o, i) => {
          const x = 5 + i * per;
          const on = i === this.choiceSel;
          if (on) s.set(x - 2, 56, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
          s.text(x, 56, o, on ? INK.ink : INK.dust);
        });
      } else if (done) s.set(153, 56, Math.sin(t * 5) > 0 ? 'v' : ' ', INK.gold);
      return;
    }
    const tg = this.target();
    const zone = zoneOf(this.x, this.y);
    const drowned = this.state === 'drowned';
    const cut = this.flags.has('cut');
    const hint: Record<string, string> = {
      'THE STAIR': drowned ? 'The stair goes up to where the Quiet is waiting.' : 'The stair goes back up to the Oil Market. The tunnels go east.',
      'THE FEEDS': drowned ? 'The feed lines run east under the water. The tags are still there.' : 'The feed lines run east, every one with a tag.',
      "TOBIN'S ROOM": drowned ? 'His room. The water has been in it, gently.' : 'A small room off the Feeds. Somebody keeps it.',
      'THE GALLERY OF LINES': cut ? 'Two hundred lamps, cut and dark. The valves are quiet.' : drowned ? 'Two hundred lamps on dead lines, still burning under the sea.' : 'Two hundred lamps on dead lines, still fed. The valves are louder here.',
      'THE LETTING DRAIN': 'The old outflow to the river, where the guild let names go.',
      'THE CISTERN': drowned ? (cut ? 'The wheel is still.' : 'Someone is still turning the wheel.') : this.flags.has('met') ? 'The ladder at the far end goes up into the market.' : 'The great wheel turns. Someone is turning it.',
    };
    s.text(5, 50, hint[zone] ?? '', INK.slate);
    if (tg) s.text(5, 54, `Z  ${this.label(tg.ch)}`, INK.ink);
    s.text(96, 56, 'ARROWS  walk     L  ledger     X  pause', INK.dust);
  }
}

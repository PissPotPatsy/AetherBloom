import { Spot as Pointed, answer, anywhere, halts, hints, hit, pointed, route } from './hands';
import { UNDER_PACKS, packSize } from './waters';
import { COLS, INK, Screen, scriptOf } from './render';
import { audio } from './audio';
import { personaOf, voiceOfSpeaker } from './personality';
import { CLOSE, drawUnder, type UnderWalker } from './lit/under';
import { litPage } from './lit/stage';
import { Company, type Look } from './talk';
import { Telling, readFresh, readIf } from './reading';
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
  | { kind: 'say'; who?: string; text: string; look?: Look }
  | { kind: 'choice'; who?: string; text: string; options: string[]; on: (i: number) => void; look?: Look }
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
const PARTY = ['sera', 'bryn', 'linnet', 'odalys'];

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
  private readonly telling = new Telling();
  private choiceSel = 0;
  private t = 0;
  private story: Set<string>;
  /** She has just taken her hands off the wheel, and it is not heard again. */
  private stilled = false;
  /** Whether there is nobody at the wheel any more, and nothing lit on the lines. */
  get quiet(): boolean {
    return this.stilled || this.flags.has('cut');
  }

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

  /** What is underfoot: nothing, with the sea over all of it, and they swim; else stone, and wet where the channel, the cistern or the drain is beside her. */
  get floor(): 'swim' | 'wet' | 'stone' {
    if (this.state === 'drowned') return 'swim';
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
      this.say('ODALYS', this.flags.has('corin') ? 'Two. The one by the pipes would have made three. At least he got some sleep.' : 'Somebody might have told them they could stop.');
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

  private say(who: string | undefined, text: string, look?: Look): void {
    if (who && this.company && ['BRYN', 'LINNET', 'ODALYS', 'ILM', 'WREN', 'TOLLEN'].includes(who) && !this.company.includes(who)) return;
    this.queue.push({ kind: 'say', who, text, look });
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
    this.say('LINNET', 'The Lamplighters’ feed. (I’ve only seen it on the Registry’s plans.) Every lamp in Vell is on a line, and every line has a name on it.');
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
      this.reveal = this.telling.tell(head, this.reveal, dt, who?.pace ?? 1);
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(voiceOfSpeaker(head.who));
    } else if (!this.queue.length) this.telling.rest();
    if (this.move < 1) {
      this.move = Math.min(1, this.move + dt / (this.state === 'drowned' ? 0.2 : 0.11));
      return;
    }
    if (this.busy || this.ledgerOpen || this.battle || this.leaving || this.descend) {
      this.goal = null;
      return;
    }
    const dir: Dir | null = held4.up ? 'up' : held4.down ? 'down' : held4.left ? 'left' : held4.right ? 'right' : dt > 0 ? this.onward() : null;
    if (!dir) return;
    this.tryStep(dir);
  }

  // ------------------------------------------------------------------ the mouse (hands.ts)

  /** The tile at the page's left and top edge, as last drawn. */
  private cam = { x: 0, y: 0 };
  /** Where a click has sent her, and whether it is something to walk up to and look at. */
  private goal: { x: number; y: number; act: boolean } | null = null;
  /** How far toward it what has been seen will take her. More is seen as she goes. */
  private leg: { x: number; y: number } | null = null;

  /** The thing or the floor under a place on the page: the middle of it is (camX + 20, camY + 10.5), and a tile CLOSE times four cells by two. */
  private tileAt(c: Pointed | null): { x: number; y: number; act: boolean } | null {
    if (!c || c.y < 3 || c.y >= 46) return null;
    const x = this.cam.x + VW / 2 + (c.x - COLS / 2) / (4 * CLOSE);
    const y = this.cam.y + VH / 2 + (c.y - 25) / (2 * CLOSE);
    // Whatever is there to be looked at is easily missed by a little, and stands up from its tile.
    let best: { x: number; y: number; act: boolean } | null = null;
    let near = 0.6;
    for (let ty = Math.max(0, Math.floor(y) - 1); ty <= Math.floor(y) + 1; ty++) for (let tx = Math.floor(x) - 1; tx <= Math.floor(x) + 1; tx++) {
      // (A tag is seen on its wall as soon as the floor under it is.)
      if (!this.isThing(this.grid[ty]?.[tx]) || ![[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => this.seen[(ty + dy) * W + tx + dx])) continue;
      const d = Math.hypot(tx + 0.5 - x, Math.max(0, ty - 0.4 - y, y - ty - 0.8));
      if (d < near) {
        near = d;
        best = { x: tx, y: ty, act: true };
      }
    }
    const fx = Math.floor(x);
    const fy = Math.floor(y);
    return best ?? (fx < 0 || fy < 0 || fx >= W || fy >= H ? null : { x: fx, y: fy, act: false });
  }
  private isThing(ch: string | undefined): boolean {
    return !!ch && /[a-hA-Z0-9]/.test(ch) && ch !== 'S' && ch !== 'U' && ch !== 'K' && ch !== 'Y';
  }
  private aim(c: Pointed): void {
    const at = this.tileAt(c);
    if (!at || (this.goal && this.goal.x === at.x && this.goal.y === at.y)) return;
    this.goal = at;
    this.leg = null;
  }

  /** The next step of the way there. She goes by what she has seen, and no further than it leads. */
  private onward(): Dir | null {
    const g = this.goal;
    if (!g) return null;
    if (g.act && Math.abs(g.x - this.x) + Math.abs(g.y - this.y) === 1) {
      this.goal = null;
      this.facing = g.x > this.x ? 'right' : g.x < this.x ? 'left' : g.y < this.y ? 'up' : 'down';
      this.interact();
      return null;
    }
    // (The stairs and the ladder ask, whoever treads on them: only if it was them she was sent to.)
    const open = (x: number, y: number): boolean => this.walkable(x, y) && !!this.seen[y * W + x] && ((x === g.x && y === g.y) || !'SUY'.includes(this.grid[y][x]));
    const far = (x: number, y: number): number => (g.act ? (Math.abs(x - g.x) + Math.abs(y - g.y) === 1 ? 0 : Math.hypot(x - g.x, y - g.y)) : Math.hypot(x - g.x, y - g.y));
    if (this.leg && this.leg.x === this.x && this.leg.y === this.y) this.leg = null;
    const whole = route(this.x, this.y, W, H, open, far);
    if (whole.far > 0) {
      if (!this.leg) {
        if (whole.far > far(this.x, this.y) - 0.01) {
          this.goal = null;
          return null;
        }
        this.leg = { x: whole.x, y: whole.y };
      }
      const leg = this.leg;
      return route(this.x, this.y, W, H, open, (x, y) => Math.hypot(x - leg.x, y - leg.y)).steps[0] ?? null;
    }
    this.leg = null;
    if (whole.steps.length <= 1 && !g.act) this.goal = null;
    return whole.steps[0] ?? null;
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
        this.battle = { kind: 'guild', foes: n === 3 ? ['wickman', 'wickman', 'wickman'] : ['wickman', 'wickman'], lead: 'The guild who stayed below. Nobody has come to relieve them.' };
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
        this.say('SERA', '…That’s Dace.', { exprL: 'sad' });
        this.say('BRYN', 'Word gets down here fast.');
        this.say('SERA', 'He hated the dark. He’d still say it was cheaper. He wouldn’t want a line.');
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
        this.say('LINNET', 'Cut. This one’s cut. (It’s the only one I’ve seen.)');
        this.say('SERA', 'She asked them to cut it.');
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
          this.say('LINNET', 'Four thousand and some. I counted the first wall. (Sorry. I count when I’m nervous.)');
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
        if (!knows('tobin')) this.say('LINNET', 'It’ll be someone close to the Keeper. Someone she’d set a door to. (We passed a little room off the Feeds.)');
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
        this.act(() => audio.sfx('nameGiven'));
        this.say('CORIN ASH', 'Is it morning? …Tell Hesper I’ve gone up. Tell her it’s all right to.');
        this.say(undefined, 'He goes out the way the guild teaches it: turned down slowly, with no smoke.');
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
        pip: [['ODALYS', 'There. You can stay up as late as you like.']],
        tobin: [['SERA', 'I’m sorry. She’ll have to do the rest herself.']],
        ellis: [['SERA', 'Maud can stop trimming it now. She won’t know why it went out.']],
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
      this.say('HESPER VANE', this.flags.has('cut') ? 'Go on up. I’m busy. There’s the whole hill to write down.' : 'Mind the pool on your way out. Tell him— no. There’s no one up there to tell.');
      return;
    }
    if (!this.flags.has('guild')) return;
    this.flags.add('met');
    this.say(undefined, 'At the great wheel a woman in a lamplighter’s coat turns a valve a quarter turn, writes in a book, and turns another. She does not look up.');
    this.say('HESPER VANE', 'Mind the pool. It’s deeper than it looks.');
    this.say('SERA', 'You’re the Keeper.');
    this.say('HESPER VANE', 'Hesper Vane. Somebody should know it, for when I’m wax. The guild’s all wax now, upstairs. They kept walking their rounds.');
    this.act(() => {
      learn('hesper');
      audio.sfx('nameRead');
    });
    this.say(undefined, 'Hesper Vane is in the ledger, held.');
    this.say('SERA', 'The lines. You never cut them.');
    this.say('HESPER VANE', 'I cut Agnes Crane’s. She asked me. Then I went home, and Tobin had a fever, and by the morning he had a line.', { exprR: 'sad' });
    this.say('HESPER VANE', 'I couldn’t cut his. After that I couldn’t cut anyone’s. Everyone down here is somebody’s Tobin.', { exprR: 'sad' });
    this.say('LINNET', '(The poor quarter went dark for it.)');
    this.say('HESPER VANE', 'I know what it cost. I have it written down to the drop.');
    this.say('ODALYS', 'Then cut them. The river’s coming whether you do or not.');
    this.say('HESPER VANE', 'When the river comes they’ll all go out anyway. At least they’ll go out lit.');
    this.say('SERA', 'Two hundred and twelve lamps in the Gallery. I counted. The poor quarter has eleven.');
    this.say('HESPER VANE', 'A counter. So was he.');
    this.ask('SERA', 'The lines.', ['Let them go', 'Leave them lit'], (i) => (i === 0 ? this.letLines() : this.keepLines()));
  }

  private letLines(): void {
    this.say('SERA', 'Let them go, Hesper. There are people up there sitting in the dark.');
    this.say('HESPER VANE', '…You’ll have to say his. I can turn the wheel or I can say his name. I’ve never once managed both.');
    const tf = fateOf('tobin');
    if (tf === 'let') {
      this.say('HESPER VANE', 'No. You said it already, at the drain. I heard it go past. He’s gone on ahead, then.', { exprR: 'sad', tearR: true });
    } else if (tf) {
      this.say('SERA', 'Tobin Vane.');
      this.act(() => audio.sfx('nameGiven'));
      this.say('HESPER VANE', 'Tobin Vane. Seven. My boy.', { exprR: 'sad', tearR: true });
      this.act(() => setFate('tobin', 'given'));
    } else {
      this.say('SERA', 'I don’t know his name. I’m sorry.');
      this.say('HESPER VANE', 'Tobin. It was Tobin.', { exprR: 'sad', tearR: true });
      this.say(undefined, 'It is the first time she has said it aloud in eleven years. It comes out quite ordinary.');
    }
    this.act(() => {
      this.stilled = true;
      audio.scene('linesCut');
    });
    this.say(undefined, 'She turns the wheel all the way round. Down the Gallery the lamps go out one by one, very gently, the way you close doors in a house where people are sleeping.');
    this.act(() => {
      this.flags.add('cut');
      this.story.add('under:let');
      this.story.delete('under:held');
      this.lightDirty = true;
    });
    this.say(undefined, 'Then, through every grating, the street lamps of the poor quarter take the oil and flare, one after another, all the way up the hill.');
    this.say('BRYN', 'Would you look at that.', { exprR: 'smile' });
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
    this.say('HESPER VANE', 'If you pass his room on the way out, trim the wick. Just a little. He never liked it smoking.', { exprR: 'sad' });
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
        this.say('HESPER VANE', '…Tobin?', { exprR: 'shock' });
        this.say(undefined, 'Her hands stop. For a moment there is a face in the wax, listening very hard to something a long way off.');
        this.say('HESPER VANE', 'Oh. He isn’t down here, is he. He never was.', { exprR: 'sad', tearR: true });
        this.act(() => {
          setFate('tobin', 'given');
          audio.sfx('nameGiven');
        });
      } else {
        this.say('SERA', 'Hesper Vane.');
        this.say('HESPER VANE', 'Somebody… knew it.', { exprR: 'sad' });
        this.act(() => {
          setFate('hesper', 'given');
          audio.sfx('nameGiven');
        });
      }
      this.act(() => {
        this.stilled = true;
        audio.scene('lastLines');
      });
      this.say(undefined, 'She lets go of the wheel. Along the drowned Gallery the last lamps go out, gently, one by one, and the water is only water.');
      this.say('SERA', 'Go on up. It’s all right to.');
      this.act(() => {
        this.flags.add('cut');
        this.story.add('under:latelet');
        this.lightDirty = true;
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
    s.fill(0, 0, COLS, 60, INK.ink);
    const k = this.move;
    const fx = this.from.x + (this.x - this.from.x) * k;
    const fy = this.from.y + (this.y - this.from.y) * k;
    // A close camera: each tile is four characters by two, following Sera both ways.
    // (Nearer than the print stood, so that who is walking can be made out on a phone.)
    const near = (at: number, all: number, span: number): number => Math.max(span / 2 / CLOSE, Math.min(all - span / 2 / CLOSE, at + 0.5)) - span / 2;
    // The lit look builds the same tiles, in the same places, and lights them by the same lantern.
    this.cam = { x: near(fx, W, VW), y: near(fy, H, VH) };
    this.drawLit(t, k, fx, fy, this.cam.x, this.cam.y);
    s.hole(0, 3, COLS, 43);
    litPage.rows = 46;
    this.drawHeader(s);
    this.drawBox(s, t);
    if (this.ledgerOpen) drawLedger(s, this.ledgerSel, (i) => (this.ledgerSel = i));
  }

  private lampList: ReturnType<Explore['sources']> = [];
  private lampKey = '';
  private drawLit(t: number, k: number, fx: number, fy: number, camX: number, camY: number): void {
    const drowned = this.state === 'drowned';
    const key = `${this.state}:${this.flags.size}:${count('held')}:${count('kept')}:${count('given')}:${count('let')}`;
    if (key !== this.lampKey) {
      this.lampKey = key;
      this.lampList = this.sources();
    }
    const who: UnderWalker[] = [{ key: 'sera', x: fx, y: fy, dir: this.facing }];
    PARTY.slice(1).filter((p) => this.here(p.toUpperCase())).forEach((p, n) => {
      const a = this.trailFrom[n] ?? this.trail[n];
      const b = this.trail[n];
      who.push({ key: p, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dir: b.x > a.x ? 'right' : b.x < a.x ? 'left' : b.y < a.y ? 'up' : 'down' });
    });
    drawUnder({
      t, key, grid: this.grid, wall: (ch) => ch === undefined || WALL.has(ch), light: this.light, seen: this.seen, drowned,
      cut: this.flags.has('cut'), door: this.flags.has('door'), way: (ch) => this.flags.has(`way:${ch}`),
      tag: (ch) => {
        const id = TAG_OF[ch];
        if (!id) return null;
        const nm = NAMES[id].name;
        const a = nm[0];
        const b = nm.split(' ')[1]?.[0] ?? '';
        const read = knows(id);
        // (Once it is read, its two letters turn one after the other.)
        const n = readIf(id, 2, read, t, read);
        return { a: n >= 1 ? a : scriptOf(a), b: n >= 2 ? b : scriptOf(b || 'a'), read, let: read && fateOf(id) === 'let' };
      },
      lamps: this.lampList, oil: this.oil, reach: this.reach, camX, camY, who,
    });
  }

  private drawHeader(s: Screen): void {
    s.fill(0, 0, COLS, 3, INK.panel);
    s.text(2, 1, this.state === 'drowned' ? 'UNDER-VELL, UNDER THE SEA' : 'UNDER-VELL · THE LONG FEED', INK.gold);
    const zone = zoneOf(this.x, this.y);
    s.sweep(Math.floor((COLS - zone.length) / 2), 1, zone, readFresh('under', zone, this.t), INK.bone, INK.gold, INK.paper);
    s.text(112, 1, 'LANTERN', INK.dust);
    const w = 16;
    const filled = Math.round((this.oil / 100) * w);
    for (let i = 0; i < w; i++) s.set(120 + i, 1, i < filled ? '=' : '-', i < filled ? (this.oil < 20 ? INK.ember : INK.gold) : INK.slate);
    const names = `HELD ${held().length}`;
    s.text(138, 1, names, held().length ? INK.gold : INK.dust);
    s.text(146, 1, `LET ${count('let')}`, count('let') ? INK.lilac : INK.dust);
    s.hline(0, 2, COLS, '-', INK.slate);
  }

  private table = new Company();
  private drawBox(s: Screen, t: number): void {
    this.table.sit(s, this.queue, this.reveal, true);
    const head = this.queue.find((q) => q.kind !== 'do') as Step | undefined;
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    s.fill(0, 46, COLS, 14, INK.ink);
    s.window(2, 47, 156, 12, line?.who ? line.who : undefined, undefined, this.telling.name(line?.who?.length ?? 0));
    if (line) {
      const lines = s.wrap(line.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((ln, i) => {
        s.sweep(5, 50 + i * 2, ln, Math.max(0, left), line.who ? INK.ink : INK.plum, INK.brass);
        left -= ln.length;
      });
      const done = this.reveal >= line.text.length;
      if (line.kind !== 'choice' || !done) anywhere();
      if (line.kind === 'choice' && done) {
        const per = Math.max(22, Math.floor(148 / line.options.length));
        line.options.forEach((o, i) => {
          const x = 5 + i * per;
          const on = i === this.choiceSel;
          answer(x - 2, 54.5, x + per - 3, 58, on, () => (this.choiceSel = i));
          if (on) s.set(x - 2, 56, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
          s.text(x, 56, o, on ? INK.ink : INK.dust);
        });
      } else if (done) s.set(153, 56, Math.sin(t * 5) > 0 ? 'v' : ' ', INK.gold);
      return;
    }
    const near = this.target();
    halts.under = () => (this.goal = null);
    if (!this.queue.length && !this.battle && !this.leaving) hit(0, 3, COLS, 46, undefined, (c) => this.aim(c), { hold: (c) => this.aim(c), plain: (c) => !this.tileAt(c)?.act, touch: true });
    // Whatever the pointer is on is named, near or not: a click goes to it.
    const at = this.tileAt(pointed());
    const far = at?.act && !(near && near.x === at.x && near.y === at.y) ? { ch: this.grid[at.y][at.x] } : null;
    const tg = far ?? near;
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
    if (tg) hints(s, 5, 54, `${far ? 'CLICK' : 'Z'}  ${this.label(tg.ch)}`, INK.ink);
    hints(s, 96, 56, 'ARROWS  walk     L  ledger     X  pause', INK.dust, 60);
  }
}

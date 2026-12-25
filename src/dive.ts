import { COLS, INK, Screen, bayerAt } from './render';
import { drawHero } from './art';

/**
 * A dive from the Quiet into the aether shallows over a sunken place (Act III): down a rope with the lantern, on
 * a held breath of light. The light is the timer. On the bottom there is something to look at, and the first time
 * something to bring up; then back up the rope before the light goes. If it goes first, Pell hauls her up by the
 * rope and what she had in her hand is left behind.
 */
export type DiveKind = 'hamlet' | 'registry' | 'shards' | 'vell' | 'road' | 'deep';

const hash = (x: number, y: number): number => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Lampwrights' Row, the street that stands by itself: under the sea its lamps are still lit, and Sera with them. */
export const THE_ROW = 'Lampwrights’ Row';

/** What the lantern finds on the bottom, by the kind of place. */
function bottomLines(kind: DiveKind, name: string): string[] {
  switch (kind) {
    case 'hamlet':
      return [`The roofs of ${name.replace(/^Drowned /, '')}, with the slates still on. A door stands open, and nothing goes in or out of it.`, 'Through a window: a table laid for four. The cloth lifts and settles, lifts and settles.'];
    case 'registry':
      return ['Shelves, as far as the lantern goes. The registers have opened like flowers.', 'Every page is blank now, and every page is turning.'];
    case 'shards':
      return ['Bronze, in pieces the size of houses, lying where they fell. The lip of the Ever-Bell, with the dust washed off it.', 'One of the pieces is still humming. She can feel it in her teeth.'];
    case 'vell':
      if (name === THE_ROW) return ['Lampwrights’ Row, lamp by lamp, and every one of them lit, forty feet down. He read them back once, and they have not forgotten it.', 'She can feel each of them in her hands.'];
      return ['A street of Vell, lamp by lamp, and every one of them out. She knows whose each one was.', 'She does not read them. She has not the breath.'];
    case 'deep':
      return ['Nothing was ever built here. The floor of the aether, pale lines laid one over another, and letters drifted into ripples on it.', 'A shell, with a name worn so smooth inside it that it is only a shape now. She leaves it where it is.'];
    default:
      return ['A road, with its milestones. The lantern finds the next one, and the one after. It goes on down.'];
  }
}

/**
 * Relighting Vell (side story): one of the forty-one streets that were lit the night Vell fell. Linnet copied their
 * names into her ledger that night; with Aubel's knife Sera cuts them into the street's three lamps, under the sea.
 */
export interface Relight {
  /** The street's name, as it was. */
  street: string;
  /** The names Linnet has for its three lamps. */
  names: [string, string, string];
  /** How many of the three are lit already. */
  lit: number;
}

/** The three lamps of a relit street, by their place along the bottom: either side of her, never behind her. */
const RELIGHT_LAMPS = [20, 22, 19];

export class Dive {
  /** How far down: 0 at the keel, 1 on the bottom. */
  depth = 0;
  /** The held breath of light, 1 to 0. */
  light = 1;
  /** Set when the dive is over: she climbed out, or was hauled. */
  out: 'up' | 'hauled' | null = null;
  /** Whether she is bringing something up. */
  found = false;
  private looked = false;
  private gone = false;
  private lines: string[] = [];
  private lineAt = 0;
  private t = 0;

  /**
   * @param kind what is down there
   * @param name the place's name, as the map has it
   * @param marks what there is to bring up the first time (0 if it has been brought up already)
   * @param breath how long the light lasts, as a multiple of the usual (a fuller Lantern holds a longer breath)
   */
  constructor(
    readonly kind: DiveKind,
    readonly name: string,
    readonly marks: number,
    private readonly breath = 1,
    /** Something in particular that is down here (a side story's), said after what the place itself shows. */
    private readonly quest: string[] = [],
    /** A street of Vell to relight (the side story Relighting Vell), if Sera has the names for it. */
    readonly relight: Relight | null = null,
    /** Something only to be read on the bottom, not brought up (the Book of Returned Names). */
    private readonly told: string[] = [],
  ) {
    this.cut = relight?.lit ?? 0;
  }

  /** Whether she got to the bottom and looked: what was only to be read there has been read. */
  get seen(): boolean {
    return this.looked;
  }

  /** Lamps of the street lit, counting those lit on earlier dives. */
  cut = 0;
  /** When the last lamp took, for its flare. */
  private cutAt = -9;

  /** Whether there is a lamp left to cut, and she is on the bottom and has looked. */
  get canCut(): boolean {
    return !!this.relight && this.cut < 3 && this.depth > 0.9 && this.looked && !this.reading && !this.out;
  }

  /** Whether the particular thing was found and brought up. */
  get questUp(): boolean {
    return this.quest.length > 0 && this.found && this.out === 'up';
  }

  get reading(): boolean {
    return this.lineAt < this.lines.length;
  }

  update(dt: number, held: { up: boolean; down: boolean; left?: boolean; right?: boolean }): void {
    this.t += dt;
    if (this.out || this.reading) return;
    if (held.down) this.depth = Math.min(1, this.depth + dt * 0.2);
    if (held.up) this.depth = Math.max(0, this.depth - dt * 0.28);
    if (this.depth > 0.08) this.gone = true;
    // Deeper water takes the light faster.
    this.light = Math.max(0, this.light - (dt * (0.03 + this.depth * 0.035)) / this.breath);
    if (this.light <= 0) {
      this.found = false;
      this.out = 'hauled';
    } else if (this.gone && this.depth <= 0) this.out = 'up';
  }

  key(k: string): void {
    if (this.out) return;
    if (this.reading) {
      if (k === 'confirm' || k === 'cancel') this.lineAt += 1;
      return;
    }
    if (k === 'confirm' && this.canCut && this.relight) {
      // A name cut into a dead lamp with Aubel's knife: it takes, and it costs a little of the breath.
      const name = this.relight.names[this.cut];
      this.cut += 1;
      this.cutAt = this.t;
      this.light = Math.max(0.02, this.light - 0.1);
      this.lines = [this.cut < 3 ? `The knife goes in easily, as if the post was waiting. ${name}. The lamp takes.` : `${name}. The third lamp takes, and ${this.relight.street} is lit, forty feet down, the way it was the night it went under.`];
      this.lineAt = 0;
      return;
    }
    if (k === 'confirm' && this.depth > 0.9 && !this.looked) {
      this.looked = true;
      this.lines = bottomLines(this.kind, this.name);
      if (this.relight) {
        const r = this.relight;
        this.lines = r.lit >= 3
          ? [`${r.street}, forty feet down, with its three lamps burning. The fish keep out of the light the way people used to keep out of the rain.`]
          : [`${r.street}, under the sea: house fronts, and lamps on their brackets, out. She knows whose each one was.`, r.lit ? `${r.lit} of its lamps are lit already, where she cut them. Linnet’s ledger has the rest.` : `Linnet copied this street’s names the night of the Reading, lamp by lamp. Aubel’s knife is in Sera’s belt. There is breath enough, if she is quick.`];
      }
      if (this.marks > 0) {
        this.lines.push(`Wedged under a stone, a purse the water has not opened: ${this.marks} marks. She takes it up with her, if she gets up.`);
        this.found = true;
      }
      if (this.quest.length) {
        this.lines.push(...this.quest);
        this.found = true;
      }
      this.lines.push(...this.told);
      this.lineAt = 0;
    }
    // X at the keel, before going down, is a change of mind.
    if (k === 'cancel' && !this.gone) this.out = 'up';
  }

  /** What is on the bottom at a column and a height above the floor: a glyph and the ink it has in the light. */
  private bottom(x: number, up: number): [string, number] | null {
    if (up < 0) return [hash(x, up) > 0.7 ? '.' : ' ', INK.slate];
    switch (this.kind) {
      case 'hamlet': {
        // Roofs: a row of gables, with a door and a lit-looking window that is not lit.
        const k = ((x % 26) + 26) % 26;
        const wall = k >= 4 && k <= 20 && up < 7;
        const roof = up >= 7 && up < 7 + 9 - Math.abs(k - 12) && Math.abs(k - 12) <= 9;
        if (wall && k >= 10 && k <= 13 && up < 5) return [' ', INK.ink];
        if (wall && k >= 16 && k <= 18 && up >= 3 && up <= 4) return ['#', INK.brass];
        if (wall) return [(k + up) % 4 === 0 ? '_' : ' ', INK.dust];
        if (roof) return [(k + up) % 2 ? '/' : '\\', INK.plum];
        return null;
      }
      case 'registry': {
        // Shelves, and the registers opened on them.
        if (up > 16) return null;
        if (up % 4 === 0) return ['=', INK.brass];
        if (x % 18 === 0) return ['|', INK.brass];
        return hash(x >> 1, up) > 0.45 ? [hash(x, up) > 0.5 ? 'v' : 'w', INK.bone] : null;
      }
      case 'shards': {
        // Great curved pieces of bronze, fallen.
        const a = Math.sin(x * 0.11) * 6 + 7;
        const b = Math.sin(x * 0.07 + 2) * 4 + 3;
        if (up < a && up > a - 3) return ['=', INK.gold];
        if (up <= a - 3 && up >= b) return [(x + up) % 5 === 0 ? '/' : ' ', INK.brass];
        return null;
      }
      case 'vell': {
        // A street: house fronts, and lamps on their brackets, out (or lit again, the side story Relighting Vell).
        const k = ((x % 22) + 22) % 22;
        if (k === 20 && up < 11) return ['|', INK.slate];
        if (k >= 19 && k <= 21 && up >= 11 && up <= 12) return [up === 12 ? '^' : 'O', INK.dust];
        if (k < 17 && up < 13) return [k >= 6 && k <= 9 && up < 6 ? ' ' : (k + up) % 3 === 0 ? '_' : ' ', k >= 6 && k <= 9 && up < 6 ? INK.ink : INK.dust];
        return null;
      }
      case 'deep': {
        // Open sea: the floor of the aether, lines of the first song, and loose letters drifted on them.
        if (up % 2 === 0 && up < 5) return [hash(x, up) > 0.9 ? '~' : '-', up ? INK.dust : INK.bone];
        if (up === 1 && hash(x, 7) > 0.86) return ['AEILNORSTV'[Math.floor(hash(x, 3) * 10)], INK.frost];
        return null;
      }
      default: {
        // A road and its milestones.
        if (up === 0) return [x % 3 ? '_' : '.', INK.dust];
        if (((x % 40) + 40) % 40 < 3 && up < 4) return [up === 3 ? 'n' : '#', INK.bone];
        return null;
      }
    }
  }

  /** Which of the street's lit lamps (1-based) a lamp head at this column and height is, or 0. */
  private litLamp(wx: number, up: number): number {
    if (this.kind !== 'vell' || (!this.relight && this.name !== THE_ROW) || up < 11 || up > 12) return 0;
    const k = ((wx % 22) + 22) % 22;
    if (k < 19 || k > 21) return 0;
    if (this.name === THE_ROW) return 1;
    const at = RELIGHT_LAMPS.indexOf(Math.floor(wx / 22));
    return at >= 0 && at < this.cut ? at + 1 : 0;
  }

  /** Near a lit lamp: its light on the water. */
  private lampGlow(wx: number, up: number): boolean {
    if (this.kind === 'vell' && this.name === THE_ROW) return Math.hypot((((((wx % 22) + 22) % 22) - 20 + 33) % 22 - 11) / 2, up - 11.5) < 4.2;
    if (this.kind !== 'vell' || !this.relight) return false;
    for (let i = 0; i < this.cut; i++) {
      const cx = RELIGHT_LAMPS[i] * 22 + 20;
      if (Math.hypot((wx - cx) / 2, up - 11.5) < 4.2) return true;
    }
    return false;
  }

  draw(s: Screen, t: number): void {
    s.fill(0, 0, COLS, 60, INK.ink);
    s.text(2, 1, 'THE QUIET', INK.gold);
    s.text(13, 1, 'a dive, on a held breath of light', INK.dust);
    s.text(COLS - 2 - this.name.length, 1, this.name, INK.frost);
    const SERA_ROW = 20;
    const DEEP = 70; // rows of water between the keel and the bottom
    const scroll = this.depth * DEEP;
    const cx = 80;
    const cy = SERA_ROW + 9;
    const r = 4 + this.light * 12;
    for (let y = 3; y <= 47; y++) {
      const wy = y - SERA_ROW + scroll; // rows below the keel
      const up = Math.round(DEEP + 19 - wy); // rows above the floor
      for (let x = 0; x < COLS; x++) {
        const d = Math.hypot((x - cx) / 2, y - cy);
        const lit = d < r;
        const near = d < r * 0.5 + bayerAt(x, y) * 1.5;
        if (wy < 0) {
          // Above the water: the grey, and the Quiet's hull.
          const hull = wy >= -3 && Math.abs(x - cx) < 16 + wy * 2;
          s.set(x, y, hull ? ' ' : ' ', INK.ink, hull ? INK.dust : INK.slate);
          continue;
        }
        let bg: number = lit ? (near ? INK.slate : INK.panel) : INK.ink;
        if (wy < 1) bg = INK.frost;
        let ch = ' ';
        let fg: number = INK.panel;
        const b = up <= 22 ? this.bottom(x + 400, up) : null;
        const lamp = this.litLamp(x + 400, up);
        if (lamp) {
          const flare = this.t - this.cutAt < 0.6 && lamp === this.cut;
          s.set(x, y, b ? b[0] : ' ', flare ? INK.paper : INK.ink, flare || Math.sin(t * 6 + x) > -0.6 ? INK.gold : INK.brass);
          continue;
        }
        if (!b && this.lampGlow(x + 400, up)) {
          s.set(x, y, hash(x, y + Math.floor(t * 2)) > 0.8 ? '.' : ' ', INK.brass, lit ? INK.slate : INK.panel);
          continue;
        }
        if (b) {
          // Solid things: in the light they have their own colour; out of it they are only a darker shape.
          ch = b[0];
          const hole = b[1] === INK.ink;
          bg = hole ? INK.ink : lit ? (near ? b[1] : b[1] === INK.slate ? INK.panel : INK.slate) : INK.panel;
          fg = hole ? INK.ink : lit ? (near ? INK.ink : INK.panel) : INK.ink;
        } else if (hash(x, Math.floor(wy) + 7) > 0.985) {
          // What is in the water with her: pages, going down more slowly than she is.
          ch = hash(x, y) > 0.5 ? '=' : '-';
          fg = lit ? INK.bone : INK.panel;
        }
        s.set(x, y, ch, fg, bg);
      }
    }
    // The rope, from the keel down to her hand.
    for (let y = Math.max(3, Math.round(SERA_ROW - scroll)); y < SERA_ROW + 2; y++) s.set(cx + 5, y, y % 2 ? '|' : ':', INK.bone);
    drawHero(s, 'sera', cx - 7, SERA_ROW, t * 0.6, 'idle', 0, { lantern: true });

    // The breath of light, drawn as the lantern it is.
    s.window(132, 4, 27, 20, 'A BREATH OF LIGHT');
    const full = Math.round(this.light * 8);
    for (let k = 0; k < 8; k++) {
      const y = 15 - k;
      s.text(141, y, '|      |', INK.brass);
      if (k < full) s.fill(142, y, 6, 1, this.light < 0.25 ? INK.ember : INK.gold);
    }
    s.text(141, 7, ' .----. ', INK.brass);
    s.text(141, 16, " '----' ", INK.brass);
    s.text(134, 19, `${Math.round(this.light * 100)}`.padStart(3) + ' of 100', this.light < 0.25 ? INK.ember : INK.ink);
    s.text(134, 21, `depth ${Math.round(this.depth * 14)} fathoms`, INK.slate);

    if (this.reading) {
      s.fill(0, 48, COLS, 12, INK.ink);
      s.window(2, 48, 156, 10);
      s.paragraph(5, 51, 148, this.lines[this.lineAt], INK.ink, 4);
      s.text(140, 56, Math.sin(t * 5) > 0 ? 'Z  ...' : '', INK.slate);
    } else {
      const onBottom = this.depth > 0.9;
      const cutting = this.canCut;
      s.text(2, 50, `DOWN  go down     UP  climb the rope${onBottom && !this.looked ? '     Z  look' : cutting ? '     Z  cut a name into the lamp' : ''}${this.gone ? '' : '     X  not this time'}`, (onBottom && !this.looked) || cutting ? INK.gold : INK.slate);
      const note = this.relight && this.looked ? `${this.relight.street}: ${this.cut} of 3 lamps lit. What is lit stays lit, whether or not she gets up.` : this.found ? 'She has something in her hand. It only counts if she gets it up the rope.' : 'The light is the breath. Deeper water takes it faster. If it goes out, Pell hauls her up by the rope with nothing.';
      s.paragraph(2, 53, 128, note, INK.dust, 2);
    }
  }
}

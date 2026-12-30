import { COLS, INK, Screen } from './render';
import { drawDive } from './lit/dive';
import { litPage } from './lit/stage';
import { readFresh } from './reading';
import { anywhere, hints, hit, press, said } from './hands';

/**
 * A dive from the Quiet into the aether shallows over a sunken place (Act III): down a rope with the lantern, on
 * a held breath of light. The light is the timer. On the bottom there is something to look at, and the first time
 * something to bring up; then back up the rope before the light goes. If it goes first, Pell hauls her up by the
 * rope and what she had in her hand is left behind.
 */
export type DiveKind = 'hamlet' | 'registry' | 'shards' | 'vell' | 'road' | 'deep';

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
      return ['Bronze, in pieces the size of carts, lying where they fell. The lip of the Ever-Bell, with the dust washed off it.', 'One of the pieces is still humming. She can feel it in her teeth.'];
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
  /** A mouse's button held down: down the rope (1) or up it (-1), asked again every frame. */
  private pull = 0;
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

  /** What there is to be heard on this bottom (moments/between.ts, bottom): by the kind of place, but that a street with its lamps lit is not a dead one. */
  get bottom(): number {
    if (this.name === THE_ROW || (this.relight && this.cut >= 3)) return 6;
    return (['hamlet', 'registry', 'shards', 'vell', 'road', 'deep'] as const).indexOf(this.kind);
  }

  /** What somebody lost is in the lantern's light, being read. */
  get reads(): boolean {
    return this.told.length > 0 && this.lines[this.lineAt] === this.told[0];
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
    const pull = this.pull;
    this.pull = 0;
    if (held.down || pull > 0) this.depth = Math.min(1, this.depth + dt * 0.2);
    if (held.up || pull < 0) this.depth = Math.max(0, this.depth - dt * 0.28);
    if (this.depth > 0.08) this.gone = true;
    // Deeper water takes the light faster.
    // (Not before she is over the side.)
    if (this.gone || this.depth > 0) this.light = Math.max(0, this.light - (dt * (0.03 + this.depth * 0.035)) / this.breath);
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
          : [`${r.street}, under the sea: house fronts, and lamps on their brackets, out. She knows whose each one was.`, r.lit ? `Lamps lit already, where she cut them: ${r.lit}. Linnet’s ledger has the rest.` : `Linnet copied this street’s names the night of the Reading, lamp by lamp. Aubel’s knife is in Sera’s belt. There is breath enough, if she is quick.`];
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

  /** Which of the street's lit lamps (1-based) a lamp head at this column and height is, or 0. */
  private litLamp(wx: number, up: number): number {
    if (this.kind !== 'vell' || (!this.relight && this.name !== THE_ROW) || up < 11 || up > 12) return 0;
    const k = ((wx % 22) + 22) % 22;
    if (k < 19 || k > 21) return 0;
    if (this.name === THE_ROW) return 1;
    const at = RELIGHT_LAMPS.indexOf(Math.floor(wx / 22));
    return at >= 0 && at < this.cut ? at + 1 : 0;
  }

  draw(s: Screen, t: number): void {
    s.fill(0, 0, COLS, 60, INK.ink);
    s.text(2, 1, 'THE QUIET', INK.gold);
    s.text(13, 1, 'a dive, on a held breath of light', INK.lilac);
    s.sweep(COLS - 2 - this.name.length, 1, this.name, readFresh('dive', this.name, t), INK.frost, INK.brass, INK.paper);
    this.drawLit(t);
    s.hole(0, 3, COLS, 45);
    litPage.rows = 48;
    this.drawWords(s, t);
  }

  /** The lit look: the same place and the same moment, built. */
  private drawLit(t: number): void {
    const lamps: Array<{ x: number; on: number }> = [];
    if (this.kind === 'vell') for (let x = -4; x < COLS + 6; x++) {
      if ((x + 400) % 22 !== 20) continue;
      const lamp = this.litLamp(x + 400, 11);
      const age = this.t - this.cutAt;
      lamps.push({ x, on: !lamp ? 0 : this.relight && lamp === this.cut && age < 0.9 ? 1 + 2.4 * (1 - age / 0.9) : 1 });
    }
    drawDive({ t, kind: this.kind, depth: this.depth, light: this.light, lamps, purse: this.marks > 0 && !this.found, found: this.found });
  }

  private drawWords(s: Screen, t: number): void {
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
    s.text(134, 21, `depth ${Math.round(this.depth * 7)} fathoms`, INK.slate);

    if (this.reading) {
      s.fill(0, 48, COLS, 12, INK.ink);
      s.window(2, 48, 156, 10);
      const line = this.lines[this.lineAt];
      let read = readFresh('dive:line', line, t, 60);
      s.wrap(line, 148).slice(0, 4).forEach((ln, i) => {
        s.sweep(5, 51 + i, ln, Math.max(0, read), INK.ink, INK.brass);
        read -= ln.length + 1;
      });
      s.text(140, 56, Math.sin(t * 5) > 0 ? said('Z  ...') : '', INK.slate);
      anywhere();
    } else {
      const onBottom = this.depth > 0.9;
      const cutting = this.canCut;
      // The button held down is a hand on the rope: under the middle of the water she goes down it, over it up. On the
      // bottom, a click where she is does what there is to do.
      hit(0, 3, 131, 48, undefined, () => press('confirm'), { hold: (at) => (this.pull = at.y > 26 ? 1 : -1), plain: !((onBottom && !this.looked) || cutting) });
      hints(s, 2, 50, `DOWN  go down     UP  climb the rope${onBottom && !this.looked ? '     Z  look' : cutting ? '     Z  cut a name into the lamp' : ''}${this.gone ? '' : '     X  not this time'}`, (onBottom && !this.looked) || cutting ? INK.gold : INK.bone);
      hit(1, 49.6, 16, 51.4, undefined, () => undefined, { hold: () => (this.pull = 1) });
      hit(19, 49.6, 39, 51.4, undefined, () => undefined, { hold: () => (this.pull = -1) });
      const note = this.relight && this.looked ? `${this.relight.street}: ${this.cut} of 3 lamps lit. What is lit stays lit, whether or not she gets up.` : this.found ? 'She has something in her hand. It only counts if she gets it up the rope.' : 'The light is the breath. Deeper water takes it faster. If it goes out, Pell hauls her up by the rope with nothing.';
      s.paragraph(2, 53, 128, note, INK.lilac, 2);
    }
  }
}

// Between the walk and the lit look. While `on`, whoever art.ts is asked to draw on the page is noted here instead,
// with a way to paint them the old way, and the lit look stands them up in the scene.

import type { FolkStyle } from '../fine';
import { COLS, ROWS, glyphIndex, type Screen } from '../render';

export interface Actor {
  kind: 'hero' | 'foe' | 'folk';
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pose: string;
  flip: boolean;
  lantern: boolean;
  unmade: number;
  dying: number;
  hurt: boolean;
  palms: number;
  style?: FolkStyle;
}

const STAR = glyphIndex('.');
const STAR2 = glyphIndex('+');
/**
 * Which cells are open sky, for whoever hangs clouds in it: the painter calls `drawn` once the sky is down and before
 * anything stands against it, and whatever nothing has been painted on by the end is sky. (Not whatever still has the
 * sky's ink: walls at night are the same ink, and the clouds went by through them.)
 */
export const openSky = {
  want: false,
  g: new Uint16Array(COLS * ROWS),
  bg: new Uint8Array(COLS * ROWS),
  known: false,
  /** Painted in flat bands of ink: the lit look makes one sky of them. */
  bands: false,
  drawn(s: Screen, bands = false): void {
    if (!this.want) return;
    this.known = true;
    this.bands = bands;
    this.settled = false;
    for (let i = 0; i < COLS * ROWS; i++) {
      this.g[i] = s.g[i];
      this.bg[i] = s.bg[i];
    }
    s.over.fill(0);
  },
  mask: new Uint8Array(COLS * ROWS),
  settled: false,
  /** Everything solid is up. What comes after (rain, birds, smoke) is in front of the sky and doesn't take it away. */
  settle(s: Screen): void {
    if (!this.want || !this.known || this.settled) return;
    for (let i = 0; i < COLS * ROWS; i++) this.mask[i] = this.at(s, i) ? 1 : 0;
    this.settled = true;
  },
  at(s: Screen, i: number): boolean {
    if (!this.known) return false;
    if (this.settled) return this.mask[i] === 1;
    // (A star, which has no paper of its own, is still sky.)
    return !s.over[i] && s.bg[i] === this.bg[i] && (s.g[i] === this.g[i] || s.g[i] === STAR || s.g[i] === STAR2);
  },
};

export const litStage = {
  /** The lit look wants this walk. */
  wanted: false,
  /** Noting people instead of drawing them. */
  on: false,
  /** Whether the walk handed over its scenery this frame (some screens are not a street at all). */
  used: false,
  page: null as Screen | null,
  actors: [] as Actor[],
  cam: 0,
  /** Where the camera really is, between cells. */
  exact: 0,
  street: '',
  /** How long the street is, in cells. */
  cells: 160,
  light: 'night' as string,
  flame: 1,
  /** Knee-deep water as far along the street as this (cells); 0 for dry. */
  flood: 0,
  /** The street as painted, before anyone is on it. */
  scenery: null as ((s: Screen) => void) | null,

  /** The scenery is done: hand it over and clear the page above the words for the lit scene to show through. */
  begin(s: Screen, o: { cam: number; exact: number; cells: number; street: string; light: string; flame: number }): void {
    if (!this.wanted) return;
    this.scenery?.(s);
    s.clearField(3, 47);
    this.on = true;
    this.used = true;
    this.page = s;
    this.actors.length = 0;
    this.flood = 0;
    Object.assign(this, o);
  },
  end(): void {
    this.on = false;
  },
  /** Note someone. True if they were noted, and the caller should not draw them. */
  note(s: Screen, a: Actor): boolean {
    if (!this.on || s !== this.page) return false;
    this.actors.push(a);
    return true;
  },
};

/**
 * A page with a lit scene of its own under it (the city from above, the atlas, a picture in the codex). Whoever draws
 * the page looks at `want`; if it is set they draw their scene (lit.start(), then lit.model or lit.battle), leave the
 * page's cells clear where it should show (screen.hole), and put the whole page's rows in `rows`.
 */
export const litPage = { want: false, rows: 0 };

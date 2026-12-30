// The faces beside a page of talk, wherever the talk is: a street (walk.ts), the tunnels (explore.ts), a carved hall
// (gallery.ts). lit/bustpass.ts brings them out of the dark and lets them go back into it; this says who sits where,
// and prints the name under each.

import { BUST_NAMES, busts, type Expr, type PortraitKey } from './lit/cue';
import { readFresh, reader } from './reading';
import { COLS, INK, NO_BG, type Screen } from './render';

/** How a line is framed: who is in the left and right portraits, their faces, and any close-up insert. */
export interface Shot {
  left?: PortraitKey;
  right?: PortraitKey;
  exprL?: Expr;
  exprR?: Expr;
  insert?: 'shade' | 'lamp';
  tearL?: boolean;
  tearR?: boolean;
}

export const PORTRAIT_OF: Record<string, PortraitKey> = {
  '\u2014': 'sera',
  SERA: 'sera',
  'MOTHER AUBEL': 'aubel',
  'DACE ROOK': 'dace',
  DACE: 'dace',
  LINNET: 'linnet',
  'A CLERK': 'linnet',
  BRYN: 'bryn',
  'A BARGEWOMAN': 'bryn',
  'MAUD FERROW': 'maud',
  'THE BAKER': 'baker',
  ODALYS: 'odalys',
  PELL: 'pell',
  ILM: 'ilm',
  VESPERA: 'vespera',
  'TAMSIN QUILL': 'tamsin',
  'A WOMAN IN ASH-GREY': 'ashgrey',
  CINDER: 'cinder',
  AMA: 'cinder',
  HESK: 'hesk',
  WREN: 'wren',
  TOLLEN: 'tollen',
  'OTTILIE QUAIRE': 'ottilie',
  'HOB SALLOW': 'sallow',
  'EFFIE HARROW': 'effie',
  'ISK MARROW': 'isk',
  'ANNIS KELL': 'keeper',
  'AN ECHO': 'dace',
  'GRANDFATHER SALT': 'amos',
  'NAN TOLLY': 'nan',
  'HESPER VANE': 'hesper',
  YSOLDE: 'ysolde',
  // Met once (lit/crowd_*.ts). A BARGEWOMAN is Bryn before anyone has her name; the one on the road is somebody else (journey.ts).
  'AN APPRENTICE': 'prentice', 'A CHILD FISHING': 'fisherchild', 'THE EEL-COOK': 'eelcook', 'A NET-MENDER': 'netmender', 'A KILN-TRADER': 'kilntrader', 'A WOMAN FROM VELL': 'copperlane', 'A FERRYMAN': 'ferryman', "A FISHERMAN'S WIDOW": 'widow', "A LAMPLIGHTER'S APPRENTICE": 'lampboy', 'A REGISTRY SURVEYOR': 'surveyor', 'CORIN ASH': 'corin',
  'AN ASHBINDER': 'ashbinder', 'A KILN-KEEPER': 'kilnkeeper', 'A WOMAN AT A STONE': 'stonewoman', 'A MAN IN THE LINE': 'lineman', ASHBINDER: 'islebinder', 'AN ASHBINDER CHILD': 'ashchild', 'A RAIDER': 'raider', 'THE ONE WHO STIRS': 'stirs', 'THE ONE WHO COUNTS': 'counts', 'THE ONE WITH THE KNOTS': 'knots', 'THE ONE WHO HUMS': 'hums', 'A NAMEBURNT': 'nameburnt', 'A CHILD OF THE NAMEBURNT': 'burntchild',
  'A WOMAN SWEEPING': 'sweeper', 'THE POSTMISTRESS': 'postmistress', 'A MAN AT THE STALL': 'stallman', 'A WOMAN AT THE KILN': 'kilnwoman', 'CORWIN HALE': 'corwin', ANSELMA: 'anselma', 'THE SCHOOLMISTRESS': 'teacher', 'A CHILD': 'stillchild', 'A MAN READING': 'reader', 'A MAN FROM THE STILL': 'stillman', 'JOSS PASK': 'joss',
  'A WOMAN WITH WAX IN HER EARS': 'waxears', 'A GIRL': 'bellgirl', 'A WARDEN OF THE BELL': 'warden', "A BELL-RINGER'S DAUGHTER": 'ringdaughter', 'JUDE HOLLIN': 'jude', 'A SCRIBE': 'scribe', 'A DOOR-CLERK': 'doorclerk', 'A JUNIOR CLERK': 'juniorclerk', 'TAM IVERS': 'tam', 'THE REGISTER': 'register', 'A CLERK ON THE ROAD': 'roadclerk', 'BERTRAM SILL': 'bertram',
  'A SALT-RAKER': 'raker', 'A BRINED ELDER': 'brined', 'AN ELDER': 'elder', 'A SALTMERE GRANDSON': 'grandson', 'A GRAFTER': 'grafter', 'A GARDENER WITH GLASS FINGERS': 'glassgardener', YSEL: 'ysel', 'BESS TARRY': 'bess',
};

/** A line nobody has framed is framed like any other: Sera on the left, whoever speaks to her on the right. */
export function framed(who: string | undefined, looks: { exprL?: Expr; exprR?: Expr; tearR?: boolean } = {}): Shot | null {
  const key = who ? PORTRAIT_OF[who] : undefined;
  return !key ? null : key === 'sera' ? { left: 'sera', ...looks } : { left: 'sera', right: key, ...looks };
}

export interface Sitting {
  shot: Shot | null;
  who?: string;
  /** Whose line it is, where the page calls two people the same thing. */
  key?: PortraitKey;
  /** The page has their name on it already. */
  unnamed?: boolean;
  /** The line is still being printed. */
  talking: boolean;
  /** Sera has the lantern under her chin. */
  lantern: boolean;
  /** Vespera's name has been sung back to her: there is a face where the mask was. */
  unveiled?: boolean;
  /** The street's own dark is behind them, not over them. */
  dark?: boolean;
}

/** Who sits either side of the page, and their names under them. */
export function seat(s: Screen, o: Sitting): void {
  const known = (k: PortraitKey | undefined): PortraitKey | undefined => (k === 'vespera' && o.unveiled ? 'vey' : k);
  const who = known(o.key ?? (o.who ? PORTRAIT_OF[o.who] : undefined));
  for (const i of [0, 1] as const) {
    const key = known(o.shot?.[i ? 'right' : 'left']);
    busts.seat[i] = key ? { key, expr: o.shot![i ? 'exprR' : 'exprL'] ?? 'calm', talking: o.talking && who === key, speaking: who === key, tear: !!o.shot![i ? 'tearR' : 'tearL'], glow: key === 'sera' && o.lantern } : null;
    // Their name comes in under them as they do, a letter at a time.
    const there = busts.who[i];
    if (!there) continue;
    // Nothing the street has to say is printed over a face.
    if (busts.shown[i] > 0.4) for (let y = 9; y < (o.unnamed ? 38 : 42); y++) for (let x = i ? 124 : 0; x < (i ? COLS : 36); x++) {
      const at = y * COLS + x;
      if (s.g[at] && ((x - (i ? 140 : 20)) / 17) ** 2 + ((y - 28) / 17) ** 2 < 1) {
        s.g[at] = 0;
        s.bg[at] = NO_BG;
      }
    }
    if (o.dark) for (let y = 8; y < 42; y++) for (let x = i ? 112 : 0; x < (i ? COLS : 48); x++) {
      const d = Math.hypot((x - (i ? 139.5 : 19.5)) / 20, (y - 28) / 20);
      const m = busts.shown[i] * Math.max(0, Math.min(1, (1.16 - d) / 0.34));
      const at = y * COLS + x;
      if (m > 0) s.shade[at] *= 1 - m;
    }
    if (o.unnamed) continue;
    const name = BUST_NAMES[there];
    const n = Math.round(name.length * Math.max(0, Math.min(1, busts.shown[i] * 1.6 - 0.5)));
    // In Vellish as they come, and read before what they have to say is.
    s.sweep((i ? 140 : 20) - (name.length >> 1), 40, name.slice(0, n), readFresh(i ? 'plate right' : 'plate left', name, reader.t, 32, 0.2), who === there ? INK.gold : INK.lilac, INK.brass, INK.paper);
  }
}

/** Those the road and the water call by a name somebody else has, or by half of one. */
const MET: Record<string, PortraitKey> = { 'A BARGEWOMAN': 'rower', JOSS: 'joss', BESS: 'bess', JUDE: 'jude', BERTRAM: 'bertram', 'A WOMAN': 'rivermother' };
let metAt: { text: string; t: number } = { text: '', t: 0 };
/** One head on its own, at the left of the page: whoever is speaking on the road, or out of the water. True while there is anyone there to draw. */
export function alone(s: Screen, line: { who: string; text: string } | null, t: number, unnamed = false, printing?: boolean): boolean {
  const key = line?.who ? MET[line.who] ?? PORTRAIT_OF[line.who] : undefined;
  if (line && line.text !== metAt.text) metAt = { text: line.text, t };
  busts.soon.length = 0;
  // (`printing`: whether the words are still coming. Where they are all there at once, they are said at the pace they would be.)
  seat(s, { shot: key ? { left: key } : null, key, unnamed, talking: printing ?? (!!line && t - metAt.t < line.text.length / 26), lantern: false });
  return !!key || busts.shown[0] > 0 || busts.shown[1] > 0;
}

/** A queue of talk as the tunnels and the halls keep it: lines, choices, and things that happen between them. */
type Queued = { kind: string; who?: string; text?: string; look?: Look };
/** How a line is said, where it matters. */
export type Look = { exprL?: Expr; exprR?: Expr; tearR?: boolean };

/** Who is across from Sera underground. She is always on the left; on the right is whoever spoke last, or will next. */
export class Company {
  private across: PortraitKey | null = null;
  sit(s: Screen, queue: readonly Queued[], printed: number, lantern: boolean, resting = false): void {
    const at = resting ? -1 : queue.findIndex((q) => q.kind === 'say' || q.kind === 'choice');
    const line = at < 0 ? null : queue[at];
    const said = queue.slice(Math.max(0, at)).filter((q) => q.kind === 'say' || q.kind === 'choice');
    busts.soon.length = 0;
    for (const q of said.slice(0, 7)) {
      const key = q.who ? PORTRAIT_OF[q.who] : undefined;
      if (key) busts.soon.push({ key, expr: 'calm' });
    }
    if (!line) {
      // (Between lines of the same talk, while something happens, nobody leaves.)
      if (!queue.length) this.across = null;
      if (!queue.length && busts.soon.length === 0) busts.soon.push({ key: 'sera', expr: 'calm' });
    }
    const key = line?.who ? PORTRAIT_OF[line.who] : undefined;
    if (key && key !== 'sera') this.across = key;
    else if (key === 'sera' && !this.across) {
      const next = said.slice(1).find((q) => q.who && q.who !== 'SERA');
      this.across = (next?.who && PORTRAIT_OF[next.who]) || null;
    }
    // What the page tells is told over an empty tunnel, unless it falls in the middle of a conversation.
    const talk = !!key || (!!line && !!this.across && said.slice(1, 3).some((q) => !!q.who && !!PORTRAIT_OF[q.who]));
    const shot: Shot | null = talk ? { left: 'sera', ...(this.across ? { right: this.across } : {}), ...line?.look } : null;
    seat(s, { shot, who: line?.who, talking: !!line && printed < (line.text ?? '').length, lantern });
  }
}

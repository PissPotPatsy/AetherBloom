import { NAMES } from './ledger';
import { cellAt, Region, Terrain, WORLD_H, WORLD_W } from './world';

/**
 * The Book of Returned Names (side story). Every Smoothface, wick-man, Sentry and creature that carries a name
 * was someone, and each of them lost something that is still out there: cut into a lamp, left on a stone, pinned
 * to the Tollhouse wall and blown into the reeds. Found, it puts their name in Sera's mouth before the fight, so
 * it shows on them the moment the light reaches them and can be given back sooner. Given back, they are a page.
 */
export interface Trace {
  /** The country it is in. */
  region: Region;
  /** What they lost, and where it is: said when it is found, and kept on their page. */
  thing: string;
  /** For a thing the sea took: on the bottom, in the shallows nearest this cell. */
  near?: [number, number];
}

export const TRACES: Record<string, Trace> = {
  // Vell, and under it.
  kin_mabry: { region: 'vell', thing: 'The heel of a loaf gone to stone on a doorstep, and on the step, scratched by children who were given the ends: MR MABRY.' },
  kin_dunne: { region: 'vell', thing: 'A scrubbing-brush on a step, A.D. cut in its back, the bristles worn to the wood on one side from forty years of the same stairs.' },
  kin_pell: { region: 'vell', thing: 'A lamp-shade, half cut, dropped in a gutter: the next shade on Aubel’s bench. The name on it is his own, and he never finished it.' },
  kin_orrin: { region: 'vell', thing: 'A house-number plate, 41, nailed to a post with no house behind it. On the back, very small, the only name he ever cut: his.' },
  abel: { region: 'vell', thing: 'PIP, cut into a dead lamp-post by the vats, and under it, smaller, the mark a father signs the oil-book with.' },
  osk: { region: 'vell', thing: 'A bread-board wedged in a fence, OSK burned into the back. It is the one he carried Wenna Hask’s loaf on.' },
  quill: { region: 'vell', thing: 'A line-cutter’s awl driven into a lamp-post, the handle worn to one woman’s grip, ANNET scratched along it.' },
  brann: { region: 'vell', thing: 'A ferry-bell clapper in the grass, a child’s tally scratched along it: every crossing Dace Rook ever rode with Mother Brann.' },
  harrow: { region: 'vell', thing: 'A sexton’s hat, brim down on a milestone, HARROW inked inside the band. The hat he held at Maud Ferrow’s door.' },
  dunmore: { region: 'vell', thing: 'A fishing line wound round a stone by the weir, and on the float, carved badly, LARK.' },
  ostrey: { region: 'vell', thing: 'A reading-stone from the Court of Names, carried out by somebody and dropped: the canon’s place-mark, with OSTREY cut where his thumb went.' },
  kin_tarrant: { region: 'vell', thing: 'A valve-wheel off its stem in a ditch, the spokes notched twenty times a year for twenty years, TARRANT on the hub.' },
  kin_cobb: { region: 'vell', thing: 'A lamplighter’s pole with two names burned by the hook: HESPER, and under it, nearer the hand, COBB.' },
  // The river and its country.
  kin_reeve: { region: 'reedways', thing: 'A page of a fare-book blown off the Tollhouse wall and caught in the reeds, every line in the same patient hand. At the foot: O. REEVE, KEEPER.' },
  kin_linn: { region: 'reedways', thing: 'A jar of reed-water on a stone, stoppered. The slip in it says SORREL: the first traveller who wouldn’t pay her a name put hers down instead.' },
  kin_garrow: { region: 'reedways', thing: 'A fish-trap still baited, tied to a stake at the water, his knots on it and GARROW on the float.' },
  kin_kett: { region: 'wilds', thing: 'A boot, sole-up in a hedge. In the toe, folded small, a slip: MARGARET KETT. The one name she never sold.' },
  kin_dorran: { region: 'wilds', thing: 'A letter under a milestone, never sent, asking after the hens. Signed: your Dorran.' },
  kin_hearth: { region: 'downs', thing: 'A name-stone at the foot of a standing stone, burned smooth on purpose. Under the burn you can still feel the H with a thumb.' },
  kin_tamsin: { region: 'downs', thing: 'A Vell ferry token on a cord, hung on a gorse bush. ROOK on one side, and on the other: DACE, OWED A CAKE.' },
  kin_salter: { region: 'saltmere', thing: 'A visitor’s slate by an empty brine-tank: two marks on it in a grandson’s hand, and room for many more.' },
  kin_moyle: { region: 'saltmere', thing: 'A tally-board of the Saltmere boats, marked every morning without a gap, E.M. at the foot of every count.' },
  kin_pannet: { region: 'saltmere', thing: 'A salt-rake standing in a dried pan, PANNET carved in the handle where his hands went for sixty years.' },
  kin_wren: { region: 'orchard', thing: 'Grafting shears hung on a glass branch, MABRY on the grip and a wedding ring on the pivot.' },
  kin_lisle2: { region: 'orchard', thing: 'The first graft-tag in the orchard, wired to a root: T. LISLE, CUT THIS, YEAR ONE.' },
  kin_vane: { region: 'quire', thing: 'A register leaf signed VANE, and under it the same signature practised over and over: KEEPER VANE.' },
  kin_quaire2: { region: 'quire', thing: 'A copyist’s ink-stone with a groove worn in it, SIMEON cut in the lid, twice, the second time more carefully.' },
  kin_tollen2: { region: 'bellwold', thing: 'A plug of wax pressed onto a bell-rope’s end, a thumbprint in it and EDDA scratched beside it.' },
  kin_harl: { region: 'bellwold', thing: 'The noon bell’s rope, cut and coiled on a stone, with a note pinned to it: HARL ASKS TO BE LET OFF.' },
  // Under the sea.
  kin_maud2: { region: 'sea', thing: 'A pair of boots side by side on the bottom, laced, facing the way Maud Ferrow’s window was.' },
  kin_wren2: { region: 'sea', thing: 'A glass rose growing out of the sand, and wound round its stem a garden label: T. HOLM.' },
  // What the waters keep (waters.ts).
  kin_merrow: { region: 'sea', near: [7, 18], thing: 'A plate with another plate upside down on it. Between them, dry, a supper for one, and a fork. On the underside, in chalk: E. MERROW, BACK AT NINE.' },
  kin_sayle: { region: 'sea', near: [3, 13], thing: 'A nightcap, very small, snagged on a chimney. Someone has sewn WINNIE SAYLE in it, for the wash, in red.' },
  kin_tansley: { region: 'sea', near: [27, 10], thing: 'A fishing-line reel gone green, with all the line off it. TANSLEY & SON, burned into the wood, and under that a boy has added his own mark.' },
  kin_rudd: { region: 'sea', near: [33, 10], thing: 'A ferryman’s whistle on a lanyard. Cut in the side, by the owner, for something to do: RUDD. HOLDING HER. RUDD. STILL HOLDING HER.' },
  kin_pask: { region: 'sea', near: [36, 32], thing: 'A kettle, upright on the bottom with its lid on, PASK in the enamel. The whistle has been stuffed with a bit of rag, so as not to disturb anybody.' },
  kin_orme: { region: 'sea', near: [33, 32], thing: 'A hammer and a paper of nails, laid ready on a step. The paper has a day of the week on it, crossed out, and another, and another, and G. ORME.' },
  kin_marigold: { region: 'sea', near: [4, 33], thing: 'A cow’s ear-tag, brass, number nine of nine. On the back somebody has scratched what she was really called.' },
};

/** The book's pages in the order the story meets them. */
export const BOOK_ORDER = Object.keys(TRACES);

/** How a country is named on a page that is not found yet. */
const COUNTRY: Partial<Record<Region, string>> = { vell: 'Vell', reedways: 'the Reedways', wilds: 'the river country', downs: 'the Ember Downs', saltmere: 'Saltmere', orchard: 'the Glass Orchard', quire: 'Quire', bellwold: 'the Bellwold', sea: 'the sea' };
export const countryOf = (id: string): string => COUNTRY[TRACES[id]?.region] ?? 'the world';

/** Walkable before the Flood. */
const LAND = (t: Terrain): boolean => !['sea', 'inksea', 'edge', 'reef', 'river', 'shallows'].includes(t);

let cells: Record<string, [number, number]> | null = null;
/**
 * Where each thing lies: a cell of its country that can be stood on before the Flood (Z looks round), and where
 * the country allows, one that is shallows after it, so it can be dived for then too. The Reedways, the Glass
 * Orchard and Quire go under deep water or reef, so what lies there can only be found before the Flood. Under-the-
 * sea things are only dived for. Never a named place, never one of Relighting Vell's streets (`avoid`, as "x,y").
 * Fixed for the game: chosen by the cell's own seed.
 */
export function traceCells(avoid: Set<string>): Record<string, [number, number]> {
  if (cells) return cells;
  const taken = new Set(avoid);
  const out: Record<string, [number, number]> = {};
  for (const id of BOOK_ORDER) {
    const region = TRACES[id].region;
    const both: Array<[number, number, number]> = [];
    const land: Array<[number, number, number]> = [];
    for (let y = 0; y < WORLD_H; y++) {
      for (let x = 0; x < WORLD_W; x++) {
        if (taken.has(`${x},${y}`)) continue;
        const before = cellAt(x, y, 1);
        const after = cellAt(x, y, 3);
        if (before.landmark || after.landmark) continue;
        const key = (after.seed ^ (id.length * 2654435761)) >>> 0;
        const wet = after.terrain === 'shallows';
        if (TRACES[id].near) {
          const [nx, ny] = TRACES[id].near;
          if (wet) both.push([x, y, Math.hypot(x - nx, y - ny) * 1000 + (key % 997) / 997]);
          continue;
        }
        if (region === 'sea') {
          if (wet && ['sea', 'mouth'].includes(after.region)) both.push([x, y, key]);
          continue;
        }
        if (before.region !== region || !LAND(before.terrain)) continue;
        (wet ? both : land).push([x, y, key]);
      }
    }
    both.sort((a, b) => a[2] - b[2]);
    land.sort((a, b) => a[2] - b[2]);
    const pick = both[0] ?? land[0];
    if (!pick) continue;
    out[id] = [pick[0], pick[1]];
    taken.add(`${pick[0]},${pick[1]}`);
  }
  cells = out;
  return out;
}

/** Whether what lies here can still be dived for after the Flood. */
export const diveable = (x: number, y: number): boolean => cellAt(x, y, 3).terrain === 'shallows';

/** The name on a page. */
export const pageName = (id: string): string => NAMES[id]?.name ?? id;

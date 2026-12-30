import { clearHits, hints, listFrom, row } from './hands';
import { COLS, INK, Screen } from './render';

/**
 * The ledger: every name Sera finds, and what became of it. This is the game's one shared system for
 * holding on and letting go. A name can be:
 *
 *  - held: it burns in her lantern. The light reaches further, but it burns oil faster, and the
 *    Echoes (borrowed voices) come looking for what she carries.
 *  - kept in a lamp: cut into a dead lamp with the Lampwright's Knife, which lights it again as a
 *    Waystone. Kept is still holding; it just isn't Sera who carries it.
 *  - given back: spoken to the one it belongs to, so they remember themselves for a breath and go.
 *  - let go: opened over running water at a drain. It goes to the river, and it is gone.
 *
 * Nothing here is scored as good or bad. The game keeps count, and the endings remember.
 */

export type Fate = 'held' | 'kept' | 'given' | 'let';

export interface NameDef {
  name: string;
  /** Where it was found. */
  where: string;
  /** The words on the tag, as the guild cut them. */
  tag: string;
  /** What the ledger says about them once read. */
  note: string;
}

export const NAMES: Record<string, NameDef> = {
  // Chapter 4: remembered at the Wick-mother, before she is given it.
  aubel: {
    name: 'Aubel',
    where: 'Sera\u2019s own memory',
    tag: 'AUBEL \u00b7 LAMPWRIGHT \u00b7 LAMPWRIGHTS\u2019 ROW',
    note: 'The lampwright who cut half the names on the Row, and Sera\u2019s. Lampwrights never cut their own, so there was no shade to read it from. Only Sera knew it.',
  },
  // Chapter 23: names the Leviathan wears, read off it in the Ink Sea.
  vesp_mother: {
    name: 'Orla Vey',
    where: 'On the Leviathan, the Ink Sea',
    tag: 'ORLA VEY \u00b7 THE FEVER YEAR',
    note: "Vespera's mother. Vespera sang her name every year at the Reading until the year she sang it backwards.",
  },
  vesp_father: {
    name: 'Teague Vey',
    where: 'On the Leviathan, the Ink Sea',
    tag: 'TEAGUE VEY \u00b7 THE FEVER YEAR',
    note: "Vespera's father. A ferryman's son who never went on the water.",
  },
  vesp_brother: {
    name: 'Wil Vey',
    where: 'On the Leviathan, the Ink Sea',
    tag: 'LITTLE WIL \u00b7 THE FEVER YEAR \u00b7 SIX',
    note: "Vespera's little brother, six. Everyone called him Little Wil, so that is how it was cut.",
  },
  ilm_whole: {
    name: 'Ossian Vael Ilm',
    where: 'On the Leviathan, the Ink Sea',
    tag: 'OSSIAN VAEL ILM \u00b7 CANTOR \u00b7 DESERTED',
    note: 'Ilm\u2019s whole name. The Choir unsang all of it but the last syllable when he left them. It washed up here with everything else, and was read into the lantern so it would not be lost.',
  },
  forty_one: {
    name: 'The Forty-One',
    where: 'On the Leviathan, the Ink Sea',
    tag: 'FORTY-ONE \u00b7 PRESSED AT THE KILN \u00b7 SINCE THE WATER',
    note: 'The forty-one Odalys pressed into stone at the Kiln after the Flood. Their names came up on her arm one by one, in her own hand; when they went, they washed up here with everything else. She read them off the serpent herself, every one.',
  },
  // Chapter 11: Wren's mother, grafted into the Mother Pane. Only in the ledger if the grove was let go.
  ysolde: {
    name: 'Ysolde Ashgraft',
    where: 'The Mother Pane, the Glass Orchard',
    tag: 'YSOLDE ASHGRAFT \u00b7 GRAFTED \u00b7 THE YEAR WREN WAS BORN',
    note: "Wren's mother, grafted into the first tree the year her daughter was born. She hummed four notes to her every evening for twenty-six years. When the grove was unmade she opened her eyes once, at Wren. Wren sings the four notes now.",
  },
  // Chapter 10: the first who ever asked to go (walk.ts grandfatherSalt). Only in the ledger if he was let go.
  amos: {
    name: 'Amos Harrow',
    where: 'The Brine-House, Saltmere',
    tag: 'AMOS HARROW \u00b7 KEPT IN SALT \u00b7 NINETY WINTERS',
    note: "Bryn's great-grandfather, Grandfather Salt, the oldest of Saltmere's kept. He asked for the fresh water, the first of them who ever did, and went down the river with the rest of it.",
  },
  ellis: {
    name: 'Ellis Ferrow',
    where: 'Under the Oil Market, by the stair',
    tag: 'ELLIS FERROW · LANE TWELVE · FOR MAUD · NOT CUT',
    note: "Maud Ferrow's husband. His lamp in her window guttered all through the evening of the Reading. Still fed, three years after the fever took him.",
  },
  hask: {
    name: 'Wenna Hask',
    where: 'The Feeds',
    tag: 'WENNA HASK · BAKERS ROW · NINETY YEARS · NOT CUT',
    note: "The baker's mother. Her lamp hung over the oven, beside the one with his six names on it. She died in her sleep. He never asked for her line to be cut, and nobody told him it hadn't been.",
  },
  pip: {
    name: 'Pip Lisle',
    where: 'The Feeds',
    tag: 'PIP LISLE · FERROW YARD · FIVE · NOT CUT',
    note: 'Five years old. Under the tag, scratched in another hand: his mother still trims it.',
  },
  dace: {
    name: 'Dace Rook',
    where: 'The Feeds, in fresh paint',
    tag: 'DACE ROOK · THE STEPS · TONIGHT',
    note: "The paint was still wet. Someone down here is adding tonight's dead.",
  },
  tobin: {
    name: 'Tobin Vane',
    where: "Tobin's room",
    tag: 'TOBIN VANE · SEVEN · MY BOY',
    note: "Painted on a child's lamp small enough to hold in one hand. The first line the Keeper did not cut.",
  },
  marren: {
    name: 'Tolly Marren',
    where: 'The Gallery of Lines',
    tag: 'TOLLY MARREN · THE EEL WEIR · NINETEEN · NOT CUT',
    note: 'Drowned at the weir. Someone has polished this tag more than the others, often, with a sleeve.',
  },
  corin: {
    name: 'Corin Ash',
    where: 'The Gallery of Lines',
    tag: 'CORIN ASH · FIRST LAMPLIGHTER · AT HIS POST · NOT CUT (HE ASKED)',
    note: 'The guild’s first lamplighter, who stayed down here with the Keeper. His line feeds his own wick.',
  },
  crane: {
    name: 'Agnes Crane',
    where: 'Above the Letting Drain',
    tag: 'AGNES CRANE · THE BRIDGE LAMP · FIFTY YEARS · CUT',
    note: "The only cut tag in the tunnels: the last line cut before the Keeper stopped. The guild book says Agnes asked for it. \"Let it go out. I've seen enough bridges.\"",
  },
  hesper: {
    name: 'Hesper Vane',
    where: 'The Cistern',
    tag: 'HESPER VANE · KEEPER OF THE LINES',
    note: 'She told you herself. "Somebody should know it, for when I’m wax."',
  },
  // Names read off the foes, in the fights: who the wax and the bells were before.
  abel: {
    name: 'Abel Lisle',
    where: 'Off a wick-man, in a fight',
    tag: 'ABEL LISLE · LAMPLIGHTER · LANE FOUR',
    note: "Pip Lisle's father. He went down into the vats the winter the oil ran short, to keep his son's lamp fed, and came up wax.",
  },
  osk: {
    name: 'Osk Tallow',
    where: 'Off a wick-man, in a fight',
    tag: 'OSK TALLOW · VAT-MAN · THE OIL MARKET',
    note: "Thirty years stirring the vats. He used to carry bread to Wenna Hask when her son was late with it.",
  },
  quill: {
    name: 'Annet Quill',
    where: 'Off a wick-man, in a fight',
    tag: 'ANNET QUILL · LINE-CUTTER · RETIRED',
    note: 'She cut the lines for forty years and taught Agnes Crane to do it. She could not stop going down.',
  },
  brann: {
    name: 'Mother Brann',
    where: 'Inside a bell, in a fight',
    tag: 'MOTHER BRANN · THE FERRY BELL',
    note: 'Rang the ferry bell for every crossing, and once for every one that did not come back. She raised Dace Rook on the steps.',
  },
  harrow: {
    name: 'Sexton Harrow',
    where: 'Inside a bell, in a fight',
    tag: 'SEXTON HARROW · THE COURT BELLS',
    note: "He rang Ellis Ferrow's bell the night Ellis died, and went to Maud's door after with his hat in his hands.",
  },
  dunmore: {
    name: 'Lark Dunmore',
    where: 'Inside a bell, in a fight',
    tag: 'LARK DUNMORE · BELL-BOY · THIRTEEN',
    note: 'Too young for the rope, so they gave him the small bell. Tolly Marren taught him to fish off the weir.',
  },
  ostrey: {
    name: 'Canon Ostrey',
    where: 'In the Warden’s book, in a fight',
    tag: 'CANON OSTREY · READER OF NAMES',
    note: 'He read the names at the Court for thirty years, and could not bear to stop when the Court stopped listening.',
  },
};

export const FATE_LABEL: Record<Fate, string> = { held: 'HELD', kept: 'KEPT IN A LAMP', given: 'GIVEN BACK', let: 'LET GO' };
const FATE_INK: Record<Fate, number> = { held: INK.gold, kept: INK.brass, given: INK.teal, let: INK.lilac };

/** What has become of every name found so far, in the order they were found. */
export const ledger: { fates: Record<string, Fate>; order: string[] } = { fates: {}, order: [] };

export function knows(id: string): boolean {
  return id in ledger.fates;
}

export function fateOf(id: string): Fate | undefined {
  return ledger.fates[id];
}

/** Read a name: it goes into the ledger, held. Returns false if it was already there. */
export function learn(id: string): boolean {
  if (knows(id)) return false;
  ledger.fates[id] = 'held';
  ledger.order.push(id);
  return true;
}

export function setFate(id: string, fate: Fate): void {
  if (!knows(id)) ledger.order.push(id);
  ledger.fates[id] = fate;
}

/** The names Sera can still say: everything found that has not been let go. */
export function sayable(): string[] {
  return ledger.order.filter((id) => ledger.fates[id] !== 'let');
}

export function held(): string[] {
  return ledger.order.filter((id) => ledger.fates[id] === 'held');
}

export function count(fate: Fate): number {
  return ledger.order.filter((id) => ledger.fates[id] === fate).length;
}

/**
 * The Book of Returned Names (side story): every Smoothface, wick-man, Sentry and creature in the game was someone.
 * A page is a foe given its own name back in a fight, so it could go. There are thirty-eight names, and every one of
 * them is met in a fight somewhere, most of them as often as you like (the waters and the drowned Under-Vell,
 * waters.ts, hold the ones the road did not): twenty-four fill the book, so letting some go does not close it.
 */
export const BOOK_PAGES = 24;
const FOE_BOOK = new Set(['abel', 'osk', 'quill', 'brann', 'harrow', 'dunmore', 'ostrey']);
/** Names whose lost thing Sera has found in the world (returned.ts): set from the story by main.ts. */
const traced = new Set<string>();
export function setTraced(ids: Iterable<string>): void {
  traced.clear();
  for (const id of ids) traced.add(id);
}
export const isTraced = (id: string): boolean => traced.has(id);

export function returnedCount(): number {
  return ledger.order.filter((id) => ledger.fates[id] === 'given' && (id.startsWith('kin_') || FOE_BOOK.has(id))).length;
}

export function ledgerSnapshot(): Record<string, Fate> {
  const out: Record<string, Fate> = {};
  for (const id of ledger.order) out[id] = ledger.fates[id];
  return out;
}

export function restoreLedger(data?: Record<string, Fate>): void {
  ledger.fates = {};
  ledger.order = [];
  if (!data) return;
  for (const [id, fate] of Object.entries(data)) if (NAMES[id]) setFate(id, fate);
}

/** The ledger as a page: names down the left, the chosen one's tag and story on the right. */
export function drawLedger(s: Screen, sel: number, choose: (i: number) => void = () => undefined): void {
  // (It lies over whatever is under it.)
  clearHits();
  s.window(6, 5, COLS - 12, 50, 'THE LEDGER');
  const ids = ledger.order;
  s.text(9, 8, `${count('held')} HELD   ${count('kept')} KEPT IN A LAMP   ${count('given')} GIVEN BACK   ${count('let')} LET GO`, INK.dust);
  const book = returnedCount();
  if (book) s.text(COLS - 46, 8, `THE BOOK OF RETURNED NAMES  ${Math.min(book, BOOK_PAGES)}/${BOOK_PAGES}`, book >= BOOK_PAGES ? INK.gold : INK.brass);
  s.hline(8, 10, COLS - 16, '-', INK.slate);
  if (!ids.length) {
    s.paragraph(9, 12, 60, 'No names yet. They are on the walls, on the lines, on the lamps. Read them in the light.', INK.slate, 4);
  }
  // Eleven fit the page: past that, the list scrolls with the cursor.
  const SHOWN = 11;
  const from = listFrom('ledger', Math.max(0, Math.min(ids.length - SHOWN, sel - 5)), sel, SHOWN, ids.length, choose, [6, 11, 60, 46]);
  if (from > 0) s.text(34, 11, '^ more', INK.dust);
  if (from + SHOWN < ids.length) s.text(34, 44, 'v more', INK.dust);
  ids.slice(from, from + SHOWN).forEach((id, k) => {
    const i = from + k;
    const y = 12 + k * 3;
    const on = i === sel;
    const fate = ledger.fates[id];
    row(6, y - 1, 60, y + 2, on, () => choose(i), () => undefined);
    if (on) s.set(8, y, '>', INK.gold);
    s.text(10, y, NAMES[id].name, on ? INK.ink : INK.slate);
    s.text(34, y, FATE_LABEL[fate], FATE_INK[fate]);
  });
  const id = ids[Math.min(sel, ids.length - 1)];
  if (id) {
    const d = NAMES[id];
    s.text(62, 12, d.name.toUpperCase(), INK.ink);
    s.text(62, 14, d.where, INK.brass);
    s.paragraph(62, 17, 86, d.tag, INK.dust, 2);
    s.paragraph(62, 21, 86, d.note, INK.slate, 10);
  }
  s.paragraph(9, 46, COLS - 20, 'Held names burn in the lantern: it reaches further and burns faster, and the Echoes come for what you carry. Cut one into a dead lamp to light a Waystone. Say one to whoever it belongs to. Let one go at a drain.', INK.dust, 4);
  hints(s, 9, 52, 'UP/DOWN  names      L or X  close', INK.dust);
}

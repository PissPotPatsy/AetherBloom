import type { Figure, SceneSpec } from './walk';
import type { HeroKey } from './data';
import { INK } from './render';
import { audio } from './audio';

/**
 * Act I's cutscenes, written as data and played by Walk.scene: the Court's offers that are not offers,
 * Maud at her window, Aubel's last line, and the first night at a Waystone. Each is built to
 * docs/CRAFT.md: one feeling, a held silence before the line that matters, the line short.
 */

/** Chapter 6: Vespera speaks to each of them by what they carry, and asks for nothing yet. Feeling: dread. */
export function courtOffers(withOdalys: boolean): SceneSpec {
  return {
    street: 'court',
    light: 'night',
    x: 46,
    party: withOdalys ? ['bryn', 'linnet', 'odalys'] : ['bryn', 'linnet'],
    title: 'CHAPTER 6 · THE DROWNED COURT',
    music: 'vespera',
    drowned: true,
    lines: [
      { quiet: true },
      { text: 'The Court of Names. The pews the whole city sat in at the Reading are under the water now, and every lamp on the walls is dark.' },
      { wait: 1.6 },
      { text: 'Vespera stands at the altar. She looks at each of them in turn, as if she were reading what they carry.' },
      { who: 'VESPERA', text: 'You were named an hour before the end. You don’t owe this city a lifetime.', shot: { left: 'sera', right: 'vespera' } },
      ...(withOdalys ? [{ who: 'VESPERA', text: 'Your arm aches with people you never met.', shot: { left: 'odalys' as const, exprL: 'sad' as const, right: 'vespera' as const } }] : []),
      { who: 'VESPERA', text: 'Your Registrar wants every name kept forever. Ask her what forever weighs.', shot: { left: 'linnet', right: 'vespera' } },
      { who: 'VESPERA', text: 'You’re a long way from your salt. Nobody here will mind if you go home.', shot: { left: 'bryn', right: 'vespera' } },
      { wait: 1.8 },
      { who: 'SERA', text: 'Is that all?', shot: { left: 'sera', right: 'vespera' } },
      { who: 'VESPERA', text: 'Tonight. I’m not asking for anything yet.', shot: { left: 'sera', right: 'vespera' } },
      { quiet: false },
      { do: () => audio.scene('sentries'), text: 'Then the bells begin.' },
    ],
  };
}

/** Chapter 8: inside the Tollhouse. Feeling: unease, gently. The Ferrymen gave up their names, and nobody made them. */
/** Tamsin's Ledger: the Tollhouse on its stilts after the Flood, and one fare on its wall that is a jar label. */
export function tollhouseLedger(party: HeroKey[]): SceneSpec {
  return {
    street: 'tollhouse',
    light: 'night',
    x: 46,
    party,
    title: 'THE TOLLHOUSE, ON ITS STILTS',
    music: null,
    figures: [{ kind: 'folk', x: 112, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { text: 'The Tollhouse stands on its stilts in open sea, with the tide going through its lower hall. The walls are as they were: every name ever paid as a fare, pinned a hundred deep.' },
      { wait: 1.2 },
      { text: 'The newest are by the door, from the week of the water. Hundreds, in every hand, on whatever was in a pocket.' },
      { text: 'One of them is not a slip. It is a jar label, gummed, in a round shopkeeper’s hand.' },
      { who: 'A FERRYMAN', text: 'We don’t read them out, child.' },
      { who: 'SERA', text: 'I’m not going to. I’m going to take it to its mother.', shot: { left: 'sera' } },
      { who: 'A FERRYMAN', text: 'It’s paid. It stays on the wall.' },
      { wait: 1.6 },
      { who: 'A FERRYMAN', text: 'What you carry out in your head is no business of the wall’s.' },
      { wait: 1.2 },
      { text: 'Sera reads it once, with her lips shut. POSY.' },
      { text: 'Not a name for a register. A name for calling up the stairs.' },
      { quiet: false },
    ],
  };
}

/** Glass Seedlings: the rock Sera woke on, where nothing has ever grown. */
export function shoalSeedling(party: HeroKey[], last: boolean): SceneSpec {
  return {
    flags: ['seed:shoal', 'ferry'],
    street: 'shoal',
    light: 'day',
    x: 52,
    party,
    title: 'THE SHOAL',
    music: null,
    lines: [
      { quiet: true },
      { text: 'The Shoal. The rock Sera woke on, and the stump of the bell tower, and the sea to every edge.' },
      { who: 'WREN', text: 'Nothing growing. Not a weed. It’ll like that.', shot: { left: 'wren', right: 'sera' } },
      { text: 'There is a crack in the sill of the tower’s last window with a thimble of rain in it. Wren sets the seedling there.' },
      { wait: 1.4 },
      { text: 'Sera looks at where she lay, and at the place Vespera stood. The rock is dry in both.' },
      { who: 'SERA', text: 'I counted as far as one, here.', shot: { left: 'wren', right: 'sera' } },
      { who: 'WREN', text: 'Count again.', shot: { left: 'wren', exprL: 'smile', right: 'sera' } },
      ...seedsLast(last),
      { quiet: false },
    ],
  };
}

/** Glass Seedlings: the Tollhouse, where the Ferrymen keep nothing. */
export function tollhouseSeedling(party: HeroKey[], last: boolean): SceneSpec {
  return {
    flags: ['hall:seed'],
    street: 'tollhouse',
    light: 'night',
    x: 46,
    party,
    title: 'THE TOLLHOUSE, ON ITS STILTS',
    music: null,
    figures: [{ kind: 'folk', x: 112, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { text: 'The Tollhouse. Nothing has ever been grown in it. Wren puts the bailing-tin down on the sill by the door, where the newest fares are.' },
      { who: 'A FERRYMAN', text: 'We keep nothing, child.' },
      { who: 'WREN', text: 'It isn’t keeping. You only have to let it.', shot: { left: 'wren' } },
      { wait: 1.8 },
      { text: 'He looks at it for some time. Then he moves a fare-box an inch along the sill, into the light, to make room.' },
      ...seedsLast(last),
      { quiet: false },
    ],
  };
}

/** What is said when the third of the three seedlings is in. */
function seedsLast(last: boolean): SceneSpec['lines'] {
  if (!last) return [];
  return [
    { wait: 1.2 },
    { text: 'That is the last of the three.' },
    { who: 'WREN', text: 'There’ll be a glass tree on each of them by the time anyone comes to look. Trees are slow. I told them that’s all right.', shot: { left: 'wren', right: 'sera' } },
  ];
}

/** Chapter 17: the Tollhouse's back wall, which keeps what the water took, and one line on it twenty springs old. */
export function tollhouseBenedek(party: HeroKey[]): SceneSpec {
  return {
    flags: ['hall:salt'],
    street: 'tollhouse',
    light: 'night',
    x: 46,
    party,
    title: 'CHAPTER 17 · THE TOLLHOUSE',
    music: null,
    figures: [{ kind: 'folk', x: 112, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { text: 'The Tollhouse, on its stilts. Pell ties the Quiet to a leg of it and comes up himself, which he has not done before.' },
      { who: 'PELL', text: 'Not the fares. Further in. The ones nobody paid.', shot: { left: 'sera', right: 'pell' } },
      { wait: 1.2 },
      { text: 'The back wall is not papered. It is the planks themselves, and the names on them are in tide-mark: salt, in a hand nobody has. Every name the water ever took.' },
      { text: 'They are in order. It is the only wall in the house that is. The water files by date.' },
      { wait: 1.4 },
      { text: 'Twenty springs back, one line, small. BENEDEK QUAIRE. FOUR MONTHS.' },
      { who: 'PELL', text: 'We don’t read those either.', shot: { left: 'sera', right: 'pell' } },
      { wait: 1.6 },
      { who: 'PELL', text: 'I’ll be looking at the sea for a bit.', shot: { left: 'sera', right: 'pell' } },
      { do: () => audio.scene('saltRubbed'), text: 'Sera lays Linnet’s clean sheet on the plank and rubs it with the flat of the lantern’s foot. The salt comes up on the paper, in the water’s own hand.' },
      { quiet: false },
    ],
  };
}

export function tollhouseHall(withOdalys: boolean): SceneSpec {
  return {
    street: 'tollhouse',
    light: 'night',
    x: 46,
    party: withOdalys ? ['bryn', 'linnet', 'ilm', 'odalys'] : ['bryn', 'linnet', 'ilm'],
    title: 'CHAPTER 8 · THE TOLLHOUSE',
    music: null,
    figures: [{ kind: 'folk', x: 112, style: { coat: INK.panel, trim: INK.slate, head: 'hood', prop: 'pole' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { text: 'The Ferrymen’s hall is papered from the floor to the rafters with every name ever paid as a fare. In no order. Pinned over each other, a hundred deep.' },
      { wait: 1.4 },
      { text: 'Linnet starts to read one, out of habit, and stops, and looks along the wall for where it begins.' },
      { who: 'LINNET', text: 'There’s no index. There isn’t even an order.', shot: { left: 'linnet', exprL: 'sad', right: 'pell' } },
      { who: 'PELL', text: 'Order is for finding. Nobody comes here to find.', shot: { left: 'linnet', right: 'pell' } },
      { wait: 1.2 },
      { text: 'Ilm walks the length of the hall slowly, reading the walls the way he reads a street. At the end he turns round.' },
      { who: 'ILM', text: 'Every name on this river is on these walls. Not one of yours. Not one Ferryman, in all of it.', shot: { left: 'ilm', right: 'pell' } },
      { wait: 2 },
      { who: 'PELL', text: 'We’ve been asked.', shot: { left: 'ilm', right: 'pell' } },
      { wait: 1.6 },
      { quiet: false },
      { text: 'He doesn’t say who asked. Nobody in the company asks him.' },
    ],
  };
}

/** Chapter 3's end, if Sera trimmed the widow's wick in the prologue. Feeling: tenderness. */
export function maudAtHerWindow(): SceneSpec {
  return {
    street: 'row',
    light: 'night',
    x: 150,
    facing: 1,
    party: ['bryn', 'linnet', 'odalys'],
    title: "CHAPTER 3 · LAMPWRIGHTS' ROW",
    music: 'ilm',
    figures: [{ kind: 'hero', key: 'ilm', x: 178 }],
    lines: [
      { quiet: true },
      { text: 'At the widow’s house the lamp in the window still holds a glow. Someone trimmed its wick.' },
      { text: 'Ilm stops reading the Row, and reads the lamp instead.' },
      { wait: 1.6 },
      { do: () => audio.sfx('nameRead'), who: 'ILM', text: 'Ellis Ferrow.', shot: { left: 'ilm', right: 'maud', exprR: 'blank' } },
      { wait: 1.2 },
      { do: () => audio.scene('nameBreath'), text: 'In the window, Maud’s smooth face fills back in, for one breath.', shot: { left: 'ilm', right: 'maud', exprR: 'sad' } },
      { who: 'MAUD FERROW', text: 'Thank you. I’d forgotten what he looked like. I’d forgotten that I’d forgotten.', shot: { left: 'ilm', right: 'maud', exprR: 'sad', tearR: true } },
      { wait: 2 },
      { who: 'ILM', text: 'I know that lamp. I was there. I heard her take the breath.', shot: { left: 'ilm', right: 'maud', exprR: 'blank' } },
      { who: 'SERA', text: 'Who?', shot: { left: 'sera', right: 'maud', exprR: 'blank' } },
      { text: 'He goes back to reading the Row, and does not say.' },
    ],
  };
}

/** Chapter 4's end, when she was given her name. Feeling: loss, gently. */
export function aubelGoesOut(): SceneSpec {
  return {
    street: 'market',
    light: 'night',
    x: 140,
    party: ['bryn', 'linnet', 'odalys'],
    title: 'CHAPTER 4 · THE OIL MARKET',
    music: null,
    figures: [{ kind: 'folk', x: 160, style: { coat: INK.dust, trim: INK.lilac, head: 'bun', hair: INK.bone, apron: INK.brass, prop: 'shade' }, name: '', flip: true }],
    lines: [
      { quiet: true },
      { who: 'SERA', text: 'Aubel.', shot: { left: 'sera', right: 'aubel', exprR: 'blank' } },
      { wait: 1.4 },
      { text: 'The face comes back. It looks at the lamp in Sera’s hands, and reads it.', shot: { left: 'sera', right: 'aubel', exprR: 'calm' } },
      { who: 'MOTHER AUBEL', text: 'Oh. There it is. It suits you.', shot: { left: 'sera', exprL: 'sad', tearL: true, right: 'aubel', exprR: 'smile' } },
      { wait: 2.2 },
      { do: () => audio.scene('waxOut'), text: 'She goes out gently, into ash and cooling wax.' },
      { wait: 1.6 },
      { do: () => audio.scene('knifeInAsh'), text: 'In the ash lies her knife.' },
    ],
  };
}

/** After Chapter 5: the first night at a Waystone. Nothing happens. Feeling: tenderness. */
export function nightWithLinnet(): SceneSpec {
  return {
    street: 'steps',
    light: 'night',
    x: 150,
    facing: 1,
    party: ['linnet'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_linnet',
    figures: [
      { kind: 'fire', x: 168 },
      { kind: 'sleeper', key: 'bryn', x: 183, ink: INK.brass },
      { kind: 'sleeper', key: 'odalys', x: 199, ink: INK.plum },
    ],
    lines: [
      { quiet: true },
      { text: 'They rest at the foot of the tower, by a lamp Sera has cut a name into. Bryn and Odalys are asleep. Linnet isn’t.' },
      { wait: 1.4 },
      { who: 'LINNET', text: 'Forty-one streets. Eleven Lamplighters. Four of us. One lamp.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'SERA', text: 'You count everything.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'LINNET', text: 'If I count it, it’s still there when I look up. (That isn’t how it works. I know that isn’t how it works.)', shot: { left: 'sera', right: 'linnet', exprR: 'sad' } },
      { wait: 1.6 },
      { who: 'LINNET', text: 'What were you called before? Before tonight.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'SERA', text: 'Nothing. The Lamplighters’ girl.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'LINNET', text: 'Then I’ll write that down too. Somebody should.', shot: { left: 'sera', right: 'linnet', exprR: 'smile' } },
      { text: 'She writes it in the margin of the ledger, small, beside SERA.' },
    ],
  };
}

// ------------------------------------------------------------------ the Waystone nights

/**
 * The Waystone nights (docs/CRAFT.md, rule 6): after each chapter's last fight, the company rests by a lit lamp and
 * one companion does something ordinary. Nothing happens in them, and they are kept: each sets a story flag
 * `night:<id>`, in the order seen, for Chapter 17 to offer back as memories of Ilm and the Bloom to recall.
 */
export const NIGHTS: Array<{ id: string; chapter: number; who: HeroKey; what: string }> = [
  { id: 'linnet', chapter: 5, who: 'linnet', what: 'Linnet counting at the foot of the tower, and writing down what Sera was called before.' },
  { id: 'ilm', chapter: 7, who: 'ilm', what: 'Ilm reading aloud on the water, losing a word, reading on.' },
  { id: 'knot', chapter: 8, who: 'bryn', what: 'Bryn teaching Linnet a barge hitch on the Reedways’ jetty. Eleven tries.' },
  { id: 'arm', chapter: 9, who: 'odalys', what: 'Odalys rewrapping her arm by the fire below the Kilnhold, Sera holding the end.' },
  { id: 'hands', chapter: 9, who: 'ilm', what: 'Ilm holding his hands to the fire below the Kilnhold, with the frost on the stones where he sat.' },
  { id: 'stew', chapter: 10, who: 'bryn', what: 'Bryn salting the stew on the pans at Saltmere. One for the pot.' },
  { id: 'glass', chapter: 11, who: 'wren', what: 'Wren talking to her glass hands in the rows, the fire violet through them.' },
  { id: 'tallies', chapter: 12, who: 'linnet', what: 'Linnet counting again below Quire, without her ring.' },
  { id: 'bell', chapter: 13, who: 'tollen', what: 'Tollen keeping the hours in the bell towns, ringing three very softly.' },
];

/**
 * The camp: the fire just to Sera's left as she faces it, the sleepers either side, turn about, clear of whoever is
 * awake with her (`awake`: how many of the company are up, standing to her right).
 */
const camp = (x: number, keys: HeroKey[], awake = 1): Figure[] => [
  { kind: 'fire' as const, x: x - 12 },
  ...keys.map((k, i) => ({ kind: 'sleeper' as const, key: k, x: i % 2 === 0 ? x - 30 - (i >> 1) * 15 : x + 18 + awake * 14 + (i >> 1) * 15, ink: SLEEPER[k] ?? INK.slate })),
];
const SLEEPER: Partial<Record<HeroKey, number>> = { sera: INK.slate, bryn: INK.brass, linnet: INK.slate, odalys: INK.plum, ilm: INK.frost, wren: INK.lilac, tollen: INK.brass };

/** After Chapter 8, on the Reedways' jetty: Bryn teaches Linnet a knot. Feeling: warmth. */
export function nightKnot(company: HeroKey[]): SceneSpec {
  const sleeping = company.filter((k) => k !== 'bryn' && k !== 'linnet');
  return {
    street: 'reedways',
    light: 'night',
    x: 120,
    facing: -1,
    party: ['bryn', 'linnet'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_bryn',
    figures: camp(120, sleeping, 2),
    lines: [
      { quiet: true },
      { text: 'They stop for the night on the jetty at the end of the Reedways, by the Waystone lamp, with the river going by underneath. Bryn has a length of rope. Linnet has asked a question she regrets.' },
      { wait: 1.2 },
      { who: 'BRYN', text: 'Over, under, round the post, back through. Barge hitch.', shot: { left: 'bryn', right: 'linnet' } },
      { who: 'LINNET', text: 'Over, under… round… (Which post?)', shot: { left: 'bryn', right: 'linnet' } },
      { wait: 1.4 },
      { who: 'BRYN', text: 'There’s only one post, Linnet.', shot: { left: 'bryn', right: 'linnet' } },
      { text: 'It takes her eleven tries. Bryn doesn’t laugh until the ninth.' },
      { who: 'LINNET', text: 'It holds.', shot: { left: 'bryn', right: 'linnet', exprR: 'smile' } },
      { who: 'BRYN', text: 'Course it holds. It’s a knot.', shot: { left: 'bryn', exprL: 'smile', right: 'linnet' } },
    ],
  };
}

/** After Chapter 9, under the Kilnhold's stones: Odalys rewraps her arm, or (if she has gone) Ilm warms his hands. Feeling: quiet. */
export function nightArm(company: HeroKey[]): SceneSpec {
  const odalys = company.includes('odalys');
  const who: HeroKey = odalys ? 'odalys' : 'ilm';
  const sleeping = company.filter((k) => k !== who);
  return {
    street: 'kilnhold',
    light: 'night',
    x: 96,
    facing: -1,
    party: [who],
    title: 'A NIGHT AT THE WAYSTONE',
    music: odalys ? 'night_odalys' : 'night_ilm',
    figures: camp(96, sleeping),
    lines: odalys
      ? [
          { quiet: true },
          { text: 'They make camp where the last of the standing stones come down to the river, out of the wind, by a Waystone with an ash-name on it. The others are asleep. Odalys is unwinding the linen from her arm, a turn at a time.' },
          { text: 'Names come up through the skin underneath, faint as bruises. Strangers’. She doesn’t read them.' },
          { who: 'SERA', text: 'Does it hurt?', shot: { left: 'sera', right: 'odalys' } },
          { wait: 1.4 },
          { who: 'ODALYS', text: 'Only when I look.', shot: { left: 'sera', right: 'odalys', exprR: 'sad' } },
          { who: 'ODALYS', text: 'Hold this end. No. Tighter. There.', shot: { left: 'sera', right: 'odalys' } },
          { text: 'Sera holds the end while she winds it back, the same way, every turn, until the names are under the linen again.' },
          { who: 'ODALYS', text: 'Fine. Thanks.', shot: { left: 'sera', right: 'odalys' } },
        ]
      : [
          { quiet: true },
          { text: 'They make camp where the last of the standing stones come down to the river, out of the wind, by a Waystone with an ash-name on it. The others are asleep. Ilm sits nearest the fire, holding his hands to it.' },
          { who: 'SERA', text: 'Are you cold?', shot: { left: 'sera', right: 'ilm' } },
          { who: 'ILM', text: 'No. I never am. I… like to see them warm.', shot: { left: 'sera', right: 'ilm' } },
          { wait: 1.6 },
          { text: 'There is frost on the stones where he sits, as there always is. The fire doesn’t touch it. He holds his hands there all the same, till the embers go.' },
        ],
  };
}

/** After Chapter 10, on the pans at night: Bryn salts the stew. Feeling: home. */
export function nightStew(company: HeroKey[]): SceneSpec {
  const sleeping = company.filter((k) => k !== 'bryn' && k !== 'linnet');
  return {
    street: 'pans',
    light: 'night',
    x: 132,
    facing: -1,
    party: ['bryn', 'linnet'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_bryn',
    figures: camp(132, sleeping, 2),
    lines: [
      { quiet: true },
      { text: 'They eat on the pans by the Waystone at the head of the jetty, the water on every pan black and full of stars. Bryn has made the stew, and is salting it, which takes a while.' },
      { who: 'BRYN', text: 'Pinch. Pinch. And one for the pot.', shot: { left: 'bryn', right: 'linnet' } },
      { who: 'LINNET', text: 'Is that a recipe or a superstition?', shot: { left: 'bryn', right: 'linnet' } },
      { who: 'BRYN', text: 'Yes.', shot: { left: 'bryn', right: 'linnet' } },
      { wait: 1.6 },
      { text: 'She tastes it, and adds one more, and puts the lid back on.' },
      { who: 'BRYN', text: 'Now it’s right.', shot: { left: 'bryn', exprL: 'smile', right: 'sera' } },
    ],
  };
}

/** After Chapter 11, in the rows at night: Wren talks to her glass. Feeling: tenderness. */
export function nightGlass(company: HeroKey[], kept: boolean): SceneSpec {
  const sleeping = company.filter((k) => k !== 'wren');
  return {
    street: 'orchard',
    flags: [kept ? 'grove:kept' : 'grove:let'],
    light: 'night',
    x: 120,
    facing: -1,
    party: ['wren'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_wren',
    figures: camp(120, sleeping),
    lines: [
      { quiet: true },
      { text: 'They sleep in the rows, by a Waystone the gardeners keep lit. Wren sits up with her back to a tree that isn’t anyone, and talks to her hands.' },
      { who: 'WREN', text: kept ? 'You’ve come up an inch, left. Right, you’re sulking.' : 'You gave an inch back, left. Right, you’re sulking.', shot: { left: 'sera', right: 'wren' } },
      { who: 'SERA', text: 'Do they answer?', shot: { left: 'sera', right: 'wren' } },
      { who: 'WREN', text: 'No. That’s how I know they’re mine.', shot: { left: 'sera', right: 'wren', exprR: 'smile' } },
      { wait: 1.6 },
      { text: 'She holds them up and looks at the fire through them, and it comes out violet.' },
    ],
  };
}

/** After Chapter 12, below Quire: Linnet counts again, without her ring. Feeling: steadiness. */
export function nightTallies(company: HeroKey[]): SceneSpec {
  const sleeping = company.filter((k) => k !== 'linnet');
  const n = company.length + 1;
  const words = ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'][n] ?? String(n);
  return {
    street: 'canal',
    light: 'night',
    x: 60,
    facing: -1,
    party: ['linnet'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_linnet',
    figures: camp(60, sleeping),
    lines: [
      { quiet: true },
      { text: 'They tie up below the last of the glass, by a Waystone the boatmen keep. Everyone is asleep but Linnet, and Sera, who is still a little see-through and can’t.' },
      { who: 'LINNET', text: `${words} of us. One lamp. No ring.`, shot: { left: 'sera', right: 'linnet' } },
      { wait: 1.4 },
      { who: 'LINNET', text: 'If I count it, it’s still there when I look up.', shot: { left: 'sera', right: 'linnet' } },
      { who: 'SERA', text: 'Is it?', shot: { left: 'sera', right: 'linnet' } },
      { who: 'LINNET', text: '(Yes.) (Mostly.)', shot: { left: 'sera', right: 'linnet', exprR: 'smile' } },
      { text: 'She rubs the pale band on her finger where the ring was, and writes the tally down anyway, small, in the margin.' },
    ],
  };
}

/** After Chapter 13, in the bell towns at night: Tollen rings, very softly, so as not to wake anyone. Feeling: peace. */
export function nightBell(company: HeroKey[]): SceneSpec {
  const sleeping = company.filter((k) => k !== 'tollen');
  return {
    street: 'belltown',
    light: 'night',
    x: 140,
    facing: -1,
    party: ['tollen'],
    title: 'A NIGHT AT THE WAYSTONE',
    music: 'night_tollen',
    figures: camp(140, sleeping),
    lines: [
      { quiet: true },
      { text: 'They sleep by the Waystone at the foot of the bell towns. Every tower is still. Everyone has their wax in but Sera, who wanted to hear the quiet.' },
      { wait: 1.6 },
      { text: 'In the middle of the night Tollen rings. Not his name. Something very soft, so as not to wake anyone.' },
      { who: 'SERA', text: 'What is it?', shot: { left: 'sera', right: 'tollen' } },
      { who: 'TOLLEN', text: 'The hours. I keep them. I don’t sleep.', shot: { left: 'sera', right: 'tollen' } },
      { wait: 1.6 },
      { text: 'He rings three, very quietly, and the fire settles, and it is three.' },
    ],
  };
}

// ------------------------------------------------------------------ The Last Hour (side story)

/**
 * The Last Hour, I: the drowned Clock Tower, its top five floors standing out of the sea. The company winds the
 * clock all the way round, and it runs back to the hour Vell fell. Feeling: patience, then held breath.
 */
export function lastHourClimb(party: HeroKey[]): SceneSpec {
  const has = (k: HeroKey): boolean => party.includes(k);
  return {
    street: 'tower',
    light: 'night',
    x: 150,
    party,
    title: 'THE LAST HOUR · THE CLOCK TOWER',
    music: null,
    lines: [
      { quiet: true },
      { text: `The Clock Tower stands up out of the sea to its fifth floor. Pell brings the Quiet in under the louvres, and ${party.length ? 'the company' : 'Sera'} climbs in over the sill.` },
      { text: 'The great wheels are still. Nobody has wound them since the water. The hands stand where they stopped: at the hour Vell went under.' },
      ...(has('linnet') ? [{ who: 'LINNET', text: 'Two hundred and eleven stairs, last time. (A hundred and forty are under water now.) (I’m not counting those.)', shot: { left: 'sera' as const, right: 'linnet' as const } }] : []),
      { who: 'SERA', text: party.length ? 'Last time we made it go. This time we wind it all the way round.' : 'Last time there were four of us, and we made it go. This time it goes all the way round.', shot: { left: 'sera' } },
      ...(has('bryn') ? [{ who: 'BRYN', text: 'All the way round to what?', shot: { left: 'sera' as const, right: 'bryn' as const } }] : []),
      { wait: 1.2 },
      { do: () => audio.scene('wound'), text: party.length ? 'They wind it together. It takes the whole night, a turn of the great key each, and a rest, and another.' : 'She winds it alone. It takes the whole night: a turn of the great key, and a rest, and another.' },
      { do: () => audio.scene('wound', 1), text: 'At the last turn the escapement lets go. The hands move.' },
      { wait: 1.6 },
      { text: 'Not forward.' },
      { quiet: false },
    ],
  };
}

/** The Last Hour, II: what the clock runs back to. The Court at dusk on the night of the Reading, from the doors. */
export function lastHourVision(): SceneSpec {
  return {
    street: 'court',
    light: 'dusk',
    x: 46,
    party: [],
    title: 'THE HOUR VELL FELL',
    music: 'reading',
    // Heard as the clock heard it: from outside, and from under the water it comes up out of.
    room: 'underwater',
    lines: [
      { quiet: true },
      { text: 'The hour comes up out of the water the way it went down. The Court of Names at dusk, the evening of the Reading, with every family’s lamp lit on its walls.' },
      { text: 'This time Sera is not at the altar. She is in the great doors, looking in, the way the clock saw it from across the square.' },
      { text: 'There she is at the foot of the altar, the Lamplighters’ girl. Dace in his good collar. Aubel with the new lamp in her hands.' },
      { wait: 1.8 },
      { text: 'At the lectern a woman in a veil lifts the Reading to begin it.' },
      { text: 'Before the first name, before she turns it backwards, her lips move once, with no sound.', shot: { right: 'vespera' } },
      { wait: 2.2 },
      { text: 'Mother.', shot: { right: 'vespera' } },
      { wait: 1.6 },
      { text: 'Then the first name goes out of the first lamp, and the hour is over.' },
      { quiet: false },
    ],
  };
}

/** The Last Hour, III: back in the loft. The Hour-Keeper's chime comes away in Sera's hand. Feeling: something given. */
export function lastHourChime(party: HeroKey[]): SceneSpec {
  const has = (k: HeroKey): boolean => party.includes(k);
  return {
    street: 'tower',
    light: 'dawn',
    x: 250,
    party,
    title: 'THE LAST HOUR · THE BELL LOFT',
    music: null,
    runs: true,
    lines: [
      { quiet: true },
      { do: () => audio.scene('wound', 2), text: 'The hands come back round to now, and stop where they should. The tower ticks. Under the sea, the wheels below go on turning in the water.' },
      { who: 'SERA', text: 'She said goodbye to someone. Before she started.', shot: { left: 'sera', exprL: 'sad' } },
      ...(has('odalys') ? [{ who: 'ODALYS', text: 'Everyone does, at a pyre. Even the ones who light it.', shot: { left: 'sera' as const, right: 'odalys' as const } }] : has('linnet') ? [{ who: 'LINNET', text: 'Nobody wrote that down. (I’m writing it down.)', shot: { left: 'sera' as const, right: 'linnet' as const } }] : []),
      { wait: 1.4 },
      { do: () => audio.scene('wound', 3), text: 'Where the Hour-Keeper was welded to the great bell, its chime still hangs by one rivet. It comes away in Sera’s hand, warm, and rings once, very quietly, at the right time.' },
      { text: 'The Hour: strike it in a fight and the clock comes when it is called.' },
      { quiet: false },
    ],
  };
}

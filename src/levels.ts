import { HEROES, HeroKey, Skill, Stats } from './data';
import { KIN } from './kin';
import { BOSSES } from './bosses';

/**
 * Levels: what the company becomes by fighting. Built on what works in long, mechanic-heavy RPGs:
 *
 * - Whoever stood in the light learns from the fight; whoever waited in reserve does not. A little
 *   grinding is part of it: a hero left on the bench falls behind and has to be brought along.
 * - Experience follows the gap between a hero and what they fought (as in the Trails games), gently:
 *   a fight above you pays up to half again, one far below you still pays a quarter.
 * - Growth is fixed, never rolled: a hero at a level is always the same hero, with growth shaped by
 *   who they are (Sera and Bryn gain health and force fastest; Linnet, Odalys and Ilm mana and
 *   magic; Ilm's health never grows, because he is losing his words).
 * - The world does not level with you. Every country keeps its own danger, shown on the road, as
 *   Octopath Traveler shows a danger level, and the road asks before a country far above you.
 * - Levels add new things to do, not only bigger numbers: a new skill every several levels, all the
 *   way up. Shops sell spells that no level ever teaches.
 * - A long game wants a long climb: the cap is 99, the story's own fights end at 34, and the rest is for
 *   the outer waters (waters.ts) and the thing under the Ink Sea.
 */

export const LEVEL_CAP = 99;

/** Experience from one level to the next. */
export function xpToNext(lv: number): number {
  return Math.round(16 * Math.pow(lv, 1.55));
}

/** How much stronger than their Act I selves the heroes are at a level (1 is Act I's strength). */
const ANCHORS: Array<[number, number]> = [
  [1, 0.94],
  [3, 1],
  [8, 1.12],
  [20, 1.5],
  [40, 2.2],
  [60, 2.9],
  [80, 3.5],
  [99, 4],
];

export function strengthAt(lv: number): number {
  const l = Math.max(1, Math.min(LEVEL_CAP, lv));
  for (let i = 1; i < ANCHORS.length; i++) {
    const [l0, k0] = ANCHORS[i - 1];
    const [l1, k1] = ANCHORS[i];
    if (l <= l1) return k0 + ((k1 - k0) * (l - l0)) / (l1 - l0);
  }
  return ANCHORS[ANCHORS.length - 1][1];
}

/** The level a company should be by each act, for rehearsals and the balance bench. */
export const ACT_LEVEL = [1, 4, 20, 40, 60];

/** Who each hero becomes: how much of each stat their growth goes into (1 is the common rate). */
const GROWTH: Record<HeroKey, Partial<Record<keyof Stats, number>>> = {
  sera: { hp: 1.1, mp: 0.8, atk: 1.15, def: 1, mag: 0.8, res: 1, spd: 1 },
  bryn: { hp: 1.2, mp: 0.6, atk: 1.1, def: 1.15, mag: 0.6, res: 0.95, spd: 0.9 },
  linnet: { hp: 0.9, mp: 1.35, atk: 0.8, def: 0.9, mag: 1.15, res: 1.1, spd: 1.05 },
  odalys: { hp: 0.9, mp: 1.2, atk: 0.9, def: 0.9, mag: 1.2, res: 0.95, spd: 1.05 },
  // Wren: even-handed, a little more mind than arm; the glass costs her nothing in a fight, only outside one.
  wren: { hp: 0.95, mp: 1.1, atk: 1.0, def: 1.0, mag: 1.1, res: 1.05, spd: 1.0 },
  tollen: { hp: 1.2, mp: 0.8, atk: 1.05, def: 1.2, mag: 0.8, res: 1.0, spd: 0.8 },
  // Ilm is losing his words: his mana grows, his health never does.
  ilm: { hp: 0, mp: 1.5, atk: 0.75, def: 1.0, mag: 1.3, res: 1.35, spd: 0.95 },
};

/** A hero's own stats at a level, before what they wear and carry. */
export function grownStats(key: HeroKey, lv: number): Stats {
  const base = HEROES.find((h) => h.id === key)!.stats;
  const k = strengthAt(lv);
  const w = GROWTH[key];
  const soft = (v: number, s: keyof Stats): number => Math.round(v * (1 + (k - 1) * 0.4 * (w[s] ?? 1)));
  return {
    hp: Math.round(base.hp * (1 + (k - 1) * (w.hp ?? 1))),
    mp: Math.round(base.mp * (1 + (k - 1) * 0.55 * (w.mp ?? 1))),
    atk: soft(base.atk, 'atk'),
    def: soft(base.def, 'def'),
    mag: soft(base.mag, 'mag'),
    res: soft(base.res, 'res'),
    spd: Math.round(base.spd * (1 + (k - 1) * 0.12 * (w.spd ?? 1))),
    lck: Math.round(base.lck * (1 + (k - 1) * 0.2)),
  };
}

// ------------------------------------------------------------------ what each hero learns

type Kind = Skill['kind'];
const sk = (id: string, name: string, kind: Kind, element: Skill['element'], target: Skill['target'], power: number, cost: number, fx: string, desc: string, status?: Skill['status'], turns?: number): Skill => ({
  id,
  name,
  kind,
  element,
  target,
  power,
  cost,
  fx,
  desc,
  ...(status ? { status, turns } : {}),
});

/** The skills each hero learns, and when: one every several levels, all the way up. */
export const LEARN: Record<HeroKey, Array<[number, Skill]>> = {
  sera: [
    [6, sk('lanternSweep', 'Lantern Sweep', 'phys', 'radiant', 'foes', 6, 12, 'lumen', 'The lantern swung in a wide arc: radiant, physical, every foe.')],
    [13, sk('kindle', 'Kindle', 'heal', 'radiant', 'ally', 30, 9, 'glintward', 'A little of the lamp’s warmth, kept going. Heals, then Regen 3.', 'regen', 3)],
    [21, sk('beacon', 'Beacon', 'buff', 'radiant', 'allies', 0, 16, 'haste', 'She lifts the lantern high and they find each other by it. Haste 3, everyone.', 'haste', 3)],
    [29, sk('lumenArc', 'Lumen Arc', 'phys', 'radiant', 'foe', 30, 14, 'lumen', 'The Lance, drawn round in a full circle first. Radiant.')],
    [34, sk('radiance', 'Radiance', 'mag', 'radiant', 'foes', 20, 26, 'lumen', 'The lantern opened all the way, the light it keeps let out at once. Radiant, every foe. Below the world, it lights the walls.')],
    [38, sk('duskLight', 'Last Light of Dusk', 'mag', 'radiant', 'foes', 16, 22, 'lumen', 'The colour Vell was the evening before. Radiant, every foe.')],
    [48, sk('relight', 'Relight', 'heal', 'radiant', 'allies', 30, 24, 'glintward', 'Every lamp in the company lit again from hers. Heals everyone.')],
    [60, sk('rowLamp', 'Lamp of the Row', 'phys', 'radiant', 'foe', 48, 22, 'lumen', 'Lampwrights’ Row, all of it, in one blow. Radiant.')],
    [74, sk('everyWindow', 'Every Window Lit', 'mag', 'radiant', 'foes', 26, 34, 'lumen', 'The city as it was, for one moment, on every foe at once.')],
  ],
  bryn: [
    [7, sk('breakwater', 'Breakwater', 'phys', 'frost', 'foe', 24, 9, 'brineHook', 'All her weight behind the hook, like a sea wall. Frost, physical.')],
    [14, sk('brineWall', 'Brine Wall', 'buff', 'frost', 'allies', 0, 14, 'wardAll', 'A wall of salt water stood up between them and it. Ward 3, everyone.', 'ward', 3)],
    [22, sk('undertow', 'Undertow', 'phys', 'frost', 'foes', 10, 15, 'hookSweep', 'The hook swept low through the water. Frost, then Slow 2, every foe.', 'slow', 2)],
    [31, sk('saltWound', 'Salt the Wound', 'phys', 'none', 'foe', 30, 12, 'saltLine', 'A handful of salt where it hurts. Then Burn 2.', 'burn', 2)],
    [41, sk('anchorChain', 'Anchor Chain', 'phys', 'frost', 'foe', 40, 18, 'brineHook', 'The barge’s anchor, on the end of her arm. Frost, then Slow 2.', 'slow', 2)],
    [52, sk('keel', 'Keeps Her Keel', 'heal', 'frost', 'self', 60, 12, 'saltLine', 'She sets her feet the way she did on the barge, and stays up. Heals herself, then Ward 2.', 'ward', 2)],
    [64, sk('springTide', 'Spring Tide', 'phys', 'frost', 'foes', 24, 24, 'hookSweep', 'The highest water of the year, brought in on purpose. Frost, every foe.')],
    [78, sk('wholeSea', 'The Whole Sea', 'phys', 'frost', 'foe', 70, 30, 'brineHook', 'Everything Saltmere ever kept from the water, let go at once.')],
  ],
  linnet: [
    [5, sk('fairCopy', 'Fair Copy', 'heal', 'none', 'ally', 34, 7, 'glintward', 'She writes an ally out again, clean. Heals.')],
    [12, sk('footnote', 'Footnote', 'mag', 'none', 'foe', 22, 9, 'ledgerLine', 'Small print under a foe, dragging at it. Then Slow 2.', 'slow', 2)],
    [20, sk('redact', 'Redact', 'status', 'umbral', 'foes', 0, 14, 'blot', 'A black bar across every mouth. Silence 2, every foe.', 'silence', 2)],
    [28, sk('secondDraft', 'Second Draft', 'heal', 'none', 'allies', 28, 18, 'glintward', 'The whole company written out again, a little better. Heals everyone.')],
    [37, sk('underline', 'Underline Twice', 'mag', 'none', 'foe', 40, 14, 'ledgerLine', 'She underlines a foe twice, hard enough to tear the page.')],
    [47, sk('index', 'Index', 'status', 'none', 'foes', 0, 16, 'ledgerLine', 'Every foe filed and cross-referenced, and slowed by it. Slow 3, every foe.', 'slow', 3)],
    [58, sk('cleanHand', 'A Clean Hand', 'heal', 'none', 'ally', 80, 18, 'glintward', 'A fair copy in her best hand. Heals, then Regen 3.', 'regen', 3)],
    [72, sk('wholeRegister', 'The Whole Register', 'mag', 'none', 'foes', 30, 30, 'ledgerLine', 'Every page of Quire’s register, read aloud at once. Every foe.')],
  ],
  odalys: [
    [9, sk('pyre', 'Pyre', 'mag', 'ember', 'foe', 21, 11, 'cinderLance', 'A pyre built round one foe. Ember, then Burn 2.', 'burn', 2)],
    [16, sk('ashVeil', 'Ash Veil', 'buff', 'ember', 'ally', 0, 8, 'ward', 'Ash in the air between an ally and the blow. Ward 3.', 'ward', 3)],
    [24, sk('kilnBreath', 'Kiln Breath', 'mag', 'ember', 'foes', 14, 18, 'emberNova', 'The Great Kiln’s breath, on every foe. Ember, then Burn 2.', 'burn', 2)],
    [33, sk('quickening', 'Quickening', 'buff', 'ember', 'allies', 0, 18, 'haste', 'Embers under everyone’s feet. Haste 3, everyone.', 'haste', 3)],
    [43, sk('brand', 'Brand', 'mag', 'ember', 'foe', 42, 16, 'cinderLance', 'The mark the Ashbinders put on what they keep. Ember.')],
    [54, sk('bankedFire', 'Banked Fire', 'buff', 'ember', 'allies', 0, 20, 'wardAll', 'A fire banked to last the night, for everyone. Regen 3, everyone.', 'regen', 3)],
    [66, sk('downsAlight', 'The Downs Alight', 'mag', 'ember', 'foes', 28, 30, 'emberNova', 'The whole moor, the night of the raid. Ember, then Burn 2, every foe.', 'burn', 2)],
    [80, sk('ownName', 'Her Own Name in Ash', 'mag', 'ember', 'foe', 75, 32, 'cinderLance', 'The name she would not burn, burned at last, on purpose. Ember.')],
  ],
  ilm: [
    [10, sk('thunderhead', 'Thunderhead', 'mag', 'storm', 'foe', 23, 13, 'stormfall', 'A whole storm, said as one word. Storm.')],
    [17, sk('becalm', 'Becalm', 'status', 'storm', 'foes', 0, 12, 'hush', 'The air goes still around every foe. Slow 2, every foe.', 'slow', 2)],
    [25, sk('gale', 'Gale', 'mag', 'storm', 'foes', 16, 18, 'stormfall', 'Wind off the Bellwold, every foe. Storm.')],
    [34, sk('oldRain', 'The Old Word for Rain', 'heal', 'storm', 'allies', 26, 20, 'glintward', 'He finds the word, and the rain is kind. Heals everyone, then Regen 3.', 'regen', 3)],
    [44, sk('readAloud', 'Lightning, Read Aloud', 'mag', 'storm', 'foe', 46, 18, 'stormfall', 'He reads the lightning off the page, word for word. Storm.')],
    [55, sk('eyeOfIt', 'The Eye of It', 'buff', 'storm', 'allies', 0, 18, 'wardAll', 'He stands them in the quiet middle of the storm. Ward 3, everyone.', 'ward', 3)],
    [62, sk('lastThunder', 'Last Thunder', 'mag', 'storm', 'foes', 34, 34, 'stormfall', 'The last of his words for weather. Storm, every foe.')],
  ],
  // Wren joins at the Orchard (Chapter 11), at the company's level: what she knows comes after.
  wren: [
    [16, sk('graft', 'Graft', 'buff', 'verdant', 'ally', 0, 8, 'wardAll', 'A wound bound shut with a sliver of living glass. Ward 3.', 'ward', 3)],
    [21, sk('listen', 'Listen', 'status', 'verdant', 'foes', 0, 12, 'hush', 'She hears what the dead in them want, and so do they, and stop. Slow 2, every foe.', 'slow', 2)],
    [27, sk('prism', 'Prism', 'mag', 'radiant', 'foe', 30, 14, 'lumen', 'The orchard’s light, gathered through her glass and let go in one line. Radiant.')],
    [35, sk('motherPane', 'The Mother Pane', 'heal', 'verdant', 'allies', 30, 22, 'glintward', 'The oldest tree’s light, held over everyone. Heals everyone, then Regen 2.', 'regen', 2)],
    [44, sk('shatter', 'Shatter', 'phys', 'radiant', 'foes', 22, 20, 'strike', 'She lets her own glass ring against the hook until something breaks. Radiant, physical, every foe.')],
    [55, sk('oldestGrove', 'The Oldest Grove', 'mag', 'verdant', 'foes', 32, 28, 'emberNova', 'Every voice in the grove at once, saying please. Verdant, every foe.')],
    [68, sk('toTheShoulder', 'Glass to the Shoulder', 'phys', 'radiant', 'foe', 80, 26, 'strike', 'What it costs her, spent all at once. Radiant, physical.')],
    [82, sk('ysolde', 'What Ysolde Sang', 'heal', 'verdant', 'allies', 60, 34, 'glintward', 'Her mother’s evening song, the one the tree still hums. Heals everyone, then Regen 3.', 'regen', 3)],
  ],
  tollen: [
    [20, sk('peal', 'Peal', 'phys', 'storm', 'foes', 10, 10, 'strike', 'Every bell he ever rang, at once, out of one mouth. Storm, physical, every foe.')],
    [26, sk('muffle', 'Muffle', 'status', 'none', 'foe', 0, 8, 'hush', 'One flat note laid over a foe’s voice until it goes dull. Silence 2. The Choir is immune.', 'silence', 2)],
    [32, sk('undertone', 'The Tenor', 'buff', 'storm', 'allies', 0, 14, 'haste', 'The heaviest bell, the one you feel in your feet and walk in time to. Haste 2, everyone.', 'haste', 2)],
    [40, sk('noonBell', 'The Noon Bell', 'phys', 'storm', 'foes', 22, 20, 'strike', 'Brother Harl’s bell, the one he asked to be let off. Storm, physical, every foe.')],
    [50, sk('carillon', 'Carillon', 'phys', 'storm', 'foe', 46, 16, 'strike', 'Struck once for every name in his town. Storm, physical.')],
    [62, sk('everyHour', 'Every Hour', 'heal', 'radiant', 'allies', 24, 22, 'wardAll', 'He keeps the hours over them. Heals everyone, then Ward 3.', 'ward', 3)],
    [75, sk('rungHome', 'Rung Home', 'heal', 'radiant', 'allies', 64, 26, 'glintward', 'The bell at dusk that called everyone in off the hills. Heals everyone.')],
    [88, sk('lastToll', 'Full Circle', 'phys', 'storm', 'foes', 60, 32, 'strike', 'Rung full circle, the way the old ringers did it. Storm, physical, every foe.')],
  ],
};

// ------------------------------------------------------------------ spells for sale

/** A spell no level teaches: sold as a tome, learned by one hero who can read it. */
export interface Tome {
  id: string;
  price: number;
  /** Who can learn it. */
  who: HeroKey[];
  /** Who sells it: Nan Tolly in Vell, Tamsin Quill on the road. */
  keeper: 'nan' | 'tamsin' | 'found';
  /** A story flag it waits for before it is put out. */
  after?: string;
  skill: Skill;
}

export const TOMES: Tome[] = [
  { id: 't_trim', price: 180, keeper: 'nan', who: ['sera', 'linnet', 'odalys'], skill: sk('wickTrim', 'Trimmed Wick', 'buff', 'radiant', 'ally', 0, 6, 'glintward', 'The Lamplighters’ first lesson: a trimmed wick burns longer. Regen 3.', 'regen', 3) },
  { id: 't_lampblack', price: 220, keeper: 'nan', who: ['linnet', 'ilm', 'odalys'], skill: sk('lampblack', 'Lamp-black', 'mag', 'umbral', 'foe', 14, 6, 'blot', 'Soot off a dead lamp, thrown in the eyes. Then Slow 1.', 'slow', 1) },
  { id: 't_round', price: 320, keeper: 'nan', who: ['sera', 'bryn'], skill: sk('lampRound', 'The Lamplighters’ Round', 'heal', 'radiant', 'allies', 18, 14, 'glintward', 'The round the order walks at dusk, lamp to lamp. Heals everyone a little.') },
  { id: 't_courage', price: 300, keeper: 'tamsin', who: ['sera', 'bryn', 'linnet', 'odalys', 'ilm'], skill: sk('borrowed', 'Borrowed Courage', 'buff', 'none', 'self', 0, 6, 'haste', 'Someone’s nerve, sold in a jar to be rid of it. Haste 3, yourself.', 'haste', 3) },
  { id: 't_lullaby', price: 420, keeper: 'tamsin', who: ['linnet', 'ilm', 'odalys'], skill: sk('lullaby', 'A Stranger’s Lullaby', 'status', 'none', 'foes', 0, 14, 'hush', 'A mother’s lullaby, sold the winter it stopped being needed. Slow 3, every foe.', 'slow', 3) },
  { id: 't_bellhush', price: 480, keeper: 'tamsin', who: ['sera', 'bryn', 'linnet', 'odalys', 'ilm'], skill: sk('bellHush', 'A Laid Hand', 'status', 'umbral', 'foe', 0, 9, 'hush', 'A hand laid flat on someone, the way you still a child in the night. Silence 3.', 'silence', 3) },
  { id: 't_saltash', price: 520, keeper: 'tamsin', who: ['bryn', 'odalys'], skill: sk('saltAsh', 'Salt-and-Ash', 'phys', 'ember', 'foe', 26, 12, 'cinderLance', 'Two ways of keeping, thrown together. Ember, then Burn 2.', 'burn', 2) },
  { id: 't_fare', price: 560, keeper: 'tamsin', who: ['sera', 'bryn'], skill: sk('ferryFare', 'The Ferryman’s Fare', 'heal', 'none', 'ally', 60, 10, 'glintward', 'Paid in kind: a little of someone’s strength, given back. Heals.') },
  { id: 't_glassrain', price: 600, keeper: 'tamsin', who: ['linnet', 'ilm'], skill: sk('glassRain', 'Glass Rain', 'mag', 'radiant', 'foes', 12, 16, 'lumen', 'Petals off the Orchard, falling edge first. Radiant, every foe.') },
  { id: 't_weirsong', price: 700, keeper: 'tamsin', who: ['ilm', 'odalys'], skill: sk('weirSong', 'Weir-song', 'mag', 'frost', 'foes', 14, 18, 'brineHook', 'What the eel-catchers sing to bring the water up. Frost, then Slow 1, every foe.', 'slow', 1) },
  { id: 't_glaze', price: 760, keeper: 'tamsin', who: ['sera', 'bryn'], skill: sk('kilnGlaze', 'Fired Glaze', 'buff', 'ember', 'allies', 0, 16, 'wardAll', 'The glaze the Kiln puts on its tablets so they never crack. Ward 2, everyone.', 'ward', 2) },
  { id: 't_radiance', price: 2400, keeper: 'tamsin', who: ['sera', 'ilm'], skill: sk('radiance', 'Radiance', 'mag', 'radiant', 'foes', 20, 26, 'lumen', 'A lamplighter’s last spell, written down by one who never had a lantern. Radiant, every foe. Below the world, it lights the walls.') },
  // Tamsin's rare stock, put out when her ledger is closed (the side story Tamsin's Ledger).
  { id: 't_lullabyname', price: 1400, keeper: 'tamsin', after: 'tamsin:done', who: ['linnet', 'ilm', 'wren', 'odalys'], skill: sk('lullabyName', 'A Lullaby Name', 'heal', 'radiant', 'allies', 24, 20, 'glintward', 'A grandmother’s lullaby name, lightly used. Takes the edge off a bad night. Heals everyone, then Regen 3.', 'regen', 3) },
  // Given, not sold: Odalys comes back from the Kiln Island with it (Chapter 16).
  { id: 't_lastrite', price: 0, keeper: 'found', who: ['odalys'], skill: sk('lastRite', 'Last Rite', 'heal', 'ember', 'ally', 30, 22, 'ward', 'A fire that keeps a name only if its owner asks. Raises a fallen friend at half, and gives back what was unmade of them.') },
  // Given, not sold: the Book of Returned Names, a page for every foe given its own name back (main.ts bookSync).
  { id: 't_givenback', price: 0, keeper: 'found', who: ['sera'], skill: sk('givenBack', 'Given Back', 'heal', 'radiant', 'allies', 26, 16, 'glintward', 'Ten names said back to the ones they belonged to, and each one left something behind. Heals everyone, then Regen 2.', 'regen', 2) },
  { id: 't_remembered', price: 0, keeper: 'found', who: ['sera'], skill: sk('remembered', 'Remembered', 'mag', 'radiant', 'foes', 30, 22, 'lumen', 'Eighteen names, every one of them come out of the dark to hear itself said. Radiant, every foe.') },
  { id: 't_firstlight', price: 0, keeper: 'found', who: ['sera'], skill: sk('firstLight', 'First Light', 'mag', 'radiant', 'foes', 58, 38, 'lumen', 'The whole book read aloud at once, the way the first lamp in Vell was lit off nothing. Radiant, every foe.') },
  // Given, not sold: the Hour-Keeper's chime, from the drowned Clock Tower (the side story The Last Hour).
  { id: 't_hour', price: 0, keeper: 'found', who: ['sera'], skill: sk('theHour', 'The Hour', 'phys', 'storm', 'foes', 34, 28, 'strike', 'Sera strikes the Hour-Keeper’s chime and the clock comes when it is called: the hour falls on every foe at once. Storm, physical, then Slow 1.', 'slow', 1) },
  // Found, not sold: an Old Place's (oldplaces.ts).
  { id: 't_scatter', price: 0, keeper: 'found', who: ['odalys', 'ilm', 'linnet'], skill: sk('scattering', 'The Scattering', 'mag', 'storm', 'foes', 16, 18, 'blot', 'What the Downs did before the Ashbinders: the ash given to the wind from the ring on the hill. Storm, every foe, then Slow 1.', 'slow', 1) },
  // Found in the Unsung Water (waters.ts).
  { id: 't_cradle', price: 0, keeper: 'found', who: ['linnet', 'wren', 'odalys', 'sera'], skill: sk('cradleSong', 'What the Cradle Was Called', 'heal', 'none', 'allies', 66, 28, 'glintward', 'Five notes made for one person, before there were names, sung to whoever is here. Heals everyone, then Ward 2.', 'ward', 2) },
  { id: 't_griefjar', price: 1200, keeper: 'tamsin', who: ['linnet'], skill: sk('griefJar', 'A Jar of Grief', 'mag', 'umbral', 'foe', 48, 20, 'blot', 'A name someone sold to stop hurting. Opening it at something is a way of letting it go. Umbral.') },
];

/** The tomes a hero has learned from, as skills, in the order learned. */
export function tomeSkills(ids: string[]): Skill[] {
  return ids.map((id) => TOMES.find((t) => t.id === id)?.skill).filter((s): s is Skill => !!s);
}

/** A hero's skills at a level: their own, then what levels taught them, in the order they came. */
export function skillsAt(key: HeroKey, lv: number): Skill[] {
  const own = HEROES.find((h) => h.id === key)!.skills;
  return [...own, ...LEARN[key].filter(([at]) => lv >= at).map(([, s]) => s)];
}

// ------------------------------------------------------------------ what foes are worth

/** The level things are, by how hard their country is (a creature's tier). */
export const TIER_LEVEL = [0, 3, 18, 38, 57];

/**
 * The level each country of Act II stands at, set by when the story brings the company there, so a
 * player who doesn't grind meets each one near their own level and reaches about 20 by the Bell
 * (docs/ROADMAP.md, Balance). Creatures fight at their country's level: the same Reed-wraith is
 * gentler at the Reedways than in the river country. Countries not listed keep their creatures' tier.
 * The world still doesn't level with the company; each country keeps its own danger.
 */
export const REGION_LEVEL: Record<string, number> = { reedways: 7, wilds: 9, downs: 10, saltmere: 13, orchard: 15, quire: 17, bellwold: 19 };

/** The Act II bosses, by the chapter they stand in: Hesk at the Great Kiln (Ch 9), the Censor in the Stacks (Ch 12), the Concordance at the Bell (Ch 14). */
export const BOSS_AT: Record<string, number> = { hesk: 11, censor: 18, concordance: 21, firstname: 90 };

/** How much a creature's strength moves when it stands at a level other than its tier's: as much as a hero's would. */
export function levelScale(fromLv: number, toLv: number): number {
  return strengthAt(toLv) / strengthAt(fromLv);
}
export const BOSS_LEVEL = [0, 5, 22, 42, 62];

/**
 * Act III is sailed in any order, so its islands can't stand at fixed levels the way Act II's countries do.
 * What Sera lands on stands at a level set by how many islands she has already been to: the sea gets worse the
 * longer it lies there. It still doesn't level with the company (two levels an island; a company that is behind
 * has the Old Places).
 */
export function seaLevel(done: number): number {
  return 22 + 2 * Math.max(0, done);
}
const DRAWN_LEVEL: Record<string, number> = { sentry: 2, wickman: 3, echo: 4, warden: 5, pruner: 15, vespera1: 6, vespera2: 64 };

export function foeLevel(id: string, at?: number): number {
  if (KIN[id]) return at ?? TIER_LEVEL[KIN[id].tier];
  // A boss of the sea is fought at the sea's level (game.ts bossAt), and is worth that.
  if (BOSSES[id]) return at ?? BOSS_AT[id] ?? BOSS_LEVEL[BOSSES[id].actNo];
  // A drawn foe met in a later country is scaled up to it (foeAt), and is worth what it was fought as.
  const drawn = DRAWN_LEVEL[id] ?? 1;
  return at && at > drawn ? at : drawn;
}

const isBoss = (id: string): boolean => !!BOSSES[id] || ['warden', 'pruner', 'vespera1', 'vespera2'].includes(id);

/** What one foe is worth to a hero of its own level: a creature about an eighth of a level, a boss most of one. */
export function foeXp(id: string, at?: number): number {
  const lv = foeLevel(id, at);
  return Math.round(xpToNext(lv) * (isBoss(id) ? 0.8 : 0.12));
}

/** The gap, gently: a fight above you pays a tenth more a level (up to half again); one below pays less, never under a quarter. */
export function gapMult(foeLv: number, heroLv: number): number {
  const g = foeLv - heroLv;
  if (g >= 0) return Math.min(1.5, 1 + 0.1 * g);
  return Math.max(0.25, 1 + 0.08 * g);
}

export interface Growth {
  key: HeroKey;
  gained: number;
  from: number;
  to: number;
  learned: string[];
}

/**
 * Experience for a won fight, to each hero who stood in the light during it; the ones who waited in
 * reserve the whole fight get nothing. Returns what each gained and became, the waiting included (at 0).
 */
export function award(levels: Record<HeroKey, { lv: number; xp: number }>, foes: string[], fought: HeroKey[], company: HeroKey[], scale = 1, at?: number): Growth[] {
  return company.map((key) => {
    const rec = levels[key];
    const from = rec.lv;
    if (!fought.includes(key) || rec.lv >= LEVEL_CAP) return { key, gained: 0, from, to: from, learned: [] };
    let gained = 0;
    for (const id of foes) gained += foeXp(id, at) * gapMult(foeLevel(id, at), rec.lv);
    gained = Math.max(1, Math.round(gained * scale));
    rec.xp += gained;
    const learned: string[] = [];
    while (rec.lv < LEVEL_CAP && rec.xp >= xpToNext(rec.lv)) {
      rec.xp -= xpToNext(rec.lv);
      rec.lv += 1;
      for (const [at, s] of LEARN[key]) if (at === rec.lv) learned.push(s.name);
    }
    if (rec.lv >= LEVEL_CAP) rec.xp = 0;
    return { key, gained, from, to: rec.lv, learned };
  });
}

export function freshLevels(): Record<HeroKey, { lv: number; xp: number }> {
  return { sera: { lv: 1, xp: 0 }, bryn: { lv: 1, xp: 0 }, linnet: { lv: 1, xp: 0 }, odalys: { lv: 1, xp: 0 }, ilm: { lv: 1, xp: 0 }, wren: { lv: 1, xp: 0 }, tollen: { lv: 1, xp: 0 } };
}

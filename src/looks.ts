import { INK } from './render';

/**
 * How every move in the game looks: each one, whoever uses it, is drawn as one of a set of motifs (jaws closing,
 * a block falling, a song going out in rings, letters raining and struck through) in its own glyphs and inks, so
 * no two moves read the same and each says what it is. A move goes out from whoever makes it (`go`, at the cast)
 * and lands on whoever it is for (`land`, at the impact); fx.ts draws both.
 *
 * Party skills are keyed by skill id, creature and boss moves by their name, items by `item:<id>`.
 * test_looks checks every move in the game has one.
 */
export type Motif =
  | 'jaws' // teeth close on it
  | 'rake' // parallel cuts, one after another
  | 'slam' // something heavy comes down on it
  | 'grip' // something reaches out, takes hold and coils
  | 'song' // sound going out in rings, and arriving
  | 'script' // letters thrown at it, then a line struck through
  | 'spray' // a cone of something out of a mouth or a hand
  | 'drain' // something drawn out of it, back to whoever took it
  | 'prism' // light broken into every colour
  | 'sweep' // a long low arc across the whole line
  | 'thrust' // a straight lance through it and out the back
  | 'sink' // a weight pressing it down, and a mark left over it
  | 'flare' // a column of light from above
  | 'call' // a sign drawn on the ground, and something answering
  | 'shell' // plates closing round, and holding
  | 'smoulder' // it catches, and the embers rise
  | 'gust' // wind streaming across the field
  | 'steal' // a hand darts out and comes back with something
  | 'lash' // a whip-crack along a curve
  | 'mend' // something given back: rising marks and a soft ring
  | 'rally' // courage going up through them
  | 'hail' // a fall of small hard things from above
  | 'bloom' // something growing up out of the ground
  | 'shock' // lightning leaping from one to the next
  | 'tide' // water rising under it and breaking over
  | 'nova' // a burst out from the middle of them all
  | 'stamp' // a seal pressed hard into it
  | 'pages' // pages turning out of a book, and settling
  | 'veil'; // cloth drawn over it

export interface Look {
  m: Motif;
  /** Its main ink. */
  ink: number;
  /** A second ink: teeth, the edge, the light at the heart of it. */
  ink2?: number;
  /** Its glyph, where a motif draws one. */
  ch?: string;
  /** A great one: bigger, longer, the field shakes. */
  big?: boolean;
}

const L = (m: Motif, ink: number, ch?: string, ink2?: number, big = false): Look => ({ m, ink, ch, ink2, big });
const { slate, dust, lilac, frost, teal, sage, plum, rose, ember, brass, gold, bone, paper, panel } = INK;

/** The party: each skill by id. */
const PARTY: Record<string, Look> = {
  // Sera: the lantern's light, the blade, the vow.
  vow: L('shell', gold, '|', paper),
  lumen: L('thrust', gold, '=', paper),
  lanternWard: L('shell', gold, 'o', bone),
  lanternSweep: L('sweep', gold, '=', paper),
  kindle: L('mend', gold, "'", ember),
  beacon: L('rally', gold, '^', paper),
  lumenArc: L('rake', gold, '/', paper),
  radiance: L('flare', gold, '|', paper, true),
  duskLight: L('flare', rose, ':', gold, true),
  relight: L('mend', gold, '*', ember),
  rowLamp: L('thrust', brass, 'o', gold),
  everyWindow: L('hail', gold, '#', paper, true),
  wickTrim: L('rally', ember, "'", gold),
  lampRound: L('mend', gold, 'o', bone),
  // Bryn: salt, the hook, the sea.
  brineHook: L('grip', bone, '~', frost),
  hookSweep: L('sweep', brass, '~', bone),
  saltLine: L('shell', bone, '.', paper),
  breakwater: L('slam', frost, '#', paper),
  brineWall: L('shell', frost, '#', teal),
  undertow: L('tide', teal, '~', frost),
  saltWound: L('rake', bone, '.', paper),
  anchorChain: L('lash', bone, 'o', brass),
  keel: L('mend', frost, '=', bone),
  springTide: L('tide', frost, '~', paper, true),
  wholeSea: L('tide', teal, '~', paper, true),
  // Linnet: the pen and the ledger.
  ledgerLine: L('script', lilac, '_', paper),
  blot: L('sink', plum, '%', lilac),
  errata: L('stamp', ember, 'x', paper),
  fairCopy: L('pages', bone, '=', sage),
  footnote: L('script', plum, '.', lilac),
  redact: L('veil', panel, '#', plum),
  secondDraft: L('pages', bone, '-', sage),
  underline: L('rake', lilac, '_', paper),
  index: L('script', dust, ':', lilac),
  cleanHand: L('mend', bone, '+', sage),
  wholeRegister: L('pages', lilac, '=', paper, true),
  // Odalys: ash and the kilns.
  emberNova: L('nova', ember, '*', gold, true),
  cinder: L('thrust', ember, '-', gold),
  ashstep: L('rally', dust, "'", ember),
  pyre: L('smoulder', ember, '^', gold),
  ashVeil: L('veil', dust, ':', ember),
  kilnBreath: L('spray', ember, '*', gold),
  quickening: L('rally', ember, '^', gold),
  brand: L('stamp', ember, '#', gold),
  bankedFire: L('shell', ember, '^', brass),
  downsAlight: L('nova', ember, '^', gold, true),
  ownName: L('script', ember, '^', gold, true),
  // Tamsin's rare stock: a bought comfort, soft and a little second-hand.
  lullabyName: L('mend', lilac, '~', bone, true),
  // The one fire that is asked for: the friend's name written over them in the gold of something kept, not the red of something taken.
  lastRite: L('script', gold, '^', ember, true),
  saltAsh: L('spray', paper, '.', ember),
  kilnGlaze: L('shell', brass, '=', gold),
  // Ilm: the book, and the weather in it.
  stormfall: L('shock', lilac, '|', paper),
  glintward: L('bloom', sage, ',', gold),
  hush: L('veil', plum, '~', lilac),
  thunderhead: L('flare', lilac, '|', paper),
  becalm: L('veil', frost, '-', bone),
  gale: L('gust', frost, '~', bone, true),
  oldRain: L('hail', frost, "'", sage),
  readAloud: L('shock', paper, '|', lilac),
  eyeOfIt: L('shell', lilac, 'o', frost),
  lastThunder: L('shock', gold, '#', paper, true),
  // Wren: the hook, the glass, the orchard's light through it.
  tend: L('mend', sage, ',', frost),
  prune: L('rake', bone, '/', frost),
  petalfall: L('hail', rose, ',', lilac),
  graft: L('shell', frost, '#', sage),
  listen: L('veil', sage, ')', frost),
  prism: L('prism', frost, '-', paper),
  motherPane: L('mend', frost, '|', lilac, true),
  shatter: L('nova', frost, '/', paper, true),
  oldestGrove: L('bloom', lilac, '/', sage, true),
  toTheShoulder: L('thrust', frost, '=', paper, true),
  ysolde: L('song', lilac, ',', frost, true),
  // Tollen: the bell, the clapper, the hours.
  clapper: L('slam', brass, 'O', gold),
  dampen: L('shell', brass, '-', dust),
  ringName: L('song', gold, 'O', bone),
  peal: L('song', brass, ')', gold, true),
  muffle: L('veil', dust, '-', brass),
  undertone: L('rally', brass, '_', gold),
  noonBell: L('flare', gold, 'O', brass, true),
  carillon: L('rake', brass, '!', gold),
  everyHour: L('shell', brass, 'O', gold, true),
  rungHome: L('mend', gold, 'O', bone, true),
  lastToll: L('nova', brass, 'O', gold, true),
  // Bought and found.
  lampblack: L('spray', slate, ':', panel),
  borrowed: L('rally', rose, '^', gold),
  lullaby: L('song', rose, '~', bone),
  bellHush: L('veil', bone, '_', dust),
  ferryFare: L('mend', brass, 'o', gold),
  glassRain: L('hail', frost, '/', paper, true),
  weirSong: L('song', teal, '~', frost, true),
  scattering: L('gust', ember, '.', dust, true),
  griefJar: L('spray', rose, 'o', plum, true),
  // The Book of Returned Names, and the Hour-Keeper's chime (side stories).
  givenBack: L('mend', gold, '*', bone, true),
  remembered: L('flare', bone, '|', gold, true),
  firstLight: L('flare', paper, '*', gold, true),
  theHour: L('nova', brass, 'O', bone, true),
  // Out of the Unsung Water (waters.ts).
  cradleSong: L('song', rose, 'u', gold, true),
};

/** Creatures, by move name. */
const KIN_LOOKS: Record<string, Look> = {
  Reaches: L('grip', slate, '~', bone),
  Weeps: L('mend', slate, "'", frost),
  'Says Your Name Wrong': L('script', lilac, '?', bone),
  'Batters the Light': L('rake', dust, "'", gold),
  'Dust of Wings': L('spray', dust, '.', gold),
  'Wet Grip': L('grip', teal, '~', frost),
  'Silt in the Mouth': L('spray', dust, ',', slate),
  Snaps: L('jaws', brass, 'v', paper),
  'Tolls for the Pack': L('rally', brass, '!', dust),
  'Cuts a Letter': L('rake', plum, '/', paper),
  'Cuts Your Name': L('script', plum, '/', paper),
  'Falls on You': L('slam', slate, '#', bone),
  'The Weight of Names': L('sink', lilac, ':', bone),
  'Latches On': L('jaws', plum, 'o', rose),
  'Drinks the Oil': L('drain', gold, "'", ember),
  'The Wheel Turns': L('sweep', brass, 'o', dust),
  'Shuts the Line': L('stamp', brass, '#', dust),
  'Rattle of Names': L('song', bone, ':', dust),
  'Too Many Names': L('script', bone, ':', dust),
  'Pole Sweep': L('sweep', brass, '-', bone),
  'Takes the Toll': L('drain', brass, 'o', gold),
  'Hiss of the Reeds': L('gust', sage, '|', teal),
  'Wind Through the Beds': L('gust', sage, '~', dust),
  Coils: L('grip', teal, '@', sage),
  'Drags Under': L('tide', teal, '~', slate),
  'Holds On': L('grip', dust, '~', slate),
  'Charred Fist': L('slam', ember, '#', slate),
  Smoulders: L('smoulder', ember, "'", gold),
  'Burning Bite': L('jaws', ember, 'v', gold),
  'Scatters Embers': L('spray', gold, "'", ember),
  'Falls On You': L('slam', rose, '#', ember),
  'Cracks a Name Off': L('rake', rose, '/', bone),
  'Last Words': L('script', dust, '.', lilac),
  'Smoke in the Lungs': L('spray', slate, ':', dust),
  Pecks: L('thrust', ember, 'v', gold),
  'Steals the Light': L('steal', gold, "'", ember),
  'Polite Grip': L('grip', frost, '.', bone),
  'Brine-cold': L('tide', frost, '~', bone),
  'Asks to Be Put Back': L('sink', frost, '.', bone),
  'Crust Blow': L('slam', bone, '#', paper),
  'Salts the Wound': L('hail', bone, '.', paper),
  Lashes: L('lash', teal, '~', frost),
  'Brine Spit': L('spray', frost, ',', teal),
  Pinches: L('jaws', rose, '>', paper),
  'Shell Up': L('shell', rose, '#', bone),
  'Branch Cut': L('rake', sage, '/', paper),
  'Bleeds Light': L('drain', gold, '*', paper),
  'The Eighth Colour': L('prism', paper, '*'),
  Dazzle: L('prism', gold, '+'),
  Splinters: L('hail', frost, '\\', teal),
  'Calls the Grove': L('bloom', sage, '/', frost),
  'Quick Bite': L('jaws', frost, 'v', paper),
  'Not There': L('veil', frost, '.', bone),
  'Slams Its Shelves': L('slam', brass, '=', bone),
  'Falls Open': L('pages', bone, '=', dust),
  'Writes You Down': L('script', plum, '~', lilac),
  'Strikes You Out': L('stamp', plum, '-', paper),
  'Cuts a Word': L('rake', lilac, '-', paper),
  Snips: L('jaws', dust, '>', paper),
  'Finds You': L('thrust', lilac, ':', paper),
  'Cross-reference': L('shock', lilac, '+', plum),
  Objects: L('stamp', rose, '!', paper),
  Sic: L('script', rose, '[', paper),
  'Rings You': L('song', brass, 'o', paper),
  Deafening: L('nova', brass, 'o', paper),
  'Hits Anything That Speaks': L('slam', slate, '#', brass),
  Shouts: L('song', bone, '!', paper),
  'Shrieks the Hour': L('song', lilac, '^', paper),
  Bites: L('jaws', slate, 'v', bone),
  'Bears Down': L('slam', frost, '=', bone, true),
  'The Weight': L('sink', slate, '#', frost),
  Spears: L('thrust', bone, '-', paper),
  'Stands Very Still': L('veil', teal, '|', bone),
  'Asks the Fare': L('drain', gold, 'o', brass),
  Rams: L('slam', dust, '=', bone),
  'Says It Again': L('song', sage, '?', bone),
  'Over and Over': L('script', sage, '~', bone),
  Cudgel: L('slam', brass, '#', bone),
  'Goes Through Your Pack': L('steal', brass, 'o', bone),
  'Slow Embrace': L('grip', teal, '~', slate),
  'Takes You Down': L('tide', slate, '~', teal),
  'Half a Word': L('script', lilac, '-', bone),
  'Spells You': L('rake', lilac, '|', paper),
  'Rings Under Water': L('song', teal, 'o', frost),
  Edge: L('rake', frost, '/', paper),
  'Coral Cut': L('rake', rose, '\\', bone),
  Spores: L('spray', sage, '.', rose),
  Unsings: L('song', panel, ')', lilac),
  'Nothing Here': L('veil', panel, '.', dust),
  'Bites a Letter Off': L('jaws', plum, 'v', lilac),
  'Calls the Brood': L('call', plum, ':', lilac),
  'Warms Its Hands': L('drain', ember, "'", gold),
  'Sits With You': L('sink', dust, '.', ember),
  'The Letting Song': L('song', gold, '~', paper),
  'Let It Go': L('veil', gold, '.', bone),
  Hearthstone: L('slam', bone, '#', dust),
  'The Floor Gives': L('tide', dust, '#', slate),
  'Gust of Ash': L('gust', dust, '.', ember),
  'In Your Eyes': L('spray', bone, '.', dust),
  'Leans on You': L('slam', paper, '#', bone, true),
  'The Hand in the Stone': L('shell', gold, '#', bone),
  'A Fistful Thrown': L('spray', bone, ',', ember),
  'Let It Blow Away': L('gust', bone, '.', dust),
  // The sea's own (waters.ts).
  'Raps on the Glass': L('thrust', gold, '#', paper),
  'Leaves a Light On': L('drain', gold, '#', plum),
  'Throws You a Line': L('lash', brass, '&', bone),
  'Makes You Fast': L('grip', brass, '&', dust),
  'Lies Down on You': L('veil', bone, '=', dust),
  'Comes Away With It': L('pages', bone, '\\', lilac),
  'Gets Up': L('slam', sage, 'h', rose, true),
  'Asks You to Sit': L('sink', sage, 'h', bone),
  'Never Mind': L('mend', sage, 'u', bone),
  'Leans on the Gate': L('slam', rose, '|', bone),
  'Calls to Be Let In': L('song', rose, 'o', gold),
  'Brings the Steeple Down': L('slam', slate, 'A', brass, true),
  'Service at Eleven': L('song', brass, '+', paper, true),
  'Draws In': L('shell', slate, 'A', rose),
  'There, There': L('lash', lilac, '~', paper),
  'Hush Now': L('veil', paper, '.', lilac),
  'Rocks You Under': L('tide', lilac, ')', paper),
  'Tries Having Teeth': L('jaws', lilac, 'w', paper, true),
  'Borrows How You Go': L('drain', lilac, '?', paper),
  'Thinks of Legs': L('rally', lilac, '/', paper),
};

/** Bosses, by move name. */
const BOSS_LOOKS: Record<string, Look> = {
  'Ash on the Wind': L('gust', dust, ',', ember, true),
  // The First Name: a syllable of it, the floor turning over, ten thousand years, its sleep, its breath, its song.
  'A Word of It': L('script', paper, '*', lilac, true),
  'Draws Breath': L('call', frost, '.', lilac),
  'It Turns Over': L('tide', lilac, '~', bone, true),
  Sleeps: L('veil', slate, '.', dust),
  'Ten Thousand Years': L('sink', bone, '#', plum, true),
  'The First Song': L('nova', paper, '*', gold, true),
  Bite: L('jaws', bone, 'v', paper, true),
  Blots: L('sink', plum, '%', panel, true),
  Brand: L('stamp', ember, '^', paper, true),
  'Coughs Ash': L('spray', dust, ':', ember, true),
  'Cuts a Word': L('rake', plum, '-', lilac),
  'Every Name at Once': L('script', frost, '*', paper, true),
  'Cuts the Air': L('sweep', lilac, '-', paper, true),
  'Drowns in Ink': L('tide', plum, '%', panel, true),
  'Every Wall': L('slam', slate, '#', lilac, true),
  'Feeds the Kiln': L('drain', ember, '^', gold, true),
  'Grafts You In': L('bloom', sage, '#', brass, true),
  'Half-words': L('script', lilac, '-', paper, true),
  Hammer: L('slam', brass, '#', paper, true),
  Harmony: L('song', lilac, '~', paper, true),
  'Held Note': L('song', bone, '-', lilac),
  'Her Part': L('song', rose, '~', paper, true),
  'Ink Spray': L('spray', plum, '%', lilac, true),
  'Kiln-hand': L('grip', ember, '#', gold, true),
  'Kiln-stamp': L('stamp', brass, '%', ember, true),
  'Lights the Wicks': L('call', ember, '^', gold, true),
  'Root-whip': L('lash', sage, '~', brass, true),
  Seeds: L('bloom', sage, ',', frost),
  'Strikes Through': L('stamp', lilac, '-', paper, true),
  'Swallows a Name': L('drain', ember, '*', gold, true),
  Swings: L('sweep', dust, '-', bone),
  'The Hour': L('nova', brass, 'O', paper, true),
  'The Knife': L('thrust', paper, '-', lilac, true),
  'The Weight': L('sink', frost, '#', slate, true),
  'To Keep You': L('grip', ember, '~', gold, true),
  Toll: L('song', brass, 'O', paper, true),
  Tolls: L('song', brass, 'o', dust),
  Undertone: L('veil', plum, '_', lilac),
  Undertow: L('tide', plum, '~', teal, true),
  'Writes You Down': L('script', lilac, '~', plum, true),
};

/** The few kept in the battle's own hands (game.ts E_*): the Choir's and the Veil's. */
const STORY_LOOKS: Record<string, Look> = {
  strike: L('rake', bone, '/', paper),
  toll: L('song', lilac, 'o', bone),
  lament: L('song', lilac, '~', plum),
  keen: L('rally', frost, '>', paper),
  cutsBack: L('lash', frost, 'x', paper),
  haste: L('rally', frost, '>', paper),
  refrain: L('song', plum, ':', lilac),
  veilRend: L('rake', gold, '/', paper, true),
  unmake: L('sink', plum, '%', lilac),
  chorus: L('nova', plum, ':', ember, true),
  hollowWord: L('script', plum, '.', lilac),
  gutter: L('drain', gold, "'", slate),
  ward: L('shell', gold, 'o', bone),
  wardAll: L('shell', gold, 'o', bone),
};

/** Items, by `item:<id>`. */
const ITEM_LOOKS: Record<string, Look> = {
  'item:tonic': L('mend', ember, '+', gold),
  'item:ether': L('mend', frost, '*', lilac),
  'item:salt': L('hail', paper, '.', bone),
  'item:draught': L('mend', brass, 'o', bone),
  'item:oil': L('mend', gold, '~', brass),
};

/**
 * A move's look, by the key its skill carries in `fx`: a party or battle skill's id, `k:<name>` for a creature's
 * move, `b:<name>` for a boss's, `item:<id>` for an item. Null for anything without one (the old effects draw it).
 */
export function lookOf(key: string): Look | null {
  if (key.startsWith('k:')) return KIN_LOOKS[key.slice(2)] ?? null;
  if (key.startsWith('b:')) return BOSS_LOOKS[key.slice(2)] ?? null;
  return PARTY[key] ?? STORY_LOOKS[key] ?? ITEM_LOOKS[key] ?? null;
}

/** For the test: every look there is, by where it is kept. */
export const ALL_LOOKS = { PARTY, KIN_LOOKS, BOSS_LOOKS, STORY_LOOKS, ITEM_LOOKS };

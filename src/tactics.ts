import { Element, HeroKey, StatusKind } from './data';

/**
 * The things a fight is made of besides blows: the lantern's reach, the ground it is fought on,
 * the names the foes still carry, and what two of the party can do together.
 */

// ------------------------------------------------------------------ the lantern

/** Where the lantern hangs on the field, in cells: Sera's place, at the right. Foes further left than its reach are in the dark. */
export const LANTERN_X = 100;

/** Foes that are stronger out of the light, and know it. */
export const DARK_BORN = new Set(['echo', 'wickman', 'vespera1', 'vespera2']);

export const FLAME_NAMES = ['OUT', 'LOW', 'TRIMMED', 'FULL'];

// ------------------------------------------------------------------ the ground

export type Hazard = 'tide' | 'kiln' | 'glass' | 'fog' | 'storm' | 'rain' | 'drowned' | 'still' | 'gale';

export const HAZARD_LABEL: Record<Hazard, string> = {
  tide: 'THE TIDE IS RISING',
  kiln: 'THE KILN IS HOT',
  glass: 'GLASS UNDERFOOT',
  fog: 'FOG ON THE FIELD',
  storm: 'A STORM OVERHEAD',
  rain: 'RAIN ON THE LANTERN',
  drowned: 'UNDER THE SEA',
  still: 'THE AIR IS STILL',
  gale: 'THE WIND GOES ROUND',
};

/** What the ground does, said once at the start of the fight. */
export const HAZARD_LEAD: Record<Hazard, string> = {
  tide: 'The water is coming up the steps. Every third round it surges: whoever is not guarding is slowed.',
  kiln: 'Heat off the kiln. Ember burns hotter, frost thins, and sparks catch on whoever stands too long.',
  glass: 'Broken glass underfoot. Blows land harder, and every fall cuts.',
  fog: "Fog. The lantern's light does not reach as far.",
  storm: 'A storm overhead. Now and then the sky strikes the field, foe or friend.',
  rain: 'Rain on the lantern. It burns faster, and ember is weaker in the wet.',
  drowned: 'Under the sea. Ember is drowned, and the lantern is all the light there is.',
  // The Old Places' own (oldplaces.ts): each fights in its own air, not the country’s.
  still: 'Nothing has moved the air here since the Letting. The lantern burns slow, but its light hangs close and reaches less far.',
  gale: 'The wind goes round inside the ring. Storm rides it harder, ember is scattered, and the lantern gutters in the gusts.',
};

/** The ground a fight is on, from the place and its weather. */
export function hazardFor(terrain: string, landmark: string | undefined, wx: { rain: number; fog: number; storm?: boolean }, act: number, under?: string): Hazard | null {
  if (under === 'drowned') return 'drowned';
  if (under) return null;
  if (landmark === 'kilnhold' || landmark === 'greatkiln' || landmark === 'cinder' || terrain === 'kiln') return 'kiln';
  if (landmark === 'motherpane' || landmark === 'quire' || terrain === 'orchard' || terrain === 'glasscanal') return 'glass';
  if (act >= 3 && (terrain === 'shallows' || terrain === 'river' || terrain === 'quay')) return 'drowned';
  if (wx.storm) return 'storm';
  if (landmark === 'steps' || terrain === 'quay' || terrain === 'river') return 'tide';
  if (wx.fog > 0.45 || terrain === 'marsh' || terrain === 'stilts') return 'fog';
  if (wx.rain > 0.35) return 'rain';
  return null;
}

// ------------------------------------------------------------------ the names the foes carry

/**
 * Who a foe was. Each kind draws from its own pool; the name can be read off it once it is weak enough and
 * in the light, and saying it back to it lets it go. `knew` is another name that stops it, someone it loved.
 */
export const FOE_NAMES: Record<string, Array<{ id: string; knew?: string }>> = {
  wickman: [
    { id: 'abel', knew: 'pip' },
    { id: 'osk', knew: 'hask' },
    { id: 'quill', knew: 'crane' },
  ],
  sentry: [
    { id: 'brann', knew: 'dace' },
    { id: 'harrow', knew: 'ellis' },
    { id: 'dunmore', knew: 'marren' },
  ],
  warden: [{ id: 'ostrey' }],
};

/** How a foe's name shows when it can be read. */
export const READ_LINE: Record<string, string> = {
  wickman: 'The wax runs off the tag at its throat',
  sentry: 'Under the lip of the bell a name is cut',
  warden: "The Warden's book falls open at its own name",
};

// ------------------------------------------------------------------ together

export type Goal = 'break' | 'shield' | 'mend' | 'unravel' | 'light';

export const GOALS: Goal[] = ['break', 'shield', 'mend', 'unravel', 'light'];

export const GOAL_LABEL: Record<Goal, string> = { break: 'Break', shield: 'Shield', mend: 'Mend', unravel: 'Unravel', light: 'Light' };

export const GOAL_COST: Record<Goal, number> = { break: 8, shield: 6, mend: 6, unravel: 6, light: 4 };

/** What each of the party brings to anything done together. */
export type Gift = 'light' | 'guard' | 'mend' | 'fire' | 'word';

export const GIFT: Record<HeroKey, { gift: Gift; element: Element; status: StatusKind | null }> = {
  sera: { gift: 'light', element: 'radiant', status: null },
  bryn: { gift: 'guard', element: 'none', status: 'slow' },
  linnet: { gift: 'mend', element: 'none', status: 'silence' },
  odalys: { gift: 'fire', element: 'ember', status: 'burn' },
  ilm: { gift: 'word', element: 'frost', status: 'slow' },
  wren: { gift: 'mend', element: 'verdant', status: 'slow' },
  tollen: { gift: 'guard', element: 'storm', status: 'slow' },
};

/** The name a pair goes by when they act as one. */
const PAIR: Record<string, string> = {
  'bryn|sera': 'Lamp and Anchor',
  'linnet|sera': 'Small Hours',
  'odalys|sera': 'Pyrelight',
  'ilm|sera': 'Read Aloud',
  'bryn|linnet': 'Second Wind',
  'bryn|odalys': 'The Forge',
  'bryn|ilm': 'The Oath',
  'linnet|odalys': 'Embers to Bed',
  'ilm|linnet': 'Lullaby',
  'ilm|odalys': 'Steam',
  'sera|wren': 'Light Through Glass',
  'bryn|wren': 'Salt and Sap',
  'linnet|wren': 'Pressed Flowers',
  'odalys|wren': 'The Glassblower',
  'ilm|wren': 'Frost on the Pane',
  'sera|tollen': 'Dawn Bell',
  'bryn|tollen': 'Anchor and Bell',
  'linnet|tollen': 'The Hours',
  'odalys|tollen': 'Warm Bronze',
  'ilm|tollen': 'The Cantor’s Bell',
  'tollen|wren': 'Glass Chime',
};

export function pairName(a: HeroKey, b: HeroKey): string {
  return PAIR[[a, b].sort().join('|')] ?? 'Together';
}

/** What a gift adds to each goal, said plainly so the player can mix and match for what they want. */
const GIFT_DOES: Record<Goal, Record<Gift, string>> = {
  break: {
    light: 'cuts through the dark and reads its name',
    guard: 'staggers it back in the turn order',
    mend: 'heals the party from the blow',
    fire: 'spreads to every foe',
    word: 'spreads to every foe',
  },
  shield: {
    light: 'turns the lantern up',
    guard: 'whoever guards draws every blow',
    mend: 'mends a little each turn',
    fire: 'burns whoever strikes',
    word: 'clears silence',
  },
  mend: {
    light: 'gives back what was unmade',
    guard: 'wards as well',
    mend: 'heals half again, and keeps mending',
    fire: 'burns out burn and slow',
    word: 'restores MP',
  },
  unravel: {
    light: 'strips their haste and wards',
    guard: 'staggers them all',
    mend: 'mends the party',
    fire: 'sets them burning',
    word: 'silences them',
  },
  light: {
    light: 'twice the oil',
    guard: 'the light holds steady (no burn this round)',
    mend: 'mends the party in it',
    fire: 'scalds what lives in the dark',
    word: 'reads every name on the field',
  },
};

const GOAL_BASE: Record<Goal, string> = {
  break: 'One hit from both.',
  shield: 'Ward the party for three turns.',
  mend: 'Heal the whole party.',
  unravel: 'Slow every foe.',
  light: 'Feed and lift the lantern; light the whole field for two rounds.',
};

/** The plain account of a team-up, for the menu: the goal, then what each of the two adds. */
export function teamDesc(goal: Goal, a: HeroKey, b: HeroKey): string {
  const ga = GIFT[a].gift;
  const gb = GIFT[b].gift;
  const adds = ga === gb ? [GIFT_DOES[goal][ga]] : [GIFT_DOES[goal][ga], GIFT_DOES[goal][gb]];
  return `${GOAL_BASE[goal]} It ${adds.join('; it ')}.`;
}

/**
 * The guide: one short card for each thing the game asks of the player, shown the first time it matters
 * (a fight pauses under it) and kept in the codex to read again. Each is seen once per browser; the pause
 * menu turns them off.
 */

export interface Lesson {
  id: string;
  title: string;
  /** What to do, with keys. */
  lines: string[];
  /** The same for a phone, where it differs. */
  touch?: string[];
  /** Where in the codex list it sits (the order a player meets them). */
  order: number;
}

export const LESSONS: Lesson[] = [
  {
    id: 'fight',
    order: 1,
    title: 'A FIGHT',
    lines: [
      'Three of you stand in the light at a time. The line along the top shows who acts next.',
      'On your turn pick a command with the arrows and Z, then who it is aimed at; or click them. X, or a right click, goes back.',
      'ATTACK is a plain blow. SKILL spends MP on something stronger. ITEM uses what the party carries.',
      'The words under the menu always say what the highlighted choice does.',
      'Q lets the company fight on its own, until you press it again.',
    ],
    touch: [
      'Three of you stand in the light at a time. The line along the top shows who acts next.',
      'On your turn touch a command, then touch who it is aimed at. Touch the menu again to go back.',
      'ATTACK is a plain blow. SKILL spends MP on something stronger. ITEM uses what the party carries.',
      'The words under the menu always say what the highlighted choice does.',
      'AUTO, at the foot of the page, lets the company fight on its own, until you touch it again.',
    ],
  },
  {
    id: 'guard',
    order: 2,
    title: 'WATCH FOR THE TELL',
    lines: [
      'Every foe shows what it is about to do: a bell swings back, a censer rises, a wick gutters.',
      'Each has its own sound as well, so you can hear one coming.',
      'Press Z, or click, just as the blow lands: a blow is turned aside and answered, a spell mostly turned.',
      'Too early and it is wasted ("too soon"). Wait for the swing, not the wind-up.',
    ],
    touch: [
      'Every foe shows what it is about to do: a bell swings back, a censer rises, a wick gutters.',
      'Each has its own sound as well, so you can hear one coming.',
      'Touch the page just as the blow lands: a blow is turned aside and answered, a spell mostly turned.',
      'Too early and it is wasted ("too soon"). Wait for the swing, not the wind-up.',
    ],
  },
  {
    id: 'switch',
    order: 3,
    title: 'SWITCH',
    lines: [
      'Whoever is not in the light waits, and can be brought in. SWITCH trades the one acting for',
      'someone waiting, and the one who steps in acts at once, so it costs you nothing.',
      'Bring in whoever suits the foe, and rest whoever is hurt. Odalys is waiting by her pyre now.',
    ],
  },
  {
    id: 'ember',
    order: 3.5,
    title: 'EMBER, UMBRAL AND LIGHT',
    lines: [
      'Odalys burns names to keep them. Her fire is EMBER: it holds a name in place, so it hurts',
      'what has come loose from one. UMBRAL is the dark the Choir is made of: it feeds them, and',
      'they heal in it. RADIANT light wounds them. The words under each skill say which it is.',
    ],
  },
  {
    id: 'defend',
    order: 4,
    title: 'DEFEND',
    lines: [
      'DEFEND braces for the round: blows land softer until your next turn, and MP comes back.',
      'Some places strike everyone at once. At the Ferry Steps the water surges every third round,',
      'and whoever is not defending when it comes is slowed.',
    ],
  },
  {
    id: 'reader',
    order: 4.5,
    title: 'KEEP HIM READING',
    lines: [
      'Ilm cannot fight while he reads. Every round he stays standing, another house on the Row comes up out of the water.',
      'They are drawn to him, and some of their blows go for him. Heal him like anyone in the party: items and healing can be aimed at him.',
      'If he falls, the Row goes back under. Six houses, and the street stands.',
    ],
  },
  {
    id: 'lantern',
    order: 5,
    title: 'THE LANTERN',
    lines: [
      'Sera\'s lantern is the light the fight happens in. LIGHT along the top is how far it reaches;',
      'foes past it are in the dark, and blows into the dark can miss.',
      'LANTERN on the menu raises it (further light, faster burning), trims it (less light, longer',
      'burning) or feeds it a flask of oil. When Sera does it herself, she is ready again sooner.',
    ],
  },
  {
    id: 'names',
    order: 6,
    title: 'NAMES',
    lines: [
      'The things you fight were people once. Hurt one enough, in the light, and its name shows.',
      'Choose NAME, then the name, then the one it belongs to: they remember, and walk out of',
      'the fight. A name said too soon still stops them and hurts them.',
      'Names you carry stay with you. Burning one in the lantern lights it further, but draws things.',
    ],
  },
  {
    id: 'bossname',
    order: 7,
    title: 'SAY THE NAME',
    lines: [
      'Some of what you fight cannot be beaten down: it can only be named. When the word under its',
      'name asks for one, choose NAME, pick the name the game just gave you, and aim it at them.',
      'Said to the right one, a name ends the whole fight at once.',
    ],
  },
  {
    id: 'unmade',
    order: 8,
    title: 'UNMADE',
    lines: [
      'Some blows unwrite a person in three steps: first their last skill, then their items, then',
      'their name. Ward Salt from Nan Tolly\'s stall gives it all back; Bryn\'s Salt Line gives back one.',
    ],
  },
  {
    id: 'status',
    order: 9,
    title: 'WHAT IS ON THEM',
    lines: [
      'Letters by a name are what is on them: B burning, S slowed, H hasted, ! silenced (no skills),',
      'W warded, R regenerating, U unmade. The key is always along the bottom of the party window.',
      'A gold "weak" means that kind of blow suits this foe; "resist" means it barely felt it.',
    ],
  },
  {
    id: 'together',
    order: 10,
    title: 'TOGETHER',
    lines: [
      'Two of the party can act as one: choose TOGETHER, then who with, then what for.',
      'It costs MP from both, and the partner gives up their next turn, but together they do',
      'what neither can alone.',
      'BREAK strikes a foe, UNRAVEL slows them all, SHIELD wards the party, MEND heals it, and LIGHT feeds',
      'the lantern. Each pair adds something of its own to all five: the words under the menu say what.',
    ],
  },
  {
    id: 'map',
    order: 11,
    title: 'THE MAP OF VELL',
    lines: [
      'Move between the streets and press Z to go to one, or click it. Each street you save stays lit.',
      'B is Nan Tolly\'s stall (items, weapons, things to wear). J sets out on the road.',
      'C opens the codex: the party, every foe, the bosses, the sounds, and this guide.',
      'X opens the pause menu: saving, loading, sound, and these tips. Fights give marks to spend and teach the party as they go.',
    ],
    touch: [
      'Move between the streets with the pad and press Z to go to one. Each street you save stays lit.',
      'X opens the pause menu: Nan Tolly\'s stall, saving, loading, and these tips. J sets out on the road.',
      'C opens the codex: the party, every foe, the bosses, the sounds, and this guide.',
      'Fights give marks to spend and teach the party as they go.',
    ],
  },
  {
    id: 'shop',
    order: 12,
    title: 'NAN TOLLY\'S STALL',
    lines: [
      'Left and right change the stall: items, weapons, things to wear, spells, and putting gear on.',
      'Gear changes how someone fights, not only their numbers: read what each piece does.',
      'Bought gear goes in the pack until you put it on, on the last page.',
    ],
  },
  {
    id: 'road',
    order: 13,
    title: 'THE ROAD',
    lines: [
      'Every step on the road passes a little of the day. Where it is dangerous, things find you.',
      'Out here MP does not come back between fights: rest at a Waystone, where you can also save.',
      'Z looks around: people with rumours, places worth stopping for. X opens the menu: saving, loading,',
      'and the way back to Vell. Now and then a storm goes over. It sounds worse than it is: it is only weather.',
    ],
  },
  {
    id: 'sea',
    order: 16,
    title: 'THE LANTERN AT SEA',
    lines: [
      'Nothing out here can see the Quiet, but the lantern can be seen, and sometimes something comes up to it.',
      'Z lets it come, and it is a fight. X covers the lantern and lies still, for a little light, and it goes by.',
      'What you meet belongs to what is under the keel. The deeper the water, the more it is worth. HERE says how',
      'dangerous each water is. MP comes back when you tie up, or lie up under any shore.',
    ],
  },
  {
    id: 'under',
    order: 14,
    title: 'BELOW THE STREETS',
    lines: [
      'Down here the only light is the lantern and whatever lamps still burn, and the lantern burns',
      'oil as you walk. Tags and names show in the light: walk up to them and press Z to read.',
      'L opens the ledger of every name you carry, and what became of each.',
    ],
  },
  {
    id: 'gallery',
    order: 15,
    title: 'THE CARVED HALLS',
    lines: [
      'The walls are carved, and the carving only shows in light. Stand still and Sera lifts the',
      'lantern to read; the old bowls of light, and spells of light, show more.',
    ],
  },
];

const SEEN_KEY = 'aetherbloom.lessons';
const OFF_KEY = 'aetherbloom.tips';

let seen = new Set<string>();
let off = false;
try {
  seen = new Set(JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]') as string[]);
  off = localStorage.getItem(OFF_KEY) === 'off';
} catch {
  /* a browser that keeps nothing: every lesson shows once a session */
}
// `?tips=off` hides them, `?tips=on` shows them. Automated test browsers get none unless they ask, so a
// script driving the game is never stopped by a card it did not expect.
{
  const q = new URLSearchParams(location.search).get('tips');
  if (q === 'off' || (q !== 'on' && navigator.webdriver)) off = true;
  if (q === 'on') off = false;
}

function keep(): void {
  if (navigator.webdriver) return;
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
    localStorage.setItem(OFF_KEY, off ? 'off' : 'on');
  } catch {
    /* nothing kept */
  }
}

export const tips = {
  get on(): boolean {
    return !off;
  },
  toggle(): boolean {
    off = !off;
    keep();
    return !off;
  },
  /** Whether this lesson should show now (tips on, not seen yet). */
  due(id: string): boolean {
    return !off && !seen.has(id);
  },
  done(id: string): void {
    seen.add(id);
    keep();
  },
  /** Forget every lesson seen (for tests, and a fresh start). */
  reset(): void {
    seen.clear();
    keep();
  },
};

export function lesson(id: string): Lesson | undefined {
  return LESSONS.find((l) => l.id === id);
}

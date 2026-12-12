/**
 * The Old Places: ruins from the Long Letting, off the road, harder than the country around them on
 * purpose (World Bible: Ruins). A company that wants what is in them has to grow into them. Each has
 * creatures that live nowhere else, a testimony (the place's memory, told by someone who was there,
 * from their side of the story) and one piece of gear no shop sells. The fights come back on every
 * visit, for anyone who wants to grind there; the testimony and the gear are found once.
 */

export interface Testimony {
  /** As listed in the codex. */
  title: string;
  /** Who is speaking, and when. */
  who: string;
  /** The memory, line by line: a speaker (or none, for what is seen) and what is said. */
  lines: Array<[string, string]>;
}

export interface OldPlace {
  id: string;
  /** Its place in world.ts PLACES. */
  place: string;
  name: string;
  /** The level it stands at: well above the country around it. */
  level: number;
  /** What lives there, by where on the street it waits. */
  fights: Array<{ x: number; foes: string[]; lead: string }>;
  /** Gear found once (shop.ts GEAR). */
  loot: string;
  lootLine: string;
  testimony: Testimony;
  /** Said on the way in, the first time. */
  intro: string[];
  /** Said on the way in, after. */
  again: string;
  /**
   * How a player hears of it without stumbling on it: the right person on the road in these countries
   * (a chance, now and then, like an errand), and the rumour as it reads in the road's panel. Hearing it
   * marks it on the map.
   */
  rumour: { who: string; regions: string[]; says: string[]; note: string };
}

export const OLD_PLACES: Record<string, OldPlace> = {
  parish: {
    id: 'parish',
    place: 'parish',
    name: 'THE BLANK PARISH',
    level: 16,
    fights: [
      { x: 70, foes: ['hearthsitter', 'hearthsitter'], lead: 'Two heaps of hearth-ash, still sitting where a family sat. They turn toward the lantern as if it were the fire.' },
      { x: 148, foes: ['duskvoice', 'hearthsitter'], lead: 'A singer the colour of the hour after sunset, and the hearth it sings over. The song is the old one, the right way round.' },
      { x: 222, foes: ['footing', 'duskvoice'], lead: 'The last house in the parish stands up on its footings and comes down the street. Its singer comes with it.' },
    ],
    loot: 'duskshawl',
    lootLine: 'Under the dusk-stone, folded small, there is a shawl the colour of the hour after sunset. Nobody’s name was ever stitched into it.',
    intro: [
      'Off the road, in a fold of the river country, a town with no names. Foundations, steps, hearths, a well. Nothing cut over any door.',
      'The Registry calls these blank parishes, and won’t map them.',
    ],
    again: 'The Blank Parish. Something in it still keeps the place.',
    rumour: {
      who: 'A REGISTRY SURVEYOR',
      regions: ['reedways', 'wilds'],
      says: [
        'I map the river country for the Registry. There\u2019s a town north-east of the Reedways I\u2019m told to leave off the map. Not a name on any door. They call it a blank parish.',
        'Something lives in it. It sang at me from a doorway, and for a week after I couldn\u2019t remember how to tie my boots.',
      ],
      note: 'An unwritten town in a fold of the river country, north-east of the Reedways.',
    },
    testimony: {
      title: 'What Ysel sang',
      who: 'Ysel, of the Blank Parish, a thousand years ago',
      lines: [
        ['', 'The lantern finds the worn hollow in the stone, and for a moment the marks in it show. Not a name. A tune.'],
        ['', 'Then the parish is standing again, roofs and all, and it is dusk, a thousand years ago.'],
        ['YSEL', 'My mother died on the longest day, which is a good day for it. You go out with the most light.'],
        ['YSEL', 'We carried her to the dusk-stone. Everybody came. You don’t get asked to a Letting. You just come.'],
        ['YSEL', 'I was to sing her out. I’d sung other people’s out. It’s different when it’s your own.'],
        ['YSEL', 'You put your hand in the hollow, where all the other hands have been, and you sing what she was. Not her name. We didn’t keep names. What she was. Bread at six. A cough every winter. My hair in her fingers.'],
        ['YSEL', 'Then you sing it going. That’s the hard part. The song has to go up at the end, like a door opening.'],
        ['YSEL', 'She went. The aether took her the way the river takes a leaf. It isn’t sad, after. It’s only sad while you’re still singing.'],
        ['YSEL', 'In the spring a girl was born in the next house who laughed exactly like her. Nobody said anything. That was how it worked.'],
        ['', 'The light goes off the hollow, and the roofs go with it. It is the Blank Parish again, and night.'],
        ['LINNET', 'There’s no record of any of that. There couldn’t be.'],
        ['ILM', 'There didn’t need to be.'],
      ],
    },
  },
};

/** The Old Place at a spot on the map, if there is one. */
export function oldPlaceAt(x: number, y: number, places: Record<string, { x: number; y: number }>): OldPlace | undefined {
  return Object.values(OLD_PLACES).find((o) => places[o.place]?.x === x && places[o.place]?.y === y);
}

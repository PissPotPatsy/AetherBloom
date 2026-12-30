/**
 * The Old Places: ruins from the Long Letting, off the road, harder than the country around them on
 * purpose (World Bible: Ruins). A company that wants what is in them has to grow into them. Each has
 * creatures that live nowhere else, a testimony (the place's memory, told by someone who was there,
 * from their side of the story) and one thing no shop sells: gear, or a tome. The fights come back on every
 * visit, for anyone who wants to grind there; the testimony and the gear are found once.
 */

import type { TrackId } from './audio';
import type { Hazard } from './tactics';
import type { WeatherSet } from './weather';

export interface Testimony {
  /** As listed in the codex. */
  title: string;
  /** What plays while it is remembered; the Letting song if not given. */
  music?: TrackId;
  /** Who is speaking, and when. */
  who: string;
  /**
   * The memory, line by line: a speaker (or none, for what is seen) and what is said. 'ODALYS?' speaks only
   * if Odalys is in the company; 'ILM!ODALYS' is Ilm, only if she isn't.
   */
  lines: Array<[string, string]>;
}

/** The air an Old Place is fought in: its own, never the country's around it. */
export interface Field {
  weather: WeatherSet;
  light: 'night' | 'dusk';
  ground: Hazard;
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
  /** Found once: gear (shop.ts GEAR) by its id, or a tome (levels.ts TOMES) as 'tome:<id>', learned by the first who can. */
  loot: string;
  lootLine: string;
  testimony: Testimony;
  field: Field;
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
    lootLine: 'Under the dusk-stone, folded small, there is a mantle the colour of the hour after sunset. Nobody’s name was ever stitched into it.',
    // Air nothing has moved since the Letting: dust hanging in the moonlight, not falling.
    field: { weather: { wind: 0, rain: 0, fog: 0.2, carry: 'still' }, light: 'night', ground: 'still' },
    intro: [
      'Off the road, in a fold of the river country, a town with no names. Foundations, steps, hearths, a well. Nothing cut over any door.',
      'The Registry calls these blank parishes, and won’t map them.',
    ],
    again: 'The Blank Parish. Something in it still keeps the place.',
    rumour: {
      who: 'A REGISTRY SURVEYOR',
      regions: ['reedways', 'wilds'],
      says: [
        'I map the river country for the Registry. There\u2019s a town east of the Reedways I\u2019m told to leave off the map. Not a name on any door. They call it a blank parish.',
        'Something lives in it. It sang at me from a doorway, and for a week after I couldn\u2019t remember how to tie my boots.',
      ],
      note: 'An unwritten town in a fold of the river country, east of the Reedways.',
    },
    testimony: {
      title: 'What Ysel sang',
      who: 'Ysel, of the Blank Parish, a thousand years ago',
      lines: [
        ['', 'The lantern finds the worn hollow in the stone, and for a moment the marks in it show. Not a name. A tune.'],
        ['', 'Then the parish is standing again, roofs and all, and it is dusk, a thousand years ago.'],
        ['YSEL', 'My mother died on the longest day, which is a good day for it. You go out with the most light.'],
        ['YSEL', 'We carried her to the dusk-stone. Everybody came. You don’t get asked to a Letting. You just come.'],
        ['YSEL', 'I was to sing her out. I’d sung other people’s out. This time somebody had to give me the note.'],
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
  ring: {
    id: 'ring',
    place: 'ring',
    name: 'THE SCATTERING RING',
    level: 18,
    fights: [
      { x: 70, foes: ['ashwind', 'ashwind'], lead: 'The wind on the hill is full of ash that never came down. It gathers itself into two shapes and comes at the lantern.' },
      { x: 148, foes: ['scatterer', 'ashwind'], lead: 'Someone stands in the wind with their arms out, throwing ash from both hands. They have been throwing it a long time.' },
      { x: 222, foes: ['ringstone', 'scatterer'], lead: 'One of the ring’s stones leans out of its place and comes across the grass, rocking on its corners.' },
    ],
    loot: 'tome:t_scatter',
    lootLine: 'In the hollow of the tallest stone there is a pot with its lid on, and in it, a page in an old hand: how the Downs gave their dead to the wind. The Scattering.',
    // A gale going round inside the stones, full of ash that never came down.
    field: { weather: { wind: 0.85, rain: 0, fog: 0.06, carry: 'ash' }, light: 'dusk', ground: 'gale' },
    intro: [
      'On the hilltop past Cinder’s camp, a ring of standing stones. Not one of them is pressed with anything. The wind goes round inside the ring and doesn’t come out.',
      'The Ashbinders don’t come up here. Their children do, once, on a dare.',
    ],
    again: 'The Scattering Ring. The wind is still going round.',
    rumour: {
      who: 'AN ASHBINDER CHILD',
      regions: ['downs'],
      says: [
        'There’s a ring of stones on the hill past Cinder’s camp. Nobody’s pressed anything into them. Hesk says we mustn’t go up.',
        'I went up. The wind talked to me. It said my name and then it said it wasn’t mine any more.',
      ],
      note: 'A ring of blank stones on the hilltop past Cinder’s camp, on the Downs.',
    },
    testimony: {
      title: 'What Hesk carried',
      music: 'scattering',
      who: 'Hesk Fenn, at twelve, thirty years ago',
      lines: [
        ['', 'The lantern finds the hollow in the tallest stone, the shape of a hand. For a moment there is a smaller hand in it.'],
        ['', 'Then it is night on the hill, thirty years ago, and the wind is blowing hard.'],
        ['HESK', 'I was twelve. Our father died at the turn of the year, and he asked to go the old way. From the ring, on the wind.'],
        ['HESK', 'Mother couldn’t climb it any more, and Odalys was too small. So it was me. I carried him up in the pot against my chest. He was warm through it.'],
        ['HESK', 'You stand in the ring and put your hand in the stone, and you take the lid off, and you let the wind have him. That’s all it is. Anyone can do it.'],
        ['HESK', 'I put my hand in the stone. I took the lid off. The wind came.'],
        ['HESK', 'And I put the lid back on.'],
        ['HESK', 'I carried him down again. I pressed him into a stone at the gate the next morning, with my own hands, while he was still a little warm. The first name I ever pressed.'],
        ['HESK', 'Mother cried when she saw it. I thought she was angry. She said I was braver than her. I wasn’t. I just couldn’t open my hands.'],
        ['', 'The light goes off the hollow. It is the Scattering Ring again, and the wind, and nobody in it.'],
        ['ODALYS?', 'She never told me that. She told me she was the brave one.'],
        ['ILM!ODALYS', 'Twelve years old. I have known cantors who could not open their hands.'],
      ],
    },
  },
};

/** The Old Place at a spot on the map, if there is one. */
export function oldPlaceAt(x: number, y: number, places: Record<string, { x: number; y: number }>): OldPlace | undefined {
  return Object.values(OLD_PLACES).find((o) => places[o.place]?.x === x && places[o.place]?.y === y);
}

import { WORLD_H, WORLD_W, cellAt } from './world';

/**
 * The waters: what the Quiet is sailing over, after the Flood, and what lives in it. The sea is the drowned country,
 * so what comes up depends on what is under the keel. Nothing at sea can see a boat that was never named; but the
 * lantern in her bow, they can see. Something comes up toward it now and then, and the company can let it come, or
 * cover the lantern and lie still until it has gone by.
 *
 * The inner waters are the story's own road between the islands and stand at its levels. The outer ones are nobody's
 * errand: each is deeper than the last, each asks before it is sailed into, and each keeps one thing that was
 * somebody's, for whoever has fought there long enough to be shown it (`find`).
 */
export type WaterId = 'lee' | 'vell' | 'reeds' | 'downs' | 'salt' | 'reef' | 'quire' | 'grey' | 'still' | 'low' | 'steeples' | 'ink' | 'unsung' | 'unmade';

/** Something in an outer water that was somebody's: found once, after a few fights there. */
export interface Find {
  /** As the codex lists it. */
  title: string;
  /** Who is telling it, and when. */
  who: string;
  /** What is told, a line at a time: a speaker (or none, for what is seen). */
  lines: Array<[string, string]>;
  /** Gear by its id (shop.ts), or a tome as 'tome:<id>' (levels.ts), learned by the first aboard who can. */
  loot: string;
  /** What it is, as it comes aboard. */
  lootLine: string;
  /** Whose moment it is, and what is said if they are not aboard. */
  finder?: [string, string];
}

export interface Water {
  id: WaterId;
  /** As the panel and the fight's header have it. */
  name: string;
  /** As a sentence has it ("Ahead is ..."). */
  said: string;
  level: number;
  /** Outside the story's road: optional, and harder on purpose. What is beaten there teaches twice as much. */
  outer?: boolean;
  /** What lives here, and nowhere else at sea. */
  lives: string[];
  /** The packs that come up, by how many: one, two, three. */
  packs: string[][];
  find?: Find;
}

/** What a fight in an outer water teaches, over what the road's would: nobody is made to go there, and it is a long way to the First Name. */
export const OUTER_PAY = 2;

/** How many fights won in an outer water before it shows what it has. */
export const FIND_AFTER = 3;

export const WATERS: Record<WaterId, Water> = {
  lee: {
    id: 'lee', name: 'THE LEE OF THE SHOAL', said: 'the lee of the Shoal', level: 22,
    lives: ['bellshard', 'belfrybat'],
    packs: [['bellshard'], ['belfrybat'], ['bellshard', 'belfrybat'], ['belfrybat', 'belfrybat'], ['bellshard', 'belfrybat', 'belfrybat'], ['bellshard', 'bellshard', 'belfrybat']],
  },
  vell: {
    id: 'vell', name: 'OVER DROWNED VELL', said: 'drowned Vell', level: 22,
    lives: ['casement', 'gutterlost'],
    packs: [['casement'], ['casement', 'gutterlost'], ['casement', 'casement'], ['casement', 'gutterlost', 'gutterlost'], ['casement', 'casement', 'gutterlost']],
  },
  reeds: {
    id: 'reeds', name: 'OVER THE RIVER COUNTRY', said: 'the river country, under the sea', level: 24,
    lives: ['mooringwife', 'weireel'],
    packs: [['mooringwife'], ['weireel'], ['mooringwife', 'weireel'], ['mooringwife', 'mooringwife'], ['mooringwife', 'weireel', 'weireel'], ['mooringwife', 'mooringwife', 'weireel']],
  },
  downs: {
    id: 'downs', name: 'THE DROWNED DOWNS', said: 'the drowned Downs', level: 26,
    lives: ['nameburnt', 'kilngolem'],
    packs: [['nameburnt'], ['nameburnt', 'kilngolem'], ['nameburnt', 'nameburnt'], ['nameburnt', 'nameburnt', 'kilngolem'], ['nameburnt', 'nameburnt', 'nameburnt']],
  },
  salt: {
    id: 'salt', name: 'SALTMERE WATER', said: 'Saltmere water', level: 28,
    lives: ['saltcrab', 'brineeel', 'brined'],
    packs: [['saltcrab'], ['brined'], ['brined', 'brineeel'], ['saltcrab', 'brineeel'], ['brined', 'brined', 'brineeel'], ['saltcrab', 'saltcrab', 'brineeel']],
  },
  reef: {
    id: 'reef', name: 'THE REEF WATER', said: 'the water round the reef', level: 30,
    lives: ['reefgrafted', 'prismmoth'],
    packs: [['reefgrafted'], ['reefgrafted', 'prismmoth'], ['reefgrafted', 'reefgrafted'], ['reefgrafted', 'prismmoth', 'prismmoth'], ['reefgrafted', 'reefgrafted', 'prismmoth']],
  },
  quire: {
    id: 'quire', name: 'OVER QUIRE', said: 'the water over Quire', level: 30,
    lives: ['pageray', 'inkscribe'],
    packs: [['pageray'], ['inkscribe'], ['pageray', 'inkscribe'], ['pageray', 'pageray'], ['pageray', 'pageray', 'inkscribe'], ['pageray', 'inkscribe', 'inkscribe']],
  },
  grey: {
    id: 'grey', name: 'THE GREY WATER', said: 'the Grey Water, where the river used to end', level: 34,
    lives: ['drowned', 'ferryghost'],
    packs: [['drowned'], ['ferryghost'], ['drowned', 'ferryghost'], ['drowned', 'drowned'], ['drowned', 'drowned', 'ferryghost'], ['drowned', 'ferryghost', 'ferryghost']],
  },
  still: {
    id: 'still', name: 'THE STILL WATER', said: 'the still water behind the Still', level: 40, outer: true,
    lives: ['sitter', 'mudmourner'],
    packs: [['sitter'], ['sitter', 'mudmourner'], ['sitter', 'sitter'], ['sitter', 'sitter', 'mudmourner'], ['sitter', 'mudmourner', 'mudmourner']],
    find: {
      title: 'Two cups',
      who: 'Joss Pask, of the Still, the evening of the water',
      lines: [
        ['', 'Under the keel there is a kitchen. The lantern goes down into it. On the table are two cups, and one of them has been drunk from.'],
        ['JOSS', 'She said, don’t get up. So I didn’t. We’d both agreed on it, the not getting up.'],
        ['JOSS', 'It came in under the door as polite as anything. I remember thinking, I’ll move the rug in a minute.'],
        ['JOSS', 'And I looked at Elin, and she was looking at the kettle. And I thought, if I say it, if I say Elin, let’s go up the hill, then we were wrong all those years.'],
        ['JOSS', 'So I went and I didn’t say. I only went. I was on the wall before I turned round.'],
        ['JOSS', 'I had my own cup in my hand. I’d drunk it on the way.'],
        ['', 'One cup is full. The sea has not got into it. It is still, very slightly, warm.'],
      ],
      loot: 'secondcup',
      lootLine: 'Sera brings up the full one. Nobody drinks it.',
    },
  },
  low: {
    id: 'low', name: 'THE LOW WATER', said: 'the Low Water, over Low Sedge', level: 47, outer: true,
    lives: ['lowing', 'reedwraith'],
    packs: [['lowing'], ['lowing', 'reedwraith'], ['lowing', 'lowing'], ['lowing', 'reedwraith', 'reedwraith'], ['lowing', 'lowing', 'reedwraith']],
    find: {
      title: 'The gate at Low Sedge',
      who: 'Bess Tarry, dairy-girl, fifteen, the day of the water',
      lines: [
        ['', 'A field, forty feet down, with its hedge still on. In the corner a gate stands wide open, tied back with a hair-ribbon.'],
        ['BESS', 'Everybody ran up the hill, and I ran down it. I’d shut them in, see. I’d shut them in the night before, against the fox.'],
        ['BESS', 'It was up to my chest at the gate. They were all stood at the top end with their heads up. They weren’t making a sound. That was what did for me.'],
        ['BESS', 'I got it open. I tied it. I called them, by name, all nine, the way I do.'],
        ['BESS', 'And they came. They would come. They came down to me, into it. I’d called them.'],
        ['BESS', 'I should have gone round and called from the hill.'],
        ['', 'The iron the gate swung on is loose in the post. It comes away in the hand as if it had been waiting to.'],
      ],
      loot: 'gateiron',
      finder: ['bryn', 'Sera turns it over. It is good iron. She thinks of who would have said so.'],
      lootLine: 'Bryn turns it over. “That’s a good iron,” she says, and then nothing else until dark.',
    },
  },
  steeples: {
    id: 'steeples', name: 'THE DROWNED STEEPLES', said: 'the drowned steeples of the southern Bellwold', level: 55, outer: true,
    lives: ['steepleback', 'thedeaf'],
    packs: [['thedeaf'], ['steepleback', 'thedeaf'], ['thedeaf', 'thedeaf'], ['steepleback', 'thedeaf', 'thedeaf'], ['steepleback', 'steepleback', 'thedeaf']],
    find: {
      title: 'The last peal at Hollin',
      who: 'Jude Hollin, tower-captain, the day of the water',
      lines: [
        ['', 'Down through the louvres of a tower there is a ringing-room. Six ropes hang in it, going up. The ends have been knotted short, and then shorter.'],
        ['JUDE', 'We had it to our knees when we started. There’s a stay you stand on. You stand on that.'],
        ['JUDE', 'We rang the parish. Every name, in order, house by house up the lane. You could hear them up on the hill calling back when they heard theirs.'],
        ['JUDE', 'When it got to the ropes we tied them up a foot. When it got there we tied them again. Nobody said we ought to stop. You can’t stop in the middle of a row.'],
        ['JUDE', 'I had the tenor, and I was counting. There were four hundred and six. I made it four hundred when the lamp went.'],
        ['JUDE', 'So there’s six people on that hill who think we forgot.'],
        ['', 'On the sill, six pairs of wax plugs, set in a row by size. The smallest pair has been bitten.'],
      ],
      loot: 'ringerswax',
      lootLine: 'Sera takes the smallest pair. Someone aboard says six names, which may not be the right ones.',
    },
  },
  ink: {
    id: 'ink', name: 'THE INK SHALLOWS', said: 'the shallows of the Ink Sea', level: 64, outer: true,
    lives: ['letterkin', 'marginghost'],
    packs: [['letterkin'], ['letterkin', 'marginghost'], ['letterkin', 'letterkin'], ['letterkin', 'letterkin', 'marginghost'], ['letterkin', 'marginghost', 'marginghost']],
    find: {
      title: 'A clerk’s mistake',
      who: 'Bertram Sill, copyist, third desk, forty years before',
      lines: [
        ['', 'The bottom here is black, and pens stand in it, thousands of them, nib down, the way reeds stand. One is a different colour from the rest.'],
        ['BERTRAM', 'It was one letter. I’d like that written down somewhere, that it was only the one.'],
        ['BERTRAM', 'ASTER WEND. It came to me as ASTER and I copied it ASTRE. There was a wasp in the room.'],
        ['BERTRAM', 'It went up to be read and it was read as written. And she stood there in the Court, seven years old, waiting for them to get to her.'],
        ['BERTRAM', 'They got to the end of the W’s. She looked round at her mother. Then she looked at her own hands.'],
        ['BERTRAM', 'I corrected it that night. It takes a second. I’ve corrected it every night since, and it doesn’t take.'],
        ['', 'The odd pen has been sharpened down to a stub. Under it, cut in the black by somebody pressing very hard: ASTER ASTER ASTER.'],
      ],
      loot: 'bertramsnib',
      finder: ['linnet', 'Sera looks at the stub of it for a long time. The nib is still good. She knows whose pen it ought to go in.'],
      lootLine: 'Linnet looks at the stub of it for a long time. Then she takes the nib out of her own pen.',
    },
  },
  unsung: {
    id: 'unsung', name: 'THE UNSUNG WATER', said: 'the Unsung Water', level: 74, outer: true,
    lives: ['lull', 'brood'],
    packs: [['lull'], ['brood', 'brood'], ['lull', 'brood'], ['lull', 'lull'], ['lull', 'brood', 'brood'], ['lull', 'lull', 'brood']],
    find: {
      title: 'What the cradle was called',
      who: 'A mother of the river country, before there were names',
      lines: [
        ['', 'A cradle goes by under the boat, the right way up. It is carved from one piece, by someone who had not seen one before.'],
        ['A WOMAN', 'We didn’t call them anything. You wouldn’t. You’d only say, come here, and the one you meant would come.'],
        ['A WOMAN', 'Then people began to. They said it was so they could be found. I thought, found by what?'],
        ['A WOMAN', 'This one never came to “come here.” She lay and looked at me. Five days. I sang to her, and not the song everyone was singing. A little one. It had her in it.'],
        ['A WOMAN', 'It wasn’t a name. It was only a noise I made for her and for nobody else.'],
        ['A WOMAN', 'I put her on the water, after. I had the noise left over. I’ve still got it. I don’t know who I would give it to.'],
        ['', 'The song comes up through the planks into the soles of their feet. It has five notes, and it stops where someone would answer.'],
      ],
      loot: 'tome:t_cradle',
      lootLine: 'They have it by heart before it is out of hearing. Nobody sings the end.',
    },
  },
  unmade: {
    id: 'unmade', name: 'THE UNMADE SEA', said: 'the Unmade Sea', level: 84, outer: true,
    lives: ['notyet', 'unwritten'],
    packs: [['notyet'], ['notyet', 'unwritten'], ['notyet', 'notyet'], ['notyet', 'unwritten', 'unwritten'], ['notyet', 'notyet', 'unwritten']],
    find: {
      title: 'The one who was late',
      who: 'Somebody, ten thousand years ago',
      lines: [
        ['', 'There is nothing under the boat. Then there are footprints on it, small ones, going out, and stopping.'],
        ['SOMEBODY', 'They all went down to the shore to sing the world. I was putting my shoes on.'],
        ['SOMEBODY', 'I could hear them start. You never heard anything like it. The hills came up. There was a dog, suddenly, and it knew us.'],
        ['SOMEBODY', 'I ran. I was going to do the bit past the headland. We’d each said what we’d do. I was going to do somewhere for the dog to swim to.'],
        ['SOMEBODY', 'When I got there they had stopped. They were holding hands and crying. They said, it’s finished, isn’t it good?'],
        ['SOMEBODY', 'I said yes. It was. I never told anyone there was a piece left out.'],
        ['', 'On the last of the footprints lies a child’s coat, in no colour, with one sleeve. The other was going to be done later.'],
      ],
      loot: 'onesleeve',
      lootLine: 'It fits whoever puts it on. Pell will not look at it. “I waited for that one,” is all he says.',
    },
  },
};

/** What each thing at sea looks like as it comes, from the boat, before it is a fight. */
export const SIGNS: Record<string, string> = {
  bellshard: 'Off the bow the water shivers in rings, as it does when a bell is struck in another room.',
  belfrybat: 'Something lets go of the top of a drowned steeple and does not fall.',
  casement: 'Under the keel, down in the dark, somebody has lit a window. It is getting nearer.',
  gutterlost: 'Letters are coming up in the wake one at a time, like bubbles, and trying to stay in a line.',
  mooringwife: 'The Quiet stops. There is a rope over her stern that nobody aboard has thrown.',
  weireel: 'A long pale back goes by, and goes by, and goes by.',
  nameburnt: 'Black heads stand out of the shallows, quite still, with steam coming off them.',
  kilngolem: 'Something is walking on the bottom, and the bottom is shaking.',
  saltcrab: 'The water has gone white along one side, and ticks as it dries.',
  brineeel: 'Something has come out of its tank, and circles, looking for whoever it was guarding.',
  brined: 'An old hand takes hold of the gunwale. “I beg your pardon,” somebody says.',
  reefgrafted: 'Under the boat, something opens, like a hand, or like a rose.',
  prismmoth: 'The lantern’s light comes back off the water in seven colours, and then in one more.',
  pageray: 'A page lies on the water ahead. It is as wide as the boat, and it turns to follow her.',
  inkscribe: 'The scratch of a pen, under the hull, keeping time with the pole.',
  drowned: 'A great many people are walking along the bottom, all one way, and now they have stopped.',
  ferryghost: 'There is another boat out here, with its lamp lit, and nobody in it.',
  sitter: 'Down on the sea floor someone is sitting in a chair. They have looked up.',
  mudmourner: 'The bottom has started to cry. It comes up in clouds.',
  lowing: 'Out in the dark, a cow is calling. It is a long way from any field.',
  reedwraith: 'The reeds have grown up here through forty feet of sea, and they are all leaning toward the lamp.',
  steepleback: 'A steeple goes past on the left. A while later it goes past on the right.',
  thedeaf: 'People are shouting under the water, all together, and none of them waits for an answer.',
  letterkin: 'The sea ahead has a word written on it. It is nearly the right word.',
  marginghost: 'In small red writing, along the side of a wave: see me.',
  lull: 'It has got very hard to stay awake. Under the boat something large is going slowly up and down.',
  brood: 'The lantern’s light goes down into the water and does not get as far as it did a moment ago.',
  notyet: 'Something is swimming toward them. It has not decided how.',
  unwritten: 'There is a gap in the sea ahead, the shape of a person.',
};

/** What is said as the fight opens. */
export const LEADS: Record<string, string> = {
  bellshard: 'A piece of the Ever-Bell comes up out of the water on its edge, and stands there, ringing.',
  belfrybat: 'It comes down out of the dark with the hour in its mouth.',
  casement: 'A window comes up over the side, sash and sill and all, and someone in it raps on the glass.',
  gutterlost: 'The gutters of Vell come up over the gunwale. They are still trying to spell something.',
  mooringwife: 'She comes up the rope hand over hand. There is a great deal of rope, and some of it is her.',
  weireel: 'It comes over the side a yard at a time, and there is always another yard.',
  nameburnt: 'They wade out to the boat. They burned their names so nobody could take them, and then the water came for the rest.',
  kilngolem: 'It climbs its own shoulders out of the sea, tablet by tablet, with somebody pressed into every one.',
  saltcrab: 'It comes up the side with both claws open, and the salt creaking on its back.',
  brineeel: 'It lies along the gunwale and puts its mouth to the lantern’s glass.',
  brined: 'Someone very old is helped over the side by nobody. “I am so sorry,” they say. “Is it far, to the tanks?”',
  reefgrafted: 'She climbs aboard like someone coming in from the garden, with her hands full. Her hands are what she has them full of.',
  prismmoth: 'It opens over the mast, and there is no colour left anywhere else.',
  pageray: 'It lifts off the water, dripping, all one wet page, and on its belly the names are the wrong way round.',
  inkscribe: 'A clerk stands up out of the black water with his pen still going. He has got as far as your name.',
  drowned: 'They come up the anchor rope, slowly, all of them. They only want somebody to take back with them.',
  ferryghost: 'The empty boat comes alongside, and its lamp asks for the fare.',
  sitter: 'They have brought the chair with them. They set it down on the water, and wait to be asked how they are.',
  mudmourner: 'The mud comes up over the side, weeping, and holds on.',
  lowing: 'She comes up out of the sea as she would through a gate, swinging her head. There is a lamp lit inside her.',
  reedwraith: 'The reeds stand up out of the water, and one of them has shoulders.',
  steepleback: 'The steeple rises out of the water, streaming, and there are legs under it.',
  thedeaf: 'They haul themselves aboard shouting, with the wax shining in their ears, and hit the first thing that moves.',
  letterkin: 'The word crawls up the side. Close to, it is made of a great many smaller ones, all of them wrong.',
  marginghost: 'A note comes in over the edge of the sea, and it disagrees with you.',
  lull: 'It comes up all round the boat, as clear as a night-light. Somewhere in the middle of it somebody is asleep.',
  brood: 'They come out of the light’s edge with their mouths open, and there is singing in them, backwards.',
  notyet: 'It gets its front feet over the side. The rest of it is still being thought of.',
  unwritten: 'The gap climbs into the boat. You can see the sea through it.',
};

/** Which water a cell is, or null where there is no water to sail. */
export function waterAt(x: number, y: number): Water | null {
  const c = cellAt(x, y, 3);
  if (c.terrain !== 'sea' && c.terrain !== 'shallows') return null;
  const w = ((): WaterId => {
    // The outer waters, furthest first: past the Shoal, where the world's edge is, and down the far south.
    if (x >= 57 && y <= 6) return 'unmade';
    if (x >= 57 && y <= 13) return 'unsung';
    if (x >= 54 && y >= 27) return 'ink';
    if (x >= 43 && y >= 26) return 'steeples';
    if (c.region === 'vell') return 'vell';
    if (c.region === 'saltmere') return 'salt';
    if (x >= 32 && y >= 29) return 'still';
    if (x <= 21 && y >= 28) return 'low';
    // The story's own waters, between the islands.
    if (x <= 17 && y <= 11) return 'vell';
    if (c.region === 'downs' || (x >= 17 && x <= 29 && y <= 11)) return 'downs';
    if (x >= 29 && x <= 43 && y <= 13) return 'reef';
    if (c.region === 'quire') return 'quire';
    if (x >= 44 && y <= 13) return 'lee';
    if (x >= 54) return 'grey';
    if (x >= 22 && x <= 33 && y >= 23) return 'salt';
    return 'reeds';
  })();
  return WATERS[w];
}

/** The water a creature lives in, at sea, if it is one that is met nowhere else. */
export const waterOf = (id: string): Water | undefined => Object.values(WATERS).find((w) => w.lives.includes(id));

/** How many come up for a company of this size, by a roll of 0 to 1: one lamplighter alone mostly meets one of anything. */
export function packSize(aboard: number, roll: number): number {
  if (aboard <= 1) return roll < 0.7 ? 1 : 2;
  if (aboard <= 3) return roll < 0.35 ? 1 : 2;
  return roll < 0.45 ? 2 : 3;
}

/** The packs of a water that a company of this size can meet. */
export function packsFor(w: Water, aboard: number): string[][] {
  const sizes = aboard <= 3 ? [1, 2] : [2, 3];
  return w.packs.filter((p) => sizes.includes(p.length));
}

/** Every cell of a water, for the tests and the map. */
export function cellsOf(id: WaterId): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let y = 0; y < WORLD_H; y++) for (let x = 0; x < WORLD_W; x++) if (waterAt(x, y)?.id === id) out.push([x, y]);
  return out;
}

/** What Under-Vell keeps, once it is drowned: they were always down there; the dry tunnels had livelier things in them. */
/** (Its own level, whenever it is gone down into: it was the first thing the sea filled.) */
export const UNDER_LEVEL = 24;
export const UNDER_PACKS: string[][] = [['valvewight'], ['tagswarm'], ['valvewight', 'lineleech'], ['tagswarm', 'lineleech'], ['valvewight', 'tagswarm', 'lineleech'], ['tagswarm', 'tagswarm', 'valvewight']];

import { CODEX_FOES, Element, FOES, StatusKind } from './data';
import { BOSSES, BOSS_ORDER } from './bosses';
import { KIN, Move } from './kin';
import { REGION_LEVEL, foeLevel } from './levels';
import { bossAt, foeAt, foeInWater } from './game';
import { OLD_PLACES } from './oldplaces';
import { UNDER_LEVEL, UNDER_PACKS, waterOf } from './waters';
import { PLACES } from './world';

/**
 * The full bestiary: for every foe in the world, what it is, why it is like that, what it does to you,
 * how much of it there is, and what it is armoured with. The numbers are read straight off the fight
 * data, so the page can never disagree with the battle; the words are written here, by hand.
 */

export interface Attack {
  name: string;
  /** Short and capitalised: what kind of blow, how hard, at whom. */
  tag: string;
  /** One line on what it does beyond the numbers. */
  text: string;
}

interface Lore {
  what: string;
  why: string;
  /** Hand-written attacks: the drawn foes and the bosses. Creatures' are read off their moves. */
  attacks?: Attack[];
  /** Armour beyond DEF and RES, if it has any. */
  armour?: string;
}

const a = (name: string, tag: string, text: string): Attack => ({ name, tag, text });

export const LORE: Record<string, Lore> = {
  // ---------------------------------------------------------------- the drawn foes
  sentry: {
    what: 'A bell-ringer of the Bellwold, hollowed out until only the bell was left. It hangs a cell above its own shadow and tolls for names nobody remembers, coming down the Ferry Steps ahead of the Choir.',
    why: 'The Bellwold keeps names by ringing them. When the Choir sang the ringers backwards, the ringing kept going without them. The bell is the body now because the bell is all that still did its job.',
    attacks: [
      a('Strike', 'PHYS · ONE', 'The bell swings into one of you; the slit eye brightens first.'),
      a('Toll', 'SLOW 3T · ALL', 'A toll that drags at everyone. It needs three turns to ring again.'),
    ],
  },
  wickman: {
    what: 'A Lamplighter whose name went out with their lamp and who kept burning anyway. A wick stands where the head was, and wax runs down where the face used to be. They walk the Oil Market looking for a name to hold.',
    why: 'A Lamplighter’s whole life was keeping a flame lit for someone else. When their own name was unsung, the habit outlived the person: the flame has nothing left to light, so it burns the one holding it.',
    attacks: [
      a('Strike', 'PHYS · ONE', 'A hot, wax-heavy blow.'),
      a('Gutter', 'UMBRAL 9 · ONE', 'The flame gutters low, then unmakes a little of whoever it touches.'),
    ],
  },
  echo: {
    what: 'One phrase that outlived its person: a veil cut to a fringe, a hand lifted to a mouth that is not there. The Choir calls them up in pairs to stand in front of it.',
    why: 'When the Choir unsings someone, the last thing they said is the last thread to go. An Echo is that thread, still speaking. It has no body, only the phrase, and the habit of saying it.',
    attacks: [a('Hollow Word', 'UMBRAL 11 · ONE', 'Says its one phrase at you. It raises a hand to its mouth first.')],
    armour: 'Very little: there is not much of it to hit.',
  },
  warden: {
    what: 'A cantor of the Choir who is gone, leaving the veil and the mouth. Nine rows of veil fall from it and are replaced. It guards the Drowned Court with two Hollow Sentries and swings a censer of grey smoke.',
    why: 'The Choir sang so long that their voices stopped needing singers. The Warden is a mouth, not a speaker, which is why silence cannot touch it: there is no one in there to be made quiet.',
    attacks: [
      a('Hush', 'SILENCE 2T · ONE', 'Once a fight, at whoever has the most to cast. The censer rises first.'),
      a('Keen', 'HASTE 3T · ITS SIDE', 'Once a fight: a high note that quickens everything on its side.'),
      a('Lament', 'UMBRAL 9 · ONE', 'A grief sung at one of you. The veil goes still first.'),
      a('Strike', 'PHYS · ONE', 'The censer, swung.'),
    ],
  },
  pruner: {
    what: 'A Choir Warden Vespera keeps for gardens. Where the censer was it holds a pair of long shears ground out of orchard glass, and it walks the rows behind her cutting back whatever she has been refused.',
    why: 'Vespera does not ask twice. When a grove will not let her unmake it, she leaves the Pruner to do what gardeners do to a tree that has grown wrong: take off the new growth, a little at a time, until it is ready to be asked again.',
    attacks: [
      a('Hush', 'SILENCE 2T · ONE', 'Once a fight, at whoever has the most to cast. The veil lifts first.'),
      a('Cuts Back', 'PHYS 14, SLOW 2T · ONE', 'At whoever is warded, hastened or mending first. The shears open wide before it.'),
      a('Lament', 'UMBRAL 9 · ONE', 'A grief sung at one of you. The veil goes still first.'),
      a('Strike', 'PHYS · ONE', 'The shears, closed, swung like a club.'),
    ],
    armour: 'Like any Warden, a mouth and no speaker: silence cannot touch it. Radiant burns it; umbral and ember barely do.',
  },
  vespera1: {
    what: 'Vespera Vey as she first comes to you: a woman-shaped absence behind a long veil. The veil is her spell list. She does not want to hurt anyone; she wants to set the whole world down.',
    why: 'She heard the Choir’s secret: names hold pain as well as people, and the world is breaking under a thousand years of it. She unmade her own family to stop grieving them, and she is partly right.',
    attacks: [
      a('Refrain', 'UMBRAL 10 · ONE', 'The veil drops three rows, and a line of the Reading comes back.'),
      a('Veil Rend', 'PHYS 16 · ONE', 'The veil gathers into a blade.'),
      a('Unmake', 'SPECIAL 8 · ONE', 'Unmakes a skill, then items, then a name. She goes for the warded first.'),
      a('Unmakes the Silence', 'WHEN SILENCED', 'Silenced, she spends her turn unmaking the silence instead.'),
    ],
    armour: 'Umbral heals her. Radiant is the thing she unmakes, so it burns.',
  },
  vespera2: {
    what: 'Vespera with the veil burned away: three silhouettes fanned wide, a hole where the head was, three masks on long throats. Her second form, met in the Drowned Choir.',
    why: 'Under the veil she was never one voice. She took the Choir into herself to sing the Reading, and the Choir took her in return. The hole is where Vespera stops and the song begins.',
    attacks: [
      a('Hollow Word', 'UMBRAL 11 · ONE', 'Her steady attack, one of you at a time.'),
      a('Hollow Chorus', 'UMBRAL 15 · ALL', 'Every third turn. The Choir draws breath a turn before, and the log says so.'),
      a('Calls the Echoes', 'SUMMON', 'Brings up to two Echoes to stand in front of her.'),
    ],
    armour: 'Absorbs umbral. Immune to silence.',
  },

  // ---------------------------------------------------------------- Vell, drowning
  smoothface: {
    what: 'A citizen of Vell whose name went out with their lamp. The face has smoothed over like warm wax, but the mouth still works at a word. One still wears the baker’s apron. They shamble toward any light.',
    why: 'Unmaking goes from the outside in: colour, then features, then shape. A Smoothface was stopped halfway, when the song ended before it was done with them. What is left remembers that it had a name and nothing else.',
  },
  lampmoth: {
    what: 'Moths the size of a hand, paper-pale, drawn to held names the way moths come to a flame. The more names Sera carries, the more of them come.',
    why: 'A held name gives off light, and in Vell the lamps were the brightest thing for miles. With the lamps out, Sera’s lantern is the last bright thing, and everything that lived on that light is starving for it.',
  },
  gutterlost: {
    what: 'Names washed off their shades into the gutters, crawling back up the drains as wet, broken letters. They rear up out of the water and spell nothing.',
    why: 'When the flood lifted the names out of Vell, the water carried most of them away. Some caught in the drains and kept trying to get home. Without a lamp to hold them they cannot remember how they were spelled.',
  },
  bellhound: {
    what: 'A small Hollow Sentry that runs ahead of the bells on all fours, a bell for a head, tolling to call the rest of the pack.',
    why: 'The Bellwold’s ringers had dogs to carry messages between towers. When the ringers were hollowed into bells, the dogs went the same way, and they still run ahead to say that the bells are coming.',
  },
  shadecutter: {
    what: 'A lampwright’s apprentice gone to wick, still cutting letters into lamp-shades with a knife that leaves nothing behind. Some of them were children.',
    why: 'Apprentices cut names into shades all day and were never allowed to cut their own. When the Reading put them out they went on cutting, because it was all their hands knew, and now the knife unmakes what it carves.',
  },

  // ---------------------------------------------------------------- Under-Vell
  lineleech: {
    what: 'Fat, dark things that live in the lamp-oil lines under Vell and drink what flows through them: oil, and the memory carried in it.',
    why: 'Vell’s oil was pressed with names in it so the lamps would burn true. The leeches learned to drink both. A bite takes a skill out of you, because what they are really feeding on is what you remember how to do.',
  },
  kept: {
    what: 'One of the soft people of Old Lethe, the outlines in the light who go on with their day, gone hard: dark and heavy and crusted over with letters, standing where it stopped.',
    why: 'Lethe’s people let their names go, and became soft. But the surface held on for a thousand years, and the weight of every name it kept presses down through the stone and lands on them. Where it lands they harden. They are not angry. They are carrying something that was never theirs.',
  },
  valvewight: {
    what: 'A lamplighter fused to the valve wheel they turned for twenty years, still turning it, opening and shutting the oil to lamps that are out.',
    why: 'Some of Under-Vell’s keepers refused to leave their lines when the water came. The wheel was the last thing they held, so the wheel is what they became. Say the name on its line and it stops.',
  },
  tagswarm: {
    what: 'A cloud of loose brass tags, the kind hung on every oil line in Under-Vell with a house name stamped on it, rattling together like a swarm.',
    why: 'Each tag still has a name on it, but the lamp it fed is gone. Names that nobody reads drift together for company. The rattle is every one of them being read at once by nobody.',
  },

  // ---------------------------------------------------------------- the Reedways
  faretaker: {
    what: 'Stilt-folk of the Reedways in long hoods, with a pole and a ring of name-tags at the belt. They take a name as toll at the crossings and fight anyone who won’t pay.',
    why: 'They learned it from the Ferrymen, who take names as fares and stay neutral. The Fare-takers kept the toll but lost the neutrality: they keep what they take in jars, and stopped being able to tell a fare from a theft.',
  },
  reedwraith: {
    what: 'The shape of a drowned ferryman, woven out of reeds, standing up out of the beds and hissing when the wind goes through it.',
    why: 'Reeds grow where a body was lost. Over years they took the shape of the one they grew from, and the wind through them sounds a little like the call the ferryman used to give at every bend.',
  },
  weireel: {
    what: 'A long, pale eel that lives at the weirs, ringed all down its body with the brass tags it has swallowed over the years.',
    why: 'The weirs catch everything the river carries, names included. The eel ate what drifted down, and the names it ate stayed in it as rings. It drags you under because that is where it keeps everything.',
  },
  mudmourner: {
    what: 'A heap of river silt that weeps and reaches. It holds on to you, drags you down, and when it is hurt it cries itself whole again.',
    why: 'The silt is made of everything the river took. It mourns all of it at once and does not want to lose anything else, so it keeps whatever it can catch. Its tears are what mend it.',
  },

  // ---------------------------------------------------------------- the Ember Downs
  nameburnt: {
    what: 'Cinder’s people, charcoal-dark, cracked like burnt wood, faceless and gentle. They burned their own names into ash so that nothing could unsing them, and they fight to keep them.',
    why: 'Ash cannot be unwritten because it can no longer change. That made the Ashbinders safe from the Reading, and it also burned the faces off them. They are still people, and some can be talked down.',
  },
  ashhound: {
    what: 'Dogs made of cinder that follow the wind across the Downs and leave burning pawprints in the heather.',
    why: 'The Downs’ shepherds burned their dogs’ names with their own, so they would not be parted. The dogs kept the shape and lost the rest. They follow the wind because it smells of the fires their people went into.',
  },
  kilngolem: {
    what: 'A stack of fired-clay name tablets from the Kiln, walking. Each tablet is someone’s name. Every hit cracks one off.',
    why: 'The Great Kiln has fired so many names that its tablets started to stand up on their own. They fall on you because they are heavy with what is written on them. What cracks off them cracks off you too.',
  },
  smokewife: {
    what: 'A woman made of the Kiln’s smoke, carrying the last word of each name it burned. She breathes in, and the fire behind her dims.',
    why: 'Everything the Kiln burns gives off smoke, and the smoke keeps what the ash cannot: the last thing each name ever said. She is all those last words together, and they come out as a choking silence.',
  },
  embercrow: {
    what: 'Black birds with coals for eyes that steal lit things: wicks, lanterns, embers, Sera’s light.',
    why: 'On the Downs light means a name, and names are what everything there lives on. The crows learned to take the light without the trouble of the name. It is easier to steal a flame than to keep one.',
  },

  // ---------------------------------------------------------------- Saltmere
  brined: {
    what: 'Preserved elders of Saltmere who walk out of their brine tanks, slow and polite, apologising, asking to be put back.',
    why: 'Saltmere keeps its dead in brine so their names won’t slip. They do not slip; they also never rest. The Brined are tired and cold and would like to stop, and nobody has ever asked them.',
  },
  saltwight: {
    what: 'A crust of salt in the shape of someone who stood too long on the salt pans watching them dry, and never went home.',
    why: 'Salt keeps whatever it touches. A worker who stood still long enough was kept like everything else. The shape still remembers the work, and the salt rubbed into its blows still stings.',
  },
  brineeel: {
    what: 'An eel that lives in the brine tanks with the elders, coiling behind the glass. It guards them, and spits brine.',
    why: 'Saltmere put eels in the tanks to keep the water moving and the elders turning. Fed on brine and names for a hundred years, the eels came to think the elders were theirs.',
  },
  saltcrab: {
    what: 'A crab whose shell is grown from salt crystal and the names pressed into it. When threatened it brings both claws up and seals itself in.',
    why: 'Saltmere names its newborn by pressing a name into salt. The crabs on the pans grew their shells out of that salt, so each shell is a little library of names. It keeps them by keeping itself shut.',
  },

  // ---------------------------------------------------------------- the Glass Orchard
  grafted: {
    what: 'Gardeners of the Glass Orchard half turned to glass, with branches growing out of their arms. The branches ring when struck and bleed light.',
    why: 'The Orchard grafts the dead into living crystal trees to keep them forever. Tending the trees, the gardeners were grafted too, slowly, without ever choosing to be. They cannot stop without letting go.',
  },
  prismmoth: {
    what: 'A moth of clear glass whose wings split light into seven harmless colours, and an eighth one that hurts.',
    why: 'The Orchard is full of held light. The moths fed on it until they became prisms. The eighth colour is the part of a held name that is pain; it was always in the light, and the moth separates it out.',
  },
  shardling: {
    what: 'Glass seedlings that pulled themselves out of the ground and walk on their roots, points turned toward you, calling more of the grove when threatened.',
    why: 'The trees seed constantly. Seedlings with no one grafted into them have nothing to keep, so they go looking. They run in groups because the grove is the only thing they know how to be.',
  },
  glassfox: {
    what: 'A fox as clear as water. You only see it by what it reflects, and for a moment there is nothing there at all.',
    why: 'The foxes of the Orchard ate the fallen glass fruit until they were made of it. A creature with nothing inside to hold a name on is hard to see; it turns that into speed.',
  },

  // ---------------------------------------------------------------- Quire
  shelfgolem: {
    what: 'A bookcase of the Registry, walking, slamming its shelves. When it falls open it swallows whatever is near.',
    why: 'Quire keeps every name in a register, and the registers are kept on shelves. The oldest shelves were filled so full of names that they began to behave like the people written on them.',
  },
  inkscribe: {
    what: 'Ottilie Quaire’s clerks in ink-black collars, dipping quills and writing the party into the register as they fight.',
    why: 'The Registrar wants every name written in ink that cannot run. Her clerks have copied so long that they cannot stop. To write you down is to own a little of you, and they take it.',
  },
  censorling: {
    what: 'A small blot of standing ink with a pair of shears, broken off the Censor in the Stacks. It cuts words out of the menu until it is beaten.',
    why: 'The Registry made censors to cut mistakes out of the registers. The ink kept the job and forgot the difference between a mistake and a word. Every one of your commands looks like an error to it.',
  },
  indexcrawler: {
    what: 'A long, many-legged thing made of card files, riffling as it comes. It finds you by your name and cross-references everyone you know.',
    why: 'Quire’s index was built to find anyone at once. Left alone with nobody to look up, it started looking on its own. Being found by it means being filed, and filing takes something off you.',
  },
  marginghost: {
    what: 'A note someone scribbled in a book’s margin, still arguing with the page. It underlines things twice.',
    why: 'Ink in the margins was never registered, so it was never kept properly, and it was never let go either. It is the last of someone’s opinion with nobody left to hold it, still objecting.',
  },

  // ---------------------------------------------------------------- the Bellwold
  clapperhound: {
    what: 'Iron bell-clappers on four legs, ringing as they run, loud enough to stop your mouth.',
    why: 'When the Bellwold’s bells cracked from ringing every name, every day, the clappers came loose. They still need to strike something to make the names sound, so they run until they find it.',
  },
  thedeaf: {
    what: 'Wax-eared townsfolk of the Bellwold who can’t hear their own names any more. They hit anything that speaks.',
    why: 'Hearing every name rung twice a day for a lifetime, they stopped their ears so they could sleep. Then the bells stopped saying their names, and they could not tell. Now any voice sounds like the bells.',
  },
  belfrybat: {
    what: 'Bats that hang still in the belfries and shriek on the hour, every hour, whether a bell rings or not.',
    why: 'They roosted in the towers through a thousand years of ringing and learned to keep the hours themselves. With the bells cracked, they are the last clocks in the Bellwold.',
  },
  weightgolem: {
    what: 'A shape grown out of weight-glass, heavy and slow. Everything near it leans in, and everything it touches slows down.',
    why: 'This is the weight of names made visible: a thousand years of remembering pressed into one place until it took a body. It is not angry. It is only heavy, and you are near it.',
  },

  // ---------------------------------------------------------------- the river country
  heronthing: {
    what: 'Something that stands in the shallows, too tall, wearing a fisherman’s coat. Its neck draws back before it spears.',
    why: 'A fisherman stood so long in the river waiting that the river began to make him into the bird that waits there. His wife still sets his place at the table.',
  },
  ferryghost: {
    what: 'A ferry-boat with no one in it, drifting up to the bank with its lantern lit, asking for a fare.',
    why: 'The Ferrymen take names as fares and read them from the water. When a ferryman is unmade, his boat goes on working the river, and it still wants paying.',
  },
  hedgeecho: {
    what: 'A borrowed voice caught in a hedgerow, saying the last thing someone said on this road, over and over.',
    why: 'Echoes need something to hold on to. Out on the roads, away from the Choir, they catch in hedges and thorn. The hedge draws breath before it speaks, because it is doing the breathing.',
  },
  tollbandit: {
    what: 'Living people, cudgels and boots, who rob travellers of names and sell them to the Registry at a shilling apiece.',
    why: 'Quire pays for names, and the river country is poor. They are not monsters. They are what happens when a name becomes a thing that can be sold.',
  },

  // ---------------------------------------------------------------- after the Flood
  drowned: {
    what: 'The Smoothfaces and the Brined under the sea after the Flood, walking slowly toward the lights they remember. Bubbles rise from where the mouth was.',
    why: 'The Flood took everything that was half-held and laid it on the sea floor. They are still trying to get home, and they embrace whatever they find because it might be home.',
  },
  letterkin: {
    what: 'Loose letters crawling together into half-words on the Ink Sea, like insects. They shuffle into a word you almost know.',
    why: 'When the Registry drowned, its ink ran, and every name in it came apart into letters. The letters are trying to spell themselves back, and they use whatever they can get, including you.',
  },
  bellshard: {
    what: 'A broken piece of a bell, still ringing, drifting through the water toward sound.',
    why: 'When the Ever-Bell broke, its pieces kept the note. A bell-shard rings the last name it was ringing, and it goes to any sound as if it might be someone answering.',
  },
  reefgrafted: {
    what: 'The Orchard’s gardeners after the Flood, glass gone to coral. The coral opens like a hand, and gives off spores.',
    why: 'Under the sea the glass kept growing, but as coral. They are kept even more completely than before, and what they keep is spreading.',
  },
  unwritten: {
    what: 'An outline with nothing inside it. For a moment you can see straight through it.',
    why: 'This is what the aether looks like rising: the world not yet sung. It is not hostile. It is the shape of a thing before it has a name, and what touches it starts to lose its own.',
  },
  brood: {
    what: 'Small serpents of unsung names, the Leviathan’s young, with mouths full of words. Where there is one there are more.',
    why: 'The Leviathan is every unmade name together. Its brood are the names it has only half taken, still small, still hungry, and still calling the rest.',
  },

  // ---------------------------------------------------------------- the waters (waters.ts)
  casement: {
    what: 'A window of drowned Vell that has come away from its house with the lamp still lit in it. Whoever was sitting up at it is part of the glass now, as far as the wrists. It goes along the bottom on its curtains.',
    why: 'In Vell you put a light in the window for anyone who was out. When the water came there were people out. The ones at the windows did not like to leave, in case.',
  },
  mooringwife: {
    what: 'A mooring post, and a woman round it, and by now it is hard to say which is holding the other. Most of her is rope. She throws the end of herself to passing boats.',
    why: 'Somebody has to stand on the bank and hold the line, and it is a job you can’t put down to go and see why nobody is coming back. The rope swelled, and grew in, and she let it.',
  },
  pageray: {
    what: 'Forty or fifty leaves of the Quire register, stuck together wet, swimming as a ray swims. On its underside the names are the wrong way round, where they came off on it from other pages.',
    why: 'A clerk’s blotter takes a little of every name that is ever written down, backwards, and nobody reads it. When Quire went under, the blotters were the only pages still drinking.',
  },
  sitter: {
    what: 'Somebody from the Still, on a kitchen chair on the sea floor, with a cup of tea. Barnacles have come up over the lap. Where the face was there is an anemone, which opens when you speak.',
    why: 'They believed that if they kept still enough nothing would change, and they kept still through the water coming in at the door, and over the table, and over them. In one way they were right.',
  },
  lowing: {
    what: 'A red cow of Low Sedge with the sides gone out of her and a storm lamp hung up inside, still lit. She goes round and round over the drowned pasture, calling to be let in.',
    why: 'Someone hung the lamp there to find her by, afterwards, and did not come. She knows it is long past milking. She has been to every boat on the sea to see if it is the one with the girl in.',
  },
  steepleback: {
    what: 'A crab the size of a cart, living in the spire of a Bellwold church. The clock has stopped, the bell has not, and the weathercock turns round to look at you.',
    why: 'A soft thing on the sea bed takes whatever has a hollow in it. This one looked a long time, and found a place with room for four hundred, and is still trying to feel that it is full.',
  },
  lull: {
    what: 'A jelly as wide as a room and as clear as a night-light, trailing cot-ribbons, with a child curled up asleep in the middle of it. It rises and sinks at the speed of someone breathing.',
    why: 'Before there were names there were already lullabies. A song made for one person does not stop because the person has. It goes on looking for somebody the right size to go round.',
  },
  notyet: {
    what: 'An animal. The front half has a brave chest and a kind eye, and somebody took trouble over the knees. Behind the shoulder it is only guide lines, and three tries at a leg.',
    why: 'Out here the world was not sung to the end. This one had been begun. It is not angry about it; it looks at what you are made of, and takes the parts it was not given, because nobody told it they were yours.',
  },

  // ---------------------------------------------------------------- the Old Places
  hearthsitter: {
    what: 'A heap of hearth-ash with a glow still in it, sitting on a hearthstone in the Blank Parish where a family once sat of an evening. It leans toward anything warm.',
    why: 'In the Long Letting nobody was kept, but the warmth of a house was. A thousand years of evenings settled into the ash of one hearth, and it never learned to get up. It has no name to read; nobody gave one to a fire.',
  },
  duskvoice: {
    what: 'A hooded singer the colour of the hour after sunset, floating a little off the ground with its mouth open, singing the old song that sent the dead back into the aether.',
    why: 'Before the Holding, every parish had someone who sang its dead out at dusk. When the Choir turned the song around, this one went on singing it the right way, alone, for a thousand years. It makes you let go of things, because that is all it knows how to do.',
  },
  ashwind: {
    what: 'A turning column of grey ash with embers caught in it, and something like a face where it is thickest. It lives in the Scattering Ring on the high Downs and never quite comes down.',
    why: 'Before the Ashbinders, the Downs gave their dead to the wind from the ring on the hilltop. A thousand years of handfuls, and the wind there kept a little of every one. It isn’t anyone. It is everyone, let go of, still going.',
  },
  ringstone: {
    what: 'One stone of the hilltop ring, worn smooth and never marked, walking by rocking from corner to corner. At shoulder height there is a hollow in the shape of a hand, lit from inside.',
    why: 'The Ashbinders press names into their stones. The ring’s stones were never pressed: people laid a hand on one while the ash went, and took the hand away. The hollow is every hand that let go. It stands its ground for the others.',
  },
  scatterer: {
    what: 'A hooded figure on the hilltop with its arms flung out, a fistful of ash leaving each hand and arcing away on the wind. When the handfuls are gone it reaches into its cloak for more.',
    why: 'Someone had to throw. In the old Downs it was whoever loved the dead most, and it was meant to be the hardest thing they ever did. This one has been throwing so long it has forgotten whose ash it is, and it makes you forget things too.',
  },
  footing: {
    what: 'The foundations of a house, footings and hearthstone and the bottom three steps, standing up and walking. There is moss in its cracks and no name cut anywhere on it.',
    why: 'The Registry calls these places blank parishes and won’t map them. A house with no name over its door can’t be read back into the world, and it can’t be unsung either, so when the walls went, what was left stood up on its own and kept the place.',
  },

  // ---------------------------------------------------------------- the bosses
  wickmother: {
    what: 'Mother Aubel, the lampwright who cut half the shades in Vell, become what she cut: a crown of wicks, an apron, a knife cutting letters into the air. Her wick-men gather to her in the Oil Market.',
    why: 'Lampwrights never cut their own names, so when the Reading came there was no shade to read hers from, and no lamp to go out. She burned on without one. Only Sera knows her name.',
    attacks: [
      a('The Knife', 'PHYS 12 · ONE', 'A cut that also unmakes. The knife goes back first.'),
      a('Cuts the Air', 'UMBRAL 9 · ALL', 'Letters cut into the air, falling on everyone.'),
      a('Lights the Wicks', 'HEAL · WICK-MEN', 'Heals her wick-men by 40% and relights a fallen one at half.'),
    ],
    armour: 'Each radiant hit on her makes Sera’s lantern gutter (-6 oil). Say AUBEL after round three, and she goes.',
  },
  hourkeeper: {
    what: 'A Hollow Sentry welded to the great bell of Vell’s clock tower, above the stopped gearworks. The hands on its face move every turn.',
    why: 'The tower rang the hours for Vell. When the Reading hollowed the ringer, the bell and the Sentry fused, and it kept the hours for a city that no longer has anyone to wake.',
    attacks: [
      a('Swings', 'PHYS 10 · ONE', 'On the first and second chimes.'),
      a('Tolls', 'SLOW 2T · ONE', 'On the first and second chimes, sometimes, instead.'),
      a('The Hour', 'STORM 16 · ALL', 'Every third chime it strikes the hour on everyone. Count them.'),
    ],
  },
  hesk: {
    what: 'Hesk Fenn, Odalys’s older sister and the Kiln-mother of the Ashbinders, at the mouth of the Great Kiln with Sera’s lantern in her hand.',
    why: 'She believes ash is the only holding that cannot be undone, and she wants to keep her sister and Sera the only safe way she knows: by burning them. She means it as love.',
    attacks: [
      a('Feeds the Kiln', 'EMBER 8 · ALL', 'Drains 20 oil and drops the lantern’s flame by one.'),
      a('Brand', 'EMBER 13 · ONE', 'Sets one of you burning for three turns.'),
      a('Ash on the Wind', 'BURN 2T · ALL', 'Ash everywhere, burning.'),
      a('Kiln-hand', 'PHYS 14 · ONE', 'A heavy blow. She draws back first.'),
    ],
    armour: 'Odalys hits her twice as hard: she will not guard against her sister. At a quarter she steps back into the smoke.',
  },
  censor: {
    what: 'A living blot of the Registry’s ink, standing up between the shelves of the Stacks with a pair of shears. Where it touches a page, the names go white.',
    why: 'Ottilie made the Censor to cut mistakes out of the registers. Fed on the Registry’s ink for decades, it decided that most things are mistakes. It was only ever meant for errors.',
    attacks: [
      a('Cuts a Word', 'ERASE · YOUR MENU', 'Cuts one command (Skill, Item, Together, Name, Lantern, Defend) out of every menu.'),
      a('Blots', 'UMBRAL 10 · ALL', 'Ink thrown over the whole party.'),
      a('Drowns in Ink', 'UMBRAL 15 · ONE', 'A heavy dose of ink that silences for a turn.'),
    ],
    armour: 'Every quarter of its ink you take off gives a cut word back; radiant light restores one too.',
  },
  concordance: {
    what: 'Ottilie’s machine of brass and ink under the Ever-Bell, built to ring every name in the registers at once, with two Ink-scribes feeding it.',
    why: 'The Registrar’s answer to the Reading: if every name rings at once, none can ever be forgotten. It cannot be stopped, only made to ring less, because the people who built it cannot imagine letting a name go.',
    attacks: [
      a('Hammer', 'PHYS 13 · ONE', 'A brass hammer between tones.'),
      a('Ink Spray', 'UMBRAL 8 · ALL', 'Ink from the feed lines, everywhere.'),
      a('Every Name at Once', 'STORM 18+ · ALL', 'At five tones. +2 for every name the party holds.'),
    ],
    armour: 'Every guard in the party drops the gauge a tone; storm jars a tone loose.',
  },
  overfedkiln: {
    what: 'The Great Kiln itself after the Flood, standing up out of its own fire with a kiln-door for a mouth, shouting the last name it ate.',
    why: 'The Ashbinders fed it names for centuries so nothing could unsing them. It was fed so many that it grew a shape of its own, and it is still hungry, because names are the only thing it has ever been given.',
    attacks: [
      a('Swallows a Name', 'EMBER 10 · ONE', 'Unmakes a little of one of you and heals itself for 6%.'),
      a('Coughs Ash', 'EMBER 11 · ALL', 'Burning ash on everyone, for two turns.'),
      a('Kiln-stamp', 'PHYS 18 · ONE', 'Its whole weight.'),
    ],
    armour: 'Fire heals it. Each third you knock off crumbles away, and what is left is hasted.',
  },
  register: {
    what: 'What Ottilie Quaire, the Registrar, became after the Flood: a body of ink in a clerk’s collar, writing one name over every wall of the drowned Registry and never spelling it the same way.',
    why: 'She caused the Flood trying to make ink that could not run, because she could not bear to lose her son’s name. Now she has lost the spelling of it. She keeps writing because she cannot stop trying.',
    attacks: [
      a('Writes You Down', 'SLOW 2T · ONE', 'Whoever is written in her register is held still. The quill lifts first.'),
      a('Every Wall', 'UMBRAL 12 · ALL', 'The writing on every wall at once.'),
      a('Strikes Through', 'UMBRAL 18 · ONE', 'Crosses a name out: it hits hard and unmakes.'),
    ],
    armour: 'Below half her ink, say BENEDEK, the name off the Tollhouse wall, and she goes at peace.',
  },
  overgraft: {
    what: 'Every root of the Glass Orchard knotted into one animal on the Glass Reef. It reaches for you the way a gardener reaches for a cutting.',
    why: 'The Orchard grafted everything it loved into itself to keep it. After the Flood all of that grafting found itself in one body, and the body’s one idea is to graft more.',
    attacks: [
      a('Grafts You In', 'VERDANT 10 · ONE', 'Holds one of you and drinks 8% of their health a round, healing itself double.'),
      a('Seeds', 'SUMMON', 'Grows a Shardling off its side.'),
      a('Root-whip', 'PHYS 12 · ALL', 'Every root at once.'),
    ],
    armour: 'Storm, or any Together, breaks the graft.',
  },
  sentrychoir: {
    what: 'Every Hollow Sentry in the drowned sea, drawn to the broken Ever-Bell, ringing over one another in canon. Three bells.',
    why: 'Sentries were ringers once. Drawn to the biggest bell they ever knew, they try to ring it together, as they rang the Bellwold’s towers. In canon, they are almost a choir.',
    attacks: [
      a('Toll', 'STORM 11 · ONE', 'Each bell in turn.'),
      a('Undertone', 'SLOW 2T · ONE', 'A low note that drags.'),
      a('All Three Together', 'STORM 22 · ALL', 'At the end of any round while all three still stand.'),
    ],
    armour: 'Break one bell and the canon breaks.',
  },
  hesk2: {
    what: 'Hesk Fenn on the Kiln Island after the Flood, burning the living to keep them. Her own name is slipping: the blank is coming over her too.',
    why: 'She has burned so many names to keep them that she never kept her own. Now it is going, and the one thing she wants is the one thing she spent her life refusing: to be held by someone else.',
    attacks: [
      a('Brand', 'EMBER 15 · ONE', 'Burns one of you for three turns.'),
      a('To Keep You', 'EMBER 12 · ALL', 'Burns everyone and unmakes a little of each.'),
    ],
    armour: 'She loses 3% of herself every turn. Below 45% she asks: say HESK, and Odalys burns her name into a stone.',
  },
  voices: {
    what: 'Ione, Mabyn and Cassia, Vespera’s choir-sisters, risen in the organ loft of the Drowned Choir as three masks on long throats, singing the parts they sang at the Reading.',
    why: 'They sang the city backwards with her because she asked them to. They have been singing ever since, linked by the song, unable to stop while one of the others still carries the tune.',
    attacks: [
      a('Her Part', 'UMBRAL 13 · ONE', 'A mask opens its mouth wide and sings at you.'),
      a('Harmony', 'UMBRAL 9 · ALL', 'All three parts at once.'),
      a('Held Note', 'SILENCE 2T · ONE', 'Holds one of you on a single note.'),
    ],
    armour: 'One that falls is sung back by the others after two rounds. From round three Ilm knows their names: each one said releases her.',
  },
  leviathan: {
    what: 'A serpent of every unmade name in the world, rising out of the Ink Sea under a red eclipse, written all over in glyphs. Some of them you know.',
    why: 'Everything the Choir unsang went into the aether, and the aether gathered it. The Leviathan is not cruel; it is what forgetting looks like with all the forgotten put back in one body.',
    attacks: [
      a('Bite', 'PHYS 20 · ONE', 'Its head rears back first.'),
      a('Half-words', 'UMBRAL 14 · ALL', 'A mouthful of half-names that unmakes everyone a little.'),
      a('Undertow', 'SLOW 2T · ALL', 'The sea pulls at everyone.'),
    ],
    armour: 'Its armour is names: blows do a third while it wears them. Read a name off it to peel one away.',
  },
  firstname: {
    what: 'The first thing ever sung, curled on the floor of the aether, a thread going up off it for every name since. Enormous, and very tired.',
    why: 'Before there were names, everyone who would sang one sound together. They held it, and when they were gone the holding went on: ten thousand years. Pell was there, mouth shut.',
    attacks: [
      a('A Word of It', 'RADIANT 30 \u00b7 ONE', 'One syllable of it, at one of you.'),
      a('It Turns Over', 'PHYS 16 \u00b7 ALL \u00b7 SLOW', 'The floor of the sea moves.'),
      a('Ten Thousand Years', 'SLOW 2T \u00b7 ALL', 'How long it has been held, all at once.'),
      a('The First Song', 'RADIANT 30 \u00b7 ALL', 'Awake: it draws breath, then sings. Guard.'),
    ],
    armour: 'Blows struck alone do half; two together land in full and more. Asleep (every third turn) it lies open. It cannot be named, and fire goes out on it after a turn.',
  },
  everkept: {
    what: 'The weight itself, at the Sea’s Edge: every lamp, ash-stone, glass tree, bell, register page and salted body the world would not put down, fused into one shape that wants nothing ever to end.',
    why: 'It is not evil. It is love that would not let go, a thousand years of it. It speaks in every loving voice because every one of them helped make it.',
    attacks: [
      a('Every Page ... Every Lamp', '14-24 · ALL', 'One per phase (ink, bells, glass, salt, ash, lamps), harder each time.'),
      a('The Weight', 'PHYS 22 · ONE', 'Slows the one it falls on for two turns.'),
    ],
    armour: 'Takes 60% from anyone but the right one: each phase is weak (x2.5) to Linnet, Tollen, Wren, Bryn, Odalys, then Sera (bells and glass to storm too). Every round it takes a little from everyone, never the last of it.',
  },
};


/** A line for each creature's moves, in the order it has them: what the move looks like. */
const MOVE_NOTES: Record<string, string[]> = {
  smoothface: ['Both hands, slowly, toward your face.', 'It tries your name and gets it wrong, and some of you goes with it.'],
  lampmoth: ['It throws itself at the lantern.', 'Wing-dust that dims everything it settles on.'],
  gutterlost: ['Cold letters close round an ankle.', 'Drain-silt fills your mouth.'],
  bellhound: ['A snap of the bell-mouth.', 'It tolls, and the rest of the pack comes running.'],
  shadecutter: ['The knife cuts a letter into you.', 'It carves your name, and the carving takes it away.'],
  lineleech: ['It latches on and drinks what you know.', 'It drinks the lantern’s oil instead.'],
  valvewight: ['The wheel comes round like a fist.', 'It shuts the line, and everything slows.'],
  kept: ['It tips over onto you, all of its weight at once.', 'The names on it slide off onto everyone, and everyone slows under them, and forgets a little.'],
  tagswarm: ['Every tag rattles its name at once.', 'Too many names to think past.'],
  faretaker: ['The pole sweeps low across the water.', 'It takes its toll from your pack.'],
  reedwraith: ['The reeds hiss like a storm coming.', 'Wind through the beds, pulling at your legs.'],
  weireel: ['It coils round you and squeezes.', 'It pulls you into the water with it.'],
  mudmourner: ['It holds on, and will not let go.', 'It cries, and the silt closes over its wounds.'],
  nameburnt: ['A fist still hot from its own fire.', 'It smoulders, and so do you.'],
  ashhound: ['A bite that leaves the wound alight.', 'Embers shaken off its back onto everyone.'],
  kilngolem: ['It falls on you, all its tablets at once.', 'A tablet cracks off, and a piece of your name with it.'],
  smokewife: ['She breathes out the last words of the burned.', 'Smoke in every throat; no one can speak.'],
  embercrow: ['A quick, hard peck.', 'It snatches the light off the wick.'],
  brined: ['A cold, apologetic grip.', 'Brine-cold that gets into everyone’s joints.', 'It holds on and asks, very politely, to be taken home.'],
  saltwight: ['A blow like a falling salt-crust.', 'Salt rubbed into the wound; it stings for a while.'],
  brineeel: ['It lashes out from behind the glass.', 'A gout of brine that drags you down.'],
  saltcrab: ['A claw like a vice.', 'It seals itself in salt.'],
  grafted: ['The glass branch in its arm cuts.', 'The branch bleeds light at you.'],
  prismmoth: ['The colour that hurts, aimed.', 'Seven colours in your eyes at once.'],
  shardling: ['A spray of glass splinters.', 'It rings, and the grove walks.'],
  glassfox: ['A bite from nowhere.', 'It is simply not there for a moment.'],
  shelfgolem: ['Every shelf slams shut on you.', 'It falls open and you fall in.'],
  inkscribe: ['It writes you into the register, and a little of you stays there.', 'A line through your name: you cannot speak.'],
  censorling: ['The shears close on a word you were about to use.', 'The shears close on you instead.'],
  indexcrawler: ['The cards riffle to your name, and it comes.', 'It cross-references everyone you know.'],
  marginghost: ['It objects, sharply, in red ink.', '"Sic." It underlines you, and you slow.'],
  clapperhound: ['It rings you like a bell.', 'A clang that leaves everyone deaf and mute.'],
  thedeaf: ['It hits whatever last made a sound.', 'It shouts, and it cannot hear how loud.'],
  belfrybat: ['A shriek on the hour, at everyone.', 'Small teeth.'],
  weightgolem: ['It leans its whole weight on you.', 'Everything near it grows heavy.'],
  heronthing: ['Its beak comes down like a spear.', 'It stands so still that it gets faster.'],
  ferryghost: ['The lantern lights, and something of yours is gone.', 'The prow, hard.'],
  hedgeecho: ['It says the last words again, at you.', 'Over and over, until you cannot think a word of your own.'],
  tollbandit: ['A cudgel.', 'Quick hands through your pack.'],
  drowned: ['It holds you as if you were someone it lost.', 'It takes you down with it.'],
  letterkin: ['Half a word, flung.', 'It spells you, and leaves letters out.'],
  bellshard: ['It rings, and the water rings with it.', 'Its broken edge.'],
  reefgrafted: ['A cut from the coral hand.', 'Spores that root and burn.'],
  unwritten: ['It unsings a little of you.', 'Nothing here: no one can speak.'],
  brood: ['It bites a letter off your name.', 'It calls the rest of the brood.'],
  casement: ['The near hand comes through the pane, still flat.', 'It turns its lamp up, and yours goes down.'],
  mooringwife: ['The end of her comes across the water with a loop in it.', 'A turn round every ankle, and a good knot.'],
  pageray: ['It lies down over your face, quite gently, and drinks.', 'It peels away, and some of your name goes with it, backwards.'],
  sitter: ['It gets up. Nothing on the Still has got up for years.', 'It asks if you won’t sit down a minute, and you find you are tired.', 'It says never mind, never mind, and the barnacles close.'],
  lowing: ['The whole weight of her, as she would lean on a gate.', 'She calls to be let in, and it goes through your legs.'],
  steepleback: ['It tips the church over onto you.', 'The bell goes, inside, for a service nobody is at.', 'It draws in and pulls the door to.'],
  lull: ['A ribbon laid along your cheek, very cold.', 'A finger to every pair of lips.', 'It rocks you, and at the bottom of the rock is a long way down.'],
  notyet: ['It has seen teeth, and tries them.', 'It looks at how you stand, and then it can, and you can’t quite.', 'It thinks of legs, and for a moment has enough.'],
  hearthsitter: ['It reaches toward you as if you were the fire.', 'It sits down beside everyone, and nobody wants to get up.'],
  duskvoice: ['The old song, sung the right way round: it lifts and burns.', 'It sings you a reason to let go, and one thing you knew goes quiet.'],
  footing: ['A hearthstone, brought down like a fist.', 'The floor gives under everyone at once.'],
  ashwind: ['A gust full of ash and embers, at everyone.', 'Ash in the eyes; it slows you.'],
  ringstone: ['It leans its whole weight on one of you.', 'A hand laid in the hollow: its friends are warded.'],
  scatterer: ['A fistful of ash, thrown hard.', 'It throws at everyone, and one thing you knew blows away.'],
};

// ------------------------------------------------------------------ reading the numbers

const REGION_NAME: Record<string, string> = {
  vell: 'Vell',
  under: 'Under-Vell',
  reedways: 'the Reedways',
  downs: 'the Ember Downs',
  saltmere: 'Saltmere',
  orchard: 'the Glass Orchard',
  quire: 'Quire',
  bellwold: 'the Bellwold',
  wilds: 'the river country',
  mouth: 'the river mouth',
  sea: 'the drowned sea',
  still: 'the Still',
  inksea: 'the Ink Sea',
  edge: 'the Sea’s Edge',
};

const STATUS_WORD: Record<StatusKind, string> = {
  burn: 'burning',
  slow: 'slowed',
  haste: 'hasted',
  silence: 'silenced (no skills)',
  ward: 'warded (blows glance)',
  regen: 'mending',
};

const SPECIAL_TEXT: Record<string, string> = {
  forget: 'and unmakes: the last skill learned is forgotten.',
  unmake: 'and unmakes a little (a skill, then items, then the name).',
  snuff: 'and drains 15 oil from the lantern; at empty the flame goes out.',
  call: 'and calls another of its kind, up to four.',
  steal: 'and takes an item from the pack.',
  pull: 'and drags the target under: slowed for two turns.',
};

function upper(e: Element): string {
  return e === 'none' ? 'PHYS' : e.toUpperCase();
}

/** A creature's move, as an attack on the page. */
export function moveAttack(m: Move, note = ''): Attack {
  const who = m.target === 'all' ? 'ALL' : m.target === 'self' ? 'SELF' : m.target === 'allies' ? 'ITS SIDE' : 'ONE';
  const at = m.target === 'all' ? 'the whole party' : 'one of you';
  let tag: string;
  let text: string;
  if (m.kind === 'phys') {
    tag = `${m.element === 'none' ? 'PHYS' : `PHYS+${upper(m.element)}`} ${m.power} · ${who}`;
    text = m.element === 'none' ? `A blow at ${at}` : `${/^[aeiou]/.test(m.element) ? 'An' : 'A'} ${m.element} blow at ${at}`;
  } else if (m.kind === 'mag') {
    tag = `${m.element === 'none' ? 'MAGIC' : upper(m.element)} ${m.power} · ${who}`;
    text = `${m.element[0].toUpperCase()}${m.element.slice(1)} magic at ${at}`;
  } else if (m.kind === 'heal') {
    tag = `HEAL ${m.power} · SELF`;
    text = 'Mends itself';
  } else if (m.kind === 'buff') {
    tag = `${(m.status ?? 'buff').toUpperCase()} ${m.turns ?? 2}T · ${who}`;
    text = `${m.target === 'self' ? 'Leaves itself' : 'Leaves its side'} ${STATUS_WORD[m.status ?? 'haste']}`;
  } else {
    tag = `${(m.status ?? 'hex').toUpperCase()} ${m.turns ?? 2}T · ${who}`;
    text = `Leaves ${at} ${STATUS_WORD[m.status ?? 'slow']}`;
  }
  if (m.special) text = `${text}, ${SPECIAL_TEXT[m.special]}`;
  else text = `${text}.`;
  if (note) {
    // The note says what it looks like; the tag already says how hard and at whom. Keep only what the tag cannot.
    const extra = m.special ? ` It also ${SPECIAL_TEXT[m.special].replace(/^and /, '')}` : m.kind === 'heal' ? ` It mends ${m.power}.` : '';
    text = `${note}${extra}`;
  }
  return { name: m.name, tag, text };
}

export interface Entry {
  id: string;
  name: string;
  role: string;
  where: string;
  kind: 'creature' | 'boss';
  /** Its level: what a hero of that level meets as an even fight. */
  level: number;
  hp: number;
  def: number;
  res: number;
  spd: number;
  /** WEAK, RESISTS, IMMUNE, ABSORBS lists, already worded. */
  affinity: string;
  what: string;
  why: string;
  attacks: Attack[];
  armour: string;
  tell: string;
  /** How a boss fight goes, beyond its attacks. */
  fight?: string;
  /** Someone it was, whose name can be read off it. */
  names?: string[];
}

function affinityLine(aff: Partial<Record<Element, number>>): string {
  const weak: string[] = [];
  const res: string[] = [];
  const imm: string[] = [];
  const abs: string[] = [];
  for (const [el, m] of Object.entries(aff) as Array<[Element, number]>) {
    if (m < 0) abs.push(el);
    else if (m === 0) imm.push(el);
    else if (m > 1) weak.push(`${el} x${m}`);
    else if (m < 1) res.push(`${el} x${m}`);
  }
  const parts: string[] = [];
  if (weak.length) parts.push(`WEAK ${weak.join(', ')}`);
  if (res.length) parts.push(`RESISTS ${res.join(', ')}`);
  if (imm.length) parts.push(`IMMUNE ${imm.join(', ')}`);
  if (abs.length) parts.push(`ABSORBS ${abs.join(', ')}`);
  return parts.length ? parts.join(' · ') : 'NO FIXED WEAKNESS';
}

const CODEX_TELL: Record<string, string> = Object.fromEntries(CODEX_FOES.map((f) => [f.key, f.tell]));
const WHERE_DRAWN: Record<string, string> = {
  sentry: 'Vell and the Bellwold',
  wickman: 'Vell, the Oil Market',
  echo: 'Wherever the Choir sings',
  warden: 'The Drowned Court',
  pruner: 'The Glass Orchard, if Vespera is stopped',
  vespera1: 'The Drowned Court',
  vespera2: 'The Drowned Choir',
};

/** One foe's whole page. */

/** How a named boss takes a silence, in words, for the foot of its armour line. */
function hushLine(id: string): string {
  const b = BOSSES[id];
  if (!b) return '';
  const h = b.hush ?? 0.45;
  if (h <= 0) return ' Silence never takes.';
  return ` Silence takes ${h >= 0.55 ? 'more often than not' : h >= 0.4 ? 'about half the time' : h >= 0.28 ? 'about one time in three' : h >= 0.22 ? 'about one time in four' : h >= 0.16 ? 'about one time in five' : 'about one time in eight'}, less each time; while it holds, it has only its body.`;
}
export function bestiaryEntry(id: string): Entry {
  const lore = LORE[id];
  // Shown as first met: a creature of Act II's countries at the lowest of their levels (levels.ts REGION_LEVEL), a boss at its chapter's.
  const k0 = KIN[id];
  // A creature with no country on land is shown at its water's level (waters.ts), or at the drowned Under-Vell's.
  const water = k0 ? waterOf(id) : undefined;
  const onLand = !!k0 && k0.regions.some((r) => REGION_LEVEL[r] || r === 'vell');
  const wet = !k0 || onLand ? undefined : water ? water.level : UNDER_PACKS.some((p) => p.includes(id)) ? UNDER_LEVEL : undefined;
  // One that lives only in an Old Place is shown at that place's level, and the place is where it is met.
  const ruin = k0 && !k0.regions.length ? Object.values(OLD_PLACES).find((o) => o.fights.some((f) => f.foes.includes(id))) : undefined;
  const met = ruin?.level ?? wet ?? (k0 ? Math.min(...k0.regions.map((r) => REGION_LEVEL[r] ?? Infinity)) : Infinity);
  const level = Number.isFinite(met) ? met : foeLevel(id);
  const st = (wet !== undefined ? foeInWater(id, wet) : KIN[id] ? foeAt(id, level) : BOSSES[id] ? bossAt(id) : FOES[id]).stats;
  const base = { id, level, hp: st.hp, def: st.def, res: st.res, spd: st.spd, what: lore?.what ?? '', why: lore?.why ?? '', armour: `${lore?.armour ?? ''}${hushLine(id)}` };
  const k = KIN[id];
  if (k) {
    return {
      ...base,
      name: k.name,
      role: k.role,
      where: ruin ? PLACES[ruin.place].name : [...k.regions.filter((r) => !water || (r !== 'sea' && r !== 'inksea')).map((r) => REGION_NAME[r] ?? r), ...(water ? [`${k.regions.some((r) => r !== 'sea' && r !== 'inksea') ? 'at sea, ' : ''}${water.said} (level ${water.level})`] : [])].join(', ').replace(/^./, (c) => c.toUpperCase()),
      kind: 'creature',
      affinity: affinityLine(k.aff),
      attacks: k.moves.map((m, i) => moveAttack(m, MOVE_NOTES[id]?.[i])),
      tell: k.tell,
      names: k.names?.map(([, n]) => n),
    };
  }
  const boss = BOSSES[id];
  if (boss) {
    return {
      ...base,
      name: boss.name,
      role: boss.role,
      where: `Act ${['I', 'II', 'III', 'IV'][boss.actNo - 1]} · ${boss.where}`,
      kind: 'boss',
      affinity: affinityLine(boss.aff),
      attacks: lore?.attacks ?? [],
      tell: boss.tell,
      fight: boss.note,
    };
  }
  const def = FOES[id];
  const order = BOSS_ORDER.find((b) => b.id === id);
  return {
    ...base,
    name: def.name,
    role: def.role,
    where: order ? `Act ${['I', 'II', 'III', 'IV'][order.act - 1]} · ${order.where}` : WHERE_DRAWN[id] ?? '',
    kind: order ? 'boss' : 'creature',
    affinity: affinityLine(def.affinities),
    attacks: lore?.attacks ?? [],
    tell: CODEX_TELL[id] ?? '',
  };
}

/** Every foe that is not a boss, the drawn ones first, then the bestiary by where it lives. */
export const CREATURE_IDS: string[] = ['sentry', 'wickman', 'echo', 'pruner', ...Object.keys(KIN)];
/** The seventeen bosses, in story order. */
export const BOSS_IDS: string[] = BOSS_ORDER.map((b) => b.id);

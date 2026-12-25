# Aetherbloom: the roadmap

Everything that still has to be built, checked or decided before Aetherbloom is the whole game The Story describes: a prologue, twenty-four chapters in four acts, seven side stories and three endings, about 26 hours on the main path and 35 to 37 for a completionist.

This file is the plan of record. It is written against two sources of truth, **The Story** (the chapter plan) and **the World Bible** (the world, the cast, the bestiary and the systems), and against what the game in this repo actually does today. When a chapter ships, tick its boxes here in the same commit, and add a "Built:" note to the matching part of The Story.

How to read it:

- `[x]` built and in the game. `[~]` partly built: the note says what's missing. `[ ]` not built.
- **Beats** are the story moments a player must see, in order. **Build** is the work, as concrete as it can be: the scene type, the people, the fights, the flags, the light, the sound, the tests.
- Scene types are the ones the engine already has: a **street** (side-on walk, `src/walk.ts`), a **hall** (side-on carved gallery, `src/gallery.ts`), **tunnels** (top-down explore, `src/explore.ts`), a **plate** (a printed page over a place), a **cutscene** (bars, portraits, lines), a **battle** (`src/game.ts`), **the road** (`src/journey.ts`) and **the map** of Vell.
- Time marks (0:40 and so on) are the target play times from The Story.

---

## 0. Where the game stands

Built and playable: the prologue in full (Vell at dusk on foot, the Reading, Backwards, the run); Act I's Ferry Steps, Lampwrights' Row (the ward fight), the Oil Market (the Wick-mother) and the Drowned Court (the Warden, Vespera the Veil, the glimpse); Under-Vell (The Long Feed) with the ledger; the first halls of Old Lethe (the Letting Gallery, the Sounding Hall explored, the Kept, the round door); the road across the whole 64×36 world with fights, banter, rumours and first sightings; all sixty-three foes and all sixteen bosses (the late ones only from the codex or the road); levels to 99 with 39 skills; Nan Tolly's and Tamsin Quill's shops with spells; mana on the road and Waystones; the guide (sixteen lessons); weight on every blow; recorded sound; phone play and install.

Built since: Chapter 16, the Kiln Island (Odalys rejoins, or doesn't), the island afterwards with the side stories Cinder's Name and Tamsin's Ledger, Chapter 17, the Drowned Registry (Ilm and Linnet), Chapter 18, the Glass Reef (Wren), with Glass Seedlings, Chapter 19, the Bell Shards (Tollen), and Chapter 20, the Clear Children (Bryn; the Choir rises; the third offer), which ends Act III. Act IV: Chapter 21, the Still, with the last offer and the Release ending, and Chapter 22, the Drowned Choir, where Ilm goes and Vespera comes with them. Not built: Chapters 23 and 24 (their places, foes and bosses exist; their people, scenes and choices don't); Vespera as a guest in the party; the Hold and Bloom endings; six of the seven side stories.

---

## 1. Act I: The Lantern City (0:40 to 4:40)

### Chapter 1: The Last Lamp (0:40 to 1:10)
- [x] Waking on Lampwrights' Row, water to the knee, only Bryn and Linnet; night; the lantern's circle and the dark beyond it.
- [x] Linnet's ledger explanation ("neither visitor's name was ever on the lamps"); Bryn's "spared on a technicality"; the light costs.
- [x] The first fight: two Smoothfaces out of the dark, one in the baker's apron (named Mabry), the party alone (no Odalys in reserve).
- [x] Dace's Echo on the Lamplighters' bridge: "Sera, run." / "I am." / "Sera, run." No fight.
- [x] Ends: fire on the Ferry Steps, to the map.
- [x] Nobody to talk to on the empty Row in Chapter 1.
- [x] Test: `test_chapter1.py` (in the extra suite).
- [x] Benched at level 1 (two Smoothfaces, three heroes): won about 9 in 10.
- [ ] The Lantern meter on the walk header, so "introduced as plainly as HP" is true on the street too, not only in battle.

### Chapter 2: The Ferry Steps (1:10 to 1:55)
- [x] Odalys at the pyre barge; Hollow Sentries on the steps; Switch her in; she joins once the steps are lit.
- [x] **The Echoes come**: an Echo comes down the steps with the bells (in place of the wick-man), and once Odalys is in the light her guide card, EMBER, UMBRAL AND LIGHT, says what her fire does.
- [x] **Old Pell**, as a scene after the fight (`Walk('fare')`, night on the Steps), instead of one sentence on the plate: Pell poles out of the dark; his fare is a name; Sera has only one; Odalys pulls back her sleeve and a stranger's name surfaces on her arm like a bruise; she gives it; it fades off her arm. "That one wasn't yours." "None of them are." "Somebody has to stand downwind of you."
  - Built: portraits for **Odalys** (her wrapped arm with a name coming up through it, the red scarf) and **Pell** (a hood dark all the way in, two small lights, the pole).
  - Built: Pell's ferry comes in on the water while they talk.
- [x] Ends: Pell says someone on Lampwrights' Row is still reading; he can hear him from the water. Test `test_fare.py`.

### Chapter 3: Lampwrights' Row (1:55 to 2:40)
- [x] Ilm reading houses up out of the water; the ward fight he can't act in; houses rise on the backdrop each round he stands.
- [x] Maud's wick: if trimmed in the prologue, Ilm reads her husband's name from the glow and her face fills in for one line; "I was there."
- [x] He won't come; Aubel's workshop empty; wax trail to the Oil Market.
- [x] Maud's husband is **Ellis Ferrow** everywhere (the prologue lamp and the Row said Tomas; Under-Vell and the Leviathan say Ellis). Fixed with Chapter 1.
- [x] Maud's moment is a scene: Ilm reads the lamp ("Ellis Ferrow."), Maud's face fills in, "I was there." (Ilm now has a portrait: a hood, a long white beard with frost in it.)

### Chapter 4: The Oil Market (2:40 to 3:25)
- [x] Wick-men; the Wick-mother healing them; radiant makes Sera's lamp gutter; Name after three rounds; "Aubel."
- [x] "Oh. There it is. It suits you." is a scene with Aubel's portrait when she is given her name, before the Knife's page.
- [x] **The Lampwright's Knife** as the fight's reward: its own page after the Oil Market ("Her knife, in the ash."), the close-up of the knife on the shade, the flag `knife`.
- [x] The Book of Returned Names opens here (see side stories).

### Chapter 5: The Clock Tower (3:25 to 3:55)
- [x] **Why go up.** The Court stays dark until the clock runs (Sentries on the bridges move only on the hour). On the map the tower opens after the Oil Market and the Court after the tower: Ferry Steps, Row, Oil Market, Clock Tower, Court. The map's path runs Steps to tower to Court.
- [x] **The climb**, a street inside the tower (`Walk('tower')`), at night by lantern: the gearworks (the river in the bottom, two wheels half sunk, wet footsteps), the escapement (dry boards, the escapement wheel and anchor, the pendulum hanging still), the bell loft (louvres open on the night, the great bell). The stair climbs the whole height in the back; the header names the floor.
- [x] Sentries hovering over their own shadows, seen waiting before they're fought: two Sentries over the gearworks, then a Sentry and a lamp-moth over the escapement. The party's lines on the way.
- [x] **Boss: the Hour-Keeper** at the bell, from the climb (a boss fight that returns to the street; a loss tries again in the tower). Beating it here also clears it from the road.
- [x] **The view**: Vell almost all dark, forty-one short lines of light, the river through it, the Ember Downs red on the edge of the sky, a veiled figure on the Court's roof. "Forty-one streets lit. Yesterday it was four hundred."
- [x] The clock restarts: the wheels turn, the bell strikes one, the Sentries go back to their posts, the Court opens.
- [x] Test `test_tower.py` (extra suite); `play_act1c`/`play_act1w` start the clock before the Court.
- [x] Benched at the level a player really has at the bell (5, counted from the fights before it): the climb's fights won every time, the Hour-Keeper about 9 in 10 by the plain player. The story bench now counts every Act I level from the fights before it (Steps 2, Row 2, Market 3, tower 5, Court 5).
- [ ] The view drawn in fine print (it's cells now): rooftops with depth, the lit streets placed where the saved streets really are on the map.
- [ ] The hint that the clock matters (a line from someone on the Court's locked node, or Linnet on the map after the Oil Market).

### Chapter 6: The Drowned Court (3:55 to 4:25)
- [x] The Warden and Sentries, then Vespera the Veil; the glimpse ("Not tonight."); the turn animation.
- [x] The four offers-that-aren't are a scene in the drowned Court before the bells: Vespera's portrait facing each hero's in turn; the Court's page now only sets the place.
- [ ] **Victory**: Lampwrights' Row remembers its name. Its lamps come on all at once, Aubel's workshop among them, as an animated beat on the map (the Row's line lighting end to end), not only text. Vespera walks out across the water, downriver.

### Chapter 7: Leaving Vell (4:25 to 4:40)
- [x] The END OF ACT I plate is now a chapter: after the Court, a street at **dawn** on the Ferry Steps (the game's first), walked down from the Court's doors to the water. Opens on a quiet beat (no header, no music): the Row's lamps coming on across the water, Vespera walking out downriver, "Then it gets light."
- [x] **Ilm** sits on a step with his book shut: "You brought me a street." He joins on the Steps (the `ilm` flag moves here from the Court).
- [x] **The cost**, as a quiet beat: Sera sees the steps through her left hand; Ilm says what holds her.
- [x] **The eleven Lamplighters**, Nan Tolly among them; Sera's arithmetic; the hall's oldest flame, and the prompt from the prologue: *Trim the wick* (flag `oldest`).
- [x] **Pell's ferry**: the Vell theme plays as they leave; the lit Row a single line of light behind them, then gone.
- [x] **The first offer** on the night river, the offer system's first use (`wake` steps in the walk): the voice speaks; Z wakes Odalys while a light drains; if it runs out she answers, leaves the company (`offer_odalys`, out of every fight from then on) and her wrappings are left folded on the bench.
- [x] The act's last card changes if she went ("Four go down the river").
- [x] Test `test_leaving.py` plays both ways; `play_act1c`/`play_act1w` skip to the card.
- [ ] Sera's hand drawn see-through (the sprite's left hand, from this chapter on, fading further as streets are lost).
- [ ] Odalys's absence felt everywhere: the shop, the codex and the party talk should not list her; she is found in the Still (Chapter 21).
- [x] The Waystone nights for Act I (see 2.8): Linnet's tallies at the foot of the tower after Chapter 5, and Ilm reading aloud on the water in Chapter 7, before the voice comes (flag `night:ilm`).

### Side chapter: Under-Vell, The Long Feed
- [x] Built and playable, with the ledger, the Letting, Hesper and both choices.
- [ ] Act III: the drowned tunnels, swum by lantern; both outcomes (Ivy Ferrow's new lamp, or Hesper wax to the shoulders). Needs the Quiet's dive (Chapter 15).

### Old Lethe (from Under-Vell)
- [x] The Letting Gallery; the Sounding Hall explored; the Kept; the round door and the room of names.
- [ ] **The Kept's tier.** They are tier 2 (a company near level 18) but stand in a hall reachable in Act I. The hall's centre needs Radiance (level 34, or Tamsin's copy), so most players arrive late, but the bridge Kept can be met early. Decide: gate the bridge behind the lit hall, or give the near Kept a tier-1 variant. Bench it either way.
- [ ] Deeper Lethe (the Letting Stair, the hanging houses, the uphill canals, the soft shapes stepping aside for strangers): other ways in are the Singing Wells, the Glass Orchard's roots and, after the Flood, the drowned ways. Built as halls and tunnels in Acts II and III.

---

## 2. Systems the later chapters need
- [x] **Auto battle** (built): Q, the footer's AUTO, or the pad's Q; the company plays its own turns (`plainTurn`, the bench's player) until turned off; kept between fights.

Build each when the first chapter that needs it is built, not before.

### 2.1 Story scenes
- [ ] **A scripted-street runner.** Chapters 1 and 5 hard-code their beats in `Walk` (`wakeBeats`, `towerBeats`). Turn them into data: a list of beats with a trigger (x past, fight won, line done), lines, a fight, and a stage change, so each chapter's streets are a table, not code. Do it before Chapter 7's dawn street.
- [x] **Cutscenes from anywhere**: `src/scenes.ts` (data) played by `Walk.scene`, with figures (heroes, townsfolk, a fire, sleepers) and a drowned Court. Used for the Court's offers, Maud, Aubel and the first Waystone night.
- [~] **Portraits** for everyone who speaks in a cutscene. Built: Sera, Bryn, Linnet, Odalys, Ilm, Wren, Aubel, Dace, Maud, the baker, Vespera, Pell, Tamsin, Hesk, Cinder, the woman in ash-grey, Effie, Isk, Grandfather Salt, Hob Sallow, Ottilie, Tollen (a bell). Missing: Nan Tolly, Hesper Vane, Ysolde (she is in the Mother Pane's glass, in fine print, for now), Vespera unveiled (Act IV), the Keeper of the Still.
- [ ] **The story-flag registry.** Every choice the endings remember, written down in one place (`src/story.ts`), saved, shown in a debug hook: `wick` (Maud), `lines` (Under-Vell), `offer_odalys`, `offer_ilm`, `offer_tollen`, `offer_sera`, `salt` (Grandfather Salt), `grove` (the Glass Orchard), `ilm_name` (read into the lantern), the held and let-go counts, which memories were given to Ilm, Cinder's name, the seedlings carried.
- [ ] **Save version 2.** The save is `v: 1`; story flags, chapter, roster changes (someone left), the sea, the Quiet's position. Old saves load into v2 with defaults.
- [ ] **Chapter select for testing** (`?chapter=8`), building a plausible save for that point: level, roster, flags, inventory.

### 2.2 The offers (Acts I to IV)
- [ ] One night scene shape for all four: the party asleep, Vespera's voice to one of them, the choice to wake them before they answer. Night is required.
- [x] Ch 7 Odalys (built). - [x] Ch 14 Ilm (built). - [x] Ch 20 Tollen (built: he is rung, not called). - [x] Ch 21 Sera (built: she says her own name, or does not answer, which is the Release ending).
- [x] Whoever goes leaves the roster and is found in the Still, whole, kind and a stranger (built in Chapter 21: Odalys at the market, Ilm at the school, Tollen as the school bell).
- [ ] Every consequence listed under the chapters and endings wired to the flag.

### 2.3 The party grows to seven
- [x] **Wren Ashgraft** (joins Ch 11, built): hero def, fine-print sprite with glass to the elbows following the grove's choice, the pruning hook (swing `shears`), eleven skills by level, growth between the fighters and the casters, voice and barks, death in glass, Together gifts, the Mother-Pane Shears. Still: a lesson if any of her moves needs one; glass hands carry the lantern without burning (Act IV).
- [x] **Tollen** (joins Ch 13, built): a Hollow Sentry who remembers being a man; the bell is his body, the voice from the clapper; rings his own name at dawn. Hero def, fine-print figure (the Sentry with a warm eye and a ringer's scarf) and a bell for a portrait, His Own Clapper, eleven skills by level (Rings His Name draws every blow to him), growth slow and heavy, voice and barks, Together gifts (he guards, as Bryn does). Still: a death that is not a death until Ch 14's crack; a tome and a second weapon of his own; walk chatter.
- [~] **Vespera, guest** (Ch 22 to 24): decided by sleeves, she fights beside them on her own and is not commanded. She joins at the end of Chapter 22 (`vespera:guest`) and fights beside them through Chapter 23 (`ally: 'vespera'`: she holds one voice back a round). Still: Chapter 24.
- [ ] Switch, the party window and the bench with seven: three in the light, four waiting. Check every screen that lists heroes fits seven.
- [ ] Skills: the level table has 39 skills for five heroes; add Wren's and Tollen's, and the story-beat skills (Last Rite in Ch 16).
- [x] **The arena** (built): every fight in the game, about 2,300 of them (1,500 are the waters), played 300 times by each of thirteen players (a masher, a careless one, the plain one Auto plays, the smart one in its tempers with and without quick hands, and one who makes every move), and fitted so that careless play loses and smart play wins. `docs/BALANCE.md` is the table; `src/players.ts`, `src/sim.ts fights()` and `src/fitted.ts` are the code; `test_balance` guards it.
- [x] **Road packs with a fit of their own** (built, the polish pass after Chapter 20): a pack whose members pull against each other carries one dial (`STORY_FIT`, keys `road:<ids, sorted>@<level>`; `tune.py roadpack --flagged --runs 200`). Sixteen packs have one. 715 of 743 judged fights are inside their bands; of the 28 outside, 18 only cost the smart player too little, 2 are held by decision, and 8 are real misses (three early Vell packs a masher wins about half the time, a lone mudmourner, and four lone-Sera sea fights).
- [x] **Cutscenes timed, sound measured** (the polish pass after Chapter 20; tools in the ship-loop skill). `film_audit.py` watches the twelve standalone scenes and every chapter's opening the way a reader would: no pause over 2.4 s, no hard cut, nothing held still beyond weather for more than 1.4 s. The longer pauses inside chapters (2.6 to 6 s) each sit on an animation (the Flood spreading, the sink, the pour, the Unmaking). One thing was out: the Choir's rise ran ahead of the lines telling it, and now waits for them. `sound_audit.py` measured all 178 recordings: 47 were rewritten (silence before the sound cut, most of all a page turn that started half a second late; ends that clicked faded; takes more than 3 dB from their group brought in). `music_audit.py` measured every piece in the mix: Quire sat 6.5 dB under the other countries and is up by 3.
- [ ] Play the arena again once each new hero lands, add their chapters' fights to `fights()`, then refit.

### 2.4 Light and time
- [x] **The lantern's dark by day** (built, the polish pass after Chapter 20): past the lantern's reach a bright field goes to shade a step at a time (`SHADE` in main.ts), not to black squares; an unlit foe is a dark shape against it. Night is as it was.
- [ ] Act I stays one long night (true now). Daylight held back until Chapter 8; Chapter 7's dawn is the first.
- [ ] After Chapter 8, outdoor places follow a day and night cycle that changes **only on rests, travel and story beats**, never on a clock. The road currently turns the day as you walk; make it change on travel legs and rests instead.
- [ ] Each place is built first in its key light (the table in The Story), then a lighting layer for the others when the story sends the player back.
- [ ] Dusk kept rare: it always means Vell.

### 2.5 The sea and the Quiet (Act III)
- [x] After Chapter 15 the world map is the Flood layer (`syncWorld` sets `world.act` from the story). Travel over it by boat: **the Quiet**, Pell's ferry, a ship that can't be unmade (`Journey.quiet`, `sail`).
- [~] Sailing mode on the road: sea and shallows passable; the reef, the Ink Sea and the edge are not. Decided in the building: nothing at sea can see the Quiet (a boat that was never named). Changed on sleeves' word (2026-12-25): the lantern can be seen, so things come up to it (the waters, below); fights are on the islands. Each island opens as its chapter is built (until then Pell holds the boat off it): the Kiln Island is open (Chapter 16).
- [x] **The waters** (built, `src/waters.ts`): fourteen of them, by what is under the keel (`waterAt`), eight on the story's way (levels 22 to 34) and six outside it (40, 47, 55, 64, 74, 84; `OUTER_PAY` twice the experience). Something comes up to the lantern now and then (`Journey.comesUp`: not in the first sixteen cells aboard, not within five of the last, not while Chapter 17 is between its dives), is seen coming, and is met (Z) or let go by with the lantern covered (X, 2 light). Looking out over open water, DOWN holds the lantern over the side and calls it. Fights are the road's kind (`roadSetup.company`, `who`, `pay`), sized by `afloat` in game.ts (`WATER_PACK`, `WATER_CO`, `WATER_BY` in fitted.ts). A shore gives mana back; a loss ends at the last landing (`JourneySnap.sea`). Three wins in an outer water show what it keeps (`find:<water>`): a testimony in the codex and one thing no shop sells.
- [x] **The drowned Under-Vell's own** (`UNDER_PACKS`): Valve-wight, Line-leech and Tag-swarm, at level 24 for who is aboard. With them and the waters, every name in the Book of Returned Names is met somewhere, most as often as one likes (what was left of the audit's A3).
- [x] **Vespera beside the company goes through `Battle.hush` on bosses** (she used to hold a lone boss silent for a whole fight, and the Leviathan, the Everkept and the First Name never made a move of their own); the three refitted.
- [x] **Diving** into the aether shallows over sunken places (built: `dive.ts`): a held breath of light, drawn as the lantern emptying; something to look at on the bottom by the kind of place, and a purse the first time, kept only if she climbs out; hauled up with nothing if the light goes. Over the Oil Market it is the stair into drowned Under-Vell (alone: only the company that is there speaks). Still to do with it: the Bell Shards' own dive (Ch 19), Relighting Vell's story, Old Lethe's drowned ways.
- [~] Chapters 16 to 19 in any order (built); Chapter 20 opens after any three reunions (built: `isles.saltmere`); Act IV opens only when every companion has been found (not built).

### 2.6 Special sequences
- [x] **Timed theft** (Ch 9, built): Sera thins on screen each minute the lantern is gone while the party crosses the moor.
- [x] **The split** (Ch 12, built): play alternates between Sera breaking out of a glass cell and Linnet leading the others through the Stacks; two parties, two positions, one save.
- [x] **Menus with holes** (Ch 15, built: `gaps` in shop.ts): two of Sera's skills greyed and unusable, I— where Ilm's name was in the codex, the Lantern capped at half. They heal with the reunions: +10 to the cap per companion found (`found:<hero>`), one skill back at the first, the other at the third. The battle party window shows I— where Ilm stood and a dotted row ("someone stood here").
- [ ] **Giving Ilm back** (Ch 17): each companion picks a memory of Ilm from scenes they actually saw; needs a "scenes seen" log kept from the start.
- [ ] **Taking a turn at the rope** (Ch 19) and **Vespera's name passed one syllable each** (Ch 22): a shared beat, one input per party member, no gap.
- [ ] **Names greying out in every menu** (Ch 22) while Ilm reads each forward.
- [ ] **Reading the Leviathan** (Ch 23): built in the boss; Ilm's whole name read into the lantern needs the choice and the flag.

### 2.7 Held names and the ledger, game-wide
- [x] The ledger: held, kept in a lamp, given back, let go; the weight of names past five held.
- [ ] Doors set to a name, wick-men settled by name, Waystones and drains in every explorable place of Acts II to IV.
- [ ] The endings count what was held and let go.

### 2.8 How it should feel (docs/CRAFT.md)
The craft guide's rules, as work. Every beat in this roadmap also passes the beat test in CRAFT.md before it ships.
- [x] **Quiet moments.** The walk's `quiet` flag hides the header and hints and stops idle talk; the music stops for the beat; a held `wait` before the key line. Built for Chapter 7's dawn and Sera's hand. (Tips still to hide.)
- [x] **Offers wake by doing, not by menu.** A timed prompt: while the voice speaks, Z wakes the sleeper; a light drains as she speaks; if it runs out, they answer. Built for Chapter 7 (the walk's `wake` step).
- [x] **Names end fights quietly.** No victory music and no victory bark when the last foe goes by name: the hymn's first phrase on one bell (`given`), and the page reads GIVEN BACK with the names (Aubel, Hesk Fenn, Ottilie Quaire for the bosses that go by another name).
- [~] **The hymn as the one melody.** Built: the hymn written as three lines (`HYMN` in audio.ts); the Reading sings the first two and stops on the leading note; Backwards is the same notes last to first (`backwardsOf`); the title's music box plays it; the dusk waltz already opens on its first line; the quiet name ending plays its first phrase; the whole hymn, last line and all, is the `hymn` track waiting for the Bloom. Built since: Vespera's theme (the hymn's first lines sung backwards over a drone), Sera's (flute, in the hymn's key), Ilm's (the hymn on a bell with a cantor line), the Reedways' quote in the major. Still: each other place's quote, Hold's loop and Release's lullaby. Write the hymn as a melody (from the Reading's voice line), then rebuild the tracks from it: Backwards as the hymn reversed (computed from the same notes), Vespera's theme, Sera's (its first line), Ilm's (a cantor line under it), each place's quote of it in its own instrument. The prologue's Reading stops before the last line; the full hymn is played only at the end of the Bloom; Hold loops it short of the end; Release has a lullaby instead.
- [ ] **Trim the wick** as the gesture of the game: the prologue's prompt (built), Tobin's lamp (built as a line; make it the same prompt), Chapter 7's oldest flame, the Bloom's last prompt.
- [x] **Waystone nights.** Built: after each chapter's last fight, a short night by a Waystone with one companion doing something ordinary (`NIGHTS` in scenes.ts, played by `restAtWaystone` in main.ts): Linnet's tallies (Ch 5), Ilm reading on the water (Ch 7), Bryn teaching Linnet a barge hitch (Ch 8), Odalys rewrapping her arm, or Ilm warming his frost hands if she has gone (Ch 9), Bryn salting the stew (Ch 10), Wren talking to her glass (Ch 11), Linnet counting again without her ring (Ch 12). Each sets `night:<id>` in the order seen; `nightsSeen()` is the log Chapter 17 will read. Every chapter from here gets one.
- [ ] **The held-back colour.** A sixteenth ink, a living green, unused anywhere until the aetherblooms.
- [ ] **The player's credits.** The ledger keeps the order names were read; every ending's credits list them with what became of each.

---

## 3. Act II: The Long River (4:40 to 14:10)

Wren and Tollen join. The road already crosses this country; each chapter turns a road place into a place you arrive at, with its people.

### Chapter 8: The Reedways (4:40 to 5:25) · full day, then evening
- [x] The town on stilts, a street in day light: lit windows, hot food, children fishing off the walkways; the relief of the first daylight is the point. Built: `Walk.reedways` (mode `reed`), its own sky, far bank, houses on stilts and boardwalk; six townsfolk to talk to. Still: a second street, and the eel-cook's food doing something.
- [ ] **The river map opens**: the road from Vell to the Reedways becomes the river channel (one long channel with side-waters), random encounters, the first sense of distance.
- [~] **Tamsin Quill**: built: her scene, her portrait and boat of jars; talking to her opens her shop and comes back to the walk. Still: make her the travelling shop in every town from here. Was: already sells at the Reedways; give her the scene ("A grandmother's lullaby name, lightly used…"), her portrait, and make her the travelling shop in every town from here.
- [x] **The Tollhouse** (built: `tollhouseHall` in scenes.ts, the `tollhouse` interior lit by one lamp): a hall papered with every fare-name, in no order, never read aloud (a hall in the gallery style, its walls unreadable by design). Ilm notices no Ferryman has a name. Pell: "We've been asked."
- [~] **Rumours set the route**: veils downriver, Ashbinders on the Downs, the Registrar offering sanctuary. Built: told by townsfolk (flags `rumour:veils`, `rumour:downs`, `rumour:quire`). Still: road rumours with map marks.
- [x] **Linnet's letter** (built; flag `letter`) to the Registrar, by the Ferrymen's post (a short scene; the flag matters in Ch 12).
- [x] **Ends** (built, both ways: with Odalys gone, Hesk sees the wrappings Sera kept and asks where her sister is; she is 'a woman in ash-grey' until Odalys names her): kiln-boats tie up; a woman in ash-grey tries to buy the lantern from Pell; she sees Odalys: "Little sister. You've brought me Vell." (Hesk's portrait.)
- [~] Music: the Reedways' theme (day) built, the hymn's opening turned to the major on flute and plucks. Still: the evening variant (the night is silent for now).
- [x] **Balance**: the Reedways' creatures were tier 2 (a company near 18) but a player leaves Act I near level 6. Built: each Act II country now stands at its own level, set by when the story arrives there (`REGION_LEVEL` in levels.ts: Reedways 7, river country 9, Downs 10, Saltmere 13, Orchard 15, Quire 17, Bellwold 19); creatures fight and pay experience at their country's level, and the three Act II bosses at their chapter's (`BOSS_AT`: Hesk 11, the Censor 18, the Concordance 21, adds moved with them). Benched with `bench.py countries`; tier-3 creatures met early carry a fitted dial (fewer hero skills that early). Still: the Claystack on the Downs (0.9) and the Tank-lamprey (0.88, at its own tier too) win a little under the band.

### Chapter 9: The Ember Downs (5:25 to 6:55) · day, night raid, morning
- [x] **The Kilnhold** (built: `Walk.downs`, mode `downs`, street `kilnhold`; starts when the road first reaches the Kilnhold): standing stones pressed with ash-names, embers on the wind, a watchtower (a street by day). Hesk's case: burn the lantern in the Great Kiln and Vell is kept in ash forever.
- [x] **The raid** (built: two fights at the Downs' level, encounter `downs`; two raiders know each other only in the lantern's light), at night: the Nameburnt attack (fights at the Kilnhold).
- [x] **Cinder's camp** (built: "Ama Fenn" in ash on her hand; without Odalys, Linnet's ink):  Cinder asks Odalys to burn her a new name; it flakes off by morning (the morning shown). Odalys's creed cracks.
- [x] **The theft** (built: the Lantern drains while Hesk has it and Sera thins; Hesk's ash-hounds on the way; about two thirds comes back with the lamp): Hesk takes the lantern while Sera sleeps; the timed crossing of the moor (2.6), Sera thinning.
- [x] **Boss: Hesk Fenn at the Great Kiln** (built, level 11), moved from the road into the chapter; Odalys chooses Sera; Hesk steps back into the smoke: "You'll come home when it's your own name burning."
- [x] **Left behind** (built; flag `namestone`): the Nameburnt follow the lantern to the river and stop; Odalys prises her own name-stone out of the circle and carries it (an item).
- [x] If Odalys left at the Ch 7 offer (built): write the chapter without her (Hesk's lines change; who carries the stone; who Hesk speaks to).

### Chapter 10: Saltmere (6:55 to 7:50) · hard noon
- [x] Salt pans and brine-houses in hard noon light; the pans not drying; the preserved elders speaking slowly (built: `Walk.saltmere`, mode `salt`, streets `pans` and `cellars`; starts when the road first reaches Saltmere after Chapter 9). The pans side-on, each still water holding the sky; the wind-pump; the Brine-Houses; the tanks with an elder in each.
- [x] **Isk Marrow**, the salt-midwife (portrait). **Bryn's home**: her name in a salt-cake on the brine-house shelf (built: damp for the first time, moved to the top shelf); her sister **Effie Harrow** expecting, to be named in spring (portrait).
- [x] Isk: "The sea's coming up the river to meet us." (built: she tastes the standing water; the Brine-House waits until she has been seen).
- [x] **Grandfather Salt** (Amos Harrow) asks to be released: the choice (pour fresh water or keep him), Bryn arguing to keep him; Isk's line either way (built; flags `amos:let` / `amos:kept`; let go, he is in the ledger, LET GO; the salt comes off him as the water clears).
- [x] Bryn gets back in the boat: "If the sea's coming up the river, I'd rather meet it holding the lamp."
- [x] No boss here. Three fights at Saltmere's level (13), encounter `salt`: Pan-standers on the pans, the Brined out of their tanks with the tank-lamprey, Crystal-crabs on the jetty.

### Chapter 11: The Glass Orchard (7:50 to 9:20) · evening
- [x] Violet glass trees in low evening sun; the gardeners turning to glass from the fingertips in (built: `Walk.glassOrchard`, mode `glass`, streets `orchard` (the Violet Rows) and `motherpane` (the oldest grove); starts when the road first reaches the orchard after Chapter 10. Trees of cut-crystal lobes with faces in their panes; a grafter and **Hob Sallow** (portrait), glass to the shoulders; folk can be part glass, `FolkStyle.glass`).
- [x] **Wren joins** (built: flag `wren`, at the company's level; sixth hero, support: Tend, Prune, Petalfall, eight skills learned 16 to 82, the Mother-Pane Shears on Tamsin's boat; her glass, `env.glass`, follows the grove's choice). Her mother **Ysolde** in the Mother Pane, humming four notes; Wren speaks to her every evening.
- [x] The grafted voices saying please; no new tree in forty years (the empty bed).
- [x] **Vespera's second appearance**: "You're smaller, teacher." Wren hears the dead say yes (most of them).
- [x] **The choice**, both with a fight (encounter `glass`, the orchard's level, 15, fought in front of the grove itself):
  - Let her: the grove's keepers (the Grafted and a Shardling) come up to stop the Unmaking and the party holds them off; the grove goes clear tree by tree, Ysolde last; Wren's glass recedes an inch; those names are gone; Ysolde in the ledger, LET GO.
  - Stop her: Vespera's Echoes and **the Pruner**, a Choir Warden with glass shears (Cuts Back: physical, then Slow, at whoever is warded, hastened or mending first; immune to silence; lore page and bestiary entry). The Choir's drawn foes now grow with the level they are met at.
  - Flags `grove:let` / `grove:kept`; still to do: Ch 18 and one line of every ending.

### Chapter 12: Quire, the Registry City (9:20 to 11:40) · day; the night of the taking; hours in the cell
- [x] The city of ink: glass-roofed canals, houses papered in census pages, scribes inked to the wrist (built: `Walk.quire`, mode `quire`, streets `canal` (Ledger Canal), `registry`, `stacks`, `lanternroom`; starts when the road first reaches Quire after Chapter 11; scribes and clerks inked to the wrist with `FolkStyle.inked`; Vell's survivors queueing to be written).
- [x] **Ottilie Quaire** (portrait): receives Linnet warmly, thanks her for the letter, asks to meet the girl with the lamp. Linnet understands too late.
- [x] **The Stacks**: galleries of registers going down under the canal; Shelfbacks by day; the drowned lower levels at night, knee-deep, Ink-scribes, a Margin-ghost and an Index-crawler; the Choir's deserter records ("Ilm—, Cantor. Deserted. Unsung by order.").
- [x] Ilm admits he was a cantor, no more (flag `ilm_cantor`).
- [x] **Ottilie's diary**: Benedek's name lifted off his register page by a flood ("I cannot picture his face").
- [x] **The Perpetual Register**: the Lantern Room at dusk, the founding lamp guttering, the empty glass case and its soot-hood; the request, Sera's no; that night the order Linnet doesn't carry out; the clerks take Sera anyway (flag `taken`).
- [x] **The split** (2.6): played in turns. Sera in the glass case, the soot of her lamp going up the pipe, thinning (the room shows through her); Linnet leading the others through the drowned Stacks by the clerks' stair, fighting without Sera (the roster drops her while `taken` and not `freed`). Sera gets out by reading a junior clerk, Tam Ivers, his own name off his cuff.
- [x] **Boss: the Censor**, moved from the road into the drowned Stacks: fought by the whole company once Sera is out (flag `freed`), in front of the Stacks themselves.
- [x] Linnet's clerk's ring left on the Registrar's desk; the escape down the glass canals, the Registry's barges following toward the Bellwold.
- [x] Sera's thinning carries into the Censor fight: she starts it with health and mana taken by the case, a line in the log, and drawn see-through (`battle.seraWorn`). Solid again after.
- [x] The chapter's Waystone night: Linnet counting again below Quire, without her ring.

### Chapter 13: The Bellwold (11:40 to 13:10) · dawn and dusk
- [x] Hill towns crowded with bell towers; wax in ears; shouting; the Hollow Sentries as worn-down ringers. Built as `Walk.bellwold` (streets `belltown`, `evertower`): dusk with the towers pealing, then dawn, then the tower by day. The Deaf are the first fight; Clapperjaws on the road up; Belfry-bats, then a Weightglass and a bat on the stair. All at the Bellwold's level (19).
- [x] **Tollen joins** (2.3): rings his own name at dawn (seen at dawn), at the level of the three most seasoned of the company, and stands second in the line until the chapter ends.
- [x] **The weight-glass** in the Ever-Bell's tower; cellars full of black water; "Vespera was not lying." (Ilm says it.)
- [x] **Ilm's confession** at the bell: Vespera his student, her family, his refusal, his desertion, the storms over services. He loses one word (the good one); the sentence he said to her comes out whole, in silence.
- [x] **The key**: one whole name sung forward without a gap; Ilm has one syllable left. Sera says it.
- [x] The chapter's Waystone night: Tollen keeping the hours, ringing three very softly.
- Knowing departure: rule 7 of the craft guide says dusk means Vell. The Bellwold opens at dusk because The Story has its names rung at dawn and dusk, and the chapter needs both.

### Chapter 14: The Breaking of the Bell (13:10 to 14:10) · day going black
- [x] Ottilie arrives with the Registry barges and **the Concordance**. Linnet calls her Ottilie for the first time. Built as `Walk.breaking` (the Bellwold's mode from stage 10, in the Ever-Bell's tower a day later).
- [x] **Vespera comes to stop her**: the party fights three Ink-scribes beside the Unmaking. Vespera stands on the field behind the company and holds one voice back each round (`Battle.ally`).
- [x] **Boss: the Concordance**, moved from the road. It can't be fully stopped; Tollen says "Behind me." and goes up into the bell, and cracks. He leaves the company (`tollen:cracked`) until Act III's dive.
- [x] **Every name at once**: names over the whole page until it is all light; the bell splits.
- [x] **The Flood**: on the map, from the Ever-Bell outward, at the pace of the telling (`drawFloodMap`). The party thrown apart.
- [x] **The second offer**, to Ilm, in the water: call his name or let him listen (`offer_ilm`; he leaves the company if he listens).
- [x] The last image: Sera sinking, her lamp the only light, getting smaller. END OF ACT II.
- Until Act III exists, the road stays open after the plate as it was before the bell, so the game can be saved. The playable world does not flood yet.
- [ ] **The second offer** (2.2): Vespera's voice to Ilm alone, as they sink.
- [ ] Last image: Sera sinking, her lamp the only light, getting smaller. END OF ACT II.

---

## 4. Act III: The Unwritten Sea (14:10 to 22:05)

### Chapter 15: The Shoal (14:10 to 14:55) · overcast, then dusk
- [x] Sera alone on a rock in a grey sea, weeks later; the menus with holes; the Lantern capped at half (2.6). Built as `Walk.shoal` (the Bellwold's mode from stage 20, street `shoal`); it follows the end of Act II directly.
- [x] **Vespera beside her**, veil lifted, not hostile: asks what Vell's lamps looked like from the river at dusk; the player chooses which of three true things Sera tells her (`lamps:order`, `lamps:colour`, `lamps:hands`, kept for later); the scene ends at dusk. She offers nothing.
- [x] **Pell's secret**: the Ferrymen are the First People who wouldn't be named; the aether can't unmake what was never made. "It's very quiet, child. I wouldn't recommend it."
- [x] **The Quiet** becomes the ship (2.5). The sea of islands opens.
- [x] "I can't hold all of it. I can hold them."
- [x] Opens side stories: Relighting Vell (once Linnet is found), The Last Hour.

### Chapter 16: The Kiln Island (open, about 1:30) · an ash-pale day, no wind
- [x] The Downs as an island of standing stones (built: `Walk.kilnIsle`, street `kilnisle`, the Bellwold's walk mode at `bellStage` 30; landed on by sailing the Quiet into it, `Journey.isles`); the Ashbinders burning everyone the sea brings in, the fading living too (the line, the Ashbinder with the slate, the man who is "not using it"; thin figures).
- [x] Odalys gone back to Hesk; the blank skin past her shoulder; forty-one names since the water. Sera arrives as she unwinds her arm at the Great Kiln. A three-way choice of what Sera says (`kiln:downwind`, `kiln:ilm`, `kiln:wrappings`).
- [x] **Boss: the Overfed Kiln**, wired into the chapter, at the sea's level and sized to the company (`bossSetup.level`, `bossSetup.company`, `seaFew`, `SEA_FIT`). Odalys's fire feeds it, so she counts as half a fighter there. Benched (`scripts/tools/seabench.py`): Sera alone 73%, Sera and Odalys 77%, a company of four at level 28 88%.
- [x] **Hesk's request**, played as a fight that is not one (`bossSetup.asking`, `Battle.asking`): Hesk does not act and cannot be struck down; only Odalys saying her name ends it; no marks, no experience. The first chosen holding.
- [x] Odalys rejoins (`found:odalys`, at the company's level) with **Last Rite** (`t_lastrite`: raises a fallen friend at half and gives back what was unmade).
- [x] If Odalys took the Ch 7 offer: Hesk takes her own name unasked; Sera fights the Kiln alone; the chapter plays without the rejoin; the wrappings are left under MERRIN FENN.
- [x] Opens side stories: Cinder's Name and Tamsin's Ledger, both built (section 7), on the island afterwards.
- Decided in the building: **the sea's level** is `seaLevel(islands done)` = 22, 24, 26, 28, because the islands are open in any order. What Sera lost (two skills, half the Lantern) comes back by islands been to, not by companions found, so a company that answered the voice can still finish. Under the island's pale sky the lantern's dark in a fight comes down by shades instead of black squares.
- [x] **The island afterwards** (`Walk.kilnAfter`, `bellStage` 31): landed on again with the company walking behind; Hesk asking; the line sat down; Pell's boat is the way off.
- [x] The smoke fight, the Kiln, the asking and the raiders afterwards are in the arena (`sim.ts fights()`), for every company that can reach the island.

### Chapter 17: The Drowned Registry (open, about 1:55) · under the glass, by lantern
- [x] Sunken Quire; ledgers floating under the glass roof (built: `Walk.drowned`, the Bellwold's walk mode at `bellStage` 40 over Chapter 12's `registry` and `stacks` streets, flooded; begun by diving over the Drowned Registry).
- [x] **Ilm as a voice, a book and a scatter of frost**, reading floating pages; doesn't know the party ("I am as far as I, and then the page is wet").
- [x] **Giving him back**: each of the company enters one memory in his book; Sera's is chosen from what the player saw (`reg:gave:row|water|bell`; the ferry needs `night:ilm`, the Bell needs `confession`). `found:ilm`; his name is whole in the menus.
- [x] If Ilm took the Ch 14 offer: the book lies shut on the water; the chapter plays without him.
- [x] **The Perpetual Register**: one name on every wall, never spelled the same way; Ottilie as ink at the far end of the Stacks.
- [x] **Linnet** at a clerk's desk, inked to the elbow, copying; she knows the spelling and it was never the spelling. Rejoins (`found:linnet`) beside Sera when the Register turns round.
- [x] **Benedek's name** on the Tollhouse's back wall, in tide-mark, filed by date (a landing: `tollhouseBenedek`; Pell comes up himself). The chapter is two dives with the Tollhouse between (`reg:linnet`, `reg:benedek`; the sea marks where to go).
- [x] **Boss: the Register**, at the sea's level and the company's size (`SEA_FIT.register`; benched 63 to 88% across companies of two to six); at half her ink Linnet reads "Benedek"; "Oh. Of course. Benedek."; her ink runs out into the canal.
- [x] Ilm half-gathered is drawn (`regGatherAt`): a sleeve from the hand that holds the book, a shoulder, then the rest, with frost and wet pages coming in; he stays where he was given back for the length of the scene.
- [x] The Register is in the arena, for every company that can reach her.

### Chapter 18: The Glass Reef (open, about 1:15) · dusk, at low water
- [x] The orchard as a glass reef, waded (built: `Walk.reef`, `bellStage` 50 over Chapter 11's `orchard` and `motherpane` streets with the sea in them; landed on by sailing into the reef); the gardeners as its coral; Wren rooted beside the Mother Pane.
- [x] **What Chapter 11 decided**: let go (`grove:let`), open water, glass seedlings, Wren glass to the wrists, the Pane clear and empty; kept, overgrown and humming, Wren glass past the elbow and hard of hearing, Ysolde in the Pane.
- [x] **Boss: the Overgraft**, at the sea's level and the company's size (`SEA_FIT.overgraft`); what it seeds is scaled as it is; **Wren as an ally** (`fight.ally: 'wren'`, `Battle.allyHolds`) prunes grafts and shardlings. Benched after it was brought up (2026-12-12): Sera alone 44%, two 91%, four 59%, five 54%.
- [x] **Ysolde asks** (kept), or Wren hums the four notes herself (let go); she cuts the graft with her glass hand; her hands stay glass (`wren:hands`, for Act IV). `found:wren`.
- [x] Glass Seedlings (side story, section 7): built.
- [x] **The reef afterwards** (`Walk.reef(…, after)`, `bellStage` 51): waded again with the company, no fights; Wren says Ysolde's name at the Pane.
- [x] The Overgraft is in the arena, for every company that can reach the reef. Sera alone cannot break a graft by thought (no storm, no one to stand with): that fight wants quick hands, and is listed as a known miss in `test_balance`.

### Chapter 19: The Bell Shards (open, about 1:15) · grey day, low water
- [x] The Ever-Bell in pieces about a rock, each shard humming a street; Tollen drifting, ringing at random, his name forgotten (built: `Walk.shards`, `bellStage` 60, street `shards`, which is the Shoal's rock and stump with the bronze lying on it; landed on at a Bell Shards island cell).
- [x] **The dive**: two pieces of Tollen's town are on the rock; the crown is down the deep side, a dive made from the walk and back to it (`walk.request = 'dive'`, `diveBack`, `Walk.diveDone`).
- [x] **Boss: the Sentry Choir**, at the sea's level and sized to exactly who is aboard (`SEA_FIT.sentrychoir`, `SEA_BY`). Decided by sleeves: a lone Sera meets all three bells like anyone else, and the canon rings for her.
- [x] **Taking a turn at the rope**: each of the company rings TOL. LEN., with a line of their own. "Thank you. It's very loud in here when it's quiet." Tollen rejoins (`found:tollen`).
- [x] The Sentry Choir is in the arena, for every company that can reach it. Alone, Sera meets all three: quick hands win 92 in 100, thought alone 58, Auto 32, careless play 4. Pressing Attack still wins 13 in 100, because alone the right thing to do is nearly the only thing to do (a known miss, listed in `test_balance`); the fight turns on how many blows the first bell takes, and no size of it puts every player in band.
- [x] The patched bell has its own voice (`audio.toll('patched')`: the recorded bell struck low, twice, on every pull of the rope); Sera's knuckles on Tollen are the same bell small and dry (`'knuckles'`).
- Still to do: the shards afterwards.

### Chapter 20: The Clear Children (about 1:15, after any three reunions)
- [x] Saltmere's island; babies born clear; names sliding off (built: `Walk.clear`, `bellStage` 70, streets `pans` and `cellars`; landed on at a Saltmere Island cell once three islands are done). The pans are drawn under an evening sea, to the Brine-House rise.
- [x] **Bryn at the doors** with Isk, weeks of shifts; her sister's baby clear; Bryn has stopped saying the name. Decided in the building: there is one fight, the night's tide (two salt-wights and a salt-crab), and Bryn is in the company from there; the doors open only after it.
- [x] **Sera tries to name a child**; it won't hold, but the lantern flares brighter than since the prologue. Decided in the building: the name is Lowen, and Bryn has to be asked for it; Isk names a boy first, to show how it goes; where Amos was let go (Chapter 9) the last child keeps her name longest. From here the Lantern's cap and Sera's skills are whole again (`gaps`).
- [x] **The understanding**, said by whoever the player brings: Ilm, else Wren, else Odalys, else Bryn herself.
- [x] **The Drowned Choir rises** at the river's mouth, rose window lilac against a darkening sky (`Walk.rise`). The tide leaving the doors is what frees Bryn to go.
- [x] **The third offer** (2.2): to Tollen, that night ("You could stop ringing"). A said name does nothing for a bell: he has to be rung, inside sixteen seconds (`thirdOffer`, `offer3`, `offer_tollen`). If Tollen has not been found, the offer is owed (`offer3:owed`) and is made on the water the night Chapter 19 ends. END OF ACT III (`act3End`).
- [x] The tide is in the arena for every company that can reach it (five), fitted by who is aboard (`SEA_BY`).
- [x] Polish: the Choir rises whole, spire first; the salt-boxes are cradles, with the child's head an outline on the pillow when clear and a face when named.
- Still to do: Saltmere afterwards (the island can't be walked again once the chapter is done); Tollen in the Still if he took the offer (2.2).

---

## 5. Act IV: The Bloom (22:05 to 26:35)

### Chapter 21: The Still (22:05 to 22:50)
- [x] The island explored in full (the bible's "The Still, explored"): white houses, swept paths, a market where nobody haggles, a school that teaches nothing about before (built: `Walk.still`, `bellStage` 80, street `still`, one street 568 wide; landed on at the Still once `ch20` is done and all four islands are; nothing is fought).
- [x] The baker from the prologue, smiling, apron clean, his six names forgotten. His letter is from Rue, the youngest of the six.
- [x] Anyone who left the party lives here and doesn't know them; they can be spoken to (`gone:odalys`, `gone:ilm`, `gone:tollen`).
- [x] **Quest lines**:
  - [x] **The Letters**: three of this morning's are for this street (the baker, Mr Corwin Hale, the schoolmistress). Each is read aloud or left on the sill (`letter:<who>:read|left`), and what was done is kept if the company goes back to the boat.
  - [x] **The Two Gardeners**: Corwin and Anselma Hale. Decided in the building: their story is the second letter, which she wrote to him the night before they took the offer.
  - [x] **The Children's Map**: Old Lethe in chalk on a roof slate (`st:map`). Still to do: what the map opens.
  - [x] **The Keeper of the Still**: Annis Kell, one of forty-one, nine years. Her husband is the man at the stall.
  - [x] **Linnet's ledger**: four of them are in it; tell them, or close the book (`ledger:told`, `ledger:kept`). Only if Linnet is aboard.
- [x] **Vespera says the word**: "The Aetherbloom is coming..." The company answers with the third thing from Chapter 20.
- [x] **The last offer**, to Sera (2.2): she is alone on the step; sixteen seconds to say her own name. Not answering is the Release ending at once (`release`, plates `release` and `credits`, then the title; nothing is written but `seen:release`).
- Still to do: music of its own for the Still (it borrows the Letting's) and a lullaby after the Release credits (they end in silence); what the letters and the ledger change in the endings; the Still afterwards.

### Chapter 22: The Drowned Choir (22:50 to 24:20) · final dungeon, part one
- [x] The risen cathedral (built: `Walk.choir`, `bellStage` 90, streets `nave`, `undercroft`, `loft`; landed on once `ch21` is done), the bible's lower floors as things to find:
  - [x] **The Undercroft** (Lethe's shapes; the frieze of the releasing song, with seed coming up: `ch2:releasing`).
  - [x] **The Turning** (the cantors' reasons for the Holding, in their own hands).
  - [x] **The Organ of Names** (its pipes go down through every floor into Old Lethe).
  - [x] **Ilm's cell** (the primer, every name written both ways; his book is it with the backward lines cut out).
  - [x] **The First Score** (points east over the Ink Sea: `ch2:score`).
- [x] **Every chapter comes back** on the climb: wick-men from the Row keeping a Waystone (a rest: `walk.request = 'rest'`); Dace's Echo on the great stair (a fight; it carries his name: `walk.fight.names`); the Nameburnt holding the stair (Ama with them, naming each other, if `cinder:held`); Tamsin in the narthex: "End of the world. Prices are firm." Decided in the building: the wick-men and the Nameburnt are on the company's side; the Sunken are what is fought.
- [x] **The three voices** at the organ loft; named, they stop. Without Ilm, Linnet finds their names in the roll.
- [x] **Boss: Vespera, the Choir** at the rose window (the drawn foe `vespera2`, fitted by who is aboard: `SEA_BY`).
- [x] **Ilm's last words** (`ilm:last`; he leaves the company for good). Decided in the building: "every menu" is the walk going grey, Sera's own name in the header with it. (If Ilm took the offer: `unmade:all`, nobody holds them.)
- [x] **Vespera's name, sung forward**: VES, PER, A, Sera, then Bryn, then Tollen's bell (`wake` steps with a short window; a gap starts it again). Without Tollen, Sera sings the last. She joins as a guest who fights on her own (decided by sleeves: `vespera:guest`).
- [x] The Choir's fights are in the arena for all eight companies that can reach it, and fitted.
- Done in Chapter 23: Vespera fighting beside the company; what `unmade:all` changes in the Ink Sea (pieces of the company's names wash up, and Sera keeps them: `ink:kept`). Earlier note: what `unmade:all` changes in the Ink Sea.

### Chapter 23: The Ink Sea (24:20 to 25:35) · red eclipse
- [x] A black ocean under a red eclipse (its own light, neither day nor night): islands of loose letters, Letterkin, the brood, the clear water. A walk (`Walk.inkSea`, `bellStage` 100, street `inksea`), landed on from any sea cell beside the Ink Sea once the Choir is done (`isles.inksea`).
- [x] **Boss: the Leviathan**, with the reading: Dace ("Sera. You ran."), Aubel, Ellis Ferrow, Ilm's whole name (told `ilm:last`, it carries OSSIAN VAEL ILM; read into the lantern: flag `ilm_name`; not there if Ilm took the offer), Vespera's family (her grief comes back: `vesp:grief`). Names read off it are kept (`read:<id>`, from `Battle.readOff`).
- [x] Odalys's arm's names on the Leviathan: with Odalys in the company it carries the forty-one (`forty_one`), she reads them herself, and her scene after (`odalys:said`).
- [x] Opens side story: The First Name (`first:open`, at the clear water). Built (section 7).
- [x] The Ink Sea's fights are in the arena for the four companies that can reach it, Vespera beside each, and fitted. The first fight was three unmakers with an all-silence; the fitter pinned at its clamp, so it is two Letterkin.

### Chapter 24: The Aetherbloom (25:35 to 26:35)
- [x] The Sea's Edge, landed on once the Ink Sea is done (`Walk.edge`, `bellStage` 120, street `edge`): the aether rising past the end of the shingle with blooms of light opening in it, Pell at the boat, a last fire with whoever is left of the company, Vespera.
- [x] **Final boss: the Everkept**, Vespera fighting beside them. Its layers now give to Linnet, Tollen, Wren, Bryn, Odalys and Sera (bells and glass to storm too); a companion who took an offer leaves that layer giving to nobody. Every round it takes a little health from everyone, never the last of it. Fitted for the four companies to a harder band of its own (`bands.py FINAL`).
- [x] **The choice** at the lantern: Vespera's offer as a voice to refuse (not refused, it is Release); refused, Hold or Bloom.

---

## 6. The endings

Each is a full ending with its own credits; Bloom is the intended one; none is a punishment.

- [x] **Hold** (built; Vell shown in words, with its last image on the plate at the Ferry Steps): every held name back at once; the Everkept settles; Vell on its delta as it was the evening of the prologue, lit, Aubel in her workshop, the baker's six names. Vespera sings her family's names every year, every year the first. Last image: Sera on the Ferry Steps at dusk; behind her Isk holds a clear child whose name won't stay. Silent credits.
- [x] **Release** (built, from Ch 21 or the lantern): from Ch 21 or the lantern. The party stops knowing one another mid-sentence; a calm empty sea. Last image: Pell poling the Quiet alone; the party walking past each other on the Still's street. Credits in silence, then a lullaby.
- [x] **Bloom** (built; the player trims Sera's own wick, a prompt that waits as long as it takes): Tollen's last forward reading (Wren says the names if Tollen left); Odalys burns her wrappings (her arm stays kept if she left at Ch 7); Linnet closes her ledger into the lantern; Wren holds the lantern when Sera's hands go clear; Sera lets it go out: "Hold the light steady. Everything else is arithmetic." / "I did the arithmetic."
- [x] **Bloom epilogue, one year later** (built, on the delta street, with lettered flowers and the new lamp): the aetherblooms on the delta; Isk names Bryn's niece Sera, and it holds; Odalys gives Pell back his own name; the Bellwold tree says Ilm's whole name (if read into the lantern) or the wind says Ilm; Vespera sings once and lets the year close; a single new lamp at dusk with a name the player never sees.
- [~] **Choices that colour every ending** (built in Hold and Bloom: the grove, Grandfather Salt, Maud's wick, Ilm's name, Vespera's grief, the First Name; still: Under-Vell's lines, held and let-go counts): the grove (seedlings in every last shot, or the reef singing under the credits); Grandfather Salt (a flower in the Bloom crowd, or still talking in Hold); Maud's wick (at the Hold window and the first Reading); Under-Vell's lines; held and let-go counts.
- [~] **Credits** (built: a credits page per ending, silent after Hold, the lullaby after Release and Bloom; still: names sweeping from Vellish): a credits scene (names in Vellish sweeping to English), the music per ending, and the sound and art credits already in `public/sfx/CREDITS`.
- [~] After the credits: return to the title. Built: `seen:<ending>` is kept and nothing else, so Continue finds the sea before the Edge. Still: the ending marked on the save slot.

---

## 7. Side stories (about 8 to 10 hours)

- [x] **Relighting Vell** (built): the forty-one streets lit the night Vell fell (`vellStreets()`, cells of Drowned Vell), marked on the sea as lamps (`journey.streets`); a dive on one (`Dive.relight`) cuts Linnet's names into its three lamps with Aubel's knife, on the held breath, kept even if hauled (`relit:x,y:n`); each street fills the Lantern and, before Ch 20, raises its cap by one; the forty-first lights Aubel's door, and a dive on the Row brings up Aubel's Shade (`sera_shade`, `shade`). Changed in the building: it opens when Linnet is found with her ledger (Ch 17), and the 41 are streets of three lamps each.
- [x] **The Book of Returned Names** (built): a page per foe given its own name back (`returnedCount()`, twenty-four pages; thirty-eight names, all of them met in a fight), the count on the road's and sea's panel and in the ledger; Given Back at ten, Remembered at eighteen, First Light for the full book (`bookSync`). What each one lost (`src/returned.ts`, thirty-eight) lies in their country, marked § from the Oil Market: found by looking around on the road, or by a dive after the Flood where the country is shallows; a found name (`trace:<id>`, `isTraced`) is read the moment its owner is lit and can be given back at two thirds of its health rather than two fifths. The codex's THE BOOK tab has a page for each.
- [x] **Tamsin's Ledger** (Ch 16, built): the one line she can't read; the jar under Ashby Rood (a dive with something particular in it, `Dive.quest`); the fare on the Tollhouse wall (a landing, `tollhouseLedger`); "Posy"; she pours out the grief jar. Reward: the Jar of Grief leaves her shop, and the Empty Jar and A Lullaby Name are put out (`tamsin:done`). Changed in the building: three places (the island, the drowned hamlet, the Tollhouse) rather than three islands, because only one island is open.
- [x] **Cinder's Name** (Ch 16, built): the Nameburnt's fire on the island afterwards; one fight; the name tied to the one thing each of four still does every day; a night away; the morning without the lantern. `cinder:held`; her name plate reads AMA. Reward: the raiders join the Ch 22 fight in full (the flag is kept for it).
- [x] **Glass Seedlings** (Ch 18 if released, built): three seedlings in the bailing-tin (`seed:have`), planted on the Kiln Island on foot (`seed:kiln`), on the Shoal (`shoalSeedling`, any shore of its island) and at the Tollhouse (`tollhouseSeedling`); the sea marks the three; `seed:done`. Reward: the planted ones are drawn where they were put; `seed:done` is kept for the line in every ending. Changed in the building: three places, the ones that can be landed on so far, rather than every island.
- [x] **The Last Hour** (built): the Clock Tower marked on the sea from Ch 15, climbed instead of dived (`startLastHour`); three scenes (`lastHourClimb`, `lastHourVision`, `lastHourChime`): the clock wound all the way round, the hour Vell fell seen from the Court's doors, Mother; the chime as the skill The Hour (`t_hour`, `lasthour`).
- [x] **The First Name** (after Ch 23, built): sailing back onto the Ink Sea once `first:open` goes down through the clear water (`Walk.firstName`, `bellStage` 110, street `deep`); Pell's story; the threads; the first name curled and breathing; let it sleep, or wake it. Superboss `firstname`: blows alone do half and Together lands in full and more (`Battle.together`), it sleeps every third turn, wakes at half and sings after drawing breath, cannot be named, burn goes out after a turn. Benched at 80, 90 and 99 for the four companies, judged at 90 (`bands.py SUPER`), with a bestiary page. After: held in the lantern (`first:held`) or let go (`first:let`); `first:done`, and the Quiet dives over any open water (`Dive` kind `deep`).

Hooks kept for later, nothing decided: **the Sea's Edge** and **the Unmade Sea**.

---

## 7b. The Old Places (harder on purpose, for grinding, testimonies and loot)
sleeves' direction (2026-12-09): regions throughout that are harder on purpose, so a player grinds to learn more of the story from other people's points of view and earns better weapons, spells and wearables; each with all-new enemy types; each sounding like itself with the same dread. Built on the World Bible's Ruins (from the Long Letting).
- [x] The system (`oldplaces.ts`, `Walk.oldPlace`): stepping onto one from the road goes in; a company far below it is asked at the door; fights at the place's level every visit; the first time, the testimony (the place as it was, told by someone who was there) and gear no shop sells; a Testimonies tab in the codex; music `oldplace` and `letting`; `bench.py countries` benches each place's creatures at its level.
- [x] **The Blank Parish** (river country, level 16): Hearth-sitter, Dusk-voice, Footing; Ysel's testimony (singing her mother out, the Long Letting); the Dusk Mantle.
- [x] **The Scattering Ring** (the Ember Downs, level 18): Windborne, Scatterer, Ring-stone; Hesk's testimony (at twelve, carrying her father's ash up to scatter, and putting the lid back on), closed by Odalys if she is there and by Ilm if not; the tome *The Scattering* (storm on every foe, then Slow), learned on the spot by Odalys, Ilm or Linnet; its own music for the memory (`scattering`). Heard of from an Ashbinder child on the Downs road or the kiln-keeper in the Kilnhold.
- [ ] One in each country, about 6 to 8 levels above the story there, three new creatures each, a testimony and one piece of gear (a weapon, a wearable or a tome) each. Testimonies planned: a Ferryman the night they were asked for their names (a Choir-road under the Reedways); young Ottilie the night the flood lifted Benedek's name (Quire); a salt-wife of Saltmere; a gardener in the Orchard; a ringer in the Bellwold; Vespera before she was the Choir (a Singing Well, down into Old Lethe).
- [x] Found by walking onto it, or heard of from the right person (built for the Blank Parish: a Registry surveyor on the road in the Reedways and river country, and the Ferryman in the Reedways); heard of, it is marked on the road's map with a '?', and with an 'O' once found.
- [x] No rest inside an Old Place: health and mana carry between its fights (`oldRun` in game.ts); `benchOldRuns(runs, under)` in sim.ts plays whole runs (at level about 90% won, 5 under about 30 to 45%, 8 under under 20%).
- [x] Each Old Place fights in its own air and on its own ground (`field` in `oldplaces.ts`): the Parish's still air, the Ring's ash gale; the fight is drawn in the place's own street (`Walk.backdrop`).
- [x] Beaten in an Old Place: the closing page offers BACK TO THE ROAD; it waits for them. Its fights pay marks by its level, half again for the grind.

## 8. Art, sound and music
- [x] Every move has its own look (`looks.ts`, 211 moves, 29 motifs, none alike; `test_looks` keeps it so).
- [x] **The lit look** (`src/lit/`, on by default with fine print): a real scene printed in letters; springs for every pose, a drawn shape for each of the 29 motifs (`motifs.ts`), moving cloud, reflections, props on every street (`street.ts`), bodies for all the named bosses (`cast3.ts`) and for the eight sea creatures (`cast4.ts`). The rest of the ordinary creatures are still puffed out from their own paintings (`relief`): giving each a body is the next step for the look. Print is still there behind LIT, and is what a machine without WebGL2 gets. `test_lit`.
- [x] **The road waits for Odalys:** J on the map is shut until the Ferry Steps are lit, and no morning comes on the road before Chapter 8. `test_roadgate`.
- [x] **Optimised** (docs/OPTIMISATION.md): about a third of the time per frame it took, with the same picture.

- [ ] Places of Acts II to IV as walkable places (streets, halls, tunnels), each in its key light first. The battle sets for them exist (`docs/media/set-pieces.png`); the walkable streets don't.
- [ ] Portraits (see 2.1).
- [ ] Wren's and Tollen's battle sprites, poses, deaths, weapon strokes and spell effects; Vespera's guest sprite.
- [ ] The Pruner, the shelf-golems' Stacks variant (check the bestiary has them), Cinder.
- [ ] The Flood animation on the world map (Ch 14); the Drowned Choir rising (Ch 20); the red eclipse sky (Ch 23); the aether rising at the edge (Ch 24); the aetherblooms (epilogue).
- [~] Music: built, each country's theme on the road (the Reedways, the river country, the Downs, Saltmere, the Orchard, Quire, the Bellwold), the Downs' theft and Hesk at the Kiln. Still: the Reedways evening, the Flood, the sea, the Still, the Drowned Choir, the Ink Sea, the Edge; the ending themes (silence, the lullaby, the Bloom). Today's tracks: title, dusk, reading, backwards, run, map, battle, boss, victory, defeat.
- [ ] Sound gaps: magic is all synthesised (add recorded layers under the big spells); a soft print sound per voice while lines print; wooden doors and gates (stone doors are done); water lapping and diving; bells at a distance for the Bellwold; glass for the Orchard; the ferry's pole.
- [ ] Recorded footsteps on new surfaces: reed boards, salt crust, glass, ash.

---

## 9. Balance

- [ ] Bench every new story fight at the level a real player has by then: Act I 1 to 5, Act II up to 20, Act III up to 40, Act IV up to 60. Add each to `bench.py`'s story set.
- [x] Chapter 1's Smoothfaces (level 1); the Clock Tower climb and the Hour-Keeper (level 5).
- [ ] The Kept's tier (see Old Lethe).
- [ ] Re-bench and refit after Wren, Tollen and Vespera join.
- [~] Check the level curve against the chapter times: will a player who doesn't grind reach about 20 by Ch 14, 40 by Ch 20 and 60 by Ch 24? If not, move the curve, not the bosses. Built for Act II: countries' levels rise 7 to 19 in story order, so the road's own fights carry a player from Act I's 6 toward 20; check it with real XP once Chapters 9 to 14 have their story fights. Acts III and IV still use the creatures' tiers.
- [x] The First Name as the post-game wall (level 80 and up): the outer waters are the way up to it.

---

## 10. Phone

- [ ] Play the whole of Act I on a real phone (sleeves' install); write down what goes wrong.
- [ ] Touch for every new scene: the offers' wake-or-sleep choice, the split's switching, the rope, the dive.
- [ ] Lesson cards readable on a phone held sideways.

---

## 11. Code and tooling

- [ ] Split `src/main.ts` (about 4,150 lines): scenes into their own modules (map, plates, walk glue, battle glue, results), keeping `__aether` hooks.
- [ ] The scripted-street runner (2.1) replaces `wakeBeats` before the third chapter street.
- [ ] The story-flag registry and save v2 (2.1).
- [ ] Chapter select for tests (2.1), so a test for Chapter 19 doesn't have to play to Chapter 19.
- [ ] Suite time: about ten and a half minutes now; it will grow with every chapter. Run chapter tests in parallel browsers, or split into act suites.
- [ ] One test per chapter (`test_ch05.py` …) checking: the scene order, every fight starts and ends, every choice's flag, errors [], text fits and glyphs exist.

---

## 12. The order of work

1. ~~Ship Chapter 1~~ done.
2. ~~Chapter 5 (the Clock Tower)~~ done.
3. ~~Chapter 7 (Leaving Vell) and the offer system~~ done.
4. ~~Act I polish: Pell's scene, the Echoes, the Knife, portraits, quiet name endings, the Court's offers, Maud, Aubel, the first Waystone night~~ done. Left small: the Row lighting up on the map (Chapter 7's opening tells it), Sera's see-through hand, Odalys's absence in the shop and codex.
5. Story-flag registry, save v2, chapter select.
6. Act II in order, Chapters 8 to 14, bringing in Wren (Ch 11) and Tollen (Ch 13), the day cycle (Ch 8), the timed theft (Ch 9), the split (Ch 12) and the Flood (Ch 14).
7. The Quiet and the sea, then Act III (Chapters 15 to 20, any order), with the side stories that open there.
8. Act IV (Chapters 21 to 24), the Still's quests, the Drowned Choir's floors.
9. The three endings, the epilogue, the credits.
10. The First Name, and whatever is left of the side stories.
11. Balance pass over the whole game; a full play on a phone.

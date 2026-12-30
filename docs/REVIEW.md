# The full review (December 2026)

Every line of `src` was read (36,000 lines in eight parts), every finding was checked against the code before
anything was changed, and the suite was run on the result. This page is the record: what was fixed, and what was
found and left, with the reason. The left list is the to-do list for the next polish pass.

## Fixed

### Things that could lose or break a game
- **Closing the codex while walking started a new prologue and wiped the game.** It goes back to the same walk now.
- **The Keeper's door under Vell could not be reached on foot.** The only tile beside it was oil channel. There is a
  plank there now. (The test had been placing Sera on the channel.)
- **A codex rehearsal replaced the fight in hand**, and its results page then ran the real fight's ending (it could
  skip Act I to Chapter 7, or pay a road boss's reward). A rehearsal is refused while a fight is in hand, and it now
  leaves purse, pack and ledger exactly as they were.
- **Loading a save inside Chapters 11 to 13** copied that chapter's flags into the loaded game during the fade (Sera
  could go missing from every fight).
- **The rehearsal of Vespera, the Choir never ended** once she fell.
- **From Chapter 8 on, the road could not be saved on.** X on the road opens the menu: save, load, or back to the
  map of Vell.
- **A new game in the same sitting kept the old road** (position, rumours, beaten bosses).
- **The Court and the Clock Tower could be re-entered once lit**, replaying their chapters and moving the story back.
- In the written world with fine print off, any creature drawn in the open crashed the frame.

### Battle rules
- **Defend never guarded.** The guard was dropped at the end of the same action that raised it, so nothing was ever
  halved, the tide never spared anyone, and the Concordance's "every guard dampens it a tone" could not happen.
- A boss or hero burned down at the start of a turn was stood up again by Regen; the fallen now keep no statuses.
- A dead boss could be healed back (the Overgraft through its own graft) and still took its round.
- The Wick-mother relit wick-men who had been given their names back.
- Hesk stepping back into the smoke was scored as her name given back ("GIVEN BACK: HESK FENN", bonus experience).
- Silenced creatures went on casting if they had any physical move at all.
- Together > Shield put the taunt on the wrong hero when Tollen was the guard.
- Luck made its owner easier to crit. It is the striker's luck now.
- Worn guards replaced a hero's own resistance (Tollen in the Frost-Hem took more storm); they stack.
- The Overfed Kiln crumbled the same third again and again, and it and the Censor could miss a threshold.
- Under-Vell and hall fights were fought at the level of the last chapter fight until the page was reloaded.
- Drawn foes met in a later country paid experience as if they were level 4.
- Auto battle aimed self-only heals at other people.
- Standing again after losing to the Censor gave Sera her full health back; an Old Place retry was a rested one.
- Tollen's Toll and the Hollow Sentry's Toll shared an id, so every Sentry's Toll was drawn with Tollen's look.
- Attack after backing out of Name or Together said the name, or did the team move.
- Two keys in one frame could run a results page twice (a skipped fight, a reward paid twice).

### The world
- Each Kept group in the halls of Lethe was fought twice in a row.
- The names panel behind the round door never said its two closing lines.
- Four errands stood in the field beside their hamlet; walking into the world's edge counted as a step; before the
  Flood the river mouth drew the Flood's own drowned at level 57.
- The road counted only Sera, Bryn, Linnet and Odalys (after she had gone) for its level, mana and talk.
- Tags, the board, the tallies and both doors under Vell were drawn as blank wall.

### Sound and the shell
- Plain hits were silent wherever the recorded takes could not load (older iPhones, a first offline start).
- Sound is now unlocked on lifting a finger, which is what a phone's browser accepts, and resumes after a call.
- Rain piled up unseen on the road map, the shop and the codex (hundreds of thousands of drops in an hour), then
  hitched the next fight. Wind-borne leaves were spawned sixty a second and culled before they crossed a tenth of
  the page; they cross it now.
- Music skips what it missed after a stall instead of playing it all at once.
- The offline cache: the game now opens with no signal after one visit, not two; a bad page can no longer be kept as
  the start page; old bundles are dropped; recorded sound and icons are refreshed in the background.
- A phone had no way to open the ledger. The pad has an L.
- Tamsin's boat swapped a chapter's music for the map's until the chapter ended.
- Nine named speakers printed in the narrator's voice. They have their own.

### Words and pictures
- Bryn was "he" in the Hesk scene. Things are looked at and people talked to. Names keep their own capitals.
- Portraits lit up for Wren, Tollen, Ottilie, Hob Sallow, Effie, Isk and Grandfather Salt when they speak.
- Odalys stood a row above the street, and Tollen three; they stand on it.
- Seven heroes fit the results page; the sixth follower stays on the page; the ledger scrolls past eleven names.
- What Bryn says in the grove follows what was chosen for Grandfather Salt; Wren can be spoken to before the
  shardlings come.
- Per-frame waste removed in the turn-order strip, the ink ramps, the world map's cell cache, foe sprites and two
  streets.

### After the review (sleeves' calls)
- **Silence works on named bosses, by each boss's own chance.** The Wick-mother more often than not; Hesk and the
  Hour-Keeper about half the time; the Censor about one time in three; the Leviathan and the Everkept about one in
  four or five. Each silence that takes makes the next less likely on that boss, so none can be held silent. While
  it holds (two of the boss's own turns, always) the boss has only its body: a plain blow, none of its moves. The
  Choir's mouths (the Warden, the Pruner, Vespera the Choir), the Sentry Choir and the voices never take it. Every
  boss's bestiary page says how it takes a silence.
- **Under-Vell and the halls of Lethe remember.** Their flags are kept in the saved story (`uv:dry:`, `uv:drowned:`,
  `lethe:`), and what has been seen of the tunnels is kept with the save. Coming back down, nothing is said twice,
  lit Waystones are lit, opened doors are open, read walls are read. Saves from before this are carried forward from
  what the story already knew. The drowned Keeper is gone from her wheel if she cut her own line.
- **Music.** The three tracks whose parts drifted (the Reedways, the Old Places, the letting) are squared. Every
  piece now fades in (2.2 s; a short win or loss sting comes in at once) and fades out (3 s) while it is still
  playing, and a new piece comes up under the old one. Coming back to a piece that is still fading turns it round.
- The Echo's page no longer states a rule the battle does not have.

### After the mechanics audit (December 2026)
- Opening the codex during a rehearsal and leaving it after played the rehearsal's ending for real (it could skip Act I
  or throw a chapter's walk away). The codex goes back to the page it was first opened over.
- NEW GAME wrote over the game's own save, the only one some players have. It is copied to an empty slot, or asked about.
- The Book of Returned Names could not be filled: three of its names are on creatures no fight has. Ten, eighteen and
  twenty-four pages now.
- Hesk, asking, could be beaten or burned to death, and Auto did it. Only her name ends it; Auto leaves it to Odalys.
- A name a boss fight gives the player can always be said in it, whatever the ledger did with it; a name given to a boss
  is given back, and stops weighing.
- A lost fight gives back the Lantern's light. A retried rehearsal of Vespera is Vespera. Rehearsals after the Flood have
  the company their chapter had. The end of an act is autosaved.
- After the Flood the Quiet no longer sails into the Blank Parish on foot, nor finds Tamsin's stall in open water.
- A lit street fought again does not play its story again. Tomes are sold only to whoever is there. The Keeper's door
  always offers Tobin's name once it has been read.

### After the second full check (26 December 2026)

Every file read again, a simulated player sent through all twenty-six walks sixty times each, a monkey at the keys, and
tens of thousands of random fights.

- **The game could stop for good.** Any one thrown error ended it, since the next frame was asked for last. It is asked for
  first now. Two ways to do it are gone as well: Z on Tamsin's empty WEAPONS page, and Auto taking a turn with a menu open.
- **The road lost its steps.** TITLE from the pause page, or a tab closed in a fight, went back to where the road was last
  entered. Every step is kept now. A damaged save is mended as it is read, and whatever is whole in it is kept.
- **A fight could take a chapter's place**: one rolled on the very step into it. None is rolled there now.
- **The Bloom ending** never said what became of Linnet, Wren and Tollen a year later. It does.
- **People in the wrong place**: Wren in two places on the reef, Effie in the cellar while up on the pans, Ilm speaking at
  the Blank Parish before he had joined, and in the carved halls after he was lost.
- **Fights**: a boss felled by three guards at once died three times; a foe felled by an answered blow still stole, or stood
  up again; the Overgraft's shardlings outlived it; Auto read every name it held to a boss before striking.
- **On a phone**: the page sits inside the notch and the home bar; the full-screen key no longer leaves it cut off with no
  way back; stillness no longer freezes a fight; long names and costs fit their tiles.
- **Figures that jumped** in a single frame (the Wick-mother's blow, Ilm's hands in every spell, Odalys's scarf, and seven
  others) move there instead.
- **Offline**: an update cut off half way used to leave the game shut until the next time online. The last whole version opens.

### Every frame looked at (28 December 2026)

The whole game was filmed by riding along with its own tests (`shots/filmtest.py`): every chapter, scene, hall, dive, fight and page, 2,190 pictures kept and looked over, then fixed and filmed again.

- **Houses you could see through**, in the first street of the game: the page took any wall painted in the sky's ink for sky, and clouds went by through it. Every street is built solid now, and so is every room, hall and hill.
- **The old flat look is gone**: the switches, the drawings behind them, and about 9,000 lines. 23 sculpted faces take the place of the flat portraits.
- **Faces hidden by the dark** in Chapter 1 and the run home: the lantern's circle was drawn over them.
- **Small creatures stood off among the trees** in the chapters' own fights, placed by the tops of their heads. Their feet are on the ground.
- A boss's name could not be read against a pale sky. Vespera's head was cut off by the top of the page when she fights beside you. The prologue's page dots lay over the caption.
- **A key pressed in the very frame a turn begins** was lost. It counts.
- Taken away by the phone and given back, the picture did not come back in a fight. It does.

### The deep check (29 December 2026)
Eleven readers and players went over the released game: all of `src` again, every word, 2,322 fights by random and by plain play, and about
twenty hours of random play by keys, mouse and finger. What was mended:
- **F held the whole game still and nothing said so** (three people found it apart): she could not walk and nobody spoke. It says so now, any key
  or touch ends it, and it cannot be done where nothing is going on. With E, Tab and the first face being built in the middle of the first talk
  (mended the day before), these were the four ways the first conversation could freeze.
- **The map of Vell could stop dead** after a long sitting: the picture on the page was thrown out to make room for another.
- A slow click on somebody, or E a few steps too soon, talked to nobody. On a phone a touch on the page did nothing outside a fight.
- An old tab, put away, wrote over a newer save. TITLE dropped a chapter without a word. Under Vell was not kept when a phone closed the page.
- The First Name could not be left once woken; every chapter's lost fight has a way out to the title now.
- One key too many as a landing talk ended took her off seven of the islands again.
- Burning names multiplied what a fight teaches. A name given back in a lost fight stayed given.
- Bloom's held hymn answers a key after ten seconds. A slow machine shows fewer pictures of the same world, not a slower world.
- Echoes and recordings are handed over in small pieces; the music stops when the page is put away; the one-file game finds its sounds wherever it is opened from.
Left: switching everyone in and out in one turn teaches them all, at no cost.

## Found and left

These change how the game plays or looks, or are bigger than a fix. Each wants a decision.

**Rules**
- A blow's rider still lands when the blow is turned aside, misses in the dark, or the target is immune.
- Anything a unit casts on itself loses a turn at once (Vow's Ward 3 is 2).
- Under Vell, ambushes roll as if the tunnels were always lit (Sera's own lantern counts as a lamp).

**Under Vell and the halls**
- The name pickers show four or five names and silently drop the rest.

**Pictures**
- On a machine with no WebGL 2 there is no picture at all now, only the words, and the game says so.

**Text**
- "It mends 18" on a bestiary page is the move's power, not what it gives back. (Its two neighbours here, a magic move
  tagged PHYS and the Old Places' creatures' blank "where" line, are fixed.)
- No tome can be learned by Tollen.

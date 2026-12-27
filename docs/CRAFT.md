# How Aetherbloom should feel

This is the craft guide for the story's big moments. It covers how a beat is written, lit, scored and played so that it lands. It draws on games that are remembered for moving their players, and turns what they do into rules for this game.

Every chapter, side story and ending in [ROADMAP.md](../ROADMAP.md) is built against it. The Story's section "How it should feel" carries the same rules in story terms.

## What the great ones do

**One feeling per moment, and cut everything else.** Fumito Ueda called his method on Ico and Shadow of the Colossus *design by subtraction*. You start from the single feeling the work must produce and strip away whatever doesn't serve it, whether that's interface, stats, dialogue or furniture. The empty rides between colossi are the game's conscience, not padding: they give the player time to feel the weight of what they're doing.

**Victory can be sad.** Ueda's team at first took the mournful music after a colossus falls for a bug. That music is why each kill feels like a small death and not a triumph.

**The controls can carry the loss.** In Brothers: A Tale of Two Sons the player steers both brothers at once, one per hand. After the older brother dies, the player buries him with one hand only, and then has to press the dead brother's button to make the younger one swim. NieR: Automata ends by asking the player to delete their own save so a stranger can finish. The game doesn't stand for sacrifice there; the player makes one. In What Remains of Edith Finch, Lewis's story is played as the dull, repeated chore of a cannery job while his daydream grows over it. Each time, the mechanic is the meaning.

**Goodbyes land after care.** Spiritfarer is a game about ferrying spirits to the afterlife. You cook for them, build them rooms and learn what they like, then walk them to the door and hug them goodbye. Most of the spirits were based on people the developers knew. The grief comes from the ordinary days spent together before it, not from the farewell scene.

**One melody, carried everywhere.** Nobuo Uematsu built Final Fantasy VI on leitmotifs, Wagner's method. Toby Fox runs a handful of themes through nearly every track of Undertale, sometimes slowed until you barely recognise them, so each return carries everything the earlier ones did. To the Moon keeps coming back to one piano piece, "For River," in different forms. In Journey, a solo cello carries a single theme through the whole emotional arc, and the levels were reshaped around the music.

**Plant a small thing early and pay it off at the end.** In Final Fantasy X, Tidus teaches Yuna to whistle so he can find her if they're separated. The scene is light and funny. One of the game's last images is Yuna alone on a pier, whistling, after he has faded. The farewell itself is brief: a few words, then she runs through him. It doesn't explain itself.

**Colour as the arc.** Gris starts grey, and each colour comes back to the world as its heroine moves through her grief.

**"That was your life."** Richard Rouse's name for the montage near an ending that shows the player the moments they actually lived through. It's powerful because the moments belong to that player.

## The rules for Aetherbloom

### 1. Every beat has one feeling, and what doesn't serve it is cut
Before a beat is built, write its feeling in one word: *loss*, *relief*, *dread*, *tenderness*, *shame*. Then for that beat:
- The walk's header, the hints and the tips go away. The party says nothing it doesn't need to.
- Music plays only if it serves the feeling. Silence is an instrument too.
- Hold a silence of 2 to 3 seconds before the line that matters (a `wait` in the script).
- The line that matters is short, usually under twelve words. Nobody names the feeling ("I'm so sad") or explains what just happened.

### 2. Holding on is something you do; letting go is what happens if you do nothing
This game's theme, built into its controls:
- **The offers.** When Vespera's voice speaks to someone asleep, the player can wake them while she speaks: a prompt and a draining light. If the player does nothing, they answer her, and they go. Nobody is taken by a menu choice.
- **The lantern** costs light to use and runs down by itself.
- **Names in the ledger** stay held until the player chooses where to put them.
- **The Bloom.** The last act is the gesture the player was taught in the prologue (rule 5).

### 3. A name given back is not a victory fanfare
When a fight ends with a name (the Wick-mother, a wick-man, the voices, the Register), no victory music plays. The foe gets one line. Then the Reading's melody plays once on a single instrument (rule 4), and the results screen shows the name that was given back.

### 4. One melody: the Reading
The hymn at the Reading is the game's one melody: *lamp by lamp we read you home, the river keeps what we let go, say the name and it stays lit*. Every other theme is built from it.
- **The Backwards song** is the hymn run in reverse, which is what Vespera does to Vell.
- **The places** quote it in their own instruments, and every country sounds like itself with the same dread under it: nothing resolves, and somewhere a note leans against the chord. Built: the Reedways (flute over a semitone that never settles, the Tollhouse bell), the river country (far bells, open fifths and a flat sixth), the Downs (a low voice over a drone), Saltmere (the unresolved second line picked high and thin like salt), the Orchard (dry bells pulled out of shape by tritones), Quire (a pen-scratch beat, a clerk's counting plucks, the hymn in even notes with no breath), the Bellwold (tolled on a deep bell). The road plays the country it's in.
- **Vespera's theme** is the hymn reversed, sung by one voice. **Sera's** is its first line. **Ilm's** is a cantor's line beneath it.
- **The prologue's Reading is cut off before the last line**, so the player never hears it end. It's heard whole only once, forward, at the end of the Bloom. In Chapter 22, Vespera's name is sung forward to the hymn's tune. In the Hold ending it loops without ever reaching the last line. Release has no hymn at all, only a lullaby.

### 5. A gesture taught early, paid off late: trimming the wick
In the prologue, Maud asks Sera to trim her husband's wick, and the choice prompt reads *Trim the wick*. The same small act comes back:
- Under-Vell: Tobin's lamp, if the lines are kept.
- Chapter 7: before she leaves Vell, Nan Tolly asks Sera to trim the hall's oldest flame. Sera does, and leaves it to the eleven.
- The Bloom: the last prompt in the game is the same two words, *Trim the wick*, and the wick is Sera's own.

### 6. Ordinary nights before the losses: Waystone nights
After each chapter's last fight, the company rests at a Waystone for one short night scene, a few lines with one companion doing something ordinary:
- Bryn salting the stew
- Linnet doing her tallies
- Odalys rewrapping her arm
- Ilm reading aloud to whoever's still awake
- Wren talking to her glass
- Tollen ringing softly so as not to wake anyone

Nothing happens in them, and that's the point. They are the "memories the player actually saw" that Chapter 17 offers to give Ilm back, and they come back in the Bloom.

### 7. One colour is held back until the end
One ink (the aetherbloom colour, a soft living green the palette doesn't have yet) is used nowhere in the game until the Bloom epilogue's flowers. Light carries the arc the rest of the way:
- Act I is one long night.
- Chapter 7 has the first dawn.
- Chapter 8 has the first full daylight.
- Dusk always means Vell.

### 8. The credits are the player's own
In every ending the credits list each name the player read into the ledger, in the order it was read, with what became of it: held, kept in a lamp, given back or let go. Every player's list is different, because it's their record.

### 9. Restraint at the end of things
Farewells are short and are not explained afterwards. Ilm's last words, Sera's last line and Tollen's last ring all end and are left alone: no lingering camera, no line from someone else telling the player how to feel.

## The beat test

Before any beat ships, answer:

1. Its one feeling, in one word.
2. What was cut for it.
3. Which form of the melody plays, or why it's silent.
4. Its light.
5. What the player's hands do, and whether that act means something.
6. What earlier moment it pays off, or what later one it sets up.
7. Its key line, and whether it's under twelve words.

## Sources

- Fumito Ueda on design by subtraction and the sorrow of the kill: [Game Developer](https://gamedeveloper.com/design/fumito-ueda-on-weaving-empathy-into-victory-in-i-shadow-of-the-colossus-i-), [Blake Crosley](https://blakecrosley.com/blog/design-philosophy-fumito-ueda)
- Brothers' controls and its ending: [A Touching Gesture (first on Cambridge's A Good Death, copied at Safe In Our World)](https://safeinourworld.org/news/a-touching-gesture-hand-movements-and-loss-in-videogames/), [The Ringer](https://www.theringer.com/2018/04/16/video-games/a-way-out-ending-merits-of-interactive-storytelling), [Giant Bomb interview](https://giantbomb.com/articles/a-tale-of-one-game)
- NieR: Automata's Ending E: [Siliconera interview](https://www.siliconera.com/yoko-taro-speaks-varied-endings-meanings-nier-automata/)
- What Remains of Edith Finch, Lewis: [Slant](https://www.slantmagazine.com/games/what-remains-of-edith-finch)
- Spiritfarer: [GamesRadar](https://www.gamesradar.com/spiritfarer-takes-you-on-a-deeply-moving-journey-that-reminds-you-those-who-leave-us-are-never-really-gone), [Vice](https://vice.com/en/article/spiritfarer-a-game-of-hugging-and-letting-go-is-perfect-for-right-now)
- Leitmotif: [Undertale, Game Developer](https://www.gamedeveloper.com/audio/an-examination-of-leitmotifs-and-their-use-to-shape-narrative-in-undertale-part-1-of-2), [Uematsu and FFVI](https://human.libretexts.org/Courses/Prince_Georges_Community_College/Music_Appreciation%3A_A_Topical_Approach_to_Music_Genre_and_Style/14%3A_Music_in_Video_Games/14.05%3A_Nobuo_Uematsu_and_Final_Fantasy_VI), [To the Moon, RPGFan](https://www.rpgfan.com/music-review/to-the-moon-original-soundtrack/), [Journey, Wikipedia](https://WWW.Wikipedia.org/wiki/Journey_(2012_video_game)), [Wintory, USC](https://music.usc.edu/?p=52406)
- Final Fantasy X's whistle and farewell: [TV Tropes recap](https://tvtropes.org/pmwiki/pmwiki.php/Recap/FinalFantasyX), [GFinity](https://www.gfinityesports.com/article/theres-never-a-bad-time-to-celebrate-final-fantasy-10s-beautifully-bittersweet-ending)
- Gris and colour: [GDC narrative review](https://media.gdcvault.com/gdc2020/GameNarrativeReview/Emma%20Stone.pdf)
- Richard Rouse, "that was your life": [GameSpot](https://www.gamespot.com/articles/five-ways-games-can-make-you-cry/1100-6253641)

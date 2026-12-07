# Aetherbloom

*A chronicle in small print.*

A turn-based fantasy RPG in the spirit of the early Final Fantasy games, drawn entirely in printed characters: a 160 × 60 page of glyphs in fifteen inks, with no antialiasing and no image files.

![The title screen: the drowned city of Vell at night](docs/media/title.gif)

## The story

**Vell kept its names in lamps.** In the lantern city on the river Lethe-Vell, a child's name was cut into a lantern shade at its first dusk and lit from the family's oldest flame. At dusk the whole city lit at once, and the ferrymen read Vell from the water like a page.

In this world a thing exists only as long as its name is held. The world was sung out of the aether, the dark and formless sea of everything unnamed, by the First Choir, the first people. Every river, marsh and sea is that aether leaking upward, so drowning and forgetting are the same thing. Each land holds its names its own way: lamps in Vell, ash in the Ember Downs, bells in the Bellwold, living glass in the Glass Orchard.

**Once a year, the Choir sang every name.** In the Court of Names the Choir sang the city, living and dead, so no name would slip back into the river. This year it sang them backwards. Each name it unsang went dark in its lamp, then in its house, then in the faces of the people who loved it. The river rose to fill the space where the names had been.

**One lamp would not go out.** At dusk that same night the Lamplighters had cut one more name, for a foundling: Sera. The song unwound the city from its oldest name to its newest, and it never reached the last one.

### The party

- **Sera Vell, Lantern Knight.** The last person Vell ever named, carrying the city's last lit lamp. The drowning city is all that holds her name, and every street the river takes costs her something. *"Hold the light steady. Everything else is arithmetic."*
- **Ilm, Warden of Storms.** A deserter from the Choir who keeps the words that remain in a drowned book. "Ilm" is only the last syllable the Choir left him. He drifts over frost where his feet used to be. *"A word is a door. Most people only ever knock."*
- **Odalys Fenn, Ashbinder.** She burns the drowned dead before the song can find them, because ash cannot be unwritten. Her left arm, wrapped to the elbow, went blank inside a Choir veil, and strangers' names surface on it like bruises. *"Everything burns. Some things just argue first."*

### Vespera

At the Drowned Court waits **Vespera**, once the Choir's youngest cantor, who sang her own family's names backwards and found that the grief went with them. She offers the party the same kindness: let her unsing your grief, and you will never have to carry it again.

She is partly right. The world has held every name it ever made, and the weight is drowning it. But unmaking does not release a name; it erases it, and takes the love with the grief.

### The journey

The full game follows the Lethe-Vell from the lantern city to the Ink Sea, where every unmade name washes up: through the Ember Downs, the Glass Orchard, the Bellwold and the flooded cathedral of the Drowned Choir. It ends on a choice with no clean answer: hold every name, let them all go, or let the last lamp go out so that something new can bloom.

The tone is a melancholy fable with body horror at its edges. Unmaking takes a body apart from the name inward: faces smooth over, mouths outlive their speakers, bell-ringers hollow into their bells.

## What's playable now

**Act I: the Lantern City.** A new game opens on a four-page prologue (the lantern rite, the reading sung backwards, the last name, the rising river), then a map of Vell.

![The map of Vell: two districts lit, the Court of Names open](docs/media/act1-map.png)

- **The Oil Market** and **the Ferry Steps** can be fought in either order. Each saved district stays lit on the map, and saving both opens the Court.
- **The Wick-man**, a new enemy: a Lamplighter whose name went out and who kept burning anyway. Fire does nothing to it; light does. Its *Gutter* unmakes whoever it touches.
- **Unmade**, a new status that unwrites a party member in three steps: first their last skill ("forgotten"), then their use of items, then their name, which fades to dots in the party window. Their sprite visibly comes apart, more with each step. Ward Salt gives it all back.

![Unmade at 1, 2 and 3: Sera, Ilm and Odalys coming apart](docs/media/act1-unmade.png)

- **Vespera's offer.** At the Court of Names she offers to unsing the party's grief. **Refuse**, and the three-phase battle at the Drowned Court begins:
    1. Two Hollow Sentries and the Choir Warden.
    2. **Vespera, the Veil**: a woman-shaped absence whose veil is her spell list.
    3. **Vespera, the Choir**: three masks fanned around the hole where her head was, calling Echoes into the fight.

  **Accept**, and the game ends with *Release*, a full ending in which nobody is left to remember that anything is gone.

![Vespera's offer at the Court of Names](docs/media/act1-offer.png)

Enemies telegraph their moves (the bell swings before Toll, the censer rises before Hush, the wick gutters before Gutter), radiant light wounds the Choir and umbral darkness feeds it, and silence fails on things that are only mouths.

![A battle at the Drowned Court: Odalys casts Ember Nova](docs/media/battle.gif)

## Fine print

Press **V** (or the FINE button) to switch the page to fine print. The grid stays 160 × 60 and every cell is still one glyph, but each cell can draw a 2 × 4 pattern of dots in two inks. The art gets four times the detail in each direction without leaving the character grid. The title screen, every character and every pose, the spires, the moon and the water all have fine-print versions; FINE is off by default.

![The same battle with FINE off and on](docs/media/fine-print-compare.png)

Every attack and spell has its own drawn pose:

![Every character in each pose: idle, guard, windup, strike, cast](docs/media/poses.png)

![The bestiary in fine print: Hollow Sentry, Choir Warden, Vespera the Veil, Vespera the Choir, Echo](docs/media/bestiary.png)

## Running it

```sh
npm ci
npm run dev        # http://localhost:3000
npm run build      # typecheck + production build into dist/
```

Add `?fine=1` to the address to start in fine print.

## Controls

| Key | Action |
| --- | --- |
| Arrows / WASD | Move |
| Z / Enter / Space | Confirm |
| X / Esc / Backspace | Back |
| C | Codex: party, bestiary and the fifteen inks |
| F | Stillness: pause all motion |
| V | Toggle fine print |
| E | Fullscreen |
| R | Retry after a defeat |

## How it's built

TypeScript and Vite, with no runtime dependencies. Everything is drawn into a 960 × 540 pixel buffer, one 6 × 9 cell at a time.

| File | What it does |
| --- | --- |
| `src/render.ts` | The page: cells, the fifteen inks, the 5 × 8 font, dot glyphs |
| `src/font.ts` | The hand-made 5 × 8 bitmap face |
| `src/fine.ts` | The fine-print dot layer and all fine-print art |
| `src/art.ts` | Sprites, the backdrop, the title screen |
| `src/game.ts` | The battle: encounters, turn order, skills, Unmade, AI, boss phases |
| `src/data.ts` | Heroes, foes, skills, items and the story text |
| `src/ui.ts` | Command, party and field-notes windows |
| `src/fx.ts` | Particles, beams and floating numbers |
| `src/main.ts` | Scenes (title, prologue, map, story pages, battle, results, codex), input and the view controls |

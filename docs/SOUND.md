# Sound

What the game should sound like, how it is put together, and who recorded what. The feeling comes first: read `docs/CRAFT.md`, rule 4, before writing a note.

## What it is for

This is not a happy game, and the sound should know it before the words do.

- **Weight is low, slow and surrounded by quiet.** It is not loudness. A great blow is a moment of nothing, then a body, then what falls afterwards.
- **One melody.** The hymn of the Reading is in nearly every piece, and it always stops on its leading note. Its last line comes home once in the whole game, in `hymn`, at the end of the Bloom.
- **Magic is made of the world:** bronze, breath, glass, water, paper, bowed strings. Healing is relief, not a prize. Something bad laid on you does not sound like a reward.
- **The creatures were people.** They are pitiable before they are frightening.
- **A menu is paper, wood and a small lamp,** close and dry.
- **Silence is a cue.** Release has no hymn. The last wick has no music at all.

## Where things are

| File | What it does |
|---|---|
| `src/audio.ts` | What the game calls: `music`, `sfx`, `blow`, `toll`, `scene`, `thunder`, `spell`, `state`, `cry`, `air`, `setRoom`, `indoors`, `tension` |
| `src/desk.ts` | The mixing desk: levels, the room's echo and colour, the music making way for what matters |
| `src/acoustics.ts` | Twenty-five rooms, worked out from their size and what their walls are made of |
| `src/score/` | Every piece of music, written as text: `vell`, `countries`, `fights`, `story` |
| `src/music.ts`, `src/bank.ts` | The players, and their instruments (`public/bank`) |
| `src/foley.ts` | Blows, steps, doors, paper, the lantern, bells, menus, and the story's large moments (`scene`) |
| `src/magic.ts` | 29 gestures in 13 coats, which is every move in the game, and what is laid on people |
| `src/creatures.ts` | Eighty foes in thirty-nine voices; how everybody talks |
| `src/ambience.ts` | The air of seventy-eight places, by weather and hour, and what of it comes through a wall |
| `src/cues.ts` | What each page plays, what each floor is made of, and which rooms have a roof |

## Indoors, and in tight places

Every place names a room (`streetRoom`, `cellRoom`, `underRoom` in `acoustics.ts`). Going through a door changes five things at once:

1. The echo: a cupboard answers in a fifth of a second, a cathedral in four and a half, and the void only after half a second.
2. The direct sound: a small room thickens it, water takes the top off it.
3. The music: under a roof a country's piece loses its `open` lines and is heard partly through the room.
4. The air: a storm goes low and dull through the wall, and drips, boards, cloth and breath come forward.
5. The floor: twelve surfaces for a step (the last is none: swimming), and a step or two behind Sera for whoever is with her.

The next room is built before the company reaches the door, so that nothing stutters as they go through.

## Writing a piece

A piece is a `Track` (`src/score/types.ts`): lines of notes for named instruments. `passes` and `on` make it several times round before it repeats, `above` and `below` bring lines in as a fight goes badly, `open` leaves a line outside when the company is under a roof, `sway` leans the end of each phrase back. Notes can carry how hard they are played (`A4_pp`). In a loop, every line's length must divide the longest.

Render it through the game's own desk and measure it before anyone listens (`score_render.py`, in the ship-loop skill). Calm pieces sit near -26 LUFS, fights near -23, the quietest cues near -30. Then ask what it is made of: `theory_check.mjs` reads a piece with [musictheoryjs](https://www.npmjs.com/package/musictheoryjs) and prints its key, its chords, how much of it is dark, and any lines that clash. A flag is a question. If the clash is meant, say so in a comment.

## Levels

Loudness lives in the code, not in the files. Peaks in the street, music off: menus -34 dBFS, footsteps -30 to -27, cloth and pages -24, doors -20, creatures -20 to -16, blows -17 to -13, the greatest spells about -10. The air of a still place is about -38 LUFS, a storm about -30. Nothing goes over full.

## Who recorded what

Everything is CC0 or was made here, and is credited all the same. No sound was made by a generative model.

- **The instruments** are from two free libraries by Versilian Studios, VSCO 2 Community Edition and VCSL (with an organ sampled by Simon Dalzell). `public/bank/CREDITS.txt` lists every note.
- **The Choir, the men, the hum, the one voice and the child** are sung by our own code: a dozen or so singers a section, each with a throat, a breath and a wander of their own.
- **The recordings** are from FSD50K's CC0 clips (Freesound), Kenney, and others. `public/sfx/CREDITS.txt` lists every one.
- **The rooms** are arithmetic.

## What it costs

Measured in the running game (the processor share of the browser's audio thread, on the same machine): the Court's fight took 15% before the score was rewritten and takes 20% now; on a phone with 4 GB of memory or less, where the desk runs at 32 kHz (`SMALL` in `src/bank.ts`), it takes 11%. Instruments are fetched when a piece first asks for them, and only fourteen are kept decoded.

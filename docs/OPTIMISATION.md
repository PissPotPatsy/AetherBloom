# Optimisation of 25 December 2026

Asked for as the last step of the lit look: a deep pass over the whole game, with the same picture at the end of it.

## How it was measured

`prof.py` plays real scenes in a real browser with the processor slowed four times to stand for a phone, waits twelve seconds for things to settle, then samples where the script's time goes for eight. What a graphics chip would do is left out of those runs (the machine they ran on has none), so they are the game's own work. `hitch.py` takes the longest single frames round the moments a player would feel one. Frame rates are not quoted: on that machine they say more about the machine.

The first look was taken while other jobs were running, which made everything seem nearly twice as slow as it is. So the old code was put back afterwards, piece by piece, and measured again beside the new on a quiet machine: those are the figures under Before and after. The shares in the first table are from the first look and are good for ranking only.

## What was found, by size

| What | Where | Share, first look | Why |
| --- | --- | --- | --- |
| Fine dots into page cells | `Fine.resolve` | 48 ms of the title's 76 | Four arrays, a filter and a sort for every one of 9,600 cells, every frame, on every screen drawn in fine print |
| Building the figures | `Fig.tube`, `Fig.ball` | about 33 of 60 in a fight | Ten small arrays for every corner, and the same sines worked out for every sleeve; then the rubbish collected |
| Printing the page | `Screen.present` | 10 of 60 | The whole page printed again each frame, though over a lit scene nearly all of it is clear glass |
| The far country's picture | `baker` (`src/lit/index.ts`) | one frame of about 70 every four seconds | Painted, blurred and sent all in one frame: a hitch you could see |
| The street's painting | `takeScenery` | 8 of 71 on a street | Every dot taken again, and each letter asked if it was a word by a pattern match |
| Starting the lit page | `LitGL` | a fifth of a second | Shaders built at the first step into a street |
| Cloud and water, per dot of the screen | `gl.ts` | about 430 ms a frame drawn in software | New this week, and written for looks first |

## What was changed

- **`resolve`** picks the two inks of a cell with a count and no arrays, and passes straight over a cell that is all one ink.
- **`tube` and `ball`** write straight into the mesh. The turns and the folds of cloth are worked out once for each number of sides and kept.
- **`present`** prints only the cells that changed, and sends only the rows they are in. A tab brought back prints whole.
- **The far country** is painted a step a frame, and only if the painting has changed.
- **The street** is taken cell by cell where it changed, and only then sent to the card.
- **The lit page is made ready while the title is up.**
- **Drawing:** near things first, so what they hide is never worked out. Cloud shadow is found at the corners of things, not at every dot. Grass is sorted front to back, and seen upside down only in water deep enough to show it. Noise comes off a sheet, not out of sums.
- **What hangs and sways** (lamps, washing, signs, trees) is moved by the card, so the wind costs the script nothing.
- **A machine that cannot carry it** is given less, by steps (`pace`), and one under fourteen frames a second at the least of it is put back to print and told so.

## The same picture

- Bodies: 3,000 random tubes and balls, bent, laid down, struck and folded, old against new: 484,274 corners, not one number different.
- The page: 120 pages of random changes printed a bit at a time and printed whole: every pixel the same.
- Fine print: 1,500 random paintings, 14.4 million cells: none different.
- The cloud's shadow has softer edges than it had, and the noise is a different roll of the same dice. Those are the only two things that look any other way, and both were new.

## Before and after

Script time a frame, processor slowed four times.

| Scene | Before | After |
| --- | --- | --- |
| The title | 38 ms | 12 ms |
| A fight in the orchard | 43 ms | 18 ms |
| The Reedways | 42 ms | 17 ms |
| The Everkept | 47 ms | 16 ms |

About a third of what it was. A sixtieth of a second is 16.7 ms, so all four now fit in one, or nearly, on a processor a quarter the speed of the one measured.

The start screen, the maps and the menus were rebuilt as lit scenes afterwards. Measured the same way: the start screen 9 ms, a page of the bestiary 6, Vell from above 4, the atlas and the road 2.5, the stall 4.5, the seven of the company together in the codex 15. The maps are built once and kept: opening the atlas for the first time takes half a second at a quarter speed, behind the page turn, and nothing after that.

## The second pass (26 December 2026)

The same pictures and the same sound, for less. Each was run old beside new and compared, cell for cell or sample for sample.

| What | Before | After |
| --- | --- | --- |
| The printed backdrops (Node, a frame): the Ferry Steps | 1.22 ms | 0.20 ms |
| Quire | 1.49 ms | 0.43 ms |
| Fog | 0.31 ms | 0.15 ms |
| The lit Sounding Hall | 2.05 to 2.62 ms | 0.71 to 0.89 ms |
| All eighty-eight sculpted bodies, one frame each | 35.2 ms | 27.9 ms |
| Kept for the map of the country | 22.6 MB | 12.6 MB |
| Kept for each stall | 3.3 MB | 0.5 MB |
| Downloaded again after an update that changed no sound | 4,298 KB | 8 KB |
| Requests on a second visit | 315 | 2 |

- The figures' numbers are from Node on one machine: the shares can be trusted more than the milliseconds.
- `public/sw.js` keeps files by what is in them (vite.config.ts writes the list at the build), not by when they were sent.
- Closed with the sound off, the game now fetches no sound; muted, the sound clock stops.

## The third pass (28 December 2026)

Every place was rebuilt solid, which is a great deal more to draw. This is what paid for it. The figures are processor time for one frame on a machine with no graphics chip, 1,280 dots wide: good as shares, not as milliseconds.

| Scene | Before the rebuilding | Rebuilt | Now |
| --- | --- | --- | --- |
| Lampwrights' Row | 187 | 383 | 215 |
| The clock tower | 163 | 260 | 242 |
| The Reedways | 198 | 352 | 262 |
| Ledger Canal | 180 | 435 | 242 |
| A fight on the Steps | 248 | 230 | 203 |
| The Tollhouse | 157 | 373 | 277 |

- **Only what can be seen is drawn.** A place is cut once into slices along the street and layers back from it, each with a box round it (`cut` in gl.ts). The near ones go first, and the painted sky last, only where nothing stands in front of it.
- **Five steps down for a slower machine**, from 1,920 dots wide to 560, with thinner grass, softer shadows, fewer lamps and coarser reflections at each. A phone starts one down. The step it settles on is remembered. The lowest costs a fifth of the first.
- **A fight's far country, the map and the city are built a piece to a frame**, so the page stays dark for a moment and goes on answering, where it used to stop.
- **The last places are kept** on the graphics chip, up to 72 MB (24 on a phone): going back into a room builds nothing.
- **The flat print's drawings are gone**: about 9,000 lines nobody could see any more.
- Two faces beside the page cost a quarter of a frame more at the top step, and half at the lowest.

## Looked at and left alone

- **The figures are still built afresh every frame.** Keeping them on the card and moving joints would be faster again, but every cloth, spring and fold would have to be written a second time. They cost 6 ms where they cost 33.
- **The first frame of a fight** is still long (about 0.8 s at four times slow, 0.2 s in real time): the vista, the place and the grass are all made then. It falls behind the page turn, where nothing is moving.
- **A megabyte a frame** goes to the card as corners. Packing them would halve it; on the machines tried it is under a millisecond.

## Next, by what it would give

1. Measure it on a real phone. None of these numbers are from one.
2. Coarser faces at the two lowest steps.
3. Pack the corners.

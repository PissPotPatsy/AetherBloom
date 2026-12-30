import { Spot as Pointed, answer, anywhere, course, hints, hit } from './hands';
import { COLS, INK, ROWS, Screen, bayerAt, toScript } from './render';
import { drawHero, foeArt, heroArt } from './art';
import { bookAt, drawReadingBook } from './book';
import type { HeroKey } from './data';
import { audio } from './audio';
import { personaOf, voiceOfSpeaker } from './personality';
import { equippedDef, inv } from './shop';
import { hallModel } from './lit/hall';
import type { Chisel, HallPlan } from './lit/hallstone';
import { lit } from './lit/index';
import type { Stand } from './lit/index';
import { litPage } from './lit/stage';
import { Company, type Look } from './talk';
import { Telling, readFresh, readIf } from './reading';

/**
 * Galleries: the grand places under the world, walked side-on like the streets of Vell, where the
 * walls carry the world's own story. The stone is dark. Light shows it: Sera's lantern (warm), the
 * aether breathing up through the floor (cold), and the old glass bowls of Lethe, asleep until the
 * lantern wakes them. Where light falls, the carvings come out of the stone and play (and freeze
 * again when the light moves on), and the writing under them is read: it is in Vellish first, and
 * English sweeps through it while it stays in the light.
 *
 * The first is the Letting Gallery, the top of the Letting Stair: the edge of Old Lethe, found by
 * going further down under the drain room in Under-Vell than anyone thought there was.
 */

/** Where a carving can be drawn: a cell, and whether it is a line (0) or a letter or a light in it (1). */
type Carve = ((x: number, y: number, ch: string, tone?: number) => void) & {
  /** On the lit page a drawing is cut, not printed: people, lines, rings and stairs whole, as shapes. */
  cut?: Chisel;
};

interface Panel {
  /** Left edge, in hall cells. */
  x: number;
  w: number;
  title: string;
  /** What is written under it, in English (shown in Vellish until it is read). */
  words: string;
  /** Draw the carving; `play` runs only while the panel is in light. */
  draw: (c: Carve, w: number, play: number) => void;
  /** Who says something once it is read, and what. */
  after?: Array<{ who: string; text: string }>;
  /** Hidden until this flag is set (a room behind a door). */
  behind?: string;
}

interface Hall {
  id: string;
  name: string;
  place: string;
  length: number;
  panels: Panel[];
  /** Where the aether breathes up through the floor. */
  wells: number[];
  /** Lethe's glass bowls: asleep until the lantern is held up to them. */
  bowls: Array<{ x: number; y: number }>;
  /** Lines when the party first comes down. */
  arrive: Array<{ who?: string; text: string }>;
  /** Where the left end leads: back up to Under-Vell, or another hall above. */
  above?: string;
  /** Where the stair at the right end goes down to, if anywhere yet. */
  below?: string;
  /** A great hall: the panels are standing stones with the hanging city of Lethe far behind them. */
  grand?: boolean;
  /** The Lens: a ring of glass in the floor that a lamplighter's Radiance fills, and the hall with it. */
  lens?: number;
  /** What the hall gives once every wall is read, and how. */
  reward?: { gear: string; lines: Array<{ who?: string; text: string }> };
  /** What is said when the hall is lit by Radiance. */
  lit?: Array<{ who?: string; text: string }>;
  /** What is said at the far end, where there is no stair down yet. */
  end?: Array<{ who?: string; text: string }>;
  /** The floor's height along the hall, in rows above the gallery floor: [x, rise] points, straight between. */
  terrain?: Array<[number, number]>;
  /** The rest of what is in the hall to find. */
  features?: Feature[];
}

/** What else a hall holds, besides its carved panels. */
type Feature =
  /** Terraces of carved seats, climbing (the floor's terrain gives the steps). */
  | { kind: 'tiers'; x0: number; x1: number }
  /** A place the hall opens out over the city: the first time, the company stops and looks. */
  | { kind: 'overlook'; x0: number; x1: number; scene: Array<{ who?: string; text: string }> }
  /** Water climbing the cavern wall, upward, all the way to the roof. */
  | { kind: 'upfall'; x: number }
  /** A bridge over the dark, with a rail. */
  | { kind: 'bridge'; x0: number; x1: number }
  /** A door sealed with a sung word: only a word read from Ilm's book opens it. */
  | { kind: 'door'; x: number; id: string; opened: Array<{ who?: string; text: string }>; shut: Array<{ who?: string; text: string }> }
  /** One of the Kept: Lethe's soft shapes gone hard under the weight of held names. It stands in the way. */
  | { kind: 'kept'; x: number; id: string; foes: string[]; lead: string; meet: Array<{ who?: string; text: string }> };

const WORDS_Y = 2; // the writing runs along the top of the wall, over the carving, like a frieze
const TOP = 9; // the carvings' top row
const CARVE_H = 24; // rows of carving
const FEET = 42; // where the party stands
const SPEED = 24;

// ------------------------------------------------------------------ carving helpers

function line(c: Carve, x0: number, y0: number, x1: number, y1: number, tone = 0): void {
  if (c.cut) return c.cut.line(x0, y0, x1, y1, tone);
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const ch = dy === 0 ? '_' : dx === 0 ? '|' : dx * dy > 0 ? '\\' : '/';
  for (let k = 0; k <= n; k++) c(Math.round(x0 + (dx * k) / n), Math.round(y0 + (dy * k) / n), ch, tone);
}

/** An oval, wide as cells are narrow. */
function ring(c: Carve, cx: number, cy: number, r: number, tone = 0, ch?: string): void {
  if (c.cut) return c.cut.ring(cx, cy, r, tone, ch);
  const n = Math.max(12, Math.round(r * 7));
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2;
    const x = Math.round(cx + Math.cos(a) * r);
    const y = Math.round(cy + Math.sin(a) * r * 0.5);
    const s = Math.abs(Math.sin(a));
    c(x, y, ch ?? (s < 0.38 ? '|' : s > 0.92 ? '-' : Math.sin(a) * Math.cos(a) > 0 ? '\\' : '/'), tone);
  }
}

type Pose = 'stand' | 'sing' | 'kneel' | 'lie' | 'step' | 'hold' | 'faint';

/** A carved person, eight rows tall, feet on row y. Lethe carved its people without faces. */
function person(c: Carve, x: number, y: number, pose: Pose, tone = 0): void {
  if (c.cut) {
    c.cut.person(x, y, pose, tone);
    if (pose === 'hold') c(x + 1, y - 4, '*', 1);
    return;
  }
  const rows = (art: string[], dy0: number, t = tone): void =>
    art.forEach((r, j) => {
      for (let k = 0; k < r.length; k++) if (r[k] !== ' ') c(x - Math.floor(r.length / 2) + k, y + dy0 + j, r[k], t);
    });
  if (pose === 'lie') {
    rows([' _    ______ ', '(_)==|______>', ], -1);
    return;
  }
  if (pose === 'kneel') {
    rows(['  _  ', ' (_) ', ' /|\\ ', '/ | \\', '  |__', ' /  |'], -5);
    return;
  }
  if (pose === 'faint') {
    rows(['  .  ', ' (.) ', ' .:. ', '  :  ', '  .  ', ' . . '], -5, 1);
    return;
  }
  const head = pose === 'sing' ? ['\\ _ /', ' (_) ', ' \\|/ '] : pose === 'hold' ? ['  _  ', ' (_) ', ' (|) ', ' (o) '] : ['  _  ', ' (_) ', ' /|\\ ', '/ | \\'];
  const legs = pose === 'step' ? ['  |  ', '  |\\ ', ' /  \\'] : ['  |  ', '  |  ', ' / \\ ', '/   \\'];
  const body = [...head, ...legs.slice(head.length > 3 && pose !== 'step' ? 1 : 0)];
  rows(body, -body.length + 1);
  if (pose === 'hold') c(x, y - body.length + 4, 'o', 1);
}

/** A stair of carved steps from (x0, y0) going right and up by `n` steps. */
function stair(c: Carve, x0: number, y0: number, n: number, run = 4, up = -2): void {
  if (c.cut) return c.cut.stair(x0, y0, n, run, up);
  for (let k = 0; k < n; k++) {
    const x = x0 + k * run;
    const y = y0 + k * up;
    line(c, x, y, x + run - 1, y);
    c(x + run - 1, y + (up < 0 ? -1 : 1), '|');
  }
}

const noise = (a: number, b: number): number => {
  const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const LETTERS = 'aeilnorstuvhm';
const glyph = (k: number): string => toScript(LETTERS[Math.floor(noise(k, 7) * LETTERS.length)]);

// ------------------------------------------------------------------ the Letting Gallery

const P = (x: number): number => x;

const LETTING: Hall = {
  id: 'letting',
  name: 'THE LETTING GALLERY',
  place: 'OLD LETHE',
  length: 640,
  wells: [112, 276, 520],
  bowls: [
    { x: 194, y: 24 },
    { x: 443, y: 24 },
  ],
  below: 'sounding',
  reward: {
    gear: 'ilm_wall',
    lines: [
      { who: 'LINNET', text: 'Give me a minute. No, give me ten. I’m copying it. All of it, in the old script, the way it’s cut.' },
      { text: 'Linnet copies the gallery into the back of her ledger, every line, in Vellish. Pages Off the Wall: a weapon for whoever can read the old script aloud. It goes into the pack.' },
      { who: 'LINNET', text: '(Somebody ought to read it aloud. All I can do is copy.)' },
    ],
  },
  arrive: [
    { text: 'The stair under the drain room goes down a long way, older with every step. At the bottom the tunnel stops being a tunnel. It is a hall, and the walls are covered.' },
    { who: 'LINNET', text: 'It’s carved. All of it. Sera, hold the light up. Please.' },
  ],
  panels: [
    {
      x: P(34),
      w: 60,
      title: 'BEFORE NAMES',
      words: 'Before there were names there was only the singing, and the singing was everything.',
      draw(c, w, play) {
        // The aether rising, and the first of them waking out of it without faces.
        for (let k = 0; k < 46; k++) {
          const x = Math.floor(noise(k, 1) * w);
          const y = Math.floor((((noise(k, 2) * CARVE_H - play * (1.5 + noise(k, 3) * 2)) % CARVE_H) + CARVE_H) % CARVE_H);
          c(x, y, noise(k, 4) > 0.6 ? ':' : noise(k, 4) > 0.3 ? '.' : '\'', 1);
        }
        const wake = (play % 9) / 9;
        for (let k = 0; k < 5; k++) {
          const stage = wake * 5 - k * 0.6;
          person(c, 8 + k * 11, CARVE_H - 2, stage > 1.6 ? 'sing' : stage > 0.8 ? 'kneel' : 'lie');
        }
        line(c, 0, CARVE_H - 1, w - 1, CARVE_H - 1);
      },
    },
    {
      x: P(124),
      w: 60,
      title: 'THE FIRST SONG',
      words: 'We woke, and we sang the river first, then the stones, then each other. The first name of all we hid under the sea.',
      draw(c, w, play) {
        const cx = Math.floor(w / 2);
        const cy = 10;
        // The song going out in rings.
        for (let r = 0; r < 3; r++) ring(c, cx, cy, 4 + ((play * 5 + r * 9) % 27), 1, '.');
        // Six singers round it.
        for (let k = 0; k < 6; k++) person(c, 5 + k * 10, CARVE_H - 7 - Math.round(Math.sin((k / 5) * Math.PI) * 2), 'sing');
        // What the song made: a river, stones, and far down, something kept under the water.
        for (let x = 2; x < w - 2; x++) c(x, CARVE_H - 4, (x + Math.floor(play * 4)) % 4 < 2 ? '~' : '-', 0);
        for (const sx of [6, 19, 41, 53]) {
          c(sx, CARVE_H - 6, 'o');
          c(sx + 1, CARVE_H - 6, 'O');
        }
        c(cx, CARVE_H - 2, '*', 1);
        c(cx - 1, CARVE_H - 2, '(');
        c(cx + 1, CARVE_H - 2, ')');
      },
      after: [{ who: 'LINNET', text: 'The first name of all, hidden under the sea. That isn’t in any register I’ve ever copied. And I’ve copied all of them. (Nearly.)' }],
    },
    {
      x: P(204),
      w: 62,
      title: 'THE LETTING',
      words: 'At every dusk we climbed the stair and sang the day’s dead out, back into the light that made them.',
      draw(c, w, play) {
        stair(c, 2, CARVE_H - 1, 7, 5, -2);
        const tx = 2 + 6 * 5 + 2;
        const ty = CARVE_H - 13;
        person(c, tx, ty, 'sing');
        // The dusk: half a sun going down at the top of the stair.
        const sx = w - 12;
        for (let k = 0; k <= 12; k++) {
          const a = Math.PI + (k / 12) * Math.PI;
          c(Math.round(sx + Math.cos(a) * 8), Math.round(6 + Math.sin(a) * 4), k % 3 ? '-' : '*', 1);
        }
        line(c, sx - 10, 6, sx + 10, 6);
        // Names going up out of their hands, letter by letter, and coming apart in the light.
        for (let k = 0; k < 14; k++) {
          const f = ((play * 0.35 + k / 14) % 1 + 1) % 1;
          const x = Math.round(tx + (sx - tx) * f + Math.sin(f * 9 + k) * 2);
          const y = Math.round(ty - 5 - f * (ty - 9));
          if (f < 0.82 || noise(k, Math.floor(play * 6)) > 0.5) c(x, y, f > 0.82 ? '.' : glyph(k), 1);
        }
      },
      after: [{ who: 'ODALYS', text: 'They didn’t burn anyone. They just sang them out. ...Huh.' }],
    },
    {
      x: P(290),
      w: 58,
      title: 'WHAT COMES BACK',
      words: 'What we let go came back as something new. Nothing was heavy, because nothing was kept forever.',
      draw(c, w, play) {
        const g = Math.min(1, (play % 12) / 8);
        const cx = Math.floor(w / 2);
        const ground = CARVE_H - 2;
        line(c, 0, ground + 1, w - 1, ground + 1);
        // Letters coming down like seed.
        for (let k = 0; k < 10; k++) {
          const f = ((play * 0.4 + k / 10) % 1 + 1) % 1;
          if (f > 0.92) continue;
          c(Math.round(cx - 18 + noise(k, 5) * 36), Math.round(1 + f * (ground - 1)), glyph(k + 20), 1);
        }
        // A tree out of them.
        const h = Math.round(g * 15);
        for (let y = 0; y < h; y++) c(cx, ground - y, '|');
        if (h > 5) {
          const crown = Math.round((h - 5) * 0.9);
          for (let k = 1; k <= crown; k++) {
            c(cx - k, ground - h + Math.floor(k / 2) + 4, '/');
            c(cx + k, ground - h + Math.floor(k / 2) + 4, '\\');
          }
          for (let k = 0; k < crown * 3; k++) c(Math.round(cx + (noise(k, 9) - 0.5) * crown * 2.4), Math.round(ground - h + 1 + noise(k, 10) * 4), noise(k, 11) > 0.5 ? '&' : '*', 1);
        }
        // And someone new under it.
        if (g >= 1) person(c, cx + 8, ground, 'stand');
      },
    },
    {
      x: P(372),
      w: 62,
      title: 'THE ONE WHO WOULD NOT',
      words: 'Then one of us would not let go. We loved her, and we listened, and many of us agreed.',
      draw(c, w, play) {
        const ground = CARVE_H - 2;
        line(c, 0, ground + 1, w - 1, ground + 1);
        // She kneels with what she will not give up held to her.
        const kx = 14;
        person(c, kx, ground, 'kneel');
        c(kx + 2, ground - 2, '(');
        c(kx + 3, ground - 2, 'o', 1);
        c(kx + 4, ground - 2, ')');
        // The names she holds go round and round her and do not leave.
        for (let k = 0; k < 9; k++) {
          const a = play * 1.3 + (k / 9) * Math.PI * 2;
          c(Math.round(kx + 1 + Math.cos(a) * 9), Math.round(ground - 4 + Math.sin(a) * 4), glyph(k + 40), 1);
        }
        // The others, on the stair, stopping to look back at her.
        stair(c, 30, ground, 6, 5, -2);
        const turn = Math.floor(play / 3) % 2;
        for (let k = 0; k < 4; k++) person(c, 33 + k * 7, ground - 2 - k * 2 - 2, turn && k % 2 ? 'hold' : k === 3 ? 'sing' : 'stand');
      },
      after: [{ who: 'BRYN', text: 'Can’t blame her. I’d have held on too.' }],
    },
    {
      x: P(452),
      w: 64,
      title: 'THE TURNING',
      words: 'So the song was turned around. Now it holds every name, forever, and the world grows heavier by the year.',
      draw(c, w, play) {
        const ground = CARVE_H - 2;
        // The weight: the more it holds, the more the ground bends.
        const pile = Math.min(1, (play % 14) / 10);
        const sag = Math.round(pile * 3);
        for (let x = 0; x < w; x++) {
          const d = Math.abs(x - w / 2) / (w / 2);
          c(x, ground + 1 + Math.round(sag * (1 - d * d)), '_');
        }
        // The choir, seven of them, singing inward.
        for (let k = 0; k < 7; k++) person(c, 4 + k * 5 + (k > 3 ? 22 : 0), ground, 'sing');
        // Letters that used to go up now come down, and stay.
        for (let k = 0; k < 16; k++) {
          const f = ((play * 0.5 + k / 16) % 1 + 1) % 1;
          c(Math.round(w / 2 - 10 + noise(k, 12) * 20), Math.round(f * (ground - 4)), glyph(k + 60), 1);
        }
        const heap = Math.round(pile * 7);
        for (let r = 0; r < heap; r++) {
          const half = heap - r + 2;
          for (let x = -half; x <= half; x++) c(Math.round(w / 2) + x, ground + sag - r, glyph(r * 31 + x), 1);
        }
        // The arrow of the song, turned back on itself.
        line(c, w / 2 - 14, 3, w / 2 + 14, 3);
        c(Math.round(w / 2 - 15), 3, '<', 1);
      },
      after: [{ who: 'SERA', text: 'The Reading. It’s this song, backwards. We sang it every year.' }],
    },
    {
      x: P(540),
      w: 64,
      title: 'WE GO BELOW',
      words: 'We will not be kept. We go below and let ourselves go. If you can read this, carry what you can, and set down the rest.',
      draw(c, w, play) {
        // A stair going down into the earth, and the people of Lethe going down it, lighter each step.
        stair(c, 2, 8, 9, 6, 1);
        for (let k = 0; k < 6; k++) {
          const f = ((play * 0.08 + k / 6) % 1 + 1) % 1;
          const x = Math.round(4 + f * 50);
          const y = Math.round(7 + f * 9);
          person(c, x, y, f > 0.66 ? 'faint' : 'step', f > 0.66 ? 1 : 0);
        }
        ring(c, w - 6, CARVE_H - 2, 5, 1, '.');
      },
    },
  ],
};

// ------------------------------------------------------------------ the Sounding Hall

const SOUNDING: Hall = {
  id: 'sounding',
  name: 'THE SOUNDING HALL',
  place: 'OLD LETHE',
  length: 1560,
  // The avenue of stones is level; past it the choir's terraces climb to the overlook, the floor comes
  // down again to the bridge over the dark, and runs on, level, to the sealed door and the room past it.
  terrain: [
    [0, 0],
    [770, 0],
    [790, 2],
    [812, 4],
    [834, 6],
    [856, 8],
    [878, 10],
    [1010, 10],
    [1030, 7],
    [1050, 4],
    [1070, 2],
    [1080, 2],
    [1240, 2],
    [1250, 0],
    [1560, 0],
  ],
  features: [
    { kind: 'tiers', x0: 770, x1: 878 },
    {
      kind: 'overlook',
      x0: 890,
      x1: 1006,
      scene: [
        { text: 'At the top of the terraces the hall stops having a wall. The floor ends at a rail of carved stone, and past the rail there is nothing for a long way down, and then there is Lethe.' },
        { text: 'The city goes down and down in rings, street under street, into a light that comes up from the bottom of the world like breath on cold glass. Houses hang from the roof on chains as long as rivers. Bridges cross between them. Water climbs the cavern walls toward the roof, white, without a sound.' },
        { who: 'BRYN', text: 'I’ve seen the sea from the top of the Bellwold. I thought that was the biggest thing there was.' },
        { who: 'ODALYS', text: 'All those windows. Somebody lit every one of them, once.' },
        { who: 'LINNET', text: 'There isn’t a register big enough. There isn’t a ledger. They let all of it go and it’s still here.' },
        { who: 'SERA', text: 'I can’t count it.' },
        { who: 'SERA', text: 'Remember it. All of you. However this goes.' },
      ],
    },
    { kind: 'upfall', x: 1120 },
    { kind: 'bridge', x0: 1086, x1: 1236 },
    {
      kind: 'kept',
      x: 1150,
      id: 'bridge',
      foes: ['kept', 'kept'],
      lead: 'The Kept come off the bridge rail, heavy with names.',
      meet: [
        { text: 'Two shapes stand on the bridge, the soft people of Lethe, but not soft: gone hard and dark and crusted over with letters, as if the city had been rained on by every name the surface ever kept.' },
        { who: 'LINNET', text: 'That’s ours. (The weight, I mean. What comes down through the stone when we hold on.) It landed on them.' },
      ],
    },
    {
      kind: 'kept',
      x: 1300,
      id: 'door',
      foes: ['kept', 'kept', 'kept'],
      lead: 'Three of the Kept stand up from in front of the door.',
      meet: [{ text: 'In front of the door three more of them sit with their backs to it, as if they had been waiting to be let in for a thousand years and had got heavy waiting.' }],
    },
    {
      kind: 'door',
      x: 1356,
      id: 'names',
      opened: [
        { who: 'ILM', text: 'It is not locked. It wants a word. They wrote a door as they wrote everything, to be said aloud.' },
        { text: 'Ilm lets the book go. It opens in the air in front of him and the pages run, and stop; he puts out his hand, palm to the stone, and says one word in an old voice nobody there has heard him use. The ring of letters on the door lights, letter by letter, and the door rolls aside into the wall.' },
        { who: 'ILM', text: '...It is a long time since I said a word like that.' },
      ],
      shut: [
        { text: 'A round door, taller than the Bellwold gate, with no handle and no keyhole: only one ring of letters cut deep into the stone, all the way round.' },
        { who: 'LINNET', text: 'It’s a word. It wants saying, in the old voice. Not by me. Not by anyone here.' },
      ],
    },
  ],
  grand: true,
  above: 'letting',
  lens: 352,
  wells: [150, 560],
  bowls: [],
  arrive: [
    { text: 'The great stair comes down into a dark so big the lantern finds no wall. Standing stones go off into it, carved on every face. In the middle of the floor something catches the light and gives none back.' },
    { who: 'LINNET', text: 'This was a hall for thousands. (Why am I whispering?)' },
  ],
  lit: [
    { text: 'The light goes out of the Lens along the floor, up every carved line, across every stone, and on into the dark beyond them. And the dark is not empty. Lethe is out there: the whole city, hanging from the roof of the world, every window answering.' },
    { who: 'BRYN', text: '...Oh.' },
    { who: 'ODALYS', text: 'Nobody up there is ever going to believe this. I don’t believe this.' },
    { who: 'LINNET', text: 'I’ve stopped writing. (I didn’t notice I’d stopped.)' },
    { who: 'SERA', text: 'Then let’s look at it. All of it. Slowly.' },
  ],
  reward: {
    gear: 'lensglass',
    lines: [
      { text: 'Where the light went into the Lens, a sliver of its glass has worked loose from the rim. It is warm, and it keeps a little of the light.' },
      { who: 'SERA', text: 'Lens-glass. We’ll take it up with us.' },
    ],
  },
  end: [
    { text: 'Past the room of names the hall opens onto Lethe itself: streets spiralling down into the earth, bridges strung between hanging houses, canals running uphill toward the light. It goes on further than any of them could walk tonight.' },
    { who: 'SERA', text: 'We’ll come back. We know the way down now.' },
  ],
  panels: [
    {
      x: 30,
      w: 58,
      title: 'THE CITY BELOW',
      words: 'We built down, not up. Our houses hang from the roof of the world, and our water runs uphill to meet the light.',
      draw(c, w, play) {
        for (let k = 0; k < 5; k++) {
          const hx = 5 + k * 11;
          const len = 2 + ((k * 5) % 7);
          const sway = Math.round(Math.sin(play * 0.8 + k) * 1);
          for (let y = 0; y < len; y++) c(hx + 2 + (y > len / 2 ? sway : 0), y, '|');
          const top = len;
          const bx = hx + sway;
          [' /^\\ ', '|[ ]|', '|_ _|'].forEach((r, j) => {
            for (let q = 0; q < r.length; q++) if (r[q] !== ' ') c(bx + q, top + j, r[q], r[q] === '[' || r[q] === ']' ? 1 : 0);
          });
        }
        // Water running uphill, left and up, toward the light.
        for (let k = 0; k < 3; k++) {
          for (let x = 0; x < w; x++) {
            const y = CARVE_H - 3 - k * 3 - Math.floor(x / 10);
            if (y < 12) continue;
            c(x, y, (x + Math.floor(play * 5) + k * 3) % 6 === 0 ? '<' : '~', (x + Math.floor(play * 5)) % 6 === 0 ? 1 : 0);
          }
        }
      },
    },
    {
      x: 112,
      w: 60,
      title: 'THE CHOIR OF LETHE',
      words: 'In this hall we sang the dusk-song together, ten thousand voices, and the floor kept the light for us.',
      draw(c, w, play) {
        const cx = Math.floor(w / 2);
        // Tier on tier of them, round the Lens.
        for (let tier = 0; tier < 5; tier++) {
          const r = 8 + tier * 5;
          for (let k = 0; k <= r * 2; k++) {
            const a = Math.PI + (k / (r * 2)) * Math.PI;
            const x = Math.round(cx + Math.cos(a) * r);
            const y = Math.round(CARVE_H - 4 + Math.sin(a) * (2 + tier * 3.2));
            if (k % 2 === 0) c(x, y, (k + tier + Math.floor(play * 3)) % 9 === 0 ? 'O' : 'o', (k + tier + Math.floor(play * 3)) % 9 === 0 ? 1 : 0);
          }
        }
        ring(c, cx, CARVE_H - 3, 6, 1, '=');
        for (let k = 0; k < 7; k++) {
          const f = ((play * 0.6 + k / 7) % 1 + 1) % 1;
          c(cx - 3 + k, Math.round(CARVE_H - 4 - f * 12), f > 0.7 ? '.' : '|', 1);
        }
      },
    },
    {
      x: 194,
      w: 58,
      title: 'THE FIRST NAME',
      words: 'Under the sea that has no bottom lies the first name of all. Whoever says it may unmake the world, or make it again.',
      draw(c, w, play) {
        for (let x = 0; x < w; x++) c(x, 2, (x + Math.floor(play * 3)) % 5 < 2 ? '~' : '-');
        for (let y = 4; y < CARVE_H; y += 3) for (let x = (y * 7) % 5; x < w; x += 9) c(x, y, '-');
        // A diver, going down.
        const f = ((play * 0.07) % 1 + 1) % 1;
        person(c, 14 + Math.round(f * 8), 9 + Math.round(f * 7), 'sing');
        // The first name: one letter, very large, alight.
        const cx = Math.floor(w / 2) + 8;
        const cy = CARVE_H - 5;
        const pulse = 0.5 + 0.5 * Math.sin(play * 2);
        ring(c, cx, cy, 5 + pulse * 2, 1, '*');
        [' /\\ ', '/__\\', '\\  /', ' \\/ '].forEach((r, j) => {
          for (let q = 0; q < r.length; q++) if (r[q] !== ' ') c(cx - 2 + q, cy - 2 + j, r[q], 1);
        });
        for (let k = 0; k < 5; k++) line(c, cx - 4 + k * 2, cy - 5, cx - 6 + k * 3, 5, 0);
      },
    },
    {
      x: 420,
      w: 58,
      title: 'THE EDGE OF THE SEA',
      words: 'Past the last island the sea runs out and falls into the aether, and the falling never ends.',
      draw(c, w, play) {
        const edge = 34;
        for (let x = 0; x <= edge; x++) c(x, 8, (x + Math.floor(play * 4)) % 4 < 2 ? '~' : '-');
        c(6, 7, 'o');
        c(7, 7, 'O');
        // An island, the last one.
        line(c, 18, 7, 24, 7);
        c(21, 6, '^');
        // The sea, going over.
        for (let k = 0; k < 6; k++) {
          for (let y = 9; y < CARVE_H; y++) {
            const fall = (y * 2 - Math.floor(play * 9) + k * 3) % 5;
            c(edge + 1 + k, y + Math.floor(k / 2), fall === 0 ? ':' : '|', fall === 0 ? 1 : 0);
          }
        }
        // And under it, only the aether.
        for (let k = 0; k < 18; k++) c(edge + 10 + Math.floor(noise(k, 31) * 14), Math.floor(noise(k, 32) * CARVE_H), Math.sin(play * 3 + k) > 0 ? '*' : '.', 1);
        line(c, edge, 8, edge, CARVE_H - 1);
      },
    },
    {
      x: 500,
      w: 60,
      title: 'THE UNMADE SEA',
      words: 'Beyond the edge is a sea of what was unmade and never found again. We do not sail it. Something there remembers us.',
      draw(c, w, play) {
        // Things only half there: a boat, a house, a person, each line coming and going.
        const half = (k: number): boolean => Math.sin(play * 1.7 + k * 1.3) > -0.2;
        for (let x = 0; x < w; x += 2) if (half(x)) c(x, CARVE_H - 6, '~');
        // A boat with no one in it, and a sail that is not quite there.
        for (let x = 6; x < 20; x++) if (half(x * 3)) c(x, CARVE_H - 7, x === 6 ? '\\' : x === 19 ? '/' : '_');
        for (let y = 3; y < 9; y++) if (half(y * 5)) c(13, CARVE_H - 7 - y, '|');
        for (let y = 3; y < 8; y++) if (half(y * 7 + 1)) c(14 + (y - 3), CARVE_H - 7 - y, '\\', 1);
        // Something large under the water, looking up.
        const eye = Math.sin(play * 0.6) > 0.3;
        ring(c, 42, CARVE_H - 2, 9, 0, '.');
        if (eye) {
          c(38, CARVE_H - 3, 'O', 1);
          c(46, CARVE_H - 3, 'O', 1);
        }
        for (let k = 0; k < 10; k++) if (half(k * 11)) person(c, 30 + (k % 4) * 6, 6 + Math.floor(k / 4) * 5, 'faint', 1);
      },
    },
    {
      x: 582,
      w: 58,
      title: 'ONE WITH A LANTERN',
      words: 'One day someone will come down carrying a light that holds. Show them everything. Hide nothing.',
      draw(c, w, play) {
        stair(c, 2, 4, 8, 6, 2);
        const f = Math.min(1, (play % 16) / 11);
        const x = Math.round(5 + f * 42);
        const y = Math.round(3 + f * 15);
        person(c, x, y, 'hold');
        // The light it carries, going out in rays.
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + play * 0.3;
          const r = 4 + ((play * 4 + k) % 5);
          c(Math.round(x + Math.cos(a) * r * 1.6), Math.round(y - 4 + Math.sin(a) * r * 0.6), k % 3 ? '.' : '*', 1);
        }
        // And all round the edge of the stone, the walls it will light, waiting.
        for (let k = 0; k < w; k += 4) c(k, CARVE_H - 1, 'o');
      },
    },
    {
      x: 1400,
      w: 120,
      title: 'THE NAMES OF LETHE',
      behind: 'names',
      words: 'Here we wrote our names, every one of us, and here at the end we let them go. The stone remembers that there were names. That is enough. That was always enough.',
      draw(c, w, play) {
        // A wall of cartouches, row on row, every one of them empty: the shapes of names, let go.
        for (let row = 0; row < 4; row++) {
          for (let k = 0; k < 9; k++) {
            const x = 3 + k * 13 + (row % 2) * 6;
            const y = 2 + row * 5;
            if (x + 10 > w) continue;
            const glint = Math.sin(play * 1.2 - k * 0.7 - row) > 0.85;
            c(x, y, '(', glint ? 1 : 0);
            for (let q = 1; q < 9; q++) c(x + q, y - 1, '_');
            for (let q = 1; q < 9; q++) c(x + q, y + 1, '-');
            c(x + 9, y, ')', glint ? 1 : 0);
            // Where a name was: only the faintest scratch, sometimes.
            if (noise(k + row * 9, 91) > 0.8) c(x + 3 + Math.floor(noise(k, row) * 4), y, '.', 1);
          }
        }
        // One cartouche at the end, still full: someone who did not let go.
        const fx = w - 14;
        c(fx, CARVE_H - 3, '(', 1);
        for (let q = 1; q < 9; q++) c(fx + q, CARVE_H - 3, glyph(q * 13), 1);
        c(fx + 9, CARVE_H - 3, ')', 1);
      },
      after: [
        { who: 'LINNET', text: 'Every one of them empty. All but one.' },
        { who: 'SERA', text: 'The one who would not let go. She’s still here.' },
      ],
    },
    {
      x: 664,
      w: 64,
      title: 'THE BLOOM',
      words: 'When the held names are set down at last, the world will bloom, and the light will come up from below, like this.',
      draw(c, w, play) {
        const cx = Math.floor(w / 2);
        const cy = CARVE_H - 6;
        const open = Math.min(1, (play % 14) / 9);
        for (let k = 0; k < 10; k++) {
          const a = Math.PI + (k / 9) * Math.PI;
          const len = 4 + open * 12;
          for (let r = 2; r < len; r++) {
            const x = Math.round(cx + Math.cos(a) * r * 1.8);
            const y = Math.round(cy + Math.sin(a) * r * 0.8);
            const edge = r > len - 2;
            c(x, y, edge ? '*' : Math.abs(Math.cos(a)) > 0.7 ? '-' : Math.cos(a) * Math.sin(a) > 0 ? '\\' : '/', edge ? 1 : 0);
          }
        }
        ring(c, cx, cy, 3, 1, 'o');
        line(c, cx, cy + 2, cx, CARVE_H - 1);
        for (let k = 0; k < 24; k++) {
          const f = ((play * 0.15 + noise(k, 41)) % 1 + 1) % 1;
          c(Math.round(cx + (noise(k, 42) - 0.5) * 50), Math.round(CARVE_H - 1 - f * CARVE_H), '.', 1);
        }
      },
    },
  ],
};

export const HALLS: Record<string, Hall> = { letting: LETTING, sounding: SOUNDING };

// ------------------------------------------------------------------ the scene

type Step =
  | { kind: 'pause'; s: number }
  | { kind: 'say'; who?: string; text: string; look?: Look }
  | { kind: 'choice'; who?: string; text: string; options: string[]; on: (i: number) => void }
  | { kind: 'do'; fn: () => void };

const FOLLOWERS: HeroKey[] = ['bryn', 'linnet', 'odalys'];

/**
 * The places that want magic (the Lens, a sealed door, anything lit or opened by a spell) are Sera's or
 * Ilm's to answer: the Lantern Knight's light, or a word read out of Ilm's book. Who can, here.
 */
export function radianceKnownBy(ilmWalks: boolean): HeroKey | null {
  const who: HeroKey[] = ilmWalks ? ['sera', 'ilm'] : ['sera'];
  for (const k of who) if (equippedDef(k).skills.some((sk) => sk.id === 'radiance')) return k;
  return null;
}

/** Ilm reading a word out of the book at a door: it floats open in front of him while he finds it. */
function drawFieldBook(s: Screen, sx: number, fy: number, e: number, _t: number): void {
  const st = bookAt(Math.min(e, 1.9), 1.1, 5, INK.frost, toScript('n'));
  drawReadingBook(s, sx + 12, fy + 4, st, -1);
}


export class Gallery {
  readonly hall: Hall;
  x = 14;
  facing = 1;
  /** The party has gone back up. */
  leaving = false;
  /** The party is taking a stair to another hall: which, and whether they arrive at its far end. */
  next: { id: string; atEnd: boolean } | null = null;
  /** A fight the hall wants started: one of the Kept, met in place (the battle is fought right here). */
  fight: { id: string; foes: string[]; lead: string } | null = null;
  /** Ilm walks with them (he has joined), and who follows Sera, in order. */
  readonly ilm: boolean;
  readonly team: HeroKey[];
  /** The camera, held by a scene: panning from one place to another. */
  private camLock: { from: number; to: number; t0: number; dur: number } | null = null;
  /** Where each follower stands for a scene, instead of trailing her. */
  private stand: number[] | null = null;
  /** How much the overlook's view is lit, 0 to 1: it brightens while the company looks. */
  private awe = 0;
  /** Seconds since Radiance filled this hall (Infinity once it has, on a later visit; -1 never). */
  private radiant = -1;
  private camX = 0;
  private readonly flags: Set<string>;
  private queue: Step[] = [];
  private reveal = 0;
  private readonly telling = new Telling();
  private choiceSel = 0;
  private moving = false;
  private stepT = 0;
  /** How long she has stood still: she lifts the lantern to the writing. */
  private still = 0;
  private follow: number[];
  private read: number[];
  private play: number[];
  private t = 0;
  private L = new Float32Array(COLS * ROWS);
  private warm = new Float32Array(COLS * ROWS);
  /** How much of each cell's light is Radiance. */
  private rad = new Float32Array(COLS * ROWS);
  private carved = new Int16Array(COLS * ROWS);
  private carvedCh: string[] = new Array(COLS * ROWS).fill('');

  constructor(id: string, flags: Set<string>, atEnd = false, ilm = false, company: HeroKey[] = FOLLOWERS) {
    this.hall = HALLS[id];
    this.flags = flags;
    // (He has joined, and he is with them now: after the Flood he may be lost, or gone for good.)
    this.ilm = ilm && company.includes('ilm');
    const here = FOLLOWERS.filter((k) => company.includes(k));
    this.team = this.ilm ? ['ilm', ...here] : here;
    if (atEnd) {
      this.x = this.hall.length - 30;
      this.facing = -1;
    }
    if (flags.has(`${this.hall.id}:radiant`)) this.radiant = Infinity;
    this.camX = this.camWant();
    this.follow = this.team.map((_, k) => this.x - 12 * (k + 1));
    this.read = this.hall.panels.map((_, k) => (flags.has(`${this.hall.id}:read:${k}`) ? 999 : 0));
    this.play = this.hall.panels.map(() => 0);
    if (!flags.has(`${this.hall.id}:came`)) {
      flags.add(`${this.hall.id}:came`);
      for (const l of this.hall.arrive) this.say(l.who, l.text);
    }
  }

  get busy(): boolean {
    return this.queue.length > 0;
  }

  private say(who: string | undefined, text: string): void {
    // Lines by whoever has left the company are not said.
    if (who && FOLLOWERS.includes(who.toLowerCase() as HeroKey) && !this.team.includes(who.toLowerCase() as HeroKey)) return;
    this.queue.push({ kind: 'say', who, text });
  }

  private ask(who: string | undefined, text: string, options: string[], on: (i: number) => void): void {
    this.queue.push({ kind: 'choice', who, text, options, on });
  }

  private woke(k: number): boolean {
    return this.flags.has(`${this.hall.id}:bowl:${k}`);
  }

  /** How many rows above the gallery floor the ground is at a place in the hall (terraces, the bridge). */
  floorAt(wx: number): number {
    const t = this.hall.terrain;
    if (!t) return 0;
    for (let k = 0; k + 1 < t.length; k++) {
      const [x0, h0] = t[k];
      const [x1, h1] = t[k + 1];
      if (wx >= x0 && wx <= x1) return Math.round(h0 + ((h1 - h0) * (wx - x0)) / Math.max(1, x1 - x0));
    }
    return t[t.length - 1][1];
  }

  private features<K extends Feature['kind']>(kind: K): Array<Extract<Feature, { kind: K }>> {
    return (this.hall.features ?? []).filter((f): f is Extract<Feature, { kind: K }> => f.kind === kind);
  }

  private opened(door: string): boolean {
    return this.flags.has(`${this.hall.id}:door:${door}`);
  }

  private keptDown(id: string): boolean {
    return this.flags.has(`${this.hall.id}:kept:${id}`);
  }

  /** A panel can be read and seen (one behind a door only once the door is open). */
  private shown(k: number): boolean {
    const b = this.hall.panels[k].behind;
    return !b || this.opened(b);
  }

  /** How far she can walk to the right just now: a closed door or a Kept still standing stops her. */
  private wall(): number {
    let lim = this.hall.length - 16;
    for (const d of this.features('door')) if (!this.opened(d.id)) lim = Math.min(lim, d.x - 22);
    for (const k of this.features('kept')) if (!this.keptDown(k.id)) lim = Math.min(lim, k.x - 20);
    return lim;
  }

  /** The battle is over: a Kept that lost is gone for good; a company that lost wakes further back. */
  afterBattle(won: boolean, id: string): void {
    if (won) {
      this.flags.add(`${this.hall.id}:kept:${id}`);
      this.say(undefined, 'Where it stood there is only a scatter of letters on the stone, and they are already fading. Something that was carried has been set down.');
    } else {
      this.x = Math.max(4, this.x - 40);
      this.camX = this.camWant();
      this.follow = this.team.map((_, k) => this.x - this.facing * 11 * (k + 1));
      this.say(undefined, 'They come to further back along the hall, in the dark, with the lantern still lit. The Kept have not moved.');
    }
  }

  // ------------------------------------------------------------------ input

  key(k: string): void {
    if (this.wait > 0) return;
    const head = this.queue[0];
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      if (head.kind === 'choice' && this.reveal >= head.text.length) {
        if (k === 'left' || k === 'up') this.choiceSel = (this.choiceSel + head.options.length - 1) % head.options.length;
        if (k === 'right' || k === 'down') this.choiceSel = (this.choiceSel + 1) % head.options.length;
      }
      if (k === 'confirm') {
        if (this.reveal < head.text.length) this.reveal = head.text.length;
        else {
          this.queue.shift();
          this.reveal = 0;
          if (head.kind === 'choice') {
            const pick = this.choiceSel;
            this.choiceSel = 0;
            head.on(pick);
          }
          audio.sfx('text');
        }
      }
      return;
    }
    // Something is about to happen (a second key in the same frame): it is not hers to act yet.
    if (head) return;
    if (k === 'confirm') this.interact();
  }

  /** What is within reach: a sleeping bowl, the way back up, or the stair down. */
  private near(cx = this.x + 7): { kind: 'bowl'; k: number } | { kind: 'lens' } | { kind: 'door'; id: string } | { kind: 'up' } | { kind: 'down' } | null {
    const b = this.hall.bowls.findIndex((bw, k) => !this.woke(k) && Math.abs(bw.x - cx) < 9);
    if (b >= 0) return { kind: 'bowl', k: b };
    if (this.hall.lens !== undefined && this.radiant < 0 && Math.abs(this.hall.lens - cx) < 12) return { kind: 'lens' };
    const door = this.features('door').find((d) => !this.opened(d.id) && Math.abs(d.x - cx) < 32);
    if (door) return { kind: 'door', id: door.id };
    if (cx < 17) return { kind: 'up' };
    if (cx > this.hall.length - 19) return { kind: 'down' };
    return null;
  }

  /** A click in the hall (hands.ts): to that place, or up to whatever is there, and then what Z does with it. */
  private aim(c: Pointed): void {
    const wx = c.x + this.cam();
    const n = this.near(wx);
    if (!n) {
      course.set(wx - 7);
      return;
    }
    const at = n.kind === 'bowl' ? this.hall.bowls[n.k].x : n.kind === 'lens' ? this.hall.lens! : n.kind === 'up' ? 12 : n.kind === 'down' ? this.hall.length - 15 : wx;
    const same = (): boolean => JSON.stringify(this.near()) === JSON.stringify(n);
    course.set(same() ? this.x : at - 7, () => same() && this.interact(), 999);
  }

  private interact(): void {
    const n = this.near();
    if (!n) return;
    if (n.kind === 'bowl') {
      this.flags.add(`${this.hall.id}:bowl:${n.k}`);
      audio.scene('bowlWakes');
      this.say(undefined, this.flags.has(`${this.hall.id}:bowl:any`) ? 'Sera holds the lantern up to the bowl. It takes the light, and keeps it.' : 'A bowl of old glass set in the wall, dark. Sera holds the lantern up to it and the glass takes the light like a held breath, and keeps it: pale, steady, cold. The carvings around it come out of the stone.');
      this.flags.add(`${this.hall.id}:bowl:any`);
      return;
    }
    if (n.kind === 'door') {
      const d = this.features('door').find((f) => f.id === n.id)!;
      if (!this.ilm) {
        for (const l of d.shut) this.say(l.who, l.text);
        return;
      }
      // Only a word read from Ilm's book opens it: he does the reading here, not Sera. He comes up past
      // her to the door; the others stand back.
      this.queue.push({
        kind: 'do',
        fn: () => {
          this.stand = this.team.map((key, k) => (key === 'ilm' ? d.x - 32 : this.x - 12 * k - 4));
          this.facing = 1;
        },
      });
      this.queue.push({ kind: 'pause', s: 1.6 });
      this.queue.push({
        kind: 'do',
        fn: () => {
          this.reading = this.t;
          audio.sfx('bookOpen');
          // And his voice, reading, under the pages: the word the door has been waiting for.
          audio.state('reads', true, 100);
          for (let k = 0; k < 5; k++) window.setTimeout(() => audio.sfx('pageTurn'), 450 + k * 140 + k * k * 18);
        },
      });
      for (const l of d.opened.slice(0, 2)) this.say(l.who, l.text);
      this.queue.push({ kind: 'do', fn: () => {
        this.flags.add(`${this.hall.id}:door:${d.id}`);
        this.reading = -1;
        audio.stoneDoor();
        window.setTimeout(() => audio.sfx('bookClose'), 300);
      } });
      for (const l of d.opened.slice(2)) this.say(l.who, l.text);
      this.queue.push({ kind: 'do', fn: () => (this.stand = null) });
      return;
    }
    if (n.kind === 'lens') {
      const who = radianceKnownBy(this.ilm);
      if (!who) {
        this.say(undefined, 'A ring of glass set into the floor, wide as a room, its edge cut with the same shapes as the walls. Sera holds the lantern over it and the glass drinks the light and stays dark: it wants far more than one lantern has.');
        this.say('LINNET', 'It’s a lamp. The whole floor is a lamp. You’d need a lamplighter’s whole art to fill it. Radiance, the old books call it.');
        if (this.ilm) this.say('ILM', 'Or the page it is written on. I do not have that page. Yet.');
        return;
      }
      const name = who === 'sera' ? 'SERA' : 'ILM';
      this.ask(name, who === 'sera' ? 'The Lens wants light. All of it. I could open the lantern all the way.' : 'Radiance. A lamplighter’s spell, written down by someone who had no lantern. It is on a page near the back.', ['Cast Radiance', 'Not yet'], (i) => {
        if (i === 0) this.cast();
      });
      return;
    }
    if (n.kind === 'up') {
      this.ask(undefined, this.hall.above ? 'The stair back up to the carved gallery.' : 'The stair back up to the drain room.', ['Go up', 'Stay'], (i) => {
        if (i !== 0) return;
        if (this.hall.above) this.next = { id: this.hall.above, atEnd: true };
        else this.leaving = true;
      });
      return;
    }
    if (this.hall.below) {
      const been = this.flags.has(`${this.hall.below}:came`);
      this.ask(undefined, been ? 'The great stair, down to the Sounding Hall.' : 'Here the gallery ends at the top of a stair as wide as a street, going down into the dark further than the lantern reaches. Somewhere below, water is running the wrong way.', ['Go down', 'Stay'], (i) => {
        if (i === 0) this.next = { id: this.hall.below as string, atEnd: false };
      });
      return;
    }
    for (const l of this.hall.end ?? [{ text: 'The hall goes on into the dark, further than anyone could walk tonight.' }]) this.say(l.who, l.text);
  }

  /** Radiance: the light let out all at once into the Lens, and from the Lens along every line of the hall. */
  private cast(): void {
    this.radiant = 0;
    this.flags.add(`${this.hall.id}:radiant`);
    this.still = 0;
    audio.scene('lens');
    this.queue.push({ kind: 'do', fn: () => undefined });
    this.wait = 5.5;
    for (const l of this.hall.lit ?? []) this.say(l.who, l.text);
  }

  /** Seconds the dialogue holds off while something is being shown. */
  private wait = 0;
  /** When Ilm began reading a word out of the book at a door (-1 when he is not). */
  private reading = -1;

  // ------------------------------------------------------------------ time

  update(dt: number, held: { left: boolean; right: boolean }): void {
    this.t += dt;
    if (this.radiant >= 0 && this.radiant !== Infinity) this.radiant += dt;
    if (this.wait > 0) this.wait -= dt;
    while (this.wait <= 0 && this.queue.length && (this.queue[0].kind === 'do' || this.queue[0].kind === 'pause')) {
      const q = this.queue.shift()!;
      if (q.kind === 'do') q.fn();
      else if (q.kind === 'pause') this.wait = q.s;
    }
    const head = this.wait > 0 ? undefined : this.queue[0];
    if (head && (head.kind === 'say' || head.kind === 'choice')) {
      const before = Math.floor(this.reveal);
      const who = personaOf(head.who);
      this.reveal = this.telling.tell(head, this.reveal, dt, who?.pace ?? 1);
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(voiceOfSpeaker(head.who));
    } else if (!this.queue.length) this.telling.rest();
    const dir = this.busy || this.leaving || this.next ? 0 : held.left ? -1 : held.right ? 1 : course.steer(this.x, SPEED * dt);
    if (this.busy) course.stop();
    this.moving = dir !== 0;
    const wasStill = this.still;
    this.still = this.moving ? 0 : this.still + dt;
    // The lantern's handle as she lifts it to the wall.
    if (wasStill < 0.25 && this.still >= 0.25 && !this.busy) audio.sfx('lantern');
    if (dir) {
      this.facing = dir;
      this.x = Math.max(2, Math.min(this.wall(), this.x + dir * SPEED * dt));
      // Footsteps on old stone, in time with the walk.
      this.stepT -= dt;
      if (this.stepT <= 0) {
        this.stepT = 0.34;
        audio.step(this.follow.length);
      }
    }
    // The others follow a step behind each, the way she is going (or stand where a scene puts them).
    this.follow = this.follow.map((fx, k) => {
      const want = this.stand ? this.stand[k] : this.x - this.facing * 11 * (k + 1);
      return fx + (want - fx) * Math.min(1, dt * (this.stand ? 1.4 : 3.2));
    });
    this.triggers();
    if (this.awe > 0 && this.awe < 1) this.awe = Math.min(1, this.awe + dt * 0.25);
    if (this.camLock) {
      const k = Math.min(1, (this.t - this.camLock.t0) / this.camLock.dur);
      const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      this.camX = this.camLock.from + (this.camLock.to - this.camLock.from) * e;
    } else this.camX += (this.camWant() - this.camX) * Math.min(1, dt * 2.5);
    // Carvings play while they are lit; writing is read while it stays in the light. Radiance reads it
    // all, wherever it is, as the light reaches it.
    const cam = this.cam();
    this.hall.panels.forEach((p, k) => {
      if (!this.shown(k)) return;
      const lx = Math.round(p.x + p.w / 2 - cam);
      const lit = lx >= 0 && lx < COLS ? this.lightAt(lx, TOP + 12) : 0;
      const wordsLit = lx >= 0 && lx < COLS ? Math.max(this.lightAt(lx, WORDS_Y + 2), this.lightAt(lx - 12, WORDS_Y + 2), this.lightAt(lx + 12, WORDS_Y + 2)) : 0;
      const R = this.radiantAtWorld(p.x + p.w / 2);
      if (lit > 0.35 || R > 0.5) this.play[k] += dt * Math.min(1, Math.max(lit, R));
      if (this.read[k] >= 999) return;
      const len = p.words.length;
      if (R > 0.5) this.read[k] = Math.min(len + 1, this.read[k] + dt * 70);
      else if (wordsLit > 0.45) this.read[k] = Math.min(len + 1, this.read[k] + dt * 22);
      else this.read[k] = Math.max(0, this.read[k] - dt * 8);
      if (this.read[k] >= len + 1) {
        this.read[k] = 999;
        this.flags.add(`${this.hall.id}:read:${k}`);
        if (R <= 0.5) audio.scene('wallRead');
        // Behind the round door the names are read long after the bloom, when the hall is all light.
        if (R <= 0.5 || p.behind) for (const l of p.after ?? []) this.say(l.who, l.text);
        if (this.hall.panels.every((q, j) => q.behind || this.read[j] >= 999)) this.finish();
      }
    });
  }

  /** Places that do something when the company reaches them: the overlook, a Kept in the way. */
  private triggers(): void {
    // A fight already handed to main.ts is not queued a second time behind it.
    if (this.busy || this.fight) return;
    const cx = this.x + 7;
    for (const o of this.features('overlook')) {
      if (cx < o.x0 + 30 || cx > o.x1 || this.flags.has(`${this.hall.id}:looked`)) continue;
      this.flags.add(`${this.hall.id}:looked`);
      this.lookOut(o);
      return;
    }
    for (const k of this.features('kept')) {
      if (this.keptDown(k.id) || this.x < k.x - 24) continue;
      const met = this.flags.has(`${this.hall.id}:met:${k.id}`);
      if (!met) {
        this.flags.add(`${this.hall.id}:met:${k.id}`);
        for (const l of k.meet) this.say(l.who, l.text);
      }
      this.queue.push({ kind: 'do', fn: () => (this.fight = { id: k.id, foes: k.foes, lead: k.lead }) });
      return;
    }
  }

  /**
   * The overlook: the company walks up to the rail and stands in a line, and the view pans out over Lethe
   * while it lights; they look, and say what they can; then the view comes back to them.
   */
  private lookOut(o: Extract<Feature, { kind: 'overlook' }>): void {
    const rail = o.x1 - 26;
    this.facing = 1;
    this.queue.push({
      kind: 'do',
      fn: () => {
        this.x = Math.min(this.x, rail);
        this.stand = this.team.map((_, k) => rail - 12 * (k + 1));
        this.awe = 0.01;
        const from = this.camX;
        this.camLock = { from, to: Math.min(this.hall.length - COLS, from + 95), t0: this.t, dur: 6.5 };
      },
    });
    this.queue.push({ kind: 'pause', s: 3.2 });
    for (const l of o.scene.slice(0, 2)) this.say(l.who, l.text);
    this.queue.push({ kind: 'pause', s: 1.5 });
    this.queue.push({
      kind: 'do',
      fn: () => {
        // Back to the company, looking.
        this.camLock = { from: this.camX, to: this.camWant() + 30, t0: this.t, dur: 3.5 };
      },
    });
    this.queue.push({ kind: 'pause', s: 3.5 });
    for (const l of o.scene.slice(2)) this.say(l.who, l.text);
    if (this.ilm) this.say('ILM', 'I heard three hundred voices sing at once, long ago, and thought it was the whole world singing. It was not even the first verse.');
    this.queue.push({
      kind: 'do',
      fn: () => {
        this.camLock = null;
        this.stand = null;
      },
    });
  }

  /** True while a scene is playing (the company is not the player's to walk). */
  get scene(): boolean {
    return !!this.camLock || !!this.stand;
  }

  /** Every wall read: what the hall gives (Linnet's copy of the Letting Gallery is pages for Ilm's book). */
  private finish(): void {
    const r = this.hall.reward;
    if (!r || this.flags.has(`${this.hall.id}:copied`)) return;
    this.flags.add(`${this.hall.id}:copied`);
    for (const l of r.lines) this.say(l.who, l.text);
    this.queue.push({
      kind: 'do',
      fn: () => {
        const worn = Object.values(inv.equip).some((e) => e.weapon === r.gear || e.wear === r.gear);
        if (!inv.pack.includes(r.gear) && !worn) inv.pack.push(r.gear);
      },
    });
  }

  /** How strongly Radiance lights a place in the hall, 0 to about 1. */
  private radiantAtWorld(wx: number, y = TOP + 10): number {
    if (this.radiant < 0 || this.hall.lens === undefined) return 0;
    return this.reached(wx, y, this.hall.lens) * this.shimmer(wx);
  }

  /** How far the front of the light has come over a place, 0 to 1 (on a later visit it is past everywhere). */
  private reached(wx: number, y: number, lens: number): number {
    if (this.radiant === Infinity) return 1;
    return Math.max(0, Math.min(1, (this.radiant * 75 - Math.hypot(wx - lens, (y - FEET) * 2.2)) / 30));
  }

  /** The light's slow shimmer, the same all the way down a column. */
  private shimmer(wx: number): number {
    return 1.05 + 0.1 * Math.sin(this.t * 1.3 - wx * 0.05);
  }

  /** Radiance has filled this hall. */
  get isRadiant(): boolean {
    return this.radiant >= 0;
  }

  /** True while Radiance is still spreading: the moment to watch. */
  get blooming(): boolean {
    return this.radiant >= 0 && this.radiant < 5;
  }

  readCount(): number {
    return this.read.filter((r) => r >= 999).length;
  }

  // ------------------------------------------------------------------ light

  /** Where the camera wants to be: Sera a third of the way in, the way she is going, so what she lights is beside her. */
  private camWant(): number {
    return Math.max(0, Math.min(this.hall.length - COLS, this.x + 7 - (this.facing > 0 ? 58 : COLS - 58)));
  }

  private cam(): number {
    return Math.round(this.camX);
  }

  private lightAt(x: number, y: number): number {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return 0;
    return this.L[y * COLS + x];
  }

  /** Every light in view, added up: warm from the lantern, cold from the aether and the woken bowls. */
  private relight(cam: number, t: number): void {
    this.L.fill(0);
    this.warm.fill(0);
    this.rad.fill(0);
    const lens = this.hall.lens;
    if (this.radiant >= 0 && lens !== undefined) {
      for (let x = 0; x < COLS; x++) {
        const shimmer = this.shimmer(x + cam);
        for (let y = 0; y < ROWS; y++) {
          const v = this.reached(x + cam, y, lens) * shimmer;
          if (v <= 0) continue;
          const i = y * COLS + x;
          this.L[i] += v;
          this.rad[i] = v;
        }
      }
    }
    const add = (lx: number, ly: number, rx: number, ry: number, power: number, warm: boolean): void => {
      const x0 = Math.max(0, Math.floor(lx - rx));
      const x1 = Math.min(COLS - 1, Math.ceil(lx + rx));
      const y0 = Math.max(0, Math.floor(ly - ry));
      const y1 = Math.min(ROWS - 1, Math.ceil(ly + ry));
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const d = Math.hypot((x - lx) / rx, (y - ly) / ry);
          if (d >= 1) continue;
          const v = power * (1 - d) * (1 - d * 0.35);
          const i = y * COLS + x;
          this.L[i] += v;
          if (warm) this.warm[i] += v;
        }
      }
    };
    // The lantern, held a little ahead of her; standing still, she lifts it to the writing.
    const lift = Math.min(1, this.still / 0.6);
    const sx = this.x - cam + 7 + this.facing * 4;
    add(sx, FEET - this.floorAt(this.x + 7) - 14 - lift * 12, 40 + lift * 4, 34, 1.5 + lift * 0.2 + 0.05 * Math.sin(t * 11), true);
    // The aether coming up through the floor, breathing slowly.
    for (const w of this.hall.wells) {
      const wx = w - cam;
      if (wx < -30 || wx > COLS + 30) continue;
      const breath = 0.75 + 0.25 * Math.sin(t * 0.9 + w);
      add(wx, FEET - 18, 18, 34, 1.15 * breath, false);
    }
    this.hall.bowls.forEach((b, k) => {
      const bx = b.x - cam;
      if (bx < -40 || bx > COLS + 40) return;
      if (this.woke(k)) add(bx, TOP + 8, 40, 30, 1.25, false);
      else add(bx, b.y + 1, 3, 2, 0.5, false);
    });
  }

  // ------------------------------------------------------------------ drawing

  /**
   * The hall behind a fight fought in it: the exact place where the Kept stood, lit by the lantern and
   * whatever else lights it there, with no company drawn (the battle draws its own) and no box.
   */
  backdrop(s: Screen, t: number, wx: number): void {
    const keep = { x: this.x, camX: this.camX, camLock: this.camLock, stand: this.stand };
    this.camLock = null;
    this.stand = null;
    this.x = Math.max(2, wx - 50);
    this.camX = Math.max(0, Math.min(this.hall.length - COLS, wx - COLS / 2));
    this.draw(s, t, true);
    Object.assign(this, keep);
  }

  /** The hall as the lit page wants it: where things are, and nothing about how they look. */
  get plan(): HallPlan {
    if (this.planned) return this.planned;
    const h = this.hall;
    const over = this.features('overlook')[0];
    const tier = this.features('tiers')[0];
    const bridge = this.features('bridge')[0];
    return (this.planned = {
      id: h.id, grand: !!h.grand, length: h.length, panels: h.panels.map((p) => ({ x: p.x, w: p.w })), wells: h.wells, bowls: h.bowls, lens: h.lens, floorAt: (wx) => this.floorAt(wx),
      tiers: tier && [tier.x0, tier.x1], overlook: over && [over.x0, over.x1], bridge: bridge && [bridge.x0, bridge.x1], upfall: this.features('upfall')[0]?.x, door: this.features('door')[0]?.x,
    });
  }
  private planned: HallPlan | null = null;

  /** How far Ilm has stepped out past her at a door, 0 to 1. */
  private out = 0;
  private outAt = 0;

  /** The company and whoever is in their way, each on the stone they really stand on. */
  private standing(t: number): Stand[] {
    const none = { from: null, k: 1, hurt: 0, dying: 0, dark: false, unmade: 0, palms: 0, weapon: '' };
    const out: Stand[] = [];
    const put = (uid: string, key: string, x: number, w: number, h: number, more: Partial<Stand>): void => {
      const sx = x - this.camX;
      if (sx < -20 || sx > COLS + 4) return;
      const at = lit.along(sx + w / 2, this.camX);
      // The floor under their feet, a step taken over a pace or so.
      let rise = 0;
      for (let k = -2; k <= 2; k++) rise += this.floorAt(Math.max(0, Math.min(this.hall.length, Math.round(at.cell + k)))) / 5;
      out.push({ ...none, uid, key, side: 'party', x: sx, y: FEET - rise - h, w, h, pose: 'idle', at: at.on(rise), ...more });
    };
    const flip = this.facing > 0;
    const sera = heroArt('sera');
    // Standing still, she lifts the lantern to the wall.
    put('hall-sera', 'sera', this.x, sera.w, sera.h, { walker: true, flip, flame: 1, pose: this.moving ? 'walk' : this.still > 0.25 && !this.stand ? 'cast' : 'idle' });
    // At a door he comes past her, nearer to us, so that nobody stands inside anybody.
    const dt = Math.max(0, Math.min(0.1, t - this.outAt));
    this.outAt = t;
    const past = !!this.stand && this.team[0] === 'ilm' && this.features('door').some((d) => this.stand![0] === d.x - 32);
    this.out += ((past ? 1 : 0) - this.out) * (1 - Math.exp(-dt * 2.2));
    this.team.forEach((key, k) => {
      const a = heroArt(key);
      const want = this.stand ? this.stand[k] : this.x - this.facing * 11 * (k + 1);
      const reading = key === 'ilm' && this.reading >= 0;
      const walking = Math.abs(this.follow[k] - want) > 0.6 || this.moving;
      const n = out.length;
      const by = key === 'ilm' && this.out > 0.01 ? this.out * Math.max(0, this.x + 9 - this.follow[k]) : 0;
      put(`hall-${key}`, key, this.follow[k] + by, a.w, a.h, { walker: true, flip, flame: 0, pose: reading ? 'cast' : walking ? 'walk' : 'idle', palms: reading ? (this.t - this.reading > 1.1 ? 1 : -1) : 0 });
      if (key === 'ilm' && out[n]?.at) out[n].at![2] += 0.55 * this.out;
    });
    for (const f of this.features('kept')) {
      if (this.keptDown(f.id)) continue;
      const a = foeArt('kept');
      // Those on the bridge stand in the way; those at the door sit with their backs to it, lower, until they get up.
      f.foes.forEach((_, j) => put(`hall-kept-${f.id}-${j}`, 'kept', f.x + j * 14 - (f.foes.length - 1) * 4 - 3, a.w, f.id === 'door' ? a.h * 0.8 : a.h, { side: 'foes', flip: true, state: undefined }));
    }
    return out;
  }

  /** The hall on the lit page, under rows 3 to 46: its own stone, its own light, and everyone in it. */
  private drawLit(s: Screen, t: number): void {
    const cam = this.cam();
    const cold: Array<{ x: number; k: number; aside: boolean; n: number }> = [];
    for (let k = 0; k < 4; k++) {
      const span = this.hall.length;
      const hx = ((k * 173 + t * (k % 2 ? 3.5 : -2.8)) % span + span) % span;
      const sx = Math.round(hx - cam);
      if (sx < 0 || sx > COLS - 3 || this.floorAt(Math.round(hx)) > 0) continue;
      const L = this.lightAt(sx, FEET - 4);
      const warm = this.warm[(FEET - 4) * COLS + sx];
      const v = Math.min(1, (L - 0.2) * 2) * Math.max(0, 1 - warm / Math.max(0.01, L * 0.6));
      if (v > 0.05) cold.push({ x: hx, k: v, aside: Math.abs(sx - (this.x - cam + 7)) < 10, n: k });
    }
    lit.start();
    lit.model(hallModel({
      t, plan: this.plan, cam: this.camX, radiant: this.radiant, awe: this.awe, light: (x, y) => this.lightAt(x, y),
      play: (k) => this.play[k],
      cut: (k, c) => {
        const p = this.hall.panels[k];
        const carve: Carve = (x, y, ch, tone = 0) => c.mark(x, y, ch, tone);
        carve.cut = c;
        p.draw(carve, p.w, this.play[k]);
      },
      shown: (k) => this.shown(k),
      words: (k) => {
        const p = this.hall.panels[k];
        return { title: p.title, titled: this.titled(k), read: this.read[k] >= 999, lines: s.wrap(p.words, p.w - 2).slice(0, 3), upTo: this.read[k] };
      },
      script: toScript,
      woke: (k) => this.woke(k),
      word: this.reading >= 0 ? Math.min(1, (this.t - this.reading) / 2.2) : this.features('door').some((d) => this.opened(d.id)) ? 1 : 0,
      open: this.features('door').some((d) => this.opened(d.id)),
      stands: this.standing(t), folk: cold,
    }));
    litPage.rows = FEET + 5;
    s.fill(0, 0, COLS, 3, INK.ink);
    s.hole(0, 3, COLS, FEET + 2);
    // A bowl she could wake, once she is under it.
    this.hall.bowls.forEach((b, k) => {
      const bx = Math.round(b.x - cam);
      if (!this.woke(k) && Math.abs(this.x + 7 - b.x) < 12 && Math.sin(t * 4) > 0) s.set(bx, b.y - 3, '?', INK.bone);
    });
    this.drawHead(s);
    this.table.sit(s, this.queue, this.reveal, true, this.wait > 0);
    this.drawBox(s, t);
  }

  /** How many letters of the name over a panel are in English: as the light and Sera come to it, and for good once all of it is read. */
  private titled(k: number): number {
    const p = this.hall.panels[k];
    const done = this.read[k] >= 999;
    const mid = p.x + p.w / 2;
    const near = Math.abs(this.x + 7 - mid) < p.w / 2 + 14 && this.lightAt(Math.round(mid - this.camX), TOP - 1) > 0.3;
    return readIf(p, p.title.length, done || near, this.t, done);
  }

  /** Where we are. */
  private drawHead(s: Screen): void {
    s.text(1, 0, this.hall.place, INK.dust);
    s.sweep(this.hall.place.length + 3, 0, this.hall.name, readFresh('hall', this.hall.name, this.t), INK.dust, INK.brass, INK.paper);
    const n = this.readCount();
    const of = this.hall.panels.filter((_, k) => this.shown(k)).length;
    s.text(COLS - 1 - `${n}/${of} READ`.length, 0, `${n}/${of} READ`, n === of ? INK.gold : INK.dust);
  }

  /** Drawing the hall behind a fight. */
  private behindFight = false;

  draw(s: Screen, t: number, behindFight = false): void {
    this.behindFight = behindFight;
    const cam = this.cam();
    this.relight(cam, t);
    if (!behindFight) {
      this.drawLit(s, t);
      return;
    }
    if (behindFight) {
      // A fight is lit all round: the lantern is in the middle of it, and the foes are in its light.
      for (let i = 0; i < this.L.length; i++) {
        const y = Math.floor(i / COLS);
        const v = 0.55 * Math.max(0, 1 - Math.abs(y - 26) / 30);
        this.L[i] += v;
        this.warm[i] += v;
      }
    }
    s.fill(0, 0, COLS, ROWS, INK.ink);

    // The roof of the cavern, dripping, a long way up.
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < COLS; x++) {
        const wx = x + Math.floor(cam * 0.6);
        if (noise(wx, 3) < 0.22 && y < 1 + Math.floor(noise(wx, 4) * 2)) s.set(x, y, noise(wx, 5) > 0.5 ? 'V' : 'v', this.lightAt(x, y) > 0.3 ? INK.slate : INK.panel);
      }
    }

    // The carvings, as they stand right now, into a layer the light will show.
    this.carved.fill(0);
    this.hall.panels.forEach((p, k) => {
      const px = p.x - cam;
      if (px > COLS || px + p.w < 0 || !this.shown(k)) return;
      p.draw(
        (x, y, ch, tone = 0) => {
          const X = Math.round(px + x);
          const Y = Math.round(TOP + y);
          if (X < 0 || X >= COLS || Y < TOP || Y >= TOP + CARVE_H) return;
          const i = Y * COLS + X;
          this.carved[i] = tone ? 2 : 1;
          this.carvedCh[i] = ch;
        },
        p.w,
        this.play[k],
      );
    });
    // Pillars between the panels, holding the roof up, cut like everything else. A great hall has no
    // pillars: its stones stand on their own, and between them is the dark (and Lethe in it).
    const pillars: number[] = [];
    const ps = this.hall.panels;
    if (!this.hall.grand) for (let k = 0; k + 1 < ps.length; k++) pillars.push(Math.round((ps[k].x + ps[k].w + ps[k + 1].x) / 2));
    // What stands in each column of the page, worked out once for the column: whether there is stone, its cut edge, a pillar.
    const stone: boolean[] = [];
    const edge: boolean[] = [];
    const pillarAt: Array<number | undefined> = [];
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      stone.push(!this.hall.grand || ps.some((p, k) => wx >= p.x - 3 && wx < p.x + p.w + 3 && this.shown(k)));
      edge.push(!!this.hall.grand && ps.some((p) => wx === p.x - 3 || wx === p.x + p.w + 2));
      pillarAt.push(pillars.find((px) => Math.abs(wx - px) <= 2));
    }
    if (this.hall.grand) this.drawCity(s, cam, t);

    // The wall: dark stone in courses. Where the light falls it glows (warm or cold), and the carving shows.
    for (let y = 2; y < FEET; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        const L = this.L[i];
        const warm = this.warm[i] > L * 0.5;
        const wx = x + cam;
        if (!stone[x]) continue;
        const R = this.rad[i] > L * 0.5;
        // A soft pool of light on the stone, its edge broken up so it reads as glow, not a disc.
        const glow = L > 0.34 + bayerAt(x, y) * 0.42;
        const bg = glow ? INK.panel : INK.ink;
        s.fill(x, y, 1, 1, bg);
        // The edge of a standing stone, cut square.
        if (edge[x] && L > 0.15) {
          s.set(x, y, '|', R ? INK.brass : warm ? INK.dust : INK.slate, bg);
          continue;
        }
        const pillar = pillarAt[x];
        if (pillar !== undefined && L > 0.1) {
          const d = wx - pillar;
          const ch = y === TOP - 2 ? '=' : y === TOP - 1 ? (Math.abs(d) === 2 ? (d < 0 ? '/' : '\\') : '_') : Math.abs(d) === 2 ? '|' : d === 0 && y % 3 === 0 ? ':' : ' ';
          if (ch !== ' ') s.set(x, y, ch, L > 0.6 ? (warm ? INK.brass : INK.teal) : INK.slate, bg);
          continue;
        }
        if (this.carved[i] && L > 0.16) {
          const hi = this.carved[i] === 2;
          const ink = R
            ? L > 0.8 ? (hi ? INK.paper : INK.gold) : hi ? INK.gold : INK.brass
            : L > 0.8 ? (hi ? INK.paper : warm ? INK.gold : INK.frost) : L > 0.42 ? (hi ? (warm ? INK.gold : INK.lilac) : warm ? INK.brass : INK.teal) : warm ? INK.dust : INK.slate;
          s.set(x, y, this.carvedCh[i], ink, bg);
          continue;
        }
        if (L < 0.1) continue;
        // Courses of stone: a seam every six rows, a joint every twelve cells, offset course by course.
        const course = Math.floor(y / 6);
        const seam = y % 6 === 0;
        const joint = (wx + course * 6) % 12 === 0;
        if (seam || joint) s.set(x, y, seam ? '_' : '|', L > 0.6 ? (warm ? INK.dust : INK.slate) : INK.panel, bg);
        else if (noise(wx, y) < 0.04 + L * 0.1) s.set(x, y, noise(wx, y + 1) > 0.5 ? '.' : '\'', L > 0.6 ? INK.slate : INK.panel, bg);
      }
    }
    // The cornice over the carvings, with each panel's name cut into it.
    for (let x = 0; x < COLS; x++) {
      const L = this.lightAt(x, TOP - 1);
      if (L < 0.15 || !stone[x]) continue;
      s.set(x, TOP - 1, '^v'[(x + cam) % 2], L > 0.6 ? INK.teal : INK.slate);
    }
    this.hall.panels.forEach((p, k) => {
      const px = p.x - cam;
      if (px > COLS || px + p.w < 0) return;
      const tl = this.lightAt(Math.round(px + p.w / 2), TOP - 1);
      if (tl < 0.3 || !this.shown(k)) return;
      const tx = Math.round(px + (p.w - p.title.length) / 2);
      s.fill(tx - 1, TOP - 1, p.title.length + 2, 1, INK.ink);
      s.sweep(tx, TOP - 1, p.title, this.titled(k), tl > 0.7 ? INK.bone : INK.dust, tl > 0.7 ? INK.gold : INK.brass, INK.paper);
    });

    // The writing, along the top of each panel: Vellish until it is read, and English sweeping through it
    // while it stays in the light. Only what the light reaches shows at all.
    this.hall.panels.forEach((p, k) => {
      const px = p.x - cam;
      if (px > COLS || px + p.w < 0) return;
      if (!this.shown(k)) return;
      const lines = s.wrap(p.words, p.w - 2);
      let left = this.read[k] >= 999 ? 999 : this.read[k];
      lines.slice(0, 3).forEach((ln, j) => {
        const lx = Math.round(px + 1 + (p.w - 2 - ln.length) / 2);
        const ly = WORDS_Y + j * 2;
        for (let c = 0; c < ln.length; c++) {
          const here = this.lightAt(lx + c, ly);
          if (here < 0.18 || ln[c] === ' ') continue;
          const dim = here < 0.5;
          const english = c < left;
          const front = english && c >= left - 1 && left < 999;
          s.set(lx + c, ly, english ? ln[c] : toScript(ln[c]), front ? INK.paper : english ? (dim ? INK.dust : INK.bone) : dim ? INK.brass : INK.gold);
        }
        left -= ln.length + 1;
      });
    });

    // The bowls in the wall.
    this.hall.bowls.forEach((b, k) => {
      const bx = Math.round(b.x - cam);
      if (bx < -3 || bx > COLS + 3) return;
      const on = this.woke(k);
      s.text(bx - 2, b.y, '\\___/', on ? INK.frost : INK.slate);
      if (on) s.text(bx - 1, b.y - 1, Math.sin(t * 2 + k) > 0 ? '.o.' : ':O:', INK.paper);
      else if (Math.abs(this.x + 7 - b.x) < 12) s.set(bx, b.y - 1, Math.sin(t * 4) > 0 ? '?' : ' ', INK.dust);
    });

    // The aether rising out of the floor.
    for (const w of this.hall.wells) {
      const wx = w - cam;
      if (wx < -6 || wx > COLS + 6) continue;
      for (let k = 0; k < 22; k++) {
        const f = ((t * (0.12 + noise(k, w) * 0.1) + noise(k, w + 1)) % 1 + 1) % 1;
        const x = Math.round(wx + (noise(k, w + 2) - 0.5) * 10 + Math.sin(t + k) * 1.5);
        const y = Math.round(FEET - f * (FEET - TOP));
        s.set(x, y, f > 0.7 ? '\'' : f > 0.35 ? ':' : '.', f > 0.7 ? INK.slate : INK.frost);
      }
      s.text(Math.round(wx) - 3, FEET, '(=====)', INK.teal);
    }

    // Lethe's people: soft shapes in the light, going on with their day. They step aside for strangers.
    for (let k = 0; k < 4; k++) {
      const span = this.hall.length;
      const hx = ((k * 173 + t * (k % 2 ? 3.5 : -2.8)) % span + span) % span;
      const sx = Math.round(hx - cam);
      if (sx < 0 || sx > COLS - 3) continue;
      const L = this.lightAt(sx, FEET - 4);
      if (L < 0.3 || this.warm[(FEET - 4) * COLS + sx] > L * 0.6) continue;
      const near = Math.abs(sx - (this.x - cam + 7)) < 10;
      const ink = near ? INK.panel : INK.slate;
      const lift = near ? -2 : 0;
      s.set(sx, FEET - 9 + lift, 'o', ink);
      for (let y = FEET - 8; y < FEET; y++) if (y % 2 === k % 2) s.set(sx, y + lift, ':', ink);
    }

    this.drawFeatures(s, cam, t);

    // The floor, with black water inlaid along it, running uphill (left, against the stair). Where the
    // floor climbs (terraces), the stone under it is solid; where it is a bridge, there is dark under it.
    const bridges = this.features('bridge');
    for (let x = 0; x < COLS; x++) {
      const wx = x + cam;
      const h = this.floorAt(wx);
      if (h > 0) {
        const L = this.lightAt(x, FEET - h - 1);
        const onBridge = bridges.some((b) => wx >= b.x0 && wx <= b.x1);
        s.set(x, FEET - h, '_', L > 0.5 ? INK.bone : INK.slate, onBridge ? INK.ink : INK.panel);
        if (onBridge) {
          s.set(x, FEET - h + 1, wx % 6 === 0 ? 'V' : '=', L > 0.5 ? INK.dust : INK.panel);
          if (wx % 6 === 0) s.set(x, FEET - h - 2, '|', L > 0.4 ? INK.dust : INK.panel);
          s.set(x, FEET - h - 3, '-', L > 0.4 ? INK.dust : INK.panel);
          for (let y = FEET - h + 2; y <= FEET + 2; y++) s.set(x, y, ' ', INK.ink, INK.ink);
        } else if (this.features('overlook').some((o) => wx >= o.x0 - 4 && wx < (bridges[0]?.x0 ?? o.x1))) {
          // The overlook is a balcony out over the dark: a thin slab, with the view under it.
          s.set(x, FEET - h + 1, (wx % 5 === 0 ? 'V' : '='), L > 0.4 ? INK.slate : INK.panel, INK.panel);
        } else {
          // The terrace itself, cut stone in courses.
          for (let y = FEET - h + 1; y <= FEET + 2; y++) s.set(x, y, (y - (FEET - h)) % 3 === 0 ? '_' : (wx + y * 2) % 7 === 0 ? '|' : ' ', L > 0.45 ? INK.slate : INK.panel, INK.panel);
        }
        continue;
      }
      const L = this.lightAt(x, FEET - 1);
      s.set(x, FEET, '_', L > 0.5 ? INK.slate : INK.panel);
      s.set(x, FEET + 1, (wx + Math.floor(t * 6)) % 7 === 0 ? '<' : '-', L > 0.5 ? INK.teal : INK.panel);
      if (L > 0.4 && noise(wx, Math.floor(t * 3)) > 0.985) s.set(x, FEET + 1, '>', INK.frost);
      s.set(x, FEET + 2, wx % 12 === 0 ? '|' : '_', L > 0.5 ? INK.slate : INK.panel);
    }

    if (behindFight) {
      this.drawLens(s, cam, t);
      this.drawBloom(s, cam, t);
      return;
    }
    // The party: Sera with the lantern, the others a step behind each.
    // Whoever has stepped out in front of Sera (Ilm, at a door) is drawn after her, nearer.
    const ahead = (fx: number): boolean => (this.facing > 0 ? fx > this.x + 2 : fx < this.x - 2);
    const order = this.team.map((key, k) => ({ key, k, x: this.follow[k] })).reverse();
    const drawFollower = (f: { key: HeroKey; k: number; x: number }): void => {
      const sx = Math.round(f.x - cam);
      if (sx < -16 || sx > COLS) return;
      const want = this.stand ? this.stand[f.k] : this.x - this.facing * 11 * (f.k + 1);
      const walking = Math.abs(f.x - want) > 0.6 || this.moving;
      const fy = FEET - this.floorAt(Math.round(f.x) + 7) - 18 + (f.key === 'bryn' ? 2 : 0);
      const reading = f.key === 'ilm' && this.reading >= 0;
      drawHero(s, f.key, sx, fy, t + f.k * 0.17, reading ? 'cast' : walking ? 'walk' : 'idle', 0, { flip: this.facing > 0, palms: reading ? (this.t - this.reading > 1.1 ? 1 : -1) : 0 });
      if (reading) drawFieldBook(s, sx, fy, this.t - this.reading, t);
    };
    for (const f of order) if (!ahead(f.x)) drawFollower(f);
    drawHero(s, 'sera', Math.round(this.x - cam), FEET - this.floorAt(Math.round(this.x) + 7) - 18, t, this.moving ? 'walk' : 'idle', 0, { flip: this.facing > 0, lantern: true });
    for (const f of order) if (ahead(f.x)) drawFollower(f);

    this.drawLens(s, cam, t);
    this.drawBloom(s, cam, t);

    this.drawHead(s);

    this.drawBox(s, t);
  }

  /** The hall's other places: terraces, the overlook and its view, water climbing, the door, the Kept. */
  private drawFeatures(s: Screen, cam: number, t: number): void {
    const vis = (x0: number, x1: number): boolean => x1 - cam >= -10 && x0 - cam <= COLS + 10;
    const lit = (x: number, y: number): number => (x < 0 || x >= COLS || y < 0 || y >= ROWS ? 0 : this.L[y * COLS + x]);

    // The overlook's view: the cavern opening out, and Lethe going down in rings into the light below.
    for (const o of this.features('overlook')) {
      if (!vis(o.x0, o.x1 + 320)) continue;
      const k = Math.max(this.awe, this.radiant >= 0 ? 1 : 0.45);
      this.drawLethe(s, Math.max(0, Math.round(o.x0 - 6 - cam)), Math.min(COLS, Math.round(o.x1 + 300 - cam)), o.x1 + 40 - cam, k, t);
      // The rail along the edge, carved, with the light behind it.
      for (let wx = o.x0; wx <= o.x1; wx++) {
        const x = wx - cam;
        if (x < 0 || x >= COLS) continue;
        const fy = FEET - this.floorAt(wx);
        s.set(x, fy - 5, '_', INK.dust);
        s.set(x, fy - 4, wx % 4 === 0 ? 'Y' : '=', INK.bone);
        if (wx % 4 === 0) for (let y = fy - 3; y < fy; y++) s.set(x, y, '|', INK.dust);
      }
    }

    // The terraces: carved seats along every step, row on row, where ten thousand sat.
    for (const tr of this.features('tiers')) {
      if (!vis(tr.x0, tr.x1)) continue;
      for (let wx = tr.x0; wx <= tr.x1; wx++) {
        const x = wx - cam;
        if (x < 0 || x >= COLS) continue;
        const fy = FEET - this.floorAt(wx);
        const L = lit(x, fy - 1);
        if (wx % 3 === 0) s.set(x, fy - 1, 'n', L > 0.6 ? INK.bone : L > 0.25 ? INK.slate : INK.panel);
        // Behind, the tiers going up and back into the dark: the rest of the choir's seats.
        for (let r = 1; r < 6; r++) {
          const y = fy - 3 - r * 3;
          if (y < TOP) break;
          const v = lit(x, y) + (this.radiant >= 0 ? 0.6 : 0.2);
          if (v < 0.18) continue;
          if ((wx + r) % 3 === 0) s.set(x, y, 'o', v > 0.7 ? INK.slate : INK.panel);
          else if ((wx + r) % 3 === 1) s.set(x, y + 1, '_', INK.panel);
        }
      }
    }

    // Water climbing the cavern wall, upward to the roof, catching what light there is.
    for (const u of this.features('upfall')) {
      if (!vis(u.x - 8, u.x + 8)) continue;
      const cx = u.x - cam;
      for (let y = 1; y <= FEET; y++) {
        for (let dx = -4; dx <= 4; dx++) {
          const x = Math.round(cx + dx + Math.sin(y * 0.3 + t) * 0.6);
          if (x < 0 || x >= COLS) continue;
          const flow = (y + Math.floor(t * 9) + dx * 3) % 6;
          const edge = Math.abs(dx) === 4;
          s.set(x, y, edge ? ':' : flow === 0 ? '^' : '|', flow === 0 ? INK.paper : edge ? INK.slate : INK.frost, Math.abs(dx) < 3 ? INK.panel : undefined);
        }
      }
      // Where it leaves the pool at the bottom, spray going the wrong way.
      for (let m = 0; m < 10; m++) {
        const f = ((t * 1.4 + m / 10) % 1 + 1) % 1;
        s.set(Math.round(cx + (noise(m, 3) - 0.5) * 14), Math.round(FEET - 2 - f * 6), '\'', INK.frost);
      }
    }

    // The sealed door: a great round stone with one ring of letters cut round it. Ilm reads it open.
    for (const d of this.features('door')) {
      if (!vis(d.x - 16, d.x + 16)) continue;
      const open = this.opened(d.id);
      // Open, it has rolled aside into a slot in the wall, past the doorway.
      const cx = d.x - cam + (open ? 22 : 0);
      const cy = FEET - this.floorAt(d.x) - 10;
      const reading = this.reading >= 0 ? Math.min(1, (this.t - this.reading) / 2.2) : open ? 1 : 0;
      for (let y = -10; y <= 10; y++) {
        for (let x = -14; x <= 14; x++) {
          const r = Math.hypot(x / 14, y / 10);
          if (r > 1) continue;
          const X = Math.round(cx + x);
          const Y = cy + y;
          if (X < 0 || X >= COLS || Y < 1 || Y >= FEET - this.floorAt(d.x)) continue;
          const L = lit(X, Y);
          if (r > 0.82) {
            const a = (Math.atan2(y, x) + Math.PI) / (Math.PI * 2);
            const on = a < reading;
            s.set(X, Y, toScript('aeilnorstuvhm'[Math.floor(a * 40) % 13]), on ? INK.gold : L > 0.4 ? INK.slate : INK.panel, on ? INK.plum : INK.ink);
          } else if (!open || Math.abs(x) > 8) s.set(X, Y, (x * 3 + y) % 7 === 0 ? '.' : ' ', INK.slate, L > 0.45 ? INK.panel : INK.ink);
        }
      }
      if (open) {
        // The doorway it leaves: a round dark opening with a lip of cut stone.
        for (let q = 0; q < 40; q++) {
          const a = (q / 40) * Math.PI * 2;
          const X = Math.round(d.x - cam + Math.cos(a) * 14);
          const Y = Math.round(cy + Math.sin(a) * 10);
          if (X >= 0 && X < COLS && Y > 0 && Y < FEET - this.floorAt(d.x)) s.set(X, Y, 'o', lit(X, Y) > 0.4 ? INK.dust : INK.slate);
        }
      }
    }

    // The Kept, standing where they stopped, heavy with names (in a fight against them, they are the foes).
    for (const k of this.features('kept')) {
      if (this.keptDown(k.id) || !vis(k.x - 16, k.x + 16) || this.behindFight) continue;
      k.foes.forEach((_, j) => {
        const x0 = Math.round(k.x - cam + j * 9 - (k.foes.length - 1) * 4);
        const base = FEET - this.floorAt(k.x);
        const breathe = Math.round(Math.sin(t * 0.7 + j) * 0.6);
        const L = Math.max(lit(x0 + 3, base - 6), 0.25);
        const ink = L > 0.6 ? INK.dust : INK.slate;
        const rows = ['  ___  ', ' /###\\ ', '|#####|', '|#####|', '|#####|', '|#####|', '|#####|', ' \\###/ ', '  |#|  ', ' /###\\ '];
        rows.forEach((r, y) => {
          for (let q = 0; q < r.length; q++) {
            if (r[q] === ' ') continue;
            const X = x0 + q;
            const Y = base - rows.length + y + (y < 3 ? breathe : 0);
            if (X < 0 || X >= COLS) continue;
            if (r[q] === '#') s.set(X, Y, noise(q + j * 7, y + Math.floor(t * 0.5)) > 0.5 ? toScript('aeilnorstuvhm'[(q * 5 + y * 3 + j) % 13]) : ':', noise(q, y + j) > 0.85 ? INK.brass : ink, INK.ink);
            else s.set(X, Y, r[q], ink, INK.ink);
          }
        });
      });
    }
  }

  /**
   * Lethe from above, between screen columns x0 and x1, centred on cx: the city going down in rings,
   * street under street, into a pale light that comes up from the bottom of the world; the rings are dark
   * against it, every window lit; towers hang into the view from the roof on chains as long as rivers;
   * water climbs the far walls. `k` is how lit it is (it brightens while the company looks).
   */
  private drawLethe(s: Screen, x0: number, x1: number, cx: number, k: number, t: number): void {
    // The pit: a funnel going down in rings, and the light from the bottom of the world filling it, pale
    // at the rim and nearly white at the bottom. Outside the funnel, the cavern's dark walls.
    for (let y = 12; y < FEET + 3; y++) {
      const depth = Math.max(0, (y - 14) / (FEET - 12));
      const half = Math.max(8, 92 - depth * 82);
      for (let x = x0; x < x1; x++) {
        const q = Math.abs(x - cx) / half;
        if (q > 1.05) {
          if ((x * 3 + y * 7) % 11 === 0 && k > 0.3) s.set(x, y, '.', INK.panel);
          continue;
        }
        const v = k * (0.3 + depth * 0.85) * (1 - q * q * 0.6);
        const b = bayerAt(x, y) * 0.18;
        const bg = v > 0.92 + b ? INK.frost : v > 0.7 + b ? INK.teal : v > 0.45 + b ? INK.slate : v > 0.22 + b ? INK.panel : INK.ink;
        s.fill(x, y, 1, 1, bg);
      }
    }
    const inside = (x: number): boolean => x >= x0 && x < x1;
    // Water climbing the far walls of the pit, toward the roof.
    for (const side of [-1, 1]) {
      const wx = Math.round(cx + side * 88);
      for (let y = 2; y < FEET; y++) {
        for (let dx = -1; dx <= 1; dx++) {
          const x = wx + dx + Math.round(Math.sin(y * 0.4 + t) * 0.5);
          if (!inside(x)) continue;
          s.set(x, y, (y + Math.floor(t * 8) + dx) % 5 === 0 ? '^' : '|', k > 0.6 ? INK.paper : INK.frost);
        }
      }
    }
    // The rings of the city, from the rim down: back of each ring dim, front of it dark against the
    // glow, windows lit all round. A street spirals down from ring to ring.
    for (let r = 0; r < 9; r++) {
      const ry0 = 15 + r * 3.2;
      const rx = Math.max(8, 92 - Math.max(0, (ry0 - 14) / (FEET - 12)) * 82);
      const rh = 1.2 + rx * 0.09;
      const n = Math.round(rx * 3.2);
      for (let q = 0; q < n; q++) {
        const a = (q / n) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(a) * rx);
        const y = Math.round(ry0 + Math.sin(a) * rh);
        if (!inside(x) || y < 2 || y >= FEET + 2) continue;
        const front = Math.sin(a) > 0;
        const win = (q * 7 + r * 3) % 3 === 0;
        if (win) {
          const on = Math.sin(t * (0.3 + noise(q, r) * 0.9) + q * 1.7) > -0.5;
          s.set(x, y, on ? (front ? ':' : '.') : '.', on ? (r > 5 ? INK.paper : INK.gold) : INK.brass);
        } else s.set(x, y, front ? '_' : '-', front ? INK.ink : k > 0.6 ? INK.slate : INK.panel);
        // Houses along the front of the ring, standing up off it: dark shapes on the light.
        if (front && (q + r) % 4 === 0 && y - 1 > 2) {
          s.set(x, y - 1, '^', INK.ink);
          if ((q + r) % 12 === 0) s.set(x, y - 2, '|', INK.ink);
        }
      }
      // The street from this ring down to the next.
      const a = r * 1.3 + 0.6;
      for (let f = 0; f < 1; f += 0.08) {
        const rr = rx - f * 9;
        const x = Math.round(cx + Math.cos(a + f * 0.8) * rr);
        const y = Math.round(ry0 + f * 3.2 + Math.sin(a + f * 0.8) * (1.2 + rr * 0.09));
        if (inside(x) && y < FEET + 2) s.set(x, y, '.', INK.bone);
      }
    }
    // The heart of the light, at the very bottom: something blooming.
    for (let q = 0; q < 14; q++) {
      const a = (q / 14) * Math.PI * 2 + t * 0.2;
      const x = Math.round(cx + Math.cos(a) * 5);
      const y = Math.round(FEET + 1 + Math.sin(a) * 1);
      if (inside(x)) s.set(x, y, '*', INK.paper);
    }
    // Towers hanging into the view from the roof, near ones bigger and darker, every window lit.
    for (let h = 0; h < 11; h++) {
      const tx = Math.round(cx - 105 + h * 21 + noise(h, 5) * 8);
      const near = h % 3 === 1;
      const len = 1 + Math.floor(noise(h, 6) * (near ? 6 : 14));
      const body = (near ? 9 : 5) + Math.floor(noise(h, 7) * 6);
      const w = near ? 6 : 4;
      if (tx + w < x0 || tx > x1) continue;
      for (let y = 0; y < len; y++) if (inside(tx + Math.floor(w / 2))) s.set(tx + Math.floor(w / 2), y, '|', near ? INK.slate : INK.panel);
      for (let y = 0; y < body; y++) {
        for (let q = 0; q < w; q++) {
          const x = tx + q;
          if (!inside(x)) continue;
          const edge = q === 0 || q === w - 1;
          const roof = y === 0;
          const keel = y === body - 1;
          const win = !edge && !roof && !keel && (y + q + h) % 2 === 0;
          const on = win && Math.sin(t * (0.5 + noise(h, y) * 0.6) + h * 3 + y + q) > -0.35;
          s.set(x, len + y, roof ? (q === 0 ? '/' : q === w - 1 ? '\\' : '^') : keel ? (q === 0 ? '\\' : q === w - 1 ? '/' : '_') : edge ? '|' : win ? (on ? ':' : '.') : ' ', win ? (on ? INK.gold : INK.brass) : near ? INK.dust : INK.slate, INK.ink);
        }
      }
      // A bridge to the next tower, sagging.
      if (noise(h, 8) < 0.5) {
        const y0 = len + Math.floor(body / 2);
        for (let x = tx + w; x < tx + 21; x++) {
          const sag = Math.round(Math.sin(((x - tx - w) / (21 - w)) * Math.PI) * 1.5);
          if (inside(x) && y0 + sag < FEET) s.set(x, y0 + sag, x % 2 ? '=' : '-', INK.dust);
        }
      }
    }
    // Motes going up out of the deep, slowly, into the dark of the roof.
    for (let m = 0; m < 70; m++) {
      const x = Math.round(cx + (noise(m, 8) - 0.5) * 190 + Math.sin(t * 0.3 + m) * 2);
      const f = ((t * (0.02 + noise(m, 9) * 0.04) + noise(m, 10)) % 1 + 1) % 1;
      const y = Math.round(FEET + 2 - f * (FEET));
      if (inside(x) && y > 1) s.set(x, y, f > 0.75 ? '.' : f > 0.4 ? '\'' : '*', f > 0.5 ? INK.lilac : INK.paper);
    }
  }

  /** Lethe, far behind the standing stones: houses hanging from the roof on chains, bridges between them,
   *  water running uphill, gardens of pale fungus. Dark until Radiance; the lantern barely touches it. */
  private drawCity(s: Screen, cam: number, t: number): void {
    const par = 0.45;
    const off = cam * par;
    const seen = (x: number, y: number): number => {
      if (x < 0 || x >= COLS || y < 0 || y >= FEET) return 0;
      const i = y * COLS + x;
      return this.rad[i] * 1.1 + (this.L[i] - this.rad[i]) * 0.35;
    };
    const put = (x: number, y: number, ch: string, lit: number, dim: number): void => {
      const v = seen(x, y);
      if (v < 0.25) return;
      s.set(x, y, ch, v > 0.7 ? lit : dim);
    };
    // Light coming up from below, hazing the dark where Radiance reaches.
    for (let y = 2; y < FEET; y++) {
      const rise = Math.pow(y / FEET, 1.6);
      for (let x = 0; x < COLS; x++) {
        const r = this.rad[y * COLS + x];
        if (r > 0.2 && bayerAt(x, y) < r * 0.42 * rise) s.fill(x, y, 1, 1, INK.panel);
      }
    }
    // Far off, deeper in: towers hanging in the dark, and nothing of them but their windows.
    const far = cam * 0.22;
    for (let k = Math.floor((far - 8) / 6); k < Math.floor((far + COLS) / 6) + 2; k++) {
      const tx = Math.round(k * 6 + noise(k, 81) * 4 - far);
      const len = 4 + Math.floor(noise(k, 82) * 26);
      for (let y = 1; y < len; y++) {
        if ((y + k) % 2) continue;
        const on = Math.sin(t * (0.3 + noise(k, y) * 0.8) + k * 7 + y) > -0.3;
        if (!on) continue;
        const v = seen(tx, y);
        if (v < 0.3) continue;
        s.set(tx, y, noise(k * 31 + y, 83) > 0.7 ? ':' : '.', v > 0.8 && noise(k, y + 9) > 0.4 ? INK.gold : INK.brass);
      }
    }
    // Water climbing the far slopes, left and up.
    for (let k = 0; k < 4; k++) {
      for (let x = 0; x < COLS; x++) {
        const wx = x + off;
        const y = Math.round(FEET - 3 - k * 4 - ((wx * 0.09 + k * 7) % 9));
        if (y < 14) continue;
        put(x, y, (Math.floor(wx) + Math.floor(t * 4)) % 7 === 0 ? '<' : '~', INK.frost, INK.slate);
      }
    }
    // Gardens of pale fungus along the far floor.
    for (let x = 0; x < COLS; x++) {
      const wx = Math.floor(x + off);
      if (noise(wx, 51) < 0.35) put(x, FEET - 1 - Math.floor(noise(wx, 52) * 2), 'Yf.T'[Math.floor(noise(wx, 53) * 4)], noise(wx, 54) > 0.6 ? INK.lilac : INK.teal, INK.slate);
    }
    // The hanging houses, and the bridges strung between them.
    const first = Math.floor((off - 12) / 13);
    let prev: { x: number; y: number } | null = null;
    for (let k = first; k < first + 16; k++) {
      const hx = Math.round(k * 13 + noise(k, 61) * 6 - off);
      const len = 2 + Math.floor(noise(k, 62) * 20);
      const sway = Math.round(Math.sin(t * 0.4 + k) * 0.6);
      for (let y = 0; y < len; y++) put(hx + 2, y, '|', INK.slate, INK.panel);
      const art = noise(k, 63) > 0.5 ? [' /^\\ ', '|[ ]|', '|_ _|'] : ['/===\\', '|[ ]|', '|[ ]|', '\\___/'];
      art.forEach((r, j) => {
        for (let q = 0; q < r.length; q++) {
          if (r[q] === ' ') continue;
          const window = r[q] === '[' || r[q] === ']';
          const twinkle = Math.sin(t * (0.7 + noise(k, j) * 1.5) + k * 3 + j) > -0.6;
          put(hx + q + sway, len + j, window && twinkle ? (q === 1 ? '[' : ']') : r[q], window ? (twinkle ? INK.gold : INK.brass) : INK.bone, window ? INK.dust : INK.slate);
        }
      });
      const here = { x: hx + 4 + sway, y: len + 1 };
      if (prev && noise(k, 64) < 0.45 && here.x - prev.x < 20) {
        const y = Math.max(prev.y, here.y);
        for (let x = prev.x + 1; x < here.x - 4; x++) put(x, y + (x % 3 === 0 ? 0 : 0), x % 2 ? '=' : '-', INK.dust, INK.panel);
      }
      prev = { x: here.x, y: here.y };
    }
  }

  /** The Lens: a ring of glass in the floor, dark until a lamplighter fills it. */
  private drawLens(s: Screen, cam: number, t: number): void {
    if (this.hall.lens === undefined) return;
    const lx = this.hall.lens - cam;
    if (lx < -24 || lx > COLS + 24) return;
    const on = this.radiant >= 0;
    const near = Math.abs(this.hall.lens - (this.x + 7)) < 12;
    for (let k = 0; k < 44; k++) {
      const a = (k / 44) * Math.PI * 2;
      const x = Math.round(lx + Math.cos(a) * 20);
      const y = Math.round(FEET + 1 + Math.sin(a) * 1.4);
      if (y < FEET || y > FEET + 2) continue;
      const pulse = on ? Math.sin(t * 3 - k * 0.4) > 0.2 : near && Math.sin(t * 2 + k) > 0.7;
      s.set(x, y, k % 4 === 0 ? '*' : '=', on ? (pulse ? INK.paper : INK.gold) : pulse ? INK.teal : INK.slate, on ? INK.brass : INK.ink);
    }
    if (on) for (let x = -17; x <= 17; x++) if ((x + Math.floor(t * 8)) % 5 === 0) s.set(Math.round(lx + x), FEET + 1, '-', INK.paper, INK.brass);
  }

  /** Radiance spreading: the front of the light going out across the hall, and gold motes in the air after. */
  private drawBloom(s: Screen, cam: number, t: number): void {
    if (this.radiant < 0 || this.hall.lens === undefined) return;
    const front = this.radiant * 75;
    if (this.radiant < 6) {
      for (let y = 1; y < FEET; y++) {
        for (let x = 0; x < COLS; x++) {
          const d = Math.hypot(x + cam - this.hall.lens, (y - FEET) * 2.2);
          const off = d - front;
          if (off > 0 || off < -3) continue;
          s.set(x, y, off > -1 ? '+' : '.', off > -1 ? INK.paper : INK.gold);
        }
      }
    }
    for (let k = 0; k < 70; k++) {
      const wx = noise(k, 71) * this.hall.length;
      if (Math.abs(wx - this.hall.lens) > front) continue;
      const x = Math.round(wx - cam + Math.sin(t * 0.5 + k) * 3);
      if (x < 0 || x >= COLS) continue;
      const y = Math.round(((noise(k, 72) * FEET - t * (1 + noise(k, 73) * 2)) % FEET + FEET) % FEET);
      if (y < 2) continue;
      s.set(x, y, Math.sin(t * 4 + k) > 0.6 ? '*' : '.', Math.sin(t * 3 + k) > 0 ? INK.gold : INK.paper);
    }
  }

  private table = new Company();
  private drawBox(s: Screen, t: number): void {
    const top = FEET + 5;
    s.fill(0, top, COLS, ROWS - top, INK.ink);
    const head = this.wait > 0 ? undefined : this.queue[0];
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    s.window(2, 48, 156, 11, line?.who ? line.who : undefined, undefined, this.telling.name(line?.who?.length ?? 0));
    if (line) {
      const lines = s.wrap(line.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((ln, i) => {
        s.sweep(5, 51 + i * 2, ln, Math.max(0, left), line.who ? INK.ink : INK.plum, INK.brass);
        left -= ln.length;
      });
      const done = this.reveal >= line.text.length;
      if (line.kind !== 'choice' || !done) anywhere();
      if (line.kind === 'choice' && done) {
        line.options.forEach((o, i) => {
          const x = 5 + i * 24;
          const on = i === this.choiceSel;
          answer(x - 2, 55.5, x + 21, 59, on, () => (this.choiceSel = i));
          if (on) s.set(x - 2, 57, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
          s.text(x, 57, o, on ? INK.ink : INK.dust);
        });
      } else if (done) s.set(153, 57, Math.sin(t * 5) > 0 ? 'v' : ' ', INK.gold);
      return;
    }
    if (!this.busy && this.wait <= 0) hit(0, 3, COLS, top, undefined, (c) => this.aim(c), { hold: (c) => this.aim(c), plain: (c) => !this.near(c.x + this.cam()), touch: true });
    const n = this.near();
    const hint = this.hall.lens === undefined
      ? 'Carvings cover the walls. Light shows them: the lantern, the aether, the old glass bowls. Stand still and Sera lifts the lantern to read.'
      : this.radiant >= 0
        ? 'The hall is alight. Walk it, and look.'
        : 'Standing stones, carved on every face, and the dark between them. The lantern shows a little. Stand still to read.';
    s.text(5, 51, hint, INK.slate);
    if (this.wait > 0) return;
    if (n) hints(s, 5, 54, n.kind === 'bowl' ? 'Z  hold the lantern up to the bowl' : n.kind === 'lens' ? 'Z  the ring of glass in the floor' : n.kind === 'door' ? 'Z  the round door' : n.kind === 'up' ? 'Z  the stair back up' : 'Z  the stair on', INK.ink);
    hints(s, 112, 57, 'ARROWS  walk     X  pause', INK.dust, 44);
  }
}

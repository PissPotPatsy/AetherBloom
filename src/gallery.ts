import { COLS, INK, ROWS, Screen, bayerAt, toScript } from './render';
import { drawHero } from './art';
import type { HeroKey } from './data';
import { audio } from './audio';
import { NARRATOR, personaOf } from './personality';
import { equippedDef, inv } from './shop';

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
type Carve = (x: number, y: number, ch: string, tone?: number) => void;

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
}

const WORDS_Y = 2; // the writing runs along the top of the wall, over the carving, like a frieze
const TOP = 9; // the carvings' top row
const CARVE_H = 24; // rows of carving
const FEET = 42; // where the party stands
const SPEED = 24;

// ------------------------------------------------------------------ carving helpers

function line(c: Carve, x0: number, y0: number, x1: number, y1: number, tone = 0): void {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const n = Math.max(Math.abs(dx), Math.abs(dy), 1);
  const ch = dy === 0 ? '_' : dx === 0 ? '|' : dx * dy > 0 ? '\\' : '/';
  for (let k = 0; k <= n; k++) c(Math.round(x0 + (dx * k) / n), Math.round(y0 + (dy * k) / n), ch, tone);
}

/** An oval, wide as cells are narrow. */
function ring(c: Carve, cx: number, cy: number, r: number, tone = 0, ch?: string): void {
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
      { who: 'LINNET', text: 'Someone who reads the old script could do something with these. I can only copy them.' },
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
      after: [{ who: 'LINNET', text: 'The first name of all, hidden under the sea. That isn’t in any register I’ve ever copied. And I’ve copied all of them.' }],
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
      after: [{ who: 'SERA', text: 'The Reading. It’s this song, backwards. We sang it every spring and never knew what it was.' }],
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
  length: 760,
  grand: true,
  above: 'letting',
  lens: 352,
  wells: [150, 560],
  bowls: [],
  arrive: [
    { text: 'The great stair comes down into a dark so big the lantern finds no wall. Standing stones go off into it, carved on every face. In the middle of the floor something catches the light and gives none back.' },
    { who: 'LINNET', text: 'This was a hall for a lot of people. A lot of people.' },
  ],
  lit: [
    { text: 'The light goes out of the Lens along the floor, up every carved line, across every stone, and on into the dark beyond them. And the dark is not empty. Lethe is out there: the whole city, hanging from the roof of the world, every window answering.' },
    { who: 'BRYN', text: '...Oh.' },
    { who: 'ODALYS', text: 'Nobody up there is ever going to believe this. I don’t believe this.' },
    { who: 'LINNET', text: 'Ten thousand years, and it waited in the dark for someone to bring a light down.' },
    { who: 'SERA', text: 'Then let’s look at it. All of it. Slowly.' },
  ],
  reward: {
    gear: 'lensglass',
    lines: [
      { text: 'Where the light went into the Lens, a sliver of its glass has worked loose from the rim. It is warm, and it keeps a little of the light.' },
      { who: 'SERA', text: 'Lens-glass. We’ll carry it. Someone should carry something of this up.' },
    ],
  },
  end: [
    { text: 'Past the last stone the hall opens onto Lethe itself: streets spiralling down into the earth, bridges strung between hanging houses, canals running uphill toward the light. It goes on further than any of them could walk tonight.' },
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
  | { kind: 'say'; who?: string; text: string }
  | { kind: 'choice'; who?: string; text: string; options: string[]; on: (i: number) => void }
  | { kind: 'do'; fn: () => void };

const FOLLOWERS: HeroKey[] = ['bryn', 'linnet', 'odalys'];

/** Whoever in the company walking below knows Radiance (by level, or from Tamsin Quill's tome). */
export function radianceKnownBy(): HeroKey | null {
  for (const k of ['sera', 'linnet'] as HeroKey[]) if (equippedDef(k).skills.some((sk) => sk.id === 'radiance')) return k;
  return null;
}

/** The pages a gallery gives Ilm: what Linnet copies off the last wall. */
export const WALL_PAGES = 'ilm_wall';


export class Gallery {
  readonly hall: Hall;
  x = 14;
  facing = 1;
  /** The party has gone back up. */
  leaving = false;
  /** The party is taking a stair to another hall: which, and whether they arrive at its far end. */
  next: { id: string; atEnd: boolean } | null = null;
  /** Seconds since Radiance filled this hall (Infinity once it has, on a later visit; -1 never). */
  private radiant = -1;
  private camX = 0;
  private readonly flags: Set<string>;
  private queue: Step[] = [];
  private reveal = 0;
  private choiceSel = 0;
  private moving = false;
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

  constructor(id: string, flags: Set<string>, atEnd = false) {
    this.hall = HALLS[id];
    this.flags = flags;
    if (atEnd) {
      this.x = this.hall.length - 30;
      this.facing = -1;
    }
    if (flags.has(`${this.hall.id}:radiant`)) this.radiant = Infinity;
    this.camX = this.camWant();
    this.follow = FOLLOWERS.map((_, k) => this.x - 12 * (k + 1));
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
    this.queue.push({ kind: 'say', who, text });
  }

  private ask(who: string | undefined, text: string, options: string[], on: (i: number) => void): void {
    this.queue.push({ kind: 'choice', who, text, options, on });
  }

  private woke(k: number): boolean {
    return this.flags.has(`${this.hall.id}:bowl:${k}`);
  }

  // ------------------------------------------------------------------ input

  key(k: string): void {
    if (this.wait > 0) return;
    const head = this.queue[0];
    if (head && head.kind !== 'do') {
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
    if (k === 'confirm') this.interact();
  }

  /** What is within reach: a sleeping bowl, the way back up, or the stair down. */
  private near(): { kind: 'bowl'; k: number } | { kind: 'lens' } | { kind: 'up' } | { kind: 'down' } | null {
    const cx = this.x + 7;
    const b = this.hall.bowls.findIndex((bw, k) => !this.woke(k) && Math.abs(bw.x - cx) < 9);
    if (b >= 0) return { kind: 'bowl', k: b };
    if (this.hall.lens !== undefined && this.radiant < 0 && Math.abs(this.hall.lens - cx) < 12) return { kind: 'lens' };
    if (this.x < 10) return { kind: 'up' };
    if (this.x > this.hall.length - 26) return { kind: 'down' };
    return null;
  }

  private interact(): void {
    const n = this.near();
    if (!n) return;
    if (n.kind === 'bowl') {
      this.flags.add(`${this.hall.id}:bowl:${n.k}`);
      audio.sfx('heal');
      this.say(undefined, this.flags.has(`${this.hall.id}:bowl:any`) ? 'Sera holds the lantern up to the bowl. It takes the light, and keeps it.' : 'A bowl of old glass set in the wall, dark. Sera holds the lantern up to it and the glass takes the light like a held breath, and keeps it: pale, steady, cold. The carvings around it come out of the stone.');
      this.flags.add(`${this.hall.id}:bowl:any`);
      return;
    }
    if (n.kind === 'lens') {
      const who = radianceKnownBy();
      if (!who) {
        this.say(undefined, 'A ring of glass set into the floor, wide as a room, its edge cut with the same shapes as the walls. Sera holds the lantern over it and the glass drinks the light and stays dark: it wants far more than one lantern has.');
        this.say('LINNET', 'It’s a lamp. The whole floor is a lamp. You’d need a lamplighter’s whole art to fill it. Radiance, the old books call it.');
        return;
      }
      const name = who === 'sera' ? 'SERA' : 'LINNET';
      this.ask(name, who === 'sera' ? 'The Lens wants light. All of it. I could open the lantern all the way.' : 'I bought this spell off a boat. I never thought I’d have a use for it that wasn’t hitting something.', ['Cast Radiance', 'Not yet'], (i) => {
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
    audio.sfx('radiant');
    this.queue.push({ kind: 'do', fn: () => undefined });
    this.wait = 5.5;
    for (const l of this.hall.lit ?? []) this.say(l.who, l.text);
  }

  /** Seconds the dialogue holds off while something is being shown. */
  private wait = 0;

  // ------------------------------------------------------------------ time

  update(dt: number, held: { left: boolean; right: boolean }): void {
    this.t += dt;
    if (this.radiant >= 0 && this.radiant !== Infinity) this.radiant += dt;
    if (this.wait > 0) this.wait -= dt;
    while (this.wait <= 0 && this.queue.length && this.queue[0].kind === 'do') (this.queue.shift() as { kind: 'do'; fn: () => void }).fn();
    const head = this.wait > 0 ? undefined : this.queue[0];
    if (head && head.kind !== 'do') {
      const before = Math.floor(this.reveal);
      const who = personaOf(head.who);
      this.reveal = Math.min(head.text.length, this.reveal + dt * 60 * (who?.pace ?? 1));
      if (Math.floor(this.reveal) > before && head.text[before] !== ' ') audio.voice(who?.voice ?? NARRATOR);
    }
    const dir = this.busy || this.leaving || this.next ? 0 : held.left ? -1 : held.right ? 1 : 0;
    this.moving = dir !== 0;
    this.still = this.moving ? 0 : this.still + dt;
    if (dir) {
      this.facing = dir;
      this.x = Math.max(2, Math.min(this.hall.length - 16, this.x + dir * SPEED * dt));
    }
    // The others follow a step behind each, the way she is going.
    this.follow = this.follow.map((fx, k) => {
      const want = this.x - this.facing * 11 * (k + 1);
      return fx + (want - fx) * Math.min(1, dt * 3.2);
    });
    this.camX += (this.camWant() - this.camX) * Math.min(1, dt * 2.5);
    // Carvings play while they are lit; writing is read while it stays in the light. Radiance reads it
    // all, wherever it is, as the light reaches it.
    const cam = this.cam();
    this.hall.panels.forEach((p, k) => {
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
        if (R <= 0.5) audio.sfx('confirm');
        if (R <= 0.5) for (const l of p.after ?? []) this.say(l.who, l.text);
        if (this.hall.panels.every((_, j) => this.read[j] >= 999)) this.finish();
      }
    });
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
    const front = this.radiant * 75;
    const d = Math.hypot(wx - this.hall.lens, (y - FEET) * 2.2);
    const reached = Math.max(0, Math.min(1, (front - d) / 30));
    return reached * (1.05 + 0.1 * Math.sin(this.t * 1.3 - wx * 0.05));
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
    if (this.radiant >= 0) {
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const v = this.radiantAtWorld(x + cam, y);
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
    add(sx, FEET - 14 - lift * 12, 40 + lift * 4, 34, 1.5 + lift * 0.2 + 0.05 * Math.sin(t * 11), true);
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

  draw(s: Screen, t: number): void {
    const cam = this.cam();
    this.relight(cam, t);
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
      if (px > COLS || px + p.w < 0) return;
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
    const stone = (wx: number, y: number): boolean => !this.hall.grand || (y >= 1 && ps.some((p) => wx >= p.x - 3 && wx < p.x + p.w + 3));
    if (this.hall.grand) this.drawCity(s, cam, t);

    // The wall: dark stone in courses. Where the light falls it glows (warm or cold), and the carving shows.
    for (let y = 2; y < FEET; y++) {
      for (let x = 0; x < COLS; x++) {
        const i = y * COLS + x;
        const L = this.L[i];
        const warm = this.warm[i] > L * 0.5;
        const wx = x + cam;
        if (!stone(wx, y)) continue;
        const R = this.rad[i] > L * 0.5;
        // A soft pool of light on the stone, its edge broken up so it reads as glow, not a disc.
        const glow = L > 0.34 + bayerAt(x, y) * 0.42;
        const bg = glow ? INK.panel : INK.ink;
        s.fill(x, y, 1, 1, bg);
        // The edge of a standing stone, cut square.
        if (this.hall.grand && L > 0.15 && ps.some((p) => wx === p.x - 3 || wx === p.x + p.w + 2)) {
          s.set(x, y, '|', R ? INK.brass : warm ? INK.dust : INK.slate, bg);
          continue;
        }
        const pillar = pillars.find((px) => Math.abs(wx - px) <= 2);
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
      if (L < 0.15 || !stone(x + cam, TOP - 1)) continue;
      s.set(x, TOP - 1, '^v'[(x + cam) % 2], L > 0.6 ? INK.teal : INK.slate);
    }
    this.hall.panels.forEach((p, k) => {
      const px = p.x - cam;
      if (px > COLS || px + p.w < 0) return;
      const tl = this.lightAt(Math.round(px + p.w / 2), TOP - 1);
      if (tl < 0.3) return;
      const tx = Math.round(px + (p.w - p.title.length) / 2);
      s.fill(tx - 1, TOP - 1, p.title.length + 2, 1, INK.ink);
      if (this.read[k] >= 999) s.text(tx, TOP - 1, p.title, tl > 0.7 ? INK.bone : INK.dust);
      else s.text(tx, TOP - 1, toScript(p.title), tl > 0.7 ? INK.gold : INK.brass);
    });

    // The writing, along the top of each panel: Vellish until it is read, and English sweeping through it
    // while it stays in the light. Only what the light reaches shows at all.
    this.hall.panels.forEach((p, k) => {
      const px = p.x - cam;
      if (px > COLS || px + p.w < 0) return;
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

    // The floor, with black water inlaid along it, running uphill (left, against the stair).
    for (let x = 0; x < COLS; x++) {
      const L = this.lightAt(x, FEET - 1);
      const wx = x + cam;
      s.set(x, FEET, '_', L > 0.5 ? INK.slate : INK.panel);
      s.set(x, FEET + 1, (wx + Math.floor(t * 6)) % 7 === 0 ? '<' : '-', L > 0.5 ? INK.teal : INK.panel);
      if (L > 0.4 && noise(wx, Math.floor(t * 3)) > 0.985) s.set(x, FEET + 1, '>', INK.frost);
      s.set(x, FEET + 2, wx % 12 === 0 ? '|' : '_', L > 0.5 ? INK.slate : INK.panel);
    }

    // The party: Sera with the lantern, the others a step behind each.
    const order = FOLLOWERS.map((key, k) => ({ key, x: this.follow[k] })).reverse();
    for (const f of order) {
      const sx = Math.round(f.x - cam);
      if (sx < -16 || sx > COLS) continue;
      const walking = Math.abs(f.x - (this.x - this.facing * 11 * (FOLLOWERS.indexOf(f.key) + 1))) > 0.6 || this.moving;
      drawHero(s, f.key, sx, FEET - 18 + (f.key === 'bryn' ? 2 : 0), t + FOLLOWERS.indexOf(f.key) * 0.17, walking ? 'walk' : 'idle', 0, { flip: this.facing > 0 });
    }
    drawHero(s, 'sera', Math.round(this.x - cam), FEET - 18, t, this.moving ? 'walk' : 'idle', 0, { flip: this.facing > 0, lantern: true });

    this.drawLens(s, cam, t);
    this.drawBloom(s, cam, t);

    // Where we are.
    s.text(1, 0, `${this.hall.place}  ${this.hall.name}`, INK.dust);
    const n = this.readCount();
    s.text(COLS - 1 - `${n}/${this.hall.panels.length} READ`.length, 0, `${n}/${this.hall.panels.length} READ`, n === this.hall.panels.length ? INK.gold : INK.dust);

    this.drawBox(s, t);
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

  private drawBox(s: Screen, t: number): void {
    s.fill(0, FEET + 4, COLS, ROWS - FEET - 4, INK.ink);
    const head = this.wait > 0 ? undefined : (this.queue.find((q) => q.kind !== 'do') as Step | undefined);
    const line = head && (head.kind === 'say' || head.kind === 'choice') ? head : null;
    s.window(2, 48, 156, 11, line?.who ? line.who : undefined);
    if (line) {
      const lines = s.wrap(line.text, 148);
      let left = Math.floor(this.reveal);
      lines.slice(0, 3).forEach((ln, i) => {
        s.sweep(5, 51 + i * 2, ln, Math.max(0, left), line.who ? INK.ink : INK.plum, INK.brass);
        left -= ln.length;
      });
      const done = this.reveal >= line.text.length;
      if (line.kind === 'choice' && done) {
        line.options.forEach((o, i) => {
          const x = 5 + i * 24;
          const on = i === this.choiceSel;
          if (on) s.set(x - 2, 57, Math.sin(t * 7) > -0.4 ? '>' : ' ', INK.gold);
          s.text(x, 57, o, on ? INK.ink : INK.dust);
        });
      } else if (done) s.set(153, 57, Math.sin(t * 5) > 0 ? 'v' : ' ', INK.gold);
      return;
    }
    const n = this.near();
    const hint = this.hall.lens === undefined
      ? 'Carvings cover the walls. Light shows them: the lantern, the aether, the old glass bowls. Stand still and Sera lifts the lantern to read.'
      : this.radiant >= 0
        ? 'The hall is alight. Walk it, and look.'
        : 'Standing stones, carved on every face, and the dark between them. The lantern shows a little. Stand still to read.';
    s.text(5, 51, hint, INK.slate);
    if (this.wait > 0) return;
    if (n) s.text(5, 54, n.kind === 'bowl' ? 'Z  hold the lantern up to the bowl' : n.kind === 'lens' ? 'Z  the ring of glass in the floor' : n.kind === 'up' ? 'Z  the stair back up' : 'Z  the stair on', INK.ink);
    s.text(112, 57, 'ARROWS  walk     X  pause', INK.dust);
  }
}

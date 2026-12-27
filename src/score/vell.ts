// Vell and its people, written for players: a box, a choir, a few strings, a flute, an old piano, one voice.
// The tunes are the ones the city always had. What is new is who plays them, what moves underneath, and when nobody
// plays at all. The hymn's second line stops on its leading note (C#5) in all of these and nothing answers it: where the
// ear waits for D the bass goes to B flat, or the players stop. Only `hymn` goes home.

import type { TrackId } from './index';
import { HYMN, Track, backwardsOf, noteOf, tokens } from './types';

/** Bars of nothing. */
const rest = (bars: number, steps: number): string => Array(bars).fill(Array(steps).fill('.').join(' ')).join(' | ');

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
/** The same tune moved by semitones: somebody singing along a little wrong. */
const shifted = (pattern: string, by: number): string =>
  tokens(pattern).map((t) => {
    const n = noteOf(t);
    return n ? NAMES[(n.midi + by) % 12] + (Math.floor((n.midi + by) / 12) - 1) : t;
  }).join(' ');

/** The Reading sung from its end, and the same at half the pace. */
const UNSAID = backwardsOf(HYMN[0] + ' ' + HYMN[1]);
const UNSAID_SLOW = backwardsOf(HYMN[0] + ' ' + HYMN[1], 2);

export const VELL: Partial<Record<TrackId, Track>> = {
  // A music box over a lamp, and a long wait between its lines. The far Choir finds it, sings its second line for it, and
  // goes; then the spring runs down. The leading note is left ringing while the bass moves under it to B flat, and it
  // turns into the sad note of another key (B flat minor).
  title: {
    bpm: 72,
    steps: 2,
    loop: true,
    passes: 4,
    sway: 0.6,
    phrase: 24,
    room: 0.4,
    parts: [
      {
        inst: 'musicbox', gain: 0.448, on: [0, 1], release: 5, send: 0.3, human: 0.02, pan: 0.08,
        pattern:
          '. . . . . . | A4_mp - - - D5 - | D5 - C5_mp - Bb4_mp - | A4 - - - - - | G4_mp - - - E4_p - | . . . . . . | . . . . . . | . . . . . . | ' +
          'F4_mp - - - A4 - | Bb4_mp - - - D5 - | C5 - Bb4_mp - A4_p - | C#5_mp - - - - - | . . . . . . | . . . . . . | . . . . . . | . . . . . .',
      },
      // The third time the box gives the second line away, and comes in late, with the one note.
      { inst: 'musicbox', gain: 0.403, on: [2], release: 5, send: 0.3, human: 0.02, pan: 0.08, pattern: '. . . . . . | A4 - - - D5 - | D5 - C5 - Bb4 - | A4 - - - - - | G4 - - - E4 - | ' + rest(8, 6) + ' | . . . C#5_p - - | . . . . . . | . . . . . .' },
      // The spring running down.
      {
        inst: 'musicbox', gain: 0.578, on: [3], release: 5, send: 0.35, human: 0.05, pan: 0.08,
        pattern:
          '. . . . . . | A4_mp - - - D5_mp - | - - D5_p - - - | C5_p - - - - - | . . Bb4_p - - - | . . . . . . | A4_pp - - - - - | . . . . . . | ' +
          'F4_pp - - - - - | . . . A4_pp - - | . . . . . . | . . . . . . | ' + rest(4, 6),
      },
      { inst: 'bass', gain: 0.345, on: [0], swell: 0.4, attack: 0.5, release: 1.6, pattern: 'D2_p - - - - - | - - - - . . | ' + rest(10, 6) + ' | Bb1_p - - - - - | - - - - - - | . . . . . . | . . . . . .' },
      {
        inst: 'bass', gain: 0.289, on: [1, 2], swell: 0.35, attack: 0.35, release: 1.2, slur: true,
        pattern:
          'D2_p - - - - - | D2_mp - - - - - | C2_mp - - - - - | Bb1_mp - - - - - | A1_mp - - - - - | - - - - . . | . . . . . . | . . . . . . | ' +
          'F2_mp - - - - - | E2 - - - - - | Eb2 - - - - - | A1 - - - - - | Bb1_mp - - - - - | - - - - - - | - - . . . . | . . . . . .',
      },
      { inst: 'bass', gain: 0.351, on: [3], swell: 0.4, attack: 0.6, release: 2, pattern: rest(10, 6) + ' | D2_p - - - - - | - - - - - - | - - - - - - | - - - - . . | . . . . . . | . . . . . .' },
      {
        inst: 'choir', gain: 0.24, on: [1, 2], swell: 0.5, attack: 0.7, release: 1.6, send: 0.6, tone: 2600, slur: true, pan: -0.25,
        pattern:
          '. . . . . . | F4_p - - - - - | E4_p - - - - - | D4_p - - - - - | - - - C#4_p - - | - - - . . . | . . . . . . | . . . . . . | ' +
          'F4_p - - - - - | E4_mp - - - - - | C4_mp - - - - - | Bb3_mp - - - A3_p - | C#4_p - - - - - | - - - - - - | - - . . . . | . . . . . .',
      },
      {
        inst: 'men', gain: 0.256, on: [1, 2], swell: 0.5, attack: 0.7, release: 1.6, send: 0.6, tone: 2200, slur: true, pan: 0.25,
        pattern:
          '. . . . . . | A3_p - - - - - | Bb3_p - - - - - | - - - - - - | - - - A3_p - - | - - - . . . | . . . . . . | . . . . . . | ' +
          'A3_p - - - - - | G3_mp - - - - - | - - - - - - | E3_mp - - - - - | F3_p - - - - - | - - - - - - | - - . . . . | . . . . . .',
      },
      { inst: 'choir', gain: 0.234, on: [2], swell: 0.35, attack: 0.4, release: 1.4, send: 0.5, slur: true, pattern: rest(8, 6) + ' | F4_mp - - - A4 - | Bb4 - - - D5_f - | C5_f - Bb4 - A4 - | C#5_mp - - - - - | - - - . . . | . . . . . . | . . . . . . | . . . . . .' },
      { inst: 'cello', gain: 0.27, on: [2], swell: 0.35, slur: true, pan: 0.15, pattern: rest(8, 6) + ' | F3_mp - - - A3 - | Bb3 - - - D4_f - | C4_f - Bb3 - A3 - | C#4_mp - - - - - | - - - - . . | . . . . . . | . . . . . . | . . . . . .' },
    ],
  },
  // Vell at dusk: a tired waltz. The tune is a lamplighter's, going home, and every eighth bar has one beat too few: it is
  // the beat that would have led it back. Third time round nobody dances, and the harp keeps a few places for them.
  dusk: {
    bpm: 66,
    steps: 2,
    loop: true,
    passes: 4,
    sway: 0.5,
    phrase: 46,
    room: 0.2,
    parts: [
      {
        inst: 'viola', gain: 0.4, on: [0, 3], octave: -1, swell: 0.35, slur: true, pan: -0.15, send: 0.15, human: 0.02,
        pattern:
          'A4_p - - - D5_mp - | D5_mp - - - C5_mp Bb4_p | A4_mp - - - - - | G4_p - - - E4_p - | G4_mp - - - Bb4 - | A4_mp - - - F4_p - | E4_p - - - - - | . . . . | ' +
          'D5_mp - - - F5 - | F5 - - - D5_mp - | D5 - - - Bb4_mp G4_mp | A4_mp - - - - - | Bb4_mp - - - D5 - | C5_mp - - - A4_p - | G4_p - - - E4_p C#4_p | - - . .',
      },
      {
        inst: 'clarinet', open: true, gain: 0.3, on: [1, 3], swell: 0.35, slur: true, pan: 0.18, send: 0.2, human: 0.02, attack: 0.09,
        pattern:
          'A4_mp - - - D5 - | D5 - - - C5_mp Bb4_mp | A4 - - - - - | G4_mp - - - E4_p - | G4_mp - - - Bb4 - | A4 - - - F4_mp - | E4_mp - - - - - | . . . . | ' +
          'D5 - - - F5_f - | F5_f - - - D5 - | D5 - - - Bb4 G4_mp | A4 - - - - - | Bb4_mp - - - D5 - | C5 - - - A4_mp - | G4_mp - - - E4_p C#4_p | - - . .',
      },
      // What the tune remembers of itself when there is nobody to play it to.
      { inst: 'clarinet', open: true, gain: 0.5, on: [2], swell: 0.4, slur: true, pan: 0.18, send: 0.35, attack: 0.15, pattern: rest(4, 6) + ' | G4_pp - - - Bb4_p - | A4_pp - - - - - | . . . . . . | . . . . | ' + rest(5, 6) + ' | C5_pp - - - A4_pp - | - - - - . . | . . . .' },
      {
        inst: 'pizz', gain: 0.32, on: [0, 1, 3], release: 1.4, pan: 0.1,
        pattern:
          'D2_mp . . . . . | Bb1_mp . . . . . | A1_mp . . . . . | G2_mp . . . . . | Eb2_mp . . . . . | D2_mp . . . . . | A1_mp . . . . . | . . . . | ' +
          'Bb1 . . . . . | A1 . . . . . | G2 . . . . . | F#2_mp . . . . . | G2_mp . . . . . | Eb2 . . . . . | A1_mp . . . . . | . . . .',
      },
      { inst: 'pizz', gain: 0.42, on: [2], release: 1.4, pan: 0.1, pattern: 'D2_mp . . . . . | Bb1_mp . . . . . | A1_p . . . . . | . . . . . . | Eb2_p . . . . . | . . . . . . | A1_p . . . . . | . . . . | ' + rest(4, 6) + ' | G2_p . . . . . | . . . . . . | A1_p . . . . . | . . . .' },
      {
        inst: 'harp', gain: 0.34, on: [0], release: 2.5, pan: -0.3, send: 0.2, human: 0.03,
        pattern:
          '. . . . . . | . . Bb3+D4_p . . . | . . A3+C4_p . F4_p . | . . Bb3+D4_p . . . | . . Bb3+Eb4_p . G4_p . | . . A3+D4_p . . . | . . A3+D4_p . C#4_p . | . . . . | ' +
          '. . Bb3+D4_p . F4_p . | . . A3+D4_p . . . | . . G3+Bb3_p . D4_p . | . . A3+C4_p . . . | . . G3+Bb3_p . D4_p . | . . A3+C4_p . Eb4_p . | . . G3+Bb3_p . . . | . . . .',
      },
      {
        inst: 'harp', gain: 0.32, on: [1, 3], release: 2.5, pan: -0.3, send: 0.2, human: 0.025,
        pattern:
          '. . A3+D4_mp . F4_p . | . . Bb3+D4_mp . F4_p . | . . A3+C4_mp . F4_p . | . . Bb3+D4_mp . E4_p . | . . Bb3+Eb4_mp . G4_p . | . . A3+D4_mp . F4_p . | . . A3+D4_mp . C#4_p . | G3_p . . . | ' +
          '. . Bb3+D4 . F4_mp . | . . A3+D4 . F4_mp . | . . G3+Bb3 . D4_mp . | . . A3+C4_mp . D4_mp . | . . G3+Bb3_mp . D4_p . | . . A3+C4_mp . Eb4_mp . | . . G3+Bb3_p . . . | . . . .',
      },
      { inst: 'harp', gain: 0.56, on: [2], release: 3, pan: -0.3, send: 0.3, human: 0.04, pattern: '. . A3+D4_p . F4_pp . | . . Bb3+D4_p . . . | . . A3+C4_p . F4_pp . | . . Bb3+D4_pp . . . | . . . . . . | . . A3+D4_pp . . . | . . . . . . | . . . . | . . Bb3+D4_pp . . . | . . . . . . | . . . . . . | . . A3+C4_pp . D4_pp . | ' + rest(3, 6) + ' | . . . .' },
      // Under the clarinet from the middle on; under everybody at the last.
      { inst: 'cello', gain: 0.24, on: [1], swell: 0.5, slur: true, pattern: rest(7, 6) + ' | . . . . | D4_p - - - - - | D4_p - - - - - | D4_mp - - - - - | C4_mp - - - - - | Bb3_mp - - - - - | A3_p - - - - - | Bb3_p - - - A3_p - | - - . .' },
      {
        inst: 'cello', gain: 0.255, on: [3], swell: 0.5, slur: true,
        pattern:
          'A3_mp - - - - - | Bb3_mp - - - - - | C4_mp - - - - - | Bb3_mp - - - - - | Bb3 - - - - - | A3_mp - - - - - | D4 - - - C#4_mp - | - - . . | ' +
          'D4 - - - - - | D4 - - - - - | D4 - - - - - | C4 - - - - - | Bb3_mp - - - - - | A3_mp - - - - - | Bb3_mp - - - A3_p - | - - . .',
      },
      {
        inst: 'bass', gain: 0.238, on: [3], swell: 0.4, slur: true, attack: 0.3,
        pattern:
          'D2_mp - - - - - | Bb1_mp - - - - - | A1_mp - - - - - | G1_mp - - - - - | Eb2 - - - - - | D2_mp - - - - - | A1_mp - - - - - | . . . . | ' +
          'Bb1 - - - - - | A1 - - - - - | G1 - - - - - | F#1 - - - - - | G1_mp - - - - - | Eb2_mp - - - - - | A1_mp - - - - - | - - . .',
      },
    ],
  },
  // The map of Vell: a harp naming streets, with a silence after every name. The strings step down underneath, each
  // leaning on the last a bar too long. Once, a violin walks through the silences with the hymn's first line.
  map: {
    bpm: 63,
    steps: 2,
    loop: true,
    passes: 5,
    sway: 0.4,
    phrase: 32,
    room: 0.25,
    parts: [
      { inst: 'harp', gain: 0.722, on: [0, 1, 3], release: 3.5, send: 0.25, human: 0.02, pan: -0.12, pattern: '. . A5_mp . . . E5_p . | F5_mp - - - . . . . | . . F5_mp . . . D5_p . | C5_mp - - - . . . . | . . D5_mp . . . A4_p . | Bb4_mp - - - . . . . | . . C#5_mp . . . E5_p . | A4_mp - - - . . . .' },
      { inst: 'harp', gain: 0.742, on: [2], release: 4, send: 0.4, human: 0.03, pan: -0.12, pattern: rest(3, 8) + ' | . . . . . . C5_p . | ' + rest(3, 8) + ' | . . A4_p . . . . .' },
      { inst: 'harp', gain: 0.68, on: [4], octave: -1, release: 3.5, send: 0.3, human: 0.03, pan: -0.12, pattern: '. . A5_mp . . . E5_p . | F5_p - - - . . . . | . . F5_p . . . D5_p . | C5_p - - - . . . . | . . D5_p . . . . . | Bb4_p - - - . . . . | . . . . . . . . | . . . . . . . .' },
      { inst: 'bass', gain: 0.345, on: [0], swell: 0.5, attack: 0.5, release: 1.4, pattern: 'D2_p - - - - - - - | - - - - . . . . | Bb1_p - - - - - - - | - - - - . . . . | G1_p - - - - - - - | - - - - . . . . | A1_p - - - - - - - | - - - - . . . .' },
      { inst: 'bass', gain: 0.321, on: [1, 3], swell: 0.35, attack: 0.35, release: 1, slur: true, pattern: 'D2_mp - - - - - - - | C2_mp - - - - - - - | Bb1_mp - - - - - - - | A1_mp - - - - - - - | G1_mp - - - - - - - | - - - - - - - - | A1_mp - - - - - - - | - - - - - - . .' },
      { inst: 'bass', gain: 0.312, on: [4], swell: 0.5, attack: 0.5, release: 1.6, pattern: 'D2_p - - - - - - - | - - - - - - . . | Bb1_p - - - - - - - | - - - - - - . . | G1_p - - - - - - - | - - - - - - . . | . . . . . . . . | . . . . . . . .' },
      { inst: 'viola', gain: 0.307, on: [1, 3, 4], swell: 0.55, attack: 0.5, release: 1, slur: true, pan: -0.3, pattern: 'E4_p - - - - - - - | F4_mp - - - - - - - | E4_mp - - - - - - - | D4_p - - - - - - - | C4_mp - - - - - - - | Bb3_mp - - - - - - - | Bb3_mp - - - - - - - | A3_p - - - G3_p - - -' },
      { inst: 'cello', gain: 0.36, on: [1, 2, 3], swell: 0.55, attack: 0.45, release: 1, slur: true, pan: 0.25, pattern: 'A3_p - - - - - - - | A3_p - - - - - - - | A3_mp - - - - - - - | F3_p - - - - - - - | F3_mp - - - - - - - | D3_p - - - - - - - | D3_mp - - - - - - - | C#3_p - - - - - . .' },
      { inst: 'glass', open: true, gain: 0.297, on: [2], swell: 0.6, attack: 1, release: 2, send: 0.5, pan: 0.3, pattern: 'E5_mp - - - - - - - | F5_p - - - - - . . | . . . . . . . . | D5_p - - - - - - - | C5_p - - - - - . . | . . . . . . . . | Bb4_p - - - - - - - | A4_p - - - - - . .' },
      { inst: 'violin', open: true, gain: 0.38, on: [3], swell: 0.4, slur: true, attack: 0.2, release: 0.8, pan: 0.2, send: 0.3, pattern: '. . . . . . . . | . . . . A4_mp - - - | D5 - - - - - - - | D5_mp - - - C5_mp - Bb4_mp - | A4 - - - - - - - | G4_mp - - - - - - - | E4_p - - - - - - - | - - . . . . . .' },
    ],
  },
  // The Reading: one voice, then the men and women under her, then the whole Court, the names coming one after another until
  // there is no room for another. At the last the Court stops on the leading note and she is left holding it. Nothing comes after.
  reading: {
    bpm: 58,
    steps: 1,
    loop: true,
    passes: 4,
    sway: 0.5,
    phrase: 20,
    room: 0.5,
    parts: [
      { inst: 'voice', gain: 0.223, on: [0, 1], swell: 0.35, slur: true, send: 0.3, pattern: '. . . . | A4_mp - D5 - | D5 - C5_mp Bb4_mp | A4 - - - | G4_mp - E4_p - | F4_mp - A4_mp - | Bb4 - D5 - | C5 - Bb4 A4_mp | C#5 - - - | - - . .' },
      { inst: 'voice', gain: 0.205, on: [3], swell: 0.3, slur: true, send: 0.3, pattern: '. . . . | A4 - D5_f - | D5_f - C5 Bb4 | A4 - - - | G4 - E4 - | F4 - A4 - | Bb4 - D5_f - | C5_f - Bb4_f A4_f | C#5_f - - - | - - - .' },
      { inst: 'choir', gain: 0.19, on: [2], swell: 0.35, slur: true, attack: 0.35, send: 0.2, pan: -0.1, pattern: '. . . . | A4_mp - D5 - | D5 - C5 Bb4 | A4 - - - | G4_mp - E4_mp - | F4_mp - A4 - | Bb4 - D5_f - | C5_f - Bb4 A4 | C#5 - - - | - . . .' },
      { inst: 'choir', gain: 0.201, on: [3], swell: 0.3, slur: true, attack: 0.3, send: 0.2, pan: -0.1, pattern: '. . . . | A4 - D5_f - | D5_f - C5 Bb4 | A4_f - - - | G4 - E4 - | F4 - A4_f - | Bb4_f - D5_f - | C5_ff - Bb4_ff A4_f | . . . . | . . . .' },
      // The women under the tune. C natural goes to C sharp in the fourth bar, a step missed in the dark.
      { inst: 'choir', gain: 0.167, on: [1, 2], swell: 0.4, slur: true, attack: 0.5, send: 0.2, pan: -0.35, pattern: '. . . . | F4_p - - - | F4_mp - - - | D4_mp - C4_mp - | C4_p - C#4_mp - | D4_mp - F4_mp - | F4_mp - G4 - | E4 - F4 D4_mp | G4_mp - - - | - . . .' },
      { inst: 'choir', gain: 0.165, on: [3], swell: 0.35, slur: true, attack: 0.4, send: 0.2, pan: -0.35, pattern: '. . . . | F4 - - - | F4 - - - | D4 - C4 - | C4 - C#4 - | D4 - F4 - | F4_f - G4_f - | E4_f - F4_f D4_f | . . . . | . . . .' },
      // The tenors: a D held against her C sharp for two beats, at the end of the line, before they give way.
      { inst: 'men', gain: 0.174, on: [1, 2], swell: 0.4, slur: true, attack: 0.5, send: 0.2, pan: 0.3, pattern: 'A3_p - - - | A3_p - - - | Bb3_mp - - - | - - A3_mp - | Bb3_p - G3_p - | A3_mp - - - | D4_mp - Bb3_mp - | C4 - D4 - | - - C#4_mp - | - . . .' },
      { inst: 'men', gain: 0.166, on: [3], swell: 0.35, slur: true, attack: 0.4, send: 0.2, pan: 0.3, pattern: 'A3_mp - - - | A3 - - - | Bb3 - - - | - - A3 - | Bb3 - G3 - | A3 - - - | D4_f - Bb3_f - | C4_f - D4_f - | . . . . | . . . .' },
      { inst: 'men', gain: 0.23, on: [0, 1, 2], swell: 0.4, slur: true, attack: 0.6, send: 0.2, pan: 0.12, pattern: 'D3_p - - - | D3_p - C3_p - | Bb2_mp - - G2_p | F2_p - - - | E2_p - A2_p - | D3_mp - C3_mp - | Bb2_mp - G2_mp - | A2_mp - G2_mp F2_mp | E2_mp - - - | - . . .' },
      { inst: 'men', gain: 0.196, on: [3], swell: 0.35, slur: true, attack: 0.4, send: 0.2, pan: 0.12, pattern: 'D3 - - - | D3 - C3 - | Bb2 - - G2 | F2 - - - | E2 - A2 - | D3 - C3 - | Bb2_f - G2_f - | A2_f - G2_f F2_f | . . . . | . . . .' },
      { inst: 'pedal', gain: 0.145, on: [2, 3], swell: 0.2, slur: true, attack: 0.5, pattern: 'D2_mp - - - | D2_mp - C2_mp - | Bb1_mp - - G1_mp | F1_mp - - - | E1_mp - A1_mp - | D2 - C2 - | Bb1 - G1 - | A1_f - G1_f F1_f | . . . . | . . . .' },
      // The altar bell, once for each time round the year.
      { inst: 'tubular', gain: 0.234, on: [1, 2, 3], release: 7, send: 0.4, pan: 0.2, pattern: 'D4_mp - - - | - - - - | ' + rest(8, 4) },
    ],
  },
  // The Reading, sung from its end. One note alone, and then the Choir slides down a half step a bar and never lands, the
  // hymn is tolled last note to first over a low shaking, and the city's heart goes on underneath, because it has not been told.
  // (Where the bell and the Choir rub, C# on D and A on G#, it is because one goes back and the other goes down.)
  backwards: {
    bpm: 66,
    steps: 2,
    loop: true,
    passes: 4,
    room: 0.6,
    parts: [
      { inst: 'voice', gain: 0.269, on: [0], swell: 0.4, slur: true, send: 0.4, pattern: UNSAID_SLOW },
      { inst: 'tubular', gain: 0.307, on: [1, 3], release: 6, send: 0.4, pan: 0.15, human: 0.02, pattern: UNSAID_SLOW },
      { inst: 'tubular', gain: 0.397, on: [2], release: 7, send: 0.5, pan: 0.15, pattern: 'C#5_mp - - - - - - - | A4_p - - - - - - - | . . . . . . . . | . . . . A4_p - - - | - - - - - - - - | . . . . . . . . | . . . . . . . . | D5_mp - - - - - - -' },
      { inst: 'choir', gain: 0.193, on: [0], swell: 0.5, slur: true, attack: 0.8, release: 1.4, pan: -0.3, pattern: '. . . . . . . . | C#4+F4_p - - - - - - - | C4+E4_mp - - - - - - - | B3+D4_mp - - - - - - - | Bb3+D4_mp - - - - - - - | A3+C#4_mp - - - - - - - | G#3+D4 - - - - - - - | G3+C#4 - - - - - - -' },
      { inst: 'choir', gain: 0.193, on: [1], swell: 0.5, slur: true, attack: 0.8, release: 1.4, pan: -0.3, pattern: 'D4+F4_mp - - - - - - - | C#4+F4_mp - - - - - - - | C4+E4_mp - - - - - - - | B3+D4_mp - - - - - - - | Bb3+D4_mp - - - - - - - | A3+C#4_mp - - - - - - - | G#3+D4 - - - - - - - | G3+C#4 - - - - - - -' },
      { inst: 'choir', gain: 0.224, on: [1], swell: 0.5, slur: true, attack: 0.8, release: 1.4, pan: 0.25, pattern: 'A4_mp - - - - - - - | A4_mp - - - - - - - | A4_mp - - - - - - - | G#4_mp - - - - - - - | G4_mp - - - - - - - | G4_mp - - - - - - - | F4 - - - - - - - | E4 - - - - - - -' },
      { inst: 'choir', gain: 0.186, on: [3], swell: 0.5, slur: true, attack: 0.6, release: 1.4, pan: -0.25, pattern: 'D4+F4+A4_f - - - - - - - | C#4+F4+A4 - - - - - - - | C4+E4+A4 - - - - - - - | B3+D4+G#4_f - - - - - - - | Bb3+D4+G4 - - - - - - - | A3+C#4+G4 - - - - - - - | G#3+D4+F4_f - - - - - - - | G3+C#4+E4_f - - - - - - -' },
      { inst: 'men', gain: 0.224, on: [3], swell: 0.5, slur: true, attack: 0.6, release: 1.4, pan: 0.3, pattern: 'D3_f - - - - - - - | C#3 - - - - - - - | C3 - - - - - - - | B2_f - - - - - - - | Bb2 - - - - - - - | A2 - - - - - - - | G#2_f - - - - - - - | G2_f - - - - - - -' },
      { inst: 'hum', gain: 0.253, on: [2], swell: 0.6, attack: 1, release: 2, send: 0.4, pattern: rest(2, 8) + ' | D4_p - - - - - - - | C#4_p - - - - - - - | C4_p - - - - - - - | B3_p - - - - - - - | Bb3_mp - - - - - - - | A3_mp - - - - - - -' },
      { inst: 'tremlow', gain: 0.211, on: [0], swell: 0.6, attack: 0.8, release: 1.2, slur: true, pattern: '. . . . . . . . | D2_p - - - - - - - | D2_mp - - - - - - - | - - - - - - - - | D2 - - - - - - - | - - - - - - - - | D2 - - - - - - - | - - - - - - - -' },
      { inst: 'tremlow', gain: 0.209, on: [1], swell: 0.6, attack: 0.8, release: 1.2, slur: true, pattern: 'D2 - - - - - - - | - - - - - - - - | D2 - - - - - - - | - - - - - - - - | D2 - - - - - - - | - - - - - - - - | D2 - - - - - - - | - - - - - - - -' },
      { inst: 'tremlow', gain: 0.154, on: [3], swell: 0.5, attack: 0.5, release: 1.2, slur: true, pattern: 'D2+A2_f - - - - - - - | - - - - - - - - | D2+A2 - - - - - - - | D2+G#2_f - - - - - - - | D2+G2 - - - - - - - | - - - - - - - - | D2+G#2_f - - - - - - - | D2+G2_f - - - - - - -' },
      { inst: 'timpani', gain: 0.288, on: [1, 3], release: 0.7, pattern: 'D2_mp . D2_p . D2_mp . D2_p .' },
      { inst: 'timpani', gain: 0.39, on: [2], release: 1.5, pattern: 'D2_mp . . . . . . .' },
      { inst: 'swell', gain: 0.325, on: [2], send: 0.3, pattern: rest(7, 8) + ' | . . x_mp . . . . .' },
      { inst: 'gong', gain: 0.285, on: [3], send: 0.3, pattern: 'x_mp . . . . . . . | ' + rest(7, 8) },
    ],
  },
  // The run. A heart, a low shaking, and the Choir's voices behind her, further off each time round; then only the heart;
  // then the cello has the tune, close by, because it is her own breath now.
  run: {
    bpm: 116,
    steps: 2,
    loop: true,
    passes: 6,
    parts: [
      { inst: 'frame', gain: 0.48, on: [0, 1, 2, 4, 5], pattern: 'x x_p . . x_mp x_p . .' },
      { inst: 'frame', gain: 0.456, on: [3], pattern: 'x_mp x_p . . . . . .' },
      { inst: 'voice', gain: 0.306, on: [0], swell: 0.3, slur: true, send: 0.4, pan: -0.2, pattern: 'A4 - - - - - - - | G4 - F4 - E4 - - - | F4 - - - - - - - | E4 - D4 - C4 - - - | D4 - - - - - - - | E4 - F4 - G4 - - - | A4 - - - - - - - | C#4 - - - E4 - - -' },
      { inst: 'voice', gain: 0.27, on: [1], swell: 0.3, slur: true, send: 0.7, tone: 2200, pan: -0.4, pattern: 'A4 - - - - - - - | G4 - F4 - E4 - - - | F4 - - - - - - - | E4 - D4 - C4 - - - | D4 - - - - - - - | E4 - F4 - G4 - - - | A4 - - - - - - - | C#4 - - - E4 - - -' },
      { inst: 'voice', gain: 0.2, on: [3, 5], swell: 0.4, slur: true, send: 1, tone: 1200, pan: -0.6, pattern: rest(2, 8) + ' | F4 - - - - - - - | E4 - D4 - C4 - - - | - - - - . . . . | ' + rest(3, 8) },
      { inst: 'choir', gain: 0.225, on: [0, 1], swell: 0.6, slur: true, attack: 0.5, send: 0.4, pan: -0.45, pattern: 'F4 - - - - - - - | E4_mp - - - - - - - | D4_mp - - - - - - - | C4_p - - - - - - - | Bb3_mp - - - - - - - | Bb3_mp - - - - - - - | C4_mp - - - - - - - | Bb3_mp - - - A3_p - - -' },
      { inst: 'men', gain: 0.23, on: [0, 1], swell: 0.6, slur: true, attack: 0.5, send: 0.4, pan: 0.4, pattern: 'A3 - - - - - - - | G3_mp - - - - - - - | F3_mp - - - - - - - | E3_p - - - - - - - | D3_mp - - - - - - - | G3_mp - - - - - - - | A3_mp - - - - - - - | G3_mp - - - - - - -' },
      { inst: 'tremlow', gain: 0.216, on: [0, 1, 2, 4, 5], swell: 0.5, slur: true, attack: 0.25, pattern: 'D3_mp - - - - - - - | C3_mp - - - - - - - | Bb2_mp - - - - - - - | A2_mp - - - - - - - | G2 - - - - - - - | E2 - - - - - - - | F2 - - - - - - - | A2 - - - - - - -' },
      // Three steps the same and one that turns to look.
      { inst: 'pizz', gain: 0.323, on: [0, 1, 2, 4], release: 0.35, pan: 0.15, pattern: 'D3 . D3_p . D3_mp . Eb3_mp . | C3 . C3_p . C3_mp . D3_mp . | Bb2 . Bb2_p . Bb2_mp . C3_mp . | A2 . A2_p . A2_mp . Bb2_mp . | G2 . G2_p . G2_mp . A2_mp . | E2 . E2_p . E2_mp . F2_mp . | F2 . F2_p . F2_mp . E2_mp . | A2 . A2_p . A2_mp . C#3_mp .' },
      { inst: 'bass', gain: 0.211, on: [2, 4], swell: 0.3, slur: true, attack: 0.15, pattern: 'D2 - - - - - - - | C2 - - - - - - - | Bb1 - - - - - - - | A1 - - - - - - - | G1 - - - - - - - | E2 - - - - - - - | F2 - - - - - - - | A1 - - - - - - -' },
      { inst: 'bass', gain: 0.266, on: [3, 5], swell: 0.5, attack: 0.4, pattern: 'D2_mp - - - - - - - | . . . . . . . . | Bb1_mp - - - - - - - | . . . . . . . . | G1_mp - - - - - - - | . . . . . . . . | A1_mp - - - - - - - | - - - - - - . .' },
      { inst: 'tremhigh', gain: 0.121, on: [2], swell: 0.6, slur: true, attack: 0.5, pan: 0.3, pattern: 'F4+A4_mp - - - - - - - | E4+G4_mp - - - - - - - | D4+F4_mp - - - - - - - | C4+E4_mp - - - - - - - | D4+G4 - - - - - - - | D4+Bb4 - - - - - - - | C4+A4_f - - - - - - - | C#4+G4_f - - - - - - -' },
      { inst: 'tremhigh', gain: 0.12, on: [4], swell: 0.6, slur: true, attack: 0.5, pan: 0.3, pattern: 'A4+D5 - - - - - - - | G4+C5 - - - - - - - | F4+Bb4 - - - - - - - | E4+A4 - - - - - - - | D4+Bb4_f - - - - - - - | E4+Bb4_f - - - - - - - | F4+C5_f - - - - - - - | G4+C#5_f - - - - - - -' },
      { inst: 'cello', gain: 0.36, on: [4], octave: -1, swell: 0.25, slur: true, pan: -0.05, pattern: 'A4_f - - - - - - - | G4 - F4 - E4 - - - | F4 - - - - - - - | E4 - D4 - C4 - - - | D4_f - - - - - - - | E4 - F4 - G4_f - - - | A4_f - - - - - - - | C#4 - - - E4 - - -' },
    ],
  },
  // The whole hymn, the one time it is heard: the last wick in the Bloom. No instruments. One thin voice has the first line,
  // three have the second and stop where it has always stopped; a breath with nothing in it; then everyone still on the shore, and it
  // goes home. The men hold the seventh over into the home chord and let it down to F sharp, and that is the only major chord at rest in the
  // city; then there is only the voice that began it.
  hymn: {
    bpm: 54,
    steps: 1,
    loop: false,
    sway: 0.6,
    phrase: 16,
    room: 0.35,
    parts: [
      // Bars 1 to 4, one; 5 to 8, three; 9, held; 10, nothing; 11 to 14, everyone; 15 and 16, one again; then a little quiet.
      { inst: 'voice', gain: 0.264, swell: 0.35, slur: true, attack: 0.2, send: 0.15, pattern: 'A4_p - D5_mp - | D5_mp - C5_p Bb4_p | A4_p - - - | G4_p - E4_p - | F4_p - A4_mp - | Bb4_mp - D5 - | C5 - Bb4_mp A4_mp | C#5 - - - | - - - . | . . . . | D5 - F5_f E5_f | D5_f - C5 Bb4 | A4 - G4_mp E4_mp | D4 - - - | - - - - | - - . . | . . . .' },
      { inst: 'child', gain: 0.21, swell: 0.4, slur: true, attack: 0.3, send: 0.15, pan: 0.25, pattern: rest(4, 4) + ' | D4_p - F4_p - | F4_mp - G4_mp - | E4_mp - F4_mp D4_mp | G4_mp - - - | - . . . | ' + rest(8, 4) },
      { inst: 'men', gain: 0.204, swell: 0.4, slur: true, attack: 0.4, send: 0.15, pan: -0.2, pattern: rest(4, 4) + ' | D3_p - C3_p - | Bb2_mp - G2_mp - | A2_mp - G2_mp F2_mp | E2_mp - - - | - - . . | ' + rest(8, 4) },
      { inst: 'choir', gain: 0.24, swell: 0.3, slur: true, attack: 0.3, send: 0.2, pan: -0.1, pattern: rest(10, 4) + ' | D5 - F5_f E5_f | D5_f - C5_f Bb4 | A4 - G4 E4_mp | D4_mp - - - | - . . . | ' + rest(2, 4) },
      { inst: 'choir', gain: 0.185, swell: 0.35, slur: true, attack: 0.35, send: 0.2, pan: -0.35, pattern: rest(10, 4) + ' | F4 - A4_f A4_f | F4_f - F4 D4 | F4 - E4 C#4_mp | A3_mp - - - | - . . . | ' + rest(2, 4) },
      { inst: 'men', gain: 0.186, swell: 0.35, slur: true, attack: 0.35, send: 0.2, pan: 0.3, pattern: rest(10, 4) + ' | A3 - D4_f C4_f | Bb3_f - A3 G3 | D4 - A3 G3_mp | - - F#3_p - | - - . . | ' + rest(2, 4) },
      { inst: 'men', gain: 0.223, swell: 0.35, slur: true, attack: 0.35, send: 0.2, pan: 0.12, pattern: rest(10, 4) + ' | D3 - A2_f A2_f | Bb2_f - F2 G2 | A2 - - - | D2_mp - - - | - - . . | ' + rest(2, 4) },
      { inst: 'child', gain: 0.18, octave: 1, swell: 0.4, slur: true, attack: 0.4, send: 0.3, pan: 0.25, pattern: rest(10, 4) + ' | . . . . | D4_mp - F4_mp D4_mp | F4_mp - E4_mp C#4_p | D4_p - - - | . . . . | ' + rest(2, 4) },
    ],
  },
  // Sera: a flute by itself, with the hymn's first line and an answer of its own that will not come home either. The bass goes
  // down a step for every bar she stays. Fourth time round the cello has her tune and the strings are all there; then she
  // starts it once more and does not finish. (The violin's B flat hangs over the cello's A, and her last low A over the bass's B flat:
  // both are leaned on, and let go.)
  sera: {
    bpm: 62,
    steps: 2,
    loop: true,
    passes: 5,
    sway: 0.6,
    phrase: 32,
    room: 0.2,
    parts: [
      { inst: 'flute', gain: 0.342, on: [0, 1], swell: 0.35, slur: true, send: 0.2, human: 0.02, pattern: 'A4_mp - - - D5 - - - | D5 - - - C5_mp - Bb4_mp - | A4_mp - - - - - - . | G4_mp - - - E4_p - - - | F4_mp - - - G4_mp - A4 - | Bb4 - - - A4_mp - G4_mp - | F4_mp - E4_p - D4_p - E4_p - | A3_p - - - - - - .' },
      { inst: 'flute', gain: 0.424, on: [4], swell: 0.4, slur: true, send: 0.35, human: 0.03, pattern: 'A4_p - - - D5_mp - - - | D5_p - - - C5_p - Bb4_p - | A4_p - - - - - - . | G4_pp - - - - - . . | ' + rest(4, 8) },
      { inst: 'cello', gain: 0.338, on: [3], octave: -1, swell: 0.35, slur: true, pattern: 'A4 - - - D5 - - - | D5_f - - - C5 - Bb4 - | A4 - - - - - - . | G4 - - - E4_mp - - - | F4 - - - G4 - A4_f - | Bb4_f - - - A4_f - G4 - | F4 - E4 - D4_mp - E4_mp - | A3_mp - - - - - - .' },
      { inst: 'harp', gain: 0.475, on: [0, 4], release: 4, pan: -0.25, send: 0.2, human: 0.025, pattern: 'D3_p . . . . . A3_p . | G2_p . . . . . . . | F2_p . . . C4_p . . . | E3_p . . . . . . . | D3_p . . . . . A3_p . | C#3_p . . . . . . . | C3_p . . . A3_p . . . | Bb2_p . . . A2_p . . .' },
      { inst: 'harp', gain: 0.36, on: [1, 3], release: 3, pan: -0.25, send: 0.2, human: 0.02, pattern: 'D3_mp . A3_p . F4_p . A3_p . | G2_mp . D3_p . Bb3_p . D3_p . | F2_mp . F3_p . C4_p . F3_p . | E2_mp . G3_p . C4_p . G3_p . | D3_mp . A3_p . D4_p . A3_p . | C#3_mp . G3_p . Bb3_p . G3_p . | C3_mp . A3_p . D4_p . A3_p . | Bb2_mp . F3_p . A2_mp . E3_p .' },
      // The third time there is no tune. The cello holds the places where the chords were.
      { inst: 'cello', gain: 0.427, on: [2], swell: 0.6, slur: true, attack: 0.5, release: 1.4, pattern: 'A3_p - - - - - - - | Bb3_p - - - - - - - | - - - - A3_p - - - | G3_p - - - - - . . | . . . . . . . . | C#3_p - - - - - - - | C3_p - - - - - - - | Bb2_p - - - A2_pp - - -' },
      { inst: 'harp', gain: 0.495, on: [2], release: 4, pan: -0.25, send: 0.3, human: 0.03, pattern: '. . . . F4_p . . . | . . . . . . . . | . . . . . . C4_p . | . . . . . . . . | D4_p . . . . . A3_pp . | ' + rest(3, 8) },
      { inst: 'viola', gain: 0.248, on: [1, 3], swell: 0.5, slur: true, attack: 0.45, release: 0.9, pan: -0.35, pattern: 'F4_p - - - - - - - | D4_mp - - - - - - - | - - - - C4_p - - - | C4_p - - - - - - - | D4_p - - - - - - - | E4_mp - - - - - - - | D4_mp - - - - - - - | - - - - C#4_p - - -' },
      { inst: 'viola', gain: 0.234, on: [1], swell: 0.5, slur: true, attack: 0.45, release: 0.9, pan: 0.3, pattern: 'A3_p - - - - - - - | Bb3_mp - - - - - - - | - - - - A3_p - - - | G3_p - - - - - - - | A3_p - - - - - - - | G3_mp - - - - - - - | A3_mp - - - - - - - | F3_mp - - - E3_p - - -' },
      { inst: 'violin', gain: 0.218, on: [3], swell: 0.5, slur: true, attack: 0.5, release: 0.9, pan: 0.35, send: 0.3, pattern: 'A4_mp - - - - - - - | Bb4_mp - - - - - - - | - - - - A4_mp - - - | G4_mp - - - - - - - | F4_mp - - - - - - - | G4 - - - - - - - | A4 - - - - - - - | A4_mp - - - - - - .' },
      { inst: 'bass', gain: 0.27, on: [1, 3], swell: 0.35, slur: true, attack: 0.3, release: 1, pattern: 'D2_p - - - - - - - | G2_mp - - - - - - - | F2_mp - - - - - - - | E2_mp - - - - - - - | D2_mp - - - - - - - | C#2 - - - - - - - | C2 - - - - - - - | Bb1_mp - - - A1_mp - - -' },
    ],
  },
  // Ilm: the hymn on an upright nobody has tuned since he left, and under it the line he sang when he was a cantor. In the
  // third verse the piano is shut and it is only the men, and they stop on the interval the Choir forbids.
  ilm: {
    bpm: 54,
    steps: 1,
    loop: true,
    passes: 4,
    sway: 0.6,
    phrase: 16,
    room: 0.15,
    parts: [
      { inst: 'piano', gain: 0.715, on: [0, 1], release: 2.4, human: 0.03, pan: -0.12, pattern: 'A4_p - D5_mp - | D5_p - C5_p Bb4_p | A4_mp - - - | G4_p - E4_p - | F4_p - A4_p - | Bb4_mp - D5_mp - | C5_mp - Bb4_p A4_p | C#5_mp - - - |' },
      { inst: 'piano', gain: 0.506, on: [3], release: 2.4, human: 0.03, pan: -0.12, pattern: 'A4_mp - D5 - | D5 - C5_mp Bb4_mp | A4 - - - | G4_mp - E4_mp - | F4+F5_mp - A4+A5 - | Bb4+Bb5 - D5+D6_f - | C5+C6 - Bb4+Bb5_mp A4+A5_mp | C#5+C#6_mp - - - |' },
      { inst: 'piano', gain: 0.429, on: [1, 3], release: 2, human: 0.04, pan: -0.2, pattern: 'D2_mp - A2_p - | Bb1_mp - F2_p - | A2_mp - D3_p - | G2_mp - Bb2_p - | F2_mp - A2_p - | E2_mp - Bb2_p - | A2_mp - G2_mp - | E2_mp - A2_p - |' },
      { inst: 'men', gain: 0.43, on: [0], swell: 0.5, slur: true, attack: 0.5, release: 1.4, send: 0.3, pan: 0.15, pattern: rest(4, 4) + ' | D3_p - - - | G3_p - - - | F3_p - E3_p - | - - - . |' },
      { inst: 'men', gain: 0.376, on: [1, 2, 3], swell: 0.45, slur: true, attack: 0.45, release: 1.2, send: 0.25, pan: 0.15, pattern: 'D3_mp - - - | F3_mp - - - | - - - - | C3_mp - - - | D3_mp - - - | G3 - - - | F3_mp - E3_mp - | - - - - |' },
      { inst: 'men', gain: 0.264, on: [2], swell: 0.5, slur: true, attack: 0.6, release: 1.8, send: 0.4, pan: -0.25, pattern: '. . . . | . . . . | D4_p - - - | Bb3_p - - - | A3_mp - - - | Bb3_mp - - - | A3_mp - Bb3_mp - | - - - - |' },
      { inst: 'men', gain: 0.264, on: [3], swell: 0.45, slur: true, attack: 0.5, release: 1.2, send: 0.25, pan: -0.25, pattern: 'A3_mp - - - | Bb3_mp - - - | D4_mp - - - | Bb3_mp - - - | A3 - - - | Bb3 - - - | A3 - G3_mp - | A3_mp - - - |' },
      { inst: 'bass', gain: 0.224, on: [1, 3], swell: 0.35, slur: true, attack: 0.35, release: 1.2, pattern: 'D2_mp - - - | Bb1_mp - - - | A1_mp - - - | G1_mp - - - | F1_mp - - - | E1_mp - - - | A1_mp - G1_mp - | A1_mp - - - |' },
      { inst: 'cello', gain: 0.318, on: [3], swell: 0.4, slur: true, attack: 0.25, pan: 0.05, pattern: rest(4, 4) + ' | F3 - A3 - | Bb3_f - D4_f - | C4_f - Bb3 A3 | C#4_mp - - - |' },
    ],
  },
  // Vespera: the hymn from its last note to its first, one voice, very slow. There is a hum under her that sings every root
  // half a step too high. When she stops for breath it goes on without her, and what it sings, low and in the wrong key, is the
  // same line the right way round. (Every semitone here is meant: root against root, the bowed bars against her A and her D.)
  vespera: {
    bpm: 46,
    steps: 1,
    loop: true,
    passes: 4,
    sway: 0.3,
    phrase: 16,
    room: 0.5,
    parts: [
      { inst: 'voice', gain: 0.223, on: [0, 1], swell: 0.45, slur: true, attack: 0.3, release: 1, send: 0.35, pattern: UNSAID },
      { inst: 'voice', gain: 0.231, on: [3], swell: 0.4, slur: true, attack: 0.3, release: 1, send: 0.35, pattern: UNSAID },
      { inst: 'hum', gain: 0.21, on: [0], swell: 0.6, attack: 1.6, release: 2.4, send: 0.2, pan: 0.3, pattern: rest(4, 4) + ' | Eb3_p - - - | - - - - | Eb3_mp - - - | - - - . |' },
      { inst: 'hum', gain: 0.196, on: [1, 3], swell: 0.4, attack: 1.4, release: 2, send: 0.2, slur: true, pan: 0.3, pattern: 'Eb3_mp - - - | - - - - | Eb3_mp - - - | - - - - | B2_mp - - - | - - - - | Bb2_mp - - - | - - - - |' },
      { inst: 'bass', gain: 0.195, on: [1, 3], swell: 0.4, attack: 0.9, release: 1.6, slur: true, pattern: 'D2_p - - - | - - - - | D2_mp - - - | - - - - | Bb1_mp - - - | - - - - | A1_mp - - - | - - - - |' },
      { inst: 'hum', gain: 0.231, on: [2], swell: 0.5, attack: 0.6, release: 1.6, send: 0.3, slur: true, pan: 0.3, pattern: '. . . . | ' + shifted(HYMN[0], -11) + ' | . . . . | . . . . | . . . . |' },
      { inst: 'bass', gain: 0.22, on: [2], swell: 0.5, attack: 1.2, release: 2, pattern: '. . . . | . . . . | D2_p - - - | - - - - | - - - . | . . . . | . . . . | . . . . |' },
      { inst: 'vibes', gain: 0.18, on: [1, 3], release: 5, send: 0.5, pan: -0.35, pattern: '. . . . | . . . . | . . G#4_mp - | - - - - | . . . . | . . Eb5_p - | - - - - | . . . . |' },
      { inst: 'vibes', gain: 0.204, on: [2], release: 6, send: 0.6, pan: -0.35, pattern: rest(5, 4) + ' | . . Eb5_p - | - - - - | . . . . |' },
      // Her own shadow, a half step away.
      { inst: 'child', gain: 0.17, on: [3], swell: 0.5, slur: true, attack: 0.5, release: 1.2, send: 0.6, pan: -0.4, tone: 2600, human: 0.09, pattern: shifted(UNSAID, 1) },
      { inst: 'tremlow', gain: 0.154, on: [3], swell: 0.6, slur: true, attack: 1, release: 1.6, pattern: 'D2_p - - - | - - - - | D2_mp - - - | - - - - | . . . . | . . . . | A2_mp - - - | - - - - |' },
    ],
  },
};

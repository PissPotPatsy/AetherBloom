// The outer waters, and what they keep. Each is the sea (countries.ts, `over`) with one thing a long way down in it, and
// each of those things is somebody still doing what they were doing. None of them is told that it is over.

import { COUNTRIES, over } from './countries';
import { Part, Track, tokens } from './types';

/** A line written as notes and how long they last, in steps: 'A3_p:4 D4:8 .:4' ('.' is a rest, no number is one step). */
const w = (line: string): string =>
  line
    .split(/\s+/)
    .filter((t) => t && t !== '|')
    .map((t) => {
      const [note, n] = t.split(':');
      return [note, ...Array(Number(n ?? 1) - 1).fill(note === '.' ? '.' : '-')].join(' ');
    })
    .join(' ');

/** Which bars of the sea were never made, in each time round. */
const UNMADE = [[2, 5, 6, 10], [1, 4, 7, 8], [3, 6, 7, 11]];
/** A line of it with those bars gone: whatever was sounding stops there, and does not come back in the middle. */
const without = (pattern: string, bars: number[]): string => {
  let off = false;
  return tokens(pattern).map((t, i) => {
    if (bars.includes(Math.floor(i / 4))) return (off = true), '.';
    if (off && t === '-') return '.';
    off = false;
    return t;
  }).join(' ');
};
const SEA: Track = COUNTRIES.sea!;

export const MORE_WATERS = {
  // Bess Tarry, at the gate at Low Sedge, calling them in: two notes, falling, the way she does. Nine of them, and she has
  // called every one by the end of it. Nothing answers, and she has not thought why.
  sea_low: over([
    { inst: 'horn', gain: 0.20, on: [0], pan: -0.4, send: 1, tone: 720, swell: 0.3, slur: true, attack: 0.12, human: 0.06, pattern: w('.:3 D4 A3_mp:3 .:5 | D4 A3_mp:3 .:9 | D4 A3_mp:4 .:7 | D4_mp A3_p:4 .:6') },
    { inst: 'horn', gain: 0.19, on: [1], pan: -0.4, send: 1.1, tone: 620, swell: 0.3, slur: true, attack: 0.14, human: 0.06, pattern: w('.:7 D4 A3_mp:4 .:9 | D4 A3_mp:3 .:12 | D4_mp A3_p:5 .:5') },
    { inst: 'horn', gain: 0.18, on: [2], pan: -0.5, send: 1.2, tone: 540, swell: 0.3, slur: true, attack: 0.16, human: 0.06, pattern: w('.:11 D4 A3_mp:4 .:17 | D4_mp A3_p:5 .:9') },
  ]),
  // The people behind the Still, who agreed on it: the one note that was left of their tune when there was nobody in it, at
  // even spaces. It is the only thing out here that keeps time, and it does not go down with the swell.
  sea_still: {
    ...over([{ inst: 'musicbox', gain: 0.75, pan: 0.2, send: 0.6, tone: 1500, human: 0, release: 2.6, pattern: w('.:2 A4_p:6') }]),
    sway: 0,
  },
  // The ringers at Hollin, ringing the parish: rounds on six, down to the tenor, and at every round the water has got to one
  // more of the ropes. They leave the gap where the bell was. At the last there is the tenor, who was counting.
  sea_steeples: over([
    { inst: 'tubular', gain: 0.42, on: [0], pan: 0.25, send: 0.9, tone: 640, release: 6, human: 0.05, pattern: w('.:2 | Bb4 A4 G4 F4 E4 D4:5 | .:14 | A4 G4 F4 E4 D4:5 .:13') },
    { inst: 'tubular', gain: 0.42, on: [1], pan: 0.25, send: 1, tone: 580, release: 6, human: 0.05, pattern: w('.:4 | G4 F4 E4 D4:6 | .:15 | F4 E4 D4:6 .:12') },
    { inst: 'tubular', gain: 0.46, on: [2], pan: 0.25, send: 1.1, tone: 520, release: 7, human: 0.05, pattern: w('.:6 | E4 D4:7 | .:16 | D4:18') },
  ]),
  // The mother of somebody who was never called anything: she is rocking a cradle that is not there. Two bars, and then the
  // bar where the other voice goes. (The fifth note is the one that would have gone in it: moments/waters.ts.)
  sea_unsung: over([
    { inst: 'hum', gain: 0.18, on: [0, 1], pan: -0.1, send: 0.7, tone: 760, swell: 0.4, slur: true, attack: 0.3, release: 1.4, human: 0.05, pattern: w('D4:3 A3_mp:1 | C4:3 A3_mp:1 | .:4') },
    { inst: 'hum', gain: 0.17, on: [2], pan: -0.1, send: 0.9, tone: 640, swell: 0.4, slur: true, attack: 0.4, release: 1.4, human: 0.05, pattern: w('.:24 | D4:3 A3_mp:1 | C4_mp:3 A3_p:1 | .:16') },
  ]),
  // Nobody: this is the part that was not sung. It is the sea again, the same sea, with whole bars of it not there, and a
  // bass that comes up under them and has had no end made for it.
  sea_unmade: {
    ...SEA,
    room: 0.8,
    parts: [
      ...SEA.parts.filter((p) => p.inst !== 'bass' && p.inst !== 'swell').map((p): Part => {
        const k = p.on![0];
        return { ...p, open: undefined, gain: p.gain * 0.75, release: 0.09, pattern: without(p.pattern, UNMADE[k]) };
      }),
      // One note to each stretch of it that there is.
      ...[
        'D2_mp:8 .:4 A1_mp:8 .:8 D2_mp:12 .:4 D2_p:4',
        'D2_mp:4 .:4 G1_mp:8 .:4 A1_mp:8 .:8 D2_mp:12',
        'D2_p:12 .:4 D2_p:8 .:8 A1_p:12 .:4',
      ].map((p, k): Part => ({ inst: 'bass', gain: 0.34, on: [k], attack: 5.5, release: 0.05, pattern: w(p) })),
    ],
  },
  // What an outer water was keeping: people who did an ordinary thing, and were wrong, and have gone over it since. One low
  // note, with the weight of the boat on it; and a clarinet, near, thinking of the second line, which is about what the
  // river keeps. It gets to the fifth note of it. The next time it does not get so far.
  kept_below: {
    bpm: 40, steps: 1, loop: true, sway: 0.3, phrase: 18, room: -0.4,
    parts: [
      { inst: 'bass', gain: 0.40, swell: 1, attack: 2.6, release: 3, pattern: w('D2_mp:14 .:4 D2_p:14 .:4') },
      { inst: 'clarinet', gain: 0.46, pan: 0.12, swell: 0.4, slur: true, attack: 0.12, release: 0.7, human: 0.06, pattern: w('.:4 F3_mp:2 A3_mp:2 . Bb3_mp:2 D4:2 C4_mp:3 .:2 | .:5 F3_p:2 A3_p:2 .:2 Bb3_pp:3 .:4') },
    ],
  },
} satisfies Record<string, Track>;

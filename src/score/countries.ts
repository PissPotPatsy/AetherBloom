// The countries. One melody walks through all of them, and each has its own players, its own room and its own way of
// being wrong. People are a long time on these roads, so the pieces are mostly space: a few parts come and go over
// three to six times round, there is one place where each opens, and one where it is nearly not there.
//
// Under a roof the tune is mostly outside the wall (`open`): what is left is the low strings and whatever is in the room, and
// the tune comes in to them once, close to, in the pass where the piece opens.
//
// Meant, though a theory checker will ask: the half steps held against each other are where each country hurts. E flat on D
// (reedways, oldplace), B flat over a bare A (wilds, and the downs, whose drone will not follow the tune), the whole close
// chord (saltmere), G sharp and C sharp (orchard), C sharp under D (the ink sea, the sea over the Bellwold), and the hymn's own B flat
// passing over an A wherever it is sung. Bells below their lowest sample are the same bells slowed, which is to say larger.

import type { TrackId } from './index';
import { HYMN, Part, Track, backwardsOf } from './types';

/** A line written as notes and how long they last, in steps: 'A3_p:4 D4:8 .:4' ('.' is a rest, no number is one step). */
function w(line: string): string {
  return line
    .split(/\s+/)
    .filter((t) => t && t !== '|')
    .map((t) => {
      const [note, n] = t.split(':');
      const rest = Array(Number(n ?? 1) - 1).fill(note === '.' ? '.' : '-');
      return [note, ...rest].join(' ');
    })
    .join(' ');
}

/**
 * The Unwritten Sea with a drowned country under the keel. The same swell and the same bare fifth, a knock in the Quiet's
 * timbers, and a long way down, with the top taken off it by the water, that country's own players at its own tune.
 */
export function over(below: Part[]): Track {
  return {
    bpm: 36,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.35,
    phrase: 16,
    room: 1,
    parts: [
      { inst: 'bass', gain: 0.4, on: [0, 1], swell: 1, slur: true, attack: 2.4, release: 2.4, pattern: w('D2_mp:7 .:1 D2_mp:7 .:1 | D2_mp:7 .:1 A1_mp:7 .:1 | D2_mp:7 .:1 D2_p:7 .:1') },
      { inst: 'bass', gain: 0.4, on: [2], swell: 1, attack: 2.6, release: 2.8, pattern: w('D2_p:9 .:3 D2_p:9 .:4 D2_p:9 .:4 D2_p:9 .:1') },
      { inst: 'cello', gain: 0.16, on: [0, 1], pan: 0.25, swell: 1, attack: 2.4, release: 2.4, tone: 900, pattern: w('.:4 A2+D3_mp:7 .:5 | .:4 A2+D3_mp:7 .:5 | .:4 A2+E3_p:7 .:5') },
      { inst: 'marimba', gain: 0.26, pan: 0.15, send: 0.1, tone: 420, human: 0.2, pattern: w('.:11 D2_pp:5 | .:6 D2_ppp:1 D2_pp:9 | .:13 D2_ppp:3') },
      ...below,
    ],
  };
}

export const COUNTRIES: Partial<Record<TrackId, Track>> = {
  // The Reedways: a bass recorder, more breath than note, walks the hymn's first line at half pace over still water,
  // and the violas lean E flat on the cellos' D and never settle. The second time round the river hums what it has
  // kept, and for eight bars it is almost kind. Then the harp drips, and a handbell a long way down.
  reedways: {
    bpm: 54,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.55,
    phrase: 16,
    room: 0.3,
    parts: [
      { inst: 'recorder', gain: 0.47, open: true, on: [0], pan: -0.12, send: 0.35, swell: 0.4, slur: true, human: 0.05, pattern: w('.:8 A3_mp:4 D4:4 | D4_mp:4 C4_p:2 Bb3_p:2 A3_mp:8 | G3_p:4 E3_p:4 .:8 | .:16') },
      { inst: 'recorder', gain: 0.5, on: [1], pan: -0.12, send: 0.35, swell: 0.4, slur: true, human: 0.05, pattern: w('.:8 F3_mp:4 A3_mp:4 | Bb3:4 D4_f:4 C4:4 Bb3_mp:2 A3_mp:2 | C#4_mp:8 .:8 | .:16') },
      { inst: 'recorder', gain: 0.4, open: true, on: [2], pan: -0.12, send: 0.5, swell: 0.4, slur: true, human: 0.05, pattern: w('.:16 | .:4 A3_p:4 D4_p:6 .:2 | .:16 | .:16') },
      { inst: 'harp', gain: 0.508, on: [0], pan: 0.3, send: 0.3, human: 0.04, pattern: w('D3_mp A3_p Eb4_p D4_pp:5 D3_p A3_pp Eb4_pp:6 | D3_p A3_pp D4_p D4_pp:5 Bb2_mp F3_p A3_p D4_pp:5 | A2_mp E3_p Bb3_p A3_pp:5 D3_p A3_pp Eb4_pp:6 | .:2 D4_pp:6 .:2 Eb4_pp:6') },
      { inst: 'harp', gain: 0.57, on: [1], pan: 0.3, send: 0.3, human: 0.04, pattern: w('D3_mp A3_p D4_pp:6 D3_p A3_p F4_p:6 | G2_mp D3_p Bb3_p D4_p G4_mp D4_p Bb3_p G3_pp F2_mp C3_p A3_p C4_p F4_mp C4_p A3_p F3_pp | A2_mp E3_p A3_p E4_pp:5 Bb2_p F3_p D4_pp:6 | D3_p A3_pp Eb4_pp:6 .:8') },
      { inst: 'harp', gain: 0.57, on: [2], pan: 0.3, send: 0.45, human: 0.04, pattern: w('D3_p:6 A4_pp:2 .:8 | D3_p:10 Eb4_pp:6 | .:16 | .:4 D3_pp:12') },
      { inst: 'cello', gain: 0.28, on: [0], pan: -0.25, swell: 0.6, slur: true, tone: 1500, pattern: w('D3_p:16 | D3_mp:16 | C#3_p:8 D3_p:8 | D3_pp:12 .:4') },
      { inst: 'cello', gain: 0.28, on: [1], pan: -0.25, swell: 0.6, slur: true, tone: 1700, pattern: w('D3_p:8 A2_p:8 | Bb2_mp:8 C3:8 | C#3_mp:8 D3_p:8 | D3_pp:8 .:8') },
      { inst: 'cello', gain: 0.28, on: [2], pan: -0.25, swell: 0.7, slur: true, tone: 1300, pattern: w('D3_p:16 | D3_mp:14 .:2 | .:16 | .:4 D3_p:10 .:2') },
      { inst: 'viola', gain: 0.23, on: [0], pan: 0.2, swell: 0.7, slur: true, tone: 1700, pattern: w('.:4 Eb3_p:10 .:2 | .:4 Eb3_p:4 F3_p:8 | E3_p:8 Eb3_p:8 | .:4 Eb3_pp:8 .:4') },
      { inst: 'viola', gain: 0.23, on: [1], pan: 0.2, swell: 0.6, slur: true, tone: 2000, pattern: w('Eb3_p:8 D3_p:8 | G3_mp:8 F3:8 | E3_mp:8 F3_p:8 | Eb3_pp:8 .:8') },
      { inst: 'viola', gain: 0.23, on: [2], pan: 0.2, swell: 0.8, slur: true, tone: 1500, pattern: w('.:6 Eb3_p:10 | .:4 Eb3_mp:8 .:4 | .:16 | .:8 Eb3_pp:6 .:2') },
      { inst: 'hum', gain: 0.12, on: [1], send: 0.4, swell: 0.6, slur: true, pattern: w('.:16 | Bb3+D4_p:8 A3+C4+F4_mp:8 | A3+E4_p:8 .:8 | .:16') },
      { inst: 'bass', gain: 0.35, on: [0], swell: 0.5, slur: true, pattern: w('D2_p:16 | D2_mp:8 Bb1_mp:8 | A1_mp:8 D2_p:8 | D2_pp:12 .:4') },
      { inst: 'bass', gain: 0.35, on: [1], swell: 0.5, slur: true, pattern: w('D2_p:16 | G1:8 F2:8 | A1_mp:8 Bb1_p:8 | D2_pp:14 .:2') },
      { inst: 'bass', gain: 0.35, on: [2], swell: 0.5, slur: true, pattern: w('D2_p:14 .:2 | D2_p:14 .:2 | D2_pp:12 .:4 | D2_pp:14 .:2') },
      { inst: 'handbell', gain: 0.41, on: [0, 1], pan: 0.45, send: 0.9, tone: 1100, release: 6, pattern: w('.:12 D4_mp:4 | .:16 | .:16 | D4_p:16') },
      { inst: 'handbell', gain: 0.41, on: [2], pan: 0.45, send: 0.9, tone: 1000, release: 6, pattern: w('.:16 | .:16 | D4_mp:16 | Eb4_p:16') },
    ],
  },

  // The river country: one horn, so far off that it might be weather. Fifths in the low strings with nothing between
  // them, a flat sixth that leans in and goes away, and a great deal of nothing. A clarinet has the second line, and the
  // note that ought to lead it home turns out to belong to some other country.
  wilds: {
    bpm: 44,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.6,
    phrase: 16,
    room: 0.7,
    parts: [
      { inst: 'horn', gain: 0.25, open: true, on: [0], pan: 0.35, send: 1, tone: 1300, swell: 0.5, slur: true, human: 0.05, pattern: w('.:8 A3_p:2 D4:2 D4_mp:2 C4_p Bb3_p | A3_mp:4 G3_p:2 E3_p:2 .:8 | .:16') },
      { inst: 'horn', gain: 0.21, open: true, on: [1], pan: 0.35, send: 1, tone: 1500, swell: 0.6, slur: true, human: 0.05, pattern: w('.:16 | .:8 C4_mp:4 F4:4 | F4_p:7 .:9') },
      { inst: 'horn', gain: 0.21, open: true, on: [2], pan: 0.6, send: 1.2, tone: 900, swell: 0.5, slur: true, pattern: w('.:16 | .:4 A3_p:2 D4_mp:6 .:4 | .:16') },
      { inst: 'clarinet', gain: 0.36, on: [1], pan: -0.3, send: 0.5, swell: 0.5, slur: true, human: 0.05, pattern: w('.:8 F3_mp:4 A3_mp:4 | Bb3:4 D4_f:4 C4:4 Bb3_mp:2 A3_mp:2 | C#4_mp:8 .:8') },
      { inst: 'cello', gain: 0.2, on: [0], pan: -0.15, swell: 0.6, slur: true, tone: 1500, pattern: w('A2+D3_mp:16 | A2+D3_mp:8 G2+D3_mp:8 | A2+E3_mp:8 A2+D3_p:8') },
      { inst: 'cello', gain: 0.2, on: [1], pan: -0.15, swell: 0.6, slur: true, tone: 1800, pattern: w('A2+D3_p:8 F2+C3_mp:8 | G2+D3:8 F2+C3_f:8 | F2+Bb2_mp:8 A2+D3_pp:8') },
      { inst: 'cello', gain: 0.2, on: [2], pan: -0.15, swell: 0.7, slur: true, tone: 1200, pattern: w('A2+D3_p:14 .:2 | .:16 | .:4 A2+D3_pp:10 .:2') },
      { inst: 'viola', gain: 0.17, on: [0], pan: 0.15, swell: 0.8, tone: 1600, pattern: w('.:3 Bb3_p:5 .:8 | .:16 | F3_p:7 .:1 .:1 Bb3_pp:6 .:1') },
      { inst: 'viola', gain: 0.17, on: [1], pan: 0.15, swell: 0.6, slur: true, tone: 2000, pattern: w('.:16 | D3_mp:8 F3:8 | F3_mp:8 .:8') },
      { inst: 'viola', gain: 0.17, on: [2], pan: 0.15, swell: 0.8, tone: 1400, pattern: w('.:8 Bb3_p:7 .:1 | .:16 | .:16') },
      { inst: 'bass', gain: 0.28, on: [0], swell: 0.5, slur: true, pattern: w('D2_mp:16 | D2_mp:8 G1_mp:8 | A1_mp:8 D2_p:8') },
      { inst: 'bass', gain: 0.28, on: [1], swell: 0.5, slur: true, pattern: w('D2_p:8 Bb1_mp:8 | G1:8 F2:8 | Bb1_mp:8 D2_pp:8') },
      { inst: 'bass', gain: 0.28, on: [2], swell: 0.5, slur: true, pattern: w('D2_p:14 .:2 | .:2 D2_pp:13 .:1 | D2_p:15 .:1') },
      { inst: 'drum', gain: 0.61, on: [0, 2], pan: -0.6, send: 1, pattern: w('.:16 | .:16 | x_pp:16') },
    ],
  },

  // The Ember Downs: the Ashbinders burn their dead, and this is the walk there. A drum at the pace of people carrying
  // something heavy, a drone that does not change when the tune does, and men's voices on the first line only: once
  // alone, once with the bare fifth under them, once with the whole hill. Then the footsteps stop, and the pots are put down.
  downs: {
    bpm: 50,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.35,
    phrase: 16,
    room: 0.15,
    parts: [
      { inst: 'men', gain: 0.29, open: true, on: [0], pan: -0.1, send: 0.3, swell: 0.3, human: 0.05, pattern: w('.:8 A3_mp:2 D4:2 D4:2 C4_mp Bb3_mp | A3_mp:4 G3_p:2 E3_p:2 .:8 | D3+A3_mp:2 G3+D4:2 G3+D4:2 F3+C4_mp Eb3+Bb3_mp D3+A3_mp:4 C3+G3_mp:2 A2+E3_mp:2 | .:16') },
      { inst: 'men', gain: 0.26, open: true, on: [1], pan: -0.1, send: 0.4, swell: 0.35, human: 0.05, pattern: w('.:16 | F3+A3:2 F3+D4_f:2 F3+D4_f:2 F3+C4 D3+Bb3 C3+A3:4 C3+G3_mp:2 C3+E3_mp:2 | D3+A3_p:8 .:8 | .:16') },
      { inst: 'hum', gain: 0.27, on: [1], pan: 0.2, send: 0.5, swell: 0.5, slur: true, pattern: w('.:16 | A3+D4_mp:4 Bb3+D4:4 A3+F4:4 G3+E4_mp:4 | A3+D4_p:8 .:8 | .:16') },
      { inst: 'psaltery', gain: 0.52, open: true, on: [0], pan: 0.4, send: 0.5, swell: 0.5, pattern: w('.:16 | .:8 D4_p:6 .:2 | .:16 | A4_p:3 G4_p:3 E4_pp:8 .:2') },
      { inst: 'psaltery', gain: 0.91, on: [1], pan: 0.4, send: 0.5, swell: 0.4, slur: true, human: 0.04, pattern: w('A4_p:2 D5_mp:2 D5_mp:2 C5_p Bb4_p A4_p:4 G4_p:2 E4_pp:2 | .:16 | .:8 A4_p:4 G4_pp:4 | .:16') },
      { inst: 'psaltery', gain: 0.55, open: true, on: [2], pan: 0.4, send: 0.7, swell: 0.4, slur: true, human: 0.04, pattern: w('.:8 A4_p:2 D5_p:2 D5_p:2 C5_p Bb4_p | A4_p:4 G4_pp:3 .:9 | .:16 | .:16') },
      { inst: 'cello', gain: 0.23, on: [0, 1], pan: -0.3, swell: 0.15, slur: true, tone: 1100, attack: 0.9, pattern: w('D2+A2_mp:16') },
      { inst: 'cello', gain: 0.27, on: [2], pan: -0.3, swell: 0.4, slur: true, tone: 1000, attack: 1.2, pattern: w('D2+A2_p:16 | D2+A2_p:14 .:2 | .:4 D2+A2_pp:11 .:1 | D2+A2_p:16') },
      { inst: 'bass', gain: 0.49, on: [1], swell: 0.4, slur: true, pattern: w('.:16 | D2_mp:4 Bb1:4 F2:4 C2_mp:4 | D2_p:14 .:2 | .:16') },
      { inst: 'bass', gain: 0.42, on: [0], swell: 0.4, slur: true, pattern: w('.:16 | .:16 | D2_mp:16 | D2_p:12 .:4') },
      { inst: 'frame', gain: 0.52, on: [0, 1], pan: 0.05, send: 0.25, human: 0.03, pattern: w('x_p:2 x_ppp:2 x_p:3 x_ppp') },
      { inst: 'frame', gain: 0.52, on: [2], pan: 0.05, send: 0.35, human: 0.05, pattern: w('x_p:2 x_ppp:2 x_p:3 x_ppp x_p:2 x_ppp:2 x_pp:3 x_ppp | x_p:2 x_ppp:2 x_pp:4 x_pp:8 | .:16 | .:16') },
      { inst: 'drum', gain: 0.77, on: [2], send: 0.5, pattern: w('.:16 | .:16 | x_p:16 | .:16') },
    ],
  },

  // Saltmere: white noon on the pans. The organ holds a close chord the way heat is held, a tremolo sits at the edge of
  // hearing, and the second line is drawn on wet glass and stops where it always stops. Once in a while there is one low
  // wooden note, and nothing on the pans that could have made it.
  saltmere: {
    bpm: 44,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.3,
    phrase: 16,
    room: 0.1,
    parts: [
      { inst: 'glass', gain: 0.5, open: true, on: [0], pan: 0.2, send: 0.4, swell: 0.4, slur: true, human: 0.05, pattern: w('.:8 F5_mp:2 A5_mp:2 Bb5_mp:2 D6_mp:2 | C6_mp:2 Bb5_p A5_p C#6_p:7 .:5 | .:16') },
      { inst: 'glass', gain: 0.56, on: [1], pan: 0.2, send: 0.4, swell: 0.4, slur: true, human: 0.05, pattern: w('F4_mp:4 A4_mp:4 Bb4:4 D5:4 | C5:4 Bb4_mp:2 A4_mp:2 C#5:8 | .:16') },
      { inst: 'glass', gain: 0.47, open: true, on: [2], pan: 0.45, send: 0.7, swell: 0.4, pattern: w('.:16 | F5_p:2 A5_p:5 .:9 | .:2 C#6_p:7 .:7') },
      { inst: 'organ', gain: 0.28, on: [0], pan: -0.1, swell: 0.8, attack: 2.2, release: 2.5, tone: 1800, pattern: w('D4+E4+A4_p:14 .:2 | C#4+D4+A4_p:14 .:2 | D4+E4+A4_pp:14 .:2') },
      { inst: 'organ', gain: 0.28, on: [1], pan: -0.1, swell: 0.4, attack: 1.2, slur: true, tone: 2200, pattern: w('Bb3+D4_p:8 Bb3+D4+G4_mp:8 | A3+C4+F4_mp:8 A3+E4_mp:8 | C#4+D4+A4_pp:14 .:2') },
      { inst: 'organ', gain: 0.28, on: [2], pan: -0.1, swell: 0.8, attack: 3, release: 3, tone: 1500, pattern: w('.:16 | .:2 D4+E4_p:12 .:2 | .:16') },
      { inst: 'tremhigh', gain: 0.2, open: true, on: [0], pan: -0.45, send: 0.3, attack: 3, release: 3, swell: 0.5, pattern: w('.:4 A5_p:12 | .:4 A5_p:12 | Bb5_p:12 .:4') },
      { inst: 'tremhigh', gain: 0.2, open: true, on: [2], pan: -0.45, send: 0.3, attack: 3, release: 3, swell: 0.7, pattern: w('A5_p:15 .:1 | .:2 Bb5_p:12 .:2 | .:2 A5_p:12 .:2') },
      { inst: 'pedal', gain: 0.26, on: [0], attack: 2, swell: 0.3, pattern: w('.:16 | A1_p:15 .:1 | D2_p:14 .:2') },
      { inst: 'pedal', gain: 0.3, on: [1], attack: 0.8, slur: true, swell: 0.3, pattern: w('Bb1_p:8 G1_mp:8 | F2_mp:8 A1_mp:8 | .:16') },
      { inst: 'pedal', gain: 0.3, on: [2], attack: 2.4, swell: 0.5, pattern: w('D2_p:14 .:2 | .:16 | A1_p:14 .:2') },
      { inst: 'viola', gain: 0.28, on: [1], pan: -0.3, swell: 0.6, slur: true, tone: 2200, pattern: w('F3_p:8 G3_mp:8 | F3:8 E3_mp:8 | D3_pp:10 .:6') },
      { inst: 'marimba', gain: 0.47, on: [0], pan: -0.2, send: 0.6, release: 4, pattern: w('D2:16 | .:16 | .:8 A2_p:8') },
      { inst: 'marimba', gain: 0.47, on: [1], pan: -0.2, send: 0.6, release: 4, pattern: w('.:16 | .:16 | D2:16') },
      { inst: 'marimba', gain: 0.47, on: [2], pan: -0.2, send: 0.6, release: 4, pattern: w('.:16 | .:12 D2_mp:4 | .:12 A2_p:4') },
    ],
  },

  // The Glass Orchard: the first line on the rims of glasses, every fourth of it pulled out to a tritone, and a harp that
  // plays it too, a moment late, as if from the other side of a pane. The third time it is put right, in the major, and it
  // is the loveliest thing in the country until the bass goes out from under it. The last time there is only the lateness.
  orchard: {
    bpm: 54,
    steps: 4,
    loop: true,
    passes: 4,
    sway: 0.4,
    phrase: 64,
    room: 0.4,
    parts: [
      { inst: 'glass', gain: 0.4, open: true, on: [0, 1], pan: -0.15, send: 0.3, swell: 0.4, slur: true, pattern: w('A4_mp:8 G#4_mp:8 D5:16 A4_mp:16 G#4_p:8 E4_p:8 | .:32 G#4_mp:8 D4_p:16 .:8 | .:64') },
      { inst: 'glass', gain: 0.44, open: true, on: [2], pan: -0.15, send: 0.3, swell: 0.4, slur: true, pattern: w('A4_mp:8 D5:8 D5:8 C#5_mp:4 B4_mp:4 A4:32 | G#4_mp:8 E4_mp:16 .:8 .:32 | .:64') },
      { inst: 'harp', gain: 0.87, on: [0, 1], pan: 0.45, send: 0.5, human: 0.01, pattern: w('.:1 A5_mp:8 G#5_p:8 D6_mp:16 A5_mp:16 G#5_p:8 E5_p:7 | .:33 G#5_p:8 D5_pp:23 | .:64') },
      { inst: 'harp', gain: 1.04, on: [2], pan: 0.45, send: 0.4, human: 0.01, pattern: w('.:1 A5_mp:8 D6_mp:8 D6_mp:8 C#6_p:4 B5_p:4 A5_mp:31 | .:1 G#5_p:8 E5_p:55 | .:64') },
      { inst: 'harp', gain: 0.78, on: [3], pan: 0.45, send: 0.8, human: 0.01, pattern: w('.:1 A5_p:8 G#5_pp:8 D6_p:16 A5_p:16 G#5_pp:8 E5_pp:7 | .:33 G#5_pp:8 D5_pp:23 | .:64') },
      { inst: 'vibes', gain: 0.18, on: [0, 1], pan: 0.1, send: 0.3, swell: 0.7, attack: 1.4, pattern: w('G#3+C#4_mp:30 .:2 A3+E4_mp:30 .:2 | G#3+C#4_mp:30 .:2 A3+E4_p:30 .:2 | G#3+D4_p:32 .:32') },
      { inst: 'vibes', gain: 0.15, on: [2], pan: 0.1, send: 0.3, swell: 0.5, attack: 1, slur: true, pattern: w('A3+D4+F#4_mp:16 B3+D4+G4_mp:16 A3+D4+F#4:32 | B3+E4_mp:32 G#3+C#4_p:30 .:2 | A3+E4_pp:32 .:32') },
      { inst: 'vibes', gain: 0.21, on: [3], pan: 0.1, send: 0.5, swell: 0.8, attack: 2, pattern: w('.:64 | .:32 G#3+C#4_pp:30 .:2 | .:64') },
      { inst: 'cello', gain: 0.53, on: [0, 1], pan: -0.3, swell: 0.6, slur: true, tone: 1400, pattern: w('D3_mp:32 Bb2_mp:32 | D3_mp:32 Bb2_mp:32 | D3_p:40 D3_pp:22 .:2') },
      { inst: 'cello', gain: 0.53, on: [2], pan: -0.3, swell: 0.5, slur: true, tone: 1700, pattern: w('D3:16 G2:16 D3_mp:16 G#2_mp:16 | G#2_p:32 Bb2_p:32 | D3_p:32 G#2_pp:30 .:2') },
      { inst: 'cello', gain: 0.53, on: [3], pan: -0.3, swell: 0.7, attack: 2, tone: 900, pattern: w('.:64 | .:16 Bb2_pp:46 .:2 | D3_p:60 .:4') },
      { inst: 'voice', gain: 0.21, open: true, on: [1], pan: 0.3, send: 1, tone: 1800, swell: 0.6, pattern: w('.:64 | .:16 A4_p:20 G#4_p:24 .:4 | .:16 A4_pp:24 .:24') },
      { inst: 'bass', gain: 0.42, on: [2], swell: 0.4, slur: true, pattern: w('D2_mp:16 G1_mp:16 D2_p:16 G#1_p:16 | G#1_pp:24 .:40 | .:64') },
    ],
  },

  // Quire, the Registry City: everything counted. One, then one two, then one two three, in plucked strings and wood, and
  // the choir sings the first line in even notes because an even note is easier to enter. A viola tries to say it the way
  // a person would. The counting stops, for two breaths, and listens; then it goes on from the next number.
  quire: {
    bpm: 84,
    steps: 2,
    loop: true,
    passes: 4,
    parts: [
      { inst: 'pizz', gain: 0.61, on: [0], pan: -0.3, human: 0, release: 0.5, pattern: w('D3_mp:8 D3_mp F3_p:7 D3_mp F3_p A3_p:6 D3_mp F3_p A3_p C4_p:5 | D3_mp F3_p A3_p C4_p D4_p:4 D3_mp F3_p A3_p C4_p D4_p F4_p:3 D3_mp F3_p A3_p C4_p D4_p F4_p A4_p:2 D3_mp F3_p A3_p C4_p D4_p F4_p A4_p A4_mp | D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2 | D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2') },
      { inst: 'pizz', gain: 0.52, on: [1], pan: -0.3, human: 0, release: 0.5, pattern: w('D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2') },
      { inst: 'pizz', gain: 0.52, on: [2], pan: -0.3, human: 0, release: 0.5, pattern: w('D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2 | D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 .:16 | .:32 | C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2') },
      { inst: 'pizz', gain: 0.57, on: [3], pan: -0.3, human: 0, release: 0.5, pattern: w('D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2 | D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 D4_mp:2 F4_p:2 A4_mp:2 F4_p:2 C#4_mp:2 E4_p:2 A4_mp:2 E4_p:2 C#4_mp:2 E4_p:2 G4_mp:2 E4_p:2 | D3_mp F3_p A3_p C4_p D4_p F4_p A4_p:2 D3_mp F3_p A3_p C4_p D4_p F4_p:3 D3_mp F3_p A3_p C4_p D4_p:4 D3_mp F3_p A3_p C4_p:5 | D3_mp F3_p A3_p:6 D3_mp F3_p:7 D3_mp:8 .:8') },
      { inst: 'marimba', gain: 0.61, on: [0, 1, 3], pan: 0.35, human: 0, release: 0.6, pattern: w('D3_mp:8') },
      { inst: 'marimba', gain: 0.61, on: [2], pan: 0.35, human: 0, release: 0.6, pattern: w('D3_mp:8 D3_mp:8 D3_mp:8 D3_mp:8 | D3_mp:8 D3_mp:8 .:16 | .:32 | D3_mp:8 D3_mp:8 D3_mp:8 D3_mp:8') },
      { inst: 'choir', gain: 0.561, open: true, on: [1], human: 0, swell: 0, attack: 0.09, release: 0.12, tone: 2600, pattern: w('.:32 | A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 | .:32 | A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2') },
      { inst: 'choir', gain: 0.594, open: true, on: [3], human: 0, swell: 0, attack: 0.09, release: 0.12, tone: 2600, pattern: w('A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 | A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 | .:32 | .:32') },
      { inst: 'piano', gain: 0.51, on: [1, 3], pan: 0.15, human: 0, release: 0.08, pattern: w('D2+D3_mp:1 .:3 A3_p:1 .:3 D3_mp:1 .:3 A3_p:1 .:3 A2_mp:1 .:3 A3_p:1 .:3 A2_mp:1 .:3 G3_p:1 .:3') },
      { inst: 'viola', gain: 0.57, on: [1], pan: 0.05, send: 0.3, swell: 0.6, slur: true, human: 0.06, release: 0.06, pattern: w('.:64 | .:6 A3_p:7 D4_mp:9 D4_p:3 .:7 | .:32') },
      { inst: 'viola', gain: 0.64, on: [2], pan: 0.05, send: 0.5, swell: 0.6, slur: true, human: 0.06, release: 0.06, pattern: w('.:32 | .:6 A3_mp:7 D4:3 D4:7 C4_mp:4 Bb3_mp:5 | A3:14 Bb3_mp:3 D4:9 C4_mp:6 | .:32') },
      { inst: 'cello', gain: 0.31, on: [2], pan: -0.1, swell: 0.6, slur: true, tone: 1600, pattern: w('.:32 | .:16 Bb2+F3_p:16 | F2+C3_mp:16 G2+D3_mp:16 | .:32') },
      { inst: 'bass', gain: 0.26, on: [1, 3], human: 0, swell: 0, release: 0.15, pattern: w('D2_mp:7 .:1 D2_mp:7 .:1 A1_mp:7 .:1 A1_mp:7 .:1') },
    ],
  },

  // The Bellwold: the first line tolled so slowly that each bell is struck into the last one, and the drums a step behind,
  // like the weight of the bell arriving. A few people hum with their mouths shut, holding their breath. The second time
  // every bell in the county is rung. The third time, one.
  bellwold: {
    bpm: 40,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.3,
    phrase: 16,
    room: 0.35,
    parts: [
      { inst: 'tubular', gain: 0.5, open: true, on: [0], pan: -0.1, send: 0.3, release: 9, tone: 2600, human: 0.03, pattern: w('A3:4 D4:4 D4_mp:4 C4_mp:2 Bb3_mp:2 | A3:8 G3_mp:4 E3:4 | .:16') },
      { inst: 'tubular', gain: 0.58, open: true, on: [1], pan: -0.1, send: 0.3, release: 9, tone: 3400, human: 0.03, pattern: w('A3:4 D4_f:4 D4_f:4 C4:2 Bb3:2 | A3_f:8 G3:4 E3:4 | .:16') },
      { inst: 'tubular', gain: 0.52, on: [2], pan: -0.1, send: 0.5, release: 9, tone: 1800, pattern: w('A3_mp:8 .:8 | D4_mp:8 .:8 | .:4 A3_p:12') },
      { inst: 'handbell', gain: 0.508, on: [1], pan: 0.5, send: 0.6, release: 6, tone: 4000, human: 0.05, pattern: w('.:2 A4_mp:4 D5:4 D5:4 C5_mp:2 | Bb4_mp:2 A4:8 G4_mp:4 E4_mp:4 .:14') },
      { inst: 'timpani', gain: 0.75, on: [0], pan: 0.15, send: 0.5, release: 3, pattern: w('.:2 D2_p:8 A2_pp:6 | .:2 A2_p:8 A2_pp:6 | .:2 D2_pp:14') },
      { inst: 'timpani', gain: 0.63, on: [1], pan: 0.15, send: 0.5, release: 3, pattern: w('.:2 D2_mp:4 D2_p:4 D2_mp:4 D2_p:2 | .:2 F2_mp:8 C2_mp:6 | .:2 A2_p:14') },
      { inst: 'timpani', gain: 0.75, on: [2], pan: 0.15, send: 0.6, release: 3, pattern: w('.:2 D2_p:8 D2_pp:6 | .:2 D2_p:8 D2_pp:6 | .:6 D2_p:10') },
      { inst: 'hum', gain: 0.19, on: [0], swell: 0.6, attack: 1.4, pattern: w('.:4 D3+F3_mp:11 .:1 | C#3+E3_mp:14 .:2 | D3+F3_p:11 .:5') },
      { inst: 'hum', gain: 0.17, on: [1], swell: 0.5, attack: 0.8, slur: true, pattern: w('D3+F3+A3_mp:8 D3+F3+Bb3:8 | C3+F3+A3:8 C3+E3+G3_mp:8 | C#3+E3_mp:13 .:3') },
      { inst: 'pedal', gain: 0.33, on: [0], swell: 0.3, attack: 1.4, pattern: w('.:16 | A1_p:15 .:1 | D2_p:14 .:2') },
      { inst: 'pedal', gain: 0.4, on: [1], swell: 0.3, attack: 0.8, slur: true, pattern: w('D2_mp:8 Bb1_mp:8 | F2_mp:8 C2_mp:8 | A1_p:13 .:3') },
      { inst: 'pedal', gain: 0.33, on: [2], swell: 0.5, attack: 2.4, pattern: w('.:4 D2_p:11 .:1 | .:4 D2_pp:11 .:1 | .:8 D2_pp:7 .:1') },
      { inst: 'gong', gain: 0.54, on: [1], pan: -0.3, send: 0.5, pattern: w('x_pp:16 | .:16 | x_ppp:16') },
    ],
  },

  // An Old Place at night: wind in a ruin, written as low strings shaking on the wrong notes, and a gong stroked and not
  // struck. Very far off a child is singing the old releasing song, which is the hymn backwards, with no idea that anything
  // has happened. The second time the place remembers how it went, and harmonises her.
  oldplace: {
    bpm: 42,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.5,
    phrase: 16,
    room: 0.8,
    parts: [
      { inst: 'child', gain: 0.26, open: true, on: [0], pan: 0.4, send: 1, tone: 2000, swell: 0.4, slur: true, human: 0.06, pattern: w(`.:16`) + ' ' + backwardsOf(HYMN[0]).replace(/([A-G]b?\d)/g, '$1_mp') + ' ' + w('.:16') },
      { inst: 'child', gain: 0.35, on: [1], pan: 0.25, send: 0.8, tone: 2600, swell: 0.4, slur: true, human: 0.06, pattern: w('E4_mp:4 G4_mp:4 A4_mp:8 | Bb4_mp:2 C5_mp:2 D5:4 D5_mp:4 A4_p:4 | .:16') },
      { inst: 'child', gain: 0.24, open: true, on: [2], pan: 0.6, send: 1.2, tone: 1700, swell: 0.4, slur: true, pattern: w('.:16 | .:4 E4_p:2 G4_p:2 A4_p:5 .:3 | .:16') },
      { inst: 'tremlow', gain: 0.24, on: [0], pan: -0.2, attack: 2.5, release: 3, swell: 0.7, tone: 1100, pattern: w('D2+A2+Eb3_mp:15 .:1 | C#2+G#2+D3_mp:15 .:1 | D2+A2+Eb3_p:13 .:3') },
      { inst: 'tremlow', gain: 0.24, on: [1], pan: -0.2, attack: 3, release: 3, swell: 0.7, tone: 1000, pattern: w('.:16 | .:16 | C#2+G#2+D3_mp:14 .:2') },
      { inst: 'tremlow', gain: 0.24, on: [2], pan: -0.2, attack: 3, release: 4, swell: 0.8, tone: 900, pattern: w('D2+Eb3_p:15 .:1 | .:16 | .:4 D2+A2+Eb3_p:10 .:2') },
      { inst: 'hum', gain: 0.16, on: [1], swell: 0.5, attack: 1, slur: true, send: 0.4, pattern: w('C3+G3_p:8 C3+F3+A3_mp:8 | D3+F3+Bb3_mp:8 D3+G3+Bb3_mp:4 D3+A3_p:5 .:15') },
      { inst: 'bass', gain: 0.35, on: [1], swell: 0.5, slur: true, pattern: w('C2_p:8 F2_mp:8 | Bb1_mp:8 G1_mp:4 D2_p:5 .:15') },
      { inst: 'bass', gain: 0.35, on: [2], swell: 0.8, attack: 2.5, release: 3, pattern: w('.:16 | .:2 D2_pp:12 .:2 | .:16') },
      { inst: 'harp', gain: 0.45, on: [0, 2], pan: -0.4, send: 0.8, tone: 1600, pattern: w('D3_mp:16 | .:16 | .:8 Eb3_mp:8') },
      { inst: 'gong', gain: 0.72, on: [0, 2], pan: 0.1, send: 0.6, pattern: w('.:6 x_ppp:10 | .:16 | x_pp:16') },
    ],
  },

  // The Still: the first line turned into a major key on a music box, every note the same length, over one chord that
  // never moves, and it never goes on to the second line. Nothing is wrong with it, which is what is wrong. Once every
  // few minutes there is a low note under it, and nobody in the Still has ever mentioned that.
  still: {
    bpm: 62,
    steps: 1,
    loop: true,
    passes: 6,
    room: 0.1,
    parts: [
      { inst: 'musicbox', gain: 0.87, open: true, on: [0, 3], pan: 0.1, human: 0, release: 2.4, pattern: 'A4 . D5 . | D5 . C#5 B4 | A4 . . . | G4 . E4 . | . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'musicbox', gain: 0.87, on: [1, 4], pan: 0.1, human: 0, release: 2.4, pattern: 'A4 . D5 . | D5 . C#5 B4 | A4 . . . | G4 . E4 . | . . . . | . . . . | . . . . | . . . . |' },
      { inst: 'vibes', gain: 0.26, on: [0, 1, 3, 4], pan: -0.3, send: 0.3, human: 0, pattern: w('.:28 F#4_mp:4') },
      { inst: 'glass', gain: 0.2, on: [1, 4], pan: -0.25, send: 0.3, swell: 0.4, human: 0, pattern: w('.:16 A4_mp:8 F#4_mp:7 .:1') },
      { inst: 'organ', gain: 0.22, pan: -0.05, human: 0, attack: 1.5, release: 1.6, slur: true, tone: 1500, pattern: w('D3+F#3+A3_mp:32') },
      { inst: 'harp', gain: 0.56, on: [3], pan: 0.3, human: 0, pattern: w('D3_mp:2 A3_mp:2 F#4_mp:4 D3_mp:2 A3_mp:2 F#4_mp:4 D3_mp:2 A3_mp:2 F#4_mp:4 D3_mp:2 A3_mp:2 F#4_mp:4') },
      { inst: 'pedal', gain: 0.36, on: [4], attack: 2.5, release: 3, swell: 0.6, pattern: w('.:16 Bb1:13 .:3') },
    ],
  },

  // The Letting, a thousand years ago: the releasing song sung the right way, which is the hymn backwards, by people who
  // were not afraid of it. One voice and a harp; then the whole room; then nobody but the harp, remembering; then everyone.
  // It goes up at the end like a door opening. The one warm thing there is.
  letting: {
    bpm: 58,
    steps: 2,
    loop: true,
    passes: 4,
    sway: 0.6,
    phrase: 32,
    room: 0.35,
    parts: [
      { inst: 'voice', gain: 0.35, on: [0], pan: -0.05, send: 0.3, swell: 0.35, slur: true, human: 0.04, pattern: w('.:16 C#5_mp:8 A4_mp:2 Bb4_mp:2 C5_mp:4 | D5:4 Bb4_mp:4 A4_mp:4 F4_mp:4 E4_p:4 G4_mp:4 A4_mp:8 | Bb4_mp:2 C5_mp:2 D5:4 D5:4 A4_mp:4 D5:14 .:2') },
      { inst: 'voice', gain: 0.35, on: [1, 3], pan: -0.05, send: 0.3, swell: 0.35, slur: true, human: 0.04, pattern: w('.:16 C#5:8 A4_mp:2 Bb4_mp:2 C5:4 | D5:4 Bb4:4 A4:4 F4_mp:4 E4_mp:4 G4:4 A4:8 | Bb4:2 C5:2 D5_f:4 D5_f:4 A4:4 D5_f:14 .:2') },
      { inst: 'harp', gain: 0.28, on: [0], pan: 0.25, send: 0.2, human: 0.03, pattern: w('D3_mp:2 A3_p:2 D4_p:4 D3_p:2 A3_p:6 A2_mp:2 E3_p:2 A3_p:4 F3_mp:2 C4_p:6 | Bb2_mp:2 F3_p:2 Bb3_p:4 D3_mp:2 A3_p:6 C3_mp:2 G3_p:2 C4_p:4 F3_mp:2 C4_p:2 F4_p:4 | Bb2_mp:2 F3_p:2 D4_p:4 G2_mp:2 D3_p:2 Bb3_p:4 D3_mp A3_p D4_p F#4_mp A4_mp D5_mp F#5_mp:10') },
      { inst: 'harp', gain: 0.28, on: [1, 3], pan: 0.25, send: 0.2, human: 0.02, pattern: w('D3_mp A3_p D4_p A4_p D4_p A3_p D4_p A3_p D3_p A3_p D4_p A4_p D4_p A3_p F3_p D3_p A2_mp E3_p A3_p C#4_p E4_p C#4_p A3_p E3_p F2_mp C3_p A3_p C4_p F4_p C4_p A3_p C3_p | Bb2_mp F3_p Bb3_p D4_p F4_p D4_p Bb3_p F3_p D3_mp A3_p D4_p F4_p A4_p F4_p D4_p A3_p C3_mp G3_p C4_p E4_p G4_p E4_p C4_p G3_p F2_mp C3_p A3_p C4_p F4_p A4_p F4_p C4_p | Bb2_mp F3_p Bb3_p D4_p F4_mp D4_p Bb3_p F3_p G2_mp D3_p G3_p Bb3_p D4_mp Bb3_p G3_p D3_p D3 A3_mp D4_mp F#4_mp A4 D5 F#5 A5 D6_mp:8') },
      { inst: 'harp', gain: 0.3, on: [2], pan: 0.15, send: 0.3, human: 0.05, pattern: w('.:6 D3_pp:4 A3_pp:6 C#5_mp:8 A4_p:2 Bb4_p:2 C5_mp:4 | D5_mp:4 Bb4_p:4 A4_p:4 F4_p:4 E4_p:4 G4_p:4 A4_p:8 | Bb4_p:2 C5_p:2 D5_mp:4 D5_p:4 A4_p:4 D3_p:4 F#4_p:12') },
      { inst: 'organ', gain: 0.06, on: [0], swell: 0.4, attack: 1, slur: true, tone: 2000, pattern: w('.:32 | .:16 E3+G3+C4_p:8 F3+A3+C4_p:8 | F3+Bb3+D4_mp:8 G3+Bb3+D4_mp:8 F#3+A3+D4:14 .:2') },
      { inst: 'organ', gain: 0.067, on: [1, 3], swell: 0.3, attack: 0.5, slur: true, tone: 2600, pattern: w('D3+A3_p:16 E3+A3+C#4_mp:8 F3+A3+C4_mp:8 | F3+Bb3+D4_mp:8 F3+A3+D4_mp:8 E3+G3+C4_mp:8 F3+A3+C4_mp:8 | F3+Bb3+D4:8 G3+Bb3+D4:8 F#3+A3+D4:14 .:2') },
      { inst: 'organ', gain: 0.06, on: [2], swell: 0.4, attack: 1, tone: 1600, pattern: w('.:32 | .:32 | .:16 F#3+A3+D4_p:14 .:2') },
      { inst: 'choir', gain: 0.12, on: [1, 3], pan: 0.1, send: 0.3, swell: 0.5, attack: 0.6, slur: true, pattern: w('.:32 | .:16 G4_p:8 A4+C5_mp:8 | F4+Bb4_mp:8 G4+Bb4:8 F#4+A4:14 .:2') },
      { inst: 'pedal', gain: 0.15, on: [1, 3], swell: 0.2, attack: 0.5, slur: true, pattern: w('D2_p:16 A1_mp:8 F2_mp:8 | Bb1_mp:8 D2_mp:8 C2_mp:8 F2_mp:8 | Bb1:8 G1:8 D2:14 .:2') },
      { inst: 'pedal', gain: 0.14, on: [0], swell: 0.2, attack: 0.8, slur: true, pattern: w('.:32 | .:32 | Bb1_p:8 G1_p:8 D2_mp:14 .:2') },
    ],
  },

  // Hesk at twelve, in the ring: a bowed psaltery on the wind, and a thin voice that knows the tune and will not sing the
  // last of it. The missing note is there every time, two octaves down in the harp, like a lid going back on.
  scattering: {
    bpm: 50,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.5,
    phrase: 16,
    room: 0.3,
    parts: [
      { inst: 'psaltery', gain: 0.53, on: [0], pan: 0.25, send: 0.5, swell: 0.4, slur: true, human: 0.05, pattern: w('A4_mp:2 D5:2 D5_mp:2 C5_p Bb4_p A4_mp:4 G4_p:2 .:2 | .:16 | .:16') },
      { inst: 'psaltery', gain: 0.44, on: [1], pan: 0.25, send: 0.5, swell: 0.5, slur: true, human: 0.05, pattern: w('.:8 D4_p:2 F4_mp:2 F4_mp:4 | C5_mp:4 Bb4_p:2 G4_p:2 .:8 | .:16') },
      { inst: 'child', gain: 0.49, on: [0], pan: -0.2, send: 0.5, swell: 0.4, slur: true, human: 0.06, pattern: w('.:16 | .:4 A4_mp:2 D5:2 D5_mp:3 .:5 | .:16') },
      { inst: 'child', gain: 0.56, on: [1], pan: -0.2, send: 0.4, swell: 0.4, slur: true, human: 0.06, pattern: w('.:8 A4_mp:2 D5:2 D5:2 C5_mp Bb4_mp | A4:4 G4_mp:2 .:10 | .:16') },
      { inst: 'child', gain: 0.45, on: [2], pan: -0.3, send: 0.7, swell: 0.4, slur: true, human: 0.06, pattern: w('.:16 | .:1 A4_p:3 D5_p:7 .:5 | .:16') },
      { inst: 'harp', gain: 0.64, on: [0], pan: 0.1, send: 0.4, tone: 1800, release: 5, pattern: w('.:14 E3_mp:2 | .:16 | .:16') },
      { inst: 'harp', gain: 0.64, on: [1], pan: 0.1, send: 0.4, tone: 1800, release: 5, pattern: w('.:16 | .:6 E3:10 | .:16') },
      { inst: 'harp', gain: 0.64, on: [2], pan: 0.1, send: 0.6, tone: 1600, release: 5, pattern: w('.:16 | .:16 | E3_mp:16') },
      { inst: 'cello', gain: 0.25, on: [0], pan: -0.15, swell: 0.4, slur: true, attack: 1, tone: 1300, pattern: w('D2+A2_mp:16 | D2+A2_mp:12 C2+G2_mp:4 | C2+G2_p:6 D2+A2_p:8 .:2') },
      { inst: 'cello', gain: 0.25, on: [1], pan: -0.15, swell: 0.5, slur: true, attack: 0.7, tone: 1700, pattern: w('D2+A2_mp:12 Bb2+F3:4 | F2+C3:4 C2+G2_mp:8 .:4 | D2+A2_pp:14 .:2') },
      { inst: 'cello', gain: 0.25, on: [2], pan: -0.15, swell: 0.5, attack: 1.4, tone: 1100, pattern: w('D2+A2_p:14 .:2 | .:16 | .:2 D2+A2_pp:12 .:2') },
      { inst: 'viola', gain: 0.24, on: [1], pan: 0.1, swell: 0.5, slur: true, tone: 2000, pattern: w('.:8 F3_mp:4 D3_mp:4 | A3:4 G3_mp:8 .:4 | .:16') },
      { inst: 'bass', gain: 0.25, on: [1], swell: 0.4, slur: true, pattern: w('.:8 D2_mp:4 Bb1:4 | F2:4 C2_mp:7 .:5 | .:16') },
      { inst: 'swell', gain: 0.77, on: [0, 1], pan: 0.3, send: 0.5, pattern: w('.:16 | .:12 x_pp:4 | .:16') },
      { inst: 'drum', gain: 0.96, on: [2], send: 0.4, pattern: w('.:16 | .:16 | x_pp:16') },
    ],
  },

  // The river's mouth: the Drowned Choir, a cathedral with the sea in it. The chords of the Reading come up through the
  // water with all their consonants gone. The second time one voice is above the surface, and quite clear, and the organ
  // is under her. Then the chords go down by half steps, the way they went the night the names were taken.
  mouth: {
    bpm: 42,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.45,
    phrase: 16,
    room: 0.9,
    parts: [
      { inst: 'choir', gain: 0.15, on: [0], pan: 0.1, send: 0.9, tone: 650, swell: 0.6, attack: 1.2, slur: true, pattern: w('A3+D4+F4:4 Bb3+D4+F4:4 A3+C4+F4:4 G3+C4+E4_mp:4 | A3+D4+F4:4 Bb3+D4+G4:4 A3+C#4+E4:7 .:1 | .:16') },
      { inst: 'choir', gain: 0.11, on: [1], pan: 0.1, send: 0.9, tone: 800, swell: 0.6, attack: 1.2, slur: true, pattern: w('.:16 | A3+D4_mp:4 Bb3+D4_mp:4 A3+C4_mp:4 A3+C#4_mp:5 .:15') },
      { inst: 'choir', gain: 0.14, on: [2], pan: 0.1, send: 1, tone: 520, swell: 0.6, attack: 1.6, slur: true, pattern: w('D4+F4+A4:8 C#4+F4+A4_mp:8 | C4+E4+A4_mp:8 B3+D4+G#4_p:7 .:1 | .:16') },
      { inst: 'men', gain: 0.14, on: [0], pan: -0.15, send: 0.7, tone: 500, swell: 0.5, attack: 1.2, slur: true, pattern: w('D3+A3_mp:4 F3_mp:4 F3+C4_mp:4 E3_mp:4 | D3+A3_mp:4 D3+G3_mp:4 A2+E3_mp:7 .:1 | .:16') },
      { inst: 'voice', gain: 0.38, on: [1], pan: -0.05, send: 0.45, swell: 0.4, slur: true, human: 0.05, pattern: w('A4_mp:2 D5:2 D5:2 C5_mp Bb4_mp A4:4 G4_mp:2 E4_mp:2 | F4_mp:2 A4:2 Bb4:2 D5_f:2 C5:2 Bb4_mp A4_mp C#5:6 .:14') },
      { inst: 'organ', gain: 0.14, on: [1], pan: 0.05, swell: 0.3, attack: 0.8, slur: true, tone: 1700, pattern: w('F3+A3_p:3 F3+Bb3_p:5 F3+C4_mp:4 G3+C4_mp:4 | F3+A3_mp:4 G3+Bb3:4 F3+A3:4 E3+A3_mp:6 .:14') },
      { inst: 'pedal', gain: 0.2, on: [0], swell: 0.3, attack: 1.2, slur: true, pattern: w('D2_mp:4 Bb1_mp:4 F2_mp:4 C2_mp:4 | D2_mp:4 G1_mp:4 A1_mp:8 | D2_p:13 .:3') },
      { inst: 'pedal', gain: 0.2, on: [1], swell: 0.3, attack: 0.8, slur: true, pattern: w('D2_mp:3 Bb1_mp:5 F2_mp:4 C2_mp:4 | D2_mp:4 G1:4 F2_mp:4 A1_mp:7 .:6 D2_pp:7') },
      { inst: 'pedal', gain: 0.2, on: [2], swell: 0.4, attack: 1.6, pattern: w('D2_mp:16 | D2_p:14 .:2 | .:7 D2_pp:9') },
      { inst: 'tubular', gain: 0.76, on: [0, 2], pan: -0.45, send: 0.9, tone: 700, release: 9, pattern: w('.:16 | .:16 | .:4 D4_mp:12') },
      { inst: 'tubular', gain: 0.76, on: [1], pan: -0.45, send: 0.9, tone: 600, release: 9, pattern: w('.:16 | .:16 | .:6 D4_mp:10') },
      { inst: 'gong', gain: 0.61, on: [2], pan: 0.2, send: 0.7, pattern: w('.:16 | .:16 | x_ppp:16') },
    ],
  },

  // The Unwritten Sea, from a small boat. The water has the hymn, but only the way water has things: a note comes up here,
  // and the next one over there, a long time after, and nothing between them but swell. The second time a cello plays the
  // rest of it, close to, like somebody in the boat. Nothing answers.
  sea: {
    bpm: 36,
    steps: 1,
    loop: true,
    passes: 3,
    sway: 0.35,
    phrase: 16,
    room: 1,
    parts: [
      { inst: 'bass', gain: 0.37, on: [0], swell: 1, slur: true, attack: 2.4, release: 2.4, pattern: w('D2_mp:7 .:1 D2_mp:7 .:1 | D2_mp:7 .:1 A1_mp:7 .:1 | D2_mp:7 .:1 D2_p:7 .:1') },
      { inst: 'bass', gain: 0.37, on: [1], swell: 0.8, slur: true, attack: 1.6, release: 2, pattern: w('D2_mp:8 G1:8 | F2:8 A1_mp:8 | D2_p:7 .:1 D2_p:7 .:1') },
      { inst: 'bass', gain: 0.37, on: [2], swell: 1, attack: 2.6, release: 2.6, pattern: w('D2_p:7 .:4 D2_pp:5 | .:3 D2_p:7 .:6 | D2_pp:7 .:2 D2_p:7') },
      { inst: 'cello', gain: 0.16, on: [0], pan: 0.25, swell: 1, attack: 2.4, release: 2.4, tone: 900, pattern: w('.:4 A2+D3_mp:7 .:5 | .:4 A2+D3_mp:7 .:5 | .:4 A2+E3_p:7 .:5') },
      { inst: 'flute', gain: 0.24, on: [0], pan: -0.6, send: 1, tone: 2200, swell: 0.6, attack: 0.5, pattern: w('A4_mp:3 .:13 | .:16 | G4_p:3 .:13') },
      { inst: 'violin', gain: 0.23, on: [0], pan: 0.55, send: 1, tone: 2200, swell: 0.7, attack: 0.9, pattern: w('.:4 D5_mp:3 .:9 | .:16 | .:16') },
      { inst: 'glass', gain: 0.26, on: [0], pan: -0.2, send: 0.8, swell: 0.6, attack: 0.9, pattern: w('.:8 D5_mp:4 .:4 | .:16 | .:16') },
      { inst: 'clarinet', gain: 0.3, on: [0], pan: 0.7, send: 1, tone: 1900, swell: 0.6, attack: 0.5, pattern: w('.:12 C5_p:2 .:2 | .:16 | .:16') },
      { inst: 'viola', gain: 0.28, on: [0], pan: -0.7, send: 1, tone: 1900, swell: 0.6, attack: 0.7, pattern: w('.:14 Bb4_p:2 | .:16 | .:16') },
      { inst: 'voice', gain: 0.19, open: true, on: [0], pan: 0.3, send: 1.1, tone: 1700, swell: 0.6, attack: 0.9, pattern: w('.:16 | A4_mp:6 .:10 | .:16') },
      { inst: 'horn', gain: 0.28, open: true, on: [0], pan: -0.45, send: 1.1, tone: 1100, swell: 0.6, attack: 0.6, pattern: w('.:16 | .:16 | .:5 E4_p:4 .:7') },
      { inst: 'cello', gain: 0.46, on: [1], pan: -0.05, send: 0.2, swell: 0.4, slur: true, human: 0.06, pattern: w('F3_mp:4 A3_mp:4 Bb3:4 D4_f:4 | C4:4 Bb3_mp:2 A3_mp:2 C#4_mp:7 .:1 | .:16') },
      { inst: 'viola', gain: 0.17, on: [1], pan: 0.35, send: 0.5, swell: 0.7, slur: true, attack: 1.2, tone: 1700, pattern: w('.:8 D3_p:4 G3_p:4 | A3_mp:8 E3_p:7 .:1 | .:16') },
      { inst: 'glass', gain: 0.26, on: [2], pan: -0.6, send: 1.1, swell: 0.6, attack: 1, pattern: w('.:16 | A4_p:4 .:4 .:8 | .:16') },
      { inst: 'flute', gain: 0.23, on: [2], pan: 0.7, send: 1.2, tone: 1700, swell: 0.6, attack: 0.6, pattern: w('.:16 | .:10 D5_p:4 .:2 | .:16') },
      { inst: 'swell', gain: 0.88, open: true, on: [0, 1], pan: -0.4, send: 0.6, pattern: w('.:16 | .:16 | x_ppp:16') },
      { inst: 'swell', gain: 0.88, open: true, on: [2], pan: 0.4, send: 0.8, pattern: w('.:4 x_ppp:12 | .:16 | .:4 x_ppp:12') },
    ],
  },

  // The Ink Sea and the world's edge: a piece with notes unwritten out of it. The piano keeps time and some of the time is
  // gone. The clarinet has the tune with holes in it; the second line comes right up to its last note, and there is no last
  // note, and everyone stops where it should have been. The third time all the harmony is played, with nobody on the tune.
  inksea: {
    bpm: 50,
    steps: 1,
    loop: true,
    passes: 4,
    sway: 0.25,
    phrase: 16,
    parts: [
      { inst: 'piano', gain: 1.04, on: [0], pan: -0.2, release: 0.8, human: 0.02, pattern: w('D3_mp A3_p D4_p A3_p D3_mp A3_p . A3_p D3_mp A3_p D4_p A3_p Bb2_mp F3_p . . | F2_mp C3_p A3_p C3_p C3_mp . C4_p G3_p D3_mp A3_p D4_p . . A3_p . . | D3_mp . . A3_p . . . . D3_p . . . . . . .') },
      { inst: 'piano', gain: 1.04, on: [1], pan: -0.2, release: 0.8, human: 0.02, pattern: w('D3_mp A3_p . A3_p G2_mp . Bb3_p D3_p F2_mp C3_p . C3_p . . . . | . . . . . . . . D3_p . . A3_p . . D3_p . | . . . . D3_p . . . . . . . . . . .') },
      { inst: 'piano', gain: 1.04, on: [3], pan: -0.2, release: 0.8, human: 0.03, pattern: w('D3_p . . A3_pp . . . . . D3_p . . . . . . | . . A3_pp . . . . . D3_p . . . . . . . | .:16') },
      { inst: 'clarinet', gain: 0.81, on: [0], pan: 0.15, send: 0.15, swell: 0.4, release: 0.07, human: 0.03, pattern: w('.:8 A4_mp:2 .:2 D5:2 . Bb4_mp | .:4 G4_mp:2 .:2 .:8 | .:16') },
      { inst: 'violin', gain: 0.75, on: [1], pan: 0.2, send: 0.2, swell: 0.4, release: 0.07, human: 0.03, pattern: w('F4_mp:2 A4:2 .:2 D5:2 C5:2 . A4_mp .:4 | .:16 | .:16') },
      { inst: 'clarinet', gain: 0.71, on: [3], pan: 0.35, send: 0.4, swell: 0.4, release: 0.07, pattern: w('.:4 A4_p:2 .:10 | .:12 A4_p:1 .:3 | .:16') },
      { inst: 'viola', gain: 0.29, on: [0], pan: 0.3, swell: 0.6, tone: 1700, release: 0.2, pattern: w('.:8 F3_p:4 D3_p:3 .:1 | A3_p:3 .:1 E3_p:4 F3_p:3 .:5 | .:16') },
      { inst: 'cello', gain: 0.51, on: [2], pan: -0.25, swell: 0.4, slur: true, attack: 0.5, tone: 2000, pattern: w('D3_mp:4 Bb2_mp:4 F2:4 C3_mp:4 | D3_mp:4 G2:4 F2:4 A2_mp:3 .:1 | .:16') },
      { inst: 'viola', gain: 0.28, on: [2], pan: 0.25, swell: 0.4, slur: true, attack: 0.5, tone: 2200, pattern: w('F3+A3_mp:4 F3+D4_mp:4 A3+C4:4 G3+E4_mp:4 | A3+F4_mp:4 Bb3+D4:4 A3+C4:4 E3+A3_mp:3 .:1 | .:16') },
      { inst: 'bass', gain: 0.39, on: [2], swell: 0.4, slur: true, pattern: w('D2_mp:4 Bb1_mp:4 F2:4 C2_mp:4 | D2_mp:4 G1:4 F2:4 A1_mp:3 .:1 | .:6 D2_p:7 .:3') },
      { inst: 'bass', gain: 0.39, on: [0], swell: 0.5, release: 0.15, pattern: w('.:8 D2_mp:4 Bb1_mp:2 .:2 | F2_mp:4 C2_mp:3 .:1 D2_mp:6 .:2 | D2_p:6 .:3 D2_pp:5 .:2') },
      { inst: 'men', gain: 0.41, on: [3], pan: -0.1, send: 0.3, swell: 0.6, attack: 1.5, release: 0.1, tone: 700, pattern: w('.:16 | D3_mp:7 .:1 D3_p:5 .:3 | .:4 D3_p:3 .:9') },
      { inst: 'tremlow', gain: 0.37, on: [1, 3], pan: 0.1, attack: 3, release: 0.1, swell: 0.4, tone: 800, pattern: w('.:16 | .:1 D2_p:13 .:2 | .:4 D2+C#3_p:9 .:3') },
      { inst: 'gong', gain: 0.63, on: [2], send: 0.4, pattern: w('.:16 | .:16 | .:4 x_ppp:12') },
    ],
  },

  // And over each of the drowned countries. The tune begins at once, so it is known before the name on the map is read.
  sea_reedways: over([
    { inst: 'recorder', gain: 0.39, on: [0], pan: -0.3, send: 1, tone: 520, swell: 0.4, slur: true, human: 0.06, pattern: w('.:2 A3_mp:4 D4:4 D4:4 C4_mp:2 | Bb3_mp:2 A3:8 .:6 | G3_mp:4 E3_mp:4 .:8') },
    { inst: 'recorder', gain: 0.36, on: [1], pan: -0.3, send: 1, tone: 460, swell: 0.4, slur: true, human: 0.06, pattern: w('.:16 | .:4 F3_mp:4 A3_mp:6 .:2 | .:16') },
    { inst: 'viola', gain: 0.18, on: [0, 1], pan: 0.3, send: 0.6, tone: 600, swell: 0.8, attack: 1.8, pattern: w('.:16 | .:9 Eb3_p:6 .:1 | .:16') },
  ]),
  sea_downs: over([
    { inst: 'men', gain: 0.29, on: [0], pan: -0.2, send: 1, tone: 480, swell: 0.4, human: 0.06, pattern: w('.:2 D3+A3_mp:4 G3+D4:4 G3+D4:4 F3+C4_mp:2 | Eb3+Bb3_mp:2 D3+A3:8 .:6 | C3+G3_mp:4 A2+E3_mp:4 .:8') },
    { inst: 'men', gain: 0.26, on: [1], pan: -0.2, send: 1, tone: 420, swell: 0.4, human: 0.06, pattern: w('.:16 | .:4 D3+A3_mp:4 G3+D4_mp:6 .:2 | .:16') },
    { inst: 'frame', gain: 0.38, on: [0, 1], send: 0.8, tone: 400, human: 0.05, pattern: w('x_p:2 . x_ppp') },
  ]),
  sea_saltmere: over([
    { inst: 'glass', gain: 0.31, on: [0], pan: 0.3, send: 1, tone: 900, swell: 0.5, slur: true, human: 0.06, pattern: w('.:2 F4_mp:4 A4_mp:4 Bb4:4 D5:2 | D5:2 C5:4 Bb4_mp:2 A4_mp:2 C#5_mp:6 | .:16') },
    { inst: 'glass', gain: 0.26, on: [1], pan: 0.3, send: 1, tone: 800, swell: 0.5, slur: true, human: 0.06, pattern: w('.:16 | .:4 F4_mp:4 A4_mp:6 .:2 | .:16') },
    { inst: 'organ', gain: 0.15, on: [0, 1], pan: -0.2, send: 0.5, tone: 600, swell: 0.8, attack: 2.4, pattern: w('.:16 | .:16 | C#4+D4+A4_mp:13 .:3') },
  ]),
  sea_quire: over([
    { inst: 'pizz', gain: 0.44, on: [0, 1], pan: -0.3, send: 0.8, tone: 700, human: 0, pattern: w('D4_mp F4_p A4_mp F4_p D4_mp F4_p A4_mp F4_p C#4_mp E4_p A4_mp E4_p C#4_mp E4_p G4_mp E4_p') },
    { inst: 'choir', gain: 0.36, on: [0], pan: 0.2, send: 1, tone: 560, human: 0, attack: 0.3, release: 0.3, pattern: w('A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 Bb4_mp:2 A4_mp:2 G4_mp:2 E4_mp:2 | .:16 | A4_mp:2 D5_mp:2 D5_mp:2 C5_mp:2 .:8') },
    { inst: 'pizz', gain: 0.44, on: [2], pan: -0.3, send: 1, tone: 600, human: 0, pattern: w('.:16 | D4_p F4_p A4_p .:13 | .:16') },
  ]),
  sea_bellwold: over([
    { inst: 'tubular', gain: 0.93, on: [0], pan: -0.25, send: 1, tone: 620, release: 9, human: 0.04, pattern: w('.:2 A3:4 D4:4 D4:4 C4:2 | Bb3:2 A3:8 .:6 | G3:4 E3:12') },
    { inst: 'tubular', gain: 1.17, on: [1], pan: -0.25, send: 1, tone: 540, release: 9, pattern: w('.:16 | .:4 A3_mp:4 D4_mp:8 | .:16') },
    { inst: 'hum', gain: 0.23, on: [0, 1], pan: 0.2, send: 0.8, tone: 500, swell: 0.7, attack: 2, pattern: w('.:16 | .:8 C#3+E3_mp:7 .:1 | .:16') },
  ]),
  sea_vell: over([
    { inst: 'flute', gain: 0.39, on: [0], pan: 0.25, send: 1, tone: 800, swell: 0.4, slur: true, human: 0.06, pattern: w('.:2 A4_mp:4 D5:4 D5:4 C5_mp:2 | Bb4_mp:2 A4:8 .:6 | G4_mp:4 E4_mp:4 .:8') },
    { inst: 'flute', gain: 0.34, on: [1], pan: 0.25, send: 1, tone: 700, swell: 0.4, slur: true, human: 0.06, pattern: w('.:16 | .:4 A4_mp:4 D5_mp:6 .:2 | .:16') },
    { inst: 'choir', gain: 0.21, on: [0, 1], pan: -0.2, send: 1, tone: 420, swell: 0.7, attack: 2.2, pattern: w('.:16 | .:8 A3+D4+F4_mp:7 .:1 | A3+C#4+E4_mp:9 .:7') },
  ]),
};

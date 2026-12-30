// The fights that had been borrowing somebody else's music, and one page after a fight that nobody won. They are written
// as fights.ts says a fight is, and lean on audio.tension in the same places.
//
// Meant, though a theory checker will ask: the four voices of `graft`, each a semitone out from the last; the cracked bell
// in `canon`, which has the note under its own in it; and in `office` her leading note in the bass, under a fifth on D.

import { HYMN, Part, Track, backwardsOf, noteOf, octave, slower, tokens } from './types';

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
const some = (pattern: string, from: number, to?: number): string => tokens(pattern).slice(from, to).join(' ');

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
/** The same notes, half a tone flat. */
const flat = (pattern: string): string =>
  tokens(pattern).map((t) => {
    const n = noteOf(t);
    return n ? NAMES[(n.midi - 1) % 12] + (Math.floor((n.midi - 1) / 12) - 1) + (/_.*/.exec(t)?.[0] ?? '') : t;
  }).join(' ');

/** The Reading, from its last note to its first: one voice's worth of it, eight bars of four. */
const UNSAID = 'C#5:4 | A4 Bb4 C5:2 | D5:2 Bb4:2 | A4:2 F4:2 | E4:2 G4:2 | A4:4 | Bb4 C5 D5:2 | D5:2 A4:2';

/** What the Great Kiln was fed: the first line, low, as it was picked out for Hesk. */
const GRACE: Array<[string, number]> = [['A3', 8], ['D4', 8], ['D4', 8], ['C4', 4], ['Bb3', 4], ['A3', 16], ['G3', 8], ['E3', 8]];
/** The harp, with so many of the notes gone; and where the last of them went. */
const eaten = (gone: number): string => GRACE.map(([n, l], i) => (i < GRACE.length - gone ? `${n}${i ? '_mp' : ''}:${l}` : `.:${l}`)).join(' ');
const gulp = (gone: number): string => GRACE.map(([, l], i) => (i === GRACE.length - gone ? `x_mp:1 .:${l - 1}` : `.:${l}`)).join(' ');

/** Ysolde's four notes, in three, at whatever pitch; and nothing on either side of them. */
const four = ([a, b, c, d]: string[], how = 'mp'): string => `${a}_${how}:4 ${b}_${how}:2 ${c}_${how}:4 ${d}_${how}:8`;
/** That, begun at each of these steps, in forty-eight: one that is not over when the next begins is let go of there. */
const from = (notes: string[], ats: number[]): string => {
  const out: string[] = Array(48).fill('.');
  for (const at of ats) tokens(w(four(notes))).forEach((t, i) => { if (at + i < 48) out[at + i] = t; });
  return out.join(' ');
};

/** What the Bellwold tolls, eight bars of it at this pace (steps 2). */
const TOLLED = 'A3:8 D4:8 | D4_mp:8 C4_mp:4 Bb3_mp:4 | A3:16 | G3_mp:8 E3_mp:8';
const PEAL = w(TOLLED);

/** Aubel's, on something with a spring in it. The gaps are the spring. */
const WOUND = 'A4_mp:4 F4_mp:2 G4_mp:5 E4_mp:3 F4_mp:7 D4_p:5 E4_p:22 | Bb4_mp:4 G4_mp:3 A4_mp:6 F4_p:5 G4_p:9 F4_pp:21';

export const MORE_FIGHTS = {
  // Vespera, at the rose window: that she was never only taking the names away, that this was how she kept them, and that
  // nobody has let her get to the end. It is the Reading backwards, in canon, by the three of her, over the one organ that
  // still has breath; the two behind her have her leading note flat, having forgotten it was going anywhere. She is not
  // beaten in this. The outer voices leave, and the one that is left sings it the right way round for the first time, and
  // stops one note short of where everybody else stops. (It is an A: the note Sera takes up, afterwards, for VES.)
  choir: {
    bpm: 54, steps: 1, loop: true, passes: 2, sway: 0.2, phrase: 16, room: 0.8,
    parts: [
      { inst: 'pedal', gain: 0.29, attack: 0.6, release: 1.6, slur: true, swell: 0.2, below: 0.72, pattern: w('A1:4 | F1:4 | G1:4 | D2:4 | C2:4 | A1:4 | F1:4 | G1:4 | D2_mp:4 | A1_mp:4 | D2_p:8') },
      { inst: 'pedal', gain: 0.27, attack: 1.4, release: 2.4, slur: true, swell: 0.3, above: 0.72, pattern: w('D2_mp:16') },
      // Her own, in the middle: the last to go, and until then the first in.
      { inst: 'voice', gain: 0.30, attack: 0.25, slur: true, swell: 0.3, send: 0.3, below: 0.72, pattern: w(UNSAID + ' | .:16') },
      // The one on the left, below her.
      { inst: 'choir', gain: 0.21, pan: -0.55, attack: 0.3, slur: true, swell: 0.3, send: 0.4, tone: 1700, below: 0.55, pattern: w('.:4 | C4:4 | A3 Bb3 C4:2 | D4:2 Bb3:2 | A3:2 F3:2 | E3:2 G3:2 | A3:4 | Bb3 C4 D4:2 | D4:2 A3:2 | .:12') },
      // The one on the right, who is a fourth down from her, comes in last, and is the first to stop.
      { inst: 'voice', gain: 0.21, pan: 0.55, attack: 0.3, slur: true, swell: 0.3, send: 0.5, tone: 1900, below: 0.3, pattern: w('.:8 | G4:4 | E4 F4 G4:2 | A4:2 F4:2 | E4:2 C4:2 | C4:2 D4:2 | E4:4 | F4 G4 A4:2 | A4:2 E4:2 | .:8') },
      { inst: 'voice', gain: 0.31, attack: 0.25, release: 1.6, slur: true, swell: 0.35, send: 0.5, above: 0.72, pattern: '. . . . | A4_mp - D5 - | D5 - C5_mp Bb4_mp | A4 - - - | G4_mp - E4_mp - | F4_mp - A4_mp - | Bb4 - D5 - | C5 - Bb4_mp A4_mp | ' + Array(16).fill('.').join(' ') },
    ],
  },

  // The Overfed Kiln: that it was given nothing but names, for two hundred years, and thought it was being fed; and it says
  // grace. Low men on one note, as a flue draws, with a breath at the end of every line; an anvil on the second beat; and
  // drums in fours that will not wait for the bar, because it is hungry. The harp has what Hesk's had, and each time it comes
  // round the last note of it has been eaten. The bass goes home by the fourth, every time, which is an amen.
  kilnfed: {
    bpm: 66, steps: 4, loop: true, passes: 8, sway: 0.1, phrase: 64, room: 0.3,
    parts: [
      { inst: 'men', gain: 0.32, tone: 1500, attack: 0.12, release: 0.5, swell: 0.5, send: 0.2, below: 0.6, pattern: w('D2:6 D2_p:2 D2_mp:4 D2_mp:4 | D2:13 .:3 | D2:6 D2_p:2 D2_mp:4 D2_mp:4 | D2_mp:4 D2:9 .:3') },
      { inst: 'bass', gain: 0.24, swell: 0.4, below: 0.8, pattern: w('D2:15 . | Bb1:15 . | F1:15 . | G1:15 .') },
      { inst: 'drum', gain: 0.47, below: 0.8, pattern: w('x_mp:2 x_p:14') },
      { inst: 'anvil', gain: 1.00, tone: 2400, send: 0.5, pan: 0.3, below: 0.8, pattern: w('.:4 x_p:12 | .:4 x_pp:12') },
      { inst: 'timpani', gain: 0.52, pan: -0.15, below: 0.8, pattern: w('.:9 D2_pp:2 D2_p:2 D2_p:2 D2_mp:1 | .:9 D2_pp:2 D2_p:2 D2_p:2 D2:1') },
      ...[0, 1, 2, 3, 4, 5, 6, 7].map((k): Part => ({ inst: 'harp', gain: 0.60, on: [k], pan: 0.2, send: 0.2, below: 0.8, pattern: w(eaten(k)) })),
      // Swallowed, just there.
      ...[1, 2, 3, 4, 5, 6, 7].map((k): Part => ({ inst: 'drum', gain: 0.40, on: [k], pan: 0.2, tone: 500, below: 0.8, pattern: w(gulp(k)) })),
      // The roar, which has more room to be heard in, the less there is left.
      { inst: 'gong', gain: 0.30, octave: -1, send: 0.3, on: [3, 4], below: 0.8, pattern: w('.:32 x_pp:32') },
      { inst: 'gong', gain: 0.36, octave: -1, send: 0.4, on: [5, 6, 7], below: 0.8, pattern: w('.:16 x_mp:48') },
      { inst: 'tremlow', gain: 0.15, tone: 900, attack: 1.2, swell: 0.9, on: [5, 6, 7], below: 0.8, pattern: w('.:16 D2:44 .:4') },
      { inst: 'drum', gain: 0.44, above: 0.35, below: 0.8, pattern: w('.:8 x_mp:2 x_p:6') },
      { inst: 'tremlow', gain: 0.13, tone: 1200, swell: 0.7, pan: -0.2, above: 0.35, below: 0.8, pattern: w('D3+A3:15 . | Bb2+F3:15 . | F2+C3:15 . | G2+D3:15 .') },
      // The brick coming off it, after the men have gone: no two in the same place.
      { inst: 'frame', gain: 0.40, octave: -1, pan: 0.35, send: 0.5, above: 0.6, below: 0.8, pattern: w('.:6 x_p:21 x_mp:3 x_p:17 x_p:17') },
      // Only the flue, and Odalys's half of what the two of them had.
      { inst: 'men', gain: 0.29, tone: 1000, attack: 0.8, release: 1.4, swell: 0.9, send: 0.3, above: 0.8, pattern: w('D2_mp:27 .:5') },
      { inst: 'viola', gain: 0.40, swell: 0.4, slur: true, pan: 0.2, send: 0.2, on: [0, 2, 4, 6], above: 0.8, pattern: w('F4:8 E4:4 D4:4 | F4:8 E4:8 | D4:8 F4:8 | E4:8 C#4:6 .:2') },
      { inst: 'viola', gain: 0.40, swell: 0.4, slur: true, pan: 0.2, send: 0.2, on: [1, 3, 5, 7], above: 0.8, pattern: w('A4:8 G4:4 F4:4 | G4:8 D4:8 | F4:12 E4:4 | E4_mp:14 .:2') },
    ],
  },

  // The Overgraft: that it is only Ysolde's kindness, with nobody left in it to say when. Her four notes, on a glass; another
  // glass has them before the first has done, half a tone flat, and then wood, and then the low strings, and each time round
  // they come in on top of each other sooner, until there is no way to the end of any of them. It has one idea, which is to
  // hold on: so has the bass. Something creaks on every third beat. As it is worn down they let go, one at a time.
  graft: {
    bpm: 58, steps: 2, loop: true, passes: 3, sway: 0.2, phrase: 48, room: 0.5,
    parts: [
      { inst: 'bass', gain: 0.24, swell: 0.3, attack: 0.8, release: 1.6, slur: true, below: 0.8, pattern: w('F1:29 . E1:17 .') },
      { inst: 'drum', gain: 0.44, below: 0.8, pattern: 'x_mp x_p . . . .' },
      { inst: 'tremlow', gain: 0.30, tone: 900, attack: 0.22, release: 0.18, pan: -0.35, send: 0.3, below: 0.8, pattern: w('.:4 G#2+A2_mp:1 . | .:4 G#2+A2_p:1 . | .:4 G#2+A2_mp:1 . | .:4 F#2+G2_p:1 .') },
      ...[[0], [0, 24], [0, 18, 36]].map((ats, k): Part => ({ inst: 'glass', gain: 0.29, on: [k], pan: 0.12, send: 0.2, swell: 0.4, attack: 0.3, slur: true, below: 0.8, pattern: from(['C5', 'A4', 'F4', 'E4'], ats) })),
      ...[[10], [6, 30], [3, 21, 39]].map((ats, k): Part => ({ inst: 'glass', gain: 0.21, on: [k], pan: 0.5, send: 0.5, swell: 0.5, attack: 0.3, slur: true, below: 0.6, pattern: from(['B5', 'G#5', 'E5', 'Eb5'], ats) })),
      ...[[20], [12, 36], [6, 24, 42]].map((ats, k): Part => ({ inst: 'marimba', gain: 0.45, on: [k], pan: -0.5, send: 0.3, release: 2, below: 0.42, pattern: from(['Bb3', 'G3', 'Eb3', 'D3'], ats) })),
      ...[[30], [18, 42], [9, 27]].map((ats, k): Part => ({ inst: 'cello', gain: 0.36, on: [k], pan: -0.1, swell: 0.4, slur: true, tone: 1500, below: 0.22, pattern: from(['A2', 'F#2', 'D2', 'C#2'], ats) })),
      // Held, at last, by somebody who will put you down after.
      { inst: 'hum', gain: 0.32, swell: 0.4, slur: true, release: 1.2, send: 0.2, human: 0.04, above: 0.8, pattern: w(four(['C5', 'A4', 'F4', 'E4']) + ' .:6') },
    ],
  },

  // The Sentry Choir: that they were ringers, and there were always three of them, and they have come a long way to ring
  // something that is broken. The Bellwold's own line in canon, low, middle and cracked; each ought to come in two bars after
  // the last, and comes in half a beat before that, or a beat and a half. Hands on ropes, and men with their mouths
  // shut. (It follows the bells and not their health: main.ts, fightStrain.) A line that goes leaves its hole, and the others
  // ring round it. The last has all the time it wants, and then the men know what to sing.
  canon: {
    bpm: 60, steps: 2, loop: true, passes: 2, sway: 0.1, phrase: 64, room: 0.35,
    parts: [
      { inst: 'tubular', gain: 0.42, pan: -0.1, send: 0.2, release: 8, tone: 2400, human: 0.03, below: 0.66, pattern: PEAL },
      { inst: 'tubular', gain: 0.38, pan: 0.4, send: 0.3, release: 5, tone: 4200, human: 0.04, on: [0], below: 0.66, pattern: w('.:15') + ' ' + octave(PEAL, 1) + ' ' + some(octave(PEAL, 1), 0, 49) },
      { inst: 'tubular', gain: 0.38, pan: 0.4, send: 0.3, release: 5, tone: 4200, human: 0.04, on: [1], below: 0.66, pattern: some(octave(PEAL, 1), 49) + ' ' + octave(PEAL, 1) + ' ' + some(octave(PEAL, 1), 0, 49) },
      // Cracked: it has the note under its own in it, and it does not go on.
      ...[octave(PEAL, 2), flat(octave(PEAL, 2))].flatMap((p, i): Part[] => [
        { inst: 'handbell', gain: i ? 0.40 : 0.68, pan: -0.5, send: 0.3, release: 0.12, tone: 3200, human: 0.04, on: [0], below: 0.33, pattern: w('.:29') + ' ' + p + ' ' + some(p, 0, 35) },
        { inst: 'handbell', gain: i ? 0.40 : 0.68, pan: -0.5, send: 0.3, release: 0.12, tone: 3200, human: 0.04, on: [1], below: 0.33, pattern: some(p, 35) + ' ' + p + ' ' + some(p, 0, 35) },
      ]),
      { inst: 'frame', gain: 0.42, pan: 0.1, send: 0.2, human: 0.02, below: 0.66, pattern: 'x_pp . . . . . x_p x_pp' },
      { inst: 'drum', gain: 0.44, below: 0.8, pattern: 'x_mp x_p . . . . . .' },
      { inst: 'men', gain: 0.18, pan: 0.15, tone: 520, swell: 0.6, attack: 0.8, release: 1.4, send: 0.2, below: 0.66, pattern: w('D2+A2:15 . | G2+D3:15 . | F2+C3:15 . | A2+E3:15 .') },
      // The last bell.
      { inst: 'tubular', gain: 0.46, pan: -0.1, send: 0.4, release: 9, tone: 2600, human: 0.03, above: 0.66, pattern: slower(PEAL, 2) },
      { inst: 'men', gain: 0.25, pan: 0.1, tone: 900, swell: 0.6, attack: 1.2, release: 2, send: 0.4, above: 0.66, pattern: w('D2+A2+F3_mp:31 . | Bb2+F3_mp:31 . | F2+C3+A3_mp:31 . | C3+G3_mp:15 . A2+E3_p:15 .') },
      { inst: 'frame', gain: 0.38, pan: 0.1, send: 0.3, human: 0.02, above: 0.66, pattern: w('x_pp:12 x_p:2 x_pp:2') },
    ],
  },

  // The guild below: that they have kept somebody else's watch for longer than there was anybody to keep it for, and they are
  // still in step. It is Aubel's trade, so it is the song she worked to, on a box that wants winding; the drum is one man
  // walking a round, and the bass goes round with him. Nothing in it follows the fight, and nothing in it grows.
  watchkept: {
    bpm: 63, steps: 2, loop: true, passes: 2, sway: 0, room: 0.4,
    parts: [
      { inst: 'frame', gain: 0.58, pan: 0.1, send: 0.3, pattern: 'x_p . . x_ppp x_pp .' },
      { inst: 'bass', gain: 0.27, swell: 0.5, attack: 0.3, release: 1, pattern: w('D2:11 . | C2:11 . | Bb1:11 . | A1:11 .') },
      { inst: 'musicbox', gain: 0.80, on: [0], pan: -0.1, send: 0.3, release: 4, human: 0.02, pattern: w(WOUND) },
      // Nobody winds it.
      { inst: 'musicbox', gain: 0.80, on: [1], pan: -0.1, send: 0.4, release: 4, human: 0.04, pattern: w('.:4 A4_p:7 F4_p:9 G4_p:12 E4_pp:16 | .:14 F4_pp:34') },
    ],
  },

  // The Choir Warden: that the service is at the right time, and the censer is swung, and there is nobody at it, not even
  // him. The women have one open fifth, and no word for it; a tower gives the quarters. What the bass has is Vespera's,
  // too low to be known for a tune. It goes at her pace, so when she steps out and `court` begins it has been hers all along.
  office: {
    bpm: 60, steps: 2, loop: true, passes: 2, sway: 0.15, room: 0.7,
    parts: [
      { inst: 'bass', gain: 0.40, swell: 0.3, slur: true, attack: 0.2, pattern: octave(backwardsOf(HYMN[0] + ' ' + HYMN[1], 2), -3) },
      { inst: 'choir', gain: 0.17, tone: 2200, attack: 1.4, release: 2, swell: 0.7, send: 0.4, below: 0.8, pattern: w('D4+A4:27 .:5') },
      { inst: 'tubular', gain: 0.52, send: 0.5, pan: 0.3, release: 9, tone: 1800, pattern: w('D3:32') },
      // The chain, one way and then the other.
      { inst: 'anvil', gain: 1.90, octave: 1, tone: 5200, send: 0.5, pan: -0.55, human: 0.03, below: 0.8, pattern: 'x_p . . . . . . x_pp' },
      { inst: 'anvil', gain: 1.90, octave: 1, tone: 4600, send: 0.5, pan: 0.55, human: 0.03, below: 0.8, pattern: '. . . x_pp x_p . . .' },
      { inst: 'drum', gain: 0.44, pattern: 'x_mp x_p . . . . . .' },
      { inst: 'drum', gain: 0.42, above: 0.35, below: 0.8, pattern: '. . . . x_mp x_p . .' },
      { inst: 'tremlow', gain: 0.13, tone: 1100, swell: 0.8, above: 0.35, below: 0.8, pattern: w('D3+A3:15 . | D3+G3:15 . | D3+A3:15 . | D3+G3:15 .') },
      { inst: 'men', gain: 0.15, tone: 1300, attack: 0.6, swell: 0.6, send: 0.3, above: 0.6, below: 0.8, pattern: w('D3+A3:15 .') },
      { inst: 'voice', gain: 0.24, attack: 0.6, swell: 0.6, send: 0.6, above: 0.8, pattern: w('A4_mp:27 .:5') },
    ],
  },

  // After Hesk: that she has got up and gone, and her sister let her. What was playing runs down to the two of them, side by
  // side for as long as it takes, and they stop on the sixth they began on. That is all; then there is the room.
  hesk_after: {
    bpm: 52, steps: 2, loop: false, sway: 0.7, phrase: 13, room: 0.25,
    parts: [
      { inst: 'viola', gain: 0.48, swell: 0.4, slur: true, pan: 0.2, release: 1.6, pattern: w('. E4:2 D4_mp:2 F4_p:7 .') },
      { inst: 'cello', gain: 0.45, swell: 0.4, slur: true, pan: -0.25, release: 1.6, pattern: w('. G3:2 F3_mp:2 A3_p:7 .') },
      { inst: 'drum', gain: 0.40, pattern: w('x_p x_pp:7 x_pp:5') },
    ],
  },
} satisfies Record<string, Track>;

// The story's own moments. Each of these is heard once, or in one place, and is written for that place and no other: a
// flood, a man's last page, three notes of a name. The hymn's last line is in none of them. Where a piece has stages, the
// game moves it on (audio.tension, or the next id); docs say which.
//
// Two figures belong to this file. Ysolde's four falling notes, which want a fifth and never get one; and the floor of the
// Flood, which goes down from D by the smallest step there is, a stage at a time, under a chord that does not move.

import type { TrackId } from './index';
import { HYMN, Part, Track } from './types';

/** A line written as notes and how long they last, in steps: 'A3_p:4 D4:8 .:4' ('.' is a rest, no number is one step). */
function w(line: string): string {
  return line
    .split(/\s+/)
    .filter((t) => t && t !== '|')
    .map((t) => {
      const [note, n] = t.split(':');
      return [note, ...Array(Number(n ?? 1) - 1).fill(note === '.' ? '.' : '-')].join(' ');
    })
    .join(' ');
}

/** What Ysolde hums to her daughter every evening: four notes, falling. The one that would end it is a D, and she has never sung it. */
export const YSOLDE = ['C5', 'A4', 'F4', 'E4'] as const;

/** What stands on the floor in the Flood: the chord of home, shaking. It is the same in every stage; only the floor goes. */
const home = (from: number, long: number, of: number, how: string): Part[] => [
  { inst: 'tremlow', gain: 0.16, pan: -0.2, attack: 2.5, release: 3, swell: 0.8, tone: 1500, pattern: w(`.:${from} D3+F3_${how}:${long} .:${of - from - long}`) },
  { inst: 'viola', gain: 0.13, pan: 0.25, attack: 2, release: 3, swell: 0.8, slur: true, tone: 1900, pattern: w(`.:${from + 1} A3_${how}:${long - 1} .:${of - from - long}`) },
];

export const STORY: Partial<Record<TrackId, Track>> = {
  // He goes up into the mouth of the bell. Everything until now has stood on D; this stands a semitone under it, so that the
  // floor seems to have gone down a stair in the dark. A viola holds on to the first two notes anyone ever sang her.
  flood1: {
    bpm: 40, steps: 1, loop: true, sway: 0.2, phrase: 16, room: 0.5,
    parts: [
      { inst: 'pedal', gain: 0.302, attack: 1.6, release: 3, swell: 0.6, slur: true, pattern: w('C#2_p:12 C#2_mp:20') },
      { inst: 'bass', gain: 0.327, attack: 2.2, release: 3, swell: 0.8, slur: true, pattern: w('.:5 C#2_p:14 .:1 C#2_mp:12') },
      { inst: 'viola', gain: 0.201, pan: 0.2, attack: 0.9, release: 2.4, swell: 0.7, slur: true, pattern: w('.:3 A3_p:3 D4_mp:9 .:5 D4_pp:10 .:2') },
      { inst: 'men', gain: 0.126, pan: -0.2, send: 0.4, attack: 2.5, release: 3, swell: 0.7, tone: 900, pattern: w('.:11 C#3_p:10 .:3 C#3_pp:7 .:1') },
    ],
  },
  // The water comes over the hills. The Bellwold says three notes of its piece, and the last of them is struck with the sea
  // already in the tower.
  flood2: {
    bpm: 40, steps: 1, loop: true, room: 0.6,
    parts: [
      { inst: 'pedal', gain: 0.276, attack: 0.5, release: 3, slur: true, swell: 0.3, pattern: w('C#2:20 C#2_mp:20') },
      { inst: 'bass', gain: 0.293, attack: 1.2, release: 3, swell: 0.8, slur: true, pattern: w('C#2:10 C#2:12 .:2 C#2_mp:14 .:2') },
      ...home(6, 16, 40, 'mp'),
      { inst: 'tubular', gain: 0.207, pan: -0.15, release: 8, tone: 1500, pattern: w('.:4 A3_mp:3 D4:33') },
      { inst: 'tubular', gain: 0.189, pan: -0.05, send: 0.6, release: 8, tone: 420, pattern: w('.:10 D4:30') },
      { inst: 'men', gain: 0.129, pan: 0.15, send: 0.4, attack: 2.4, release: 3, swell: 0.8, tone: 1000, pattern: w('.:9 C#3+A3_mp:9 .:4 C#3_p:12 .:6') },
      { inst: 'drum', gain: 0.344, send: 0.5, pattern: w('x_mp:11 x_p:17 x_pp:12') },
      { inst: 'swell', gain: 0.086, pan: 0.4, send: 0.4, pattern: w('.:7 x_p:33') },
    ],
  },
  // Then the Downs. Men's voices, the drum they walk to, three notes; the drum stops because the ground has.
  flood3: {
    bpm: 40, steps: 1, loop: true, room: 0.6,
    parts: [
      { inst: 'pedal', gain: 0.241, attack: 0.5, release: 3, slur: true, swell: 0.3, pattern: w('C2:20 C2_mp:20') },
      { inst: 'bass', gain: 0.241, attack: 1.2, release: 3, swell: 0.8, slur: true, pattern: w('C2:10 C2:12 .:2 C2_mp:14 .:2') },
      ...home(5, 18, 40, 'mf'),
      { inst: 'men', gain: 0.16, pan: -0.15, send: 0.3, attack: 0.25, release: 1.4, swell: 0.3, tone: 2200, pattern: w('.:2 A2+E3:2 D3+A3:3 .:33') },
      { inst: 'men', gain: 0.134, pan: -0.1, send: 0.8, attack: 0.3, release: 4, swell: 0.9, tone: 480, pattern: w('.:7 D3+A3:9 .:6 C3_p:12 .:6') },
      { inst: 'frame', gain: 0.16, pan: 0.1, send: 0.3, pattern: w('.:2 x_mp:2 x_p:2 x_p:1 x_pp:33') },
      { inst: 'cello', gain: 0.134, pan: 0.1, attack: 2, release: 3, swell: 0.8, tone: 1600, pattern: w('.:8 A2+D3_mp:12 .:4 C2+C3_p:12 .:4') },
      { inst: 'drum', gain: 0.334, send: 0.6, pattern: w('.:8 x_mp:9 x_p:23') },
      { inst: 'swell', gain: 0.087, pan: -0.4, send: 0.4, pattern: w('.:5 x_mp:35') },
    ],
  },
  // Then the map. Three small notes on a harp, the ones that were under every page she ever unfolded, and then all of it at
  // once. It is not a wrong chord. It is the chord of home, with nothing under it.
  flood4: {
    bpm: 40, steps: 1, loop: true, room: 0.7,
    parts: [
      { inst: 'pedal', gain: 0.42, attack: 0.5, release: 4, slur: true, swell: 0.3, pattern: w('B1:16 B1_mp:24') },
      { inst: 'bass', gain: 0.4, attack: 1, release: 4, swell: 0.8, slur: true, pattern: w('B1:16 B1_mp:10 .:2 B1_p:12') },
      { inst: 'harp', gain: 0.3, pan: 0.15, tone: 2600, release: 3, pattern: w('.:1 A3_mp:1 E3_mp:1 F3_p:37') },
      { inst: 'tremlow', gain: 0.24, pan: -0.25, attack: 2.4, release: 3, swell: 0.9, tone: 2000, pattern: w('.:3 F3+A3_f:12 .:25') },
      { inst: 'cello', gain: 0.28, pan: 0.1, attack: 2, release: 3.4, swell: 0.9, tone: 1900, pattern: w('.:3 B2+F3:13 .:4 B2_p:14 .:6') },
      { inst: 'men', gain: 0.26, pan: 0.2, send: 0.5, attack: 2, release: 4, swell: 0.9, tone: 1600, pattern: w('.:4 B2+D3+A3:13 .:3 B2_p:12 .:8') },
      { inst: 'choir', gain: 0.17, pan: -0.1, send: 0.7, attack: 2.6, release: 2, swell: 1, tone: 1900, pattern: w('.:5 F4+A4:7 .:28') },
      { inst: 'drum', gain: 0.6, send: 0.6, pattern: w('.:3 x:8 x_mp:9 x_p:20') },
      { inst: 'gong', gain: 0.26, send: 0.5, pattern: w('.:4 x_p:36') },
      { inst: 'swell', gain: 0.17, pan: 0.35, send: 0.4, pattern: w('.:3 x_mp:37') },
    ],
  },
  // Under it. Her heart, the lamp as one thin note, and the floor still going down. Each beat is further from the last. Then
  // there is one half of a beat, and that is all.
  under_water: {
    bpm: 60, steps: 2, loop: false, room: 1,
    parts: [
      { inst: 'drum', gain: 0.5, human: 0.02, tone: 300, pattern: w('.:1 x_mp x_p:5 x_mp x_p:5 x_mp x_p:6 x_p x_p:7 x_p x_pp:8 x_p x_pp:10 x_pp x_ppp:12 x_pp:11') },
      { inst: 'bass', gain: 0.24, attack: 2, release: 4, swell: 0.9, slur: true, pattern: w('Bb1_mp:22 .:3 Bb1_p:20 .:27') },
      { inst: 'glass', gain: 0.13, pan: 0.1, attack: 1.4, release: 3, swell: 0.7, tone: 1500, pattern: w('.:3 A4_mp:17 .:3 A4_p:15 .:5 A4_pp:10 .:19') },
      { inst: 'men', gain: 0.09, pan: -0.2, send: 0.6, attack: 2.4, release: 4, swell: 0.8, tone: 420, pattern: w('.:2 D3+F3_mp:15 .:55') },
    ],
  },

  // He reads them, a name to a page, and hums under his breath the way a man does who is reading to be heard and not to be
  // looked at. It is his own old line. At every page somebody stops playing: the psaltery, then the viola, then the bass.
  ilm_last: {
    bpm: 50, steps: 2, loop: true, sway: 0.7, phrase: 24, room: -0.9,
    parts: [
      { inst: 'hum', gain: 0.48, slur: true, swell: 0.4, release: 0.8, tone: 1500, human: 0.05,
        pattern: w('D3_mp:3 E3_p F3_mp:6 .:2 | F3_mp:3 D3_p C3_mp:6 .:2 | D3_mp:3 F3 G3:6 .:2 | F3_mp:3 E3_p:7 .:2 | D3_mp:2 F3:2 A3_f:6 .:2 | G3:3 F3_mp D3_mp:6 .:2 | G3_mp:2 A3:2 Bb3_f:6 .:2 | A3_mp:2 F3_mp:2 E3_p:6 .:2') },
      { inst: 'bass', gain: 0.356, below: 0.7, slur: true, swell: 0.5, release: 1.4,
        pattern: w('D2_p:12 F2_p:12 | G1_mp:12 A1_p:12 | F2_mp:12 Bb1_mp:12 | G1_mp:12 A1_p:10 .:2') },
      { inst: 'viola', gain: 0.213, below: 0.45, pan: 0.25, slur: true, swell: 0.6, release: 1.2,
        pattern: w('.:2 A3_p:10 C4_p:6 A3_p:6 | Bb3_mp:7 D4_p:5 C#4_p:10 .:2 | C4_mp:7 A3_p:5 D4_mp:7 F4_p:5 | D4_mp:12 C#4_p:9 .:3') },
      { inst: 'psaltery', gain: 0.16, below: 0.2, pan: -0.35, send: 0.4, swell: 0.6, release: 1.6,
        pattern: w('.:7 A4_mp:4 .:1 .:7 C5_p:4 .:1 | .:7 D5_mp:4 .:1 .:7 C#5_p:4 .:1 | .:7 C5_mp:4 .:1 .:7 Bb4_p:4 .:1 | .:7 D5_mp:4 .:1 .:7 C#5_pp:4 .:1') },
    ],
  },
  // The last of them, held in his mouth while the song runs. It goes up to where his line always turned for home, and it
  // does not turn.
  ilm_held: {
    bpm: 50, steps: 2, loop: false, room: -0.9,
    parts: [{ inst: 'hum', gain: 0.48, slur: true, swell: 0.9, release: 2.2, tone: 1300, human: 0.03, pattern: w('D3_mp:3 F3_mp G3_mp:12 .:4') }],
  },

  // VES. Sera sings it: the hymn's first note, held. Underneath, the backward song is still sliding down through the floor
  // of everything, and she stands on the one note that is in nearly all of its chords. The fourth has a G sharp in it, which
  // is there to push her off; she stays.
  ves: {
    bpm: 60, steps: 1, loop: false, room: 0.6,
    parts: [
      { inst: 'voice', gain: 0.32, attack: 0.09, release: 0.9, slur: true, swell: 0.25, pattern: w('A4:9 A4_mp:8 A4_mp:8 A4_p:7 .:4') },
      { inst: 'men', gain: 0.13, pan: -0.25, send: 0.6, attack: 0.9, release: 1.4, slur: true, swell: 0.3, tone: 1000, pattern: w('D3+F3+A3:4 C#3+F3+A3:4 C3+E3+A3:4 B2+D3+G#3:4 D3+F3+A3_mp:4 C#3+F3+A3_mp:4 C3+E3+A3_mp:4 B2+D3+G#3_p:4 D3+F3_p:4') },
      { inst: 'bass', gain: 0.2, attack: 0.6, release: 1.4, swell: 0.4, slur: true, pattern: w('D2_mp:16 D2_mp:16 .:4') },
    ],
  },
  // PER. Bryn takes it from her, an octave lower and not a singer. (Where there is no Bryn, tension 1: Sera goes on up to it
  // herself.) The song underneath has lost one of its voices.
  per: {
    bpm: 60, steps: 1, loop: false, room: 0.6,
    parts: [
      { inst: 'voice', gain: 0.453, below: 0.5, pan: 0.15, attack: 0.09, release: 0.9, slur: true, swell: 0.25, pattern: w('D4:8 D4_mp:8 D4_mp:7 D4_p:7 .:2') },
      { inst: 'voice', gain: 0.321, above: 0.5, attack: 0.09, release: 0.9, slur: true, swell: 0.25, pattern: w('D5:8 D5_mp:8 D5_mp:7 D5_p:7 .:2') },
      { inst: 'men', gain: 0.126, pan: -0.25, send: 0.6, attack: 0.9, release: 1.4, slur: true, swell: 0.3, tone: 800, pattern: w('C#3+F3:4 C3+E3:4 B2+D3:4 C#3+F3_mp:4 C3+E3_mp:4 B2+D3_p:4 C#3_pp:4 .:4') },
    ],
  },
  // A. One stroke, and it is the second half of his own name. Everybody on the stair is holding it now, and there is nothing
  // underneath. (No bell, tension 1: Sera sings it.) It is not finished by the music. The game stops it, dead.
  a_: {
    bpm: 60, steps: 1, loop: false, room: 0.8,
    parts: [
      { inst: 'tubular', gain: 0.62, below: 0.5, release: 20, tone: 5000, human: 0, pattern: w('D4:32') },
      { inst: 'voice', gain: 0.32, above: 0.5, attack: 0.09, release: 0.9, slur: true, swell: 0.25, pattern: w('D5:9 D5_mp:8 D5_mp:7 D5_p:6 .:2') },
      { inst: 'hum', gain: 0.16, pan: -0.1, attack: 0.8, release: 1, slur: true, swell: 0.4, pattern: w('.:1 D4_mp:9 D4:9 D4_mp:9 .:4') },
      { inst: 'voice', gain: 0.27, below: 0.5, pan: 0.12, attack: 0.6, release: 1, slur: true, swell: 0.4, pattern: w('.:2 D5_mp:9 D5_mp:9 D5_p:9 .:3') },
    ],
  },

  // Vell with its lamps out. The hymn's first four notes on the rim of one wine glass, over black water, and never the
  // fifth. Every street lit again leaves one player in it holding one note (tension: streets out of five), and they do not
  // move again; the water moves under them. The last one in is the note that says what sort of chord it was all along. (An F a semitone
  // over somebody's E: it does not sit easily, and it is not supposed to.)
  vell_dark: {
    bpm: 40, steps: 1, loop: true, passes: 3, sway: 0.4, phrase: 16, room: 0.6,
    parts: [
      { inst: 'glass', gain: 0.283, on: [0], pan: 0.1, send: 0.4, swell: 0.4, human: 0.05, release: 1.6, pattern: w('.:4 A4_mp:4 D5:4 D5_mp:4 C5_p:10 .:22') },
      { inst: 'glass', gain: 0.254, on: [1], pan: 0.1, send: 0.5, swell: 0.4, human: 0.05, release: 1.6, pattern: w('.:9 A4_p:4 D5_mp:9 .:26') },
      { inst: 'glass', gain: 0.254, on: [2], pan: 0.1, send: 0.4, swell: 0.4, human: 0.05, release: 1.6, pattern: w('.:4 A4_mp:4 D5_mp:4 D5_p:7 .:5 C5_p:12 .:12') },
      { inst: 'bass', gain: 0.367, on: [0], attack: 3, release: 3.5, swell: 1, pattern: w('D2_mp:16 .:5 D2_mp:16 .:2 A1_p:7 .:2') },
      { inst: 'bass', gain: 0.367, on: [1], attack: 3, release: 3.5, swell: 1, pattern: w('Bb1_mp:16 .:5 G1_mp:16 .:2 A1_p:7 .:2') },
      { inst: 'bass', gain: 0.367, on: [2], attack: 3, release: 3.5, swell: 1, pattern: w('F2_mp:16 .:5 A1_mp:16 .:2 G1_p:7 .:2') },
      { inst: 'cello', gain: 0.184, above: 0.1, pan: -0.3, attack: 1.4, release: 2, swell: 0.6, tone: 1500, pattern: w('D3_mp:11 .:1') },
      { inst: 'viola', gain: 0.17, above: 0.3, pan: 0.3, attack: 1.4, release: 2, swell: 0.6, tone: 1800, pattern: w('.:3 A3_mp:12 .:1') },
      { inst: 'hum', gain: 0.141, above: 0.5, pan: -0.1, send: 0.3, attack: 1.2, release: 2, swell: 0.6, pattern: w('.:1 E4_mp:9 .:6') },
      { inst: 'clarinet', gain: 0.141, above: 0.7, pan: 0.45, attack: 1, release: 1.6, swell: 0.7, pattern: w('.:4 C4_p:9 .:3') },
      { inst: 'violin', gain: 0.141, above: 0.9, pan: -0.45, attack: 1.4, release: 2, swell: 0.6, tone: 2600, pattern: w('.:6 F4_mp:9 .:1') },
    ],
  },

  // Tollen: his name on one middling bell, and long gaps. He falls a third and he is home; it is the only thing in the
  // whole score that comes home every time, because he sees to it every morning. The second time somebody answers.
  tollen: {
    bpm: 44, steps: 1, loop: true, sway: 0.25, phrase: 20, room: 0.4,
    parts: [
      { inst: 'tubular', gain: 0.678, pan: -0.05, release: 12, tone: 3600, human: 0.03, pattern: w('.:2 F4_mp:4 D4_mp:14 F4_p:4 D4_p:16') },
      { inst: 'handbell', gain: 0.201, pan: 0.4, send: 0.8, release: 6, tone: 3000, human: 0.05, pattern: w('.:29 F5_mp:4 D5_p:7') },
      { inst: 'cello', gain: 0.352, pan: -0.2, attack: 0.8, release: 1.8, slur: true, swell: 0.5, tone: 1500, pattern: w('.:2 Bb2_p:4 G2_mp:11 .:3 D3_p:4 D2_mp:13 .:3') },
      { inst: 'viola', gain: 0.251, pan: 0.2, attack: 1.4, release: 2, slur: true, swell: 0.6, tone: 1900, pattern: w('.:6 Bb3_mp:11 .:7 A3_p:12 .:4') },
    ],
  },
  // Cracked. The first half of it, dull, stopped short. The strings under it do not know, and go on to the note that belongs
  // under the second half; so there is a hole in the shape of it, and after a while it is filled in by whoever is listening.
  tollen_cracked: {
    bpm: 44, steps: 1, loop: true, sway: 0.25, phrase: 20, room: 0.4,
    parts: [
      { inst: 'tubular', gain: 0.854, pan: -0.05, release: 0.2, tone: 750, human: 0.03, pattern: w('.:2 F4_mp:1 .:17 F4_p:1 .:19') },
      { inst: 'tubular', gain: 0.301, pan: 0.05, release: 0.1, tone: 520, human: 0.03, pattern: w('.:2 E4_mp:1 .:17 E4_mp:1 .:19') },
      { inst: 'cello', gain: 0.327, pan: -0.2, attack: 0.8, release: 1.8, slur: true, swell: 0.5, tone: 1300, pattern: w('.:2 Bb2_p:4 G2_mp:11 .:3 D3_p:4 D2_mp:13 .:3') },
      { inst: 'viola', gain: 0.226, pan: 0.2, attack: 1.4, release: 2, slur: true, swell: 0.6, tone: 1700, pattern: w('.:6 Bb3_mp:11 .:7 A3_p:12 .:4') },
    ],
  },

  // Under-Vell. Two hundred and twelve lamps for nobody, and what feeds them hums in the pipes on one note; a very long way
  // off a child is calling two notes the way children call up a stair. (Tension 0. Cut the lines, 0.35, and the hum and the
  // child stop for good, and there is only the dark. Keep them, 1, and it all stays, nearer and sweeter, and a little too warm.)
  under: {
    bpm: 36, steps: 1, loop: true, passes: 2, sway: 0.3, phrase: 16, room: 0.7,
    parts: [
      { inst: 'organ', gain: 0.119, below: 0.2, attack: 1.5, release: 2, slur: true, tone: 700, pattern: w('D3_mp:16') },
      { inst: 'hum', gain: 0.174, below: 0.2, pan: -0.25, send: 0.4, attack: 1.6, release: 2, swell: 0.7, tone: 900, pattern: w('.:2 D3_mp:12 .:2') },
      { inst: 'child', gain: 0.19, on: [0], below: 0.2, pan: 0.5, send: 1.2, tone: 1500, swell: 0.4, slur: true, human: 0.08, pattern: w('.:12 A4_mp:1 F4_mp:5 .:30') },
      { inst: 'child', gain: 0.19, on: [1], below: 0.2, pan: 0.6, send: 1.2, tone: 1300, swell: 0.4, slur: true, human: 0.08, pattern: w('.:20 A4_p:1 F4_p:4 .:2 A4_mp:1 F4_p:6 .:14') },
      { inst: 'bass', gain: 0.38, on: [0], attack: 2.8, release: 3, swell: 1, pattern: w('.:4 D2_mp:12 .:12 C2_p:11 .:9') },
      { inst: 'bass', gain: 0.38, on: [1], attack: 2.8, release: 3, swell: 1, pattern: w('.:8 Bb1_mp:12 .:10 D2_p:12 .:6') },
      { inst: 'hum', gain: 0.19, above: 0.5, pan: -0.2, send: 0.2, attack: 1.2, release: 1.6, swell: 0.4, slur: true, tone: 1500, pattern: w('D3+F#3_mp:8 D3+F#3_mp:8 D3+G3_mp:8') },
      { inst: 'viola', gain: 0.158, above: 0.5, pan: 0.25, attack: 1.2, release: 1.6, swell: 0.5, slur: true, tone: 1700, pattern: w('A3_mp:12 B3_mp:4 A3_mp:8') },
      { inst: 'child', gain: 0.222, above: 0.5, pan: 0.2, send: 0.5, swell: 0.4, slur: true, human: 0.05, tone: 2600, pattern: w('.:4 A4_mp:1 F#4_mp:4 .:3 A4_mp:1 B4_p:1 A4_p:1 F#4_mp:5 .:4') },
    ],
  },
  // Old Lethe, under that again. The same one note, and behind the stone the people who cut it, singing the releasing song
  // low, at the pace of carrying. They come in a semitone under the lamps' note, being older than the lamps. At the overlook (tension 1) the wall is not there any more, once.
  lethe: {
    bpm: 36, steps: 1, loop: true, passes: 2, sway: 0.4, phrase: 16, room: 0.9,
    parts: [
      { inst: 'organ', gain: 0.07, attack: 1.5, release: 2, slur: true, tone: 700, pattern: w('D3_mp:16') },
      { inst: 'men', gain: 0.24, on: [0], below: 0.5, pan: -0.3, send: 1.2, attack: 0.3, release: 1.4, slur: true, swell: 0.3, tone: 560, pattern: w('C#3_mp:4 A2_mp Bb2_mp C3_mp:2 D3_mp:2 Bb2_mp:2 A2_mp:2 F2_mp:2 | E2_mp:2 G2_mp:2 A2_mp:4 Bb2_mp C3_mp D3:2 D3_mp:2 A2_p:2') },
      { inst: 'bass', gain: 0.2, on: [1], below: 0.5, attack: 2.8, release: 3, swell: 1, pattern: w('.:3 D2_mp:12 .:6 A1_p:10 .:1') },
      { inst: 'frame', gain: 0.16, below: 0.5, pan: -0.35, send: 1.2, tone: 400, pattern: w('x_p:8 x_ppp:8') },
      { inst: 'men', gain: 0.26, above: 0.5, pan: -0.1, send: 0.8, attack: 0.3, release: 1.4, slur: true, swell: 0.3, pattern: w('C#3:4 A2 Bb2 C3:2 D3:2 Bb2:2 A2:2 F2:2 | E2:2 G2:2 A2:4 Bb2 C3 D3_f:2 D3:2 A2:2') },
      { inst: 'choir', gain: 0.13, above: 0.5, pan: 0.15, send: 0.9, attack: 0.5, release: 1.6, slur: true, swell: 0.4, pattern: w('A3+E4_mp:4 F4+A4_mp:4 F4+Bb4:2 D4+G4_mp:2 D4+F4_mp:4 | C4+G4_mp:4 F4+C5:4 F4+Bb4:2 G4+Bb4:2 D4+A4:4') },
      { inst: 'pedal', gain: 0.24, above: 0.5, attack: 0.6, release: 2, slur: true, swell: 0.2, pattern: w('A1_mp:4 F2_mp:4 Bb1:2 G1_mp:2 D2_mp:4 | C2_mp:4 F2:4 Bb1:2 G1:2 D2:4') },
    ],
  },

  // Hold. The hymn as far as it goes, on a music box, over an organ that has all the right chords. It stops on the note
  // that asks, and starts again. It is the only piece in the game that nobody is playing.
  hold_loop: {
    bpm: 60, steps: 1, loop: true, room: 0.1,
    parts: [
      { inst: 'musicbox', gain: 0.339, human: 0, release: 2.2, pattern: HYMN[0] + ' ' + HYMN[1] },
      { inst: 'organ', gain: 0.078, human: 0, attack: 0.4, release: 0.5, slur: true, tone: 1600, pattern: w('D3+A3+F4:4 Bb2+F3+D4:4 F3+A3+C4:4 C3+G3+E4:4 | D3+A3+F4:4 G2+D3+Bb3:4 F3+A3+C4:4 A2+E3+C#4:4') },
    ],
  },

  // Release. The Still's little tune, with the people going out of it: each time somebody forgets, it loses a note, and it
  // does not notice. The sweetness goes first, then the way down, then the floor. What is left at tension 1 is one note at
  // even spaces, which is what a tune is when nobody is in it.
  unloved: {
    bpm: 58, steps: 1, loop: true, room: 0.35,
    parts: [
      { inst: 'musicbox', gain: 0.553, pan: 0.05, human: 0.02, release: 2.6, pattern: w('A4:8 A4_mp:24') },
      { inst: 'musicbox', gain: 0.502, above: 0.95, pan: 0.05, human: 0.02, release: 2.6, pattern: w('.:16 A4_mp:8 A4_mp:8') },
      { inst: 'musicbox', gain: 0.502, below: 0.95, pan: 0.05, human: 0.02, release: 2.6, pattern: w('.:2 D5:2 D5_mp:28') },
      { inst: 'musicbox', gain: 0.502, below: 0.7, pan: 0.05, human: 0.02, release: 2.6, pattern: w('.:14 E4_mp:18') },
      { inst: 'musicbox', gain: 0.502, below: 0.45, pan: 0.05, human: 0.02, release: 2.6, pattern: w('.:6 C#5_mp:6 G4_mp:20') },
      { inst: 'musicbox', gain: 0.452, below: 0.2, pan: 0.05, human: 0.02, release: 2.6, pattern: w('.:7 B4_mp:25') },
      { inst: 'organ', gain: 0.126, below: 0.2, pan: -0.1, attack: 1.4, release: 2.5, slur: true, swell: 0.3, tone: 1400, pattern: w('F#3_mp:16') },
      { inst: 'organ', gain: 0.126, below: 0.7, pan: -0.1, attack: 1.4, release: 2.5, slur: true, swell: 0.3, tone: 1400, pattern: w('D3+A3_mp:16') },
      { inst: 'cello', gain: 0.251, above: 0.45, below: 0.95, pan: 0.2, attack: 2, release: 3, swell: 0.9, tone: 1200, pattern: w('.:18 D3_p:10 .:4') },
    ],
  },
  // After the Release's credits. Not the hymn: there is nobody left who would sing it. Ysolde's four notes, hummed, the way
  // you would to a child who will not sleep. The strings try a different floor under them each time. The last time she gets
  // three of them out, and the strings go on to where the fourth would be, and wait, and it is over.
  lullaby: {
    bpm: 46, steps: 2, loop: false, sway: 0.5, phrase: 16, room: 0.3,
    parts: [
      { inst: 'hum', gain: 0.339, slur: true, swell: 0.4, release: 1.2, human: 0.04,
        pattern: w('.:2 C5_mp:3 A4_mp:3 F4_p:3 E4_p:5 | .:2 C5_mp:3 A4:3 F4_mp:3 E4_mp:5 | .:2 C5:3 A4:3 F4:3 E4_mp:5 | .:2 C5_mp:4 A4_mp:3 F4_p:3 E4_pp:4 | .:4 C5_p:3 A4_p:3 F4_pp:6 | .:16') },
      { inst: 'cello', gain: 0.212, pan: -0.2, slur: true, swell: 0.5, attack: 0.7, release: 1.6, tone: 1700,
        pattern: w('.:16 | .:2 F2_mp:9 A2_p:5 | .:2 Bb2_mp:9 C3_mp:5 | .:2 D3_mp:7 Bb2_p:3 A2_p:4 | .:4 F2_p:6 D3_pp:6 | D2_pp:9 .:7') },
      { inst: 'viola', gain: 0.17, pan: 0.25, slur: true, swell: 0.6, attack: 0.7, release: 1.6, tone: 2000,
        pattern: w('.:16 | .:8 A3_p:3 C4_p:5 | .:2 D4_mp:6 F3_p:3 G3_mp:5 | .:2 F4_mp:4 E4_p:3 D4_p:3 C#4_p:4 | .:10 F3_pp:6 | A3_pp:7 .:9') },
    ],
  },
  // The oldest grove, at night. Ysolde hums, and is never hurried, and is always right. The other trees have had the same
  // four notes from her for eighty years, and give them back late, and sour, through glass; and some of them only say please.
  // Every semitone in here between the glass and the wood is meant.
  grove: {
    bpm: 46, steps: 2, loop: true, passes: 3, sway: 0.4, phrase: 32, room: 0.6,
    parts: [
      { inst: 'hum', gain: 0.314, on: [0], slur: true, swell: 0.4, release: 1.2, human: 0.05, pattern: w('.:4 C5_mp:4 A4_mp:3 F4_mp:3 E4_mp:8 .:10 | C5_mp:4 A4:3 F4_mp:3 E4_p:9 .:13') },
      { inst: 'hum', gain: 0.314, on: [1], slur: true, swell: 0.4, release: 1.2, human: 0.05, pattern: w('.:32 | .:4 C5_mp:4 A4_mp:3 F4_p:3 E4_p:9 .:9') },
      { inst: 'hum', gain: 0.314, on: [2], slur: true, swell: 0.4, release: 1.2, human: 0.05, pattern: w('.:4 C5:4 A4:3 F4_mp:3 E4_mp:9 .:9 | .:32') },
      { inst: 'glass', gain: 0.15, on: [0], pan: 0.45, send: 0.8, swell: 0.5, slur: true, human: 0.06, pattern: w('.:23 B4_p:3 G#4_p:3 E4_p:3 | D#4_pp:7 .:21 B4_pp:4') },
      { inst: 'glass', gain: 0.15, on: [1], pan: 0.45, send: 0.8, swell: 0.5, slur: true, human: 0.06, pattern: w('G#4_pp:4 E4_pp:3 D#4_pp:8 .:3 B4_p:3 G#4_p:3 E4_p:3 D#4_pp:5 | .:32') },
      { inst: 'child', gain: 0.15, on: [1, 2], pan: -0.55, send: 1, tone: 2000, swell: 0.5, slur: true, human: 0.08, pattern: w('.:12 D5_pp:1 C#5_p:5 .:14 | .:26 D5_pp:1 C#5_pp:5') },
      { inst: 'vibes', gain: 0.135, on: [0, 2], pan: -0.2, send: 0.3, swell: 0.8, attack: 1.8, release: 2.5, pattern: w('.:2 A3+D4_p:14 G#3+C#4_mp:14 .:2 | A3+D4_mp:14 .:2 G#3+C#4_p:14 .:2') },
      { inst: 'vibes', gain: 0.135, on: [1], pan: -0.2, send: 0.3, swell: 0.8, attack: 1.8, release: 2.5, pattern: w('G#3+D4_p:14 .:4 G#3+C#4_mp:12 .:2 | A3+D4_p:24 .:8') },
      { inst: 'cello', gain: 0.195, on: [0], pan: 0.15, swell: 0.7, attack: 1.4, release: 2, slur: true, tone: 1400, pattern: w('.:4 F2_mp:10 A2_p:10 .:8 | Bb2_mp:10 C3_p:11 .:11') },
      { inst: 'cello', gain: 0.195, on: [1, 2], pan: 0.15, swell: 0.7, attack: 1.4, release: 2, slur: true, tone: 1400, pattern: w('.:4 D3_p:10 Bb2_p:10 .:8 | .:4 F2_mp:10 A2_p:10 .:8') },
    ],
  },

  // The end of the first act, on the river: the waltz from the last ordinary evening, on one bass recorder. It stops where
  // it always stopped, and this time nobody has a second half.
  act1_end: {
    bpm: 62, steps: 2, loop: false, sway: 0.7, phrase: 24, room: 0.4,
    parts: [
      { inst: 'recorder', gain: 0.357, slur: true, swell: 0.4, release: 0.9, human: 0.04, pattern: w('.:1 A3_mp:4 D4:2 D4:4 C4_mp Bb3_mp A3_mp:5 .:1 G3_mp:4 E3_p:2 | G3_mp:4 Bb3:2 A3_mp:4 F3_mp:2 E3_p:6 .:5 C#4_p:10 .:6') },
      { inst: 'cello', gain: 0.155, pan: -0.2, slur: true, swell: 0.7, attack: 1.6, release: 2.4, tone: 1300, pattern: w('.:37 A2_p:11 A2_pp:11 .:5') },
    ],
  },
  // The end of the second: the same evening from the bottom of the sea. Two notes of it, then the lamp, by itself, and the
  // floor come to rest at last where it was always going.
  act2_end: {
    bpm: 50, steps: 2, loop: false, room: 1,
    parts: [
      { inst: 'piano', gain: 0.529, send: 0.6, tone: 520, release: 5, pattern: w('.:1 A3_mp:5 D4_mp:42') },
      { inst: 'bass', gain: 0.302, attack: 2, release: 4, swell: 0.9, slur: true, pattern: w('A1_mp:20 .:4 A1_p:16 .:8') },
      { inst: 'glass', gain: 0.164, pan: 0.1, attack: 2, release: 3, swell: 0.8, tone: 1800, pattern: w('.:15 A4_p:14 .:5 A4_pp:9 .:5') },
    ],
  },
  // The end of the third. Under everything, and it does not move for any of it, the one note the Choir is standing on. Over
  // it the same eight bars, and for the first time two people have hold of the tune: Sera's flute, and Bryn, lower, walking
  // beside it.
  act3_end: {
    bpm: 60, steps: 2, loop: false, sway: 0.5, phrase: 24, room: 0.7,
    parts: [
      { inst: 'pedal', gain: 0.27, attack: 2.4, release: 5, slur: true, swell: 0.2, pattern: w('D2_mp:24 D2_mp:24 D2_mp:20') },
      { inst: 'organ', gain: 0.07, attack: 3, release: 5, slur: true, swell: 0.4, tone: 700, pattern: w('.:4 D3+A3_mp:20 D3+A3_mp:24 D3+A3_p:18 .:2') },
      { inst: 'flute', gain: 0.21, pan: -0.15, slur: true, swell: 0.35, release: 0.8, human: 0.03, pattern: w('.:8 A4_mp:4 D5:2 D5:4 C5_mp Bb4_mp | A4_mp:5 .:1 G4_mp:4 E4_p:2 G4_mp:4 Bb4:2 A4_mp:4 F4_mp:2 | E4_mp:6 .:4 C#5_mp:9 .:5') },
      { inst: 'recorder', gain: 0.22, pan: 0.2, slur: true, swell: 0.35, release: 0.8, human: 0.05, pattern: w('.:8 F3_mp:4 A3_mp:2 Bb3:4 A3_mp G3_mp | F3_mp:4 .:2 E3_mp:4 G3_p:2 Bb3:4 G3_mp:2 C4:4 A3_mp:2 | G3_mp:3 A3_mp:4 .:3 E3_mp:9 .:5') },
    ],
  },

  // The Waystone nights: Sera's line, handed to whoever is awake with her. Linnet's is plucked, and in time. She counts under
  // it for as long as she can stand to, and stops counting, and looks up, and it is still there.
  night_linnet: {
    bpm: 60, steps: 2, loop: true, room: -0.3,
    parts: [
      { inst: 'pizz', gain: 0.676, pan: 0.1, human: 0.006, pattern: w('A4_mp:4 D5:4 D5_mp:4 C5_mp:2 Bb4_mp:2 A4_mp:8 G4_mp:4 E4_p:4 | F4_mp:4 G4_mp:2 A4:2 Bb4:4 A4_mp:2 G4_mp:2 F4_mp:2 E4_mp:2 D4_mp:2 E4_mp:2 A3_mp:8 | .:16') },
      { inst: 'pizz', gain: 0.479, pan: -0.25, human: 0.006, pattern: w('D3_mp:4 D3_p:4 D3_p:4 D3_p:4 F3_mp:4 F3_p:4 C3_mp:4 C3_p:4 | D3_mp:4 D3_pp:4 G2_mp:24 | A2_p:16') },
      { inst: 'viola', gain: 0.282, pan: 0.25, attack: 1.6, release: 2, swell: 0.8, tone: 1700, pattern: w('.:32 .:8 D4_p:8 .:2 C#4_p:10 .:4 | .:16') },
    ],
  },
  // Bryn's: a bass recorder, close to the fire. The fifth under it is the pot. The tune goes down further than the instrument
  // does; she holds the last note she has, and the pot has the two that are left.
  night_bryn: {
    bpm: 56, steps: 2, loop: true, sway: 0.6, phrase: 16, room: -0.2,
    parts: [
      { inst: 'recorder', gain: 0.46, pan: 0.1, slur: true, swell: 0.4, release: 0.7, human: 0.04, pattern: w('A3_mp:4 D4:4 D4:4 C4_mp:2 Bb3_mp:2 A3_mp:7 .:1 G3_mp:4 E3_mp:4 | F3_mp:4 G3_mp:2 A3:2 Bb3:4 A3_mp:2 G3_mp:2 F3_mp:2 E3_p:6 .:8 | .:16') },
      { inst: 'cello', gain: 0.174, pan: -0.25, attack: 1.6, release: 2.4, swell: 0.6, slur: true, tone: 1200, pattern: w('D2+A2_p:22 .:10 | D2+A2_p:16 .:4 D3_p:4 A2_p:8 | D2+A2_pp:12 .:4') },
    ],
  },
  // Odalys's: a cello, on its own. Where there is a second note under the first she is not playing it, it has come up through.
  night_odalys: {
    bpm: 52, steps: 2, loop: true, sway: 0.7, phrase: 16, room: -0.2,
    parts: [
      { inst: 'cello', gain: 0.523, pan: -0.05, slur: true, swell: 0.5, release: 0.8, human: 0.04, pattern: w('A3_mp:4 D4:5 .:1 D4_mp:3 C4_mp:2 Bb3_mp:1 A3_mp:8 G3_mp:4 E3_p:3 .:1 | F3_mp:4 G3_mp:2 A3:2 Bb3_f:4 A3_mp:2 G3_mp:2 F3_mp:2 E3_mp:2 D3_mp:2 E3_p:2 A2_p:8 | .:12') },
      { inst: 'cello', gain: 0.238, pan: 0.1, slur: true, swell: 0.8, attack: 1.2, release: 1.8, tone: 1100, pattern: w('.:17 F3_p:7 .:8 | .:8 G2_mp:7 .:9 E3_pp:7 .:1 | .:12') },
    ],
  },
  // Wren's: two wine glasses, left hand and right hand. The right one is sulking, and comes in late.
  night_wren: {
    bpm: 56, steps: 2, loop: true, sway: 0.5, phrase: 16, room: 0.1,
    parts: [
      { inst: 'glass', gain: 0.399, pan: -0.45, swell: 0.4, release: 1.2, slur: true, human: 0.04, pattern: w('A4_mp:4 D5:4 D5_mp:4 C5_mp:2 Bb4_mp:2 A4_mp:8 G4_mp:4 E4_p:4 | F4_mp:4 G4_mp:2 A4:2 Bb4_mp:4 A4_mp:2 G4_mp:2 F4_mp:2 E4_mp:2 D4_mp:2 E4_mp:2 A4_p:8 | .:16') },
      { inst: 'glass', gain: 0.239, pan: 0.45, swell: 0.4, release: 1.4, slur: true, human: 0.06, pattern: w('.:1 A4_p:4 .:4 D5_p:7 .:2 F4_mp:7 .:7 | .:1 D4_p:6 .:3 D4_p:6 .:9 E4_mp:5 .:2 | .:5 E4_pp:7 .:4') },
      { inst: 'viola', gain: 0.16, pan: 0, attack: 1.8, release: 2.4, swell: 0.8, tone: 1300, pattern: w('.:8 Bb3_p:8 .:16 | .:8 G3_p:8 .:8 A3_p:8 | .:16') },
    ],
  },
  // Tollen's: he keeps the hours, very softly, so as not to wake anyone. Three. Then the fire settles, and it is three.
  night_tollen: {
    bpm: 56, steps: 2, loop: true, sway: 0.2, phrase: 40, room: 0.1,
    parts: [
      { inst: 'handbell', gain: 0.601, release: 8, tone: 2600, human: 0.03, pattern: w('.:6 A4_p:9 D5_p:9 D5_pp:56') },
      { inst: 'viola', gain: 0.285, pan: -0.2, attack: 2, release: 3, swell: 0.9, tone: 1300, pattern: w('.:28 D3_mp:14 .:6 C3_p:12 D3_p:12 .:8') },
      { inst: 'cello', gain: 0.316, pan: 0.2, attack: 2, release: 3, swell: 0.9, tone: 1000, pattern: w('.:28 D2+A2_p:16 .:4 F2_p:12 D2_p:14 .:6') },
    ],
  },
  // Ilm's: a bassoon, reading aloud. There was a word there; it was a good one. He reads the next bit, and his voice goes on a
  // while after his eyes have closed.
  night_ilm: {
    bpm: 50, steps: 2, loop: true, sway: 0.7, phrase: 16, room: -0.2,
    parts: [
      { inst: 'bassoon', gain: 0.48, pan: 0.1, slur: true, swell: 0.4, release: 0.6, human: 0.04, pattern: w('A3_mp:4 D4:4 D4:4 C4_mp:1 .:7 A3_p:4 G3_mp:4 E3_mp:4 | F3_mp:4 G3_mp:2 A3_mp:2 Bb3:4 A3_mp:2 G3_mp:2 F3_mp:2 E3_p:2 D3_p:3 E3_p:3 A2_pp:6 | .:8') },
      { inst: 'cello', gain: 0.178, pan: -0.25, attack: 1.4, release: 2, swell: 0.7, slur: true, tone: 1200, pattern: w('.:2 F2_p:10 .:12 C3_p:8 | D3_p:8 G2_mp:8 .:4 A2_p:12 | .:8') },
    ],
  },
};

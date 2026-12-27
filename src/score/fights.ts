// The fights, and what is left when they stop. Nothing here is heroic: a fight in this game is something that is
// happening to people who are tired. Weight comes from low strings, drums far down, and how long things take to stop.
//
// How a fight is written, so that it can follow how the company stands (audio.tension, 0 to 1):
//   under 0.35  a held breath: the tune, the long bass note, a slow heart
//   over 0.35   the heart doubles and the low strings begin to shake
//   over 0.6    the Choir
//   over 0.8    nearly everything goes. A heart, the bass, and one thin voice with the tune. Being nearly dead is quiet.
//
// Where a note leans on its neighbour it is meant to: the hymn's Bb against the A that everything stands on (row_fight,
// mourned, court, engine, deep), its A over a Bb in the bass (boss, hesk), and the tune's E over F (battle2). Each is let go
// down a step, or is the bass having gone and the tune having stayed. The Court's chords are mostly major, and the fight is
// the sadder for it: that is how she did it.

import type { TrackId } from './index';
import { HYMN, Part, Track, backwardsOf, octave, slower } from './types';

/** The owner's tune for a fight, eight bars in A minor. */
const FIGHT =
  'E5 - - - - - D5 C5 | C5 - - - - - B4 A4 | A4 - - - F4 - A4 - | G#4 - - - - - - . | E5 - - - - - F5 E5 | D5 - - - C5 - B4 - | A4 - C5 - D5 - F5 - | E5_mp - - - - - - .';
/** His tune for the Court and every boss, eight bars in D minor. The last note lets go early, so the leading note can be heard under it. */
const COURT =
  'D5 - - - - - E5 F5 | E5 - - - D5 - C5 - | D5 - - - - - F5 G5 | F5 - - - D5 - Bb4 - | G4 - - - Bb4 - D5 - | C5 - - - Bb4 - A4 - | A4 - - - C#5 - E5 - | D5_mp - - - . . . .';
/** The hymn's first two lines in A minor, for the fights in that key: eight bars, stopping on the leading note. */
const HYMN_A = 'E4 - - - A4 - - - | A4 - - - G4 - F4 - | E4 - - - - - - . | D4 - - - B3 - - . | C4 - - - E4 - - - | F4 - - - A4 - - - | G4 - - - F4 - E4 - | G#4 - - - - - - .';
/** What Aubel sang while she worked: it falls by thirds, as they all do, and comes home. */
const CRADLE = 'A4 - - - F4 - | G4 - - - E4 - | F4 - - - D4 - | E4 - - - - . | Bb4 - - - G4 - | A4 - - - F4 - | G4 - F4 - E4 - | D4 - - - - .';
/** The hymn three in a bar, as the title's music box has it. */
const TURNING = 'A4 - - - D5 - | D5 - C5 - Bb4 - | A4 - - - - . | G4 - - - E4 - | F4 - - - A4 - | Bb4 - - - D5 - | C5 - Bb4 - A4 - | C#5 - - - - .';

/** As much of the hymn as anyone but the Bloom is allowed. */
const READING = HYMN[0] + ' ' + HYMN[1];

const rest = (bars: number, steps = 8): string => Array(bars).fill(Array(steps).fill('.').join(' ')).join(' | ');
const bars = (...b: string[]): string => b.join(' | ');
/** One bar for each chord: `shape` is written in the letters a, b, c, which stand for that chord's notes. */
const wheel = (shape: string, chords: string[]): string =>
  chords.map((c) => { const n = c.split(' '); return shape.replace(/[a-d]/g, (k) => n['abcd'.indexOf(k)]); }).join(' | ');
/** A note or chord held for a whole bar, let go just before the next. */
const held = (notes: string, steps = 8): string => notes.split(' ').map((n) => [n, ...Array(steps - 2).fill('-'), '.'].join(' ')).join(' | ');

/** The heart: the one thing in every fight that never stops. */
const HEART = 'x_mp x_p . . . . . .';
/** The other half of each bar, when it starts to race. */
const RACING = '. . . . x_mp x_p . .';

/** (The third is the first again, stood on its F: the hymn would have it major, and nothing here is that well.) */
const machine = ['D F A', 'Bb D F', 'F A D', 'C E G', 'D F A', 'G Bb D', 'F A C', 'A C# E'];
/** A gear of the engine: a chord's root, third and fifth put on a wheel, `n` turns for each chord. */
const gear = (shape: string, n: number, oct: [number, number, number]): string =>
  machine.map((c) => { const k = c.split(' '); const once = shape.replace(/[abc]/g, (x) => k['abc'.indexOf(x)] + oct['abc'.indexOf(x)]); return Array(n).fill(once).join(' '); }).join(' | ');

/**
 * A fight that a name can end. It is the fight for the Court with everything that made it a fight taken away: low strings,
 * a frame drum at a walk, and what the foe used to sing. As the fight goes on it does not grow; things leave it. At the
 * last there is one voice, and it stops before the note that would bring it home, and waits for somebody to say it.
 */
function mourned(sings: Pick<Part, 'inst' | 'gain'>, plays: Pick<Part, 'inst' | 'gain'>, waits: Pick<Part, 'inst' | 'gain'>): Track {
  return {
    bpm: 63, steps: 2, loop: true, passes: 3, sway: 0.25, phrase: 24, room: 0.3,
    parts: [
      // Every time the song comes home, the bass is somewhere else when it does.
      { inst: 'bass', gain: 0.30, swell: 0.4, pattern: held('D2 C#2 Bb1 A1 G1 F1 A1 Bb1 D2 Bb1 F1 C2 D2 G1 F1 A1', 6) },
      { inst: 'drum', gain: 0.45, pattern: 'x_mp x_p . . . .' },
      { inst: 'frame', gain: 0.26, below: 0.6, pattern: '. . x_p . x_pp .' },
      { inst: 'harp', gain: 0.42, pan: 0.3, below: 0.35, pattern: wheel('a_p . b_p . c_p .', ['D3 F3 A3', 'C#3 G3 A3', 'Bb2 F3 D3', 'A2 E3 C#3', 'G2 D3 Bb2', 'F2 D3 A2', 'A2 E3 C#3', 'Bb2 F3 D3', 'D3 F3 A3', 'Bb2 F3 D3', 'F2 D3 A2', 'C3 G3 E3', 'D3 F3 A3', 'G2 D3 Bb2', 'F2 C3 A2', 'A2 E3 C#3']) },
      { ...sings, swell: 0.3, slur: true, send: 0.15, on: [0, 2], below: 0.8, pattern: bars(CRADLE, rest(8, 6)) },
      { inst: 'cello', gain: 0.33, octave: -1, swell: 0.4, slur: true, pan: -0.2, on: [1], below: 0.8, pattern: bars(CRADLE, rest(8, 6)) },
      { inst: 'cello', gain: 0.26, swell: 0.5, slur: true, pan: -0.2, below: 0.8, pattern: bars(rest(8, 6), 'F3 - - - - -', 'D3 - - - F3 -', 'F3 - - - D3 -', 'E3 - - - G3 -', 'A3 - - - F3 -', 'G3 - - - Bb3 -', 'A3 - G3 - F3 -', 'E3 - - - - .') },
      { inst: 'viola', gain: 0.11, swell: 0.7, pan: 0.15, below: 0.6, pattern: held('F3+A3 E3+A3 F3+Bb3 E3+A3 G3+Bb3 F3+A3 E3+A3 F3+Bb3 F3+A3 F3+Bb3 F3+A3 E3+G3 F3+A3 G3+Bb3 F3+A3 E3+A3', 6) },
      { ...plays, send: 0.3, on: [0], below: 0.8, pattern: bars(rest(8, 6), TURNING) },
      { ...plays, send: 0.4, on: [1, 2], below: 0.8, pattern: bars(rest(8, 6), 'A4 - - - D5 -', 'D5 - C5 - . .', 'A4 - - - - .', rest(1, 6), 'F4 - - - A4 -', 'Bb4 - - - . .', rest(1, 6), 'C#5_p - - - - .') },
      { inst: 'tremlow', gain: 0.14, tone: 1100, swell: 0.6, above: 0.35, below: 0.8, pattern: held('D3+A3 C#3+A3 Bb2+F3 A2+E3 G2+D3 F2+D3 A2+E3 Bb2+F3 D3+A3 Bb2+F3 F2+D3 C3+G3 D3+A3 G2+D3 F2+C3 A2+E3', 6) },
      { inst: 'men', gain: 0.20, tone: 1500, swell: 0.6, send: 0.3, above: 0.6, below: 0.8, pattern: held('D3+F3+A3 E3+G3+A3 D3+F3+Bb3 C#3+E3+A3 D3+G3+Bb3 D3+F3+A3 C#3+E3+G3 D3+F3+Bb3 D3+F3+A3 D3+F3+Bb3 D3+F3+A3 C3+E3+G3 D3+F3+A3 D3+G3+Bb3 C3+F3+A3 C#3+E3+A3', 6) },
      { ...waits, attack: 0.25, send: 0.4, slur: true, above: 0.8, pattern: bars(CRADLE.split(' | ').slice(0, 7).join(' | '), rest(1, 6), TURNING.split(' | ').slice(0, 4).join(' | '), rest(4, 6)) },
    ],
  };
}

/** What the two heaviest things in the world share: pedals, a drum, low men, and a breath. `worn` is what each gains and loses. */
function weight(worn: Part[]): Track {
  return {
    bpm: 44, steps: 2, loop: true, passes: 4, sway: 0.3, phrase: 64, room: 0.8,
    parts: [
      { inst: 'pedal', gain: 0.20, attack: 0.5, swell: 0.6, pattern: held('A1 D2 D2 C2 Bb1 A1 G1 E1') },
      { inst: 'men', gain: 0.22, swell: 0.7, send: 0.3, below: 0.8, pattern: held('A2 D3 D3 C3 Bb2 A2 G2 E2') },
      { inst: 'hum', gain: 0.11, attack: 3, release: 3, swell: 1, pan: 0.15, send: 0.3, below: 0.8, pattern: bars('A3+D4 ' + Array(30).fill('-').join(' ') + ' .', rest(4)) },
      { inst: 'drum', gain: 0.30, pattern: 'x_mp x_p . . . . . .' },
      { inst: 'gong', gain: 0.34, send: 0.4, below: 0.8, on: [0, 2], pattern: bars('x_mp . . . . . . .', rest(7)) },
      { inst: 'timpani', gain: 0.24, above: 0.33, below: 0.8, pattern: wheel('. . . . a_mp a_p . a_pp', ['A2', 'D2', 'D2', 'C3', 'Bb2', 'A2', 'G2', 'E2']) },
      { inst: 'tremlow', gain: 0.083, tone: 1000, swell: 0.8, above: 0.33, below: 0.8, pattern: held('A2+F3 D3+A3 D3+F3 C3+G3 Bb2+G3 A2+F3 G2+E3 E2+C#3') },
      ...worn,
      { inst: 'child', gain: 0.20, attack: 0.35, slur: true, send: 0.6, above: 0.8, pattern: bars(slower(HYMN[0], 2), rest(4)) },
    ],
  };
}

export const FIGHTS: Partial<Record<TrackId, Track>> = {
  // A fight in the street. A cello has the tune first, low, as if it had been going on for years; then a flute; then
  // only the ends of its phrases. Between, the hymn goes by under the strings, and is not looked at.
  battle: {
    bpm: 84, steps: 2, loop: true, passes: 3, sway: 0.12, room: 0.2,
    parts: [
      { inst: 'bass', gain: 0.33, swell: 0.35, pattern: held('A1 F1 D2 E1 A1 F1 D2 E1 A1 F1 C2 G1 A1 D2 C2 E1') },
      { inst: 'drum', gain: 0.50, pattern: HEART },
      { inst: 'cello', gain: 0.37, octave: -1, on: [0], swell: 0.4, slur: true, pan: -0.15, below: 0.8, pattern: bars(FIGHT, rest(8)) },
      { inst: 'cello', gain: 0.29, on: [1], swell: 0.4, slur: true, pan: -0.15, below: 0.8,
        pattern: bars('A3 - - - C4 - B3 A3', 'F3 - - - A3 - G3 F3', 'D3 - F3 - A3 - D4 -', 'D4 - - - B3 - - .', 'C4 - - - A3 - - -', 'F3 - A3 - - - G3 -', 'F3 - - - D3 - - -', 'E3 - - - G#3 - B3 .', octave(HYMN_A, -1)) },
      { inst: 'cello', gain: 0.30, on: [2], swell: 0.6, pan: -0.15, below: 0.8, pattern: bars(held('E3 F3 F3 E3 E3 F3 F3 E3'), held('A2 A2 G2 G2 A2 A2 G2 B2')) },
      { inst: 'viola', gain: 0.12, swell: 0.7, pan: 0.25, below: 0.8, on: [0], pattern: bars(held('A3+C4 A3+C4 F3+A3 E3+B3 A3+C4 A3+C4 F3+A3 E3+B3'), rest(8)) },
      { inst: 'viola', gain: 0.38, swell: 0.4, slur: true, pan: 0.25, below: 0.8, on: [0], pattern: bars(rest(8), HYMN_A) },
      { inst: 'viola', gain: 0.12, swell: 0.7, pan: 0.25, below: 0.8, on: [1, 2], pattern: bars(held('C4+E4 A3+C4 A3+D4 G#3+B3 C4+E4 A3+C4 A3+D4 G#3+B3'), held('C4+E4 C4+F4 C4+E4 B3+D4 C4+E4 D4+F4 C4+E4 B3+E4')) },
      { inst: 'flute', gain: 0.34, on: [1], pan: 0.1, send: 0.2, below: 0.8, pattern: bars(FIGHT, rest(8)) },
      { inst: 'flute', gain: 0.36, on: [2], pan: 0.1, send: 0.35, below: 0.8, pattern: bars('E5 - - - - - D5 C5', 'C5 - - - - - . .', rest(1), 'G#4_mp - - - - - - .', 'E5 - - - - - F5 E5', 'D5 - - - . . . .', rest(1), 'E5_p - - - - - - .', HYMN_A.split('|').slice(0, 4).join('|'), rest(4)) },
      { inst: 'pizz', gain: 0.28, above: 0.35, below: 0.8, pan: -0.3, pattern: wheel('a . a_p . a . a_p .', ['A2', 'F2', 'D2', 'E2', 'A2', 'F2', 'D2', 'E2', 'A2', 'F2', 'C2', 'G2', 'A2', 'D2', 'C2', 'E2']) },
      { inst: 'drum', gain: 0.47, above: 0.35, below: 0.8, pattern: RACING },
      { inst: 'tremlow', gain: 0.15, tone: 1200, swell: 0.6, above: 0.35, below: 0.8, pattern: held('A2+E3 F2+C3 D3+A3 E3+B3 A2+E3 F2+C3 D3+A3 E3+B3 A2+E3 F2+C3 C3+G3 G2+D3 A2+E3 D3+A3 C3+G3 E3+B3') },
      { inst: 'choir', gain: 0.16, tone: 1500, swell: 0.6, send: 0.3, above: 0.6, below: 0.8, pattern: held('E3+A3+C4 F3+A3+C4 F3+A3+D4 E3+G#3+B3 E3+A3+C4 F3+A3+C4 F3+A3+D4 E3+G#3+B3 E3+A3+C4 F3+A3+C4 E3+G3+C4 D3+G3+B3 E3+A3+C4 F3+A3+D4 E3+G3+C4 E3+G#3+B3') },
      { inst: 'voice', gain: 0.23, attack: 0.3, send: 0.5, above: 0.8, slur: true, pattern: bars('E5 - - - - - D5 C5', 'C5 - - - - - - .', 'A4 - - - F4 - A4 -', 'G#4 - - - - - - .', 'E5 - - - - - F5 E5', 'D5 - - - C5 - B4 -', 'A4 - - - - - - .', 'E5_p - - - - - - .', HYMN_A) },
    ],
  },

  // Some of what they meet is sorry, or is asking for something. The same fight at three quarters of the pace, a viola where
  // the flute was, and a cello that keeps beginning to say something. The keening comes back only when they are nearly lost.
  battle_low: {
    bpm: 63, steps: 2, loop: true, passes: 3, sway: 0.2, room: 0.25,
    parts: [
      { inst: 'bass', gain: 0.32, swell: 0.4, pattern: held('A1 F1 D2 E1 A1 F1 D2 E1 A1 F1 C2 E1') },
      { inst: 'drum', gain: 0.49, pattern: HEART },
      { inst: 'viola', gain: 0.36, octave: -1, swell: 0.4, slur: true, pan: 0.15, on: [0, 2], below: 0.8, pattern: bars(FIGHT, rest(4)) },
      { inst: 'viola', gain: 0.36, octave: -1, swell: 0.4, slur: true, pan: 0.15, on: [1], below: 0.8, pattern: bars(FIGHT.split(' | ').slice(0, 2).join(' | '), rest(2), FIGHT.split(' | ').slice(4, 6).join(' | '), rest(6)) },
      { inst: 'cello', gain: 0.29, swell: 0.6, slur: true, pan: -0.2, on: [1, 2], below: 0.8, pattern: bars('C4 - - - A3 - - .', 'A3 - - - G3 - - .', 'F3 - - - - - - .', 'E3 - - - D3 - - .', 'C4 - - - A3 - - .', 'A3 - - - G3 - - .', 'F3 - - - D3 - - .', 'E3 - - - - - - .', octave(HYMN_A.split(' | ').slice(0, 4).join(' | '), -1)) },
      { inst: 'cello', gain: 0.11, swell: 0.6, pan: -0.2, on: [0], below: 0.8, pattern: held('A2+E3 A2+F3 A2+F3 B2+E3 A2+E3 A2+F3 A2+F3 B2+E3 A2+E3 A2+F3 A2+E3 B2+E3') },
      { inst: 'hum', gain: 0.18, swell: 0.8, below: 0.6, pattern: held('A3+C4 A3+C4 A3+D4 G#3+B3 A3+C4 A3+C4 A3+D4 G#3+B3 A3+C4 A3+C4 A3+C4 G#3+D4') },
      { inst: 'drum', gain: 0.47, above: 0.35, below: 0.8, pattern: RACING },
      { inst: 'tremlow', gain: 0.14, tone: 1100, swell: 0.7, above: 0.35, below: 0.8, pattern: held('A2+E3 F2+C3 D3+A3 E2+B2 A2+E3 F2+C3 D3+A3 E2+B2 A2+E3 F2+C3 C3+A3 E2+D3') },
      { inst: 'men', gain: 0.23, tone: 1500, swell: 0.7, send: 0.3, above: 0.6, below: 0.8, pattern: held('E3+A3+C4 F3+A3+C4 D3+A3+D4 E3+G#3+B3 E3+A3+C4 F3+A3+C4 D3+A3+D4 E3+G#3+B3 E3+A3+C4 F3+A3+C4 E3+A3+C4 E3+G#3+D4') },
      { inst: 'flute', gain: 0.38, send: 0.45, slur: true, above: 0.8, pattern: bars(FIGHT, rest(4)) },
    ],
  },

  // An old man is reading the names of the houses, and he is not going to stop because of a fight. His line is under all of
  // it and never changes, whatever happens to the rest; when it is nearly lost there is nothing left but him.
  row_fight: {
    bpm: 52, steps: 2, loop: true, passes: 4, sway: 0.15, room: 0.2,
    parts: [
      { inst: 'men', gain: 0.32, swell: 0.3, slur: true, pattern: bars(held('D3 F3 F3 C3 D3 G3'), 'F3 - - - E3 - - .', 'E3 - - - - - - .') },
      { inst: 'bass', gain: 0.28, swell: 0.4, pattern: held('D2 Bb1 F1 C2 D2 G1 F1 A1') },
      { inst: 'drum', gain: 0.44, pattern: HEART },
      { inst: 'frame', gain: 0.24, below: 0.8, pattern: '. . x_pp . x_p . . .' },
      { inst: 'harp', gain: 0.30, pan: 0.3, on: [0, 2, 3], below: 0.8, pattern: slower(READING, 2) },
      { inst: 'viola', gain: 0.11, swell: 0.7, pan: 0.15, below: 0.8, pattern: held('F3+A3 F3+Bb3 F3+A3 E3+G3 F3+A3 G3+Bb3 A3+C4 E3+A3') },
      { inst: 'cello', gain: 0.24, swell: 0.5, slur: true, pan: -0.2, on: [1, 3], below: 0.8, pattern: bars('A2 - - - D3 - - -', 'D3 - - - Bb2 - - -', 'A2 - - - D3 - - -', 'G2 - - - E3 - - -', 'F3 - - - A3 - - -', 'Bb3 - - - G3 - - -', 'A3 - G3 - C3 - - -', 'E3 - - - C#3 - - .') },
      { inst: 'pizz', gain: 0.25, pan: -0.3, above: 0.35, below: 0.8, pattern: wheel('a . a_p . a . a_p .', ['D3', 'Bb2', 'F2', 'C3', 'D3', 'G2', 'F2', 'A2']) },
      { inst: 'drum', gain: 0.42, above: 0.35, below: 0.8, pattern: RACING },
      { inst: 'tremlow', gain: 0.12, tone: 1100, swell: 0.6, above: 0.35, below: 0.8, pattern: held('D3+A3 Bb2+F3 F2+D3 C3+G3 D3+A3 G2+D3 F2+C3 A2+E3') },
      { inst: 'choir', gain: 0.14, tone: 1500, swell: 0.7, send: 0.4, above: 0.6, below: 0.8, pattern: held('A3+D4+F4 Bb3+D4+F4 A3+D4+F4 G3+C4+E4 A3+D4+F4 Bb3+D4+G4 A3+C4 A3+C#4+E4') },
    ],
  },

  // The same tune at sea, with the floor gone from under it: not one note of it has changed, but the bass never once
  // comes up to meet it. It goes down a step at a time, like a hull, and the tune's leading note is left on a chord that
  // was never its own. In the second half the hymn is sung over water that does not move.
  battle2: {
    bpm: 72, steps: 2, loop: true, passes: 3, sway: 0.22, room: 0.5,
    parts: [
      { inst: 'bass', gain: 0.27, swell: 0.5, slur: true, pattern: held('A2 G#2 G2 F2 E2 D2 B1 Bb1 F1 F1 F1 F1 E1 E1 E1 E1') },
      { inst: 'drum', gain: 0.40, pattern: '. . . x_mp x_p . . .' },
      { inst: 'cello', gain: 0.13, swell: 0.6, slur: true, pan: -0.2, on: [0, 2], below: 0.8, pattern: held('E3 E3 F3 F3 G3 F3 F3 E3 C3 C3 C3 D3 C3 D3 C3 B2') },
      { inst: 'cello', gain: 0.22, swell: 0.5, slur: true, pan: -0.2, on: [1], below: 0.8,
        pattern: bars('E3 - - - - - F3 -', 'E3 - - - - - D3 -', 'F3 - - - D3 - F3 -', 'F3 - - - - - - .', 'G3 - - - - - A3 -', 'F3 - - - A3 - G3 -', 'F3 - A3 - B3 - D4 -', 'C4 - - - G3 - E3 -', octave(HYMN_A, -1)) },
      { inst: 'viola', gain: 0.096, swell: 0.7, pan: 0.2, below: 0.8, pattern: held('A3+C4 G#3+C4 A3+D4 G#3+C4 G3+C4 A3+D4 A3+D4 G3+C4 A3+C4 A3+C4 A3+C4 G#3+D4 A3+C4 A3+D4 G3+C4 G#3+B3') },
      { inst: 'clarinet', gain: 0.26, octave: -1, on: [0], pan: 0.1, below: 0.8, pattern: bars(FIGHT, rest(8)) },
      { inst: 'clarinet', gain: 0.26, on: [0], pan: 0.1, send: 0.2, below: 0.8, pattern: bars(rest(8), HYMN_A) },
      { inst: 'flute', gain: 0.27, on: [1], pan: 0.05, send: 0.3, below: 0.8, pattern: bars(FIGHT, rest(8)) },
      { inst: 'glass', gain: 0.19, on: [2], send: 0.5, attack: 0.25, below: 0.8, pattern: bars(FIGHT, HYMN_A.split(' | ').slice(0, 3).join(' | '), 'D4 - - - - - - .', rest(4)) },
      { inst: 'swell', gain: 0.18, below: 0.8, pan: 0.3, pattern: bars(rest(2), '. . . . x_p . . .', rest(1)) },
      { inst: 'drum', gain: 0.35, above: 0.35, below: 0.8, pattern: 'x_p . . . . . . x_mp' },
      { inst: 'tremlow', gain: 0.12, tone: 1100, swell: 0.7, above: 0.35, below: 0.8, pattern: held('A2+E3 G#2+E3 G2+F3 F2+C3 E2+C3 D3+A3 B2+F3 Bb2+E3 F2+C3 F2+C3 F2+C3 F2+D3 E2+C3 A2+D3 E2+C3 E2+B2') },
      { inst: 'choir', gain: 0.13, tone: 1500, swell: 0.7, send: 0.4, above: 0.6, below: 0.8, pattern: held('E3+A3+C4 E3+G#3+C4 F3+A3+D4 F3+G#3+C4 E3+G3+C4 F3+A3+D4 F3+A3+D4 E3+G3+C4 A3+C4 A3+C4 A3+C4 F3+G#3+D4 E3+A3+C4 F3+A3+D4 E3+G3+C4 E3+G#3+B3') },
      { inst: 'child', gain: 0.18, attack: 0.3, send: 0.6, above: 0.8, slur: true, pattern: bars('E5 - - - - - D5 C5', 'C5 - - - - - - .', 'A4 - - - F4 - A4 -', 'G#4 - - - - - - .', 'E5 - - - - - F5 E5', 'D5 - - - C5 - B4 -', 'A4 - - - - - - .', 'E5_p - - - - - - .', HYMN_A) },
    ],
  },

  // Something large that used to be someone. The tune is the Court's; under it the old figure in the bass goes round and
  // round like a thing at the end of a chain. Halfway the chain stops, and the hymn is heard with its harmony
  // going down a step under every bar.
  boss: {
    bpm: 92, steps: 2, loop: true, passes: 3, sway: 0.1, room: 0.35,
    parts: [
      { inst: 'bass', gain: 0.31, swell: 0.3, pattern: held('D2 D2 Bb1 Bb1 G1 G1 A1 A1 D2 C2 Bb1 A1 D2 G1 F1 A1') },
      { inst: 'drum', gain: 0.45, pattern: HEART },
      { inst: 'pizz', gain: 0.22, pan: -0.3, below: 0.8,
        pattern: bars(wheel('a . a_p a . a_p b_mp c_p', ['D2 F2 E2', 'D2 F2 E2', 'Bb2 D3 C3', 'Bb2 D3 C3', 'G2 Bb2 A2', 'G2 Bb2 A2', 'A2 C#3 E3', 'A2 C#3 E3']), rest(8)) },
      { inst: 'cello', gain: 0.12, swell: 0.6, pan: -0.15, on: [0], below: 0.8, pattern: bars('D3+A3 - - - - - - .', 'D3+A3 - - - - - - .', held('Bb2+F3 Bb2+F3 G2+D3 G2+D3 A2+E3'), 'A2+D3 - - - A2+C#3 - - .', rest(8)) },
      { inst: 'cello', gain: 0.35, swell: 0.4, slur: true, pan: -0.15, on: [0], below: 0.8, pattern: bars(rest(8), octave(slower(READING, 2), -1)) },
      { inst: 'cello', gain: 0.28, swell: 0.4, slur: true, pan: -0.15, on: [1, 2], below: 0.8,
        pattern: bars('D3 - - - F3 - G3 A3', 'A3 - - - F3 - - -', 'Bb3 - - - F3 - D3 -', 'D3 - - - F3 - G3 -', 'G3 - - - - - F3 -', 'Eb3 - - - D3 - - -', 'E3 - - - - - G3 -', 'A3 - G3 - - - E3 .', held('F2 G2 F2 E2 F2 Bb2 A2 E2')) },
      { inst: 'viola', gain: 0.36, octave: -1, swell: 0.3, slur: true, pan: 0.2, on: [0], below: 0.8, pattern: bars(COURT, rest(8)) },
      { inst: 'viola', gain: 0.12, swell: 0.7, pan: 0.2, on: [0], below: 0.8, pattern: bars(rest(8), held('D4+F4 E4+G4 D4+F4 C#4+E4 D4+F4 D4+G4 C4+F4 C#4+E4')) },
      { inst: 'viola', gain: 0.12, swell: 0.7, pan: 0.2, on: [1, 2], below: 0.8, pattern: bars(held('F3+A3 F3+A3 F3+Bb3 F3+D4 G3+Bb3 G3+Bb3 E3+C#4'), 'A3+D4 - - - G3+C#4 - - .', held('F3+A3 E3+C4 D3+Bb3 G3+C#4 F3+A3 G3+Bb3 F3+C4 E3+C#4')) },
      { inst: 'voice', gain: 0.21, send: 0.3, on: [1], below: 0.8, pattern: bars(COURT, rest(8)) },
      { inst: 'violin', gain: 0.35, swell: 0.3, slur: true, pan: 0.1, send: 0.2, on: [2], below: 0.8, pattern: bars(COURT, rest(8)) },
      { inst: 'violin', gain: 0.36, swell: 0.4, slur: true, pan: 0.1, send: 0.3, on: [1], below: 0.8, pattern: bars(rest(8), slower(READING, 2)) },
      { inst: 'timpani', gain: 0.27, above: 0.35, below: 0.8, pattern: wheel('a . . a_p a_mp . . .', ['D2', 'D2', 'Bb2', 'Bb2', 'G2', 'G2', 'A2', 'A2', 'D2', 'C2', 'Bb2', 'A2', 'D2', 'G2', 'F2', 'A2']) },
      { inst: 'tremlow', gain: 0.14, tone: 1200, swell: 0.6, above: 0.35, below: 0.8, pattern: held('D3+A3 D3+A3 Bb2+F3 Bb2+F3 G2+D3 G2+Bb2 A2+E3 A2+E3 D3+A3 C3+G3 Bb2+F3 A2+E3 D3+A3 G2+D3 F2+C3 A2+E3') },
      { inst: 'choir', gain: 0.15, tone: 1600, swell: 0.6, send: 0.3, above: 0.6, below: 0.8, pattern: bars(held('F3+A3+D4 F3+A3+D4 F3+Bb3+D4 F3+Bb3+D4 G3+Bb3+D4 G3+Bb3 E3+A3+C#4'), 'E3+A3+D4 - - - E3+A3+C#4 - - .', held('F3+A3+D4 E3+G3+C4 F3+D4 E3+G3+C#4 F3+A3+D4 G3+Bb3+D4 F3+A3+C4 E3+A3+C#4')) },
      { inst: 'child', gain: 0.20, attack: 0.3, send: 0.5, above: 0.8, slur: true, pattern: bars(COURT, slower(READING, 2)) },
    ],
  },

  // For those a fight can only end by naming. See `mourned`, above.
  // The Wick-mother was Aubel, who was kind, and sang while she cut the names. She hums it, and a music box has the hymn.
  mourned: mourned({ inst: 'hum', gain: 0.29 }, { inst: 'musicbox', gain: 0.34 }, { inst: 'child', gain: 0.25 }),
  // The Register was a mother before she was a clerk. A clarinet, and a piano as plain as a pen.
  mourned_ink: mourned({ inst: 'clarinet', gain: 0.31 }, { inst: 'piano', gain: 0.44 }, { inst: 'clarinet', gain: 0.34 }),
  // The three voices sang next to each other in the loft, and one of them used to laugh.
  mourned_voices: mourned({ inst: 'voice', gain: 0.21 }, { inst: 'glass', gain: 0.30 }, { inst: 'voice', gain: 0.25 }),

  // Vespera, in the cathedral the river is in. The hymn is sung from its last note to its first, as it was that night;
  // run that way its chords are kind ones, which is how it was done. The organ plays because nobody has told it to stop.
  court: {
    bpm: 60, steps: 2, loop: true, passes: 5, sway: 0.15, room: 0.7,
    parts: [
      { inst: 'pedal', gain: 0.26, attack: 0.25, pattern: held('A1 F1 G1 D2 C2 F1 Bb1 D2') },
      { inst: 'drum', gain: 0.48, pattern: 'x_mp x_p . . . . x_pp .' },
      { inst: 'organ', gain: 0.072, attack: 0.2, below: 0.8, on: [0, 1, 2, 3], pattern: held('E3+A3+C#4 F3+A3+C4 G3+Bb3+D4 F3+A3+D4 E3+G3+C4 F3+A3+C4 F3+Bb3+D4 F3+A3+D4') },
      { inst: 'organ', gain: 0.28, attack: 0.2, below: 0.8, on: [4], pattern: bars(backwardsOf(READING, 2).split(' ').slice(0, 40).join(' '), rest(3)) },
      { inst: 'cello', gain: 0.29, octave: -1, swell: 0.4, slur: true, pan: -0.2, on: [0], below: 0.8, pattern: backwardsOf(READING, 2) },
      { inst: 'voice', gain: 0.20, attack: 0.25, slur: true, send: 0.4, on: [1, 3], below: 0.8, pattern: backwardsOf(READING, 2) },
      { inst: 'cello', gain: 0.24, swell: 0.5, slur: true, pan: -0.2, on: [2, 3], below: 0.8,
        pattern: bars('A3 - - - G3 - E3 -', 'F3 - - - - - E3 -', 'D3 - - - G3 - - -', 'F3 - - - A3 - - -', 'G3 - - - E3 - - -', 'F3 - - - C4 - - -', 'D4 - C4 - Bb3 - - -', 'A3 - - - F3 - - .') },
      { inst: 'hum', gain: 0.20, swell: 0.7, on: [2, 4], below: 0.8, pattern: held('C#4 C4 D4 A3 G3 A3 Bb3 A3') },
      { inst: 'tubular', gain: 0.44, send: 0.4, pan: 0.35, on: [0, 2, 4], below: 0.8, pattern: bars('A4_mp - - - - - - -', rest(3), 'G4_mp - - - - - - -', rest(2), 'D4_p - - - - - - -') },
      { inst: 'timpani', gain: 0.29, above: 0.35, below: 0.8, pattern: wheel('a_mp . . a_p a_mp . . .', ['A2', 'F2', 'G2', 'D2', 'C3', 'F2', 'Bb2', 'D2']) },
      { inst: 'tremlow', gain: 0.12, tone: 1200, swell: 0.6, above: 0.35, below: 0.8, pattern: held('A2+E3 F2+C3 G2+D3 F2+D3 E2+C3 F2+C3 Bb2+F3 D3+A3') },
      { inst: 'choir', gain: 0.15, tone: 1800, swell: 0.6, send: 0.4, above: 0.6, below: 0.8, pattern: held('A3+C#4+E4 A3+C4+F4 Bb3+D4+G4 A3+D4+F4 G3+C4+E4 A3+C4+F4 Bb3+D4+F4 A3+D4+F4') },
      { inst: 'voice', gain: 0.19, attack: 0.3, slur: true, send: 0.6, above: 0.8, pattern: backwardsOf(READING, 2) },
    ],
  },

  // The things that count: a clock that has eaten a watchman, a blot that strikes out words, a clerk who writes down
  // everyone but her son. The wheels keep exact time and nothing else here does. Over them one violin plays the
  // hymn six times too slow and a little late, like someone with a sleeve caught in it. When it goes very badly the
  // machine stops, and what is left is a heart, which was never in time with it.
  engine: {
    bpm: 104, steps: 2, loop: true, passes: 3, sway: 0, room: 0.2,
    parts: [
      { inst: 'bass', gain: 0.33, human: 0, swell: 0.2, pattern: held('D2 D2 Bb1 Bb1 F1 F1 C2 C2 D2 D2 G1 G1 F1 F1 A1 A1', 12) },
      { inst: 'drum', gain: 0.51, human: 0.03, pattern: 'x_mp x_p . . . . . . . . . .' },
      { inst: 'pizz', gain: 0.32, human: 0, pan: -0.3, below: 0.8, pattern: gear('a . . b_p . . c_p .', 3, [2, 3, 3]) },
      { inst: 'marimba', gain: 0.21, human: 0, pan: 0.3, below: 0.8, on: [1, 2], pattern: gear('a . b_p c . b_p a . c_p b . .', 2, [3, 4, 4]) },
      { inst: 'frame', gain: 0.33, human: 0, octave: 1, below: 0.8, pattern: 'x_p . x_pp .' },
      { inst: 'anvil', gain: 0.48, human: 0, tone: 2600, send: 0.5, pan: 0.15, below: 0.8, pattern: 'x_mp . . . . . . . . . . . . . . . . . . . . . . .' },
      { inst: 'viola', gain: 0.13, human: 0, swell: 0.5, pan: 0.1, below: 0.8, pattern: held('F3+A3 F3+A3 F3+Bb3 F3+Bb3 F3+A3 F3+A3 E3+G3 E3+G3 F3+A3 F3+A3 G3+Bb3 G3+Bb3 F3+A3 F3+A3 E3+A3 E3+A3', 12) },
      { inst: 'violin', gain: 0.38, human: 0.09, swell: 0.35, slur: true, send: 0.3, on: [1], below: 0.8, pattern: slower(READING, 6) },
      { inst: 'cello', gain: 0.38, human: 0.09, octave: -1, swell: 0.4, slur: true, pan: -0.1, on: [0, 2], below: 0.8, pattern: bars(slower(HYMN[0], 6), rest(8, 12)) },
      { inst: 'marimba', gain: 0.40, human: 0, octave: -1, pan: 0.1, above: 0.35, below: 0.8, pattern: gear('. a_p . . b_p . . a_p . . c_p .', 2, [4, 4, 4]) },
      { inst: 'timpani', gain: 0.40, human: 0, above: 0.35, below: 0.8, pattern: gear('a_mp . . a_p . . a_p . . a_p . .', 2, [2, 2, 2]) },
      { inst: 'men', gain: 0.24, human: 0, tone: 1500, above: 0.6, below: 0.8, send: 0.2, pattern: held('D3+F3+A3 D3+F3+A3 D3+F3+Bb3 D3+F3+Bb3 D3+F3+A3 D3+F3+A3 C3+E3+G3 C3+E3+G3 D3+F3+A3 D3+F3+A3 D3+G3+Bb3 D3+G3+Bb3 C3+F3+A3 C3+F3+A3 C#3+E3+A3 C#3+E3+A3', 12) },
      { inst: 'voice', gain: 0.24, human: 0.06, attack: 0.3, slur: true, send: 0.5, above: 0.8, pattern: slower(READING, 6) },
    ],
  },

  // The very old and very large. The men sing the hymn's first line, one note to a bar, so slowly that nobody inside it
  // could know it was a tune; over them something breathes, in for four bars and out for four. It is not angry, and it is
  // not about you. It is weather. It gains a voice for each part of it that is worn away, until it has none.
  deep: weight([
    { inst: 'cello', gain: 0.17, swell: 0.6, slur: true, pan: -0.25, send: 0.2, above: 0.16, below: 0.8, pattern: bars(rest(1), '. . . . A3 - - -', 'Bb3 - A3 - - - F3 -', 'G3 - - - - - E3 -', 'G3 - - - Bb3 - - -', 'A3 - - - F3 - C3 -', 'D3 - - - Bb2 - - -', 'C#3 - - - - - - .') },
    { inst: 'organ', gain: 0.072, attack: 0.8, tone: 1400, swell: 0.6, above: 0.48, below: 0.8, pattern: held('D3+A3 D3+A3 D3+F3 E3+G3 D3+G3 F3+A3 E3+Bb3 E3+A3') },
    { inst: 'choir', gain: 0.12, tone: 1800, swell: 0.8, send: 0.4, above: 0.6, below: 0.8, pattern: held('A3+D4+F4 A3+D4+F4 A3+D4+F4 G3+C4+E4 Bb3+D4+G4 A3+C4+F4 Bb3+D4+E4 A3+C#4+E4') },
  ]),
  // The Everkept is made of every country, one inside another, and each is heard while it is the one on the outside: a pen,
  // bells, glass, salt, ash. Then only the lamps, and whoever is holding one.
  everkept: weight([
    { inst: 'pizz', gain: 0.15, human: 0, send: 0.3, pan: -0.2, below: 0.16, pattern: wheel('a . b . c . b .', ['A3 D4 F4', 'A3 D4 F4', 'A3 D4 F4', 'G3 C4 E4', 'G3 Bb3 D4', 'A3 C4 F4', 'G3 Bb3 D4', 'A3 C#4 E4']) },
    { inst: 'tubular', gain: 0.25, send: 0.5, pan: 0.3, above: 0.16, below: 0.33, pattern: bars('A4 - - - - - - -', 'D4_p - - - - - - -', rest(1), 'E4 - - - - - - -', 'D4 - - - - - - -', rest(1), 'Bb4_p - - - - - - -', 'A4 - - - - - - -') },
    { inst: 'glass', gain: 0.14, attack: 0.5, swell: 0.7, send: 0.6, above: 0.33, below: 0.49, pattern: bars('A4 - - - D5 - - -', 'F5 - - - - - - .', 'D5 - - - A4 - - -', 'C5 - - - - - - .', 'Bb4 - - - D5 - - -', 'C5 - - - A4 - - .', 'Bb4 - - - E5 - - -', 'C#5 - - - - - - .') },
    { inst: 'psaltery', gain: 0.13, swell: 0.4, send: 0.4, pan: 0.2, above: 0.49, below: 0.655, pattern: bars('F4 - - - A4 - - -', 'D5 - - - - - - .', 'D5 - - - A4 - - .', 'G4 - - - C5 - - .', 'Bb4 - - - D5 - - -', 'C5 - Bb4 - A4 - - .', 'E4 - - - G4 - - -', 'C#5 - - - - - - .') },
    { inst: 'harp', gain: 0.26, pan: 0.2, above: 0.655, below: 0.8, pattern: wheel('a . b_p . . . b_pp .', ['A2 D3', 'D2 A2', 'D3 A3', 'C3 G3', 'Bb2 G3', 'A2 F3', 'G2 E3', 'E2 A2']) },
  ]),

  // The lantern is gone, and Sera is getting fainter. The hymn's first three notes, over and over, never getting further;
  // each time round there is less of them, until there is only the first.
  theft: {
    bpm: 120, steps: 2, loop: true, passes: 4, sway: 0, room: 0.3,
    parts: [
      { inst: 'pizz', gain: 0.20, pan: -0.25, pattern: wheel('a a_p . a_mp a_p . b_p .', ['D3 A2', 'D3 A2', 'Bb2 F2', 'A2 E2', 'G2 D3', 'F2 A2', 'Eb3 Bb2', 'A2 C#3', 'D3 A2', 'C3 G2', 'Bb2 F2', 'A2 F2', 'G2 D3', 'F2 A2', 'E2 Bb2', 'A2 C#3']) },
      { inst: 'frame', gain: 0.18, pattern: 'x_mp . . x_p . . x_p .' },
      { inst: 'drum', gain: 0.39, on: [1, 2, 3], pattern: 'x_mp x_p . . . . . .' },
      { inst: 'bass', gain: 0.29, swell: 0.4, pattern: held('D2 D2 Bb1 A1 G1 F1 Eb2 A1 D2 C2 Bb1 A1 G1 F1 E1 A1') },
      { inst: 'flute', gain: 0.32, send: 0.3, on: [0, 1], pattern: bars('A4 - D5 - D5 - - .', rest(1)) },
      { inst: 'flute', gain: 0.30, send: 0.45, on: [2], pattern: bars('A4 - D5_p - . . . .', rest(1)) },
      { inst: 'flute', gain: 0.26, send: 0.6, on: [3], pattern: bars('A4_mp - - . . . . .', rest(1)) },
      { inst: 'viola', gain: 0.11, swell: 0.7, pan: 0.2, on: [0, 1, 2], pattern: held('F3+A3 F3+A3 F3+Bb3 E3+A3 G3+Bb3 F3+A3 G3+Bb3 E3+A3 F3+A3 E3+G3 F3+Bb3 F3+C4 G3+Bb3 F3+A3 G3+Bb3 E3+A3') },
      { inst: 'cello', gain: 0.27, swell: 0.4, slur: true, pan: -0.15, on: [1, 2], pattern: bars(rest(1), '. . F3 - E3 - D3 -', 'D3 - - - - - . .', '. . E3 - D3 - C#3 -', 'D3 - - - - - . .', '. . F3 - E3 - D3 -', 'Eb3 - - - - - . .', '. . G3 - F3 - E3 -', 'F3 - - - - - . .', '. . E3 - F3 - G3 -', 'F3 - - - - - . .', '. . A3 - G3 - F3 -', 'Bb3 - - - - - . .', '. . A3 - G3 - F3 -', 'G3 - - - - - . .', '. . E3 - D3 - C#3 .') },
      { inst: 'tremhigh', gain: 0.19, tone: 2400, swell: 0.8, pan: 0.3, on: [2, 3], pattern: held('F4 F4 F4 E4 D4 D4 Eb4 E4 F4 E4 F4 F4 D4 D4 Bb3 C#4') },
    ],
  },

  // Hesk at the Kiln. The hymn's first line picked out low, and over it two sisters, a viola and a cello, who begin a
  // sixth apart as people do who grew up in one house, and are not together by the end. It goes on into the fight
  // without a break, because for her there wasn't one.
  hesk: {
    bpm: 52, steps: 2, loop: true, passes: 4, sway: 0.25, room: 0.25,
    parts: [
      { inst: 'bass', gain: 0.29, swell: 0.4, pattern: held('D2 D2 Bb1 A1 D2 G1 F1 A1') },
      { inst: 'harp', gain: 0.30, pan: 0.25, below: 0.8, pattern: bars(octave(slower(HYMN[0], 2), -1), rest(4)) },
      { inst: 'men', gain: 0.18, tone: 1400, swell: 0.6, send: 0.2, below: 0.8, pattern: held('D3+F3+A3 D3+F3+A3 Bb2+D3+F3 A2+C#3+E3 D3+A3 G2+D3+G3 F2+C3+A3 A2+E3+G3') },
      { inst: 'drum', gain: 0.47, pattern: 'x_mp x_p . . . . . .' },
      { inst: 'viola', gain: 0.33, swell: 0.4, slur: true, pan: 0.2, below: 0.8, on: [1, 3], pattern: bars('F4 - - - E4 - D4 -', 'F4 - - - E4 - - -', 'D4 - - - F4 - - -', 'E4 - - - C#4 - - .', 'A4 - - - G4 - F4 -', 'G4 - - - D4 - - -', 'F4 - - - - - E4 -', 'E4_mp - - - - - - .') },
      { inst: 'cello', gain: 0.31, swell: 0.4, slur: true, pan: -0.25, below: 0.8, on: [1, 2], pattern: bars('A3 - - - G3 - F3 -', 'A3 - - - G3 - - -', 'F3 - - - D3 - - -', 'C#3 - - - E3 - - .', 'F3 - - - E3 - D3 -', 'Bb2 - - - G2 - - -', 'A2 - - - C3 - - -', 'A2_mp - - - - - - .') },
      { inst: 'anvil', gain: 0.49, tone: 2200, send: 0.6, pan: 0.3, below: 0.8, pattern: bars(rest(3), '. . . . x_p . . .', rest(4)) },
      { inst: 'drum', gain: 0.42, above: 0.35, below: 0.8, pattern: RACING },
      { inst: 'timpani', gain: 0.33, above: 0.35, below: 0.8, pattern: wheel('a_mp . . . . . a_p a_p', ['D2', 'D2', 'Bb2', 'A2', 'D2', 'G2', 'F2', 'A2']) },
      { inst: 'tremlow', gain: 0.12, tone: 1100, swell: 0.7, above: 0.35, below: 0.8, pattern: held('D3+A3 D3+A3 Bb2+F3 A2+E3 D3+A3 G2+D3 F2+C3 A2+E3') },
      { inst: 'choir', gain: 0.15, tone: 1600, swell: 0.6, send: 0.3, above: 0.6, below: 0.8, pattern: held('A3+D4 A3+D4 D4+F4 A3+C#4+E4 A3+D4+F4 Bb3+D4+G4 A3+C4+F4 A3+C#4+E4') },
      { inst: 'voice', gain: 0.24, attack: 0.3, slur: true, send: 0.5, above: 0.8, pattern: slower(READING, 2) },
    ],
  },

  // It has stopped. Somebody sits down on a kerb. One cello, the same few notes as ever, and a chord that is warm because
  // the street is still there; not because anyone has won.
  victory: {
    bpm: 72, steps: 2, loop: false, sway: 0.4, phrase: 20, room: 0.3,
    parts: [
      { inst: 'cello', gain: 0.42, swell: 0.4, slur: true, release: 1.6, pattern: '. . E4 - C4 - A3 - - - | B3_mp - - - A3_mp - - - - -' },
      { inst: 'viola', gain: 0.13, swell: 0.6, release: 2, pan: 0.2, pattern: '. . E3+A3 - - - - - - - | F3+A3 - - - F3+C4 - - - - -' },
      { inst: 'bass', gain: 0.34, swell: 0.5, release: 2, pattern: '. . A1 - - - - - - - | F1 - - - - - - - - -' },
      { inst: 'harp', gain: 0.48, pan: 0.3, release: 4, pattern: '. . . . . . . . . . | F2_mp - C3_p - . . A4_p - - -' },
    ],
  },

  // The lamp going out: a piano, low down, and a voice that takes up the same line after it and does not finish.
  defeat: {
    bpm: 66, steps: 2, loop: false, sway: 0.5, phrase: 22, room: 0.5,
    parts: [
      { inst: 'piano', gain: 1.03, release: 5, pattern: '. . E3_mp - D3_mp - C3_p - B2_p - - | A1+E2_p - - - - - - - - - -' },
      { inst: 'voice', gain: 0.26, attack: 0.3, release: 0.9, slur: true, send: 0.5, pattern: '. . . . . . . . . . . | . E5_mp - D5_p - C5_p - B4_pp - - .' },
    ],
  },

  // A fight ended with a name. The hymn's first phrase, once, on a harp, as slowly as it can be said, and one low string
  // under the end of it, like somebody standing there who had not been heard to come in.
  given: {
    bpm: 48, steps: 1, loop: false, sway: 0.3, phrase: 13, room: 0.35,
    parts: [
      { inst: 'harp', gain: 0.88, release: 4, pattern: '. A4_mp - D5 - | D5 - C5_mp Bb4_mp | A4_p - - -' },
      { inst: 'cello', gain: 0.53, attack: 0.9, swell: 0.6, release: 2.4, pattern: '. . . . . | . . . . | D2_mp - - -' },
    ],
  },
};

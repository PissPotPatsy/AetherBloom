// Pieces for the walk that were still missing one: Cinder's fire, the Steps at first light, and what the outer waters keep.

import { COUNTRIES } from './countries';
import type { Inst, Track } from './types';

/** A line written as notes and how long they last, in steps: 'A3_p:4 D4:8 .:4' (as in story.ts). */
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

/** The Downs with nobody walking to a burning: the same piece without the drum or the men, and what was under them and over them further off, now that it is by itself. */
const LEFT: Partial<Record<Inst, number>> = { psaltery: 0.5, hum: 0.4, bass: 0.7 };
const emptied = (): Track => {
  const downs = COUNTRIES.downs!;
  return { ...downs, parts: downs.parts.filter((p) => !['men', 'frame', 'drum'].includes(p.inst)).map((p) => ({ ...p, gain: p.gain * (LEFT[p.inst] ?? 1) })) };
};

export const MORE_STORY = {
  // Cinder's fire. A viola on a bare fifth, that leans up a half step, twice, as if there were somewhere to go from there, and
  // comes back. Over it two notes, G and E: A, ma. Neither of them belongs to the chord, and each time it is long enough before they
  // come again to think that they have been forgotten.
  // On the Kiln Island, the morning it has held (tension 1), the viola goes on up from where it leaned, once, and the floor comes
  // down a step to meet it, and the same two notes are at home. (B flat under E: they are never let sound together.)
  ama: {
    bpm: 40, steps: 2, loop: true, sway: 0.4, phrase: 44, room: 0.1,
    parts: [
      { inst: 'viola', gain: 0.35, below: 0.5, pan: -0.15, attack: 1.4, release: 2.2, swell: 0.7, tone: 1700,
        pattern: w('D3+A3_p:12 .:1 D3+A3_p:13 D3+Bb3_p:7 D3+A3_p:11 .:3 | D3+A3_p:12 D3+Bb3_p:8 D3+A3_pp:13 .:8') },
      { inst: 'hum', gain: 0.56, below: 0.5, pan: 0.12, attack: 0.25, release: 1.4, swell: 0.4, slur: true, tone: 1800, human: 0.04,
        pattern: w('.:17 G4_p:2 E4_p:6 .:49 G4_pp:2 E4_pp:5 .:7') },
      { inst: 'psaltery', gain: 0.4, below: 0.5, pan: 0.3, send: 0.4, release: 2, swell: 0.5, slur: true, human: 0.04,
        pattern: w('.:52 G4_pp:2 E4_pp:5 .:29') },
      { inst: 'viola', gain: 0.33, above: 0.5, pan: -0.15, attack: 1.2, release: 2.2, swell: 0.6, tone: 1900,
        pattern: w('D3+A3_p:12 .:1 D3+Bb3_p:7 C3+C4_p:18 .:3 D3+A3_p:12 D3+Bb3_p:5 C3+C4_pp:18 .:12') },
      { inst: 'cello', gain: 0.24, above: 0.5, pan: 0.15, attack: 1.8, release: 2.4, swell: 0.6, tone: 1200,
        pattern: w('.:20 C2+G2_p:18 .:20 C2+G2_pp:18 .:12') },
      { inst: 'hum', gain: 0.4, above: 0.5, pan: 0.12, attack: 0.25, release: 1.4, swell: 0.4, slur: true, tone: 1800, human: 0.04,
        pattern: w('.:23 G4_p:2 E4_p:9 .:27 G4_pp:2 E4_pp:9 .:16') },
    ],
  },

  // The Kiln Island with the Kiln out. What is left is the ground it was played on, and somebody at the psaltery who has not been told.
  downs_cold: emptied(),

  // The Steps, the first morning. Eleven people who are not singers, with their mouths shut: Nan finds the note, and the others come
  // in when they have found it too, some of them late. The hymn's first line and no more of it; and they leave off one at a time.
  // (The low D is a man who only knows the one note. He stops before the end, so that nothing is under it.)
  eleven: {
    bpm: 37, steps: 4, loop: false, sway: 0.35, phrase: 32, room: 0.15,
    parts: [
      { inst: 'hum', gain: 0.36, pan: -0.1, attack: 0.3, release: 1, slur: true, swell: 0.35, tone: 1700, human: 0.05,
        pattern: w('A3_pp:11 .:1 | A3_p:8 D4_mp:8 | D4_mp:8 C4_p:4 Bb3_p:4 | A3_mp:14 .:2 | G3_p:8 E3_p:14 .:6') },
      { inst: 'hum', gain: 0.23, pan: 0.3, attack: 0.35, release: 1, slur: true, swell: 0.4, tone: 1900, human: 0.09,
        pattern: w('.:12 | .:10 D4_p:7 | D4_mp:8 C4_p:4 Bb3_p:4 | A3_p:12 .:4 | G3_p:8 E3_p:9 .:10') },
      { inst: 'hum', gain: 0.22, pan: -0.4, attack: 0.4, release: 1, slur: true, swell: 0.4, tone: 2100, human: 0.09,
        pattern: w('.:12 | .:17 | D5_p:7 C5_p:4 Bb4_p:4 | A4_p:13 .:3 | G4_p:8 E4_p:17 .:3') },
      { inst: 'men', gain: 0.26, pan: 0.15, attack: 0.4, release: 1.1, slur: true, swell: 0.35, tone: 620, human: 0.08,
        pattern: w('.:12 | .:1 A2_p:8 D3_mp:7 | D3_mp:9 C3_p:4 Bb2_p:4 | A2_p:13 .:3 | G2_p:7 E2_p:7 .:13') },
      { inst: 'men', gain: 0.16, pan: 0.45, attack: 0.6, release: 1.4, swell: 0.4, tone: 520, human: 0.05,
        pattern: w('.:12 | .:4 D3_p:19 .:3 D3_p:20 .:30') },
    ],
  },
} satisfies Record<string, Track>;
